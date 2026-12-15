# Listen analysis

Turns a recording into a `.woodshed.json` for the Listen tab: beats and bars, chords per beat
(with a confidence), keys with modulations, every note (Basic Pitch, polyphonic) and a guess
at the melody. Concert pitch.

```bash
pip install --break-system-packages librosa onnxruntime
pip install --break-system-packages --no-deps basic-pitch   # its pinned deps don't build on new Pythons; the ONNX model ships in the package
ffmpeg -i "Song.mp3" -ac 1 -ar 22050 song.wav
python3 analyze.py song.wav "Song title" Song.woodshed.json
```

Name the output after the audio file (`Song.mp3` + `Song.woodshed.json`) and add both in Listen.

`synth_test.py` makes a test song with known chords and a key change (C major to E♭ major),
analyses it and scores it. Last run: right root 91%, root and major/minor 86%, exact chord 57%
(sevenths are the usual miss: overtones suggest a maj7 that isn't played), key change found.

How it works:
- **Beats**: librosa's beat tracker. Bars assume 4 beats; where they start is taken from where a first chord pass changes chords most.
- **Chords**: per beat, a blend of a constant-Q chroma of the harmonic part and a chroma of the transcribed notes, plus a bass chroma. Scored against 10 chord qualities × 12 roots, with a bonus for chords in the current key and for the bass being a chord tone, then a Viterbi pass so changing chord costs something (less on a bar line).
- **Keys**: Krumhansl–Kessler profiles over a 32-beat window, Viterbi-smoothed; sections under 4 bars are merged.
- **Confidence** (`fit` per chord): the share of the transcribed notes, by time × loudness, that are chord tones.
- **Melody**: the top note of each onset cluster in a singing range, with isolated jumps removed. A guess: good on piano and clear leads, rough under a full band.

Transcriptions of other people's songs are not committed (see CLAUDE.md on bundled tunes).
