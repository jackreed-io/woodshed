import { WindFingering } from '../instruments/windFingerings';
import { INK } from '../theme';
import { ClarinetDiagram, extraKeyWords } from './ClarinetDiagram';

interface Props {
  fingering: WindFingering;
  width?: number;
  /** Position, when nested inside another SVG. */
  x?: number;
  y?: number;
}
const CX = 29.5;
const YS = [36, 52, 68, 92, 108, 124];

/** The six main holes, with a line between the hands, where the clarinet's drawing has them. */
function Holes({ holes }: { holes: boolean[] }) {
  return (
    <>
      {YS.map((y, i) => (
        <circle key={y} cx={CX} cy={y} r={6.6} fill={holes[i] ? INK : 'none'} stroke={INK} strokeWidth={1.5} />
      ))}
      <line x1={CX - 9.5} y1="80" x2={CX + 9.5} y2="80" stroke={INK} strokeWidth={1.3} />
    </>
  );
}

const key = (on: boolean, cx: number, cy: number, rx: number, ry: number) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={on ? INK : 'none'} stroke={INK} strokeWidth={1.2} />;

/**
 * Any wind fingering, drawn in the clarinet's box (58 × 162) so every view can
 * swap one for another. Extra keys sit where the hand finds them: palm keys at
 * the top, left little finger beside the third hole, right little finger below.
 */
export function WindDiagram({ fingering: f, width = 54, x, y }: Props) {
  if (f.kind === 'clarinet') return <ClarinetDiagram fingering={f} width={width} x={x} y={y} />;
  const box = { viewBox: '0 0 58 162', width, height: (width * 162) / 58, x, y, role: 'img' };
  if (f.kind === 'trumpet')
    return (
      <svg {...box} aria-label={f.valves.length ? `valves ${f.valves.join(' ')}` : 'open, no valves'}>
        {[1, 2, 3].map((v, i) => {
          const on = f.valves.includes(v);
          return (
            <g key={v}>
              <circle cx={CX} cy={40 + i * 34} r={13} fill={on ? INK : 'none'} stroke={INK} strokeWidth={1.8} />
              <text x={CX} y={45.6 + i * 34} textAnchor="middle" fontSize={16} fontWeight={800} fontFamily="Inter, system-ui, sans-serif" fill={on ? '#fff' : INK}>
                {v}
              </text>
            </g>
          );
        })}
      </svg>
    );
  if (f.kind === 'flute')
    return (
      <svg {...box} aria-label="flute fingering">
        {/* the thumb: B key, and the B♭ lever when it is the one in use */}
        <circle cx="9.5" cy="36" r="5.2" fill={f.thumb === 'b' ? INK : 'none'} stroke={INK} strokeWidth={1.5} />
        {f.thumb === 'bb' && key(true, 9.5, 23, 3, 5)}
        <Holes holes={f.holes} />
        {f.gs && key(true, CX + 13, 73, 5, 2.6)}
        {key(f.eb, CX + 13, 131, 3.4, 5.4)}
        {f.foot && key(true, CX + 2, 143, 6.5, 3.4)}
      </svg>
    );
  const has = (w: string) => f.extra.some((e) => e.startsWith(w));
  const low = f.extra.find((e) => /^LH pinky (B♭|B|C♯)$/.test(e));
  return (
    <svg {...box} aria-label="sax fingering">
      <ellipse cx="9.5" cy="36" rx="4.6" ry="7.4" fill={f.octave ? INK : 'none'} stroke={INK} strokeWidth={1.5} />
      {['palm D', 'palm E♭', 'palm F'].map((w, i) => has(w) && <g key={w}>{key(true, CX + 11, 12 + i * 8.5, 5, 2.8)}</g>)}
      <Holes holes={f.holes} />
      {has('bis') && <circle cx={CX} cy={44} r={2.6} fill={INK} />}
      {has('LH pinky G♯') && key(true, CX + 13, 73, 5, 2.6)}
      {low && (
        <g>
          {key(true, CX + 15, 73, 6, 4.6)}
          <text x={CX + 15} y={87} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="Inter, system-ui, sans-serif" fill={INK}>
            {low.replace('LH pinky ', '')}
          </text>
        </g>
      )}
      {has('side E') && key(true, CX - 13, 92, 2.6, 5)}
      {has('RH pinky E♭') && key(true, CX + 2, 138, 6.5, 3.2)}
      {has('RH pinky C') && key(true, CX + 2, 146, 6.5, 3.2)}
    </svg>
  );
}

/** Words for the keys that aren't plain finger holes. */
export function windWords(f: WindFingering): string[] {
  if (f.kind === 'clarinet') return extraKeyWords(f);
  if (f.kind === 'trumpet') return [f.valves.length ? f.valves.join(' + ') : 'open'];
  if (f.kind === 'flute') return [f.thumb === 'bb' ? 'B♭ thumb' : '', f.gs ? 'G♯ key' : '', f.foot ?? ''].filter(Boolean);
  return [f.octave ? 'octave key' : '', ...f.extra].filter(Boolean);
}
