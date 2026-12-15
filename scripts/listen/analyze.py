"""
Woodshed listen analysis: an audio file -> beats, bars, chords, keys, notes, melody (one JSON).

  python3 analyze.py song.wav "Title" out.json

Chords: beat-synchronous chroma (harmonic part) plus a bass chroma, scored against chord
templates, then a Viterbi pass that makes changing chord cost something (and cheaper on a
bar line). Keys: Krumhansl-Kessler profiles over a sliding window, smoothed the same way, so
a modulation shows as a new key section rather than flicker. Notes: Basic Pitch (polyphonic).
Melody: the top line of the notes, cleaned up (a guess; best on piano and clear leads).
"""
import json
import os
import sys
import warnings

warnings.filterwarnings("ignore")
import numpy as np
import librosa

NAMES_SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
NAMES_FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]

# chord qualities: suffix, intervals, weight per interval
QUALITIES = [
    ("", [0, 4, 7]),
    ("m", [0, 3, 7]),
    ("7", [0, 4, 7, 10]),
    ("maj7", [0, 4, 7, 11]),
    ("m7", [0, 3, 7, 10]),
    ("dim", [0, 3, 6]),
    ("m7b5", [0, 3, 6, 10]),
    ("sus4", [0, 5, 7]),
    ("6", [0, 4, 7, 9]),
    ("m6", [0, 3, 7, 9]),
]
# a slight preference for plain triads and common sevenths, so a seventh must earn its place
PRIOR = {"": 0.03, "m": 0.03, "7": 0.0, "maj7": 0.0, "m7": 0.01, "dim": -0.05, "m7b5": -0.04, "sus4": -0.05, "6": -0.04, "m6": -0.05}


def templates():
    out = []
    for root in range(12):
        for suf, iv in QUALITIES:
            t = np.zeros(12)
            for k, i in enumerate(iv):
                t[(root + i) % 12] = 1.0 if k < 3 else 0.8
            t /= np.linalg.norm(t)
            out.append((root, suf, t))
    return out


KK_MAJOR = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
KK_MINOR = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])


def viterbi(scores, stay, change, bonus_at=None):
    """scores: frames x states (log-ish, higher is better). Returns best state per frame."""
    n, s = scores.shape
    dp = scores[0].copy()
    back = np.zeros((n, s), dtype=int)
    for t in range(1, n):
        cost_change = change - (bonus_at[t] if bonus_at is not None else 0.0)
        best_prev = int(np.argmax(dp))
        stay_v = dp + stay
        move_v = dp[best_prev] + cost_change
        choose_move = move_v > stay_v
        back[t] = np.where(choose_move, best_prev, np.arange(s))
        dp = np.where(choose_move, move_v, stay_v) + scores[t]
    path = np.zeros(n, dtype=int)
    path[-1] = int(np.argmax(dp))
    for t in range(n - 1, 0, -1):
        path[t - 1] = back[t, path[t]]
    return path


def analyse(path, title):
    y, sr = librosa.load(path, sr=22050, mono=True)
    dur = len(y) / sr
    y_h = librosa.effects.harmonic(y, margin=3)

    # ── beats ────────────────────────────────────────────────────────────
    tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr, trim=False)
    tempo = float(np.atleast_1d(tempo)[0])
    beats = librosa.frames_to_time(beat_frames, sr=sr)
    if len(beats) < 8:
        raise SystemExit("too few beats")

    hop = 512
    C = np.abs(librosa.cqt(y_h, sr=sr, hop_length=hop, fmin=librosa.note_to_hz("C1"), n_bins=84, bins_per_octave=12))
    chroma = librosa.feature.chroma_cqt(C=C, sr=sr, hop_length=hop)
    # bass: the low two octaves only, folded to pitch classes
    low = C[12:36]  # C2..B3
    bass = np.zeros((12, low.shape[1]))
    for i in range(low.shape[0]):
        bass[i % 12] += low[i]
    bframes = librosa.time_to_frames(beats, sr=sr, hop_length=hop)
    bframes = np.concatenate([bframes, [chroma.shape[1]]])
    def sync(M):
        return np.stack([np.median(M[:, a:max(a + 1, b)], axis=1) for a, b in zip(bframes[:-1], bframes[1:])], axis=1)
    bc = sync(chroma)  # 12 x beats
    bb = sync(bass)
    nb = bc.shape[1]

    # ── notes (Basic Pitch) ──────────────────────────────────────────────
    from basic_pitch.inference import predict
    from basic_pitch import ICASSP_2022_MODEL_PATH
    model = os.path.join(os.path.dirname(str(ICASSP_2022_MODEL_PATH)), "nmp.onnx")
    _, _, events = predict(path, model, onset_threshold=0.55, frame_threshold=0.32, minimum_note_length=90)
    notes = sorted([(float(a), float(b), int(m), float(v)) for a, b, m, v, _ in events if b - a >= 0.07], key=lambda n: (n[0], n[2]))

    # chroma from the transcribed notes too: what was played, per beat, weighted by loudness and time
    edges = np.concatenate([beats, [dur]])
    nc = np.zeros((12, nb))
    nbass = np.zeros((12, nb))
    for a, b, m, v in notes:
        i0 = max(0, int(np.searchsorted(edges, a, side="right")) - 1)
        i1 = min(nb - 1, int(np.searchsorted(edges, b, side="left")) - 1)
        for i in range(i0, i1 + 1):
            ov = min(b, edges[i + 1]) - max(a, edges[i])
            if ov > 0:
                nc[m % 12, i] += ov * v
                if m < 55:
                    nbass[m % 12, i] += ov * v * (1.5 if m < 48 else 1.0)
    bc = 0.5 * bc / (bc.max(axis=0, keepdims=True) + 1e-9) + 0.5 * nc / (nc.max(axis=0, keepdims=True) + 1e-9)
    bb = 0.5 * bb / (bb.max(axis=0, keepdims=True) + 1e-9) + 0.5 * nbass / (nbass.max(axis=0, keepdims=True) + 1e-9)

    # ── where bars start (assume 4 beats a bar): the phase where harmony changes most ──
    novelty = np.r_[0, np.linalg.norm(np.diff(bc / (bc.max(axis=0, keepdims=True) + 1e-9), axis=1), axis=0)]
    phase = int(np.argmax([novelty[p::4].mean() for p in range(4)]))

    # ── keys ─────────────────────────────────────────────────────────────
    win = 32
    K = np.zeros((nb, 24))
    prof = [np.roll(KK_MAJOR, k) for k in range(12)] + [np.roll(KK_MINOR, k) for k in range(12)]
    prof = [(p - p.mean()) / p.std() for p in prof]
    for i in range(nb):
        a, b = max(0, i - win // 2), min(nb, i + win // 2)
        v = bc[:, a:b].sum(axis=1)
        v = (v - v.mean()) / (v.std() + 1e-9)
        K[i] = [np.dot(v, p) / 12 for p in prof]
    kpath = viterbi(K * 3.0, stay=0.0, change=-14.0)

    def key_name(k):
        tonic = k % 12
        minor = k >= 12
        flat_keys = {5, 10, 3, 8, 1, 6} if not minor else {2, 7, 0, 5, 10, 3}
        names = NAMES_FLAT if tonic in flat_keys else NAMES_SHARP
        return names[tonic], ("minor" if minor else "major"), flat_keys

    keys = []
    for i, k in enumerate(kpath):
        if keys and keys[-1]["k"] == k:
            keys[-1]["endBeat"] = i + 1
        else:
            keys.append({"k": int(k), "startBeat": i, "endBeat": i + 1})
    # drop key sections shorter than two bars (merge into the one before)
    merged = []
    for s in keys:
        if merged and s["endBeat"] - s["startBeat"] < 16:
            merged[-1]["endBeat"] = s["endBeat"]
        elif merged and merged[-1]["k"] == s["k"]:
            merged[-1]["endBeat"] = s["endBeat"]
        else:
            merged.append(dict(s))
    keys = merged
    key_at = np.zeros(nb, dtype=int)
    for s in keys:
        key_at[s["startBeat"]:s["endBeat"]] = s["k"]

    # ── chords ───────────────────────────────────────────────────────────
    T = templates()
    norm = bc / (np.linalg.norm(bc, axis=0, keepdims=True) + 1e-9)
    bnorm = bb / (bb.max(axis=0, keepdims=True) + 1e-9)
    energy = bc.sum(axis=0)
    quiet = energy < np.percentile(energy, 8) * 0.6
    # chords that belong to the key get a small edge (overtones otherwise invent sevenths, e.g. G7 -> Gmaj7)
    MAJ = [0, 2, 4, 5, 7, 9, 11]
    MIN = [0, 2, 3, 5, 7, 8, 10, 11]
    fit_key = np.zeros((nb, len(T)))
    for i in range(nb):
        kk = key_at[i]
        scale = {(kk % 12 + x) % 12 for x in (MIN if kk >= 12 else MAJ)}
        for k, (root, suf, t) in enumerate(T):
            out = sum(1 for p in np.nonzero(t)[0] if p not in scale)
            fit_key[i, k] = 0.06 if out == 0 else -0.035 * out
    S = np.zeros((nb, len(T) + 1))
    for k, (root, suf, t) in enumerate(T):
        tones = np.nonzero(t)[0]
        others = [p for p in range(12) if p not in tones]
        # the bass: best on the root, fine on another chord tone, wrong outside the chord
        bass_fit = 0.12 * bnorm[root] + 0.06 * bnorm[tones].max(axis=0) - 0.12 * bnorm[others].max(axis=0)
        S[:, k] = t @ norm + bass_fit + PRIOR[suf] + fit_key[:, k]
    S[:, -1] = np.where(quiet, 1.0, 0.35)  # "no chord"
    # first pass with no bar lines: where do chords change? Bars start on the beat (mod 4) where most changes fall.
    rough = viterbi(S * 4.0, stay=0.0, change=-1.1)
    changes = np.r_[False, rough[1:] != rough[:-1]]
    counts = [changes[p::4].sum() + 0.5 * changes[(p + 2) % 4::4].sum() for p in range(4)]
    if max(counts) >= 3:
        phase = int(np.argmax(counts))
    on_bar = np.array([((i - phase) % 4 == 0) * 0.10 + ((i - phase) % 2 == 0) * 0.04 for i in range(nb)])
    states = viterbi(S * 4.0, stay=0.0, change=-0.9, bonus_at=on_bar * 4.0)

    def spell(pc, k):
        tonic, mode, flats = key_name(k)
        names = NAMES_FLAT if (k % 12) in flats else NAMES_SHARP
        return names[pc]

    tone_sets = {f"{r}:{suf}": {(r + i) % 12 for i in iv} for r in range(12) for suf, iv in QUALITIES}
    fit = np.zeros(nb)
    for i, st in enumerate(states):
        if st < len(T):
            r0, suf, _ = T[st]
            tot = nc[:, i].sum()
            fit[i] = sum(nc[p, i] for p in tone_sets[f"{r0}:{suf}"]) / tot if tot > 0 else 0.5
    chords = []
    for i, st in enumerate(states):
        if st == len(T):
            sym = "N"
        else:
            root, suf, _ = T[st]
            sym = spell(root, key_at[i]) + suf
        if chords and chords[-1]["symbol"] == sym:
            chords[-1]["endBeat"] = i + 1
            chords[-1]["_fit"].append(fit[i])
        else:
            chords.append({"symbol": sym, "startBeat": i, "endBeat": i + 1, "_fit": [fit[i]]})
    for c in chords:
        c["fit"] = round(float(np.mean(c.pop("_fit"))), 2)

    # ── melody: the top line, as a guess ─────────────────────────────────
    # for each onset cluster take the highest reasonably loud note in a singing range, then drop
    # short isolated blips and big jumps that return at once
    cand = [n for n in notes if 55 <= n[2] <= 88 and n[3] >= 0.35]
    mel = []
    i = 0
    while i < len(cand):
        j = i
        while j < len(cand) and cand[j][0] - cand[i][0] < 0.06:
            j += 1
        top = max(cand[i:j], key=lambda n: (n[2], n[3]))
        if mel and top[0] < mel[-1][1]:
            # a new note cuts off the one before
            mel[-1] = (mel[-1][0], max(mel[-1][0] + 0.05, top[0]), mel[-1][2], mel[-1][3])
        mel.append(top)
        i = j
    clean = []
    for k, n in enumerate(mel):
        prev = clean[-1] if clean else None
        nxt = mel[k + 1] if k + 1 < len(mel) else None
        if prev and nxt and abs(n[2] - prev[2]) >= 9 and abs(nxt[2] - prev[2]) <= 2 and n[1] - n[0] < 0.25:
            continue
        clean.append(n)

    first_down = phase
    def r(x, d=3):
        return round(float(x), d)
    keys_out = []
    for s in keys:
        tonic, mode, _ = key_name(s["k"])
        keys_out.append({"tonic": tonic, "mode": mode, "startBeat": s["startBeat"], "endBeat": s["endBeat"]})
    return {
        "woodshedListen": 1,
        "title": title,
        "duration": r(dur, 2),
        "tempo": r(tempo, 1),
        "beatsPerBar": 4,
        "firstDownbeat": first_down,
        "beats": [r(b) for b in beats],
        "chords": chords,
        "keys": keys_out,
        "notes": [[r(a), r(b), m, round(v, 2)] for a, b, m, v in notes],
        "melody": [[r(a), r(b), m] for a, b, m, _ in clean],
    }


if __name__ == "__main__":
    src, title, dst = sys.argv[1], sys.argv[2], sys.argv[3]
    data = analyse(src, title)
    with open(dst, "w") as f:
        json.dump(data, f, separators=(",", ":"))
    ch = [c for c in data["chords"]]
    print(f"{title}: {data['duration']}s, {data['tempo']} bpm, {len(data['beats'])} beats, {len(ch)} chord changes, "
          f"keys {[k['tonic'] + ' ' + k['mode'] for k in data['keys']]}, {len(data['notes'])} notes, {len(data['melody'])} melody notes")
