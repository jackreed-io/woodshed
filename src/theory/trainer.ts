import { parseChord, ParsedChord } from './chords';
import { mod12, tonicFor } from './keys';
import { GUITAR_SHAPES, guitarVoicing, pianoVoicings } from './voicings';

/** The voicing trainer: pick a chord and a voicing, the player builds it, we grade it. */

export const PIANO_DRILLS = [
  { id: 'shell', label: 'Shell (root, 3rd, 7th)' },
  { id: 'rootless-a', label: 'Rootless, 3rd on the bottom' },
  { id: 'rootless-b', label: 'Rootless, 7th on the bottom' },
  { id: 'lush', label: 'Lush two-hand spread' },
];
export const GUITAR_DRILLS = GUITAR_SHAPES.map((g) => ({ id: g.id, label: g.name }));

export interface Prompt {
  symbol: string;
  voicing: string;
  /** The reference answer (MIDI notes). */
  target: number[];
}

const QUALITIES = ['maj7', 'm7', '7', 'm7b5', '6', '9', 'm9', '13'];

export function randomSymbol(rand: () => number = Math.random): string {
  return `${tonicFor(Math.floor(rand() * 12), 'major')}${QUALITIES[Math.floor(rand() * QUALITIES.length)]}`;
}

export function targetFor(chord: ParsedChord, instrument: 'piano' | 'guitar', voicing: string): number[] | null {
  if (instrument === 'piano') return pianoVoicings(chord).find((v) => v.id === voicing)?.notes.map((n) => n.midi) ?? null;
  const shape = GUITAR_SHAPES.find((g) => g.id === voicing);
  return shape ? (guitarVoicing(chord, shape)?.notes.map((n) => n.midi) ?? null) : null;
}

export function makePrompt(symbol: string, instrument: 'piano' | 'guitar', voicing: string): Prompt | null {
  const chord = parseChord(symbol);
  if (!chord) return null;
  const target = targetFor(chord, instrument, voicing);
  return target ? { symbol, voicing, target } : null;
}

export interface Grade {
  correct: boolean;
  /** Pitch classes of the target that weren't played. */
  missing: number[];
  /** Played notes whose pitch class isn't in the target. */
  wrong: number[];
  /** Is the lowest note the right one (it defines the voicing)? */
  bassOk: boolean;
}

/**
 * Any octave and spacing is accepted as long as the right notes are there and
 * the bottom note is right — that's what makes it the voicing.
 */
export function grade(target: number[], played: number[]): Grade {
  const want = new Set(target.map(mod12));
  const got = new Set(played.map(mod12));
  const missing = [...want].filter((pc) => !got.has(pc));
  const wrong = played.filter((m) => !want.has(mod12(m)));
  const bassOk = played.length > 0 && mod12(Math.min(...played)) === mod12(Math.min(...target));
  return { correct: missing.length === 0 && wrong.length === 0 && bassOk, missing, wrong, bassOk };
}
