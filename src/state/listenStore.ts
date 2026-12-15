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
export type ListenSongInfo = Omit<ListenSong, 'audio' | 'stems'> & { parts: number };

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
      }),
  );
}

export const saveSong = (song: ListenSong) => run<IDBValidKey>('readwrite', (s) => s.put(song));
export const deleteSong = (id: string) => run<undefined>('readwrite', (s) => s.delete(id));
export const getSong = (id: string) => run<ListenSong | undefined>('readonly', (s) => s.get(id));
export async function listSongs(): Promise<ListenSongInfo[]> {
  const all = await run<ListenSong[]>('readonly', (s) => s.getAll());
  return all.map(({ audio: _audio, stems, ...info }) => ({ ...info, parts: stems?.length ?? 0 })).sort((a, b) => a.title.localeCompare(b.title));
}

/** "Waters_of_March.mp3" and "Waters_of_March.woodshed.json" belong together. */
export const baseName = (name: string) =>
  name
    .replace(/\.woodshed\.json$|\.json$|\.(mp3|m4a|wav|aac|ogg|flac)$/i, '')
    .replace(/^[0-9a-f]{8}-/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
