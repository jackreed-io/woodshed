import { memo, useCallback, useMemo } from 'react';
import { InstrumentDef, InstrumentId, readsAs, registerOf, ClarinetReads } from '../instruments/defs';
import { soundingMidi, writtenContext } from '../instruments/transpose';
import { parseChord } from '../theory/chords';
import { Key, keyLabel, pretty } from '../theory/keys';
import { buildToneSet, LayerId, placeInRange } from '../theory/layers';
import { Fretboard } from './Fretboard';
import { Keyboard } from './Keyboard';
import { LabelMode } from './labels';
import { NoteStrip } from './NoteStrip';

interface Props {
  def: InstrumentDef;
  concertKey: Key;
  concertSymbol: string | null;
  layers: LayerId[];
  labelMode: LabelMode;
  registerId: string | undefined;
  focusFret: number | null;
  /** Sounding MIDI note currently under the player's play line, if any. */
  highlight: number | null;
  onRegister: (instrument: InstrumentId, registerId: string) => void;
  onFocusFret: (instrument: InstrumentId, fret: number | null) => void;
  /** Play a sounding (concert) MIDI note. */
  onPlay: (midi: number) => void;
  /** Clarinet: read B♭ parts or concert pitch. */
  reads?: ClarinetReads;
  onReads?: (reads: ClarinetReads) => void;
}

const POSITIONS: { label: string; value: number | null }[] = [
  { label: 'Whole neck', value: null },
  { label: 'Open position', value: 0 },
  { label: '3rd position', value: 3 },
  { label: '5th position', value: 5 },
  { label: '7th position', value: 7 },
  { label: '9th position', value: 9 },
  { label: '12th position', value: 12 },
];

const HANDS = 'Top three holes are your left hand, bottom three your right.';
const DIAGRAM_KEY: Partial<Record<InstrumentId, string>> = {
  clarinet: `${HANDS} The circle on the left is the left-thumb hole (on the back), with the register key above it.`,
  flute: `${HANDS} The circle on the left is the left-thumb key; the small oval at the bottom right is the E♭ key, for your right little finger.`,
  'alto-sax': `${HANDS} The oval on the left is the octave key, for your left thumb.`,
  'tenor-sax': `${HANDS} The oval on the left is the octave key, for your left thumb.`,
  trumpet: 'Valve 1 is the one nearest your mouth.',
  fiddle: 'The four strings as you look down at them, G D A E. The dotted lines are where a teacher puts tape: 1st finger, 2nd finger (high), 3rd finger.',
};

function InstrumentPanelImpl({ def, concertKey, concertSymbol, layers, labelMode, registerId, focusFret, highlight, onRegister, onFocusFret, onPlay, reads, onReads }: Props) {
  const ctx = useMemo(() => writtenContext(def, concertKey, concertSymbol), [def, concertKey, concertSymbol]);
  const chord = useMemo(() => (ctx.symbol ? parseChord(ctx.symbol) : null), [ctx.symbol]);
  const toneSet = useMemo(() => buildToneSet({ chord, key: ctx.key, layers }), [chord, ctx.key, layers]);
  const register = registerOf(def, registerId);
  const placed = useMemo(() => placeInRange(toneSet.tones, register.low, register.high), [toneSet, register]);
  const clef = register.clef ?? def.clef;
  const own = readsAs(def.id);
  const showWhy = chord && toneSet.chordScale && layers.includes('chordScale');
  const onPlayWritten = useCallback((written: number) => onPlay(soundingMidi(def, written)), [onPlay, def]);

  return (
    <section className="panel instrument">
      <header className="inst-head">
        <div>
          <h2>
            {def.name}
            {own && onReads ? (
              <span className="seg reads-seg" role="group" aria-label="How you read">
                <button className={reads !== 'c' ? 'on' : ''} onClick={() => onReads('bb')} title={`Read ${own} parts, as printed for this instrument`}>
                  Read {own}
                </button>
                <button className={reads === 'c' ? 'on' : ''} onClick={() => onReads('c')} title="Read concert pitch, like a guitar or piano chart. Every note shows the fingering that makes it sound.">
                  Read C
                </button>
              </span>
            ) : (
              def.transposingLabel && <span className="tag">reads {def.transposingLabel}</span>
            )}
          </h2>
          <p className="inst-sub">
            {ctx.transposed ? (
              <>
                You read <b>{keyLabel(ctx.key)}</b> · the band is in {keyLabel(concertKey)}
              </>
            ) : (
              <>Key of {keyLabel(ctx.key)}</>
            )}
          </p>
        </div>
        <div className="inst-chord">
          <div className="inst-chord-symbol">{ctx.symbol ? pretty(ctx.symbol) : '—'}</div>
          {ctx.transposed && concertSymbol && <div className="inst-chord-concert">sounds {pretty(concertSymbol)}</div>}
        </div>
      </header>

      <div className="inst-meta">
        <div className="summary">
          {toneSet.summary.length ? toneSet.summary.map((s) => <span key={s}>{s}</span>) : <span className="muted">Pick something to show under “What to show”.</span>}
        </div>
        <select value={register.id} onChange={(e) => onRegister(def.id, e.target.value)} aria-label="Register">
          {def.registers.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
      </div>
      {showWhy && <p className="why">{toneSet.chordScale!.why}</p>}

      <div className="paper">
        {placed.length > 0 ? (
          <NoteStrip
            notes={placed}
            clef={clef}
            rangeLow={register.low}
            rangeHigh={register.high}
            fingerings={def.view === 'wind'}
            inst={def.id}
            fingerShift={def.fingerShift}
            highlight={highlight === null ? null : highlight + def.transpose}
            onPlay={onPlayWritten}
          />
        ) : (
          <p className="empty">{concertSymbol ? 'Nothing selected to show.' : 'No chord here — rest, or turn on a key-wide scale.'}</p>
        )}
      </div>

      {def.view === 'wind' && placed.length > 0 && (
        <p className="diagram-key">
          <b>Reading the diagrams:</b> filled = pressed. {DIAGRAM_KEY[def.id]} Tap a note to hear it at concert pitch.
        </p>
      )}

      {def.view === 'fretboard' && def.strings && (
        <div className="neck">
          <div className="neck-tools">
            <select value={focusFret === null ? 'all' : String(focusFret)} onChange={(e) => onFocusFret(def.id, e.target.value === 'all' ? null : Number(e.target.value))} aria-label="Neck position">
              {POSITIONS.map((p) => (
                <option key={p.label} value={p.value === null ? 'all' : String(p.value)}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <Fretboard strings={def.strings} frets={def.frets ?? 15} tones={toneSet.tones} labelMode={labelMode} focus={focusFret} highlight={highlight} onPlay={onPlay} />
        </div>
      )}

      {def.view === 'keyboard' && (
        <div className="neck">
          <Keyboard low={register.low} high={register.high - 1} tones={toneSet.tones} labelMode={labelMode} highlight={highlight} onPlay={onPlay} />
        </div>
      )}
    </section>
  );
}

export const InstrumentPanel = memo(InstrumentPanelImpl);
