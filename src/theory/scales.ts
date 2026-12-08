import { Scale } from 'tonal';
import { ParsedChord } from './chords';
import { Key, keyScaleNotes, mod12, pcOf, pretty, tidy, tidyDoubles } from './keys';

export interface ScaleChoice {
  /** tonal scale-type name, e.g. "dorian". */
  type: string;
  tonic: string;
  /** Display label, e.g. "D Dorian". */
  label: string;
  notes: string[];
  /** One-line reason shown to the learner. */
  why: string;
}

const MODES = ['major', 'dorian', 'phrygian', 'lydian', 'mixolydian', 'aeolian', 'locrian'];

const TYPE_LABELS: Record<string, string> = {
  major: 'Ionian (major)',
  aeolian: 'Aeolian (natural minor)',
  dorian: 'Dorian',
  phrygian: 'Phrygian',
  lydian: 'Lydian',
  mixolydian: 'Mixolydian',
  locrian: 'Locrian',
  altered: 'Altered',
  'lydian dominant': 'Lydian dominant',
  'phrygian dominant': 'Phrygian dominant',
  'melodic minor': 'Melodic minor',
  'whole tone': 'Whole tone',
  diminished: 'Diminished (whole–half)',
  'half-whole diminished': 'Diminished (half–whole)',
  'lydian augmented': 'Lydian augmented',
  'minor pentatonic': 'Minor pentatonic',
};

export function scaleTypeLabel(type: string): string {
  return TYPE_LABELS[type] ?? type.replace(/^\w/, (c) => c.toUpperCase());
}

function relativeMajorPc(key: Key): number {
  return key.mode === 'major' ? pcOf(key.tonic) : mod12(pcOf(key.tonic) + 3);
}

/** If every chord tone is in the key, the mode of the key starting on the chord root. */
export function diatonicMode(chord: ParsedChord, key: Key): string | null {
  const keyPcs = keyScaleNotes(key).map(pcOf);
  if (!chord.pcs.every((pc) => keyPcs.includes(pc))) return null;
  const majorPc = relativeMajorPc(key);
  const idx = [0, 2, 4, 5, 7, 9, 11].indexOf(mod12(chord.rootPc - majorPc));
  return idx < 0 ? null : MODES[idx];
}

/**
 * Pick the most conventional scale to improvise with over `chord` in `key`.
 * Diatonic chords get the mode of the key; everything else is chosen by chord quality.
 */
export function chordScaleFor(chord: ParsedChord, key: Key): ScaleChoice {
  const iv = new Set(chord.intervals);
  const has = (...names: string[]) => names.some((n) => iv.has(n));
  const maj3 = has('3M');
  const min3 = has('3m');
  const b7 = has('7m');
  const maj7 = has('7M');
  const dim7 = has('7d');
  const b5 = has('5d');
  const sharp5 = has('5A');
  const b9 = has('9m', '2m');
  const sharp9 = has('9A', '2A');
  const sharp11 = has('11A', '4A');
  const b13 = has('13m', '6m');
  const six = has('6M', '13M');
  const fromKey = diatonicMode(chord, key);
  const semisFromKeyTonic = mod12(chord.rootPc - pcOf(key.tonic));
  const semisFromRelMajor = mod12(chord.rootPc - relativeMajorPc(key));

  let type: string;
  let why: string;

  if (min3 && b5 && dim7) {
    type = 'diminished';
    why = 'Diminished 7th chord → whole–half diminished scale.';
  } else if (min3 && b5 && b7) {
    type = 'locrian';
    why = 'Half-diminished (m7♭5) chord → Locrian.';
  } else if (min3 && b5) {
    type = fromKey ?? 'diminished';
    why = fromKey ? 'Diatonic diminished triad → mode of the key.' : 'Diminished triad → diminished scale.';
  } else if (maj3 && b7) {
    const altered = /alt/.test(chord.suffix) || ((b9 || sharp9) && (sharp5 || b5 || b13));
    if (altered) {
      type = 'altered';
      why = 'Dominant with altered 9th and 5th → altered scale.';
    } else if (sharp5) {
      type = 'whole tone';
      why = 'Dominant with ♯5 → whole-tone scale.';
    } else if (sharp9) {
      type = 'half-whole diminished';
      why = 'Dominant ♯9 → half–whole diminished (keeps the natural 5th and 13th).';
    } else if (b9 || b13) {
      type = 'phrygian dominant';
      why = 'Dominant with ♭9/♭13 → Phrygian dominant (the V chord of a minor key).';
    } else if (sharp11) {
      type = 'lydian dominant';
      why = 'Dominant ♯11 → Lydian dominant.';
    } else if (fromKey) {
      type = fromKey;
      why = `Diatonic to ${pretty(key.tonic)} ${key.mode} → mode of the key.`;
    } else if (key.mode === 'minor' && semisFromKeyTonic === 7) {
      type = 'phrygian dominant';
      why = 'V7 of a minor key → Phrygian dominant.';
    } else {
      type = 'mixolydian';
      why = 'Dominant 7th chord → Mixolydian.';
    }
  } else if (maj3) {
    if (sharp5) {
      type = 'lydian augmented';
      why = 'Major chord with ♯5 → Lydian augmented.';
    } else if (sharp11) {
      type = 'lydian';
      why = 'Major chord with ♯11 → Lydian.';
    } else if (fromKey) {
      type = fromKey;
      why = `Diatonic to ${pretty(key.tonic)} ${key.mode} → mode of the key.`;
    } else if (key.mode === 'minor' && semisFromKeyTonic === 7) {
      type = 'phrygian dominant';
      why = 'Major V chord in a minor key → Phrygian dominant.';
    } else if (!maj7 && !six && [2, 4, 9, 11].includes(semisFromRelMajor)) {
      type = 'mixolydian';
      why = 'Borrowed major triad acting as a secondary dominant → Mixolydian.';
    } else {
      type = 'lydian';
      why = 'Major chord from outside the key → Lydian (no avoid notes).';
    }
  } else if (min3) {
    if (maj7) {
      type = 'melodic minor';
      why = 'Minor chord with major 7th → melodic minor.';
    } else if (six && !b7 && fromKey !== 'dorian') {
      type = 'dorian';
      why = 'Minor 6th chord → Dorian (it has the natural 6th).';
    } else if (fromKey) {
      type = fromKey;
      why = `Diatonic to ${pretty(key.tonic)} ${key.mode} → mode of the key.`;
    } else {
      type = 'dorian';
      why = 'Minor chord from outside the key → Dorian.';
    }
  } else if (fromKey) {
    type = fromKey;
    why = `Diatonic to ${pretty(key.tonic)} ${key.mode} → mode of the key.`;
  } else if (b7) {
    type = 'mixolydian';
    why = 'Suspended dominant → Mixolydian.';
  } else {
    type = 'mixolydian';
    why = 'No third in the chord → Mixolydian is a safe default.';
  }

  const notes = Scale.get(`${chord.root} ${type}`).notes.map(tidyDoubles);
  return { type, tonic: chord.root, label: `${pretty(chord.root)} ${scaleTypeLabel(type)}`, notes, why };
}

/**
 * Named scale built on a tonic (for the key-wide pentatonic/blues layers).
 * Spelled the plain way players expect: the blue note of F is B, not C♭.
 */
export function scaleNotes(tonic: string, type: string): string[] {
  return Scale.get(`${tonic} ${type}`).notes.map(tidy);
}
