import { Note } from 'tonal';
import { mod12, pretty } from '../theory/keys';
import { PlannedChord } from '../theory/voicingPlan';
import { DegreeSpec } from '../theory/voicings';

/**
 * The "voicing highway": a night-time, perspective view of a piano with chord
 * voicings travelling towards the keys. Drawn on a 2D canvas with hand-rolled
 * perspective, so it runs anywhere and stays cheap.
 *
 *  · each chord has its own colour (by root)
 *  · each note carries a shape for its job: ● root ▲ 3rd ■ 5th ◆ 7th ★ extension
 *  · the chord being played lights its keys; the next one glows faintly on them
 */

export interface HighwayEvent {
  /** Unique per pass, e.g. "2:5:0". */
  key: string;
  /** Absolute beats (not wrapped). */
  start: number;
  end: number;
  plan: PlannedChord;
}

export interface HighwayOptions {
  now: number;
  events: HighwayEvent[];
  beatsPerBar: number;
  /** MIDI range to draw; both should be Cs. */
  low?: number;
  high?: number;
  lookahead?: number;
  /** Show the bass player's root when the voicing has none. */
  showBass?: boolean;
  /** Keys currently held on a MIDI keyboard. */
  held?: Set<number>;
  /** Result per event key, for MIDI scoring. */
  results?: Map<string, 'hit' | 'miss'>;
  compact?: boolean;
}

const WHITE = [0, 2, 4, 5, 7, 9, 11];
const isWhite = (m: number) => WHITE.includes(mod12(m));

/** One hue per root, spread so that neighbouring chords in a progression contrast. */
export function chordHue(rootPc: number): number {
  return (mod12(rootPc) * 150 + 205) % 360;
}
export const chordColor = (rootPc: number, alpha = 1, light = 62, sat = 88) => `hsla(${chordHue(rootPc)}, ${sat}%, ${light}%, ${alpha})`;

export function drawShape(ctx: CanvasRenderingContext2D, spec: DegreeSpec, x: number, y: number, r: number) {
  ctx.beginPath();
  if (spec === '1') ctx.arc(x, y, r, 0, Math.PI * 2);
  else if (spec === '3') {
    ctx.moveTo(x, y - r * 1.1);
    ctx.lineTo(x + r, y + r * 0.8);
    ctx.lineTo(x - r, y + r * 0.8);
    ctx.closePath();
  } else if (spec === '5') ctx.rect(x - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7);
  else if (spec === '7') {
    ctx.moveTo(x, y - r * 1.15);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r * 1.15);
    ctx.lineTo(x - r, y);
    ctx.closePath();
  } else {
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 === 0 ? r * 1.15 : r * 0.5;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
  }
}

const frac = (v: number) => v - Math.floor(v);

export function drawHighway(ctx: CanvasRenderingContext2D, W: number, H: number, o: HighwayOptions) {
  const low = o.low ?? 24;
  const high = o.high ?? 96;
  const L = o.lookahead ?? 14;
  const now = o.now;
  const compact = !!o.compact;

  // ── geometry ──────────────────────────────────────────────────────────
  const kbH = Math.min(compact ? 110 : 190, H * (compact ? 0.4 : 0.3));
  const hitY = H - kbH;
  const face = Math.max(8, kbH * 0.09);
  const topEnd = H - 5 - face;
  const cx = W / 2;
  const vy = -H * 0.32;
  const D0 = 7;
  const sF = 1.055;
  const whites: number[] = [];
  for (let m = low; m <= high; m++) if (isWhite(m)) whites.push(m);
  const kw = W * 0.92;
  const w = kw / whites.length;
  const x0 = (W - kw) / 2;
  const keyX = new Map<number, { l: number; r: number; black: boolean }>();
  let wi = 0;
  for (let m = low; m <= high; m++) {
    if (isWhite(m)) {
      keyX.set(m, { l: x0 + wi * w, r: x0 + (wi + 1) * w, black: false });
      wi++;
    } else keyX.set(m, { l: x0 + wi * w - w * 0.3, r: x0 + wi * w + w * 0.3, black: true });
  }
  const proj = (x: number, d: number) => {
    const t = d / (d + D0);
    const s = 1 - t;
    return { x: cx + (x - cx) * s, y: hitY - (hitY - vy) * t, s };
  };
  const front = (x: number, f = 1) => cx + (x - cx) * (1 + (sF - 1) * f);

  // ── night sky ─────────────────────────────────────────────────────────
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#03040b');
  sky.addColorStop(0.5, '#080b22');
  sky.addColorStop(1, '#12173f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) {
    const sx = frac(Math.sin(i * 12.9898) * 43758.5453) * W;
    const sy = frac(Math.sin(i * 78.233) * 12345.678) * hitY * 0.55;
    ctx.fillStyle = `rgba(255,255,255,${0.12 + frac(i * 0.618) * 0.4})`;
    ctx.fillRect(sx, sy, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1);
  }
  const far = proj(cx, L);
  const glow = ctx.createRadialGradient(cx, far.y, 0, cx, far.y, W * 0.5);
  glow.addColorStop(0, 'rgba(124, 92, 255, 0.34)');
  glow.addColorStop(0.5, 'rgba(60, 60, 200, 0.1)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, hitY);

  // ── the road ──────────────────────────────────────────────────────────
  const [nl, nr, fl, fr] = [proj(x0, 0), proj(x0 + kw, 0), proj(x0, L), proj(x0 + kw, L)];
  const road = ctx.createLinearGradient(0, fl.y, 0, hitY);
  road.addColorStop(0, 'rgba(10, 12, 34, 0.15)');
  road.addColorStop(1, 'rgba(24, 28, 78, 0.72)');
  ctx.fillStyle = road;
  ctx.beginPath();
  ctx.moveTo(nl.x, nl.y);
  ctx.lineTo(nr.x, nr.y);
  ctx.lineTo(fr.x, fr.y);
  ctx.lineTo(fl.x, fl.y);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 1;
  for (const m of whites) {
    const pc = mod12(m);
    if (pc !== 0 && pc !== 5) continue;
    const k = keyX.get(m)!;
    const a = proj(k.l, 0);
    const b = proj(k.l, L);
    ctx.strokeStyle = pc === 0 ? 'rgba(160, 170, 255, 0.16)' : 'rgba(160, 170, 255, 0.07)';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (let b = Math.ceil(now); b < now + L; b++) {
    const d = b - now;
    const p = proj(x0, d);
    const q = proj(x0 + kw, d);
    const bar = ((b % o.beatsPerBar) + o.beatsPerBar) % o.beatsPerBar === 0;
    ctx.strokeStyle = `rgba(190, 200, 255, ${(1 - d / L) * (bar ? 0.4 : 0.1)})`;
    ctx.lineWidth = bar ? 1.6 : 1;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(q.x, q.y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(150, 130, 255, 0.5)';
  ctx.lineWidth = 2;
  for (const [a, b] of [[nl, fl], [nr, fr]] as const) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // ── chords on the road ────────────────────────────────────────────────
  const visible = o.events.filter((e) => e.end > now && e.start - now < L).sort((a, b) => b.start - a.start);
  const current = visible.filter((e) => e.start <= now);
  const upcoming = visible.filter((e) => e.start > now);
  const next = upcoming[upcoming.length - 1];

  type Voiced = { midi: number; spec: DegreeSpec; degree: string; bass?: boolean };
  const notesOf = (e: HighwayEvent): Voiced[] => {
    const v: Voiced[] = e.plan.voicing.notes.map((n) => ({ midi: n.midi, spec: n.spec, degree: n.degree }));
    if (o.showBass && e.plan.bass !== null) v.unshift({ midi: e.plan.bass, spec: '1', degree: '1', bass: true });
    return v;
  };

  for (const e of visible) {
    const d0 = Math.max(0, e.start - now);
    const d1 = Math.min(L, e.end - now - 0.14);
    if (d1 <= d0) continue;
    const isCurrent = e.start <= now;
    const isNext = e === next;
    const hue = chordHue(e.plan.chord.rootPc);
    const fade = 1 - d0 / L;
    const alpha = isCurrent ? 0.96 : isNext ? 0.66 : 0.14 + 0.3 * fade;
    let minX = Infinity;
    let maxX = -Infinity;
    let lift0 = 0;

    for (const n of notesOf(e)) {
      const k = keyX.get(n.midi);
      if (!k) continue;
      const inset = (k.r - k.l) * (k.black ? 0.06 : 0.13);
      const xl = k.l + inset;
      const xr = k.r - inset;
      const [a, b, c, d] = [proj(xl, d0), proj(xr, d0), proj(xr, d1), proj(xl, d1)];
      const th = (k.black ? 15 : 9) * (compact ? 0.7 : 1);
      const la = th * a.s;
      const lc = th * c.s;
      lift0 = la;
      minX = Math.min(minX, a.x);
      maxX = Math.max(maxX, b.x);
      const an = n.bass ? alpha * 0.5 : alpha;

      ctx.save();
      if (isCurrent || isNext) {
        ctx.shadowColor = `hsla(${hue}, 100%, 65%, ${isCurrent ? 0.9 : 0.5})`;
        ctx.shadowBlur = isCurrent ? 22 : 10;
      }
      // front face
      ctx.fillStyle = `hsla(${hue}, 80%, ${k.black ? 30 : 38}%, ${an})`;
      ctx.fillRect(a.x, a.y - la, b.x - a.x, la);
      // top face
      const g = ctx.createLinearGradient(0, a.y, 0, c.y);
      g.addColorStop(0, `hsla(${hue}, 92%, ${k.black ? 56 : 66}%, ${an})`);
      g.addColorStop(1, `hsla(${hue}, 92%, ${k.black ? 42 : 52}%, ${an * 0.55})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y - la);
      ctx.lineTo(b.x, b.y - la);
      ctx.lineTo(c.x, c.y - lc);
      ctx.lineTo(d.x, d.y - lc);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = `hsla(${hue}, 100%, 84%, ${an * (n.bass ? 0.9 : 0.75)})`;
      ctx.lineWidth = 1;
      if (n.bass) ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);

      // the note's job, riding on the leading edge
      if (!isCurrent && !n.bass) {
        const dm = d0 + Math.min(0.4, (d1 - d0) / 2);
        const m = proj((xl + xr) / 2, dm);
        const r = Math.max(2.5, (xr - xl) * 0.34 * m.s);
        ctx.fillStyle = `rgba(255,255,255,${isNext ? 0.95 : 0.45 + 0.3 * fade})`;
        drawShape(ctx, n.spec, m.x, m.y - th * m.s, r);
        ctx.fill();
      }
    }

    // chord name travelling with its blocks
    if (!isCurrent && minX < Infinity) {
      const p = proj(cx, d0);
      const size = Math.max(11, (compact ? 24 : 34) * p.s);
      ctx.font = `800 ${size}px 'Avenir Next', 'Segoe UI', system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(3, 4, 14, 0.85)';
      ctx.fillStyle = `hsla(${hue}, 100%, 78%, ${isNext ? 1 : 0.5 + 0.4 * fade})`;
      const ty = p.y - lift0 - size * 0.55;
      const tx = (minX + maxX) / 2;
      ctx.strokeText(pretty(e.plan.symbol), tx, ty);
      ctx.fillText(pretty(e.plan.symbol), tx, ty);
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
  ctx.lineTo(x0 + kw, hitY);
  ctx.stroke();
  ctx.restore();

  // ── the piano ─────────────────────────────────────────────────────────
  const lit = new Map<number, { v: Voiced; hue: number }>();
  for (const e of current) for (const v of notesOf(e)) lit.set(v.midi, { v, hue: chordHue(e.plan.chord.rootPc) });
  const ghost = new Map<number, { v: Voiced; hue: number }>();
  let ghostAlpha = 0;
  if (next) {
    ghostAlpha = 0.14 + 0.3 * Math.max(0, Math.min(1, 1 - (next.start - now) / 4));
    for (const v of notesOf(next)) if (!v.bass) ghost.set(v.midi, { v, hue: chordHue(next.plan.chord.rootPc) });
  }
  const fs = Math.max(8, Math.min(14, w * 0.46));

  const keyPath = (k: { l: number; r: number }, y1: number, f: number, press = 0) => {
    ctx.beginPath();
    ctx.moveTo(k.l + 0.6, hitY);
    ctx.lineTo(k.r - 0.6, hitY);
    ctx.lineTo(front(k.r, f) - 0.6, y1 + press);
    ctx.lineTo(front(k.l, f) + 0.6, y1 + press);
    ctx.closePath();
  };
  const labelKey = (m: number, k: { l: number; r: number; black: boolean }, yEnd: number, entry: { v: Voiced; hue: number }, ghosted: boolean) => {
    const mx = (front(k.l, k.black ? 0.6 : 1) + front(k.r, k.black ? 0.6 : 1)) / 2;
    const r = Math.max(3, (k.r - k.l) * (k.black ? 0.3 : 0.24));
    ctx.textAlign = 'center';
    if (ghosted) {
      ctx.fillStyle = `hsla(${entry.hue}, 100%, 82%, ${0.5 + ghostAlpha})`;
      drawShape(ctx, entry.v.spec, mx, yEnd - (k.black ? 14 : fs * 3.4), r * 0.85);
      ctx.fill();
      return;
    }
    ctx.fillStyle = '#fff';
    drawShape(ctx, entry.v.spec, mx, yEnd - (k.black ? fs * 2.6 : fs * 3.7), r);
    ctx.fill();
    if (!compact || !k.black) {
      ctx.font = `800 ${k.black ? fs * 0.8 : fs}px 'Avenir Next', 'Segoe UI', system-ui, sans-serif`;
      ctx.fillText(entry.v.bass ? 'bass' : entry.v.degree, mx, yEnd - (k.black ? fs * 0.9 : fs * 1.9));
    }
    if (!k.black) {
      ctx.font = `600 ${fs * 0.78}px 'Avenir Next', 'Segoe UI', system-ui, sans-serif`;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillText(pretty(Note.pitchClass(Note.fromMidi(m))), mx, yEnd - fs * 0.6);
    }
  };

  for (const m of whites) {
    const k = keyX.get(m)!;
    const on = lit.get(m);
    const gh = ghost.get(m);
    const press = on ? 3 : 0;
    ctx.save();
    if (on) {
      ctx.shadowColor = `hsla(${on.hue}, 100%, 60%, 0.95)`;
      ctx.shadowBlur = 24;
    }
    const g = ctx.createLinearGradient(0, hitY, 0, topEnd);
    if (on) {
      g.addColorStop(0, `hsla(${on.hue}, 85%, ${on.v.bass ? 34 : 46}%, 1)`);
      g.addColorStop(1, `hsla(${on.hue}, 92%, ${on.v.bass ? 46 : 62}%, 1)`);
    } else {
      g.addColorStop(0, '#b9b6d6');
      g.addColorStop(0.25, '#e6e3f6');
      g.addColorStop(1, '#f7f5ff');
    }
    ctx.fillStyle = g;
    keyPath(k, topEnd, 1, press);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(8, 8, 30, 0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // front face
    ctx.fillStyle = on ? `hsla(${on.hue}, 70%, 30%, 1)` : '#8f8bb0';
    ctx.fillRect(front(k.l) + 0.6, topEnd + press, front(k.r) - front(k.l) - 1.2, face - press);
    if (gh && !on) {
      ctx.fillStyle = `hsla(${gh.hue}, 95%, 66%, ${ghostAlpha})`;
      keyPath(k, topEnd, 1);
      ctx.fill();
      ctx.strokeStyle = `hsla(${gh.hue}, 100%, 78%, ${0.45 + ghostAlpha})`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      labelKey(m, k, topEnd, gh, true);
    }
    if (on) labelKey(m, k, topEnd + press, on, false);
    else if (!gh && mod12(m) === 0 && !compact) {
      ctx.font = `600 ${fs * 0.72}px 'Avenir Next', 'Segoe UI', system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(30, 30, 70, 0.45)';
      ctx.fillText(`C${Math.floor(m / 12) - 1}`, (front(k.l) + front(k.r)) / 2, topEnd - 5);
    }
    if (o.held?.has(m)) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      keyPath(k, topEnd, 1, press);
      ctx.stroke();
    }
  }
  const blackEnd = hitY + (topEnd - hitY) * 0.62;
  for (let m = low; m <= high; m++) {
    if (isWhite(m)) continue;
    const k = keyX.get(m)!;
    const on = lit.get(m);
    const gh = ghost.get(m);
    ctx.save();
    if (on) {
      ctx.shadowColor = `hsla(${on.hue}, 100%, 60%, 0.95)`;
      ctx.shadowBlur = 22;
    } else {
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 3;
    }
    const g = ctx.createLinearGradient(0, hitY, 0, blackEnd);
    if (on) {
      g.addColorStop(0, `hsla(${on.hue}, 85%, 40%, 1)`);
      g.addColorStop(1, `hsla(${on.hue}, 95%, 58%, 1)`);
    } else {
      g.addColorStop(0, '#0b0b18');
      g.addColorStop(0.85, '#26263f');
      g.addColorStop(1, '#3a3a5c');
    }
    ctx.fillStyle = g;
    keyPath(k, blackEnd, 0.62);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = on ? `hsla(${on.hue}, 70%, 26%, 1)` : '#04040a';
    ctx.fillRect(front(k.l, 0.62) + 0.6, blackEnd, front(k.r, 0.62) - front(k.l, 0.62) - 1.2, face * 0.55);
    if (gh && !on) {
      ctx.fillStyle = `hsla(${gh.hue}, 95%, 62%, ${ghostAlpha + 0.12})`;
      keyPath(k, blackEnd, 0.62);
      ctx.fill();
      ctx.strokeStyle = `hsla(${gh.hue}, 100%, 78%, ${0.5 + ghostAlpha})`;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      labelKey(m, k, blackEnd, gh, true);
    }
    if (on) labelKey(m, k, blackEnd, on, false);
    if (o.held?.has(m)) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      keyPath(k, blackEnd, 0.62);
      ctx.stroke();
    }
  }
}
