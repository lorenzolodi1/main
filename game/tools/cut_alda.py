"""Montaggio dell'Ultimate di Alda: python3 cut_alda.py <prima parte> <finale> <uscita.mp4>
Gli indici sono fotogrammi a 24 al secondo: valgono per la bozza e per il finale a 1080p."""
import sys, subprocess, tempfile, os, numpy as np
from scipy.ndimage import gaussian_filter, zoom as nzoom
from PIL import Image
A, B, OUT = sys.argv[1:4]
R = 24

def read(f):
    w, h = map(int, subprocess.check_output(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', f], text=True).strip().split(',')[:2])
    d = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f, '-r', str(R), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
    return np.frombuffer(d, 'u1').reshape(-1, h, w, 3)

def sound(f):
    return np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f, '-ar', '48000', '-ac', '2', '-f', 'f32le', '-']), 'f4').reshape(-1, 2)

def seg(a, t0, n, speed=1.0):  # n fotogrammi di uscita a partire dal secondo t0
    L = n * 48000 // R
    if speed != 1:
        raw = a[int(t0 * 48000):int((t0 + n / R * speed) * 48000)].tobytes()
        s = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', '-', '-af', f'atempo={speed}', '-f', 'f32le', '-'], input=raw, stdout=subprocess.PIPE).stdout, 'f4').reshape(-1, 2)
    else: s = a[int(t0 * 48000):int(t0 * 48000) + L]
    s = np.vstack([s, np.zeros((max(0, L - len(s)), 2), 'f4')])[:L].copy()
    k = np.linspace(0, 1, 240)[:, None]; s[:240] *= k; s[-240:] *= k[::-1]
    return s

va, vb = read(A), read(B); sa, sb = sound(A), sound(B)
H, W = va.shape[1:3]; blue = np.median(va[104].reshape(-1, 3), axis=0)

def zoomed(im, z, dx=0, dy=0):  # ingrandisce dal punto in cui sta lei
    if z <= 1.001 and not dx and not dy: return im
    w, h = W / z, H / z; x = np.clip(W * .5 - w / 2 + dx * W, 0, W - w); y = np.clip(H * .47 - h * .47 + dy * H, 0, H - h)
    return np.asarray(Image.fromarray(im).resize((W, H), Image.BICUBIC, box=(x, y, x + w, y + h)))

# bordo strappato e colante dell'inchiostro da cui si esce
rng = np.random.default_rng(7); g = rng.standard_normal((H // 8 + 1, W // 8 + 1)); u = H / 848
n = gaussian_filter(g, (9, 3)) / gaussian_filter(g, (9, 3)).std() * .10 + gaussian_filter(g, (2.2, 1)) / gaussian_filter(g, (2.2, 1)).std() * .035
n = nzoom(n, (H / n.shape[0], W / n.shape[1]), order=1)[:H, :W]
yy, xx = np.mgrid[0:H, 0:W]; base = np.hypot((xx / W - .5) * .95, (yy / H - .47) * .8)

def emerge(im, r):
    d = base + n * min(1, .25 + r)
    m = np.clip((r - d) / (.006), 0, 1)[..., None]; rim = np.clip(1 - np.abs(r + .02 - d) / .022, 0, 1)[..., None]
    o = im * m + blue * (1 - m); return (o * (1 - rim * .55) + np.array([12, 14, 60]) * rim * .55).clip(0, 255).astype('u1')

V, S = [], []
def part(v, s, f0, f1, speed=1.0):
    idx = np.arange(f0, f1, speed); V.extend(v[min(int(i), len(v) - 1)] for i in idx); S.append(seg(s, f0 / R, len(idx), speed))
part(va, sa, 0, 36); part(va, sa, 38, 57); part(va, sa, 62, 93)          # lettura, taglio, volo dentro la lacrima
V.extend([va[104]] * 5); S.append(np.zeros((5 * 2000, 2), 'f4'))         # blu e silenzio
for k in range(8):                                                        # si sbuca alle spalle dei nemici
    e = 1 - (1 - k / 7) ** 2.2; V.append(emerge(zoomed(vb[k], 1.5 - .5 * e), .10 + 1.0 * (k / 7) ** 1.5))
S.append(seg(sb, 0, 8))
V.extend([vb[8], vb[8], vb[9], vb[9]]); S.append(np.zeros((4 * 2000, 2), 'f4'))   # un respiro per leggere la scena
part(vb, sb, 9, 37, 1.25)                                                 # esplosioni in crescendo
part(vb, sb, 38, 41)
i0 = len(V); big = [42, 43, 44, 46, 47, 48, 49, 50, 51, 52, 54, 55, 57, 59, 61, 63, 65, 67, 69, 72, 74, 77, 79, 82, 84, 86, 88, 90, 91]
big = big[:156 - i0]
for k, f in enumerate(big):                                               # quella enorme: colpo di camera che si spegne
    q = np.exp(-k / 5); V.append(zoomed(vb[min(f, len(vb) - 1)], 1 + .16 * q + .02, .03 * q * (-1) ** k, .018 * q * (-1) ** (k // 2)) if k > 1 else vb[f])
S.append(seg(sb, 42 / R, len(big)))
s = np.vstack(S); s[i0 * 2000:] *= 1.35; s[-9600:] *= np.linspace(1, 0, 9600)[:, None]; s = np.tanh(s * 1.05)
t = tempfile.mkdtemp(); s.astype('f4').tofile(t + '/a.raw')
p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(R), '-i', '-', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', t + '/a.raw', '-c:v', 'libx264', '-crf', '12', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '224k', '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
for f in V: p.stdin.write(np.ascontiguousarray(f).tobytes())
p.stdin.close(); p.wait(); print(len(V), 'fotogrammi', round(len(V) / R, 2), 's, esplosione grande a', round(i0 / R, 2), 'coda', len(big))
