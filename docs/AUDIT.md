# Audit of the build (8 Dec 2026, after v0.2)

What's solid, what's weak, and what was done about it. "Queued" items are in ROADMAP.md.

## Solid

- **Theory engine** — pure, 57 tests. Transposition, chord parsing, scale choice and layer merging have not produced a wrong answer in any chart tried.
- **Clarinet fingerings** — every primary fingering E3–G6 is machine-checked against the Woodwind Fingering Guide.
- **Chart following** — band and YouTube clocks both drive the same position; verified end to end in a browser engine.
- **Play-along lane** — smooth at 60 fps (it moves one SVG group per frame; React is not involved in scrolling).

## Weak or missing

| # | Finding | Severity | Status |
|---|---|---|---|
| 1 | Nothing listens to the player — no feedback, no wait mode, no scoring | High | Queued #1 |
| 2 | Can't loop a few bars or jump by tapping the lane | High | Queued #2 |
| 3 | Getting real tunes in still takes a MusicXML file; no direct iReal link import, no chart library | High | Queued #3–4 |
| 4 | Band sounds are basic synths; the lead line is a plain triangle wave | Medium | Queued |
| 5 | Lane shows note names and durations but not true rhythmic notation (stems, beams, rests) | Medium | Queued — full-score view via MusicXML renderer |
| 6 | Swing: offbeat 8ths sound late (correctly) but the lane scrolls evenly, so they look slightly early | Low | Known; fix with swing-aware x positions |
| 7 | MusicXML import ignores repeats/endings/codas and only reads voice 1 of the first part | Medium | Warns the user; queued |
| 8 | Guitar has no box/CAGED shapes or chord-shape diagrams | Medium | Queued |
| 9 | Not tried on a real phone yet; the YouTube embed can't run in the Claude preview page | Medium | Needs a deployed URL |
| 10 | ~480 KB gzipped JavaScript loads up front | Low | Queued — lazy-load notation and audio |
| 11 | During the count-in the lane shows the tail of the last bar flowing into bar 1 | Low | Fixed in v0.2 so nothing is marked "play now" until bar 1 |
| 12 | Key-wide blues scales were spelled with C♭/double flats in some keys | Low | Fixed in v0.1.1 |
| 13 | Key-centre colour was unreadable on dark fretboard/black keys | Low | Fixed in v0.1.1 |
| 14 | No automated browser test in the repo (checks are run by hand with a headless browser) | Low | Queued — add a Playwright smoke test |
| 15 | Chord-scale choices are one convention; no way to pick an alternative (e.g. altered vs. half–whole) | Low | Queued |
