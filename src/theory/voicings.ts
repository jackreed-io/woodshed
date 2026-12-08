import { Note } from 'tonal';
import { ParsedChord } from './chords';
import { mod12, tidy } from './keys';

/**
 * Jazz chord voicings for piano and guitar, built from formulas rather than
 * lookup tables so they work for any chord symbol in any key.
 */

export type DegreeSpec = '1' | '3' | '5' | '7' | '9' | '11' | '13';

export interface VoicedNote {
  midi: number;
  /** Label such as "♭7" or "13". */
  degree: string;
  spec: DegreeSpec;
  hand?: 'L' | 'R';
}

const has = (c: ParsedChord, ...ivls: string[]) => ivls.some((i) => c.intervals.includes(i));
const semisOf = (c: ParsedChord, num: number): number | null => {
  const i = c.intervals.findIndex((ivl) => parseInt(ivl, 10) === num);
  return i < 0 ? null : mod12(c.pcs[i] - c.rootPc);
};

export type Family = 'major' | 'minor' | 'dominant' | 'halfdim' | 'dim';
export function familyOf(c: ParsedChord): Family {
  if (has(c, '3m') && has(c, '5d') && has(c, '7d')) return 'dim';
  if (has(c, '3m') && has(c, '5d')) return 'halfdim';
  if (has(c, '3m')) return 'minor';
  if (has(c, '7m')) return 'dominant';
  return 'major';
}

/** Semitones above the root for a degree, using the chord's own alterations where it has them. */
export function degreeSemis(c: ParsedChord, spec: DegreeSpec): number {
  const fam = familyOf(c);
  switch (spec) {
    case '1': return 0;
    case '3': return semisOf(c, 3) ?? semisOf(c, 4) ?? semisOf(c, 2) ?? 4;
    case '5': return semisOf(c, 5) ?? 7;
    case '7': return semisOf(c, 7) ?? semisOf(c, 6) ?? (fam === 'major' ? 9 : 10); // plain triads: 6th on major, ♭7 on minor
    case '9': return semisOf(c, 9) ?? semisOf(c, 2) ?? (has(c, '13m', '5A') && fam === 'dominant' ? 1 : 2);
    case '11': return semisOf(c, 11) ?? (fam === 'major' || fam === 'dominant' ? 6 : 5);
    case '13': return semisOf(c, 13) ?? semisOf(c, 6) ?? 9;
  }
}

const LABELS: Record<DegreeSpec, Record<number, string>> = {
  '1': { 0: '1' },
  '3': { 2: '2', 3: '♭3', 4: '3', 5: '4' },
  '5': { 6: '♭5', 7: '5', 8: '♯5' },
  '7': { 9: '6', 10: '♭7', 11: '7' },
  '9': { 1: '♭9', 2: '9', 3: '♯9' },
  '11': { 5: '11', 6: '♯11' },
  '13': { 8: '♭13', 9: '13' },
};
export const degreeLabel = (c: ParsedChord, spec: DegreeSpec) => (c.intervals.includes('7d') && spec === '7' ? '°7' : (LABELS[spec][degreeSemis(c, spec)] ?? spec));

// ── Piano ─────────────────────────────────────────────────────────────────

export interface PianoVoicing {
  id: string;
  name: string;
  /** What it is and when to reach for it. */
  about: string;
  notes: VoicedNote[];
}

/** Stack degrees upward from `floor`: each note is the next one above the previous. */
function stack(c: ParsedChord, specs: DegreeSpec[], floor: number, hand: 'L' | 'R'): VoicedNote[] {
  const out: VoicedNote[] = [];
  let prev = floor - 1;
  for (const spec of specs) {
    const pc = mod12(c.rootPc + degreeSemis(c, spec));
    const midi = prev + 1 + mod12(pc - (prev + 1));
    out.push({ midi, degree: degreeLabel(c, spec), spec, hand });
    prev = midi;
  }
  return out;
}

const bass = (c: ParsedChord): VoicedNote[] => stack(c, ['1'], 36 + mod12(c.rootPc - 36) > 43 ? 31 : 36, 'L');

export function pianoVoicings(c: ParsedChord): PianoVoicing[] {
  const fam = familyOf(c);
  const dom = fam === 'dominant';
  const dark = fam === 'halfdim' || fam === 'dim';
  const colour: DegreeSpec = dom ? '13' : '5'; // dominants trade the 5th for the 13th
  const top: DegreeSpec = dark ? '1' : '9'; // half-diminished/diminished keep the root instead of a 9th
  const out: PianoVoicing[] = [];

  const guide = stack(c, ['3', '7'], 52, 'R');
  const guideAlt = stack(c, ['7', '3'], 52, 'R');
  out.push({
    id: 'shell',
    name: 'Shell (root + 3rd & 7th)',
    about: 'The skeleton of the chord. Left hand takes the root, right hand just the 3rd and 7th — the two notes that tell you what chord it is. Start here.',
    notes: [...bass(c), ...(guide[1].midi <= 67 ? guide : guideAlt)],
  });
  out.push({
    id: 'rootless-a',
    name: 'Rootless, 3rd on the bottom',
    about: `3–${dom ? '13' : '5'}–7–${dark ? '1' : '9'} in one hand, no root (the bass player has it). The classic Bill Evans sound; pair it with the other rootless shape so the hand barely moves through a ii–V–I.`,
    notes: stack(c, ['3', colour, '7', top], 51, 'L'),
  });
  out.push({
    id: 'rootless-b',
    name: 'Rootless, 7th on the bottom',
    about: `7–${dark ? '1' : '9'}–3–${dom ? '13' : '5'}. The same notes flipped. Alternate between the two rootless shapes from chord to chord and the voice-leading takes care of itself.`,
    notes: stack(c, ['7', top, '3', colour], 50, 'L'),
  });
  out.push({
    id: 'lush',
    name: 'Lush two-hand spread',
    about: 'Root and 7th wide apart in the left hand, then 3rd, colour note and 9th in the right. Big, warm and open — the "creamy" ballad sound.',
    notes: [...stack(c, ['1', '7'], 36 + mod12(c.rootPc - 36) > 45 ? 34 : 36, 'L'), ...stack(c, ['3', colour, top], 59, 'R')],
  });
  if (fam === 'minor') {
    out.push({
      id: 'barron',
      name: 'Minor 11 in stacked 5ths',
      about: 'Left hand 1–5–9, right hand ♭3–♭7–11: two stacks of fifths a minor third apart. Spacious and modern (often called the Kenny Barron voicing).',
      notes: [...stack(c, ['1', '5', '9'], 36 + mod12(c.rootPc - 36) > 43 ? 31 : 36, 'L'), ...stack(c, ['3', '7', '11'], 55, 'R')],
    });
    out.push({
      id: 'sowhat',
      name: '"So What" (4ths + a 3rd)',
      about: 'Three 4ths with a major 3rd on top: 1–11–♭7–♭3–5. The sound of modal jazz; slide it around over a minor or Dorian vamp.',
      notes: [...stack(c, ['1', '11', '7'], 45, 'L'), ...stack(c, ['3', '5'], 58, 'R')].sort((a, b) => a.midi - b.midi),
    });
  }
  if (fam === 'major') {
    out.push({
      id: 'sixnine',
      name: '6/9 in stacked 4ths',
      about: '3–13–9–5–1 built in 4ths from the 3rd. A bright, floating major sound with no 7th to clash with the melody — great on the last chord of a tune.',
      notes: [...bass(c), ...stack(c, ['3', '13', '9'], 52, 'L').map((n) => ({ ...n, hand: 'L' as const })), ...stack(c, ['5', '1'], 62, 'R')].sort((a, b) => a.midi - b.midi),
    });
  }
  if (dom) {
    const third = stack(c, ['3', '7'], 52, 'L');
    out.push({
      id: 'upper',
      name: 'Upper structure (13♯11)',
      about: 'Left hand plays the 3rd and ♭7 (a tritone); right hand plays a plain major triad a whole step above the root, giving 9, ♯11 and 13. Simple shapes, very rich sound.',
      notes: [...bass(c), ...(third[1].midi <= 67 ? third : stack(c, ['7', '3'], 52, 'L')), ...stackSemis(c, [2, 6, 9], ['9', '11', '13'], 64)],
    });
  }
  return out;
}

function stackSemis(c: ParsedChord, semis: number[], specs: DegreeSpec[], floor: number): VoicedNote[] {
  let prev = floor - 1;
  return semis.map((s, i) => {
    const pc = mod12(c.rootPc + s);
    const midi = prev + 1 + mod12(pc - (prev + 1));
    prev = midi;
    return { midi, degree: LABELS[specs[i]][s] ?? specs[i], spec: specs[i], hand: 'R' as const };
  });
}

/** Of several voicings, the one whose notes sit closest to the previous chord's (smooth voice-leading). */
export function smoothest(options: PianoVoicing[], previous: number[] | null): PianoVoicing {
  if (!previous?.length) return options[0];
  const centre = previous.reduce((a, b) => a + b, 0) / previous.length;
  const mid = (v: PianoVoicing) => v.notes.reduce((a, n) => a + n.midi, 0) / v.notes.length;
  return [...options].sort((a, b) => Math.abs(mid(a) - centre) - Math.abs(mid(b) - centre))[0];
}

// ── Guitar ────────────────────────────────────────────────────────────────

export interface GuitarShape {
  id: string;
  name: string;
  about: string;
  /** String indexes (0 = low E) and the degree each one plays, low to high. */
  strings: number[];
  degrees: DegreeSpec[];
}

export const GUITAR_SHAPES: GuitarShape[] = [
  { id: 'shell6', name: 'Shell, root on the 6th string', about: 'Root, 7th, 3rd on strings 6-4-3. Three notes, fits under any singer or horn. The first jazz shapes to learn.', strings: [0, 2, 3], degrees: ['1', '7', '3'] },
  { id: 'shell5', name: 'Shell, root on the 5th string', about: 'Root, 3rd, 7th on strings 5-4-3. Alternate with the 6th-string shell and a ii–V–I stays in one place.', strings: [1, 2, 3], degrees: ['1', '3', '7'] },
  { id: 'ninth5', name: '9th chord, root on the 5th string', about: 'Root, 3rd, 7th, 9th on strings 5-4-3-2. The soft, full "9" sound — the go-to funk and jazz-blues grip.', strings: [1, 2, 3, 4], degrees: ['1', '3', '7', '9'] },
  { id: 'thirteen6', name: '13th colour, root on the 6th string', about: 'Root, 7th, 3rd, then the 13th (11th on minor chords) on strings 6-4-3-2. One finger added to the shell for a much richer chord.', strings: [0, 2, 3, 4], degrees: ['1', '7', '3', '13'] },
  { id: 'drop3', name: 'Drop 3, root on the 6th string', about: 'Root, 7th, 3rd, 5th on strings 6-4-3-2. A complete four-note chord with the root in the bass — solid for solo playing.', strings: [0, 2, 3, 4], degrees: ['1', '7', '3', '5'] },
  { id: 'drop2', name: 'Drop 2, top four strings', about: 'Root, 5th, 7th, 3rd on strings 4-3-2-1. Light and clear; the standard comping voicing when a bass player is covering the low end.', strings: [2, 3, 4, 5], degrees: ['1', '5', '7', '3'] },
];

export interface GuitarVoicing {
  shape: GuitarShape;
  /** Fret per string (index 0 = low E), null = not played. */
  frets: (number | null)[];
  notes: (VoicedNote & { string: number; fret: number })[];
}

const STANDARD = [40, 45, 50, 55, 59, 64];

/** Lay a shape out on the neck in the lowest playable position (span of four frets). */
export function guitarVoicing(c: ParsedChord, shape: GuitarShape, tuning: number[] = STANDARD): GuitarVoicing | null {
  const fam = familyOf(c);
  const degrees = shape.degrees.map((d) => (d === '13' && (fam === 'minor' || fam === 'halfdim') ? '11' : d)) as DegreeSpec[];
  for (let base = 1; base <= 12; base++) {
    const frets: (number | null)[] = tuning.map(() => null);
    const notes: GuitarVoicing['notes'] = [];
    let ok = true;
    let prev = -Infinity;
    shape.strings.forEach((s, i) => {
      const pc = mod12(c.rootPc + degreeSemis(c, degrees[i]));
      let found: number | null = null;
      for (let f = base; f <= base + 3; f++) if (mod12(tuning[s] + f) === pc && tuning[s] + f > prev) found = found ?? f;
      if (found === null) ok = false;
      else {
        frets[s] = found;
        prev = tuning[s] + found;
        notes.push({ midi: prev, degree: degreeLabel(c, degrees[i]), spec: degrees[i], string: s, fret: found });
      }
    });
    if (ok) return { shape, frets, notes };
  }
  return null;
}

/**
 * The letter name of one note of a voicing, spelled the way its chord spells it
 * (the ♭7 of F7 is E♭, not D♯). Chord tones come straight from the chord;
 * added colours such as a 9th are built from the root. Awkward spellings
 * (C♭, double flats) are simplified, since this is for reading at a glance.
 */
export function spellVoiced(c: ParsedChord, n: { midi: number; degree: string }): string {
  const pc = mod12(n.midi);
  const i = c.pcs.findIndex((p) => mod12(p) === pc);
  if (i >= 0 && c.notes[i]) return tidy(c.notes[i]);
  const num = parseInt(n.degree.replace(/[^0-9]/g, ''), 10);
  if (num) {
    const flat = /[♭b]/.test(n.degree);
    const sharp = /[♯#]/.test(n.degree);
    const perfect = [1, 4, 5, 8, 11, 12].includes(num);
    const quality = sharp ? 'A' : flat ? (perfect ? 'd' : 'm') : perfect ? 'P' : 'M';
    const built = Note.get(Note.transpose(c.root, `${num}${quality}`));
    if (!built.empty && mod12(built.chroma ?? -1) === pc) return tidy(built.pc);
  }
  return Note.pitchClass(Note.fromMidi(n.midi));
}
