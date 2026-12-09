import { Bar, Chart, ChordSpan } from './chart';
import { parseChord } from './chords';
import { Key, mod12, pcOf, spellPcInKey } from './keys';

/**
 * Make a plain tune's changes sound like a jazz tune, so there is more to
 * improvise over. Works on the chart being played (concert pitch) and never
 * changes its length: bars keep their place, chords inside them change.
 *
 *  1 "Jazz chords": the same chords, richer (6ths, 7ths, 9ths). Nothing a melody note will fight.
 *  2 "Jazz changes": also moves. Bars that sit on the home chord become
 *     I–vi–ii–V turnarounds, a bar of V gets its ii in front, and the home
 *     chord leans into the chord that follows it.
 */
export type JazzLevel = 0 | 1 | 2;

export const JAZZ_LEVELS: { level: JazzLevel; label: string; hint: string }[] = [
  { level: 0, label: 'As written', hint: 'The band plays the chords on the page.' },
  { level: 1, label: 'Jazz chords', hint: 'The same chords, made richer: 6ths, 7ths and 9ths.' },
  { level: 2, label: 'Jazz changes', hint: 'Richer chords, plus turnarounds and ii–V moves where the tune sits still. More to play over.' },
];

type Sym = { rel: number; suffix: string; pc: number } | null;

const read = (symbol: string | null, key: Key): Sym => {
  const c = symbol ? parseChord(symbol) : null;
  return c && !c.bass ? { rel: mod12(c.rootPc - pcOf(key.tonic)), suffix: c.suffix, pc: c.rootPc } : null;
};
const PLAIN_MAJOR = ['', '6', 'maj7', '69'];
const PLAIN_DOMINANT = ['7', '9', '13'];

/** The same chord with a jazz player's usual extra notes. */
function colour(symbol: string | null, key: Key): string | null {
  const c = read(symbol, key);
  if (!c || !symbol) return symbol;
  const root = symbol.slice(0, symbol.length - c.suffix.length);
  const major = key.mode === 'major';
  if (c.suffix === '') {
    if (c.rel === 7) return `${root}${major ? '9' : '7'}`; // V
    if (major && [2, 4, 9].includes(c.rel)) return `${root}7`; // II, III, VI as major chords are on their way somewhere
    if (!major && c.rel === 8) return `${root}maj7`; // VI in minor
    return `${root}6`;
  }
  if (c.suffix === 'm') return `${root}${!major && c.rel === 0 ? 'm6' : 'm7'}`;
  if (c.suffix === '7' && major) return `${root}9`;
  return symbol;
}

const whole = (bar: Bar) => (bar.spans.length === 1 && bar.spans[0].symbol ? bar.spans[0] : null);
const isHome = (bar: Bar) => {
  const c = whole(bar) ? read(bar.spans[0].symbol, bar.key) : null;
  return !!c && bar.key.mode === 'major' && c.rel === 0 && PLAIN_MAJOR.includes(c.suffix);
};
const isDominantBar = (bar: Bar) => {
  const c = whole(bar) ? read(bar.spans[0].symbol, bar.key) : null;
  return !!c && (PLAIN_DOMINANT.includes(c.suffix) || (c.suffix === '' && c.rel === 7));
};

export function jazzUp(chart: Chart, level: JazzLevel): Chart {
  if (level === 0) return chart;
  const n = chart.bars.length;
  const bpb = chart.beatsPerBar;
  const out: ChordSpan[][] = chart.bars.map((b) => b.spans.map((s) => ({ ...s })));
  const name = (bar: Bar, rel: number, suffix: string) => `${spellPcInKey(pcOf(bar.key.tonic) + rel, bar.key)}${suffix}`;
  const split = (symbols: string[]): ChordSpan[] => {
    if (symbols.length === 4 && bpb === 4) return symbols.map((symbol, i) => ({ symbol, start: i, beats: 1 }));
    const first = Math.ceil(bpb / 2);
    const two = symbols.length === 4 ? [symbols[0], symbols[3]] : symbols;
    return [
      { symbol: two[0], start: 0, beats: first },
      { symbol: two[1], start: first, beats: bpb - first },
    ];
  };

  if (level === 2) {
    const touched = new Set<number>();
    // ── bars sitting on the home chord ──────────────────────────────────
    for (let i = 0; i < n; i++) {
      if (!isHome(chart.bars[i])) continue;
      let j = i;
      while (j < n && isHome(chart.bars[j])) j++;
      const after = chart.bars[j % n];
      const first = read(after.spans[0].symbol, after.key);
      const afterHome = after.key.mode === 'major' && !!first && first.rel === 0 && PLAIN_MAJOR.includes(first.suffix);
      let k = i;
      let pair = 0;
      // two bars at a time: I vi | ii V, then iii vi | ii V, as long as they land back on the home chord
      while (k + 1 < j && (k + 2 < j || afterHome)) {
        const b = chart.bars[k];
        out[k] = split(pair % 2 === 0 ? [name(b, 0, '6'), name(b, 9, 'm7')] : [name(b, 4, 'm7'), name(b, 9, 'm7')]);
        out[k + 1] = split([name(b, 2, 'm7'), name(b, 7, '7')]);
        touched.add(k).add(k + 1);
        k += 2;
        pair++;
      }
      // the last bar of the run leans into whatever comes next
      if (k < j) {
        const last = j - 1;
        const b = chart.bars[last];
        const to = read(after.spans[0].symbol, after.key);
        // the last bar of the tune gets a whole turnaround to bring it back to the top; elsewhere a touch of V is enough
        if (afterHome) out[last] = split(j === n ? [name(b, 0, '6'), name(b, 9, 'm7'), name(b, 2, 'm7'), name(b, 7, '7')] : [name(b, 0, '6'), name(b, 7, '7')]);
        else if (to?.rel === 5) out[last] = split([name(b, 0, '6'), name(b, 0, '7')]); // I7 → IV
        else if (to?.rel === 2) out[last] = split([name(b, 0, '6'), name(b, 9, '7')]); // VI7 → ii
        else if (to?.rel === 9) out[last] = split([name(b, 0, '6'), name(b, 4, '7')]); // III7 → vi
        else if (to?.rel === 7) out[last] = split([name(b, 0, '6'), name(b, 9, 'm7')]); // vi, on the way to ii–V
        if (out[last].length > 1) touched.add(last);
      }
      i = j - 1;
    }
    // ── ii in front of V ────────────────────────────────────────────────
    for (let i = 0; i < n; i++) {
      const bar = chart.bars[i];
      if (touched.has(i) || !isDominantBar(bar)) continue;
      const v = read(bar.spans[0].symbol, bar.key)!;
      const next = chart.bars[(i + 1) % n];
      const to = read(next.spans[0].symbol, next.key);
      const prev = out[(i - 1 + n) % n];
      const before = read(prev[prev.length - 1].symbol, bar.key);
      const minorHome = bar.key.mode === 'minor' && v.rel === 7;
      const ii = `${spellPcInKey(v.pc + 7, bar.key)}${minorHome || to?.suffix.startsWith('m') ? 'm7b5' : 'm7'}`;
      if (before && before.pc === mod12(v.pc + 7)) continue; // the ii is already there
      const sameNext = i + 1 < n && !touched.has(i + 1) && isDominantBar(next) && to?.pc === v.pc;
      const samePrev = i > 0 && isDominantBar(chart.bars[i - 1]) && read(chart.bars[i - 1].spans[0].symbol, bar.key)?.pc === v.pc;
      if (samePrev) continue; // second bar of a two-bar V: the first became the ii
      out[i] = sameNext ? [{ symbol: ii, start: 0, beats: bpb }] : split([ii, bar.spans[0].symbol!]);
    }
  }

  return { ...chart, bars: chart.bars.map((b, i) => ({ ...b, spans: out[i].map((s) => ({ ...s, symbol: colour(s.symbol, b.key) })) })) };
}
