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

import { octaveInto, quantizeLine } from '../src/theory/listen';

describe('playing along: a transcribed line on the beat grid', () => {
  const grid = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4]; // 120 bpm, a beat every half second
  it('snaps starts and ends to sixteenths', () => {
    expect(quantizeLine([[0.02, 0.49, 60]], grid)).toEqual([{ start: 0, beats: 1, midi: 60 }]);
    expect(quantizeLine([[0.13, 0.36, 62]], grid)).toEqual([{ start: 0.25, beats: 0.5, midi: 62 }]);
  });
  it('a very short note still lasts a sixteenth', () => {
    expect(quantizeLine([[1.0, 1.03, 64]], grid)).toEqual([{ start: 2, beats: 0.25, midi: 64 }]);
  });
  it('a gap under half a beat is closed; a longer one stays a rest', () => {
    // 60 ends at beat 1, 62 starts at 1.25 (a breath): joined. 62 ends at 2, 64 starts at 3: a rest
    expect(quantizeLine([[0, 0.5, 60], [0.62, 1.0, 62], [1.5, 2.0, 64]], grid)).toEqual([
      { start: 0, beats: 1.25, midi: 60 },
      { start: 1.25, beats: 0.75, midi: 62 },
      { start: 3, beats: 1, midi: 64 },
    ]);
  });
  it('one note at a time: a new note cuts the last one short; a second note at the same moment is dropped', () => {
    expect(quantizeLine([[0, 1.0, 60], [0.5, 1.0, 62], [0.5, 0.9, 67]], grid)).toEqual([
      { start: 0, beats: 1, midi: 60 },
      { start: 1, beats: 1, midi: 62 },
    ]);
  });
});

describe('playing along: into the instrument', () => {
  it('moves a line by octaves to the middle of the range', () => {
    expect(octaveInto([36, 38, 40, 41, 43], 55, 79)).toBe(24); // a bass line up two octaves for clarinet
    expect(octaveInto([67, 69, 71], 55, 79)).toBe(0);
    expect(octaveInto([84, 86, 88], 55, 79)).toBe(-24); // 60–64 sits nearer the middle (67) than 72–76
    expect(octaveInto([], 55, 79)).toBe(0);
  });
});
