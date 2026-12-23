import { pretty } from '../theory/keys';
import { DegreeSpec } from '../theory/voicings';
import { chordHue, ColourMode, degreeName, FONT, hslx, MarkMode, NameMode, nameSprite, noteHue } from './highway';

/**
 * The night road for fretted instruments, laid out the way the real-guitar
 * games do it: the neck stands across the bottom of the screen (nut on the left,
 * lowest string at the bottom, like tab), every fret is a lane running into the
 * distance, and notes fly towards the neck at the height of their string — so a
 * note arrives exactly on the string and fret where it is played, and a chord
 * arrives already in the shape of its grip.
 */

/** Writing on a coloured dot: white on blues and violets, dark on everything lighter. */
const inkOn = (hue: number) => (hue >= 215 && hue <= 292 ? '#fff' : 'rgba(5, 6, 26, 0.95)');

export interface FretNote {
  /** Index into the tuning, 0 = lowest string. */
  string: number;
  fret: number;
  spec: DegreeSpec;
  degree: string;
  name: string;
  /** A scale tone that isn't in the chord: shown small on the neck. */
  soft?: boolean;
}

export interface FretEvent {
  key: string;
  start: number;
  end: number;
  symbol: string;
  rootPc: number;
  /** Name painted on the road; null for single notes of a line. */
  label: string | null;
  /** What flies down the road. */
  notes: FretNote[];
  /** What lights on the neck while this is the chord (defaults to `notes`). */
  dots?: FretNote[];
  /** Groups of dots to join up on the neck (triad shapes). */
  shapes?: { label: string; notes: FretNote[] }[];
  /** The position (lowest fret, highest fret) to highlight while this is current. */
  box?: [number, number] | null;
}

export interface FretRoadOptions {
  now: number;
  events: FretEvent[];
  beatsPerBar: number;
  /** Letter name of each open string, lowest first. */
  tuning: string[];
  /** Highest fret drawn. */
  maxFret?: number;
  lookahead?: number;
  marks?: MarkMode;
  colour?: ColourMode;
  chordNames?: NameMode;
  /**
   * 'highway': frets are lanes and notes fly towards the neck.
   * 'tab': the strings run sideways above the neck and notes scroll along them
   * carrying fret numbers, with a bouncing ball for the timing.
   * 'neck': no road. The neck fills the screen (as long as `maxFret`), a thin
   * lane of chords runs along the top, and what's coming appears on the neck
   * itself as rings that close in on their spot as the note gets near.
   */
  layout?: 'highway' | 'tab' | 'neck';
  /**
   * Neck layout: chord shapes to show above the neck, per chord. Each grip is
   * drawn as a small chord diagram, its notes labelled by their job.
   */
  shapeTrack?: ShapeSlot[];
  /** Jobs kept in colour (the rest a quiet grey); null = all. */
  focus?: DegreeSpec[] | null;
  /** Keep the neck quiet: warn only of a real change of chord, and only on its roots. */
  calm?: boolean;
  /** Name 9, 11, 13 as 2, 4, 6. */
  steps?: boolean;
}

export interface ShapeGrip {
  /** "Drop 2 · 1st inversion", "Shell, root on 6th string" … */
  title: string;
  notes: FretNote[];
  /** The shape nearest the hand: drawn brightest. */
  best?: boolean;
}
export interface ShapeSlot {
  start: number;
  end: number;
  rootPc: number;
  symbol: string;
  grips: ShapeGrip[];
}

/** How a chord degree is shown on the neck: the root as R, the rest as written (3, ♭7, 9, 13 …). */
export const jobText = (degree: string) => (degree === '1' ? 'R' : degree.replace('b', '♭').replace('#', '♯'));

const frac = (v: number) => v - Math.floor(v);
const INLAYS = [3, 5, 7, 9, 12, 15];

export function drawFretRoad(ctx: CanvasRenderingContext2D, W: number, H: number, o: FretRoadOptions) {
  const L = o.lookahead ?? 14;
  const now = o.now;
  const n = o.tuning.length;
  const maxFret = o.maxFret ?? 12;
  const marks = o.marks ?? 'names';
  const byJob = o.colour === 'job';
  const hueOf = (rootPc: number, spec: DegreeSpec) => noteHue(byJob, rootPc, spec, o.focus);
  const hsl = hslx;
  const dg = (d: string) => degreeName(d, o.steps);

  // ── geometry ──────────────────────────────────────────────────────────
  const neckW = W * 0.93;
  const x0 = (W - neckW) / 2 + (W > 700 ? 8 : 6);
  const fw = (neckW - 8) / (maxFret + 0.5); // the open-string slot before the nut is half a fret wide
  const openW = fw * 0.5;
  const cellL = (f: number) => (f <= 0 ? x0 : x0 + openW + (f - 1) * fw);
  const cellR = (f: number) => (f <= 0 ? x0 + openW : cellL(f) + fw);
  const cellMid = (f: number) => (cellL(f) + cellR(f)) / 2;
  const right = cellR(maxFret);
  const neckOnly = o.layout === 'neck';
  const squat = H < 300; // a Jam Room panel shares the screen
  const numH = W > 700 && !squat ? 30 : 22; // fret numbers under the neck
  const laneH = neckOnly ? (squat ? 30 : W < 700 ? 44 : 56) : 0; // the chord lane along the top
  // chord shapes between the lane and the neck, when there's room for them
  // (on a tall screen the neck can't use the height, so the shapes take what's left, as two rows of cards)
  // (with nothing above it, a four-string neck can stand taller)
  const gapMax = (W < 700 ? 52 : 66) * (neckOnly && !o.shapeTrack?.length && n <= 4 ? 1.45 : 1);
  const shapesH =
    neckOnly && o.shapeTrack?.length && H >= 380
      ? Math.round(Math.min(W < 700 ? 360 : 400, Math.max(120, Math.min(W < 700 ? 150 : 210, H * 0.34), H - laneH - numH - n * gapMax - 30)))
      : 0;
  const gap = neckOnly
    ? Math.max(12, Math.min(gapMax, (H - laneH - shapesH - numH - 12) / n))
    : Math.max(17, Math.min(44, (H * 0.34) / n)); // distance between strings
  const boardH = n * gap;
  // where the road meets the foot of the neck (with no road: the neck sits in the middle of what's left)
  const baseY = neckOnly ? laneH + shapesH + 6 + (H - laneH - shapesH - 6 - numH - boardH) / 2 + boardH : H - (W > 700 ? 30 : 24);
  const cx = W / 2;
  const D0 = 7;
  const tFar = L / (L + D0);
  const vy = baseY * (1 - 1 / tFar) + H * 0.03;
  const proj = (x: number, d: number) => {
    const t = d / (d + D0);
    return { x: cx + (x - cx) * (1 - t), y: baseY - (baseY - vy) * t, s: 1 - t };
  };
  /** Height of a string above the road, at the neck. */
  const lift = (s: number) => (s + 0.5) * gap;
  const stringY = (s: number) => baseY - lift(s);
  /** Where on screen a (string, fret) is at a distance down the road. */
  const spot = (s: number, f: number, d: number) => {
    const p = proj(cellMid(f), d);
    return { x: p.x, y: p.y - lift(s) * p.s, s: p.s };
  };

  // ── night sky ─────────────────────────────────────────────────────────
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#03040b');
  sky.addColorStop(0.5, '#080b22');
  sky.addColorStop(1, '#12173f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.12 + frac(i * 0.618) * 0.4})`;
    ctx.fillRect(frac(Math.sin(i * 12.9898) * 43758.5453) * W, frac(Math.sin(i * 78.233) * 12345.678) * baseY * 0.5, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1);
  }
  const far = proj(cx, L);
  const glow = ctx.createRadialGradient(cx, far.y, 0, cx, far.y, W * 0.5);
  glow.addColorStop(0, 'rgba(124, 92, 255, 0.34)');
  glow.addColorStop(0.5, 'rgba(60, 60, 200, 0.1)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, baseY);

  const visible = o.events.filter((e) => e.end > now && e.start - now < L).sort((a, b) => b.start - a.start);
  const current = visible.filter((e) => e.start <= now);
  const next = [...visible].reverse().find((e) => e.start > now && (e.notes.length > 0 || (e.dots?.length ?? 0) > 0));
  const box = current.find((e) => e.box)?.box ?? null;

  const round = (x: number, y: number, w: number, h: number, r: number) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };
  // ── tab layout: strings run sideways, notes scroll along them ─────────
  const drawTab = () => {
    const small = W < 700;
    const bandH = small ? 44 : 58;
    const tabTop = bandH + 6;
    const tabBot = baseY - boardH - (small ? 30 : 42);
    const gT = (tabBot - tabTop) / n;
    const ty = (s: number) => tabTop + (n - 1 - s + 0.5) * gT; // highest string on top, as tab is written
    const playX = x0 + (small ? 30 : 60);
    const ahead = small ? 5 : 9;
    const ppb = (W - playX - 8) / ahead;
    const xOf = (beat: number) => playX + (beat - now) * ppb;
    const panel = ctx.createLinearGradient(playX, 0, W, 0);
    panel.addColorStop(0, 'rgba(30, 34, 92, 0.62)');
    panel.addColorStop(1, 'rgba(10, 12, 34, 0.12)');
    ctx.fillStyle = panel;
    ctx.fillRect(x0, tabTop, W - x0, tabBot - tabTop);
    const fsT = Math.max(9, Math.min(13, gT * 0.3));
    for (let s = 0; s < n; s++) {
      ctx.strokeStyle = 'rgba(232, 228, 255, 0.55)';
      ctx.lineWidth = 1 + (n - 1 - s) * 0.45;
      ctx.beginPath();
      ctx.moveTo(x0, ty(s));
      ctx.lineTo(W, ty(s));
      ctx.stroke();
      ctx.font = `700 ${fsT}px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(206, 200, 244, 0.85)';
      ctx.fillText(s === n - 1 && n > 4 ? o.tuning[s].toLowerCase() : o.tuning[s], x0 - 5, ty(s) + fsT * 0.36);
    }
    for (let b = Math.ceil(now); b < now + ahead + 1; b++) {
      const bar = ((b % o.beatsPerBar) + o.beatsPerBar) % o.beatsPerBar === 0;
      ctx.strokeStyle = `rgba(190, 200, 255, ${bar ? 0.45 : 0.1})`;
      ctx.lineWidth = bar ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(xOf(b), tabTop);
      ctx.lineTo(xOf(b), tabBot);
      ctx.stroke();
    }
    // chord names travel along the top, like on a lead sheet
    if ((o.chordNames ?? 'road') !== 'off') {
      ctx.save();
      ctx.beginPath();
      ctx.rect(playX - 2, 0, W, tabTop);
      ctx.clip();
      for (const e of [...visible].reverse()) {
        if (e.label === null) continue;
        const playing = e.start <= now;
        ctx.font = `800 ${small ? 22 : 30}px ${FONT}`;
        ctx.textAlign = 'left';
        const text = pretty(e.label);
        const tw = ctx.measureText(text).width;
        const x = playing ? Math.min(playX + 8, xOf(e.end) - tw - 14) : xOf(e.start) + 8;
        ctx.fillStyle = byJob ? `rgba(236, 234, 255, ${playing ? 1 : 0.7})` : `hsla(${chordHue(e.rootPc)}, 100%, 78%, ${playing ? 1 : 0.75})`;
        ctx.fillText(text, x, tabTop - 14);
        if (!playing) {
          ctx.strokeStyle = 'rgba(190, 200, 255, 0.5)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(xOf(e.start), tabTop - 36);
          ctx.lineTo(xOf(e.start), tabTop);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
    // notes: a tile on its string with the fret number; the note name or degree in small print above it
    const h = Math.min(gT * 0.8, 34);
    const sub = (v: FretNote) => (marks === 'names' ? v.name : marks === 'degrees' ? dg(v.degree) : marks === 'both' ? `${v.name} ${dg(v.degree)}` : '');
    ctx.save();
    ctx.beginPath();
    ctx.rect(playX, 0, W - playX, tabBot + 2);
    ctx.clip();
    for (const e of visible) {
      if (!e.notes.length) continue;
      const x0n = xOf(e.start);
      const x = x0n;
      const xEnd = xOf(e.end) - 4;
      const playing = e.start <= now;
      const isNext = e === next;
      const alpha = playing || isNext ? 1 : 0.82;
      const chord = e.notes.length > 1;
      // a single note is as long as it lasts; quick notes get narrower tiles so neighbours never overlap
      const w = chord ? h * 1.25 : Math.max(Math.min(h * 1.25, Math.max(20, xEnd - x)), xEnd - x);
      // several notes on one string (a scale box, say) sit side by side on it, lowest fret first
      const slot = new Map<FretNote, number>();
      const perString = new Map<number, number>();
      for (const v of [...e.notes].sort((p, q) => p.fret - q.fret)) {
        slot.set(v, perString.get(v.string) ?? 0);
        perString.set(v.string, (perString.get(v.string) ?? 0) + 1);
      }
      const widest = Math.max(1, ...perString.values());
      if (chord) {
        // a chord arrives as one block, stacked the way it sits on the strings
        const ys = e.notes.map((v) => ty(v.string));
        ctx.fillStyle = byJob ? 'rgba(236, 234, 255, 0.08)' : hsl(chordHue(e.rootPc), 90, 60, 0.12);
        ctx.fillRect(x - 4, Math.min(...ys) - h / 2 - 4, Math.max(widest * (w + 3) + 5, xEnd - x + 4), Math.max(...ys) - Math.min(...ys) + h + 8);
      }
      for (const v of e.notes) {
        const hue = hueOf(e.rootPc, v.spec);
        const y = ty(v.string);
        const x = x0n + (slot.get(v) ?? 0) * (w + 3);
        const root = v.spec === '1';
        ctx.save();
        if (playing || isNext) {
          ctx.shadowColor = hsl(hue, 100, 65, playing ? 0.95 : 0.6);
          ctx.shadowBlur = playing ? 18 : 10;
        }
        round(x, y - h / 2, w, h, Math.min(h * 0.3, 9));
        ctx.fillStyle = root ? hsl(hue, 96, 66, alpha) : hsl(hue, 80, 24, 0.95 * alpha);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = root ? `rgba(255,255,255,${0.95 * alpha})` : hsl(hue, 100, 72, alpha);
        ctx.lineWidth = root ? 2 : 1.5;
        ctx.stroke();
        const size = Math.min(h * 0.72, 22, w * (v.fret > 9 ? 0.62 : 0.9));
        ctx.font = `800 ${size}px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = root ? `rgba(5, 6, 26, ${alpha})` : `rgba(255,255,255,${alpha})`;
        ctx.fillText(String(v.fret), x + Math.min(w, h * 1.25) / 2, y + size * 0.05);
        ctx.textBaseline = 'alphabetic';
        const t = sub(v);
        if (t && gT - h > 9) {
          const ss = Math.min(12, (gT - h) * 0.95);
          ctx.font = `800 ${ss}px ${FONT}`;
          ctx.textAlign = 'left';
          ctx.fillStyle = hsl(hue, 100, 86, alpha);
          ctx.fillText(t, x + 2, y - h / 2 - 3);
        } else if (t && !chord && w > h * 2.6) {
          ctx.font = `800 ${Math.min(13, h * 0.44)}px ${FONT}`;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = root ? 'rgba(5, 6, 26, 0.8)' : hsl(hue, 100, 86, alpha);
          ctx.fillText(t, x + h * 1.3, y + 1);
          ctx.textBaseline = 'alphabetic';
        }
      }
    }
    ctx.restore();
    // the bouncing ball: it lands on each note exactly when to play it
    const hits = o.events.filter((e) => e.notes.length > 0).sort((a, b) => a.start - b.start);
    const after = hits.find((e) => e.start > now);
    const before = [...hits].reverse().find((e) => e.start <= now);
    const landing = (e: FretEvent) => Math.min(...e.notes.map((v) => ty(v.string))) - h / 2;
    if (after) {
      const from = before ? before.start : after.start - 1;
      const t = Math.max(0, Math.min(1, (now - from) / Math.max(0.01, after.start - from)));
      const y0 = before ? landing(before) : landing(after);
      const y1 = landing(after);
      const r = Math.max(5, Math.min(9, gT * 0.16));
      const arc = Math.min(gT * 1.5, 70) * 4 * t * (1 - t);
      ctx.save();
      ctx.shadowColor = 'rgba(255,255,255,0.95)';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(playX + (h * 1.25) / 2, y0 + (y1 - y0) * t - r - 1 - arc, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // play line
    ctx.save();
    ctx.shadowColor = 'rgba(255,255,255,0.9)';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(playX, tabTop - 6);
    ctx.lineTo(playX, tabBot + 4);
    ctx.stroke();
    ctx.restore();
  };

  // ── neck only: a lane of chords along the top, scrolling like a lead sheet ──
  const drawLane = () => {
    if ((o.chordNames ?? 'road') === 'off') return;
    const ahead = W < 700 ? 6 : squat ? 8 : 10;
    const l = x0;
    const r = W - (W >= 700 && !squat ? 150 : 6); // leave the corner to the cadence card
    const ppb = (r - l) / ahead;
    const xOf = (beat: number) => l + (beat - now) * ppb;
    const y = 6;
    const h = laneH - 10;
    ctx.save();
    ctx.beginPath();
    ctx.rect(l, 0, r - l, laneH);
    ctx.clip();
    // beats, and the bar lines a little stronger
    for (let b = Math.ceil(now); b < now + ahead + 1; b++) {
      const bar = ((b % o.beatsPerBar) + o.beatsPerBar) % o.beatsPerBar === 0;
      ctx.fillStyle = `rgba(190, 200, 255, ${bar ? 0.4 : 0.14})`;
      ctx.fillRect(xOf(b) - (bar ? 1 : 0.5), y + h + 1, bar ? 2 : 1, bar ? 4 : 3);
    }
    const named = o.events.filter((e) => e.label !== null && e.end > now && e.start < now + ahead).sort((a, b) => a.start - b.start);
    for (const e of named) {
      const playing = e.start <= now;
      const a = Math.max(l, xOf(e.start)) + 2;
      const b = xOf(e.end) - 2;
      if (b - a < 6) continue;
      const hue = chordHue(e.rootPc);
      round(a, y, b - a, h, Math.min(10, h / 2));
      ctx.fillStyle = byJob ? `rgba(236, 234, 255, ${playing ? 0.12 : 0.05})` : hsl(hue, 80, 40, playing ? 0.3 : 0.14);
      ctx.fill();
      if (playing) {
        // fills as the chord's beats go by
        const t = Math.max(0, Math.min(1, (now - e.start) / Math.max(0.01, e.end - e.start)));
        ctx.save();
        round(a, y, b - a, h, Math.min(10, h / 2));
        ctx.clip();
        ctx.fillStyle = byJob ? 'rgba(236, 234, 255, 0.16)' : hsl(hue, 90, 60, 0.3);
        ctx.fillRect(xOf(e.start), y, (xOf(e.end) - xOf(e.start)) * t, h);
        ctx.restore();
      }
      round(a, y, b - a, h, Math.min(10, h / 2));
      ctx.strokeStyle = byJob ? `rgba(236, 234, 255, ${playing ? 0.7 : 0.3})` : hsl(hue, 100, 72, playing ? 0.9 : 0.4);
      ctx.lineWidth = playing ? 2 : 1;
      ctx.stroke();
      const size = Math.min(h * 0.62, playing ? 26 : 20);
      ctx.font = `800 ${size}px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = byJob ? `rgba(236, 234, 255, ${playing ? 1 : 0.7})` : hsl(hue, 100, 82, playing ? 1 : 0.7);
      const text = pretty(e.label!);
      if (ctx.measureText(text).width < b - a - 12) ctx.fillText(text, a + 10, y + h / 2 + 1);
      ctx.textBaseline = 'alphabetic';
    }
    ctx.restore();
  };

  // ── neck layout: the chord's shapes, as chord diagrams, above the neck ──
  const drawShapes = () => {
    const track = o.shapeTrack!;
    const at = track.find((t) => now >= t.start - 1e-6 && now < t.end - 1e-6) ?? track.find((t) => t.start > now);
    if (!at) return;
    const after = track.find((t) => t.start >= at.end - 1e-6 && t.symbol !== at.symbol);
    // in the last beat of a chord, the next chord's shapes take over
    const soon = after && after.start - now < 1 && after.start > now;
    const slot = soon ? after! : at;
    const top0 = laneH + 4;
    const small = W < 700;
    const head = small ? 18 : 22;
    ctx.font = `800 ${small ? 13 : 15}px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = soon ? 'rgba(255, 224, 150, 0.95)' : 'rgba(236, 234, 255, 0.9)';
    ctx.fillText(soon ? `Get ready: ${pretty(slot.symbol)}` : `Shapes for ${pretty(slot.symbol)}`, x0, top0 + head - 6);
    const grips = slot.grips;
    if (!grips.length) {
      ctx.font = `600 ${small ? 12 : 13}px ${FONT}`;
      ctx.fillStyle = 'rgba(200, 196, 240, 0.6)';
      ctx.fillText('No shape of this kind fits this chord: try another kind in Menu.', x0, top0 + head + 22);
      return;
    }
    const gapX = small ? 8 : 12;
    const cols = small ? 2 : W < 1000 ? 3 : 4;
    const rows = Math.min(shapesH - head - 10 >= 2 * 130 ? 2 : 1, Math.ceil(grips.length / cols));
    const cardH = (shapesH - head - 10 - (rows - 1) * gapX) / rows;
    const count = Math.min(cols * rows, grips.length);
    // keep the best shape in view, with its neighbours either side
    const bi = Math.max(0, grips.findIndex((g) => g.best));
    const from = Math.max(0, Math.min(grips.length - count, bi - Math.floor((count - 1) / 2)));
    const shown = grips.slice(from, from + count);
    const perRow = Math.min(cols, count);
    const cardW = Math.min(cardH * 1.5, 360, (right - x0 - gapX * (perRow - 1)) / perRow);
    shown.forEach((g, i) => {
      const cx0 = x0 + (i % perRow) * (cardW + gapX);
      const cy0 = top0 + head + Math.floor(i / perRow) * (cardH + gapX);
      const best = !!g.best;
      round(cx0, cy0, cardW, cardH, 12);
      ctx.fillStyle = best ? 'rgba(124, 110, 255, 0.2)' : 'rgba(255, 255, 255, 0.04)';
      ctx.fill();
      ctx.strokeStyle = best ? 'rgba(190, 180, 255, 0.85)' : 'rgba(190, 180, 255, 0.22)';
      ctx.lineWidth = best ? 2 : 1;
      ctx.stroke();
      // title
      const ts = small ? 10.5 : 12;
      ctx.font = `700 ${ts}px ${FONT}`;
      ctx.fillStyle = best ? 'rgba(236, 234, 255, 0.95)' : 'rgba(210, 206, 245, 0.7)';
      ctx.textAlign = 'left';
      let title = g.title;
      while (ctx.measureText(title).width > cardW - 16 && title.length > 4) title = title.slice(0, -2);
      if (title !== g.title) title = title.trimEnd() + '…';
      ctx.fillText(title, cx0 + 8, cy0 + ts + 6);
      // a little neck: five frets from the shape's lowest fret, strings as on the big neck (lowest at the bottom)
      const frets = g.notes.map((v) => v.fret);
      const fretted = frets.filter((f) => f > 0);
      const lo = fretted.length ? Math.max(1, Math.min(...fretted)) : 1;
      const span = Math.max(4, (fretted.length ? Math.max(...fretted) : 1) - lo + 1);
      const gx0 = cx0 + (small ? 26 : 32);
      const gx1 = cx0 + cardW - 10;
      let gy0 = cy0 + ts + 22;
      let gy1 = cy0 + cardH - 14;
      const fwm = (gx1 - gx0) / span;
      // don't let a tall card stretch the strings apart: centre a diagram of sensible proportions
      const sg = Math.min((gy1 - gy0) / Math.max(1, n - 1), fwm * 0.62);
      const spare = gy1 - gy0 - sg * (n - 1);
      gy0 += spare / 2;
      gy1 -= spare / 2;
      const sy = (st: number) => gy1 - st * sg;
      const fx = (f: number) => (f <= 0 ? gx0 - fwm * 0.32 : gx0 + (f - lo + 0.5) * fwm);
      ctx.strokeStyle = 'rgba(206, 200, 244, 0.35)';
      ctx.lineWidth = 1;
      for (let k = 0; k <= span; k++) {
        ctx.beginPath();
        ctx.moveTo(gx0 + k * fwm, gy0);
        ctx.lineTo(gx0 + k * fwm, gy1);
        ctx.stroke();
      }
      if (lo === 1) {
        ctx.fillStyle = 'rgba(233, 230, 255, 0.85)';
        ctx.fillRect(gx0 - 2, gy0, 3, gy1 - gy0);
      }
      for (let st = 0; st < n; st++) {
        ctx.strokeStyle = 'rgba(232, 228, 255, 0.5)';
        ctx.lineWidth = 0.8 + (n - 1 - st) * 0.3;
        ctx.beginPath();
        ctx.moveTo(gx0, sy(st));
        ctx.lineTo(gx1, sy(st));
        ctx.stroke();
      }
      // which fret the diagram starts at
      ctx.font = `700 ${small ? 10 : 11}px ${FONT}`;
      ctx.fillStyle = 'rgba(200, 196, 240, 0.75)';
      ctx.textAlign = 'right';
      if (lo > 1) ctx.fillText(`${lo}fr`, gx0 + 12, gy1 + 11);
      // muted strings
      const used = new Set(g.notes.map((v) => v.string));
      ctx.textAlign = 'center';
      ctx.font = `700 ${small ? 10 : 11}px ${FONT}`;
      for (let st = 0; st < n; st++) if (!used.has(st)) {
        ctx.fillStyle = 'rgba(200, 196, 240, 0.4)';
        ctx.fillText('×', gx0 - fwm * 0.32, sy(st) + 4);
      }
      const rd = Math.max(7, Math.min(sg * 0.46, fwm * 0.36, 21));
      for (const v of g.notes) {
        const x = fx(v.fret);
        const y = sy(v.string);
        const hue = hueOf(slot.rootPc, v.spec);
        const root = v.spec === '1';
        ctx.beginPath();
        ctx.arc(x, y, rd, 0, Math.PI * 2);
        ctx.fillStyle = hsl(hue, 92, best ? 62 : 52, best ? 1 : 0.8);
        ctx.fill();
        ctx.strokeStyle = root ? '#fff' : 'rgba(5, 6, 26, 0.5)';
        ctx.lineWidth = root ? 2.2 : 1;
        ctx.stroke();
        const t = jobText(dg(v.degree));
        ctx.font = `800 ${Math.min(rd * (t.length > 2 ? 0.82 : 1.05), 18)}px ${FONT}`;
        ctx.textBaseline = 'middle';
        ctx.fillStyle = inkOn(hue);
        ctx.fillText(t, x, y + 0.5);
        ctx.textBaseline = 'alphabetic';
      }
    });
    if (grips.length > count) {
      ctx.font = `600 ${small ? 10.5 : 12}px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(200, 196, 240, 0.6)';
      ctx.fillText(`${count} of ${grips.length} shapes · nearest your hand`, right, top0 + head - 6);
    }
  };

  if (o.layout === 'tab') drawTab();
  else if (neckOnly) {
    drawLane();
    if (shapesH) drawShapes();
  }
  else {
    // ── the road: one lane per fret ───────────────────────────────────────
    const fadeUp = (a: string, b: string) => {
      const g = ctx.createLinearGradient(0, proj(cx, L).y, 0, baseY);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      return g;
    };
    const lane = (l: number, r: number, fill: string | CanvasGradient) => {
      const [a, b, c, d] = [proj(l, 0), proj(r, 0), proj(r, L), proj(l, L)];
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.closePath();
      ctx.fill();
    };
    lane(x0, right, fadeUp('rgba(10, 12, 34, 0.2)', 'rgba(26, 30, 84, 0.82)'));
    // lanes for the frets that carry an inlay dot are a touch lighter: the same landmarks as on the neck
    for (const f of INLAYS) if (f <= maxFret) lane(cellL(f), cellR(f), fadeUp('rgba(150, 160, 235, 0.01)', 'rgba(170, 178, 245, 0.13)'));
    if (box) lane(cellL(box[0]), cellR(Math.min(maxFret, box[1])), fadeUp('rgba(140, 120, 255, 0.02)', 'rgba(150, 130, 255, 0.22)'));
    for (let f = 0; f <= maxFret; f++) {
      const a = proj(cellR(f), 0);
      const b = proj(cellR(f), L);
      ctx.strokeStyle = fadeUp('rgba(6, 8, 30, 0)', f === 0 ? 'rgba(233, 230, 255, 0.7)' : 'rgba(6, 8, 30, 0.55)');
      ctx.lineWidth = f === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    for (let b = Math.ceil(now); b < now + L; b++) {
      const d = b - now;
      const p = proj(x0, d);
      const q = proj(right, d);
      const bar = ((b % o.beatsPerBar) + o.beatsPerBar) % o.beatsPerBar === 0;
      ctx.strokeStyle = `rgba(190, 200, 255, ${(1 - d / L) * (bar ? 0.42 : 0.1)})`;
      ctx.lineWidth = bar ? 1.6 : 1;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(q.x, q.y);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(150, 130, 255, 0.5)';
    ctx.lineWidth = 2;
    for (const x of [x0, right]) {
      const a = proj(x, 0);
      const b = proj(x, L);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // ── chord names painted on the road, parked just behind the neck while played ──
    const tPark = (boardH + 10) / (baseY - vy);
    const dPark = (tPark * D0) / (1 - tPark);
    if ((o.chordNames ?? 'road') !== 'off') {
      const span = baseY - vy;
      for (const e of visible) {
        if (e.label === null) continue;
        const len = e.end - e.start;
        const sp = nameSprite(pretty(e.label), byJob ? '#eceaff' : `hsl(${chordHue(e.rootPc)}, 75%, 90%)`);
        const aspect = sp.width / sp.height;
        let width = Math.min(Math.max(46, Math.min(130, neckW * 0.09)) * aspect, neckW * 0.5);
        const arriving = e.start - now + Math.min(0.7, len * 0.3);
        // Only the chord being played parks behind the neck; the next one keeps coming and passes under it.
        const playing = e.start <= now;
        if (!playing && arriving < dPark) continue;
        const near = playing ? dPark : arriving;
        const t = near / (near + D0) + ((width / aspect) * proj(cx, near).s * 0.62) / span;
        let depth = t >= 0.97 ? L : (t * D0) / (1 - t) - near;
        const room = Math.max(0.4, len - 0.9);
        if (depth > room) {
          width *= room / depth;
          depth = room;
        }
        if (near >= L || e.end - now < 0.25) continue;
        // the parked name clears out before the next one reaches the same spot
        ctx.globalAlpha = playing ? 0.5 * Math.max(0, Math.min(1, e.end - now - 1.8)) : e === next || e.start - now < 4.5 ? 0.6 : 0.22 + 0.3 * (1 - (e.start - now) / L);
        for (let i = 0; i < 14; i++) {
          const p0 = proj(cx, near + (depth * i) / 14);
          const p1 = proj(cx, near + (depth * (i + 1)) / 14);
          const dw = width * (p0.s + p1.s) * 0.5;
          ctx.drawImage(sp, 0, sp.height * (1 - (i + 1) / 14), sp.width, sp.height / 14, cx - dw / 2, p1.y, dw, p0.y - p1.y + 0.6);
        }
        ctx.globalAlpha = 1;
      }
    }

    // ── notes flying in, each at the height of its string ─────────────────
    const gemText = (v: FretNote) => (marks === 'degrees' ? dg(v.degree) : marks === 'shapes' || marks === 'none' ? '' : v.name);
    for (const e of visible) {
      if (!e.notes.length) continue;
      const d0 = e.start - now;
      if (d0 <= 0) continue; // once it lands, the neck itself shows it
      const isNext = e === next;
      const fade = 1 - d0 / L;
      const alpha = isNext ? 1 : 0.4 + 0.5 * fade;
      const d1 = Math.min(L, e.end - now - 0.12);
      const frets = e.notes.map((v) => v.fret);
      // a faint ladder of strings travelling with the notes, so their height reads as a string
      if (fade > 0.25 && e.notes.length > 1) {
        const l = cellL(Math.max(0, Math.min(...frets) - 1));
        const r = cellR(Math.min(maxFret, Math.max(...frets) + 1));
        ctx.lineWidth = 1;
        const a = proj(l, d0);
        const b = proj(r, d0);
        for (let s = 0; s < n; s++) {
          ctx.strokeStyle = `rgba(220, 215, 255, ${0.26 * alpha})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y - lift(s) * a.s);
          ctx.lineTo(b.x, b.y - lift(s) * b.s);
          ctx.stroke();
        }
        ctx.strokeStyle = `rgba(220, 215, 255, ${0.2 * alpha})`;
        ctx.strokeRect(a.x, a.y - boardH * a.s, b.x - a.x, boardH * a.s);
      }
      for (const v of [...e.notes].sort((a, b) => b.string - a.string)) {
        const hue = hueOf(e.rootPc, v.spec);
        const g = spot(v.string, v.fret, d0);
        const tail = spot(v.string, v.fret, Math.max(d0, d1));
        if (e.label === null) {
          // a single note of a line: a trail for how long to hold it, and a post down to the road so its height reads as a string
          ctx.strokeStyle = hsl(hue, 95, 66, 0.5 * alpha);
          ctx.lineWidth = Math.max(1.5, gap * 0.2 * g.s);
          ctx.beginPath();
          ctx.moveTo(g.x, g.y);
          ctx.lineTo(tail.x, tail.y);
          ctx.stroke();
          ctx.strokeStyle = hsl(hue, 90, 70, 0.35 * alpha);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(g.x, g.y);
          ctx.lineTo(g.x, g.y + lift(v.string) * g.s);
          ctx.stroke();
        }
        const w = Math.max(9, fw * 0.86 * g.s);
        const h = Math.max(7, gap * 0.74 * g.s);
        const root = v.spec === '1';
        ctx.save();
        if (isNext) {
          ctx.shadowColor = hsl(hue, 100, 65, 0.85);
          ctx.shadowBlur = 14;
        }
        round(g.x - w / 2, g.y - h / 2, w, h, Math.min(w, h) * 0.3);
        ctx.fillStyle = root ? hsl(hue, 96, 66, alpha) : hsl(hue, 80, 22, 0.94 * alpha);
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = root ? `rgba(255,255,255,${0.95 * alpha})` : hsl(hue, 100, 70, alpha);
        ctx.lineWidth = root ? 1.8 : 1.5;
        ctx.stroke();
        const text = gemText(v);
        const size = Math.min(h * 0.76, (w / Math.max(2, text.length)) * 1.35, 20);
        if (text && size >= 6.5) {
          ctx.font = `800 ${size}px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = root ? `rgba(5, 6, 26, ${alpha})` : `rgba(255,255,255,${alpha})`;
          ctx.fillText(text, g.x, g.y + size * 0.05);
          ctx.textBaseline = 'alphabetic';
        }
      }
    }
  }

  // ── the neck, standing at the front of the road ───────────────────────
  const top = baseY - boardH;
  const wood = ctx.createLinearGradient(0, top, 0, baseY);
  wood.addColorStop(0, 'rgba(30, 22, 44, 0.8)');
  wood.addColorStop(1, 'rgba(16, 11, 26, 0.9)');
  ctx.fillStyle = wood;
  ctx.fillRect(x0, top, right - x0, boardH);
  if (box) {
    const l = cellL(box[0]);
    const r = cellR(Math.min(maxFret, box[1]));
    ctx.fillStyle = 'rgba(130, 115, 235, 0.2)';
    ctx.fillRect(l, top, r - l, boardH);
    ctx.strokeStyle = 'rgba(180, 170, 255, 0.75)';
    ctx.lineWidth = 2;
    ctx.strokeRect(l + 1, top + 1, r - l - 2, boardH - 2);
  }
  const fs = Math.max(9, Math.min(13, fw * 0.3));
  ctx.textAlign = 'center';
  for (let f = 1; f <= maxFret; f++) {
    ctx.strokeStyle = 'rgba(206, 200, 244, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cellR(f), top);
    ctx.lineTo(cellR(f), baseY);
    ctx.stroke();
    const marked = INLAYS.includes(f);
    if (marked) {
      ctx.fillStyle = 'rgba(214, 208, 255, 0.13)';
      const r = Math.min(fw * 0.16, gap * 0.26);
      for (const y of f % 12 === 0 ? [top + boardH * 0.3, top + boardH * 0.7] : [top + boardH / 2]) {
        ctx.beginPath();
        ctx.arc(cellMid(f), y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (marked || fw > 34) {
      ctx.font = `${marked ? 800 : 600} ${fs}px ${FONT}`;
      ctx.fillStyle = marked ? 'rgba(226, 222, 255, 0.92)' : 'rgba(180, 176, 220, 0.5)';
      ctx.fillText(String(f), cellMid(f), baseY + fs + 4);
    }
  }
  ctx.fillStyle = '#e9e6ff';
  ctx.fillRect(cellR(0) - 2, top, 4, boardH); // nut
  for (let s = 0; s < n; s++) {
    ctx.strokeStyle = 'rgba(232, 228, 255, 0.7)';
    ctx.lineWidth = 1 + (n - 1 - s) * 0.45;
    ctx.beginPath();
    ctx.moveTo(x0, stringY(s));
    ctx.lineTo(right, stringY(s));
    ctx.stroke();
    ctx.font = `700 ${fs}px ${FONT}`;
    ctx.fillStyle = 'rgba(206, 200, 244, 0.85)';
    ctx.textAlign = 'right';
    ctx.fillText(s === n - 1 && n > 4 ? o.tuning[s].toLowerCase() : o.tuning[s], x0 - 5, stringY(s) + fs * 0.36);
    ctx.textAlign = 'center';
  }
  // the play line: the face of the neck
  ctx.save();
  ctx.shadowColor = 'rgba(255,255,255,0.8)';
  ctx.shadowBlur = 10;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x0, top, right - x0, boardH);
  ctx.restore();

  const R = Math.max(6.5, Math.min(fw * 0.4, gap * 0.42));
  // on the neck-only view the dots say their job (R, 3, 5, ♭7, 9, 13); the note's name sits beside it when there's room
  const dotText = (v: FretNote) => (marks === 'shapes' || marks === 'none' ? '' : neckOnly ? jobText(dg(v.degree)) : marks === 'degrees' ? dg(v.degree) : v.name);
  const dot = (v: FretNote, hue: number, mode: 'on' | 'soft' | 'ghost', al = 1) => {
    if (v.fret > maxFret) return;
    const x = cellMid(v.fret);
    const y = stringY(v.string);
    const r = mode === 'soft' ? R * 0.6 : R;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (mode === 'ghost') {
      ctx.fillStyle = hsl(hue, 94, 55, 0.26 * al + 0.12);
      ctx.fill();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = hsl(hue, 100, 78, 0.95);
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (mode === 'on') {
      ctx.shadowColor = hsl(hue, 100, 62, 0.95);
      ctx.shadowBlur = 14;
    }
    ctx.fillStyle = mode === 'soft' ? hsl(hue, 70, 44, 0.6) : hsl(hue, 92, 60, 1);
    ctx.fill();
    ctx.restore();
    const root = v.spec === '1' && mode === 'on';
    ctx.strokeStyle = root ? '#fff' : mode === 'soft' ? hsl(hue, 90, 72, 0.6) : 'rgba(5, 6, 26, 0.55)';
    ctx.lineWidth = root ? 2.6 : 1;
    ctx.stroke();
    const text = dotText(v);
    if (text) {
      const size = Math.min(r * (text.length > 2 ? 0.84 : 1.08), 16);
      ctx.font = `800 ${size}px ${FONT}`;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = mode === 'soft' ? 'rgba(255,255,255,0.82)' : inkOn(hue);
      ctx.fillText(text, x, y + size * 0.05);
      ctx.textBaseline = 'alphabetic';
    }
    if (neckOnly && mode === 'on' && gap > 30 && marks !== 'none' && marks !== 'shapes') {
      ctx.font = `700 ${Math.min(11, r * 0.6)}px ${FONT}`;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.textAlign = 'left';
      ctx.fillText(v.name, x + r * 0.78, y - r * 0.72);
      ctx.textAlign = 'center';
    } else if (marks === 'both' && mode === 'on' && gap > 30) {
      ctx.font = `700 ${Math.min(10.5, r * 0.62)}px ${FONT}`;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillText(dg(v.degree), x + r + 1, y - r * 0.55);
    }
  };
  // triad shapes: each one joined up, so three dots read as one grip
  const outline = (e: FretEvent) => {
    for (const sh of e.shapes ?? []) {
      const pts = sh.notes.filter((v) => v.fret <= maxFret).map((v) => ({ x: cellMid(v.fret), y: stringY(v.string) }));
      if (pts.length < 2) continue;
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = byJob ? 'rgba(236, 234, 255, 0.42)' : hsl(chordHue(e.rootPc), 100, 76, 0.5);
      ctx.lineWidth = R * 2 + 8;
      ctx.beginPath();
      pts.forEach((p, i) => ctx[i === 0 ? 'moveTo' : 'lineTo'](p.x, p.y));
      ctx.stroke();
      ctx.restore();
      if (fw > 30) {
        ctx.font = `700 ${Math.min(11, fs)}px ${FONT}`;
        ctx.fillStyle = 'rgba(236, 234, 255, 0.9)';
        ctx.fillText(sh.label, (pts[0].x + pts[pts.length - 1].x) / 2, top - 6);
      }
    }
  };
  const lit = new Set<string>();
  for (const e of current) for (const v of e.dots ?? e.notes) if (!v.soft) lit.add(`${v.string}:${v.fret}`);
  for (const e of current) outline(e);
  for (const e of current) for (const v of e.dots ?? e.notes) if (v.soft && !lit.has(`${v.string}:${v.fret}`)) dot(v, hueOf(e.rootPc, v.spec), 'soft');
  if (next) {
    const soon = Math.max(0, Math.min(1, 1 - (next.start - now) / 4));
    for (const v of next.dots ?? next.notes) if (!v.soft && (!o.calm || v.spec === '1') && !lit.has(`${v.string}:${v.fret}`)) dot(v, hueOf(next.rootPc, v.spec), 'ghost', soon);
  }
  if (neckOnly) approach();
  for (const e of current) for (const v of e.dots ?? e.notes) if (!v.soft) dot(v, hueOf(e.rootPc, v.spec), 'on');

  /**
   * With no road, timing lives on the neck: the next notes get a ring that
   * closes in on its spot as the note gets near (it touches the dot on the
   * beat), and a line of single notes shows the way the hand goes, 1, 2, 3.
   */
  function approach() {
    const coming = o.events
      .filter((e) => e.start > now + 1e-6 && e.start - now < 4 && e.notes.length > 0)
      .sort((a, b) => a.start - b.start)
      .slice(0, 4);
    if (!coming.length) return;
    const line = coming.every((e) => e.notes.length === 1);
    if (line) {
      // the path from what's sounding now through the next few notes
      const from = current.find((e) => e.notes.length === 1)?.notes[0];
      const pts = [...(from ? [from] : []), ...coming.map((e) => e.notes[0])].filter((v) => v.fret <= maxFret).map((v) => ({ x: cellMid(v.fret), y: stringY(v.string) }));
      if (pts.length > 1) {
        ctx.save();
        ctx.setLineDash([5, 6]);
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(236, 234, 255, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        pts.forEach((p, i) => ctx[i === 0 ? 'moveTo' : 'lineTo'](p.x, p.y));
        ctx.stroke();
        ctx.restore();
      }
      coming.forEach((e, i) => {
        const v = e.notes[0];
        if (v.fret > maxFret || lit.has(`${v.string}:${v.fret}`)) return;
        if (i > 0) {
          // further along: a small numbered marker
          const x = cellMid(v.fret);
          const y = stringY(v.string);
          const rr = R * 0.62;
          ctx.beginPath();
          ctx.arc(x, y, rr, 0, Math.PI * 2);
          ctx.fillStyle = hsl(hueOf(e.rootPc, v.spec), 60, 30, 0.85);
          ctx.fill();
          ctx.strokeStyle = hsl(hueOf(e.rootPc, v.spec), 100, 75, 0.7);
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.font = `800 ${Math.min(rr * 1.1, 12)}px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.fillText(String(i + 1), x, y + 1);
          ctx.textBaseline = 'alphabetic';
        }
      });
    }
    // the ring closing in on the very next thing to play
    const first = coming[0];
    const t = Math.max(0, Math.min(1, (first.start - now) / 2)); // starts two beats out
    if (t >= 1) return;
    if (o.calm && current.some((e) => e.symbol === first.symbol)) return;
    const spots = first.dots && !line ? first.dots.filter((d) => !d.soft) : first.notes;
    for (const v of o.calm ? spots.filter((d) => d.spec === '1') : spots) {
      if (v.fret > maxFret) continue;
      const x = cellMid(v.fret);
      const y = stringY(v.string);
      const hue = hueOf(first.rootPc, v.spec);
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, R * (1 + 1.8 * t) + 2, 0, Math.PI * 2);
      ctx.strokeStyle = hsl(hue, 100, 80, 0.35 + 0.6 * (1 - t));
      ctx.lineWidth = 2 + 2 * (1 - t);
      ctx.shadowColor = hsl(hue, 100, 70, 0.8);
      ctx.shadowBlur = 8 * (1 - t);
      ctx.stroke();
      ctx.restore();
      if (line && !lit.has(`${v.string}:${v.fret}`)) dot(v, hue, 'ghost', 1 - t);
    }
  }
}
