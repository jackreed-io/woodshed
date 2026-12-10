import { Change, REHARM_LEVELS, SubId, SUBS } from '../theory/subs';
import { Fold } from './Fold';
import { pretty } from '../theory/keys';

interface Props {
  active: SubId[];
  changes: Change[];
  onToggle: (id: SubId) => void;
  /** The preset level these moves match, or null for a mix of your own. */
  level: number | null;
  onLevel: (subs: SubId[], every: number) => void;
}

/** Tick a substitution and the chart, band, lane and voicings all use the new chords. */
export function SubsPanel({ active, changes, onToggle, level, onLevel }: Props) {
  return (
    <section className="panel subs">
      <div className="panel-head">
        <h2>
          Reharmonise <span className="tag">{changes.length ? `${changes.length} change${changes.length > 1 ? 's' : ''}` : 'original chords'}</span>
        </h2>
      </div>
      <p className="muted small">Swap in richer chords. The chart, band, lane and voicings all follow. Same choice as Key, loop, reharmonise on Play along.</p>
      <div className="seg reharm-seg" role="group" aria-label="How much to reharmonise">
        {REHARM_LEVELS.map((l) => (
          <button key={l.level} className={level === l.level ? 'on' : ''} onClick={() => onLevel(l.subs, l.every)} title={l.hint}>
            {l.label}
          </button>
        ))}
      </div>
      <p className="muted small">{level === null ? 'Your own mix of moves.' : REHARM_LEVELS[level].hint}</p>
      <Fold id="subs-moves" label="Pick the moves yourself" summary={active.length ? SUBS.filter((s) => active.includes(s.id)).map((s) => s.label).join(', ') : 'none'} className="fold-inline">
      <div className="subs-grid">
        {SUBS.map((s) => (
          <label key={s.id} className={`sub-card${active.includes(s.id) ? ' on' : ''}`}>
            <span className="sub-top">
              <input type="checkbox" checked={active.includes(s.id)} onChange={() => onToggle(s.id)} />
              <b>{s.label}</b>
            </span>
            <span className="sub-idea">{s.idea}</span>
          </label>
        ))}
      </div>
      </Fold>
      {changes.length > 0 && (
        <ul className="sub-changes">
          {changes.map((c, i) => (
            <li key={i}>
              <span className="sub-bar">bar {c.bar + 1}</span> <s>{pretty(c.from)}</s> → <b>{pretty(c.to)}</b> <span className="muted">— {c.why}</span>
            </li>
          ))}
        </ul>
      )}
      {active.length > 0 && changes.length === 0 && <p className="muted small">None of the ticked substitutions fit this chart's chords — try a ii–V–I or the jazz blues.</p>}
    </section>
  );
}
