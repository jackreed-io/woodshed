import { ReactNode, useState } from 'react';
import { InstrumentDef } from '../instruments/defs';
import { applyPattern, DrillOptions, KEY_PLANS, KeyPlan, kindOf, MATERIAL_KINDS, MaterialKind, MATERIALS, PATTERN_KINDS, PatternId, PatternKind, PATTERNS, REST_PLANS, Rhythm, RHYTHMS, shapeOf, Span, SPANS } from '../theory/drills';
import { addTo, drillOf, fits, itemOf, listNow, newList, READY_LISTS, renameList, takeOut } from '../theory/drillList';
import { setDrillLists, useDrillLists } from '../state/drillListStore';
import { mod12, pretty, tonicFor } from '../theory/keys';
import { Fold } from './Fold';
import { Pick } from './Pick';
import { PicName, Tiles } from './Pics';

const RHYTHM_SHORT: Record<Rhythm, string> = { 1: 'Whole', 2: 'Half', 4: 'Quarter', 8: '8ths', 12: 'Triplets', 16: '16ths' };
const SPAN_SHORT: Record<Span, string> = { '1': '1 octave', '2': '2 octaves', register: 'Register', full: 'Everything' };
const PLAN_SHORT: Record<KeyPlan, string> = { one: 'This key', fourths: 'All, by 4ths', halfsteps: 'All, by steps' };

/** The drill drawn from its own notes: heights are real pitches, first and last lit. */
function NotesPic({ notes, joined }: { notes: number[]; joined?: boolean }) {
  const lo = Math.min(...notes);
  const span = Math.max(4, Math.max(...notes) - lo);
  const x = (i: number) => 6 + (i / Math.max(1, notes.length - 1)) * 52;
  const y = (m: number) => 35 - ((m - lo) / span) * 29;
  return (
    <svg className="pic" viewBox="0 0 64 40" aria-hidden="true">
      {joined && <polyline points={notes.map((m, i) => `${x(i)},${y(m)}`).join(' ')} fill="none" stroke="currentColor" strokeWidth={1.6} opacity={0.55} />}
      {notes.map((m, i) => (
        <circle key={i} cx={x(i)} cy={y(m)} r={joined ? 2.9 : 3.1} fill={m === lo || (!joined && m - lo === 12) ? 'var(--dot, #d8603f)' : 'currentColor'} />
      ))}
    </svg>
  );
}
const LADDER = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19];
const patternNotes = (id: PatternId) => (id === 'updown' ? [0, 2, 4, 5, 7, 9, 11, 12] : applyPattern(LADDER, id).slice(0, id === 'thirdsweave' ? 8 : 9));
interface Props {
  options: DrillOptions;
  /** The instrument the drill is written for. */
  def: InstrumentDef;
  playing: boolean;
  onChange: (options: DrillOptions) => void;
  onPlay: () => void;
  /** To another drill: onwards, back, or one in the playlist. */
  onGo: (to: 1 | -1 | { at: number }, play?: boolean) => void;
  onFull: () => void;
}

/** What to practise: the notes, the pattern, the key, and a Play button beside them. Pickers unfold, with pictures and filters. */
export function DrillBar({ options, def, playing, onChange, onPlay, onGo, onFull }: Props) {
  const [open, setOpen] = useState<'what' | 'pattern' | 'lists' | null>(null);
  const lists = useDrillLists();
  const list = listNow(lists);
  const [kind, setKind] = useState<MaterialKind | null>(null);
  const [skill, setSkill] = useState<PatternKind | null>(null);
  const set = (patch: Partial<DrillOptions>) => onChange({ ...options, ...patch });
  const transposes = mod12(def.transpose) !== 0;
  const material = MATERIALS.find((m) => m.id === options.material) ?? MATERIALS[0];
  const pattern = PATTERNS.find((p) => p.id === options.pattern) ?? PATTERNS[0];
  const short = (id: string) => (MATERIALS.find((m) => m.id === id)?.label ?? '').replace(/ (scale|mode|arpeggio)\b/, '').replace(/ \(.*\)$/, '');
  const patternName = (id: PatternId) => (PATTERNS.find((p) => p.id === id)?.label ?? '').replace(/ \(.*\)$/, '');
  const openList = (id: string | null) => {
    const next = { ...lists, open: id, at: 0 };
    const l = listNow(next);
    setDrillLists(next);
    if (l) onChange(drillOf(l.items[0], options));
    setOpen(null);
  };
  /** Into the playlist of your own that is on, or a new one. */
  const keep = () => setDrillLists(list?.mine ? addTo(lists, list.id, itemOf(options)) : newList(lists, [itemOf(options)]));
  const howSummary = [RHYTHMS.find((x) => x.id === options.rhythm)?.label, SPANS.find((x) => x.id === options.span)?.label, KEY_PLANS.find((x) => x.id === options.plan)?.label, REST_PLANS.find((x) => x.id === (options.rest ?? 'end'))?.label].filter(Boolean).join(' · ').toLowerCase();
  const chips = <T extends string>(label: string, list: { id: T; label: string }[], at: T | null, on: (id: T | null) => void) => (
    <div className="dr-chips" role="group" aria-label={label}>
      <button className={at === null ? 'on' : ''} aria-pressed={at === null} onClick={() => on(null)}>
        All
      </button>
      {list.map((k) => (
        <button key={k.id} className={at === k.id ? 'on' : ''} aria-pressed={at === k.id} onClick={() => on(k.id)}>
          {k.label}
        </button>
      ))}
    </div>
  );
  const card = (id: string, label: string, hint: string | undefined, pic: ReactNode, on: boolean, go: () => void, off = false) => (
    <button key={id} className={`tile${on ? ' on' : ''}`} aria-pressed={on} disabled={off} title={off ? 'Needs more notes than this has: try two octaves, or a longer scale' : hint} onClick={go}>
      {pic}
      <span>{label}</span>
    </button>
  );

  return (
    <div className="drill drill-on">
      <div className="dr-row">
        <button className="dr-pick" aria-expanded={open === 'what'} onClick={() => setOpen(open === 'what' ? null : 'what')}>
          <NotesPic notes={shapeOf(material)} />
          <span>
            <small>Play</small>
            <b>{material.label}</b>
          </span>
          <i aria-hidden="true">{open === 'what' ? '▴' : '▾'}</i>
        </button>
        <button className="dr-pick" aria-expanded={open === 'pattern'} onClick={() => setOpen(open === 'pattern' ? null : 'pattern')}>
          <NotesPic notes={patternNotes(pattern.id)} joined />
          <span>
            <small>Pattern</small>
            <b>{pattern.label}</b>
          </span>
          <i aria-hidden="true">{open === 'pattern' ? '▴' : '▾'}</i>
        </button>
        <label className="dr-key">
          <small>Key</small>
          <Pick value={options.tonicPc} onChange={(e) => set({ tonicPc: Number(e.target.value) })} aria-label="Key">
            {Array.from({ length: 12 }, (_, pc) => (
              <option key={pc} value={pc}>
                {pretty(tonicFor(pc, 'major'))}
                {transposes ? ` (concert ${pretty(tonicFor(pc - def.transpose, 'major'))})` : ''}
              </option>
            ))}
          </Pick>
        </label>
      </div>
      {open === 'what' && (
        <div className="dr-menu">
          {chips('Kinds of scale', MATERIAL_KINDS, kind, setKind)}
          <div className="tiles dr-tiles">
            {MATERIALS.filter((m) => !kind || kindOf(m) === kind).map((m) =>
              card(m.id, m.label.replace(/ (scale|mode)\b/, ''), m.label, <NotesPic notes={shapeOf(m)} />, m.id === material.id, () => {
                set({ material: m.id, ...(fits(m, options.pattern, options.span) ? {} : { pattern: 'updown' as const }) });
                setOpen(null);
              }),
            )}
          </div>
        </div>
      )}
      {open === 'pattern' && (
        <div className="dr-menu">
          {chips('Kinds of pattern', PATTERN_KINDS, skill, setSkill)}
          <div className="tiles dr-tiles">
            {PATTERNS.filter((x) => !skill || x.kind === skill).map((x) =>
              card(x.id, x.label.replace(/ \(.*\)$/, ''), x.hint, <NotesPic notes={patternNotes(x.id)} joined />, x.id === pattern.id, () => {
                set({ pattern: x.id });
                setOpen(null);
              }, !fits(material, x.id, options.span)),
            )}
          </div>
        </div>
      )}
      <div className="dr-go">
        <button className="btn btn-primary dr-play" onClick={onPlay}>
          {playing ? '❚❚ Pause' : '▶ Play this drill'}
        </button>
        <button className="btn dr-full" onClick={onFull}>
          ⛶ Read it full screen
        </button>
      </div>
      <div className="dr-list">
        <div className="dr-list-head">
          <button className="btn dr-list-btn" aria-expanded={open === 'lists'} onClick={() => setOpen(open === 'lists' ? null : 'lists')}>
            ♫ {list ? list.name : 'Drill playlists'} <span aria-hidden="true">{open === 'lists' ? '▴' : '▾'}</span>
          </button>
          <button className="btn" onClick={keep} title={list?.mine ? `Add this drill to ${list.name}` : 'Start a playlist of your own with this drill'}>
            + Add this drill
          </button>
          {list && (
            <label className="dr-rounds">
              <small>Move on after</small>
              <Pick value={lists.rounds} onChange={(e) => setDrillLists({ ...lists, rounds: Number(e.target.value) })} aria-label="When the next drill starts">
                <option value={1}>1 time</option>
                <option value={2}>2 times</option>
                <option value={4}>4 times</option>
                <option value={0}>I tap Next</option>
              </Pick>
            </label>
          )}
        </div>
        {open === 'lists' && (
          <div className="dr-menu">
            <div className="tiles dr-tiles">
              {card('none', 'No playlist', 'One drill, as long as you like', <NotesPic notes={shapeOf(material)} />, !list, () => openList(null))}
              {[...READY_LISTS, ...lists.mine].map((l) =>
                card(l.id, `${l.name} · ${l.items.length}`, l.items.map((x) => `${short(x.material)}, ${patternName(x.pattern).toLowerCase()}`).join(' → '), <NotesPic notes={patternNotes(l.items[Math.min(1, l.items.length - 1)].pattern)} joined />, l.id === list?.id, () => openList(l.id)),
              )}
            </div>
          </div>
        )}
        {list && open !== 'lists' && (
          <>
            {list.mine && <input className="dr-name" value={list.name} aria-label="Playlist name" onChange={(e) => setDrillLists(renameList(lists, list.id, e.target.value))} />}
            <ol className="dr-steps">
              {list.items.map((x, i) => (
                <li key={i} className={i === lists.at ? 'at' : ''}>
                  <button aria-current={i === lists.at} onClick={() => onGo({ at: i })}>
                    <em>{i + 1}</em>
                    <NotesPic notes={patternNotes(x.pattern)} joined />
                    <span>
                      <b>{short(x.material)}</b>
                      <small>{patternName(x.pattern)}</small>
                    </span>
                  </button>
                  {list.mine && (
                    <button className="dr-minus" aria-label={`Take out drill ${i + 1}`} title="Take it out" onClick={() => setDrillLists(takeOut(lists, list.id, i))}>
                      −
                    </button>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
      <Fold id="drill-more" label="More" summary={howSummary} className="fold-inline">
        <div className="drill-pics">
          <div className="dp-group">
          <span className="nv-label">Note length</span>
          <Tiles label="Note length" cols={3} items={RHYTHMS.map((r) => ({ id: `${r.id}`, label: RHYTHM_SHORT[r.id], pic: `d-${r.id}` as PicName, on: options.rhythm === r.id, onClick: () => set({ rhythm: r.id }), title: r.label }))} />
          <span className="nv-label">Rests</span>
          <Tiles label="Rests" items={REST_PLANS.map((r) => ({ id: r.id, label: r.id === 'none' ? 'None' : r.id === 'each' ? 'Every note' : 'At the end', pic: `rp-${r.id}` as PicName, on: (options.rest ?? 'end') === r.id, onClick: () => set({ rest: r.id }), title: r.label }))} />
          </div>
          <div className="dp-group">
          <span className="nv-label">How far</span>
          <Tiles label="Range" cols={4} items={SPANS.map((x) => ({ id: x.id, label: SPAN_SHORT[x.id], pic: `s-${x.id}` as PicName, on: options.span === x.id, onClick: () => set({ span: x.id }), title: x.label }))} />
          <span className="nv-label">Keys</span>
          <Tiles label="Keys to cover" items={KEY_PLANS.map((k) => ({ id: k.id, label: PLAN_SHORT[k.id], pic: `kp-${k.id}` as PicName, on: options.plan === k.id, onClick: () => set({ plan: k.id }), title: k.label }))} />
          </div>
        </div>
      </Fold>
    </div>
  );
}
