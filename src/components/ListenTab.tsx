import { useEffect, useRef, useState } from 'react';
import { Pic } from './Pics';
import { keyLabel } from '../theory/keys';
import { keyOf, readAnalysis } from '../theory/listen';
import { baseName, ListenSongInfo, listSongs, saveSong } from '../state/listenStore';
import { hearSong, HearError } from '../audio/hear';
import { importSongs, isSongPack, keepLibrary, loadBundledRecordings } from '../state/listenBundle';

interface Props {
  onOpen: (id: string) => void;
  /** To the songs that can be played along with today. */
  onSongs: () => void;
}

/**
 * Listen: your own recordings, with their chords, keys and notes worked out. Add a recording
 * and Woodshed finds them on this device; an analysis file made elsewhere is used if there is one.
 */
export function ListenTab({ onOpen, onSongs }: Props) {
  const [songs, setSongs] = useState<ListenSongInfo[] | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState<{ title: string; done: number; left: number } | null>(null);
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

  const WHY: Record<HearError['why'], string> = {
    file: 'couldn’t be opened. MP3, M4A and WAV files work.',
    long: 'is longer than 15 minutes. Try a shorter one.',
    beat: 'has no steady beat to follow, so its chords can’t be laid out in bars.',
    other: 'didn’t work this time. Try it again.',
  };
  /** "03 - My_Song.mp3" → "My Song". */
  const niceTitle = (name: string) =>
    name
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/_/g, ' ')
      .replace(/^\d{1,2}\s*[-.]\s+/, '')
      .replace(/\s+/g, ' ')
      .trim() || 'My recording';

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
    let last = '';
    const trouble: string[] = [];
    for (const [i, au] of audios.entries()) {
      const key = baseName(au.name) || `song${Date.now()}`;
      const match = analyses.find((x) => x.a && (baseName(x.f.name) === key || baseName(x.a.title) === key));
      const title = match?.a?.title ?? niceTitle(au.name);
      try {
        const analysis = match?.a ?? (await hearSong(au, title, (done) => setBusy({ title, done, left: audios.length - i - 1 })));
        await saveSong({ id: key, title, added: Date.now(), fileName: au.name, audio: au, analysis });
        last = key;
        added++;
      } catch (e) {
        trouble.push(e instanceof HearError ? `“${title}” ${WHY[e.why]}` : `“${title}” ${WHY.other}`);
      }
    }
    setBusy(null);
    await refresh();
    const bad = analyses.filter((x) => !x.a).length;
    if (added === 1 && !trouble.length) return onOpen(last);
    setNote(
      [
        added ? `Added ${added} recording${added > 1 ? 's' : ''}.` : '',
        ...trouble,
        bad ? `${bad} file${bad > 1 ? 's' : ''} weren’t Woodshed analysis files.` : '',
        !audios.length && !bad && jsons.length ? 'Choose the recordings too (the audio files), together with their analysis files.' : '',
        !audios.length && !jsons.length ? 'That isn’t a sound file. MP3, M4A and WAV files work.' : '',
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
        {!!songs?.length && !busy && (
          <button className="lt-add" onClick={() => input.current?.click()}>
            + Add recordings
          </button>
        )}
        <input ref={input} type="file" multiple accept="audio/*,.mp3,.m4a,.wav,.json,.woodshed" hidden onChange={(e) => void add(e.target.files).then(() => (e.target.value = ''))} />
      </div>
      {note && <p className="lt-note">{note}</p>}
      {songs?.some((s) => s.forNow) && <p className="lt-note">This browser is full or private, so new recordings are here only until you close the page.</p>}
      {busy && (
        <div className="lt-busy" role="status">
          <Pic name="recordings" />
          <b>{busy.title}</b>
          <span>{busy.done < 0.02 ? 'Opening it…' : busy.done < 0.11 ? 'Finding the beat…' : 'Listening for the chords…'}{busy.left ? ` ${busy.left} more after this.` : ''}</span>
          <div className="lt-bar" role="progressbar" aria-label="How far along" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(busy.done * 100)}>
            <i style={{ width: `${Math.max(3, busy.done * 100)}%` }} />
          </div>
          <small>Usually well under a minute. Keep this page open.</small>
        </div>
      )}
      {songs === null || (busy && !songs.length) ? null : songs.length === 0 ? (
        <div className="lt-empty lt-soon">
          <h3>See the chords in any recording</h3>
          <ol className="jam-steps lt-steps">
            <li>
              <Pic name="ir-file" />
              <b>Choose a recording</b>
              <span>A song file, or a voice memo of your band.</span>
            </li>
            <li>
              <Pic name="chart" />
              <b>See its chords</b>
              <span>Named as they go by, bar by bar.</span>
            </li>
            <li>
              <Pic name="l-staff" />
              <b>Play along</b>
              <span>Slow it down, or have the band play it in your key.</span>
            </li>
          </ol>
          <button className="btn btn-primary" onClick={() => input.current?.click()}>
            Choose a recording
          </button>
          <p className="lt-small">It stays on this device. Nothing is uploaded. Songs from YouTube are still in the works.</p>
          <button className="lib-link lt-songs" onClick={onSongs}>
            Or play along with one of our songs
          </button>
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
