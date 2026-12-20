import { samplePhoto } from "@/lib/import/match";
import type { FocalPoint } from "./types";
import { DEFAULT_FOCAL } from "./types";

/**
 * Guessing where a photo's subject is when it arrives (DESIGN-SYSTEM.md →
 * Focal point): the focal point a phone's crop of a wide photo keeps.
 * Pure: the browser samples the photo (`samplePhoto`,
 * src/lib/import/match.ts), a script can too.
 *
 * What stands out: spectral residual saliency (Hou & Zhang, 2007), which
 * finds what's unlike the rest of the photo and ignores repeating texture
 * (grass, a crowd, waves), plus skin tones for people, weighted toward the
 * middle band where subjects sit (ground and sky score less). A phone-
 * shaped window then slides across: its best place, moved only part of
 * the way from the centre, is the guess. Tuned against focal points set
 * by hand: closer to them than the centre is, and never a crop at an edge.
 * Across only: down (a desktop's crop of a tall photo), hand-set points
 * sat near the middle and no guess beat the centre.
 */

/** A small copy of a photo: RGBA, row by row. */
export interface PhotoSample {
  data: Uint8ClampedArray | Uint8Array;
  width: number;
  height: number;
  /** The photo's own width ÷ height, when known (the copy's is rounded). */
  aspect?: number;
}

/** A phone screen's shape (width ÷ height). */
const PHONE_ASPECT = 390 / 844;

export const FOCAL_GUESS = {
  /** The photo is read at most this big (px, its long side). */
  samplePx: 96,
  /** Skin's weight next to standing out (1). */
  skin: 0.5,
  /** How tightly interest is held to the middle band (a Gaussian's
   * spread, as a share of the photo's height). */
  band: 0.2,
  /** The best crop must beat the centred one by this share, else centre. */
  minGain: 0.15,
  /** How far toward the best crop the guess goes: half way, so it stays
   * between 25% and 75%. */
  reach: 0.5,
};

/** Averaged down to at most `px` on its long side. */
function shrink(sample: PhotoSample, px: number): PhotoSample {
  const { data, width: w, height: h } = sample;
  const scale = Math.min(1, px / Math.max(w, h));
  if (scale === 1) return sample;
  const width = Math.max(1, Math.round(w * scale));
  const height = Math.max(1, Math.round(h * scale));
  const out = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    const y0 = Math.floor((y * h) / height);
    const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * h) / height));
    for (let x = 0; x < width; x++) {
      const x0 = Math.floor((x * w) / width);
      const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * w) / width));
      const sum = [0, 0, 0, 0];
      for (let sy = y0; sy < y1; sy++) {
        for (let sx = x0; sx < x1; sx++) {
          for (let c = 0; c < 4; c++) sum[c] += data[(sy * w + sx) * 4 + c];
        }
      }
      const n = (y1 - y0) * (x1 - x0);
      for (let c = 0; c < 4; c++) out[(y * width + x) * 4 + c] = sum[c] / n;
    }
  }
  return { data: out, width, height };
}

/** A fast Fourier transform, in place (`re`, `im` a power of 2 long). */
function fft(re: Float64Array, im: Float64Array, inverse: boolean) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = ((2 * Math.PI) / len) * (inverse ? 1 : -1);
    for (let i = 0; i < n; i += len) {
      for (let k = 0; k < len / 2; k++) {
        const c = Math.cos(angle * k);
        const s = Math.sin(angle * k);
        const a = i + k;
        const b = a + len / 2;
        const tr = re[b] * c - im[b] * s;
        const ti = re[b] * s + im[b] * c;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
      }
    }
  }
  if (inverse) {
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
}

/** The 2D transform of an `n` × `n` grid: rows, then columns. */
function fft2(re: Float64Array, im: Float64Array, n: number, inverse: boolean) {
  const r = new Float64Array(n);
  const i = new Float64Array(n);
  for (const byRow of [true, false]) {
    for (let a = 0; a < n; a++) {
      for (let b = 0; b < n; b++) {
        const k = byRow ? a * n + b : b * n + a;
        r[b] = re[k];
        i[b] = im[k];
      }
      fft(r, i, inverse);
      for (let b = 0; b < n; b++) {
        const k = byRow ? a * n + b : b * n + a;
        re[k] = r[b];
        im[k] = i[b];
      }
    }
  }
}

/** A box blur, `radius` cells each way. */
function blur(a: Float64Array, w: number, h: number, radius: number) {
  const pass = (src: Float64Array, across: boolean) => {
    const out = new Float64Array(src.length);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let sum = 0;
        let count = 0;
        for (let k = -radius; k <= radius; k++) {
          const xx = across ? x + k : x;
          const yy = across ? y : y + k;
          if (xx >= 0 && xx < w && yy >= 0 && yy < h) {
            sum += src[yy * w + xx];
            count++;
          }
        }
        out[y * w + x] = sum / count;
      }
    }
    return out;
  };
  return pass(pass(a, true), false);
}

/** Spectral residual saliency on a 64 × 64 grey copy, read back at the
 * sample's size, 0–1. */
function standsOut({ data, width: w, height: h }: PhotoSample): Float64Array {
  const n = 64;
  const re = new Float64Array(n * n);
  const im = new Float64Array(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const sx = Math.min(w - 1, Math.floor(((x + 0.5) * w) / n));
      const sy = Math.min(h - 1, Math.floor(((y + 0.5) * h) / n));
      const k = (sy * w + sx) * 4;
      re[y * n + x] =
        (0.299 * data[k] + 0.587 * data[k + 1] + 0.114 * data[k + 2]) / 255;
    }
  }
  fft2(re, im, n, false);
  const amplitude = new Float64Array(n * n);
  const phase = new Float64Array(n * n);
  for (let i = 0; i < n * n; i++) {
    amplitude[i] = Math.log(Math.hypot(re[i], im[i]) + 1e-9);
    phase[i] = Math.atan2(im[i], re[i]);
  }
  // What's left once the spectrum's smooth trend is taken away: what
  // isn't like the rest.
  const trend = blur(amplitude, n, n, 1);
  for (let i = 0; i < n * n; i++) {
    const residual = Math.exp(amplitude[i] - trend[i]);
    re[i] = residual * Math.cos(phase[i]);
    im[i] = residual * Math.sin(phase[i]);
  }
  fft2(re, im, n, true);
  const power = new Float64Array(n * n);
  for (let i = 0; i < n * n; i++) power[i] = re[i] ** 2 + im[i] ** 2;
  const map = blur(power, n, n, 3);
  const out = new Float64Array(w * h);
  let max = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const v =
        map[
          Math.min(n - 1, Math.floor((y * n) / h)) * n +
            Math.min(n - 1, Math.floor((x * n) / w))
        ];
      out[y * w + x] = v;
      if (v > max) max = v;
    }
  }
  if (max) for (let i = 0; i < out.length; i++) out[i] /= max;
  return out;
}

/** A rough skin tone (the common RGB rule), for people. */
function skin(r: number, g: number, b: number): boolean {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return (
    r > 95 &&
    g > 40 &&
    b > 20 &&
    max - min > 15 &&
    Math.abs(r - g) > 15 &&
    r > g &&
    r > b
  );
}

/**
 * The best place for a window covering `share` of a profile, a window's
 * middle counting more than its edges (the subject inside the crop, not at
 * its edge), as the `object-position` that shows it: part of the way from
 * the centre, or the centre when nowhere clearly beats it.
 */
function bestAlong(profile: Float64Array, share: number): number {
  const n = profile.length;
  const size = Math.max(1, Math.round(share * n));
  if (size >= n) return 0.5;
  const score = (start: number) => {
    let sum = 0;
    for (let i = 0; i < size; i++) {
      const off = Math.abs((i + 0.5) / size - 0.5) * 2;
      sum += profile[start + i] * (1 - 0.5 * off);
    }
    return sum;
  };
  const centre = Math.round((n - size) / 2);
  const centred = score(centre);
  let best = centre;
  let bestScore = centred;
  for (let s = 0; s <= n - size; s++) {
    const v = score(s);
    if (v > bestScore) {
      bestScore = v;
      best = s;
    }
  }
  if (!centred || (bestScore - centred) / centred < FOCAL_GUESS.minGain) {
    return 0.5;
  }
  return 0.5 + (best / (n - size) - 0.5) * FOCAL_GUESS.reach;
}

/** Where a photo's subject is, as its focal point: across only (see the
 * top of this file); a photo no phone crops stays centred. */
export function guessFocal(photo: PhotoSample): FocalPoint {
  const sample = shrink(photo, FOCAL_GUESS.samplePx);
  const { data, width: w, height: h } = sample;
  const aspect = photo.aspect ?? w / h;
  if (aspect <= PHONE_ASPECT) return DEFAULT_FOCAL;
  const map = standsOut(sample);
  const cols = new Float64Array(w);
  for (let y = 0; y < h; y++) {
    const middle = Math.exp(
      -(((y + 0.5) / h - 0.5) ** 2) / (2 * FOCAL_GUESS.band ** 2)
    );
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4;
      const people = skin(data[k], data[k + 1], data[k + 2])
        ? FOCAL_GUESS.skin
        : 0;
      cols[x] += (map[y * w + x] + people) * middle;
    }
  }
  return { x: bestAlong(cols, PHONE_ASPECT / aspect), y: 0.5 };
}

/** A photo file's guessed focal point (the centre if it can't be read). */
export async function guessFocalOf(blob: Blob): Promise<FocalPoint> {
  // The same copy the import reads (its default size), so a photo gets
  // the same guess however it arrives.
  const sample = await samplePhoto(blob).catch(() => null);
  return sample ? guessFocal(sample) : DEFAULT_FOCAL;
}

/** Sends a new photo's focal point with its upload (`addPhoto`). */
export function appendFocal(form: FormData, focal: FocalPoint) {
  form.append("focalX", String(focal.x));
  form.append("focalY", String(focal.y));
}
