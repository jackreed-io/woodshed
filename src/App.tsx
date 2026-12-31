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
import { PickInstrument } from './components/PickInstrument';
import { ReadingLane } from './components/ReadingLane';
import { TunePage } from './components/TunePage';
import { TellJack } from './components/TellJack';
import { HardDots, ShareSheet, SongEntry, SongPicker } from './components/SongPicker';
import { Pic, PicName, Tile, Tiles } from './components/Pics';
import { drillLists, setDrillLists, useDrillLists } from './state/drillListStore';
import { drillOf, listNow, neighbour } from './theory/drillList';
import { importSongs, library, playedSong, starSong, useLibrary } from './state/libraryStore';
import { readShare, shareCode, Shared } from './theory/library';
import { LoopChart } from './components/LoopChart';
import { ChangesMenu } from './components/ChangesMenu';
import { TodayStrip } from './components/Today';
import { Door, Doors } from './components/Home';
import { Logo } from './components/Logo';
import { practiceActive } from './state/practiceStore';
import { dayKey, practiceLabel } from './theory/practiceLog';
import { BandMenu } from './components/BandMenu';
import { Fold } from './components/Fold';
import { ScaleWarmup } from './components/ScaleWarmup';
import { echoLine } from './theory/echo';
import { buildSession, dayNumber, Routine, routineSteps } from './theory/session';
import { jazzUp, JazzLevel } from './theory/jazzup';
import { grooveById } from './audio/grooves';
import { guitarHit, guitarStrum } from './audio/guitarComp';
import { handSpan } from './theory/jam';
import { CompFn, NightKeys } from './components/NightKeys';
import { SubId, reharmoniseSome, reharmLevel } from './theory/subs';
import { nearestShift, sliceChart, transposeChart } from './theory/arrange';
import { ModeButton } from './components/ModeButton';
import { InstrumentPanel } from './components/InstrumentPanel';
import { Player } from './components/Player';
import { CHRISTMAS } from './data/moreTunes';
import { PRESETS } from './data/presets';
import { TUNES } from './data/tunes';
import { FIDDLE_IDS, FIDDLE_TUNES } from './data/fiddleTunes';
import { SOLO_GROOVE, SOLO_IDS, SOLOS } from './data/solos';
import { easyShiftOf, gentleTempo } from './theory/easyKey';
import { SightReads, sightById, sightLevels, sightPieceOf, sightReading } from './theory/sightread';
import { changesChart, changesOf, nextInRotation, PROGRESSIONS } from './theory/changes';
import { InstrumentId, INSTRUMENT_ORDER, INSTRUMENTS, readsAs, registerOf, ClarinetReads, instrumentDef, InstrumentDef } from './instruments/defs';
import { writtenContext } from './instruments/transpose';
import { locate, nextChange, parseChart, StyleId, totalBeats } from './theory/chart';
import { buildExercise, LINE_KINDS, LineKind } from './theory/exercises';
import { parseChord } from './theory/chords';
import { buildDrill, DEFAULT_DRILL, DrillOptions, MATERIALS } from './theory/drills';
import { courseTitle, COURSE_DAYS, Plan, PlanInput, PlanInst, PlanStep } from './theory/course';
import { DRILL_TARGET, Item, Ref, refId } from './theory/progress';
import { courseDone, levelOf, nextPlan, pathOf, rate, setPath, stepDone, todaysPlan, useProgress } from './state/progressStore';
import { askFeel } from './components/FeelCard';
import { GettingBetter, PlanPanel } from './components/Plan';
import { pianoFingering } from './theory/fingering';
import { easeLine, EASES, easesFor, HARD_NAMES, hardness, nearestEase } from './theory/ease';
import { LineNote, noteAt, octaveShift, placeLine } from './theory/melody';
import { soundingReach } from './instruments/ranges';
import { Key, keyLabel, keyShort, mod12, pretty, tonicFor, transposeKey } from './theory/keys';
import { keyAhead, keyCentres } from './theory/keycentres';
import { buildToneSet, LayerId, LAYERS, Role, ROLE_LABELS } from './theory/layers';
import { Settings, useSettings, DEFAULT_SETTINGS } from './state/settings';
import { deleteSong, getSong, ListenSong, saveSong } from './state/listenStore';
import { chartOf } from './theory/listen';
import { ListenTab } from './components/ListenTab';
import { ListenPlayer } from './components/ListenPlayer';
import { firstPlayers, type PartId } from './instruments/parts';
import { ROLE_COLORS } from './theme';

interface Position {
  bar: number;
  span: number;
  beatInBar: number;
  /** Beats left in the count-in, or null. */
  countIn: number | null;
}

const LEGEND: Role[] = ['root', 'third', 'fifth', 'seventh', 'extension', 'blue', 'tonic'];

/** The songs that come with the app, for the song list. */
const BUILT_IN: SongEntry[] = PRESETS.map((x) => {
  const { chart } = parseChart(x.text);
  return { id: x.id, title: chart.title, tune: chart.melody.length > 0, hard: hardness(chart), christmas: CHRISTMAS.has(x.id), fiddle: FIDDLE_IDS.has(x.id), solo: SOLO_IDS.has(x.id) };
});
/** Tunes for the everyday plan, easiest first: fewer different notes, fewer quick ones, a smaller stretch. */
const easyFirst = PRESETS.filter((x) => TUNES.some((t) => t.id === x.id)).map((x) => {
  const m = parseChart(x.text).chart.melody;
  const pitches = m.map((n) => n.midi);
  return { id: x.id, hard: new Set(pitches).size + (Math.max(...pitches) - Math.min(...pitches)) / 2 + (12 * m.filter((n) => n.beats < 1).length) / m.length + m.length / 40 };
});
const READ_TUNES = easyFirst.sort((a, b) => a.hard - b.hard).map((x) => x.id);
/** The day's tunes: Christmas ones only in December. */
const tunesFor = (d: Date, inst: InstrumentId) => (inst === 'fiddle' ? FIDDLE_TUNES.map((t) => t.id) : READ_TUNES).filter((id) => d.getMonth() === 11 || !CHRISTMAS.has(id));
/** Songs with chords worth jamming on, for the last step of an everyday plan. */
const JAM_SONGS = ['jazz-blues-f', 'autumn-leaves', 'dorian-vamp', 'bye-bye-blackbird', 'minor-blues-c', 'pop-axis', 'rhythm-changes', 'misty', 'blues-a', 'all-the-things'];
/** Seconds of one thing before asking how it went. */
const ASK_AFTER = 40;
const shareLoopOf = (l: [number, number] | null): [number, number] | null => (l ? [Math.min(...l), Math.max(...l)] : null);

/** The little instrument picture beside its name (shown by the printed looks). */
const INST_PIC: Record<string, PicName> = { clarinet: 'clarinet', flute: 'flute', 'alto-sax': 'sax', 'tenor-sax': 'sax', trumpet: 'trumpet', fiddle: 'violin', guitar: 'guitar', bass: 'bassguitar', piano: 'keysinst' };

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
  // the tune made easier, if the player asked for that: everything that shows or plays it follows
  const eases = useMemo(() => (settings.isDrill ? [] : easesFor(parsed.chart)), [parsed.chart, settings.isDrill]);
  const ease = nearestEase(settings.ease?.[parsed.chart.title], eases);
  const chart = useMemo(() => (ease ? { ...reharm.chart, melody: easeLine(reharm.chart.melody, reharm.chart, ease) } : reharm.chart), [reharm.chart, ease]);
  const setEase = (e: number) => {
    const { [parsed.chart.title]: _was, ...rest } = settings.ease ?? {};
    update({ ease: e ? { ...rest, [parsed.chart.title]: e } : rest });
  };
  // Key centres (ii–V–I's, key changes): of the chart as played, for the Songs chart, and of the whole song, for the loop charts.
  const chartKeys = useMemo(() => (settings.keyColours && !settings.isDrill ? keyCentres(chart) : null), [chart, settings.keyColours, settings.isDrill]);
  const songKeys = useMemo(() => (settings.keyColours && !settings.isDrill ? keyCentres(parsed.chart) : null), [parsed.chart, settings.keyColours, settings.isDrill]);
  const tempo = settings.tempo ?? chart.tempo;
  const style: StyleId = settings.style ?? chart.style;
  const groove = settings.style ? grooveById(settings.groove) : undefined;

  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState<Position>({ bar: 0, span: 0, beatInBar: 0, countIn: null });
  const [editing, setEditing] = useState(false);
  const [songSheet, setSongSheet] = useState(false);
  const [tool, setTool] = useState<'song' | 'band' | 'chart' | null>(null);
  const [sharing, setSharing] = useState(false);
  /** A step of today's plan being played. If another piece is put on the stand, it is over. */
  const [run, setRun] = useState<{ plan: Plan; i: number; text: string; solo?: boolean } | null>(null);
  const running = run && run.text === settings.chartText ? run : null;
  /** What was on the stand before the plan, to put back afterwards. */
  const beforeRun = useRef<Partial<Settings> | null>(null);
  const runNext = useRef<() => void>(() => undefined);
  const lib = useLibrary();

  // The scrolling player is written for the first instrument that is switched on.
  const reads: ClarinetReads = settings.clarinetReads === 'c' ? 'c' : 'bb';
  const lead = instrumentDef(settings.instruments[0] ?? 'clarinet', reads);
  useEffect(() => {
    document.documentElement.dataset.inst = lead.id;
  }, [lead.id]);
  // Sight-reading pieces are worded for the way this player reads: a B♭ part, or concert pitch.
  const wordsFor = (d: InstrumentDef): SightReads => (d.transpose % 12 === 0 ? 'c' : d.transpose % 12 === 9 ? 'eb' : 'bb');
  const sightWords = wordsFor(lead);
  const sightList = sightReading(sightWords, lead.id);
  const leadRegister = registerOf(lead, settings.registers[lead.id]);
  const hasMelody = chart.melody.length > 0;
  const lineKind: LineKind = settings.lineKind === 'melody' && !hasMelody ? 'arpeggio' : settings.lineKind;
  // A tune is moved by octaves to where this instrument plays, never past the notes it has (worked out over the whole song, so a loop stays put).
  const fit = useMemo(() => {
    const { hard, comfort } = soundingReach(lead);
    if (settings.isDrill || !parsed.chart.melody.length) return { shift: 0, hard };
    // a place on the neck or keys the player has chosen comes before the usual one
    const chosen = lead.view !== 'wind' && settings.registers[lead.id] && leadRegister.id !== lead.defaultRegister;
    const place: [number, number] = chosen ? [leadRegister.low - lead.transpose, leadRegister.high - lead.transpose] : comfort;
    const tune = transposeChart(parsed.chart, settings.keyShift).melody;
    // a piece made for this instrument is already where it should be
    const own = settings.keyShift === 0 && !!sightPieceOf(settings.chartText) && tune.every((n) => n.midi >= hard[0] && n.midi <= hard[1]);
    return { shift: own && !chosen ? 0 : octaveShift(tune, hard, place), hard };
  }, [parsed.chart, settings.chartText, settings.isDrill, settings.keyShift, settings.registers, lead, leadRegister]);
  const tune = useMemo(() => (settings.isDrill ? chart.melody : placeLine(chart.melody, fit.shift, fit.hard)), [chart, fit, settings.isDrill]);
  const line = useMemo(
    () => (lineKind === 'melody' ? tune : buildExercise(chart, chart.key, lineKind, leadRegister.low - lead.transpose)),
    [chart, tune, lineKind, leadRegister.low, lead.transpose],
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
  // On a neck, the tune goes in the octave that sits under the hand position showing.
  const jamSpan = handSpan(settings.night.jam.position, settings.night.jam.hands ?? 1);
  const handTune = useMemo(() => {
    if (!night || !lead.strings || !chart.melody.length) return tune;
    const under: [number, number] = [lead.strings[0] + jamSpan[0], lead.strings[lead.strings.length - 1] + jamSpan[1]];
    return placeLine(chart.melody, octaveShift(transposeChart(parsed.chart, settings.keyShift).melody, fit.hard, under), fit.hard);
  }, [night, lead, chart, parsed.chart, settings.keyShift, tune, fit, jamSpan[0], jamSpan[1]]);
  const nightLine = useMemo(() => (chart.melody.length ? (nightKeys ? chart.melody : handTune) : buildExercise(chart, chart.key, 'guide', 60)), [chart, handTune, nightKeys]);
  const nightFingers = useMemo(() => pianoFingering(nightLine.map((n) => n.midi), 'R'), [nightLine]);

  // On the jam road, "Play the tune" shows the written melody; the band plays that same line when asked to.
  const jamTune = night && !nightKeys && settings.night.jam.play === 'tune';
  // Echo: the band plays the calls; the answers are yours
  const jamEcho = night && !nightKeys && lead.view !== 'fretboard' && settings.night.jam.play === 'echo';
  const echo = useMemo(() => (jamEcho ? echoLine(chart, settings.night.jam.echoLevel ?? 1, leadRegister.low - lead.transpose, leadRegister.high - lead.transpose) : undefined), [jamEcho, chart, settings.night.jam.echoLevel, leadRegister.low, leadRegister.high, lead.transpose]);
  const echoCalls = useMemo(() => (echo ? echo.filter((n) => n.role === 'call').map((n) => ({ start: n.start, beats: n.beats, midi: n.midi })) : []), [echo]);
  const guitarSpan = handSpan(settings.night.jam.position, settings.night.jam.hands ?? 1);
  const guitarHand = (guitarSpan[0] + guitarSpan[1]) / 2;
  const bandState = (): BandState => ({
    chart,
    style,
    tempo,
    mix: nightKeys ? { ...settings.mix, keys: true } : jamTune ? { ...settings.mix, melody: settings.night.jam.hear } : jamEcho ? { ...settings.mix, melody: true } : settings.mix,
    countIn: settings.countIn,
    // a song with no written tune: the guide tones are drawn to follow, not played over the chords
    line: nightKeys && !chart.melody.length ? [] : nightKeys || jamTune ? nightLine : jamEcho ? echoCalls : bandLine,
    comp: nightKeys ? (step) => nightComp.current?.(step) ?? null : null,
    // guitar players hear the chords on a guitar: the shape that is lit in Jam, root-3rd-7th shapes elsewhere
    groove,
    guitar: lead.id === 'guitar' ? (step, ev, between) => (groove?.beat && chart.beatsPerBar === 4) || between ? guitarHit(chart, step, ev.chord, night ? settings.night.jam.grip : 'shells', night ? guitarHand : 8, between ? 0.25 : 0) : guitarStrum(chart, style, step, night ? settings.night.jam.grip : 'shells', night ? guitarHand : 8) : null,
    levels: settings.levels,
    human: settings.human,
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
    const list = !running && !settings.session && settings.isDrill && settings.tab === 'practice' ? listNow(drillLists()) : undefined;
    const listTimes = list ? drillLists().rounds : 0;
    const times = running ? running.plan.steps[running.i].times : listTimes || settings.choruses;
    if (times > 0 && step === times * steps) {
      // the downbeat that was just played is the last note: a clean ending
      bandRef.current?.stop();
      setPlaying(false);
      if (running) window.setTimeout(() => runNext.current(), 0);
      else if (settings.session) window.setTimeout(() => sessionNext.current(), 0);
      else if (listTimes) window.setTimeout(() => drillDone.current(), 0);
      return;
    }
    // One eighth-note before the top, so the band's next bar is already in the new key and tempo.
    if ((step + 1) % steps === 0 && !(times > 0 && step + 1 === times * steps)) {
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
  const drillDone = useRef<() => void>(() => undefined);
  const levelNow = useRef(1);
  /** The reading screen's Views sheet (called Help until v0.70.1). */
  const [helpOpen, setHelpOpen] = useState(false);
  useDrillLists();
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
  const voice: LeadVoice = lead.id;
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

  /** Take hold of the music while it plays: the band pauses and the music follows the hand. */
  const grab = () => {
    band.stop();
    setPlaying(false);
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
  // The big Now / Next chords match the music beside them: full screen and Practice show the player's own part, so the chord is named in it too.
  const barWritten = lead.transpose % 12 !== 0 && (stage || settings.tab === 'practice');
  const nowName = (symbol: string) => pretty(barWritten ? (writtenContext(lead, chart.bars[safeBar].key, symbol).symbol ?? symbol) : display(symbol));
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
  /** A fiddle tune gets a string band behind it (bass on the beat, a chop off it), and a solo its own drums. */
  const feelFor = (text: string): Partial<Settings> => {
    if (FIDDLE_TUNES.some((t) => t.text === text)) return { style: 'straight', groove: 'boom-chick' };
    const groove = grooveById(SOLO_GROOVE[SOLOS.find((s) => s.text === text)?.id ?? '']);
    return groove ? { style: groove.feel, groove: groove.id } : { style: null };
  };
  const loadChart = (text: string, how: Partial<Settings> = {}) => update({ session: null, choruses: settings.session ? 0 : settings.choruses, chartText: text, tempo: null, ...feelFor(text), barOneAt: 0, isDrill: false, keyShift: 0, loop: null, ...how });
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

  /** On to another drill: the next in the playlist, or with none on, the next pattern (then the next scale). Playing carries on. */
  const goDrill = (to: 1 | -1 | { at: number }, play = playing) => {
    const s = drillLists();
    const list = listNow(s);
    // the chart goes in with the drill, so your tempo stays
    const load = (drill: DrillOptions) => update({ drill, chartText: buildDrill(drill, drillInstrument), tempo });
    band.stop();
    setPlaying(false);
    setPos({ bar: 0, span: 0, beatInBar: 0, countIn: null });
    if (list) {
      const n = list.items.length;
      const at = typeof to === 'number' ? (s.at + to + n) % n : to.at;
      setDrillLists({ ...s, at });
      load(drillOf(list.items[at], settings.drill));
    } else load(neighbour(settings.drill, typeof to === 'number' ? to : 1));
    if (play) setStartTick((t) => t + 1);
  };
  /** The drills left in the playlist play one after another; the last one ends it. */
  drillDone.current = () => {
    const s = drillLists();
    const list = listNow(s);
    if (list && s.at < list.items.length - 1) goDrill(1, true);
    else if (list) goDrill({ at: 0 }, false);
  };

  // ── Navigation ───────────────────────────────────────────────────────
  const [picking, setPicking] = useState(false);
  /** The drop-down under Read it: which part to read. */
  const [partOpen, setPartOpen] = useState(false);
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
    window.scrollTo(0, 0);
    // a lesson piece on the stand comes along in the new instrument's own notes
    const on = settings.isDrill ? undefined : sightPieceOf(settings.chartText);
    const mine = on && sightById(on.id, wordsFor(instrumentDef(id, readsAs ?? reads)), id)?.text;
    update({ instruments: [id, ...settings.instruments.filter((i) => i !== id)].slice(0, 1), chosen: true, voicingTab: id === 'guitar' ? 'guitar' : 'piano', ...(readsAs ? { clarinetReads: readsAs } : {}), ...(mine ? { chartText: mine, keyShift: 0 } : {}),
      // a fiddle comes out of its case with a fiddle tune on the stand
      ...(id === 'fiddle' && !settings.isDrill && settings.chartText === PRESETS[0].text ? { chartText: FIDDLE_TUNES[0].text, keyShift: 0, tempo: null, ...feelFor(FIDDLE_TUNES[0].text) } : {}),
      // and its first scale is D, on two open strings
      ...(id === 'fiddle' && JSON.stringify(settings.drill) === JSON.stringify(DEFAULT_SETTINGS.drill) ? { drill: { ...settings.drill, tonicPc: 2 } } : {}) });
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
  /** The player's own song back on the stand, if a drill is there now. */
  const songBack = (): Partial<Settings> => (settings.isDrill ? { chartText: settings.songText || PRESETS[0].text, isDrill: false, tempo: null, style: null } : {});
  /** Jam: the notes that fit, over a song. Opens full screen and starts. */
  const startJam = (jam: Partial<Settings['night']['jam']> = {}, more: Partial<Settings> = {}, mode = settings.night.mode) => {
    band.stop();
    setPlaying(false);
    // a newer player starts below full speed, unless a tempo has been chosen
    const back = songBack();
    const next = parseChart(more.chartText ?? back.chartText ?? settings.chartText).chart;
    const chosenTempo = 'tempo' in more ? more.tempo : settings.isDrill ? null : settings.tempo;
    const slow = gentleTempo(next.tempo, levelNow.current);
    const gentle = chosenTempo === null && slow !== next.tempo ? { tempo: slow } : {};
    update({ ...back, session: null, ...more, ...gentle, night: { ...settings.night, mode, jam: { ...settings.night.jam, play: 'free', ...jam } } });
    enterNight();
    setStartTick((t) => t + 1);
  };
  /** One tap to fewer sharps and flats on this instrument, and back. */
  const easyBy = useMemo(() => (settings.isDrill ? 0 : easyShiftOf(parsed.chart, lead)), [settings.isDrill, parsed, lead]);
  const easyKey = easyBy && !running ? { on: settings.keyShift === easyBy, label: keyLabel(transposeKey(parsed.chart.key, easyBy + lead.transpose)), go: () => update({ keyShift: settings.keyShift === easyBy ? 0 : easyBy }) } : null;
  const startEcho = () => startJam({ play: 'echo', notation: 'staff', motion: 'scroll' });
  /** The song that was open before chord swaps, put back on the way out. */
  const beforeSwaps = useRef<Partial<Settings> | null>(null);
  const startSwaps = () => {
    const p = PROGRESSIONS[0];
    const { chartText, tempo: was, style: feel, keyShift, loop, practice } = settings;
    beforeSwaps.current = settings.isDrill ? { chartText: settings.songText || PRESETS[0].text, tempo: null, style: null, keyShift, loop, practice } : changesOf(chartText) ? null : { chartText, tempo: was, style: feel, keyShift, loop, practice };
    startJam({ material: 'arpeggio' }, { chartText: changesChart(p.id, 'plain'), isDrill: false, loop: null, keyShift: 0, tempo: null, style: null, practice: { ...settings.practice, tempoStep: 0, keyStep: 0, nextVersion: true } });
  };
  /** The player's own instrument as a part in With friends and in recordings. */
  const myPart: PartId =
    lead.id === 'clarinet' ? (reads === 'c' ? 'clarinet-c' : 'clarinet') : lead.id === 'fiddle' ? 'violin' : lead.id === 'piano' ? 'keys' : (lead.id as PartId);
  // until someone changes the players, With friends opens with yours
  const untouched = !settings.jamPlayers?.length || JSON.stringify(settings.jamPlayers) === JSON.stringify(DEFAULT_SETTINGS.jamPlayers);
  const jamPlayers = untouched ? firstPlayers(myPart) : settings.jamPlayers;
  const openJamRoom = () => {
    update({ ...songBack(), source: 'band' });
    setJamRoom(true);
  };
  /** Read the song: engraved notes across the whole screen. */
  const startReading = () => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    enterStage();
    setStartTick((t) => t + 1);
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
  const leaveNight = () => {
    if (running) return endRun();
    setStartTick(0);
    band.stop();
    setPlaying(false);
    if (beforeSwaps.current && changesOf(settings.chartText)) update(beforeSwaps.current);
    beforeSwaps.current = null;
    setNight(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  };
  const leaveStage = () => {
    if (running) return endRun();
    setStartTick(0);
    band.stop();
    setPlaying(false);
    setStage(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  };
  const keyHandler = useRef<(e: KeyboardEvent) => void>(() => undefined);
  keyHandler.current = (e) => {
    const tag = (e.target as HTMLElement | null)?.tagName ?? '';
    if (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(tag)) return;
    if (e.key === ' ' && settings.tab !== 'tune') {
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
  // On the course, the neck and the keys show only the notes of the piece.
  const lessonPcs = useMemo(() => (running?.plan.courseDay ? new Set(laneLine.map((n) => mod12(n.midi + lead.transpose))) : null), [running?.plan.courseDay, laneLine, lead.transpose]);
  const stageTones = lessonPcs ? leadTones.filter((t) => lessonPcs.has(t.pc)) : leadTones;
  const presetId = PRESETS.find((p) => p.text === settings.chartText)?.id ?? sightPieceOf(settings.chartText)?.id ?? lib.songs.find((x) => x.text === settings.chartText)?.id ?? '';

  // ── Today's plan, and how things went ─────────────────────────────────
  const prog = useProgress();
  const todayKey = dayKey(new Date());
  const playLevel = levelOf(prog, lead.id as PlanInst, settings.sessionLevel);
  levelNow.current = pathOf(prog, lead.id as PlanInst) === 'course' ? 1 : playLevel;
  const planInput = useMemo<PlanInput>(
    () => ({
      inst: lead.id as PlanInst,
      readsInC: sightWords === 'c',
      items: Object.values(prog.items),
      today: todayKey,
      date: new Date(),
      level: playLevel,
      // songs to jam on: the starred ones, then the built-in changes
      songs: [...new Set([...lib.favs.filter((id) => !/^(sr|wu|new)-/.test(id)), ...JAM_SONGS])],
      tunes: tunesFor(new Date(), lead.id),
      easy: (id) => {
        const text = PRESETS.find((x) => x.id === id)?.text;
        return text ? easyShiftOf(parseChart(text).chart, lead) : 0;
      },
      size: (ref) => {
        const text = ref.kind === 'drill' ? buildDrill({ ...DEFAULT_DRILL, ...ref.drill }, drillInstrument) : (PRESETS.find((x) => x.id === ref.id)?.text ?? sightById(ref.id, sightWords, lead.id)?.text ?? library().songs.find((x) => x.id === ref.id)?.text);
        if (!text) return null;
        const { chart: c } = parseChart(text);
        return { beats: totalBeats(c), tempo: gentleTempo(c.tempo, playLevel) };
      },
    }),
    [lead, sightWords, prog, todayKey, playLevel, lib.favs, drillInstrument],
  );
  const { plan, done: planDone } = useMemo(() => todaysPlan(planInput), [planInput]);
  const songText = (id: string) => PRESETS.find((x) => x.id === id)?.text ?? sightById(id, sightWords, lead.id)?.text ?? library().songs.find((x) => x.id === id)?.text;
  const refTitle = (ref: Ref) => {
    if (ref.kind === 'drill') return `${(MATERIALS.find((m) => m.id === ref.drill.material)?.label ?? 'Scale').replace(/^Five-finger position \(major\)/, 'Five notes').replace(/^Broken triad.*/, 'Chord notes').replace(/ \(.*\)$/, '')} in ${pretty(tonicFor(ref.drill.tonicPc, 'major'))}`;
    const text = songText(ref.id);
    const name = text ? parseChart(text).chart.title.replace(/ \([^)]*\)$/, '').replace(ref.keyShift ? /: [A-G][♭♯]?\b.*$/ : /$^/, '') : 'A song';
    return ref.loop ? `${name} · bars ${ref.loop[0] + 1}–${ref.loop[1] + 1}` : name;
  };
  const stepTitle = (s: PlanStep) => (/^new-/.test(s.ref.kind === 'song' ? s.ref.id : '') ? 'Something new to read' : (s.title ?? refTitle(s.ref)));

  const startStep = (p: Plan, i: number, how: { tempo?: number; solo?: boolean } = {}) => {
    const st = p.steps[i];
    const text = st.ref.kind === 'song' ? songText(st.ref.id) : '';
    if (text === undefined) return;
    if (!beforeRun.current) {
      const { keyShift, loop, jazz: jz, subs, style: sty, tempo: tmp, practice, mix } = settings;
      beforeRun.current = { mix, keyShift, loop, jazz: jz, subs, style: settings.isDrill ? null : sty, tempo: settings.isDrill ? null : tmp, practice, songText: settings.isDrill ? settings.songText : settings.chartText, tab: settings.tab };
    }
    band.stop();
    setPlaying(false);
    const ownMix = beforeRun.current.mix ?? settings.mix;
    const full = st.ref.kind === 'song' ? parseChart(text).chart.tempo : null;
    const slow = full === null ? null : gentleTempo(full, levelNow.current);
    const common: Partial<Settings> = { mix: st.kind === 'alone' ? { ...ownMix, melody: false } : ownMix, session: null, tab: 'practice', ...(text ? feelFor(text) : { style: null }), barOneAt: 0, jazz: 0, subs: [], practice: { tempoStep: 0, keyStep: 0 }, lineKind: 'melody', tempo: how.tempo ?? st.tempo ?? (slow === full ? null : slow), songText: beforeRun.current.songText };
    let chartText: string;
    if (st.ref.kind === 'drill') {
      const drill = { ...settings.drill, start: undefined, ...st.ref.drill };
      chartText = buildDrill(drill, drillInstrument);
      update({ ...common, drill, chartText, isDrill: true, loop: null, keyShift: 0 });
    } else {
      chartText = text;
      update({ ...common, chartText, isDrill: false, loop: st.ref.loop, keyShift: st.ref.keyShift, ...(st.kind === 'jam' ? { night: { ...settings.night, jam: { ...settings.night.jam, play: 'free', ...(p.courseDay ? { material: 'triad' as const, span: 'one' as const } : {}) } } } : {}) });
    }
    setRun({ plan: p, i, text: chartText, solo: how.solo });
    if (st.kind === 'jam') {
      setStage(false);
      enterNight();
    } else {
      setNight(false);
      enterStage();
    }
    setStartTick((t) => t + 1);
  };
  /** Back to where it was started (Home, or Practice), with the player's own song put back behind it. */
  const endRun = () => {
    band.stop();
    setPlaying(false);
    setStartTick(0);
    setRun(null);
    setStage(false);
    setNight(false);
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    // the course's place on the instrument is only for the course
    const rest0: Partial<Settings> = {};
    if (settings.drill.start !== undefined) rest0.drill = { ...settings.drill, start: undefined };
    const { songText: mine, tab: from, tempo: was, style: feel, ...rest } = beforeRun.current ?? {};
    beforeRun.current = null;
    if (from === 'practice') update({ ...rest, ...rest0, ...(mine ? { songText: mine } : {}), tab: 'practice', chartText: drillText, isDrill: true, tempo: null, style: null });
    else update({ ...rest, ...rest0, tab: 'home', chartText: mine || PRESETS[0].text, isDrill: false, tempo: was ?? null, style: feel ?? null });
    window.scrollTo({ top: 0 });
  };
  const rateNow = (ref: Ref, target: number, at: number) => (feel: 0 | 1 | 2) => rate({ id: refId(lead.id, ref), inst: lead.id, title: refTitle(ref), ref, target }, { day: dayKey(new Date()), tempo: at, feel });
  runNext.current = () => {
    if (!running) return;
    const { plan: p, i, solo } = running;
    const st = p.steps[i];
    if (!solo) stepDone(planInput, p, st.id);
    const nextAt = solo ? -1 : p.steps.findIndex((s) => s.id !== st.id && !planDone.includes(s.id));
    const last = !solo && nextAt < 0;
    askFeel({
      title: `${stepTitle(st)} · ${tempo} bpm`,
      onFeel: st.kind === 'jam' ? undefined : rateNow(st.ref, st.ref.kind === 'drill' ? DRILL_TARGET : parsed.chart.tempo, tempo),
      note: last
        ? { big: p.courseDay ? `Day ${p.courseDay} done!` : 'Done for today!', small: p.courseDay ? (p.courseDay < COURSE_DAYS ? `Tomorrow: ${courseTitle(p.courseDay + 1).toLowerCase()}` : "You're reading music. An everyday plan takes it from here.") : undefined }
        : st.kind === 'jam'
          ? { big: 'Nice playing.' }
          : undefined,
      after: (item) => [
        nextAt >= 0 ? { label: `Next: ${stepTitle(p.steps[nextAt])}`, go: () => startStep(p, nextAt) } : { label: 'Finish', go: endRun },
        { label: item ? `Again at ${item.next}` : 'Again', go: () => startStep(p, i, { tempo: item?.next, solo }) },
      ],
      onClose: endRun,
    });
  };
  const practiseItem = (x: Item) => startStep({ courseDay: null, title: '', steps: [{ id: x.id, kind: 'back', title: x.title, ref: x.ref, tempo: x.next, times: 2, help: null }] }, 0, { solo: true });
  const songNow = parseChart(settings.isDrill ? settings.songText || PRESETS[0].text : settings.chartText).chart.title.replace(/ \([^)]*\)$/, '');
  /** A fresh piece at the player's level, full screen, then "how did that go?". */
  const readNew = () => {
    const seed = Math.floor(Math.random() * 9000) + 1;
    startStep({ courseDay: null, title: '', steps: [{ id: 'read-new', kind: 'learn', ref: { kind: 'song', id: `new-${playLevel}-${seed}`, keyShift: 0, loop: null }, tempo: null, times: 2, help: null }] }, 0, { solo: true });
  };
  const doors: Door[] = [
    { id: 'jam', label: 'Jam', what: `on ${songNow}`, pic: 'jam', go: () => startJam() },
    lead.id === 'fiddle'
      ? { id: 'songs', label: 'Fiddle tunes', what: `${FIDDLE_TUNES.length} to learn, and every song`, pic: 'violin', go: () => (goTab('play'), setSongSheet(true)) }
      : { id: 'songs', label: 'Play a song', what: 'pick one, read it', pic: 'tune', go: () => goTab('play') },
    { id: 'read', label: 'Sight-read', what: 'a new piece', pic: 'sight', go: readNew },
    { id: 'scales', label: 'Scales', what: 'any key', pic: 'scale', go: () => goTab('practice') },
    ...(lead.view === 'wind' ? [{ id: 'echo', label: 'Echo', what: 'hear it, copy it', pic: 'echo' as const, go: startEcho }] : [{ id: 'swaps', label: 'Chord swaps', what: 'richer every time', pic: 'changes' as const, go: startSwaps }]),
    { id: 'friends', label: 'With friends', what: 'on one screen', pic: 'tv', go: openJamRoom },
    { id: 'recordings', label: 'Recordings', what: 'play along', pic: 'recordings', go: () => goTab('listen') },
    { id: 'voicings', label: 'Rich chords', what: 'voicings to learn', pic: 'chords', go: () => goTab('harmony') },
  ];
  /** The plan's own help level, until the player picks another. */
  const [helpOff, setHelpOff] = useState<string | null>(null);
  const stepNow = running?.plan.steps[running.i];
  /** On to the next step of the plan before this one has run its course. */
  const stepOn = () => {
    band.stop();
    setPlaying(false);
    runNext.current();
  };
  const readHelp = stepNow?.help && helpOff !== running?.plan.title ? stepNow.help : settings.readHelp;
  const pickHelp = (id: Settings['readHelp']) => {
    setHelpOff(running?.plan.title ?? null);
    update({ readHelp: id });
  };
  // Ordinary playing gets asked too: a small bar, after a good stretch of one piece or drill.
  const freeRef: Ref | null = settings.isDrill ? { kind: 'drill', drill: settings.drill } : presetId ? { kind: 'song', id: presetId, keyShift: settings.keyShift, loop: looping ? shareLoopOf(settings.loop) : null } : null;
  const reading = !(night && !nightKeys && settings.night.jam.play !== 'tune');
  const askable = freeRef && !running && !settings.session && !jamRoom && reading;
  const stretch = useRef({ id: '', secs: 0 });
  const freeId = freeRef ? refId(lead.id, freeRef) : '';
  useEffect(() => {
    if (counting) {
      askFeel(null);
      if (stretch.current.id !== freeId) stretch.current = { id: freeId, secs: 0 };
      const from = Date.now();
      return () => {
        stretch.current.secs += (Date.now() - from) / 1000;
      };
    }
    if (askable && stretch.current.id === freeId && stretch.current.secs >= ASK_AFTER) {
      stretch.current = { id: '', secs: 0 };
      askFeel({
        quiet: true,
        title: `${refTitle(freeRef)} · ${tempo} bpm`,
        onFeel: rateNow(freeRef, settings.isDrill ? DRILL_TARGET : parsed.chart.tempo, tempo),
        after: (item) =>
          item
            ? [
                {
                  label: `Again at ${item.next}`,
                  go: () => {
                    update({ tempo: item.next });
                    setStartTick((t) => t + 1);
                  },
                },
              ]
            : [],
      });
    }
    // only when the playing starts or stops
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [counting]);

  const beatDots = Array.from({ length: chart.beatsPerBar }, (_, i) => i);

  const TABS: { id: Settings['tab']; label: string; icon: PicName; hint: string }[] = [
    { id: 'home', label: 'Home', icon: 'home', hint: "Today's plan, and everything you can play" },
    { id: 'play', label: 'Songs', icon: 'songs', hint: 'Play a song with the band: pick one, press play, see what to play' },
    { id: 'practice', label: 'Practice', icon: 'practice', hint: 'Warm-ups, scales, arpeggios and finger exercises' },
    { id: 'jam', label: 'Jam', icon: 'jamtab', hint: 'Learn to improvise, alone or with friends' },
  ];

  if (!settings.chosen || picking) {
    return (
      <div className="app">
        <PickInstrument current={settings.chosen ? lead.id : null} reads={reads} onPick={chooseInstrument} onCancel={() => setPicking(false)} />
      </div>
    );
  }

  const songs: SongEntry[] = [...BUILT_IN, ...sightList.map((x) => ({ id: x.id, title: x.title, group: `Sight-reading · level ${x.level}` }))];
  const pickSong = (id: string) => {
    const text = PRESETS.find((x) => x.id === id)?.text ?? sightList.find((x) => x.id === id)?.text ?? library().songs.find((x) => x.id === id)?.text; // the shelf as it is now: a song may have been added a moment ago
    if (!text) return;
    loadChart(text);
    const full = parseChart(text).chart.tempo;
    const slow = gentleTempo(full, levelNow.current);
    if (slow !== full) update({ tempo: slow });
    playedSong(id);
  };
  const shareLoop = settings.loop && !(Math.min(...settings.loop) <= 0 && Math.max(...settings.loop) >= parsed.chart.bars.length - 1) ? ([Math.min(...settings.loop), Math.max(...settings.loop)] as [number, number]) : null;
  const songSheets = (
    <>
      {songSheet && <SongPicker fiddler={lead.id === 'fiddle'} builtIn={songs} currentId={settings.isDrill ? '' : presetId} onPick={pickSong} onShared={loadShared} onEdit={night ? undefined : () => setEditing(true)} onClose={() => setSongSheet(false)} />}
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
    const steps = routineSteps(routine, sightList, level, day, sightWords === 'c' ? 'c' : 'bb');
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
  const sessionSteps = settings.session ? routineSteps(settings.session.routine ?? 'session', sightList, settings.session.level, settings.session.day, sightWords === 'c' ? 'c' : 'bb') : [];
  const startWarmup = (level: number) => loadSessionStep(level, dayNumber(new Date()), 0, true, 'warmup');
  const session =
    lead.id === 'clarinet'
      ? {
          plan: (level: number) => buildSession(sightList, level, dayNumber(new Date()), sightWords === 'c' ? 'c' : 'bb'),
          level: settings.session?.level ?? settings.sessionLevel,
          at: settings.session ? settings.session.step : null,
          steps: sessionSteps,
          onLevel: (level: number) => update({ sessionLevel: level }),
          onStart: (level: number) => loadSessionStep(level, dayNumber(new Date()), 0, true),
          onWarmup: startWarmup,
          routine: settings.session?.routine ?? 'session',
          warmups: (level: number) => routineSteps('warmup', sightList, level, dayNumber(new Date()), sightWords === 'c' ? 'c' : 'bb'),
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
    lead.view === 'wind' ? (onStarted: () => void) => (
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
    lead.view === 'wind'
      ? {
          pieces: sightList,
          levels: sightLevels(sightWords, lead.id),
          currentId: settings.isDrill ? undefined : sightPieceOf(settings.chartText)?.id,
          current: settings.isDrill ? undefined : (() => {
            const on = sightPieceOf(settings.chartText);
            return on ? sightById(on.id, sightWords, lead.id) : undefined;
          })(),
          bars: parsed.chart.bars.length,
          loop: settings.loop,
          onLoop: (loop: [number, number] | null) => {
            update({ loop });
            if (!playing) setPos({ bar: 0, span: 0, beatInBar: 0, countIn: null });
          },
          onPick: (id: string) => {
            const x = sightById(id, sightWords, lead.id);
            if (x) update({ session: null, choruses: settings.session ? 0 : settings.choruses, chartText: x.text, tempo: null, barOneAt: 0, isDrill: false, keyShift: 0, loop: null, night: { ...settings.night, jam: { ...settings.night.jam, play: 'tune', notation: 'staff' } } });
          },
        }
      : undefined;
  /** Read the clarinet in B♭ or in C. A sight-reading piece on the stand is reworded to match (same music). */
  const setReads = (to: ClarinetReads) => {
    const on = settings.isDrill ? undefined : sightPieceOf(settings.chartText);
    const text = on ? sightById(on.id, wordsFor(instrumentDef(lead.id, to)), lead.id)?.text : undefined;
    update({ clarinetReads: to, ...(text && text !== settings.chartText ? { chartText: text } : {}) });
  };
  const nightSong = settings.isDrill ? null : (
    <>
      <SongMenu written={parsed.chart} settings={settings} tempo={tempo} update={update} onSongs={() => setSongSheet(true)} onShare={() => setSharing(true)} nowBar={songBar} readShift={nightKeys ? 0 : lead.transpose} easyKey={easyKey} dark />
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
      guitar={lead.id === 'guitar'}
      groove={groove?.id ?? style}
      own={parsed.chart.style}
      chosen={settings.style !== null}
      onGroove={(x) => update(x ? { style: x.feel, groove: x.id } : { style: null, groove: null })}
      tempo={tempo}
      ownTempo={parsed.chart.tempo}
      onTempo={(t) => update({ tempo: t })}
      jazz={jazz}
      onJazz={(level) => update({ jazz: level })}
      mix={settings.mix}
      onMix={(mix) => update({ mix, ...(mix.melody && !settings.levels.lead ? { levels: { ...settings.levels, lead: 0.6 } } : {}) })}
      lead={{ name: lead.short.toLowerCase(), pic: INST_PIC[lead.id] ?? 'tune' }}
      leadLevel={settings.levels.lead}
      onLeadLevel={(v) => update({ mix: { ...settings.mix, melody: v > 0 }, levels: { ...settings.levels, lead: v } })}
      human={settings.human}
      onHuman={(human) => update({ human })}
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
          myPart={lead.view === 'wind' ? myPart : 'keys'}
          onFix={(analysis) => {
            const next = { ...listening, analysis };
            setListening(next);
            void saveSong(next).catch(() => undefined);
          }}
          onChart={() => {
            const { ids } = importSongs([{ title: listening.title, text: chartOf(listening.analysis), from: 'typed' }]);
            setListening(null);
            pickSong(ids[0]);
            goTab('play');
          }}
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
          players={jamPlayers}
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
          easyKey={easyKey}
          onStepOn={running ? stepOn : undefined}
          marks={{ line: settings.pageLine, light: settings.lightNotes }}
          onMarks={(m) => update({ pageLine: m.line, lightNotes: m.light })}
          onStop={stopPlay}
          songMenu={nightSong}
          bandMenu={nightBand}
          sight={sight}
          session={session}
          scaleWarmup={scaleWarmup}
          echo={echo}
          reads={reads}
          onReads={readsAs(lead.id) ? setReads : undefined}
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
  const ahead = chartKeys ? keyAhead(chartKeys, safeBar, safeSpan) : null;
  const keyNow = ahead && ahead.now !== null ? chartKeys!.centres[ahead.now] : null;
  const keyNext = ahead && ahead.next !== null ? chartKeys!.centres[ahead.next] : null;
  const keysSummary = !settings.keyColours ? (
    'colours off'
  ) : chartKeys && chartKeys.centres.length ? (
    <span className="kc-legend">
      {chartKeys.centres.map((c) => (
        <span key={c.slot} className={`kc-chip${ahead?.now !== null && ahead?.now !== undefined && chartKeys.centres[ahead.now] === c ? ' at' : ''}`} style={{ ['--kc' as string]: `var(--kc-${c.slot % 7})` }}>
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
    { id: 'band', label: 'Band', pic: 'band', now: (groove ?? grooveById(style))?.label ?? style },
    { id: 'chart', label: 'Chart', pic: 'chart', now: transposer ? (showWritten ? `For ${transposer.short.toLowerCase()}` : 'Concert') : settings.keyColours ? 'Key colors' : 'Plain' },
  ];

  const partView = settings.partView === 'sheet' || settings.partView === 'both' ? settings.partView : 'lane';
  // full screen shows everything where there is room; a phone keeps to what the player chose
  const roomy = stage && size.w > 700 && size.h > size.w; // an iPad held upright: the scrolling music, and the page under it
  const pageView = stage && settings.readView === 'page';
  const tuneOn = settings.mix.melody && settings.levels.lead > 0;
  const showLane = stage ? !pageView : partView !== 'sheet';
  const showSheet = stage ? pageView || roomy : partView !== 'lane';
  const partBits = [isPiano ? (settings.hands === 'right' ? 'right hand' : settings.hands === 'left' ? 'left hand' : 'both hands') : null, isPiano && settings.pianoFingers ? 'finger numbers' : null, lead.view === 'wind' && settings.laneFingerings ? 'fingering under every note' : null, lead.transpose % 12 !== 0 && settings.concertGhost ? 'concert pitch faded' : null].filter(Boolean);
  const partSummary = [partView === 'sheet' ? 'sheet music' : partView === 'both' ? 'moving staff and sheet music' : 'moving staff', ...partBits].join(' · ');

  const partPic = (id: Settings['lineKind']) => (({ melody: 'tune', arpeggio: 'run', scale: 'scale', guide: 'm-guide' }) as Record<string, PicName>)[id] ?? 'run';
  const partName = LINE_KINDS.find((k) => k.id === lineKind)?.label ?? 'Melody';
  /** The melody dial: as written, or with the quick notes left out. */
  const easeTiles = eases.length > 1 && lineKind === 'melody' && (
    <Tiles label="The melody" cols={eases.length} items={EASES.filter((x) => eases.includes(x.id)).map((x): Tile => ({ id: String(x.id), label: x.label, pic: (['e-0', 'e-1', 'e-2', 'e-3'] as const)[EASES.indexOf(x)], title: x.hint, on: ease === x.id, onClick: () => setEase(x.id) }))} />
  );
  const laneAndSheet = (
    <section className="panel play-panel">
      <div className="panel-head">
        <h2>{tab === 'practice' ? 'Your drill' : `Your part: ${partName.toLowerCase()}`}</h2>
        {stage && (
          <div className="read-tools">
            <div className="read-set" role="group" aria-label="How the music is shown">
              <button className={pageView ? '' : 'on'} aria-pressed={!pageView} title="The music comes towards you" onClick={() => update({ readView: 'move' })}>
                <Pic name="l-staff" />
                <span>Moving</span>
              </button>
              <button className={pageView ? 'on' : ''} aria-pressed={pageView} title="The whole chart, like a page on a stand" onClick={() => update({ readView: 'page' })}>
                <Pic name="read-page" />
                <span>Page</span>
              </button>
            </div>
            <div className="read-set read-tune">
              <button className={tuneOn ? 'on' : ''} aria-pressed={tuneOn} title={tuneOn ? 'The band plays your line with you. Tap to play it alone' : 'Hear your line with the band'} onClick={() => update({ mix: { ...settings.mix, melody: !tuneOn }, levels: { ...settings.levels, lead: settings.levels.lead || 0.6 } })}>
                <Pic name="tune" />
                <span>{tuneOn ? 'Melody' : 'Melody off'}</span>
              </button>
              <input type="range" aria-label="Melody volume" min={0} max={1.5} step={0.05} value={tuneOn ? settings.levels.lead : 0} onChange={(e) => update({ mix: { ...settings.mix, melody: Number(e.target.value) > 0 }, levels: { ...settings.levels, lead: Number(e.target.value) } })} />
            </div>
            <button className={`btn read-help-btn${helpOpen ? ' on' : ''}`} aria-expanded={helpOpen} aria-controls="read-help" title="Names, colors, fingerings, and how big the music is" onClick={() => setHelpOpen(!helpOpen)}>
              <Pic name={`read-${readHelp}`} />
              <span>Views</span>
            </button>
            {helpOpen && (
              <>
                <div className="read-scrim" onClick={() => setHelpOpen(false)} aria-hidden="true" />
                <div className="read-help" id="read-help" role="dialog" aria-label="Views" onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), setHelpOpen(false))}>
                  {easeTiles && <b>The melody</b>}
                  {easeTiles}
                  <b>On the notes</b>
            <div className="read-set" role="group" aria-label="How much help the notes give">
              {(
                [
                  ['names', 'Names', 'Every note named and colored by its job in the chord'],
                  ['colour', 'Colors', 'The same music without the names: read the note, the color is a hint'],
                  ['plain', 'Plain', 'Plain printed music'],
                ] as const
              ).map(([id, name, why]) => (
                <button key={id} className={readHelp === id ? 'on' : ''} aria-pressed={readHelp === id} title={why} onClick={() => pickHelp(id)}>
                  <Pic name={`read-${id}`} />
                  <span>{name}</span>
                </button>
              ))}
              {lead.view === 'wind' && !pageView && (
                <button className={settings.laneFingerings ? 'on' : ''} aria-pressed={settings.laneFingerings} title="Fingerings under the notes" onClick={() => update({ laneFingerings: !settings.laneFingerings })}>
                  <Pic name="fingering" />
                  <span>Fingers</span>
                </button>
              )}
            </div>
                  <b>While it plays</b>
                  <div className="read-set" role="group" aria-label="While it plays">
                <button className={settings.pageLine ? 'on' : ''} aria-pressed={settings.pageLine} title="A line that moves along the page with the band. Off: plain sheet music" onClick={() => update({ pageLine: !settings.pageLine })}>
                  <Pic name="read-line" />
                  <span>Line</span>
                </button>
              <button className={settings.lightNotes ? 'on' : ''} aria-pressed={settings.lightNotes} title="Each note lights up as it is played" onClick={() => update({ lightNotes: !settings.lightNotes })}>
                <Pic name="read-light" />
                <span>Light up</span>
              </button>
                  </div>
                  <b>Size</b>
            <div className="read-set" role="group" aria-label="How big the music is">
              <button className="read-size small" title="Smaller notes, more music" disabled={settings.readMore >= 2} onClick={() => update({ readMore: Math.min(2, Math.round((settings.readMore + 0.2) * 10) / 10) })}>
                <i aria-hidden="true">♪</i>
                <span>Smaller</span>
              </button>
              <button className="read-size big" title="Bigger notes" disabled={settings.readMore <= 0.6} onClick={() => update({ readMore: Math.max(0.6, Math.round((settings.readMore - 0.2) * 10) / 10) })}>
                <i aria-hidden="true">♪</i>
                <span>Bigger</span>
              </button>
            </div>
                </div>
              </>
            )}
          </div>
        )}
        {stage && <ModeButton />}
        <button className="btn stage-btn" onClick={stage ? leaveStage : enterStage} title="Space bar plays and stops">
          {stage ? <>✕<span className="nb-label"> Exit</span></> : <>⛶<span className="nb-label"> Full screen</span></>}
        </button>
      </div>
      {tab === 'practice' && <DrillBar options={settings.drill} def={lead} playing={playing} onChange={(drill) => update({ drill: { ...drill, start: undefined } })} onPlay={() => (settings.isDrill || startDrill(), void togglePlay())} onGo={goDrill} onFull={() => (settings.isDrill || startDrill(), startReading())} />}
      {showLane && stage && (
      <div className="paper lane-paper">
        <ReadingLane chart={chart} line={laneLine} def={lead} clef={hands === 'left' ? 'bass' : undefined} fingers={laneFingers} getBeat={getBeat} onNote={setLineIdx} help={readHelp} fingerings={settings.laneFingerings} more={settings.readMore} light={settings.lightNotes} mark={settings.pageLine} playing={playing} onTap={() => void togglePlay()} onScrub={scrubTo} onGrab={grab} />
      </div>
      )}
      {showLane && !stage && (
      <div className="paper lane-paper">
        <Player chart={chart} line={laneLine} def={lead} clef={hands === 'left' ? 'bass' : undefined} fingers={laneFingers} hand={hands === 'left' ? 'L' : 'R'} getBeat={getBeat} onNote={setLineIdx} ghost={settings.concertGhost} fingerRow={settings.laneFingerings} panelScale={settings.fingerScale} onPanelScale={onPanelScale} drag={{ playing, onScrub: scrubTo, onGrab: grab, onTap: () => void togglePlay() }} />
      </div>
      )}
      {stage && lead.view === 'keyboard' && (
        <div className="stage-instrument">
          <Keyboard low={hands === 'right' ? leadRegister.low : 36} high={hands === 'left' ? 71 : leadRegister.high - 1} tones={stageTones} labelMode={settings.labelMode} marks={pianoMarks} onPlay={onPlayNote} />
        </div>
      )}
      {stage && lead.view === 'fretboard' && lead.strings && (
        <div className="stage-instrument">
          <Fretboard strings={lead.strings} frets={lead.frets ?? 15} tones={stageTones} labelMode={settings.labelMode} focus={lessonPcs ? 0 : (settings.focusFret[lead.id] ?? null)} highlight={lineNote} onPlay={onPlayNote} />
        </div>
      )}
      {showSheet && (
      <>
      {showLane && <h3 className="sheet-title">Sheet music</h3>}
      <div className="paper sheet-paper">
        <SheetMusic chart={chart} line={laneLine} def={lead} clef={hands === 'left' ? 'bass' : undefined} fingers={laneFingers} lowLine={hands === 'both' ? leftLine : undefined} lowFingers={hands === 'both' ? leftFingers : undefined} active={lineIdx} bar={safeBar} follow={stage || !showLane} scale={stage ? (size.w > 700 ? 1.5 : 1.05) / (pageView ? settings.readMore : 1) : 1} names={pageView && readHelp === 'names'} plain={stage && readHelp === 'plain'} marks={!pageView || settings.pageLine} light={settings.lightNotes} getBeat={pageView ? getBeat : undefined} onNote={pageView ? setLineIdx : undefined} onPickBar={(b) => selectSpan(b, 0)} />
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
        {lead.view === 'wind' && (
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
    <div className={`app at-${tab}${stage ? ' stage' : ''}`}>
      <header className="top">
        <div className="brand">
          <Logo />
          <h1>Woodshed</h1>
        </div>
        <div className="top-actions">
        <ModeButton />
        <button className="inst-switch" onClick={() => setPicking(true)} title="Change instrument">
          <Pic name={INST_PIC[lead.id] ?? 'jam'} />
          <small>Playing</small>
          <b>
            {lead.name} <span aria-hidden="true">▾</span>
          </b>
        </button>
        </div>
      </header>
      {tab === 'home' && <TodayStrip />}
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
          <button className={`play${playing ? ' playing' : ''}`} onClick={togglePlay} aria-label={playing ? 'Pause' : 'Play'}>
            {playing ? '❚❚' : '▶'}
          </button>
          <button className="now-stop" onClick={stopPlay} aria-label="Stop and go back to the start" title="Stop and go back to the start">
            ■
          </button>
          <div className="now-chord">
            <span className="now-label">{pos.countIn !== null ? 'Count-in' : 'Now'}</span>
            <span className="now-symbol">{pos.countIn !== null ? pos.countIn : current.symbol ? nowName(current.symbol) : 'N.C.'}</span>
          </div>
          <div className="now-next">
            <span className="now-label">Next</span>
            <span className="next-symbol">{upcoming ? (upcoming.symbol ? nowName(upcoming.symbol) : 'N.C.') : '—'}</span>
          </div>
          {tab === 'play' && keyNow && (
            <div className="now-key">
              <span className="now-label">Key</span>
              <span className="nk-now" style={{ ['--kc' as string]: `var(--kc-${keyNow.slot % 7})` }}>
                {keyLabel(shownKeyOf(keyNow.key))}
              </span>
              {keyNext && ahead!.inBars <= 4 && (
                <span className="nk-next" style={{ ['--kc' as string]: `var(--kc-${keyNext.slot % 7})` }}>
                  {keyLabel(shownKeyOf(keyNext.key))} {ahead!.inBars === 0 ? 'next' : `in ${ahead!.inBars} bar${ahead!.inBars === 1 ? '' : 's'}`}
                </span>
              )}
            </div>
          )}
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
          <div className={`steppers${tab === 'practice' ? ' drills' : ''}${running ? ' run' : ''}`}>
            {running ? (
              <button
                className="btn next-drill"
                onClick={stepOn}
                title="Finish this one and carry on"
              >
                {running.solo ? 'Finish ›' : 'Next step ›'}
              </button>
            ) : tab === 'practice' ? (
              <>
                <button className="btn" onClick={() => goDrill(-1)} aria-label="Previous drill" title="Previous drill">
                  ‹
                </button>
                <button className="btn next-drill" onClick={() => goDrill(1)} title="On to the next drill">
                  Next drill ›
                </button>
              </>
            ) : (
              <>
                <button className="btn" onClick={() => step(-1)} aria-label="Previous chord">
                  ‹
                </button>
                <button className="btn" onClick={() => step(1)} aria-label="Next chord">
                  ›
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <main>
        {tab === 'home' && (
          <>
            <PlanPanel
              plan={plan}
              done={planDone}
              courseDays={prog.course[planInput.inst] ?? 0}
              path={courseDone(prog, planInput.inst) ? 'daily' : pathOf(prog, planInput.inst)}
              level={playLevel}
              titleOf={stepTitle}
              onStart={(i) => startStep(plan, i)}
              onMore={() => startStep(nextPlan(planInput), 0)}
              onPath={(p) => setPath(planInput.inst, p)}
              onLevel={(n) => setPath(planInput.inst, 'daily', n)}
            />
            <Doors doors={doors} onTune={() => goTab('tune')} />
          </>
        )}
        {(tab === 'listen' || tab === 'harmony' || tab === 'tune') && (
          <button className="page-back" onClick={() => goTab('home')}>
            ‹ Home
          </button>
        )}
        {tab === 'play' && (
          <>
            <div className="songs-flow">
            <section className="panel song-panel">
                <div className="song-pick">
                  <button className="btn song-open" onClick={() => setSongSheet(true)} aria-label={`Song: ${parsed.chart.title}. Choose another`}>
                    <span className="song-open-title">{settings.isDrill ? chart.title : parsed.chart.title}</span>
                    {!settings.isDrill && (
                      <small className="song-kind">
                        {parsed.chart.melody.length ? 'With the melody' : 'Chords only'}
                        <span>
                          <HardDots n={hardness(parsed.chart)} /> {HARD_NAMES[hardness(parsed.chart)]}
                        </span>
                      </small>
                    )}
                    <i>All songs ▾</i>
                  </button>
                  {presetId && !settings.isDrill && (
                    <button className={`btn song-star${lib.favs.includes(presetId) ? ' on' : ''}`} aria-pressed={lib.favs.includes(presetId)} aria-label={lib.favs.includes(presetId) ? 'Remove the star from this song' : 'Star this song'} title="Starred songs are kept together in the song list" onClick={() => starSong(presetId)}>
                      {lib.favs.includes(presetId) ? '★' : '☆'}
                    </button>
                  )}
                </div>
              {!settings.isDrill && (
                <div className="song-go">
                  <div className="go-stack">
                  <button className="btn go-read" onClick={startReading} title={hasMelody ? 'The notes on a stave, across the whole screen' : 'This song has chords but no written tune: read its chord notes, across the whole screen'}>
                    <Pic name={hasMelody ? 'sight' : 'run'} />
                    <b>Read it</b>
                    <i className="go-arrow" aria-hidden="true">▶</i>
                  </button>
                    <button className="part-pick" aria-expanded={partOpen} onClick={() => setPartOpen(!partOpen)} title="What you read: the tune, or an exercise on its chords">
                      <Pic name={partPic(lineKind)} />
                      <span>{partName}</span>
                      <i aria-hidden="true">{partOpen ? '▴' : '▾'}</i>
                    </button>
                  </div>
                  <button className="btn go-jam" onClick={() => startJam()} title={isPiano ? 'Rich voicings coming at you on a keyboard' : 'Every note that fits each chord, coming at you'}>
                    <Pic name="jam" />
                    <b>Jam on it</b>
                    <i className="go-arrow" aria-hidden="true">▶</i>
                  </button>
                  {partOpen && (
                    <div className="part-menu">
                      <Tiles
                        label="What you read"
                        cols={4}
                        items={LINE_KINDS.map(
                          (k): Tile => ({
                            id: k.id,
                            label: k.label,
                            pic: partPic(k.id),
                            on: lineKind === k.id,
                            disabled: k.id === 'melody' && !hasMelody,
                            title: k.id === 'melody' && !hasMelody ? 'This song has no melody yet: add one in the editor or import MusicXML.' : k.hint,
                            onClick: () => {
                              update({ lineKind: k.id });
                              setPartOpen(false);
                            },
                          }),
                        )}
                      />
                    </div>
                  )}
                  {easeTiles && <div className="ease">{easeTiles}</div>}
                </div>
              )}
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
                  <SongMenu written={parsed.chart} settings={settings} tempo={tempo} update={update} nowBar={songBar} readShift={showWritten && transposer ? transposer.transpose : 0} onShare={() => setSharing(true)} onEdit={() => setEditing(true)} easyKey={easyKey} />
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
                    <div className="seg" role="group" aria-label="Key colors on the chart">
                      <button className={settings.keyColours ? 'on' : ''} onClick={() => update({ keyColours: true })}>
                        Key colors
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
              <ChartGrid chart={chart} display={display} bar={safeBar} span={safeSpan} beatInBar={pos.beatInBar} playing={playing && pos.countIn === null} onSelect={selectSpan} keys={chartKeys} numerals={settings.keyNumerals} keyName={(k) => keyShort(shownKeyOf(k))} keyFull={(k) => keyLabel(shownKeyOf(k))} />
              {settings.keyColours && !settings.isDrill && <div className="chart-keys">{keysSummary}</div>}
            </section>
            {laneAndSheet}
            </div>

            <Fold id="fit-section" label="Notes that fit right now" summary={`${current.symbol ? nowName(current.symbol) : 'N.C.'} on your ${lead.short.toLowerCase()} · ${fitSummary}`} className="fold-section" verb="Open">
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
                onReads={readsAs(id) ? setReads : undefined}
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
            <GettingBetter items={planInput.items.filter((x) => x.inst === lead.id)} onPlay={practiseItem} />
            {laneAndSheet}
          </>
        )}

        {tab === 'harmony' && (
          <>
            <VoicingsPanel
              symbol={current.symbol}
              song={parsed.chart.title}
              chords={[...new Set(chart.bars.flatMap((b) => b.spans.map((c) => c.symbol)).filter((x): x is string => !!x))]}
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
            players={jamPlayers}
            song={songNow}
            keys={isPiano}
            onEcho={lead.view === 'wind' ? startEcho : undefined}
            onSwaps={lead.view === 'wind' ? undefined : startSwaps}
            onJam={() => startJam()}
            onSongs={() => {
              goTab('play');
              setSongSheet(true);
            }}
            onJamRoom={openJamRoom}
            onStep={(st) => {
              if (st === 'space') startJam({ material: 'arpeggio' }, { chartText: PRESETS.find((x) => x.id === 'jazz-blues-f')!.text, isDrill: false, loop: null, keyShift: 0, tempo: 72, style: null });
              else if (st === 'roots' || st === 'chords') startJam({ material: st === 'roots' ? 'rootFifth' : 'arpeggio' });
              else startJam({}, {}, st);
            }}
          />
        )}

        {tab === 'tune' && <TunePage key={lead.id} lead={lead} />}

        {tab === 'listen' && (
          <ListenTab onSongs={() => goTab('play')}
            onOpen={(id) => {
              band.stop();
              void getSong(id).then((s) => s && setListening(s));
            }}
          />
        )}

      </main>

      <TellJack playing={lead.short} />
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
