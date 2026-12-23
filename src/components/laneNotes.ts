import { Note } from 'tonal';
import { InstrumentDef } from '../instruments/defs';
import { writtenContext } from '../instruments/transpose';
import { Chart } from '../theory/chart';
import { parseChord } from '../theory/chords';
import { Key, mod12, octaveForSpelling, pretty, spellPcInKey } from '../theory/keys';
import { buildToneSet } from '../theory/layers';
import { LineNote } from '../theory/melody';
import { toneColor } from '../theme';

const OUTSIDE = '#3f3b33';
export const LETTER_STEPS: Record<string, number> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };
/** The bottom line of the staff, in letter steps: E4 or G2. */
export const staffBottom = (clef: 'treble' | 'bass') => (clef === 'treble' ? 4 * 7 + 2 : 2 * 7 + 4);

export interface LaneNote {
  start: number;
  beats: number;
  /** As this player reads it (MIDI). */
  written: number;
  name: string;
  /** Lines and spaces above the bottom line. */
  step: number;
  color: string;
  degree: string;
}

export const symbolAt = (chart: Chart, beat: number) => {
  const bar = chart.bars[Math.min(chart.bars.length - 1, Math.floor(beat / chart.beatsPerBar))];
  const inBar = beat - Math.floor(beat / chart.beatsPerBar) * chart.beatsPerBar;
  return [...bar.spans].reverse().find((s) => s.start <= inBar + 1e-6)?.symbol ?? null;
};

/** Each note of a line as the player reads it: its spelling, its place on the staff, and its job in the chord. */
export function laneNotes(chart: Chart, line: LineNote[], def: InstrumentDef, clef: 'treble' | 'bass'): LaneNote[] {
  const bottom = staffBottom(clef);
  const cache = new Map<string, Map<number, { name: string; color: string; degree: string }>>();
  const tonesFor = (symbol: string | null, key: Key) => {
    const k = `${symbol ?? ''}|${key.tonic}${key.mode}`;
    if (!cache.has(k)) {
      const w = writtenContext(def, key, symbol);
      const set = buildToneSet({ chord: w.symbol ? parseChord(w.symbol) : null, key: w.key, layers: ['chordTones', 'chordScale', 'blues'] });
      cache.set(k, new Map(set.tones.map((t) => [t.pc, { name: t.name, color: toneColor(t), degree: (t.chordDegree ?? t.keyDegree).replace(/b/g, '♭').replace(/#/g, '♯') }])));
    }
    return cache.get(k)!;
  };
  return line.map((n) => {
    const written = n.midi + def.transpose;
    const key = chart.bars[Math.min(chart.bars.length - 1, Math.floor(n.start / chart.beatsPerBar))].key;
    const tone = tonesFor(symbolAt(chart, n.start), key).get(mod12(written));
    const name = tone?.name ?? spellPcInKey(written, writtenContext(def, key, null).key);
    const step = octaveForSpelling(written, name) * 7 + LETTER_STEPS[Note.get(name).letter] - bottom;
    return { start: n.start, beats: n.beats, written, name, step, color: tone ? tone.color : OUTSIDE, degree: tone?.degree ?? '' };
  });
}

/** The chord symbols along the top, as this player reads them. */
export const laneChords = (chart: Chart, def: InstrumentDef) =>
  chart.bars.flatMap((bar, b) =>
    bar.spans.map((s) => ({
      beat: b * chart.beatsPerBar + s.start,
      label: s.symbol ? pretty(writtenContext(def, bar.key, s.symbol).symbol ?? s.symbol) : 'N.C.',
      concert: s.symbol ? pretty(s.symbol) : 'N.C.',
    })),
  );
