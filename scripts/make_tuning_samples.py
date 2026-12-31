"""Makes the open strings for the tuning page: python3 scripts/make_tuning_samples.py <folder of downloads> <public/samples>

A note to tune to has to be right and still. The source violin has vibrato, so each of its notes is followed cycle by
cycle and played back at exactly its own pitch (A = 440), then its middle is looped out to 8 seconds. The ukulele's plucks (a nylon guitar) are only moved to pitch. Needs ffmpeg and numpy.
"""
import os, subprocess, sys
import numpy as np

SR = 44100
SRC, OUT = sys.argv[1], sys.argv[2]
NOTES = {'violin-open': ('fd', {'G3': 55, 'D4': 62, 'A4': 69, 'E5': 76}), 'ukulele': ('uk', {'C4': 60, 'E4': 64, 'G4': 67, 'A4': 69})}


def read(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(float)


def phase(x, f0, width):
    """How far the note has run ahead of f0, in radians, sample by sample: its first three partials, the loud ones counting most."""
    low = [partial(x, f0 * h, width) for h in (1, 2, 3)]
    loud = [abs(z).mean() ** 2 for z in low]
    return sum(np.unwrap(np.angle(z)) / h * v for h, z, v in zip((1, 2, 3), low, loud)) / sum(loud)


def partial(x, f0, width):
    k = np.hanning(int(SR * width)); k /= k.sum()
    z = x * np.exp(-2j * np.pi * f0 * np.arange(len(x)) / SR)
    n = 1 << int(np.ceil(np.log2(len(z) + len(k))))
    return np.fft.ifft(np.fft.fft(z, n) * np.fft.fft(k, n))[len(k) // 2:len(k) // 2 + len(z)]


for folder, (pre, notes) in NOTES.items():
    os.makedirs(f'{OUT}/{folder}', exist_ok=True)
    for name, midi in notes.items():
        f0 = 440 * 2 ** ((midi - 69) / 12)
        x = read(f'{SRC}/{pre}-{name}.mp3')
        x = x[max(0, int(np.argmax(abs(x) > 0.02 * abs(x).max())) - 40):]
        t = np.arange(len(x)) / SR
        if folder == 'ukulele':
            a, b = int(.15 * SR), int(1.3 * SR)
            drift = np.polyfit(t[a:b], phase(x, f0, .06)[a:b], 1)[0] / (2 * np.pi)
            y = np.interp(np.arange(0, t[-1] * (f0 + drift) / f0, 1 / SR) * f0 / (f0 + drift), t, x)
            y[-4000:] *= np.linspace(1, 0, 4000)
        else:
            ran = np.maximum.accumulate(t + phase(x, f0, .045) / (2 * np.pi * f0))
            a, b = .2, min(2.6, t[-1] - .3)
            body = np.interp(np.interp(np.arange(ran[int(a * SR)], ran[int(b * SR)], 1 / SR), ran, t), t, x)
            # even out the vibrato's swell, then join whole cycles end to end
            k = np.hanning(int(.12 * SR)); k /= k.sum()
            body = (body / np.sqrt(np.convolve(body ** 2, k, 'same') + 1e-9))[int(.1 * SR):-int(.1 * SR)]
            w = int(.4 * SR)
            hop = round(round((len(body) - w) / SR * f0 - 1) / f0 * SR)
            fade = np.sin(np.linspace(0, np.pi / 2, w)) ** 2
            y = np.zeros(8 * SR + len(body))
            for i, at in enumerate(range(0, 8 * SR, hop)):
                seg = body[:hop + w].copy()
                if i: seg[:w] *= fade
                seg[hop:hop + w] *= 1 - fade
                y[at:at + len(seg)] += seg
            y = y[:8 * SR]
            y[:2600] *= np.linspace(0, 1, 2600)
            y[-SR // 2:] *= np.linspace(1, 0, SR // 2)
        y = y / abs(y).max() * .8
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-b:a', '64k', f'{OUT}/{folder}/{name}.mp3'], input=y.astype(np.float32).tobytes(), check=True)
