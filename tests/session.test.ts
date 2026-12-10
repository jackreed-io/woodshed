import { describe, expect, it } from 'vitest';
import { buildSession, buildWarmup, dayNumber } from '../src/theory/session';
import { sightReading, SIGHT_READING } from '../src/theory/sightread';

describe("today's session", () => {
  it('has five steps: warm-up, scale, study, tune, riff on the same tune', () => {
    for (let level = 1; level <= 5; level++) {
      const s = buildSession(SIGHT_READING, level, 20000, 'bb');
      expect(s.map((x) => x.title)).toEqual(['Warm up', 'Scale of the day', 'Study', 'Read a tune', 'Riff on it']);
      const byId = (id?: string) => SIGHT_READING.find((p) => p.id === id)!;
      expect(byId(s[0].pieceId).kind).toBe('warmup');
      expect(byId(s[2].pieceId).kind).toBe('study');
      expect(['tune', 'blues']).toContain(byId(s[3].pieceId).kind);
      expect(s[4].pieceId).toBe(s[3].pieceId);
      expect([s[3].play, s[4].play, s[4].jazz]).toEqual(['tune', 'free', 1]);
      // nothing above the chosen level
      for (const x of s) if (x.pieceId) expect(byId(x.pieceId).level).toBeLessThanOrEqual(level);
    }
  });

  it('warms up over the break from level 4', () => {
    expect(['sr-long-tones-low', 'wu-long-tones-down']).toContain(buildSession(SIGHT_READING, 3, 1, 'bb')[0].pieceId);
    expect(buildSession(SIGHT_READING, 4, 1, 'bb')[0].pieceId).toBe('sr-long-tones-break');
  });

  it('changes from day to day', () => {
    const days = Array.from({ length: 7 }, (_, d) => buildSession(SIGHT_READING, 3, 20000 + d, 'bb'));
    expect(new Set(days.map((s) => s[3].pieceId)).size).toBeGreaterThan(1);
    expect(new Set(days.map((s) => s[1].scale!.tonicPc)).size).toBeGreaterThan(1);
    expect(dayNumber(new Date(2026, 11, 9))).toBe(dayNumber(new Date(2026, 11, 9, 23, 59)));
  });

  it('a player reading in C gets scales in the keys whose fingerings are the easy ones', () => {
    const bb = buildSession(SIGHT_READING, 1, 5, 'bb')[1].scale!.tonicPc;
    const c = buildSession(sightReading('c'), 1, 5, 'c')[1].scale!.tonicPc;
    expect((c + 2) % 12).toBe(bb);
  });
});

describe('quick warm-up', () => {
  it('starts with long tones and has four warm-ups, none above the level', () => {
    for (let level = 1; level <= 5; level++) {
      const w = buildWarmup(SIGHT_READING, level, 3);
      expect(w).toHaveLength(4);
      const ps = w.map((x) => SIGHT_READING.find((p) => p.id === x.pieceId)!);
      expect(ps.every((p) => p.kind === 'warmup' && p.level <= level)).toBe(true);
      expect(ps[0].id).toContain('long-tones');
      expect(new Set(ps.map((p) => p.id)).size).toBe(4);
    }
    expect(buildWarmup(SIGHT_READING, 4, 1)[0].pieceId).toBe('sr-long-tones-break');
  });
});
