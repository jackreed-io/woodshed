import { DEFAULT_DRILL, DrillOptions, Material, MATERIALS, PATTERNS, PatternId, patternWidth, shapeOf, Span } from './drills';

/** One drill in a playlist. A ready-made playlist leaves the key out: it is played in the key you are in. */
export type DrillItem = Partial<Omit<DrillOptions, 'start'>> & { material: string; pattern: PatternId };
export interface DrillList {
  id: string;
  name: string;
  items: DrillItem[];
  mine?: boolean;
}

const it = (material: string, pattern: PatternId, more: Partial<DrillOptions> = {}): DrillItem => ({ material, pattern, span: '1', rhythm: 8, plan: 'one', rest: 'end', ...more });
/** Ready-made playlists, easiest first. */
export const READY_LISTS: DrillList[] = [
  { id: 'warm', name: 'Warm-up', items: [it('five', 'updown', { rhythm: 4 }), it('major', 'updown', { rhythm: 4 }), it('major', 'returning'), it('major', 'groups4'), it('arp-maj', 'updown')] },
  { id: 'thirds', name: 'All about 3rds', items: [it('major', 'updown'), it('major', 'thirds'), it('major', 'thirdsback'), it('major', 'thirdsweave'), it('major', 'triads'), it('major', 'triadsdown')] },
  { id: 'fingers', name: 'Finger builder', items: [it('major', 'groups3', { rhythm: 12 }), it('major', 'groups4'), it('major', 'fourths'), it('major', 'sixths'), it('harmonic', 'updown'), it('harmonic', 'thirds')] },
  { id: 'jazz', name: 'Jazz words', items: [it('mixolydian', 'updown'), it('bebop', 'updown'), it('dorian', 'cells1235'), it('dorian', 'sevenths'), it('dorian', 'approach'), it('mixolydian', 'enclose')] },
  { id: 'blues', name: 'Blues', items: [it('minpent', 'updown'), it('blues', 'updown'), it('blues', 'groups3', { rhythm: 12 }), it('minpent', 'thirds'), it('majpent', 'groups4')] },
];

/** Whether a pattern fits: five notes can't be played in 6ths. */
export function fits(m: Material, p: PatternId, span: Span): boolean {
  const size = m.limit ?? (shapeOf(m).length - 1) * (span === '1' ? 1 : 2) + 1;
  return p === 'updown' || size >= patternWidth(p) + 2;
}

/** The drill an item stands for, keeping your key and tempo where the item doesn't say. */
export const drillOf = (item: DrillItem, now: DrillOptions): DrillOptions => ({ ...now, ...item, start: undefined });

/** With no playlist on: the next pattern for the same notes, and after the last one, the next scale. */
export function neighbour(now: DrillOptions, dir: 1 | -1): DrillOptions {
  const m = Math.max(0, MATERIALS.findIndex((x) => x.id === now.material));
  const n = MATERIALS.length;
  let p = PATTERNS.findIndex((x) => x.id === now.pattern) + dir;
  for (; p >= 0 && p < PATTERNS.length; p += dir) if (fits(MATERIALS[m], PATTERNS[p].id, now.span)) return { ...now, pattern: PATTERNS[p].id, start: undefined };
  const to = MATERIALS[(m + dir + n) % n];
  const can = PATTERNS.filter((x) => fits(to, x.id, now.span));
  return { ...now, material: to.id, pattern: (dir > 0 ? can[0] : can[can.length - 1]).id, start: undefined };
}

// ── what is kept on the device ───────────────────────────────────────

export interface DrillLists {
  mine: DrillList[];
  /** The playlist on now, and which of its drills. */
  open: string | null;
  at: number;
  /** Times round each drill before the next one starts by itself; 0 stays until you move on. */
  rounds: number;
}
export const NO_LISTS: DrillLists = { mine: [], open: null, at: 0, rounds: 2 };

export function cleanLists(raw: unknown): DrillLists {
  const r = (raw ?? {}) as Partial<DrillLists>;
  const ok = (x: DrillItem) => !!x && MATERIALS.some((m) => m.id === x.material) && PATTERNS.some((p) => p.id === x.pattern);
  const mine = (Array.isArray(r.mine) ? r.mine : [])
    .filter((l) => l && typeof l.id === 'string' && l.id.startsWith('my-') && typeof l.name === 'string' && Array.isArray(l.items))
    .map((l) => ({ id: l.id, name: l.name, mine: true, items: l.items.filter(ok) }));
  const open = [...READY_LISTS, ...mine].find((l) => l.id === r.open);
  const at = typeof r.at === 'number' && open && r.at >= 0 && r.at < open.items.length ? Math.floor(r.at) : 0;
  return { mine, open: open?.id ?? null, at, rounds: [0, 1, 2, 4].includes(r.rounds as number) ? (r.rounds as number) : 2 };
}
export const listNow = (s: DrillLists): DrillList | undefined => [...READY_LISTS, ...s.mine].find((l) => l.id === s.open);

/** A drill as a playlist keeps it, key and all. */
export function itemOf(d: DrillOptions): DrillItem {
  const { material, pattern, tonicPc, plan, span, rhythm, rest } = { ...DEFAULT_DRILL, ...d };
  return { material, pattern, tonicPc, plan, span, rhythm, rest };
}
/** Start a playlist of your own with these drills in it, and open it. */
export function newList(s: DrillLists, items: DrillItem[]): DrillLists {
  let n = 1;
  while (s.mine.some((l) => l.id === `my-${n}`)) n++;
  return { ...s, mine: [...s.mine, { id: `my-${n}`, name: n === 1 ? 'My playlist' : `My playlist ${n}`, items, mine: true }], open: `my-${n}`, at: Math.max(0, items.length - 1) };
}
const edit = (s: DrillLists, id: string, f: (l: DrillList) => DrillList): DrillLists => ({ ...s, mine: s.mine.map((l) => (l.id === id ? f(l) : l)) });
export const addTo = (s: DrillLists, id: string, item: DrillItem) => edit(s, id, (l) => ({ ...l, items: [...l.items, item] }));
export const renameList = (s: DrillLists, id: string, name: string) => edit(s, id, (l) => ({ ...l, name: name.slice(0, 40) }));
/** Take one drill out. The last one out takes the playlist with it. */
export function takeOut(s: DrillLists, id: string, i: number): DrillLists {
  const l = s.mine.find((x) => x.id === id);
  if (!l) return s;
  if (l.items.length <= 1) return { ...s, mine: s.mine.filter((x) => x.id !== id), open: s.open === id ? null : s.open, at: 0 };
  const at = s.open === id && (i < s.at || s.at === l.items.length - 1) ? Math.max(0, s.at - 1) : s.at;
  return { ...edit(s, id, (x) => ({ ...x, items: x.items.filter((_, k) => k !== i) })), at };
}
