import { useState } from 'react';
import { practiceLog } from '../state/practiceStore';
import { Pic } from './Pics';

const KEY = 'woodshed.coach.v1';

interface Props {
  playing: boolean;
  /** Today's first step of the ten-day course. */
  onNew: () => void;
  /** An everyday plan, for someone who plays already. */
  onPlayer: () => void;
  onPlay: () => void;
}

/**
 * The first visit: three pictures of how it works, then the one question that matters: new to this, or a player already?
 * Goes away for good once dismissed, or once anything has been played.
 */
export function Coach({ playing, onNew, onPlayer, onPlay }: Props) {
  const [gone, setGone] = useState(() => {
    try {
      return localStorage.getItem(KEY) === 'done' || Object.keys(practiceLog().days).length > 0;
    } catch {
      return false;
    }
  });
  const done = () => {
    setGone(true);
    try {
      localStorage.setItem(KEY, 'done');
    } catch {
      /* private mode */
    }
  };
  if (gone) return null;
  return (
    <section className="coach" aria-label="How to start">
      <button className="coach-x" onClick={done} aria-label="Hide these tips">
        ×
      </button>
      <h2>New here?</h2>
      <ol className="coach-steps">
        <li>
          <Pic name="play" />
          <b>Press play</b>
          <span>a band starts</span>
        </li>
        <li>
          <Pic name="l-staff" />
          <b>Follow the notes</b>
          <span>they fit each chord</span>
        </li>
        <li>
          <Pic name="f-got" />
          <b>Say how it went</b>
          <span>it sets your next step</span>
        </li>
      </ol>
      <div className="coach-go">
        <button
          className="btn coach-play"
          onClick={() => {
            done();
            onNew();
          }}
        >
          ▶ I'm new: start day 1
        </button>
        <button
          className="btn"
          onClick={() => {
            done();
            onPlayer();
          }}
        >
          I play already
        </button>
        <button
          className="btn coach-just"
          onClick={() => {
            if (!playing) onPlay();
            done();
            document.querySelector('.play-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        >
          Just start the band
        </button>
      </div>
    </section>
  );
}
