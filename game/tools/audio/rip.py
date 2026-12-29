"""rip.py out.ogg : a sheet of paper torn in one pull. Hundreds of fibres letting go, faster and faster, over the breath of the tear."""
import sys, subprocess as sp, numpy as np
from scipy.signal import butter, sosfilt
R = np.random.default_rng(12); S = 48000; N = int(.62 * S); t = np.arange(N) / S; bp = lambda y, a, b: sosfilt(butter(2, [a, b], 'band', fs=S, output='sos'), y)
env = np.clip(t / .05, 0, 1) * np.where(t < .43, .55 + .45 * (t / .43) ** 1.5, np.exp(-(t - .43) / .035)); y = np.zeros((N, 2))
for _ in range(620):
    at = R.beta(1.5, 1.05) * .46; i = int(at * S); L = int(R.uniform(.0008, .0052) * S); g = R.standard_normal(L) * np.exp(-np.arange(L) / (L * .28)) * R.pareto(2.6) * .5; p = R.uniform(.25, .75); m = min(L, N - i); y[i:i + m] += (g[:m, None] * [1 - p, p])
y = np.stack([bp(y[:, k], 700, 8200) + .5 * bp(R.standard_normal(N), 1400, 6500) * .35 + .5 * bp(R.standard_normal(N), 180, 700) * .35 for k in (0, 1)], 1) * env[:, None]
y = np.tanh(y / np.quantile(np.abs(y), .995) * .9) * .8
sp.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(S), '-i', '-', '-c:a', 'libopus', '-b:a', '80k', sys.argv[1]], input=y.astype('<f4').tobytes(), check=True)
