// Audio interamente sintetizzato: musica ed effetti senza un solo file.
import { save } from './save';
import { rng } from './rng';
let ac: AudioContext | undefined, mus: GainNode, fxg: GainNode, noise: AudioBuffer, verb: ConvolverNode;
type Ctx = BaseAudioContext;
function setup(c: Ctx, out: AudioNode) {
  mus = c.createGain(); fxg = c.createGain(); const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; mus.connect(comp); fxg.connect(comp); comp.connect(out);
  noise = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = noise.getChannelData(0), r = rng(1); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
  const ir = c.createBuffer(2, c.sampleRate * 1.1, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (r() * 2 - 1) * Math.pow(1 - i / q.length, 3.4); } verb = c.createConvolver(); verb.buffer = ir; const w = c.createGain(); w.gain.value = 0.22; verb.connect(w); w.connect(comp);
}
export function unlock() {
  if (!ac) { try { ac = new AudioContext({ latencyHint: 'interactive' }); } catch { return; } setup(ac, ac.destination); volumes(); setInterval(sched, 60); }
  if (ac.state === 'suspended') void ac.resume();
}
export function volumes() { if (!ac) return; const s = save().set; mus.gain.setTargetAtTime(s.music * 0.5, ac.currentTime, 0.1); fxg.gain.setTargetAtTime(s.sfx * 0.7, ac.currentTime, 0.05); }
export const setActive = (v: boolean) => { if (ac) void (v ? ac.resume() : ac.suspend()); };
document.addEventListener('visibilitychange', () => setActive(!document.hidden));

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
function tone(c: Ctx, t: number, f: number, d: number, v: number, o: { type?: OscillatorType; to?: number; cut?: number; cutTo?: number; q?: number; a?: number; out?: AudioNode; wet?: number; det?: number } = {}) {
  const s = c.createOscillator(), g = c.createGain(); s.type = o.type ?? 'sine'; s.frequency.setValueAtTime(f, t); if (o.to) s.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + d); if (o.det) s.detune.value = o.det;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a ?? 0.004)); g.gain.exponentialRampToValueAtTime(0.0008, t + d); let n: AudioNode = s;
  if (o.cut) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.Q.value = o.q ?? 1; l.frequency.setValueAtTime(o.cut, t); if (o.cutTo) l.frequency.exponentialRampToValueAtTime(o.cutTo, t + d); s.connect(l); n = l; }
  n.connect(g); g.connect(o.out ?? fxg); if (o.wet) { const w = c.createGain(); w.gain.value = o.wet; g.connect(w); w.connect(verb); } s.start(t); s.stop(t + d + 0.03);
}
function hiss(c: Ctx, t: number, d: number, v: number, f: number, o: { type?: BiquadFilterType; to?: number; q?: number; out?: AudioNode } = {}) {
  const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise; s.loop = true; b.type = o.type ?? 'bandpass'; b.frequency.setValueAtTime(f, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + d); b.Q.value = o.q ?? 0.8; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(b); b.connect(g); g.connect(o.out ?? fxg); s.start(t, Math.random() * 0.7); s.stop(t + d + 0.02);
}
export type Sfx = 'tap' | 'back' | 'step' | 'dash' | 'slash' | 'hit' | 'crit' | 'break' | 'heal' | 'buff' | 'debuff' | 'shield' | 'ult' | 'sign' | 'ko' | 'win' | 'lose' | 'roll' | 'r3' | 'r4' | 'r5' | 'page' | 'type' | 'coin' | 'no' | 'enter' | 'turn' | 'charge' | 'wipe';
let lastS: Partial<Record<Sfx, number>> = {};
export function sfx(n: Sfx) {
  if (!ac || ac.state !== 'running' || save().set.sfx <= 0) return; const c = ac, t = c.currentTime; if (t - (lastS[n] ?? 0) < 0.03) return; lastS[n] = t; const j = 0.94 + Math.random() * 0.12;
  const seq = (ns: number[], gap: number, d: number, v: number, ty: OscillatorType = 'triangle') => ns.forEach((m, i) => tone(c, t + i * gap, hz(m), d, v, { type: ty, wet: 0.5 }));
  switch (n) {
    case 'tap': hiss(c, t, 0.05, 0.5, 2600); tone(c, t, 520 * j, 0.07, 0.25, { type: 'square', to: 860, cut: 3000 }); break; case 'back': hiss(c, t, 0.06, 0.4, 1200); tone(c, t, 520, 0.09, 0.2, { type: 'square', to: 260, cut: 2000 }); break;
    case 'step': hiss(c, t, 0.045, 0.16, 900 * j); break; case 'dash': hiss(c, t, 0.24, 0.6, 700, { to: 4200 }); break; case 'slash': hiss(c, t, 0.17, 0.8, 5200 * j, { to: 900, q: 1.6 }); tone(c, t, 1500 * j, 0.1, 0.12, { type: 'sawtooth', to: 300 }); break;
    case 'hit': hiss(c, t, 0.12, 0.9, 1400 * j); tone(c, t, 190 * j, 0.16, 0.8, { to: 50 }); break; case 'crit': hiss(c, t, 0.2, 1, 2600); tone(c, t, 240, 0.26, 1, { to: 40 }); tone(c, t, 1760, 0.3, 0.2, { type: 'square', to: 880, wet: 0.6 }); break;
    case 'break': hiss(c, t, 0.5, 1, 3800, { to: 300 }); tone(c, t, 320, 0.5, 0.9, { type: 'sawtooth', to: 40, cut: 1800 }); [88, 91, 95, 100].forEach((m, i) => tone(c, t + i * 0.03, hz(m), 0.5, 0.12, { type: 'square', wet: 0.8 })); break;
    case 'heal': seq([72, 76, 79, 84], 0.06, 0.5, 0.2, 'sine'); break; case 'buff': seq([67, 71, 74, 79], 0.045, 0.3, 0.16); break; case 'debuff': seq([67, 63, 60, 55], 0.05, 0.3, 0.16, 'sawtooth'); break; case 'shield': tone(c, t, 330, 0.4, 0.35, { type: 'triangle', to: 660, wet: 0.6 }); hiss(c, t, 0.2, 0.3, 5000); break;
    case 'ult': hiss(c, t, 0.7, 0.8, 300, { to: 6000 }); [48, 55, 60, 63, 67].forEach(m => tone(c, t, hz(m), 0.9, 0.16, { type: 'sawtooth', cut: 500, cutTo: 5000, wet: 0.6 })); break; case 'sign': hiss(c, t, 0.35, 0.7, 6000, { to: 1500, q: 3 }); tone(c, t + 0.2, 90, 0.5, 0.9, { to: 35 }); break;
    case 'ko': tone(c, t, 300, 0.6, 0.5, { type: 'sawtooth', to: 40, cut: 1200 }); hiss(c, t, 0.5, 0.5, 700, { to: 150 }); break; case 'win': seq([60, 63, 67, 70, 75, 79], 0.085, 0.8, 0.22, 'sawtooth'); break; case 'lose': seq([60, 58, 55, 51, 48], 0.16, 0.9, 0.2); break;
    case 'roll': for (let i = 0; i < 26; i++) hiss(c, t + i * (0.03 + i * 0.0022), 0.04, 0.5, 900 + (i % 2) * 700, { q: 4 }); tone(c, t, 60, 2, 0.5, { type: 'sawtooth', to: 140, cut: 300 }); break; case 'r3': hiss(c, t, 0.12, 0.5, 2000); tone(c, t, 440, 0.2, 0.2); break; case 'r4': seq([64, 68, 71, 76], 0.05, 0.7, 0.2); break;
    case 'r5': seq([60, 64, 67, 71, 74, 79, 83, 86], 0.055, 1.6, 0.2, 'sawtooth'); hiss(c, t, 1.2, 0.5, 3000, { to: 9000 }); tone(c, t, 65, 1.2, 0.9, { to: 32 }); break; case 'page': hiss(c, t, 0.16, 0.5, 2400, { to: 5200, q: 0.5 }); break; case 'type': hiss(c, t, 0.02, 0.2, 3400 * j, { q: 3 }); break;
    case 'coin': seq([84, 91], 0.06, 0.25, 0.16, 'square'); break; case 'no': tone(c, t, 160, 0.16, 0.4, { type: 'square', cut: 900 }); break; case 'enter': hiss(c, t, 0.4, 0.9, 500, { to: 5000 }); seq([48, 55, 58, 63], 0.03, 0.7, 0.24, 'sawtooth'); break; case 'turn': tone(c, t, 880, 0.12, 0.14, { type: 'triangle', to: 1320 }); break;
    case 'charge': tone(c, t, 60, 1.3, 0.6, { type: 'sawtooth', to: 380, cut: 400, cutTo: 3500 }); break; case 'wipe': hiss(c, t, 0.32, 0.9, 900, { to: 7000, q: 0.6 }); tone(c, t + 0.1, 110, 0.25, 0.6, { to: 45 }); break;
  }
}
// ------------------------------------------------ musica
interface Song { bpm: number; swing: number; ch: number[][]; bass: string; kick: string; snare: string; hat: string; comp: string; lead: number; seed: number; bv: number; brass?: string; scale: number[]; leadV: number }
const DOR = [0, 2, 3, 5, 7, 9, 10], AEO = [0, 2, 3, 5, 7, 8, 10], HAR = [0, 2, 3, 5, 7, 8, 11];
export type SongId = 'title' | 'hub' | 'margine' | 'battle' | 'boss' | 'press';
const SONGS: Record<SongId, Song> = { // accordi: [basso, ...voci] in MIDI
  title: { bpm: 96, swing: 0.16, seed: 11, scale: DOR, ch: [[38, 60, 65, 69, 72], [43, 59, 65, 69, 74], [36, 58, 64, 67, 74], [45, 61, 67, 70, 73]], bass: 'x..x..x.x.x..x..', kick: 'x.....x.x.......', snare: '....x.......x..x', hat: 'x.x.x.xxx.x.x.x.', comp: '...x......x.....', lead: 0.42, leadV: 0.075, bv: 0.3 },
  hub: { bpm: 88, swing: 0.2, seed: 23, scale: DOR, ch: [[33, 60, 64, 67, 71], [38, 60, 65, 69, 76], [31, 59, 62, 65, 69], [36, 59, 64, 67, 74]], bass: 'x...x.x...x.x...', kick: 'x.........x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.xx', comp: 'x.....x...x.....', lead: 0.3, leadV: 0.055, bv: 0.26 },
  margine: { bpm: 106, swing: 0.08, seed: 37, scale: AEO, ch: [[40, 59, 62, 67, 71], [36, 59, 64, 67, 71], [33, 60, 64, 67, 72], [35, 57, 63, 66, 71]], bass: 'x.x...x.x.x...x.', kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', comp: '..x.....x..x....', lead: 0.26, leadV: 0.06, bv: 0.28 },
  battle: { bpm: 138, swing: 0.06, seed: 58, scale: DOR, ch: [[40, 62, 66, 67, 71], [40, 62, 66, 67, 71], [43, 62, 65, 69, 74], [42, 61, 64, 69, 73]], bass: 'x.xx.x.xx.xx.xx.', kick: 'x..x..x.x..x....', snare: '....x..x.x..x...', hat: 'xxxxxxxxxxxxxxxx', comp: 'x..x....x..x..x.', lead: 0.46, leadV: 0.085, bv: 0.34, brass: 'x..x............' },
  boss: { bpm: 152, swing: 0, seed: 71, scale: HAR, ch: [[38, 62, 65, 69, 74], [34, 62, 65, 70, 74], [43, 62, 67, 70, 74], [45, 61, 64, 67, 73]], bass: 'xxx.xxx.xxx.xx.x', kick: 'x.x...x.x.x...x.', snare: '....x.......x.xx', hat: 'x.xxx.xxx.xxx.xx', comp: 'x...x...x..x..x.', lead: 0.5, leadV: 0.085, bv: 0.36, brass: 'x.....x...x.....' },
  press: { bpm: 112, swing: 0.12, seed: 90, scale: DOR, ch: [[41, 60, 63, 68, 72], [39, 58, 63, 67, 72], [37, 60, 65, 68, 72], [36, 58, 64, 67, 70]], bass: 'x..x..x...x.x...', kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x.x.x...x.x.xx', comp: 'x..x..x.........', lead: 0.36, leadV: 0.07, bv: 0.3 },
};
let song: Song | undefined, songId: SongId | undefined, next = 0, step = 0;
/** Melodia: motivo di 2 battute generato una volta dal seme, poi variato. Riconoscibile, non casuale. */
const motifs = new Map<Song, (number | null)[]>();
function motif(s: Song) { let m = motifs.get(s); if (!m) { const r = rng(s.seed); let d = 7; m = Array.from({ length: 32 }, (_, i) => { if (r() > s.lead * (i % 4 === 0 ? 1.7 : i % 2 ? 0.6 : 1)) return null; d = Math.max(3, Math.min(13, d + Math.round((r() - 0.5) * 5))); return d; }); motifs.set(s, m); } return m; }
function play16(c: Ctx, s: Song, n: number, t: number) {
  const i = n % 16, bar = Math.floor(n / 16), ch = s.ch[bar % 4], sec = 60 / s.bpm / 4, sect = Math.floor(bar / 4) % 4, o = { out: mus }, root = s.ch[0][0] % 12; if (i % 2) t += sec * s.swing * 2;
  if (s.kick[i] === 'x' && !(sect === 3 && bar % 4 === 0)) { tone(c, t, 130, 0.2, 0.75, { ...o, to: 42 }); hiss(c, t, 0.015, 0.2, 3000, o); }
  if (s.snare[i] === 'x' && (i === 4 || i === 12 || bar % 2)) { const g = i === 4 || i === 12 ? 1 : 0.3; hiss(c, t, 0.15, 0.42 * g, 2300, o); tone(c, t, 210, 0.1, 0.3 * g, { ...o, to: 140, type: 'triangle' }); }
  if (s.hat[i] === 'x') hiss(c, t, i % 8 === 6 ? 0.13 : 0.035, i % 4 === 0 ? 0.15 : 0.085, 8800, { type: 'highpass', ...o });
  if (s.bass[i] === 'x') { const k = i % 16 >= 12 && bar % 2 ? [0, 7, 10, 12][i % 4] : i % 8 === 6 ? 12 : i % 8 === 3 ? 7 : 0; tone(c, t, hz(ch[0] + k), sec * 1.9, s.bv, { ...o, type: 'sawtooth', cut: 1000, cutTo: 160, q: 5 }); tone(c, t, hz(ch[0] + k), sec * 1.7, s.bv * 0.7, o); }
  if (s.comp[i] === 'x') for (const m of ch.slice(1)) { tone(c, t, hz(m), sec * 5, 0.055, { ...o, wet: 0.4 }); tone(c, t, hz(m) * 2, sec * 1.6, 0.02, { ...o, type: 'triangle' }); tone(c, t, hz(m) * 7, 0.05, 0.008, o); }
  if (s.brass?.[i] === 'x' && (bar % 4 === 3 || sect === 2)) for (const m of ch.slice(1)) for (const det of [-9, 9]) tone(c, t, hz(m), sec * 2.2, 0.034, { ...o, type: 'sawtooth', det, cut: 700, cutTo: 3600, a: 0.02, wet: 0.3 });
  const m = motif(s)[(n + (sect === 2 ? 16 : 0)) % 32]; if (m !== null && sect !== 0) { const deg = m + (sect === 3 ? 2 : 0), oct = Math.floor(deg / 7), f = 60 + root + (root > 6 ? -12 : 0) + s.scale[deg % 7] + oct * 12; tone(c, t, hz(f), sec * 3, s.leadV, { ...o, type: 'square', cut: 2600, cutTo: 700, a: 0.012, wet: 0.5 }); tone(c, t, hz(f), sec * 3.4, s.leadV * 0.8, { ...o, type: 'triangle', det: 7, wet: 0.4 }); }
}
function sched() { if (!ac || !song || ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + 0.05; while (next < ac.currentTime + 0.22) { play16(ac, song, step++, next); next += 60 / song.bpm / 4; } }
export function music(id?: SongId) { if (id === songId) return; songId = id; song = id ? SONGS[id] : undefined; step = 0; if (ac) next = ac.currentTime + 0.12; }
/** Render offline per i test: verifica livelli e assenza di clipping. */
export async function renderSong(id: SongId, sec = 14) { const c = new OfflineAudioContext(2, 44100 * sec, 44100), k = [mus, fxg, noise, verb] as const; setup(c, c.destination); mus.gain.value = 0.5; const s = SONGS[id]; let t = 0.05, n = 16 * 4; while (t < sec - 1) { play16(c, s, n++, t); t += 60 / s.bpm / 4; } const b = await c.startRendering(); [mus, fxg, noise, verb] = k as any; const d = b.getChannelData(0); let p = 0, e = 0; for (const v of d) { p = Math.max(p, Math.abs(v)); e += v * v; } return { peak: +p.toFixed(3), rms: +Math.sqrt(e / d.length).toFixed(3) }; }
export function buzz(p: 'light' | 'medium' | 'heavy' | 'success' = 'light') { if (!save().set.haptic) return; if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'haptic', data: p })); else navigator.vibrate?.({ light: 8, medium: 18, heavy: 35, success: 24 }[p]); }
