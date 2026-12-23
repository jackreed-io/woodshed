import { describe, expect, it } from 'vitest';
import { PRESETS } from '../src/data/presets';
import { TUNES } from '../src/data/tunes';
import { parseChart, totalBeats } from '../src/theory/chart';
import { parseChord } from '../src/theory/chords';
import { mod12, pcOf } from '../src/theory/keys';

describe('the tunes everyone knows', () => {
  for (const t of TUNES) {
    const { chart, warnings } = parseChart(t.text);
    it(`${chart.title}: reads cleanly, with a bar of tune for every bar of chords`, () => {
      expect(warnings).toEqual([]);
      const bars = (mark: RegExp) => t.text.split('\n').filter((l) => mark.test(l)).reduce((n, l) => n + l.replace(/^>\s*/, '').split('|').map((x) => x.trim()).filter(Boolean).length, 0);
      expect(bars(/^>/)).toBe(chart.bars.length);
      expect(bars(/^\|/)).toBe(chart.bars.length);
      for (const n of chart.melody) expect(n.start + n.beats).toBeLessThanOrEqual(totalBeats(chart) + 1e-6);
    });
    it(`${chart.title}: sits low on a clarinet and ends on the home note`, () => {
      for (const n of chart.melody) {
        expect(n.midi).toBeGreaterThanOrEqual(50);
        expect(n.midi).toBeLessThanOrEqual(77);
      }
      expect(mod12(chart.melody.at(-1)!.midi)).toBe(pcOf(chart.key.tonic));
    });
    // (not every time: Happy Birthday leans on passing notes)
    it(`${chart.title}: the tune lands on the chords`, () => {
      const first = chart.bars.map((b, i) => ({ sym: b.spans[0].symbol, note: chart.melody.find((n) => Math.abs(n.start - i * chart.beatsPerBar) < 1e-6) })).filter((x) => x.sym && x.note);
      const fits = first.filter((x) => {
        const c = parseChord(x.sym!)!;
        return c.notes.some((name) => pcOf(name) === mod12(x.note!.midi));
      });
      expect(fits.length / first.length).toBeGreaterThanOrEqual(0.6);
    });
  }
  it('has no two songs with the same id', () => {
    expect(new Set(PRESETS.map((x) => x.id)).size).toBe(PRESETS.length);
  });
});
