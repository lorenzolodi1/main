import * as THREE from 'three';
import { mkCanvas } from '../art/atlas';
import { BONE, INK, rgb } from '../art/draw';
import { rng } from '../core/rng';

THREE.ColorManagement.enabled = false; // lavoriamo direttamente in sRGB: i colori sono quelli della tavolozza
export const U: Record<string, THREE.IUniform> & { time: { value: number }; dot: { value: number }; fog: { value: THREE.Color }; fogR: { value: THREE.Vector2 }; hero: { value: THREE.Vector3 } } = { time: { value: 0 }, dot: { value: 6 }, fog: { value: new THREE.Color(BONE) }, fogR: { value: new THREE.Vector2(16, 34) }, hero: { value: new THREE.Vector3() }, sun: { value: new THREE.Vector3(0.55, 0.75, 0.42).normalize() }, shade: { value: new THREE.Color('#1a0e2c') }, lamps: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -99, 0, 0.01)) }, lampC: { value: Array.from({ length: 8 }, () => new THREE.Color(0, 0, 0)) }, wKey: { value: new THREE.Color('#b9a8c4') }, wAmb: { value: new THREE.Color('#3a2c4c') }, stain: { value: 0.3 }, stainC: { value: new THREE.Color('#1a0710') }, shT: { value: null }, shM: { value: new THREE.Matrix4() }, shOn: { value: 0 }, lDir: { value: new THREE.Vector3(-0.42, 0.62, 0.72) } };

export const NOISE = `float h2(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=p.x*(p.y+33.33)+p.y*(p.x+33.33); return fract((p.x+p.y)*p.x); } float n2(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); } float fbm(vec2 p){ return n2(p)*.5+n2(p*2.1+7.)*.28+n2(p*4.3+3.)*.15+n2(p*9.1)*.07; }`;
/** The same noise printed once, on a plate of 1024 dots, instead of worked out four times over for every point of the screen. Good for -12..20, mirrored beyond. */
export const PLATE = { value: null as THREE.Texture | null };
const LOOK = NOISE.replace(/float fbm\(vec2 p\)\{.*$/s, 'uniform sampler2D plate; float fbm(vec2 p){ return texture2D(plate,(p+12.)/32.).r; }');
export function printPlate(r: THREE.WebGLRenderer) {
  const t = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, format: THREE.RedFormat, wrapS: THREE.MirroredRepeatWrapping, wrapT: THREE.MirroredRepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), g = new THREE.PlaneGeometry(2, 2), m = new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `precision highp float; varying vec2 v; ${NOISE} void main(){ gl_FragColor=vec4(fbm(v*32.-12.),0.,0.,1.); }` });
  const s = new THREE.Scene(); s.add(new THREE.Mesh(g, m)); r.setRenderTarget(t); r.render(s, new THREE.Camera()); r.setRenderTarget(null); g.dispose(); m.dispose(); PLATE.value = t.texture;
}
/** World ink: hard light, true cast shadows, lamps in posterised pools, hatching where the light fails. */
export const toonMat = () => new THREE.ShaderMaterial({
  uniforms: { ...U, sheet: { value: sheet() }, plate: PLATE },
  vertexShader: `#ifdef USE_INSTANCING
#define IM instanceMatrix
#else
#define IM mat4(1.)
#endif
attribute vec4 tint; varying vec4 vC; varying vec2 vUv; varying vec3 vN,vW; varying vec4 vS; uniform float time; uniform mat4 shM;
    void main(){ vC=tint; vUv=uv; vN=normalize(mat3(modelMatrix*IM)*normal); vec4 w=modelMatrix*IM*vec4(position,1.); w.x+=tint.a*sin(time*1.7+w.z*1.3+w.y)*.16; w.z+=tint.a*cos(time*1.3+w.x)*.1; vW=w.xyz; vS=shM*vec4(w.xyz+vN*.03,1.); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `precision highp float; varying vec4 vC; varying vec2 vUv; varying vec3 vN,vW; varying vec4 vS; uniform sampler2D sheet,shT; uniform vec3 lDir,fog,shade,hero,wKey,wAmb,stainC; uniform vec2 fogR; uniform float dot,shOn,stain,time; uniform vec4 lamps[8]; uniform vec3 lampC[8]; ${LOOK}
    float shad(){ if(shOn<.5) return 1.; vec3 q=vS.xyz/vS.w*.5+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.) return 1.; float s=0.; vec2 t=vec2(1./float(textureSize(shT,0).x)); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-.5:.5,(i==0||i==2)?-.5:.5)*t; s+=step(q.z-.002,texture2D(shT,q.xy+o).r); } return smoothstep(.2,.8,s*.25); }
    void main(){ vec3 N=normalize(vN); vec3 b=vC.rgb*texture2D(sheet,vUv).rgb,b0=b; vec2 g=N.y>.5?vW.xz:vec2(vW.x+vW.z,vW.y); float n=fbm(g*.55+3.); b*=.72+.5*n;
      if(stain>.01){ float q=fbm(g*.42+11.); float e=smoothstep(.0,.012,q-(.72-stain*.2)); b=mix(b,stainC,e*(N.y>.5?.92:.6)); }
      if(abs(N.y)<.5) b*=mix(.42,1.,smoothstep(-.2,2.2,vW.y));
      float nl=N.x*lDir.x+N.y*lDir.y+N.z*lDir.z; float lit=smoothstep(.02,.05,nl)*shad(); vec3 o=mix(b*wAmb,b*wKey,lit);
      vec2 fc=gl_FragCoord.xy/dot; vec2 hq=fract(vec2(fc.x+fc.y,fc.x-fc.y)*.7071)-.5; float ht=length(hq)*1.3; vec3 L=vec3(0.); float best=0.;
      for(int i=0;i<8;i++){ vec3 d=lamps[i].xyz-vW; float r=length(d)/lamps[i].w; if(r<1.){ float f=(1.-r)*(1.-r)*(.35+.9*max(0.,(N.x*d.x+N.y*d.y+N.z*d.z)/length(d))); f=(floor(f*5.+ht*.55)+.0)/5.; L+=lampC[i]*f; best=max(best,f); } }
      o+=b*L*1.9; float dk=1.-lit*.75-min(1.,best*2.4); float hl=abs(fract((fc.x*1.9+fc.y*1.9)*.23)-.5)*2.; o=mix(o,o*.42,step(hl,dk*.55-.12)*(1.-lit));
      if(vC.r>.996) o=b0*(.93+.07*sin(time*9.+vW.x*7.)); float h=length(vW.xz-hero.xz); float f=smoothstep(fogR.x,fogR.y,h); f=max(f,smoothstep(-.3,-4.5,vW.y)*.9); o=mix(o,fog,f); gl_FragColor=vec4(o,1.); }`,
});
let mat: THREE.ShaderMaterial | undefined; const theToon = () => (mat ??= toonMat());
const hullMat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide,
  vertexShader: `#ifdef USE_INSTANCING
#define IM instanceMatrix
#else
#define IM mat4(1.)
#endif
attribute float wind; varying vec3 vW; uniform float time; void main(){ vec4 w=modelMatrix*IM*vec4(position,1.); w.x+=wind*sin(time*1.7+w.z*1.3+w.y)*.16; w.z+=wind*cos(time*1.3+w.x)*.1; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vW; uniform vec3 fog,hero; uniform vec2 fogR; void main(){ float h=length(vW.xz-hero.xz); float f=max(smoothstep(fogR.x,fogR.y,h)*.95,smoothstep(-.3,-4.5,vW.y)*.85); gl_FragColor=vec4(mix(vec3(.03,.02,.045),fog,f),1.); }` });
/** Up to eight lamps per place: [x, y, z, radius, colour]. */
export function lampsAt(l: readonly (readonly [number, number, number, number, string])[]) { const P = U.lamps.value as THREE.Vector4[], C = U.lampC.value as THREE.Color[]; for (let i = 0; i < 8; i++) { const q = l[i]; if (q) { P[i].set(q[0], q[1], q[2], q[3]); C[i].set(q[4]); } else { P[i].set(0, -99, 0, 0.01); C[i].set(0, 0, 0); } } }

// ------------------------------------------------ foglio di stampa: tutte le texture del mondo in un solo canvas
export const CELL = { blank: 0, text: 1, glyphs: 2, windows: 3, cobble: 4, wood: 5, posterA: 6, posterB: 7, spine: 8, door: 9, typecase: 10, hatch: 11, proof: 12, carte: 13, atelier: 14, posterC: 15, stone: 16, niche: 17, names: 18, lancet: 19, grave: 20, clock: 21, grate: 22, slab: 23, books: 24 } as const;
export type CellName = keyof typeof CELL; const GRID = 5;
let tex: THREE.CanvasTexture | undefined;
function sheet(): THREE.CanvasTexture {
  if (tex) return tex;
  const N = 256, K = 1.5, c = mkCanvas(N * GRID * K, N * GRID * K), x = c.getContext('2d')!, r = rng(4); x.scale(K, K); x.fillStyle = '#fff'; x.fillRect(0, 0, N * GRID, N * GRID);
  const at = (k: CellName, fn: () => void) => { const i = CELL[k]; x.save(); x.translate((i % GRID) * N, Math.floor(i / GRID) * N); x.beginPath(); x.rect(0, 0, N, N); x.clip(); fn(); x.restore(); };
  const txt = (s: string, X: number, Y: number, size: number, font: string, col = INK, rot = 0) => { x.save(); x.translate(X, Y); x.rotate(rot); x.font = `${size}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(s, 0, 0); x.restore(); };
  const lines = (X: number, Y: number, w: number, n: number, gap: number, col: string, t = 5) => { x.fillStyle = col; for (let i = 0; i < n; i++) { let q = X; const end = X + w * (i === n - 1 ? 0.5 : 1); while (q < end) { const l = 8 + r() * 26; x.fillRect(q, Y + i * gap, Math.min(l, end - q), t); q += l + 5; } } };
  const F = ['"Abril Fatface"', 'Grenze', 'Anton'], ABC = 'ABCDEFGHILMNOPQRSTUVZ&?!§¶', fill = (col: string) => { x.fillStyle = col; x.fillRect(0, 0, N, N); }, crack = (n: number, col: string, w = 2) => { x.strokeStyle = col; x.lineWidth = w; for (let i = 0; i < n; i++) { let X = r() * N, Y = r() * N; x.beginPath(); x.moveTo(X, Y); for (let j = 0; j < 5; j++) { X += (r() - .5) * 60; Y += (r() - .5) * 60; x.lineTo(X, Y); } x.stroke(); } };
  at('text', () => { fill('#efe6d8'); txt('Obituaries', 128, 30, 40, 'Grenze'); x.fillStyle = INK; x.fillRect(14, 54, 228, 4); lines(14, 70, 106, 13, 13, '#5c5160'); lines(134, 140, 106, 8, 13, '#5c5160'); x.fillStyle = '#a99ca4'; x.fillRect(134, 70, 106, 60); x.fillStyle = '#efe6d8'; x.beginPath(); x.ellipse(187, 92, 14, 17, 0, 0, 7); x.fill(); x.fillRect(166, 108, 42, 22); });
  at('glyphs', () => { fill('#e9e0dc'); for (let i = 0; i < 34; i++) txt(ABC[Math.floor(r() * ABC.length)], r() * N, r() * N, 30 + r() * 80, F[i % 3], ['#b6a7b2', '#9d8d9d', '#cabcc6'][i % 3], (r() - 0.5) * 2); });
  at('windows', () => { fill('#cfc6cc'); for (let j = 0; j < 8; j++) { x.fillStyle = j % 2 ? '#c2b8c0' : '#d8d0d4'; x.fillRect(0, j * 32, N, 31); } for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const X = 34 + i * 118, Y = 18 + j * 122, on = (i * 3 + j) % 4 === 1; x.fillStyle = INK; x.beginPath(); x.moveTo(X - 8, Y + 92); x.lineTo(X - 8, Y + 30); x.quadraticCurveTo(X - 4, Y + 2, X + 35, Y - 12); x.quadraticCurveTo(X + 74, Y + 2, X + 78, Y + 30); x.lineTo(X + 78, Y + 92); x.fill(); x.fillStyle = on ? '#ffcf7a' : '#3a3048'; x.beginPath(); x.moveTo(X, Y + 86); x.lineTo(X, Y + 32); x.quadraticCurveTo(X + 5, Y + 8, X + 35, Y - 2); x.quadraticCurveTo(X + 65, Y + 8, X + 70, Y + 32); x.lineTo(X + 70, Y + 86); x.fill(); x.fillStyle = INK; x.fillRect(X + 32, Y - 4, 6, 92); x.fillRect(X, Y + 38, 70, 5); if (!on) { x.save(); x.translate(X + 35, Y + 44); x.rotate(i ? 0.2 : -0.25); x.fillStyle = '#8d7a78'; x.fillRect(-46, -9, 92, 17); x.restore(); } } });
  at('cobble', () => { fill('#5b5062'); for (let j = 0; j < 6; j++) for (let i = -1; i < 5; i++) { const w = 58, h = 42.6, X = i * w + (j % 2) * 26 + (r() - .5) * 4, v = 178 + r() * 60; x.fillStyle = `rgb(${v},${v - 6},${v})`; x.beginPath(); x.roundRect(X + 3, j * h + 3, w - 6, h - 6, 11); x.fill(); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(X + 11, j * h + 7, w - 24, 3); } crack(5, '#5b5062'); });
  at('wood', () => { for (let j = 0; j < 4; j++) { const v = 200 + r() * 45; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, j * 64, N, 64); x.fillStyle = '#3f3440'; x.fillRect(0, j * 64, N, 5); x.fillStyle = '#978993'; for (let k = 0; k < 5; k++) x.fillRect(r() * 200, j * 64 + 12 + k * 10, 40 + r() * 80, 2.5); } });
  at('posterA', () => { fill('#c4242a'); x.fillStyle = '#efe6d8'; x.beginPath(); x.moveTo(0, 150); x.lineTo(256, 96); x.lineTo(256, 200); x.lineTo(0, 236); x.fill(); txt('WHO IS', 128, 58, 72, 'Anton', '#efe6d8', -0.08); txt('MISSING?', 128, 166, 74, 'Anton', INK, -0.16); });
  at('posterB', () => { fill('#e6dac4'); x.strokeStyle = INK; x.lineWidth = 8; x.strokeRect(10, 10, 236, 236); txt('The Corrector', 128, 46, 38, 'Grenze'); x.fillStyle = INK; x.beginPath(); x.ellipse(128, 130, 84, 44, 0, 0, 7); x.fill(); x.fillStyle = '#efe6d8'; x.beginPath(); x.ellipse(128, 130, 70, 32, 0, 0, 7); x.fill(); x.fillStyle = '#c4242a'; x.beginPath(); x.arc(128, 130, 28, 0, 7); x.fill(); x.fillStyle = INK; x.beginPath(); x.ellipse(128, 130, 6, 24, 0, 0, 7); x.fill(); txt('READS YOU', 128, 212, 50, 'Anton'); });
  at('posterC', () => { fill('#d3a03a'); txt('LAST SEEN', 128, 50, 56, 'Anton', INK, -0.04); txt('3:07', 128, 132, 104, '"Abril Fatface"', '#7c1218', -0.04); txt('no body found', 128, 210, 34, '"Special Elite"', INK, -0.04); });
  at('spine', () => { fill('#efe6e0'); x.fillStyle = '#d9a83e'; for (const Y of [18, 32, 214, 228]) x.fillRect(0, Y, N, 6); txt('NAMES', 128, 104, 70, '"Abril Fatface"', '#d9a83e'); txt('vol. VII', 128, 168, 40, 'Grenze', '#d9a83e'); crack(4, '#8f8390'); });
  at('door', () => { fill('#5a4640'); x.fillStyle = '#4a3833'; for (let i = 0; i < 5; i++) x.fillRect(i * 52, 0, 3, N); x.fillStyle = '#241b28'; for (const Y of [34, 200]) { x.fillRect(0, Y, 210, 16); for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(20 + i * 44, Y + 8, 6, 0, 7); x.fill(); } } x.strokeStyle = '#d9a83e'; x.lineWidth = 7; x.beginPath(); x.arc(212, 128, 17, 0, 7); x.stroke(); });
  at('typecase', () => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.fillStyle = '#4a3a40'; x.fillRect(i * 64, j * 64, 64, 64); x.fillStyle = ['#b8aeb0', '#cfc5c4', '#9f949c'][(i * 3 + j) % 3]; x.fillRect(i * 64 + 6, j * 64 + 6, 52, 52); x.save(); x.translate(i * 64 + 32, j * 64 + 34); x.scale(-1, 1); txt(ABC[(i * 5 + j * 7) % 24], 0, 0, 42, F[(i + j) % 3]); x.restore(); } });
  at('hatch', () => { fill('#ece4e6'); x.strokeStyle = '#8b7c8c'; x.lineWidth = 3; for (let i = -256; i < 256; i += 15) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 256, 256); x.stroke(); } });
  at('proof', () => { fill('#efe6d8'); lines(24, 26, 206, 15, 15, '#7d707c', 6); x.strokeStyle = '#c4242a'; x.lineWidth = 6; x.beginPath(); x.moveTo(30, 76); x.lineTo(180, 70); x.moveTo(60, 136); x.lineTo(216, 142); x.moveTo(24, 106); x.lineTo(130, 104); x.stroke(); x.beginPath(); x.ellipse(160, 200, 54, 24, -0.1, 0, 7); x.stroke(); });
  at('carte', () => { fill('#1d5a52'); x.strokeStyle = '#d9a83e'; x.lineWidth = 5; x.strokeRect(12, 12, 232, 232); txt('PAPER', 128, 100, 92, 'Anton', '#efe6d8', 0); txt('& last letters', 128, 184, 38, 'Grenze', '#e8c270', 0); });
  at('atelier', () => { fill('#4b2a66'); x.strokeStyle = '#d9a83e'; x.lineWidth = 5; x.strokeRect(12, 12, 232, 232); txt('Shrouds', 128, 100, 74, 'Grenze', '#efe6d8', 0); txt('made to measure', 128, 176, 32, '"Special Elite"', '#d9bfee', 0); });
  at('stone', () => { fill('#4d4354'); for (let j = 0; j < 4; j++) { let X = -r() * 60; while (X < N) { const w = 60 + r() * 60, v = 168 + r() * 62; x.fillStyle = `rgb(${v},${v - 4},${v + 4})`; x.fillRect(X + 3, j * 64 + 3, w - 5, 58); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(X + 3, j * 64 + 3, w - 5, 4); X += w; } } crack(8, '#4d4354', 3); });
  at('niche', () => { fill('#6d6068'); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const X = i * 85 + 8, Y = j * 85 + 6; x.fillStyle = '#150e1a'; x.beginPath(); x.moveTo(X, Y + 74); x.lineTo(X, Y + 28); x.quadraticCurveTo(X + 35, Y - 14, X + 70, Y + 28); x.lineTo(X + 70, Y + 74); x.fill(); if (r() < 0.75) { x.fillStyle = '#cdbfae'; x.beginPath(); x.ellipse(X + 35, Y + 44, 19, 20, 0, 0, 7); x.fill(); x.fillRect(X + 24, Y + 56, 22, 14); x.fillStyle = '#150e1a'; x.beginPath(); x.ellipse(X + 27, Y + 46, 6, 7, 0, 0, 7); x.ellipse(X + 43, Y + 46, 6, 7, 0, 0, 7); x.fill(); x.fillRect(X + 33, Y + 55, 4, 5); for (let k = 0; k < 4; k++) x.fillRect(X + 26 + k * 6, Y + 63, 1.6, 7); } } });
  at('names', () => { fill('#e2d8cc'); const L = ['A. Verne', 'M. Orsay', 'T. Kell', 'I. Marsh', 'J. Holt', 'E. Quill', 'S. Rook', 'C. Vane', 'B. Lorn', 'P. Ashe', 'D. Wren', 'R.']; L.forEach((n, i) => { const X = i % 2 ? 190 : 66, Y = 26 + Math.floor(i / 2) * 41; txt(n, X, Y, 27, '"Special Elite"'); if (i < 11) { x.fillStyle = '#b01820'; x.save(); x.translate(X, Y); x.rotate((r() - .5) * 0.1); x.fillRect(-58, -2, 116, 6); x.restore(); } }); });
  at('lancet', () => { fill('#2a2132'); for (let i = 0; i < 3; i++) { const X = 14 + i * 80; x.beginPath(); x.moveTo(X, 246); x.lineTo(X, 70); x.quadraticCurveTo(X + 34, 6, X + 68, 70); x.lineTo(X + 68, 246); x.closePath(); x.save(); x.clip(); for (let a = 0; a < 5; a++) for (let b2 = 0; b2 < 14; b2++) { x.fillStyle = ['#ffb84a', '#d8232a', '#ff7a2e', '#7c1a3a', '#ffe0a0'][Math.floor(r() * 5)]; x.beginPath(); x.moveTo(X + a * 17, b2 * 19); x.lineTo(X + a * 17 + 17, b2 * 19 + 9); x.lineTo(X + a * 17, b2 * 19 + 19); x.lineTo(X + a * 17 - 17, b2 * 19 + 9); x.fill(); } x.strokeStyle = '#150e1a'; x.lineWidth = 2.5; for (let q = -20; q < 30; q++) { x.beginPath(); x.moveTo(X - 40, q * 19); x.lineTo(X + 120, q * 19 + 85); x.moveTo(X - 40, q * 19 + 85); x.lineTo(X + 120, q * 19); x.stroke(); } x.restore(); } });
  at('grave', () => { fill('#cfc6cc'); txt('HERE LIES', 128, 60, 34, 'Grenze'); x.fillStyle = INK; x.fillRect(44, 100, 168, 26); txt('4 minutes', 128, 158, 30, '"Special Elite"'); txt('✕', 128, 206, 40, 'Anton', '#8d1a20'); crack(7, '#8f8390', 3); });
  at('clock', () => { fill('#2a2132'); x.fillStyle = '#e9dcc0'; x.beginPath(); x.arc(128, 128, 116, 0, 7); x.fill(); x.strokeStyle = INK; x.lineWidth = 8; x.beginPath(); x.arc(128, 128, 104, 0, 7); x.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; x.save(); x.translate(128, 128); x.rotate(a); x.fillStyle = INK; x.fillRect(-4, -100, i % 3 ? 6 : 10, i % 3 ? 14 : 24); x.restore(); } const hand = (a: number, l: number, w: number, c2: string) => { x.save(); x.translate(128, 128); x.rotate(a); x.fillStyle = c2; x.beginPath(); x.moveTo(-w, 12); x.lineTo(0, -l); x.lineTo(w, 12); x.fill(); x.restore(); }; hand((3 + 7 / 60) / 12 * 6.283, 56, 9, INK); hand(7 / 60 * 6.283, 88, 6, '#b01820'); });
  at('grate', () => { fill('#8d8290'); x.fillStyle = '#120c18'; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) x.fillRect(i * 43 + 7, j * 43 + 7, 29, 29); });
  at('slab', () => { fill('#d6cdd2'); x.strokeStyle = '#4d4354'; x.lineWidth = 6; x.strokeRect(3, 3, 250, 250); x.lineWidth = 3; x.strokeRect(18, 18, 220, 220); crack(6, '#6a5e70', 3); txt(ABC[Math.floor(r() * 20)], 128, 134, 130, F[0], '#a295a4'); });
  at('books', () => { fill('#1c1422'); let X = 0; for (let j = 0; j < 3; j++) { X = 0; while (X < N) { const w = 14 + r() * 20, h = 56 + r() * 22, v = Math.floor(r() * 5); x.fillStyle = ['#a9a0a8', '#8d8290', '#c8beb8', '#b98a86', '#8a94a8'][v]; x.fillRect(X, j * 85 + 80 - h, w - 2, h); x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(X, j * 85 + 88 - h, w - 2, 4); x.fillRect(X, j * 85 + 66, w - 2, 4); X += w; } x.fillStyle = '#6b5a58'; x.fillRect(0, j * 85 + 79, N, 7); } });
  tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; return tex;
}

// ------------------------------------------------ Kit: geometria fusa in 2 draw call (colore + contorno a china)
type V3 = [number, number, number];
export interface BoxOpt { cell?: CellName; sides?: CellName; front?: CellName; top?: CellName; rep?: [number, number]; topRep?: [number, number]; line?: number; rotY?: number; wind?: number; topCol?: string; rotX?: number; rotZ?: number }
export class Kit {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private u: number[] = []; private hp: number[] = []; private hw: number[] = [];
  private quad(a: V3, b: V3, c: V3, d: V3, nn: V3, col: string, cell: CellName, rep: [number, number], wind: number) { // a=bl b=br c=tr d=tl
    const k = CELL[cell], e = 0.0025, u0 = (k % GRID) / GRID + e, v1 = 1 - Math.floor(k / GRID) / GRID - e, s = 1 / GRID - e * 2, [r, g, bl] = rgb(col), L = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    for (let j = 0; j < rep[1]; j++) for (let i = 0; i < rep[0]; i++) {
      const f = (x: number, y: number) => L(L(a, b, x), L(d, c, x), y), x0 = i / rep[0], x1 = (i + 1) / rep[0], y0 = j / rep[1], y1 = (j + 1) / rep[1], q = [f(x0, y0), f(x1, y0), f(x1, y1), f(x0, y1)], uv = [[u0, v1 - s], [u0 + s, v1 - s], [u0 + s, v1], [u0, v1]];
      for (const m of [0, 1, 2, 0, 2, 3]) { this.p.push(...q[m]); this.n.push(...nn); this.c.push(r / 255, g / 255, bl / 255, wind); this.u.push(...uv[m]); }
    }
  }
  private hull(vs: V3[], wind: number) { for (const v of vs) { this.hp.push(...v); this.hw.push(wind); } }
  /** Scatola: x,z centro; y base. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, col: string, o: BoxOpt = {}): this {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rotX ?? 0, o.rotY ?? 0, o.rotZ ?? 0, 'YXZ')), t = new THREE.Vector3();
    const T = (a: number, b: number, c: number): V3 => { t.set(a, b, c).applyMatrix4(m); return [t.x + x, t.y + y + h / 2, t.z + z]; }, N = (a: number, b: number, c: number): V3 => { t.set(a, b, c).applyMatrix4(m); return [t.x, t.y, t.z]; };
    const faces = (W: number, H: number, D: number): [V3, V3, V3, V3, V3, string][] => { const X = W / 2, Y = H / 2, Z = D / 2; return [
      [T(-X, -Y, Z), T(X, -Y, Z), T(X, Y, Z), T(-X, Y, Z), N(0, 0, 1), 'f'], [T(X, -Y, Z), T(X, -Y, -Z), T(X, Y, -Z), T(X, Y, Z), N(1, 0, 0), 's'], [T(-X, -Y, -Z), T(-X, -Y, Z), T(-X, Y, Z), T(-X, Y, -Z), N(-1, 0, 0), 's'],
      [T(-X, Y, Z), T(X, Y, Z), T(X, Y, -Z), T(-X, Y, -Z), N(0, 1, 0), 't'], [T(X, -Y, -Z), T(-X, -Y, -Z), T(-X, Y, -Z), T(X, Y, -Z), N(0, 0, -1), 'b']]; };
    const cell = o.cell ?? 'blank';
    for (const [a, b, c, e, nn, k] of faces(w, h, d)) { if (k === 'b' && !o.wind) continue; this.quad(a, b, c, e, nn, k === 't' ? o.topCol ?? col : col, k === 't' ? o.top ?? 'blank' : k === 'f' ? o.front ?? cell : o.sides ?? cell, k === 't' ? o.topRep ?? [1, 1] : k === 's' && !o.sides && o.front ? [1, 1] : o.rep ?? [1, 1], o.wind ?? 0); }
    const l = o.line ?? 0.035; if (l > 0) for (const [a, b, c, e] of faces(w + l * 2, h + l * 2, d + l * 2)) this.hull([a, b, c, a, c, e], o.wind ?? 0);
    return this;
  }
  cyl(x: number, y: number, z: number, r0: number, r1: number, h: number, col: string, o: { seg?: number; line?: number; top?: CellName; topCol?: string; axis?: 'y' | 'x'; cell?: CellName; ph?: number } = {}): this {
    const n = o.seg ?? 12, P = (i: number, r: number, yy: number): V3 => { const a = (i / n) * Math.PI * 2 + (o.ph ?? 0); return o.axis === 'x' ? [x + yy - h / 2, y + Math.sin(a) * r, z + Math.cos(a) * r] : [x + Math.sin(a) * r, y + yy, z + Math.cos(a) * r]; };
    const ax = (i: number): V3 => { const a = ((i + 0.5) / n) * Math.PI * 2 + (o.ph ?? 0); return o.axis === 'x' ? [0, Math.sin(a), Math.cos(a)] : [Math.sin(a), 0, Math.cos(a)]; }, up: V3 = o.axis === 'x' ? [1, 0, 0] : [0, 1, 0], l = o.line ?? 0.035;
    const c: V3 = o.axis === 'x' ? [x + h / 2, y, z] : [x, y + h, z], c0: V3 = o.axis === 'x' ? [x - h / 2, y, z] : [x, y, z];
    for (let i = 0; i < n; i++) {
      if (o.axis === 'x') { this.quad(P(i + 1, r0, 0), P(i + 1, r1, h), P(i, r1, h), P(i, r0, 0), ax(i), col, o.cell ?? 'blank', [1, 1], 0); this.quad(c0, c0, P(i + 1, r0, 0), P(i, r0, 0), [-1, 0, 0], o.topCol ?? col, 'blank', [1, 1], 0); }
      else this.quad(P(i, r0, 0), P(i + 1, r0, 0), P(i + 1, r1, h), P(i, r1, h), ax(i), col, o.cell ?? 'blank', [1, 1], 0);
      if (r1 > 0.001) this.quad(P(i, r1, h), P(i + 1, r1, h), c, c, up, o.topCol ?? col, 'blank', [1, 1], 0);
      if (l > 0) { const a = P(i, r0 + l, -l), b = P(i + 1, r0 + l, -l), d = P(i + 1, r1 + l, h + l), e = P(i, r1 + l, h + l), cc: V3 = o.axis === 'x' ? [c[0] + l, c[1], c[2]] : [c[0], c[1] + l, c[2]], cb: V3 = o.axis === 'x' ? [c0[0] - l, c0[1], c0[2]] : [c0[0], c0[1] - l, c0[2]]; if (o.axis === 'x') this.hull([b, e, d, b, a, e, e, cc, d, b, cb, a], 0); else this.hull([a, b, d, a, d, e, e, d, cc], 0); }
    }
    return this;
  }
  /** Paving: one metre of floor showing a quarter of a two-metre pattern. */
  tile(x: number, y: number, z: number, col: string, cell: CellName, i: number, j: number): this { const k = CELL[cell], e = 0.0025, s = (1 / GRID - e * 2) / 2, u0 = (k % GRID) / GRID + e + (i & 1) * s, v0 = 1 - Math.floor(k / GRID) / GRID - e - (j & 1) * s - s, [r, g, b] = rgb(col); for (const [a, c] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { this.p.push(x + a, y, z + 1 - c); this.n.push(0, 1, 0); this.c.push(r / 255, g / 255, b / 255, 0); this.u.push(u0 + a * s, v0 + c * s); } return this; }
  /** Convex outline [x, y] extruded: axis 'y' lies flat (slabs), 'z' stands up (gravestones, gables). */
  poly(x: number, y: number, z: number, pts: [number, number][], d: number, col: string, o: { axis?: 'y' | 'z'; rotY?: number; rotX?: number; rotZ?: number; top?: CellName; cell?: CellName; line?: number; topCol?: string } = {}): this {
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rotX ?? 0, o.rotY ?? 0, o.rotZ ?? 0, 'YXZ')), t = new THREE.Vector3(), up = o.axis !== 'z', X0 = Math.min(...pts.map(p => p[0])), X1 = Math.max(...pts.map(p => p[0])), Y0 = Math.min(...pts.map(p => p[1])), Y1 = Math.max(...pts.map(p => p[1])), n = pts.length, cx = pts.reduce((a, p) => a + p[0], 0) / n, cy = pts.reduce((a, p) => a + p[1], 0) / n;
    const T = (a: number, b: number, h: number, l = 0): V3 => { const dx = a - cx, dy = b - cy, q = Math.hypot(dx, dy) || 1; a += dx / q * l; b += dy / q * l; up ? t.set(a, h, -b) : t.set(a, b, h); t.applyMatrix4(m); return [t.x + x, t.y + y, t.z + z]; }, N = (a: number, b: number, c: number): V3 => { up ? t.set(a, c, -b) : t.set(a, b, c); t.applyMatrix4(m); return [t.x, t.y, t.z]; };
    const k = CELL[o.top ?? 'blank'], e = 0.0025, s = 1 / GRID - e * 2, u0 = (k % GRID) / GRID + e, v0 = 1 - Math.floor(k / GRID) / GRID - e - s, [r, g, bl] = rgb(o.topCol ?? col), W = Math.max(X1 - X0, 0.01), H = Math.max(Y1 - Y0, 0.01), nn = N(0, 0, 1), l = o.line ?? 0.035;
    for (let i = 1; i < n - 1; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) { this.p.push(...T(p[0], p[1], d)); this.n.push(...nn); this.c.push(r / 255, g / 255, bl / 255, 0); this.u.push(u0 + (p[0] - X0) / W * s, v0 + (p[1] - Y0) / H * s); }
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], q = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; this.quad(T(a[0], a[1], 0), T(b[0], b[1], 0), T(b[0], b[1], d), T(a[0], a[1], d), N((b[1] - a[1]) / q, -(b[0] - a[0]) / q, 0), col, o.cell ?? 'blank', [1, 1], 0); if (l > 0) { const A = T(a[0], a[1], -l, l), B = T(b[0], b[1], -l, l), C = T(b[0], b[1], d + l, l), D = T(a[0], a[1], d + l, l); this.hull([A, B, C, A, C, D], 0); } }
    if (l > 0) for (let i = 1; i < n - 1; i++) this.hull([T(pts[0][0], pts[0][1], d + l, l), T(pts[i][0], pts[i][1], d + l, l), T(pts[i + 1][0], pts[i + 1][1], d + l, l)], 0); return this;
  }
  /** Tetto a due falde lungo z. */
  roof(x: number, y: number, z: number, w: number, h: number, d: number, col: string, cell: CellName = 'hatch'): this {
    const X = w / 2, Z = d / 2, l = 0.05, mk = (e: number) => { const A = X + e, B = Z + e; return { a: [x - A, y - e, z + B] as V3, b: [x + A, y - e, z + B] as V3, c: [x, y + h + e, z + B] as V3, d: [x - A, y - e, z - B] as V3, e: [x + A, y - e, z - B] as V3, f: [x, y + h + e, z - B] as V3 }; };
    const g = mk(0), q = Math.hypot(h, X), nx = h / q, ny = X / q;
    this.quad(g.b, g.e, g.f, g.c, [nx, ny, 0], col, cell, [2, 1], 0); this.quad(g.d, g.a, g.c, g.f, [-nx, ny, 0], col, cell, [2, 1], 0); this.quad(g.a, g.b, g.c, g.c, [0, 0, 1], col, 'blank', [1, 1], 0);
    const o = mk(l); this.hull([o.b, o.e, o.f, o.b, o.f, o.c, o.d, o.a, o.c, o.d, o.c, o.f, o.a, o.b, o.c], 0); return this;
  }
  build(): THREE.Group {
    const g = new THREE.Group(), G = new THREE.BufferGeometry(), f = (a: number[], n: number) => new THREE.BufferAttribute(new Float32Array(a), n);
    G.setAttribute('position', f(this.p, 3)); G.setAttribute('normal', f(this.n, 3)); G.setAttribute('tint', f(this.c, 4)); G.setAttribute('uv', f(this.u, 2)); const M = new THREE.Mesh(G, theToon()); M.layers.enable(1); g.add(M);
    if (this.hp.length) { const H = new THREE.BufferGeometry(); H.setAttribute('position', f(this.hp, 3)); H.setAttribute('wind', f(this.hw, 1)); g.add(new THREE.Mesh(H, hullMat)); }
    g.traverse(o => { o.matrixAutoUpdate = true; }); return g;
  }
}
/** Mare d'inchiostro: curve di livello che respirano sotto le pagine. */
export function inkSea(a: string, b: string, c: string, y = -2.2): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { ...U, a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) }, c: { value: new THREE.Color(c) } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `precision highp float; varying vec3 vW; uniform float time,dot; uniform vec3 a,b,c,fog,hero; uniform vec2 fogR;
      void main(){ vec2 p=vW.xz*.34; float t=time*.16; float f=sin(p.x*1.1+t)+sin(p.y*1.3-t*1.2)+sin((p.x+p.y)*.7+t*.7)+.7*sin(p.x*2.3-p.y*1.7+t*1.6); 
      float l=abs(fract(f*1.35)-.5); float w=.055+.05*sin(f*2.+t*3.); vec3 o=mix(b,a,smoothstep(w,w+.04,l)); 
      vec2 q=gl_FragCoord.xy/dot; q=fract(vec2(q.x+q.y,q.x-q.y)*.7071)-.5; float s=smoothstep(.9,2.6,f); if(length(q)<s*.62) o=c;
      float h=length(vW.xz-hero.xz); o=mix(o,fog,smoothstep(fogR.x,fogR.y*1.15,h)); gl_FragColor=vec4(o,1.); }` }));
  m.position.y = y; m.renderOrder = -10; return m;
}

/** Doré sky: clouds cut as engraved lines, and over the roofs a clock that stopped at 3:07. */
export function engravedSky(o: { ink: string; pale: string; moon: string; dir?: [number, number, number]; size?: number }): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.SphereGeometry(48, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...U, plate: PLATE, a: { value: new THREE.Color(o.ink) }, b: { value: new THREE.Color(o.pale) }, c: { value: new THREE.Color(o.moon) }, md: { value: new THREE.Vector3(...(o.dir ?? [0.35, 0.34, -1])).normalize() }, ms: { value: o.size ?? 0.2 } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `precision highp float; varying vec3 vD; uniform vec3 a,b,c,md,fog; uniform float time,ms; ${LOOK}
      float hand(vec2 p,float an,float l,float w){ vec2 d=vec2(sin(an),cos(an)); float t=dot(p,d); float s=abs(p.x*d.y-p.y*d.x); return step(0.,t+.08)*step(t,l)*step(s,w*(1.-t/l*.7)); }
      void main(){ vec3 d=normalize(vD); float el=d.y; vec2 uv=vec2(atan(d.x,-d.z)*2.2,el*3.4); vec3 rx=normalize(cross(vec3(0.,1.,0.),md)),ry=cross(md,rx); vec2 q=vec2(dot(d,rx),dot(d,ry))/ms*(dot(d,md)>0.?1.:99.); q.x=-q.x; float r=length(q);
      float cl=fbm(vec2(uv.x*1.3+time*.012,uv.y*2.6)+fbm(uv*1.7)*1.4); float glow=exp(-r*.42)*.55; float v=cl*.95-.18+glow-smoothstep(.1,.9,el)*.22;
      float w=uv.y*46.+fbm(uv*2.)*7.+(r<4.?sin(r*2.)*.4:0.); float ln=abs(fract(w)-.5)*2.; float t=step(ln,clamp(v*1.25,0.,.96)); vec3 o=mix(a,b,t*(.55+.45*cl)); o=mix(o,c,t*smoothstep(3.2,1.,r)*.55);
      if(r<1.06){ float edge=step(1.,r); vec3 f=c*(.86+.14*step(.5,fract(r*9.))); float an=atan(q.x,q.y); float tk=step(.8,r)*step(r,.93)*step(abs(fract(an/6.2832*12.+.5)-.5),.05); f=mix(f,a,tk); f=mix(f,a,hand(q,1.632,.5,.075)); f=mix(f,a,hand(q,.733,.78,.05)); f=mix(f,a,step(r,.07)); f=mix(f,a,smoothstep(.3,.95,fbm(q*2.3+4.))*.35); o=mix(f,a,edge); }
      o=mix(o,fog,smoothstep(.16,-.06,el)); gl_FragColor=vec4(o,1.); }` }));
  m.renderOrder = -20; m.frustumCulled = false; return m;
}

/** The same prop many times over: one draw call, each copy placed by `fn`. */
export class Swarm {
  group = new THREE.Group(); private ms: THREE.InstancedMesh[] = []; private o = new THREE.Object3D();
  constructor(k: Kit, public n: number, shadow = false) { for (const c of k.build().children as THREE.Mesh[]) { const m = new THREE.InstancedMesh(c.geometry, c.material, n); m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (shadow) m.layers.enable(1); this.ms.push(m); this.group.add(m); } }
  each(fn: (i: number, o: THREE.Object3D) => void) { for (let i = 0; i < this.n; i++) { this.o.position.set(0, 0, 0); this.o.rotation.set(0, 0, 0); this.o.scale.setScalar(1); fn(i, this.o); this.o.updateMatrix(); for (const m of this.ms) m.setMatrixAt(i, this.o.matrix); } for (const m of this.ms) m.instanceMatrix.needsUpdate = true; }
}
