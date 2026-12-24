import * as THREE from 'three';
import { Roam } from './roam';
import { inkSea, Kit, U } from '../gfx/toon';
import type { Stage } from '../gfx/stage';
import { rng, pick } from '../core/rng';
import { BONE } from '../art/draw';

/** Il Vicolo delle Bozze: strada di libri, casse tipografiche e panni di carta stesi. */
export class Hub extends Roam {
  private rollers: THREE.Object3D[] = []; private t = 0; spin = 1;
  static async make(stage: Stage, player: string, npcs: { id: string; fig: string; x: number; z: number; h?: number; flip?: boolean; yaw?: number; base?: string }[]): Promise<Hub> {
    const h = new Hub(stage); h.build(); h.enter(); h.scene.background = new THREE.Color('#2b1f3d');
    await h.spawnPlayer(player, 0, 6.6);
    for (const n of npcs) { const a = await h.addActor(n.fig, n.x, n.z, n.h, n.base ?? 'calm'); a.facing(n.yaw ?? (n.flip ? -0.7 : 0.7), true); h.npc.set(n.id, a); h.solid.push({ x: n.x, z: n.z, r: 0.42 }); }
    return h;
  }
  npc = new Map<string, import('../gfx/actor').Actor>();
  enter() { U.fog.value.set('#2b1f3d'); U.fogR.value.set(12, 27); }
  private build() {
    const k = new Kit(), r = rng(21), RED = '#d8382c', PL = '#5a3f78', NAV = '#35406e', GO = '#e3b04b', TE = '#2c8c7a';
    this.walk = [{ x0: -4.1, x1: 4.1, z0: -7.2, z1: 11.4 }]; this.bounds = { x0: -3.4, x1: 3.4, z0: -5, z1: 8 }; this.camX = 0.62;
    // selciato: pagine e caratteri di piombo
    k.box(0, -0.4, 2, 13, 0.4, 28, '#c9b6a6', { top: 'cobble', topRep: [5, 10], topCol: '#d9c7b4', line: 0 });
    for (let i = 0; i < 12; i++) { const x = -4 + r() * 8, z = -6 + r() * 16; k.box(x, -0.02, z, 0.9 + r() * 0.8, 0.03, 1.2 + r() * 0.8, BONE, { top: pick(r, ['text', 'proof', 'glyphs'] as const), rotY: r() * 6, line: 0.012 }); }
    k.box(0, 0, 3.4, 1.7, 0.04, 14, '#a8332b', { line: 0.02, top: 'hatch', topRep: [1, 7] }); // passatoia
    for (const x of [-4.5, 4.5]) k.box(x, 0, 3.6, 0.7, 0.24, 18, '#8d7c8c', { top: 'hatch', topRep: [1, 10] });
    // edifici-libro e case tipografiche
    const house = (x: number, z: number, w: number, hh: number, d: number, c: string, roof: string) => { k.box(x, 0, z, w, hh, d, c, { front: 'windows', sides: 'windows', rep: [Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(hh / 2.2))] }); k.roof(x, hh, z, w + 0.5, 1.3, d + 0.4, roof); k.box(x + (x < 0 ? 1 : -1) * w * 0.18, 0, z + d / 2 + 0.05, 1.1, 1.9, 0.12, '#6b4632', { front: 'door' }); };
    const book = (x: number, z: number, w: number, hh: number, d: number, c: string, rot = 0) => { k.box(x, 0, z, w, hh, d, c, { front: 'spine', rotY: rot, line: 0.05 }); k.box(x, hh - 0.02, z - 0.08, w - 0.3, 0.1, d - 0.3, BONE, { top: 'hatch', rotY: rot, line: 0 }); };
    house(-7.15, 8, 4.4, 4.6, 3.4, '#8a6a9a', RED); house(-6.95, 3.4, 3.6, 3.4, 3.2, '#c47a4a', NAV); book(-6.25, -0.6, 2.4, 5, 1.6, '#7c2430', 0.1); book(-6.45, -3, 2.2, 4, 1.5, TE, -0.06); house(-6.85, -6.4, 3.8, 5.4, 3, '#6b7aa8', '#7c2430');
    house(7.25, 9, 4.2, 4, 3.4, '#5f8a86', '#6b3a6a'); book(6.35, 5.6, 2.4, 4.4, 1.5, NAV, -0.08); house(7.15, 2, 3.8, 3.6, 3, '#b8584a', '#3b2a50'); house(7.55, -7, 3.6, 5.6, 3.2, '#a0885a', TE);
    for (const [x, z, p] of [[-4.9, 5.4, 'posterA'], [-4.9, -4.9, 'posterB'], [4.9, 2.6, 'posterC'], [3.1, -6.6, 'posterB']] as const) { k.box(x, 0, z, 0.12, 2.6, 0.12, '#3a2a3a'); k.box(x, 1.2, z + 0.1, 1.3, 1.5, 0.06, '#ffffff', { front: p, rotZ: (r() - 0.5) * 0.16 }); }
    // lampioni-pennino
    for (const [x, z] of [[-3.7, 7.2], [3.7, 6.8], [-3.7, -1.6], [3.7, 0.2]] as const) { k.cyl(x, 0, z, 0.2, 0.09, 0.3, '#3a2a40'); k.cyl(x, 0.3, z, 0.06, 0.05, 2.7, '#3a2a40', { seg: 6 }); k.cyl(x, 2.75, z, 0.3, 0.08, 0.18, GO, { seg: 8 }); k.cyl(x, 2.2, z, 0.02, 0.26, 0.55, '#ffe9a0', { seg: 6 }); this.solid.push({ x, z, r: 0.22 }); }
    // banco di Nerina
    k.box(-3.2, 0, 3.2, 2.2, 0.95, 0.9, '#7c5238', { front: 'wood', top: 'wood' }); for (const x of [-4.25, -2.15]) k.box(x, 0, 2.6, 0.1, 2.5, 0.1, '#5a3a2c'); k.box(-3.2, 2.3, 3, 2.7, 0.14, 1.5, TE, { rotX: 0.32, top: 'hatch', topRep: [3, 1] }); k.box(-3.2, 1.7, 3.62, 2.1, 0.62, 0.08, '#fff', { front: 'carte' });
    for (let i = 0; i < 5; i++) k.box(-4 + i * 0.4, 0.95, 3.2 + (i % 2) * 0.16, 0.3, 0.14 + r() * 0.3, 0.42, pick(r, [BONE, RED, NAV, GO]), { rotY: r(), line: 0.02 });
    this.blocks.push({ x0: -4.3, x1: -2.1, z0: 2.4, z1: 3.7 });
    // atelier di Tullio
    k.box(3.3, 0, 4.4, 2.2, 0.95, 0.9, '#5a3f78', { front: 'typecase', rep: [2, 1], top: 'wood' }); for (const x of [2.25, 4.35]) k.box(x, 0, 3.8, 0.1, 2.5, 0.1, '#3b2a50'); k.box(3.3, 2.3, 4.2, 2.7, 0.14, 1.5, PL, { rotX: 0.32, top: 'hatch', topRep: [3, 1] }); k.box(3.3, 1.7, 4.82, 2.1, 0.62, 0.08, '#fff', { front: 'atelier' });
    for (let i = 0; i < 4; i++) k.cyl(2.6 + i * 0.45, 0.95, 4.4, 0.13, 0.13, 0.5, ['#e5342b', '#f0b41c', '#35c4ff', '#8bd14a'][i], { seg: 8, line: 0.02 }); this.blocks.push({ x0: 2.2, x1: 4.4, z0: 3.6, z1: 4.9 });
    // la Rotativa
    k.box(0, 0, -9.4, 7.6, 0.7, 2.8, '#4b4f5b', { front: 'typecase', rep: [6, 1], top: 'hatch', topRep: [4, 1] }); k.box(-3.3, 0.7, -9.6, 1, 4.6, 2, '#8c2a22', { front: 'typecase', rep: [1, 4], line: 0.06 }); k.box(3.3, 0.7, -9.6, 1, 4.6, 2, '#8c2a22', { front: 'typecase', rep: [1, 4], line: 0.06 }); k.box(0, 5, -9.6, 8.4, 0.8, 2.3, '#8c2a22', { line: 0.06 }); k.roof(0, 5.8, -9.6, 5, 1.5, 1.6, GO, 'hatch');
    k.box(0, 0.7, -10.4, 5.8, 4.4, 0.3, '#2a1f33', { front: 'glyphs', rep: [3, 2] }); k.box(0, 1.0, -8.35, 4.6, 0.12, 1.4, BONE, { rotX: 0.5, top: 'text', topRep: [3, 1], line: 0.03 }); for (const x of [-4.4, 4.4]) { k.cyl(x, 0, -8.6, 0.5, 0.42, 1.2, GO, { seg: 10 }); k.cyl(x, 1.2, -8.6, 0.14, 0.14, 3.6, '#6f7480', { seg: 8 }); }
    this.blocks.push({ x0: -4.9, x1: 4.9, z0: -12, z1: -7.6 });
    // casse, pile di libri
    for (const [x, z, s] of [[-3.4, 9.8, 1], [3.4, 9.6, 0.9], [-3.5, -4.4, 1], [3.5, 8.2, 0.8], [2.2, 10.7, 0.7]] as const) { k.box(x, 0, z, 0.9 * s, 0.7 * s, 0.8 * s, '#7c5238', { front: 'wood', top: 'typecase', rotY: r() - 0.5 }); for (let i = 0; i < 3; i++) k.box(x + (r() - .5) * .1, 0.7 * s + i * 0.17, z, 0.6 * s, 0.16, 0.5 * s, pick(r, [RED, TE, NAV, GO]), { rotY: r() * 2, line: 0.02 }); this.solid.push({ x, z, r: 0.6 * s }); }
    // panni di carta stesi tra le case
    for (const z of [6.6, 1.2, -3.4]) { for (let i = 0; i < 7; i++) { const x = -5 + i * 1.6 + r() * 0.5; if (Math.abs(x) < 2.6) continue; k.box(x, 3.6, z, 0.8, 1, 0.02, BONE, { front: pick(r, ['text', 'proof', 'posterA', 'glyphs'] as const), wind: 0.5, line: 0.025 }); } }
    // portale del Margine
    k.box(4.2, 0, -4.4, 2.8, 0.25, 1.4, '#3b2a50', { top: 'hatch' }); k.box(3, 0.25, -4.7, 0.5, 3.4, 0.6, BONE, { front: 'text', rep: [1, 4] }); k.box(5.4, 0.25, -4.7, 0.5, 3.4, 0.6, BONE, { front: 'text', rep: [1, 4] }); k.box(4.2, 3.6, -4.7, 3.4, 0.6, 0.8, RED, { front: 'glyphs', rep: [3, 1] }); this.blocks.push({ x0: 2.7, x1: 5.8, z0: -5.4, z1: -3.9 });
    this.scene.add(k.build(), inkSea('#3b2a50', '#1c1329', '#6a3a78', -0.6));
    const door = new THREE.Mesh(new THREE.PlaneGeometry(2, 3.4), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v; uniform float time; void main(){ vec2 p=v-.5; p.x*=.6; float r=length(p), a=atan(p.y,p.x); float s=sin(a*3.+r*26.-time*3.2); vec3 c=s>.25?vec3(.96,.92,.84):s>-.1?vec3(.07,.05,.08):vec3(.9,.2,.17); gl_FragColor=vec4(c,1.);}' })); door.position.set(4.2, 1.95, -4.6); this.scene.add(door);
    for (const [y, z, R, c] of [[2.2, -9.2, 0.62, '#c4c9d4'], [3.5, -9.4, 0.72, BONE], [4.5, -9.9, 0.45, '#e5342b']] as const) { const c2 = new Kit(); c2.cyl(0, 0, 0, R, R, 5.4, c, { axis: 'x', seg: 14, cell: 'typecase' }); const o = c2.build(); o.position.set(0, y, z); this.scene.add(o); this.rollers.push(o); }
    this.tick = dt => { this.t += dt; this.rollers.forEach((o, i) => { o.rotation.x += dt * (i % 2 ? -1 : 1) * 0.9 * this.spin; }); if (Math.random() < dt * 3) this.fx.add(Math.random() < .6 ? 'page' : 'glyph', new THREE.Vector3((Math.random() - .5) * 12, 6, this.player.p.z - 6 + Math.random() * 10), Math.random() < .3 ? '#e5342b' : BONE, { s0: .34, s1: .3, d: 5, v: [.5, -1.1, .2], vr: (Math.random() - .5) * 3, r: Math.random() * 6 }); };
  }
}
