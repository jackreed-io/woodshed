import { mod12 } from '../theory/keys';
import { ToneInfo } from '../theory/layers';
import { toneColor } from '../theme';
import { LabelMode, toneLabel } from './labels';

interface Props {
  /** MIDI range to cover; it is widened to whole octaves (C…B). */
  low: number;
  high: number;
  tones: ToneInfo[];
  labelMode: LabelMode;
  /** MIDI note to outline (the note the player is on). */
  highlight?: number | null;
  /** Keys to mark with a finger number (piano: the note each hand plays now). */
  marks?: { midi: number; finger?: number; hand: 'R' | 'L' }[];
  onPlay: (midi: number) => void;
}

const WHITE_W = 30;
const WHITE_H = 118;
const BLACK_W = 18;
const BLACK_H = 72;
const WHITE_PCS = [0, 2, 4, 5, 7, 9, 11];

export function Keyboard({ low, high, tones, labelMode, highlight, marks = [], onPlay }: Props) {
  const byPc = new Map(tones.map((t) => [t.pc, t]));
  const start = low - mod12(low);
  const end = high + (11 - mod12(high));
  const whites: number[] = [];
  const blacks: { midi: number; x: number }[] = [];
  for (let m = start; m <= end; m++) {
    if (WHITE_PCS.includes(mod12(m))) whites.push(m);
    else blacks.push({ midi: m, x: whites.length * WHITE_W - BLACK_W / 2 });
  }
  const width = whites.length * WHITE_W + 2;

  return (
    <div className="scroll-x">
      <svg viewBox={`0 0 ${width} ${WHITE_H + 4}`} width={width} height={WHITE_H + 4} className="keyboard" role="img" aria-label="piano keyboard">
        {whites.map((m, i) => {
          const tone = byPc.get(mod12(m));
          const x = 1 + i * WHITE_W;
          return (
            <g key={m} onClick={() => onPlay(m)} className="kb-key">
              <rect x={x} y={1} width={WHITE_W - 1} height={WHITE_H} rx="3" fill={tone ? toneColor(tone) : '#fbf8f1'} className={m === highlight || marks.some((k) => k.midi === m) ? 'kb-white kb-hit' : 'kb-white'} />
              {marks.filter((k) => k.midi === m && k.finger).map((k) => (
                <g key={k.hand}>
                  <circle cx={x + WHITE_W / 2 - 0.5} cy={WHITE_H - 38} r={10} className={`kb-finger kb-finger-${k.hand}`} />
                  <text x={x + WHITE_W / 2 - 0.5} y={WHITE_H - 34} textAnchor="middle" className="kb-finger-num">
                    {k.finger}
                  </text>
                </g>
              ))}
              {tone && (
                <text x={x + WHITE_W / 2 - 0.5} y={WHITE_H - 12} textAnchor="middle" className="kb-label">
                  {toneLabel(tone, labelMode)}
                </text>
              )}
              {!tone && mod12(m) === 0 && (
                <text x={x + WHITE_W / 2 - 0.5} y={WHITE_H - 8} textAnchor="middle" className="kb-octave">
                  C{Math.floor(m / 12) - 1}
                </text>
              )}
            </g>
          );
        })}
        {blacks.map(({ midi, x }) => {
          const tone = byPc.get(mod12(midi));
          return (
            <g key={midi} onClick={() => onPlay(midi)} className="kb-key">
              <rect x={x + 1} y={1} width={BLACK_W} height={BLACK_H} rx="2.5" fill={tone ? toneColor(tone) : '#1d1b16'} className={`${tone ? 'kb-black kb-black-on' : 'kb-black'}${midi === highlight || marks.some((k) => k.midi === midi) ? ' kb-hit' : ''}`} />
              {marks.filter((k) => k.midi === midi && k.finger).map((k) => (
                <g key={k.hand}>
                  <circle cx={x + 1 + BLACK_W / 2} cy={BLACK_H - 30} r={8} className={`kb-finger kb-finger-${k.hand}`} />
                  <text x={x + 1 + BLACK_W / 2} y={BLACK_H - 26.5} textAnchor="middle" className="kb-finger-num" fontSize={10}>
                    {k.finger}
                  </text>
                </g>
              ))}
              {tone && (
                <text x={x + 1 + BLACK_W / 2} y={BLACK_H - 9} textAnchor="middle" className="kb-label kb-label-black">
                  {toneLabel(tone, labelMode)}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
