import { FIDDLE_TUNES } from './fiddleTunes';
import { SOLOS } from './solos';
import { TUNES } from './tunes';

export interface Preset {
  id: string;
  text: string;
}

/** Starter charts. All chords are in concert pitch. */
export const PRESETS: Preset[] = [
  {
    // "Bye Bye Blackbird" — Ray Henderson (music) and Mort Dixon (words), published 1926;
    // in the US public domain since 2022. Melody checked against the lead sheet in the
    // Openbook project (github.com/veltzer/openbook); the changes are the usual jazz ones.
    id: 'bye-bye-blackbird',
    text: `title: Bye Bye Blackbird (Henderson, 1926)
key: F
tempo: 120
style: swing
[A] | Fmaj7 | Gm7 C7 | Fmaj7 | Fmaj7 |
> A4 A4 A4 A4 | Bb4 A4 A4 . | A4 G4 G4 . | G4 F4 F4 . |
| Am7 | Abdim7 | Gm7 | C7 |
> F4 | G4 | F4 E4 | . r r r |
[B] | Gm7 | GmMaj7 | Gm7 | C7 |
> Bb4 Bb4 Bb4 Bb4 | C5 Bb4 Bb4 . | Bb4 A4 A4 . | A4 G4 G4 . |
| Gm7 | C7 | Fmaj7 | Fmaj7 |
> G4 | A4 | G4 F4 | . |
[C] | F7 | F7 | Eb7 | D7b9 |
> F4 C5 C5 C5 | C5 . . Bb4 A4 . G4 . | G4 | F#4 |
| Gm7 | Gm7 | Db7 | C7b9 |
> D4 Bb4 Bb4 Bb4 | Bb4 . . A4 G4 . F4 . | F4 | E4 |
[D] | Fmaj7 | Fmaj7 | Am7b5 | D7b9 |
> A4 A4 A4 A4 | Bb4 A4 A4 . | A4 G4 G4 . | G4 F#4 F#4 . |
| Gm7 | C7 | Fmaj7 | Gm7 C7 |
> G4 Bb4 | . E4 | F4 r | r |`,
  },
  {
    // An original riff head written for this app (not a transcription of any tune),
    // pitched to sit in the clarinet's low register.
    id: 'woodshed-blues',
    text: `title: Woodshed Blues (demo tune with melody)
key: F
tempo: 112
style: swing
| F7 | Bb7 | F7 | F7 |
| Bb7 | Bb7 | F7 | D7 |
| Gm7 | C7 | F7 D7 | Gm7 C7 |
> r [C4 D4] [F4 D4] [C4 Ab3] | [Ab3 F3] . . r | r [C4 D4] [F4 D4] [C4 Ab3] | [A3 F3] . . r |
> r [C4 D4] [F4 D4] [C4 Ab3] | [Bb3 Ab3] [F3 .] . r | r [C4 D4] [F4 D4] [C4 Ab3] | [A3 F#3] . . r |
> r [Bb3 C4] [D4 F4] [D4 Bb3] | [C4 Bb3] [G3 E3] . r | F3 . r [A3 C4] | [D4 Bb3] [G3 .] [E3 G3] [Bb3 .] |`,
  },
  ...TUNES,
  ...FIDDLE_TUNES,
  ...SOLOS,
  {
    // "Fazon" — Sopwith Camel (1973). Changes only (no melody, per the bundled-tunes rule),
    // typed in from the Chordify chord sheet Jack exported (♩ = 86). Chordify works the chords
    // out by ear from the recording, so the odd one-bar chord (the B's, C7, Emaj7) may be its
    // guess rather than what the band plays. The one-beat pickup and the last beat of silence
    // are left off. The key is written as G because the Am7–D groove is A Dorian: that way the
    // app gives A Dorian and D Mixolydian over it, the same seven notes. Section names are ours.
    id: 'fazon',
    text: `title: Fazon (Sopwith Camel)
key: G
tempo: 86
style: straight
[Intro] | Am7 . . Gmaj7 | Dmaj7 Bm7 | Am7 | D Bm7 . . |
| Am7 Dmaj7 | B |
[Groove] | Am7 | D | Am7 | D . . Am7 |
| Em7 | B | Am7 | D |
| Am7 | C | Am7 | D |
| Am7 | B7 | Am7 | D |
| Am7 C7 | D | Am7 | D |
| Am7 | D | Am7 A | D |
[E part] | E | E | A | G |
| E | E |
[Groove] | Am7 | D | Am7 | D |
| Am7 | D . . B7 | Am7 | D |
| Am7 | Bm7 | Am7 C | D |
| Am7 | D | Am7 C | D |
| Am7 | D | Am7 | D |
[E part] | E | E | A | G |
| E | E Em7 |
[Groove] | Am7 | D | Am | Bm |
| Am7 | D . . Em | Am7 | D |
| Am7 | D | Am7 | D |
| Am7 | D . . Em | Am7 | D |
| Am7 | D | Am7 | D |
| Am7 | D | Am7 | D |
| Am . . A | D |
[E part] | E | E | Am | D |
| E | E | A | G |
| E | E | Am7 | D |
| E | Emaj7 | E |
[Ending] | Asus4 A | A | D G | G |
| A E | Emaj7 E | E | E |
| E N.C. . . |`,
  },
  // Five standards, changes only: their melodies are still in copyright, so they are not written
  // out here (see the bundled-tunes rule). Common fake-book changes in the usual jam-session keys;
  // players' versions differ in the details. A player can load their own lead sheet with the importer.
  {
    id: 'autumn-leaves',
    text: `title: Autumn Leaves
key: Gm
tempo: 120
style: swing
[A] | Cm7 | F7 | Bbmaj7 | Ebmaj7 |
| Am7b5 | D7b9 | Gm6 | Gm6 |
[A2] | Cm7 | F7 | Bbmaj7 | Ebmaj7 |
| Am7b5 | D7b9 | Gm6 | Gm6 |
[B] | Am7b5 | D7b9 | Gm6 | Gm6 |
| Cm7 | F7 | Bbmaj7 | Ebmaj7 |
[C] | Am7b5 | D7b9 | Gm7 C7 | Fm7 Bb7 |
| Ebmaj7 | Am7b5 D7b9 | Gm6 | Gm6 |`,
  },
  {
    id: 'all-the-things',
    text: `title: All The Things You Are
key: Ab
tempo: 132
style: swing
[A] | Fm7 | Bbm7 | Eb7 | Abmaj7 |
| Dbmaj7 | Dm7 G7 | Cmaj7 | Cmaj7 |
[A2] | Cm7 | Fm7 | Bb7 | Ebmaj7 |
| Abmaj7 | Am7 D7 | Gmaj7 | Gmaj7 |
[B] | Am7 | D7 | Gmaj7 | Gmaj7 |
| F#m7 | B7 | Emaj7 | C7#5 |
[A3] | Fm7 | Bbm7 | Eb7 | Abmaj7 |
| Dbmaj7 | Dbm7 | Cm7 | Bdim7 |
| Bbm7 | Eb7 | Abmaj7 | Gm7b5 C7b9 |`,
  },
  {
    id: 'laura',
    text: `title: Laura
key: C
tempo: 84
style: ballad
[A] | Am7 | D7b9 | Gmaj7 | Gmaj7 |
| Gm7 | C7b9 | Fmaj7 | Fmaj7 |
[B] | Fm7 | Bb7 | Ebmaj7 | Ebmaj7 |
| Am7b5 | D7 | Bm7 | E7b9 |
[A2] | Am7 | D7b9 | Gmaj7 | Gmaj7 |
| Gm7 | C7b9 | Fmaj7 | Fmaj7 |
[C] | Dm7b5 | G7b9 | Cmaj7 | Am7 |
| D7 | Dm7 G7 | C6 | C6 |`,
  },
  {
    id: 'misty',
    text: `title: Misty
key: Eb
tempo: 66
style: ballad
[A] | Ebmaj7 | Bbm7 Eb7 | Abmaj7 | Abm7 Db7 |
| Ebmaj7 Cm7 | Fm7 Bb7 | Gm7 C7 | Fm7 Bb7 |
[A2] | Ebmaj7 | Bbm7 Eb7 | Abmaj7 | Abm7 Db7 |
| Ebmaj7 Cm7 | Fm7 Bb7 | Eb6 | Eb6 |
[B] | Bbm7 | Eb7b9 | Abmaj7 | Abmaj7 |
| Am7 | D7 F7 | Gm7 C7b9 | Fm7 Bb7 |
[A3] | Ebmaj7 | Bbm7 Eb7 | Abmaj7 | Abm7 Db7 |
| Ebmaj7 Cm7 | Fm7 Bb7 | Eb6 | Fm7 Bb7 |`,
  },
  {
    id: 'rhythm-changes',
    text: `title: Rhythm changes in B♭
key: Bb
tempo: 150
style: swing
[A] | Bbmaj7 G7 | Cm7 F7 | Dm7 G7 | Cm7 F7 |
| Fm7 Bb7 | Ebmaj7 Edim7 | Dm7 G7 | Cm7 F7 |
[A2] | Bbmaj7 G7 | Cm7 F7 | Dm7 G7 | Cm7 F7 |
| Fm7 Bb7 | Ebmaj7 Edim7 | Cm7 F7 | Bb6 |
[B] | D7 | D7 | G7 | G7 |
| C7 | C7 | F7 | F7 |
[A3] | Bbmaj7 G7 | Cm7 F7 | Dm7 G7 | Cm7 F7 |
| Fm7 Bb7 | Ebmaj7 Edim7 | Cm7 F7 | Bb6 |`,
  },
  {
    id: 'blues-a',
    text: `title: 12-bar blues in A
key: A
tempo: 92
style: shuffle
| A7 | D7 | A7 | A7 |
| D7 | D7 | A7 | A7 |
| E7 | D7 | A7 | E7 |`,
  },
  {
    id: 'jazz-blues-f',
    text: `title: Jazz blues in F
key: F
tempo: 120
style: swing
| F7 | Bb7 | F7 | Cm7 F7 |
| Bb7 | Bdim7 | F7 | Am7 D7 |
| Gm7 | C7 | F7 D7 | Gm7 C7 |`,
  },
  {
    id: 'minor-blues-c',
    text: `title: Minor blues in C minor
key: Cm
tempo: 100
style: swing
| Cm7 | Fm7 | Cm7 | Cm7 |
| Fm7 | Fm7 | Cm7 | Cm7 |
| Ab7 | G7 | Cm7 | G7 |`,
  },
  {
    id: 'ii-v-i-c',
    text: `title: ii–V–I in C
key: C
tempo: 110
style: swing
| Dm7 | G7 | Cmaj7 | Cmaj7 |`,
  },
  {
    id: 'minor-ii-v-i',
    text: `title: Minor ii–V–i in A minor
key: Am
tempo: 104
style: bossa
| Bm7b5 | E7b9 | Am7 | Am7 |`,
  },
  {
    id: 'dorian-vamp',
    text: `title: D Dorian vamp
key: Dm
tempo: 100
style: straight
| Dm7 | Dm7 | G7 | G7 |`,
  },
  {
    id: 'pop-axis',
    text: `title: I–V–vi–IV in G
key: G
tempo: 96
style: straight
| G | D | Em | C |`,
  },
  {
    id: 'turnaround',
    text: `title: I–vi–ii–V turnaround in B♭
key: Bb
tempo: 132
style: swing
| Bbmaj7 G7 | Cm7 F7 | Dm7 G7 | Cm7 F7 |`,
  },
  {
    id: 'one-chord-e',
    text: `title: One-chord jam in E
key: E
tempo: 100
style: straight
| E7 | E7 | E7 | E7 |`,
  },
];
