import { InstrumentId } from '../instruments/defs';
import { REACH } from '../instruments/ranges';
import { dayNumber } from './session';
import { dueItems, Item, Ref, refId } from './progress';

/**
 * What to play today, for any instrument: about ten minutes, in four or five steps.
 *
 * New players get the ten-day course, from three notes with everything named
 * to reading a page nobody has shown them. Everyone else gets a plan made from
 * their own record: a scale, something that is due back, and something to enjoy.
 * Pure: the app turns each step into music and plays it.
 */
export type PlanInst = InstrumentId;
/** Written = concert + this, for a horn reading its own part. */
const HORN: Partial<Record<PlanInst, number>> = { clarinet: 2, 'alto-sax': 9, 'tenor-sax': 2, trumpet: 2 };
export type Help = 'names' | 'colour' | 'plain';
export interface PlanStep {
  id: string;
  /** `alone` is the thing just learnt once more, with the band but without its tune. */
  kind: 'warm' | 'learn' | 'alone' | 'back' | 'tune' | 'jam';
  /** Shown on the card; a song's own title is used when this is missing. */
  title?: string;
  /** What to play; a jam step plays the notes that fit over a song. */
  ref: Ref;
  tempo: number | null;
  times: number;
  /** How much help the notes give (null = as the player has it set). */
  help: Help | null;
  /** How long to spend on it; `times` is worked out from this. */
  minutes?: number;
}
export interface Plan {
  /** "Day 3 of 10", or null for an everyday plan. */
  courseDay: number | null;
  title: string;
  steps: PlanStep[];
}

export const COURSE_DAYS = 10;

/** Jam songs, moved to a friendly key: concert B♭ for a clarinet, C for keys; guitar and bass play them where they are. */
const JAM_SHIFT: Record<string, Partial<Record<PlanInst, number>>> = {
  'one-chord-e': { fiddle: 5, clarinet: 6, trumpet: 6, 'tenor-sax': 6, 'alto-sax': -1, flute: -4, piano: -4 },
  'pop-axis': { fiddle: 2, clarinet: 3, trumpet: 3, 'tenor-sax': 3, 'alto-sax': -4, flute: 5, piano: 5 },
};
/** Half steps from the horn's own part to the page of a player reading in C. */
const readShift = (inst: PlanInst, readsInC: boolean) => (readsInC ? HORN[inst] ?? 0 : 0);
/** Where the course's scales start, as read: the same home note as its tunes. A clarinet's whole scale is the low one, so it doesn't meet the break in week one. */
const courseStart = (inst: PlanInst, readsInC: boolean, material: string) => (inst === 'clarinet' && material === 'major' ? 55 : REACH[inst].home) - readShift(inst, readsInC);

interface Day {
  title: string;
  warm: { piece: string } | { material: string; rhythm: 2 | 4 | 8 };
  learn: string;
  /** The last step: a tune to read, or a song to jam on. */
  last: { tune: string } | { jam: string };
  help: Help;
}

/** Help comes off as the days go by: names, then colours only, then plain notes. */
const DAYS: Day[] = [
  { title: 'Three notes', warm: { material: 'five', rhythm: 2 }, learn: 'sr-three-notes', last: { tune: 'sr-hot-cross-buns' }, help: 'names' },
  { title: 'A whole tune', warm: { piece: 'sr-three-notes' }, learn: 'sr-au-clair', last: { jam: 'one-chord-e' }, help: 'names' },
  { title: 'Five notes', warm: { material: 'five', rhythm: 4 }, learn: 'sr-five-notes', last: { tune: 'sr-mary-lamb' }, help: 'names' },
  { title: 'Lose the names', warm: { material: 'five', rhythm: 4 }, learn: 'sr-hot-cross-buns', last: { tune: 'sr-au-clair' }, help: 'colour' },
  { title: 'Chord notes', warm: { material: 'triad', rhythm: 4 }, learn: 'sr-jingle-bells', last: { jam: 'pop-axis' }, help: 'colour' },
  { title: 'Your first blues', warm: { material: 'triad', rhythm: 4 }, learn: 'sr-woodshed-blues', last: { jam: 'jazz-blues-f' }, help: 'colour' },
  { title: 'The whole scale', warm: { material: 'major', rhythm: 4 }, learn: 'sr-twinkle', last: { tune: 'sr-woodshed-blues' }, help: 'colour' },
  { title: 'Just notes', warm: { material: 'major', rhythm: 4 }, learn: 'sr-hot-cross-buns', last: { tune: 'sr-mary-lamb' }, help: 'plain' },
  { title: 'The Saints', warm: { material: 'major', rhythm: 8 }, learn: 'sr-saints', last: { jam: 'jazz-blues-f' }, help: 'plain' },
  { title: 'Read something new', warm: { material: 'major', rhythm: 8 }, learn: 'new-1-10', last: { tune: 'sr-saints' }, help: 'plain' },
];
export const courseTitle = (day: number) => DAYS[day - 1]?.title ?? '';

const drillRef = (material: string, tonicPc: number, rhythm: 2 | 4 | 8, span: '1' | '2' = '1', start?: number): Ref => ({ kind: 'drill', drill: { material, pattern: 'updown', tonicPc, plan: 'one', span, rhythm, rest: 'end', ...(start === undefined ? {} : { start }) } });
const songRef = (id: string, keyShift = 0): Ref => ({ kind: 'song', id, keyShift, loop: null });

export interface PlanInput {
  inst: PlanInst;
  readsInC: boolean;
  /** Everything played and rated so far. */
  items: Item[];
  /** Today, as a day key and as a date. */
  today: string;
  date: Date;
  /** 1–5, for the everyday plan. */
  level: number;
  /** Songs that can be jammed on, the player's own and starred ones first. */
  songs: string[];
  /** Tunes to read, easiest first. */
  tunes?: string[];
  /** How long a thing is, and how fast it goes: turns minutes into times round. */
  size?: (ref: Ref) => { beats: number; tempo: number } | null;
  /** Half steps that put a song in an easy key for this player. */
  easy?: (id: string) => number;
}

/** Times round that fill the minutes, without wearing the thing out. */
export function fillPlan(plan: Plan, p: Pick<PlanInput, 'size'>): Plan {
  return {
    ...plan,
    steps: plan.steps.map((s) => {
      const size = s.minutes ? p.size?.(s.ref) : null;
      if (!size || !size.beats) return s;
      const most = s.kind === 'warm' ? 8 : s.kind === 'jam' ? 12 : 6;
      return { ...s, times: Math.max(2, Math.min(most, Math.round((s.minutes! * (s.tempo ?? size.tempo)) / size.beats))) };
    }),
  };
}
export const planMinutes = (plan: Plan) => Math.round(plan.steps.reduce((n, s) => n + (s.minutes ?? 0), 0));

/** On a day that ends with a tune there is a jam too, and the other way about: something met before, so it feels easy. */
const JAM_FOR = (day: number) => (day < 5 ? 'one-chord-e' : day < 7 ? 'pop-axis' : 'jazz-blues-f');
const TUNE_FOR: Record<number, string> = { 2: 'sr-hot-cross-buns', 5: 'sr-mary-lamb', 6: 'sr-jingle-bells', 9: 'sr-twinkle' };

/** One day of the course (1–10). Things played before start at the tempo they had reached. */
export function coursePlan(day: number, p: PlanInput): Plan {
  const d = DAYS[Math.min(COURSE_DAYS, Math.max(1, day)) - 1];
  const scale = (material: string, rhythm: 2 | 4 | 8) => {
    const start = courseStart(p.inst, p.readsInC, material);
    return drillRef(material, start % 12, rhythm, '1', start);
  };
  const step = (kind: PlanStep['kind'], ref: Ref, times: number, minutes: number): PlanStep => ({ id: `${kind}-${refId(p.inst, ref)}`, kind, ref, tempo: p.items.find((x) => x.id === refId(p.inst, ref))?.next ?? (ref.kind === 'drill' ? 60 : null), times, minutes, help: d.help });
  const n = Math.min(COURSE_DAYS, Math.max(1, day));
  const jam = 'jam' in d.last ? d.last.jam : JAM_FOR(n);
  return fillPlan({
    courseDay: Math.min(COURSE_DAYS, Math.max(1, day)),
    title: d.title,
    steps: [
      step('warm', 'piece' in d.warm ? songRef(d.warm.piece) : scale(d.warm.material, d.warm.rhythm), 2, 1.5),
      step('learn', songRef(d.learn), 2, 2),
      step('alone', songRef(d.learn), 2, 1.5),
      step('tune', songRef('tune' in d.last ? d.last.tune : TUNE_FOR[n]), 2, 2),
      { ...step('jam', songRef(jam, JAM_SHIFT[jam]?.[p.inst] ?? 0), 3, 3), tempo: null },
    ],
  }, p);
}

/** Scale keys as read, in the order they are met: the easy ones for each instrument first. */
const KEYS: Record<PlanInst, number[]> = {
  clarinet: [0, 7, 5, 2, 10, 9, 3, 4, 8, 11, 1, 6],
  flute: [7, 0, 5, 2, 10, 9, 3, 4, 8, 11, 1, 6],
  'alto-sax': [7, 0, 5, 2, 10, 9, 3, 4, 8, 11, 1, 6],
  'tenor-sax': [7, 0, 5, 2, 10, 9, 3, 4, 8, 11, 1, 6],
  trumpet: [0, 7, 5, 2, 10, 9, 3, 4, 8, 11, 1, 6],
  fiddle: [2, 9, 7, 0, 5, 10, 4, 3, 11, 8, 1, 6],
  piano: [0, 7, 5, 2, 10, 9, 3, 4, 8, 11, 1, 6],
  guitar: [7, 0, 2, 9, 4, 5, 10, 11, 3, 6, 8, 1],
  bass: [7, 0, 2, 9, 4, 5, 10, 11, 3, 6, 8, 1],
};
const SCALES = ['major', 'majpent', 'minor', 'blues', 'dorian', 'mixolydian', 'arp-maj7', 'arp-7', 'arp-m7'];

/**
 * An everyday plan: a scale (one that is due, else the next one along), then
 * whatever is most overdue (or a fresh piece to read), a tune people know, then a song to jam on.
 */
export function everydayPlan(p: PlanInput): Plan {
  const n = dayNumber(p.date);
  const level = Math.min(5, Math.max(1, p.level));
  const due = dueItems(p.items, p.inst, p.today);
  const tempoOf = (ref: Ref) => p.items.find((x) => x.id === refId(p.inst, ref))?.next ?? null;

  const dueDrill = due.find((x) => x.ref.kind === 'drill');
  // two octaves of G don't fit on a sax: the keys that do come first
  const order = level >= 4 && /sax/.test(p.inst) ? [0, 5, 2, 10, 3, 4, 11, 7, 9, 8, 1, 6] : KEYS[p.inst];
  const keys = order.slice(0, 2 + level * 2).map((pc) => (p.readsInC ? (pc - (HORN[p.inst] ?? 0) + 12) % 12 : pc));
  const mats = SCALES.slice(0, level < 2 ? 1 : level * 2 - 1);
  // the next scale never rated yet, walking the keys first and the kinds of scale after
  const fresh = mats.flatMap((m) => keys.map((k) => drillRef(m, k, level >= 2 ? 8 : 4, level >= 4 ? '2' : '1'))).find((r) => tempoOf(r) === null);
  const warmRef = dueDrill?.ref ?? fresh ?? drillRef(mats[n % mats.length], keys[n % keys.length], 8, level >= 4 ? '2' : '1');

  const dueSong = due.find((x) => x.ref.kind === 'song');
  const learn: PlanStep = dueSong
    ? { id: `back-${dueSong.id}`, kind: 'back', title: dueSong.title, ref: dueSong.ref, tempo: dueSong.next, times: 2, minutes: 2.5, help: null }
    : { id: `learn-new-${level}-${n}`, kind: 'learn', ref: songRef(`new-${level}-${n % 10000}`), tempo: null, times: 2, minutes: 2.5, help: null };

  // a stretch of the list to suit the level, a different one each day, and not the one that is due
  const shelf = (p.tunes ?? []).filter((id) => id !== (dueSong?.ref.kind === 'song' ? dueSong.ref.id : ''));
  const reach = shelf.slice(0, Math.max(6, Math.round((shelf.length * (level + 1)) / 6)));
  const known = reach.length ? reach[n % reach.length] : null;

  const song = p.songs.length ? p.songs[n % p.songs.length] : 'jazz-blues-f';
  return fillPlan({
    courseDay: null,
    title: 'Today',
    steps: [
      { id: `warm-${refId(p.inst, warmRef)}`, kind: 'warm', ref: warmRef, tempo: tempoOf(warmRef) ?? 60 + level * 6, times: 2, minutes: 2, help: null },
      learn,
      ...(known ? [{ id: `tune-${known}`, kind: 'tune' as const, ref: songRef(known, p.easy?.(known) ?? 0), tempo: tempoOf(songRef(known)), times: 2, minutes: 2.5, help: null }] : []),
      { id: `jam-${song}`, kind: 'jam', ref: songRef(song), tempo: null, times: 2, minutes: 3, help: null },
    ],
  }, p);
}


/** Lesson pieces used to be moved into an instrument's key when played; now they are written in it. Anything saved before that is put right here. */
const OLD_SHIFT: Partial<Record<string, number>> = { 'alto-sax': 5, flute: 2, piano: 2, guitar: -3, bass: -3 };
export function currentRef(inst: string, ref: Ref): Ref {
  return ref.kind === 'song' && /^(sr|wu|new)-/.test(ref.id) && ref.keyShift && ref.keyShift === OLD_SHIFT[inst] ? { ...ref, keyShift: 0 } : ref;
}
