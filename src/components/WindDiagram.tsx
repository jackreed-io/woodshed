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
  if (f.kind === 'violin') {
    // the neck as the player sees it: G D A E, with the tapes a teacher puts on for fingers 1, 2 and 3
    const strings = ['G', 'D', 'A', 'E'];
    const at = strings.indexOf(f.string);
    const X = (i: number) => 14 + i * 10.4; // room for a finger on the outside strings
    const Y = (half: number) => 34 + half * 15.5;
    const half = f.finger === 0 ? 0 : { 1: 2, 2: 4, 3: 5, 4: 7 }[f.finger as 1 | 2 | 3 | 4] + (f.finger === 1 && f.place === 'low' ? -1 : f.finger === 2 && f.place === 'low' ? -1 : f.finger === 3 && f.place === 'high' ? 1 : f.finger === 4 && f.place === 'low' ? -1 : 0);
    return (
      <svg {...box} aria-label={windWords(f).join(', ')}>
        {[2, 4, 5].map((h) => (
          <line key={h} x1={9} x2={50} y1={Y(h)} y2={Y(h)} stroke={INK} strokeWidth={1.4} opacity={0.4} />
        ))}
        <line x1={8} x2={51} y1={34} y2={34} stroke={INK} strokeWidth={3} />
        {strings.map((s, i) => (
          <g key={s} opacity={i === at ? 1 : 0.45}>
            <line x1={X(i)} x2={X(i)} y1={34} y2={156} stroke={INK} strokeWidth={i === at ? 4 : 1.6} />
            <text x={X(i)} y={18} textAnchor="middle" fontSize={i === at ? 21 : 9} fontWeight={i === at ? 900 : 600} fontFamily="Inter, system-ui, sans-serif" fill={INK}>
              {s}
            </text>
          </g>
        ))}
        {f.finger === 0 ? (
          <circle cx={X(at)} cy={34} r={7.5} fill="#fff" stroke={INK} strokeWidth={3.4} />
        ) : (
          <>
            <circle cx={X(at)} cy={Y(half)} r={13} fill={INK} />
            <text x={X(at)} y={Y(half) + 7} textAnchor="middle" fontSize={21} fontWeight={800} fontFamily="Inter, system-ui, sans-serif" fill="#fff">
              {f.finger}
            </text>
          </>
        )}
      </svg>
    );
  }
  if (f.kind === 'flute')
    return (
      <svg {...box} aria-label="flute fingering">
        {/* the thumb: B key, and the B♭ lever when it is the one in use */}
        <circle cx="9.5" cy="36" r="5.2" fill={f.thumb === 'b' ? INK : 'none'} stroke={INK} strokeWidth={1.5} />
        {f.thumb === 'bb' && key(true, 9.5, 23, 3, 5)}
        <Holes holes={f.holes} />
        {f.gs && key(true, CX + 13, 73, 5, 2.6)}
        {key(f.eb, CX + 13, 131, 3.4, 5.4)}
        {/* the two foot keys past it, C♯ then C, drawn together so it's plain which one is down */}
        {f.foot && key(f.foot.startsWith('C♯'), CX + 2, 143, 6.5, 3.2)}
        {f.foot && key(f.foot === 'low C', CX + 2, 151.5, 6.5, 3.2)}
      </svg>
    );
  const has = (w: string) => f.extra.some((e) => e.startsWith(w));
  const low = f.extra.find((e) => /^LH pinky (B♭|B|C♯)$/.test(e));
  // keys that come in a group are drawn as a group whenever one is down, so it's plain which one
  const any = (...ws: string[]) => ws.some(has);
  return (
    <svg {...box} aria-label="sax fingering">
      <ellipse cx="9.5" cy="36" rx="4.6" ry="7.4" fill={f.octave ? INK : 'none'} stroke={INK} strokeWidth={1.5} />
      {any('palm') && ['palm D', 'palm E♭', 'palm F'].map((w, i) => <g key={w}>{key(has(w), CX + 13, 8 + i * 8.5, 5, 2.8)}</g>)}
      <Holes holes={f.holes} />
      {has('bis') && <circle cx={CX + 9.5} cy={44} r={3.2} fill={INK} />}
      {has('LH pinky G♯') && key(true, CX + 13, 73, 5, 2.6)}
      {low && (
        <g>
          {key(true, CX + 15, 73, 6, 4.6)}
          <text x={CX + 15} y={87} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="Inter, system-ui, sans-serif" fill={INK}>
            {low.replace('LH pinky ', '')}
          </text>
        </g>
      )}
      {any('side') && ['side E', 'side C', 'side B♭'].map((w, i) => <g key={w}>{key(has(w), CX - 14, 88 + i * 11.5, 2.6, 4.8)}</g>)}
      {any('RH pinky') && key(has('RH pinky E♭'), CX + 2, 138, 6.5, 3.2)}
      {any('RH pinky') && key(has('RH pinky C'), CX + 2, 146.5, 6.5, 3.2)}
    </svg>
  );
}

/** Words for the keys that aren't plain finger holes. */
export function windWords(f: WindFingering): string[] {
  if (f.kind === 'clarinet') return extraKeyWords(f);
  if (f.kind === 'trumpet') return [f.valves.length ? f.valves.join(' + ') : 'open'];
  if (f.kind === 'violin') return [`${f.string} string, ${f.finger === 0 ? 'open' : `${f.place ? `${f.place} ` : ''}${['', '1st', '2nd', '3rd', '4th'][f.finger]} finger`}`];
  if (f.kind === 'flute') return [f.thumb === 'bb' ? 'B♭ thumb' : '', f.gs ? 'G♯ key' : '', f.foot ?? ''].filter(Boolean);
  return [f.octave ? 'octave key' : '', ...f.extra].filter(Boolean);
}
