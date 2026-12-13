import { Note, Scale } from 'tonal';

export type Mode = 'major' | 'minor';

export interface Key {
  /** Spelled tonic, e.g. "Bb" or "F#". */
  tonic: string;
  mode: Mode;
}

/** Pitch class 0–11 of a note name (octave optional). */
export function pcOf(name: string): number {
  const c = Note.chroma(name);
  if (c === undefined || c === null || Number.isNaN(c)) throw new Error(`Not a note: ${name}`);
  return c;
}

export const mod12 = (n: number): number => ((n % 12) + 12) % 12;

// The tonic spelling musicians actually use for each pitch class.
const MAJOR_TONICS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const MINOR_TONICS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];

export function tonicFor(pc: number, mode: Mode): string {
  return (mode === 'major' ? MAJOR_TONICS : MINOR_TONICS)[mod12(pc)];
}

/** Parse "C", "Bb", "F#m", "A minor", "Eb major", "Am". */
export function parseKey(input: string): Key | null {
  const m = input
    .trim()
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .match(/^([A-Ga-g])([#b]?)\s*(m|min|minor|-|maj|major|M)?$/);
  if (!m) return null;
  const tonic = m[1].toUpperCase() + m[2];
  const q = m[3];
  const mode: Mode = q === 'm' || q === 'min' || q === 'minor' || q === '-' ? 'minor' : 'major';
  return { tonic, mode };
}

export function keyLabel(key: Key): string {
  return `${pretty(key.tonic)} ${key.mode}`;
}

export function keyShort(key: Key): string {
  return `${pretty(key.tonic)}${key.mode === 'minor' ? 'm' : ''}`;
}

/** Notes of the key's home scale (major or natural minor), properly spelled. */
export function keyScaleNotes(key: Key): string[] {
  return Scale.get(`${key.tonic} ${key.mode === 'major' ? 'major' : 'minor'}`).notes;
}

/** Move a key by semitones, choosing the conventional spelling of the new tonic. */
export function transposeKey(key: Key, semitones: number): Key {
  if (mod12(semitones) === 0) return key;
  return { tonic: tonicFor(pcOf(key.tonic) + semitones, key.mode), mode: key.mode };
}

// Chromatic degrees as intervals above the tonic. Non-diatonic roots get the
// spelling of their usual function (bIII, #IV, bVI, bVII …; leading tone in minor).
const DEGREE_INTERVALS = ['1P', '2m', '2M', '3m', '3M', '4P', '4A', '5P', '6m', '6M', '7m', '7M'];

/** Spell a pitch class the way it would normally be written in this key. */
export function spellPcInKey(pc: number, key: Key): string {
  const target = mod12(pc);
  const diatonic = keyScaleNotes(key).find((n) => pcOf(n) === target);
  if (diatonic) return diatonic;
  const semis = mod12(target - pcOf(key.tonic));
  return tidy(Note.transpose(key.tonic, DEGREE_INTERVALS[semis]));
}

/** Remove double accidentals and awkward spellings (E#, B#, Cb, Fb). */
export function tidy(name: string): string {
  const n = Note.get(name);
  if (n.empty) return name;
  const awkward = ['E#', 'B#', 'Cb', 'Fb'].includes(n.pc);
  if (Math.abs(n.alt) > 1 || awkward) {
    const simple = Note.simplify(n.pc);
    return ['E#', 'B#', 'Cb', 'Fb'].includes(simple) ? Note.enharmonic(simple) : simple;
  }
  return n.pc;
}

/** Only fix double accidentals; keep theoretically-correct E#/B#/Cb/Fb. */
export function tidyDoubles(name: string): string {
  const n = Note.get(name);
  if (n.empty) return name;
  return Math.abs(n.alt) > 1 ? Note.simplify(n.pc) : n.pc;
}

/**
 * The key signature: how many sharps (positive) or flats (negative).
 * Minor keys share their relative major's (A minor 0, E minor 1, D minor −1).
 */
export function keySignature(key: Key): number {
  let n = 0;
  for (const note of keyScaleNotes(key)) n += (note.match(/#/g)?.length ?? 0) - (note.match(/b/g)?.length ?? 0);
  return n;
}

const SHARP_ORDER = 'FCGDAEB';
const FLAT_ORDER = 'BEADGCF';

/** What the key signature does to a letter: +1 sharp, −1 flat, 0 natural. */
export function signatureAlter(letter: string, sig: number): number {
  if (sig > 0) return SHARP_ORDER.indexOf(letter) < sig && SHARP_ORDER.includes(letter) ? 1 : 0;
  if (sig < 0) return FLAT_ORDER.indexOf(letter) < -sig && FLAT_ORDER.includes(letter) ? -1 : 0;
  return 0;
}

/** "Bb" → "B♭", "F#" → "F♯" for display. */
export function pretty(s: string): string {
  return s.replace(/([A-G])b/g, '$1♭').replace(/([A-G])#/g, '$1♯').replace(/b(\d)/g, '♭$1').replace(/#(\d)/g, '♯$1');
}

/**
 * MIDI number → octave for a specific spelling, so that e.g. Cb4 (MIDI 59)
 * and B#3 (MIDI 60) get the octave that notation expects.
 */
export function octaveForSpelling(midi: number, pcName: string): number {
  const n = Note.get(pcName);
  const naturalPc = pcOf(n.letter);
  return Math.round((midi - n.alt - naturalPc) / 12) - 1;
}
