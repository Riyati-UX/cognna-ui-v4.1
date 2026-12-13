"""Light, uplifting lo-fi bed synthesized from scratch (no samples, no licensing).
usage: python3 music.py <seconds> <out.wav>
92 bpm, F major: Fmaj7 – Am7 – Dm7 – Bbmaj7 (+ C6sus turnaround).
Layers: warm pad, electric-piano arpeggio, sub bass, soft kick, brushed hats, reverb send.
"""
import sys
import numpy as np
from scipy.signal import lfilter, butter
import wave

SR = 44100
dur = float(sys.argv[1]) if len(sys.argv) > 1 else 240
out = sys.argv[2] if len(sys.argv) > 2 else 'music.wav'
BPM = 92
beat = 60 / BPM
bar = 4 * beat
N = int(SR * (dur + 4))
L = np.zeros(N)
R = np.zeros(N)
rng = np.random.default_rng(7)


def midi(n):
    return 440 * 2 ** ((n - 69) / 12)


# chord voicings (midi)
prog = [
    [53, 57, 60, 64],  # Fmaj7
    [57, 60, 64, 67],  # Am7
    [50, 57, 60, 65],  # Dm7
    [46, 53, 57, 62],  # Bbmaj7
    [53, 57, 60, 64],  # Fmaj7
    [57, 60, 64, 67],  # Am7
    [50, 57, 60, 65],  # Dm7
    [48, 53, 55, 62],  # Csus/G turnaround
]
roots = [41, 45, 38, 46, 41, 45, 38, 36]


def add(buf_l, buf_r, start, sig, pan=0.0, gain=1.0):
    i = max(0, int(start * SR))
    if i >= N:
        return
    sig = sig[: N - i] * gain
    buf_l[i: i + len(sig)] += sig * np.sqrt(0.5 * (1 - pan))
    buf_r[i: i + len(sig)] += sig * np.sqrt(0.5 * (1 + pan))


def pad(notes, length):
    t = np.arange(int(length * SR)) / SR
    s = np.zeros_like(t)
    for n in notes:
        f = midi(n)
        for det in (-0.004, 0.004):
            ff = f * (1 + det)
            for h in range(1, 6):
                s += np.sin(2 * np.pi * ff * h * t + rng.random() * 6) / (h ** 1.6)
    att, rel = 0.9, 1.2
    env = np.minimum(1, t / att) * np.minimum(1, np.maximum(0, (length - t) / rel))
    b, a = butter(2, 1400 / (SR / 2))
    return lfilter(b, a, s * env) * 0.018


def epiano(n, length=1.6):
    t = np.arange(int(length * SR)) / SR
    f = midi(n)
    s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 6) + 0.12 * np.sin(2 * np.pi * 3 * f * t) * np.exp(-t * 9)
    env = np.exp(-t * 2.6) * np.minimum(1, t / 0.004)
    return s * env * 0.07


def bass(n, length):
    t = np.arange(int(length * SR)) / SR
    f = midi(n)
    s = np.sin(2 * np.pi * f * t) + 0.2 * np.sin(2 * np.pi * 2 * f * t)
    env = np.exp(-t * 1.4) * np.minimum(1, t / 0.01) * np.minimum(1, np.maximum(0, (length - t) / 0.08))
    return s * env * 0.11


def kick():
    t = np.arange(int(0.45 * SR)) / SR
    f = 50 + 70 * np.exp(-t * 30)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 9) * 0.14


def hat(open_=False):
    t = np.arange(int((0.18 if open_ else 0.06) * SR)) / SR
    s = rng.standard_normal(len(t))
    b, a = butter(2, 7000 / (SR / 2), 'high')
    return lfilter(b, a, s) * np.exp(-t * (18 if open_ else 60)) * 0.022


arp_pattern = [0, 1, 2, 3, 2, 1, 3, 2]
nbars = int(dur / bar) + 2
K = kick()
for bi in range(nbars):
    t0 = bi * bar
    ch = prog[bi % len(prog)]
    section = 'intro' if bi < 4 else ('break' if (bi // 8) % 4 == 3 else 'full')
    add(L, R, t0, pad(ch, bar + 0.6), 0, 1.0)
    # arpeggio (8ths), up an octave
    for k in range(8):
        if section == 'intro' and k % 2:
            continue
        n = ch[arp_pattern[(k + bi) % 8]] + 12
        add(L, R, t0 + k * beat / 2 + rng.normal(0, 0.004), epiano(n), pan=(-0.45 if k % 2 else 0.45), gain=0.9 if k % 4 == 0 else 0.7)
    if section != 'intro':
        add(L, R, t0, bass(roots[bi % len(roots)], beat * 2.5))
        add(L, R, t0 + beat * 2.5, bass(roots[bi % len(roots)] + 7, beat * 1.4), gain=0.7)
    if section == 'full':
        for k in (0, 2):
            add(L, R, t0 + k * beat, K)
        add(L, R, t0 + 3.5 * beat, K, gain=0.45)
        for k in range(8):
            add(L, R, t0 + k * beat / 2 + beat / 4 * (k % 2) * 0.12, hat(k == 7), pan=0.3, gain=1.0 if k % 2 else 0.6)

# reverb send (Schroeder)
def reverb(x):
    y = np.zeros_like(x)
    for d, g in ((1557, .84), (1617, .83), (1491, .85), (1422, .86)):
        a = np.zeros(d + 1); a[0] = 1; a[d] = -g
        y += lfilter([1], a, x)
    for d, g in ((225, .5), (556, .5)):
        b = np.zeros(d + 1); b[0] = -g; b[d] = 1
        a = np.zeros(d + 1); a[0] = 1; a[d] = -g
        y = lfilter(b, a, y)
    return y * 0.25

L = L + reverb(L) * 0.5
R = R + reverb(R[::-1])[::-1] * 0 + reverb(R) * 0.5

L, R = L[: int(dur * SR)], R[: int(dur * SR)]
# fades
fi, fo = int(2.5 * SR), int(5 * SR)
env = np.ones(len(L)); env[:fi] = np.linspace(0, 1, fi); env[-fo:] = np.linspace(1, 0, fo) ** 1.5
L *= env; R *= env
peak = max(np.abs(L).max(), np.abs(R).max())
L, R = L / peak * 0.8, R / peak * 0.8
pcm = (np.stack([L, R], 1) * 32767).astype(np.int16)
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('wrote', out, dur, 's')
