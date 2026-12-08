import { pretty } from '../theory/keys';
import { ToneInfo } from '../theory/layers';

export type LabelMode = 'names' | 'degrees';

/** What to print on a dot/key: the note name, or its degree in the chord (or key). */
export function toneLabel(tone: ToneInfo, mode: LabelMode): string {
  if (mode === 'names') return pretty(tone.name);
  return (tone.chordDegree ?? tone.keyDegree).replace(/b/g, '♭').replace(/#/g, '♯');
}

export function degreeLabel(tone: ToneInfo): string {
  return (tone.chordDegree ?? tone.keyDegree).replace(/b/g, '♭').replace(/#/g, '♯');
}
