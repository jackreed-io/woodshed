# The welcome cards

`cut.py` and `cut2.py` crop the photos listed in `docs/PHOTOS.md` and make rough masks (rembg, `isnet-general-use`; the bigger models need more than 8 GB). `art.py` holds the hand-traced outlines, and where each player stands. `bg.py` has the backgrounds (`torn`, `flat`, `strips`, `music`) and the printing; `final.py music` (Jack's pick; run `sheet.py` first, it engraves the page of music) writes the cards to `src/assets/players`. `extra.py` makes the torn name strip.

Keep dots on the player only. Jack didn't like the first version (v0.61): a solid circle with a halftone fade around it, behind a figure that is also dots. `card()` in `art.py` is that old look.

 Paths at the top of each file point at a scratch folder: change them first.
