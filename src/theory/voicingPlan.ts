import { Chart } from './chart';
import { parseChord, ParsedChord } from './chords';
import { mod12 } from './keys';
import { pianoVoicings, PianoVoicing, smoothest } from './voicings';

/** Which piano voicings the highway (and the band's pianist) uses for a pass through the chart. */
export type VoicingMode = 'shell' | 'rootless' | 'lush' | 'shuffle1' | 'shuffle2' | 'shuffleAll';

export const VOICING_MODES: { id: VoicingMode; label: string; hint: string }[] = [
  { id: 'shell', label: 'Shells (easiest)', hint: 'Root in the left hand, 3rd and 7th in the right.' },
  { id: 'rootless', label: 'Rootless · one hand', hint: 'Four-note rootless voicings that glide from chord to chord.' },
  { id: 'lush', label: 'Lush · two hands', hint: 'Root and 7th low, 3rd, colour note and 9th on top.' },
  { id: 'shuffle1', label: 'Shuffle · one hand', hint: 'A random one-hand voicing for every chord.' },
  { id: 'shuffle2', label: 'Shuffle · two hands', hint: 'A random two-hand voicing for every chord.' },
  { id: 'shuffleAll', label: 'Shuffle · everything', hint: 'Any voicing at all. Different every time round.' },
];

const ONE_HAND = ['rootless-a', 'rootless-b'];

export interface PlannedChord {
  bar: number;
  span: number;
  /** Beats from the top of the chart. */
  start: number;
  beats: number;
  symbol: string;
  chord: ParsedChord;
  voicing: PianoVoicing;
  /** The bass player's note, shown when the voicing itself has no root at the bottom. */
  bass: number | null;
}

/** Small deterministic random generator so a pass looks the same on every frame. */
function rng(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Choose a voicing for every chord of the chart. `pass` is which time round the
 * form this is: shuffle modes give a different set each pass.
 */
export function planVoicings(chart: Chart, mode: VoicingMode, pass = 0, seed = 1): PlannedChord[] {
  const rand = rng(seed * 7919 + pass * 104729 + 13);
  const out: PlannedChord[] = [];
  let prevNotes: number[] | null = null;
  let prevId = '';
  chart.bars.forEach((bar, b) =>
    bar.spans.forEach((s, i) => {
      const chord = s.symbol ? parseChord(s.symbol) : null;
      if (!chord) return;
      const all = pianoVoicings(chord);
      const one = all.filter((v) => ONE_HAND.includes(v.id));
      const two = all.filter((v) => !ONE_HAND.includes(v.id));
      let voicing: PianoVoicing;
      if (mode === 'shell') voicing = all.find((v) => v.id === 'shell')!;
      else if (mode === 'lush') voicing = all.find((v) => v.id === 'lush')!;
      else if (mode === 'rootless') voicing = smoothest(one, prevNotes);
      else {
        const pool = mode === 'shuffle1' ? one : mode === 'shuffle2' ? two : all;
        // Never the same shape twice running when there's a choice.
        const fresh = pool.filter((v) => v.id !== prevId);
        const from = fresh.length ? fresh : pool;
        voicing = from[Math.floor(rand() * from.length)];
      }
      prevNotes = voicing.notes.map((n) => n.midi);
      prevId = voicing.id;
      const lowest = Math.min(...prevNotes);
      const rootAtBottom = mod12(lowest) === chord.rootPc && lowest < 48;
      out.push({
        bar: b,
        span: i,
        start: b * chart.beatsPerBar + s.start,
        beats: s.beats,
        symbol: s.symbol!,
        chord,
        voicing,
        bass: rootAtBottom ? null : 28 + mod12(chord.rootPc - 28),
      });
    }),
  );
  return out;
}

/** Lowest and highest notes a set of planned chords puts on the keyboard. */
export function planSpan(plans: PlannedChord[], withBass: boolean): [number, number] | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of plans) {
    for (const n of p.voicing.notes) {
      lo = Math.min(lo, n.midi);
      hi = Math.max(hi, n.midi);
    }
    if (withBass && p.bass !== null) lo = Math.min(lo, p.bass);
  }
  return lo === Infinity ? null : [lo, hi];
}

/**
 * The smallest stretch of keyboard, from one C to another, that holds every note
 * between `lo` and `hi` and is at least `minOctaves` wide. Showing only this
 * much makes each key far bigger than drawing the whole piano.
 */
export function keyboardRange(lo: number, hi: number, minOctaves = 3): { low: number; high: number } {
  let low = Math.floor(lo / 12) * 12;
  let high = Math.max(low + 12, Math.ceil(hi / 12) * 12);
  while (high - low < minOctaves * 12) {
    if (lo - low <= high - hi && low > 24) low -= 12;
    else high += 12;
  }
  return { low, high };
}
