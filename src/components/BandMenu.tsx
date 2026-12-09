import { Mix } from '../audio/band';
import { StyleId } from '../theory/chart';
import { JAZZ_LEVELS, JazzLevel } from '../theory/jazzup';

const FEELS: { id: StyleId; label: string; hint: string }[] = [
  { id: 'swing', label: 'Swing', hint: 'Walking bass and ride cymbal.' },
  { id: 'bossa', label: 'Bossa', hint: 'Even and light, with a Latin bass line.' },
  { id: 'ballad', label: 'Ballad', hint: 'Slow and spacious.' },
  { id: 'shuffle', label: 'Shuffle', hint: 'A bluesy bounce.' },
  { id: 'straight', label: 'Straight', hint: 'Even and plain.' },
];

interface Props {
  /** The feel being played, the tune's own, and whether the player has chosen one. */
  style: StyleId;
  own: StyleId;
  chosen: boolean;
  onStyle: (s: StyleId | null) => void;
  jazz: JazzLevel;
  onJazz: (level: JazzLevel) => void;
  mix: Mix;
  onMix: (mix: Mix) => void;
}

/**
 * How the band plays: its feel, how jazzy it makes the chords, and who is
 * playing. Everything here changes while the band is playing, without stopping it.
 */
export function BandMenu({ style, own, chosen, onStyle, jazz, onJazz, mix, onMix }: Props) {
  return (
    <div className="band-menu">
      <span className="nv-label">Feel</span>
      <div className="nv-row">
        {FEELS.map((f) => (
          <button key={f.id} className={style === f.id ? 'on' : ''} onClick={() => onStyle(f.id)} title={f.hint}>
            {f.label}
          </button>
        ))}
      </div>
      <p className="band-hint">
        {FEELS.find((f) => f.id === style)?.hint}{' '}
        {chosen ? (
          <button className="band-link" onClick={() => onStyle(null)}>
            Back to the tune&rsquo;s own ({FEELS.find((f) => f.id === own)?.label.toLowerCase()})
          </button>
        ) : (
          'This is the tune’s own feel.'
        )}
      </p>
      <span className="nv-label">Chords</span>
      <div className="nv-row">
        {JAZZ_LEVELS.map((l) => (
          <button key={l.level} className={jazz === l.level ? 'on' : ''} onClick={() => onJazz(l.level)} title={l.hint}>
            {l.label}
          </button>
        ))}
      </div>
      <p className="band-hint">{JAZZ_LEVELS[jazz].hint}</p>
      <span className="nv-label">Who plays</span>
      <div className="band-who">
        {(
          [
            ['drums', 'Drums'],
            ['bass', 'Bass'],
            ['keys', 'Piano'],
          ] as const
        ).map(([part, label]) => (
          <label key={part} className="nv-check">
            <input type="checkbox" checked={mix[part]} onChange={() => onMix({ ...mix, [part]: !mix[part] })} /> {label}
          </label>
        ))}
      </div>
    </div>
  );
}
