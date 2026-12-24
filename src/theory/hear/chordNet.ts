import { BINS, CHUNK_FRAMES } from './sound';

/**
 * The model that names chords from sound: BTC (Park and others, ISMIR 2019, MIT licence; see the
 * README credits). It reads ten seconds at a time, forwards and backwards. Only its numbers are
 * bundled (public/models/chords.bin, packed by scripts/listen/pack_chordnet.py); this runs them.
 */
export const CLASSES = 170;
/** The model's chord kinds in its own order, as Woodshed writes them. */
export const KINDS = ['m', '', 'dim', 'aug', 'm6', '6', 'm7', 'mMaj7', 'maj7', '7', 'dim7', 'm7b5', 'sus2', 'sus4'];
export const KIND_TONES = [[0, 3, 7], [0, 4, 7], [0, 3, 6], [0, 4, 8], [0, 3, 7, 9], [0, 4, 7, 9], [0, 3, 7, 10], [0, 3, 7, 11], [0, 4, 7, 11], [0, 4, 7, 10], [0, 3, 6, 9], [0, 3, 6, 10], [0, 2, 7], [0, 5, 7]];

const D = 128;
const HEADS = 4;
const T = CHUNK_FRAMES;

interface Block {
  g1: Float32Array;
  b1: Float32Array;
  q: Float32Array;
  k: Float32Array;
  v: Float32Array;
  o: Float32Array;
  g2: Float32Array;
  b2: Float32Array;
  conv: { w: Float32Array; b: Float32Array }[];
}
export interface ChordNet {
  mean: number;
  std: number;
  embed: Float32Array;
  layers: { blocks: Block[]; w: Float32Array; b: Float32Array }[];
  g: Float32Array;
  b: Float32Array;
  out: Float32Array;
  outB: Float32Array;
}

export function readNet(buf: ArrayBuffer): ChordNet {
  let at = 0;
  const raw = (n: number) => {
    const a = new Float32Array(buf.slice(at, at + n * 4));
    at += n * 4;
    return a;
  };
  const mat = (rows: number, cols: number) => {
    const s = raw(rows);
    const q = new Int8Array(buf, at, rows * cols);
    at += Math.ceil((rows * cols) / 4) * 4;
    const a = new Float32Array(rows * cols);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) a[r * cols + c] = q[r * cols + c] * s[r];
    return a;
  };
  // a convolution row is stored [input][3 moments]; turned round to [moment][input]
  const conv = () => {
    const m = mat(D, D * 3);
    const w = new Float32Array(m.length);
    for (let r = 0; r < D; r++) for (let i = 0; i < D; i++) for (let j = 0; j < 3; j++) w[r * 3 * D + j * D + i] = m[r * 3 * D + i * 3 + j];
    return { w, b: raw(D) };
  };
  const [mean, std] = raw(2);
  const embed = mat(D, BINS);
  const layers = Array.from({ length: 8 }, () => {
    const blocks = [0, 1].map(
      (): Block => ({ g1: raw(D), b1: raw(D), q: mat(D, D), k: mat(D, D), v: mat(D, D), o: mat(D, D), g2: raw(D), b2: raw(D), conv: [conv(), conv()] }),
    );
    return { blocks, w: mat(D, 2 * D), b: raw(D) };
  });
  const net = { mean, std, embed, layers, g: raw(D), b: raw(D), out: mat(CLASSES, D), outB: raw(CLASSES) };
  if (at !== buf.byteLength) throw new Error('The chord model file is not the one expected.');
  return net;
}

/** rows × `inN` times a weight matrix (a row per output). */
function dense(x: Float32Array, inN: number, w: Float32Array, outN: number, bias?: Float32Array): Float32Array {
  const rows = x.length / inN;
  const y = new Float32Array(rows * outN);
  for (let r = 0; r < rows; r++) {
    const xo = r * inN;
    for (let o = 0; o < outN; o++) {
      let wo = o * inN;
      let a = 0;
      let b = 0;
      let c = 0;
      let d = 0;
      for (let i = xo; i < xo + inN; i += 4, wo += 4) {
        a += x[i] * w[wo];
        b += x[i + 1] * w[wo + 1];
        c += x[i + 2] * w[wo + 2];
        d += x[i + 3] * w[wo + 3];
      }
      y[r * outN + o] = a + b + c + d + (bias ? bias[o] : 0);
    }
  }
  return y;
}

function norm(x: Float32Array, g: Float32Array, b: Float32Array): Float32Array {
  const y = new Float32Array(x.length);
  for (let r = 0; r < x.length; r += D) {
    let m = 0;
    for (let i = 0; i < D; i++) m += x[r + i];
    m /= D;
    let v = 0;
    for (let i = 0; i < D; i++) v += (x[r + i] - m) ** 2;
    const s = Math.sqrt(v / (D - 1)) + 1e-6;
    for (let i = 0; i < D; i++) y[r + i] = (g[i] * (x[r + i] - m)) / s + b[i];
  }
  return y;
}

/** One block: look at the moments before (or after), then at the neighbours. */
function runBlock(x: Float32Array, k: Block, back: boolean): Float32Array {
  const h = norm(x, k.g1, k.b1);
  const q = dense(h, D, k.q, D);
  const key = dense(h, D, k.k, D);
  const v = dense(h, D, k.v, D);
  const ctx = new Float32Array(T * D);
  const per = D / HEADS;
  const scale = 1 / Math.sqrt(per);
  const w = new Float64Array(T);
  for (let hd = 0; hd < HEADS; hd++) {
    const off = hd * per;
    for (let t = 0; t < T; t++) {
      const a = back ? t : 0;
      const z = back ? T : t + 1;
      let top = -Infinity;
      for (let u = a; u < z; u++) {
        let s = 0;
        for (let i = off; i < off + per; i++) s += q[t * D + i] * key[u * D + i];
        w[u] = s * scale;
        if (w[u] > top) top = w[u];
      }
      let sum = 0;
      for (let u = a; u < z; u++) sum += w[u] = Math.exp(w[u] - top);
      for (let u = a; u < z; u++) {
        const p = w[u] / sum;
        if (p < 1e-7) continue;
        for (let i = off; i < off + per; i++) ctx[t * D + i] += p * v[u * D + i];
      }
    }
  }
  const att = dense(ctx, D, k.o, D);
  const y = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) y[i] = x[i] + att[i];
  let f = norm(y, k.g2, k.b2);
  for (const c of k.conv) {
    const wide = new Float32Array(T * 3 * D);
    for (let t = 0; t < T; t++) for (let j = 0; j < 3; j++) if (t + j - 1 >= 0 && t + j - 1 < T) wide.set(f.subarray((t + j - 1) * D, (t + j) * D), (t * 3 + j) * D);
    f = dense(wide, 3 * D, c.w, D, c.b);
    for (let i = 0; i < f.length; i++) if (f[i] < 0) f[i] = 0;
  }
  for (let i = 0; i < y.length; i++) y[i] += f[i];
  return y;
}

let timing: Float32Array | null = null;
function timingSignal(): Float32Array {
  if (timing) return timing;
  timing = new Float32Array(T * D);
  for (let t = 0; t < T; t++)
    for (let i = 0; i < D / 2; i++) {
      const x = t * Math.exp((-i * Math.log(1e4)) / (D / 2 - 1));
      timing[t * D + i] = Math.sin(x);
      timing[t * D + D / 2 + i] = Math.cos(x);
    }
  return timing;
}

/** Ten seconds of loudnesses (from PitchView) in; how likely each chord is at each moment (108 × 170) out. */
export function runNet(net: ChordNet, loud: Float32Array, frames = T): Float32Array {
  const x0 = new Float32Array(T * BINS);
  for (let i = 0; i < frames * BINS; i++) x0[i] = (Math.log(loud[i] + 1e-6) - net.mean) / net.std;
  let x = dense(x0, BINS, net.embed, D);
  const ts = timingSignal();
  for (let i = 0; i < x.length; i++) x[i] += ts[i];
  for (const l of net.layers) {
    const f = runBlock(x, l.blocks[0], false);
    const b = runBlock(x, l.blocks[1], true);
    const both = new Float32Array(T * 2 * D);
    for (let t = 0; t < T; t++) {
      both.set(f.subarray(t * D, (t + 1) * D), t * 2 * D);
      both.set(b.subarray(t * D, (t + 1) * D), (t * 2 + 1) * D);
    }
    x = dense(both, 2 * D, l.w, D, l.b);
  }
  const y = dense(norm(x, net.g, net.b), D, net.out, CLASSES, net.outB);
  for (let r = 0; r < y.length; r += CLASSES) {
    let top = -Infinity;
    for (let i = 0; i < CLASSES; i++) top = Math.max(top, y[r + i]);
    let s = 0;
    for (let i = 0; i < CLASSES; i++) s += y[r + i] = Math.exp(y[r + i] - top);
    for (let i = 0; i < CLASSES; i++) y[r + i] /= s;
  }
  return y;
}
