import { InstrumentDef, instrumentDef, INSTRUMENTS } from './defs';
import { soundingReach } from './ranges';

/**
 * The instruments a player can pick in the Jam Room. Lighter than an
 * InstrumentDef: just what is needed to show the chords and the notes that fit
 * in the pitch that player reads. Single-line instruments get a note ladder;
 * guitar and bass get a neck.
 */
export type PartId = 'clarinet' | 'clarinet-c' | 'flute' | 'violin' | 'alto-sax' | 'tenor-sax' | 'trumpet' | 'guitar' | 'bass' | 'keys';

export interface JamPart {
  id: PartId;
  name: string;
  icon: string;
  /** Written = concert + transpose. */
  transpose: number;
  /** "in B♭", "in E♭", or undefined for concert pitch. */
  reads?: string;
  /** Written MIDI range shown on the ladder (a comfortable middle range, not the extremes). */
  low: number;
  high: number;
  kind: 'line' | 'fret';
  /** Open strings, sounding MIDI, lowest first (fretted parts). */
  strings?: number[];
}

export const PARTS: JamPart[] = [
  { id: 'clarinet', name: 'Clarinet', icon: '🎷', transpose: 2, reads: 'in B♭', low: 55, high: 79, kind: 'line' },
  { id: 'clarinet-c', name: 'Clarinet (read in C)', icon: '🎷', transpose: 0, low: 53, high: 77, kind: 'line' },
  { id: 'flute', name: 'Flute', icon: '🪈', transpose: 0, low: 62, high: 86, kind: 'line' },
  { id: 'violin', name: 'Fiddle', icon: '🎻', transpose: 0, low: 55, high: 79, kind: 'line' },
  { id: 'alto-sax', name: 'Alto sax', icon: '🎷', transpose: 9, reads: 'in E♭', low: 60, high: 84, kind: 'line' },
  { id: 'tenor-sax', name: 'Tenor sax', icon: '🎷', transpose: 14, reads: 'in B♭', low: 60, high: 84, kind: 'line' },
  { id: 'trumpet', name: 'Trumpet', icon: '🎺', transpose: 2, reads: 'in B♭', low: 58, high: 79, kind: 'line' },
  { id: 'keys', name: 'Keys (right hand)', icon: '🎹', transpose: 0, low: 60, high: 84, kind: 'line' },
  { id: 'guitar', name: 'Guitar', icon: '🎸', transpose: 12, low: 40, high: 76, kind: 'fret', strings: INSTRUMENTS.guitar.strings },
  { id: 'bass', name: 'Bass', icon: '🎸', transpose: 12, low: 28, high: 55, kind: 'fret', strings: INSTRUMENTS.bass.strings },
];

export const partOf = (id: string): JamPart => PARTS.find((p) => p.id === id) ?? PARTS[0];

/** An InstrumentDef good enough for writtenContext() and jamChords(), for a part. */
export function partDef(p: JamPart): InstrumentDef {
  const base = p.kind === 'fret' ? (p.id === 'bass' ? INSTRUMENTS.bass : INSTRUMENTS.guitar) : INSTRUMENTS.piano;
  return { ...base, name: p.name, short: p.name, transpose: p.transpose, transposingLabel: p.reads, fingerShift: undefined };
}

/** Where a tune can go for a part, in sounding notes: the notes it has, and where it sits well (on a neck, open position, which is what the panel shows). */
export function partTuneReach(p: JamPart): { hard: [number, number]; comfort: [number, number] } {
  if (p.strings) {
    const [low, top] = [p.strings[0], p.strings[p.strings.length - 1]];
    return { hard: [low, top + 12], comfort: [low, top + 5] };
  }
  if (p.id === 'keys') return soundingReach(INSTRUMENTS.piano);
  if (p.id === 'violin') return soundingReach(INSTRUMENTS.fiddle);
  return p.id === 'clarinet-c' ? soundingReach(instrumentDef('clarinet', 'c')) : soundingReach(INSTRUMENTS[p.id as 'clarinet']);
}

/** How much each player is shown: just the root, the chord tones, or the whole scale that fits. `shapes` is guitar only. */
export type Help = 'roots' | 'fifths' | 'guide' | 'shapes' | 'chord' | 'scale';
export const HELPS: { id: Help; label: string; hint: string }[] = [
  { id: 'roots', label: 'Roots', hint: 'Just the root of each chord. Start here: one safe note per chord.' },
  { id: 'fifths', label: 'Roots and 5ths', hint: "The root and its 5th above and below: a bass player's home base." },
  { id: 'guide', label: '3rd, 5th, 7th', hint: 'The notes that say what the chord is. The bass has the root.' },
  { id: 'shapes', label: 'Chord shapes', hint: 'One shape to hold for each chord, close to the last one.' },
  { id: 'chord', label: 'Chord tones', hint: 'Root, 3rd, 5th and 7th. Every one of them sounds right.' },
  { id: 'scale', label: 'Scale', hint: 'Chord tones plus the scale notes between them, for running lines.' },
];

/** What a player can be shown, the tune included. */
export type Sees = Help | 'tune';
/**
 * The two most useful things to show on each instrument, the first being where
 * it starts. Horns leave the root to the bass; a guitar holds shapes.
 */
export function usualHelps(part: JamPart): [Help, Sees] {
  if (part.id === 'guitar') return ['shapes', 'chord'];
  if (part.id === 'bass') return ['fifths', 'roots'];
  if (part.id === 'keys') return ['chord', 'tune'];
  return ['guide', 'tune'];
}
/** With friends, before anyone has changed it: you, and the friend who most likely has a guitar. */
export function firstPlayers(mine: PartId): { part: PartId; help: Help; notes: 'staff'; show: 'fits' }[] {
  const friend: PartId = mine === 'guitar' ? 'bass' : 'guitar';
  return [mine, friend].map((part) => ({ part, help: usualHelps(partOf(part))[0] as Help, notes: 'staff', show: 'fits' }));
}
/** Everything a part can be shown: chord shapes only where there are six strings to hold them on. */
export const helpsFor = (part: JamPart) => HELPS.filter((h) => h.id !== 'shapes' || (part.strings?.length ?? 0) >= 6);
