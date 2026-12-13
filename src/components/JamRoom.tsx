import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Help, HELPS, JamPart, partDef, partOf, PARTS } from '../instruments/parts';
import { Chart } from '../theory/chart';
import { fitTones, JamChord, jamChords, neckSpots } from '../theory/jam';
import { mod12, pretty } from '../theory/keys';
import { Note } from 'tonal';
import { drawFretRoad, FretEvent, FretNote } from './fretRoad';
import { chordColor, HighwayEvent, RoadNote } from './highway';
import { MenuGroup, MenuTab, NightMenu } from './NightMenu';
import { Pick } from './Pick';
import { drawSideRoad } from './sideRoad';

export interface JamPlayer {
  part: string;
  help: Help;
}

interface Props {
  chart: Chart;
  getBeat: () => number;
  playing: boolean;
  countIn: number | null;
  tempo: number;
  players: JamPlayer[];
  onPlayers: (players: JamPlayer[]) => void;
  onTogglePlay: () => void;
  onStop: () => void;
  onTempo: (t: number) => void;
  onExit: () => void;
  songMenu?: ReactNode;
  bandMenu?: ReactNode;
}

const LOOKAHEAD = 12;
const PLAYER_HUES = [262, 40, 160, 330];

/** One player's road, for one time round the tune: what to show over each chord. */
function buildRoad(chart: Chart, part: JamPart, help: Help) {
  const chords = jamChords(chart, partDef(part));
  const keys: HighwayEvent[] = [];
  const frets: FretEvent[] = [];
  const strings = part.strings ?? [];
  chords.forEach((c, i) => {
    const tones = fitTones(c.chord, c.key).filter((t) => (help === 'roots' ? t.spec === '1' && !t.soft : help === 'chord' ? !t.soft : true));
    const key = `${i}`;
    if (part.kind === 'fret') {
      // open position: frets 0–4, where a classically trained player is likeliest to start
      const notes: FretNote[] = [];
      for (const t of tones) for (const s of neckSpots(t.pc, strings, 0, 4)) notes.push({ string: s.string, fret: s.fret, spec: t.spec, degree: t.degree, name: t.name, soft: t.soft });
      frets.push({ key, start: c.start, end: c.start + c.beats, symbol: c.symbol, rootPc: c.chord.rootPc, label: c.symbol, box: [0, 4], notes, dots: notes });
    } else {
      const hard: RoadNote[] = [];
      const soft: RoadNote[] = [];
      for (let m = part.low; m <= part.high; m++) {
        const t = tones.find((x) => x.pc === mod12(m));
        if (t) (t.soft ? soft : hard).push({ midi: m, spec: t.spec, degree: t.degree, name: t.name });
      }
      keys.push({ key, start: c.start, end: c.start + c.beats, plan: { symbol: c.symbol, chord: c.chord, voicing: { notes: hard }, bass: null }, soft });
    }
  });
  return { chords, keys, frets, tuning: strings.map((m) => pretty(Note.pitchClass(Note.fromMidi(m)))) };
}

/**
 * The Jam Room: a split screen for a TV, one panel per player. Each panel shows
 * the chords and the notes that fit, in the pitch that player reads, all
 * scrolling together with the band.
 */
export function JamRoom(p: Props) {
  const total = p.chart.bars.length * p.chart.beatsPerBar;
  const roads = useMemo(() => p.players.map((pl) => ({ part: partOf(pl.part), ...buildRoad(p.chart, partOf(pl.part), pl.help) })), [p.chart, p.players]);
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const [now, setNow] = useState<{ cur: (JamChord | null)[]; next: (JamChord | null)[] }>({ cur: [], next: [] });
  const [menu, setMenu] = useState<string | null>(null);
  const live = useRef({ roads, total, bpb: p.chart.beatsPerBar, getBeat: p.getBeat });
  live.current = { roads, total, bpb: p.chart.beatsPerBar, getBeat: p.getBeat };

  useEffect(() => {
    let raf = 0;
    let last = '';
    const frame = () => {
      const s = live.current;
      const beat = s.getBeat();
      const pass = Math.floor(Math.max(0, beat) / s.total);
      const local = ((beat % s.total) + s.total) % s.total;
      const curs: (JamChord | null)[] = [];
      const nexts: (JamChord | null)[] = [];
      s.roads.forEach((r, i) => {
        const at = r.chords.findIndex((c) => local >= c.start - 1e-6 && local < c.start + c.beats - 1e-6);
        curs.push(beat < 0 ? null : (r.chords[at] ?? null));
        // the next chord that is different (a chord held over two bars is one chord to a player)
        let nx = beat < 0 ? 0 : (at + 1) % Math.max(1, r.chords.length);
        for (let k = 0; k < r.chords.length && at >= 0 && r.chords[nx]?.symbol === r.chords[at]?.symbol; k++) nx = (nx + 1) % r.chords.length;
        nexts.push(r.chords.length ? r.chords[nx] : null);
        const cv = canvases.current[i];
        if (!cv) return;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const W = cv.clientWidth;
        const H = cv.clientHeight;
        if (W <= 0 || H <= 0) return;
        if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
          cv.width = Math.round(W * dpr);
          cv.height = Math.round(H * dpr);
        }
        const ctx = cv.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (r.part.kind === 'fret') {
          const events: FretEvent[] = [];
          for (let k = pass; k * s.total < beat + LOOKAHEAD; k++) for (const e of r.frets) events.push({ ...e, key: `${k}:${e.key}`, start: e.start + k * s.total, end: e.end + k * s.total });
          drawFretRoad(ctx, W, H, { now: beat, events, beatsPerBar: s.bpb, tuning: r.tuning, maxFret: 7, lookahead: LOOKAHEAD, marks: 'names', colour: 'job', chordNames: 'road', layout: 'highway' });
        } else {
          const events: HighwayEvent[] = [];
          for (let k = pass; k * s.total < beat + LOOKAHEAD; k++) for (const e of r.keys) events.push({ ...e, key: `${k}:${e.key}`, start: e.start + k * s.total, end: e.end + k * s.total });
          drawSideRoad(ctx, W, H, { now: beat, events, beatsPerBar: s.bpb, low: r.part.low, high: r.part.high, notation: 'boxes', marks: 'names', colour: 'job', chordNames: 'road' });
        }
      });
      const tag = curs.map((c) => c?.start ?? -1).join(',') + '|' + nexts.map((c) => c?.start ?? -1).join(',');
      if (tag !== last) {
        last = tag;
        setNow({ cur: curs, next: nexts });
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const setPlayer = (i: number, patch: Partial<JamPlayer>) => p.onPlayers(p.players.map((pl, k) => (k === i ? { ...pl, ...patch } : pl)));
  const setCount = (n: number) => {
    const extra = ['guitar', 'flute', 'bass', 'violin'];
    const out = p.players.slice(0, n);
    while (out.length < n) out.push({ part: extra[out.length] ?? 'keys', help: 'chord' });
    p.onPlayers(out);
  };
  const fullScreen = () => {
    const el = document.documentElement;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else el.requestFullscreen?.().catch(() => undefined);
  };

  const players = (
    <>
      <MenuGroup label="How many players">
        {[1, 2, 3, 4].map((n) => (
          <button key={n} className={p.players.length === n ? 'on' : ''} onClick={() => setCount(n)}>
            {n}
          </button>
        ))}
      </MenuGroup>
      {p.players.map((pl, i) => (
        <MenuGroup key={i} label={`Player ${i + 1}`} hint={HELPS.find((h) => h.id === pl.help)?.hint}>
          <Pick value={pl.part} onChange={(e) => setPlayer(i, { part: e.target.value })} aria-label={`Player ${i + 1} instrument`}>
            {PARTS.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
                {x.reads ? ` (${x.reads})` : ''}
              </option>
            ))}
          </Pick>
          {HELPS.map((h) => (
            <button key={h.id} className={pl.help === h.id ? 'on' : ''} onClick={() => setPlayer(i, { help: h.id })}>
              {h.label}
            </button>
          ))}
        </MenuGroup>
      ))}
      <MenuGroup label="On the TV">
        <p className="band-hint">
          Mirror this tab to the TV: in Chrome, ⋮ menu → <b>Cast…</b> → Cast tab; on a Mac or iPhone, <b>Screen Mirroring</b> to an Apple TV or AirPlay TV. Then press <b>⛶ Full screen</b>. Each player reads their own panel; everyone hears the same band.
        </p>
      </MenuGroup>
    </>
  );
  const tabs: MenuTab[] = [{ id: 'players', label: 'Players', content: players }, ...(p.songMenu ? [{ id: 'song', label: 'Song', content: p.songMenu }] : []), ...(p.bandMenu ? [{ id: 'band', label: 'Band', content: p.bandMenu }] : [])];

  return (
    <div className="night jam-room">
      <div className="night-bar">
        <button className={`night-play${p.playing ? ' on' : ''}`} onClick={p.onTogglePlay} aria-label={p.playing ? 'Pause' : 'Play'}>
          {p.playing ? '❚❚' : '▶'}
        </button>
        <button className="night-stop" onClick={p.onStop} aria-label="Stop and go back to the start" title="Stop and go back to the start">
          ■
        </button>
        <div className="night-tempo">
          <button onClick={() => p.onTempo(Math.max(40, p.tempo - 4))} aria-label="Slower">
            −
          </button>
          <span>{p.tempo}</span>
          <button onClick={() => p.onTempo(Math.min(300, p.tempo + 4))} aria-label="Faster">
            +
          </button>
        </div>
        <button className={`night-btn night-menu-btn${menu ? ' on' : ''}`} onClick={() => setMenu((m) => (m ? null : 'players'))}>
          ☰ Menu
        </button>
        <button className="night-btn" onClick={fullScreen} title="Full screen, for the TV">
          ⛶<span className="nb-label"> Full screen</span>
        </button>
        <span className="night-title">
          Jam Room · {p.chart.title}
          {p.countIn !== null && p.countIn > 0 ? ` · ${p.countIn}` : ''}
        </span>
        <button className="night-btn night-exit" onClick={p.onExit} aria-label="Exit">
          ✕<span className="nb-label"> Exit</span>
        </button>
      </div>
      <div className={`jr-grid jr-${p.players.length}`}>
        {roads.map((r, i) => {
          const cur = now.cur[i];
          const next = now.next[i];
          const pl = p.players[i];
          return (
            <section key={i} className="jr-panel" style={{ ['--jr-hue' as string]: PLAYER_HUES[i % 4] }}>
              <header className="jr-head">
                <span className="jr-who">
                  <b>
                    {r.part.icon} {r.part.name}
                  </b>
                  <small>
                    {r.part.reads ? `reads ${r.part.reads} · ` : ''}
                    {HELPS.find((h) => h.id === pl.help)?.label.toLowerCase()}
                  </small>
                </span>
                <span className="jr-now">
                  <b style={{ color: cur ? chordColor(cur.chord.rootPc, 1, 72) : undefined }}>{cur ? cur.symbol : next ? next.symbol : '—'}</b>
                  {next && cur && <small>then {next.symbol}</small>}
                </span>
              </header>
              <canvas
                ref={(el) => {
                  canvases.current[i] = el;
                }}
                className="jr-canvas"
              />
            </section>
          );
        })}
      </div>
      {menu && <NightMenu tabs={tabs} tab={menu} onTab={setMenu} onClose={() => setMenu(null)} />}
    </div>
  );
}
