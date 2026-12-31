import { useEffect, useRef, useState } from 'react';
import { preload } from '../audio/samples';
import { Tuner } from '../audio/tuner';
import { InstrumentDef } from '../instruments/defs';
import { windFingerings } from '../instruments/windFingerings';
import { OPEN_STRINGS, TuneKind, tuneKindFor, tuneName, TUNE_SET } from '../theory/tuning';
import { PicName, Tiles } from './Pics';
import { WindDiagram } from './WindDiagram';

const KINDS: { id: TuneKind; label: string; pic: PicName }[] = [
  { id: 'guitar', label: 'Guitar', pic: 'guitar' },
  { id: 'bass', label: 'Bass', pic: 'bassguitar' },
  { id: 'ukulele', label: 'Ukulele', pic: 'ukulele' },
  { id: 'violin', label: 'Violin', pic: 'violin' },
  { id: 'any', label: 'Any note', pic: 'keysinst' },
];
/** How thick each string is drawn, in pixels, as it lies on the instrument. */
const THICK: Record<Exclude<TuneKind, 'any'>, number[]> = { guitar: [8, 6.5, 5, 4, 3, 2], bass: [12, 10, 8, 6], ukulele: [3, 5, 4, 2.5], violin: [6, 4.5, 3.5, 2] };
const WHITE = [0, 2, 4, 5, 7, 9, 11];
const BLACK = [1, 3, 6, 8, 10];

/** Tap a string or a key and it sounds until it is tapped again. */
export function TunePage({ lead }: { lead: InstrumentDef }) {
  const [kind, setKind] = useState<TuneKind>(() => tuneKindFor(lead.id));
  const [octave, setOctave] = useState(4);
  const [on, setOn] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const tuner = useRef<Tuner | null>(null);
  useEffect(() => {
    const t = new Tuner();
    tuner.current = t;
    return () => t.dispose();
  }, []);
  useEffect(() => preload([TUNE_SET[kind]]), [kind]);

  const quiet = () => {
    tuner.current?.stop();
    setOn(null);
  };
  const sound = (midi: number) => {
    setFailed(false);
    setOn(midi);
    tuner.current?.play(TUNE_SET[kind], midi).catch(() => {
      setOn(null);
      setFailed(true);
    });
  };
  const tap = (midi: number) => (on === midi ? quiet() : sound(midi));
  const toOctave = (o: number) => {
    setOctave(o);
    if (on !== null) sound(on + (o - octave) * 12);
  };

  // The horn's own name for each key, and the fingering that makes it sound.
  const horn = lead.view === 'wind' && lead.id !== 'fiddle';
  const own = horn && lead.transpose % 12 !== 0;
  const fingering = horn && on !== null ? windFingerings(lead.id, on + lead.transpose + (lead.fingerShift ?? 0))[0] : undefined;
  const key = (pc: number, black = false) => {
    const midi = (octave + 1) * 12 + pc;
    return (
      <button
        key={pc}
        className={`tu-key${black ? ' black' : ''}${on === midi ? ' on' : ''}`}
        style={black ? { left: `${((WHITE.filter((w) => w < pc).length - 0.32) / 7) * 100}%` } : undefined}
        aria-pressed={on === midi}
        aria-label={`${tuneName(midi)}${own ? `, ${tuneName(midi + lead.transpose)} on ${lead.short.toLowerCase()}` : ''}`}
        onClick={() => tap(midi)}
      >
        <b>{tuneName(midi)}</b>
        {own && <i>{tuneName(midi + lead.transpose)}</i>}
      </button>
    );
  };

  return (
    <section className="panel tune-page" aria-label="Tune up">
      <h2>Tune up</h2>
      <Tiles
        label="What are you tuning?"
        cols={5}
        items={KINDS.map((k) => ({
          ...k,
          on: kind === k.id,
          onClick: () => {
            quiet();
            setKind(k.id);
          },
        }))}
      />
      {kind !== 'any' ? (
        <div className={`tu-strings tu-${kind}`} role="group" aria-label={`${kind} strings`}>
          {OPEN_STRINGS[kind].map((midi, i) => (
            <button key={midi} className={`tu-string${on === midi ? ' on' : ''}`} aria-pressed={on === midi} aria-label={`String ${OPEN_STRINGS[kind].length - i}, ${tuneName(midi)}`} onClick={() => tap(midi)}>
              <b>{tuneName(midi)}</b>
              <span style={{ width: THICK[kind][i] }} />
            </button>
          ))}
        </div>
      ) : (
        <>
          {own && (
            <p className="tu-legend">
              <b>Sounds</b> <i>{lead.short}</i>
            </p>
          )}
          <div className="tu-keys" role="group" aria-label="Notes">
            {WHITE.map((pc) => key(pc))}
            {BLACK.map((pc) => key(pc, true))}
          </div>
          <div className="tu-under">
            <div className="tu-octave" role="group" aria-label="Octave">
              {[3, 4, 5].map((o) => (
                <button key={o} className={`btn${octave === o ? ' on' : ''}`} aria-pressed={octave === o} onClick={() => toOctave(o)}>
                  {o === 3 ? 'Low' : o === 4 ? 'Middle' : 'High'}
                </button>
              ))}
            </div>
            {horn && (
              <div className="tu-finger" aria-live="polite">
                {fingering && (
                  <>
                    <WindDiagram fingering={fingering} width={54} />
                    <span>
                      Finger <b>{tuneName(on! + lead.transpose)}</b>
                    </span>
                  </>
                )}
                {!fingering && on !== null && <span>Off the end of your {lead.short.toLowerCase()}</span>}
              </div>
            )}
          </div>
        </>
      )}
      <p className="tu-foot" role="status">
        {failed ? 'That sound didn’t load. Check your connection and tap again.' : on === null ? 'Tap to hear it' : 'Tap again to stop'} <small>A = 440</small>
      </p>
    </section>
  );
}
