"""python3 pack.py AUDIO_DIR PACKS_DIR : bundles the .ogg files the game reads."""
import sys, os, json, struct, subprocess
import numpy as np
A, P = sys.argv[1:3]; os.makedirs(P + '/music', exist_ok=True)
def bundle(d, out):
    h, b = {}, b''
    for f in sorted(os.listdir(d)):
        if f.endswith('.ogg'): x = open(f'{d}/{f}', 'rb').read(); h[f[:-4]] = [len(b), len(x)]; b += x
    j = json.dumps(h, separators=(',', ':')).encode(); open(out, 'wb').write(struct.pack('<I', len(j)) + j + b); print(out, len(h), len(b) // 1024, 'KB')
bundle(A + '/s', P + '/sfx.bin'); bundle(A + '/v', P + '/voice.bin')
# Loops: the last 0.38 s melt into the lead-in, so the jump from loopEnd to loopStart lands on the very next sample.
LEN = dict(title=72, hub=62.6087, margine=72.7273, battle=66.6667, boss=67.6923, press=48, intro=63.1579); R = 48000
def seam(k):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{A}/{k}.ogg', '-f', 'f32le', '-ac', '2', '-ar', str(R), '-'], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, '<f4').reshape(-1, 2).copy(); s, e, w = int(.4 * R), int(round((.4 + LEN[k]) * R)), int(.38 * R)
    t = np.linspace(0, 1, w)[:, None]; t = t * t * (3 - 2 * t); c = np.sqrt(t * t + (1 - t) ** 2 + 2 * .7 * t * (1 - t)); a[e - w:e] = (a[e - w:e] * (1 - t) + a[s - w:s] * t) / c
    n = min(len(a) - e, int(.45 * R)); a[e:e + n] = a[s:s + n]; a = a[:e + n]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(R), '-i', '-', '-c:a', 'libopus', '-b:a', '88k', f'{P}/music/{k}.ogg'], input=a.astype('<f4').tobytes(), check=True)
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(4) as x: list(x.map(seam, LEN))
