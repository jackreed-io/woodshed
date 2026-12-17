import { describe, expect, it } from 'vitest';
import { parseChart } from '../src/theory/chart';
import { changesChart, changesOf, explain, PROGRESSIONS, rootName } from '../src/theory/changes';

describe('the changes lab', () => {
  it('every progression and version makes a clean chart in every key', () => {
    for (const tonic of ['C', 'F', 'Bb', 'Eb', 'G', 'D', 'A', 'E', 'Ab', 'Db', 'F#', 'B'])
      for (const p of PROGRESSIONS)
        for (const v of p.variations) {
          const { chart, warnings } = parseChart(changesChart(p.id, v.id, tonic));
          expect(warnings, `${tonic} ${p.id} ${v.id}`).toEqual([]);
          expect(chart.bars.length % 4, `${p.id} ${v.id}`).toBe(p.id === 'threeSix' ? 2 : 0);
          expect(chart.bars.every((b) => b.spans.every((s) => s.symbol)), `${tonic} ${p.id} ${v.id}`).toBe(true);
        }
  });
  it('spells the tritone sub with a flat root, and the passing diminished with a sharp', () => {
    expect(changesChart('turnaround', 'tritone', 'C')).toContain('| Cmaj7 | A7 | Dm7 | Db7 |');
    expect(changesChart('turnaround', 'dim', 'C')).toContain('C#dim7');
    expect(changesChart('turnaround', 'backdoor', 'C')).toContain('| Cmaj7 | Am7 | Fm7 | Bb7 |');
    expect(rootName('F#', '1A')).toBe('G');
    expect(changesChart('twoFiveOne', 'plain', 'Bb')).toContain('| Cm7 | F7 | Bbmaj7 | % |');
  });
  it('knows which version a chart came from, and explains it with the right chord names', () => {
    const found = changesOf(changesChart('twoFiveOne', 'tritone', 'F'));
    expect(found?.variation.id).toBe('tritone');
    expect(explain(found!.variation, 'F')).toContain('C7 becomes Gb7');
    expect(changesOf('title: Something else')).toBeUndefined();
  });
});
