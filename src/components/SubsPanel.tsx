import { Change, SubId, SUBS } from '../theory/subs';
import { pretty } from '../theory/keys';

interface Props {
  active: SubId[];
  changes: Change[];
  onToggle: (id: SubId) => void;
}

/** Tick a substitution and the chart, band, lane and voicings all use the new chords. */
export function SubsPanel({ active, changes, onToggle }: Props) {
  return (
    <section className="panel subs">
      <div className="panel-head">
        <h2>
          Substitution lab <span className="tag">{changes.length ? `${changes.length} change${changes.length > 1 ? 's' : ''}` : 'original chords'}</span>
        </h2>
      </div>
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
