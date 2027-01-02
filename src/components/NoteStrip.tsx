import { useEffect, useMemo, useRef, useState } from 'react';
import { Note } from 'tonal';
import { InstrumentId } from '../instruments/defs';
import { windFingerings } from '../instruments/windFingerings';
import { pretty } from '../theory/keys';
import { PlacedNote } from '../theory/layers';
import { toneColor } from '../theme';
import { WindDiagram, windWords } from './WindDiagram';
import { degreeLabel } from './labels';
import { StaffNote, staffPadding, StaffRow } from './StaffRow';

interface Props {
  notes: PlacedNote[];
  clef: 'treble' | 'bass';
  /** Written range of the chosen register — keeps the staff height steady as chords change. */
  rangeLow: number;
  rangeHigh: number;
  /** Show clarinet fingering diagrams under each note. */
  fingerings: boolean;
  /** Whose fingerings. */
  inst: InstrumentId;
  /** Semitones from the note as read to the note as fingered (a clarinet read in concert pitch). */
  fingerShift?: number;
  /** Written MIDI note to spotlight (the note the player is on). */
  highlight: number | null;
  onPlay: (writtenMidi: number) => void;
}

const CLEF_W = 46;

/**
 * The reading aid: a staff with one colour-coded notehead per playable note,
 * and directly beneath each notehead a card with its name, its job in the chord
 * and (for clarinet) the fingering. Wraps onto several systems on narrow screens.
 */
export function NoteStrip({ notes, clef, rangeLow, rangeHigh, fingerings, inst, fingerShift = 0, highlight, onPlay }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(360);
  const [alt, setAlt] = useState<Record<number, number>>({});
  const colW = fingerings ? 62 : 46;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pad = useMemo(() => {
    const edge = (midi: number): StaffNote => ({ midi, name: Note.pitchClass(Note.fromMidi(midi)), color: '' });
    return staffPadding([edge(rangeLow), edge(rangeHigh)], clef);
  }, [rangeLow, rangeHigh, clef]);

  const rows = useMemo(() => {
    const perRowMax = Math.max(3, Math.floor((width - CLEF_W - 10) / colW));
    const rowCount = Math.max(1, Math.ceil(notes.length / perRowMax));
    const perRow = Math.ceil(notes.length / rowCount);
    const out: PlacedNote[][] = [];
    for (let i = 0; i < notes.length; i += perRow) out.push(notes.slice(i, i + perRow));
    return out;
  }, [notes, width, colW]);

  // Stable arrays so the staff only redraws when its notes actually change.
  const staffRows = useMemo(
    () => rows.map((row) => row.map((n): StaffNote => ({ midi: n.midi, name: n.tone.name, color: toneColor(n.tone) }))),
    [rows],
  );

  return (
    <div ref={wrap} className="note-strip">
      {rows.map((row, r) => (
        <div key={r} className="system">
          <StaffRow
            notes={staffRows[r]}
            clef={clef}
            colWidth={colW}
            clefWidth={CLEF_W}
            padAbove={pad.above}
            padBelow={pad.below}
          />
          <div className="cards" style={{ paddingLeft: CLEF_W }}>
            {row.map((n) => {
              const options = fingerings ? windFingerings(inst, n.midi + fingerShift, n.tone.name) : [];
              const index = (alt[n.midi] ?? 0) % Math.max(1, options.length);
              const fingering = options[index];
              const words = fingering ? windWords(fingering) : [];
              const octave = Note.octave(Note.fromMidi(n.midi));
              return (
                <div key={n.midi} className={`card${n.midi === highlight ? ' hit' : ''}`} style={{ width: colW }}>
                  <button className="card-main" onClick={() => onPlay(n.midi)} title="Tap to hear this note">
                    <span className="chip" style={{ background: toneColor(n.tone) }}>
                      {pretty(n.tone.name)}
                      <sub>{octave}</sub>
                    </span>
                    <span className="degree">{degreeLabel(n.tone)}</span>
                    {fingering && <WindDiagram fingering={fingering} />}
                  </button>
                  {fingering && <div className="key-words">{words.length ? words.join(' + ') : ' '}</div>}
                  {options.length > 1 && (
                    <button
                      className="alt-btn"
                      onClick={() => setAlt((a) => ({ ...a, [n.midi]: index + 1 }))}
                      title={options[(index + 1) % options.length].note ?? 'Standard fingering'}
                    >
                      {index === 0 ? `+${options.length - 1} alt` : `alt ${index}/${options.length - 1}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
