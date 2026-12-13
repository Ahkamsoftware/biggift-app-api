/**
 * Photo processing for the mockup: CORS image loading, a mask of the product
 * surface (region-grown from the print area), its reference luminance, and a
 * shading-preserving recolour to an exact hex. Results are cached per URL.
 */

const MAX_DIM = 1400;

export interface Photo {
  url: string;
  /** Natural size of the image file */
  naturalW: number;
  naturalH: number;
  /** Processing canvas (downscaled to ≤ MAX_DIM) */
  canvas: HTMLCanvasElement;
  w: number;
  h: number;
  data: Uint8ClampedArray;
}

const photoCache = new Map<string, Promise<Photo>>();

export function loadPhoto(url: string): Promise<Photo> {
  let p = photoCache.get(url);
  if (!p) {
    p = new Promise<Photo>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = () => {
        try {
          const k = Math.min(1, MAX_DIM / Math.max(img.naturalWidth, img.naturalHeight));
          const w = Math.max(1, Math.round(img.naturalWidth * k));
          const h = Math.max(1, Math.round(img.naturalHeight * k));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
          ctx.drawImage(img, 0, 0, w, h);
          // Throws (SecurityError) if the host sent no CORS header.
          const data = ctx.getImageData(0, 0, w, h).data;
          resolve({ url, naturalW: img.naturalWidth, naturalH: img.naturalHeight, canvas, w, h, data });
        } catch (e) {
          reject(e);
        }
      };
      img.onerror = () => reject(new Error(`Could not load ${url}`));
      img.src = url;
    });
    p.catch(() => photoCache.delete(url));
    photoCache.set(url, p);
  }
  return p;
}

// ---- colour helpers -------------------------------------------------------

const SRGB_TO_LIN = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const c = i / 255;
  SRGB_TO_LIN[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
const linToSrgb8 = (v: number) => {
  const c = v <= 0 ? 0 : v >= 1 ? 1 : v;
  return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055));
};

export function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let s = m[1];
  if (s.length === 3) s = s.split('').map((c) => c + c).join('');
  const n = parseInt(s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Approximate CIELAB from 8-bit sRGB (D65). */
function lab(r: number, g: number, b: number): [number, number, number] {
  const R = SRGB_TO_LIN[r], G = SRGB_TO_LIN[g], B = SRGB_TO_LIN[b];
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const X = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const Y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const Z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}

// ---- surface mask ---------------------------------------------------------

export interface Rect { x: number; y: number; w: number; h: number }

export interface SurfaceMask {
  mask: Float32Array;
  /** False when the region clearly failed (barely grew, or leaked into the background) */
  reliable: boolean;
}

const maskCache = new Map<string, SurfaceMask>();

/** Tunables for surfaceMask (exported for calibration) */
export const MASK_PARAMS = {
  /** Max edge strength (Lab ΔE per px, after a 3×3 blur) the region may cross */
  edge: 3.2,
  /** Max distance from the seed colour: chroma counts fully, lightness by `lWeight` */
  span: 30,
  lWeight: 0.45,
  /** Growth is confined to the print area expanded by these factors */
  reachX: 3.2,
  reachY: 3.4,
  /** Background flood from the photo border: max edge it crosses, and max drift from the border colour it started at */
  bgEdge: 1.6,
  bgSpan: 14,
  /** Border pixels this close to the product colour do not seed the background */
  bgExclude: 9,
};

/**
 * Pixels of the product surface the print area sits on. Region-grown from
 * the middle of the area; it may not cross strong edges (silhouette), drift
 * far from the seed colour, or leave a window around the area. Then closed
 * and feathered. `rect` is in processing-canvas pixels.
 */
export function surfaceMask(photo: Photo, rect: Rect, params = MASK_PARAMS): SurfaceMask {
  const key = `${photo.url}|${Math.round(rect.x)},${Math.round(rect.y)},${Math.round(rect.w)},${Math.round(rect.h)}|${JSON.stringify(params)}`;
  const hit = maskCache.get(key);
  if (hit) return hit;

  const { w, h, data } = photo;
  const n = w * h;
  const L = new Float32Array(n), A = new Float32Array(n), B = new Float32Array(n);
  for (let i = 0, j = 0; i < n; i++, j += 4) {
    const [l, a, b] = lab(data[j], data[j + 1], data[j + 2]);
    L[i] = l; A[i] = a; B[i] = b;
  }
  // 3×3 box blur of Lab, then edge strength = max ΔE to right/down neighbours
  const blur3 = (src: Float32Array) => {
    const out = new Float32Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let s = 0, c = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy; if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx; if (xx < 0 || xx >= w) continue;
          s += src[yy * w + xx]; c++;
        }
      }
      out[y * w + x] = s / c;
    }
    return out;
  };
  const bL = blur3(L), bA = blur3(A), bB = blur3(B);
  const edge = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    let e = 0;
    if (x < w - 1) { const k = i + 1; e = Math.max(e, Math.hypot(bL[i] - bL[k], bA[i] - bA[k], bB[i] - bB[k])); }
    if (y < h - 1) { const k = i + w; e = Math.max(e, Math.hypot(bL[i] - bL[k], bA[i] - bA[k], bB[i] - bB[k])); }
    if (x > 0) { const k = i - 1; e = Math.max(e, Math.hypot(bL[i] - bL[k], bA[i] - bA[k], bB[i] - bB[k])); }
    if (y > 0) { const k = i - w; e = Math.max(e, Math.hypot(bL[i] - bL[k], bA[i] - bA[k], bB[i] - bB[k])); }
    edge[i] = e;
  }

  // Seed colour: median of a grid in the middle of the area
  const seeds: number[] = [];
  for (let gy = 0; gy < 5; gy++) {
    for (let gx = 0; gx < 5; gx++) {
      const x = Math.round(rect.x + rect.w * (0.3 + 0.1 * gx));
      const y = Math.round(rect.y + rect.h * (0.3 + 0.1 * gy));
      if (x >= 0 && y >= 0 && x < w && y < h) seeds.push(y * w + x);
    }
  }
  const med = (arr: Float32Array) => {
    const v = seeds.map((i) => arr[i]).sort((p, q) => p - q);
    return v[v.length >> 1] ?? 0;
  };
  const sL = med(bL), sA = med(bA), sB = med(bB);
  const sL0 = sL, sA0 = sA, sB0 = sB;
  const far = (i: number) => {
    const dl = (bL[i] - sL) * params.lWeight, da = bA[i] - sA, db = bB[i] - sB;
    return Math.sqrt(dl * dl + da * da + db * db) > params.span;
  };
  const cx = rect.x + rect.w / 2, cy = rect.y + rect.h / 2;
  const x0 = Math.max(0, Math.floor(cx - (rect.w * params.reachX) / 2));
  const x1 = Math.min(w - 1, Math.ceil(cx + (rect.w * params.reachX) / 2));
  const y0 = Math.max(0, Math.floor(cy - (rect.h * params.reachY) / 2));
  const y1 = Math.min(h - 1, Math.ceil(cy + (rect.h * params.reachY) / 2 + rect.h * 0.6));

  const queue = new Int32Array(n);
  let qh = 0, qt = 0;

  // Background: flood in from the top edge and the upper sides (products
  // often touch the bottom), skipping border pixels that look like the
  // product, through smooth areas that stay near their starting colour.
  const bg = new Uint8Array(n);
  const origin = new Int32Array(n);
  const productLike = (i: number) => Math.hypot(bL[i] - sL0, bA[i] - sA0, bB[i] - sB0) < params.bgExclude;
  const pushBg = (i: number) => {
    if (bg[i] || productLike(i)) return;
    bg[i] = 1; origin[i] = i; queue[qt++] = i;
  };
  for (let x = 0; x < w; x++) pushBg(x);
  for (let y = 1; y < Math.round(h * 0.55); y++) { pushBg(y * w); pushBg(y * w + w - 1); }
  while (qh < qt) {
    const i = queue[qh++];
    const x = i % w, y = (i / w) | 0;
    const o = origin[i];
    const nb = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1];
    for (const k of nb) {
      if (k < 0 || bg[k]) continue;
      if (edge[k] < params.bgEdge && Math.hypot(bL[k] - bL[o], bA[k] - bA[o], bB[k] - bB[o]) < params.bgSpan) {
        bg[k] = 1;
        origin[k] = o;
        queue[qt++] = k;
      }
    }
  }
  for (const s of seeds) bg[s] = 0; // the print area is never background

  const grown = new Uint8Array(n);
  qh = 0; qt = 0;
  for (const s of seeds) {
    if (!grown[s] && !far(s)) { grown[s] = 1; queue[qt++] = s; }
  }
  while (qh < qt) {
    const i = queue[qh++];
    const x = i % w, y = (i / w) | 0;
    const nb = [x > x0 ? i - 1 : -1, x < x1 ? i + 1 : -1, y > y0 ? i - w : -1, y < y1 ? i + w : -1];
    for (const k of nb) {
      if (k < 0 || grown[k]) continue;
      if (!bg[k] && edge[k] < params.edge && !far(k)) {
        grown[k] = 1;
        queue[qt++] = k;
      }
    }
  }

  // Close holes (seams, prints, edge pixels the barrier stopped): dilate then erode
  const morph = (src: Uint8Array, grow: boolean, r: number) => {
    const tmp = new Uint8Array(n), out = new Uint8Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = grow ? 0 : 1;
      for (let d = -r; d <= r; d++) {
        const xx = Math.min(w - 1, Math.max(0, x + d));
        const s = src[y * w + xx];
        if (grow ? s : !s) { v = grow ? 1 : 0; break; }
      }
      tmp[y * w + x] = v;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let v = grow ? 0 : 1;
      for (let d = -r; d <= r; d++) {
        const yy = Math.min(h - 1, Math.max(0, y + d));
        const s = tmp[yy * w + x];
        if (grow ? s : !s) { v = grow ? 1 : 0; break; }
      }
      out[y * w + x] = v;
    }
    return out;
  };
  const r = Math.max(2, Math.round(Math.max(w, h) / 350));
  const closed = morph(morph(grown, true, r * 3), false, r * 3);

  // Feather: separable box blur
  const soft = new Float32Array(n);
  const tmp = new Float32Array(n);
  const fr = Math.max(1, Math.round(r / 2));
  for (let y = 0; y < h; y++) {
    let acc = 0;
    for (let x = -fr; x < w + fr; x++) {
      const add = x + fr < w && x + fr >= 0 ? closed[y * w + x + fr] : 0;
      const sub = x - fr - 1 >= 0 && x - fr - 1 < w ? closed[y * w + x - fr - 1] : 0;
      acc += add - sub;
      if (x >= 0 && x < w) tmp[y * w + x] = acc / (2 * fr + 1);
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -fr; y < h + fr; y++) {
      const add = y + fr < h && y + fr >= 0 ? tmp[(y + fr) * w + x] : 0;
      const sub = y - fr - 1 >= 0 && y - fr - 1 < h ? tmp[(y - fr - 1) * w + x] : 0;
      acc += add - sub;
      if (y >= 0 && y < h) soft[y * w + x] = acc / (2 * fr + 1);
    }
  }
  // Reliability: the surface should extend well past the print area, and
  // should not run along the growth window's inner edges (a leak).
  let area = 0;
  for (let i = 0; i < n; i++) if (closed[i]) area++;
  let edgeHits = 0, edgeLen = 0;
  const count = (x: number, y: number) => { edgeLen++; if (closed[y * w + x]) edgeHits++; };
  if (y0 > 0) for (let x = x0; x <= x1; x++) count(x, y0);
  if (y1 < h - 1) for (let x = x0; x <= x1; x++) count(x, y1);
  if (x0 > 0) for (let y = y0; y <= y1; y++) count(x0, y);
  if (x1 < w - 1) for (let y = y0; y <= y1; y++) count(x1, y);
  const leak = edgeLen ? edgeHits / edgeLen : 0;
  const reliable = area > rect.w * rect.h * 1.4 && leak < 0.22;

  const result = { mask: soft, reliable };
  maskCache.set(key, result);
  return result;
}

/** Median linear luminance of the surface inside `rect` (shading reference). */
export function referenceLuminance(data: Uint8ClampedArray, w: number, h: number, rect: Rect, mask?: Float32Array): number {
  const vals: number[] = [];
  const step = Math.max(1, Math.round(Math.min(rect.w, rect.h) / 40));
  for (let y = Math.max(0, Math.round(rect.y)); y < Math.min(h, rect.y + rect.h); y += step) {
    for (let x = Math.max(0, Math.round(rect.x)); x < Math.min(w, rect.x + rect.w); x += step) {
      const i = y * w + x;
      if (mask && mask[i] < 0.5) continue;
      const j = i * 4;
      vals.push(0.2126 * SRGB_TO_LIN[data[j]] + 0.7152 * SRGB_TO_LIN[data[j + 1]] + 0.0722 * SRGB_TO_LIN[data[j + 2]]);
    }
  }
  if (!vals.length) return 0.5;
  vals.sort((a, b) => a - b);
  return vals[vals.length >> 1];
}

// ---- recolour --------------------------------------------------------------

const tintCache = new Map<string, HTMLCanvasElement>();

/**
 * Recolour the masked surface to `hex`: the target colour (linear light) is
 * multiplied by each pixel's luminance relative to the surface's median, so
 * folds, shadows and highlights stay while the overall tone is the exact hex.
 */
export function tintPhoto(photo: Photo, mask: Float32Array, rect: Rect, hex: string): HTMLCanvasElement {
  const key = `${photo.url}|${hex}|${Math.round(rect.x)},${Math.round(rect.y)}`;
  const hit = tintCache.get(key);
  if (hit) return hit;
  const rgb = hexToRgb(hex);
  if (!rgb) return photo.canvas;

  const { w, h, data } = photo;
  const ref = Math.max(0.004, referenceLuminance(data, w, h, rect, mask));
  // Dark source garments carry little shading signal and lots of noise:
  // compress their contrast so the new colour does not look blotchy.
  const gamma = Math.min(1, 0.45 + ref * 1.5);
  const T = [SRGB_TO_LIN[rgb[0]], SRGB_TO_LIN[rgb[1]], SRGB_TO_LIN[rgb[2]]];

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d')!;
  const img = ctx.createImageData(w, h);
  const o = img.data;
  for (let i = 0, j = 0; i < w * h; i++, j += 4) {
    const m = mask[i];
    if (m <= 0.002) {
      o[j] = data[j]; o[j + 1] = data[j + 1]; o[j + 2] = data[j + 2]; o[j + 3] = 255;
      continue;
    }
    const r = SRGB_TO_LIN[data[j]], g = SRGB_TO_LIN[data[j + 1]], b = SRGB_TO_LIN[data[j + 2]];
    const Y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    const s = Math.pow(Math.min(2.2, Math.max(0.12, Y / ref)), gamma);
    // Shading scales the exact colour; above-average light brightens it a
    // little (proportionally) with only a faint neutral sheen, so fabric
    // texture does not turn into white speckles on dark colours.
    const lit = s <= 1 ? s : 1 + (s - 1) * 0.6;
    const sheen = Math.max(0, s - 1.25) * 0.04;
    const nr = T[0] * lit + sheen, ng = T[1] * lit + sheen, nb = T[2] * lit + sheen;
    o[j] = linToSrgb8(r + (nr - r) * m);
    o[j + 1] = linToSrgb8(g + (ng - g) * m);
    o[j + 2] = linToSrgb8(b + (nb - b) * m);
    o[j + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  tintCache.set(key, out);
  return out;
}
