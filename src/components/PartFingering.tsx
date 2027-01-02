import { instrumentDef, InstrumentId } from '../instruments/defs';
import { JamPart } from '../instruments/parts';
import { windFingerings } from '../instruments/windFingerings';
import { WindDiagram, windWords } from './WindDiagram';

/** Which instrument's fingerings a part uses; parts not listed have no chart. */
const CHART: Partial<Record<JamPart['id'], InstrumentId>> = { clarinet: 'clarinet', 'clarinet-c': 'clarinet', flute: 'flute', 'alto-sax': 'alto-sax', 'tenor-sax': 'tenor-sax', trumpet: 'trumpet', violin: 'fiddle' };

/** Parts with a fingering chart in the Jam Room. */
export const hasFingering = (part: JamPart): boolean => !!CHART[part.id];

/**
 * The fingering for one written note on a Jam Room part, in the same drawing as
 * everywhere else. `name` is the note as spelled on the page. The drawing is in
 * ink, and the styles turn it light at night.
 */
export function PartFingering({ part, midi, name, width = 54 }: { part: JamPart; midi: number; name?: string; width?: number }) {
  const id = CHART[part.id];
  if (!id) return null;
  const shift = part.id === 'clarinet-c' ? (instrumentDef('clarinet', 'c').fingerShift ?? 0) : 0;
  const f = windFingerings(id, midi + shift, name)[0];
  if (!f) return <small className="pf-none">off the chart</small>;
  const words = f.kind === 'clarinet' ? [] : windWords(f);
  return (
    <span className="pf">
      <WindDiagram fingering={f} width={id === 'fiddle' ? width * 1.15 : width} />
      {words.length > 0 && <small>{words.join(' + ')}</small>}
    </span>
  );
}
