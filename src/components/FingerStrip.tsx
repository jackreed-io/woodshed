import { JamPart } from '../instruments/parts';
import { HighwayEvent } from './highway';
import { PartFingering } from './PartFingering';

export interface StripNote {
  midi: number;
  name: string;
}
export interface PanelNotes {
  now: StripNote | null;
  next: StripNote | null;
  /** The notes that fit the chord now, one octave in the middle of the part's range. */
  fit: StripNote[];
}

const noteOf = (e: HighwayEvent | undefined): StripNote | null => {
  const n = e?.plan.voicing.notes[0];
  return n ? { midi: n.midi, name: n.name ?? '' } : null;
};

/** What a Jam Room panel's fingering strip shows at this point of the song (`local` = beat within one time round). */
export function panelNotes(events: HighwayEvent[], local: number, low: number, high: number): PanelNotes {
  const singles = events.filter((e) => e.label === null && e.plan.voicing.notes.length === 1);
  if (singles.length) {
    const cur = singles.find((e) => e.start <= local + 1e-6 && e.end > local + 1e-6);
    const after = singles.filter((e) => e.start > local + 1e-6).sort((a, b) => a.start - b.start)[0] ?? singles[0];
    return { now: noteOf(cur), next: noteOf(after), fit: [] };
  }
  const chord = events.find((e) => e.start <= local + 1e-6 && e.end > local + 1e-6 && e.plan.voicing.notes.length) ?? events.find((e) => e.plan.voicing.notes.length);
  const mid = Math.round((low + high) / 2);
  const fit = (chord?.plan.voicing.notes ?? [])
    .filter((n) => n.midi >= mid - 6 && n.midi < mid + 6)
    .sort((a, b) => a.midi - b.midi)
    .slice(0, 4)
    .map((n) => ({ midi: n.midi, name: n.name ?? '' }));
  return { now: null, next: null, fit };
}

/** The column of fingering charts at the left of a Jam Room panel. */
export function FingerStrip({ part, notes, tune }: { part: JamPart; notes?: PanelNotes; tune: boolean }) {
  if (!notes) return <aside className="jr-fingers" />;
  if (tune)
    return (
      <aside className="jr-fingers">
        {(
          [
            ['Now', notes.now, 'big'],
            ['Next', notes.next, 'small'],
          ] as const
        ).map(([label, n, size]) => (
          <div key={label} className={`jr-f ${size}`}>
            <span className="jr-f-label">{label}</span>
            {n ? (
              <>
                <b>{n.name}</b>
                <PartFingering part={part} midi={n.midi} width={size === 'big' ? 50 : 36} />
              </>
            ) : (
              <b>–</b>
            )}
          </div>
        ))}
      </aside>
    );
  return (
    <aside className={`jr-fingers jr-fingers-fit${part.id === 'trumpet' || part.id === 'violin' ? ' jr-fit-rows' : ''}`}>
      <span className="jr-f-label">Fits now</span>
      {notes.fit.map((n) => (
        <div key={n.midi} className="jr-f small">
          <b>{n.name}</b>
          <PartFingering part={part} midi={n.midi} width={32} />
        </div>
      ))}
    </aside>
  );
}
