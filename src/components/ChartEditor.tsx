import { useMemo, useState } from 'react';
import { strFromU8, unzipSync } from 'fflate';
import { musicXmlToChartText } from '../theory/musicxml';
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
  const [importNotes, setImportNotes] = useState<string[]>([]);

  const importFile = async (file: File) => {
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let xml: string;
      if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
        // .mxl is a zip: the score is the first XML file outside META-INF.
        const files = unzipSync(bytes);
        const name = Object.keys(files).find((n) => !n.startsWith('META-INF') && /\.(musicxml|xml)$/i.test(n));
        if (!name) throw new Error('No score found inside that .mxl file.');
        xml = strFromU8(files[name]);
      } else xml = new TextDecoder().decode(bytes);
      const result = musicXmlToChartText(xml, (x) => new DOMParser().parseFromString(x, 'text/xml'));
      if (result.text) setDraft(result.text);
      setImportNotes(result.text ? [`Imported “${file.name}”. Check the chords and key, then press “Use this chart”.`, ...result.warnings] : result.warnings);
    } catch (e) {
      setImportNotes([`Couldn't read that file: ${(e as Error).message}`]);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Edit chart">
        <h2>Chart</h2>
        <p className="muted">
          Type chords in <b>concert pitch</b>, bars separated by <code>|</code>. Two chords in a bar split it evenly, <code>.</code> holds a chord another slot, <code>%</code> repeats the last bar. Lines starting with <code>&gt;</code> are the melody: note names with octaves (<code>C4</code> is middle C), <code>r</code> rests, <code>[A3 C4]</code> fits two notes in one slot.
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
        <label className="btn file-btn">
          Import MusicXML (.musicxml, .xml, .mxl)
          <input
            type="file"
            accept=".musicxml,.xml,.mxl"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void importFile(f);
              e.target.value = '';
            }}
          />
        </label>
        {importNotes.length > 0 && (
          <ul className="import-notes">
            {importNotes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        )}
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
