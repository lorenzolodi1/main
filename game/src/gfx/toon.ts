import * as THREE from 'three';
import { mkCanvas } from '../art/atlas';
import { BONE, INK, rgb } from '../art/draw';
import { rng } from '../core/rng';

THREE.ColorManagement.enabled = false; // lavoriamo direttamente in sRGB: i colori sono quelli della tavolozza
export const U = { time: { value: 0 }, dot: { value: 6 }, fog: { value: new THREE.Color(BONE) }, fogR: { value: new THREE.Vector2(16, 34) }, hero: { value: new THREE.Vector3() }, sun: { value: new THREE.Vector3(0.55, 0.75, 0.42).normalize() }, shade: { value: new THREE.Color('#2a1840') } };

export const toonMat = () => new THREE.ShaderMaterial({
  uniforms: { ...U, sheet: { value: sheet() } },
  vertexShader: `attribute vec4 tint; varying vec4 vC; varying vec2 vUv; varying vec3 vN; varying vec3 vW; uniform float time;
    void main(){ vC=tint; vUv=uv; vN=normal; vec4 w=modelMatrix*vec4(position,1.); w.x+=tint.a*sin(time*1.7+w.z*1.3+w.y)*.16; w.z+=tint.a*cos(time*1.3+w.x)*.1; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `precision highp float; varying vec4 vC; varying vec2 vUv; varying vec3 vN; varying vec3 vW; uniform sampler2D sheet; uniform vec3 sun,fog,shade,hero; uniform vec2 fogR; uniform float dot;
    void main(){ vec3 t=texture2D(sheet,vUv).rgb; vec3 c=vC.rgb*t; float l=dot3(vN,sun);
      l+= .10*vN.y; vec2 p=gl_FragCoord.xy/dot; p=vec2(p.x+p.y,p.x-p.y)*.7071; vec2 q=fract(p)-.5; float r=length(q);
      float s=smoothstep(.62,.0,l); float d=smoothstep(s*.78-.07,s*.78+.07,r); 
      vec3 dk=mix(c*vec3(.60,.50,.66),shade,.30); vec3 o=mix(dk,c,l<.02?0.:(l>.62?1.:d));
      float h=length(vW.xz-hero.xz); o=mix(o,fog,smoothstep(fogR.x,fogR.y,h)*.94); gl_FragColor=vec4(o,1.); }`.replace('dot3(vN,sun)', 'vN.x*sun.x+vN.y*sun.y+vN.z*sun.z'),
});
let mat: THREE.ShaderMaterial | undefined; const theToon = () => (mat ??= toonMat());
const hullMat = new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide,
  vertexShader: `attribute float wind; varying vec3 vW; uniform float time; void main(){ vec4 w=modelMatrix*vec4(position,1.); w.x+=wind*sin(time*1.7+w.z*1.3+w.y)*.16; w.z+=wind*cos(time*1.3+w.x)*.1; vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `varying vec3 vW; uniform vec3 fog,hero; uniform vec2 fogR; void main(){ float h=length(vW.xz-hero.xz); gl_FragColor=vec4(mix(vec3(.07,.05,.08),fog,smoothstep(fogR.x,fogR.y,h)*.9),1.); }` });

// ------------------------------------------------ foglio di stampa: tutte le texture del mondo in un solo canvas
export const CELL = { blank: 0, text: 1, glyphs: 2, windows: 3, cobble: 4, wood: 5, posterA: 6, posterB: 7, spine: 8, door: 9, typecase: 10, hatch: 11, proof: 12, carte: 13, atelier: 14, posterC: 15 } as const;
export type CellName = keyof typeof CELL;
let tex: THREE.CanvasTexture | undefined;
function sheet(): THREE.CanvasTexture {
  if (tex) return tex;
  const N = 256, c = mkCanvas(N * 4, N * 4), x = c.getContext('2d')!, r = rng(4); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  const at = (k: CellName, fn: () => void) => { const i = CELL[k]; x.save(); x.translate((i % 4) * N, Math.floor(i / 4) * N); x.beginPath(); x.rect(0, 0, N, N); x.clip(); fn(); x.restore(); };
  const txt = (s: string, X: number, Y: number, size: number, font: string, col = INK, rot = 0) => { x.save(); x.translate(X, Y); x.rotate(rot); x.font = `${size}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = col; x.fillText(s, 0, 0); x.restore(); };
  const lines = (X: number, Y: number, w: number, n: number, gap: number, col: string, t = 5) => { x.fillStyle = col; for (let i = 0; i < n; i++) { let q = X; const end = X + w * (i === n - 1 ? 0.5 : 1); while (q < end) { const l = 8 + r() * 26; x.fillRect(q, Y + i * gap, Math.min(l, end - q), t); q += l + 5; } } };
  const F = ['"Abril Fatface"', 'Grenze', 'Anton'], ABC = 'ABCDEFGHILMNOPQRSTUVZ&?!§¶';
  at('text', () => { txt('Colophon', 128, 30, 40, 'Grenze'); x.fillStyle = INK; x.fillRect(14, 54, 228, 4); lines(14, 70, 106, 13, 13, '#6b6070'); lines(134, 140, 106, 8, 13, '#6b6070'); x.fillStyle = '#b9adb4'; x.fillRect(134, 70, 106, 60); });
  at('glyphs', () => { for (let i = 0; i < 34; i++) txt(ABC[Math.floor(r() * ABC.length)], r() * N, r() * N, 30 + r() * 80, F[i % 3], ['#d9ccd2', '#c5b5c0', '#e8dde0'][i % 3], (r() - 0.5) * 2); });
  at('windows', () => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const X = 28 + i * 118, Y = 24 + j * 122, on = (i + j) % 2 === 0; x.fillStyle = INK; x.fillRect(X - 7, Y - 7, 96, 98); x.fillStyle = on ? '#ffe9a0' : '#6d6090'; x.fillRect(X, Y, 82, 84); x.fillStyle = INK; x.fillRect(X + 37, Y, 7, 84); x.fillRect(X, Y + 38, 82, 6); x.fillStyle = '#cdbfc6'; x.fillRect(X - 14, Y + 91, 110, 10); } });
  at('cobble', () => { x.strokeStyle = '#9d8f9a'; x.lineWidth = 4; for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const X = i * 96 + (j % 2) * 48, v = 236 + r() * 19; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(X, j * 64, 96, 64); x.strokeRect(X, j * 64, 96, 64); if (r() < 0.4) txt(ABC[Math.floor(r() * 20)], X + 48, j * 64 + 34, 38, F[0], '#cfc2c9'); } });
  at('wood', () => { for (let j = 0; j < 4; j++) { const v = 225 + r() * 30; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, j * 64, N, 64); x.fillStyle = '#74626c'; x.fillRect(0, j * 64, N, 4); x.fillStyle = '#b8a9b0'; for (let k = 0; k < 4; k++) x.fillRect(r() * 200, j * 64 + 14 + k * 11, 40 + r() * 60, 3); } });
  at('posterA', () => { x.fillStyle = '#e5342b'; x.fillRect(0, 0, N, N); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 150); x.lineTo(256, 96); x.lineTo(256, 200); x.lineTo(0, 236); x.fill(); txt('CHI', 128, 58, 92, 'Anton', '#fff', -0.08); txt('MANCA?', 128, 166, 84, 'Anton', INK, -0.16); });
  at('posterB', () => { x.fillStyle = '#f4ead6'; x.fillRect(0, 0, N, N); x.strokeStyle = INK; x.lineWidth = 8; x.strokeRect(10, 10, 236, 236); txt('The Corrector', 128, 46, 38, 'Grenze'); x.fillStyle = INK; x.beginPath(); x.ellipse(128, 130, 84, 44, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(128, 130, 70, 32, 0, 0, 7); x.fill(); x.fillStyle = '#e5342b'; x.beginPath(); x.arc(128, 130, 28, 0, 7); x.fill(); x.fillStyle = INK; x.beginPath(); x.arc(128, 130, 13, 0, 7); x.fill(); txt('READS YOU', 128, 212, 50, 'Anton'); });
  at('posterC', () => { x.fillStyle = '#f0b41c'; x.fillRect(0, 0, N, N); txt('RADIO', 128, 60, 80, 'Anton', INK, -0.06); txt('MARGINE', 128, 132, 60, 'Anton', '#fff', -0.06); txt('112.0', 128, 204, 70, '"Abril Fatface"', INK, -0.06); });
  at('spine', () => { x.fillStyle = '#e3b04b'; for (const Y of [22, 36, 210, 224]) x.fillRect(0, Y, N, 6); txt('NOMI', 128, 104, 78, '"Abril Fatface"', '#e3b04b'); txt('vol. VII', 128, 168, 40, 'Grenze', '#e3b04b'); });
  at('door', () => { x.fillStyle = '#5a3a2c'; x.fillRect(0, 0, N, N); x.fillStyle = '#7c5238'; for (const [a, b] of [[22, 20], [140, 20], [22, 140], [140, 140]]) x.fillRect(a, b, 94, 100); x.fillStyle = '#e3b04b'; x.beginPath(); x.arc(212, 130, 13, 0, 7); x.fill(); });
  at('typecase', () => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { x.fillStyle = '#5b4038'; x.fillRect(i * 64, j * 64, 64, 64); x.fillStyle = ['#d8cfc4', '#efe6d8', '#c4b8b4'][(i * 3 + j) % 3]; x.fillRect(i * 64 + 6, j * 64 + 6, 52, 52); x.save(); x.translate(i * 64 + 32, j * 64 + 34); x.scale(-1, 1); txt(ABC[(i * 5 + j * 7) % 24], 0, 0, 42, F[(i + j) % 3]); x.restore(); } });
  at('hatch', () => { x.strokeStyle = '#a897a4'; x.lineWidth = 3; for (let i = -256; i < 256; i += 15) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 256, 256); x.stroke(); } });
  at('proof', () => { lines(24, 26, 206, 15, 15, '#a89ca6', 6); x.strokeStyle = '#e5342b'; x.lineWidth = 6; x.beginPath(); x.moveTo(30, 76); x.lineTo(180, 70); x.moveTo(60, 136); x.lineTo(216, 142); x.stroke(); x.beginPath(); x.ellipse(160, 200, 54, 24, -0.1, 0, 7); x.stroke(); });
  at('carte', () => { x.fillStyle = '#219c84'; x.fillRect(0, 0, N, N); txt('CARTE', 128, 100, 92, 'Anton', '#fff', -0.05); txt('& inchiostri', 128, 186, 46, 'Grenze', '#ffe9a0', -0.05); });
  at('atelier', () => { x.fillStyle = '#8a3fc4'; x.fillRect(0, 0, N, N); txt('Atelier', 128, 104, 82, 'Grenze', '#fff', -0.05); txt('tirature uniche', 128, 180, 34, '"Abril Fatface"', '#f3c6ff', -0.05); });
  tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; return tex;
}

// ------------------------------------------------ Kit: geometria fusa in 2 draw call (colore + contorno a china)
type V3 = [number, number, number];
export interface BoxOpt { cell?: CellName; sides?: CellName; front?: CellName; top?: CellName; rep?: [number, number]; topRep?: [number, number]; line?: number; rotY?: number; wind?: number; topCol?: string; rotX?: number; rotZ?: number }
export class Kit {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private u: number[] = []; private hp: number[] = []; private hw: number[] = [];
  private quad(a: V3, b: V3, c: V3, d: V3, nn: V3, col: string, cell: CellName, rep: [number, number], wind: number) { // a=bl b=br c=tr d=tl
    const k = CELL[cell], e = 0.006, u0 = (k % 4) / 4 + e, v1 = 1 - Math.floor(k / 4) / 4 - e, s = 0.25 - e * 2, [r, g, bl] = rgb(col), L = (p: V3, q: V3, t: number): V3 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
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
  /** Tetto a due falde lungo z. */
  roof(x: number, y: number, z: number, w: number, h: number, d: number, col: string, cell: CellName = 'hatch'): this {
    const X = w / 2, Z = d / 2, l = 0.05, mk = (e: number) => { const A = X + e, B = Z + e; return { a: [x - A, y - e, z + B] as V3, b: [x + A, y - e, z + B] as V3, c: [x, y + h + e, z + B] as V3, d: [x - A, y - e, z - B] as V3, e: [x + A, y - e, z - B] as V3, f: [x, y + h + e, z - B] as V3 }; };
    const g = mk(0), q = Math.hypot(h, X), nx = h / q, ny = X / q;
    this.quad(g.b, g.e, g.f, g.c, [nx, ny, 0], col, cell, [2, 1], 0); this.quad(g.d, g.a, g.c, g.f, [-nx, ny, 0], col, cell, [2, 1], 0); this.quad(g.a, g.b, g.c, g.c, [0, 0, 1], col, 'blank', [1, 1], 0);
    const o = mk(l); this.hull([o.b, o.e, o.f, o.b, o.f, o.c, o.d, o.a, o.c, o.d, o.c, o.f, o.a, o.b, o.c], 0); return this;
  }
  build(): THREE.Group {
    const g = new THREE.Group(), G = new THREE.BufferGeometry(), f = (a: number[], n: number) => new THREE.BufferAttribute(new Float32Array(a), n);
    G.setAttribute('position', f(this.p, 3)); G.setAttribute('normal', f(this.n, 3)); G.setAttribute('tint', f(this.c, 4)); G.setAttribute('uv', f(this.u, 2)); g.add(new THREE.Mesh(G, theToon()));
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
