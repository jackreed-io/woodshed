"""Compare transcription from the whole mix (current) with transcription from separated stems."""
import json, os, sys, warnings
warnings.filterwarnings("ignore")
import numpy as np, librosa, soundfile as sf
sys.path.insert(0, os.path.dirname(__file__))
from basic_pitch.inference import predict
from basic_pitch import ICASSP_2022_MODEL_PATH
import analyze

MODEL = os.path.join(os.path.dirname(str(ICASSP_2022_MODEL_PATH)), "nmp.onnx")
MAJ = [0, 2, 4, 5, 7, 9, 11]; MIN = [0, 2, 3, 5, 7, 8, 10, 11]
PC = {n: i for i, n in enumerate(analyze.NAMES_SHARP)} | {n: i for i, n in enumerate(analyze.NAMES_FLAT)}


def notes_of(path, **kw):
    _, _, ev = predict(path, MODEL, **kw)
    return sorted([(float(a), float(b), int(m), float(v)) for a, b, m, v, _ in ev], key=lambda n: n[0])


def mono(notes, lo, hi, pick):
    """One line: per onset cluster the loudest (or lowest) note in range; a new note cuts the last one off."""
    c = [n for n in notes if lo <= n[2] <= hi and n[1] - n[0] >= 0.08]
    out = []; i = 0
    while i < len(c):
        j = i
        while j < len(c) and c[j][0] - c[i][0] < 0.07: j += 1
        best = max(c[i:j], key=pick)
        if out and best[0] < out[-1][1]: out[-1] = (out[-1][0], max(out[-1][0] + 0.05, best[0]), out[-1][2], out[-1][3])
        out.append(best); i = j
    return out


def chord_pcs(sym):
    if sym == "N": return None
    root = sym[:2] if len(sym) > 1 and sym[1] in "#b" else sym[:1]
    suf = sym[len(root):]
    iv = dict(analyze.QUALITIES).get(suf, [0, 4, 7])
    r = PC[root]
    return r, {(r + i) % 12 for i in iv}


def at(spans, beats, t):
    b = np.searchsorted(beats, t, side="right") - 1
    for s in spans:
        if s["startBeat"] <= b < s["endBeat"]: return s
    return None


def melody_stats(mel, a):
    beats = np.array(a["beats"]); tot = 0; in_key = 0; in_chord = 0
    for t0, t1, m, *_ in mel:
        d = t1 - t0; tot += d
        k = at(a["keys"], beats, t0)
        if k:
            scale = {(PC[k["tonic"]] + x) % 12 for x in (MIN if k["mode"] == "minor" else MAJ)}
            in_key += d * (m % 12 in scale)
        c = at(a["chords"], beats, t0)
        cp = chord_pcs(c["symbol"]) if c else None
        if cp: in_chord += d * (m % 12 in cp[1])
    steps = np.abs(np.diff([n[2] for n in mel]))
    return dict(notes=len(mel), in_key=in_key / tot, chord_tone=in_chord / tot, avg_step=float(steps.mean()), leaps_over_octave=float((steps > 12).mean()))


def bass_root(bass, a):
    beats = np.array(a["beats"]); hit = tone = n = 0
    for c in a["chords"]:
        cp = chord_pcs(c["symbol"])
        if not cp or c["startBeat"] >= len(beats): continue
        t = beats[c["startBeat"]]
        sounding = [x for x in bass if x[0] <= t + 0.12 and x[1] > t + 0.02]
        if not sounding: continue
        low = min(sounding, key=lambda x: x[2])[2] % 12
        n += 1; hit += low == cp[0]; tone += low in cp[1]
    return dict(changes=n, root=hit / max(1, n), chord_tone=tone / max(1, n))


def fit(chords, notes, beats):
    edges = np.concatenate([beats, [beats[-1] + 1]]); tot = good = 0
    for c in chords:
        cp = chord_pcs(c["symbol"])
        if not cp: continue
        t0, t1 = edges[c["startBeat"]], edges[min(c["endBeat"], len(edges) - 1)]
        for a0, a1, m, v in notes:
            ov = min(a1, t1) - max(a0, t0)
            if ov > 0: tot += ov * v; good += ov * v * (m % 12 in cp[1])
    return good / max(tot, 1e-9)


def main():
  for song in sys.argv[1:]:
      d = f"sep/out/htdemucs_6s/{song}"
      old = json.load(open(f"out/{song}.json"))
      print(f"\n=== {old['title']} ===")
      for s in ["vocals", "piano", "guitar", "bass", "drums", "other"]:
          y, sr = librosa.load(f"{d}/{s}.wav", sr=22050, mono=True)
          r = librosa.feature.rms(y=y)[0]
          print(f"  stem {s:7s} {20*np.log10(np.sqrt(np.mean(y**2))+1e-9):6.1f} dB, sounding {np.mean(r > 0.02):4.0%}")
      # a harmony mix: everything but voice and drums
      ys = [librosa.load(f"{d}/{s}.wav", sr=22050, mono=True)[0] for s in ["bass", "guitar", "piano", "other"]]
      sf.write(f"{d}/_harmony.wav", np.sum(ys, axis=0), 22050)
      new = analyze.analyse(f"{d}/_harmony.wav", old["title"])
      harm_notes = notes_of(f"{d}/_harmony.wav")
      beats_o = np.array(old["beats"]); beats_n = np.array(new["beats"])
      print(f"  chords fit the band's notes:     mix {fit(old['chords'], harm_notes, beats_o):.0%}   →   stems {fit(new['chords'], harm_notes, beats_n):.0%}")
      vox = notes_of(f"{d}/vocals.wav", onset_threshold=0.5, frame_threshold=0.3)
      vmel = mono(vox, 45, 84, lambda n: (n[3], n[1] - n[0]))
      lead = vmel
      if len(vmel) < 40:  # instrumental: the lead is the top of piano/other
          pno = notes_of(f"{d}/piano.wav") + notes_of(f"{d}/other.wav")
          lead = mono(sorted(pno), 55, 96, lambda n: (n[2], n[3]))
      om = melody_stats(old["melody"], old); nm = melody_stats(lead, old)
      print(f"  melody notes:      mix {om['notes']}   →   stems {nm['notes']}")
      print(f"  melody in the key: mix {om['in_key']:.0%}   →   stems {nm['in_key']:.0%}")
      print(f"  melody on chord tones: mix {om['chord_tone']:.0%}   →   stems {nm['chord_tone']:.0%}")
      print(f"  average step (semitones): mix {om['avg_step']:.1f}   →   stems {nm['avg_step']:.1f}   (real melodies: about 2–3)")
      print(f"  leaps over an octave:     mix {om['leaps_over_octave']:.0%}   →   stems {nm['leaps_over_octave']:.0%}")
      mix_bass = mono([n for n in old["notes"]], 24, 55, lambda n: (-n[2],))
      stem_bass = mono(notes_of(f"{d}/bass.wav"), 24, 60, lambda n: (n[3],))
      ob = bass_root(mix_bass, old); nb = bass_root(stem_bass, old)
      print(f"  bass on the chord root at changes: mix {ob['root']:.0%}   →   stems {nb['root']:.0%}  (on a chord tone: {ob['chord_tone']:.0%} → {nb['chord_tone']:.0%})")
      json.dump({"chords": new["chords"], "keys": new["keys"], "beats": new["beats"], "firstDownbeat": new["firstDownbeat"], "melody": [[round(a, 3), round(b, 3), m] for a, b, m, _ in lead], "bass": [[round(a, 3), round(b, 3), m] for a, b, m, _ in stem_bass]}, open(f"sep/{song}.stems.json", "w"))


if __name__ == "__main__":
    main()
