import { Chart } from './chart';
import { transposeChordSymbol } from './chords';
import { Key, keyLabel, mod12, pcOf, tonicFor, transposeKey } from './keys';

/**
 * Ways of playing a chart other than as written: in another key, or just a
 * stretch of it on a loop. The chart text itself is never changed; these build
 * the chart that is actually played and shown.
 */

/** Semitones as the nearest way round: −5 … +6, so a tune never jumps most of an octave. */
export const nearestShift = (semitones: number) => {
  const s = mod12(semitones);
  return s > 6 ? s - 12 : s;
};

/** The whole chart in another key: chords, key changes inside the tune, and the melody. */
export function transposeChart(chart: Chart, semitones: number): Chart {
  const shift = nearestShift(semitones);
  if (shift === 0) return chart;
  return {
    ...chart,
    key: transposeKey(chart.key, shift),
    bars: chart.bars.map((b) => {
      const key = transposeKey(b.key, shift);
      return { ...b, key, spans: b.spans.map((s) => ({ ...s, symbol: s.symbol === null ? null : transposeChordSymbol(s.symbol, shift, key) })) };
    }),
    melody: chart.melody.map((n) => ({ ...n, midi: n.midi + shift })),
  };
}

/** The twelve keys a tune can be moved to, in order from C, each with the shift that gets there. */
export function keyChoices(key: Key): { shift: number; label: string; original: boolean }[] {
  const home = pcOf(key.tonic);
  return Array.from({ length: 12 }, (_, pc) => {
    const shift = nearestShift(pc - home);
    return { shift, label: keyLabel({ tonic: tonicFor(pc, key.mode), mode: key.mode }), original: shift === 0 };
  });
}

/** Just bars `from`…`to` (counting from 0, both included), with the melody that falls inside them. */
export function sliceChart(chart: Chart, from: number, to: number): Chart {
  const a = Math.max(0, Math.min(chart.bars.length - 1, Math.min(from, to)));
  const b = Math.max(a, Math.min(chart.bars.length - 1, Math.max(from, to)));
  if (a === 0 && b === chart.bars.length - 1) return chart;
  const start = a * chart.beatsPerBar;
  const end = (b + 1) * chart.beatsPerBar;
  return {
    ...chart,
    bars: chart.bars.slice(a, b + 1),
    melody: chart.melody.filter((n) => n.start >= start - 1e-6 && n.start < end - 1e-6).map((n) => ({ ...n, start: n.start - start, beats: Math.min(n.beats, end - n.start) })),
  };
}
