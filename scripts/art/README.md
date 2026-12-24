# The welcome cards

`cut.py` and `cut2.py` crop the photos listed in `docs/PHOTOS.md` and make rough masks (rembg, `isnet-general-use`; the bigger models need more than 8 GB). `art.py` holds the hand-traced outlines, the colors and where each player stands, and prints them: paper, sun, two inks, halftone. `extra.py` makes the torn strip and the band behind the title, and writes everything to `src/assets/players`. Paths at the top of each file point at a scratch folder: change them first.
