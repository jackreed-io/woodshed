// @ts-expect-error node's own module; the app has no node types
import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { chartOf, countIn, halfTheBeats, ListenAnalysis, moveOne, onTheAnd, readAnalysis, twiceTheBeats } from '../src/theory/listen';
import { parseChart } from '../src/theory/chart';
import { parseChord } from '../src/theory/chords';
import { ChordNet, KIND_TONES, KINDS, readNet } from '../src/theory/hear/chordNet';
import { findBars, findChords, NoBeat } from '../src/theory/hear/findChords';
import { RATE, swingBeats } from '../src/theory/hear/beats';
import { SR, tuningOf, decimate } from '../src/theory/hear/sound';

/** A made-up band: chords struck on each beat, the root in the bass on the one, a click of a drum. */
function band(symbols: string[], { bpm = 100, per = 4, cents = 0 } = {}): Float32Array {
  const beat = 60 / bpm;
  const y = new Float32Array(Math.ceil((symbols.length * per + 2) * beat * SR));
  const tune = Math.pow(2, cents / 1200);
  const play = (midi: number, at: number, len: number, amp: number) => {
    const f = 440 * Math.pow(2, (midi - 69) / 12) * tune;
    const from = Math.round(at * SR);
    for (let i = 0; i < len * SR && from + i < y.length; i++) {
      const t = i / SR;
      let s = 0;
      for (let h = 1; h <= 5; h++) s += Math.sin(2 * Math.PI * f * h * t) / Math.pow(h, 1.4);
      y[from + i] += amp * s * Math.exp(-2.2 * t) * Math.min(1, t / 0.008);
    }
  };
  symbols.forEach((sym, bar) => {
    const c = parseChord(sym)!;
    for (let b = 0; b < per; b++) {
      const at = 0.5 + (bar * per + b) * beat;
      if (b === 0) play(36 + c.rootPc, at, beat * 1.8, 0.35);
      for (const pc of c.pcs) play(60 + pc, at, beat * 1.4, b === 0 ? 0.12 : 0.08);
    }
  });
  return y;
}
const perBeat = (a: ListenAnalysis) => a.beats.map((_, i) => a.chords.find((c) => i >= c.startBeat && i < c.endBeat)?.symbol);
/** How much of the song has the right chord. */
function right(a: ListenAnalysis, symbols: string[], bpm: number, per = 4): number {
  const got = perBeat(a);
  let ok = 0;
  let n = 0;
  a.beats.forEach((t, i) => {
    const bar = Math.floor(((t - 0.5 + 0.05) * bpm) / 60 / per);
    if (bar < 0 || bar >= symbols.length) return;
    n++;
    if (got[i] === symbols[bar]) ok++;
  });
  return ok / n;
}

describe('chords from a recording', () => {
  let net: ChordNet;
  beforeAll(() => {
    const f = readFileSync('public/models/chords.bin');
    net = readNet(f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer);
  });

  it('names chords the app can read, with the right notes', () => {
    KINDS.forEach((k, i) => {
      const c = parseChord(`C${k}`);
      expect(c, k).toBeTruthy();
      expect([...c!.pcs].sort((a, b) => a - b), k).toEqual(KIND_TONES[i]);
    });
  });

  it('finds the chords, the bars, the tempo and the key of a plain song', async () => {
    const song = ['G', 'C', 'G', 'D', 'Em', 'C', 'D', 'G', 'G', 'C', 'Am', 'D', 'Em', 'C', 'D', 'G'];
    const seen: number[] = [];
    const a = await findChords(band(song), { title: 'Test', net, onProgress: (d) => seen.push(d) });
    expect(a.tempo).toBeGreaterThan(97);
    expect(a.tempo).toBeLessThan(103);
    expect(a.beatsPerBar).toBe(4);
    expect(right(a, song, 100)).toBeGreaterThan(0.9);
    expect(a.keys[0]).toMatchObject({ tonic: 'G', mode: 'major' });
    expect(seen[seen.length - 1]).toBe(1);
    expect([...seen].sort((x, y) => x - y)).toEqual(seen);
    expect(readAnalysis(JSON.parse(JSON.stringify(a)))).toEqual({ ...a, parts: undefined, leadStem: undefined, cents: undefined });
  }, 60000);

  it('hears a waltz as three, and a recording that is out of tune', async () => {
    const song = ['F', 'Bb', 'F', 'C', 'Dm', 'Gm', 'C', 'F', 'F', 'Bb', 'F', 'C', 'Dm', 'Gm', 'C', 'F'];
    const y = band(song, { bpm: 120, per: 3, cents: -40 });
    expect(tuningOf(decimate(y, 4))).toBeCloseTo(-40, -1);
    const a = await findChords(y, { title: 'Waltz', net });
    expect(a.beatsPerBar).toBe(3);
    expect(a.cents).toBeLessThan(-30);
    expect(right(a, song, 120, 3)).toBeGreaterThan(0.85);
  }, 60000);

  it('says so when there is nothing to follow', async () => {
    await expect(findChords(new Float32Array(SR * 20), { title: 'Silence', net })).rejects.toBeInstanceOf(NoBeat);
    await expect(findChords(new Float32Array(SR * 3).fill(0.1), { title: 'Short', net })).rejects.toBeInstanceOf(NoBeat);
  });

  it('will not read a file that is not the model', () => {
    expect(() => readNet(new ArrayBuffer(3033180))).toThrow();
  });
});

describe('fast swing', () => {
  /** Starts in a trio: ride and walking bass on every beat, the skip before each strong beat, comping on it. */
  const trio = (bpm: number, swung: boolean, walking: boolean) => {
    const n = Math.round(60 * RATE);
    const all = new Float64Array(n);
    const low = new Float64Array(n);
    const hit = (e: Float64Array, t: number, v: number) => {
      const f = Math.round(t * RATE);
      if (f < n) e[f] += v;
    };
    const beat = 60 / bpm;
    for (let i = 0; 0.5 + (i + 1) * beat < 60; i++) {
      const t = 0.5 + i * beat;
      hit(all, t, 2);
      if (walking || i % 2 === 0) hit(low, t, 2.5);
      if (i % 2) hit(all, t + beat * (swung ? 0.66 : 0.5), 3);
    }
    return { all, low, half: Array.from({ length: Math.floor(59 / (2 * beat)) }, (_, i) => 0.5 + beat * 1.66 + i * 2 * beat) };
  };
  it('finds every beat when it was counted in half', () => {
    const { all, low, half } = trio(200, true, true);
    const b = swingBeats(half, all, low)!;
    expect(b).not.toBeNull();
    const on = b.filter((t) => Math.abs((t - 0.5) / 0.3 - Math.round((t - 0.5) / 0.3)) < 0.15);
    expect(on.length / b.length).toBeGreaterThan(0.95);
    expect(b.length).toBeGreaterThan(180);
  });
  it('leaves a straight song, and one whose bass does not walk, alone', () => {
    for (const [swung, walking] of [[false, true], [true, false]]) {
      const { all, low, half } = trio(200, swung, walking);
      expect(swingBeats(half, all, low)).toBeNull();
    }
  });
});

describe('bars', () => {
  it('finds the one where chords change', () => {
    const lean = Array.from({ length: 64 }, (_, i) => (i % 4 === 2 ? 1 : 0));
    expect(findBars(lean)).toEqual({ beatsPerBar: 4, firstDownbeat: 2 });
    expect(findBars(Array.from({ length: 60 }, (_, i) => (i % 3 === 1 ? 1 : 0)))).toEqual({ beatsPerBar: 3, firstDownbeat: 1 });
  });
});

describe('putting the count right', () => {
  const a: ListenAnalysis = {
    woodshedListen: 1,
    title: 'T',
    duration: 10,
    tempo: 60,
    beatsPerBar: 4,
    firstDownbeat: 1,
    beats: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    chords: [
      { symbol: 'N', startBeat: 0, endBeat: 1 },
      { symbol: 'C', startBeat: 1, endBeat: 5 },
      { symbol: 'F', startBeat: 5, endBeat: 7 },
      { symbol: 'G7', startBeat: 7, endBeat: 9 },
    ],
    keys: [{ tonic: 'C', mode: 'major', startBeat: 0, endBeat: 9 }],
    notes: [],
    melody: [],
  };
  it('moves the one round the bar', () => {
    expect(moveOne(a, -1).firstDownbeat).toBe(0);
    expect(moveOne(moveOne(a, -1), -1).firstDownbeat).toBe(3);
    expect(countIn(a, 3)).toMatchObject({ beatsPerBar: 3, firstDownbeat: 1 });
  });
  it('doubles and halves the beats without moving a chord', () => {
    const t = twiceTheBeats(a);
    expect(t.beats).toHaveLength(17);
    expect(t.beats[t.chords[1].startBeat]).toBe(2);
    expect(t.chords[3].endBeat).toBe(17);
    const h = halfTheBeats(t);
    expect(h.beats).toEqual(a.beats);
    expect(h.chords).toEqual(a.chords);
    const q = halfTheBeats(a);
    expect(q.beats[q.firstDownbeat]).toBe(2);
    expect(q.chords.find((c) => c.symbol === 'C')!.startBeat).toBe(0);
  });
  it('moves the beats onto the and', () => {
    expect(onTheAnd(a).beats.slice(0, 3)).toEqual([1.5, 2.5, 3.5]);
  });
  it('writes the chords as a chart the band can play', () => {
    const { chart, warnings } = parseChart(chartOf(a));
    expect(warnings).toEqual([]);
    expect(chart.bars).toHaveLength(2);
    expect(chart.bars[0].spans.map((s) => s.symbol)).toEqual(['C']);
    expect(chart.bars[1].spans.map((s) => [s.symbol, s.beats])).toEqual([['F', 2], ['G7', 2]]);
    expect(chart.key).toMatchObject({ tonic: 'C', mode: 'major' });
  });
});
