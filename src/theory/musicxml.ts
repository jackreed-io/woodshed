import { Note } from 'tonal';
import { parseChord } from './chords';

/**
 * MusicXML lead sheet → Woodshed chart text (chords + melody).
 *
 * Reads the first part: chord symbols (<harmony>), the notes of voice 1, key,
 * metre and tempo. Written pitches of transposing parts are converted to
 * concert pitch. Repeats and endings are not unrolled yet (a warning says so).
 *
 * The XML parser is passed in so this stays testable outside a browser.
 */

type XmlEl = {
  tagName?: string;
  nodeName: string;
  childNodes: ArrayLike<unknown>;
  textContent: string | null;
  getAttribute(name: string): string | null;
  getElementsByTagName(name: string): ArrayLike<XmlEl>;
};
type XmlDoc = { getElementsByTagName(name: string): ArrayLike<XmlEl> };
export type XmlParser = (xml: string) => XmlDoc;

const KIND_SUFFIX: Record<string, string> = {
  major: '', minor: 'm', augmented: 'aug', diminished: 'dim', dominant: '7', 'major-seventh': 'maj7',
  'minor-seventh': 'm7', 'diminished-seventh': 'dim7', 'augmented-seventh': '7#5', 'half-diminished': 'm7b5',
  'major-minor': 'mMaj7', 'major-sixth': '6', 'minor-sixth': 'm6', 'dominant-ninth': '9', 'major-ninth': 'maj9',
  'minor-ninth': 'm9', 'dominant-11th': '11', 'minor-11th': 'm11', 'dominant-13th': '13', 'major-13th': 'maj13',
  'minor-13th': 'm13', 'suspended-second': 'sus2', 'suspended-fourth': 'sus4', power: '5',
};

const MAJOR_BY_FIFTHS = ['Cb', 'Gb', 'Db', 'Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#'];
const MINOR_BY_FIFTHS = ['Ab', 'Eb', 'Bb', 'F', 'C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'G#', 'D#', 'A#'];
const STEP_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const kids = (el: XmlEl): XmlEl[] => Array.from(el.childNodes as ArrayLike<XmlEl>).filter((n) => !!n && typeof n.getAttribute === 'function');
const first = (el: XmlEl, tag: string): XmlEl | undefined => el.getElementsByTagName(tag)[0];
const text = (el: XmlEl | undefined, tag: string): string | undefined => (el ? first(el, tag)?.textContent?.trim() : undefined) || undefined;
const num = (el: XmlEl | undefined, tag: string): number | undefined => {
  const t = text(el, tag);
  return t === undefined || Number.isNaN(Number(t)) ? undefined : Number(t);
};
const acc = (alter: number) => (alter > 0 ? '#'.repeat(alter) : 'b'.repeat(-alter));

function harmonySymbol(h: XmlEl): string | null {
  const kindEl = first(h, 'kind');
  const kind = kindEl?.textContent?.trim() ?? 'major';
  if (kind === 'none') return null;
  const step = text(h, 'root-step');
  if (!step) return null;
  const root = step + acc(Math.round(num(h, 'root-alter') ?? 0));
  let suffix = KIND_SUFFIX[kind];
  if (suffix === undefined) suffix = kindEl?.getAttribute('text') ?? '';
  const degrees = Array.from(h.getElementsByTagName('degree'))
    .map((d) => {
      const value = num(d, 'degree-value');
      const type = text(d, 'degree-type');
      if (!value || type === 'subtract') return '';
      return acc(Math.round(num(d, 'degree-alter') ?? 0)) + value;
    })
    .join('');
  const bassStep = text(h, 'bass-step');
  const bass = bassStep ? '/' + bassStep + acc(Math.round(num(h, 'bass-alter') ?? 0)) : '';
  // Prefer the richest spelling our chord engine understands.
  for (const candidate of [`${root}${suffix}${degrees}`, `${root}${suffix}`]) {
    if (parseChord(candidate)?.known) return candidate + bass;
  }
  return `${root}${suffix.startsWith('m') && !suffix.startsWith('maj') ? 'm' : ''}${bass}`;
}

interface RawNote { start: number; end: number; midi: number }

export interface MusicXmlResult {
  text: string;
  warnings: string[];
}

export function musicXmlToChartText(xml: string, parse: XmlParser): MusicXmlResult {
  const warnings: string[] = [];
  const doc = parse(xml);
  const part = doc.getElementsByTagName('part')[0];
  if (!part) return { text: '', warnings: ["This doesn't look like a MusicXML score (no <part> found)."] };

  const title = doc.getElementsByTagName('work-title')[0]?.textContent?.trim() || doc.getElementsByTagName('movement-title')[0]?.textContent?.trim() || 'Imported tune';
  let divisions = 1;
  let beatsPerBar = 4;
  let beatUnit = 4;
  let keyName: string | null = null;
  let tempo: number | null = null;
  let transpose = 0;
  let swing = false;
  const notes: RawNote[] = [];
  const chords: { beat: number; symbol: string | null }[] = [];
  let barStart = 0; // in quarter-note beats
  let unrolled = false;

  const measures = kids(part).filter((m) => m.nodeName === 'measure');
  measures.forEach((measure, mi) => {
    // Pass 1: this measure's attributes (they can change divisions before any note).
    for (const el of kids(measure)) {
      if (el.nodeName !== 'attributes') continue;
      divisions = num(el, 'divisions') ?? divisions;
      const time = first(el, 'time');
      if (time && mi === 0) {
        beatsPerBar = num(time, 'beats') ?? beatsPerBar;
        beatUnit = num(time, 'beat-type') ?? beatUnit;
      }
      const key = first(el, 'key');
      if (key && keyName === null) {
        const fifths = Math.max(-7, Math.min(7, Math.round(num(key, 'fifths') ?? 0)));
        const minor = text(key, 'mode') === 'minor';
        keyName = minor ? MINOR_BY_FIFTHS[fifths + 7] + 'm' : MAJOR_BY_FIFTHS[fifths + 7];
      }
      const tr = first(el, 'transpose');
      if (tr) transpose = Math.round(num(tr, 'chromatic') ?? 0) + 12 * Math.round(num(tr, 'octave-change') ?? 0);
    }
    const barBeats = (beatsPerBar * 4) / beatUnit;

    let cursor = 0; // divisions from the start of the measure
    let maxCursor = 0;
    const local: RawNote[] = [];
    const localChords: { beat: number; symbol: string | null }[] = [];
    for (const el of kids(measure)) {
      switch (el.nodeName) {
        case 'harmony':
          localChords.push({ beat: cursor / divisions, symbol: harmonySymbol(el) });
          break;
        case 'direction': {
          const sound = first(el, 'sound');
          const t = sound?.getAttribute('tempo') ?? text(el, 'per-minute');
          if (t && tempo === null && !Number.isNaN(parseFloat(t))) tempo = Math.round(parseFloat(t));
          if (/swing/i.test(el.textContent ?? '')) swing = true;
          break;
        }
        case 'sound': {
          const t = el.getAttribute('tempo');
          if (t && tempo === null) tempo = Math.round(parseFloat(t));
          break;
        }
        case 'barline':
          if (first(el, 'repeat') || first(el, 'ending')) unrolled = true;
          break;
        case 'backup':
          cursor -= num(el, 'duration') ?? 0;
          break;
        case 'forward':
          cursor += num(el, 'duration') ?? 0;
          break;
        case 'note': {
          if (first(el, 'grace')) break;
          const dur = num(el, 'duration') ?? 0;
          if (first(el, 'chord')) break; // keep the first note of a stack
          const voice = text(el, 'voice') ?? '1';
          const pitch = first(el, 'pitch');
          if (voice === '1' && pitch && !first(el, 'rest')) {
            const step = text(pitch, 'step') ?? 'C';
            const midi = (num(pitch, 'octave')! + 1) * 12 + STEP_PC[step] + Math.round(num(pitch, 'alter') ?? 0) + transpose;
            const ties = Array.from(el.getElementsByTagName('tie')).map((t) => t.getAttribute('type'));
            const all = [...notes, ...local];
            const prev = all[all.length - 1];
            const start = cursor / divisions;
            if (ties.includes('stop') && prev && prev.midi === midi) {
              // Extend the tied note (its end is patched once the bar offset is known).
              local.push({ start, end: start + dur / divisions, midi: -midi - 1000 });
            } else local.push({ start, end: start + dur / divisions, midi });
          }
          cursor += dur;
          break;
        }
      }
      maxCursor = Math.max(maxCursor, cursor);
    }

    // A short first measure is a pickup: push its contents to the end of a full bar.
    const used = maxCursor / divisions;
    const shift = mi === 0 && used > 0 && used < barBeats - 1e-6 ? barBeats - used : 0;
    for (const n of local) {
      if (n.midi < 0) {
        const prev = notes[notes.length - 1];
        if (prev) prev.end = barStart + shift + n.end;
      } else notes.push({ start: barStart + shift + n.start, end: barStart + shift + n.end, midi: n.midi });
    }
    for (const c of localChords) chords.push({ beat: barStart + shift + c.beat, symbol: c.symbol });
    barStart += barBeats;
  });

  if (unrolled) warnings.push('This score has repeats or endings; they are not unrolled yet, so the form plays straight through once.');
  if (!chords.some((c) => c.symbol)) warnings.push('No chord symbols found in the file — add chords to the bars to get scales and arpeggios.');
  if (beatUnit !== 4) warnings.push(`Time signature ${beatsPerBar}/${beatUnit} was read as ${(beatsPerBar * 4) / beatUnit} quarter-note beats per bar.`);

  const barBeats = (beatsPerBar * 4) / beatUnit;
  const barCount = Math.round(barStart / barBeats);
  const sharpKey = /#/.test(keyName ?? '') || ['G', 'D', 'A', 'E', 'B', 'Em', 'Bm'].includes(keyName ?? '');
  const nameOf = (midi: number) => (sharpKey ? Note.fromMidiSharps(midi) : Note.fromMidi(midi));

  // ── chords → bar text ────────────────────────────────────────────────
  const chordBars: string[] = [];
  let carried: string | null = null;
  for (let b = 0; b < barCount; b++) {
    const s0 = b * barBeats;
    const inBar = chords.filter((c) => c.beat >= s0 - 1e-6 && c.beat < s0 + barBeats - 1e-6);
    const slots = Number.isInteger(barBeats) ? barBeats : 1;
    const tokens: string[] = [];
    for (let i = 0; i < slots; i++) {
      const here = inBar.filter((c) => Math.abs(Math.round(c.beat - s0) - i) < 1e-6 && Math.round(c.beat - s0) === i).pop();
      if (here) {
        carried = here.symbol;
        tokens.push(here.symbol ?? 'N.C.');
      } else tokens.push(i === 0 ? (carried ?? 'N.C.') : '.');
    }
    let cell = tokens.join(' ');
    if (tokens.slice(1).every((t) => t === '.')) cell = tokens[0];
    else if (slots === 4 && tokens[1] === '.' && tokens[3] === '.' && tokens[2] !== '.') cell = `${tokens[0]} ${tokens[2]}`;
    chordBars.push(cell);
  }

  // ── melody → bar text ────────────────────────────────────────────────
  const SUBS = [1, 2, 3, 4, 6, 8, 12, 24];
  const onGrid = (t: number, n: number) => Math.abs(t * n - Math.round(t * n)) < 1e-3;
  const melodyBars: string[] = [];
  let silentBefore = true;
  for (let b = 0; b < barCount; b++) {
    const cells: string[] = [];
    for (let i = 0; i < Math.round(barBeats); i++) {
      const t0 = b * barBeats + i;
      const edges = notes.flatMap((n) => [n.start, n.end]).filter((t) => t > t0 + 1e-6 && t < t0 + 1 - 1e-6).map((t) => t - t0);
      const n = SUBS.find((s) => edges.every((e) => onGrid(e, s))) ?? 24;
      const parts: string[] = [];
      for (let j = 0; j < n; j++) {
        const t = t0 + j / n;
        const starting = notes.find((x) => Math.abs(x.start - t) < 1e-3);
        const sounding = notes.find((x) => x.start < t - 1e-3 && x.end > t + 1e-3);
        if (starting) {
          parts.push(nameOf(starting.midi));
          silentBefore = false;
        } else if (sounding) parts.push('.');
        else {
          parts.push(silentBefore && j > 0 ? '.' : 'r');
          silentBefore = true;
        }
      }
      cells.push(n === 1 ? parts[0] : `[${parts.join(' ')}]`);
    }
    melodyBars.push(cells.join(' '));
  }

  const lines = [`title: ${title}`, `key: ${keyName ?? 'C'}`, `tempo: ${tempo ?? 120}`];
  if (Math.round(barBeats) !== 4) lines.push(`time: ${Math.round(barBeats)}/4`);
  lines.push(`style: ${swing ? 'swing' : 'straight'}`);
  const hasMelody = notes.length > 0;
  for (let b = 0; b < barCount; b += 4) {
    lines.push(`| ${chordBars.slice(b, b + 4).join(' | ')} |`);
    if (hasMelody) lines.push(`> ${melodyBars.slice(b, b + 4).join(' | ')} |`);
  }
  if (barCount === 0) warnings.push('No measures found in the first part.');
  return { text: lines.join('\n'), warnings };
}
