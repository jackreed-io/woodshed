# Roadmap

## v0.1 — the core loop ✅ (Dec 2026)

Chart → follow it with the band or a YouTube video → see notes, notation and fingerings for clarinet, guitar, bass and keys → choose what to show with checkboxes. See the README for the full list.

## Phase 1 — daily driver

Make it the app that's open during every practice session.

- [ ] **iReal Pro import** (paste an `irealb://` link or load a playlist file) → instant library of standards
- [ ] Chart library: save, rename, search your own charts
- [ ] Play any chart in any key (transpose the chart itself; "all 12 keys" practice mode)
- [ ] Look-ahead: ghost the next chord's notes a beat or two early
- [ ] Guitar: CAGED / 3-note-per-string box shapes, chord-shape diagrams per chord
- [ ] Staff options: key signatures, show only one octave from the root, treble/bass choice
- [ ] Loop a range of bars; practice-tempo ramp (start slow, speed up each chorus)
- [ ] Better band: sampled piano/bass/drums, more styles (funk, ballad, 12/8, latin), volume sliders
- [ ] More instruments: alto/tenor sax, trumpet, flute, ukulele (each needs a transposition + fingering table)
- [ ] Per-video memory of tempo and bar-1 position for YouTube tracks
- [ ] Install as an app / work offline; deploy to a real URL

## Phase 2 — it listens

- [ ] Microphone tuner
- [ ] Live "you're playing ___" highlight on staff, fingering chart, fretboard, keys
- [ ] In/out feedback against the current chord or scale
- [ ] Exercises: "play the arpeggio of each chord as it comes" with a simple score

## Phase 3 — any song

- [ ] Upload an audio file: beat grid + automatic chord chart (browser-side first draft)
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
- YouTube mode was tested in a desktop browser engine, not yet on a phone.
