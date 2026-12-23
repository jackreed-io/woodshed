import { addTime, cleanLog, dayKey, goalMet, PracticeLog } from '../theory/practiceLog';

/**
 * The practice record on this device, and the clock that fills it: while
 * anything is playing (the band, a recording), time is added to today.
 * Components read it with `usePracticeLog()`; players call `practiceActive()`.
 */
const KEY = 'woodshed.practice.v1';

function load(): PracticeLog {
  try {
    return cleanLog(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return cleanLog(null);
  }
}
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(log));
  } catch {
    /* private mode: kept for this visit only */
  }
}

let log: PracticeLog = load();
const subs = new Set<() => void>();
const goalSubs = new Set<(log: PracticeLog) => void>();
const emit = () => subs.forEach((f) => f());

/** Who is playing now, by source ("band", "recording"), with what to count the time against. */
const active = new Map<string, { what: string; night: boolean }>();
let timer: ReturnType<typeof setInterval> | null = null;
let lastTick = 0;
let unsaved = 0;

function tick() {
  const now = Date.now();
  // a gap of more than a few seconds means the tab slept: don't count it
  const dt = Math.min(3, Math.max(0, (now - lastTick) / 1000));
  lastTick = now;
  const cur = [...active.values()].pop();
  if (!cur || !dt) return;
  const day = dayKey(new Date(now));
  const was = goalMet(log, day);
  log = { ...addTime(log, day, dt, cur.what), last: { title: cur.what, night: cur.night, at: day } };
  unsaved += dt;
  if (unsaved >= 10) {
    unsaved = 0;
    save();
  }
  emit();
  if (!was && goalMet(log, day)) {
    save();
    goalSubs.forEach((f) => f(log));
  }
}

/** Tell the record that `source` started or stopped playing. */
export function practiceActive(source: string, on: boolean, what = 'Practice', night = false) {
  if (on) active.set(source, { what, night });
  else active.delete(source);
  if (active.size && !timer) {
    lastTick = Date.now();
    timer = setInterval(tick, 1000);
  } else if (!active.size && timer) {
    tick();
    clearInterval(timer);
    timer = null;
    unsaved = 0;
    save();
  }
}

export const practiceLog = () => log;
export function subscribePractice(f: () => void) {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
}
/** Called once on the day's goal being reached. */
export function onGoalReached(f: (log: PracticeLog) => void) {
  goalSubs.add(f);
  return () => {
    goalSubs.delete(f);
  };
}
export function setGoal(goal: number) {
  log = cleanLog({ ...log, goal });
  save();
  emit();
}
/** For tests and for "start again": replace the whole record. */
export function replacePracticeLog(next: unknown) {
  log = cleanLog(next);
  save();
  emit();
}

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', save);
  (window as unknown as { __woodshedPractice?: unknown }).__woodshedPractice = { get: practiceLog, replace: replacePracticeLog };
}
