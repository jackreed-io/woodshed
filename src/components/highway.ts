import { mod12, pretty, tidy } from '../theory/keys';
import { ParsedChord } from '../theory/chords';
import { DegreeSpec, spellVoiced } from '../theory/voicings';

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
  plan: RoadChord;
  /** Name painted on the road; defaults to the chord symbol, null paints nothing. */
  label?: string | null;
  /** Notes that also fit while this is the chord (scale tones): marked softly on the keys only. */
  soft?: RoadNote[];
  /** How much of the note to show (Echo): 1 = all, lower = fainter, 0 = rhythm only, the pitch hidden. */
  fade?: number;
}

export interface RoadNote {
  midi: number;
  spec: DegreeSpec;
  degree: string;
  /** Letter name; worked out from the chord when missing. */
  name?: string;
}
/** What the road needs to know about a chord. A planned piano voicing fits this as it is. */
export interface RoadChord {
  symbol: string;
  chord: ParsedChord;
  voicing: { notes: RoadNote[] };
  bass: number | null;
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
  /** How the road and the notes are drawn; see ROAD_LOOKS. */
  look?: RoadLook;
  tilt?: Tilt;
  /** A line of light from each note of the next chord down to its key. */
  beams?: boolean;
  /** Darken every key that is not in the chord being played or the next one. */
  dim?: boolean;
  /** What rides on each note: its letter name, its chord degree, a shape, or nothing. */
  marks?: MarkMode;
  /** One colour per chord, or one colour per job in the chord (root, 3rd and 7th, …). */
  colour?: ColourMode;
  /** Where chord names go: painted on the middle of the road, beside the notes, or nowhere. */
  chordNames?: NameMode;
  /** Jobs shown in colour; every other note is a quiet grey (still there, still labelled). Null/undefined = all. */
  focus?: DegreeSpec[] | null;
  /** Name the 9th, 11th and 13th as the scale steps 2, 4 and 6. */
  steps?: boolean;
}

/** A hue code meaning "not in focus": drawn as a quiet grey wherever a hue is expected. */
export const QUIET = 1000;
/** hsla() that understands QUIET. */
export function hslx(h: number, s: number, l: number, a: number): string {
  const al = Math.max(0, Math.min(1, a));
  return h === QUIET ? `hsla(235, 9%, ${Math.min(l, 40) * 0.9 + 6}%, ${al * 0.7})` : `hsla(${h}, ${s}%, ${l}%, ${al})`;
}
/** The hue for a note: its job's or its chord's, or QUIET when its job is out of focus. */
export function noteHue(byJob: boolean, rootPc: number, spec: DegreeSpec, focus?: DegreeSpec[] | null): number {
  if (focus && !focus.includes(spec)) return QUIET;
  return byJob ? JOB_HUES[spec] : chordHue(rootPc);
}
/** A degree as written (9, ♯11, 13) or, with `steps`, as the scale step (2, ♯4, 6). */
export const degreeName = (d: string, steps?: boolean) => (steps ? d.replace(/13$/, '6').replace(/11$/, '4').replace(/(^|[^1])9$/, '$12') : d);

/** Ready-made focus choices: which jobs keep their colour. */
export const FOCUS_PRESETS: { id: string; label: string; specs: DegreeSpec[] | null; hint: string }[] = [
  { id: 'all', label: 'Everything', specs: null, hint: 'Every job in its own colour.' },
  { id: 'r3', label: 'Root + 3rd', specs: ['1', '3'], hint: 'Just where the chord is and whether it\'s major or minor.' },
  { id: 'triad', label: 'Root, 3rd, 5th', specs: ['1', '3', '5'], hint: 'The triad in colour; 7ths and colours go grey.' },
  { id: 'shell', label: 'Root, 3rd, 7th', specs: ['1', '3', '7'], hint: 'What the chord is, in three colours; 5ths and extensions go grey.' },
  { id: 'guide', label: 'Guide tones', specs: ['3', '7'], hint: 'The 3rd and 7th: the two notes that say what the chord is. Voice-lead from one to the next.' },
  { id: 'chord', label: 'Chord tones', specs: ['1', '3', '5', '7'], hint: 'The 7th chord in colour; 9, 11 and 13 go grey.' },
  { id: 'colours', label: 'Colours only', specs: ['9', '11', '13'], hint: 'Just the extensions, to hear what each one adds.' },
];
export const ALL_JOBS: DegreeSpec[] = ['1', '3', '5', '7', '9', '11', '13'];

export type RoadLook = 'classic' | 'lanes' | 'neon';
export type Tilt = 'mid' | 'high' | 'top';
export type MarkMode = 'names' | 'degrees' | 'both' | 'shapes' | 'none';
export type ColourMode = 'chord' | 'job';
export type NameMode = 'road' | 'side' | 'off';

export const ROAD_LOOKS: { id: RoadLook; label: string; hint: string }[] = [
  { id: 'lanes', label: 'Key lanes', hint: 'The keys run up the road. Light, fat notes for white keys; dark, skinny notes for black keys.' },
  { id: 'neon', label: 'Neon', hint: 'Dark road. White-key notes are solid; black-key notes are glowing outlines.' },
  { id: 'classic', label: 'Classic', hint: 'The first look: plain road, every note in its chord colour.' },
];
export const TILTS: { id: Tilt; label: string; hint: string }[] = [
  { id: 'mid', label: '3D', hint: 'Notes come at you down the road.' },
  { id: 'high', label: 'High', hint: 'Camera higher up: far-off notes stay bigger.' },
  { id: 'top', label: 'Top-down', hint: 'Flat, straight down, like a piano roll.' },
];

/** Everything about how the highway looks that the player can switch. */
export interface HighwayView {
  look: RoadLook;
  tilt: Tilt;
  /** Show only the stretch of keyboard the tune uses, so keys are bigger. */
  zoom: boolean;
  beams: boolean;
  dim: boolean;
  marks: MarkMode;
  colour: ColourMode;
  chordNames: NameMode;
  /** Jobs kept in colour (the rest go grey); null = all. */
  focus?: DegreeSpec[] | null;
  /** 9, 11, 13 named as 2, 4, 6. */
  steps?: boolean;
}
export const DEFAULT_VIEW: HighwayView = { look: 'lanes', tilt: 'mid', zoom: true, beams: true, dim: false, marks: 'names', colour: 'chord', chordNames: 'road', focus: null, steps: false };

/** Drop anything a saved view holds that no longer exists (an old look, say). */
export function cleanView(v: Partial<HighwayView> | undefined): HighwayView {
  const out = { ...DEFAULT_VIEW, ...(v ?? {}) };
  if (!ROAD_LOOKS.some((l) => l.id === out.look)) out.look = DEFAULT_VIEW.look;
  if (!TILTS.some((t) => t.id === out.tilt)) out.tilt = DEFAULT_VIEW.tilt;
  if (!['names', 'degrees', 'both', 'shapes', 'none'].includes(out.marks)) out.marks = DEFAULT_VIEW.marks;
  if (out.colour !== 'job') out.colour = 'chord';
  if (!['road', 'side', 'off'].includes(out.chordNames)) out.chordNames = DEFAULT_VIEW.chordNames;
  const focus = Array.isArray(out.focus) ? out.focus.filter((s) => ALL_JOBS.includes(s)) : null;
  return { look: out.look, tilt: out.tilt, zoom: !!out.zoom, beams: !!out.beams, dim: !!out.dim, marks: out.marks, colour: out.colour, chordNames: out.chordNames, focus: focus && focus.length < ALL_JOBS.length ? focus : null, steps: !!out.steps };
}

/**
 * Colour by job: the root is always coral, the 3rd gold, the 7th violet (so the two
 * notes that define the chord are easy to tell apart), the 5th green, and each
 * extension its own hue.
 */
export const JOB_HUES: Record<DegreeSpec, number> = { '1': 356, '3': 44, '7': 266, '5': 148, '9': 190, '11': 322, '13': 222 };
export const jobColor = (spec: DegreeSpec, alpha = 1, light = 64) => `hsla(${JOB_HUES[spec]}, 92%, ${light}%, ${alpha})`;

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
export const FONT = "'Avenir Next', 'Segoe UI', system-ui, sans-serif";

/** A chord name drawn once, large, so it can be laid on the road in perspective every frame. */
const sprites = new Map<string, HTMLCanvasElement>();
export function nameSprite(text: string, color: string): HTMLCanvasElement {
  const key = `${color}|${text}`;
  let c = sprites.get(key);
  if (!c) {
    if (sprites.size > 120) sprites.clear();
    const size = 128;
    c = document.createElement('canvas');
    const g = c.getContext('2d')!;
    g.font = `800 ${size}px ${FONT}`;
    c.width = Math.ceil(g.measureText(text).width) + 28;
    c.height = Math.ceil(size * 1.14);
    g.font = `800 ${size}px ${FONT}`;
    g.textAlign = 'center';
    g.lineJoin = 'round';
    g.lineWidth = 10;
    g.strokeStyle = 'rgba(3, 4, 14, 0.5)';
    g.strokeText(text, c.width / 2, size * 0.9);
    g.fillStyle = color;
    g.fillText(text, c.width / 2, size * 0.9);
    sprites.set(key, c);
  }
  return c;
}

export function drawHighway(ctx: CanvasRenderingContext2D, W: number, H: number, o: HighwayOptions) {
  const low = o.low ?? 24;
  const high = o.high ?? 96;
  const L = o.lookahead ?? 14;
  const now = o.now;
  const compact = !!o.compact;
  const look = o.look ?? 'lanes';
  const tilt = o.tilt ?? 'mid';
  const marks = o.marks ?? 'names';
  const chordNames = o.chordNames ?? 'road';
  const byJob = o.colour === 'job';
  const hueOf = (rootPc: number, spec: DegreeSpec) => noteHue(byJob, rootPc, spec, o.focus);
  const dg = (d: string) => degreeName(d, o.steps);

  // ── geometry ──────────────────────────────────────────────────────────
  const whites: number[] = [];
  for (let m = low; m <= high; m++) if (isWhite(m)) whites.push(m);
  const kw = W * 0.92;
  const w = kw / whites.length;
  const x0 = (W - kw) / 2;
  // The keyboard keeps the proportions of a real one seen from the bench: its
  // depth follows the width of a key, so narrow keys never look stretched.
  const kbH = Math.max(compact ? 56 : 66, Math.min(w * 4.3, compact ? 110 : 190, H * (compact ? 0.4 : 0.3)));
  const hitY = H - kbH;
  const face = Math.max(8, kbH * 0.09);
  const topEnd = H - 5 - face;
  const cx = W / 2;
  // Camera: a nearer eye (small D0) squeezes the far end of the road; 'top' is flat.
  const D0 = tilt === 'high' ? 22 : 7;
  const tFar = L / (L + D0);
  const vy = hitY * (1 - 1 / tFar) + H * 0.03;
  const flat = tilt === 'top';
  const sF = 1.055;
  const keyX = new Map<number, { l: number; r: number; black: boolean }>();
  let wi = 0;
  for (let m = low; m <= high; m++) {
    if (isWhite(m)) {
      keyX.set(m, { l: x0 + wi * w, r: x0 + (wi + 1) * w, black: false });
      wi++;
    } else keyX.set(m, { l: x0 + wi * w - w * 0.3, r: x0 + wi * w + w * 0.3, black: true });
  }
  const proj = (x: number, d: number) => {
    if (flat) return { x, y: hitY - (hitY - H * 0.03) * (d / L), s: 1 };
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
  const roadPath = () => {
    ctx.beginPath();
    ctx.moveTo(nl.x, nl.y);
    ctx.lineTo(nr.x, nr.y);
    ctx.lineTo(fr.x, fr.y);
    ctx.lineTo(fl.x, fl.y);
    ctx.closePath();
  };
  const fadeUp = (far: string, mid: string, near: string) => {
    const g = ctx.createLinearGradient(0, fl.y, 0, hitY);
    g.addColorStop(0, far);
    g.addColorStop(0.45, mid);
    g.addColorStop(1, near);
    return g;
  };
  const laneLine = (x: number, style: string | CanvasGradient, width: number) => {
    const a = proj(x, 0);
    const b = proj(x, L);
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  };
  if (look === 'classic') {
    for (const m of whites) {
      const pc = mod12(m);
      if (pc === 0 || pc === 5) laneLine(keyX.get(m)!.l, pc === 0 ? 'rgba(160, 170, 255, 0.16)' : 'rgba(160, 170, 255, 0.07)', 1);
    }
  } else {
    // The road is the keyboard stretched to the horizon: wide lanes for the
    // white keys, narrow dark lanes for the black keys, so a note's lane says
    // which kind of key it lands on long before it arrives.
    if (look === 'lanes') ctx.fillStyle = fadeUp('rgba(150, 160, 235, 0.02)', 'rgba(165, 174, 240, 0.1)', 'rgba(186, 194, 250, 0.24)');
    else ctx.fillStyle = fadeUp('rgba(2, 3, 12, 0.1)', 'rgba(2, 3, 12, 0.3)', 'rgba(2, 3, 12, 0.45)');
    roadPath();
    ctx.fill();
    for (const m of whites) {
      const strong = mod12(m) === 0;
      if (look === 'neon') {
        if (strong) laneLine(keyX.get(m)!.l, fadeUp('rgba(150, 160, 255, 0)', 'rgba(150, 160, 255, 0.12)', 'rgba(150, 160, 255, 0.3)'), 1);
      } else {
        const ink = '6, 8, 30';
        laneLine(keyX.get(m)!.l, fadeUp(`rgba(${ink}, 0)`, `rgba(${ink}, ${strong ? 0.5 : 0.25})`, `rgba(${ink}, ${strong ? 0.9 : 0.5})`), strong ? 1.8 : 1);
      }
    }
    const lane =
      look === 'neon'
        ? fadeUp('rgba(40, 46, 120, 0.05)', 'rgba(40, 46, 120, 0.2)', 'rgba(46, 52, 130, 0.42)')
        : fadeUp('rgba(3, 4, 16, 0.25)', 'rgba(3, 4, 16, 0.7)', 'rgba(3, 4, 16, 0.92)');
    for (let m = low; m <= high; m++) {
      const k = keyX.get(m)!;
      if (!k.black) continue;
      const [a, b, c, d] = [proj(k.l, 0), proj(k.r, 0), proj(k.r, L), proj(k.l, L)];
      ctx.fillStyle = lane;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.closePath();
      ctx.fill();
      if (look === 'neon') {
        ctx.strokeStyle = fadeUp('rgba(130, 140, 255, 0)', 'rgba(130, 140, 255, 0.14)', 'rgba(130, 140, 255, 0.4)');
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }
  ctx.lineWidth = 1;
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
  const next = [...upcoming].reverse().find((e) => e.plan.voicing.notes.length > 0);

  type Voiced = { midi: number; spec: DegreeSpec; degree: string; name: string; hue: number; bass?: boolean };
  const notesOf = (e: HighwayEvent): Voiced[] => {
    const c = e.plan.chord;
    const v: Voiced[] = e.plan.voicing.notes.map((n) => ({ midi: n.midi, spec: n.spec, degree: n.degree, name: n.name ?? pretty(spellVoiced(c, n)), hue: hueOf(c.rootPc, n.spec) }));
    if (o.showBass && e.plan.bass !== null) v.unshift({ midi: e.plan.bass, spec: '1', degree: '1', name: pretty(tidy(c.root)), hue: hueOf(c.rootPc, '1'), bass: true });
    return v;
  };
  /**
   * A small tag standing on a note: dark with a rim in the note's colour, or
   * filled with that colour when the note is the root, so the root is always
   * the one that stands out.
   */
  const tagH = (size: number, two: boolean) => size * (two ? 2.12 : 1.32);
  const tag = (text: string, x: number, y: number, size: number, hue: number, root: boolean, al = 1, sub = '') => {
    ctx.font = `800 ${size}px ${FONT}`;
    let tw = ctx.measureText(text).width;
    if (sub) {
      ctx.font = `700 ${size * 0.74}px ${FONT}`;
      tw = Math.max(tw, ctx.measureText(sub).width);
    }
    const bw = Math.max(size * 1.25, tw + size * 0.55);
    const bh = tagH(size, !!sub);
    const r = Math.min(bh, bw) * 0.3;
    const [l, t] = [x - bw / 2, y - bh / 2];
    ctx.beginPath();
    ctx.moveTo(l + r, t);
    ctx.arcTo(l + bw, t, l + bw, t + bh, r);
    ctx.arcTo(l + bw, t + bh, l, t + bh, r);
    ctx.arcTo(l, t + bh, l, t, r);
    ctx.arcTo(l, t, l + bw, t, r);
    ctx.closePath();
    ctx.fillStyle = root ? hslx(hue, 96, 68, al) : `rgba(5, 6, 26, ${0.9 * al})`;
    ctx.fill();
    ctx.strokeStyle = root ? `rgba(255, 255, 255, ${0.9 * al})` : hslx(hue, 100, 72, al);
    ctx.lineWidth = root ? 1.4 : 1.1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = root ? `rgba(5, 6, 26, ${al})` : `rgba(255, 255, 255, ${al})`;
    ctx.font = `800 ${size}px ${FONT}`;
    ctx.fillText(text, x, y + size * 0.04 - (sub ? size * 0.38 : 0));
    if (sub) {
      // the chord degree in smaller print under the letter name
      ctx.font = `700 ${size * 0.74}px ${FONT}`;
      ctx.globalAlpha = 0.86;
      ctx.fillText(sub, x, y + size * 0.56);
      ctx.globalAlpha = 1;
    }
    ctx.textBaseline = 'alphabetic';
    return bh;
  };
  const markText = (n: Voiced) => (marks === 'degrees' ? dg(n.degree) : n.name);
  const markSub = (n: Voiced) => (marks === 'both' ? dg(n.degree) : '');

  const hsl = hslx;
  /** Colours for one block: [front face, top near, top far, rim, rim width, badge]. */
  const paint = (black: boolean, h: number, an: number, badge: number): [string, string, string, string, number, string] => {
    const white = `rgba(255,255,255,${badge})`;
    const navy = `rgba(8, 10, 44, ${Math.min(1, badge + 0.1)})`;
    if (look === 'classic') return [hsl(h, 80, black ? 30 : 38, an), hsl(h, 92, black ? 56 : 66, an), hsl(h, 92, black ? 42 : 52, an * 0.55), hsl(h, 100, 84, an * 0.75), 1, white];
    if (look === 'neon' && black) return ['rgba(3, 4, 16, 0.75)', 'rgba(3, 4, 16, 0.6)', 'rgba(3, 4, 16, 0.4)', hsl(h, 100, 72, an + 0.35), 2.2, hsl(h, 100, 86, badge + 0.2)];
    if (look === 'neon') return [hsl(h, 80, 38, an), hsl(h, 92, 64, an), hsl(h, 92, 50, an * 0.55), hsl(h, 100, 84, an * 0.75), 1, white];
    // 'lanes': light and fat on white keys; dark, skinny and raised on black keys
    return black
      ? [hsl(h, 70, 13, an + 0.35), hsl(h, 78, 25, an + 0.35), hsl(h, 78, 17, (an + 0.35) * 0.85), hsl(h, 100, 74, an + 0.3), 1.6, white]
      : [hsl(h, 82, 48, an), hsl(h, 96, 76, an), hsl(h, 94, 62, an * 0.55), hsl(h, 100, 90, an * 0.75), 1, navy];
  };
  const wide = look === 'classic' ? [0.06, 0.13] : [0.02, 0.07];
  const tall = (look === 'classic' ? [15, 9] : [17, 8]).map((v) => v * (compact ? 0.7 : 1) * (flat ? 0.45 : 1));

  // Landing beams: a line of light from each note of the next chord to its key.
  if (o.beams && next) {
    const d0 = Math.max(0, next.start - now);
    for (const n of notesOf(next)) {
      const hue = n.hue;
      const k = keyX.get(n.midi);
      if (!k || n.bass) continue;
      const mid = (k.l + k.r) / 2;
      const a = proj(mid, d0);
      const b = proj(mid, 0);
      const g = ctx.createLinearGradient(0, a.y, 0, b.y);
      g.addColorStop(0, hsl(hue, 100, 75, 0.05));
      g.addColorStop(1, hsl(hue, 100, 75, 0.75));
      ctx.strokeStyle = g;
      ctx.lineWidth = Math.max(1.5, (k.r - k.l) * 0.16);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
  }

  // Chord names painted on the middle of the road, lying flat under each
  // chord's notes: see-through, so the notes and their tags stay on top, and
  // right where the eyes already are. The chord being played keeps its name
  // parked just above the keys until its time runs out.
  if (chordNames === 'road') {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, hitY);
    ctx.clip();
    // How flat the lettering lies. A true ground-plane would squash far-off
    // names into slivers, so every name keeps the same on-screen shape.
    const squash = flat ? 1 : tilt === 'high' ? 0.8 : 0.62;
    const span = hitY - (flat ? H * 0.03 : vy);
    /** Road depth (beats) that covers `px` of screen starting at depth `near`. */
    const depthFor = (near: number, px: number) => {
      if (flat) return (px / span) * L;
      const t = near / (near + D0) + px / span;
      return t >= 0.97 ? L : (t * D0) / (1 - t) - near;
    };
    for (const e of visible) {
      if (e.label === null) continue;
      const len = e.end - e.start;
      const isCurrent = e.start <= now;
      const fade = 1 - Math.max(0, e.start - now) / L;
      // Pale, so the name never blends into its own chord's notes.
      const sp = nameSprite(pretty(e.label ?? e.plan.symbol), byJob ? '#eceaff' : `hsl(${chordHue(e.plan.chord.rootPc)}, 75%, 90%)`);
      const aspect = sp.width / sp.height;
      let width = Math.min(Math.max(compact ? 30 : 46, Math.min(130, kw * (compact ? 0.075 : 0.09))) * aspect, kw * (compact ? 0.4 : 0.52));
      // Set back from the chord's front edge, clear of the name tags standing there.
      const offset = Math.min(0.7, len * 0.3);
      const room = len - offset - 0.25;
      const arriving = e.start - now + offset;
      let depth = depthFor(Math.max(0.12, arriving), (width / aspect) * proj(cx, Math.max(0.12, arriving)).s * squash);
      if (depth > room) {
        width *= room / depth;
        depth = room;
      }
      // Travel with the chord, park just above the keys while it is played, then slide out with its tail.
      const at = Math.min(Math.max(arriving, 0.12), e.end - now - 0.2 - depth);
      if (at >= L || at + depth <= -1 || depth <= 0) continue;
      ctx.globalAlpha = isCurrent ? 0.5 : e === next ? 0.62 : 0.22 + 0.3 * fade;
      const slices = flat ? 1 : 14;
      for (let i = 0; i < slices; i++) {
        const p0 = proj(cx, at + (depth * i) / slices);
        const p1 = proj(cx, at + (depth * (i + 1)) / slices);
        const dw = width * (p0.s + p1.s) * 0.5;
        ctx.drawImage(sp, 0, sp.height * (1 - (i + 1) / slices), sp.width, sp.height / slices, cx - dw / 2, p1.y, dw, p0.y - p1.y + 0.6);
      }
    }
    ctx.restore();
  }

  for (const e of visible) {
    const d0 = Math.max(0, e.start - now);
    const d1 = Math.min(L, e.end - now - 0.14);
    if (d1 <= d0) continue;
    const isCurrent = e.start <= now;
    const isNext = e === next;
    const fade = 1 - d0 / L;
    // From higher up nothing is far away, so later chords can be shown more strongly.
    const alpha = isCurrent ? 0.96 : isNext ? (flat ? 0.85 : 0.66) : (flat ? 0.34 : tilt === 'high' ? 0.22 : 0.14) + 0.3 * fade;
    let minX = Infinity;
    let maxX = -Infinity;
    let lift0 = 0;
    const tags: { n: Voiced; x: number; y: number; s: number; black: boolean }[] = [];

    for (const n of notesOf(e)) {
      const k = keyX.get(n.midi);
      if (!k) continue;
      const hue = n.hue;
      const inset = (k.r - k.l) * wide[k.black ? 0 : 1];
      const xl = k.l + inset;
      const xr = k.r - inset;
      const [a, b, c, d] = [proj(xl, d0), proj(xr, d0), proj(xr, d1), proj(xl, d1)];
      const th = tall[k.black ? 0 : 1];
      const la = th * a.s;
      const lc = th * c.s;
      lift0 = Math.max(lift0, la);
      minX = Math.min(minX, a.x);
      maxX = Math.max(maxX, b.x);
      const an = n.bass ? alpha * 0.5 : alpha;
      const [cFront, cNear, cFar, cRim, rimW, cBadge] = paint(k.black, hue, an, isNext ? 0.95 : 0.45 + 0.3 * fade);

      ctx.save();
      if (isCurrent || isNext) {
        ctx.shadowColor = hslx(hue, 100, 65, isCurrent ? 0.9 : 0.5);
        ctx.shadowBlur = isCurrent ? 22 : 10;
      }
      ctx.fillStyle = cFront;
      ctx.fillRect(a.x, a.y - la, b.x - a.x, la);
      const g = ctx.createLinearGradient(0, a.y, 0, c.y);
      g.addColorStop(0, cNear);
      g.addColorStop(1, cFar);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y - la);
      ctx.lineTo(b.x, b.y - la);
      ctx.lineTo(c.x, c.y - lc);
      ctx.lineTo(d.x, d.y - lc);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = cRim;
      ctx.lineWidth = rimW;
      if (n.bass) ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      if (rimW > 1) ctx.strokeRect(a.x, a.y - la, b.x - a.x, la);

      // what rides on the leading edge: a shape, or (drawn after the blocks) a name tag
      if (!isCurrent && !n.bass) {
        if (marks === 'shapes') {
          const dm = d0 + Math.min(0.4, (d1 - d0) / 2);
          const m = proj((xl + xr) / 2, dm);
          const r = Math.max(2.5, (xr - xl) * 0.34 * m.s);
          ctx.fillStyle = cBadge;
          drawShape(ctx, n.spec, m.x, m.y - th * m.s, r);
          ctx.fill();
        } else if (marks !== 'none') tags.push({ n, x: (a.x + b.x) / 2, y: a.y - la, s: a.s, black: k.black });
      }
    }

    // Name tags stand on the front of each block. Black-key tags sit one row
    // higher, so neighbours a semitone apart never cover each other.
    for (const t of tags) {
      const size = Math.min(compact ? 13 : 20, w * 0.88) * (flat ? 0.9 : t.s);
      if (size < 6.5) continue;
      const bh = tagH(size, marks === 'both');
      tag(markText(t.n), t.x, t.y - bh / 2 - 2 - (t.black ? bh + 1 : 0), size, t.n.hue, t.n.spec === '1', isNext ? 1 : 0.55 + 0.4 * fade, markSub(t.n));
    }

    // chord name travelling beside its blocks
    if (chordNames === 'side' && e.label !== null && !isCurrent && minX < Infinity) {
      const p = proj(cx, d0);
      const size = Math.max(11, (compact ? 24 : 34) * (flat ? 0.6 : p.s));
      ctx.font = `800 ${size}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(3, 4, 14, 0.85)';
      ctx.fillStyle = byJob ? `rgba(236, 234, 255, ${isNext ? 1 : 0.5 + 0.4 * fade})` : `hsla(${chordHue(e.plan.chord.rootPc)}, 100%, 78%, ${isNext ? 1 : 0.5 + 0.4 * fade})`;
      // Beside the blocks when there is room, so the name never hides the notes;
      // otherwise on the open road just in front of them.
      const label = pretty(e.plan.symbol);
      const tw = ctx.measureText(label).width;
      let tx = (minX + maxX) / 2;
      let ty = Math.min(hitY - 8, p.y + size * 0.95);
      if (minX - tw - 10 > 4) {
        ctx.textAlign = 'right';
        tx = minX - 8;
        ty = p.y - lift0 * 0.2;
      } else if (maxX + tw + 10 < W - 4) {
        ctx.textAlign = 'left';
        tx = maxX + 8;
        ty = p.y - lift0 * 0.2;
      }
      // With no room beside a chord that is about to land, the overlay names it instead.
      if (ctx.textAlign !== 'center' || d0 > 1.5) {
        ctx.strokeText(label, tx, ty);
        ctx.fillText(label, tx, ty);
      }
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
  for (const e of current) for (const v of notesOf(e)) lit.set(v.midi, { v, hue: v.hue });
  const ghost = new Map<number, { v: Voiced; hue: number }>();
  let ghostAlpha = 0;
  if (next) {
    // Strong enough to read in any colour (pale gold on a white key used to vanish), still clearly not yet lit.
    ghostAlpha = 0.34 + 0.28 * Math.max(0, Math.min(1, 1 - (next.start - now) / 4));
    for (const v of notesOf(next)) if (!v.bass) ghost.set(v.midi, { v, hue: v.hue });
  }
  const fs = Math.max(8, Math.min(15, w * 0.52));
  const softs = new Map<number, RoadNote & { hue: number }>();
  for (const e of current) for (const n of e.soft ?? []) if (!lit.has(n.midi)) softs.set(n.midi, { ...n, hue: hueOf(e.plan.chord.rootPc, n.spec) });
  /** A scale tone that fits but isn't in the chord: a small dot and its name, no glow. */
  const softKey = (k: { l: number; r: number; black: boolean }, yEnd: number, n: RoadNote & { hue: number }) => {
    const f = k.black ? 0.6 : 1;
    const mx = (front(k.l, f) + front(k.r, f)) / 2;
    const r = Math.max(2.5, (k.r - k.l) * (k.black ? 0.24 : 0.17));
    const y = yEnd - r - (k.black ? 4 : fs * 1.25);
    ctx.fillStyle = hslx(n.hue, 85, k.black ? 66 : 46, 0.9);
    ctx.beginPath();
    ctx.arc(mx, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (!k.black && !compact && n.name) {
      ctx.font = `700 ${fs * 0.74}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(30, 30, 70, 0.8)';
      ctx.fillText(n.name, mx, yEnd - fs * 0.3);
    }
  };

  const keyPath = (k: { l: number; r: number }, y1: number, f: number, press = 0) => {
    ctx.beginPath();
    ctx.moveTo(k.l + 0.6, hitY);
    ctx.lineTo(k.r - 0.6, hitY);
    ctx.lineTo(front(k.r, f) - 0.6, y1 + press);
    ctx.lineTo(front(k.l, f) + 0.6, y1 + press);
    ctx.closePath();
  };
  const labelKey = (k: { l: number; r: number; black: boolean }, yEnd: number, entry: { v: Voiced; hue: number }, ghosted: boolean) => {
    const f = k.black ? 0.6 : 1;
    const mx = (front(k.l, f) + front(k.r, f)) / 2;
    const r = Math.max(3, (k.r - k.l) * (k.black ? 0.3 : 0.24));
    const v = entry.v;
    ctx.textAlign = 'center';
    if (ghosted) {
      if (marks !== 'shapes') return;
      ctx.fillStyle = hslx(entry.hue, 100, 82, 0.5 + ghostAlpha);
      drawShape(ctx, v.spec, mx, yEnd - (k.black ? 12 : fs * 2.4), r * 0.85);
      ctx.fill();
      return;
    }
    // On the key being played: its letter name as a tag (the root's filled in),
    // with the chord degree in small print underneath on white keys.
    const size = k.black ? fs * 0.86 : fs;
    const bh = size * 1.32;
    const small = !k.black && !compact && marks !== 'none';
    const ty = yEnd - bh / 2 - (small ? fs * 1.05 : 3);
    if (marks === 'shapes') {
      ctx.fillStyle = '#fff';
      drawShape(ctx, v.spec, mx, ty, r);
      ctx.fill();
    } else tag(marks === 'degrees' ? (v.bass ? 'bass' : dg(v.degree)) : v.name, mx, ty, size, entry.hue, v.spec === '1', 1);
    if (small) {
      ctx.font = `700 ${fs * 0.76}px ${FONT}`;
      const sub = v.bass ? 'bass' : marks === 'degrees' ? v.name : dg(v.degree);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = 'rgba(5, 6, 26, 0.75)';
      ctx.strokeText(sub, mx, yEnd - fs * 0.28);
      ctx.fillStyle = '#fff';
      ctx.fillText(sub, mx, yEnd - fs * 0.28);
    }
  };

  // (a space after a color keeps it as it is when the screen is printed on paper: real keys are black and white)
  for (const m of whites) {
    const k = keyX.get(m)!;
    const on = lit.get(m);
    const gh = ghost.get(m);
    const press = on ? 3 : 0;
    ctx.save();
    if (on) {
      ctx.shadowColor = hslx(on.hue, 100, 60, 0.95);
      ctx.shadowBlur = 24;
    }
    const g = ctx.createLinearGradient(0, hitY, 0, topEnd);
    if (on) {
      g.addColorStop(0, hslx(on.hue, 85, on.v.bass ? 34 : 46, 1));
      g.addColorStop(1, hslx(on.hue, 92, on.v.bass ? 46 : 62, 1));
    } else {
      g.addColorStop(0, '#cdc6b6 ');
      g.addColorStop(0.25, '#ebe5d8 ');
      g.addColorStop(1, '#fbf8f0 ');
    }
    ctx.fillStyle = g;
    keyPath(k, topEnd, 1, press);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(8, 8, 30, 0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
    // front face
    ctx.fillStyle = on ? hslx(on.hue, 70, 30, 1) : '#a39c8c ';
    ctx.fillRect(front(k.l) + 0.6, topEnd + press, front(k.r) - front(k.l) - 1.2, face - press);
    if (o.dim && !on && !gh) {
      ctx.fillStyle = 'rgba(10, 12, 44, 0.52)';
      keyPath(k, topEnd, 1);
      ctx.fill();
    }
    if (gh && !on) {
      ctx.fillStyle = hslx(gh.hue, 94, 52, ghostAlpha);
      keyPath(k, topEnd, 1);
      ctx.fill();
      ctx.strokeStyle = hslx(gh.hue, 100, 34, 0.95);
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      labelKey(k, topEnd, gh, true);
    }
    const sf = softs.get(m);
    if (sf && !on && !gh) softKey(k, topEnd, sf);
    if (on) labelKey(k, topEnd + press, on, false);
    else if (!gh && !sf && mod12(m) === 0 && !compact) {
      ctx.font = `600 ${fs * 0.72}px 'Avenir Next', 'Segoe UI', system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(30, 30, 70, 0.45) ';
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
      ctx.shadowColor = hslx(on.hue, 100, 60, 0.95);
      ctx.shadowBlur = 22;
    } else {
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 3;
    }
    const g = ctx.createLinearGradient(0, hitY, 0, blackEnd);
    if (on) {
      g.addColorStop(0, hslx(on.hue, 85, 40, 1));
      g.addColorStop(1, hslx(on.hue, 95, 58, 1));
    } else {
      g.addColorStop(0, '#0b0b18 ');
      g.addColorStop(0.85, '#26263f ');
      g.addColorStop(1, '#3a3a5c ');
    }
    ctx.fillStyle = g;
    keyPath(k, blackEnd, 0.62);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = on ? hslx(on.hue, 70, 26, 1) : '#04040a ';
    ctx.fillRect(front(k.l, 0.62) + 0.6, blackEnd, front(k.r, 0.62) - front(k.l, 0.62) - 1.2, face * 0.55);
    if (gh && !on) {
      ctx.fillStyle = hslx(gh.hue, 96, 60, ghostAlpha + 0.14);
      keyPath(k, blackEnd, 0.62);
      ctx.fill();
      ctx.strokeStyle = hslx(gh.hue, 100, 82, 0.95);
      ctx.lineWidth = 1.8;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      labelKey(k, blackEnd, gh, true);
    }
    if (on) labelKey(k, blackEnd, on, false);
    else if (!gh && softs.has(m)) softKey(k, blackEnd, softs.get(m)!);
    if (o.held?.has(m)) {
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.5;
      keyPath(k, blackEnd, 0.62);
      ctx.stroke();
    }
  }
}
