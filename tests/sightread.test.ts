import { describe, expect, it } from 'vitest';
import { Note } from 'tonal';
import { parseChart } from '../src/theory/chart';
import { degreesToNotes, noteWords, SIGHT_READING, sightPieceOf, sightReading } from '../src/theory/sightread';

// A B♭ clarinet reads a whole step above concert pitch.
const written = (text: string) => parseChart(text).chart.melody.map((n) => Note.fromMidi(n.midi + 2));
const range = (text: string) => {
  const m = parseChart(text).chart.melody.map((n) => n.midi + 2);
  return [Math.min(...m), Math.max(...m)];
};
const piece = (id: string) => SIGHT_READING.find((x) => x.id === id)!;

describe('sight-reading pieces', () => {
  it('turns scale degrees into concert note names', () => {
    expect(degreesToNotes("3 . 5, [1 2] 1' r", 'Bb', 58)).toBe('D4 . F3 [Bb3 C4] Bb4 r');
    expect(degreesToNotes('#4 #5, b7', 'Gm', 58)).toBe('E4 F#3 Ab4');
  });

  it('every piece is a clean chart with a melody for every bar', () => {
    const ids = new Set<string>();
    for (const x of SIGHT_READING) {
      const { chart, warnings } = parseChart(x.text);
      expect(warnings, x.id).toEqual([]);
      expect(chart.title, x.id).toBe(x.title);
      const beats = chart.bars.length * chart.beatsPerBar;
      const last = chart.melody[chart.melody.length - 1];
      expect(chart.melody.length, x.id).toBeGreaterThan(6);
      // the tune ends in the last bar, not before it and not past it
      expect(last.start + last.beats, x.id).toBeGreaterThan(beats - chart.beatsPerBar);
      expect(last.start + last.beats, x.id).toBeLessThanOrEqual(beats + 1e-6);
      for (const b of chart.bars) for (const s of b.spans) expect(s.symbol, x.id).not.toBeNull();
      expect(ids.has(x.id)).toBe(false);
      ids.add(x.id);
      expect(sightPieceOf(x.text)).toBe(x);
    }
  });

  it('is ordered by level, and each level stays inside the notes it teaches (as the clarinet reads them)', () => {
    const levels = SIGHT_READING.map((x) => x.level);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
    expect(new Set(levels)).toEqual(new Set([1, 2, 3, 4, 5]));
    // written MIDI: E3 = 52 (lowest note), C4 = 60, G4 = 67 (open), B♭4 = 70 (top throat note), G5 = 79
    const bounds = { 1: [60, 67], 2: [52, 67], 3: [52, 70], 4: [52, 79], 5: [52, 91] };
    for (const x of SIGHT_READING) {
      const [lo, hi] = range(x.text);
      expect(lo, x.id).toBeGreaterThanOrEqual(bounds[x.level][0]);
      expect(hi, x.id).toBeLessThanOrEqual(bounds[x.level][1]);
    }
    // levels 4 and 5 really do cross the break (written B♭4 → B4)
    for (const x of SIGHT_READING.filter((p) => p.level >= 4 && p.id !== 'sr-greensleeves')) expect(range(x.text)[1], x.id).toBeGreaterThan(70);
  });

  it('reads as the tunes it says it is', () => {
    expect(written(piece('sr-hot-cross-buns').text).slice(0, 6)).toEqual(['E4', 'D4', 'C4', 'E4', 'D4', 'C4']);
    expect(written(piece('sr-ode-to-joy').text).slice(0, 15)).toEqual(['E4', 'E4', 'F4', 'G4', 'G4', 'F4', 'E4', 'D4', 'C4', 'C4', 'D4', 'E4', 'E4', 'D4', 'D4']);
    expect(written(piece('sr-minuet-in-g').text).slice(0, 8)).toEqual(['D5', 'G4', 'A4', 'B4', 'C5', 'D5', 'G4', 'G4']);
    expect(written(piece('sr-greensleeves').text).slice(0, 7)).toEqual(['A3', 'C4', 'D4', 'E4', 'Gb4', 'E4', 'D4']);
    expect(written(piece('sr-largo').text).slice(0, 6)).toEqual(['E5', 'G5', 'G5', 'E5', 'D5', 'C5']);
  });

  it('words the same pieces for a player who reads concert pitch: every note name a whole step lower', () => {
    expect(noteWords('{E}, {D}, {C}, {F}, {G}, {A}, {B}, {Bb}, {F#}, {G#}', 'bb')).toBe('E, D, C, F, G, A, B, B♭, F♯, G♯');
    expect(noteWords('{E}, {D}, {C}, {F}, {G}, {A}, {B}, {Bb}, {F#}, {G#}', 'c')).toBe('D, C, B♭, E♭, F, G, A, A♭, E, F♯');
    const inC = sightReading('c');
    expect(inC.map((x) => x.id)).toEqual(SIGHT_READING.map((x) => x.id));
    expect(piece('sr-three-notes').title).toBe('Three notes: E, D, C');
    expect(inC[0].title).toBe('Three notes: D, C, B♭');
    expect(inC.find((x) => x.id === 'sr-g-major-low')!.title).toBe('F major scale, low register');
    for (const [i, x] of inC.entries()) {
      // the music is identical; only the words change
      expect(x.text.split('\n').slice(1)).toEqual(SIGHT_READING[i].text.split('\n').slice(1));
      expect(parseChart(x.text).chart.title).toBe(x.title);
      expect(x.title + x.focus).not.toMatch(/[{}]/);
      expect(sightPieceOf(x.text)?.id).toBe(x.id);
    }
    for (const x of SIGHT_READING) expect(x.title + x.focus).not.toMatch(/[{}]/);
  });

  it('keeps time: Ode to Joy has a dotted quarter, an eighth and a half note in bar 4', () => {
    const { chart } = parseChart(piece('sr-ode-to-joy').text);
    const bar4 = chart.melody.filter((n) => n.start >= 12 && n.start < 16);
    expect(bar4.map((n) => [n.start - 12, n.beats])).toEqual([
      [0, 1.5],
      [1.5, 0.5],
      [2, 2],
    ]);
    expect(parseChart(piece('sr-minuet-in-g').text).chart.beatsPerBar).toBe(3);
    expect(parseChart(piece('sr-minuet-in-g').text).chart.bars).toHaveLength(16);
    expect(parseChart(piece('sr-greensleeves').text).chart.bars).toHaveLength(33);
  });
});

import { newPiece, newPieceOf, sightById } from '../src/theory/sightread';

describe('new pieces at every level', () => {
  const bounds: Record<number, [number, number]> = { 1: [60, 67], 2: [52, 67], 3: [52, 70], 4: [52, 79], 5: [52, 91] };
  it('are clean eight-bar charts inside the notes each level teaches, ending on the home note', () => {
    for (const level of [1, 2, 3, 4, 5] as const)
      for (let seed = 1; seed <= 120; seed++) {
        const x = newPiece(level, seed);
        const { chart, warnings } = parseChart(x.text);
        expect(warnings, `${level}/${seed}`).toEqual([]);
        expect(chart.bars.length, `${level}/${seed}`).toBe(8);
        const [lo, hi] = range(x.text);
        expect(lo, `${level}/${seed}\n${x.text}`).toBeGreaterThanOrEqual(bounds[level][0]);
        expect(hi, `${level}/${seed}\n${x.text}`).toBeLessThanOrEqual(bounds[level][1]);
        if (level >= 4) expect(hi, `${level}/${seed}`).toBeGreaterThan(70);
        const last = chart.melody[chart.melody.length - 1];
        expect(last.start + last.beats).toBe(32);
        expect((last.midi - Note.chroma(chart.key.tonic)! + 120) % 12, `${level}/${seed}`).toBe(0);
      }
  });
  it('are the same piece every time for the same level and number, and come back from their chart text', () => {
    expect(newPiece(3, 42).text).toBe(newPiece(3, 42).text);
    expect(newPiece(3, 42).text).not.toBe(newPiece(3, 43).text);
    expect(newPieceOf(newPiece(2, 7).text)?.id).toBe('new-2-7');
    expect(sightById('new-5-9', 'c')?.text).toBe(newPiece(5, 9).text);
    expect(sightPieceOf(newPiece(1, 3).text)?.id).toBe('new-1-3');
  });
});
