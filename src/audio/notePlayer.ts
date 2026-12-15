import * as Tone from 'tone';

const SAMPLES = `${import.meta.env.BASE_URL}samples/`;
const PIANO_NOTES = ['A1', 'C2', 'Ds2', 'Fs2', 'A2', 'C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6'];
const urlMap = (names: string[]) => Object.fromEntries(names.map((n) => [n.replace('s', '#'), `${n}.mp3`]));

export interface TimedNote {
  t0: number;
  t1: number;
  midi: number;
  vel: number;
}

/**
 * Plays a transcription on piano in step with a recording's clock, so the notes the analysis
 * heard can be heard back (alone, or over the recording). It schedules a little ahead of the
 * clock; a jump in the clock (seek, pause) starts it again from the new spot.
 */
export class NotePlayer {
  private piano: Tone.Sampler | null = null;
  private synth: Tone.PolySynth | null = null;
  private sampled = false;
  private next = 0;
  private lastSong = -1;
  private notes: TimedNote[] = [];

  async init() {
    await Tone.start();
    if (this.synth) return;
    const out = new Tone.Compressor({ threshold: -14, ratio: 3 }).toDestination();
    const room = new Tone.Reverb({ decay: 1.6, wet: 0.18 }).connect(out);
    this.synth = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.005, decay: 0.3, sustain: 0.3, release: 0.5 }, volume: -12 }).connect(room);
    this.piano = new Tone.Sampler({
      urls: urlMap(PIANO_NOTES),
      baseUrl: `${SAMPLES}piano/`,
      release: 1,
      volume: -6,
      onload: () => (this.sampled = true),
      onerror: () => (this.sampled = false),
    }).connect(room);
  }

  /** The notes to play, sorted by start. */
  setNotes(notes: TimedNote[]) {
    this.notes = [...notes].sort((a, b) => a.t0 - b.t0);
    this.reset();
  }

  /** Forget what was scheduled (after a seek or a pause) and silence what is sounding. */
  reset() {
    this.next = -1;
    this.lastSong = -1;
    this.piano?.releaseAll();
    this.synth?.releaseAll();
  }

  /**
   * Call often while playing: schedules every note starting before songTime + ahead.
   * rate = playback speed of the recording (0.5 = half speed).
   */
  pump(songTime: number, rate: number, ahead = 0.3) {
    if (!this.synth) return;
    // a jump (seek) or the first call: start from the first note at or after now
    if (this.next < 0 || songTime < this.lastSong - 0.05 || songTime > this.lastSong + 1) {
      this.piano?.releaseAll();
      this.synth.releaseAll();
      let lo = 0;
      let hi = this.notes.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (this.notes[mid].t0 < songTime - 0.01) lo = mid + 1;
        else hi = mid;
      }
      this.next = lo;
    }
    this.lastSong = songTime;
    const now = Tone.now();
    while (this.next < this.notes.length && this.notes[this.next].t0 < songTime + ahead) {
      const n = this.notes[this.next++];
      const when = now + Math.max(0, (n.t0 - songTime) / rate);
      const dur = Math.max(0.06, (n.t1 - n.t0) / rate);
      const freq = Tone.Frequency(n.midi, 'midi').toFrequency();
      const vel = Math.max(0.15, Math.min(1, n.vel * 1.3));
      (window as unknown as { __woodshedNotes?: number }).__woodshedNotes = ((window as unknown as { __woodshedNotes?: number }).__woodshedNotes ?? 0) + 1; // for checking playback in tests
      if (this.sampled && this.piano) this.piano.triggerAttackRelease(freq, dur, when, vel);
      else this.synth.triggerAttackRelease(freq, dur, when, vel * 0.8);
    }
  }

  dispose() {
    this.reset();
    this.piano?.dispose();
    this.synth?.dispose();
  }
}
