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
  stems?: { part: string; audio: string }[];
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
    const had = await getSong(b.id);
    // a newer copy may bring parts the stored song doesn't have yet
    if (had && (had.stems?.length ?? 0) >= (b.stems?.length ?? 0)) continue;
    const analysis = readAnalysis(b.analysis);
    if (!analysis) continue;
    const blob = (b64: string) => new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'audio/mpeg' });
    await saveSong({ id: b.id, title: analysis.title, added: Date.now(), fileName: b.file, audio: blob(b.audio), stems: b.stems?.map((s) => ({ part: s.part, audio: blob(s.audio) })), analysis });
    added++;
  }
  return added;
}
