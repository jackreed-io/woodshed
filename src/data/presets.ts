export interface Preset {
  id: string;
  text: string;
}

/** Starter charts. All chords are in concert pitch. */
export const PRESETS: Preset[] = [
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
