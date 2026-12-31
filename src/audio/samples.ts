import * as Tone from 'tone';
import inlined from 'virtual:samples';

/**
 * The recorded instruments. They start loading as soon as the app opens and
 * are decoded once, then shared by everything that makes a sound. In the
 * one-file build they are inside the file, so it plays real instruments from
 * anywhere, even opened straight from a folder.
 */
export type SampleSet = 'piano' | 'bass' | 'drums' | 'clarinet' | 'guitar' | 'flute' | 'alto-sax' | 'tenor-sax' | 'trumpet' | 'fiddle' | 'ukulele' | 'violin-open';

const NOTES: Record<SampleSet, string[]> = {
  piano: ['A1', 'C2', 'Ds2', 'Fs2', 'A2', 'C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6'],
  bass: ['E1', 'G1', 'Bb1', 'Db2', 'E2', 'G2', 'Bb2', 'Db3', 'E3', 'G3', 'Bb3'],
  /** General MIDI drum notes: kick, side stick, snare, closed hat, pedal hat, open hat, crash, ride, ride bell. */
  drums: ['C2', 'Db2', 'D2', 'Gb2', 'Ab2', 'Bb2', 'Db3', 'Eb3', 'F3'],
  clarinet: ['D3', 'F3', 'Ab3', 'B3', 'D4', 'F4', 'Ab4', 'B4', 'D5', 'F5', 'Ab5', 'C6'],
  flute: ['C4', 'Eb4', 'Gb4', 'A4', 'C5', 'Eb5', 'Gb5', 'A5', 'C6', 'Eb6'],
  'alto-sax': ['Db3', 'E3', 'G3', 'Bb3', 'Db4', 'E4', 'G4', 'Bb4', 'Db5', 'E5'],
  'tenor-sax': ['Ab2', 'B2', 'D3', 'F3', 'Ab3', 'B3', 'D4', 'F4', 'Ab4', 'C5'],
  trumpet: ['E3', 'G3', 'Bb3', 'Db4', 'E4', 'G4', 'Bb4', 'Db5', 'E5', 'G5'],
  fiddle: ['G3', 'Bb3', 'Db4', 'E4', 'G4', 'Bb4', 'Db5', 'E5', 'G5', 'Bb5'],
  /** Only for tuning: open strings, held steady and exactly at A = 440 (scripts/make_tuning_samples.py). */
  ukulele: ['C4', 'E4', 'G4', 'A4'],
  'violin-open': ['G3', 'D4', 'A4', 'E5'],
  guitar: ['E2', 'Ab2', 'C3', 'E3', 'Ab3', 'C4', 'E4', 'Ab4', 'C5', 'E5'],
};
const BASE = `${import.meta.env.BASE_URL}samples/`;

async function bytes(path: string): Promise<ArrayBuffer> {
  const data = inlined[path];
  if (data) {
    const raw = atob(data);
    const out = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
    return out.buffer;
  }
  const r = await fetch(BASE + path);
  if (!r.ok) throw new Error(`${path}: ${r.status}`);
  return r.arrayBuffer();
}

const sets = new Map<SampleSet, Promise<Record<string, AudioBuffer>>>();

/** An instrument's notes, ready to play. A failed load is tried again (once now, and on the next call). */
export function loadSet(set: SampleSet): Promise<Record<string, AudioBuffer>> {
  let p = sets.get(set);
  if (!p) {
    const one = async (n: string) => {
      const get = async () => Tone.getContext().decodeAudioData(await bytes(`${set}/${n}.mp3`));
      return [n.replace('s', '#'), await get().catch(get)] as const;
    };
    p = Promise.all(NOTES[set].map(one)).then((all) => Object.fromEntries(all));
    sets.set(set, p);
    p.catch(() => sets.delete(set));
  }
  return p;
}

/** Start loading everything the band needs. Safe to call before the first tap. */
export function preload(sets: SampleSet[] = ['piano', 'bass', 'drums']) {
  sets.forEach((s) => void loadSet(s).catch(() => undefined));
}
