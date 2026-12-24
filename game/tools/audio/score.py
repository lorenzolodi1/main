"""ERRATA score. Every note is written here; fluidsynth plays it with MuseScore_General (MIT).
usage: python3 score.py OUT_DIR [track ...]
The Name: four notes, A D F E (5 1 3 2 of the key). It opens the title and hides in every other piece."""
import sys, os, subprocess, random, tempfile
import numpy as np, mido
from scipy.io import wavfile
from pedalboard import Pedalboard, Reverb, HighpassFilter, LowpassFilter, HighShelfFilter, LowShelfFilter, PeakFilter, Compressor, Limiter, Gain
SF = '/usr/share/sounds/sf3/MuseScore_General.sf3'; SR = 44100
PRG = dict(piano=0, hpsi=6, celesta=8, glock=9, mbox=10, bells=14, organ=19, violin=40, viola=41, cello=42, bass=43, trem=44, pizz=45, harp=46, timp=47, strings=48, slow=49, aah=52, ooh=53, tpt=56, tbn=57, tuba=58, horn=60, brass=61, oboe=68, bsn=70, clar=71, flute=73, taiko=116, wood=115, melotom=117)
# stem: (reverb wet, room, pan spread, low cut, gain dB)
STEM = {'keys': (.30, .82, 40, 3), 'str': (.34, .9, 35, 0), 'solo': (.36, .88, 90, 3.5), 'brs': (.36, .92, 60, -1), 'cho': (.5, .97, 110, -1), 'low': (.2, .8, 28, 2), 'prc': (.28, .88, 25, 0)}
class Song:
    def __init__(s, bpm, bars, beats=4, seed=1): s.bpm, s.bars, s.beats, s.n, s.r = bpm, bars, beats, [], random.Random(seed); s.cc = []
    @property
    def len(s): return s.bars * s.beats
    def p(s, stem, ins, t, d, m, v=80, hum=.012, pan=64):
        for q in (m if isinstance(m, (list, tuple)) else [m]):
            if q is None: continue
            s.n.append((stem, ins, max(0, t + s.r.uniform(-hum, hum) * s.bpm / 60), d, int(q), int(max(1, min(127, v + s.r.uniform(-5, 5)))), pan))
    def swell(s, stem, ins, t, d, a, b): s.cc.append((stem, ins, t, d, a, b))
def render(song, name, out, tail=1):
    """Two passes back to back; the second one carries the first one's reverb, so the loop has no seam."""
    mixes = None; L = song.len * 60 / song.bpm; tot = L * 2 + 1.5
    stems = sorted({n[0] for n in song.n}); jobs = []
    for st in stems:
        mf = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(song.bpm))); ev = []; ch = {}
        for n in song.n:
            if n[0] == st and (n[1], n[6]) not in ch: c = len(ch); c = c + 1 if c >= 9 else c; ch[(n[1], n[6])] = c
        for (ins, pan), c in ch.items():
            if ins == 'kit': pass
            else: ev.append((0, 0, mido.Message('program_change', channel=c, program=PRG[ins])))
            ev += [(0, 1, mido.Message('control_change', channel=c, control=10, value=pan)), (0, 1, mido.Message('control_change', channel=c, control=91, value=0)), (0, 1, mido.Message('control_change', channel=c, control=93, value=0)), (0, 1, mido.Message('control_change', channel=c, control=11, value=110))]
        for rep in range(2):
            o = rep * song.len
            for (_, ins, t, d, m, v, pan) in [n for n in song.n if n[0] == st]: c = ch[(ins, pan)]; ev.append((t + o, 3, mido.Message('note_on', channel=c, note=m, velocity=v))); ev.append((t + o + max(.05, d * .985), 2, mido.Message('note_off', channel=c, note=m)))
            for (s2, ins, t, d, a, b) in song.cc:
                if s2 != st: continue
                for (i2, pan), c in ch.items():
                    if i2 == ins: k = max(4, int(d * 6)); ev += [(t + o + d * i / k, 1, mido.Message('control_change', channel=c, control=11, value=int(a + (b - a) * i / k))) for i in range(k + 1)]
        ev.sort(key=lambda e: (e[0], e[1])); now = 0
        for t, _, m in ev: tk = int(round(t * 960)); tr.append(m.copy(time=max(0, tk - now))); now = max(now, tk)
        f = tempfile.mktemp('.mid'); w = f[:-4] + '.wav'; mf.save(f); jobs.append((st, f, w, subprocess.Popen(['fluidsynth', '-ni', '-g', '0.5', '-R', '0', '-C', '0', '-r', str(SR), '-F', w, SF, f], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)))
    N = int(tot * SR); mix = np.zeros((2, N), np.float32)
    lv = []
    for st, f, w, pr in jobs:
        pr.wait(); _, a = wavfile.read(w); a = (a.astype(np.float32) / 32768).T; b = np.zeros((2, N), np.float32); b[:, :min(N, a.shape[1])] = a[:, :N]; wet, room, cut, g = STEM[st]
        fx = Pedalboard([HighpassFilter(cut), Reverb(room_size=room, damping=.55, wet_level=wet, dry_level=.8, width=1), Gain(g)]); y = fx(b, SR); lv.append(f'{st} {20 * np.log10(np.sqrt((y ** 2).mean()) + 1e-9):.0f}'); mix += y; os.remove(f); os.remove(w)
    ms = Pedalboard([HighpassFilter(28), LowShelfFilter(110, 1.5), PeakFilter(2800, -1.5, .8), HighShelfFilter(8000, 1.2), Compressor(-20, 2.2, 18, 180)]); mix = ms(mix, SR); pre = .4; a0 = int((L - pre) * SR); seg = mix[:, a0:a0 + int((L + pre + .5) * SR)]
    rms = np.sqrt((seg ** 2).mean()); seg = Pedalboard([Gain(float(20 * np.log10(.105 / rms))), Limiter(-1.2, 120)])(seg, SR); wavfile.write(f'{out}/{name}.wav', SR, (np.clip(seg, -1, 1).T * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{out}/{name}.wav', '-c:a', 'libopus', '-b:a', '80k', '-vbr', 'on', f'{out}/{name}.ogg'], check=True); print(name, round(L, 3), 's', os.path.getsize(f'{out}/{name}.ogg') // 1024, 'KB rms', round(float(np.sqrt((seg ** 2).mean())), 3), 'peak', round(float(abs(seg).max()), 2), '|', ' '.join(lv), flush=True)
# --------------------------------------------------------------- harmony helpers
Q = {'m': (0, 3, 7), 'M': (0, 4, 7), 'd': (0, 3, 6), '7': (0, 4, 7, 10), 'm9': (0, 3, 7, 14), 'M7': (0, 4, 7, 11), 'dd': (0, 3, 6, 9), 's': (0, 5, 7), 'mM': (0, 3, 7, 11), 'aug': (0, 4, 8)}
def ch(r, q, lo=50, n=4):
    s = sorted({(r + i) % 12 for i in Q[q]}); o = []; m = lo
    while len(o) < n:
        if m % 12 in s: o.append(m)
        m += 1
    return o
def arp(r, q, base=50):
    """1 5 8 9 10 9 8 5: the cell everyone will hum."""
    r0 = base + (r - base) % 12; th = Q[q][1] if q != 's' else 5; f = Q[q][2]; nin = 14 if q not in ('7', 'd', 'dd') else 13; return [r0, r0 + f, r0 + 12, r0 + nin, r0 + 12 + th, r0 + nin, r0 + 12, r0 + f]
D, Eb, E, F, Fs, G, Ab, A, Bb, B, C, Cs = 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 1
def line(s, stem, ins, bar, notes, v=84, tr=0, leg=1.02, pan=64):
    t = bar * s.beats
    for m, d in notes:
        if m is not None: s.p(stem, ins, t, d * leg, m + tr, v, .01, pan)
        t += d
# the theme, eight bars of four
TH = [(69, 3), (74, 1), (77, 2), (76, 1), (74, 1), (70, 3), (74, 1), (73, 4), (69, 3), (74, 1), (81, 2), (79, 1), (77, 1), (77, 1.5), (76, .5), (74, 2), (76, 2), (73, 2)]
TH2 = [(74, 3), (77, 1), (82, 2), (81, 1), (79, 1), (81, 3), (77, 1), (74, 4), (75, 3), (79, 1), (82, 2), (80, 1), (79, 1), (77, 1.5), (76, .5), (74, 1), (76, 1), (69, 4)]
HA = [(D, 'm'), (Bb, 'M'), (G, 'm'), (A, '7'), (D, 'm'), (F, 'M'), (Bb, 'M'), (A, '7')]; HB = [(G, 'm'), (Bb, 'M'), (D, 'm'), (D, 'm'), (Eb, 'M'), (Eb, 'M'), (G, 'm'), (A, '7')]
def pad(s, bar, r, q, v=52, ins='slow', n=4, lo=53, beats=None, stem='str'): s.p(stem, ins, bar * s.beats, beats or s.beats, ch(r, q, lo, n), v, .02)
def title():
    s = Song(80, 24); H = HA + HA + HB
    for b, (r, q) in enumerate(H):
        a = arp(r, q, 50); t = b * 4
        for i, m in enumerate(a): s.p('keys', 'piano', t + i / 2, 1.4, m, 62 if i % 4 else 74); (b >= 8) and s.p('keys', 'harp', t + i / 2, 1, m + 12, 46, pan=84)
        if b >= 16:
            for i, m in enumerate(a + a): s.p('keys', 'celesta', t + i / 4, .4, m + 12, 34, pan=40)
        s.p('low', 'bass', t, 4, 36 + (r - 36) % 12 if (r - 36) % 12 < 8 else 24 + (r - 24) % 12, 66); s.p('low', 'cello', t, 4, 38 + (r - 38) % 12, 60)
        if b >= 4: pad(s, b, r, q, 46 + (b >= 16) * 12)
        if b >= 8: s.p('cho', 'aah' if b >= 16 else 'ooh', t, 4, ch(r, q, 57, 3), 44 + (b >= 16) * 18)
    line(s, 'solo', 'cello', 0, TH, 86, -12); line(s, 'solo', 'violin', 8, TH, 80, pan=54); line(s, 'solo', 'cello', 8, [(62, 4), (65, 4), (67, 4), (64, 4), (65, 4), (60, 4), (62, 4), (61, 4)], 62, -12, pan=78)
    line(s, 'solo', 'violin', 16, TH2, 90, pan=54); line(s, 'brs', 'horn', 16, TH2, 66, -12, pan=74)
    for b in (8, 16, 20): s.p('prc', 'timp', b * 4, 2, 38, 84); s.p('prc', 'taiko', b * 4, 2, 40, 70)
    for b in (15, 23): [s.p('prc', 'timp', b * 4 + 2 + i / 6, .2, 45, 34 + i * 5) for i in range(12)]
    for b in (0, 12): s.p('prc', 'bells', b * 4, 4, 62, 50)
    return s
def hub():
    s = Song(92, 32, 3); P = [(A, 'm'), (F, 'M'), (D, 'm'), (E, '7'), (A, 'm'), (C, 'M'), (D, 'm'), (E, '7')]; H = P + P + [(F, 'M'), (G, 'M'), (E, 'm'), (A, 'm'), (D, 'm'), (Bb, 'M'), (E, '7'), (E, '7')] + P
    N1 = [(76, 2), (81, 1), (84, 2), (83, 1), (81, 2), (77, 1), (80, 3), (76, 2), (81, 1), (88, 2), (86, 1), (84, 1), (83, 1), (81, 1), (80, 3)]; N2 = [(81, 2), (84, 1), (83, 2), (79, 1), (79, 2), (76, 1), (72, 3), (77, 2), (81, 1), (82, 2), (77, 1), (76, 3), (80, 3)]
    for b, (r, q) in enumerate(H):
        t = b * 3; a = arp(r, q, 57)
        for i, m in enumerate([a[0], a[1], a[2], a[4], a[3], a[1]]): s.p('keys', 'harp' if 8 <= b < 24 else 'mbox', t + i / 2, 1, m + (0 if 8 <= b < 24 else 12), 50 if i else 60)
        s.p('low', 'pizz', t, 1, 40 + (r - 40) % 12, 62); s.p('str', 'pizz', t + 1, .8, ch(r, q, 57, 3), 34); s.p('str', 'pizz', t + 2, .8, ch(r, q, 57, 3), 30); s.p('low', 'bass', t, 3, 28 + (r - 28) % 12, 46)
        if b >= 8: pad(s, b, r, q, 36 + (16 <= b < 24) * 14, n=3)
        if 16 <= b < 24: s.p('cho', 'ooh', t, 3, ch(r, q, 60, 3), 46)
        if b % 8 == 0: s.p('prc', 'bells', t, 3, 57, 36)
    line(s, 'keys', 'mbox', 0, N1, 62); line(s, 'solo', 'clar', 8, N1, 66, -12, pan=48); line(s, 'solo', 'violin', 16, N2, 76, pan=56); line(s, 'solo', 'cello', 16, N2, 60, -24, pan=80); line(s, 'solo', 'oboe', 24, N1, 58, -12, pan=70); line(s, 'keys', 'mbox', 24, N1, 44)
    return s
def margine():
    s = Song(66, 20); H = [(E, 'm'), (E, 'm'), (F, 'M7'), (F, 'M7'), (E, 'm'), (E, 'mM'), (C, 'M7'), (B, 'dd'), (A, 'm'), (A, 'm'), (F, 'M7'), (B, 'dd'), (E, 'm'), (E, 'm'), (Bb, 'M'), (B, '7'), (E, 'm'), (F, 'M7'), (Bb, 'M'), (B, '7')]
    for b, (r, q) in enumerate(H):
        t = b * 4; a = arp(r, q, 64); s.p('low', 'bass', t, 4, 28, 62); s.p('low', 'cello', t, 4, 40, 40); s.p('str', 'trem', t, 4, ch(r, q, 52, 3), 30 + (b % 4) * 5); s.p('str', 'slow', t, 4, ch(r, q, 64, 2), 26)
        for i in ([0, 1, 3, 4] if b % 2 else [0, 1, 2, 3, 4, 5, 6, 7]): s.p('keys', 'celesta', t + i / 2, 1.6, a[i], 78 - i * 3, pan=46); (b >= 8) and s.p('keys', 'harp', t + i / 2 + 1 / 3, 1, a[i] - 12, 56, pan=88)
        for k, v in ((0, 66), (.42, 44)): s.p('prc', 'taiko', t + k, 1, 36, v); s.p('prc', 'taiko', t + 2 + k, 1, 36, v - 14)
        if b in (0, 4, 8, 12, 16): s.p('keys', 'piano', t, 4, [28, 40], 80)
        if b in (3, 11, 19): s.p('prc', 'bells', t + 1, 4, 58, 40)
        if b >= 12: s.p('cho', 'ooh', t, 4, ch(r, q, 55, 3), 40 + (b >= 16) * 10)
    line(s, 'solo', 'cello', 4, [(59, 3), (64, 1), (67, 2), (66, 2), (64, 3), (60, 1), (59, 4)], 72); line(s, 'solo', 'violin', 8, [(76, 3), (81, 1), (84, 2), (83, 2), (81, 3), (77, 1), (74, 4)], 58, pan=52); line(s, 'solo', 'violin', 16, [(71, 3), (76, 1), (79, 2), (77, 2), (74, 3), (70, 1), (69, 2), (71, 2)], 72, pan=52); line(s, 'solo', 'cello', 12, [(64, 6), (62, 2), (58, 4), (59, 4)], 62, -12)
    return s
def drive(s, b, r, q, v=88, pat='x..x..x.x..x.x..', lo=38):
    a = lo + (r - lo) % 12; t = b * 4
    for i, c in enumerate(pat):
        s.p('low', 'cello', t + i / 4, .2, a if c == 'x' else a + (12 if i % 4 == 2 else 0), v if c == 'x' else v - 34, .004); s.p('str', 'viola', t + i / 4, .18, (a + 12) + (Q[q][2] if i % 4 == 3 else 0), v - 14 if c == 'x' else v - 44, .004, 80)
        if c == 'x': s.p('low', 'bass', t + i / 4, .3, a - 12, v - 6, .004)
def drums(s, b, k='x..x..x.x..x.x..', v=100, fill=False):
    t = b * 4
    for i, c in enumerate(k):
        if c == 'x': s.p('prc', 'taiko', t + i / 4, .5, 41 if i else 36, v if i in (0, 8) else v - 18, .004)
        elif i % 2 == 0: s.p('prc', 'melotom', t + i / 4, .2, 60, v - 54, .005)
    s.p('prc', 'timp', t, 1, 38, v - 6)
    if fill: [s.p('prc', 'taiko', t + 2 + i / 4, .3, 48 - i, 70 + i * 6) for i in range(8)]
def battle():
    s = Song(144, 40); O = [(D, 'm'), (D, 'm'), (Bb, 'M'), (A, '7')]; H = O + O + HA + [(Bb, 'M'), (C, 'M'), (A, 'm'), (D, 'm'), (G, 'm'), (Eb, 'M'), (A, '7'), (A, '7')] + HB + [(D, 'm'), (Eb, 'M'), (D, 'm'), (Eb, 'M'), (G, 'm'), (Ab, 'd'), (A, '7'), (A, '7')]
    for b, (r, q) in enumerate(H):
        sec = b // 8; t = b * 4; a = arp(r, q, 62); half = sec == 2
        if not half: drive(s, b, r, q, 84 + sec * 3); drums(s, b, v=94 + sec * 4, fill=b % 8 == 7)
        else: drums(s, b, 'x.......x.......', 92, b == 23); s.p('low', 'cello', t, 4, 38 + (r - 38) % 12, 84); s.p('low', 'bass', t, 4, 26 + (r - 26) % 12, 80)
        for i, m in enumerate(a + a): s.p('keys', 'harp' if half else 'piano', t + i / 4, .5, m + (12 if half and i % 2 else 0), (58 if i % 4 else 74) + (sec == 3) * 6, .004); (sec in (1, 3)) and s.p('keys', 'celesta', t + i / 4, .3, m + 12, 40, .004, 90)
        if sec: s.p('cho', 'aah', t, 4, ch(r, q, 57, 4), 58 + (sec >= 2) * 18); pad(s, b, r, q, 58, 'strings', 4, 57)
        if sec == 0 and b % 4 == 3 or sec == 4: [s.p('brs', 'brass', t + k, .4, ch(r, q, 46, 4), 92) for k in (0, .75, 1.5)]
        if b % 8 == 0: s.p('prc', 'bells', t, 4, 62, 62)
    line(s, 'brs', 'horn', 8, TH, 100, -12); line(s, 'brs', 'tpt', 8, TH, 74, 0, pan=50); line(s, 'solo', 'violin', 16, [(74, 3), (77, 1), (79, 2), (76, 2), (81, 3), (76, 1), (77, 4), (79, 3), (82, 1), (82, 2), (79, 2), (76, 4), (73, 4)], 96, pan=56); line(s, 'str', 'strings', 16, [(74, 3), (77, 1), (79, 2), (76, 2), (81, 3), (76, 1), (77, 4), (79, 3), (82, 1), (82, 2), (79, 2), (76, 4), (73, 4)], 74, 0)
    line(s, 'brs', 'tpt', 24, TH2, 96, 0, pan=54); line(s, 'brs', 'horn', 24, TH2, 92, -12, pan=76); line(s, 'str', 'strings', 24, TH2, 84, 0)
    for b in range(32, 40): [s.p('str', 'strings', b * 4 + i / 2, .4, m, 60 + (b - 32) * 5, .004) for i, m in enumerate([74, 75, 74, 72, 74, 75, 77, 75] if b < 36 else [79, 80, 79, 77, 81, 82, 81, 79])]
    return s
def boss():
    s = Song(156, 44); V = [(C, 'm'), (C, 'm'), (Ab, 'M'), (G, '7')]; T8 = [(C, 'm'), (Ab, 'M'), (F, 'm'), (G, '7'), (C, 'm'), (Eb, 'M'), (Cs, 'M'), (G, '7')]; H = [(C, 'm'), (Cs, 'M'), (C, 'm'), (B, 'aug')] + V + V + T8 + [(F, 'm'), (Cs, 'M'), (Ab, 'M'), (Eb, 'M'), (Cs, 'M'), (F, 'm'), (G, '7'), (G, '7')] + T8 + V + [(C, 'm'), (Cs, 'M'), (Fs, 'dd'), (G, '7')]
    for b, (r, q) in enumerate(H):
        t = b * 4; intro = b < 4; slow = 20 <= b < 28; a = arp(r, q, 60)
        if intro or slow: s.p('keys', 'organ', t, 4, [24 + r % 12, 36 + r % 12] + ch(r, q, 55, 4), 74); s.p('prc', 'bells', t, 4, 60 - 12 * (b % 2), 74); s.p('low', 'bass', t, 4, 24 + r % 12 if r % 12 > 3 else 36 + r % 12, 90); drums(s, b, 'x.....x.x.......', 100, b in (3, 27))
        else: drive(s, b, r, q, 96, 'x.xx.xx.x.xx.x.x', 36); drums(s, b, 'x.x.x.xxx.x.xx.x', 106, b % 8 == 3)
        s.p('cho', 'aah', t, 4, ch(r, q, 58, 4), 84 if not intro else 60); pad(s, b, r, q, 66, 'trem' if intro or slow else 'strings', 4, 60)
        if not intro: [s.p('keys', 'hpsi' if not slow else 'piano', t + i / 4, .4, m + (12 if i >= 8 else 0), 62 if i % 4 else 80, .004) for i, m in enumerate(a + a)]
        if 4 <= b < 12 or b >= 36: [s.p('brs', 'brass', t + k, .4, ch(r, q, 44, 4), 104) for k in ((0, .5, 1.75) if b % 2 else (0, 1.5, 3))]
        if b % 4 == 0: s.p('prc', 'timp', t, 2, 36, 110)
    TC = [(m - 2, d) for m, d in TH]; line(s, 'brs', 'tbn', 12, TC, 108, -24, pan=70); line(s, 'brs', 'horn', 12, TC, 104, -12); line(s, 'brs', 'tpt', 12, TC, 84, 0, pan=52)
    M = [(72, 3), (77, 1), (80, 2), (77, 2), (75, 3), (72, 1), (79, 4), (77, 3), (80, 1), (84, 2), (80, 2), (79, 4), (71, 4)]; line(s, 'solo', 'violin', 20, M, 96, 0, pan=54); line(s, 'cho', 'aah', 20, M, 84, 0); line(s, 'brs', 'horn', 28, TC, 108, -12); line(s, 'str', 'strings', 28, TC, 100, 12); line(s, 'brs', 'tpt', 28, TC, 96, 0, pan=52)
    return s
def press():
    s = Song(120, 32, 3); P = [(F, 'm'), (Cs, 'M'), (Bb, 'm'), (C, '7'), (F, 'm'), (Ab, 'M'), (Fs, 'M'), (C, '7')]; H = P * 4; N = [(72, 2), (77, 1), (80, 2), (79, 1), (77, 2), (73, 1), (76, 3), (72, 2), (77, 1), (84, 2), (82, 1), (80, 1), (78, 1), (75, 1), (76, 3)]
    for b, (r, q) in enumerate(H):
        t = b * 3; sec = b // 8; a = arp(r, q, 60)
        for i in range(12 if sec >= 2 else 6): s.p('keys', 'hpsi', t + (i / 4 if sec >= 2 else i / 2), .6, a[[0, 1, 2, 4, 3, 1, 2, 4, 5, 3, 2, 1][i]] + (12 if sec == 3 and i > 5 else 0), 60 if i else 74, .004)
        s.p('low', 'bass', t, 2.6, 29 + (r - 29) % 12, 74); s.p('low', 'pizz', t, 1, 41 + (r - 41) % 12, 80); [s.p('str', 'pizz', t + k, .5, ch(r, q, 58, 3), 48) for k in (1, 2)]
        s.p('prc', 'wood', t, .2, 60, 60, .003); [s.p('prc', 'wood', t + k, .2, 72, 34, .003) for k in (.5, 1, 1.5, 2, 2.5)]; s.p('prc', 'taiko', t, .6, 38, 66 + sec * 10)
        if sec: pad(s, b, r, q, 40 + sec * 8, n=3)
        if sec >= 2: s.p('cho', 'aah', t, 3, ch(r, q, 60, 3), 40 + sec * 9)
        if b % 4 == 0: s.p('prc', 'bells', t, 3, 53, 46)
    line(s, 'solo', 'violin', 8, N, 74, pan=52); line(s, 'keys', 'celesta', 0, N, 54, 12); line(s, 'brs', 'horn', 16, N, 82, -12); line(s, 'str', 'strings', 24, N, 92, 0); line(s, 'brs', 'tpt', 24, N, 78, 0, pan=70); line(s, 'keys', 'glock', 24, N, 44, 12)
    return s
def intro():
    s = Song(76, 20); H = [(D, 'm'), (D, 'm'), (D, 'mM'), (D, 'dd'), (Bb, 'M'), (G, 'm'), (Eb, 'M'), (A, '7'), (D, 'm'), (Bb, 'M'), (G, 'm'), (A, '7'), (D, 'm'), (F, 'M'), (Eb, 'M'), (A, '7'), (Bb, 'M'), (G, 'm'), (A, '7'), (D, 'm')]
    for b, (r, q) in enumerate(H):
        t = b * 4; a = arp(r, q, 62); s.p('low', 'bass', t, 4, 38 if b < 4 else 26 + (r - 26) % 12, 56 + b); (b < 8 or b > 17) and [s.p('prc', 'wood', t + k, .2, 76 - 5 * (k % 2), 52, .002) for k in range(4)]
        for i in ([0, 3, 4] if b < 2 else range(8)): s.p('keys', 'piano' if b >= 8 else 'celesta', t + i / 2, 1.6, a[i] - (12 if b >= 8 else 0), 50 + b)
        if b >= 2: s.p('str', 'trem' if b < 8 else 'slow', t, 4, ch(r, q, 55, 4), 34 + b * 2)
        if b >= 8: s.p('cho', 'ooh' if b < 12 else 'aah', t, 4, ch(r, q, 57, 4), 36 + b * 2)
        if b >= 12: s.p('low', 'cello', t, 4, 38 + (r - 38) % 12, 80); s.p('prc', 'timp', t, 2, 38, 74); s.p('prc', 'taiko', t + 2, 1, 38, 66)
    s.p('prc', 'bells', 8, 4, 62, 88); s.p('prc', 'bells', 12, 4, 62, 60); line(s, 'solo', 'cello', 4, [(69, 3), (74, 1), (77, 2), (76, 1), (74, 1), (75, 3), (70, 1), (69, 4)], 80, -12); line(s, 'solo', 'violin', 8, TH, 84, pan=54); line(s, 'brs', 'horn', 12, TH[8:], 84, -12)
    line(s, 'solo', 'violin', 16, [(74, 3), (77, 1), (82, 2), (79, 2), (76, 4), (74, 4)], 74, pan=54); return s
ALL = dict(title=title, hub=hub, margine=margine, battle=battle, boss=boss, press=press, intro=intro)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:] or ALL: random.seed(1); render(ALL[n](), n, out)
