import { useMemo } from 'react';
import { fretDots } from '../instruments/fretboard';
import { ToneInfo } from '../theory/layers';
import { pretty } from '../theory/keys';
import { ROLE_COLORS } from '../theme';
import { LabelMode, toneLabel } from './labels';

interface Props {
  /** Open strings as sounding MIDI, lowest first. */
  strings: number[];
  frets: number;
  tones: ToneInfo[];
  labelMode: LabelMode;
  /** First fret of a five-fret window to highlight, or null for the whole neck. */
  focus: number | null;
  /** Sounding MIDI note to ring (the note the player is on). */
  highlight?: number | null;
  onPlay: (soundingMidi: number) => void;
}

const FRET_W = 46;
const STRING_GAP = 24;
const NUT_X = 52;
const TOP = 16;
const INLAYS = [3, 5, 7, 9, 12, 15];
const OPEN_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

export function Fretboard({ strings, frets, tones, labelMode, focus, highlight, onPlay }: Props) {
  const dots = useMemo(() => fretDots(strings, frets, tones), [strings, frets, tones]);
  const n = strings.length;
  const boardH = (n - 1) * STRING_GAP;
  const width = NUT_X + frets * FRET_W + 14;
  const height = TOP + boardH + 34;
  // Tab orientation: highest string on top.
  const yOf = (s: number) => TOP + (n - 1 - s) * STRING_GAP;
  const xOf = (fret: number) => (fret === 0 ? NUT_X - 17 : NUT_X + (fret - 0.5) * FRET_W);
  const inFocus = (fret: number) => focus === null || (fret >= focus && fret <= focus + 4) || (focus <= 1 && fret === 0);

  return (
    <div className="scroll-x">
      <svg viewBox={`0 0 ${width} ${height}`} className="fretboard" style={{ minWidth: Math.min(width, 660) }} role="img" aria-label="fretboard">
        <rect x={NUT_X} y={TOP - 6} width={frets * FRET_W} height={boardH + 12} rx="3" className="fb-board" />
        {INLAYS.filter((f) => f <= frets).map((f) =>
          f === 12 ? (
            <g key={f}>
              <circle cx={xOf(f)} cy={TOP + boardH / 2 - STRING_GAP} r="5" className="fb-inlay" />
              <circle cx={xOf(f)} cy={TOP + boardH / 2 + STRING_GAP} r="5" className="fb-inlay" />
            </g>
          ) : (
            <circle key={f} cx={xOf(f)} cy={TOP + boardH / 2} r="5" className="fb-inlay" />
          ),
        )}
        {focus !== null && (
          <rect
            x={focus === 0 ? NUT_X : NUT_X + (focus - 1) * FRET_W}
            y={TOP - 10}
            width={(focus === 0 ? 4 : 5) * FRET_W}
            height={boardH + 20}
            rx="6"
            className="fb-focus"
          />
        )}
        {Array.from({ length: frets + 1 }, (_, f) => (
          <line key={f} x1={NUT_X + f * FRET_W} x2={NUT_X + f * FRET_W} y1={TOP - 6} y2={TOP + boardH + 6} className={f === 0 ? 'fb-nut' : 'fb-fret'} />
        ))}
        {strings.map((open, s) => (
          <g key={s}>
            <line x1={NUT_X} x2={NUT_X + frets * FRET_W} y1={yOf(s)} y2={yOf(s)} className="fb-string" strokeWidth={1 + (n - 1 - s) * 0.35} />
            <text x={3} y={yOf(s) + 3.5} className="fb-open-name">
              {OPEN_NAMES[open % 12]}
            </text>
          </g>
        ))}
        {Array.from({ length: frets }, (_, i) => i + 1).map((f) => (
          <text key={f} x={xOf(f)} y={TOP + boardH + 26} textAnchor="middle" className={INLAYS.includes(f) ? 'fb-num fb-num-strong' : 'fb-num'}>
            {f}
          </text>
        ))}
        {dots.map((d) => {
          const label = toneLabel(d.tone, labelMode);
          return (
            <g
              key={`${d.string}-${d.fret}`}
              className="fb-dot"
              opacity={inFocus(d.fret) ? 1 : 0.22}
              onClick={() => onPlay(d.midi)}
              role="button"
              aria-label={`${pretty(d.tone.name)}, string ${n - d.string}, fret ${d.fret}`}
            >
              {d.midi === highlight && <circle cx={xOf(d.fret)} cy={yOf(d.string)} r={14} className="fb-hit" />}
              <circle
                cx={xOf(d.fret)}
                cy={yOf(d.string)}
                r={d.fret === 0 ? 8.5 : 10}
                fill={d.fret === 0 ? 'none' : ROLE_COLORS[d.tone.role]}
                stroke={ROLE_COLORS[d.tone.role]}
                strokeWidth={d.fret === 0 ? 2.2 : 0}
                className={d.tone.role === 'tonic' ? 'fb-tonic' : undefined}
              />
              <text x={xOf(d.fret)} y={yOf(d.string) + 3.4} textAnchor="middle" className={d.fret === 0 ? 'fb-label fb-label-open' : 'fb-label'} fontSize={label.length > 2 ? 7.5 : 9.5}>
                {label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
