/**
 * Plays a recording for Listen: one track (the whole song) or several separated parts played
 * together (vocals, guitar, bass…), each of which can be switched off.
 *
 * It tries the browser's ordinary audio players first (light on memory, and they keep the pitch
 * when slowed down); with several parts the first leads and the others are nudged back into step
 * if they drift. Some places block ordinary audio: a page previewed inside another app (a
 * sandboxed frame whose rules forbid media), some in-app browsers. Then play() fails or the clock
 * never moves, and the engine switches to Web Audio, which the band already uses and those places
 * allow. In that mode a slower speed also lowers the pitch.
 */
export class ListenEngine {
  private els: HTMLAudioElement[];
  private urls: string[];
  private blobs: Blob[];
  private mode: 'element' | 'webaudio' = 'element';
  private ctx: AudioContext | null = null;
  private buffers: AudioBuffer[] | null = null;
  private srcs: AudioBufferSourceNode[] = [];
  private gains: GainNode[] = [];
  private offset = 0;
  private startedAt = 0;
  private rate = 1;
  private webPlaying = false;
  private watchdog = 0;
  private syncTimer = 0;
  private muted = false;
  private trackOff: boolean[];
  /** Called whenever playing starts or stops, and with a message if something went wrong. */
  onState: (playing: boolean, note?: string) => void = () => undefined;

  constructor(tracks: Blob[]) {
    this.blobs = tracks;
    this.trackOff = tracks.map(() => false);
    this.urls = tracks.map((b) => URL.createObjectURL(b));
    this.els = this.urls.map((u) => {
      const el = new Audio();
      el.preload = 'auto';
      (el as HTMLAudioElement & { preservesPitch?: boolean }).preservesPitch = true;
      el.src = u;
      return el;
    });
    const lead = this.els[0];
    lead.addEventListener('play', () => this.mode === 'element' && this.onState(true));
    lead.addEventListener('pause', () => this.mode === 'element' && this.onState(false));
    lead.addEventListener('ended', () => {
      if (this.mode !== 'element') return;
      this.els.forEach((e) => e.pause());
      this.onState(false);
    });
  }

  get usingWebAudio() {
    return this.mode === 'webaudio';
  }

  time(): number {
    if (this.mode === 'element') return this.els[0].currentTime;
    return this.webPlaying && this.ctx ? this.offset + Math.max(0, this.ctx.currentTime - this.startedAt) * this.rate : this.offset;
  }

  get playing(): boolean {
    return this.mode === 'element' ? !this.els[0].paused : this.webPlaying;
  }

  async play() {
    if (this.mode === 'element') {
      try {
        const t = this.els[0].currentTime;
        this.els.forEach((e) => (e.currentTime = t));
        await Promise.all(this.els.map((e) => e.play()));
        this.startSync();
        // some sandboxes accept play() but never let the sound run: if the clock doesn't move, switch
        const t0 = this.els[0].currentTime;
        window.clearTimeout(this.watchdog);
        this.watchdog = window.setTimeout(() => {
          if (this.mode === 'element' && !this.els[0].paused && this.els[0].currentTime === t0) void this.switchToWebAudio(t0, true);
        }, 1200);
        return;
      } catch {
        await this.switchToWebAudio(this.els[0].currentTime, true);
        return;
      }
    }
    await this.webStart();
  }

  pause() {
    window.clearTimeout(this.watchdog);
    this.stopSync();
    if (this.mode === 'element') this.els.forEach((e) => e.pause());
    else this.webStop();
  }

  seek(t: number) {
    const to = Math.max(0, t);
    if (this.mode === 'element') {
      this.els.forEach((e) => (e.currentTime = to));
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
    this.applyVolumes();
  }

  /** Switch one part (track) on or off. */
  setTrackOn(i: number, on: boolean) {
    if (i < 0 || i >= this.trackOff.length) return;
    this.trackOff[i] = !on;
    this.applyVolumes();
  }

  setRate(r: number) {
    this.els.forEach((e) => (e.playbackRate = r));
    if (this.mode === 'webaudio' && this.webPlaying) {
      this.offset = this.time();
      this.webStop(false);
      this.rate = r;
      void this.webStart();
    } else this.rate = r;
  }

  dispose() {
    window.clearTimeout(this.watchdog);
    this.stopSync();
    this.els.forEach((e) => e.pause());
    this.webStop(false);
    this.urls.forEach((u) => URL.revokeObjectURL(u));
    void this.ctx?.close();
  }

  private applyVolumes() {
    this.els.forEach((e, i) => (e.muted = this.muted || this.trackOff[i]));
    this.gains.forEach((g, i) => (g.gain.value = this.muted || this.trackOff[i] ? 0 : 1));
  }

  // several parts: keep the followers within ~60 ms of the lead
  private startSync() {
    this.stopSync();
    if (this.els.length < 2) return;
    this.syncTimer = window.setInterval(() => {
      const t = this.els[0].currentTime;
      for (let i = 1; i < this.els.length; i++) if (Math.abs(this.els[i].currentTime - t) > 0.06) this.els[i].currentTime = t;
    }, 250);
  }

  private stopSync() {
    window.clearInterval(this.syncTimer);
  }

  private async switchToWebAudio(at: number, andPlay: boolean) {
    this.stopSync();
    this.els.forEach((e) => e.pause());
    this.mode = 'webaudio';
    this.offset = at;
    if (andPlay) await this.webStart();
  }

  private async webStart() {
    try {
      // with several parts, a lower sample rate keeps the decoded audio small enough for a phone
      if (!this.ctx) this.ctx = this.blobs.length > 1 ? new AudioContext({ sampleRate: 22050 }) : new AudioContext();
      const ctx = this.ctx;
      if (ctx.state !== 'running') await ctx.resume();
      if (!this.buffers) {
        this.onState(false, 'Loading the recording…');
        this.buffers = await Promise.all(this.blobs.map(async (b) => ctx.decodeAudioData(await b.arrayBuffer())));
        this.gains = this.buffers.map(() => {
          const g = ctx.createGain();
          g.connect(ctx.destination);
          return g;
        });
        this.applyVolumes();
      }
      this.srcs.forEach((s) => s.disconnect());
      const dur = Math.min(...this.buffers.map((b) => b.duration));
      this.offset = Math.min(this.offset, dur - 0.05);
      const when = ctx.currentTime + 0.02;
      this.srcs = this.buffers.map((buf, i) => {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = this.rate;
        src.connect(this.gains[i]);
        src.start(when, Math.max(0, this.offset));
        return src;
      });
      const lead = this.srcs[0];
      lead.onended = () => {
        if (this.srcs[0] === lead && this.webPlaying) {
          this.webPlaying = false;
          this.offset = 0;
          this.onState(false);
        }
      };
      this.startedAt = when;
      this.webPlaying = true;
      this.onState(true);
    } catch (e) {
      this.webPlaying = false;
      this.onState(false, `This browser wouldn't play the recording (${e instanceof Error ? e.message : 'unknown error'}). Try opening Woodshed in its own browser tab.`);
    }
  }

  private webStop(notify = true) {
    if (!this.srcs.length) return;
    this.offset = this.time();
    this.webPlaying = false;
    const ss = this.srcs;
    this.srcs = [];
    ss.forEach((s) => {
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
    });
    if (notify) this.onState(false);
  }
}
