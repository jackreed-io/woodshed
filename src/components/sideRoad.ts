import { Note } from 'tonal';
import { CanvasContext, Glyph } from 'vexflow';
import { beamGroups, Dur, DUR_BEATS, engraveBar, Piece } from '../theory/engrave';
import { mod12, pretty, signatureAlter } from '../theory/keys';
import { DegreeSpec } from '../theory/voicings';
import { chordHue, ColourMode, degreeName, FONT, HighwayEvent, hslx, MarkMode, NameMode, noteHue, RoadNote } from './highway';

/**
 * The night road turned on its side, for instruments that play one note at a
 * time. Pitch runs up the screen (low notes at the bottom, high at the top), a
 * ladder of every note stands on the left, and the music scrolls in from the
 * right and is played as it reaches the ladder. Going up the instrument is going
 * up the screen. Notes can be drawn as bars in lanes, or as noteheads on a real
 * five-line staff.
 */

export interface SideRoadOptions {
  now: number;
  events: HighwayEvent[];
  beatsPerBar: number;
  /** Written MIDI range of the ladder. */
  low: number;
  high: number;
  notation: 'boxes' | 'staff';
  /**
   * 'scroll': the music moves and is played as it reaches the ladder.
   * 'page': the music stays still, a page at a time, and a line moves across it
   * (the next bar is shown faintly at the right edge, to read ahead into).
   * Not offered in the app since v0.20: the Sheet view (real notation) replaced it.
   */
  motion?: 'scroll' | 'page';
  /** Beats of music visible to the right of the play line. */
  ahead?: number;
  marks?: MarkMode;
  colour?: ColourMode;
  /** Jobs kept in colour (the rest a quiet grey); null = all. */
  focus?: DegreeSpec[] | null;
  /** Name 9, 11, 13 as 2, 4, 6. */
  steps?: boolean;
  chordNames?: NameMode;
  /** Key signature on the staff: sharps positive, flats negative (see keySignature). Notes then only show a sharp, flat or natural when they leave the key, as in printed music. */
  keySig?: number;
  /** A dashed line and label between two notes (the clarinet's break). */
  marker?: { above: number; label: string };
}

const frac = (v: number) => v - Math.floor(v);
const LETTERS = 'CDEFGAB';
const NATURAL_PC = [0, 2, 4, 5, 7, 9, 11];
const isNatural = (m: number) => NATURAL_PC.includes(mod12(m));

/** Staff position of a spelled note: one step per letter name (C4 = 28, D4 = 29 …). */
export function staffStep(midi: number, name: string): number {
  const letter = Math.max(0, LETTERS.indexOf(name[0]));
  const shift = (name.match(/[♯#]/g)?.length ?? 0) - (name.match(/[♭b]/g)?.length ?? 0);
  const natural = midi - shift;
  return letter + 7 * (Math.floor(natural / 12) - 1);
}
/**
 * Which notes need a sharp, flat or natural written in front of them: those that differ from the key
 * signature, or from an earlier accidental on the same line or space in the same bar (it lasts to the bar line).
 */
export function staffAccidentals(events: HighwayEvent[], beatsPerBar: number, sig: number): Map<RoadNote, string> {
  const out = new Map<RoadNote, string>();
  const sorted = events.filter((e) => e.plan.voicing.notes.length).sort((x, y) => x.start - y.start);
  let bar = NaN;
  let held = new Map<number, number>();
  for (const e of sorted) {
    const b = Math.floor(e.start / beatsPerBar + 1e-6);
    if (b !== bar) {
      bar = b;
      held = new Map();
    }
    for (const n of e.plan.voicing.notes) {
      const name = n.name ?? flatName(n.midi);
      const alter = (name.match(/[♯#]/g)?.length ?? 0) - (name.match(/[♭b]/g)?.length ?? 0);
      const step = staffStep(n.midi, name);
      const expect = held.has(step) ? held.get(step)! : signatureAlter(name[0], sig);
      if (alter !== expect) out.set(n, alter === 0 ? '♮' : alter > 0 ? '♯'.repeat(alter) : '♭'.repeat(-alter));
      held.set(step, alter);
    }
  }
  return out;
}
const flatName = (m: number) => pretty(Note.pitchClass(Note.fromMidi(m)));
const sharpName = (m: number) => pretty(Note.pitchClass(Note.fromMidiSharps(m)));
/** The five lines of the treble staff: E4 G4 B4 D5 F5. */
const STAFF_LINES = [30, 32, 34, 36, 38];


export function drawSideRoad(ctx: CanvasRenderingContext2D, W: number, H: number, o: SideRoadOptions) {
  const now = o.now;
  const staff = o.notation === 'staff';
  const marks = o.marks ?? 'names';
  const byJob = o.colour === 'job';
  const hueOf = (rootPc: number, spec: DegreeSpec) => noteHue(byJob, rootPc, spec, o.focus);
  const hsl = hslx;
  const dg = (d: string) => degreeName(d, o.steps);
  const small = W < 700;
  const page = o.motion === 'page';

  // ── geometry ──────────────────────────────────────────────────────────
  const railW = small ? 46 : 72;
  const topPad = small ? 62 : 74; // room for the chord names travelling along the top
  const botPad = 10;
  // rows: one per semitone (boxes), or one per staff step (staff)
  // the staff always shows all five of its lines, whatever stretch of the instrument the music uses
  // black keys on the ladder are named the way the key writes them: F♯ in D, not G♭
  const nameOf = (o.keySig ?? 0) > 0 ? sharpName : flatName;
  const loStep = Math.min(staffStep(o.low, nameOf(o.low)) - 1, STAFF_LINES[0] - 1);
  const hiStep = Math.max(staffStep(o.high, nameOf(o.high)) + 1, STAFF_LINES[4] + 1);
  const rows = staff ? hiStep - loStep + 1 : o.high - o.low + 1;
  // On a staff, a line and the next space are one step apart; keep them close enough to read as a staff.
  const rowH = Math.min((H - topPad - botPad) / rows, staff ? (small ? 15 : 26) : Infinity);
  const slack = H - topPad - botPad - rowH * rows;
  // On a staff, a treble clef sits between the ladder and the play line (so notes never pass under it).
  const space = 2 * rowH;
  const clefScale = staff ? Math.min(1, (small ? 40 : 70) / (2.7 * space)) : 0;
  const sig = staff ? Math.max(-7, Math.min(7, Math.round(o.keySig ?? 0))) : 0;
  const sigStep = space * clefScale * 0.95;
  const clefW = staff ? 2.7 * space * clefScale + 8 + (sig ? Math.abs(sig) * sigStep + 6 : 0) : 0;
  const playX = railW + 8 + clefW;
  // On a staff, quick notes need room to be read: when the line has notes shorter than a beat, show fewer beats.
  let gap = 1;
  if (staff) {
    const starts = [...new Set(o.events.filter((e) => e.label === null && e.plan.voicing.notes.length > 0).map((e) => e.start))].sort((x, y) => x - y);
    for (let i = 1; i < starts.length; i++) if (starts[i] - starts[i - 1] > 0.05) gap = Math.min(gap, starts[i] - starts[i - 1]);
    gap = Math.max(0.25, gap);
  }
  const ahead = o.ahead ?? (small ? 5 : 9) * (staff && !page ? Math.max(0.62, 0.4 + 0.6 * gap) : 1);
  // A page is whole bars, plus a peek at what follows it.
  const pageLen = page ? Math.max(1, Math.floor(ahead / o.beatsPerBar)) * o.beatsPerBar : 0;
  const peek = page ? Math.max(1, Math.min(o.beatsPerBar, ahead - pageLen)) : 0;
  const shown = page ? pageLen + peek : ahead;
  const lead = page ? (small ? 16 : 26) : 0; // room for the first note of a page and its sharp or flat
  const pageStart = page ? Math.floor(Math.max(0, now) / pageLen) * pageLen : now;
  const pageEnd = pageStart + pageLen;
  const ppb = (W - playX - 6 - lead) / shown;
  const rowOfMidi = (m: number) => m - o.low;
  const rowOfNote = (n: { midi: number; name?: string }) => (staff ? staffStep(n.midi, n.name ?? nameOf(n.midi)) - loStep : rowOfMidi(n.midi));
  const yOfRow = (r: number) => H - botPad - slack / 2 - (r + 0.5) * rowH;
  const xOf = (beat: number) => playX + lead + (beat - pageStart) * ppb;

  // ── night sky ─────────────────────────────────────────────────────────
  const sky = ctx.createLinearGradient(0, 0, W, 0);
  sky.addColorStop(0, '#12173f');
  sky.addColorStop(0.45, '#080b22');
  sky.addColorStop(1, '#03040b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 80; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.1 + frac(i * 0.618) * 0.35})`;
    ctx.fillRect(W * 0.35 + frac(Math.sin(i * 12.9898) * 43758.5453) * W * 0.65, frac(Math.sin(i * 78.233) * 12345.678) * H, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1);
  }
  const fadeRight = (near: string, far: string) => {
    const g = ctx.createLinearGradient(playX, 0, W, 0);
    g.addColorStop(0, near);
    g.addColorStop(1, far);
    return g;
  };

  // ── lanes ─────────────────────────────────────────────────────────────
  if (staff) {
    ctx.fillStyle = fadeRight('rgba(30, 34, 92, 0.55)', 'rgba(10, 12, 34, 0.1)');
    ctx.fillRect(playX, topPad, W - playX, H - topPad - botPad);
    for (const st of STAFF_LINES) {
      if (st < loStep || st > hiStep) continue;
      ctx.strokeStyle = fadeRight('rgba(240, 237, 255, 1)', 'rgba(240, 237, 255, 0.62)');
      ctx.lineWidth = small ? 1.8 : 2.2;
      ctx.beginPath();
      ctx.moveTo(playX, yOfRow(st - loStep));
      ctx.lineTo(W, yOfRow(st - loStep));
      ctx.stroke();
    }
    // the staff continues under the clef, and the clef curls round the G line
    ctx.strokeStyle = 'rgba(240, 237, 255, 0.85)';
    ctx.lineWidth = small ? 1.4 : 1.8;
    for (const st of STAFF_LINES) {
      ctx.beginPath();
      ctx.moveTo(railW + 4, yOfRow(st - loStep));
      ctx.lineTo(playX, yOfRow(st - loStep));
      ctx.stroke();
    }
    try {
      ctx.save();
      ctx.fillStyle = 'rgba(240, 237, 255, 0.95)';
      const vf = new CanvasContext(ctx);
      vf.setFillStyle('rgba(240, 237, 255, 0.95)');
      // VexFlow draws its glyphs at 39 points for a 10px staff space
      const pt = 39 * (space / 10) * clefScale;
      Glyph.renderGlyph(vf, railW + 6, yOfRow(32 - loStep), pt, 'gClef', { category: 'clef' });
      // the key signature, in the usual order and places on the treble staff
      const SHARP_STEPS = [38, 35, 39, 36, 33, 37, 34];
      const FLAT_STEPS = [34, 37, 33, 36, 32, 35, 31];
      for (let i = 0; i < Math.abs(sig); i++) {
        const st = sig > 0 ? SHARP_STEPS[i] : FLAT_STEPS[i];
        Glyph.renderGlyph(vf, railW + 6 + 2.7 * space * clefScale + 4 + i * sigStep, yOfRow(st - loStep), pt, sig > 0 ? 'accidentalSharp' : 'accidentalFlat');
      }
      ctx.restore();
    } catch {
      ctx.restore();
    }
  } else {
    for (let m = o.low; m <= o.high; m++) {
      const y = yOfRow(rowOfMidi(m));
      ctx.fillStyle = isNatural(m) ? fadeRight('rgba(186, 194, 250, 0.2)', 'rgba(150, 160, 235, 0.02)') : fadeRight('rgba(3, 4, 16, 0.85)', 'rgba(3, 4, 16, 0.2)');
      ctx.fillRect(playX, y - rowH / 2, W - playX, rowH);
      ctx.strokeStyle = fadeRight(`rgba(6, 8, 30, ${mod12(m) === 0 ? 0.9 : 0.45})`, 'rgba(6, 8, 30, 0)');
      ctx.lineWidth = mod12(m) === 0 ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(playX, y + rowH / 2);
      ctx.lineTo(W, y + rowH / 2);
      ctx.stroke();
    }
  }
  if (o.marker && o.marker.above >= o.low && o.marker.above < o.high) {
    const r = staff ? staffStep(o.marker.above, nameOf(o.marker.above)) - loStep : rowOfMidi(o.marker.above);
    const y = yOfRow(r) - rowH / 2;
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(242, 184, 75, 0.6)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(playX, y);
    ctx.lineTo(W, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `700 10px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(242, 184, 75, 0.85)';
    ctx.fillText(o.marker.label, W - 8, y - 4);
  }
  // beats and bar lines
  for (let b = Math.ceil(pageStart - 1e-6); b < pageStart + shown + (page ? 0.01 : 1); b++) {
    const x = xOf(b);
    const bar = ((b % o.beatsPerBar) + o.beatsPerBar) % o.beatsPerBar === 0;
    ctx.strokeStyle = `rgba(190, 200, 255, ${bar ? 0.42 : 0.1})`;
    ctx.lineWidth = bar ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(x, topPad);
    ctx.lineTo(x, H - botPad);
    ctx.stroke();
  }

  const visible = o.events.filter((e) => (page ? e.end > pageStart + 1e-6 && e.start < pageStart + shown : e.end > now && e.start - now < ahead + 1)).sort((a, b) => a.start - b.start);
  const current = visible.filter((e) => e.start <= now && e.end > now);
  const next = visible.find((e) => e.start > now && e.plan.voicing.notes.length > 0);

  // ── chord names travel along the top, like on a lead sheet ────────────
  if ((o.chordNames ?? 'road') !== 'off') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(playX - 2, 0, W, topPad);
    ctx.clip();
    for (const e of visible) {
      if (e.label === null) continue;
      const playing = e.start <= now && e.end > now;
      const gone = e.end <= now;
      const size = small ? 22 : 30;
      ctx.font = `800 ${size}px ${FONT}`;
      ctx.textAlign = 'left';
      const text = pretty(e.label ?? e.plan.symbol);
      // the chord being played stays pinned at the play line until the next one pushes it out
      let tw = ctx.measureText(text).width;
      // a short chord gets a smaller name, so the whole of it can be read
      const fit = Math.max(0.6, Math.min(1, (xOf(e.end) - xOf(e.start) - 18) / tw));
      if (fit < 1) {
        ctx.font = `800 ${size * fit}px ${FONT}`;
        tw *= fit;
      }
      const x = page ? xOf(Math.max(e.start, pageStart)) + 8 : playing ? Math.min(playX + 8, xOf(e.end) - tw - 8) : xOf(e.start) + 8;
      const na = playing ? 1 : gone ? 0.4 : e.start >= pageEnd && page ? 0.45 : 0.75;
      ctx.fillStyle = byJob ? `rgba(236, 234, 255, ${na})` : `hsla(${chordHue(e.plan.chord.rootPc)}, 100%, 78%, ${na})`;
      ctx.fillText(text, x, topPad - 14);
      if (page ? e.start > pageStart + 1e-6 : !playing) {
        ctx.strokeStyle = 'rgba(190, 200, 255, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(xOf(e.start), topPad - 40);
        ctx.lineTo(xOf(e.start), topPad);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ── notes ─────────────────────────────────────────────────────────────
  // Which notes need a sharp, flat or natural written in front: those that differ from the key signature,
  // or from an earlier accidental on the same line or space in the same bar (it lasts to the bar line).
  const accOf = staff ? staffAccidentals(o.events, o.beatsPerBar, sig) : new Map<RoadNote, string>();
  // ── real note values ──────────────────────────────────────────────────
  // When the staff carries one line of music (a tune, a scale, an Echo phrase), engrave it like the sheet view:
  // note values with stems, flags and dots, ties across beats and bar lines, and rests in the gaps.
  const sung = o.events.filter((e) => e.plan.voicing.notes.length).sort((a, b) => a.start - b.start);
  const melodic = staff && sung.length > 0 && sung.every((e, i) => e.plan.voicing.notes.length === 1 && (i === 0 || e.start >= sung[i - 1].end - 1e-3));
  const piecesOf = new Map<HighwayEvent, { beat: number; p: Piece }[]>();
  const rests: { beat: number; p: Piece }[] = [];
  if (melodic) {
    const line = sung.map((e) => ({ start: e.start, beats: e.end - e.start, midi: e.plan.voicing.notes[0].midi }));
    const beatAt = (x: number) => pageStart + (x - playX - lead) / ppb;
    const lastBar = Math.floor((sung[sung.length - 1].end - 1e-3) / o.beatsPerBar);
    const b0 = Math.max(0, Math.floor(beatAt(playX) / o.beatsPerBar));
    const b1 = Math.min(lastBar, Math.floor(beatAt(W) / o.beatsPerBar));
    for (let b = b0; b <= b1; b++) {
      for (const p of engraveBar(line, b, o.beatsPerBar)) {
        const beat = b * o.beatsPerBar + p.start;
        if (p.note < 0) rests.push({ beat, p });
        else {
          const e = sung[p.note];
          if (!piecesOf.has(e)) piecesOf.set(e, []);
          piecesOf.get(e)!.push({ beat, p });
        }
      }
    }
  }
  const headRx = Math.min(rowH * 0.92 * 1.3, Math.max(7, (gap * ppb - (small ? 10 : 14)) / 2));
  const headRy = headRx / 1.3;
  // how big the music font's glyphs (rests, flags) are drawn: in step with the noteheads, not the staff
  const inkScale = Math.min(1, (headRy * 0.82 * 2) / space);
  // Beams: eighths and sixteenths in the same beat are joined, as in printed music.
  type Beam = { up: boolean; xA: number; xB: number; at: (x: number) => number };
  const beamOf = new Map<Piece, Beam>();
  const beams: { beam: Beam; members: { p: Piece; x: number }[] }[] = [];
  if (melodic) {
    const all = [...piecesOf.entries()]
      .flatMap(([e, ps]) => ps.map((q) => ({ ...q, step: staffStep(e.plan.voicing.notes[0].midi, e.plan.voicing.notes[0].name ?? nameOf(e.plan.voicing.notes[0].midi)) })))
      .sort((a, b) => a.beat - b.beat);
    for (const [i, j] of beamGroups(all)) {
      {
        const g = all.slice(i, j);
        const up = g.reduce((s, q) => s + q.step, 0) / g.length < 34;
        const stem = Math.min(2.9 * space, headRy * 6.5);
        const xs = g.map((q) => xOf(q.beat) + headRx + (up ? 1 : -1) * headRx * 0.86);
        const ys = g.map((q) => yOfRow(q.step - loStep));
        const slope = Math.max(-space * 0.5, Math.min(space * 0.5, ys[ys.length - 1] - ys[0])) / Math.max(1, xs[xs.length - 1] - xs[0]);
        // put the beam where every stem is at least a full stem long
        let off = up ? Infinity : -Infinity;
        g.forEach((_, k) => {
          const want = up ? ys[k] - stem : ys[k] + stem;
          const along = slope * (xs[k] - xs[0]);
          off = up ? Math.min(off, want - along) : Math.max(off, want - along);
        });
        const at = (x: number) => off + slope * (x - xs[0]);
        const beam: Beam = { up, xA: xs[0], xB: xs[xs.length - 1], at };
        g.forEach((q) => beamOf.set(q.p, beam));
        beams.push({ beam, members: g.map((q, k) => ({ p: q.p, x: xs[k] })) });
      }
    }
  }
  const OPEN: Dur[] = ['w', 'h', 'hd'];
  const FLAGS: Partial<Record<Dur, number>> = { '8': 1, '8d': 1, '16': 2 };
  const DOTTED: Dur[] = ['hd', 'qd', '8d'];
  const glyphPt = 39 * (space / 10);
  /** One engraved note: head (open for halves and wholes), stem, flags, dot. Returns where the head sits. */
  const drawValue = (cx: number, y: number, step: number, rx: number, ry: number, dur: Dur, fill: string, alpha: number, glow: string | null, triplet: boolean, beam?: Beam) => {
    const up = beam ? beam.up : step < 34;
    const stemX = up ? cx + rx * 0.86 : cx - rx * 0.86;
    const stem = Math.min(2.9 * space, ry * 6.5);
    const tip = beam ? beam.at(stemX) : up ? y - stem : y + stem;
    ctx.save();
    if (glow) {
      ctx.shadowColor = glow;
      ctx.shadowBlur = 16;
    }
    ctx.beginPath();
    if (dur === 'w') ctx.ellipse(cx, y, rx * 1.12, ry * 0.86, 0, 0, Math.PI * 2);
    else ctx.ellipse(cx, y, rx, ry * 0.82, -0.32, 0, Math.PI * 2);
    if (OPEN.includes(dur)) {
      ctx.fillStyle = `rgba(8, 9, 30, ${0.85 * alpha})`;
      ctx.fill();
      ctx.lineWidth = Math.max(2.4, ry * 0.42);
      ctx.strokeStyle = fill;
      ctx.stroke();
    } else {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = fill;
    ctx.lineCap = 'round';
    if (dur !== 'w') {
      ctx.lineWidth = small ? 1.8 : 2.2;
      ctx.beginPath();
      ctx.moveTo(stemX, y + (up ? -ry * 0.2 : ry * 0.2));
      ctx.lineTo(stemX, tip);
      ctx.stroke();
    }
    if (!beam && FLAGS[dur]) {
      // a lone eighth or sixteenth gets its flag from the music font
      try {
        const vf = new CanvasContext(ctx);
        ctx.fillStyle = fill;
        vf.setFillStyle(fill);
        const code = (FLAGS[dur] === 2 ? 'flag16th' : 'flag8th') + (up ? 'Up' : 'Down');
        Glyph.renderGlyph(vf, stemX - 1, tip, glyphPt * inkScale, code);
      } catch {
        /* no flag */
      }
    }
    if (DOTTED.includes(dur)) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(cx + rx * 1.55, STAFF_LINES.includes(step) || step % 2 === 0 ? y - rowH : y, Math.max(2.2, rx * 0.2), 0, Math.PI * 2);
      ctx.fill();
    }
    if (triplet) {
      ctx.font = `700 ${small ? 10 : 12}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(230, 226, 255, ${0.8 * alpha})`;
      ctx.fillText('3', stemX, up ? tip - 4 : tip + 12);
    }
    ctx.lineCap = 'butt';
    return up;
  };
  // rests sit on the staff, in light ink; ones already past are dim
  if (rests.length) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(playX, 0, W - playX, H);
    ctx.clip();
    try {
      const vf = new CanvasContext(ctx);
      for (const r of rests) {
        const x = xOf(r.beat) + 2;
        if (x > W || x < playX - 20) continue;
        const past = r.beat + DUR_BEATS[r.p.dur] <= now;
        const ink = `rgba(232, 228, 255, ${past ? 0.3 : 0.9})`;
        ctx.fillStyle = ink;
        vf.setFillStyle(ink);
        const code = { w: 'restWhole', h: 'restHalf', hd: 'restHalf', q: 'restQuarter', qd: 'restQuarter', '8': 'rest8th', '8d': 'rest8th', '16': 'rest16th' }[r.p.dur];
        // a whole rest hangs from the fourth line, the others sit round the middle line
        const ry = yOfRow((r.p.dur === 'w' ? 36 : 34) - loStep);
        Glyph.renderGlyph(vf, x, ry, glyphPt * inkScale * 0.8, code);
        if (DOTTED.includes(r.p.dur)) {
          ctx.beginPath();
          ctx.arc(x + headRx * 2.4, yOfRow(35 - loStep), Math.max(2, headRy * 0.2), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } catch {
      /* a missing glyph only costs the rest */
    }
    ctx.restore();
  }
  const textOf = (n: RoadNote) => (marks === 'degrees' ? dg(n.degree) : marks === 'shapes' || marks === 'none' ? '' : (n.name ?? nameOf(n.midi)));
  ctx.save();
  ctx.beginPath();
  ctx.rect(playX, 0, W - playX, H);
  ctx.clip();
  for (const e of [...visible].reverse()) {
    const hueRoot = e.plan.chord.rootPc;
    const playing = e.start <= now && e.end > now;
    const isNext = e === next;
    // on a page: what has been played fades, and the peek at the next page is faint until it is turned to
    const fade = e.fade ?? 1;
    const alpha = (playing ? 1 : e.end <= now ? 0.32 : page && e.start >= pageEnd - 1e-6 ? 0.42 : isNext ? 0.95 : 0.78) * Math.max(fade, 0);
    if (fade <= 0 && e.plan.voicing.notes.length) {
      // from memory: when to play shows, what to play does not
      const x0 = xOf(e.start);
      const x1 = Math.max(x0 + 26, xOf(e.end) - 3);
      const h = small ? 30 : 40;
      const y = (topPad + (H - botPad)) / 2 - h / 2;
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = playing ? 2.5 : 1.6;
      ctx.strokeStyle = playing ? 'rgba(255, 224, 150, 0.95)' : 'rgba(220, 214, 255, 0.55)';
      ctx.fillStyle = playing ? 'rgba(255, 224, 150, 0.16)' : 'rgba(220, 214, 255, 0.05)';
      ctx.beginPath();
      ctx.roundRect(x0, y, x1 - x0, h, 9);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = `800 ${small ? 16 : 20}px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = playing ? 'rgba(255, 224, 150, 1)' : 'rgba(220, 214, 255, 0.7)';
      ctx.fillText('?', x0 + 9, y + h / 2);
      ctx.textBaseline = 'alphabetic';
      ctx.restore();
      continue;
    }
    for (const n of e.plan.voicing.notes) {
      const hue = hueOf(hueRoot, n.spec);
      const y = yOfRow(rowOfNote(n));
      const x0 = xOf(page ? Math.max(e.start, pageStart) : e.start);
      const x1 = xOf(e.end) - 3;
      const root = n.spec === '1';
      const text = textOf(n);
      if (staff) {
        // a notehead with a tail for how long it lasts
        // noteheads never touch: the quickest notes of the line set how wide a head can be
        const rx = Math.min(rowH * 0.92 * 1.3, Math.max(7, (gap * ppb - (small ? 10 : 14)) / 2));
        const ry = rx / 1.3;
        const engraved = piecesOf.get(e);
        if (!engraved) {
          ctx.fillStyle = hsl(hue, 90, 62, 0.22 * alpha);
          ctx.fillRect(x0, y - ry * 0.32, Math.max(0, x1 - x0), ry * 0.64);
        }
        const step = staffStep(n.midi, n.name ?? nameOf(n.midi));
        ctx.strokeStyle = 'rgba(240, 237, 255, 0.98)';
        ctx.lineWidth = small ? 1.8 : 2.2;
        const ledger = (st: number) => {
          const ly = yOfRow(st - loStep);
          ctx.beginPath();
          ctx.moveTo(x0 + rx - rx * 1.7, ly);
          ctx.lineTo(x0 + rx + rx * 1.7, ly);
          ctx.stroke();
        };
        for (let st = 28; st >= step; st -= 2) ledger(st);
        for (let st = 40; st <= step; st += 2) ledger(st);
        if (engraved) {
          // the same note may be split into tied pieces (across a beat or a bar line)
          const fill = hsl(hue, 94, root ? 66 : 60, alpha);
          const glow = playing ? hsl(hue, 100, 65, 0.95) : isNext ? hsl(hue, 100, 65, 0.6) : null;
          let up = true;
          engraved.forEach(({ beat, p }, k) => {
            const cx = xOf(beat) + rx;
            if (k > 0) {
              for (let st = 28; st >= step; st -= 2) {
                const ly = yOfRow(st - loStep);
                ctx.strokeStyle = 'rgba(240, 237, 255, 0.98)';
                ctx.lineWidth = small ? 1.8 : 2.2;
                ctx.beginPath();
                ctx.moveTo(cx - rx * 1.7, ly);
                ctx.lineTo(cx + rx * 1.7, ly);
                ctx.stroke();
              }
              for (let st = 40; st <= step; st += 2) {
                const ly = yOfRow(st - loStep);
                ctx.beginPath();
                ctx.moveTo(cx - rx * 1.7, ly);
                ctx.lineTo(cx + rx * 1.7, ly);
                ctx.stroke();
              }
            }
            up = drawValue(cx, y, step, rx, ry, p.dur, fill, alpha, glow, !!p.triplet, beamOf.get(p));
            const nxt = engraved[k + 1];
            if (p.tie && nxt) {
              // a tie curves away from the stems, from this head to the next
              const nx = xOf(nxt.beat) + rx;
              const dy = (up ? 1 : -1) * (ry + 4);
              ctx.strokeStyle = fill;
              ctx.lineWidth = small ? 1.8 : 2.4;
              ctx.beginPath();
              ctx.moveTo(cx + rx * 0.7, y + dy);
              ctx.quadraticCurveTo((cx + nx) / 2, y + dy + (up ? 1 : -1) * space * 0.9, nx - rx * 0.7, y + dy);
              ctx.stroke();
            }
          });
          if (root) {
            ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(x0 + rx, y, rx + 2.5, ry * 0.82 + 2.5, -0.32, 0, Math.PI * 2);
            ctx.stroke();
          }
          const acc = accOf.get(n) ?? '';
          if (acc) {
            ctx.font = `700 ${ry * 1.9}px ${FONT}`;
            ctx.textAlign = 'right';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = `rgba(255,255,255,${alpha})`;
            ctx.fillText(acc, x0 - 2, y);
            ctx.textBaseline = 'alphabetic';
          }
          if (text) {
            // the letter name goes on the side away from the stem
            const size = small ? 11 : 13;
            const ty = up ? y + ry + size + 3 : y - ry - 5;
            ctx.font = `800 ${size}px ${FONT}`;
            ctx.textAlign = 'center';
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'rgba(3, 4, 14, 0.85)';
            ctx.strokeText(text, x0 + rx, ty);
            ctx.fillStyle = hsl(hue, 100, 84, alpha);
            ctx.fillText(text, x0 + rx, ty);
          }
          continue;
        }
        ctx.save();
        if (playing || isNext) {
          ctx.shadowColor = hsl(hue, 100, 65, playing ? 0.95 : 0.6);
          ctx.shadowBlur = playing ? 18 : 10;
        }
        ctx.translate(x0 + rx, y);
        ctx.rotate(-0.32);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry * 0.82, 0, 0, Math.PI * 2);
        ctx.fillStyle = hsl(hue, 94, root ? 66 : 60, alpha);
        ctx.fill();
        ctx.restore();
        if (root) {
          ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(x0 + rx, y, rx + 2.5, ry * 0.82 + 2.5, -0.32, 0, Math.PI * 2);
          ctx.stroke();
        }
        const acc = accOf.get(n) ?? '';
        if (acc) {
          ctx.font = `700 ${ry * 1.9}px ${FONT}`;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = `rgba(255,255,255,${alpha})`;
          ctx.fillText(acc, x0 - 2, y);
          ctx.textBaseline = 'alphabetic';
        }
        if (text) {
          // the letter name rides above the notehead, for anyone still learning to read the staff
          const size = small ? 11 : 13;
          ctx.font = `800 ${size}px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(3, 4, 14, 0.85)';
          ctx.strokeText(text, x0 + rx, y - ry - 5);
          ctx.fillStyle = hsl(hue, 100, 84, alpha);
          ctx.fillText(text, x0 + rx, y - ry - 5);
        }
      } else {
        const h = Math.max(7, rowH * 0.78);
        const w = Math.max(h, x1 - x0);
        const r = Math.min(h / 2, 9);
        ctx.save();
        if (playing || isNext) {
          ctx.shadowColor = hsl(hue, 100, 65, playing ? 0.95 : 0.55);
          ctx.shadowBlur = playing ? 18 : 9;
        }
        ctx.beginPath();
        ctx.moveTo(x0 + r, y - h / 2);
        ctx.arcTo(x0 + w, y - h / 2, x0 + w, y + h / 2, r);
        ctx.arcTo(x0 + w, y + h / 2, x0, y + h / 2, r);
        ctx.arcTo(x0, y + h / 2, x0, y - h / 2, r);
        ctx.arcTo(x0, y - h / 2, x0 + w, y - h / 2, r);
        ctx.closePath();
        const g = ctx.createLinearGradient(x0, 0, x0 + w, 0);
        g.addColorStop(0, hsl(hue, 94, root ? 66 : 58, alpha));
        g.addColorStop(1, hsl(hue, 90, root ? 56 : 44, alpha * 0.6));
        ctx.fillStyle = g;
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = root ? `rgba(255,255,255,${0.95 * alpha})` : hsl(hue, 100, 88, 0.7 * alpha);
        ctx.lineWidth = root ? 2 : 1;
        ctx.stroke();
        const size = Math.min(h * 0.74, 17);
        if (text && size >= 7) {
          ctx.font = `800 ${size}px ${FONT}`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = 'rgba(5, 6, 26, 0.95)';
          ctx.fillText(text, Math.max(x0, playX) + 6, y + size * 0.05);
          ctx.textBaseline = 'alphabetic';
        }
      }
    }
  }
  // the beams, drawn over the stems they join
  for (const { beam, members } of beams) {
    if (beam.xB < playX - 40 || beam.xA > W + 40) continue;
    const t = small ? 4.5 : 7;
    const dir = beam.up ? 1 : -1;
    const bar = (xa: number, xb: number, level: number) => {
      const o2 = level * dir * (t + (small ? 3 : 4));
      ctx.beginPath();
      ctx.moveTo(xa, beam.at(xa) + o2);
      ctx.lineTo(xb, beam.at(xb) + o2);
      ctx.lineTo(xb, beam.at(xb) + o2 + dir * t);
      ctx.lineTo(xa, beam.at(xa) + o2 + dir * t);
      ctx.closePath();
      ctx.fill();
    };
    ctx.fillStyle = 'rgba(225, 236, 255, 0.92)';
    bar(beam.xA - 1, beam.xB + 1, 0);
    // a second beam joins sixteenths; a lone sixteenth gets a short stub towards its neighbour
    members.forEach((m, k) => {
      if (m.p.dur !== '16') return;
      const nb = members[k + 1];
      if (nb && nb.p.dur === '16') bar(m.x - 1, nb.x + 1, 1);
      else if (!(k > 0 && members[k - 1].p.dur === '16')) {
        const stub = Math.min(headRx * 1.3, 18);
        if (nb) bar(m.x, m.x + stub, 1);
        else bar(m.x - stub, m.x, 1);
      }
    });
  }
  ctx.restore();

  // ── the ladder: every note, low at the bottom ─────────────────────────
  type Lit = { n: RoadNote; hue: number };
  const lit = new Map<number, Lit>();
  const ghost = new Map<number, Lit>();
  const soft = new Map<number, Lit>();
  for (const e of current) {
    if ((e.fade ?? 1) <= 0) continue;
    for (const n of e.plan.voicing.notes) lit.set(rowOfNote(n), { n, hue: hueOf(e.plan.chord.rootPc, n.spec) });
    for (const n of e.soft ?? []) soft.set(rowOfNote(n), { n, hue: hueOf(e.plan.chord.rootPc, n.spec) });
  }
  if (next && (next.fade ?? 1) > 0) for (const n of next.plan.voicing.notes) ghost.set(rowOfNote(n), { n, hue: hueOf(next.plan.chord.rootPc, n.spec) });
  ctx.fillStyle = 'rgba(9, 11, 32, 0.92)';
  ctx.fillRect(0, 0, railW + 2, H);
  const nameSize = Math.max(8, Math.min(15, rowH * 0.62));
  for (let r = 0; r < rows; r++) {
    const y = yOfRow(r);
    const midi = staff ? null : o.low + r;
    const step = loStep + r;
    const natural = staff ? true : isNatural(midi!);
    const on = lit.get(r);
    const gh = ghost.get(r);
    const sf = soft.get(r);
    const [x, w, h] = [3, railW - 6, Math.max(4, rowH - 2)];
    const rr = Math.min(6, h / 2);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x + rr, y - h / 2);
    ctx.arcTo(x + w, y - h / 2, x + w, y + h / 2, rr);
    ctx.arcTo(x + w, y + h / 2, x, y + h / 2, rr);
    ctx.arcTo(x, y + h / 2, x, y - h / 2, rr);
    ctx.arcTo(x, y - h / 2, x + w, y - h / 2, rr);
    ctx.closePath();
    if (on) {
      ctx.shadowColor = hsl(on.hue, 100, 60, 0.95);
      ctx.shadowBlur = 16;
      ctx.fillStyle = hsl(on.hue, 90, on.n.spec === '1' ? 62 : 46, 1);
    } else if (gh) ctx.fillStyle = hsl(gh.hue, 90, 50, 0.3);
    else ctx.fillStyle = natural ? 'rgba(255, 255, 255, 0.1)' : 'rgba(2, 3, 14, 0.8)';
    ctx.fill();
    ctx.restore();
    if (gh && !on) ctx.setLineDash([4, 3]);
    ctx.strokeStyle = on ? (on.n.spec === '1' ? '#fff' : hsl(on.hue, 100, 76, 1)) : gh ? hsl(gh.hue, 100, 78, 0.95) : 'rgba(160, 150, 255, 0.2)';
    ctx.lineWidth = on ? 2 : gh ? 1.6 : 1;
    ctx.stroke();
    ctx.setLineDash([]);
    const name = on?.n.name ?? gh?.n.name ?? sf?.n.name ?? (staff ? LETTERS[((step % 7) + 7) % 7] : nameOf(midi!));
    ctx.font = `800 ${on ? nameSize * 1.05 : nameSize}px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = on ? (on.n.spec === '1' ? 'rgba(5, 6, 26, 1)' : '#fff') : gh ? hsl(gh.hue, 100, 86, 1) : natural ? 'rgba(226, 222, 255, 0.85)' : 'rgba(200, 196, 240, 0.5)';
    ctx.fillText(name, x + 6, y + 0.5);
    if (on && marks !== 'none' && w > 54) {
      ctx.font = `700 ${nameSize * 0.78}px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(dg(on.n.degree), x + w - 5, y + 0.5);
    }
    if (sf && !on && !gh) {
      ctx.fillStyle = hsl(sf.hue, 88, 62, 0.95);
      ctx.beginPath();
      ctx.arc(x + w - 8, y, Math.max(2.5, Math.min(4.5, rowH * 0.2)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textBaseline = 'alphabetic';
    // staff lines carry on across the ladder, so each name sits on its line or space
    if (staff && STAFF_LINES.includes(step)) {
      ctx.strokeStyle = 'rgba(240, 237, 255, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + w * 0.42, y);
      ctx.lineTo(railW + 2, y);
      ctx.stroke();
    }
  }
  // play line: fixed at the ladder when the music scrolls, travelling across the page when it does not
  const lineX = page ? xOf(Math.max(now, pageStart)) : playX;
  if (page) {
    // where this page ends and the peek at the next one begins
    const ex = xOf(pageEnd);
    ctx.fillStyle = 'rgba(3, 4, 14, 0.38)';
    ctx.fillRect(ex, topPad, W - ex, H - topPad - botPad);
    ctx.font = `700 10px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(200, 196, 240, 0.7)';
    ctx.fillText('next ▸', ex + 6, H - botPad - 6);
  }
  ctx.save();
  ctx.shadowColor = page ? 'rgba(255, 214, 120, 0.95)' : 'rgba(255,255,255,0.9)';
  ctx.shadowBlur = 14;
  ctx.strokeStyle = page ? 'rgba(255, 224, 150, 0.95)' : 'rgba(255,255,255,0.9)';
  ctx.lineWidth = page ? 3 : 2.5;
  ctx.beginPath();
  ctx.moveTo(lineX, topPad - 6);
  ctx.lineTo(lineX, H - botPad + 4);
  ctx.stroke();
  if (page) {
    ctx.fillStyle = 'rgba(255, 224, 150, 0.95)';
    ctx.beginPath();
    ctx.moveTo(lineX - 7, topPad - 12);
    ctx.lineTo(lineX + 7, topPad - 12);
    ctx.lineTo(lineX, topPad - 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
