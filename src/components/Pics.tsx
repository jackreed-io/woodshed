import { ReactNode } from 'react';
import { DegreeSpec } from '../theory/voicings';
import { jobColor } from './highway';

/**
 * The pictures on the menus. Each one shows what a choice does (a pattern as
 * its contour, a chord shape as its diagram, a feel as its rhythm), so a menu
 * can be read at a glance. Drawn in a 64 × 40 box, in the text colour plus the
 * app's own note colours.
 */

const F = 'currentColor';
const S = { fill: 'none', stroke: F, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const thin = { ...S, strokeWidth: 1.1, opacity: 0.45 };
const AMBER = '#f2b84b';
const TEAL = '#46dcc8';
const PINK = '#ff7a9c';
const VIOLET = '#a99cff';

const dot = (x: number, y: number, r: number, fill = F, k?: string | number, o = 1) => <circle key={k ?? `${x}-${y}`} cx={x} cy={y} r={r} fill={fill} opacity={o} />;
const staff = (y = 10, gap = 5, x0 = 4, x1 = 60) => [0, 1, 2, 3, 4].map((i) => <path key={`s${i}`} d={`M${x0} ${y + i * gap}H${x1}`} {...thin} />);
const note = (x: number, y: number, fill = F, k?: string) => (
  <g key={k ?? `n${x}`}>
    <ellipse cx={x} cy={y} rx={3.5} ry={2.6} fill={fill} transform={`rotate(-18 ${x} ${y})`} />
    <path d={`M${x + 3.1} ${y - 1}V${y - 13}`} stroke={fill} strokeWidth={1.5} />
  </g>
);
const label = (x: number, y: number, t: string, size = 11, fill = F, k?: string) => (
  <text key={k ?? `${x}${t}`} x={x} y={y} fill={fill} fontSize={size} fontWeight={800} textAnchor="middle" fontFamily="inherit">
    {t}
  </text>
);

/** A line of notes as its shape: heights 0–10, low to high. */
const contour = (hs: number[], hot: number[] = []) => {
  const top = Math.max(...hs, 1);
  const pts = hs.map((h, i) => [6 + (i * 52) / Math.max(1, hs.length - 1), 34 - (h / top) * 28] as const);
  return (
    <>
      <path d={`M${pts.map((p) => p.join(' ')).join('L')}`} {...S} strokeWidth={1.4} opacity={0.5} />
      {pts.map(([x, y], i) => dot(x, y, 2.9, hot.includes(i) ? AMBER : F, i))}
    </>
  );
};

/** The jobs in a chord as coloured, numbered beads; the ones not in `on` are grey. */
const beads = (all: DegreeSpec[], on: DegreeSpec[] = all, r = all.length > 5 ? 4.6 : 7) => {
  const step = all.length > 5 ? 8.6 : 15.6;
  const x0 = 32 - ((all.length - 1) * step) / 2;
  return all.map((s, i) => (
    <g key={s}>
      {dot(x0 + i * step, 20 + (all.length > 5 ? (i % 2 ? -5 : 5) : 0), r, on.includes(s) ? jobColor(s) : F, s, on.includes(s) ? 1 : 0.22)}
      {all.length <= 5 && on.includes(s) && label(x0 + i * step, 23.6, s === '1' ? 'R' : s, 10, '#14122e')}
    </g>
  ));
};

/** A guitar chord box: frets low string to high, null = not played. */
const grip = (frets: (number | null)[], root: number) => {
  if (!frets.some((f) => f !== null)) return label(32, 26, '—', 16);
  const lo = Math.max(1, Math.min(...frets.filter((f): f is number => f !== null && f > 0)));
  return (
    <g transform="translate(17 4)">
      {[0, 1, 2, 3, 4, 5].map((s) => (
        <path key={s} d={`M${s * 6} 0V32`} {...thin} />
      ))}
      {[0, 1, 2, 3, 4].map((f) => (
        <path key={f} d={`M0 ${f * 8}H30`} {...thin} strokeWidth={f === 0 ? 2.4 : 1.1} />
      ))}
      {frets.map((f, s) => (f === null ? null : dot(s * 6, f === 0 ? -2.5 : (f - lo) * 8 + 4, 3.1, s === root ? AMBER : F, s)))}
    </g>
  );
};

/** A stretch of keys (two octaves unless said), with some lit: left hand teal, right hand amber. Semitones above the first C. */
const keys = (left: number[], right: number[], octaves = 2) => {
  const whites = Array.from({ length: octaves }, (_, o) => [0, 2, 4, 5, 7, 9, 11].map((n) => n + 12 * o)).flat();
  const w = 60 / whites.length;
  const lit = (n: number) => (left.includes(n) ? TEAL : right.includes(n) ? AMBER : null);
  return (
    <>
      {whites.map((n, i) => (
        <rect key={n} x={2 + i * w} y={6} width={w - 0.6} height={28} rx={1} fill={lit(n) ?? '#efeaff'} opacity={lit(n) ? 1 : 0.8} />
      ))}
      {whites.slice(0, -1).map((n, i) =>
        whites[i + 1] - n === 2 ? <rect key={`b${n}`} x={2 + (i + 1) * w - w * 0.33} y={6} width={w * 0.62} height={17} rx={0.8} fill={lit(n + 1) ?? '#17152f'} /> : null,
      )}
    </>
  );
};

/** One bar as bouncing balls: where the hits fall (0–1), heavy ones big. */
const bounce = (hits: number[], heavy: number[] = [0], col = AMBER) => {
  const xs = hits.map((h) => 6 + h * 52);
  return (
    <>
      <path d="M4 32H60" {...thin} />
      {xs.map((x, i) => {
        const to = i < xs.length - 1 ? xs[i + 1] : 60;
        const h = Math.min(22, (to - x) * 1.1);
        return <path key={i} d={`M${x} 29Q${(x + to) / 2} ${29 - h * 1.6} ${to} 29`} {...S} strokeWidth={1.4} opacity={0.5} />;
      })}
      {xs.map((x, i) => dot(x, 29, heavy.includes(i) ? 4.2 : 2.8, heavy.includes(i) ? col : F, `h${i}`))}
    </>
  );
};
const road = (top: number, look: 'lanes' | 'neon' | 'classic' = 'lanes', y0 = 5) => {
  const x = (u: number, y: number) => {
    const t = (y - y0) / (36 - y0);
    const half = top + (28 - top) * t;
    return 32 + (u - 0.5) * 2 * half;
  };
  const block = (u: number, v: number, y1: number, y2: number, fill: string, out = false) => (
    <path key={`${u}${y1}`} d={`M${x(u, y1)} ${y1}L${x(v, y1)} ${y1}L${x(v, y2)} ${y2}L${x(u, y2)} ${y2}Z`} fill={out ? 'none' : fill} stroke={fill} strokeWidth={out ? 1.6 : 0} />
  );
  return (
    <>
      <path d={`M${x(0, y0)} ${y0}L${x(1, y0)} ${y0}L${x(1, 36)} 36L${x(0, 36)} 36Z`} fill={F} opacity={look === 'neon' ? 0.05 : 0.12} />
      {look === 'lanes' && [0.2, 0.4, 0.6, 0.8].map((u) => <path key={u} d={`M${x(u, y0)} ${y0}L${x(u, 36)} 36`} {...thin} />)}
      {block(0.2, 0.4, 22, 31, look === 'classic' ? VIOLET : TEAL)}
      {block(0.6, 0.8, 22, 31, look === 'classic' ? VIOLET : TEAL, look === 'neon')}
      {block(0.4, 0.6, 9, 16, look === 'classic' ? AMBER : PINK, look === 'neon')}
      <path d={`M${x(0, 34)} 34H${x(1, 34)}`} stroke={F} strokeWidth={2} />
    </>
  );
};
const neck = (x0: number, w: number) => (
  <>
    {[0, 1, 2, 3, 4, 5].map((s) => (
      <path key={s} d={`M3 ${10 + s * 4}H61`} {...thin} />
    ))}
    {[0, 1, 2, 3, 4, 5, 6, 7].map((f) => (
      <path key={`f${f}`} d={`M${3 + f * 8.3} 10V30`} {...thin} />
    ))}
    <rect x={x0} y={7} width={w} height={26} rx={3} fill={AMBER} opacity={0.22} stroke={AMBER} strokeWidth={1.6} />
  </>
);
const bars = (cols: string[]) => cols.map((c, i) => <rect key={i} x={5 + i * 14} y={6 + ((i * 7) % 13)} width={11} height={17} rx={3} fill={c} />);
const pill = (t: string, fill = TEAL) => (
  <>
    <rect x={12} y={9} width={40} height={22} rx={6} fill={fill} />
    {t && label(32, 25, t, 14, '#14122e')}
  </>
);

const PICS = {
  // what to do
  jam: (
    <>
      <path d="M10 4V36" stroke={F} strokeWidth={2} />
      {[
        [12, 6, 22, TEAL],
        [12, 17, 22, TEAL],
        [12, 28, 22, TEAL],
        [37, 11, 22, PINK],
        [37, 23, 22, PINK],
      ].map(([x, y, w, c]) => (
        <rect key={`${x}${y}`} x={x as number} y={y as number} width={w as number} height={7} rx={2.5} fill={c as string} />
      ))}
    </>
  ),
  run: contour([0, 3, 6, 10, 6, 3, 0], [0, 6]),
  tune: (
    <>
      {staff()}
      {note(14, 25)}
      {note(27, 20)}
      {note(39, 22.5)}
      {note(52, 17.5, AMBER)}
    </>
  ),
  grips: grip([null, 3, 2, 4, 3, null], 1),
  echo: (
    <>
      <path d="M6 7h22a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4H16l-6 5v-5H6a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3z" fill={VIOLET} />
      <path d="M58 16H40a4 4 0 0 0-4 4v5a4 4 0 0 0 4 4h9l6 5v-5h3a3 3 0 0 0 3-3v-7a3 3 0 0 0-3-3z" {...S} />
      {[10, 17, 24].map((x, i) => dot(x, 14, 2, '#14122e', i))}
      {[43, 49, 55].map((x, i) => dot(x, 22.5, 1.9, AMBER, `b${i}`))}
    </>
  ),
  warmup: (
    <>
      <path d="M18 30a14 14 0 0 1 28 0z" fill={AMBER} />
      <path d="M6 30H58M32 5v6M12 13l4 4M52 13l-4 4M5 24h5M54 24h5M20 36H44" {...S} />
    </>
  ),
  session: (
    <>
      <path d="M7 31C16 31 15 20 24 20S33 30 41 30 49 10 57 9" {...S} strokeDasharray="1 5" />
      {dot(7, 31, 4, TEAL)}
      {dot(24, 20, 4, TEAL)}
      {dot(41, 30, 4, F)}
      <path d="M53 34V6l8 4-8 4" fill={AMBER} stroke={AMBER} strokeWidth={2} strokeLinejoin="round" />
    </>
  ),
  scale: (
    <>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={5 + i * 8} y={30 - i * 3.8} width={6.4} height={5 + i * 3.8} rx={1.8} fill={i === 0 || i === 6 ? AMBER : F} opacity={i === 0 || i === 6 ? 1 : 0.65} />
      ))}
    </>
  ),
  sight: (
    <>
      <rect x={14} y={3} width={36} height={34} rx={3} {...S} />
      {[10, 14, 18, 26, 30].map((y) => (
        <path key={y} d={`M19 ${y}H45`} {...thin} />
      ))}
      {dot(24, 16, 2.4, AMBER)}
      {dot(32, 12, 2.4, AMBER)}
      {dot(40, 14, 2.4, AMBER)}
      {dot(27, 28, 2.4)}
      {dot(37, 30, 2.4)}
    </>
  ),
  changes: (
    <>
      <path d="M14 15a19 13 0 0 1 35-2M50 25a19 13 0 0 1-35 2" {...S} />
      <path d="M50 6v8h-8M14 34v-8h8" {...S} />
      <rect x={20} y={15} width={11} height={10} rx={2.5} fill={VIOLET} />
      <rect x={33} y={15} width={11} height={10} rx={2.5} fill={AMBER} />
    </>
  ),
  // which notes
  'm-arpeggio': beads(['1', '3', '5', '7']),
  'm-357': beads(['1', '3', '5', '7'], ['3', '5', '7']),
  'm-shell': beads(['1', '3', '7']),
  'm-triad': beads(['1', '3', '5']),
  'm-root': beads(['1', '3', '5'], ['1']),
  'm-rootFifth': beads(['1', '5']),
  'm-extended': beads(['1', '3', '5', '7', '9', '11', '13']),
  'm-scale': [0, 1, 2, 3, 4, 5, 6].map((i) => dot(6 + i * 8.7, 33 - i * 4.4, 4, [jobColor('1'), F, jobColor('3'), F, jobColor('5'), F, jobColor('7')][i], i, i % 2 ? 0.4 : 1)),
  'm-guide': beads(['1', '3', '5', '7'], ['3', '7']),
  // patterns
  'p-upDown': contour([0, 3, 6, 10, 6, 3, 0], [0, 6]),
  'p-up': contour([0, 3, 6, 10], [0]),
  'p-down': contour([10, 6, 3, 0], [0]),
  'p-guide': (
    <>
      <path d="M6 12H29M35 14H58M6 28H29M35 26H58" stroke={jobColor('3')} strokeWidth={5} strokeLinecap="round" />
    </>
  ),
  'p-alternate': contour([0, 3, 6, 10, 9, 6, 3, 0], [0, 4]),
  'p-twoOctaves': contour([0, 1.5, 3, 5, 6.5, 8, 10, 8, 6.5, 5, 3, 1.5, 0], [0, 6, 12]),
  'p-inversions': contour([0, 3, 6, 9, 2, 5, 8, 10], [0, 4]),
  'p-thirds': contour([0, 4, 2, 6, 4, 8, 6, 10], [0, 2, 4, 6]),
  'p-groups': contour([0, 2, 4, 2, 4, 6, 4, 6, 8], [0, 3, 6]),
  'p-climber': contour([0, 2, 4, 6, 4, 6, 8, 10], [0, 4]),
  'p-upScaleDown': contour([0, 3, 6, 10, 8.5, 7, 5.5, 4, 2.5, 1], [0, 1, 2, 3]),
  'p-approach': contour([1, 2, 4, 5, 7, 8, 9, 10], [1, 3, 5, 7]),
  'p-flow': <path d="M4 26C12 4 18 4 24 20S38 36 44 18 56 8 60 14" {...S} stroke={AMBER} strokeWidth={3} />,
  // chord shapes
  'g-shells': grip([null, 3, 2, 4, null, null], 1),
  'g-colours': grip([null, 3, 2, 4, 3, null], 1),
  'g-drop3': grip([8, null, 9, 9, 8, null], 0),
  'g-drop2': grip([null, null, 1, 3, 3, 3], 2),
  'g-drop2nine': grip([null, null, 5, 7, 5, 7], -1),
  // the neck
  'n-whole': neck(3, 58),
  'n-1': neck(20, 17),
  'n-2': neck(15, 29),
  'n-3': neck(9, 45),
  // piano voicings
  'v-shell': keys([0], [16, 23]),
  'v-rootless': keys([], [4, 7, 11, 14]),
  'v-lush': keys([0, 11], [16, 19, 21]),
  'v-shuffle1': (
    <>
      <g opacity={0.55}>{keys([], [4, 9, 11, 14])}</g>
      <circle cx={32} cy={20} r={12} fill="#14122e" />
      <path d="M26 16h3l6 8h3M26 24h3l2-3M33 18l2-2h3M36 13l3 3-3 3M36 21l3 3-3 3" {...S} stroke={AMBER} strokeWidth={1.8} />
    </>
  ),
  'v-shuffle2': (
    <>
      <g opacity={0.55}>{keys([0, 11], [16, 19])}</g>
      <circle cx={32} cy={20} r={12} fill="#14122e" />
      <path d="M26 16h3l6 8h3M26 24h3l2-3M33 18l2-2h3M36 13l3 3-3 3M36 21l3 3-3 3" {...S} stroke={AMBER} strokeWidth={1.8} />
    </>
  ),
  'v-shuffleAll': (
    <>
      <rect x={8} y={9} width={22} height={22} rx={5} {...S} transform="rotate(-10 19 20)" />
      <rect x={34} y={9} width={22} height={22} rx={5} {...S} stroke={AMBER} transform="rotate(8 45 20)" />
      {dot(14, 16, 2)}
      {dot(19, 20, 2)}
      {dot(24, 24, 2)}
      {dot(40, 15, 2, AMBER)}
      {dot(50, 15, 2, AMBER)}
      {dot(40, 25, 2, AMBER)}
      {dot(50, 25, 2, AMBER)}
    </>
  ),
  // where the music goes
  'l-boxes': (
    <>
      <path d="M10 4V36" stroke={F} strokeWidth={2} />
      <rect x={13} y={24} width={14} height={8} rx={2.5} fill={TEAL} />
      <rect x={28} y={15} width={14} height={8} rx={2.5} fill={AMBER} />
      <rect x={43} y={7} width={14} height={8} rx={2.5} fill={PINK} />
    </>
  ),
  'l-staff': (
    <>
      {staff()}
      <path d="M14 5V35" stroke={PINK} strokeWidth={2} />
      {note(25, 22.5)}
      {note(38, 20)}
      {note(51, 17.5)}
      <path d="M58 36H44m4-3-4 3 4 3" {...S} strokeWidth={1.4} />
    </>
  ),
  'l-sheet': (
    <>
      <rect x={10} y={2} width={44} height={36} rx={3} fill="#f5efe2" />
      {[8, 10.5, 13, 15.5, 22, 24.5, 27, 29.5].map((y) => (
        <path key={y} d={`M14 ${y}H50`} stroke="#1d1b16" strokeWidth={0.6} opacity={0.6} />
      ))}
      {[18, 26, 34, 43].map((x, i) => dot(x, 14 - i * 1.6, 1.8, '#1d1b16', x))}
      {[18, 26, 34, 43].map((x, i) => dot(x, 23 + i * 1.6, 1.8, '#1d1b16', `b${x}`))}
      <path d="M30 6V18" stroke="#e5484d" strokeWidth={1.8} />
    </>
  ),
  'l-neck': (
    <>
      <g transform="translate(3 0) scale(.52)">{grip([null, 3, 2, 4, 3, null], 1)}</g>
      <g transform="translate(29 0) scale(.52)">{grip([8, null, 9, 9, 8, null], 0)}</g>
      {[0, 1, 2, 3].map((s) => (
        <path key={s} d={`M3 ${24 + s * 4}H61`} {...thin} />
      ))}
      {[12, 26, 40, 54].map((x, i) => dot(x, 24 + ((i * 3) % 4) * 4, 2.8, [jobColor('1'), jobColor('3'), jobColor('5'), jobColor('7')][i], x))}
    </>
  ),
  'l-tab': (
    <>
      {[0, 1, 2, 3, 4, 5].map((s) => (
        <path key={s} d={`M3 ${8 + s * 5}H61`} {...thin} />
      ))}
      {label(14, 26.5, '5', 10)}
      {label(28, 21.5, '4', 10, AMBER)}
      {label(42, 21.5, '7', 10)}
      {label(55, 16.5, '5', 10, AMBER)}
    </>
  ),
  'l-highway': road(9),
  // band feels: where the hits fall in a bar
  'b-swing': bounce([0, 0.25, 0.417, 0.5, 0.75, 0.917], [0, 3]),
  'b-bossa': bounce([0, 0.1875, 0.375, 0.625, 0.8125], [0, 2], TEAL),
  'b-ballad': bounce([0, 0.5], [0], VIOLET),
  'b-shuffle': bounce([0, 0.167, 0.25, 0.417, 0.5, 0.667, 0.75, 0.917], [0, 2, 4, 6], PINK),
  'b-straight': bounce([0, 0.25, 0.5, 0.75], [0, 1, 2, 3], '#dcd9ff'),
  'j-0': beads(['1', '3', '5']),
  'j-1': beads(['1', '3', '7', '9']),
  'j-2': (
    <>
      <rect x={4} y={12} width={16} height={16} rx={4} {...S} />
      <path d="M24 20h8m-3-3 3 3-3 3" {...S} />
      <rect x={36} y={12} width={10} height={16} rx={3} fill={PINK} />
      <rect x={49} y={12} width={11} height={16} rx={3} fill={AMBER} />
    </>
  ),
  // a kit from the front: cymbals, two toms, the snare, the bass drum
  drums: (
    <>
      <path d="M10 9V37M6 38l4-5 4 5M55 7v30M51 38l4-5 4 5" {...S} strokeWidth={1.5} />
      <ellipse cx={10} cy={9} rx={9.5} ry={2.2} fill={AMBER} />
      <ellipse cx={55} cy={7} rx={8.8} ry={2.2} fill={AMBER} transform="rotate(12 55 7)" />
      <path d="M20 8.5h11v8.5c-2 2.4-9 2.4-11 0zM34 8.5h11v8.5c-2 2.4-9 2.4-11 0z" fill="#d8573f" />
      <ellipse cx={25.5} cy={8.5} rx={5.5} ry={1.9} fill="#f5efe2" stroke={F} strokeWidth={0.8} />
      <ellipse cx={39.5} cy={8.5} rx={5.5} ry={1.9} fill="#f5efe2" stroke={F} strokeWidth={0.8} />
      <circle cx={32.5} cy={27} r={11.4} fill="#d8573f" stroke={F} strokeWidth={1.4} />
      <circle cx={32.5} cy={27} r={8.4} fill="#f5efe2" />
      <circle cx={32.5} cy={27} r={2.4} fill="#d8573f" />
      <path d="M10.5 22.500h12v5.500c-2.200 1.800-9.800 1.800-12 0z" fill="#2f8f86" />
      <ellipse cx={16.500} cy={22.500} rx={6} ry={1.800} fill="#f5efe2" stroke={F} strokeWidth={0.8} />
    </>
  ),
  // an upright bass, leaning, with its bow
  bass: (
    <g transform="rotate(14 32 20)">
      <path d="M30.800 -3h2.400l.5 18h-3.400z" fill="#3a2314" stroke={F} strokeWidth={0.5} />
      <path d="M29.600 -4.500c0-2.500 4.800-2.500 4.800 0l-.8 2.500h-3.200z" fill="#b5652b" />
      <path d="M32 11.500c-4.200.6-7.500 2.400-7.900 5.700-.3 2.600 1.700 3.400 1.500 5.200-.2 1.800-4.300 3.500-4.300 8.600 0 5.500 5 8 10.700 8s10.700-2.500 10.700-8c0-5.100-4.100-6.800-4.300-8.600-.2-1.800 1.800-2.600 1.500-5.200-.4-3.300-3.700-5.100-7.900-5.700z" fill="#c9762f" stroke={F} strokeWidth={1} />
      <path d="M30.400 14h3.200l.6 11.500h-4.400z" fill="#3a2314" />
      <path d="M26.800 24.500c-1.600 1.500.9 3-.4 5M37.200 24.500c1.600 1.500-.9 3 .4 5" {...S} stroke="#3a2314" strokeWidth={1.3} />
      <path d="M28.500 29.500h7M30.500 34.500h3" stroke="#f5efe2" strokeWidth={1.6} strokeLinecap="round" />
      <path d="M32 39v3" stroke={F} strokeWidth={1.4} />
      <path d="M47 34 53 2" stroke={F} strokeWidth={1.8} strokeLinecap="round" /><path d="M49.500 33.500 55 4" stroke={AMBER} strokeWidth={1} />
    </g>
  ),
  piano: keys([], [4, 7, 12, 16]),
  // colours
  'c-chord': bars([VIOLET, TEAL, PINK, AMBER]),
  'c-all': beads(['1', '3', '5', '7', '9', '11', '13']),
  'c-r3': beads(['1', '3', '5', '7', '9', '11', '13'], ['1', '3']),
  'c-triad': beads(['1', '3', '5', '7', '9', '11', '13'], ['1', '3', '5']),
  'c-guide': beads(['1', '3', '5', '7', '9', '11', '13'], ['3', '7']),
  'c-chordtones': beads(['1', '3', '5', '7', '9', '11', '13'], ['1', '3', '5', '7']),
  'c-colours': beads(['1', '3', '5', '7', '9', '11', '13'], ['9', '11', '13']),
  'k-names': pill('F♯'),
  'k-degrees': pill('3'),
  // just you: one player, no tune to lean on
  solo: (
    <>
      <circle cx={32} cy={11} r={6.5} fill={AMBER} /><path d="M20 37c0-14 24-14 24 0z" fill={AMBER} />
    </>
  ),
  'read-light': (
    <>
      {staff(9, 5.5)}
      {note(18, 24, F, 'a')}
      <circle cx={34} cy={20} r={9} fill={AMBER} opacity={0.75} />
      {note(34, 20, F, 'b')}
      {note(50, 26, F, 'c')}
    </>
  ),
  'read-page': (
    <>
      <rect x={12} y={2} width={40} height={36} rx={3} fill="#f5efe2" stroke="#1d1b16" strokeWidth={1.4} />
      {[8, 10.5, 13, 15.5, 22, 24.5, 27, 29.5].map((y) => (
        <path key={y} d={`M16 ${y}H48`} stroke="#1d1b16" strokeWidth={0.7} opacity={0.6} />
      ))}
      {[19, 27, 35, 43].map((x, i) => dot(x, 14 - i * 1.6, 1.8, '#1d1b16', x))}
      {[19, 27, 35, 43].map((x, i) => dot(x, 23 + i * 1.6, 1.8, '#1d1b16', `b${x}`))}
    </>
  ),
  'read-line': (
    <>
      {staff()}
      {note(18, 25)}
      {note(48, 20)}
      <path d="M32 4V36" stroke={PINK} strokeWidth={3} strokeLinecap="round" />
      <path d="M36 20h5m-2.500-2.500L41 20l-2.500 2.500" {...S} strokeWidth={1.6} />
    </>
  ),
  'ir-list': (
    <>
      {[9, 20, 31].map((y) => (
        <g key={y}>
          <circle cx={13} cy={y} r={3} fill={AMBER} />
          <path d={`M22 ${y}H52`} {...S} strokeWidth={3} />
        </g>
      ))}
    </>
  ),
  'ir-share': (
    <>
      <path d="M24 15H19V36H45V15H40" {...S} strokeWidth={2.6} />
      <path d="M32 25V4M25 10.500 32 3.500 39 10.500" fill="none" stroke={AMBER} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'ir-file': (
    <>
      <path d="M20 3H37L46 12V37H20Z" {...S} strokeWidth={2.4} />
      <path d="M37 3V12H46" {...S} strokeWidth={2.4} />
      <path d="M31 30V20l8-2v10" fill="none" stroke={AMBER} strokeWidth={2.4} />
      <ellipse cx={28.5} cy={30} rx={3} ry={2.4} fill={AMBER} />
      <ellipse cx={36.5} cy={28} rx={3} ry={2.4} fill={AMBER} />
    </>
  ),
  'read-names': (
    <>
      {staff(4, 5)}
      {note(16, 19, jobColor('1'))}
      {note(48, 14, jobColor('3'))}
      {label(16, 38, 'G', 11)}
      {label(48, 38, 'B', 11)}
    </>
  ),
  'read-colour': (
    <>
      {staff()}
      {note(16, 25, jobColor('1'))}
      {note(32, 20, jobColor('3'))}
      {note(48, 15, jobColor('5'))}
    </>
  ),
  'read-plain': (
    <>
      {staff()}
      {note(16, 25)}
      {note(32, 20)}
      {note(48, 15)}
    </>
  ),
  fingering: (
    <>
      {[6, 13, 20].map((y) => dot(32, y, 2.9, F, y))}
      <path d="M25 25H39" {...S} strokeWidth={1.6} />
      {[30, 37].map((y) => (
        <circle key={y} cx={32} cy={y} r={2.5} {...S} strokeWidth={1.5} />
      ))}
    </>
  ),
  home: (
    <>
      <path d="M12 20 32 5l20 15" {...S} strokeWidth={3.2} />
      <path d="M18 18v17h28V18" {...S} strokeWidth={3.2} />
      <path d="M28 35V25h8v10" {...S} strokeWidth={2.6} />
    </>
  ),
  // how it went
  'f-rough': (
    <>
      <circle cx={32} cy={20} r={16} {...S} stroke={PINK} strokeWidth={2.6} />
      {dot(26, 16, 2.3, PINK)}
      {dot(38, 16, 2.3, PINK)}
      <path d="M24 28q4-5 8-1t8-1" {...S} stroke={PINK} strokeWidth={2.4} />
    </>
  ),
  'f-ok': (
    <>
      <circle cx={32} cy={20} r={16} {...S} stroke={AMBER} strokeWidth={2.6} />
      {dot(26, 16, 2.3, AMBER)}
      {dot(38, 16, 2.3, AMBER)}
      <path d="M25 26q7 3 14 0" {...S} stroke={AMBER} strokeWidth={2.4} />
    </>
  ),
  'f-got': (
    <>
      <circle cx={32} cy={20} r={16} {...S} stroke={TEAL} strokeWidth={2.6} />
      {dot(26, 15, 2.3, TEAL)}
      {dot(38, 15, 2.3, TEAL)}
      <path d="M23 22q9 13 18 0z" fill={TEAL} stroke={TEAL} strokeLinejoin="round" />
    </>
  ),
  // drills
  'dp-updown': contour([0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0], [0, 7, 14]),
  'dp-thirds': contour([0, 2, 1, 3, 2, 4, 3, 5], [0, 2, 4, 6]),
  'dp-groups4': contour([0, 1, 2, 3, 1, 2, 3, 4, 2, 3, 4, 5], [0, 4, 8]),
  'dp-cells1235': contour([0, 1, 2, 4, 1, 2, 3, 5], [0, 4]),
  'dp-triads': contour([0, 2, 4, 1, 3, 5, 2, 4, 6], [0, 3, 6]),
  'dp-returning': contour([0, 1, 0, 1, 2, 1, 2, 3, 2], [0, 3, 6]),
  'kp-one': (
    <>
      <circle cx={32} cy={20} r={15} {...S} opacity={0.35} />
      {dot(32, 5, 4.5, AMBER)}
    </>
  ),
  'kp-fourths': (
    <>
      <circle cx={32} cy={20} r={15} {...S} opacity={0.35} />
      {Array.from({ length: 12 }, (_, i) => dot(32 + 15 * Math.sin((i * Math.PI) / 6), 20 - 15 * Math.cos((i * Math.PI) / 6), i ? 2.6 : 4, i ? F : AMBER, i))}
      <path d="M27 20a5 5 0 1 0 5-5" {...S} />
      <path d="m30 12.5 2.5 2.5-2.5 2.5" {...S} strokeWidth={1.5} />
    </>
  ),
  'kp-halfsteps': Array.from({ length: 12 }, (_, i) => dot(6 + i * 4.7, 34 - i * 2.5, i ? 2.2 : 3.6, i ? F : AMBER, i)),
  's-1': contour([0, 2, 4, 6], [0, 3]),
  's-2': contour([0, 1.7, 3.3, 5, 6.7, 8.3, 10], [0, 3, 6]),
  's-register': (
    <>
      {[34, 20, 6].map((y) => (
        <path key={y} d={`M12 ${y}H52`} {...S} opacity={0.4} />
      ))}
      <path d="M32 31V9M27 14l5-5 5 5M27 26l5 5 5-5" {...S} stroke={AMBER} />
    </>
  ),
  's-full': (
    <>
      <path d="M32 3V37M25 10l7-7 7 7M25 30l7 7 7-7" {...S} stroke={AMBER} strokeWidth={2.6} />
      <path d="M10 3h8M46 3h8M10 37h8M46 37h8" {...S} />
    </>
  ),
  'd-12': (
    <>
      {[14, 31, 48].map((x) => (
        <ellipse key={x} cx={x} cy={31} rx={5} ry={3.9} fill={F} />
      ))}
      <path d="M18.6 30V14M35.6 30V14M52.6 30V14" {...S} />
      <path d="M17.6 15H53.6" stroke={F} strokeWidth={4} />
      {label(35.6, 9.5, '3', 10)}
    </>
  ),
  'd-16': (
    <>
      {[9, 24, 39, 54].map((x) => (
        <ellipse key={x} cx={x - 2} cy={32} rx={4.4} ry={3.4} fill={F} />
      ))}
      <path d="M11 31V8M26 31V8M41 31V8M56 31V8" {...S} />
      <path d="M10 9H57M10 15.500H57" stroke={F} strokeWidth={3.6} />
    </>
  ),
  'rp-none': [8, 20, 32, 44, 56].map((x) => dot(x, 20, 4)),
  'rp-each': [8, 32, 56].map((x) => dot(x, 20, 4)),
  'rp-end': [8, 18, 28].map((x) => dot(x, 20, 4)),
  // richer chords: more of the row swapped each step
  ...(Object.fromEntries(
    [0, 1, 2, 4, 6].map((n, l) => [
      `rh-${l}`,
      [0, 1, 2, 3, 4, 5].map((i) => <rect key={i} x={6 + (i % 3) * 18} y={5 + Math.floor(i / 3) * 16} width={16} height={14} rx={3} fill={[5, 2, 4, 0, 1, 3].indexOf(i) < n ? [AMBER, PINK, TEAL, VIOLET, AMBER, PINK][i] : F} opacity={[5, 2, 4, 0, 1, 3].indexOf(i) < n ? 1 : 0.25} />),
    ]),
  ) as unknown as Record<'rh-0' | 'rh-1' | 'rh-2' | 'rh-3' | 'rh-4', ReactNode>),
  // each time round
  'tr-same': (
    <>
      <path d="M16 13a19 12 0 0 1 33-1M48 27a19 12 0 0 1-33 1" {...S} strokeWidth={2.6} />
      <path d="M50 4v9h-9M14 36v-9h9" {...S} strokeWidth={2.6} />
    </>
  ),
  'tr-faster': (
    <>
      <path d="M10 32a22 22 0 0 1 44 0" {...S} strokeWidth={3} opacity={0.4} />
      <path d="M43 13a22 22 0 0 1 11 19" {...S} stroke={PINK} strokeWidth={3} />
      <path d="M32 32 45 18" {...S} stroke={AMBER} strokeWidth={3} />
      {dot(32, 32, 3.6)}
    </>
  ),
  'tr-key': (
    <>
      {label(12, 35, 'C', 13)}
      {label(32, 26, 'D♭', 13)}
      {label(53, 16, 'D', 13, AMBER)}
      <path d="M16 20 30 11M36 9l12-6" {...S} strokeWidth={1.6} opacity={0.5} />
    </>
  ),
  share: (
    <>
      <path d="M20 20 44 9M20 20l24 11" {...S} strokeWidth={2.6} />
      {dot(18, 20, 5.5, AMBER)}
      {dot(46, 8, 5)}
      {dot(46, 32, 5)}
    </>
  ),
  edit: <path d="M18 34l2-9L43 3l7 7-23 22zM38 8l7 7" {...S} strokeWidth={2.6} />,
  // recordings
  'h-both': (
    <>
      {[4, 10, 7, 12].map((h, i) => (
        <path key={i} d={`M${6 + i * 6} ${20 - h}V${20 + h}`} stroke={F} strokeWidth={3} strokeLinecap="round" />
      ))}
      {note(42, 26, AMBER)}
      {note(55, 21, AMBER)}
    </>
  ),
  'h-notes': (
    <>
      {note(12, 33)}
      {note(12, 26, F, 'c')}
      {note(30, 29)}
      {note(30, 21, F, 'd')}
      {note(48, 25)}
      {note(48, 17, F, 'e')}
    </>
  ),
  'l-fall': (
    <>
      <rect x={10} y={3} width={7} height={13} rx={2} fill={TEAL} />
      <rect x={27} y={9} width={7} height={13} rx={2} fill={AMBER} />
      <rect x={45} y={1} width={7} height={17} rx={2} fill={PINK} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <rect key={i} x={4 + i * 8} y={26} width={7.4} height={11} rx={1} fill="#efeaff" opacity={0.85} />
      ))}
    </>
  ),
  pack: (
    <>
      <path d="M10 12h16l5 5h23v19H10z" {...S} strokeWidth={2.6} />
      <path d="M32 22v9M27.5 26.500h9" {...S} stroke={AMBER} strokeWidth={2.6} />
    </>
  ),
  hidden: (
    <>
      <g opacity={0.35}>{staff()}{note(24, 22.5)}{note(40, 20)}</g>
      <path d="M16 36 48 4" {...S} stroke={PINK} strokeWidth={3} />
    </>
  ),
  'k-shapes': (
    <>
      <path d="M8 30 16 12l8 18z" fill={TEAL} />
      <rect x={27} y={14} width={15} height={15} rx={2} fill={AMBER} />
      {dot(53, 21.5, 8, PINK)}
    </>
  ),
  'k-none': pill(''),
  'r-lanes': road(14, 'lanes'),
  'r-neon': road(14, 'neon'),
  'r-classic': road(14, 'classic'),
  't-mid': road(6),
  't-high': road(16, 'lanes', 3),
  't-top': road(28, 'lanes', 3),
  'cn-road': (
    <>
      {label(16, 13, 'C', 12, AMBER)}
      {label(46, 13, 'F', 12, AMBER)}
      <rect x={6} y={20} width={24} height={8} rx={3} fill={TEAL} />
      <rect x={34} y={26} width={24} height={8} rx={3} fill={TEAL} />
    </>
  ),
  'cn-side': (
    <>
      {label(11, 25, 'C', 15, AMBER)}
      <rect x={24} y={11} width={34} height={8} rx={3} fill={TEAL} />
      <rect x={24} y={23} width={34} height={8} rx={3} fill={TEAL} />
    </>
  ),
  'cn-off': (
    <>
      <rect x={8} y={11} width={34} height={8} rx={3} fill={TEAL} />
      <rect x={22} y={23} width={34} height={8} rx={3} fill={TEAL} />
    </>
  ),
  // how hard: a line of music getting busier
  'lv-1': <>{staff()}{note(20, 25)}{note(44, 25)}</>,
  'lv-2': <>{staff()}{note(14, 25)}{note(29, 22.5)}{note(44, 20)}</>,
  'lv-3': <>{staff()}{note(10, 25)}{note(22, 20)}{note(34, 22.5)}{note(46, 17.5)}</>,
  'lv-4': <>{staff()}{[10, 19, 28, 37, 46, 54].map((x, i) => note(x, [25, 22.5, 20, 22.5, 17.5, 20][i]))}<path d="M13 12H31M40 7H57" stroke={F} strokeWidth={2.4} /></>,
  'lv-5': <>{staff()}{[8, 15, 22, 29, 36, 43, 50, 56].map((x, i) => note(x, [27, 24, 20, 17.5, 22, 18, 25, 15][i], i % 3 === 2 ? AMBER : F))}<path d="M11 13H32M39 9H59M11 16H32" stroke={F} strokeWidth={2} /></>,
  // note lengths and how far
  'd-1': <ellipse cx={32} cy={22} rx={9} ry={6.4} {...S} strokeWidth={3.2} />,
  'd-2': <><ellipse cx={29} cy={29} rx={6.5} ry={4.8} {...S} strokeWidth={2.8} /><path d="M35.6 28V5" {...S} strokeWidth={2.4} /></>,
  'd-4': <><ellipse cx={29} cy={29} rx={7} ry={5.3} fill={F} /><path d="M35.6 28V5" {...S} strokeWidth={2.4} /></>,
  'd-8': <><ellipse cx={20} cy={30} rx={6} ry={4.6} fill={F} /><ellipse cx={40} cy={27} rx={6} ry={4.6} fill={F} /><path d="M25.5 29V9L45.5 6V26" {...S} strokeWidth={2.4} /><path d="M25.5 11 45.5 8" stroke={F} strokeWidth={5} /></>,
  'o-1': contour([0, 2, 4, 6, 4, 2, 0, 0, 0, 10].slice(0, 7), [0, 3]),
  'o-2': contour([0, 1.7, 3.3, 5, 6.7, 8.3, 10, 8.3, 6.7, 5, 3.3, 1.7, 0], [0, 6]),
  'o-register': (
    <>
      <path d="M32 4v32M25 11l7-7 7 7M25 29l7 7 7-7" {...S} stroke={AMBER} strokeWidth={2.6} />
      <path d="M8 6h10M46 6h10M8 34h10M46 34h10" {...S} />
    </>
  ),
  // the main screen
  songs: (
    <>
      {[9, 19, 29].map((y, i) => (
        <path key={y} d={`M8 ${y}H${i === 2 ? 26 : 32}`} {...S} strokeWidth={3} />
      ))}
      <path d="M43 30V8l13-3v20" {...S} strokeWidth={3} />
      <ellipse cx={38.5} cy={30} rx={5} ry={4} fill={F} />
      <ellipse cx={51.5} cy={25} rx={5} ry={4} fill={F} />
    </>
  ),
  practice: (
    <>
      <path d="M24 5h16l8 31H16z" {...S} strokeWidth={3} />
      <path d="M20 27H44M32 27 47 7" {...S} strokeWidth={3} />
      {dot(42, 14, 3.4)}
    </>
  ),
  jamtab: (
    <>
      {dot(18, 11, 5.5)}
      {dot(46, 11, 5.5)}
      <path d="M7 35v-6a8 8 0 0 1 8-8h6a8 8 0 0 1 8 8v6M35 35v-6a8 8 0 0 1 8-8h6a8 8 0 0 1 8 8v6" {...S} strokeWidth={3} />
    </>
  ),
  tuneup: (
    <>
      <path d="M24 5v13a8 8 0 0 0 16 0V5M32 26v10" {...S} strokeWidth={4} />
      <path d="M16 8c-3 4-3 9 0 13M48 8c3 4 3 9 0 13M10 5c-5 6-5 13 0 19M54 5c5 6 5 13 0 19" {...S} stroke={AMBER} />
    </>
  ),
  recordings: [5, 13, 9, 17, 12, 6, 14, 8, 4].map((h, i) => <path key={i} d={`M${8 + i * 6} ${20 - h}V${20 + h}`} stroke={F} strokeWidth={3} strokeLinecap="round" />),
  tell: (
    <>
      <path d="M12 7h40a4 4 0 0 1 4 4v15a4 4 0 0 1-4 4H30l-9 7v-7h-9a4 4 0 0 1-4-4V11a4 4 0 0 1 4-4z" {...S} />
      {[22, 32, 42].map((x) => dot(x, 18.5, 2.6))}
    </>
  ),
  // the melody dial: the notes the tune leans on stay, the ones between go
  'e-0': (
    <>
      {staff(8, 5)}
      {note(8, 28)}
      {note(15, 25.5)}
      {note(22, 23)}
      {note(29, 20.5)}
      {note(36, 18)}
      {note(43, 20.5)}
      {note(50, 23)}
      {note(57, 25.5)}
    </>
  ),
  'e-1': (
    <>
      {staff(8, 5)}
      {note(8, 28)}
      {note(22, 23)}
      {note(29, 20.5)}
      {note(36, 18)}
      {note(50, 23)}
      {note(57, 25.5)}
    </>
  ),
  'e-2': (
    <>
      {staff(8, 5)}
      {note(8, 28)}
      {note(22, 23)}
      {note(36, 18)}
      {note(50, 23)}
    </>
  ),
  'e-3': (
    <>
      {staff(8, 5)}
      {note(8, 28)}
      {note(36, 18)}
    </>
  ),
  // the count of a recording: beats as dots, the one in gold
  'ct-later': (
    <>
      {[10, 24, 38, 52].map((x, i) => dot(x, 26, i === 1 ? 5 : 3.2, i === 1 ? AMBER : F, i, i === 1 ? 1 : 0.6))}
      <path d="M10 14h12M18 10l4 4-4 4" {...S} />
    </>
  ),
  'ct-sooner': (
    <>
      {[10, 24, 38, 52].map((x, i) => dot(x, 26, i === 1 ? 5 : 3.2, i === 1 ? AMBER : F, i, i === 1 ? 1 : 0.6))}
      <path d="M38 14H26M30 10l-4 4 4 4" {...S} />
    </>
  ),
  'ct-three': [16, 32, 48].map((x, i) => dot(x, 20, i ? 4 : 6, i ? F : AMBER, i, i ? 0.6 : 1)),
  'ct-four': [10, 25, 40, 55].map((x, i) => dot(x, 20, i ? 4 : 6, i ? F : AMBER, i, i ? 0.6 : 1)),
  'ct-twice': (
    <>
      {[14, 32, 50].map((x) => dot(x, 11, 3.6))}
      {[14, 23, 32, 41, 50].map((x, i) => dot(x, 29, 3.6, i % 2 ? AMBER : F, `b${i}`))}
    </>
  ),
  'ct-half': (
    <>
      {[14, 23, 32, 41, 50].map((x) => dot(x, 11, 3.6))}
      {[14, 32, 50].map((x) => dot(x, 29, 3.6, AMBER, `b${x}`))}
    </>
  ),
  'ct-and': (
    <>
      {[10, 28, 46].map((x) => dot(x, 13, 3.6, F, x, 0.5))}
      {[19, 37, 55].map((x) => dot(x, 28, 3.8, AMBER, x))}
    </>
  ),
  chords: (
    <>
      <rect x={10} y={5} width={44} height={30} rx={3} {...S} strokeWidth={3} />
      <path d="M21 20V35M32 20V35M43 20V35" {...S} strokeWidth={2.4} />
      {[18, 29, 40].map((x) => (
        <rect key={x} x={x} y={5} width={6} height={16} fill={F} />
      ))}
    </>
  ),
  play: <path d="M22 6 48 20 22 34z" fill={F} stroke={F} strokeWidth={3} strokeLinejoin="round" />,
  song: (
    <>
      <path d="M25 31V9l22-4v21" {...S} strokeWidth={3.4} />
      <ellipse cx={19.5} cy={31} rx={6} ry={4.8} fill={F} />
      <ellipse cx={41.5} cy={26} rx={6} ry={4.8} fill={F} />
    </>
  ),
  band: (
    <>
      <ellipse cx={32} cy={15} rx={17} ry={6} {...S} strokeWidth={3} />
      <path d="M15 15v13c0 3.3 7.6 6 17 6s17-2.7 17-6V15M12 3l14 10M52 3 38 13" {...S} strokeWidth={3} />
    </>
  ),
  look: (
    <>
      <path d="M8 20c6-10 14-14 24-14s18 4 24 14c-6 10-14 14-24 14S14 30 8 20z" {...S} strokeWidth={3} />
      {dot(32, 20, 6)}
    </>
  ),
  keyloop: (
    <>
      <path d="M16 13a19 12 0 0 1 33-1M48 27a19 12 0 0 1-33 1" {...S} strokeWidth={2.6} />
      <path d="M50 4v9h-9M14 36v-9h9" {...S} strokeWidth={2.6} />
      {label(32, 25.5, 'C', 14, AMBER)}
    </>
  ),
  chart: (
    <>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={6 + (i % 3) * 18} y={5 + Math.floor(i / 3) * 16} width={16} height={14} rx={3} fill={[VIOLET, VIOLET, PINK, PINK, AMBER, VIOLET][i]} opacity={0.9} />
      ))}
    </>
  ),
  tv: (
    <>
      <rect x={7} y={3} width={50} height={29} rx={3.5} {...S} />
      <path d="M32 3V32M7 17.500H57M24 37H40" {...S} strokeWidth={1.6} />
      <rect x={11} y={8} width={12} height={4} rx={2} fill={TEAL} />
      <rect x={36} y={8} width={15} height={4} rx={2} fill={PINK} />
      <rect x={14} y={22} width={14} height={4} rx={2} fill={AMBER} />
      <rect x={36} y={23} width={10} height={4} rx={2} fill={VIOLET} />
    </>
  ),
  // instruments
  sax: (
    <>
      <path d="M20 4c6 0 8 3 8 8v14c0 6 8 6 9 0l3-10 8 2-4 12c-3 10-22 11-22-3V12c0-3-1-4-4-4z" fill={AMBER} />
      {[14, 19, 24].map((y) => dot(25, y, 1.5, '#7a4b06', y))}
    </>
  ),
  flute: (
    <g transform="rotate(-14 32 20)">
      <rect x={4} y={17} width={56} height={6} rx={3} fill={F} />
      {dot(13, 20, 2.2, '#14122e')}
      {[28, 34, 40, 47, 53].map((x) => dot(x, 20, 1.7, '#14122e'))}
    </g>
  ),
  violin: (
    <g transform="rotate(38 32 20)">
      <path d="M32 13c-6 0-7 4-5 8-4 1-4 4-1 5-4 5-3 13 6 13s10-8 6-13c3-1 3-4-1-5 2-4 1-8-5-8z" fill={AMBER} />
      <path d="M32 -6V30" stroke={F} strokeWidth={2.4} />
      <path d="M44 -4V38" stroke={F} strokeWidth={1.4} />
    </g>
  ),
  trumpet: (
    <>
      <path d="M4 17h36c6 0 8-5 16-9v24c-8-4-10-9-16-9H4z" fill={AMBER} />
      <path d="M20 8v20M27 8v20M34 8v20" {...S} strokeWidth={2.6} />
    </>
  ),
  clarinet: (
    <g transform="rotate(38 32 20)">
      <path d="M30 -5h4l1 8h-6z" fill={AMBER} />
      <path d="M29 3h6v30l4 9H25l4-9z" fill={F} />
      {[8, 14, 20, 26].map((y) => dot(32, y, 1.7, '#3b1d80', y))}
      <path d="M36.5 12v5M36.5 22v6" stroke={AMBER} strokeWidth={1.8} strokeLinecap="round" />
    </g>
  ),
  guitar: (
    <g transform="rotate(38 32 20)">
      <path d="M32 14c-6 0-8 3-6.5 7.5-5.5 2-6.5 17 6.5 17s12-15 6.5-17C40 17 38 14 32 14z" fill={F} />
      {dot(32, 23, 3.4, '#7a3f06')}
      <path d="M32 -6V30" stroke={AMBER} strokeWidth={3} />
      <path d="M28.5 -8h7v6h-7z" fill={F} />
      <path d="M28 32h8" stroke="#7a3f06" strokeWidth={2} />
    </g>
  ),
  ukulele: (
    <g transform="rotate(38 32 20)">
      <path d="M32 17c-5 0-7 3-5.5 6.5-4.5 2-5 13 5.5 13s10-11 5.5-13C39 20 37 17 32 17z" fill={AMBER} />
      {dot(32, 25, 2.8, '#7a3f06')}
      <path d="M32 0V30" stroke={F} strokeWidth={3} />
      <path d="M28.5 -3h7v6h-7z" fill={F} />
      <path d="M28.5 32h7" stroke="#7a3f06" strokeWidth={2} />
    </g>
  ),
  bassguitar: (
    <g transform="rotate(38 32 20)">
      <path d="M26 18c-4-1-5 3-3 6-3 3-3 14 9 14s11-10 8-14c2-4 1-9-3-8-1 3-3 4-5 4s-4-1-6-2z" fill={F} />
      <path d="M32 -10V32" stroke={AMBER} strokeWidth={3.2} />
      <path d="M29 -12h6v6h-6z" fill={F} />
      <path d="M28 27h8M28 33h8" stroke="#14532d" strokeWidth={2} />
    </g>
  ),
  keysinst: keys([0], [4, 7, 11, 16]),
};
export type PicName = keyof typeof PICS;
export const hasPic = (n: string): n is PicName => n in PICS;

export function Pic({ name, className = '', title }: { name: PicName; className?: string; title?: string }) {
  return (
    <svg className={`pic ${className}`} viewBox="0 0 64 40" {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}>
      {title && <title>{title}</title>}
      {PICS[name]}
    </svg>
  );
}

export interface Tile {
  id: string;
  label: string;
  pic: PicName;
  on?: boolean;
  onClick: () => void;
  title?: string;
  /** 1–5: how hard, shown as dots. */
  level?: number;
  disabled?: boolean;
  /** On/off by itself (shows a tick), rather than one of a set. */
  toggle?: boolean;
}

/** A voicing's own notes (midi) on just enough keyboard to hold them. */
export function KeysPic({ left, right }: { left: number[]; right: number[] }) {
  const all = [...left, ...right];
  const base = Math.floor(Math.min(...all) / 12) * 12;
  const octaves = Math.max(2, Math.floor((Math.max(...all) - base) / 12) + 1);
  return (
    <svg className="pic" viewBox="0 0 64 40" aria-hidden="true">
      {keys(left.map((m) => m - base), right.map((m) => m - base), octaves)}
    </svg>
  );
}
/** A guitar shape as a chord box, low string first. */
export function GripPic({ frets, root }: { frets: (number | null)[]; root: number }) {
  return (
    <svg className="pic" viewBox="0 0 64 40" aria-hidden="true">
      {grip(frets, root)}
    </svg>
  );
}

/** Choices as pictures with a short name under each. */
export function Tiles({ items, label, cols = 3 }: { items: Tile[]; label: string; cols?: number }) {
  return (
    <div className="tiles" role="group" aria-label={label} style={{ ['--cols' as string]: cols }}>
      {items.map((t) => (
        <button key={t.id} className={`tile${t.on ? ' on' : ''}${t.toggle ? ' tick' : ''}`} aria-pressed={!!t.on} onClick={t.onClick} title={t.title} disabled={t.disabled}>
          <Pic name={t.pic} />
          <span>{t.label}</span>
          {t.level && (
            <i className="tile-level" aria-label={`Level ${t.level} of 5`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <b key={n} className={n <= t.level! ? 'f' : ''} />
              ))}
            </i>
          )}
        </button>
      ))}
    </div>
  );
}

/** The settings most people never touch, one tap away. */
export function More({ label = 'More', children }: { label?: string; children: ReactNode }) {
  return (
    <details className="nm-more">
      <summary>{label}</summary>
      <div className="nm-more-body">{children}</div>
    </details>
  );
}
