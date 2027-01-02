import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Glyph, RenderContext, Renderer, Stave } from 'vexflow';
import { windFingerings } from '../instruments/windFingerings';
import { InstrumentDef } from '../instruments/defs';
import { writtenContext } from '../instruments/transpose';
import { Chart, totalBeats } from '../theory/chart';
import { beamGroups, Dur, DUR_BEATS, engraveBar, Piece } from '../theory/engrave';
import { keySignature, pretty, signatureAlter } from '../theory/keys';
import { LineNote, noteAt } from '../theory/melody';
import { INK } from '../theme';
import { WindDiagram } from './WindDiagram';
import { laneChords, laneNotes } from './laneNotes';
import { useRoadDrag } from './roadDrag';

/** How much help the notes give: names and colours, colours alone, or plain printed music. */
export type ReadHelp = 'names' | 'colour' | 'plain';

interface Props {
  chart: Chart;
  line: LineNote[];
  def: InstrumentDef;
  clef?: 'treble' | 'bass';
  getBeat: () => number;
  onNote: (index: number) => void;
  help: ReadHelp;
  /** Fingerings under the notes (clarinet). */
  fingerings: boolean;
  /** Piano finger numbers for each note. */
  fingers?: number[];
  /** More music (above 1) or bigger notes (below 1). */
  more: number;
  /** Light each note as it reaches the line; and the line itself. */
  light?: boolean;
  mark?: boolean;
  playing: boolean;
  onTap: () => void;
  onScrub: (beat: number, done: boolean) => void;
  onGrab: () => void;
}

// Everything is drawn in staff units: 10 between lines, 5 a step.
const HEAD = 6.3;
const STEM = 34;
const OPEN: Dur[] = ['w', 'h', 'hd'];
const DOTTED: Dur[] = ['hd', 'qd', '8d'];
const FLAGS: Partial<Record<Dur, 1 | 2>> = { '8': 1, '8d': 1, '16': 2 };
const REST: Record<Dur, string> = { w: 'restWhole', hd: 'restHalf', h: 'restHalf', qd: 'restQuarter', q: 'restQuarter', '8d': 'rest8th', '8': 'rest8th', '16': 'rest16th' };
const SHARP_KEYS = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'];
const FLAT_KEYS = ['C', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb'];

/** A sign from the music font as an SVG path, so it scrolls with everything else. */
const glyphs = new Map<string, string>();
function glyph(code: string, size = 39): string {
  const k = `${code}|${size}`;
  if (!glyphs.has(k)) {
    let d = '';
    const f = (...n: number[]) => n.map((v) => v.toFixed(2)).join(' ');
    const pen = {
      beginPath: () => undefined,
      fill: () => undefined,
      moveTo: (x: number, y: number) => (d += `M${f(x, y)}`),
      lineTo: (x: number, y: number) => (d += `L${f(x, y)}`),
      quadraticCurveTo: (a: number, b: number, x: number, y: number) => (d += `Q${f(a, b, x, y)}`),
      bezierCurveTo: (a: number, b: number, c: number, e: number, x: number, y: number) => (d += `C${f(a, b, c, e, x, y)}`),
    };
    try {
      Glyph.renderGlyph(pen as unknown as RenderContext, 0, 0, size, code);
    } catch {
      /* a missing sign is left out */
    }
    glyphs.set(k, d);
  }
  return glyphs.get(k)!;
}

/** The start of the staff: clef, key signature and time. */
function signedStave(y: number, w: number, above: number, clef: string, sig: number, bpb: number) {
  const stave = new Stave(0, y, w, { space_above_staff_ln: above, fill_style: '#5d584c', left_bar: false, right_bar: false });
  stave.addClef(clef);
  if (sig) stave.addKeySignature(sig > 0 ? SHARP_KEYS[sig] : FLAT_KEYS[-sig]);
  return stave.addTimeSignature(`${bpb}/4`);
}

interface Placed {
  beat: number;
  p: Piece;
  note: number;
  first: boolean;
}

/**
 * The full-screen lane: printed music scrolling to a play line across the
 * whole width, with each note's name and fingering straight under it. Tap to
 * play or pause; drag it while paused to look ahead.
 */
function ReadingLaneImpl({ chart, line, def, clef: clefOverride, getBeat, onNote, help, fingerings, fingers, more, light = true, mark = true, playing, onTap, onScrub, onGrab }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const scroller = useRef<SVGGElement>(null);
  const gutterEl = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 800, h: 400 });
  const [active, setActive] = useState(-1);
  const [, setBeatTick] = useState(0);
  const clef = clefOverride ?? def.clef;
  const bpb = chart.beatsPerBar;
  const total = totalBeats(chart);
  const showFingers = fingerings && def.view === 'wind';
  const showNames = help === 'names';
  const sig = useMemo(() => keySignature(writtenContext(def, chart.key, null).key), [def, chart.key]);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    // a box with no size (hidden, or not laid out yet) would ask for endless bars
    const measure = () => el.clientWidth > 0 && el.clientHeight > 0 && setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const music = useMemo(() => {
    const notes = laneNotes(chart, line, def, clef);
    const bars: { sung: Placed[]; rests: { beat: number; p: Piece }[]; beams: [number, number][] }[] = [];
    const seen = new Set<number>();
    for (let b = 0; b < chart.bars.length; b++) {
      const sung: Placed[] = [];
      const rests: { beat: number; p: Piece }[] = [];
      for (const p of engraveBar(line, b, bpb)) {
        const beat = b * bpb + p.start;
        if (p.note < 0) rests.push({ beat, p });
        else {
          sung.push({ beat, p, note: p.note, first: !seen.has(p.note) });
          seen.add(p.note);
        }
      }
      // triplets are beamed as threes, everything else by the shared rule
      const beams = beamGroups(sung).filter(([i, j]) => !sung.slice(i, j).some((q) => q.p.triplet));
      for (let i = 0; i < sung.length; i++) {
        if (!sung[i].p.triplet) continue;
        let j = i;
        while (j < sung.length && sung[j].p.triplet && Math.floor(sung[j].beat + 1e-4) === Math.floor(sung[i].beat + 1e-4)) j++;
        if (j - i > 1) beams.push([i, j]);
        i = j - 1;
      }
      bars.push({ sung, rests, beams });
    }
    // sharps, flats and naturals: only where a note leaves the key, and once per bar
    const signs = new Map<number, string>();
    let bar = -1;
    let held = new Map<number, number>();
    notes.forEach((n, i) => {
      const b = Math.floor(n.start / bpb + 1e-6);
      if (b !== bar) {
        bar = b;
        held = new Map();
      }
      const alter = (n.name.slice(1).match(/#/g)?.length ?? 0) - (n.name.slice(1).match(/b/g)?.length ?? 0);
      if (alter !== (held.get(n.step) ?? signatureAlter(n.name[0], sig))) signs.set(i, alter > 1 ? 'accidentalDoubleSharp' : alter < -1 ? 'accidentalDoubleFlat' : alter > 0 ? 'accidentalSharp' : alter < 0 ? 'accidentalFlat' : 'accidentalNatural');
      held.set(n.step, alter);
    });
    const hi = Math.max(8, ...notes.map((n) => n.step));
    const lo = Math.min(0, ...notes.map((n) => n.step));
    const gaps = line.slice(1).map((n, i) => n.start - line[i].start).filter((g) => g > 1e-6);
    // the room round each note, and the room most notes have
    const room = line.map((_, i) => Math.min(1, i ? line[i].start - line[i - 1].start : 1, i < line.length - 1 ? line[i + 1].start - line[i].start : 1));
    const usual = [...room].sort((a, b) => b - a)[Math.floor(room.length * 0.35)] ?? 1;
    return { notes, bars, signs, hi, lo, room, usual, gap: Math.max(0.25, Math.min(1, ...gaps)), chords: laneChords(chart, def).filter((c, i, all) => !i || c.label !== all[i - 1].label || Math.floor(c.beat / bpb) !== Math.floor(all[i - 1].beat / bpb)) };
  }, [chart, line, def, clef, bpb, sig]);

  // ── How big: enough bars coming to read ahead, then as large as the screen allows ──
  const gutter = useMemo(() => signedStave(0, 100, 0, clef, sig, bpb).getNoteStartX() - 4, [clef, sig, bpb]);
  const tightest = Math.max(38, 23 / music.gap);
  const wanted = (box.w > box.h * 1.15 ? 15 : box.w > 700 ? 10 : 7) * more;
  const fw = (px: number, room = music.usual) => (showFingers ? Math.max(17, Math.min(40, room * px - 4)) : 0);
  const chordH = 26;
  const above = Math.max(20, (music.hi - 8) * 5 + 16);
  const below = Math.max(22, 14 - music.lo * 5);
  const top = chordH + above;
  const nameY = top + 40 + below + 11;
  const digitY = showNames ? nameY + 17 : nameY + 2;
  const fingerY = fingers ? digitY + 8 : showNames ? nameY + 7 : top + 40 + below;
  const heightFor = (px: number) => fingerY + (showFingers ? (fw(px) * 162) / 58 + 4 : 4);
  let px = tightest;
  let zoom = Math.min(box.w / (gutter + wanted * px), box.h / heightFor(px), 3.4);
  // room to spare sideways: spread the notes to fill it
  const spread = (box.w / zoom - gutter) / wanted;
  if (spread > px) {
    px = Math.min(spread, tightest * 1.7);
    zoom = Math.min(box.w / (gutter + wanted * px), box.h / heightFor(px), 3.4);
  }
  const fingerW = fw(px);
  const height = heightFor(px);
  const width = box.w / zoom;
  const nowX = gutter + 26;
  const ahead = (width - nowX) / px;

  useRoadDrag(wrap, { axis: 'x', lookahead: ahead, ppb: px * zoom, playing, getBeat, onScrub, onTap, onGrab });

  // Clef, key and time in a fixed gutter, drawn by the same engraver as the sheet music.
  useEffect(() => {
    const el = gutterEl.current;
    if (!el) return;
    el.innerHTML = '';
    const renderer = new Renderer(el, Renderer.Backends.SVG);
    renderer.resize(gutter + 4, height);
    signedStave(chordH, gutter + 30, above / 10, clef, sig, bpb).setContext(renderer.getContext()).draw();
  }, [gutter, height, above, clef, sig, bpb]);

  // Scroll on every animation frame without re-rendering React.
  const live = useRef({ getBeat, onNote, line, total, px, nowX });
  live.current = { getBeat, onNote, line, total, px, nowX };
  useEffect(() => {
    let raf = 0;
    let last = -2;
    let lastBeat = NaN;
    const frame = () => {
      const s = live.current;
      const beat = s.getBeat();
      const b = ((beat % s.total) + s.total) % s.total;
      scroller.current?.setAttribute('transform', `translate(${(s.nowX - b * s.px).toFixed(1)},0)`);
      const idx = beat < 0 ? -1 : noteAt(s.line, beat, s.total);
      if (idx !== last) {
        last = idx;
        setActive(idx);
        s.onNote(idx);
      }
      if (Math.floor(beat) !== lastBeat) {
        lastBeat = Math.floor(beat);
        setBeatTick(lastBeat);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Only the bars near the play line are drawn; near the end, the top of the tune is ready for going round.
  const here = ((getBeat() % total) + total) % total;
  const n = chart.bars.length;
  const span = Math.ceil(ahead / bpb) + 2;
  const from = Math.floor(here / bpb) - 1;
  const showBars = new Set<number>();
  for (let b = from; b <= from + span + 1; b++) showBars.add(b);
  if (from + 3 >= n) for (let b = -1; b <= span; b++) showBars.add(b);

  const yOf = (step: number) => top + 40 - step * 5;
  const inkOf = (i: number) => (help === 'plain' ? INK : music.notes[i].color);

  const drawBar = (abs: number) => {
    const b = ((abs % n) + n) % n;
    const shift = (abs - b) * bpb * px;
    const { sung, rests, beams } = music.bars[b];
    const beamAt = new Map<number, { up: boolean; at: (x: number) => number }>();
    const beamArt = beams.map(([i, j]) => {
      const g = sung.slice(i, j);
      const up = g.reduce((t, q) => t + music.notes[q.note].step, 0) / g.length < 4;
      const xs = g.map((q) => q.beat * px + (up ? HEAD - 0.7 : -HEAD + 0.7));
      const ys = g.map((q) => yOf(music.notes[q.note].step));
      const slope = Math.max(-7, Math.min(7, ys[ys.length - 1] - ys[0])) / Math.max(1, xs[xs.length - 1] - xs[0]);
      const off = up ? Math.min(...ys.map((y, k) => y - STEM - slope * (xs[k] - xs[0]))) : Math.max(...ys.map((y, k) => y + STEM - slope * (xs[k] - xs[0])));
      const at = (x: number) => off + slope * (x - xs[0]);
      g.forEach((_, k) => beamAt.set(i + k, { up, at }));
      const t = up ? 4.6 : -4.6;
      const bar = (x1: number, x2: number, d: number, k: string) => <path key={k} d={`M${x1} ${at(x1) + d}L${x2} ${at(x2) + d}L${x2} ${at(x2) + d + t}L${x1} ${at(x1) + d + t}Z`} fill={INK} />;
      const art = [bar(xs[0] - 0.7, xs[xs.length - 1] + 0.7, 0, 'b')];
      // the second beam, for sixteenths
      g.forEach((q, k) => {
        if (q.p.dur !== '16') return;
        const next = g[k + 1]?.p.dur === '16';
        const prev = g[k - 1]?.p.dur === '16';
        if (next) art.push(bar(xs[k], xs[k + 1], t * 1.6, `s${k}`));
        else if (!prev) art.push(k ? bar(xs[k] - 8, xs[k], t * 1.6, `s${k}`) : bar(xs[k], xs[k] + 8, t * 1.6, `s${k}`));
      });
      if (g[0].p.triplet) {
        const m = (xs[0] + xs[xs.length - 1]) / 2;
        art.push(
          <text key="3" x={m} y={at(m) + (up ? -4 : 13)} textAnchor="middle" className="rl-tup">
            3
          </text>,
        );
      }
      return <g key={i}>{art}</g>;
    });
    let lastFinger = -1e9;
    return (
      <g key={abs} transform={`translate(${shift},0)`}>
        <path d={`M${b * bpb * px - 13} ${top}V${top + 40}`} stroke={INK} strokeWidth={b === 0 ? 2.6 : 1.1} />
        <text x={b * bpb * px - 10} y={top - 5} className="rl-bar">
          {b + 1}
        </text>
        {music.chords
          .filter((c) => Math.floor(c.beat / bpb) === b)
          .map((c) => (
            <text key={c.beat} x={c.beat * px - HEAD} y={18} className="rl-chord">
              {c.label}
            </text>
          ))}
        {rests.map((r, i) => (
          <g key={`r${i}`} transform={`translate(${r.p.dur === 'w' ? (b * bpb + bpb / 2) * px - 13 : r.beat * px - 4},${yOf(r.p.dur === 'w' ? 6 : 4)})`} fill={INK} opacity={0.8}>
            <path d={glyph(REST[r.p.dur])} />
            {DOTTED.includes(r.p.dur) && <circle cx={15} cy={-5} r={1.8} />}
          </g>
        ))}
        {sung.map((q, i) => {
          const note = music.notes[q.note];
          const x = q.beat * px;
          const y = yOf(note.step);
          const beam = beamAt.get(i);
          const up = beam ? beam.up : note.step < 4;
          const sx = x + (up ? HEAD - 0.7 : -HEAD + 0.7);
          const tip = beam ? beam.at(sx) : y + (up ? -STEM : STEM);
          const on = light && abs === b && q.note === active;
          const col = inkOf(q.note);
          const ledgers = [];
          for (let s = -2; s >= note.step; s -= 2) ledgers.push(s);
          for (let s = 10; s <= note.step; s += 2) ledgers.push(s);
          const mine = Math.min(fingerW, fw(px, music.room[q.note]));
          const f = q.first && showFingers && x - lastFinger >= mine + 1 ? windFingerings(def.id, note.written + (def.fingerShift ?? 0), note.name)[0] : undefined;
          if (f) lastFinger = x;
          const flag = !beam && FLAGS[q.p.dur];
          const tieTo = x + DUR_BEATS[q.p.dur] * px * (q.p.triplet ? 2 / 3 : 1) - HEAD - 1;
          return (
            <g key={i} data-note={note.name}>
              {on && q.first && <rect x={x - Math.max(11, mine / 2 + 2)} y={nameY - 13} width={Math.max(22, mine + 4)} height={height - nameY + 13} rx={5} className="rl-now-box" />}
              {on && <circle cx={x} cy={y} r={12.5} className="rl-glow" />}
              {ledgers.map((s) => (
                <path key={s} d={`M${x - 11} ${yOf(s)}H${x + 11}`} stroke={INK} strokeWidth={1.1} />
              ))}
              {q.first && music.signs.has(q.note) && <path d={glyph(music.signs.get(q.note)!)} transform={`translate(${x - 18},${y})`} fill={col} />}
              {q.p.dur !== 'w' && <path d={`M${sx} ${y + (up ? -1.5 : 1.5)}V${tip}`} stroke={INK} strokeWidth={1.4} />}
              {flag && <path d={glyph(`${flag === 2 ? 'flag16th' : 'flag8th'}${up ? 'Up' : 'Down'}`)} transform={`translate(${sx - 0.6},${tip})`} fill={INK} />}
              <ellipse cx={x} cy={y} rx={q.p.dur === 'w' ? HEAD * 1.15 : HEAD} ry={4.5} transform={`rotate(${q.p.dur === 'w' ? 0 : -20} ${x} ${y})`} fill={OPEN.includes(q.p.dur) ? 'var(--paper)' : col} stroke={col} strokeWidth={OPEN.includes(q.p.dur) ? 2.3 : 0.6} />
              {DOTTED.includes(q.p.dur) && <circle cx={x + 11} cy={note.step % 2 === 0 ? y - 5 : y} r={1.8} fill={col} />}
              {q.p.tie && <path d={`M${x + 5} ${y + (up ? 7 : -7)}Q${(x + 5 + tieTo) / 2} ${y + (up ? 15 : -15)} ${tieTo} ${y + (up ? 7 : -7)}`} fill="none" stroke={INK} strokeWidth={1.4} />}
              {q.first && showNames && (
                <text x={x} y={nameY} textAnchor="middle" className="rl-name" fill={col}>
                  {pretty(note.name)}
                </text>
              )}
              {q.first && fingers?.[q.note] && (
                <g>
                  <circle cx={x} cy={digitY - 3.8} r={7} fill={INK} />
                  <text x={x} y={digitY} textAnchor="middle" className="rl-digit">
                    {fingers[q.note]}
                  </text>
                </g>
              )}
              {f && <WindDiagram fingering={f} width={mine} x={x - mine / 2} y={fingerY} />}
            </g>
          );
        })}
        {beamArt}
      </g>
    );
  };

  return (
    <div ref={wrap} className="reading-lane">
      <div className="rl-in" style={{ height: height * zoom }}>
        <svg width={box.w} height={height * zoom} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Music scrolling to the play line">
          <g>
            {[0, 1, 2, 3, 4].map((i) => (
              <path key={i} d={`M0 ${top + i * 10}H${width}`} stroke="#5d584c" strokeWidth={1} />
            ))}
          </g>
          <g ref={scroller}>{[...showBars].sort((a, b) => a - b).map(drawBar)}</g>
          <rect x={0} y={0} width={gutter} height={height} fill="var(--paper)" />
          {mark && <path d={`M${nowX} ${chordH - 2}V${showNames ? nameY - 14 : top + 40 + below - 4}`} className="rl-line" />}
        </svg>
        <div ref={gutterEl} className="lane-gutter" style={{ transform: `scale(${zoom})`, transformOrigin: '0 0' }} aria-hidden="true" />
      </div>
    </div>
  );
}

export const ReadingLane = memo(ReadingLaneImpl);
