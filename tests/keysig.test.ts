import { describe, expect, it } from 'vitest';
import { keySignature, signatureAlter, transposeKey } from '../src/theory/keys';

describe('key signatures', () => {
  it('counts sharps and flats', () => {
    expect(keySignature({ tonic: 'C', mode: 'major' })).toBe(0);
    expect(keySignature({ tonic: 'G', mode: 'major' })).toBe(1);
    expect(keySignature({ tonic: 'E', mode: 'major' })).toBe(4);
    expect(keySignature({ tonic: 'F', mode: 'major' })).toBe(-1);
    expect(keySignature({ tonic: 'Eb', mode: 'major' })).toBe(-3);
    expect(keySignature({ tonic: 'Db', mode: 'major' })).toBe(-5);
  });
  it('gives minor keys their relative major signature', () => {
    expect(keySignature({ tonic: 'A', mode: 'minor' })).toBe(0);
    expect(keySignature({ tonic: 'E', mode: 'minor' })).toBe(1);
    expect(keySignature({ tonic: 'D', mode: 'minor' })).toBe(-1);
    expect(keySignature({ tonic: 'C', mode: 'minor' })).toBe(-3);
  });
  it('a B♭ clarinet part of a song in F is in G, with one sharp', () => {
    expect(keySignature(transposeKey({ tonic: 'F', mode: 'major' }, 2))).toBe(1);
  });
  it('knows which letters the signature changes', () => {
    expect(signatureAlter('F', 1)).toBe(1);
    expect(signatureAlter('C', 1)).toBe(0);
    expect(signatureAlter('C', 2)).toBe(1);
    expect(signatureAlter('B', -1)).toBe(-1);
    expect(signatureAlter('E', -1)).toBe(0);
    expect(signatureAlter('A', -3)).toBe(-1);
    expect(signatureAlter('G', 0)).toBe(0);
  });
});

import { staffAccidentals } from '../src/components/sideRoad';
import type { HighwayEvent } from '../src/components/highway';

const ev = (start: number, midi: number, name: string): HighwayEvent =>
  ({ key: `${start}`, start, end: start + 1, label: null, plan: { symbol: 'C', chord: { rootPc: 0 }, voicing: { notes: [{ midi, spec: '1', degree: '1', name }] }, bass: null } }) as unknown as HighwayEvent;
const marks = (events: HighwayEvent[], sig: number) => {
  const m = staffAccidentals(events, 4, sig);
  return events.map((e) => m.get(e.plan.voicing.notes[0]) ?? '');
};

describe('accidentals on the scrolling staff', () => {
  it('leaves out what the key signature already says', () => {
    expect(marks([ev(0, 66, 'F♯'), ev(1, 67, 'G')], 1)).toEqual(['', '']);
    expect(marks([ev(0, 70, 'B♭')], -1)).toEqual(['']);
  });
  it('writes a natural when a note leaves the key', () => {
    expect(marks([ev(0, 65, 'F')], 1)).toEqual(['♮']);
  });
  it('an accidental lasts to the bar line, then the key signature is back', () => {
    // G major: F♮, F♮ again (no sign), F♯ (needs its sharp back), then next bar F♯ (no sign)
    expect(marks([ev(0, 65, 'F'), ev(1, 65, 'F'), ev(2, 66, 'F♯'), ev(4, 66, 'F♯')], 1)).toEqual(['♮', '', '♯', '']);
  });
  it('in C, sharps and flats show as written', () => {
    expect(marks([ev(0, 66, 'F♯'), ev(1, 70, 'B♭'), ev(2, 71, 'B')], 0)).toEqual(['♯', '♭', '♮']); // B after B♭ in the bar needs its natural
    expect(marks([ev(0, 70, 'B♭'), ev(4, 71, 'B')], 0)).toEqual(['♭', '']); // next bar, no sign
  });
  it('an accidental only covers its own octave', () => {
    expect(marks([ev(0, 65, 'F'), ev(1, 77, 'F')], 1)).toEqual(['♮', '♮']);
  });
});
