import { describe, expect, it } from 'vitest';
import { compVoicing, eventsForStep } from '../src/audio/patterns';
import { beatAtVideoTime, parseYouTubeId, tempoFromTaps } from '../src/audio/youtube';
import { parseChart } from '../src/theory/chart';
import { parseChord } from '../src/theory/chords';
import { PRESETS } from '../src/data/presets';

const pc = (m: number) => ((m % 12) + 12) % 12;

describe('band patterns', () => {
  it('bass plays the root on beat 1 of every chord, in every style and preset', () => {
    for (const preset of PRESETS) {
      const { chart } = parseChart(preset.text);
      for (const style of ['swing', 'shuffle', 'straight', 'bossa'] as const) {
        chart.bars.forEach((bar, b) => {
          const symbol = bar.spans[0].symbol!;
          const ev = eventsForStep(chart, style, b * chart.beatsPerBar * 2);
          expect(ev.bass, `${preset.id}/${style} bar ${b + 1}`).toBeDefined();
          expect(pc(ev.bass!.midi), `${preset.id}/${style} bar ${b + 1}`).toBe(parseChord(symbol)!.rootPc);
        });
      }
    }
  });

  it('walking bass approaches the next root by a semitone', () => {
    const { chart } = parseChart('| C7 | F7 | C7 | G7 |');
    const beat4 = eventsForStep(chart, 'swing', 6).bass!.midi; // beat 4 of bar 1
    const next = eventsForStep(chart, 'swing', 8).bass!.midi; // beat 1 of bar 2
    expect(Math.abs(next - beat4)).toBe(1);
  });

  it('bass stays in a bass register and comping stays mid-keyboard', () => {
    const { chart } = parseChart(PRESETS.find((p) => p.id === 'jazz-blues-f')!.text);
    for (let step = 0; step < chart.bars.length * 8; step++) {
      const ev = eventsForStep(chart, 'swing', step);
      if (ev.bass) {
        expect(ev.bass.midi).toBeGreaterThanOrEqual(31);
        expect(ev.bass.midi).toBeLessThanOrEqual(58);
      }
      ev.chord?.midis.forEach((m) => {
        expect(m).toBeGreaterThanOrEqual(53);
        expect(m).toBeLessThanOrEqual(64);
      });
    }
  });

  it('comp voicings contain the 3rd and 7th', () => {
    expect(compVoicing(parseChord('Dm7')!).map(pc).sort((a, b) => a - b)).toEqual([0, 5, 9]); // C F A
    expect(compVoicing(parseChord('G7')!).map(pc)).toContain(11); // B
    expect(compVoicing(parseChord('G7')!).map(pc)).toContain(5); // F
    expect(compVoicing(parseChord('C')!).map(pc).sort((a, b) => a - b)).toEqual([0, 4, 7]);
  });

  it('is silent (drums only) on N.C. bars and loops past the end', () => {
    const { chart } = parseChart('| C | N.C. |');
    expect(eventsForStep(chart, 'straight', 8).bass).toBeUndefined();
    expect(eventsForStep(chart, 'straight', 8).kick).toBeDefined();
    expect(eventsForStep(chart, 'straight', 16)).toEqual(eventsForStep(chart, 'straight', 0));
  });
});

describe('youtube helpers', () => {
  it('extracts video ids from the usual URL shapes', () => {
    const id = 'dQw4w9WgXcQ';
    for (const url of [
      id,
      `https://www.youtube.com/watch?v=${id}`,
      `https://youtu.be/${id}?t=30`,
      `https://m.youtube.com/watch?feature=share&v=${id}`,
      `https://www.youtube.com/embed/${id}`,
      `https://www.youtube.com/shorts/${id}`,
      `youtube.com/watch?v=${id}&list=abc`,
      `https://music.youtube.com/watch?v=${id}`,
    ]) {
      expect(parseYouTubeId(url), url).toBe(id);
    }
    expect(parseYouTubeId('https://example.com/watch?v=' + id)).toBeNull();
    expect(parseYouTubeId('not a link')).toBeNull();
  });

  it('maps video time to beats', () => {
    expect(beatAtVideoTime(10, 120, 10)).toBe(0);
    expect(beatAtVideoTime(12, 120, 10)).toBe(4); // one 4/4 bar later at 120 bpm
    expect(beatAtVideoTime(9, 120, 10)).toBe(-2);
  });

  it('derives tempo from taps', () => {
    expect(tempoFromTaps([0, 500, 1000, 1500])).toBe(120);
    expect(tempoFromTaps([0, 500])).toBeNull();
  });
});
