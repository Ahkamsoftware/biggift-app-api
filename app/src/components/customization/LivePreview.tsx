import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Camera, Eye, Info, Palette, Upload } from 'lucide-react';
import { Card } from '../ui/card';
import { RootState } from '../../lib/store';
import {
  setActiveZone,
  setLogo,
  setLogoScale,
  setZonePreview,
  updateLogoPosition,
  updateTextPosition,
} from '../../lib/features/customizationSlice';
import { useToast } from '../../hooks/use-toast';
import { VectorTshirt } from './VectorTshirt';
import { MockupCanvas, MockupCanvasHandle } from './mockup/MockupCanvas';
import { Quad, quadBounds, rectToQuad } from './mockup/homography';
import { ArtworkLayout } from './mockup/artwork';
import { resolveMockupSource } from './mockup/source';
import type { ZoneCustomization } from '../../api/api';

/** Normalised coordinate space for products without a configured print area */
const NORM = 1000;
const DEFAULT_ZONE = { x: 340, y: 260, width: 320, height: 300 };

type Dragging = 'logo' | 'text' | null;

export const LivePreview: React.FC = () => {
  const dispatch = useDispatch();
  const { toast } = useToast();

  const customization = useSelector((state: RootState) => state.customization);
  const { activeZone, zones, productId } = customization;
  const product = useSelector((state: RootState) => state.products.products.find((p) => p.id === productId));
  const detailedProduct = useSelector((state: RootState) => state.productDetail.product);

  const [isDragOver, setIsDragOver] = useState(false);
  const [dragging, setDragging] = useState<Dragging>(null);
  const [layout, setLayout] = useState<ArtworkLayout>({ logo: null, text: null });
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const [comparing, setComparing] = useState(false);
  const [tintOk, setTintOk] = useState(true);
  const zoneRef = useRef<HTMLDivElement>(null);
  const mockupRef = useRef<MockupCanvasHandle>(null);
  const captureTimer = useRef<number>();
  useEffect(() => () => window.clearTimeout(captureTimer.current), []);

  // Keep a small rendered preview of each customised zone for cart / saved designs
  const handleRendered = useCallback(
    (hasArt: boolean) => {
      window.clearTimeout(captureTimer.current);
      const zoneKey = activeZone;
      captureTimer.current = window.setTimeout(() => {
        const dataUrl = hasArt ? mockupRef.current?.capture() ?? undefined : undefined;
        dispatch(setZonePreview({ zone: zoneKey, dataUrl }));
      }, 700);
    },
    [activeZone, dispatch],
  );

  const zone: ZoneCustomization = zones[activeZone] || {};
  const detailMatches = detailedProduct && (parseInt(detailedProduct.id.replace('BGP-', '')) || 0) === productId;
  const productDetail = detailMatches ? detailedProduct : null;
  const primaryPhoto = productDetail?.imageList?.[0]?.url || productDetail?.images?.[0] || product?.image || null;
  const hasArea = Boolean(zone.referenceImageUrl && zone.width && zone.height);

  // What to draw on: configured print area, or a centred default on the main photo
  const spec = useMemo(() => {
    if (hasArea) {
      const quad = (zone.corners?.length === 4
        ? zone.corners.map((p) => [Number(p[0]), Number(p[1])])
        : rectToQuad(zone.x!, zone.y!, zone.width!, zone.height!)) as Quad;
      return {
        zoneLike: zone,
        quad,
        surface: zone.surface || 'flat',
        curvature: zone.curvature ?? 0.6,
        method: zone.printMethod || 'print',
        normalised: false,
      } as const;
    }
    if (!primaryPhoto) return null;
    return {
      zoneLike: { referenceImageUrl: primaryPhoto, referenceImageWidth: NORM, referenceImageHeight: NORM },
      quad: rectToQuad(DEFAULT_ZONE.x, DEFAULT_ZONE.y, DEFAULT_ZONE.width, DEFAULT_ZONE.height),
      surface: 'flat',
      curvature: 0.6,
      method: 'print',
      normalised: true,
    } as const;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasArea, primaryPhoto, zone.referenceImageUrl, zone.referenceImageId, zone.referenceImageWidth, zone.referenceImageHeight,
      zone.x, zone.y, zone.width, zone.height, zone.corners, zone.surface, zone.curvature, zone.printMethod]);

  const source = useMemo(
    () => (spec ? resolveMockupSource(productDetail, spec.zoneLike, customization.color) : null),
    [spec, productDetail, customization.color],
  );

  useEffect(() => setFailed(false), [source?.url]);
  useEffect(() => setTintOk(true), [source?.url, source?.tintHex]);

  const coordW = source?.refW || natural?.w || NORM;
  const coordH = source?.refH || natural?.h || NORM;
  const bounds = spec ? quadBounds(spec.quad) : null;
  const zoneStyle = bounds
    ? {
        left: `${(bounds.x / coordW) * 100}%`,
        top: `${(bounds.y / coordH) * 100}%`,
        width: `${(bounds.w / coordW) * 100}%`,
        height: `${(bounds.h / coordH) * 100}%`,
      }
    : undefined;

  const logoSrc = useMemo(() => {
    const l = zone.logo;
    if (!l) return null;
    return l instanceof File ? URL.createObjectURL(l) : l;
  }, [zone.logo]);
  useEffect(() => () => {
    if (logoSrc?.startsWith('blob:')) URL.revokeObjectURL(logoSrc);
  }, [logoSrc]);

  const art = useMemo(
    () => ({
      logoSrc,
      logoX: zone.logoX ?? 50,
      logoY: zone.logoY ?? 40,
      logoScale: zone.logoScale ?? 0.6,
      text: zone.customText || '',
      textX: zone.textX ?? 50,
      textY: zone.textY ?? 80,
      font: zone.fontStyle || 'Arial',
      textColor: zone.textColor || '#000000',
    }),
    [logoSrc, zone.logoX, zone.logoY, zone.logoScale, zone.customText, zone.textX, zone.textY, zone.fontStyle, zone.textColor],
  );
  const hasArtwork = Boolean(logoSrc || zone.customText?.trim());

  // ---- drag to position (pointer events cover mouse, touch and pen) --------
  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => {
      const el = zoneRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
      const y = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100));
      dispatch(dragging === 'logo' ? updateLogoPosition({ x, y }) : updateTextPosition({ x, y }));
    };
    const up = () => setDragging(null);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [dragging, dispatch]);

  // ---- drop a file onto the preview to upload ------------------------------
  const handleFileDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragOver(false);
      const file = e.dataTransfer.files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        toast({ title: 'Invalid File Type', description: 'Please drop an image file (PNG, JPG, etc.)', variant: 'destructive' });
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast({ title: 'File Too Large', description: 'Please drop an image smaller than 10MB', variant: 'destructive' });
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        dispatch(setLogo(event.target?.result as string));
        toast({ title: 'Logo added', description: `Placed on the ${activeZone.replace(/_/g, ' ')} area.` });
      };
      reader.readAsDataURL(file);
    },
    [activeZone, dispatch, toast],
  );

  // Views: one thumbnail per configured print area
  const views = useMemo(
    () =>
      Object.entries(zones)
        .filter(([, z]) => z.referenceImageUrl)
        .map(([key, z]) => ({ key, thumb: z.referenceImageUrl! })),
    [zones],
  );

  if (!product) {
    return (
      <Card className="h-full flex items-center justify-center p-10">
        <p className="text-muted-foreground">Loading product...</p>
      </Card>
    );
  }

  const zoneLabel = activeZone.replace(/_/g, ' ');
  const aspect = coordW / coordH;
  const useCanvas = Boolean(spec && source && !failed);
  const colorName = customization.color;

  const handleBox = (box: { cx: number; cy: number; w: number; h: number }) => ({
    left: `${box.cx}%`,
    top: `${box.cy}%`,
    width: `${Math.max(box.w, 8)}%`,
    height: `${Math.max(box.h, 8)}%`,
    transform: 'translate(-50%, -50%)',
  });

  return (
    <div className="space-y-4">
      {/* Title row */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-bold tracking-tight capitalize">Live Preview – {zoneLabel}</h2>
        {source && source.kind !== 'original' && (
          <span
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted-foreground"
            title={
              source.kind === 'photo'
                ? 'Real photo of this colour'
                : tintOk
                  ? 'Simulated from the product photo using the exact colour'
                  : 'No photo of this colour yet: showing the product photo. The swatch shows the exact colour.'
            }
          >
            {source.kind === 'photo' ? <Camera className="h-3.5 w-3.5" /> : <Palette className="h-3.5 w-3.5" />}
            {source.kind === 'photo' ? 'Photo' : tintOk ? 'Colour preview' : 'Photo colour differs'}
            {colorName && (
              <>
                <span className="h-3 w-3 rounded-full border border-black/10" style={{ background: source.tintHex || undefined }} />
                <span className="text-foreground">{colorName}</span>
              </>
            )}
          </span>
        )}
      </div>

      <Card className="border border-border/60 rounded-xl overflow-hidden shadow-sm">
        <div className="p-3 sm:p-4 bg-[#f6f6f4] dark:bg-[#f6f6f4]">
          <div
            className="relative mx-auto w-full rounded-lg overflow-hidden select-none touch-none"
            style={{ aspectRatio: `${aspect}`, maxWidth: `min(100%, ${Math.round(560 * aspect)}px)` }}
            onDragOver={(e) => {
              if (!dragging) {
                e.preventDefault();
                setIsDragOver(true);
              }
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setIsDragOver(false);
            }}
            onDrop={handleFileDrop}
          >
            {useCanvas ? (
              <MockupCanvas
                ref={mockupRef}
                onRendered={comparing ? undefined : handleRendered}
                photoUrl={source!.url}
                refW={source!.refW}
                refH={source!.refH}
                quad={spec!.quad}
                surface={spec!.surface}
                curvature={spec!.curvature}
                method={spec!.method}
                tintHex={source!.tintHex}
                hideArtwork={comparing}
                art={art}
                className="absolute inset-0 h-full w-full"
                onLayout={setLayout}
                onTint={setTintOk}
                onReady={setNatural}
                onError={(e) => {
                  console.warn('Mockup fell back to plain preview', e);
                  setFailed(true);
                }}
              />
            ) : primaryPhoto || source ? (
              <img
                src={source?.url || primaryPhoto!}
                alt={`${product.name} - ${zoneLabel}`}
                className="absolute inset-0 h-full w-full object-fill pointer-events-none"
                onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <VectorTshirt color={customization.color || '#FFFFFF'} view="front" className="w-full h-full object-contain" />
              </div>
            )}

            {isDragOver && (
              <div className="absolute inset-0 bg-corporate-red/5 backdrop-blur-[2px] flex flex-col items-center justify-center gap-3 z-30 pointer-events-none">
                <div className="p-4 rounded-full bg-corporate-red text-white shadow-lg animate-bounce">
                  <Upload className="h-6 w-6" />
                </div>
                <p className="text-sm font-bold text-corporate-red uppercase tracking-wider">Drop to upload logo ({zoneLabel})</p>
              </div>
            )}

            {/* Print area: outline + invisible drag handles over the rendered artwork */}
            {zoneStyle && !comparing && (
              <div ref={zoneRef} className="absolute z-20" style={zoneStyle}>
                <div
                  className={`absolute inset-0 rounded-sm border border-dashed transition-opacity duration-200 pointer-events-none flex items-center justify-center ${
                    dragging || !hasArtwork ? 'opacity-100' : 'opacity-0 hover:opacity-100'
                  } border-corporate-red/60 bg-corporate-red/[0.03]`}
                >
                  {!hasArtwork && (
                    <span className="text-[10px] sm:text-xs text-corporate-red/80 uppercase font-semibold tracking-wider text-center px-1 bg-white/70 rounded">
                      {zoneLabel} area
                    </span>
                  )}
                </div>

                {(useCanvas ? layout.logo : logoSrc ? { cx: art.logoX, cy: art.logoY, w: art.logoScale * 100, h: art.logoScale * 100 } : null) && (
                  <div
                    className="absolute cursor-grab active:cursor-grabbing rounded hover:ring-2 hover:ring-corporate-red/60 focus-visible:ring-2"
                    style={handleBox(useCanvas ? layout.logo! : { cx: art.logoX, cy: art.logoY, w: art.logoScale * 100, h: art.logoScale * 100 })}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      setDragging('logo');
                    }}
                    aria-label="Drag to move logo"
                  >
                    {!useCanvas && logoSrc && <img src={logoSrc} alt="" className="h-full w-full object-contain pointer-events-none" />}
                  </div>
                )}

                {(useCanvas ? layout.text : zone.customText?.trim() ? { cx: art.textX, cy: art.textY, w: 90, h: 14 } : null) && (
                  <div
                    className="absolute cursor-grab active:cursor-grabbing rounded hover:ring-2 hover:ring-corporate-red/60 flex items-center justify-center"
                    style={handleBox(useCanvas ? layout.text! : { cx: art.textX, cy: art.textY, w: 90, h: 14 })}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      setDragging('text');
                    }}
                    aria-label="Drag to move text"
                  >
                    {!useCanvas && (
                      <span className="font-bold truncate px-1 text-xs sm:text-sm" style={{ fontFamily: art.font, color: art.textColor }}>
                        {zone.customText}
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Controls under the preview */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-border/60 px-4 py-3">
          {views.length > 1 && (
            <div className="flex items-center gap-2" role="tablist" aria-label="Views">
              {views.map((v) => (
                <button
                  key={v.key}
                  type="button"
                  role="tab"
                  aria-selected={v.key === activeZone}
                  onClick={() => dispatch(setActiveZone(v.key))}
                  className={`relative h-12 w-12 overflow-hidden rounded-md border-2 bg-white transition ${
                    v.key === activeZone ? 'border-corporate-red' : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                  title={v.key.replace(/_/g, ' ')}
                >
                  <img src={v.thumb} alt={v.key} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {logoSrc && (
            <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
              Logo size
              <input
                type="range"
                min={15}
                max={100}
                value={Math.round((zone.logoScale ?? 0.6) * 100)}
                onChange={(e) => dispatch(setLogoScale(Number(e.target.value) / 100))}
                className="w-28 accent-[hsl(var(--corporate-red,0_77%_48%))]"
                aria-label="Logo size"
              />
            </label>
          )}

          {useCanvas && hasArtwork && (
            <button
              type="button"
              className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-muted"
              onPointerDown={() => setComparing(true)}
              onPointerUp={() => setComparing(false)}
              onPointerLeave={() => setComparing(false)}
              onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setComparing(true)}
              onKeyUp={() => setComparing(false)}
            >
              <Eye className="h-3.5 w-3.5" /> Hold to compare
            </button>
          )}
        </div>
      </Card>

      <Card className="rounded-xl overflow-hidden border border-border/40">
        <div className="flex items-start justify-between p-4 bg-muted/15">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-corporate-red" />
            <div>
              <div className="font-semibold text-sm">Zone-Specific Customization Fee</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                {spec && spec.method !== 'print' ? `${spec.method[0].toUpperCase()}${spec.method.slice(1)} finish` : 'Customize independent branding areas'}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="font-semibold text-sm text-corporate-red">+₹{zone.customizationPrice || 0}</div>
            <div className="text-xs text-muted-foreground">For this zone</div>
          </div>
        </div>
      </Card>
    </div>
  );
};
