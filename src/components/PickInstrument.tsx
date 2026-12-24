import { ClarinetReads, INSTRUMENT_ORDER, InstrumentId, INSTRUMENTS, readsAs } from '../instruments/defs';
import { Logo } from './Logo';
import clarinet from '../assets/players/clarinet.webp';
import flute from '../assets/players/flute.webp';
import altoSax from '../assets/players/alto-sax.webp';
import tenorSax from '../assets/players/tenor-sax.webp';
import trumpet from '../assets/players/trumpet.webp';
import guitar from '../assets/players/guitar.webp';
import bass from '../assets/players/bass.webp';
import piano from '../assets/players/piano.webp';
import band from '../assets/players/band.webp';
import torn from '../assets/players/torn.webp';

/** Real players from old public photographs, cut out and printed in two inks (see scripts/art and docs/PHOTOS.md). */
const ART: Record<InstrumentId, string> = { clarinet, flute, 'alto-sax': altoSax, 'tenor-sax': tenorSax, trumpet, guitar, bass, piano };

interface Props {
  /** The instrument being played now, if one has been picked. */
  current: InstrumentId | null;
  reads: ClarinetReads;
  onPick: (id: InstrumentId, reads?: ClarinetReads) => void;
  onCancel: () => void;
}

/** "What are you playing today?": a wall of prints, one player for each instrument. */
export function PickInstrument({ current, reads, onPick, onCancel }: Props) {
  return (
    <div className="welcome">
      <img className="welcome-band" src={band} alt="" />
      <header>
        <Logo big />
        <div>
          <h1>{current ? 'Switch instrument' : 'Welcome to Woodshed'}</h1>
          <p className="welcome-sub">What are you playing today?</p>
        </div>
        {current && (
          <button className="btn welcome-x" onClick={onCancel}>
            Cancel
          </button>
        )}
      </header>
      <div className="inst-cards">
        {INSTRUMENT_ORDER.map((id) => {
          const own = readsAs(id);
          const on = current === id;
          const { name, short } = INSTRUMENTS[id];
          return (
            <div key={id} className={`inst-card ic-${id}${on ? ' on' : ''}`}>
              <button className="ic-main" onClick={() => onPick(id)} aria-label={`Play ${name}`}>
                <img src={ART[id]} alt="" />
              </button>
              <div className="ic-strip" style={{ backgroundImage: `url(${torn})` }}>
                <b aria-hidden="true">{short}</b>
                {own && (
                  <span className="ic-reads" role="group" aria-label={`How you read the ${short.toLowerCase()}`}>
                    <small aria-hidden="true">read in</small>
                    <button className={on && reads === 'bb' ? 'on' : ''} onClick={() => onPick(id, 'bb')} aria-label={`Read in ${own}`} title={`Read ${own} parts, as printed for this instrument`}>
                      <i>Read</i> {own}
                    </button>
                    <button className={on && reads === 'c' ? 'on' : ''} onClick={() => onPick(id, 'c')} aria-label="Read in C" title="Read concert pitch, like a piano chart. Every note shows the fingering that makes it sound.">
                      <i>Read</i> C
                    </button>
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
