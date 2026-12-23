import { readAnalysis } from '../theory/listen';
import { getSong, saveSong } from './listenStore';

/**
 * Recordings can arrive together with their analysis and parts, as one block of songs:
 * - inside a personal build of the page (<script type="application/json" id="woodshed-bundle">), or
 * - as a song pack file (Something.woodshed) chosen in Listen → Add recordings.
 * Either way: [{ id, file, analysis, audio: base64 mp3, stems?: [{ part, audio }] }]. The songs are
 * copied into this device's Listen library. Public builds carry none, and none is committed.
 */
interface Bundled {
  id: string;
  file: string;
  analysis: unknown;
  audio: string;
  stems?: { part: string; audio: string }[];
}

const REMOVED = 'woodshed.listen.removed.v1';
/** Songs the player removed: a copy that carries its own recordings must not put them back. */
function removedSongs(): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem(REMOVED) ?? '[]');
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}
export function rememberRemoved(id: string) {
  try {
    localStorage.setItem(REMOVED, JSON.stringify([...new Set([...removedSongs(), id])]));
  } catch {
    /* storage is off: it will come back next time */
  }
}

const blob = (b64: string) => new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'audio/mpeg' });

/** Copy songs into the library (skipping ones already there, unless this copy brings more parts). */
export async function importSongs(raw: unknown, skip: string[] = []): Promise<number> {
  const list = (Array.isArray(raw) ? raw : (raw as { songs?: unknown })?.songs) as Bundled[] | undefined;
  if (!Array.isArray(list)) return 0;
  let added = 0;
  for (const b of list) {
    if (!b?.id || !b.audio || skip.includes(b.id)) continue;
    const had = await getSong(b.id);
    if (had && (had.stems?.length ?? 0) >= (b.stems?.length ?? 0)) continue;
    const analysis = readAnalysis(b.analysis);
    if (!analysis) continue;
    await saveSong({ id: b.id, title: analysis.title, added: Date.now(), fileName: b.file, audio: blob(b.audio), stems: b.stems?.map((s) => ({ part: s.part, audio: blob(s.audio) })), analysis });
    added++;
  }
  return added;
}

/** Is this parsed file a song pack? */
export function isSongPack(raw: unknown): boolean {
  const list = Array.isArray(raw) ? raw : (raw as { songs?: unknown })?.songs;
  return Array.isArray(list) && list.length > 0 && typeof (list[0] as Bundled)?.audio === 'string';
}

export async function loadBundledRecordings(): Promise<number> {
  const el = document.getElementById('woodshed-bundle');
  if (!el?.textContent) return 0;
  try {
    return await importSongs(JSON.parse(el.textContent), removedSongs());
  } catch {
    return 0;
  }
}

/** Ask the browser to keep the library (Safari otherwise may clear a site's storage after weeks unused). */
export function keepLibrary() {
  void navigator.storage?.persist?.().catch(() => false);
}
