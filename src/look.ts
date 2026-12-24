/**
 * Two printed looks laid over the app (a preview to choose from): `torn`, torn paper on sheet music,
 * and `bill`, a concert poster. Styles are in looks.css under `[data-look]`; this file remembers the
 * choice and repaints the Jam screen's canvases, whose neon is mixed in code, as flat printed inks.
 */
export type Look = 'now' | 'torn' | 'bill';
export const LOOKS: { id: Look; label: string }[] = [
  { id: 'torn', label: 'Torn Sheet' },
  { id: 'bill', label: 'Concert Bill' },
  { id: 'now', label: 'As it is now' },
];
const KEY = 'woodshed.look.v1';

export function readLook(): Look {
  const asked = new URLSearchParams(location.search).get('look');
  let kept: string | null = null;
  try {
    kept = localStorage.getItem(KEY);
  } catch {
    /* private window */
  }
  const l = asked ?? kept;
  return l === 'now' || l === 'bill' ? l : 'torn';
}
export function setLook(l: Look) {
  document.documentElement.dataset.look = l;
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* private window */
  }
}
// ── paper or night ────────────────────────────────────────────────────
export type Mode = 'paper' | 'night';
const MODE = 'woodshed.mode.v1';
const hear = new Set<() => void>();
let now: Mode = (() => {
  try {
    return localStorage.getItem(MODE) === 'night' ? 'night' : 'paper';
  } catch {
    return 'paper';
  }
})();
document.documentElement.dataset.mode = now;
export const mode = () => now;
export const onMode = (f: () => void) => {
  hear.add(f);
  return () => {
    hear.delete(f);
  };
};
export function setMode(m: Mode) {
  now = m;
  document.documentElement.dataset.mode = m;
  seen.clear();
  try {
    localStorage.setItem(MODE, m);
  } catch {
    /* private window */
  }
  hear.forEach((f) => f());
}
const printed = () => document.documentElement.dataset.look !== 'now' && document.documentElement.dataset.look !== undefined;

// ── the printing press ────────────────────────────────────────────────
const seen = new Map<string, string>();
function parse(c: string): [number, number, number, number] | null {
  let m = /^hsla?\(\s*([-\d.]+)[, ]+([\d.]+)%[, ]+([\d.]+)%(?:[,/ ]+([\d.e-]+))?\s*\)$/.exec(c);
  if (m) return [((+m[1] % 360) + 360) % 360, +m[2], +m[3], m[4] === undefined ? 1 : +m[4]];
  let r: number, g: number, b: number, a = 1;
  if ((m = /^rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.e-]+))?\s*\)$/.exec(c))) {
    [r, g, b] = [+m[1], +m[2], +m[3]];
    a = m[4] === undefined ? 1 : +m[4];
  } else if ((m = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(c))) {
    const h = m[1].length === 3 ? [...m[1]].map((x) => x + x).join('') : m[1];
    [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  } else return null;
  const [R, G, B] = [r / 255, g / 255, b / 255];
  const hi = Math.max(R, G, B), lo = Math.min(R, G, B), d = hi - lo, l = (hi + lo) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  const h = d === 0 ? 0 : hi === R ? ((G - B) / d + 6) % 6 : hi === G ? (B - R) / d + 2 : (R - G) / d + 4;
  return [h * 60, s * 100, l * 100, a];
}
/** A screen color as ink on paper: night blues go to ink, pale lilacs to paper, neon to flat poster color. */
export function inkOf(c: string): string {
  const was = seen.get(c);
  if (was) return was;
  const p = parse(c);
  let out = c;
  if (p) {
    const [h, s, l, a] = p;
    const night = h > 215 && h < 285;
    if (now === 'paper') {
      // on paper everything turns over: pale lettering to ink, the dark to paper, lights to solid inks
      if (l > 82) out = `hsla(232, 34%, 13%, ${a})`;
      else if (l < 24 && (night || s < 60)) out = `hsla(41, 58%, ${94 - l * 0.5}%, ${a})`;
      else if (night && s < 60) out = `hsla(36, 20%, 42%, ${a})`;
      // reds, blues and violets carry white lettering, which has become ink: keep them light enough to read it on
      else out = `hsla(${h}, ${Math.min(s, 100) * 0.72}%, ${h > 222 && h < 262 ? Math.max(62, Math.min(70, l)) : h > 205 || h < 18 ? Math.max(40, Math.min(60, l * 0.88)) : Math.max(28, Math.min(38, l * 0.56))}%, ${a})`;
      seen.set(c, out);
      return out;
    }
    if (l > 82) out = `hsla(41, 62%, ${Math.min(l, 93)}%, ${a})`;
    else if (l < 22 && (night || s < 60)) out = `hsla(230, 24%, ${6 + l * 0.42}%, ${a})`;
    else if (night && s < 60) out = `hsla(40, 22%, ${l * 0.9}%, ${a * 0.8})`;
    else out = `hsla(${h}, ${Math.min(s, 100) * 0.6}%, ${l > 40 ? 40 + (l - 40) * 0.62 : l}%, ${a})`;
  }
  if (seen.size > 6000) seen.clear();
  seen.set(c, out);
  return out;
}
const pressed = new WeakSet<CanvasRenderingContext2D>();
/** Make a canvas draw in printed inks while a printed look is on. */
export function press(ctx: CanvasRenderingContext2D | null): CanvasRenderingContext2D | null {
  if (!ctx || pressed.has(ctx)) return ctx;
  pressed.add(ctx);
  const P = CanvasRenderingContext2D.prototype;
  for (const k of ['fillStyle', 'strokeStyle'] as const) {
    const d = Object.getOwnPropertyDescriptor(P, k)!;
    Object.defineProperty(ctx, k, { configurable: true, get: () => d.get!.call(ctx), set: (v) => d.set!.call(ctx, typeof v === 'string' && printed() ? inkOf(v) : v) });
  }
  const blur = Object.getOwnPropertyDescriptor(P, 'shadowBlur')!;
  Object.defineProperty(ctx, 'shadowBlur', { configurable: true, get: () => blur.get!.call(ctx), set: (v) => blur.set!.call(ctx, printed() ? 0 : v) });
  const wrap = (g: CanvasGradient) => {
    if (!printed()) return g;
    const add = g.addColorStop.bind(g);
    g.addColorStop = (o, c) => add(o, inkOf(c));
    return g;
  };
  const lin = ctx.createLinearGradient.bind(ctx);
  const rad = ctx.createRadialGradient.bind(ctx);
  ctx.createLinearGradient = (...a) => wrap(lin(...a));
  ctx.createRadialGradient = (...a) => wrap(rad(...a));
  // no stars on paper
  const rect = ctx.fillRect.bind(ctx);
  ctx.fillRect = (x, y, w, h) => void (printed() && w <= 2 && h <= 2 ? 0 : rect(x, y, w, h));
  return ctx;
}
