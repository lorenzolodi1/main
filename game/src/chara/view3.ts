import * as THREE from 'three';
import { newLight, viewU, type Light, type ViewU } from './ink';
const DV = `
#include <common>
#include <skinning_pars_vertex>
void main(){
#ifdef USE_SKINNING
 mat4 bx=getBoneMatrix(skinIndex.x),by=getBoneMatrix(skinIndex.y),bz=getBoneMatrix(skinIndex.z),bw=getBoneMatrix(skinIndex.w); mat4 m=skinWeight.x*bx+skinWeight.y*by+skinWeight.z*bz+skinWeight.w*bw; gl_Position=projectionMatrix*viewMatrix*vec4((m*vec4(position,1.)).xyz,1.);
#else
 gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);
#endif
}`;
/** What a body casts with. Its own material, so the shadow pass never has to switch one shader back and forth between bodies and houses. */
export const CAST = new THREE.ShaderMaterial({ vertexShader: DV, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', side: THREE.DoubleSide }); CAST.allowOverride = false;
/** One crisp shadow map shared by a whole view. Casters live on layer 1. */
export class Shadow {
  rt: THREE.WebGLRenderTarget; cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 30); mat = new THREE.ShaderMaterial({ vertexShader: DV, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', side: THREE.DoubleSide }); on = true;
  constructor(public v: ViewU, size = 1024) { this.rt = new THREE.WebGLRenderTarget(size, size, { depthTexture: new THREE.DepthTexture(size, size, THREE.UnsignedIntType), minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.cam.layers.set(1); v.u.shT.value = this.rt.depthTexture; }
  /** Fit the light to a sphere of interest. */
  aim(c: THREE.Vector3, r: number) { const C = this.cam; C.position.copy(c).addScaledVector(this.v.light.dir, r + 8); C.up.set(0, 1, 0); C.lookAt(c); C.left = C.bottom = -r; C.right = C.top = r; C.near = 1; C.far = 2 * r + 14; C.updateProjectionMatrix(); C.updateMatrixWorld(); (this.v.u.shM.value as THREE.Matrix4).multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse); }
  render(r: THREE.WebGLRenderer, s: THREE.Scene) { this.v.u.shOn.value = this.on ? 1 : 0; if (!this.on) return; const o = s.overrideMaterial, b = s.background; s.overrideMaterial = this.mat; s.background = null; r.setRenderTarget(this.rt); r.clear(); r.render(s, this.cam); r.setRenderTarget(null); s.overrideMaterial = o; s.background = b; }
  dispose() { this.rt.depthTexture?.dispose(); this.rt.dispose(); this.mat.dispose(); }
}
export { newLight, viewU, type Light, type ViewU };
