import { useEffect, useMemo, useState } from 'react';
import { Note } from 'tonal';
import { mod12, pretty } from '../theory/keys';
import { grade, Grade, GUITAR_DRILLS, makePrompt, PIANO_DRILLS, Prompt, randomSymbol } from '../theory/trainer';

interface Props {
  /** Chord symbols in the current chart (concert pitch). */
  chartSymbols: string[];
  onHear: (midis: number[]) => void;
  /** Start on the player's own instrument where it has voicings. */
  defaultInstrument?: 'piano' | 'guitar';
}

const WHITE = [0, 2, 4, 5, 7, 9, 11];
const name = (m: number) => pretty(Note.pitchClass(Note.fromMidi(m)));
const TUNING = [40, 45, 50, 55, 59, 64];
const FRETS = 12;

/**
 * Voicing trainer: "Play G13, rootless, 7th on the bottom." Build it on the
 * keys or the neck, check it, keep the streak going.
 */
export function TrainerPanel({ chartSymbols, onHear, defaultInstrument = 'piano' }: Props) {
  const [instrument, setInstrument] = useState<'piano' | 'guitar'>(defaultInstrument);
  const [voicing, setVoicing] = useState(defaultInstrument === 'guitar' ? 'shell6' : 'rootless-a');
  const [source, setSource] = useState<'chart' | 'random'>('chart');
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [notes, setNotes] = useState<number[]>([]); // piano: MIDI notes
  const [frets, setFrets] = useState<(number | null)[]>(TUNING.map(() => null)); // guitar
  const [result, setResult] = useState<Grade | null>(null);
  const [reveal, setReveal] = useState(false);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);

  const drills = instrument === 'piano' ? PIANO_DRILLS : GUITAR_DRILLS;
  const played = instrument === 'piano' ? notes : frets.flatMap((f, s) => (f === null ? [] : [TUNING[s] + f]));

  const next = () => {
    const pool = source === 'chart' && chartSymbols.length ? chartSymbols : null;
    for (let tries = 0; tries < 30; tries++) {
      const symbol = pool ? pool[Math.floor(Math.random() * pool.length)] : randomSymbol();
      const p = makePrompt(symbol, instrument, voicing);
      if (p && (!prompt || p.symbol !== prompt.symbol || tries > 10)) {
        setPrompt(p);
        break;
      }
    }
    setNotes([]);
    setFrets(TUNING.map(() => null));
    setResult(null);
    setReveal(false);
  };

  // New prompt whenever the drill settings change.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(next, [instrument, voicing, source]);

  const check = () => {
    if (!prompt) return;
    const g = grade(prompt.target, played);
    setResult(g);
    onHear(played);
    if (g.correct) {
      const s = streak + 1;
      setStreak(s);
      setBest(Math.max(best, s));
    } else setStreak(0);
  };

  const status = (m: number): 'good' | 'bad' | 'sel' | null => {
    if (!played.includes(m)) return null;
    if (!result) return 'sel';
    return result.wrong.includes(m) ? 'bad' : 'good';
  };
  const answer = useMemo(() => new Set(reveal && prompt ? prompt.target : []), [reveal, prompt]);
  const drillLabel = drills.find((d) => d.id === voicing)?.label ?? '';

  // Piano keyboard C2–C6
  const low = 36;
  const high = 84;
  const whites: number[] = [];
  const blacks: { m: number; x: number }[] = [];
  const W = 24;
  for (let m = low; m <= high; m++) {
    if (WHITE.includes(mod12(m))) whites.push(m);
    else blacks.push({ m, x: whites.length * W - 7 });
  }
  const toggleNote = (m: number) => {
    setResult(null);
    setNotes((n) => (n.includes(m) ? n.filter((x) => x !== m) : [...n, m].sort((a, b) => a - b)));
    onHear([m]);
  };
  const keyFill = (m: number, black: boolean) => {
    const st = status(m);
    if (st === 'good') return '#16a34a';
    if (st === 'bad') return '#e5484d';
    if (st === 'sel') return '#f2b84b';
    if (answer.has(m)) return '#7c3aed';
    return black ? '#1d1b16' : '#fbf8f1';
  };

  return (
    <section className="panel trainer">
      <div className="panel-head">
        <h2>
          Voicing Builder <span className="tag">streak {streak} · best {best}</span>
        </h2>
        <div className="seg" role="group" aria-label="Instrument">
          <button className={instrument === 'piano' ? 'on' : ''} onClick={() => { setInstrument('piano'); setVoicing('rootless-a'); }}>
            Piano
          </button>
          <button className={instrument === 'guitar' ? 'on' : ''} onClick={() => { setInstrument('guitar'); setVoicing('shell6'); }}>
            Guitar
          </button>
        </div>
      </div>
      <div className="trainer-controls">
        <select value={voicing} onChange={(e) => setVoicing(e.target.value)} aria-label="Voicing to practise">
          {drills.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
        <select value={source} onChange={(e) => setSource(e.target.value as 'chart' | 'random')} aria-label="Chords from">
          <option value="chart">Chords from this chart</option>
          <option value="random">Random chords, all keys</option>
        </select>
      </div>

      {prompt && (
        <div className="trainer-prompt">
          <span className="tp-label">Build</span>
          <span className="tp-chord">{pretty(prompt.symbol)}</span>
          <span className="tp-voicing">{drillLabel}</span>
        </div>
      )}

      {instrument === 'piano' ? (
        <div className="scroll-x">
          <svg viewBox={`0 0 ${whites.length * W + 2} 112`} className="trainer-keys" role="group" aria-label="Keyboard: tap keys to build the voicing">
            {whites.map((m, i) => (
              <g key={m} onClick={() => toggleNote(m)} className="kb-key">
                <rect x={1 + i * W} y={1} width={W - 1} height={108} rx="3" fill={keyFill(m, false)} className="kb-white" />
                {(played.includes(m) || answer.has(m)) && (
                  <text x={1 + i * W + W / 2} y={98} textAnchor="middle" className="tk-name">
                    {name(m)}
                  </text>
                )}
                {mod12(m) === 0 && !played.includes(m) && !answer.has(m) && (
                  <text x={1 + i * W + W / 2} y={100} textAnchor="middle" className="kb-octave">
                    C{Math.floor(m / 12) - 1}
                  </text>
                )}
              </g>
            ))}
            {blacks.map(({ m, x }) => (
              <g key={m} onClick={() => toggleNote(m)} className="kb-key">
                <rect x={x + 1} y={1} width={14} height={66} rx="2" fill={keyFill(m, true)} className="kb-black" />
                {(played.includes(m) || answer.has(m)) && (
                  <text x={x + 8} y={58} textAnchor="middle" className="tk-name tk-name-black">
                    {name(m)}
                  </text>
                )}
              </g>
            ))}
          </svg>
        </div>
      ) : (
        <div className="scroll-x">
          <svg viewBox={`0 0 ${40 + (FRETS + 1) * 44} 170`} className="trainer-neck" role="group" aria-label="Guitar neck: tap a fret on each string">
            {Array.from({ length: FRETS + 1 }, (_, f) => (
              <g key={f}>
                <line x1={40 + f * 44 + 22} x2={40 + f * 44 + 22} y1={12} y2={142} className={f === 0 ? 'fb-nut' : 'fb-fret'} transform="translate(22,0)" />
                <text x={40 + f * 44 + 22} y={162} textAnchor="middle" className="fb-num">
                  {f}
                </text>
              </g>
            ))}
            {TUNING.map((open, s) => {
              const y = 12 + (5 - s) * 26;
              return (
                <g key={s}>
                  <line x1={40} x2={40 + (FRETS + 1) * 44} y1={y} y2={y} className="fb-string" strokeWidth={1 + (5 - s) * 0.3} />
                  <text x={6} y={y + 4} className="fb-open-name">
                    {name(open)}
                  </text>
                  {Array.from({ length: FRETS + 1 }, (_, f) => {
                    const m = open + f;
                    const on = frets[s] === f;
                    const ans = reveal && prompt?.target.includes(m) && !on;
                    const st = on ? status(m) : null;
                    return (
                      <g
                        key={f}
                        className="fb-dot"
                        onClick={() => {
                          setResult(null);
                          setFrets((fr) => fr.map((x, k) => (k === s ? (x === f ? null : f) : x)));
                          onHear([m]);
                        }}
                      >
                        <rect x={40 + f * 44} y={y - 13} width={44} height={26} fill="transparent" />
                        {(on || ans) && (
                          <>
                            <circle cx={40 + f * 44 + 22} cy={y} r={11} fill={st === 'good' ? '#16a34a' : st === 'bad' ? '#e5484d' : on ? '#f2b84b' : '#7c3aed'} />
                            <text x={40 + f * 44 + 22} y={y + 3.5} textAnchor="middle" className="fb-label" fontSize={9}>
                              {name(m)}
                            </text>
                          </>
                        )}
                      </g>
                    );
                  })}
                </g>
              );
            })}
          </svg>
        </div>
      )}

      <div className="trainer-actions">
        <button className="btn btn-primary" onClick={check} disabled={!played.length}>
          Check
        </button>
        <button className="btn" onClick={() => prompt && onHear(prompt.target)}>
          Hear the answer
        </button>
        <button className="btn" onClick={() => setReveal(true)}>
          Show me
        </button>
        <button className="btn" onClick={() => { setNotes([]); setFrets(TUNING.map(() => null)); setResult(null); }}>
          Clear
        </button>
        <button className="btn" onClick={next}>
          Next chord →
        </button>
      </div>
      {result && (
        <p className={`trainer-result${result.correct ? ' ok' : ''}`}>
          {result.correct
            ? 'Yes! That’s the voicing.'
            : [
                result.missing.length ? `Missing: ${result.missing.map((pc) => name(60 + pc)).join(', ')}.` : '',
                result.wrong.length ? `Not in this chord: ${[...new Set(result.wrong.map(name))].join(', ')}.` : '',
                !result.bassOk ? `Bottom note should be ${name(Math.min(...(prompt?.target ?? [60])))}.` : '',
              ]
                .filter(Boolean)
                .join(' ')}
        </p>
      )}
      <p className="muted small">Any octave or spacing counts, as long as the right notes are there and the bottom note is right — the bottom note is what makes it this voicing.</p>
    </section>
  );
}
