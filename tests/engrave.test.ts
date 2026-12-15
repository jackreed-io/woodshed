import { describe, expect, it } from "vitest";
import { beamGroups } from '../src/theory/engrave';

describe('beams', () => {
  const n = (beat: number, dur: string) => ({ beat, p: { dur: dur as never } });
  it('joins eighths in pairs, one beat at a time', () => {
    expect(beamGroups([n(0, '8'), n(0.5, '8'), n(1, '8'), n(1.5, '8')])).toEqual([[0, 2], [2, 4]]);
  });
  it('joins four sixteenths, and a dotted eighth with its sixteenth', () => {
    expect(beamGroups([n(0, '16'), n(0.25, '16'), n(0.5, '16'), n(0.75, '16'), n(1, '8d'), n(1.75, '16')])).toEqual([[0, 4], [4, 6]]);
  });
  it('a lone eighth, a quarter or a rest between them is not beamed', () => {
    expect(beamGroups([n(0, 'q'), n(1, '8'), n(2, '8'), n(2.5, 'q')])).toEqual([]);
    // eighth, (eighth rest), eighth: the rest breaks the beam
    expect(beamGroups([n(0, '8'), n(1.5, '8')])).toEqual([]);
  });
});
