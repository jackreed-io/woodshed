import { useSyncExternalStore } from 'react';
import { mode, onMode, setMode } from '../look';

/** Paper by day, dark by night: on every screen, one tap. */
export function ModeButton() {
  const m = useSyncExternalStore(onMode, mode, mode);
  const night = m === 'night';
  return (
    <button className="btn mode-btn" aria-pressed={night} onClick={() => setMode(night ? 'paper' : 'night')} title={night ? 'Back to paper' : 'Dark, for playing in a dim room'}>
      {night ? '☀' : '☾'}
      <span className="nb-label"> {night ? 'Paper' : 'Night'}</span>
    </button>
  );
}
