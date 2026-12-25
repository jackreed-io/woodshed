import { ListenAnalysis } from '../theory/listen';

/**
 * Recordings the player has added, kept on this device only (IndexedDB): the audio file and its
 * analysis. Nothing is uploaded anywhere.
 */
export interface ListenSong {
  id: string;
  title: string;
  added: number;
  fileName: string;
  audio: Blob;
  /** Separated parts (vocals, guitar, bass…), played together in place of the full mix when present. */
  stems?: { part: string; audio: Blob }[];
  analysis: ListenAnalysis;
}
export type ListenSongInfo = Omit<ListenSong, 'audio' | 'stems'> & { parts: number; /** Not stored: gone when the page closes. */ forNow?: boolean };

const DB = 'woodshed-listen';
const STORE = 'songs';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(STORE, mode);
        const req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(req.result as T);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      }),
  );
}

/** Sound as it is stored: plain bytes, because Safari's private windows won't store a Blob. Older saves hold Blobs. */
type Kept = Blob | { bytes: ArrayBuffer; type: string };
type KeptSong = Omit<ListenSong, 'audio' | 'stems'> & { audio: Kept; stems?: { part: string; audio: Kept }[] };
const pack = async (b: Blob): Promise<Kept> => ({ bytes: await b.arrayBuffer(), type: b.type });
const unpack = (k: Kept): Blob => (k instanceof Blob ? k : new Blob([k.bytes], { type: k.type }));

/** Recordings this browser would not store: here until the page is closed. */
const forNow = new Map<string, ListenSong>();

/** Keep a recording. False when the browser has no room or won't store it: it is then only here until the page closes. */
export async function saveSong(song: ListenSong): Promise<boolean> {
  try {
    const kept: KeptSong = { ...song, audio: await pack(song.audio), stems: song.stems && (await Promise.all(song.stems.map(async (x) => ({ part: x.part, audio: await pack(x.audio) })))) };
    await run<IDBValidKey>('readwrite', (s) => s.put(kept));
    forNow.delete(song.id);
    return true;
  } catch {
    forNow.set(song.id, song);
    return false;
  }
}
export async function deleteSong(id: string): Promise<void> {
  forNow.delete(id);
  await run<undefined>('readwrite', (s) => s.delete(id)).catch(() => undefined);
}
export async function getSong(id: string): Promise<ListenSong | undefined> {
  const here = forNow.get(id);
  if (here) return here;
  const k = await run<KeptSong | undefined>('readonly', (s) => s.get(id));
  return k && { ...k, audio: unpack(k.audio), stems: k.stems?.map((x) => ({ part: x.part, audio: unpack(x.audio) })) };
}
export async function listSongs(): Promise<ListenSongInfo[]> {
  const kept = (await run<KeptSong[]>('readonly', (s) => s.getAll()).catch(() => [])).filter((k) => !forNow.has(k.id));
  const info = ({ audio: _audio, stems, ...rest }: KeptSong | ListenSong, soon = false): ListenSongInfo => ({ ...rest, parts: stems?.length ?? 0, forNow: soon });
  return [...kept.map((k) => info(k)), ...[...forNow.values()].map((k) => info(k, true))].sort((a, b) => a.title.localeCompare(b.title));
}

/** "Waters_of_March.mp3" and "Waters_of_March.woodshed.json" belong together. */
export const baseName = (name: string) =>
  name
    .replace(/\.woodshed\.json$|\.json$|\.(mp3|m4a|wav|aac|ogg|flac)$/i, '')
    .replace(/^[0-9a-f]{8}-/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
