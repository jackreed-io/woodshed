import { ReactNode, useState } from 'react';

/**
 * While a night view is paused: the whole song floats over the bottom of the
 * road, to drag across the bars and loop them. Folds down to one small button
 * (remembered) for anyone who'd rather see the road.
 */
export function PausedLoop({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(() => {
    try {
      const saved = localStorage.getItem('woodshed.pausedLoop');
      // on a phone it would cover the music, so there it starts folded
      return saved ? saved !== 'closed' : window.innerWidth > 700;
    } catch {
      return true;
    }
  });
  const set = (v: boolean) => {
    setOpen(v);
    try {
      localStorage.setItem('woodshed.pausedLoop', v ? 'open' : 'closed');
    } catch {
      /* private mode */
    }
  };
  if (!open)
    return (
      <button className="paused-loop-open" onClick={() => set(true)}>
        ⟳ Loop some bars
      </button>
    );
  return (
    <div className="paused-loop" onPointerDown={(e) => e.stopPropagation()}>
      <button className="paused-loop-close" onClick={() => set(false)} aria-label="Hide the loop chart">
        ×
      </button>
      {children}
      <p className="paused-loop-tip">Paused · drag the music to see other notes · tap the road to play</p>
    </div>
  );
}
