import { mod12 } from '../theory/keys';
import { DegreeSpec } from '../theory/voicings';
import { chordColor, FONT, JOB_HUES } from './highway';

/**
 * The listen view's falling notes: every transcribed note drops onto a keyboard at the
 * bottom, coloured by the job it does in the chord sounding at the time (root, 3rd, 5th,
 * 7th, colour tones, grey for passing notes). The melody is outlined. Chord changes and key
 * changes cross the road as lines with their names.
 */
export interface KeysNote {
  t0: number;
  t1: number;
  midi: number;
  vel: number;
  melody: boolean;
}
export interface KeysMark {
  t: number;
  label: string;
  sub?: string;
  kind: 'chord' | 'key';
  rootPc?: number;
}
export interface ListenKeysOptions {
  now: number;
  /** Seconds of music between the top of the road and the keyboard. */
  ahead: number;
  notes: KeysNote[];
  /** Chord root (pc) and chord tones (pcs, root first) at a moment, for colouring. */
  chordAt: (t: number) => { rootPc: number; pcs: number[] } | null;
  marks: KeysMark[];
  low: number;
  high: number;
  /** 'all' or 'melody' (everything else faint). */
  show: 'all' | 'melody';
}

const isBlack = (m: number) => [1, 3, 6, 8, 10].includes(mod12(m));
const GREY = 'rgba(190, 186, 220, ';

/** The job a pitch does over a chord: the same colour code as Night Keys (null = a passing note). */
export function jobOf(midi: number, chord: { rootPc: number; pcs: number[] } | null): DegreeSpec | null {
  if (!chord) return null;
  const iv = mod12(midi - chord.rootPc);
  const inChord = chord.pcs.includes(mod12(midi));
  if (iv === 0) return '1';
  if (inChord && (iv === 3 || iv === 4)) return '3';
  if (inChord && (iv === 6 || iv === 7 || iv === 8)) return '5';
  if (inChord && (iv === 9 || iv === 10 || iv === 11)) return '7';
  if (iv === 2 || iv === 1 || iv === 3) return '9';
  if (iv === 5 || iv === 6) return '11';
  if (iv === 9 || iv === 8) return '13';
  return null;
}

export function drawListenKeys(ctx: CanvasRenderingContext2D, W: number, H: number, o: ListenKeysOptions) {
  ctx.clearRect(0, 0, W, H);
  const small = W < 700;
  const kbH = Math.max(70, Math.min(150, H * 0.2));
  // fit the keyboard: from a C to a B around the notes, no more than 3 octaves on a phone, 5 on a wide screen
  const maxSpan = W < 700 ? 36 : W < 1100 ? 48 : 60;
  let lo = o.low - 1;
  let hi = o.high + 1;
  if (hi - lo + 1 > maxSpan) {
    // slide the window to where it covers the most notes (melody notes count double)
    const count = new Array(128).fill(0);
    for (const n of o.notes) count[n.midi] += n.melody ? 2 : 1;
    let best = lo;
    let bestN = -1;
    for (let s = lo; s + maxSpan - 1 <= hi; s++) {
      let c = 0;
      for (let m = s; m < s + maxSpan; m++) c += count[m] ?? 0;
      if (c >= bestN) {
        bestN = c;
        best = s;
      }
    }
    lo = best;
    hi = lo + maxSpan - 1;
  }
  lo -= mod12(lo);
  hi += 11 - mod12(hi);
  o = { ...o, low: Math.max(21, lo), high: Math.min(108, hi) };
  const hitY = H - kbH;
  // keyboard geometry: white keys share the width; black keys sit between
  const whites: number[] = [];
  for (let m = o.low; m <= o.high; m++) if (!isBlack(m)) whites.push(m);
  const ww = W / whites.length;
  const xOfKey = (m: number): { x: number; w: number } => {
    if (!isBlack(m)) {
      const i = whites.indexOf(m);
      return { x: i * ww, w: ww };
    }
    const i = whites.indexOf(m - 1);
    return { x: (i + 1) * ww - ww * 0.32, w: ww * 0.64 };
  };
  const yOf = (t: number) => hitY - ((t - o.now) / o.ahead) * hitY;

  // lanes: a faint stripe per black key, C lines stronger
  ctx.fillStyle = 'rgba(255,255,255,0.025)';
  for (let m = o.low; m <= o.high; m++) if (isBlack(m)) {
    const k = xOfKey(m);
    ctx.fillRect(k.x, 0, k.w, hitY);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 1;
  for (let m = o.low; m <= o.high; m++) if (mod12(m) === 0) {
    const x = xOfKey(m).x + 0.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, hitY);
    ctx.stroke();
  }

  // chord and key changes crossing the road
  for (const mk of o.marks) {
    const y = yOf(mk.t);
    if (y < -30 || y > hitY + 4) continue;
    const isKey = mk.kind === 'key';
    ctx.strokeStyle = isKey ? 'rgba(255, 214, 120, 0.7)' : mk.rootPc !== undefined ? chordColor(mk.rootPc, 0.35) : 'rgba(255,255,255,0.2)';
    ctx.lineWidth = isKey ? 2 : 1;
    ctx.setLineDash(isKey ? [8, 6] : []);
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `800 ${isKey ? (small ? 13 : 15) : small ? 15 : 19}px ${FONT}`;
    ctx.textAlign = isKey ? 'right' : 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = isKey ? 'rgba(255, 214, 120, 0.95)' : mk.rootPc !== undefined ? chordColor(mk.rootPc, 0.95, 72) : 'rgba(255,255,255,0.6)';
    const label = mk.sub ? `${mk.label}  ${mk.sub}` : mk.label;
    ctx.fillText(label, isKey ? W - 10 : 10, y - 3);
  }

  // the notes
  const lit = new Map<number, string>();
  for (const n of o.notes) {
    if (n.t1 < o.now - 0.05 || n.t0 > o.now + o.ahead) continue;
    if (n.midi < o.low || n.midi > o.high) {
      // off the keyboard: a small tick at that edge, so the note isn't simply lost
      const y = yOf(n.t0);
      if (y > 0 && y < hitY) {
        ctx.fillStyle = 'rgba(200, 196, 230, 0.35)';
        ctx.fillRect(n.midi < o.low ? 0 : W - 4, y - 3, 4, 6);
      }
      continue;
    }
    const k = xOfKey(n.midi);
    const yTop = yOf(n.t1);
    const yBot = yOf(n.t0);
    const job = jobOf(n.midi, o.chordAt(n.t0 + 0.02));
    const faint = o.show === 'melody' && !n.melody;
    const a = faint ? 0.16 : 0.55 + 0.45 * Math.min(1, n.vel * 1.4);
    const fill = job ? `hsla(${JOB_HUES[job]}, 90%, ${n.melody ? 66 : 58}%, ${a})` : `${GREY}${a * 0.8})`;
    const x = k.x + 1.5;
    const w = Math.max(3, k.w - 3);
    const top = Math.max(-10, yTop);
    const h = Math.max(4, Math.min(hitY, yBot) - top);
    if (h <= 0) continue;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, top, w, h, Math.min(6, w / 2));
    ctx.fill();
    if (n.melody && !faint) {
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    if (n.t0 <= o.now && n.t1 > o.now) lit.set(n.midi, job ? `hsl(${JOB_HUES[job]}, 92%, 62%)` : 'rgb(200, 196, 230)');
  }

  // the hit line and the keyboard
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(0, hitY - 1.5, W, 3);
  const kb = (m: number, fill: string) => {
    const k = xOfKey(m);
    const h = isBlack(m) ? kbH * 0.62 : kbH;
    ctx.fillStyle = fill;
    ctx.fillRect(k.x + 0.5, hitY + 1.5, k.w - 1, h - 1.5);
  };
  for (const m of whites) kb(m, lit.get(m) ?? '#ece9f7');
  for (let m = o.low; m <= o.high; m++) if (isBlack(m)) kb(m, lit.get(m) ?? '#15142a');
  // octave names under the C keys
  ctx.font = `700 ${small ? 9 : 11}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = 'rgba(30, 28, 50, 0.7)';
  for (const m of whites) if (mod12(m) === 0) ctx.fillText(`C${Math.floor(m / 12) - 1}`, xOfKey(m).x + ww / 2, H - 4);
  ctx.textBaseline = 'alphabetic';
}
