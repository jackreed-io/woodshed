import { describe, expect, it } from 'vitest';
import { CLARINET_FINGERINGS, CLARINET_HIGH, CLARINET_LOW, clarinetFingerings } from '../src/instruments/clarinetFingerings';
import { CLARINET_IN_C, instrumentDef, INSTRUMENTS } from '../src/instruments/defs';
import { fretDots } from '../src/instruments/fretboard';
import { soundingMidi, writtenContext } from '../src/instruments/transpose';
import { parseChord } from '../src/theory/chords';
import { parseKey } from '../src/theory/keys';
import { buildToneSet } from '../src/theory/layers';

describe('clarinet fingerings', () => {
  it('covers every semitone from E3 to G6', () => {
    for (let m = CLARINET_LOW; m <= CLARINET_HIGH; m++) {
      expect(clarinetFingerings(m).length, `midi ${m}`).toBeGreaterThanOrEqual(1);
    }
    expect(Object.keys(CLARINET_FINGERINGS)).toHaveLength(CLARINET_HIGH - CLARINET_LOW + 1);
  });

  it('clarion notes are the chalumeau fingering a 12th below plus the register key', () => {
    // B4..C6 (71..84) vs E3..F4 (52..65)
    for (let m = 71; m <= 84; m++) {
      const upper = clarinetFingerings(m)[0].keys;
      const lower = clarinetFingerings(m - 19)[0].keys;
      expect(upper, `midi ${m}`).toEqual(['reg', ...lower]);
    }
  });

  it('matches well-known landmark fingerings', () => {
    const keys = (m: number) => [...clarinetFingerings(m)[0].keys].sort();
    expect(keys(67)).toEqual([]); // open G
    expect(keys(60)).toEqual(['L1', 'L2', 'L3', 'thumb']); // middle C: thumb + three fingers
    expect(keys(65)).toEqual(['thumb']); // F4: thumb only
    expect(keys(70)).toEqual(['A', 'reg']); // throat Bb
    expect(keys(84)).toEqual(['reg', 'thumb']); // high C
  });

  it('pitch drops as more holes are covered within a register', () => {
    const holes = (m: number) => clarinetFingerings(m)[0].keys.filter((k) => /^[LR][123]$|^thumb$/.test(k)).length;
    // G3 A3 C4 D4 E4 F4 (naturals with no extra keys)
    expect([55, 57, 60, 62, 64, 65].map(holes)).toEqual([7, 6, 4, 3, 2, 1]);
  });
});

describe('transposition for the player', () => {
  it('B♭ clarinet reads a major 2nd above concert pitch', () => {
    const ctx = writtenContext(INSTRUMENTS.clarinet, parseKey('C')!, 'Dm7');
    expect(ctx).toEqual({ key: { tonic: 'D', mode: 'major' }, symbol: 'Em7', transposed: true });
    // written D4 (62) sounds concert C4 (60)
    expect(soundingMidi(INSTRUMENTS.clarinet, 62)).toBe(60);
  });

  it('guitar, bass and keys keep concert names', () => {
    for (const id of ['guitar', 'bass', 'piano'] as const) {
      const ctx = writtenContext(INSTRUMENTS[id], parseKey('Eb')!, 'Bb7');
      expect(ctx.symbol).toBe('Bb7');
      expect(ctx.transposed).toBe(false);
    }
    // written E3 on guitar sounds E2 (the open low string)
    expect(soundingMidi(INSTRUMENTS.guitar, 52)).toBe(40);
  });
});

describe('fretboard', () => {
  it('finds chord tones on the guitar neck', () => {
    const set = buildToneSet({ chord: parseChord('A7')!, key: parseKey('A')!, layers: ['chordTones'] });
    const dots = fretDots(INSTRUMENTS.guitar.strings!, 5, set.tones);
    const at = (s: number, f: number) => dots.find((d) => d.string === s && d.fret === f)?.tone.name;
    expect(at(0, 5)).toBe('A'); // 6th string, 5th fret
    expect(at(0, 0)).toBe('E'); // open low E is the 5th of A7
    expect(at(1, 0)).toBe('A'); // open A
    expect(at(3, 0)).toBe('G'); // open G is the b7
    expect(at(4, 2)).toBe('C#');
    expect(at(0, 1)).toBeUndefined(); // F is not in A7
  });
});

describe('a B♭ clarinet read in C', () => {
  it('reads concert pitch: keys and chords are not transposed', () => {
    const ctx = writtenContext(CLARINET_IN_C, { tonic: 'Bb', mode: 'major' }, 'Cm7');
    expect(ctx).toEqual({ key: { tonic: 'Bb', mode: 'major' }, symbol: 'Cm7', transposed: false });
    expect(writtenContext(INSTRUMENTS.clarinet, { tonic: 'Bb', mode: 'major' }, 'Cm7').symbol).toBe('Dm7');
    expect(instrumentDef('clarinet', 'c')).toBe(CLARINET_IN_C);
    expect(instrumentDef('clarinet', 'bb')).toBe(INSTRUMENTS.clarinet);
    expect(instrumentDef('guitar', 'c')).toBe(INSTRUMENTS.guitar);
  });

  it('fingers each note a whole step above where it is read, so it sounds as read', () => {
    const shift = CLARINET_IN_C.fingerShift!;
    expect(shift).toBe(2);
    // the note it reads as C4 sounds C4: that is the B♭ clarinet's written D4 (thumb and two fingers)
    expect(clarinetFingerings(60 + shift)[0]).toEqual(clarinetFingerings(62)[0]);
    expect(clarinetFingerings(62)[0].keys).toEqual(['thumb', 'L1', 'L2']);
    // reading B♭3 gives the all-left-hand "written C" fingering
    expect(clarinetFingerings(58 + shift)[0].keys).toEqual(['thumb', 'L1', 'L2', 'L3']);
  });

  it('has the same registers, a whole step lower, and a fingering for every note in them', () => {
    expect(CLARINET_IN_C.registers.map((r) => r.id)).toEqual(INSTRUMENTS.clarinet.registers.map((r) => r.id));
    CLARINET_IN_C.registers.forEach((r, i) => {
      expect([r.low, r.high]).toEqual([INSTRUMENTS.clarinet.registers[i].low - 2, INSTRUMENTS.clarinet.registers[i].high - 2]);
      for (let m = r.low; m <= r.high; m++) expect(clarinetFingerings(m + 2).length, `${m}`).toBeGreaterThan(0);
    });
  });
});
