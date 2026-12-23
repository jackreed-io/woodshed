import { useSyncExternalStore } from 'react';
import { addSongs, BACKUP_PREFIX, cleanLibrary, LibSong, Library, makeBackup, removeSong, toggleFav, touchRecent } from '../theory/library';
import { replacePracticeLog } from './practiceStore';

/**
 * My songs, stars and recents on this device (localStorage
 * `woodshed.library.v1`), and the backup of everything the app keeps.
 */
const KEY = 'woodshed.library.v1';

function load(): Library {
  try {
    return cleanLibrary(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return cleanLibrary(null);
  }
}
let lib: Library = load();
const subs = new Set<() => void>();
/** False when the last change couldn't be written (storage full or switched off): it lasts for this visit only. */
let kept = true;

function set(next: Library) {
  if (next === lib) return;
  lib = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(lib));
    kept = true;
  } catch {
    kept = false;
  }
  subs.forEach((f) => f());
}

export const library = () => lib;
export const libraryKept = () => kept;
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
export const useLibrary = () => useSyncExternalStore(subscribe, library, library);

export function importSongs(items: { title: string; text: string; from: LibSong['from'] }[]): { ids: string[]; added: number } {
  const r = addSongs(lib, items, Date.now());
  set(r.lib);
  return { ids: r.ids, added: r.added };
}
export const starSong = (id: string) => set(toggleFav(lib, id));
export const forgetSong = (id: string) => set(removeSong(lib, id));
export const playedSong = (id: string) => set(touchRecent(lib, id));

/** Everything the app keeps in this browser, as the text of a backup file. */
export function backupText(): string {
  const entries: Record<string, string> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(BACKUP_PREFIX)) entries[k] = localStorage.getItem(k) ?? '';
    }
  } catch {
    /* nothing can be read: an empty backup */
  }
  return makeBackup(entries, Date.now());
}

/** Put a backup's entries in place of what is here. The page must be loaded again afterwards. */
export function restoreBackup(data: Record<string, string>): boolean {
  try {
    const old: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(BACKUP_PREFIX)) old.push(k);
    }
    old.forEach((k) => localStorage.removeItem(k));
    for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v);
    // the practice clock writes its record again as the page closes: give it the restored one
    let practice: unknown = null;
    try {
      practice = JSON.parse(data['woodshed.practice.v1'] ?? 'null');
    } catch {
      /* start a fresh record */
    }
    replacePracticeLog(practice);
    lib = load();
    return true;
  } catch {
    return false;
  }
}

if (typeof window !== 'undefined') (window as unknown as { __woodshedLibrary?: unknown }).__woodshedLibrary = { get: library, importSongs };
