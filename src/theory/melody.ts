import { Note } from 'tonal';

/** One note of a melody or exercise line. Pitches are SOUNDING (concert) MIDI numbers. */
export interface LineNote {
  /** Beats from the top of the chart. */
  start: number;
  beats: number;
  midi: number;
}

const NOTE_RE = /^([A-Ga-g])([#b]?)(-?\d)$/;

/** Split a bar into top-level tokens, keeping "[a b c]" groups together. */
function tokenize(cell: string): string[][] {
  const out: string[][] = [];
  const re = /\[([^\]]*)\]|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(cell))) {
    if (m[1] !== undefined) out.push(m[1].split(/\s+/).filter(Boolean));
    else out.push([m[2]]);
  }
  return out;
}

/**
 * Parse melody lines of a chart. Each `> …` line holds bars separated by `|`.
 * Inside a bar the tokens share the bar equally, exactly like chords do:
 *
 *   > C4 E4 G4 .  |  r [A4 G4] E4 . |
 *
 * Note names are concert pitch with octave (C4 = middle C). `.` holds the
 * previous note (or rest) for another slot, `r` is a rest, and `[a b]` squeezes
 * several notes into one slot (two 8ths in a quarter-note slot, `[a b c]` a triplet).
 */
export function parseMelody(lines: string[], beatsPerBar: number): { notes: LineNote[]; warnings: string[] } {
  const notes: LineNote[] = [];
  const warnings: string[] = [];
  let bar = 0;
  let lastWasNote = false;

  const place = (tok: string, start: number, beats: number) => {
    if (tok === '.') {
      if (lastWasNote && notes.length) notes[notes.length - 1].beats += beats;
      return;
    }
    if (/^r$/i.test(tok)) {
      lastWasNote = false;
      return;
    }
    const m = tok.match(NOTE_RE);
    const midi = m ? Note.midi(`${m[1].toUpperCase()}${m[2]}${m[3]}`) : null;
    if (midi === null || midi === undefined) {
      warnings.push(`Melody bar ${bar + 1}: couldn't read "${tok}" (use names like C4, Bb3, F#5, r for a rest).`);
      lastWasNote = false;
      return;
    }
    notes.push({ start, beats, midi });
    lastWasNote = true;
  };

  for (const line of lines) {
    const cells = line.split('|').map((c) => c.trim());
    if (cells.length && cells[0] === '') cells.shift();
    if (cells.length && cells[cells.length - 1] === '') cells.pop();
    for (const cell of cells) {
      const groups = tokenize(cell);
      const slot = groups.length ? beatsPerBar / groups.length : beatsPerBar;
      if (!groups.length) lastWasNote = false;
      groups.forEach((group, g) => {
        const sub = slot / group.length;
        group.forEach((tok, i) => place(tok, bar * beatsPerBar + g * slot + i * sub, sub));
      });
      bar++;
    }
  }
  return { notes, warnings };
}

/** Index of the note sounding at `beat` (chart loops), or -1. */
export function noteAt(notes: LineNote[], beat: number, totalBeats: number): number {
  const b = ((beat % totalBeats) + totalBeats) % totalBeats;
  for (let i = 0; i < notes.length; i++) {
    if (b >= notes[i].start - 1e-6 && b < notes[i].start + notes[i].beats - 1e-6) return i;
  }
  return -1;
}

/** The smallest move, in whole octaves, that puts as much of a line as possible between `low` and `high`. */
export function octaveShift(line: LineNote[], low: number, high: number): number {
  const out = (d: number) => line.reduce((n, x) => n + (x.midi + d < low || x.midi + d > high ? 1 : 0), 0);
  let best = 0;
  for (const d of [-12, 12, -24, 24, -36, 36]) if (out(d) < out(best)) best = d;
  return best;
}
export function fitLine(line: LineNote[], low: number, high: number): LineNote[] {
  const d = octaveShift(line, low, high);
  return d ? line.map((x) => ({ ...x, midi: x.midi + d })) : line;
}
