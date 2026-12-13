import { describe, expect, it } from 'vitest';
import { parseChart } from '../src/theory/chart';
import { echoLine, pentatonic } from '../src/theory/echo';
import { PARTS, partDef } from '../src/instruments/parts';
import { jamChords } from '../src/theory/jam';

const chart = parseChart('key: Bb\n' + '| Bb | Gm7 | Cm7 | F7 |\n'.repeat(8)).chart; // 32 bars

describe('echo: call and response', () => {
  it('pentatonic notes of a key', () => {
    expect(pentatonic('C', 'major', 60, 72)).toEqual([60, 62, 64, 67, 69, 72]);
    expect(pentatonic('A', 'minor', 57, 69)).toEqual([57, 60, 62, 64, 67, 69]);
  });

  it('every answer is its call two bars later, and each phrase comes three times: showing, faint, from memory', () => {
    for (const level of [1, 2, 3] as const) {
      const line = echoLine(chart, level, 55, 75);
      const calls = line.filter((n) => n.role === 'call');
      const answers = line.filter((n) => n.role === 'answer');
      expect(answers).toHaveLength(calls.length);
      calls.forEach((c, i) => {
        expect(answers[i].start).toBe(c.start + 8);
        expect(answers[i].midi).toBe(c.midi);
      });
      // 32 bars = 8 groups of 4: phrases 0,0,0,1,1,1,2,2
      expect([...new Set(calls.map((c) => `${c.phrase}:${c.stage}`))]).toEqual(['0:0', '0:1', '0:2', '1:0', '1:1', '1:2', '2:0', '2:1']);
      // the three times through a phrase are the same notes
      const notesOf = (phrase: number, stage: number) => calls.filter((c) => c.phrase === phrase && c.stage === stage).map((c) => [c.start % 16, c.midi]);
      expect(notesOf(0, 1)).toEqual(notesOf(0, 0));
      expect(notesOf(0, 2)).toEqual(notesOf(0, 0));
      // every note is in range, in the key's pentatonic, and inside its two bars
      for (const n of line) {
        expect(n.midi).toBeGreaterThanOrEqual(55);
        expect(n.midi).toBeLessThanOrEqual(75);
        expect(pentatonic('Bb', 'major', 0, 127)).toContain(n.midi);
        const groupStart = Math.floor(n.start / 16) * 16 + (n.role === 'answer' ? 8 : 0);
        expect(n.start + n.beats).toBeLessThanOrEqual(groupStart + 8 + 1e-9);
      }
    }
  });

  it('easy phrases are shorter than hard ones, and the same song gives the same phrases', () => {
    const count = (level: 1 | 2 | 3) => echoLine(chart, level, 55, 75).filter((n) => n.role === 'call' && n.stage === 0).length;
    expect(count(1)).toBeLessThan(count(3));
    expect(echoLine(chart, 2, 55, 75)).toEqual(echoLine(chart, 2, 55, 75));
  });

  it('works in 3/4', () => {
    const waltz = parseChart('time: 3/4\nkey: F\n' + '| F | C7 | C7 | F |\n'.repeat(3)).chart;
    const line = echoLine(waltz, 2, 60, 77);
    expect(line.length).toBeGreaterThan(0);
    for (const n of line) expect((n.start % 12) + n.beats).toBeLessThanOrEqual(12 + 1e-9);
  });
});

describe('jam room parts', () => {
  it('each part reads the chords in its own key', () => {
    const symbol = (id: string) => jamChords(chart, partDef(PARTS.find((p) => p.id === id)!))[0].symbol;
    expect(symbol('flute')).toBe('Bb');
    expect(symbol('clarinet')).toBe('C');
    expect(symbol('trumpet')).toBe('C');
    expect(symbol('alto-sax')).toBe('G');
    expect(symbol('tenor-sax')).toBe('C');
    expect(symbol('clarinet-c')).toBe('Bb');
    expect(symbol('guitar')).toBe('Bb');
  });
});
