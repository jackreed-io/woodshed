import { Chart } from '../theory/chart';
import { pretty } from '../theory/keys';

interface Props {
  chart: Chart;
  /** Optional respelling of each chord symbol (e.g. into a B♭ instrument's key). */
  display: (symbol: string, barIndex: number) => string;
  bar: number;
  span: number;
  beatInBar: number;
  playing: boolean;
  onSelect: (bar: number, span: number) => void;
}

export function ChartGrid({ chart, display, bar, span, beatInBar, playing, onSelect }: Props) {
  return (
    <div className="chart-grid" style={{ ['--cols' as string]: Math.min(4, chart.bars.length) }}>
      {chart.bars.map((b, i) => {
        const active = i === bar;
        return (
          <div key={i} className={`bar${active ? ' bar-active' : ''}`}>
            {b.section && <span className="section">{b.section}</span>}
            <span className="bar-num">{i + 1}</span>
            <div className="bar-chords">
              {b.spans.map((s, j) => (
                <button
                  key={j}
                  className={`bar-chord${active && j === span ? ' current' : ''}${s.sub ? ' subbed' : ''}`}
                  title={s.sub ? `substituted for ${s.sub}` : undefined}
                  style={{ flexGrow: s.beats }}
                  onClick={() => onSelect(i, j)}
                >
                  {s.symbol ? pretty(display(s.symbol, i)) : <span className="nc">N.C.</span>}
                </button>
              ))}
            </div>
            {active && playing && <div className="bar-progress" style={{ width: `${(Math.min(chart.beatsPerBar, beatInBar + 0.5) / chart.beatsPerBar) * 100}%` }} />}
          </div>
        );
      })}
    </div>
  );
}
