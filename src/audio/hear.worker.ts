import { readNet } from '../theory/hear/chordNet';
import { findChords, NoBeat } from '../theory/hear/findChords';

/** Finds the chords in a recording away from the page, so the page stays smooth. */
self.onmessage = async (e: MessageEvent<{ sound: Float32Array; model: ArrayBuffer; title: string }>) => {
  try {
    const analysis = await findChords(e.data.sound, { title: e.data.title, net: readNet(e.data.model), onProgress: (done) => self.postMessage({ done }) });
    self.postMessage({ analysis });
  } catch (err) {
    self.postMessage({ failed: err instanceof NoBeat ? 'beat' : 'other' });
  }
};
