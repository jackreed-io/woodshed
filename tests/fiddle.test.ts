import { firstPlayers, partOf } from '../src/instruments/parts';
import { describe, expect, it } from 'vitest';
import { FIDDLE_TUNES } from '../src/data/fiddleTunes';
import { windFingerings } from '../src/instruments/windFingerings';
import { parseChart, totalBeats } from '../src/theory/chart';
import { parseChord } from '../src/theory/chords';
import { mod12, pcOf } from '../src/theory/keys';
import { coursePlan } from '../src/theory/course';
import { sightById } from '../src/theory/sightread';

describe('fiddle tunes', () => {
  for (const t of FIDDLE_TUNES) {
    const { chart, warnings } = parseChart(t.text);
    it(`${chart.title}: 16 bars, all in first position, ending at home`, () => {
      expect(warnings).toEqual([]);
      expect([16, 17]).toContain(chart.bars.length);
      expect(chart.melody.at(-1)!.start + chart.melody.at(-1)!.beats).toBeLessThanOrEqual(totalBeats(chart));
      for (const n of chart.melody) expect(windFingerings('fiddle', n.midi), String(n.midi)).not.toHaveLength(0);
      // (Angelina Baker hangs on the 5th, which is what makes it go round)
      expect(mod12(chart.melody.at(-1)!.midi)).toBe(mod12(pcOf(chart.key.tonic) + (t.id === 'angelina-baker' ? 7 : 0)));
    });
    it(`${chart.title}: the tune sits on the chords`, () => {
      let on = 0;
      let all = 0;
      for (const n of chart.melody) {
        if (n.start % 2 > 1e-6) continue;
        const bar = Math.floor(n.start / 4);
        const spans = chart.bars[bar].spans;
        const s = spans[Math.min(spans.length - 1, Math.floor(((n.start % 4) / 4) * spans.length))].symbol;
        if (!s) continue;
        all++;
        if (parseChord(s)!.notes.some((x) => pcOf(x) === mod12(n.midi))) on++;
      }
      expect(on / all).toBeGreaterThan(0.65);
    });
  }
  it('starts a beginner on the D string, open and up', () => {
    const plan = coursePlan(1, { inst: 'fiddle', readsInC: false, items: [], today: '2026-12-24', date: new Date('2026-12-24'), level: 1, songs: [] });
    const ref = plan.steps[1].ref;
    const text = ref.kind === 'song' ? sightById(ref.id, 'c', 'fiddle')!.text : '';
    const notes = [...new Set(parseChart(text).chart.melody.map((n) => n.midi))].sort();
    expect(notes).toEqual([62, 64, 66]); // D, E, F♯
    expect(windFingerings('fiddle', 62)[0]).toMatchObject({ kind: 'violin', string: 'D', finger: 0 });
  });
});

describe('With friends', () => {
  it('opens with your own instrument, and a guitar (or a bass for a guitarist)', () => {
    expect(firstPlayers('violin').map((p) => p.part)).toEqual(['violin', 'guitar']);
    expect(firstPlayers('guitar').map((p) => p.part)).toEqual(['guitar', 'bass']);
    expect(partOf('violin').name).toBe('Fiddle');
  });
});
