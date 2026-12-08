import { parseChord, ParsedChord } from '../theory/chords';
import { Chart, locate, StyleId } from '../theory/chart';
import { mod12 } from '../theory/keys';

/**
 * Pure pattern generators for the built-in backing band. Time is counted in
 * 8th-note steps from the top of the chart. No audio here — band.ts plays
 * whatever these return — so the musical logic is unit-testable.
 */

export interface StepEvents {
  kick?: number; // velocity 0–1
  snare?: number;
  hat?: number;
  ride?: number;
  /** Bass note (sounding MIDI) and its length in beats. */
  bass?: { midi: number; beats: number };
  /** Comping chord (sounding MIDI notes) and its length in beats. */
  chord?: { midis: number[]; beats: number };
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

function chordPc(chord: ParsedChord, num: number): number | null {
  const i = chord.intervals.findIndex((ivl) => parseInt(ivl, 10) === num);
  return i < 0 ? null : chord.pcs[i];
}

/** Root-position-free voicing around middle C: 3rd, 7th (or 6th), plus 9th/5th; root added for triads. */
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

function walkingBass(chart: Chart, beat: number): number | null {
  const here = locate(chart, beat);
  const chord = chordOf(here.span.symbol);
  if (!chord) return null;
  const root = bassRoot(chord);
  const intoSpan = Math.round(here.beatInBar - here.span.start);
  if (intoSpan === 0) return root;

  const next = locate(chart, beat + 1);
  const nextChord = chordOf(next.span.symbol);
  const changing = next.span !== here.span && nextChord && nextChord.symbol !== chord.symbol;
  if (changing && nextChord) {
    // Chromatic approach into the next root, from below or above on alternate bars.
    const target = bassRoot(nextChord);
    return here.barIndex % 2 === 0 ? target - 1 : target + 1;
  }
  const third = chordPc(chord, 3) ?? chordPc(chord, 4) ?? chord.rootPc;
  const fifth = chordPc(chord, 5) ?? chord.rootPc;
  const top = chordPc(chord, 7) ?? chordPc(chord, 6) ?? fifth;
  const line = [third, fifth, top];
  return atOrAbove(line[(intoSpan - 1) % line.length], root);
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
  const chord = chordOf(here.span.symbol);
  const spanStart = Math.abs(here.beatInBar - here.span.start) < 1e-6;
  const fourFour = chart.beatsPerBar === 4;
  const ev: StepEvents = {};

  // ── Drums ───────────────────────────────────────────────────────────
  if (!fourFour) {
    if (inBar === 0) ev.kick = 0.9;
    if (onBeat) ev.hat = beatInBar === 0 ? 0.6 : 0.4;
    if (onBeat && beatInBar === chart.beatsPerBar - 1) ev.snare = 0.5;
  } else if (style === 'swing') {
    if (onBeat) ev.ride = beatInBar % 2 === 0 ? 0.55 : 0.7;
    if (inBar === 3 || inBar === 7) ev.ride = 0.4;
    if (inBar === 2 || inBar === 6) ev.hat = 0.6;
    if (inBar === 0) ev.kick = 0.35;
  } else if (style === 'shuffle') {
    if (inBar === 0 || inBar === 4) ev.kick = 0.9;
    if (inBar === 7) ev.kick = 0.45;
    if (inBar === 2 || inBar === 6) ev.snare = 0.8;
    ev.hat = onBeat ? 0.55 : 0.3;
  } else if (style === 'bossa') {
    if (inBar === 0 || inBar === 4) ev.kick = 0.7;
    if (inBar === 3 || inBar === 7) ev.kick = 0.45;
    const rim = here.barIndex % 2 === 0 ? [0, 3, 6] : [2, 5];
    if (rim.includes(inBar)) ev.snare = 0.35;
    ev.hat = 0.28;
  } else {
    if (inBar === 0 || inBar === 4) ev.kick = 0.9;
    if (inBar === 5) ev.kick = 0.5;
    if (inBar === 2 || inBar === 6) ev.snare = 0.8;
    ev.hat = onBeat ? 0.5 : 0.32;
  }

  if (!chord) return ev;

  // ── Bass ────────────────────────────────────────────────────────────
  const root = bassRoot(chord);
  const fifth = atOrAbove(chordPc(chord, 5) ?? chord.rootPc, root);
  if (style === 'swing' || !fourFour) {
    if (onBeat) {
      const midi = walkingBass(chart, beat);
      if (midi !== null) ev.bass = { midi, beats: 0.95 };
    }
  } else if (style === 'shuffle') {
    if (onBeat) {
      const midi = boogieBass(chart, beat);
      if (midi !== null) ev.bass = { midi, beats: 0.9 };
    }
  } else if (style === 'bossa') {
    if (inBar === 0) ev.bass = { midi: root, beats: 1.4 };
    else if (inBar === 3) ev.bass = { midi: fifth, beats: 0.5 };
    else if (inBar === 4) ev.bass = { midi: fifth, beats: 1.4 };
    else if (inBar === 7) ev.bass = { midi: root, beats: 0.5 };
    else if (spanStart) ev.bass = { midi: root, beats: 1 };
  } else {
    if (inBar === 0) ev.bass = { midi: root, beats: 1.4 };
    else if (inBar === 3) ev.bass = { midi: root, beats: 0.5 };
    else if (inBar === 4) ev.bass = { midi: root, beats: 1 };
    else if (inBar === 6) ev.bass = { midi: fifth, beats: 1 };
    else if (spanStart) ev.bass = { midi: root, beats: 1 };
  }

  // ── Keys ────────────────────────────────────────────────────────────
  const midis = compVoicing(chord);
  const remaining = here.span.start + here.span.beats - here.beatInBar;
  if (style === 'straight' || !fourFour) {
    if (spanStart) ev.chord = { midis, beats: Math.max(0.5, remaining - 0.1) };
  } else if (style === 'swing') {
    if (inBar === 0) ev.chord = { midis, beats: 1.2 };
    else if (inBar === 3) ev.chord = { midis, beats: 0.6 };
    else if (spanStart) ev.chord = { midis, beats: 0.8 };
  } else if (style === 'shuffle') {
    if (inBar === 2 || inBar === 6) ev.chord = { midis, beats: 0.4 };
    else if (spanStart && inBar !== 0) ev.chord = { midis, beats: 0.4 };
  } else {
    if (inBar === 0 || inBar === 3 || inBar === 6) ev.chord = { midis, beats: 0.9 };
    else if (spanStart) ev.chord = { midis, beats: 0.9 };
  }

  return ev;
}
