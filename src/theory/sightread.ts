import { InstrumentId, INSTRUMENTS } from '../instruments/defs';
import { homeShift } from '../instruments/ranges';
import { transposeChordSymbol } from './chords';
import { octaveForSpelling, parseKey, pcOf, pretty, spellPcInKey, tonicFor, transposeKey } from './keys';

/**
 * Graded sight-reading pieces: short studies and tunes with a backing track,
 * for learning notes and fingerings while playing along.
 *
 * They are written for B♭ clarinet (the levels follow the order a clarinettist
 * meets the notes: left hand, right hand, little-finger keys, throat notes, the
 * break, the upper register), but like every chart they are STORED IN CONCERT
 * PITCH. Each one is authored as scale degrees of its key and turned into
 * ordinary chart text, so the band, the staff, the fingerings, key changes and
 * loops all work on it unchanged. Every other instrument gets the same pieces
 * moved to its own first notes (`homeShift`), without the ones that are only
 * about the clarinet, and its own ladder of new pieces (`LADDERS`).
 *
 * Tunes are all first published before 1929 (US public domain).
 */

export interface SightPiece {
  id: string;
  /** 1 (first notes) to 5 (across the whole instrument). */
  level: 1 | 2 | 3 | 4 | 5;
  title: string;
  /** What it teaches, in the notes the clarinettist reads. */
  focus: string;
  /** Chart text, concert pitch. */
  text: string;
  /** Warm-up (long tones), study (scales, the break), tune, or blues head (made for riffing on). */
  kind: PieceKind;
}

export type PieceKind = 'warmup' | 'study' | 'tune' | 'blues' | 'new';
export const KIND_LABELS: Record<PieceKind, string> = { warmup: 'warm-up', study: 'study', tune: 'tune', blues: 'blues', new: 'new' };

const LEVEL_WORDS: Record<SightPiece['level'], string> = {
  1: 'First notes: left hand ({C} to {G})',
  2: 'Low register: right hand and little fingers',
  3: 'Throat notes and low scales',
  4: 'Over the break',
  5: 'Both registers',
};

interface Spec {
  id: string;
  level: SightPiece['level'];
  title: string;
  focus: string;
  /** Concert key of the chart. */
  key: string;
  /** Concert MIDI note of degree 1. */
  one: number;
  tempo: number;
  style: 'swing' | 'ballad' | 'shuffle' | 'straight' | 'bossa';
  /** Beats in a bar when not 4. */
  time?: number;
  kind?: PieceKind;
  /** [chords, melody] for each line. Melody tokens: 1–7 (♭/♯ as b/#, ' up an octave, , down), . hold, r rest, [a b] two in one slot. */
  rows: [string, string][];
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const DEGREE = /([b#]?)([1-7])([',]*)/g;

/** A line of scale degrees → concert note names ("3 . 5, ." in B♭ with 1 = B♭3 → "D4 . F3 ."). */
export function degreesToNotes(line: string, key: string, one: number): string {
  const k = parseKey(key)!;
  return line.replace(DEGREE, (_, acc: string, deg: string, oct: string) => {
    const ups = (oct.match(/'/g)?.length ?? 0) - (oct.match(/,/g)?.length ?? 0);
    const midi = one + MAJOR[Number(deg) - 1] + (acc === '#' ? 1 : acc === 'b' ? -1 : 0) + 12 * ups;
    const name = spellPcInKey(midi, k);
    return `${name}${octaveForSpelling(midi, name)}`;
  });
}

/** How the pieces are worded: for a B♭ clarinet reading its own part, or for anyone reading concert pitch. */
export type SightReads = 'bb' | 'c' | 'eb';
/** Half steps from the note a B♭ clarinet reads to the note this player reads. */
const WORD_SHIFT: Record<SightReads, number> = { bb: 0, c: -2, eb: 7 };

/** Pieces about the clarinet itself: the break, the throat notes, its lowest keys. Nobody else is offered them. */
const CLARINET_ONLY = new Set(['sr-low-f-e', 'sr-throat-notes', 'sr-over-the-break', 'sr-break-jumps', 'sr-twelfths', 'sr-long-tones-break', 'wu-long-tones-down', 'wu-throat-tones']);
/** What the levels are called for everyone else. */
const PLAIN_LEVELS: Record<SightPiece['level'], string> = {
  1: 'Your first five notes',
  2: 'A few more notes',
  3: 'Quicker notes and new keys',
  4: 'Two lines, low and high',
  5: 'The whole instrument',
};

/**
 * Note names in titles and hints are written in braces as the B♭ clarinet reads
 * them ({E}, {Bb}, {F#}). A player reading concert pitch sees each one a whole
 * step lower, which is what the same fingering sounds.
 */
export function noteWords(text: string, reads: SightReads, moved = 0): string {
  const by = WORD_SHIFT[reads] + moved;
  return text.replace(/\{([A-G][b#]?)\}/g, (_, name: string) => pretty(by ? tonicFor((((pcOf(name) + by) % 12) + 12) % 12, 'major') : name));
}

/** A line of chords moved to another key, bar lines and section marks left alone. */
const moveChords = (line: string, by: number, key: string) =>
  by % 12 === 0 ? line : line.replace(/(\[[^\]]*\])|([A-G][^\s|]*)/g, (all, mark?: string) => (mark ? all : transposeChordSymbol(all, by, parseKey(key)!)));

function build(s: Spec, reads: SightReads, inst: InstrumentId): SightPiece {
  const by = homeShift(inst);
  const to = transposeKey(parseKey(s.key)!, by);
  const key = by % 12 === 0 ? s.key : `${to.tonic}${to.mode === 'minor' ? 'm' : ''}`;
  const own = inst === 'clarinet';
  const title = noteWords(own ? s.title : s.title.replace(/, (low register|across the break)$/, ''), reads, by);
  const head = [`title: ${title}`, `key: ${key}`, `tempo: ${s.tempo}`, `style: ${s.style}`, ...(s.time ? [`time: ${s.time}/4`] : [])];
  const body = s.rows.flatMap(([chords, melody]) => [moveChords(chords.trim(), by, key), `> ${degreesToNotes(melody.trim().replace(/\|$/, '').trim(), key, s.one + by)} |`]);
  const focus = own ? noteWords(s.focus, reads) : 'Look it over first: the lowest note, the highest note, the quickest bar. Then play it slowly without stopping.';
  return { id: s.id, level: s.level, title, focus, text: [...head, ...body].join('\n'), kind: s.kind ?? (TUNES.has(s.id) ? 'tune' : 'study') };
}

// Degree 1 for the keys used below, as concert MIDI. The clarinet reads a whole step higher.
const C4 = 58; // reads C4 (concert B♭3): key of B♭
const C5 = 70;
const G3 = 53; // reads G3 (concert F3): key of F
const G4 = 65;
const F3 = 51; // reads F3 (concert E♭3): key of E♭
const F4 = 63;

const JINGLE_A = "3 3 3 . | 3 3 3 . | 3 . 5 . 1 . . 2 | 3 . . .";
const ODE_A = '3 3 4 5 | 5 4 3 2 | 1 1 2 3 |';
const MINUET_A = "5 [1 2] [3 4] | 5 1 1 | 6 [4 5] [6 7] | 1' 1 1 | 4 [5 4] [3 2] | 3 [4 3] [2 1] |";
const GREEN_1 = '1 . 2 | 3 . . #4 3 . | 2 . 7, | 5, . . 6, 7, . |';
const GREEN_END = '1 . . 7, 6, . | #5, . . #4, #5, . | 6, . . | 6, . .';

const SPECS: Spec[] = [
  // ── Level 1: left hand only ────────────────────────────────────────────
  {
    id: 'sr-three-notes',
    level: 1,
    title: 'Three notes: {E}, {D}, {C}',
    focus: 'Left hand only. Thumb and one finger is {E}; add a finger for {D}, and another for {C}.',
    key: 'Bb',
    one: C4,
    tempo: 72,
    style: 'ballad',
    rows: [
      ['| Bb | Gm | Bb | Eb |', '3 . 2 . | 1 . . . | 3 . 2 . | 1 . . .'],
      ['| Bb | Gm | Cm7 F7 | Bb |', '1 2 3 . | 3 2 1 . | 2 . 2 . | 1 . . .'],
    ],
  },
  {
    id: 'sr-hot-cross-buns',
    level: 1,
    title: 'Hot Cross Buns',
    focus: 'The same three notes, {E} {D} {C}, as a tune. The quick notes are repeated, so only the tongue moves.',
    key: 'Bb',
    one: C4,
    tempo: 80,
    style: 'straight',
    rows: [['| Bb F7 Bb Bb | Bb F7 Bb Bb | Bb F7 | Bb F7 Bb Bb |', '3 2 1 . | 3 2 1 . | [1 1] [1 1] [2 2] [2 2] | 3 2 1 .']],
  },
  {
    id: 'sr-au-clair',
    level: 1,
    title: 'Au clair de la lune',
    focus: '{C}, {D} and {E} again, now with a skip from {C} up to {E}.',
    key: 'Bb',
    one: C4,
    tempo: 76,
    style: 'ballad',
    rows: [
      ['| Bb | Bb F7 | Bb F7 | Bb |', '1 1 1 2 | 3 . 2 . | 1 3 2 2 | 1 . . .'],
      ['| Bb | Bb F7 | Bb F7 | Bb |', '1 1 1 2 | 3 . 2 . | 1 3 2 2 | 1 . . .'],
    ],
  },
  {
    id: 'sr-five-notes',
    level: 1,
    title: 'Five notes: {C} up to {G}',
    focus: 'Adds {F} (thumb alone) and open {G} (no fingers). Steps first, then skips.',
    key: 'Bb',
    one: C4,
    tempo: 84,
    style: 'bossa',
    rows: [
      ['| Bb | Bb | F7 | Bb |', '1 2 3 4 | 5 . . . | 5 4 3 2 | 1 . . .'],
      ['| Bb | Bb | F7 | Bb |', '1 3 2 4 | 3 5 . . | 5 3 4 2 | 1 . . .'],
    ],
  },
  {
    id: 'sr-mary-lamb',
    level: 1,
    title: 'Mary Had a Little Lamb',
    focus: '{C}, {D}, {E} and one jump up to open {G}.',
    key: 'Bb',
    one: C4,
    tempo: 92,
    style: 'straight',
    rows: [
      ['| Bb | Bb | F7 | Bb |', '3 2 1 2 | 3 3 3 . | 2 2 2 . | 3 5 5 .'],
      ['| Bb | Bb | F7 | Bb |', '3 2 1 2 | 3 3 3 3 | 2 2 3 2 | 1 . . .'],
    ],
  },
  // ── Level 2: the low register ──────────────────────────────────────────
  {
    id: 'sr-jingle-bells',
    level: 2,
    title: 'Jingle Bells (chorus)',
    focus: 'Still {C} to {G}, but the rhythm needs reading: a long note then a quick one, and two quick notes on one beat.',
    key: 'Bb',
    one: C4,
    tempo: 104,
    style: 'swing',
    rows: [
      ['| Bb | Bb | Bb | Bb |', JINGLE_A],
      ['| Eb | Eb Bb | C7 | F7 |', '4 . 4 . 4 . . 4 | 4 3 3 [3 3] | 3 2 2 3 | 2 . 5 .'],
      ['| Bb | Bb | Bb | Bb |', JINGLE_A],
      ['| Eb | Eb Bb | F7 | Bb |', '4 . 4 . 4 . . 4 | 4 3 3 [3 3] | 5 5 4 2 | 1 . . .'],
    ],
  },
  {
    id: 'sr-low-g',
    level: 2,
    title: 'Down to low {G}',
    focus: 'The right hand joins in: {B}, {A} and {G} below {C}, one more finger each.',
    key: 'Bb',
    one: C4,
    tempo: 80,
    style: 'bossa',
    rows: [
      ['| Bb F7 | Gm F7 | F7 | Bb |', '1 . 7, . | 6, . 5, . | 5, 6, 7, 1 | 1 . . .'],
      ['| Bb | Gm | Cm7 F7 | Bb |', '3 2 1 7, | 6, 7, 1 . | 2 1 7, 6, | 1 . . .'],
    ],
  },
  {
    id: 'sr-aura-lee',
    level: 2,
    title: 'Aura Lee (1861)',
    focus: 'A tune around low {G}, {A}, {B}, {C} and {D}. Slow enough to look at each fingering.',
    key: 'Bb',
    one: C4,
    tempo: 80,
    style: 'ballad',
    rows: [
      ['| Bb | C7 | Cm7 F7 | Bb |', '5, 1 7, 1 | 2 6, 2 . | 1 7, 6, 7, | 1 . . .'],
      ['| Bb | C7 | Cm7 F7 | Bb |', '5, 1 7, 1 | 2 6, 2 . | 1 7, 6, 7, | 1 . . .'],
    ],
  },
  {
    id: 'sr-ode-to-joy',
    level: 2,
    title: 'Ode to Joy (Beethoven)',
    focus: 'Five notes from {C} to {G}, one drop to low {G}, and a dotted rhythm at the end of each line.',
    key: 'Bb',
    one: C4,
    tempo: 96,
    style: 'straight',
    rows: [
      ['[A] | Bb | F7 | Bb | Bb F7 |', `${ODE_A} 3 . . 2 2 . . .`],
      ['| Bb | F7 | Bb | F7 Bb |', `${ODE_A} 2 . . 1 1 . . .`],
      ['[B] | F7 | Bb | F7 | Bb F7 |', '2 2 3 1 | 2 [3 4] 3 1 | 2 [3 4] 3 2 | 1 2 5, .'],
      ['[A] | Bb | F7 | Bb | F7 Bb |', `${ODE_A} 2 . . 1 1 . . .`],
    ],
  },
  {
    id: 'sr-low-f-e',
    level: 2,
    title: 'Low {F} and {E}',
    focus: 'The bottom two notes of the clarinet, played with the little-finger keys. Check each one against the fingering.',
    key: 'Bb',
    one: C4,
    tempo: 84,
    style: 'shuffle',
    rows: [
      ['| Bb | Eb Bb | Bb F7 | Bb |', '1 5, 1 . | 4, . 3, . | 3, . 4, 5, | 1 . . .'],
      ['| Bb | F7 | F7 Bb | Bb |', '3, 4, 5, 6, | 7, 1 2 . | 5, 4, 3, 5, | 1 . . .'],
    ],
  },
  {
    id: 'sr-g-major-low',
    level: 2,
    title: '{G} major scale, low register',
    focus: 'Low {G} up to open {G}. The new note is {F#}: first finger alone, no thumb.',
    key: 'F',
    one: G3,
    tempo: 92,
    style: 'swing',
    rows: [
      ['| F6 | F6 | Gm7 C7 | F6 |', "1 2 3 4 | 5 6 7 1' | 1' 7 6 5 | 4 3 2 1"],
      ['| F6 | F6 C7 | Gm7 C7 | F6 |', "1 3 5 3 | 1' . 5 . | 1' 7 6 5 4 3 2 1 | 1 . . ."],
    ],
  },
  // ── Level 3: throat notes and low scales ───────────────────────────────
  {
    id: 'sr-throat-notes',
    level: 3,
    title: 'Throat notes: {G}, {A} and {Bb}',
    focus: 'Open {G}, then the throat key for {A}, then the throat key and the register key together for {Bb}. Keep the right hand down to steady them.',
    key: 'Eb',
    one: F4,
    tempo: 80,
    style: 'bossa',
    rows: [
      ['| Eb Bb7 | Eb Bb7 | Eb Ab | Eb |', '1 . 2 . | 3 . 2 . | 1 2 3 4 | 3 . . .'],
      ['| Ab Eb | Bb7 | Eb Bb7 | Eb |', '4 3 2 1 | 7, 1 2 . | 3 4 3 2 | 1 . . .'],
    ],
  },
  {
    id: 'sr-frere-jacques',
    level: 3,
    title: 'Frère Jacques',
    focus: 'Up to throat {A} and down to low {G}, with running quick notes in the third line.',
    key: 'Bb',
    one: C4,
    tempo: 100,
    style: 'straight',
    rows: [
      ['| Bb | Bb | Bb | Bb |', '1 2 3 1 | 1 2 3 1 | 3 4 5 . | 3 4 5 .'],
      ['| Bb | Bb | Bb F7 Bb Bb | Bb F7 Bb Bb |', '[5 6] [5 4] 3 1 | [5 6] [5 4] 3 1 | 1 5, 1 . | 1 5, 1 .'],
    ],
  },
  {
    id: 'sr-twinkle',
    level: 3,
    title: 'Twinkle, Twinkle, Little Star',
    focus: 'A leap from {C} up to open {G}, then throat {A}. Watch the {A}-to-{G} change.',
    key: 'Bb',
    one: C4,
    tempo: 100,
    style: 'swing',
    rows: [
      ['[A] | Bb | Eb Bb | Eb Bb | F7 Bb |', '1 1 5 5 | 6 6 5 . | 4 4 3 3 | 2 2 1 .'],
      ['[B] | Bb Eb | Bb F7 | Bb Eb | Bb F7 |', '5 5 4 4 | 3 3 2 . | 5 5 4 4 | 3 3 2 .'],
      ['[A] | Bb | Eb Bb | Eb Bb | F7 Bb |', '1 1 5 5 | 6 6 5 . | 4 4 3 3 | 2 2 1 .'],
    ],
  },
  {
    id: 'sr-f-major-low',
    level: 3,
    title: '{F} major scale, low register',
    focus: 'Low {F} up to {F}, with {Bb}. Straight up and down, then in skips of a third.',
    key: 'Eb',
    one: F3,
    tempo: 88,
    style: 'swing',
    rows: [
      ['| Eb6 | Eb6 | Fm7 Bb7 | Eb6 |', "1 2 3 4 | 5 6 7 1' | 1' 7 6 5 | 4 3 2 1"],
      ['| Eb6 | Eb6 Ab | Bb7 | Eb6 |', "1 3 2 4 | 3 5 4 6 | 5 7 6 1' | 1' . . ."],
    ],
  },
  // ── Level 4: over the break ────────────────────────────────────────────
  {
    id: 'sr-over-the-break',
    level: 4,
    title: 'Over the break: {A} to {B}',
    focus: 'From throat {A} (one key) to {B} (every finger down, plus the register key). Slow, so the fingers can land together.',
    key: 'Bb',
    one: C4,
    tempo: 66,
    style: 'ballad',
    rows: [
      ['| Bb Gm | F7 Bb | Bb F7 | Eb Bb |', "5 . 6 . | 7 . 1' . | 1' . 7 . | 6 . 5 ."],
      ['| Gm | Eb | F7 | Bb |', "6 7 1' . | 1' 7 6 . | 5 6 7 1' | 1' . . ."],
    ],
  },
  {
    id: 'sr-c-major-across',
    level: 4,
    title: '{C} major scale, across the break',
    focus: 'One octave from low {C} to the {C} above the break, and one step past it to {D}.',
    key: 'Bb',
    one: C4,
    tempo: 84,
    style: 'swing',
    rows: [
      ['| Bb | Bb | F7 Bb | F7 |', "1 2 3 4 | 5 6 7 1' | 2' . 1' . | 7 6 5 ."],
      ['| Gm7 | Eb F7 | Bb | Bb |', "1' 7 6 5 | 4 3 2 1 | 1 3 5 1' | 1' . . ."],
    ],
  },
  {
    id: 'sr-largo',
    level: 4,
    title: 'Largo, New World Symphony (Dvořák)',
    focus: 'All in the upper register, {C} to {G}: the same fingers as low {F} to {C}, with the register key.',
    key: 'Bb',
    one: C5,
    tempo: 58,
    style: 'ballad',
    rows: [
      ['| Bb | Gm7 | Cm7 F7 | F7 |', '3 . . 5 5 . . . | 3 . . 2 1 . . . | 2 . . 3 5 . . 3 | 2 . . .'],
      ['| Bb | Gm7 | Cm7 F7 | Bb |', '3 . . 5 5 . . . | 3 . . 2 1 . . . | 2 . 3 . 2 . . 1 | 1 . . .'],
    ],
  },
  {
    id: 'sr-greensleeves',
    level: 4,
    title: 'Greensleeves',
    focus: 'In three, low register, down to the bottom note, with {F#} and {G#} to read. Long, so loop a section from the Song menu.',
    key: 'Gm',
    one: C4,
    tempo: 100,
    style: 'straight',
    time: 3,
    rows: [
      ['| Gm |', 'r r 6,'],
      ['[A] | Gm | Gm | F | Dm |', GREEN_1],
      ['| Eb | Gm | D7 | D7 |', '1 . 6, | 6, . . #5, 6, . | 7, . #5, | 3, . 6,'],
      ['| Gm | Gm | F | Dm |', GREEN_1],
      ['| Eb | D7 | Gm | Gm |', GREEN_END],
      ['[B] | Bb | Bb | F | Dm |', '5 . . | 5 . . #4 3 . | 2 . 7, | 5, . . 6, 7, . |'],
      ['| Eb | Gm | D7 | D7 |', '1 . 6, | 6, . . #5, 6, . | 7, . #5, | 3, . .'],
      ['| Bb | Bb | F | Dm |', '5 . . | 5 . . #4 3 . | 2 . 7, | 5, . . 6, 7, . |'],
      ['| Eb | D7 | Gm | Gm |', GREEN_END],
    ],
  },
  // ── Level 5: both registers ────────────────────────────────────────────
  {
    id: 'sr-thirds-across',
    level: 5,
    title: '{C} major in thirds, across the break',
    focus: 'Skipping in thirds from low {B} up to {D} over the break, in quick notes. Every crossing is a different pair of fingerings.',
    key: 'Bb',
    one: C4,
    tempo: 76,
    style: 'bossa',
    rows: [['| Bbmaj7 | Cm7 F7 | Bbmaj7 | Cm7 F7 |', "1 3 2 4 3 5 4 6 | 5 7 6 1' 7 2' 1' . | 1' 6 7 5 6 4 5 3 | 4 2 3 1 2 7, 1 ."]],
  },
  {
    id: 'sr-g-two-octaves',
    level: 5,
    title: '{G} major, two octaves',
    focus: 'Low {G} to high {G} and back in quick notes, then the arpeggio. Low register, throat notes, the break and the upper register in one line.',
    key: 'F',
    one: G3,
    tempo: 80,
    style: 'swing',
    rows: [
      ['| Fmaj7 | Dm7 | Gm7 C7 | Fmaj7 |', "1 2 3 4 5 6 7 1' | 2' 3' 4' 5' 6' 7' 1'' . | 1'' 7' 6' 5' 4' 3' 2' 1' | 7 6 5 4 3 2 1 ."],
      ['| Fmaj7 | Fmaj7 | F6 | F6 |', "1 3 5 1' | 3' 5' 1'' . | 1'' 5' 3' 1' | 5 3 1 ."],
    ],
  },
  {
    id: 'sr-minuet-in-g',
    level: 5,
    title: 'Minuet in G (Petzold)',
    focus: 'In three. It keeps jumping between the throat notes and the upper register, with runs of quick notes over the break.',
    key: 'F',
    one: G4,
    tempo: 92,
    style: 'straight',
    time: 3,
    rows: [
      ['| F | F | Bb | F | Gm | F |', MINUET_A],
      ['| C | C |', '7, [1 2] [3 1] | 2 . .'],
      ['| F | F | Bb | F | Gm | F |', MINUET_A],
      ['| C7 | F |', '2 [3 2] [1 7,] | 1 . .'],
    ],
  },
];

const TUNES = new Set(['sr-hot-cross-buns', 'sr-au-clair', 'sr-mary-lamb', 'sr-jingle-bells', 'sr-aura-lee', 'sr-ode-to-joy', 'sr-frere-jacques', 'sr-twinkle', 'sr-largo', 'sr-greensleeves', 'sr-minuet-in-g']);

// Warm-ups, studies for the break, and tunes made for riffing (added v0.25). Merged into the levels below.
const MORE: Spec[] = [
  {
    id: 'sr-long-tones-low',
    level: 1,
    kind: 'warmup',
    title: 'Long tones: {C} to {G}',
    focus: 'Four slow beats on each note. Steady air, no wobble, and listen for the note settling with the band.',
    key: 'Bb',
    one: C4,
    tempo: 60,
    style: 'ballad',
    rows: [
      ['| Bb | Cm7 | Dm7 | Eb |', '1 . . . | 2 . . . | 3 . . . | 4 . . .'],
      ['| F7 | Eb | Cm7 | Bb |', '5 . . . | 4 . . . | 2 . . . | 1 . . .'],
    ],
  },
  {
    id: 'sr-saints',
    level: 2,
    kind: 'tune',
    title: 'When the Saints Go Marching In',
    focus: 'Five notes, {C} to {G}, each phrase starting after a rest. A New Orleans tune: once it is in your fingers, riff on it.',
    key: 'Bb',
    one: C4,
    tempo: 112,
    style: 'swing',
    rows: [
      ['| Bb | Bb | Bb | Bb |', 'r 1 3 4 | 5 . . . | r 1 3 4 | 5 . . .'],
      ['| Bb | Bb | Bb | F7 |', 'r 1 3 4 | 5 . 3 . | 1 . 3 . | 2 . . .'],
      ['| Bb | Bb7 | Eb | Ebm |', 'r 3 3 2 | 1 . . 1 | 3 . 5 . | 5 4 . .'],
      ['| Bb | F7 | Bb | Bb |', 'r 3 4 5 | 3 . 1 . | 2 . . . | 1 . . .'],
    ],
  },
  {
    id: 'sr-woodshed-blues',
    level: 2,
    kind: 'blues',
    title: 'Woodshed Blues',
    focus: 'A 12-bar blues riff on {C}, {Eb}, {F}, {F#} and {G}. Play it as written, then make up your own riffs with the same five notes.',
    key: 'Bb',
    one: C4,
    tempo: 96,
    style: 'shuffle',
    rows: [
      ['| Bb7 | Bb7 | Bb7 | Bb7 |', '1 b3 4 #4 | 5 . . . | 5 b3 4 b3 | 1 . . .'],
      ['| Eb7 | Eb7 | Bb7 | Bb7 |', '1 b3 4 #4 | 5 . . . | 5 b3 4 b3 | 1 . . .'],
      ['| F7 | Eb7 | Bb7 | F7 |', '5 . 5 . | 4 . 4 . | b3 . 1 . | 2 . . .'],
    ],
  },
  {
    id: 'sr-night-owl-blues',
    level: 3,
    kind: 'blues',
    title: 'Night Owl Blues',
    focus: 'A swinging blues line down to low {G} and up to throat {Bb}. The notes of the blues scale; riff on them once you have it.',
    key: 'Bb',
    one: C4,
    tempo: 120,
    style: 'swing',
    rows: [
      ['| Bb7 | Bb7 | Bb7 | Bb7 |', 'r 1 b3 5 | b7 . 5 . | r 1 b3 5 | b7 5 b3 1'],
      ['| Eb7 | Eb7 | Bb7 | Bb7 |', 'r 1 b3 5 | b7 . 5 . | r 1 b3 5 | b7 5 b3 1'],
      ['| F7 | Eb7 | Bb7 | F7 |', '2 . 4 . | 1 . b3 . | 1 5, b7, 5, | 2 . . .'],
    ],
  },
  {
    id: 'sr-long-tones-break',
    level: 4,
    kind: 'warmup',
    title: 'Long tones over the break',
    focus: 'From open {G} up through the throat notes to {D} above the break and back, four beats each. Keep the right hand down from {Bb} up.',
    key: 'Bb',
    one: C4,
    tempo: 60,
    style: 'ballad',
    rows: [
      ['| Bb | Gm7 | F7 | Bb |', "5 . . . | 6 . . . | 7 . . . | 1' . . ."],
      ['| Cm7 | Bb | F7 | Bb |', "2' . . . | 1' . . . | 7 . . . | 1' . . ."],
    ],
  },
  {
    id: 'sr-break-jumps',
    level: 4,
    kind: 'study',
    title: 'Break jumps: {G} to {D}',
    focus: 'Open {G} up to {D} over the break, then {A} to {E}. Put the right hand down while {G} sounds, so only the left hand and the register key move.',
    key: 'Bb',
    one: C4,
    tempo: 72,
    style: 'bossa',
    rows: [
      ['| Bb | Bb | Gm7 | Gm7 |', "5 . 2' . | 5 . 2' . | 6 . 3' . | 6 . 3' ."],
      ['| F7 | F7 | Bb | Bb |', "7 . 2' . | 7 2' 1' 7 | 1' . 5 . | 1' . . ."],
    ],
  },
  {
    id: 'sr-twelfths',
    level: 4,
    kind: 'study',
    title: 'Twelfths: add the register key',
    focus: 'Each low note, then the same fingers with the register key: {E} to {B}, {F} to {C}, {G} to {D}, up to {C} to {G}. The quickest way to learn the upper register.',
    key: 'Bb',
    one: C4,
    tempo: 60,
    style: 'ballad',
    rows: [
      ['| Dm7 | Eb | F7 | Gm7 |', "3, . 7 . | 4, . 1' . | 5, . 2' . | 6, . 3' ."],
      ['| A7 | Bb | Bb | Bb |', "7, . #4' . | 1 . 5' . | 5' . . . | 1 . . ."],
    ],
  },
  // ── warm-ups (v0.26) ───────────────────────────────────────────────
  {
    id: 'wu-slow-slurs',
    level: 1,
    kind: 'warmup',
    title: 'Slow slurs: {C}, {E}, {G}',
    focus: 'One breath per line, no tonguing: let the fingers change while the air keeps going.',
    key: 'Bb',
    one: C4,
    tempo: 66,
    style: 'ballad',
    rows: [
      ['| Bb | Bb | Bb | F7 |', '1 . 3 . | 5 . 3 . | 1 . 5 . | 2 . . .'],
      ['| Bb | Eb | F7 | Bb |', '3 . 5 . | 4 . 2 . | 5 . 2 . | 1 . . .'],
    ],
  },
  {
    id: 'wu-tonguing',
    level: 1,
    kind: 'warmup',
    title: 'Tonguing on one note',
    focus: 'Open {G}, then {C}: quarter notes, then eighths. A light "too" on the reed, the air never stops between notes.',
    key: 'Bb',
    one: C4,
    tempo: 80,
    style: 'straight',
    rows: [
      ['| Bb | Bb | F7 | F7 |', '5 5 5 5 | [5 5] [5 5] [5 5] 5 | 2 2 2 2 | [2 2] [2 2] [2 2] 2'],
      ['| Bb | Bb | F7 | Bb |', '1 1 1 1 | [1 1] [1 1] [1 1] 1 | [2 2] [2 2] [5 5] 5 | 1 . . .'],
    ],
  },
  {
    id: 'wu-finger-flips',
    level: 1,
    kind: 'warmup',
    title: 'Finger flips: {C}, {D}, {E}, {F}',
    focus: 'Small quick turns under the left hand. Keep the fingers close to the holes and lift them together.',
    key: 'Bb',
    one: C4,
    tempo: 84,
    style: 'bossa',
    rows: [
      ['| Bb | Cm7 | Bb | F7 |', '[1 2] [3 2] [1 2] [3 2] | [2 3] [4 3] [2 3] [4 3] | [3 2] [1 2] [3 2] [1 2] | 2 . . .'],
      ['| Bb | Cm7 F7 | Bb | Bb |', '[1 2] [3 4] [5 4] [3 2] | [2 3] [4 3] [2 1] 2 | 1 . 3 . | 1 . . .'],
    ],
  },
  {
    id: 'wu-long-tones-down',
    level: 2,
    kind: 'warmup',
    title: 'Long tones down to low {E}',
    focus: 'From open {G} down one finger at a time to the lowest note. Cover the holes fully; if a note squeaks, check the right hand.',
    key: 'Bb',
    one: C4,
    tempo: 60,
    style: 'ballad',
    rows: [
      ['| Bb | Eb | Dm7 | Cm7 |', '5 . . . | 4 . . . | 3 . . . | 2 . . .'],
      ['| Bb | F7 | Gm7 | F7 |', '1 . . . | 7, . . . | 6, . . . | 5, . . .'],
      ['| Eb | Dm7 | Cm7 F7 | Bb |', '4, . . . | 3, . . . | 5, . . . | 1 . . .'],
    ],
  },
  {
    id: 'wu-throat-tones',
    level: 3,
    kind: 'warmup',
    title: 'Throat tones: {G}, {A}, {Bb}',
    focus: 'The three notes that sound thin. Keep the right hand down, open the throat, and match their sound to the low notes around them.',
    key: 'Bb',
    one: C4,
    tempo: 66,
    style: 'ballad',
    rows: [
      ['| Bb | Gm7 | Ab7 | Gm7 |', '5 . . . | 6 . . . | b7 . . . | 6 . . .'],
      ['| Bb | Cm7 | F7 | Bb |', '5 . 6 . | b7 . 6 . | 5 . 3 . | 1 . . .'],
    ],
  },
  {
    id: 'wu-chromatic',
    level: 3,
    kind: 'warmup',
    title: 'Chromatic warm-up: {C} to {G}',
    focus: 'Every half step up and back. Slow and even: the sharps and flats are where the fingers hesitate.',
    key: 'Bb',
    one: C4,
    tempo: 72,
    style: 'straight',
    rows: [
      ['| Bb | Bb | F7 | F7 |', '1 #1 2 #2 | 3 4 #4 5 | 5 #4 4 3 | b3 2 b2 1'],
      ['| Bb | Bb | F7 | Bb |', '[1 #1] [2 #2] [3 4] [#4 5] | [5 #4] [4 3] [b3 2] [b2 1] | 2 . 5, . | 1 . . .'],
    ],
  },
];

for (const m of MORE) SPECS.push(m);
// stable: within a level, the earlier pieces keep their places
SPECS.sort((a, b) => a.level - b.level);

const lists = new Map<string, SightPiece[]>();
/**
 * The pieces for an instrument, in its own key and place, worded for the way the
 * player reads. Reading a horn in C changes only the titles and hints.
 */
export function sightReading(reads: SightReads, inst: InstrumentId = 'clarinet'): SightPiece[] {
  const k = `${reads}:${inst}`;
  let list = lists.get(k);
  if (!list) lists.set(k, (list = SPECS.filter((s) => inst === 'clarinet' || !CLARINET_ONLY.has(s.id)).map((s) => build(s, reads, inst))));
  return list;
}
/** The pieces as a B♭ clarinet reads them (the levels are checked against these). */
export const SIGHT_READING: SightPiece[] = sightReading('bb');
export const sightLevels = (reads: SightReads, inst: InstrumentId = 'clarinet'): Record<number, string> =>
  Object.fromEntries(Object.entries(inst === 'clarinet' ? LEVEL_WORDS : PLAIN_LEVELS).map(([k, v]) => [k, noteWords(v, reads)]));
export const SIGHT_LEVELS = sightLevels('bb');

const EVERY: [SightReads, InstrumentId][] = [['bb', 'clarinet'], ['c', 'clarinet'], ['c', 'flute'], ['eb', 'alto-sax'], ['c', 'alto-sax'], ['bb', 'tenor-sax'], ['c', 'tenor-sax'], ['bb', 'trumpet'], ['c', 'trumpet'], ['c', 'fiddle'], ['c', 'guitar'], ['c', 'bass'], ['c', 'piano']];
/** The piece this chart text is (for any instrument, in either wording), if it is one of them. */
export function sightPieceOf(chartText: string): SightPiece | undefined {
  for (const [reads, inst] of EVERY) {
    const x = sightReading(reads, inst).find((p) => p.text === chartText);
    if (x) return x;
  }
  return newPieceOf(chartText);
}

// ── New pieces, made fresh at each level ───────────────────────────────
//
// Every level has more to read than the pieces written out above: a short
// piece (two lines of four bars) is made from the level's own notes, with a
// plain progression under it. The same level and number always make the same
// piece, so it can be stored in the chart text and come back.

/** Written keys (as the clarinet reads), the stretch of notes, and the tempo for each level. */
type Rung = { keys: number[]; lines: [number, number][] };
const NEW_LEVELS: Record<SightPiece['level'], Rung & { tempo: number; cells: string[] }> = {
  // written MIDI bounds per line; keys as written tonic pitch classes (0 = C, 7 = G, 5 = F, 2 = D)
  1: { keys: [0], lines: [[60, 67], [60, 67]], tempo: 72, cells: ['h h', 'q q h', 'w', 'q q q q', 'h q q'] },
  2: { keys: [0, 7], lines: [[52, 67], [55, 67]], tempo: 76, cells: ['h h', 'q q h', 'q q q q', 'h q q', 'dh q', 'q h q'] },
  3: { keys: [0, 7, 5], lines: [[52, 70], [55, 70]], tempo: 84, cells: ['q q h', 'q q q q', 'h q q', 'dh q', 'e e q h', 'q e e h', 'q q e e q'] },
  4: { keys: [0, 7, 5], lines: [[57, 72], [69, 79]], tempo: 88, cells: ['q q h', 'q q q q', 'dh q', 'e e q h', 'q e e h', 'q q e e q', 'e e e e h'] },
  5: { keys: [0, 7, 5, 2], lines: [[55, 79], [67, 86]], tempo: 96, cells: ['q q q q', 'e e q h', 'q e e h', 'q q e e q', 'e e e e h', 'q e e e e q', 'e e q e e q'] },
};

/**
 * Every other instrument's own ladder: the notes and keys it meets at each level,
 * as it reads them. Same rhythms and tempos as the clarinet's.
 */
const SAX: Rung[] = [
  { keys: [7], lines: [[67, 74], [67, 74]] },
  { keys: [7, 0], lines: [[62, 74], [62, 74]] },
  { keys: [7, 0, 5], lines: [[62, 79], [62, 79]] },
  { keys: [7, 0, 5, 2], lines: [[60, 77], [69, 84]] },
  { keys: [0, 7, 5, 2, 10], lines: [[58, 79], [70, 89]] },
];
const LADDERS: Partial<Record<InstrumentId, Rung[]>> = {
  flute: [
    { keys: [7], lines: [[67, 74], [67, 74]] },
    { keys: [7, 5], lines: [[65, 77], [65, 77]] },
    { keys: [7, 5, 0], lines: [[62, 81], [62, 81]] },
    { keys: [7, 5, 0, 2], lines: [[62, 79], [72, 86]] },
    { keys: [7, 5, 0, 2, 10], lines: [[60, 81], [72, 91]] },
  ],
  'alto-sax': SAX,
  'tenor-sax': SAX,
  trumpet: [
    { keys: [0], lines: [[60, 67], [60, 67]] },
    { keys: [0, 5], lines: [[60, 72], [60, 72]] },
    { keys: [0, 5, 7], lines: [[58, 74], [58, 74]] },
    { keys: [0, 5, 7, 10], lines: [[57, 72], [67, 79]] },
    { keys: [0, 5, 7, 10, 2], lines: [[55, 76], [67, 84]] },
  ],
  fiddle: [
    { keys: [2], lines: [[62, 69], [62, 69]] },
    { keys: [2, 9], lines: [[62, 76], [62, 76]] },
    { keys: [2, 9, 7], lines: [[62, 81], [62, 81]] },
    { keys: [2, 9, 7, 0], lines: [[55, 74], [69, 83]] },
    { keys: [2, 9, 7, 0, 5], lines: [[55, 78], [67, 83]] },
  ],
  guitar: [
    { keys: [7], lines: [[67, 74], [67, 74]] },
    { keys: [7, 0], lines: [[64, 79], [64, 79]] },
    { keys: [7, 0, 2], lines: [[55, 79], [55, 79]] },
    { keys: [7, 0, 2, 9], lines: [[52, 74], [64, 79]] },
    { keys: [7, 0, 2, 9, 4], lines: [[52, 79], [67, 86]] },
  ],
  bass: [
    { keys: [7], lines: [[43, 50], [43, 50]] },
    { keys: [7, 0], lines: [[40, 52], [40, 52]] },
    { keys: [7, 0, 2], lines: [[40, 55], [40, 55]] },
    { keys: [7, 0, 2, 5], lines: [[40, 55], [48, 60]] },
    { keys: [7, 0, 2, 5, 9], lines: [[40, 60], [50, 67]] },
  ],
  piano: [
    { keys: [0], lines: [[60, 67], [60, 67]] },
    { keys: [0, 7], lines: [[60, 72], [60, 72]] },
    { keys: [0, 7, 5], lines: [[57, 76], [57, 76]] },
    { keys: [0, 7, 5, 2], lines: [[60, 79], [67, 84]] },
    { keys: [0, 7, 5, 2, 10], lines: [[57, 81], [69, 88]] },
  ],
};

/** Chord progressions, as [semitones above the tonic, quality] per bar. The second line always comes home. */
const FIRST_LINES: [number, string][][] = [
  [[0, ''], [5, ''], [7, '7'], [0, '']],
  [[0, ''], [9, 'm'], [2, 'm'], [7, '7']],
  [[0, ''], [0, ''], [5, ''], [7, '7']],
  [[0, ''], [4, 'm'], [5, ''], [7, '7']],
];
const SECOND_LINES: [number, string][][] = [
  [[0, ''], [5, ''], [7, '7'], [0, '']],
  [[9, 'm'], [2, 'm'], [7, '7'], [0, '']],
  [[5, ''], [0, ''], [7, '7'], [0, '']],
  [[2, 'm'], [7, '7'], [0, ''], [0, '']],
];
const QUALITY_TONES: Record<string, number[]> = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 7, 10] };
const STYLES = ['straight', 'swing', 'bossa', 'ballad'] as const;

/** A small seeded random number generator (mulberry32), so a level and number always make the same piece. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NEW_TITLE = /^New piece no\. (\d+) \(level ([1-5])\)$/;
export const NEW_ID = /^new-([1-5])-(\d+)$/;
export const newPieceId = (level: number, seed: number) => `new-${level}-${seed}`;

/**
 * A new piece to read at a level: eight bars in one of the level's keys, made
 * only of the notes that level has taught (as the clarinet reads them), moving
 * mostly by step with the odd skip to a chord note, and ending on the home note.
 * Levels 4 and 5 put the second line higher (over the break, on a clarinet).
 * No jump is wider than an octave.
 */
export function newPiece(level: SightPiece['level'], seed: number, reads: SightReads = 'bb', inst: InstrumentId = 'clarinet'): SightPiece {
  const L = { ...NEW_LEVELS[level], ...LADDERS[inst]?.[level - 1] };
  const up = INSTRUMENTS[inst].transpose; // written = concert + up
  const rnd = seeded(seed * 7919 + level * 104729);
  const pick = <T,>(xs: readonly T[]): T => xs[Math.floor(rnd() * xs.length)];
  const tonic = pick(L.keys); // written
  const concertKeyName = tonicFor((((tonic - up) % 12) + 12) % 12, 'major');
  const concertKey = parseKey(concertKeyName)!;
  const scale = MAJOR.map((x) => (tonic + x) % 12);
  const progression = [pick(FIRST_LINES), pick(SECOND_LINES)];
  const style = level === 1 ? 'ballad' : pick(STYLES);

  const chordName = ([above, q]: [number, string]) => {
    const pc = (tonic - up + above + 120) % 12;
    return `${spellPcInKey(pc, concertKey)}${q}`;
  };
  const noteName = (written: number) => {
    const concert = written - up;
    const name = spellPcInKey(concert, concertKey);
    return `${name}${octaveForSpelling(concert, name)}`;
  };

  const rows: string[] = [];
  let prev = -1;
  progression.forEach((line, li) => {
    const [lo, hi] = L.lines[li];
    const pool: number[] = [];
    for (let m = lo; m <= hi; m++) if (scale.includes(m % 12)) pool.push(m);
    const home = pool.filter((m) => m % 12 === tonic);
    // where this line starts: near the last note, or (over the break) up in the upper register
    let at: number;
    if (prev < 0) at = pool.indexOf(home[0]) >= 0 ? pool.indexOf(home[Math.floor(home.length / 2)] ?? home[0]) : Math.floor(pool.length / 2);
    else at = pool.reduce((best, m, i) => (Math.abs(m - prev) < Math.abs(pool[best] - prev) ? i : best), 0);
    if (at < 0) at = 0;
    const bars: string[] = [];
    line.forEach((ch, bi) => {
      const last = li === 1 && bi === 3;
      const tones = QUALITY_TONES[ch[1]].map((x) => (tonic + ch[0] + x) % 12);
      const isChordTone = (m: number) => tones.includes(m % 12);
      const cell = (last ? 'w' : pick(L.cells)).split(' ');
      const slots: string[] = [];
      let first = true;
      const next = (): number => {
        if (first) {
          first = false;
          // land on a chord note near where the line is
          const near = pool.map((m, i) => ({ m, i })).filter((x) => isChordTone(x.m) && Math.abs(x.i - at) <= 3 && (prev < 0 || Math.abs(x.m - prev) <= 12));
          if (near.length) at = pick(near).i;
        } else {
          const r = rnd();
          const toCentre = at < pool.length / 3 ? 1 : at > (2 * pool.length) / 3 ? -1 : rnd() < 0.5 ? 1 : -1;
          if (r < 0.62) at += toCentre;
          else if (r < 0.82) at += 2 * toCentre;
          else if (r < 0.9) at += 0;
          else at -= toCentre;
        }
        at = Math.max(0, Math.min(pool.length - 1, at));
        return pool[at];
      };
      for (const c of cell) {
        if (last) {
          // home: the tonic nearest the line
          const h = home.reduce((b, m) => (Math.abs(m - pool[at]) < Math.abs(b - pool[at]) ? m : b), home[0]);
          slots.push(noteName(h), '.', '.', '.');
          at = pool.indexOf(h);
          break;
        }
        if (c === 'e') {
          // two eighths share one slot
          if (slots.length && slots[slots.length - 1] === '__e') {
            slots[slots.length - 1] = `[${pendingE} ${noteName(next())}]`;
          } else {
            pendingE = noteName(next());
            slots.push('__e');
          }
          continue;
        }
        const n = noteName(next());
        const len = c === 'q' ? 1 : c === 'h' ? 2 : c === 'dh' ? 3 : 4;
        slots.push(n, ...Array(len - 1).fill('.'));
      }
      bars.push(slots.join(' '));
      prev = pool[at];
    });
    rows.push(`| ${line.map(chordName).join(' | ')} |`, `> ${bars.join(' | ')} |`);
  });

  const title = `New piece no. ${seed} (level ${level})`;
  const head = [`title: ${title}`, `key: ${concertKeyName}`, `tempo: ${L.tempo}`, `style: ${style}`];
  const focus = noteWords(`Made fresh from level ${level}'s notes (${(inst === 'clarinet' ? LEVEL_WORDS : PLAIN_LEVELS)[level].replace(/^[^:]*: /, '').replace(/^./, (c) => c.toLowerCase())}). Read it once through without stopping, then again.`, reads);
  return { id: newPieceId(level, seed), level, title, focus, text: [...head, ...rows].join('\n'), kind: 'new' };
}
let pendingE = '';

/** The new piece this chart text is, if it is one. */
export function newPieceOf(chartText: string, reads: SightReads = 'bb', inst: InstrumentId = 'clarinet'): SightPiece | undefined {
  const t = chartText.match(/^title: (.*)$/m)?.[1];
  const m = t?.match(NEW_TITLE);
  return m ? newPiece(Number(m[2]) as SightPiece['level'], Number(m[1]), reads, inst) : undefined;
}

/** A piece by id: one of the written-out pieces, or a new one. */
export function sightById(id: string, reads: SightReads, inst: InstrumentId = 'clarinet'): SightPiece | undefined {
  const m = id.match(NEW_ID);
  if (m) return newPiece(Number(m[1]) as SightPiece['level'], Number(m[2]), reads, inst);
  return sightReading(reads, inst).find((x) => x.id === id);
}
