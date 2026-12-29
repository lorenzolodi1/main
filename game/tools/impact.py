#!/usr/bin/env python3
"""Paints anime impact frames over a film, on the frames where a blow lands. The sound is left alone.
tools/impact.py in.mp4 out.mp4 "112:hit:.54,.47 173:blast:.5,.80"      (frame:kind:centre of the blow, 0..1) [height of the ground]"""
import multiprocessing as mp, subprocess as sp, sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, zoom
W, H = 720, 1280   # drawing space; the film keeps its own size
BONE, INK, RED = (np.array(c, 'f4') for c in ([246, 242, 233], [11, 9, 13], [226, 40, 34]))
src, out, spec = sys.argv[1:4]
OW, OH = map(int, sp.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', src], capture_output=True, text=True, check=True).stdout.split(',')[:2])
raw = sp.run(['ffmpeg', '-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True, check=True).stdout
F = np.frombuffer(raw, 'u1').reshape(-1, OH, OW, 3)
S = 2; y, x = np.mgrid[0:H * S, 0:W * S].astype('f4') / S
def rays(cx, cy, n, seed, r0, thick, wob=.5):
    """Brush strokes that shoot out of the blow: sharp near the centre, fat and ragged at the border."""
    r = np.random.default_rng(seed); dx, dy = x - cx * W, y - cy * H; d = np.hypot(dx, dy) + 1e-3; a = np.arctan2(dy, dx); m = np.zeros_like(d, bool)
    grain = zoom(r.normal(size=(40, 24)).astype('f4'), (H * S / 40, W * S / 24), order=1)[:H * S, :W * S]
    for t in np.sort(r.uniform(-np.pi, np.pi, n)):
        k = r.pareto(1.6) + .25; w = min(thick * k, thick * 5); s = r0 * r.uniform(.55, 1.9); da = np.abs((a - t + np.pi) % (2 * np.pi) - np.pi)
        m |= (da * d < w * np.clip((d - s) / 330, 0, 2.4) * (1 + wob * .22 * grain)) & (d > s)
    return m
def star(cx, cy, n, seed, r0, r1):
    r = np.random.default_rng(seed); a = np.arctan2(y - cy * H, x - cx * W); d = np.hypot(x - cx * W, y - cy * H); p = np.sort(r.uniform(-np.pi, np.pi, n)); R = np.full_like(d, r0)
    for t in p:
        l = r0 + (r1 - r0) * r.random() ** 1.8; da = np.abs((a - t + np.pi) % (2 * np.pi) - np.pi); R = np.maximum(R, r0 + (l - r0) * np.clip(1 - da / r.uniform(.05, .13), 0, 1) ** 1.7)
    return d < R
def drops(cx, cy, n, seed, lo, hi):
    r = np.random.default_rng(seed); m = np.zeros_like(x, bool)
    for _ in range(n):
        t, d = r.uniform(-np.pi, np.pi), r.uniform(lo, hi); px, py = cx * W + d * np.cos(t), cy * H + d * np.sin(t); s = min(r.pareto(2) * 5 + 2.5, 20); u, v = (x - px) * np.cos(t) + (y - py) * np.sin(t), -(x - px) * np.sin(t) + (y - py) * np.cos(t); m |= (u / (s * 2.6)) ** 2 + (v / s) ** 2 < 1
    return m
fit = lambda f: np.asarray(Image.fromarray(f).resize((W * S, H * S), Image.BICUBIC)).astype('f4')
def paint(base, *layers):
    im = np.broadcast_to(base, (H * S, W * S, 3)).copy()
    for m, c in layers: im[m] = c
    return np.asarray(Image.fromarray(im.clip(0, 255).astype('u1')).resize((OW, OH), Image.LANCZOS if OW < W * S else Image.BICUBIC))
def dark(f, t): return G(fit(f).mean(2), 1.6) < t
def red(f): g = G(fit(f), (2, 2, 0)); return g[..., 0] - (g[..., 1] + g[..., 2]) / 2 > 62
def frame(job):
    n, kind, cx, cy, sd, k = job; J = lambda *a: rays(cx, cy, *a); T = lambda *a: star(cx, cy, *a); O = lambda *a: drops(cx, cy, *a)
    if kind == 'hit':   # what is struck turns to negative, then the red opens inside it
        d = dark(F[n + (0, 2, 2)[k]], 120)
        if k == 0: return n + k, paint(INK, (J(120, sd, 90, 5), BONE), (d, BONE), (T(34, sd, 40, 330), BONE), (T(22, sd + 1, 12, 150), INK))
        if k == 1: return n + k, paint(BONE, (J(90, sd + 2, 150, 7), INK), (T(40, sd + 3, 95, 620), RED), (T(30, sd + 4, 42, 300), INK), (d, INK), (T(16, sd + 5, 12, 110), BONE))
        return n + k, paint(RED, (J(110, sd + 6, 120, 7), INK), (T(36, sd + 7, 60, 420), BONE), (d, INK), (O(90, sd, 120, 700), INK))
    # blast: the page goes out, comes back burnt, and is red. What stands on the ground stays black
    low = y > FLOOR * H; hold = low | (dark(F[n - 1], 105) & (y > (cy - .12) * H))   # their last clear outline
    if k == 0: return n + k, paint(INK, (J(70, sd, 60, 4), BONE), (T(26, sd, 26, 420), BONE), (hold, INK))
    b = red(F[n + 2 * k])
    if k == 1: return n + k, paint(BONE, (b, INK), (J(130, sd + 2, 200, 8), INK), (T(44, sd + 3, 90, 900), BONE), (T(30, sd + 4, 50, 520), RED), (hold, INK))
    if k == 2: return n + k, paint(INK, (b, BONE), (J(120, sd + 5, 160, 8), BONE), (T(40, sd + 6, 90, 1000), RED), (T(26, sd + 7, 40, 420), BONE), (hold, INK))
    return n + k, paint(RED, (~b, INK), (J(100, sd + 8, 260, 7), INK), (T(40, sd + 9, 70, 760), BONE), (O(120, sd, 150, 1100), INK), (hold, INK))
FLOOR = float(sys.argv[4]) if len(sys.argv) > 4 else .845   # where the ink ground starts, 0..1
jobs = []
for i, part in enumerate(spec.split()):
    n, kind, c = part.split(':'); cx, cy = map(float, c.split(',')); jobs += [(int(n), kind, cx, cy, 10 + i * 20, k) for k in range(3 if kind == 'hit' else 4)]
with mp.get_context('fork').Pool(min(4, mp.cpu_count())) as pool: done = pool.map(frame, jobs, 1)
F = F.copy()
for n, im in done: F[n] = im
p = sp.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{OW}x{OH}', '-r', '24', '-i', '-', '-i', src, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-crf', '8', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'copy', out], stdin=sp.PIPE)
p.communicate(F.tobytes()); sys.exit(p.returncode)
