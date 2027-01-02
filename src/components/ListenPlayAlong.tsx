import { press } from '../look';
import { useEffect, useMemo, useRef, useState } from 'react';
import { parseChord } from '../theory/chords';
import { fitTones, jobOf } from '../theory/jam';
import { keySignature, Key, transposeKey } from '../theory/keys';
import { beatAt, chordFor, keyOf, ListenAnalysis, octaveInto, quantizeLine, spanAt } from '../theory/listen';
import { JamPart, partTuneReach } from '../instruments/parts';
import { placeLine } from '../theory/melody';
import { HighwayEvent } from './highway';
import { drawSideRoad } from './sideRoad';
import { FingerStrip, PanelNotes, panelNotes } from './FingerStrip';
import { hasFingering } from './PartFingering';

export type PlaySource = 'melody' | 'bass' | 'chords';

interface Props {
  analysis: ListenAnalysis;
  /** The recording's clock, seconds. */
  time: () => number;
  part: JamPart;
  source: PlaySource;
  notation: 'staff' | 'boxes';
}

/** The line to play from a recording: the voted melody or bass line when the song was split into parts. */
export function lineFor(a: ListenAnalysis, source: PlaySource): number[][] | null {
  if (source === 'melody') return a.parts?.vocals ?? a.parts?.lead ?? (a.melody.length ? a.melody : null);
  if (source === 'bass') return a.parts?.bass ?? null;
  return null;
}

/**
 * Play along with a recording on your instrument: the melody, the bass line or the chord tones,
 * on the scrolling staff in the key your instrument reads, following the recording's own clock
 * (bars from the recording's beat grid), with fingerings beside it.
 */
export function ListenPlayAlong({ analysis: a, time, part, source, notation }: Props) {
  const fd = a.firstDownbeat;
  const built = useMemo(() => {
    const t = part.transpose;
    const writtenKey = (b: number): Key => transposeKey(keyOf(a.keys[spanAt(a.keys, b)] ?? a.keys[0]), t);
    // chords, as the part reads them
    const chords = a.chords
      .filter((c) => c.symbol !== 'N')
      .map((c) => {
        const k = keyOf(a.keys[spanAt(a.keys, c.startBeat)] ?? a.keys[0]);
        const symbol = chordFor(c.symbol, t, k);
        return { start: c.startBeat - fd, end: c.endBeat - fd, symbol, chord: parseChord(symbol), key: writtenKey(c.startBeat) };
      })
      .filter((c) => c.chord);
    const chordAt = (b: number) => chords[Math.max(0, chords.findIndex((c) => b >= c.start - 1e-6 && b < c.end - 1e-6))];
    const events: HighwayEvent[] = chords.map((c, i) => ({ key: `c${i}`, start: c.start, end: c.end, plan: { symbol: c.symbol, chord: c.chord!, voicing: { notes: [] }, bass: null } }));
    let low = part.low;
    let high = part.high;
    const line = lineFor(a, source);
    if (source !== 'chords' && line) {
      const grid = quantizeLine(line, a.beats);
      const shift = octaveInto(
        grid.map((n) => n.midi + t),
        part.low,
        part.high,
      );
      // never a note the instrument hasn't got
      const hard = partTuneReach(part).hard.map((x) => x + t) as [number, number];
      grid.forEach((n, k) => {
        const b = n.start - fd;
        const c = chordAt(b);
        if (!c?.chord) return;
        const [m] = placeLine([n], t + shift, hard).map((x) => x.midi);
        const job = jobOf(c.chord, c.key, m);
        events.push({ key: `n${k}`, start: b, end: b + n.beats, label: null, plan: { symbol: c.symbol, chord: c.chord, voicing: { notes: [{ midi: m, spec: job.spec, degree: job.degree, name: job.name }] }, bass: null } });
        low = Math.min(low, m - 2);
        high = Math.max(high, m + 2);
      });
    } else {
      // chord tones: each chord's notes in the comfortable lower middle of the instrument
      chords.forEach((c, i) => {
        const floor = part.low + 3;
        const notes = fitTones(c.chord!, c.key)
          .filter((f) => !f.soft)
          .map((f) => {
            let m = floor + ((((f.pc - floor) % 12) + 12) % 12);
            if (m > part.high) m -= 12;
            return { midi: m, spec: f.spec, degree: f.degree, name: f.name };
          })
          .sort((x, y) => x.midi - y.midi);
        events[i] = { ...events[i], plan: { ...events[i].plan, voicing: { notes } } };
      });
    }
    return { events: events.sort((x, y) => x.start - y.start), low, high, writtenKey };
  }, [a, part, source, fd]);

  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [strip, setStrip] = useState<PanelNotes | undefined>(undefined);
  useEffect(() => {
    let raf = 0;
    let lastTag = '';
    const draw = () => {
      const c = canvas.current;
      if (c) {
        const now = beatAt(a.beats, time()) - fd;
        const dpr = window.devicePixelRatio || 1;
        const W = c.clientWidth;
        const H = c.clientHeight;
        if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
          c.width = Math.round(W * dpr);
          c.height = Math.round(H * dpr);
        }
        const ctx = press(c.getContext('2d'));
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawSideRoad(ctx, W, H, {
            now,
            events: built.events,
            beatsPerBar: a.beatsPerBar,
            low: built.low,
            high: built.high,
            notation,
            keySig: keySignature(built.writtenKey(Math.max(0, now + fd))),
            marks: 'names',
            colour: 'job',
            chordNames: 'road',
          });
        }
        const pn = panelNotes(built.events, Math.max(0, now), built.low, built.high);
        const tag = `${pn.now?.midi}/${pn.next?.midi}/${pn.fit.map((f) => f.midi).join('.')}`;
        if (tag !== lastTag) {
          lastTag = tag;
          setStrip(pn);
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [built, notation, a, time, fd]);

  return (
    <div className="ls-play jr-body" style={{ ['--jr-hue' as string]: '262' }}>
      {hasFingering(part) && <FingerStrip part={part} notes={strip} tune={source !== 'chords'} />}
      <canvas ref={canvas} className="jr-canvas" />
    </div>
  );
}
