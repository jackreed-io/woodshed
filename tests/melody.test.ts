import { describe, expect, it } from 'vitest';
import { parseChart } from '../src/theory/chart';
import { parseChord } from '../src/theory/chords';
import { buildExercise } from '../src/theory/exercises';
import { noteAt, parseMelody } from '../src/theory/melody';
import { PRESETS } from '../src/data/presets';

const pc = (m: number) => ((m % 12) + 12) % 12;

describe('melody notation', () => {
  it('reads notes, holds, rests and grouped subdivisions', () => {
    const { notes, warnings } = parseMelody(['C4 E4 G4 . | r [A4 G4] E4 . |'], 4);
    expect(warnings).toEqual([]);
    expect(notes).toEqual([
      { start: 0, beats: 1, midi: 60 },
      { start: 1, beats: 1, midi: 64 },
      { start: 2, beats: 2, midi: 67 },
      { start: 5, beats: 0.5, midi: 69 },
      { start: 5.5, beats: 0.5, midi: 67 },
      { start: 6, beats: 2, midi: 64 },
    ]);
  });

  it('ties across barlines, handles triplets and flags bad tokens', () => {
    const { notes, warnings } = parseMelody(['Bb3 . . . | . r [C4 D4 Eb4] H9 |'], 4);
    expect(notes[0]).toEqual({ start: 0, beats: 5, midi: 58 });
    expect(notes.slice(1).map((n) => [n.start, n.midi])).toEqual([[6, 60], [6 + 1 / 3, 62], [6 + 2 / 3, 63]]);
    expect(warnings).toHaveLength(1);
  });

  it('a hold after a rest stays silent', () => {
    expect(parseMelody(['C4 r . D4'], 4).notes).toEqual([
      { start: 0, beats: 1, midi: 60 },
      { start: 3, beats: 1, midi: 62 },
    ]);
  });

  it('finds the sounding note and loops', () => {
    const { notes } = parseMelody(['C4 r E4 .'], 4);
    expect(noteAt(notes, 0.5, 4)).toBe(0);
    expect(noteAt(notes, 1.5, 4)).toBe(-1);
    expect(noteAt(notes, 7.9, 4)).toBe(1);
  });
});

describe('the demo tune', () => {
  const { chart, warnings } = parseChart(PRESETS.find((p) => p.id === 'woodshed-blues')!.text);

  it('parses with a melody that fills all 12 bars and stays in the clarinet low register', () => {
    expect(warnings).toEqual([]);
    expect(chart.bars).toHaveLength(12);
    expect(chart.melody.length).toBeGreaterThan(50);
    const last = chart.melody[chart.melody.length - 1];
    expect(last.start + last.beats).toBeLessThanOrEqual(48);
    for (const n of chart.melody) {
      const written = n.midi + 2; // B♭ clarinet
      expect(written).toBeGreaterThanOrEqual(52);
      expect(written).toBeLessThanOrEqual(67);
    }
  });

  it('the long notes land on chord tones', () => {
    for (const n of chart.melody.filter((x) => x.beats >= 2)) {
      const bar = chart.bars[Math.floor(n.start / 4)];
      const span = [...bar.spans].reverse().find((s) => s.start <= (n.start % 4) + 1e-6)!;
      expect(parseChord(span.symbol!)!.pcs, `beat ${n.start}`).toContain(pc(n.midi));
    }
  });
});

describe('exercise lines', () => {
  const { chart } = parseChart('key: C\n| Dm7 | G7 | Cmaj7 | C6 A7 |');

  it('arpeggios spell each chord from its root in quarter notes', () => {
    const line = buildExercise(chart, chart.key, 'arpeggio', 48);
    expect(line.slice(0, 4).map((n) => pc(n.midi))).toEqual([2, 5, 9, 0]); // D F A C
    expect(line.slice(4, 8).map((n) => pc(n.midi))).toEqual([7, 11, 2, 5]); // G B D F
    expect(line.every((n) => n.beats === 1)).toBe(true);
    expect(line.slice(12, 16).map((n) => pc(n.midi))).toEqual([0, 4, 9, 1]); // C E | A C# (two beats each)
  });

  it('scales run the chord scale in 8th notes and every note belongs to it', () => {
    const line = buildExercise(chart, chart.key, 'scale', 48);
    expect(line.slice(0, 8).map((n) => pc(n.midi))).toEqual([2, 4, 5, 7, 9, 11, 0, 2]); // D dorian up to the octave
    expect(line.filter((n) => n.start < 4)).toHaveLength(8);
    for (let i = 1; i < 8; i++) expect(line[i].midi).toBeGreaterThan(line[i - 1].midi);
  });

  it('guide tones are 3rds/7ths that move by small steps', () => {
    const line = buildExercise(chart, chart.key, 'guide', 55);
    expect(line.map((n) => n.beats)).toEqual([4, 4, 4, 2, 2]);
    const guidePcs = [[5, 0], [11, 5], [4, 11], [4, 9], [1, 7]];
    line.forEach((n, i) => expect(guidePcs[i], `chord ${i}`).toContain(pc(n.midi)));
    for (let i = 1; i < line.length; i++) expect(Math.abs(line[i].midi - line[i - 1].midi)).toBeLessThanOrEqual(4);
  });

  it('stays within about an octave and a half of the requested floor', () => {
    for (const kind of ['arpeggio', 'scale', 'guide'] as const) {
      for (const n of buildExercise(chart, chart.key, kind, 50)) {
        expect(n.midi).toBeGreaterThanOrEqual(50);
        expect(n.midi).toBeLessThanOrEqual(50 + 24);
      }
    }
  });
});
