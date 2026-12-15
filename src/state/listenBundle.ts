import { readAnalysis } from '../theory/listen';
import { getSong, saveSong } from './listenStore';

/**
 * A personal build can carry recordings inside the page (a <script type="application/json"
 * id="woodshed-bundle"> holding [{ id, file, analysis, audio: base64 mp3 }]). On first open they are
 * copied into this device's Listen library. Public builds have no bundle, and none is committed.
 */
interface Bundled {
  id: string;
  file: string;
  analysis: unknown;
  audio: string;
}

export async function loadBundledRecordings(): Promise<number> {
  const el = document.getElementById('woodshed-bundle');
  if (!el?.textContent) return 0;
  let list: Bundled[];
  try {
    list = JSON.parse(el.textContent);
  } catch {
    return 0;
  }
  let added = 0;
  for (const b of list) {
    if (await getSong(b.id)) continue;
    const analysis = readAnalysis(b.analysis);
    if (!analysis) continue;
    const bytes = Uint8Array.from(atob(b.audio), (c) => c.charCodeAt(0));
    await saveSong({ id: b.id, title: analysis.title, added: Date.now(), fileName: b.file, audio: new Blob([bytes], { type: 'audio/mpeg' }), analysis });
    added++;
  }
  return added;
}
