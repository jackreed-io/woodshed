import { press } from '../look';
import { ReactNode, MutableRefObject, useEffect, useMemo, useRef, useState } from 'react';
import { INSTRUMENTS } from '../instruments/defs';
import { analyseCadences } from '../theory/cadence';
import { Chart } from '../theory/chart';
import { keyLabel, mod12, pretty } from '../theory/keys';
import { LineNote, noteAt } from '../theory/melody';
import { keyboardRange, PlannedChord, planSpan, planVoicings, VOICING_MODES, VoicingMode } from '../theory/voicingPlan';
import { chordColor, drawHighway, HighwayEvent, HighwayView } from './highway';
import { ModeButton } from './ModeButton';
import { MenuGroup, MenuPage, MenuTab, NightMenu } from './NightMenu';
import { More, Tiles } from './Pics';
import { NightViewPanel } from './NightViewPanel';
import { JobKey } from './JobKey';
import { useRoadDrag } from './roadDrag';
import { PausedLoop } from './PausedLoop';
import { Player } from './Player';
import { SheetMusic } from './SheetMusic';

export type CompFn = (step: number) => { midis: number[]; beats: number } | null;
export type MelodyView = 'bars' | 'notes' | 'off';

interface Props {
  chart: Chart;
  /** The top line (melody or exercise), concert pitch, with right-hand fingering. */
  line: LineNote[];
  fingers?: number[];
  getBeat: () => number;
  playing: boolean;
  countIn: number | null;
  tempo: number;
  mode: VoicingMode;
  melody: MelodyView;
  hear: boolean;
  showBass: boolean;
  /** Road look, camera and helpers. */
  view: HighwayView;
  onView: (v: HighwayView) => void;
  /** The band's pianist reads its part from here while this view is open. */
  compRef: MutableRefObject<CompFn | null>;
  onTogglePlay: () => void;
  /** Stop and go back to the top. */
  onStop: () => void;
  /** Feel, chords and who plays, shown in a panel. */
  bandMenu?: ReactNode;
  onTempo: (bpm: number) => void;
  onMode: (m: VoicingMode) => void;
  onMelody: (v: MelodyView) => void;
  onHear: (on: boolean) => void;
  onBass: (on: boolean) => void;
  onPickBar: (bar: number) => void;
  onHearChord: (midis: number[]) => void;
  onExit: () => void;
  /** Song, key, tempo, loop and reharmonise controls, shown in a panel. */
  songMenu?: ReactNode;
  /** Paused: the music dragged to a beat (done once let go). */
  onScrub?: (beat: number, done: boolean) => void;
  /** The whole song as bars, shown while paused to drag across and loop. */
  loopChart?: ReactNode;
  /** The changes lab: a progression and its substitutions, and the key. */
  changesMenu?: ReactNode;
}

const piano = INSTRUMENTS.piano;
const LOOKAHEAD = 14;

const Shape = ({ kind }: { kind: 'root' | 'third' | 'fifth' | 'seventh' | 'ext' }) => (
  <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
    {kind === 'root' && <circle cx="10" cy="10" r="7" />}
    {kind === 'third' && <path d="M10 2 L18 16 L2 16 Z" />}
    {kind === 'fifth' && <rect x="3.5" y="3.5" width="13" height="13" />}
    {kind === 'seventh' && <path d="M10 1.5 L17.5 10 L10 18.5 L2.5 10 Z" />}
    {kind === 'ext' && <path d="M10 1.5 12.4 7.4 18.7 7.8 13.8 11.9 15.4 18 10 14.6 4.6 18 6.2 11.9 1.3 7.8 7.6 7.4Z" />}
  </svg>
);

/**
 * Night Keys: full-screen piano practice. Top third is the tune (bars or real
 * notation, with note names and fingering); the rest is the voicing highway,
 * with everything else floating over it.
 */
export function NightKeys(p: Props) {
  const { chart, line, mode } = p;
  const canvas = useRef<HTMLCanvasElement>(null);
  useRoadDrag(canvas, { axis: 'y', lookahead: LOOKAHEAD, playing: p.playing, getBeat: p.getBeat, onScrub: p.onScrub, onTap: p.onTogglePlay });
  const total = chart.bars.length * chart.beatsPerBar;
  const [seed, setSeed] = useState(() => 1 + Math.floor(Math.random() * 9999));
  const [hud, setHud] = useState<{
    cur: PlannedChord | null;
    next: PlannedChord | null;
  }>({ cur: null, next: null });
  const [active, setActive] = useState(-1);
  const [bar, setBar] = useState(0);
  const [tall, setTall] = useState(() => window.innerHeight >= 860);
  const [midi, setMidi] = useState<'off' | 'on' | 'none' | 'blocked'>('off');
  const [menu, setMenu] = useState<string | null>(null);
  const [menuPage, setMenuPage] = useState(false);
  const [score, setScore] = useState({ hit: 0, seen: 0, streak: 0 });
  const held = useRef(new Set<number>());
  const results = useRef(new Map<string, 'hit' | 'miss'>());

  const analysis = useMemo(() => analyseCadences(chart), [chart]);
  const plans = useMemo(() => new Map<number, PlannedChord[]>(), [chart, mode, seed]);
  const planFor = (pass: number) => {
    if (!plans.has(pass)) plans.set(pass, planVoicings(chart, mode, pass, seed));
    return plans.get(pass)!;
  };
  const live = useRef({
    getBeat: p.getBeat,
    planFor,
    total,
    bpb: chart.beatsPerBar,
    line,
    showBass: p.showBass,
    midi,
    view: p.view,
  });
  live.current = {
    getBeat: p.getBeat,
    planFor,
    total,
    bpb: chart.beatsPerBar,
    line,
    showBass: p.showBass,
    midi,
    view: p.view,
  };

  // The band's pianist plays exactly the voicing on screen, once, as each chord arrives.
  useEffect(() => {
    p.compRef.current = (step) => {
      if (!p.hear || step < 0) return null;
      const beat = step / 2;
      const pass = Math.floor(beat / total);
      const local = beat - pass * total;
      const hit = planFor(pass).find((c) => Math.abs(c.start - local) < 1e-6);
      return hit
        ? {
            midis: hit.voicing.notes.map((n) => n.midi),
            beats: Math.max(0.5, hit.beats * 0.96),
          }
        : null;
    };
    return () => {
      p.compRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plans, p.hear, total]);

  useEffect(() => {
    results.current.clear();
    setScore({ hit: 0, seen: 0, streak: 0 });
  }, [plans]);

  // Only the stretch of keyboard this tune's voicings use is drawn, so the keys are as big as they can be.
  const span = useRef({ lo: Infinity, hi: -Infinity, seen: new Set<number>() });
  useEffect(() => {
    span.current = { lo: Infinity, hi: -Infinity, seen: new Set<number>() };
  }, [plans, p.showBass]);

  // Draw the highway every frame; touch React state only when something changes.
  useEffect(() => {
    let raf = 0;
    let lastKey = '';
    let lastCur: unknown = undefined;
    let lastNext: unknown = undefined;
    let lastNote = -2;
    let lastBar = -1;
    const frame = () => {
      const cv = canvas.current;
      const s = live.current;
      if (cv) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const W = cv.clientWidth;
        const H = cv.clientHeight;
        if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
          cv.width = Math.round(W * dpr);
          cv.height = Math.round(H * dpr);
        }
        const now = s.getBeat();
        const pass = Math.floor(Math.max(0, now) / s.total);
        const events: HighwayEvent[] = [];
        for (let k = pass; k * s.total < now + LOOKAHEAD; k++) {
          const plan = s.planFor(k);
          for (const c of plan)
            events.push({
              key: `${k}:${c.bar}:${c.span}`,
              start: k * s.total + c.start,
              end: k * s.total + c.start + c.beats,
              plan: c,
            });
          const sp = span.current;
          if (!sp.seen.has(k)) {
            sp.seen.add(k);
            const r = planSpan(plan, s.showBass);
            if (r) {
              sp.lo = Math.min(sp.lo, r[0]);
              sp.hi = Math.max(sp.hi, r[1]);
            }
          }
        }
        const v = s.view;
        const range = !v.zoom || span.current.lo === Infinity ? { low: 24, high: 96 } : keyboardRange(span.current.lo, span.current.hi, W < 700 ? 3 : 4);
        const ctx = press(cv.getContext('2d'));
        if (ctx && W > 0 && H > 0) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawHighway(ctx, W, H, {
            now,
            events,
            beatsPerBar: s.bpb,
            low: range.low,
            high: range.high,
            lookahead: LOOKAHEAD,
            showBass: s.showBass,
            held: held.current,
            results: results.current,
            look: v.look,
            tilt: v.tilt,
            beams: v.beams,
            dim: v.dim,
            marks: v.marks,
            colour: v.colour,
            focus: v.focus,
            steps: v.steps,
            chordNames: v.chordNames,
          });
        }
        const cur = [...events].reverse().find((e) => e.start <= now && e.end > now) ?? null;
        const next = events.find((e) => e.start > now) ?? null;
        // the same position can hold a different chord once the loop or song changes, so compare the chords too
        const key = `${cur?.key}|${next?.key}`;
        if (key !== lastKey || cur?.plan !== lastCur || next?.plan !== lastNext) {
          lastKey = key;
          lastCur = cur?.plan;
          lastNext = next?.plan;
          setHud({
            cur: (cur?.plan as PlannedChord | undefined) ?? null,
            next: (next?.plan as PlannedChord | undefined) ?? null,
          });
        }
        // MIDI: a chord counts once every one of its notes (any octave) is held during its turn.
        if (s.midi === 'on' && cur && !results.current.has(cur.key)) {
          const pcs = new Set([...held.current].map(mod12));
          if (cur.plan.voicing.notes.every((n) => pcs.has(mod12(n.midi)))) {
            results.current.set(cur.key, 'hit');
            setScore((x) => ({
              hit: x.hit + 1,
              seen: x.seen + 1,
              streak: x.streak + 1,
            }));
          } else if (cur.end - now < 0.12) {
            results.current.set(cur.key, 'miss');
            setScore((x) => ({ hit: x.hit, seen: x.seen + 1, streak: 0 }));
          }
        }
        const idx = now < 0 ? -1 : noteAt(s.line, now, s.total);
        if (idx !== lastNote) {
          lastNote = idx;
          setActive(idx);
        }
        const b = Math.floor((((now % s.total) + s.total) % s.total) / s.bpb);
        if (b !== lastBar) {
          lastBar = b;
          setBar(b);
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.fullscreenElement && p.onExit();
    const onResize = () => setTall(window.innerHeight >= 860);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connectMidi = async () => {
    type MidiIn = {
      onmidimessage: ((e: { data: ArrayLike<number> }) => void) | null;
    };
    const nav = navigator as unknown as {
      requestMIDIAccess?: () => Promise<{
        inputs: { forEach(cb: (input: MidiIn) => void): void };
      }>;
    };
    if (!nav.requestMIDIAccess) return setMidi('none');
    try {
      const access = await nav.requestMIDIAccess();
      let count = 0;
      access.inputs.forEach((input) => {
        count++;
        input.onmidimessage = (e) => {
          const status = e.data[0];
          const note = e.data[1];
          const velocity = e.data[2];
          const type = status & 0xf0;
          if (type === 0x90 && velocity > 0) held.current.add(note);
          else if (type === 0x80 || type === 0x90) held.current.delete(note);
        };
      });
      setMidi(count ? 'on' : 'none');
    } catch {
      setMidi('blocked');
    }
  };

  const { cur, next } = hud;
  const info = cur ? analysis[cur.bar]?.[cur.span] : null;
  const shuffling = mode.startsWith('shuffle');
  const byJob = p.view.colour === 'job';
  // Chord names keep their chord colour unless colour is doing the other job.
  const nameColor = (rootPc: number, light: number) => (byJob ? '#f1efff' : chordColor(rootPc, 1, light));

  const seg = (on: boolean) => (on ? 'on' : '');
  const VOICING_SHORT: Record<VoicingMode, string> = { shell: 'Shells', rootless: 'One hand', lush: 'Two hands', shuffle1: 'Mix, one hand', shuffle2: 'Mix, two hands', shuffleAll: 'Mix it all up' };
  const home = (
    <>
      <MenuGroup label="Chords in your hands" hint={VOICING_MODES.find((m) => m.id === mode)?.hint}>
        <Tiles label="Voicings" items={VOICING_MODES.map((m) => ({ id: m.id, label: VOICING_SHORT[m.id], pic: `v-${m.id}` as const, on: mode === m.id, onClick: () => p.onMode(m.id), title: `${m.label}. ${m.hint}` }))} />
        {shuffling && <button onClick={() => setSeed((x) => x + 1)}>⟳ Reshuffle</button>}
      </MenuGroup>
      {p.changesMenu && (
        <MenuGroup label="Or practice">
          <Tiles label="Practise" cols={2} items={[{ id: 'changes', label: 'Chord swaps', pic: 'changes', onClick: () => setMenuPage(true), title: 'A short progression round and round, with its substitutions' }]} />
        </MenuGroup>
      )}
      <More>
        <label className="nv-check">
          <input type="checkbox" checked={p.hear} onChange={() => p.onHear(!p.hear)} /> Hear the voicings
        </label>
        <label className="nv-check">
          <input type="checkbox" checked={p.showBass} onChange={() => p.onBass(!p.showBass)} /> Show the bass note
        </label>
        <MenuGroup label="MIDI keyboard" hint="Plug one in to have the chords you play checked.">
          <button className={seg(midi === 'on')} onClick={connectMidi}>
            {midi === 'on' ? `Connected · ${score.hit}/${score.seen}` : midi === 'none' ? 'No MIDI keyboard found' : midi === 'blocked' ? 'MIDI not allowed here' : 'Connect MIDI'}
          </button>
        </MenuGroup>
      </More>
    </>
  );
  const menuTabs: MenuTab[] = [
    {
      id: 'practice',
      label: 'Play',
      icon: 'play',
      content:
        menuPage && p.changesMenu ? (
          <MenuPage title="Chord swaps" onBack={() => setMenuPage(false)}>
            {p.changesMenu}
          </MenuPage>
        ) : (
          home
        ),
    },
    ...(p.songMenu ? [{ id: 'song', label: 'Song', icon: 'song' as const, content: p.songMenu }] : []),
    ...(p.bandMenu ? [{ id: 'band', label: 'Band', icon: 'band' as const, content: p.bandMenu }] : []),
    {
      id: 'look',
      label: 'Look',
      icon: 'look',
      content: (
        <>
          <MenuGroup label="The tune, on top">
            <Tiles
              label="The tune"
              items={(['bars', 'notes', 'off'] as const).map((v) => ({ id: v, label: v === 'bars' ? 'Moving staff' : v === 'notes' ? 'Sheet music' : 'Hidden', pic: v === 'bars' ? ('l-staff' as const) : v === 'notes' ? ('l-sheet' as const) : ('hidden' as const), on: p.melody === v, onClick: () => p.onMelody(v) }))}
            />
          </MenuGroup>
          <NightViewPanel bare view={p.view} onView={p.onView} onClose={() => setMenu(null)} />
        </>
      ),
    },
  ];

  return (
    <div className="night">
      <div className="night-bar">
        <button className="night-btn night-exit" onClick={p.onExit} aria-label="Exit">
          ‹<span className="nb-label"> Exit</span>
        </button>
        <button className={`night-play${p.playing ? ' on' : ''}`} onClick={p.onTogglePlay} aria-label={p.playing ? 'Pause' : 'Play'} title={p.playing ? 'Pause: carry on from this bar' : 'Play'}>
          {p.playing ? '❚❚' : '▶'}
        </button>
        <button className="night-stop" onClick={p.onStop} aria-label="Stop and go back to the start" title="Stop and go back to the start">
          ■
        </button>
        <div className="night-tempo">
          <button onClick={() => p.onTempo(Math.max(30, p.tempo - 4))} aria-label="Slower">
            −
          </button>
          <b>{p.tempo}</b>
          <button onClick={() => p.onTempo(Math.min(320, p.tempo + 4))} aria-label="Faster">
            +
          </button>
        </div>
        {shuffling && (
          <button className="night-btn" onClick={() => setSeed((x) => x + 1)} title="Deal a new set of voicings">
            ⟳ Reshuffle
          </button>
        )}
        {midi === 'on' && (
          <span className="night-btn night-score" title="Chords you played right, from your MIDI keyboard">
            MIDI ✓ {score.hit}/{score.seen}
            {score.streak > 1 ? ` · ${score.streak} in a row` : ''}
          </span>
        )}
        <span className="night-title"><b>{chart.title.startsWith('Changes lab') ? 'Chord swaps' : 'Jam'}</b> {chart.title.replace('Changes lab', 'Chord swaps')}</span>
        <ModeButton />
        <button className={`night-btn night-menu-btn${menu ? ' on' : ''}`} onClick={() => setMenu((m) => (m ? null : 'practice'))} aria-expanded={!!menu} title="Everything else: voicings, the tune, song, band, how it looks">
          ☰ Menu
        </button>
      </div>

      {p.melody !== 'off' && (
        <div className={`night-top night-${p.melody}`}>
          {p.melody === 'bars' ? (
            <Player chart={chart} line={line} def={piano} fingers={p.fingers} hand="R" getBeat={p.getBeat} onNote={() => undefined} ghost={false} size={tall ? 'stage' : 'normal'} />
          ) : (
            <SheetMusic chart={chart} line={line} def={piano} fingers={p.fingers} names active={active} bar={bar} follow scale={tall ? 1.3 : 1.05} onPickBar={p.onPickBar} />
          )}
        </div>
      )}

      <div className="night-stage">
        <canvas ref={canvas} className="night-canvas" />
        {!p.playing && p.countIn === null && p.loopChart && !menu && <PausedLoop>{p.loopChart}</PausedLoop>}
        {menu && <NightMenu tabs={menuTabs} tab={menu} onTab={(t) => {
            if (t === 'practice' && menu === 'practice') setMenuPage(false);
            setMenu(t);
          }} onClose={() => setMenu(null)} />}

        <div className="night-hud night-now">
          {p.countIn !== null ? (
            <span className="nh-chord">{p.countIn}</span>
          ) : cur ? (
            <>
              <span className="nh-label">Now</span>
              <button className="nh-chord" style={{ color: nameColor(cur.chord.rootPc, 70) }} onClick={() => p.onHearChord(cur.voicing.notes.map((n) => n.midi))} title="Tap to hear this voicing">
                {pretty(cur.symbol)}
              </button>
              <span className="nh-voicing">{cur.voicing.name}</span>
              <span className="nh-degrees">
                {cur.voicing.notes.map((n, i) => (
                  <i key={i}>{n.degree}</i>
                ))}
              </span>
            </>
          ) : (
            <span className="nh-label">No chord</span>
          )}
        </div>

        <div className="night-right">
          {next && (
            <div className="night-hud night-next">
              <span className="nh-label">Next</span>
              <span className="nh-next" style={{ color: nameColor(next.chord.rootPc, 72) }}>
                {pretty(next.symbol)}
              </span>
              <span className="nh-voicing">{next.voicing.name}</span>
            </div>
          )}

          <div className="night-hud night-cadence">
            {info?.cadence ? (
              <>
                <span className="nh-label">Cadence</span>
                <span className="nc-name">{info.cadence.label}</span>
                <span className="nc-steps">
                  {info.cadence.steps.map((s, i) => (
                    <i key={i} className={i === info.step ? 'on' : ''}>
                      {s}
                    </i>
                  ))}
                </span>
              </>
            ) : info ? (
              <>
                <span className="nh-label">In the key of {cur ? keyLabel(chart.bars[cur.bar].key) : ''}</span>
                <span className="nc-steps">
                  <i className="on">{info.roman}</i>
                </span>
              </>
            ) : null}
          </div>
        </div>

        {byJob ? (
          <div className="night-hud night-legend night-jobs">
            <JobKey view={p.view} onView={p.onView} />
          </div>
        ) : (
          p.view.marks === 'shapes' && (
            <div className="night-hud night-legend">
              <span>
                <Shape kind="root" /> root
              </span>
              <span>
                <Shape kind="third" /> 3rd
              </span>
              <span>
                <Shape kind="fifth" /> 5th
              </span>
              <span>
                <Shape kind="seventh" /> 7th
              </span>
              <span>
                <Shape kind="ext" /> 9 · 11 · 13
              </span>
            </div>
          )
        )}
      </div>
    </div>
  );
}
