# What the best learning apps do (and what Woodshed borrows)

Survey from December 2026. Sources are linked; app features change often.

## Patterns worth stealing

| Pattern | Who does it | In Woodshed |
|---|---|---|
| **Notation that scrolls to a play line** while a band plays | Simply Piano, Skoove, Jazz Licks | ✅ v0.2 play-along lane (real staff, duration bars) |
| **Score and "falling notes" together**, so following shapes still builds reading | research prototypes reviewed in [Frontiers in VR](https://www.frontiersin.org/journals/virtual-reality/articles/10.3389/frvir.2023.1207397/full) | ✅ lane is drawn on the staff; falling-note keyboard view queued |
| **Light-up keys** showing what to press | [ROLI Piano M](https://roli.com/product/airwave-learn), PianoVision | ✅ v0.2 current note lights on keyboard, fretboard and fingering card |
| **It listens** — mic or MIDI, instant pitch/rhythm feedback | Skoove, Simply Piano, Flowkey; [tonestro](https://apps.apple.com/us/app/tonestro-learn-to-play-music/id1365630760) for clarinet and other winds | ⏭ next up: mic pitch detection |
| **Wait mode** — the music pauses until you play the right note | Flowkey | ⏭ with mic listening |
| **Loop by dragging across the notes, click a note to jump, slow down without changing pitch** | [Soundslice](https://www.soundslice.com/features) | ⏭ lane interactions |
| **Notation synced to a real recording/video** | Soundslice | ◐ YouTube follow mode syncs the chart; note-level sync later |
| **Guide-tone targets**, graded on voice-leading | "Jazz Guitar" practice-coach app | ◐ v0.2 generates the guide-tone line; grading needs the mic |
| **Scale suggestions per chord**, chord diagrams, huge chart library, MusicXML export | [iReal Pro](https://apps.apple.com/us/app/298206806) | ✅ scales per chord with reasons; ✅ MusicXML import; ⏭ direct iReal link import |
| **Real recordings of standards with mutable players** | Quartet | Later (needs stems; see POSSIBILITIES) |
| **Camera hand tracking + AI coach** | [ROLI Airwave](https://techcrunch.com/2024/10/08/roli-airwave-system-uses-ai-and-hand-tracking-to-teach-piano) | Not planned — dedicated hardware |
| **Mixed-reality notes falling onto your real keys** | [PianoVision](https://www.meta.com/experiences/5271074762922599/) on Meta Quest | Not planned — headset |

## Notes on the piano hardware/software combos

- **ROLI** pairs a light-up keyboard with an infrared camera unit (Airwave) that tracks both hands, and layers a conversational "AI Music Coach" on top (in beta). The interesting part for us isn't the hardware, it's the principle: show *where* to play on the instrument itself, and react to what was actually played.
- **PianoVision** aligns a virtual keyboard to a real one in a headset and drops notes onto the keys; it reads a MIDI keyboard for feedback and imports MIDI files. Reviewers like it but note it doesn't teach sight-reading by itself — which is exactly why Woodshed keeps the staff in every view.
- **Flowkey / Skoove / Simply Piano** all listen through the microphone (Flowkey also MIDI). Skoove's pitch is "real musical literacy" — sheet music from the first lesson rather than only coloured dots. Same bet as ours.
- **tonestro** proves the mic approach works for clarinet specifically: live pitch and rhythm feedback, fingering charts, tuner.

## Jazz play-along landscape

- **iReal Pro** is the standard: chart library, backing band, scale suggestions, tap-a-chord diagrams. No melodies.
- **Quartet** sells real studio recordings of standards with each player mutable, plus loop and slow-down.
- **Jazz Licks** scrolls phrases along with sheet music and backing and handles transposing instruments.
- **Erskine Jazz Essentials** ships lead sheets in C, B♭ and E♭ — and, tellingly, leaves the melodies of well-known standards for you to find in a Real Book.

That last point is the pattern across the field: apps ship the **changes** freely and leave the **melodies** to the player, because most standards' melodies are still under copyright. Woodshed follows suit: the bundled demo tune is an original, and real tunes come in through **MusicXML import** of lead sheets you already have. Tunes old enough to be public domain could be bundled later, one by one, after checking dates.

## What this changes in the plan

1. The lane (done in v0.2) is the centre of the app, not a side view.
2. **Listening is the next big step** — it unlocks feedback, wait mode and guide-tone grading at once, and clarinet is the easiest instrument to do it for.
3. Lane interactions from Soundslice (jump, loop, speed trainer) are cheap and high value.
4. A MIDI-keyboard input path makes the keys side as responsive as the piano apps.
