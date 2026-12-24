import * as THREE from 'three';
import { load } from '../src/core/save';
import { FILMS } from '../src/battle/ult';
import { light, prepare } from '../src/battle/film';
import { SHADOW, VU } from '../src/gfx/actor';
import { U } from '../src/gfx/toon';
load(); const q = new URLSearchParams(location.search), ids = (q.get('id') ?? 'rigo').split(','), N = +(q.get('n') ?? 8), W = +(q.get('w') ?? 230), H = Math.round(W * 2.16), T0 = +(q.get('a') ?? 0.1), T1 = q.get('b');
await Promise.all(['Anton', 'Abril Fatface', 'Grenze', 'Special Elite', 'Firma'].map(f => document.fonts.load(`40px "${f}"`)));
const o = document.getElementById('o') as HTMLCanvasElement; o.width = W * N; o.height = H * ids.length; const x = o.getContext('2d')!, r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.setSize(W, H, false); VU.o.res.value.set(W, H); VU.o.width.value = 1.1; VU.u.dotS.value = 1; U.dot.value = 2.2;
for (const [j, id] of ids.entries()) {
  const R = await prepare(id, FILMS[id], document.getElementById('top')!); R.cam.aspect = W / H; light(R); R.hold = true; let t = 0; const end = T1 ? +T1 : R.end - 0.05;
  for (let i = 0; i < N; i++) { const T = T0 + (end - T0) * i / Math.max(1, N - 1); while (t < T) { R.update(1 / 60); t += 1 / 60; } const f = R.focus(); SHADOW.on = true; SHADOW.aim(f[0], f[1]); SHADOW.render(r, R.scene); r.render(R.scene, R.cam); x.drawImage(r.domElement, i * W, j * H); x.fillStyle = '#fff'; x.fillText(t.toFixed(2), i * W + 4, j * H + 12); }
  R.dispose();
}
document.title = 'done'; (window as unknown as { ok: boolean }).ok = true;
