import model from 'virtual:chordnet';
import HearWorker from './hear.worker?worker&inline';
import type { ListenAnalysis } from '../theory/listen';
import { SR } from '../theory/hear/sound';

/** Why a recording couldn't be used: the file wouldn't open, it is too long, it has no steady beat, or something else. */
export class HearError extends Error {
  constructor(readonly why: 'file' | 'long' | 'beat' | 'other') {
    super(why);
  }
}
const LONGEST = 15 * 60;

async function loadModel(): Promise<ArrayBuffer> {
  if (model) return Uint8Array.from(atob(model), (c) => c.charCodeAt(0)).buffer;
  const r = await fetch(`${import.meta.env.BASE_URL}models/chords.bin`);
  if (!r.ok) throw new HearError('other');
  return r.arrayBuffer();
}

/** The file as one channel at the speed the chord finder works at. */
async function openSound(file: Blob): Promise<Float32Array> {
  let buf: AudioBuffer;
  try {
    buf = await new OfflineAudioContext(1, 1, SR).decodeAudioData(await file.arrayBuffer());
  } catch {
    throw new HearError('file');
  }
  if (buf.duration > LONGEST) throw new HearError('long');
  const out = new Float32Array(buf.length);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < d.length; i++) out[i] += d[i] / buf.numberOfChannels;
  }
  return out;
}

/**
 * Work out a recording's beats, bars, chords and key, on this device: nothing is sent anywhere.
 * In a worker where the page allows one, otherwise on the page in small pieces.
 */
export async function hearSong(file: Blob, title: string, onProgress: (done: number) => void): Promise<ListenAnalysis> {
  onProgress(0);
  const [sound, numbers] = await Promise.all([openSound(file), loadModel()]);
  const onPage = async () => {
    const [{ findChords, NoBeat }, { readNet }] = await Promise.all([import('../theory/hear/findChords'), import('../theory/hear/chordNet')]);
    try {
      return await findChords(sound, { title, net: readNet(numbers), onProgress, rest: () => new Promise((r) => setTimeout(r, 0)) });
    } catch (e) {
      throw new HearError(e instanceof NoBeat ? 'beat' : 'other');
    }
  };
  let worker: Worker;
  try {
    worker = new HearWorker();
  } catch {
    return onPage();
  }
  return new Promise<ListenAnalysis>((resolve, reject) => {
    const end = () => worker.terminate();
    let began = false;
    worker.onmessage = (e: MessageEvent<{ done?: number; analysis?: ListenAnalysis; failed?: 'beat' | 'other' }>) => {
      began = true;
      if (e.data.done !== undefined) return onProgress(e.data.done);
      end();
      if (e.data.analysis) resolve(e.data.analysis);
      else reject(new HearError(e.data.failed ?? 'other'));
    };
    // a page that won't run workers says so here, before any work is done
    worker.onerror = (e) => {
      e.preventDefault();
      end();
      if (began) reject(new HearError('other'));
      else onPage().then(resolve, reject);
    };
    worker.postMessage({ sound, model: numbers, title });
  });
}
