import { describe, expect, it } from 'vitest';
import { audibleNotes, barsOf, beatAt, chordFor, keyMove, ListenAnalysis, readAnalysis, romanOf, simpleChord, spanAt, timeAt } from '../src/theory/listen';

const beats = [0.5, 1.0, 1.5, 2.1, 2.7, 3.3];

describe('time and beats', () => {
  it('finds the beat for a moment, between beats too', () => {
    expect(beatAt(beats, 0.5)).toBe(0);
    expect(beatAt(beats, 1.25)).toBeCloseTo(1.5);
    expect(beatAt(beats, 2.4)).toBeCloseTo(3.5);
  });
  it('carries on at the edge tempos before the first beat and after the last', () => {
    expect(beatAt(beats, 0)).toBeCloseTo(-1);
    expect(beatAt(beats, 3.9)).toBeCloseTo(6);
  });
  it('time and beat are the inverse of each other', () => {
    for (const b of [-0.5, 0, 1.25, 3.9, 4.5, 6.2]) expect(beatAt(beats, timeAt(beats, b))).toBeCloseTo(b);
  });
});

describe('sections', () => {
  const spans = [
    { startBeat: 0, endBeat: 4 },
    { startBeat: 4, endBeat: 6 },
    { startBeat: 6, endBeat: 12 },
  ];
  it('finds the section sounding at a beat', () => {
    expect(spanAt(spans, 0)).toBe(0);
    expect(spanAt(spans, 3.99)).toBe(0);
    expect(spanAt(spans, 4)).toBe(1);
    expect(spanAt(spans, 11.5)).toBe(2);
    expect(spanAt(spans, 12)).toBe(-1);
    expect(spanAt(spans, -1)).toBe(-1);
  });
});

describe('the analysis file', () => {
  it('rejects anything that is not one', () => {
    expect(readAnalysis({ hello: 1 })).toBeNull();
    expect(readAnalysis(null)).toBeNull();
  });
  it('fills in a missing key', () => {
    const a = readAnalysis({ woodshedListen: 1, beats: [0, 1, 2], chords: [] });
    expect(a?.keys[0]).toEqual({ tonic: 'C', mode: 'major', startBeat: 0, endBeat: 3 });
  });
  it('lays out bars, with the pickup first', () => {
    const a = readAnalysis({ woodshedListen: 1, beats: Array.from({ length: 11 }, (_, i) => i / 2), chords: [], firstDownbeat: 2, beatsPerBar: 4 }) as ListenAnalysis;
    expect(barsOf(a)).toEqual([
      [0, 1],
      [2, 3, 4, 5],
      [6, 7, 8, 9],
      [10],
    ]);
  });
});

describe('chords for players', () => {
  it('simple chords keep the triad', () => {
    expect(simpleChord('Cmaj7')).toBe('C');
    expect(simpleChord('Am7')).toBe('Am');
    expect(simpleChord('G7')).toBe('G');
    expect(simpleChord('Bm7b5')).toBe('Bdim');
    expect(simpleChord('Ebm6')).toBe('Ebm');
    expect(simpleChord('Bb/Ab')).toBe('Bb/Ab');
    expect(simpleChord('N')).toBe('N');
  });
  it('a B♭ instrument reads the chords a whole step up, spelled in its key', () => {
    expect(chordFor('Gm7', 2, { tonic: 'Bb', mode: 'major' })).toBe('Am7');
    expect(chordFor('Ebmaj7', 2, { tonic: 'Bb', mode: 'major' })).toBe('Fmaj7');
    expect(chordFor('F7', 9, { tonic: 'Bb', mode: 'major' })).toBe('D7');
    expect(chordFor('N', 2, { tonic: 'C', mode: 'major' })).toBe('N');
  });
  it('at concert pitch, roots are spelled the way the key writes them', () => {
    expect(chordFor('Gb', 0, { tonic: 'G', mode: 'minor' })).toBe('F#');
    expect(chordFor('A#m7', 0, { tonic: 'F', mode: 'major' })).toBe('Bbm7');
    expect(chordFor('Bb/Ab', 0, { tonic: 'Bb', mode: 'major' })).toBe('Bb/Ab');
  });
  it('names what the chord does in the key', () => {
    const bb = { tonic: 'Bb', mode: 'major' as const };
    expect(romanOf('Cm7', bb)).toBe('ii');
    expect(romanOf('F7', bb)).toBe('V7');
    expect(romanOf('Ebmaj7', bb)).toBe('IV');
    expect(romanOf('Gbmaj7', bb)).toBe('♭VI');
    expect(romanOf('N', bb)).toBe('');
  });
  it('names a key change', () => {
    expect(keyMove({ tonic: 'C', mode: 'major' }, { tonic: 'A', mode: 'minor' })).toBe('relative minor');
    expect(keyMove({ tonic: 'C', mode: 'major' }, { tonic: 'Eb', mode: 'major' })).toBe('up a minor 3rd');
    expect(keyMove({ tonic: 'D', mode: 'minor' }, { tonic: 'D', mode: 'major' })).toBe('parallel major');
  });
});

describe('parts', () => {
  const base = readAnalysis({ woodshedListen: 1, beats: [0, 1, 2], chords: [], notes: [[0, 1, 60, 0.5], [0.5, 1, 64, 0.5]], melody: [[0.5, 1, 64]] }) as ListenAnalysis;
  it('without parts, every note heard, the melody marked', () => {
    expect(audibleNotes(base, () => true)).toEqual([
      [0, 1, 60, 0.5, false],
      [0.5, 1, 64, 0.5, true],
    ]);
  });
  const split = { ...base, parts: { vocals: [[1, 2, 72]], bass: [[0, 2, 36]], keys: [[0, 1, 60, 0.4]] } };
  it('with parts, only the parts that are on; the voice is the melody; keys come from the piano stem', () => {
    expect(audibleNotes(split, (s) => s !== 'piano')).toEqual([
      [0, 2, 36, 0.6, false],
      [1, 2, 72, 0.8, true],
    ]);
    expect(audibleNotes(split, (s) => s === 'piano')).toEqual([[0, 1, 60, 0.4, false]]);
  });
  it('a lead line from an instrument follows the stem it came from', () => {
    const lead = { ...base, parts: { lead: [[0, 1, 70]] }, leadStem: 'other' };
    expect(audibleNotes(lead, (s) => s === 'other')).toHaveLength(1);
    expect(audibleNotes(lead, (s) => s === 'vocals')).toHaveLength(0);
  });
});
