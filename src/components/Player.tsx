import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Renderer, Stave } from 'vexflow';
import { Note } from 'tonal';
import { clarinetFingerings } from '../instruments/clarinetFingerings';
import { InstrumentDef } from '../instruments/defs';
import { writtenContext } from '../instruments/transpose';
import { Chart, totalBeats } from '../theory/chart';
import { parseChord } from '../theory/chords';
import { Key, mod12, octaveForSpelling, pretty, spellPcInKey } from '../theory/keys';
import { buildToneSet, Role } from '../theory/layers';
import { LineNote, noteAt } from '../theory/melody';
import { INK, toneColor } from '../theme';
import { ClarinetDiagram, extraKeyWords } from './ClarinetDiagram';

interface Props {
  chart: Chart;
  /** Notes to play, in sounding pitch. */
  line: LineNote[];
  /** The instrument the lane is written for. */
  def: InstrumentDef;
  /** Smooth beat position from the top of the chart. Called every animation frame. */
  getBeat: () => number;
  /** Reports the sounding MIDI note under the play line (null between notes). */
  onNote: (index: number) => void;
  /** 'stage' draws everything larger for the full-screen practice view. */
  size?: 'normal' | 'stage';
  /** Draw a small fingering under every note in the lane (clarinet). */
  fingerRow?: boolean;
  /** Size of the now/next fingering panel (1 = default) and a callback when the divider is dragged. */
  panelScale?: number;
  onPanelScale?: (scale: number) => void;
  /**
   * For transposing instruments: also show the concert-pitch chords and notes,
   * faded, so the player can see what they are transposing from.
   */
  ghost: boolean;
  /** Clef override (piano left hand reads bass clef). */
  clef?: 'treble' | 'bass';
  /** Piano finger numbers for each note of `line`, and which hand plays it. */
  fingers?: number[];
  hand?: 'R' | 'L';
}

interface Drawn {
  start: number;
  beats: number;
  written: number;
  name: string;
  color: string;
  degree: string;
  y: number;
  step: number;
  /** Concert-pitch twin of this note (only when the ghost view is on). */
  ghostName?: string;
  ghostY?: number;
}

const GUTTER = 44;
const OUTSIDE = '#3f3b33';
const LETTER_STEPS: Record<string, number> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };

/**
 * The play-along lane: real staff lines, with each note drawn as a bar whose
 * length is its duration, scrolling right-to-left into a fixed play line.
 * Chord symbols ride above. Colours show each note's job in the chord of the moment.
 */
function PlayerImpl({ chart, line, def, getBeat, onNote, ghost, clef: clefOverride, fingers, hand = 'R', size = 'normal', fingerRow = false, panelScale = 1, onPanelScale }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const scroller = useRef<SVGGElement>(null);
  const gutter = useRef<HTMLDivElement>(null);
  const [outerWidth, setWidth] = useState(360);
  // In the stage view the whole lane is magnified; `width` is the unscaled drawing width.
  const zoom = size === 'stage' ? 1.7 : 1;
  const width = outerWidth / zoom;
  const [active, setActive] = useState(-1);
  const [, setBeatTick] = useState(0);
  const showFingers = fingerRow && def.view === 'clarinet';
  const total = totalBeats(chart);
  const px = size === 'stage' ? 78 : width < 560 ? 54 : 66;
  const nowX = Math.max(GUTTER + 34, Math.round(width * 0.24));
  const clef = clefOverride ?? def.clef;
  // Only instruments that read in another key (not just another octave) have something to ghost.
  const showGhost = ghost && mod12(def.transpose) !== 0;
  const chordLane = showGhost ? 48 : 30;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Everything about the notes that doesn't change while scrolling.
  const layout = useMemo(() => {
    const bottom = clef === 'treble' ? 4 * 7 + 2 : 2 * 7 + 4; // E4 / G2
    const cache = new Map<string, Map<number, { name: string; role: Role; color: string; degree: string }>>();
    const tonesFor = (symbol: string | null, key: Key) => {
      const k = `${symbol ?? ''}|${key.tonic}${key.mode}`;
      if (!cache.has(k)) {
        const w = writtenContext(def, key, symbol);
        const set = buildToneSet({ chord: w.symbol ? parseChord(w.symbol) : null, key: w.key, layers: ['chordTones', 'chordScale', 'blues'] });
        cache.set(k, new Map(set.tones.map((t) => [t.pc, { name: t.name, role: t.role, color: toneColor(t), degree: (t.chordDegree ?? t.keyDegree).replace(/b/g, '♭').replace(/#/g, '♯') }])));
      }
      return cache.get(k)!;
    };
    const concertCache = new Map<string, Map<number, string>>();
    const concertName = (symbol: string | null, key: Key, midi: number) => {
      const k = `${symbol ?? ''}|${key.tonic}${key.mode}`;
      if (!concertCache.has(k)) {
        const set = buildToneSet({ chord: symbol ? parseChord(symbol) : null, key, layers: ['chordTones', 'chordScale', 'blues'] });
        concertCache.set(k, new Map(set.tones.map((t) => [t.pc, t.name])));
      }
      return concertCache.get(k)!.get(mod12(midi)) ?? spellPcInKey(midi, key);
    };
    const symbolAt = (beat: number) => {
      const bar = chart.bars[Math.min(chart.bars.length - 1, Math.floor(beat / chart.beatsPerBar))];
      const inBar = beat - Math.floor(beat / chart.beatsPerBar) * chart.beatsPerBar;
      return [...bar.spans].reverse().find((s) => s.start <= inBar + 1e-6)?.symbol ?? null;
    };
    let maxStep = 8;
    let minStep = 0;
    const raw = line.map((n) => {
      const written = n.midi + def.transpose;
      const key = chart.bars[Math.min(chart.bars.length - 1, Math.floor(n.start / chart.beatsPerBar))].key;
      const tone = tonesFor(symbolAt(n.start), key).get(mod12(written));
      const name = tone?.name ?? spellPcInKey(written, writtenContext(def, key, null).key);
      const step = octaveForSpelling(written, name) * 7 + LETTER_STEPS[Note.get(name).letter] - bottom;
      maxStep = Math.max(maxStep, step);
      minStep = Math.min(minStep, step);
      // The same note at concert pitch: what the band (and a piano) would call it.
      const ghostName = showGhost ? concertName(symbolAt(n.start), key, n.midi) : undefined;
      const ghostStep = ghostName ? octaveForSpelling(n.midi, ghostName) * 7 + LETTER_STEPS[Note.get(ghostName).letter] - bottom : undefined;
      if (ghostStep !== undefined) {
        maxStep = Math.max(maxStep, ghostStep);
        minStep = Math.min(minStep, ghostStep);
      }
      return { start: n.start, beats: n.beats, written, name, step, ghostName, ghostStep, color: tone ? tone.color : OUTSIDE, degree: tone?.degree ?? '' };
    });
    const padAbove = 26 + (maxStep - 8) * 5;
    const padBelow = (showGhost ? 26 : 14) + -minStep * 5;
    const top = chordLane + padAbove;
    const notes: Drawn[] = raw.map((n) => ({ ...n, y: top + 40 - n.step * 5, ghostY: n.ghostStep === undefined ? undefined : top + 40 - n.ghostStep * 5 }));
    const chords = chart.bars.flatMap((bar, b) =>
      bar.spans.map((s) => ({
        beat: b * chart.beatsPerBar + s.start,
        label: s.symbol ? pretty(writtenContext(def, bar.key, s.symbol).symbol ?? s.symbol) : 'N.C.',
        concert: s.symbol ? pretty(s.symbol) : 'N.C.',
      })),
    );
    // Room for a row of fingering diagrams under the staff.
    const gaps = raw.slice(1).map((n, i) => n.start - raw[i].start).filter((g) => g > 1e-6);
    const fingerW = showFingers ? Math.max(18, Math.min(34, Math.min(...gaps, 1) * px - 3)) : 0;
    const fingerY = top + 40 + padBelow;
    const fingerH = showFingers ? (fingerW * 162) / 58 + 6 : 0;
    return { notes, chords, top, padAbove, fingerW, fingerY, height: fingerY + fingerH };
  }, [chart, line, def, clef, showGhost, chordLane, showFingers, px]);

  // Clef in a fixed gutter, drawn by VexFlow so it matches the staff below.
  useEffect(() => {
    const el = gutter.current;
    if (!el) return;
    el.innerHTML = '';
    const renderer = new Renderer(el, Renderer.Backends.SVG);
    renderer.resize(GUTTER, layout.height);
    const ctx = renderer.getContext();
    const stave = new Stave(0, chordLane, GUTTER + 20, { space_above_staff_ln: layout.padAbove / 10, fill_style: '#5d584c', left_bar: false, right_bar: false });
    stave.addClef(clef);
    stave.setContext(ctx).draw();
  }, [layout.height, layout.padAbove, clef, chordLane]);

  // Scroll on every animation frame without re-rendering React.
  const live = useRef({ getBeat, onNote, line, total, px, nowX, layout });
  live.current = { getBeat, onNote, line, total, px, nowX, layout };
  useEffect(() => {
    let raf = 0;
    let last = -2;
    let lastBeat = -9999;
    const frame = () => {
      const s = live.current;
      const beat = s.getBeat();
      const b = ((beat % s.total) + s.total) % s.total;
      scroller.current?.setAttribute('transform', `translate(${(s.nowX - b * s.px).toFixed(1)},0)`);
      // During the count-in (negative beats) nothing is under the play line yet.
      const idx = beat < 0 ? -1 : noteAt(s.line, beat, s.total);
      if (idx !== last) {
        last = idx;
        setActive(idx);
        s.onNote(idx);
      }
      // Re-render once a beat so the fingering row keeps up with the scroll.
      if (Math.floor(beat) !== lastBeat) {
        lastBeat = Math.floor(beat);
        setBeatTick(lastBeat);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const copies = useMemo(() => {
    const ahead = Math.ceil(width / px / total) + 1;
    return Array.from({ length: ahead + 1 }, (_, i) => i - 1);
  }, [width, px, total]);

  const { notes, chords, top, height, fingerW, fingerY } = layout;
  // Fingering diagrams are only drawn near the play line (they are the expensive part).
  const hereBeat = (((getBeat() % total) + total) % total);
  const viewBeats = width / px;
  const nearNow = (k: number, start: number) => {
    const at = k * total + start - hereBeat;
    return at > -nowX / px - 2 && at < viewBeats + 6;
  };
  let lastFingerX = -1e9;
  const staffYs = [0, 1, 2, 3, 4].map((i) => top + i * 10);
  const current = active >= 0 ? notes[active] : null;
  const upcomingIdx = notes.length ? (active >= 0 ? active + 1 : notes.findIndex((n) => n.start >= (((getBeat() % total) + total) % total)) + notes.length) % notes.length : -1;
  const upcoming = upcomingIdx >= 0 ? notes[upcomingIdx] : null;

  const ledger = (n: Drawn, x: number) => {
    const out = [];
    for (let s = -2; s >= n.step; s -= 2) out.push(s);
    for (let s = 10; s <= n.step; s += 2) out.push(s);
    return out.map((s) => <line key={s} x1={x - 3} x2={x + 19} y1={top + 40 - s * 5} y2={top + 40 - s * 5} stroke={INK} strokeWidth="1" />);
  };

  return (
    <div className="player">
      <div ref={wrap} className="lane" style={{ height: height * zoom }}>
        <svg width={outerWidth} height={height * zoom} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Scrolling play-along lane">
          {staffYs.map((y) => (
            <line key={y} x1={0} x2={width} y1={y} y2={y} stroke="#5d584c" strokeWidth="1" />
          ))}
          <g ref={scroller}>
            {copies.map((k) => (
              <g key={k} transform={`translate(${k * total * px},0)`}>
                {chart.bars.map((_, b) => (
                  <g key={b}>
                    <line x1={b * chart.beatsPerBar * px} x2={b * chart.beatsPerBar * px} y1={top} y2={top + 40} stroke={INK} strokeWidth={b === 0 ? 2.5 : 1} />
                    <text x={b * chart.beatsPerBar * px + 4} y={(showFingers ? fingerY : height) - 4} className="lane-barnum">
                      {b + 1}
                    </text>
                  </g>
                ))}
                {chords.map((c, i) => (
                  <g key={i}>
                    <text x={c.beat * px + 4} y={20} className="lane-chord">
                      {c.label}
                    </text>
                    {showGhost && (
                      <text x={c.beat * px + 4} y={39} className="lane-chord-ghost">
                        {c.concert}
                      </text>
                    )}
                  </g>
                ))}
                {notes.map((n, i) => {
                  const x = n.start * px + 2;
                  const w = Math.max(11, n.beats * px - 5);
                  const on = k === 0 && i === active;
                  return (
                    <g key={i}>
                      {n.ghostY !== undefined && (
                        <g className="lane-ghost">
                          <rect x={x} y={n.ghostY - 5} width={w} height={10} rx={5} />
                          <text x={x + 1} y={n.ghostY + 16}>{pretty(n.ghostName!)}</text>
                        </g>
                      )}
                      {showFingers && nearNow(k, n.start) && (() => {
                        const abs = k * total * px + x;
                        if (abs - lastFingerX < fingerW + 1) return null;
                        lastFingerX = abs;
                        const f = clarinetFingerings(n.written + (def.fingerShift ?? 0))[0];
                        return f ? <ClarinetDiagram fingering={f} width={fingerW} x={x - 2} y={fingerY} /> : null;
                      })()}
                      {ledger(n, x)}
                      <rect x={x} y={n.y - 5} width={w} height={10} rx={5} fill={n.color} opacity={on ? 1 : 0.9} stroke={on ? INK : 'none'} strokeWidth={on ? 2 : 0} />
                      <text x={x + 1} y={n.y - 9} className="lane-note">
                        {pretty(n.name)}
                      </text>
                      {fingers?.[i] && (
                        <text x={x + Math.min(w, 22) / 2} y={n.y + 3.6} textAnchor="middle" className="lane-finger">
                          {fingers[i]}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            ))}
          </g>
          <rect x={0} y={0} width={GUTTER} height={height} fill="var(--paper)" />
          {showGhost && (
            <text x={3} y={39} className="lane-ghost-tag">
              concert
            </text>
          )}
          <line x1={nowX} x2={nowX} y1={chordLane - 4} y2={(showFingers ? fingerY : height) - 14} className="lane-now" />
        </svg>
        <div ref={gutter} className="lane-gutter" style={{ transform: `scale(${zoom})`, transformOrigin: '0 0' }} aria-hidden="true" />
      </div>

      <div
        className="nn-handle"
        title="Drag to resize the fingering panel"
        onPointerDown={(e) => {
          if (!onPanelScale) return;
          const startX = e.clientX;
          const start = panelScale;
          const el = e.currentTarget;
          el.setPointerCapture(e.pointerId);
          const move = (ev: PointerEvent) => onPanelScale(Math.max(0.5, Math.min(3, start + (startX - ev.clientX) / 110)));
          const up = () => {
            el.removeEventListener('pointermove', move);
            el.removeEventListener('pointerup', up);
          };
          el.addEventListener('pointermove', move);
          el.addEventListener('pointerup', up);
        }}
      />
      <div className="nownext" style={{ ['--nn' as string]: panelScale * (size === 'stage' ? 1.6 : 1) }}>
        {[{ label: 'Play now', n: current }, { label: 'Next', n: upcoming }].map(({ label, n }) => {
          const fingering = n && def.view === 'clarinet' ? clarinetFingerings(n.written + (def.fingerShift ?? 0))[0] : undefined;
          return (
            <div key={label} className={`nn${label === 'Next' ? ' nn-next' : ''}`}>
              <span className="nn-label">{label}</span>
              {n ? (
                <>
                  <span className="chip nn-chip" style={{ background: n.color }}>
                    {pretty(n.name)}
                    <sub>{Note.octave(Note.fromMidi(n.written))}</sub>
                  </span>
                  {fingers && (() => {
                    const idx = label === 'Next' ? upcomingIdx : active;
                    const f = idx >= 0 ? fingers[idx] : undefined;
                    return f ? (
                      <span className="nn-finger" title={`${hand === 'R' ? 'Right' : 'Left'} hand, finger ${f}`}>
                        <small>{hand === 'R' ? 'RH' : 'LH'}</small>
                        {f}
                      </span>
                    ) : null;
                  })()}
                  {n.degree && <span className="degree">{n.degree}</span>}
                  {n.ghostName && <span className="nn-concert">sounds {pretty(n.ghostName)}</span>}
                  {fingering && (
                    <>
                      <ClarinetDiagram fingering={fingering} width={(label === 'Next' ? 40 : 54) * panelScale * (size === 'stage' ? 1.6 : 1)} />
                      <span className="key-words">{extraKeyWords(fingering).join(' + ') || ' '}</span>
                    </>
                  )}
                </>
              ) : (
                <span className="nn-rest">rest</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const Player = memo(PlayerImpl);
