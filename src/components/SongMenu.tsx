import { useMemo } from 'react';
import { Settings } from '../state/settings';
import { keyChoices, transposeChart } from '../theory/arrange';
import { Chart } from '../theory/chart';
import { keyCentres } from '../theory/keycentres';
import { reharmLevel, REHARM_LEVELS } from '../theory/subs';
import { LoopChart } from './LoopChart';
import { Pick } from './Pick';

interface Props {
  /** The song as written (before any key change, loop or reharmonisation). */
  written: Chart;
  settings: Settings;
  tempo: number;
  update: (patch: Partial<Settings>) => void;
  /** Show a song chooser at the top (for the full-screen views, which have no other one). */
  songs?: { id: string; title: string; group?: string }[];
  songId?: string;
  onSong?: (id: string) => void;
  /** Bar playing now (in the whole song), to mark it on the loop chart. */
  nowBar?: number;
  /** Show the loop chart's chords this many semitones up (as a transposing instrument reads them). */
  readShift?: number;
  /** Dark look, for the night views. */
  dark?: boolean;
}

/** The named sections of a chart ([A], [B] …) as bar ranges, for one-tap loops. */
export function sectionsOf(chart: Chart): { label: string; from: number; to: number }[] {
  const out: { label: string; from: number; to: number }[] = [];
  chart.bars.forEach((b, i) => {
    if (b.section) out.push({ label: b.section, from: i, to: chart.bars.length - 1 });
    if (b.section && out.length > 1) out[out.length - 2].to = i - 1;
  });
  return out;
}

/**
 * Everything about how the song is played: which song, key, tempo, which bars
 * to loop, how many times round, what changes each time round, and how much to
 * reharmonise. Used under the song on the Play tab and, with a song chooser,
 * inside the full-screen night views, so it can all be done from there.
 */
export function SongMenu({ written, settings, tempo, update, songs, songId, onSong, nowBar, readShift = 0, dark }: Props) {
  const bars = written.bars.length;
  const songKeys = useMemo(() => (settings.keyColours ? keyCentres(written) : null), [written, settings.keyColours]);
  const loop = settings.loop;
  const looping = loop !== null && !(Math.min(loop[0], loop[1]) <= 0 && Math.max(loop[0], loop[1]) >= bars - 1);
  const sections = sectionsOf(written);
  const level = reharmLevel(settings.subs, settings.reharmEvery);
  const isLoop = (from: number, to: number) => looping && loop !== null && Math.min(loop[0], loop[1]) === from && Math.max(loop[0], loop[1]) === to;
  return (
    <div className="song-menu">
      {songs && onSong && (
        <label className="song-menu-pick">
          <span>Song</span>
          <Pick value={songId ?? ''} onChange={(e) => onSong(e.target.value)} aria-label="Choose a song">
            {!songId && <option value="">{written.title}</option>}
            {songs
              .filter((s) => !s.group)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            {[...new Set(songs.map((s) => s.group).filter(Boolean))].map((g) => (
              <optgroup key={g} label={g}>
                {songs
                  .filter((s) => s.group === g)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.title}
                    </option>
                  ))}
              </optgroup>
            ))}
          </Pick>
        </label>
      )}
      <div className="arrange-row">
        <label title="Play the whole song in another key. The band, the chart and every view follow.">
          <span>Key</span>
          <Pick value={settings.keyShift} onChange={(e) => update({ keyShift: Number(e.target.value) })} aria-label="Key to play in">
            {keyChoices(written.key).map((k) => (
              <option key={k.shift} value={k.shift}>
                {k.label}
                {k.original ? ' (as written)' : ''}
              </option>
            ))}
          </Pick>
        </label>
        <label className="arrange-tempo" title="How fast the band plays">
          <span>Tempo</span>
          <input type="range" min={40} max={300} step={2} value={tempo} onChange={(e) => update({ tempo: Number(e.target.value) })} aria-label="Tempo" />
          <b>{tempo}</b>
          {settings.tempo !== null && settings.tempo !== written.tempo && (
            <button className="btn btn-small" onClick={() => update({ tempo: null })} title="Back to the song's own tempo">
              ↺ {written.tempo}
            </button>
          )}
        </label>
        <div className="arrange-loop" title="Play only some of the bars, round and round, to shed those changes">
          <span>Loop</span>
          <button className={`btn btn-small${!looping ? ' on' : ''}`} onClick={() => update({ loop: null })}>
            Whole tune
          </button>
          {sections.map((s) => (
            <button key={`${s.label}${s.from}`} className={`btn btn-small${isLoop(s.from, s.to) ? ' on' : ''}`} onClick={() => update({ loop: [s.from, s.to] })} title={`Bars ${s.from + 1}–${s.to + 1}`}>
              {s.label}
            </button>
          ))}
        </div>
        <LoopChart chart={transposeChart(written, settings.keyShift + readShift)} loop={loop} onLoop={(l) => update({ loop: l })} nowBar={nowBar} dark={dark} keys={songKeys} />
        <details className="arrange-more" open={settings.choruses > 0 || settings.practice.tempoStep !== 0 || settings.practice.keyStep !== 0 ? true : undefined}>
          <summary>Repeat and build up{settings.choruses > 0 || settings.practice.tempoStep || settings.practice.keyStep ? ' · on' : ''}</summary>
          <div className="arrange-more-body">
        <label title="Stop by itself after this many times through">
          <span>Times round</span>
          <Pick value={settings.choruses} onChange={(e) => update({ choruses: Number(e.target.value) })} aria-label="How many times round">
            <option value={0}>Keep going</option>
            {[1, 2, 3, 4, 6, 8, 12].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </Pick>
        </label>
        <label title="Practice: speed up a little, or change key, every time round">
          <span>Each time round</span>
          <Pick value={settings.practice.tempoStep} onChange={(e) => update({ practice: { ...settings.practice, tempoStep: Number(e.target.value) } })} aria-label="Tempo change each time round">
            <option value={0}>same tempo</option>
            {[2, 4, 6, 10].map((n) => (
              <option key={n} value={n}>
                {n} bpm faster
              </option>
            ))}
          </Pick>
          <Pick value={settings.practice.keyStep} onChange={(e) => update({ practice: { ...settings.practice, keyStep: Number(e.target.value) } })} aria-label="Key change each time round">
            <option value={0}>same key</option>
            <option value={1}>up a half step</option>
            <option value={-1}>down a half step</option>
            <option value={2}>up a whole step</option>
            <option value={5}>up a 4th</option>
            <option value={7}>up a 5th</option>
          </Pick>
        </label>
          </div>
        </details>
      </div>
      <div className="reharm-row">
        <span className="reharm-label" title="Swap in richer chords. Each step adds more moves.">
          Reharmonise
        </span>
        <div className="seg" role="group" aria-label="How much to reharmonise">
          {REHARM_LEVELS.map((l) => (
            <button key={l.level} className={level === l.level ? 'on' : ''} onClick={() => update({ subs: l.subs, reharmEvery: l.every })} title={l.hint}>
              {l.label}
            </button>
          ))}
        </div>
        <span className="reharm-hint">{level === null ? 'Your own mix (set under Chords & harmony).' : REHARM_LEVELS[level].hint}</span>
      </div>
    </div>
  );
}
