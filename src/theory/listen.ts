import { parseChord, transposeChordSymbol } from './chords';
import { romanIn } from './cadence';
import { Key, Mode, mod12, pcOf, spellPcInKey, transposeKey } from './keys';

/**
 * A recording's analysis: where the beats fall, the chords and keys beat by beat, and the
 * notes heard (polyphonic, from a transcription) with a guess at the melody. Times are in
 * seconds of the recording; chords and keys are indexed by beat. Made outside the app for
 * now (scripts/listen/analyze.py); everything here is concert pitch.
 */
export interface ListenAnalysis {
  woodshedListen: 1;
  title: string;
  duration: number;
  tempo: number;
  beatsPerBar: number;
  /** Index of the first beat that starts a bar (beats before it are a pickup). */
  firstDownbeat: number;
  beats: number[];
  chords: { symbol: string; startBeat: number; endBeat: number; fit?: number }[];
  keys: { tonic: string; mode: Mode; startBeat: number; endBeat: number }[];
  /** [start s, end s, midi, loudness 0–1] */
  notes: [number, number, number, number][];
  /** [start s, end s, midi] */
  melody: [number, number, number][];
  /**
   * Notes per separated part, when the song was split: vocals (or lead), bass, guitar, keys, other.
   * [start s, end s, midi] or [start s, end s, midi, loudness].
   */
  parts?: Record<string, number[][]>;
  /** Which separated stem the lead line was taken from, when it isn't the voice. */
  leadStem?: string;
  /** How far the recording sits from A = 440, in hundredths of a half step, when it is enough to hear. */
  cents?: number;
}

/** The separated stem (audio part) a transcribed part comes from. */
export function stemOfPart(part: string, a: Pick<ListenAnalysis, 'leadStem'>): string {
  return part === 'lead' ? (a.leadStem ?? 'other') : part === 'keys' ? 'piano' : part;
}

/**
 * The notes to show and play: with parts, only those of the stems that are switched on (the lead
 * line marked as melody); without, every note heard. [start, end, midi, loudness, melody?]
 */
export function audibleNotes(a: ListenAnalysis, stemOn: (stem: string) => boolean): [number, number, number, number, boolean][] {
  if (!a.parts) {
    const mel = new Set(a.melody.map(([t0, , m]) => `${t0.toFixed(2)}:${m}`));
    return a.notes.map(([t0, t1, m, v]) => [t0, t1, m, v, mel.has(`${t0.toFixed(2)}:${m}`)]);
  }
  const out: [number, number, number, number, boolean][] = [];
  for (const [part, notes] of Object.entries(a.parts)) {
    if (!stemOn(stemOfPart(part, a))) continue;
    const lead = part === 'vocals' || part === 'lead';
    for (const n of notes) out.push([n[0], n[1], n[2], n[3] ?? (lead ? 0.8 : 0.6), lead]);
  }
  return out.sort((x, y) => x[0] - y[0] || x[2] - y[2]);
}

/** Check a parsed file really is an analysis (and fill anything optional). */
export function readAnalysis(raw: unknown): ListenAnalysis | null {
  const d = raw as Partial<ListenAnalysis> | null;
  if (!d || d.woodshedListen !== 1 || !Array.isArray(d.beats) || d.beats.length < 2 || !Array.isArray(d.chords)) return null;
  return {
    woodshedListen: 1,
    title: String(d.title ?? 'Untitled'),
    duration: Number(d.duration) || d.beats[d.beats.length - 1],
    tempo: Number(d.tempo) || 100,
    beatsPerBar: d.beatsPerBar && d.beatsPerBar > 1 ? d.beatsPerBar : 4,
    firstDownbeat: Math.max(0, Math.min(d.firstDownbeat ?? 0, (d.beatsPerBar ?? 4) - 1)),
    beats: d.beats,
    chords: d.chords,
    keys: Array.isArray(d.keys) && d.keys.length ? d.keys : [{ tonic: 'C', mode: 'major', startBeat: 0, endBeat: d.beats.length }],
    notes: Array.isArray(d.notes) ? d.notes : [],
    melody: Array.isArray(d.melody) ? d.melody : [],
    parts: d.parts && typeof d.parts === 'object' ? d.parts : undefined,
    leadStem: d.leadStem,
    cents: typeof d.cents === 'number' ? d.cents : undefined,
  };
}

/** Where in the beat grid a moment of the recording falls (fractional; before the first beat it is negative). */
export function beatAt(beats: number[], t: number): number {
  const n = beats.length;
  if (t < beats[0]) return -(beats[0] - t) / (beats[1] - beats[0]);
  if (t >= beats[n - 1]) return n - 1 + (t - beats[n - 1]) / (beats[n - 1] - beats[n - 2]);
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (beats[mid] <= t) lo = mid;
    else hi = mid;
  }
  return lo + (t - beats[lo]) / (beats[hi] - beats[lo]);
}

/** The moment of the recording at a (fractional) beat. */
export function timeAt(beats: number[], b: number): number {
  const n = beats.length;
  if (b <= 0) return beats[0] + b * (beats[1] - beats[0]);
  if (b >= n - 1) return beats[n - 1] + (b - (n - 1)) * (beats[n - 1] - beats[n - 2]);
  const i = Math.floor(b);
  return beats[i] + (b - i) * (beats[i + 1] - beats[i]);
}

/** Index of the chord (or key) section sounding at a beat, or -1. */
export function spanAt<T extends { startBeat: number; endBeat: number }>(spans: T[], beat: number): number {
  const b = Math.floor(beat);
  let lo = 0;
  let hi = spans.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (spans[mid].endBeat <= b) lo = mid + 1;
    else if (spans[mid].startBeat > b) hi = mid - 1;
    else return mid;
  }
  return -1;
}

export function keyOf(k: { tonic: string; mode: Mode }): Key {
  return { tonic: k.tonic, mode: k.mode };
}

/** The bars of the recording: each a run of beat indexes (the first may be a short pickup). */
export function barsOf(a: ListenAnalysis): number[][] {
  const bars: number[][] = [];
  if (a.firstDownbeat > 0) bars.push(Array.from({ length: a.firstDownbeat }, (_, i) => i));
  for (let b = a.firstDownbeat; b < a.beats.length; b += a.beatsPerBar) bars.push(Array.from({ length: Math.min(a.beatsPerBar, a.beats.length - b) }, (_, i) => b + i));
  return bars;
}

/**
 * "Simple chords", as Chordify offers: sevenths, sixths and sus chords become the plain triad
 * (m7b5 and dim become dim). A slash bass is kept.
 */
export function simpleChord(symbol: string): string {
  const c = parseChord(symbol);
  if (!c) return symbol;
  const s = c.suffix;
  const triad = /^(m7b5|dim)/.test(s) ? 'dim' : /^(aug|\+)/.test(s) ? 'aug' : /^(m(?!aj)|min|-)/.test(s) ? 'm' : '';
  return c.root + triad + (c.bass ? `/${c.bass}` : '');
}

/** A chord as an instrument reads it (B♭ clarinet +2, E♭ sax +9), spelled for the key it reads in. */
export function chordFor(symbol: string, transpose: number, key: Key): string {
  if (symbol === 'N') return symbol;
  if (mod12(transpose)) return transposeChordSymbol(symbol, transpose, transposeKey(key, transpose));
  // same pitch: still spell the root (and bass) the way the key writes it (F♯ in G minor, not G♭)
  const c = parseChord(symbol);
  if (!c) return symbol;
  return spellPcInKey(c.rootPc, key) + c.suffix + (c.bass ? '/' + spellPcInKey(pcOf(c.bass), key) : '');
}

/** What job the chord does in the key, as a roman numeral (ii7, V7, ♭VI…), or '' for no chord. */
export function romanOf(symbol: string, key: Key): string {
  const c = parseChord(symbol);
  return c ? romanIn(c, key) : '';
}

/** Name a key change for a player: "to A minor (up a 4th)" style relation between two keys. */
export function keyMove(from: Key, to: Key): string {
  const d = mod12(pcOf(to.tonic) - pcOf(from.tonic));
  if (d === 0 && from.mode !== to.mode) return to.mode === 'minor' ? 'parallel minor' : 'parallel major';
  if (from.mode === 'major' && to.mode === 'minor' && d === 9) return 'relative minor';
  if (from.mode === 'minor' && to.mode === 'major' && d === 3) return 'relative major';
  const steps = ['', 'up a half step', 'up a whole step', 'up a minor 3rd', 'up a major 3rd', 'up a 4th', 'a tritone away', 'up a 5th', 'down a major 3rd', 'down a minor 3rd', 'down a whole step', 'down a half step'];
  return steps[d];
}

/** A note of a line on the beat grid: start and length in beats. */
export interface GridNote {
  start: number;
  beats: number;
  midi: number;
}

/**
 * A transcribed line (seconds) put on the recording's beat grid, readable as notation: starts and
 * ends snapped to `step` (sixteenths), at least one step long, one note at a time (a note that
 * starts before the last one ends cuts it short; two at the same moment keep the first). A gap shorter
 * than `legato` beats is closed (a singer's breath between consonants), so the line reads as phrased.
 */
export function quantizeLine(notes: number[][], beats: number[], step = 0.25, legato = 0.5): GridNote[] {
  const snap = (b: number) => Math.round(b / step) * step;
  const raw = notes
    .map((n) => {
      const s = snap(beatAt(beats, n[0]));
      const e = Math.max(s + step, snap(beatAt(beats, n[1])));
      return { start: s, beats: e - s, midi: n[2] };
    })
    .sort((x, y) => x.start - y.start);
  const out: GridNote[] = [];
  for (const n of raw) {
    const prev = out[out.length - 1];
    if (prev && n.start <= prev.start + 1e-9) continue;
    if (prev && n.start < prev.start + prev.beats) prev.beats = n.start - prev.start;
    out.push({ ...n });
  }
  const kept = out.filter((n) => n.beats > 1e-9);
  kept.forEach((n, i) => {
    const next = kept[i + 1];
    if (next && next.start - (n.start + n.beats) > 1e-9 && next.start - (n.start + n.beats) < legato - 1e-9) n.beats = next.start - n.start;
  });
  return kept;
}

/** Move a line by whole octaves so its middle sits in the middle of an instrument's range (low..high, written). */
export function octaveInto(midis: number[], low: number, high: number): number {
  if (!midis.length) return 0;
  const sorted = [...midis].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const k = Math.round(((low + high) / 2 - median) / 12);
  return k === 0 ? 0 : k * 12;
}

// ── Putting the count right ──────────────────────────────────────────
// The chords found in a recording can be right while the count is off. These put it right by hand.

type Span = { startBeat: number; endBeat: number };
const respan = <T extends Span>(spans: T[], to: (beat: number) => number, last: number): T[] =>
  spans
    .map((s) => ({ ...s, startBeat: Math.max(0, to(s.startBeat)), endBeat: Math.min(last, to(s.endBeat)) }))
    .filter((s) => s.endBeat > s.startBeat);
const wrap = (n: number, by: number) => ((n % by) + by) % by;

/** Make another beat the one: `by` beats later (or earlier, below zero). */
export const moveOne = (a: ListenAnalysis, by: number): ListenAnalysis => ({ ...a, firstDownbeat: wrap(a.firstDownbeat + by, a.beatsPerBar) });

/** Count another number of beats in each bar. */
export const countIn = (a: ListenAnalysis, beatsPerBar: number): ListenAnalysis => ({ ...a, beatsPerBar, firstDownbeat: wrap(a.firstDownbeat, beatsPerBar) });

/** Twice as many beats: for a fast song that was counted in half. */
export function twiceTheBeats(a: ListenAnalysis): ListenAnalysis {
  const beats = a.beats.flatMap((b, i) => (i + 1 < a.beats.length ? [b, (b + a.beats[i + 1]) / 2] : [b]));
  const to = (b: number) => (b >= a.beats.length ? beats.length : b * 2);
  return { ...a, beats, tempo: a.tempo * 2, chords: respan(a.chords, to, beats.length), keys: respan(a.keys, to, beats.length), firstDownbeat: wrap(a.firstDownbeat * 2, a.beatsPerBar) };
}

/** Half as many beats, keeping the one: for a slow song that was counted double. */
export function halfTheBeats(a: ListenAnalysis): ListenAnalysis {
  const odd = a.firstDownbeat % 2;
  const beats = a.beats.filter((_, i) => i % 2 === odd);
  if (beats.length < 4) return a;
  const to = (b: number) => (b >= a.beats.length ? beats.length : Math.round((b - odd) / 2 + 1e-9));
  return { ...a, beats, tempo: a.tempo / 2, chords: respan(a.chords, to, beats.length), keys: respan(a.keys, to, beats.length), firstDownbeat: wrap((a.firstDownbeat - odd) / 2, a.beatsPerBar) };
}

/** Move every beat half a beat later: for a count that landed on the "and". */
export function onTheAnd(a: ListenAnalysis): ListenAnalysis {
  const n = a.beats.length;
  return { ...a, beats: a.beats.map((b, i) => b + ((a.beats[i + 1] ?? 2 * b - a.beats[i - 1]) - b) / 2).filter((b, i) => i < n - 1 || b < a.duration) };
}

/** The recording's chords as an ordinary chart, for the band to play in any key at any tempo. */
export function chartOf(a: ListenAnalysis): string {
  const key = a.keys.reduce((x, k) => (k.endBeat - k.startBeat > x.endBeat - x.startBeat ? k : x));
  const cells = barsOf(a)
    .filter((b) => b.length === a.beatsPerBar)
    .map((b) => {
      const at = b.map((i) => a.chords[spanAt(a.chords, i)]?.symbol ?? 'N').map((s) => (s === 'N' ? 'N.C.' : s));
      if (at.every((s) => s === at[0])) return at[0];
      return at.map((s, i) => (i && s === at[i - 1] ? '.' : s)).join(' ');
    });
  while (cells.length > 1 && cells[0] === 'N.C.') cells.shift();
  while (cells.length > 1 && cells[cells.length - 1] === 'N.C.') cells.pop();
  const rows: string[] = [];
  for (let i = 0; i < cells.length; i += 4) rows.push(`| ${cells.slice(i, i + 4).join(' | ')} |`);
  return [`title: ${a.title.replace(/\s+/g, ' ')}`, `key: ${key.tonic}${key.mode === 'minor' ? 'm' : ''}`, `time: ${a.beatsPerBar}/4`, `tempo: ${Math.min(320, Math.max(30, Math.round(a.tempo)))}`, 'style: straight', ...rows].join('\n');
}
