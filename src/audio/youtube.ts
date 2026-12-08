/**
 * YouTube follow mode. We only use the official IFrame Player API: it gives
 * play/pause/seek, playback speed and the current time — enough to keep the
 * chart in step with any video. It does NOT expose the audio itself, so chords
 * can't be detected from here (see docs/POSSIBILITIES.md).
 */

export function parseYouTubeId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  try {
    const url = new URL(s.startsWith('http') ? s : `https://${s}`);
    const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '');
    if (host === 'youtu.be') {
      const id = url.pathname.split('/')[1];
      return /^[\w-]{11}$/.test(id) ? id : null;
    }
    if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
      const v = url.searchParams.get('v');
      if (v && /^[\w-]{11}$/.test(v)) return v;
      const m = url.pathname.match(/^\/(embed|shorts|live|v)\/([\w-]{11})/);
      if (m) return m[2];
    }
  } catch {
    /* not a URL */
  }
  return null;
}

/** Beat position in the chart for a given video time. */
export function beatAtVideoTime(seconds: number, bpm: number, barOneAt: number): number {
  return ((seconds - barOneAt) * bpm) / 60;
}

/** Average tempo from a list of tap timestamps (ms). */
export function tempoFromTaps(taps: number[]): number | null {
  if (taps.length < 3) return null;
  const gaps = taps.slice(1).map((t, i) => t - taps[i]);
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  if (mean <= 0) return null;
  return Math.round((60000 / mean) * 10) / 10;
}

// Minimal shape of the bits of the IFrame API we use.
export interface YTPlayer {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getPlayerState(): number;
  setPlaybackRate(rate: number): void;
  getPlaybackRate(): number;
  getAvailablePlaybackRates(): number[];
  destroy(): void;
}

interface YTNamespace {
  Player: new (el: HTMLElement, opts: unknown) => YTPlayer;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;

export function loadYouTubeApi(timeoutMs = 9000): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      apiPromise = null;
      reject(new Error("The YouTube player couldn't load here. It needs to run from a normal web address (it is blocked inside sandboxed previews)."));
    }, timeoutMs);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      window.clearTimeout(timer);
      if (window.YT) resolve(window.YT);
    };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.onerror = () => {
      window.clearTimeout(timer);
      apiPromise = null;
      reject(new Error("Couldn't reach YouTube from this page."));
    };
    document.head.appendChild(tag);
  });
  return apiPromise;
}

export const YT_PLAYING = 1;

export interface CreatedPlayer {
  player: YTPlayer;
  rates: number[];
}

export async function createPlayer(el: HTMLElement, videoId: string, onState: (state: number) => void): Promise<CreatedPlayer> {
  const YT = await loadYouTubeApi();
  return new Promise<CreatedPlayer>((resolve, reject) => {
    const player = new YT.Player(el, {
      videoId,
      width: '100%',
      height: '100%',
      playerVars: { playsinline: 1, rel: 0, origin: window.location.origin },
      events: {
        onReady: () => resolve({ player, rates: player.getAvailablePlaybackRates?.() ?? [1] }),
        onStateChange: (e: { data: number }) => onState(e.data),
        onError: (e: { data: number }) => reject(new Error(`YouTube couldn't play this video (error ${e.data}). Some videos don't allow embedding.`)),
      },
    });
  });
}

/**
 * The IFrame API only refreshes getCurrentTime() a few times a second, so we
 * interpolate between refreshes to get a smooth beat position.
 */
export class SmoothClock {
  private lastReported = -1;
  private stamp = 0;

  read(player: YTPlayer, now: number): number {
    const reported = player.getCurrentTime();
    const playing = player.getPlayerState() === YT_PLAYING;
    if (reported !== this.lastReported) {
      this.lastReported = reported;
      this.stamp = now;
    }
    if (!playing) return reported;
    const ahead = ((now - this.stamp) / 1000) * player.getPlaybackRate();
    return reported + Math.min(ahead, 0.5);
  }
}
