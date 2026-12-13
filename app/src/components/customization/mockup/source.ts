/**
 * Decides what the mockup shows for the selected colour:
 *   - a photo tagged to that colour  → shown as-is ("Photo")
 *   - otherwise the zone's reference photo recoloured to the exact hex ("Colour preview")
 */
import type { ProductDetail } from '@/lib/features/productDetailSlice';

const NAMED_HEX: Record<string, string> = {
  white: '#F7F7F5', black: '#1B1B1D', red: '#C62828', blue: '#2A4FB0', navy: '#1F2A44',
  green: '#2E7D4F', yellow: '#F2C230', orange: '#E8742A', purple: '#6A3D9A', grey: '#8C8F94',
  gray: '#8C8F94', maroon: '#6D1F2B', olive: '#6B6B3A', teal: '#1F7A7A', silver: '#C3C6CA',
  pink: '#E8A3B5', beige: '#D8C7A8', brown: '#6B4A32', charcoal: '#3A3B3F', cream: '#EDE3CF',
};

/** Exact hex for a colour: API swatch first, then a known name, else null. */
export function colorHex(product: ProductDetail | null | undefined, color: string | null | undefined): string | null {
  if (!color) return null;
  if (/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(color)) return color;
  const key = color.trim().toLowerCase();
  const sw = product?.colorSwatches?.find((c) => c.name.trim().toLowerCase() === key);
  if (sw?.hex) return sw.hex;
  if (NAMED_HEX[key]) return NAMED_HEX[key];
  const last = key.split(/\s+/).pop() || '';
  return NAMED_HEX[last] ?? null;
}

export interface MockupSource {
  url: string;
  refW?: number;
  refH?: number;
  tintHex: string | null;
  kind: 'photo' | 'tint' | 'original';
}

export function resolveMockupSource(
  product: ProductDetail | null | undefined,
  zone: { referenceImageId?: number; referenceImageUrl?: string; referenceImageWidth?: number; referenceImageHeight?: number },
  color: string | null | undefined,
): MockupSource | null {
  const images = product?.imageList ?? [];
  const ref = images.find((i) => i.id === zone.referenceImageId);
  const refUrl = zone.referenceImageUrl || ref?.url;
  if (!refUrl) return null;
  const refW = zone.referenceImageWidth || ref?.width || undefined;
  const refH = zone.referenceImageHeight || ref?.height || undefined;
  const key = color?.trim().toLowerCase();
  const swatches = product?.colorSwatches ?? [];
  const swatch = swatches.find((c) => c.name.trim().toLowerCase() === key);
  const tagged = swatch?.imageIds ?? [];

  if (zone.referenceImageId && tagged.includes(zone.referenceImageId)) {
    return { url: refUrl, refW, refH, tintHex: null, kind: 'photo' };
  }
  if (tagged.length) {
    // Colour variants are shot with the same framing: use the photo in the
    // same position within its colour set as the reference photo.
    const refGroup = swatches.find((c) => zone.referenceImageId && c.imageIds.includes(zone.referenceImageId));
    const idx = refGroup ? refGroup.imageIds.indexOf(zone.referenceImageId!) : 0;
    const pick = images.find((i) => i.id === (tagged[idx] ?? tagged[0]));
    if (pick) {
      // Zone coords stay in the reference photo's pixel space; the canvas scales them
      return { url: pick.url, refW, refH, tintHex: null, kind: 'photo' };
    }
  }
  // An untagged main photo is taken to show the product's first colour
  const refTagged = swatches.some((c) => zone.referenceImageId && c.imageIds.includes(zone.referenceImageId));
  const first = product?.colors?.[0]?.trim().toLowerCase();
  if (!refTagged && (!key || key === first)) {
    return { url: refUrl, refW, refH, tintHex: null, kind: 'original' };
  }
  const hex = colorHex(product, color);
  return { url: refUrl, refW, refH, tintHex: hex, kind: hex ? 'tint' : 'original' };
}
