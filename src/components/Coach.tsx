import { useState } from 'react';
import { practiceLog } from '../state/practiceStore';
import { Pic } from './Pics';

const KEY = 'woodshed.coach.v1';

interface Props {
  nightName: string;
  playing: boolean;
  onPlay: () => void;
  onNight: () => void;
}

/**
 * The first visit: three lines on how the app works and two ways to start.
 * Goes away for good once dismissed, or once anything has been played.
 */
export function Coach({ nightName, playing, onPlay, onNight }: Props) {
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
          <Pic name="l-boxes" />
          <b>Go full screen</b>
          <span>with the ☾ button</span>
        </li>
      </ol>
      <div className="coach-go">
        <button
          className="btn coach-play"
          onClick={() => {
            if (!playing) onPlay();
            done();
            document.querySelector('.play-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        >
          ▶ Start the band
        </button>
        <button
          className="btn coach-night"
          onClick={() => {
            done();
            onNight();
          }}
        >
          ☾ Open {nightName}
        </button>
      </div>
    </section>
  );
}
