import { press } from '../look';
import { practiceActive } from '../state/practiceStore';
import { useEffect, useMemo, useRef, useState } from 'react';
import { parseChord } from '../theory/chords';
import { Key, keyLabel, pretty } from '../theory/keys';
import { audibleNotes, countIn, halfTheBeats, moveOne, onTheAnd, twiceTheBeats, barsOf, beatAt, chordFor, keyMove, keyOf, ListenAnalysis, romanOf, simpleChord, spanAt, timeAt } from '../theory/listen';
import { chordColor, chordHue } from './highway';
import { drawListenKeys, KeysMark, KeysNote } from './listenKeys';
import { MenuGroup, NightMenu } from './NightMenu';
import { Pic, Tiles } from './Pics';
import { Pick } from './Pick';
import { lineFor, ListenPlayAlong, PlaySource } from './ListenPlayAlong';
import { PartId, partOf, PARTS } from '../instruments/parts';

const LINE_PARTS = PARTS.filter((pp) => pp.kind === 'line');
import { ListenEngine } from './listenEngine';
import { NotePlayer } from '../audio/notePlayer';

interface Props {
  analysis: ListenAnalysis;
  audio: Blob;
  /** Separated parts, when the song has them: played together, each can be switched off. */
  stems?: { part: string; audio: Blob }[];
  /** The player's instrument, for reading the chords in its key (B♭ clarinet +2, alto sax +9). */
  readsName: string;
  /** The player's instrument as a Jam Room part (line instruments), for Play along. */
  myPart: PartId;
  readsTranspose: number;
  /** The count was put right by hand: keep it. */
  onFix: (a: ListenAnalysis) => void;
  /** Take the chords to the band. */
  onChart: () => void;
  onExit: () => void;
  onDelete: () => void;
}

/** What you hear: the recording, the transcription played back on piano, or both. */
type Hear = 'recording' | 'both' | 'notes' | 'melody';
const HEAR: { id: Hear; label: string; short: string }[] = [
  { id: 'recording', label: 'The recording', short: 'Recording' },
  { id: 'both', label: 'Recording + the notes', short: 'Rec + notes' },
  { id: 'notes', label: 'The notes alone', short: 'Notes alone' },
  { id: 'melody', label: 'The melody alone', short: 'Melody alone' },
];

interface Prefs {
  hear: Hear;
  view: 'chords' | 'keys' | 'play';
  playPart?: PartId;
  playSource: PlaySource;
  playNotes: 'staff' | 'boxes';
  simple: boolean;
  mine: boolean;
  show: 'all' | 'melody';
  speed: number;
}
const PREFS_KEY = 'woodshed.listen.v1';
const PART_ICONS: Record<string, string> = { vocals: '🎤', guitar: '🎸', piano: '🎹', bass: '♫', drums: '🥁', other: '✨' };
const partLabel = (p: string) => ({ vocals: 'Vocals', guitar: 'Guitar', piano: 'Keys', bass: 'Bass', drums: 'Drums', other: 'Other' })[p] ?? p;
const loadPrefs = (): Prefs => {
  const base: Prefs = { hear: 'recording', view: 'chords', playSource: 'melody', playNotes: 'staff', simple: false, mine: false, show: 'all', speed: 1 };
  try {
    return { ...base, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') };
  } catch {
    return base;
  }
};

/**
 * Listen: a recording plays and its chords run with it, like Chordify (a grid of bars, the chord
 * now, the next one, the key and what each chord does in it), or as falling notes onto a keyboard
 * with the chord and key named all the time.
 */
export function ListenPlayer(p: Props) {
  const a = p.analysis;
  const [prefs, setPrefsState] = useState<Prefs>(loadPrefs);
  const setPrefs = (patch: Partial<Prefs>) =>
    setPrefsState((old) => {
      const next = { ...old, ...patch };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        /* private mode */
      }
      return next;
    });
  const view = prefs.view === 'keys' && !a.notes.length && !a.melody.length && !a.parts ? 'chords' : prefs.view;
  const [menu, setMenu] = useState<string | null>(null);
  // Play along: which instrument, which part of the song
  const playPart = partOf(prefs.playPart ?? p.myPart);
  const playSource: PlaySource = lineFor(a, prefs.playSource) || prefs.playSource === 'chords' ? prefs.playSource : 'chords';
  const [playing, setPlaying] = useState(false);
  const [beat, setBeat] = useState(-1);
  const [alert, setAlert] = useState<string | null>(null);
  const stems = p.stems?.length ? p.stems : null;
  const engine = useMemo(() => new ListenEngine(stems ? stems.map((s) => s.audio) : [p.audio]), [p.audio, stems]);
  const [partsOn, setPartsOn] = useState<boolean[]>(() => (stems ? stems.map(() => true) : []));
  useEffect(() => {
    partsOn.forEach((on, i) => engine.setTrackOn(i, on));
  }, [partsOn, engine]);
  useEffect(() => {
    (window as unknown as { __listenEngine?: ListenEngine }).__listenEngine = engine; // for checking playback in tests
  }, [engine]);
  const togglePart = (i: number) => setPartsOn((old) => old.map((v, k) => (k === i ? !v : v)));
  const lastTap = useRef({ part: -1, at: 0 });
  const soloPart = (i: number) => setPartsOn((old) => old.map((_, k) => k === i));
  // the notes of the parts that are on (all the notes heard, for a song without parts)
  const audible = useMemo(() => {
    const on = new Set(stems ? stems.filter((_, i) => partsOn[i]).map((st) => st.part) : []);
    return audibleNotes(a, (stem) => !stems || on.has(stem));
  }, [a, stems, partsOn]);
  useEffect(() => {
    engine.onState = (on, note) => {
      setPlaying(on);
      setAlert(note ?? null);
    };
    return () => engine.dispose();
  }, [engine]);
  // time with a recording counts as practice
  useEffect(() => {
    practiceActive('recording', playing, a.title, true);
    return () => practiceActive('recording', false);
  }, [playing, a.title]);
  // the clock everything reads: the recording's position in seconds
  const audio = useRef<{ currentTime: number } | null>(null);
  audio.current = {
    get currentTime() {
      return engine.time();
    },
  };

  const clock = useMemo(() => () => engine.time(), [engine]);
  useEffect(() => {
    engine.setRate(prefs.speed);
  }, [prefs.speed, engine]);

  // the transcription, played back on piano in step with the recording
  const notePlayer = useMemo(() => new NotePlayer(), []);
  useEffect(() => () => notePlayer.dispose(), [notePlayer]);
  // only chords were worked out (no notes to show or play)
  const chordsOnly = !a.notes.length && !a.melody.length && !a.parts;
  const hear = chordsOnly ? 'recording' : (prefs.hear ?? 'recording');
  useEffect(() => {
    engine.setMuted(hear === 'notes' || hear === 'melody');
    const list = hear === 'melody' ? a.melody.map(([t0, t1, midi]) => ({ t0, t1, midi, vel: 0.75 })) : hear === 'recording' ? [] : audible.map(([t0, t1, midi, vel]) => ({ t0, t1, midi, vel }));
    notePlayer.setNotes(list);
    if (hear !== 'recording') void notePlayer.init();
  }, [hear, engine, notePlayer, a, audible]);
  useEffect(() => {
    if (!playing || hear === 'recording') {
      notePlayer.reset();
      return;
    }
    const id = window.setInterval(() => notePlayer.pump(engine.time(), prefs.speed), 40);
    return () => {
      window.clearInterval(id);
      notePlayer.reset();
    };
  }, [playing, hear, prefs.speed, engine, notePlayer]);
  const setHear = (h: Hear) => setPrefs(h === 'melody' ? { hear: h, show: 'melody' } : h === 'notes' && prefs.show === 'melody' ? { hear: h, show: 'all' } : { hear: h });

  // follow the recording: the beat drives the grid; the canvas reads the clock itself
  useEffect(() => {
    let raf = 0;
    let last = -2;
    const tick = () => {
      const el = audio.current;
      if (el) {
        const b = Math.floor(beatAt(a.beats, el.currentTime));
        if (b !== last) {
          last = b;
          setBeat(b);
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [a.beats]);

  const toggle = () => {
    if (engine.playing) engine.pause();
    else void engine.play();
  };
  const stop = () => {
    engine.pause();
    engine.seek(0);
  };
  const seekBeat = (b: number) => engine.seek(Math.max(0, timeAt(a.beats, b) - 0.02));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ── what is sounding ───────────────────────────────────────────────
  // chords and key as the part reads them: in Play along, always the instrument on the staff
  const transpose = view === 'play' ? playPart.transpose % 12 : prefs.mine ? p.readsTranspose % 12 : 0;
  const keyIdx = spanAt(a.keys, Math.max(0, beat));
  const keySpan = a.keys[keyIdx] ?? a.keys[0];
  const key: Key = keyOf(keySpan);
  const shown = (sym: string, k: Key) => {
    if (sym === 'N') return 'N.C.';
    const s = prefs.simple ? simpleChord(sym) : sym;
    return pretty(chordFor(s, transpose, k));
  };
  const keyAtBeat = (b: number) => keyOf(a.keys[spanAt(a.keys, b)] ?? a.keys[0]);
  const shownKey = (k: Key) => keyLabel(transpose ? { ...k, tonic: chordFor(k.tonic, transpose, k).replace(/m$/, '') } : k);
  const chordIdx = spanAt(a.chords, Math.max(0, beat));
  const cur = a.chords[chordIdx];
  let nextIdx = chordIdx + 1;
  while (a.chords[nextIdx] && a.chords[nextIdx].symbol === 'N') nextIdx++;
  const next = a.chords[nextIdx];
  const nextKey = a.keys[keyIdx + 1];
  const beatsToKey = nextKey ? nextKey.startBeat - beat : Infinity;
  const prevKey = a.keys[keyIdx - 1];
  const justChanged = prevKey && beat - keySpan.startBeat < 8;

  // ── the chord grid ─────────────────────────────────────────────────
  const bars = useMemo(() => barsOf(a), [a]);
  const curBar = bars.findIndex((b) => b.includes(beat));
  const rowRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (view !== 'chords') return;
    rowRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [Math.floor(curBar / 4), view]);

  // ── falling notes ──────────────────────────────────────────────────
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const keysData = useMemo(() => {
    const notes: KeysNote[] = audible.map(([t0, t1, midi, vel, melody]) => ({ t0, t1, midi, vel, melody }));
    // where most of the notes are (a stray low or high note shouldn't shrink every key)
    const ms = notes.map((n) => n.midi).sort((x, y) => x - y);
    const low = ms.length ? ms[Math.floor(ms.length * 0.02)] : 48;
    const high = ms.length ? ms[Math.floor(ms.length * 0.98)] : 84;
    const parsed = a.chords.map((c) => (c.symbol === 'N' ? null : parseChord(c.symbol)));
    return { notes, low, high, parsed };
  }, [a, audible]);
  const marks = useMemo<KeysMark[]>(() => {
    const out: KeysMark[] = [];
    a.chords.forEach((c) => {
      if (c.symbol === 'N') return;
      const k = keyAtBeat(c.startBeat);
      const pc = parseChord(c.symbol);
      out.push({ t: timeAt(a.beats, c.startBeat), label: shown(c.symbol, k), sub: romanOf(c.symbol, k), kind: 'chord', rootPc: pc?.rootPc });
    });
    a.keys.forEach((k, i) => {
      if (i === 0) return;
      out.push({ t: timeAt(a.beats, k.startBeat), label: `Key: ${shownKey(keyOf(k))}`, kind: 'key' });
    });
    return out;
  }, [a, prefs.simple, transpose]);
  useEffect(() => {
    if (view !== 'keys') return;
    let raf = 0;
    const draw = () => {
      const c = canvas.current;
      const el = audio.current;
      if (c && el) {
        const dpr = window.devicePixelRatio || 1;
        const W = c.clientWidth;
        const H = c.clientHeight;
        if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
          c.width = Math.round(W * dpr);
          c.height = Math.round(H * dpr);
        }
        const ctx = press(c.getContext('2d'));
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawListenKeys(ctx, W, H, {
            now: el.currentTime,
            ahead: (W < 700 ? 3 : 3.6) * prefs.speed,
            notes: keysData.notes,
            chordAt: (t) => {
              const i = spanAt(a.chords, beatAt(a.beats, t));
              const pc = keysData.parsed[i];
              return pc ? { rootPc: pc.rootPc, pcs: pc.pcs } : null;
            },
            marks,
            low: keysData.low,
            high: keysData.high,
            show: prefs.show,
          });
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [view, prefs.show, prefs.speed, keysData, marks, a]);

  const [removing, setRemoving] = useState(false);
  const seg = (on: boolean) => (on ? 'on' : '');
  const tabs = [
    {
      id: 'view',
      label: 'Listen', icon: 'recordings' as const,
      content: (
        <>
          <MenuGroup label="Watch">
            <Tiles
              label="Watch"
              items={(
                [
                  ['chords', 'Chords', 'chart', 'The chord grid'],
                  ['keys', 'Falling notes', 'l-fall', 'Every note falling onto a keyboard, with the chords and key named'],
                  ['play', 'Play along', 'l-staff', 'A part on your own instrument'],
                ] as const
              )
                .filter(([id]) => id !== 'keys' || !chordsOnly)
                .map(([id, label, pic, title]) => ({ id, label, pic, title, on: view === id, onClick: () => setPrefs({ view: id }) }))}
            />
          </MenuGroup>
          {!chordsOnly && (
          <MenuGroup label="Hear">
            <Tiles label="Hear" cols={4} items={HEAR.map((h) => ({ id: h.id, label: h.short, pic: ({ recording: 'recordings', both: 'h-both', notes: 'h-notes', melody: 'tune' } as const)[h.id], title: `${h.label}. The notes are what was worked out from the recording, played on piano`, on: hear === h.id, onClick: () => setHear(h.id) }))} />
          </MenuGroup>
          )}
          {!chordsOnly && (
          <MenuGroup label="Notes shown">
            <button className={seg(prefs.show === 'all')} onClick={() => setPrefs({ show: 'all' })}>
              Every note
            </button>
            <button className={seg(prefs.show === 'melody')} onClick={() => setPrefs({ show: 'melody' })} title="Dims everything but the tune on top">
              Melody only
            </button>
          </MenuGroup>
          )}
          <MenuGroup label="Speed" hint={engine.usingWebAudio && prefs.speed !== 1 ? 'Slower also sounds lower on this page.' : undefined}>
            {[0.5, 0.75, 0.9, 1].map((s) => (
              <button key={s} className={seg(prefs.speed === s)} onClick={() => setPrefs({ speed: s })}>
                {Math.round(s * 100)}%
              </button>
            ))}
          </MenuGroup>
        </>
      ),
    },
    ...(stems
      ? [
          {
            id: 'parts',
            label: 'Parts', icon: 'band' as const,
            content: (
              <>
                {stems.map((s, i) => (
                  <MenuGroup key={s.part} label={partLabel(s.part)}>
                    <button className={seg(partsOn[i])} onClick={() => togglePart(i)}>
                      {partsOn[i] ? 'On' : 'Off'}
                    </button>
                    <button className={seg(partsOn.every((v, k) => v === (k === i)))} onClick={() => soloPart(i)}>
                      Alone
                    </button>
                  </MenuGroup>
                ))}
                <MenuGroup label="Everything">
                  <button onClick={() => setPartsOn(stems.map(() => true))}>All parts on</button>
                </MenuGroup>
              </>
            ),
          },
        ]
      : []),
    {
      id: 'play',
      label: 'Play along', icon: 'play' as const,
      content: (
        <>
          <MenuGroup label="Your instrument">
            <Pick value={playPart.id} onChange={(e) => setPrefs({ view: 'play', playPart: e.target.value as PartId })}>
              {LINE_PARTS.map((pp) => (
                <option key={pp.id} value={pp.id}>
                  {pp.name}
                  {pp.reads ? ` (${pp.reads})` : ''}
                </option>
              ))}
            </Pick>
          </MenuGroup>
          <MenuGroup label="Play">
            <Tiles
              label="Play"
              items={[
                { id: 'melody', label: 'The melody', pic: 'tune', on: playSource === 'melody', disabled: !lineFor(a, 'melody'), onClick: () => setPrefs({ view: 'play', playSource: 'melody' }), title: 'The voice, or the lead instrument' },
                { id: 'bass', label: 'The bass line', pic: 'bass', on: playSource === 'bass', disabled: !lineFor(a, 'bass'), onClick: () => setPrefs({ view: 'play', playSource: 'bass' }) },
                { id: 'chords', label: 'Chord tones', pic: 'm-arpeggio', on: playSource === 'chords', onClick: () => setPrefs({ view: 'play', playSource: 'chords' }), title: 'The notes of each chord, to comp with' },
              ]}
            />
          </MenuGroup>
          <Tiles
            label="How it looks"
            cols={2}
            items={[
              { id: 'staff', label: 'On a staff', pic: 'l-staff', on: prefs.playNotes === 'staff', onClick: () => setPrefs({ playNotes: 'staff' }) },
              { id: 'boxes', label: 'Blocks', pic: 'l-boxes', on: prefs.playNotes === 'boxes', onClick: () => setPrefs({ playNotes: 'boxes' }) },
            ]}
          />
        </>
      ),
    },
    {
      id: 'count',
      label: 'Count', icon: 'ct-four' as const,
      content: (
        <>
          <MenuGroup label="Where is the one?" hint="If the bar lines are in the wrong place, move them a beat at a time.">
            <Tiles
              label="Where is the one"
              cols={2}
              items={[
                { id: 'sooner', label: 'A beat sooner', pic: 'ct-sooner', onClick: () => p.onFix(moveOne(a, -1)) },
                { id: 'later', label: 'A beat later', pic: 'ct-later', onClick: () => p.onFix(moveOne(a, 1)) },
              ]}
            />
          </MenuGroup>
          <MenuGroup label="Beats in a bar">
            <Tiles
              label="Beats in a bar"
              cols={2}
              items={[
                { id: '3', label: 'Three', pic: 'ct-three', on: a.beatsPerBar === 3, onClick: () => p.onFix(countIn(a, 3)) },
                { id: '4', label: 'Four', pic: 'ct-four', on: a.beatsPerBar === 4, onClick: () => p.onFix(countIn(a, 4)) },
              ]}
            />
          </MenuGroup>
          <MenuGroup label="The beat itself">
            <Tiles
              label="The beat itself"
              items={[
                { id: 'twice', label: 'Twice as fast', pic: 'ct-twice', disabled: a.tempo > 190, onClick: () => p.onFix(twiceTheBeats(a)), title: 'For a fast song that was counted in half' },
                { id: 'half', label: 'Half as fast', pic: 'ct-half', disabled: a.tempo < 60, onClick: () => p.onFix(halfTheBeats(a)), title: 'For a slow song that was counted double' },
                { id: 'and', label: 'It’s on the “and”', pic: 'ct-and', onClick: () => p.onFix(onTheAnd(a)), title: 'Moves every beat by half a beat' },
              ]}
            />
          </MenuGroup>
        </>
      ),
    },
    {
      id: 'song',
      label: 'Song', icon: 'song' as const,
      content: (
        <>
          <Tiles label="With the band" cols={1} items={[{ id: 'band', label: 'Play it with the band', pic: 'band', onClick: p.onChart, title: 'Puts these chords in My songs, to play in any key at any tempo' }]} />
          <MenuGroup label="Chords">
            <button className={seg(!prefs.simple)} onClick={() => setPrefs({ simple: false })}>
              As heard
            </button>
            <button className={seg(prefs.simple)} onClick={() => setPrefs({ simple: true })}>
              Simple chords
            </button>
          </MenuGroup>
          {p.readsTranspose % 12 !== 0 && (
            <MenuGroup label="Read in">
              <button className={seg(!prefs.mine)} onClick={() => setPrefs({ mine: false })}>
                Concert
              </button>
              <button className={seg(prefs.mine)} onClick={() => setPrefs({ mine: true })}>
                {p.readsName}
              </button>
            </MenuGroup>
          )}
          <MenuGroup label={a.title} hint={`About ${Math.round(a.tempo)} beats a minute · ${a.keys.map((k) => keyLabel(keyOf(k))).join(' → ')} · worked out from the recording, so a chord or two may be off (faded chords are the least sure).${a.cents ? ` This recording is tuned a little ${a.cents < 0 ? 'low' : 'high'} (${Math.abs(a.cents)}% of a half step).` : ''}`}>
            <button onClick={() => (removing ? p.onDelete() : setRemoving(true))}>{removing ? 'Yes, remove it' : 'Remove from this device'}</button>
            {removing && <button onClick={() => setRemoving(false)}>Keep it</button>}
          </MenuGroup>
        </>
      ),
    },
  ];

  const roman = cur && cur.symbol !== 'N' ? romanOf(cur.symbol, key) : '';
  return (
    <div className="night listen">
      <div className="night-bar">
        <button className={`night-play${playing ? ' on' : ''}`} onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? '❚❚' : '▶'}
        </button>
        <button className="night-stop" onClick={stop} aria-label="Back to the start" title="Back to the start">
          ■
        </button>
        <button
          className="night-btn"
          onClick={() => setPrefs({ view: view === 'chords' ? (chordsOnly ? 'play' : 'keys') : view === 'keys' ? 'play' : 'chords' })}
          title="Chord grid, falling notes, or play along on your instrument"
        >
          {<Pic name={view === 'chords' ? (chordsOnly ? 'tune' : 'keysinst') : view === 'keys' ? 'tune' : 'chart'} />}
          <span className="nb-label">{view === 'chords' ? (chordsOnly ? ' Play along' : ' Notes') : view === 'keys' ? ' Play along' : ' Chords'}</span>
        </button>
        {!chordsOnly && <button
          className={`night-btn ls-hear${hear !== 'recording' ? ' on' : ''}`}
          onClick={() => setHear(HEAR[(HEAR.findIndex((h) => h.id === hear) + 1) % HEAR.length].id)}
          title="What you hear: the recording, the notes the analysis heard (played on piano), or both. Tap to change."
        >
          🎧<span className="nb-label"> {HEAR.find((h) => h.id === hear)?.short}</span>
        </button>}
        <button className={`night-btn night-menu-btn${menu ? ' on' : ''}`} onClick={() => setMenu((m) => (m ? null : 'view'))}>
          ☰ Menu
        </button>
        <button
          className="night-btn"
          onClick={() => {
            const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
            const doc = document as Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
            if (document.fullscreenElement || doc.webkitFullscreenElement) void (document.exitFullscreen?.() ?? doc.webkitExitFullscreen?.());
            else if (el.requestFullscreen) void el.requestFullscreen().catch(() => undefined);
            else el.webkitRequestFullscreen?.();
          }}
          title="Full screen, for the TV"
        >
          ⛶<span className="nb-label"> Full screen</span>
        </button>
        <span className="night-title">
          {a.title}
          {prefs.speed !== 1 ? ` · ${Math.round(prefs.speed * 100)}%` : ''}
        </span>
        <button className="night-btn night-exit" onClick={p.onExit} aria-label="Exit">
          ✕<span className="nb-label"> Exit</span>
        </button>
      </div>

      {alert && <div className="ls-alert">{alert}</div>}
      {stems && (
        <div className="ls-parts" role="group" aria-label="Parts">
          <span className="ls-label">Parts</span>
          {stems.map((s, i) => (
            <button key={s.part} className={`ls-part${partsOn[i] ? ' on' : ''}`} onClick={() => {
                // a second tap within a moment = hear this part alone (touch screens don't send double-clicks reliably)
                const now = performance.now();
                if (lastTap.current.part === i && now - lastTap.current.at < 380) soloPart(i);
                else togglePart(i);
                lastTap.current = { part: i, at: now };
              }} title={`${partLabel(s.part)}: tap to switch on or off, double-tap to hear it alone`}>
              <span aria-hidden="true">{PART_ICONS[s.part] ?? '•'}</span> {partLabel(s.part)}
            </button>
          ))}
          {partsOn.some((v) => !v) && (
            <button className="ls-part all" onClick={() => setPartsOn(stems.map(() => true))}>
              All
            </button>
          )}
        </div>
      )}
      <div className="ls-now">
        <div className="ls-key">
          <span className="ls-label">Key</span>
          <b>{shownKey(key)}</b>
          {justChanged && prevKey && <small className="ls-mod">{keyMove(keyOf(prevKey), key)}</small>}
          {!justChanged && beatsToKey <= 8 && nextKey && <small className="ls-mod soon">→ {shownKey(keyOf(nextKey))} in {Math.max(1, Math.ceil(beatsToKey))}</small>}
        </div>
        <div className="ls-chord" style={cur && cur.symbol !== 'N' ? { color: chordColor(parseChord(cur.symbol)?.rootPc ?? 0, 1, 72) } : undefined}>
          <span className="ls-label">Now</span>
          <b>{cur ? shown(cur.symbol, key) : '–'}</b>
          {roman && <i>{roman}</i>}
        </div>
        <div className="ls-next">
          <span className="ls-label">Next</span>
          <b>{next ? shown(next.symbol, keyAtBeat(next.startBeat)) : '–'}</b>
          {next && beat >= 0 && <small>in {Math.max(1, next.startBeat - beat)}</small>}
        </div>
      </div>

      {view === 'chords' ? (
        <div className="ls-grid">
          {Array.from({ length: Math.ceil(bars.length / 4) }, (_, row) => {
            const rowBars = bars.slice(row * 4, row * 4 + 4);
            const keyChange = a.keys.find((k, i) => i > 0 && rowBars.some((b) => b.includes(k.startBeat)));
            return (
              <div key={row} ref={Math.floor(curBar / 4) === row ? rowRef : undefined} className="ls-row">
                {keyChange && <div className="ls-keychange">Key: {shownKey(keyOf(keyChange))}</div>}
                {rowBars.map((bar, bi) => (
                  <div key={bi} style={{ ['--per' as string]: a.beatsPerBar }} className={`ls-bar${bar.length < a.beatsPerBar ? ' short' : ''}`}>
                    {bar.map((b) => {
                      const ci = spanAt(a.chords, b);
                      const c = a.chords[ci];
                      const starts = c && (c.startBeat === b || b === bar[0]);
                      const pc = c && c.symbol !== 'N' ? parseChord(c.symbol)?.rootPc : undefined;
                      const unsure = c?.fit !== undefined && c.fit < 0.6;
                      return (
                        <button
                          key={b}
                          className={`ls-beat${b === beat ? ' at' : ''}${b < beat ? ' past' : ''}${unsure ? ' unsure' : ''}${pc !== undefined ? ' has' : ''}`}
                          style={pc !== undefined ? { ['--h' as string]: chordHue(pc) } : undefined}
                          onClick={() => seekBeat(b)}
                          title="Play from here"
                        >
                          {starts && c ? <span>{shown(c.symbol, keyAtBeat(b))}</span> : null}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      ) : view === 'play' ? (
        <ListenPlayAlong analysis={a} time={clock} part={playPart} source={playSource} notation={prefs.playNotes} />
      ) : (
        <div className="ls-keys">
          <canvas ref={canvas} className="ls-canvas" />
        </div>
      )}

      {menu && <NightMenu tabs={tabs} tab={menu} onTab={setMenu} onClose={() => setMenu(null)} />}
    </div>
  );
}
