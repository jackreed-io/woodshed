import type { InstrumentId } from '../instruments/defs';
import type { Key } from './keys';
import { mod12, pcOf } from './keys';
import type { Chart } from './chart';
import type { InstrumentDef } from '../instruments/defs';
import { soundingReach } from '../instruments/ranges';
import { octaveShift } from './melody';

/** Sharps or flats in each major key, from C up in half steps. */
const SIGNS = [0, 5, 2, 3, 4, 1, 6, 1, 4, 3, 2, 5];
/** Open strings make their own easy keys. */
const OPEN: Record<number, number> = { 7: 0, 2: 0.2, 0: 0.4, 9: 0.4, 4: 0.6, 5: 1 };

/** How hard a key is to read on this instrument, by its tonic as the player reads it. */
export function keyCost(readTonic: number, mode: Key['mode'], inst: InstrumentId): number {
  const major = mod12(readTonic + (mode === 'minor' ? 3 : 0));
  // fiddle keys: the ones with the most open strings, however many sharps
  if (inst === 'fiddle') return { 2: 0, 7: 0, 9: 0.2, 0: 0.7, 4: 1, 5: 1 }[major] ?? 1 + SIGNS[major];
  return inst === 'guitar' || inst === 'bass' ? (OPEN[major] ?? 2 + SIGNS[major]) : SIGNS[major];
}

/**
 * Half steps to move a song so this player reads an easy key: the fewest sharps
 * and flats, then the shortest move. 0 when it is easy already (one sharp or flat at most).
 * `reads` is written pitch minus concert; `fits` rules a move out (its tune would leave the instrument).
 */
export function easyShift(key: Key, reads: number, inst: InstrumentId, fits: (shift: number) => boolean = () => true): number {
  const tonic = pcOf(key.tonic) + reads;
  if (keyCost(tonic, key.mode, inst) <= 1) return 0;
  let best = 0;
  let cost = Infinity;
  for (let s = -6; s <= 5; s++) {
    const c = keyCost(tonic + s, key.mode, inst) + Math.abs(s) * 0.01;
    if (c < cost && fits(s)) {
      cost = c;
      best = s;
    }
  }
  return best;
}

/** The same for a song: its tune has to fit the instrument there, moved by whole octaves. */
export function easyShiftOf(chart: Chart, def: InstrumentDef): number {
  const { hard, comfort } = soundingReach(def);
  return easyShift(chart.key, def.transpose, def.id, (s) => {
    if (!chart.melody.length) return true;
    const line = chart.melody.map((n) => ({ ...n, midi: n.midi + s }));
    const d = octaveShift(line, hard, comfort);
    return line.every((n) => n.midi + d >= hard[0] && n.midi + d <= hard[1]);
  });
}

/** Where a newer player starts a song nobody has set a tempo for: about 70%, never crawling, and slow songs as they are. */
export const gentleTempo = (tempo: number, level: number): number => (level > 2 || tempo <= 84 ? tempo : Math.max(72, Math.round((tempo * (level === 1 ? 0.7 : 0.8)) / 2) * 2));
