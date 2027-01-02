import { CLARINET_HIGH, CLARINET_LOW, Fingering, clarinetFingerings } from './clarinetFingerings';
import { InstrumentId } from './defs';
import { FluteFingering, fluteFingering, fluteOther, SaxFingering, saxFingering, saxOther, trumpetValves, violinLowFourth, violinSpot, ViolinSpot } from './otherFingerings';

/** A fingering for any wind instrument. `note` says when to prefer it (alternates only). */
export type WindFingering =
  | (Fingering & { kind: 'clarinet' })
  | (SaxFingering & { kind: 'sax'; note?: string })
  | (FluteFingering & { kind: 'flute'; note?: string })
  | { kind: 'trumpet'; valves: number[]; note?: string }
  | (ViolinSpot & { kind: 'violin'; note?: string });

const both = <T, K extends string>(kind: K, usual: T | null, other: T | null, note: string): (T & { kind: K; note?: string })[] => [...(usual ? [{ ...usual, kind }] : []), ...(other ? [{ ...other, kind, note }] : [])];

/**
 * Every fingering known for a note as FINGERED (add the instrument's `fingerShift` to the note as read), the usual one first.
 * `name` is the note as spelled on the page: on a fiddle E♭ and D♯ are the same place under different fingers.
 */
export function windFingerings(id: InstrumentId, midi: number, name = ''): WindFingering[] {
  if (id === 'clarinet') return clarinetFingerings(midi).map((f) => ({ ...f, kind: 'clarinet' }));
  if (id === 'alto-sax' || id === 'tenor-sax') return both('sax', saxFingering(midi), saxOther(midi), 'The bis key: easier when there is no B♮ nearby.');
  if (id === 'flute') return both('flute', fluteFingering(midi), fluteOther(midi), 'The thumb B♭: easier when there is no B♮ nearby.');
  if (id === 'trumpet') {
    const valves = trumpetValves(midi);
    return valves ? [{ kind: 'trumpet', valves }] : [];
  }
  if (id === 'fiddle') {
    const low = violinLowFourth(midi);
    if (low && /^[A-G](b|♭)/.test(name)) return both('violin', low, violinSpot(midi), 'A high 3rd finger, the same spot.');
    return both('violin', violinSpot(midi), low, 'A low 4th finger, the same spot. Usual in flat keys.');
  }
  return [];
}

/** The lowest and highest notes with a fingering, as fingered. */
export function windRange(id: InstrumentId): [number, number] {
  if (id === 'alto-sax' || id === 'tenor-sax') return [58, 89];
  if (id === 'flute') return [60, 91];
  if (id === 'trumpet') return [54, 84];
  if (id === 'fiddle') return [55, 83];
  return [CLARINET_LOW, CLARINET_HIGH];
}
