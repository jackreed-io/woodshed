import { parseChord, ParsedChord } from '../theory/chords';
import { Chart, locate, StyleId } from '../theory/chart';
import { gripChoices, GripStyle, nearestGrip } from '../theory/jam';
import { compVoicing, eventsForStep } from './patterns';

/**
 * The guitarist in the band, for guitar players: the chords as real shapes on
 * the neck, strummed the way each feel asks for. In the Jam view it is given
 * the same shape style and hand position as the screen, so what you hear is the
 * shape that is lit. Pure: band.ts plays what this returns.
 */
export interface Strum {
  /** Sounding notes, lowest string first. */
  midis: number[];
  beats: number;
  velocity: number;
}
export const GUITAR = [40, 45, 50, 55, 59, 64];

const parsed = new Map<string, ParsedChord | null>();
const chordOf = (symbol: string) => {
  if (!parsed.has(symbol)) parsed.set(symbol, parseChord(symbol));
  return parsed.get(symbol) ?? null;
};

/** The shape for a chord nearest a place on the neck, as sounding notes from the lowest string up. */
export function guitarShape(symbol: string, style: GripStyle = 'shells', hand = 8): number[] {
  const chord = chordOf(symbol);
  if (!chord) return [];
  const grip = nearestGrip(gripChoices(chord, style, GUITAR, 15), hand) ?? nearestGrip(gripChoices(chord, 'shells', GUITAR, 15), hand);
  return grip ? grip.notes.map((n) => n.midi).sort((a, b) => a - b) : compVoicing(chord);
}

/** The guitar on a groove's own chord hits. */
export function guitarHit(chart: Chart, step: number, hit: { beats: number; velocity?: number } | undefined, grip: GripStyle = 'shells', hand = 8, after = 0): Strum | null {
  if (!hit) return null;
  const total = chart.bars.length * chart.beatsPerBar;
  const here = locate(chart, (((step / 2 + after) % total) + total) % total);
  return here.span.symbol ? { midis: guitarShape(here.span.symbol, grip, hand), beats: hit.beats, velocity: Math.min(0.85, (hit.velocity ?? 0.45) + 0.25) } : null;
}

/** What the guitar plays on one 8th-note step, or null for nothing. */
export function guitarStrum(chart: Chart, style: StyleId, step: number, grip: GripStyle = 'shells', hand = 8): Strum | null {
  const stepsPerBar = chart.beatsPerBar * 2;
  const total = chart.bars.length * stepsPerBar;
  const s = ((step % total) + total) % total;
  const here = locate(chart, s / 2);
  if (!here.span.symbol) return null;
  const inBar = s % stepsPerBar;
  const into = here.beatInBar - here.span.start;
  const left = here.span.beats - into;
  const all = () => guitarShape(here.span.symbol!, grip, hand);
  if (style === 'ballad') {
    // let the shape ring, then answer it: the top two strings on 2-and, the whole shape again on 4
    if (Math.abs(into) < 1e-6) return { midis: all(), beats: Math.min(2, left), velocity: 0.8 };
    if (into === 1.5 && left >= 1) return { midis: all().slice(1), beats: Math.min(1.5, left), velocity: 0.6 };
    if (into % 4 === 3) return { midis: all(), beats: Math.min(1, left), velocity: 0.62 };
    return into >= 4 && into % 4 === 0 ? { midis: all(), beats: 2, velocity: 0.74 } : null;
  }
  // four to the bar, short, leaning on 2 and 4: how a guitar plays rhythm in a swing band
  if (style === 'swing') return inBar % 2 ? null : { midis: all(), beats: 0.6, velocity: (inBar / 2) % 2 ? 0.7 : 0.55 };
  const hit = eventsForStep(chart, style, s).chord;
  return hit ? { midis: all(), beats: hit.beats, velocity: Math.min(0.85, (hit.velocity ?? 0.45) + 0.25) } : null;
}
