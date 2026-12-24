import { describe, expect, it } from 'vitest';
import { INSTRUMENT_ORDER, instrumentDef, INSTRUMENTS, readsAs } from '../src/instruments/defs';
import { writtenContext, soundingMidi } from '../src/instruments/transpose';
import { windFingerings, windRange } from '../src/instruments/windFingerings';
import { coursePlan, everydayPlan } from '../src/theory/course';
import { noteWords, sightReading } from '../src/theory/sightread';
import { parseKey } from '../src/theory/keys';

const winds = INSTRUMENT_ORDER.filter((id) => INSTRUMENTS[id].view === 'wind');
const horns = winds.filter((id) => readsAs(id));

describe('horns', () => {
  it('offers its own part or C for every horn that is not in C', () => {
    expect(winds).toEqual(['clarinet', 'flute', 'alto-sax', 'tenor-sax', 'trumpet', 'fiddle']);
    expect(horns.map((id) => readsAs(id))).toEqual(['B♭', 'E♭', 'B♭', 'B♭']);
    expect(instrumentDef('flute', 'c')).toBe(INSTRUMENTS.flute);
  });

  it('has a fingering for every note of every register, read either way', () => {
    for (const id of winds)
      for (const reads of ['bb', 'c'] as const) {
        const d = instrumentDef(id, reads);
        for (const r of d.registers) for (let m = r.low; m <= r.high; m++) expect(windFingerings(id, m + (d.fingerShift ?? 0)), `${id} ${reads} ${r.id} ${m}`).not.toHaveLength(0);
        const [lo, hi] = windRange(id);
        expect(windFingerings(id, lo)).not.toHaveLength(0);
        expect(windFingerings(id, hi)).not.toHaveLength(0);
      }
  });

  it('sounds the same and is fingered the same whichever way it is read', () => {
    for (const id of horns) {
      const own = instrumentDef(id, 'bb');
      const c = instrumentDef(id, 'c');
      for (let fingered = own.registers.at(-1)!.low; fingered <= own.registers.at(-1)!.high; fingered++) {
        // the note as read in C for this fingering sounds what the horn's own part sounds
        expect(soundingMidi(c, fingered - c.fingerShift!)).toBe(soundingMidi(own, fingered));
      }
      // read in C, the key on the page is the key the band is in
      expect(writtenContext(c, parseKey('F')!, null).key.tonic).toBe('F');
    }
    expect(writtenContext(instrumentDef('alto-sax'), parseKey('F')!, null).key.tonic).toBe('D');
    expect(writtenContext(instrumentDef('tenor-sax'), parseKey('F')!, null).key.tonic).toBe('G');
  });

  it('starts the course on each horn’s own first notes', () => {
    const day = (inst: (typeof winds)[number], readsInC: boolean) => {
      const ref = coursePlan(3, { inst, readsInC, items: [], today: '2026-12-23', date: new Date('2026-12-23'), level: 1, songs: [] }).steps[0].ref;
      return ref.kind === 'drill' ? ref.drill.tonicPc : -1;
    };
    expect(winds.map((id) => day(id, false))).toEqual([0, 7, 7, 7, 0, 2]);
    // the same scales, named for what sounds
    expect(horns.map((id) => day(id, true))).toEqual([10, 10, 5, 10]);
    for (const id of winds) expect(everydayPlan({ inst: id, readsInC: false, items: [], today: '2026-12-23', date: new Date('2026-12-23'), level: 2, songs: [] }).steps.length).toBeGreaterThan(1);
  });

  it('words the pieces for the way each horn reads', () => {
    // concert B♭ is a clarinet's C and an alto's G
    expect(noteWords('{C}', 'bb')).toBe('C');
    expect(noteWords('{C}', 'c')).toBe('B♭');
    expect(noteWords('{C}', 'eb')).toBe('G');
    expect(sightReading('eb')).toHaveLength(sightReading('bb').length);
    expect(sightReading('eb', 'alto-sax')[0].title).toBe('Three notes: B, A, G');
    expect(sightReading('c', 'flute')[0].title).toBe('Three notes: B, A, G');
    expect(sightReading('bb', 'trumpet')[0].title).toBe('Three notes: E, D, C');
    expect(sightReading('c', 'flute').some((x) => /register|break|throat/i.test(x.title + x.focus))).toBe(false);
  });
});
