import { InstrumentDef, InstrumentId, INSTRUMENTS } from './defs';

/**
 * Where each instrument really plays, as it reads its own part (written MIDI).
 * Everything that puts notes in front of a player goes through here, so nobody
 * is shown a note their instrument hasn't got.
 */
export interface Reach {
  /** Where "do" sits for a beginner: the lowest of the first five notes. Sax, flute and guitar start on G (B, A, G), the others on C. */
  home: number;
  /** Where tunes sit well. */
  comfort: [number, number];
}
export const REACH: Record<InstrumentId, Reach> = {
  clarinet: { home: 60, comfort: [52, 79] },
  flute: { home: 67, comfort: [67, 86] },
  'alto-sax': { home: 67, comfort: [62, 82] },
  'tenor-sax': { home: 67, comfort: [62, 82] },
  trumpet: { home: 60, comfort: [59, 79] },
  fiddle: { home: 62, comfort: [57, 83] },
  guitar: { home: 67, comfort: [55, 79] },
  bass: { home: 43, comfort: [40, 60] },
  piano: { home: 60, comfort: [60, 84] },
};

/** The lowest and highest notes the instrument has at all, as this player reads them. */
export function playable(def: InstrumentDef): [number, number] {
  if (def.strings) return [def.strings[0] + def.transpose, def.strings[def.strings.length - 1] + (def.frets ?? 12) + def.transpose];
  if (def.view === 'keyboard') return [21, 108];
  return [Math.min(...def.registers.map((r) => r.low)), Math.max(...def.registers.map((r) => r.high))];
}

/** The same two ranges as sounding notes, which is how tunes are kept. */
export function soundingReach(def: InstrumentDef): { hard: [number, number]; comfort: [number, number] } {
  const [lo, hi] = playable(def);
  const own = INSTRUMENTS[def.id].transpose;
  const [a, b] = REACH[def.id].comfort;
  return { hard: [lo - def.transpose, hi - def.transpose], comfort: [a - own, b - own] };
}

/** Half steps from the clarinet's version of a lesson piece (do = concert B♭3) to this instrument's own. */
export const homeShift = (id: InstrumentId): number => REACH[id].home - INSTRUMENTS[id].transpose - (REACH.clarinet.home - INSTRUMENTS.clarinet.transpose);
