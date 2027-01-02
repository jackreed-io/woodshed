/**
 * Fingerings for every single-line instrument but the clarinet (which has
 * clarinetFingerings.ts), in the pitch each player reads (written pitch). The
 * usual fingering first, and a second one only where players really use both.
 * Checked note by note against published charts in tests/fingering-charts.test.ts.
 */

/** B♭ trumpet valves for a written note: [] = open, e.g. [1, 3]. Written F♯3 (54) to C6 (84). */
const TRUMPET: Record<number, number[]> = {
  54: [1, 2, 3], 55: [1, 3], 56: [2, 3], 57: [1, 2], 58: [1], 59: [2], 60: [],
  61: [1, 2, 3], 62: [1, 3], 63: [2, 3], 64: [1, 2], 65: [1], 66: [2], 67: [],
  68: [2, 3], 69: [1, 2], 70: [1], 71: [2], 72: [],
  73: [1, 2], 74: [1], 75: [2], 76: [],
  77: [1], 78: [2], 79: [], 80: [2, 3], 81: [1, 2], 82: [1], 83: [2], 84: [],
};

export function trumpetValves(written: number): number[] | null {
  return TRUMPET[written] ?? null;
}

export interface SaxFingering {
  /** Left hand 1 2 3 and right hand 1 2 3, true when pressed. */
  holes: [boolean, boolean, boolean, boolean, boolean, boolean];
  octave: boolean;
  /** Extra keys in words ("LH pinky G♯", "bis"). */
  extra: string[];
}

const sx = (fingers: string, extra: string[] = [], octave = false): SaxFingering => ({
  holes: [1, 2, 3, 4, 5, 6].map((d) => fingers.includes(String(d))) as SaxFingering['holes'],
  octave,
  extra,
});

/** One octave of sax fingerings from written D4 (62) to C♯5 (73); the next octave is the same with the octave key. */
const SAX_MIDDLE: SaxFingering[] = [
  sx('123456'), // D
  sx('123456', ['RH pinky E♭']), // E♭
  sx('12345'), // E
  sx('1234'), // F
  sx('1235'), // F♯ (forked: right hand middle finger)
  sx('123'), // G
  sx('123', ['LH pinky G♯']), // G♯
  sx('12'), // A
  sx('12', ['side B♭']), // B♭ (the other way is SAX_BIS)
  sx('1'), // B
  sx('2'), // C
  sx(''), // C♯ (all open)
];

/** The other everyday B♭: first finger over two keys at once. Easier when there is no B♮ nearby. */
const SAX_BIS = sx('1', ['bis key']);

/** The second way to finger a sax note, where there is a common one. */
export function saxOther(written: number): SaxFingering | null {
  return written === 70 ? SAX_BIS : written === 82 ? { ...SAX_BIS, octave: true } : null;
}

/** Saxophone (alto, tenor, soprano, bari all finger alike) for a written note, B♭3 (58) to F6 (89). */
export function saxFingering(written: number): SaxFingering | null {
  if (written === 58) return sx('123456', ['LH pinky B♭', 'RH pinky C']);
  if (written === 59) return sx('123456', ['LH pinky B', 'RH pinky C']);
  if (written === 60) return sx('123456', ['RH pinky C']);
  if (written === 61) return sx('123456', ['LH pinky C♯', 'RH pinky C']);
  if (written >= 62 && written <= 73) return SAX_MIDDLE[written - 62];
  if (written >= 74 && written <= 85) return { ...SAX_MIDDLE[written - 74], octave: true };
  if (written === 86) return sx('', ['palm D'], true);
  if (written === 87) return sx('', ['palm D', 'palm E♭'], true);
  if (written === 88) return sx('', ['palm D', 'palm E♭', 'side E'], true);
  if (written === 89) return sx('', ['palm D', 'palm E♭', 'palm F', 'side E'], true);
  return null;
}

export type ViolinString = 'G' | 'D' | 'A' | 'E';
export interface ViolinSpot {
  string: ViolinString;
  /** 0 = open string, 1–4 = finger. */
  finger: number;
  /** Low or high placement of the finger (low 2 = a half step above 1, etc.). */
  place?: 'low' | 'high';
}

const VIOLIN_OPEN: [ViolinString, number][] = [
  ['E', 76],
  ['A', 69],
  ['D', 62],
  ['G', 55],
];
// half steps above the open string → finger in first position
const VIOLIN_FINGER: { finger: number; place?: 'low' | 'high' }[] = [
  { finger: 0 },
  { finger: 1, place: 'low' },
  { finger: 1 },
  { finger: 2, place: 'low' },
  { finger: 2, place: 'high' },
  { finger: 3 },
  { finger: 3, place: 'high' },
  { finger: 4 },
];

/** Violin in first position (G3 55 to B5 83): the highest string the note can be played on, and the finger. */
export function violinSpot(midi: number): ViolinSpot | null {
  if (midi < 55 || midi > 83) return null;
  const [string, open] = VIOLIN_OPEN.find(([, o]) => midi >= o)!;
  return { string, ...VIOLIN_FINGER[midi - open] };
}

/** The same spot as a flat: A♭ on the D string, E♭ on the A string, B♭ on the E string are a low 4th finger, where G♯, D♯ and A♯ are a high 3rd. */
export function violinLowFourth(midi: number): ViolinSpot | null {
  const s = violinSpot(midi);
  return s?.finger === 3 && s.place === 'high' ? { string: s.string, finger: 4, place: 'low' } : null;
}

export interface FluteFingering {
  /** Left thumb on the B key (the usual thumb key); 'bb' = the B♭ thumb lever instead. */
  thumb: 'b' | 'bb' | null;
  /** Left hand 1 2 3 and right hand 1 2 3, true when pressed. */
  holes: [boolean, boolean, boolean, boolean, boolean, boolean];
  /** Left little finger on the G♯ key. */
  gs: boolean;
  /** Right little finger on the E♭ (D♯) key: down for nearly every note. */
  eb: boolean;
  /** Foot joint key for the right little finger instead ("low C", "C♯ roller"). */
  foot?: string;
}

const fl = (code: string, opts: Partial<FluteFingering> = {}): FluteFingering => {
  // code: "<thumb> <left>|<right>", thumb T (B key), B (B♭ lever) or -, digits/dashes as in clarinetFingerings
  const [t, holes] = code.split(' ');
  const [l, r] = holes.split('|');
  return {
    thumb: t === 'T' ? 'b' : t === 'B' ? 'bb' : null,
    holes: [...l, ...r].map((c) => c !== '-') as FluteFingering['holes'],
    gs: false,
    eb: true,
    ...opts,
  };
};

/** Standard flute fingerings (Boehm, open-hole or plateau alike), C4 (60) to G6 (91). Flute reads at concert pitch. */
const FLUTE: Record<number, FluteFingering> = {
  60: fl('T 123|123', { eb: false, foot: 'low C' }),
  61: fl('T 123|123', { eb: false, foot: 'C♯ key' }),
  62: fl('T 123|123', { eb: false }),
  63: fl('T 123|123'),
  64: fl('T 123|12-'),
  65: fl('T 123|1--'),
  66: fl('T 123|--3'),
  67: fl('T 123|---'),
  68: fl('T 123|---', { gs: true }),
  69: fl('T 12-|---'),
  70: fl('T 1--|1--'), // the other way is FLUTE_THUMB
  71: fl('T 1--|---'),
  72: fl('- 1--|---'),
  73: fl('- ---|---'),
  // second octave: D and E♭ lift the left index finger; E to C♯ are fingered as the first octave
  74: fl('T -23|123', { eb: false }),
  75: fl('T -23|123'),
  // third octave
  86: fl('T -23|---'),
  87: fl('T 123|123', { gs: true }),
  88: fl('T 12-|12-'),
  89: fl('T 1-3|1--'),
  90: fl('T 1-3|--3'),
  91: fl('- 123|---'),
};
for (let m = 76; m <= 85; m++) FLUTE[m] = FLUTE[m - 12];

/** The other everyday B♭: the thumb lever. Stays down in flat keys, but not for passages with a B♮. */
export const fluteOther = (midi: number): FluteFingering | null => (midi === 70 || midi === 82 ? fl('B 1--|---') : null);

export function fluteFingering(midi: number): FluteFingering | null {
  return FLUTE[midi] ?? null;
}
