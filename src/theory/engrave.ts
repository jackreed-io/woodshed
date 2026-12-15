import { LineNote } from './melody';

/**
 * Turn free-form note timings into standard note values for one bar, so a
 * melody or drill can be engraved as real sheet music: splits notes at beats,
 * merges whole beats into longer values, and marks ties.
 */

export type Dur = 'w' | 'hd' | 'h' | 'qd' | 'q' | '8d' | '8' | '16';
export const DUR_BEATS: Record<Dur, number> = { w: 4, hd: 3, h: 2, qd: 1.5, q: 1, '8d': 0.75, '8': 0.5, '16': 0.25 };

export interface Piece {
  /** Beat offset within the bar. */
  start: number;
  dur: Dur;
  /** Index into the line, or -1 for a rest. */
  note: number;
  /** Tied to the next piece of the same note (possibly in the next bar). */
  tie: boolean;
  /** Part of an eighth-note triplet (three pieces per beat). */
  triplet?: boolean;
}

interface Seg { s: number; e: number; note: number }
const EPS = 1e-4;
const near = (a: number, b: number) => Math.abs(a - b) < EPS;
const onGrid = (t: number, div: number) => near(t * div, Math.round(t * div));

export function engraveBar(line: LineNote[], barIndex: number, beatsPerBar: number): Piece[] {
  const b0 = barIndex * beatsPerBar;
  const b1 = b0 + beatsPerBar;

  // Notes clipped to the bar, with the gaps filled by rests.
  const segs: Seg[] = [];
  let cursor = 0;
  line.forEach((n, i) => {
    const s = Math.max(n.start, b0) - b0;
    const e = Math.min(n.start + n.beats, b1) - b0;
    if (e - s < EPS) return;
    if (s - cursor > EPS) segs.push({ s: cursor, e: s, note: -1 });
    segs.push({ s, e, note: i });
    cursor = e;
  });
  if (beatsPerBar - cursor > EPS) segs.push({ s: cursor, e: beatsPerBar, note: -1 });

  // Cut at beat boundaries and give each fragment a value.
  const pieces: Piece[] = [];
  for (let beat = 0; beat < beatsPerBar; beat++) {
    const inBeat = segs.filter((g) => g.e > beat + EPS && g.s < beat + 1 - EPS).map((g) => ({ s: Math.max(g.s, beat) - beat, e: Math.min(g.e, beat + 1) - beat, note: g.note }));
    const edges = inBeat.flatMap((g) => [g.s, g.e]);
    const triplet = edges.some((t) => !onGrid(t, 4)) && edges.every((t) => onGrid(t, 3));
    for (const g of inBeat) {
      if (triplet) {
        const k = Math.round((g.e - g.s) * 3);
        if (k >= 3) pieces.push({ start: beat, dur: 'q', note: g.note, tie: false });
        else for (let j = 0; j < k; j++) pieces.push({ start: beat + g.s + j / 3, dur: '8', note: g.note, tie: false, triplet: true });
        continue;
      }
      // Binary beat: work in 16ths (anything finer is rounded).
      let o = Math.round(g.s * 4);
      let len = Math.max(1, Math.round(g.e * 4) - o);
      while (len > 0) {
        let take: number;
        if (len >= 4 && o === 0) take = 4;
        else if (len >= 3 && o === 0) take = 3;
        else if (len >= 2 && o % 2 === 0) take = 2;
        else take = 1;
        pieces.push({ start: beat + o / 4, dur: ({ 4: 'q', 3: '8d', 2: '8', 1: '16' } as const)[take as 1 | 2 | 3 | 4], note: g.note, tie: false });
        o += take;
        len -= take;
      }
    }
  }

  // Merge runs of whole beats of the same note/rest into halves, dotted halves and wholes.
  const merged: Piece[] = [];
  for (let i = 0; i < pieces.length; ) {
    const p = pieces[i];
    if (p.dur !== 'q' || !Number.isInteger(p.start)) {
      merged.push(p);
      i++;
      continue;
    }
    let run = 1;
    while (i + run < pieces.length && pieces[i + run].dur === 'q' && pieces[i + run].note === p.note && Number.isInteger(pieces[i + run].start)) run++;
    let left = run;
    let at = p.start;
    while (left > 0) {
      const take = left >= 4 && at === 0 && beatsPerBar === 4 ? 4 : left >= 3 && (at === 0 || (at === 1 && beatsPerBar === 4)) ? 3 : left >= 2 ? 2 : 1;
      merged.push({ start: at, dur: ({ 4: 'w', 3: 'hd', 2: 'h', 1: 'q' } as const)[take as 1 | 2 | 3 | 4], note: p.note, tie: false });
      at += take;
      left -= take;
    }
    i += run;
  }

  // Quarter + eighth of the same note starting on the next beat → dotted quarter.
  const out: Piece[] = [];
  for (let i = 0; i < merged.length; i++) {
    const p = merged[i];
    const next = merged[i + 1];
    if (p.dur === 'q' && next && next.dur === '8' && !next.triplet && next.note === p.note && near(next.start, p.start + 1)) {
      out.push({ ...p, dur: 'qd' });
      i++;
    } else out.push(p);
  }

  // Ties: consecutive pieces of one note, and a note that carries over the barline.
  out.forEach((p, i) => {
    if (p.note < 0) return;
    const next = out[i + 1];
    if (next && next.note === p.note) p.tie = true;
    else if (!next && line[p.note].start + line[p.note].beats > b1 + EPS) p.tie = true;
  });
  return out;
}

/**
 * Which notes are beamed together: runs of two or more eighths or sixteenths (plain or dotted) inside
 * the same beat, each starting where the last one ended. Takes notes in time order, each with its
 * absolute start beat; gives [from, to) index ranges. A rest or a longer note breaks the beam.
 */
export function beamGroups(notes: { beat: number; p: { dur: Dur } }[]): [number, number][] {
  const quick = (d: Dur) => d === '8' || d === '8d' || d === '16';
  const out: [number, number][] = [];
  for (let i = 0; i < notes.length; ) {
    const beat = Math.floor(notes[i].beat + EPS);
    let j = i;
    while (j < notes.length && quick(notes[j].p.dur) && Math.floor(notes[j].beat + EPS) === beat && (j === i || near(notes[j].beat, notes[j - 1].beat + DUR_BEATS[notes[j - 1].p.dur]))) j++;
    if (j - i >= 2) out.push([i, j]);
    i = Math.max(i + 1, j);
  }
  return out;
}
