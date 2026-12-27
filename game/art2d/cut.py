"""Cuts a character out of its plain background and prepares it for the Character page.
  python3 -I cut.py rigo.jpg OUTDIR     -> OUTDIR/rigo.webp (figure, alpha) + OUTDIR/rigo.map.webp (R contour distance, G relief)
Optional rigo.json beside the picture, all in 0..1 of the picture:
  near [[x, y, radius, height]]  what stands forward or back (radius in picture heights)
  stiff [[x0, y0, x1, y1, radius, z]]  straight things (weapons) that must not bend: one height, 0..1, along the whole line
  keep [[x0, y0, x1, y1]]        white that belongs to the figure
  drop [[[x, y], ...]]           polygons to throw away"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as N
src, out = Path(sys.argv[1]), Path(sys.argv[2]); HMAX, PAD, MW = 2300, 0.075, 384
im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32); H, W, _ = im.shape; px = W / 1444; J = json.loads(src.with_suffix('.json').read_text()) if src.with_suffix('.json').exists() else {}
mine = np.zeros((H, W), bool)
for x0, y0, x1, y1 in J.get('keep', []): mine[int(y0 * H):int(y1 * H), int(x0 * W):int(x1 * W)] = True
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
own = N.maximum(mine, l, range(1, n + 1))
B = np.isin(l, [i + 1 for i in range(n) if i + 1 in edge or (s[i] > 220 * px * px and not own[i]) or s[i] > 3000 * px * px])
light = (np.ptp(im, axis=2) < 26) & (im.min(2) > 150) & ~mine  # paper stained by jpeg next to the contour
B = N.binary_dilation(B, iterations=int(5 * px), mask=B | light); poly = Image.new('1', (W, H)); dr = ImageDraw.Draw(poly)
for q in J.get('drop', []): dr.polygon([(x * W, y * H) for x, y in q], fill=1)
B |= np.asarray(poly); B = N.binary_opening(B, iterations=1) | (B & N.binary_erosion(B)); fg = ~B; l, n = N.label(fg, np.ones((3, 3))); s = N.sum(fg, l, range(1, n + 1)); fg = np.isin(l, [i + 1 for i in range(n) if s[i] > 1500 * px * px]); B = ~fg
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
# map: distance outside the contour, relief inside it
m = (MW, round(MW * h / w)); S = np.asarray(Image.fromarray((A * 255).astype(np.uint8)).resize(m, Image.BOX)).astype(np.float32) / 255; solid = S > 0.5; mh = m[1]
od = N.distance_transform_edt(~solid) / mh; ins = N.distance_transform_edt(N.binary_closing(solid, iterations=3)) / mh
z = np.sqrt(np.clip(ins / 0.085, 0, 1)); z = N.gaussian_filter(z, mh * 0.008); yy, xx = np.mgrid[0:mh, 0:m[0]]
R = np.zeros_like(z)
for cx, cy, r, v in J.get('near', []):
    X, Y = (cx * W - x0) / w * m[0], (cy * H - y0) / h * mh; R += v * np.exp(-((xx - X) ** 2 + (yy - Y) ** 2) / (2 * (r * mh) ** 2))
z = np.clip(0.25 + 0.5 * z + 0.5 * R, 0, 1); z = N.gaussian_filter(z, mh * 0.006)
for ax, ay, bx, by, r, v in J.get('stiff', []):
    ax, bx = [(q * W - x0) / w * m[0] for q in (ax, bx)]; ay, by = [(q * H - y0) / h * mh for q in (ay, by)]; ux, uy = bx - ax, by - ay; t = np.clip(((xx - ax) * ux + (yy - ay) * uy) / (ux * ux + uy * uy), 0, 1); d = np.hypot(xx - ax - t * ux, yy - ay - t * uy) / mh; k = np.clip((d - r) / 0.045, 0, 1); k = 1 - k * k * (3 - 2 * k); z = z * (1 - k) + v * k
Image.merge('RGB', [Image.fromarray((np.clip(od / PAD, 0, 1) * 255).astype(np.uint8)), Image.fromarray((z * 255).astype(np.uint8)), Image.new('L', m)]).save(out / f'{src.stem}.map.webp', lossless=True)
print(src.stem, size, m, (out / f'{src.stem}.webp').stat().st_size // 1024, 'KB +', (out / f'{src.stem}.map.webp').stat().st_size // 1024, 'KB')
