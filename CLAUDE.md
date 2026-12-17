# Woodshed — notes for future sessions

Jam-along practice aid (see README.md and docs/VISION.md for the why).

## Ground rules

- **Five tabs:** Songs (id `play`), Practice (`practice`, with the Quick warm-up and Today's session cards for clarinet), Jam, Recordings (`listen`), Chords (`harmony`). The YouTube follow mode and the Games tab were cut in v0.42 (they're in git history); a saved `tab: 'games'` loads as Practice. Keep the app this size: ask before adding a tab.

- **Looping is done on the chart**: `LoopChart` (whole song as bars; drag across to loop, tap one bar). It's in `SongMenu` and, while a night view is paused, floats over the road in `PausedLoop` (built in App as `nightLoop`, chords shifted to the player's reading). `useRoadDrag` (`src/components/roadDrag.ts`) gives every night road tap-to-pause, drag-to-scrub while paused (App's `scrubTo`/`scrubBeat`), and on sideways roads a vertical swipe for the next/previous piece.
- Guitar/bass layouts: `jam.layout` is `'neck'` (default since v0.44: `drawFretRoad` with no road, a chord lane on top, `shapeTrack` chord diagrams from `gripChoices()` for 6-string guitar, approach rings for timing, dots labelled with `jobText()`), `'tab'` or `'highway'`. The Jam Room's fretted panels use `'neck'` too. `cleanJam` must list every jam setting or it is lost on reload.
- Guitar/bass: `jam.hands` (1–3 positions) widens the box via `handSpan()`; `rootFifth` is a jam material. Sight-reading: `newPiece(level, seed)` in `sightread.ts` makes fresh pieces (ids `new-L-seed`, title `New piece no. N (level L)` so `sightPieceOf` recognises the text); `sightById` finds either kind. Learn it in pieces: `learnSteps()` in `src/theory/learn.ts`, strip in `LearnPieces.tsx`, marks in localStorage `woodshed.learn.v1`.
- **Concert pitch is the source of truth.** Charts and chord symbols are stored in concert pitch. Each instrument translates with `writtenContext()` (`written = concert + transpose`). Never store written-pitch harmony.
- **The chart text is the song as written.** Playing it in another key or looping some bars happens after parsing (`src/theory/arrange.ts`: `transposeChart`, `sliceChart`), then reharmonisation; nothing rewrites the text.
- **Theory code stays pure.** `src/theory/`, `src/instruments/` (except components) and `src/audio/patterns.ts` have no DOM or audio imports and are unit-tested. New musical behaviour gets a test.
- **Colour = function** (`src/theme.ts`). Every view uses the same role colours. Night Keys is the exception: it has its own night palette in `src/components/highway.ts` (one hue per chord, or `JOB_HUES` per chord degree).
- The night views: `NightKeys` (piano voicings) and `NightJam` (clarinet, guitar, bass) share `NightViewPanel` and the road options in `highway.ts`; `fretRoad.ts` draws the guitar road (neck across the bottom, with either sideways tab or one lane per fret above it) and `sideRoad.ts` the sideways clarinet road (note ladder on the left, boxes or staff). What goes on the jam road is worked out in `src/theory/jam.ts`, in the pitch the player reads. Practice patterns (rated 1–5) are in `src/theory/practice.ts`; guitar chord-shape styles are `GRIP_STYLES` in `jam.ts`. `SongMenu` (song, key, tempo, loop, reharmonise) is shared by the Play tab and the night views. The Band menu's jazzier chords are `jazzUp()` in `src/theory/jazzup.ts`, applied to the chart being played after key change and loop, before reharmonisation. Today's session (a five-step routine that moves on by itself) is planned in `src/theory/session.ts` and run in App (`loadSessionStep`, `sessionNext`). The Jam tab (`JamTab`) opens the Jam Room (`JamRoom.tsx`: one panel per player, instruments in `src/instruments/parts.ts`) and Echo (`src/theory/echo.ts`, a `play: 'echo'` mode on the clarinet road; `fade` on a road event dims or hides a note). Sight-reading pieces are in `src/theory/sightread.ts`: written as scale degrees, built into ordinary concert-pitch chart text, levelled by the notes a clarinettist reads (`tests/sightread.test.ts` checks the written range of each level).
- **Night views have one menu** (`NightMenu` in `src/components/NightMenu.tsx`, tabs built in each view as `menuTabs`, groups with `MenuGroup`). Put new night-view options in a tab there, not in the top bar: the bar is play, stop, tempo, Menu, exit (and the clarinet's Reads pill).
- **Main-screen options go in a `Fold`** (`src/components/Fold.tsx`): one line with a summary of how it is set, opened with a tap, remembered. Don't add always-open option rows to Play along.
- **Drop-downs use `Pick`** (`src/components/Pick.tsx`), not a controlled `<select>`: the app re-renders on every step the band plays, and React rewrites a controlled select's option each time, which makes an open list jump or close.
- **The clarinet can be read in C** (`CLARINET_IN_C` in `src/instruments/defs.ts`, chosen with `instrumentDef(id, settings.clarinetReads)`): `transpose` is 0, so everything is concert pitch, and `fingerShift` (2) is added to a note as read before any fingering lookup or range limit. Never call `clarinetFingerings()` with a read note without adding `def.fingerShift ?? 0`. Sight-reading titles and hints name notes in braces (`{E}`) so they can be worded for either reading.
- The scrolling staff (`drawSideRoad` with `notation: 'staff'`) draws a treble clef and the `keySig` it is given (`keySignature()` in `keys.ts`, of the written key); `staffAccidentals()` decides which notes show ♯/♭/♮ (key signature, carried to the bar line) and is tested in `tests/keysig.test.ts`.
- When the scrolling staff carries one line of music (every event a single note, none overlapping), `drawSideRoad` engraves it with `engraveBar()` (note values, rests, ties) and `beamGroups()` from `src/theory/engrave.ts`, the same engraver as the sheet view; stacked chord tones keep plain heads.
- The night clarinet's Sheet view is the ordinary `SheetMusic` component (VexFlow) turned dark with a CSS invert, so colours in `.night-sheet` are chosen for how they look after inversion.
- Jam Room fingerings: `PartFingering` (clarinet via `clarinetFingerings`, trumpet/sax/violin/flute from `src/instruments/otherFingerings.ts`, tested in `tests/other-fingerings.test.ts`) shown by `FingerStrip` beside each panel's road. Echo's from-memory round passes `-(1000 + note)` instead of `-1` when its fingering hint is on.
- **Listen** (`ListenTab`, `ListenPlayer`, `listenKeys.ts`): the player's own recordings and their analysis (`ListenAnalysis` in `src/theory/listen.ts`, tested in `tests/listen.test.ts`), kept on the device in IndexedDB (`src/state/listenStore.ts`). The recording's clock drives everything (`beatAt`/`timeAt` over its beat list); chords and keys are per beat, concert pitch. Analyses are made with `scripts/listen/analyze.py`. Never commit analyses of other people's songs.
- **Play along** (`ListenPlayAlong.tsx`): a recording's melody/bass line (`parts`, else `melody`) or chord tones on the clarinet road, in the chosen part's written pitch; the line is put on the beat grid with `quantizeLine()` and moved into range with `octaveInto()` (`src/theory/listen.ts`, tested). Road beats are the recording's beat index minus `firstDownbeat`.
- Clarinet fingerings live in `src/instruments/clarinetFingerings.ts`; `tests/clarinet-reference.test.ts` cross-checks them against the Woodwind Fingering Guide. Keep both in step.
- VexFlow is pinned to 4.2.x on purpose (glyphs are embedded, rendering is synchronous). `StaffRow` positions notes by hand; see the constants at the top of that file before touching it.

## Before calling something done

```bash
npm test && npm run build
```

**Every update gets a dev log entry.** Add a section at the top of `docs/DEVLOG.md` (what changed, in plain words, with a screenshot of each new thing saved in `docs/screenshots/`), then rebuild the dev log page with `python3 scripts/devlog_page.py <folder>` and republish it. Jack loses track of what's been added without this.

Then look at it: run `npm run preview` and screenshot desktop (1180px) and phone (390px) widths. Jack likes seeing screenshots of each update — refresh `docs/screenshots/` when the UI changes.

## Where next

docs/ROADMAP.md → "The queue". Top item: automatic chords from an audio file.

Bundled tunes: only melodies first published before 1929 (US public domain) may be written out; otherwise ship changes only or have the user import their own lead sheet.
