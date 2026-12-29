"""swap.py packs/voice.bin rigo_ult new.ogg : replaces one clip in a bundle, the others stay byte for byte."""
import sys, json, struct
f, k, n = sys.argv[1:4]; d = open(f, 'rb').read(); l = struct.unpack('<I', d[:4])[0]; h = json.loads(d[4:4 + l]); b = d[4 + l:]; assert k in h, k
c = {i: b[o:o + s] for i, (o, s) in h.items()}; c[k] = open(n, 'rb').read(); H, B = {}, b''
for i, x in c.items(): H[i] = [len(B), len(x)]; B += x
j = json.dumps(H, separators=(',', ':')).encode(); open(f, 'wb').write(struct.pack('<I', len(j)) + j + B); print(k, len(c[k]), 'of', len(H))
