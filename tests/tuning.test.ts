import { describe, expect, it } from 'vitest';
import { INSTRUMENTS } from '../src/instruments/defs';
import { OPEN_STRINGS, RECORDED, TUNE_SET, tuneKindFor, tuneName, tuningVoice } from '../src/theory/tuning';

describe('tuning notes', () => {
  it('has the standard open strings', () => {
    const names = (k: keyof typeof OPEN_STRINGS) => OPEN_STRINGS[k].map(tuneName).join(' ');
    expect(names('guitar')).toBe('E A D G B E');
    expect(names('bass')).toBe('E A D G');
    expect(names('ukulele')).toBe('G C E A');
    expect(names('violin')).toBe('G D A E');
    expect(OPEN_STRINGS.guitar).toEqual(INSTRUMENTS.guitar.strings);
    expect(OPEN_STRINGS.bass).toEqual(INSTRUMENTS.bass.strings);
  });

  it('puts every note exactly in tune, from a recording close by', () => {
    const check = (set: keyof typeof RECORDED, midi: number) => {
      const { sample, rate } = tuningVoice(set, midi);
      const [at, cents] = RECORDED[set][sample];
      expect(at + cents / 100 + 12 * Math.log2(rate)).toBeCloseTo(midi, 6);
      expect(Math.abs(midi - at)).toBeLessThanOrEqual(2);
    };
    for (const k of ['guitar', 'bass', 'ukulele', 'violin'] as const) for (const m of OPEN_STRINGS[k]) check(TUNE_SET[k], m);
    for (let m = 48; m <= 83; m++) check('clarinet', m);
  });

  it('bowed and blown notes hold, plucked ones do not', () => {
    for (const [set, notes] of Object.entries(RECORDED)) for (const n of Object.values(notes)) expect(n[2] !== undefined, set).toBe(set === 'clarinet' || set === 'violin-open');
  });

  it('F on a B♭ clarinet is fingered G', () => expect(tuneName(65 + INSTRUMENTS.clarinet.transpose)).toBe('G'));

  it('opens on what the player holds', () => {
    expect(tuneKindFor('fiddle')).toBe('violin');
    expect(tuneKindFor('bass')).toBe('bass');
    expect(tuneKindFor('clarinet')).toBe('any');
  });
});
