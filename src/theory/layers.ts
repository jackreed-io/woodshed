import { degreeFromRoot, intervalToDegree, ParsedChord, slotForInterval } from './chords';
import { Key, keyScaleNotes, mod12, pcOf, pretty, spellPcInKey } from './keys';
import { chordScaleFor, ScaleChoice, scaleNotes } from './scales';

/** The "checkboxes": which sets of notes to show. */
export type LayerId =
  | 'chordTones'
  | 'guideTones'
  | 'chordScale'
  | 'keyScale'
  | 'majorPentatonic'
  | 'minorPentatonic'
  | 'blues'
  | 'chromatic';

export interface LayerDef {
  id: LayerId;
  label: string;
  /** Does this layer change when the chord changes? */
  followsChord: boolean;
  hint: string;
}

export const LAYERS: LayerDef[] = [
  { id: 'chordTones', label: 'Chord tones', followsChord: true, hint: 'The arpeggio of the current chord.' },
  { id: 'guideTones', label: 'Guide tones', followsChord: true, hint: 'Just the 3rd and 7th — the notes that define the chord.' },
  { id: 'chordScale', label: 'Chord scale', followsChord: true, hint: 'The scale/mode that fits the current chord.' },
  { id: 'keyScale', label: 'Key scale', followsChord: false, hint: 'All the notes in the key of the tune.' },
  { id: 'majorPentatonic', label: 'Major pentatonic', followsChord: false, hint: 'Five-note major scale on the key centre.' },
  { id: 'minorPentatonic', label: 'Minor pentatonic', followsChord: false, hint: 'Five-note minor scale on the key centre.' },
  { id: 'blues', label: 'Blues scale', followsChord: false, hint: 'Minor pentatonic plus the ♭5 "blue note".' },
  { id: 'chromatic', label: 'All 12 notes', followsChord: false, hint: 'Every note — with a full register selected this is a complete fingering chart.' },
];

export type Role = 'root' | 'third' | 'fifth' | 'seventh' | 'extension' | 'blue' | 'tonic' | 'scale';

export const ROLE_LABELS: Record<Role, string> = {
  root: 'Root',
  third: '3rd',
  fifth: '5th',
  seventh: '7th',
  extension: 'Extension',
  blue: 'Blue note',
  tonic: 'Key centre',
  scale: 'Scale tone',
};

export interface ToneInfo {
  pc: number;
  /** Spelled pitch-class name, e.g. "Bb". */
  name: string;
  role: Role;
  /** Degree relative to the current chord root ("b3", "5", "#11") if there is a chord. */
  chordDegree?: string;
  /** Degree relative to the key centre. */
  keyDegree: string;
  layers: LayerId[];
}

export interface ToneSet {
  tones: ToneInfo[];
  /** The chord scale that was chosen (when a chord is present). */
  chordScale?: ScaleChoice;
  /** Human-readable summary of what is being shown. */
  summary: string[];
}

export interface ToneSetOptions {
  chord: ParsedChord | null;
  key: Key;
  layers: LayerId[];
}

/**
 * Merge the selected layers into one set of pitch classes. When a pitch class
 * appears in several layers it takes the most specific role (chord tone beats
 * blue note beats plain scale tone).
 */
export function buildToneSet({ chord, key, layers }: ToneSetOptions): ToneSet {
  const on = new Set(layers);
  const byPc = new Map<number, ToneInfo>();
  const summary: string[] = [];
  const tonicPc = pcOf(key.tonic);

  const add = (name: string, role: Role, layer: LayerId, chordDegree?: string) => {
    const pc = pcOf(name);
    const existing = byPc.get(pc);
    if (existing) {
      if (!existing.layers.includes(layer)) existing.layers.push(layer);
      return;
    }
    byPc.set(pc, {
      pc,
      name,
      role,
      chordDegree: chordDegree ?? (chord ? degreeFromRoot(pc, chord.rootPc) : undefined),
      keyDegree: degreeFromRoot(pc, tonicPc),
      layers: [layer],
    });
  };

  const chordScale = chord ? chordScaleFor(chord, key) : undefined;

  if (chord && on.has('chordTones')) {
    chord.notes.forEach((n, i) => add(n, slotForInterval(chord.intervals[i]), 'chordTones', intervalToDegree(chord.intervals[i])));
    summary.push(`${pretty(chord.symbol)} chord tones`);
  }
  if (chord && on.has('guideTones')) {
    chord.notes.forEach((n, i) => {
      const slot = slotForInterval(chord.intervals[i]);
      const isSixth = parseInt(chord.intervals[i], 10) === 6;
      if (slot === 'third' || slot === 'seventh' || isSixth) {
        add(n, isSixth ? 'seventh' : slot, 'guideTones', intervalToDegree(chord.intervals[i]));
      }
    });
    if (!on.has('chordTones')) summary.push(`${pretty(chord.symbol)} guide tones`);
  }
  if (on.has('blues')) {
    const notes = scaleNotes(key.tonic, 'minor blues');
    const bluePc = mod12(tonicPc + 6);
    // Claim the blue note before generic scale layers so it keeps its colour.
    notes.filter((n) => pcOf(n) === bluePc).forEach((n) => add(n, 'blue', 'blues'));
  }
  if (chord && chordScale && on.has('chordScale')) {
    chordScale.notes.forEach((n) => add(n, 'scale', 'chordScale'));
    summary.push(chordScale.label);
  }
  if (on.has('blues')) {
    scaleNotes(key.tonic, 'minor blues').forEach((n) => add(n, 'scale', 'blues'));
    summary.push(`${pretty(key.tonic)} blues scale`);
  }
  if (on.has('minorPentatonic')) {
    scaleNotes(key.tonic, 'minor pentatonic').forEach((n) => add(n, 'scale', 'minorPentatonic'));
    summary.push(`${pretty(key.tonic)} minor pentatonic`);
  }
  if (on.has('majorPentatonic')) {
    scaleNotes(key.tonic, 'major pentatonic').forEach((n) => add(n, 'scale', 'majorPentatonic'));
    summary.push(`${pretty(key.tonic)} major pentatonic`);
  }
  if (on.has('keyScale')) {
    keyScaleNotes(key).forEach((n) => add(n, 'scale', 'keyScale'));
    summary.push(`${pretty(key.tonic)} ${key.mode} scale`);
  }

  if (on.has('chromatic')) {
    for (let pc = 0; pc < 12; pc++) add(spellPcInKey(pc, key), 'scale', 'chromatic');
    summary.push('all 12 notes');
  }

  // With no chord-following layer on, mark the key centre so the scale has a visible "home".
  const chordLayerOn = chord && (on.has('chordTones') || on.has('guideTones'));
  if (!chordLayerOn) {
    const t = byPc.get(tonicPc);
    if (t && t.role === 'scale') t.role = 'tonic';
  }

  const tones = [...byPc.values()].sort((a, b) => a.pc - b.pc);
  return { tones, chordScale, summary };
}

export interface PlacedNote {
  /** MIDI number in the instrument's written pitch. */
  midi: number;
  tone: ToneInfo;
}

/** Every instance of the tone set between two MIDI numbers (inclusive), ascending. */
export function placeInRange(tones: ToneInfo[], low: number, high: number): PlacedNote[] {
  const byPc = new Map(tones.map((t) => [t.pc, t]));
  const out: PlacedNote[] = [];
  for (let midi = low; midi <= high; midi++) {
    const tone = byPc.get(mod12(midi));
    if (tone) out.push({ midi, tone });
  }
  return out;
}

export { spellPcInKey };
