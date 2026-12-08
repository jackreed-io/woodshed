export type InstrumentId = 'clarinet' | 'guitar' | 'bass' | 'piano';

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
  clef: 'treble' | 'bass';
  view: 'clarinet' | 'fretboard' | 'keyboard';
  registers: Register[];
  defaultRegister: string;
  /** Open strings as sounding MIDI numbers, lowest string first. */
  strings?: number[];
  frets?: number;
}

export const INSTRUMENTS: Record<InstrumentId, InstrumentDef> = {
  clarinet: {
    id: 'clarinet',
    name: 'B♭ Clarinet',
    short: 'Clarinet',
    transpose: 2,
    transposingLabel: 'in B♭',
    clef: 'treble',
    view: 'clarinet',
    registers: [
      { id: 'low', label: 'Low register · chalumeau (E3–B♭4)', low: 52, high: 70 },
      { id: 'mid', label: 'Middle register · clarion (B4–C6)', low: 71, high: 84 },
      { id: 'lowmid', label: 'Low + middle (E3–C6)', low: 52, high: 84 },
      { id: 'high', label: 'High register · altissimo (C♯6–G6)', low: 85, high: 91 },
      { id: 'full', label: 'Full range (E3–G6)', low: 52, high: 91 },
    ],
    defaultRegister: 'low',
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

export const INSTRUMENT_ORDER: InstrumentId[] = ['clarinet', 'guitar', 'bass', 'piano'];

export function registerOf(def: InstrumentDef, id: string | undefined): Register {
  return def.registers.find((r) => r.id === id) ?? def.registers.find((r) => r.id === def.defaultRegister)!;
}
