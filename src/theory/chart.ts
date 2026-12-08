import { isNoChord, normalizeSymbol, parseChord } from './chords';
import { Key, parseKey } from './keys';
import { LineNote, parseMelody } from './melody';

export type StyleId = 'swing' | 'ballad' | 'shuffle' | 'straight' | 'bossa';
export const STYLES: { id: StyleId; label: string }[] = [
  { id: 'swing', label: 'Swing' },
  { id: 'ballad', label: 'Jazz ballad' },
  { id: 'shuffle', label: 'Blues shuffle' },
  { id: 'straight', label: 'Straight 8ths' },
  { id: 'bossa', label: 'Bossa' },
];

export interface ChordSpan {
  /** Concert-pitch chord symbol, or null for "no chord". */
  symbol: string | null;
  /** Beat offset inside the bar. */
  start: number;
  beats: number;
  /** Set when a reharmonisation put this chord here (the original symbol it replaced or split). */
  sub?: string;
}

export interface Bar {
  spans: ChordSpan[];
  section?: string;
  /** Key in force for this bar (a `key:` line between bars changes it from there on). */
  key: Key;
}

export interface Chart {
  title: string;
  key: Key;
  tempo: number;
  beatsPerBar: number;
  style: StyleId;
  bars: Bar[];
  /** The tune, if the chart has `> …` melody lines. Concert pitch. */
  melody: LineNote[];
}

export interface ParseResult {
  chart: Chart;
  warnings: string[];
}

const HEADER_RE = /^\s*(title|key|tempo|bpm|time|style)\s*:\s*(.+?)\s*$/i;

/**
 * Parse the plain-text chart format:
 *
 *   title: Blues in A
 *   key: A
 *   tempo: 96
 *   style: shuffle
 *   | A7 | D7 | A7 | % |
 *   | Dm7 G7 | Cmaj7 . . A7 |
 *
 * Chords in a bar share it equally; "." holds the previous chord for one more
 * slot; "%" repeats the previous bar; "[Verse]" at the start of a line names a section.
 */
export function parseChart(text: string): ParseResult {
  const warnings: string[] = [];
  let title = 'Untitled';
  let key: Key = { tonic: 'C', mode: 'major' };
  let keyGiven = false;
  let tempo = 100;
  let beatsPerBar = 4;
  let style: StyleId = 'straight';
  const bars: Bar[] = [];
  const melodyLines: string[] = [];
  let currentKey: Key = key;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('>')) {
      melodyLines.push(line.slice(1));
      continue;
    }

    const h = line.match(HEADER_RE);
    if (h && !line.includes('|')) {
      const field = h[1].toLowerCase();
      const value = h[2];
      if (field === 'title') title = value;
      else if (field === 'key') {
        const k = parseKey(value);
        if (k) {
          // The first key is the chart's home key; later ones are key changes.
          if (bars.length === 0) key = k;
          currentKey = k;
          keyGiven = true;
        } else warnings.push(`Couldn't read key "${value}".`);
      } else if (field === 'tempo' || field === 'bpm') {
        const t = parseFloat(value);
        if (t >= 30 && t <= 320) tempo = t;
        else warnings.push(`Tempo "${value}" is out of range (30–320).`);
      } else if (field === 'time') {
        const m = value.match(/^(\d+)\s*\/\s*(\d+)$/);
        if (m && +m[1] >= 2 && +m[1] <= 7) beatsPerBar = +m[1];
        else warnings.push(`Time signature "${value}" isn't supported yet.`);
      } else if (field === 'style') {
        const s = value.toLowerCase();
        if (s === 'swing' || s === 'ballad' || s === 'shuffle' || s === 'straight' || s === 'bossa') style = s;
        else warnings.push(`Unknown style "${value}" (use swing, ballad, shuffle, straight or bossa).`);
      }
      continue;
    }

    if (!line.includes('|')) {
      warnings.push(`Ignored line (bars need | separators): "${line}"`);
      continue;
    }

    let section: string | undefined;
    let body = line;
    const sec = body.match(/^\[([^\]]+)\]\s*/);
    if (sec) {
      section = sec[1];
      body = body.slice(sec[0].length);
    }

    const cells = body.split('|').map((c) => c.trim());
    // Drop the empty cells produced by the leading/trailing pipe.
    if (cells.length && cells[0] === '') cells.shift();
    if (cells.length && cells[cells.length - 1] === '') cells.pop();

    cells.forEach((cell, i) => {
      const prev = bars[bars.length - 1];
      const tokens = cell.split(/\s+/).filter(Boolean);
      let spans: ChordSpan[];

      if (tokens.length === 0 || (tokens.length === 1 && tokens[0] === '%')) {
        spans = prev ? prev.spans.map((s) => ({ ...s })) : [{ symbol: null, start: 0, beats: beatsPerBar }];
      } else {
        const slot = beatsPerBar / tokens.length;
        spans = [];
        tokens.forEach((tok, t) => {
          if (tok === '.' || tok === '%') {
            if (spans.length) spans[spans.length - 1].beats += slot;
            else {
              const carried = prev ? prev.spans[prev.spans.length - 1].symbol : null;
              spans.push({ symbol: carried, start: 0, beats: slot });
            }
            return;
          }
          let symbol: string | null = normalizeSymbol(tok);
          if (isNoChord(symbol)) symbol = null;
          else if (!parseChord(symbol)) {
            warnings.push(`Bar ${bars.length + 1}: couldn't read chord "${tok}".`);
            symbol = null;
          } else if (!parseChord(symbol)!.known) {
            warnings.push(`Bar ${bars.length + 1}: "${tok}" isn't a chord type I know — treating it as a plain triad.`);
          }
          spans.push({ symbol, start: t * slot, beats: slot });
        });
      }
      bars.push({ spans, section: i === 0 ? section : undefined, key: currentKey });
    });
  }

  if (bars.length === 0) {
    warnings.push('No bars found — add a line like | C | F | G7 | C |');
    bars.push({ spans: [{ symbol: null, start: 0, beats: beatsPerBar }], key: currentKey });
  }

  if (!keyGiven) {
    const guess = guessKey(bars);
    if (guess) key = guess;
    const guessed = key;
    bars.forEach((b) => (b.key = guessed));
  }

  const melody = parseMelody(melodyLines, beatsPerBar);
  warnings.push(...melody.warnings);
  const end = bars.length * beatsPerBar;
  const notes = melody.notes.filter((n) => n.start < end).map((n) => ({ ...n, beats: Math.min(n.beats, end - n.start) }));

  return { chart: { title, key, tempo, beatsPerBar, style, bars, melody: notes }, warnings };
}

/** Very small key guess when the chart doesn't say: last chord, else first chord. */
function guessKey(bars: Bar[]): Key | null {
  const symbols = bars.flatMap((b) => b.spans.map((s) => s.symbol)).filter((s): s is string => !!s);
  const pick = symbols[0];
  if (!pick) return null;
  const c = parseChord(pick);
  if (!c) return null;
  return { tonic: c.root, mode: c.intervals.includes('3m') ? 'minor' : 'major' };
}

export function totalBeats(chart: Chart): number {
  return chart.bars.length * chart.beatsPerBar;
}

export interface Location {
  barIndex: number;
  spanIndex: number;
  span: ChordSpan;
  beatInBar: number;
}

/** Where in the chart a beat position falls (the chart loops). */
export function locate(chart: Chart, beat: number): Location {
  const total = totalBeats(chart);
  const b = ((beat % total) + total) % total;
  const barIndex = Math.min(chart.bars.length - 1, Math.floor(b / chart.beatsPerBar));
  const beatInBar = b - barIndex * chart.beatsPerBar;
  const spans = chart.bars[barIndex].spans;
  let spanIndex = 0;
  for (let i = 0; i < spans.length; i++) if (beatInBar >= spans[i].start - 1e-9) spanIndex = i;
  return { barIndex, spanIndex, span: spans[spanIndex], beatInBar };
}

export interface Upcoming {
  symbol: string | null;
  barIndex: number;
  spanIndex: number;
  /** Beats from the start of the current span until the change. */
  beatsAway: number;
}

/** The next span whose chord differs from the one at (barIndex, spanIndex). */
export function nextChange(chart: Chart, barIndex: number, spanIndex: number): Upcoming | null {
  const current = chart.bars[barIndex].spans[spanIndex];
  let beatsAway = current.beats;
  let b = barIndex;
  let s = spanIndex;
  const spanCount = chart.bars.reduce((n, bar) => n + bar.spans.length, 0);
  for (let i = 0; i < spanCount; i++) {
    s++;
    if (s >= chart.bars[b].spans.length) {
      s = 0;
      b = (b + 1) % chart.bars.length;
    }
    const span = chart.bars[b].spans[s];
    if (span.symbol !== current.symbol) return { symbol: span.symbol, barIndex: b, spanIndex: s, beatsAway };
    beatsAway += span.beats;
  }
  return null;
}

/** Absolute beat at which a bar starts. */
export function barStartBeat(chart: Chart, barIndex: number): number {
  return barIndex * chart.beatsPerBar;
}
