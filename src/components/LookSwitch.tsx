import { useState } from 'react';
import { LOOKS, readLook, setLook } from '../look';

/** Preview only: swap the app's look while it runs. Everything else stays where it was. */
export function LookSwitch() {
  const [look, set] = useState(readLook);
  return (
    <div className="look-switch" role="group" aria-label="Choose a look">
      {LOOKS.map((l) => (
        <button key={l.id} className={look === l.id ? 'on' : ''} aria-pressed={look === l.id} onClick={() => (setLook(l.id), set(l.id))}>
          {l.label}
        </button>
      ))}
    </div>
  );
}
