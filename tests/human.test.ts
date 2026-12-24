import { describe, expect, it } from 'vitest';
import { humanize, Player, roll } from '../src/audio/human';

const players: Player[] = ['cymbal', 'drum', 'bass', 'keys', 'lead'];
const seeded = (s: number) => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

describe('how human the band plays', () => {
  it('is dead on the beat at 0', () => {
    for (const p of players) for (let i = 0; i < 32; i++) expect(humanize(p, 0, i)).toEqual({ dt: 0, v: 1 });
    expect(roll(0)).toBe(0);
  });
  it('wanders more as it goes up, and never far enough to sound wrong', () => {
    const spread = (h: number, p: Player) => {
      const r = seeded(7);
      return Math.max(...Array.from({ length: 400 }, (_, i) => Math.abs(humanize(p, h, i, r).dt)));
    };
    for (const p of players) {
      expect(spread(1, p)).toBeGreaterThan(spread(0.3, p));
      expect(spread(1, p)).toBeLessThan(0.04);
    }
  });
  it('sits the bass ahead of the piano', () => {
    const mean = (p: Player) => {
      const r = seeded(3);
      return Array.from({ length: 800 }, (_, i) => humanize(p, 1, i, r).dt).reduce((a, b) => a + b, 0) / 800;
    };
    expect(mean('bass')).toBeLessThan(mean('cymbal'));
    expect(mean('cymbal')).toBeLessThan(mean('keys'));
  });
});
