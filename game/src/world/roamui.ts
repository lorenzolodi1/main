import * as THREE from 'three';
import type { Roam, Spot } from './roam';
import { $, el, esc, icon, tap } from '../ui/dom';
import { depth } from '../ui/nav';
/** Comandi d'esplorazione: joystick che nasce sotto il pollice, tocco per camminare/interagire, swipe per scattare. */
export class RoamUI {
  el = el('<div class="bt roam"><div class="joy"><svg viewBox="0 0 100 100"><path d="M50 2L62 14 80 10 84 30 98 42 88 58 92 78 72 84 60 98 46 88 26 92 20 74 3 62 12 46 8 26 28 20Z" fill="#f4ead6" opacity=".55" stroke="#120d14" stroke-width="4"/></svg><b></b></div></div>'); private labs = new Map<Spot, HTMLElement>(); private raf = 0; private d?: { id: number; x: number; y: number; t: number; joy: boolean }; private keys = new Set<string>(); private near?: Spot;
  constructor(private r: Roam, extra: HTMLElement[] = []) { this.el.append(...extra); }
  mount() {
    $('#hud').replaceChildren(this.el); const w = $('#world'); w.addEventListener('pointerdown', this.down); w.addEventListener('pointermove', this.mv); addEventListener('pointerup', this.up); addEventListener('pointercancel', this.up); addEventListener('keydown', this.kd); addEventListener('keyup', this.ku); cancelAnimationFrame(this.raf); this.loop();
  }
  unmount() { cancelAnimationFrame(this.raf); const w = $('#world'); w.removeEventListener('pointerdown', this.down); w.removeEventListener('pointermove', this.mv); removeEventListener('pointerup', this.up); removeEventListener('pointercancel', this.up); removeEventListener('keydown', this.kd); removeEventListener('keyup', this.ku); this.release(); this.keys.clear(); this.el.remove(); for (const l of this.labs.values()) l.remove(); this.labs.clear(); }
  private wide = new Map<HTMLElement, number>(); /** Half a label's width, measured once: reading it every frame forces a layout each time. */
  private half(l: HTMLElement) { let w = this.wide.get(l); if (!w) { w = l.offsetWidth / 2 + 4; if (l.offsetWidth) this.wide.set(l, w); } return w; }
  private get R() { return parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.1; }
  private release() { this.d = undefined; this.r.move.set(0, 0); $('.joy', this.el).classList.remove('on'); }
  private down = (e: PointerEvent) => { if (this.d || this.r.locked) return; this.d = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), joy: false }; };
  private mv = (e: PointerEvent) => {
    const d = this.d; if (!d || d.id !== e.pointerId) return; let dx = e.clientX - d.x, dy = e.clientY - d.y; const l = Math.hypot(dx, dy), R = this.R, j = $('.joy', this.el);
    if (!d.joy) { if (l < 11) return; d.joy = true; const b = $('#app').getBoundingClientRect(); j.style.left = d.x - b.left + 'px'; j.style.top = d.y - b.top + 'px'; j.classList.add('on'); }
    if (l > R * 1.7) { d.x += dx * (1 - (R * 1.7) / l); d.y += dy * (1 - (R * 1.7) / l); const b = $('#app').getBoundingClientRect(); j.style.left = d.x - b.left + 'px'; j.style.top = d.y - b.top + 'px'; dx = e.clientX - d.x; dy = e.clientY - d.y; }
    const k = Math.min(1, Math.hypot(dx, dy) / R), a = Math.atan2(dy, dx); this.r.move.set(Math.cos(a) * k, Math.sin(a) * k); ($('b', j)).style.transform = `translate(${Math.cos(a) * k * R}px,${Math.sin(a) * k * R}px)`;
  };
  private up = (e: PointerEvent) => {
    const d = this.d; if (!d || d.id !== e.pointerId) return; const dx = e.clientX - d.x, dy = e.clientY - d.y, l = Math.hypot(dx, dy), t = performance.now() - d.t; this.release(); if (e.type === 'pointercancel') return;
    if (t < 230 && l > 42) this.r.dash(dx, dy); else if (!d.joy && t < 500) { const b = this.r.stage.canvas.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (!this.r.tap(x, y)) this.ground(x, y); }
  };
  private ground(x: number, y: number) { const c = new THREE.Raycaster(); c.setFromCamera(new THREE.Vector2((x / this.r.stage.w) * 2 - 1, 1 - (y / this.r.stage.h) * 2), this.r.cam); const p = c.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3()); if (!p || this.r.locked) return; this.r.goal = { x: p.x, z: p.z }; this.r.fx.add('ring', p.setY(0.06), '#120d14', { s0: 0.4, s1: 1.4, d: 0.35, flat: true }); }
  private kd = (e: KeyboardEvent) => { if (depth()) return; if (e.code === 'Space') this.r.dash(this.r.move.x || Math.sin(this.r.player.yaw), this.r.move.y || (this.r.move.x ? 0 : Math.cos(this.r.player.yaw))); else if ((e.code === 'KeyE' || e.code === 'Enter') && this.near) this.r.goTo(this.near); else this.keys.add(e.code); this.kmove(); };
  private ku = (e: KeyboardEvent) => { this.keys.delete(e.code); this.kmove(); };
  private kmove() { const k = (...c: string[]) => c.some(x => this.keys.has(x)) ? 1 : 0; this.r.move.set(k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'), k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp')); }
  private loop = () => {
    this.raf = requestAnimationFrame(this.loop); const r = this.r, P = r.player?.p; if (!P || r.stage.view !== r || r.stage.cover()) return; this.near = undefined; let bd = 3;
    for (const [s, l] of this.labs) if (!r.spots.includes(s)) { l.remove(); this.labs.delete(s); }
    for (const s of r.spots) {
      if (!s.label) continue; let l = this.labs.get(s); if (!l) { l = el(`<button class="lab"></button>`); tap(l, () => { if (!r.locked) r.goTo(s); }, null); this.labs.set(s, l); this.el.prepend(l); }
      const html = `${s.icon ? icon(s.icon) : ''}${esc(s.label)}`; if (l.dataset.h !== html) { l.dataset.h = html; l.innerHTML = html; this.wide.delete(l); } const d = Math.hypot(s.x - P.x, s.z - P.z), p = r.stage.project(new THREE.Vector3(s.x, (s.h ?? 1.9) + 0.35, s.z)), far = d > (s.far ?? 6.5) || r.locked || !p.vis;
      l.classList.toggle('far', far); l.classList.toggle('hot', !!s.hot); l.classList.toggle('dk', s.tone === 'dk'); if (!far) { const w = r.stage.w, hw = this.half(l); l.style.transform = `translate(${Math.max(hw, Math.min(w - hw, p.x)).toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-100%)`; if (d < bd) { bd = d; this.near = s; } }
    }
  };
}
