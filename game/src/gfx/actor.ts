import * as THREE from 'three';
import type { Atlas } from '../art/atlas';
import { Animator, solve } from '../art/anim';
import { U } from './toon';

const texOf = new WeakMap<HTMLCanvasElement, THREE.CanvasTexture>();
export function canvasTex(c: HTMLCanvasElement): THREE.CanvasTexture { let t = texOf.get(c); if (!t) { t = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; texOf.set(c, t); } return t; }
const VS = `attribute vec2 uv2; attribute float layer; varying vec2 vUv; varying float vL; void main(){ vUv=uv2; vL=layer; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;

/** Personaggio 2.5D: un "cartoncino" snodato che guarda la camera. Una draw call + una per l'ombra. */
export class Actor {
  group = new THREE.Group(); body: THREE.Mesh; shadow: THREE.Mesh; anim: Animator; private pos: THREE.BufferAttribute; private uv: THREE.BufferAttribute; private lastExpr = ''; private quads: number;
  mat: THREE.ShaderMaterial; flip = false; headScale = 1; scale: number; hide = new Set<string>(); aura?: string; hp = 1; h: number;
  constructor(public atlas: Atlas, public height = 1.9, base = 'idle') {
    const rig = atlas.rig; this.anim = new Animator(rig, base); this.scale = height / rig.height; this.h = height; this.quads = rig.slots.length;
    const n = this.quads * 3, g = new THREE.BufferGeometry(), idx: number[] = [], lay = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); lay.fill(Math.floor(i / this.quads), i * 4, i * 4 + 4); }
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 12), 3).setUsage(THREE.DynamicDrawUsage); this.uv = new THREE.BufferAttribute(new Float32Array(n * 8), 2);
    g.setAttribute('position', this.pos); g.setAttribute('uv2', this.uv); g.setAttribute('layer', new THREE.BufferAttribute(lay, 1)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, height / 2, 0), height * 2);
    const maps = { fill: { value: canvasTex(atlas.fill) }, ink: { value: canvasTex(atlas.ink) }, paper: { value: canvasTex(atlas.paper) } };
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: { ...maps, dot: U.dot, time: U.time, flash: { value: new THREE.Vector4(1, 1, 1, 0) }, edge: { value: new THREE.Color('#f7efdf') }, gone: { value: 0 }, dim: { value: 0 }, alpha: { value: 1 } }, vertexShader: VS,
      fragmentShader: `precision highp float; varying vec2 vUv; varying float vL; uniform sampler2D fill,ink,paper; uniform vec4 flash; uniform vec3 edge; uniform float gone,dot,dim,alpha;
        void main(){ vec4 c; if(vL<.5){ float a=texture2D(paper,vUv).a; c=vec4(edge*a,a);} else if(vL<1.5){ float a=texture2D(ink,vUv).a; c=vec4(vec3(.07,.05,.08)*a,a);} else c=texture2D(fill,vUv);
        c.rgb=mix(c.rgb,flash.rgb*c.a,flash.a); c.rgb*=1.-dim*.55; if(gone>0.){ vec2 q=gl_FragCoord.xy/(dot*1.6); q=fract(vec2(q.x+q.y,q.x-q.y)*.7071)-.5; if(length(q)<gone*.75) discard; c.rgb=mix(c.rgb,vec3(.07,.05,.08)*c.a,min(1.,gone*1.6)); }
        if(c.a<.01) discard; gl_FragColor=c*alpha; }` });
    this.body = new THREE.Mesh(g, this.mat);
    const sh = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { ...maps, dot: U.dot, gone: this.mat.uniforms.gone }, vertexShader: VS, fragmentShader: `precision highp float; varying vec2 vUv; varying float vL; uniform sampler2D ink; uniform float dot,gone; void main(){ if(vL<.5||vL>1.5) discard; if(texture2D(ink,vUv).a<.5||gone>.6) discard; vec2 q=gl_FragCoord.xy/(dot*.75); q=fract(vec2(q.x+q.y,q.x-q.y)*.7071)-.5; if(length(q)>.56) discard; gl_FragColor=vec4(.10,.06,.13,1.); }`, side: THREE.DoubleSide });
    this.shadow = new THREE.Mesh(g, sh); this.shadow.matrixAutoUpdate = false; this.shadow.renderOrder = -1;
    this.shadow.matrix.set(1, 0.42, 0, 0, 0, 0, 0, 0.055, 0, -0.34, 0, 0, 0, 0, 0, 1);
    this.group.add(this.body, this.shadow); this.update(0);
  }
  get p() { return this.group.position; }
  flash(col = '#ffffff', v = 1) { const c = new THREE.Color(col); (this.mat.uniforms.flash.value as THREE.Vector4).set(c.r, c.g, c.b, v); }
  update(dt: number, cam?: THREE.Camera, tilt = 0.6) {
    this.anim.update(dt); const f = this.mat.uniforms.flash.value as THREE.Vector4; f.w = Math.max(0, f.w - dt * 5);
    const { rig, cells, size } = this.atlas, m = solve(rig, this.anim.pose, this.headScale), P = this.pos.array as Float32Array, sx = this.flip ? -this.scale : this.scale, s = this.scale, Q = this.quads, newUv = this.lastExpr !== this.anim.expr; let k = 0;
    if (newUv) this.lastExpr = this.anim.expr;
    for (const sl of rig.slots) {
      const c = cells.get(sl.group === 'face' ? 'face:' + this.anim.expr : sl.part), b = m.get(sl.bone)!, z = k * 0.0004, off = !c || this.hide.has(sl.bone);
      const X = c && !off ? [c.ox, c.ox + c.pw] : [0, 0], Y = c && !off ? [c.oy + c.ph, c.oy] : [0, 0];
      for (let v = 0; v < 4; v++) { const lx = X[v === 1 || v === 2 ? 1 : 0], ly = Y[v > 1 ? 1 : 0], wx = (b[0] * lx + b[2] * ly + b[4]) * sx, wy = -(b[1] * lx + b[3] * ly + b[5]) * s; for (let L = 0; L < 3; L++) { const o = ((L * Q + k) * 4 + v) * 3; P[o] = wx; P[o + 1] = wy; P[o + 2] = z; } }
      if (newUv && c) { const U0 = c.u / size[0], U1 = (c.u + c.w) / size[0], V0 = 1 - (c.v + c.h) / size[1], V1 = 1 - c.v / size[1], a = this.uv.array as Float32Array; for (let L = 0; L < 3; L++) { const o = (L * Q + k) * 8; a.set([U0, V0, U1, V0, U1, V1, U0, V1], o); } }
      k++;
    }
    this.pos.needsUpdate = true; if (newUv) this.uv.needsUpdate = true;
    if (cam) { const d = new THREE.Vector3().subVectors(cam.position, this.group.getWorldPosition(new THREE.Vector3())); this.group.rotation.y = Math.atan2(d.x, d.z); this.body.rotation.x = -Math.atan2(d.y, Math.hypot(d.x, d.z)) * tilt; }
  }
  dispose() { this.body.geometry.dispose(); this.mat.dispose(); (this.shadow.material as THREE.Material).dispose(); this.group.removeFromParent(); }
}
