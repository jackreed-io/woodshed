import * as Tone from 'tone';
import { TuneSet, tuningVoice } from '../theory/tuning';
import { loadSet } from './samples';

/** Seconds from one pluck to the next. */
const PLUCK = 2.6;

/** One steady note at a time, until it is stopped. Straight to the speakers: no room, so it is easy to tune to. */
export class Tuner {
  private out: Tone.Gain | null = null;
  private live: Tone.ToneBufferSource[] = [];
  private timer = 0;
  private turn = 0;

  /** Call from a tap. Rejects if the recording can't be had. */
  async play(set: TuneSet, midi: number) {
    this.stop();
    const turn = this.turn;
    await Tone.start();
    const notes = await loadSet(set);
    if (turn !== this.turn) return;
    this.out ??= new Tone.Gain().toDestination();
    this.out.gain.value = set === 'bass' ? 4.5 : 0.7;
    const { sample, rate, round } = tuningVoice(set, midi);
    const start = (at: number) => {
      const src = new Tone.ToneBufferSource({ url: notes[sample], playbackRate: rate, fadeOut: 0.15, ...(round ? { loop: true, loopStart: 2, loopEnd: 2 + round } : {}) }).connect(this.out!);
      src.start(at);
      this.live.push(src);
      src.onended = () => (this.live = this.live.filter((x) => x !== src));
      return src;
    };
    if (round) return void start(Tone.now() + 0.03);
    // plucked again as it fades, queued a little ahead so a busy page doesn't make it late
    let at = Tone.now() + 0.03;
    const pluck = () => {
      start(at).stop(at + PLUCK);
      at += PLUCK;
    };
    pluck();
    this.timer = window.setInterval(() => at < Tone.now() + 1.2 && pluck(), 200);
  }

  stop() {
    this.turn++;
    window.clearInterval(this.timer);
    const now = Tone.now();
    for (const s of this.live) {
      s.fadeOut = 0.08;
      s.stop(now);
    }
    this.live = [];
  }

  dispose() {
    this.stop();
    const out = this.out;
    this.out = null;
    if (out) window.setTimeout(() => out.dispose(), 400);
  }
}
