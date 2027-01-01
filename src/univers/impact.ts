import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { alea, lisse, Univers, type Contexte, type Outils } from './commun'

/** Change Blindspot : on touche un module, l'onde suit les liens et allume tout ce qui va casser */
export class Impact extends Univers {
  taille = [1, .56]; decale = 1.2; voile = new THREE.Color('#2a0612')
  private n = 38; private p: THREE.Vector3[] = []; private d: THREE.Vector3[] = []; private v: THREE.Vector3[] = []; private suiv: number[][] = []; private liens: [number, number][] = []
  private blocs: THREE.InstancedMesh; private fils: THREE.InstancedMesh; private chaud: THREE.InstancedBufferAttribute; private debut: THREE.InstancedBufferAttribute
  private rang = new Float32Array(38).fill(99); private t0 = -9; private source = -1; private survole = -1; private rot = .4; private vr = .1; private prochain = 1.2; private libre = true
  private eclats: THREE.InstancedMesh; private ecl = Array.from({ length: 120 }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0 })); private ie = 0; private ronde: THREE.Mesh
  private groupe = new THREE.Group()
  constructor(e: THREE.Vector3, o: Outils) {
    super(e, o); const { n } = this
    this.ciel('#1c040f', '#5c0f1f', '#22061a', '#ff5a3c', .95); this.lumieres('#ffe6d2', '#ff9a86', '#4a0a2a', 2.4, .9); this.centre.add(this.groupe)
    // des couches, de la base (à gauche) vers ce qui en dépend (à droite)
    for (let i = 0; i < n; i++) { const c = i / (n - 1), x = (c - .5) * 6.6, h = 3.3 * Math.sqrt(1 - (c * 2 - 1) ** 2 * .75), a = i * 2.39996; this.p.push(new THREE.Vector3(x + (alea(i) - .5) * .7, Math.sin(a) * h * (.45 + alea(i + 9) * .55), Math.cos(a) * h * .8 * (.4 + alea(i + 4) * .6))); this.d.push(new THREE.Vector3()); this.v.push(new THREE.Vector3()); this.suiv.push([]) }
    for (let r = 0; r < 60; r++) for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) { const q = this.p[i].clone().sub(this.p[j]), l = q.length(); if (l < 1.35) { q.multiplyScalar((1.35 - l) / l * .5); this.p[i].add(q); this.p[j].sub(q) } }
    for (let i = 1; i < n; i++) { const pr = this.p.slice(0, i).map((q, j) => [q.distanceTo(this.p[i]) + (this.suiv[j].length > 3 ? 3 : 0), j]).sort((a, b) => a[0] - b[0]); for (let k = 0; k < (alea(i + 30) > .62 ? 2 : 1) && k < pr.length; k++) { const j = pr[k][1]; this.suiv[j].push(i); this.liens.push([j, i]) } }
    const gb = new RoundedBoxGeometry(1, 1, 1, 5, .24); this.chaud = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); gb.setAttribute('chaud', this.chaud)
    const mb = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .32, envMap: o.env, envMapIntensity: .75, clearcoat: .7, clearcoatRoughness: .2 })
    mb.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float chaud; varying float vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vC = chaud;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vC;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .07, .04), smoothstep(0., .5, vC));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1., .13, .05) * vC * 1.1;') }
    this.blocs = new THREE.InstancedMesh(gb, mb, n); this.blocs.frustumCulled = false; const c = new THREE.Color(); for (let i = 0; i < n; i++) this.blocs.setColorAt(i, c.set(alea(i + 2) > .75 ? '#ffd23f' : alea(i + 6) > .6 ? '#f3c9b8' : '#ffeadb')); this.groupe.add(this.blocs)
    const gf = new THREE.CylinderGeometry(.045, .045, 1, 10, 1, true); this.debut = new THREE.InstancedBufferAttribute(new Float32Array(this.liens.length).fill(-99), 1); gf.setAttribute('debut', this.debut)
    this.fils = new THREE.InstancedMesh(gf, new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'attribute float debut; varying float vY, vD, vN; void main(){ vY = uv.y; vD = debut; vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.); vN = normalize(normalMatrix * mat3(instanceMatrix) * normal).z; gl_Position = projectionMatrix * p; }', fragmentShader: `varying float vY, vD, vN; uniform float uT; void main(){ float a = (uT - vD) / .34; float on = vD > -50. ? 1. : 0.; float av = on * smoothstep(vY - .02, vY + .06, a); float tete = on * exp(-pow((vY - a) * 7., 2.)); vec3 c = vec3(.62, .20, .19) * (.45 + .55 * abs(vN)); c = mix(c, vec3(1.5, .16, .07), av); c += vec3(3., 1.7, .7) * tete; gl_FragColor = vec4(c, 1.); }` }), this.liens.length); this.fils.frustumCulled = false; this.groupe.add(this.fils)
    this.eclats = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff5a2a').multiplyScalar(2.6) }), 120); this.eclats.frustumCulled = false; this.groupe.add(this.eclats)
    this.ronde = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { f: { value: 0 } }, vertexShader: 'varying vec3 n, v; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); v = normalize(-p.xyz); n = normalize(normalMatrix * normal); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec3 n, v; uniform float f; void main(){ gl_FragColor = vec4(vec3(1., .45, .2) * pow(1. - abs(dot(n, v)), 3.5) * f, 1.); }' })); this.groupe.add(this.ronde)
  }
  /** Simule un changement sur un module et suit les dépendances */
  changer(i: number, manuel = true) {
    this.source = i; this.t0 = this.t; this.rang.fill(99); this.rang[i] = 0; const file = [i]; while (file.length) { const a = file.shift()!; for (const b of this.suiv[a]) if (this.rang[b] === 99) { this.rang[b] = this.rang[a] + 1; file.push(b) } }
    this.liens.forEach(([a, b], k) => this.debut.setX(k, this.rang[a] < 99 && this.rang[b] > this.rang[a] ? this.t + this.rang[a] * .38 + .08 : -99)); this.debut.needsUpdate = true
    const nb = [...this.rang].filter(r => r < 99 && r > 0).length; this.dire(nb ? `Ce changement peut casser ${nb} module${nb > 1 ? 's' : ''} sur ${this.n - 1}.` : 'Ce module est isolé : rien d’autre ne casse.'); this.prochain = this.t + (manuel ? 12 : 7); if (manuel) { this.libre = false; this.o.son.pression() }
    this.frappes.fill(0)
  }
  private frappes = new Uint8Array(38)
  agir() { let i = 0; do i = Math.floor(Math.random() * 20); while (i === this.source || !this.suiv[i].length); this.changer(i) }
  clic(r: THREE.Raycaster) { this.blocs.computeBoundingSphere(); const h = r.intersectObject(this.blocs, false)[0]; if (h?.instanceId === undefined) return false; this.changer(h.instanceId); return true }
  tirer(dx: number) { this.rot += dx; this.vr = dx * 40 }
  protected pas(dt: number, c: Contexte) {
    const { t, O } = this; if (t > this.prochain && (this.libre || t > this.t0 + 12)) this.changer([2, 0, 5, 9][Math.floor(t / 7) % 4], false)
    this.vr += (.10 - this.vr) * (1 - Math.exp(-dt * 1.4)); this.rot += this.vr * dt; this.groupe.rotation.set(.12, Math.sin(this.rot * .8) * .55 + this.rot * .0, 0); this.groupe.updateMatrixWorld()
    this.survole = -1; if (c.rayon) { this.blocs.boundingSphere = null; const h = c.rayon.intersectObject(this.blocs, false)[0]; if (h?.instanceId !== undefined) this.survole = h.instanceId }
    const fini = 1 - lisse(5, 6.2, t - this.t0)
    for (let i = 0; i < this.n; i++) {
      const q = t - this.t0 - this.rang[i] * .38, touche = this.rang[i] < 99 && q > 0
      if (touche && !this.frappes[i]) { this.frappes[i] = 1; this.v[i].set((alea(t + i) - .1) * 5, (alea(t + i + 1) - .5) * 6, (alea(t + i + 2) - .5) * 6); if (i !== this.source) { this.o.son.note(520 - this.rang[i] * 55, .06, .3); for (let k = 0; k < 6; k++) { const e = this.ecl[this.ie = (this.ie + 1) % 120]; e.p.copy(this.p[i]); e.v.set(Math.random() - .5, Math.random() - .3, Math.random() - .5).multiplyScalar(7); e.t = .5 + Math.random() * .6 } } }
      this.v[i].addScaledVector(this.d[i], -90 * dt).multiplyScalar(Math.exp(-dt * 4.5)); this.d[i].addScaledVector(this.v[i], dt)
      const ch = touche ? (i === this.source ? 0 : fini * (.72 + .28 * Math.sin(t * 7 + i))) : 0; this.chaud.setX(i, ch)
      const e = .5 + alea(i + 12) * .28 + (i === this.survole ? .14 : 0) + (i === this.source ? .2 * fini : 0) + ch * .08
      O.position.copy(this.p[i]).add(this.d[i]); O.position.y += Math.sin(t * .9 + i) * .06; O.rotation.set(i + Math.sin(t * .3 + i) * .3, i * 2 + t * .1, ch * Math.sin(t * 22 + i) * .06); O.scale.setScalar(e); O.updateMatrix(); this.blocs.setMatrixAt(i, O.matrix)
    }
    this.chaud.needsUpdate = this.blocs.instanceMatrix.needsUpdate = true
    const a = new THREE.Vector3(), b = new THREE.Vector3(), haut = new THREE.Vector3(0, 1, 0); this.liens.forEach(([i, j], k) => { a.copy(this.p[i]).add(this.d[i]); b.copy(this.p[j]).add(this.d[j]); O.position.copy(a).add(b).multiplyScalar(.5); const l = a.distanceTo(b); O.quaternion.setFromUnitVectors(haut, b.sub(a).normalize()); O.scale.set(1, l, 1); O.updateMatrix(); this.fils.setMatrixAt(k, O.matrix) }); this.fils.instanceMatrix.needsUpdate = true
    this.ecl.forEach((e, i) => { if (e.t > 0) { e.t -= dt; e.v.multiplyScalar(Math.exp(-dt * 1.5)); e.p.addScaledVector(e.v, dt) } O.position.copy(e.p); O.rotation.set(t * 5 + i, i, 0); O.scale.setScalar(Math.max(0, e.t) * .11); O.updateMatrix(); this.eclats.setMatrixAt(i, O.matrix) }); this.eclats.instanceMatrix.needsUpdate = true
    const q = t - this.t0; if (this.source >= 0) this.ronde.position.copy(this.p[this.source]); this.ronde.scale.setScalar(.3 + q * 3.1); (this.ronde.material as THREE.ShaderMaterial).uniforms.f.value = this.source >= 0 ? Math.max(0, 1 - q / 2.4) * .8 : 0
  }
}
