import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';

/**
 * The player's own song shelf: charts they have brought in ("My songs"),
 * the ones they have starred, and the ones played lately. Also the two ways
 * a set-up leaves the device: a share code for one song, and a backup of
 * everything. Pure: storage is in `src/state/libraryStore.ts`.
 */

export interface LibSong {
  /** Always starts `my-`. */
  id: string;
  title: string;
  /** Chart text, concert pitch, as for any song. */
  text: string;
  /** When it was added (ms). */
  added: number;
  from: 'ireal' | 'share' | 'typed';
}

export interface Library {
  songs: LibSong[];
  /** Song ids (built in, sight-reading or `my-…`), newest star first. */
  favs: string[];
  /** Song ids, the latest first. */
  recent: string[];
}

export const EMPTY_LIBRARY: Library = { songs: [], favs: [], recent: [] };
export const RECENT_MAX = 12;

/** The same chart, whatever the spacing or line ends. */
const sameText = (a: string, b: string) => a.replace(/\s+/g, ' ').trim() === b.replace(/\s+/g, ' ').trim();

/** A short id from the chart text, so the same chart gets the same id on any device. */
export function songIdOf(text: string): string {
  let h = 2166136261;
  const t = text.replace(/\s+/g, ' ').trim();
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return `my-${(h >>> 0).toString(36)}`;
}

/** Add charts to My songs. A chart that is already there is not added twice; its id comes back all the same. */
export function addSongs(lib: Library, items: { title: string; text: string; from: LibSong['from'] }[], now: number): { lib: Library; ids: string[]; added: number } {
  const songs = lib.songs.slice();
  const ids: string[] = [];
  let added = 0;
  const byId = new Map(songs.map((s) => [s.id, s]));
  for (const it of items) {
    if (!it.text.trim()) continue;
    let id = songIdOf(it.text);
    // two different charts with one id (very unlikely): give the newcomer another
    while (byId.has(id) && !sameText(byId.get(id)!.text, it.text)) id += 'x';
    if (!byId.has(id)) {
      const s: LibSong = { id, title: it.title.trim() || 'Untitled', text: it.text, added: now, from: it.from };
      songs.push(s);
      byId.set(id, s);
      added++;
    }
    ids.push(id);
  }
  return { lib: { ...lib, songs }, ids, added };
}

export function removeSong(lib: Library, id: string): Library {
  return { songs: lib.songs.filter((s) => s.id !== id), favs: lib.favs.filter((x) => x !== id), recent: lib.recent.filter((x) => x !== id) };
}

export function toggleFav(lib: Library, id: string): Library {
  return { ...lib, favs: lib.favs.includes(id) ? lib.favs.filter((x) => x !== id) : [id, ...lib.favs] };
}

/** Note that a song was put on the stand. */
export function touchRecent(lib: Library, id: string): Library {
  if (!id || lib.recent[0] === id) return lib;
  return { ...lib, recent: [id, ...lib.recent.filter((x) => x !== id)].slice(0, RECENT_MAX) };
}

/** Lower case, no accents, no punctuation: "Désafinado" is found by "desafinado". */
export const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** The entries whose title has every word typed (a word may be just its start), best first. */
export function searchSongs<T extends { title: string }>(entries: T[], query: string): T[] {
  const words = fold(query).split(' ').filter(Boolean);
  if (!words.length) return entries;
  const scored: { e: T; score: number; i: number }[] = [];
  entries.forEach((e, i) => {
    const t = fold(e.title);
    const tw = t.split(' ');
    let score = 0;
    for (const w of words) {
      if (tw.some((x) => x.startsWith(w))) score += 2;
      else if (t.includes(w)) score += 1;
      else return;
    }
    if (t.startsWith(words.join(' '))) score += 3;
    scored.push({ e, score, i });
  });
  return scored.sort((a, b) => b.score - a.score || a.i - b.i).map((x) => x.e);
}

export function cleanLibrary(raw: unknown): Library {
  const r = (raw ?? {}) as Partial<Library>;
  const strs = (x: unknown) => (Array.isArray(x) ? [...new Set(x.filter((y): y is string => typeof y === 'string'))] : []);
  const songs = Array.isArray(r.songs)
    ? r.songs
        .filter((s): s is LibSong => !!s && typeof s.id === 'string' && s.id.startsWith('my-') && typeof s.text === 'string' && typeof s.title === 'string')
        .map((s) => ({ id: s.id, title: s.title, text: s.text, added: typeof s.added === 'number' ? s.added : 0, from: s.from === 'ireal' || s.from === 'share' ? s.from : ('typed' as const) }))
    : [];
  return { songs, favs: strs(r.favs), recent: strs(r.recent).slice(0, RECENT_MAX) };
}

// ── a share code: one song and how it is set up ────────────────────────

export interface Shared {
  /** Chart text (concert pitch). */
  text: string;
  /** Semitones up from the written key. */
  keyShift: number;
  /** Beats a minute, or null for the chart's own. */
  tempo: number | null;
  /** First and last bar of the loop (counted from 0), or null for the whole song. */
  loop: [number, number] | null;
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function toB64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = bytes[i + 1];
    const c = bytes[i + 2];
    out += B64[a >> 2] + B64[((a & 3) << 4) | ((b ?? 0) >> 4)];
    if (i + 1 < bytes.length) out += B64[((b & 15) << 2) | ((c ?? 0) >> 6)];
    if (i + 2 < bytes.length) out += B64[c & 63];
  }
  return out;
}
function fromB64(s: string): Uint8Array | null {
  const vals: number[] = [];
  for (const ch of s) {
    const v = B64.indexOf(ch === '+' ? '-' : ch === '/' ? '_' : ch);
    if (v < 0) return null;
    vals.push(v);
  }
  const out: number[] = [];
  for (let i = 0; i < vals.length; i += 4) {
    const [a, b, c, d] = [vals[i], vals[i + 1], vals[i + 2], vals[i + 3]];
    if (b === undefined) return null;
    out.push((a << 2) | (b >> 4));
    if (c !== undefined) out.push(((b & 15) << 4) | (c >> 2));
    if (d !== undefined) out.push(((c & 3) << 6) | d);
  }
  return Uint8Array.from(out);
}

export const SHARE_MARK = 'WS1.';

/** A code another player can paste in (or open as a link ending `#s=<code>`) to get this song set up the same way. */
export function shareCode(s: Shared): string {
  const body: Record<string, unknown> = { t: s.text };
  if (s.keyShift) body.k = s.keyShift;
  if (s.tempo) body.b = s.tempo;
  if (s.loop) body.l = s.loop;
  return SHARE_MARK + toB64(deflateSync(strToU8(JSON.stringify(body)), { level: 9 }));
}

/** Reads a share code, alone or anywhere in a message or a link. Null when there is none, or it is damaged. */
export function readShare(input: string): Shared | null {
  const m = input.match(/WS1\.([A-Za-z0-9\-_+/]+)/);
  if (!m) return null;
  try {
    const bytes = fromB64(m[1]);
    if (!bytes) return null;
    const o = JSON.parse(strFromU8(inflateSync(bytes))) as { t?: unknown; k?: unknown; b?: unknown; l?: unknown };
    if (typeof o.t !== 'string' || !o.t.trim() || o.t.length > 60000) return null;
    const int = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? Math.round(x) : null);
    const k = int(o.k) ?? 0;
    const b = int(o.b);
    const l = Array.isArray(o.l) && o.l.length === 2 ? [int(o.l[0]), int(o.l[1])] : null;
    return {
      text: o.t,
      keyShift: k >= -11 && k <= 11 ? k : 0,
      tempo: b !== null && b >= 30 && b <= 320 ? b : null,
      loop: l && l[0] !== null && l[1] !== null && l[0] >= 0 && l[1] >= 0 ? [l[0], l[1]] : null,
    };
  } catch {
    return null;
  }
}

// ── a backup of everything kept on the device ──────────────────────────

export const BACKUP_PREFIX = 'woodshed.';

/** Everything this app keeps in the browser's storage, as one file's text. Recordings are not in it (they are far too big). */
export function makeBackup(entries: Record<string, string>, now: number): string {
  const data: Record<string, string> = {};
  for (const [k, v] of Object.entries(entries)) if (k.startsWith(BACKUP_PREFIX)) data[k] = v;
  return JSON.stringify({ app: 'woodshed', backup: 1, made: new Date(now).toISOString(), data }, null, 1);
}

/** The entries in a backup file, or a plain-words reason it can't be used. */
export function readBackup(text: string): { data: Record<string, string>; made?: string } | { error: string } {
  let o: { app?: unknown; backup?: unknown; made?: unknown; data?: unknown };
  try {
    o = JSON.parse(text);
  } catch {
    return { error: "That file isn't a Woodshed backup (it can't be read)." };
  }
  if (!o || o.app !== 'woodshed' || typeof o.data !== 'object' || !o.data) return { error: "That file isn't a Woodshed backup." };
  if (typeof o.backup === 'number' && o.backup > 1) return { error: 'That backup was made by a newer Woodshed. Update this one first.' };
  const data: Record<string, string> = {};
  for (const [k, v] of Object.entries(o.data as Record<string, unknown>)) if (k.startsWith(BACKUP_PREFIX) && typeof v === 'string') data[k] = v;
  if (!Object.keys(data).length) return { error: 'That backup is empty.' };
  return { data, made: typeof o.made === 'string' ? o.made : undefined };
}
