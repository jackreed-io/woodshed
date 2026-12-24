import type { Preset } from './presets';

/**
 * More tunes to read, all first published before 1929 (US public domain).
 * Written out for this app, with plain chords and rhythms a new reader can
 * manage; the notes were compared with public transcriptions (the Openbook
 * and Nottingham collections). Easiest first, Christmas tunes at the end.
 */
/** Kept off the main shelf, on one of their own. */
export const CHRISTMAS = new Set(['silent-night', 'we-wish-you', 'joy-to-the-world', 'deck-the-halls', 'o-come-all-ye-faithful', 'jingle-bells', 'jolly-old-saint-nicholas', 'up-on-the-housetop', 'o-christmas-tree', 'good-king-wenceslas', 'god-rest-ye', 'away-in-a-manger', 'hark-the-herald']);

export const MORE_TUNES: Preset[] = [
  {
    id: 'saints',
    text: `title: When the Saints Go Marching In (traditional)
key: F
tempo: 144
style: swing
| N.C. | F | F | F | F |
> r F4 A4 Bb4 | C5 . . . | r F4 A4 Bb4 | C5 . . . | r F4 A4 Bb4 |
| F | F | C7 | C7 |
> C5 . A4 . | F4 . A4 . | G4 . . . | r A4 A4 G4 |
| F | F7 | Bb | Bb |
> F4 . . F4 | A4 . C5 . | C5 Bb4 . . | r . A4 Bb4 |
| F | C7 | F | F |
> C5 . A4 . | F4 . G4 . | F4 . . . | . . . r |`,
  },
  {
    id: 'oh-susanna',
    text: `title: Oh! Susanna (Foster, 1848)
key: F
tempo: 120
style: straight
| N.C. | F | F | F | C7 |
> r r r [F4 G4] | A4 . C5 . C5 . . D5 | C5 . . A4 F4 . . G4 | A4 A4 G4 F4 | G4 . . [F4 G4] |
| F | F | F C7 | F |
> A4 . C5 . C5 . . D5 | C5 . . A4 F4 . . G4 | A4 A4 G4 G4 | F4 . . r |
| Bb | Bb | F | C7 |
> Bb4 . Bb4 . | D5 . D5 . . . D5 . | C5 C5 A4 F4 | G4 . . [F4 G4] |
| F | F | F C7 | F |
> A4 . C5 . C5 . . D5 | C5 . . A4 F4 . . G4 | A4 A4 G4 G4 | F4 . . r |`,
  },
  {
    id: 'camptown-races',
    text: `title: Camptown Races (Foster, 1850)
key: F
tempo: 132
style: straight
| F | F | C7 | C7 |
> C5 C5 A4 C5 | D5 C5 A4 . | A4 G4 . . | A4 G4 . r |
| F | F | C7 | F |
> C5 C5 A4 C5 | D5 C5 A4 . | G4 . A4 G4 | F4 . . r |
| F | F | Bb | F |
> F4 F4 A4 C5 | F5 . . r | D5 D5 F5 D5 | C5 . . r |
| F | F | C7 | F |
> C5 C5 A4 C5 | D5 C5 A4 . | G4 Bb4 A4 G4 | F4 . . r |`,
  },
  {
    id: 'yankee-doodle',
    text: `title: Yankee Doodle (1770s)
key: F
tempo: 108
style: straight
| F C7 | F C7 | F Bb | C7 F |
> F4 F4 G4 A4 F4 A4 G4 . | F4 F4 G4 A4 F4 . E4 . | F4 F4 G4 A4 Bb4 A4 G4 F4 | E4 C4 D4 E4 F4 . F4 . |
| Bb | F | Bb | F C7 F . |
> D4 [. E4] D4 C4 D4 E4 F4 . | C4 [. D4] C4 Bb3 A3 . C4 . | D4 [. E4] D4 C4 D4 E4 F4 D4 | C4 F4 E4 G4 F4 . F4 . |`,
  },
  {
    id: 'clementine',
    text: `title: Oh My Darling, Clementine (1884)
key: F
time: 3/4
tempo: 112
style: straight
| N.C. | F | F | F | C7 |
> r r [F4 F4] | F4 C4 [A4 A4] | A4 F4 [F4 A4] | C5 C5 [Bb4 A4] | G4 . [G4 A4] |
| C7 | F | C7 | F |
> Bb4 Bb4 [A4 G4] | A4 F4 [F4 A4] | G4 C4 [E4 G4] | F4 . r |`,
  },
  {
    id: 'red-river-valley',
    text: `title: Red River Valley (traditional)
key: F
tempo: 104
style: straight
| N.C. | F | C7 F | F | C7 |
> r r C4 F4 | A4 . A4 A4 A4 . G4 A4 | G4 F4 C4 F4 | A4 . F4 A4 C5 . Bb4 A4 | G4 . C5 Bb4 |
| F | Bb | C7 | F |
> A4 . A4 G4 F4 . G4 A4 | C5 Bb4 D4 D4 | C4 . E4 . F4 G4 A4 G4 | F4 . . r |`,
  },
  {
    id: 'careless-love',
    text: `title: Careless Love (traditional)
key: F
tempo: 96
style: swing
| F | C7 | F | F |
> A4 . . F4 | E4 C4 E4 G4 | F4 . . . | . . . r |
| F | F | C7 | C7 |
> A4 . . Bb4 | C5 C5 D5 C5 | G4 . . . | r C4 F4 G4 |
| F | F7 | Bb | Bbm |
> A4 . . Bb4 | C5 . Db5 . | D5 . Bb4 . | F4 . . G4 |
| F | C7 | F | F |
> A4 . . F4 | E4 C4 E4 G4 | F4 . . . | . . . r |`,
  },
  {
    id: 'st-james-infirmary',
    text: `title: St. James Infirmary (traditional)
key: Dm
tempo: 84
style: swing
| N.C. | Dm A7 | Dm | Dm Bb7 | A7 |
> r r r [D4 F4] | A4 . A4 A4 G4 . . . | A4 F4 D4 . . . D4 F4 | A4 . . A4 D5 . . C5 | A4 . r [D4 F4] |
| Dm A7 | Dm | Bb7 A7 | Dm |
> A4 . A4 A4 G4 . . . | A4 F4 D4 . . . r D4 | F4 . . F4 A4 . . F4 | D4 . . r |`,
  },
  {
    id: 'ja-da',
    text: `title: Ja-Da (Carleton, 1918)
key: F
tempo: 138
style: swing
| F | D7 | Gm7 C7 | F |
> A4 C5 . . . . r r | D5 A4 . . . . r r | A4 G4 A4 G4 C5 . A4 . | F4 . . r |
| F | D7 | G7 | C7 |
> A4 C5 . . . . r r | D5 A4 . . . . r r | A4 G4 A4 G4 A4 . Ab4 . | G4 . . r |
| F Bdim7 | Gm7 C7 | F Bdim7 | Gm7 C7 |
> C5 C5 C5 C5 B4 B4 B4 B4 | Bb4 A4 Bb4 G4 . . r r | C5 . C5 . B4 B4 B4 B4 | Bb4 A4 Bb4 G4 . F4 G4 . |
| F | D7 | Gm7 C7 | F |
> A4 C5 . . . . r r | D5 A4 . . . . r r | A4 G4 A4 G4 C5 . A4 . | F4 . . r |`,
  },
  {
    id: 'swing-low',
    text: `title: Swing Low, Sweet Chariot (1870s)
key: F
tempo: 84
style: ballad
| F | Bb F | F | C7 |
> A4 . F4 . . . A4 . | F4 . . F4 D4 C4 . . | F4 F4 . F4 A4 C5 C5 . | C5 . . r |
| F7 | Bb F | F C7 | F |
> D5 C5 A4 . . . C5 . | F4 . . F4 D4 C4 . . | F4 F4 . F4 A4 A4 G4 . | F4 . . A4 |
| F | Bb F | F | C7 |
> C5 F4 . D4 F4 . F4 F4 | F4 F4 F4 . D4 C4 . . | F4 F4 . F4 A4 C5 C5 . | C5 . . C5 |
| F7 | Bb F | F C7 | F |
> D5 C5 A4 . A4 . F4 . | F4 F4 F4 . D4 . C4 . | F4 F4 . F4 A4 A4 G4 . | F4 . . r |`,
  },
  {
    id: 'home-on-the-range',
    text: `title: Home on the Range (1870s)
key: F
time: 3/4
tempo: 108
style: straight
| N.C. | F | F7 | Bb | Bbm |
> r r C4 | C4 F4 G4 | A4 . [F4 E4] | D4 Bb4 Bb4 | Bb4 . [Bb4 Bb4] |
| F | G7 | C7 | C7 |
> A4 . [F4 F4] | F4 E4 F4 | G4 . . | . . C4 |
| F | F7 | Bb | Bbm |
> C4 F4 G4 | A4 . [F4 E4] | D4 Bb4 Bb4 | Bb4 . [Bb4 Bb4] |
| F | C7 | F | F |
> A4 G4 F4 | E4 F4 G4 | F4 . . | . . r |
| F | C7 | F | F |
> C5 . . | Bb4 . A4 . . G4 | A4 . . | . . [F4 F4] |
| Dm | G7 | C7 | C7 |
> F4 F4 F4 | F4 E4 F4 | G4 . . | . . C4 |
| F | F7 | Bb | Bbm |
> C4 F4 G4 | A4 . [F4 E4] | D4 Bb4 Bb4 | Bb4 . [Bb4 Bb4] |
| F | C7 | F | F |
> A4 G4 F4 | E4 F4 G4 | F4 . . | . . r |`,
  },
  {
    id: 'my-bonnie',
    text: `title: My Bonnie Lies Over the Ocean (1881)
key: F
time: 3/4
tempo: 120
style: straight
| N.C. | F | Bb | F | F |
> r r C4 | A4 . . G4 F4 . | G4 F4 D4 | C4 A3 . | . . C4 |
| F | G7 | C7 | C7 |
> A4 . . G4 F4 . | F4 E4 F4 | G4 . . | . . C4 |
| F | Bb | F | F |
> A4 . . G4 F4 . | G4 F4 D4 | C4 A3 . | . . C4 |
| Gm | C7 | F | F |
> D4 G4 F4 | E4 D4 E4 | F4 . . | . . r |
| F | F | Bb | Gm |
> C4 . . | F4 . . | D4 . . | G4 . F4 |
| C7 | C7 | F | F |
> E4 E4 E4 | E4 D4 E4 | F4 . G4 | A4 . . |
| F | F | Bb | Gm |
> C4 . . | F4 . . | D4 . . | G4 . F4 |
| C7 | C7 | F | F |
> E4 E4 E4 | E4 D4 E4 | F4 . . | . . r |`,
  },
  {
    id: 'londonderry-air',
    text: `title: Londonderry Air (Danny Boy, 1855)
key: Bb
tempo: 76
style: ballad
| N.C. | Bb | Bb7 | Eb | Eb |
> r A3 Bb3 C4 | D4 . . C4 | D4 G4 F4 D4 | C4 Bb3 G3 . | r Bb3 D4 Eb4 |
| Bb | Gm | F7 | F7 |
> F4 . . G4 | F4 D4 Bb3 D4 | C4 . . . | r A3 Bb3 C4 |
| Bb | Bb7 | Eb | Eb F7 |
> D4 . . C4 | D4 G4 F4 D4 | C4 Bb3 G3 F3 | G3 A3 Bb3 C4 |
| Bb | Bb F7 | Bb | Bb |
> D4 . . Eb4 | D4 C4 Bb3 C4 | Bb3 . . . | r F4 G4 A4 |
| Eb | Eb | Bb | Bb |
> Bb4 . . A4 | A4 G4 F4 G4 | F4 D4 Bb3 . | r F4 G4 A4 |
| Gm | C7 | F7 | F7 |
> Bb4 . . A4 | A4 G4 F4 D4 | C4 . . . | r F4 F4 F4 |
| Bb | Eb | Bb | Eb |
> D5 . . C5 | C5 Bb4 G4 Bb4 | F4 D4 Bb3 . | r A3 Bb3 C4 |
| Bb Eb | Bb F7 | Bb | Bb |
> D4 G4 F4 D4 | C4 Bb3 G3 A3 | Bb3 . . . | . . . r |`,
  },
  {
    id: 'loch-lomond',
    text: `title: Loch Lomond (1841)
key: F
tempo: 96
style: straight
| N.C. | F Dm | Gm Bb | F Dm | Bb F |
> r r r [C4 D4] | F4 . F4 G4 A4 . G4 F4 | G4 . G4 F4 D4 . C4 D4 | F4 F4 F4 [A4 C5] | D5 . C5 C5 |
| Bb F | Gm Bb | F Bb | C7 F |
> D5 . D5 C5 A4 . A4 C5 | Bb4 A4 G4 F4 D4 . C4 D4 | F4 F4 A4 C5 D5 . C5 A4 | G4 . F4 C4 |
| F Dm | Bb F | F Dm | Bb F |
> F4 . F4 G4 A4 . A4 G4 | F4 . F4 D4 C4 . C4 D4 | F4 . F4 F4 F4 . A4 C5 | D5 . C5 C5 |
| Bb F | Gm Bb | F Bb | C7 F |
> D5 . D5 C5 A4 . A4 C5 | Bb4 A4 G4 F4 D4 . C4 D4 | F4 F4 A4 C5 D5 . C5 A4 | G4 . F4 . |`,
  },
  {
    id: 'molly-malone',
    text: `title: Molly Malone (1883)
key: F
time: 3/4
tempo: 116
style: straight
| N.C. | F | Dm | Gm | C7 |
> r r C4 | F4 F4 F4 | F4 A4 F4 | G4 G4 G4 | G4 Bb4 G4 |
| F | Dm | G7 | C7 |
> A4 G4 F4 | C5 Bb4 A4 | A4 G4 F4 | G4 . [C4 C4] |
| F | Dm | Gm | C7 |
> F4 F4 F4 | F4 A4 F4 | G4 G4 G4 | G4 Bb4 [G4 G4] |
| F | F | F . C7 | F |
> A4 C5 Bb4 | A4 C5 Bb4 | A4 . . F4 G4 . | F4 . C4 |
| F | Dm | Gm | C7 |
> F4 F4 F4 | F4 A4 F4 | G4 G4 G4 | G4 Bb4 [G4 G4] |
| F | F | F . C7 | F |
> A4 C5 Bb4 | A4 C5 Bb4 | A4 . . F4 G4 . | F4 . r |`,
  },
  {
    id: 'streets-of-laredo',
    text: `title: Streets of Laredo (traditional)
key: F
time: 3/4
tempo: 108
style: straight
| N.C. | F | C7 | F | C7 |
> r r C5 | C5 . . Bb4 A4 . | Bb4 C5 Bb4 | A4 . . G4 F4 . | E4 C4 C4 |
| F | C7 | F | C7 |
> F4 F4 F4 | G4 A4 Bb4 | A4 A4 F4 | G4 . C5 |
| F | C7 | F | C7 |
> C5 . . Bb4 A4 . | Bb4 C5 Bb4 | A4 . . G4 F4 . | E4 C4 C4 |
| F | Gm | C7 | F |
> F4 F4 F4 | G4 A4 Bb4 | A4 G4 E4 | F4 . r |`,
  },
  {
    id: 'simple-gifts',
    text: `title: Simple Gifts (1848)
key: F
tempo: 100
style: straight
| N.C. | F | F | C7 | C7 |
> r r r [C4 C4] | F4 . F4 G4 A4 F4 A4 Bb4 | C5 . C5 Bb4 A4 . G4 F4 | G4 G4 G4 G4 | G4 A4 G4 E4 C4 . C4 . |
| F | F | C7 | F |
> F4 . F4 G4 A4 F4 A4 Bb4 | C5 . C5 Bb4 A4 . G4 F4 | G4 . G4 . A4 . A4 G4 | F4 F4 F4 . |
| F | F | F | C7 |
> C5 . . . A4 . . G4 | A4 Bb4 A4 G4 F4 . . G4 | A4 . A4 Bb4 C5 . Bb4 A4 | G4 . G4 A4 G4 . . C4 |
| F | F | C7 | F |
> F4 . . . F4 . . G4 | A4 . A4 Bb4 C5 . C5 C5 | G4 . G4 . A4 . A4 G4 | F4 F4 F4 r |`,
  },
  {
    id: 'ode-to-joy',
    text: `title: Ode to Joy (Beethoven, 1824)
key: F
tempo: 116
style: straight
| F | C7 | F | F C7 |
> A4 A4 Bb4 C5 | C5 Bb4 A4 G4 | F4 F4 G4 A4 | A4 . . G4 G4 . . . |
| F | C7 | F | C7 F |
> A4 A4 Bb4 C5 | C5 Bb4 A4 G4 | F4 F4 G4 A4 | G4 . . F4 F4 . . . |
| C7 | C7 F | C7 | G7 C7 |
> G4 G4 A4 F4 | G4 [A4 Bb4] A4 F4 | G4 [A4 Bb4] A4 G4 | F4 G4 C4 . |
| F | C7 | F | C7 F |
> A4 A4 Bb4 C5 | C5 Bb4 A4 G4 | F4 F4 G4 A4 | G4 . . F4 F4 . . . |`,
  },
  {
    id: 'brahms-lullaby',
    text: `title: Lullaby (Brahms, 1868)
key: F
time: 3/4
tempo: 84
style: ballad
| N.C. | F | F | F | C7 |
> r r [A4 A4] | C5 . . A4 A4 . | C5 . [A4 C5] | F5 . E5 . . D5 | D5 C5 [G4 A4] |
| C7 | C7 | C7 | F |
> Bb4 G4 [G4 A4] | Bb4 . [G4 Bb4] | [E5 D5] C5 E5 | F5 . [F4 F4] |
| Bb | F | C7 | F |
> F5 . [D5 Bb4] | C5 . [A4 F4] | Bb4 C5 D5 | C5 . [F4 F4] |
| Bb | F | C7 | F |
> F5 . [D5 Bb4] | C5 . [A4 F4] | Bb4 A4 G4 | F4 . r |`,
  },
  {
    id: 'battle-hymn',
    text: `title: Battle Hymn of the Republic (1862)
key: C
tempo: 108
style: straight
| N.C. | C | C | F | C |
> r r r [r G4] | G4 G4 G4 F4 E4 G4 C5 D5 | E5 E5 E5 D5 C5 . C5 B4 | A4 A4 A4 B4 C5 B4 C5 A4 | G4 A4 G4 E4 G4 . G4 G4 |
| C | C | Dm G7 | C |
> G4 G4 G4 F4 E4 G4 C5 D5 | E5 E5 E5 D5 C5 . C5 . | D5 D5 C5 B4 | C5 . . r |
| C | C Am | F | C |
> G4 . . F4 E4 G4 C5 D5 | E5 . C5 . | A4 . . B4 C5 B4 C5 A4 | G4 . E4 . |
| C | C | Dm G7 | C |
> G4 . . F4 E4 G4 C5 D5 | E5 . C5 C5 | D5 D5 C5 B4 | C5 . . r |`,
  },
  {
    id: 'endearing-young-charms',
    text: `title: Believe Me, If All Those Endearing Young Charms (1808)
key: F
time: 3/4
tempo: 96
style: ballad
| N.C. | F | F | Bb | Bb |
> r r [A4 G4] | F4 . . G4 F4 . | F4 A4 C5 | Bb4 D5 F5 | F5 . [E5 D5] |
| F | C7 | F | F |
> C5 . . Bb4 A4 . | G4 . . F4 G4 . | A4 . . | . . [A4 G4] |
| F | F | Bb | Bb |
> F4 . . G4 F4 . | F4 A4 C5 | Bb4 D5 F5 | F5 . [E5 D5] |
| F | C7 | F | F |
> C5 F5 A4 | G4 . . F4 G4 . | F4 . . | . . [C5 Bb4] |
| F | F | Bb | Bb |
> A4 C5 F5 | F5 . [C5 C5] | D5 Bb4 F5 | F5 . [E5 D5] |
| F | C7 | F | F |
> C5 . . Bb4 A4 . | G4 . . F4 G4 . | A4 . . | . . [A4 G4] |
| F | F | Bb | Bb |
> F4 . . G4 F4 . | F4 A4 C5 | Bb4 D5 F5 | F5 . [E5 D5] |
| F | C7 | F | F |
> C5 F5 A4 | G4 . . F4 G4 . | F4 . . | . . r |`,
  },
  {
    id: 'early-one-morning',
    text: `title: Early One Morning (1787)
key: F
tempo: 116
style: straight
| F | F | Bb | C7 |
> F4 . F4 F4 | F4 A4 C5 C5 | D5 Bb4 G4 F4 | E4 G4 C4 . |
| F | F | Bb C7 | F |
> F4 . F4 F4 | F4 A4 C5 C5 | D5 Bb4 G4 E4 | F4 . . r |
| C7 | F | C7 | F |
> G4 . A4 Bb4 | C5 A4 F4 . | G4 . A4 Bb4 | C5 A4 F4 . |
| F | Bb F | F C7 | F |
> F4 A4 C5 F5 | E5 D5 C5 Bb4 | A4 G4 F4 E4 | F4 . . r |`,
  },
  {
    id: 'working-on-the-railroad',
    text: `title: I’ve Been Working on the Railroad (1894)
key: F
tempo: 116
style: straight
| F | F | Bb | F |
> F4 . . C4 F4 C4 F4 G4 | A4 . F4 . | Bb4 . . Bb4 F4 . G4 . | A4 . . r |
| F | F | G7 | C7 |
> F4 . . C4 F4 C4 F4 G4 | A4 . . . F4 . A4 A4 | A4 G4 G4 A4 | G4 . . r |
| C7 | F | Bb | A7 |
> G4 . . G4 F#4 G4 A4 G4 | F4 . C4 . | Bb4 . Bb4 Bb4 F4 F4 G4 G4 | A4 . . r |
| Bb | F | F C7 | F |
> D4 . . E4 F4 E4 F4 D4 | C4 . F4 . | A4 Bb4 A4 G4 | F4 . . r |
| F | Bb | C7 | F |
> C4 C4 C4 C4 F4 . . . | D4 D4 D4 D4 G4 . . . | E4 E4 E4 E4 D4 . E4 . | F4 G4 A4 . |
| F | Bb | C7 | F |
> C4 C4 C4 C4 F4 . . . | D4 D4 D4 D4 G4 . . . | E4 E4 E4 E4 D4 . E4 . | F4 . . r |`,
  },
  {
    id: 'america-the-beautiful',
    text: `title: America the Beautiful (Ward, 1882)
key: F
tempo: 92
style: straight
| N.C. | F | C7 | C7 | F |
> r r r C4 | C4 . . A3 A3 . C4 . | C4 . . G3 G3 . A3 . | Bb3 C4 D4 E4 | C4 . . C4 |
| F | C7 | G7 | C7 |
> C4 . . A3 A3 . C4 . | C4 . . G3 G3 . G4 . | F#4 G4 A4 D4 | G4 . . C4 |
| F | C7 | C7 | F |
> A4 . . A4 G4 . F4 . | F4 . . E4 E4 . F4 . | G4 E4 D4 C4 | F4 . . F4 |
| Bb | F | Bb C7 | F |
> F4 . . D4 D4 . F4 . | F4 . . C4 C4 . C4 . | D4 F4 C4 G4 | F4 . . r |`,
  },
  {
    id: 'the-water-is-wide',
    text: `title: The Water Is Wide (traditional)
key: F
tempo: 80
style: ballad
| F | F | Bb | F |
> r C4 [F4 F4] G4 | A4 . . . | . . G4 . F4 . . D4 | C4 . . . |
| Dm | Dm | Bb | C7 |
> . C4 F4 E4 | F4 . . . | . . G4 . A4 . . Bb4 | G4 . . . |
| Am | F | Gm | F |
> . . G4 . A4 . . Bb4 | C5 . . . | . . Bb4 A4 G4 . . F4 | A4 . . . |
| Bb | C7 | C7 | F |
> . . G4 . F4 . . D4 | C4 . . . | . . C4 . D4 F4 . . | F4 . . r |`,
  },
  {
    id: 'yellow-rose',
    text: `title: The Yellow Rose of Texas (1858)
key: F
tempo: 126
style: straight
| N.C. | F | F | F | F |
> r r r [C4 Bb3] | A3 C4 C4 C4 | D4 C4 . Bb3 | A3 . C4 . F4 . . G4 | A4 . . C4 |
| F | F | G7 | C7 |
> A4 A4 A4 A4 | A4 G4 . F4 | E4 . F4 . G4 . . A4 | G4 . . [C4 Bb3] |
| F | F | F | F7 |
> A3 C4 C4 C4 | D4 C4 . Bb3 | A3 . C4 . F4 . . G4 | A4 . . C4 |
| Bb | Bb | F C7 | F |
> C4 Bb4 Bb4 Bb4 | Bb4 A4 . G4 | F4 . C4 . A4 . . G4 | F4 . . r |`,
  },
  {
    id: 'drunken-sailor',
    text: `title: Drunken Sailor (traditional)
key: Dm
tempo: 108
style: straight
| Dm | C | Dm | C Dm |
> A4 [A4 A4] A4 [A4 A4] A4 D4 F4 A4 | G4 [G4 G4] G4 [G4 G4] G4 C4 E4 G4 | A4 [A4 A4] A4 [A4 A4] A4 B4 C5 D5 | C5 A4 G4 E4 D4 . D4 . |
| Dm | C | Dm | C Dm |
> A4 . A4 . A4 D4 F4 A4 | G4 . G4 . G4 C4 E4 G4 | A4 . A4 . A4 B4 C5 D5 | C5 A4 G4 E4 D4 . D4 . |`,
  },
  {
    id: 'greensleeves',
    text: `title: Greensleeves (1580)
key: Dm
time: 3/4
tempo: 104
style: ballad
| N.C. | Dm | Dm | C | C |
> r r D4 | F4 . G4 | A4 . . B4 A4 . | G4 . E4 | C4 . . D4 E4 . |
| Dm | Bb | A7 | A7 |
> F4 . D4 | D4 . . C#4 D4 . | E4 . C#4 | A3 . D4 |
| Dm | Dm | C | C |
> F4 . G4 | A4 . . B4 A4 . | G4 . E4 | C4 . . D4 E4 . |
| Bb | A7 | Dm | Dm |
> F4 . . E4 D4 . | C#4 . . B3 C#4 . | D4 . . | D4 . . |
| F | F | C | C |
> C5 . . | C5 . . B4 A4 . | G4 . E4 | C4 . . D4 E4 . |
| Dm | Bb | A7 | A7 |
> F4 . D4 | D4 . . C#4 D4 . | E4 . C#4 | A3 . . |
| F | F | C | C |
> C5 . . | C5 . . B4 A4 . | G4 . E4 | C4 . . D4 E4 . |
| Bb | A7 | Dm | Dm |
> F4 . . E4 D4 . | C#4 . . B3 C#4 . | D4 . . | . . r |`,
  },
  {
    id: 'john-peel',
    text: `title: D’ye Ken John Peel (1820s)
key: F
tempo: 108
style: straight
| N.C. | F | F | C7 | C7 |
> r r r [A4 Bb4] | C5 C5 A4 [A4 Bb4] | C5 C5 A4 [G4 A4] | Bb4 Bb4 G4 [G4 A4] | Bb4 Bb4 G4 [A4 G4] |
| F | Bb F | Bb F | C7 F |
> F4 F4 F5 [F5 E5] | E5 [D5 D5] C5 [Bb4 A4] | D5 [Bb4 G4] F4 [E4 E4] | G4 . F4 r |`,
  },
  {
    id: 'bluebells',
    text: `title: The Bluebells of Scotland (1801)
key: F
tempo: 108
style: straight
| N.C. | F Bb | F Bb | F C7 | F |
> r r r C5 | F5 . E5 D5 | C5 . D5 [E5 F5] | A4 A4 Bb4 G4 | F4 . . C5 |
| F Bb | F Bb | F C7 | F |
> F5 . E5 D5 | C5 . D5 [E5 F5] | A4 A4 Bb4 G4 | F4 . . C5 |
| F | F Bb | C G7 | C7 |
> A4 F4 A4 C5 | F5 . D5 [E5 F5] | E5 C5 D5 B4 | C5 . D5 E5 |
| F Bb | F Bb | F C7 | F |
> F5 . E5 D5 | C5 . D5 [E5 F5] | A4 A4 Bb4 G4 | F4 . . r |`,
  },
  {
    id: 'take-me-out',
    text: `title: Take Me Out to the Ball Game (Von Tilzer, 1908)
key: C
time: 3/4
tempo: 160
style: straight
| C | C | G7 | G7 |
> C4 . C5 | A4 G4 E4 | G4 . . | D4 . . |
| C | C | G7 | G7 |
> C4 . C5 | A4 G4 E4 | G4 . . | . . r |
| A7 | A7 | Dm | Dm |
> A4 G#4 A4 | E4 F4 G4 | A4 . F4 | D4 . . |
| D7 | D7 | G7 | G7 |
> A4 . A4 | A4 B4 C5 | D5 B4 A4 | G4 E4 D4 |
| C | C | G7 | G7 |
> C4 . C5 | A4 G4 E4 | G4 . . | D4 . D4 |
| C | C7 | F | F |
> C4 . D4 | E4 F4 G4 | A4 . . | . A4 B4 |
| F | F#dim7 | C | A7 |
> C5 . . | C5 . . | C5 B4 A4 | G4 F#4 G4 |
| D7 | G7 | C | C |
> A4 . . | B4 . . | C5 . . | . . r |`,
  },
  {
    id: 'daisy-bell',
    text: `title: Daisy Bell (Dacre, 1892)
key: Bb
time: 3/4
tempo: 152
style: straight
| Bb | Bb | Bb | Bb |
> F5 . . | D5 . . | Bb4 . . | F4 . . |
| Eb | Eb | Bb | Bb |
> G4 A4 Bb4 | G4 . Bb4 | F4 . . | . . r |
| F7 | F7 | Bb | Bb |
> C5 . . | F5 . . | D5 . . | Bb4 . . |
| Gm | C7 | F7 | F7 |
> G4 A4 Bb4 | C5 . D5 | C5 . . | . . D5 |
| F7 | F7 | Bb | Bb |
> Eb5 D5 C5 | F5 . D5 | C5 Bb4 . | . . C5 |
| Bb | Eb | Bb | Bb |
> D5 . Bb4 | G4 . Bb4 | G4 F4 . | . . F4 |
| Bb | F7 | Bb | F7 |
> Bb4 . D5 | C5 . F4 | Bb4 . D5 | C5 D5 Eb5 |
| Bb | F7 | Bb | Bb |
> F5 D5 Bb4 | C5 . F4 | Bb4 . . | . . r |`,
  },
  {
    id: 'call-you-sweetheart',
    text: `title: Let Me Call You Sweetheart (1910)
key: F
time: 3/4
tempo: 108
style: ballad
| F | F | F | F |
> A3 . C4 | F4 . G4 | A4 C4 . | B3 . C4 |
| Bb | Bb | Gm | Gm |
> D4 . . | D4 . . | D4 . . | . . r |
| C7 | C7 | C7 | C7 |
> E4 . Eb4 | E4 . F4 | G4 E4 . | D4 . E4 |
| F | F | C7 | C7 |
> C4 . . | C4 . . | C4 . . | . . r |
| F | F | F | F |
> A3 . C4 | F4 . G4 | A4 C4 . | B3 . C4 |
| D7 | D7 | Gm | Gm |
> D4 . . | D4 . . | G4 . . | . . . |
| Bb | C7 | F | D7 |
> G4 . F4 | E4 . F4 | A4 C4 . | Bb4 . A4 |
| G7 | C7 | F | F |
> D4 . . | E4 . . | F4 . . | . . r |`,
  },
  {
    id: 'jingle-bells',
    text: `title: Jingle Bells (Pierpont, 1857)
key: F
tempo: 132
style: straight
| F | F | F | Bb |
> C4 A4 G4 F4 | C4 . . [C4 C4] | C4 A4 G4 F4 | D4 . . D4 |
| Bb | C7 | C7 | F |
> D4 Bb4 A4 G4 | E4 . . E4 | C5 C5 Bb4 G4 | A4 . . C4 |
| F | F | F | Bb |
> C4 A4 G4 F4 | C4 . . C4 | C4 A4 G4 F4 | D4 . . D4 |
| Bb | C7 | C7 | F C7 |
> D4 Bb4 A4 G4 | C5 C5 C5 C5 | D5 C5 Bb4 G4 | F4 . C5 . |
| F | F | F | F |
> A4 A4 A4 . | A4 A4 A4 . | A4 . C5 . F4 . . G4 | A4 . . . |
| Bb | F | G7 | C7 |
> Bb4 . Bb4 . Bb4 . . Bb4 | Bb4 A4 A4 [A4 A4] | A4 G4 G4 A4 | G4 . C5 . |
| F | F | F | F |
> A4 A4 A4 . | A4 A4 A4 . | A4 . C5 . F4 . . G4 | A4 . . . |
| Bb | F | C7 | F |
> Bb4 . Bb4 . Bb4 . . Bb4 | Bb4 A4 A4 [A4 A4] | C5 C5 Bb4 G4 | F4 . . r |`,
  },
  {
    id: 'jolly-old-saint-nicholas',
    text: `title: Jolly Old Saint Nicholas (1865)
key: F
tempo: 108
style: straight
| F C7 | Dm F | Bb F | C7 |
> A4 A4 A4 A4 G4 G4 G4 . | F4 F4 F4 F4 A4 . . . | D4 D4 D4 D4 C4 C4 A4 . | E4 F4 G4 A4 G4 . . . |
| F C7 | Dm F | Bb F | C7 F |
> A4 A4 A4 A4 G4 G4 G4 . | F4 F4 F4 F4 A4 . . . | D4 D4 D4 D4 C4 C4 A4 . | G4 F4 G4 A4 F4 . . . |`,
  },
  {
    id: 'up-on-the-housetop',
    text: `title: Up on the Housetop (Hanby, 1864)
key: F
tempo: 126
style: straight
| F | F | Bb F | C7 |
> C5 . C5 D5 C5 . A4 . | F4 A4 C5 . | D5 D5 C5 A4 | G4 C5 C5 . |
| F | F | Bb F | C7 F |
> C5 . C5 D5 C5 . A4 . | F4 A4 C5 . | D5 . D5 D5 C5 . A4 A4 | G4 C5 F4 . |
| Bb | F | C7 | F |
> Bb4 Bb4 D5 . | C5 [C5 C5] A4 . | G4 G4 Bb4 . | A4 [C5 C5] F4 . |
| F | Bb | F | C7 F |
> C5 . C5 D5 C5 . A4 . | Bb4 C5 D5 . | C5 . C5 D5 C5 C5 A4 . | G4 C5 F4 . |`,
  },
  {
    id: 'o-christmas-tree',
    text: `title: O Christmas Tree (1824)
key: F
time: 3/4
tempo: 104
style: straight
| N.C. | F | F | C7 | F |
> r r C4 | [F4 F4] F4 G4 | [A4 A4] A4 [. A4] | [G4 A4] Bb4 E4 | G4 F4 C4 |
| F | F | C7 | F |
> [F4 F4] F4 G4 | [A4 A4] A4 [. A4] | [G4 A4] Bb4 E4 | G4 F4 [. C5] |
| F | Gm | C7 | F |
> [C5 A4] D5 [. C5] | [C5 Bb4] Bb4 [. Bb4] | [Bb4 G4] C5 [. Bb4] | [Bb4 A4] A4 C4 |
| F | F | C7 | F |
> [F4 F4] F4 G4 | [A4 A4] A4 [. A4] | [G4 A4] Bb4 E4 | G4 F4 r |`,
  },
  {
    id: 'good-king-wenceslas',
    text: `title: Good King Wenceslas (1582)
key: F
tempo: 120
style: straight
| F | F | Bb C7 | F |
> F4 F4 F4 G4 | F4 F4 C4 . | D4 C4 D4 E4 | F4 . F4 . |
| F | F | Bb C7 | F |
> F4 F4 F4 G4 | F4 F4 C4 . | D4 C4 D4 E4 | F4 . F4 . |
| F C7 | F | Bb C7 | F |
> C5 Bb4 A4 G4 | A4 G4 F4 . | D4 C4 D4 E4 | F4 . F4 . |
| F C7 | F C7 | F C7 | F Bb | F |
> C4 C4 D4 E4 | F4 F4 G4 . | C5 Bb4 A4 G4 | F4 . Bb4 . | F4 . . r |`,
  },
  {
    id: 'god-rest-ye',
    text: `title: God Rest Ye Merry, Gentlemen (traditional)
key: Dm
tempo: 126
style: straight
| N.C. | Dm | Bb A7 | Dm Bb | A7 |
> r r r D4 | D4 A4 A4 G4 | F4 E4 D4 C4 | D4 E4 F4 G4 | A4 . . D4 |
| Dm | Bb A7 | Dm Bb | A7 |
> D4 A4 A4 G4 | F4 E4 D4 C4 | D4 E4 F4 G4 | A4 . . A4 |
| Gm | F | Dm | C |
> Bb4 G4 A4 Bb4 | C5 D5 A4 G4 | F4 D4 E4 F4 | G4 . F4 G4 |
| F Bb | Dm A7 | Dm | C |
> A4 . Bb4 A4 | A4 G4 F4 E4 | D4 . [F4 E4] D4 | G4 . F4 G4 |
| F | Dm A7 | Dm |
> A4 Bb4 C5 D5 | A4 G4 F4 E4 | D4 . . r |`,
  },
  {
    id: 'away-in-a-manger',
    text: `title: Away in a Manger (1887)
key: F
time: 3/4
tempo: 96
style: ballad
| N.C. | F | F | Bb | F |
> r r C5 | C5 . . Bb4 A4 . | A4 . . G4 F4 . | F4 E4 D4 | C4 . C4 |
| C7 | C7 | Bb | F |
> C4 . . D4 C4 . | C4 G4 E4 | D4 C4 F4 | A4 . C5 |
| F | F | Bb | F |
> C5 . . Bb4 A4 . | A4 . . G4 F4 . | F4 E4 D4 | C4 . C4 |
| C7 | F | C7 | F |
> Bb4 . . A4 G4 . | A4 G4 F4 | G4 D4 E4 | F4 . r |`,
  },
  {
    id: 'hark-the-herald',
    text: `title: Hark! The Herald Angels Sing (Mendelssohn, 1840)
key: F
tempo: 112
style: straight
| F | F C7 | F | F C7 F . |
> C4 . F4 . F4 . . E4 | F4 A4 A4 G4 | C5 . C5 . C5 . . Bb4 | A4 G4 A4 . |
| F | Dm G7 | C G7 | G7 C |
> C4 . F4 . F4 . . E4 | F4 A4 A4 G4 | C5 . G4 . G4 . . E4 | E4 D4 C4 . |
| F | Bb F C7 . | F | Bb F C7 . |
> C5 C5 C5 F4 | Bb4 A4 A4 G4 | C5 C5 C5 F4 | Bb4 A4 A4 G4 |
| Bb | Gm D7 Gm . | C7 F | F C7 F . |
> D5 D5 D5 C5 | Bb4 A4 Bb4 . | G4 . A4 Bb4 C5 . . F4 | F4 G4 A4 . |
| Bb | Gm D7 Gm . | C7 F | F C7 F . |
> D5 . . D5 D5 . C5 . | Bb4 A4 Bb4 . | G4 . A4 Bb4 C5 . . F4 | F4 G4 F4 . |`,
  },
];
