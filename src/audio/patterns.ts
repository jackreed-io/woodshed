import { parseChord, ParsedChord } from '../theory/chords';
import { Chart, locate, StyleId } from '../theory/chart';
import { mod12 } from '../theory/keys';
import { pianoVoicings, smoothest } from '../theory/voicings';

/**
 * Pure pattern generators for the built-in backing band. Time is counted in
 * 8th-note steps from the top of the chart. No audio here — band.ts plays
 * whatever these return — so the musical logic is unit-testable.
 *
 * The aim is a band that sounds like people: a walking bass that moves
 * stepwise towards the next chord, rootless piano voicings that voice-lead,
 * comping that varies bar to bar (Charleston, push, anticipation), and a ride
 * pattern with the hi-hat on 2 and 4.
 */

export interface StepEvents {
  kick?: number; // velocity 0–1
  snare?: number;
  hat?: number;
  hatOpen?: number;
  /** Hi-hat closed with the foot (the "chick" on 2 and 4). */
  hatFoot?: number;
  ride?: number;
  /** Side stick (rim click). */
  stick?: number;
  crash?: number;
  /** Bass note (sounding MIDI) and its length in beats. */
  bass?: { midi: number; beats: number; velocity?: number };
  /** Comping chord (sounding MIDI notes) and its length in beats. */
  chord?: { midis: number[]; beats: number; velocity?: number };
}

const cache = new Map<string, ParsedChord | null>();
function chordOf(symbol: string | null): ParsedChord | null {
  if (!symbol) return null;
  if (!cache.has(symbol)) cache.set(symbol, parseChord(symbol));
  return cache.get(symbol) ?? null;
}

/** Lowest MIDI note with this pitch class at or above `floor`. */
function atOrAbove(pc: number, floor: number): number {
  return floor + mod12(pc - floor);
}

const BASS_FLOOR = 33; // A1
const BASS_LOW = 31;
const BASS_HIGH = 52;
const fitBass = (m: number) => (m > BASS_HIGH ? m - 12 : m < BASS_LOW ? m + 12 : m);

function chordPc(chord: ParsedChord, num: number): number | null {
  const i = chord.intervals.findIndex((ivl) => parseInt(ivl, 10) === num);
  return i < 0 ? null : chord.pcs[i];
}

/** Close voicing around middle C: 3rd, 7th (or 6th), plus 9th/5th; root added for triads. */
export function compVoicing(chord: ParsedChord): number[] {
  const third = chordPc(chord, 3) ?? chordPc(chord, 4) ?? chordPc(chord, 2);
  const seventh = chordPc(chord, 7) ?? chordPc(chord, 6);
  const colour = chordPc(chord, 9) ?? chordPc(chord, 13) ?? chordPc(chord, 5);
  const pcs: number[] = [];
  if (third !== null) pcs.push(third);
  if (seventh !== null) pcs.push(seventh);
  if (colour !== null) pcs.push(colour);
  if (seventh === null) pcs.push(chord.rootPc);
  const midis = [...new Set(pcs)].map((pc) => atOrAbove(pc, 53));
  return midis.sort((a, b) => a - b);
}

function bassRoot(chord: ParsedChord): number {
  const pc = chord.bass ? mod12(parseChord(chord.bass)?.rootPc ?? chord.rootPc) : chord.rootPc;
  return atOrAbove(pc, BASS_FLOOR);
}

/** Absolute beat where the span containing `beat` starts, and its length. */
function spanBounds(chart: Chart, beat: number) {
  const here = locate(chart, beat);
  const barStart = here.barIndex * chart.beatsPerBar;
  return { here, start: barStart + here.span.start, length: here.span.beats };
}

/**
 * Walking bass. Beat 1 of each chord is the root; the last beat before a change
 * is a chromatic approach into the next root; the beats between walk through
 * chord and scale tones in the direction of the next root.
 */
function walkingBass(chart: Chart, beat: number): number | null {
  const { here, start, length } = spanBounds(chart, beat);
  const chord = chordOf(here.span.symbol);
  if (!chord) return null;
  const root = bassRoot(chord);
  const into = Math.round(beat - start);
  if (into === 0) return root;

  const nextChord = chordOf(locate(chart, start + length).span.symbol) ?? chord;
  // The note the bass will actually land on next.
  const target = bassRoot(nextChord);
  const steps = Math.round(length);
  if (into === steps - 1) {
    // Chromatic approach: from below when the line is rising, from above when falling.
    const rising = target > root || (target === root && here.barIndex % 2 === 0);
    return rising ? target - 1 : target + 1;
  }
  const third = chordPc(chord, 3) ?? chordPc(chord, 4) ?? chord.rootPc;
  const fifth = chordPc(chord, 5) ?? chord.rootPc;
  const ninth = mod12(chord.rootPc + (chord.intervals.includes('3m') && chord.intervals.includes('5d') ? 1 : 2));
  const seventh = chordPc(chord, 7) ?? chordPc(chord, 6) ?? fifth;
  const rising = target >= root || root < 38;
  const line = rising
    ? here.barIndex % 2 === 0
      ? [third, fifth]
      : [ninth, third]
    : [seventh, fifth];
  const pc = line[(into - 1) % line.length];
  return fitBass(rising ? atOrAbove(pc, root + 1) : atOrAbove(pc, root - 12));
}

function boogieBass(chart: Chart, beat: number): number | null {
  const here = locate(chart, beat);
  const chord = chordOf(here.span.symbol);
  if (!chord) return null;
  const root = bassRoot(chord);
  const minor = chord.intervals.includes('3m');
  const pattern = minor ? [0, 3, 7, 10] : [0, 4, 7, 9];
  const intoSpan = Math.round(here.beatInBar - here.span.start);
  return root + pattern[intoSpan % 4];
}

/** Rootless piano voicings for every chord of a chart, voice-led from one to the next. */
const voicingCache = new WeakMap<Chart, Map<string, number[]>>();
function chartVoicings(chart: Chart): Map<string, number[]> {
  let map = voicingCache.get(chart);
  if (map) return map;
  map = new Map();
  let prev: number[] | null = null;
  chart.bars.forEach((bar, b) =>
    bar.spans.forEach((s, i) => {
      const c = chordOf(s.symbol);
      if (!c) return;
      const options = pianoVoicings(c).filter((v) => v.id.startsWith('rootless'));
      const pick = smoothest(options, prev).notes.map((n) => n.midi);
      map!.set(`${b}:${i}`, pick);
      prev = pick;
    }),
  );
  voicingCache.set(chart, map);
  return map;
}

/** Everything the band plays on one 8th-note step. */
export function eventsForStep(chart: Chart, style: StyleId, step: number): StepEvents {
  const stepsPerBar = chart.beatsPerBar * 2;
  const totalSteps = chart.bars.length * stepsPerBar;
  const s = ((step % totalSteps) + totalSteps) % totalSteps;
  const inBar = s % stepsPerBar;
  const beat = s / 2;
  const onBeat = inBar % 2 === 0;
  const beatInBar = Math.floor(inBar / 2);
  const here = locate(chart, beat);
  const bar = here.barIndex;
  const lastBar = bar === chart.bars.length - 1;
  const chord = chordOf(here.span.symbol);
  const spanStart = Math.abs(here.beatInBar - here.span.start) < 1e-6;
  const fourFour = chart.beatsPerBar === 4;
  const ev: StepEvents = {};

  // ── Drums ───────────────────────────────────────────────────────────
  if (!fourFour) {
    if (inBar === 0) ev.kick = 0.7;
    if (onBeat) ev.ride = beatInBar === 0 ? 0.6 : 0.4;
    if (onBeat && beatInBar > 0) ev.hatFoot = 0.3;
  } else if (style === 'ballad') {
    // Slow and spacious: soft ride on every beat, hi-hat on 2 and 4, nothing else.
    if (onBeat) ev.ride = beatInBar % 2 === 1 ? 0.34 : 0.26;
    if (inBar === 2 || inBar === 6) ev.hatFoot = 0.26;
    if (lastBar && inBar === 7) ev.ride = 0.2;
  } else if (style === 'swing') {
    // Spang-a-lang: ride on every beat, skip note on the "a" of 2 and 4, accents on 2 and 4.
    if (onBeat) ev.ride = beatInBar % 2 === 1 ? 0.62 : 0.48;
    if (inBar === 3 || inBar === 7) ev.ride = 0.34;
    if (s === 0) ev.ride = 0.85;
    if (inBar === 2 || inBar === 6) ev.hatFoot = 0.4;
    if (onBeat) ev.kick = 0.1; // feathered
    // Light snare comping that changes from bar to bar, and a small fill into the top.
    if (lastBar) {
      if (inBar === 5) ev.snare = 0.28;
      if (inBar === 6) ev.snare = 0.34;
      if (inBar === 7) {
        ev.snare = 0.45;
        ev.kick = 0.4;
      }
    } else if (bar % 4 === 1 && inBar === 5) ev.snare = 0.18;
    else if (bar % 4 === 3 && inBar === 3) ev.snare = 0.2;
    else if (bar % 4 === 2 && inBar === 7) ev.snare = 0.14;
  } else if (style === 'shuffle') {
    if (inBar === 0 || inBar === 4) ev.kick = 0.75;
    if (inBar === 7 && bar % 2 === 1) ev.kick = 0.35;
    if (inBar === 2 || inBar === 6) ev.snare = 0.62;
    if (inBar === 5 && bar % 2 === 0) ev.snare = 0.12;
    ev.hat = onBeat ? 0.42 : 0.24;
    if (lastBar && inBar >= 5) ev.snare = 0.3 + (inBar - 5) * 0.12;
    if (s === 0) ev.crash = 0.4;
  } else if (style === 'bossa') {
    if (inBar === 0 || inBar === 4) ev.kick = 0.45;
    if (inBar === 3 || inBar === 7) ev.kick = 0.3;
    const rim = bar % 2 === 0 ? [0, 3, 6] : [2, 5];
    if (rim.includes(inBar)) ev.stick = 0.5;
    ev.hat = onBeat ? 0.22 : 0.16;
  } else {
    if (inBar === 0) ev.kick = 0.72;
    if (inBar === 5 || (inBar === 4 && bar % 2 === 1)) ev.kick = 0.45;
    if (inBar === 2 || inBar === 6) ev.snare = 0.6;
    ev.hat = onBeat ? 0.4 : 0.24;
    if (lastBar && inBar >= 6) ev.snare = 0.4 + (inBar - 6) * 0.15;
    if (s === 0) ev.crash = 0.45;
  }

  if (!chord) return ev;

  // ── Bass ────────────────────────────────────────────────────────────
  const root = bassRoot(chord);
  const fifth = atOrAbove(chordPc(chord, 5) ?? chord.rootPc, root);
  if (style === 'ballad' && fourFour) {
    // Bass "in two": root on 1, then the 5th (or a step into the next chord) on 3.
    if (inBar === 0 || spanStart) ev.bass = { midi: root, beats: Math.min(1.9, here.span.beats - 0.1), velocity: 0.8 };
    else if (inBar === 4) {
      const walked = walkingBass(chart, beat + 1);
      const nextBar = locate(chart, beat + 2).span.symbol !== here.span.symbol;
      ev.bass = { midi: nextBar && walked !== null ? walked : fifth - 12 >= BASS_LOW ? fifth - 12 : fifth, beats: 1.9, velocity: 0.68 };
    }
  } else if (style === 'swing' || !fourFour) {
    if (onBeat) {
      const midi = walkingBass(chart, beat);
      if (midi !== null) ev.bass = { midi, beats: 0.9, velocity: beatInBar % 2 === 0 ? 0.85 : 0.72 };
    }
  } else if (style === 'shuffle') {
    if (onBeat) {
      const midi = boogieBass(chart, beat);
      if (midi !== null) ev.bass = { midi, beats: 0.8 };
    }
  } else if (style === 'bossa') {
    if (inBar === 0) ev.bass = { midi: root, beats: 1.4 };
    else if (inBar === 3) ev.bass = { midi: fifth - 12 >= BASS_LOW ? fifth - 12 : fifth, beats: 0.5, velocity: 0.6 };
    else if (inBar === 4) ev.bass = { midi: fifth - 12 >= BASS_LOW ? fifth - 12 : fifth, beats: 1.4 };
    else if (inBar === 7) ev.bass = { midi: root, beats: 0.5, velocity: 0.6 };
    else if (spanStart) ev.bass = { midi: root, beats: 1 };
  } else {
    if (inBar === 0) ev.bass = { midi: root, beats: 1.4 };
    else if (inBar === 3) ev.bass = { midi: root, beats: 0.45, velocity: 0.6 };
    else if (inBar === 4) ev.bass = { midi: root, beats: 1 };
    else if (inBar === 6) ev.bass = { midi: fifth, beats: 0.9, velocity: 0.7 };
    else if (spanStart) ev.bass = { midi: root, beats: 1 };
  }

  // ── Piano ───────────────────────────────────────────────────────────
  const voiced = (b: number, i: number) => chartVoicings(chart).get(`${b}:${i}`);
  const rootless = voiced(bar, here.spanIndex) ?? compVoicing(chord);
  const remaining = here.span.start + here.span.beats - here.beatInBar;

  if (style === 'ballad' && fourFour) {
    // Let each chord ring; a soft re-strike half-way through long ones.
    if (spanStart) ev.chord = { midis: rootless, beats: Math.max(0.5, Math.min(4, remaining) - 0.05), velocity: 0.4 };
    else if (inBar === 5 && remaining >= 1.5 && bar % 2 === 1) ev.chord = { midis: rootless.slice(1), beats: remaining - 0.05, velocity: 0.28 };
  } else if (style === 'swing' && fourFour) {
    // Four comping figures, rotated bar by bar; the fourth pushes the next bar's chord early.
    const figures: Record<number, { step: number; beats: number }[]> = {
      0: [{ step: 0, beats: 1.3 }, { step: 3, beats: 0.4 }], // Charleston
      1: [{ step: 2, beats: 0.8 }, { step: 5, beats: 0.4 }],
      2: [{ step: 1, beats: 0.4 }, { step: 4, beats: 1.4 }],
      3: [{ step: 2, beats: 0.5 }, { step: 7, beats: 1.2 }], // anticipation
    };
    const fig = figures[bar % 4];
    const hit = fig.find((f) => f.step === inBar);
    const anticipatedHere = bar % 4 === 0 && bar > 0 && inBar === 0; // already played on the "and" of 4
    if (hit && !anticipatedHere) {
      let midis = rootless;
      if (inBar === 7) {
        // Play the next chord half a beat early.
        const ahead = locate(chart, beat + 0.5);
        midis = voiced(ahead.barIndex, ahead.spanIndex) ?? midis;
      }
      ev.chord = { midis, beats: hit.beats, velocity: inBar % 2 === 1 ? 0.5 : 0.42 };
    } else if (spanStart && inBar !== 0 && !fig.some((f) => Math.abs(f.step - inBar) <= 1)) {
      ev.chord = { midis: rootless, beats: 0.8, velocity: 0.42 };
    }
  } else if (style === 'bossa') {
    const pattern = bar % 2 === 0 ? [0, 3, 6] : [2, 5];
    if (pattern.includes(inBar) || (spanStart && !pattern.includes(inBar - 1))) ev.chord = { midis: rootless, beats: 0.9, velocity: 0.42 };
  } else if (style === 'shuffle') {
    const v = compVoicing(chord);
    if (inBar === 2 || inBar === 6) ev.chord = { midis: v, beats: 0.35, velocity: 0.45 };
    else if (spanStart && inBar !== 0) ev.chord = { midis: v, beats: 0.35, velocity: 0.45 };
  } else {
    const v = compVoicing(chord);
    if (spanStart) ev.chord = { midis: [root + 12, ...v], beats: Math.max(0.5, Math.min(2, remaining) - 0.1), velocity: 0.45 };
    else if (fourFour && inBar === 4 && remaining >= 2) ev.chord = { midis: v, beats: 1.8, velocity: 0.34 };
    else if (fourFour && inBar === 3) ev.chord = { midis: v, beats: 0.4, velocity: 0.28 };
  }

  return ev;
}
