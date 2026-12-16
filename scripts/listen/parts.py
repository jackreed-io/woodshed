"""
Per-part transcription from separated stems, added to a .woodshed.json:
  parts.vocals / parts.lead  one line by consensus (CREPE, pYIN, Basic Pitch: a frame counts where 2 of 3 agree)
  parts.bass                 one line by consensus (pYIN and Basic Pitch agree on the pitch class)
  parts.guitar/keys/other    polyphonic (Basic Pitch)
  melody                     = the consensus lead line
  chords                     slash bass where the bass holds a note other than the root
  python3 parts.py Waters_of_March
"""
import json, sys, warnings
warnings.filterwarnings("ignore")
import numpy as np, librosa
from stems_eval import notes_of, mono
from crepe_notes import line_notes

H = 0.02  # grid step, seconds


def pyin_notes(path, fmin, fmax, sr):
    y, _ = librosa.load(path, sr=sr)
    hop = int(sr * 0.01)
    f0, vf, _ = librosa.pyin(y, fmin=fmin, fmax=fmax, sr=sr, frame_length=2048 if sr >= 16000 else 1024, hop_length=hop)
    m = 69 + 12 * np.log2(np.nan_to_num(f0, nan=1) / 440)
    out = []; i = 0
    while i < len(m):
        if not vf[i]: i += 1; continue
        j = i; fr = [m[i]]
        while j < len(m) and vf[j] and abs(m[j] - np.median(fr[-10:])) < 0.7: fr.append(m[j]); j += 1
        if (j - i) * 0.01 >= 0.08: out.append((i * 0.01, j * 0.01, int(round(np.median(fr)))))
        i = max(j, i + 1)
    return out, len(y) / sr


def grid(ns, T):
    g = np.full(int(T / H) + 2, -1)
    for x in ns: g[int(x[0] / H):int(x[1] / H)] = x[2]
    return g


def consensus(lists, T, need=2, exact=True):
    """Per grid step, the note at least `need` methods agree on (exact note, or pitch class with the first method's octave)."""
    gs = [grid(l, T) for l in lists]
    out = np.full_like(gs[0], -1)
    for k in range(len(out)):
        vals = [g[k] for g in gs if g[k] >= 0]
        if len(vals) < need: continue
        keys = vals if exact else [v % 12 for v in vals]
        best = max(set(keys), key=keys.count)
        if keys.count(best) >= need:
            out[k] = next(v for v in vals if (v if exact else v % 12) == best)
    return out


def to_notes(g, min_len=0.09, gap=0.06):
    notes = []; k = 0
    while k < len(g):
        if g[k] < 0: k += 1; continue
        j = k
        while j < len(g) and g[j] == g[k]: j += 1
        notes.append([k * H, j * H, int(g[k])]); k = j
    merged = []
    for n in notes:  # bridge tiny gaps in the same note (consonants, vibrato dips)
        if merged and merged[-1][2] == n[2] and n[0] - merged[-1][1] <= gap: merged[-1][1] = n[1]
        else: merged.append(n)
    return [[round(a, 3), round(b, 3), m] for a, b, m in merged if b - a >= min_len]


def stem_level(path):
    y, _ = librosa.load(path, sr=11025)
    r = librosa.feature.rms(y=y)[0]
    return float(np.mean(r > 0.02))


def main(song):
    d = f"sep/out/htdemucs_6s/{song}"
    a = json.load(open(f"deliver/{song}.woodshed.json"))
    T = a["duration"] + 1
    parts = {}
    # the lead: the voice if it sings enough, else the busiest of the other melodic stems
    lead_stem = "vocals" if stem_level(f"{d}/vocals.wav") >= 0.35 else max(["other", "piano", "guitar"], key=lambda s: stem_level(f"{d}/{s}.wav"))
    lo, hi = (70, 1000) if lead_stem == "vocals" else (100, 1600)
    cr = line_notes(f"{d}/{lead_stem}.wav", lo, hi, model="tiny")
    py, _ = pyin_notes(f"{d}/{lead_stem}.wav", lo, min(hi, 1400), 16000)
    bp = mono(notes_of(f"{d}/{lead_stem}.wav", onset_threshold=0.5, frame_threshold=0.3), 40, 96, lambda n: (n[3], n[1] - n[0]))
    lead = to_notes(consensus([[(x[0], x[1], x[2]) for x in cr], py, [(x[0], x[1], x[2]) for x in bp]], T))
    parts["vocals" if lead_stem == "vocals" else "lead"] = lead
    # bass
    bpy, _ = pyin_notes(f"{d}/bass.wav", 35, 300, 8000)
    bbp = mono(notes_of(f"{d}/bass.wav", onset_threshold=0.4, frame_threshold=0.25, minimum_frequency=30, maximum_frequency=400), 24, 60, lambda n: (-n[2],))
    bass = to_notes(consensus([bpy, [(x[0], x[1], x[2]) for x in bbp]], T, need=2, exact=False))
    parts["bass"] = bass
    # chordal parts
    for s, name in [("guitar", "guitar"), ("piano", "keys"), ("other", "other")]:
        if s == lead_stem or stem_level(f"{d}/{s}.wav") < 0.08: continue
        parts[name] = [[round(x[0], 3), round(x[1], 3), x[2], round(x[3], 2)] for x in notes_of(f"{d}/{s}.wav") if x[1] - x[0] >= 0.07]
    a["parts"] = parts
    a["melody"] = lead
    # slash chords: the bass note held through most of a chord, when it isn't the root
    beats = np.array(a["beats"]); edges = np.concatenate([beats, [beats[-1] + 1]])
    bg = grid([(x[0], x[1], x[2]) for x in bass], T)
    NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]
    SHARPS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
    PCS = {n: i for i, n in enumerate(NAMES)} | {n: i for i, n in enumerate(SHARPS)}
    slashed = 0
    for c in a["chords"]:
        sym = c["symbol"].split("/")[0]
        if sym == "N": continue
        root = sym[:2] if len(sym) > 1 and sym[1] in "#b" else sym[:1]
        t0, t1 = edges[c["startBeat"]], edges[min(c["endBeat"], len(edges) - 1)]
        seg = bg[int(t0 / H):int(t1 / H)]; seg = seg[seg >= 0]
        if len(seg) < 0.5 * (t1 - t0) / H: c["symbol"] = sym; continue
        vals, counts = np.unique(seg % 12, return_counts=True)
        pc = int(vals[np.argmax(counts)])
        if counts.max() >= 0.6 * len(seg) and pc != PCS[root]:
            flat = "b" in root or root in ("F",) or any(k["tonic"] in ("F", "Bb", "Eb", "Ab", "Db", "Gb") or "b" in k["tonic"] for k in a["keys"])
            c["symbol"] = f"{sym}/{(NAMES if flat else SHARPS)[pc]}"; slashed += 1
        else:
            c["symbol"] = sym
    json.dump(a, open(f"deliver/{song}.woodshed.json", "w"), separators=(",", ":"))
    print(f"{a['title']}: lead from {lead_stem} ({len(lead)} notes), bass {len(bass)} notes, " + ", ".join(f"{k} {len(v)}" for k, v in parts.items() if k not in ('vocals', 'lead', 'bass')) + f", {slashed} slash chords of {len(a['chords'])}")


if __name__ == "__main__":
    for s in sys.argv[1:]: main(s)
