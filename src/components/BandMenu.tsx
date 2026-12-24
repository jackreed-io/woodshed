import { useState } from 'react';
import { Mix } from '../audio/band';
import { barOf, Beat, GENRES, Groove, grooveById, GROOVES, grooveSize, MAIN_GENRES } from '../audio/grooves';
import { StyleId } from '../theory/chart';
import { JAZZ_LEVELS, JazzLevel } from '../theory/jazzup';
import { Pic, PicName, Tiles } from './Pics';

interface Props {
  /** The groove being played (or the plain feel), and the tune's own. */
  groove: string;
  own: StyleId;
  chosen: boolean;
  onGroove: (g: Groove | null) => void;
  tempo: number;
  ownTempo: number;
  onTempo: (t: number | null) => void;
  jazz: JazzLevel;
  onJazz: (level: JazzLevel) => void;
  mix: Mix;
  /** A guitar plays the chords, not a piano. */
  guitar?: boolean;
  onMix: (mix: Mix) => void;
  /** The player's own instrument, which plays the melody or the line on screen. */
  lead: { name: string; pic: PicName };
  leadLevel: number;
  onLeadLevel: (v: number) => void;
  human: number;
  onHuman: (v: number) => void;
}

/** A groove drawn as it is played: cymbal, snare and kick across one bar. */
function BeatPic({ beat }: { beat: Beat }) {
  const n = grooveSize(beat);
  const rows: [string, string, number][] = [
    [[...barOf(beat.hat, 0).padEnd(n, '.')].map((c, i) => [c, barOf(beat.open, 0)[i], barOf(beat.ride, 0)[i]].find((x) => x && x !== '.') ?? '.').join(''), 'currentColor', 9],
    [[...barOf(beat.snare, 0).padEnd(n, '.')].map((c, i) => [c, barOf(beat.stick, 0)[i]].find((x) => x && x !== '.') ?? '.').join(''), 'var(--b-snare, #f2b84b)', 20],
    [barOf(beat.kick, 0) || barOf(beat.bass, 0).replace(/[^.]/g, '6'), 'var(--b-kick, #e5735c)', 31],
  ];
  return (
    <svg className="pic" viewBox="0 0 64 40" aria-hidden="true">
      {[0, 1, 2, 3].map((k) => (
        <path key={k} d={`M${5 + k * 14.4} 3V37`} stroke="currentColor" strokeWidth={0.6} opacity={0.25} />
      ))}
      {rows.flatMap(([row, fill, y]) => [...row].map((c, i) => (Number(c) > 0 ? <circle key={`${y}${i}`} cx={5 + (i / n) * 57.6} cy={y} r={0.9 + Number(c) * 0.24} fill={fill} /> : null)))}
    </svg>
  );
}
const PLAIN: Record<string, PicName> = { swing: 'b-swing', ballad: 'b-ballad', bossa: 'b-bossa', shuffle: 'b-shuffle', straight: 'b-straight' };
const Drawn = ({ g }: { g: Groove }) => (g.beat ? <BeatPic beat={g.beat} /> : <Pic name={PLAIN[g.id]} />);

/**
 * How the band plays: the drummer's genre and groove, the tempo, who is
 * playing, and how jazzy it makes the chords. Everything here changes while
 * the band is playing, without stopping it.
 */
export function BandMenu({ groove, own, chosen, onGroove, tempo, ownTempo, onTempo, jazz, onJazz, mix, onMix, guitar, lead, leadLevel, onLeadLevel, human, onHuman }: Props) {
  const now = grooveById(groove);
  const [seen, setSeen] = useState(now?.genre ?? 'jazz');
  const [all, setAll] = useState(false);
  // the four everyone wants, then the one that is on if it isn't among them, then the rest
  const genres = GENRES.filter((x, i) => all || i < MAIN_GENRES || x.id === seen || x.id === now?.genre);
  return (
    <div className="band-menu">
      <span className="nv-label">Drums and feel</span>
      <div className="genre-row" role="group" aria-label="Genre">
        {genres.map((x) => (
          <button key={x.id} className={seen === x.id ? 'on' : ''} aria-pressed={seen === x.id} onClick={() => setSeen(x.id)}>
            {x.label}
            {now?.genre === x.id && seen !== x.id && <i aria-label="playing now" />}
          </button>
        ))}
        <button className="genre-more" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? 'Fewer' : 'More genres ▾'}
        </button>
      </div>
      <div className="tiles groove-tiles" role="group" aria-label="Grooves" style={{ ['--cols' as string]: 3 }}>
        {GROOVES.filter((x) => x.genre === seen).map((x) => (
          <button key={x.id} className={`tile${groove === x.id ? ' on' : ''}`} aria-pressed={groove === x.id} title={x.hint} onClick={() => onGroove(x)}>
            <Drawn g={x} />
            <span>{x.label}</span>
          </button>
        ))}
      </div>
      {chosen && groove !== own && (
        <button className="band-link" onClick={() => onGroove(null)}>
          Back to the tune&rsquo;s own feel ({grooveById(own)?.label.toLowerCase()})
        </button>
      )}
      <label className="band-slide band-tempo">
        <span>Tempo</span>
        <input type="range" min={40} max={300} step={2} value={tempo} onChange={(e) => onTempo(Number(e.target.value))} />
        <b>{tempo}</b>
        {tempo !== ownTempo && (
          <button className="band-link" onClick={(e) => (e.preventDefault(), onTempo(null))} title="Back to the song's own tempo">
            ↺ {ownTempo}
          </button>
        )}
      </label>
      <span className="nv-label">Who plays</span>
      <Tiles
        label="Who plays"
        cols={4}
        items={(
          [
            ['drums', 'Drums', 'drums'],
            ['bass', 'Bass', 'bass'],
            ['keys', guitar ? 'Guitar' : 'Piano', guitar ? 'guitar' : 'piano'],
            ['melody', `Melody (${lead.name})`, lead.pic],
          ] as const
        ).map(([part, label, pic]) => ({ id: part, label, pic, on: mix[part], toggle: true, onClick: () => onMix({ ...mix, [part]: !mix[part] }) }))}
      />
      <label className="band-slide">
        <span>Melody volume</span>
        <input type="range" min={0} max={1.5} step={0.05} value={mix.melody ? leadLevel : 0} onChange={(e) => onLeadLevel(Number(e.target.value))} />
      </label>
      <span className="nv-label">How they play</span>
      <label className="band-slide ends" title="How closely the band keeps to the beat">
        <span>Computer</span>
        <input type="range" aria-label="How human the band plays" min={0} max={1} step={0.05} value={human} onChange={(e) => onHuman(Number(e.target.value))} />
        <span>Human</span>
      </label>
      <span className="nv-label">Their chords</span>
      <Tiles label="Chords" items={JAZZ_LEVELS.map((l) => ({ id: `${l.level}`, label: l.label, pic: `j-${l.level}` as PicName, on: jazz === l.level, onClick: () => onJazz(l.level), title: l.hint }))} />
    </div>
  );
}
