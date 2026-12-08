import { describe, expect, it } from 'vitest';
import { ClarinetKey, clarinetFingerings } from '../src/instruments/clarinetFingerings';

/**
 * Independent cross-check of the fingering table. These strings are the
 * first-listed ("basic") fingerings from the Woodwind Fingering Guide's Boehm
 * clarinet charts, in that site's own notation:
 *   [R][T] <throat keys><left holes><left keys>|<right side keys><right holes><right sliver> <right pinky keys>
 * https://www.wfg.woodwind.org/clarinet/cl_bas_1.html (…_2, …_3)
 */
const WFG: Record<number, string> = {
  52: 'T 123E|123', 53: 'T 123|123F', 54: 'T 123F#|123', 55: 'T 123|123', 56: 'T 123|123G#',
  57: 'T 123|12-', 58: 'T 123|1--', 59: 'T 123|-2-', 60: 'T 123|---', 61: 'T 123C#|---',
  62: 'T 12-|---', 63: 'T 12-|4---', 64: 'T 1--|---', 65: 'T ---|---', 66: '1--|---',
  67: '---|---', 68: 'G#---|---', 69: 'A---|---', 70: 'R A---|---',
  71: 'RT 123E|123', 72: 'RT 123|123F', 73: 'RT 123F#|123', 74: 'RT 123|123', 75: 'RT 123|123G#',
  76: 'RT 123|12-', 77: 'RT 123|1--', 78: 'RT 123|-2-', 79: 'RT 123|---', 80: 'RT 123C#|---',
  81: 'RT 12-|---', 82: 'RT 12-|4---', 83: 'RT 1--|---', 84: 'RT ---|---',
  85: 'RT -23|12-', 86: 'RT -23|1--G#', 87: 'RT -23|1-B-G#', 88: 'RT -23|---G#',
  89: 'RT -23C#|---G#', 90: 'RT -2-|---G#', 91: 'RT -2-|12-G#',
};

function parseWfg(code: string): ClarinetKey[] {
  const keys: ClarinetKey[] = [];
  let body = code;
  const sp = code.indexOf(' ');
  if (sp > 0 && /^[RT]+$/.test(code.slice(0, sp))) {
    const thumbs = code.slice(0, sp);
    if (thumbs.includes('R')) keys.push('reg');
    if (thumbs.includes('T')) keys.push('thumb');
    body = code.slice(sp + 1);
  }
  const [left, right] = body.split('|');

  // Left: optional throat key (A or G#), three hole characters, optional little-finger key.
  const l = left.match(/^(A|G#)?([1-][2-][3-])(E|F#|F|C#)?$/);
  if (!l) throw new Error(`left: ${left}`);
  if (l[1] === 'A') keys.push('A');
  if (l[1] === 'G#') keys.push('Gs');
  (['L1', 'L2', 'L3'] as const).forEach((k, i) => l[2][i] !== '-' && keys.push(k));
  const leftKeys: Record<string, ClarinetKey> = { E: 'LE', 'F#': 'LFs', F: 'LF', 'C#': 'LCs' };
  if (l[3]) keys.push(leftKeys[l[3]]);

  // Right: optional side key 4, three holes (with an optional B sliver after hole 2), optional little-finger key.
  const r = right.match(/^(4)?([1-])([2-])(B)?([3-])(G#|F#|F|E)?$/);
  if (!r) throw new Error(`right: ${right}`);
  if (r[1]) keys.push('S4');
  if (r[2] !== '-') keys.push('R1');
  if (r[3] !== '-') keys.push('R2');
  if (r[4]) keys.push('RB');
  if (r[5] !== '-') keys.push('R3');
  const rightKeys: Record<string, ClarinetKey> = { 'G#': 'REb', 'F#': 'RFs', F: 'RF', E: 'RE' };
  if (r[6]) keys.push(rightKeys[r[6]]);
  return keys;
}

describe('clarinet fingerings vs the Woodwind Fingering Guide', () => {
  it('the primary fingering of every note matches the reference chart', () => {
    for (const [midi, code] of Object.entries(WFG)) {
      const ours = [...clarinetFingerings(Number(midi))[0].keys].sort();
      const reference = parseWfg(code).sort();
      expect(ours, `written MIDI ${midi} (${code})`).toEqual(reference);
    }
    expect(Object.keys(WFG)).toHaveLength(40);
  });
});
