import { DrillOptions, MATERIALS, REST_PLANS, RestPlan, Rhythm, Span } from '../theory/drills';
import { pretty, tonicFor } from '../theory/keys';
import { MenuGroup } from './NightMenu';
import { Pick } from './Pick';

interface Props {
  drill: DrillOptions;
  /** Keep going round, or play it once. */
  loop: boolean;
  /** This scale is what is loaded now. */
  active: boolean;
  onChange: (patch: Partial<DrillOptions>) => void;
  onLoop: (loop: boolean) => void;
  onStart: () => void;
}

const LENGTHS: { id: Rhythm; label: string }[] = [
  { id: 1, label: 'Whole' },
  { id: 2, label: 'Half' },
  { id: 4, label: 'Quarter' },
  { id: 8, label: '8th' },
];
const RANGES: { id: Span; label: string }[] = [
  { id: '1', label: 'One octave' },
  { id: '2', label: 'Two octaves' },
  { id: 'register', label: 'Whole register' },
];

/** A scale to warm up on, with its note lengths, rests and looping; changes apply as it plays. */
export function ScaleWarmup({ drill, loop, active, onChange, onLoop, onStart }: Props) {
  const seg = (on: boolean) => (on ? 'on' : '');
  const rest: RestPlan = drill.rest ?? 'end';
  return (
    <div className="session-card scale-card">
      <div className="session-head">
        <b>Scale warm-up</b>
        <span className="muted small">{active ? 'Playing this scale: changes apply as it goes.' : 'Pick a scale and how to play it, then start.'}</span>
      </div>
      <MenuGroup label="Scale and key">
        <Pick value={drill.material} onChange={(e) => onChange({ material: e.target.value })} aria-label="Scale">
          {(['Beginner', 'Scales', 'Arpeggios'] as const).map((g) => (
            <optgroup key={g} label={g}>
              {MATERIALS.filter((m) => m.group === g).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </optgroup>
          ))}
        </Pick>
        <Pick value={drill.tonicPc} onChange={(e) => onChange({ tonicPc: Number(e.target.value) })} aria-label="Key">
          {Array.from({ length: 12 }, (_, pc) => (
            <option key={pc} value={pc}>
              {pretty(tonicFor(pc, 'major'))}
            </option>
          ))}
        </Pick>
      </MenuGroup>
      <MenuGroup label="Range">
        {RANGES.map((r) => (
          <button key={r.id} className={seg(drill.span === r.id)} onClick={() => onChange({ span: r.id })}>
            {r.label}
          </button>
        ))}
      </MenuGroup>
      <MenuGroup label="Notes">
        {LENGTHS.map((r) => (
          <button key={r.id} className={seg(drill.rhythm === r.id)} onClick={() => onChange({ rhythm: r.id })}>
            {r.label}
          </button>
        ))}
      </MenuGroup>
      <MenuGroup label="Rests">
        {REST_PLANS.map((r) => (
          <button key={r.id} className={seg(rest === r.id)} onClick={() => onChange({ rest: r.id })}>
            {r.id === 'none' ? 'None' : r.id === 'each' ? 'After every note' : 'A bar at the end'}
          </button>
        ))}
      </MenuGroup>
      <MenuGroup label="Repeat">
        <button className={seg(loop)} onClick={() => onLoop(true)}>
          Loop
        </button>
        <button className={seg(!loop)} onClick={() => onLoop(false)}>
          Play once
        </button>
      </MenuGroup>
      <button className="btn btn-primary session-go" onClick={onStart}>
        ▶ {active ? 'Start again from the top' : 'Play this scale'}
      </button>
    </div>
  );
}
