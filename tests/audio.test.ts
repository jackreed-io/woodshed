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
        expect(m).toBeGreaterThanOrEqual(48);
        expect(m).toBeLessThanOrEqual(74);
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

describe('a more musical band', () => {
  const { chart } = parseChart('key: C\n| Dm7 | G7 | Cmaj7 | Cmaj7 |\n| Dm7 | G7 | Cmaj7 | A7 |');

  it('walking bass moves mostly by step and skip, never by huge leaps', () => {
    const notes: number[] = [];
    for (let step = 0; step < chart.bars.length * 8; step += 2) notes.push(eventsForStep(chart, 'swing', step).bass!.midi);
    const leaps = notes.slice(1).map((m, i) => Math.abs(m - notes[i]));
    expect(Math.max(...leaps)).toBeLessThanOrEqual(12);
    expect(leaps.filter((l) => l <= 5).length / leaps.length).toBeGreaterThan(0.7);
  });

  it('swing comping uses voice-led rootless voicings and varies bar to bar', () => {
    const hits = (bar: number) => [0, 1, 2, 3, 4, 5, 6, 7].filter((i) => eventsForStep(chart, 'swing', bar * 8 + i).chord);
    const shapes = new Set([0, 1, 2, 3].map((b) => hits(b).join(',')));
    expect(shapes.size).toBeGreaterThanOrEqual(3);
    const voicing = (bar: number) => {
      const i = [0, 1, 2, 3, 4, 5, 6].find((k) => eventsForStep(chart, 'swing', bar * 8 + k).chord)!;
      return eventsForStep(chart, 'swing', bar * 8 + i).chord!.midis;
    };
    expect(voicing(0)).toHaveLength(4);
    // Dm7 → G7: the hands barely move
    const moved = voicing(0).reduce((sum, m, i) => sum + Math.abs(m - voicing(1)[i]), 0);
    expect(moved).toBeLessThanOrEqual(4);
  });

  it('ride on every beat with the hi-hat on 2 and 4', () => {
    for (let i = 0; i < 8; i++) {
      const ev = eventsForStep(chart, 'swing', 8 + i);
      if (i % 2 === 0) expect(ev.ride).toBeGreaterThan(0);
      expect(Boolean(ev.hatFoot)).toBe(i === 2 || i === 6);
    }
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

describe('ballad feel', () => {
  const { chart } = parseChart('key: C\nstyle: ballad\n| Dm7 | G7 | Cmaj7 | Cmaj7 |');
  it('bass plays in two, the piano lets chords ring, drums stay out of the way', () => {
    const bar = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => eventsForStep(chart, 'ballad', i));
    expect(bar.map((e) => (e.bass ? 1 : 0))).toEqual([1, 0, 0, 0, 1, 0, 0, 0]);
    expect(bar[0].chord!.beats).toBeGreaterThan(3.5);
    expect(bar.every((e) => !e.kick && !e.snare)).toBe(true);
    expect(pc(bar[0].bass!.midi)).toBe(2);
    // beat 3 of the G7 bar steps into C
    const into = eventsForStep(chart, 'ballad', 12).bass!.midi;
    const next = eventsForStep(chart, 'ballad', 16).bass!.midi;
    expect(Math.abs(next - into)).toBeLessThanOrEqual(2);
  });
});
