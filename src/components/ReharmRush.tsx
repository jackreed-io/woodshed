import { useEffect, useMemo, useRef, useState } from 'react';
import { Band, BandState } from '../audio/band';
import { Bar, Chart, parseChart, StyleId } from '../theory/chart';
import { pretty } from '../theory/keys';
import { BarOption, SubId, SUBS, subOptionsForBar, withBar } from '../theory/subs';
import { PlannedChord, planVoicings } from '../theory/voicingPlan';
import { drawHighway, HighwayEvent } from './highway';

/**
 * Reharm Rush — substitutions as a game, played in time with the band.
 * Remix: chord tiles scroll toward the play line; before each one arrives, slam
 * a substitution card on it and hear the band play your reharmonisation.
 * Ear: the band secretly swaps a chord; name the move before the loop comes round.
 */

const TEMPLATES: { id: string; title: string; text: string }[] = [
  { id: 'iiVI', title: 'ii–V–I in C', text: 'key: C\ntempo: 100\nstyle: swing\n| Dm7 | G7 | Cmaj7 | Cmaj7 |' },
  { id: 'rhythm', title: 'I–vi–ii–V in C', text: 'key: C\ntempo: 100\nstyle: swing\n| Cmaj7 | Am7 | Dm7 | G7 |' },
  { id: 'pop', title: 'Pop: I–V–vi–IV in C', text: 'key: C\ntempo: 96\nstyle: straight\n| C | G | Am | F |' },
  { id: 'blues', title: 'Blues turnaround in F', text: 'key: F\ntempo: 108\nstyle: swing\n| F7 | D7 | Gm7 | C7 |' },
  { id: 'minor', title: 'Minor ii–V–i in A minor', text: 'key: Am\ntempo: 100\nstyle: bossa\n| Bm7b5 | E7 | Am7 | Am7 |' },
  { id: 'cycle', title: 'Cycle of 5ths (8 bars, B♭)', text: 'key: Bb\ntempo: 110\nstyle: swing\n| Cm7 | F7 | Bbmaj7 | Ebmaj7 |\n| Am7b5 | D7 | Gm7 | Gm7 |' },
];

const ROUNDS = 4;
const TILE = 176;
const KEY_BEST = 'woodshed.rush.best.v1';

type Mode = 'remix' | 'ear';
interface Toast {
  id: number;
  text: string;
  kind: 'good' | 'bad' | 'info';
}
interface Pick {
  id: SubId;
  from: string;
  to: string;
}

const loadBest = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(KEY_BEST) ?? '{}');
  } catch {
    return {};
  }
};
const barText = (bar: Bar) => bar.spans.map((s) => (s.symbol ? pretty(s.symbol) : 'N.C.')).join('  ');
const shuffle = <T,>(a: T[]) => [...a].sort(() => Math.random() - 0.5);

export function ReharmRush() {
  const [mode, setMode] = useState<Mode>('remix');
  const [templateId, setTemplateId] = useState('iiVI');
  const template = TEMPLATES.find((t) => t.id === templateId)!;
  const base = useMemo(() => parseChart(template.text).chart, [template]);
  const n = base.bars.length;
  const bpb = base.beatsPerBar;

  const [phase, setPhase] = useState<'idle' | 'playing' | 'over'>('idle');
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(1);
  const [round, setRound] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [tempo, setTempo] = useState(base.tempo);
  const [picks, setPicks] = useState<Record<number, Pick>>({});
  const [history, setHistory] = useState<string[]>([]);
  const [secret, setSecret] = useState<{ bar: number; option: BarOption; choices: SubId[] } | null>(null);
  const [answered, setAnswered] = useState<SubId | null>(null);
  const [barNow, setBarNow] = useState(-1);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [best, setBest] = useState<Record<string, number>>(loadBest);
  const bestKey = `${mode}:${templateId}`;

  const lastId = useRef<SubId | null>(null);
  const loopRef = useRef(-1);
  const beatRef = useRef(-99);
  const track = useRef<HTMLDivElement>(null);
  const keys = useRef<HTMLCanvasElement>(null);
  const planCache = useRef<{ chart: Chart | null; plan: PlannedChord[] }>({ chart: null, plan: [] });

  // The chart the band actually plays: the template plus your moves (or the secret swap).
  const chart: Chart = useMemo(() => {
    let c = base;
    if (mode === 'remix') for (const [b, p] of Object.entries(picks)) c = withBar(c, Number(b), subOptionsForBar(base, Number(b)).find((o) => o.id === p.id)?.spans ?? c.bars[Number(b)].spans);
    else if (secret) c = withBar(c, secret.bar, secret.option.spans);
    return c;
  }, [base, mode, picks, secret]);

  const live = useRef<BandState>({ chart, style: base.style as StyleId, tempo, mix: { drums: true, bass: true, keys: true, click: false, melody: false }, countIn: true, line: [] });
  live.current = { ...live.current, chart, style: base.style as StyleId, tempo };
  const bandRef = useRef<Band | null>(null);
  if (!bandRef.current) bandRef.current = new Band(() => live.current, () => undefined);
  const band = bandRef.current;
  band.onExternalStop = () => setPhase((p) => (p === 'playing' ? 'idle' : p));
  useEffect(() => () => band.stop(), [band]);
  useEffect(() => {
    if (phase === 'playing') band.applyFeel();
  }, [tempo, phase, band]);

  const toast = (text: string, kind: Toast['kind'] = 'good') => {
    const id = Math.random();
    setToasts((t) => [...t.slice(-3), { id, text, kind }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 1400);
  };

  const newSecret = () => {
    const bars = shuffle(Array.from({ length: n }, (_, i) => i)).filter((b) => subOptionsForBar(base, b).length);
    const bar = bars[0];
    const option = shuffle(subOptionsForBar(base, bar))[0];
    const others = shuffle(SUBS.map((s) => s.id).filter((id) => id !== option.id)).slice(0, 2);
    setSecret({ bar, option, choices: shuffle([option.id, ...others]) });
    setAnswered(null);
  };

  const start = async () => {
    setScore(0);
    setCombo(1);
    setRound(1);
    setHearts(3);
    setPicks({});
    setHistory([]);
    setTempo(base.tempo);
    lastId.current = null;
    loopRef.current = -1;
    if (mode === 'ear') newSecret();
    else setSecret(null);
    setPhase('playing');
    await band.start(0);
  };

  const finish = (finalScore: number) => {
    band.stop();
    setPhase('over');
    setBest((b) => {
      const next = { ...b, [bestKey]: Math.max(b[bestKey] ?? 0, finalScore) };
      try {
        localStorage.setItem(KEY_BEST, JSON.stringify(next));
      } catch {
        /* not saved */
      }
      return next;
    });
  };

  // Called whenever the loop comes back round to bar 1.
  const scoreRef = useRef(score);
  scoreRef.current = score;
  const answeredRef = useRef(answered);
  answeredRef.current = answered;
  const heartsRef = useRef(hearts);
  heartsRef.current = hearts;
  const onLoop = (loop: number) => {
    if (loop === 0) return;
    if (mode === 'remix') {
      const r = loop + 1;
      if (r > ROUNDS) return finish(scoreRef.current);
      setRound(r);
      setPicks({});
      toast(`Round ${r} of ${ROUNDS}`, 'info');
    } else if (loop % 2 === 0) {
      // Ear mode: two passes per question.
      if (!answeredRef.current) {
        const h = heartsRef.current - 1;
        setHearts(h);
        setCombo(1);
        toast('Too slow!', 'bad');
        if (h <= 0) return finish(scoreRef.current);
      }
      setRound((x) => x + 1);
      setTempo((t) => Math.min(180, t + 6));
      newSecret();
    }
  };
  const onLoopRef = useRef(onLoop);
  onLoopRef.current = onLoop;

  // Animation: scroll the tiles and follow the band's position.
  useEffect(() => {
    let raf = 0;
    let tick = 0;
    const frame = () => {
      const beat = band.currentBeat();
      // The voicings the pianist is playing, rolling towards the keys.
      const cv = keys.current;
      if (cv && (beat !== null || tick++ % 20 === 0)) {
        const c = live.current.chart;
        if (planCache.current.chart !== c) planCache.current = { chart: c, plan: planVoicings(c, 'rootless') };
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const [W, H] = [cv.clientWidth, cv.clientHeight];
        if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
          cv.width = Math.round(W * dpr);
          cv.height = Math.round(H * dpr);
        }
        const now = beat ?? 0;
        const total = n * bpb;
        const events: HighwayEvent[] = [];
        for (let k = Math.floor(Math.max(0, now) / total); k * total < now + 10; k++) {
          for (const pc of planCache.current.plan) events.push({ key: `${k}:${pc.bar}:${pc.span}`, start: k * total + pc.start, end: k * total + pc.start + pc.beats, plan: pc });
        }
        const ctx = cv.getContext('2d');
        if (ctx && W > 0) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawHighway(ctx, W, H, { now, events, beatsPerBar: bpb, low: 36, high: 84, lookahead: 10, compact: true });
        }
      }
      if (beat !== null) {
        beatRef.current = beat;
        const total = n * bpb;
        const playX = (track.current?.clientWidth ?? 800) * 0.28;
        if (track.current) track.current.style.setProperty('--x', `${playX - (beat / bpb) * TILE}px`);
        if (beat < 0) setCountdown(Math.ceil(-beat));
        else {
          setCountdown(null);
          const loop = Math.floor(beat / total);
          if (loop !== loopRef.current) {
            loopRef.current = loop;
            onLoopRef.current(loop);
          }
          setBarNow(Math.floor(beat / bpb) % n);
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [band, n, bpb]);

  // Remix: the bar you can still change is the next one (not past the end of this round).
  const target = phase === 'playing' && mode === 'remix' && barNow >= 0 && barNow + 1 < n ? barNow + 1 : null;
  const offers = useMemo(() => (target === null ? [] : subOptionsForBar(base, target)), [base, target]);

  const pickCard = (o: BarOption) => {
    if (target === null || picks[target]) return;
    const variety = lastId.current !== null && lastId.current !== o.id;
    const nextCombo = variety ? Math.min(5, combo + 1) : 1;
    const beatsLeft = (target * bpb) - (beatRef.current % (n * bpb));
    const clutch = beatsLeft <= 1;
    const pts = 100 * nextCombo + (clutch ? 50 : 0);
    lastId.current = o.id;
    setCombo(nextCombo);
    setScore((s) => s + pts);
    setPicks((p) => ({ ...p, [target]: { id: o.id, from: barText(base.bars[target]), to: o.result } }));
    setHistory((h) => [...h, `${barText(base.bars[target])} → ${pretty(o.result)} (${o.label})`]);
    toast(`${clutch ? 'Clutch! ' : ''}+${pts}${nextCombo > 1 ? `  ×${nextCombo} combo` : ''}`);
  };

  const answer = (id: SubId) => {
    if (!secret || answered) return;
    setAnswered(id);
    if (id === secret.option.id) {
      const early = (beatRef.current % (2 * n * bpb)) < n * bpb;
      const pts = (early ? 300 : 150) * combo;
      setScore((s) => s + pts);
      setCombo((c) => Math.min(5, c + 1));
      toast(`${early ? 'First listen! ' : ''}+${pts}`);
      setHistory((h) => [...h, `Bar ${secret.bar + 1}: ${barText(base.bars[secret.bar])} → ${pretty(secret.option.result)} — ${secret.option.label} ✓`]);
    } else {
      const h = hearts - 1;
      setHearts(h);
      setCombo(1);
      toast(`It was ${secret.option.label}`, 'bad');
      setHistory((x) => [...x, `Bar ${secret.bar + 1}: ${pretty(secret.option.result)} was ${secret.option.label} ✗`]);
      if (h <= 0) window.setTimeout(() => finish(scoreRef.current), 900);
    }
  };

  // Number keys pick cards / answers.
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (phase !== 'playing' || !/^[1-4]$/.test(e.key)) return;
      const i = Number(e.key) - 1;
      if (mode === 'remix' && offers[i]) pickCard(offers[i]);
      if (mode === 'ear' && secret?.choices[i]) answer(secret.choices[i]);
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  const tiles = [-1, 0, 1, 2].flatMap((k) => chart.bars.map((bar, b) => ({ k, b, bar })));
  const label = (id: SubId) => SUBS.find((s) => s.id === id)!.label;

  return (
    <section className={`panel rush rush-${mode}`}>
      <div className="panel-head">
        <h2>
          Reharm Rush <span className="tag">game</span>
        </h2>
        <div className="seg" role="group" aria-label="Game mode">
          <button className={mode === 'remix' ? 'on' : ''} onClick={() => phase !== 'playing' && setMode('remix')}>
            Remix
          </button>
          <button className={mode === 'ear' ? 'on' : ''} onClick={() => phase !== 'playing' && setMode('ear')}>
            Ear
          </button>
        </div>
      </div>
      <p className="muted small rush-how">
        {mode === 'remix'
          ? 'The band loops the progression. Before each chord reaches the line, slam a substitution card on it (or press 1–3) and hear the band play your version. Different moves in a row build a combo; a last-second save is a Clutch bonus.'
          : 'The band swaps one chord for a substitute (the ? tile). Name the move — or press 1–3 — before it comes round twice. Faster every round. Three lives.'}
      </p>

      <div className="rush-hud">
        <select value={templateId} onChange={(e) => setTemplateId(e.target.value)} disabled={phase === 'playing'} aria-label="Progression">
          {TEMPLATES.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
        <span className="hud-stat">
          <small>Score</small>
          <b>{score}</b>
        </span>
        <span className={`hud-stat hud-combo c${combo}`}>
          <small>Combo</small>
          <b>×{combo}</b>
        </span>
        {mode === 'remix' ? (
          <span className="hud-stat">
            <small>Round</small>
            <b>
              {Math.max(1, round)}/{ROUNDS}
            </b>
          </span>
        ) : (
          <span className="hud-stat">
            <small>Lives</small>
            <b className="hearts">{'♥'.repeat(Math.max(0, hearts))}{'♡'.repeat(3 - Math.max(0, hearts))}</b>
          </span>
        )}
        <span className="hud-stat">
          <small>Best</small>
          <b>{best[bestKey] ?? 0}</b>
        </span>
        <span className="hud-stat">
          <small>Tempo</small>
          <b>{tempo}</b>
        </span>
        <button className={`btn ${phase === 'playing' ? '' : 'btn-primary'} rush-go`} onClick={() => (phase === 'playing' ? (band.stop(), setPhase('idle')) : void start())}>
          {phase === 'playing' ? 'Stop' : phase === 'over' ? 'Play again' : '▶ Start'}
        </button>
      </div>

      <div className="rush-stage">
        <div ref={track} className="rush-track">
          <div className="rush-tiles">
            {tiles.map(({ k, b, bar }) => {
              const picked = mode === 'remix' && k === 0 && picks[b];
              const mystery = mode === 'ear' && secret?.bar === b && !answered;
              const isTarget = k === 0 && b === target;
              // In Remix, only this round's tiles show your moves (the next round starts fresh).
              const swapped = mode === 'remix' ? Boolean(picked) : bar.spans.some((s) => s.sub);
              return (
                <div key={`${k}-${b}`} className={`rush-tile${isTarget ? ' target' : ''}${picked ? ' picked' : ''}${k === 0 && b === barNow ? ' now' : ''}${mystery ? ' mystery' : ''}${swapped && !mystery ? ' swapped' : ''}`} style={{ left: (k * n + b) * TILE }}>
                  <span className="rt-bar">{b + 1}</span>
                  <span className="rt-chord">{mystery ? '?' : barText(mode === 'remix' && !picked && k !== 0 ? base.bars[b] : bar)}</span>
                  {picked && <span className="rt-move">{label(picked.id)}</span>}
                  {mode === 'ear' && secret?.bar === b && answered && <span className="rt-move">{secret.option.label}</span>}
                </div>
              );
            })}
          </div>
          <div className="rush-line" />
          {countdown !== null && phase === 'playing' && <div className="rush-count">{countdown}</div>}
          <div className="rush-toasts">
            {toasts.map((t) => (
              <span key={t.id} className={`rush-toast ${t.kind}`}>
                {t.text}
              </span>
            ))}
          </div>
        </div>
      </div>

      <canvas ref={keys} className="rush-keys" aria-label="The piano voicings being played, and the ones coming up" />

      {phase === 'playing' && mode === 'remix' && (
        <div className="rush-cards">
          {target === null ? (
            <p className="muted">{barNow === n - 1 ? 'Last bar of the round — get ready…' : 'Get ready…'}</p>
          ) : picks[target] ? (
            <p className="muted">Locked in for bar {target + 1}: {pretty(picks[target].to)}. Wait for the next one…</p>
          ) : offers.length === 0 ? (
            <p className="muted">No substitutions fit bar {target + 1} — let it ring.</p>
          ) : (
            offers.map((o, i) => (
              <button key={o.id} className="rush-card" onClick={() => pickCard(o)}>
                <span className="rc-key">{i + 1}</span>
                <span className="rc-name">{o.label}</span>
                <span className="rc-chord">{pretty(o.result)}</span>
                <span className="rc-why">{o.why}</span>
              </button>
            ))
          )}
        </div>
      )}

      {phase === 'playing' && mode === 'ear' && secret && (
        <div className="rush-cards">
          {secret.choices.map((id, i) => (
            <button key={id} className={`rush-card${answered ? (id === secret.option.id ? ' right' : id === answered ? ' wrong' : ' dim') : ''}`} onClick={() => answer(id)}>
              <span className="rc-key">{i + 1}</span>
              <span className="rc-name">{label(id)}</span>
              {answered && id === secret.option.id && <span className="rc-chord">{pretty(secret.option.result)}</span>}
              <span className="rc-why">{SUBS.find((s) => s.id === id)!.idea}</span>
            </button>
          ))}
        </div>
      )}

      {phase === 'over' && (
        <div className="rush-over">
          <h3>{mode === 'remix' ? 'Your reharm' : 'Game over'}</h3>
          <p className="rush-final">
            {score} points {score >= (best[bestKey] ?? 0) && score > 0 ? '· new best!' : ''}
          </p>
          {history.length > 0 && (
            <ul>
              {history.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
