import { parseChord } from './chords';

/**
 * Reading iReal Pro charts: a link that starts `irealb://` (or the older
 * `irealbook://`), as iReal Pro shares them, one tune or a whole playlist.
 * Each tune becomes ordinary chart text for this app, with repeats, numbered
 * endings and D.C./D.S. written out in the order they are played.
 *
 * The format isn't published. What is known comes from open readers, chiefly
 * pianosnake/ireal-reader (MIT) and its note on the 50-character scrambling.
 */

export interface IRealSong {
  title: string;
  composer: string;
  style: string;
  /** "C", "Eb", "A-" (minor). */
  key: string;
  bpm: number;
  /** The chart, unscrambled, in iReal's own tokens. */
  music: string;
}

const MUSIC_PREFIX = '1r34LbKcu7';

/** iReal scrambles the chart 50 characters at a time; doing it twice gives the original back. */
function swap50(s: string): string {
  const a = s.split('');
  for (let i = 0; i < 5; i++) [a[i], a[49 - i]] = [s[49 - i], s[i]];
  for (let i = 10; i < 24; i++) [a[i], a[49 - i]] = [s[49 - i], s[i]];
  return a.join('');
}
export function unscramble(s: string): string {
  let out = '';
  while (s.length > 50) {
    const p = s.slice(0, 50);
    s = s.slice(50);
    out += s.length < 2 ? p : swap50(p);
  }
  return out + s;
}
/** The same scrambling, the other way: used to write a link (and to test reading one). */
export const scramble = unscramble;

const titleOf = (t: string) => {
  // "Girl From Ipanema, The" → "The Girl From Ipanema"
  const m = t.match(/^(.*), (The|A|An)$/);
  return (m ? `${m[2]} ${m[1]}` : t).trim();
};
const composerOf = (c: string) => {
  // iReal writes "Jobim Antonio-Carlos": surname first
  const parts = c.trim().split(/\s+/);
  return parts.length === 2 ? `${parts[1]} ${parts[0]}` : c.trim();
};

/** Every tune in a link, a pasted page that holds one, or an exported .html file's text. */
export function readIReal(input: string): { name?: string; songs: IRealSong[] } {
  const m = input.match(/ireal(b|book):\/\/([^"'<>\s]+)/);
  if (!m) return { songs: [] };
  let body: string;
  try {
    body = decodeURIComponent(m[2]);
  } catch {
    body = m[2];
  }
  const old = m[1] === 'book';
  const parts = body.split('===');
  const name = parts.length > 1 && !parts[parts.length - 1].includes('=') ? parts.pop() : undefined;
  const songs: IRealSong[] = [];
  for (const raw of parts) {
    const f = raw.split(/=+/).filter((x) => x !== '');
    if (f.length < 5) continue;
    let music: string | undefined;
    let bpm = 0;
    if (old) {
      // title = composer = style = key = n = music
      music = f[5] ?? f[4];
    } else {
      const at = f.findIndex((x) => x.startsWith(MUSIC_PREFIX));
      if (at < 0) continue;
      music = unscramble(f[at].slice(MUSIC_PREFIX.length));
      // after the music: (comping style,) bpm, repeats
      const tail = f.slice(at + 1).filter((x) => /^\d+$/.test(x));
      bpm = tail.length ? parseInt(tail[0], 10) : 0;
    }
    if (!music) continue;
    songs.push({ title: titleOf(f[0]), composer: composerOf(f[1] ?? ''), style: f[2] ?? '', key: f[3] ?? 'C', bpm, music });
  }
  return { name: name?.trim() || undefined, songs };
}

// ── chord qualities ────────────────────────────────────────────────────

const QUALITY: [RegExp, string][] = [
  [/^\^$/, 'maj'],
  [/^\^/, 'maj'],
  [/^-\^/, 'mMaj'],
  [/^-/, 'm'],
  [/^h$/, 'm7b5'],
  [/^h7/, 'm7b5'],
  [/^h9/, 'm9b5'],
  [/^h/, 'm7b5'],
  [/^o/, 'dim'],
  [/^\+/, 'aug'],
];
const SIMPLER: [RegExp, string][] = [
  [/^mMaj/, 'mMaj7'],
  [/^m\d*b5|^m7b5|^m9b5/, 'm7b5'],
  [/^maj/, 'maj7'],
  [/^m(?!aj)/, 'm7'],
  [/^dim/, 'dim7'],
  [/^aug/, 'aug'],
  [/sus/, '7sus4'],
  [/^(7|9|11|13)/, '7'],
  [/^6/, '6'],
];

/** An iReal chord ("C^7", "F-7", "Bh7", "E7b9/G#") as this app writes it, or null if it can't be read at all. */
export function irealChord(tok: string): { symbol: string; simplified: boolean } | null {
  const m = tok.match(/^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/);
  if (!m) return null;
  let q = m[2];
  for (const [re, to] of QUALITY)
    if (re.test(q)) {
      q = q.replace(re, to);
      break;
    }
  q = q
    .replace(/^maj$/, '')
    .replace(/sus$/, 'sus4')
    .replace(/^2$/, 'sus2')
    .replace(/^7b9sus4$/, '7sus4b9')
    .replace(/^7alt$/, '7alt');
  const bass = m[3] && m[3] !== m[1] ? `/${m[3]}` : '';
  const known = (suffix: string) => parseChord(`${m[1]}${suffix}`)?.known;
  if (known(q)) return { symbol: `${m[1]}${q}${bass}`, simplified: false };
  // an alteration this app doesn't spell: drop them one at a time from the end, then fall to the plain chord of its family
  let cut = q;
  while (/(b|#)\d+$|add\d+$|sus4$/.test(cut)) {
    cut = cut.replace(/((b|#)\d+|add\d+|sus4)$/, '');
    if (cut && known(cut)) return { symbol: `${m[1]}${cut}${bass}`, simplified: true };
  }
  for (const [re, to] of SIMPLER) if (re.test(q) && known(to)) return { symbol: `${m[1]}${to}${bass}`, simplified: true };
  return known('') ? { symbol: `${m[1]}${bass}`, simplified: true } : null;
}

// ── the chart ──────────────────────────────────────────────────────────

/** One bar while reading: its slots ("." holds the chord before), and where it sits. */
interface RBar {
  cells: string[];
  section?: string;
}

const STYLE_WORDS: [RegExp, string, number][] = [
  [/ballad|slow/i, 'ballad', 66],
  [/bossa|samba|latin|afro|salsa|cha|rumba|bolero|calypso|reggae/i, 'bossa', 130],
  [/shuffle|blues/i, 'shuffle', 104],
  [/up tempo|fast|bebop/i, 'swing', 200],
  [/medium up/i, 'swing', 160],
  [/swing|jazz|gypsy|waltz|ragtime|dixie/i, 'swing', 120],
];

/** How many beats a bar has in this app for an iReal time signature ("44", "34", "68", "12"). */
function beatsOf(t: string): number {
  if (t === '12') return 4; // 12/8
  const n = parseInt(t[0], 10);
  const d = t.slice(1);
  if (d === '8') return n === 6 ? 2 : n === 9 ? 3 : n >= 2 && n <= 7 ? n : 4;
  if (d === '2') return n === 2 ? 4 : n === 3 ? 6 : 4;
  return n >= 2 && n <= 7 ? n : 4;
}

/** Bars from the slots that hold something: "C . F ." becomes "C F", "C . . ." becomes "C". */
function tidy(cells: string[]): string {
  let c = cells.slice();
  for (const d of [8, 6, 4, 3, 2]) {
    if (c.length % d === 0 && c.length > 1 && c.every((x, i) => i % d === 0 || x === '.')) {
      c = c.filter((_, i) => i % d === 0);
      break;
    }
  }
  return c.join(' ');
}

/**
 * One iReal tune as chart text. Repeats, endings, "D.C. al Fine" and the like
 * are written out in playing order, since this app's band plays a chart
 * straight through and round again.
 */
export function irealToChartText(song: IRealSong): { text: string; warnings: string[] } {
  const warnings: string[] = [];
  const bars: RBar[] = [];
  let cur: RBar | null = null;
  let section: string | undefined;
  let beats: number | null = null;
  let timeChanges = false;
  let repeatStart = 0;
  let firstEnding: number | null = null;
  let times = 2;
  let segno = 0;
  let toCoda: number | null = null;
  let fine: number | null = null;
  let jump: 'dcFine' | 'dcCoda' | 'dsCoda' | 'dsFine' | 'dc' | 'ds' | null = null;
  let done = false;
  let twoBarRepeat: RBar | null = null;
  let simplified = 0;
  let unread = 0;
  let lastRoot = 'C';

  const open = (): RBar => {
    if (!cur) {
      cur = { cells: [], section };
      section = undefined;
    }
    return cur;
  };
  const copy = (b: RBar): RBar => ({ cells: b.cells.slice() });
  const has = (b: RBar) => b.cells.some((c) => c !== '.');
  const close = () => {
    if (done) {
      cur = null;
      return;
    }
    const b = cur;
    cur = null;
    if (twoBarRepeat) {
      // the second bar of a two-bar repeat sign
      bars.push(twoBarRepeat);
      twoBarRepeat = null;
      return;
    }
    if (!b || !has(b)) {
      // nothing in it: spacing, not music (keep the section name for the next bar)
      if (b?.section) section = b.section;
      return;
    }
    if (b.cells.includes('%2')) {
      const n = bars.length;
      if (n >= 2) {
        bars.push({ ...copy(bars[n - 2]), section: b.section });
        twoBarRepeat = copy(bars[n - 1]);
      }
      return;
    }
    if (b.cells.includes('%')) {
      const prev = bars[bars.length - 1];
      bars.push(prev ? { ...copy(prev), section: b.section } : { cells: ['N.C.'], section: b.section });
    } else bars.push(b);
    if (jump) {
      const end = bars.length;
      const from = jump.startsWith('ds') ? segno : 0;
      const upTo = jump.endsWith('Fine') ? (fine ?? end) : jump.endsWith('Coda') ? (toCoda ?? end) : end;
      bars.push(...bars.slice(from, Math.max(from, upTo)).map(copy));
      if (!jump.endsWith('Coda')) done = true;
      jump = null;
    }
  };
  const repeat = () => {
    close();
    if (done) return;
    const end = firstEnding ?? bars.length;
    const body = bars.slice(repeatStart, end).map(copy);
    for (let i = 1; i < (firstEnding === null ? times : 2); i++) bars.push(...body);
    times = 2;
  };

  let s = song.music;
  const eat = (n: number) => (s = s.slice(n));
  while (s.length && !done) {
    let m: RegExpMatchArray | null;
    if (s.startsWith('XyQ')) {
      open().cells.push('.', '.', '.');
      eat(3);
    } else if (s.startsWith('Kcl')) {
      close();
      open().cells.push('%');
      eat(3);
    } else if (s.startsWith('LZ')) {
      // "LZ" is a slot and then the bar line
      open().cells.push('.');
      close();
      eat(2);
    } else if (s[0] === '|' || s[0] === '[' || s[0] === ']') {
      close();
      eat(1);
    } else if (s[0] === 'Z') {
      close();
      eat(1);
    } else if (s[0] === '{') {
      close();
      repeatStart = bars.length;
      firstEnding = null;
      eat(1);
    } else if (s[0] === '}') {
      repeat();
      eat(1);
    } else if ((m = s.match(/^\*(\w)/))) {
      close();
      section = { i: 'Intro', v: 'Verse' }[m[1]] ?? m[1];
      eat(2);
    } else if ((m = s.match(/^T(\d\d)/))) {
      const b = beatsOf(m[1]);
      if (beats === null) beats = b;
      else if (b !== beats) timeChanges = true;
      eat(3);
    } else if ((m = s.match(/^N(\d)/))) {
      if (m[1] === '1') firstEnding = bars.length;
      eat(2);
    } else if ((m = s.match(/^<([^>]*)>/))) {
      const c = m[1].replace(/^\*\d\d/, '').trim().toLowerCase();
      const x = c.match(/^(\d+)\s*x$/);
      if (x) times = Math.max(2, Math.min(8, parseInt(x[1], 10)));
      else if (/d\.?c\.? al fine/.test(c)) jump = 'dcFine';
      else if (/d\.?c\.? al coda/.test(c)) jump = 'dcCoda';
      else if (/d\.?s\.? al coda/.test(c)) jump = 'dsCoda';
      else if (/d\.?s\.? al fine/.test(c)) jump = 'dsFine';
      else if (/^d\.?c\.?( al.*)?$/.test(c)) jump = 'dc';
      else if (/^d\.?s\.?( al.*)?$/.test(c)) jump = 'ds';
      else if (/^fine$/.test(c)) fine = bars.length + 1;
      eat(m[0].length);
    } else if (s[0] === '(') {
      // an alternate chord written small above the bar: not played
      const end = s.indexOf(')');
      eat(end < 0 ? 1 : end + 1);
    } else if (s[0] === 'x') {
      open().cells.push('%');
      eat(1);
    } else if (s[0] === 'r') {
      open().cells.push('%2');
      eat(1);
    } else if (s[0] === 'n') {
      open().cells.push('N.C.');
      eat(1);
    } else if (s[0] === 'p') {
      open().cells.push('.');
      eat(1);
    } else if (s[0] === ' ') {
      open().cells.push('.');
      eat(1);
    } else if (s[0] === 'S') {
      segno = bars.length;
      eat(1);
    } else if (s[0] === 'Q') {
      // the first coda sign is where to jump from; the second is where the coda starts
      if (toCoda === null) toCoda = bars.length + (cur && has(cur) ? 1 : 0);
      eat(1);
    } else if ((m = s.match(/^([A-GW][#b]?)([+\-^\dhob#suadlt]*)(\/[A-G][#b]?)?/))) {
      // letters that also end a chord ("s" and "l" switch chord size) can trail a quality: give them back
      let quality = m[2];
      let len = m[0].length;
      if (!m[3]) {
        while (/[sl]$/.test(quality) && !/sus$|alt$/.test(quality)) {
          quality = quality.slice(0, -1);
          len--;
        }
      }
      const root = m[1] === 'W' ? lastRoot : m[1];
      const tok = m[1] === 'W' ? `${root}${m[3] ?? ''}` : `${root}${quality}${m[3] ?? ''}`;
      if (m[1] !== 'W') lastRoot = `${root}${quality}`;
      const ch = irealChord(tok);
      if (!ch) {
        unread++;
        open().cells.push('N.C.');
      } else {
        if (ch.simplified) simplified++;
        open().cells.push(ch.symbol);
      }
      eat(len);
    } else eat(1); // commas, size switches, spacers, fermatas, the end mark
  }
  close();

  if (timeChanges) warnings.push('The time signature changes part-way; the whole chart is read in the first one.');
  if (simplified) warnings.push(`${simplified} chord${simplified === 1 ? ' was' : 's were'} written more simply (an alteration this app doesn't spell).`);
  if (unread) warnings.push(`${unread} chord${unread === 1 ? '' : 's'} couldn't be read and ${unread === 1 ? 'is' : 'are'} left as a rest.`);
  if (!bars.length) return { text: '', warnings: ['No bars found in this chart.'] };

  const minor = /-$|m$/.test(song.key);
  const tonic = song.key.replace(/-$|m$/, '') || 'C';
  const style = STYLE_WORDS.find(([re]) => re.test(song.style));
  const tempo = song.bpm >= 30 && song.bpm <= 320 ? song.bpm : (style?.[2] ?? 120);
  const head = [`title: ${song.title}${song.composer && !/unknown/i.test(song.composer) ? ` (${song.composer})` : ''}`, `key: ${tonic} ${minor ? 'minor' : 'major'}`, `tempo: ${tempo}`, `style: ${style?.[1] ?? 'straight'}`];
  if (beats && beats !== 4) head.push(`time: ${beats}/4`);

  const rows: string[] = [];
  let row: string[] = [];
  let rowSection: string | undefined;
  const flush = () => {
    if (row.length) rows.push(`${rowSection ? `[${rowSection}] ` : ''}| ${row.join(' | ')} |`);
    row = [];
    rowSection = undefined;
  };
  let prevText = '';
  for (const b of bars) {
    if (b.section || row.length === 4) flush();
    if (b.section) rowSection = b.section;
    const text = tidy(b.cells);
    row.push(text === prevText && row.length ? '%' : text);
    prevText = text;
  }
  flush();
  return { text: [...head, ...rows].join('\n'), warnings };
}

/** For tests and for sharing: a tune written as an `irealb://` link. */
export function writeIReal(songs: { title: string; composer: string; style: string; key: string; bpm: number; music: string }[], name?: string): string {
  const body = songs.map((s) => `${s.title}=${s.composer}==${s.style}=${s.key}==${MUSIC_PREFIX}${scramble(s.music)}==${s.bpm}=0`).join('===') + (name ? `===${name}` : '');
  return `irealb://${encodeURIComponent(body)}`;
}
