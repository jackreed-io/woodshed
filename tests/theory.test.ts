import { describe, expect, it } from 'vitest';
import { Scale } from 'tonal';
import { intervalToDegree, parseChord, transposeChordSymbol } from '../src/theory/chords';
import { octaveForSpelling, parseKey, spellPcInKey, transposeKey } from '../src/theory/keys';
import { chordScaleFor } from '../src/theory/scales';
import { buildToneSet, placeInRange } from '../src/theory/layers';

const key = (s: string) => parseKey(s)!;
const chord = (s: string) => parseChord(s)!;
const names = (s: string, k: string, layers: Parameters<typeof buildToneSet>[0]['layers']) =>
  buildToneSet({ chord: s ? chord(s) : null, key: key(k), layers }).tones.map((t) => t.name);

describe('keys', () => {
  it('parses key names', () => {
    expect(parseKey('Bb')).toEqual({ tonic: 'Bb', mode: 'major' });
    expect(parseKey('F#m')).toEqual({ tonic: 'F#', mode: 'minor' });
    expect(parseKey('a minor')).toEqual({ tonic: 'A', mode: 'minor' });
    expect(parseKey('H')).toBeNull();
  });

  it('transposes keys up a major 2nd for B♭ instruments with sane spellings', () => {
    expect(transposeKey(key('C'), 2).tonic).toBe('D');
    expect(transposeKey(key('Bb'), 2).tonic).toBe('C');
    expect(transposeKey(key('F'), 2).tonic).toBe('G');
    expect(transposeKey(key('E'), 2).tonic).toBe('F#');
    expect(transposeKey(key('B'), 2).tonic).toBe('Db'); // not C# major (7 sharps)
    expect(transposeKey(key('Am'), 2)).toEqual({ tonic: 'B', mode: 'minor' });
  });

  it('spells non-diatonic roots by function', () => {
    expect(spellPcInKey(10, key('G'))).toBe('Bb'); // bIII in G, not A#
    expect(spellPcInKey(2, key('E'))).toBe('D'); // bVII in E
    expect(spellPcInKey(8, key('Am'))).toBe('G#'); // leading tone in A minor
    expect(spellPcInKey(6, key('C'))).toBe('F#');
    expect(spellPcInKey(2, key('Db'))).toBe('D'); // bII of Db: never Ebb
  });

  it('assigns octaves for enharmonic edge spellings', () => {
    expect(octaveForSpelling(60, 'C')).toBe(4);
    expect(octaveForSpelling(60, 'B#')).toBe(3);
    expect(octaveForSpelling(59, 'Cb')).toBe(4);
    expect(octaveForSpelling(61, 'Db')).toBe(4);
  });
});

describe('chords', () => {
  it('parses common symbols including jazz shorthand', () => {
    expect(chord('Dm7').notes).toEqual(['D', 'F', 'A', 'C']);
    expect(chord('C-7').notes).toEqual(['C', 'Eb', 'G', 'Bb']);
    expect(chord('C^7').notes).toEqual(['C', 'E', 'G', 'B']);
    expect(chord('CΔ').notes).toEqual(['C', 'E', 'G', 'B']);
    expect(chord('Bø').notes).toEqual(['B', 'D', 'F', 'A']);
    expect(chord('B°7').notes).toEqual(['B', 'D', 'F', 'Ab']);
    expect(chord('B♭7').root).toBe('Bb');
  });

  it('keeps slash basses separate from the chord quality', () => {
    const c = chord('C/E');
    expect(c.bass).toBe('E');
    expect(c.notes).toEqual(['C', 'E', 'G']);
    expect(chord('C6/9').bass).toBeUndefined();
  });

  it('falls back to a triad on unknown qualities and flags it', () => {
    const c = chord('Gwhatever');
    expect(c.known).toBe(false);
    expect(c.notes).toEqual(['G', 'B', 'D']);
    expect(parseChord('N.C.')).toBeNull();
  });

  it('transposes chord symbols into the written key', () => {
    const d = key('D');
    expect(transposeChordSymbol('Cmaj7', 2, d)).toBe('Dmaj7');
    expect(transposeChordSymbol('Dm7', 2, d)).toBe('Em7');
    expect(transposeChordSymbol('G7', 2, d)).toBe('A7');
    expect(transposeChordSymbol('Bb7', 2, key('G'))).toBe('C7');
    expect(transposeChordSymbol('C/E', 2, d)).toBe('D/F#');
    // Concert A blues → written B blues
    const b = transposeKey(key('A'), 2);
    expect(['A7', 'D7', 'E7'].map((s) => transposeChordSymbol(s, 2, b))).toEqual(['B7', 'E7', 'F#7']);
  });

  it('labels chord degrees', () => {
    expect(['1P', '3m', '5d', '7m', '9M', '11A', '13m', '7d', '5A'].map(intervalToDegree)).toEqual([
      '1', 'b3', 'b5', 'b7', '9', '#11', 'b13', 'bb7', '#5',
    ]);
  });
});

describe('chord scales', () => {
  const pick = (c: string, k: string) => chordScaleFor(chord(c), key(k)).type;

  it('uses modes of the key for diatonic chords', () => {
    expect(pick('Dm7', 'C')).toBe('dorian');
    expect(pick('G7', 'C')).toBe('mixolydian');
    expect(pick('Cmaj7', 'C')).toBe('major');
    expect(pick('Fmaj7', 'C')).toBe('lydian');
    expect(pick('Em7', 'C')).toBe('phrygian');
    expect(pick('Am7', 'C')).toBe('aeolian');
    expect(pick('Bm7b5', 'C')).toBe('locrian');
    expect(pick('Am7', 'Am')).toBe('aeolian');
    expect(pick('Dm7', 'Am')).toBe('dorian');
  });

  it('handles blues and non-diatonic dominants', () => {
    expect(pick('A7', 'A')).toBe('mixolydian');
    expect(pick('D7', 'A')).toBe('mixolydian');
    expect(pick('E7', 'Am')).toBe('phrygian dominant');
    expect(pick('E7b9', 'Am')).toBe('phrygian dominant');
    expect(pick('G7alt', 'C')).toBe('altered');
    expect(pick('G7#11', 'C')).toBe('lydian dominant');
    expect(pick('G7#5', 'C')).toBe('whole tone');
  });

  it('handles diminished, minor-major and borrowed chords', () => {
    expect(pick('Bdim7', 'F')).toBe('diminished');
    expect(pick('CmMaj7', 'Cm')).toBe('melodic minor');
    expect(pick('Bbmaj7', 'C')).toBe('lydian');
    expect(pick('Cm7', 'F')).toBe('dorian');
    expect(pick('Cm6', 'Cm')).toBe('dorian');
  });

  it('every scale type we can return exists in tonal and contains the chord', () => {
    const cases: [string, string][] = [
      ['Dm7', 'C'], ['G7', 'C'], ['Cmaj7', 'C'], ['Bm7b5', 'C'], ['Bdim7', 'F'], ['G7alt', 'C'], ['G7#9', 'C'],
      ['G7b9', 'C'], ['G7#11', 'C'], ['G7#5', 'C'], ['CmMaj7', 'Cm'], ['Cmaj7#5', 'C'], ['Csus4', 'C'],
      ['C7sus4', 'F'], ['E5', 'E'], ['Ab7', 'Cm'], ['E7', 'Am'], ['Dbmaj7', 'C'], ['D', 'C'], ['Cdim', 'C'],
    ];
    for (const [c, k] of cases) {
      const ch = chord(c);
      const s = chordScaleFor(ch, key(k));
      expect(Scale.get(`C ${s.type}`).empty, `${s.type} exists`).toBe(false);
      expect(s.notes.length, `${c}: notes`).toBeGreaterThanOrEqual(5);
      const pcs = Scale.get(`${ch.root} ${s.type}`).chroma;
      for (const pc of ch.pcs) {
        const rel = (pc - ch.rootPc + 12) % 12;
        expect(pcs[rel], `${c} over ${s.type}: chord tone ${rel} in scale`).toBe('1');
      }
    }
  });
});

describe('tone layers', () => {
  it('shows chord tones with structural roles', () => {
    const set = buildToneSet({ chord: chord('Dm7'), key: key('C'), layers: ['chordTones'] });
    expect(set.tones.map((t) => [t.name, t.role, t.chordDegree])).toEqual([
      ['C', 'seventh', 'b7'],
      ['D', 'root', '1'],
      ['F', 'third', 'b3'],
      ['A', 'fifth', '5'],
    ]);
  });

  it('chord tones keep their role when a scale layer is added', () => {
    const set = buildToneSet({ chord: chord('G7'), key: key('C'), layers: ['chordTones', 'chordScale'] });
    expect(set.tones).toHaveLength(7);
    expect(set.tones.find((t) => t.name === 'B')!.role).toBe('third');
    expect(set.tones.find((t) => t.name === 'A')!.role).toBe('scale');
    expect(set.chordScale!.label).toBe('G Mixolydian');
  });

  it('builds key-wide scales that ignore the chord', () => {
    expect(names('D7', 'A', ['blues'])).toEqual(['C', 'D', 'Eb', 'E', 'G', 'A']);
    expect(names('D7', 'A', ['minorPentatonic'])).toEqual(['C', 'D', 'E', 'G', 'A']);
    expect(names('', 'C', ['majorPentatonic'])).toEqual(['C', 'D', 'E', 'G', 'A']);
    expect(names('', 'Am', ['keyScale'])).toEqual(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
  });

  it('marks the blue note, and the key centre when no chord layer is on', () => {
    const set = buildToneSet({ chord: chord('A7'), key: key('A'), layers: ['blues'] });
    expect(set.tones.find((t) => t.name === 'Eb')!.role).toBe('blue');
    expect(set.tones.find((t) => t.name === 'A')!.role).toBe('tonic');
  });

  it('guide tones are the 3rd and 7th', () => {
    expect(names('G7', 'C', ['guideTones'])).toEqual(['F', 'B']);
    expect(names('C6', 'C', ['guideTones'])).toEqual(['E', 'A']);
  });

  it('places notes across a written range', () => {
    const set = buildToneSet({ chord: chord('Em7'), key: key('D'), layers: ['chordTones'] });
    // Clarinet low register, written E3..Bb4
    expect(placeInRange(set.tones, 52, 70).map((n) => n.midi)).toEqual([52, 55, 59, 62, 64, 67]);
  });
});

describe('spelling of key-wide scales', () => {
  it('avoids C♭/F♭/E♯/B♯ and double flats in blues and pentatonic scales', () => {
    for (const tonic of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']) {
      const all = [
        ...names('', tonic, ['blues']),
        ...names('', tonic, ['minorPentatonic']),
        ...names('', tonic, ['majorPentatonic']),
      ];
      for (const n of all) expect(n, `${tonic}: ${n}`).toMatch(/^([ACDG][#b]?|[EB]b?|F#?)$/);
    }
    expect(names('', 'F', ['blues'])).toContain('B');
  });
});
