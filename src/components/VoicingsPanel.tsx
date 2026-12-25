import { GripPic, KeysPic, Pic } from './Pics';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Note } from 'tonal';
import { parseChord } from '../theory/chords';
import { mod12, pretty } from '../theory/keys';
import { DegreeSpec, GUITAR_SHAPES, guitarVoicing, GuitarVoicing, pianoVoicings, PianoVoicing, smoothest, spellVoiced, VoicedNote } from '../theory/voicings';
import { ROLE_COLORS } from '../theme';

interface Props {
  /** Current chord, concert pitch. */
  symbol: string | null;
  song: string;
  /** Every different chord in the song, in the order they come. */
  chords: string[];
  tab: 'piano' | 'guitar';
  pianoId: string;
  guitarId: string;
  onTab: (tab: 'piano' | 'guitar') => void;
  onPiano: (id: string) => void;
  onGuitar: (id: string) => void;
  onHear: (midis: number[]) => void;
}

const SPEC_COLOR: Record<DegreeSpec, string> = {
  '1': ROLE_COLORS.root,
  '3': ROLE_COLORS.third,
  '5': ROLE_COLORS.fifth,
  '7': ROLE_COLORS.seventh,
  '9': ROLE_COLORS.extension,
  '11': ROLE_COLORS.extension,
  '13': ROLE_COLORS.extension,
};
const WHITE = [0, 2, 4, 5, 7, 9, 11];
const AUTO = 'rootless-auto';
/** Names short enough to sit under a picture. */
const SHORT: Record<string, string> = { shell: 'Shell', 'rootless-a': 'Rootless, 3rd low', 'rootless-b': 'Rootless, 7th low', lush: 'Two-hand spread', barron: 'Stacked 5ths', sowhat: '“So What”', sixnine: 'Stacked 4ths', upper: 'Upper structure', shell6: 'Shell, 6th string', shell5: 'Shell, 5th string', ninth5: '9th', thirteen6: '13th', drop3: 'Drop 3', drop2: 'Drop 2' };

/** A four-octave keyboard showing exactly which keys a voicing uses, and with which hand. */
function VoicingKeyboard({ notes, nameOf, onHear }: { notes: VoicedNote[]; nameOf: (n: VoicedNote) => string; onHear: (midi: number) => void }) {
  // four octaves on a wide screen; on a phone just the octaves in use, so no hand is out of sight
  const narrow = window.innerWidth < 700;
  const low = Math.min(narrow ? 127 : 36, ...notes.map((n) => n.midi - mod12(n.midi)));
  const high = Math.max(narrow ? 0 : 83, ...notes.map((n) => n.midi + (11 - mod12(n.midi))));
  const by = new Map(notes.map((n) => [n.midi, n]));
  const W = 26;
  const H = 120;
  const whites: number[] = [];
  const blacks: { midi: number; x: number }[] = [];
  for (let m = low; m <= high; m++) {
    if (WHITE.includes(mod12(m))) whites.push(m);
    else blacks.push({ midi: m, x: whites.length * W - 8 });
  }
  const width = whites.length * W + 2;
  const label = (n: VoicedNote, x: number, y: number, black: boolean) => (
    <>
      <text x={x} y={y} textAnchor="middle" className={`vk-degree${black ? ' vk-black' : ''}`}>
        {n.degree}
      </text>
      {!black && (
        <text x={x} y={y - 15} textAnchor="middle" className="vk-name">
          {nameOf(n)}
        </text>
      )}
    </>
  );
  return (
    <div className="scroll-x">
      <svg viewBox={`0 0 ${width} ${H + 22}`} className={`vk${narrow ? ' vk-narrow' : ''}`} role="img" aria-label="Piano voicing">
        {whites.map((m, i) => {
          const n = by.get(m);
          return (
            <g key={m} onClick={() => onHear(m)} className="kb-key">
              <rect x={1 + i * W} y={1} width={W - 1} height={H} rx="3" fill={n ? SPEC_COLOR[n.spec] : '#fbf8f1'} className="kb-white" />
              {n && label(n, 1 + i * W + W / 2 - 0.5, H - 9, false)}
              {!n && mod12(m) === 0 && (
                <text x={1 + i * W + W / 2} y={H - 6} textAnchor="middle" className="kb-octave">
                  C{Math.floor(m / 12) - 1}
                </text>
              )}
              {n?.hand && (
                <text x={1 + i * W + W / 2} y={H + 16} textAnchor="middle" className="vk-hand">
                  {n.hand === 'L' ? 'LH' : 'RH'}
                </text>
              )}
            </g>
          );
        })}
        {blacks.map(({ midi, x }) => {
          const n = by.get(midi);
          return (
            <g key={midi} onClick={() => onHear(midi)} className="kb-key">
              <rect x={x + 1} y={1} width={16} height={74} rx="2.5" fill={n ? SPEC_COLOR[n.spec] : '#1d1b16'} className={n ? 'kb-black kb-black-on' : 'kb-black'} />
              {n && label(n, x + 9, 66, true)}
              {n?.hand && (
                <text x={x + 9} y={H + 16} textAnchor="middle" className="vk-hand">
                  {n.hand === 'L' ? 'LH' : 'RH'}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** A guitar chord box: strings left to right (low E first), frets top to bottom. */
function ChordBox({ v, nameOf }: { v: GuitarVoicing; nameOf: (n: { midi: number; degree: string }) => string }) {
  const used = v.frets.filter((f): f is number => f !== null);
  const first = Math.max(1, Math.min(...used));
  const SX = 26;
  const FY = 30;
  const x = (s: number) => 34 + s * SX;
  const y = (f: number) => 26 + (f - first + 0.5) * FY;
  return (
    <svg viewBox="0 0 200 170" className="chordbox" role="img" aria-label={`Guitar voicing ${v.frets.map((f) => f ?? 'x').join(' ')}`}>
      <text x={14} y={26 + FY / 2 + 4} textAnchor="middle" className="cb-fret">
        {first}fr
      </text>
      {[0, 1, 2, 3, 4].map((i) => (
        <line key={i} x1={x(0)} x2={x(5)} y1={26 + i * FY} y2={26 + i * FY} className={i === 0 && first === 1 ? 'cb-nut' : 'cb-line'} />
      ))}
      {[0, 1, 2, 3, 4, 5].map((s) => (
        <g key={s}>
          <line x1={x(s)} x2={x(s)} y1={26} y2={26 + 4 * FY} className="cb-line" />
          {v.frets[s] === null && (
            <text x={x(s)} y={18} textAnchor="middle" className="cb-mute">
              ×
            </text>
          )}
        </g>
      ))}
      {v.notes.map((n) => (
        <g key={n.string}>
          <circle cx={x(n.string)} cy={y(n.fret)} r="11" fill={SPEC_COLOR[n.spec]} />
          <text x={x(n.string)} y={y(n.fret) + 3.5} textAnchor="middle" className="cb-degree">
            {n.degree}
          </text>
          <text x={x(n.string)} y={26 + 4 * FY + 14} textAnchor="middle" className="cb-name">
            {nameOf(n)}
          </text>
        </g>
      ))}
    </svg>
  );
}

/**
 * Jazz voicings for the chord of the moment, on piano or guitar. Built from
 * formulas, so every chord in every chart gets them, and they follow along as
 * the chart plays.
 */
export function VoicingsPanel({ symbol: at, song, chords, tab, pianoId, guitarId, onTab, onPiano, onGuitar, onHear }: Props) {
  // a chord picked from the song stays until the band moves on
  const [picked, setPicked] = useState<string | null>(null);
  useEffect(() => setPicked(null), [at, song]);
  const symbol = picked && chords.includes(picked) ? picked : at;
  const play = useRef(false);
  const chord = useMemo(() => (symbol ? parseChord(symbol) : null), [symbol]);
  // named as the chord spells them: the 3rd of D is F♯, never G♭
  const nameOf = (n: { midi: number; degree: string }) => pretty(chord ? spellVoiced(chord, n) : Note.pitchClass(Note.fromMidi(n.midi)));
  const options = useMemo(() => (chord ? pianoVoicings(chord) : []), [chord]);
  const previous = useRef<number[] | null>(null);

  let piano: PianoVoicing | undefined;
  if (pianoId === AUTO) piano = options.length ? smoothest(options.filter((v) => v.id.startsWith('rootless')), previous.current) : undefined;
  else piano = options.find((v) => v.id === pianoId) ?? options[0];
  if (piano && tab === 'piano') previous.current = piano.notes.map((n) => n.midi);

  const shape = GUITAR_SHAPES.find((g) => g.id === guitarId) ?? GUITAR_SHAPES[0];
  const guitar = chord ? guitarVoicing(chord, shape) : null;
  const sounding = tab === 'piano' ? (piano?.notes.map((n) => n.midi) ?? []) : (guitar?.notes.map((n) => n.midi) ?? []);

  // picking a chord or a shape plays it
  useEffect(() => {
    if (!play.current) return;
    play.current = false;
    if (sounding.length) onHear(sounding);
  });
  const choose = (go: () => void) => {
    play.current = true;
    go();
  };
  const step = (by: number) => {
    const i = Math.max(0, chords.indexOf(symbol ?? ''));
    choose(() => setPicked(chords[(i + by + chords.length) % chords.length]));
  };

  return (
    <section className={`panel voicings on-${tab}`}>
      <div className="panel-head">
        <h2>
          Rich chords
          <small>{song}</small>
        </h2>
        <div className="seg" role="group" aria-label="Instrument">
          <button className={tab === 'piano' ? 'on' : ''} onClick={() => onTab('piano')}>
            Piano
          </button>
          <button className={tab === 'guitar' ? 'on' : ''} onClick={() => onTab('guitar')}>
            Guitar
          </button>
        </div>
      </div>
      {chords.length > 0 && (
        <div className="vc-chords" role="group" aria-label="Chords in this song">
          {chords.map((c) => (
            <button key={c} className={c === symbol ? 'on' : ''} aria-pressed={c === symbol} onClick={() => choose(() => setPicked(c))}>
              {pretty(c)}
            </button>
          ))}
        </div>
      )}
      {!chord && <p className="muted">No chord at this point in the chart.</p>}
      {chord && (
        <div className="voicing-body">
          <div className="voicing-list tiles" role="group" aria-label="Voicings">
            {tab === 'piano' ? (
              <>
                <button className={`tile${pianoId === AUTO ? ' on' : ''}`} onClick={() => choose(() => onPiano(AUTO))} title="Rootless shapes, whichever moves your hand least from the chord before">
                  <Pic name="p-flow" />
                  <span>Smoothest move</span>
                </button>
                {options.map((v) => (
                  <button key={v.id} className={`tile${pianoId === v.id || (pianoId !== AUTO && piano?.id === v.id) ? ' on' : ''}`} onClick={() => choose(() => onPiano(v.id))} title={v.about}>
                    <KeysPic left={v.notes.filter((n) => n.hand === 'L').map((n) => n.midi)} right={v.notes.filter((n) => n.hand !== 'L').map((n) => n.midi)} />
                    <span>{SHORT[v.id] ?? v.name}</span>
                  </button>
                ))}
              </>
            ) : (
              GUITAR_SHAPES.map((g) => {
                const fit = guitarVoicing(chord, g);
                return (
                  <button key={g.id} className={`tile${shape.id === g.id ? ' on' : ''}`} onClick={() => choose(() => onGuitar(g.id))} title={g.about}>
                    <GripPic frets={fit?.frets ?? [null]} root={g.degrees[0] === '1' ? g.strings[0] : -1} />
                    <span>{SHORT[g.id] ?? g.name}</span>
                  </button>
                );
              })
            )}
          </div>
          <div className="voicing-view">
            <div className="vc-big">
              <button className="btn" onClick={() => step(-1)} aria-label="Chord before">
                ‹
              </button>
              <b>{symbol ? pretty(symbol) : ''}</b>
              <button className="btn" onClick={() => step(1)} aria-label="Next chord">
                ›
              </button>
              <button className="btn btn-primary" onClick={() => onHear(sounding)} disabled={!sounding.length}>
                ♪ Hear it
              </button>
            </div>
            {tab === 'piano' && piano && <VoicingKeyboard nameOf={nameOf} notes={piano.notes} onHear={(m) => onHear([m])} />}
            {tab === 'guitar' && (guitar ? <ChordBox nameOf={nameOf} v={guitar} /> : <p className="muted">That shape doesn't fit this chord.</p>)}
            {sounding.length > 0 && (
              <div className="vc-notes" role="group" aria-label="The notes, low to high">
                {((tab === 'piano' ? piano?.notes : guitar?.notes) ?? []).map((n, i) => (
                  <button key={i} style={{ background: SPEC_COLOR[n.spec] }} onClick={() => onHear([n.midi])} title="Hear this note">
                    <b>{nameOf(n)}</b> {n.degree}
                  </button>
                ))}
              </div>
            )}
            <p className="voicing-about">
              {tab === 'piano'
                ? pianoId === AUTO
                  ? `${piano?.name}. Whichever rootless shape is closest to the last chord — this is how pianists make a ii–V–I glide.`
                  : piano?.about
                : shape.about}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
