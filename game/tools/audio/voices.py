"""Battle voices, Japanese. Lines come from src/data/dossier.ts, spoken locally by Supertonic 3 (MIT code, OpenRAIL-M weights).
usage: python3 voices.py MODEL_DIR OUT_DIR [ids|all] [cues]   Each part has its own speaker, size (resampling moves pitch and throat together), pace and room."""
import sys, re, os, subprocess, numpy as np, sherpa_onnx as S, soundfile as sf
from pedalboard import Pedalboard, Reverb, HighpassFilter, Compressor, Gain, Distortion, Limiter, PeakFilter, LowpassFilter, PitchShift, LowShelfFilter, HighShelfFilter
M, OUT = sys.argv[1:3]; SRC = open(os.path.join(os.path.dirname(__file__), '../../src/data/dossier.ts'), encoding='utf8').read()
#        speaker, size (>1 = smaller, higher body), pace, drive dB, note
CAST = dict(rigo=(8, 1.05, 1.06, 6), alda=(1, .99, 1.04, 0), bodo=(7, .92, .92, 4), caslon=(5, .9, .92, 0), sibilla=(3, .93, .88, 0), ottavia=(0, 1.0, 1.1, 2), moro=(6, .93, .95, 5), zefiro=(4, 1.1, 1.14, 2), echo=(2, 1.1, .94, 0), tito=(4, 1.2, 1.16, 4), brusca=(1, .92, 1.12, 9), lazzaro=(7, .82, .84, 5), gemma=(3, 1.05, .98, 2), orfeo=(5, .98, .9, 0), numa=(9, .97, .97, 2))
CUE = dict(basic=(1.0, 2, .06, ''), skill=(.97, 1, .12, ''), hurt=(1.08, 6, .05, ''), ult=(.9, 5, 0, ''))
c = S.OfflineTtsConfig(model=S.OfflineTtsModelConfig(supertonic=S.OfflineTtsSupertonicModelConfig(**{k: f'{M}/{v}' for k, v in dict(duration_predictor='duration_predictor.onnx', text_encoder='text_encoder.onnx', vector_estimator='vector_estimator.onnx', vocoder='vocoder.onnx', tts_json='tts.json', unicode_indexer='unicode_indexer.bin', voice_style='voice.bin').items()}), num_threads=2, provider='cpu')); T = S.OfflineTts(c)
def trim(a, th=.012):
    e = np.convolve(np.abs(a), np.ones(400) / 400, 'same') > th; i = np.flatnonzero(e); return a[max(0, i[0] - 600):i[-1] + 2400] if len(i) else a
os.makedirs(OUT, exist_ok=True)
for id in (sys.argv[3].split(',') if len(sys.argv) > 3 and sys.argv[3] != 'all' else CAST):
    spk, size, pace, drv = CAST[id]; blk = SRC[re.search(rf'^\s*{id}: \{{', SRC, re.M).start():]
    for cue, (sp, push, wet, tag) in CUE.items():
        if len(sys.argv) > 4 and cue not in sys.argv[4].split(','): continue
        jp = re.search(rf"{cue}: \['([^']+)'", blk).group(1); g = S.GenerationConfig(); g.sid = spk; g.num_steps = 24; g.speed = sp * pace / size; g.extra = {'lang': 'ja'}; r = T.generate(tag + jp, g); sr = r.sample_rate; a = trim(np.asarray(r.samples, np.float32)); n = int(len(a) / size); a = np.interp(np.arange(n) * size, np.arange(len(a)), a).astype(np.float32)
        a = np.concatenate([a, np.zeros(int(sr * (.12 if cue == 'ult' else .35)), np.float32)]); fx = [HighpassFilter(90), Compressor(-24, 3.5, 4, 90), PeakFilter(2600, 2.5, .8)]
        if drv + push > 6: fx.append(Distortion(max(0, drv + push - 5)))
        if id == 'gemma': fx += [HighpassFilter(320), LowpassFilter(5200)] # she speaks through a set
        room = [LowShelfFilter(190, 3), HighShelfFilter(6500, 2)] if cue == 'ult' else [Reverb(room_size=.35, damping=.5, wet_level=wet, dry_level=.85)] # an Ultimate is said next to your ear: no room at all, chest and breath instead
        y = Pedalboard(fx + room + [Compressor(-16, 2, 5, 80)])(np.stack([a, a]), sr)
        if id == 'echo': d = int(sr * .021); e = PitchShift(-.35)(y, sr); y = y.copy(); y[:, d:] += .5 * e[:, :-d] # never quite one voice
        k = np.abs(y).max(); act = y[np.abs(y) > .02]; y = Pedalboard([Gain(float(20 * np.log10(.17 / np.sqrt((act ** 2).mean())))), Limiter(-1, 60)])(y, sr); w = f'{OUT}/{id}_{cue}.wav'; sf.write(w, y.mean(0), sr); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-ac', '1', '-c:a', 'libopus', '-b:a', '40k', w[:-3] + 'ogg'], check=True); print(id, cue, round(y.shape[1] / sr, 2), os.path.getsize(w[:-3] + 'ogg'), flush=True)
