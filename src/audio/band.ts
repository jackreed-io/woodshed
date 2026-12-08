import * as Tone from 'tone';
import { Chart, StyleId } from '../theory/chart';
import { LineNote } from '../theory/melody';
import { eventsForStep } from './patterns';

export interface Mix {
  drums: boolean;
  bass: boolean;
  keys: boolean;
  click: boolean;
  /** Play the melody / exercise line shown in the player. */
  melody: boolean;
}

export interface BandState {
  chart: Chart;
  style: StyleId;
  tempo: number;
  mix: Mix;
  countIn: boolean;
  /** The line the player is showing (sounding pitch), so the band can play it too. */
  line: LineNote[];
}

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

/**
 * The built-in backing band: synthesised drums, bass and electric-piano comping
 * that follow the chart. Sounds are deliberately simple (no samples to download);
 * the chart-following and scheduling are what matter here.
 */
export class Band {
  private ready = false;
  private kick!: Tone.MembraneSynth;
  private snare!: Tone.NoiseSynth;
  private hat!: Tone.NoiseSynth;
  private ride!: Tone.NoiseSynth;
  private bass!: Tone.MonoSynth;
  private keys!: Tone.PolySynth;
  private click!: Tone.Synth;
  private lead!: Tone.PolySynth;
  private repeatId: number | null = null;
  private step = 0;
  private originBeat = 0;
  private running = false;
  private indexed: { line: LineNote[]; steps: number; map: Map<number, LineNote[]> } | null = null;
  private getState: () => BandState;
  private onStep: (step: number) => void;

  constructor(getState: () => BandState, onStep: (step: number) => void) {
    this.getState = getState;
    this.onStep = onStep;
  }

  /** Must be called from a user gesture (browsers block audio otherwise). */
  private async init() {
    await Tone.start();
    if (this.ready) return;
    const out = new Tone.Compressor(-18, 3).toDestination();
    const drumBus = new Tone.Gain(0.8).connect(out);

    this.kick = new Tone.MembraneSynth({ pitchDecay: 0.03, octaves: 5, envelope: { attack: 0.001, decay: 0.28, sustain: 0 } }).connect(drumBus);
    const snareFilter = new Tone.Filter(1800, 'bandpass').connect(drumBus);
    this.snare = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.14, sustain: 0 } }).connect(snareFilter);
    const hatFilter = new Tone.Filter(9000, 'highpass').connect(drumBus);
    this.hat = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.04, sustain: 0 } }).connect(hatFilter);
    const rideFilter = new Tone.Filter(6500, 'highpass').connect(drumBus);
    this.ride = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.001, decay: 0.22, sustain: 0 } }).connect(rideFilter);

    this.bass = new Tone.MonoSynth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.008, decay: 0.25, sustain: 0.55, release: 0.12 },
      filter: { type: 'lowpass', Q: 1 },
      filterEnvelope: { attack: 0.005, decay: 0.15, sustain: 0.4, release: 0.2, baseFrequency: 180, octaves: 2.2 },
    }).connect(new Tone.Gain(0.85).connect(out));

    const keysBus = new Tone.Gain(0.3).connect(out);
    this.keys = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 2,
      modulationIndex: 1.6,
      envelope: { attack: 0.006, decay: 0.9, sustain: 0.25, release: 0.5 },
      modulationEnvelope: { attack: 0.004, decay: 0.3, sustain: 0.1, release: 0.3 },
    }).connect(keysBus);

    this.click = new Tone.Synth({ oscillator: { type: 'square' }, envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.01 } }).connect(new Tone.Gain(0.35).toDestination());

    // Voice used when the player taps a note to hear it.
    this.lead = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.01, decay: 0.2, sustain: 0.5, release: 0.6 },
    }).connect(new Tone.Gain(0.5).connect(out));

    this.ready = true;
  }

  async start(fromBar = 0) {
    await this.init();
    const transport = Tone.getTransport();
    this.stopInternal();
    const st = this.getState();
    const stepsPerBar = st.chart.beatsPerBar * 2;
    this.step = fromBar * stepsPerBar - (st.countIn ? stepsPerBar : 0);
    this.originBeat = this.step / 2;
    this.running = true;
    this.applyFeel();
    this.repeatId = transport.scheduleRepeat((time) => this.tick(time), '8n', 0);
    transport.start('+0.08');
  }

  stop() {
    this.stopInternal();
  }

  private stopInternal() {
    const transport = Tone.getTransport();
    transport.stop();
    if (this.repeatId !== null) transport.clear(this.repeatId);
    this.repeatId = null;
    transport.position = 0;
    this.running = false;
    if (this.ready) this.keys.releaseAll();
  }

  /** Tempo/swing follow the latest state on every call. */
  applyFeel() {
    const st = this.getState();
    const transport = Tone.getTransport();
    transport.bpm.value = st.tempo;
    transport.swingSubdivision = '8n';
    transport.swing = st.style === 'swing' ? 0.5 : st.style === 'shuffle' ? 0.6 : 0;
  }

  /** Jump to the top of a bar while playing. */
  seekBar(barIndex: number) {
    const st = this.getState();
    this.step = barIndex * st.chart.beatsPerBar * 2;
    const transport = Tone.getTransport();
    // Keep currentBeat() continuous with the step counter (the next tick is the new bar's downbeat).
    const nextTickBeats = Math.ceil((transport.ticks / transport.PPQ) * 2) / 2;
    this.originBeat = this.step / 2 - nextTickBeats;
  }

  /** Smooth beat position from the top of the chart (negative during the count-in), or null when stopped. */
  currentBeat(): number | null {
    if (!this.running) return null;
    const transport = Tone.getTransport();
    return transport.ticks / transport.PPQ + this.originBeat;
  }

  /** Notes of the lead line grouped by the 8th-note step they start in. */
  private lineAt(step: number, st: BandState): LineNote[] {
    const steps = st.chart.bars.length * st.chart.beatsPerBar * 2;
    if (!this.indexed || this.indexed.line !== st.line || this.indexed.steps !== steps) {
      const map = new Map<number, LineNote[]>();
      for (const n of st.line) {
        const key = Math.floor(n.start * 2 + 1e-6) % steps;
        map.set(key, [...(map.get(key) ?? []), n]);
      }
      this.indexed = { line: st.line, steps, map };
    }
    return this.indexed.map.get(((step % steps) + steps) % steps) ?? [];
  }

  private tick(time: number) {
    const st = this.getState();
    const step = this.step++;
    const beatSec = 60 / st.tempo;
    const onBeat = ((step % 2) + 2) % 2 === 0;
    const stepsPerBar = st.chart.beatsPerBar * 2;

    if (step < 0) {
      // Count-in bar: clicks only.
      if (onBeat) this.click.triggerAttackRelease(step === -stepsPerBar ? 1760 : 1320, 0.03, time);
      Tone.getDraw().schedule(() => this.onStep(step), time);
      return;
    }

    const ev = eventsForStep(st.chart, st.style, step);
    if (st.mix.click && onBeat) {
      const downbeat = step % stepsPerBar === 0;
      this.click.triggerAttackRelease(downbeat ? 1760 : 1320, 0.03, time, downbeat ? 0.9 : 0.5);
    }
    if (st.mix.drums) {
      if (ev.kick) this.kick.triggerAttackRelease(52, 0.2, time, ev.kick);
      if (ev.snare) this.snare.triggerAttackRelease(0.12, time, ev.snare);
      if (ev.hat) this.hat.triggerAttackRelease(0.04, time, ev.hat);
      if (ev.ride) this.ride.triggerAttackRelease(0.2, time, ev.ride);
    }
    if (st.mix.bass && ev.bass) {
      this.bass.triggerAttackRelease(hz(ev.bass.midi), ev.bass.beats * beatSec, time, 0.85);
    }
    if (st.mix.keys && ev.chord) {
      this.keys.triggerAttackRelease(ev.chord.midis.map(hz), ev.chord.beats * beatSec, time, 0.55);
    }
    if (st.mix.melody) {
      for (const n of this.lineAt(step, st)) {
        const offset = (n.start * 2 - Math.floor(n.start * 2 + 1e-6)) / 2;
        this.lead.triggerAttackRelease(hz(n.midi), Math.max(0.08, n.beats * beatSec * 0.92), time + offset * beatSec, 0.7);
      }
    }
    Tone.getDraw().schedule(() => this.onStep(step), time);
  }

  /** Roll a chord from the bottom up, then let it ring. */
  async playChord(midis: number[]) {
    await this.init();
    const now = Tone.now();
    [...midis].sort((a, b) => a - b).forEach((m, i) => this.lead.triggerAttackRelease(hz(m), 1.8, now + i * 0.07, 0.55));
  }

  /** Play one note (sounding MIDI) so the player can hear what a dot/key/fingering sounds like. */
  async playNote(midi: number, seconds = 0.7) {
    await this.init();
    this.lead.triggerAttackRelease(hz(midi), seconds, undefined, 0.8);
  }
}
