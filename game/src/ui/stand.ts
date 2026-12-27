import * as THREE from 'three';
import { Portrait, shot, studio } from './portrait';
import { pack } from '../core/packs';
import { save } from '../core/save';

/** Painted figures ready for the Character page. Pictures are cut by art2d/cut.py; `head` is where the face is, in 0..1 of the cut picture. */
export const ART: Record<string, { head: [number, number]; w: number }> = { rigo: { head: [0.54, 0.115], w: 0.76 } };
const PAD = 0.075, BODY = 1 / (1 + 2 * PAD); // same margin as cut.py
const load = async (n: string) => createImageBitmap(new Blob([await pack(`art/${n}.webp`)], { type: 'image/webp' }), { colorSpaceConversion: 'none' });
const VS = `uniform sampler2D map2;uniform vec2 size,piv,at,res,tilt;varying vec2 u;varying float z;
void main(){u=vec2(uv.x,1.-uv.y);z=texture2D(map2,u).g-.42;vec3 p=vec3((u.x-piv.x)*size.x,(piv.y-u.y)*size.y,z*size.y*.2);
float cx=cos(tilt.x),sx=sin(tilt.x),cy=cos(tilt.y),sy=sin(tilt.y);p=vec3(p.x*cx+p.z*sx,p.y,p.z*cx-p.x*sx);p=vec3(p.x,p.y*cy-p.z*sy,p.z*cy+p.y*sy);
float D=size.y*2.2;p.xy*=D/(D-p.z);vec2 q=vec2(at.x+p.x,at.y-p.y)/res*2.-1.;gl_Position=vec4(q.x,-q.y,-p.z/size.y*.5,1.);}`;
/** Paper edge, then dots that thin out as they leave the figure. */
const HALO = `uniform sampler2D map2;uniform vec2 size;uniform float rem;varying vec2 u;varying float z;
void main(){float d=texture2D(map2,u).r*${PAD.toFixed(3)}*size.y/rem;float edge=1.-smoothstep(.085,.115,d);
vec2 p=u*size/rem;p=mat2(.8,.6,-.6,.8)*p/.19;vec2 c=fract(p)-.5;float r=.47*(1.-smoothstep(.1,.72,d));float w=.05+.02/rem*20.;
float dot_=r>.07?1.-smoothstep(r-w,r+w,length(c)):0.;float a=max(edge,dot_);gl_FragColor=vec4(vec3(.957,.918,.839)*a,a);}`;
const FS = `uniform sampler2D map1;uniform vec2 tilt;varying vec2 u;varying float z;void main(){vec4 c=texture2D(map1,u);if(c.a<.02)discard;gl_FragColor=c;}`;
const ease = (t: number) => t * t * (3 - 2 * t), lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The figure of the Character page: half hidden behind the file, or whole when the file is pulled down. Painted if there is a picture, modelled if not. */
export class Stand extends Portrait {
  /** 0 file up, 1 whole figure. */ t = 0; goal = 0; /** Orbit wanted by the finger, -1..1. */ look = new THREE.Vector2(); private tilt = new THREE.Vector2(); private clock = 0; private kick = 0; private art?: { id: string; tex: THREE.Texture[]; mesh: THREE.Mesh[]; u: Record<string, THREE.IUniform>; ar: number }; private world = new THREE.Scene(); held = false;
  constructor(cls: string, private onT: (t: number) => void) { super('knee', cls); }
  painted(id: string, tab: string) { return !!ART[id] && tab !== 'costumi'; }
  async show(id: string, tab: string) {
    if (!this.painted(id, tab)) { this.wipeArt(); await super.set(id, { expr: 'neutral', flip: false, clip: 'calm' }); return; }
    if (this.art?.id === id) return; const k = ++this.tok; this.ready = (async () => {
      const [a, b] = await Promise.all([load(id), load(id + '.map')]); if (k !== this.tok) { a.close(); b.close(); return; } this.wipeArt(); this.a?.dispose(); this.a = undefined; this.id = id;
      const tex = [a, b].map((x, i) => { const t = new THREE.Texture(x); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = !i; t.minFilter = i ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.anisotropy = i ? 1 : 4; t.needsUpdate = true; return t; });
      const u = { map1: { value: tex[0] }, map2: { value: tex[1] }, size: { value: new THREE.Vector2() }, piv: { value: new THREE.Vector2() }, at: { value: new THREE.Vector2() }, res: { value: new THREE.Vector2() }, tilt: { value: this.tilt }, rem: { value: 1 } };
      const g = new THREE.PlaneGeometry(1, 1, 56, 100), mk = (f: string, depth: boolean, o: number) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: f, transparent: true, depthTest: depth, depthWrite: depth, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; m.renderOrder = o; return m; };
      const mesh = [mk(HALO, false, 0), mk(FS, true, 1)]; this.world.add(...mesh); this.art = { id, tex, mesh, u, ar: a.width / a.height }; this.wake();
    })().catch(async () => { if (k === this.tok) await super.set(id, { expr: 'neutral', flip: false, clip: 'calm' }); }); return this.ready;
  }
  private wipeArt() { const A = this.art; if (!A) return; this.art = undefined; this.world.clear(); for (const t of A.tex) { t.dispose(); (t.image as ImageBitmap).close(); } for (const m of A.mesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
  play(clip: string) { if (this.art) this.kick = 1; else super.play(clip); }
  drop() { this.wipeArt(); super.drop(); }
  draw(dt: number) {
    if (!this.a && !this.art) return; const calm = save().set.calm, host = this.cv.parentElement!, W = host.clientWidth, H = host.clientHeight; if (!W || !H) return; this.clock += dt;
    if (!this.held && this.t !== this.goal) { this.t += (this.goal - this.t) * (1 - Math.exp(-dt * 13)); if (Math.abs(this.goal - this.t) < 0.002) this.t = this.goal; this.onT(this.t); }
    const f = 1 - Math.exp(-dt * (this.held ? 16 : 6)), sway = calm || this.held ? 0 : 1; this.tilt.x += (this.look.x * 0.32 + sway * 0.03 * Math.sin(this.clock * 0.7) - this.tilt.x) * f; this.tilt.y += (this.look.y * 0.2 + sway * 0.012 * Math.sin(this.clock * 0.9) - this.tilt.y) * f; this.kick *= Math.exp(-dt * 7);
    this.fast = this.held || this.t !== this.goal || Math.hypot(this.tilt.x, this.tilt.y) > 0.06 || this.kick > 0.03;
    // the file hides the lower half: do not paint what nobody sees
    const d = Math.min(2, devicePixelRatio), h = this.t > 0 || this.held ? H : Math.round(H * 0.62), pw = Math.round(W * d), ph = Math.round(h * d); if (this.cv.width !== pw || this.cv.height !== ph) { this.cv.width = pw; this.cv.height = ph; this.cv.style.height = h + 'px'; }
    const c = (this.c2 ??= this.cv.getContext('2d')!), t = ease(this.t), rem = parseFloat(getComputedStyle(document.documentElement).fontSize); c.clearRect(0, 0, pw, ph);
    if (this.art) {
      const A = this.art, I = ART[A.id], u = A.u, open = Math.min(H * 0.86, W * 0.95 / (A.ar * I.w) * BODY), fig = lerp(H * 0.98, open, t) * (1 + this.kick * 0.035), hs = fig / BODY, ws = hs * A.ar; const top = lerp(H * 0.055, (H - open) * 0.5 + H * 0.005, t);
      const px = lerp(I.head[0], 0.5, t), py = lerp(I.head[1] + 0.12, 0.45, t); u.size.value.set(ws, hs); u.piv.value.set(px, py); u.at.value.set(lerp(W * 0.67, W * 0.5, t), top - PAD * BODY * hs + py * hs); u.res.value.set(W, h); u.rem.value = rem;
      const { r } = studio(); if (r.domElement.width < pw || r.domElement.height < ph) r.setSize(Math.max(pw, r.domElement.width), Math.max(ph, r.domElement.height), false); const CH = r.domElement.height; r.setViewport(0, 0, pw, ph); r.setScissor(0, 0, pw, ph); r.setScissorTest(true); r.clear(); r.render(this.world, this.cam); c.drawImage(r.domElement, 0, CH - ph, pw, ph, 0, 0, pw, ph); return;
    }
    const a = this.a!, bh = a.chara.b.h, fig = lerp(H * 0.66, Math.min(H * 0.84, W * 1.9), t), m = bh / fig, vis = h * m, top = lerp(H * 0.075, (H - fig) * 0.5, t); a.weapon(this.t > 0.02); a.facing(0.42 * (1 - t * 0.6) + this.tilt.x * 2.4, true); a.update(dt);
    shot(this.scene, a.chara.b, this.id, this.t > 0.02 ? 'full' : 'knee', W, h, 1, 0, 0, this.cam, c, d, undefined, { vis, cx: (W * 0.5 - lerp(W * 0.7, W * 0.5, t)) * m, cy: bh - (h * 0.5 - top) * m });
  }
}
