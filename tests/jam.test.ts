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

import { boxPool, materialTones, neckTour, runThrough, triadShapes } from '../src/theory/jam';

describe('jam: arpeggios, triads and scales to practise', () => {
  const key = parseKey('F')!;
  it('picks the tones for each kind of material', () => {
    const c = parseChord('C7')!;
    expect(materialTones(c, key, 'arpeggio').map((t) => t.degree)).toEqual(['1', '3', '5', '♭7']);
    expect(materialTones(c, key, 'triad').map((t) => t.name)).toEqual(['C', 'E', 'G']);
    expect(materialTones(c, key, 'scale')).toHaveLength(7);
  });
  it('runs up and down a chord in steady eighth notes and turns round at the ends', () => {
    const steps = runThrough([{ start: 0, beats: 4 }], [[60, 64, 67, 70]]);
    expect(steps).toHaveLength(8);
    expect(steps.map((s) => s.pick)).toEqual([0, 1, 2, 3, 2, 1, 0, 1]);
    expect(steps[3].start).toBe(1.5);
  });
  it('carries on from the nearest note when the chord changes', () => {
    const pools = [
      [60, 64, 67, 70],
      [57, 60, 65, 69, 72],
    ];
    const steps = runThrough(
      [
        { start: 0, beats: 2 },
        { start: 2, beats: 2 },
      ],
      pools,
    );
    const last = pools[0][steps[3].pick];
    const first = pools[1][steps[4].pick];
    expect(Math.abs(first - last)).toBeLessThanOrEqual(3);
  });
  it('builds one playable spot per pitch inside a position', () => {
    const pool = boxPool([0, 4, 7], E_STD, 7, 11); // C major triad around the 8th fret
    expect(pool.every((s) => s.fret >= 7 && s.fret <= 11)).toBe(true);
    expect(new Set(pool.map((s) => s.midi)).size).toBe(pool.length);
    expect(pool.map((s) => s.midi)).toEqual([...pool.map((s) => s.midi)].sort((a, b) => a - b));
  });
  it('tours the neck up and back down', () => {
    expect(neckTour(7)).toEqual([0, 2, 5, 7, 9, 12, 9]);
  });
  it('finds the three close triad shapes on the top strings, in order up the neck', () => {
    const shapes = triadShapes(parseChord('C')!, parseKey('C')!, E_STD, 3, 12);
    // G-B-e strings: G C E (open-ish), C E G at 5-5-3, E G C at 9-8-8
    const asFrets = shapes.map((s) => s.spots.map((x) => x.fret).join('-'));
    expect(asFrets).toContain('0-1-0');
    expect(asFrets).toContain('5-5-3');
    expect(asFrets).toContain('9-8-8');
    for (const s of shapes) expect(s.spots.map((x) => x.midi)).toEqual([...s.spots.map((x) => x.midi)].sort((a, b) => a - b));
    expect(shapes.find((s) => s.spots.map((x) => x.fret).join('-') === '5-5-3')!.inversion).toBe(0);
  });
});

import { staffStep } from '../src/components/sideRoad';

describe('staff positions for the sideways road', () => {
  it('puts each spelled note on its own line or space', () => {
    expect(staffStep(64, 'E')).toBe(30); // E4, the bottom line of the treble staff
    expect(staffStep(77, 'F')).toBe(38); // F5, the top line
    expect(staffStep(70, 'B♭')).toBe(staffStep(71, 'B')); // B♭ and B share a line
    expect(staffStep(66, 'F♯')).toBe(staffStep(65, 'F'));
    expect(staffStep(61, 'D♭') - staffStep(61, 'C♯')).toBe(1);
  });
});
