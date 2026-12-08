import { transposeChordSymbol } from '../theory/chords';
import { Key, mod12, transposeKey } from '../theory/keys';
import { InstrumentDef } from './defs';

export interface WrittenContext {
  /** Key as the player reads it. */
  key: Key;
  /** Chord symbol as the player reads it (null = no chord). */
  symbol: string | null;
  /** True when the written names differ from concert pitch. */
  transposed: boolean;
}

/** Translate concert-pitch harmony into what this instrument reads. */
export function writtenContext(def: InstrumentDef, concertKey: Key, concertSymbol: string | null): WrittenContext {
  const semis = mod12(def.transpose);
  if (semis === 0) return { key: concertKey, symbol: concertSymbol, transposed: false };
  const key = transposeKey(concertKey, semis);
  const symbol = concertSymbol ? transposeChordSymbol(concertSymbol, semis, key) : null;
  return { key, symbol, transposed: true };
}

/** Written MIDI → sounding (concert) MIDI. */
export function soundingMidi(def: InstrumentDef, writtenMidi: number): number {
  return writtenMidi - def.transpose;
}
