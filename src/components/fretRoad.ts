import { pretty } from '../theory/keys';
import { DegreeSpec } from '../theory/voicings';
import { chordHue, ColourMode, FONT, JOB_HUES, MarkMode, NameMode, nameSprite } from './highway';

/**
 * The night road for fretted instruments, laid out the way the real-guitar
 * games do it: the neck stands across the bottom of the screen (nut on the left,
 * lowest string at the bottom, like tab), every fret is a lane running into the
 * distance, and notes fly towards the neck at the height of their string — so a
 * note arrives exactly on the string and fret where it is played, and a chord
 * arrives already in the shape of its grip.
 */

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
   */
  layout?: 'highway' | 'tab';
}

const frac = (v: number) => v - Math.floor(v);
const INLAYS = [3, 5, 7, 9, 12, 15];

export function drawFretRoad(ctx: CanvasRenderingContext2D, W: number, H: number, o: FretRoadOptions) {
  const L = o.lookahead ?? 14;
  const now = o.now;
  const n = o.tuning.length;
  const maxFret = o.maxFret ?? 12;
  const marks = o.marks ?? 'names';
  const byJob = o.colour === 'job';
  const hueOf = (rootPc: number, spec: DegreeSpec) => (byJob ? JOB_HUES[spec] : chordHue(rootPc));
  const hsl = (h: number, s: number, l: number, a: number) => `hsla(${h}, ${s}%, ${l}%, ${Math.max(0, Math.min(1, a))})`;

  // ── geometry ──────────────────────────────────────────────────────────
  const neckW = W * 0.93;
  const x0 = (W - neckW) / 2 + (W > 700 ? 8 : 6);
  const fw = (neckW - 8) / (maxFret + 0.5); // the open-string slot before the nut is half a fret wide
  const openW = fw * 0.5;
  const cellL = (f: number) => (f <= 0 ? x0 : x0 + openW + (f - 1) * fw);
  const cellR = (f: number) => (f <= 0 ? x0 + openW : cellL(f) + fw);
  const cellMid = (f: number) => (cellL(f) + cellR(f)) / 2;
  const right = cellR(maxFret);
  const gap = Math.max(17, Math.min(44, (H * 0.34) / n)); // distance between strings
  const boardH = n * gap;
  const baseY = H - (W > 700 ? 30 : 24); // where the road meets the foot of the neck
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
    const sub = (v: FretNote) => (marks === 'names' ? v.name : marks === 'degrees' ? v.degree : marks === 'both' ? `${v.name} ${v.degree}` : '');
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

  if (o.layout === 'tab') drawTab();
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
    const gemText = (v: FretNote) => (marks === 'degrees' ? v.degree : marks === 'shapes' || marks === 'none' ? '' : v.name);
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
  const dotText = (v: FretNote) => (marks === 'degrees' ? v.degree : marks === 'shapes' || marks === 'none' ? '' : v.name);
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
      ctx.fillStyle = mode === 'soft' ? 'rgba(255,255,255,0.82)' : 'rgba(5, 6, 26, 0.95)';
      ctx.fillText(text, x, y + size * 0.05);
      ctx.textBaseline = 'alphabetic';
    }
    if (marks === 'both' && mode === 'on' && gap > 30) {
      ctx.font = `700 ${Math.min(10.5, r * 0.62)}px ${FONT}`;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillText(v.degree, x + r + 1, y - r * 0.55);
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
    for (const v of next.dots ?? next.notes) if (!v.soft && !lit.has(`${v.string}:${v.fret}`)) dot(v, hueOf(next.rootPc, v.spec), 'ghost', soon);
  }
  for (const e of current) for (const v of e.dots ?? e.notes) if (!v.soft) dot(v, hueOf(e.rootPc, v.spec), 'on');
}
