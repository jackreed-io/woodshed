import { press } from '../look';
import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Note } from 'tonal';
import { windFingerings, windRange } from '../instruments/windFingerings';
import { REACH } from '../instruments/ranges';
import { ClarinetReads, InstrumentDef, INSTRUMENTS, readsAs } from '../instruments/defs';
import { analyseCadences } from '../theory/cadence';
import { Chart } from '../theory/chart';
import { boxPool, fitTones, FitTone, GRIP_STYLES, gripChoices, gripFret, GripStyle, handSpan, jamChords, JamChord, jobOf, Material, MATERIALS, materialTones, nearestGrip, neckSpots, neckTour, placeOnNeck, triadShapes } from '../theory/jam';
import { Pace, PACES, PatternId, PATTERNS, PracticeChord, practiceLine } from '../theory/practice';
import { keyLabel, mod12, pretty, transposeKey, keySignature } from '../theory/keys';
import { LineNote, noteAt } from '../theory/melody';
import { spellVoiced } from '../theory/voicings';
import { WindDiagram } from './WindDiagram';
import { drawFretRoad, FretEvent, FretNote, ShapeSlot } from './fretRoad';
import { chordColor, HighwayEvent, HighwayView, jobColor, RoadNote } from './highway';
import { MenuGroup, MenuPage, MenuTab, NightMenu } from './NightMenu';
import { More, PicName, Tile, Tiles } from './Pics';
import { SessionStep } from '../theory/session';
import { ECHO_LEVELS, EchoLevel, EchoNote } from '../theory/echo';
import { KIND_LABELS, PieceKind } from '../theory/sightread';
import { NightViewPanel } from './NightViewPanel';
import { JobKey } from './JobKey';
import { useRoadDrag } from './roadDrag';
import { ModeButton } from './ModeButton';
import { PausedLoop } from './PausedLoop';
import { LearnPieces, useLearnMarks } from './LearnPieces';
import { learnSteps, nextStep, stepOfLoop, LearnStep } from '../theory/learn';
import { newPieceId } from '../theory/sightread';
import { Pick } from './Pick';
import { SheetMusic } from './SheetMusic';
import { drawSideRoad } from './sideRoad';

/** What comes down the road. */
export type JamPlay = 'free' | 'run' | 'tune' | 'grips' | 'echo';
export interface JamSettings {
  play: JamPlay;
  /** Which notes of each chord to work on. */
  /** `auto` suits the instrument: 3rd, 5th and 7th on a horn, chord tones on strings. */
  material: Material | 'auto';
  /** Horns: the notes in one comfortable octave, or everywhere on the instrument. */
  span: 'one' | 'all';
  /** Fretted instruments: stay in one position, or use the whole neck. */
  where: 'position' | 'neck';
  /** Lowest fret of the position (0 = open position). */
  position: number;
  /** How many neighbouring hand positions to use from there (1–3): more of the neck to move around in. */
  hands?: number;
  /** Triads: index of the lowest of the three strings they are played on. */
  stringSet: number;
  /** Which practice pattern a run plays, and how fast its notes go. */
  pattern: PatternId;
  pace: Pace;
  /** Guitar: which family of chord shapes the grips use, and how they move. */
  grip: GripStyle;
  gripMotion: 'smooth' | 'climb';
  /** Guitar and bass: chord shapes over a long neck, notes flying towards the neck, or scrolling sideways as tab. */
  layout: 'highway' | 'tab' | 'neck';
  /** Set once the shapes-and-neck view has been shown (it became the default in v0.44). */
  neckIntro?: boolean;
  /** Set once the neck has been widened to two hand positions (v0.45). */
  wideNeck?: boolean;
  /** Clarinet: show the fingering panel. */
  fingerings: boolean;
  /** Clarinet: notes as bars in lanes, or as noteheads on a staff. */
  notation: 'boxes' | 'staff';
  /** Play the tune: the band plays the written line too, so you can hear whether you match it. */
  hear: boolean;
  /** Clarinet: the notes come to you, or they are laid out as lines of sheet music with a line moving along them. */
  motion: 'scroll' | 'sheet';
  /** Echo: how long and tricky the phrases are. */
  echoLevel: EchoLevel;
  /** Echo's from-memory round still shows the fingering (not the note name), as a hint. */
  echoHint: boolean;
}
export const DEFAULT_JAM: JamSettings = {
  play: 'free',
  material: 'auto',
  span: 'one',
  where: 'position',
  position: 5,
  stringSet: 3,
  pattern: 'upDown',
  pace: 'eighth',
  grip: 'shells',
  gripMotion: 'smooth',
  layout: 'neck',
  neckIntro: true,
  hands: 2,
  wideNeck: true,
  fingerings: true,
  notation: 'boxes',
  hear: true,
  motion: 'scroll',
  echoLevel: 1,
  echoHint: false,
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
  /** Sheet music: the line that moves along, and notes that light up. */
  marks: { line: boolean; light: boolean };
  onMarks: (m: { line: boolean; light: boolean }) => void;
  /** In today's plan: finish this step now. */
  onStepOn?: () => void;
  /** Move the song to an easy key for this instrument, or back (null = it is easy already). */
  easyKey: { on: boolean; label: string; go: () => void } | null;
  onExit: () => void;
  /** Song, key, tempo, loop and reharmonise controls, shown in a panel. */
  songMenu?: ReactNode;
  /** Paused: the music dragged to a beat (done once let go). */
  onScrub?: (beat: number, done: boolean) => void;
  /** The whole song as bars, shown while paused to drag across and loop. */
  loopChart?: ReactNode;
  /** The changes lab: a progression and its substitutions, and the key. */
  changesMenu?: ReactNode;
  /** Clarinet: read B♭ parts, or read concert pitch (fingerings follow). */
  reads?: ClarinetReads;
  onReads?: (reads: ClarinetReads) => void;
  /** Start from this bar (tapping a bar of the sheet music). */
  onPickBar?: (bar: number) => void;
  /** Today's session (clarinet): a planned routine, and where it is. */
  session?: {
    plan: (level: number) => SessionStep[];
    level: number;
    /** The step playing, or null when no session is running (steps.length when it has finished). */
    at: number | null;
    steps: SessionStep[];
    onLevel: (level: number) => void;
    onStart: (level: number) => void;
    onWarmup: (level: number) => void;
    routine: 'session' | 'warmup';
    warmups: (level: number) => SessionStep[];
    onSkip: () => void;
    onEnd: () => void;
  };
  /** Echo (call and response): the phrases, concert pitch, when Echo is on the road. */
  echo?: EchoNote[];
  /** Clarinet: a scale to warm up on (note lengths, rests, loop), drawn at the top of Pieces. */
  scaleWarmup?: (onStarted: () => void) => ReactNode;
  /** Graded sight-reading pieces to choose from, and the one loaded now (if any). */
  sight?: {
    pieces: { id: string; level: number; title: string; focus: string; kind: PieceKind }[];
    levels: Record<number, string>;
    currentId?: string;
    /** The piece on the stand (a listed one or a new one). */
    current?: { id: string; level: number; title: string; focus: string; kind: PieceKind };
    /** Bars in the whole piece (the chart here may be a loop of it), and the loop. */
    bars?: number;
    loop?: [number, number] | null;
    onLoop?: (loop: [number, number] | null) => void;
    onPick: (id: string) => void;
  };
}

const LOOKAHEAD = 14;
const POSITIONS = [0, 2, 3, 5, 7, 8, 10];
/** Pages opened from the pictures on the menu's Play tab. */
type MenuPageId = 'sight' | 'session' | 'scale' | 'changes';
/** Names short enough to sit under a picture; the full ones are in the hint and the tooltip. */
const PATTERN_SHORT: Record<PatternId, string> = { upDown: 'Up + down', up: 'Up', down: 'Down', guide: '3rds + 7ths', alternate: 'Up, then down', twoOctaves: '2 octaves', inversions: 'Inversions', thirds: 'Skipping', groups: 'In threes', climber: '1235 · 3457', upScaleDown: 'Chord, scale', approach: 'Half-step in', flow: 'Never restart' };
const GRIP_SHORT: Record<GripStyle, string> = { shells: 'Shells', colours: '9ths + 13ths', drop3: 'Drop 3', drop2: 'Drop 2', drop2nine: 'Drop 2 + 9th' };
const ordinal = (n: number) => (n === 0 ? 'Open position' : `${n}${n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'} position`);
const INVERSIONS = ['root position', '1st inversion', '2nd inversion'];

/**
 * The night road for clarinet, guitar and bass, built for learning what to
 * improvise with. You choose what to work on (arpeggios, triads or scales) and
 * what comes down the road: nothing but the map of notes that fit each chord
 * ("free jam"), a run up and down through them, the tune, or (guitar) chord
 * grips. Everything is in the pitch the player reads.
 */
/** The shape track again for each time round the song, so the shapes keep coming when it repeats. */
function repeatTrack(track: ShapeSlot[], total: number, now: number): ShapeSlot[] {
  const pass = Math.floor(Math.max(0, now) / total);
  return [pass, pass + 1].flatMap((k) => track.map((t) => ({ ...t, start: t.start + k * total, end: t.end + k * total })));
}

export function NightJam(p: Props) {
  const { chart, def, view, jam } = p;
  const fretted = def.view === 'fretboard';
  // A clarinet read in concert pitch: notes are named as read, fingered a whole step higher.
  const shift = def.fingerShift ?? 0;
  const [bottom, top] = windRange(def.id);
  const lowest = bottom - shift;
  const highest = top - shift;
  const strings = useMemo(() => def.strings ?? [], [def]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [trail, setTrail] = useState<string[]>([]);
  const [learning, setLearning] = useState(() => {
    try {
      return localStorage.getItem('woodshed.learning') === '1';
    } catch {
      return false;
    }
  });
  const swipe = useRef<((d: 1 | -1) => void) | null>(null);
  useRoadDrag(canvas, { axis: fretted ? 'y' : 'x', lookahead: LOOKAHEAD, playing: p.playing, getBeat: p.getBeat, onScrub: p.onScrub, onTap: p.onTogglePlay, onSwipe: p.sight ? (d) => swipe.current?.(d) : undefined });
  const total = chart.bars.length * chart.beatsPerBar;
  // The one menu (null = closed, else the tab showing), and a short message after a switch that changes everything.
  const [menu, setMenu] = useState<string | null>(null);
  const [menuPage, setMenuPage] = useState<MenuPageId | null>(null);
  const [sightLevel, setSightLevel] = useState<number | null>(null);
  // which of the clarinet's fingerings to show for the note to play now (0 = the standard one); resets on a new note
  const [alt, setAlt] = useState<{ midi: number; i: number }>({ midi: -1, i: 0 });
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);
  const [sheetAt, setSheetAt] = useState({ note: -1, bar: 0 });
  const [echoAt, setEchoAt] = useState<{ role: string; stage: number }>({ role: 'ready', stage: 0 });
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
  const play: JamPlay = (jam.play === 'grips' && def.id !== 'guitar') || (jam.play === 'echo' && fretted) ? 'free' : jam.play;
  const material: Material = jam.material === 'auto' ? (fretted ? 'arpeggio' : '357') : jam.material;
  // one easy octave to start with: low on a clarinet (under the break), from its first note on the others
  const oneOctave = !fretted && play === 'free' && jam.span === 'one';
  const homeLow = (def.id === 'clarinet' ? 55 : REACH[def.id].home) - (INSTRUMENTS[def.id].transpose - def.transpose);
  const low = oneOctave ? homeLow : register.low;
  const high = oneOctave ? homeLow + 11 : register.high;
  const stringSet = Math.max(0, Math.min(strings.length - 3, jam.stringSet));

  // One time round the tune, as road events. The frame loop repeats these for each pass.
  const built = useMemo(() => {
    const keys: HighwayEvent[] = [];
    const frets: FretEvent[] = [];
    let range = { low, high };
    let maxFret = 12;
    let shapeTrack: ShapeSlot[] | undefined;
    if (!chords.length) return { keys, frets, range, maxFret };
    const chordAt = (beat: number) => chords.findIndex((c) => beat >= c.start - 1e-6 && beat < c.start + c.beats - 1e-6);
    const id = (c: JamChord) => `${c.bar}:${c.span}`;
    const tonesOf = chords.map((c) => materialTones(c.chord, c.key, material));
    const allTones = chords.map((c) => fitTones(c.chord, c.key));
    const noteLen = PACES.find((x) => x.id === jam.pace)?.beats ?? 0.5;
    const toneAt = (i: number, midi: number): FitTone => tonesOf[i].find((t) => t.pc === mod12(midi)) ?? jobOf(chords[i].chord, chords[i].key, midi);

    if (fretted) {
      const whole = jam.where === 'neck';
      const fixed = handSpan(jam.position, jam.hands ?? 1);
      maxFret = whole || jam.layout === 'neck' || (play === 'grips' && jam.grip.startsWith('drop2')) ? 15 : Math.max(12, fixed[1] + 1);
      // the shapes-and-neck view: a guitar's chord shapes for each chord, the one nearest the hand marked
      if (jam.layout === 'neck' && strings.length >= 6) {
        const hand = (fixed[0] + fixed[1]) / 2;
        shapeTrack = chords.map((c) => {
          const grips = gripChoices(c.chord, jam.grip, strings, 15);
          const best = nearestGrip(grips, hand);
          return {
            start: c.start,
            end: c.start + c.beats,
            rootPc: c.chord.rootPc,
            symbol: c.symbol,
            grips: grips.map((g) => ({
              title: g.label ? `${g.label[0].toUpperCase()}${g.label.slice(1)}` : 'Shape',
              best: g === best,
              notes: g.notes.map((v) => ({ string: v.string, fret: v.fret, spec: v.spec, degree: v.degree, name: jobOf(c.chord, c.key, v.midi).name })),
            })),
          };
        });
      }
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
          let coming = boxes[i] || material === 'triad' ? hard : hard.filter((d) => d.spec === '1' || (material === 'rootFifth' && d.spec === '5'));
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
        for (let m = low; m <= high; m++) {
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
      if (play === 'echo' && p.echo) {
        // call (the band plays it; you listen or play along softly), then answer: showing, faint, from memory
        p.echo.forEach((n, k) => {
          const i = Math.max(0, chordAt(n.start));
          let m = n.midi + def.transpose;
          while (m < lowest) m += 12;
          while (m > highest) m -= 12;
          const job = jobOf(chords[i].chord, chords[i].key, m);
          keys.push({
            key: `e${k}`,
            start: n.start,
            end: n.start + n.beats,
            label: null,
            fade: n.role === 'call' ? 0.55 : [1, 0.28, 0][n.stage],
            plan: plan(chords[i], [{ midi: m, spec: job.spec, degree: job.degree, name: job.name }]),
          });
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
    return { keys, frets, range, maxFret, shapeTrack };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chords, play, material, jam.where, jam.position, jam.hands, jam.layout, jam.pattern, jam.pace, jam.grip, jam.gripMotion, stringSet, register, low, high, p.line, p.echo, fretted, strings]);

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
    clarinet: def.id === 'clarinet',
    notation: jam.notation,
    layout: jam.layout,
    byJob: material === 'shell' && (play === 'free' || play === 'run'),
    shift,
    sheetLine,
    echo: play === 'echo',
    echoHint: jam.echoHint,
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
    clarinet: def.id === 'clarinet',
    notation: jam.notation,
    layout: jam.layout,
    byJob: material === 'shell' && (play === 'free' || play === 'run'),
    shift,
    sheetLine,
    echo: play === 'echo',
    echoHint: jam.echoHint,
  };

  useEffect(() => {
    let raf = 0;
    let lastKey = '';
    let lastNote = '';
    let lastSheet = '';
    let lastEcho = '';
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
        const ctx = press(cv.getContext('2d'));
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
              // root, 3rd and 7th are only worth having alone if you can tell them apart
              colour: s.byJob ? 'job' : v.colour,
              calm: s.byJob,
              focus: v.focus,
              steps: v.steps,
              chordNames: v.chordNames,
              layout: s.layout,
              shapeTrack: s.built.shapeTrack && repeatTrack(s.built.shapeTrack, s.total, now),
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
              focus: v.focus,
              steps: v.steps,
              chordNames: v.chordNames,
              keySig: s.chords[0] ? keySignature(s.chords[0].key) : 0,
              marker: s.clarinet ? { above: 70 - s.shift, label: 'the break' } : undefined,
            });
            const single = events.find((e) => e.label === null && e.start <= now && e.end > now);
            const after = events.filter((e) => e.label === null && e.start > now).sort((a, b) => a.start - b.start)[0];
            // -1: a note to play from memory, so its name and fingering stay hidden;
            // -(1000 + note): from memory, but with the fingering showing as a hint
            const shown = (e: HighwayEvent | undefined) => (e ? ((e.fade ?? 1) <= 0 ? (s.echoHint ? -1000 - e.plan.voicing.notes[0].midi : -1) : e.plan.voicing.notes[0].midi) : null);
            sounding = { now: shown(single), next: shown(after) };
            if (s.echo) {
              const local = ((now % s.total) + s.total) % s.total;
              const g = Math.floor(local / (4 * s.bpb));
              const inGroup = local - g * 4 * s.bpb;
              const stage = g % 3;
              const role = now < 0 ? 'ready' : inGroup < 2 * s.bpb ? 'call' : 'answer';
              const tag = `${role}:${stage}`;
              if (tag !== lastEcho) {
                lastEcho = tag;
                setEchoAt({ role, stage });
              }
            }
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
  // before the first beat it shows the first chord, so the fingers are ready
  const ready = cur ?? next;
  const readyTones = ready ? materialTones(ready.chord, ready.key, material).filter((t) => !t.soft) : [];
  const chordNotes: [number, FitTone][] = [];
  if (!fretted && ready && !single) for (let m = built.range.low; m <= built.range.high; m++) for (const t of readyTones) if (t.pc === mod12(m)) chordNotes.push([m, t]);
  const showSide = !fretted && jam.fingerings;
  // The floating Now / Next cards only suit the highway; the sideways layouts carry chord names along their top edge.
  const cards = fretted && jam.layout === 'highway';
  const usesMaterial = play === 'free' || play === 'run';
  // One line saying what the current choice is and why it is worth doing.
  const patternNow = PATTERNS.find((x) => x.id === jam.pattern);
  // Sight-reading: the piece on the stand, and the ones either side of it.
  const sightPiece = p.sight?.current ?? null;
  const sightNow = play === 'tune' ? sightPiece : null;
  // Next and Back move within the level: through its written pieces, then on into new ones made for it.
  const levelPieces = sightPiece && p.sight ? p.sight.pieces.filter((x) => x.level === sightPiece.level) : [];
  const levelAt = sightPiece ? levelPieces.findIndex((x) => x.id === sightPiece.id) : -1;
  const sightNext = () => {
    if (!sightPiece || !p.sight) return;
    const to = levelAt >= 0 && levelAt < levelPieces.length - 1 ? levelPieces[levelAt + 1].id : newPieceId(sightPiece.level, 1 + Math.floor(Math.random() * 99999));
    setTrail((t) => [...t, sightPiece.id].slice(-40));
    p.sight.onPick(to);
  };
  const sightBack = () => {
    if (!sightPiece || !p.sight) return;
    const prev = trail[trail.length - 1];
    if (prev) {
      setTrail((t) => t.slice(0, -1));
      p.sight.onPick(prev);
    } else if (levelAt > 0) p.sight.onPick(levelPieces[levelAt - 1].id);
  };
  swipe.current = sightPiece ? (d) => (d === 1 ? sightNext() : sightBack()) : null;
  // Learn it in pieces
  const pieceBars = p.sight?.bars ?? chart.bars.length;
  const steps = useMemo(() => learnSteps(pieceBars), [pieceBars]);
  const { marks, mark } = useLearnMarks(sightPiece?.id);
  const stepNow = learning && sightPiece ? stepOfLoop(steps, p.sight?.loop ?? null, pieceBars, play !== 'tune') : undefined;
  const goStep = (st: LearnStep) => {
    p.sight?.onLoop?.(st.bars);
    if (st.kind === 'riff') p.onJam({ play: 'free', notation: 'boxes' });
    else if (play !== 'tune') p.onJam({ play: 'tune', notation: 'staff' });
  };
  const startLearning = () => {
    setLearning(true);
    try {
      localStorage.setItem('woodshed.learning', '1');
    } catch {
      /* private mode */
    }
    const st = nextStep(steps, marks);
    if (st) goStep(st);
  };
  // a new piece on the stand while learning: start it from its first piece
  const lastPiece = useRef(sightPiece?.id);
  useEffect(() => {
    if (sightPiece?.id === lastPiece.current) return;
    lastPiece.current = sightPiece?.id;
    if (learning && sightPiece) {
      const st = nextStep(steps, marks);
      if (st) goStep(st);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sightPiece?.id]);
  const stopLearning = () => {
    setLearning(false);
    try {
      localStorage.removeItem('woodshed.learning');
    } catch {
      /* private mode */
    }
    p.sight?.onLoop?.(null);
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
            ? [sightNow.kind === 'new' ? `${sightNow.title.replace(/ \(level \d\)$/, '')}.` : `Level ${sightNow.level} · ${sightNow.title}.`, sightNow.focus]
            : null;
  const tint = (t: FitTone) => (byJob ? jobColor(t.spec) : cur ? chordColor(cur.chord.rootPc, 1, 66) : '#fff');

  const own = readsAs(def.id);
  const switchReads = (to: ClarinetReads) => {
    p.onReads?.(to);
    setToast(to === 'c' ? 'Reading in C: notes, keys and chords in concert pitch. Fingerings follow.' : `Reading ${own} parts, as printed for the ${INSTRUMENTS[def.id].name.toLowerCase().replace('b♭', 'B♭')}.`);
  };
  const seg = (on: boolean) => (on ? 'on' : '');
  const sess = p.session;
  const go = (play: JamPlay) => () => p.onJam({ play });
  const page = (id: MenuPageId) => () => setMenuPage(id);
  const onChanges = chart.title.startsWith('Changes lab');
  const what: Tile[] = [
    { id: 'free', label: 'Free jam', pic: 'jam', on: play === 'free', onClick: go('free'), title: 'Every note that fits each chord' },
    { id: 'run', label: material === 'scale' ? 'Run the scales' : 'Run the chords', pic: 'run', on: play === 'run', onClick: go('run'), title: 'Up and down each chord, in a pattern' },
    { id: 'tune', label: 'The tune', pic: 'tune', on: play === 'tune' && !sightNow, onClick: go('tune') },
    ...(def.id === 'guitar' ? [{ id: 'grips', label: 'Chord shapes', pic: 'grips' as const, on: play === 'grips', onClick: go('grips') }] : []),
    ...(!fretted ? [{ id: 'echo', label: 'Echo', pic: 'echo' as const, on: play === 'echo', onClick: go('echo'), title: 'The band plays a phrase, you play it back' }] : []),
    ...(p.sight ? [{ id: 'sight', label: 'Sight-read', pic: 'sight' as const, on: !!sightNow, onClick: page('sight') }] : []),
    ...(p.scaleWarmup ? [{ id: 'scale', label: 'A scale', pic: 'scale' as const, onClick: page('scale') }] : []),
    ...(p.changesMenu && fretted ? [{ id: 'changes', label: 'Chord swaps', pic: 'changes' as const, on: onChanges, onClick: page('changes'), title: 'A short progression round and round, with its substitutions' }] : []),
  ];
  const guided: Tile[] = sess
    ? [
        {
          id: 'warmup',
          label: 'Warm-up · 3 min',
          pic: 'warmup',
          on: sess.at !== null && sess.routine === 'warmup',
          onClick: () => {
            sess.onWarmup(sess.level);
            setMenu(null);
          },
          title: 'Four short warm-ups, different each day. Starts straight away',
        },
        { id: 'session', label: 'Today · 10 min', pic: 'session', on: sess.at !== null && sess.routine !== 'warmup', onClick: page('session'), title: 'Five steps that move on by themselves' },
      ]
    : [];
  const showGrips = play === 'grips' || (jam.layout === 'neck' && strings.length >= 6);
  const home = (
    <>
      <Tiles label="What to play" items={what} />
      {guided.length > 0 && <Tiles label="Guided" items={guided} cols={2} />}
      {usesMaterial && (
        <MenuGroup label="Notes">
          <Tiles label="Which notes" items={MATERIALS.map((m) => ({ id: m.id, label: m.id === 'extended' ? '9 · 11 · 13' : m.id === 'rootFifth' ? 'Root + 5th' : m.label, pic: `m-${m.id}` as const, on: material === m.id, onClick: () => p.onJam({ material: m.id }), title: m.hint }))} />
          {!fretted && play === 'free' && (
            <Tiles
              label="How far"
              cols={2}
              items={[
                { id: 'one', label: 'One octave', pic: 's-1', on: jam.span === 'one', onClick: () => p.onJam({ span: 'one' }), title: 'Each note once, where it is easy to play' },
                { id: 'all', label: 'Everywhere', pic: 's-full', on: jam.span === 'all', onClick: () => p.onJam({ span: 'all' }), title: 'Every place the notes are on your instrument' },
              ]}
            />
          )}
        </MenuGroup>
      )}
      {play === 'echo' && (
        <MenuGroup label="How hard">
          {ECHO_LEVELS.map((l) => (
            <button key={l.level} className={seg(jam.echoLevel === l.level)} onClick={() => p.onJam({ echoLevel: l.level })} title={l.hint}>
              {l.label}
            </button>
          ))}
        </MenuGroup>
      )}
      {play === 'run' && (
        <MenuGroup label="Pattern" hint={patternNow?.about}>
          <Tiles label="Practice pattern" cols={4} items={PATTERNS.map((x) => ({ id: x.id, label: PATTERN_SHORT[x.id], pic: `p-${x.id}` as const, on: jam.pattern === x.id, onClick: () => p.onJam({ pattern: x.id }), title: `${x.label}. ${x.about}`, level: x.level }))} />
          {jam.pattern !== 'guide' &&
            PACES.map((x) => (
              <button key={x.id} className={seg(jam.pace === x.id)} onClick={() => p.onJam({ pace: x.id })}>
                {x.label}
              </button>
            ))}
        </MenuGroup>
      )}
      {showGrips && (
        <MenuGroup label="Shapes">
          <Tiles label="Kind of chord shape" items={GRIP_STYLES.map((x) => ({ id: x.id, label: GRIP_SHORT[x.id], pic: `g-${x.id}` as const, on: jam.grip === x.id, onClick: () => p.onJam({ grip: x.id }), title: `${x.label}. ${x.about}`, level: x.level }))} />
          {jam.grip.startsWith('drop2') && (
            <>
              <button className={seg(jam.gripMotion === 'smooth')} onClick={() => p.onJam({ gripMotion: 'smooth' })}>
                Nearest shape
              </button>
              <button className={seg(jam.gripMotion === 'climb')} onClick={() => p.onJam({ gripMotion: 'climb' })}>
                Climb the inversions
              </button>
            </>
          )}
        </MenuGroup>
      )}
      {fretted && play !== 'grips' && (
        <MenuGroup label="Your hand on the neck">
          <Tiles
            label="How much of the neck"
            cols={4}
            items={[
              ...([1, 2, 3] as const).map((n) => ({ id: `${n}`, label: n === 1 ? '1 position' : `${n} positions`, pic: `n-${n}` as const, on: jam.where !== 'neck' && (jam.hands ?? 1) === n, onClick: () => p.onJam({ where: 'position', hands: n }), title: `Frets ${handSpan(jam.position, n)[0]}–${handSpan(jam.position, n)[1]}` })),
              { id: 'neck', label: 'Whole neck', pic: 'n-whole' as const, on: jam.where === 'neck', onClick: () => p.onJam({ where: 'neck' }) },
            ]}
          />
          {jam.where !== 'neck' && (
            <div className="nm-step" role="group" aria-label="Which position">
              <button onClick={() => p.onJam({ position: POSITIONS[Math.max(0, POSITIONS.indexOf(jam.position) - 1)] })} disabled={POSITIONS.indexOf(jam.position) <= 0} aria-label="Lower on the neck">
                ◂
              </button>
              <b>{ordinal(jam.position)}</b>
              <button onClick={() => p.onJam({ position: POSITIONS[Math.min(POSITIONS.length - 1, POSITIONS.indexOf(jam.position) + 1)] })} disabled={POSITIONS.indexOf(jam.position) >= POSITIONS.length - 1} aria-label="Higher on the neck">
                ▸
              </button>
            </div>
          )}
          {usesMaterial && material === 'triad' && strings.length > 3 && (
            <Pick value={stringSet} onChange={(e) => p.onJam({ stringSet: Number(e.target.value) })} aria-label="Which three strings">
              {Array.from({ length: strings.length - 2 }, (_, k) => strings.length - 3 - k).map((low) => (
                <option key={low} value={low}>
                  Strings {tuning[low + 2]}–{tuning[low + 1]}–{tuning[low]}
                </option>
              ))}
            </Pick>
          )}
        </MenuGroup>
      )}
      {!fretted && (
        <More>
          {play !== 'tune' && (
            <MenuGroup label="How high or low">
              <Pick value={register.id} onChange={(e) => p.onRegister(e.target.value)} aria-label="Register">
                {def.registers.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </Pick>
            </MenuGroup>
          )}
          {play === 'tune' && (
            <label className="nv-check">
              <input type="checkbox" checked={jam.hear} onChange={() => p.onJam({ hear: !jam.hear })} /> Hear the tune
            </label>
          )}
          {play === 'echo' && (
            <label className="nv-check">
              <input type="checkbox" checked={jam.echoHint} onChange={() => p.onJam({ echoHint: !jam.echoHint })} /> Keep the fingering showing in the from-memory round
            </label>
          )}
        </More>
      )}
    </>
  );
  const level = sightLevel ?? sightPiece?.level ?? sess?.level ?? 1;
  const levelTiles = (on: number, pick: (l: number) => void) => <Tiles label="Level" cols={5} items={[1, 2, 3, 4, 5].map((l) => ({ id: `${l}`, label: `Level ${l}`, pic: `lv-${l}` as PicName, on: on === l, onClick: () => pick(l), title: p.sight?.levels[l] }))} />;
  const sightPage = p.sight && (
    <MenuPage title="Sight-read" onBack={() => setMenuPage(null)}>
      {levelTiles(level, setSightLevel)}
      <p className="band-hint">{p.sight.levels[level]}</p>
      <button
        className="btn btn-primary session-go"
        onClick={() => {
          p.sight!.onPick(newPieceId(level, 1 + Math.floor(Math.random() * 99999)));
          setMenu(null);
        }}
      >
        ✦ A brand-new piece
      </button>
      <div className="sight-level">
        {p.sight.pieces
          .filter((x) => x.level === level)
          .map((x) => (
            <button
              key={x.id}
              className={`sight-piece${x.id === p.sight!.currentId ? ' on' : ''}`}
              title={x.focus}
              onClick={() => {
                p.sight!.onPick(x.id);
                setMenu(null);
              }}
            >
              <b>
                {x.title} <em className={`kind kind-${x.kind}`}>{KIND_LABELS[x.kind]}</em>
              </b>
            </button>
          ))}
      </div>
    </MenuPage>
  );
  const sessionPage = sess && (
    <MenuPage title="Today’s session" onBack={() => setMenuPage(null)}>
      {levelTiles(sess.level, sess.onLevel)}
      <ol className="session-path">
        {sess.plan(sess.level).map((st, i) => (
          <li key={i} title={st.what}>
            {st.title}
          </li>
        ))}
      </ol>
      <button
        className="btn btn-primary session-go"
        onClick={() => {
          sess.onStart(sess.level);
          setMenu(null);
        }}
      >
        ▶ Start
      </button>
    </MenuPage>
  );
  const pages: Record<MenuPageId, ReactNode> = {
    sight: sightPage,
    session: sessionPage,
    scale: p.scaleWarmup && (
      <MenuPage title="A scale" onBack={() => setMenuPage(null)}>
        {p.scaleWarmup(() => setMenu(null))}
      </MenuPage>
    ),
    changes: p.changesMenu && (
      <MenuPage title="Chord swaps" onBack={() => setMenuPage(null)}>
        {p.changesMenu}
      </MenuPage>
    ),
  };
  const layout: Tile[] = fretted
    ? [
        { id: 'neck', label: strings.length >= 6 ? 'Shapes + neck' : 'Neck', pic: 'l-neck', on: jam.layout === 'neck', onClick: () => p.onJam({ layout: 'neck' }) },
        { id: 'tab', label: 'Tab', pic: 'l-tab', on: jam.layout === 'tab', onClick: () => p.onJam({ layout: 'tab' }) },
        { id: 'highway', label: 'Highway', pic: 'l-highway', on: jam.layout === 'highway', onClick: () => p.onJam({ layout: 'highway' }) },
      ]
    : [
        { id: 'boxes', label: 'Blocks', pic: 'l-boxes', on: jam.motion === 'scroll' && jam.notation === 'boxes', onClick: () => p.onJam({ motion: 'scroll', notation: 'boxes' }) },
        { id: 'staff', label: 'Moving staff', pic: 'l-staff', on: jam.motion === 'scroll' && jam.notation === 'staff', onClick: () => p.onJam({ motion: 'scroll', notation: 'staff' }) },
        { id: 'sheet', label: 'Sheet music', pic: 'l-sheet', on: jam.motion === 'sheet', onClick: () => p.onJam({ motion: 'sheet' }), title: 'For the tune and the patterns; free jam stays scrolling' },
      ];
  const look = (
    <>
      <Tiles label="How the music is shown" items={layout} />
      {!fretted && (
        <label className="nv-check">
          <input type="checkbox" checked={jam.fingerings} onChange={() => p.onJam({ fingerings: !jam.fingerings })} /> Show fingerings
        </label>
      )}
      <NightViewPanel bare view={view} onView={p.onView} onClose={() => setMenu(null)} parts="notes" />
    </>
  );
  const menuTabs: MenuTab[] = [
    { id: 'practice', label: 'Play', icon: 'play', content: (menuPage && pages[menuPage]) || home },
    ...(p.songMenu ? [{ id: 'song', label: 'Song', icon: 'song' as const, content: p.songMenu }] : []),
    ...(p.bandMenu ? [{ id: 'band', label: 'Band', icon: 'band' as const, content: p.bandMenu }] : []),
    { id: 'look', label: 'Look', icon: 'look', content: look },
  ];

  return (
    <div className="night">
      <div className="night-bar">
        <button className="night-btn night-exit" onClick={p.onExit} aria-label="Exit">
          ‹<span className="nb-label"> Exit</span>
        </button>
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
        {p.onReads && own && (
          <button className="night-btn night-reads" onClick={() => switchReads(p.reads === 'c' ? 'bb' : 'c')} title={`Tap to read ${p.reads === 'c' ? `${own} parts` : 'concert pitch, in C'}`}>
            <span className="nb-label">Reads </span>
            <b>{p.reads === 'c' ? 'C' : own}</b>
          </button>
        )}
        {byJob && fretted && !cards && (
          <span className="night-key">
            <JobKey view={p.view} onView={p.onView} />
          </span>
        )}
        <span className="night-title">
          <b>{sess && sess.at !== null ? (sess.routine === 'warmup' ? 'Warm-up' : 'Today’s session') : play === 'echo' ? 'Echo' : sightPiece ? 'Sight-reading' : chart.title.startsWith('Changes lab') ? 'Chord swaps' : 'Jam'}</b>{' '}
          {chart.title.replace('Changes lab', 'Chord swaps')}
          {def.transposingLabel ? ` · written ${def.transposingLabel}` : shift ? ' · read in C' : ''}
        </span>
        <ModeButton />
        <button className={`night-btn night-menu-btn${menu ? ' on' : ''}`} onClick={() => setMenu((m) => (m ? null : 'practice'))} aria-expanded={!!menu} title="Everything else: what to practice, pieces, song, band, how it looks">
          ☰ Menu
        </button>
      </div>

      {sess && sess.at !== null ? (
        <div className="jam-hint jam-hint-sight jam-hint-session">
          <span>
            {sess.at < sess.steps.length ? (
              <>
                <b>
                  {sess.routine === 'warmup' ? 'Warm-up' : 'Session'} · {sess.at + 1} of {sess.steps.length} · {sess.steps[sess.at].title}.
                </b>{' '}
                {sess.steps[sess.at].what}
              </>
            ) : (
              <b>{sess.routine === 'warmup' ? 'Warmed up. Pick a piece, or start Today’s session, from the Menu.' : 'Session done. Nice work. Come back tomorrow for new pieces and a new key.'}</b>
            )}
          </span>
          <span className="jam-steps">
            {sess.at < sess.steps.length && (
              <button onClick={sess.onSkip} title="Go to the next step">
                Skip ▸
              </button>
            )}
            <button onClick={sess.onEnd}>{sess.at < sess.steps.length ? 'End' : 'Close'}</button>
          </span>
        </div>
      ) : play === 'echo' ? (
        <div className={`jam-hint echo-strip echo-${echoAt.role}`}>
          <span className="echo-big">{echoAt.role === 'call' ? 'Listen' : echoAt.role === 'answer' ? 'Your turn' : '▶ Press play'}</span>
          <span>
            {echoAt.role === 'ready'
              ? 'The band plays a short phrase, then you play it back.'
              : echoAt.role === 'call'
                ? 'Listen to the phrase (play along softly if you like).'
                : echoAt.stage === 0
                  ? 'Play it back. The notes are showing.'
                  : echoAt.stage === 1
                    ? 'Play it back. The notes are fading: lean on your ear.'
                    : 'Play it back from memory. Only the rhythm shows.'}
          </span>
          <span className="echo-dots" aria-label={`Time ${echoAt.stage + 1} of 3`} style={echoAt.role === 'ready' ? { visibility: 'hidden' } : undefined}>
            {[0, 1, 2].map((k) => (
              <i key={k} className={k <= echoAt.stage ? 'on' : ''} />
            ))}
          </span>
        </div>
      ) : (hint || sightPiece) && (
        <div className={`jam-hint${sightPiece ? ' jam-hint-sight' : ' jam-hint-more'}`}>
          <span>
            {sightPiece && !sightNow && <b>{sightPiece.title}. </b>}
            {hint && (
              <>
                <b>{hint[0]}</b> {hint[1]}
              </>
            )}
          </span>
          {!sightPiece && play === 'free' && (p.easyKey || p.onStepOn || p.tempo < chart.tempo) && (
            <span className="jam-steps">
              {p.easyKey && (
                <button className={`easy-key${p.easyKey.on ? ' on' : ''}`} aria-pressed={p.easyKey.on} onClick={p.easyKey.go} title={p.easyKey.on ? 'Back to the song’s own key' : `Fewer sharps and flats: ${p.easyKey.label}`}>
                  {p.easyKey.on ? '✓ ' : ''}Easy key
                </button>
              )}
              {p.tempo < chart.tempo && (
                <button onClick={() => p.onTempo(chart.tempo)} title={`Slowed down for now. The song goes at ${chart.tempo}.`}>
                  Full speed
                </button>
              )}
              {p.onStepOn && <button onClick={p.onStepOn}>Finish ›</button>}
            </span>
          )}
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
              <button className={`learn-toggle${learning ? ' on' : ''}`} onClick={() => (learning ? stopLearning() : startLearning())} title="Loop it a piece at a time, then string the pieces together">
                🧩 In pieces
              </button>
              <button onClick={sightBack} disabled={!trail.length && levelAt <= 0} aria-label="Previous piece" title="Back (or swipe down on the music)">
                ◂ Back
              </button>
              <i title={p.sight!.levels[sightPiece.level]}>
                Level {sightPiece.level} · {levelAt >= 0 ? `${levelAt + 1} of ${levelPieces.length}` : 'new'}
              </i>
              <button onClick={sightNext} aria-label="Next piece" title={levelAt >= 0 && levelAt < levelPieces.length - 1 ? 'Next piece at this level (or swipe up on the music)' : 'A new piece at this level (or swipe up on the music)'}>
                {levelAt >= 0 && levelAt < levelPieces.length - 1 ? 'Next ▸' : 'New ▸'}
              </button>
            </span>
          )}
        </div>
      )}
      {learning && sightPiece && (
        <LearnPieces
          steps={steps}
          marks={marks}
          current={stepNow}
          onStep={goStep}
          onMark={(st, m) => {
            mark(st.id, m);
            if (m === 'comfortable') {
              const nx = nextStep(steps, { ...marks, [st.id]: 'comfortable' }, st.id);
              if (nx && nx.id !== st.id) goStep(nx);
            }
          }}
          onClose={stopLearning}
        />
      )}
      <div className={`night-stage${fretted ? '' : ' jam-stage'}`}>
        {showSide && (
          <div className={`jam-side${sheet ? ' with-sheet' : ''}`} role="group" aria-label="Fingerings">
            {single ? (
              <>
                {(
                  [
                    ['Play now', nowNote.now, 'big'],
                    ['Next', nowNote.next, 'small'],
                  ] as const
                ).map(([label, midi, size]) => {
                  if (midi !== null && midi < 0) {
                    const hint = midi <= -1000 ? windFingerings(def.id, -1000 - midi + shift)[0] : null;
                    return (
                      <div key={label} className={`jam-finger ${size} jf-hidden`}>
                        <span className="nh-label">{label}</span>
                        <div className="jf-name">
                          <b>?</b>
                        </div>
                        {hint && <WindDiagram fingering={hint} width={size === 'big' ? (vh < 860 ? 96 : 124) : vh < 860 ? 54 : 62} />}
                        <span className="jf-memory">{hint ? 'from memory · fingering hint' : 'from memory'}</span>
                      </div>
                    );
                  }
                  const t = midi !== null ? toneOf(midi) : null;
                  const all = midi !== null ? windFingerings(def.id, midi + shift, t?.name) : [];
                  const pick = size === 'big' && alt.midi === midi ? alt.i % Math.max(1, all.length) : 0;
                  const f = all[pick] ?? null;
                  return (
                    <div key={label} className={`jam-finger ${size}`}>
                      <span className="nh-label">{label}</span>
                      {t && (
                        <div className="jf-name">
                          <b>{t.name}</b>
                          <i style={{ background: tint(t) }}>{t.degree}</i>
                        </div>
                      )}
                      {f && <WindDiagram fingering={f} width={size === 'big' ? (vh < 860 ? 96 : 124) : vh < 860 ? 54 : 62} />}
                      {size === 'big' && all.length > 1 && midi !== null && (
                        <button className="jf-alt" onClick={() => setAlt({ midi, i: pick + 1 })} title="Other ways to finger this note">
                          {pick === 0 ? `or… (${all.length - 1} more)` : `${pick + 1} of ${all.length} ›`}
                        </button>
                      )}
                      {size === 'big' && pick > 0 && f?.note && <span className="jf-alt-note">{f.note}</span>}
                    </div>
                  );
                })}
              </>
            ) : (
              <div className="jam-grid">
                {chordNotes.slice(0, 9).map(([midi, t]) => {
                  const f = windFingerings(def.id, midi + shift, t.name)[0];
                  return (
                    <div key={midi} className="jam-finger tiny">
                      <div className="jf-name">
                        <b>{t.name}</b>
                        <i style={{ background: tint(t) }}>{t.degree}</i>
                      </div>
                      {f && <WindDiagram fingering={f} width={chordNotes.length > 6 ? 46 : 58} />}
                    </div>
                  );
                })}
              </div>
            )}
            {byJob && (
              <div className="jam-key">
                <JobKey view={p.view} onView={p.onView} />
              </div>
            )}
          </div>
        )}
        <div className="jam-road">
          <canvas ref={canvas} className="night-canvas" style={sheet ? { display: 'none' } : undefined} />
        {!p.playing && p.countIn === null && p.loopChart && !menu && <PausedLoop>{p.loopChart}</PausedLoop>}
          {sheet && (
            <div className="sheet-marks" role="group" aria-label="Help on the music">
              <button className={p.marks.line ? 'on' : ''} aria-pressed={p.marks.line} onClick={() => p.onMarks({ ...p.marks, line: !p.marks.line })}>
                Moving line
              </button>
              <button className={p.marks.light ? 'on' : ''} aria-pressed={p.marks.light} onClick={() => p.onMarks({ ...p.marks, light: !p.marks.light })}>
                Notes light up
              </button>
            </div>
          )}
          {sheet && (
            <div className="night-sheet">
              <SheetMusic chart={chart} line={sheetLine} def={def} names={view.marks === 'names' || view.marks === 'both'} active={sheetAt.note} bar={Math.min(sheetAt.bar, chart.bars.length - 1)} follow="top" lineCursor marks={p.marks.line} light={p.marks.light} scale={vw < 700 ? 0.82 : 1.5} onPickBar={p.onPickBar ?? (() => undefined)} />
            </div>
          )}
          {menu && <NightMenu tabs={menuTabs} tab={menu} onTab={(t) => {
            // tapping Play while on one of its pages goes back to its front
            if (t === 'practice' && menu === 'practice') setMenuPage(null);
            setMenu(t);
          }} onClose={() => setMenu(null)} />}
          {toast && <div className="night-toast" role="status">{toast}</div>}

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
              <JobKey view={p.view} onView={p.onView} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
