import { useState } from 'react';
import { LearnMark, LearnStep } from '../theory/learn';

const KEY = 'woodshed.learn.v1';
type Store = Record<string, Record<string, LearnMark>>;
const load = (): Store => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Store;
  } catch {
    return {};
  }
};

/** How far each piece of each tune has got, kept on this device. */
export function useLearnMarks(pieceId: string | undefined) {
  const [store, setStore] = useState<Store>(load);
  const marks = (pieceId && store[pieceId]) || {};
  const mark = (step: string, m: LearnMark | null) => {
    if (!pieceId) return;
    const next = { ...store, [pieceId]: { ...(store[pieceId] ?? {}) } };
    if (m) next[pieceId][step] = m;
    else delete next[pieceId][step];
    setStore(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      /* private mode: kept for this visit only */
    }
  };
  return { marks, mark };
}

interface Props {
  steps: LearnStep[];
  marks: Record<string, LearnMark | undefined>;
  /** The step being played now (its bars are the loop), if any. */
  current?: LearnStep;
  onStep: (s: LearnStep) => void;
  onMark: (s: LearnStep, m: LearnMark | null) => void;
  onClose: () => void;
}

const where = (s: LearnStep) => (s.bars ? (s.bars[0] === s.bars[1] ? `bar ${s.bars[0] + 1}` : `bars ${s.bars[0] + 1}–${s.bars[1] + 1}`) : s.kind === 'riff' ? 'the whole tune, your own notes' : 'all of it');
const WHAT: Record<LearnStep['kind'], string> = {
  piece: 'Round and round until it plays itself.',
  join: 'Now string them together, without a gap.',
  whole: 'The whole tune, start to finish.',
  riff: 'Same band, same chords: play your own lines, borrowing bits of the tune.',
};

/**
 * Learn a tune in pieces: a strip of steps (A, B, C, D, then A+B, C+D, the
 * whole tune, then riffing on it). Tap one to loop it; mark it learned or
 * comfortable; comfortable moves on to the next step.
 */
export function LearnPieces({ steps, marks, current, onStep, onMark, onClose }: Props) {
  const groups: LearnStep['kind'][][] = [['piece'], ['join'], ['whole', 'riff']];
  const done = steps.filter((s) => marks[s.id] === 'comfortable').length;
  return (
    <div className="learn" role="region" aria-label="Learn it in pieces">
      <div className="learn-row">
        <b className="learn-title">Learn it in pieces</b>
        <div className="learn-steps">
          {groups.map((g, gi) => (
            <span key={gi} className="learn-group">
              {gi > 0 && <i aria-hidden="true">→</i>}
              {steps
                .filter((s) => g.includes(s.kind))
                .map((s) => (
                  <button key={s.id} className={`learn-step${current?.id === s.id ? ' on' : ''}${marks[s.id] ? ` ${marks[s.id]}` : ''}`} onClick={() => onStep(s)} title={`${s.label}: ${where(s)}`}>
                    {s.label}
                    {marks[s.id] === 'comfortable' ? ' ★' : marks[s.id] === 'learned' ? ' ✓' : ''}
                  </button>
                ))}
            </span>
          ))}
        </div>
        <span className="learn-count">
          {done}/{steps.length}
        </span>
        <button className="learn-close" onClick={onClose} aria-label="Stop learning in pieces">
          ×
        </button>
      </div>
      {current ? (
        <div className="learn-row learn-now">
          <span>
            <b>{current.label}</b> · {where(current)}. {WHAT[current.kind]}
          </span>
          <span className="learn-marks">
            <button className={marks[current.id] === 'learned' ? 'on' : ''} onClick={() => onMark(current, marks[current.id] === 'learned' ? null : 'learned')}>
              ✓ Learned
            </button>
            <button className={`gold${marks[current.id] === 'comfortable' ? ' on' : ''}`} onClick={() => onMark(current, 'comfortable')}>
              ★ Comfortable · next
            </button>
          </span>
        </div>
      ) : (
        <div className="learn-row learn-now">
          <span>Tap a piece to loop it. Start with A.</span>
        </div>
      )}
    </div>
  );
}
