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

import { GRIP_STYLES, gripChoices, gripFret, nearestGrip } from '../src/theory/jam';

describe('jam: guitar chord shapes', () => {
  const frets = (symbol: string, style: Parameters<typeof gripChoices>[1]) => gripChoices(parseChord(symbol)!, style, E_STD).map((g) => g.notes.map((n) => n.fret).join('-'));
  it('drop 2 gives a shape for each inversion on the top four strings', () => {
    const g = gripChoices(parseChord('Cmaj7')!, 'drop2', E_STD, 15);
    expect(g.length).toBeGreaterThanOrEqual(4);
    expect(new Set(g.map((x) => x.label))).toEqual(new Set(['root position', '1st inversion', '2nd inversion', '3rd inversion']));
    for (const x of g) {
      expect(x.notes.map((n) => n.string)).toEqual([2, 3, 4, 5]);
      expect(new Set(x.notes.map((n) => n.midi % 12))).toEqual(new Set([0, 4, 7, 11]));
      const f = x.notes.map((n) => n.fret);
      expect(Math.max(...f) - Math.min(...f)).toBeLessThanOrEqual(4);
    }
    // the well-known Cmaj7 drop 2 with the 5th in the bass: x x 5 5 5 7
    expect(frets('Cmaj7', 'drop2')).toContain('5-5-5-7');
    expect(g.map(gripFret)).toEqual([...g.map(gripFret)].sort((a, b) => a - b));
  });
  it('drop 2 with the 9th swaps the root for the 9th in every shape', () => {
    for (const x of gripChoices(parseChord('C7')!, 'drop2nine', E_STD)) expect(new Set(x.notes.map((n) => n.midi % 12))).toEqual(new Set([2, 4, 7, 10]));
  });
  it('shells and colour chords come from the named shapes', () => {
    expect(frets('G7', 'shells')).toContain('3-3-4'); // G on the 6th string, F, B
    expect(gripChoices(parseChord('C7')!, 'colours', E_STD).some((x) => x.notes.some((n) => n.spec === '9'))).toBe(true);
  });
  it('picks the nearest shape to the hand, and rates the styles easiest first', () => {
    const g = gripChoices(parseChord('Cmaj7')!, 'drop2', E_STD);
    expect(gripFret(nearestGrip(g, 8)!)).toBeGreaterThanOrEqual(7);
    expect(GRIP_STYLES.map((s) => s.level)).toEqual([...GRIP_STYLES.map((s) => s.level)].sort((a, b) => a - b));
  });
});

import { handSpan } from '../src/theory/jam';
import { dragBeat } from '../src/components/roadDrag';

describe('more of the neck', () => {
  it('one position is five frets; two and three add four frets each', () => {
    expect(handSpan(5, 1)).toEqual([5, 9]);
    expect(handSpan(5, 2)).toEqual([5, 13]);
    expect(handSpan(3, 3)).toEqual([3, 15]);
  });
  it('slides lower rather than running off the top of the neck', () => {
    expect(handSpan(10, 3)).toEqual([3, 15]);
    expect(handSpan(12, 2, 15)).toEqual([7, 15]);
  });
});

describe('root, 3rd and 7th', () => {
  const degrees = (c: string) => materialTones(parseChord(c)!, parseKey('F major')!, 'shell').map((t) => t.degree).sort();
  it('keeps three notes of a 7th chord, however far it is extended', () => {
    expect(degrees('Fmaj9')).toEqual(['1', '3', '7']);
    expect(degrees('Gm9')).toEqual(['1', '♭3', '♭7'].sort());
    expect(degrees('C13')).toEqual(['1', '3', '♭7'].sort());
  });
  it('uses the 6th or the 5th when there is no 7th', () => {
    expect(degrees('F')).toEqual(['1', '3', '5']);
    expect(degrees('F6')).toHaveLength(3);
  });
});

describe('roots and fifths', () => {
  it('keeps only the root and the 5th of each chord', () => {
    const tones = materialTones(parseChord('G7')!, parseKey('C major')!, 'rootFifth');
    expect(tones.map((t) => t.spec).sort()).toEqual(['1', '5']);
    expect(tones.map((t) => t.pc).sort((a, b) => a - b)).toEqual([2, 7]);
  });
});

describe('dragging the road while paused', () => {
  it('moves time on when the music is dragged the way it travels, back when dragged against it', () => {
    expect(dragBeat(8, -100, 0, 'x', 50)).toBe(10);
    expect(dragBeat(8, 100, 0, 'x', 50)).toBe(6);
    expect(dragBeat(8, 0, 60, 'y', 30)).toBe(10);
    expect(dragBeat(1, 0, -300, 'y', 30)).toBe(0);
  });
});

import { swipeOf } from '../src/components/roadDrag';
describe('swiping to the next piece', () => {
  it('a quick, mostly vertical swipe up is onward and down is back; slow or sideways moves are not swipes', () => {
    expect(swipeOf(10, -120, 250)).toBe(1);
    expect(swipeOf(-20, 140, 300)).toBe(-1);
    expect(swipeOf(100, -120, 250)).toBe(0);
    expect(swipeOf(0, -40, 200)).toBe(0);
    expect(swipeOf(0, -200, 1200)).toBe(0);
  });
});

import { jobText } from '../src/components/fretRoad';
describe('the neck view labels each note by its job', () => {
  it('calls the root R and writes flats and sharps as signs', () => {
    expect(jobText('1')).toBe('R');
    expect(jobText('b7')).toBe('♭7');
    expect(jobText('#11')).toBe('♯11');
    expect(jobText('13')).toBe('13');
  });
});

describe('extended chords', () => {
  it('adds the 9th and 13th, and the 11th only where there is no major 3rd to clash with', () => {
    const maj = materialTones(parseChord('Cmaj7')!, parseKey('C major')!, 'extended').map((t) => t.degree);
    expect(maj).toEqual(expect.arrayContaining(['1', '3', '5', '7', '9', '13']));
    expect(maj).not.toContain('11');
    const min = materialTones(parseChord('Dm7')!, parseKey('C major')!, 'extended').map((t) => t.degree);
    expect(min).toEqual(expect.arrayContaining(['9', '11', '13']));
    expect(materialTones(parseChord('Dm7')!, parseKey('C major')!, 'extended').every((t) => !t.soft)).toBe(true);
  });
});

import { degreeName, noteHue, QUIET } from '../src/components/highway';
describe('colour focus and naming', () => {
  it('greys out the jobs that are not in focus', () => {
    expect(noteHue(true, 0, '5', ['1', '3'])).toBe(QUIET);
    expect(noteHue(true, 0, '3', ['1', '3'])).not.toBe(QUIET);
    expect(noteHue(true, 0, '13', null)).not.toBe(QUIET);
  });
  it('names 9, 11 and 13 as 2, 4 and 6 when asked, keeping flats and sharps', () => {
    expect(degreeName('9', true)).toBe('2');
    expect(degreeName('♭9', true)).toBe('♭2');
    expect(degreeName('♯11', true)).toBe('♯4');
    expect(degreeName('13', true)).toBe('6');
    expect(degreeName('♭7', true)).toBe('♭7');
    expect(degreeName('13', false)).toBe('13');
  });
});
