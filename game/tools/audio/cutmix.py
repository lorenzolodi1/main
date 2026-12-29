#!/usr/bin/env python3
"""Sound of a filmed Ultimate, after the edit: total silence where a line must stand alone, bass drops under the blows.
cutmix.py film.webm "mute:1.285-2.215 hit:2.83:3.9 blast:4.375:6.54"      (hit/blast: second it lands, second it must be gone). Rewrites the file, picture untouched."""
import subprocess as sp, sys, os, numpy as np
from scipy.signal import butter, sosfiltfilt, sosfilt
SR = 48000; f, spec = sys.argv[1:3]
x = np.frombuffer(sp.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').reshape(-1, 2).astype('f8').copy(); N = len(x); R = np.random.default_rng(8)
bp = lambda y, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), y)
def drop(d, f0, f1, fall, grit, tail):
    """One deep note that falls through the floor. The sub is for headphones; the torn copy above it is what a phone speaker can play."""
    t = np.arange(int(d * SR)) / SR; fr = f1 + (f0 - f1) * np.exp(-t / fall) + 95 * np.exp(-t / .018); ph = 2 * np.pi * np.cumsum(fr) / SR; e = np.minimum(1, t / .002) * np.exp(-t / tail)
    s = np.sin(ph) * e; sub = np.tanh(2.2 * s) * .85; torn = bp(np.tanh(9 * s + 2.5 * np.sin(2 * ph) * e) , 110, 1100) * np.exp(-t / (tail * .75))
    brown = np.cumsum(R.standard_normal(len(t))); brown = bp(brown - brown.mean(), 45, 420); brown /= np.abs(brown).max(); knock = bp(R.standard_normal(len(t)), 300, 4200) * np.exp(-t / .012)
    y = sub + grit * torn + .55 * brown * np.exp(-t / (tail * .6)) + .5 * knock; w = bp(R.standard_normal((len(t), 2)).T, 90, 700).T * np.exp(-t / (tail * .5))[:, None]
    return y[:, None] + .18 * w
def under(d): # for a blast that already speaks for itself: one round note below it, nothing a phone would turn into noise
    t = np.arange(int(d * SR)) / SR; fr = 31 + 34 * np.exp(-t / .3); s = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.clip(t / .03, 0, 1) * np.exp(-t / .55); return np.tanh(1.3 * s)[:, None] * [1, 1]
def lead(y): # the film's own blast, brought forward: louder, and with the crack and the debris out of the mud
    hi = sosfilt(butter(1, 500, 'high', fs=SR, output='sos'), y, axis=0); return y * 1.55 + hi * 1.9
def suck(d): # the air leaves the room just before
    t = np.arange(int(d * SR)) / SR / d; n = bp(R.standard_normal(len(t)), 120, 1500) * t ** 3.5; return (n * .5 + np.sin(2 * np.pi * np.cumsum(40 + 70 * t) / SR) * t ** 3 * .5)[:, None] * [1, 1]
for p in spec.split():
    k, *a = p.split(':')
    if k == 'mute':
        s, e = (int(float(v) * SR) for v in a[0].split('-')); r = int(.006 * SR); x[s:e] = 0; x[s - r:s] *= np.linspace(1, 0, r)[:, None]; m = min(r, N - e); x[e:e + m] *= np.linspace(0, 1, m)[:, None]; continue
    at, end = float(a[0]), min(float(a[1]), N / SR); i, j = int(at * SR), int(end * SR)
    D = drop(end - at, 78, 36, .16, .75, .34) if k == 'hit' else drop(end - at, 92, 27, .5, .9, .85)
    if k == 'blast': D = under(end - at)
    q = min(len(D), int(.12 * SR)); D[-q:] *= np.linspace(1, 0, q)[:, None]; D = D[:N - i]; t = np.arange(len(D)) / SR
    if k == 'blast': f0 = np.clip(t / .015, 0, 1)[:, None]; x[i:i + len(D)] = lead(x[i:i + len(D)]) * f0 + x[i:i + len(D)] * (1 - f0)
    else: x[i:i + len(D)] *= (1 - .55 * np.exp(-t / (.28 if k == 'hit' else .6)))[:, None]   # the film ducks, the floor speaks
    x[i:i + len(D)] += D * (.62 if k == 'hit' else .26)
    u = suck(.1 if k == 'hit' else .3); x[i - len(u):i] += u * (.3 if k == 'hit' else .16)
x = np.tanh(x * 1.05) ; pk = np.abs(x).max(); x *= .92 / pk
o = f + '.tmp.webm'; sp.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'libopus', '-b:a', '144k', o], input=x.astype('<f4').tobytes(), check=True); os.replace(o, f)
w = SR // 10; print(' '.join(f'{i / 10:.1f}:{np.sqrt((x[i * w:i * w + w] ** 2).mean()) * 999:.0f}' for i in range(N // w)))
