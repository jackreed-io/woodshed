import { FFT } from './fft';
import { decimate, SR } from './sound';

const HOP = 256;
/** Onset moments a second. */
export const RATE = SR / 2 / HOP;
const SLOW = 45;
const FAST = 220;

/** How strongly something starts at each moment: the rise in loudness across the pitch bands. */
export function onsets(y: Float32Array): { all: Float64Array; low: Float64Array } {
  const x = decimate(y, 2);
  const n = 1024;
  const fft = new FFT(n);
  const bands = 40;
  const edge = Array.from({ length: bands + 1 }, (_, i) => Math.max(i + 1, Math.round((30 * Math.pow(5000 / 30, i / bands) * n) / (SR / 2))));
  const frames = Math.floor(x.length / HOP);
  const all = new Float64Array(frames);
  const low = new Float64Array(frames);
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  const win = Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
  let prev = new Float64Array(bands);
  for (let f = 0; f < frames; f++) {
    im.fill(0);
    for (let i = 0; i < n; i++) re[i] = (x[f * HOP + i - n / 2] ?? 0) * win[i];
    fft.run(re, im);
    const now = new Float64Array(bands);
    for (let b = 0; b < bands; b++) {
      let s = 0;
      for (let k = edge[b]; k < Math.max(edge[b] + 1, edge[b + 1]); k++) s += re[k] * re[k] + im[k] * im[k];
      now[b] = Math.log(1e-3 + s);
      const up = Math.max(0, now[b] - prev[b]);
      if (f) {
        all[f] += up;
        if (b < 10) low[f] += up;
      }
    }
    prev = now;
  }
  return { all: level(all), low: level(low) };
}

/** Take away the slow swell and even out loud and quiet stretches. */
function level(o: Float64Array): Float64Array {
  const w = Math.round(RATE * 1.5);
  const n = o.length;
  const s = new Float64Array(n + 1);
  const q = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    s[i + 1] = s[i] + o[i];
    q[i + 1] = q[i] + o[i] * o[i];
  }
  const whole = Math.sqrt(q[n] / Math.max(1, n)) || 1;
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - w);
    const b = Math.min(n, i + w);
    const m = (s[b] - s[a]) / (b - a);
    const sd = Math.sqrt(Math.max(0, (q[b] - q[a]) / (b - a) - m * m));
    out[i] = Math.max(0, o[i] - m) / (sd + 0.25 * whole);
  }
  return out;
}

/** The time between beats (in onset moments) through the song; it may drift, as players do. */
function periods(o: Float64Array): Float64Array {
  const step = Math.round(RATE / 2);
  const half = Math.round(RATE * 5);
  const tempos = Array.from({ length: 96 }, (_, i) => SLOW * Math.pow(FAST / SLOW, i / 95));
  const maxLag = Math.ceil((60 * RATE) / SLOW) * 2 + 2;
  const rows: Float64Array[] = [];
  for (let c = 0; c < Math.max(1, o.length); c += step) {
    const a = Math.max(0, c - half);
    const b = Math.min(o.length, c + half);
    const ac = new Float64Array(maxLag + 1);
    for (let l = 0; l <= maxLag; l++) {
      let s = 0;
      for (let i = a; i + l < b; i++) s += o[i] * o[i + l];
      ac[l] = s / Math.max(1, b - a - l * 0.5);
    }
    const at = (l: number) => {
      const i = Math.floor(l);
      return i + 1 > maxLag ? 0 : ac[i] + (l - i) * (ac[i + 1] - ac[i]);
    };
    const z = ac[0] || 1;
    rows.push(
      Float64Array.from(tempos, (bpm) => {
        const l = (60 * RATE) / bpm;
        const like = (at(l) + 0.5 * at(2 * l) + 0.25 * at(l / 2)) / z;
        return like * Math.exp(-0.5 * (Math.log2(bpm / 112) / 0.85) ** 2);
      }),
    );
  }
  // the song's own tempo pulls on every stretch, then the smoothest path through
  const mean = new Float64Array(tempos.length);
  for (const r of rows) r.forEach((v, i) => (mean[i] += v / rows.length));
  const n = tempos.length;
  let dp = rows[0].map((v, i) => v + mean[i]);
  const back: Int16Array[] = [];
  for (let t = 1; t < rows.length; t++) {
    const next = new Float64Array(n);
    const bk = new Int16Array(n);
    for (let i = 0; i < n; i++) {
      let best = -Infinity;
      for (let j = 0; j < n; j++) {
        const v = dp[j] - Math.min(1.6, 0.05 * Math.abs(i - j));
        if (v > best) {
          best = v;
          bk[i] = j;
        }
      }
      next[i] = best + rows[t][i] + mean[i];
    }
    back.push(bk);
    dp = next;
  }
  let s = dp.indexOf(Math.max(...dp));
  const path = [s];
  for (let t = back.length - 1; t >= 0; t--) path.push((s = back[t][s]));
  path.reverse();
  const out = new Float64Array(o.length);
  for (let i = 0; i < o.length; i++) {
    const p = Math.min(path.length - 1, i / step);
    const k = Math.floor(p);
    const l0 = (60 * RATE) / tempos[path[k]];
    const l1 = (60 * RATE) / tempos[path[Math.min(path.length - 1, k + 1)]];
    out[i] = Math.abs(Math.log2(l0 / l1)) > 0.3 ? l0 : l0 + (p - k) * (l1 - l0);
  }
  return out;
}

/** The beats, in seconds: the run of evenly spaced moments that lands on the most starts (Ellis, 2007). */
export function findBeats(o: Float64Array, faster = 1): number[] {
  const n = o.length;
  if (n < RATE * 3) return [];
  const per = periods(o);
  if (faster !== 1) for (let i = 0; i < n; i++) per[i] /= faster;
  const smooth = new Float64Array(n);
  for (let i = 0; i < n; i++) smooth[i] = 0.25 * (o[i - 1] ?? 0) + 0.5 * o[i] + 0.25 * (o[i + 1] ?? 0);
  const score = new Float64Array(n);
  const from = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const p = per[i];
    let best = 0;
    for (let j = Math.max(0, Math.round(i - 2 * p)); j <= i - p / 2; j++) {
      const v = score[j] - 12 * Math.log(((i - j) / p)) ** 2 * 4;
      if (v > best) {
        best = v;
        from[i] = j;
      }
    }
    score[i] = smooth[i] + best;
  }
  let end = n - 1;
  for (let i = Math.max(0, Math.floor(n - 1.5 * per[n - 1])); i < n; i++) if (score[i] > score[end]) end = i;
  const beats: number[] = [];
  for (let i = end; i >= 0; i = from[i]) {
    const a = smooth[i - 1] ?? 0;
    const b = smooth[i];
    const c = smooth[i + 1] ?? 0;
    const d = a - 2 * b + c;
    beats.push((i + (d < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / d)) : 0)) / RATE);
  }
  beats.reverse();
  // carry the beat back to the start of the song
  while (beats.length > 1 && beats[0] - (beats[1] - beats[0]) > 0) beats.unshift(beats[0] - (beats[1] - beats[0]));
  return beats;
}

/** How strongly things start around these moments, on average. */
function around(e: Float64Array, at: number[]): number {
  let s = 0;
  for (const t of at) {
    const f = Math.round(t * RATE);
    let m = 0;
    for (let k = f - 2; k <= f + 2; k++) m = Math.max(m, e[k] ?? 0);
    s += m;
  }
  return s / Math.max(1, at.length) + 0.05;
}

/**
 * Fast swing sounds like a song at half the speed. Two things give it away, the ones a player goes
 * by: a bass that walks on every beat, and a skip two thirds of the way to the next one. When both
 * are there at twice the speed, these are the real beats; otherwise null.
 */
export function swingBeats(slow: number[], all: Float64Array, low: Float64Array): number[] | null {
  const gap = (b: number[]) => b.slice(1).map((x, i) => x - b[i]).sort((x, y) => x - y)[(b.length - 1) >> 1];
  if (slow.length < 12) return null;
  const bpm = 120 / gap(slow);
  if (bpm < 130 || bpm > 255) return null;
  const fast = findBeats(all.map((v, i) => v + 2 * low[i]), 2);
  if (fast.length < slow.length * 1.6) return null;
  // a band that swings keeps time; beats that lurch are a wrong guess
  const mid = gap(fast);
  const lurch = fast.slice(1).reduce((x, b, i) => x + Math.abs(b - fast[i] - mid), 0) / fast.length / mid;
  if (lurch > 0.06) return null;
  const part = (f: number) => fast.slice(1).map((x, i) => fast[i] + f * (x - fast[i]));
  const walk = Math.min(around(low, fast.filter((_, i) => i % 2 === 0)), around(low, fast.filter((_, i) => i % 2 === 1)));
  const skip = around(all, part(0.66)) / around(all, part(0.4));
  return walk > 1.1 && walk > 1.5 * around(low, part(0.45)) && skip > 1.15 ? fast : null;
}
/**
 * The beat can lock onto the "and" when the off-beats are the loud ones (a strummed backbeat, a
 * reggae chop). Chords change on the beat more than between beats, so they settle it.
 * `changes`: the moments (seconds) where the harmony clearly moves.
 */
export function settleBeats(beats: number[], changes: number[], all: Float64Array, low: Float64Array): number[] {
  if (beats.length < 3) return beats;
  const mids = beats.slice(1).map((b, i) => (b + beats[i]) / 2);
  let onBeat = 0;
  let between = 0;
  let i = 0;
  for (const t of changes) {
    while (i < beats.length - 2 && beats[i + 1] <= t) i++;
    const ph = (t - beats[i]) / (beats[i + 1] - beats[i]);
    if (ph < 0 || ph > 1) continue;
    if (ph < 0.25 || ph >= 0.75) onBeat++;
    else between++;
  }
  const lean = Math.log((between + 3) / (onBeat + 3)) + 2 * Math.log(around(all, mids) / around(all, beats)) + Math.log(around(low, mids) / around(low, beats));
  if (lean < 0.5) return beats;
  const first = beats[0] - (beats[1] - beats[0]) / 2;
  return first > 0 ? [first, ...mids] : mids;
}
