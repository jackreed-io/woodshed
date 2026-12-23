import { InstrumentDef } from '../instruments/defs';
import { DrillOptions, KEY_PLANS, KeyPlan, MATERIALS, PatternId, PATTERNS, REST_PLANS, Rhythm, RHYTHMS, Span, SPANS } from '../theory/drills';
import { mod12, pretty, tonicFor } from '../theory/keys';
import { Fold } from './Fold';
import { Pick } from './Pick';
import { PicName, Tiles } from './Pics';

const PATTERN_SHORT: Record<PatternId, string> = { updown: 'Up + down', thirds: 'In 3rds', groups4: 'In fours', cells1235: '1 · 2 · 3 · 5', triads: 'Triads', returning: 'There + back' };
const RHYTHM_SHORT: Record<Rhythm, string> = { 1: 'Whole', 2: 'Half', 4: 'Quarter', 8: '8ths', 12: 'Triplets', 16: '16ths' };
const SPAN_SHORT: Record<Span, string> = { '1': '1 octave', '2': '2 octaves', register: 'Register', full: 'Everything' };
const PLAN_SHORT: Record<KeyPlan, string> = { one: 'This key', fourths: 'All, by 4ths', halfsteps: 'All, by steps' };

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
        <div className="drill-pics">
          <div className="dp-group">
          <span className="nv-label">Pattern</span>
          <Tiles label="Pattern" items={PATTERNS.map((x) => ({ id: x.id, label: PATTERN_SHORT[x.id], pic: `dp-${x.id}` as PicName, on: options.pattern === x.id, onClick: () => set({ pattern: x.id }), title: `${x.label}. ${x.hint}` }))} />
          <span className="nv-label">Note length</span>
          <Tiles label="Note length" cols={3} items={RHYTHMS.map((r) => ({ id: `${r.id}`, label: RHYTHM_SHORT[r.id], pic: `d-${r.id}` as PicName, on: options.rhythm === r.id, onClick: () => set({ rhythm: r.id }), title: r.label }))} />
          </div>
          <div className="dp-group">
          <span className="nv-label">How far</span>
          <Tiles label="Range" cols={4} items={SPANS.map((x) => ({ id: x.id, label: SPAN_SHORT[x.id], pic: `s-${x.id}` as PicName, on: options.span === x.id, onClick: () => set({ span: x.id }), title: x.label }))} />
          <span className="nv-label">Keys</span>
          <Tiles label="Keys to cover" items={KEY_PLANS.map((k) => ({ id: k.id, label: PLAN_SHORT[k.id], pic: `kp-${k.id}` as PicName, on: options.plan === k.id, onClick: () => set({ plan: k.id }), title: k.label }))} />
          <span className="nv-label">Rests</span>
          <Tiles label="Rests" items={REST_PLANS.map((r) => ({ id: r.id, label: r.id === 'none' ? 'None' : r.id === 'each' ? 'Every note' : 'At the end', pic: `rp-${r.id}` as PicName, on: (options.rest ?? 'end') === r.id, onClick: () => set({ rest: r.id }), title: r.label }))} />
          </div>
        </div>
      </Fold>
    </div>
  );
}
