import { Chart } from './chart';
import { Note, ParsedChord, parseChord } from './chords';
import { Key, Mode, mod12, pcOf, tonicFor } from './keys';

/**
 * Key centres: which key each chord of a tune belongs to, worked out from the
 * chords alone. It looks for ii–V–I's (and ii–V's that don't land, lone V–I's,
 * secondary dominants), gives each stretch a key and each chord a roman
 * numeral in that key. A chord that fits nowhere is left without a key.
 *
 * It only reads the chart, so it works the same in any transposition; the key
 * names come out in the key the chart is in.
 */

export type Quality = 'maj' | 'dom' | 'min' | 'hdim' | 'dim' | 'other';

export interface KeyCentre {
  key: Key;
  /** True for the key the chart is written in. */
  home: boolean;
  /** Colour slot: 0 is always the home key, the others count up in the order they first appear. */
  slot: number;
}

export interface SpanKey {
  /** Index into `centres`, or null when the chord belongs to no key centre. */
  centre: number | null;
  /** Roman numeral in that key: "ii", "V", "I", "V/ii", "IV", "III7" … */
  numeral: string | null;
  /** True on the first chord of a stretch in a key (where the colour changes). */
  enters: boolean;
}

export interface KeyCentres {
  centres: KeyCentre[];
  /** Parallel to `chart.bars[i].spans[j]`. */
  bars: SpanKey[][];
}

/** The key at a chord, and the next one the tune moves to (going round at the end), counted in bars from here. */
export function keyAhead(keys: KeyCentres, bar: number, span: number): { now: number | null; next: number | null; inBars: number } {
  let now: number | null = null;
  for (let b = bar; b >= 0 && now === null; b--) for (let s = b === bar ? span : (keys.bars[b]?.length ?? 0) - 1; s >= 0 && now === null; s--) now = keys.bars[b]?.[s]?.centre ?? null;
  const n = keys.bars.length;
  for (let d = 0; d < n; d++) {
    const b = (bar + d) % n;
    const row = keys.bars[b];
    for (let s = d === 0 ? span + 1 : 0; s < row.length; s++) if (row[s].centre !== null && row[s].centre !== now) return { now, next: row[s].centre, inBars: d };
  }
  return { now, next: null, inBars: 0 };
}

export function chordQuality(c: ParsedChord): Quality {
  const iv = new Set(c.intervals);
  if (iv.has('3M')) return iv.has('7m') ? 'dom' : 'maj';
  if (iv.has('3m')) {
    if (iv.has('5d')) return iv.has('7m') ? 'hdim' : 'dim';
    return 'min';
  }
  // No third: a 7sus still works as a dominant.
  return iv.has('7m') ? 'dom' : 'other';
}

const MAJOR_SET = new Set([0, 2, 4, 5, 7, 9, 11]);
// Natural minor, plus the raised 7th (for V7) and raised 6th (for a m6 tonic).
const MINOR_SET = new Set([0, 2, 3, 5, 7, 8, 10, 11, 9]);
const DEGREES = ['I', '♭II', 'II', '♭III', 'III', 'IV', '♯IV', 'V', '♭VI', 'VI', '♭VII', 'VII'];

interface Tonic {
  pc: number;
  mode: Mode;
  /** How the chart itself spells this tonic (G♭ when the ii–V is A♭m7 D♭7), when that is a usable key name. */
  name?: string;
}

const usable = (name: string | undefined) => (name && /^[A-G][#b]?$/.test(name) && !['Cb', 'Fb', 'E#', 'B#'].includes(name) ? name : undefined);
/** The tonic a dominant points to, spelled from the dominant's own root. */
const fourthAbove = (root: string) => usable(Note.transpose(root, '4P'));

const fits = (pcs: number[], t: Tonic) => {
  const set = t.mode === 'major' ? MAJOR_SET : MINOR_SET;
  return pcs.every((pc) => set.has(mod12(pc - t.pc)));
};

/** The roman numeral of a chord by where its root sits in a key. */
export function numeralIn(rootPc: number, q: Quality, t: Tonic): string {
  const rel = mod12(rootPc - t.pc);
  const lower = q === 'min' || q === 'hdim' || q === 'dim';
  const base = lower ? DEGREES[rel].replace(/[IV]+/, (r) => r.toLowerCase()) : DEGREES[rel];
  if (q === 'hdim') return `${base}ø`;
  if (q === 'dim') return `${base}°`;
  if (q === 'dom') return rel === 7 ? base : `${base}7`;
  return base;
}

interface Ev {
  chord: ParsedChord;
  q: Quality;
  pc: number;
  beats: number;
  at: [number, number][];
}

interface Cadence {
  ii: number;
  v: number;
  /** Where the V is heading (index of the next chord; may wrap to the top), or -1. */
  to: number;
  tonic: number;
  /** 'major' | 'minor' when the next chord is the I; 'dom' when it is a dominant on I; null when it goes somewhere else. */
  lands: Mode | 'dom' | null;
}

export function keyCentres(chart: Chart): KeyCentres {
  // 1. The chords in order, with repeats of the same chord joined up.
  const evs: Ev[] = [];
  chart.bars.forEach((bar, i) =>
    bar.spans.forEach((s, j) => {
      const chord = s.symbol ? parseChord(s.symbol) : null;
      if (!chord) return;
      const last = evs[evs.length - 1];
      if (last && last.chord.symbol === chord.symbol) {
        last.beats += s.beats;
        last.at.push([i, j]);
      } else evs.push({ chord, q: chordQuality(chord), pc: chord.rootPc, beats: s.beats, at: [[i, j]] });
    }),
  );
  const n = evs.length;
  const bars: SpanKey[][] = chart.bars.map((b) => b.spans.map(() => ({ centre: null, numeral: null, enters: false })));
  if (n === 0) return { centres: [], bars };

  const tonics: Tonic[] = [];
  const centreOf = (pc: number, mode: Mode, name?: string): number => {
    const p = mod12(pc);
    const i = tonics.findIndex((t) => t.pc === p && t.mode === mode);
    if (i >= 0) return i;
    tonics.push({ pc: p, mode, name: usable(name) });
    return tonics.length - 1;
  };
  /** A key on this tonic that the tune already uses, in the wanted mode if there is one; else a new one. */
  const findTonic = (pc: number, mode: Mode, name?: string): number => {
    const p = mod12(pc);
    const same = tonics.findIndex((t) => t.pc === p && t.mode === mode);
    if (same >= 0) return same;
    const other = tonics.findIndex((t) => t.pc === p);
    return other >= 0 ? other : centreOf(p, mode, name);
  };
  const home = centreOf(pcOf(chart.key.tonic), chart.key.mode, chart.key.tonic);
  const aim = (c: Cadence) => fourthAbove(evs[c.v].chord.root);

  const got: ({ c: number; num: string } | null)[] = new Array(n).fill(null);
  const reserved: boolean[] = new Array(n).fill(false);
  const set = (i: number, c: number, num: string) => {
    if (!got[i]) got[i] = { c, num };
  };
  const byDegree = (i: number, c: number) => numeralIn(evs[i].pc, evs[i].q, tonics[c]);
  const iiOf = (i: number) => (evs[i].q === 'hdim' ? 'iiø' : 'ii');

  // 2. Every ii–V, and where it goes.
  const cads: Cadence[] = [];
  for (let i = 0; i + 1 < n; i++) {
    const a = evs[i];
    const b = evs[i + 1];
    if (!((a.q === 'min' || a.q === 'hdim') && b.q === 'dom' && b.pc === mod12(a.pc + 5))) continue;
    const tonic = mod12(b.pc + 5);
    const to = n > 2 ? (i + 2) % n : -1;
    const t = to >= 0 ? evs[to] : null;
    const lands: Cadence['lands'] = t && t.pc === tonic ? (t.q === 'maj' ? 'major' : t.q === 'min' ? 'minor' : t.q === 'dom' ? 'dom' : null) : null;
    cads.push({ ii: i, v: i + 1, to, tonic, lands });
    reserved[i] = reserved[i + 1] = true;
  }
  const isHome = (pc: number, mode: Mode) => tonics[home].pc === pc && tonics[home].mode === mode;
  // A ii–V–i in minor is a key of its own when it is the home key or the tune stays there
  // (two bars or more); otherwise it may only be a ii–V of some chord in another key.
  const arrives = (c: Cadence) => c.lands === 'major' || (c.lands === 'minor' && (isHome(c.tonic, 'minor') || evs[c.to].beats >= 2 * chart.beatsPerBar));
  const later = cads.filter((c) => c.lands === 'minor' && !arrives(c));

  // 3. ii–V–I's that arrive.
  for (const c of cads) {
    if (!arrives(c)) continue;
    const mode = c.lands as Mode;
    const k = centreOf(c.tonic, mode, aim(c));
    set(c.ii, k, iiOf(c.ii));
    set(c.v, k, 'V');
    set(c.to, k, mode === 'major' ? 'I' : 'i');
  }

  // 4. ii–V's that land on a dominant (blues) or go somewhere else.
  for (const c of cads) {
    if (c.lands === 'dom') {
      const rel = mod12(c.tonic - tonics[home].pc);
      const triad = [0, 4, 7].map((x) => c.tonic + x);
      if (rel === 0) {
        set(c.ii, home, iiOf(c.ii));
        set(c.v, home, 'V');
        set(c.to, home, byDegree(c.to, home));
      } else if (fits(triad, tonics[home])) {
        const num = byDegree(c.to, home);
        const of = num.replace(/7$/, '');
        set(c.ii, home, `${iiOf(c.ii)}/${of}`);
        set(c.v, home, `V/${of}`);
        set(c.to, home, num);
      } else {
        const k = findTonic(c.tonic, 'major', aim(c));
        set(c.ii, k, iiOf(c.ii));
        set(c.v, k, 'V');
      }
    } else if (c.lands === null) {
      const k = findTonic(c.tonic, evs[c.ii].q === 'hdim' ? 'minor' : 'major', aim(c));
      set(c.ii, k, iiOf(c.ii));
      set(c.v, k, 'V');
    }
  }

  /** Neighbours that belong to the key next to them: IV after I, vi before ii … */
  const extend = () => {
    for (let k = 1; k < n; k++) {
      const prev = got[k - 1];
      if (!got[k] && !reserved[k] && prev && fits(evs[k].chord.pcs, tonics[prev.c])) set(k, prev.c, byDegree(k, prev.c));
    }
    for (let k = n - 2; k >= 0; k--) {
      const next = got[k + 1];
      if (!got[k] && !reserved[k] && next && fits(evs[k].chord.pcs, tonics[next.c])) set(k, next.c, byDegree(k, next.c));
    }
  };
  extend();

  // 5. What is left and sits in the home key belongs to it.
  for (let k = 0; k < n; k++) if (!got[k] && !reserved[k] && fits(evs[k].chord.pcs, tonics[home])) set(k, home, byDegree(k, home));
  extend();

  // 6. The short minor ii–V–i's: a ii–V of a chord in another key if that chord has a key by now, else a key of their own.
  for (const c of later) {
    const t = got[c.to];
    if (t) {
      set(c.ii, t.c, `${iiOf(c.ii)}/${t.num}`);
      set(c.v, t.c, `V/${t.num}`);
    } else {
      const k = centreOf(c.tonic, 'minor', aim(c));
      set(c.ii, k, iiOf(c.ii));
      set(c.v, k, 'V');
      set(c.to, k, 'i');
    }
  }
  extend();

  // 7. Dominants on their own, heading down a fifth: V of the next chord, or III7–VI7–II7–V chains.
  for (let changed = true; changed; ) {
    changed = false;
    for (let k = n - 1; k >= 0; k--) {
      if (got[k] || evs[k].q !== 'dom' || n < 2) continue;
      const ti = (k + 1) % n;
      const t = evs[ti];
      if (t.pc !== mod12(evs[k].pc + 5)) continue;
      const tg = got[ti];
      if (tg) {
        const num = tg.num === 'I' || tg.num === 'i' ? 'V' : /V|7/.test(tg.num) ? byDegree(k, tg.c) : `V/${tg.num}`;
        set(k, tg.c, num);
        changed = true;
      } else if ((t.q === 'maj' || t.q === 'min') && !reserved[ti]) {
        const c = findTonic(t.pc, t.q === 'maj' ? 'major' : 'minor', t.chord.root);
        set(k, c, 'V');
        set(ti, c, t.q === 'maj' ? 'I' : 'i');
        changed = true;
      }
    }
  }
  extend();

  // 8. Blues: I7 and IV7 are still the home key.
  for (let k = 0; k < n; k++) {
    if (got[k] || evs[k].q !== 'dom') continue;
    if (fits([0, 4, 7].map((x) => evs[k].pc + x), tonics[home])) set(k, home, byDegree(k, home));
  }

  // 9. One passing chord (a bar at most) between two chords of the same key goes with them.
  for (let k = 1; k + 1 < n; k++) {
    const a = got[k - 1];
    const b = got[k + 1];
    if (!got[k] && a && b && a.c === b.c && evs[k].beats <= chart.beatsPerBar) set(k, a.c, byDegree(k, a.c));
  }

  // Number the keys that are used: home first, then in the order they first appear.
  const order: number[] = [];
  if (got.some((g) => g?.c === home)) order.push(home);
  for (const g of got) if (g && !order.includes(g.c)) order.push(g.c);
  let slot = 0;
  const centres: KeyCentre[] = order.map((c) => {
    const t = tonics[c];
    return { key: { tonic: t.name ?? tonicFor(t.pc, t.mode), mode: t.mode }, home: c === home, slot: c === home ? 0 : ++slot };
  });

  let before: number | null = null;
  evs.forEach((e, k) => {
    const g = got[k];
    const centre = g ? order.indexOf(g.c) : null;
    e.at.forEach(([i, j], m) => {
      bars[i][j] = { centre, numeral: g ? g.num : null, enters: m === 0 && centre !== null && centre !== before };
    });
    before = centre;
  });
  return { centres, bars };
}
