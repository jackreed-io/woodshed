import { useRef, useState } from 'react';
import { Chart } from '../theory/chart';
import { KeyCentres } from '../theory/keycentres';
import { pretty } from '../theory/keys';

interface Props {
  /** The chart to show, in the key being played (before any loop). */
  chart: Chart;
  /** Current loop, or null for the whole tune. */
  loop: [number, number] | null;
  onLoop: (loop: [number, number] | null) => void;
  /** Bar playing now, to mark it. */
  nowBar?: number;
  /** Bars per row (default: 4, as charts are written). */
  perRow?: number;
  dark?: boolean;
  /** Key centres of the same song (bar for bar): each chord is underlined in its key's colour. */
  keys?: KeyCentres | null;
}

const prettySym = (s: string | null) => (s ? pretty(s) : '—');

/**
 * The whole chart as a grid of bars. Press on a bar and drag across others to
 * loop them; tap one bar to loop just that bar; "Whole tune" clears it. Works
 * the same with a mouse, a pen or a finger.
 */
export function LoopChart({ chart, loop, onLoop, nowBar, perRow = 4, dark, keys }: Props) {
  const n = chart.bars.length;
  const grid = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<[number, number] | null>(null);
  const whole = loop === null || (Math.min(...loop) <= 0 && Math.max(...loop) >= n - 1);
  const shown = drag ?? (whole ? null : loop);
  const lo = shown ? Math.min(shown[0], shown[1]) : -1;
  const hi = shown ? Math.max(shown[0], shown[1]) : -1;

  const barAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y)?.closest('[data-bar]') as HTMLElement | null;
    if (!el || !grid.current?.contains(el)) return null;
    return Number(el.dataset.bar);
  };

  const down = (e: React.PointerEvent) => {
    const b = barAt(e.clientX, e.clientY);
    if (b === null) return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag([b, b]);
  };
  const move = (e: React.PointerEvent) => {
    if (!drag) return;
    const b = barAt(e.clientX, e.clientY);
    if (b !== null && b !== drag[1]) setDrag([drag[0], b]);
  };
  const up = () => {
    if (!drag) return;
    const a = Math.min(drag[0], drag[1]);
    const b = Math.max(drag[0], drag[1]);
    setDrag(null);
    // Tapping the one bar that is already looped on its own lets go of the loop.
    if (a === b && !whole && loop && Math.min(...loop) === a && Math.max(...loop) === b) onLoop(null);
    else onLoop([a, b]);
  };

  return (
    <div className={`loop-chart${dark ? ' dark' : ''}`}>
      <div className="lc-head">
        <span className="lc-what">
          {shown ? (
            <>
              Looping <b>{lo === hi ? `bar ${lo + 1}` : `bars ${lo + 1}–${hi + 1}`}</b>
            </>
          ) : (
            <>Playing the <b>whole tune</b></>
          )}
        </span>
        <span className="lc-hint">Drag across the bars to loop them · tap one bar for just that bar</span>
        {!whole && (
          <button className="btn btn-small" onClick={() => onLoop(null)}>
            Whole tune
          </button>
        )}
      </div>
      <div
        ref={grid}
        className="lc-grid"
        style={{ gridTemplateColumns: `repeat(${perRow}, minmax(0, 1fr))` }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={() => setDrag(null)}
        role="group"
        aria-label="Bars of the song: drag across them to loop"
      >
        {chart.bars.map((bar, i) => (
          <div
            key={i}
            data-bar={i}
            className={`lc-bar${i >= lo && i <= hi ? ' in' : ''}${i === lo ? ' first' : ''}${i === hi ? ' last' : ''}${i === nowBar ? ' now' : ''}`}
          >
            <span className="lc-n">
              {i + 1}
              {bar.section ? <em>{bar.section}</em> : null}
            </span>
            <span className="lc-chords">
              {bar.spans.map((s, j) => {
                const c = keys?.bars[i]?.[j]?.centre;
                const slot = c === null || c === undefined ? null : keys!.centres[c].slot;
                return (
                  <span key={j} className={slot === null ? undefined : 'in-key'} style={slot === null ? undefined : { ['--kc' as string]: `var(--kc-${slot % 7})` }}>
                    {prettySym(s.symbol)}
                  </span>
                );
              })}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
