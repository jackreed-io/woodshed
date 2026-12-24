import { RefObject, useEffect, useRef } from 'react';

export interface RoadDragOptions {
  /** Which way the music travels on screen: 'y' (falls towards the keys or neck) or 'x' (moves left to the play line). */
  axis: 'x' | 'y';
  /** Beats shown between the play line and the far edge. */
  lookahead: number;
  /** Exactly how many pixels a beat is, where the view knows it. */
  ppb?: number;
  playing: boolean;
  getBeat: () => number;
  /** A drag while paused moves the music: the beat now under the play line, and `done` once let go. */
  onScrub?: (beat: number, done: boolean) => void;
  /** A drag that begins while the band plays: pause it, then the music follows the hand. Without this, only a paused road drags. */
  onGrab?: () => void;
  /** A tap (no drag): pause or play. */
  onTap?: () => void;
  /** A quick swipe across the way the music travels: 1 = up (onward), -1 = down (back). */
  onSwipe?: (dir: 1 | -1) => void;
}

/** A swipe up or down: quick, long enough, and mostly vertical. Returns 1 for up, -1 for down, 0 for neither. */
export function swipeOf(dx: number, dy: number, ms: number): 1 | -1 | 0 {
  if (ms > 700 || Math.abs(dy) < 70 || Math.abs(dy) < 1.6 * Math.abs(dx)) return 0;
  return dy < 0 ? 1 : -1;
}

/** How many pixels one beat moves, roughly, on each kind of road (good enough for a drag to feel attached). */
export function pxPerBeat(axis: 'x' | 'y', w: number, h: number, lookahead: number): number {
  return axis === 'x' ? (w * 0.8) / Math.max(4, lookahead * 0.6) : (h * 0.75) / lookahead;
}

/** The beat a drag lands on: dragging the music along its own way of travel moves time on. */
export function dragBeat(start: number, dx: number, dy: number, axis: 'x' | 'y', ppb: number): number {
  const moved = axis === 'x' ? -dx : dy;
  return Math.max(0, start + moved / ppb);
}

/**
 * Pointer handling for a night road: tap to pause or play; while paused, press
 * and drag the music back and forth (mouse, pen or finger) to look at other
 * notes, with their names and fingerings following the play line.
 */
export function useRoadDrag(el: RefObject<HTMLElement | null>, o: RoadDragOptions) {
  const opts = useRef(o);
  opts.current = o;
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    let start: { x: number; y: number; t: number; beat: number; id: number } | null = null;
    let dragging = false;
    let last = 0;
    const down = (e: PointerEvent) => {
      if (e.button > 0) return;
      start = { x: e.clientX, y: e.clientY, t: performance.now(), beat: opts.current.getBeat(), id: e.pointerId };
      dragging = false;
    };
    const move = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const s = opts.current;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      // a mostly-vertical move on a sideways road may be a swipe to the next piece: don't scrub it
      const vertical = s.axis === 'x' && s.onSwipe && Math.abs(dy) > 1.6 * Math.abs(dx);
      if (!dragging && !vertical && Math.hypot(dx, dy) > 8 && (!s.playing || s.onGrab) && s.onScrub) {
        dragging = true;
        if (s.playing) {
          start.beat = Math.max(0, s.getBeat()) + (s.axis === 'x' ? dx : -dy) / (s.ppb ?? pxPerBeat(s.axis, node.clientWidth, node.clientHeight, s.lookahead));
          s.onGrab?.();
        }
        try {
          node.setPointerCapture(e.pointerId);
        } catch {
          /* not every browser lets a canvas capture */
        }
      }
      if (dragging) {
        e.preventDefault();
        last = dragBeat(start.beat, dx, dy, s.axis, s.ppb ?? pxPerBeat(s.axis, node.clientWidth, node.clientHeight, s.lookahead));
        s.onScrub?.(last, false);
      }
    };
    const up = (e: PointerEvent) => {
      if (!start || e.pointerId !== start.id) return;
      const s = opts.current;
      const sw = s.axis === 'x' && s.onSwipe ? swipeOf(e.clientX - start.x, e.clientY - start.y, performance.now() - start.t) : 0;
      if (sw) {
        if (dragging) s.onScrub?.(start.beat, true);
        s.onSwipe!(sw);
      } else if (dragging) s.onScrub?.(last, true);
      else if (performance.now() - start.t < 400 && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8) s.onTap?.();
      start = null;
      dragging = false;
    };
    const cancel = () => {
      if (start && dragging) opts.current.onScrub?.(last, true);
      start = null;
      dragging = false;
    };
    node.addEventListener('pointerdown', down);
    node.addEventListener('pointermove', move);
    node.addEventListener('pointerup', up);
    node.addEventListener('pointercancel', cancel);
    return () => {
      node.removeEventListener('pointerdown', down);
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerup', up);
      node.removeEventListener('pointercancel', cancel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [el, el.current]);
}
