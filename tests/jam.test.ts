import { describe, expect, it } from 'vitest';
import { INSTRUMENTS } from '../src/instruments/defs';
import { parseChart } from '../src/theory/chart';
import { parseChord } from '../src/theory/chords';
import { parseKey } from '../src/theory/keys';
import { fitNotes, fitTones, gripBase, jamChords, jobOf, neckSpots, pickGrip, placeOnNeck } from '../src/theory/jam';

const E_STD = INSTRUMENTS.guitar.strings!;

describe('jam: chords as each instrument reads them', () => {
  const chart = parseChart('key: F\n| Gm7 | C7 | Fmaj7 . Dm7 . |').chart;
  it('gives a B♭ clarinet its chords a tone up, in the written key', () => {
    const c = jamChords(chart, INSTRUMENTS.clarinet);
    expect(c.map((x) => x.symbol)).toEqual(['Am7', 'D7', 'Gmaj7', 'Em7']);
    expect(c[0].key.tonic).toBe('G');
    expect(c.map((x) => x.start)).toEqual([0, 4, 8, 10]);
  });
  it('leaves guitar chords where they are', () => {
    expect(jamChords(chart, INSTRUMENTS.guitar).map((x) => x.symbol)).toEqual(['Gm7', 'C7', 'Fmaj7', 'Dm7']);
  });
});

describe('jam: notes that fit', () => {
  const key = parseKey('F')!;
  it('lists chord tones with their jobs, then the rest of the scale as softer notes', () => {
    const t = fitTones(parseChord('Gm7')!, key);
    expect(t.filter((x) => !x.soft).map((x) => `${x.name}:${x.degree}`)).toEqual(['G:1', 'B♭:♭3', 'D:5', 'F:♭7']);
    expect(t.filter((x) => x.soft).map((x) => x.name).sort()).toEqual(['A', 'C', 'E']);
    expect(t.find((x) => x.name === 'A')!.spec).toBe('9');
    expect(t.find((x) => x.name === 'C')!.spec).toBe('11');
  });
  it('spreads them over a range of the instrument', () => {
    const n = fitNotes(parseChord('C7')!, key, 60, 72).filter((x) => !x.soft);
    expect(n.map((x) => x.midi)).toEqual([60, 64, 67, 70, 72]);
  });
  it('names the job of any melody note', () => {
    const c = parseChord('C7')!;
    expect(jobOf(c, key, 70).degree).toBe('♭7');
    expect(jobOf(c, key, 62).spec).toBe('9');
    expect(jobOf(c, key, 61).soft).toBe(true);
  });
});

describe('jam: the guitar neck', () => {
  it('finds every spot for a note inside a position', () => {
    const spots = neckSpots(0, E_STD, 5, 8); // C between frets 5 and 8
    expect(spots.map((s) => `${s.string}:${s.fret}`)).toEqual(['0:8', '3:5', '5:8']);
  });
  it('keeps a melody note inside the position when it can', () => {
    expect(placeOnNeck(69, E_STD, 5, 8)).toMatchObject({ string: 5, fret: 5 }); // A4 on the top string
    expect(placeOnNeck(60, E_STD, 5, 8)).toMatchObject({ string: 3, fret: 5 }); // middle C on the G string
  });
  it('moves notes that are off the neck by octaves', () => {
    const low = placeOnNeck(30, E_STD, 0, 4);
    expect(low.midi % 12).toBe(30 % 12);
    expect(low.midi).toBeGreaterThanOrEqual(E_STD[0]);
  });
  it('chooses the shell grip nearest the hand', () => {
    const near3 = pickGrip(parseChord('Gm7')!, 3)!;
    expect(gripBase(near3)).toBe(3);
    const c7 = pickGrip(parseChord('C7')!, 3)!;
    expect(Math.abs(gripBase(c7) - 3)).toBeLessThanOrEqual(2);
  });
});
