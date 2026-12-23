import { describe, expect, it } from 'vitest';
import { guitarShape, guitarStrum } from '../src/audio/guitarComp';
import { parseChart, StyleId } from '../src/theory/chart';

const { chart } = parseChart('title: Late set\nkey: F\ntempo: 96\nstyle: ballad\n| Fmaj9 | Dm9 | Gm9 | C13 F6 |');

describe('the guitar in the band', () => {
  it('plays root, 3rd and 7th shapes', () => {
    for (const [symbol, want] of [['Dm9', [2, 5, 0]], ['C13', [0, 4, 10]], ['Fmaj9', [5, 9, 4]]] as const) {
      const pcs = guitarShape(symbol).map((m) => m % 12);
      expect([...pcs].sort()).toEqual([...want].sort());
      expect(guitarShape(symbol)[0] % 12).toBe(want[0]); // root at the bottom
    }
  });
  it('plays something in every bar of every feel, never past the chord', () => {
    for (const style of ['ballad', 'swing', 'bossa', 'shuffle', 'straight'] as StyleId[])
      chart.bars.forEach((bar, b) => {
        const hits = Array.from({ length: 8 }, (_, i) => guitarStrum(chart, style, b * 8 + i));
        expect(hits.some(Boolean), `${style} bar ${b + 1}`).toBe(true);
        hits.forEach((h) => h && expect(h.midis.length).toBeGreaterThan(1));
        void bar;
      });
  });
  it('strikes the new chord when it changes inside a bar', () => {
    expect(guitarStrum(chart, 'ballad', 3 * 8 + 4)!.midis[0] % 12).toBe(5);
  });
  it('answers something for chords with no shape in the book', () => {
    for (const s of ['Csus4', 'Bdim', 'C+', 'F6', 'G']) expect(guitarShape(s).length, s).toBeGreaterThan(1);
  });
});
