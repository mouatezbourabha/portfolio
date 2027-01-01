import * as THREE from 'three'
/** Rend un shader plein écran dans une texture ou à l'écran */
export class Passe {
  scene = new THREE.Scene(); cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); mat: THREE.ShaderMaterial
  constructor(fragmentShader: string, uniforms: Record<string, THREE.IUniform> = {}) {
    this.mat = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: THREE.NoBlending })
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat); q.frustumCulled = false; this.scene.add(q)
  }
  rendre(r: THREE.WebGLRenderer, cible: THREE.WebGLRenderTarget | null) { r.setRenderTarget(cible); r.render(this.scene, this.cam) }
}
