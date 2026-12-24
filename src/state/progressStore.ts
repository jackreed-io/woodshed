import { useSyncExternalStore } from 'react';
import { COURSE_DAYS, coursePlan, currentRef, everydayPlan, Plan, PlanInput, PlanInst } from '../theory/course';
import { addTake, Item, Take } from '../theory/progress';
import { practiceLog } from './practiceStore';

/**
 * How things have gone, and today's plan, kept on this device
 * (localStorage `woodshed.progress.v1`; it is part of the backup).
 */
const KEY = 'woodshed.progress.v1';

export interface Progress {
  items: Record<string, Item>;
  /** Which kind of plan each instrument is on. */
  path: Partial<Record<PlanInst, 'course' | 'daily'>>;
  /** 1–5, by instrument. */
  level: Partial<Record<PlanInst, number>>;
  /** Course days finished, by instrument. */
  course: Partial<Record<PlanInst, number>>;
  /** The plan being worked through: made once a day, so it doesn't change under the player. */
  today: { day: string; inst: PlanInst; sig: string; plan: Plan; done: string[] } | null;
}
const EMPTY: Progress = { items: {}, path: {}, level: {}, course: {}, today: null };

function load(): Progress {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Progress> | null;
    if (!r || typeof r !== 'object') return EMPTY;
    const items = Object.fromEntries(Object.entries(r.items ?? {}).filter(([, x]) => x && x.ref && Array.isArray(x.takes) && x.takes.length && x.next > 0 && typeof x.due === 'string').map(([k, x]) => [k, { ...x, ref: currentRef(x.inst, x.ref) }]));
    const t = r.today;
    return { items, path: r.path ?? {}, level: r.level ?? {}, course: r.course ?? {}, today: t && Array.isArray(t.plan?.steps) && Array.isArray(t.done) ? { ...t, plan: { ...t.plan, steps: t.plan.steps.map((s) => ({ ...s, ref: currentRef(t.inst, s.ref) })) } } : null };
  } catch {
    return EMPTY;
  }
}
let state = load();
const subs = new Set<() => void>();
function set(next: Progress) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode: kept for this visit only */
  }
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
export const progress = () => state;
export const useProgress = () => useSyncExternalStore(subscribe, progress, progress);

/** Say how a take went. Returns the item as it now stands. */
export function rate(base: Pick<Item, 'id' | 'inst' | 'title' | 'ref' | 'target'>, take: Take): Item {
  const item = addTake(state.items[base.id], base, take);
  set({ ...state, items: { ...state.items, [item.id]: item } });
  return item;
}

/** New here: the course. Played before (there is a practice record): an everyday plan. The player can switch. */
export const pathOf = (p: Pick<Progress, 'path' | 'course'>, inst: PlanInst): 'course' | 'daily' => p.path[inst] ?? (Object.keys(practiceLog().days).length > 0 && !p.course[inst] ? 'daily' : 'course');
export function setPath(inst: PlanInst, path: 'course' | 'daily', level?: number) {
  set({ ...state, path: { ...state.path, [inst]: path }, level: level ? { ...state.level, [inst]: level } : state.level, today: null });
}
/** How hard, for this instrument: someone can be strong on one and new to another. */
export const levelOf = (p: Pick<Progress, 'level'>, inst: PlanInst, otherwise: number) => p.level[inst] ?? otherwise;
export const courseDone = (p: Progress, inst: PlanInst) => (p.course[inst] ?? 0) >= COURSE_DAYS;

const makePlan = (input: PlanInput): Plan => {
  const n = state.course[input.inst] ?? 0;
  return pathOf(state, input.inst) === 'course' && n < COURSE_DAYS ? coursePlan(n + 1, input) : everydayPlan(input);
};
/** What today's plan depends on: change one of these and an untouched plan is made again. */
const signature = (i: PlanInput) => `v2|${i.readsInC}|${i.level}`;

/** Today's plan: the one already made, or a new one. Doesn't save anything (it can be called while drawing). */
export function todaysPlan(input: PlanInput): { plan: Plan; done: string[] } {
  const t = state.today;
  if (t && t.day === input.today && t.inst === input.inst && (t.sig === signature(input) || t.done.length)) return { plan: t.plan, done: t.done };
  return { plan: makePlan(input), done: [] };
}

/** Tick a step off. Finishing a course day moves the course on by one. */
export function stepDone(input: PlanInput, plan: Plan, id: string) {
  const had = todaysPlan(input).done;
  if (had.includes(id)) return;
  const done = [...had, id];
  const all = plan.steps.every((s) => done.includes(s.id));
  set({
    ...state,
    path: { ...state.path, [input.inst]: state.path[input.inst] ?? pathOf(state, input.inst) },
    course: all && plan.courseDay ? { ...state.course, [input.inst]: Math.max(state.course[input.inst] ?? 0, plan.courseDay) } : state.course,
    today: { day: input.today, inst: input.inst, sig: signature(input), plan, done },
  });
}
/** Another plan today, for a player who wants to keep going. */
export function nextPlan(input: PlanInput): Plan {
  // tomorrow's date gives an everyday plan different things to play
  const plan = makePlan({ ...input, date: new Date(input.date.getTime() + 86400000) });
  set({ ...state, today: { day: input.today, inst: input.inst, sig: signature(input), plan, done: [] } });
  return plan;
}

if (typeof window !== 'undefined') (window as unknown as { __woodshedProgress?: unknown }).__woodshedProgress = { get: progress, replace: (p: Partial<Progress>) => set({ ...EMPTY, ...p }) };
