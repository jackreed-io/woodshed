import { Chord, Note } from 'tonal';
import { Key, mod12, pcOf, spellPcInKey, tidyDoubles } from './keys';

export interface ParsedChord {
  /** The symbol as given (normalised accidentals). */
  symbol: string;
  root: string;
  rootPc: number;
  /** Everything after the root, without the slash bass. e.g. "m7", "7b9", "". */
  suffix: string;
  /** Slash bass note, if any. */
  bass?: string;
  /** Chord tones, spelled, root first. */
  notes: string[];
  /** tonal interval names, parallel to notes ("1P", "3m", …). */
  intervals: string[];
  pcs: number[];
  /** False when the suffix wasn't recognised and we fell back to a triad. */
  known: boolean;
}

const ROOT_RE = /^([A-G][#b]?)(.*)$/;
const NOTE_RE = /^[A-G][#b]?$/;

export function normalizeSymbol(raw: string): string {
  return raw
    .trim()
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .replace(/[Δ△]7?/g, 'maj7')
    .replace(/ø7?/g, 'm7b5')
    .replace(/°/g, 'dim');
}

export function isNoChord(symbol: string): boolean {
  return /^(n\.?c\.?|-|x)$/i.test(symbol.trim());
}

export function parseChord(raw: string): ParsedChord | null {
  const symbol = normalizeSymbol(raw);
  if (!symbol || isNoChord(symbol)) return null;

  let main = symbol;
  let bass: string | undefined;
  const slash = symbol.lastIndexOf('/');
  if (slash > 0 && NOTE_RE.test(symbol.slice(slash + 1))) {
    main = symbol.slice(0, slash);
    bass = symbol.slice(slash + 1);
  }

  const m = main.match(ROOT_RE);
  if (!m) return null;
  const root = m[1];
  const suffix = m[2];

  let c = Chord.getChord(suffix, root);
  let known = !c.empty;
  if (c.empty) {
    // Unknown quality: fall back to the triad the suffix most plausibly implies.
    const minorish = /^(m(?!aj)|min|-)/.test(suffix);
    c = Chord.getChord(minorish ? 'm' : '', root);
    known = false;
  }

  const notes = c.notes.map(tidyDoubles);
  return {
    symbol,
    root,
    rootPc: pcOf(root),
    suffix,
    bass,
    notes,
    intervals: c.intervals,
    pcs: notes.map(pcOf),
    known,
  };
}

/**
 * Transpose a chord symbol by semitones and re-spell its root (and slash bass)
 * the way it would be written in `targetKey`.
 */
export function transposeChordSymbol(raw: string, semitones: number, targetKey: Key): string {
  const symbol = normalizeSymbol(raw);
  if (mod12(semitones) === 0 || isNoChord(symbol)) return symbol;
  const p = parseChord(symbol);
  if (!p) return symbol;
  const root = spellPcInKey(p.rootPc + semitones, targetKey);
  const bass = p.bass ? '/' + spellPcInKey(pcOf(p.bass) + semitones, targetKey) : '';
  return `${root}${p.suffix}${bass}`;
}

/** "3m" → "b3", "7m" → "b7", "11A" → "#11", "5P" → "5". */
export function intervalToDegree(ivl: string): string {
  const m = ivl.match(/^(\d+)([PMmAd]+)$/);
  if (!m) return ivl;
  let num = parseInt(m[1], 10);
  const q = m[2];
  if (num === 8) num = 1;
  const simple = ((num - 1) % 7) + 1;
  const perfectClass = simple === 1 || simple === 4 || simple === 5;
  let acc = '';
  if (perfectClass) acc = q === 'A' ? '#' : q === 'd' ? 'b' : '';
  else acc = q === 'm' ? 'b' : q === 'A' ? '#' : q === 'd' ? 'bb' : '';
  return `${acc}${num}`;
}

const SEMITONE_DEGREES = ['1', 'b2', '2', 'b3', '3', '4', 'b5', '5', 'b6', '6', 'b7', '7'];

/** Generic degree label for a pitch class relative to a root pitch class. */
export function degreeFromRoot(pc: number, rootPc: number): string {
  return SEMITONE_DEGREES[mod12(pc - rootPc)];
}

export type ChordSlot = 'root' | 'third' | 'fifth' | 'seventh' | 'extension';

/** Which structural slot a chord interval fills. */
export function slotForInterval(ivl: string): ChordSlot {
  const num = parseInt(ivl, 10);
  if (num === 1 || num === 8) return 'root';
  if (num === 3) return 'third';
  if (num === 5) return 'fifth';
  if (num === 7) return 'seventh';
  return 'extension';
}

export { Note };
