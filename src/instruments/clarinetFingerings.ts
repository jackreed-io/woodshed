/**
 * Boehm-system clarinet fingerings, keyed by WRITTEN pitch (MIDI number).
 * Range: E3 (52) to G6 (91). The first fingering for each note is the standard
 * one a beginner learns; the rest are common alternates.
 *
 * Checked against the Woodwind Fingering Guide basic charts
 * (https://www.wfg.woodwind.org/clarinet/). The fingerings are the same on
 * every size of Boehm clarinet, so this table also serves bass clarinet later.
 */

export type ClarinetKey =
  // left thumb
  | 'reg' // register key
  | 'thumb' // thumb hole
  // main tone holes
  | 'L1' | 'L2' | 'L3' | 'R1' | 'R2' | 'R3'
  // throat keys (left index finger)
  | 'A' // top A key
  | 'Gs' // side G♯ key
  // left hand extras
  | 'LEb' // sliver key between L2 and L3 (E♭/B♭)
  | 'LCs' // C♯/G♯ key (left little finger)
  | 'LE' | 'LF' | 'LFs' // left little-finger levers: E/B, F/C, F♯/C♯
  // right hand extras
  | 'S1' | 'S2' | 'S3' | 'S4' // side (trill) keys, top to bottom; S4 = E♭/B♭
  | 'RB' // sliver key between R2 and R3 (B/F♯)
  | 'REb' // A♭/E♭ key (right little finger)
  | 'RF' | 'RFs' | 'RE'; // right little-finger keys: F/C, F♯/C♯, E/B

export interface Fingering {
  keys: ClarinetKey[];
  /** When to prefer this one (alternates only). */
  note?: string;
}

/**
 * Build a fingering from a compact string: "<thumb> <left>|<right>".
 * thumb: any of R (register key) and T (thumb hole), or "-" for neither.
 * left / right: three characters, a digit when the hole is covered, "-" when open.
 */
function f(code: string, extras: ClarinetKey[] = [], note?: string): Fingering {
  const [thumbs, holes] = code.split(' ');
  const [left, right] = holes.split('|');
  const keys: ClarinetKey[] = [];
  if (thumbs.includes('R')) keys.push('reg');
  if (thumbs.includes('T')) keys.push('thumb');
  (['L1', 'L2', 'L3'] as const).forEach((k, i) => left[i] !== '-' && keys.push(k));
  (['R1', 'R2', 'R3'] as const).forEach((k, i) => right[i] !== '-' && keys.push(k));
  return { keys: [...keys, ...extras], note };
}

const LITTLE_L = 'Left little finger — use when the right one is busy next.';
const LITTLE_R = 'Right little finger — use when the left one is busy next.';

export const CLARINET_FINGERINGS: Record<number, Fingering[]> = {
  // ── Chalumeau register ────────────────────────────────────────────────
  52: [f('T 123|123', ['LE']), f('T 123|123', ['RE'], LITTLE_R)], // E3
  53: [f('T 123|123', ['RF']), f('T 123|123', ['LF'], LITTLE_L)], // F3
  54: [f('T 123|123', ['LFs']), f('T 123|123', ['RFs'], LITTLE_R)], // F#3
  55: [f('T 123|123')], // G3
  56: [f('T 123|123', ['REb'])], // G#3
  57: [f('T 123|12-')], // A3
  58: [f('T 123|1--')], // Bb3
  59: [f('T 123|-2-'), f('T 123|1--', ['RB'], 'Chromatic: slide from B♭ with the sliver key.')], // B3
  60: [f('T 123|---')], // C4
  61: [f('T 123|---', ['LCs'])], // C#4
  62: [f('T 12-|---')], // D4
  63: [f('T 12-|---', ['S4']), f('T 12-|---', ['LEb'], 'Chromatic / trill, between D and E.'), f('T 1--|1--', [], 'Fork fingering — handy next to notes using right-hand 1.')], // Eb4
  64: [f('T 1--|---')], // E4
  65: [f('T ---|---')], // F4
  66: [f('- 1--|---'), f('T ---|---', ['S3', 'S4'], 'Chromatic, straight after F.')], // F#4
  // ── Throat tones ──────────────────────────────────────────────────────
  67: [f('- ---|---')], // G4 (open)
  68: [f('- ---|---', ['Gs'])], // G#4
  69: [f('- ---|---', ['A'])], // A4
  70: [f('R ---|---', ['A'])], // Bb4
  // ── Clarion register (register key + the fingering a 12th below) ──────
  71: [f('RT 123|123', ['LE']), f('RT 123|123', ['RE'], LITTLE_R)], // B4
  72: [f('RT 123|123', ['RF']), f('RT 123|123', ['LF'], LITTLE_L)], // C5
  73: [f('RT 123|123', ['LFs']), f('RT 123|123', ['RFs'], LITTLE_R)], // C#5
  74: [f('RT 123|123')], // D5
  75: [f('RT 123|123', ['REb'])], // Eb5
  76: [f('RT 123|12-')], // E5
  77: [f('RT 123|1--')], // F5
  78: [f('RT 123|-2-'), f('RT 123|1--', ['RB'], 'Chromatic: slide from F with the sliver key.')], // F#5
  79: [f('RT 123|---')], // G5
  80: [f('RT 123|---', ['LCs'])], // G#5
  81: [f('RT 12-|---')], // A5
  82: [f('RT 12-|---', ['S4']), f('RT 12-|---', ['LEb'], 'Chromatic / trill, between A and B.'), f('RT 1--|1--', [], 'Fork fingering — handy next to notes using right-hand 1.')], // Bb5
  83: [f('RT 1--|---')], // B5
  84: [f('RT ---|---')], // C6
  // ── Lower altissimo ───────────────────────────────────────────────────
  85: [f('RT -23|12-')], // C#6
  86: [f('RT -23|1--', ['REb'])], // D6
  87: [f('RT -23|1--', ['RB', 'REb']), f('RT -23|--3', ['REb'], 'Easier coming from lower clarion notes.')], // Eb6
  88: [f('RT -23|---', ['REb'])], // E6
  89: [f('RT -23|---', ['LCs', 'REb'])], // F6
  90: [f('RT -2-|---', ['REb'])], // F#6
  91: [f('RT -2-|12-', ['REb'])], // G6
};

export const CLARINET_LOW = 52;
export const CLARINET_HIGH = 91;

export function clarinetFingerings(writtenMidi: number): Fingering[] {
  return CLARINET_FINGERINGS[writtenMidi] ?? [];
}

export type ClarinetRegisterName = 'chalumeau' | 'throat' | 'clarion' | 'altissimo';

export function clarinetRegisterName(writtenMidi: number): ClarinetRegisterName {
  if (writtenMidi <= 66) return 'chalumeau';
  if (writtenMidi <= 70) return 'throat';
  if (writtenMidi <= 84) return 'clarion';
  return 'altissimo';
}
