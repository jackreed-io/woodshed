import { humanize, Player, roll } from './human';
import * as Tone from 'tone';
import { Chart, StyleId } from '../theory/chart';
import { LineNote } from '../theory/melody';
import { Groove, grooveStep, grooveSwing } from './grooves';
import { StepEvents } from './patterns';
import { Strum } from './guitarComp';
import { loadSet, SampleSet } from './samples';

/** Who plays the player's own line and the notes they tap. */
export type LeadVoice = 'clarinet' | 'flute' | 'alto-sax' | 'tenor-sax' | 'trumpet' | 'fiddle' | 'guitar' | 'bass' | 'piano';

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
  /** A groove from grooves.ts, in place of the plain feel. */
  groove?: Groove;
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
  /** When set, a guitar plays the chords instead of the piano: what to strum on each 8th-note step. */
  guitar?: ((step: number, ev: StepEvents, between: boolean) => Strum | null) | null;
  /** Volume of each part, 0–1.5 (1 = normal). */
  levels?: Levels;
  /** 0 = plays like a computer, 1 = loose and human (see human.ts). */
  human?: number;
}

export interface Levels {
  drums: number;
  bass: number;
  keys: number;
  lead: number;
}
/** The line sits a little under the band, so the chords can be heard round it. */
export const DEFAULT_LEVELS: Levels = { drums: 1, bass: 1, keys: 1, lead: 0.6 };

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

const loud = (v: number) => Math.max(0.05, Math.min(1, v));

/**
 * The built-in backing band: a sampled grand piano (Salamander), upright bass
 * and acoustic drum kit, in a small room, with a clarinet, guitar, bass or
 * piano on the player's line. Play waits for the recordings. A synth stands in
 * only for a part whose recordings can't be loaded at all.
 */
/** How each lead instrument sits against the band. */
const LEAD_SOUND: Record<LeadVoice, { release: number; volume: number; attack?: number }> = {
  clarinet: { release: 0.12, volume: -11, attack: 0.015 },
  flute: { release: 0.14, volume: -10, attack: 0.02 },
  'alto-sax': { release: 0.12, volume: -12, attack: 0.012 },
  'tenor-sax': { release: 0.12, volume: -11, attack: 0.012 },
  trumpet: { release: 0.12, volume: -13, attack: 0.012 },
  fiddle: { release: 0.14, volume: -13, attack: 0.02 },
  guitar: { release: 0.35, volume: -10 },
  bass: { release: 0.3, volume: 5 },
  piano: { release: 0.8, volume: 1 },
};

/** Only one band plays at a time (they share Tone's transport). */
let activeBand: Band | null = null;

export class Band {
  /** Called when another band takes over the transport. */
  onExternalStop?: () => void;
  private ready = false;
  /** Which recordings are in (each part stands on its own). */
  private has: Partial<Record<SampleSet, boolean>> = { piano: false, bass: false, drums: false, clarinet: false, guitar: false, flute: false, 'alto-sax': false, 'tenor-sax': false, trumpet: false, fiddle: false };
  private voice: LeadVoice = 'piano';
  private leads: Partial<Record<LeadVoice, Tone.Sampler>> = {};
  private leadBus!: Tone.Gain;
  private bassOut!: Tone.Filter;
  private loading: Promise<void> | null = null;
  private piano!: Tone.Sampler;
  private rhythmGuitar?: Tone.Sampler;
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
  private startTurn = 0;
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
    this.leadBus = leadBus;
    this.bassOut = new Tone.Filter({ frequency: 1800, type: 'lowpass', rolloff: -12 }).connect(bassBus);
    this.buses = { drums: drumBus, bass: bassBus, keys: pianoBus, lead: leadBus };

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
    // for checking in tests that real instruments are playing
    (window as unknown as { __woodshedBand?: unknown }).__woodshedBand = { real: () => this.usingSamples, voice: () => this.voice, out };
  }

  /** True once the band is playing recorded instruments (nothing left on a stand-in synth). */
  get usingSamples() {
    return this.has.piano && this.has.bass && this.has.drums && !!this.leads[this.voice];
  }

  /** Choose who plays the player's line: their own instrument. */
  setLead(voice: LeadVoice) {
    this.voice = voice;
    void loadSet(voice).catch(() => undefined);
    if (this.ready) void this.load();
  }

  /** The recordings into the players: whatever isn't in yet. Never throws; a part that can't be loaded is tried again next time. */
  private load(): Promise<void> {
    if (this.usingSamples) return Promise.resolve();
    if (this.loading) return this.loading;
    const put = async (set: SampleSet, use: (urls: Record<string, AudioBuffer>) => void) => {
      try {
        const urls = await loadSet(set);
        use(urls);
        this.has[set] = true;
      } catch {
        /* the stand-in synth covers this part for now */
      }
    };
    const jobs: Promise<void>[] = [];
    if (!this.has.piano) jobs.push(put('piano', (urls) => (this.piano = new Tone.Sampler({ urls, release: 1.2, volume: -9 }).connect(this.buses!.keys))));
    if (!this.has.bass) jobs.push(put('bass', (urls) => (this.upright = new Tone.Sampler({ urls, release: 0.3, volume: 2 }).connect(this.bassOut))));
    if (!this.has.drums) jobs.push(put('drums', (urls) => (this.kit = new Tone.Sampler({ urls, release: 0.5, volume: -4 }).connect(this.buses!.drums))));
    for (const v of new Set<LeadVoice>([this.voice, 'piano'])) jobs.push(this.loadLead(v));
    this.loading = Promise.all(jobs).then(() => {
      this.loading = null;
    });
    return this.loading;
  }
  private async loadLead(v: LeadVoice) {
    if (this.leads[v]) return;
    try {
      const urls = await loadSet(v);
      this.leads[v] ??= new Tone.Sampler({ urls, ...LEAD_SOUND[v] }).connect(this.leadBus);
      if (v === 'guitar') this.rhythmGuitar ??= new Tone.Sampler({ urls, release: 0.5, volume: -16 }).connect(this.buses!.keys);
    } catch {
      /* tried again next time */
    }
  }
  /** The recorded instrument for a line, falling back to the recorded piano before any synth. */
  private leadFor(v: LeadVoice) {
    return this.leads[v] ?? this.leads.piano;
  }
  /** Real instruments, or a wait of a few seconds for them, so a slow connection still gets a sound. */
  private async instruments() {
    await this.init();
    if (this.usingSamples) return;
    await Promise.race([this.load(), new Promise<void>((r) => setTimeout(r, 12000))]);
  }

  async start(fromBar = 0) {
    const turn = ++this.startTurn;
    await this.instruments();
    if (turn !== this.startTurn) return; // stopped, or started again, while the instruments were loading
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
    this.startTurn++;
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
      this.piano?.releaseAll();
      this.rhythmGuitar?.releaseAll();
      Object.values(this.leads).forEach((l) => l?.releaseAll());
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
    const own = st.groove && st.chart.beatsPerBar === 4 ? grooveSwing(st.groove) : undefined;
    transport.swing = own ?? (st.style === 'swing' ? swingAt : st.style === 'ballad' ? 0.4 : st.style === 'shuffle' ? 0.62 : 0);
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
    // a step already on its way to the screen when the band stops must not move the music
    const turn = this.startTurn;
    const beatSec = 60 / st.tempo;
    const onBeat = ((step % 2) + 2) % 2 === 0;
    const stepsPerBar = st.chart.beatsPerBar * 2;

    if (step < 0) {
      // Count-in: hi-hat on every beat (click if samples aren't ready).
      if (onBeat) {
        if (this.has.drums) this.kit.triggerAttackRelease('Db2', 0.2, time, step === -stepsPerBar ? 0.9 : 0.65); // stick count-in
        else this.click.triggerAttackRelease(step === -stepsPerBar ? 1760 : 1320, 0.03, time);
      }
      Tone.getDraw().schedule(() => this.startTurn === turn && this.onStep(step), time);
      return;
    }

    const { now: ev, more } = grooveStep(st.chart, st.groove, st.style, step);
    const feel = st.human ?? 0.5;
    if (st.comp) {
      ev.chord = st.comp(step) ?? undefined;
      if (more) more.ev.chord = undefined;
    }
    if (this.buses && st.levels) {
      this.buses.drums.gain.value = st.levels.drums;
      this.buses.bass.gain.value = st.levels.bass;
      this.buses.keys.gain.value = st.levels.keys;
      this.buses.lead.gain.value = st.levels.lead;
    }
    if (st.mix.click && onBeat) {
      const downbeat = step % stepsPerBar === 0;
      if (this.has.drums) this.kit.triggerAttackRelease('Db2', 0.2, time, downbeat ? 1 : 0.55);
      else this.click.triggerAttackRelease(downbeat ? 1760 : 1320, 0.03, time, downbeat ? 0.9 : 0.5);
    }

    this.playEvents(ev, time, step, st);
    if (more) this.playEvents(more.ev, time + more.at * beatSec, step, st, true);

    if (st.mix.melody) {
      for (const n of this.lineAt(step, st)) {
        const offset = (n.start * 2 - Math.floor(n.start * 2 + 1e-6)) / 2;
        const dur = Math.max(0.08, n.beats * beatSec * 0.95);
        const played = humanize('lead', feel, step);
        const at = Math.max(Tone.now(), time + offset * beatSec + played.dt);
        const lead = this.leadFor(this.voice);
        if (lead) lead.triggerAttackRelease(hz(n.midi), dur, at, loud(0.6 * played.v));
        else this.synthLead.triggerAttackRelease(hz(n.midi), dur, at, 0.7);
      }
    }
    Tone.getDraw().schedule(() => this.startTurn === turn && this.onStep(step), time);
  }

  /** Drums, bass and chords for one moment. `between` is a note in the gap after an eighth-note step. */
  private playEvents(ev: StepEvents, time: number, step: number, st: BandState, between = false) {
    const beatSec = 60 / st.tempo;
    const feel = st.human ?? 0.5;
    const by = (p: Player, vel: number): [number, number] => {
      const { dt, v } = humanize(p, feel, step);
      return [Math.max(Tone.now(), time + dt), loud(vel * v)];
    };
    if (st.mix.drums) {
      if (this.has.drums) {
        if (ev.kick) this.kit.triggerAttackRelease('C2', 0.4, ...by('drum', ev.kick));
        if (ev.snare) this.kit.triggerAttackRelease('D2', 0.4, ...by('drum', ev.snare));
        if (ev.stick) this.kit.triggerAttackRelease('Db2', 0.2, ...by('drum', ev.stick));
        if (ev.hat) this.kit.triggerAttackRelease('Gb2', 0.15, ...by('cymbal', ev.hat));
        if (ev.hatOpen) this.kit.triggerAttackRelease('Bb2', 0.3, ...by('cymbal', ev.hatOpen));
        if (ev.hatFoot) this.kit.triggerAttackRelease('Ab2', 0.15, ...by('cymbal', ev.hatFoot));
        if (ev.ride) this.kit.triggerAttackRelease('Eb3', 1.6, ...by('cymbal', ev.ride * 0.75));
        if (ev.crash) this.kit.triggerAttackRelease('Db3', 2.5, time, ev.crash);
      } else {
        if (ev.kick) this.synthKick.triggerAttackRelease(50, 0.2, time, ev.kick);
        if (ev.snare || ev.hat || ev.hatFoot || ev.ride || ev.stick) this.synthNoise.triggerAttackRelease(0.05, time, ev.snare ?? ev.hat ?? ev.hatFoot ?? ev.stick ?? (ev.ride ?? 0.3) * 0.6);
      }
    }

    if (st.mix.bass && ev.bass) {
      const dur = ev.bass.beats * beatSec;
      const [at, vel] = by('bass', ev.bass.velocity ?? 0.8);
      if (this.has.bass) this.upright.triggerAttackRelease(hz(ev.bass.midi), dur, at, vel);
      else this.synthBass.triggerAttackRelease(hz(ev.bass.midi), dur, time, vel);
    }

    if (st.mix.keys && st.guitar && this.rhythmGuitar) {
      const hit = st.guitar(step, ev, between);
      // low string to high, as a pick crosses them
      if (hit) {
        const [at, vel] = by('keys', hit.velocity);
        hit.midis.forEach((m, i) => this.rhythmGuitar!.triggerAttackRelease(hz(m), hit.beats * beatSec, at + i * (0.008 + roll(feel)), vel));
      }
    } else if (st.mix.keys && ev.chord) {
      const dur = ev.chord.beats * beatSec;
      const vel = ev.chord.velocity ?? 0.45;
      if (this.has.piano) {
        // Roll the chord very slightly, bottom to top, like a hand landing on the keys.
        const [at, touch] = by('keys', vel);
        [...ev.chord.midis].sort((a, b) => a - b).forEach((m, i) => this.piano.triggerAttackRelease(hz(m), dur, at + i * roll(feel), touch));
      } else this.synthKeys.triggerAttackRelease(ev.chord.midis.map(hz), dur, time, vel);
    }
  }

  /** Roll a chord from the bottom up, then let it ring. */
  async playChord(midis: number[], voice: LeadVoice = 'piano') {
    await this.instruments();
    await this.loadLead(voice);
    const lead = this.leadFor(voice);
    const now = Tone.now();
    [...midis].sort((a, b) => a - b).forEach((m, i) => {
      if (lead) lead.triggerAttackRelease(hz(m), 2.2, now + i * 0.06, 0.5);
      else this.synthLead.triggerAttackRelease(hz(m), 1.8, now + i * 0.07, 0.55);
    });
  }

  /** Play one note (sounding MIDI) so the player can hear what a dot/key/fingering sounds like. */
  async playNote(midi: number, seconds = 0.9) {
    await this.instruments();
    const lead = this.leadFor(this.voice);
    if (lead) lead.triggerAttackRelease(hz(midi), seconds, undefined, 0.65);
    else this.synthLead.triggerAttackRelease(hz(midi), seconds, undefined, 0.8);
  }

  /** Get the players ready after the first tap anywhere, so Play starts straight away. */
  async warmUp() {
    await this.instruments();
  }
}
