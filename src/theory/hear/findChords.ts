import type { ListenAnalysis } from '../listen';
import { spellPcInKey } from '../keys';
import { findBeats, onsets, RATE, settleBeats, swingBeats } from './beats';
import { ChordNet, CLASSES, KIND_TONES, KINDS, runNet } from './chordNet';
import { BINS, CHUNK_FRAMES, CHUNK_SECONDS, decimate, PitchView, SR, tuningOf } from './sound';

/** The recording has no steady beat to hang chords on (or is too short). */
export class NoBeat extends Error {}

const KK = [
  [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88],
  [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17],
];
const MAJOR = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const MINOR = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];

/** The best path through scores[moment][state], where changing costs `change(moment)`. */
export function smoothest(scores: Float64Array[], change: (t: number) => number): number[] {
  const s = scores[0].length;
  let dp = Float64Array.from(scores[0]);
  const back: Int32Array[] = [];
  for (let t = 1; t < scores.length; t++) {
    let top = 0;
    for (let i = 1; i < s; i++) if (dp[i] > dp[top]) top = i;
    const move = dp[top] - change(t);
    const bk = new Int32Array(s);
    const next = new Float64Array(s);
    for (let i = 0; i < s; i++) {
      const go = move > dp[i];
      bk[i] = go ? top : i;
      next[i] = (go ? move : dp[i]) + scores[t][i];
    }
    back.push(bk);
    dp = next;
  }
  let at = dp.indexOf(Math.max(...dp));
  const path = [at];
  for (let t = back.length - 1; t >= 0; t--) path.push((at = back[t][at]));
  return path.reverse();
}

/** How much the bass counts for on the one. */
const BASS = 2;
/** Runs of the same thing: [value, from, to). */
function runs(path: number[]): [number, number, number][] {
  const out: [number, number, number][] = [];
  path.forEach((v, i) => (out.length && out[out.length - 1][0] === v ? (out[out.length - 1][2] = i + 1) : out.push([v, i, i + 1])));
  return out;
}

/**
 * How many beats in a bar and which beat is one: chords mostly change on the one, and the bass and
 * drums lean on it. Three only when it is clearly three.
 */
export function findBars(lean: number[]): { beatsPerBar: number; firstDownbeat: number } {
  const best = (per: number) => {
    const sums = Array.from({ length: per }, (_, p) => {
      let s = 0;
      let n = 0;
      for (let i = p; i < lean.length; i += per) {
        s += lean[i];
        n++;
      }
      return n ? s / n : 0;
    });
    const p = sums.indexOf(Math.max(...sums));
    const mean = sums.reduce((a, b) => a + b, 0) / per;
    return { p, edge: sums[p] - mean };
  };
  const four = best(4);
  const three = best(3);
  return three.edge > 1.5 * four.edge + 1e-6 ? { beatsPerBar: 3, firstDownbeat: three.p } : { beatsPerBar: 4, firstDownbeat: four.p };
}

export interface HearOptions {
  title: string;
  net: ChordNet;
  /** 0 to 1, now and then. */
  onProgress?: (done: number) => void;
  /** Called between pieces of work, so a page without a worker can breathe. */
  rest?: () => Promise<void>;
}

/**
 * A recording (one channel, 22,050 samples a second) in; its beats, bars, chords and keys out, in
 * the same shape as an analysis file. No notes: only the chords are worked out here.
 */
export async function findChords(sound: Float32Array, { title, net, onProgress, rest }: HearOptions): Promise<ListenAnalysis> {
  const duration = sound.length / SR;
  // even out quiet recordings: the model was taught on finished records
  let sq = 0;
  for (let i = 0; i < sound.length; i += 7) sq += sound[i] * sound[i];
  const rms = Math.sqrt(sq / Math.max(1, sound.length / 7));
  if (duration < 8 || rms < 1e-4) throw new NoBeat();
  const gain = Math.max(0.5, Math.min(30, 0.13 / rms));
  const y = sound.map((v) => v * gain);
  onProgress?.(0.02);
  await rest?.();

  const { all, low: thump } = onsets(y);
  let beats = findBeats(all).filter((b) => b < duration - 0.05);
  if (beats.length < 12) throw new NoBeat();
  onProgress?.(0.1);
  await rest?.();

  const low = decimate(y, 4);
  const cents = tuningOf(low);
  const view = new PitchView(cents);
  const chunks = Math.ceil(duration / CHUNK_SECONDS);
  const frames = chunks * CHUNK_FRAMES;
  const probs = new Float32Array(frames * CLASSES);
  const chroma = new Float32Array(frames * 12);
  const bass = new Float32Array(frames * 12);
  const per = (CHUNK_SECONDS * SR) / 4;
  for (let c = 0; c < chunks; c++) {
    const from = Math.round(c * per);
    const loud = view.chunk(low, from);
    probs.set(runNet(net, loud), c * CHUNK_FRAMES * CLASSES);
    for (let t = 0; t < CHUNK_FRAMES; t++) for (let b = 0; b < BINS; b++) {
      const at = (c * CHUNK_FRAMES + t) * 12 + (Math.round(b / 2) % 12);
      chroma[at] += loud[t * BINS + b];
      if (b < 44) bass[at] += loud[t * BINS + b];
    }
    onProgress?.(0.1 + (0.88 * (c + 1)) / chunks);
    await rest?.();
  }

  // where the harmony clearly moves: one chord held a while, then another held a while
  const heard = Array.from({ length: Math.min(frames, Math.floor((duration * CHUNK_FRAMES) / CHUNK_SECONDS)) }, (_, f) => {
    let top = 0;
    for (let k = 1; k < CLASSES; k++) if (probs[f * CLASSES + k] > probs[f * CLASSES + top]) top = k;
    return top;
  });
  const held = runs(heard);
  const moves = held.filter(([, a, b], i) => i && b - a > 6 && held[i - 1][2] - held[i - 1][1] > 6).map(([, a]) => (a * CHUNK_SECONDS) / CHUNK_FRAMES);
  const swung = swingBeats(beats, all, thump);
  beats = swung ?? settleBeats(beats, moves, all, thump);

  // ── what sounds on each beat ──
  const nb = beats.length;
  const frameAt = (s: number) => Math.max(0, Math.min(frames - 1, Math.round((s * CHUNK_FRAMES) / CHUNK_SECONDS)));
  const on: Float64Array[] = [];
  const tones: Float64Array[] = [];
  const deep: Float64Array[] = []; // the bass: which pitch it is on at the start of each beat
  for (let i = 0; i < nb; i++) {
    const a = frameAt(beats[i]);
    const z = Math.max(a + 1, frameAt(beats[i + 1] ?? Math.min(duration, beats[i] + (beats[i] - beats[i - 1]))));
    const p = new Float64Array(CLASSES);
    const ch = new Float64Array(12);
    for (let f = a; f < z; f++) {
      for (let k = 0; k < CLASSES; k++) p[k] += probs[f * CLASSES + k] / (z - a);
      for (let k = 0; k < 12; k++) ch[k] += chroma[f * 12 + k];
    }
    on.push(p);
    const under = new Float64Array(12);
    for (let f = a; f < Math.max(a + 1, z - 1); f++) for (let k = 0; k < 12; k++) under[k] += bass[f * 12 + k];
    const sum = under.reduce((x, v) => x + v, 0) || 1;
    deep.push(under.map((v) => v / sum));
    const top = Math.max(...ch) || 1;
    const v = new Float64Array(12);
    for (let k = 0; k < 168; k++) for (const iv of KIND_TONES[k % 14]) v[(Math.floor(k / 14) + iv) % 12] += p[k];
    for (let k = 0; k < 12; k++) v[k] += ch[k] / top;
    tones.push(v);
  }
  const say = on.map((p) => p.map((v, k) => (k === 168 ? -8 : Math.log(v + 0.002))));

  // ── bars: where chords change, and where the low end lands ──
  const first = smoothest(say, () => 2);
  const lean = first.map((s, i) => {
    const f = Math.round(beats[i] * RATE);
    let hit = 0;
    for (let k = f - 2; k <= f + 2; k++) hit = Math.max(hit, thump[k] ?? 0);
    // on the one the bass is mostly on the root, and after it walks off
    const home = s < 168 ? deep[i][Math.floor(s / 14)] : 0;
    return (i && s !== first[i - 1] ? 1 : 0) + 0.12 * Math.min(4, hit) + 0.6 * home;
  });
  const { beatsPerBar, firstDownbeat } = findBars(lean);
  // the bass mostly plays the root on the one: it tells apart chords made of the same notes (Am7 and C6)
  const told = say.map((v, i) => {
    const b = (((i - firstDownbeat) % beatsPerBar) + beatsPerBar) % beatsPerBar;
    const w = BASS * (b === 0 ? 1 : beatsPerBar === 4 && b === 2 ? 0.5 : 0);
    return w ? v.map((x, k) => (k < 168 ? x + w * Math.log(deep[i][Math.floor(k / 14)] + 0.05) : x + w * Math.log(0.12))) : v;
  });
  const chordsAt = smoothest(told, (t) => {
    const b = (((t - firstDownbeat) % beatsPerBar) + beatsPerBar) % beatsPerBar;
    return b === 0 ? 1.4 : beatsPerBar === 4 && b === 2 ? 2 : 2.8;
  });

  // ── keys: the scale that fits about eight bars around each beat ──
  const shapes = Array.from({ length: 24 }, (_, k) => {
    const p = KK[k < 12 ? 0 : 1];
    const m = p.reduce((a, b) => a + b, 0) / 12;
    const sd = Math.sqrt(p.reduce((a, b) => a + (b - m) ** 2, 0) / 12);
    return Array.from({ length: 12 }, (_, pc) => (p[(pc - (k % 12) + 12) % 12] - m) / sd);
  });
  const keyScores = tones.map((_, i) => {
    const v = new Float64Array(12);
    for (let j = Math.max(0, i - 16); j < Math.min(nb, i + 16); j++) for (let k = 0; k < 12; k++) v[k] += tones[j][k];
    const m = v.reduce((a, b) => a + b, 0) / 12;
    const sd = Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / 12) || 1;
    return Float64Array.from(shapes, (s) => (3 * s.reduce((a, w, k) => a + (w * (v[k] - m)) / sd, 0)) / 12);
  });
  const keys: ListenAnalysis['keys'] = [];
  for (const [k, a, b] of runs(smoothest(keyScores, () => 14))) {
    const last = keys[keys.length - 1];
    const minor = k >= 12;
    const tonic = (minor ? MINOR : MAJOR)[k % 12];
    const mode = minor ? 'minor' : 'major';
    if (last && (b - a < 16 || (last.tonic === tonic && last.mode === mode))) last.endBeat = b;
    else keys.push({ tonic, mode, startBeat: a, endBeat: b });
  }

  const chords: ListenAnalysis['chords'] = runs(chordsAt).map(([k, a, b]) => {
    if (k >= 168) return { symbol: 'N', startBeat: a, endBeat: b };
    const key = keys.find((x) => a < x.endBeat) ?? keys[keys.length - 1];
    const root = Math.floor(k / 14);
    // how sure: everything heard on this root with the same third
    const minor = KIND_TONES[k % 14].includes(3);
    let fit = 0;
    for (let i = a; i < b; i++) for (let q = 0; q < 14; q++) if (KIND_TONES[q].includes(3) === minor) fit += on[i][root * 14 + q] / (b - a);
    return { symbol: spellPcInKey(root, key) + KINDS[k % 14], startBeat: a, endBeat: b, fit: Math.round(fit * 100) / 100 };
  });
  const gaps = beats.slice(1).map((b, i) => b - beats[i]).sort((a, b) => a - b);
  onProgress?.(1);
  return {
    woodshedListen: 1,
    title,
    duration,
    tempo: Math.round(600 / gaps[gaps.length >> 1]) / 10,
    beatsPerBar,
    firstDownbeat,
    beats: beats.map((b) => Math.round(b * 1000) / 1000),
    chords,
    keys,
    notes: [],
    melody: [],
    ...(Math.abs(cents) >= 12 ? { cents: Math.round(cents) } : {}),
  };
}
