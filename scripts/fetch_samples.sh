#!/bin/bash
# Downloads the open-licensed instrument samples the band uses into public/samples/.
# Piano: Salamander Grand Piano by Alexander Holm (CC-BY 3.0), via github.com/Tonejs/audio
# Bass:  Musyng Kite acoustic bass (CC-BY-SA 3.0), via github.com/gleitz/midi-js-soundfonts
# Drums: Musyng Kite standard kit (CC-BY-SA 3.0), via github.com/paulrosen/midi-js-soundfonts
set -e
cd "$(dirname "$0")/../public/samples"
mkdir -p piano bass drums
S=https://raw.githubusercontent.com/Tonejs/audio/master/salamander
for n in A1 C2 Ds2 Fs2 A2 C3 Ds3 Fs3 A3 C4 Ds4 Fs4 A4 C5 Ds5 Fs5 A5 C6; do curl -sf -o piano/$n.mp3 $S/$n.mp3; done
F=https://raw.githubusercontent.com/gleitz/midi-js-soundfonts/gh-pages/MusyngKite/acoustic_bass-mp3
for n in E1 G1 Bb1 Db2 E2 G2 Bb2 Db3 E3 G3 Bb3; do curl -sf -o bass/$n.mp3 $F/$n.mp3; done
# General MIDI drum notes: C2 kick, Db2 side stick, D2 snare, Gb2 closed hat, Ab2 pedal hat, Bb2 open hat, Db3 crash, Eb3 ride, F3 ride bell
D=https://raw.githubusercontent.com/paulrosen/midi-js-soundfonts/gh-pages/MusyngKite/percussion-mp3
for n in C2 Db2 D2 Gb2 Ab2 Bb2 Db3 Eb3 F3; do curl -sf -o drums/$n.mp3 $D/$n.mp3; done
