import { describe, expect, it } from 'vitest';
import { PRESETS } from '../src/data/presets';
import { parseChart } from '../src/theory/chart';
import { parseChord } from '../src/theory/chords';
import { easeLine, easesFor, hardness, nearestEase } from '../src/theory/ease';

const chartOf = (id: string) => parseChart(PRESETS.find((p) => p.id === id)!.text).chart;
const song = (melody: string, time = '4/4', chords = '| C | G7 |') => parseChart(`title: T\nkey: C\ntime: ${time}\ntempo: 100\nstyle: straight\n${chords}\n> ${melody}`).chart;
const show = (l: { start: number; beats: number; midi: number }[]) => l.map((n) => [n.start, n.beats, n.midi]);

describe('an easier melody', () => {
  it('as written is the very same line', () => {
    const c = chartOf('soldiers-joy');
    expect(easeLine(c.melody, c, 0)).toBe(c.melody);
  });
  it('keeps the note on the beat and drops the ones between', () => {
    const c = song('[C4 D4] [E4 F4] [G4 F4] [E4 D4] | G4 . B4 . |');
    expect(show(easeLine(c.melody, c, 1))).toEqual([[0, 1, 60], [1, 1, 64], [2, 1, 67], [3, 1, 64], [4, 2, 67], [6, 2, 71]]);
    expect(show(easeLine(c.melody, c, 2))).toEqual([[0, 2, 60], [2, 2, 67], [4, 2, 67], [6, 2, 71]]);
  });
  it('keeps held notes held and rests silent', () => {
    const c = song('C4 . . [. D4] | r r E4 . |');
    expect(show(easeLine(c.melody, c, 1))).toEqual([[0, 4, 60], [6, 2, 64]]);
  });
  it('for every tune: fewer notes at each step, in order, inside the song, no pitch that was not there', () => {
    for (const p of PRESETS) {
      const c = parseChart(p.text).chart;
      if (!c.melody.length) {
        expect(easesFor(c)).toEqual([0]);
        continue;
      }
      const has = easesFor(c);
      // a slow waltz can be as plain as it gets already
      if (p.id !== 'call-you-sweetheart') expect(has.length, `${p.id} ${c.title}`).toBeGreaterThan(1);
      let last = Infinity;
      for (const e of has) {
        const l = easeLine(c.melody, c, e);
        expect(l.length, `${c.title} ${e}`).toBeLessThan(last);
        last = l.length;
        l.forEach((n, i) => {
          expect(n.beats).toBeGreaterThan(0);
          if (i) expect(n.start).toBeGreaterThanOrEqual(l[i - 1].start + l[i - 1].beats - 1e-6);
          expect(c.melody.some((m) => m.midi === n.midi && Math.abs(m.start - n.start) < Math.max(e, 0.01) + 1e-6), `${c.title} ${e} at ${n.start}`).toBe(true);
        });
        expect(l[l.length - 1].start + l[l.length - 1].beats).toBeLessThanOrEqual(c.bars.length * c.beatsPerBar + 1e-6);
      }
    }
  });
  it('leans on the chords at its simplest', () => {
    const c = chartOf('devils-dream');
    const fits = (e: 0 | 2) => {
      const l = easeLine(c.melody, c, e);
      return l.filter((n) => {
        const bar = c.bars[Math.floor(n.start / c.beatsPerBar)];
        const at = n.start % c.beatsPerBar;
        const sp = bar.spans.find((s) => at >= s.start && at < s.start + s.beats);
        return sp?.symbol && parseChord(sp.symbol)!.pcs.includes(n.midi % 12);
      }).length / l.length;
    };
    expect(fits(2)).toBeGreaterThan(fits(0));
  });
  it('falls back to a step the tune has', () => {
    expect(nearestEase(undefined, [0, 1, 2])).toBe(0);
    expect(nearestEase(1, [0, 2])).toBe(0);
    expect(nearestEase(2, [0, 1])).toBe(1);
  });
});

describe('how hard a song is', () => {
  it('ranks them the way a teacher would', () => {
    for (const id of ['boil-cabbage', 'one-chord-e', 'pop-axis', 'dorian-vamp']) expect(hardness(chartOf(id)), id).toBe(1);
    for (const id of ['devils-dream', 'fishers-hornpipe', 'arkansas-traveler', 'all-the-things']) expect(hardness(chartOf(id)), id).toBe(3);
  });
  it('spreads the songs over all three', () => {
    const n = [0, 0, 0, 0];
    for (const p of PRESETS) n[hardness(parseChart(p.text).chart)]++;
    for (const h of [1, 2, 3]) expect(n[h]).toBeGreaterThan(10);
  });
});
