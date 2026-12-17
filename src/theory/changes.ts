import { Note } from 'tonal';

/**
 * The changes lab: a short progression that goes round and round, and the
 * classic ways to reharmonise it, one change at a time, so each substitution
 * can be heard against the plain version. Written as intervals above the key's
 * tonic, so the right spelling comes out in any key (D♭7, not C♯7, for the
 * tritone sub of G7 in C).
 */

/** One chord: interval of its root above the tonic (as tonal names it), its quality, and how many bars. */
type Ch = [interval: string, quality: string, bars?: number];

export interface Variation {
  id: string;
  label: string;
  /** What changed, in a sentence, with the chord names worked out for the key. */
  what: (n: (interval: string) => string) => string;
  chords: Ch[];
}

export interface Progression {
  id: string;
  label: string;
  /** Roman numerals, for the menu. */
  numerals: string;
  variations: Variation[];
}

export const PROGRESSIONS: Progression[] = [
  {
    id: 'turnaround',
    label: 'I–vi–ii–V',
    numerals: 'I vi ii V',
    variations: [
      { id: 'plain', label: 'As written', what: (n) => `The plain turnaround: ${n('1P')}maj7 ${n('6M')}m7 ${n('2M')}m7 ${n('5P')}7. Learn this first; every version below changes one thing.`, chords: [['1P', 'maj7'], ['6M', 'm7'], ['2M', 'm7'], ['5P', '7']] },
      { id: 'six7', label: 'VI7', what: (n) => `${n('6M')}m7 becomes ${n('6M')}7: a dominant that points at ${n('2M')}m7, as if ${n('2M')} were home for a moment.`, chords: [['1P', 'maj7'], ['6M', '7'], ['2M', 'm7'], ['5P', '7']] },
      { id: 'tritone', label: 'Tritone sub', what: (n) => `${n('5P')}7 becomes ${n('2m')}7. Same 3rd and 7th, swapped round; the bass slides down a half step into ${n('1P')}.`, chords: [['1P', 'maj7'], ['6M', '7'], ['2M', 'm7'], ['2m', '7']] },
      { id: 'dim', label: 'Passing °7', what: (n) => `${n('6M')}m7 becomes ${n('1A')}°7, so the bass climbs ${n('1P')}, ${n('1A')}, ${n('2M')}. A diminished chord is a dominant in disguise.`, chords: [['1P', 'maj7'], ['1A', 'dim7'], ['2M', 'm7'], ['5P', '7']] },
      { id: 'iii', label: 'iii for I', what: (n) => `Start on ${n('3M')}m7 instead of ${n('1P')}maj7 (they share three notes). The roots now fall in 5ths all the way: ${n('3M')} ${n('6M')} ${n('2M')} ${n('5P')}.`, chords: [['3M', 'm7'], ['6M', '7'], ['2M', 'm7'], ['5P', '7']] },
      { id: 'dominants', label: 'All dominants', what: (n) => `${n('6M')}7 ${n('2M')}7 ${n('5P')}7: every chord pulls to the next. The ragtime and rhythm-changes sound.`, chords: [['1P', 'maj7'], ['6M', '7'], ['2M', '7'], ['5P', '7']] },
      { id: 'chromatic', label: 'Tritone both', what: (n) => `${n('6M')}7 → ${n('3m')}7 and ${n('5P')}7 → ${n('2m')}7: the bass walks ${n('1P')} ${n('3m')} ${n('2M')} ${n('2m')} and slides home.`, chords: [['1P', 'maj7'], ['3m', '7'], ['2M', 'm7'], ['2m', '7']] },
      { id: 'backdoor', label: 'Backdoor', what: (n) => `ii–V becomes ${n('4P')}m7 ${n('7m')}7, borrowed from the minor key: home by the back door, warm and a bit churchy.`, chords: [['1P', 'maj7'], ['6M', 'm7'], ['4P', 'm7'], ['7m', '7']] },
    ],
  },
  {
    id: 'twoFiveOne',
    label: 'ii–V–I',
    numerals: 'ii V I',
    variations: [
      { id: 'plain', label: 'As written', what: (n) => `${n('2M')}m7 ${n('5P')}7 ${n('1P')}maj7: the most common move in jazz. Hear the 7th of each chord fall a half step into the 3rd of the next.`, chords: [['2M', 'm7'], ['5P', '7'], ['1P', 'maj7', 2]] },
      { id: 'tritone', label: 'Tritone sub', what: (n) => `${n('5P')}7 becomes ${n('2m')}7: the bass goes ${n('2M')}, ${n('2m')}, ${n('1P')}, a chromatic slide.`, chords: [['2M', 'm7'], ['2m', '7'], ['1P', 'maj7', 2]] },
      { id: 'flat9', label: '♭9 on the V', what: (n) => `${n('5P')}7♭9: the ♭9 pulls hard onto the 5th of ${n('1P')}. The darker, tenser dominant.`, chords: [['2M', 'm7'], ['5P', '7b9'], ['1P', 'maj7', 2]] },
      { id: 'minorTwo', label: 'Minor ii–V', what: (n) => `${n('2M')}ø7 ${n('5P')}7♭9: the ii–V from the minor key, resolving to major anyway. Bittersweet.`, chords: [['2M', 'm7b5'], ['5P', '7b9'], ['1P', 'maj7', 2]] },
      { id: 'tritoneTwo', label: 'Tritone ii–V', what: (n) => `The whole ii–V moved a tritone: ${n('6m')}m7 ${n('2m')}7, then home to ${n('1P')}. Outside, then right back in.`, chords: [['6m', 'm7'], ['2m', '7'], ['1P', 'maj7', 2]] },
      { id: 'backdoor', label: 'Backdoor', what: (n) => `${n('4P')}m7 ${n('7m')}7 instead of ${n('2M')}m7 ${n('5P')}7: the same destination, a softer road.`, chords: [['4P', 'm7'], ['7m', '7'], ['1P', 'maj7', 2]] },
    ],
  },
  {
    id: 'threeSix',
    label: 'iii–vi–ii–V–I',
    numerals: 'iii vi ii V I',
    variations: [
      { id: 'plain', label: 'As written', what: (n) => `${n('3M')}m7 ${n('6M')}m7 ${n('2M')}m7 ${n('5P')}7 ${n('1P')}maj7: roots falling in 5ths, the backbone of hundreds of standards.`, chords: [['3M', 'm7'], ['6M', 'm7'], ['2M', 'm7'], ['5P', '7'], ['1P', 'maj7', 2]] },
      { id: 'secondary', label: 'Secondary dominants', what: (n) => `${n('6M')}7 and ${n('2M')}7: each chord becomes the V of the next. Hear the chain of pulls.`, chords: [['3M', 'm7'], ['6M', '7'], ['2M', '7'], ['5P', '7'], ['1P', 'maj7', 2]] },
      { id: 'tritones', label: 'Tritone subs', what: (n) => `Each dominant swapped for its tritone sub: ${n('3m')}7 ${n('6m')}7 ${n('2m')}7. The bass slides down by half steps.`, chords: [['3M', 'm7'], ['3m', '7'], ['2M', 'm7'], ['2m', '7'], ['1P', 'maj7', 2]] },
      { id: 'dim', label: 'Passing °7', what: (n) => `${n('6M')}m7 becomes ${n('3m')}°7: ${n('3M')}, ${n('3m')}, ${n('2M')} in the bass, a chromatic walk down.`, chords: [['3M', 'm7'], ['3m', 'dim7'], ['2M', 'm7'], ['5P', '7'], ['1P', 'maj7', 2]] },
    ],
  },
];

/** A root name for an interval above the tonic, spelled simply (no double sharps or flats). */
export function rootName(tonic: string, interval: string): string {
  const raw = Note.transpose(tonic, interval);
  const simple = /##|bb/.test(raw) ? Note.simplify(raw) : raw;
  return simple;
}

/** The changes-lab chart: the progression in a key, as ordinary chord-chart text. */
export function changesChart(progressionId: string, variationId: string, tonic = 'C', tempo = 96): string {
  const p = PROGRESSIONS.find((x) => x.id === progressionId) ?? PROGRESSIONS[0];
  const v = p.variations.find((x) => x.id === variationId) ?? p.variations[0];
  const bars = v.chords.flatMap(([iv, q, n = 1]) => Array.from({ length: n }, (_, k) => (k === 0 ? `${rootName(tonic, iv)}${q}` : '%')));
  const rows: string[] = [];
  for (let i = 0; i < bars.length; i += 4) rows.push(`| ${bars.slice(i, i + 4).join(' | ')} |`);
  return [`title: Changes lab · ${p.label} · ${v.label}`, `key: ${tonic}`, `tempo: ${tempo}`, 'style: swing', ...rows].join('\n');
}

/** Which progression and version a chart text is, if it came from the lab. */
export function changesOf(chartText: string): { progression: Progression; variation: Variation } | undefined {
  const m = chartText.match(/^title: Changes lab · (.+) · (.+)$/m);
  if (!m) return undefined;
  const progression = PROGRESSIONS.find((p) => p.label === m[1]);
  const variation = progression?.variations.find((v) => v.label === m[2]);
  return progression && variation ? { progression, variation } : undefined;
}

/** The sentence about a version, with the chord names for a key. */
export const explain = (v: Variation, tonic: string) => v.what((iv) => rootName(tonic, iv));

export interface Rotation {
  /** Versions in the rotation (ids); empty or missing = all of them. */
  ids?: string[];
  /** Pick at random (never the same one twice running) instead of in turn. */
  shuffle?: boolean;
  /** Play the plain version between substitutions, to hear each against the original. */
  plainBetween?: boolean;
}

/**
 * The version to play next time round. `last` is the last substitution played
 * (so after a plain bar in between, the rotation carries on from it).
 */
export function nextInRotation(p: Progression, current: string, last: string | undefined, r: Rotation, rand: () => number = Math.random): string {
  const chosen = r.ids?.length ? p.variations.filter((v) => r.ids!.includes(v.id)).map((v) => v.id) : p.variations.map((v) => v.id);
  const pool = r.plainBetween ? chosen.filter((id) => id !== 'plain') : chosen;
  if (!pool.length) return 'plain';
  if (r.plainBetween && current !== 'plain') return 'plain';
  const from = current === 'plain' && r.plainBetween ? (last ?? '') : current;
  if (r.shuffle) {
    const others = pool.filter((id) => id !== from);
    const pickFrom = others.length ? others : pool;
    return pickFrom[Math.floor(rand() * pickFrom.length) % pickFrom.length];
  }
  const i = pool.indexOf(from);
  return pool[(i + 1) % pool.length];
}
