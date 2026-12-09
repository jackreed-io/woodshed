import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Band, BandState } from './audio/band';
import { ChartEditor } from './components/ChartEditor';
import { ChartGrid } from './components/ChartGrid';
import { DrillBar } from './components/DrillBar';
import { Fretboard } from './components/Fretboard';
import { Keyboard } from './components/Keyboard';
import { SheetMusic } from './components/SheetMusic';
import { VoicingsPanel } from './components/VoicingsPanel';
import { SubsPanel } from './components/SubsPanel';
import { TrainerPanel } from './components/TrainerPanel';
import { ReharmRush } from './components/ReharmRush';
import { NightJam } from './components/NightJam';
import { CompFn, NightKeys } from './components/NightKeys';
import { SubId, REHARM_LEVELS, reharmLevel, reharmoniseSome } from './theory/subs';
import { keyChoices, nearestShift, sliceChart, transposeChart } from './theory/arrange';
import { InstrumentPanel } from './components/InstrumentPanel';
import { Player } from './components/Player';
import { YouTubePanel } from './components/YouTubePanel';
import { PRESETS } from './data/presets';
import { InstrumentId, INSTRUMENT_ORDER, INSTRUMENTS, registerOf } from './instruments/defs';
import { writtenContext } from './instruments/transpose';
import { locate, nextChange, parseChart, STYLES, StyleId } from './theory/chart';
import { buildExercise, LINE_KINDS, LineKind } from './theory/exercises';
import { parseChord } from './theory/chords';
import { buildDrill } from './theory/drills';
import { pianoFingering } from './theory/fingering';
import { LineNote, noteAt } from './theory/melody';
import { keyLabel, mod12, pretty } from './theory/keys';
import { buildToneSet, LayerId, LAYERS, Role, ROLE_LABELS } from './theory/layers';
import { Settings, useSettings } from './state/settings';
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
  const reharm = useMemo(() => reharmoniseSome(arranged, settings.subs, settings.reharmEvery), [arranged, settings.subs, settings.reharmEvery]);
  const chart = reharm.chart;
  const reharmNow = reharmLevel(settings.subs, settings.reharmEvery);
  const tempo = settings.tempo ?? chart.tempo;
  const style: StyleId = settings.style ?? chart.style;

  const [playing, setPlaying] = useState(false);
  const [pos, setPos] = useState<Position>({ bar: 0, span: 0, beatInBar: 0, countIn: null });
  const [editing, setEditing] = useState(false);
  const [ytControls, setYtControls] = useState<{ toggle: () => void } | null>(null);

  // The scrolling player is written for the first instrument that is switched on.
  const lead = INSTRUMENTS[settings.instruments[0] ?? 'clarinet'];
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
  const ytBeat = useRef<number | null>(null);

  // The audio callbacks read the latest state through this ref.
  // ── Night Keys: the piano voicing highway ─────────────────────────────
  const [night, setNight] = useState(false);
  // Keyboard players get Night Keys; clarinet, guitar and bass get the jam road.
  const nightKeys = night && lead.view === 'keyboard';
  const nightComp = useRef<CompFn | null>(null);
  const nightLine = useMemo(() => (chart.melody.length ? chart.melody : buildExercise(chart, chart.key, 'guide', 60)), [chart]);
  const nightFingers = useMemo(() => pianoFingering(nightLine.map((n) => n.midi), 'R'), [nightLine]);

  const bandState = (): BandState => ({
    chart,
    style,
    tempo,
    mix: nightKeys ? { ...settings.mix, keys: true } : settings.mix,
    countIn: settings.countIn,
    line: nightKeys ? nightLine : bandLine,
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
      return;
    }
    // One eighth-note before the top, so the band's next bar is already in the new key and tempo.
    if ((step + 1) % steps === 0 && !(settings.choruses > 0 && step + 1 === settings.choruses * steps)) {
      const { tempoStep, keyStep } = settings.practice;
      if (tempoStep || (keyStep && !settings.isDrill)) update({ ...(tempoStep ? { tempo: Math.min(320, tempo + tempoStep) } : {}), ...(keyStep && !settings.isDrill ? { keyShift: nearestShift(settings.keyShift + keyStep) } : {}) });
    }
  };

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

  // A different chart: stop and go back to the top.
  useEffect(() => {
    band.stop();
    setPlaying(false);
    setPos({ bar: 0, span: 0, beatInBar: 0, countIn: null });
  }, [band, settings.chartText, settings.loop]);

  useEffect(() => () => band.stop(), [band]);

  // Load the instrument samples on the first tap anywhere, so Play starts with the real band.
  useEffect(() => {
    const warm = () => void band.warmUp().catch(() => undefined);
    window.addEventListener('pointerdown', warm, { once: true });
    return () => window.removeEventListener('pointerdown', warm);
  }, [band]);

  const togglePlay = async () => {
    if (settings.source === 'youtube') {
      ytControls?.toggle();
      return;
    }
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

  const selectSpan = (bar: number, span: number) => {
    if (playing && settings.source === 'band') band.seekBar(bar);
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

  const onYouTubeBeat = useCallback(
    (beat: number | null, isPlaying: boolean) => {
      ytBeat.current = beat;
      setPlaying(isPlaying);
      if (beat === null) return;
      if (beat < 0) setPos((p) => (p.bar === 0 && p.span === 0 && p.countIn === null && p.beatInBar === 0 ? p : { bar: 0, span: 0, beatInBar: 0, countIn: null }));
      else setBeat(Math.floor(beat * 2) / 2);
    },
    [setBeat],
  );

  const switchSource = (source: 'band' | 'youtube') => {
    band.stop();
    setPlaying(false);
    update({ source });
  };

  const safeBar = Math.min(pos.bar, chart.bars.length - 1);
  // Smooth beat position for the scrolling player, whichever clock is running.
  const beatSource = useRef<() => number>(() => 0);
  beatSource.current = () => {
    if (settings.source === 'youtube' && ytBeat.current !== null) return ytBeat.current;
    const fromBand = settings.source === 'band' ? band.currentBeat() : null;
    return fromBand ?? pos.bar * chart.beatsPerBar + pos.beatInBar;
  };
  const getBeat = useCallback(() => beatSource.current(), []);
  const safeSpan = Math.min(pos.span, chart.bars[safeBar].spans.length - 1);
  const current = chart.bars[safeBar].spans[safeSpan];
  const upcoming = useMemo(() => nextChange(chart, safeBar, safeSpan), [chart, safeBar, safeSpan]);

  const transposer = settings.instruments.map((id) => INSTRUMENTS[id]).find((d) => d.transpose % 12 !== 0);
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
  const onHearChord = useCallback((midis: number[]) => void (midis.length === 1 ? band.playNote(midis[0]) : band.playChord(midis)), [band]);
  const chartSymbols = useMemo(() => [...new Set(chart.bars.flatMap((b) => b.spans.map((s) => s.symbol).filter((s): s is string => !!s)))], [chart]);
  const onPanelScale = useCallback((fingerScale: number) => update({ fingerScale }), [update]);
  const onPlayNote = useCallback((midi: number) => void band.playNote(midi), [band]);
  // Stable callbacks so instrument panels only re-render when their chord changes.
  const latest = useRef(settings);
  latest.current = settings;
  const onRegister = useCallback((id: InstrumentId, reg: string) => update({ registers: { ...latest.current.registers, [id]: reg } }), [update]);
  const onFocusFret = useCallback((id: InstrumentId, fret: number | null) => update({ focusFret: { ...latest.current.focusFret, [id]: fret } }), [update]);
  const loadChart = (text: string) => update({ chartText: text, tempo: null, style: null, barOneAt: 0, isDrill: false, keyShift: 0, loop: null });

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
  const chooseInstrument = (id: InstrumentId) => {
    update({ instruments: [id, ...settings.instruments.filter((i) => i !== id)].slice(0, 1), chosen: true, voicingTab: id === 'guitar' ? 'guitar' : 'piano' });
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
  const presetId = PRESETS.find((p) => p.text === settings.chartText)?.id ?? '';
  const beatDots = Array.from({ length: chart.beatsPerBar }, (_, i) => i);
  const ytWaiting = settings.source === 'youtube' && !ytControls;

  const TABS: { id: Settings['tab']; label: string; hint: string }[] = [
    { id: 'play', label: 'Play along', hint: 'Pick a song, press play, see what to play' },
    { id: 'practice', label: 'Scales & drills', hint: 'Scales, arpeggios and finger exercises' },
    { id: 'harmony', label: 'Chords & harmony', hint: 'Voicings and chord substitutions' },
    { id: 'games', label: 'Games', hint: 'Practice that feels like play' },
  ];

  if (!settings.chosen || picking) {
    return (
      <div className="app">
        <div className="welcome">
          <span className="logo big" aria-hidden="true">
            ♪
          </span>
          <h1>{settings.chosen ? 'Switch instrument' : 'Welcome to Woodshed'}</h1>
          <p className="welcome-sub">What are you playing today?</p>
          <div className="inst-cards">
            {INSTRUMENT_ORDER.map((id) => (
              <button key={id} className={`inst-card ic-${id}${settings.chosen && lead.id === id ? ' on' : ''}`} onClick={() => chooseInstrument(id)}>
                <span className="ic-glyph" aria-hidden="true">
                  {{ clarinet: '𝄞', guitar: '♯', bass: '𝄢', piano: '♫' }[id]}
                </span>
                <span className="ic-name">{INSTRUMENTS[id].name}</span>
                <span className="ic-what">
                  {
                    {
                      clarinet: 'Fingerings for every note, reading in B♭, scales across the whole range.',
                      guitar: 'Notes and shapes on the neck, solo scales, jazz chord grips.',
                      bass: 'Notes on the neck, walking lines, arpeggios through the changes.',
                      piano: 'Light-up keys, finger numbers, both hands, lush jazz voicings.',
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
        />
      </div>
    );
  }

  const tab = settings.tab;
  const showTransport = tab === 'play' || tab === 'practice';

  const laneAndSheet = (
    <section className="panel play-panel">
      <div className="panel-head">
        <h2>
          {tab === 'play' && <span className="step-num">3</span>}
          {tab === 'practice' ? 'Your drill' : 'Play your part'}
        </h2>
        {tab === 'play' && (
          <div className="seg" role="group" aria-label="What the lane shows">
            {LINE_KINDS.map((k) => (
              <button
                key={k.id}
                className={lineKind === k.id ? 'on' : ''}
                disabled={k.id === 'melody' && !hasMelody}
                title={k.id === 'melody' && !hasMelody ? 'This song has no melody yet — add one in the editor or import MusicXML.' : k.hint}
                onClick={() => update({ lineKind: k.id })}
              >
                {k.label}
              </button>
            ))}
          </div>
        )}
        {!stage && (
          <button className="btn night-open" onClick={enterNight} title={lead.view === 'keyboard' ? 'Full-screen piano: voicings coming at you on a 3D keyboard' : `Full-screen night road for ${lead.short.toLowerCase()}: the notes that fit each chord, or the tune, coming at you`}>
            {lead.view === 'keyboard' ? '☾ Night keys' : `☾ Night ${lead.short.toLowerCase()}`}
          </button>
        )}
        <button className="btn stage-btn" onClick={stage ? leaveStage : enterStage} title="Space bar plays and stops">
          {stage ? 'Exit full screen' : '⛶ Full screen'}
        </button>
      </div>
      {tab === 'practice' && <DrillBar options={settings.drill} def={lead} active={settings.isDrill} onChange={(drill) => update({ drill })} onStart={startDrill} />}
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
      <div className="paper lane-paper">
        <Player chart={chart} line={laneLine} def={lead} clef={hands === 'left' ? 'bass' : undefined} fingers={laneFingers} hand={hands === 'left' ? 'L' : 'R'} getBeat={getBeat} onNote={setLineIdx} ghost={settings.concertGhost} size={stage ? 'stage' : 'normal'} fingerRow={settings.laneFingerings} panelScale={settings.fingerScale} onPanelScale={onPanelScale} />
      </div>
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
      <h3 className="sheet-title">Sheet music</h3>
      <div className="paper sheet-paper">
        <SheetMusic chart={chart} line={laneLine} def={lead} clef={hands === 'left' ? 'bass' : undefined} fingers={laneFingers} lowLine={hands === 'both' ? leftLine : undefined} lowFingers={hands === 'both' ? leftFingers : undefined} active={lineIdx} bar={safeBar} follow={stage} scale={stage ? 1.5 : 1} onPickBar={(b) => selectSpan(b, 0)} />
      </div>
    </section>
  );

  return (
    <div className={`app${stage ? ' stage' : ''}`}>
      <header className="top">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            ♪
          </span>
          <h1>Woodshed</h1>
        </div>
        <button className="inst-switch" onClick={() => setPicking(true)} title="Change instrument">
          <small>Playing</small>
          <b>
            {lead.name} <span aria-hidden="true">▾</span>
          </b>
        </button>
      </header>
      <nav className="tabs" aria-label="Sections">
        {TABS.map((t) => (
          <button key={t.id} className={`tab${tab === t.id ? ' on' : ''}`} onClick={() => goTab(t.id)} title={t.hint}>
            <b>{t.label}</b>
            <small>{t.hint}</small>
          </button>
        ))}
      </nav>

      {showTransport && (
        <div className="now">
          <button className={`play${playing ? ' playing' : ''}`} onClick={togglePlay} disabled={ytWaiting} aria-label={playing ? 'Stop' : 'Play'}>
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
            <section className="panel">
              <div className="panel-head">
                <h2>
                  <span className="step-num">1</span> Choose a song
                </h2>
                <div className="song-pick">
                  <select value={presetId} onChange={(e) => { const p = PRESETS.find((x) => x.id === e.target.value); if (p) loadChart(p.text); }} aria-label="Choose a song">
                    {!presetId && <option value="">{chart.title}</option>}
                    {PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {parseChart(p.text).chart.title}
                      </option>
                    ))}
                  </select>
                  <button className="btn" onClick={() => setEditing(true)}>
                    Edit / import
                  </button>
                </div>
              </div>
              <div className="song-meta">
                <span className="tag">{keyLabel(shownKey)}</span>
                {!settings.isDrill && settings.keyShift !== 0 && <span className="tag tag-sub">moved from {keyLabel(parsed.chart.key)}</span>}
                {looping && settings.loop && <span className="tag tag-sub">looping bars {Math.min(settings.loop[0], settings.loop[1]) + 1}–{Math.min(parsed.chart.bars.length, Math.max(settings.loop[0], settings.loop[1]) + 1)}</span>}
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
                {settings.subs.length > 0 && <span className="tag tag-sub">reharmonised · {reharm.changes.length} changes</span>}
              </div>
              {!settings.isDrill && (
                <div className="arrange-row">
                  <label title="Play the whole song in another key. The band, the chart and every view follow.">
                    <span>Key</span>
                    <select value={settings.keyShift} onChange={(e) => update({ keyShift: Number(e.target.value) })} aria-label="Key to play in">
                      {keyChoices(parsed.chart.key).map((k) => (
                        <option key={k.shift} value={k.shift}>
                          {k.label}
                          {k.original ? ' (as written)' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="arrange-tempo" title="How fast the band plays">
                    <span>Tempo</span>
                    <input type="range" min={40} max={300} step={2} value={tempo} onChange={(e) => update({ tempo: Number(e.target.value) })} aria-label="Tempo" />
                    <b>{tempo}</b>
                    {settings.tempo !== null && settings.tempo !== parsed.chart.tempo && (
                      <button className="btn btn-small" onClick={() => update({ tempo: null })} title="Back to the song's own tempo">
                        ↺ {parsed.chart.tempo}
                      </button>
                    )}
                  </label>
                  <label title="Play only some of the bars, round and round">
                    <span>Loop bars</span>
                    <input type="number" min={1} max={parsed.chart.bars.length} value={(settings.loop?.[0] ?? 0) + 1} onChange={(e) => update({ loop: [Math.max(0, Number(e.target.value) - 1), settings.loop?.[1] ?? parsed.chart.bars.length - 1] })} aria-label="First bar of the loop" />
                    <span>to</span>
                    <input type="number" min={1} max={parsed.chart.bars.length} value={(settings.loop?.[1] ?? parsed.chart.bars.length - 1) + 1} onChange={(e) => update({ loop: [settings.loop?.[0] ?? 0, Math.max(0, Number(e.target.value) - 1)] })} aria-label="Last bar of the loop" />
                    {looping && (
                      <button className="btn btn-small" onClick={() => update({ loop: null })}>
                        Whole tune
                      </button>
                    )}
                  </label>
                  <label title="Stop by itself after this many times through">
                    <span>Times round</span>
                    <select value={settings.choruses} onChange={(e) => update({ choruses: Number(e.target.value) })} aria-label="How many times round">
                      <option value={0}>Keep going</option>
                      {[1, 2, 3, 4, 6, 8, 12].map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label title="Practice: speed up a little every time round">
                    <span>Each time round</span>
                    <select value={settings.practice.tempoStep} onChange={(e) => update({ practice: { ...settings.practice, tempoStep: Number(e.target.value) } })} aria-label="Tempo change each time round">
                      <option value={0}>same tempo</option>
                      {[2, 4, 6, 10].map((n) => (
                        <option key={n} value={n}>
                          {n} bpm faster
                        </option>
                      ))}
                    </select>
                    <select value={settings.practice.keyStep} onChange={(e) => update({ practice: { ...settings.practice, keyStep: Number(e.target.value) } })} aria-label="Key change each time round">
                      <option value={0}>same key</option>
                      <option value={1}>up a half step</option>
                      <option value={-1}>down a half step</option>
                      <option value={2}>up a whole step</option>
                      <option value={5}>up a 4th</option>
                      <option value={7}>up a 5th</option>
                    </select>
                  </label>
                </div>
              )}
              <div className="reharm-row">
                <span className="reharm-label" title="Swap in richer chords. Each step adds more moves.">
                  Reharmonise
                </span>
                <div className="seg" role="group" aria-label="How much to reharmonise">
                  {REHARM_LEVELS.map((l) => (
                    <button key={l.level} className={reharmNow === l.level ? 'on' : ''} onClick={() => update({ subs: l.subs, reharmEvery: l.every })} title={l.hint}>
                      {l.label}
                    </button>
                  ))}
                </div>
                <span className="reharm-hint">{reharmNow === null ? 'Your own mix (set under Chords & harmony).' : REHARM_LEVELS[reharmNow].hint}</span>
              </div>
              {parsed.warnings.length > 0 && <p className="warn">{parsed.warnings[0]}</p>}
              <ChartGrid chart={chart} display={display} bar={safeBar} span={safeSpan} beatInBar={pos.beatInBar} playing={playing && pos.countIn === null} onSelect={selectSpan} />

              <div className="transport">
                <span className="step-label">
                  <span className="step-num">2</span> The band plays
                </span>
                {settings.source === 'band' && (
                  <select value={style} onChange={(e) => update({ style: e.target.value as StyleId })} aria-label="Style">
                    {STYLES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                )}
                {settings.source === 'band' && (
                  <details className="more">
                    <summary>Band settings</summary>
                    <div className="mix">
                      {(['drums', 'bass', 'keys', 'melody', 'click'] as const).map((part) => (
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
                <details className="more">
                  <summary>Use a YouTube video instead</summary>
                  <label className={`check${settings.source === 'youtube' ? ' on' : ''}`}>
                    <input type="checkbox" checked={settings.source === 'youtube'} onChange={() => switchSource(settings.source === 'youtube' ? 'band' : 'youtube')} />
                    Follow a YouTube video (you type its chords into the song)
                  </label>
                </details>
              </div>
              {settings.source === 'youtube' && (
                <YouTubePanel
                  url={settings.youtubeUrl}
                  barOneAt={settings.barOneAt}
                  tempo={tempo}
                  onUrl={(youtubeUrl) => update({ youtubeUrl, barOneAt: 0 })}
                  onBarOneAt={(barOneAt) => update({ barOneAt: Math.max(0, barOneAt) })}
                  onTempo={(t) => update({ tempo: t })}
                  onBeat={onYouTubeBeat}
                  onControls={setYtControls}
                />
              )}
            </section>

            {laneAndSheet}

            <section className="panel helper">
              <div className="panel-head">
                <h2>
                  <span className="step-num">4</span> Notes that fit right now
                </h2>
                <div className="seg" role="group" aria-label="Labels">
                  <button className={settings.labelMode === 'names' ? 'on' : ''} onClick={() => update({ labelMode: 'names' })}>
                    Note names
                  </button>
                  <button className={settings.labelMode === 'degrees' ? 'on' : ''} onClick={() => update({ labelMode: 'degrees' })}>
                    Numbers (1, 3, 5…)
                  </button>
                </div>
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
            </section>

            {settings.instruments.map((id) => (
              <InstrumentPanel
                key={id}
                def={INSTRUMENTS[id]}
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
          </>
        )}

        {tab === 'practice' && (
          <>
            <p className="tab-intro">
              Pick a scale or arpeggio, a pattern and a key below, then press play. {lead.view === 'clarinet' ? 'Every note shows its fingering; try “Full range” to learn the upper registers.' : isPiano ? 'Finger numbers are shown for each hand; start with a five-finger position.' : 'Notes are shown on the neck as you go.'}
            </p>
            {laneAndSheet}
          </>
        )}

        {tab === 'harmony' && (
          <>
            <p className="tab-intro">The chords of “{chart.title}”. Step through them with ‹ › on the Play along tab, or pick a voicing and press Hear it. Substitutions you tick here change the song everywhere.</p>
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
              onToggle={(id: SubId) => update({ subs: settings.subs.includes(id) ? settings.subs.filter((s) => s !== id) : [...settings.subs, id] })}
            />
          </>
        )}

        {tab === 'games' && (
          <>
            <section className="panel night-card">
              <div>
                <h2>
                  {lead.view === 'keyboard' ? 'Night Keys' : `Night ${lead.short}`} <span className="tag">{lead.short.toLowerCase()}</span>
                </h2>
                {lead.view === 'keyboard' ? (
                  <p>Full-screen piano on “{chart.title}”: the tune on top with note names and fingering, and jazz voicings rolling towards a 3D keyboard — the chord to play lit up, the next one glowing on the keys. Voicings can shuffle every time round.</p>
                ) : lead.view === 'clarinet' ? (
                  <p>Full-screen night road on “{chart.title}”, written for your clarinet: the notes that fit each chord come at you with their fingerings, or switch to the tune itself, note by note.</p>
                ) : (
                  <p>Full-screen night road on “{chart.title}”: every string is a lane, notes come down carrying their fret number and land on the neck. Jam on the notes that fit each chord, follow the tune, or comp with chord grips.</p>
                )}
              </div>
              <button className="btn btn-primary" onClick={enterNight}>
                ☾ Open {lead.view === 'keyboard' ? 'Night Keys' : `Night ${lead.short}`}
              </button>
            </section>
            <ReharmRush />
            <TrainerPanel chartSymbols={chartSymbols} onHear={onHearChord} defaultInstrument={lead.id === 'guitar' || lead.id === 'bass' ? 'guitar' : 'piano'} />
          </>
        )}
      </main>

      <footer>Woodshed · chords are in concert pitch · tap any note, key or dot to hear it</footer>

      {editing && (
        <ChartEditor
          text={settings.chartText}
          onClose={() => setEditing(false)}
          onApply={(text) => {
            loadChart(text);
            setEditing(false);
          }}
        />
      )}
    </div>
  );
}
