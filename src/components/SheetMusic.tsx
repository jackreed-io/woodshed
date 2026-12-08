import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Accidental, Annotation, Beam, Dot, Formatter, Renderer, Stave, StaveNote, StaveTie, Tuplet, Voice } from 'vexflow';
import { Note } from 'tonal';
import { InstrumentDef } from '../instruments/defs';
import { writtenContext } from '../instruments/transpose';
import { Chart } from '../theory/chart';
import { engraveBar, Piece } from '../theory/engrave';
import { octaveForSpelling, pretty } from '../theory/keys';
import { LineNote } from '../theory/melody';
import { INK } from '../theme';
import { describeLine } from './lineInfo';

interface Props {
  chart: Chart;
  /** Notes in sounding pitch. */
  line: LineNote[];
  def: InstrumentDef;
  /** Index of the note being played (-1 for none) and the current bar. */
  active: number;
  bar: number;
  /** Keep the current system in view (used in the full-screen practice view). */
  follow: boolean;
  /** Magnification (the full-screen view draws the music larger). */
  scale?: number;
  onPickBar: (bar: number) => void;
}

const LEAD_IN = 62;
const LINE = '#5d584c';

/**
 * Conventional sheet music for the line in the lane: proper note values, beams,
 * rests, ties, key signatures and chord symbols, in the instrument's written
 * pitch, with noteheads in the same function colours as everywhere else.
 */
function SheetMusicImpl({ chart, line, def, active, bar, follow, scale = 1, onPickBar }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [rects, setRects] = useState<{ x: number; y: number; w: number; h: number }[]>([]);
  const ids = useRef<string[][]>([]);
  const lit = useRef<Element[]>([]);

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
    const busiest = Math.max(1, ...bars.map((p) => p.length));
    return { info, bars, busiest };
  }, [chart, line, def]);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    el.innerHTML = '';
    const { info, bars, busiest } = prepared;
    const clef = def.clef;
    const minBar = busiest > 12 ? 330 : busiest > 8 ? 270 : busiest > 4 ? 200 : 150;
    const perRow = Math.max(1, Math.min(6, Math.floor((width - LEAD_IN) / minBar)));
    const barW = (width - LEAD_IN - 2) / perRow;
    const rows = Math.ceil(bars.length / perRow);

    // Vertical room for ledger lines, from the extremes of the line.
    const bottom = clef === 'treble' ? 30 : 18;
    const steps = info.map((n) => octaveForSpelling(n.written, n.name) * 7 + 'CDEFGAB'.indexOf(Note.get(n.name).letter) - bottom);
    const above = Math.max(0, (Math.max(8, ...steps) - 10) * 5);
    const below = Math.max(0, -Math.min(0, ...steps) * 5 - 8);
    const sysH = 118 + above + below;

    const renderer = new Renderer(el, Renderer.Backends.SVG);
    renderer.resize(width, rows * sysH + 8);
    const ctx = renderer.getContext();
    ctx.setFillStyle(INK);
    ctx.setStrokeStyle(INK);

    const noteIds: string[][] = line.map(() => []);
    const geometry: { x: number; y: number; w: number; h: number }[] = [];
    let carry: { note: StaveNote; row: number } | null = null;
    let prevKey = '';

    bars.forEach((pieces: Piece[], b) => {
      const row = Math.floor(b / perRow);
      const col = b % perRow;
      const first = col === 0;
      const x = first ? 0 : LEAD_IN + col * barW;
      const w = first ? LEAD_IN + barW : barW;
      const y = row * sysH + above;
      const wk = writtenContext(def, chart.bars[b].key, null).key;
      const keySpec = `${wk.tonic}${wk.mode === 'minor' ? 'm' : ''}`;
      const stave = new Stave(x, y, w, { fill_style: LINE });
      if (first) stave.addClef(clef);
      if (first || keySpec !== prevKey) stave.addKeySignature(keySpec);
      if (b === 0) stave.addTimeSignature(`${chart.beatsPerBar}/4`);
      prevKey = keySpec;
      stave.setContext(ctx).draw();
      geometry.push({ x, y: y + 28, w, h: 74 + below });

      const spans = chart.bars[b].spans;
      const labelled = new Set<number>();
      const notes = pieces.map((p) => {
        const rest = p.note < 0;
        const n = rest ? null : info[p.note];
        const key = n ? `${Note.get(n.name).letter.toLowerCase()}${Note.get(n.name).acc}/${octaveForSpelling(n.written, n.name)}` : clef === 'treble' ? 'b/4' : 'd/3';
        const sn = new StaveNote({ keys: [key], duration: `${p.dur}${rest ? 'r' : ''}`, clef });
        if (p.dur.endsWith('d')) Dot.buildAndAttach([sn], { all: true });
        if (n) {
          sn.setStyle({ fillStyle: n.color, strokeStyle: n.color });
          sn.setLedgerLineStyle({ strokeStyle: INK, fillStyle: INK });
          noteIds[p.note].push(`vf-${sn.getAttribute('id')}`);
        }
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
      new Formatter().joinVoices([voice]).format([voice], Math.max(60, x + w - stave.getNoteStartX() - 14));
      voice.draw(ctx, stave);
      beams.forEach((bm) => bm.setContext(ctx).draw());
      tuplets.forEach((t) => t.setContext(ctx).draw());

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
  }, [prepared, width, chart, line, def]);

  // Light the note being played, and keep its system in view.
  useEffect(() => {
    lit.current.forEach((e) => e.classList.remove('sheet-on'));
    lit.current = [];
    for (const id of ids.current[active] ?? []) {
      const e = host.current?.querySelector(`#${CSS.escape(id)}`);
      if (e) {
        e.classList.add('sheet-on');
        lit.current.push(e);
      }
    }
  }, [active, rects]);

  useEffect(() => {
    const el = wrap.current;
    const r = rects[bar];
    if (!follow || !el || !r) return;
    const top = r.y * scale;
    const bottom = (r.y + r.h) * scale;
    if (top - 40 < el.scrollTop || bottom + 40 > el.scrollTop + el.clientHeight) el.scrollTo({ top: Math.max(0, top - 50), behavior: 'smooth' });
  }, [bar, follow, rects, scale]);

  const cursor = rects[bar];
  return (
    <div ref={wrap} className="sheet">
      <div className="sheet-inner" style={{ width, zoom: scale }}>
        {cursor && <div className="sheet-cursor" style={{ left: cursor.x, top: cursor.y, width: cursor.w, height: cursor.h }} />}
        <div ref={host} />
        {rects.map((r, i) => (
          <button key={i} className="sheet-bar" style={{ left: r.x, top: r.y, width: r.w, height: r.h }} onClick={() => onPickBar(i)} aria-label={`Go to bar ${i + 1}`} />
        ))}
      </div>
    </div>
  );
}

export const SheetMusic = memo(SheetMusicImpl);
