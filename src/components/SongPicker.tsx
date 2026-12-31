import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { forgetSong, importSongs, libraryKept, starSong, useLibrary } from '../state/libraryStore';
import { Pic } from './Pics';
import { irealToChartText, readIReal } from '../theory/ireal';
import { readShare, searchSongs, Shared } from '../theory/library';
import { parseChart } from '../theory/chart';
import { Hard, HARD_NAMES, hardness } from '../theory/ease';

export interface SongEntry {
  id: string;
  title: string;
  /** Set for sight-reading pieces ("Sight-reading · level 2"). */
  group?: string;
  /** The melody is written out (not only the chords). */
  tune?: boolean;
  /** 1 easy, 2 medium, 3 hard. */
  hard?: Hard;
  christmas?: boolean;
  fiddle?: boolean;
  /** What someone made up on the spot, written out to learn. */
  solo?: boolean;
}

interface Props {
  /** Put the fiddle tunes at the top (for a fiddle player). */
  fiddler?: boolean;
  /** The songs that come with the app, and the sight-reading pieces. */
  builtIn: SongEntry[];
  currentId: string;
  onPick: (id: string) => void;
  /** A set-up someone shared: load it. */
  onShared: (s: Shared) => void;
  /** Open the chord editor (typing, MusicXML). */
  onEdit?: () => void;
  onClose: () => void;
}

type Filter = 'all' | 'fav' | 'recent' | 'mine' | 'sight';
interface Row extends SongEntry {
  kind: 'tune' | 'mine' | 'sight';
}
const MOST = 150;
/** What a song the player brought in holds, worked out once. */
const mineInfo = new Map<string, { tune: boolean; hard: Hard }>();
const infoOf = (s: { id: string; text: string }) => {
  let i = mineInfo.get(s.id);
  if (!i) {
    const { chart } = parseChart(s.text);
    mineInfo.set(s.id, (i = { tune: chart.melody.length > 0, hard: hardness(chart) }));
  }
  return i;
};

/** What a pasted text or an opened file holds. */
type Found =
  | { kind: 'ireal'; name?: string; items: { title: string; text: string }[]; simpler: number; empty: number }
  | { kind: 'share'; shared: Shared; title: string }
  | { kind: 'none' };

function look(text: string): Found {
  const shared = readShare(text);
  if (shared) return { kind: 'share', shared, title: parseChart(shared.text).chart.title };
  const r = readIReal(text);
  if (!r.songs.length) return { kind: 'none' };
  const items: { title: string; text: string }[] = [];
  let simpler = 0;
  let empty = 0;
  for (const s of r.songs) {
    const c = irealToChartText(s);
    if (!c.text) {
      empty++;
      continue;
    }
    if (c.warnings.length) simpler++;
    items.push({ title: s.composer && !/unknown/i.test(s.composer) ? `${s.title} (${s.composer})` : s.title, text: c.text });
  }
  return { kind: 'ireal', name: r.name, items, simpler, empty };
}

/** One, two or three dots: how hard a song is. */
export function HardDots({ n }: { n: Hard }) {
  return (
    <i className="hard" role="img" aria-label={HARD_NAMES[n]} title={HARD_NAMES[n]}>
      {[1, 2, 3].map((k) => (
        <b key={k} className={k <= n ? 'f' : ''} />
      ))}
    </i>
  );
}

/**
 * The song shelf: every song in one list that can be searched, with stars,
 * the ones played lately, the player's own songs, and the way to bring more
 * in (an iReal Pro link or file, or another player's share code).
 */
export function SongPicker({ builtIn, fiddler, currentId, onPick, onShared, onEdit, onClose }: Props) {
  const lib = useLibrary();
  const [view, setView] = useState<'list' | 'add'>('list');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [holds, setHolds] = useState<'tune' | 'chords' | null>(null);
  const [hard, setHard] = useState<Hard | null>(null);
  const [pasted, setPasted] = useState('');
  const [found, setFound] = useState<Found | null>(null);
  const [note, setNote] = useState('');
  const [removing, setRemoving] = useState('');
  const search = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    // with a mouse, start typing straight away; on a touch screen that would cover the list with the keyboard
    if (window.matchMedia?.('(pointer: fine)').matches) search.current?.focus();
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);

  const all: Row[] = useMemo(
    () => [
      ...lib.songs.map((s) => ({ id: s.id, title: s.title, kind: 'mine' as const, ...infoOf(s) })).sort((a, b) => a.title.localeCompare(b.title)),
      ...builtIn.map((s) => ({ ...s, kind: s.group ? ('sight' as const) : ('tune' as const) })),
    ],
    [lib.songs, builtIn],
  );
  const byId = useMemo(() => new Map(all.map((r) => [r.id, r])), [all]);
  const favs = useMemo(() => new Set(lib.favs), [lib.favs]);

  const rows = useMemo(() => {
    let list: Row[];
    if (filter === 'fav') list = lib.favs.map((id) => byId.get(id)).filter((r): r is Row => !!r);
    else if (filter === 'recent') list = lib.recent.map((id) => byId.get(id)).filter((r): r is Row => !!r);
    else if (filter === 'mine') list = all.filter((r) => r.kind === 'mine');
    else if (filter === 'sight') list = all.filter((r) => r.kind === 'sight');
    else list = all;
    if (holds) list = list.filter((r) => (holds === 'tune' ? r.tune || r.group : !r.tune && !r.group));
    if (hard) list = list.filter((r) => r.hard === hard);
    return searchSongs(list, q);
  }, [all, byId, filter, q, holds, hard, lib.favs, lib.recent]);

  // With nothing typed, "All" opens with what was played lately, then the shelves in turn.
  const sections: { label: string; rows: Row[] }[] = useMemo(() => {
    if (q.trim() || filter !== 'all') return [{ label: '', rows }];
    const easyUp = (list: Row[]) => [...list].sort((a, b) => (a.hard ?? 2) - (b.hard ?? 2));
    const tunes = rows.filter((r) => r.kind === 'tune' && r.tune && !r.christmas && !r.fiddle && !r.solo);
    const recent = lib.recent
      .map((id) => byId.get(id))
      .filter((r): r is Row => !!r && rows.includes(r))
      .slice(0, 4);
    const fiddle = { label: 'Fiddle tunes', rows: easyUp(rows.filter((r) => r.fiddle)) };
    return [
      { label: 'Played lately', rows: recent },
      ...(fiddler ? [fiddle] : []),
      { label: 'My songs', rows: rows.filter((r) => r.kind === 'mine') },
      { label: 'Solos to learn', rows: easyUp(rows.filter((r) => r.solo)) },
      ...([1, 2, 3] as const).map((h) => ({ label: `With the melody · ${HARD_NAMES[h].toLowerCase()}`, rows: tunes.filter((r) => r.hard === h) })),
      ...(fiddler ? [] : [fiddle]),
      { label: 'Christmas tunes', rows: easyUp(rows.filter((r) => r.christmas)) },
      { label: 'Chords only, to jam on', rows: easyUp(rows.filter((r) => r.kind === 'tune' && !r.tune)) },
      { label: 'Sight-reading', rows: rows.filter((r) => r.kind === 'sight') },
    ].filter((s) => s.rows.length);
  }, [rows, q, filter, lib.recent, byId, fiddler]);

  const total = sections.reduce((n, s) => n + s.rows.length, 0);
  let left = MOST;

  const take = (text: string) => {
    setPasted(text);
    setNote('');
    setFound(text.trim() ? look(text) : null);
  };
  const openFile = async (file: File) => {
    try {
      take(await file.text());
    } catch {
      setFound({ kind: 'none' });
    }
  };
  const addFound = () => {
    if (!found || found.kind === 'none') return;
    if (found.kind === 'share') {
      onShared(found.shared);
      onClose();
      return;
    }
    const r = importSongs(found.items.map((x) => ({ ...x, from: 'ireal' as const })));
    const already = found.items.length - r.added;
    if (found.items.length === 1) {
      onPick(r.ids[0]);
      onClose();
      return;
    }
    setNote(`Added ${r.added.toLocaleString()} song${r.added === 1 ? '' : 's'}${already ? ` (${already.toLocaleString()} ${already === 1 ? 'was' : 'were'} here already)` : ''}.${libraryKept() ? '' : " This browser wouldn't keep them, so they are here for this visit only."}`);
    setPasted('');
    setFound(null);
    setFilter('mine');
    setQ('');
    setView('list');
  };

  const chips: { id: Filter; label: string; n?: number }[] = [
    { id: 'all', label: 'All' },
    { id: 'fav', label: '★ Starred', n: lib.favs.filter((id) => byId.has(id)).length },
    { id: 'recent', label: 'Played lately' },
    { id: 'mine', label: 'My songs', n: lib.songs.length },
    { id: 'sight', label: 'Sight-reading' },
  ];

  return createPortal(
    <div className="lib-back" onClick={onClose}>
      <div className="lib" role="dialog" aria-label="Songs" onClick={(e) => e.stopPropagation()}>
        {view === 'list' ? (
          <>
            <div className="lib-head">
              <h2>Songs</h2>
              <button className="btn btn-primary lib-add" onClick={() => setView('add')}>
                + Add songs
              </button>
              <button className="lib-close" onClick={onClose} aria-label="Close">
                ×
              </button>
            </div>
            <input ref={search} className="lib-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${all.length.toLocaleString()} songs`} aria-label="Search songs" enterKeyHint="search" autoComplete="off" spellCheck={false} />
            <div className="lib-chips" role="group" aria-label="Which songs to show">
              {chips.map((c) => (
                <button key={c.id} className={`lib-chip${filter === c.id ? ' on' : ''}`} aria-pressed={filter === c.id} onClick={() => setFilter(c.id)}>
                  {c.label}
                  {c.n ? <small>{c.n.toLocaleString()}</small> : null}
                </button>
              ))}
            </div>
            {filter !== 'sight' && (
              <div className="lib-kinds">
                <div className="lib-seg" role="group" aria-label="Melody or chords">
                  {(
                    [
                      ['tune', 'Melody', 'tune', 'Songs with the real melody written out'],
                      ['chords', 'Chords only', 'chart', 'Songs with chords and no melody'],
                    ] as const
                  ).map(([id, name, pic, why]) => (
                    <button key={id} className={holds === id ? 'on' : ''} aria-pressed={holds === id} title={why} onClick={() => setHolds(holds === id ? null : id)}>
                      <Pic name={pic} />
                      {name}
                    </button>
                  ))}
                </div>
                <div className="lib-seg" role="group" aria-label="How hard">
                  {([1, 2, 3] as const).map((h) => (
                    <button key={h} className={hard === h ? 'on' : ''} aria-pressed={hard === h} onClick={() => setHard(hard === h ? null : h)}>
                      <HardDots n={h} />
                      {HARD_NAMES[h]}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {note && <p className="lib-note" role="status">{note}</p>}
            <div className="lib-list">
              {sections.map((sec) => {
                const show = sec.rows.slice(0, Math.max(0, left));
                left -= show.length;
                if (!show.length) return null;
                return (
                  <div key={sec.label || 'found'} className="lib-sec">
                    {sec.label && <h3>{sec.label}</h3>}
                    {show.map((r) => (
                      <div key={`${sec.label}${r.id}`} className={`lib-row${r.id === currentId ? ' on' : ''}`}>
                        <button
                          className="lib-song"
                          onClick={() => {
                            onPick(r.id);
                            onClose();
                          }}
                        >
                          {!r.group && <Pic name={r.tune ? 'tune' : 'chart'} title={r.tune ? 'With the melody' : 'Chords only'} />}
                          <b>{r.title}</b>
                          {(r.kind === 'mine' || r.group) && <small>{r.kind === 'mine' ? 'My song' : r.group}</small>}
                          {r.hard && !r.group && <HardDots n={r.hard} />}
                        </button>
                        {r.kind === 'mine' && filter === 'mine' && (
                          <button
                            className={`lib-del${removing === r.id ? ' sure' : ''}`}
                            onClick={() => {
                              if (removing === r.id) {
                                forgetSong(r.id);
                                setRemoving('');
                              } else setRemoving(r.id);
                            }}
                            aria-label={removing === r.id ? `Yes, remove ${r.title}` : `Remove ${r.title}`}
                          >
                            {removing === r.id ? 'Remove?' : '×'}
                          </button>
                        )}
                        <button className={`lib-star${favs.has(r.id) ? ' on' : ''}`} aria-pressed={favs.has(r.id)} aria-label={`${favs.has(r.id) ? 'Remove the star from' : 'Star'} ${r.title}`} onClick={() => starSong(r.id)}>
                          {favs.has(r.id) ? '★' : '☆'}
                        </button>
                      </div>
                    ))}
                  </div>
                );
              })}
              {total > MOST && (
                <p className="lib-more">
                  Showing {MOST} of {total.toLocaleString()}. Type a few letters to find one.
                </p>
              )}
              {total === 0 && (
                <p className="lib-empty">
                  {q.trim()
                    ? `Nothing called “${q.trim()}” here.`
                    : holds || hard
                      ? 'No songs like that here.'
                    : filter === 'fav'
                      ? 'No stars yet. Tap ☆ beside a song to keep it here.'
                      : filter === 'recent'
                        ? 'Songs you play will show here.'
                        : filter === 'mine'
                          ? 'Songs you bring in will show here.'
                          : 'No songs.'}{' '}
                  {(filter === 'mine' || q.trim()) && (
                    <button className="lib-link" onClick={() => setView('add')}>
                      Add songs
                    </button>
                  )}
                </p>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="lib-head">
              <button className="btn lib-backbtn" onClick={() => setView('list')}>
                ‹ Songs
              </button>
              <h2>Add songs</h2>
              <button className="lib-close" onClick={onClose} aria-label="Close">
                ×
              </button>
            </div>
            <div className="lib-addbody">
              <div className="lib-card">
                <h3>Bring your songs from iReal Pro</h3>
                <ol className="ir-steps">
                  <li>
                    <Pic name="ir-list" />
                    <b>Open a playlist</b>
                    <span>In iReal Pro. One playlist can hold hundreds of songs.</span>
                  </li>
                  <li>
                    <Pic name="ir-share" />
                    <b>Tap Share</b>
                    <span>Pick “iReal Pro format”, then save it to your Files.</span>
                  </li>
                  <li>
                    <Pic name="ir-file" />
                    <b>Choose it here</b>
                    <span>Every song in it lands in My songs.</span>
                  </li>
                </ol>
                <label className="btn btn-primary file-btn ir-choose">
                  Choose the file
                  <input
                    type="file"
                    accept=".html,.htm,.txt,text/html,text/plain"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void openFile(f);
                      e.target.value = '';
                    }}
                  />
                </label>
                <details className="nm-more ir-none">
                  <summary>No songs in iReal Pro yet?</summary>
                  <div className="nm-more-body">
                    <p>Open the Forums inside iReal Pro and import a playlist there. There is one of over 1,400 jazz standards. It's free, and you don't need an account. Then come back and do the three steps.</p>
                  </div>
                </details>
                <textarea value={pasted} onChange={(e) => take(e.target.value)} rows={2} placeholder="Or paste an iReal Pro code, or a code from another Woodshed player" aria-label="Paste an iReal Pro code or a share code" spellCheck={false} autoCapitalize="off" autoCorrect="off" />
                {found?.kind === 'none' && <p className="lib-warn">No songs found in that. It needs a link that starts irealb://, or a share code that starts WS1.</p>}
                {found?.kind === 'share' && (
                  <div className="lib-found">
                    <p>
                      A shared set-up: <b>{found.title}</b>
                      {found.shared.tempo ? ` · ${found.shared.tempo} bpm` : ''}
                      {found.shared.loop ? ` · bars ${Math.min(...found.shared.loop) + 1}–${Math.max(...found.shared.loop) + 1}` : ''}
                    </p>
                    <button className="btn btn-primary" onClick={addFound}>
                      Open it
                    </button>
                  </div>
                )}
                {found?.kind === 'ireal' && (
                  <div className="lib-found">
                    <p>
                      {found.items.length === 1 ? (
                        <>
                          Found <b>{found.items[0].title}</b>.
                        </>
                      ) : (
                        <>
                          Found <b>{found.items.length.toLocaleString()} songs</b>
                          {found.name ? ` in “${found.name}”` : ''}: {found.items.slice(0, 3).map((x) => x.title.replace(/ \(.*\)$/, '')).join(', ')}
                          {found.items.length > 3 ? '…' : ''}
                        </>
                      )}
                      {found.simpler > 0 && ` ${found.simpler === 1 && found.items.length === 1 ? 'A few chords are' : `${found.simpler.toLocaleString()} have chords`} written more simply than in iReal Pro.`}
                      {found.empty > 0 && ` ${found.empty} had no chords and ${found.empty === 1 ? 'is' : 'are'} left out.`}
                    </p>
                    <button className="btn btn-primary" onClick={addFound} disabled={!found.items.length}>
                      {found.items.length === 1 ? 'Play it' : `Add all ${found.items.length.toLocaleString()}`}
                    </button>
                  </div>
                )}
                <p className="lib-small">Chords only: repeats and endings are written out in the order they are played. Songs stay on this device.</p>
              </div>
              {onEdit && (
                <div className="lib-card">
                  <h3>A lead sheet, or type the chords</h3>
                  <p>Bring in a MusicXML file (from MuseScore, Sibelius, Finale, Dorico and others), or type a chart bar by bar.</p>
                  <button
                    className="btn"
                    onClick={() => {
                      onClose();
                      onEdit();
                    }}
                  >
                    Open the chart editor
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** A song's set-up as a code (and, where the app has an address of its own, a link) to send to someone. */
export function ShareSheet({ code, title, detail, onClose }: { code: string; title: string; detail: string; onClose: () => void }) {
  const [copied, setCopied] = useState('');
  const box = useRef<HTMLTextAreaElement>(null);
  const hosted = import.meta.env.MODE !== 'single' && /^https?:$/.test(location.protocol);
  const link = hosted ? `${location.origin}${location.pathname}#s=${code}` : '';
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onClose]);
  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
    } catch {
      // no clipboard here (some embedded views): select it so it can be copied by hand
      if (box.current) {
        box.current.value = text;
        box.current.focus();
        box.current.select();
        try {
          if (document.execCommand('copy')) setCopied(what);
          else setCopied('select');
        } catch {
          setCopied('select');
        }
      }
    }
  };
  const canSend = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  return createPortal(
    <div className="lib-back" onClick={onClose}>
      <div className="lib lib-share" role="dialog" aria-label="Share this set-up" onClick={(e) => e.stopPropagation()}>
        <div className="lib-head">
          <h2>Share this set-up</h2>
          <button className="lib-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="lib-addbody">
          <p className="lib-sharewhat">
            <b>{title}</b>
            <span>{detail}</span>
          </p>
          <textarea ref={box} readOnly value={link || code} rows={4} onFocus={(e) => e.currentTarget.select()} aria-label={link ? 'Link to this set-up' : 'Code for this set-up'} />
          <div className="lib-shareacts">
            {link && (
              <button className="btn btn-primary" onClick={() => void copy(link, 'link')}>
                {copied === 'link' ? 'Link copied ✓' : 'Copy the link'}
              </button>
            )}
            <button className={`btn${link ? '' : ' btn-primary'}`} onClick={() => void copy(code, 'code')}>
              {copied === 'code' ? 'Code copied ✓' : 'Copy the code'}
            </button>
            {canSend && (
              <button className="btn" onClick={() => void navigator.share(link ? { title: `Woodshed: ${title}`, url: link } : { title: `Woodshed: ${title}`, text: code }).catch(() => undefined)}>
                Send…
              </button>
            )}
          </div>
          {copied === 'select' && <p className="lib-small">It's selected above: copy it from there.</p>}
          <p className="lib-small">
            {link ? 'Whoever opens the link gets this song in this key, at this tempo, with this loop. ' : ''}To use a code: in Woodshed, tap the song's name, then <b>Add songs</b>, and paste it. It holds the chords, the key, the tempo and the loop, nothing else.
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
