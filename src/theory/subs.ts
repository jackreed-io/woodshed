import { Note } from 'tonal';
import { Bar, Chart } from './chart';
import { parseChord, ParsedChord } from './chords';
import { Key, mod12, pcOf, pretty, spellPcInKey } from './keys';
import { familyOf } from './voicings';

/**
 * Chord substitutions ("reharmonisation"). Each one rewrites the chart's chords
 * and explains every change, so you can hear and see what it does. They work on
 * the parsed chart, never on the text, so turning one off restores the original.
 */

export type SubId = 'secondary' | 'iiV' | 'tritone' | 'backdoor' | 'passingDim' | 'minorIV';

export const SUBS: { id: SubId; label: string; idea: string }[] = [
  { id: 'secondary', label: 'Secondary dominants', idea: 'Before a chord, play its own V7 — a dominant that points at it, as if it were briefly the home key.' },
  { id: 'iiV', label: 'ii before every V', idea: 'Put the ii chord in front of a dominant: G7 becomes Dm7 G7. Turns plain changes into jazz changes.' },
  { id: 'tritone', label: 'Tritone substitution', idea: 'Swap a dominant for the dominant a tritone away (G7 → D♭7). They share the same 3rd and 7th, and the bass slides down by a half step.' },
  { id: 'backdoor', label: 'Backdoor dominant', idea: 'Reach the I chord from ♭VII7 instead of V7 (B♭7 → C instead of G7 → C). A warmer, gospel-ish way home.' },
  { id: 'passingDim', label: 'Passing diminished', idea: 'When the bass climbs a whole step (C → Dm), fill the gap with a diminished 7th on the note in between (C♯°7).' },
  { id: 'minorIV', label: 'Minor iv (borrowed)', idea: 'Darken the IV chord by borrowing its minor version from the parallel minor key: F → Fm6. Instant nostalgia.' },
];

export interface Change {
  bar: number;
  from: string;
  to: string;
  why: string;
  sub: SubId;
}

interface Flat {
  bar: number;
  start: number;
  beats: number;
  symbol: string | null;
  sub?: string;
}

const flatten = (chart: Chart): Flat[] => chart.bars.flatMap((b, i) => b.spans.map((s) => ({ bar: i, start: s.start, beats: s.beats, symbol: s.symbol, sub: s.sub })));

function rebuild(chart: Chart, flats: Flat[]): Chart {
  const bars: Bar[] = chart.bars.map((b) => ({ ...b, spans: [] }));
  for (const f of flats) bars[f.bar].spans.push({ symbol: f.symbol, start: f.start, beats: f.beats, ...(f.sub ? { sub: f.sub } : {}) });
  return { ...chart, bars };
}

const chordOf = (s: string | null): ParsedChord | null => (s ? parseChord(s) : null);
const isDominant = (c: ParsedChord) => familyOf(c) === 'dominant';
const isMajor = (c: ParsedChord) => familyOf(c) === 'major';
/** True when `b` sits a perfect fifth below `a` (the strongest resolution). */
const fallsAFifth = (a: ParsedChord, b: ParsedChord) => mod12(a.rootPc - b.rootPc) === 7;

function nextChordIndex(flats: Flat[], i: number): number {
  for (let k = 1; k <= flats.length; k++) {
    const j = (i + k) % flats.length;
    if (flats[j].symbol) return j;
  }
  return i;
}

/** Split a span in two (the second half takes `symbol`), keeping whole beats where possible. */
function splitInto(flats: Flat[], i: number, symbol: string, firstSymbol?: string) {
  const f = flats[i];
  const first = f.beats >= 2 ? Math.ceil(f.beats / 2) : f.beats / 2;
  flats.splice(i, 1, { ...f, symbol: firstSymbol ?? f.symbol, beats: first }, { bar: f.bar, start: f.start + first, beats: f.beats - first, symbol, sub: f.symbol ?? undefined });
}

const sharpName = (pc: number, key: Key) => {
  const flat = spellPcInKey(pc, key);
  return Note.get(flat).alt < 0 ? Note.enharmonic(flat) : flat;
};

function applyOne(chart: Chart, id: SubId, changes: Change[]): Chart {
  const flats = flatten(chart);
  const keyAt = (i: number) => chart.bars[flats[i].bar].key;

  for (let i = 0; i < flats.length; i++) {
    const f = flats[i];
    const c = chordOf(f.symbol);
    if (!c) continue;
    const j = nextChordIndex(flats, i);
    const n = chordOf(flats[j].symbol);
    if (!n || j === i) continue;
    const key = keyAt(i);

    if (id === 'secondary') {
      // Only where there's room (2+ beats), the next chord is a new root, and this chord isn't already its dominant.
      if (f.beats < 2 || n.rootPc === c.rootPc || familyOf(n) === 'dim') continue;
      if (isDominant(c) && fallsAFifth(c, n)) continue;
      const v = `${spellPcInKey(n.rootPc + 7, key)}7`;
      if (pcOf(v.replace('7', '')) === c.rootPc && isDominant(c)) continue;
      const from = f.symbol!;
      splitInto(flats, i, v);
      changes.push({ bar: f.bar, from, to: `${from} ${v}`, why: `${pretty(v)} is the V7 of ${pretty(n.symbol)} — it leans into it.`, sub: id });
      i++;
    } else if (id === 'iiV') {
      if (!isDominant(c) || f.beats < 2 || !fallsAFifth(c, n)) continue;
      const prev = i > 0 ? chordOf(flats[i - 1].symbol) : null;
      if (prev && mod12(prev.rootPc - c.rootPc) === 7 && familyOf(prev) !== 'dominant') continue; // already has its ii
      const ii = `${spellPcInKey(c.rootPc + 7, key)}${familyOf(n) === 'minor' || familyOf(n) === 'halfdim' ? 'm7b5' : 'm7'}`;
      const from = f.symbol!;
      splitInto(flats, i, from, ii);
      flats[i].sub = from;
      changes.push({ bar: f.bar, from, to: `${ii} ${from}`, why: `${pretty(ii)} is the ii of ${pretty(from)}: ii–V is the most common move in jazz.`, sub: id });
      i++;
    } else if (id === 'tritone') {
      if (!isDominant(c) || !fallsAFifth(c, n)) continue;
      const to = `${spellPcInKey(c.rootPc + 6, key)}7`;
      const from = f.symbol!;
      f.symbol = to;
      f.sub = from;
      changes.push({ bar: f.bar, from, to, why: `${pretty(to)} shares ${pretty(from)}'s 3rd and 7th, and its root slides down a half step into ${pretty(n.symbol)}.`, sub: id });
    } else if (id === 'backdoor') {
      if (!isDominant(c) || !fallsAFifth(c, n) || !isMajor(n)) continue;
      const to = `${spellPcInKey(n.rootPc - 2, key)}7`;
      const from = f.symbol!;
      f.symbol = to;
      f.sub = from;
      changes.push({ bar: f.bar, from, to, why: `${pretty(to)} is the backdoor dominant: it comes home to ${pretty(n.symbol)} from a whole step below.`, sub: id });
    } else if (id === 'passingDim') {
      if (f.beats < 2 || mod12(n.rootPc - c.rootPc) !== 2) continue;
      const dim = `${sharpName(c.rootPc + 1, key)}dim7`;
      const from = f.symbol!;
      splitInto(flats, i, dim);
      changes.push({ bar: f.bar, from, to: `${from} ${dim}`, why: `${pretty(dim)} fills the gap so the bass climbs by half steps into ${pretty(n.symbol)}.`, sub: id });
      i++;
    } else if (id === 'minorIV') {
      if (key.mode !== 'major' || !isMajor(c) || mod12(c.rootPc - pcOf(key.tonic)) !== 5 || f.beats < 2) continue;
      const iv = `${c.root}m6`;
      const from = f.symbol!;
      splitInto(flats, i, iv);
      changes.push({ bar: f.bar, from, to: `${from} ${iv}`, why: `${pretty(iv)} is borrowed from ${pretty(key.tonic)} minor: same root, darker colour.`, sub: id });
      i++;
    }
  }
  return rebuild(chart, flats);
}

const ORDER: SubId[] = ['secondary', 'backdoor', 'tritone', 'iiV', 'passingDim', 'minorIV'];

/** Apply the chosen substitutions in a sensible order; returns the new chart and every change made. */
export function reharmonise(chart: Chart, ids: SubId[]): { chart: Chart; changes: Change[] } {
  const changes: Change[] = [];
  let out = chart;
  for (const id of ORDER) if (ids.includes(id)) out = applyOne(out, id, changes);
  return { chart: out, changes };
}

// ── Bar-level helpers for the Reharm Rush game ──────────────────────────────

export interface BarOption {
  id: SubId;
  label: string;
  /** The bar's new chords. */
  spans: Bar['spans'];
  /** Short text for the card, e.g. "D♭7". */
  result: string;
  why: string;
}

const barText = (bar: Bar) => bar.spans.map((s) => s.symbol ?? 'N.C.').join(' ');

/** Every substitution that changes this bar of the chart, with the bar's new chords. */
export function subOptionsForBar(chart: Chart, barIndex: number): BarOption[] {
  const out: BarOption[] = [];
  for (const s of SUBS) {
    const r = reharmonise(chart, [s.id]);
    const bar = r.chart.bars[barIndex];
    if (!bar || barText(bar) === barText(chart.bars[barIndex])) continue;
    const change = r.changes.find((c) => c.bar === barIndex);
    out.push({ id: s.id, label: s.label, spans: bar.spans, result: barText(bar), why: change?.why ?? s.idea });
  }
  return out;
}

/** A copy of the chart with one bar's chords replaced. */
export function withBar(chart: Chart, barIndex: number, spans: Bar['spans']): Chart {
  return { ...chart, bars: chart.bars.map((b, i) => (i === barIndex ? { ...b, spans } : b)) };
}

/**
 * Reharmonisation by degrees. Two things rise with the level: how many kinds of
 * move are used, and how often — the gentler levels only touch some bars (the
 * last bar of each four, then every other bar), so the tune stays recognisable.
 */
export const REHARM_LEVELS: { level: number; label: string; hint: string; subs: SubId[]; every: number }[] = [
  { level: 0, label: 'Off', hint: 'The chords as written.', subs: [], every: 1 },
  { level: 1, label: 'Gentle', hint: 'A secondary dominant now and then: only the last bar of every four changes.', subs: ['secondary'], every: 4 },
  { level: 2, label: 'Jazzy', hint: 'Secondary dominants and a ii in front of each V, in every other bar.', subs: ['secondary', 'iiV'], every: 2 },
  { level: 3, label: 'Spicy', hint: 'Every bar is fair game, and tritone substitutions and passing diminished chords join in.', subs: ['secondary', 'iiV', 'tritone', 'passingDim'], every: 1 },
  { level: 4, label: 'Wild', hint: 'Everything, everywhere: adds backdoor dominants and the borrowed minor iv.', subs: ['secondary', 'iiV', 'tritone', 'passingDim', 'backdoor', 'minorIV'], every: 1 },
];

/** Which level a set of substitutions is, or null when it is a hand-picked mix. */
export function reharmLevel(ids: SubId[], every = 1): number | null {
  const have = [...new Set(ids)].sort().join();
  return REHARM_LEVELS.find((l) => [...l.subs].sort().join() === have && (l.subs.length === 0 || l.every === every))?.level ?? null;
}

/**
 * Reharmonise, but only in one bar out of every `every` (the last of each group,
 * where a tune naturally turns round). The other bars keep their written chords.
 */
export function reharmoniseSome(chart: Chart, ids: SubId[], every = 1): { chart: Chart; changes: Change[] } {
  const full = reharmonise(chart, ids);
  if (every <= 1 || full.chart.bars.length !== chart.bars.length) return full;
  const keep = (bar: number) => bar % every === every - 1;
  return { chart: { ...full.chart, bars: chart.bars.map((b, i) => (keep(i) ? full.chart.bars[i] : b)) }, changes: full.changes.filter((c) => keep(c.bar)) };
}
