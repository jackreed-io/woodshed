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

# Clarinet, flute, saxes, trumpet and jazz guitar for the player's own line: Musyng Kite (CC-BY-SA 3.0), via gleitz. Changes made: mixed to mono,
# levels matched, and the horns' held part looped out to 8 seconds (scripts/make_lead_samples.py; needs ffmpeg and numpy).
M=https://raw.githubusercontent.com/gleitz/midi-js-soundfonts/gh-pages/MusyngKite
T=$(mktemp -d)
for n in D3 F3 Ab3 B3 D4 F4 Ab4 B4 D5 F5 Ab5 C6; do curl -sf -o "$T/cl-$n.mp3" $M/clarinet-mp3/$n.mp3; done
for n in C4 Eb4 Gb4 A4 C5 Eb5 Gb5 A5 C6 Eb6; do curl -sf -o "$T/fl-$n.mp3" $M/flute-mp3/$n.mp3; done
for n in Db3 E3 G3 Bb3 Db4 E4 G4 Bb4 Db5 E5; do curl -sf -o "$T/as-$n.mp3" $M/alto_sax-mp3/$n.mp3; done
for n in Ab2 B2 D3 F3 Ab3 B3 D4 F4 Ab4 C5; do curl -sf -o "$T/ts-$n.mp3" $M/tenor_sax-mp3/$n.mp3; done
for n in E3 G3 Bb3 Db4 E4 G4 Bb4 Db5 E5 G5; do curl -sf -o "$T/tp-$n.mp3" $M/trumpet-mp3/$n.mp3; done
for n in E2 Ab2 C3 E3 Ab3 C4 E4 Ab4 C5 E5; do curl -sf -o "$T/gt-$n.mp3" $M/electric_guitar_jazz-mp3/$n.mp3; done
for n in G3 Bb3 Db4 E4 G4 Bb4 Db5 E5 G5 Bb5; do curl -sf -o "$T/fd-$n.mp3" $M/violin-mp3/$n.mp3; done
HERE=$(pwd); SCRIPT="$HERE/../../scripts/make_lead_samples.py"
(cd "$T" && python3 "$SCRIPT"); for d in clarinet flute alto-sax tenor-sax trumpet guitar fiddle; do mkdir -p $d; cp "$T"/out/$d/*.mp3 $d/; done

# Open strings for the tuning page: violin from the FatBoy soundfont (CC-BY-SA 3.0) and nylon guitar, as the ukulele, from Musyng Kite
# (CC-BY-SA 3.0), via gleitz. Changes made: vibrato taken out, put exactly at A = 440, the violin's notes lengthened.
V=https://raw.githubusercontent.com/gleitz/midi-js-soundfonts/gh-pages/FatBoy
U=$(mktemp -d)
for n in G3 D4 A4 E5; do curl -sf -o "$U/fd-$n.mp3" $V/violin-mp3/$n.mp3; done
for n in G4 C4 E4 A4; do curl -sf -o "$U/uk-$n.mp3" $M/acoustic_guitar_nylon-mp3/$n.mp3; done
python3 "$HERE/../../scripts/make_tuning_samples.py" "$U" "$HERE"
