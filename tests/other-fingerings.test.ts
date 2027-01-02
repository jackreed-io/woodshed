import { describe, expect, it } from 'vitest';
import { saxFingering, trumpetValves, violinSpot } from '../src/instruments/otherFingerings';

describe('trumpet valves', () => {
  it('knows the first notes a beginner learns', () => {
    expect(trumpetValves(60)).toEqual([]); // C4 open
    expect(trumpetValves(62)).toEqual([1, 3]); // D
    expect(trumpetValves(64)).toEqual([1, 2]); // E
    expect(trumpetValves(65)).toEqual([1]); // F
    expect(trumpetValves(67)).toEqual([]); // G open
    expect(trumpetValves(69)).toEqual([1, 2]); // A
    expect(trumpetValves(70)).toEqual([1]); // B♭
    expect(trumpetValves(72)).toEqual([]); // C5 open
  });
  it('covers F♯3 to C6 with only valves 1, 2 and 3', () => {
    for (let m = 54; m <= 84; m++) {
      const v = trumpetValves(m);
      expect(v).not.toBeNull();
      for (const x of v!) expect([1, 2, 3]).toContain(x);
    }
    expect(trumpetValves(53)).toBeNull();
  });
});

describe('sax fingerings', () => {
  const holes = (m: number) => saxFingering(m)!.holes.map((h) => (h ? 1 : 0)).join('');
  it('closes holes one by one going down from B', () => {
    expect(holes(71)).toBe('100000'); // B
    expect(holes(69)).toBe('110000'); // A
    expect(holes(67)).toBe('111000'); // G
    expect(holes(65)).toBe('111100'); // F
    expect(holes(64)).toBe('111110'); // E
    expect(holes(62)).toBe('111111'); // D
  });
  it('middle C is the left hand middle finger, C♯ is all open', () => {
    expect(holes(72)).toBe('010000');
    expect(holes(73)).toBe('000000');
  });
  it('the upper octave is the same fingering plus the octave key', () => {
    for (let m = 62; m <= 73; m++) {
      expect(saxFingering(m + 12)!.holes).toEqual(saxFingering(m)!.holes);
      expect(saxFingering(m + 12)!.octave).toBe(true);
      expect(saxFingering(m)!.octave).toBe(false);
    }
  });
  it('covers the whole written range B♭3 to F6', () => {
    for (let m = 58; m <= 89; m++) expect(saxFingering(m)).not.toBeNull();
    expect(saxFingering(57)).toBeNull();
    expect(saxFingering(90)).toBeNull();
  });
});

describe('violin, first position', () => {
  it('open strings', () => {
    expect(violinSpot(55)).toEqual({ string: 'G', finger: 0 });
    expect(violinSpot(62)).toEqual({ string: 'D', finger: 0 });
    expect(violinSpot(69)).toEqual({ string: 'A', finger: 0 });
    expect(violinSpot(76)).toEqual({ string: 'E', finger: 0 });
  });
  it('D major on the D and A strings', () => {
    expect(violinSpot(64)).toEqual({ string: 'D', finger: 1 }); // E
    expect(violinSpot(66)).toEqual({ string: 'D', finger: 2, place: 'high' }); // F♯
    expect(violinSpot(67)).toEqual({ string: 'D', finger: 3 }); // G
    expect(violinSpot(71)).toEqual({ string: 'A', finger: 1 }); // B
    expect(violinSpot(73)).toEqual({ string: 'A', finger: 2, place: 'high' }); // C♯
  });
  it('low 2 is a half step lower', () => {
    expect(violinSpot(72)).toEqual({ string: 'A', finger: 2, place: 'low' }); // C natural on A
  });
  it('B5, 4th finger on the E string, is as high as first position goes', () => {
    expect(violinSpot(83)).toEqual({ string: 'E', finger: 4 });
    expect(violinSpot(84)).toBeNull();
    expect(violinSpot(54)).toBeNull();
  });
});

import { fluteFingering } from '../src/instruments/otherFingerings';

describe('flute fingerings', () => {
  const holes = (m: number) => fluteFingering(m)!.holes.map((h) => (h ? 1 : 0)).join('');
  it('opens holes one by one going up from low D', () => {
    expect(holes(62)).toBe('111111'); // D4
    expect(holes(64)).toBe('111110'); // E
    expect(holes(65)).toBe('111100'); // F
    expect(holes(67)).toBe('111000'); // G
    expect(holes(69)).toBe('110000'); // A
    expect(holes(71)).toBe('100000'); // B
  });
  it('F♯ uses the right hand ring finger, not the middle', () => {
    expect(holes(66)).toBe('111001');
  });
  it('B♭ is first finger of each hand, C lets the thumb go, C♯ is (nearly) all open', () => {
    expect([fluteFingering(70)!.thumb, holes(70)]).toEqual(['b', '100100']);
    expect(fluteFingering(72)!.thumb).toBeNull();
    expect(holes(73)).toBe('000000');
  });
  it('the E♭ key is down except on the low notes and the second-octave D', () => {
    for (const m of [60, 61, 62, 74]) expect(fluteFingering(m)!.eb).toBe(false);
    for (const m of [63, 64, 67, 71, 75, 79, 88]) expect(fluteFingering(m)!.eb).toBe(true);
  });
  it('second-octave D lifts the left index finger; E up to C♯ match the octave below', () => {
    expect(holes(74)).toBe('011111');
    for (let m = 76; m <= 85; m++) expect(fluteFingering(m)).toEqual(fluteFingering(m - 12));
  });
  it('covers C4 to G6', () => {
    for (let m = 60; m <= 91; m++) expect(fluteFingering(m)).not.toBeNull();
    expect(fluteFingering(59)).toBeNull();
    expect(fluteFingering(92)).toBeNull();
  });
});
