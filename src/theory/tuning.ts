/**
 * Notes to tune to: the open strings, or any note at all. Pure: which note, and
 * which recording at what speed gives exactly that note (A = 440).
 */
export type TuneKind = 'guitar' | 'bass' | 'ukulele' | 'violin' | 'any';
export type TuneSet = 'guitar' | 'bass' | 'ukulele' | 'violin-open' | 'clarinet';

/** Open strings as they sound (MIDI), in the order they lie on the instrument, looking at its front. */
export const OPEN_STRINGS: Record<Exclude<TuneKind, 'any'>, number[]> = {
  guitar: [40, 45, 50, 55, 59, 64],
  bass: [28, 33, 38, 43],
  ukulele: [67, 60, 64, 69],
  violin: [55, 62, 69, 76],
};

/** Who plays the note. Any note at all is a clarinet: it holds. */
export const TUNE_SET: Record<TuneKind, TuneSet> = { guitar: 'guitar', bass: 'bass', ukulele: 'ukulele', violin: 'violin-open', any: 'clarinet' };
/**
 * Each recording's note, and how many cents sharp it was measured to be (played back that much slower, it is in tune).
 * A held note also has the seconds after which its sound comes round to exactly the same place, so it can go on for ever.
 */
export const RECORDED: Record<TuneSet, Record<string, [midi: number, cents: number, round?: number]>> = {
  guitar: { E2: [40, 5.2], Ab2: [44, 1.7], C3: [48, 1.7], E3: [52, 1.9], Ab3: [56, 1.8], C4: [60, -1.1], E4: [64, 2.5] },
  bass: { E1: [28, 0], G1: [31, 0.1], Bb1: [34, 0.4], Db2: [37, -0.1], E2: [40, -0.2], G2: [43, -0.1] },
  ukulele: { C4: [60, -2.7], E4: [64, 0.3], G4: [67, 0.1], A4: [69, -1.8] },
  'violin-open': { G3: [55, 0, 3.59188], D4: [62, 0, 3.59592], A4: [69, 0, 1.79773], E5: [76, 0, 1.799] },
  clarinet: { D3: [50, 0.5, 3.39787], F3: [53, 0.6, 2.60925], Ab3: [56, 1.6, 3.35293], B3: [59, 2.5, 3.31415], D4: [62, -0.1, 4.05732], F4: [65, 2.3, 4.15873], Ab4: [68, -0.1, 4.20374], B4: [71, 2.2, 2.41068], D5: [74, 1.4, 1.52862], F5: [77, 0, 1.59254], Ab5: [80, 0.2, 2.57415], C6: [84, -2, 3.75544] },
};

/** The nearest recording to a note, and the speed that puts it exactly there. Bowed and blown notes hold (`round`); plucked ones ring out and are plucked again. */
export function tuningVoice(set: TuneSet, midi: number): { sample: string; rate: number; round?: number } {
  const [sample, [at, cents, round]] = Object.entries(RECORDED[set]).reduce((a, b) => (Math.abs(b[1][0] - midi) < Math.abs(a[1][0] - midi) ? b : a));
  return { sample, rate: 2 ** ((midi - at - cents / 100) / 12), round };
}

const NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
export const tuneName = (midi: number) => NAMES[((midi % 12) + 12) % 12];

/** Where a player starts: their own strings, or any note. */
export const tuneKindFor = (inst: string): TuneKind => (inst === 'fiddle' ? 'violin' : inst === 'guitar' || inst === 'bass' ? inst : 'any');
