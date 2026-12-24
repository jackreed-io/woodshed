import { useEffect, useRef, useState } from 'react';
import { Pic } from './Pics';
import { keyLabel } from '../theory/keys';
import { keyOf, readAnalysis } from '../theory/listen';
import { baseName, ListenSongInfo, listSongs, saveSong } from '../state/listenStore';
import { importSongs, isSongPack, keepLibrary, loadBundledRecordings } from '../state/listenBundle';

interface Props {
  onOpen: (id: string) => void;
  /** To the songs that can be played along with today. */
  onSongs: () => void;
}

/**
 * Listen: your own recordings, with their chords, keys and notes worked out. Add a recording
 * together with its analysis file (made by Claude for now; in the app itself later).
 */
export function ListenTab({ onOpen, onSongs }: Props) {
  const [songs, setSongs] = useState<ListenSongInfo[] | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const refresh = () =>
    listSongs()
      .then(setSongs)
      .catch(() => setSongs([]));
  useEffect(() => {
    // a personal build may carry its own recordings: copy them in on first open
    void loadBundledRecordings()
      .catch(() => 0)
      .then((n) => {
        if (n) setNote(`Added ${n} recording${n > 1 ? 's' : ''} that came with this copy of Woodshed.`);
        return refresh();
      });
  }, []);

  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = [...files];
    keepLibrary();
    // song packs (.woodshed): songs with their analysis and parts in one file
    let fromPacks = 0;
    for (const f of list.filter((f) => /\.woodshed$/i.test(f.name))) {
      setNote(`Adding the songs in ${f.name}…`);
      try {
        const raw = JSON.parse(await f.text());
        if (isSongPack(raw)) fromPacks += await importSongs(raw);
      } catch {
        /* not a pack */
      }
    }
    if (fromPacks || list.every((f) => /\.woodshed$/i.test(f.name))) {
      await refresh();
      setNote(fromPacks ? `Added ${fromPacks} song${fromPacks > 1 ? 's' : ''} from the song pack.` : 'Those songs are already here (or the file wasn’t a Woodshed song pack).');
      if (list.every((f) => /\.woodshed$/i.test(f.name))) return;
    }
    const audios = list.filter((f) => /^audio\//.test(f.type) || /\.(mp3|m4a|wav|aac|ogg|flac)$/i.test(f.name));
    const jsons = list.filter((f) => /\.json$/i.test(f.name));
    const analyses = await Promise.all(
      jsons.map(async (f) => {
        try {
          return { f, a: readAnalysis(JSON.parse(await f.text())) };
        } catch {
          return { f, a: null };
        }
      }),
    );
    let added = 0;
    const missing: string[] = [];
    for (const au of audios) {
      const key = baseName(au.name);
      const match = analyses.find((x) => x.a && (baseName(x.f.name) === key || baseName(x.a.title) === key));
      if (!match?.a) {
        missing.push(au.name);
        continue;
      }
      await saveSong({ id: key, title: match.a.title, added: Date.now(), fileName: au.name, audio: au, analysis: match.a });
      added++;
    }
    await refresh();
    const bad = analyses.filter((x) => !x.a).length;
    setNote(
      [
        added ? `Added ${added} recording${added > 1 ? 's' : ''}.` : '',
        missing.length ? `No analysis file for ${missing.join(', ')}: choose it together with its .woodshed.json.` : '',
        bad ? `${bad} file${bad > 1 ? 's' : ''} weren't Woodshed analysis files.` : '',
        !audios.length && jsons.length ? 'Choose the recordings too (the audio files), together with their analysis files.' : '',
      ]
        .filter(Boolean)
        .join(' ') || null,
    );
  };

  return (
    <section className="listen-tab">
      <div className="lt-head">
        <div>
          <h2>Recordings</h2>
        </div>
        {!!songs?.length && (
          <button className="lt-add" onClick={() => input.current?.click()}>
            + Add recordings
          </button>
        )}
        <input ref={input} type="file" multiple accept="audio/*,.mp3,.m4a,.wav,.json,.woodshed" hidden onChange={(e) => void add(e.target.files).then(() => (e.target.value = ''))} />
      </div>
      {note && <p className="lt-note">{note}</p>}
      {songs === null ? null : songs.length === 0 ? (
        <div className="lt-empty lt-soon">
          <span className="lt-stamp">In the works</span>
          <h3>Play along with any song</h3>
          <p>We&rsquo;re working on this one, and it&rsquo;s going to take some time to get right. Here&rsquo;s where it&rsquo;s headed:</p>
          <ol className="jam-steps lt-steps">
            <li>
              <Pic name="recordings" />
              <b>Pick a song</b>
              <span>From YouTube, or a recording of your own.</span>
            </li>
            <li>
              <Pic name="chart" />
              <b>See its chords</b>
              <span>Named as they go by, in your key.</span>
            </li>
            <li>
              <Pic name="l-staff" />
              <b>Play along</b>
              <span>The tune or the bass line, on your instrument.</span>
            </li>
          </ol>
          <button className="btn btn-primary" onClick={onSongs}>
            ▶ Play along with a song now
          </button>
          <details className="lt-file">
            <summary>I already have a Woodshed song file</summary>
            <button className="btn" onClick={() => input.current?.click()}>
              Open it
            </button>
            <p className="lt-small">It stays on this device. Nothing is uploaded.</p>
          </details>
        </div>
      ) : (
        <div className="lt-list">
          {songs.map((s) => (
            <button key={s.id} className="lt-song" onClick={() => onOpen(s.id)}>
              <Pic name="recordings" />
              <b>{s.title}</b>
              <span>
                {s.analysis.keys.map((k) => keyLabel(keyOf(k))).filter((v, i, arr) => arr.indexOf(v) === i).slice(0, 3).join(' · ')} · {Math.round(s.analysis.tempo)} bpm · {Math.floor(s.analysis.duration / 60)}:
                {String(Math.round(s.analysis.duration % 60)).padStart(2, '0')}
                {s.parts ? ` · ${s.parts} parts` : ''}
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
