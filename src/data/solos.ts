import type { Preset } from './presets';

/**
 * Solos to learn: what a player made up on the spot, written out note for note.
 *
 * The three old ones were taken down for this app from records first published in 1921 and 1923,
 * whose recordings and tunes are both in the US public domain (a recording is free 100 years after
 * the year it came out). Pitches and timing were measured from the harmonics of the clarinet and
 * checked against the record again. All three are written an octave below the record, where a newer
 * clarinet player is comfortable; slides are written as plain notes. Only add a solo whose record is
 * that old, or one of our own: a solo has its own rights, apart from the tune it is played on.
 */
export const SOLOS: Preset[] = [
  {
    // King Oliver's Jazz Band, Columbia 14003-D, Chicago, 16 October 1923 (from 1:31). Usually credited to
    // Jimmie Noone; some say Buster Bailey. Duke Ellington made "Creole Love Call" out of it.
    id: 'solo-camp-meeting',
    text: `title: Camp Meeting Blues solo (King Oliver’s band, 1923)
key: Eb
tempo: 107
style: swing
| Eb Bb7 | Eb Bb7 | Eb Bb7 | Eb Eb7 |
> Bb3 . . . | [r G3] [Bb3 G3] [Bb3 G3] [Bb3 G3] | Bb3 . . . | [r G3] [Bb3 G3] [Bb3 G3] [Bb3 G3 C4 .] |
| Ab | Ab Abm | Eb | Eb |
> C4 . . . | [r Ab3] [C4 Ab3] [C4 Ab3] [C4 Ab3] | C4 . r r | r r [Bb3 C4] [Db4 D4] |
| Bb7 | F7 Bb7 | Eb | Eb Bb7 |
> D4 [. Bb3] Bb3 [Eb4 F4 Gb4 G4] | [. F4] [Eb4 C4] [Bb3 Gb3] [G3 F3] | Eb3 . r r | r r r r |`,
  },
  {
    // Johnny Dodds with King Oliver's Creole Jazz Band, Gennett 5132, Richmond, 6 April 1923 (from 0:33).
    // He plays the same chorus twice, which is how the notes were checked.
    id: 'solo-dippermouth',
    text: `title: Dippermouth Blues solo (Johnny Dodds, 1923)
key: C
tempo: 200
style: swing
| C | F#dim7 | C | C7 |
> C5 . . . | Bb4 . . A4 | G4 . . [r Eb4] | [E4 C5] [D5 C5] [Bb4 G4] [E4 C4] |
| F | F#dim7 | C | A7 |
> F4 . . r | C5 . . A4 | [E4 Eb4] [r C5] . . | [C5 Eb5] [Db5 A4] [G4 E4] [Eb4 C4] |
| G7 | G7 | C | C G7 |
> D4 . [r A4] [Ab4 A4] | [G4 F4] [E4 G4] [F4 D4] [B4 D4] | C4 . . . | r r r r |`,
  },
  {
    // Larry Shields with the Original Dixieland Jazz Band, Victor 18772, New York, 25 May 1921 (from 2:19). Tune: W. C. Handy, 1914.
    id: 'solo-st-louis',
    text: `title: St. Louis Blues solo (Larry Shields, 1921)
key: F
tempo: 160
style: shuffle
[First time] | F7 | F7 | F7 | F7 |
> F5 . . . | r D5 C5 A4 | A4 C4 Eb4 . | [. Ab3] . . . |
| Bb7 | Bb7 | F | F |
> . [. F3] . r | Ab3 [. F3] . r | [C4 D4 C4] [r C4] r [r C4] | [D4 C4] [r C4] r r |
| C7 | C7 | F | F C7 |
> [r C4] [D4 Eb4 E4] [G4 E4 C4] [. C5] | . . [Ab4 A4 C4] [. D4] | F4 [Eb4 D4] [C4 D4 C4] [A3 C4 F3] | r r r C4 |
[Second time] | F7 | F7 | F7 | F7 |
> F4 . . . | . r r D4 | A4 . [r F4] F5 | . . . [. D5] |
| Bb7 | Bb7 | F | F |
> [. C5] [. Bb4] [. F4] . | [Ab4 G4] [. F4] [. D4] . | A3 [Ab3 F3] . r | A3 [Ab3 F3] . r |
| C7 | C7 | F | F C7 |
> [r C4] [D4 Eb4 E4] [G4 E4 C4] [. C5] | . . [Ab4 A4 C4] [. D4] | F4 [Eb4 D4] [C4 D4 C4] [A3 C4] | . . . r |`,
  },
  {
    // Our own, not from any record: two chords, one octave, no crossing the clarinet's break.
    // It fits Fazon's groove too, a whole step up.
    id: 'solo-two-chord-strut',
    text: `title: Two-Chord Strut (our own)
key: F
tempo: 88
style: straight
[Riff] | Gm7 | C7 | Gm7 | C7 |
> G3 [r Bb3] [C4 Bb3] G3 | r [r G3] [Bb3 D4] C4 | G3 [r Bb3] [C4 Bb3] G3 | [r D4] [C4 Bb3] G3 r |
[Answer] | Gm7 | C7 | Gm7 | C7 |
> [D4 D4] [r F4] [D4 C4] Bb3 | [r C4] E4 [D4 C4] G3 | [D4 D4] [r F4] [D4 C4] Bb3 | C4 [r Bb3] G3 r |
[Up top] | Gm7 | C7 | Gm7 | C7 |
> G4 [. F4] [D4 F4] G4 | [r G4] [E4 G4] [. E4] C4 | G4 [. F4] [D4 C4] [Db4 C4] | Bb3 [G3 Bb3] C4 r |
[Home] | Gm7 | C7 | Gm7 C7 | Gm7 |
> [Bb3 C4] [Db4 D4] [r F4] [D4 C4] | [r G4] [r E4] [D4 C4] [r G3] | [Bb3 Bb3] [r C4] [Bb3 G3] F3 | G3 . r r |`,
  },
];
export const SOLO_IDS = new Set(SOLOS.map((s) => s.id));
/** The drums each one is played over, where the plain feel isn't it. */
export const SOLO_GROOVE: Record<string, string> = { 'solo-camp-meeting': 'two-feel', 'solo-two-chord-strut': 'pocket' };
