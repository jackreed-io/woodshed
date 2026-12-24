import { FFT } from './fft';

/** Everything here works on one channel at this many samples a second. */
export const SR = 22050;

/** Every `by`-th sample, after taking out what is too high to keep. */
export function decimate(y: Float32Array, by: number): Float32Array {
  const half = by * 16;
  const h = new Float64Array(2 * half + 1);
  let sum = 0;
  for (let i = -half; i <= half; i++) {
    const x = (i * 0.9) / by;
    h[i + half] = (i === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x)) * (0.5 + 0.5 * Math.cos((Math.PI * i) / (half + 1)));
    sum += h[i + half];
  }
  const out = new Float32Array(Math.ceil(y.length / by));
  for (let o = 0; o < out.length; o++) {
    const c = o * by;
    let s = 0;
    const from = Math.max(-half, -c);
    const to = Math.min(half, y.length - 1 - c);
    for (let i = from; i <= to; i++) s += y[c + i] * h[i + half];
    out[o] = s / sum;
  }
  return out;
}

const DEC = 4;
const N = 8192;
export const BINS = 144;
/** Frames in ten seconds, the stretch the chord model reads at once. */
export const CHUNK_FRAMES = 108;
export const CHUNK_SECONDS = 10;
const HOP = 2048 / DEC;

/**
 * How loud each quarter-tone from C1 to B6 is, moment by moment (a constant-Q transform): what the
 * chord model listens to. Each pitch is measured over about 35 of its own waves, so low notes are
 * as sharp as high ones. `cents`: how far the recording is from A = 440.
 */
export class PitchView {
  private fft = new FFT(N);
  private at: Int32Array[] = [];
  private kr: Float64Array[] = [];
  private ki: Float64Array[] = [];
  private re = new Float64Array(N);
  private im = new Float64Array(N);
  constructor(cents = 0) {
    const sr = SR / DEC;
    const r = Math.pow(2, 1 / 24);
    const Q = (r * r + 1) / (r * r - 1);
    for (let b = 0; b < BINS; b++) {
      const f = 32.70319566 * Math.pow(2, b / 24 + cents / 1200);
      const len = (Q * sr) / f;
      const re = new Float64Array(N);
      const im = new Float64Array(N);
      let sum = 0;
      const from = Math.ceil(-len / 2);
      for (let i = from; i < len / 2; i++) sum += 0.5 + 0.5 * Math.cos((2 * Math.PI * i) / len);
      for (let i = from; i < len / 2; i++) {
        const w = (0.5 + 0.5 * Math.cos((2 * Math.PI * i) / len)) / sum;
        const k = (i + N) % N;
        re[k] = w * Math.cos((2 * Math.PI * f * i) / sr);
        im[k] = w * Math.sin((2 * Math.PI * f * i) / sr);
      }
      this.fft.run(re, im);
      const scale = Math.sqrt((Q * SR) / f) / N;
      const at: number[] = [];
      for (let k = 0; k < N / 2; k++) if (re[k] * re[k] + im[k] * im[k] > 1e-6) at.push(k);
      this.at.push(Int32Array.from(at));
      this.kr.push(Float64Array.from(at, (k) => re[k] * scale));
      this.ki.push(Float64Array.from(at, (k) => im[k] * scale));
    }
  }
  /** Ten seconds of `low` (already decimated by 4) from sample `from`, as frames × 144 loudnesses. */
  chunk(low: Float32Array, from: number): Float32Array {
    const { re, im } = this;
    const end = Math.min(low.length, from + Math.round((CHUNK_SECONDS * SR) / DEC));
    const out = new Float32Array(CHUNK_FRAMES * BINS);
    for (let t = 0; t < CHUNK_FRAMES; t++) {
      re.fill(0);
      im.fill(0);
      const c = from + t * HOP;
      const a = Math.max(from, c - N / 2);
      const z = Math.min(end, c + N / 2);
      for (let i = a; i < z; i++) re[(i - c + N) % N] = low[i];
      this.fft.run(re, im);
      for (let b = 0; b < BINS; b++) {
        const at = this.at[b];
        const kr = this.kr[b];
        const ki = this.ki[b];
        let sr = 0;
        let si = 0;
        for (let j = 0; j < at.length; j++) {
          const k = at[j];
          sr += re[k] * kr[j] + im[k] * ki[j];
          si += im[k] * kr[j] - re[k] * ki[j];
        }
        out[t * BINS + b] = Math.sqrt(sr * sr + si * si);
      }
    }
    return out;
  }
}

/** How far the recording is from A = 440, in cents (−50 to 50): old records and tapes often drift. */
export function tuningOf(low: Float32Array): number {
  const n = 8192;
  const fft = new FFT(n);
  const sr = SR / DEC;
  let sx = 0;
  let sy = 0;
  const frames = Math.min(60, Math.floor(low.length / n));
  for (let f = 0; f < frames; f++) {
    const from = Math.floor(((low.length - n) * f) / Math.max(1, frames - 1));
    const re = new Float64Array(n);
    const im = new Float64Array(n);
    for (let i = 0; i < n; i++) re[i] = low[from + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
    fft.run(re, im);
    const mag = new Float64Array(n / 2);
    let top = 0;
    for (let k = 0; k < n / 2; k++) top = Math.max(top, (mag[k] = Math.hypot(re[k], im[k])));
    if (top < 1e-3) continue;
    for (let k = Math.ceil((150 * n) / sr); k < (1500 * n) / sr; k++) {
      if (mag[k] < 0.08 * top || mag[k] < mag[k - 1] || mag[k] <= mag[k + 1]) continue;
      const a = Math.log(mag[k - 1] + 1e-12);
      const b = Math.log(mag[k] + 1e-12);
      const c = Math.log(mag[k + 1] + 1e-12);
      const hz = ((k + (0.5 * (a - c)) / (a - 2 * b + c)) * sr) / n;
      const semis = 12 * Math.log2(hz / 440);
      const w = Math.sqrt(mag[k] / top);
      sx += w * Math.cos(2 * Math.PI * semis);
      sy += w * Math.sin(2 * Math.PI * semis);
    }
  }
  return sx || sy ? (Math.atan2(sy, sx) / (2 * Math.PI)) * 100 : 0;
}
