import { describe, expect, it } from 'vitest';
import { parseChart } from '../src/theory/chart';
import { jazzUp } from '../src/theory/jazzup';
import { SIGHT_READING } from '../src/theory/sightread';

const chords = (text: string, level: 0 | 1 | 2) => jazzUp(parseChart(text).chart, level).bars.map((b) => b.spans.map((s) => s.symbol).join(' '));
const piece = (id: string) => SIGHT_READING.find((x) => x.id === id)!.text;

describe('jazzing up the changes', () => {
  it('level 0 leaves the chart alone', () => {
    const { chart } = parseChart('key: C\n| C | G7 | C | C |');
    expect(jazzUp(chart, 0)).toBe(chart);
  });

  it('level 1 keeps every chord where it is and makes it richer', () => {
    expect(chords('key: C\n| C | Am | Dm G7 | C |\n| F | D | G | C |', 1)).toEqual(['C6', 'Am7', 'Dm7 G9', 'C6', 'F6', 'D7', 'G9', 'C6']);
    expect(chords('key: Am\n| Am | Dm | E | F |', 1)).toEqual(['Am6', 'Dm7', 'E7', 'Fmaj7']);
    // chords that already say what they are stay as written
    expect(chords('key: C\n| Cmaj7 | G7b9 | C/E | Bdim7 |', 1)).toEqual(['Cmaj7', 'G7b9', 'C/E', 'Bdim7']);
  });

  it('level 2 turns bars that sit on the home chord into turnarounds', () => {
    // Frère Jacques is six bars of B♭ and two of B♭ F7 B♭ B♭
    expect(chords(piece('sr-frere-jacques'), 2)).toEqual(['Bb6 Gm7', 'Cm7 F9', 'Dm7 Gm7', 'Cm7 F9', 'Bb6 Gm7', 'Cm7 F9', 'Bb6 F9 Bb6 Bb6', 'Bb6 F9 Bb6 Bb6']);
  });

  it('level 2 puts a ii in front of a bar of V, and leans the home chord into what follows', () => {
    expect(chords('key: C\n| C | F | G7 | C |', 2)).toEqual(['C6 C9', 'F6', 'Dm7 G9', 'C6 Am7 Dm7 G9']);
    expect(chords('key: C\n| C | Dm7 | G7 | Am |', 2)).toEqual(['C6 A9', 'Dm7', 'G9', 'Am7']);
    // two bars of V: a bar of ii, then the V. In minor the ii is half-diminished.
    expect(chords('key: Gm\n| Gm | Eb | D7 | D7 |', 2)).toEqual(['Gm6', 'Ebmaj7', 'Am7b5', 'D7']);
  });

  it('never changes the length of a bar, in any piece, at any level', () => {
    for (const x of SIGHT_READING)
      for (const level of [1, 2] as const) {
        const { chart } = parseChart(x.text);
        const jazzed = jazzUp(chart, level);
        expect(jazzed.bars).toHaveLength(chart.bars.length);
        for (const b of jazzed.bars) {
          expect(b.spans.reduce((sum, s) => sum + s.beats, 0), `${x.id} ${level}`).toBe(chart.beatsPerBar);
          let at = 0;
          for (const s of b.spans) {
            expect(s.start, `${x.id} ${level}`).toBe(at);
            expect(s.symbol, `${x.id} ${level}`).toBeTruthy();
            at += s.beats;
          }
        }
        expect(jazzed.melody).toBe(chart.melody);
      }
  });

  it('works in three: the bar splits two beats and one', () => {
    expect(chords('time: 3/4\nkey: F\n| F | Bb | C | F |', 2)).toEqual(['F6 F9', 'Bb6', 'Gm7 C9', 'F6 C9']);
  });
});
