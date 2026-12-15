"""Make a test song with known chords (and a key change), analyse it, and score the result per beat."""
import json
import subprocess
import numpy as np
import soundfile as sf

SR = 22050
BPM = 100
BEAT = 60 / BPM
PC = {"C#": 1, "D#": 3, "G#": 8, "A#": 10, "C": 0, "Db": 1, "D": 2, "Eb": 3, "E": 4, "F": 5, "F#": 6, "Gb": 6, "G": 7, "Ab": 8, "A": 9, "Bb": 10, "B": 11}
Q = {"": [0, 4, 7], "m": [0, 3, 7], "7": [0, 4, 7, 10], "maj7": [0, 4, 7, 11], "m7": [0, 3, 7, 10]}
# in C, then up to Eb for the second half: a modulation the key detector should find
PROG = ["C", "Am", "F", "G7", "Dm7", "G7", "Cmaj7", "Cmaj7", "C", "Am", "Dm7", "G7", "C", "F", "G7", "C",
        "Eb", "Cm", "Ab", "Bb7", "Fm7", "Bb7", "Ebmaj7", "Ebmaj7", "Eb", "Cm", "Fm7", "Bb7", "Eb", "Ab", "Bb7", "Eb"]


def parse(sym):
    root = sym[:2] if len(sym) > 1 and sym[1] in "b#" else sym[:1]
    return PC[root], sym[len(root):]


def tone(f, dur, amp):
    t = np.arange(int(dur * SR)) / SR
    env = np.exp(-t * 2.2) * np.minimum(1, t / 0.01)
    w = sum(amp / (h ** 1.4) * np.sin(2 * np.pi * f * h * t) for h in range(1, 7))
    return w * env


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


out = np.zeros(int((len(PROG) * 4 + 2) * BEAT * SR))
rng = np.random.default_rng(1)
for bar, sym in enumerate(PROG):
    r, q = parse(sym)
    for beat in range(4):
        t0 = int((bar * 4 + beat) * BEAT * SR)
        # comping: the chord on beats 1 and 3, a lighter stab on 2 and 4 (some voicings inverted)
        voicing = sorted({60 + ((r + i) % 12) for i in Q[q]})
        if beat % 2:
            voicing = voicing[1:] + [voicing[0] + 12]
        for m in voicing:
            seg = tone(hz(m), BEAT * 1.6, 0.16 if beat % 2 == 0 else 0.1)
            out[t0:t0 + len(seg)] += seg[: len(out) - t0]
        # bass: root on 1, fifth on 3
        bm = 36 + r if beat in (0, 1) else 36 + (r + 7) % 12
        seg = tone(hz(bm), BEAT * 0.95, 0.35)
        out[t0:t0 + len(seg)] += seg[: len(out) - t0]
        # a melody note: a chord tone up high
        mm = 72 + (r + rng.choice(Q[q])) % 12
        seg = tone(hz(mm), BEAT * 0.9, 0.12)
        out[t0:t0 + len(seg)] += seg[: len(out) - t0]
out /= np.abs(out).max() * 1.1
sf.write("wav/_synth.wav", out, SR)
subprocess.run(["python3", "analyze.py", "wav/_synth.wav", "synth", "out/_synth.json"], check=True, capture_output=True)
d = json.load(open("out/_synth.json"))
beats = np.array(d["beats"])
truth = []
for t in beats:
    bar = int((t + BEAT / 2) / (4 * BEAT))
    truth.append(PROG[bar] if bar < len(PROG) else "N")
got = [""] * len(beats)
for c in d["chords"]:
    for i in range(c["startBeat"], c["endBeat"]):
        got[i] = c["symbol"]


def root_q(s):
    if s == "N":
        return (-1, "N")
    r, q = parse(s.replace("#", "#"))
    return r, q


exact = sum(root_q(a) == root_q(b) for a, b in zip(truth, got)) / len(beats)
same_root = sum(root_q(a)[0] == root_q(b)[0] for a, b in zip(truth, got)) / len(beats)
triad = sum(root_q(a)[0] == root_q(b)[0] and (root_q(a)[1].startswith("m") and not root_q(a)[1].startswith("maj")) == (root_q(b)[1].startswith("m") and not root_q(b)[1].startswith("maj")) for a, b in zip(truth, got)) / len(beats)
print(f"tempo found {d['tempo']} (true {BPM}); beats {len(beats)}")
print(f"exact chord {exact:.0%}, right root {same_root:.0%}, right root + major/minor {triad:.0%}")
print("keys:", [(k["tonic"], k["mode"], k["startBeat"], k["endBeat"]) for k in d["keys"]])
print("found:", " ".join(f"{c['symbol']}({c['endBeat'] - c['startBeat']})" for c in d["chords"]))
