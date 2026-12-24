import { describe, expect, it } from 'vitest';
import { parseChart } from '../src/theory/chart';
import { applyPattern, buildDrill, DEFAULT_DRILL, drillLadder, MATERIALS, PATTERNS } from '../src/theory/drills';
import { engraveBar } from '../src/theory/engrave';
import { parseMelody } from '../src/theory/melody';

const clarinet = { transpose: 2, low: 52, high: 70, top: 91 };
const piano = { transpose: 0, low: 60, high: 84, top: 96 };
const material = (id: string) => MATERIALS.find((m) => m.id === id)!;
const pc = (m: number) => ((m % 12) + 12) % 12;

describe('drill ladders and patterns', () => {
  it('builds a one-octave C major ladder from the lowest C in the register', () => {
    expect(drillLadder(material('major'), 0, '1', piano)).toEqual([60, 62, 64, 65, 67, 69, 71, 72]);
    // clarinet low register starts at written E3 (52): lowest written C is C4 (60)
    expect(drillLadder(material('major'), 0, '1', clarinet)[0]).toBe(60);
    expect(drillLadder(material('major'), 7, '2', clarinet)).toHaveLength(15); // G3 to G5
  });

  it('whole-register chromatic touches every fingering in the register', () => {
    const ladder = drillLadder(material('chromatic'), 0, 'register', clarinet);
    expect(ladder).toEqual(Array.from({ length: 19 }, (_, i) => 52 + i));
  });

  it('patterns go out and come back to the start', () => {
    const L = [0, 2, 4, 5, 7, 9, 11, 12];
    expect(applyPattern(L, 'updown')).toEqual([0, 2, 4, 5, 7, 9, 11, 12, 11, 9, 7, 5, 4, 2, 0]);
    expect(applyPattern(L, 'thirds').slice(0, 6)).toEqual([0, 4, 2, 5, 4, 7]);
    expect(applyPattern(L, 'groups4').slice(0, 8)).toEqual([0, 2, 4, 5, 2, 4, 5, 7]);
    expect(applyPattern(L, 'cells1235').slice(0, 4)).toEqual([0, 2, 4, 7]);
    expect(applyPattern(L, 'triads').slice(0, 6)).toEqual([0, 4, 7, 2, 5, 9]);
    expect(applyPattern(L, 'returning').slice(0, 6)).toEqual([0, 2, 0, 2, 4, 2]);
    for (const p of PATTERNS) {
      const seq = applyPattern(L, p.id);
      expect(seq[seq.length - 1], p.id).toBe(0);
      expect(Math.max(...seq), p.id).toBe(12);
    }
    // a ladder too short for the pattern falls back to plain up and down
    expect(applyPattern([0, 4, 7, 12], 'cells1235')).toEqual([0, 4, 7, 12, 7, 4, 0]);
  });
});

describe('full-range drills', () => {
  const full = { ...clarinet, bottom: 52 };
  it('a full-range clarinet scale runs E3 to G6 and every note has its own register fingering', async () => {
    const { clarinetFingerings } = await import('../src/instruments/clarinetFingerings');
    const ladder = drillLadder(material('major'), 0, 'full', full);
    expect(ladder[0]).toBe(52); // written E3, lowest note
    expect(ladder[ladder.length - 1]).toBe(91); // written G6, top of the table
    for (const m of ladder) expect(clarinetFingerings(m).length, `midi ${m}`).toBeGreaterThan(0);
    // same note name, different fingering in each register: written C4 vs C5 vs C6
    const keys = (m: number) => clarinetFingerings(m)[0].keys.join(',');
    expect(new Set([keys(60), keys(72), keys(84)]).size).toBe(3);
  });
  it('full-range arpeggios parse and stay on the instrument', () => {
    const { chart, warnings } = parseChart(buildDrill({ ...DEFAULT_DRILL, material: 'arp-maj7', span: 'full', tonicPc: 7 }, full));
    expect(warnings).toEqual([]);
    const written = chart.melody.map((n) => n.midi + 2);
    expect(Math.min(...written)).toBeGreaterThanOrEqual(52);
    expect(Math.max(...written)).toBeLessThanOrEqual(91);
    expect(Math.max(...written) - Math.min(...written)).toBeGreaterThanOrEqual(34);
  });
});

describe('drill charts', () => {
  it('a clarinet "C major" drill is a concert B♭ chart whose notes read C D E…', () => {
    const { chart, warnings } = parseChart(buildDrill(DEFAULT_DRILL, clarinet));
    expect(warnings).toEqual([]);
    expect(chart.key).toEqual({ tonic: 'Bb', mode: 'major' });
    expect(chart.bars[0].spans[0].symbol).toBe('Bbmaj7');
    expect(chart.tempo).toBe(72);
    expect(chart.melody.slice(0, 8).map((n) => n.midi + 2)).toEqual([60, 62, 64, 65, 67, 69, 71, 72]);
    expect(chart.melody.every((n, i) => i === chart.melody.length - 1 || n.beats === 0.5)).toBe(true);
    const lastBar = chart.bars.length - 1;
    expect(chart.melody.some((n) => n.start >= lastBar * 4)).toBe(false); // final bar is a rest to breathe
  });

  it('every material × pattern parses cleanly, stays in range and uses only its own notes', () => {
    for (const m of MATERIALS) {
      for (const p of PATTERNS) {
        for (const inst of [clarinet, piano]) {
          const text = buildDrill({ ...DEFAULT_DRILL, material: m.id, pattern: p.id, tonicPc: 3, span: '2', rhythm: 12 }, inst);
          const { chart, warnings } = parseChart(text);
          expect(warnings, `${m.id}/${p.id}`).toEqual([]);
          const allowed = new Set(drillLadder(m, 3, '2', inst).map(pc));
          for (const n of chart.melody) {
            const written = n.midi + inst.transpose;
            expect(written).toBeGreaterThanOrEqual(inst.low);
            expect(written).toBeLessThanOrEqual(inst.top);
            const leaning = p.id === 'approach' || p.id === 'enclose';
            expect(allowed.has(pc(written)) || (leaning && allowed.has(pc(written + 1))), `${m.id}/${p.id} note ${written}`).toBe(true);
          }
        }
      }
    }
  });

  it('all-keys drills visit 12 keys and change the key as they go', () => {
    const { chart, warnings } = parseChart(buildDrill({ ...DEFAULT_DRILL, plan: 'fourths' }, piano));
    expect(warnings).toEqual([]);
    const keys = [...new Set(chart.bars.map((b) => b.key.tonic))];
    expect(keys).toEqual(['C', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'F#', 'B', 'E', 'A', 'D', 'G']);
    expect(chart.bars.filter((b) => b.section).length).toBe(12);
    const halfSteps = parseChart(buildDrill({ ...DEFAULT_DRILL, plan: 'halfsteps', material: 'minor' }, piano)).chart;
    expect([...new Set(halfSteps.bars.map((b) => b.key.tonic))]).toHaveLength(12);
    expect(halfSteps.bars[0].key.mode).toBe('minor');
  });
});

describe('engraving note values', () => {
  const bar = (text: string, index = 0) => engraveBar(parseMelody([text], 4).notes, index, 4).map((p) => `${p.note < 0 ? 'r' : ''}${p.dur}${p.triplet ? 't' : ''}${p.tie ? '~' : ''}`);

  it('writes plain values', () => {
    expect(bar('C4 D4 E4 F4')).toEqual(['q', 'q', 'q', 'q']);
    expect(bar('C4 D4 E4 F4 G4 A4 B4 C5')).toEqual(['8', '8', '8', '8', '8', '8', '8', '8']);
    expect(bar('C4 . . .')).toEqual(['w']);
    expect(bar('C4 . . r')).toEqual(['hd', 'rq']);
    expect(bar('r C4 . .')).toEqual(['rq', 'hd']);
    expect(bar('C4 . E4 .')).toEqual(['h', 'h']);
    expect(bar('r')).toEqual(['rw']);
  });

  it('handles dotted rhythms, off-beat notes and ties', () => {
    expect(bar('C4 . . D4 E4 . . .')).toEqual(['qd', '8', 'h']);
    expect(bar('[C4 D4] . . .')).toEqual(['8', '8~', 'hd']);
    expect(bar('r [r C4] . r')).toEqual(['rqd', '8~', 'q', 'rq']);
    expect(bar('[C4 D4 E4 F4] G4 r r')).toEqual(['16', '16', '16', '16', 'q', 'rh']);
  });

  it('recognises triplets and ties across the barline', () => {
    expect(bar('[C4 D4 E4] F4 r r')).toEqual(['8t', '8t', '8t', 'q', 'rh']);
    expect(bar('r r r C4 | . r r r')).toEqual(['rhd', 'q~']);
    expect(bar('r r r C4 | . r r r', 1)).toEqual(['q', 'rhd']);
  });

  it('every bar adds up', () => {
    const { chart } = parseChart(buildDrill({ ...DEFAULT_DRILL, pattern: 'triads', rhythm: 12, span: '2' }, clarinet));
    const beats = { w: 4, hd: 3, h: 2, qd: 1.5, q: 1, '8d': 0.75, '8': 0.5, '16': 0.25 };
    chart.bars.forEach((_, b) => {
      const total = engraveBar(chart.melody, b, 4).reduce((sum, p) => sum + (p.triplet ? 1 / 3 : beats[p.dur]), 0);
      expect(total, `bar ${b + 1}`).toBeCloseTo(4, 5);
    });
  });
});

describe('note lengths and rests', () => {
  const inst = { transpose: 0, low: 60, high: 84, top: 96 };
  const melody = (o: Partial<typeof DEFAULT_DRILL>) => parseChart(buildDrill({ ...DEFAULT_DRILL, tonicPc: 0, ...o }, inst)).chart;

  it('whole and half notes', () => {
    const whole = melody({ rhythm: 1 });
    // C major one octave up and down: 15 notes, one per bar, then a bar's rest
    expect(whole.melody.slice(0, 3).map((n) => [n.start, n.beats])).toEqual([
      [0, 4],
      [4, 4],
      [8, 4],
    ]);
    expect(whole.bars).toHaveLength(16);
    const half = melody({ rhythm: 2 });
    expect(half.melody.slice(0, 2).map((n) => n.beats)).toEqual([2, 2]);
  });

  it('a rest after every note', () => {
    const c = melody({ rhythm: 4, rest: 'each' });
    // notes on beats 1 and 3, rests between
    expect(c.melody.slice(0, 3).map((n) => n.start)).toEqual([0, 2, 4]);
    expect(c.melody.every((n) => n.beats === 1)).toBe(true);
    expect(c.melody).toHaveLength(15);
  });

  it('no rest at the end: it goes straight round again', () => {
    expect(melody({ rhythm: 4, rest: 'none' }).bars.length).toBe(melody({ rhythm: 4, rest: 'end' }).bars.length - 1);
  });
});

describe('the newer patterns', () => {
  const L = [60, 62, 64, 65, 67, 69, 71, 72];
  it('3rds: forwards, turned round, and woven', () => {
    expect(applyPattern(L, 'thirds').slice(0, 6)).toEqual([60, 64, 62, 65, 64, 67]);
    expect(applyPattern(L, 'thirdsback').slice(0, 6)).toEqual([64, 60, 65, 62, 67, 64]);
    expect(applyPattern(L, 'thirdsweave').slice(0, 6)).toEqual([60, 64, 65, 62, 64, 67]);
  });
  it('approaches from a half step below, and encloses from above then below', () => {
    expect(applyPattern(L, 'approach').slice(0, 4)).toEqual([59, 60, 61, 62]);
    expect(applyPattern(L, 'enclose').slice(0, 6)).toEqual([62, 59, 60, 64, 61, 62]);
  });
  it('never asks for a note below the instrument', () => {
    expect(Math.min(...applyPattern(L, 'enclose', 60))).toBe(60);
  });
  it('always ends where it began', () => {
    for (const p of PATTERNS) expect(applyPattern(L, p.id).at(-1)).toBe(60);
  });
});
