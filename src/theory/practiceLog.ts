/**
 * The practice record: how long was played each day, on what. Pure: no clock,
 * no storage. Days are local-date keys ("2026-12-22").
 *
 * A day counts once the day's goal is reached. A streak is days in a row that
 * count, and it forgives one missed day in any seven (a rest day), because a
 * streak that dies on a busy Tuesday teaches people to stop opening the app.
 */

export interface DayLog {
  /** Seconds played. */
  secs: number;
  /** Seconds per thing played (a tune's title, "Scales", a recording). */
  what: Record<string, number>;
}
export interface PracticeLog {
  /** Daily goal, minutes. */
  goal: number;
  days: Record<string, DayLog>;
  /** What was being played last, to carry on with. */
  last?: { title: string; night: boolean; at: string };
}

export const GOALS = [5, 10, 20, 30] as const;
export const EMPTY_LOG: PracticeLog = { goal: 10, days: {} };

export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** The day `n` days before (or after, if negative) a day key. Noon avoids daylight-saving edges. */
export function dayBefore(key: string, n = 1): string {
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(y, m - 1, d, 12);
  t.setDate(t.getDate() - n);
  return dayKey(t);
}

/** The log with `secs` more seconds on `day`, counted against `what`. */
export function addTime(log: PracticeLog, day: string, secs: number, what: string): PracticeLog {
  if (!(secs > 0)) return log;
  const was = log.days[day] ?? { secs: 0, what: {} };
  return { ...log, days: { ...log.days, [day]: { secs: was.secs + secs, what: { ...was.what, [what]: (was.what[what] ?? 0) + secs } } } };
}

export const secsOn = (log: PracticeLog, day: string) => log.days[day]?.secs ?? 0;
export const goalMet = (log: PracticeLog, day: string) => secsOn(log, day) >= log.goal * 60;

/**
 * Days in a row that reached the goal, ending today (or yesterday, if today's
 * practice hasn't happened yet). One missed day in any run of seven is
 * forgiven and doesn't add to the count; two missed days in seven end it.
 * Zero means there is no streak to keep.
 */
export function streak(log: PracticeLog, today: string): { days: number; restUsed: boolean } {
  let count = 0;
  // today isn't over: if its practice hasn't happened yet it is neither a day nor a miss
  let day = goalMet(log, today) ? today : dayBefore(today);
  let lastMiss: string | undefined; // the most recent forgiven day met so far (walking backwards)
  let restUsed = false;
  for (let i = 0; i < 3660; i++) {
    if (goalMet(log, day)) count++;
    else {
      // forgiven only if it is a single day off (the day before it was practised)
      // and the next forgiven day after it is at least a week later
      const farEnough = !lastMiss || daysBetween(day, lastMiss) >= 7;
      if (!farEnough || !goalMet(log, dayBefore(day))) break;
      lastMiss = day;
      if (daysBetween(day, today) < 7) restUsed = true;
    }
    day = dayBefore(day);
  }
  return { days: count, restUsed };
}

function daysBetween(a: string, b: string): number {
  const p = (k: string) => {
    const [y, m, d] = k.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };
  return Math.round((p(b) - p(a)) / 86400000);
}

/** The seven days ending today, oldest first: minutes and whether the goal was met. */
export function lastWeek(log: PracticeLog, today: string): { day: string; mins: number; met: boolean; letter: string }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const day = dayBefore(today, 6 - i);
    const [y, m, d] = day.split('-').map(Number);
    return { day, mins: Math.floor(secsOn(log, day) / 60), met: goalMet(log, day), letter: 'SMTWTFS'[new Date(y, m - 1, d, 12).getDay()] };
  });
}

/** All-time numbers: total seconds, days practised, and the most-played things. */
export function totals(log: PracticeLog): { secs: number; days: number; top: { what: string; secs: number }[] } {
  const by: Record<string, number> = {};
  let secs = 0;
  let days = 0;
  for (const d of Object.values(log.days)) {
    secs += d.secs;
    if (d.secs >= 60) days++;
    for (const [k, v] of Object.entries(d.what)) by[k] = (by[k] ?? 0) + v;
  }
  const top = Object.entries(by)
    .map(([what, s]) => ({ what, secs: s }))
    .sort((a, b) => b.secs - a.secs)
    .slice(0, 5);
  return { secs, days, top };
}

/** "45 sec", "12 min", "1 h 05". */
export function timeWords(secs: number): string {
  if (secs < 60) return `${Math.floor(secs)} sec`;
  const m = Math.floor(secs / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`;
}

/** A saved log read back safely (anything odd becomes an empty log). */
export function cleanLog(raw: unknown): PracticeLog {
  const r = (raw ?? {}) as Partial<PracticeLog>;
  const days: Record<string, DayLog> = {};
  if (r.days && typeof r.days === 'object')
    for (const [k, v] of Object.entries(r.days)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !v || !(v.secs >= 0)) continue;
      const what: Record<string, number> = {};
      for (const [w, s] of Object.entries(v.what ?? {})) if (typeof s === 'number' && s > 0) what[w] = s;
      days[k] = { secs: v.secs, what };
    }
  const goal = (GOALS as readonly number[]).includes(r.goal as number) ? (r.goal as number) : EMPTY_LOG.goal;
  const last = r.last && typeof r.last.title === 'string' ? { title: r.last.title, night: !!r.last.night, at: String(r.last.at ?? '') } : undefined;
  return { goal, days, last };
}

/** What a stretch of playing is counted against: the tune, or the kind of exercise it is. */
export function practiceLabel(title: string, isDrill: boolean): string {
  if (isDrill) return 'Scales and drills';
  if (/^Changes lab\b/.test(title)) return 'Changes lab';
  if (/^New piece no\. \d+/.test(title)) return 'Sight-reading';
  return title.trim() || 'Practice';
}
