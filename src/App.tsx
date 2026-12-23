import { rememberRemoved } from './state/listenBundle';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Band, BandState, LeadVoice } from './audio/band';
import { preload } from './audio/samples';
import { ChartEditor } from './components/ChartEditor';
import { ChartGrid } from './components/ChartGrid';
import { DrillBar } from './components/DrillBar';
import { Fretboard } from './components/Fretboard';
import { Keyboard } from './components/Keyboard';
import { SheetMusic } from './components/SheetMusic';
import { VoicingsPanel } from './components/VoicingsPanel';
import { SubsPanel } from './components/SubsPanel';
import { JamRoom } from './components/JamRoom';
import { JamTab } from './components/JamTab';
import { NightJam } from './components/NightJam';
import { SongMenu } from './components/SongMenu';
import { ReadingLane } from './components/ReadingLane';
import { ShareSheet, SongPicker } from './components/SongPicker';
import { Pic, PicName, Tile, Tiles } from './components/Pics';
import { importSongs, library, playedSong, starSong, useLibrary } from './state/libraryStore';
import { readShare, shareCode, Shared } from './theory/library';
import { LoopChart } from './components/LoopChart';
import { ChangesMenu } from './components/ChangesMenu';
import { TodayStrip } from './components/Today';
import { Logo } from './components/Logo';
import { Coach } from './components/Coach';
import { practiceActive } from './state/practiceStore';
import { practiceLabel } from './theory/practiceLog';
import { BandMenu } from './components/BandMenu';
import { Fold } from './components/Fold';
import { ScaleWarmup } from './components/ScaleWarmup';
import { echoLine } from './theory/echo';
import { buildSession, dayNumber, Routine, routineSteps } from './theory/session';
import { jazzUp, JazzLevel } from './theory/jazzup';
import { CompFn, NightKeys } from './components/NightKeys';
import { SubId, reharmoniseSome, reharmLevel } from './theory/subs';
import { nearestShift, sliceChart, transposeChart } from './theory/arrange';
import { InstrumentPanel } from './components/InstrumentPanel';
import { Player } from './components/Player';
import { PRESETS } from './data/presets';
import { sightById, sightLevels, sightPieceOf, sightReading } from './theory/sightread';
import { changesChart, changesOf, nextInRotation } from './theory/changes';
import { InstrumentId, INSTRUMENT_ORDER, INSTRUMENTS, registerOf, ClarinetReads, instrumentDef } from './instruments/defs';
import { writtenContext } from './instruments/transpose';
import { locate, nextChange, parseChart, StyleId } from './theory/chart';
import { buildExercise, LINE_KINDS, LineKind } from './theory/exercises';
import { parseChord } from './theory/chords';
import { buildDrill } from './theory/drills';
import { pianoFingering } from './theory/fingering';
import { LineNote, noteAt } from './theory/melody';
import { Key, keyLabel, keyShort, mod12, pretty, transposeKey } from './theory/keys';
import { keyCentres } from './theory/keycentres';
import { buildToneSet, LayerId, LAYERS, Role, ROLE_LABELS } from './theory/layers';
import { Settings, useSettings, DEFAULT_SETTINGS } from './state/settings';
import { deleteSong, getSong, ListenSong } from './state/listenStore';
import { ListenTab } from './components/ListenTab';
import { ListenPlayer } from './components/ListenPlayer';
import type { PartId } from './instruments/parts';
import { ROLE_COLORS } from './theme';

interface Position {
  bar: number;
  span: number;
  beatInBar: number;
  /** Beats left in the count-in, or null. */
  countIn: number | null;
}

const LEGEND: Role[] = ['root', 'third', 'fifth', 'seventh', 'extension', 'blue', 'tonic'];

export function App() {
  const [settings, update] = useSettings();
  const parsed = useMemo(() => parseChart(settings.chartText), [settings.chartText]);
  // The song as it is played: in the chosen key, and only the looped bars if a loop is set. Drills are left alone.
  const arranged = useMemo(() => {
    if (settings.isDrill) return parsed.chart;
    const inKey = transposeChart(parsed.chart, settings.keyShift);
    return settings.loop ? sliceChart(inKey, settings.loop[0], settings.loop[1]) : inKey;
  }, [parsed.chart, settings.keyShift, settings.loop, settings.isDrill]);
  const looping = !settings.isDrill && settings.loop !== null && arranged.bars.length < parsed.chart.bars.length;
  // The band can jazz up plain changes (richer chords, turnarounds) before any hand-picked reharmonisation.
  const jazz: JazzLevel = settings.jazz === 1 || settings.jazz === 2 ? settings.jazz : 0;
  const jazzed = useMemo(() => (settings.isDrill ? arranged : jazzUp(arranged, jazz)), [arranged, jazz, settings.isDrill]);
  const reharm = useMemo(() => reharmoniseSome(jazzed, settings.subs, settings.reharmEvery), [jazzed, settings.subs, settings.reharmEvery]);
  const chart = reharm.chart;
  // Key centres (ii–V–I's, key changes): of the chart as played, for the Songs chart, and of the whole song, for the loop charts.
  const chartKeys = useMemo(() => (settings.keyColours && !settings.isDrill ? keyCentres(chart) : null), [chart, settings.keyColours, settings.isDrill]);
  const songKeys = useMemo(() => (settings.keyColours && !settings.isDrill ? keyCentres(parsed.chart) : null), [parsed.chart, settings.keyColours, settings.isDrill]);
  const tempo = settings.tempo ?? chart.tempo;
  const style: StyleId = settings.style ?? chart.style;

  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState<Position>({ bar: 0, span: 0, beatInBar: 0, countIn: null });
  const [editing, setEditing] = useState(false);
  const [songSheet, setSongSheet] = useState(false);
  const [tool, setTool] = useState<'song' | 'band' | 'chart' | null>(null);
  const [sharing, setSharing] = useState(false);
  const lib = useLibrary();

  // The scrolling player is written for the first instrument that is switched on.
  const reads: ClarinetReads = settings.clarinetReads === 'c' ? 'c' : 'bb';
  const lead = instrumentDef(settings.instruments[0] ?? 'clarinet', reads);
  // Sight-reading pieces are worded for the way this player reads: a B♭ part, or concert pitch.
  const sightWords = lead.transpose % 12 === 0 ? 'c' : 'bb';
  const sightList = sightReading(sightWords);
  const leadRegister = registerOf(lead, settings.registers[lead.id]);
  const hasMelody = chart.melody.length > 0;
  const lineKind: LineKind = settings.lineKind === 'melody' && !hasMelody ? 'arpeggio' : settings.lineKind;
  const line = useMemo(
    () => (lineKind === 'melody' ? chart.melody : buildExercise(chart, chart.key, lineKind, leadRegister.low - lead.transpose)),
    [chart, lineKind, leadRegister.low, lead.transpose],
  );
  // ── Piano: hands and fingering ──────────────────────────────────────
  const isPiano = lead.view === 'keyboard';
  const hands = isPiano ? settings.hands : 'right';
  /** Left hand: in a drill, the same notes an octave lower; in a tune, the root of each chord. */
  const leftLine = useMemo<LineNote[]>(() => {
    if (!isPiano) return [];
    if (settings.isDrill) return line.map((n) => ({ ...n, midi: n.midi - 12 }));
    return chart.bars.flatMap((bar, b) =>
      bar.spans.flatMap((sp) => {
        const c = sp.symbol ? parseChord(sp.symbol) : null;
        return c ? [{ start: b * chart.beatsPerBar + sp.start, beats: sp.beats, midi: 43 + mod12(c.rootPc - 43) }] : [];
      }),
    );
  }, [isPiano, settings.isDrill, line, chart]);
  const showFingers = isPiano && settings.pianoFingers;
  const rightFingers = useMemo(() => (showFingers ? pianoFingering(line.map((n) => n.midi), 'R') : undefined), [showFingers, line]);
  const leftFingers = useMemo(() => (showFingers ? pianoFingering(leftLine.map((n) => n.midi), 'L') : undefined), [showFingers, leftLine]);
  const laneLine = hands === 'left' ? leftLine : line;
  const laneFingers = hands === 'left' ? leftFingers : rightFingers;
  const bandLine = useMemo(() => (hands === 'both' ? [...line, ...leftLine].sort((a, b) => a.start - b.start) : laneLine), [hands, line, leftLine, laneLine]);

  const [lineIdx, setLineIdx] = useState(-1);
  const lineNote = lineIdx >= 0 && lineIdx < laneLine.length ? laneLine[lineIdx].midi : null;
  const [stage, setStage] = useState(false);
  // the window's shape, for the full-screen view (an iPad turned on its side gets one wide line of music)
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  // The audio callbacks read the latest state through this ref.
  // ── Night Keys: the piano voicing highway ─────────────────────────────
  const [night, setNight] = useState(false);
  const [jamRoom, setJamRoom] = useState(false);
  // a recording open in Listen (full screen)
  const [listening, setListening] = useState<ListenSong | null>(null);
  // Keyboard players get Night Keys; clarinet, guitar and bass get the jam road.
  const nightKeys = night && lead.view === 'keyboard';
  const nightComp = useRef<CompFn | null>(null);
  const nightLine = useMemo(() => (chart.melody.length ? chart.melody : buildExercise(chart, chart.key, 'guide', 60)), [chart]);
  const nightFingers = useMemo(() => pianoFingering(nightLine.map((n) => n.midi), 'R'), [nightLine]);

  // On the jam road, "Play the tune" shows the written melody; the band plays that same line when asked to.
  const jamTune = night && !nightKeys && settings.night.jam.play === 'tune';
  // Echo: the band plays the calls; the answers are yours
  const jamEcho = night && !nightKeys && lead.view !== 'fretboard' && settings.night.jam.play === 'echo';
  const echo = useMemo(() => (jamEcho ? echoLine(chart, settings.night.jam.echoLevel ?? 1, leadRegister.low - lead.transpose, leadRegister.high - lead.transpose) : undefined), [jamEcho, chart, settings.night.jam.echoLevel, leadRegister.low, leadRegister.high, lead.transpose]);
  const echoCalls = useMemo(() => (echo ? echo.filter((n) => n.role === 'call').map((n) => ({ start: n.start, beats: n.beats, midi: n.midi })) : []), [echo]);
  const bandState = (): BandState => ({
    chart,
    style,
    tempo,
    mix: nightKeys ? { ...settings.mix, keys: true } : jamTune ? { ...settings.mix, melody: settings.night.jam.hear } : jamEcho ? { ...settings.mix, melody: true } : settings.mix,
    countIn: settings.countIn,
    line: nightKeys || jamTune ? nightLine : jamEcho ? echoCalls : bandLine,
    comp: nightKeys ? (step) => nightComp.current?.(step) ?? null : null,
    levels: settings.levels,
  });
  const live = useRef<BandState>(bandState());
  live.current = bandState();

  const setBeat = useCallback((beat: number) => {
    const c = live.current.chart;
    const at = locate(c, beat);
    setPos((p) =>
      p.bar === at.barIndex && p.span === at.spanIndex && Math.abs(p.beatInBar - at.beatInBar) < 0.01 && p.countIn === null
        ? p
        : { bar: at.barIndex, span: at.spanIndex, beatInBar: at.beatInBar, countIn: null },
    );
  }, []);

  // Practice, the way iReal Pro does it: every time round the tune it can speed up and change key, and it can stop after a set number of times.
  const eachStep = useRef<(step: number) => void>(() => undefined);
  eachStep.current = (step) => {
    const steps = chart.bars.length * chart.beatsPerBar * 2;
    if (step < 0 || steps <= 0) return;
    if (settings.choruses > 0 && step === settings.choruses * steps) {
      // the downbeat that was just played is the last note: a clean ending
      bandRef.current?.stop();
      setPlaying(false);
      if (settings.session) window.setTimeout(() => sessionNext.current(), 0);
      return;
    }
    // One eighth-note before the top, so the band's next bar is already in the new key and tempo.
    if ((step + 1) % steps === 0 && !(settings.choruses > 0 && step + 1 === settings.choruses * steps)) {
      const { tempoStep, keyStep, nextVersion } = settings.practice;
      const lab = nextVersion && !settings.isDrill ? changesOf(settings.chartText) : undefined;
      const nextId = lab ? nextInRotation(lab.progression, lab.variation.id, lastLabSub.current, settings.practice.rotation ?? {}) : undefined;
      if (lab && lab.variation.id !== 'plain') lastLabSub.current = lab.variation.id;
      const nextLab = lab && nextId !== lab.variation.id ? lab.progression.variations.find((v) => v.id === nextId) : undefined;
      if (tempoStep || (keyStep && !settings.isDrill) || nextLab)
        update({
          ...(tempoStep ? { tempo: Math.min(320, tempo + tempoStep) } : {}),
          ...(keyStep && !settings.isDrill ? { keyShift: nearestShift(settings.keyShift + keyStep) } : {}),
          ...(nextLab && lab ? { chartText: changesChart(lab.progression.id, nextLab.id, 'C', parsed.chart.tempo) } : {}),
        });
    }
  };

  const sessionNext = useRef<() => void>(() => undefined);
  /** The changes lab's last substitution played, so a plain round in between doesn't lose the place. */
  const lastLabSub = useRef<string | undefined>(undefined);
  const bandRef = useRef<Band | null>(null);
  if (!bandRef.current) {
    bandRef.current = new Band(
      () => live.current,
      (step) => {
        if (step < 0) setPos((p) => ({ ...p, countIn: Math.ceil(-step / 2) }));
        else setBeat(step / 2);
        eachStep.current(step);
      },
    );
  }
  const band = bandRef.current;
  band.onExternalStop = () => setPlaying(false);

  useEffect(() => {
    if (playing && settings.source === 'band') band.applyFeel();
  }, [band, playing, settings.source, tempo, style]);

  // A different chart: stop and go back to the top. (Except one version of a changes-lab progression
  // swapped for another: same bars, so the band plays straight on into the new chords.)
  const lastText = useRef(settings.chartText);
  useEffect(() => {
    const was = changesOf(lastText.current);
    const now = changesOf(settings.chartText);
    lastText.current = settings.chartText;
    if (was && now && was.progression.id === now.progression.id) return;
    band.stop();
    setPlaying(false);
    setPos({ bar: 0, span: 0, beatInBar: 0, countIn: null });
  }, [band, settings.chartText, settings.loop]);

  useEffect(() => () => band.stop(), [band]);

  // Today's session: when a step ends, the next one starts by itself after a breath.
  const [startTick, setStartTick] = useState(0);
  useEffect(() => {
    if (!startTick) return;
    // a moment to breathe, then the next step starts by itself
    const t = window.setTimeout(async () => {
      setPos({ bar: 0, span: 0, beatInBar: 0, countIn: null });
      setPlaying(true);
      try {
        await band.start(0);
      } catch {
        setPlaying(false);
      }
    }, 1800);
    return () => window.clearTimeout(t);
  }, [startTick, band]);

  // Start loading the recorded instruments at once; the first tap anywhere gets them ready to play.
  useEffect(() => {
    preload();
    const warm = () => void band.warmUp().catch(() => undefined);
    window.addEventListener('pointerdown', warm, { once: true });
    return () => window.removeEventListener('pointerdown', warm);
  }, [band]);

  // The player's line, and the notes they tap, sound like their own instrument.
  const voice: LeadVoice = lead.id === 'clarinet' || lead.id === 'guitar' || lead.id === 'bass' ? lead.id : 'piano';
  useEffect(() => band.setLead(voice), [band, voice]);

  const togglePlay = async () => {
    if (playing) {
      band.stop();
      setPlaying(false);
      setPos((p) => ({ ...p, countIn: null }));
    } else {
      setPlaying(true);
      try {
        await band.start(pos.bar);
      } catch {
        setPlaying(false);
      }
    }
  };

  /** Stop and go back to the top (the play button pauses: it carries on from the bar it stopped in). */
  const stopPlay = () => {
    band.stop();
    setPlaying(false);
    setPos({ bar: 0, span: 0, beatInBar: 0, countIn: null });
  };

  const selectSpan = (bar: number, span: number) => {
    if (playing) band.seekBar(bar);
    setPos({ bar, span: playing ? 0 : span, beatInBar: playing ? 0 : chart.bars[bar].spans[span].start, countIn: null });
  };

  const step = (dir: 1 | -1) => {
    let { bar, span } = pos;
    span += dir;
    if (span < 0) {
      bar = (bar - 1 + chart.bars.length) % chart.bars.length;
      span = chart.bars[bar].spans.length - 1;
    } else if (span >= chart.bars[bar].spans.length) {
      bar = (bar + 1) % chart.bars.length;
      span = 0;
    }
    selectSpan(bar, span);
  };

  const safeBar = Math.min(pos.bar, chart.bars.length - 1);
  /** The bar playing now, counted in the whole song (the loop starts somewhere inside it). */
  const songBar = safeBar + (settings.loop ? Math.max(0, Math.min(settings.loop[0], settings.loop[1])) : 0);
  // Smooth beat position for the scrolling player, whichever clock is running.
  const beatSource = useRef<() => number>(() => 0);
  /** While paused, a drag on a night road moves the music: the beat it has been dragged to. */
  const scrubBeat = useRef<number | null>(null);
  beatSource.current = () => {
    if (!playing && scrubBeat.current !== null) return scrubBeat.current;
    const fromBand = band.currentBeat();
    return fromBand ?? pos.bar * chart.beatsPerBar + pos.beatInBar;
  };
  const getBeat = useCallback(() => beatSource.current(), []);
  /** Paused: drag the music to a beat (wrapped into the song or loop); let go and it stays there. */
  const scrubTo = (beat: number, done: boolean) => {
    const total = chart.bars.length * chart.beatsPerBar;
    const b = ((beat % total) + total) % total;
    scrubBeat.current = b;
    if (!done) return;
    const bar = Math.min(chart.bars.length - 1, Math.floor(b / chart.beatsPerBar + 1e-9));
    const inBar = b - bar * chart.beatsPerBar;
    const spans = chart.bars[bar].spans;
    let span = 0;
    spans.forEach((sp, i) => {
      if (sp.start <= inBar + 1e-9) span = i;
    });
    scrubBeat.current = null;
    setPos({ bar, span, beatInBar: inBar, countIn: null });
  };
  const safeSpan = Math.min(pos.span, chart.bars[safeBar].spans.length - 1);
  const current = chart.bars[safeBar].spans[safeSpan];
  const upcoming = useMemo(() => nextChange(chart, safeBar, safeSpan), [chart, safeBar, safeSpan]);

  const transposer = settings.instruments.map((id) => instrumentDef(id, reads)).find((d) => d.transpose % 12 !== 0);
  const showWritten = settings.chartPitch === 'written' && !!transposer;
  const display = useCallback(
    (symbol: string, barIndex?: number) => {
      const key = chart.bars[Math.min(barIndex ?? safeBar, chart.bars.length - 1)].key;
      return showWritten && transposer ? (writtenContext(transposer, key, symbol).symbol ?? symbol) : symbol;
    },
    [showWritten, transposer, chart, safeBar],
  );
  const barKey = chart.bars[safeBar].key;
  const shownKey = showWritten && transposer ? writtenContext(transposer, barKey, null).key : barKey;

  const toggleLayer = (id: LayerId) =>
    update({ layers: settings.layers.includes(id) ? settings.layers.filter((l) => l !== id) : [...settings.layers, id] });
  const toggleInstrument = (id: InstrumentId) => {
    const next = settings.instruments.includes(id) ? settings.instruments.filter((i) => i !== id) : [...settings.instruments, id];
    update({ instruments: INSTRUMENT_ORDER.filter((i) => next.includes(i)) });
  };
  const onHearChord = useCallback((midis: number[]) => void (midis.length === 1 ? band.playNote(midis[0]) : band.playChord(midis, latest.current.tab === 'harmony' ? latest.current.voicingTab : voice === 'guitar' ? 'guitar' : 'piano')), [band, voice]);
  const onPanelScale = useCallback((fingerScale: number) => update({ fingerScale }), [update]);
  const onPlayNote = useCallback((midi: number) => void band.playNote(midi), [band]);
  // Stable callbacks so instrument panels only re-render when their chord changes.
  const latest = useRef(settings);
  latest.current = settings;
  const onRegister = useCallback((id: InstrumentId, reg: string) => update({ registers: { ...latest.current.registers, [id]: reg } }), [update]);
  const onFocusFret = useCallback((id: InstrumentId, fret: number | null) => update({ focusFret: { ...latest.current.focusFret, [id]: fret } }), [update]);
  const loadChart = (text: string, how: Partial<Settings> = {}) => update({ session: null, choruses: settings.session ? 0 : settings.choruses, chartText: text, tempo: null, style: null, barOneAt: 0, isDrill: false, keyShift: 0, loop: null, ...how });
  /** A set-up another player shared: the song (kept in My songs unless it is a built-in one), its key, tempo and loop. */
  const loadShared = (sh: Shared) => {
    const known = PRESETS.find((x) => x.text === sh.text)?.id;
    const id = known ?? importSongs([{ title: parseChart(sh.text).chart.title, text: sh.text, from: 'share' }]).ids[0];
    const bars = parseChart(sh.text).chart.bars.length;
    const loop = sh.loop && Math.max(...sh.loop) < bars ? sh.loop : null;
    loadChart(sh.text, { keyShift: sh.keyShift, tempo: sh.tempo, loop, tab: 'play' });
    if (id) playedSong(id);
  };
  // A link that ends #s=<share code> opens that set-up (then the code is taken out of the address).
  useEffect(() => {
    if (!location.hash.startsWith('#s=')) return;
    const sh = readShare(location.hash);
    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch {
      /* the address stays as it is */
    }
    if (sh) loadShared(sh);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Drills: a generated chart for the lead instrument ─────────────────
  const drillInstrument = useMemo(
    () => ({ transpose: lead.transpose, low: leadRegister.low, high: leadRegister.high, top: Math.max(...lead.registers.map((r) => r.high)), bottom: Math.min(...lead.registers.map((r) => r.low)) }),
    [lead, leadRegister],
  );
  const drillText = useMemo(() => buildDrill(settings.drill, drillInstrument), [settings.drill, drillInstrument]);
  useEffect(() => {
    // While a drill is loaded, changing its options (or the instrument/register) rebuilds it.
    if (settings.isDrill && drillText !== settings.chartText) update({ chartText: drillText, tempo: null, style: null });
  }, [settings.isDrill, settings.chartText, drillText, update]);
  const startDrill = () =>
    update({ songText: settings.isDrill ? settings.songText : settings.chartText, chartText: drillText, tempo: null, style: null, barOneAt: 0, isDrill: true, lineKind: 'melody', source: 'band' });

  // ── Navigation ───────────────────────────────────────────────────────
  const [picking, setPicking] = useState(false);
  const goTab = (tab: Settings['tab']) => {
    band.stop();
    setPlaying(false);
    if (tab === 'practice' && !settings.isDrill) {
      startDrill();
      update({ tab });
    } else if (tab !== 'practice' && settings.isDrill) {
      update({ tab, chartText: settings.songText || PRESETS[0].text, isDrill: false, tempo: null, style: null });
    } else update({ tab });
    window.scrollTo({ top: 0 });
  };
  const chooseInstrument = (id: InstrumentId, readsAs?: ClarinetReads) => {
    update({ instruments: [id, ...settings.instruments.filter((i) => i !== id)].slice(0, 1), chosen: true, voicingTab: id === 'guitar' ? 'guitar' : 'piano', ...(readsAs ? { clarinetReads: readsAs } : {}) });
    setPicking(false);
  };

  // ── Full-screen practice view ─────────────────────────────────────────
  const enterStage = () => {
    setStage(true);
    try {
      void document.documentElement.requestFullscreen?.().catch(() => undefined);
    } catch {
      /* fullscreen not allowed here; the stage layout still fills the window */
    }
  };
  const enterNight = () => {
    if (settings.source !== 'band') update({ source: 'band' });
    setNight(true);
    try {
      void document.documentElement.requestFullscreen?.().catch(() => undefined);
    } catch {
      /* fine without */
    }
  };
  // the practice record: the clock runs while the band plays (not during the count-in)
  const practiceWhat = practiceLabel(parsed.chart.title, settings.isDrill);
  const counting = playing && pos.countIn === null;
  useEffect(() => {
    practiceActive('band', counting, practiceWhat, night);
    return () => practiceActive('band', false);
  }, [counting, practiceWhat, night]);
  const carryOn = (inNight: boolean) => {
    if (inNight) enterNight();
    else goTab('play');
    if (!playing) void togglePlay();
  };
  const leaveNight = () => {
    setNight(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  };
  const leaveStage = () => {
    setStage(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  };
  const keyHandler = useRef<(e: KeyboardEvent) => void>(() => undefined);
  keyHandler.current = (e) => {
    const tag = (e.target as HTMLElement | null)?.tagName ?? '';
    if (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(tag)) return;
    if (e.key === ' ') {
      e.preventDefault();
      void togglePlay();
    } else if (e.key === 'Escape' && stage && !document.fullscreenElement) leaveStage();
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyHandler.current(e);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  const beatNow = safeBar * chart.beatsPerBar + pos.beatInBar;
  const pianoMarks = useMemo(() => {
    if (!isPiano) return [];
    const total = chart.bars.length * chart.beatsPerBar;
    const out: { midi: number; finger?: number; hand: 'R' | 'L' }[] = [];
    if (hands !== 'left') {
      const i = lineIdx >= 0 && hands === 'right' ? lineIdx : noteAt(line, beatNow, total);
      if (i >= 0 && line[i]) out.push({ midi: line[i].midi, finger: rightFingers?.[i], hand: 'R' });
    }
    if (hands !== 'right') {
      const i = hands === 'left' && lineIdx >= 0 ? lineIdx : noteAt(leftLine, beatNow, total);
      if (i >= 0 && leftLine[i]) out.push({ midi: leftLine[i].midi, finger: leftFingers?.[i], hand: 'L' });
    }
    return out;
  }, [isPiano, hands, lineIdx, line, leftLine, rightFingers, leftFingers, beatNow, chart]);
  const leadCtx = writtenContext(lead, barKey, current.symbol);
  const leadTones = useMemo(
    () => buildToneSet({ chord: leadCtx.symbol ? parseChord(leadCtx.symbol) : null, key: leadCtx.key, layers: settings.layers }).tones,
    [leadCtx.symbol, leadCtx.key, settings.layers],
  );
  const presetId = PRESETS.find((p) => p.text === settings.chartText)?.id ?? sightPieceOf(settings.chartText)?.id ?? lib.songs.find((x) => x.text === settings.chartText)?.id ?? '';
  const beatDots = Array.from({ length: chart.beatsPerBar }, (_, i) => i);

  const TABS: { id: Settings['tab']; label: string; icon: PicName; hint: string }[] = [
    { id: 'play', label: 'Songs', icon: 'songs', hint: 'Play a song with the band: pick one, press play, see what to play' },
    { id: 'practice', label: 'Practice', icon: 'practice', hint: 'Warm-ups, scales, arpeggios and finger exercises' },
    { id: 'jam', label: 'Jam', icon: 'jamtab', hint: 'Learn to improvise, alone or with friends' },
    { id: 'listen', label: 'Recordings', icon: 'recordings', hint: 'Real recordings with their chords, key, parts and notes' },
    { id: 'harmony', label: 'Chords', icon: 'chords', hint: 'How to voice the chord playing now, and richer chords for the whole song' },
  ];

  if (!settings.chosen || picking) {
    return (
      <div className="app">
        <div className="welcome">
          <Logo big />
          <h1>{settings.chosen ? 'Switch instrument' : 'Welcome to Woodshed'}</h1>
          <p className="welcome-sub">What are you playing today?</p>
          <div className="inst-cards">
            {INSTRUMENT_ORDER.flatMap((id): { id: InstrumentId; r?: ClarinetReads }[] => (id === 'clarinet' ? [{ id, r: 'bb' }, { id, r: 'c' }] : [{ id }])).map(({ id, r }) => (
              <button key={`${id}${r ?? ''}`} className={`inst-card ic-${id}${r === 'c' ? ' ic-clarinet-c' : ''}${settings.chosen && lead.id === id && (!r || r === reads) ? ' on' : ''}`} onClick={() => chooseInstrument(id, r)}>
<span className="ic-glyph" aria-hidden="true">
                  <Pic name={({ clarinet: 'clarinet', guitar: 'guitar', bass: 'bassguitar', piano: 'keysinst' } as const)[id as 'clarinet' | 'guitar' | 'bass' | 'piano'] ?? 'song'} />
                </span>
                <span className="ic-name">{instrumentDef(id, r).name}</span>
                <span className="ic-what">
                  {
                    {
                      clarinet: r === 'c' ? 'Read concert pitch, like a piano chart.' : 'A fingering under every note.',
                      guitar: 'Chord shapes and the whole neck.',
                      bass: 'Roots, 5ths and walking lines.',
                      piano: 'Light-up keys for both hands.',
                    }[id]
                  }
                </span>
              </button>
            ))}
          </div>
          {settings.chosen && (
            <button className="btn" onClick={() => setPicking(false)}>
              Cancel
            </button>
          )}
        </div>
      </div>
    );
  }

  const songs: { id: string; title: string; group?: string }[] = [...PRESETS.map((x) => ({ id: x.id, title: parseChart(x.text).chart.title })), ...sightList.map((x) => ({ id: x.id, title: x.title, group: `Sight-reading · level ${x.level}` }))];
  const pickSong = (id: string) => {
    const text = PRESETS.find((x) => x.id === id)?.text ?? sightList.find((x) => x.id === id)?.text ?? library().songs.find((x) => x.id === id)?.text; // the shelf as it is now: a song may have been added a moment ago
    if (!text) return;
    loadChart(text);
    playedSong(id);
  };
  const shareLoop = settings.loop && !(Math.min(...settings.loop) <= 0 && Math.max(...settings.loop) >= parsed.chart.bars.length - 1) ? ([Math.min(...settings.loop), Math.max(...settings.loop)] as [number, number]) : null;
  const songSheets = (
    <>
      {songSheet && <SongPicker builtIn={songs} currentId={settings.isDrill ? '' : presetId} onPick={pickSong} onShared={loadShared} onEdit={night ? undefined : () => setEditing(true)} onClose={() => setSongSheet(false)} />}
      {sharing && (
        <ShareSheet
          code={shareCode({ text: settings.chartText, keyShift: settings.keyShift, tempo: settings.tempo, loop: shareLoop })}
          title={parsed.chart.title}
          detail={[`in ${keyLabel(chart.key)}`, `${tempo} bpm`, shareLoop ? `bars ${shareLoop[0] + 1}–${shareLoop[1] + 1}` : 'the whole tune'].join(' · ')}
          onClose={() => setSharing(false)}
        />
      )}
    </>
  );
  // Sight-reading pieces go on the stand as the tune, on a staff; the player can switch back to boxes.
  // ── Today's session (night clarinet) ──────────────────────────────────
  const loadSessionStep = (level: number, day: number, step: number, auto: boolean, routine: Routine = 'session') => {
    const steps = routineSteps(routine, sightList, level, day, sightWords);
    const st = steps[step];
    const jamFor = (play: 'tune' | 'free') => ({ ...settings.night.jam, play, notation: play === 'tune' ? ('staff' as const) : ('boxes' as const) });
    if (!st) {
      update({ session: { level, day, step: steps.length, routine } });
      return;
    }
    const common = { session: { level, day, step, routine }, sessionLevel: level, choruses: st.times, jazz: st.jazz, tempo: null, loop: null, keyShift: 0, barOneAt: 0, practice: { tempoStep: 0, keyStep: 0 }, night: { ...settings.night, jam: jamFor(st.play) } };
    if (st.scale) {
      const drill = { ...settings.drill, material: 'major', pattern: 'updown' as const, tonicPc: st.scale.tonicPc, plan: 'one' as const, span: st.scale.twoOctaves ? ('2' as const) : ('1' as const), rhythm: st.scale.eighths ? (8 as const) : (4 as const) };
      update({ ...common, drill, chartText: buildDrill(drill, drillInstrument), isDrill: true, songText: settings.isDrill ? settings.songText : settings.chartText });
    } else {
      const piece = sightList.find((x) => x.id === st.pieceId);
      if (piece) update({ ...common, chartText: piece.text, isDrill: false });
    }
    if (auto) setStartTick((t) => t + 1);
  };
  sessionNext.current = () => {
    const s = settings.session;
    if (s) loadSessionStep(s.level, s.day, s.step + 1, true, s.routine ?? 'session');
  };
  const sessionSteps = settings.session ? routineSteps(settings.session.routine ?? 'session', sightList, settings.session.level, settings.session.day, sightWords) : [];
  const startWarmup = (level: number) => loadSessionStep(level, dayNumber(new Date()), 0, true, 'warmup');
  const session =
    lead.id === 'clarinet'
      ? {
          plan: (level: number) => buildSession(sightList, level, dayNumber(new Date()), sightWords),
          level: settings.session?.level ?? settings.sessionLevel,
          at: settings.session ? settings.session.step : null,
          steps: sessionSteps,
          onLevel: (level: number) => update({ sessionLevel: level }),
          onStart: (level: number) => loadSessionStep(level, dayNumber(new Date()), 0, true),
          onWarmup: startWarmup,
          routine: settings.session?.routine ?? 'session',
          warmups: (level: number) => routineSteps('warmup', sightList, level, dayNumber(new Date()), sightWords),
          onSkip: () => {
            band.stop();
            setPlaying(false);
            sessionNext.current();
          },
          onEnd: () => {
            band.stop();
            setPlaying(false);
            update({ session: null, choruses: 0, jazz: 0 });
          },
        }
      : undefined;

  // Scale warm-up (night clarinet): a drill with note lengths, rests and looping, changed as it plays.
  const scaleWarmup =
    lead.id === 'clarinet' ? (onStarted: () => void) => (
      <ScaleWarmup
        drill={settings.drill}
        loop={settings.choruses === 0}
        active={settings.isDrill && !settings.session}
        onChange={(patch) => {
          update({ drill: { ...settings.drill, ...patch } });
          // the scale is rebuilt; if it was playing, carry on with the new one
          if (settings.isDrill && playing) setStartTick((t) => t + 1);
        }}
        onLoop={(loop) => update({ choruses: loop ? 0 : 1 })}
        onStart={() => {
          onStarted();
          update({ session: null, chartText: buildDrill(settings.drill, drillInstrument), isDrill: true, songText: settings.isDrill ? settings.songText : settings.chartText, tempo: null, loop: null, keyShift: 0, barOneAt: 0, practice: { tempoStep: 0, keyStep: 0 }, night: { ...settings.night, jam: { ...settings.night.jam, play: 'tune', notation: 'staff' } } });
          setStartTick((t) => t + 1);
        }}
      />
    ) : undefined;

  const sight =
    lead.id === 'clarinet'
      ? {
          pieces: sightList,
          levels: sightLevels(sightWords),
          currentId: settings.isDrill ? undefined : sightPieceOf(settings.chartText)?.id,
          current: settings.isDrill ? undefined : (() => {
            const on = sightPieceOf(settings.chartText);
            return on ? sightById(on.id, sightWords) : undefined;
          })(),
          bars: parsed.chart.bars.length,
          loop: settings.loop,
          onLoop: (loop: [number, number] | null) => {
            update({ loop });
            if (!playing) setPos({ bar: 0, span: 0, beatInBar: 0, countIn: null });
          },
          onPick: (id: string) => {
            const x = sightById(id, sightWords);
            if (x) update({ session: null, choruses: settings.session ? 0 : settings.choruses, chartText: x.text, tempo: null, barOneAt: 0, isDrill: false, keyShift: 0, loop: null, night: { ...settings.night, jam: { ...settings.night.jam, play: 'tune', notation: 'staff' } } });
          },
        }
      : undefined;
  /** Read the clarinet in B♭ or in C. A sight-reading piece on the stand is reworded to match (same music). */
  const setReads = (to: ClarinetReads) => {
    const on = settings.isDrill ? undefined : sightPieceOf(settings.chartText);
    const text = on ? sightById(on.id, to)?.text : undefined;
    update({ clarinetReads: to, ...(text && text !== settings.chartText ? { chartText: text } : {}) });
  };
  const nightSong = settings.isDrill ? null : (
    <>
      <SongMenu written={parsed.chart} settings={settings} tempo={tempo} update={update} onSongs={() => setSongSheet(true)} onShare={() => setSharing(true)} nowBar={songBar} readShift={nightKeys ? 0 : lead.transpose} dark />
      {songSheets}
    </>
  );
  /** The changes lab (Night Keys and guitar/bass): a progression round and round, its substitutions, and the key. */
  const changesMenu = (
    <ChangesMenu
      chartText={settings.chartText}
      keyLabel={keyLabel(chart.key)}
      tonic={chart.key.tonic}
      tempo={tempo}
      keyStep={settings.practice.keyStep}
      nextVersion={!!settings.practice.nextVersion}
      onLoad={(text) => {
        const same = changesOf(text)?.progression.id === changesOf(settings.chartText)?.progression.id && !settings.isDrill;
        update({ chartText: text, isDrill: false, session: null, loop: null, ...(same ? {} : { tempo: null }) });
      }}
      onShift={(d) => update({ keyShift: nearestShift(settings.keyShift + d) })}
      onKeyStep={(n) => update({ practice: { ...settings.practice, keyStep: n } })}
      onNextVersion={(on) => update({ practice: { ...settings.practice, nextVersion: on } })}
      rotation={settings.practice.rotation ?? {}}
      onRotation={(rotation) => update({ practice: { ...settings.practice, rotation, nextVersion: true } })}
    />
  );
  /** Shown over a night road while paused: the whole song, to drag across and loop. */
  const nightLoop = settings.isDrill ? null : (
    <LoopChart chart={transposeChart(parsed.chart, settings.keyShift + (nightKeys ? 0 : lead.transpose))} loop={settings.loop} onLoop={(loop) => {
      update({ loop });
      if (!playing) setPos({ bar: 0, span: 0, beatInBar: 0, countIn: null });
    }} nowBar={songBar} perRow={8} dark keys={songKeys} />
  );

  const nightBand = (
    <BandMenu
      style={style}
      own={parsed.chart.style}
      chosen={settings.style !== null}
      onStyle={(s) => update({ style: s })}
      jazz={jazz}
      onJazz={(level) => update({ jazz: level })}
      mix={settings.mix}
      onMix={(mix) => update({ mix })}
    />
  );

  const leaveJamRoom = () => {
    setJamRoom(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  };
  if (listening) {
    return (
      <div className="app">
        <ListenPlayer
          analysis={listening.analysis}
          audio={listening.audio}
          stems={listening.stems}
          readsName={lead.transposingLabel ? `${lead.short} (${lead.transposingLabel})` : lead.short}
          readsTranspose={lead.transpose}
          myPart={lead.id === 'clarinet' ? (reads === 'c' ? 'clarinet-c' : 'clarinet') : (['flute', 'violin', 'alto-sax', 'tenor-sax', 'trumpet'] as string[]).includes(lead.id) ? (lead.id as PartId) : 'keys'}
          onExit={() => setListening(null)}
          onDelete={() => {
            rememberRemoved(listening.id);
            void deleteSong(listening.id).then(() => setListening(null));
          }}
        />
      </div>
    );
  }

  if (jamRoom) {
    return (
      <div className="app">
        <JamRoom
          chart={chart}
          getBeat={getBeat}
          playing={playing}
          countIn={pos.countIn}
          tempo={tempo}
          players={settings.jamPlayers?.length ? settings.jamPlayers : DEFAULT_SETTINGS.jamPlayers}
          onPlayers={(jamPlayers) => update({ jamPlayers })}
          onTogglePlay={togglePlay}
          onStop={stopPlay}
          onTempo={(t) => update({ tempo: t })}
          onExit={leaveJamRoom}
          songMenu={nightSong}
          bandMenu={nightBand}
        />
      </div>
    );
  }

  if (night && !nightKeys) {
    return (
      <div className="app">
        <NightJam
          chart={chart}
          def={lead}
          line={nightLine}
          getBeat={getBeat}
          playing={playing}
          countIn={pos.countIn}
          tempo={tempo}
          jam={settings.night.jam}
          registerId={leadRegister.id}
          view={settings.night.view}
          onTogglePlay={togglePlay}
          onTempo={(t) => update({ tempo: t })}
          onJam={(patch) => update({ night: { ...settings.night, jam: { ...settings.night.jam, ...patch } } })}
          onRegister={(reg) => onRegister(lead.id, reg)}
          onView={(view) => update({ night: { ...settings.night, view } })}
          onExit={leaveNight}
          onStop={stopPlay}
          songMenu={nightSong}
          bandMenu={nightBand}
          sight={sight}
          session={session}
          scaleWarmup={scaleWarmup}
          echo={echo}
          reads={reads}
          onReads={lead.id === 'clarinet' ? setReads : undefined}
          onPickBar={(b) => selectSpan(b, 0)}
          onScrub={scrubTo}
          loopChart={nightLoop}
          changesMenu={changesMenu}
        />
      </div>
    );
  }

  if (night) {
    return (
      <div className="app">
        <NightKeys
          chart={chart}
          line={nightLine}
          fingers={nightFingers}
          getBeat={getBeat}
          playing={playing}
          countIn={pos.countIn}
          tempo={tempo}
          mode={settings.night.mode}
          melody={settings.night.melody}
          hear={settings.night.hear}
          showBass={settings.night.bass}
          view={settings.night.view}
          onView={(view) => update({ night: { ...settings.night, view } })}
          compRef={nightComp}
          onTogglePlay={togglePlay}
          onTempo={(t) => update({ tempo: t })}
          onMode={(mode) => update({ night: { ...settings.night, mode } })}
          onMelody={(melody) => update({ night: { ...settings.night, melody } })}
          onHear={(hear) => update({ night: { ...settings.night, hear } })}
          onBass={(bass) => update({ night: { ...settings.night, bass } })}
          onPickBar={(b) => selectSpan(b, 0)}
          onHearChord={onHearChord}
          onExit={leaveNight}
          onStop={stopPlay}
          songMenu={nightSong}
          bandMenu={nightBand}
          onScrub={scrubTo}
          loopChart={nightLoop}
          changesMenu={changesMenu}
        />
      </div>
    );
  }

  const tab = settings.tab;
  // one-line summaries for the folded sections of Play along
  /** A key as the chart on screen names it (moved into the instrument's reading when the chart shows written chords). */
  const shownKeyOf = (key: Key) => (showWritten && transposer ? transposeKey(key, transposer.transpose) : key);
  const keysSummary = !settings.keyColours ? (
    'colours off'
  ) : chartKeys && chartKeys.centres.length ? (
    <span className="kc-legend">
      {chartKeys.centres.map((c) => (
        <span key={c.slot} className="kc-chip" style={{ ['--kc' as string]: `var(--kc-${c.slot % 7})` }}>
          {keyLabel(shownKeyOf(c.key))}
          {c.home && chartKeys.centres.length > 1 ? ' (home)' : ''}
        </span>
      ))}
    </span>
  ) : (
    'none found'
  );
  const fitSummary = [LAYERS.filter((l) => settings.layers.includes(l.id)).map((l) => l.label.toLowerCase()).join(', ') || 'nothing', settings.labelMode === 'names' ? 'note names' : 'numbers'].join(' · ');
  const showTransport = tab === 'play' || tab === 'practice';
  /** The three pictures under the song: each opens its own settings, one at a time. */
  const tools: { id: 'song' | 'band' | 'chart'; label: string; pic: PicName; now: string }[] = [
    { id: 'song', label: 'Key + loop', pic: 'keyloop', now: `${keyShort(shownKey)} · ${looping && settings.loop ? `bars ${Math.min(...settings.loop) + 1}–${Math.max(...settings.loop) + 1}` : 'all'}` },
    { id: 'band', label: 'Band', pic: 'band', now: style.charAt(0).toUpperCase() + style.slice(1) },
    { id: 'chart', label: 'Chart', pic: 'chart', now: transposer ? (showWritten ? `For ${transposer.short.toLowerCase()}` : 'Concert') : settings.keyColours ? 'Key colours' : 'Plain' },
  ];

  const partView = settings.partView === 'sheet' || settings.partView === 'both' ? settings.partView : 'lane';
  // full screen shows everything where there is room; a phone keeps to what the player chose
  const roomy = stage && size.w > 700 && size.h > size.w; // an iPad held upright: the scrolling music, and the page under it
  const showLane = partView !== 'sheet';
  const showSheet = roomy || partView === 'sheet' || (partView === 'both' && !stage);
  const partBits = [isPiano ? (settings.hands === 'right' ? 'right hand' : settings.hands === 'left' ? 'left hand' : 'both hands') : null, isPiano && settings.pianoFingers ? 'finger numbers' : null, lead.view === 'clarinet' && settings.laneFingerings ? 'fingering under every note' : null, lead.transpose % 12 !== 0 && settings.concertGhost ? 'concert pitch faded' : null].filter(Boolean);
  const partSummary = [partView === 'sheet' ? 'sheet music' : partView === 'both' ? 'moving staff and sheet music' : 'moving staff', ...partBits].join(' · ');

  const laneAndSheet = (
    <section className="panel play-panel">
      <div className="panel-head">
        <h2>{tab === 'practice' ? 'Your drill' : 'Play your part'}</h2>
        {stage && showLane && (
          <div className="read-tools">
            <div className="read-set" role="group" aria-label="How much help the notes give">
              {(
                [
                  ['names', 'Names', 'Every note named and coloured by its job in the chord'],
                  ['colour', 'Colours', 'The same music without the names: read the note, the colour is a hint'],
                  ['plain', 'Just notes', 'Plain printed music'],
                ] as const
              ).map(([id, name, why]) => (
                <button key={id} className={settings.readHelp === id ? 'on' : ''} aria-pressed={settings.readHelp === id} aria-label={name} title={why} onClick={() => update({ readHelp: id })}>
                  <Pic name={`read-${id}`} />
                </button>
              ))}
            </div>
            {lead.view === 'clarinet' && (
              <div className="read-set">
                <button className={settings.laneFingerings ? 'on' : ''} aria-pressed={settings.laneFingerings} aria-label="Fingerings under the notes" title="Fingerings under the notes" onClick={() => update({ laneFingerings: !settings.laneFingerings })}>
                  <Pic name="fingering" />
                </button>
              </div>
            )}
            <div className="read-set" role="group" aria-label="How much music shows">
              <button className="read-size small" aria-label="More music" title="Smaller notes, more music" disabled={settings.readMore >= 2} onClick={() => update({ readMore: Math.min(2, Math.round((settings.readMore + 0.2) * 10) / 10) })}>
                ♪
              </button>
              <button className="read-size big" aria-label="Bigger notes" title="Bigger notes" disabled={settings.readMore <= 0.6} onClick={() => update({ readMore: Math.max(0.6, Math.round((settings.readMore - 0.2) * 10) / 10) })}>
                ♪
              </button>
            </div>
          </div>
        )}
        <button className="btn stage-btn" onClick={stage ? leaveStage : enterStage} title="Space bar plays and stops">
          {stage ? <>✕<span className="nb-label"> Exit</span></> : <>⛶<span className="nb-label"> Full screen</span></>}
        </button>
      </div>
      {tab === 'practice' && <DrillBar options={settings.drill} def={lead} active={settings.isDrill} onChange={(drill) => update({ drill })} onStart={startDrill} />}
      {tab === 'play' && !stage && (
        <Tiles
          label="What the lane shows"
          cols={4}
          items={LINE_KINDS.map(
            (k): Tile => ({
              id: k.id,
              label: k.label,
              pic: ({ melody: 'tune', arpeggio: 'run', scale: 'scale', guide: 'm-guide' } as Record<string, PicName>)[k.id] ?? 'run',
              on: lineKind === k.id,
              disabled: k.id === 'melody' && !hasMelody,
              title: k.id === 'melody' && !hasMelody ? 'This song has no melody yet: add one in the editor or import MusicXML.' : k.hint,
              onClick: () => update({ lineKind: k.id }),
            }),
          )}
        />
      )}
      {showLane && stage && (
      <div className="paper lane-paper">
        <ReadingLane chart={chart} line={laneLine} def={lead} clef={hands === 'left' ? 'bass' : undefined} fingers={laneFingers} getBeat={getBeat} onNote={setLineIdx} help={settings.readHelp} fingerings={settings.laneFingerings} more={settings.readMore} playing={playing} onTap={() => void togglePlay()} onScrub={scrubTo} />
      </div>
      )}
      {showLane && !stage && (
      <div className="paper lane-paper">
        <Player chart={chart} line={laneLine} def={lead} clef={hands === 'left' ? 'bass' : undefined} fingers={laneFingers} hand={hands === 'left' ? 'L' : 'R'} getBeat={getBeat} onNote={setLineIdx} ghost={settings.concertGhost} fingerRow={settings.laneFingerings} panelScale={settings.fingerScale} onPanelScale={onPanelScale} />
      </div>
      )}
      {stage && lead.view === 'keyboard' && (
        <div className="stage-instrument">
          <Keyboard low={hands === 'right' ? leadRegister.low : 36} high={hands === 'left' ? 71 : leadRegister.high - 1} tones={leadTones} labelMode={settings.labelMode} marks={pianoMarks} onPlay={onPlayNote} />
        </div>
      )}
      {stage && lead.view === 'fretboard' && lead.strings && (
        <div className="stage-instrument">
          <Fretboard strings={lead.strings} frets={lead.frets ?? 15} tones={leadTones} labelMode={settings.labelMode} focus={settings.focusFret[lead.id] ?? null} highlight={lineNote} onPlay={onPlayNote} />
        </div>
      )}
      {showSheet && (
      <>
      {showLane && <h3 className="sheet-title">Sheet music</h3>}
      <div className="paper sheet-paper">
        <SheetMusic chart={chart} line={laneLine} def={lead} clef={hands === 'left' ? 'bass' : undefined} fingers={laneFingers} lowLine={hands === 'both' ? leftLine : undefined} lowFingers={hands === 'both' ? leftFingers : undefined} active={lineIdx} bar={safeBar} follow={stage || !showLane} scale={stage ? 1.5 : 1} onPickBar={(b) => selectSpan(b, 0)} />
      </div>
      </>
      )}
      {!stage && (
      <Fold id="part-options" label="Show" summary={partSummary} className="fold-inline">
      <Tiles
        label="How the music is shown"
        items={(['lane', 'sheet', 'both'] as const).map((v) => ({ id: v, label: v === 'lane' ? 'Moving staff' : v === 'sheet' ? 'Sheet music' : 'Both', pic: v === 'lane' ? ('l-staff' as const) : v === 'sheet' ? ('l-sheet' as const) : ('sight' as const), on: partView === v, onClick: () => update({ partView: v }) }))}
      />
      <div className="view-options">
        {isPiano && (
          <div className="seg" role="group" aria-label="Hands">
            {(['right', 'left', 'both'] as const).map((h) => (
              <button key={h} className={settings.hands === h ? 'on' : ''} onClick={() => update({ hands: h })}>
                {h === 'right' ? 'Right hand' : h === 'left' ? 'Left hand' : 'Both hands'}
              </button>
            ))}
          </div>
        )}
        {isPiano && (
          <label className={`check${settings.pianoFingers ? ' on' : ''}`}>
            <input type="checkbox" checked={settings.pianoFingers} onChange={() => update({ pianoFingers: !settings.pianoFingers })} />
            Finger numbers
          </label>
        )}
        {lead.view === 'clarinet' && (
          <label className={`check${settings.laneFingerings ? ' on' : ''}`} title="Draw the fingering under every note in the lane">
            <input type="checkbox" checked={settings.laneFingerings} onChange={() => update({ laneFingerings: !settings.laneFingerings })} />
            Fingering under every note
          </label>
        )}
        {lead.transpose % 12 !== 0 && (
          <label className={`check${settings.concertGhost ? ' on' : ''}`} title="Show the concert-pitch chords and notes, faded, alongside what you read">
            <input type="checkbox" checked={settings.concertGhost} onChange={() => update({ concertGhost: !settings.concertGhost })} />
            Show concert pitch, faded
          </label>
        )}
        {isPiano && settings.hands !== 'right' && <span className="muted small">{settings.isDrill ? 'Left hand plays the same notes an octave lower.' : 'Left hand plays the root of each chord.'}</span>}
      </div>
      </Fold>
      )}
    </section>
  );

  return (
    <div className={`app${stage ? ' stage' : ''}`}>
      <header className="top">
        <div className="brand">
          <Logo />
          <h1>Woodshed</h1>
        </div>
        <div className="top-actions">
        <button className="btn night-open top-night" onClick={enterNight} title={lead.view === 'keyboard' ? 'Full-screen piano: voicings coming at you on a 3D keyboard' : `Full-screen night view for ${lead.short.toLowerCase()}`}>
          {lead.view === 'keyboard' ? '☾ Night keys' : `☾ Night ${lead.short.toLowerCase()}`}
        </button>
        <button className="inst-switch" onClick={() => setPicking(true)} title="Change instrument">
          <small>Playing</small>
          <b>
            {lead.name} <span aria-hidden="true">▾</span>
          </b>
        </button>
        </div>
      </header>
      <TodayStrip title={chart.title} playing={playing} onCarryOn={carryOn} hasPlay={tab === 'play' || tab === 'practice'} />
      <nav className="tabs" aria-label="Sections">
        {TABS.map((t) => (
          <button key={t.id} className={`tab${tab === t.id ? ' on' : ''}`} onClick={() => goTab(t.id)} title={t.hint}>
            <Pic name={t.icon} />
            <b>{t.label}</b>
          </button>
        ))}
      </nav>

      {showTransport && (
        <div className="now">
          <button className={`play${playing ? ' playing' : ''}`} onClick={togglePlay} aria-label={playing ? 'Stop' : 'Play'}>
            {playing ? '■' : '▶'}
          </button>
          <div className="now-chord">
            <span className="now-label">{pos.countIn !== null ? 'Count-in' : 'Now'}</span>
            <span className="now-symbol">{pos.countIn !== null ? pos.countIn : current.symbol ? pretty(display(current.symbol)) : 'N.C.'}</span>
          </div>
          <div className="now-next">
            <span className="now-label">Next</span>
            <span className="next-symbol">{upcoming ? (upcoming.symbol ? pretty(display(upcoming.symbol)) : 'N.C.') : '—'}</span>
          </div>
          <div className="beats" aria-hidden="true">
            {beatDots.map((i) => (
              <span key={i} className={`beat${playing && pos.countIn === null && Math.floor(pos.beatInBar) === i ? ' on' : ''}`} />
            ))}
          </div>
          <div className="tempo now-tempo">
            <button className="btn" onClick={() => update({ tempo: Math.max(30, tempo - 4) })} aria-label="Slower">
              −
            </button>
            <span>
              <b>{tempo}</b> bpm
            </span>
            <button className="btn" onClick={() => update({ tempo: Math.min(320, tempo + 4) })} aria-label="Faster">
              +
            </button>
          </div>
          <div className="steppers">
            <button className="btn" onClick={() => step(-1)} aria-label="Previous chord">
              ‹
            </button>
            <button className="btn" onClick={() => step(1)} aria-label="Next chord">
              ›
            </button>
          </div>
        </div>
      )}

      <main>
        {tab === 'play' && (
          <>
            <Coach nightName={lead.view === 'keyboard' ? 'Night keys' : `Night ${lead.short.toLowerCase()}`} playing={playing} onPlay={() => void togglePlay()} onNight={enterNight} />
            <div className="songs-flow">
            <section className="panel song-panel">
                <div className="song-pick">
                  <button className="btn song-open" onClick={() => setSongSheet(true)} aria-label={`Song: ${parsed.chart.title}. Choose another`}>
                    <span className="song-open-title">{settings.isDrill ? chart.title : parsed.chart.title}</span>
                    <i>All songs ▾</i>
                  </button>
                  {presetId && !settings.isDrill && (
                    <button className={`btn song-star${lib.favs.includes(presetId) ? ' on' : ''}`} aria-pressed={lib.favs.includes(presetId)} aria-label={lib.favs.includes(presetId) ? 'Remove the star from this song' : 'Star this song'} title="Starred songs are kept together in the song list" onClick={() => starSong(presetId)}>
                      {lib.favs.includes(presetId) ? '★' : '☆'}
                    </button>
                  )}
                </div>
              {!settings.isDrill && (
                <div className="tools" role="group" aria-label="Set the song up">
                  {tools.map((t) => (
                    <button key={t.id} className={`tool${tool === t.id ? ' on' : ''}`} aria-expanded={tool === t.id} onClick={() => setTool(tool === t.id ? null : t.id)}>
                      <Pic name={t.pic} />
                      <span>
                        <b>{t.label}</b>
                        <small>{t.now}</small>
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {tool === 'song' && !settings.isDrill && (
                <div className="tool-body">
                  <SongMenu written={parsed.chart} settings={settings} tempo={tempo} update={update} nowBar={songBar} readShift={showWritten && transposer ? transposer.transpose : 0} onShare={() => setSharing(true)} onEdit={() => setEditing(true)} />
                </div>
              )}
              {tool === 'band' && (
                <div className="tool-body">
              {settings.source === 'band' && <div className="main-band">{nightBand}</div>}
              <div className="transport transport-more">
                {settings.source === 'band' && (
                  <details className="more">
                    <summary>Volumes, click and count-in</summary>
                    <div className="mix">
                      {(['melody', 'click'] as const).map((part) => (
                        <label key={part} className={`check${settings.mix[part] ? ' on' : ''}`}>
                          <input type="checkbox" checked={settings.mix[part]} onChange={() => update({ mix: { ...settings.mix, [part]: !settings.mix[part] } })} />
                          {part === 'melody' ? 'play the lane line' : part}
                        </label>
                      ))}
                      <label className={`check${settings.countIn ? ' on' : ''}`}>
                        <input type="checkbox" checked={settings.countIn} onChange={() => update({ countIn: !settings.countIn })} />
                        count-in
                      </label>
                    </div>
                    <div className="levels">
                      {(['drums', 'bass', 'keys', 'lead'] as const).map((part) => (
                        <label key={part}>
                          <span>{part === 'keys' ? 'piano' : part === 'lead' ? 'lane line' : part}</span>
                          <input type="range" min={0} max={1.5} step={0.05} value={settings.levels[part]} onChange={(e) => update({ levels: { ...settings.levels, [part]: Number(e.target.value) } })} />
                        </label>
                      ))}
                    </div>
                  </details>
                )}
              </div>
                </div>
              )}
              {tool === 'chart' && !settings.isDrill && (
                <div className="tool-body">
                  {transposer && (
                  <div className="seg" role="group" aria-label="Chart pitch">
                    <button className={settings.chartPitch === 'concert' ? 'on' : ''} onClick={() => update({ chartPitch: 'concert' })}>
                      Concert chords
                    </button>
                    <button className={settings.chartPitch === 'written' ? 'on' : ''} onClick={() => update({ chartPitch: 'written' })}>
                      {transposer.short} chords
                    </button>
                  </div>
                  )}
                  <div className="kc-options">
                    <div className="seg" role="group" aria-label="Key colours on the chart">
                      <button className={settings.keyColours ? 'on' : ''} onClick={() => update({ keyColours: true })}>
                        Key colours
                      </button>
                      <button className={!settings.keyColours ? 'on' : ''} onClick={() => update({ keyColours: false })}>
                        Off
                      </button>
                    </div>
                    <div className="seg" role="group" aria-label="2–5–1 numbers under the chords">
                      <button className={settings.keyNumerals ? 'on' : ''} disabled={!settings.keyColours} onClick={() => update({ keyNumerals: true })}>
                        2–5–1 numbers
                      </button>
                      <button className={!settings.keyNumerals ? 'on' : ''} disabled={!settings.keyColours} onClick={() => update({ keyNumerals: false })}>
                        Off
                      </button>
                    </div>
                  </div>
                  <p className="muted small">
                    One colour per key: each 2–5–1 takes the colour of the key it lands in. No colour means it belongs to no key here.
                  </p>
                </div>
              )}
              {parsed.warnings.length > 0 && <p className="warn">{parsed.warnings[0]}</p>}
            </section>
            <section className="panel chart-panel">
              <ChartGrid chart={chart} display={display} bar={safeBar} span={safeSpan} beatInBar={pos.beatInBar} playing={playing && pos.countIn === null} onSelect={selectSpan} keys={chartKeys} numerals={settings.keyNumerals} keyName={(k) => keyShort(shownKeyOf(k))} />
              {settings.keyColours && !settings.isDrill && <div className="chart-keys">{keysSummary}</div>}
            </section>
            {laneAndSheet}
            </div>

            <Fold id="fit-section" label="Notes that fit right now" summary={`${current.symbol ? pretty(display(current.symbol)) : 'N.C.'} on your ${lead.short.toLowerCase()} · ${fitSummary}`} className="fold-section" verb="Open">
            <section className="panel helper">
              <Fold id="fit-options" label="Show" summary={fitSummary} className="fold-inline">
                <div className="seg" role="group" aria-label="Labels">
                  <button className={settings.labelMode === 'names' ? 'on' : ''} onClick={() => update({ labelMode: 'names' })}>
                    Note names
                  </button>
                  <button className={settings.labelMode === 'degrees' ? 'on' : ''} onClick={() => update({ labelMode: 'degrees' })}>
                    Numbers (1, 3, 5…)
                  </button>
                </div>
              <p className="muted small">Tick what you want to improvise with. It updates with every chord.</p>
              <div className="checks layer-checks">
                {LAYERS.map((l) => (
                  <label key={l.id} className={`check${settings.layers.includes(l.id) ? ' on' : ''}`} title={l.hint}>
                    <input type="checkbox" checked={settings.layers.includes(l.id)} onChange={() => toggleLayer(l.id)} />
                    {l.label}
                  </label>
                ))}
              </div>
              <div className="legend">
                {LEGEND.map((r) => (
                  <span key={r}>
                    <i style={{ background: ROLE_COLORS[r] }} />
                    {ROLE_LABELS[r]}
                  </span>
                ))}
                <span>
                  <i style={{ background: 'linear-gradient(90deg,#4db6c2,#d977a6,#5aa7da)' }} />
                  Softer = scale tones
                </span>
              </div>
              </Fold>
            </section>

            {settings.instruments.map((id) => (
              <InstrumentPanel
                key={id}
                def={instrumentDef(id, reads)}
                reads={reads}
                onReads={id === 'clarinet' ? setReads : undefined}
                concertKey={barKey}
                concertSymbol={current.symbol}
                layers={settings.layers}
                labelMode={settings.labelMode}
                registerId={settings.registers[id]}
                focusFret={settings.focusFret[id] ?? null}
                highlight={lineNote}
                onRegister={onRegister}
                onFocusFret={onFocusFret}
                onPlay={onPlayNote}
              />
            ))}
            <details className="more also">
              <summary>Show another instrument too</summary>
              <div className="checks">
                {INSTRUMENT_ORDER.filter((id) => id !== lead.id).map((id) => (
                  <label key={id} className={`check${settings.instruments.includes(id) ? ' on' : ''}`}>
                    <input type="checkbox" checked={settings.instruments.includes(id)} onChange={() => toggleInstrument(id)} />
                    {INSTRUMENTS[id].short}
                  </label>
                ))}
              </div>
            </details>
            </Fold>
          </>
        )}

        {tab === 'practice' && (
          <>
            {lead.id === 'clarinet' && (
              <div className="quick-start">
                <button
                  className="qs-card"
                  onClick={() => {
                    enterNight();
                    startWarmup(settings.sessionLevel);
                  }}
                >
                  <Pic name="warmup" />
                  <b>Quick warm-up</b>
                  <small>3 minutes with the band</small>
                </button>
                <button
                  className="qs-card"
                  onClick={() => {
                    enterNight();
                    loadSessionStep(settings.sessionLevel, dayNumber(new Date()), 0, true, 'session');
                  }}
                >
                  <Pic name="session" />
                  <b>Today’s session</b>
                  <small>10 minutes, moves on by itself</small>
                </button>
              </div>
            )}
            {laneAndSheet}
          </>
        )}

        {tab === 'harmony' && (
          <>
            <VoicingsPanel
              symbol={current.symbol}
              tab={settings.voicingTab}
              pianoId={settings.pianoVoicing}
              guitarId={settings.guitarVoicing}
              onTab={(voicingTab) => update({ voicingTab })}
              onPiano={(pianoVoicing) => update({ pianoVoicing })}
              onGuitar={(guitarVoicing) => update({ guitarVoicing })}
              onHear={onHearChord}
            />
            <SubsPanel
              active={settings.subs}
              changes={reharm.changes}
              level={reharmLevel(settings.subs, settings.reharmEvery)}
              onLevel={(subs, every) => update({ subs, reharmEvery: every })}
              onToggle={(id: SubId) => update({ subs: settings.subs.includes(id) ? settings.subs.filter((s) => s !== id) : [...settings.subs, id] })}
            />
          </>
        )}

        {tab === 'jam' && (
          <JamTab
            players={settings.jamPlayers?.length ? settings.jamPlayers : DEFAULT_SETTINGS.jamPlayers}
            echoOk={lead.view === 'clarinet'}
            leadName={lead.short}
            onJamRoom={() => {
              if (settings.source !== 'band') update({ source: 'band' });
              setJamRoom(true);
            }}
            onEcho={() => {
              update({ session: null, night: { ...settings.night, jam: { ...settings.night.jam, play: 'echo', notation: 'staff', motion: 'scroll' } } });
              enterNight();
            }}
            onNight={() => {
              update({ night: { ...settings.night, jam: { ...settings.night.jam, play: 'free', material: 'arpeggio' } } });
              enterNight();
            }}
          />
        )}

        {tab === 'listen' && (
          <ListenTab
            onOpen={(id) => {
              band.stop();
              void getSong(id).then((s) => s && setListening(s));
            }}
          />
        )}

      </main>

      <footer>Woodshed · chords are in concert pitch · tap any note, key or dot to hear it</footer>

      {editing && (
        <ChartEditor
          text={settings.chartText}
          onClose={() => setEditing(false)}
          onApply={(text) => {
            // a chart of the player's own goes on the shelf, so it can be found again
            const mine = PRESETS.some((x) => x.text === text) || sightPieceOf(text) ? '' : importSongs([{ title: parseChart(text).chart.title, text, from: 'typed' }]).ids[0];
            loadChart(text);
            if (mine) playedSong(mine);
            setEditing(false);
          }}
        />
      )}
      {songSheets}
    </div>
  );
}
