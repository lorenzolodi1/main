#!/usr/bin/env python3
"""Close-ups of the painted faces for the small tiles: packs/art/<id>.webp -> packs/art/<id>.face.webp, with a thread of paper around the figure so that dark hair holds on dark cards.
Centre x, top y and side of the tight framing, in 0..1 of the picture's height. The file holds a wider one (cards, menu); `face` in ui/portrait.ts cuts the tight one out of it for the smallest tiles."""
import os, numpy as np; from PIL import Image, ImageFilter; from scipy.ndimage import distance_transform_edt as edt
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../packs/art/'); N, WIDE, UP = 360, 1.28, .06
for k, (x, y, s) in dict(rigo=(.2945, .05, .152), alda=(.3585, .078, .152), bodo=(.262, .054, .138)).items():
    a = Image.open(D + k + '.webp').convert('RGBA'); H = a.height; w = s * WIDE; t = y - UP * s
    a = a.crop([round(v * H) for v in (x - w / 2, t, x + w / 2, t + w)]).convert('RGBa').resize((N, N), Image.LANCZOS).convert('RGBA').filter(ImageFilter.UnsharpMask(1, 60, 0)); p = np.asarray(a).astype('f4'); al = p[..., 3:] / 255
    e = np.clip(4.2 - edt(al[..., 0] < .5), 0, 1)[..., None]; e = np.maximum(e, al); rgb = (p[..., :3] * al + np.array([244, 234, 214]) * (e - al)) / np.maximum(e, 1e-3)
    Image.fromarray(np.concatenate([rgb, e * 255], 2).clip(0, 255).astype('u1')).save(D + k + '.face.webp', quality=86, method=6); print(k, os.path.getsize(D + k + '.face.webp') // 1024, 'KB')
