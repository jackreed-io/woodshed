import { mod12 } from './keys';

/**
 * Practice patterns: the standard ways of running arpeggios and scales through
 * a set of chord changes, from "up from the root" to a line that never
 * restarts. Each is rated 1–5 for how hard it is to keep up with.
 * A pattern only decides which pitches to play; the instrument decides where.
 */

export type PatternId = 'upDown' | 'up' | 'down' | 'alternate' | 'guide' | 'twoOctaves' | 'inversions' | 'thirds' | 'groups' | 'climber' | 'upScaleDown' | 'approach' | 'flow';
export type Pace = 'quarter' | 'eighth' | 'triplet';
export const PACES: { id: Pace; label: string; beats: number }[] = [
  { id: 'quarter', label: '♩ quarters', beats: 1 },
  { id: 'eighth', label: '♪ eighths', beats: 0.5 },
  { id: 'triplet', label: 'triplets', beats: 1 / 3 },
];

export interface PracticePattern {
  id: PatternId;
  label: string;
  /** 1 (first week) … 5 (a real workout). */
  level: number;
  about: string;
  /** Uses the scale even when arpeggios are chosen. */
  usesScale?: boolean;
}

export const PATTERNS: PracticePattern[] = [
  { id: 'upDown', label: 'One octave, up and down', level: 1, about: 'Root up to the next root and back, on every chord.' },
  { id: 'up', label: 'Up from the root', level: 1, about: 'Start on the root of each chord and climb.' },
  { id: 'down', label: 'Down from the top', level: 1, about: 'Start on the highest root of each chord and come down.' },
  { id: 'guide', label: '3rds and 7ths only', level: 2, about: 'Just the two notes that define each chord, held long. The skeleton of the harmony.' },
  { id: 'alternate', label: 'Up one chord, down the next', level: 2, about: 'Climb the first chord, come down the second, and keep swapping.' },
  { id: 'twoOctaves', label: 'Two octaves, up and down', level: 3, about: 'Root to the root two octaves higher and back.' },
  { id: 'inversions', label: 'Start on each chord tone', level: 3, about: 'First chord from its root, the next from its 3rd, then the 5th, then the 7th: the arpeggio in every inversion.' },
  { id: 'thirds', label: 'Skipping (in thirds)', level: 3, about: 'Up two, back one: 1-3, 2-4, 3-5 … the classic scale pattern.' },
  { id: 'groups', label: 'Groups of three', level: 3, about: '1-2-3, 2-3-4, 3-4-5 … each group starts one step higher.' },
  { id: 'climber', label: '1-2-3-5, then 3-4-5-7', level: 3, about: 'Two four-note cells from the scale that outline the chord and still sound like a melody.', usesScale: true },
  { id: 'upScaleDown', label: 'Arpeggio up, scale down', level: 4, about: 'Climb the chord tones, then come down the scale so the line joins on to the next chord.', usesScale: true },
  { id: 'approach', label: 'Approach from a half step below', level: 4, about: 'Every chord tone gets a note a half step under it first. The start of bebop.' },
  { id: 'flow', label: 'Never restart', level: 5, about: 'One unbroken line: when the chord changes, carry on from the nearest note of the new chord.' },
];

/** What a pattern needs to know about one chord. All pitch lists are lowest first. */
export interface PracticeChord {
  start: number;
  beats: number;
  rootPc: number;
  /** The notes of whatever is being practised (arpeggio, triad or scale) in reach. */
  pool: number[];
  /** Chord tones in reach. */
  chordPool: number[];
  /** The whole chord scale in reach. */
  scalePool: number[];
}

export interface PracticeNote {
  start: number;
  beats: number;
  /** Index into the chords given. */
  chord: number;
  midi: number;
}

const bounce = (lo: number, hi: number, from: number, dir: number, count: number): number[] => {
  const out: number[] = [];
  let at = from;
  let d = hi === lo ? 0 : dir;
  for (let n = 0; n < count; n++) {
    out.push(at);
    if (at + d > hi || at + d < lo) d = -d;
    at += d;
  }
  return out;
};
/** Run one way, and jump back to the start when the end is reached. */
const restart = (lo: number, hi: number, from: number, dir: number, count: number): number[] => {
  const out: number[] = [];
  let at = from;
  for (let n = 0; n < count; n++) {
    out.push(at);
    at += dir;
    if (at > hi || at < lo) at = from;
  }
  return out;
};
const rootsIn = (pool: number[], rootPc: number) => pool.map((m, i) => (mod12(m) === mod12(rootPc) ? i : -1)).filter((i) => i >= 0);
const nearest = (pool: number[], midi: number) => pool.reduce((best, m, i) => (Math.abs(m - midi) < Math.abs(pool[best] - midi) ? i : best), 0);

/** The notes of a pattern through a set of chords, in steady notes `beatsPerNote` long. */
export function practiceLine(chords: PracticeChord[], pattern: PatternId, beatsPerNote = 0.5): PracticeNote[] {
  const out: PracticeNote[] = [];
  let last: number | null = null;
  let dir = 1;
  chords.forEach((c, i) => {
    const usesScale = PATTERNS.find((p) => p.id === pattern)?.usesScale;
    const pool = usesScale && c.scalePool.length ? c.scalePool : c.pool;
    if (!pool.length) return;
    const per = pattern === 'guide' ? Math.max(1, c.beats / 2) : beatsPerNote;
    const count = Math.max(1, Math.round(c.beats / per));
    const roots = rootsIn(pool, c.rootPc);
    const lowRoot = roots[0] ?? 0;
    const highRoot = roots[roots.length - 1] ?? pool.length - 1;
    const octave = roots.find((r) => r > lowRoot) ?? pool.length - 1;
    const top = pool.length - 1;
    let midis: number[];
    switch (pattern) {
      case 'up':
        midis = restart(lowRoot, top, lowRoot, 1, count).map((k) => pool[k]);
        break;
      case 'down':
        midis = restart(0, highRoot, highRoot, -1, count).map((k) => pool[k]);
        break;
      case 'upDown':
        midis = bounce(lowRoot, octave, lowRoot, 1, count).map((k) => pool[k]);
        break;
      case 'twoOctaves': {
        const second = roots.find((r) => r > octave) ?? top;
        midis = bounce(lowRoot, second, lowRoot, 1, count).map((k) => pool[k]);
        break;
      }
      case 'alternate':
        midis = (i % 2 === 0 ? restart(lowRoot, top, lowRoot, 1, count) : restart(0, highRoot, highRoot, -1, count)).map((k) => pool[k]);
        break;
      case 'inversions': {
        // which chord tone to start from: root, then 3rd, then 5th, then 7th
        const span = Math.max(1, octave - lowRoot);
        const from = Math.min(top, lowRoot + (i % span));
        midis = restart(from, Math.min(top, from + span), from, 1, count).map((k) => pool[k]);
        break;
      }
      case 'thirds': {
        const idx: number[] = [];
        for (let k = lowRoot; idx.length < count; k++) {
          const a = lowRoot + ((k - lowRoot) % Math.max(1, top - lowRoot - 1));
          idx.push(a, Math.min(top, a + 2));
        }
        midis = idx.slice(0, count).map((k) => pool[k]);
        break;
      }
      case 'groups': {
        const idx: number[] = [];
        for (let k = 0; idx.length < count; k++) {
          const a = lowRoot + (k % Math.max(1, top - lowRoot - 1));
          idx.push(a, Math.min(top, a + 1), Math.min(top, a + 2));
        }
        midis = idx.slice(0, count).map((k) => pool[k]);
        break;
      }
      case 'climber': {
        const cell = [0, 1, 2, 4, 2, 3, 4, 6].map((s) => Math.min(top, lowRoot + s));
        midis = Array.from({ length: count }, (_, n) => pool[cell[n % cell.length]]);
        break;
      }
      case 'upScaleDown': {
        const chordLow = rootsIn(c.chordPool, c.rootPc)[0] ?? 0;
        const up = Math.max(1, Math.min(4, Math.ceil(count / 2)));
        const rising = c.chordPool.length ? restart(chordLow, c.chordPool.length - 1, chordLow, 1, up).map((k) => c.chordPool[k]) : [];
        const peak = rising[rising.length - 1] ?? pool[lowRoot];
        const from = nearest(pool, peak);
        const falling = bounce(0, top, Math.max(0, from - 1), -1, Math.max(0, count - rising.length)).map((k) => pool[k]);
        midis = [...rising, ...falling];
        break;
      }
      case 'approach': {
        const tones = c.chordPool.length ? c.chordPool : pool;
        const low = rootsIn(tones, c.rootPc)[0] ?? 0;
        const targets = restart(low, tones.length - 1, low, 1, Math.ceil(count / 2)).map((k) => tones[k]);
        midis = targets.flatMap((t) => [t - 1, t]).slice(0, count);
        break;
      }
      case 'guide': {
        const guides = c.chordPool.filter((m) => [3, 4, 10, 11, 9].includes(mod12(m - c.rootPc)));
        const from = guides.length ? guides : pool;
        const start = last === null ? Math.floor(from.length / 2) : nearest(from, last);
        midis = Array.from({ length: count }, (_, n) => from[Math.max(0, Math.min(from.length - 1, start + (n % 2 === 0 ? 0 : start + 1 < from.length ? 1 : -1)))]);
        break;
      }
      default: {
        // flow: carry on from the nearest note, in the same direction
        let at = last === null ? lowRoot : nearest(pool, last + dir);
        midis = [];
        for (let n = 0; n < count; n++) {
          midis.push(pool[at]);
          if (pool.length > 1) {
            if (at + dir > top || at + dir < 0) dir = -dir;
            at += dir;
          }
        }
      }
    }
    midis.forEach((midi, n) => out.push({ start: c.start + n * per, beats: per, chord: i, midi }));
    last = midis[midis.length - 1] ?? last;
  });
  return out;
}
