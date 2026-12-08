import { Chart } from './chart';
import { parseChord, ParsedChord } from './chords';
import { Key, mod12, pcOf, pretty, tonicFor } from './keys';
import { familyOf } from './voicings';

/**
 * Spot the common cadences in a chart (ii–V–I and friends) and say what key
 * each one is in — the thing a jazz player is really tracking through a tune.
 */

export interface Cadence {
  id: number;
  /** e.g. "ii–V–I in F major". */
  label: string;
  /** Roman numerals of the chords in the cadence, in order. */
  steps: string[];
}

export interface SpanAnalysis {
  /** Roman numeral of this chord: within its cadence if it is in one, else in the tune's key. */
  roman: string;
  cadence?: Cadence;
  /** Which step of the cadence this chord is (index into cadence.steps). */
  step?: number;
}

const NUMERALS = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII'];

/** Roman numeral of a chord in a key, lower-case for minor-type chords. */
export function romanIn(chord: ParsedChord, key: Key): string {
  const fam = familyOf(chord);
  let n = NUMERALS[mod12(chord.rootPc - pcOf(key.tonic))];
  if (fam === 'minor' || fam === 'halfdim' || fam === 'dim') n = n.toLowerCase();
  if (fam === 'dominant') n += '7';
  if (fam === 'halfdim') n += 'ø';
  if (fam === 'dim') n += '°';
  return n;
}

interface Event {
  chord: ParsedChord;
  members: [number, number][]; // [bar, span]
  tag?: { cadence: Cadence; step: number };
}

export function analyseCadences(chart: Chart): (SpanAnalysis | null)[][] {
  // Merge consecutive spans holding the same chord into one event.
  const events: Event[] = [];
  chart.bars.forEach((bar, b) =>
    bar.spans.forEach((s, i) => {
      const chord = s.symbol ? parseChord(s.symbol) : null;
      if (!chord) return;
      const last = events[events.length - 1];
      if (last && last.chord.symbol === chord.symbol) last.members.push([b, i]);
      else events.push({ chord, members: [[b, i]] });
    }),
  );
  const n = events.length;
  const at = (i: number) => events[((i % n) + n) % n];
  const up4 = (a: ParsedChord, b: ParsedChord) => mod12(b.rootPc - a.rootPc) === 5;
  let nextId = 1;
  const tag = (idx: number[], label: string, steps: string[]) => {
    if (idx.some((i) => at(i).tag)) return;
    const cadence: Cadence = { id: nextId++, label, steps };
    idx.forEach((i, k) => (at(i).tag = { cadence, step: k }));
  };
  const keyName = (c: ParsedChord, minor: boolean) => `${pretty(tonicFor(c.rootPc, minor ? 'minor' : 'major'))} ${minor ? 'minor' : 'major'}`;
  const isTwo = (c: ParsedChord) => familyOf(c) === 'minor' || familyOf(c) === 'halfdim';
  const isFive = (c: ParsedChord) => familyOf(c) === 'dominant';
  const isHome = (c: ParsedChord) => familyOf(c) === 'major' || familyOf(c) === 'minor';

  if (n >= 3) {
    // ii–V–I (major or minor), wrapping round the form.
    for (let i = 0; i < n; i++) {
      const [a, b, c] = [at(i).chord, at(i + 1).chord, at(i + 2).chord];
      if (isTwo(a) && isFive(b) && up4(a, b) && isHome(c) && up4(b, c)) {
        const minor = familyOf(c) === 'minor';
        tag([i, i + 1, i + 2], `ii–V–${minor ? 'i' : 'I'} in ${keyName(c, minor)}`, [familyOf(a) === 'halfdim' ? 'iiø' : 'ii', 'V7', minor ? 'i' : 'I']);
      }
    }
  }
  if (n >= 2) {
    for (let i = 0; i < n; i++) {
      const [a, b] = [at(i).chord, at(i + 1).chord];
      const goal = mod12(b.rootPc + 5);
      // ii–V that doesn't land (or lands somewhere else).
      if (isTwo(a) && isFive(b) && up4(a, b)) tag([i, i + 1], `ii–V heading for ${pretty(tonicFor(goal, 'major'))}`, [familyOf(a) === 'halfdim' ? 'iiø' : 'ii', 'V7']);
    }
    for (let i = 0; i < n; i++) {
      const [a, b] = [at(i).chord, at(i + 1).chord];
      if (!isFive(a) || !isHome(b)) continue;
      const minor = familyOf(b) === 'minor';
      const home = minor ? 'i' : 'I';
      if (up4(a, b)) tag([i, i + 1], `V–${home} in ${keyName(b, minor)}`, ['V7', home]);
      else if (mod12(a.rootPc - b.rootPc) === 1) tag([i, i + 1], `Tritone sub into ${keyName(b, minor)}`, ['♭II7', home]);
      else if (mod12(b.rootPc - a.rootPc) === 2 && !minor) tag([i, i + 1], `Backdoor into ${keyName(b, false)}`, ['♭VII7', 'I']);
    }
  }

  const out: (SpanAnalysis | null)[][] = chart.bars.map((bar) => bar.spans.map(() => null));
  for (const e of events) {
    for (const [b, i] of e.members) {
      out[b][i] = e.tag ? { roman: e.tag.cadence.steps[e.tag.step], cadence: e.tag.cadence, step: e.tag.step } : { roman: romanIn(e.chord, chart.bars[b].key) };
    }
  }
  return out;
}
