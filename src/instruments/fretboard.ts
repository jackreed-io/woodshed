import { mod12 } from '../theory/keys';
import { ToneInfo } from '../theory/layers';

export interface FretDot {
  /** 0 = lowest string. */
  string: number;
  fret: number;
  /** Sounding MIDI number. */
  midi: number;
  tone: ToneInfo;
}

/** Every place on the neck where a tone of the set can be played. */
export function fretDots(strings: number[], frets: number, tones: ToneInfo[]): FretDot[] {
  const byPc = new Map(tones.map((t) => [t.pc, t]));
  const dots: FretDot[] = [];
  strings.forEach((open, s) => {
    for (let fret = 0; fret <= frets; fret++) {
      const tone = byPc.get(mod12(open + fret));
      if (tone) dots.push({ string: s, fret, midi: open + fret, tone });
    }
  });
  return dots;
}
