import { useMemo, useState } from 'react';
import { PRESETS } from '../data/presets';
import { parseChart } from '../theory/chart';

interface Props {
  text: string;
  onApply: (text: string) => void;
  onClose: () => void;
}

export function ChartEditor({ text, onApply, onClose }: Props) {
  const [draft, setDraft] = useState(text);
  const parsed = useMemo(() => parseChart(draft), [draft]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Edit chart">
        <h2>Chart</h2>
        <p className="muted">
          Type chords in <b>concert pitch</b>, bars separated by <code>|</code>. Two chords in a bar split it evenly, <code>.</code> holds a chord another slot, <code>%</code> repeats the last bar.
        </p>
        <select
          value=""
          onChange={(e) => {
            const p = PRESETS.find((x) => x.id === e.target.value);
            if (p) setDraft(p.text);
          }}
          aria-label="Load a starter chart"
        >
          <option value="">Load a starter chart…</option>
          {PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {parseChart(p.text).chart.title}
            </option>
          ))}
        </select>
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} spellCheck={false} rows={12} />
        {parsed.warnings.length > 0 ? (
          <ul className="warnings">
            {parsed.warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        ) : (
          <p className="ok">
            {parsed.chart.bars.length} bars · {parsed.chart.tempo} bpm · {parsed.chart.beatsPerBar}/4
          </p>
        )}
        <div className="modal-actions">
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={() => onApply(draft)}>
            Use this chart
          </button>
        </div>
      </div>
    </div>
  );
}
