import { useEffect, useRef, useState } from 'react';
import { beatAtVideoTime, createPlayer, parseYouTubeId, SmoothClock, tempoFromTaps, YT_PLAYING, YTPlayer } from '../audio/youtube';

interface Props {
  url: string;
  barOneAt: number;
  tempo: number;
  onUrl: (url: string) => void;
  onBarOneAt: (seconds: number) => void;
  onTempo: (bpm: number) => void;
  /** Beat position in the chart (may be negative before bar 1), or null when no video is loaded. */
  onBeat: (beat: number | null, playing: boolean) => void;
  /** Hands the parent a play/pause toggle once a video is ready. */
  onControls: (controls: { toggle: () => void } | null) => void;
}

export function YouTubePanel({ url, barOneAt, tempo, onUrl, onBarOneAt, onTempo, onBeat, onControls }: Props) {
  const holder = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const [draft, setDraft] = useState(url);
  const [error, setError] = useState<string | null>(null);
  const [rates, setRates] = useState<number[]>([1]);
  const [rate, setRate] = useState(1);
  const [ready, setReady] = useState(false);
  const taps = useRef<number[]>([]);
  const live = useRef({ tempo, barOneAt, onBeat });
  live.current = { tempo, barOneAt, onBeat };
  const videoId = parseYouTubeId(url);

  useEffect(() => {
    if (!videoId || !holder.current) return;
    let cancelled = false;
    let raf = 0;
    setError(null);
    setReady(false);
    const mount = document.createElement('div');
    holder.current.innerHTML = '';
    holder.current.appendChild(mount);
    const clock = new SmoothClock();

    createPlayer(mount, videoId, () => undefined)
      .then(({ player, rates: available }) => {
        if (cancelled) {
          player.destroy();
          return;
        }
        playerRef.current = player;
        setRates(available.filter((r) => r <= 1.25));
        setRate(1);
        setReady(true);
        onControls({
          toggle: () => (player.getPlayerState() === YT_PLAYING ? player.pauseVideo() : player.playVideo()),
        });
        const loop = () => {
          const t = clock.read(player, performance.now());
          const { tempo: bpm, barOneAt: start, onBeat: report } = live.current;
          report(beatAtVideoTime(t, bpm, start), player.getPlayerState() === YT_PLAYING);
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
      })
      .catch((e: Error) => !cancelled && setError(e.message));

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      playerRef.current?.destroy();
      playerRef.current = null;
      onControls(null);
      live.current.onBeat(null, false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId]);

  const tap = () => {
    const now = performance.now();
    const recent = taps.current.filter((t) => now - t < 2500);
    recent.push(now);
    taps.current = recent.slice(-8);
    const bpm = tempoFromTaps(taps.current);
    if (bpm && bpm >= 30 && bpm <= 320) onTempo(Math.round(bpm));
  };

  const markBarOne = () => {
    const p = playerRef.current;
    if (p) onBarOneAt(Math.round(p.getCurrentTime() * 100) / 100);
  };

  return (
    <div className="yt">
      <form
        className="yt-url"
        onSubmit={(e) => {
          e.preventDefault();
          if (parseYouTubeId(draft)) onUrl(draft.trim());
          else setError("That doesn't look like a YouTube link.");
        }}
      >
        <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Paste a YouTube link (e.g. a backing track)" inputMode="url" />
        <button className="btn btn-primary" type="submit">
          Load
        </button>
      </form>
      {error && <p className="warn">{error}</p>}
      {videoId && <div ref={holder} className="yt-frame" />}
      {videoId && ready && (
        <>
          <div className="yt-tools">
            <label>
              Speed
              <select
                value={rate}
                onChange={(e) => {
                  const r = Number(e.target.value);
                  setRate(r);
                  playerRef.current?.setPlaybackRate(r);
                }}
              >
                {rates.map((r) => (
                  <option key={r} value={r}>
                    {r}×
                  </option>
                ))}
              </select>
            </label>
            <button className="btn" onClick={tap} title="Tap along with the beat to set the tempo">
              Tap tempo
            </button>
            <button className="btn" onClick={markBarOne} title="Press exactly when bar 1 of your chart starts in the video">
              Bar 1 starts now
            </button>
            <span className="nudge">
              <button className="btn" onClick={() => onBarOneAt(Math.round((barOneAt - 0.05) * 100) / 100)} aria-label="Chart earlier">
                ◀
              </button>
              <span className="muted">bar 1 @ {barOneAt.toFixed(2)}s</span>
              <button className="btn" onClick={() => onBarOneAt(Math.round((barOneAt + 0.05) * 100) / 100)} aria-label="Chart later">
                ▶
              </button>
            </span>
          </div>
          <p className="muted small">
            Set the tempo to the track’s BPM (tap along, or use the tempo control), then press “Bar 1 starts now” on the downbeat where your chart begins. The chart loops from there and follows the video, including when you slow it down or scrub.
          </p>
        </>
      )}
      {!videoId && !error && (
        <p className="muted small">The video plays here and the chart follows it. YouTube doesn’t share the audio with apps, so you type the chords once (most backing tracks list them) and line them up with two taps.</p>
      )}
    </div>
  );
}
