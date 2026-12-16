"""A single line of notes (voice, bass, a horn) from a separated stem: CREPE pitch tracking, then notes."""
import numpy as np, torch, torchcrepe, librosa

torch.set_num_threads(2)


def line_notes(path, fmin, fmax, model="full", min_len=0.09, conf=0.5):
    y, _ = librosa.load(path, sr=16000, mono=True)
    hop = 160  # 10 ms
    audio = torch.tensor(y)[None]
    f0, per = torchcrepe.predict(audio, 16000, hop, fmin, fmax, model, return_periodicity=True, batch_size=1024, device="cpu", decoder=torchcrepe.decode.viterbi)
    per = torchcrepe.filter.median(per, 3)
    f0 = torchcrepe.filter.mean(f0, 3)
    f0 = f0[0].numpy(); per = per[0].numpy()
    rms = librosa.feature.rms(y=y, frame_length=1024, hop_length=hop)[0][: len(f0)]
    loud = rms > max(0.01, np.percentile(rms, 30) * 0.5)
    voiced = (per > conf) & loud[: len(per)]
    midi = 69 + 12 * np.log2(np.maximum(f0, 1) / 440)
    notes = []
    i, n = 0, len(midi)
    while i < n:
        if not voiced[i]:
            i += 1
            continue
        start = i
        pitch = midi[i]
        frames = [midi[i]]
        j = i + 1
        away = 0
        while j < n and voiced[j]:
            if abs(midi[j] - pitch) > 0.7:
                away += 1
                if away >= 6:  # held a new pitch for 60 ms: a new note starts where it began
                    j -= away - 1
                    break
            else:
                away = 0
                frames.append(midi[j])
                pitch = float(np.median(frames[-15:]))
            j += 1
        end = j
        if (end - start) * 0.01 >= min_len:
            notes.append((start * 0.01, end * 0.01, int(round(np.median(frames))), float(np.mean(per[start:end]))))
        i = max(end, i + 1)
    return notes
