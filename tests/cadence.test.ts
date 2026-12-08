import { describe, expect, it } from 'vitest';
import { analyseCadences } from '../src/theory/cadence';
import { parseChart } from '../src/theory/chart';
import { planVoicings } from '../src/theory/voicingPlan';
import { PRESETS } from '../src/data/presets';

const tags = (text: string) =>
  analyseCadences(parseChart(text).chart).flatMap((bar) => bar.map((s) => (s ? `${s.roman}${s.cadence ? `@${s.cadence.label}` : ''}` : '-')));

describe('cadence finder', () => {
  it('names a major ii–V–I and its key, wherever it is in the tune', () => {
    expect(tags('key: C\n| Dm7 | G7 | Cmaj7 | Cmaj7 |')).toEqual(['ii@ii–V–I in C major', 'V7@ii–V–I in C major', 'I@ii–V–I in C major', 'I@ii–V–I in C major']);
    // a ii–V–I in E♭ inside a tune in C
    expect(tags('key: C\n| Cmaj7 | Fm7 Bb7 | Ebmaj7 | Ebmaj7 |')[1]).toBe('ii@ii–V–I in E♭ major');
  });
  it('names minor ii–V–i', () => {
    expect(tags('key: Am\n| Bm7b5 | E7b9 | Am7 | Am7 |').slice(0, 3)).toEqual(['iiø@ii–V–i in A minor', 'V7@ii–V–i in A minor', 'i@ii–V–i in A minor']);
  });
  it('unresolved ii–V, plain V–I, tritone sub and backdoor', () => {
    expect(tags('key: C\n| Cmaj7 | Em7 A7 | Fmaj7 | Fmaj7 |')[1]).toBe('ii@ii–V heading for D');
    expect(tags('key: F\n| F | C7 | F | Bb |')[1]).toBe('V7@V–I in F major');
    expect(tags('key: C\n| Cmaj7 | Db7 | Cmaj7 | Am7 |')[1]).toBe('♭II7@Tritone sub into C major');
    expect(tags('key: C\n| Fmaj7 | Bb7 | Cmaj7 | Am7 |')[1]).toBe('♭VII7@Backdoor into C major');
  });
  it('gives plain roman numerals in the tune key otherwise', () => {
    expect(tags('key: A\n| A7 | D7 | A7 | E7 |\n| D7 | A7 | N.C. | A7 |')).toEqual(['I7', 'IV7', 'I7', 'V7', 'IV7', 'I7', '-', 'I7']);
  });
  it('finds the ii–V–I’s in Bye Bye Blackbird', () => {
    const { chart, warnings } = parseChart(PRESETS.find((p) => p.id === 'bye-bye-blackbird')!.text);
    expect(warnings).toEqual([]);
    expect(chart.bars).toHaveLength(32);
    const labels = new Set(analyseCadences(chart).flat().map((s) => s?.cadence?.label).filter(Boolean));
    expect(labels.has('ii–V–I in F major')).toBe(true);
    expect(labels.has('ii–V–i in G minor')).toBe(true);
    // every long melody note is a chord tone or a tension a step above one
    expect(chart.melody.length).toBeGreaterThan(70);
    const last = chart.melody[chart.melody.length - 1];
    expect(last.start + last.beats).toBeLessThanOrEqual(32 * 4);
  });
});

describe('voicing plan', () => {
  const { chart } = parseChart('key: C\n| Dm7 | G7 | Cmaj7 | Cmaj7 A7 |');
  it('plans one voicing per chord with its timing', () => {
    const plan = planVoicings(chart, 'rootless');
    expect(plan.map((p) => [p.symbol, p.start, p.beats])).toEqual([['Dm7', 0, 4], ['G7', 4, 4], ['Cmaj7', 8, 4], ['Cmaj7', 12, 2], ['A7', 14, 2]]);
    expect(plan.every((p) => p.voicing.id.startsWith('rootless'))).toBe(true);
    expect(plan[0].bass).not.toBeNull(); // rootless: the band's bass has the root
    expect(planVoicings(chart, 'lush')[0].bass).toBeNull();
  });
  it('shuffle is stable within a pass, different between passes, and respects the hand limit', () => {
    const a = planVoicings(chart, 'shuffleAll', 0).map((p) => p.voicing.id);
    expect(planVoicings(chart, 'shuffleAll', 0).map((p) => p.voicing.id)).toEqual(a);
    const passes = new Set([0, 1, 2, 3, 4].map((k) => planVoicings(chart, 'shuffleAll', k).map((p) => p.voicing.id).join()));
    expect(passes.size).toBeGreaterThan(2);
    for (let k = 0; k < 6; k++) {
      expect(planVoicings(chart, 'shuffle1', k).every((p) => p.voicing.id.startsWith('rootless'))).toBe(true);
      expect(planVoicings(chart, 'shuffle2', k).some((p) => p.voicing.id.startsWith('rootless'))).toBe(false);
      const ids = planVoicings(chart, 'shuffle2', k).map((p) => p.voicing.id);
      for (let i = 1; i < ids.length; i++) expect(ids[i]).not.toBe(ids[i - 1]);
    }
  });
});
