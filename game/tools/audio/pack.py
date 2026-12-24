"""python3 pack.py AUDIO_DIR PACKS_DIR : bundles the .ogg files the game reads."""
import sys, os, json, struct, shutil
A, P = sys.argv[1:3]; os.makedirs(P + '/music', exist_ok=True)
def bundle(d, out):
    h, b = {}, b''
    for f in sorted(os.listdir(d)):
        if f.endswith('.ogg'): x = open(f'{d}/{f}', 'rb').read(); h[f[:-4]] = [len(b), len(x)]; b += x
    j = json.dumps(h, separators=(',', ':')).encode(); open(out, 'wb').write(struct.pack('<I', len(j)) + j + b); print(out, len(h), len(b) // 1024, 'KB')
bundle(A + '/s', P + '/sfx.bin'); bundle(A + '/v', P + '/voice.bin')
for f in os.listdir(A):
    if f.endswith('.ogg'): shutil.copy(f'{A}/{f}', f'{P}/music/{f}')
