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
  { key: 'L1', y: 36 },
  { key: 'L2', y: 52 },
  { key: 'L3', y: 68 },
  { key: 'R1', y: 92 },
  { key: 'R2', y: 108 },
  { key: 'R3', y: 124 },
];
const CX = 29.5; // the column of holes
const R = 6.6;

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
 * A clarinet fingering drawn the way band method books print it: the register
 * key (a teardrop) and thumb hole boxed on the left, the six finger holes in a
 * column with a line between the two hands, and the extra keys as small shapes
 * beside the column. Filled = pressed. A cluster of extra keys (the three left
 * little-finger levers, the four side keys, the four right little-finger keys)
 * is only drawn when one of its keys is pressed, so most notes are just the
 * thumb box and six circles.
 */
export function ClarinetDiagram({ fingering, width = 54, x, y }: Props) {
  const on = new Set(fingering.keys);
  const fill = (k: ClarinetKey) => (on.has(k) ? INK : 'none');
  const any = (...ks: ClarinetKey[]) => ks.some((k) => on.has(k));
  const sw = 1.5;
  const oval = (k: ClarinetKey, cx: number, cy: number, rx: number, ry: number, turn = 0) => <ellipse cx={cx} cy={cy} rx={rx} ry={ry} transform={turn ? `rotate(${turn} ${cx} ${cy})` : undefined} fill={fill(k)} stroke={INK} strokeWidth={1.2} />;
  // one leaf of the left little-finger cluster: a petal growing up from the stalk at (px, py)
  const petal = (k: ClarinetKey, px: number, py: number, turn: number) => (
    <path d={`M ${px} ${py} C ${px - 5.6} ${py - 5.5}, ${px - 5} ${py - 16}, ${px} ${py - 16} C ${px + 5} ${py - 16}, ${px + 5.6} ${py - 5.5}, ${px} ${py} Z`} transform={`rotate(${turn} ${px} ${py})`} fill={fill(k)} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
  );

  return (
    <svg viewBox="0 0 58 162" width={width} height={(width * 162) / 58} x={x} y={y} role="img" aria-label="clarinet fingering">
      {/* back of the instrument: register key over the thumb hole, between two lines */}
      <line x1="2.5" y1="14" x2="2.5" y2="46" stroke={INK} strokeWidth={1.1} />
      <line x1="16.5" y1="14" x2="16.5" y2="46" stroke={INK} strokeWidth={1.1} />
      <path d="M 9.5 15 C 8.4 20, 5.6 23.2, 5.6 27.2 C 5.6 29.6, 7.4 31.2, 9.5 31.2 C 11.6 31.2, 13.4 29.6, 13.4 27.2 C 13.4 23.2, 10.6 20, 9.5 15 Z" fill={fill('reg')} stroke={INK} strokeWidth={1.2} strokeLinejoin="round" />
      <circle cx="9.5" cy="38.5" r="4.9" fill={fill('thumb')} stroke={INK} strokeWidth={sw} />

      {/* throat keys, stacked above the first hole (A key on top, G♯ key under it): only when one is played */}
      {any('A', 'Gs') && (
        <g>
          {oval('A', CX - 0.5, 9.5, 2.5, 4.4, 8)}
          {oval('Gs', CX + 2.2, 20.6, 2.4, 4.4, 8)}
        </g>
      )}

      {/* six finger holes, with a line between the hands */}
      {HOLES.map((h) => (
        <circle key={h.key} cx={CX} cy={h.y} r={R} fill={fill(h.key)} stroke={INK} strokeWidth={sw} />
      ))}
      <line x1={CX - 9.5} y1="80" x2={CX + 9.5} y2="80" stroke={INK} strokeWidth={1.3} />

      {/* sliver keys and the C♯/G♯ key sit against the holes they belong to */}
      {on.has('LEb') && oval('LEb', CX + 10.5, 60, 5, 2.3, -24)}
      {on.has('LCs') && oval('LCs', CX + 10, 74.5, 5.2, 2.4, 18)}
      {on.has('RB') && oval('RB', CX + 10.5, 116, 5, 2.3, -24)}

      {/* left little finger: three leaves, right of the join (E/B, F♯/C♯, F/C) */}
      {any('LE', 'LFs', 'LF') && (
        <g>
          {petal('LE', CX + 17.5, 97, -36)}
          {petal('LF', CX + 17.5, 97, 36)}
          {petal('LFs', CX + 17.5, 97, 0)}
        </g>
      )}

      {/* four side keys, left of the join, worked by the right first finger */}
      {any('S1', 'S2', 'S3', 'S4') && (
        <g>
          {(['S1', 'S2', 'S3', 'S4'] as const).map((k, i) => (
            <circle key={k} cx={CX - 14.5} cy={64 + i * 5.6} r="2.5" fill={fill(k)} stroke={INK} strokeWidth={1.1} />
          ))}
        </g>
      )}

      {/* right little finger: four keys, two by two, under the column */}
      {any('REb', 'RF', 'RFs', 'RE') && (
        <g>
          {oval('REb', CX - 9.5, 138, 5.4, 3.5)}
          {oval('RF', CX + 2.5, 138, 5.4, 3.5)}
          {oval('RFs', CX - 9.5, 146.5, 5.4, 3.5)}
          {oval('RE', CX + 2.5, 146.5, 5.4, 3.5)}
        </g>
      )}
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
