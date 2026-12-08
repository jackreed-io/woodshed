import { useEffect, useMemo, useRef, useState } from 'react';
import { Note } from 'tonal';
import { CLARINET_HIGH, CLARINET_LOW, clarinetFingerings } from '../instruments/clarinetFingerings';
import { InstrumentDef } from '../instruments/defs';
import { analyseCadences } from '../theory/cadence';
import { Chart } from '../theory/chart';
import { fitNotes, jamChords, JamChord, jobOf, neckSpots, pickGrip, placeOnNeck, gripBase } from '../theory/jam';
import { keyLabel, pretty, transposeKey } from '../theory/keys';
import { LineNote } from '../theory/melody';
import { keyboardRange } from '../theory/voicingPlan';
import { spellVoiced } from '../theory/voicings';
import { ClarinetDiagram } from './ClarinetDiagram';
import { drawFretRoad, FretEvent, FretNote } from './fretRoad';
import { chordColor, drawHighway, HighwayEvent, HighwayView, jobColor, RoadNote } from './highway';
import { NightViewPanel } from './NightViewPanel';
import { Player } from './Player';

/** What comes down the road: the notes that fit each chord, a written line, or (guitar) chord grips. */
export type JamRoad = 'fits' | 'line' | 'grips';

interface Props {
  chart: Chart;
  def: InstrumentDef;
  /** The tune or exercise line, in concert pitch. */
  line: LineNote[];
  getBeat: () => number;
  playing: boolean;
  countIn: number | null;
  tempo: number;
  road: JamRoad;
  /** Guitar and bass: the lowest fret of the position being played in (0 = open position). */
  position: number;
  /** Clarinet: which register the notes that fit are drawn from. */
  registerId: string;
  view: HighwayView;
  onTogglePlay: () => void;
  onTempo: (bpm: number) => void;
  onRoad: (r: JamRoad) => void;
  onPosition: (fret: number) => void;
  onRegister: (id: string) => void;
  onView: (v: HighwayView) => void;
  onExit: () => void;
}

const LOOKAHEAD = 14;
const POSITIONS = [0, 2, 3, 5, 7, 8];
const ordinal = (n: number) => (n === 0 ? 'Open position' : `${n}${n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'} fret`);

/**
 * The night road for clarinet and guitar (and bass): the same full-screen,
 * night-sky view as Night Keys, built for jamming. "Notes that fit" shows what
 * works over each chord as it arrives; "Written line" brings the tune or an
 * exercise at you note by note. Everything is in the pitch the player reads.
 */
export function NightJam(p: Props) {
  const { chart, def, road, view } = p;
  const fretted = def.view === 'fretboard';
  const strings = def.strings ?? [];
  const canvas = useRef<HTMLCanvasElement>(null);
  const total = chart.bars.length * chart.beatsPerBar;
  const [viewOpen, setViewOpen] = useState(false);
  const [hud, setHud] = useState<{ cur: JamChord | null; next: JamChord | null }>({ cur: null, next: null });

  const chords = useMemo(() => jamChords(chart, def), [chart, def]);
  const analysis = useMemo(() => analyseCadences(chart), [chart]);
  const register = def.registers.find((r) => r.id === p.registerId) ?? def.registers[0];
  const window5: [number, number] = [p.position, p.position + 4];
  const activeRoad: JamRoad = road === 'grips' && def.id !== 'guitar' ? 'fits' : road;

  const chordAt = (beat: number) => chords.find((c) => beat >= c.start - 1e-6 && beat < c.start + c.beats - 1e-6) ?? chords[chords.length - 1];

  // One time round the tune, as road events. The frame loop repeats these for each pass.
  const built = useMemo(() => {
    const keys: HighwayEvent[] = [];
    const frets: FretEvent[] = [];
    if (!chords.length) return { keys, frets, range: { low: 48, high: 84 }, topFret: 12 };
    let lo = Infinity;
    let hi = -Infinity;
    const id = (c: JamChord) => `${c.bar}:${c.span}`;
    if (fretted) {
      let hand = p.position;
      for (const c of chords) {
        const base = { key: id(c), start: c.start, end: c.start + c.beats, symbol: c.symbol, rootPc: c.chord.rootPc, label: c.symbol };
        if (activeRoad === 'grips') {
          const g = pickGrip(c.chord, hand);
          if (g) hand = gripBase(g);
          const notes: FretNote[] = (g?.notes ?? []).map((n) => ({ string: n.string, fret: n.fret, spec: n.spec, degree: n.degree, name: pretty(spellVoiced(c.chord, n)) }));
          frets.push({ ...base, notes });
        } else if (activeRoad === 'fits') {
          const dots: FretNote[] = [];
          for (const t of fitNotes(c.chord, c.key, 0, 11)) for (const s of neckSpots(t.pc, strings, window5[0], window5[1])) dots.push({ string: s.string, fret: s.fret, spec: t.spec, degree: t.degree, name: t.name, soft: t.soft });
          frets.push({ ...base, notes: dots.filter((d) => !d.soft), dots });
        } else frets.push({ ...base, notes: [] });
      }
      if (activeRoad === 'line') {
        p.line.forEach((n, i) => {
          const c = chordAt(n.start);
          const spot = placeOnNeck(n.midi, strings, window5[0], window5[1]);
          const job = jobOf(c.chord, c.key, spot.midi);
          frets.push({ key: `n${i}`, start: n.start, end: n.start + n.beats, symbol: c.symbol, rootPc: c.chord.rootPc, label: null, notes: [{ string: spot.string, fret: spot.fret, spec: job.spec, degree: job.degree, name: job.name }] });
        });
      }
    } else {
      for (const c of chords) {
        const fits = activeRoad === 'fits' ? fitNotes(c.chord, c.key, register.low, register.high) : [];
        const notes: RoadNote[] = fits.filter((f) => !f.soft).map((f) => ({ midi: f.midi, spec: f.spec, degree: f.degree, name: f.name }));
        for (const f of fits) {
          lo = Math.min(lo, f.midi);
          hi = Math.max(hi, f.midi);
        }
        keys.push({ key: id(c), start: c.start, end: c.start + c.beats, plan: { symbol: c.symbol, chord: c.chord, voicing: { notes }, bass: null }, soft: fits.filter((f) => f.soft).map((f) => ({ midi: f.midi, spec: f.spec, degree: f.degree, name: f.name })) });
      }
      if (activeRoad === 'line') {
        p.line.forEach((n, i) => {
          const c = chordAt(n.start);
          let m = n.midi + def.transpose;
          while (m < CLARINET_LOW) m += 12;
          while (m > CLARINET_HIGH) m -= 12;
          const job = jobOf(c.chord, c.key, m);
          lo = Math.min(lo, m);
          hi = Math.max(hi, m);
          keys.push({ key: `n${i}`, start: n.start, end: n.start + n.beats, label: null, plan: { symbol: c.symbol, chord: c.chord, voicing: { notes: [{ midi: m, spec: job.spec, degree: job.degree, name: job.name }] }, bass: null } });
        });
      }
    }
    const range = lo === Infinity ? { low: 48, high: 84 } : keyboardRange(lo, hi, 2);
    // Draw only as much neck as the tune uses, so the frets (and the dots on them) are as big as possible.
    const topFret = Math.max(7, Math.min(12, Math.max(window5[1], ...frets.flatMap((e) => (e.dots ?? e.notes).map((v) => v.fret))) + 1));
    return { keys, frets, range, topFret };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chords, activeRoad, p.position, register, p.line, fretted]);

  const tuning = useMemo(() => strings.map((m) => pretty(Note.pitchClass(Note.fromMidi(m)))), [strings]);
  const live = useRef({ getBeat: p.getBeat, built, total, bpb: chart.beatsPerBar, view, chords, strings: strings.length, window5, fretted, tuning });
  live.current = { getBeat: p.getBeat, built, total, bpb: chart.beatsPerBar, view, chords, strings: strings.length, window5, fretted, tuning };

  useEffect(() => {
    let raf = 0;
    let lastKey = '';
    const frame = () => {
      const cv = canvas.current;
      const s = live.current;
      if (cv) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const W = cv.clientWidth;
        const H = cv.clientHeight;
        if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
          cv.width = Math.round(W * dpr);
          cv.height = Math.round(H * dpr);
        }
        const now = s.getBeat();
        const pass = Math.floor(Math.max(0, now) / s.total);
        const ctx = cv.getContext('2d');
        if (ctx && W > 0 && H > 0) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const v = s.view;
          if (s.fretted) {
            const events: FretEvent[] = [];
            for (let k = pass; k * s.total < now + LOOKAHEAD; k++) for (const e of s.built.frets) events.push({ ...e, key: `${k}:${e.key}`, start: e.start + k * s.total, end: e.end + k * s.total });
            drawFretRoad(ctx, W, H, { now, events, beatsPerBar: s.bpb, strings: s.strings, position: s.window5, maxFret: s.built.topFret, tuning: s.tuning, lookahead: LOOKAHEAD, marks: v.marks, colour: v.colour, chordNames: v.chordNames });
          } else {
            const events: HighwayEvent[] = [];
            for (let k = pass; k * s.total < now + LOOKAHEAD; k++) for (const e of s.built.keys) events.push({ ...e, key: `${k}:${e.key}`, start: e.start + k * s.total, end: e.end + k * s.total });
            drawHighway(ctx, W, H, { now, events, beatsPerBar: s.bpb, low: s.built.range.low, high: s.built.range.high, lookahead: LOOKAHEAD, look: v.look, tilt: v.tilt, beams: v.beams, dim: v.dim, marks: v.marks, colour: v.colour, chordNames: v.chordNames });
          }
        }
        const local = ((now % s.total) + s.total) % s.total;
        const i = now < 0 ? -1 : s.chords.findIndex((c) => local >= c.start - 1e-6 && local < c.start + c.beats - 1e-6);
        const cur = i >= 0 ? s.chords[i] : null;
        const next = s.chords.length ? s.chords[(i + 1) % s.chords.length] : null;
        const key = `${i}`;
        if (key !== lastKey) {
          lastKey = key;
          setHud({ cur, next });
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.fullscreenElement && p.onExit();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { cur, next } = hud;
  const info = cur ? analysis[cur.bar]?.[cur.span] : null;
  const byJob = view.colour === 'job';
  const nameColor = (rootPc: number, light: number) => (byJob ? '#f1efff' : chordColor(rootPc, 1, light));
  // Cadences are found in concert pitch; name their key the way this instrument reads it.
  const inWrittenKey = (label: string) =>
    def.transpose % 12 === 0
      ? label
      : label.replace(/ in ([A-G][♭♯b#]?) (major|minor)/, (_, tonic: string, mode: 'major' | 'minor') => ` in ${keyLabel(transposeKey({ tonic: tonic.replace('♭', 'b').replace('♯', '#'), mode }, def.transpose))}`);
  const tones = cur ? fitNotes(cur.chord, cur.key, 0, 11).filter((t) => !t.soft) : [];
  const strip = !fretted && activeRoad === 'fits' && cur ? fitNotes(cur.chord, cur.key, register.low, register.high).filter((t) => !t.soft).slice(0, 10) : [];
  const roads: [JamRoad, string][] = [['fits', 'Notes that fit'], ['line', 'Written line'], ...(def.id === 'guitar' ? ([['grips', 'Chord grips']] as [JamRoad, string][]) : [])];

  return (
    <div className="night">
      <div className="night-bar">
        <button className={`night-play${p.playing ? ' on' : ''}`} onClick={p.onTogglePlay} aria-label={p.playing ? 'Stop' : 'Play'}>
          {p.playing ? '■' : '▶'}
        </button>
        <div className="night-tempo">
          <button onClick={() => p.onTempo(Math.max(30, p.tempo - 4))} aria-label="Slower">
            −
          </button>
          <b>{p.tempo}</b>
          <button onClick={() => p.onTempo(Math.min(320, p.tempo + 4))} aria-label="Faster">
            +
          </button>
        </div>
        <div className="night-seg" role="group" aria-label="What comes down the road">
          {roads.map(([id, label]) => (
            <button key={id} className={activeRoad === id ? 'on' : ''} onClick={() => p.onRoad(id)}>
              {label}
            </button>
          ))}
        </div>
        {fretted ? (
          <select value={p.position} onChange={(e) => p.onPosition(Number(e.target.value))} aria-label="Position on the neck" title="Where on the neck you are playing">
            {POSITIONS.map((f) => (
              <option key={f} value={f}>
                {ordinal(f)}
              </option>
            ))}
          </select>
        ) : (
          activeRoad === 'fits' && (
            <select value={register.id} onChange={(e) => p.onRegister(e.target.value)} aria-label="Register">
              {def.registers.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          )
        )}
        <button className={`night-btn night-view-btn${viewOpen ? ' on' : ''}`} onClick={() => setViewOpen((x) => !x)} aria-expanded={viewOpen} title="Change how the road and its notes look">
          ◐ View
        </button>
        <span className="night-title">
          {chart.title}
          {def.transposingLabel ? ` · written ${def.transposingLabel}` : ''}
        </span>
        <button className="night-btn night-exit" onClick={p.onExit}>
          ✕ Exit
        </button>
      </div>

      {activeRoad === 'line' && (
        <div className="night-top night-bars">
          <Player chart={chart} line={p.line} def={def} getBeat={p.getBeat} onNote={() => undefined} ghost={false} fingerRow={def.view === 'clarinet'} size="normal" />
        </div>
      )}
      {strip.length > 0 && cur && (
        <div className="jam-strip" aria-label="Fingerings for the notes of this chord">
          {strip.map((t) => {
            const f = clarinetFingerings(t.midi)[0];
            return (
              <div key={t.midi} className={`jam-fing${t.spec === '1' ? ' root' : ''}`} style={{ borderColor: byJob ? jobColor(t.spec) : chordColor(cur.chord.rootPc, 1, 66) }}>
                <b>{t.name}</b>
                <i style={{ background: byJob ? jobColor(t.spec) : chordColor(cur.chord.rootPc, 1, 66) }}>{t.degree}</i>
                {f && <ClarinetDiagram fingering={f} width={46} />}
              </div>
            );
          })}
        </div>
      )}

      <div className="night-stage">
        <canvas ref={canvas} className="night-canvas" />

        {viewOpen && <NightViewPanel view={view} onView={p.onView} onClose={() => setViewOpen(false)} parts={fretted ? 'notes' : 'all'} />}

        <div className="night-hud night-now">
          {p.countIn !== null ? (
            <span className="nh-chord">{p.countIn}</span>
          ) : cur ? (
            <>
              <span className="nh-label">Now</span>
              <span className="nh-chord" style={{ color: nameColor(cur.chord.rootPc, 70) }}>
                {pretty(cur.symbol)}
              </span>
              <span className="nh-degrees">
                {tones.map((t) => (
                  <i key={t.pc} style={byJob ? { background: jobColor(t.spec, 0.9, 58), color: '#0a0b22' } : undefined}>
                    {t.name}
                  </i>
                ))}
              </span>
            </>
          ) : (
            <span className="nh-label">No chord</span>
          )}
        </div>

        <div className="night-right">
          {next && (
            <div className="night-hud night-next">
              <span className="nh-label">Next</span>
              <span className="nh-next" style={{ color: nameColor(next.chord.rootPc, 72) }}>
                {pretty(next.symbol)}
              </span>
            </div>
          )}
          <div className="night-hud night-cadence">
            {info?.cadence ? (
              <>
                <span className="nh-label">Cadence</span>
                <span className="nc-name">{inWrittenKey(info.cadence.label)}</span>
                <span className="nc-steps">
                  {info.cadence.steps.map((s, i) => (
                    <i key={i} className={i === info.step ? 'on' : ''}>
                      {s}
                    </i>
                  ))}
                </span>
              </>
            ) : info && cur ? (
              <>
                <span className="nh-label">In the key of {keyLabel(cur.key)}</span>
                <span className="nc-steps">
                  <i className="on">{info.roman}</i>
                </span>
              </>
            ) : null}
          </div>
        </div>

        {byJob && (
          <div className="night-hud night-legend night-jobs">
            {(
              [
                ['1', 'root'],
                ['3', '3rd · 7th'],
                ['5', '5th'],
                ['9', '9'],
                ['11', '11'],
                ['13', '13'],
              ] as const
            ).map(([spec, label]) => (
              <span key={spec}>
                <i style={{ background: jobColor(spec) }} /> {label}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
