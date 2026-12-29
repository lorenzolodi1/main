#!/usr/bin/env python3
"""The page behind the signature: first frame of a filmed Ultimate as a filthy photocopy. grunge.py packs/cut/rigo.webm  ->  rigo.copy.webp, and rigo.first.webp: the same frame untouched, which waits in colour underneath"""
import subprocess as sp, sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, zoom
f = sys.argv[1]; W, H = 720, 1280; R = np.random.default_rng(5); s = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
g = np.frombuffer(sp.run(['ffmpeg', '-v', 'error', '-i', f, '-vf', f'scale={W}:{H}:flags=lanczos,format=gray', '-frames:v', '1', '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout, 'u1').reshape(H, W).astype('f4') / 255
Y, X = np.mgrid[:H, :W]; n = lambda k: (lambda a: (a - a.min()) / np.ptp(a))(zoom(R.random((H // k + 3, W // k + 3)), k, order=3)[:H, :W])
c = np.clip((g - .5) * 1.35 + .5 + (g - G(g, 5)) * 1.6, 0, 1); c = s(.06, .88, c)                                   # hard copy: local contrast, then an S curve
c *= .58 + .42 * s(.2, .75, .6 * n(90) + .4 * n(23))                                                                # toner that did not take everywhere
a = np.deg2rad(28); u, v = (X * np.cos(a) + Y * np.sin(a)) / 5.2 * np.pi, (Y * np.cos(a) - X * np.sin(a)) / 5.2 * np.pi; dot = (np.sin(u) * np.sin(v) + 1) / 2
mid = np.exp(-((c - .5) / .26) ** 2); c = c * (1 - .5 * mid) + (c > dot * .8 + .1) * .5 * mid                         # screen dots in the mid tones only
c += R.normal(0, .085, (H, W)) + G(R.normal(0, 1, (H, W)), 1.1) * .16                                                # grain, two sizes
d = G(R.random((H, W)), 1.3); c = np.where(d > np.quantile(d, .9965), c + .5, c); d = G(R.random((H, W)), 1.9); c = np.where(d > np.quantile(d, .996), c * .15, c)   # dust and specks
for _ in range(26):                                                                                                  # scratches along the feed of the machine
    x0 = R.uniform(0, W); y0, l = R.uniform(-200, H), R.uniform(80, 700); q = x0 + (Y - y0) * R.uniform(-.03, .03) + 1.5 * np.sin(Y / R.uniform(30, 90)); m = (np.abs(X - q) < R.uniform(.4, 1.1)) & (Y > y0) & (Y < y0 + l) & (R.random((H, W)) > .35); c = np.where(m, np.clip(c + R.choice([.34, .22, -.5]), 0, 1), c)
for _ in range(4): y0 = int(R.uniform(0, H)); h = int(R.uniform(8, 46)); c[y0:y0 + h] *= R.uniform(.72, .9)           # drum bands
light = np.exp(-(((X / W - .5) / .5) ** 2 + ((Y / H - .47) / .3) ** 2)); c = np.clip(c, 0, 1) * (.2 + .5 * light); e = np.minimum(np.minimum(X, W - X), np.minimum(Y, H - Y)) / 34 + n(9) * .9 + n(31) * .9 - 1.05
c *= .22 + .78 * s(0, .28, e); o = f.rsplit('.', 1)[0] + '.copy.webp'; Image.fromarray((np.clip(c + .025, 0, 1)[..., None] * [255, 249, 242]).astype('u1')).save(o, quality=58, method=6)
p = f.rsplit('.', 1)[0] + '.first.webp'; sp.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-vf', 'scale=in_color_matrix=bt709,format=rgb24', '-frames:v', '1', '-c:v', 'libwebp', '-quality', '82', p], check=True)
import os; print(p, os.path.getsize(p) // 1024, 'KB,', o, os.path.getsize(o) // 1024, 'KB')
