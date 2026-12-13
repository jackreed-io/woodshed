import { clarinetFingerings } from '../instruments/clarinetFingerings';
import { saxFingering, trumpetValves, violinSpot } from '../instruments/otherFingerings';
import { JamPart } from '../instruments/parts';
import { ClarinetDiagram } from './ClarinetDiagram';

/** Parts with a fingering chart in the Jam Room. */
export function hasFingering(part: JamPart): boolean {
  return ['clarinet', 'clarinet-c', 'alto-sax', 'tenor-sax', 'trumpet', 'violin'].includes(part.id);
}

const LIGHT = '#f2f0ff';

/** Three trumpet valves, pressed ones filled. */
function Valves({ valves, width }: { valves: number[]; width: number }) {
  const h = width * 0.42;
  return (
    <svg width={width} height={h} viewBox="0 0 72 30" role="img" aria-label={valves.length ? `valves ${valves.join(' ')}` : 'open'}>
      {[1, 2, 3].map((v, i) => {
        const on = valves.includes(v);
        return (
          <g key={v}>
            <circle cx={12 + i * 24} cy={14} r={10} fill={on ? LIGHT : 'none'} stroke={LIGHT} strokeWidth={2.4} />
            <text x={12 + i * 24} y={18.5} textAnchor="middle" fontSize={12} fontWeight={800} fill={on ? '#0a0b22' : LIGHT}>
              {v}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** A sax fingering like a method book: octave key on the left, six holes in a column, a line between the hands. */
function Sax({ midi, width }: { midi: number; width: number }) {
  const f = saxFingering(midi);
  if (!f) return null;
  const ys = [14, 32, 50, 76, 94, 112];
  return (
    <div className="pf-sax">
      <svg width={width * 0.75} height={width * 0.75 * (126 / 44)} viewBox="0 0 44 126" role="img" aria-label="sax fingering">
        <ellipse cx={8} cy={20} rx={5} ry={8} fill={f.octave ? LIGHT : 'none'} stroke={LIGHT} strokeWidth={1.8} />
        <line x1={18} x2={42} y1={63} y2={63} stroke={LIGHT} strokeWidth={1.6} />
        {ys.map((y, i) => (
          <circle key={i} cx={30} cy={y} r={7.2} fill={f.holes[i] ? LIGHT : 'none'} stroke={LIGHT} strokeWidth={2} />
        ))}
      </svg>
      {(f.extra.length > 0 || f.octave) && <small>{[f.octave ? 'octave key' : '', ...f.extra].filter(Boolean).join(' + ')}</small>}
    </div>
  );
}

/** Which string and which finger, in first position. */
function Violin({ midi }: { midi: number }) {
  const s = violinSpot(midi);
  if (!s) return <small className="pf-none">higher than 1st position</small>;
  return (
    <div className="pf-violin">
      <span className="pf-string">{s.string} string</span>
      <b>{s.finger === 0 ? 'open' : s.finger}</b>
      {s.finger > 0 && <small>{s.place === 'low' ? 'low' : s.place === 'high' ? 'high' : ''} finger</small>}
    </div>
  );
}

/** The fingering for one written note on a Jam Room part, or null if the part has no chart or the note is off it. */
export function PartFingering({ part, midi, width = 54 }: { part: JamPart; midi: number; width?: number }) {
  if (part.id === 'clarinet' || part.id === 'clarinet-c') {
    // read in C: add the clarinet's 2 to the note as read before looking it up (see CLAUDE.md)
    const f = clarinetFingerings(midi + (part.id === 'clarinet-c' ? 2 : 0))[0];
    return f ? (
      <span className="pf-clarinet">
        <ClarinetDiagram fingering={f} width={width} />
      </span>
    ) : null;
  }
  if (part.id === 'trumpet') {
    const v = trumpetValves(midi);
    return v ? (
      <div className="pf-trumpet">
        <Valves valves={v} width={Math.min(72, Math.max(60, width * 1.5))} />
        <small>{v.length ? v.join(' + ') : 'open'}</small>
      </div>
    ) : null;
  }
  if (part.id === 'alto-sax' || part.id === 'tenor-sax') return <Sax midi={midi} width={width} />;
  if (part.id === 'violin') return <Violin midi={midi} />;
  return null;
}
