import { press } from '../look';
import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { FingerStrip, PanelNotes, panelNotes } from './FingerStrip';
import { hasFingering } from './PartFingering';
import { Help, HELPS, helpsFor, JamPart, partDef, partOf, PARTS, Sees, usualHelps } from '../instruments/parts';
import { Chart } from '../theory/chart';
import { fitTones, gripChoices, gripFret, JamChord, jamChords, jobOf, nearestGrip, neckSpots, placeOnNeck } from '../theory/jam';
import { mod12, pretty, keySignature } from '../theory/keys';
import { Note } from 'tonal';
import { drawFretRoad, FretEvent, FretNote, ShapeSlot } from './fretRoad';
import { chordColor, HighwayEvent, RoadNote } from './highway';
import { ModeButton } from './ModeButton';
import { MenuGroup, MenuTab, NightMenu } from './NightMenu';
import { Pick } from './Pick';
import { More, Pic, PicName, Tile, Tiles } from './Pics';
import { drawSideRoad } from './sideRoad';

export interface JamPlayer {
  part: string;
  help: Help;
  /** Single-line instruments: real notation on a staff (the default), or coloured boxes. */
  notes?: 'staff' | 'boxes';
  /** What scrolls by: the notes that fit each chord, or the tune itself to read. */
  show?: 'fits' | 'tune';
  /** Fingering charts beside the road, for parts that have them (on unless turned off). */
  fingers?: boolean;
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

const PART_PIC: Record<string, PicName> = { clarinet: 'clarinet', 'clarinet-c': 'clarinet', flute: 'flute', violin: 'violin', 'alto-sax': 'sax', 'tenor-sax': 'sax', trumpet: 'trumpet', keys: 'keysinst', guitar: 'guitar', bass: 'bassguitar' };
const HELP_PIC: Record<Help, PicName> = { roots: 'm-root', fifths: 'm-rootFifth', guide: 'm-357', shapes: 'g-shells', chord: 'm-arpeggio', scale: 'm-scale' };

/** One player's road, for one time round the tune: what to show over each chord. */
function buildRoad(chart: Chart, part: JamPart, help: Help, show: 'fits' | 'tune') {
  const chords = jamChords(chart, partDef(part));
  const keys: HighwayEvent[] = [];
  const frets: FretEvent[] = [];
  const strings = part.strings ?? [];
  const shapes: ShapeSlot[] = [];
  const tuning = strings.map((m) => pretty(Note.pitchClass(Note.fromMidi(m))));
  if (show === 'tune' && chart.melody.length) {
    // the tune, in this player's key, moved by octaves into a comfortable range for the instrument
    const chordAt = (beat: number) => Math.max(0, chords.findIndex((c) => beat >= c.start - 1e-6 && beat < c.start + c.beats - 1e-6));
    const written = chart.melody.map((n) => n.midi + part.transpose);
    const mid = (part.low + part.high) / 2;
    const avg = written.reduce((a, m) => a + m, 0) / written.length;
    const shift = Math.round((mid - avg) / 12) * 12;
    chords.forEach((c, i) => {
      if (part.kind === 'fret') frets.push({ key: `c${i}`, start: c.start, end: c.start + c.beats, symbol: c.symbol, rootPc: c.chord.rootPc, label: c.symbol, box: null, notes: [] });
      else keys.push({ key: `c${i}`, start: c.start, end: c.start + c.beats, plan: { symbol: c.symbol, chord: c.chord, voicing: { notes: [] }, bass: null } });
    });
    chart.melody.forEach((n, k) => {
      const c = chords[chordAt(n.start)];
      if (!c) return;
      const m = n.midi + part.transpose + shift;
      const job = jobOf(c.chord, c.key, m);
      if (part.kind === 'fret') {
        const s = placeOnNeck(m - 12, strings, 0, 5, 12);
        frets.push({ key: `n${k}`, start: n.start, end: n.start + n.beats, symbol: c.symbol, rootPc: c.chord.rootPc, label: null, box: null, notes: [{ string: s.string, fret: s.fret, spec: job.spec, degree: job.degree, name: job.name, soft: false }] });
      } else keys.push({ key: `n${k}`, start: n.start, end: n.start + n.beats, label: null, plan: { symbol: c.symbol, chord: c.chord, voicing: { notes: [{ midi: m, spec: job.spec, degree: job.degree, name: job.name }] }, bass: null } });
    });
    const ms = written.map((m) => m + shift);
    return { chords, keys, frets, shapes, tuning, low: Math.min(part.low, Math.min(...ms) - 2), high: Math.max(part.high, Math.max(...ms) + 2) };
  }
  // a few notes: each one once, in the easy octave. Every chord tone or a scale: all over
  const top = part.kind === 'line' && (help === 'guide' || help === 'roots' || help === 'fifths') ? part.low + 11 : part.high;
  let hand = 3;
  chords.forEach((c, i) => {
    if (help === 'shapes' && strings.length >= 6) {
      // one shape to hold for each chord, the nearest to the last
      const g = nearestGrip(gripChoices(c.chord, 'shells', strings, 12), hand);
      if (g) hand = gripFret(g);
      const notes: FretNote[] = (g?.notes ?? []).map((v) => ({ string: v.string, fret: v.fret, spec: v.spec, degree: v.degree, name: jobOf(c.chord, c.key, v.midi).name }));
      frets.push({ key: `${i}`, start: c.start, end: c.start + c.beats, symbol: c.symbol, rootPc: c.chord.rootPc, label: c.symbol, box: null, notes });
      shapes.push({ start: c.start, end: c.start + c.beats, rootPc: c.chord.rootPc, symbol: c.symbol, grips: g ? [{ title: 'Hold this', best: true, notes }] : [] });
      return;
    }
    const tones = fitTones(c.chord, c.key).filter((t) => (help === 'roots' ? t.spec === '1' && !t.soft : help === 'fifths' ? (t.spec === '1' || t.spec === '5') && !t.soft : help === 'guide' ? ['3', '5', '6', '7'].includes(t.spec) && !t.soft : help === 'chord' ? !t.soft : true));
    const key = `${i}`;
    if (part.kind === 'fret') {
      // open position: frets 0–4, where a classically trained player is likeliest to start
      const notes: FretNote[] = [];
      for (const t of tones) for (const s of neckSpots(t.pc, strings, 0, 4)) notes.push({ string: s.string, fret: s.fret, spec: t.spec, degree: t.degree, name: t.name, soft: t.soft });
      frets.push({ key, start: c.start, end: c.start + c.beats, symbol: c.symbol, rootPc: c.chord.rootPc, label: c.symbol, box: [0, 4], notes, dots: notes });
    } else {
      const hard: RoadNote[] = [];
      const soft: RoadNote[] = [];
      for (let m = part.low; m <= top; m++) {
        const t = tones.find((x) => x.pc === mod12(m));
        if (t) (t.soft ? soft : hard).push({ midi: m, spec: t.spec, degree: t.degree, name: t.name });
      }
      keys.push({ key, start: c.start, end: c.start + c.beats, plan: { symbol: c.symbol, chord: c.chord, voicing: { notes: hard }, bass: null }, soft });
    }
  });
  return { chords, keys, frets, shapes, tuning, low: part.low, high: top };
}

/**
 * The Jam Room: a split screen for a TV, one panel per player. Each panel shows
 * the chords and the notes that fit, in the pitch that player reads, all
 * scrolling together with the band.
 */
export function JamRoom(p: Props) {
  const total = p.chart.bars.length * p.chart.beatsPerBar;
  const roads = useMemo(() => p.players.map((pl) => ({ part: partOf(pl.part), notation: pl.notes === 'boxes' ? ('boxes' as const) : ('staff' as const), ...buildRoad(p.chart, partOf(pl.part), pl.help, pl.show === 'tune' && p.chart.melody.length ? 'tune' : 'fits') })), [p.chart, p.players]);
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const [now, setNow] = useState<{ cur: (JamChord | null)[]; next: (JamChord | null)[]; notes: PanelNotes[] }>({ cur: [], next: [], notes: [] });
  const [menu, setMenu] = useState<string | null>(null);
  const live = useRef({ roads, total, bpb: p.chart.beatsPerBar, getBeat: p.getBeat, preview: true });
  live.current = { roads, total, bpb: p.chart.beatsPerBar, getBeat: p.getBeat, preview: true };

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
      const notes: PanelNotes[] = [];
      s.roads.forEach((r, i) => {
        const at = r.chords.findIndex((c) => local >= c.start - 1e-6 && local < c.start + c.beats - 1e-6);
        curs.push(beat < 0 ? null : (r.chords[at] ?? null));
        // the next chord that is different (a chord held over two bars is one chord to a player)
        let nx = beat < 0 ? 0 : (at + 1) % Math.max(1, r.chords.length);
        for (let k = 0; k < r.chords.length && at >= 0 && r.chords[nx]?.symbol === r.chords[at]?.symbol; k++) nx = (nx + 1) % r.chords.length;
        nexts.push(r.chords.length ? r.chords[nx] : null);
        notes.push(beat < 0 && !s.preview ? { now: null, next: null, fit: [] } : panelNotes(r.keys, beat < 0 ? 0 : local, r.low, r.high));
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
        const ctx = press(cv.getContext('2d'));
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (r.part.kind === 'fret') {
          const events: FretEvent[] = [];
          for (let k = pass; k * s.total < beat + LOOKAHEAD; k++) for (const e of r.frets) events.push({ ...e, key: `${k}:${e.key}`, start: e.start + k * s.total, end: e.end + k * s.total });
          drawFretRoad(ctx, W, H, { now: beat, events, beatsPerBar: s.bpb, tuning: r.tuning, maxFret: 12, lookahead: LOOKAHEAD, marks: 'names', colour: 'job', chordNames: 'road', layout: 'neck', shapeTrack: r.shapes.length ? [pass, pass + 1].flatMap((k) => r.shapes.map((x) => ({ ...x, start: x.start + k * s.total, end: x.end + k * s.total }))) : undefined });
        } else {
          const events: HighwayEvent[] = [];
          for (let k = pass; k * s.total < beat + LOOKAHEAD; k++) for (const e of r.keys) events.push({ ...e, key: `${k}:${e.key}`, start: e.start + k * s.total, end: e.end + k * s.total });
          drawSideRoad(ctx, W, H, { now: beat, events, beatsPerBar: s.bpb, low: r.low, high: r.high, notation: r.notation, keySig: r.chords[0] ? keySignature(r.chords[0].key) : 0, marks: 'names', colour: 'job', chordNames: 'road' });
        }
      });
      const tag = curs.map((c) => c?.start ?? -1).join(',') + '|' + nexts.map((c) => c?.start ?? -1).join(',') + '|' + notes.map((n) => `${n.now}/${n.next}/${n.fit.join('.')}`).join(',');
      if (tag !== last) {
        last = tag;
        setNow({ cur: curs, next: nexts, notes });
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const [who, setWho] = useState(0);
  const setPlayer = (i: number, patch: Partial<JamPlayer>) => p.onPlayers(p.players.map((pl, k) => (k === i ? { ...pl, ...patch } : pl)));
  const setCount = (n: number) => {
    const extra = ['guitar', 'flute', 'bass', 'violin'];
    const out = p.players.slice(0, n);
    while (out.length < n) {
      const part = extra[out.length] ?? 'keys';
      out.push({ part, help: usualHelps(partOf(part))[0], notes: 'staff', show: 'fits' });
    }
    p.onPlayers(out);
  };
  const fullScreen = () => {
    const el = document.documentElement;
    if (document.fullscreenElement) document.exitFullscreen?.();
    else el.requestFullscreen?.().catch(() => undefined);
  };

  const drop = (i: number) => {
    p.onPlayers(p.players.filter((_, k) => k !== i));
    setWho((w) => Math.max(0, w > i || w === p.players.length - 1 ? w - 1 : w));
  };
  const minus = (i: number, name: string) =>
    p.players.length > 1 && (
      <button className="jr-minus" onClick={() => drop(i)} aria-label={`Remove ${name}`} title={`Remove ${name}`}>
        −
      </button>
    );
  const at = Math.min(who, p.players.length - 1);
  const pl = p.players[at];
  const plPart = partOf(pl.part);
  const usual: Sees[] = usualHelps(plPart);
  const sees: Tile[] = [
    ...helpsFor(plPart).map((h): Tile => ({ id: h.id, label: h.id === 'fifths' ? 'Root + 5th' : h.label, pic: HELP_PIC[h.id], on: pl.show !== 'tune' && pl.help === h.id, onClick: () => setPlayer(at, { show: 'fits', help: h.id }), title: h.hint })),
    { id: 'tune', label: 'The tune', pic: 'tune' as const, on: pl.show === 'tune', disabled: !p.chart.melody.length, onClick: () => setPlayer(at, { show: 'tune' }), title: p.chart.melody.length ? "The written tune in this player's key, to read" : 'This song has no written tune' },
  ].sort((a, b) => (usual.indexOf(a.id as Sees) + 9) % 9 - (usual.indexOf(b.id as Sees) + 9) % 9);
  const players = (
    <>
      <div className="jr-picks" role="group" aria-label="Players">
        {p.players.map((x, i) => (
          <div key={i} className={`jr-pick${i === at ? ' at' : ''}`}>
            <button className={i === at ? 'on' : ''} aria-pressed={i === at} onClick={() => setWho(i)}>
              <Pic name={PART_PIC[x.part] ?? 'song'} />
              <span>{partOf(x.part).name.replace(/ \(.*\)/, '')}</span>
            </button>
            {minus(i, partOf(x.part).name)}
          </div>
        ))}
        {p.players.length < 4 && (
          <button
            className="jr-add"
            aria-label="Add a player"
            onClick={() => {
              setCount(p.players.length + 1);
              setWho(p.players.length);
            }}
          >
            +
          </button>
        )}
      </div>
      <MenuGroup label="Instrument">
        <Pick value={pl.part} onChange={(e) => setPlayer(at, { part: e.target.value, show: 'fits', help: usualHelps(partOf(e.target.value))[0] })} aria-label={`Player ${at + 1} instrument`}>
          {PARTS.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
              {x.reads ? ` (${x.reads})` : ''}
            </option>
          ))}
        </Pick>
      </MenuGroup>
      <MenuGroup label="What they see">
        <Tiles label="What they see" items={sees.filter((x) => usual.includes(x.id as Sees) || x.on)} />
        <More label="More to show">
          <Tiles label="More to show" items={sees.filter((x) => !usual.includes(x.id as Sees) && !x.on)} />
        </More>
      </MenuGroup>
      {(plPart.kind === 'line' || hasFingering(plPart)) && (
        <Tiles
          label="How it looks"
          items={[
            ...(plPart.kind === 'line'
              ? [
                  { id: 'staff', label: 'On a staff', pic: 'l-staff' as const, on: pl.notes !== 'boxes', onClick: () => setPlayer(at, { notes: 'staff' }) },
                  { id: 'boxes', label: 'Blocks', pic: 'l-boxes' as const, on: pl.notes === 'boxes', onClick: () => setPlayer(at, { notes: 'boxes' }) },
                ]
              : []),
            ...(hasFingering(plPart) ? [{ id: 'fingers', label: 'Fingerings', pic: 'fingering' as const, toggle: true, on: pl.fingers !== false, onClick: () => setPlayer(at, { fingers: pl.fingers === false }) }] : []),
          ]}
        />
      )}
      <More label="Put it on the TV">
        <p className="band-hint">
          In Chrome: ⋮ menu, <b>Cast</b>, Cast tab. On a Mac, iPad or iPhone: <b>Screen Mirroring</b> to an Apple TV or AirPlay TV. Then press <b>⛶</b>.
        </p>
      </More>
    </>
  );
  const tabs: MenuTab[] = [{ id: 'players', label: 'Players', icon: 'jamtab', content: players }, ...(p.songMenu ? [{ id: 'song', label: 'Song', icon: 'song' as const, content: p.songMenu }] : []), ...(p.bandMenu ? [{ id: 'band', label: 'Band', icon: 'band' as const, content: p.bandMenu }] : [])];

  return (
    <div className="night jam-room">
      <div className="night-bar">
        <button className="night-btn night-exit" onClick={p.onExit} aria-label="Exit">
          ‹<span className="nb-label"> Exit</span>
        </button>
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
        <button className="night-btn" onClick={fullScreen} title="Full screen, for the TV">
          ⛶<span className="nb-label"> Full screen</span>
        </button>
        <span className="night-title">
          <b>With friends</b> {p.chart.title}
          {p.countIn !== null && p.countIn > 0 ? ` · ${p.countIn}` : ''}
        </span>
        <ModeButton />
        <button className={`night-btn night-menu-btn${menu ? ' on' : ''}`} onClick={() => setMenu((m) => (m ? null : 'players'))}>
          ☰ Menu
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
                    <Pic name={PART_PIC[r.part.id] ?? 'jam'} /> {r.part.name}
                  </b>
                  <small>
                    {r.part.reads ? `reads ${r.part.reads} · ` : ''}
                    {pl.show === 'tune' && p.chart.melody.length ? 'the tune' : HELPS.find((h) => h.id === pl.help)?.label.toLowerCase()}
                  </small>
                </span>
                <span className="jr-now">
                  <b style={{ color: cur ? chordColor(cur.chord.rootPc, 1, 72) : undefined }}>{cur ? cur.symbol : next ? next.symbol : '—'}</b>
                  {next && cur && <small>then {next.symbol}</small>}
                </span>
              </header>
              {minus(i, r.part.name)}
              <div className="jr-body">
                {pl.fingers !== false && hasFingering(r.part) && <FingerStrip part={r.part} notes={now.notes[i]} tune={pl.show === 'tune' && p.chart.melody.length > 0} />}
                <canvas
                  ref={(el) => {
                    canvases.current[i] = el;
                  }}
                  className="jr-canvas"
                />
              </div>
            </section>
          );
        })}
      </div>
      {menu && <NightMenu tabs={tabs} tab={menu} onTab={setMenu} onClose={() => setMenu(null)} />}
    </div>
  );
}
