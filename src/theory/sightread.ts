import { octaveForSpelling, parseKey, pcOf, pretty, spellPcInKey, tonicFor } from './keys';

/**
 * Graded sight-reading pieces: short studies and tunes with a backing track,
 * for learning notes and fingerings while playing along.
 *
 * They are written for B♭ clarinet (the levels follow the order a clarinettist
 * meets the notes: left hand, right hand, little-finger keys, throat notes, the
 * break, the upper register), but like every chart they are STORED IN CONCERT
 * PITCH and work on any instrument. Each one is authored as scale degrees of
 * its key and turned into ordinary chart text, so the band, the staff, the
 * fingerings, key changes and loops all work on it unchanged.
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

export type PieceKind = 'warmup' | 'study' | 'tune' | 'blues';
export const KIND_LABELS: Record<PieceKind, string> = { warmup: 'warm-up', study: 'study', tune: 'tune', blues: 'blues' };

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
export type SightReads = 'bb' | 'c';

/**
 * Note names in titles and hints are written in braces as the B♭ clarinet reads
 * them ({E}, {Bb}, {F#}). A player reading concert pitch sees each one a whole
 * step lower, which is what the same fingering sounds.
 */
export function noteWords(text: string, reads: SightReads): string {
  return text.replace(/\{([A-G][b#]?)\}/g, (_, name: string) => pretty(reads === 'bb' ? name : tonicFor(pcOf(name) - 2, 'major')));
}

function build(s: Spec, reads: SightReads): SightPiece {
  const title = noteWords(s.title, reads);
  const head = [`title: ${title}`, `key: ${s.key}`, `tempo: ${s.tempo}`, `style: ${s.style}`, ...(s.time ? [`time: ${s.time}/4`] : [])];
  const body = s.rows.flatMap(([chords, melody]) => [chords.trim(), `> ${degreesToNotes(melody.trim().replace(/\|$/, '').trim(), s.key, s.one)} |`]);
  return { id: s.id, level: s.level, title, focus: noteWords(s.focus, reads), text: [...head, ...body].join('\n'), kind: s.kind ?? (TUNES.has(s.id) ? 'tune' : 'study') };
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

const LISTS: Record<SightReads, SightPiece[]> = { bb: SPECS.map((s) => build(s, 'bb')), c: SPECS.map((s) => build(s, 'c')) };

/** The pieces as a B♭ clarinet reads them (the levels are checked against these). */
export const SIGHT_READING: SightPiece[] = LISTS.bb;

/** The same pieces and the same sounds, worded for the way the player reads. Only titles and hints differ. */
export const sightReading = (reads: SightReads): SightPiece[] => LISTS[reads];
export const sightLevels = (reads: SightReads): Record<number, string> => Object.fromEntries(Object.entries(LEVEL_WORDS).map(([k, v]) => [k, noteWords(v, reads)]));
export const SIGHT_LEVELS = sightLevels('bb');

/** The piece this chart text is (in either wording), if it is one of them. */
export const sightPieceOf = (chartText: string): SightPiece | undefined => LISTS.bb.find((x) => x.text === chartText) ?? LISTS.c.find((x) => x.text === chartText);
