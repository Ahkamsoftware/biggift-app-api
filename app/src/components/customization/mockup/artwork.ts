/**
 * Draws the customer's artwork (logo + text) for one zone onto a flat canvas
 * in "zone space": the canvas maps 1:1 onto the zone's unit square, so the
 * renderer can warp it onto the product. Also returns where each layer was
 * drawn (in % of the zone) so the drag handles line up with the pixels.
 */

export interface ArtworkInput {
  logo?: HTMLImageElement | null;
  /** Logo centre, % of zone */
  logoX: number;
  logoY: number;
  /** Logo fits inside this fraction of the zone */
  logoScale: number;
  text?: string;
  textX: number;
  textY: number;
  font: string;
  textColor: string;
}

export interface Box { cx: number; cy: number; w: number; h: number }
export interface ArtworkLayout { logo: Box | null; text: Box | null }

const LONG_SIDE = 1024;

export function artworkSize(zoneW: number, zoneH: number) {
  const k = LONG_SIDE / Math.max(zoneW, zoneH, 1);
  return { w: Math.max(8, Math.round(zoneW * k)), h: Math.max(8, Math.round(zoneH * k)) };
}

export function drawArtwork(canvas: HTMLCanvasElement, zoneW: number, zoneH: number, a: ArtworkInput): ArtworkLayout {
  const { w, h } = artworkSize(zoneW, zoneH);
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  const layout: ArtworkLayout = { logo: null, text: null };

  if (a.logo && a.logo.naturalWidth) {
    const maxW = w * a.logoScale;
    const maxH = h * a.logoScale;
    const k = Math.min(maxW / a.logo.naturalWidth, maxH / a.logo.naturalHeight);
    const lw = a.logo.naturalWidth * k;
    const lh = a.logo.naturalHeight * k;
    const cx = (a.logoX / 100) * w;
    const cy = (a.logoY / 100) * h;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(a.logo, cx - lw / 2, cy - lh / 2, lw, lh);
    layout.logo = { cx: a.logoX, cy: a.logoY, w: (lw / w) * 100, h: (lh / h) * 100 };
  }

  const text = a.text?.trim();
  if (text) {
    let size = Math.round(Math.min(h * 0.16, w * 0.16));
    const family = `"${a.font.replace(/"/g, '')}", Arial, sans-serif`;
    ctx.font = `700 ${size}px ${family}`;
    const maxW = w * 0.94;
    const measured = ctx.measureText(text).width;
    if (measured > maxW) {
      size = Math.max(8, Math.floor((size * maxW) / measured));
      ctx.font = `700 ${size}px ${family}`;
    }
    ctx.fillStyle = a.textColor || '#000000';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cx = (a.textX / 100) * w;
    const cy = (a.textY / 100) * h;
    ctx.fillText(text, cx, cy);
    const tw = ctx.measureText(text).width;
    layout.text = { cx: a.textX, cy: a.textY, w: (tw / w) * 100 + 4, h: ((size * 1.3) / h) * 100 };
  }
  return layout;
}

const logoCache = new Map<string, Promise<HTMLImageElement>>();

/** Load a logo (data URL / blob URL / remote URL), cached by source. */
export function loadLogo(src: string): Promise<HTMLImageElement> {
  let p = logoCache.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      if (!src.startsWith('data:') && !src.startsWith('blob:')) img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Logo failed to load'));
      img.src = src;
    });
    p.catch(() => logoCache.delete(src));
    logoCache.set(src, p);
  }
  return p;
}
