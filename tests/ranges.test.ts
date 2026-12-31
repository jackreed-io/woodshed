import { describe, expect, it } from 'vitest';
import { INSTRUMENT_ORDER, instrumentDef, INSTRUMENTS } from '../src/instruments/defs';
import { playable, REACH, soundingReach } from '../src/instruments/ranges';
import { windFingerings } from '../src/instruments/windFingerings';
import { easyShiftOf } from '../src/theory/easyKey';
import { transposeChart } from '../src/theory/arrange';
import { parseChart } from '../src/theory/chart';
import { buildDrill, MATERIALS } from '../src/theory/drills';
import { fitLine } from '../src/theory/melody';
import { newPiece, sightPieceOf, sightReading } from '../src/theory/sightread';
import { FIDDLE_IDS } from '../src/data/fiddleTunes';
import { PRESETS } from '../src/data/presets';
import { SOLOS } from '../src/data/solos';

const drillInst = (id: (typeof INSTRUMENT_ORDER)[number]) => {
  const d = INSTRUMENTS[id];
  const r = d.registers.find((x) => x.id === d.defaultRegister)!;
  return { transpose: d.transpose, low: r.low, high: r.high, top: Math.max(...d.registers.map((x) => x.high)), bottom: Math.min(...d.registers.map((x) => x.low)) };
};
const notes = (text: string) => parseChart(text).chart.melody.map((n) => n.midi);

describe('nobody is shown a note their instrument has not got', () => {
  it('knows each instrument’s range, and likes a place inside it', () => {
    expect(playable(INSTRUMENTS.bass)).toEqual([40, 70]);
    expect(playable(INSTRUMENTS.guitar)).toEqual([52, 91]);
    expect(playable(INSTRUMENTS['alto-sax'])).toEqual([58, 89]);
    for (const id of INSTRUMENT_ORDER)
      for (const reads of ['bb', 'c'] as const) {
        const { hard, comfort } = soundingReach(instrumentDef(id, reads));
        expect(comfort[0], id).toBeGreaterThanOrEqual(hard[0]);
        expect(comfort[1], id).toBeLessThanOrEqual(hard[1]);
        expect(REACH[id].home).toBeGreaterThanOrEqual(REACH[id].comfort[0]);
      }
  });
  it('fits every song with a tune, as written and in its easy key, by whole octaves alone (and in every key unless it is very wide)', () => {
    const songs = PRESETS.filter((p) => !FIDDLE_IDS.has(p.id)).map((p) => parseChart(p.text).chart).filter((c) => c.melody.length);
    expect(songs.length).toBeGreaterThan(8);
    // a solo off a record keeps its two octaves: whole on the clarinet it was played on, a few notes folded in on a tenor
    const solo = new Set(SOLOS.map((s) => parseChart(s.text).chart.title));
    for (const id of INSTRUMENT_ORDER) {
      const { hard, comfort } = soundingReach(INSTRUMENTS[id]);
      for (const c of songs)
        for (let k = -5; k <= 6; k++) {
          const m = c.melody.map((n) => n.midi);
          const wide = Math.max(...m) - Math.min(...m) > 19;
          const from = transposeChart(c, k).melody;
          const to = fitLine(from, hard, comfort);
          const folds = solo.has(c.title) ? wide && (id !== 'clarinet' || k !== 0) : wide && (k !== 0 || id === 'fiddle') && k !== easyShiftOf(c, INSTRUMENTS[id]);
          expect(new Set(to.map((n, i) => n.midi - from[i].midi)).size, `${id} ${c.title} ${k}`).toBeLessThanOrEqual(folds ? 2 : 1);
          expect(to.every((n) => n.midi >= hard[0] && n.midi <= hard[1]), `${id} ${c.title} ${k}`).toBe(true);
        }
    }
  });
  it('makes new pieces each instrument can play, with no jump over an octave, that end at home', { timeout: 30000 }, () => {
    for (const id of INSTRUMENT_ORDER) {
      const d = INSTRUMENTS[id];
      const [lo, hi] = playable(d);
      for (const level of [1, 2, 3, 4, 5] as const)
        for (let seed = 1; seed <= 60; seed++) {
          const x = newPiece(level, seed, 'c', id);
          const { chart, warnings } = parseChart(x.text);
          const w = chart.melody.map((n) => n.midi + d.transpose);
          const say = `${id} ${level}/${seed}`;
          expect(warnings, say).toEqual([]);
          expect(chart.bars.length, say).toBe(8);
          expect(Math.min(...w), say).toBeGreaterThanOrEqual(lo);
          expect(Math.max(...w), say).toBeLessThanOrEqual(hi);
          expect(Math.max(...w.slice(1).map((m, i) => Math.abs(m - w[i]))), say).toBeLessThanOrEqual(12);
          if (d.view === 'wind') for (const m of w) expect(windFingerings(id, m), say).not.toHaveLength(0);
          if (level === 1) expect([Math.min(...w) >= REACH[id].home, Math.max(...w) <= REACH[id].home + 7], say).toEqual([true, true]);
          expect(sightPieceOf(x.text)?.id).toBe(x.id);
        }
    }
  });
  it('starts everyone in a key with no more than one sharp', () => {
    for (const id of INSTRUMENT_ORDER) {
      const written = (parseChart(newPiece(1, 5, 'c', id).text).chart.melody.at(-1)!.midi + INSTRUMENTS[id].transpose) % 12;
      expect(id === 'fiddle' ? [2] : [0, 7], id).toContain(written);
    }
  });
  it('moves every lesson piece into range, chords and all', () => {
    for (const id of INSTRUMENT_ORDER) {
      const { hard, comfort } = soundingReach(INSTRUMENTS[id]);
      const base = sightReading('bb');
      for (const x of sightReading('c', id)) {
        const { chart, warnings } = parseChart(x.text);
        expect(warnings, `${id} ${x.id}`).toEqual([]);
        for (const b of chart.bars) for (const s of b.spans) expect(s.symbol, `${id} ${x.id}`).not.toBeNull();
        const by = chart.melody[0].midi - notes(base.find((p) => p.id === x.id)!.text)[0];
        expect(chart.melody.map((n) => n.midi - by)).toEqual(notes(base.find((p) => p.id === x.id)!.text));
        const to = fitLine(chart.melody, hard, comfort);
        expect(to.every((n) => n.midi >= hard[0] && n.midi <= hard[1]), `${id} ${x.id}`).toBe(true);
        // the horns are offered these in a list, so each one has to fit whole
        if (INSTRUMENTS[id].view === 'wind') expect(new Set(to.map((n, i) => n.midi - chart.melody[i].midi)).size, `${id} ${x.id}`).toBe(1);
      }
    }
  });
  it('gives a real two-octave scale wherever one fits', () => {
    for (const id of INSTRUMENT_ORDER) {
      const inst = drillInst(id);
      const [lo, hi] = playable(INSTRUMENTS[id]);
      for (const m of MATERIALS)
        for (const span of ['1', '2'] as const)
          for (let pc = 0; pc < 12; pc++) {
            const w = notes(buildDrill({ material: m.id, pattern: 'updown', tonicPc: pc, plan: 'one', span, rhythm: 8, tempo: 72 }, inst)).map((n) => n + inst.transpose);
            expect(Math.min(...w), `${id} ${m.id} ${pc}`).toBeGreaterThanOrEqual(lo);
            expect(Math.max(...w), `${id} ${m.id} ${pc}`).toBeLessThanOrEqual(hi);
          }
      const c2 = notes(buildDrill({ material: 'major', pattern: 'updown', tonicPc: 0, plan: 'one', span: '2', rhythm: 8, tempo: 72 }, inst));
      expect(Math.max(...c2) - Math.min(...c2), id).toBe(id === 'bass' || id === 'fiddle' ? 12 : 24);
    }
  });
});
