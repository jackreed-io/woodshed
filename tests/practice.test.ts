import { describe, expect, it } from 'vitest';
import { PATTERNS, PracticeChord, practiceLine } from '../src/theory/practice';

// C7 then F7, chord tones and scales across two and a bit octaves from C3
const span = (pcs: number[], lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, k) => lo + k).filter((m) => pcs.includes(m % 12));
const chord = (start: number, rootPc: number, tones: number[], scale: number[], material = tones): PracticeChord => ({ start, beats: 4, rootPc, pool: span(material, 48, 76), chordPool: span(tones, 48, 76), scalePool: span(scale, 48, 76) });
const C7 = chord(0, 0, [0, 4, 7, 10], [0, 2, 4, 5, 7, 9, 10]);
const F7 = chord(4, 5, [5, 9, 0, 3], [5, 7, 9, 10, 0, 2, 3]);
const line = (id: Parameters<typeof practiceLine>[1], chords = [C7, F7], per = 0.5) => practiceLine(chords, id, per);
const midis = (id: Parameters<typeof practiceLine>[1], i = 0) => line(id).filter((n) => n.chord === i).map((n) => n.midi);

describe('practice patterns', () => {
  it('every pattern fills each chord with the right number of notes, in time', () => {
    for (const p of PATTERNS) {
      const notes = line(p.id);
      const perChord = p.id === 'guide' ? 2 : 8;
      expect(notes.filter((n) => n.chord === 0), p.id).toHaveLength(perChord);
      expect(notes.filter((n) => n.chord === 1), p.id).toHaveLength(perChord);
      expect(notes[0].start, p.id).toBe(0);
      expect(notes.find((n) => n.chord === 1)!.start, p.id).toBe(4);
    }
  });
  it('is rated from 1 to 5, easiest first', () => {
    const levels = PATTERNS.map((p) => p.level);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
    expect(Math.min(...levels)).toBe(1);
    expect(Math.max(...levels)).toBe(5);
  });
  it('one octave: root up to the next root and back', () => {
    expect(midis('upDown')).toEqual([48, 52, 55, 58, 60, 58, 55, 52]);
  });
  it('up starts on the root and only climbs; down starts on the top root and only falls', () => {
    const up = midis('up');
    expect(up[0] % 12).toBe(0);
    for (let i = 1; i < up.length; i++) expect(up[i]).toBeGreaterThan(up[i - 1]);
    const down = midis('down', 1);
    expect(down[0] % 12).toBe(5);
    for (let i = 1; i < 6; i++) expect(down[i]).toBeLessThan(down[i - 1]);
  });
  it('two octaves goes on past the first octave', () => {
    const two = line('twoOctaves', [C7], 0.5);
    expect(Math.max(...two.map((n) => n.midi)) - two[0].midi).toBeGreaterThan(12);
  });
  it('alternates direction chord by chord', () => {
    expect(midis('alternate', 0)[1]).toBeGreaterThan(midis('alternate', 0)[0]);
    expect(midis('alternate', 1)[1]).toBeLessThan(midis('alternate', 1)[0]);
  });
  it('starts each chord on the next chord tone: root, then 3rd', () => {
    expect(midis('inversions', 0)[0] % 12).toBe(0);
    expect(midis('inversions', 1)[0] % 12).toBe(9); // the 3rd of F7
  });
  it('the 1-2-3-5 cell comes from the scale even when arpeggios are chosen', () => {
    expect(midis('climber').slice(0, 4)).toEqual([48, 50, 52, 55]);
    expect(midis('climber').slice(4, 8)).toEqual([52, 53, 55, 58]);
  });
  it('arpeggio up, scale down: chord tones rising, then scale steps falling', () => {
    const m = midis('upScaleDown');
    expect(m.slice(0, 4)).toEqual([48, 52, 55, 58]);
    for (let i = 5; i < m.length; i++) expect(m[i]).toBeLessThan(m[i - 1]);
    expect(m[4]).toBeLessThan(58);
  });
  it('approach notes sit a half step under each chord tone', () => {
    const m = midis('approach');
    for (let i = 0; i < m.length; i += 2) {
      expect(m[i + 1] - m[i]).toBe(1);
      expect([0, 4, 7, 10]).toContain(m[i + 1] % 12);
    }
  });
  it('3rds and 7ths only plays just those notes', () => {
    for (const n of line('guide')) expect(n.chord === 0 ? [4, 10] : [9, 3]).toContain(n.midi % 12);
  });
  it('never restart: the line crosses the chord change by a step, not a leap', () => {
    const notes = line('flow');
    const lastOfFirst = notes.filter((n) => n.chord === 0).pop()!.midi;
    expect(Math.abs(notes.find((n) => n.chord === 1)!.midi - lastOfFirst)).toBeLessThanOrEqual(4);
  });
  it('triplets fit three notes to a beat', () => {
    expect(practiceLine([C7], 'up', 1 / 3)).toHaveLength(12);
  });
});
