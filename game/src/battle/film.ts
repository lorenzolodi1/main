// The projector: a dark room outside the arena where one body, one light and a few objects tell who a person is.
import * as THREE from 'three';
import type { Stage, View } from '../gfx/stage';
import { Actor, lightTo } from '../gfx/actor';
import { Fx } from '../gfx/fx';
import { Kit, lampsAt, NOISE, Swarm, U } from '../gfx/toon';
import { CLIPS, type ClipDef, type Mood } from '../chara/anim';
import { ELEMENTS, CHAR } from '../data/characters';
import { sfx, type Sfx } from '../core/audio';
import { buzz } from '../core/audio';

/** Camera on a leash: [yaw, pitch, distance, height it looks at, side, fov, roll] in degrees and metres. */
export type Cam = [number, number, number, number, number, number, number];
export interface Shot { d: number; a: Cam; b?: Cam; ease?: 'out' | 'in' | 'io' | 'lin'; bg?: number; pal?: [string, string, string]; mood?: Mood; gaze?: [number, number, number]; cut?: Sfx }
export interface Film { pal: [string, string, string]; bg: number; rim?: string; key?: string; amb?: string; clip: ClipDef; shots: Shot[]; build?: (c: Reel) => void | Promise<void>; tick?: (c: Reel, t: number, dt: number) => void; weapon?: boolean; lamps?: [number, number, number, number, string][]; floor?: string; end?: string }
const EZ = { out: (t: number) => 1 - (1 - t) ** 3, in: (t: number) => t * t * t, io: (t: number) => t * t * (3 - 2 * t), lin: (t: number) => t };
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a = 1) => (Math.random() - 0.5) * 2 * a, sat = (v: number) => Math.max(0, Math.min(1, v)), step = (a: number, b: number, t: number) => { const x = sat((t - a) / (b - a)); return x * x * (3 - 2 * x); };

/** Flat graphic backdrops, in screen space, three inks each. 0 rays · 1 maelstrom · 2 rain · 3 great disc · 4 speed · 5 fire · 6 empty page · 7 bands · 8 stave */
const bgMat = () => new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { time: { value: 0 }, mode: { value: 0 }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, ctr: { value: new THREE.Vector2(0.5, 0.55) }, asp: { value: 0.5 }, k: { value: 0 }, dot: U.dot },
  vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,1.,1.); }',
  fragmentShader: `precision highp float; varying vec2 v; uniform float time,asp,k,dot; uniform int mode; uniform vec3 a,b,c; uniform vec2 ctr; ${NOISE}
  void main(){ vec2 p=v-ctr; p.x*=asp; float r=length(p),an=atan(p.y,p.x); vec3 o=a; vec2 fc=gl_FragCoord.xy/dot; vec2 hq=fract(vec2(fc.x+fc.y,fc.x-fc.y)*.5)-.5; float ht=length(hq)*1.4; float tt=floor(time*12.)/12.;
   if(mode==0){ float n=n2(vec2(an*7.,tt*3.)); float ray=step(.52,fract(an*2.2282+time*.05+n*.12)); o=mix(a,b,ray*step(.1+n*.05,r)); o=mix(o,c,step(r,.2+.03*n2(vec2(an*5.,tt*6.)))*.0+step(.86,n2(vec2(an*22.,tt*9.)))*step(.22,r)); }
   else if(mode==1){ float q=an+log(r+.02)*2.4-time*1.1; float w=fbm(vec2(cos(q),sin(q))*1.6+r*3.); o=mix(a,b,step(.42,w+ht*.08)); o=mix(o,c,step(.64,w)); o=mix(o,a,smoothstep(.16,.05,r)); }
   else if(mode==2){ float x=floor(v.x*asp*70.); float s=h2(vec2(x,1.)); float y=fract(v.y*(.5+s*.6)+time*(1.2+s*2.)+s*9.); float l=step(.7,s)*step(.62,y); o=mix(a,b,l*step(.3,fract(v.x*asp*70.))); o=mix(o,b,smoothstep(.5,-.3,v.y+ht*.25)*.5); o=mix(o,c,step(.96,s)*step(.8,y)); }
   else if(mode==3){ float n=n2(vec2(an*9.,2.))*.012; float R=.3+k*.05; o=mix(a,b,step(ht*.7,smoothstep(.75,.2,r)*.75)); o=mix(o,c,step(r+n,R)); o=mix(o,a,step(abs(r+n-R-.018),.004)); }
   else if(mode==4){ float y=floor(p.y*90.+n2(vec2(p.y*30.,0.))*2.); float s=h2(vec2(y,4.)); float x=fract(p.x*(.4+s)+time*(2.+s*4.)); o=mix(a,b,step(.45,s)*step(.35,x)); o=mix(o,c,step(.9,s)*step(.5,x)); }
   else if(mode==5){ float f=fbm(vec2(v.x*asp*5.,v.y*3.2-tt*1.5)); float h=f+(1.-v.y)*.75-.42; o=mix(a,b,step(.36,h+ht*.06)); o=mix(o,c,step(.62,h)); }
   else if(mode==6){ o=mix(a,b,step(ht,smoothstep(.35,1.,r)*.7)); o=mix(o,c,step(.985,h2(floor(gl_FragCoord.xy/dot*.5)+tt))*.5); }
   else if(mode==7){ float q=dot2(p); float s=fract(q*5.+time*.12); o=mix(a,b,step(.5,s)); o=mix(o,c,step(.46,s)*step(s,.5)); }
   else { float y=p.y+sin(p.x*5.+time*1.3)*.05+sin(p.x*11.-time*.9)*.018; float l=0.; for(int i=-2;i<=2;i++) l=max(l,step(abs(y-float(i)*.055),.0035)); o=mix(a,b,step(ht*.8,smoothstep(.5,.0,abs(y))*.6)); o=mix(o,c,l); }
   gl_FragColor=vec4(o,1.); }`.replace('dot2(p)', '(p.x*.8+p.y*.6)') });
/** A brush mark that writes itself. Points in metres; `k` 0→1. */
export class Stroke {
  mesh: THREE.Mesh; u = { k: { value: 0 }, col: { value: new THREE.Color() }, fade: { value: 0 } };
  constructor(pts: THREE.Vector3[], w: number, col: string, up = V3(0, 0, 1), closed = false) {
    const cv = new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), N = Math.max(12, pts.length * 10), P: number[] = [], W: number[] = [], I: number[] = []; for (let i = 0; i <= N; i++) { const q = cv.getPoint(i / N), t = cv.getTangent(i / N), s = t.clone().cross(up).normalize().multiplyScalar(w / 2); P.push(q.x - s.x, q.y - s.y, q.z - s.z, q.x + s.x, q.y + s.y, q.z + s.z); W.push(i / N, 0, i / N, 1); if (i < N) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(W, 2)); g.setIndex(I); this.u.col.value.set(col);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: this.u, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; varying vec2 v; uniform float k,fade; uniform vec3 col; ${NOISE} void main(){ float b=n2(vec2(v.x*3.,v.y*26.)); float e=abs(v.y-.5)*2.; if(v.x>k-(b*.05)||e>.72+.28*n2(vec2(v.x*22.,step(.5,v.y)*7.))||b<.16+smoothstep(.55,1.,v.x)*.45||n2(gl_FragCoord.xy*.08)<fade*1.1) discard; gl_FragColor=vec4(col,1.); }` })); this.mesh.frustumCulled = false;
  }
}
/** A sheet of lettering or drawing on canvas, revealed left to right. */
export function plate(w: number, h: number, px: number, draw: (x: CanvasRenderingContext2D, W: number, H: number) => void) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); draw(c.getContext('2d')!, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = false; const u = { map: { value: t }, k: { value: 1 }, tint: { value: new THREE.Color('#fff') } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; varying vec2 v; uniform sampler2D map; uniform float k; uniform vec3 tint; ${NOISE} void main(){ vec4 q=texture2D(map,v); if(q.a<.5||v.x>k+n2(v*30.)*.03) discard; gl_FragColor=vec4(q.rgb*tint,1.); }` })); m.frustumCulled = false; return { mesh: m, k: u.k, tint: u.tint };
}

/** What a film can touch while it runs. */
export class Reel implements View {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(36, 0.5, 0.05, 80); fx = new Fx(); t = 0; shake = 0; private done = new Set<string>(); private bg = bgMat(); private cur = -1; over = false; onEnd?: () => void; extras: Actor[] = []; end: number; col: string; hold = false;
  constructor(public me: Actor, public film: Film, public top: HTMLElement) {
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bg); q.frustumCulled = false; q.renderOrder = -30; this.col = CHAR[me.id] ? ELEMENTS[CHAR[me.id].el].fx : '#e5342b'; this.scene.add(q, me.group, this.fx.mesh); this.end = film.shots.reduce((a, s) => a + s.d, 0); this.pal(film.pal, film.bg);
    if (film.floor) { const f = new THREE.Mesh(new THREE.CircleGeometry(14, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, uniforms: { ...U, c: { value: new THREE.Color(film.floor) }, s: { value: new THREE.Color(film.pal[0]) } }, vertexShader: 'varying vec3 w; varying vec4 vS; uniform mat4 shM; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; vS=shM*vec4(w,1.); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: `precision highp float; varying vec3 w; varying vec4 vS; uniform vec3 c,s; uniform float time,dot,shOn; uniform sampler2D shT; ${NOISE} void main(){ float r=length(w.xz); vec2 fc=gl_FragCoord.xy/dot; vec2 hq=fract(vec2(fc.x+fc.y,fc.x-fc.y)*.5)-.5; float ht=length(hq)*1.4; float k=smoothstep(8.,1.,r+fbm(w.xz*1.3)*1.6); if(k<ht*.9+.02) discard; vec3 o=c*(.82+.3*fbm(w.xz*3.)); vec3 q=vS.xyz/vS.w*.5+.5; if(shOn>.5&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&q.z-.003>texture2D(shT,q.xy).r) o=s; gl_FragColor=vec4(o,1.); }` })); f.renderOrder = -10; this.scene.add(f); }
  }
  pal(p: [string, string, string], mode?: number) { this.bg.uniforms.a.value.set(p[0]); this.bg.uniforms.b.value.set(p[1]); this.bg.uniforms.c.value.set(p[2]); if (mode !== undefined) this.bg.uniforms.mode.value = mode; U.fog.value.set(p[0]); }
  /** Once, when the film passes second `at`. */
  at(at: number, id: string, fn: () => void) { if (this.t >= at && !this.done.has(id)) { this.done.add(id); fn(); } }
  white(ms = 160, col = '#fff') { const e = document.createElement('div'); e.style.cssText = `position:absolute;inset:0;background:${col};z-index:3`; this.top.append(e); void e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-in' }).finished.finally(() => e.remove()); }
  add(k: Kit | THREE.Object3D) { const g = k instanceof Kit ? k.build() : k; this.scene.add(g); return g; }
  swarm(k: Kit, n: number, sh = false) { const s = new Swarm(k, n, sh); this.scene.add(s.group); return s; }
  async cast(id: string, o: { base?: string; x?: number; z?: number; yaw?: number; lod?: number; h?: number } = {}) { const a = await Actor.make(id, { base: o.base ?? 'calm', lod: o.lod ?? 1, h: o.h }); a.p.set(o.x ?? 0, 0, o.z ?? 0); a.facing(o.yaw ?? 0, true); this.extras.push(a); this.scene.add(a.group); return a; }
  focus(): [THREE.Vector3, number] { return [this.fc.copy(this.me.p).setY(1), 2.6]; } private fc = V3();
  update(dt: number) {
    this.t += dt; const F = this.film; let t = this.t, i = 0; while (i < F.shots.length - 1 && t > F.shots[i].d) t -= F.shots[i++].d; const s = F.shots[i];
    if (i !== this.cur) { this.cur = i; this.pal(s.pal ?? F.pal, s.bg ?? F.bg); this.me.mood = s.mood ?? 'angry'; this.me.gaze = s.gaze ? V3(...s.gaze) : undefined; if (i) { sfx(s.cut ?? 'wipe'); } }
    const k = EZ[s.ease ?? 'out'](sat(t / s.d)), b = s.b ?? s.a, c = s.a.map((v, j) => v + (b[j] - v) * k), y = c[0] * Math.PI / 180, p = c[1] * Math.PI / 180, h = this.me.h / 1.75; this.shake = Math.max(0, this.shake - dt * 2.6); const sh = this.shake * 0.05 * c[2];
    const T = V3(c[4] * Math.cos(y) + this.me.p.x, c[3] * h, -c[4] * Math.sin(y) + this.me.p.z); if (c[2] < 1.75) { const H = this.me.bone('C_Head', V3()), z = sat((1.75 - c[2]) / 0.2); T.lerp(V3(H.x + c[4] * Math.cos(y), H.y + (c[3] - 1.4) * h, H.z - c[4] * Math.sin(y)), z); } const D = V3(Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)).multiplyScalar(c[2] * h * Math.max(1, 0.5 / this.cam.aspect)); this.cam.position.copy(T).add(D).add(V3(rnd(sh), rnd(sh), 0)); this.cam.up.set(Math.sin(c[6] * Math.PI / 180), Math.cos(c[6] * Math.PI / 180), 0).applyAxisAngle(V3(0, 1, 0), y); this.cam.lookAt(T); this.cam.fov = c[5]; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    this.bg.uniforms.time.value = this.t; this.bg.uniforms.asp.value = this.cam.aspect; const q = V3(this.me.p.x, 1.25 * h, this.me.p.z).project(this.cam); this.bg.uniforms.ctr.value.set(sat(q.x * 0.5 + 0.5), sat(q.y * 0.5 + 0.5)); this.bg.uniforms.k.value = k;
    this.me.update(dt); for (const e of this.extras) e.update(dt); F.tick?.(this, this.t, dt); this.fx.update(dt, this.cam); if (this.t >= this.end && !this.over && !this.hold) { this.over = true; this.onEnd?.(); }
  }
  dispose() { this.me.dispose(); for (const e of this.extras) e.dispose(); this.scene.traverse(o => (o as THREE.Mesh).geometry?.dispose?.()); }
}
/** Sets the room: body, objects, light. */
export async function prepare(id: string, film: Film, top: HTMLElement, skin?: string): Promise<Reel> {
  CLIPS[id + '.film'] = film.clip; const me = await Actor.make(id, { base: 'idle', lod: 0, skin }); me.fps = 60; me.weapon(film.weapon !== false); me.trailCol = CHAR[id] ? ELEMENTS[CHAR[id].el].fx : '#e5342b'; const r = new Reel(me, film, top); me.addTrail(r.scene); if (me.trail) me.trail.life = 0.3; await film.build?.(r); return r;
}
export function light(r: Reel) {
  const f = r.film, c = CHAR[r.me.id]; r.pal(f.pal, f.bg); U.fogR.value.set(14, 40); U.stain.value = 0; lampsAt(f.lamps ?? []); U.wKey.value.set('#e4dce6'); U.wAmb.value.set('#5a4d68'); lightTo({ dir: [-0.45, 0.62, 0.62], key: f.key ?? '#fff4ea', amb: f.amb ?? '#a896c4', rim: f.rim ?? (c ? ELEMENTS[c.el].fx : '#ff4a3a'), rimDir: [0.8, 0.3, -0.5] }); r.me.anim.play('film', { fade: 0.001 }); r.update(0.001); for (let i = 0; i < 20; i++) r.me.rig.springs(1 / 30);
}
/** Plays a person's film on the main stage, then hands the stage back. Tap to skip. */
export async function project(stage: Stage, r: Reel, back: View, top: HTMLElement): Promise<void> {
  light(r); stage.set(r, true); r.white(180, r.film.pal[2]);
  await new Promise<void>(ok => { r.onEnd = ok; const w = document.querySelector('#world')!, sk = () => { if (r.t > 0.4) { r.over = true; w.removeEventListener('pointerdown', sk); ok(); } }; w.addEventListener('pointerdown', sk); });
  const e = document.createElement('div'); e.style.cssText = `position:absolute;inset:0;background:${r.film.end ?? '#fff'};z-index:3`; top.append(e); buzz('heavy'); await new Promise(q => requestAnimationFrame(() => requestAnimationFrame(q))); stage.set(back, true); r.dispose(); await stage.settle(3, 350); void e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-in' }).finished.finally(() => e.remove());
}
export { Kit };
