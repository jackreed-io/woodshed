import { MORE_TUNES } from './moreTunes';
import type { Preset } from './presets';

/**
 * Tunes nearly everyone knows, with the melody written out. All of them were
 * first published before 1929 (US public domain). Melodies checked against
 * public transcriptions (folktunefinder.com, Musica Viva, hymnary.org); the
 * chords are the usual plain ones, for the band menu to make richer.
 */
export const TUNES: Preset[] = [
  {
    // "Good Morning to All", Patty and Mildred Hill, 1893
    id: 'happy-birthday',
    text: `title: Happy Birthday (Hill, 1893)
key: F
time: 3/4
tempo: 100
style: swing
| N.C. | F | C7 | C7 | F |
> r r [C4 C4] | D4 C4 F4 | E4 . [C4 C4] | D4 C4 G4 | F4 . [C4 C4] |
| F | Bb | F . C7 | F |
> C5 A4 F4 | E4 D4 [Bb4 Bb4] | A4 F4 G4 | F4 . . |`,
  },
  {
    // New Britain, Virginia Harmony, 1831
    id: 'amazing-grace',
    text: `title: Amazing Grace (1831)
key: F
time: 3/4
tempo: 84
style: ballad
| N.C. | F | F | Bb | F |
> r r C4 | F4 . [A4 F4] | A4 . G4 | F4 . D4 | C4 . C4 |
| F | Dm | C7 | C7 |
> F4 . [A4 F4] | A4 . G4 | C5 . . | . . A4 |
| F | F | Bb | F |
> C5 . . A4 C5 A4 | F4 . C4 | D4 . . F4 F4 D4 | C4 . C4 |
| F | C7 | F | F |
> F4 . [A4 F4] | A4 . G4 | F4 . . | . . r |`,
  },
  {
    // Robert Burns's words to a Scots air, 1799
    id: 'auld-lang-syne',
    text: `title: Auld Lang Syne (1799)
key: F
tempo: 92
style: ballad
| N.C. | F | C7 | F F7 | Bb |
> r r r C4 | [F4 .] [. F4] F4 A4 | [G4 .] [. F4] G4 A4 | [F4 .] [. F4] A4 C5 | D5 . . D5 |
| F | C7 | Bb C7 | F |
> [C5 .] [. A4] A4 F4 | [G4 .] [. F4] G4 A4 | [F4 .] [. D4] D4 C4 | F4 . . D5 |
| F | C7 | F F7 | Bb |
> [C5 .] [. A4] A4 F4 | [G4 .] [. F4] G4 D5 | [C5 .] [. A4] A4 C5 | D5 . . D5 |
| F | C7 | Bb C7 | F |
> [C5 .] [. A4] A4 F4 | [G4 .] [. F4] G4 A4 | [F4 .] [. D4] D4 C4 | F4 . . r |`,
  },
  {
    // Franz Xaver Gruber, 1818
    id: 'silent-night',
    text: `title: Silent Night (Gruber, 1818)
key: Bb
time: 3/4
tempo: 84
style: ballad
| Bb | Bb | Bb | Bb |
> F4 . . G4 F4 . | D4 . . | F4 . . G4 F4 . | D4 . . |
| F7 | F7 | Bb | Bb7 |
> C5 . C5 | A4 . . | Bb4 . Bb4 | F4 . . |
| Eb | Eb | Bb | Bb |
> G4 . G4 | Bb4 . . A4 G4 . | F4 . . G4 F4 . | D4 . . |
| Eb | Eb | Bb | Bb |
> G4 . G4 | Bb4 . . A4 G4 . | F4 . . G4 F4 . | D4 . . |
| F7 | F7 | Bb | Bb |
> C5 . C5 | Eb5 . . C5 A4 . | Bb4 . . | D5 . . |
| Bb | F7 | Bb | Bb |
> Bb4 F4 D4 | F4 . . Eb4 C4 . | Bb3 . . | . . r |`,
  },
  {
    // Traditional English
    id: 'we-wish-you',
    text: `title: We Wish You a Merry Christmas (traditional)
key: F
time: 3/4
tempo: 132
style: swing
| N.C. | F | Bb | G7 | C |
> r r C4 | F4 [F4 G4] [F4 E4] | D4 D4 D4 | G4 [G4 A4] [G4 F4] | E4 C4 C4 |
| A7 | Dm | Bb . C7 | F |
> A4 [A4 Bb4] [A4 G4] | F4 D4 [C4 C4] | D4 G4 E4 | F4 . C4 |
| F | C | G7 | C |
> F4 F4 F4 | E4 . E4 | F4 E4 D4 | C4 . G4 |
| F | C | Bb . C7 | F |
> A4 G4 F4 | C5 C4 [C4 C4] | D4 G4 E4 | F4 . r |`,
  },
  {
    // Lowell Mason, The Modern Psalmist, 1839
    id: 'joy-to-the-world',
    text: `title: Joy to the World (Mason, 1839)
key: C
tempo: 126
style: straight
| C | C | C G7 | C | F | G7 | C |
> C5 . [B4 .] [. A4] | G4 . . F4 | E4 . D4 . | C4 . . G4 | A4 . . A4 | B4 . . B4 | C5 . . C5 |
| C | C | C | C |
> C5 B4 A4 G4 | [G4 .] [. F4] E4 C5 | C5 B4 A4 G4 | [G4 .] [. F4] E4 E4 |
| C | C | G7 | G7 |
> E4 E4 E4 [E4 F4] | G4 . . [F4 E4] | D4 D4 D4 [D4 E4] | F4 . . [E4 D4] |
| C . . F | C . . Dm | C G7 | C | C |
> C4 C5 . A4 | [G4 .] [. F4] E4 F4 | E4 . D4 . | C4 . . . | . . . r |`,
  },
  {
    // Welsh traditional (Nos Galan)
    id: 'deck-the-halls',
    text: `title: Deck the Halls (Welsh traditional)
key: F
tempo: 144
style: straight
| F | F | C7 F | C7 F |
> [C5 .] [. Bb4] A4 G4 | F4 G4 A4 F4 | [G4 A4] [Bb4 G4] [A4 .] [. G4] | F4 E4 F4 . |
| F | F | C7 F | C7 F |
> [C5 .] [. Bb4] A4 G4 | F4 G4 A4 F4 | [G4 A4] [Bb4 G4] [A4 .] [. G4] | F4 E4 F4 . |
| C7 | F C7 | F Dm | G7 C7 |
> [G4 .] [. A4] Bb4 G4 | [A4 .] [. Bb4] C5 G4 | [A4 B4] C5 [D5 E5] F5 | E5 D5 C5 . |
| F | F | Bb F | C7 F |
> [C5 .] [. Bb4] A4 G4 | F4 G4 A4 F4 | [D5 D5] [D5 D5] [C5 .] [. Bb4] | A4 G4 F4 . |`,
  },
  {
    // Adeste Fideles, John Francis Wade, 1751
    id: 'o-come-all-ye-faithful',
    text: `title: O Come, All Ye Faithful (Wade, 1751)
key: F
tempo: 104
style: straight
| N.C. | F | C | F C F Bb | F . C F |
> r r r F4 | F4 . C4 F4 | G4 . C4 . | A4 G4 A4 Bb4 | A4 . G4 F4 |
| Dm . C G | C F C F | C G | C |
> F4 . E4 D4 | E4 F4 G4 A4 | E4 . [D4 .] [. C4] | C4 . . r |
| F . Bb F | Bb F | C F Bb C | C . . F |
> C5 . Bb4 A4 | Bb4 . A4 . | G4 A4 F4 G4 | [E4 .] [. D4] C4 F4 |
| F C F C | F | F C F Bb | F . C F |
> F4 E4 F4 G4 | F4 . C4 A4 | A4 G4 A4 Bb4 | A4 . G4 A4 |
| Gm F Bb F | C . F Bb | F C7 | F |
> Bb4 A4 G4 F4 | E4 . F4 Bb4 | A4 . [G4 .] [. F4] | F4 . . r |`,
  },
  ...MORE_TUNES,
];
