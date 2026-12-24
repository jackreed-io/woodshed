import { parseChord } from './chords';
import type { Chart } from './chart';
import { mod12, pcOf } from './keys';
import type { LineNote } from './melody';

/**
 * A tune made easier without rewriting it: the quick notes between the beats are left out, so what
 * remains is still the tune, with the band and the chords as they were. The number is the shortest
 * note kept, in beats: 0 is the tune as written.
 */
export type Ease = 0 | 0.5 | 1 | 2;
export const EASES: { id: Ease; label: string; hint: string }[] = [
  { id: 0, label: 'As written', hint: 'Every note of the tune' },
  { id: 0.5, label: 'A bit easier', hint: 'Without the quickest notes' },
  { id: 1, label: 'Easier', hint: 'One note to a beat' },
  { id: 2, label: 'Simplest', hint: 'Only the notes the tune leans on' },
];

const tonesAt = (chart: Pick<Chart, 'bars' | 'beatsPerBar'>, beat: number): Set<number> | null => {
  const bar = chart.bars[Math.floor(beat / chart.beatsPerBar)];
  const at = beat % chart.beatsPerBar;
  const sp = bar?.spans.find((s) => at >= s.start - 1e-6 && at < s.start + s.beats - 1e-6);
  const c = sp?.symbol ? parseChord(sp.symbol) : null;
  return c ? new Set(c.pcs.map(mod12)) : null;
};

/** The tune with nothing shorter than `ease` beats: in each stretch, the note that carries it. */
export function easeLine(line: LineNote[], chart: Pick<Chart, 'bars' | 'beatsPerBar'>, ease: Ease): LineNote[] {
  if (!ease || !line.length) return line;
  const per = chart.beatsPerBar;
  const end = Math.max(chart.bars.length * per, ...line.map((n) => n.start + n.beats));
  const out: LineNote[] = [];
  let open = false; // the last note kept is still sounding
  let i = 0;
  for (let bar = 0; bar * per < end - 1e-6; bar++) {
    for (let at = 0; at < per - 1e-6; at += ease) {
      const s = bar * per + at;
      const len = Math.min(ease, per - at);
      const e = s + len;
      while (i < line.length && line[i].start < s - 1e-6 && line[i].start + line[i].beats <= s + 1e-6) i++;
      const starts = line.filter((n, k) => k >= i && n.start >= s - 1e-6 && n.start < e - 1e-6);
      const into = line[i] && line[i].start < s - 1e-6 ? Math.min(e, line[i].start + line[i].beats) - s : 0;
      if (!starts.length || into >= len / 2 - 1e-6) {
        // the note before carries on through here, or there is a rest
        if (open && into > len * 0.25) out[out.length - 1].beats = e - out[out.length - 1].start;
        else open = false;
        continue;
      }
      const tones = tonesAt(chart, s);
      const worth = (n: LineNote) => (Math.abs(n.start - s) < 1e-6 ? 2.5 : 0) + (tones?.has(mod12(n.midi)) ? 2 : 0) + 2 * Math.min(1, n.beats / len);
      const best = starts.reduce((a, b) => (worth(b) > worth(a) + 1e-6 ? b : a));
      out.push({ start: s, beats: len, midi: best.midi });
      open = true;
    }
  }
  return out;
}

/** The steps worth offering for this tune: a step that hardly takes a note away is left out. */
export function easesFor(chart: Pick<Chart, 'bars' | 'beatsPerBar' | 'melody'>): Ease[] {
  const out: Ease[] = [0];
  let n = chart.melody.length;
  if (!n) return out;
  for (const e of [0.5, 1, 2] as const) {
    const k = easeLine(chart.melody, chart, e).length;
    if (k <= n * 0.88 && k >= 4) {
      out.push(e);
      n = k;
    }
  }
  return out;
}

/** The nearest step this tune has to the one asked for (never harder than asked, if there is one). */
export const nearestEase = (want: number | undefined, has: Ease[]): Ease => has.reduce((a, b) => (b <= (want ?? 0) + 1e-6 ? b : a), 0 as Ease);

export type Hard = 1 | 2 | 3;
export const HARD_NAMES: Record<Hard, string> = { 1: 'Easy', 2: 'Medium', 3: 'Hard' };

/** How much there is to do in a tune: its speed, how many different notes, how far it reaches and jumps, notes outside the key. */
export function tuneWork(chart: Chart): number {
  const m = chart.melody;
  if (!m.length) return 0;
  const sec = 60 / chart.tempo;
  // the same note again is no harder for being quick
  const gaps = m.slice(1).map((n, i) => (n.start - m[i].start) * sec * (n.midi === m[i].midi ? 2 : 1)).sort((a, b) => a - b);
  const quick = 1 / Math.max(0.08, gaps[Math.floor(gaps.length * 0.2)] ?? 1);
  const pcs = m.map((n) => n.midi);
  const reach = Math.max(...pcs) - Math.min(...pcs);
  const kinds = new Set(pcs).size;
  const jumps = m.slice(1).filter((n, i) => Math.abs(n.midi - m[i].midi) > 5).length / m.length;
  const tonic = pcOf(chart.key.tonic) + (chart.key.mode === 'minor' ? 3 : 0);
  const out = m.filter((n) => ![0, 2, 4, 5, 7, 9, 11].includes(mod12(n.midi - tonic))).length / m.length;
  return quick * 1.1 + kinds * 0.28 + reach * 0.09 + jumps * 5 + out * 8 + m.length / 120;
}

/** How much there is to do in a set of chords: how often they change, how many there are, how rich and how far from the key. */
export function chordWork(chart: Chart): number {
  const spans = chart.bars.flatMap((b) => b.spans).filter((s) => s.symbol);
  if (!spans.length) return 0;
  const changes = spans.filter((s, i) => i === 0 || s.symbol !== spans[i - 1].symbol);
  const perSec = changes.length / ((chart.bars.length * chart.beatsPerBar * 60) / chart.tempo);
  const roots = new Set(changes.map((s) => parseChord(s.symbol!)?.rootPc)).size;
  const rich = changes.filter((s) => (parseChord(s.symbol!)?.pcs.length ?? 3) > 3).length / changes.length;
  return perSec * 4 + roots * 0.55 + rich * 1.6 + new Set(changes.map((s) => s.symbol)).size * 0.12;
}

/** Easy, medium or hard: by the tune when there is one, otherwise by the chords. */
export function hardness(chart: Chart): Hard {
  const w = chart.melody.length ? tuneWork(chart) / 7 : chordWork(chart) / 5.6;
  return w < 1 ? 1 : w < (chart.melody.length ? 1.27 : 1.78) ? 2 : 3;
}
