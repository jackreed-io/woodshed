#!/bin/bash
# Downloads the open-licensed instrument samples the band uses into public/samples/.
# Piano: Salamander Grand Piano by Alexander Holm (CC-BY 3.0), via github.com/Tonejs/audio
# Bass:  FluidR3_GM acoustic bass by Frank Wen (MIT), via github.com/gleitz/midi-js-soundfonts
# Drums: Tone.js "acoustic-kit" (MIT), via github.com/Tonejs/audio
set -e
cd "$(dirname "$0")/../public/samples"
S=https://raw.githubusercontent.com/Tonejs/audio/master/salamander
for n in A1 C2 Ds2 Fs2 A2 C3 Ds3 Fs3 A3 C4 Ds4 Fs4 A4 C5 Ds5 Fs5 A5 C6; do curl -sf -o piano/$n.mp3 $S/$n.mp3; done
F=https://raw.githubusercontent.com/gleitz/midi-js-soundfonts/gh-pages/FluidR3_GM/acoustic_bass-mp3
for n in E1 G1 Bb1 Db2 E2 G2 Bb2 Db3 E3 G3 Bb3; do curl -sf -o bass/$n.mp3 $F/$n.mp3; done
D=https://raw.githubusercontent.com/Tonejs/audio/master/drum-samples/acoustic-kit
for n in kick snare hihat; do curl -sf -o drums/$n.mp3 $D/$n.mp3; done
