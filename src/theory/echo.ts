import { Chart } from './chart';
import { mod12, pcOf } from './keys';

/**
 * Echo: call and response. Bars go in fours: the band plays a short phrase in
 * the first two (the call), you play it back in the next two (the answer).
 * Each phrase comes three times: first with its notes showing, then faint,
 * then hidden, so the third time you play it from memory, the way language
 * apps drill a phrase. Phrases use the pentatonic scale of the key, which fits
 * every chord of most songs, so the answer works over whatever chords come.
 */
export interface EchoNote {
  /** Beats from the top of the chart. */
  start: number;
  beats: number;
  /** Concert MIDI. */
  midi: number;
  role: 'call' | 'answer';
  /** 0 = notes showing, 1 = faint, 2 = from memory. */
  stage: 0 | 1 | 2;
  phrase: number;
}

export type EchoLevel = 1 | 2 | 3;
export const ECHO_LEVELS: { level: EchoLevel; label: string; hint: string }[] = [
  { level: 1, label: 'Easy', hint: 'Three or four quarter notes, mostly steps.' },
  { level: 2, label: 'Medium', hint: 'Four to six notes, some eighths, small leaps.' },
  { level: 3, label: 'Hard', hint: 'Longer phrases with off-beat notes.' },
];

/** Where the notes fall in the two bars of a call (beats from the start of the call), by level. 4/4; 3/4 uses the first ones that fit. */
const RHYTHMS: Record<EchoLevel, number[][]> = {
  1: [
    [0, 1, 2],
    [0, 1, 2, 3],
    [0, 2, 4],
    [0, 1, 2, 4],
    [1, 2, 3, 4],
  ],
  2: [
    [0, 1, 1.5, 2, 4],
    [0, 0.5, 1, 2, 3, 4],
    [0, 1, 2, 2.5, 3, 4],
    [0, 1.5, 2, 3, 4],
    [0.5, 1, 2, 3, 3.5, 4],
  ],
  3: [
    [0, 0.5, 1.5, 2, 3, 3.5, 4.5],
    [0.5, 1, 1.5, 2.5, 3, 4, 5],
    [0, 1.5, 2.5, 3, 3.5, 4, 5.5],
    [0, 0.5, 1, 1.5, 2.5, 4, 4.5, 5],
  ],
};

/** A small seeded random generator, so the same song and level always give the same phrases. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The pentatonic notes of a key between low and high (concert MIDI). */
export function pentatonic(tonic: string, mode: 'major' | 'minor', low: number, high: number): number[] {
  const shape = mode === 'minor' ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
  const t = pcOf(tonic);
  const out: number[] = [];
  for (let m = low; m <= high; m++) if (shape.includes(mod12(m - t))) out.push(m);
  return out;
}

export function echoLine(chart: Chart, level: EchoLevel, low: number, high: number): EchoNote[] {
  const bpb = chart.beatsPerBar;
  const groups = Math.floor(chart.bars.length / 4);
  const out: EchoNote[] = [];
  let phraseNotes: { at: number; beats: number; midi: number }[] = [];
  for (let g = 0; g < groups; g++) {
    const phrase = Math.floor(g / 3);
    const stage = (g % 3) as 0 | 1 | 2;
    const bar = chart.bars[g * 4];
    if (stage === 0) {
      const r = rng(phrase * 7919 + level * 104729 + chart.bars.length);
      const ladder = pentatonic(bar.key.tonic, bar.key.mode, low, high);
      const options = RHYTHMS[level].map((xs) => xs.filter((x) => x < bpb * 2 - 0.25)).filter((xs) => xs.length >= 3);
      const times = options[Math.floor(r() * options.length)];
      // start near the middle of the range on the tonic or nearest pentatonic note to it
      const mid = (low + high) / 2;
      const tonicPc = pcOf(bar.key.tonic);
      let i = ladder.reduce((best, m, k) => (mod12(m - tonicPc) === 0 && Math.abs(m - mid) < Math.abs(ladder[best] - mid) ? k : best), Math.floor(ladder.length / 2));
      const maxStep = level === 1 ? 1 : 2;
      phraseNotes = times.map((at, k) => {
        if (k > 0) {
          let step = Math.floor(r() * (2 * maxStep + 1)) - maxStep;
          if (step === 0) step = r() < 0.5 ? 1 : -1;
          i = Math.max(0, Math.min(ladder.length - 1, i + step));
        }
        const next = k + 1 < times.length ? times[k + 1] : Math.min(bpb * 2, at + 2);
        return { at, beats: Math.max(0.5, next - at), midi: ladder[i] };
      });
      // end the phrase on the tonic or the nearest note to it, so it sounds finished
      const last = phraseNotes[phraseNotes.length - 1];
      const home = ladder.filter((m) => mod12(m - tonicPc) === 0).sort((a, b) => Math.abs(a - last.midi) - Math.abs(b - last.midi))[0];
      if (home !== undefined && Math.abs(home - last.midi) <= 5) last.midi = home;
    }
    const callStart = g * 4 * bpb;
    for (const n of phraseNotes) {
      out.push({ start: callStart + n.at, beats: n.beats, midi: n.midi, role: 'call', stage, phrase });
      out.push({ start: callStart + 2 * bpb + n.at, beats: n.beats, midi: n.midi, role: 'answer', stage, phrase });
    }
  }
  return out;
}
