import { describe, expect, it } from 'vitest';
import { laneChords, laneNotes } from '../src/components/laneNotes';
import { instrumentDef } from '../src/instruments/defs';
import { parseChart } from '../src/theory/chart';

const { chart } = parseChart('title: T\nkey: F major\n| Fmaj7 | Bb7 |');
const line = [
  { start: 0, beats: 1, midi: 65 }, // sounding F4
  { start: 4, beats: 1, midi: 68 }, // sounding A flat 4, the 7th of B flat 7
];
describe('notes as the player reads them', () => {
  it('B flat clarinet reads a step up, spelled by the chord, placed on the staff', () => {
    const n = laneNotes(chart, line, instrumentDef('clarinet', 'bb'), 'treble');
    expect(n.map((x) => [x.name, x.step, x.degree])).toEqual([['G', 2, '1'], ['Bb', 4, '♭7']]);
    expect(laneChords(chart, instrumentDef('clarinet', 'bb')).map((c) => c.label)).toEqual(['Gmaj7', 'C7']);
  });
  it('read in C, it is concert pitch', () => {
    expect(laneNotes(chart, line, instrumentDef('clarinet', 'c'), 'treble').map((x) => [x.name, x.step])).toEqual([['F', 1], ['Ab', 3]]);
  });
});
