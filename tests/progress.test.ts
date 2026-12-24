import { describe, expect, it } from 'vitest';
import { addTake, bestTempo, dueItems, feelWords, gainOf, isNewBest, Item, nextGap, nextTempo, Ref, refId } from '../src/theory/progress';
import { COURSE_DAYS, coursePlan, currentRef, everydayPlan, Plan, PlanInput, PlanInst, planMinutes } from '../src/theory/course';
import { sightById } from '../src/theory/sightread';
import { PRESETS } from '../src/data/presets';
import { MATERIALS } from '../src/theory/drills';
import { parseChart, totalBeats } from '../src/theory/chart';
import { fitLine } from '../src/theory/melody';
import { INSTRUMENT_ORDER, INSTRUMENTS } from '../src/instruments/defs';
import { REACH, soundingReach } from '../src/instruments/ranges';

const ref: Ref = { kind: 'song', id: 'sr-mary-lamb', keyShift: 0, loop: null };
const base = { id: refId('clarinet', ref), inst: 'clarinet', title: 'Mary', ref, target: 92 };
const play = (...t: [string, number, 0 | 1 | 2][]) => t.reduce<Item | undefined>((w, [day, tempo, feel]) => addTake(w, base, { day, tempo, feel }), undefined)!;

describe('how it went', () => {
  it('sets the next tempo', () => {
    expect(nextTempo(72, 2, 92)).toBe(76);
    expect(nextTempo(90, 2, 92)).toBe(92);
    expect(nextTempo(100, 2, 92)).toBe(100);
    expect(nextTempo(72, 1, 92)).toBe(72);
    expect(nextTempo(72, 0, 92)).toBe(64);
    expect(nextTempo(40, 0, 92)).toBe(40);
  });
  it('brings things back sooner when rough, later when got', () => {
    expect([nextGap(30, 0), nextGap(8, 1), nextGap(0, 2), nextGap(3, 2), nextGap(50, 2)]).toEqual([1, 2, 3, 6, 60]);
    expect(play(['2026-12-31', 72, 0]).due).toBe('2027-01-01');
  });
  it('does not push the date out twice in one day', () => {
    const x = play(['2026-12-22', 72, 2], ['2026-12-22', 76, 2]);
    expect(x.gap).toBe(3);
    expect(x.next).toBe(80);
    expect(play(['2026-12-22', 72, 2], ['2026-12-22', 76, 0]).due).toBe('2026-12-23');
  });
  it('knows the best, the gain and a new best', () => {
    const x = play(['2026-12-20', 72, 1], ['2026-12-21', 72, 2], ['2026-12-22', 76, 2]);
    expect(bestTempo(x)).toBe(76);
    expect(gainOf(x)).toEqual({ from: 72, to: 76, done: false });
    expect(isNewBest(x)).toBe(true);
    expect(feelWords(x)).toBe('Your best yet: 76. Next time: 80.');
    expect(isNewBest(play(['2026-12-20', 80, 2], ['2026-12-21', 76, 2]))).toBe(false);
    expect(gainOf(play(['2026-12-20', 72, 2]))).toBeNull();
  });
  it('lists what is due for this instrument, longest overdue first', () => {
    const a = { ...play(['2026-12-10', 72, 1]), id: 'a' };
    const b = { ...play(['2026-12-01', 72, 1]), id: 'b' };
    const c = { ...a, id: 'c', inst: 'piano' };
    const d = { ...play(['2026-12-22', 72, 2]), id: 'd' };
    expect(dueItems([a, b, c, d], 'clarinet', '2026-12-22').map((x) => x.id)).toEqual(['b', 'a']);
  });
});

const input = (inst: PlanInst, over: Partial<PlanInput> = {}): PlanInput => ({ inst, readsInC: false, items: [], today: '2026-12-22', date: new Date(2026, 11, 22), level: 1, songs: ['autumn-leaves'], ...over });
const textOf = (id: string) => PRESETS.find((x) => x.id === id)?.text ?? sightById(id, 'bb')?.text;
const INSTS: PlanInst[] = INSTRUMENT_ORDER;

describe('the ten-day course', () => {
  it('has five playable steps every day, each with a different id, on every instrument', () => {
    for (const inst of INSTS)
      for (let day = 1; day <= COURSE_DAYS; day++) {
        const plan = coursePlan(day, input(inst));
        expect(plan.steps.map((s) => s.kind)).toEqual(['warm', 'learn', 'alone', 'tune', 'jam']);
        expect(new Set(plan.steps.map((s) => s.id)).size, `day ${day}`).toBe(5);
        expect(planMinutes(plan)).toBe(10);
        for (const s of plan.steps) {
          if (s.ref.kind === 'drill') expect(MATERIALS.some((m) => s.ref.kind === 'drill' && m.id === s.ref.drill.material)).toBe(true);
          else expect(textOf(s.ref.id), `${inst} day ${day} ${s.ref.id}`).toBeTruthy();
        }
      }
  });
  it('keeps every tune in the instrument’s own comfortable place, with nothing moved', () => {
    for (const inst of INSTS) {
      const { hard } = soundingReach(INSTRUMENTS[inst]);
      for (let day = 1; day <= COURSE_DAYS; day++)
        for (const s of coursePlan(day, input(inst)).steps) {
          if (s.ref.kind !== 'song' || s.kind === 'jam') continue;
          expect(s.ref.keyShift).toBe(0);
          for (const n of parseChart(sightById(s.ref.id, 'bb', inst)!.text).chart.melody) {
            expect(n.midi, `${inst} ${s.ref.id}`).toBeGreaterThanOrEqual(hard[0]);
            expect(n.midi, `${inst} ${s.ref.id}`).toBeLessThanOrEqual(hard[1]);
          }
        }
    }
  });
  it('starts sax, flute and guitar on B A G, and warms up in the same place as the tune', () => {
    for (const inst of INSTS) {
      const [warm, learn] = coursePlan(1, input(inst)).steps;
      const read = parseChart(sightById((learn.ref as { id: string }).id, 'bb', inst)!.text).chart.melody.map((n) => n.midi + INSTRUMENTS[inst].transpose);
      expect(read.slice(0, 3), inst).toEqual([4, 2, 0].map((x) => x + REACH[inst].home));
      expect(warm.ref.kind === 'drill' && warm.ref.drill.start, inst).toBe(REACH[inst].home);
    }
    expect(['alto-sax', 'tenor-sax', 'flute', 'guitar'].map((i) => REACH[i as PlanInst].home)).toEqual([67, 67, 67, 67]);
  });
  it('puts right pieces saved when lessons were still moved between keys', () => {
    const old: Ref = { kind: 'song', id: 'sr-mary-lamb', keyShift: -3, loop: null };
    expect(currentRef('guitar', old)).toMatchObject({ keyShift: 0 });
    expect(currentRef('clarinet', old)).toBe(old);
    expect(currentRef('guitar', { ...old, id: 'autumn-leaves' })).toMatchObject({ keyShift: -3 });
  });
  it('takes help away and never puts it back', () => {
    const order = { names: 0, colour: 1, plain: 2 };
    const h = Array.from({ length: COURSE_DAYS }, (_, i) => order[coursePlan(i + 1, input('piano')).steps[0].help!]);
    expect(h).toEqual([...h].sort());
    expect(h[0]).toBe(0);
    expect(h.at(-1)).toBe(2);
  });
  it('carries on at the tempo a tune had reached', () => {
    const r: Ref = { kind: 'song', id: 'sr-hot-cross-buns', keyShift: 0, loop: null };
    const item = { ...play(['2026-12-20', 70, 2]), ref: r, id: refId('clarinet', r) };
    expect(coursePlan(4, input('clarinet', { items: [item] })).steps[1].tempo).toBe(item.next);
  });
});

describe('the everyday plan', () => {
  it('brings back what is due, else gives something new to read', () => {
    const item = play(['2026-12-10', 72, 1]);
    expect(everydayPlan(input('clarinet', { items: [item] })).steps[1]).toMatchObject({ kind: 'back', title: 'Mary', tempo: 72 });
    const fresh = everydayPlan(input('clarinet')).steps[1];
    expect(fresh.kind).toBe('learn');
    expect(fresh.ref.kind === 'song' && textOf(fresh.ref.id)).toBeTruthy();
  });
  it('moves to a scale not played yet', () => {
    const first = everydayPlan(input('guitar')).steps[0].ref;
    const item: Item = { ...play(['2026-12-21', 72, 2]), inst: 'guitar', ref: first, id: refId('guitar', first) };
    expect(refId('guitar', everydayPlan(input('guitar', { items: [item] })).steps[0].ref)).not.toBe(item.id);
  });
  it('starts a clarinet read in C on the same fingering', () => {
    const s = everydayPlan(input('clarinet', { readsInC: true })).steps[0].ref;
    expect(s.kind === 'drill' && s.drill.tonicPc).toBe(10);
  });
});

describe('a plan that fills ten minutes', () => {
  const size = (ref: Ref) => {
    if (ref.kind === 'drill') return { beats: 32, tempo: 72 };
    const { chart } = parseChart(textOf(ref.id)!);
    return { beats: totalBeats(chart), tempo: chart.tempo };
  };
  const mins = (p: Plan) => p.steps.reduce((n, s) => n + (s.times * size(s.ref).beats) / (s.tempo ?? size(s.ref).tempo), 0);
  const tunes = PRESETS.filter((x) => x.text.includes('\n>')).map((x) => x.id);
  it('really lasts 7 to 14 minutes, whatever the day, level or instrument', { timeout: 30000 }, () => {
    for (const inst of INSTS) {
      for (let day = 1; day <= COURSE_DAYS; day++) expect(mins(coursePlan(day, input(inst, { size }))), `${inst} day ${day}`).toBeGreaterThan(7);
      for (const level of [1, 3, 5]) for (let d = 1; d <= 28; d++) {
        const m = mins(everydayPlan(input(inst, { size, tunes, level, date: new Date(2026, 1, d) })));
        expect(m, `${inst} ${level} ${d}`).toBeGreaterThan(7);
        expect(m, `${inst} ${level} ${d}`).toBeLessThan(14);
      }
    }
  });
  it('gives a different tune on different days', () => {
    const ids = Array.from({ length: 7 }, (_, d) => everydayPlan(input('flute', { size, tunes, date: new Date(2026, 1, d + 1) })).steps.find((s) => s.kind === 'tune')!.id);
    expect(new Set(ids).size).toBeGreaterThan(5);
  });
});

describe('fitLine', () => {
  const l = (...m: number[]) => m.map((midi, i) => ({ start: i, beats: 1, midi }));
  it('moves a line by whole octaves into range, and leaves one that fits', () => {
    expect(fitLine(l(58, 65), [28, 43]).map((n) => n.midi)).toEqual([34, 41]);
    const ok = l(60, 67);
    expect(fitLine(ok, [60, 84])).toEqual(ok);
    expect(fitLine([], [60, 84])).toEqual([]);
  });
  it('would rather leave the comfortable part than the instrument', () => {
    // two octaves lower is where a bass likes to be, but the low note isn't there
    expect(fitLine(l(48, 65), [28, 58], [28, 45]).map((n) => n.midi)).toEqual([36, 53]);
  });
  it('brings in a note that no octave fits', () => {
    expect(fitLine(l(50, 60, 86), [54, 80]).every((n) => n.midi >= 54 && n.midi <= 80)).toBe(true);
  });
});
