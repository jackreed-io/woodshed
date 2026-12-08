import { Chart } from './chart';
import { parseChord, ParsedChord } from './chords';
import { Key, mod12, pcOf } from './keys';
import { LineNote } from './melody';
import { chordScaleFor } from './scales';

export type LineKind = 'melody' | 'arpeggio' | 'scale' | 'guide';

export const LINE_KINDS: { id: LineKind; label: string; hint: string }[] = [
  { id: 'melody', label: 'Melody', hint: 'The tune itself (if the chart has one).' },
  { id: 'arpeggio', label: 'Arpeggios', hint: 'Each chord spelled 1-3-5-7 in quarter notes.' },
  { id: 'scale', label: 'Scales', hint: 'The fitting scale for each chord, in 8th notes from the root.' },
  { id: 'guide', label: 'Guide tones', hint: 'A smooth line of 3rds and 7ths — the backbone of the changes.' },
];

function chordPcByNumber(chord: ParsedChord, num: number): number | null {
  const i = chord.intervals.findIndex((ivl) => parseInt(ivl, 10) === num);
  return i < 0 ? null : chord.pcs[i];
}

const atOrAbove = (pc: number, floor: number) => floor + mod12(pc - floor);

/**
 * Build a play-along exercise line from the chart's chords, so any chart —
 * even one with no written melody — can drive the scrolling player.
 *
 * `low` is the lowest SOUNDING MIDI note to use (the bottom of the player's
 * comfortable register); lines stay within roughly an octave and a half above it.
 */
export function buildExercise(chart: Chart, _key: Key, kind: Exclude<LineKind, 'melody'>, low: number): LineNote[] {
  const out: LineNote[] = [];
  let lastGuide: number | null = null;

  chart.bars.forEach((bar, b) => {
    bar.spans.forEach((span) => {
      const chord = span.symbol ? parseChord(span.symbol) : null;
      if (!chord) return;
      const start = b * chart.beatsPerBar + span.start;
      const root = atOrAbove(chord.rootPc, low);

      if (kind === 'arpeggio') {
        const tones = [...new Set(chord.pcs.slice(0, 4))].map((pc) => atOrAbove(pc, root)).sort((x, y) => x - y);
        if (tones.length === 3) tones.push(root + 12);
        const count = Math.max(1, Math.round(span.beats));
        for (let i = 0; i < count; i++) {
          // Up the chord, then back down if the chord lasts longer than its tones.
          const cycle = tones.length * 2 - 2 || 1;
          const k = i % cycle;
          const idx = k < tones.length ? k : cycle - k;
          out.push({ start: start + i, beats: Math.min(1, span.beats - i), midi: tones[idx] });
        }
      } else if (kind === 'scale') {
        const scale = chordScaleFor(chord, bar.key);
        const steps = scale.notes.map(pcOf);
        const ladder = steps.map((pc) => atOrAbove(pc, root)).sort((x, y) => x - y);
        ladder.push(root + 12);
        const count = Math.max(1, Math.round(span.beats * 2));
        for (let i = 0; i < count; i++) {
          const cycle = ladder.length * 2 - 2;
          const k = i % cycle;
          const idx = k < ladder.length ? k : cycle - k;
          out.push({ start: start + i / 2, beats: 0.5, midi: ladder[idx] });
        }
      } else {
        const third = chordPcByNumber(chord, 3) ?? chordPcByNumber(chord, 4) ?? chord.rootPc;
        const seventh = chordPcByNumber(chord, 7) ?? chordPcByNumber(chord, 6) ?? chordPcByNumber(chord, 5) ?? chord.rootPc;
        const centre = low + 9;
        const candidates = [third, seventh].flatMap((pc) => [atOrAbove(pc, low), atOrAbove(pc, low) + 12]);
        const target: number = lastGuide ?? centre;
        // Voice-lead: move to the nearest 3rd or 7th; prefer the 3rd on a tie or at the very start.
        const pick = candidates
          .filter((m) => m <= low + 19)
          .sort((x, y) => Math.abs(x - target) - Math.abs(y - target) || (mod12(x) === third ? -1 : 1))[0];
        out.push({ start, beats: span.beats, midi: pick });
        lastGuide = pick;
      }
    });
  });
  return out;
}
