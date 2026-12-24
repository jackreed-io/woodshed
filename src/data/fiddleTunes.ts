import type { Preset } from './presets';

/**
 * Old-time and Irish fiddle tunes, easiest first, each part once through (they go round).
 * All are public domain in the US: the ones marked O'Neill's or Ryan's follow the settings printed in
 * O'Neill's Music of Ireland (1903) and Ryan's Mammoth Collection (1883); Arkansas Traveler and the
 * traditional ones are the common versions, written out here and compared with public transcriptions.
 * Chords are the usual plain ones. Set out for a band in four, two tune beats to a tap of the foot.
 */
export const FIDDLE_TUNES: Preset[] = [
  {
    id: 'boil-cabbage',
    text: `title: Boil Them Cabbage Down (traditional)
key: A
tempo: 88
style: straight
| A | D | A | E7 |
> C#5 C#5 C#5 C#5 | D5 D5 D5 . | C#5 C#5 C#5 C#5 | B4 . |
| A | D | A E7 | A |
> C#5 C#5 C#5 C#5 | D5 D5 D5 . | C#5 B4 | A4 . |
| A | D | A | E7 |
> E5 E5 E5 E5 | F#5 F#5 F#5 . | E5 E5 E5 E5 | B4 . |
| A | D | A E7 | A |
> E5 E5 E5 E5 | F#5 F#5 F#5 . | C#5 C#5 B4 B4 | A4 . . r |`,
  },
  {
    id: 'rakes-of-mallow',
    text: `title: The Rakes of Mallow (O’Neill’s, 1903)
key: G
tempo: 96
style: straight
| G | G | D7 | D7 |
> G4 B4 G4 B4 | G4 . B4 . C5 B4 A4 G4 | F#4 A4 F#4 A4 | F#4 . A4 . D5 C5 B4 A4 |
| G | G | C D7 | G |
> G4 B4 G4 B4 | G4 B4 D5 B4 | C5 B4 A4 G4 F#4 G4 A4 C5 | B4 G4 G4 . |
| G | G | G | A7 D7 |
> G5 . F#5 E5 D5 . C5 . | B4 C5 D5 B4 | G5 . F#5 E5 D5 . C5 . | B4 E5 A4 . |
| G | G | C D7 | G |
> G5 . F#5 E5 D5 . C5 . | B4 C5 D5 B4 | C5 B4 A4 G4 F#4 G4 A4 C5 | B4 G4 G4 r |`,
  },
  {
    id: 'old-joe-clark',
    text: `title: Old Joe Clark (traditional)
key: A
tempo: 96
style: straight
| N.C. | A | A | A | E7 |
> r . . E5 | E5 F#5 G5 F#5 | E5 D5 C#5 A4 | E5 F#5 G5 F#5 | E5 . . E5 |
| A | A | A G | A |
> E5 F#5 G5 F#5 | E5 D5 C#5 . | A4 B4 C#5 A4 B4 . G4 . | A4 . . E4 |
| A | A | A | G |
> A4 . A4 B4 C#5 . A4 . | E5 D5 C#5 . | A4 . A4 B4 C#5 . A4 . | B4 E4 |
| A | A | A G | A |
> A4 . A4 B4 C#5 . A4 . | E5 D5 C#5 . | A4 B4 C#5 A4 B4 . G4 . | A4 . . r |`,
  },
  {
    id: 'cripple-creek',
    text: `title: Cripple Creek (traditional)
key: A
tempo: 96
style: straight
| A | D A | A | E7 A |
> A5 . A5 . E5 G#5 F#5 E5 | D5 F#5 E5 . | A5 . A5 . E5 F#5 E5 D5 | C#5 A4 B4 . A4 . . . |
| A | D A | A | E7 A |
> A5 . A5 . E5 G#5 F#5 E5 | D5 F#5 E5 . | A5 . A5 . E5 F#5 E5 D5 | C#5 A4 B4 . A4 . . . |
| A | A | A | E7 A |
> C#5 . E5 C#5 B4 . A4 . | B4 C#5 E4 . | C#5 . E5 C#5 B4 . A4 . | F#4 E4 F#4 G#4 A4 . . . |
| A | A | A | E7 A |
> C#5 . E5 C#5 B4 . A4 . | B4 C#5 E4 . | C#5 . E5 C#5 B4 . A4 . | F#4 E4 F#4 G#4 A4 . r . |`,
  },
  {
    id: 'angelina-baker',
    text: `title: Angelina Baker (after Foster, 1850)
key: D
tempo: 92
style: straight
| N.C. | D | D | D | G |
> r . . . . . D5 B4 | A4 . B4 . D5 . . A4 | B4 . D5 . . . D5 B4 | A4 . B4 . D5 B4 A4 . | B4 . . . . . D5 B4 |
| D | D | G | D |
> A4 . B4 . D5 . . E5 | F#5 . E5 . D5 . . E5 | F#5 E5 D5 B4 | A4 . . B4 A4 . F#5 G5 |
| D | D | D | G |
> A5 . F#5 . E5 . D5 E5 | F#5 . E5 . D5 . F#5 G5 | A5 F#5 E5 D5 | B4 . . B4 B4 . F#5 G5 |
| D | D | G | D |
> A5 . F#5 . E5 . D5 E5 | F#5 . E5 . D5 . D5 E5 | F#5 E5 D5 B4 | A4 . . B4 A4 . r . |`,
  },
  {
    id: 'turkey-in-the-straw',
    text: `title: Turkey in the Straw (1834)
key: G
tempo: 100
style: straight
| N.C. | G | G | G | A7 D7 |
> r . . . . . B4 A4 | G4 F#4 G4 A4 G4 . B3 C4 | D4 E4 D4 B3 D4 . G4 A4 | B4 . B4 . B4 A4 G4 A4 | B4 . A4 . A4 . B4 A4 |
| G | G | G | D7 G |
> G4 F#4 G4 A4 G4 . B3 C4 | D4 E4 D4 B3 D4 . G4 A4 | B4 D5 E5 D5 B4 G4 A4 B4 | A4 . G4 . G4 . B4 A4 |
| G | G | C | C |
> B4 D5 D5 D5 D5 D5 . . | B4 D5 D5 D5 D5 D5 . . | C5 E5 E5 E5 E5 E5 . . | C5 E5 E5 E5 E5 . F#5 . |
| G | G D7 | G | D7 G |
> G5 G5 D5 D5 | B4 D5 B4 D5 A4 . G4 A4 | B4 D5 E5 D5 B4 G4 A4 B4 | A4 G4 G4 r |`,
  },
  {
    id: 'girl-i-left',
    text: `title: The Girl I Left Behind Me (Ryan’s, 1883)
key: G
tempo: 96
style: straight
| N.C. | G | C | G | G |
> r . . E5 | D5 . B4 . C5 B4 A4 G4 | A4 . G4 . E4 . . D4 | G4 . G4 . G4 A4 B4 C5 | D5 . B4 E5 |
| G | C | D7 | G |
> D5 . B4 . C5 B4 A4 G4 | A4 . G4 . E4 . . G4 | F#4 . A4 . D4 . E4 F#4 | G4 . G4 G4 |
| G | G | G | G D7 |
> B4 D5 E5 F#5 | G5 F#5 E5 D5 C5 B4 A4 G4 | B4 D5 E5 F#5 | G5 . F#5 G5 |
| C G | C | D7 | G |
> E5 . D5 . C5 B4 A4 G4 | A4 . G4 . E4 . . G4 | F#4 . A4 . D4 . E4 F#4 | G4 . G4 r |`,
  },
  {
    id: 'soldiers-joy',
    text: `title: Soldier’s Joy (O’Neill’s, 1903)
key: D
tempo: 100
style: straight
| N.C. | D | D | D | A7 |
> r . . . . . F#4 G4 | A4 F#4 D4 F#4 A4 F#4 D4 F#4 | A4 . D5 . D5 . C#5 B4 | A4 F#4 D4 F#4 A4 F#4 D4 F#4 | G4 . E4 . E4 . F#4 G4 |
| D | D | D A7 | D |
> A4 F#4 D4 F#4 A4 F#4 D4 F#4 | A4 . D5 . D5 . D5 E5 | F#5 A5 F#5 D5 E5 G5 E5 C#5 | D5 . D5 . D5 . D5 E5 |
| D | A7 | D | A7 |
> F#5 D5 F#5 D5 F#5 A5 G5 F#5 | E5 D5 C#5 D5 E5 F#5 G5 E5 | F#5 D5 F#5 D5 F#5 A5 G5 F#5 | E5 D5 C#5 B4 A4 . D5 E5 |
| D | A7 | D A7 | D |
> F#5 D5 F#5 D5 F#5 A5 G5 F#5 | E5 C#5 A4 C#5 E5 F#5 G5 E5 | F#5 A5 F#5 D5 E5 G5 E5 C#5 | D5 D5 D5 r |`,
  },
  {
    id: 'staten-island',
    text: `title: Staten Island (Ryan’s, 1883)
key: D
tempo: 96
style: straight
| N.C. | D | D | G D | A7 |
> r . A4 G4 | F#4 D4 F#4 G4 A4 . B4 C#5 | D5 E5 F#5 D5 A4 . B4 C#5 | D5 . G4 B4 A4 . F#4 A4 | G4 . E4 . E4 . A4 G4 |
| D | D | D A7 | D |
> F#4 D4 F#4 G4 A4 . B4 C#5 | D5 E5 F#5 D5 A4 . B4 C#5 | D5 . D5 . E5 F#5 G5 E5 | F#5 . D5 . D5 . F#5 G5 |
| D A7 | D A7 | D A7 | D A7 |
> A5 . F#5 A5 G5 . E5 G5 | F#5 . D5 F#5 E5 . A4 . | D5 C#5 D5 F#5 E5 D5 E5 G5 | F#5 D5 F#5 A5 E5 . F#5 G5 |
| D A7 | D A7 | D A7 | D |
> A5 . F#5 A5 G5 . E5 G5 | F#5 . D5 F#5 E5 . A4 . | D5 . D5 . E5 F#5 G5 E5 | F#5 D5 D5 r |`,
  },
  {
    id: 'miss-mcleods',
    text: `title: Miss McLeod’s Reel (O’Neill’s, 1903)
key: G
tempo: 100
style: straight
| N.C. | G | G | G | D7 |
> r . . . . . B4 A4 | G4 . B4 G4 D4 G4 B4 G4 | B4 . B4 A4 B4 C5 B4 A4 | G4 . B4 G4 D4 G4 B4 G4 | A4 . A4 G4 A4 C5 B4 A4 |
| G | G | C | G D7 |
> G4 . B4 G4 D4 G4 B4 G4 | B4 . B4 A4 B4 . D5 . | E5 . . F#5 E5 D5 E5 F#5 | G5 E5 D5 B4 A4 C5 B4 A4 |
| G | G | G | D7 |
> G4 . G5 F#5 E5 D5 E5 G5 | B4 . B4 A4 B4 C5 B4 A4 | G4 . G5 F#5 E5 D5 E5 G5 | A5 . A5 G5 A5 B5 B5 A5 |
| G | G | C | G |
> G5 . G5 F#5 E5 D5 E5 G5 | B4 C5 B4 A4 B4 . D5 . | E5 F#5 E5 D5 C5 D5 E5 F#5 | G5 E5 D5 B4 G4 . r . |`,
  },
  {
    id: 'arkansas-traveler',
    text: `title: Arkansas Traveler (1847)
key: D
tempo: 100
style: straight
| N.C. | D | D | A7 D | D |
> r . . . . . A4 B4 | D4 F#4 E4 D4 B3 . B3 . | A3 A3 D4 . | E4 E4 F#4 F#4 | D4 F#4 E4 D4 B3 . A3 . |
| D | D | D G | A7 D |
> D4 F#4 E4 D4 B3 . B3 . | A3 A3 D4 . | D5 C#5 D5 A4 B4 D5 A4 G4 | F#4 E4 D4 C#4 D4 . F#5 G5 |
| D A7 | D A7 | D A7 | D A7 |
> A5 G5 F#5 A5 G5 F#5 E5 G5 | F#5 E5 D5 F#5 E5 D5 C#5 A4 | D5 C#5 D5 F#5 E5 D5 E5 G5 | F#5 E5 D5 F#5 E5 . F#5 G5 |
| D A7 | D A7 | D G | A7 D |
> A5 G5 F#5 A5 G5 F#5 E5 G5 | F#5 E5 D5 F#5 E5 D5 C#5 A4 | D5 C#5 D5 A4 B4 D5 A4 G4 | F#4 E4 D4 C#4 D4 . r . |`,
  },
  {
    id: 'fishers-hornpipe',
    text: `title: Fisher’s Hornpipe (O’Neill’s, 1903)
key: D
tempo: 92
style: straight
| N.C. | D G | D G | D G | A7 |
> r . . [A4 B4 C#5] | D5 A4 F#4 A4 G4 B4 A4 G4 | F#4 A4 D4 F#4 G4 B4 A4 G4 | F#4 A4 D5 F#5 G5 F#5 E5 D5 | C#5 E5 A4 . A4 . B4 C#5 |
| D G | D G | D A7 | D |
> D5 A4 F#4 A4 G4 B4 A4 G4 | F#4 A4 D4 F#4 G4 B4 A4 G4 | F#4 A4 D5 A4 B4 G4 E4 C#4 | D4 . D4 D4 D4 . C#5 D5 |
| A7 | D | A7 | E7 A7 |
> E5 D5 C#5 D5 E5 F#5 G5 E5 | F#5 D5 D5 E5 F#5 G5 A5 F#5 | E5 D5 C#5 B4 A4 G5 F#5 E5 | D5 C#5 B4 C#5 A4 . D5 C#5 |
| G | D | G A7 | D |
> B4 . G4 G4 B4 C#5 D5 B4 | A4 . F#4 F#4 A4 B4 C#5 A4 | B4 C#5 D5 A4 B4 G4 E4 C#4 | D4 . D4 D4 D4 . r . |`,
  },
  {
    id: 'devils-dream',
    text: `title: Devil’s Dream (Ryan’s, 1883)
key: A
tempo: 100
style: straight
| N.C. | A | A | Bm | Bm E7 |
> r . . E5 | A5 G#5 A5 E5 A5 G#5 A5 E5 | A5 G#5 A5 E5 A5 G#5 F#5 E5 | D5 F#5 B4 F#5 D5 F#5 B4 F#5 | D5 F#5 B4 F#5 A5 G#5 F#5 E5 |
| A | A | D A | E7 A |
> A5 G#5 A5 E5 A5 G#5 A5 E5 | A5 G#5 A5 E5 A5 G#5 F#5 E5 | D5 F#5 E5 D5 C#5 A4 B4 A4 | E4 A4 A4 E5 |
| A | A | Bm | Bm E7 |
> C#5 E5 A4 E5 C#5 E5 A4 E5 | C#5 E5 A4 E5 F#5 E5 D5 C#5 | D5 F#5 B4 F#5 D5 F#5 B4 F#5 | D5 F#5 B4 F#5 A5 G#5 F#5 E5 |
| A | A | D A | E7 A |
> C#5 E5 A4 E5 C#5 E5 A4 E5 | C#5 E5 A4 E5 F#5 E5 D5 C#5 | D5 F#5 E5 D5 C#5 A4 B4 A4 | E4 A4 A4 r |`,
  },
];
export const FIDDLE_IDS = new Set(FIDDLE_TUNES.map((t) => t.id));
