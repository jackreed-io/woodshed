import { describe, expect, it } from 'vitest';
import { parseChord } from '../src/theory/chords';
import { GUITAR_SHAPES, guitarVoicing, pianoVoicings, smoothest } from '../src/theory/voicings';

const chord = (s: string) => parseChord(s)!;
const piano = (s: string, id: string) => pianoVoicings(chord(s)).find((v) => v.id === id)!;
const names = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const spell = (v: { notes: { midi: number }[] }) => v.notes.map((n) => names[n.midi % 12]).join(' ');
const frets = (s: string, id: string) => guitarVoicing(chord(s), GUITAR_SHAPES.find((g) => g.id === id)!)!.frets.map((f) => (f === null ? 'x' : f)).join(' ');

describe('piano voicings', () => {
  it('builds the two rootless shapes for a ii–V–I in C', () => {
    expect(spell(piano('Dm7', 'rootless-a'))).toBe('F A C E'); // ♭3 5 ♭7 9
    expect(spell(piano('G7', 'rootless-b'))).toBe('F A B E'); // ♭7 9 3 13
    expect(spell(piano('Cmaj7', 'rootless-a'))).toBe('E G B D'); // 3 5 7 9
    expect(piano('G7', 'rootless-b').notes.map((n) => n.degree)).toEqual(['♭7', '9', '3', '13']);
    // Dm7 (A form) → G7 (B form): only one note moves, by a half step
    const a = piano('Dm7', 'rootless-a').notes.map((n) => n.midi);
    const b = piano('G7', 'rootless-b').notes.map((n) => n.midi);
    expect(a.map((m, i) => Math.abs(m - b[i]))).toEqual([0, 0, 1, 0]);
  });

  it('shells, spreads and special voicings', () => {
    expect(spell(piano('G7', 'shell'))).toMatch(/^G (B F|F B)$/);
    expect(spell(piano('Cmaj7', 'lush'))).toBe('C B E G D');
    expect(spell(piano('Dm7', 'barron'))).toBe('D A E F C G');
    expect(spell(piano('Dm7', 'sowhat'))).toBe('D G C F A');
    expect(spell(piano('C7', 'upper'))).toMatch(/^C (E Bb|Bb E) D Gb A$/); // tritone + D major triad
    expect(spell(piano('C6', 'sixnine'))).toBe('C E A D G C');
    expect(pianoVoicings(chord('Bm7b5')).find((v) => v.id === 'rootless-a')!.notes.map((n) => n.degree)).toEqual(['♭3', '♭5', '♭7', '1']);
  });

  it('respects the alterations written in the symbol', () => {
    expect(piano('G7b9', 'rootless-b').notes.map((n) => n.degree)).toEqual(['♭7', '♭9', '3', '13']);
    expect(piano('G7#5', 'rootless-a').notes.map((n) => n.degree)).toContain('3');
    expect(piano('C', 'shell').notes.map((n) => n.degree)).toContain('6');
  });

  it('every voicing ascends, stays on the keyboard and each hand spans at most a tenth', () => {
    for (const root of ['C', 'F#', 'Bb', 'E']) {
      for (const q of ['maj7', 'm7', '7', 'm7b5', 'dim7', '6', '9', '13', '7b9', 'm9', 'sus4', '']) {
        for (const v of pianoVoicings(chord(root + q))) {
          const midis = v.notes.map((n) => n.midi);
          expect([...midis].sort((a, b) => a - b), `${root}${q} ${v.id}`).toEqual(midis);
          expect(Math.min(...midis)).toBeGreaterThanOrEqual(28);
          expect(Math.max(...midis)).toBeLessThanOrEqual(88);
          for (const hand of ['L', 'R'] as const) {
            const h = v.notes.filter((n) => n.hand === hand && n.midi >= 48).map((n) => n.midi);
            if (h.length > 1) expect(Math.max(...h) - Math.min(...h), `${root}${q} ${v.id} ${hand}`).toBeLessThanOrEqual(16);
          }
        }
      }
    }
  });

  it('picks the shape nearest the previous chord', () => {
    const options = pianoVoicings(chord('G7')).filter((v) => v.id.startsWith('rootless'));
    const prev = piano('Dm7', 'rootless-a').notes.map((n) => n.midi);
    expect(smoothest(options, prev).id).toBe('rootless-b');
  });
});

describe('guitar voicings', () => {
  it('lays out the standard jazz grips', () => {
    expect(frets('G7', 'shell6')).toBe('3 x 3 4 x x');
    expect(frets('Gmaj7', 'shell6')).toBe('3 x 4 4 x x');
    expect(frets('Gm7', 'shell6')).toBe('3 x 3 3 x x');
    expect(frets('Cmaj7', 'shell5')).toBe('x 3 2 4 x x');
    expect(frets('C7', 'shell5')).toBe('x 3 2 3 x x');
    expect(frets('C9', 'ninth5')).toBe('x 3 2 3 3 x');
    expect(frets('Dm9', 'ninth5')).toBe('x 5 3 5 5 x');
    expect(frets('G13', 'thirteen6')).toBe('3 x 3 4 5 x');
    expect(frets('Gmaj7', 'drop3')).toBe('3 x 4 4 3 x');
    expect(frets('Dm7', 'drop2')).toBe('x x 12 14 13 13');
  });

  it('finds a playable shape (four-fret span) for every quality in every key', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const q of ['maj7', 'm7', '7', 'm7b5']) {
        for (const shape of GUITAR_SHAPES) {
          const v = guitarVoicing(chord(names[pc] + q), shape);
          expect(v, `${names[pc]}${q} ${shape.id}`).not.toBeNull();
          const used = v!.frets.filter((f): f is number => f !== null);
          expect(Math.max(...used) - Math.min(...used)).toBeLessThanOrEqual(3);
        }
      }
    }
  });
});

import { keyboardRange, planSpan, planVoicings as planForRange } from '../src/theory/voicingPlan';
import { parseChart as parseChartForRange } from '../src/theory/chart';

describe('keyboard range for the voicing highway', () => {
  it('starts and ends on a C and holds every note', () => {
    expect(keyboardRange(50, 76, 3)).toEqual({ low: 48, high: 84 });
    expect(keyboardRange(48, 72, 2)).toEqual({ low: 48, high: 72 });
  });
  it('never shows fewer octaves than asked, widening towards the roomier side', () => {
    const r = keyboardRange(60, 67, 3);
    expect(r.high - r.low).toBe(36);
    expect(r.low % 12).toBe(0);
    expect(r.low).toBeLessThanOrEqual(60);
    expect(r.high).toBeGreaterThanOrEqual(67);
  });
  it('covers a planned tune, bass note included when shown', () => {
    const chart = parseChartForRange('key: F\n| Gm7 | C7 | Fmaj7 | D7 |').chart;
    const plan = planForRange(chart, 'rootless');
    const withBass = planSpan(plan, true)!;
    const without = planSpan(plan, false)!;
    expect(withBass[0]).toBeLessThan(without[0]);
    const r = keyboardRange(withBass[0], withBass[1], 3);
    for (const c of plan) for (const n of c.voicing.notes) expect(n.midi >= r.low && n.midi <= r.high).toBe(true);
  });
});

import { spellVoiced } from '../src/theory/voicings';
import { parseChord as parseChordForSpelling } from '../src/theory/chords';
import { cleanView, DEFAULT_VIEW } from '../src/components/highway';

describe('note names on a voicing', () => {
  const name = (symbol: string, midi: number, degree: string) => spellVoiced(parseChordForSpelling(symbol)!, { midi, degree });
  it('spells chord tones the way the chord does', () => {
    expect(name('F7', 63, '♭7')).toBe('Eb');
    expect(name('D7', 66, '3')).toBe('F#');
    expect(name('Gm7', 70, '♭3')).toBe('Bb');
    expect(name('Bbmaj7', 69, '7')).toBe('A');
  });
  it('builds added colours from the root', () => {
    expect(name('Cmaj7', 62, '9')).toBe('D');
    expect(name('C7', 61, '♭9')).toBe('Db');
    expect(name('Fmaj7', 71, '♯11')).toBe('B');
    expect(name('Eb7', 72, '13')).toBe('C');
  });
  it('simplifies spellings nobody wants to read on a moving note', () => {
    expect(name('Abdim7', 71, '♭3')).toBe('B');
    expect(name('Abdim7', 65, '6')).toBe('F');
  });
});

describe('saved Night Keys view', () => {
  it('fills in new options and drops looks that no longer exist', () => {
    expect(cleanView(undefined)).toEqual(DEFAULT_VIEW);
    const old = cleanView({ look: 'ivory', tilt: 'high', shapes: 'guide', dim: true } as never);
    expect(old.look).toBe('lanes');
    expect(old.tilt).toBe('high');
    expect(old.dim).toBe(true);
    expect(old.marks).toBe('names');
    expect(old.colour).toBe('chord');
    expect(old.chordNames).toBe('road');
    expect('shapes' in old).toBe(false);
  });
});
