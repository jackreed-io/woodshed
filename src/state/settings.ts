import { ClarinetReads } from '../instruments/defs';
import { JazzLevel } from '../theory/jazzup';
import { useCallback, useEffect, useState } from 'react';
import { PRESETS } from '../data/presets';
import { InstrumentId } from '../instruments/defs';
import { StyleId } from '../theory/chart';
import { LayerId } from '../theory/layers';
import { LineKind } from '../theory/exercises';
import { Help, partOf, usualHelps } from '../instruments/parts';
import { DEFAULT_DRILL, DrillOptions } from '../theory/drills';
import { SubId } from '../theory/subs';
import type { Rotation } from '../theory/changes';
import { LabelMode } from '../components/labels';
import { DEFAULT_LEVELS, Levels, Mix } from '../audio/band';
import { VoicingMode } from '../theory/voicingPlan';
import { cleanView, DEFAULT_VIEW, HighwayView } from '../components/highway';
import { DEFAULT_JAM, JamSettings } from '../components/NightJam';
import { GRIP_STYLES } from '../theory/jam';
import { PATTERNS } from '../theory/practice';

/** Keep only jam settings that still exist (earlier versions saved other names). */
function cleanJam(saved: Partial<JamSettings> | undefined): JamSettings {
  const j = { ...DEFAULT_JAM, ...(saved ?? {}) };
  return {
    play: ['free', 'run', 'tune', 'grips'].includes(j.play) ? j.play : DEFAULT_JAM.play,
    // everyone used to start on all four chord notes: once, that becomes what suits the instrument
    material: (!saved?.span && j.material === 'arpeggio') || !['357', 'shell', 'arpeggio', 'triad', 'scale', 'rootFifth', 'extended'].includes(j.material) ? 'auto' : j.material,
    span: j.span === 'all' ? 'all' : 'one',
    where: j.where === 'neck' ? 'neck' : 'position',
    position: Number.isFinite(j.position) ? j.position : DEFAULT_JAM.position,
    // the long neck was one hand position wide at first; it starts at two now (once), then keeps the choice
    hands: !j.wideNeck ? 2 : j.hands === 2 || j.hands === 3 ? j.hands : 1,
    wideNeck: true,
    stringSet: Number.isFinite(j.stringSet) ? j.stringSet : DEFAULT_JAM.stringSet,
    pattern: PATTERNS.some((x) => x.id === j.pattern) ? j.pattern : DEFAULT_JAM.pattern,
    pace: ['quarter', 'eighth', 'triplet'].includes(j.pace) ? j.pace : DEFAULT_JAM.pace,
    grip: GRIP_STYLES.some((x) => x.id === j.grip) ? j.grip : DEFAULT_JAM.grip,
    gripMotion: j.gripMotion === 'climb' ? 'climb' : 'smooth',
    // v0.44 brought in the shapes-and-neck view: everyone sees it once, then their own choice is kept
    layout: !j.neckIntro ? 'neck' : j.layout === 'highway' || j.layout === 'tab' ? j.layout : 'neck',
    neckIntro: true,
    fingerings: j.fingerings !== false,
    notation: j.notation === 'staff' ? 'staff' : 'boxes',
    hear: j.hear !== false,
    motion: (j.motion as string) === 'sheet' || (j.motion as string) === 'page' ? 'sheet' : 'scroll',
    echoLevel: j.echoLevel === 2 || j.echoLevel === 3 ? j.echoLevel : 1,
    echoHint: j.echoHint === true,
  };
}

export interface Settings {
  chartText: string;
  /** Overrides of what the chart text says; null = follow the chart. */
  tempo: number | null;
  style: StyleId | null;
  /** The groove chosen within a genre (audio/grooves.ts). Only counts while `style` is set, so a new song starts with its own. */
  groove: string | null;
  layers: LayerId[];
  instruments: InstrumentId[];
  registers: Partial<Record<InstrumentId, string>>;
  focusFret: Partial<Record<InstrumentId, number | null>>;
  labelMode: LabelMode;
  mix: Mix;
  countIn: boolean;
  /** Where the music comes from: the built-in band (a YouTube mode was cut in v0.42; Recordings replaced it). */
  source: 'band';
  /** Video time (seconds) at which bar 1 of the chart starts. */
  barOneAt: number;
  /** Show the chart in concert pitch or as read by the first transposing instrument. */
  chartPitch: 'concert' | 'written';
  /** Colour the chart by key centre (ii–V–I's and key changes), and print the roman numerals under the chords. */
  keyColours: boolean;
  keyNumerals: boolean;
  /** What the scrolling player shows: the tune, or an exercise generated from the chords. */
  lineKind: LineKind;
  /** Show faded concert-pitch chords and notes in the lane (transposing instruments only). */
  concertGhost: boolean;
  /** Full screen: how much help the notes give, and how much music shows (1 = normal, higher = more). */
  /** How much a tune is made easier, by song title (see theory/ease.ts); a song not listed is as written. */
  ease: Record<string, number>;
  readHelp: 'names' | 'colour' | 'plain';
  readMore: number;
  /** Full screen: the music comes to you, or the whole page stands still; and whether a line follows along on the page. */
  readView: 'move' | 'page';
  pageLine: boolean;
  /** Drill builder choices, and whether the current chart was generated from them. */
  drill: DrillOptions;
  isDrill: boolean;
  /** Clarinet: small fingering under every note in the lane. */
  laneFingerings: boolean;
  /** Size of the now/next fingering panel. */
  fingerScale: number;
  voicingTab: 'piano' | 'guitar';
  pianoVoicing: string;
  guitarVoicing: string;
  /** Chord substitutions applied to the chart. */
  subs: SubId[];
  /** Reharmonise only one bar in every this many (1 = every bar). */
  reharmEvery: number;
  /** Play the song this many semitones away from its written key (0 = as written). */
  keyShift: number;
  /** Loop just these bars (counting from 0, both included), or null for the whole tune. */
  loop: [number, number] | null;
  /** Stop after this many times round (0 = keep going). */
  choruses: number;
  /** Each time round the tune: speed up by this many bpm, and move the key by this many semitones. */
  /** Every time round: tempo up, key moved, and (in the changes lab) on to the next version of the progression. */
  practice: { tempoStep: number; keyStep: number; nextVersion?: boolean; rotation?: Rotation };
  /** Piano: which hand(s) the lane, sheet music and keyboard show. */
  hands: 'right' | 'left' | 'both';
  /** Piano: show finger numbers. */
  pianoFingers: boolean;
  /** Has the player picked their instrument yet (shows the welcome screen until then). */
  chosen: boolean;
  /** Which part of the app is open. */
  tab: 'home' | 'play' | 'practice' | 'harmony' | 'jam' | 'listen' | 'tune';
  /** Jam Room: who is playing what, and how much help each gets. */
  jamPlayers: { part: string; help: Help; notes?: 'staff' | 'boxes'; show?: 'fits' | 'tune'; fingers?: boolean }[];
  /** Which set of starting choices `jamPlayers` was saved with. */
  jamPlayersV: number;
  /** The song chart, kept while a drill is loaded in its place. */
  songText: string;
  /** Night Keys (piano voicing highway) choices. */
  night: { mode: VoicingMode; melody: 'bars' | 'notes' | 'off'; hear: boolean; bass: boolean; view: HighwayView; jam: JamSettings };
  /** Today's session while it runs: its level, the day it was built for, and the step playing. */
  session: { level: number; day: number; step: number; routine?: 'session' | 'warmup' } | null;
  /** The level last chosen for a session. */
  sessionLevel: number;
  /** Read the clarinet as a B♭ instrument, or in concert pitch as if it were a C instrument. */
  clarinetReads: ClarinetReads;
  /** Play your part: the scrolling lane, the sheet music, or both. */
  partView: 'lane' | 'sheet' | 'both';
  /** How far the band jazzes up the written chords (0 = as written). */
  jazz: JazzLevel;
  /** Band part volumes. */
  levels: Levels;
  /** How human the band plays: 0 like a computer, 1 loose. */
  human: number;
  /** Light each note as it is played. */
  lightNotes: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  chartText: PRESETS[0].text,
  tempo: null,
  style: null,
  layers: ['chordTones', 'chordScale'],
  instruments: ['clarinet', 'guitar'],
  registers: {},
  focusFret: {},
  labelMode: 'names',
  partView: 'lane',
  mix: { drums: true, bass: true, keys: true, click: false, melody: true },
  countIn: true,
  source: 'band',
  barOneAt: 0,
  chartPitch: 'concert',
  keyColours: true,
  keyNumerals: true,
  lineKind: 'melody',
  concertGhost: true,
  ease: {},
  readHelp: 'names',
  readMore: 1,
  readView: 'move',
  pageLine: true,
  drill: DEFAULT_DRILL,
  isDrill: false,
  laneFingerings: true,
  fingerScale: 1,
  voicingTab: 'piano',
  pianoVoicing: 'lush',
  guitarVoicing: 'shell6',
  subs: [],
  reharmEvery: 1,
  keyShift: 0,
  loop: null,
  choruses: 0,
  practice: { tempoStep: 0, keyStep: 0 },
  hands: 'right',
  pianoFingers: true,
  chosen: false,
  tab: 'home',
  jamPlayers: [
    { part: 'clarinet', help: 'guide' },
    { part: 'guitar', help: 'shapes' },
  ],
  jamPlayersV: 2,
  songText: PRESETS[0].text,
  night: { mode: 'lush', melody: 'bars', hear: true, bass: true, view: DEFAULT_VIEW, jam: DEFAULT_JAM },
  jazz: 0,
  clarinetReads: 'bb',
  session: null,
  sessionLevel: 1,
  levels: DEFAULT_LEVELS,
  human: 0.5,
  groove: null,
  lightNotes: true,
};

const STORAGE_KEY = 'woodshed.settings.v1';

function load(): Settings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const saved = JSON.parse(raw) as Partial<Settings>;
    const tab = 'home' as const; // every visit starts by asking what you feel like playing
    // With friends used to open with four players, all on chord tones: start again with two, each on what suits them
    if (saved.jamPlayersV !== 2) {
      if (saved.jamPlayers) saved.jamPlayers = saved.jamPlayers.slice(0, 2).map((x) => ({ ...x, show: 'fits' as const, help: usualHelps(partOf(x.part))[0] }));
      saved.jamPlayersV = 2;
    }
    return { ...DEFAULT_SETTINGS, ...saved, tab, source: 'band', mix: { ...DEFAULT_SETTINGS.mix, ...(saved.mix ?? {}) }, drill: { ...DEFAULT_DRILL, ...(saved.drill ?? {}) }, night: { ...DEFAULT_SETTINGS.night, ...(saved.night ?? {}), view: cleanView(saved.night?.view), jam: cleanJam(saved.night?.jam) }, levels: { ...DEFAULT_LEVELS, ...(saved.levels ?? {}) } };
  } catch {
    // Storage can be unavailable (private mode, sandboxed previews) — just use defaults.
    return DEFAULT_SETTINGS;
  }
}

export function useSettings(): [Settings, (patch: Partial<Settings>) => void] {
  const [settings, setSettings] = useState<Settings>(load);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      /* not persisted; fine */
    }
  }, [settings]);

  const update = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), []);
  return [settings, update];
}
