"""Cuts a character out of its plain background and prepares it for the Character page.
  python3 -I cut.py rigo.jpg OUTDIR     -> OUTDIR/rigo.webp (figure, alpha) + OUTDIR/rigo.map.webp (distance from the contour)
Optional rigo.json beside the picture, all in 0..1 of the picture:
  holes [[x, y], ...]            points in closed white areas that are background seen through the figure
  drop [[[x, y], ...]]           polygons to throw away
  clear [[x0, y0, x1, y1], ...]  boxes where every scrap of paper is background (gaps between dark locks of hair)
White closed inside the figure is part of the drawing and is never removed unless `holes` says so: run with --holes to list the candidates."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as N
src, out = Path(sys.argv[1]), Path(sys.argv[2]); HMAX, PAD, MW = 2300, 0.075, 384
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32); H, W, _ = im.shape; px = W / 1444; J = json.loads(src.with_suffix('.json').read_text()) if src.with_suffix('.json').exists() else {}
bg = np.median(im[: H // 60].reshape(-1, 3), 0); white = np.abs(im - bg).max(2) < 14
# flat cast shadow: the most common neutral grey, if it fills whole areas
q = im[::3, ::3].reshape(-1, 3); neu = q[(np.ptp(q, axis=1) < 14) & (q.mean(1) > 95) & (q.mean(1) < 215)]
shade = np.zeros_like(white); sh = bg
if len(neu) > 400:
    k = (neu // 6).astype(int); u, c = np.unique(k, axis=0, return_counts=True); sh = u[c.argmax()] * 6 + 3.0
    g = N.binary_opening(np.abs(im - sh).max(2) < 14, iterations=max(1, int(3 * px))); l, n = N.label(g); s = N.sum(g, l, range(1, n + 1)); keep = [i + 1 for i in range(n) if s[i] > 9000 * px * px]
    shade = N.binary_dilation(np.isin(l, keep), iterations=int(4 * px)) & (np.abs(im - sh).max(2) < 40)
    print('shadow', sh, [int(s[i - 1]) for i in keep])
e = white | shade | (N.binary_dilation(shade, iterations=int(4 * px)) & (np.abs(im - (bg + sh) / 2).max(2) < 62)); l, n = N.label(e); s = N.sum(e, l, range(1, n + 1)); edge = set(np.unique(np.r_[l[0], l[-1], l[:, 0], l[:, -1]])) - {0}
inner = [i + 1 for i in range(n) if i + 1 not in edge and s[i] > 60 * px * px]
if '--holes' in sys.argv:
    for i in inner:
        d = N.binary_erosion(l == i, iterations=2); q = np.argwhere(d if d.any() else l == i); y, x = q[len(q) // 2]; print('hole', round(x / W, 4), round(y / H, 4), int(s[i - 1] / px / px))
gone = set()
for x, y in J.get('holes', []):
    v = l[int(y * H), int(x * W)]; assert v, f'no white at {x},{y}'; gone.add(int(v))
B = np.isin(l, list(edge | gone))
light = (np.ptp(im, axis=2) < 16) & (im.min(2) > 225)  # paper stained by compression next to the contour
for x0, y0, x1, y1 in J.get('clear', []):
    b = np.zeros_like(B); b[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)] = True; B |= N.binary_opening(b & (np.ptp(im, axis=2) < 16) & (im.min(2) > 205))
B = N.binary_dilation(B, iterations=int(5 * px), mask=B | light); poly = Image.new('1', (W, H)); dr = ImageDraw.Draw(poly)
for q in J.get('drop', []): dr.polygon([(x * W, y * H) for x, y in q], fill=1)
B |= np.asarray(poly); B = N.binary_opening(B, iterations=1) | (B & N.binary_erosion(B)); fg = ~B; l, n = N.label(fg, np.ones((3, 3))); s = N.sum(fg, l, range(1, n + 1)); fg = np.isin(l, [i + 1 for i in range(n) if s[i] > 25 * px * px]); B = ~fg
# soft edge: how much ink and how much paper there is in each border pixel
core = N.binary_erosion(fg, iterations=2); thin = fg & ~N.binary_dilation(core, iterations=3); core |= thin; i = N.distance_transform_edt(~core, return_distances=False, return_indices=True); F = im[i[0], i[1]]
lb = N.distance_transform_edt(~N.binary_erosion(B, iterations=2), return_distances=False, return_indices=True); P = im[lb[0], lb[1]]; D = F - P; a = np.clip(((im - P) * D).sum(2) / np.maximum((D * D).sum(2), 60), 0, 1)
band = N.binary_dilation(B, iterations=2) & N.binary_dilation(fg, iterations=1); A = np.where(band, a, fg.astype(np.float32)); rgb = np.where((A < 0.999)[..., None], F, im)
# trim, pad, resize
ys, xs = np.where(A > 0.5); p = int(PAD * (ys.max() - ys.min())); y0, y1, x0, x1 = ys.min() - p, ys.max() + p, xs.min() - p, xs.max() + p
def crop(a, fill=0):
    o = np.full((y1 - y0, x1 - x0) + a.shape[2:], fill, a.dtype); sy, sx = max(0, y0), max(0, x0); ey, ex = min(H, y1), min(W, x1); o[sy - y0:ey - y0, sx - x0:ex - x0] = a[sy:ey, sx:ex]; return o
A, rgb = crop(A), crop(rgb); h, w = A.shape; k = min(1, HMAX / h); size = (round(w * k), round(h * k))
full = Image.merge('RGBA', [*Image.fromarray(rgb.astype(np.uint8)).split(), Image.fromarray((A * 255).round().astype(np.uint8))]).resize(size, Image.LANCZOS); out.mkdir(parents=True, exist_ok=True); full.save(out / f'{src.stem}.webp', quality=86, alpha_quality=92, method=6)
# map: distance outside the contour, for the paper edge and the dots
m = (MW, round(MW * h / w)); S = np.asarray(Image.fromarray((A * 255).astype(np.uint8)).resize((m[0] * 3, m[1] * 3), Image.BOX)) > 127; od = N.distance_transform_edt(~S) / (m[1] * 3)
Image.fromarray((np.clip(od / PAD, 0, 1) * 255).astype(np.uint8)).resize(m, Image.BOX).convert('RGB').save(out / f'{src.stem}.map.webp', lossless=True)
print(src.stem, size, m, (out / f'{src.stem}.webp').stat().st_size // 1024, 'KB +', (out / f'{src.stem}.map.webp').stat().st_size // 1024, 'KB')
