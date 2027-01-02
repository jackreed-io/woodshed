# Woodshed dev log

What changed in each update, newest first, with pictures. Updated with every release.

## v0.71 — Every fingering checked (2 Jan 2027)

Jack: "Can you double check all of the fingerings for all of the instruments and just make sure that all of the diagrams are accurate for all the instruments and all of the keys and for all the songs?"

Every note of every instrument was compared with a published chart, then every song with a tune was run through all 12 keys on every instrument. Clarinet and trumpet were right already. These were wrong or not the usual way, and are fixed:

- **Flute, high D** showed the fingering for A. It now lifts the first finger, as it should.
- **Flute B♭** is now first finger of each hand, the one the charts give first. The thumb B♭ is there as the second choice.
- **Sax B♭** is now the side key, the one the charts give first, with the bis key as the second choice. **Low B♭, B and C♯** now show the low C key as well.
- **Fiddle flats:** E♭ and A♭ (and B♭ on the E string) are a low 4th finger when the music spells them as flats, and a high 3rd when it says D♯ or G♯.
- **Piano scales and arpeggios:** straight scales and major and minor arpeggios now have the finger numbers from the scale books, in every key and both hands. Before, several were odd, such as two-octave C major and most of the flat keys.
- **Which key is down:** sax side, palm and little-finger keys, and the flute's two lowest keys, are drawn as a group, so you can tell which one to press without reading the words.
- **With friends:** the flute, sax and trumpet fingerings were nearly white on the paper look, so you could hardly see them. They are now in ink. On guitar and bass, the tune often jumped octaves in the middle of a phrase; now it stays whole.
- **It stays right:** the charts are written into the tests, so a wrong fingering can't come back unnoticed.

![Some of the corrected fingerings](screenshots/v71-fixed.png)
![With friends: fingerings you can see, and the tune whole on bass](screenshots/v71-friends.png)
![The same on a phone](screenshots/v71-friends-phone.png)
![B♭ major on piano, fingered as the scale books have it](screenshots/v71-piano.png)

## v0.70.1 — Help is now Views (31 Dec 2026)

Jack: "The menu that says 'help' where you can change displays of stuff should read like 'views' or something."

- **Views** is the new name of the *Help* button on the reading screen. What's inside is the same: the melody, names and colors on the notes, fingerings, the moving line, and the size of the music.

![The Views menu](screenshots/v701-views.png)
![The same on a phone](screenshots/v701-views-phone.png)

## v0.70 — Solos to learn (31 Dec 2026)

Jack: "Can you find some reasonable clarinet solos for me to learn, beginner, intermediate, but fun? I just want to try doing a solo on a jazzy song or a funky song."

- **Solos to learn** is a new shelf at the top of the song list, with four solos. Each has the band, the fingerings, looping, *Learn it in pieces* and the *Easier* dial, like any song.
- **Two-Chord Strut:** a funky solo of our own, not from a record. Sixteen bars, one octave, and you never cross the clarinet's break.
- **Camp Meeting Blues, 1923:** the slow clarinet solo from King Oliver's band that Duke Ellington turned into *Creole Love Call*. Twelve bars, mostly a two-note rocking figure.
- **Dippermouth Blues, 1923:** Johnny Dodds's chorus.
- **St. Louis Blues, 1921:** Larry Shields, two choruses of long wails and one great lick that comes back.
- **Where the notes come from:** measured from the old records, which are free to use now, and checked against them again. They are an octave lower than on the records, so they sit where a newer player is comfortable. Slides are written as plain notes.

![Solos to learn, in the song list](screenshots/v70-list.png)
![Camp Meeting Blues, with fingerings](screenshots/v70-camp-read.png)
![St. Louis Blues](screenshots/v70-stlouis-read.png)
![Two-Chord Strut on a phone](screenshots/v70-strut-phone.png)

## v0.69.1 — Read in C is back on every horn (31 Dec 2026)

Jack: "Where is C read for the instruments?"

- **Read C was cut off.** On a wide window, *Switch instrument* put the name and both buttons on one row, and *C* ran off the edge of the card. Now the name has its own row and *Read B♭* (or *E♭*) and *Read C* sit side by side under it, on clarinet, alto sax, tenor sax and trumpet, at every screen width.
- **Upright iPad:** three players to a row instead of five, so the buttons fit there too.

![Read C on every horn](screenshots/v691-pick.png)
![The same on a phone](screenshots/v691-pick-phone.png)

## v0.69 — Tune up (31 Dec 2026)

Jack: "Is there a tuning mode? Where you can press a note to play? I need to tune my clarinet to F." And: "For guitar, bass, ukulele, violin and then also just any note for anything."

- **Tune up** is a button on Home, beside *Or just play*. It opens on your own instrument.
- **Guitar, bass, ukulele, violin:** tap a string and it plays until you tap again. Plucked strings are plucked over and over; the violin holds.
- **Any note:** a keyboard in three octaves, and the note holds. On clarinet, sax and trumpet each key also has your own name for the note in red, and the fingering comes up. For F on a B♭ clarinet, you finger G.
- **In tune:** the recordings were measured and set to A = 440. The violin's vibrato is taken out, so the note stays still.
- You tune by ear. It doesn't listen to you.

![Tune up, on Home](screenshots/v69-home.png)
![F, and what a clarinet fingers](screenshots/v69-any-note.png)
![Violin strings](screenshots/v69-violin.png)
![Guitar, on a phone](screenshots/v69-guitar-phone.png)
![Any note on alto sax, on a phone](screenshots/v69-alto-phone.png)
![Bass, at night](screenshots/v69-bass-night.png)

## v0.68 — A password, a fiddle audit, and swing (25 Dec 2026)

Jack: "I just want my friends to test it. Let's audit the fiddle part. And maybe we should make this password protected."

- **A password on the web address.** Friends type it once on each device. Until then nothing of the app is sent, only a plain page with the name. To change it: `python3 scripts/new_password.py`, then push.
- **Tell Jack.** A button at the foot of every page opens an email with the version, instrument and device filled in. It shows once `VITE_FEEDBACK_EMAIL` is set in the Vercel project.
- **Fiddle audit, five fixes:** fingers on the outside strings are no longer cut off; the finger panel in Jam shows your first notes during the count-in (it was blank then, on every wind instrument too); *With friends* opens with your own instrument; the first scale is D, on two open strings; and sharps are named as sharps (F♯ in a D chord, not G♭), also in *Rich chords*.
- **Recordings in Safari.** In a private window the song was worked out and then lost. Now it opens, and is kept when the browser allows it.
- **Swing.** Fast swing used to be counted in half, between the beats. It now listens for a walking bass and the swung skip. On eight made-up swing tunes kept back for the test, right beats went from 2 of 8 to 7 of 8, and right chord roots from 80% to 88%.
- Home opens at the top after you pick an instrument, and *N.C.* can be read.

![Your fiddle's first notes, ready in the count-in](screenshots/v68-jam.png)
![With friends opens with your instrument](screenshots/v68-friends.png)
![The first scale on fiddle](screenshots/v68-scale.png)
![Tell Jack](screenshots/v68-tell.png)
![The password page](screenshots/v68-password-phone.png)

## v0.67 — Chords from your recordings, a fiddle, and an easier melody (24 Dec 2026)

Jack: "Let's try chords from our own recordings. You could also give it a web address. I also am curious about adding in a fiddle feature." And then: "We should categorize the songs on whether they have the official melody, and their difficulty. And maybe a way to dynamically make the melody easier."

- **Chords from your own recordings.** Home → Recordings → *Choose a recording*. Woodshed finds the beats, bars, chords and key on the device; nothing is uploaded. The chords go by as colored blocks. *Play it with the band* turns them into a song you can play in any key at any tempo.
- **When the count is off**, *Menu → Count* moves the one, switches between three and four, and doubles or halves the beat.
- **How good is it?** On seven recordings I made with known chords, five came out 99 to 100% right on the root. A swing tune with walking bass was 77%, and a very fast one 70%, counted in half. Less certain chords are dotted.
- **Fiddle.** Its own player, a real fiddle sound, finger positions on the four strings, a ten-day course, and 13 fiddle tunes from *Boil Them Cabbage Down* to *Devil's Dream*.
- **Songs by melody and difficulty.** Two rows of buttons in the song list: *Melody* or *Chords only*, and *Easy*, *Medium*, *Hard*. Every song shows its dots.
- **The melody dial.** *As written*, *Easier* (one note to a beat) or *Simplest*, on the song's page and under *Help* while reading. It changes while the band plays, and each song remembers its own setting.
- **A web address:** https://woodshed-jam.vercel.app. Anyone with the link can use it; search engines are asked to leave it out for now. Each device keeps its own progress.

![Chords found in a recording](screenshots/v67-chords.png)
![Choosing a recording](screenshots/v67-recordings.png)
![Putting the count right, on a phone](screenshots/v67-count-phone.png)
![The fiddle player](screenshots/v67-fiddle-home.png)
![Songs by melody and difficulty](screenshots/v67-songs.png)
![The melody dial on a song](screenshots/v67-song.png)
![Soldier's Joy as written](screenshots/v67-read-written.png)
![Soldier's Joy, easier](screenshots/v67-read-easier.png)

## v0.66 — Two full legs, and fewer notes with friends (24 Dec 2026)

Jack: "The clarinet player, one of his legs isn't quite full. I wonder if we can just make him look full, kind of, and normal."

- **The clarinet player has two full legs.** In the photo the chair's shadow covered a third of one. It now matches the other, on Home, the welcome card and everywhere else he appears.
- **With friends:** each horn's 3rd, 5th and 7th show once, in one octave, instead of twice.

![Two full legs](screenshots/v66-home.png)
![With friends: three notes, once each](screenshots/v66-friends.png)

## v0.65 — Whole players, a calmer reading screen, and Rich chords (24 Dec 2026)

Jack: "It kind of bothers me that clarinet guy has part of his body cut off." And: keep going on everything else.

- **The clarinet player is whole.** In the photo his hip is behind a fur-covered chair, and the cut-out had sliced through it. His jacket and trousers are now filled in from the cloth on his other side. The flute player had the same trouble (a cello) and the same fix. On Home every player now stands on the bottom of the card, hat to knees.
- **Reading, full screen:** the bar is down to *Moving*, *Page* and *Melody*. Names, colors, plain, fingerings, the line, notes that light up and size are under *Help*.
- **Rich chords:** every chord in the song is across the top. Tap one, or a shape, and it plays. Its notes are named underneath, and each one can be tapped too.
- **Night:** the Home card is a deeper color, so the words stand out.
- **Easier to read and tap:** labels that were 8 to 10 px are 11 or more, *Next* is no longer faint, and the phone's Jam buttons are bigger.
- **Save a backup** now gives you a real file inside Claude.
- Also: the clarinet has its own icon in With friends (it was a sax), and spelling is American throughout.

![The whole clarinet player](screenshots/v65-home.png)
![Help on the reading screen](screenshots/v65-reading-help.png)
![Rich chords](screenshots/v65-rich-chords.png)
![Rich chords on guitar](screenshots/v65-rich-chords-guitar.png)
![Home by night](screenshots/v65-home-night.png)
![With friends on a phone](screenshots/v65-friends-phone.png)

## v0.64 — Torn Sheet, and everything from the preview (24 Dec 2026)

Jack picked Torn Sheet as the app's look, so the preview has moved into the main app. The look switcher and the Concert Bill look are gone (Concert Bill is kept on the `looks-preview` branch). Songs, stars, streaks and progress carry over.

- **The look:** torn paper, old sheet music and the players cut out in halftone, on every screen. Paper by day, *Night* with one tap. Days played are ink stamps on a library slip.
- Also fixed on the way: the reading screen could freeze if it was ever drawn with no height.
- Fixed in the move: at night the player's photo turned into a negative; the *C* button was cut off on the Tenor sax welcome card.

![Home](screenshots/v64-home.png)
![Home by night](screenshots/v64-home-night.png)
![On a phone](screenshots/v64-home-phone.png)

### Round two: Jack's live walk-through (23 Dec 2026)

Everything below came from Jack tapping through the preview on a call.

- **Reading:** *Moving* or a still *Page*; switches for the line, for notes that light up, for names, and for the melody (with its volume). Take hold of the music and drag it, even while it plays.
- **Drills:** pictures with filters; 15 patterns (3rds up, turned round and woven, 4ths, 6ths, 7th chords, half-step approaches, enclosures) over 29 scales and arpeggios. A big Play on the drill, *Next drill*, and playlists: five ready-made, or your own.
- **Drums by genre:** 42 grooves in 14 genres (`src/audio/grooves.ts`, written like drum charts). Tempo is in the Band menu too, and a slider runs from Computer to Human.
- **Paper by default, Night on every screen.** Each play screen says where you are. Menu is top right, Exit top left.
- **With friends** opens with two players. Horns see the 3rd, 5th and 7th; guitar sees chord shapes; the rest is under *More to show*. A minus removes a player.
- **Songs:** a picture guide to bringing in iReal Pro songs, the key named as it arrives, bigger numerals, and *your part* right under *Read it*.
- **Recordings** says plainly that playing along with YouTube is in the works.
- Gone: the welcome guide. Fixed: Stop could land on the wrong bar; the torn edge covered buttons.

- **Audit, same evening:** every screen checked at four sizes, paper and night. Fixed: on an upright iPad *Night* covered *Jam*, the reading tools took three rows and *Next drill* covered the tempo; on a phone held sideways *Menu* dropped to a second row.

![Reading on an upright iPad](screenshots/look2-ipad-upright.png)
![A drill playlist](screenshots/look2-playlist.png)
![Picking a scale](screenshots/look2-drills-menu.png)
![Drums by genre](screenshots/look2-genres.png)
![With friends, on paper](screenshots/look2-friends.png)
![The still page](screenshots/look2-page.png)
![Echo by night](screenshots/look2-echo-night.png)
![Recordings: in the works](screenshots/look2-recordings.png)

### Round three: four things from the audit (23 Dec 2026)

- **41 more songs with the tune written out** (`src/data/moreTunes.ts`), all first published before 1929: *When the Saints*, *Danny Boy*, *Greensleeves*, *Take Me Out to the Ball Game*. Christmas tunes have their own shelf.
- **A plan that lasts about ten minutes.** Course days have five steps: warm up, learn, the same thing on your own (tune off), a tune, a jam. The everyday plan has four, with a different known tune each day. *Next step* moves on early.
- **A calmer jam for horns:** 3rd, 5th and 7th in one octave. *Everywhere* in the Menu shows them all over the instrument again.
- **A gentler start:** at levels 1 and 2 songs start at 70 to 80% speed, with a *Full speed* button. *Easy key* moves a song to one sharp or flat at most for your instrument, and back.
- Fixed: an empty bubble in the corner of the Jam screen; the sight-reading buttons in the Jam strip were stretched.

![The ten-minute plan](screenshots/look3-plan.png)
![A step of the plan](screenshots/look3-plan-step.png)
![A calmer jam, with Easy key and Full speed](screenshots/look3-calm-jam.png)
![More songs with the tune](screenshots/look3-songs.png)

## v0.63 — Players on old sheet music (23 Dec 2026)

Jack picked from four backgrounds: "I think over the sheet music I like most just because it's the most distinct."

- **Every card is now torn over a page of old sheet music,** with one color of paper for each instrument.
- **The notes are real:** a Minuet in G from 1725, engraved for this. The paper is aged a little, so the players' white edges stand out.

![Players on torn paper over sheet music](screenshots/v63-cards.png)

## v0.62 — Torn paper behind the players (23 Dec 2026)

Jack liked the torn paper but not the background: "you have a solid circle and then this like fade around it ... it kind of blends in a way that doesn't feel good to the eye."

- **The circles and the dotted fades are gone.** Behind each player there are now two sheets of torn colored paper. The dots are only on the player, so the edges are clean.
- **Calmer colors,** and the dotted photo behind the title is gone too.

![Two torn sheets behind each player](screenshots/v62-cards.png)

## v0.61 — Real players on the cards (23 Dec 2026)

Jack: "can we make these cards better? ... key art in the background that's duotone and maybe has some halftone on it ... bring in some real images, people playing, collages, kind of like we've been doing with the Walker cutouts ... people from history."

- **Every instrument has a real player.** A Welsh bandsman from about 1875, a Michigan flutist from 1911, a trumpeter in a top hat, a U.S. Army sax player from 1942, a Swedish constable with his guitar, and more.
- **Printed like the Walker pieces:** cut-paper edges, two inks, halftone dots and a big sun, each on its own color of paper. The name sits on a torn strip.
- **A dance band behind the title,** in amber dots.
- **Bigger cards, fewer words.** Four across on an iPad, two across on a phone. *Read B♭* and *Read C* are still on the horns.
- Who everyone is, and where the photos came from: `docs/PHOTOS.md`.

![What are you playing today?](screenshots/v61-cards.png)
![On a phone](screenshots/v61-cards-phone.png)

## v0.60 — Every instrument gets its own notes (23 Dec 2026)

Jack asked for a test of every instrument at every level, then: "let's fix those things first ... if you find more things that need to be fixed, let's fix them, or add them to the fix list".

- **No more notes your instrument hasn't got.** Joy to the World and five other songs used to go below a bass's lowest string. Every song now fits every instrument, in every key.
- **Beginners start on the right notes.** Sax, flute and guitar begin with B, A, G. Clarinet, trumpet and keys begin with C, D, E. Bass begins on low G. The warm-up is in the same place as the tune.
- **Each instrument has its own five levels** of new pieces, in easy keys to start with. Nothing jumps more than an octave.
- **Clarinet exercises are only for clarinets.** The other horns get the rest, worded for them.
- **The big chord name matches the music** on sax, trumpet and clarinet.
- **"How well do you play?"** One question at the start, three pictures: I'm new to it, Getting there, I play well. It's remembered for each instrument, and you can change it under *Change the plan*.
- **Also fixed:** two-octave scales on sax and flute were cut to one. On a phone, the small guitar neck hid the first frets. In Jam, a tune now sits under your hand on the neck. Changing instrument brings the lesson along in the new instrument's notes.

![How well do you play?](screenshots/v60-how-well.png)
![Alto sax, day 1: B, A, G, and the chord at the top matches](screenshots/v60-alto-first-notes.png)
![Joy to the World on bass, all of it on the neck](screenshots/v60-bass-joy.png)
![Guitar on a phone, with the first frets showing](screenshots/v60-guitar-phone.png)

## v0.59 — The guitar plays the chords, and root, 3rd, 7th in colour (23 Dec 2026)

Jack: "on the guitar, you can't really hear it ... piano plays, so we should play the guitar sound when it's ... guitar", and earlier, about the neck: "we just need to do like roots, thirds, and sevenths ... and they should be color coded".

- **Pick guitar and a guitar plays the chords**, not a piano. In Jam it strums the shape that is lit. Swing gets four short strums to the bar; ballads ring, with an answer in between; the other feels keep their own rhythm.
- **Band menu:** the third player says Guitar when you're a guitarist, and turns off the same way the piano does.
- **A new choice under Which notes: Root, 3rd, 7th.** Root red, 3rd gold, 7th violet, always. Only the next chord's roots show ahead of a change.
- **3rds and 7ths no longer share a colour** when colouring by job. The 13th moved to blue.

![Root, 3rd and 7th on the neck, with the shape the guitar is strumming lit](screenshots/v59-roots-3rds-7ths.png)
![Who plays: drums, bass, guitar](screenshots/v59-guitar-band.png)

## v0.58 — Sax, trumpet and flute, and every horn in C (23 Dec 2026)

Jack: "tenor sax, alto sax ... trumpet should be on there. Flute ... those should be in the app as well. And all of those B flat and E flat instruments should be able to be played, transcribed in C."

- **Four new instruments:** flute, alto sax, tenor sax and trumpet. Each has its own recorded sound, its own fingerings under every note, and the same songs, scales, sight-reading, ten-day course, Echo and Jam as the clarinet.
- **Read your horn in C.** Clarinet, trumpet and tenor can read B♭ parts or C. Alto can read E♭ parts or C. In C, the page says what the piano and guitar say, and the fingering under each note does the transposing. It sounds the same either way.
- **The welcome screen** has one card for each instrument, with both ways of reading on it. The separate "read in C" clarinet card is gone.
- **Not yet:** trombone (it needs bass clef and slide positions), and the clarinet's guided session.

![Pick an instrument, and how you read it](screenshots/v58-pick.png)
![Alto sax, read in C](screenshots/v58-alto-c.png)
![Trumpet, reading its own part](screenshots/v58-trumpet.png)
![Jamming on alto, read in C](screenshots/v58-jam.png)

## v0.57 — Home, Jam, and tunes everyone knows (23 Dec 2026)

Jack: "I look at this and I'm kind of like, dang, what do I even do?" and "we need a new name for night clarinet".

- **Home.** Every visit starts here: today's plan, then eight pictures of what you can do. Jam, Sight-read, Echo and Chord swaps start playing in one tap. Those used to be behind "Night clarinet", then behind Menu.
- **Night is now Jam.** The button at the top is gone. Every song has two buttons: **Read it** and **Jam on it**.
- **Four tabs, not five:** Home, Songs, Practice, Jam. Recordings and Rich chords open from Home.
- **Eight tunes with the melody written out:** Happy Birthday, Amazing Grace, Auld Lang Syne, Silent Night, We Wish You a Merry Christmas, Joy to the World, Deck the Halls, and O Come, All Ye Faithful. Before this, only 2 of the 17 songs had a tune.
- **The song list** now separates songs with the tune from chords to jam on.
- **The Jam tab's first steps now play** when you tap them. On keys they are three notes, one hand, two hands.
- **Keys:** a song with no written tune no longer has a plain line playing over the chords.
- **Fixed:** chord swaps gives your song back when you leave. Numbers on the guitar neck are white on blue, so you can read them. A chord name no longer loses its first letters when there's a stave.

How it was tested: every button in the app was pressed, on all four instruments, with no errors.

![Home](screenshots/v57-home.png)
![Home on a phone](screenshots/v57-home-phone.png)
![Read it, or jam on it](screenshots/v57-song.png)
![The Jam tab](screenshots/v57-jam-tab.png)
![Songs with the tune](screenshots/v57-songs.png)
![Silent Night on keys](screenshots/v57-silent-night.png)
![Deck the Halls on clarinet](screenshots/v57-deck-the-halls.png)
![Jam on guitar](screenshots/v57-guitar-jam.png)

## v0.56 — Practice that shows you improving (23 Dec 2026)

Jack: keep auditing, and make it "habit-forming by musicians, for musicians, improvement-oriented".

The audit found three gaps: the app counted minutes but never showed you getting better, only the clarinet had a guided practice, and on day two nothing told you what to play.

- **Today's plan, on every instrument.** Three pictures on the Practice tab: warm up, something to learn or come back to, something to enjoy. One button starts it, full screen, and each step leads to the next.
- **A ten-day course** for people starting out. Day 1 is three notes and Hot Cross Buns. The names come off on day 4 and the colours on day 8. On day 10 you read something nobody has shown you.
- **How did that go?** Rough, nearly, or got it: one tap after you play. Rough slows it down and brings it back tomorrow. Got it speeds it up and leaves it longer.
- **Getting better.** Every piece and scale you've played more than once, with its tempo climbing. Tap one to play it at your next speed.
- **It asks after ordinary playing too**, in a small bar that goes away by itself.
- **First visit:** "I'm new: start day 1", "I play already", or just start the band.
- **Keys fingering fixed.** Simple tunes now keep the hand still (C D E is 1 2 3; it used to say 1 2 5).
- **Tunes sit where your instrument plays.** Bye Bye Blackbird on bass used to be written two octaves too high.
- **On the course, the neck and keyboard show only the notes in the piece.**
- **Phones show more music coming** in full screen.

The clarinet's Quick warm-up and Today's session cards gave way to the plan. Both are still in the night view's menu.

![Today's plan, and what's getting better](screenshots/v56-plan.png)
![One tap after you play](screenshots/v56-ask.png)
![A new best, and the next speed](screenshots/v56-climb.png)
![Day 3 on bass: only the notes in the tune](screenshots/v56-lesson-bass.png)
![Day 3 on keys: one finger per note](screenshots/v56-lesson-keys.png)
![Course or everyday plan, and how hard](screenshots/v56-change.png)
![The first visit](screenshots/v56-start.png)
![After ordinary playing](screenshots/v56-bar.png)

## v0.55 — Pictures for the last wordy screens (22 Dec 2026)

Jack: "We need icons. We need it to be like more image driven."

- **Jam Room, Players.** The band is a row of instruments. Tap one to set it up, tap **+** to add a player. What each player sees is a picture: roots, root + 5th, chord tones, scale, or the tune.
- **Practice drills.** The pattern, note length, range, keys and rests are drawings instead of five drop-downs. The pattern drawings show the shape your line will take.
- **Songs, under More.** Each time round: the same, faster, or a new key. Richer chords is five pictures, with more of the row changing colour as it gets wilder.
- **Recordings.** Two long paragraphs became three pictures. A recording's menu is pictures too, with one tab fewer.
- **Fixed: removing a recording.** The button did nothing inside the Claude link, and the copy with recordings built in would have put them straight back. It now asks in the menu, and removed stays removed.
- **Fixed:** the bar being played no longer slides over the play bar when you scroll the loop chart.

![Jam Room: the band as pictures](screenshots/v55-players.png)
![Drills, on a phone](screenshots/v55-drill.png)
![Drills, on a wide screen](screenshots/v55-drill-wide.png)
![Each time round, and richer chords](screenshots/v55-song.png)
![Recordings, before you add any](screenshots/v55-recordings.png)
![A recording's menu](screenshots/v55-listen-menu.png)

## v0.54 — Full screen for reading music (22 Dec 2026)

Jack: full screen for a sideways iPad, more of the music coming at the line, fingerings only under the notes, and "we ultimately want to get people looking into reading music".

- **One wide line of printed music.** Full screen now uses the whole width: about four bars are coming at the play line on an iPad on its side. The *Play now* / *Next* panel is gone, because the fingering under each note already says it.
- **Real notation, not bars.** Noteheads, stems, beams, rests, ties, sharps and flats, with the clef, key and time at the left. It is the same music the sheet view prints.
- **Three steps towards reading**, as pictures along the top: *names and colours*, *colours only*, *just notes*. Start with help and take it away.
- **Fingerings on or off**, one tap. Turn them off to test yourself.
- **Small note / big note**: show more music, or bigger notes. It remembers.
- **Tap the music to play or pause; drag it while paused to look ahead.**
- The note you're on is lit, with its name and fingering.
- **Upright**, the page of sheet music sits underneath. Guitar and bass keep the neck below the music, and keys keep the keyboard, with finger numbers under each note.

![iPad on its side: names, colours and fingerings](screenshots/v54-ipad-names.png)
![Just notes, with fingerings](screenshots/v54-ipad-plain.png)
![Rests, beams and ties](screenshots/v54-ipad-blues.png)
![Keys, with finger numbers](screenshots/v54-ipad-keys.png)
![Upright iPad](screenshots/v54-ipad-upright.png)
![A phone on its side](screenshots/v54-phone-sideways.png)

## v0.53 — Real instruments from the first note (22 Dec 2026)

Jack: "The default sound should be like real band instruments", not a wave sound.

- **The band no longer starts on a synth.** The recordings begin loading when the app opens instead of after your first tap, and Play waits the moment they need. Before, pressing play early gave you plain synth waves until everything had loaded.
- **Your own part sounds like your instrument.** On clarinet it's a recorded clarinet, on guitar a jazz guitar, on bass an upright bass, on keys the grand piano. It used to be piano for everyone. Notes you tap use the same sound; chords play on piano or guitar.
- **The one-file copy (with your recordings) plays real instruments too.** It could never load them before, so it was always the synth. They are now inside the file.
- **One missing sound no longer turns the whole band into a synth.** Each instrument stands on its own.
- **The metronome click is a drumstick** instead of a beep.
- Your part was set to sit level with the band. Held clarinet notes last 8 seconds, for long tones.

Clarinet and guitar are from the open-licensed Musyng Kite set, like the bass and drums (credits in the README).

## v0.52 — Full screen works again (22 Dec 2026)

Jack: play with the band, choose Arpeggios, and full screen doesn't work.

- **Full screen on *Play your part* is fixed.** The v0.51 menu rework broke it: the song and chart panels stayed on screen, squeezed your part into a sliver and covered the Exit button. Checked with Arpeggios on clarinet, guitar and keys, at phone, iPad and computer sizes: opens, plays, exits.
- **Sheet music is readable again on the main screen.** Since v0.49 it was dark on dark, because the practice panel shared its style name.
- **On a phone, full screen fits.** It shows the moving staff or the sheet music, whichever you chose under *Show*, instead of both running off the bottom. Bigger screens still show both.

![Full screen with arpeggios: clarinet on an iPad](screenshots/v52-fullscreen-ipad.png)
![Full screen on a phone: clarinet, guitar, keys](screenshots/v52-fullscreen-phone.png)

## v0.51 — Menus in pictures (22 Dec 2026)

Jack: hone the simplicity and ease of navigation; "it's just a lot of settings and text. We need icons. We need it to be more image driven."

**The night menu**
- **Four tabs with icons: Play, Song, Band, Look.** It was up to five, named in words. *Pieces* and *Changes* are now pictures on Play that open their own page, with a way back.
- **Every main choice is a small drawing of what it does**: a practice pattern is its contour, a chord shape is its chord box, a piano voicing is a keyboard with the keys lit, a band feel is its rhythm, a colour choice is its colours.
- **The rare options are behind one *More*** (register, camera, chord names, MIDI, repeats, reharmonise, share).
- **Clarinet went from 134 controls to 65** across the menu's front pages. The sight-reading list was seven phone screens long; now you pick a level and see that level's pieces.
- *Free jam*, *Warm-up* and *Today's session* are on the first page.
- *Chord swaps* is the new name for the Changes lab in the menu. Its rotation controls show only when taking turns is on.

**The main screen**
- **On a phone the five tabs are an icon bar along the bottom**, and the top is one row.
- **Your notes come before the chart on a phone.** They used to be two screens below the play button.
- **Three pictures under the song, *Key + loop*, *Band* and *Chart***, replace the stacked rows. One opens at a time.
- The Chords tab shows each voicing of the chord playing now, drawn on a keyboard or a chord box.
- Practice, Jam, the instrument chooser and the first-visit guide are drawn too, with most of the text cut.

**Changed on purpose**
- On a phone, the loop chart that appears when you pause now starts folded to a *Loop some bars* button, because it covered the music. Open it once and it stays open.
- *Play this scale* closes the menu so you can see the notes.

![Before and after: Practice and Look](screenshots/v51-before-after.png)
![The menu on clarinet](screenshots/v51-menu-play-phone.png)
![Guitar: notes, shapes and hand positions](screenshots/v51-menu-guitar-phone.png)
![Keys: voicings as keyboards](screenshots/v51-menu-keys-phone.png)
![The band](screenshots/v51-menu-band-phone.png)
![How it looks](screenshots/v51-menu-look-phone.png)
![Sight-reading by level](screenshots/v51-sight-phone.png)
![Songs on a phone](screenshots/v51-songs-phone.png)
![Songs on a computer](screenshots/v51-songs.png)
![The menu on a computer](screenshots/v51-menu.png)
![Chords on a phone](screenshots/v51-chords-phone.png)
![Jam on a phone](screenshots/v51-jam-phone.png)
![Choosing an instrument](screenshots/v51-welcome-phone.png)

## v0.50 — Your own songs: iReal Pro charts, one song list, share and back up (22 Dec 2026)

Next four items from the [audit list](https://claude.ai/artifact/4YnFcHC31xduChsBQ22M8p): reading iReal Pro charts, a proper song list, a way to send a set-up to someone, and a backup.

**One song list, in place of the drop-down**
- **Tap the song's name to open the list.** It is the same list on the Songs tab and in the night views' menu.
- **Search** by any part of the title or the composer. Accents and capitals don't matter.
- **Stars.** Tap the star beside a song (or beside its name on the Songs tab) and it is kept under *Starred*.
- **Played lately** is at the top of the list, so yesterday's tune is one tap away.
- **My songs** holds everything you bring in. *Sight-reading* has its own filter.
- A big book stays quick: 1,500 songs were read in a quarter of a second, and the list draws the first 150 and asks you to type a few letters.

**Bring in iReal Pro charts**
- **+ Add songs**, then paste a link from iReal Pro (Share, then Copy Link) or open the file it saves. One song or a whole playlist.
- **Chords only, written out as they are played**: repeats, first and second endings, D.C. and D.S. are unfolded, because the band here plays a chart straight through and round again. Key, tempo, style, time signature and section letters come across.
- **Chord names are turned into this app's spelling.** A few rare alterations are written more simply, and the app says how many.
- Songs you bring in stay on your device. None are stored in the app or the project.
- Checked on 216 charts from an open-source reader's test set: every one came out as a chart this app reads without a warning, and nearly half have the 32 bars a standard should. They were not compared chord for chord with another reader, so a wrong chord in an unusual chart is possible.

**Share a set-up**
- **Share this set-up** (under *Key, loop, reharmonise*, and in the night menu's Song tab) makes a short code holding the chords, the key, the tempo and the loop. Nothing else is in it.
- Whoever gets it taps the song's name, *Add songs*, and pastes it. A teacher can send "this tune, in this key, these four bars, at 96".
- Once the app has an address of its own, the same thing works as a link that opens straight into the song.

**Back up and restore**
- In *Your practice* (tap the Today line): **Save a backup** writes one small file with your songs, stars, practice record and settings. **Open a backup** on another device, or after clearing the browser, puts them back.
- **In the Claude link the backup is text, not a file**, because that viewer doesn't let a page save files: *Copy a backup*, paste it into a note or an email to yourself, and *Paste a backup* to put it back.
- Recordings are not in the backup; they are far too big. They still move with the recordings pack.

**Also**
- A chart you type or bring in as MusicXML now goes into *My songs*, so it can be found again.
- *Edit the chords* sits beside *Share this set-up*.

**Not checked yet:** the copy buttons from inside the Claude link (if the viewer blocks the clipboard, the text is shown in a box to select and copy by hand), and a link copied from a real iPad running iReal Pro. If either misbehaves, tell me what you see.

![The song list: played lately, my songs, stars, search](screenshots/v50-song-list.png)
![The song list on a phone](screenshots/v50-song-list-phone.png)
![Searching](screenshots/v50-search-phone.png)
![Adding a playlist from iReal Pro](screenshots/v50-add-songs.png)
![Adding songs on a phone](screenshots/v50-add-songs-phone.png)
![An imported chart on the Songs tab, with its key centres](screenshots/v50-imported.png)
![The same list from the night view's menu](screenshots/v50-night-song-list.png)
![Share this set-up](screenshots/v50-share.png)
![Share on a phone](screenshots/v50-share-phone.png)
![Back up and restore, in Your practice](screenshots/v50-backup-phone.png)
![The backup as text, in the Claude link](screenshots/v50-backup-text-phone.png)

## v0.49 — A reason to come back, an icon, and a first look at marketing (22 Dec 2026)

Jack asked for an audit against the leading music apps and to start on making the app stickier, friendlier and ready to show. The audit is a Claude Doc: [Woodshed: audit and launch list](https://claude.ai/artifact/4YnFcHC31xduChsBQ22M8p). This update builds the first items on its list.

**Your practice, kept**
- **A Today line under the header.** It shows today's minutes against a goal, the last seven days as dots, your streak, and a *Carry on* button that starts the band on the tune you left on the stand (in the night view, if that's where you were).
- **The clock runs while the band or a recording plays.** Not during the count-in, and not while paused.
- **Tap the line for the record**: today, the streak, total time, a bar for each of the last seven days, your most-played tunes, and the daily goal (5, 10, 20 or 30 minutes).
- **A day counts when you reach the goal.** One day off a week doesn't break a streak; two in a row does.
- **A small cheer when you reach the goal**, over whatever view is open.
- Kept on this device only, like the rest of your settings.

**The first visit**
- **A short guide on the Songs tab**: press play, follow the coloured notes, go full screen. Two buttons start the band or open the night view. It goes away once you've played or closed it.

**Icon and logo**
- **A new mark: a shed with a note in the doorway**, in the header, the browser tab and the home-screen icon. Three directions were drawn; this one keeps the app's amber and reads at the smallest size. The other two are in `marketing/icon/` if you prefer one.

**Install and offline (ready for when the app has its own address)**
- The app now carries what a phone or iPad needs to add it to the home screen and open it full screen, and it keeps itself and the band's samples on the device so it works with no connection. Tested on a local copy with the network switched off.
- This does not work from the Claude link. It needs the app hosted at an address of its own, which is a decision for Jack (see the audit).

**Marketing, first pass**
- **Six store screenshots** (iPhone 6.7-inch size) made from the real app, each under a headline, and a **share card** for link previews. `python3 marketing/screens.py` remakes them all after any change to the app.

![The Today line: minutes, the week, the streak, Carry on](screenshots/v49-today.png)
![Your practice: today, streak, total, the week, most played](screenshots/v49-practice-panel.png)
![Reaching the goal on a phone](screenshots/v49-goal-phone.png)
![The first visit on a phone](screenshots/v49-first-visit-phone.png)
![The first visit on a computer](screenshots/v49-first-visit.png)
![Three icon directions; B is in the app](screenshots/v49-icon-directions.png)
![Six store screenshots](screenshots/v49-store-screenshots.png)
![The share card](screenshots/v49-social-card.png)
![Your practice on a phone](screenshots/v49-practice-panel-phone.png)

## v0.48 — Five standards, and key colours on the chart (20 Dec 2026)

Jack: "i want these tunes in the app for me to practice" (Autumn Leaves, All The Things You Are, Laura, Rhythm changes, "and MISTY"). "For these jazz tunes, it would be great to color code certain keys. There's a 2, 5, 1 … and then we have a modulation. It'd be great to have those be seen on the tune overview." He also asked for the melodies.

- **Five tunes in Songs**, chords only: Autumn Leaves (G minor), All The Things You Are (A♭), Laura (C), Misty (E♭) and Rhythm changes in B♭. These are common fake-book changes in the usual jam-session keys; another key is one tap away under *Key, loop, reharmonise*. Each tune's sections (A, A2, B…) are loop buttons there.
- **Key colours on the chart.** A new line above the chart, *Keys in this tune*, lists the keys the tune goes through, one colour each. Every chord carries its key's colour, and under it its number in that key (ii, V, I), with the key's name where the tune moves into it. It works on every song, including ones you type in or import.
- **How a tune is read.** A ii–V–I takes the key it lands in. A ii–V that doesn't land still points at its key. "V/ii" is the V of the ii chord (bar 1 of rhythm changes). The rhythm bridge is III7–VI7–II7–V. A blues stays in its home key (I7, IV7). A chord with no colour fits no key here (the E part of Fazon).
- **On the loop chart too**: the chords are underlined in the same colours in the song menu and over a paused night view.
- **To turn it off**: open *Keys in this tune* and switch off the colours, or only the numbers.
- **Melodies are not in this update.** These five tunes are still in copyright, so the app carries their chords only. Your own lead sheet can go in on your device: *Key, loop, reharmonise* → *Edit the chords, or import a song or lead sheet* takes a MusicXML file (Songscription and MuseScore export one).
- **To know**: Laura and Misty go round in several versions, so a bar here may differ from your book.

![All The Things You Are: five keys, each with its ii–V–I](screenshots/v48-all-the-things.png)
![Autumn Leaves: B♭ major and G minor taking turns](screenshots/v48-autumn-leaves.png)
![Laura: G, F, E♭, and home to C at the end](screenshots/v48-laura.png)
![Misty](screenshots/v48-misty.png)
![Rhythm changes: the bridge as III7–VI7–II7–V](screenshots/v48-rhythm-changes.png)
![The Keys in this tune line, opened](screenshots/v48-keys-fold-open.png)
![The loop chart with the keys underlined](screenshots/v48-loop-chart.png)
![On a phone: All The Things You Are](screenshots/v48-all-the-things-phone.png)
![On a phone: Autumn Leaves](screenshots/v48-autumn-leaves-phone.png)

## v0.47 — Fazon is in Songs (17 Dec 2026)

Jack: "Put this in woodshed for me I wanna practice playing scales c clarinet" (with the Chordify chord sheet for Sopwith Camel's Fazon).

- **Fazon (Sopwith Camel)** is in the Songs list: all 112 bars from the Chordify sheet, at 86 bpm. Chords only, no melody (it isn't a pre-1929 tune, so the changes are all the app carries).
- **Written in G, on purpose.** The Am7–D groove is A Dorian, which is the notes of G major starting from A. Written that way, the app gives one set of notes for the whole groove: A B C D E F♯ G (A Dorian over Am7, D Mixolydian over D). Over the E part it gives E Mixolydian: E F♯ G♯ A B C♯ D.
- **Parts you can loop**: Intro, Groove, E part, Ending. The names are ours, not Chordify's. Drag across the Groove bars in the chart to go round just those.
- **For scales on clarinet in C**: ☾ Night clarinet, set the *Reads* pill to C, then Menu → Practice → *Run the scales up and down* with Notes on *Scales*.
- **To know**: Chordify works chords out by machine, so the odd one-bar chord (the B and B7, the C7, the Emaj7) may be its guess, not what the band plays. The one-beat pickup before bar 1 is left off.

![Fazon in the Songs tab: 112 bars, with the Groove and E part named](screenshots/v47-fazon-songs.png)
![Clarinet read in C, running the scales over the Am7–D groove](screenshots/v47-fazon-scales.png)
![The E part: E Mixolydian, then A Mixolydian](screenshots/v47-fazon-e-part.png)
![On a phone: the chart](screenshots/v47-fazon-songs-phone.png)
![On a phone: the scales](screenshots/v47-fazon-scales-phone.png)

## v0.46 — Fewer colours when you want them, and a rotation of substitutions (17 Dec 2026)

**Colour focus** (all night views: Night Keys, guitar, bass, clarinet)
- Menu → Look → **In colour**: *Everything*, *Root + 3rd*, *Root, 3rd, 5th*, *Guide tones* (3rd and 7th), *Chord tones*, or *Colours only* (9, 11, 13). Everything else goes a quiet grey: still on the neck or keys, still labelled, just not shouting.
- **Or pick one by one**: the colour key along the top bar is now a row of switches. Tap *5th* to grey it out, tap again to bring it back. The 3rd and 7th have their own switches now (they share gold).
- **9 · 11 · 13 or 2 · 4 · 6**: name the tensions as extensions or as plain scale steps (♭9 becomes ♭2, ♯11 becomes ♯4).

**The changes lab: a rotation**
- **The rotation**: tap the versions you want to work on (the first tap starts a fresh pick; *All* puts everything back).
- **Order**: *In turn* or *Shuffle* (never the same one twice running).
- **Plain in between**: hear the original between each substitution (as written → tritone sub → as written → passing °7 …).
- Turn on *Rotate versions* and it changes each time round, without stopping the band; it works alongside moving the key (up ½ step, a whole step, or round the 4ths).

![Guitar: only root, 3rd and 5th in colour, tensions named 2, 4, 6](screenshots/v46-guitar-triad-focus.png)
![The colour key as switches: 7th, 2, 4 and 6 greyed out](screenshots/v46-guitar-chips.png)
![Changes lab: tritone sub and passing °7 in turn, with the plain version between](screenshots/v46-rotation-menu.png)
![Menu → Look: the In colour presets and 9·11·13 / 2·4·6](screenshots/v46-look.png)
![Night Keys with Root + 3rd in focus, rotating](screenshots/v46-keys-focus.png)

## v0.45 — The changes lab, colour by job, extended chords (17 Dec 2026)

From the call about yesterday's piano session.

**The changes lab** (Menu → *Changes*, in Night Keys and on guitar and bass)
- **A short progression that goes round and round**: I–vi–ii–V, ii–V–I, or iii–vi–ii–V–I.
- **Its classic substitutions, one tap apart.** I–vi–ii–V has: as written, VI7, tritone sub, passing °7, iii for I, all dominants, tritone both, backdoor. ii–V–I adds ♭9 on the V, minor ii–V, and the tritone ii–V. Each version says in one sentence what changed, with the chord names for the key you're in ("G7 becomes D♭7: same 3rd and 7th, swapped round…").
- **Move the key**: ↓1, ↓½, ↑½, ↑1 at any time.
- **Each time round**: stay, up ½ step, up a whole step, or round the 4ths, plus **Next version**, which steps to the next substitution. The band plays straight on into the new key or chords without stopping.
- Written out for every key with the right spelling (D♭7, not C♯7) and tested in all twelve.

**Colour by note job** (Menu → Look → *By note job*): root red, 3rd and 7th gold (the guide tones that define the chord), 5th green, 9 blue, 11 pink, 13 purple, the same on the chord diagrams, the neck, Night Keys and the clarinet road. There's no international standard for these colours: teaching systems and patents each use their own, so the app keeps one scheme everywhere and puts a small key in the top bar.

**Guitar and bass**
- **Extended (9, 11, 13)**, a new choice under *Notes*: the chord tones plus the colours that suit each chord. The natural 11 is left out where it would rub against a major 3rd. The other choices are now named *Triads*, *7th chords*, *Scales*, *Roots and 5ths*.
- **The long neck starts two hand positions wide** (frets 5–13), with one, two or three still in Menu → Practice → *Where on the neck*.
- The shapes shown on top follow Menu → *Chord shapes*: shells, 9ths and 13ths, drop 3, drop 2 in four inversions, drop 2 with the 9th.

![The changes lab menu: progression, version, key, each time round](screenshots/v45-changes-menu.png)
![One time round later: the next version, a half step up, still playing](screenshots/v45-changes-playing.png)
![Guitar, colour by note job: 9th and 13th shapes over extended notes on a ii–V–I](screenshots/v45-guitar-colours.png)
![Guitar menu: Extended (9, 11, 13) and the chord-shape kinds](screenshots/v45-guitar-menu.png)
![On an iPad](screenshots/v45-guitar-ipad.png)
![On a phone](screenshots/v45-guitar-phone.png)

## v0.44 — Guitar: shapes on top, the whole neck below (17 Dec 2026)

You said the neck at the bottom made more sense than the road above it, so there's now a view without the road.

- **Shapes + neck** (guitar; now the starting layout, and in Menu → Practice → Layout next to Tab and Highway):
  - **On top: the chord's shapes, drawn as chord diagrams.** Every dot says its job: R, 3, 5, 7, 9, 13. Choose the kind in Menu → *Chord shapes*: shells, 9ths and 13ths, drop 3, drop 2 in all four inversions, or drop 2 with the 9th. The shape nearest your hand is lit; in the last beat of a chord the next chord's shapes take over ("Get ready: Gm7").
  - **Below: the neck from the nut to the 15th fret**, with the scale or arpeggio for the chord. Each dot carries its job inside and its note name beside it. The position box still shows where your hand is; the next chord's notes wait as dashed rings.
  - **Timing lives on the neck now:** a ring closes in on whatever comes next and touches it on the beat. In lines of single notes, a dotted path with 1, 2, 3 shows where your hand goes next.
  - **A lane of chords along the top** fills up as each chord's beats go by, with the next ones queued after it.
  - On an iPad or phone held upright, the shapes take the spare height as a grid (all four drop 2 inversions fit on a phone).
- **Bass gets the same long neck** (no shapes; a taller neck, since four strings have room to breathe).
- **The Jam Room's guitar and bass panels use it too**, nut to 12th fret, fitting their short panels. Bass there now starts on **Roots and 5ths** (a new help level next to Roots, Chord tones and Scale).
- Fixed: *Roots and 5ths* and the 2–3 hand positions weren't kept after the app reloaded.

![Guitar: shells on top, the neck below](screenshots/v44-guitar.png)
![Drop 2 in four inversions, nearest the hand lit](screenshots/v44-guitar-drop2.png)
![On an iPad, upright](screenshots/v44-guitar-ipad.png)
![On a phone](screenshots/v44-guitar-phone.png)
![Bass: the long neck](screenshots/v44-bass.png)
![Jam Room: guitar and bass on the long neck](screenshots/v44-jam-room.png)

## v0.43 — Loop by dragging, drag the music, wider necks, more to read (17 Dec 2026)

From playing clarinet and piano last night.

**Looping, the easy way**
- **The whole chart, to drag across.** Under Songs → Key, loop, reharmonise, the bar-number boxes are gone: the song is laid out as bars with their chords. Press on a bar and drag across others to loop them; tap one bar to loop just that bar; *Whole tune* lets go. The bar playing now is outlined.
- **In the night views (clarinet, guitar, bass, Night Keys): pause and the chart appears** over the top of the road, to drag across the same way. Chords are shown the way you read them (B♭ clarinet sees G where the piano sees F). × folds it down to a small *Loop some bars* button, and it remembers.

**Pause, then drag the music**
- Paused, **drag the road** (mouse, pen or finger) to slide the music back and forth. The fingerings, note names and chord names follow whatever is under the play line, so you can look up any note in the tune. Let go and play carries on from there.
- **Tap the road** to pause or play.

**Guitar and bass: more of the neck**
- Menu → Practice → *Where on the neck* now has **One hand position / 2 positions / 3 positions**. Three positions from the 3rd fret covers frets 3–15. If the span would run off the neck it starts lower.
- **Roots and 5ths**, a new choice under *Notes*: each chord's root and its 5th above and below. The bass player's home base; works for anyone.

**Sight-reading: more at every level**
- **New pieces**, made fresh from each level's notes: eight bars, a plain progression, moving mostly by step, ending on the home note. Levels 4 and 5 put the second line over the break. Tested on 600 of them for range and shape.
- **Next and Back stay in your level.** Next goes through the level's pieces, then on into new ones (the button says *New ▸*). The counter reads *Level 2 · 4 of 9* or *Level 2 · new*.
- **Swipe up on the music for the next piece, down to go back.**
- Menu → Pieces has a **✦ A new piece** button at the end of every level.

**Learn it in pieces**
- **🧩 In pieces** (next to Read it / Riff on it) cuts the tune into pieces, A, B, C, D (two bars each in an eight-bar piece, four in a 16-bar tune), then strings them together: A+B, C+D, the whole tune, then **Riff on it** over the same band.
- Tap a step and it loops. Mark it **✓ Learned** or **★ Comfortable** (comfortable moves on to the next step). Your marks are kept for each piece on this device.
- A new piece on the stand while learning starts at its first piece.

![Songs: drag across the bars to loop them](screenshots/v43-songs-loop.png)
![Night clarinet, paused: the chart to loop, read in B♭](screenshots/v43-night-loop.png)
![Night Keys, paused: bars 9–12 looped](screenshots/v43-keys-loop.png)
![Dragging the music while paused](screenshots/v43-drag.png)
![Guitar: three hand positions, frets 3–15](screenshots/v43-guitar-3pos.png)
![Bass: roots and 5ths over two positions](screenshots/v43-bass-roots-fifths.png)
![Learn it in pieces: Ode to Joy, A to D, then joined](screenshots/v43-learn.png)
![A new level 2 piece](screenshots/v43-new-piece.png)
![Menu → Pieces: a new piece at every level](screenshots/v43-pieces-menu.png)
![On a phone](screenshots/v43-learn-phone.png)
![Loop chart on a phone](screenshots/v43-songs-loop-phone.png)

## v0.42 — Simpler: five tabs, less to wade through (16 Dec 2026)

A clean-out to make the app easier to find your way around.

- **Five tabs, named for what you do there:** **Songs** (play a tune with the band) · **Practice** · **Jam** · **Recordings** · **Chords**. On a phone they sit in one row.
- **Practice opens with two one-tap starts** (clarinet): **Quick warm-up** (about three minutes) and **Today's session** (warm-up, scale, study, a tune to read, one to riff on). Below them, build your own drill as before.
- **Cut:**
  - **Following a YouTube video.** It needed you to type the song's chords in by hand; Recordings does this properly now.
  - **The Games tab** and its three harmony games (Reharm Rush, Name That Swap, Voicing Builder). The quick warm-up that lived there moved to Practice.
- **Chords** (was "Chords & harmony") keeps the piano and guitar voicings for the chord sounding now, and the richer-chords options for the whole song.
- If the app was last left on Games, it now opens on Practice.

![Five tabs: Songs](screenshots/v42-songs.png)
![Practice: quick warm-up and today's session up top](screenshots/v42-practice.png)
![Chords](screenshots/v42-chords.png)
![On a phone: all five tabs in one row](screenshots/v42-tabs-phone.png)
![Practice on a phone](screenshots/v42-practice-phone.png)

## v0.41 — Play along with a recording, on your instrument (16 Dec 2026)

The last step on the Listen path so far: play a part of the real recording on your own instrument.

- **Play along**, a third Listen view (the top-bar button steps Chords → Notes → Play along; also Menu → View). The part comes up on the **scrolling staff in the key your instrument reads**, moved by octaves into its range, with **fingerings** beside it (Now / Next), all following the recording's own clock and bars.
- **Menu → Play along:**
  - **Play on:** clarinet (B♭ or read in C), flute, violin, alto or tenor sax, trumpet, keys (right hand). It starts on your instrument.
  - **Play:** **the melody** (the voted line from the voice, or the lead instrument), **the bass line**, or **chord tones** (each chord's notes, to comp or practise arpeggios).
  - **Notes:** on a staff or as boxes.
- The transcribed line is put on the beat grid so it reads as notation: starts and ends snapped to sixteenths, one note at a time, and a gap shorter than half a beat (a singer's breath between consonants) closed so the line reads as phrased. Tested.
- In Play along the header (key, chord now, next) reads in your instrument's key too, so it matches the staff: Waters of March shows C major for B♭ clarinet.
- Everything else still works on top: parts on and off (play the melody with the vocal muted to take its place), speed, Hear.

![Waters of March: the melody on B♭ clarinet, fingerings beside it](screenshots/playalong-melody.png)
![The bass line, moved up into the clarinet's range](screenshots/playalong-bass.png)
![Chord tones: each chord's notes, with their jobs](screenshots/playalong-chords.png)
![Summerlude: the lead line on clarinet, one sharp (E minor as written)](screenshots/playalong-summer.png)
![Menu → Play along](screenshots/playalong-menu.png)
![On a phone](screenshots/playalong-phone.png)

**Next:** guitar and bass on the fretboard road in Play along; several players at once (the Jam Room following a recording, each on their own part); looping a section to practise it.

## v0.40 — Song packs: your recordings on the iPad, from the link (15 Dec 2026)

Jack: "can you get a version working on a link for me so I can use my ipad to screencast to my tv later to practice clarinet??"

- **Song packs:** one `.woodshed` file holding songs with their analysis and parts. In Listen, **Add recordings** and choose the pack (on an iPad, from the Files app): the songs are copied into the app on that device. The hosted link itself stays free of recordings.
- Jack's pack (`Woodshed-songs.woodshed`, 55 MB): all seven songs; Waters of March and Summerlude with their six parts and per-part notes.
- The app asks the browser to **keep the library** (Safari can otherwise clear a site's storage after a few weeks unused).
- **Full screen** button in Listen, for casting to the TV.
- On touch screens: parts and beat buttons no longer zoom on a double tap, and a **double tap on a part** now reliably plays it alone (touch screens don't send double-clicks reliably, so the app counts the taps itself).
- Tested at iPad size with touch: the pack adds seven songs, they're still there after a reload, the parts play and solo.

![iPad: Waters of March, vocals and bass on](screenshots/listen-ipad.png)
![iPad: the library after adding the song pack](screenshots/listen-ipad-library.png)

## v0.39 — Each part transcribed on its own; slash chords (15 Dec 2026)

The next step from v0.38: notes for each separated part, not one guess at the whole mix.

- **Melody from the voice by a vote:** the vocal part is transcribed three ways, and a note only counts where at least two agree. When they all hear singing, they agree on the note 90–95% of the time; most disagreement is about whether there's singing at all. For an instrumental (Summerlude), the lead comes from the busiest melodic part (there, the keys).
- **A real bass line** from the bass part: two methods, kept where they agree on the note (96% of the time on Waters of March).
- **Guitar, keys and other** each get their own notes.
- **Falling notes follow the parts strip:** switch a part off and its notes go; double-tap **Bass** and only the bass line falls (the keyboard moves down to fit it). **Hear → Notes alone** plays just the parts that are on, so you can hear the transcribed bass line, or the melody, by itself.
- **Slash chords** from the bass part, the way a lead sheet writes them: F7/E♭, B♭sus4/F, E♭dim/G♭ in Waters of March (31 of 87 chords). Only inversions and passing 7ths or 9ths in the bass are written; a bass note that doesn't fit leaves the chord plain.
- In Jack's personal copy for Waters of March and Summerlude. The scripts are in `scripts/listen/` (`parts.py`, `reslash.py`).

![Waters of March, vocals alone: only the melody falls](screenshots/listen-part-vocals.png)
![Bass alone: the bass line, with F/E♭ named above it](screenshots/listen-part-bass.png)
![The chord grid with slash chords](screenshots/listen-slash-chords.png)

**Next:** play a part on your instrument in the Jam Room and the night views, following the recording (the melody on clarinet, the bass line on bass, the chords on guitar or keys).

## v0.38 — Parts: hear each instrument on its own (15 Dec 2026)

Jack: "research better ways to transcribe and splice the song into different component parts that can be played on multiple instruments…" The research is in the project doc `woodshed-transcription-research.md`; this is its first step.

- **A song can carry its parts**, split from the recording by a separation model (Demucs, six parts: vocals, guitar, keys, bass, drums, other). Listen then plays the parts together in place of the full mix.
- **Parts strip** under the top bar: tap a part to switch it off or on, **double-tap to hear it alone**, **All** to bring everything back. Menu → **Parts** has the same with On/Off and Alone per part.
- The parts stay in step (each has its own player, nudged back if it drifts more than 60 ms; in testing they stayed within 20 ms). Where ordinary audio is blocked (the preview inside Claude), the Web Audio fallback mixes the parts itself.
- Waters of March and Summerlude have their parts in Jack's personal copy. Waters of March's chords are now worked out from the band parts without the voice and drums (chord fit 71% → 78%).
- Everything else in Listen still works on top: Hear (the transcribed notes on piano), falling notes, speed, simple chords, read in your key.
- In the library, songs with parts say so ("6 parts").
- Separation runs outside the app for now (about two minutes a song on Claude's workspace). A part can still carry a little of the others, and a part the song hardly uses (keys in Waters of March) is nearly empty.

![Waters of March with only the bass on](screenshots/listen-parts.png)
![Menu → Parts: On/Off and Alone for each part](screenshots/listen-parts-menu.png)
![On a phone](screenshots/listen-parts-phone.png)

**Next on this path:** a transcription per part (melody from the vocal part, bass line from the bass part, chords from the band without the voice), so each part can be shown and played on any instrument in the Jam Room; adding parts for your own recordings from the Listen tab.

## v0.37 — Hear the transcription on its own (15 Dec 2026)

Jack: "I need to be able to have like 'play with music' toggle on or off so i can hear the piano itself or the melody itself play alone without the music underneath. also to see how well the transcription went"

- **🎧 Hear**, a button in Listen's top bar (tap to step through) and the first group in Menu → View:
  - **The recording**: as before.
  - **Recording + the notes**: the transcribed notes play on piano over the recording, to hear where they agree.
  - **The notes alone**: the recording goes silent (it keeps running underneath, so everything stays in time) and every transcribed note plays on piano.
  - **The melody alone**: just the melody the analysis picked out (and the falling notes switch to melody only).
- The piano follows the recording's clock: pause, stop, tapping a beat to jump and speed all carry the notes with them. It uses the band's sampled grand piano where it can load, a simple synth where it can't.
- This is the honest test of the analysis: listen to a song with the recording off and you hear exactly what the app thinks was played.

![Melody alone: the melody notes bright, the rest dimmed](screenshots/listen-hear-melody.png)
![Menu → View → Hear](screenshots/listen-hear-menu.png)
![On a phone: the headphones button is lit when you're hearing the notes](screenshots/listen-hear-phone.png)

## v0.36 — Listen plays in the preview too (15 Dec 2026)

Jack: "when i try to press play nothing happens" (opening the personal copy in the file preview inside Claude).

- That preview runs the page in a locked-down frame that doesn't allow the browser's normal audio player, and the app kept quiet about the refusal. Playback now goes through a small engine (`src/components/listenEngine.ts`): it tries the normal player first, and if play is refused or the clock never moves, it switches to **Web Audio** (what the band already uses, which those frames allow) and carries on from the same spot. Pause, stop, tapping a beat to jump and speed all work in both.
- In Web Audio mode a slower speed also lowers the pitch (the menu says so when that's the case). Opened in its own browser tab, it still uses the normal player, which keeps the pitch.
- If a browser refuses both, a message now says so instead of nothing happening.
- Checked by serving the page with ordinary audio forbidden: it plays, follows the chords and pauses.

![Waters of March playing with the normal audio player blocked](screenshots/listen-plays-anywhere.png)

## v0.35 — A personal copy with the recordings built in; chords spelled by the key (15 Dec 2026)

Jack: "can you give me a version with those recordings already in there?"

- **A personal copy of Woodshed with the seven recordings inside** (`Woodshed-with-recordings.html`, sent to Jack as a file, about 29 MB). Open it and the Listen tab adds all seven by itself on first open, with nothing to choose. The recordings are smaller copies (112 kbps). This copy is Jack's own file and is not published: the hosted app stays without recordings, because they're other people's songs. The code that reads a bundle (`src/state/listenBundle.ts`) is in the app; no bundle is committed.
- **Chords are spelled the way the key writes them:** the analysis sometimes named a root with the wrong accidental (G♭ in G minor, A♯sus4 in F). Now every chord root and slash bass is respelled for the key at that moment (F♯, B♭sus4). Tested.

![The personal copy: seven recordings added on first open](screenshots/listen-bundled.png)
![Nebulosa in G minor: F♯ (VII), not G♭](screenshots/listen-spelling.png)

## v0.34 — Listen: your own recordings, with chords, keys and every note (15 Dec 2026)

Jack: "basically wanting all the Chordify functionality WITH additional melody capture/playback support AND can play with multiple instruments at the same time… I would also love a view where I give a song that's all piano… the same Night Keys view, where we have the chord being named all the time, plus the key we're playing in if things are modulating… in a jazz solo transcription, WHAT chords & keys you're soloing over as the melody transcription runs."

This is the first step of that: a new **Listen** tab, tried on the seven recordings Jack sent.

- **Add recordings** (Listen tab): choose the audio files together with their `.woodshed.json` analysis files, several at once. They're stored on this device only (nothing is uploaded) and listed with their key(s), tempo and length.
- **Chord grid, like Chordify:** the real recording plays, and every bar runs past in rows of beats, coloured by chord, with the current beat lit. Tap any beat to jump there. Key changes are marked on the grid.
- **Always on top:** the **key** (with the change named when it modulates, e.g. "relative minor", or "→ A minor in 4" just before), the **chord now** with **what it does in the key** (I, ii, V7, ♭VI…), and the **next chord** with how many beats away.
- **Falling notes** (the Night Keys idea for recordings): every note heard falls onto a keyboard, coloured by its job in the chord at that moment (the same colours as Night Keys: root, 3rd, 5th, 7th, colour tones, grey for passing notes). Melody notes are outlined, and **Melody only** dims everything else, for following a solo or a sung line. Chord changes and key changes cross the road with their names and numerals. The keyboard fits itself to where the notes are (3 octaves on a phone, 5 on a wide screen).
- **Menu:** chord grid or falling notes, every note or melody only, **speed** (50–100%, pitch kept), **simple chords** (triads only, like Chordify's option), and **read in your instrument's key** (B♭ clarinet, E♭ sax… shows every chord and key as your part reads them).
- Chords the analysis is least sure of are faded and dotted (see below).

**How the analysis is made (for now outside the app):** `scripts/listen/analyze.py` on Claude's side, about 25 seconds a song. Basic Pitch transcribes every note; a beat tracker finds the beats; chords are worked out beat by beat from the harmony and bass with a smoothing pass, and keys over a sliding window so a real modulation shows as a key change. On a test song with known chords it gets the root right 91% of the time, the root plus major/minor 86%, and finds the key change; the usual miss is an extra seventh. On Jack's seven songs, 76–90% of the notes played fall inside the chord shown. The melody is a guess: good on piano and clear leads, rough under a full band.

![Listen: the seven recordings](screenshots/listen-library.png)
![Chord grid: Waters of March, chord now with its numeral, key, next chord](screenshots/listen-grid.png)
![Falling notes: every note coloured by its job in the chord, chord changes crossing the road](screenshots/listen-keys.png)
![The menu: chord grid or falling notes, melody only, speed](screenshots/listen-menu.png)
![On a phone: falling notes in Summerlude, D minor, Am7 (v)](screenshots/listen-keys-ph.png)
![On a phone: the chord grid](screenshots/listen-grid-ph.png)

**Not done yet, in order:** working out the analysis **inside the app** (drop an MP3, no Claude needed); **playing along on your instrument** with the recording as the band (the night clarinet, guitar, Jam Room split screen and Echo all reading from it); fixing a chord or melody note by hand; slash chords (B♭/A♭) and a better melody line (separating the voice from the band first); looping a section; transposing the recording itself.

## v0.33 — Real note values on the scrolling staff (15 Dec 2026)

The biggest sight-reading gap: every note on the scrolling staff was the same filled head with a coloured tail, so rhythm had to be read from spacing. Now it reads like printed music.

- **Note values:** whole and half notes are open heads, quarters filled with a stem, eighths and sixteenths with flags. Dotted notes get their dot.
- **Beams:** eighths and sixteenths in the same beat are joined, two-by-two for eighths and four for sixteenths, with a second beam for sixteenths and a stub for a dotted-eighth-and-sixteenth.
- **Rests** fill every gap, drawn from the same music font as the sheet view: whole, half, quarter, eighth, sixteenth, dotted where needed.
- **Ties** join a note held across a beat or a bar line, the way it's written.
- **Stems go the right way**: up below the middle line, down from it. The note's letter name moves to the side away from the stem.
- The rhythm comes from the same engraver as the sheet-music page view, so the two always agree. Beam grouping is tested (`tests/engrave.test.ts`).
- It shows wherever the staff carries **one line of music**: the tune, scales and warm-ups, sight-reading pieces, Echo, and Jam Room players reading the tune. When a staff shows the notes that fit a chord (several at once), it keeps the stacked heads, since stems wouldn't mean anything there.

![Eighth notes beamed in pairs: a C major scale](screenshots/values-eighths.png)
![Quarter notes with quarter rests](screenshots/values-rests.png)
![Echo: quarters, a tie across the bar, a dotted half rest](screenshots/values-echo.png)
![Jam Room: the clarinet and alto sax reading the tune with note values](screenshots/values-jam-room.png)
![On a phone](screenshots/values-phone.png)

**Not done yet:** time signatures on the scrolling staff; triplets show a small 3 but no bracket; a key change partway through a song.

## v0.32 — Flute fingerings, and the clarinet's "or" fingerings (15 Dec 2026)

Building the open items from v0.31.

- **Flute fingerings in the Jam Room**, C4 to G6, drawn like the other charts: the thumb's B key and B♭ lever at the top, left hand 1 2 3 with the G♯ key beside the third, a line, right hand 1 2 3 with the E♭ key beside the third. Extra keys are named underneath (B♭ thumb, G♯ key, low C, C♯ key). Flute players now get Now/Next when reading the tune and the notes that fit when jamming, like everyone else.
- **Alternate fingerings on the night clarinet.** When the note to play has more than one fingering, an **"or… (n more)"** button sits under its diagram. Tap it to step through the others, each with a line on when to use it (e.g. "Right little finger — use when the left one is busy next"). It goes back to the standard fingering on the next note. Easiest to use when paused.
- **Violin above first position:** not needed after all. The Jam Room keeps violin parts between G3 and G5, and first position covers all of that.
- The flute chart is tested (`tests/other-fingerings.test.ts`): holes open one by one up from low D, F♯ uses the right ring finger, B♭ uses the thumb lever, the E♭ key is down except on the low notes and second-octave D, and the second octave matches the first from E to C♯.

![Jam Room on a TV with two flutes (reading the tune and jamming)](screenshots/flute-room-tv.png)
![Jam Room on a phone](screenshots/flute-room-phone.png)
![Night clarinet: B, second fingering with its note](screenshots/flute-alt-2.png)

**Not done yet:** alternate fingerings in the Jam Room panels (standard only there); flute's third-octave alternates and trill fingerings.

## v0.31 — Fingerings in the Jam Room and an Echo hint (13 Dec 2026)

Jack: "people on the jam with group menu might and echo might also want fingerings".

- **Every Jam Room panel gets a fingering column** beside its staff, for each instrument the app has a chart for. Reading the tune shows **Now** and **Next**; jamming shows the **notes that fit the chord now**, one octave in the middle of the instrument.
  - **Clarinet** (B♭ or read in C): the same band-book diagrams as the night clarinet.
  - **Trumpet**: valves 1 2 3, pressed ones filled ("open" when none).
  - **Alto and tenor sax**: octave key, six holes, and any extra key in words (LH pinky G♯, bis key, palm keys).
  - **Violin**: which string and which finger in first position, with low and high fingers.
  - Guitar and bass already see their notes on the neck. **Flute fingerings aren't in yet.**
  - Turn it off per player in Menu → Players (**Fingerings on/off**).
- **Echo: Fingering hint.** In Menu → Practice → Echo phrases, *Fingering hint on* keeps the fingering showing in the from-memory round, with the note name still hidden. Your fingers get a nudge while your ears do the remembering. Off by default; the first two rounds always show fingerings.
- New charts are tested (`tests/other-fingerings.test.ts`): trumpet valves F♯3 to C6, sax B♭3 to F6 (the upper octave is the lower one plus the octave key), violin first position G3 to B5.

![Jam Room on a TV with fingerings: clarinet, trumpet, violin, alto sax](screenshots/fingers-room-tv.png)
![Jam Room on a phone](screenshots/fingers-room-phone.png)
![Menu → Players: Fingerings on/off](screenshots/fingers-menu.png)
![Echo from memory with the fingering hint](screenshots/fingers-echo-hint.png)

**Not done yet:** flute fingerings; alternate fingerings (only the standard one shows); violin above first position.

## v0.30 — Key signatures on the scrolling staff (13 Dec 2026)

Next on the sight-reading list: the scrolling staff now reads like a printed part.

- **A key signature after the clef**, in the key each player reads. Bye Bye Blackbird (concert F) shows one sharp for B♭ clarinet (G), one flat for flute (F) and two sharps for alto sax (D). Minor keys use their relative major's signature.
- **Accidentals like real music**: a note only gets a sharp, flat or natural when it leaves the key. An accidental lasts to the bar line, so an F♮ in G major gets its natural sign, a second F♮ in the same bar doesn't, and an F♯ after it gets its sharp back. In the next bar the key signature holds again.
- Works everywhere the scrolling staff appears: the night clarinet, Echo and every Jam Room panel. The sheet-music page view already had key signatures, so the two now agree.

![Jam Room: each player's key signature](screenshots/keysig-jam-room-tv.png)
![Echo with one sharp in the signature](screenshots/keysig-echo.png)
![Night clarinet on a phone](screenshots/keysig-phone.png)

**Not done yet:** a key change partway through a song keeps the opening key signature on the scrolling staff (the sheet view shows the change); bass clef for bass, cello and trombone.

## v0.29 — Real notes on a staff, for classical players (13 Dec 2026)

Jack: "I want to make sure that we are also including views that have real musical notes and a staff for people who come from classical. I personally want to continue improving my sight reading... I still want to keep up with musical notes."

- **The staff is now the default** for single-line instruments in the Jam Room (clarinet, flute, violin, saxes, trumpet): noteheads on five lines, ledger lines, sharps and flats, in the key each player reads. **As boxes** is still there per player.
- **Read the tune in the Jam Room.** Each player can switch from *Notes that fit* to **The tune**: the song's written melody in that player's own key, moved into their range. Sight-reading as a group, with the band behind you.
- **A treble clef** now starts every scrolling staff (Jam Room, night clarinet, Echo), drawn from the same music font as the sheet-music view, so it reads like real notation, not a chart.
- **Echo opens on the staff**: you read the call as notes, then play it back from memory.

![Jam Room on a TV: clarinet and flute reading the tune on a staff, guitar on the neck, alto sax roots in E♭](screenshots/staff-jam-room-tv.png)
![Menu → Players: Notes that fit / The tune, On a staff / As boxes](screenshots/staff-jam-room-players.png)
![Echo from memory on the staff](screenshots/staff-echo-memory.png)
![Night clarinet reading the tune on a phone, with the clef](screenshots/staff-tune-phone.png)

**Not done yet:** key signatures on the scrolling staff (sharps and flats show on each note for now); bass clef for bass, cello and trombone; a staff for guitar alongside the tab.

## v0.28 — the Jam tab: Jam Room for a TV, and Echo (13 Dec 2026)

Jack wants a new "jam" side of the app, to help people from classical backgrounds learn to jam and improvise for fun: the chords and the notes that fit scrolling with the song, a split view to cast to a big TV so up to four players each see their own part, and a call-and-response game where a phrase is shown and then disappears so you play it from memory, like language-learning apps.

- **A new Jam tab** with a short way in for classical players (roots first, then chord tones, copy then change, leave space) and three ways to play.
- **Jam Room**: one screen split into a panel per player, 1 to 4 players. Each panel shows that player's instrument, the chord now and the next different chord **in the key they read** (Gmaj7 for B♭ clarinet is Fmaj7 for flute and guitar and Dmaj7 for alto sax), and the notes that fit, scrolling with the band. Single-line instruments get a note ladder; guitar and bass get the neck in open position.
  - Instruments: clarinet (B♭, or read in C), flute, violin, alto sax, tenor sax, trumpet, keys, guitar, bass.
  - Help per player: **Roots** (one safe note per chord), **Chord tones**, or **Scale**.
  - Menu → Players sets it up, with how to put it on a TV (Chrome's Cast tab, or AirPlay / Screen Mirroring) and a **⛶ Full screen** button. Song and Band tabs are the same as everywhere else.
- **Echo** (call and response), a new mode on the night clarinet road. The band plays a two-bar phrase (**Listen**), then you play it back (**Your turn**). Each phrase comes three times: notes showing, then faint, then **from memory**, when only the rhythm shows as dashed "?" boxes and the fingering panel shows "?" too. Easy, Medium or Hard in Menu → Practice. Phrases use the song's pentatonic scale, so they fit the chords; the same song and level always give the same phrases.
- **Free jam, on your own** opens your instrument's night view on Free jam with arpeggios.

![Jam Room on a TV: four players](screenshots/jam-room-tv.png)
![Jam Room with three players, including alto sax in E♭](screenshots/jam-room-three.png)
![Menu → Players](screenshots/jam-room-players.png)
![The Jam tab on a phone](screenshots/jam-tab-phone.png)
![Echo: your turn, notes showing](screenshots/echo-your-turn.png)
![Echo: from memory](screenshots/echo-from-memory.png)
![Echo from memory on a phone](screenshots/echo-from-memory-phone.png)

**Not done yet:** Echo on guitar, bass and piano; the Jam Room's panels can't each show Echo or the tune (it shows what fits); a second device as a remote or per-player phone view; hearing whether you played the phrase right (needs the microphone); choosing a player's own range or position on the neck.

## v0.27 — Scale warm-up: note lengths, rests and looping (9 Dec 2026)

Jack: "on scales in warmup, make it so that you can rest, choose whole/half/quarter etc notes, and make it loop".

- **Scale warm-up** card at the top of Menu → Pieces in night clarinet:
  - **Scale and key**: any scale or arpeggio from the drills, in any key (as you read it, B♭ or C).
  - **Range**: one octave, two octaves, or the whole register.
  - **Notes**: whole, half, quarter or 8th notes.
  - **Rests**: none (it goes straight round again), a rest after every note (the same length as the note), or a bar's rest at the end.
  - **Repeat**: loop, or play once.
  - Changes apply while it plays: switch from half notes to whole notes and it carries on with the new version.
- The same note lengths (whole and half are new) and the rests choice are on the **Scales & drills** tab, under How it goes.

![Scale warm-up in Menu → Pieces on a phone](screenshots/scale-warmup-card-phone.png)
![Half notes with a rest after every note, looping](screenshots/scale-warmup-half-rests.png)
![Switched to whole notes while it played](screenshots/scale-warmup-whole.png)

## v0.26 — warm-ups for clarinet, and a Quick warm-up (9 Dec 2026)

Jack: "add in warmup stuff for clarinet in C and Bb for night clarinet… or maybe as a separate game".

- **Quick warm-up**: four warm-ups with the band, one after another, about three minutes. Long tones first, then three others in a different order each day. It runs and moves on by itself, like Today's session, with Skip and End in the strip at the top. Start it from **Menu → Pieces** (at the top, above Today's session) or from the **Quick warm-up** card on the Games tab, which opens night clarinet and starts it.
- **Six new warm-ups** (8 in all, tagged warm-up in the list):
  - **Slow slurs** (level 1): C, E, G with no tonguing, one breath per line.
  - **Tonguing on one note** (level 1): open G, then C, in quarters then eighths.
  - **Finger flips** (level 1): quick turns on C, D, E, F under the left hand.
  - **Long tones down to low E** (level 2): one finger at a time to the bottom note.
  - **Throat tones: G, A, B♭** (level 3): the thin notes, matched to the notes around them.
  - **Chromatic warm-up** (level 3): every half step from C to G and back.
- Works for both readings: in Read C every name is in concert pitch ("Long tones: B♭ to F"), with the same fingerings.
- Today's session now always warms up with long tones.

![Quick warm-up and Today's session in Menu → Pieces, reading in C](screenshots/warmup-menu.png)
![A warm-up running](screenshots/warmup-running.png)
![The Quick warm-up card on the Games tab](screenshots/warmup-games-phone.png)
![A warm-up running on a phone](screenshots/warmup-running-phone.png)

## v0.25 — Today's session, warm-ups, break studies and blues for night clarinet (9 Dec 2026)

Jack, back on clarinet: "anything you can add / develop for me to practice & play in night mode?"

- **Today's session** (Menu → Pieces, at the top). Pick a level, press Start, and it runs five steps by itself, each one starting after a short breath when the last one ends:
  1. **Warm up**: long tones (over the break from level 4).
  2. **Scale of the day**: a major scale in a key that changes each day (two octaves from level 4). Readers in C get the keys whose fingerings are the easy ones.
  3. **Study**: one of the studies at your level.
  4. **Read a tune**: a tune or blues head at your level.
  5. **Riff on it**: the same tune with jazzier chords, showing the notes that fit, to play your own lines.
  
  A strip at the top says which step you are on and what to do, with **Skip** and **End**. Pieces and keys rotate day by day, so tomorrow's session is different. About ten minutes.
- **Seven new pieces** (29 in all), each tagged warm-up, study, tune or blues in the list:
  - **Long tones: C to G** (level 1) and **Long tones over the break** (level 4): warm-ups, four beats a note.
  - **Break jumps: G to D** (level 4): open G up over the break, keeping the right hand down.
  - **Twelfths: add the register key** (level 4): each low note, then the same fingers with the register key. The quickest way into the upper register.
  - **When the Saints Go Marching In** (level 2, 1896): five notes, a tune made for riffing.
  - **Woodshed Blues** (level 2) and **Night Owl Blues** (level 3): two original 12-bar blues heads on the blues scale, made to play as written and then riff on.
- A piece or song you pick by hand ends a session that is running.

![Today's session, in Menu → Pieces on a phone](screenshots/session-card-phone.png)
![Session step 2: the scale of the day](screenshots/session-scale-step.png)
![Session step 5: riffing on the tune with jazzier chords](screenshots/session-riff-step.png)
![Woodshed Blues](screenshots/piece-woodshed-blues.png)
![Twelfths: add the register key](screenshots/piece-twelfths.png)

**Not checked by ear:** the new melodies and the blues heads were checked for range and timing by tests and on screen, not played. Saints is written from memory of the usual version.

## v0.24 — the Games tab, made clear (9 Dec 2026)

Jack found the Games tab confusing: it opened two complicated games at full size, one under the other, with no word on what either was for, and one of them hid a second game behind a "Remix / Ear" switch.

- **A card for each game**, each saying what it is, what it trains, and how to play in three steps. Tap a card to open that game; **← All games** goes back. Only one game is open at a time.
- The games, with plainer names:
  - **Night clarinet** (or keys, guitar, bass): opens the full-screen jam road.
  - **Reharm Rush**: make a progression jazzier while the band plays it, by tapping swap cards before each chord arrives. Trains chord substitutions.
  - **Name That Swap** (was the "Ear" side of Reharm Rush): the band swaps one chord; pick which swap you heard. Ear training.
  - **Voicing Builder** (was "Voicing trainer"): a chord name appears; build it on the keyboard or neck. Trains jazz chord shapes.
- The three steps also sit above the open game, so the rules are on screen while you play.

![The Games tab](screenshots/games-cards.png)
![The Games tab on a phone](screenshots/games-cards-phone.png)
![Reharm Rush, playing](screenshots/game-reharm-rush.png)
![Name That Swap on a phone, playing](screenshots/game-name-that-swap-phone.png)
![Voicing Builder](screenshots/game-voicing-builder.png)

## v0.23 — tidier Scales & drills and Chords & harmony tabs (9 Dec 2026)

Continuing the clean-up from v0.22, on the other two busy tabs.

- **Scales & drills:** the six drop-downs are down to two (what to practise, and the key) plus Load. Pattern, which keys, range and note value fold into one line, **How it goes** ("straight up and down · this key only · one octave · 8th notes").
- **Chords & harmony:** the Substitution lab is now **Reharmonise**, with the same Off / Gentle / Jazzy / Spicy / Wild levels as the song options (they are one setting, so picking either place changes both). The six individual moves fold under **Pick the moves yourself**. The list of what changed (bar, old chord → new chord, and why) stays visible.
- Shorter intro lines on both tabs.

![Chords & harmony](screenshots/harmony-tab.png)
![Chords & harmony with Jazzy picked and the moves opened](screenshots/harmony-tab-jazzy.png)
![Scales & drills](screenshots/drills-tab.png)
![Scales & drills on a phone](screenshots/drills-tab-phone.png)

## v0.22 — a calmer main screen: one-line summaries you open when you need them (9 Dec 2026)

Jack: "there's so much going on at all times and so much visible". The Play along page showed every option of every section all the time.

- **Folded sections.** Key, loop and reharmonise; the band; what the lane shows; and the note-display choices each sit on **one line saying how they are set right now** (e.g. "Band · Swing · as written · drums, bass, piano"), with **Change ▾** to open. Each remembers whether you left it open.
- **Notes that fit right now** (with your instrument's chart under it) is one line until you open it.
- **Play your part: Lane / Sheet music / Both.** The lane and the sheet music were always both on screen; now you pick (lane to start). Sheet music on its own follows along as you play.
- "Edit / import" moved inside Key, loop, reharmonise; the key, loop and reharmonised tags under the song picker are now in that summary line instead.
- Tabs are single words, and the chord chart is tighter.
- The Games tab no longer has a Night card: ☾ Night is in the header.
- Result: the Play along page is about 40% shorter on a laptop and 45% shorter on a phone, with nothing taken away.

![Play along, folded](screenshots/play-along-folded.png)
![Play along on a phone](screenshots/play-along-folded-phone.png)
![Play along with the sections opened](screenshots/play-along-opened.png)
![The Games tab](screenshots/games-tab.png)

## v0.21 — one menu in the night views, easier navigation everywhere (8 Dec 2026)

Jack couldn't get Read C to switch and asked for the menus to be made easy and organised, with an audit of the whole app.

**Read C.** In every test (desktop, phone, stopped, playing, by mouse and by touch) the switch worked, so the likely causes were a page still on the previous version or a change too quiet to notice: the fingering pictures stay the same, only the note names move a step. Now it is hard to miss: a **Reads B♭ / Reads C pill** in the night bar switches with one tap and shows a message saying what changed, the same choice is in Menu → Practice, and the instrument picker has **Clarinet, read in C** as its own card.

**Night views (clarinet, guitar, bass and Night Keys).**
- The bar at the top is down to: play/pause, stop, tempo, **☰ Menu**, the reads pill (clarinet) and exit. On a phone it is one line (it was three, plus the hint, half the screen).
- **One menu with tabs** instead of five separate buttons and panels: **Practice** (what is on the road, notes, pattern and pace, chord shapes, where on the neck, how you read, sheet or scrolling, fingerings, hear the tune, register), **Pieces** (sight-reading), **Song**, **Band** and **Look**. A panel on the right on a laptop, a sheet from the bottom on a phone. Esc or a tap outside closes it.
- Choices that were drop-downs or tiny toggles are big buttons with a line saying what the selected one does.
- Night Keys: voicings, the tune on top, hear voicings, bass note and MIDI are in Practice; the MIDI score shows in the bar while connected.

**Main screen.**
- **☾ Night clarinet** (or keys, guitar, bass) is in the header, always one tap away, instead of buried in step 3.
- **The band** section is the same Band menu as the night views (feel, jazz chords or changes, who plays); volumes, click and count-in are folded under one line.
- Song options: "Times round" and "Each time round" are folded under **Repeat and build up** (open by itself when one is set).
- The instrument picker fits all five cards on one row.

![The night bar on a phone, with the Reads pill and the message after switching](screenshots/menu-bar-phone.png)
![Menu → Practice on a phone](screenshots/menu-practice-phone.png)
![Menu → Practice on a laptop](screenshots/menu-practice.png)
![Menu → Pieces](screenshots/menu-pieces-phone.png)
![Menu → Song, with Repeat and build up folded](screenshots/menu-song-phone.png)
![Night Keys' menu](screenshots/menu-night-keys.png)
![Night guitar's menu](screenshots/menu-guitar.png)
![The instrument picker with Clarinet, read in C](screenshots/picker-read-in-c.png)
![The band section on the main screen](screenshots/main-band.png)
![The main screen header on a phone, with the Night button](screenshots/main-header-phone.png)

**Audit notes, not changed yet:** the main screen is still long on a phone (song, chord grid, band, lane, sheet, notes that fit, instrument); a later step could make "Play along" a two-column layout on wide screens and fold "Notes that fit" behind a tab; the Chords & harmony tab's substitution list and the Reharmonise levels overlap; "Games" holds the night-view card, Reharm Rush and the ear trainer and could be renamed.

## v0.20 — the clarinet read in C, real sheet music in the night view, book-style fingering diagrams (8 Dec 2026)

Jack plays with guitarists and other C instruments and wants to skip the B♭ transposing: learn the clarinet as if it were a C instrument, reading normal concert sheet music and charts, with the standard B♭ reading kept for other people. He also found the night staff lines hard to see, wanted the music laid out line by line like normal sheet music (two to four lines in view) instead of turning bar by bar, and sent photos of a band-book fingering chart to copy.

- **Read B♭ / Read C** (in night clarinet and on the clarinet panel of the main screen). Read C is the same instrument read in concert pitch: note names, staff, key signatures, chord symbols, registers, drills and the sight-reading pieces are all in C, and every note shows the fingering that makes it sound (the usual fingering for the note a whole step higher). Nothing to work out at a jam.
  - The sight-reading pieces keep their order and their fingerings; only the words change ("Three notes: E, D, C" reads "Three notes: D, C, B♭").
  - Worth knowing: the easiest fingerings land in concert B♭, F and E♭. Guitar keys (E, A, D, G) use more of the side and little-finger keys. Song → Key moves any piece into those keys to practise them.
- **Sheet** replaces the bar-by-bar Page view. Real engraved music (clef, key signature, stems, beams, rests, ties, chord symbols) laid out in lines, with a gold line that travels along the notes. The line being played stays first, with the next lines under it; three lines fit on a laptop. Works for the tune and for the practice patterns ("Run it"). Tap a bar to start from there. Note names above the notes follow View → note marks.
- **Fingering diagrams redrawn like a band method book:** the register key (a teardrop) and thumb hole boxed on the left, six holes with a line between the hands, and the extra keys as small shapes beside them. A cluster (the three left little-finger leaves, the four side keys, the four right little-finger keys, the two throat keys) is only drawn when one of its keys is pressed.
- **The scrolling night staff is easier to see:** all five lines are always drawn, brighter and thicker, and ledger lines match.
- The side fingering panel fits shorter screens, so "Next" is no longer cut off.

![Sheet view: lines of real notation, the gold line on the note being played](screenshots/sheet-view.png)
![Sheet view on a phone](screenshots/sheet-view-phone.png)
![A practice pattern as sheet music](screenshots/sheet-pattern.png)
![Read C: the same piece in concert pitch, two flats in the key signature, same fingerings](screenshots/read-in-c.png)
![Read C on the scrolling staff](screenshots/read-in-c-scroll.png)
![The new fingering diagrams](screenshots/fingering-diagrams.png)
![The scrolling staff with all five lines, and a little-finger key in the diagram](screenshots/clear-staff.png)

**Not done yet / to check:** which leaf of the three-leaf cluster and which of the four bottom keys is filled for each note was matched to the photos as closely as they could be read, and should be checked against the book; the Sheet view is clarinet only (guitar tab and piano next); on a phone it shows one bar per line; free jam has no single line to engrave, so it stays on the scrolling road; a clef on the scrolling staff.

## v0.19 — a band you can change while it plays, a page view with a moving line, pause and stop (8 Dec 2026)

Jack, after an evening of sight-reading on clarinet: once he has a melody down he wants to riff on it "like it's a fun jazz song" (Aura Lee invites that, Frère Jacques does not), changing how the band plays from the full-screen view, live. He also wants the notes to stay still with a line moving across them, as in Guitar Pro, to build real reading; a stop button as well as pause; and the drop-downs at the top were sometimes hard to click.

- **♬ Band** (new button in every night view). Everything in it changes while the band is playing, without stopping it:
  - **Feel:** Swing, Bossa, Ballad, Shuffle or Straight. A feel you choose stays as you step through the sight-reading pieces; "Back to the tune's own" undoes it.
  - **Chords:** As written, **Jazz chords** (the same chords made richer: 6ths, 7ths, 9ths) or **Jazz changes** (also adds movement: bars that sit on the home chord become I–vi–ii–V turnarounds, a bar of V gets its ii in front, and the home chord leans into the chord that follows). Frère Jacques goes from six bars of one chord to C6 Am7 | Dm7 G9 | Em7 Am7 | Dm7 G9.
  - **Who plays:** drums, bass, piano on or off.
- **Read it / Riff on it** beside Back and Next: Riff keeps the tune and the band but shows the notes that fit each chord instead of the melody, to improvise with.
- **Page view** (Scroll / Page, clarinet): the notes stay put, a gold line moves across them, and the page turns when the line reaches the end. The next bar is shown faintly at the right edge to read ahead into. Notes already played fade.
- **Pause and stop.** The big button now pauses and carries on from the bar you stopped in; the new ■ goes back to the start.
- **Drop-downs fixed.** While the band played, every drop-down had its selection rewritten about nine times a second (measured: 46 rewrites in 5 seconds), which makes an open list jump or close. They are now left alone unless their value really changes (0 rewrites).
- The cadence card names the key the player reads for "ii–V heading for …" too.

![Page view: the notes stay still and the gold line moves](screenshots/page-view.png)
![Page view on a phone](screenshots/page-view-phone.png)
![The Band menu, changed while playing: swing, jazz changes](screenshots/band-menu.png)
![Riff on it: Frère Jacques with jazz changes, showing the notes that fit](screenshots/riff-on-it.png)
![Paused mid-tune: play carries on from here, the square goes back to the start](screenshots/pause-and-stop.png)

**Not done yet:** the page view for guitar tab and Night Keys; two lines of music at once in the page view (a phone shows one bar at a time); more feels (waltz, funk, Latin, a slower two-feel); jazz changes for tunes in minor keys beyond the ii in front of V; a setting for how busy the piano comps. Jazz changes are written to fit the harmony, not the melody, so with "Hear it" on a melody note can rub against a new chord.

## v0.18 — sight-reading pieces for clarinet, with backing tracks (8 Dec 2026)

Jack, on clarinet: "give some great little backing tracks with sightreading night clarinet exercises for melody and scales etc. … getting notes & fingerings down while playing along".

- **♫ Sight-read** (new button in night clarinet): 22 short pieces in five levels, in the order a clarinettist meets the notes.
  - Level 1, left hand only (C to G): Three notes, Hot Cross Buns, Au clair de la lune, Five notes, Mary Had a Little Lamb.
  - Level 2, low register: Jingle Bells, Down to low G, Aura Lee, Ode to Joy, Low F and E, G major scale.
  - Level 3, throat notes and low scales: Throat notes G A B♭, Frère Jacques, Twinkle Twinkle, F major scale.
  - Level 4, over the break: A to B, C major across the break, Largo (Dvořák), Greensleeves.
  - Level 5, both registers: C major in thirds, G major two octaves, Minuet in G.
- Each has its own backing (swing, bossa, ballad, shuffle or straight, drums, bass and piano) and a starting tempo; − and + change it.
- Picking one puts it on the staff as "Play the tune", with the fingering for the note to play now and the next one beside it. A line under the toolbar says which notes it teaches, with **Back** and **Next** to step through the list.
- **Hear it**: the band plays the tune along with you, so you can hear whether you match. Untick it to test yourself.
- **Quick notes get room on the staff.** When a line has eighth notes or triplets, the road shows fewer beats so the noteheads and sharps no longer overlap (this also helps "Run it" patterns on the staff).
- The pieces are ordinary charts in concert pitch, so they are also in the song list on the main screen (with printed sheet music there) and for the other instruments, and key change, loop and "faster each time round" from the Song menu all work on them.
- All tunes were first published before 1929.

![The list of sight-reading pieces, on a phone](screenshots/sight-read-list-phone.png)
![Ode to Joy on a phone: staff, fingering now and next, Back and Next](screenshots/sight-read-ode-phone.png)
![Minuet in G: quick notes over the break](screenshots/sight-read-minuet.png)
![Greensleeves in the low register](screenshots/sight-read-greensleeves.png)

**Not done yet:** a clef and key signature on the night staff; note lengths drawn as real notation (stems, flags, rests) rather than a tail behind each notehead; the Sight-read button for guitar, bass and piano; listening to what you play and marking it right or wrong; freshly generated pieces so there is always something unseen to read.

## v0.17 — practice patterns with levels, guitar chord shapes and inversions, and a Song menu inside the night views (8 Dec 2026)

Jack asked for the practice side to be fleshed out (ascending, descending and two-octave arpeggios and more, rated by difficulty), extended guitar chords and inversions to learn, looping a section to shed it, and choosing the song and key without leaving the full-screen view. He also pointed at Open Studio and Pickup Music.

What those two do (see docs/RESEARCH-learning-apps.md): both are graded pathways with guided practice, not software you jam with. Open Studio takes one tune and covers it from every angle (voicings, reharms, comping, soloing) with a trio to play along to. Pickup Music's triad pathway goes roots, then inversions, then voice-leading between chords.

- **13 practice patterns, rated level 1 to 5**, for "Run it" on guitar, bass and clarinet:
  - Level 1: one octave up and down; up from the root; down from the top.
  - Level 2: 3rds and 7ths only; up one chord, down the next.
  - Level 3: two octaves; start on each chord tone (arpeggio inversions); skipping in thirds; groups of three; 1-2-3-5 then 3-4-5-7.
  - Level 4: arpeggio up, scale down; approach each chord tone from a half step below.
  - Level 5: never restart (carry on from the nearest note at every chord change).
- **Pace:** quarters, eighths or triplets. With "Each time round: faster" in the Song menu, that is the intensity dial.
- A line under the toolbar says what the chosen pattern is and why it is worth doing.
- **Guitar chord shapes, rated too:** shells (1), 9ths and 13ths (2), drop 3 (2), **drop 2 in all four inversions** (3), **drop 2 with the 9th** in place of the root (4). Drop 2 can take the nearest shape each time (comping) or **climb the inversions** up the neck on every chord. The shape being played is joined up and named on the neck (root position, 1st inversion …).
- **♪ Song, in Night Keys and the night guitar and clarinet views:** choose a song, change key, tempo, loop, times round, what changes each time round, and how much to reharmonise, without leaving full screen.
- **Loop a section in one tap:** the Loop control has a button for each section of the tune (A, B, C, D) next to the bar numbers. Loop a section, then run any pattern or chord shape over just those changes.

![A practice pattern on guitar: up one chord, down the next](screenshots/practice-pattern-guitar.png)
![Drop 2, climbing through the inversions of each chord](screenshots/guitar-drop2-inversions.png)
![Drop 2 with the 9th, on the highway](screenshots/guitar-drop2-ninths.png)
![A practice pattern on clarinet: arpeggio up, scale down, on the staff](screenshots/practice-pattern-clarinet.png)
![The Song menu inside night guitar: key, a looped section, reharmonised](screenshots/night-song-menu.png)
![The Song menu inside Night Keys](screenshots/night-song-menu-keys.png)
![The Song menu on a phone](screenshots/night-song-menu-phone.png)

**Not done yet** (all on the roadmap): inversion practice on piano in Night Keys; altered and other extended guitar shapes (7♯9, 7♭9, 6/9, m11, quartal); chord shapes for bass; enclosures, triad pairs and other patterns; a guided day-by-day pathway that moves you up the levels; looping by tapping bars on the chart; editing or importing a song from inside the night views.

## v0.16 — any key, any tempo, loops and practice steps, the iReal Pro way (8 Dec 2026)

Jack wanted to move any song to another key, slow it down, and have the practice features he knows from iReal Pro.

A new row of controls sits under the song:

- **Key:** play the whole song in any of the twelve keys. The chords, the melody, the band and every view (lane, sheet music, Night Keys, the clarinet and guitar roads) follow. The song itself is not changed; choose "as written" to go back.
- **Tempo:** a slider from 40 to 300, with a button back to the song's own tempo.
- **Loop bars:** play only bars 5 to 8, say, round and round.
- **Times round:** stop by itself after 1 to 12 times through, ending on a downbeat.
- **Each time round:** get 2 to 10 bpm faster, and/or change key by a half step, whole step, 4th or 5th. Up a 4th each time takes a tune through all twelve keys.

![Key, tempo, loop, times round and practice steps](screenshots/practice-controls.png)
![The same on a phone](screenshots/practice-controls-phone.png)

## v0.15 — guitar in tab, Yousician-style (8 Dec 2026)

Jack wanted to try the sideways style for guitar too, and liked the neck map with triads at different points along the neck.

- **Guitar has two layouts, with a switch: Tab and Highway.** Tab is new and is now the default.
  - The six strings run sideways, high e on top like written tab. Notes scroll in from the right as tiles carrying their **fret number**, with the note name or degree in small print above.
  - A **bouncing ball** lands on each note exactly when to play it.
  - Chord names travel along the top; the cadence sits top-right.
- **The neck map stays underneath**, unchanged: what fits the chord is lit, the next chord is dashed, triads are joined-up shapes.
- **Triads in Tab suggest one shape per chord**, the one nearest the last, so you see how to move through the changes with the least travel. The neck still shows every shape.
- A scale or arpeggio box shows the frets on each string side by side.
- Bass gets the same two layouts.

![Tab: one triad shape per chord, with every shape on the neck below](screenshots/night-guitar-tab-triads.png)
![Tab: the scale for each chord in 5th position](screenshots/night-guitar-tab-scale.png)
![Tab: arpeggios up and down the neck](screenshots/night-guitar-tab-run.png)
![Tab on a phone](screenshots/night-guitar-tab-phone.png)

## v0.14 — clarinet turned sideways, a guitar neck across the bottom, reharmonise by degrees (8 Dec 2026)

Jack's notes on v0.13: the night views for the other instruments need rethinking; look at what other apps do. Guitar is about learning what to improvise with (arpeggios, scales, arpeggios up and down the neck, triads). Clarinet should have its notes up the left side so higher is higher, with the option of a real staff, and big fingerings. And: reharmonise as an option, with degrees of intensity.

What other apps do (looked up, see docs/RESEARCH-learning-apps.md): Rocksmith stands the neck across the bottom and makes each fret a lane, with a note's string shown by colour and height; Yousician scrolls tab sideways with a bouncing ball; the fretboard trainers (Solo, Fretboard) show a still map of chord tones and scales, by position or over the whole neck; clarinet apps pair a staff with a fingering chart.

- **Clarinet is now sideways.** A ladder of every note in the register stands on the left, low at the bottom and high at the top, and the music scrolls in from the right. Going up the instrument is going up the screen.
  - *Boxes* or *Staff*: bars in lanes, or noteheads on a five-line staff with ledger lines, accidentals, and the letter name above each note.
  - **Big fingerings** in a panel on the left: the note to play now, large, and the next one. In free jam it shows a fingering for every note of the chord.
  - The break between the low and middle registers is marked.
- **Guitar has a neck across the bottom**, nut on the left, low E at the bottom like tab. Each fret is a lane and notes fly in at the height of their string, so they land on the string and fret where they are played.
  - *Free jam* lights the map for each chord; the next chord is dashed.
  - *Run it up and down* plays the notes as a line, in one position or **up and down the neck**, a new position for each chord.
  - **Triads** are shown as joined-up shapes on three strings of your choice, labelled root position, 1st and 2nd inversion.
- **What to work on** is a switch on both: *Arpeggios*, *Triads* or *Scales*.
- **Reharmonise: Off · Gentle · Jazzy · Spicy · Wild**, under the song. Each step uses more kinds of substitution and touches more bars: Gentle changes only the last bar of every four, Jazzy every other bar, Spicy and Wild every bar.

![Clarinet, sideways: an arpeggio run with the fingering panel](screenshots/night-clarinet-side.png)
![Clarinet on a staff: a scale run](screenshots/night-clarinet-staff.png)
![Clarinet free jam: every note of the chord, with fingerings](screenshots/night-clarinet-free.png)
![Guitar free jam in 5th position](screenshots/night-guitar-neck.png)
![Guitar triads on the top three strings, over the whole neck](screenshots/night-guitar-triads.png)
![Guitar: arpeggios up and down the neck](screenshots/night-guitar-run.png)
![On a phone: clarinet boxes, clarinet staff, guitar](screenshots/night-jam-phone2.png)
![Reharmonise by degrees](screenshots/reharm-levels.png)

## v0.13 — the night road for clarinet and guitar (8 Dec 2026)

Jack asked for a Night Keys-style player to jam on with guitar and clarinet, with both improvising and a written line.

- **☾ Night clarinet / ☾ Night guitar.** The night button now opens a road built for whichever instrument you chose (bass gets one too). Same night sky, chord names on the road, Now / Next and the cadence with its key.
- **Two things can come down the road, with a switch:**
  - *Notes that fit*: for each chord, its chord tones come at you; the softer scale notes that also work are marked small where they land.
  - *Written line*: the tune (or a guide-tone line when a song has no melody) note by note, with the usual lane on top.
- **Clarinet** reads everything a tone up, as written for B♭ clarinet. The road is a ladder of written pitches, and a strip of **fingerings for the notes of the current chord** sits above it. You choose the register.
- **Guitar** has one lane per string, low E on the left like a chord box. Every note carries its **fret number**, with the note name or degree under it, and lands on a neck drawn as a chord box: lit dots to play now, dashed dots for what's next, small dots for scale notes. You choose the position on the neck. A third switch, *Chord grips*, brings shell voicings down the road for comping.
- Colour per chord or by note job, note names and degrees, and chord-name placement all work here too (◐ View).

![Night clarinet: the notes that fit each chord, with fingerings](screenshots/night-clarinet.png)
![Night guitar: the notes that fit in 5th position](screenshots/night-guitar.png)
![Night guitar: chord grips](screenshots/night-guitar-grips.png)
![Written line: clarinet and guitar](screenshots/night-jam-lines.png)
![On a phone: guitar grips and clarinet](screenshots/night-jam-phone.png)

## v0.12 — Night Keys: chord names on the road, clearer "what's next" keys (8 Dec 2026)

Jack's notes: the chord names sat off to the left, away from where he's looking; and the preview of the next chord on the keys was sometimes too faint, especially in some colours.

- **Chord names are painted on the middle of the road.** Each name lies flat on the road under its own chord's notes, see-through, in perspective, so it comes at you with the chord and the notes and their tags stay on top. The chord being played keeps its name parked just above the keys, then slides out as its time runs out.
- **Next-chord keys are easier to see.** The preview on the keyboard is a stronger, deeper colour with a bold dashed outline, so gold or cyan no longer washes out on a white key. It is still clearly different from a key that is lit to play now.
- View → Chord names: *On the road* (new default), *Beside the notes* (the old place), or *Hidden*.
- **Note names and degrees together.** Under View → On each note, *Note names* and *1 · 3 · 7* can now both be on: each tag shows the letter name with the chord degree in small print under it.

![Chord names painted on the road (colour by note job, degrees on the notes)](screenshots/night-names-on-road.png)
![The same on a phone: one colour per chord, and colour by note job](screenshots/night-names-on-road-phone.png)
![Note names and degrees on the same tags (computer and phone)](screenshots/night-names-and-degrees.png)

## v0.11 — Night Keys: note names on the notes, colour by note job, a keyboard that isn't stretched (8 Dec 2026)

Jack's notes on v0.10: A or C are the keepers (raised black-key notes, or outlines); the ivory road was confusing; the shapes are too faint to mean anything; the keyboard looked stretched; try colouring by what each note does in the chord. Keep the night look.

- **Note names ride on the notes.** Each approaching note carries a small tag with its letter name, accidental included (A♭, B♭, F♯), spelled the way the chord spells it. The **root's tag is filled in**, so it's the one that stands out. Black-key tags sit a row higher so neighbours never overlap. The keys being played show the same tags, with the chord degree in small print underneath.
- **Colour by note job** (View → Colour). Instead of one colour per chord: the root is always coral, the 3rd and 7th always gold, the 5th green, and the 9th, 11th and 13th each have their own colour. A small key to the colours sits on screen. One colour per chord is still there and is still the default.
- **The keyboard has real proportions.** Its depth now follows the width of its keys, so on a phone the keys no longer look long and thin, and the road gets the room.
- **Tidied the View panel:** Piano road is gone. "On each note" chooses note names, chord degrees (1 · 3 · 7), shapes, or nothing.

![Key lanes on a phone: one colour per chord, and colour by note job](screenshots/night-names-lanes.png)
![Neon on a phone: one colour per chord, and colour by note job](screenshots/night-names-neon.png)
![Colour by note job on a computer screen](screenshots/night-job-colours.png)

## v0.10 — Night Keys you can actually read: key lanes, looks and a View panel (8 Dec 2026)

Jack's note from his phone: hard to tell black keys from white as the notes come down, and the keyboard is so wide the keys are tiny.

- **The keys now run up the road.** Wide pale lanes for white keys, narrow dark lanes for black keys, so a note's lane tells you which kind of key it lands on.
- **Notes are fat or skinny, light or dark.** White-key notes are wide and light; black-key notes are narrow, dark, raised and rimmed in the chord colour. Shape badges flip colour to stay readable.
- **Zoom to the tune.** Only the octaves the voicings use are drawn (four on Bye Bye Blackbird instead of six), so every key is about half as wide again.
- **A View button with switches**, remembered between visits:
  - Road: *Key lanes* (new default), *Piano road* (ivory and ebony, boldest), *Neon* (black-key notes are outlines), *Classic* (the v0.9 look).
  - Camera: *3D*, *High* (far notes stay bigger), *Top-down* (flat, like a piano roll).
  - Shapes: all, only the 3rd and 7th, or none.
  - Landing beams to the next chord; dim the keys you don't need; zoom on or off.
- **Phone layout:** the overlays are now one slim strip, and the toolbar is two rows instead of four (Hear voicings and Bass note moved into View), so the road gets most of the screen.
- Chord names travel beside their blocks instead of on top of them. Reharm Rush's keyboard gets the key lanes too.

![Before, and option A: key lanes (phone)](screenshots/night-options-1.png)
![Option B: Piano road, and option C: Neon](screenshots/night-options-2.png)
![Option D: high camera, and option E: top-down](screenshots/night-options-3.png)
![Option F: everything turned towards clarity, and the View panel](screenshots/night-options-4.png)
![Key lanes on a computer screen](screenshots/night-lanes.png)
![Piano road with the high camera, View panel open](screenshots/night-view-panel.png)

## v0.9 — Night Keys, a jazz standard, a better band (8 Dec 2026)

- **Night Keys: a full-screen, 3D piano for voicings.** A night-sky highway with chord voicings rolling towards a perspective keyboard.
  - The chord to play lights its keys; the next chord glows faintly on the keys (dashed) while its blocks approach.
  - Every chord has its own colour. Every note carries a shape for its job: ● root, ▲ 3rd, ■ 5th, ◆ 7th, ★ 9/11/13, plus the number and note name on the key.
  - Voicings: shells, rootless one-hand, lush two-hand, or **shuffle** (one hand, two hands, or everything), re-dealt every time round the form. The band's pianist plays exactly the voicing shown.
  - The bass player's note is shown (dashed, far left) under rootless voicings.
  - Top of the screen is the tune: press-and-hold bars or real sheet music, with **note names above every note** and fingering. Or hide it for a bigger piano.
  - Floating over the road: the chord now and next, the voicing's name and recipe, and the **cadence you're in with its key** ("ii–V–I in F major", with the current step lit).
  - A MIDI keyboard can be connected to have chords checked (written but not yet tried with a real keyboard).
- **A real jazz standard with its melody:** *Bye Bye Blackbird* (Ray Henderson, 1926; public domain in the US), 32 bars, melody checked against an open lead sheet.
- **Band:** recorded drum kit throughout (ride, crash, side stick, pedal hi-hat replace the synthesized cymbal), a better upright bass, a new **Jazz ballad** feel (bass in two, ringing chords), bass lines that always step into the note they land on, and **volume sliders** for drums, bass, piano and the lane line under Band settings.
- **Reharm Rush** now shows the voicings being played, and the ones coming, on the same 3D keyboard.
- The band is simply how you play along now; the YouTube option is folded away. Sheet music can print note names.

![Night Keys on Bye Bye Blackbird: lush two-hand voicings, melody as bars](screenshots/night-lush.png)
![Night Keys with sheet music on top (note names above the notes) and voicings on shuffle](screenshots/night-notes.png)
![Night Keys with the tune hidden: rootless one-hand voicings](screenshots/night-rootless.png)
![Reharm Rush with the keyboard showing the voicings](screenshots/rush-keys.png)

## v0.8 — a cleaner app, and Reharm Rush (8 Dec 2026)

- **Start by choosing your instrument.** A welcome screen asks what you're playing (clarinet, guitar, bass or keys); everything after that is set up for it. Switch any time from the "Playing" button at the top.
- **Four tabs instead of one long page:**
  - *Play along*: numbered steps: (1) choose a song, (2) play with the band or a YouTube video, (3) play your part (lane + sheet music), (4) notes that fit right now.
  - *Scales & drills*: the drill builder, lane and sheet music. Your song comes back when you return to Play along.
  - *Chords & harmony*: voicings and the substitution lab.
  - *Games*: Reharm Rush and the voicing trainer.
- Rarely used settings are tucked away ("Band settings", "Show another instrument too"); labels are plainer ("Numbers (1, 3, 5…)" instead of "Degrees").
- **Reharm Rush, a game in time with the band.** *Remix*: chord tiles scroll to a play line; before each one arrives, slam a substitution card on it (or press 1–3) and the band plays your version. Combo for using different moves in a row, Clutch bonus for last-second saves, four rounds, best score kept. *Ear*: the band secretly swaps one chord; name the move before it loops twice; three lives, faster every round.

![Welcome screen: pick your instrument](screenshots/ui-welcome.png)
![Play along tab, clarinet](screenshots/ui-play.png)
![On a phone](screenshots/ui-phone-play.png)
![Reharm Rush, Remix mode mid-game](screenshots/rush-remix.png)
![Reharm Rush, Ear mode](screenshots/rush-ear-answered.png)

## v0.7 — the piano track (8 Dec 2026)

- **Finger numbers everywhere on piano.** Worked out for every note of every drill and tune: printed in the lane bars, above (right hand) and below (left hand) the sheet music, big in the Play now / Next panel ("RH 4"), and on the keys themselves in full screen. Standard fingerings come out right (C major 123 12345, arpeggio 1-2-3-5, thumb never on a black key); a few flat keys get a different, playable fingering than the textbook one.
- **Right hand / Left hand / Both hands.** Left hand alone reads bass clef. In drills the left hand plays the same notes an octave lower; in tunes it plays the root of each chord, a good first two-hand skill. The band can play both parts.
- **Grand staff.** With both hands on, the sheet music is a proper treble + bass grand staff with a brace.
- **Beginner drills.** Five-finger positions (major and minor) and broken triads, in any key: no thumb crossings, ideal first exercises.

![Both hands in full screen: finger numbers in the lane, on the keys, and in the sheet music](screenshots/piano-both-hands.png)
![Grand staff for a G major scale, both hands, with fingering](screenshots/piano-grand-staff.png)
![A tune with the left hand on chord roots](screenshots/piano-tune-grand-staff.png)
![Five-finger position, left hand](screenshots/piano-five-finger-lh.png)

## v0.6 — substitution lab and voicing trainer (8 Dec 2026)

- **Substitution lab.** Tick a reharmonisation and the whole app uses the new chords: the chart, band, lane, sheet music and voicings. Six to start: secondary dominants, ii before every V, tritone substitution, backdoor dominant, passing diminished, minor iv. Every change is listed with a one-line reason ("D♭7 shares G7's 3rd and 7th, and its root slides down a half step into Cmaj7"), and substituted chords are underlined in the chart.
- **Voicing trainer (piano and guitar).** It names a chord and a voicing ("F7, rootless, 3rd on the bottom"); you build it on the keyboard or neck and press Check. Right notes go green, wrong ones red, and it tells you what's missing and whether the bottom note is right. Streak and best score, chords from the current chart or random chords in all keys, "Show me" and "Hear the answer" when you're stuck.

![Substitution lab with three substitutions on the B♭ turnaround](screenshots/subs-lab.png)
![Voicing trainer on piano, after a wrong answer, with the answer shown in purple](screenshots/trainer-piano.png)
![Voicing trainer on guitar](screenshots/trainer-guitar.png)

## v0.5 — a real-sounding band, full-range clarinet drills (8 Dec 2026)

- **The band sounds like instruments now.** Sampled grand piano (Salamander Grand), upright bass and an acoustic drum kit in a small room, replacing the synths (which stay as a fallback while the samples load).
- **It plays more like people.** Walking bass that heads stepwise towards the next chord and slides in by a half step; piano comping with voice-led rootless voicings and rhythms that change every bar (Charleston, pushes, anticipating the next chord); ride cymbal "spang-a-lang" with the hi-hat on 2 and 4, light snare comping and a fill into the top. Swing relaxes as the tempo goes up. Tiny timing and volume variations so nothing sounds machine-perfect.
- **The lead line and "tap to hear" use the piano** instead of a beep.
- **Full-range clarinet drills.** New range option, *Full range of the instrument*: scales and arpeggios from low E to high G, with each note's own fingering under it, so the clarion and altissimo fingerings are drilled, not just the low register.

![A major 7th arpeggio over the clarinet's full range, with the fingering for every note](screenshots/full-range-drill.png)

## v0.4 — voicings, fingerings under the notes, colour for every note (8 Dec 2026)

- **Chord voicings panel (piano and guitar).** For whatever chord the chart is on: shell, two rootless shapes, a lush two-hand spread, stacked-5ths minor 11, "So What", 6/9 in 4ths and an upper-structure dominant on piano; shells, 9th, 13th, drop-2 and drop-3 grips on guitar. Each shows the degrees, says what it's for, and plays when you press "Hear it". "Rootless, smoothest move" picks whichever shape is closest to the last chord.
- **Fingerings under every note** in the clarinet lane, so you can read fingering to fingering. Checkbox to turn it off.
- **Resizable fingering panel.** Drag the bar between the lane and the Play now / Next panel; the music takes whatever room is left.
- **No more grey notes.** Scale tones now carry a softer shade of their own degree's colour (2nds teal, 4ths pink, 6ths sky blue); solid colours still mean chord tones.
- This dev log.

![Piano voicing: lush two-hand spread](screenshots/voicings-piano.png)
![Guitar voicing: 13th colour grip](screenshots/voicings-guitar.png)
![Fingerings under every note in the lane](screenshots/lane-fingerings.png)
![Keys with the new colours](screenshots/keys-colours.png)

## v0.3 — drills, sheet music, full screen (8 Dec 2026)

- **Drill builder.** Scales, arpeggios and chromatics × six patterns (straight, 3rds, groups of four, 1-2-3-5 cells, stacked triads, returning notes), in one key or all twelve, one or two octaves or the whole register.
- **Real sheet music** under the lane: note values, beams, ties, key signatures, chord symbols, moving cursor.
- **Full-screen practice view** with big lane, big fingerings or a light-up keyboard, and the sheet music. Space bar plays and stops.
- **Piano** gets all of it. Charts can change key part-way through. "All 12 notes" layer = a full fingering chart.

![Full-screen clarinet drill](screenshots/stage-clarinet.png)
![Full-screen piano drill](screenshots/stage-piano.png)

## v0.2.1 — concert-pitch ghost (8 Dec 2026)

- On a transposing instrument the lane shows the concert chords and notes, faded, under what you read, plus "sounds A" beside the fingering.

![Concert-pitch ghost in the lane](screenshots/player-ghost.png)

## v0.2 — the play-along lane (8 Dec 2026)

- **Scrolling lane** on a real staff: notes as bars as long as they last, coloured by their job in the chord, with current and next fingering.
- Lane content: the tune's **melody**, or generated **arpeggios / scales / guide tones** for any chart. The band can play the line.
- **MusicXML import** for lead sheets. Current note lights up on fingering cards, fretboard and keyboard. Original demo tune.
- Research write-up on piano/jazz/wind learning apps, and the first audit.

![The play-along lane](screenshots/player.png)
![The lane on a phone](screenshots/phone-player.png)

## v0.1 — the core (7–8 Dec 2026)

- Chord charts in concert pitch with a text editor and starter charts.
- Built-in band (swing, shuffle, straight, bossa) and **YouTube follow mode**.
- "What to show" checkboxes: chord tones, guide tones, chord scale, key scale, pentatonics, blues.
- **B♭ clarinet** (transposed, staff, fingering under every note), **guitar**, **bass**, **keys**. Tap anything to hear it.

![Clarinet fingerings following the chart on a phone](screenshots/phone-clarinet.png)
![Bass and keys with the blues scale](screenshots/bass-keys.png)
