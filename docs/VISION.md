# Vision

*Captured from Jack's original brief (7 Dec 2026). This is the source of truth for what the app is for; the roadmap is derived from it.*

## The itch

Practising a song currently means hopping between apps:

- **Chordify** — the daily driver. Search any song on YouTube, it pulls the video in with the chords, you can slow it down, switch views, and transpose the *chords* (not the audio). Play along on bass, guitar or keys.
- **iReal Pro** — similar, but with a band you control: instruments, rhythms, drums.
- **Songscription** — generates sheet music from YouTube videos or audio files.

None of them is an **improviser's helper**. That's the gap.

## The core idea

Pull up any song, pick the instrument in your hands, and tick what you want to practise — like checkboxes: chord arpeggios, scales, chord shapes. As each chord comes up, the app shows that material for your instrument: the notes, how they look on the staff (so you learn to read), and how to finger them.

> "Let's say I put down a concert-key backing track and I want to jam along on clarinet. I need to know what the right keys are, what the right notes and the right fingerings are."

It should be the best visual learning aid possible for the instrument.

## Every idea, and where it stands

| # | Idea | Status |
|---|------|--------|
| 1 | Follow a chord chart while it plays | ✅ v0.1 |
| 2 | Pull in any YouTube video and play along | ✅ v0.1 (you supply the chords; see 12) |
| 3 | Slow the track down | ✅ v0.1 — band: any tempo; YouTube: 0.25×–1× in YouTube's fixed steps |
| 4 | Transpose the chords, not the sound | ◐ v0.1 transposes for the instrument (B♭); "play this chart in another key" is Phase 1 |
| 5 | iReal-style band with changeable rhythms/instruments | ◐ v0.1 has four feels and per-part mute; better sounds and more styles in Phase 1 |
| 6 | Checkbox toggles: chord arpeggios, scales, chord shapes | ✅ v0.1 (arpeggios, guide tones, chord scales, key scale, pentatonics, blues); guitar chord *shapes* in Phase 1 |
| 7 | Toggle: all notes in the key / just blues / just pentatonic / just chord tones | ✅ v0.1 |
| 8 | Works for whatever instrument I'm playing — clarinet, guitar, bass, keys | ✅ v0.1 |
| 9 | Several instruments at once (e.g. clarinet and guitar) | ✅ v0.1 |
| 10 | Concert-key track → right notes for B♭ clarinet | ✅ v0.1 |
| 11 | Fingerings shown as the notes come up | ✅ v0.1 (clarinet E3–G6 with alternates) |
| 12 | Learn to read music along the way | ✅ v0.1 (colour-coded staff above every fingering); key signatures and rhythm reading later |
| 13 | Guitar soloing: shapes and notes that fit in a given place on the neck | ◐ v0.1 has full-neck dots + position focus; CAGED/3-note-per-string boxes in Phase 1 |
| 14 | Chords detected automatically from a song (Chordify / Songscription style) | Phase 3 |
| 15 | Guitar-Hero-style game: play along, transcribe solos, get scored | Phase 2 (listening) → Phase 5 (game) |
| 16 | Sheet music in → easier views out (Guitar-Hero lanes, coloured piano keys) | Phase 4 |
| 17 | Coloured-piano-key view that also **shows the chord name** (the YouTube piano videos usually don't) | ◐ v0.1 keyboard always shows the chord; falling-note version in Phase 4 |

## Design principles

1. **Concert pitch in, your instrument out.** Charts and tracks are always in concert pitch; each instrument panel does its own translation.
2. **Colour means function.** Root, 3rd, 5th, 7th, extensions and blue notes keep the same colour on the staff, the fretboard, the keyboard and the fingering cards.
3. **Staff first.** Every view sits under real notation so reading comes for free.
4. **Explain the choice.** When the app picks a scale it says why ("Dominant 7th chord → Mixolydian").
5. **Usable on a phone on a music stand.** The current chord stays pinned to the top of the screen.
