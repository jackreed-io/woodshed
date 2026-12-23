import { mod12 } from './keys';

/**
 * Piano fingering for a single-hand line, found by dynamic programming over
 * finger choices (1 = thumb … 5 = little finger). The costs encode the rules a
 * teacher would give: keep the hand in position, pass the thumb under after
 * 3 or 4, keep the thumb off black keys, start and finish on the outside fingers.
 * It reproduces the standard scale and arpeggio fingerings and gives sensible
 * fingering for any melody or drill pattern.
 */

export type Hand = 'R' | 'L';

const BLACK = new Set([1, 3, 6, 8, 10]);
const isBlack = (m: number) => BLACK.has(mod12(m));

/** Comfortable span in semitones between two fingers (lower finger number first). */
const SPAN: Record<string, number> = {
  '1-2': 5, '1-3': 7, '1-4': 8, '1-5': 10,
  '2-3': 3, '2-4': 5, '2-5': 7,
  '3-4': 3, '3-5': 5,
  '4-5': 3,
};

/** Cost of moving finger f1 → f2 over an interval of d semitones, as for the RIGHT hand. */
function pairCost(f1: number, f2: number, d: number): number {
  if (d === 0) return f1 === f2 ? 0 : 1;
  if (f1 === f2) return 40;
  const up = d > 0;
  const a = Math.abs(d);
  if ((up && f2 > f1) || (!up && f2 < f1)) {
    const comfort = SPAN[`${Math.min(f1, f2)}-${Math.max(f1, f2)}`];
    // Among comfortable choices, prefer the natural one: neighbouring fingers for steps, a finger skipped for 3rds…
    const ideal = a <= 2 ? 1 : a <= 4 ? 2 : a <= 6 ? 3 : 4;
    const natural = 0.2 * Math.abs(Math.abs(f2 - f1) - ideal);
    return natural + (a <= comfort ? 0 : (a - comfort) * 2 + (a > comfort + 3 ? 20 : 0));
  }
  // Thumb under (going up) or finger over the thumb (coming down).
  const other = up ? f1 : f2;
  if (((up && f2 === 1) || (!up && f1 === 1)) && other >= 2 && other <= 4 && a <= 5) return 2 + (other === 4 ? 0.3 : 0) + (other === 2 ? 0.6 : 0);
  return 40;
}

/**
 * A tune that sits under one hand (nothing wider than a 5th) keeps the hand
 * still: one finger per note, as every first piano book has it. Null when two
 * of its notes would need the same finger.
 */
function fivePosition(midis: number[], hand: Hand): number[] | null {
  const lo = Math.min(...midis);
  if (Math.max(...midis) - lo > 7) return null;
  // white-key steps up from the lowest note: C D E F G → 1 2 3 4 5
  const by = [0, 1, 1, 2, 2, 3, 3, 4];
  const owner = new Map<number, number>();
  const out: number[] = [];
  for (const m of midis) {
    const step = by[m - lo];
    if ((owner.get(step) ?? m) !== m) return null;
    owner.set(step, m);
    out.push(hand === 'R' ? step + 1 : 5 - step);
  }
  return isBlack(lo) ? null : out;
}

export function pianoFingering(midis: number[], hand: Hand): number[] {
  const n = midis.length;
  if (n === 0) return [];
  const still = fivePosition(midis, hand);
  if (still) return still;
  const hi = Math.max(...midis);
  const lo = Math.min(...midis);

  const noteCost = (i: number, f: number) => {
    const m = midis[i];
    let c = 0;
    if (isBlack(m) && f === 1) c += 5;
    if (isBlack(m) && f === 5) c += 1;
    // The outside fingers belong on the extremes of the line.
    const top = m === hi && (i === 0 || i === n - 1 || midis[i - 1] < m);
    const bottom = m === lo && (i === 0 || i === n - 1 || midis[i - 1] > m);
    const topFinger = hand === 'R' ? 5 : 1;
    const bottomFinger = hand === 'R' ? 1 : 5;
    // (Not on black keys: a scale starting on B♭ starts with a finger, not the thumb.)
    if (hi !== lo && !isBlack(m) && top && f !== topFinger) c += 1.5;
    if (hi !== lo && !isBlack(m) && bottom && f !== bottomFinger) c += 1.5;
    return c;
  };

  // cost[i][f], back[i][f]
  const cost: number[][] = [];
  const back: number[][] = [];
  cost.push([0, 1, 2, 3, 4, 5].map((f) => (f === 0 ? Infinity : noteCost(0, f))));
  back.push([0, 0, 0, 0, 0, 0]);
  for (let i = 1; i < n; i++) {
    const d = hand === 'R' ? midis[i] - midis[i - 1] : midis[i - 1] - midis[i];
    const row = [Infinity];
    const brow = [0];
    for (let f = 1; f <= 5; f++) {
      let best = Infinity;
      let arg = 1;
      for (let g = 1; g <= 5; g++) {
        const c = cost[i - 1][g] + pairCost(g, f, d);
        if (c < best) {
          best = c;
          arg = g;
        }
      }
      row.push(best + noteCost(i, f));
      brow.push(arg);
    }
    cost.push(row);
    back.push(brow);
  }
  let f = 1;
  for (let g = 2; g <= 5; g++) if (cost[n - 1][g] < cost[n - 1][f]) f = g;
  const out = new Array<number>(n);
  for (let i = n - 1; i >= 0; i--) {
    out[i] = f;
    f = back[i][f];
  }
  return out;
}
