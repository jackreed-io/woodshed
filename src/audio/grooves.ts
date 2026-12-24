import { parseChord, ParsedChord } from '../theory/chords';
import { Chart, locate, StyleId } from '../theory/chart';
import { mod12 } from '../theory/keys';
import { compVoicing, eventsForStep, StepEvents } from './patterns';

/**
 * Grooves by genre. Each is written out like a drum chart: one character per
 * sixteenth (16 to a bar), or per triplet (12 to a bar) for anything that
 * rolls in threes. A digit is a hit, 1 soft to 9 hard; a dot is nothing.
 * A list of strings is a pattern several bars long.
 *
 * The five feels the app began with (swing, ballad, bossa, shuffle, straight)
 * are still played by patterns.ts, and are in the lists here by their names.
 * Pure: band.ts plays what `grooveStep` returns.
 */
export type GenreId = 'jazz' | 'blues' | 'rock' | 'funk' | 'soul' | 'neosoul' | 'pop' | 'country' | 'folk' | 'bluegrass' | 'latin' | 'reggae' | 'hiphop' | 'gospel';
type Line = string | string[];
export interface Beat {
  kick?: Line;
  snare?: Line;
  /** Hi-hat closed, open, and closed with the foot. */
  hat?: Line;
  open?: Line;
  foot?: Line;
  ride?: Line;
  /** Side stick. */
  stick?: Line;
  /** R root, 5 fifth above, v fifth below, 3 6 7 chord notes, 8 octave, a = a half step below the next chord. */
  bass: Line;
  /** The piano's (or guitar's) hits, and how long each rings, in beats. */
  chords: Line;
  ring?: number;
  /** Where the offbeat sixteenths fall, as a part of a beat: 0.25 is even, more is lazier. */
  late?: number;
  /** A fill into the top, and a crash on it. */
  fill?: boolean;
}
export interface Groove {
  id: string;
  genre: GenreId;
  label: string;
  hint: string;
  /** The nearest of the first five feels: what a tune in three-four, or anything else that only knows those, plays. */
  feel: StyleId;
  beat?: Beat;
}
export const GENRES: { id: GenreId; label: string }[] = [
  { id: 'jazz', label: 'Jazz' },
  { id: 'blues', label: 'Blues' },
  { id: 'rock', label: 'Rock' },
  { id: 'funk', label: 'Funk' },
  { id: 'soul', label: 'Soul' },
  { id: 'neosoul', label: 'Neo soul' },
  { id: 'pop', label: 'Pop + dance' },
  { id: 'country', label: 'Country' },
  { id: 'folk', label: 'Folk' },
  { id: 'bluegrass', label: 'Bluegrass' },
  { id: 'latin', label: 'Latin' },
  { id: 'reggae', label: 'Reggae' },
  { id: 'hiphop', label: 'Hip-hop' },
  { id: 'gospel', label: 'Gospel' },
];
/** The genres shown before "More genres". */
export const MAIN_GENRES = 4;

const g = (genre: GenreId, id: string, label: string, hint: string, feel: StyleId, beat?: Beat): Groove => ({ genre, id, label, hint, feel, beat });
export const GROOVES: Groove[] = [
  // ── Jazz
  g('jazz', 'swing', 'Swing', 'Walking bass and ride cymbal.', 'swing'),
  g('jazz', 'ballad', 'Ballad', 'Slow and spacious.', 'ballad'),
  g('jazz', 'two-feel', 'Two-feel', 'The bass plays in two: easy and strolling.', 'swing', { ride: '5..5.35..5.3', foot: '...4.....4..', kick: '1..1..1..1..', bass: 'R.....v.....', chords: ['4....4......', '...4....4...'], ring: 0.7 }),
  g('jazz', 'second-line', 'New Orleans', 'A street-parade snare.', 'shuffle', { kick: ['7.....7.....', '7.....7..7..'], snare: ['4.52.34.52.6', '4.52.34.6.67'], foot: '...4.....4..', bass: 'R..3..5..6..', chords: '..5..5..5..5', ring: 0.3 }),
  // ── Blues
  g('blues', 'shuffle', 'Shuffle', 'A bluesy bounce.', 'shuffle'),
  g('blues', 'slow-blues', 'Slow 12/8', 'Three to every beat. Slow it right down.', 'shuffle', { kick: ['8.....8.....', '8.....8.5...'], snare: '...7.....7..', hat: '533533533533', bass: 'R....R5....6', chords: '4..4..4..4..', ring: 0.5, fill: true }),
  g('blues', 'texas', 'Texas shuffle', 'Snare on every beat, hard on 2 and 4.', 'shuffle', { kick: '8..8..8..8..', snare: '3.27.33.27.3', hat: '5.35.35.35.3', bass: 'R.R3.35.56.6', chords: '..5..5..5..5', ring: 0.25, fill: true }),
  g('blues', 'blues-rock', 'Blues rock', 'Heavy, even eighths.', 'straight', { kick: ['8.....7.8.......', '8.....7.8.7.....'], snare: '....8.......8...', hat: '6.4.6.4.6.4.6.4.', bass: 'R.R.5.5.6.6.5.5.', chords: '6.......5.4.....', ring: 0.9, fill: true }),
  // ── Rock
  g('rock', 'straight', 'Easy rock', 'Even and plain.', 'straight'),
  g('rock', 'classic-rock', 'Classic rock', 'Kick on 1 and 3, a big backbeat.', 'straight', { kick: '8.......8.8.....', snare: '....8.......8...', hat: '6.4.6.4.6.4.6.4.', bass: 'R.R.R.R.R.R.R.5.', chords: '6.......6.4.....', ring: 1.4, fill: true }),
  g('rock', 'hard-rock', 'Hard rock', 'Open hi-hat and a driving bass.', 'straight', { kick: ['8.8.....8.8.....', '8.8....78.8.....'], snare: '....9.......9...', open: '6...6...6...6...', bass: 'R.R.R.R.R.R.R.R.', chords: '7...7.......6...', ring: 0.9, fill: true }),
  g('rock', 'half-time', 'Half-time', 'One heavy backbeat, on 3.', 'straight', { kick: ['8.........7.....', '8.....7...7.....'], snare: '........9.......', hat: '6.4.6.4.6.4.6.4.', bass: 'R.........R.5...', chords: '6...............', ring: 3.6, fill: true }),
  g('rock', 'punk', 'Fast rock', 'Snare on every offbeat. Turn the tempo up.', 'straight', { kick: '8...8...8...8...', snare: '..8...8...8...8.', hat: '5.5.5.5.5.5.5.5.', bass: 'R.R.R.R.R.R.R.R.', chords: '6.4.6.4.6.4.6.4.', ring: 0.4, fill: true }),
  // ── Funk
  g('funk', 'pocket', 'In the pocket', 'Sixteenths on the hat, everything on the one.', 'straight', { kick: '9.....6...7.....', snare: '....8..2.2..8..2', hat: '6353635363536353', bass: 'R..R..8...7.R...', chords: '..5...5.....5...', ring: 0.2 }),
  g('funk', 'syncopated', 'Broken beat', 'The kick and snare dodge the beat.', 'straight', { kick: ['9.8...8...7..7..', '9.8.......78....'], snare: ['....8..3.3..8..3', '....8..3.3....8.'], hat: '6.4.6.4.6.4.6.4.', bass: 'R.R...7.8..5..a.', chords: '....5..5......5.', ring: 0.2 }),
  g('funk', 'nola-funk', 'New Orleans funk', 'Loose and rolling, between even and swung.', 'straight', { kick: '8..6..7...6..7..', snare: '..3.7..3.36.7.3.', hat: '5...5...5...5...', bass: 'R..R..5..6..5.3.', chords: '5..5..5...5.....', ring: 0.25, late: 0.29 }),
  // ── Soul
  g('soul', 'motown', 'Motor City', 'Snare on all four, and a busy bass.', 'straight', { kick: '8.....7.8.......', snare: '7...7...7...7...', hat: '4.3.4.3.4.3.4.3.', bass: 'R..R3.5.6..53.a.', chords: '5...5...5...5...', ring: 0.3 }),
  g('soul', 'memphis', 'Memphis', 'Laid back: the backbeat lands late and fat.', 'straight', { kick: '8.....5.8.......', snare: '....8.......8...', hat: '5.3.5.3.5.3.5.3.', bass: 'R.....R.5...6.5.', chords: '..5.....5.5.....', ring: 0.5 }),
  g('soul', 'soul-ballad', 'Slow soul', 'Triplets under a side stick.', 'ballad', { kick: '7....47.....', stick: '...6.....6..', hat: '423423423423', bass: 'R....R5..3..', chords: '4..3..4..3..', ring: 0.9 }),
  // ── Neo soul
  g('neosoul', 'neo-soul', 'Neo soul', 'Lazy sixteenths, a dry snare, rich chords.', 'straight', { kick: ['8......6..7.....', '8..5......7..5..'], snare: '....7.......7...', hat: '5.3.5.345.3.5.3.', bass: 'R......R..5..7..', chords: '5.........4.....', ring: 1.8, late: 0.32 }),
  g('neosoul', 'neo-rim', 'Late night', 'Side stick and lots of room.', 'straight', { kick: '7.....5...6.....', stick: '....6.......6..3', hat: '4.324.324.324.32', bass: 'R.....8...7.5...', chords: '4......4........', ring: 1.6, late: 0.32 }),
  // ── Pop + dance
  g('pop', 'pop-beat', 'Pop', 'Clean and steady.', 'straight', { kick: '8.....7...7.....', snare: '....7.......7...', hat: '5.4.5.4.5.4.5.4.', bass: 'R.....R...R.....', chords: '5...4...5...4...', ring: 0.9, fill: true }),
  g('pop', 'disco', 'Disco', 'Four on the floor, open hat between.', 'straight', { kick: '8...8...8...8...', snare: '....7.......7...', hat: '4..34..34..34..3', open: '..5...5...5...5.', bass: 'R.8.R.8.R.8.R.8.', chords: '..5...5...5...5.', ring: 0.25 }),
  g('pop', 'pop-ballad', 'Power ballad', 'Big, slow and simple.', 'straight', { kick: '8.......8.6.....', snare: '....8.......8...', hat: '5...4...5...4...', bass: 'R.......R.....5.', chords: '5...4...4...4...', ring: 0.95, fill: true }),
  // ── Country
  g('country', 'train', 'Train beat', 'Brushes chugging down the line.', 'straight', { kick: '7...7...7...7...', snare: '3.363.363.363.36', bass: 'R.......v.......', chords: '....5.......5...', ring: 0.3 }),
  g('country', 'two-step', 'Two-step', 'Boom-chick, for dancing.', 'straight', { kick: '7.......7.......', stick: '....6.......6...', hat: '4.3.4.3.4.3.4.3.', bass: 'R.......v.......', chords: '....5.......5...', ring: 0.4 }),
  g('country', 'country-shuffle', 'Country shuffle', 'A dance-hall swing.', 'shuffle', { kick: '7.....7.....', stick: '...6.....6..', hat: '5.35.35.35.3', bass: 'R..R..5..5..', chords: '...5.....5..', ring: 0.4 }),
  // ── Folk
  g('folk', 'folk-strum', 'Strummer', 'Down, down-up, up-down-up.', 'straight', { kick: '5.......5.......', hat: '....3.......3...', bass: 'R.......v.......', chords: '6...5.4...4.5.4.', ring: 0.6 }),
  g('folk', 'fingerpick', 'Fingerpicked', 'Barely any drums.', 'straight', { hat: '..2...2...2...2.', bass: 'R...v...R...v...', chords: '3.3.3.3.3.3.3.3.', ring: 0.8 }),
  g('folk', 'stomp', 'Stomp and clap', 'A foot on the floor and a clap.', 'straight', { kick: '8...8...8...8...', snare: '....7.......7...', bass: 'R...R...R...5...', chords: '6.....5.6.....5.', ring: 0.7 }),
  // ── Bluegrass (no drum kit: the mandolin chop and the bass are the beat)
  g('bluegrass', 'boom-chick', 'Boom-chick', 'Bass on the beat, a chop off it. No drums, as it should be.', 'straight', { stick: '....5.......5...', bass: 'R.......v.......', chords: '....7.......7...', ring: 0.15 }),
  g('bluegrass', 'breakdown', 'Breakdown', 'The same, twice as fast.', 'straight', { stick: '..5...5...5...5.', bass: 'R...v...R...v...', chords: '..7...7...7...7.', ring: 0.12 }),
  // ── Latin
  g('latin', 'bossa', 'Bossa nova', 'Even and light.', 'bossa'),
  g('latin', 'samba', 'Samba', 'Bright, with a rolling kick.', 'bossa', { kick: '7..57..57..57..5', hat: '4354435443544354', stick: ['5...5.5...5.5...', '..5.5...5.5...5.'], bass: 'R..5v..5R..5v..5', chords: ['5...5.4...5.4...', '..5.4...5.4...5.'], ring: 0.3 }),
  g('latin', 'cha-cha', 'Cha-cha', 'Cowbell time. Count it out loud.', 'straight', { kick: '6...........5.5.', stick: '....5...........', ride: '6...5...6...5...', bass: 'R.....5.8.....5.', chords: '..5...5...5...5.', ring: 0.3 }),
  g('latin', 'son', 'Afro-Cuban', 'Son clave, with the bass landing early.', 'straight', { stick: ['7.....7.....7...', '....7...7.......'], kick: '......5.....5...', hat: '4.3.4.3.4.3.4.3.', bass: 'R.....5.....8...', chords: ['5.5..5.5..5.5..5', '..5.5..5.5..5.5.'], ring: 0.25 }),
  // ── Reggae
  g('reggae', 'one-drop', 'One drop', 'Nothing on 1. Everything on 3.', 'straight', { kick: '........8.......', stick: '........7.......', hat: '5.3.5.3.5.3.5.3.', bass: 'R.....3.5.....3.', chords: '....6.......6...', ring: 0.2, late: 0.29 }),
  g('reggae', 'steppers', 'Steppers', 'Kick on every beat.', 'straight', { kick: '8...8...8...8...', stick: '........7.......', hat: '5.3.5.3.5.3.5.3.', bass: 'R..R..5...3.R...', chords: '....6.......6...', ring: 0.2 }),
  // ── Hip-hop
  g('hiphop', 'boom-bap', 'Boom bap', 'Swung sixteenths and a hard snare.', 'straight', { kick: ['9......6..7.....', '9..6......7.....'], snare: '....9.......9...', hat: '6.4.6.4.6.4.6.4.', bass: 'R......R..R.....', chords: '5.........4.....', ring: 1.2, late: 0.31 }),
  g('hiphop', 'lofi', 'Lo-fi', 'Soft, sleepy, slightly late.', 'straight', { kick: '6.....5...5.....', snare: '....5.......5...', hat: '3.2.3.2.3.2.3.22', bass: 'R.........5.....', chords: '4.....3.........', ring: 1.7, late: 0.33 }),
  // ── Gospel
  g('gospel', 'gospel-68', 'Slow 6/8', 'Rolling threes, building up.', 'shuffle', { kick: '8....57..5..', snare: '...7.....7..', hat: '534534534534', bass: 'R....35..6.a', chords: '5.45.45.45.4', ring: 0.4, fill: true }),
  g('gospel', 'gospel-shout', 'Shout', 'Fast and joyful, claps between the beats.', 'straight', { kick: '8...8...8...8...', snare: '..7...7...7...7.', hat: '5.5.5.5.5.5.5.5.', bass: 'R...3...5...6...', chords: '6.5...5.6.5...5.', ring: 0.3 }),
];
export const grooveById = (id: string | null | undefined): Groove | undefined => GROOVES.find((x) => x.id === id);
export const grooveSize = (b: Beat) => first(b.bass).length;
const first = (l: Line) => (typeof l === 'string' ? l : l[0]);
export const barOf = (l: Line | undefined, bar: number) => (l === undefined ? '' : typeof l === 'string' ? l : l[bar % l.length]);

const cache = new Map<string, ParsedChord | null>();
const chordOf = (symbol: string | null) => {
  if (!symbol) return null;
  if (!cache.has(symbol)) cache.set(symbol, parseChord(symbol));
  return cache.get(symbol) ?? null;
};
const up = (pc: number, floor: number) => floor + mod12(pc - floor);
const LOW = 28; // the bass's open E
const rootOf = (c: ParsedChord) => up(c.bass ? mod12(parseChord(c.bass)?.rootPc ?? c.rootPc) : c.rootPc, 31);
const tone = (c: ParsedChord, num: number) => {
  const i = c.intervals.findIndex((x) => parseInt(x, 10) === num);
  return i < 0 ? null : c.pcs[i];
};
function bassNote(code: string, c: ParsedChord, next: ParsedChord): number {
  const root = rootOf(c);
  const above = (pc: number | null, orElse: number) => (pc === null ? orElse : up(pc, root));
  const fifth = above(tone(c, 5), root);
  if (code === '5') return fifth;
  if (code === 'v') return fifth - 12 >= LOW ? fifth - 12 : fifth;
  if (code === '3') return above(tone(c, 3) ?? tone(c, 4), root);
  if (code === '6') return above(tone(c, 6), root + 9);
  if (code === '7') return above(tone(c, 7), above(tone(c, 6), fifth));
  if (code === '8') return root + 12;
  if (code === 'a') return Math.max(LOW, rootOf(next) - 1);
  return root;
}

/** What the band plays in one eighth-note step, and, where the groove has finer notes, `more` a little after it. */
export interface GrooveStep {
  now: StepEvents;
  /** `at` is how long after the step, in beats. */
  more?: { at: number; ev: StepEvents };
}
/** How far the second eighth of each beat leans over: a triplet for grooves written in threes. */
export const grooveSwing = (groove: Groove): number | undefined => (groove.beat ? (grooveSize(groove.beat) === 12 ? 0.5 : 0) : undefined);

export function grooveStep(chart: Chart, groove: Groove | undefined, style: StyleId, step: number): GrooveStep {
  const beat = groove?.beat;
  if (!beat || chart.beatsPerBar !== 4) return { now: eventsForStep(chart, groove?.feel ?? style, step) };
  const threes = grooveSize(beat) === 12;
  const per = threes ? 3 : 4;
  const total = chart.bars.length * 8;
  const s = ((step % total) + total) % total;
  const bar = Math.floor(s / 8);
  const inBar = s % 8;
  const b = Math.floor(inBar / 2);
  const odd = inBar % 2 === 1;
  const lastBar = chart.bars.length > 1 && bar === chart.bars.length - 1;

  const at = (slot: number): StepEvents => {
    const ev: StepEvents = {};
    const hit = (l: Line | undefined, scale = 1) => {
      const n = Number(barOf(l, bar)[slot]);
      return n > 0 ? (n / 10) * scale : undefined;
    };
    const put = <K extends 'kick' | 'snare' | 'hat' | 'hatOpen' | 'hatFoot' | 'ride' | 'stick'>(k: K, v: number | undefined) => v && (ev[k] = v);
    const filling = beat.fill && lastBar && slot >= per * 3;
    put('kick', hit(beat.kick, 0.9));
    put('snare', filling ? 0.4 + 0.12 * (slot - per * 3) : hit(beat.snare, 0.85));
    put('hat', filling ? undefined : hit(beat.hat, 0.7));
    put('hatOpen', filling ? undefined : hit(beat.open, 0.7));
    put('hatFoot', hit(beat.foot));
    put('ride', hit(beat.ride));
    put('stick', hit(beat.stick));
    if (beat.fill && s === 0 && slot === 0) ev.crash = 0.42;

    const here = locate(chart, bar * 4 + Math.floor(slot / per) + (slot % per) / per + 1e-6);
    const c = chordOf(here.span.symbol);
    if (!c) return ev;
    const spanAt = Math.round(here.span.start * per);
    const starts = slot === spanAt;
    const spanEnd = Math.round((here.span.start + here.span.beats) * per);
    const line = barOf(beat.bass, bar);
    const code = line[slot];
    if ((code && code !== '.') || starts) {
      let n = 1;
      while (slot + n < spanEnd && slot + n < line.length && line[slot + n] === '.') n++;
      const next = chordOf(locate(chart, bar * 4 + here.span.start + here.span.beats).span.symbol) ?? c;
      // a chord that arrives in the middle of a bar arrives on its root; an approach note is only for the end of a chord
      const say = starts ? 'R' : code === 'a' && slot + n < spanEnd ? '5' : code;
      ev.bass = { midi: bassNote(say, c, next), beats: Math.max(0.2, Math.min(3.6, (n / per) * 0.92)), velocity: slot === 0 ? 0.86 : slot % per === 0 ? 0.76 : 0.66 };
    }
    const touch = hit(beat.chords);
    const row = barOf(beat.chords, bar);
    // a chord that arrives where the piano rests is still heard, unless it is about to be
    const soon = [...row.slice(slot, slot + per)].some((x) => x !== '.');
    if (touch || (starts && slot > 0 && !soon)) ev.chord = { midis: compVoicing(c), beats: Math.max(0.12, Math.min(beat.ring ?? 0.8, (spanEnd - slot) / per)), velocity: (touch ?? 0.45) * 0.85 };
    return ev;
  };

  if (threes) {
    // on the beat, then the middle of the three; the step after is the last of them, leant over by the swing
    if (odd) return { now: at(b * 3 + 2) };
    return { now: at(b * 3), more: { at: 1 / 3, ev: at(b * 3 + 1) } };
  }
  const slot = b * 4 + (odd ? 2 : 0);
  return { now: at(slot), more: { at: beat.late ?? 0.25, ev: at(slot + 1) } };
}
