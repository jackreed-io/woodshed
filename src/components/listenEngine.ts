/**
 * Plays a recording for Listen. It tries the browser's ordinary audio player first (it keeps the
 * pitch when slowed down). Some places block it: a page previewed inside another app (a sandboxed
 * frame whose rules forbid media), some in-app browsers. Then play() fails or the clock never
 * moves, and the engine switches to Web Audio, which the band already uses and those places allow.
 * In that mode a slower speed also lowers the pitch.
 */
export class ListenEngine {
  private el: HTMLAudioElement;
  private url: string;
  private blob: Blob;
  private mode: 'element' | 'webaudio' = 'element';
  private ctx: AudioContext | null = null;
  private buffer: AudioBuffer | null = null;
  private src: AudioBufferSourceNode | null = null;
  private offset = 0;
  private startedAt = 0;
  private rate = 1;
  private webPlaying = false;
  private gain: GainNode | null = null;
  private muted = false;
  private watchdog = 0;
  /** Called whenever playing starts or stops, and with a message if something went wrong. */
  onState: (playing: boolean, note?: string) => void = () => undefined;

  constructor(blob: Blob) {
    this.blob = blob;
    this.url = URL.createObjectURL(blob);
    this.el = new Audio();
    this.el.preload = 'auto';
    (this.el as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;
    this.el.src = this.url;
    this.el.addEventListener('play', () => this.mode === 'element' && this.onState(true));
    this.el.addEventListener('pause', () => this.mode === 'element' && this.onState(false));
    this.el.addEventListener('ended', () => this.mode === 'element' && this.onState(false));
  }

  get usingWebAudio() {
    return this.mode === 'webaudio';
  }

  time(): number {
    if (this.mode === 'element') return this.el.currentTime;
    return this.webPlaying && this.ctx ? this.offset + (this.ctx.currentTime - this.startedAt) * this.rate : this.offset;
  }

  get playing(): boolean {
    return this.mode === 'element' ? !this.el.paused : this.webPlaying;
  }

  async play() {
    if (this.mode === 'element') {
      try {
        await this.el.play();
        // some sandboxes accept play() but never let the sound run: if the clock doesn't move, switch
        const t0 = this.el.currentTime;
        window.clearTimeout(this.watchdog);
        this.watchdog = window.setTimeout(() => {
          if (this.mode === 'element' && !this.el.paused && this.el.currentTime === t0) void this.switchToWebAudio(t0, true);
        }, 1200);
        return;
      } catch {
        await this.switchToWebAudio(this.el.currentTime, true);
        return;
      }
    }
    await this.webStart();
  }

  pause() {
    window.clearTimeout(this.watchdog);
    if (this.mode === 'element') this.el.pause();
    else this.webStop();
  }

  seek(t: number) {
    const to = Math.max(0, t);
    if (this.mode === 'element') {
      this.el.currentTime = to;
      return;
    }
    const was = this.webPlaying;
    if (was) this.webStop(false);
    this.offset = to;
    if (was) void this.webStart();
  }

  /** Hear the recording or not (it keeps running silently, so the clock and the notes carry on). */
  setMuted(m: boolean) {
    this.muted = m;
    this.el.muted = m;
    if (this.gain) this.gain.gain.value = m ? 0 : 1;
  }

  setRate(r: number) {
    this.el.playbackRate = r;
    if (this.mode === 'webaudio' && this.webPlaying) {
      this.offset = this.time();
      this.webStop(false);
      this.rate = r;
      void this.webStart();
    } else this.rate = r;
  }

  dispose() {
    window.clearTimeout(this.watchdog);
    this.el.pause();
    this.webStop(false);
    URL.revokeObjectURL(this.url);
    void this.ctx?.close();
  }

  private async switchToWebAudio(at: number, andPlay: boolean) {
    this.el.pause();
    this.mode = 'webaudio';
    this.offset = at;
    if (andPlay) await this.webStart();
  }

  private async webStart() {
    try {
      if (!this.ctx) this.ctx = new AudioContext();
      if (this.ctx.state !== 'running') await this.ctx.resume();
      if (!this.buffer) {
        this.onState(false, 'Loading the recording…');
        this.buffer = await this.ctx.decodeAudioData(await this.blob.arrayBuffer());
      }
      this.src?.disconnect();
      const src = this.ctx.createBufferSource();
      src.buffer = this.buffer;
      src.playbackRate.value = this.rate;
      if (!this.gain) {
        this.gain = this.ctx.createGain();
        this.gain.connect(this.ctx.destination);
      }
      this.gain.gain.value = this.muted ? 0 : 1;
      src.connect(this.gain);
      src.onended = () => {
        if (this.src === src && this.webPlaying) {
          this.webPlaying = false;
          this.offset = 0;
          this.onState(false);
        }
      };
      this.offset = Math.min(this.offset, this.buffer.duration - 0.05);
      src.start(0, Math.max(0, this.offset));
      this.src = src;
      this.startedAt = this.ctx.currentTime;
      this.webPlaying = true;
      this.onState(true);
    } catch (e) {
      this.webPlaying = false;
      this.onState(false, `This browser wouldn't play the recording (${e instanceof Error ? e.message : 'unknown error'}). Try opening Woodshed in its own browser tab.`);
    }
  }

  private webStop(notify = true) {
    if (!this.src) return;
    this.offset = this.time();
    this.webPlaying = false;
    const s = this.src;
    this.src = null;
    try {
      s.stop();
    } catch {
      /* already stopped */
    }
    if (notify) this.onState(false);
  }
}
