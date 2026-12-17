import { DegreeSpec } from '../theory/voicings';
import { ALL_JOBS, HighwayView, jobColor } from './highway';

const LABELS: Record<DegreeSpec, string> = { '1': 'root', '3': '3rd', '5': '5th', '7': '7th', '9': '9', '11': '11', '13': '13' };
const STEP_LABELS: Partial<Record<DegreeSpec, string>> = { '9': '2', '11': '4', '13': '6' };

/**
 * The colour key for "by note job", where each job is a button: tap one to
 * grey it out (it stays on the road, just quiet), tap again to bring its colour
 * back. Turning everything back on clears the focus.
 */
export function JobKey({ view, onView }: { view: HighwayView; onView: (v: HighwayView) => void }) {
  const on = (s: DegreeSpec) => !view.focus || view.focus.includes(s);
  const toggle = (s: DegreeSpec) => {
    const now = ALL_JOBS.filter((x) => (x === s ? !on(x) : on(x)));
    onView({ ...view, colour: 'job', focus: now.length === ALL_JOBS.length || now.length === 0 ? null : now });
  };
  return (
    <>
      {ALL_JOBS.map((s) => (
        <button key={s} className={`job-chip${on(s) ? '' : ' off'}`} onClick={() => toggle(s)} title={on(s) ? `Grey out the ${LABELS[s]}` : `Colour the ${LABELS[s]} again`} aria-pressed={on(s)}>
          <i style={{ background: on(s) ? jobColor(s) : 'rgba(140, 138, 170, 0.45)' }} /> {view.steps && STEP_LABELS[s] ? STEP_LABELS[s] : LABELS[s]}
        </button>
      ))}
    </>
  );
}
