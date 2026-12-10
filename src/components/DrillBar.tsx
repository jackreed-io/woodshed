import { InstrumentDef } from '../instruments/defs';
import { DrillOptions, KEY_PLANS, KeyPlan, MATERIALS, PatternId, PATTERNS, REST_PLANS, RestPlan, Rhythm, RHYTHMS, Span, SPANS } from '../theory/drills';
import { mod12, pretty, tonicFor } from '../theory/keys';
import { Fold } from './Fold';
import { Pick } from './Pick';

interface Props {
  options: DrillOptions;
  /** The instrument the drill is written for. */
  def: InstrumentDef;
  active: boolean;
  onChange: (options: DrillOptions) => void;
  onStart: () => void;
}

/** Pick a scale/arpeggio, a pattern, a key plan, range and rhythm; it becomes the chart. */
export function DrillBar({ options, def, active, onChange, onStart }: Props) {
  const set = (patch: Partial<DrillOptions>) => onChange({ ...options, ...patch });
  const transposes = mod12(def.transpose) !== 0;
  const howSummary = [PATTERNS.find((x) => x.id === options.pattern)?.label, KEY_PLANS.find((x) => x.id === options.plan)?.label, SPANS.find((x) => x.id === options.span)?.label, RHYTHMS.find((x) => x.id === options.rhythm)?.label, REST_PLANS.find((x) => x.id === (options.rest ?? 'end'))?.label].filter(Boolean).join(' · ').toLowerCase();

  return (
    <div className={`drill${active ? ' drill-on' : ''}`}>
      <div className="drill-main">
      <Pick value={options.material} onChange={(e) => set({ material: e.target.value })} aria-label="Scale or arpeggio">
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
      <Pick value={options.tonicPc} onChange={(e) => set({ tonicPc: Number(e.target.value) })} aria-label="Key">
        {Array.from({ length: 12 }, (_, pc) => (
          <option key={pc} value={pc}>
            {pretty(tonicFor(pc, 'major'))}
            {transposes ? ` (concert ${pretty(tonicFor(pc - def.transpose, 'major'))})` : ''}
          </option>
        ))}
      </Pick>
      <button className={`btn${active ? '' : ' btn-primary'}`} onClick={onStart}>
        {active ? 'Drill loaded ✓' : 'Load drill'}
      </button>
      </div>
      <Fold id="drill-more" label="How it goes" summary={howSummary} className="fold-inline">
        <div className="drill-more">
      <Pick value={options.pattern} onChange={(e) => set({ pattern: e.target.value as PatternId })} aria-label="Pattern">
        {PATTERNS.map((p) => (
          <option key={p.id} value={p.id} title={p.hint}>
            {p.label}
          </option>
        ))}
      </Pick>
      <Pick value={options.plan} onChange={(e) => set({ plan: e.target.value as KeyPlan })} aria-label="Keys to cover">
        {KEY_PLANS.map((k) => (
          <option key={k.id} value={k.id}>
            {k.label}
          </option>
        ))}
      </Pick>
      <Pick value={options.span} onChange={(e) => set({ span: e.target.value as Span })} aria-label="Range">
        {SPANS.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </Pick>
      <Pick value={options.rhythm} onChange={(e) => set({ rhythm: Number(e.target.value) as Rhythm })} aria-label="Note value">
        {RHYTHMS.map((r) => (
          <option key={r.id} value={r.id}>
            {r.label}
          </option>
        ))}
      </Pick>
      <Pick value={options.rest ?? 'end'} onChange={(e) => set({ rest: e.target.value as RestPlan })} aria-label="Rests">
        {REST_PLANS.map((r) => (
          <option key={r.id} value={r.id}>
            {r.label}
          </option>
        ))}
      </Pick>
        </div>
      </Fold>
    </div>
  );
}
