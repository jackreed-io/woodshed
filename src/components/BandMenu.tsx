import { Mix } from '../audio/band';
import { StyleId } from '../theory/chart';
import { JAZZ_LEVELS, JazzLevel } from '../theory/jazzup';
import { PicName, Tiles } from './Pics';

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
  /** A guitar plays the chords, not a piano. */
  guitar?: boolean;
  onMix: (mix: Mix) => void;
}

/**
 * How the band plays: its feel, how jazzy it makes the chords, and who is
 * playing. Everything here changes while the band is playing, without stopping it.
 */
export function BandMenu({ style, own, chosen, onStyle, jazz, onJazz, mix, onMix, guitar }: Props) {
  return (
    <div className="band-menu">
      <span className="nv-label">Feel</span>
      <Tiles label="Feel" cols={5} items={FEELS.map((f) => ({ id: f.id, label: f.label, pic: `b-${f.id}` as PicName, on: style === f.id, onClick: () => onStyle(f.id), title: f.hint }))} />
      {chosen && style !== own && (
        <button className="band-link" onClick={() => onStyle(null)}>
          Back to the tune&rsquo;s own feel ({FEELS.find((f) => f.id === own)?.label.toLowerCase()})
        </button>
      )}
      <span className="nv-label">Who plays</span>
      <Tiles
        label="Who plays"
        items={(
          [
            ['drums', 'Drums', 'drums'],
            ['bass', 'Bass', 'bass'],
            ['keys', guitar ? 'Guitar' : 'Piano', guitar ? 'guitar' : 'piano'],
          ] as const
        ).map(([part, label, pic]) => ({ id: part, label, pic, on: mix[part], toggle: true, onClick: () => onMix({ ...mix, [part]: !mix[part] }) }))}
      />
      <span className="nv-label">Their chords</span>
      <Tiles label="Chords" items={JAZZ_LEVELS.map((l) => ({ id: `${l.level}`, label: l.label, pic: `j-${l.level}` as PicName, on: jazz === l.level, onClick: () => onJazz(l.level), title: l.hint }))} />
    </div>
  );
}
