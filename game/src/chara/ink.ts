import * as THREE from 'three';
/** Material slots of a character. Colours live in a palette texture so garments can be re-dyed without rebuilding the mesh. */
export interface Mat { c: string; /** shade colour, default derived */ s?: string; /** gloss 0..1 */ g?: number; /** 0 cloth, 1 hair, 2 metal, 3 skin, 4 glow, 5 leather */ k?: number; /** pattern id */ p?: number; pc?: string }
export const PATTERNS = 11;
/** Raw sRGB triplet, whatever three's colour management says. */
export const lin = (h: string) => { const c = new THREE.Color(h); if (THREE.ColorManagement.enabled) c.convertLinearToSRGB(); return c; };
/** Shade is never grey: it slides toward violet and drops hard, like spot blacks on a page. */
export function shadeOf(m: Mat): THREE.Color { if (m.s) return lin(m.s); const c = lin(m.c), h = { h: 0, s: 0, l: 0 }; c.getHSL(h); if (m.k === 3) return c.clone().multiply(new THREE.Color(0.66, 0.43, 0.5)); if (m.k === 4) return c.clone().multiplyScalar(0.8); const o = c.clone().lerp(new THREE.Color(0.2, 0.09, 0.3), 0.2).multiplyScalar(m.k === 2 ? 0.34 : 0.42); return o; }
export function palTex(M: Mat[], old?: THREE.DataTexture): THREE.DataTexture {
  const d = (old?.image.data as Uint8Array) ?? new Uint8Array(64 * 4 * 4), b = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 255); M.slice(0, 64).forEach((m, i) => { const c = lin(m.c), s = shadeOf(m), p = lin(m.pc ?? m.c); d.set([b(c.r), b(c.g), b(c.b), b(m.g ?? 0)], i * 4); d.set([b(s.r), b(s.g), b(s.b), (m.k ?? 0) * 20], (64 + i) * 4); d.set([b(p.r), b(p.g), b(p.b), (m.p ?? 0) * 20], (128 + i) * 4); });
  const t = old ?? new THREE.DataTexture(d, 64, 4, THREE.RGBAFormat); t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t;
}
/** Shared by every character in one renderer/view. */
export interface Light { dir: THREE.Vector3; key: THREE.Color; amb: THREE.Color; rim: THREE.Color; rimDir: THREE.Vector3; ink: THREE.Color; fog: THREE.Color; fogN: number; fogF: number }
export const newLight = (): Light => ({ dir: new THREE.Vector3(-0.42, 0.62, 0.72).normalize(), key: new THREE.Color(1, 1, 1), amb: new THREE.Color(1, 1, 1), rim: lin('#ff4a3a'), rimDir: new THREE.Vector3(0.9, 0.25, -0.5).normalize(), ink: lin('#09060c'), fog: new THREE.Color(0, 0, 0), fogN: 1e3, fogF: 2e3 });
const VS = `
attribute vec4 onor; attribute vec4 ids; attribute vec2 fuv; varying vec3 vN,vV,vB,vW; varying vec4 vI; varying vec2 vU; varying float vL; varying vec4 vS; varying vec3 vP; uniform mat4 shM; uniform vec4 cutN; uniform vec3 cutS; uniform vec3 lDir; uniform vec4 lamps[8]; uniform vec3 lampC[8];
#include <common>
#include <skinning_pars_vertex>
void main(){ vB=position; vI=ids; vU=fuv; vL=onor.w;
 mat4 bx=getBoneMatrix(skinIndex.x),by=getBoneMatrix(skinIndex.y),bz=getBoneMatrix(skinIndex.z),bw=getBoneMatrix(skinIndex.w);
 mat4 m=skinWeight.x*bx+skinWeight.y*by+skinWeight.z*bz+skinWeight.w*bw; vec4 p=m*vec4(position,1.); vec3 n=mat3(m)*normal;
 vec4 w=vec4(p.xyz,1.); float cs=smoothstep(-.04,.04,dot(w.xyz,cutN.xyz)-cutN.w); w.xyz+=cutS*cs; vN=normalize(n); vW=w.xyz; vV=cameraPosition-w.xyz; vS=shM*vec4(w.xyz+vN*.018+(ids.x>199.&&ids.x<201.5?lDir*.045:vec3(0.)),1.); vP=vec3(0.); for(int i=0;i<8;i++){ vec3 d=lamps[i].xyz-w.xyz; float r=length(d)/lamps[i].w; if(r<1.) vP+=lampC[i]*(1.-r)*(1.-r)*max(0.,dot(vN,d/length(d))+.15); } gl_Position=projectionMatrix*viewMatrix*w; }`;
export const FS_COMMON = `
float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
const FS = `precision highp float; varying vec3 vN,vV,vB,vW,vP; varying vec4 vI; varying vec2 vU; varying float vL; varying vec4 vS;
uniform sampler2D pal,face,shT; uniform vec3 lDir,key,amb,rim,rimDir,ink,fog,headC; uniform vec2 fogR; uniform float dotS,time,gone,dim,alpha,shOn,hatch,emi; uniform vec4 flash; uniform vec4 tint;
${FS_COMMON}
float shad(){ if(shOn<.5) return 1.; vec3 q=vS.xyz/vS.w*.5+.5; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.) return 1.; float s=0.; vec2 t=vec2(1./float(textureSize(shT,0).x)); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-.5:.5,(i==0||i==2)?-.5:.5)*t; s+=step(q.z-.0016,texture2D(shT,q.xy+o).r); } return smoothstep(.3,.7,s*.25); }
float pat(float id,vec3 b){ vec2 p=vec2(atan(b.x,b.z)*.18+b.x*.4,b.y); if(id<1.5) return step(.5,fract((p.x+p.y)*18.)); if(id<2.5){ vec2 q=fract(vec2(p.x+p.y,p.x-p.y)*26.)-.5; return step(length(q),.26); } if(id<3.5) return step(.78,fract(p.y*22.+sin(p.x*30.)*.25)); if(id<4.5) return max(step(.8,fract(p.x*13.)),step(.8,fract(p.y*13.))); if(id<5.5){ vec2 q=floor(p*15.); return mod(q.x+q.y,2.); } if(id<6.5) return step(.62,n3(b*vec3(20.,60.,20.))); if(id<7.5){ vec2 q=fract(p*9.)-.5; return step(abs(q.x+sin(q.y*18.)*.16),.06); } if(id<8.5){ vec2 q=fract(p*11.)-.5; float a=atan(q.y,q.x); return step(length(q),.16+.13*cos(a*5.)); } if(id<9.5){ vec2 q=fract(p*8.)-.5; float e=length(q*vec2(1.,1.9)); return step(e,.36)-step(e,.28)+step(length(q),.1); } return step(.55,n3(b*vec3(34.,9.,34.))); }
void main(){
 float mi=floor(vI.x+.5); vec3 N=normalize(vN),V=normalize(vV); if(!gl_FrontFacing) N=-N;
 vec4 c0,c1; float k; bool isX=mi>201.5,isF=mi>199.&&!isX; vec3 col,shd; float gl=0.;
 if(isX){ c0=texture2D(face,vU); if(c0.a<.5) discard; col=c0.rgb; k=0.; shd=mix(col,vec3(.2,.09,.3),.2)*.44; } // a delivered body: painted by its own texture, lit and inked like everyone else
 else if(isF){ c0=texture2D(face,vU); if(c0.a<.5) discard; col=c0.rgb; k=mi>200.5?9.:3.; shd=mi>200.5?col*vec3(.62,.52,.68):col*vec3(.66,.43,.5); }
 else { vec2 u=vec2((mi+.5)/64.,.125); c0=texture2D(pal,u); c1=texture2D(pal,u+vec2(0.,.25)); vec4 c2=texture2D(pal,u+vec2(0.,.5)); col=c0.rgb; shd=c1.rgb; gl=c0.a; k=floor(c1.a*255./20.+.5); float pi=floor(c2.a*255./20.+.5); if(pi>.5){ float q=pat(pi,vB); col=mix(col,c2.rgb,q); shd=mix(shd,c2.rgb*.38,q); } }
 float ao=vI.y/255., fo=vI.z/255.; vec3 L=lDir;
 float nl=dot(N,L);
 if(fo>.01){ vec3 q=vB*vec3(17.,7.,17.)+vec3(vB.y*9.,vB.x*13.,0.); float a=n3(q),b=n3(q*2.3+7.); float f=abs(a-.5)*2.; f=1.-f*f*1.6; nl+=fo*((b-.5)*.55-max(0.,f-.45)*.75+.12); }
 nl-=(1.-ao)*1.15; float sh=shad(); float lit;
 if(k>8.5) lit=1.; else if(k>3.5&&k<4.5) lit=1.; else lit=smoothstep(-.012,.012,nl-.04)*sh;
 vec3 o=mix(shd*amb,col*key,lit);
 // spot blacks, bitten by hatching at their border
 float deep=nl+.42+(isF?.5:0.)+(k>2.5&&k<3.5?.3:0.); if(k<3.6||k>4.6){ vec2 fc=gl_FragCoord.xy/dotS; float hh=abs(fract((fc.x+fc.y*1.0)*.22)-.5)*2.; float e=smoothstep(.0,.34,deep); if(k<8.5&&deep<.34*hatch+.0&&lit<.5){ float ln=step(hh,1.-e); o=mix(o,ink,ln*.9); } }
 vec3 H=normalize(L+V); float nh=max(dot(N,H),0.);
 if(k>.5&&k<1.5){ vec3 d=vB-headC; float an=atan(d.x,d.z); float hb=dot(N,normalize(L*.6+V+vec3(0.,.55,0.))); float z=n3(vec3(an*16.,1.,2.))*.10+n3(vec3(an*47.,3.,2.))*.05; float w=step(.84+z,hb)*step(hb,.955+z*.5); o=mix(o,mix(col,vec3(1.),.42)*key,w*lit*(.35+gl)); }
 else if(k>1.5&&k<2.5){ float b=dot(N,normalize(V+vec3(0.,.5,0.)));  float z=step(.5,fract(b*3.1+vB.y*2.)); o=mix(o,mix(col,vec3(1.),.6)*key,step(.93,nh)*sh); o=mix(o,shd*.55,(1.-smoothstep(.12,.2,b))*.7); o+=col*.16*z*lit; }
 else if(gl>.01&&!isF){ o=mix(o,mix(col,vec3(1.),.55)*key,step(1.-gl*.11,nh)*sh); }
 float fr=1.-max(dot(N,V),0.); float rd=max(dot(N,rimDir),0.); float rl=smoothstep(.60,.65,fr*(.42+rd*.72))*step(.2,rd); if(k>1.5&&k<2.5) rl*=step(.86,fr); if(k<8.5) o=mix(o,rim*(k>2.5&&k<3.5?1.:.95)+col*.12,rl*(isF?.55:.9)*(ao*.6+.4));
 if(k>3.5&&k<4.5) o=col*(1.+emi*.6*(.7+.3*sin(time*3.+vB.y*20.)));
 { float pl=max(vP.r,max(vP.g,vP.b)); if(pl>.02) o+=col*vP/pl*(step(.1,pl)*.16+step(.24,pl)*.22+step(.42,pl)*.3)*(ao*.6+.4); }
 o=mix(o,tint.rgb,tint.a); float fd=smoothstep(fogR.x,fogR.y,length(vV)); o=mix(o,fog,fd);
 o=mix(o,flash.rgb,flash.a); o*=1.-dim*.6;
 if(gone>0.){ float q=n3(vB*22.)*.7+n3(vB*60.)*.3+(1.-vB.y*.5)*.12; if(q<gone*1.15) discard; if(q<gone*1.15+.07) o=mix(vec3(1.),rim,.5); }
 gl_FragColor=vec4(o,1.)*alpha; }`;
const OVS = `
attribute vec4 onor; attribute vec4 ids; varying vec3 vB; varying float vD,vH; uniform float width,gone; uniform vec2 res,off; uniform vec4 cutN; uniform vec3 cutS;
#include <common>
#include <skinning_pars_vertex>
void main(){ vB=position; mat4 bx=getBoneMatrix(skinIndex.x),by=getBoneMatrix(skinIndex.y),bz=getBoneMatrix(skinIndex.z),bw=getBoneMatrix(skinIndex.w); mat4 m=skinWeight.x*bx+skinWeight.y*by+skinWeight.z*bz+skinWeight.w*bw;
 vec4 p=m*vec4(position,1.); float cs=smoothstep(-.04,.04,dot(p.xyz,cutN.xyz)-cutN.w); p.xyz+=cutS*cs; vec3 n=normalize(mat3(viewMatrix)*mat3(m)*onor.xyz); vec4 v=viewMatrix*vec4(p.xyz,1.); float d=-v.z; float w=width*onor.w*(.72+.5*sin(position.x*31.+position.y*23.+position.z*27.)*.5+.14); 
 vec4 c=projectionMatrix*v; vec2 e=(projectionMatrix*vec4(n,0.)).xy; float el=length(n.xy); e=length(e)>1e-5?normalize(e*res)*smoothstep(.04,.5,el):vec2(0.); c.xy+=(e*w+off)/res*2.*c.w; c.z+=(ids.x>199.&&ids.x<201.5?.0028:.00012)*c.w; vH=onor.w<.02?1.:0.; vD=d; gl_Position=c; }`;
const OFS = `precision highp float; varying vec3 vB; varying float vD,vH; uniform vec3 ink,fog,flashC; uniform vec2 fogR; uniform float gone,alpha,fl; ${FS_COMMON} void main(){ if(vH>.02) discard; if(gone>0.){ float q=n3(vB*22.)*.7+n3(vB*60.)*.3+(1.-vB.y*.5)*.12; if(q<gone*1.15) discard; } gl_FragColor=vec4(mix(mix(ink,fog,smoothstep(fogR.x,fogR.y,vD)),flashC,fl),1.)*alpha; }`;
export type U = Record<string, THREE.IUniform>;
/** Uniforms that belong to a view (light, fog, shadow map): shared by reference between all its characters. */
export interface ViewU { u: U; o: U; light: Light }
export function viewU(light = newLight()): ViewU { return { light, u: { lDir: { value: light.dir }, key: { value: light.key }, amb: { value: light.amb }, rim: { value: light.rim }, rimDir: { value: light.rimDir }, ink: { value: light.ink }, fog: { value: light.fog }, fogR: { value: new THREE.Vector2(1e3, 2e3) }, dotS: { value: 2 }, time: { value: 0 }, shT: { value: null }, shM: { value: new THREE.Matrix4() }, shOn: { value: 0 }, hatch: { value: 1 }, lamps: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -99, 0, 0.01)) }, lampC: { value: Array.from({ length: 8 }, () => new THREE.Color(0, 0, 0)) } }, o: { width: { value: 2.2 }, res: { value: new THREE.Vector2(1, 1) } } }; }
const NIL = new THREE.Vector2();
export function inkMats(v: ViewU, pal: THREE.Texture, face: THREE.Texture, headC: THREE.Vector3) {
  const own: U = { pal: { value: pal }, face: { value: face }, headC: { value: headC }, gone: { value: 0 }, dim: { value: 0 }, alpha: { value: 1 }, emi: { value: 0 }, flash: { value: new THREE.Vector4(1, 1, 1, 0) }, tint: { value: new THREE.Vector4(0, 0, 0, 0) }, /** a plane, and how far what lies above it has slipped: the one struck by an Ultimate */ cutN: { value: new THREE.Vector4(0, 1, 0, 1e3) }, cutS: { value: new THREE.Vector3() } };
  const main = new THREE.ShaderMaterial({ uniforms: { ...v.u, ...own }, vertexShader: VS, fragmentShader: FS, side: THREE.FrontSide });
  const line = new THREE.ShaderMaterial({ uniforms: { ...v.o, off: { value: NIL }, ink: v.u.ink, fog: v.u.fog, fogR: v.u.fogR, gone: own.gone, alpha: own.alpha, cutN: own.cutN, cutS: own.cutS, flashC: { value: new THREE.Color(1, 1, 1) }, fl: { value: 0 } }, vertexShader: OVS, fragmentShader: OFS, side: THREE.BackSide });
  return { main, line, own };
}
