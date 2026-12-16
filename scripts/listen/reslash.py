"""Slash chords from the transcribed bass: only inversions (a chord tone) or passing 7ths/9ths under the chord."""
import json, sys
import numpy as np
import analyze
from parts import grid, H
NAMES = ["C","Db","D","Eb","E","F","Gb","G","Ab","A","Bb","B"]; SHARPS = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"]
PCS = {n: i for i, n in enumerate(NAMES)} | {n: i for i, n in enumerate(SHARPS)}
Q = dict(analyze.QUALITIES)
for song in sys.argv[1:]:
    a = json.load(open(f"deliver/{song}.woodshed.json"))
    beats = np.array(a["beats"]); edges = np.concatenate([beats, [beats[-1] + 1]])
    bg = grid([tuple(x[:3]) for x in a["parts"]["bass"]], a["duration"] + 1)
    flat = any("b" in k["tonic"] or k["tonic"] == "F" for k in a["keys"])
    n = 0; kept = 0
    for c in a["chords"]:
        sym = c["symbol"].split("/")[0]; c["symbol"] = sym
        if sym == "N": continue
        root = sym[:2] if len(sym) > 1 and sym[1] in "#b" else sym[:1]
        r = PCS[root]; tones = {(r + i) % 12 for i in Q.get(sym[len(root):], [0, 4, 7])}
        t0, t1 = edges[c["startBeat"]], edges[min(c["endBeat"], len(edges) - 1)]
        seg = bg[int(t0 / H):int(t1 / H)]; seg = seg[seg >= 0]
        if len(seg) < 0.5 * (t1 - t0) / H: continue
        vals, counts = np.unique(seg % 12, return_counts=True); pc = int(vals[np.argmax(counts)])
        if counts.max() < 0.6 * len(seg) or pc == r: continue
        iv = (pc - r) % 12
        if pc in tones or iv in (10, 11, 2):  # inversion, or a 7th / 9th passing under the chord
            c["symbol"] = f"{sym}/{(NAMES if flat else SHARPS)[pc]}"; n += 1
        else:
            kept += 1
    json.dump(a, open(f"deliver/{song}.woodshed.json", "w"), separators=(",", ":"))
    print(f"{a['title']}: {n} slash chords; {kept} odd bass notes left unwritten")
    print("  ", " ".join(c["symbol"] for c in a["chords"][:24]))
