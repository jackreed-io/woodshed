import { useState } from 'react';
import { practiceLog } from '../state/practiceStore';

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
      <h2>New here? It works like this</h2>
      <ol>
        <li>
          <b>Press play.</b> A band plays the tune on this page, as slow as you like.
        </li>
        <li>
          <b>Follow the coloured notes.</b> They are the notes that fit each chord, with how to finger them.
        </li>
        <li>
          <b>Go full screen.</b> The night view shows the same thing big, for a music stand or a TV.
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
