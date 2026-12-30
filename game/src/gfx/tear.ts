// The wound an Ultimate leaves on a foe: one stroke that strikes them out, opens on something red, and closes.
import * as THREE from 'three';
import { pack } from '../core/packs';

/** Seconds: the line is drawn, holds its breath, opens (that is when it hurts), and is gone. */
export const DRAW = 0.13, OPEN = 0.2, SHUT = 0.72, END = 1.04;
const VS = `uniform float head,tail,open; uniform vec2 size; varying vec2 vS; varying vec2 vQ;
void main(){ float s=uv.x,v=uv.y*2.-1.; float tp=smoothstep(0.,.24,head-s)*smoothstep(0.,.24,s-tail); float w=open*tp; vS=vec2(s,uv.y);
 vec3 p=vec3((s-.5)*size.x, v*.5*size.y*w+sin(s*3.1416)*size.y*.22, 0.);
 p.z=v*v*size.y*.6*max(0.,open-.2)*tp-(s-.5)*(s-.5)*size.x*.6; // the lips curl toward the eye, the ends bend around the body
 vec3 e=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz-p; vQ=-e.xy/max(e.z,.5); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
const FS = `precision highp float; uniform sampler2D map; uniform float t,hot; varying vec2 vS; varying vec2 vQ; const float ART=168./256.;
void main(){ vec4 a=texture2D(map,vec2(vS.x,(1.-vS.y)*ART)); if(a.a<.02) discard; float red=smoothstep(.2,.34,a.r-max(a.g,a.b));
 // two sheets of red, one behind the other: they slide apart with the eye, and that is the depth
 float y=(1.-vS.y); vec3 d1=texture2D(map,vec2(vS.x*.9-t*.55+vQ.x*.10,ART+.03+(1.-ART-.06)*clamp(y+vQ.y*.10,0.,1.))).rgb, d2=texture2D(map,vec2(vS.x*.55-t*1.3+vQ.x*.24+.3,ART+.03+(1.-ART-.06)*clamp(1.-y-vQ.y*.24,0.,1.))).rgb;
 vec3 deep=d1*mix(.62,1.22,step(.80,d2.r))*mix(.5,1.,smoothstep(.45,.85,a.r)); vec3 o=mix(a.rgb,deep,red*.85);
 o=mix(o,vec3(1.,.96,.88)*a.a,hot); gl_FragColor=vec4(o,a.a); }`;
const Z = new THREE.Vector3(0, 0, 1), sm = (a: number, b: number, x: number) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

export class Tear {
  private static tex?: Promise<THREE.Texture | undefined>; private static geo?: THREE.PlaneGeometry;
  mesh: THREE.Mesh; private u: Record<string, THREE.IUniform>; private t = -1; private body?: Record<string, THREE.IUniform>; private slide = new THREE.Vector3(); private stays = false; private thin = false;
  /** One picture for every tear there will ever be: 90 KB on disk, read once. */
  static load() { return (Tear.tex ??= pack('art/tear.webp').then(b => createImageBitmap(new Blob([b], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'premultiply' })).then(i => { const x = new THREE.Texture(i); x.flipY = false; x.wrapS = THREE.RepeatWrapping; x.generateMipmaps = false; x.minFilter = THREE.LinearFilter; x.colorSpace = THREE.NoColorSpace; x.needsUpdate = true; return x; }).catch(() => { Tear.tex = undefined; return undefined; })); }
  constructor(map: THREE.Texture) {
    this.u = { map: { value: map }, t: { value: 0 }, hot: { value: 0 }, head: { value: 0 }, tail: { value: -0.25 }, open: { value: 0 }, size: { value: new THREE.Vector2(1, 1) } };
    this.mesh = new THREE.Mesh(Tear.geo ??= new THREE.PlaneGeometry(1, 1, 24, 4), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.renderOrder = 19; this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  /** `at` is the middle of the wound, `near` how far it stands out toward the eye. `body`: the one being cut, whose upper half slips along the line. `dead`: it never goes back in place. */
  start(cam: THREE.Camera, at: THREE.Vector3, near: number, wide: number, tilt: number, body?: Record<string, THREE.IUniform>, slip = 0, dead = false, /** a crack beside the wound: never opens wide, gone sooner */ thin = false) {
    this.thin = thin;
    const m = this.mesh; m.quaternion.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(Z, tilt)); m.position.copy(cam.position).sub(at).setLength(near).add(at); (this.u.size.value as THREE.Vector2).set(wide, wide * 0.2); this.t = 0; m.visible = true; this.u.t.value = Math.random() * 3;
    this.body = slip ? body : undefined; this.stays = dead; this.slide.set(slip, 0, 0).applyQuaternion(m.quaternion); if (this.body) { const n = new THREE.Vector3(0, 1, 0).applyQuaternion(m.quaternion); (this.body.cutN.value as THREE.Vector4).set(n.x, n.y, n.z, n.dot(at)); }
  }
  update(dt: number) {
    if (this.t < 0) return; const t = (this.t += this.thin ? dt * 1.5 : dt), u = this.u; u.t.value += dt; if (t >= END) { this.t = -1; this.mesh.visible = false; if (this.body && !this.stays) (this.body.cutS.value as THREE.Vector3).set(0, 0, 0); this.body = undefined; return; }
    const o = t - OPEN, w = o < 0 ? 0.13 : o < 0.07 ? 0.13 + (o / 0.07) * 1.17 : 1 + 0.3 * Math.exp(-(o - 0.07) * 11) + (o - 0.07) * 0.12; u.head.value = Math.min(1.26, 1.26 * (1 - (1 - Math.min(1, t / DRAW)) ** 2)); u.open.value = w * (this.thin ? 0.34 : 1) * (1 - 0.95 * sm(SHUT, SHUT + 0.16, t)); u.tail.value = -0.26 + 1.5 * sm(SHUT + 0.08, END, t); u.hot.value = o < 0 ? 0.9 : Math.max(0, 0.9 - o * 14) + 0.7 * sm(SHUT + 0.06, SHUT + 0.18, t);
    if (this.body) (this.body.cutS.value as THREE.Vector3).copy(this.slide).multiplyScalar(o < 0 ? 0 : (o < 0.05 ? o / 0.05 : 1 + o * 0.25) * (this.stays ? 1 : 1 - sm(SHUT - 0.08, SHUT + 0.1, t)));
  }
}

const BVS = 'uniform float z; varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,z,1.); }';
const BFS = `precision highp float; varying vec2 v; uniform vec2 ctr; uniform float asp,dark,k,t,dot; uniform vec3 a,b; float h(float n){ return fract(sin(n*127.1)*43758.5453); }
void main(){ vec2 fc=gl_FragCoord.xy/(dot*2.6); vec2 q=fract(vec2(fc.x+fc.y,fc.x-fc.y)*.5)-.5; float on=step(length(q)*1.42,k); // it leaves the way a printed screen does: in dots
 float al=max(on,dark); if(al<.01) discard; vec2 p=v-ctr; p.x*=asp; p.y*=1.25; float r=length(p),an=atan(p.y,p.x)*15.; float f=floor(t*15.),n=floor(an),w=abs(fract(an)-.5)*2.; float s=h(n+f*17.);
 float ln=step(.38,s)*step(w,smoothstep(.10+s*.16,.75,r)*1.5); gl_FragColor=vec4(mix(a,b,ln*on)*al,al); }`;
/** The world goes out behind whoever is being struck: one flat sheet, a few straight lines, two inks. One draw, no textures. */
export class Blackout {
  mesh: THREE.Mesh; private u: Record<string, THREE.IUniform>; private to = 0; private hold = false;
  constructor(dot: THREE.IUniform) {
    this.u = { z: { value: 0.99 }, ctr: { value: new THREE.Vector2(0.5, 0.5) }, asp: { value: 0.5 }, dark: { value: 0 }, k: { value: 0 }, t: { value: 0 }, dot, a: { value: new THREE.Color() }, b: { value: new THREE.Color() } };
    // it sits among the solid things on purpose: after the world, before the bodies that must stay in front of it
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: BVS, fragmentShader: BFS, depthFunc: THREE.AlwaysDepth, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); this.mesh.renderOrder = 10; this.mesh.frustumCulled = false; this.mesh.visible = false;
  }
  /** The light fails while the line is being drawn. `depth`: just behind the furthest of the struck, so that nothing of the world glows through. */
  dim(v = 0.66, depth = 0.99) { this.u.z.value = depth; (this.u.a.value as THREE.Color).set('#120d14'); this.u.k.value = 0; this.to = v; this.hold = true; this.mesh.visible = true; }
  /** One impact frame: ground and lines in the two inks given. */
  frame(a: string, b: string, x: number, y: number, asp: number) { const u = this.u; (u.a.value as THREE.Color).copy(new THREE.Color(a)); (u.b.value as THREE.Color).copy(new THREE.Color(b)); (u.ctr.value as THREE.Vector2).set(x, y); u.asp.value = asp; u.k.value = 1; u.t.value += 0.07; this.hold = true; this.mesh.visible = true; }
  go() { this.hold = false; this.to = 0; }
  update(dt: number) { if (!this.mesh.visible) return; const u = this.u; u.t.value += dt; u.dark.value += (this.to - u.dark.value) * (1 - Math.exp(-(this.hold ? 16 : 7) * dt)); if (!this.hold) { u.k.value = Math.max(0, u.k.value - dt * 2.1); if (u.k.value <= 0 && u.dark.value < 0.02) { u.dark.value = 0; this.mesh.visible = false; } } }
}
