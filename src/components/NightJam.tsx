import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Note } from 'tonal';
import { CLARINET_HIGH, CLARINET_LOW, clarinetFingerings } from '../instruments/clarinetFingerings';
import { ClarinetReads, InstrumentDef } from '../instruments/defs';
import { analyseCadences } from '../theory/cadence';
import { Chart } from '../theory/chart';
import { boxPool, fitTones, FitTone, GRIP_STYLES, gripChoices, gripFret, GripStyle, jamChords, JamChord, jobOf, Material, MATERIALS, materialTones, nearestGrip, neckSpots, neckTour, placeOnNeck, triadShapes } from '../theory/jam';
import { Pace, PACES, PatternId, PATTERNS, PracticeChord, practiceLine } from '../theory/practice';
import { keyLabel, mod12, pretty, transposeKey } from '../theory/keys';
import { LineNote, noteAt } from '../theory/melody';
import { spellVoiced } from '../theory/voicings';
import { ClarinetDiagram } from './ClarinetDiagram';
import { drawFretRoad, FretEvent, FretNote } from './fretRoad';
import { chordColor, HighwayEvent, HighwayView, jobColor, RoadNote } from './highway';
import { NightViewPanel } from './NightViewPanel';
import { Pick } from './Pick';
import { SheetMusic } from './SheetMusic';
import { drawSideRoad } from './sideRoad';

/** What comes down the road. */
export type JamPlay = 'free' | 'run' | 'tune' | 'grips';
export interface JamSettings {
  play: JamPlay;
  /** Which notes of each chord to work on. */
  material: Material;
  /** Fretted instruments: stay in one position, or use the whole neck. */
  where: 'position' | 'neck';
  /** Lowest fret of the position (0 = open position). */
  position: number;
  /** Triads: index of the lowest of the three strings they are played on. */
  stringSet: number;
  /** Which practice pattern a run plays, and how fast its notes go. */
  pattern: PatternId;
  pace: Pace;
  /** Guitar: which family of chord shapes the grips use, and how they move. */
  grip: GripStyle;
  gripMotion: 'smooth' | 'climb';
  /** Guitar and bass: notes fly towards the neck, or scroll sideways as tab. */
  layout: 'highway' | 'tab';
  /** Clarinet: show the fingering panel. */
  fingerings: boolean;
  /** Clarinet: notes as bars in lanes, or as noteheads on a staff. */
  notation: 'boxes' | 'staff';
  /** Play the tune: the band plays the written line too, so you can hear whether you match it. */
  hear: boolean;
  /** Clarinet: the notes come to you, or they are laid out as lines of sheet music with a line moving along them. */
  motion: 'scroll' | 'sheet';
}
export const DEFAULT_JAM: JamSettings = {
  play: 'free',
  material: 'arpeggio',
  where: 'position',
  position: 5,
  stringSet: 3,
  pattern: 'upDown',
  pace: 'eighth',
  grip: 'shells',
  gripMotion: 'smooth',
  layout: 'tab',
  fingerings: true,
  notation: 'boxes',
  hear: true,
  motion: 'scroll',
};

interface Props {
  chart: Chart;
  def: InstrumentDef;
  /** The tune or exercise line, in concert pitch. */
  line: LineNote[];
  getBeat: () => number;
  playing: boolean;
  countIn: number | null;
  tempo: number;
  jam: JamSettings;
  /** Clarinet: which register the notes are drawn from. */
  registerId: string;
  view: HighwayView;
  onTogglePlay: () => void;
  /** Stop and go back to the top. */
  onStop: () => void;
  /** Feel, chords and who plays, shown in a panel. */
  bandMenu?: ReactNode;
  onTempo: (bpm: number) => void;
  onJam: (patch: Partial<JamSettings>) => void;
  onRegister: (id: string) => void;
  onView: (v: HighwayView) => void;
  onExit: () => void;
  /** Song, key, tempo, loop and reharmonise controls, shown in a panel. */
  songMenu?: ReactNode;
  /** Clarinet: read B♭ parts, or read concert pitch (fingerings follow). */
  reads?: ClarinetReads;
  onReads?: (reads: ClarinetReads) => void;
  /** Start from this bar (tapping a bar of the sheet music). */
  onPickBar?: (bar: number) => void;
  /** Graded sight-reading pieces to choose from, and the one loaded now (if any). */
  sight?: {
    pieces: { id: string; level: number; title: string; focus: string }[];
    levels: Record<number, string>;
    currentId?: string;
    onPick: (id: string) => void;
  };
}

const LOOKAHEAD = 14;
const POSITIONS = [0, 2, 3, 5, 7, 8, 10];
const ordinal = (n: number) => (n === 0 ? 'Open position' : `${n}${n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'} position`);
const INVERSIONS = ['root position', '1st inversion', '2nd inversion'];

/**
 * The night road for clarinet, guitar and bass, built for learning what to
 * improvise with. You choose what to work on (arpeggios, triads or scales) and
 * what comes down the road: nothing but the map of notes that fit each chord
 * ("free jam"), a run up and down through them, the tune, or (guitar) chord
 * grips. Everything is in the pitch the player reads.
 */
export function NightJam(p: Props) {
  const { chart, def, view, jam } = p;
  const fretted = def.view === 'fretboard';
  // A clarinet read in concert pitch: notes are named as read, fingered a whole step higher.
  const shift = def.fingerShift ?? 0;
  const lowest = CLARINET_LOW - shift;
  const highest = CLARINET_HIGH - shift;
  const strings = useMemo(() => def.strings ?? [], [def]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const total = chart.bars.length * chart.beatsPerBar;
  const [viewOpen, setViewOpen] = useState(false);
  const [songOpen, setSongOpen] = useState(false);
  const [sightOpen, setSightOpen] = useState(false);
  const [bandOpen, setBandOpen] = useState(false);
  const [sheetAt, setSheetAt] = useState({ note: -1, bar: 0 });
  const [vw, setVw] = useState(() => window.innerWidth);
  const [vh, setVh] = useState(() => window.innerHeight);
  useEffect(() => {
    const onSize = () => {
      setVw(window.innerWidth);
      setVh(window.innerHeight);
    };
    window.addEventListener('resize', onSize);
    return () => window.removeEventListener('resize', onSize);
  }, []);
  const [hud, setHud] = useState<{
    cur: JamChord | null;
    next: JamChord | null;
  }>({ cur: null, next: null });
  const [nowNote, setNowNote] = useState<{
    now: number | null;
    next: number | null;
  }>({ now: null, next: null });

  const chords = useMemo(() => jamChords(chart, def), [chart, def]);
  const analysis = useMemo(() => analyseCadences(chart), [chart]);
  const register = def.registers.find((r) => r.id === p.registerId) ?? def.registers[0];
  const play: JamPlay = jam.play === 'grips' && def.id !== 'guitar' ? 'free' : jam.play;
  const material = jam.material;
  const stringSet = Math.max(0, Math.min(strings.length - 3, jam.stringSet));

  // One time round the tune, as road events. The frame loop repeats these for each pass.
  const built = useMemo(() => {
    const keys: HighwayEvent[] = [];
    const frets: FretEvent[] = [];
    let range = { low: register.low, high: register.high };
    let maxFret = 12;
    if (!chords.length) return { keys, frets, range, maxFret };
    const chordAt = (beat: number) => chords.findIndex((c) => beat >= c.start - 1e-6 && beat < c.start + c.beats - 1e-6);
    const id = (c: JamChord) => `${c.bar}:${c.span}`;
    const tonesOf = chords.map((c) => materialTones(c.chord, c.key, material));
    const allTones = chords.map((c) => fitTones(c.chord, c.key));
    const noteLen = PACES.find((x) => x.id === jam.pace)?.beats ?? 0.5;
    const toneAt = (i: number, midi: number): FitTone => tonesOf[i].find((t) => t.pc === mod12(midi)) ?? jobOf(chords[i].chord, chords[i].key, midi);

    if (fretted) {
      const whole = jam.where === 'neck';
      maxFret = whole || (play === 'grips' && jam.grip.startsWith('drop2')) ? 15 : Math.max(12, jam.position + 5);
      const fixed: [number, number] = [jam.position, jam.position + 4];
      const tour = neckTour(chords.length);
      // the stretch of neck each chord is played on
      const boxes = chords.map((_, i): [number, number] | null => (!whole ? fixed : play === 'run' ? [tour[i], tour[i] + 4] : null));
      const note = (s: { string: number; fret: number }, t: FitTone): FretNote => ({
        string: s.string,
        fret: s.fret,
        spec: t.spec,
        degree: t.degree,
        name: t.name,
        soft: t.soft,
      });
      const maps = chords.map((c, i) => {
        const [lo, hi] = boxes[i] ?? [0, maxFret];
        if (material === 'triad') {
          let shapes = triadShapes(c.chord, c.key, strings, stringSet, maxFret);
          if (boxes[i]) {
            const inBox = shapes.filter((sh) => sh.spots.every((s) => s.fret >= lo - 1 && s.fret <= hi + 1));
            shapes = inBox.length ? inBox : shapes.slice(0, 1);
          }
          return {
            dots: shapes.flatMap((sh) => sh.spots.map((s) => note(s, s.tone))),
            shapes: shapes.map((sh) => ({
              label: INVERSIONS[sh.inversion],
              notes: sh.spots.map((s) => note(s, s.tone)),
            })),
          };
        }
        const dots: FretNote[] = [];
        for (const t of tonesOf[i]) for (const s of neckSpots(t.pc, strings, lo, hi)) dots.push(note(s, t));
        return { dots, shapes: undefined };
      });
      let hand = jam.position;
      chords.forEach((c, i) => {
        const base = {
          key: id(c),
          start: c.start,
          end: c.start + c.beats,
          symbol: c.symbol,
          rootPc: c.chord.rootPc,
          label: c.symbol,
          box: boxes[i],
        };
        if (play === 'grips') {
          const grips = gripChoices(c.chord, jam.grip, strings, maxFret);
          const asNotes = (g: { notes: { string: number; fret: number; midi: number; spec: FretNote['spec']; degree: string }[] }): FretNote[] =>
            g.notes.map((n) => ({ string: n.string, fret: n.fret, spec: n.spec, degree: n.degree, name: pretty(spellVoiced(c.chord, n)) }));
          const climb = jam.gripMotion === 'climb' && grips.length > 1 ? grips.slice(0, Math.max(1, Math.min(4, Math.floor(c.beats)))) : [];
          if (climb.length > 1) {
            // inversions up the neck: the chord's time is shared between its shapes, lowest first
            frets.push({ ...base, box: null, notes: [] });
            climb.forEach((g, k) => {
              const len = c.beats / climb.length;
              frets.push({ ...base, key: `${id(c)}g${k}`, start: c.start + k * len, end: c.start + (k + 1) * len, label: null, box: null, notes: asNotes(g), shapes: [{ label: g.label, notes: asNotes(g) }] });
            });
            hand = gripFret(climb[climb.length - 1]);
          } else {
            const g = nearestGrip(grips, hand);
            if (g) hand = gripFret(g);
            frets.push({ ...base, box: null, notes: g ? asNotes(g) : [], shapes: g && g.label.includes('inversion') ? [{ label: g.label, notes: asNotes(g) }] : undefined });
          }
        } else if (play === 'free') {
          // The whole map arrives when it is small enough to read as a shape; on the whole neck, just the roots.
          const hard = maps[i].dots.filter((d) => !d.soft);
          let coming = boxes[i] || material === 'triad' ? hard : hard.filter((d) => d.spec === '1');
          // Tab can only show one fret per string at a time, so for triads it suggests a single shape:
          // the one nearest the last, which is how triads are voice-led through changes.
          const shapes = maps[i].shapes;
          if (jam.layout === 'tab' && material === 'triad' && shapes?.length) {
            const mean = (ns: FretNote[]) => ns.reduce((a, n) => a + n.fret, 0) / ns.length;
            const pick = shapes.reduce((best, sh) => (Math.abs(mean(sh.notes) - hand) < Math.abs(mean(best.notes) - hand) ? sh : best));
            hand = mean(pick.notes);
            coming = pick.notes;
          }
          frets.push({
            ...base,
            notes: coming,
            dots: maps[i].dots,
            shapes: maps[i].shapes,
          });
        } else
          frets.push({
            ...base,
            notes: [],
            dots: maps[i].dots.map((d) => ({ ...d, soft: true })),
            shapes: maps[i].shapes,
          });
      });
      if (play === 'run') {
        const range = (i: number) => boxes[i] ?? fixed;
        const spots = chords.map((_, i) => boxPool(allTones[i].map((t) => t.pc), strings, range(i)[0], range(i)[1]));
        const inPool = (i: number, pcs: number[]) => spots[i].filter((sp) => pcs.includes(mod12(sp.midi))).map((sp) => sp.midi);
        const practice: PracticeChord[] = chords.map((c, i) => ({
          start: c.start,
          beats: c.beats,
          rootPc: c.chord.rootPc,
          pool: inPool(i, tonesOf[i].map((t) => t.pc)),
          chordPool: inPool(i, allTones[i].filter((t) => !t.soft).map((t) => t.pc)),
          scalePool: spots[i].map((sp) => sp.midi),
        }));
        practiceLine(practice, jam.pattern, noteLen).forEach((n, k) => {
          const c = chords[n.chord];
          // notes outside the box (a chromatic approach note, say) go wherever is nearest
          const sp = spots[n.chord].find((x) => x.midi === n.midi) ?? placeOnNeck(n.midi, strings, range(n.chord)[0], range(n.chord)[1], maxFret);
          frets.push({ key: `r${k}`, start: n.start, end: n.start + n.beats, symbol: c.symbol, rootPc: c.chord.rootPc, label: null, box: boxes[n.chord], notes: [{ ...note(sp, toneAt(n.chord, sp.midi)), soft: false }] });
        });
      }
      if (play === 'tune') {
        p.line.forEach((n, k) => {
          const i = Math.max(0, chordAt(n.start));
          const s = placeOnNeck(n.midi, strings, fixed[0], fixed[1], maxFret);
          frets.push({
            key: `n${k}`,
            start: n.start,
            end: n.start + n.beats,
            symbol: chords[i].symbol,
            rootPc: chords[i].chord.rootPc,
            label: null,
            box: whole ? null : fixed,
            notes: [
              {
                ...note(s, jobOf(chords[i].chord, chords[i].key, s.midi)),
                soft: false,
              },
            ],
          });
        });
      }
    } else {
      const inRange = (i: number) => {
        const out: (RoadNote & { soft: boolean })[] = [];
        for (let m = register.low; m <= register.high; m++) {
          const t = tonesOf[i].find((x) => x.pc === mod12(m));
          if (t)
            out.push({
              midi: m,
              spec: t.spec,
              degree: t.degree,
              name: t.name,
              soft: t.soft,
            });
        }
        return out;
      };
      const fits = chords.map((_, i) => inRange(i));
      const plan = (c: JamChord, notes: RoadNote[]) => ({
        symbol: c.symbol,
        chord: c.chord,
        voicing: { notes },
        bass: null,
      });
      chords.forEach((c, i) => {
        const hard = fits[i].filter((f) => !f.soft);
        const base = { key: id(c), start: c.start, end: c.start + c.beats };
        if (play === 'free')
          keys.push({
            ...base,
            plan: plan(c, hard),
            soft: fits[i].filter((f) => f.soft),
          });
        else
          keys.push({
            ...base,
            plan: plan(c, []),
            soft: play === 'run' ? fits[i] : hard,
          });
      });
      if (play === 'run') {
        const inReach = (pcs: number[]) => {
          const out: number[] = [];
          for (let m = register.low; m <= register.high; m++) if (pcs.includes(mod12(m))) out.push(m);
          return out;
        };
        const practice: PracticeChord[] = chords.map((c, i) => ({
          start: c.start,
          beats: c.beats,
          rootPc: c.chord.rootPc,
          pool: fits[i].map((x) => x.midi),
          chordPool: inReach(allTones[i].filter((t) => !t.soft).map((t) => t.pc)),
          scalePool: inReach(allTones[i].map((t) => t.pc)),
        }));
        practiceLine(practice, jam.pattern, noteLen).forEach((n, k) => {
          const c = chords[n.chord];
          const m = Math.max(lowest, Math.min(highest, n.midi));
          const t = toneAt(n.chord, m);
          keys.push({ key: `r${k}`, start: n.start, end: n.start + n.beats, label: null, plan: plan(c, [{ midi: m, spec: t.spec, degree: t.degree, name: t.name }]) });
        });
      }
      if (play === 'tune') {
        let lo = Infinity;
        let hi = -Infinity;
        p.line.forEach((n, k) => {
          const i = Math.max(0, chordAt(n.start));
          let m = n.midi + def.transpose;
          while (m < lowest) m += 12;
          while (m > highest) m -= 12;
          lo = Math.min(lo, m);
          hi = Math.max(hi, m);
          const job = jobOf(chords[i].chord, chords[i].key, m);
          keys.push({
            key: `n${k}`,
            start: n.start,
            end: n.start + n.beats,
            label: null,
            plan: plan(chords[i], [{ midi: m, spec: job.spec, degree: job.degree, name: job.name }]),
          });
        });
        // show the stretch of the instrument the tune uses, with a little room either side
        if (lo !== Infinity) {
          const pad = Math.max(1, Math.ceil((14 - (hi - lo)) / 2));
          range = {
            low: Math.max(lowest, lo - pad),
            high: Math.min(highest, hi + pad),
          };
        }
      }
    }
    return { keys, frets, range, maxFret };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chords, play, material, jam.where, jam.position, jam.layout, jam.pattern, jam.pace, jam.grip, jam.gripMotion, stringSet, register, p.line, fretted, strings]);

  const tuning = useMemo(() => strings.map((m) => pretty(Note.pitchClass(Note.fromMidi(m)))), [strings]);
  // The line being played, as sheet music needs it (concert pitch): the tune, or the practice pattern.
  const sheetLine: LineNote[] = useMemo(
    () =>
      fretted
        ? []
        : built.keys
            .filter((e) => e.label === null && e.plan.voicing.notes.length === 1)
            .map((e) => ({ start: e.start, beats: e.end - e.start, midi: e.plan.voicing.notes[0].midi - def.transpose }))
            .sort((x, y) => x.start - y.start),
    [built, fretted, def.transpose],
  );
  const sheet = !fretted && jam.motion === 'sheet' && sheetLine.length > 0;
  const live = useRef({
    getBeat: p.getBeat,
    built,
    total,
    bpb: chart.beatsPerBar,
    view,
    chords,
    fretted,
    tuning,
    notation: jam.notation,
    layout: jam.layout,
    shift,
    sheetLine,
  });
  live.current = {
    getBeat: p.getBeat,
    built,
    total,
    bpb: chart.beatsPerBar,
    view,
    chords,
    fretted,
    tuning,
    notation: jam.notation,
    layout: jam.layout,
    shift,
    sheetLine,
  };

  useEffect(() => {
    let raf = 0;
    let lastKey = '';
    let lastNote = '';
    let lastSheet = '';
    const frame = () => {
      const cv = canvas.current;
      const s = live.current;
      if (cv) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const W = cv.clientWidth;
        const H = cv.clientHeight;
        if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
          cv.width = Math.round(W * dpr);
          cv.height = Math.round(H * dpr);
        }
        const now = s.getBeat();
        const pass = Math.floor(Math.max(0, now) / s.total);
        const ctx = cv.getContext('2d');
        let sounding: { now: number | null; next: number | null } = {
          now: null,
          next: null,
        };
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const v = s.view;
          if (s.fretted) {
            const events: FretEvent[] = [];
            for (let k = pass; k * s.total < now + LOOKAHEAD; k++)
              for (const e of s.built.frets)
                events.push({
                  ...e,
                  key: `${k}:${e.key}`,
                  start: e.start + k * s.total,
                  end: e.end + k * s.total,
                });
            if (W > 0 && H > 0)
              drawFretRoad(ctx, W, H, {
              now,
              events,
              beatsPerBar: s.bpb,
              tuning: s.tuning,
              maxFret: s.built.maxFret,
              lookahead: LOOKAHEAD,
              marks: v.marks,
              colour: v.colour,
              chordNames: v.chordNames,
              layout: s.layout,
            });
          } else {
            const events: HighwayEvent[] = [];
            // a page can begin before the top of this time round, so keep the round before as well
            for (let k = Math.max(0, pass - 1); k * s.total < now + LOOKAHEAD; k++)
              for (const e of s.built.keys)
                events.push({
                  ...e,
                  key: `${k}:${e.key}`,
                  start: e.start + k * s.total,
                  end: e.end + k * s.total,
                });
            if (W > 0 && H > 0)
              drawSideRoad(ctx, W, H, {
              now,
              events,
              beatsPerBar: s.bpb,
              low: s.built.range.low,
              high: s.built.range.high,
              notation: s.notation,
              marks: v.marks,
              colour: v.colour,
              chordNames: v.chordNames,
              marker: { above: 70 - s.shift, label: 'the break' },
            });
            const single = events.find((e) => e.label === null && e.start <= now && e.end > now);
            const after = events.filter((e) => e.label === null && e.start > now).sort((a, b) => a.start - b.start)[0];
            sounding = {
              now: single ? single.plan.voicing.notes[0].midi : null,
              next: after ? after.plan.voicing.notes[0].midi : null,
            };
          }
        }
        if (`${sounding.now}:${sounding.next}` !== lastNote) {
          lastNote = `${sounding.now}:${sounding.next}`;
          setNowNote(sounding);
        }
        const local = ((now % s.total) + s.total) % s.total;
        // where the sheet music is: the bar, and which of its notes is sounding
        const at = { note: now < 0 || !s.sheetLine.length ? -1 : noteAt(s.sheetLine, now, s.total), bar: now < 0 ? 0 : Math.min(Math.floor(local / s.bpb + 1e-6), Math.ceil(s.total / s.bpb) - 1) };
        if (`${at.note}:${at.bar}` !== lastSheet) {
          lastSheet = `${at.note}:${at.bar}`;
          setSheetAt(at);
        }
        const i = now < 0 ? -1 : s.chords.findIndex((c) => local >= c.start - 1e-6 && local < c.start + c.beats - 1e-6);
        const key = `${i}:${s.chords.length}`;
        if (key !== lastKey) {
          lastKey = key;
          setHud({
            cur: i >= 0 ? s.chords[i] : null,
            next: s.chords.length ? s.chords[(i + 1) % s.chords.length] : null,
          });
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.fullscreenElement && p.onExit();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { cur, next } = hud;
  const info = cur ? analysis[cur.bar]?.[cur.span] : null;
  const byJob = view.colour === 'job';
  const nameColor = (rootPc: number, light: number) => (byJob ? '#f1efff' : chordColor(rootPc, 1, light));
  // Cadences are found in concert pitch; name their key the way this instrument reads it.
  const inWrittenKey = (label: string) =>
    def.transpose % 12 === 0
      ? label
      : label.replace(/ in ([A-G][♭♯b#]?) (major|minor)/, (_, tonic: string, mode: 'major' | 'minor') => ` in ${keyLabel(transposeKey({ tonic: tonic.replace('♭', 'b').replace('♯', '#'), mode }, def.transpose))}`)
      .replace(/ heading for ([A-G][♭♯b#]?)$/, (_, tonic: string) => ` heading for ${pretty(transposeKey({ tonic: tonic.replace('♭', 'b').replace('♯', '#'), mode: 'major' }, def.transpose).tonic)}`);
  const tones = cur ? materialTones(cur.chord, cur.key, material).filter((t) => !t.soft) : [];
  // Clarinet: what the fingering panel shows. One note at a time when a line is being played, otherwise the chord's notes.
  const single = !fretted && play !== 'free';
  const toneOf = (midi: number): FitTone | null => (cur ? jobOf(cur.chord, cur.key, midi) : null);
  const chordNotes: [number, FitTone][] = [];
  if (!fretted && cur && !single) for (let m = built.range.low; m <= built.range.high; m++) for (const t of tones) if (t.pc === mod12(m)) chordNotes.push([m, t]);
  const showSide = !fretted && jam.fingerings;
  // The floating Now / Next cards only suit the highway; the sideways layouts carry chord names along their top edge.
  const cards = fretted && jam.layout !== 'tab';
  const usesMaterial = play === 'free' || play === 'run';
  // One line saying what the current choice is and why it is worth doing.
  const patternNow = PATTERNS.find((x) => x.id === jam.pattern);
  // Sight-reading: the piece on the stand, and the ones either side of it.
  const sightAt = p.sight ? p.sight.pieces.findIndex((x) => x.id === p.sight!.currentId) : -1;
  const sightPiece = p.sight && sightAt >= 0 ? p.sight.pieces[sightAt] : null;
  const sightNow = play === 'tune' ? sightPiece : null;
  const sightStep = (d: number) => {
    const to = p.sight?.pieces[sightAt + d];
    if (to) p.sight!.onPick(to.id);
  };
  const gripNow = GRIP_STYLES.find((x) => x.id === jam.grip);
  const hint: [string, string] | null =
    play === 'run' && patternNow
      ? [`Level ${patternNow.level} · ${patternNow.label}.`, patternNow.about]
      : play === 'grips' && gripNow
        ? [`Level ${gripNow.level} · ${gripNow.label}.`, gripNow.about + (jam.gripMotion === 'climb' && jam.grip.startsWith('drop2') ? ' Each chord climbs through its shapes.' : '')]
        : play === 'free'
          ? [`${MATERIALS.find((m) => m.id === material)?.label}.`, MATERIALS.find((m) => m.id === material)?.hint ?? '']
          : sightNow
            ? [`Level ${sightNow.level} · ${sightNow.title}.`, sightNow.focus]
            : null;
  const plays: [JamPlay, string][] = [
    ['free', 'Free jam: show what fits'],
    ['run', `Run the ${material === 'scale' ? 'scales' : material === 'triad' ? 'triads' : 'arpeggios'} up and down`],
    ['tune', 'Play the tune'],
    ...(def.id === 'guitar' ? ([['grips', 'Chord grips']] as [JamPlay, string][]) : []),
  ];
  const tint = (t: FitTone) => (byJob ? jobColor(t.spec) : cur ? chordColor(cur.chord.rootPc, 1, 66) : '#fff');

  return (
    <div className="night">
      <div className="night-bar">
        <button className={`night-play${p.playing ? ' on' : ''}`} onClick={p.onTogglePlay} aria-label={p.playing ? 'Pause' : 'Play'} title={p.playing ? 'Pause: carry on from this bar' : 'Play'}>
          {p.playing ? '❚❚' : '▶'}
        </button>
        <button className="night-stop" onClick={p.onStop} aria-label="Stop and go back to the start" title="Stop and go back to the start">
          ■
        </button>
        <div className="night-tempo">
          <button onClick={() => p.onTempo(Math.max(30, p.tempo - 4))} aria-label="Slower">
            −
          </button>
          <b>{p.tempo}</b>
          <button onClick={() => p.onTempo(Math.min(320, p.tempo + 4))} aria-label="Faster">
            +
          </button>
        </div>
        <Pick value={play} onChange={(e) => p.onJam({ play: e.target.value as JamPlay })} aria-label="What comes down the road">
          {plays.map(([id, label]) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </Pick>
        {usesMaterial && (
          <div className="night-seg" role="group" aria-label="What to work on">
            {MATERIALS.map((m) => (
              <button key={m.id} className={material === m.id ? 'on' : ''} onClick={() => p.onJam({ material: m.id })} title={m.hint}>
                {m.label}
              </button>
            ))}
          </div>
        )}
        {fretted && play !== 'grips' && (
          <Pick
            value={jam.where === 'neck' ? 'neck' : String(jam.position)}
            onChange={(e) =>
              e.target.value === 'neck'
                ? p.onJam({ where: 'neck' })
                : p.onJam({
                    where: 'position',
                    position: Number(e.target.value),
                  })
            }
            aria-label="Where on the neck"
          >
            <option value="neck">{play === 'run' ? 'Up and down the neck' : 'Whole neck'}</option>
            {POSITIONS.map((f) => (
              <option key={f} value={f}>
                {ordinal(f)}
              </option>
            ))}
          </Pick>
        )}
        {fretted && usesMaterial && material === 'triad' && strings.length > 3 && (
          <Pick value={stringSet} onChange={(e) => p.onJam({ stringSet: Number(e.target.value) })} aria-label="Which three strings" title="Triads are learned three strings at a time">
            {Array.from({ length: strings.length - 2 }, (_, k) => strings.length - 3 - k).map((low) => (
              <option key={low} value={low}>
                Strings {tuning[low + 2]}–{tuning[low + 1]}–{tuning[low]}
              </option>
            ))}
          </Pick>
        )}
        {!fretted && play !== 'tune' && (
          <Pick value={register.id} onChange={(e) => p.onRegister(e.target.value)} aria-label="Register">
            {def.registers.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </Pick>
        )}
        {fretted && (
          <div className="night-seg" role="group" aria-label="Layout">
            <button className={jam.layout === 'tab' ? 'on' : ''} onClick={() => p.onJam({ layout: 'tab' })} title="Strings run sideways; notes scroll along them with their fret numbers">
              Tab
            </button>
            <button className={jam.layout === 'highway' ? 'on' : ''} onClick={() => p.onJam({ layout: 'highway' })} title="Frets are lanes; notes fly towards the neck">
              Highway
            </button>
          </div>
        )}
        {!fretted && (
          <div className="night-seg" role="group" aria-label="How notes are drawn">
            <button className={jam.notation === 'boxes' ? 'on' : ''} onClick={() => p.onJam({ notation: 'boxes' })}>
              Boxes
            </button>
            <button className={jam.notation === 'staff' ? 'on' : ''} onClick={() => p.onJam({ notation: 'staff' })}>
              Staff
            </button>
          </div>
        )}
        {!fretted && p.onReads && (
          <div className="night-seg" role="group" aria-label="How you read the clarinet">
            <button className={p.reads !== 'c' ? 'on' : ''} onClick={() => p.onReads!('bb')} title="Read B♭ clarinet parts: the notes are written a whole step above what sounds">
              Read B♭
            </button>
            <button className={p.reads === 'c' ? 'on' : ''} onClick={() => p.onReads!('c')} title="Read concert pitch, like a guitar or piano chart. Every note shows the fingering that makes it sound.">
              Read C
            </button>
          </div>
        )}
        {!fretted && (
          <div className="night-seg" role="group" aria-label="What moves">
            <button className={jam.motion === 'scroll' ? 'on' : ''} onClick={() => p.onJam({ motion: 'scroll' })} title="The notes come to you">
              Scroll
            </button>
            <button className={jam.motion === 'sheet' ? 'on' : ''} onClick={() => p.onJam({ motion: 'sheet' })} title="Real sheet music, laid out in lines, with a line that moves along it. For the tune and for the practice patterns.">
              Sheet
            </button>
          </div>
        )}
        {!fretted && (
          <label className={`night-check jam-check${jam.fingerings ? ' on' : ''}`}>
            <input type="checkbox" checked={jam.fingerings} onChange={() => p.onJam({ fingerings: !jam.fingerings })} /> Fingerings
          </label>
        )}
        {play === 'run' && (
          <Pick value={jam.pattern} onChange={(e) => p.onJam({ pattern: e.target.value as PatternId })} aria-label="Practice pattern" title="How the notes are run through each chord">
            {[1, 2, 3, 4, 5].map((level) => (
              <optgroup key={level} label={`Level ${level}`}>
                {PATTERNS.filter((x) => x.level === level).map((x) => (
                  <option key={x.id} value={x.id}>
                    {'●'.repeat(x.level)}
                    {'○'.repeat(5 - x.level)} {x.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </Pick>
        )}
        {play === 'run' && jam.pattern !== 'guide' && (
          <div className="night-seg" role="group" aria-label="How fast the notes go">
            {PACES.map((x) => (
              <button key={x.id} className={jam.pace === x.id ? 'on' : ''} onClick={() => p.onJam({ pace: x.id })}>
                {x.label}
              </button>
            ))}
          </div>
        )}
        {play === 'grips' && (
          <Pick value={jam.grip} onChange={(e) => p.onJam({ grip: e.target.value as GripStyle })} aria-label="Kind of chord shape">
            {GRIP_STYLES.map((x) => (
              <option key={x.id} value={x.id}>
                {'●'.repeat(x.level)}
                {'○'.repeat(5 - x.level)} {x.label}
              </option>
            ))}
          </Pick>
        )}
        {play === 'grips' && jam.grip.startsWith('drop2') && (
          <Pick value={jam.gripMotion} onChange={(e) => p.onJam({ gripMotion: e.target.value as 'smooth' | 'climb' })} aria-label="How the shapes move">
            <option value="smooth">Nearest shape (comping)</option>
            <option value="climb">Climb the inversions</option>
          </Pick>
        )}
        {play === 'tune' && (
          <label className={`night-check jam-check${jam.hear ? ' on' : ''}`} title="The band plays the tune along with you, so you can hear whether you match it">
            <input type="checkbox" checked={jam.hear} onChange={() => p.onJam({ hear: !jam.hear })} /> Hear it
          </label>
        )}
        {p.sight && (
          <button
            className={`night-btn night-sight-btn${sightOpen ? ' on' : ''}`}
            onClick={() => {
              setSightOpen((x) => !x);
              setSongOpen(false);
              setViewOpen(false);
              setBandOpen(false);
            }}
            aria-expanded={sightOpen}
            title="Short graded pieces to read, each with a backing track"
          >
            ♫ Sight-read
          </button>
        )}
        {p.bandMenu && (
          <button
            className={`night-btn night-band-btn${bandOpen ? ' on' : ''}`}
            onClick={() => {
              setBandOpen((x) => !x);
              setSightOpen(false);
              setSongOpen(false);
              setViewOpen(false);
            }}
            aria-expanded={bandOpen}
            title="How the band plays: feel, jazzier chords, who plays. Changes while it plays."
          >
            ♬ Band
          </button>
        )}
        {p.songMenu && (
          <button className={`night-btn night-song-btn${songOpen ? ' on' : ''}`} onClick={() => setSongOpen((x) => !x)} aria-expanded={songOpen} title="Choose a song, change key or tempo, loop a section, reharmonise">
            ♪ Song
          </button>
        )}
        <button className={`night-btn night-view-btn${viewOpen ? ' on' : ''}`} onClick={() => setViewOpen((x) => !x)} aria-expanded={viewOpen} title="Change how the road and its notes look">
          ◐ View
        </button>
        {byJob && fretted && !cards && (
          <span className="night-key">
            {(
              [
                ['1', 'root'],
                ['3', '3rd · 7th'],
                ['5', '5th'],
                ['9', '9'],
                ['11', '11'],
                ['13', '13'],
              ] as const
            ).map(([spec, label]) => (
              <span key={spec}>
                <i style={{ background: jobColor(spec) }} /> {label}
              </span>
            ))}
          </span>
        )}
        <span className="night-title">
          {chart.title}
          {def.transposingLabel ? ` · written ${def.transposingLabel}` : shift ? ' · read in C' : ''}
        </span>
        <button className="night-btn night-exit" onClick={p.onExit}>
          ✕ Exit
        </button>
      </div>

      {(hint || sightPiece) && (
        <div className={`jam-hint${sightPiece ? ' jam-hint-sight' : ''}`}>
          <span>
            {sightPiece && !sightNow && <b>{sightPiece.title}. </b>}
            {hint && (
              <>
                <b>{hint[0]}</b> {hint[1]}
              </>
            )}
          </span>
          {sightPiece && (
            <span className="jam-steps">
              <span className="night-seg" role="group" aria-label="Read the tune or improvise over it">
                <button className={play === 'tune' ? 'on' : ''} onClick={() => p.onJam({ play: 'tune', notation: 'staff' })} title="The written tune, to read">
                  Read it
                </button>
                <button className={play !== 'tune' ? 'on' : ''} onClick={() => p.onJam({ play: 'free', notation: 'boxes' })} title="Same tune and band, but the road shows the notes that fit each chord, to improvise with">
                  Riff on it
                </button>
              </span>
              <button onClick={() => sightStep(-1)} disabled={sightAt <= 0} aria-label="Previous piece">
                ◂ Back
              </button>
              <i>
                {sightAt + 1} of {p.sight!.pieces.length}
              </i>
              <button onClick={() => sightStep(1)} disabled={sightAt >= p.sight!.pieces.length - 1} aria-label="Next piece">
                Next ▸
              </button>
            </span>
          )}
        </div>
      )}
      <div className={`night-stage${fretted ? '' : ' jam-stage'}`}>
        {showSide && (
          <div className={`jam-side${sheet ? ' with-sheet' : ''}`} aria-label="Fingerings">
            {single ? (
              <>
                {(
                  [
                    ['Play now', nowNote.now, 'big'],
                    ['Next', nowNote.next, 'small'],
                  ] as const
                ).map(([label, midi, size]) => {
                  const t = midi !== null ? toneOf(midi) : null;
                  const f = midi !== null ? clarinetFingerings(midi + shift)[0] : null;
                  return (
                    <div key={label} className={`jam-finger ${size}`}>
                      <span className="nh-label">{label}</span>
                      {t && (
                        <div className="jf-name">
                          <b>{t.name}</b>
                          <i style={{ background: tint(t) }}>{t.degree}</i>
                        </div>
                      )}
                      {f && <ClarinetDiagram fingering={f} width={size === 'big' ? (vh < 860 ? 96 : 124) : vh < 860 ? 54 : 62} />}
                    </div>
                  );
                })}
              </>
            ) : (
              <div className="jam-grid">
                {chordNotes.slice(0, 9).map(([midi, t]) => {
                  const f = clarinetFingerings(midi + shift)[0];
                  return (
                    <div key={midi} className="jam-finger tiny">
                      <div className="jf-name">
                        <b>{t.name}</b>
                        <i style={{ background: tint(t) }}>{t.degree}</i>
                      </div>
                      {f && <ClarinetDiagram fingering={f} width={chordNotes.length > 6 ? 46 : 58} />}
                    </div>
                  );
                })}
              </div>
            )}
            {byJob && (
              <div className="jam-key">
                {(
                  [
                    ['1', 'root'],
                    ['3', '3rd · 7th'],
                    ['5', '5th'],
                    ['9', '9'],
                    ['11', '11'],
                    ['13', '13'],
                  ] as const
                ).map(([spec, label]) => (
                  <span key={spec}>
                    <i style={{ background: jobColor(spec) }} /> {label}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
        <div className="jam-road">
          <canvas ref={canvas} className="night-canvas" style={sheet ? { display: 'none' } : undefined} />
          {sheet && (
            <div className="night-sheet">
              <SheetMusic chart={chart} line={sheetLine} def={def} names={view.marks === 'names' || view.marks === 'both'} active={sheetAt.note} bar={Math.min(sheetAt.bar, chart.bars.length - 1)} follow="top" lineCursor scale={vw < 700 ? 0.82 : 1.5} onPickBar={p.onPickBar ?? (() => undefined)} />
            </div>
          )}
          {songOpen && p.songMenu && (
            <div className="night-view night-song" role="dialog" aria-label="Song options">
              <div className="nv-head">
                <b>Song</b>
                <button onClick={() => setSongOpen(false)} aria-label="Close song options">
                  ✕
                </button>
              </div>
              {p.songMenu}
            </div>
          )}

          {sightOpen && p.sight && (
            <div className="night-view night-sight" role="dialog" aria-label="Sight-reading pieces">
              <div className="nv-head">
                <b>Sight-reading, with a backing track</b>
                <button onClick={() => setSightOpen(false)} aria-label="Close sight-reading pieces">
                  ✕
                </button>
              </div>
              {[1, 2, 3, 4, 5].map((level) => (
                <div key={level} className="sight-level">
                  <div className="nv-label">
                    Level {level} · {p.sight!.levels[level]}
                  </div>
                  {p.sight!.pieces
                    .filter((x) => x.level === level)
                    .map((x) => (
                      <button
                        key={x.id}
                        className={`sight-piece${x.id === p.sight!.currentId ? ' on' : ''}`}
                        onClick={() => {
                          p.sight!.onPick(x.id);
                          setSightOpen(false);
                        }}
                      >
                        <b>{x.title}</b>
                        <span>{x.focus}</span>
                      </button>
                    ))}
                </div>
              ))}
            </div>
          )}

          {bandOpen && p.bandMenu && (
            <div className="night-view night-band" role="dialog" aria-label="Band options">
              <div className="nv-head">
                <b>The band</b>
                <button onClick={() => setBandOpen(false)} aria-label="Close band options">
                  ✕
                </button>
              </div>
              {p.bandMenu}
            </div>
          )}

          {viewOpen && <NightViewPanel view={view} onView={p.onView} onClose={() => setViewOpen(false)} parts={fretted ? 'notes' : 'all'} />}

          {cards && (
            <div className="night-hud night-now">
              {p.countIn !== null ? (
                <span className="nh-chord">{p.countIn}</span>
              ) : cur ? (
                <>
                  <span className="nh-label">Now</span>
                  <span className="nh-chord" style={{ color: nameColor(cur.chord.rootPc, 70) }}>
                    {pretty(cur.symbol)}
                  </span>
                  <span className="nh-degrees">
                    {tones.map((t) => (
                      <i
                        key={t.pc}
                        style={
                          byJob
                            ? {
                                background: jobColor(t.spec, 0.9, 58),
                                color: '#0a0b22',
                              }
                            : undefined
                        }
                      >
                        {t.name}
                      </i>
                    ))}
                  </span>
                </>
              ) : (
                <span className="nh-label">No chord</span>
              )}
            </div>
          )}

          <div className={`night-right${cards ? '' : fretted ? ' jam-topright' : ' jam-corner'}`}>
            {cards && next && (
              <div className="night-hud night-next">
                <span className="nh-label">Next</span>
                <span className="nh-next" style={{ color: nameColor(next.chord.rootPc, 72) }}>
                  {pretty(next.symbol)}
                </span>
              </div>
            )}
            <div className="night-hud night-cadence">
              {info?.cadence ? (
                <>
                  <span className="nh-label">Cadence</span>
                  <span className="nc-name">{inWrittenKey(info.cadence.label)}</span>
                  <span className="nc-steps">
                    {info.cadence.steps.map((s, i) => (
                      <i key={i} className={i === info.step ? 'on' : ''}>
                        {s}
                      </i>
                    ))}
                  </span>
                </>
              ) : info && cur ? (
                <>
                  <span className="nh-label">In the key of {keyLabel(cur.key)}</span>
                  <span className="nc-steps">
                    <i className="on">{info.roman}</i>
                  </span>
                </>
              ) : null}
            </div>
          </div>

          {byJob && cards && (
            <div className="night-hud night-legend night-jobs">
              {(
                [
                  ['1', 'root'],
                  ['3', '3rd · 7th'],
                  ['5', '5th'],
                  ['9', '9'],
                  ['11', '11'],
                  ['13', '13'],
                ] as const
              ).map(([spec, label]) => (
                <span key={spec}>
                  <i style={{ background: jobColor(spec) }} /> {label}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
