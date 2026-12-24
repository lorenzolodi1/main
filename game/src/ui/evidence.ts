// Things left lying around. Nobody will tell you to look at them; the story holds without them.
import * as THREE from 'three';
import { Kit } from '../gfx/toon';
import { EVIDENCE, LAST_PAGE, type Evidence } from '../data/story';
import { commit, save } from '../core/save';
import { sfx } from '../core/audio';
import { $, esc, tap } from './dom';
import { screen } from './nav';
import type { Roam, Spot } from '../world/roam';

export const found = () => EVIDENCE.filter(e => save().seen.includes(e.id));
export const allFound = () => found().length === EVIDENCE.length;
/** The object itself, small enough to walk past. */
const SHAPE: Record<string, (k: Kit) => void> = {
  e_ash: k => { k.box(0, 0, 0, 0.5, 0.42, 0.5, '#5a3a34', { sides: 'wood', front: 'wood' }); k.cyl(0, 0.42, 0, 0.16, 0.19, 0.07, '#b8b0c0', { seg: 10 }); k.cyl(0.05, 0.49, 0.03, 0.018, 0.018, 0.16, '#efe6d8', { seg: 5, axis: 'x', line: 0.01 }); },
  e_crib: k => { for (const z of [-0.26, 0.26]) for (let i = 0; i < 6; i++) k.box(-0.42 + i * 0.17, 0, z, 0.04, 0.6, 0.04, '#1a1216', { line: 0.014 }); k.box(0, 0.2, 0, 0.9, 0.06, 0.5, '#241a1c'); k.box(0, 0.26, 0, 0.7, 0.1, 0.36, '#e6dcc8', { rotY: 0.1 }); for (const z of [-0.26, 0.26]) k.box(0, 0.6, z, 0.98, 0.06, 0.06, '#1a1216'); },
  e_chart: k => { k.box(0, 0, 0, 0.05, 1.1, 0.05, '#8a8494'); k.box(0, 0.62, 0.05, 0.46, 0.6, 0.03, '#e8dcc6', { front: 'proof', rotX: -0.15 }); k.box(0, 0, 0, 0.4, 0.05, 0.3, '#8a8494'); },
  e_stairs: k => { k.box(0, 0, 0, 0.12, 1.25, 0.12, '#3a3448'); k.box(0, 0.9, 0.08, 0.62, 0.4, 0.05, '#f0e8da', { rotZ: -0.08 }); },
  e_phone: k => { k.box(0, 0, 0, 0.5, 0.62, 0.42, '#5a3a34', { front: 'wood', sides: 'wood' }); k.box(0, 0.62, 0, 0.36, 0.16, 0.26, '#1a1216'); k.box(0.36, 0.34, 0.2, 0.08, 0.3, 0.09, '#1a1216', { rotZ: 0.3 }); for (let i = 0; i < 4; i++) k.box(0.27 + (i % 2) * 0.05, 0.58 - i * 0.05, 0.16, 0.05, 0.05, 0.03, '#1a1216', { line: 0.006 }); },
  e_bottle: k => { for (let i = 0; i < 5; i++) { const x = -0.34 + i * 0.17, z = (i % 2) * 0.14; k.cyl(x, 0, z, 0.07, 0.07, 0.26, '#7fa89a', { seg: 7, line: 0.014 }); k.cyl(x, 0.26, z, 0.05, 0.026, 0.14, '#7fa89a', { seg: 6, line: 0.012 }); } },
  e_ring: k => { k.cyl(0, 0, 0, 0.22, 0.17, 0.5, '#7d6f8c', { seg: 8, cell: 'stone' }); k.cyl(0, 0.5, 0, 0.09, 0.09, 0.03, '#d9a83e', { seg: 9, line: 0.012 }); },
};
const paper = (k: Kit) => { k.box(0, 0.02, 0, 0.62, 0.02, 0.44, '#efe6d2', { top: 'proof', rotY: 0.3, line: 0.016 }); k.box(0.1, 0.045, 0.06, 0.5, 0.02, 0.4, '#e2d6bf', { top: 'text', rotY: -0.2, line: 0.016 }); };

export function read(e: Evidence): Promise<void> {
  return new Promise(done => {
    const nu = !save().seen.includes(e.id); if (nu) { save().seen.push(e.id); commit(); } sfx(nu ? 'drip' : 'page');
    const out = () => { s.close(); if (nu && allFound()) void last().then(done); else done(); };
    const s = screen(`<div class="evc"><small>${found().length} of ${EVIDENCE.length}</small><h2>${esc(e.title)}</h2><p class="el">${esc(e.text)}</p></div>`, 'evi', { back: () => out() });
    $('.back', s.el).style.display = 'none'; setTimeout(() => tap(s.el, out, 'page'), 350);
  });
}
/** What the sixteen of them say when they are laid side by side. */
export function last(): Promise<void> {
  return new Promise(done => {
    sfx('bell'); const out = () => { s.close(); done(); };
    const s = screen(`<div class="evc lst">${LAST_PAGE.map((p, i) => `<p class="el" style="--i:${i}">${esc(p)}</p>`).join('')}</div>`, 'evi', { back: () => out() });
    $('.back', s.el).style.display = 'none'; setTimeout(() => tap(s.el, out, 'page'), 2500);
  });
}
export function spotOf(r: Roam, e: Evidence, x: number, z: number, h: number, after: () => void, far = 1.9): Spot {
  return { id: e.id, label: e.title, x, z, r: 1.1, h, far, tone: 'dk', act: () => { r.locked = true; void read(e).then(() => { r.locked = false; after(); }); } };
}
/** Leaves one object in a room, if there is still one this person has not seen. */
export function leave(r: Roam, x: number, z: number, roll: number) {
  const L = EVIDENCE.filter(e => e.at === 'run' && !save().seen.includes(e.id)); if (!L.length) return;
  const e = L[Math.floor(roll * L.length)], k = new Kit(); (SHAPE[e.id] ?? paper)(k); const g = k.build(); g.position.set(x, 0, z); r.scene.add(g); if (SHAPE[e.id]) r.solid.push({ x, z, r: 0.28 });
  const s = spotOf(r, e, x, z, 0.7, () => { r.spots = r.spots.filter(q => q !== s); }); r.spots.push(s);
  let n = 0; const iv = setInterval(() => { if (!r.spots.includes(s) || ++n > 400) return clearInterval(iv); if (r.stage.view === r) r.fx.add('dot', new THREE.Vector3(x + Math.random() * 0.3 - 0.15, 0.6, z), '#fff0c8', { v: [0, 0.35, 0], s0: 0.07, s1: 0.01, d: 1.2 }); }, 1500);
}
/** The Alley's own: always there, for whoever stops. */
export const HOME_AT: Record<string, [x: number, z: number, h: number]> = { e_clock: [-2.6, -7.6, 3.2], e_shoe: [-2.6, 9.6, 0.5], e_wall: [-3.7, -4.9, 1.9], e_lamp: [3.3, 9.4, 1.7] };
