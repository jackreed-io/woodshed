import { Note } from 'tonal';
import { InstrumentDef } from '../instruments/defs';
import { writtenContext } from '../instruments/transpose';
import { Chart } from './chart';
import { degreeFromRoot, intervalToDegree, ParsedChord, parseChord } from './chords';
import { Key, mod12, pcOf, pretty, tidy } from './keys';
import { chordScaleFor } from './scales';
import { DegreeSpec, GUITAR_SHAPES, guitarVoicing, GuitarVoicing } from './voicings';

/**
 * Jamming: what fits over each chord, for instruments that play one note at a
 * time (clarinet) or sit on a neck (guitar). Everything here is in the pitch the
 * player reads, so a B♭ clarinet gets its chords and notes a tone up.
 */

/** One chord of the chart as a given instrument reads it. */
export interface JamChord {
  bar: number;
  span: number;
  /** Beats from the top of the chart. */
  start: number;
  beats: number;
  /** Written chord symbol and its parsed form. */
  symbol: string;
  chord: ParsedChord;
  /** Written key in force for this bar. */
  key: Key;
}

export function jamChords(chart: Chart, def: InstrumentDef): JamChord[] {
  const out: JamChord[] = [];
  chart.bars.forEach((bar, b) =>
    bar.spans.forEach((s, i) => {
      const ctx = writtenContext(def, bar.key, s.symbol);
      const chord = ctx.symbol ? parseChord(ctx.symbol) : null;
      if (chord) out.push({ bar: b, span: i, start: b * chart.beatsPerBar + s.start, beats: s.beats, symbol: ctx.symbol!, chord, key: ctx.key });
    }),
  );
  return out;
}

/** A pitch class that fits a chord, and the job it does there. */
export interface FitTone {
  pc: number;
  spec: DegreeSpec;
  /** "1", "♭3", "9" … */
  degree: string;
  name: string;
  /** True for scale tones that are not in the chord: good passing notes, weaker places to land. */
  soft: boolean;
}

const SPEC_BY_NUMBER: Record<number, DegreeSpec> = { 1: '1', 2: '9', 3: '3', 4: '11', 5: '5', 6: '13', 7: '7', 9: '9', 11: '11', 13: '13' };
const specOf = (label: string): DegreeSpec => SPEC_BY_NUMBER[parseInt(label.replace(/[^0-9]/g, ''), 10)] ?? '1';

/** Chord tones first (root upwards), then the rest of the scale that goes with the chord. */
export function fitTones(chord: ParsedChord, key: Key): FitTone[] {
  const out: FitTone[] = chord.pcs.map((pc, i) => {
    const degree = pretty(intervalToDegree(chord.intervals[i]));
    return { pc: mod12(pc), spec: specOf(degree), degree, name: pretty(tidy(chord.notes[i])), soft: false };
  });
  for (const n of chordScaleFor(chord, key).notes) {
    const pc = pcOf(n);
    if (out.some((t) => t.pc === pc)) continue;
    const degree = pretty(degreeFromRoot(pc, chord.rootPc));
    out.push({ pc, spec: specOf(degree), degree, name: pretty(tidy(n)), soft: true });
  }
  return out;
}

export interface FitNote extends FitTone {
  midi: number;
}

/** Every note between `low` and `high` (inclusive) that fits the chord, lowest first. */
export function fitNotes(chord: ParsedChord, key: Key, low: number, high: number): FitNote[] {
  const tones = fitTones(chord, key);
  const out: FitNote[] = [];
  for (let m = low; m <= high; m++) {
    const t = tones.find((x) => x.pc === mod12(m));
    if (t) out.push({ ...t, midi: m });
  }
  return out;
}

/** The job one written note does over a chord (for colouring a melody or an exercise line). */
export function jobOf(chord: ParsedChord, key: Key, midi: number): FitTone {
  const pc = mod12(midi);
  const known = fitTones(chord, key).find((t) => t.pc === pc);
  if (known) return known;
  const degree = pretty(degreeFromRoot(pc, chord.rootPc));
  return { pc, spec: specOf(degree), degree, name: pretty(Note.pitchClass(Note.fromMidi(midi))), soft: true };
}

// ── guitar neck ─────────────────────────────────────────────────────────

export interface NeckSpot {
  /** Index into the tuning, 0 = lowest string. */
  string: number;
  fret: number;
  midi: number;
}

/** Every place a pitch class can be played between two frets (inclusive). */
export function neckSpots(pc: number, strings: number[], loFret: number, hiFret: number): NeckSpot[] {
  const out: NeckSpot[] = [];
  strings.forEach((open, s) => {
    for (let f = loFret; f <= hiFret; f++) if (mod12(open + f) === mod12(pc)) out.push({ string: s, fret: f, midi: open + f });
  });
  return out;
}

/**
 * Where to play one sounding note. Stays inside the position (`loFret`–`hiFret`)
 * when it can; otherwise the nearest fret to it. Notes off the neck are moved by
 * octaves until they fit.
 */
export function placeOnNeck(midi: number, strings: number[], loFret: number, hiFret: number, maxFret = 12): NeckSpot {
  let m = midi;
  const top = strings[strings.length - 1] + maxFret;
  while (m < strings[0]) m += 12;
  while (m > top) m -= 12;
  const mid = (loFret + hiFret) / 2;
  let best: NeckSpot | null = null;
  let bestCost = Infinity;
  strings.forEach((open, s) => {
    const f = m - open;
    if (f < 0 || f > maxFret) return;
    const cost = f >= loFret && f <= hiFret ? Math.abs(f - mid) * 0.01 : Math.min(Math.abs(f - loFret), Math.abs(f - hiFret)) + 1;
    if (cost < bestCost) {
      bestCost = cost;
      best = { string: s, fret: f, midi: m };
    }
  });
  return best ?? { string: 0, fret: 0, midi: strings[0] };
}

/** Starting fret of the five-fret position that holds a grip. */
const gripBase = (g: GuitarVoicing) => Math.min(...g.notes.map((n) => n.fret));

/**
 * A chord grip near a position on the neck: the simple shells are preferred, and
 * the next chord is taken wherever the hand has to move least.
 */
export function pickGrip(chord: ParsedChord, aroundFret: number, shapeIds: string[] = ['shell6', 'shell5']): GuitarVoicing | null {
  let best: GuitarVoicing | null = null;
  let bestCost = Infinity;
  for (const shape of GUITAR_SHAPES.filter((s) => shapeIds.includes(s.id))) {
    const g = guitarVoicing(chord, shape);
    if (!g) continue;
    const cost = Math.abs(gripBase(g) - aroundFret);
    if (cost < bestCost) {
      bestCost = cost;
      best = g;
    }
  }
  return best;
}
export { gripBase };
