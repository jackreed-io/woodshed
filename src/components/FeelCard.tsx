import { useEffect, useState, useSyncExternalStore } from 'react';
import { Feel, feelWords, Item } from '../theory/progress';
import { Pic } from './Pics';
import { Climb } from './Plan';

/**
 * "How did that go?" One tap, after playing. The answer sets the next tempo
 * and the day it comes back. In a plan it sits in the middle and leads on to
 * the next step; after ordinary playing it is a small bar that goes away by itself.
 */
export interface Ask {
  title: string;
  /** Record the answer; undefined for playing that isn't rated (a jam). */
  onFeel?: (feel: Feel) => Item;
  /** Where to go afterwards. The first is the big button. Given the rated item. */
  after: (item: Item | null) => { label: string; go: () => void }[];
  /** Said once it's answered (or straight away for a jam), over the buttons. */
  note?: { big: string; small?: string };
  /** The small bar, not the card. */
  quiet?: boolean;
  onClose?: () => void;
}

let ask: Ask | null = null;
const subs = new Set<() => void>();
export function askFeel(next: Ask | null) {
  if (next === ask) return;
  ask = next;
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};

const FEELS: { feel: Feel; label: string; pic: 'f-rough' | 'f-ok' | 'f-got' }[] = [
  { feel: 0, label: 'Rough', pic: 'f-rough' },
  { feel: 1, label: 'Nearly', pic: 'f-ok' },
  { feel: 2, label: 'Got it', pic: 'f-got' },
];

export function FeelCard() {
  const a = useSyncExternalStore(subscribe, () => ask);
  const [item, setItem] = useState<Item | null>(null);
  useEffect(() => setItem(null), [a]);
  useEffect(() => {
    if (!a?.quiet) return;
    const t = setTimeout(() => askFeel(null), item ? 9000 : 15000);
    return () => clearTimeout(t);
  }, [a, item]);
  if (!a) return null;
  const answered = !a.onFeel || item;
  const close = () => {
    askFeel(null);
    a.onClose?.();
  };
  const buttons = answered ? a.after(item) : [];
  const card = (
    <div className={`feel${a.quiet ? ' quiet' : ''}`} role="dialog" aria-label="How did that go?">
      <button className="feel-x" onClick={close} aria-label="Close">
        ×
      </button>
      {!answered && (
        <>
          <div className="feel-head">
            <b>How did that go?</b>
            <small>{a.title}</small>
          </div>
          <div className="feel-faces">
            {FEELS.map((f) => (
              <button key={f.feel} className={f.pic} onClick={() => setItem(a.onFeel!(f.feel))}>
                <Pic name={f.pic} />
                <b>{f.label}</b>
              </button>
            ))}
          </div>
        </>
      )}
      {answered && (
        <>
          <div className="feel-head" role="status">
            {a.note && <b>{a.note.big}</b>}
            {item && (a.note ? <span>{feelWords(item)}</span> : <b>{feelWords(item)}</b>)}
            {a.note?.small && <small>{a.note.small}</small>}
          </div>
          {!a.quiet && item && item.takes.length > 1 && <Climb item={item} big />}
          <div className="feel-go">
            {buttons.map((b, i) => (
              <button
                key={b.label}
                className={`btn${i === 0 ? ' btn-primary' : ''}`}
                onClick={() => {
                  askFeel(null);
                  b.go();
                }}
              >
                {b.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
  return a.quiet ? card : <div className="feel-back">{card}</div>;
}
