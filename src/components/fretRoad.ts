import { pretty } from '../theory/keys';
import { DegreeSpec } from '../theory/voicings';
import { chordHue, ColourMode, FONT, JOB_HUES, MarkMode, NameMode, nameSprite } from './highway';

/**
 * The night road for fretted instruments. Each string is a lane (lowest string
 * on the left, the way a chord box is drawn), notes come down their string
 * carrying a fret number, and they land on a fretboard drawn like a chord box:
 * strings running on from the lanes, nut at the play line, frets going down.
 */

export interface FretNote {
  /** Index into the tuning, 0 = lowest string. */
  string: number;
  fret: number;
  spec: DegreeSpec;
  degree: string;
  name: string;
  /** A scale tone that isn't in the chord: shown small on the neck, never on the road. */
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
  /** What travels down the road. */
  notes: FretNote[];
  /** What lights on the neck while this is current (defaults to `notes`). */
  dots?: FretNote[];
}

export interface FretRoadOptions {
  now: number;
  events: FretEvent[];
  beatsPerBar: number;
  /** Number of strings. */
  strings: number;
  /** The position being played in, as [lowest fret, highest fret]. */
  position: [number, number];
  lookahead?: number;
  maxFret?: number;
  /** Letter name of each open string, lowest first, printed under the neck. */
  tuning?: string[];
  marks?: MarkMode;
  colour?: ColourMode;
  chordNames?: NameMode;
}

const frac = (v: number) => v - Math.floor(v);
const INLAYS = [3, 5, 7, 9, 12];

export function drawFretRoad(ctx: CanvasRenderingContext2D, W: number, H: number, o: FretRoadOptions) {
  const L = o.lookahead ?? 14;
  const now = o.now;
  const n = o.strings;
  const maxFret = o.maxFret ?? 12;
  const marks = o.marks ?? 'names';
  const byJob = o.colour === 'job';
  const hueOf = (rootPc: number, spec: DegreeSpec) => (byJob ? JOB_HUES[spec] : chordHue(rootPc));
  const hsl = (h: number, s: number, l: number, a: number) => `hsla(${h}, ${s}%, ${l}%, ${Math.max(0, Math.min(1, a))})`;

  // ── geometry ──────────────────────────────────────────────────────────
  const neckW = Math.min(W * 0.92, 150 + n * 82);
  const boardH = Math.min(H * 0.44, 380);
  const hitY = H - boardH - 8;
  const x0 = (W - neckW) / 2;
  const lw = neckW / n;
  const cx = W / 2;
  const D0 = 7;
  const tFar = L / (L + D0);
  const vy = hitY * (1 - 1 / tFar) + H * 0.03;
  const proj = (x: number, d: number) => {
    const t = d / (d + D0);
    return { x: cx + (x - cx) * (1 - t), y: hitY - (hitY - vy) * t, s: 1 - t };
  };
  const laneX = (s: number) => x0 + (s + 0.5) * lw;
  const fretGap = (boardH - (o.tuning ? 30 : 14)) / (maxFret + 0.35);
  /** Middle of the space you press for a fret; fret 0 (open string) sits on the nut. */
  const fretY = (f: number) => (f === 0 ? hitY + 2 : hitY + 10 + (f - 0.5) * fretGap);
  const wireY = (f: number) => hitY + 10 + f * fretGap;

  // ── night sky ─────────────────────────────────────────────────────────
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#03040b');
  sky.addColorStop(0.5, '#080b22');
  sky.addColorStop(1, '#12173f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.12 + frac(i * 0.618) * 0.4})`;
    ctx.fillRect(frac(Math.sin(i * 12.9898) * 43758.5453) * W, frac(Math.sin(i * 78.233) * 12345.678) * hitY * 0.6, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1);
  }
  const far = proj(cx, L);
  const glow = ctx.createRadialGradient(cx, far.y, 0, cx, far.y, W * 0.5);
  glow.addColorStop(0, 'rgba(124, 92, 255, 0.34)');
  glow.addColorStop(0.5, 'rgba(60, 60, 200, 0.1)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, hitY);

  // ── the road: one lane per string ─────────────────────────────────────
  const [nl, nr, fl, fr] = [proj(x0, 0), proj(x0 + neckW, 0), proj(x0, L), proj(x0 + neckW, L)];
  const fadeUp = (a: string, b: string) => {
    const g = ctx.createLinearGradient(0, fl.y, 0, hitY);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  };
  ctx.fillStyle = fadeUp('rgba(10, 12, 34, 0.2)', 'rgba(30, 34, 92, 0.8)');
  ctx.beginPath();
  ctx.moveTo(nl.x, nl.y);
  ctx.lineTo(nr.x, nr.y);
  ctx.lineTo(fr.x, fr.y);
  ctx.lineTo(fl.x, fl.y);
  ctx.closePath();
  ctx.fill();
  for (let s = 0; s <= n; s++) {
    const a = proj(x0 + s * lw, 0);
    const b = proj(x0 + s * lw, L);
    ctx.strokeStyle = fadeUp('rgba(6, 8, 30, 0)', s === 0 || s === n ? 'rgba(150, 130, 255, 0.55)' : 'rgba(6, 8, 30, 0.6)');
    ctx.lineWidth = s === 0 || s === n ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  // the strings themselves, running up the middle of each lane (thicker = lower)
  for (let s = 0; s < n; s++) {
    const a = proj(laneX(s), 0);
    const b = proj(laneX(s), L);
    ctx.strokeStyle = fadeUp('rgba(220, 215, 255, 0)', 'rgba(220, 215, 255, 0.5)');
    ctx.lineWidth = 1 + (n - 1 - s) * 0.38;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (let b = Math.ceil(now); b < now + L; b++) {
    const d = b - now;
    const p = proj(x0, d);
    const q = proj(x0 + neckW, d);
    const bar = ((b % o.beatsPerBar) + o.beatsPerBar) % o.beatsPerBar === 0;
    ctx.strokeStyle = `rgba(190, 200, 255, ${(1 - d / L) * (bar ? 0.42 : 0.1)})`;
    ctx.lineWidth = bar ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
  }

  const visible = o.events.filter((e) => e.end > now && e.start - now < L).sort((a, b) => b.start - a.start);
  const current = visible.filter((e) => e.start <= now);
  const next = [...visible].reverse().find((e) => e.start > now && e.notes.length > 0);

  // ── chord names painted on the road ───────────────────────────────────
  if ((o.chordNames ?? 'road') !== 'off') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, hitY);
    ctx.clip();
    const span = hitY - vy;
    for (const e of visible) {
      if (e.label === null) continue;
      const len = e.end - e.start;
      const sp = nameSprite(pretty(e.label), byJob ? '#eceaff' : `hsl(${chordHue(e.rootPc)}, 75%, 90%)`);
      const aspect = sp.width / sp.height;
      let width = Math.min(Math.max(42, Math.min(110, neckW * 0.16)) * aspect, neckW * 0.7);
      const offset = Math.min(0.7, len * 0.3);
      const room = len - offset - 0.25;
      const arriving = e.start - now + offset;
      const near = Math.max(0.12, arriving);
      const t = near / (near + D0) + ((width / aspect) * proj(cx, near).s * 0.62) / span;
      let depth = t >= 0.97 ? L : (t * D0) / (1 - t) - near;
      if (depth > room) {
        width *= room / depth;
        depth = room;
      }
      const at = Math.min(near, e.end - now - 0.2 - depth);
      if (at >= L || depth <= 0) continue;
      ctx.globalAlpha = e.start <= now ? 0.5 : e.start - now < 4.5 ? 0.6 : 0.22 + 0.3 * (1 - (e.start - now) / L);
      for (let i = 0; i < 14; i++) {
        const p0 = proj(cx, at + (depth * i) / 14);
        const p1 = proj(cx, at + (depth * (i + 1)) / 14);
        const dw = width * (p0.s + p1.s) * 0.5;
        ctx.drawImage(sp, 0, sp.height * (1 - (i + 1) / 14), sp.width, sp.height / 14, cx - dw / 2, p1.y, dw, p0.y - p1.y + 0.6);
      }
    }
    ctx.restore();
  }

  // ── notes on the road ─────────────────────────────────────────────────
  const tag = (text: string, x: number, y: number, size: number, hue: number, root: boolean, al: number, sub = '') => {
    ctx.font = `800 ${size}px ${FONT}`;
    let tw = ctx.measureText(text).width;
    if (sub) {
      ctx.font = `700 ${size * 0.62}px ${FONT}`;
      tw = Math.max(tw, ctx.measureText(sub).width);
    }
    const bw = Math.max(size * 1.3, tw + size * 0.5);
    const bh = size * (sub ? 1.95 : 1.3);
    const r = Math.min(bw, bh) * 0.3;
    const [l, t] = [x - bw / 2, y - bh / 2];
    ctx.beginPath();
    ctx.moveTo(l + r, t);
    ctx.arcTo(l + bw, t, l + bw, t + bh, r);
    ctx.arcTo(l + bw, t + bh, l, t + bh, r);
    ctx.arcTo(l, t + bh, l, t, r);
    ctx.arcTo(l, t, l + bw, t, r);
    ctx.closePath();
    ctx.fillStyle = root ? hsl(hue, 96, 68, al) : `rgba(5, 6, 26, ${0.9 * al})`;
    ctx.fill();
    ctx.strokeStyle = root ? `rgba(255,255,255,${0.9 * al})` : hsl(hue, 100, 72, al);
    ctx.lineWidth = root ? 1.5 : 1.2;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = root ? `rgba(5, 6, 26, ${al})` : `rgba(255,255,255,${al})`;
    ctx.font = `800 ${size}px ${FONT}`;
    ctx.fillText(text, x, y + size * 0.04 - (sub ? size * 0.3 : 0));
    if (sub) {
      ctx.font = `700 ${size * 0.62}px ${FONT}`;
      ctx.fillText(sub, x, y + size * 0.56);
    }
    ctx.textBaseline = 'alphabetic';
    return bh;
  };
  const subOf = (v: FretNote) => (marks === 'names' ? v.name : marks === 'degrees' ? v.degree : marks === 'both' ? `${v.name} ${v.degree}` : '');

  for (const e of visible) {
    const d0 = Math.max(0, e.start - now);
    const d1 = Math.min(L, e.end - now - 0.14);
    if (d1 <= d0) continue;
    const isCurrent = e.start <= now;
    const isNext = e === next;
    const fade = 1 - d0 / L;
    const alpha = isCurrent ? 0.96 : isNext ? 0.7 : 0.16 + 0.32 * fade;
    const perString = new Map<number, FretNote[]>();
    for (const v of e.notes) perString.set(v.string, [...(perString.get(v.string) ?? []), v]);
    const tags: { v: FretNote; x: number; y: number; s: number; hue: number; row: number }[] = [];
    for (const [s, list] of perString) {
      list.sort((a, b) => a.fret - b.fret);
      list.forEach((v, i) => {
        // two notes on one string share its lane, side by side
        const half = lw * (list.length > 1 ? 0.2 : 0.27);
        const mid = laneX(s) + (list.length > 1 ? (i - (list.length - 1) / 2) * lw * 0.46 : 0);
        const hue = hueOf(e.rootPc, v.spec);
        const [a, b, c, d] = [proj(mid - half, d0), proj(mid + half, d0), proj(mid + half, d1), proj(mid - half, d1)];
        const la = 9 * a.s;
        const lc = 9 * c.s;
        ctx.save();
        if (isCurrent || isNext) {
          ctx.shadowColor = hsl(hue, 100, 65, isCurrent ? 0.9 : 0.5);
          ctx.shadowBlur = isCurrent ? 22 : 10;
        }
        ctx.fillStyle = hsl(hue, 82, 46, alpha);
        ctx.fillRect(a.x, a.y - la, b.x - a.x, la);
        const g = ctx.createLinearGradient(0, a.y, 0, c.y);
        g.addColorStop(0, hsl(hue, 96, 72, alpha));
        g.addColorStop(1, hsl(hue, 94, 58, alpha * 0.55));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y - la);
        ctx.lineTo(b.x, b.y - la);
        ctx.lineTo(c.x, c.y - lc);
        ctx.lineTo(d.x, d.y - lc);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        ctx.strokeStyle = hsl(hue, 100, 90, alpha * 0.75);
        ctx.lineWidth = 1;
        ctx.stroke();
        if (!isCurrent) tags.push({ v, x: (a.x + b.x) / 2, y: a.y - la, s: a.s, hue, row: i });
      });
    }
    // every note carries its fret number; the note name or degree rides underneath
    for (const t of tags) {
      const size = Math.min(24, lw * 0.36) * t.s;
      if (size < 7) continue;
      const sub = size > 11 ? subOf(t.v) : '';
      const bh = size * (sub ? 1.95 : 1.3);
      tag(String(t.v.fret), t.x, t.y - bh / 2 - 2 - t.row * (bh + 1), size, t.hue, t.v.spec === '1', isNext ? 1 : 0.55 + 0.4 * fade, sub);
    }
  }

  // ── play line ─────────────────────────────────────────────────────────
  ctx.save();
  ctx.shadowColor = 'rgba(255,255,255,0.9)';
  ctx.shadowBlur = 14;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(x0, hitY);
  ctx.lineTo(x0 + neckW, hitY);
  ctx.stroke();
  ctx.restore();

  // ── the neck, drawn like a chord box ──────────────────────────────────
  const wood = ctx.createLinearGradient(0, hitY, 0, H);
  wood.addColorStop(0, '#241a2e');
  wood.addColorStop(1, '#120d1c');
  ctx.fillStyle = wood;
  ctx.fillRect(x0, hitY, neckW, boardH);
  // the position being played in stays bright; the rest of the neck is dimmed
  const [pLo, pHi] = o.position;
  const bandTop = pLo <= 0 ? hitY : wireY(pLo - 1);
  const bandBot = wireY(Math.min(maxFret, pHi));
  ctx.fillStyle = 'rgba(120, 110, 220, 0.16)';
  ctx.fillRect(x0, bandTop, neckW, bandBot - bandTop);
  ctx.strokeStyle = 'rgba(170, 160, 255, 0.5)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x0 + 0.75, bandTop + 0.75, neckW - 1.5, bandBot - bandTop - 1.5);
  const fs = Math.max(8.5, Math.min(13, fretGap * 0.52));
  ctx.textAlign = 'center';
  for (let f = 1; f <= maxFret; f++) {
    ctx.strokeStyle = 'rgba(200, 196, 240, 0.38)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x0, wireY(f));
    ctx.lineTo(x0 + neckW, wireY(f));
    ctx.stroke();
    if (INLAYS.includes(f)) {
      ctx.fillStyle = 'rgba(210, 205, 255, 0.14)';
      ctx.beginPath();
      ctx.arc(cx, fretY(f), Math.min(fretGap * 0.24, 7), 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `700 ${fs}px ${FONT}`;
      ctx.fillStyle = 'rgba(200, 196, 240, 0.75)';
      ctx.textAlign = 'right';
      ctx.fillText(String(f), x0 - 7, fretY(f) + fs * 0.36);
      ctx.textAlign = 'center';
    }
  }
  for (let s = 0; s < n; s++) {
    ctx.strokeStyle = 'rgba(226, 222, 255, 0.62)';
    ctx.lineWidth = 1 + (n - 1 - s) * 0.42;
    ctx.beginPath();
    ctx.moveTo(laneX(s), hitY);
    ctx.lineTo(laneX(s), H - (o.tuning ? 24 : 8));
    ctx.stroke();
    if (o.tuning?.[s]) {
      ctx.font = `700 ${Math.min(13, lw * 0.24)}px ${FONT}`;
      ctx.fillStyle = 'rgba(200, 196, 240, 0.8)';
      ctx.fillText(o.tuning[s], laneX(s), H - 11);
    }
  }
  // nut
  ctx.fillStyle = '#e9e6ff';
  ctx.fillRect(x0, hitY + 6, neckW, 4);

  const R = Math.max(6, Math.min(lw * 0.3, fretGap * 0.44));
  const dotText = (v: FretNote) => (marks === 'degrees' ? v.degree : marks === 'shapes' || marks === 'none' ? '' : v.name);
  const dot = (v: FretNote, hue: number, mode: 'on' | 'soft' | 'ghost', al = 1) => {
    if (v.fret > maxFret) return;
    const x = laneX(v.string);
    const y = fretY(v.fret);
    const r = mode === 'soft' ? R * 0.62 : R;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (mode === 'ghost') {
      ctx.fillStyle = hsl(hue, 94, 55, 0.28 * al + 0.1);
      ctx.fill();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = hsl(hue, 100, 76, 0.95);
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
      return;
    }
    if (mode === 'on') {
      ctx.shadowColor = hsl(hue, 100, 62, 0.95);
      ctx.shadowBlur = 16;
    }
    ctx.fillStyle = mode === 'soft' ? hsl(hue, 70, 46, 0.55) : hsl(hue, 92, 58, 1);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = v.spec === '1' && mode === 'on' ? '#fff' : mode === 'soft' ? hsl(hue, 90, 72, 0.6) : 'rgba(5, 6, 26, 0.55)';
    ctx.lineWidth = v.spec === '1' && mode === 'on' ? 2.4 : 1;
    ctx.stroke();
    const text = dotText(v);
    if (text) {
      const size = Math.min(r * (text.length > 2 ? 0.86 : 1.1), 15) * (mode === 'soft' ? 0.92 : 1);
      ctx.font = `800 ${size}px ${FONT}`;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = mode === 'soft' ? 'rgba(255,255,255,0.8)' : 'rgba(5, 6, 26, 0.95)';
      ctx.fillText(text, x, y + size * 0.05);
      ctx.textBaseline = 'alphabetic';
    }
  };
  const lit = new Set<string>();
  for (const e of current) for (const v of e.dots ?? e.notes) if (!v.soft) lit.add(`${v.string}:${v.fret}`);
  // softer scale tones first, then what's coming, then what to play now on top
  for (const e of current) for (const v of e.dots ?? e.notes) if (v.soft && !lit.has(`${v.string}:${v.fret}`)) dot(v, hueOf(e.rootPc, v.spec), 'soft');
  if (next) {
    const soon = Math.max(0, Math.min(1, 1 - (next.start - now) / 4));
    for (const v of next.dots ?? next.notes) if (!v.soft && !lit.has(`${v.string}:${v.fret}`)) dot(v, hueOf(next.rootPc, v.spec), 'ghost', soon);
  }
  for (const e of current) for (const v of e.dots ?? e.notes) if (!v.soft) dot(v, hueOf(e.rootPc, v.spec), 'on');
}
