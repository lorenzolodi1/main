"""Sound effects: orchestral one-shots (MuseScore_General, MIT) layered with synthesised paper, blades, bodies, lead.
usage: python3 sfx.py OUT_DIR"""
import sys, os, subprocess, tempfile, numpy as np, mido
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
from pedalboard import Pedalboard, Reverb, Compressor, Limiter, Gain, HighpassFilter, Distortion
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); SR = 44100; R = np.random.default_rng(7); SF = '/usr/share/sounds/sf3/MuseScore_General.sf3'
# ---- one-shots, all in one take
SH = {}; J = []
def shot(k, prg, notes, d, v=100, dr=False, gap=0): J.append((k, prg, notes, d, v, dr, gap))
shot('taiko', 116, [36], 1, 120); shot('taiko2', 116, [45], 1, 110); shot('timp', 47, [38], 2, 118); shot('timproll', 47, [38] * 16, 1.6, 90, gap=.1); shot('bell', 14, [62], 5, 110); shot('bellow', 14, [50, 57], 5, 115); shot('choir', 52, [50, 57, 62, 65, 69], 1.8, 118); shot('choirM', 52, [50, 57, 62, 66, 69, 74], 3.2, 122); shot('choirdim', 52, [53, 56, 59, 62], 1.6, 110); shot('brass', 61, [38, 50, 57, 62, 65], .9, 120); shot('brassM', 61, [38, 50, 57, 62, 66, 69], 2.8, 118); shot('strstab', 48, [38, 50, 62, 65, 69], .6, 120)
shot('trem', 44, [62, 63, 69], 1.8, 90); shot('harpup', 46, [62, 65, 69, 74, 77, 81, 86, 89], .9, 88, gap=.055); shot('harpdn', 46, [77, 74, 69, 65, 62], .9, 80, gap=.07); shot('celup', 8, [74, 77, 81, 86], 1.0, 90, gap=.07); shot('glock', 9, [86], 1.2, 80); shot('glock5', 9, [74, 78, 81, 86, 90, 93, 98], 1.6, 96, gap=.09); shot('pno', 0, [26, 38, 39], 3, 110); shot('crash', 0, [49], 3.5, 112, True); shot('china', 0, [52], 2.5, 100, True); shot('kick', 0, [36], .5, 120, True); shot('revcym', 119, [60], 2.4, 120); shot('wood', 115, [72], .3, 90); shot('hit', 55, [50], 1.2, 120); shot('organ', 19, [38, 50, 57, 62, 65], 2.4, 90); shot('cello', 42, [38, 45, 50], 1.8, 100); shot('vln', 40, [74, 81], 1.4, 80); shot('tick', 115, [84], .1, 70); shot('lowstr', 48, [26, 38, 45], 2.2, 105)
mf = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=500000)); ev = []; W = 7
for i, (k, p, n, d, v, dr, gap) in enumerate(J):
    c = 9 if dr else i % 9; t = i * W + .5; dr or ev.append((t - .3, mido.Message('program_change', channel=c, program=p)))
    for q, m in enumerate(n): ev += [(t + q * gap, mido.Message('note_on', channel=c, note=m, velocity=v)), (t + q * gap + d, mido.Message('note_off', channel=c, note=m))]
ev.sort(key=lambda e: e[0]); now = 0
for t, m in ev: tk = int(t * 960); tr.append(m.copy(time=tk - now)); now = tk
f = tempfile.mktemp('.mid'); mf.save(f); subprocess.run(['fluidsynth', '-ni', '-g', '.7', '-R', '0', '-C', '0', '-r', str(SR), '-F', f + '.wav', SF, f], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); _, a = wavfile.read(f + '.wav'); a = a.astype(np.float32).mean(1) / 32768
for i, j in enumerate(J): x = a[int((i * W + .5) * SR):int((i * W + W - .2) * SR)]; SH[j[0]] = x / (np.abs(x).max() + 1e-6)
# ---- synthesis
T = lambda d: np.arange(int(d * SR)) / SR
def env(d, a=.003, p=3.0): t = T(d); return np.minimum(1, t / a) * np.exp(-p * t / d * 2)
def nz(d, lo, hi, a=.003, p=3.0): x = R.standard_normal(int(d * SR)); return sosfilt(butter(2, [lo, min(hi, 21000)], 'band', fs=SR, output='sos'), x) * env(d, a, p) * 1.6
def sweep(d, f0, f1, w=.5, a=.02, p=1.2): # travelling noise
    n = int(d * SR); x = R.standard_normal(n); y = np.zeros(n); B = 24
    for i in range(B): s = slice(n * i // B, n * (i + 1) // B); c = f0 * (f1 / f0) ** (i / B); y[s] = sosfilt(butter(1, [c * (1 - w / 2), min(c * (1 + w), 20000)], 'band', fs=SR, output='sos'), x[max(0, s.start - 800):s.stop])[-(s.stop - s.start):]
    return y * env(d, a, p) * 1.8
def sub(d, f0, f1, p=2.2): t = T(d); f = f1 + (f0 - f1) * np.exp(-t * 9 / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(d, .002, p)
def ring(d, f, v=(1, .7, .5, .35, .2), r=(1, 2.76, 5.4, 8.93, 11.3), p=2.5): t = T(d); return sum(a * np.sin(2 * np.pi * f * q * t + q) * np.exp(-t * p * (1 + i * .8) / d) for i, (a, q) in enumerate(zip(v, r)) if f * q < 18000) * np.minimum(1, t / .001) * .5
def crackle(d, n, lo=1500, hi=9000, front=2.0):
    y = np.zeros(int(d * SR) + 3000)
    for _ in range(n): i = int(d * SR * R.random() ** front); g = nz(.004 + R.random() * .02, lo, hi, .0005, 4) * R.random(); y[i:i + len(g)] += g
    return y
paper = lambda d=.22, n=60: mixv((crackle(d, n), 1, 0), (nz(d, 900, 7000, .03, 1.6), .35, 0))
def mixv(*L):
    n = max(int(o * SR) + len(x) for x, _, o in L); y = np.zeros(n, np.float32)
    for x, g, o in L: i = int(o * SR); y[i:i + len(x)] += x * g
    return y
def cut(x, d, fade=.08): n = min(len(x), int(d * SR)); y = x[:n].copy(); k = int(fade * SR); y[-k:] *= np.linspace(1, 0, k); return y
def rev(x): return x[::-1].copy()
def squelch(d=.18): t = T(d); return nz(d, 200, 1800, .004, 2.5) * (1 + .8 * np.sin(2 * np.pi * (34 + 60 * t) * t)) + sub(d, 160, 60) * .6
s = SH; X = {}
def out(n, y, wet=.18, room=.6, lvl=.16, drive=0, tail=.5):
    y = np.concatenate([np.asarray(y, np.float32), np.zeros(int(tail * SR), np.float32)]); fx = [HighpassFilter(30)] + ([Distortion(drive)] if drive else []) + [Compressor(-18, 2.5, 3, 80), Reverb(room_size=room, damping=.5, wet_level=wet, dry_level=.9)]; y = Pedalboard(fx)(np.stack([y, y]), SR).mean(0)
    w = int(.05 * SR); e = np.sqrt(np.convolve(y ** 2, np.ones(w) / w, 'same')).max(); y = Pedalboard([Gain(float(20 * np.log10(lvl / e))), Limiter(-1, 60)])(y, SR); k = np.flatnonzero(np.abs(y) > .0012); y = y[:min(len(y), k[-1] + 400)] if len(k) else y; y[-300:] *= np.linspace(1, 0, 300); X[n] = y
out('tap', mixv((nz(.03, 1500, 7000, .0008, 4), .9, 0), (sub(.06, 240, 120), .8, 0), (s['wood'], .25, 0)), .06, .3, .1, tail=.12); out('back', mixv((nz(.05, 600, 3000), .8, 0), (sub(.09, 180, 70), .9, .01)), .06, .3, .1, tail=.12)
out('step', mixv((sub(.09, 120, 55), .9, 0), (nz(.05, 400, 2600), .45, .004), (crackle(.05, 6), .3, .01)), .22, .5, .05, tail=.2); out('dash', mixv((sweep(.34, 500, 5200), 1, 0), (paper(.2, 24), .4, .05)), .12, .5, .13)
out('slash', mixv((sweep(.2, 7000, 1200, .7, .01, 1.6), 1, 0), (ring(.5, 1850), .25, .03), (squelch(.12), .5, .09)), .16, .5, .16); out('hit', mixv((cut(s['taiko'], .4), .9, 0), (squelch(.2), .9, .005), (nz(.05, 1200, 6000, .0008, 4), .7, 0)), .14, .5, .19, 3)
out('crit', mixv((s['taiko'], 1, 0), (cut(s['hit'], .7), .5, 0), (squelch(.26), .9, .01), (ring(1.1, 1240, p=4), .3, .02), (cut(s['crash'], 1.4), .35, .01)), .22, .7, .22, 4); out('break', mixv((s['taiko'], 1, 0), (sub(.9, 130, 28), .9, 0), (crackle(1.0, 150, 2200, 14000, 2.6), 1.1, .01), *[(ring(.5 + R.random() * .5, 900 + R.random() * 3200), .14, R.random() * .5) for _ in range(12)], (cut(s['choirdim'], 1.3), .4, .02)), .3, .8, .22, 2, 1)
out('heal', mixv((s['harpup'], .9, 0), (cut(s['choir'], 1.4, .6), .22, .05)), .4, .85, .12, tail=1); out('buff', mixv((s['celup'], .7, 0), (s['harpup'], .5, 0), (sweep(.5, 800, 6000), .2, 0)), .35, .8, .11, tail=.8); out('debuff', mixv((s['harpdn'], .7, 0), (cut(s['choirdim'], 1, .5), .5, 0), (sub(.7, 90, 40), .5, 0)), .35, .8, .13, tail=.8); out('shield', mixv((ring(1.2, 520, p=5), .8, 0), (cut(s['timp'], .8), .7, 0), (paper(.14, 40), .5, 0)), .3, .7, .15)
out('sign', mixv((nz(.5, 2600, 9000, .02, .8) * (.6 + .4 * np.sin(2 * np.pi * 13 * T(.5))), .8, 0), (crackle(.5, 60, 3000, 12000, 1), .6, 0), (cut(s['timp'], 1), .7, .42)), .2, .6, .15); out('ult', mixv((rev(cut(s['crash'], 1.0)), .5, 0), (s['revcym'][:SR], .3, 0), (s['taiko'], 1, 1.0), (cut(s['brass'], 1.4), .7, 1.0), (cut(s['choir'], 2.2, .8), .8, 1.0), (s['crash'], .5, 1.0)), .34, .9, .2, 2, 1)
out('ko', mixv((s['pno'], .8, 0), (sub(1.2, 100, 26), .8, 0), (paper(.6, 90), .6, .15), (cut(s['cello'], 1.4, .8), .5, .05)), .35, .85, .17, tail=.8); out('win', mixv((s['brassM'], .8, 0), (cut(s['choirM'], 3.4, 1), .8, .1), (s['timproll'], .5, 0), (s['timp'], .8, 0), (s['harpup'], .5, .2), (s['bell'], .3, .1)), .36, .9, .17, tail=1); out('lose', mixv((s['bellow'], .8, 0), (cut(s['lowstr'], 2.4, .9), .8, .2), (cut(s['choirdim'], 1.8, .8), .5, .8), (s['pno'], .5, 1.6)), .4, .92, .15, tail=1)
RT = [i * (.09 - i * .0014) for i in range(34)]; out('roll', mixv(*[(mixv((nz(.03, 700, 4200, .0008, 4), 1, 0), (sub(.05, 150, 80), .8, 0)), .5 + i * .015, t) for i, t in enumerate(RT)], (sweep(2.0, 90, 1400, .8, .6, .4), .5, 0), (s['timproll'], .5, 1.1)), .2, .7, .15, 2); out('ratchet', mixv((nz(.025, 900, 5200, .0006, 4), 1, 0), (ring(.12, 640), .4, .002), (sub(.05, 130, 70), .7, 0)), .12, .5, .12, tail=.15); out('lever', mixv((ring(.9, 210, p=5), .7, 0), (s['taiko'], 1, .02), (nz(.12, 300, 3000), .8, 0), (crackle(.4, 40), .4, .03)), .26, .75, .2, 3)
out('r3', mixv((paper(.16, 40), 1, 0), (cut(s['taiko2'], .4), .7, .02)), .16, .5, .13); out('r4', mixv((s['celup'], .7, 0), (cut(s['strstab'], .8), .6, 0), (s['timp'], .6, 0), (paper(.16, 40), .5, 0)), .34, .8, .16, tail=.8); out('r5', mixv((sub(1.6, 110, 24), .9, 0), (s['taiko'], 1, 0), (s['brassM'], .8, .02), (cut(s['choirM'], 3.6, 1.2), 1, .02), (s['glock5'], .5, .1), (s['bellow'], .7, 0), (s['crash'], .7, 0)), .4, .94, .22, 1, 1.4)
out('page', paper(.26, 60), .1, .4, .09, tail=.15); out('type', mixv((nz(.014, 1800, 8000, .0005, 5), 1, 0), (sub(.03, 210, 120), .5, 0)), .06, .3, .045, tail=.08); out('coin', mixv((ring(.35, 2300), .6, 0), (ring(.4, 3050), .6, .07), (nz(.02, 3000, 9000), .4, 0)), .15, .5, .09); out('no', mixv((sub(.18, 120, 60), 1, 0), (nz(.06, 200, 1200), .6, 0), (sub(.16, 110, 55), .8, .11)), .08, .4, .12)
out('enter', mixv((paper(.4, 90), .9, 0), (cut(s['strstab'], .9), .6, .06), (s['taiko'], .8, .06)), .25, .7, .16); out('turn', mixv((s['glock'], .5, 0), (cut(s['pno'], .5, .3), .18, 0)), .3, .7, .06); out('charge', mixv((s['trem'], .7, 0), (rev(cut(s['choirdim'], 1.6)), .6, 0), (sweep(1.6, 120, 3200, .7, .9, .3), .5, 0), (s['timproll'], .6, 0)), .28, .8, .15, 2); out('wipe', mixv((paper(.42, 130), 1, 0), (sweep(.4, 700, 6000), .5, 0), (sub(.2, 110, 45), .8, .22)), .14, .6, .14)
out('tick', mixv((s['tick'], .8, 0), (nz(.01, 2000, 8000, .0004, 5), .7, 0)), .3, .8, .07); out('bell', mixv((s['bellow'], 1, 0), (sub(1.4, 80, 38), .6, 0)), .45, .95, .19, tail=1.4); t = T(.16); out('drip', np.sin(2 * np.pi * (700 + 2400 * t ** 1.3 * 4) * t) * env(.16, .002, 3), .5, .9, .09, tail=1); out('heart', mixv((sub(.22, 74, 40), 1, 0), (sub(.2, 66, 36), .7, .26)), .16, .6, .18, tail=.2); out('fire', mixv((crackle(1.6, 120, 900, 8000, 1), .8, 0), (sweep(1.7, 260, 700, 1, .2, .6), .7, 0)), .15, .6, .13); out('crack', mixv((crackle(.5, 60, 1200, 12000, 3), 1, 0), (cut(s['taiko2'], .5), .7, 0), (ring(.6, 980), .2, 0)), .2, .7, .17, 3); out('riser', mixv((rev(cut(s['crash'], 2.2)), .6, 0), (sweep(2.2, 100, 5000, .8, 1.6, .1), .6, 0), (rev(cut(s['choirM'], 2.2)), .7, 0)), .3, .85, .17, tail=.1)
tot = 0
for n, y in X.items():
    w = f'{OUT}/{n}.wav'; wavfile.write(w, SR, (np.clip(y, -1, 1) * 32767).astype(np.int16)); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-ac', '1', '-c:a', 'libopus', '-b:a', '56k', w[:-3] + 'ogg'], check=True); tot += os.path.getsize(w[:-3] + 'ogg')
print(len(X), 'effects', tot // 1024, 'KB', {k: round(len(v) / SR, 2) for k, v in X.items()}); os.remove(f); os.remove(f + '.wav')
