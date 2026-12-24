import * as THREE from 'three';
import { mkCanvas } from '../art/atlas';
import { rng } from '../core/rng';
import { canvasTex } from './actor';

const KINDS = ['star', 'splat', 'ring', 'shard', 'slash', 'dot', 'glyph', 'line', 'page', 'cross', 'burst', 'drop'] as const;
export type FxKind = (typeof KINDS)[number];
function sheet(): HTMLCanvasElement {
  const N = 256, c = mkCanvas(N * 4, N * 3), x = c.getContext('2d')!, r = rng(9);
  const at = (k: FxKind, fn: () => void) => { const i = KINDS.indexOf(k); x.save(); x.translate((i % 4) * N + 128, Math.floor(i / 4) * N + 128); x.fillStyle = x.strokeStyle = '#fff'; fn(); x.restore(); };
  const star = (n: number, a: number, b: number, j: number) => { x.beginPath(); for (let i = 0; i < n * 2; i++) { const q = (i / (n * 2)) * 6.283, R = (i % 2 ? b : a) * (1 - r() * j); x.lineTo(Math.cos(q) * R, Math.sin(q) * R); } x.closePath(); x.fill(); };
  at('star', () => star(9, 122, 46, 0.35)); at('burst', () => star(26, 124, 74, 0.4)); at('cross', () => star(4, 122, 14, 0));
  at('splat', () => { for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = r() * r() * 96, R = 8 + (1 - d / 100) * 44 * r(); x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, R, 0, 7); x.fill(); } x.beginPath(); x.arc(0, 0, 46, 0, 7); x.fill(); });
  at('ring', () => { x.lineWidth = 16; x.beginPath(); x.arc(0, 0, 104, 0, 7); x.stroke(); }); at('shard', () => { x.beginPath(); x.moveTo(-14, 100); x.lineTo(26, 20); x.lineTo(6, -116); x.lineTo(-30, 10); x.fill(); });
  at('slash', () => { x.beginPath(); x.moveTo(-120, 60); x.quadraticCurveTo(-30, -120, 120, -40); x.quadraticCurveTo(-10, -56, -120, 60); x.fill(); x.lineWidth = 3; x.beginPath(); x.moveTo(-112, 78); x.quadraticCurveTo(-20, -60, 116, -14); x.stroke(); });
  at('dot', () => { x.beginPath(); x.arc(0, 0, 100, 0, 7); x.fill(); }); at('glyph', () => { x.font = '200px "Abril Fatface"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('&', 0, 10); });
  at('line', () => { x.beginPath(); x.moveTo(-124, 0); x.lineTo(0, -7); x.lineTo(124, 0); x.lineTo(0, 7); x.fill(); }); at('page', () => { x.fillRect(-70, -96, 140, 192); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) x.fillRect(-52, -74 + i * 17, 104 * (0.6 + r() * 0.4), 6); });
  at('drop', () => { x.beginPath(); x.moveTo(0, -110); x.bezierCurveTo(80, 10, 70, 100, 0, 104); x.bezierCurveTo(-70, 100, -80, 10, 0, -110); x.fill(); });
  return c;
}
interface P { k: number; x: number; y: number; z: number; vx: number; vy: number; vz: number; g: number; s0: number; s1: number; sx: number; r: number; vr: number; t: number; d: number; c: THREE.Color; fade: boolean; flat: boolean }
export interface FxOpt { v?: [number, number, number]; g?: number; s0?: number; s1?: number; sx?: number; r?: number; vr?: number; d?: number; fade?: boolean; flat?: boolean }
/** Tutti gli effetti in una sola draw call. */
export class Fx {
  mesh: THREE.Mesh; private ps: P[] = []; private MAX = 420; private pos: THREE.BufferAttribute; private col: THREE.BufferAttribute; private uv: THREE.BufferAttribute; private static c?: HTMLCanvasElement;
  constructor() {
    const g = new THREE.BufferGeometry(), M = this.MAX, idx: number[] = []; for (let i = 0; i < M; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    this.pos = new THREE.BufferAttribute(new Float32Array(M * 12), 3); this.col = new THREE.BufferAttribute(new Float32Array(M * 16), 4); this.uv = new THREE.BufferAttribute(new Float32Array(M * 8), 2); for (const a of [this.pos, this.col, this.uv]) a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('col', this.col); g.setAttribute('uv', this.uv); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e5);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { map: { value: canvasTex(Fx.c ??= sheet()) } }, vertexShader: `attribute vec4 col; varying vec4 vC; varying vec2 vUv; void main(){ vC=col; vUv=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`, fragmentShader: `varying vec4 vC; varying vec2 vUv; uniform sampler2D map; void main(){ float a=texture2D(map,vUv).a*vC.a; if(a<.02) discard; gl_FragColor=vec4(vC.rgb*a,a); }` }));
    this.mesh.renderOrder = 20; this.mesh.frustumCulled = false;
  }
  add(kind: FxKind, at: THREE.Vector3, col: string, o: FxOpt = {}) { if (this.ps.length >= this.MAX) this.ps.shift(); this.ps.push({ k: KINDS.indexOf(kind), x: at.x, y: at.y, z: at.z, vx: o.v?.[0] ?? 0, vy: o.v?.[1] ?? 0, vz: o.v?.[2] ?? 0, g: o.g ?? 0, s0: o.s0 ?? 1, s1: o.s1 ?? o.s0 ?? 1, sx: o.sx ?? 1, r: o.r ?? 0, vr: o.vr ?? 0, t: 0, d: o.d ?? 0.5, c: new THREE.Color(col), fade: o.fade ?? true, flat: o.flat ?? false }); }
  spray(kind: FxKind, at: THREE.Vector3, col: string, n: number, sp: number, o: FxOpt = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, e = Math.random() * 0.9 + 0.1, v = sp * (0.4 + Math.random() * 0.6); this.add(kind, at, col, { g: -9, r: a, vr: (Math.random() - 0.5) * 14, d: 0.5 + Math.random() * 0.4, ...o, s0: (o.s0 ?? 0.2) * (0.5 + Math.random()), s1: o.s1 ?? 0, v: [Math.cos(a) * v, e * v, Math.sin(a) * v * 0.4] }); } }
  impact(at: THREE.Vector3, col: string, big = 1) {
    const r = Math.random() * 6; this.add('burst', at, '#120d14', { s0: 0.7 * big, s1: 2 * big, d: 0.2, r, fade: false }); this.add('star', at, '#ffffff', { s0: 0.5 * big, s1: 1.7 * big, d: 0.18, r, fade: false }); this.add('star', at, col, { s0: 0.3 * big, s1: 1.25 * big, d: 0.24, r: r + 0.4, fade: false });
    this.add('ring', at, col, { s0: 0.4 * big, s1: 2.6 * big, d: 0.34 }); this.spray('drop', at, '#120d14', 7 * big, 5, { s0: 0.22 * big }); this.spray('shard', at, col, 6 * big, 6, { s0: 0.34 * big });
  }
  slash(at: THREE.Vector3, col: string, r: number, s = 2.6) { this.add('slash', at, '#120d14', { s0: s * 1.16, s1: s * 1.3, r, d: 0.24 }); this.add('slash', at, col, { s0: s, s1: s * 1.2, r, d: 0.22 }); this.add('slash', at, '#ffffff', { s0: s * 0.82, s1: s, r, d: 0.14 }); }
  update(dt: number, cam: THREE.Camera) {
    const R = new THREE.Vector3(), V = new THREE.Vector3(), Z = new THREE.Vector3(); cam.matrixWorld.extractBasis(R, V, Z); const P = this.pos.array as Float32Array, C = this.col.array as Float32Array, W = this.uv.array as Float32Array; let n = 0;
    this.ps = this.ps.filter(p => (p.t += dt) < p.d);
    for (const p of this.ps) {
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.vr * dt; const u = p.t / p.d, e = 1 - (1 - u) * (1 - u), s = (p.s0 + (p.s1 - p.s0) * e) / 2, c = Math.cos(p.r) * s, q = Math.sin(p.r) * s, a = p.fade ? 1 - u * u : 1;
      const U0 = (p.k % 4) / 4, V1 = 1 - Math.floor(p.k / 4) / 3; for (let v = 0; v < 4; v++) { const X = (v === 1 || v === 2 ? 1 : -1) * p.sx, Y = v > 1 ? 1 : -1, lx = X * c - Y * q, ly = X * q + Y * c, o = (n * 4 + v) * 3; if (p.flat) { P[o] = p.x + lx; P[o + 1] = p.y; P[o + 2] = p.z - ly; } else { P[o] = p.x + R.x * lx + V.x * ly; P[o + 1] = p.y + R.y * lx + V.y * ly; P[o + 2] = p.z + R.z * lx + V.z * ly; } const i = (n * 4 + v) * 4, j = (n * 4 + v) * 2; C[i] = p.c.r; C[i + 1] = p.c.g; C[i + 2] = p.c.b; C[i + 3] = a; W[j] = U0 + (X > 0 ? 0.25 : 0); W[j + 1] = V1 - (Y > 0 ? 0 : 1 / 3); }
      n++;
    }
    this.mesh.geometry.setDrawRange(0, n * 6); if (n) for (const a of [this.pos, this.col, this.uv]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4 * a.itemSize); a.needsUpdate = true; } this.mesh.visible = n > 0;
  }
}
