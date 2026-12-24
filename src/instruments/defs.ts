export type InstrumentId = 'clarinet' | 'flute' | 'alto-sax' | 'tenor-sax' | 'trumpet' | 'fiddle' | 'guitar' | 'bass' | 'piano';
/** Played one note at a time, each with a fingering: the horns, and the fiddle, which shows a string and a finger the same way (`view: 'wind'`). */
export type WindId = 'clarinet' | 'flute' | 'alto-sax' | 'tenor-sax' | 'trumpet' | 'fiddle';

export interface Register {
  id: string;
  label: string;
  /** Written-pitch MIDI bounds (inclusive). */
  low: number;
  high: number;
  clef?: 'treble' | 'bass';
}

export interface InstrumentDef {
  id: InstrumentId;
  name: string;
  short: string;
  /**
   * Written pitch = concert pitch + transpose (in semitones).
   * B♭ clarinet reads a major 2nd above what sounds; guitar and bass read an octave above.
   */
  transpose: number;
  /** Shown to the player, e.g. "in B♭". Undefined for concert-pitch instruments. */
  transposingLabel?: string;
  /**
   * Semitones from the note as READ to the note as FINGERED. Only set for a
   * transposing instrument that is being read in concert pitch: a B♭ clarinet
   * read in C plays the fingering a whole step above the note on the page.
   */
  fingerShift?: number;
  clef: 'treble' | 'bass';
  view: 'wind' | 'fretboard' | 'keyboard';
  registers: Register[];
  defaultRegister: string;
  /** Open strings as sounding MIDI numbers, lowest string first. */
  strings?: number[];
  frets?: number;
}

const SHARPS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const nameOf = (midi: number) => `${SHARPS[midi % 12]}${Math.floor(midi / 12) - 1}`;
/** A stretch of the instrument, named by its lowest and highest note as read. */
const reg = (id: string, words: string, low: number, high: number): Register => ({ id, label: `${words} (${nameOf(low)}–${nameOf(high)})`, low, high });
const SAX_REGISTERS = [reg('mid', 'Middle', 62, 84), reg('low', 'Low', 58, 73), reg('high', 'High', 74, 89), reg('full', 'Full range', 58, 89)];

export const INSTRUMENTS: Record<InstrumentId, InstrumentDef> = {
  clarinet: {
    id: 'clarinet',
    name: 'B♭ Clarinet',
    short: 'Clarinet',
    transpose: 2,
    transposingLabel: 'in B♭',
    clef: 'treble',
    view: 'wind',
    registers: [
      { id: 'low', label: 'Low register · chalumeau (E3–B♭4)', low: 52, high: 70 },
      { id: 'mid', label: 'Middle register · clarion (B4–C6)', low: 71, high: 84 },
      { id: 'lowmid', label: 'Low + middle (E3–C6)', low: 52, high: 84 },
      { id: 'high', label: 'High register · altissimo (C♯6–G6)', low: 85, high: 91 },
      { id: 'full', label: 'Full range (E3–G6)', low: 52, high: 91 },
    ],
    defaultRegister: 'low',
  },
  flute: {
    id: 'flute',
    name: 'Flute',
    short: 'Flute',
    transpose: 0,
    clef: 'treble',
    view: 'wind',
    registers: [reg('mid', 'Middle', 62, 86), reg('low', 'Low', 60, 74), reg('high', 'High', 74, 91), reg('full', 'Full range', 60, 91)],
    defaultRegister: 'mid',
  },
  'alto-sax': {
    id: 'alto-sax',
    name: 'Alto sax',
    short: 'Alto sax',
    transpose: 9,
    transposingLabel: 'in E♭',
    clef: 'treble',
    view: 'wind',
    registers: SAX_REGISTERS,
    defaultRegister: 'mid',
  },
  'tenor-sax': {
    id: 'tenor-sax',
    name: 'Tenor sax',
    short: 'Tenor sax',
    transpose: 14,
    transposingLabel: 'in B♭',
    clef: 'treble',
    view: 'wind',
    registers: SAX_REGISTERS,
    defaultRegister: 'mid',
  },
  trumpet: {
    id: 'trumpet',
    name: 'Trumpet',
    short: 'Trumpet',
    transpose: 2,
    transposingLabel: 'in B♭',
    clef: 'treble',
    view: 'wind',
    registers: [reg('mid', 'Middle', 60, 79), reg('low', 'Low', 54, 67), reg('high', 'High', 72, 84), reg('full', 'Full range', 54, 84)],
    defaultRegister: 'mid',
  },
  fiddle: {
    id: 'fiddle',
    name: 'Fiddle',
    short: 'Fiddle',
    transpose: 0,
    clef: 'treble',
    view: 'wind',
    registers: [reg('mid', 'Middle', 62, 79), reg('low', 'Low strings', 55, 69), reg('high', 'High strings', 69, 83), reg('full', 'Whole first position', 55, 83)],
    defaultRegister: 'mid',
  },
  guitar: {
    id: 'guitar',
    name: 'Guitar',
    short: 'Guitar',
    transpose: 12,
    clef: 'treble',
    view: 'fretboard',
    registers: [
      { id: 'low', label: 'Low–mid (E3–E5 written)', low: 52, high: 76 },
      { id: 'high', label: 'Upper (E4–E6 written)', low: 64, high: 88 },
    ],
    defaultRegister: 'low',
    strings: [40, 45, 50, 55, 59, 64],
    frets: 15,
  },
  bass: {
    id: 'bass',
    name: 'Bass',
    short: 'Bass',
    transpose: 12,
    clef: 'bass',
    view: 'fretboard',
    registers: [
      { id: 'low', label: 'Low (E2–G3 written)', low: 40, high: 55 },
      { id: 'full', label: 'Full (E2–G4 written)', low: 40, high: 67 },
    ],
    defaultRegister: 'low',
    strings: [28, 33, 38, 43],
    frets: 15,
  },
  piano: {
    id: 'piano',
    name: 'Keys',
    short: 'Keys',
    transpose: 0,
    clef: 'treble',
    view: 'keyboard',
    registers: [
      { id: 'rh2', label: 'Right hand (C4–C6)', low: 60, high: 84 },
      { id: 'rh1', label: 'One octave (C4–C5)', low: 60, high: 72 },
      { id: 'lh', label: 'Left hand (C2–C4)', low: 36, high: 60, clef: 'bass' },
    ],
    defaultRegister: 'rh2',
  },
};

/**
 * The same B♭ clarinet, learned as if it were a C instrument: everything is
 * read in concert pitch (so `transpose` is 0 and nothing needs working out at
 * a jam), and each note shows the fingering that makes it sound, which is the
 * usual fingering for the note a whole step higher.
 */
export const CLARINET_IN_C: InstrumentDef = {
  ...INSTRUMENTS.clarinet,
  name: 'Clarinet, read in C',
  transpose: 0,
  transposingLabel: undefined,
  fingerShift: INSTRUMENTS.clarinet.transpose,
  registers: [
    { id: 'low', label: 'Low register · chalumeau (D3–A♭4)', low: 50, high: 68 },
    { id: 'mid', label: 'Middle register · clarion (A4–B♭5)', low: 69, high: 82 },
    { id: 'lowmid', label: 'Low + middle (D3–B♭5)', low: 50, high: 82 },
    { id: 'high', label: 'High register · altissimo (B5–F6)', low: 83, high: 89 },
    { id: 'full', label: 'Full range (D3–F6)', low: 50, high: 89 },
  ],
};

/** How a horn player reads: their own part ('bb', whatever key the horn is in) or concert pitch. Kept under its first name so saved settings still work. */
export type ClarinetReads = 'bb' | 'c';

/**
 * Any horn that isn't in C, learned as if it were: the page says what sounds,
 * and each note shows the fingering that makes it. A tenor sax sounds an octave
 * (and a step) below its part, so its page stays an octave up, on the staff.
 */
function readInC(def: InstrumentDef): InstrumentDef {
  if (def.id === 'clarinet') return CLARINET_IN_C;
  const octaves = def.transpose >= 12 ? 12 : 0;
  const shift = def.transpose - octaves;
  return {
    ...def,
    name: `${def.name}, read in C`,
    transpose: octaves,
    transposingLabel: undefined,
    fingerShift: shift,
    registers: def.registers.map((r) => reg(r.id, r.label.replace(/ \(.*$/, ''), r.low - shift, r.high - shift)),
  };
}
const IN_C = Object.fromEntries(Object.values(INSTRUMENTS).filter((d) => d.view === 'wind' && d.transpose).map((d) => [d.id, readInC(d)])) as Partial<Record<InstrumentId, InstrumentDef>>;

/** Whether a player of this instrument can choose between its own part and concert pitch, and the note its part is "in". */
export const readsAs = (id: InstrumentId): string | undefined => (IN_C[id] ? INSTRUMENTS[id].transposingLabel?.replace('in ', '') : undefined);

/** The definition to use for an instrument, given how the player has chosen to read ('bb' = the instrument's own part, 'c' = concert pitch). */
export function instrumentDef(id: InstrumentId, reads: ClarinetReads = 'bb'): InstrumentDef {
  return (reads === 'c' && IN_C[id]) || INSTRUMENTS[id];
}

export const INSTRUMENT_ORDER: InstrumentId[] = ['clarinet', 'flute', 'alto-sax', 'tenor-sax', 'trumpet', 'fiddle', 'guitar', 'bass', 'piano'];

export function registerOf(def: InstrumentDef, id: string | undefined): Register {
  return def.registers.find((r) => r.id === id) ?? def.registers.find((r) => r.id === def.defaultRegister)!;
}
