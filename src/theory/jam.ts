import { Note } from 'tonal';
import { InstrumentDef } from '../instruments/defs';
import { writtenContext } from '../instruments/transpose';
import { Chart } from './chart';
import { degreeFromRoot, intervalToDegree, ParsedChord, parseChord } from './chords';
import { Key, mod12, pcOf, pretty, tidy } from './keys';
import { chordScaleFor } from './scales';
import { degreeLabel, degreeSemis, DegreeSpec, GUITAR_SHAPES, guitarVoicing, GuitarVoicing } from './voicings';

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

// ── what to practise over each chord ────────────────────────────────────

/** Which notes of a chord's sound to work on. */
export type Material = 'shell' | 'arpeggio' | 'triad' | 'scale' | 'rootFifth' | 'extended' | '357';
export const MATERIALS: { id: Material; label: string; hint: string }[] = [
  { id: '357', label: '3rd, 5th, 7th', hint: 'Three notes that say what the chord is. The bass has the root.' },
  { id: 'shell', label: 'Root, 3rd, 7th', hint: 'The three notes that say what the chord is, each in its own colour.' },
  { id: 'arpeggio', label: '7th chords', hint: 'The chord tones: root, 3rd, 5th, 7th. The safest notes to land on.' },
  { id: 'extended', label: 'Extended (9, 11, 13)', hint: 'The chord tones plus the colours that suit the chord: the 9th, the 13th, and the 11th where it doesn\'t clash with a major 3rd.' },
  { id: 'triad', label: 'Triads', hint: 'Just root, 3rd and 5th, as three-note shapes.' },
  { id: 'scale', label: 'Scales', hint: 'The scale that goes with each chord; chord tones stay bright, the rest are softer.' },
  { id: 'rootFifth', label: 'Roots and 5ths', hint: "A bass player's home base: each chord's root, and its 5th above and below." },
];

/** The tones of a chord for one kind of material. Scale tones outside the chord are marked soft. */
export function materialTones(chord: ParsedChord, key: Key, material: Material): FitTone[] {
  const all = fitTones(chord, key);
  if (material === 'scale') return all;
  const chordTones = all.filter((t) => !t.soft);
  // a chord with no 7th keeps its 6th or 5th, so there are always three notes to find
  if (material === 'shell') {
    const top = chordTones.some((t) => t.spec === '7') ? '7' : chordTones.some((t) => t.degree === '6') ? '13' : '5';
    return chordTones.filter((t) => t.spec === '1' || t.spec === '3' || t.spec === top);
  }
  // a chord with no 7th gives its 6th if it has one, else its root: three notes either way
  if (material === '357') {
    const upper = chordTones.filter((t) => t.spec !== '1');
    return upper.length >= 3 ? upper : chordTones;
  }
  if (material === 'rootFifth') return chordTones.filter((t) => t.spec === '1' || t.spec === '5');
  if (material === 'extended') {
    // a natural 11 rubs against a major 3rd (it's the "avoid note"); a ♯11 doesn't
    const major3 = chordTones.some((t) => t.degree === '3');
    const colours = all.filter((t) => t.soft && (t.spec === '9' || t.spec === '13' || (t.spec === '11' && (!major3 || t.degree.includes('♯')))));
    // named as the tensions they are over a chord: 2 → 9, 4 → 11, 6 → 13
    const tension = (d: string) => d.replace(/2$/, '9').replace(/4$/, '11').replace(/6$/, '13');
    return [...chordTones, ...colours.map((t) => ({ ...t, degree: tension(t.degree), soft: false }))];
  }
  return material === 'triad' ? chordTones.filter((t) => t.spec === '1' || t.spec === '3' || t.spec === '5') : chordTones;
}

/**
 * The stretch of neck covered by `hands` neighbouring hand positions starting
 * at `position` (one position is five frets). Kept on the neck: if it would run
 * past `top`, it starts lower instead.
 */
export function handSpan(position: number, hands: number, top = 15): [number, number] {
  const n = Math.max(1, Math.min(3, Math.round(hands)));
  const width = 4 + 4 * (n - 1);
  const lo = Math.max(0, Math.min(position, top - width));
  return [lo, Math.min(top, lo + width)];
}

export interface RunStep {
  /** Beats from the top of the chart. */
  start: number;
  beats: number;
  /** Index into `chords`. */
  chord: number;
  /** Index into that chord's pool. */
  pick: number;
}

/**
 * A practice line that runs up and down through each chord's notes in steady
 * notes (eighths by default), turning round at the top and bottom, and carrying
 * on from the nearest note when the chord changes — so the line flows through
 * the changes instead of restarting on every root.
 * `pools[i]` is the pitches available on chord i, lowest first.
 */
export function runThrough(chords: { start: number; beats: number }[], pools: number[][], beatsPerNote = 0.5): RunStep[] {
  const out: RunStep[] = [];
  let last: number | null = null;
  let dir = 1;
  chords.forEach((c, i) => {
    const pool = pools[i];
    if (!pool.length) return;
    const count = Math.max(1, Math.round(c.beats / beatsPerNote));
    // start on the pool note nearest the last one played (or the lowest root-most note at the very start)
    let at = 0;
    if (last !== null) {
      let best = Infinity;
      pool.forEach((m, k) => {
        const d = Math.abs(m - last!) + (m === last ? 0.5 : 0);
        if (d < best) {
          best = d;
          at = k;
        }
      });
    }
    for (let n = 0; n < count; n++) {
      out.push({ start: c.start + n * beatsPerNote, beats: beatsPerNote, chord: i, pick: at });
      last = pool[at];
      if (pool.length > 1) {
        if (at + dir >= pool.length || at + dir < 0) dir = -dir;
        at += dir;
      }
    }
  });
  return out;
}

/** Positions to visit when a run travels up and down the neck: one box per chord. */
export function neckTour(count: number, stops: number[] = [0, 2, 5, 7, 9, 12, 9, 7, 5, 2]): number[] {
  return Array.from({ length: count }, (_, i) => stops[i % stops.length]);
}

/** One spot per pitch inside a fret box, lowest pitch first, for a set of pitch classes. */
export function boxPool(pcs: number[], strings: number[], loFret: number, hiFret: number): NeckSpot[] {
  const byMidi = new Map<number, NeckSpot>();
  const mid = (loFret + hiFret) / 2;
  for (const pc of pcs)
    for (const s of neckSpots(pc, strings, loFret, hiFret)) {
      const had = byMidi.get(s.midi);
      if (!had || Math.abs(s.fret - mid) < Math.abs(had.fret - mid)) byMidi.set(s.midi, s);
    }
  return [...byMidi.values()].sort((a, b) => a.midi - b.midi);
}

export interface TriadShape {
  /** 0 = root position, 1 = first inversion (3rd on the bottom), 2 = second inversion (5th on the bottom). */
  inversion: number;
  /** Three spots, lowest string first. */
  spots: (NeckSpot & { tone: FitTone })[];
}

/**
 * Close-position triads on three neighbouring strings, all the way up the neck.
 * Each inversion sits a few frets above the last, which is how triads are
 * usually learned: one string set, three shapes, repeating at the octave.
 */
export function triadShapes(chord: ParsedChord, key: Key, strings: number[], lowestString: number, maxFret = 15): TriadShape[] {
  const tones = materialTones(chord, key, 'triad');
  if (tones.length < 3 || lowestString + 2 >= strings.length) return [];
  const out: TriadShape[] = [];
  for (let inv = 0; inv < 3; inv++) {
    const order = [tones[inv % 3], tones[(inv + 1) % 3], tones[(inv + 2) % 3]];
    for (let f0 = 0; f0 <= maxFret; f0++) {
      if (mod12(strings[lowestString] + f0) !== order[0].pc) continue;
      const spots: TriadShape['spots'] = [{ string: lowestString, fret: f0, midi: strings[lowestString] + f0, tone: order[0] }];
      let ok = true;
      for (let k = 1; k < 3 && ok; k++) {
        const s = lowestString + k;
        const prev = spots[k - 1].midi;
        let found = -1;
        for (let f = 0; f <= maxFret; f++) if (mod12(strings[s] + f) === order[k].pc && strings[s] + f > prev && strings[s] + f - prev < 12) found = found < 0 ? f : found;
        if (found < 0) ok = false;
        else spots.push({ string: s, fret: found, midi: strings[s] + found, tone: order[k] });
      }
      const frets = spots.map((s) => s.fret);
      if (ok && Math.max(...frets) - Math.min(...frets) <= 4) out.push({ inversion: inv, spots });
    }
  }
  return out.sort((a, b) => a.spots[0].fret - b.spots[0].fret);
}

// ── guitar chord shapes to learn ────────────────────────────────────────

export type GripStyle = 'shells' | 'colours' | 'drop3' | 'drop2' | 'drop2nine';
export const GRIP_STYLES: { id: GripStyle; label: string; level: number; about: string }[] = [
  { id: 'shells', label: 'Shells (root, 3rd, 7th)', level: 1, about: 'Three notes on the low strings. The first jazz chords to learn.' },
  { id: 'colours', label: '9ths and 13ths', level: 2, about: 'A shell plus one colour note on top: the 9th from the 5th string, the 13th from the 6th.' },
  { id: 'drop3', label: 'Drop 3 (root in the bass)', level: 2, about: 'A full four-note chord with the root on the 6th string.' },
  { id: 'drop2', label: 'Drop 2, all four inversions', level: 3, about: 'Four-note chords on the top four strings. Each chord has four shapes, one for each note in the bass.' },
  { id: 'drop2nine', label: 'Drop 2 with the 9th', level: 4, about: 'The same four shapes with the 9th in place of the root: the rootless, extended sound, in every inversion.' },
];

export interface Grip {
  /** "root position", "1st inversion" … or the name of the shape. */
  label: string;
  /** Lowest string first. */
  notes: { string: number; fret: number; midi: number; spec: DegreeSpec; degree: string }[];
}

const INVERSION_OF: Partial<Record<DegreeSpec, string>> = { '1': 'root position', '9': '9th in the bass', '3': '1st inversion', '5': '2nd inversion', '7': '3rd inversion' };

/** Every place a stack of chord degrees (lowest first) fits on neighbouring strings within a hand's reach. */
function stackOnStrings(chord: ParsedChord, specs: DegreeSpec[], strings: number[], lowestString: number, maxFret: number, reach = 4): Grip[] {
  const out: Grip[] = [];
  if (lowestString + specs.length > strings.length) return out;
  const pcs = specs.map((s) => mod12(chord.rootPc + degreeSemis(chord, s)));
  for (let f0 = 0; f0 <= maxFret; f0++) {
    if (mod12(strings[lowestString] + f0) !== pcs[0]) continue;
    const notes: Grip['notes'] = [{ string: lowestString, fret: f0, midi: strings[lowestString] + f0, spec: specs[0], degree: degreeLabel(chord, specs[0]) }];
    for (let k = 1; k < specs.length; k++) {
      const s = lowestString + k;
      const prev = notes[k - 1].midi;
      let found = -1;
      for (let f = 0; f <= maxFret && found < 0; f++) if (mod12(strings[s] + f) === pcs[k] && strings[s] + f > prev && strings[s] + f - prev < 12) found = f;
      if (found < 0) break;
      notes.push({ string: s, fret: found, midi: strings[s] + found, spec: specs[k], degree: degreeLabel(chord, specs[k]) });
    }
    const frets = notes.map((n) => n.fret);
    if (notes.length === specs.length && Math.max(...frets) - Math.min(...frets) <= reach) out.push({ label: INVERSION_OF[specs[0]] ?? '', notes });
  }
  return out;
}

/**
 * The shapes of one style for a chord, lowest on the neck first. Shells and the
 * colour chords have one shape per root string; the drop-2 styles have one per
 * inversion (and again an octave up, where the neck allows).
 */
export function gripChoices(chord: ParsedChord, style: GripStyle, strings: number[], maxFret = 15): Grip[] {
  const named = (ids: string[]): Grip[] =>
    GUITAR_SHAPES.filter((s) => ids.includes(s.id))
      .map((shape) => guitarVoicing(chord, shape, strings))
      .filter((g): g is GuitarVoicing => g !== null)
      .map((g) => ({ label: g.shape.name, notes: g.notes.map((n) => ({ string: n.string, fret: n.fret, midi: n.midi, spec: n.spec, degree: n.degree })) }));
  let grips: Grip[];
  if (style === 'shells') grips = named(['shell6', 'shell5']);
  else if (style === 'colours') grips = named(['ninth5', 'thirteen6']);
  else if (style === 'drop3') grips = named(['drop3']);
  else {
    const top: DegreeSpec = style === 'drop2nine' ? '9' : '1';
    // drop 2: a close-position chord with its second-highest note dropped an octave
    const orders: DegreeSpec[][] = [
      ['5', top, '3', '7'],
      ['7', '3', '5', top],
      [top, '5', '7', '3'],
      ['3', '7', top, '5'],
    ];
    grips = orders.flatMap((o) => stackOnStrings(chord, o, strings, strings.length - 4, maxFret, 4));
  }
  return grips.sort((a, b) => gripFret(a) - gripFret(b));
}

/** Where on the neck a grip sits (its lowest fretted note). */
export const gripFret = (g: Grip) => Math.min(...g.notes.map((n) => n.fret));
/** The grip that needs the smallest move from where the hand is. */
export const nearestGrip = (grips: Grip[], handFret: number): Grip | null => (grips.length ? grips.reduce((best, g) => (Math.abs(gripFret(g) - handFret) < Math.abs(gripFret(best) - handFret) ? g : best)) : null);
