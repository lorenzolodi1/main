import * as THREE from 'three';
import { Roam } from './roam';
import { Kit, U } from '../gfx/toon';
import { HOME, mood, Prop, seaOf } from './set';
import type { Stage } from '../gfx/stage';
import { rng, pick } from '../core/rng';

/** Il Vicolo delle Bozze: strada di libri, casse tipografiche e panni di carta stesi. */
export class Hub extends Roam {
  private rollers: THREE.Object3D[] = []; private t = 0; spin = 1;
  static async make(stage: Stage, player: string, npcs: { id: string; fig: string; x: number; z: number; h?: number; flip?: boolean; yaw?: number; base?: string }[]): Promise<Hub> {
    const h = new Hub(stage); h.build(); h.enter(); h.scene.background = new THREE.Color(HOME.bg);
    await h.spawnPlayer(player, 0, 6.6);
    for (const n of npcs) { const a = await h.addActor(n.fig, n.x, n.z, n.h, n.base ?? 'calm'); a.facing(n.yaw ?? (n.flip ? -0.7 : 0.7), true); h.npc.set(n.id, a); h.solid.push({ x: n.x, z: n.z, r: 0.42 }); }
    return h;
  }
  npc = new Map<string, import('../gfx/actor').Actor>();
  enter() { mood(HOME); }
  private build() {
    const t = HOME, k = new Kit(), r = rng(21), p = new Prop(k, t, r, this.lamps), GO = '#d9a83e', RED = '#8d1a20', WD = '#5a3a34';
    this.walk = [{ x0: -4.1, x1: 4.1, z0: -7.2, z1: 11.4 }]; this.bounds = { x0: -2.6, x1: 2.6, z0: -5, z1: 8.4 }; this.camX = 0.75;
    for (let x = -6; x < 6; x++) for (let z = -9; z < 14; z++) k.tile(x, 0, z, t.floor, Math.abs(x + 0.5) < 1 && z > -6 ? 'slab' : 'cobble', x, z);
    k.box(0, -4, 2.5, 12, 3.99, 23, t.edge, { cell: 'stone', rep: [6, 2] });
    for (const x of [-4.6, 4.6]) k.box(x, 0, 3.4, 0.8, 0.2, 21, t.edge, { cell: 'stone', rep: [10, 1], topRep: [1, 10], top: 'stone' });
    k.box(0, 0.012, -5.6, 3.2, 0.012, 3.2, '#d8ccb8', { top: 'names', line: 0.02, rotY: 0.04 }); p.pages(-1.8, 8, 4, 0.9); p.pages(1.9, 5.6, 3, 0.7); p.pages(-2.2, -0.4, 4, 0.8); p.pages(1.2, 1.4, 3, 0.8);
    // both sides: leaning houses, shut
    const col = [t.wall, '#6a5a78', '#5c5878', '#7a6070']; let i = 0; for (const s of [-1, 1]) for (let z = 11; z > -9;) { const d = 2.6 + r() * 1.4; if (s > 0 && z < -2 && z > -7) { z -= 3.4; continue; } p.house(s * (7 + r() * 0.4), z - d / 2, 4, 3.4 + r() * 3.2, d - 0.1, col[i++ % 4]); k.box(s * 5.02, 0, z - d / 2, 0.1, 1.9, 1.1, WD, { sides: 'door' }); z -= d; }
    p.tower(-7.8, -9.5, 8.6, 2.6); p.house(7.8, -10.6, 4, 7, 3); p.house(-3.8, -13, 4, 5, 2); p.house(3.8, -13, 4, 5.6, 2);
    for (const [x, z] of [[-3.75, 7.2], [3.75, 5.9], [-3.75, -1.2], [3.75, 0.2]] as const) { p.lamp(x, z, 2.7, x < 0 ? 1 : -1); this.solid.push({ x, z, r: 0.24 }); }
    k.cyl(3.7, 0, 9.4, 0.24, 0.14, 0.24, t.trim, { seg: 8 }); k.cyl(3.7, 0.24, 9.4, 0.055, 0.045, 2.7, t.trim, { seg: 6 }); k.box(3.38, 2.86, 9.4, 0.8, 0.07, 0.07, t.trim); k.cyl(3.08, 2.3, 9.4, 0.1, 0.12, 0.3, '#3a3448', { seg: 6 }); this.solid.push({ x: 3.7, z: 9.4, r: 0.24 }); // lamp 7, never lit
    for (const z of [9.6, 1.6, -2.6]) { p.sheets(-5.6, -2.7, 3.4, z); p.sheets(2.7, 5.6, 3.5, z - 0.8); }
    // Nerina: what was in their pockets
    p.coffin(-3.2, 3.2, Math.PI / 2); k.box(-3.2, 0.45, 3.2, 2.2, 0.05, 1, '#d8ccb8', { top: 'wood', line: 0.02 }); for (const x of [-4.25, -2.15]) k.box(x, 0, 2.6, 0.09, 2.5, 0.09, t.trim); k.box(-3.2, 2.3, 2.9, 2.6, 0.08, 1.3, '#1d5a52', { rotX: 0.3 }); k.box(-3.2, 1.72, 3.5, 1.7, 0.56, 0.06, '#efe6d8', { front: 'carte' }); for (let j = 0; j < 7; j++) k.box(-4.1 + j * 0.3, 0.5, 3.2 + (j % 2) * 0.2 - 0.1, 0.2, 0.08 + r() * 0.26, 0.28, pick(r, ['#8d1a20', '#3a4468', GO, '#d8ccb8'] as const), { rotY: r(), line: 0.018 }); this.blocks.push({ x0: -4.3, x1: -2.1, z0: 2.4, z1: 3.7 }); p.candles(-4, 3.95, 5);
    // Tullio: shrouds
    k.box(3.3, 0, 4.4, 2.2, 0.9, 0.9, WD, { front: 'wood', top: 'wood' }); for (const x of [2.25, 4.35]) k.box(x, 0, 3.8, 0.09, 2.5, 0.09, t.trim); k.box(3.3, 2.3, 4.1, 2.6, 0.08, 1.3, '#4b2a66', { rotX: 0.3 }); k.box(3.3, 1.72, 4.7, 1.7, 0.56, 0.06, '#efe6d8', { front: 'atelier' }); for (let j = 0; j < 4; j++) { const x = 2.5 + j * 0.52; k.box(x, 1.05, 3.9, 0.34, 1.05, 0.12, ['#efe6d8', '#8d1a20', '#2a2444', '#c9bca8'][j], { wind: 0.12, line: 0.02 }); k.cyl(x, 0.9, 4.4, 0.1, 0.1, 0.34, ['#8d1a20', GO, '#3a6a8a', '#efe6d8'][j], { seg: 8, line: 0.018 }); } this.blocks.push({ x0: 2.2, x1: 4.4, z0: 3.6, z1: 4.9 }); this.lamps.push([3.3, 1.6, 5, 3.4, '#b98cff']);
    // the wall with fifteen names, and a place for flowers
    k.box(-4.5, 0, -4.9, 0.3, 2.3, 2.4, t.edge, { sides: 'names' }); p.candles(-3.95, -4.9, 7);
    // the Press
    k.box(0, 0, -9.4, 7.8, 0.7, 2.8, t.trim, { front: 'stone', rep: [4, 1], cell: 'stone' }); for (const x of [-3.3, 3.3]) { k.box(x, 0.7, -9.7, 1.1, 5.2, 1.8, '#4a1a20', { front: 'names', rep: [1, 4], line: 0.06 }); k.cyl(x, 5.9, -9.7, 0.5, 0.02, 1.8, t.trim, { seg: 4 }); k.cyl(x * 1.36, 0, -8.6, 0.42, 0.36, 1.1, GO, { seg: 10 }); k.cyl(x * 1.36, 1.1, -8.6, 0.12, 0.12, 4.4, t.trim, { seg: 8 }); } k.box(0, 5.4, -9.7, 7.8, 0.7, 1.9, '#4a1a20', { line: 0.06 }); k.box(0, 6.1, -9.7, 2.6, 2.6, 1.2, t.wall, { front: 'clock' }); k.cyl(0, 8.7, -9.7, 1.9, 0.02, 2.2, t.trim, { seg: 4, ph: Math.PI / 4 });
    k.box(0, 0.7, -10.5, 5.8, 4.8, 0.3, '#120c18', { front: 'hatch', rep: [3, 2] }); k.box(0, 0.9, -8.3, 4.4, 0.06, 1.5, '#e8dcc6', { rotX: 0.5, top: 'names', topRep: [2, 1], line: 0.03 }); this.lamps.push([0, 2.4, -8.2, 6, '#ff5a2a'], [0, 1, -6.6, 4, '#ff7a3a']); this.blocks.push({ x0: -4.9, x1: 4.9, z0: -12, z1: -7.6 }); p.candles(-2.7, -7.2, 9, false); p.candles(2.7, -7.2, 9, false); for (const x of [-1.9, 1.9]) p.chain(x, 4.2, 5.5, -8.8);
    // crates, graves without occupants
    for (const [x, z, n] of [[-3.5, 9.8, 6], [-3.5, 0.6, 5], [3.5, 7.9, 4]] as const) { p.books(x, z, n, 0.9); this.solid.push({ x, z, r: 0.45 }); } p.grave(-3.6, 5.4, 0.9, 0.5); this.solid.push({ x: -3.6, z: 5.4, r: 0.4 });
    // the arch into the Margin
    k.box(4.2, 0, -4.4, 2.8, 0.22, 1.4, t.edge, { cell: 'stone', top: 'stone' }); for (const x of [2.95, 5.45]) { k.box(x, 0.22, -4.7, 0.55, 3.3, 0.6, t.wall, { front: 'stone', rep: [1, 3] }); k.cyl(x, 3.5, -4.7, 0.3, 0.02, 1.3, t.trim, { seg: 4 }); } k.poly(4.2, 3.3, -5, [[-1.5, 0], [1.5, 0], [1.5, 0.3], [0, 1.3], [-1.5, 0.3]], 0.6, t.wall, { axis: 'z', cell: 'stone' }); this.blocks.push({ x0: 2.7, x1: 5.8, z0: -5.4, z1: -3.9 }); this.lamps.push([4.2, 1.6, -3.9, 4.6, '#e5342b']);
    p.skyline(14, 17, 26, -4, -1.3, 1.3); this.scene.add(k.build(), seaOf(t, -3));
    const door = new THREE.Mesh(new THREE.PlaneGeometry(2, 3.2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v; uniform float time; void main(){ vec2 p=v-.5; p.x*=.6; float r=length(p), a=atan(p.y,p.x); float s=sin(a*3.+r*26.-time*2.4); vec3 c=s>.45?vec3(.77,.14,.16):s>.1?vec3(.3,.05,.09):vec3(.05,.03,.06); if(r<.05) c=vec3(1.,.96,.9); gl_FragColor=vec4(c,1.);}' })); door.position.set(4.2, 1.8, -4.6); this.scene.add(door);
    for (const [y, z, R, c] of [[2.2, -9.2, 0.62, '#8a8494'], [3.5, -9.4, 0.72, '#e8dcc6'], [4.5, -9.9, 0.45, RED]] as const) { const c2 = new Kit(); c2.cyl(0, 0, 0, R, R, 5.4, c, { axis: 'x', seg: 14, cell: 'names' }); const o = c2.build(); o.position.set(0, y, z); this.scene.add(o); this.rollers.push(o); }
    this.tick = dt => { this.t += dt; this.rollers.forEach((o, j) => { o.rotation.x += dt * (j % 2 ? -1 : 1) * 0.6 * this.spin; }); if (Math.random() < dt * 5) this.fx.add(Math.random() < .25 ? 'page' : 'dot', new THREE.Vector3((Math.random() - .5) * 10, 5, this.player.p.z - 6 + Math.random() * 10), Math.random() < .3 ? '#ff9c4c' : '#c9c4e0', { s0: .07, s1: .06, d: 5, v: [.3, -0.9, .1], vr: (Math.random() - .5) * 3, r: Math.random() * 6 }); };
  }
}
