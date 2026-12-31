import { describe, expect, it } from 'vitest';
import { PRESETS } from '../src/data/presets';
import { SOLO_GROOVE, SOLO_IDS, SOLOS } from '../src/data/solos';
import { grooveById } from '../src/audio/grooves';
import { instrumentDef } from '../src/instruments/defs';
import { soundingReach } from '../src/instruments/ranges';
import { parseChart, totalBeats } from '../src/theory/chart';
import { hardness } from '../src/theory/ease';

const barsOf = (text: string, mark: RegExp) => text.split('\n').filter((l) => mark.test(l)).reduce((n, l) => n + l.replace(/^(>|\[[^\]]+\])\s*/, '').split('|').map((x) => x.trim()).filter(Boolean).length, 0);

describe('solos to learn', () => {
  const { comfort } = soundingReach(instrumentDef('clarinet', 'bb'));
  for (const s of SOLOS) {
    const { chart, warnings } = parseChart(s.text);
    it(`${chart.title}: reads cleanly, a bar of solo for every bar of chords`, () => {
      expect(warnings).toEqual([]);
      expect(barsOf(s.text, /^>/)).toBe(chart.bars.length);
      expect(barsOf(s.text, /^(\||\[)/)).toBe(chart.bars.length);
      expect(chart.bars.length % 4).toBe(0);
      const last = chart.melody.at(-1)!;
      expect(last.start + last.beats).toBeLessThanOrEqual(totalBeats(chart) + 1e-6);
    });
    it(`${chart.title}: is comfortable on a clarinet where it is written`, () => {
      for (const n of chart.melody) {
        expect(n.midi).toBeGreaterThanOrEqual(comfort[0]);
        expect(n.midi).toBeLessThanOrEqual(comfort[1]);
      }
    });
  }
  it('is in the song list, with something for a newer player', () => {
    for (const id of SOLO_IDS) expect(PRESETS.some((p) => p.id === id)).toBe(true);
    expect(SOLOS.some((s) => hardness(parseChart(s.text).chart) < 3)).toBe(true);
  });
  it('names drums that exist', () => {
    for (const [id, g] of Object.entries(SOLO_GROOVE)) {
      expect(SOLO_IDS.has(id)).toBe(true);
      expect(grooveById(g)).toBeDefined();
    }
  });
});
