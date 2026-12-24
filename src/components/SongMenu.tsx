import { useMemo } from 'react';
import { Settings } from '../state/settings';
import { keyChoices, transposeChart } from '../theory/arrange';
import { Chart } from '../theory/chart';
import { keyCentres } from '../theory/keycentres';
import { reharmLevel, REHARM_LEVELS } from '../theory/subs';
import { LoopChart } from './LoopChart';
import { Pick } from './Pick';
import { More, PicName, Tiles } from './Pics';

interface Props {
  /** The song as written (before any key change, loop or reharmonisation). */
  written: Chart;
  settings: Settings;
  tempo: number;
  update: (patch: Partial<Settings>) => void;
  /** Show the song at the top with a way to the song list (for the full-screen views, which have no other one). */
  onSongs?: () => void;
  /** Send this set-up to someone. */
  onShare?: () => void;
  /** Open the chord editor. */
  onEdit?: () => void;
  /** Bar playing now (in the whole song), to mark it on the loop chart. */
  nowBar?: number;
  /** Show the loop chart's chords this many semitones up (as a transposing instrument reads them). */
  readShift?: number;
  /** One tap to an easy key for this instrument, or back (null = it is easy already). */
  easyKey?: { on: boolean; label: string; go: () => void } | null;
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
export function SongMenu({ written, settings, tempo, update, onSongs, onShare, onEdit, nowBar, readShift = 0, easyKey, dark }: Props) {
  const bars = written.bars.length;
  const songKeys = useMemo(() => (settings.keyColours ? keyCentres(written) : null), [written, settings.keyColours]);
  const loop = settings.loop;
  const looping = loop !== null && !(Math.min(loop[0], loop[1]) <= 0 && Math.max(loop[0], loop[1]) >= bars - 1);
  const sections = sectionsOf(written);
  const level = reharmLevel(settings.subs, settings.reharmEvery);
  const isLoop = (from: number, to: number) => looping && loop !== null && Math.min(loop[0], loop[1]) === from && Math.max(loop[0], loop[1]) === to;
  const pr = settings.practice;
  const moreOn = [settings.choruses > 0 ? `${settings.choruses}× round` : '', settings.practice.tempoStep || settings.practice.keyStep ? 'builds up' : '', level ? 'richer chords' : ''].filter(Boolean).join(', ');
  return (
    <div className="song-menu">
      {onSongs && (
        <div className="song-menu-pick">
          <span>Song</span>
          <button className="btn song-open" onClick={onSongs} aria-label={`Song: ${written.title}. Choose another`}>
            <span className="song-open-title">{written.title}</span>
            <i>All songs ▾</i>
          </button>
        </div>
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
        {easyKey && (
          <button className={`btn btn-small easy-key${easyKey.on ? ' on' : ''}`} aria-pressed={easyKey.on} onClick={easyKey.go} title={easyKey.on ? 'Back to the song’s own key' : `Fewer sharps and flats: you read ${easyKey.label}`}>
            Easy key
          </button>
        )}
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
      </div>
      <More label={moreOn ? `More · ${moreOn}` : 'More: repeats, richer chords, share'}>
        <span className="nv-label">Each time round</span>
        <Tiles
          label="Each time round"
          items={[
            { id: 'same', label: 'The same', pic: 'tr-same', on: !pr.tempoStep && !pr.keyStep, onClick: () => update({ practice: { ...pr, tempoStep: 0, keyStep: 0 } }) },
            { id: 'faster', label: 'Faster', pic: 'tr-faster', toggle: true, on: !!pr.tempoStep, onClick: () => update({ practice: { ...pr, tempoStep: pr.tempoStep ? 0 : 4 } }) },
            { id: 'key', label: 'New key', pic: 'tr-key', toggle: true, on: !!pr.keyStep, onClick: () => update({ practice: { ...pr, keyStep: pr.keyStep ? 0 : 1 } }) },
          ]}
        />
        {(pr.tempoStep > 0 || pr.keyStep !== 0) && (
          <div className="arrange-more-body">
            {pr.tempoStep > 0 && (
              <Pick value={pr.tempoStep} onChange={(e) => update({ practice: { ...pr, tempoStep: Number(e.target.value) } })} aria-label="Tempo change each time round">
                {[2, 4, 6, 10].map((n) => (
                  <option key={n} value={n}>
                    {n} bpm faster
                  </option>
                ))}
              </Pick>
            )}
            {pr.keyStep !== 0 && (
              <Pick value={pr.keyStep} onChange={(e) => update({ practice: { ...pr, keyStep: Number(e.target.value) } })} aria-label="Key change each time round">
                <option value={1}>up a half step</option>
                <option value={-1}>down a half step</option>
                <option value={2}>up a whole step</option>
                <option value={5}>up a 4th</option>
                <option value={7}>up a 5th</option>
              </Pick>
            )}
          </div>
        )}
        <label className="arrange-times">
          <span>Stop after</span>
          <Pick value={settings.choruses} onChange={(e) => update({ choruses: Number(e.target.value) })} aria-label="How many times round">
            <option value={0}>Keep going</option>
            {[1, 2, 3, 4, 6, 8, 12].map((n) => (
              <option key={n} value={n}>
                {n === 1 ? 'once round' : `${n} times round`}
              </option>
            ))}
          </Pick>
        </label>
        <span className="nv-label">Richer chords</span>
        <Tiles label="How much to reharmonise" cols={5} items={REHARM_LEVELS.map((l) => ({ id: `${l.level}`, label: l.label, pic: `rh-${l.level}` as PicName, on: level === l.level, onClick: () => update({ subs: l.subs, reharmEvery: l.every }), title: l.hint }))} />
        {level === null && <span className="reharm-hint">Your own mix, set on the Chords tab.</span>}
        {(onShare || onEdit) && (
          <Tiles
            label="This song"
            cols={2}
            items={[
              ...(onShare ? [{ id: 'share', label: 'Share this set-up', pic: 'share' as const, onClick: onShare, title: 'A code that sets this song up the same way for someone else: key, tempo and loop' }] : []),
              ...(onEdit ? [{ id: 'edit', label: 'Edit the chords', pic: 'edit' as const, onClick: onEdit }] : []),
            ]}
          />
        )}
      </More>
    </div>
  );
}
