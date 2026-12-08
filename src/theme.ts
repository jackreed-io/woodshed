import { Role } from './theory/layers';

/** One colour per musical function, used identically in every view. */
export const ROLE_COLORS: Record<Role, string> = {
  root: '#e5484d',
  third: '#d97706',
  fifth: '#16a34a',
  seventh: '#7c3aed',
  extension: '#0891b2',
  blue: '#2563eb',
  tonic: '#b3262c',
  scale: '#6b7280',
};

export const INK = '#1d1b16';
export const PAPER = '#f5efe2';

/**
 * Scale tones that aren't chord tones used to be grey. They now carry a softer
 * version of their degree's hue (2nds/9ths teal, 4ths pink, 6ths sky …), so
 * solid = chord tone, soft = passing/scale tone, and nothing is anonymous.
 */
const SOFT_BY_DEGREE: Record<number, string> = {
  1: '#e98c8f',
  2: '#4db6c2',
  3: '#e0a352',
  4: '#d977a6',
  5: '#63bf8a',
  6: '#5aa7da',
  7: '#a78be8',
};

export function toneColor(tone: { role: Role; chordDegree?: string; keyDegree: string }): string {
  if (tone.role !== 'scale') return ROLE_COLORS[tone.role];
  const n = parseInt((tone.chordDegree ?? tone.keyDegree).replace(/[^0-9]/g, ''), 10);
  return SOFT_BY_DEGREE[((n - 1) % 7) + 1] ?? ROLE_COLORS.scale;
}
