import { describe, expect, it } from 'vitest';
import { keyChoices, nearestShift, sliceChart, transposeChart } from '../src/theory/arrange';
import { parseChart } from '../src/theory/chart';

const chart = parseChart('title: Test\nkey: F\n| Fmaj7 | Gm7 C7 | Am7 D7b9 | Gm7 C7 |\n> F4 A4 C5 . | D5 . C5 . | E5 . . . | r . . . |').chart;

describe('playing a chart in another key', () => {
  it('moves the key, every chord and the melody together', () => {
    const up = transposeChart(chart, 2); // F → G
    expect(up.key.tonic).toBe('G');
    expect(up.bars.map((b) => b.spans.map((s) => s.symbol).join(' '))).toEqual(['Gmaj7', 'Am7 D7', 'Bm7 E7b9', 'Am7 D7']);
    expect(up.melody.map((n) => n.midi)).toEqual(chart.melody.map((n) => n.midi + 2));
    expect(up.bars[1].key.tonic).toBe('G');
  });
  it('spells flat keys with flats', () => {
    const eb = transposeChart(chart, -2); // F → E♭
    expect(eb.key.tonic).toBe('Eb');
    expect(eb.bars[1].spans.map((s) => s.symbol)).toEqual(['Fm7', 'Bb7']);
  });
  it('goes the short way round, so the tune never leaps most of an octave', () => {
    expect(nearestShift(7)).toBe(-5);
    expect(nearestShift(6)).toBe(6);
    expect(nearestShift(-1)).toBe(-1);
    expect(transposeChart(chart, 7).melody[0].midi).toBe(chart.melody[0].midi - 5);
  });
  it('gives the chart back untouched for no shift, or a whole octave', () => {
    expect(transposeChart(chart, 0)).toBe(chart);
    expect(transposeChart(chart, 12)).toBe(chart);
  });
  it('offers all twelve keys and marks the original', () => {
    const c = keyChoices(chart.key);
    expect(c).toHaveLength(12);
    expect(c.filter((k) => k.original).map((k) => k.label)).toEqual(['F major']);
    expect(new Set(c.map((k) => k.shift)).size).toBe(12);
    for (const k of c) expect(transposeChart(chart, k.shift).key.tonic.replace('b', '♭').replace('#', '♯')).toBe(k.label.split(' ')[0]);
  });
});

describe('looping part of a chart', () => {
  it('keeps just the chosen bars and the melody inside them, moved to the start', () => {
    const s = sliceChart(chart, 1, 2);
    expect(s.bars.map((b) => b.spans[0].symbol)).toEqual(['Gm7', 'Am7']);
    expect(s.melody.map((n) => n.start)).toEqual([0, 2, 4]);
    expect(s.melody[0].midi).toBe(74);
  });
  it('ignores a range that is the whole tune, and tidies a backwards or oversized one', () => {
    expect(sliceChart(chart, 0, 3)).toBe(chart);
    expect(sliceChart(chart, 3, 2).bars).toHaveLength(2);
    expect(sliceChart(chart, 2, 99).bars).toHaveLength(2);
  });
});
