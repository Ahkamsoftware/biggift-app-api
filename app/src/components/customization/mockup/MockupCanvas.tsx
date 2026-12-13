import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Quad, quadBounds, squareToQuad, rectToQuad } from './homography';
import { Photo, hexToRgb, loadPhoto, referenceLuminance, surfaceMask, tintPhoto } from './photo';
import { ArtworkInput, ArtworkLayout, drawArtwork, loadLogo } from './artwork';
import { MockupGL, PrintMethod, Surface } from './glRenderer';

export interface MockupCanvasProps {
  photoUrl: string;
  /** Size of the pixel space `quad` is expressed in (reference photo); defaults to the photo's natural size */
  refW?: number;
  refH?: number;
  quad: Quad;
  surface: Surface;
  curvature: number;
  method: PrintMethod;
  /** Recolour the product surface to this hex (no photo for the chosen colour) */
  tintHex?: string | null;
  /** Show the photo without artwork (before/after) */
  hideArtwork?: boolean;
  art: Omit<ArtworkInput, 'logo'> & { logoSrc?: string | null };
  className?: string;
  onLayout?: (layout: ArtworkLayout) => void;
  onReady?: (size: { w: number; h: number }) => void;
  /** Whether the requested tint could be applied (false: product surface not separable from the background) */
  onTint?: (applied: boolean) => void;
  /** Called after each composite (artwork drawn or cleared) */
  onRendered?: (hasArt: boolean) => void;
  /** Photo could not be read (e.g. host sends no CORS header): caller falls back */
  onError?: (err: unknown) => void;
}

export interface MockupCanvasHandle {
  toBlob: (type?: string, quality?: number) => Promise<Blob | null>;
  /** Downscaled JPEG data URL of the current render (null if unreadable) */
  capture: (maxSide?: number, quality?: number) => string | null;
}

const linLum = (hex: string) => {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0.5;
  const lin = rgb.map((c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
};

/** Live photo-real mockup: product photo + warped, shaded artwork. */
export const MockupCanvas = forwardRef<MockupCanvasHandle, MockupCanvasProps>(function MockupCanvas(props, ref) {
  const { photoUrl, refW, refH, quad, surface, curvature, method, tintHex, hideArtwork, art, className, onLayout, onReady, onError, onTint, onRendered } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<MockupGL | null | undefined>(undefined);
  const artCanvas = useMemo(() => document.createElement('canvas'), []);
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [base, setBase] = useState<HTMLCanvasElement | null>(null);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const lastBase = useRef<HTMLCanvasElement | null>(null);
  const lastLayout = useRef('');
  const cb = useRef({ onLayout, onReady, onError, onTint, onRendered });
  cb.current = { onLayout, onReady, onError, onTint, onRendered };

  useImperativeHandle(ref, () => ({
    toBlob: (type = 'image/png', quality?: number) =>
      new Promise((resolve) => {
        const c = canvasRef.current;
        if (!c) return resolve(null);
        try {
          c.toBlob((b) => resolve(b), type, quality);
        } catch {
          resolve(null);
        }
      }),
    capture: (maxSide = 520, quality = 0.82) => {
      const c = canvasRef.current;
      if (!c || !c.width) return null;
      const k = Math.min(1, maxSide / Math.max(c.width, c.height));
      const out = document.createElement('canvas');
      out.width = Math.round(c.width * k);
      out.height = Math.round(c.height * k);
      const ctx = out.getContext('2d');
      if (!ctx) return null;
      try {
        ctx.drawImage(c, 0, 0, out.width, out.height);
        return out.toDataURL('image/jpeg', quality);
      } catch {
        return null;
      }
    },
  }));

  // 1. Load the photo
  useEffect(() => {
    let alive = true;
    setPhoto(null);
    loadPhoto(photoUrl)
      .then((p) => {
        if (!alive) return;
        setPhoto(p);
        cb.current.onReady?.({ w: p.naturalW, h: p.naturalH });
      })
      .catch((e) => alive && cb.current.onError?.(e));
    return () => {
      alive = false;
    };
  }, [photoUrl]);

  // Zone in processing-canvas pixels
  const geo = useMemo(() => {
    if (!photo) return null;
    const sx = photo.w / (refW || photo.naturalW);
    const sy = photo.h / (refH || photo.naturalH);
    const q = quad.map(([x, y]) => [x * sx, y * sy]) as Quad;
    return { quad: q, rect: quadBounds(q) };
  }, [photo, refW, refH, quad]);

  // 2. Base layer: the photo, or the photo recoloured to the exact hex.
  //    Mask + tint are cached per photo/colour; deferred a frame so the UI stays responsive.
  useEffect(() => {
    if (!photo || !geo) return;
    if (!tintHex) {
      setBase(photo.canvas);
      return;
    }
    const id = window.setTimeout(() => {
      try {
        const { mask, reliable } = surfaceMask(photo, geo.rect);
        cb.current.onTint?.(reliable);
        setBase(reliable ? tintPhoto(photo, mask, geo.rect, tintHex) : photo.canvas);
      } catch (e) {
        setBase(photo.canvas);
        console.warn('Tint failed, showing original photo', e);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, [photo, geo, tintHex]);

  const lumRef = useMemo(() => {
    if (!photo || !geo) return 0.5;
    const tinted = Boolean(tintHex) && base !== null && base !== photo.canvas;
    return tinted ? Math.max(0.01, linLum(tintHex!)) : referenceLuminance(photo.data, photo.w, photo.h, geo.rect);
  }, [photo, geo, tintHex, base]);

  // 3. Logo image
  useEffect(() => {
    let alive = true;
    if (!art.logoSrc) {
      setLogo(null);
      return;
    }
    loadLogo(art.logoSrc).then((img) => alive && setLogo(img)).catch(() => alive && setLogo(null));
    return () => {
      alive = false;
    };
  }, [art.logoSrc]);

  // 4. Draw artwork + composite
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !base || !geo) return;
    const { w: zw, h: zh } = geo.rect;
    const layout = drawArtwork(artCanvas, zw, zh, { ...art, logo });
    const key = JSON.stringify(layout);
    if (key !== lastLayout.current) {
      lastLayout.current = key;
      cb.current.onLayout?.(layout);
    }
    const hasArt = !hideArtwork && Boolean(layout.logo || layout.text);

    if (glRef.current === undefined) {
      try {
        glRef.current = MockupGL.create(canvas);
      } catch (e) {
        console.warn('WebGL mockup unavailable, using 2D', e);
        glRef.current = null;
      }
    }
    const gl = glRef.current;
    if (gl) {
      if (lastBase.current !== base) {
        gl.setBase(base);
        lastBase.current = base;
      }
      gl.setArt(artCanvas);
      gl.render(hasArt ? { squareToPhoto: squareToQuad(geo.quad), surface, curvature, method, lumRef } : null);
      cb.current.onRendered?.(hasArt);
      return;
    }
    // 2D fallback: no warp/shading, artwork drawn into the zone's bounds
    canvas.width = base.width;
    canvas.height = base.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(base, 0, 0);
    if (hasArt) {
      ctx.globalAlpha = 0.95;
      ctx.drawImage(artCanvas, geo.rect.x, geo.rect.y, zw, zh);
      ctx.globalAlpha = 1;
    }
    cb.current.onRendered?.(hasArt);
  }, [base, geo, art, logo, hideArtwork, surface, curvature, method, lumRef, artCanvas]);

  const aspect = photo ? `${photo.w} / ${photo.h}` : refW && refH ? `${refW} / ${refH}` : '1 / 1';
  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ aspectRatio: aspect, opacity: base ? 1 : 0, transition: 'opacity 250ms ease' }}
      aria-label="Product mockup preview"
      role="img"
    />
  );
});

export { rectToQuad };
