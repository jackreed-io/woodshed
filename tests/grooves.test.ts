import { describe, expect, it } from 'vitest';
import { GENRES, grooveById, GROOVES, grooveStep, MAIN_GENRES } from '../src/audio/grooves';
import { parseChart, STYLES } from '../src/theory/chart';

const { chart } = parseChart('title: T\nkey: C\ntempo: 100\nstyle: straight\n| Cmaj7 | A7 | Dm7 G7 | C6 |');
const waltz = parseChart('title: W\nkey: C\ntime: 3/4\ntempo: 100\nstyle: swing\n| C | F | G | C |').chart;

describe('grooves', () => {
  it('has the five first feels, and at least two styles in every genre', () => {
    for (const s of STYLES) expect(grooveById(s.id), s.id).toBeTruthy();
    for (const g of GENRES) expect(GROOVES.filter((x) => x.genre === g.id).length, g.id).toBeGreaterThan(1);
    expect(GENRES.slice(0, MAIN_GENRES).map((g) => g.id)).toEqual(['jazz', 'blues', 'rock', 'funk']);
    expect(new Set(GROOVES.map((g) => g.id)).size).toBe(GROOVES.length);
  });
  it('every pattern is a whole bar long', () => {
    for (const g of GROOVES) {
      if (!g.beat) continue;
      const lines = Object.values(g.beat).filter((v): v is string | string[] => typeof v === 'string' || Array.isArray(v)).flat();
      for (const l of lines) expect(l.length, `${g.id} "${l}"`).toBe(lines[0].length);
      expect([12, 16]).toContain(lines[0].length);
    }
  });
  it('keeps the bass on the instrument, starts each chord on its root, and is heard in every bar', () => {
    for (const g of GROOVES) {
      for (let bar = 0; bar < 4; bar++) {
        let notes = 0;
        let chords = 0;
        for (let i = 0; i < 8; i++) {
          const { now, more } = grooveStep(chart, g, 'straight', bar * 8 + i);
          for (const ev of [now, more?.ev]) {
            if (!ev) continue;
            if (ev.bass) {
              notes++;
              expect(ev.bass.midi, g.id).toBeGreaterThanOrEqual(28);
              expect(ev.bass.midi, g.id).toBeLessThanOrEqual(62);
            }
            if (ev.chord) chords++;
            for (const k of ['kick', 'snare', 'hat', 'ride', 'stick', 'hatOpen'] as const) if (ev[k] !== undefined) expect(ev[k]!, `${g.id} ${k}`).toBeLessThanOrEqual(1);
          }
        }
        expect(notes, `${g.id} bar ${bar + 1}`).toBeGreaterThan(0);
        expect(chords, `${g.id} bar ${bar + 1}`).toBeGreaterThan(0);
      }
      if (!g.beat) continue;
      expect(grooveStep(chart, g, 'straight', 0).now.bass!.midi % 12, g.id).toBe(0);
      expect(grooveStep(chart, g, 'straight', 20).now.bass!.midi % 12, `${g.id} G7`).toBe(7);
    }
  });
  it('a tune in three keeps its waltz', () => {
    expect(grooveStep(waltz, grooveById('pocket'), 'swing', 0).more).toBeUndefined();
  });
});
