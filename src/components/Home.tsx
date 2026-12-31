import { Pic, PicName } from './Pics';

export interface Door {
  id: string;
  label: string;
  /** A few words: what happens, or what it will play. */
  what: string;
  pic: PicName;
  go: () => void;
}

/** "What do you feel like?" Everything in the app, each one tap away. */
export function Doors({ doors, onTune }: { doors: Door[]; onTune: () => void }) {
  return (
    <section className="doors-wrap" aria-label="What do you feel like playing?">
      <div className="doors-head">
        <h2>Or just play</h2>
        <button className="tune-door" onClick={onTune}>
          <Pic name="tuneup" />
          <b>Tune up</b>
        </button>
      </div>
      <div className="doors">
        {doors.map((d) => (
          <button key={d.id} className={`door door-${d.id}`} onClick={d.go}>
            <Pic name={d.pic} />
            <b>{d.label}</b>
            <small>{d.what}</small>
          </button>
        ))}
      </div>
    </section>
  );
}
