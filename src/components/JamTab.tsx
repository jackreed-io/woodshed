import { JamPlayer } from './JamRoom';
import { partOf } from '../instruments/parts';
import { Pic, PicName } from './Pics';

export type JamStart = 'roots' | 'chords' | 'space' | 'shell' | 'rootless' | 'lush';
interface Props {
  players: JamPlayer[];
  /** The song a jam will use. */
  song: string;
  /** Echo works on single-line instruments (the clarinet's road) for now; chord swaps on the others. */
  /** Keys jam with chord voicings, so their first steps are hands, not single notes. */
  keys: boolean;
  onEcho?: () => void;
  onSwaps?: () => void;
  onJam: () => void;
  onSongs: () => void;
  onJamRoom: () => void;
  onStep: (s: JamStart) => void;
}

/**
 * The Jam tab: make it up as you go. On your own over a song, by copying
 * phrases, or with friends on a TV — and four first steps, each of which plays.
 */
export function JamTab({ players, song, keys, onEcho, onSwaps, onJam, onSongs, onJamRoom, onStep }: Props) {
  const steps: { pic: PicName; title: string; what: string; go: () => void }[] = [
    ...(keys
      ? [
          { pic: 'v-shell' as const, title: 'Three notes', what: 'The root in the left hand, two notes in the right.', go: () => onStep('shell') },
          { pic: 'v-rootless' as const, title: 'One hand', what: 'Let the bass player have the root. Your hand hardly moves.', go: () => onStep('rootless') },
          { pic: 'v-lush' as const, title: 'Two hands', what: 'The big, warm sound.', go: () => onStep('lush') },
        ]
      : [
          { pic: 'm-rootFifth' as const, title: 'Roots first', what: 'One long note per chord. You are jamming already.', go: () => onStep('roots') },
          { pic: 'm-arpeggio' as const, title: 'Then chord tones', what: 'When the chord changes, move to the nearest one.', go: () => onStep('chords') },
        ]),
    ...(onEcho ? [{ pic: 'echo' as const, title: 'Copy, then change', what: 'Echo a phrase, then change one note or the rhythm.', go: onEcho }] : []),
    { pic: 'b-ballad', title: 'Leave space', what: 'A slow blues. Play a short idea, stop, listen, answer it.', go: () => onStep('space') },
  ];
  return (
    <>
      <div className="game-cards">
        <div className="game-card gc-night gc-main">
          <Pic name="jam" />
          <b className="gc-title">Jam on a song</b>
          <span className="gc-what">The band plays. Every note that fits comes at you.</span>
          <span className="gc-two">
            <button className="btn btn-primary" onClick={onJam}>
              ▶ {song}
            </button>
            <button className="btn" onClick={onSongs}>
              Another song
            </button>
          </span>
        </div>
        {onEcho && (
          <button className="game-card gc-echo" onClick={onEcho}>
            <Pic name="echo" />
            <b className="gc-title">Echo</b>
            <span className="gc-what">Hear a phrase, play it back. It fades until you know it by heart.</span>
            <span className="gc-play">Play ▸</span>
          </button>
        )}
        {onSwaps && (
          <button className="game-card gc-echo" onClick={onSwaps}>
            <Pic name="changes" />
            <b className="gc-title">Chord swaps</b>
            <span className="gc-what">Four chords round and round, a richer version each time.</span>
            <span className="gc-play">Play ▸</span>
          </button>
        )}
        <button className="game-card gc-jamroom" onClick={onJamRoom}>
          <Pic name="tv" />
          <b className="gc-title">With friends</b>
          <span className="gc-what">Up to four players on one screen. Made for the TV.</span>
          <span className="gc-trains">{players.map((p) => partOf(p.part).name).join(' · ')}</span>
          <span className="gc-play">Open ▸</span>
        </button>
      </div>
      <h3 className="jam-steps-title">New to jamming? Tap one to try it</h3>
      <div className="jam-steps">
        {steps.map((s) => (
          <button key={s.title} className="jam-step" onClick={s.go}>
            <Pic name={s.pic} />
            <b>{s.title}</b>
            <span>{s.what}</span>
          </button>
        ))}
      </div>
    </>
  );
}
