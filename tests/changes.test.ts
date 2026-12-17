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

import { nextInRotation } from '../src/theory/changes';
describe('rotating through substitutions', () => {
  const p = PROGRESSIONS[0];
  it('goes through all versions in turn, or just the chosen ones', () => {
    expect(nextInRotation(p, 'plain', undefined, {})).toBe('six7');
    expect(nextInRotation(p, 'backdoor', undefined, {})).toBe('plain');
    expect(nextInRotation(p, 'tritone', undefined, { ids: ['tritone', 'dim'] })).toBe('dim');
    expect(nextInRotation(p, 'dim', undefined, { ids: ['tritone', 'dim'] })).toBe('tritone');
    expect(nextInRotation(p, 'plain', undefined, { ids: ['tritone', 'dim'] })).toBe('tritone');
  });
  it('can put the plain version between each substitution, and carries on from the last one', () => {
    const r = { ids: ['tritone', 'dim', 'backdoor'], plainBetween: true };
    expect(nextInRotation(p, 'tritone', 'tritone', r)).toBe('plain');
    expect(nextInRotation(p, 'plain', 'tritone', r)).toBe('dim');
    expect(nextInRotation(p, 'plain', 'backdoor', r)).toBe('tritone');
  });
  it('shuffles without playing the same one twice running', () => {
    const r = { ids: ['tritone', 'dim'], shuffle: true };
    for (let k = 0; k < 20; k++) expect(nextInRotation(p, 'tritone', undefined, r, () => k / 20)).toBe('dim');
    const seen = new Set(Array.from({ length: 40 }, (_, k) => nextInRotation(p, 'plain', undefined, { shuffle: true }, () => (k * 0.137) % 1)));
    expect(seen.size).toBeGreaterThan(4);
    expect(seen.has('plain')).toBe(false);
  });
});
