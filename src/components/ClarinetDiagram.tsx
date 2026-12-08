import { ClarinetKey, Fingering } from '../instruments/clarinetFingerings';
import { INK } from '../theme';

interface Props {
  fingering: Fingering;
  width?: number;
  /** Position, when nested inside another SVG. */
  x?: number;
  y?: number;
}

const HOLES: { key: ClarinetKey; y: number }[] = [
  { key: 'L1', y: 30 },
  { key: 'L2', y: 46 },
  { key: 'L3', y: 62 },
  { key: 'R1', y: 98 },
  { key: 'R2', y: 114 },
  { key: 'R3', y: 130 },
];

/**
 * Short words for the keys that aren't plain finger holes. Most clarinet keys
 * have two names — one for the low register and one a 12th higher — so each
 * entry is [name in the low register, name with the register key].
 */
const KEY_WORDS: Partial<Record<ClarinetKey, [string, string]>> = {
  reg: ['register key', 'register key'],
  A: ['A key', 'A key'],
  Gs: ['G♯ key', 'G♯ key'],
  LEb: ['L sliver (E♭)', 'L sliver (B♭)'],
  LCs: ['L pinky C♯', 'L pinky G♯'],
  LE: ['L pinky E', 'L pinky B'],
  LF: ['L pinky F', 'L pinky C'],
  LFs: ['L pinky F♯', 'L pinky C♯'],
  S1: ['side key 1', 'side key 1'],
  S2: ['side key 2', 'side key 2'],
  S3: ['side key 3', 'side key 3'],
  S4: ['side E♭ key', 'side B♭ key'],
  RB: ['R sliver (B)', 'R sliver (F♯)'],
  REb: ['R pinky A♭', 'R pinky E♭'],
  RF: ['R pinky F', 'R pinky C'],
  RFs: ['R pinky F♯', 'R pinky C♯'],
  RE: ['R pinky E', 'R pinky B'],
};

/**
 * Schematic Boehm clarinet seen from the front: left hand on top, right hand
 * below. Filled = pressed/covered. The thumb hole and register key (on the back
 * of the instrument) are drawn to the left.
 */
export function ClarinetDiagram({ fingering, width = 54, x, y }: Props) {
  const on = new Set(fingering.keys);
  const fill = (k: ClarinetKey) => (on.has(k) ? INK : 'none');
  const key = (k: ClarinetKey, x: number, y: number, w: number, h: number, r = 2.5) => (
    <rect x={x} y={y} width={w} height={h} rx={r} fill={fill(k)} stroke={INK} strokeWidth={on.has(k) ? 1 : 0.8} opacity={on.has(k) ? 1 : 0.45} />
  );

  return (
    <svg viewBox="0 0 58 162" width={width} height={(width * 162) / 58} x={x} y={y} role="img" aria-label="clarinet fingering">
      {/* body */}
      <rect x="20" y="14" width="20" height="130" rx="9" fill="rgba(29,27,22,0.06)" />
      <line x1="20" y1="80" x2="40" y2="80" stroke={INK} strokeWidth="0.6" opacity="0.35" />

      {/* back of the instrument: register key + thumb hole */}
      {key('reg', 5, 8, 8, 14, 3.5)}
      <circle cx="9" cy="33" r="6" fill={fill('thumb')} stroke={INK} strokeWidth="1.1" />
      <path d="M15.5 33 H19.5" stroke={INK} strokeWidth="0.6" opacity="0.35" />

      {/* throat keys */}
      {key('A', 26, 3, 8, 10)}
      {key('Gs', 37, 9, 6, 10)}

      {/* six main holes */}
      {HOLES.map((h) => (
        <circle key={h.key} cx="30" cy={h.y} r="6.3" fill={fill(h.key)} stroke={INK} strokeWidth="1.1" />
      ))}

      {/* left-hand sliver + C#/G# */}
      <ellipse cx="41.5" cy="54" rx="2.6" ry="5.2" fill={fill('LEb')} stroke={INK} strokeWidth="0.8" opacity={on.has('LEb') ? 1 : 0.45} />
      {key('LCs', 39, 66, 11, 6.5)}

      {/* left little-finger levers: E, F#, F */}
      {key('LE', 2, 62, 6, 13)}
      {key('LFs', 9, 66, 6, 13)}
      {key('LF', 16, 70, 5, 11)}

      {/* right-hand side keys (played by the side of the right index finger) */}
      {key('S1', 47, 18, 7, 7)}
      {key('S2', 47, 27, 7, 7)}
      {key('S3', 47, 36, 7, 7)}
      {key('S4', 47, 45, 7, 7)}

      {/* right-hand sliver */}
      <ellipse cx="41.5" cy="122" rx="2.6" ry="5.2" fill={fill('RB')} stroke={INK} strokeWidth="0.8" opacity={on.has('RB') ? 1 : 0.45} />

      {/* right little-finger keys: E♭ F / F♯ E */}
      {key('REb', 36, 139, 9, 8)}
      {key('RF', 46, 139, 9, 8)}
      {key('RFs', 36, 149, 9, 8)}
      {key('RE', 46, 149, 9, 8)}
    </svg>
  );
}

/** Words for the non-hole keys in a fingering, e.g. ["register key", "L pinky B"]. */
export function extraKeyWords(fingering: Fingering): string[] {
  const upper = fingering.keys.includes('reg') ? 1 : 0;
  return fingering.keys
    .filter((k) => k !== 'reg')
    .map((k) => KEY_WORDS[k]?.[upper])
    .filter((w): w is string => !!w);
}
