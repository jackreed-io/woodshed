import { JamPlayer } from './JamRoom';
import { partOf } from '../instruments/parts';
import { Pic } from './Pics';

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
      <div className="game-cards">
        <button className="game-card gc-jamroom" onClick={onJamRoom}>
          <Pic name="tv" />
          <b className="gc-title">Jam Room</b>
          <span className="gc-what">Up to four players on one screen. Made for the TV.</span>
          <span className="gc-trains">
            <small>Players now</small> {players.map((p) => partOf(p.part).name).join(' · ')}
          </span>
          <span className="gc-play">Open ▸</span>
        </button>
        <button className={`game-card gc-echo${echoOk ? '' : ' gc-off'}`} onClick={echoOk ? onEcho : undefined} disabled={!echoOk}>
          <Pic name="echo" />
          <b className="gc-title">Echo</b>
          <span className="gc-what">Hear a phrase, play it back. It fades until you know it by heart.</span>
          <span className="gc-play">{echoOk ? 'Play ▸' : `Not on ${leadName.toLowerCase()} yet: switch to clarinet`}</span>
        </button>
        <button className="game-card gc-night" onClick={onNight}>
          <Pic name="jam" />
          <b className="gc-title">Free jam</b>
          <span className="gc-what">On your own: every note that fits each chord, coming at you.</span>
          <span className="gc-play">Open ▸</span>
        </button>
      </div>
      <h3 className="jam-steps-title">New to jamming? Four steps</h3>
      <ol className="jam-steps">
        <li>
          <Pic name="m-rootFifth" />
          <b>Roots first</b>
          <span>One long note per chord. You are jamming already.</span>
        </li>
        <li>
          <Pic name="m-arpeggio" />
          <b>Then chord tones</b>
          <span>When the chord changes, move to the nearest one.</span>
        </li>
        <li>
          <Pic name="echo" />
          <b>Copy, then change</b>
          <span>Echo a phrase, then change one note or the rhythm.</span>
        </li>
        <li>
          <Pic name="b-ballad" />
          <b>Leave space</b>
          <span>Play a short idea, stop, listen, answer it.</span>
        </li>
      </ol>
    </>
  );
}
