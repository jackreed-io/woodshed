import { describe, expect, it } from 'vitest';
import { parseChart } from '../src/theory/chart';
import { reharmonise } from '../src/theory/subs';
import { grade, makePrompt, randomSymbol } from '../src/theory/trainer';

const chords = (text: string, ids: Parameters<typeof reharmonise>[1]) =>
  reharmonise(parseChart(text).chart, ids).chart.bars.map((b) => b.spans.map((s) => s.symbol).join(' ')).join(' | ');

describe('substitutions', () => {
  const twoFiveOne = 'key: C\n| Dm7 | G7 | Cmaj7 | Cmaj7 |';
  it('tritone sub replaces a resolving dominant', () => {
    expect(chords(twoFiveOne, ['tritone'])).toBe('Dm7 | Db7 | Cmaj7 | Cmaj7');
  });
  it('backdoor dominant', () => {
    expect(chords(twoFiveOne, ['backdoor'])).toBe('Dm7 | Bb7 | Cmaj7 | Cmaj7');
  });
  it('secondary dominants point at the next chord, and skip existing V–I', () => {
    expect(chords('key: C\n| Cmaj7 | Dm7 | G7 | Cmaj7 |', ['secondary'])).toBe('Cmaj7 A7 | Dm7 D7 | G7 | Cmaj7');
  });
  it('adds a ii before a V, minor ii before a minor target', () => {
    expect(chords('key: F\n| F | C7 | F | F |', ['iiV'])).toBe('F | Gm7 C7 | F | F');
    expect(chords('key: Am\n| E7 | Am | Am | Am |', ['iiV'])).toBe('Bm7b5 E7 | Am | Am | Am');
    expect(chords(twoFiveOne, ['iiV'])).toBe('Dm7 | G7 | Cmaj7 | Cmaj7'); // already there
  });
  it('passing diminished and minor iv', () => {
    expect(chords('key: C\n| Cmaj7 | Dm7 | G7 | C |', ['passingDim'])).toBe('Cmaj7 C#dim7 | Dm7 | G7 | C');
    expect(chords('key: C\n| C | F | C | G7 |', ['minorIV'])).toBe('C | F Fm6 | C | G7');
  });
  it('combines, marks and explains every change, and every new chord parses', () => {
    const { chart, changes } = reharmonise(parseChart('key: C\n| Cmaj7 | Am7 | Dm7 | G7 |\n| Cmaj7 | F | Dm7 | G7 |').chart, ['secondary', 'tritone', 'iiV', 'passingDim', 'minorIV']);
    expect(changes.length).toBeGreaterThan(3);
    for (const c of changes) expect(c.why.length).toBeGreaterThan(10);
    for (const bar of chart.bars) {
      expect(bar.spans.reduce((t, s) => t + s.beats, 0)).toBe(4);
      for (const s of bar.spans) if (s.symbol) expect(parseChartChordOk(s.symbol), s.symbol).toBe(true);
    }
    expect(chart.bars.some((b) => b.spans.some((s) => s.sub))).toBe(true);
  });
});

function parseChartChordOk(symbol: string) {
  return parseChart(`| ${symbol} |`).warnings.length === 0;
}

describe('voicing trainer', () => {
  it('grades by pitch classes and bottom note, in any octave', () => {
    const p = makePrompt('G7', 'piano', 'rootless-b')!; // F A B E
    expect(grade(p.target, p.target).correct).toBe(true);
    expect(grade(p.target, p.target.map((m) => m + 12)).correct).toBe(true);
    const wrongBass = grade(p.target, [64, 65, 69, 71]); // E on the bottom
    expect(wrongBass.correct).toBe(false);
    expect(wrongBass.bassOk).toBe(false);
    const missing = grade(p.target, [65, 69, 71]);
    expect(missing.missing).toEqual([4]);
    expect(grade(p.target, [65, 69, 71, 76, 61]).wrong).toEqual([61]);
  });
  it('makes prompts for piano and guitar from random chords', () => {
    let seed = 1;
    const rand = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 40; i++) {
      const s = randomSymbol(rand);
      expect(makePrompt(s, 'piano', 'rootless-a'), s).not.toBeNull();
      expect(makePrompt(s, 'guitar', 'shell6'), s).not.toBeNull();
    }
  });
});

describe('reharm rush helpers', () => {
  it('offers every substitution that changes a bar, and swaps just that bar', async () => {
    const { subOptionsForBar, withBar } = await import('../src/theory/subs');
    const { chart } = parseChart('key: C\n| Dm7 | G7 | Cmaj7 | Cmaj7 |');
    const opts = subOptionsForBar(chart, 1);
    expect(opts.map((o) => o.id).sort()).toEqual(['backdoor', 'tritone']);
    expect(opts.find((o) => o.id === 'tritone')!.result).toBe('Db7');
    const next = withBar(chart, 1, opts[0].spans);
    expect(next.bars[0]).toBe(chart.bars[0]);
    expect(next.bars[1].spans).toEqual(opts[0].spans);
    expect(subOptionsForBar(chart, 0).map((o) => o.id)).toContain('secondary');
  });
});

import { REHARM_LEVELS, reharmLevel, reharmoniseSome } from '../src/theory/subs';
import { parseChart as parseChartForLevels } from '../src/theory/chart';

describe('reharmonisation by degrees', () => {
  const chart = parseChartForLevels('key: F\n| F7 | Bb7 | F7 | F7 | Bb7 | Bb7 | F7 | D7 | Gm7 | C7 | F7 D7 | Gm7 C7 |').chart;
  const at = (level: number) => reharmoniseSome(chart, REHARM_LEVELS[level].subs, REHARM_LEVELS[level].every);
  it('each level keeps the moves of the one before and adds more', () => {
    for (let i = 1; i < REHARM_LEVELS.length; i++) {
      for (const id of REHARM_LEVELS[i - 1].subs) expect(REHARM_LEVELS[i].subs).toContain(id);
      expect(REHARM_LEVELS[i].subs.length).toBeGreaterThan(REHARM_LEVELS[i - 1].subs.length);
      if (i > 1) expect(REHARM_LEVELS[i].every).toBeLessThanOrEqual(REHARM_LEVELS[i - 1].every);
    }
  });
  it('recognises a level from its substitutions and how often they apply', () => {
    expect(reharmLevel([])).toBe(0);
    expect(reharmLevel(['iiV', 'secondary'], 2)).toBe(2);
    expect(reharmLevel(['iiV', 'secondary'], 1)).toBeNull();
    expect(reharmLevel(['tritone'])).toBeNull();
  });
  it('changes nothing when off and more as the level rises', () => {
    const counts = [0, 1, 2, 3, 4].map((l) => at(l).changes.length);
    expect(counts[0]).toBe(0);
    expect(counts[1]).toBeGreaterThan(0);
    expect(counts[2]).toBeGreaterThanOrEqual(counts[1]);
    expect(counts[3]).toBeGreaterThan(counts[2]);
    expect(counts[4]).toBeGreaterThanOrEqual(counts[3]);
  });
  it('gentle only touches the last bar of every four and leaves the rest as written', () => {
    const g = at(1);
    expect(g.chart.bars).toHaveLength(chart.bars.length);
    for (const c of g.changes) expect(c.bar % 4).toBe(3);
    g.chart.bars.forEach((b, i) => {
      if (i % 4 !== 3) expect(b.spans.map((s) => s.symbol)).toEqual(chart.bars[i].spans.map((s) => s.symbol));
    });
    expect(g.changes.length).toBeLessThanOrEqual(3);
  });
});
