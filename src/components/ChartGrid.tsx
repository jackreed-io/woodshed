import { Chart } from '../theory/chart';
import { KeyCentres } from '../theory/keycentres';
import { Key, keyLabel, keyShort, pretty } from '../theory/keys';

interface Props {
  chart: Chart;
  /** Optional respelling of each chord symbol (e.g. into a B♭ instrument's key). */
  display: (symbol: string, barIndex: number) => string;
  bar: number;
  span: number;
  beatInBar: number;
  playing: boolean;
  onSelect: (bar: number, span: number) => void;
  /** Key centres of this chart: each chord gets its key's colour. Leave out for a plain chart. */
  keys?: KeyCentres | null;
  /** Print the roman numeral under each chord (and the key's name where it changes). */
  numerals?: boolean;
  /** How to name a key (e.g. moved into a B♭ instrument's reading). */
  keyName?: (key: Key) => string;
  /** The key's full name, for the label where the tune moves into it. */
  keyFull?: (key: Key) => string;
}

export function ChartGrid({ chart, display, bar, span, beatInBar, playing, onSelect, keys, numerals, keyName = keyShort, keyFull = keyLabel }: Props) {
  return (
    <div className={`chart-grid${keys ? ' keyed' : ''}${keys && numerals ? ' numbered' : ''}`} style={{ ['--cols' as string]: Math.min(4, chart.bars.length) }}>
      {chart.bars.map((b, i) => {
        const active = i === bar;
        return (
          <div key={i} className={`bar${active ? ' bar-active' : ''}`}>
            {b.section && <span className="section">{b.section}</span>}
            <span className="bar-num">{i + 1}</span>
            <div className="bar-chords">
              {b.spans.map((s, j) => {
                const k = keys?.bars[i]?.[j];
                const centre = k && k.centre !== null ? keys!.centres[k.centre] : null;
                return (
                  <button
                    key={j}
                    className={`bar-chord${active && j === span ? ' current' : ''}${s.sub ? ' subbed' : ''}${centre ? ' in-key' : ''}`}
                    title={s.sub ? `substituted for ${s.sub}` : centre ? `${k!.numeral} in ${keyName(centre.key)}` : undefined}
                    style={{ flexGrow: s.beats, ...(centre ? { ['--kc' as string]: `var(--kc-${centre.slot % 7})` } : {}) }}
                    onClick={() => onSelect(i, j)}
                  >
                    {centre && k!.enters && <span className="kc-enters">{keyFull(centre.key)}</span>}
                    <span className="sym">{s.symbol ? pretty(display(s.symbol, i)) : <span className="nc">N.C.</span>}</span>
                    {keys && numerals && (
                      <span className="kc-num">
                        {centre ? (
                          <>
                            {k!.numeral}
                          </>
                        ) : (
                          '\u00a0'
                        )}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            {active && playing && <div className="bar-progress" style={{ width: `${(Math.min(chart.beatsPerBar, beatInBar + 0.5) / chart.beatsPerBar) * 100}%` }} />}
          </div>
        );
      })}
    </div>
  );
}
