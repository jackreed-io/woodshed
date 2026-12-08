# What's possible

Research notes from December 2026 on what can be built, how, and where the hard limits are.

## Summary

| Capability | Feasible? | How | Catch |
|---|---|---|---|
| Play along with any YouTube video, slowed down, chart in sync | **Yes — built** | Official IFrame Player API | Speed only in YouTube's steps (0.25×, 0.5×, 0.75×, 1×); you enter the chords |
| Thousands of ready-made charts | **Yes — easy** | Import iReal Pro links/playlists | — |
| "What note am I playing?" from the mic | **Yes** | Pitch detection in the browser | Reliable for one note at a time (clarinet, bass, single-note guitar); chords are harder |
| Auto-detect chords from an **audio file** | **Yes** | Beat tracking + chord recognition | Good on triads/7ths, shaky on rich jazz chords; always needs an "edit the chart" step |
| Auto-detect chords from a **YouTube link** | Technically yes | Needs a server that downloads the audio | Against YouTube's terms; fine as a personal local helper, risky as a public product |
| Transcribe a solo to notes | **Yes, roughly** | Open-source audio-to-MIDI model in the browser | Cleanest on solo instruments; needs clean-up |
| Sheet music file → coloured keys / lanes / fingerings | **Yes** | Import MusicXML or MIDI | — |
| *Photo/PDF* of sheet music → those views | Yes, with a server | Optical music recognition → MusicXML | Recognition errors; needs a correction step |
| Guitar-Hero-style scored play-along | **Yes** | Scrolling notes + mic pitch detection | Scoring chords on guitar is the hard part; single-note lines first |

## YouTube

The official [IFrame Player API](https://developers.google.com/youtube/iframe_api_reference) lets a page embed any embeddable video and control it: play, pause, seek, read the current time, and change playback speed. That is everything needed to keep a chart in step with a video, and it is how v0.1's YouTube mode works.

What it does **not** give is the audio. A web page cannot read the sound coming out of the embedded player, so chords can't be detected from the embed. Apps that show chords for a YouTube link (Chordify, Songscription) fetch and analyse the audio on their own servers. Doing the same means downloading from YouTube server-side, which its terms don't allow — workable for a private tool on your own machine, a real risk for anything public.

Speed is limited to the steps YouTube offers for the video (typically 0.25×, 0.5×, 0.75×, 1× and up). Finer control ("82%") and transposing the *sound* need the raw audio — i.e. an uploaded file, where both are easy.

## Charts without typing: iReal Pro import

iReal Pro charts are shared as `irealb://` links and HTML playlist files, and the community forums host thousands of them (the classic jazz-standards playlist alone is about 1,350 tunes). Open-source parsers exist: [ireal-reader](https://github.com/pianosnake/ireal-reader) turns a playlist into JSON with repeats and codas already unrolled, and [ireal-musicxml](https://github.com/infojunkie/ireal-musicxml) converts to MusicXML. Importing these is the fastest route to "pull up any song" for anything in the jazz/blues/pop-standards world. **This is the top Phase 1 item.**

## Chord detection from audio

- **Server / self-hosted, more accurate:** [ChordMini](https://github.com/ptnghia-j/ChordMiniApp) is an open-source Chordify-like app. Its [API docs](https://chord-mini-app.vercel.app/docs) describe beat detection (madmom or Beat-Transformer) and chord recognition with a CNN-LSTM model covering 301 chord labels, taking an uploaded audio file. It can be run locally.
- **In the browser, lighter:** chroma-based detectors such as the [chord-recognition](https://npmjs.com/package/chord-recognition) npm package (a TypeScript port of Stark & Plumbley's real-time algorithm) run entirely client-side but mostly distinguish major/minor-type chords.
- **Realistic expectation:** auto-detection gets you a first draft of the chart, placed on the beat grid; the editor is there to fix the jazz chords.

## Transcription (audio → notes)

- [Basic Pitch](https://github.com/spotify/basic-pitch-ts) from Spotify is an open-source (Apache-2.0) audio-to-MIDI model with a TypeScript version that runs in the browser, so audio never has to leave the device. It handles polyphony and pitch bends.
- [Songscription](https://songscription.ai/) is the commercial state of the art: audio, MIDI or YouTube links in; sheet music, tabs, MIDI and MusicXML out. It has no public API that turned up in research, but its **MusicXML/MIDI exports can be imported** into Woodshed (Phase 4). MusicRadar's review found it promising but concluded that people will still be doing the serious transcription work for now — so expect a draft, not a finished score.

## Sheet music in

- **MusicXML and MIDI files** are the clean path: MuseScore, Songscription and most notation apps export them. Rendering them, and re-drawing them as coloured piano keys, scrolling lanes or a clarinet-fingering playhead, is straightforward. The chord name over the keyboard can come from chord symbols in the file or be worked out from the notes sounding.
- **Photos and PDFs** need optical music recognition first. Open-source options: [Audiveris](https://github.com/Audiveris/audiveris) (mature, Java, AGPL, exports MusicXML; 5.11 released July 2026), [oemer](https://github.com/BreezeWhite/oemer) and [homr](https://github.com/liebharc/homr) (Python, built for phone photos). All run server-side and all make mistakes, so a correction step is part of the design.

## Listening to the player (the Guitar-Hero ingredient)

Monophonic pitch detection from the microphone is a solved problem in the browser (autocorrelation/YIN-style detectors). A clarinet is close to the ideal input: one note at a time, strong fundamental. That unlocks, in order: a tuner; "the note you're playing" lighting up on the staff and fingering chart; green/red feedback on whether it's in the current chord or scale; then timing and scoring against a scrolling target line. Guitar single-note lines and bass work the same way; strummed chords need polyphonic detection and are a later problem.

## Clarinet specifics

- B♭ clarinet reads a major 2nd above concert pitch (band in A → you read B).
- The fingering table covers written E3–G6. Standard fingerings were cross-checked note by note against the [Woodwind Fingering Guide](https://www.wfg.woodwind.org/clarinet/) (there is an automated test for this).
- The same table serves bass clarinet and other Boehm sizes later; saxes, flute and trumpet each need their own table and diagram.

## Hard limits worth knowing now

1. No automatic chords straight from a YouTube embed (see above).
2. Automatic chords and transcriptions are drafts; the app must make correcting them quick.
3. Built-in band sounds are synthesised in v0.1. Sampled instruments are a quality upgrade, not a feasibility question.
4. A phone browser adds a little audio latency; scoring in a game mode has to allow for it (calibration tap).
