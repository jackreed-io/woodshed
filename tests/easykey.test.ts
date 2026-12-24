import { describe, expect, it } from 'vitest';
import { easyShift, gentleTempo, keyCost } from '../src/theory/easyKey';
import { INSTRUMENT_ORDER, INSTRUMENTS } from '../src/instruments/defs';
import { mod12, pcOf } from '../src/theory/keys';

describe('an easy key', () => {
  it('gives every instrument one sharp or flat at most, from any key', () => {
    for (const id of INSTRUMENT_ORDER)
      for (const mode of ['major', 'minor'] as const)
        for (const tonic of ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']) {
          const s = easyShift({ tonic, mode }, INSTRUMENTS[id].transpose, id);
          expect(keyCost(mod12(pcOf(tonic) + INSTRUMENTS[id].transpose + s), mode, id), `${id} ${tonic} ${mode}`).toBeLessThanOrEqual(1);
          expect(Math.abs(s)).toBeLessThanOrEqual(6);
        }
  });
  it('leaves an easy song where it is', () => {
    expect(easyShift({ tonic: 'F', mode: 'major' }, 2, 'clarinet')).toBe(0); // reads G
    expect(easyShift({ tonic: 'G', mode: 'major' }, 0, 'guitar')).toBe(0);
  });
  it('starts new players slower, and leaves the rest alone', () => {
    expect(gentleTempo(120, 1)).toBe(84);
    expect(gentleTempo(120, 2)).toBe(96);
    expect(gentleTempo(120, 3)).toBe(120);
    expect(gentleTempo(76, 1)).toBe(76);
    expect(gentleTempo(88, 1)).toBe(72);
  });
});
