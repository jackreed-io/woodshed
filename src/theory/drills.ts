import { Chord, Note, Scale } from 'tonal';
import { Key, mod12, pcOf, spellPcInKey, tonicFor } from './keys';

/**
 * Technical drills (scales, arpeggios, chromatics and pattern exercises) are
 * generated as ordinary chart text — a backing chord plus a melody line — so
 * the lane, sheet music, fingerings and band all work on them unchanged.
 */

export interface Material {
  id: string;
  label: string;
  group: 'Beginner' | 'Scales' | 'Arpeggios';
  /** tonal scale name, or null when built from `tones`. */
  scale?: string;
  /** Chord suffix whose tones form the ladder (arpeggios). */
  tones?: string;
  /** Chord suffix the band plays underneath. */
  chord: string;
  /** How the chart's key relates to the drill's tonic. */
  mode: 'major' | 'minor' | 'dorian';
  /** Use only the first N notes from the tonic (five-finger positions). */
  limit?: number;
}

export const MATERIALS: Material[] = [
  { id: 'five', label: 'Five-finger position (major)', group: 'Beginner', scale: 'major', chord: '', mode: 'major', limit: 5 },
  { id: 'five-minor', label: 'Five-finger position (minor)', group: 'Beginner', scale: 'aeolian', chord: 'm', mode: 'minor', limit: 5 },
  { id: 'triad', label: 'Broken triad (1-3-5)', group: 'Beginner', tones: '', chord: '', mode: 'major', limit: 3 },
  { id: 'major', label: 'Major scale', group: 'Scales', scale: 'major', chord: 'maj7', mode: 'major' },
  { id: 'minor', label: 'Natural minor scale', group: 'Scales', scale: 'aeolian', chord: 'm7', mode: 'minor' },
  { id: 'melodic', label: 'Melodic minor scale', group: 'Scales', scale: 'melodic minor', chord: 'mMaj7', mode: 'minor' },
  { id: 'dorian', label: 'Dorian mode', group: 'Scales', scale: 'dorian', chord: 'm7', mode: 'dorian' },
  { id: 'mixolydian', label: 'Mixolydian mode', group: 'Scales', scale: 'mixolydian', chord: '7', mode: 'major' },
  { id: 'majpent', label: 'Major pentatonic', group: 'Scales', scale: 'major pentatonic', chord: '6', mode: 'major' },
  { id: 'minpent', label: 'Minor pentatonic', group: 'Scales', scale: 'minor pentatonic', chord: 'm7', mode: 'minor' },
  { id: 'blues', label: 'Blues scale', group: 'Scales', scale: 'minor blues', chord: '7', mode: 'major' },
  { id: 'chromatic', label: 'Chromatic scale', group: 'Scales', scale: 'chromatic', chord: '', mode: 'major' },
  { id: 'wholetone', label: 'Whole-tone scale', group: 'Scales', scale: 'whole tone', chord: '7#5', mode: 'major' },
  { id: 'diminished', label: 'Diminished scale', group: 'Scales', scale: 'diminished', chord: 'dim7', mode: 'major' },
  { id: 'arp-maj', label: 'Major arpeggio', group: 'Arpeggios', tones: '', chord: '', mode: 'major' },
  { id: 'arp-min', label: 'Minor arpeggio', group: 'Arpeggios', tones: 'm', chord: 'm', mode: 'minor' },
  { id: 'arp-7', label: 'Dominant 7th arpeggio', group: 'Arpeggios', tones: '7', chord: '7', mode: 'major' },
  { id: 'arp-maj7', label: 'Major 7th arpeggio', group: 'Arpeggios', tones: 'maj7', chord: 'maj7', mode: 'major' },
  { id: 'arp-m7', label: 'Minor 7th arpeggio', group: 'Arpeggios', tones: 'm7', chord: 'm7', mode: 'minor' },
  { id: 'arp-m7b5', label: 'Half-diminished arpeggio', group: 'Arpeggios', tones: 'm7b5', chord: 'm7b5', mode: 'minor' },
  { id: 'arp-dim7', label: 'Diminished 7th arpeggio', group: 'Arpeggios', tones: 'dim7', chord: 'dim7', mode: 'major' },
  { id: 'arp-aug', label: 'Augmented arpeggio', group: 'Arpeggios', tones: 'aug', chord: 'aug', mode: 'major' },
];

export type PatternId = 'updown' | 'thirds' | 'groups4' | 'cells1235' | 'triads' | 'returning';
export const PATTERNS: { id: PatternId; label: string; hint: string }[] = [
  { id: 'updown', label: 'Straight up and down', hint: 'The plain scale or arpeggio.' },
  { id: 'thirds', label: 'In 3rds (skip one)', hint: '1-3, 2-4, 3-5 … every other step.' },
  { id: 'groups4', label: 'Groups of four', hint: '1234, 2345, 3456 … a classic finger-builder.' },
  { id: 'cells1235', label: '1-2-3-5 cells', hint: 'The little jazz cell 1-2-3-5 started on each step.' },
  { id: 'triads', label: 'Triads up the ladder', hint: '1-3-5, 2-4-6, 3-5-7 … stacked skips.' },
  { id: 'returning', label: 'Returning notes', hint: '1-2-1, 2-3-2 … step up and come back.' },
];

export type KeyPlan = 'one' | 'fourths' | 'halfsteps';
export const KEY_PLANS: { id: KeyPlan; label: string }[] = [
  { id: 'one', label: 'This key only' },
  { id: 'fourths', label: 'All 12 keys · round the cycle of 4ths' },
  { id: 'halfsteps', label: 'All 12 keys · up by half steps' },
];

export type Span = '1' | '2' | 'register' | 'full';
export const SPANS: { id: Span; label: string }[] = [
  { id: '1', label: 'One octave' },
  { id: '2', label: 'Two octaves' },
  { id: 'register', label: 'Whole register' },
  { id: 'full', label: 'Full range of the instrument' },
];

/** Notes per bar of 4/4. */
export type Rhythm = 1 | 2 | 4 | 8 | 12 | 16;
export const RHYTHMS: { id: Rhythm; label: string }[] = [
  { id: 1, label: 'Whole notes' },
  { id: 2, label: 'Half notes' },
  { id: 4, label: 'Quarter notes' },
  { id: 8, label: '8th notes' },
  { id: 12, label: 'Triplets' },
  { id: 16, label: '16th notes' },
];

export interface DrillOptions {
  material: string;
  pattern: PatternId;
  /** Pitch class (0–11) of the tonic AS THE PLAYER READS IT. */
  tonicPc: number;
  plan: KeyPlan;
  span: Span;
  rhythm: Rhythm;
  /** Rests: none (straight round again), one the length of a note after every note, or a bar at the end (the default). */
  rest?: RestPlan;
  /** The written note to start on (the course's place on the instrument); otherwise the lowest tonic of the range chosen. */
  start?: number;
  tempo: number;
}

export type RestPlan = 'none' | 'each' | 'end';
export const REST_PLANS: { id: RestPlan; label: string }[] = [
  { id: 'none', label: 'No rests' },
  { id: 'each', label: 'Rest after every note' },
  { id: 'end', label: 'A bar’s rest at the end' },
];

export const DEFAULT_DRILL: DrillOptions = { material: 'major', pattern: 'updown', tonicPc: 0, plan: 'one', span: '1', rhythm: 8, tempo: 72 };

export interface DrillInstrument {
  /** written = concert + transpose */
  transpose: number;
  /** Written-pitch bounds of the chosen register, and the highest note the instrument can go to. */
  low: number;
  high: number;
  top: number;
  /** Lowest written note the instrument can play. */
  bottom?: number;
}

/** The ascending ladder of written MIDI notes a drill runs over. */
export function drillLadder(material: Material, tonicPc: number, span: Span, inst: DrillInstrument, start?: number): number[] {
  const tonic = tonicFor(tonicPc, 'major');
  const names = material.scale ? Scale.get(`${tonic} ${material.scale}`).notes : Chord.getChord(material.tones ?? '', tonic).notes;
  const pcs = new Set(names.map(pcOf));
  let low: number;
  let high: number;
  if (span === 'full') {
    // Every note of the scale from the bottom of the instrument to the top.
    low = inst.bottom ?? inst.low;
    high = inst.top;
  } else if (span === 'register') {
    low = inst.low;
    high = inst.high;
  } else {
    low = start ?? inst.low + mod12(tonicPc - inst.low);
    let octaves = Number(span);
    // two octaves that don't fit going up from here may fit from an octave lower
    if (octaves > 1 && low + 12 * octaves > inst.top && low - 12 >= (inst.bottom ?? inst.low)) low -= 12;
    while (octaves > 1 && low + 12 * octaves > inst.top) octaves--;
    if (low + 12 * octaves > inst.top && low - 12 >= (inst.bottom ?? inst.low)) low -= 12;
    high = low + 12 * octaves;
  }
  if (material.limit) {
    // A hand position: the first N notes up from the tonic, whatever the range setting.
    low = start ?? inst.low + mod12(tonicPc - inst.low);
    high = low + 12;
  }
  const out: number[] = [];
  for (let m = low; m <= high; m++) if (pcs.has(mod12(m))) out.push(m);
  return material.limit ? out.slice(0, material.limit) : out;
}

/** Apply a pattern to a ladder: out and back, ending where it began. */
export function applyPattern(ladder: number[], pattern: PatternId): number[] {
  const L = ladder;
  const n = L.length;
  const reach = { updown: 1, thirds: 3, groups4: 4, cells1235: 5, triads: 5, returning: 2 }[pattern];
  if (pattern === 'updown' || n < reach + 1) return [...L, ...[...L].reverse().slice(1)];
  const up: number[] = [];
  const down: number[] = [];
  const cell = (i: number, dir: 1 | -1): number[] => {
    const at = (k: number) => L[i + dir * k];
    switch (pattern) {
      case 'thirds': return [at(0), at(2)];
      case 'groups4': return [at(0), at(1), at(2), at(3)];
      case 'cells1235': return [at(0), at(1), at(2), at(4)];
      case 'triads': return [at(0), at(2), at(4)];
      default: return [at(0), at(1), at(0)];
    }
  };
  const width = { thirds: 2, groups4: 3, cells1235: 4, triads: 4, returning: 1 }[pattern as Exclude<PatternId, 'updown'>];
  for (let i = 0; i + width < n; i++) up.push(...cell(i, 1));
  for (let i = n - 1; i - width >= 0; i--) down.push(...cell(i, -1));
  // The last upward cell already lands on the top note and the first downward cell starts there.
  const seq = [...up, ...down];
  if (seq[seq.length - 1] !== L[0]) seq.push(L[0]);
  return seq;
}

const CYCLE_4THS = [0, 5, 10, 3, 8, 1, 6, 11, 4, 9, 2, 7];

/** Build a complete chart (text) for a drill, in concert pitch, for the given instrument. */
export function buildDrill(opts: DrillOptions, inst: DrillInstrument): string {
  const material = MATERIALS.find((m) => m.id === opts.material) ?? MATERIALS[0];
  const pattern = PATTERNS.find((p) => p.id === opts.pattern) ?? PATTERNS[0];
  const order =
    opts.plan === 'one'
      ? [opts.tonicPc]
      : opts.plan === 'fourths'
        ? CYCLE_4THS.map((_, i) => CYCLE_4THS[(CYCLE_4THS.indexOf(mod12(opts.tonicPc)) + i) % 12])
        : Array.from({ length: 12 }, (_, i) => mod12(opts.tonicPc + i));

  const lines: string[] = [];
  const sections: string[] = [];
  order.forEach((writtenPc, k) => {
    const concertPc = mod12(writtenPc - inst.transpose);
    const key: Key =
      material.mode === 'dorian'
        ? { tonic: tonicFor(concertPc - 2, 'major'), mode: 'major' }
        : { tonic: tonicFor(concertPc, material.mode), mode: material.mode };
    const root = material.mode === 'dorian' ? spellPcInKey(concertPc, key) : key.tonic;
    const chord = `${root}${material.chord}`;
    const notes = applyPattern(drillLadder(material, writtenPc, opts.span, inst, opts.start), opts.pattern).map((m) => Note.fromMidi(m - inst.transpose));

    // Lay the notes out in bars (with a rest after each note if asked), hold the last one to the barline, then (by default) a bar's rest to breathe.
    const rest = opts.rest ?? 'end';
    const tokens = rest === 'each' ? notes.flatMap((n) => [n, 'r']) : notes;
    const per = opts.rhythm;
    const bars: string[] = [];
    for (let i = 0; i < tokens.length; i += per) {
      const cell = tokens.slice(i, i + per);
      while (cell.length < per) cell.push(rest === 'each' ? 'r' : '.');
      bars.push(cell.join(' '));
    }
    const last = bars.length - 1;
    if (rest !== 'each' && tokens.length % per === 1 && per > 1) bars[last] = tokens[tokens.length - 1]; // lone final note: a whole-bar hold
    if (rest === 'end') bars.push('r');

    sections.push(`key: ${key.tonic}${key.mode === 'minor' ? 'm' : ''}`);
    for (let b = 0; b < bars.length; b += 4) {
      const chunk = bars.slice(b, b + 4);
      sections.push(`${b === 0 && order.length > 1 ? `[${k + 1}/12] ` : ''}| ${chunk.map(() => chord).join(' | ')} |`);
      sections.push(`> ${chunk.join(' | ')} |`);
    }
  });

  const title = `${material.label} · ${pattern.label.toLowerCase()}${opts.plan === 'one' ? '' : ' · all 12 keys'}`;
  lines.push(`title: ${title}`, sections[0], `tempo: ${opts.tempo}`, 'style: straight', ...sections.slice(1));
  return lines.join('\n');
}
