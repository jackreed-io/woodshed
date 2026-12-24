# Roadmap

## v0.1 — the core loop ✅ (Dec 2026)

Chart → follow it with the band (or follow a real recording in Recordings) → see notes, notation and fingerings for clarinet, guitar, bass and keys → choose what to show with checkboxes. See the README for the full list.

## v0.2 — the play-along lane ✅ (Dec 2026)

Scrolling staff lane with melody or generated arpeggio / scale / guide-tone lines, audible lead line, current-note highlight in every view, MusicXML lead-sheet import, original demo tune.

## v0.3 — drills, sheet music, full screen ✅ (Dec 2026)

Drill builder (scales, arpeggios, chromatics, six patterns, one key or all twelve), engraved sheet music under the lane, full-screen practice view, per-bar keys, piano parity for all of it.

## v0.4 — voicings ✅ (Dec 2026)

Piano and guitar jazz voicings for every chord, fingerings under lane notes, resizable fingering panel, degree colours instead of grey, dev log.

## v0.5–0.6 ✅ (Dec 2026)

Sampled band with walking bass and voice-led comping; full-range clarinet drills; substitution lab; voicing trainer.

## v0.7–0.9 ✅ (Dec 2026)

Piano track; instrument-first tabs; Reharm Rush; Night Keys; Bye Bye Blackbird; ballad feel and recorded kit; Night Keys key lanes, looks and View panel; note names on notes and colour by note job. Night road for clarinet, guitar and bass. Clarinet sideways with staff and fingerings; guitar neck view with arpeggios, triads, scales; reharmonise by degrees.

## v0.56 — practice that shows you improving ✅ (Dec 2026)

A three-step plan every day on every instrument, a ten-day course from three notes to plain notation, "how did that go?" after playing, tempos going up over time. Next here: set lists; the course's days 11–20; a lesson a teacher can send (a plan as a share code).

## v0.57 — Home, Jam, and tunes everyone knows ✅ (Dec 2026)

What a full test of every feature says is still missing, most useful first:
1. **Chords from your own recording, inside the app.** Today the analysis is made outside it.
2. **More written tunes.** Ten so far, plus the sight-reading pieces; anything older than 1929 is allowed.
3. **Echo on guitar, bass and keys.** Clarinet only today.
4. **Set lists.**
5. **The course after day 10.**

## The queue (in order)

**Listen (v0.34, started):** recordings with a chord grid, keys and modulations, falling notes and a melody guess, from an analysis made by `scripts/listen/analyze.py`. Next, in order: (1) the analysis inside the app (Basic Pitch has a browser version; chords and keys are light enough for the browser); (2) play along on any instrument with the recording as the band: turn the analysis into a chart with a beat map so the night views, the Jam Room and Echo follow the recording's clock; (3) fix a chord or note by hand; (4) slash chords and separating the voice before taking the melody; (5) loop a section, transpose the recording.

**Done in v0.67, on the device: chords from a song, automatically ("the Chordify part").** Drop in an audio file → beat grid and chord chart → straight into Play along and Night Keys. A browser-only first version (chroma-based, triads and 7ths) is feasible; better accuracy needs a small analysis server (see POSSIBILITIES.md). Doing it straight from a YouTube link needs that server to fetch the audio, which YouTube's terms don't allow for a public app.

Open on the night views: which guitar layout to keep as the default (Tab or Highway); a treble clef and key signature on the clarinet staff; pentatonic and blues as a fourth thing to work on.

**Jam, not yet here (v0.28):** Echo on guitar, bass and piano; Echo or the tune inside a Jam Room panel; phones as per-player screens or a remote; listening through the microphone to say whether a phrase was right; per-player range and neck position; more Jam Room instruments (cello, trombone, voice).

**Navigation, next steps (audit 8 Dec):** a shorter Play along page on phones (two columns on wide screens, "Notes that fit" folded); merge the Chords & harmony substitution list with the Reharmonise levels; (v0.42: five tabs, Games and the YouTube follow mode cut.)

**Reading in C and the sheet view, not yet here:** check the little-finger key drawings against a printed chart; the Sheet view for guitar (tab) and Night Keys; more than one bar per line on a phone; a clef on the scrolling staff; alternate fingerings in the night view (the book's "or" fingerings); pieces written for guitar keys (E, A, D, G) so a clarinet read in C can drill the fingerings jams actually use.

**Band, not yet here (asked for 8 Dec):** more feels (waltz, funk, Latin, two-feel); jazz changes that also check the melody; minor-key turnarounds; how busy the piano comps; band volume sliders in the Band menu.

**Sight-reading, not yet here:** a clef and key signature on the night staff; real note values (stems, flags, rests) on the night staff; the Sight-read list for guitar, bass and piano, with levels that suit each; listening through the microphone and marking notes right or wrong; generated pieces so there is always something unseen; more tunes (blues heads, klezmer, simple jazz lines).

**Practice, not yet here (asked for 8 Dec):** inversion practice on piano in Night Keys (closed 7th chords and rootless shapes through their inversions); altered and other extended guitar shapes (7♯9, 7♭9, 6/9, m11, quartal); chord shapes for bass; more patterns (enclosures from above and below, triad pairs, three-notes-per-string scales across the neck); a guided pathway that moves you up the levels day by day and remembers what you have done; looping by tapping bars on the chart or the road; editing or importing a song from inside the night views; scoring what you play.

**From iReal Pro, not yet here:** set lists; exporting a chart as PDF or MusicXML and the band as audio or MIDI; more styles (latin, funk, waltz); tap a chord in the chart to see its piano and guitar shapes. Already here: backing band with styles and a mixer, count-in, transposing-instrument charts, chord voicings, scale suggestions, a chart editor, and (v0.16) any key, tempo, loop, times round, and tempo/key steps each time round.

**Party split-screen (Jack's idea, not urgent):** cast the app to a TV or projector and give every friend their own view of the same chart, like split-screen in a video game. Each pane is the night road for one instrument, all following the same band. Wanted to start: clarinet, violin, guitar, flute, trumpet, alto saxophone, piano. Needs new instruments first (violin and flute in concert pitch, trumpet in B♭, alto sax in E♭, each with a fingering or position picture), then a pane layout for two to six players.

Night Keys ideas not yet built: a still "next chord" card showing the hand shape, voice-leading threads between chords (which notes move, which hold), a chord gate joining each hand, wait-for-you mode, key-press animation.

Then: more public-domain standards with melodies (pre-1929 tunes); MIDI keyboard scoring tried on real hardware; Night Keys for left-hand-only practice and for guitar grips; guitar track.


v0.7 ✅ piano track: fingering engine, hands, grand staff, beginner drills.

Mic listening is parked. Next up: **guitar track** (scale and arpeggio box shapes with fret-hand fingers, CAGED positions), **clarinet upper altissimo** fingerings, a **substitution quiz**, and **MIDI keyboard** input (wait mode, scoring, trainer input from a real keyboard), then the **piano track** (finger numbers, left hand, grand staff), then a **substitution quiz** ("which sub is this?") and ii–V–I voicing runs against the band.


00. **Voicing game.** "Play G13, rootless, 7th on the bottom" → tap it on the on-screen keyboard or fretboard (MIDI keyboard later), instant check, streaks; then whole ii–V–I's against the band.
00b. **Substitution lab.** One-tap reharmonisations of any chart, each explained and audible: secondary dominants, tritone subs, added ii–Vs, backdoor dominants, passing diminished chords, borrowed minor iv; then a "spot / choose the substitution" quiz. Voicings shown in the full-screen view and used by the band's piano.

0. **Piano track** (for Jack and his parents): finger numbers on scales and arpeggios (both hands), a left-hand/bass-clef line and grand staff, two-hand lane, five-finger-position starter drills, MIDI keyboard listening with wait mode. A perspective "highway" skin for the lane with hit ratings ("Perfect / Good / Miss") once listening exists.
0b. **Practice log** — which drills, keys and tempos you've done, and a "what to practise next" suggestion so all keys get covered.

1. **It listens (clarinet first).** Microphone pitch detection → tuner, live "you're playing ___" on the lane and fingering chart, right/wrong colouring, then **wait mode** (the lane pauses until you play the note) and a per-chorus score.
2. **Lane interactions.** Tap the lane to jump there, drag to loop a few bars, tempo trainer (start slow, +5 bpm each pass), swing-aware note positions.
3. ~~**Direct iReal Pro import.**~~ Done in v0.50: paste an `irealb://` link or open a playlist file; the songs go to *My songs*.
4. **Chart library.** Save, rename and search your charts; remember tempo and key per chart.
5. **MIDI keyboard input** for keys — same feedback and wait mode without the mic.
6. **Falling-notes keyboard view** with the chord name always shown, driven by the same lane data.
7. **Guide-tone targets** — hit the 3rd/7th on each change, graded (needs #1).
8. **Play any chart in any key**; lead sheets shown in C, B♭ or E♭.
9. **Guitar shapes** — CAGED / 3-note-per-string boxes and chord-shape diagrams.
10. **Full-score view** for imported MusicXML (stems, beams, rests) with the same playhead; unroll repeats and codas.
11. **Better band** — sampled piano/bass/drums, more feels, volume sliders.
12. **Deploy + install as an app**; Playwright smoke test in CI.

## Phase 1 — daily driver

Make it the app that's open during every practice session.

- [x] **iReal Pro import** (paste an `irealb://` link or load a playlist file) → your own library of standards (v0.50, with search, stars, recents, share codes and backup)
- [ ] Chart library: save, rename, search your own charts
- [ ] Play any chart in any key (transpose the chart itself; "all 12 keys" practice mode)
- [ ] Look-ahead: ghost the next chord's notes a beat or two early
- [ ] Guitar: CAGED / 3-note-per-string box shapes, chord-shape diagrams per chord
- [ ] Staff options: key signatures, show only one octave from the root, treble/bass choice
- [ ] Loop a range of bars; practice-tempo ramp (start slow, speed up each chorus)
- [ ] Better band: sampled piano/bass/drums, more styles (funk, ballad, 12/8, latin), volume sliders
- [ ] More instruments: alto/tenor sax, trumpet, flute, ukulele (each needs a transposition + fingering table)
- [ ] Install as an app / work offline; deploy to a real URL

## Phase 2 — it listens

- [ ] Microphone tuner
- [ ] Live "you're playing ___" highlight on staff, fingering chart, fretboard, keys
- [ ] In/out feedback against the current chord or scale
- [ ] Exercises: "play the arpeggio of each chord as it comes" with a simple score

## Phase 3 — any song

- [x] Upload an audio file: beat grid + automatic chord chart (browser-side first draft)
- [ ] Self-hosted analysis helper for better chords (and, for personal use, YouTube links)
- [ ] Quick-fix chart editor on top of the detected chords
- [ ] For uploaded audio: any slow-down percentage, pitch shift, bar looping
- [ ] Stem separation: mute the soloist, or solo them to study the line

## Phase 4 — notation in

- [ ] Import MusicXML / MIDI (MuseScore, Songscription exports)
- [ ] Full score rendering with a moving playhead
- [ ] Falling-note keyboard view **with the chord name shown**
- [ ] Tab / fretboard lane and clarinet-fingering playhead from the same file
- [ ] Photo/PDF → MusicXML via optical music recognition, with a correction step

## Phase 5 — the game

- [ ] Guitar-Hero-style lane: notes scroll to a hit line, mic scores pitch and timing
- [ ] Transcribe a solo from audio into a playable lane
- [ ] Call-and-response and "fill the gap" improvisation games
- [ ] Streaks, per-tune progress, slow-down-and-loop on the bars you miss

## Known gaps in v0.1

- Band sounds are simple synths.
- No repeats/codas in the chart format (write the form out; the chart loops).
- One alternate set of clarinet fingerings; no trill or extended-altissimo fingerings.
- The JS bundle is large (~470 KB gzipped) because notation and audio libraries load up front; split later.
