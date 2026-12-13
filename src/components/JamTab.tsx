import { JamPlayer } from './JamRoom';
import { partOf } from '../instruments/parts';

interface Props {
  players: JamPlayer[];
  /** Echo works on single-line instruments (the clarinet's night road) for now. */
  echoOk: boolean;
  leadName: string;
  onJamRoom: () => void;
  onEcho: () => void;
  onNight: () => void;
}

/**
 * The Jam tab: for players who read music and want to learn to improvise.
 * A short way in, then the two ways to play: the Jam Room (everyone together,
 * on a TV) and Echo (call and response, until a phrase is yours).
 */
export function JamTab({ players, echoOk, leadName, onJamRoom, onEcho, onNight }: Props) {
  return (
    <>
      <p className="tab-intro">Learn to jam: make up your own lines over a song, alone or with friends.</p>
      <div className="jam-how">
        <b>Coming from classical music? Start like this</b>
        <ol>
          <li>
            <b>Roots first.</b> Play just the root of each chord as it changes, long notes, in time. That alone is a bass line, and you are jamming.
          </li>
          <li>
            <b>Then chord tones.</b> Any of the lit notes sounds right over its chord. Move to the nearest one when the chord changes.
          </li>
          <li>
            <b>Copy, then change.</b> In Echo, play back short phrases. Once one is yours, change one note or the rhythm, and you are improvising.
          </li>
          <li>
            <b>Leave space.</b> Rests are part of a solo. Play a short idea, stop, listen, answer it.
          </li>
        </ol>
      </div>
      <div className="game-cards">
        <button className="game-card gc-jamroom" onClick={onJamRoom}>
          <span className="gc-icon" aria-hidden="true">
            📺
          </span>
          <b className="gc-title">Jam Room</b>
          <span className="gc-what">Up to four players, each with their own view of what to play, split on one screen. Put it on the TV.</span>
          <span className="gc-trains">
            <small>Players now</small> {players.map((p) => partOf(p.part).name).join(' · ')}
          </span>
          <ol className="gc-how">
            <li>Choose players and instruments in Menu → Players</li>
            <li>Cast the tab to the TV and go full screen</li>
            <li>Press play: everyone reads their own panel</li>
          </ol>
          <span className="gc-play">Open ▸</span>
        </button>
        <button className={`game-card gc-echo${echoOk ? '' : ' gc-off'}`} onClick={echoOk ? onEcho : undefined} disabled={!echoOk}>
          <span className="gc-icon" aria-hidden="true">
            🔁
          </span>
          <b className="gc-title">Echo</b>
          <span className="gc-what">The band plays a short phrase; you play it back. Each phrase comes three times, and its notes fade until you play it from memory.</span>
          <span className="gc-trains">
            <small>Trains</small> Hearing a phrase and playing it back: the heart of jamming
          </span>
          <ol className="gc-how">
            <li>Listen to the phrase</li>
            <li>Play it back: notes showing, then faint, then hidden</li>
            <li>Pick Easy, Medium or Hard in Menu → Practice</li>
          </ol>
          <span className="gc-play">{echoOk ? 'Play ▸' : `Not on ${leadName.toLowerCase()} yet: switch to clarinet`}</span>
        </button>
        <button className="game-card gc-night" onClick={onNight}>
          <span className="gc-icon" aria-hidden="true">
            ☾
          </span>
          <b className="gc-title">Free jam, on your own</b>
          <span className="gc-what">Your instrument's night view on Free jam: every note that fits each chord, coming at you.</span>
          <span className="gc-trains">
            <small>Trains</small> Finding good notes over changing chords
          </span>
          <ol className="gc-how">
            <li>Pick a song from Menu → Song</li>
            <li>Choose Arpeggios to start, Scales later</li>
            <li>Make up lines from the lit notes</li>
          </ol>
          <span className="gc-play">Open ▸</span>
        </button>
      </div>
    </>
  );
}
