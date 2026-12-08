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
