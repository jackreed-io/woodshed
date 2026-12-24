import type { DrillOptions } from './drills';
import { dayBefore } from './practiceLog';

/**
 * Getting better, kept simply: after playing something the player says how it
 * went, and that sets two things — how fast to take it next time, and when to
 * come back to it. Pure: no clock, no storage. Nothing here listens or marks;
 * the player's own ear is the judge.
 */

/** Rough, getting there, got it. */
export type Feel = 0 | 1 | 2;

/** What was played, with enough to put it back on the stand. */
export type Ref =
  | { kind: 'drill'; drill: Pick<DrillOptions, 'material' | 'pattern' | 'tonicPc' | 'plan' | 'span' | 'rhythm'> & { rest?: DrillOptions['rest']; start?: number } }
  | { kind: 'song'; id: string; keyShift: number; loop: [number, number] | null };

export interface Take {
  day: string;
  tempo: number;
  feel: Feel;
}
export interface Item {
  id: string;
  /** The instrument it was played on. */
  inst: string;
  title: string;
  ref: Ref;
  /** The tempo it is heading for. */
  target: number;
  takes: Take[];
  /** Tempo for next time. */
  next: number;
  /** Day to come back to it, and the days between that and the last take. */
  due: string;
  gap: number;
}

/** Drills have no "right" tempo: this is where they stop getting faster by themselves. */
export const DRILL_TARGET = 144;
const KEEP = 60;

export function refId(inst: string, ref: Ref): string {
  if (ref.kind === 'song') return `${inst}|song|${ref.id}${ref.loop ? `|${ref.loop[0]}-${ref.loop[1]}` : ''}`;
  const d = ref.drill;
  return `${inst}|drill|${d.material}|${d.pattern}|${d.tonicPc}|${d.plan}|${d.span}|${d.rhythm}`;
}

const even = (n: number) => Math.round(n / 2) * 2;

/** The tempo to take next: up a notch once it's got, the same while it settles, down about an eighth when it was rough. */
export function nextTempo(tempo: number, feel: Feel, target: number): number {
  if (feel === 0) return Math.max(40, even(tempo * 0.88));
  if (feel === 1 || tempo >= target) return tempo;
  return Math.min(target, even(tempo + Math.max(4, tempo * 0.06)));
}

/** Days until it comes back: tomorrow if rough, two days while it settles, then further and further apart. */
export function nextGap(gap: number, feel: Feel): number {
  if (feel === 0) return 1;
  if (feel === 1) return 2;
  return gap < 3 ? 3 : Math.min(60, gap * 2);
}

const dayAfter = (day: string, n: number) => dayBefore(day, -n);

/** The item after one more take. A second take on the same day moves the tempo but not the calendar twice. */
export function addTake(was: Item | undefined, base: Pick<Item, 'id' | 'inst' | 'title' | 'ref' | 'target'>, take: Take): Item {
  const sameDay = was?.takes.at(-1)?.day === take.day;
  const gap = sameDay && take.feel === 2 && was!.gap >= 3 ? was!.gap : nextGap(was?.gap ?? 0, take.feel);
  return { ...base, takes: [...(was?.takes ?? []), take].slice(-KEEP), next: nextTempo(take.tempo, take.feel, base.target), gap, due: dayAfter(take.day, gap) };
}

/** What is due on `day`, the longest overdue first. */
export const dueItems = (items: Item[], inst: string, day: string): Item[] => items.filter((x) => x.inst === inst && x.due <= day).sort((a, b) => a.due.localeCompare(b.due) || a.id.localeCompare(b.id));

/** The fastest it has gone well: "got it" if it ever was, else "getting there". */
export function bestTempo(item: Item, before?: number): number | null {
  const takes = before === undefined ? item.takes : item.takes.slice(0, before);
  for (const f of [2, 1] as Feel[]) {
    const t = takes.filter((x) => x.feel >= f).map((x) => x.tempo);
    if (t.length) return Math.max(...t);
  }
  return null;
}

/** Where it started and the best it has gone, for things played more than once. */
export function gainOf(item: Item): { from: number; to: number; done: boolean } | null {
  if (item.takes.length < 2) return null;
  const to = bestTempo(item);
  if (to === null) return null;
  const from = Math.min(item.takes[0].tempo, item.takes[0].feel === 0 ? nextTempo(item.takes[0].tempo, 0, item.target) : Infinity);
  return { from, to, done: item.takes.some((t) => t.feel === 2 && t.tempo >= item.target) };
}

/** The last take beat every one before it. */
export function isNewBest(item: Item): boolean {
  const last = item.takes.at(-1);
  if (!last || last.feel !== 2 || item.takes.length < 2) return false;
  return last.tempo > Math.max(0, ...item.takes.slice(0, -1).filter((t) => t.feel === 2).map((t) => t.tempo));
}

/** What the player is told after saying how it went. */
export function feelWords(item: Item): string {
  const last = item.takes.at(-1)!;
  const back = item.gap === 1 ? 'tomorrow' : `in ${item.gap} days`;
  if (last.feel === 0) return item.next < last.tempo ? `Slower next time: ${item.next}. Back ${back}.` : `Back ${back}.`;
  if (last.feel === 1) return `Same speed next time. Back ${back}.`;
  if (item.next > last.tempo) return `${isNewBest(item) ? `Your best yet: ${last.tempo}. ` : ''}Next time: ${item.next}.`;
  return item.ref.kind === 'song' ? `Full speed. Back ${back}, to keep it.` : `Back ${back}, to keep it.`;
}
