// Sound: seven orchestral loops, forty effects, sixty lines of voice. All recorded offline by tools/audio, played here.
import { save } from './save';
import { pack } from './packs';
let ac: AudioContext | undefined, mus: GainNode, room: GainNode, duck: GainNode, fxg: GainNode, fxd: GainNode, vox: GainNode;
function setup(c: AudioContext) {
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18; comp.connect(c.destination);
  mus = c.createGain(); room = c.createGain(); duck = c.createGain(); fxg = c.createGain(); fxd = c.createGain(); vox = c.createGain(); mus.connect(room); room.connect(duck); fxg.connect(fxd); for (const g of [duck, fxd, vox]) g.connect(comp);
}
export function unlock() {
  if (!ac) { try { ac = new AudioContext({ latencyHint: 'interactive' }); } catch { return; } setup(ac); volumes(); void bank('sfx'); void bank('voice'); if (want) void start(want); }
  if (ac.state === 'suspended' && !document.hidden) void ac.resume();
}
export function volumes() { if (!ac) return; const s = save().set, t = ac.currentTime; mus.gain.setTargetAtTime(s.music * 0.5, t, 0.1); fxg.gain.setTargetAtTime(s.sfx * 0.9, t, 0.05); vox.gain.setTargetAtTime((s.voice ?? 0.8) * 1.5, t, 0.05); }
export const setActive = (v: boolean) => { if (ac) void (v ? ac.resume() : ac.suspend()); };
document.addEventListener('visibilitychange', () => setActive(!document.hidden));
// ------------------------------------------------ banks: many short clips in one file, decoded on first use
interface Bank { d: Uint8Array<ArrayBuffer>; h: Record<string, [number, number]>; at: number; buf: Map<string, Promise<AudioBuffer>> }
const banks: Partial<Record<'sfx' | 'voice', Promise<Bank>>> = {};
function bank(n: 'sfx' | 'voice') { return (banks[n] ??= pack(n + '.bin').then(async d => { const l = new DataView(d.buffer, d.byteOffset).getUint32(0, true), b: Bank = { d, h: JSON.parse(new TextDecoder().decode(d.subarray(4, 4 + l))), at: 4 + l, buf: new Map() }; if (n === 'sfx') for (const k of Object.keys(b.h)) await clip(b, k).catch(() => {}); return b; })); }
function clip(b: Bank, k: string) { let p = b.buf.get(k); if (!p) { const [o, l] = b.h[k]; b.buf.set(k, (p = ac!.decodeAudioData(b.d.slice(b.at + o, b.at + o + l).buffer))); } return p; }
export type Sfx = 'tap' | 'back' | 'step' | 'dash' | 'slash' | 'hit' | 'crit' | 'break' | 'heal' | 'buff' | 'debuff' | 'shield' | 'ult' | 'sign' | 'ko' | 'win' | 'lose' | 'roll' | 'r3' | 'r4' | 'r5' | 'page' | 'type' | 'coin' | 'no' | 'enter' | 'turn' | 'charge' | 'wipe' | 'tick' | 'bell' | 'drip' | 'heart' | 'fire' | 'crack' | 'riser' | 'lever' | 'ratchet' | 'rip';
/** What a finger does stays under what the world does. */
const SOFT: Partial<Record<Sfx, number>> = { tap: 0.36, back: 0.36, no: 0.45 };
const lastS: Partial<Record<Sfx, number>> = {}, VARY = new Set<Sfx>(['tap', 'step', 'dash', 'slash', 'hit', 'crit', 'page', 'type', 'ratchet', 'crack', 'tick']);
/** `rate` bends the pitch; returns a stopper for long ones. */
export function sfx(n: Sfx, rate = 1, vol = 1, from = 0): () => void {
  if (!ac || ac.state !== 'running' || save().set.sfx <= 0) return () => {}; const c = ac, t = c.currentTime; if (t - (lastS[n] ?? 0) < 0.035) return () => {}; lastS[n] = t; let src: AudioBufferSourceNode | undefined, g: GainNode | undefined, off = false;
  void bank('sfx').then(b => clip(b, n)).then(u => { if (off || c.currentTime - t > 0.25) return; src = c.createBufferSource(); src.buffer = u; src.playbackRate.value = rate * (VARY.has(n) ? 0.92 + Math.random() * 0.16 : 1); g = c.createGain(); g.gain.value = vol * (SOFT[n] ?? 1); src.connect(g); g.connect(fxg); src.start(0, from); }).catch(() => {});
  return () => { off = true; if (g && src) { g.gain.setTargetAtTime(0, c.currentTime, 0.06); src.stop(c.currentTime + 0.4); } };
}
// ------------------------------------------------ voice: one mouth at a time, the music steps back
let mouth: AudioBufferSourceNode | undefined, prio = 0;
export type Cue = 'basic' | 'skill' | 'hurt' | 'ult';
/** `part` speaks only a stretch of the line, in seconds: a film can hold the last word back. */
export function voice(id: string, cue: Cue, p = { hurt: 1, basic: 2, skill: 3, ult: 4 }[cue], part?: [number, number]): boolean {
  if (!ac || ac.state !== 'running' || (save().set.voice ?? 0.8) <= 0 || (mouth && p <= prio)) return false; const c = ac, t = c.currentTime; prio = p;
  void bank('voice').then(b => clip(b, `${id}_${cue}`)).then(u => { if (c.currentTime - t > 0.5) { if (!mouth) prio = 0; return; } try { mouth?.stop(); } catch { /* already over */ } const s = c.createBufferSource(); s.buffer = u; if (part) { const g = c.createGain(), n = c.currentTime, d = Math.min(part[1], u.duration) - part[0]; g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(1, n + 0.012); g.gain.setValueAtTime(1, n + d - 0.02); g.gain.linearRampToValueAtTime(0, n + d); s.connect(g); g.connect(vox); s.start(n, part[0], d); } else { s.connect(vox); s.start(); } mouth = s; const ult = cue === 'ult'; if (part) { s.onended = () => { if (mouth === s) { mouth = undefined; prio = 0; } }; return; } duck.gain.setTargetAtTime(ult ? 0.3 : 0.5, c.currentTime, 0.06); fxd.gain.setTargetAtTime(ult ? 0.5 : 1, c.currentTime, 0.05); s.onended = () => { if (mouth !== s) return; mouth = undefined; prio = 0; duck.gain.setTargetAtTime(1, c.currentTime, 0.35); fxd.gain.setTargetAtTime(1, c.currentTime, 0.12); }; }).catch(() => { prio = 0; }); return true;
}
// ------------------------------------------------ music: seamless loops, crossfaded
/** Loop lengths in seconds; every file carries 0.4 s of lead-in. */
const LEN = { title: 72, hub: 62.6087, margine: 72.7273, battle: 66.6667, boss: 67.6923, press: 48, intro: 63.1579 } as const, LEAD = 0.4;
export type SongId = keyof typeof LEN; const songs = new Map<SongId, Promise<AudioBuffer>>();
let want: SongId | undefined, playing: SongId | undefined, cur: { s: AudioBufferSourceNode; g: GainNode } | undefined;
function load(id: SongId) { let p = songs.get(id); if (p) songs.delete(id); else p = pack(`music/${id}.ogg`).then(d => ac!.decodeAudioData(d.slice().buffer)); songs.set(id, p); p.catch(() => songs.delete(id)); while (songs.size > 2) songs.delete(songs.keys().next().value!); return p; }
function fade(sec: number) { if (!cur || !ac) return; const { s, g } = cur, t = ac.currentTime; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + sec); s.stop(t + sec + 0.05); cur = undefined; playing = undefined; }
async function start(id: SongId) { if (!ac || playing === id) return; const u = await load(id).catch(() => undefined); if (!u || want !== id || playing === id) return; const quick = id === 'battle' || id === 'boss'; fade(quick ? 0.35 : 1.4); const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; s.buffer = u; s.loop = true; s.loopStart = LEAD; s.loopEnd = LEAD + LEN[id]; g.gain.setValueAtTime(quick ? 1 : 0, t); if (!quick) g.gain.linearRampToValueAtTime(1, t + 1.6); s.connect(g); g.connect(mus); s.start(t, LEAD); cur = { s, g }; playing = id; }
export function music(id?: SongId) { if (id === want) return; want = id; if (!ac) return; if (id) void start(id); else fade(1); }
/** No music at all until told otherwise, whatever the other faders do. */
export function mute(on: boolean) { if (!ac) return; const t = ac.currentTime; room.gain.cancelScheduledValues(t); room.gain.setValueAtTime(room.gain.value, t); room.gain.linearRampToValueAtTime(on ? 0 : 1, t + (on ? 0.22 : 0.7)); }
/** Holds the music down for a moment: silence before something falls. */
export function hush(sec: number, to = 0.12) { if (!ac) return; const t = ac.currentTime; duck.gain.cancelScheduledValues(t); duck.gain.setTargetAtTime(to, t, 0.08); duck.gain.setTargetAtTime(1, t + sec, 0.5); }
/** Nothing but the voice for `sec`, then the film's own level until `rest`, then the music is back. */
export function still(sec: number, rest: number, to = 0.22) { if (!ac) return; const t = ac.currentTime; for (const g of [duck.gain, fxd.gain]) { g.cancelScheduledValues(t); g.setTargetAtTime(0, t, 0.008); } fxd.gain.setTargetAtTime(1, t + sec, 0.02); duck.gain.setTargetAtTime(to, t + sec, 0.05); duck.gain.setTargetAtTime(1, t + Math.max(sec, rest), 0.5); }
export function buzz(p: 'light' | 'medium' | 'heavy' | 'success' = 'light') { if (!save().set.haptic) return; if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'haptic', data: p })); else navigator.vibrate?.({ light: 8, medium: 18, heavy: 35, success: 24 }[p]); }
