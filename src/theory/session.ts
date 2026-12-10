import { pretty, tonicFor } from './keys';
import { SightPiece } from './sightread';

/**
 * Today's session: a short guided routine through warm-up, a scale, a study,
 * a tune and riffing on that tune, chosen for a level and rotated by the day so
 * each day brings different pieces and a different key. Pure: the app turns
 * each step into a chart and plays it the given number of times round.
 */
export interface SessionStep {
  /** e.g. "Warm up". */
  title: string;
  /** What to do, in a sentence. */
  what: string;
  /** A piece to load, or a scale to build. */
  pieceId?: string;
  scale?: { tonicPc: number; twoOctaves: boolean; eighths: boolean };
  /** Read the written line, or riff on the notes that fit. */
  play: 'tune' | 'free';
  /** The band's chords: as written (0) or jazz chords (1). */
  jazz: 0 | 1;
  /** Times round before moving on. */
  times: number;
}

/** Keys (as the player reads them) for the scale of the day, easiest first. B♭ readers: C, F, G…; C readers: the same fingerings, B♭, E♭, F… */
const SCALE_KEYS: Record<'bb' | 'c', number[]> = {
  bb: [0, 7, 5, 2, 10, 9, 3],
  c: [10, 5, 3, 0, 8, 7, 1],
};

export function dayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
}

const pick = <T,>(list: T[], day: number, salt = 0): T => list[(((day + salt) % list.length) + list.length) % list.length];

export function buildSession(pieces: SightPiece[], level: number, day: number, reads: 'bb' | 'c'): SessionStep[] {
  const at = (kinds: SightPiece['kind'][], lo: number, hi: number) => pieces.filter((p) => kinds.includes(p.kind) && p.level >= lo && p.level <= hi);
  const warm = at(['warmup'], 1, level).filter((p) => p.id.includes('long-tones'));
  const warmup = warm.length ? warm[warm.length - 1] : pieces[0];
  const studies = at(['study'], Math.max(1, level - 1), level);
  const tunes = at(['tune', 'blues'], Math.max(1, level - 1), level);
  const study = pick(studies.length ? studies : pieces, day, 1);
  const tune = pick(tunes.length ? tunes : pieces, day, 2);
  const keys = SCALE_KEYS[reads].slice(0, Math.min(SCALE_KEYS[reads].length, 2 + level));
  const tonicPc = pick(keys, day, 3);
  return [
    { title: 'Warm up', what: `${warmup.title}. Long, steady notes to get the air going.`, pieceId: warmup.id, play: 'tune', jazz: 0, times: 1 },
    { title: 'Scale of the day', what: `${pretty(tonicFor(tonicPc, 'major'))} major scale${level >= 4 ? ', two octaves' : ''}. Even notes, watch each fingering.`, scale: { tonicPc, twoOctaves: level >= 4, eighths: level >= 3 }, play: 'tune', jazz: 0, times: 2 },
    { title: 'Study', what: `${study.title}. ${study.focus}`, pieceId: study.id, play: 'tune', jazz: 0, times: 2 },
    { title: 'Read a tune', what: `${tune.title}. Read it as written.`, pieceId: tune.id, play: 'tune', jazz: 0, times: 2 },
    { title: 'Riff on it', what: `Same tune, jazzier chords: play your own lines with the notes that fit.`, pieceId: tune.id, play: 'free', jazz: 1, times: 2 },
  ];
}

/**
 * A quick warm-up: four warm-ups at or below the level (long tones first,
 * then the others in a different order each day), once through each.
 */
export function buildWarmup(pieces: SightPiece[], level: number, day: number): SessionStep[] {
  const warm = pieces.filter((p) => p.kind === 'warmup' && p.level <= level);
  const tones = warm.filter((p) => p.id.includes('long-tones'));
  const first = tones.length ? tones[tones.length - 1] : warm[0];
  const rest = warm.filter((p) => p !== first);
  const turned = rest.map((_, i) => rest[(i + day) % rest.length]).slice(0, 3);
  return [first, ...turned].filter(Boolean).map((p) => ({
    title: p.title,
    what: p.focus,
    pieceId: p.id,
    play: 'tune' as const,
    jazz: 0 as const,
    times: 1,
  }));
}

export type Routine = 'session' | 'warmup';
export const routineSteps = (routine: Routine, pieces: SightPiece[], level: number, day: number, reads: 'bb' | 'c') => (routine === 'warmup' ? buildWarmup(pieces, level, day) : buildSession(pieces, level, day, reads));
