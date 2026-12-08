import { useEffect, useRef } from 'react';
import { Accidental, ModifierContext, Renderer, Stave, StaveNote, TickContext } from 'vexflow';
import { Note } from 'tonal';
import { octaveForSpelling } from '../theory/keys';
import { INK } from '../theme';

export interface StaffNote {
  /** Written MIDI number. */
  midi: number;
  /** Spelled pitch class, e.g. "Bb". */
  name: string;
  color: string;
}

interface Props {
  notes: StaffNote[];
  clef: 'treble' | 'bass';
  colWidth: number;
  /** Width reserved for the clef; the first column starts here. */
  clefWidth: number;
  /** Pixels of room above the top line / below the bottom line. */
  padAbove: number;
  padBelow: number;
}

// VexFlow draws a quarter notehead ~11.8px wide, 12px (its stave padding) after the tick position.
const HEAD_WIDTH = 11.8;
const VF_STAVE_PADDING = 12;
const STAFF_LINE = '#5d584c';

/**
 * One staff system with evenly spaced, colour-coded noteheads. Notes are
 * positioned by hand (not by VexFlow's formatter) so each one sits exactly
 * above its card in the row below.
 */
export function StaffRow({ notes, clef, colWidth, clefWidth, padAbove, padBelow }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const width = clefWidth + notes.length * colWidth + 6;
  const height = padAbove + 40 + padBelow;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = '';
    const renderer = new Renderer(el, Renderer.Backends.SVG);
    renderer.resize(width, height);
    const ctx = renderer.getContext();
    ctx.setFillStyle(INK);
    ctx.setStrokeStyle(INK);

    const stave = new Stave(0, 0, width - 1, { space_above_staff_ln: padAbove / 10, fill_style: STAFF_LINE });
    stave.setStyle({ strokeStyle: STAFF_LINE, fillStyle: INK });
    stave.addClef(clef);
    stave.setContext(ctx).draw();

    notes.forEach((n, i) => {
      const info = Note.get(n.name);
      const octave = octaveForSpelling(n.midi, n.name);
      const acc = info.acc; // '', '#', 'b', '##', 'bb'
      const note = new StaveNote({
        keys: [`${info.letter.toLowerCase()}${acc}/${octave}`],
        duration: 'q',
        clef,
      });
      if (acc) note.addModifier(new Accidental(acc), 0);
      note.setStyle({ fillStyle: n.color, strokeStyle: n.color });
      note.setLedgerLineStyle({ strokeStyle: INK, fillStyle: INK });
      note.setStave(stave);
      note.addToModifierContext(new ModifierContext());
      const tick = new TickContext();
      tick.addTickable(note);
      tick.preFormat();
      const center = clefWidth + i * colWidth + colWidth / 2;
      tick.setX(center - stave.getNoteStartX() - VF_STAVE_PADDING - HEAD_WIDTH / 2);
      const stem = note.getStem() as unknown as { hide?: boolean } | undefined;
      if (stem) stem.hide = true;
      note.setContext(ctx).draw();
    });
  }, [notes, clef, colWidth, clefWidth, padAbove, padBelow, width, height]);

  return <div ref={ref} className="staff-row" style={{ width, height }} aria-hidden="true" />;
}

const LETTER_STEPS: Record<string, number> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };

/** Staff padding needed so the highest and lowest notes (with ledger lines) fit. */
export function staffPadding(notes: StaffNote[], clef: 'treble' | 'bass'): { above: number; below: number } {
  // Diatonic position of the bottom staff line: E4 in treble, G2 in bass.
  const bottom = clef === 'treble' ? 4 * 7 + 2 : 2 * 7 + 4;
  let maxStep = 8;
  let minStep = 0;
  for (const n of notes) {
    const info = Note.get(n.name);
    const step = octaveForSpelling(n.midi, n.name) * 7 + LETTER_STEPS[info.letter] - bottom;
    maxStep = Math.max(maxStep, step);
    minStep = Math.min(minStep, step);
  }
  return { above: 22 + (maxStep - 8) * 5, below: 16 + -minStep * 5 };
}
