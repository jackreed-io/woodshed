import { InstrumentDef } from '../instruments/defs';
import { writtenContext } from '../instruments/transpose';
import { Chart } from '../theory/chart';
import { parseChord } from '../theory/chords';
import { Key, mod12, spellPcInKey } from '../theory/keys';
import { buildToneSet, Role } from '../theory/layers';
import { LineNote } from '../theory/melody';
import { toneColor } from '../theme';

export interface NoteInfo {
  /** Written MIDI for this instrument. */
  written: number;
  /** Spelled pitch class as the player reads it. */
  name: string;
  color: string;
  /** Key the player reads at this point. */
  key: Key;
}

export const OUTSIDE_COLOR = '#3f3b33';

/** Spelling and colour for every note of a line, as read on a given instrument. */
export function describeLine(chart: Chart, line: LineNote[], def: InstrumentDef): NoteInfo[] {
  const cache = new Map<string, { key: Key; tones: Map<number, { name: string; role: Role; color: string }> }>();
  return line.map((n) => {
    const barIndex = Math.min(chart.bars.length - 1, Math.floor(n.start / chart.beatsPerBar));
    const bar = chart.bars[barIndex];
    const inBar = n.start - barIndex * chart.beatsPerBar;
    const symbol = [...bar.spans].reverse().find((s) => s.start <= inBar + 1e-6)?.symbol ?? null;
    const id = `${symbol ?? ''}|${bar.key.tonic}${bar.key.mode}`;
    if (!cache.has(id)) {
      const w = writtenContext(def, bar.key, symbol);
      const set = buildToneSet({ chord: w.symbol ? parseChord(w.symbol) : null, key: w.key, layers: ['chordTones', 'chordScale', 'blues'] });
      cache.set(id, { key: w.key, tones: new Map(set.tones.map((t) => [t.pc, { name: t.name, role: t.role, color: toneColor(t) }])) });
    }
    const ctx = cache.get(id)!;
    const written = n.midi + def.transpose;
    const tone = ctx.tones.get(mod12(written));
    return { written, name: tone?.name ?? spellPcInKey(written, ctx.key), color: tone ? tone.color : OUTSIDE_COLOR, key: ctx.key };
  });
}
