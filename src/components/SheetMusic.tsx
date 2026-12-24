import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Accidental, Annotation, Beam, Dot, Formatter, Renderer, Stave, StaveConnector, StaveNote, StaveTie, Tuplet, Voice } from 'vexflow';
import { Note } from 'tonal';
import { InstrumentDef } from '../instruments/defs';
import { writtenContext } from '../instruments/transpose';
import { Chart } from '../theory/chart';
import { engraveBar, Piece } from '../theory/engrave';
import { octaveForSpelling, pretty } from '../theory/keys';
import { LineNote, noteAt } from '../theory/melody';
import { INK } from '../theme';
import { describeLine, NoteInfo } from './lineInfo';

interface Props {
  chart: Chart;
  /** Notes in sounding pitch. */
  line: LineNote[];
  def: InstrumentDef;
  /** Index of the note being played (-1 for none) and the current bar. */
  active: number;
  /** Light each note as it is played. */
  light?: boolean;
  bar: number;
  /** Keep the current system in view (used in the full-screen practice view). 'top' keeps the line being played first, with the lines to come below it. */
  follow: boolean | 'top';
  /** Draw a line that travels along the music with the note being played. */
  lineCursor?: boolean;
  /** Magnification (the full-screen view draws the music larger). */
  scale?: number;
  onPickBar: (bar: number) => void;
  /** Clef override (piano left hand alone reads bass clef). */
  clef?: 'treble' | 'bass';
  /** Piano finger numbers for `line`, and an optional left-hand line (grand staff) with its fingers. */
  fingers?: number[];
  lowLine?: LineNote[];
  lowFingers?: number[];
  /** Print each note's name above it (helps while key signatures are still sinking in). */
  names?: boolean;
  /** Plain printed music: black notes, no colours. */
  plain?: boolean;
  /** With `getBeat`, the line glides from note to note and bar to bar with the band, and `onNote` hears which note is on. */
  getBeat?: () => number;
  onNote?: (i: number) => void;
  /** False: nothing on the page moves but the page itself. */
  marks?: boolean;
}

const LEAD_IN = 62;
const LINE = '#5d584c';

/**
 * Conventional sheet music for the line in the lane: proper note values, beams,
 * rests, ties, key signatures and chord symbols, in the instrument's written
 * pitch, with noteheads in the same function colours as everywhere else.
 */
function SheetMusicImpl({ chart, line, def, active, bar, follow, lineCursor = false, scale = 1, onPickBar, clef, fingers, lowLine, lowFingers, names = false, plain = false, getBeat, onNote, marks = true, light = true }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [rects, setRects] = useState<{ x: number; y: number; w: number; h: number }[]>([]);
  const ids = useRef<string[][]>([]);
  const lit = useRef<Element[]>([]);
  const [linePos, setLinePos] = useState<{ x: number; bar: number } | null>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => setWidth(Math.max(260, (el.clientWidth - 4) / scale));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [scale]);

  const prepared = useMemo(() => {
    const info = describeLine(chart, line, def);
    const bars = chart.bars.map((_, b) => engraveBar(line, b, chart.beatsPerBar));
    const low = lowLine ? { info: describeLine(chart, lowLine, def), bars: chart.bars.map((_, b) => engraveBar(lowLine, b, chart.beatsPerBar)) } : null;
    const busiest = Math.max(1, ...bars.map((p) => p.length), ...(low ? low.bars.map((p) => p.length) : []));
    return { info, bars, low, busiest };
  }, [chart, line, lowLine, def]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    el.innerHTML = '';
    const { info, bars, low, busiest } = prepared;
    const topClef = clef ?? def.clef;
    const minBar = busiest > 12 ? 330 : busiest > 8 ? 270 : busiest > 4 ? 200 : 150;
    // A grand staff needs room on the left for its brace.
    const pad = low ? 16 : 0;
    const perRow = Math.max(1, Math.min(6, Math.floor((width - LEAD_IN - pad) / minBar)));
    const barW = (width - LEAD_IN - 2 - pad) / perRow;
    const rows = Math.ceil(bars.length / perRow);

    // Vertical room for ledger lines, from the extremes of each line.
    const room = (inf: NoteInfo[], c: 'treble' | 'bass') => {
      const bottom = c === 'treble' ? 30 : 18;
      const steps = inf.map((n) => octaveForSpelling(n.written, n.name) * 7 + 'CDEFGAB'.indexOf(Note.get(n.name).letter) - bottom);
      return { above: Math.max(0, (Math.max(8, ...steps) - 10) * 5) + (fingers ? 12 : 0) + (names ? 14 : 0), below: Math.max(0, -Math.min(0, ...steps) * 5 - 8) + (names && fingers ? 12 : 0) };
    };
    const up = room(info, topClef);
    const dn = low ? room(low.info, 'bass') : null;
    const upperH = 92 + up.above + up.below;
    const lowerH = dn ? 70 + dn.above + dn.below + (lowFingers ? 14 : 0) : 0;
    const sysH = upperH + lowerH + 26;

    const renderer = new Renderer(el, Renderer.Backends.SVG);
    renderer.resize(width, rows * sysH + 8);
    const ctx = renderer.getContext();
    ctx.setFillStyle(INK);
    ctx.setStrokeStyle(INK);

    const noteIds: string[][] = line.map(() => []);
    const geometry: { x: number; y: number; w: number; h: number }[] = [];
    let carry: { note: StaveNote; row: number } | null = null;
    let prevKey = '';

    /** Draw one bar of one line on a stave; returns its notes for ties. */
    const drawPart = (stave: Stave, pieces: Piece[], inf: NoteInfo[], c: 'treble' | 'bass', keySpec: string, b: number, opts: { src: LineNote[]; names?: boolean; chords: boolean; fingers?: number[]; ids?: string[][]; fingerPos: 'top' | 'bottom' }) => {
      const spans = chart.bars[b].spans;
      const labelled = new Set<number>();
      const notes = pieces.map((p) => {
        const rest = p.note < 0;
        const n = rest ? null : inf[p.note];
        const key = n ? `${Note.get(n.name).letter.toLowerCase()}${Note.get(n.name).acc}/${octaveForSpelling(n.written, n.name)}` : c === 'treble' ? 'b/4' : 'd/3';
        const sn = new StaveNote({ keys: [key], duration: `${p.dur}${rest ? 'r' : ''}`, clef: c });
        if (p.dur.endsWith('d')) Dot.buildAndAttach([sn], { all: true });
        if (n) {
          sn.setStyle({ fillStyle: n.color, strokeStyle: n.color });
          sn.setLedgerLineStyle({ strokeStyle: INK, fillStyle: INK });
          opts.ids?.[p.note].push(`vf-${sn.getAttribute('id')}`);
          // Finger number, only where the note starts (not on tied continuations).
          const f = opts.fingers?.[p.note];
          const startsHere = Math.abs((opts.src[p.note]?.start ?? -1) - (b * chart.beatsPerBar + p.start)) < 1e-4;
          if (opts.names && startsHere) {
            const na = new Annotation(pretty(n.name)).setFont('Arial', 9, 'bold').setVerticalJustification(Annotation.VerticalJustify.TOP);
            na.setStyle({ fillStyle: n.color, strokeStyle: n.color });
            sn.addModifier(na, 0);
          }
          if (f && startsHere) {
            const fa = new Annotation(String(f)).setFont('Arial', 10, 'bold').setVerticalJustification(opts.fingerPos === 'top' ? Annotation.VerticalJustify.TOP : Annotation.VerticalJustify.BOTTOM);
            fa.setStyle({ fillStyle: '#3b3a36', strokeStyle: '#3b3a36' });
            sn.addModifier(fa, 0);
          }
        }
        if (opts.chords) {
          // Chord symbol over the first note at or after each chord change.
          spans.forEach((s, si) => {
            if (!labelled.has(si) && p.start >= s.start - 1e-6) {
              labelled.add(si);
              const symbol = s.symbol ? pretty(writtenContext(def, chart.bars[b].key, s.symbol).symbol ?? s.symbol) : 'N.C.';
              const prevSame = si === 0 && b > 0 && chart.bars[b - 1].spans[chart.bars[b - 1].spans.length - 1].symbol === s.symbol && b % perRow !== 0;
              if (!prevSame) {
                const label = new Annotation(symbol).setFont('Arial', 11, 'bold').setVerticalJustification(Annotation.VerticalJustify.TOP);
                label.setStyle({ fillStyle: INK, strokeStyle: INK });
                sn.addModifier(label, 0);
              }
            }
          });
        }
        return sn;
      });
      const voice = new Voice({ num_beats: chart.beatsPerBar, beat_value: 4 }).setStrict(false);
      voice.addTickables(notes);
      Accidental.applyAccidentals([voice], keySpec);
      const tuplets: Tuplet[] = [];
      for (let i = 0; i + 2 < pieces.length; i++) {
        if (pieces[i].triplet && pieces[i + 1].triplet && pieces[i + 2].triplet && Math.floor(pieces[i].start + 1e-6) === Math.floor(pieces[i + 2].start + 1e-6)) {
          tuplets.push(new Tuplet([notes[i], notes[i + 1], notes[i + 2]], { num_notes: 3, notes_occupied: 2 }));
          i += 2;
        }
      }
      const beams = Beam.generateBeams(notes);
      const st = stave as Stave;
      new Formatter().joinVoices([voice]).format([voice], Math.max(60, st.getX() + st.getWidth() - st.getNoteStartX() - 14));
      voice.draw(ctx, stave);
      beams.forEach((bm) => bm.setContext(ctx).draw());
      tuplets.forEach((t) => t.setContext(ctx).draw());
      return notes;
    };

    bars.forEach((pieces: Piece[], b) => {
      const row = Math.floor(b / perRow);
      const col = b % perRow;
      const first = col === 0;
      const x = (first ? 0 : LEAD_IN + col * barW) + pad;
      const w = first ? LEAD_IN + barW : barW;
      const y = row * sysH + up.above;
      const wk = writtenContext(def, chart.bars[b].key, null).key;
      const keySpec = `${wk.tonic}${wk.mode === 'minor' ? 'm' : ''}`;
      const stave = new Stave(x, y, w, { fill_style: LINE });
      if (first) stave.addClef(topClef);
      if (first || keySpec !== prevKey) stave.addKeySignature(keySpec);
      if (b === 0) stave.addTimeSignature(`${chart.beatsPerBar}/4`);
      stave.setContext(ctx).draw();

      let lowStave: Stave | null = null;
      if (low && dn) {
        lowStave = new Stave(x, y + upperH - up.above + dn.above, w, { fill_style: LINE });
        if (first) lowStave.addClef('bass');
        if (first || keySpec !== prevKey) lowStave.addKeySignature(keySpec);
        if (b === 0) lowStave.addTimeSignature(`${chart.beatsPerBar}/4`);
        lowStave.setContext(ctx).draw();
        if (first) {
          new StaveConnector(stave, lowStave).setType(StaveConnector.type.BRACE).setContext(ctx).draw();
          new StaveConnector(stave, lowStave).setType(StaveConnector.type.SINGLE_LEFT).setContext(ctx).draw();
        }
        new StaveConnector(stave, lowStave).setType(StaveConnector.type.SINGLE_RIGHT).setContext(ctx).draw();
      }
      prevKey = keySpec;
      geometry.push({ x, y: y + 28, w, h: lowStave ? lowStave.getYForLine(4) - y - 18 : 74 + up.below });

      const notes = drawPart(stave, pieces, info, topClef, keySpec, b, { src: line, names, chords: true, fingers, ids: noteIds, fingerPos: names ? 'bottom' : 'top' });
      if (low && lowStave) {
        const lowNotes = drawPart(lowStave, low.bars[b], low.info, 'bass', keySpec, b, { src: lowLine ?? [], chords: false, fingers: lowFingers, fingerPos: 'bottom' });
        low.bars[b].forEach((p, i) => {
          if (p.tie && i + 1 < low.bars[b].length) new StaveTie({ first_note: lowNotes[i], last_note: lowNotes[i + 1], first_indices: [0], last_indices: [0] }).setContext(ctx).draw();
        });
      }

      pieces.forEach((p, i) => {
        if (carry && i === 0 && p.note >= 0) {
          const sameRow = carry.row === row;
          new StaveTie({ first_note: sameRow ? carry.note : null, last_note: notes[0], first_indices: [0], last_indices: [0] }).setContext(ctx).draw();
          carry = null;
        }
        if (!p.tie) return;
        if (i + 1 < pieces.length) new StaveTie({ first_note: notes[i], last_note: notes[i + 1], first_indices: [0], last_indices: [0] }).setContext(ctx).draw();
        else {
          carry = { note: notes[i], row };
          if ((b + 1) % perRow === 0) new StaveTie({ first_note: notes[i], last_note: null, first_indices: [0], last_indices: [0] }).setContext(ctx).draw();
        }
      });
      if (carry && !pieces[pieces.length - 1]?.tie) carry = null;
    });

    ids.current = noteIds;
    lit.current = [];
    setRects(geometry);
  }, [prepared, width, chart, line, lowLine, def, clef, fingers, lowFingers, names]);

  // Light the note being played, and keep its system in view.
  useEffect(() => {
    lit.current.forEach((e) => e.classList.remove('sheet-on'));
    lit.current = [];
    for (const id of ids.current[active] ?? []) {
      const e = host.current?.querySelector(`#${CSS.escape(id)}`);
      if (e) {
        if (light) e.classList.add('sheet-on');
        lit.current.push(e);
      }
    }
    // The travelling line sits on the note being played. Measured against the host's own width, so it is right at any zoom.
    const first = lit.current[0];
    const box = host.current?.getBoundingClientRect();
    if (lineCursor && first && box && box.width > 0 && line[active]) {
      const b = first.getBoundingClientRect();
      setLinePos({ x: (b.left + b.width / 2 - box.left) / (box.width / width), bar: Math.floor(line[active].start / chart.beatsPerBar + 1e-6) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, rects, light]);

  useEffect(() => {
    const el = wrap.current;
    const r = rects[bar];
    if (!follow || !el || !r) return;
    const top = r.y * scale;
    const bottom = (r.y + r.h) * scale;
    if (follow === 'top') {
      // the line being played stays first, so the next lines are always there to read ahead into
      // (leave room above the staff for its chord symbols, note names and any high notes)
      const want = Math.max(0, top - 72 * scale);
      if (Math.abs(el.scrollTop - want) > 6) el.scrollTo({ top: want, behavior: 'smooth' });
      return;
    }
    if (top - 40 < el.scrollTop || bottom + 40 > el.scrollTop + el.clientHeight) el.scrollTo({ top: Math.max(0, top - 50), behavior: 'smooth' });
  }, [bar, follow, rects, scale]);

  // The gliding line: every note's place on the page, joined up by the band's clock.
  const glider = useRef<HTMLDivElement>(null);
  const live = useRef({ getBeat, onNote });
  live.current = { getBeat, onNote };
  const gliding = !!getBeat;
  useEffect(() => {
    const box = host.current?.getBoundingClientRect();
    if (!gliding || !box || box.width <= 0 || !rects.length) return;
    const bpb = chart.beatsPerBar;
    const total = rects.length * bpb;
    const stops: { beat: number; x: number }[][] = rects.map((r, b) => [{ beat: b * bpb, x: r.x + (r.x < 20 ? LEAD_IN : 6) }]);
    line.forEach((n, i) => {
      const e = host.current?.querySelector(`#${CSS.escape(ids.current[i]?.[0] ?? '-')}`);
      const b = Math.floor(n.start / bpb + 1e-6);
      if (!e || !stops[b]) return;
      const q = e.getBoundingClientRect();
      const x = (q.left + q.width / 2 - box.left) / (box.width / width);
      if (n.start - b * bpb < 1e-3) stops[b] = [{ beat: n.start, x }];
      else stops[b].push({ beat: n.start, x });
    });
    stops.forEach((s, b) => s.push({ beat: (b + 1) * bpb, x: rects[b].x + rects[b].w }));
    let raf = 0;
    let was = -2;
    const frame = () => {
      const raw = live.current.getBeat?.() ?? 0;
      const beat = raw < 0 ? 0 : raw % total;
      const s = stops[Math.floor(beat / bpb)];
      const r = rects[Math.floor(beat / bpb)];
      const el = glider.current;
      if (s && r && el) {
        const k = Math.max(0, s.findIndex((q, i) => beat >= q.beat && beat < (s[i + 1]?.beat ?? Infinity)));
        const a = s[k];
        const z = s[Math.min(k + 1, s.length - 1)];
        el.style.transform = `translate(${(a.x + (z.beat > a.beat ? ((beat - a.beat) / (z.beat - a.beat)) * (z.x - a.x) : 0)).toFixed(1)}px, ${r.y - 8}px)`;
        el.style.height = `${r.h + 16}px`;
      }
      const at = raw < 0 ? -1 : noteAt(line, beat, total);
      if (at !== was) {
        was = at;
        live.current.onNote?.(at);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [gliding, rects, line, width, chart]);

  // With a mouse, press and drag the page about (a finger already scrolls it).
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let from: { x: number; y: number; l: number; t: number } | null = null;
    let moved = false;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button) return;
      from = { x: e.clientX, y: e.clientY, l: el.scrollLeft, t: el.scrollTop };
      moved = false;
    };
    const move = (e: PointerEvent) => {
      if (!from) return;
      if (!moved && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 6) return;
      moved = true;
      el.classList.add('held');
      el.scrollLeft = from.l - (e.clientX - from.x);
      el.scrollTop = from.t - (e.clientY - from.y);
    };
    const up = () => {
      from = null;
      el.classList.remove('held');
    };
    // letting go after a drag isn't a tap on a bar
    const click = (e: MouseEvent) => {
      if (moved) e.stopPropagation();
      moved = false;
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    el.addEventListener('click', click, true);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      el.removeEventListener('click', click, true);
    };
  }, []);

  const cursor = rects[bar];
  // Before the first note of a bar sounds (a rest, a held note), the line waits at the start of that bar.
  const lineBar = linePos && linePos.bar === bar ? rects[linePos.bar] : cursor;
  // (the first bar of each row starts after the clef and key signature)
  const lineX = linePos && linePos.bar === bar ? linePos.x : cursor ? cursor.x + (cursor.x < 20 ? LEAD_IN : 8) : 0;
  return (
    <div ref={wrap} className={`sheet${plain ? ' plain' : ''}${marks ? '' : ' still'}`}>
      <div className="sheet-inner" style={{ width, zoom: scale }}>
        {marks && cursor && <div className="sheet-cursor" style={{ left: cursor.x, top: cursor.y, width: cursor.w, height: cursor.h }} />}
        {marks && gliding && <div ref={glider} className="sheet-line gliding" />}
        {marks && lineCursor && !gliding && lineBar && <div className="sheet-line" style={{ left: lineX, top: lineBar.y - 8, height: lineBar.h + 16 }} />}
        <div ref={host} />
        {rects.map((r, i) => (
          <button key={i} className="sheet-bar" style={{ left: r.x, top: r.y, width: r.w, height: r.h }} onClick={() => onPickBar(i)} aria-label={`Go to bar ${i + 1}`} />
        ))}
      </div>
    </div>
  );
}

export const SheetMusic = memo(SheetMusicImpl);
