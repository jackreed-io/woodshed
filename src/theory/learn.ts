/**
 * Learning a tune in pieces: play a short piece of it round and round until
 * it's learned, then the next, then string them together into longer and
 * longer phrases, then the whole tune, then improvise on it.
 */

export interface LearnStep {
  id: string;
  /** "A", "B", "A+B", "Whole tune", "Riff on it". */
  label: string;
  /** Bars to loop (inclusive, from 0), or null for the whole tune. */
  bars: [number, number] | null;
  kind: 'piece' | 'join' | 'whole' | 'riff';
}

export type LearnMark = 'learned' | 'comfortable';

const LETTERS = 'ABCDEFGH';

/** How many bars make one piece: two in an eight-bar tune, one in a short one, four (a phrase) in a 16- or 32-bar tune. */
export function pieceLength(bars: number): number {
  if (bars <= 6) return 1;
  if (bars <= 12) return 2;
  return 4;
}

/**
 * The steps for a tune of `bars` bars: each piece on its own, then the pieces
 * in pairs (A+B, C+D …), then in halves when there are enough of them, then the
 * whole tune, then improvising on it.
 */
export function learnSteps(bars: number): LearnStep[] {
  const len = pieceLength(bars);
  const count = Math.min(LETTERS.length, Math.ceil(bars / len));
  const piece = (i: number): [number, number] => [i * len, Math.min(bars - 1, (i + 1) * len - 1)];
  const steps: LearnStep[] = [];
  for (let i = 0; i < count; i++) steps.push({ id: LETTERS[i], label: LETTERS[i], bars: piece(i), kind: 'piece' });
  // pairs
  if (count > 2)
    for (let i = 0; i + 1 < count; i += 2) steps.push({ id: `${LETTERS[i]}${LETTERS[i + 1]}`, label: `${LETTERS[i]}+${LETTERS[i + 1]}`, bars: [piece(i)[0], piece(i + 1)[1]], kind: 'join' });
  // halves, when the pairs don't already make them
  if (count >= 6) {
    const h = Math.ceil(count / 2);
    steps.push({ id: `${LETTERS[0]}-${LETTERS[h - 1]}`, label: `${LETTERS[0]}–${LETTERS[h - 1]}`, bars: [0, piece(h - 1)[1]], kind: 'join' });
    steps.push({ id: `${LETTERS[h]}-${LETTERS[count - 1]}`, label: `${LETTERS[h]}–${LETTERS[count - 1]}`, bars: [piece(h)[0], bars - 1], kind: 'join' });
  }
  steps.push({ id: 'whole', label: 'Whole tune', bars: null, kind: 'whole' });
  steps.push({ id: 'riff', label: 'Riff on it', bars: null, kind: 'riff' });
  return steps;
}

/** The step to suggest next: the first one not yet comfortable (after `from`, if given). */
export function nextStep(steps: LearnStep[], marks: Record<string, LearnMark | undefined>, from?: string): LearnStep | undefined {
  const start = from ? steps.findIndex((s) => s.id === from) + 1 : 0;
  return steps.slice(start).find((s) => marks[s.id] !== 'comfortable') ?? steps.find((s) => marks[s.id] !== 'comfortable');
}

/** The step whose bars are the loop being played (null loop = the whole tune). */
export function stepOfLoop(steps: LearnStep[], loop: [number, number] | null, bars: number, riffing: boolean): LearnStep | undefined {
  if (riffing) return steps.find((s) => s.kind === 'riff');
  const whole = loop === null || (Math.min(...loop) <= 0 && Math.max(...loop) >= bars - 1);
  if (whole) return steps.find((s) => s.kind === 'whole');
  const lo = Math.min(...loop!);
  const hi = Math.max(...loop!);
  return steps.find((s) => s.bars && s.bars[0] === lo && s.bars[1] === hi);
}
