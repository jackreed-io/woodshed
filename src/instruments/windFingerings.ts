import { CLARINET_HIGH, CLARINET_LOW, Fingering, clarinetFingerings } from './clarinetFingerings';
import { InstrumentId } from './defs';
import { FluteFingering, fluteFingering, SaxFingering, saxFingering, trumpetValves } from './otherFingerings';

/** A fingering for any wind instrument. `note` says when to prefer it (clarinet alternates only). */
export type WindFingering =
  | (Fingering & { kind: 'clarinet' })
  | (SaxFingering & { kind: 'sax'; note?: string })
  | (FluteFingering & { kind: 'flute'; note?: string })
  | { kind: 'trumpet'; valves: number[]; note?: string };

/** Every fingering known for a note as FINGERED (add the instrument's `fingerShift` to the note as read), the usual one first. */
export function windFingerings(id: InstrumentId, midi: number): WindFingering[] {
  if (id === 'clarinet') return clarinetFingerings(midi).map((f) => ({ ...f, kind: 'clarinet' }));
  if (id === 'alto-sax' || id === 'tenor-sax') {
    const f = saxFingering(midi);
    return f ? [{ ...f, kind: 'sax' }] : [];
  }
  if (id === 'flute') {
    const f = fluteFingering(midi);
    return f ? [{ ...f, kind: 'flute' }] : [];
  }
  if (id === 'trumpet') {
    const valves = trumpetValves(midi);
    return valves ? [{ kind: 'trumpet', valves }] : [];
  }
  return [];
}

/** The lowest and highest notes with a fingering, as fingered. */
export function windRange(id: InstrumentId): [number, number] {
  if (id === 'alto-sax' || id === 'tenor-sax') return [58, 89];
  if (id === 'flute') return [60, 91];
  if (id === 'trumpet') return [54, 84];
  return [CLARINET_LOW, CLARINET_HIGH];
}
