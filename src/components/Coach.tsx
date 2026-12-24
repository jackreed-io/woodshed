import { useState } from 'react';
import { practiceLog } from '../state/practiceStore';
import { Pic, Tiles } from './Pics';

const KEY = 'woodshed.coach.v1';

interface Props {
  /** Today's first step of the ten-day course. */
  onNew: () => void;
  /** An everyday plan at a level (1–5), for someone who plays already. */
  onPlayer: (level: number) => void;
  /** "trumpet", for the question. */
  instrument: string;
}

/**
 * The first visit: three pictures of how it works, then the one question that matters: how well do you play? The answer sets the first plan.
 * Goes away for good once dismissed, or once anything has been played.
 */
export function Coach({ onNew, onPlayer, instrument }: Props) {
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
      <h2>How well do you play {instrument}?</h2>
      <Tiles
        label="How well do you play?"
        items={[
          { id: 'new', label: 'I’m new to it', pic: 'lv-1', title: 'Start day 1 of the ten-day course now', onClick: () => (done(), onNew()) },
          { id: 'some', label: 'Getting there', pic: 'lv-3', title: 'A short plan each day, easy keys', onClick: () => (done(), onPlayer(2)) },
          { id: 'well', label: 'I play well', pic: 'lv-5', title: 'A short plan each day: every key, two octaves, harder reading', onClick: () => (done(), onPlayer(4)) },
        ]}
      />
      <button className="btn coach-just" onClick={done}>
        Let me look around
      </button>
    </section>
  );
}
