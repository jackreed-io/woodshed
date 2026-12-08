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
  /**
   * When set, the pianist plays exactly what this returns for each 8th-note step
   * (null = nothing) instead of comping — used when a voicing is being shown on screen.
   */
  comp?: ((step: number) => { midis: number[]; beats: number } | null) | null;
  /** Volume of each part, 0–1.5 (1 = normal). */
  levels?: Levels;
}

export interface Levels {
  drums: number;
  bass: number;
  keys: number;
  lead: number;
}
export const DEFAULT_LEVELS: Levels = { drums: 1, bass: 1, keys: 1, lead: 1 };

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
const SAMPLES = `${import.meta.env.BASE_URL}samples/`;

const PIANO_NOTES = ['A1', 'C2', 'Ds2', 'Fs2', 'A2', 'C3', 'Ds3', 'Fs3', 'A3', 'C4', 'Ds4', 'Fs4', 'A4', 'C5', 'Ds5', 'Fs5', 'A5', 'C6'];
/** General MIDI drum notes: kick, side stick, snare, closed hat, pedal hat, open hat, crash, ride, ride bell. */
const DRUM_NOTES = ['C2', 'Db2', 'D2', 'Gb2', 'Ab2', 'Bb2', 'Db3', 'Eb3', 'F3'];
const BASS_NOTES = ['E1', 'G1', 'Bb1', 'Db2', 'E2', 'G2', 'Bb2', 'Db3', 'E3', 'G3', 'Bb3'];
const urlMap = (names: string[]) => Object.fromEntries(names.map((n) => [n.replace('s', '#'), `${n}.mp3`]));

/** Small random variation so the band doesn't sound like a machine. */
const human = (time: number, amount = 0.008) => time + (Math.random() - 0.5) * amount;
const vary = (v: number, amount = 0.12) => Math.max(0.05, Math.min(1, v * (1 + (Math.random() - 0.5) * amount)));

/**
 * The built-in backing band: a sampled grand piano (Salamander), upright bass
 * (FluidR3) and acoustic drum kit, in a small room. Until the samples have
 * loaded — or if they can't be — simple synths stand in.
 */
/** Only one band plays at a time (they share Tone's transport). */
let activeBand: Band | null = null;

export class Band {
  /** Called when another band takes over the transport. */
  onExternalStop?: () => void;
  private ready = false;
  private sampled = false;
  private piano!: Tone.Sampler;
  private lead!: Tone.Sampler;
  private upright!: Tone.Sampler;
  private kit!: Tone.Sampler;
  private buses: { drums: Tone.Gain; bass: Tone.Gain; keys: Tone.Gain; lead: Tone.Gain } | null = null;
  // Fallbacks
  private synthKeys!: Tone.PolySynth;
  private synthBass!: Tone.MonoSynth;
  private synthLead!: Tone.PolySynth;
  private synthKick!: Tone.MembraneSynth;
  private synthNoise!: Tone.NoiseSynth;
  private click!: Tone.Synth;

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
    const out = new Tone.Compressor({ threshold: -16, ratio: 2.5, attack: 0.01, release: 0.2 }).toDestination();
    const room = new Tone.Reverb({ decay: 1.9, preDelay: 0.012, wet: 1 }).connect(out);
    const send = (amount: number) => {
      const g = new Tone.Gain(1).connect(out);
      const s = new Tone.Gain(amount).connect(room);
      g.connect(s);
      return g;
    };
    const pianoBus = send(0.22);
    const bassBus = send(0.06);
    const drumBus = send(0.16);
    const leadBus = send(0.2);
    this.buses = { drums: drumBus, bass: bassBus, keys: pianoBus, lead: leadBus };

    // ── Samples ──
    let pending = 4;
    let failed = false;
    const done = () => {
      pending--;
      if (pending === 0 && !failed) this.sampled = true;
    };
    const fail = () => {
      failed = true;
    };
    this.piano = new Tone.Sampler({ urls: urlMap(PIANO_NOTES), baseUrl: `${SAMPLES}piano/`, release: 1.2, volume: -9, onload: done, onerror: fail }).connect(pianoBus);
    this.lead = new Tone.Sampler({ urls: urlMap(PIANO_NOTES), baseUrl: `${SAMPLES}piano/`, release: 0.8, volume: -4, onload: done, onerror: fail }).connect(leadBus);
    this.upright = new Tone.Sampler({ urls: urlMap(BASS_NOTES), baseUrl: `${SAMPLES}bass/`, release: 0.3, volume: 2, onload: done, onerror: fail }).connect(
      new Tone.Filter({ frequency: 1800, type: 'lowpass', rolloff: -12 }).connect(bassBus),
    );
    this.kit = new Tone.Sampler({ urls: Object.fromEntries(DRUM_NOTES.map((n) => [n, `${n}.mp3`])), baseUrl: `${SAMPLES}drums/`, release: 0.5, volume: -4, onload: done, onerror: fail }).connect(drumBus);
    // ── Fallback synths ──
    this.synthKeys = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 2,
      modulationIndex: 1.4,
      envelope: { attack: 0.006, decay: 0.9, sustain: 0.25, release: 0.5 },
    }).connect(new Tone.Gain(0.25).connect(pianoBus));
    this.synthBass = new Tone.MonoSynth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.008, decay: 0.25, sustain: 0.5, release: 0.12 },
      filterEnvelope: { attack: 0.005, decay: 0.15, sustain: 0.4, release: 0.2, baseFrequency: 180, octaves: 2 },
    }).connect(new Tone.Gain(0.8).connect(bassBus));
    this.synthLead = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.01, decay: 0.2, sustain: 0.5, release: 0.6 } }).connect(
      new Tone.Gain(0.45).connect(leadBus),
    );
    this.synthKick = new Tone.MembraneSynth({ pitchDecay: 0.03, octaves: 5, envelope: { attack: 0.001, decay: 0.28, sustain: 0 } }).connect(drumBus);
    this.synthNoise = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.08, sustain: 0 }, volume: -12 }).connect(
      new Tone.Filter(7000, 'highpass').connect(drumBus),
    );

    this.click = new Tone.Synth({ oscillator: { type: 'square' }, envelope: { attack: 0.001, decay: 0.03, sustain: 0, release: 0.01 } }).connect(new Tone.Gain(0.3).toDestination());
    this.ready = true;
  }

  /** True once the real instrument samples are loaded. */
  get usingSamples() {
    return this.sampled;
  }

  async start(fromBar = 0) {
    await this.init();
    if (activeBand && activeBand !== this) {
      activeBand.stop();
      activeBand.onExternalStop?.();
    }
    activeBand = this;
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
    if (this.ready) {
      this.piano.releaseAll();
      this.synthKeys.releaseAll();
    }
  }

  /** Tempo and swing follow the latest state; swing relaxes as the tempo rises, like real players. */
  applyFeel() {
    const st = this.getState();
    const transport = Tone.getTransport();
    transport.bpm.value = st.tempo;
    transport.swingSubdivision = '8n';
    const swingAt = Math.max(0.2, Math.min(0.55, 0.55 - (st.tempo - 110) / 450));
    transport.swing = st.style === 'swing' ? swingAt : st.style === 'ballad' ? 0.4 : st.style === 'shuffle' ? 0.62 : 0;
  }

  /** Jump to the top of a bar while playing. */
  seekBar(barIndex: number) {
    const st = this.getState();
    this.step = barIndex * st.chart.beatsPerBar * 2;
    const transport = Tone.getTransport();
    const nextTickBeats = Math.ceil((transport.ticks / transport.PPQ) * 2) / 2;
    this.originBeat = this.step / 2 - nextTickBeats;
  }

  /** Smooth beat position from the top of the chart (negative during the count-in), or null when stopped. */
  currentBeat(): number | null {
    if (!this.running) return null;
    const transport = Tone.getTransport();
    return transport.ticks / transport.PPQ + this.originBeat;
  }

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
      // Count-in: hi-hat on every beat (click if samples aren't ready).
      if (onBeat) {
        if (this.sampled) this.kit.triggerAttackRelease('Db2', 0.2, time, step === -stepsPerBar ? 0.9 : 0.65); // stick count-in
        else this.click.triggerAttackRelease(step === -stepsPerBar ? 1760 : 1320, 0.03, time);
      }
      Tone.getDraw().schedule(() => this.onStep(step), time);
      return;
    }

    const ev = eventsForStep(st.chart, st.style, step);
    if (st.comp) ev.chord = st.comp(step) ?? undefined;
    if (this.buses && st.levels) {
      this.buses.drums.gain.value = st.levels.drums;
      this.buses.bass.gain.value = st.levels.bass;
      this.buses.keys.gain.value = st.levels.keys;
      this.buses.lead.gain.value = st.levels.lead;
    }
    if (st.mix.click && onBeat) {
      const downbeat = step % stepsPerBar === 0;
      this.click.triggerAttackRelease(downbeat ? 1760 : 1320, 0.03, time, downbeat ? 0.9 : 0.5);
    }

    if (st.mix.drums) {
      if (this.sampled) {
        if (ev.kick) this.kit.triggerAttackRelease('C2', 0.4, human(time, 0.006), vary(ev.kick));
        if (ev.snare) this.kit.triggerAttackRelease('D2', 0.4, human(time, 0.01), vary(ev.snare));
        if (ev.stick) this.kit.triggerAttackRelease('Db2', 0.2, human(time, 0.006), vary(ev.stick));
        if (ev.hat) this.kit.triggerAttackRelease('Gb2', 0.15, human(time, 0.006), vary(ev.hat));
        if (ev.hatFoot) this.kit.triggerAttackRelease('Ab2', 0.15, human(time, 0.004), vary(ev.hatFoot));
        if (ev.ride) this.kit.triggerAttackRelease('Eb3', 1.6, human(time, 0.004), vary(ev.ride * 0.75, 0.2));
        if (ev.crash) this.kit.triggerAttackRelease('Db3', 2.5, time, ev.crash);
      } else {
        if (ev.kick) this.synthKick.triggerAttackRelease(50, 0.2, time, ev.kick);
        if (ev.snare || ev.hat || ev.hatFoot || ev.ride || ev.stick) this.synthNoise.triggerAttackRelease(0.05, time, ev.snare ?? ev.hat ?? ev.hatFoot ?? ev.stick ?? (ev.ride ?? 0.3) * 0.6);
      }
    }

    if (st.mix.bass && ev.bass) {
      const dur = ev.bass.beats * beatSec;
      const vel = vary(ev.bass.velocity ?? 0.8, 0.1);
      if (this.sampled) this.upright.triggerAttackRelease(hz(ev.bass.midi), dur, human(time, 0.006), vel);
      else this.synthBass.triggerAttackRelease(hz(ev.bass.midi), dur, time, vel);
    }

    if (st.mix.keys && ev.chord) {
      const dur = ev.chord.beats * beatSec;
      const vel = ev.chord.velocity ?? 0.45;
      if (this.sampled) {
        // Roll the chord very slightly, bottom to top, like a hand landing on the keys.
        [...ev.chord.midis].sort((a, b) => a - b).forEach((m, i) => this.piano.triggerAttackRelease(hz(m), dur, human(time, 0.006) + i * 0.007, vary(vel, 0.16)));
      } else this.synthKeys.triggerAttackRelease(ev.chord.midis.map(hz), dur, time, vel);
    }

    if (st.mix.melody) {
      for (const n of this.lineAt(step, st)) {
        const offset = (n.start * 2 - Math.floor(n.start * 2 + 1e-6)) / 2;
        const dur = Math.max(0.08, n.beats * beatSec * 0.95);
        const at = time + offset * beatSec;
        if (this.sampled) this.lead.triggerAttackRelease(hz(n.midi), dur, at, 0.6);
        else this.synthLead.triggerAttackRelease(hz(n.midi), dur, at, 0.7);
      }
    }
    Tone.getDraw().schedule(() => this.onStep(step), time);
  }

  /** Roll a chord from the bottom up, then let it ring. */
  async playChord(midis: number[]) {
    await this.init();
    const now = Tone.now();
    [...midis].sort((a, b) => a - b).forEach((m, i) => {
      if (this.sampled) this.lead.triggerAttackRelease(hz(m), 2.2, now + i * 0.06, 0.5);
      else this.synthLead.triggerAttackRelease(hz(m), 1.8, now + i * 0.07, 0.55);
    });
  }

  /** Play one note (sounding MIDI) so the player can hear what a dot/key/fingering sounds like. */
  async playNote(midi: number, seconds = 0.9) {
    await this.init();
    if (this.sampled) this.lead.triggerAttackRelease(hz(midi), seconds, undefined, 0.65);
    else this.synthLead.triggerAttackRelease(hz(midi), seconds, undefined, 0.8);
  }

  /** Start loading samples early (after the first tap anywhere) so they're ready when Play is pressed. */
  async warmUp() {
    await this.init();
  }
}
