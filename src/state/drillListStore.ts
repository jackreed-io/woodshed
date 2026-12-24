import { useSyncExternalStore } from 'react';
import { cleanLists, DrillLists } from '../theory/drillList';

/** Drill playlists on this device (localStorage `woodshed.drills.v1`). */
const KEY = 'woodshed.drills.v1';
let lists: DrillLists = (() => {
  try {
    return cleanLists(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return cleanLists(null);
  }
})();
const subs = new Set<() => void>();
export const drillLists = () => lists;
export function setDrillLists(next: DrillLists) {
  lists = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(lists));
  } catch {
    /* kept for this visit only */
  }
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
export const useDrillLists = () => useSyncExternalStore(subscribe, drillLists, drillLists);
