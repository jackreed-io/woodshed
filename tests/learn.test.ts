import { describe, expect, it } from 'vitest';
import { learnSteps, nextStep, pieceLength, stepOfLoop } from '../src/theory/learn';

describe('learning a tune in pieces', () => {
  it('cuts an eight-bar tune into four two-bar pieces, then pairs, then the whole, then riffing', () => {
    const s = learnSteps(8);
    expect(s.map((x) => x.label)).toEqual(['A', 'B', 'C', 'D', 'A+B', 'C+D', 'Whole tune', 'Riff on it']);
    expect(s[1].bars).toEqual([2, 3]);
    expect(s[5].bars).toEqual([4, 7]);
  });
  it('uses one-bar pieces for a short tune and four-bar pieces for a long one, with halves when there are many', () => {
    expect(pieceLength(4)).toBe(1);
    expect(learnSteps(16).map((x) => x.label)).toEqual(['A', 'B', 'C', 'D', 'A+B', 'C+D', 'Whole tune', 'Riff on it']);
    expect(learnSteps(4).map((x) => x.label)).toEqual(['A', 'B', 'C', 'D', 'A+B', 'C+D', 'Whole tune', 'Riff on it']);
    const long = learnSteps(32);
    expect(long.filter((x) => x.kind === 'piece').map((x) => x.bars)).toEqual([[0, 3], [4, 7], [8, 11], [12, 15], [16, 19], [20, 23], [24, 27], [28, 31]]);
    expect(long.find((x) => x.label === 'A–D')?.bars).toEqual([0, 15]);
    expect(long.find((x) => x.label === 'E–H')?.bars).toEqual([16, 31]);
  });
  it('an odd piece at the end is shorter, and is never paired with nothing', () => {
    const s = learnSteps(10);
    expect(s.filter((x) => x.kind === 'piece').map((x) => x.bars)).toEqual([[0, 1], [2, 3], [4, 5], [6, 7], [8, 9]]);
    expect(s.filter((x) => x.kind === 'join').map((x) => x.label)).toEqual(['A+B', 'C+D']);
  });
  it('suggests the first step that is not comfortable yet, and knows which step a loop is', () => {
    const s = learnSteps(8);
    expect(nextStep(s, {})?.id).toBe('A');
    expect(nextStep(s, { A: 'comfortable', B: 'learned' })?.id).toBe('B');
    expect(nextStep(s, { A: 'comfortable' }, 'A')?.id).toBe('B');
    expect(stepOfLoop(s, [2, 3], 8, false)?.id).toBe('B');
    expect(stepOfLoop(s, null, 8, false)?.id).toBe('whole');
    expect(stepOfLoop(s, null, 8, true)?.id).toBe('riff');
    expect(stepOfLoop(s, [1, 2], 8, false)).toBeUndefined();
  });
});
