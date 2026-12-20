import { describe, expect, it } from 'vitest';
import { locate, nextChange, parseChart, totalBeats } from '../src/theory/chart';
import { PRESETS } from '../src/data/presets';
import { parseChord } from '../src/theory/chords';
import { chordScaleFor } from '../src/theory/scales';

describe('chart parser', () => {
  it('reads headers and bars', () => {
    const { chart, warnings } = parseChart(`title: Test
key: Bb
tempo: 132
style: swing
| Bbmaj7 G7 | Cm7 F7 |
| Dm7 . . G7 | % |`);
    expect(warnings).toEqual([]);
    expect(chart.title).toBe('Test');
    expect(chart.key).toEqual({ tonic: 'Bb', mode: 'major' });
    expect(chart.tempo).toBe(132);
    expect(chart.style).toBe('swing');
    expect(chart.bars).toHaveLength(4);
    expect(chart.bars[0].spans).toEqual([
      { symbol: 'Bbmaj7', start: 0, beats: 2 },
      { symbol: 'G7', start: 2, beats: 2 },
    ]);
    expect(chart.bars[2].spans).toEqual([
      { symbol: 'Dm7', start: 0, beats: 3 },
      { symbol: 'G7', start: 3, beats: 1 },
    ]);
    expect(chart.bars[3].spans).toEqual(chart.bars[2].spans);
  });

  it('reports unreadable chords without crashing', () => {
    const { chart, warnings } = parseChart('| C | H7 | N.C. | [oops |');
    expect(chart.bars).toHaveLength(4);
    expect(chart.bars[1].spans[0].symbol).toBeNull();
    expect(chart.bars[2].spans[0].symbol).toBeNull();
    expect(warnings.length).toBe(2);
  });

  it('names sections and guesses a key when none is given', () => {
    const { chart } = parseChart('[Verse] | Am | F | C | G |\n[Chorus] | F | G | Am | Am |');
    expect(chart.bars[0].section).toBe('Verse');
    expect(chart.bars[4].section).toBe('Chorus');
    expect(chart.key).toEqual({ tonic: 'A', mode: 'minor' });
  });

  it('supports other time signatures', () => {
    const { chart } = parseChart('time: 3/4\n| C | G7 C |');
    expect(chart.beatsPerBar).toBe(3);
    expect(chart.bars[1].spans[1]).toEqual({ symbol: 'C', start: 1.5, beats: 1.5 });
  });

  it('handles an empty chart', () => {
    const { chart, warnings } = parseChart('');
    expect(chart.bars).toHaveLength(1);
    expect(warnings.length).toBe(1);
  });
});

describe('chart navigation', () => {
  const { chart } = parseChart('| F7 | Bb7 | F7 | Cm7 F7 |');

  it('locates beats and loops', () => {
    expect(totalBeats(chart)).toBe(16);
    expect(locate(chart, 0).span.symbol).toBe('F7');
    expect(locate(chart, 4.5).span.symbol).toBe('Bb7');
    expect(locate(chart, 13.9).span.symbol).toBe('Cm7');
    expect(locate(chart, 14).span.symbol).toBe('F7');
    expect(locate(chart, 16).barIndex).toBe(0);
    expect(locate(chart, 33).barIndex).toBe(0);
    expect(locate(chart, -1).barIndex).toBe(3);
  });

  it('finds the next chord change, skipping repeats and wrapping', () => {
    expect(nextChange(chart, 0, 0)).toMatchObject({ symbol: 'Bb7', barIndex: 1, beatsAway: 4 });
    // last F7 (bar 4, second half) runs into bar 1's F7, then changes to Bb7
    expect(nextChange(chart, 3, 1)).toMatchObject({ symbol: 'Bb7', barIndex: 1, beatsAway: 6 });
    const vamp = parseChart('| E7 | E7 |').chart;
    expect(nextChange(vamp, 0, 0)).toBeNull();
  });
});

describe('presets', () => {
  it('all parse cleanly', () => {
    for (const p of PRESETS) {
      const { chart, warnings } = parseChart(p.text);
      expect(warnings, p.id).toEqual([]);
      expect(chart.bars.length, p.id).toBeGreaterThanOrEqual(4);
    }
  });

  it('the five standards (v0.48) are changes only, in their usual keys and lengths', () => {
    const facts: Record<string, [string, number, string]> = {
      'autumn-leaves': ['Gm', 32, 'A A2 B C'],
      'all-the-things': ['Ab', 36, 'A A2 B A3'],
      laura: ['C', 32, 'A B A2 C'],
      misty: ['Eb', 32, 'A A2 B A3'],
      'rhythm-changes': ['Bb', 32, 'A A2 B A3'],
    };
    for (const [id, [tonic, bars, form]] of Object.entries(facts)) {
      const { chart, warnings } = parseChart(PRESETS.find((p) => p.id === id)!.text);
      expect(warnings, id).toEqual([]);
      expect(`${chart.key.tonic}${chart.key.mode === 'minor' ? 'm' : ''}`, id).toBe(tonic);
      expect(chart.bars, id).toHaveLength(bars);
      expect(chart.bars.filter((b) => b.section).map((b) => b.section).join(' '), id).toBe(form);
      expect(chart.melody, id).toEqual([]);
      for (const b of chart.bars) for (const s of b.spans) expect(parseChord(s.symbol!)?.known, `${id} ${s.symbol}`).toBe(true);
    }
  });

  it('Fazon: the 112 bars of the chord sheet, and one scale for the whole Am7–D groove', () => {
    const { chart, warnings } = parseChart(PRESETS.find((p) => p.id === 'fazon')!.text);
    expect(warnings).toEqual([]);
    expect(chart.bars).toHaveLength(112);
    expect(chart.tempo).toBe(86);
    expect(chart.melody).toEqual([]);
    const bar = (n: number) => chart.bars[n - 1].spans.map((s) => `${s.symbol ?? 'N.C.'}:${s.beats}`).join(' ');
    expect(bar(1)).toBe('Am7:3 Gmaj7:1');
    expect(bar(4)).toBe('D:1 Bm7:3');
    expect(bar(31)).toBe('E:4');
    expect(bar(87)).toBe('Am:3 A:1');
    expect(bar(104)).toBe('Asus4:2 A:2');
    expect(bar(112)).toBe('E:1 N.C.:3');
    expect(chart.bars.filter((b) => b.section).map((b) => b.section)).toEqual(['Intro', 'Groove', 'E part', 'Groove', 'E part', 'Groove', 'E part', 'Ending']);
    // written in G so that the groove is A Dorian / D Mixolydian: seven notes, the same for both chords
    const scale = (symbol: string) => chordScaleFor(parseChord(symbol)!, chart.key);
    expect(scale('Am7').label).toBe('A Dorian');
    expect(scale('D').label).toBe('D Mixolydian');
    expect([...scale('D').notes].sort()).toEqual([...scale('Am7').notes].sort());
    expect(scale('E').label).toBe('E Mixolydian');
  });
});
