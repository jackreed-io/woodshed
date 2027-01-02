import { describe, expect, it } from 'vitest';
import { PRESETS } from '../src/data/presets';
import { ClarinetReads, INSTRUMENT_ORDER, instrumentDef, InstrumentId, INSTRUMENTS } from '../src/instruments/defs';
import { PARTS, partTuneReach } from '../src/instruments/parts';
import { soundingReach } from '../src/instruments/ranges';
import { WindFingering, windFingerings, windRange } from '../src/instruments/windFingerings';
import { transposeChart } from '../src/theory/arrange';
import { parseChart } from '../src/theory/chart';
import { parseChord } from '../src/theory/chords';
import { pianoFingering } from '../src/theory/fingering';
import { fretDots } from '../src/instruments/fretboard';
import { GRIP_STYLES, gripChoices, placeOnNeck } from '../src/theory/jam';
import { fitLine } from '../src/theory/melody';
import { mod12 } from '../src/theory/keys';

/**
 * Every fingering against a published chart, typed in from the chart and never
 * from our own tables. Flute and sax are the "basic" fingerings of the Woodwind
 * Fingering Guide (wfg.woodwind.org, flute/fl_bas_1–3 and sax/sax_bas_1–2) in
 * its own notation; trumpet is MuseScore's chart. The clarinet has its own file,
 * clarinet-reference.test.ts.
 */
const FLUTE = `T 123|123C;T 123|123C#;T 123|123;T 123|123Eb;T 123|12-Eb;T 123|1--Eb;T 123|--3Eb;T 123|---Eb;T 123G#|---Eb;T 12-|---Eb;T 1--|1--Eb;T 1--|---Eb;1--|---Eb;---|---Eb;
T -23|123;T -23|123Eb;T 123|12-Eb;T 123|1--Eb;T 123|--3Eb;T 123|---Eb;T 123G#|---Eb;T 12-|---Eb;T 1--|1--Eb;T 1--|---Eb;1--|---Eb;---|---Eb;
T -23|---Eb;T 123G#|123Eb;T 12-|12-Eb;T 1-3|1--Eb;T 1-3|--3Eb;123|---Eb`.replace(/\n/g, '').split(';'); // C4 up to G6
const SAX = `123Bb|123C;123B|123C;123|123C;123C#|123C;123|123;123|123Eb;123|12-;123|1--;123|-2-;123|---;123G#|---;12-|---;12-|Bb---;1--|---;-2-|---;---|---;
T 123|123;T 123|123Eb;T 123|12-;T 123|1--;T 123|-2-;T 123|---;T 123G#|---;T 12-|---;T 12-|Bb---;T 1--|---;T -2-|---;T ---|---;
T D---|---;T EbD---|---;T EbD---|E---;T EbDF---|E---`.replace(/\n/g, '').split(';'); // B♭3 up to F6
const TRUMPET = '123 13 23 12 1 2 0 123 13 23 12 1 2 0 23 12 1 2 0 12 1 2 0 1 2 0 23 12 1 2 0'.split(' '); // F♯3 up to C6

const holes = (h: boolean[]) => h.map((x, i) => (x ? String((i % 3) + 1) : '-'));
/** One of our fingerings written the way the chart writes it. */
function asChart(f: WindFingering): string {
  if (f.kind === 'trumpet') return f.valves.join('') || '0';
  if (f.kind === 'flute') {
    const h = holes(f.holes);
    const foot = f.foot === 'low C' ? 'C' : f.foot === 'C♯ key' ? 'C#' : '';
    return `${f.thumb === 'b' ? 'T ' : f.thumb === 'bb' ? 'Bb ' : ''}${h.slice(0, 3).join('')}${f.gs ? 'G#' : ''}|${h.slice(3).join('')}${f.eb ? 'Eb' : ''}${foot}`;
  }
  if (f.kind === 'sax') {
    const h = holes(f.holes);
    const ascii = (s: string) => s.replace('♭', 'b').replace('♯', '#');
    const of = (w: string) => f.extra.filter((e) => e.startsWith(w)).map((e) => ascii(e.slice(w.length)));
    const palm = ['Eb', 'D', 'F'].filter((k) => of('palm ').includes(k)).join('');
    return `${f.octave ? 'T ' : ''}${palm}${h.slice(0, 3).join('')}${of('LH pinky ').join('')}|${of('side ').join('')}${h.slice(3).join('')}${of('RH pinky ').join('')}`;
  }
  return '';
}
/** Strings and fingers from first principles: how far the finger is from the open string. */
function violinPitch(f: WindFingering): number {
  if (f.kind !== 'violin') return -1;
  const open = { G: 55, D: 62, A: 69, E: 76 }[f.string];
  return open + [0, 2, 4, 5, 7][f.finger] + (f.place === 'low' ? -1 : f.place === 'high' && f.finger === 3 ? 1 : 0);
}

describe('every fingering against a published chart', () => {
  const check = (id: InstrumentId, chart: string[]) => {
    const [lo, hi] = windRange(id);
    expect(chart).toHaveLength(hi - lo + 1);
    expect(chart.map((_, i) => asChart(windFingerings(id, lo + i)[0]))).toEqual(chart);
  };
  it('flute, C4 to G6', () => check('flute', FLUTE));
  it('alto and tenor sax, B♭3 to F6', () => {
    check('alto-sax', SAX);
    check('tenor-sax', SAX);
  });
  it('trumpet, F♯3 to C6', () => check('trumpet', TRUMPET));
  it('the other B♭s: bis on sax, thumb on flute', () => {
    for (const m of [70, 82]) {
      expect(asChart(windFingerings('flute', m)[1])).toBe('Bb 1--|---Eb');
      expect(windFingerings('alto-sax', m)[1]).toMatchObject({ holes: [true, false, false, false, false, false], extra: ['bis key'], octave: m === 82 });
    }
  });
  it('fiddle, G3 to B5: each finger lands on the note, and flats and sharps get their own finger', () => {
    for (let m = 55; m <= 83; m++) for (const name of ['', 'Ab', 'G#']) for (const f of windFingerings('fiddle', m, name)) expect(violinPitch(f), `${m} ${name}`).toBe(m);
    expect(windFingerings('fiddle', 75, 'Eb')[0]).toMatchObject({ string: 'A', finger: 4, place: 'low' });
    expect(windFingerings('fiddle', 75, 'E♭')[0]).toMatchObject({ string: 'A', finger: 4, place: 'low' });
    expect(windFingerings('fiddle', 75, 'D#')[0]).toMatchObject({ string: 'A', finger: 3, place: 'high' });
    expect(windFingerings('fiddle', 70, 'Bb')[0]).toMatchObject({ string: 'A', finger: 1, place: 'low' });
  });
});

const songs = PRESETS.map((p) => ({ id: p.id, chart: parseChart(p.text).chart }));
const tunes = songs.filter((s) => s.chart.melody.length);
const KEYS = Array.from({ length: 12 }, (_, i) => i - 5);

describe('every song in every key', () => {
  it('has a fingering for every note, for the note that sounds, read either way', () => {
    expect(tunes.length).toBeGreaterThan(60);
    for (const id of INSTRUMENT_ORDER.filter((x) => INSTRUMENTS[x].view === 'wind'))
      for (const reads of ['bb', 'c'] as ClarinetReads[]) {
        const def = instrumentDef(id, reads);
        const { hard, comfort } = soundingReach(def);
        for (const { id: song, chart } of tunes)
          for (const k of KEYS)
            for (const n of fitLine(transposeChart(chart, k).melody, hard, comfort)) {
              const fingered = n.midi + def.transpose + (def.fingerShift ?? 0);
              const f = windFingerings(id, fingered);
              if (!f.length || fingered !== n.midi + INSTRUMENTS[id].transpose) throw new Error(`${id} read ${reads}, ${song} moved ${k}: sounding ${n.midi}`);
            }
      }
  });
  it('With friends: every part can play the tune it is shown, whole if it can fit', () => {
    for (const part of PARTS) {
      const { hard, comfort } = partTuneReach(part);
      for (const { id: song, chart } of tunes)
        for (const k of KEYS) {
          const from = transposeChart(chart, k).melody;
          const to = fitLine(from, hard, comfort);
          const say = `${part.id} ${song} ${k}`;
          for (const [i, n] of to.entries()) {
            if (n.midi < hard[0] || n.midi > hard[1] || mod12(n.midi - from[i].midi)) throw new Error(say);
            if (part.strings) {
              const s = placeOnNeck(n.midi, part.strings, 0, 5, 12);
              if (part.strings[s.string] + s.fret !== n.midi) throw new Error(say);
            }
          }
          const m = from.map((n) => n.midi);
          // (some octave is sure to hold a tune this narrow)
          if (Math.max(...m) - Math.min(...m) <= hard[1] - hard[0] - 11) expect(new Set(to.map((n, i) => n.midi - m[i])).size, say).toBe(1);
        }
    }
  });
  it('puts every chord shape on real frets, holding only the notes it names, within a hand', () => {
    const strings = INSTRUMENTS.guitar.strings!;
    const DEGREE: Record<string, number> = { '1': 0, '♭9': 1, '9': 2, '2': 2, '♯9': 3, '♭3': 3, '3': 4, '4': 5, '11': 5, '♯11': 6, '♭5': 6, '5': 7, '♯5': 8, '♭13': 8, '6': 9, '13': 9, '°7': 9, '♭7': 10, '7': 11 };
    const symbols = new Set(songs.flatMap(({ chart }) => KEYS.flatMap((k) => transposeChart(chart, k).bars.flatMap((b) => b.spans.flatMap((s) => (s.symbol ? [s.symbol] : []))))));
    expect(symbols.size).toBeGreaterThan(80);
    for (const symbol of symbols) {
      const chord = parseChord(symbol)!;
      for (const style of GRIP_STYLES) {
        const grips = gripChoices(chord, style.id, strings, 15);
        expect(grips.length, `${symbol} ${style.id}`).toBeGreaterThan(0);
        for (const g of grips) {
          const say = `${symbol} ${style.id} ${g.notes.map((n) => n.fret)}`;
          const held = g.notes.map((n) => n.fret).filter((f) => f > 0);
          expect(Math.max(...held) - Math.min(...held), say).toBeLessThanOrEqual(4);
          expect(new Set(g.notes.map((n) => n.string)).size, say).toBe(g.notes.length);
          for (const n of g.notes) {
            expect(strings[n.string] + n.fret, say).toBe(n.midi);
            expect(mod12(n.midi - chord.rootPc), `${say} ${n.degree}`).toBe(DEGREE[n.degree]);
          }
        }
      }
    }
  });
  it('lights the right frets on the guitar and bass necks', () => {
    for (const id of ['guitar', 'bass'] as const) {
      const { strings, frets } = INSTRUMENTS[id];
      for (let pc = 0; pc < 12; pc++) {
        const dots = fretDots(strings!, frets!, [{ pc } as never]);
        for (const d of dots) expect(mod12(strings![d.string] + d.fret)).toBe(pc);
        expect(dots.length).toBe(strings!.flatMap((s) => Array.from({ length: frets! + 1 }, (_, f) => mod12(s + f))).filter((x) => x === pc).length);
      }
    }
  });
});

describe('piano scales and arpeggios are fingered as scale books have them', () => {
  // two octaves up: https://faculty.evansville.edu/gu2/Scales.htm (the outside fingers as most books have them)
  const MAJOR = [0, 2, 4, 5, 7, 9, 11];
  const HARMONIC = [0, 2, 3, 5, 7, 8, 11];
  const two = (root: number, steps: number[]) => [...steps, ...steps.map((s) => s + 12), 24].map((s) => root + s);
  const fingers = (root: number, steps: number[], hand: 'R' | 'L') => {
    const up = two(root, steps);
    const all = pianoFingering([...up, ...up.slice(0, -1).reverse()], hand).join('');
    const half = all.slice(0, up.length);
    expect(all).toBe(half + [...half].reverse().slice(1).join(''));
    return half;
  };
  const C = ['123123412312345', '543213214321321'];
  const A_FLAT = ['341231234123123', '321432132143213'];
  it('major', () => {
    const book: [number, string, string][] = [
      ...[60, 67, 62, 69, 64].map((r): [number, string, string] => [r, C[0], C[1]]),
      [65, '123412312341234', C[1]],
      [71, C[0], '432143213214321'],
      [70, '412312341231234', '321432132143213'],
      [63, '312341231234123', '321432132143213'],
      [68, A_FLAT[0], A_FLAT[1]],
      [66, '234123123412312', '432132143213214'],
      [61, '231234123123412', '321432132143213'],
    ];
    for (const [r, right, left] of book) expect([r, fingers(r, MAJOR, 'R'), fingers(r - 12, MAJOR, 'L')]).toEqual([r, right, left]);
  });
  it('harmonic minor', () => {
    const book: [number, string, string][] = [
      ...[60, 67, 62, 69, 64].map((r): [number, string, string] => [r, C[0], C[1]]),
      [65, '123412312341234', C[1]],
      [71, C[0], '432143213214321'],
      [70, '412312341231234', '213214321321432'],
      [63, '312341231234123', '214321321432132'],
      [68, A_FLAT[0], A_FLAT[1]],
      [61, A_FLAT[0], A_FLAT[1]],
      [66, A_FLAT[0], '432132143213214'],
    ];
    for (const [r, right, left] of book) expect([r, fingers(r, HARMONIC, 'R'), fingers(r - 12, HARMONIC, 'L')]).toEqual([r, right, left]);
  });
  it('triads', () => {
    for (const r of [60, 65, 67]) expect([fingers(r, [0, 4, 7], 'R'), fingers(r, [0, 4, 7], 'L')]).toEqual(['1231235', '5421421']);
    for (const r of [62, 64, 69, 71]) expect([fingers(r, [0, 4, 7], 'R'), fingers(r, [0, 4, 7], 'L')]).toEqual(['1231235', '5321321']);
    for (const r of [60, 62, 63, 64, 65, 67, 69, 71]) expect([fingers(r, [0, 3, 7], 'R'), fingers(r, [0, 3, 7], 'L')]).toEqual(['1231235', '5421421']);
    for (const r of [61, 63, 68]) expect([fingers(r, [0, 4, 7], 'R'), fingers(r, [0, 4, 7], 'L')]).toEqual(['4124124', '2142142']);
    for (const r of [61, 66, 68]) expect([fingers(r, [0, 3, 7], 'R'), fingers(r, [0, 3, 7], 'L')]).toEqual(['4124124', '2142142']);
  });
  it('never puts the thumb on a black key in any seven-note scale, and a key cycle is fingered key by key', () => {
    const MODES = [MAJOR, HARMONIC, [0, 2, 3, 5, 7, 8, 10], [0, 2, 3, 5, 7, 9, 11], [0, 2, 3, 5, 7, 9, 10], [0, 2, 4, 5, 7, 9, 10], [0, 2, 4, 6, 7, 9, 11]];
    for (const steps of MODES)
      for (let r = 60; r < 72; r++)
        for (const hand of ['R', 'L'] as const) two(r, steps).forEach((m, i, all) => [1, 3, 6, 8, 10].includes(m % 12) && expect(pianoFingering(all, hand)[i], `${r} ${steps} ${hand}`).not.toBe(1));
    const scale = (r: number) => [...MAJOR, 12, ...[...MAJOR].reverse()].map((s) => r + s);
    expect(pianoFingering([...scale(60), ...scale(65), ...scale(70)], 'R')).toEqual([60, 65, 70].flatMap((r) => pianoFingering(scale(r), 'R')));
  });
});
