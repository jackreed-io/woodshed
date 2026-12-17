import { changesChart, changesOf, explain, PROGRESSIONS, Rotation } from '../theory/changes';
import { MenuGroup } from './NightMenu';

interface Props {
  chartText: string;
  /** The key the progression is playing in now (after moving it), e.g. "D♭ major". */
  keyLabel: string;
  /** Its tonic, for naming the chords in the explanation. */
  tonic: string;
  tempo: number;
  keyStep: number;
  nextVersion: boolean;
  onLoad: (text: string) => void;
  onShift: (semitones: number) => void;
  onKeyStep: (n: number) => void;
  onNextVersion: (on: boolean) => void;
  rotation: Rotation;
  /** Changing the rotation also turns it on. */
  onRotation: (r: Rotation) => void;
}

const seg = (on: boolean) => (on ? 'on' : '');

const KEY_STEPS: { n: number; label: string }[] = [
  { n: 0, label: 'Stay' },
  { n: 1, label: 'Up ½ step' },
  { n: 2, label: 'Up a whole step' },
  { n: 5, label: 'Round the 4ths' },
];

/**
 * The changes lab: a progression going round and round, with the classic
 * substitutions one tap away, and the key a half or whole step away.
 */
export function ChangesMenu(p: Props) {
  const on = changesOf(p.chartText);
  const prog = on?.progression ?? PROGRESSIONS[0];
  // versions ticked for the rotation, in the progression's order (none ticked = all)
  const ids = p.rotation.ids?.filter((id) => prog.variations.some((v) => v.id === id)) ?? [];
  const inRotation = ids.length ? prog.variations.filter((v) => ids.includes(v.id)).map((v) => v.id) : prog.variations.map((v) => v.id);
  const load = (progressionId: string, variationId: string) => p.onLoad(changesChart(progressionId, variationId, 'C', p.tempo));
  if (!on)
    return (
      <div className="changes-menu">
        <p className="changes-intro">A short progression that goes round and round, and the classic ways to reharmonise it, one tap apart. Hear each substitution against the plain version, then move it to another key.</p>
        <MenuGroup label="Start with">
          {PROGRESSIONS.map((x) => (
            <button key={x.id} onClick={() => load(x.id, 'plain')}>
              {x.label}
            </button>
          ))}
        </MenuGroup>
      </div>
    );
  return (
    <div className="changes-menu">
      <MenuGroup label="Progression">
        {PROGRESSIONS.map((x) => (
          <button key={x.id} className={seg(x.id === prog.id)} onClick={() => load(x.id, x.id === prog.id ? on.variation.id : 'plain')}>
            {x.label}
          </button>
        ))}
      </MenuGroup>
      <MenuGroup label="Version" hint={<span className="changes-what">{explain(on.variation, p.tonic)}</span>}>
        {prog.variations.map((v) => (
          <button key={v.id} className={seg(v.id === on.variation.id)} onClick={() => load(prog.id, v.id)}>
            {v.label}
          </button>
        ))}
      </MenuGroup>
      <MenuGroup label={`Key: ${p.keyLabel}`}>
        <button onClick={() => p.onShift(-2)} aria-label="Down a whole step">
          ↓ 1
        </button>
        <button onClick={() => p.onShift(-1)} aria-label="Down a half step">
          ↓ ½
        </button>
        <button onClick={() => p.onShift(1)} aria-label="Up a half step">
          ↑ ½
        </button>
        <button onClick={() => p.onShift(2)} aria-label="Up a whole step">
          ↑ 1
        </button>
      </MenuGroup>
      <MenuGroup label="Each time round" hint="Moves happen on the last beat, so the band goes straight on in the new key or with the new chords.">
        {KEY_STEPS.map((k) => (
          <button key={k.n} className={seg(p.keyStep === k.n)} onClick={() => p.onKeyStep(k.n)}>
            {k.label}
          </button>
        ))}
        <button className={seg(p.nextVersion)} onClick={() => p.onNextVersion(!p.nextVersion)}>
          {p.nextVersion ? '✓ ' : ''}Rotate versions
        </button>
      </MenuGroup>
      <MenuGroup
        label="The rotation"
        hint={
          <span className="changes-what">
            {p.nextVersion ? `${inRotation.length === prog.variations.length ? 'All' : inRotation.length} version${inRotation.length === 1 ? '' : 's'}, ${p.rotation.shuffle ? 'shuffled' : 'in turn'}${p.rotation.plainBetween ? ', with the plain one in between' : ''}: a new one each time round.` : 'Tap the versions to work on (two, say), then they take turns each time round.'}
          </span>
        }
      >
        {prog.variations.map((v) => {
          const inIt = inRotation.includes(v.id);
          return (
            <button
              key={v.id}
              className={`tick${inIt && ids.length ? ' on' : ''}`}
              onClick={() => {
                // with everything in, the first tap starts a fresh pick (just this one); after that, taps add and remove
                const next = !ids.length ? [v.id] : inIt ? inRotation.filter((id) => id !== v.id) : [...inRotation, v.id];
                p.onRotation({ ...p.rotation, ids: next.length === prog.variations.length ? [] : next });
              }}
              aria-pressed={inIt}
            >
              {inIt && ids.length ? '☑' : '☐'} {v.label}
            </button>
          );
        })}
        <button className={seg(!ids.length)} onClick={() => p.onRotation({ ...p.rotation, ids: [] })}>
          All
        </button>
      </MenuGroup>
      <MenuGroup label="Order">
        <button className={seg(!p.rotation.shuffle)} onClick={() => p.onRotation({ ...p.rotation, shuffle: false })}>
          In turn
        </button>
        <button className={seg(!!p.rotation.shuffle)} onClick={() => p.onRotation({ ...p.rotation, shuffle: true })}>
          Shuffle
        </button>
        <button className={seg(!!p.rotation.plainBetween)} onClick={() => p.onRotation({ ...p.rotation, plainBetween: !p.rotation.plainBetween })} title="Hear each substitution against the original">
          {p.rotation.plainBetween ? '✓ ' : ''}Plain in between
        </button>
      </MenuGroup>
    </div>
  );
}
