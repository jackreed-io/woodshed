import { describe, expect, it } from 'vitest';
import { practiceLabel } from '../src/theory/practiceLog';
import { addTime, cleanLog, dayBefore, dayKey, EMPTY_LOG, goalMet, lastWeek, PracticeLog, streak, timeWords, totals } from '../src/theory/practiceLog';

const T = '2026-12-22';
/** A log where the given days-ago each got `mins` minutes. */
const logOf = (ago: number[], mins = 10, goal = 10): PracticeLog => ago.reduce((l, n) => addTime(l, dayBefore(T, n), mins * 60, 'Autumn Leaves'), { ...EMPTY_LOG, goal });

describe('the practice record', () => {
  it('keys days by the local date and steps back across months and years', () => {
    expect(dayKey(new Date(2026, 11, 22, 23, 59))).toBe('2026-12-22');
    expect(dayBefore('2027-01-01')).toBe('2026-12-31');
    expect(dayBefore('2026-03-01', 1)).toBe('2026-02-28');
    expect(dayBefore(T, -1)).toBe('2026-12-23');
  });
  it('adds time to a day and to what was played', () => {
    let l = addTime(EMPTY_LOG, T, 90, 'Misty');
    l = addTime(l, T, 30, 'Scales');
    l = addTime(l, T, 0, 'Nothing');
    expect(l.days[T]).toEqual({ secs: 120, what: { Misty: 90, Scales: 30 } });
    expect(goalMet(l, T)).toBe(false);
    expect(goalMet(addTime(l, T, 480, 'Misty'), T)).toBe(true);
  });
  it('counts days in a row that reached the goal', () => {
    expect(streak(logOf([]), T).days).toBe(0);
    expect(streak(logOf([0]), T).days).toBe(1);
    expect(streak(logOf([0, 1, 2]), T).days).toBe(3);
    expect(streak(logOf([0, 1, 2], 4), T).days).toBe(0); // 4 minutes is not 10
  });
  it('is still alive before today\'s practice, from yesterday or across one rest day', () => {
    expect(streak(logOf([1, 2, 3]), T).days).toBe(3);
    expect(streak(logOf([2, 3, 4, 5, 6, 7, 8, 9]), T).days).toBe(8); // yesterday was the rest day; today can still save it
    expect(streak(logOf([3, 4, 5, 6, 7, 8, 9]), T).days).toBe(0); // two days missed before today: gone
  });
  it('forgives one rest day in seven, without counting it', () => {
    const s = streak(logOf([0, 1, 3, 4]), T);
    expect(s.days).toBe(4);
    expect(s.restUsed).toBe(true);
    expect(streak(logOf([0, 1, 4, 5]), T).days).toBe(2); // two days off in a row end it
    expect(streak(logOf([0, 2, 4, 5]), T).days).toBe(2); // two rest days inside a week: the second ends it
    expect(streak(logOf([0, 1, 3, 4, 5, 6, 7, 8, 9, 11, 12]), T).days).toBe(11); // rest days 8 days apart are both fine
  });
  it('gives the week for the strip, oldest first, ending today', () => {
    const w = lastWeek(logOf([0, 2], 12), T);
    expect(w.length).toBe(7);
    expect(w[6]).toEqual({ day: T, mins: 12, met: true, letter: 'T' });
    expect(w.map((d) => d.met)).toEqual([false, false, false, false, true, false, true]);
  });
  it('totals time, days and the most-played things', () => {
    let l = logOf([0, 1]);
    l = addTime(l, T, 1500, 'Scales');
    const t = totals(l);
    expect(t.secs).toBe(2700);
    expect(t.days).toBe(2);
    expect(t.top[0]).toEqual({ what: 'Scales', secs: 1500 });
    expect(timeWords(45)).toBe('45 sec');
    expect(timeWords(725)).toBe('12 min');
    expect(timeWords(3900)).toBe('1 h 05');
  });
  it('reads a saved record back safely', () => {
    expect(cleanLog(null)).toEqual({ goal: 10, days: {}, last: undefined });
    expect(cleanLog({ goal: 7, days: { bad: { secs: 5 }, [T]: { secs: 60, what: { a: 60, b: 'x' } } } })).toEqual({ goal: 10, days: { [T]: { secs: 60, what: { a: 60 } } }, last: undefined });
    expect(cleanLog({ goal: 20, days: {}, last: { title: 'Misty', night: 1, at: T } }).last).toEqual({ title: 'Misty', night: true, at: T });
  });
});

describe('what the time is counted against', () => {
  it('uses the tune, or the kind of exercise', () => {
    expect(practiceLabel('Autumn Leaves', false)).toBe('Autumn Leaves');
    expect(practiceLabel('C major scale, up and down', true)).toBe('Scales and drills');
    expect(practiceLabel('Changes lab · ii–V–I · Tritone sub', false)).toBe('Changes lab');
    expect(practiceLabel('New piece no. 412 (level 2)', false)).toBe('Sight-reading');
    expect(practiceLabel('  ', false)).toBe('Practice');
  });
});
