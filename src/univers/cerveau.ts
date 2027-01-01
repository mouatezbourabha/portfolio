import * as THREE from 'three'
import { alea, Univers, type Contexte, type Outils } from './commun'

export const NOTES: [string, string][] = [['Index', 'La seule note lue à chaque fois : elle dit où trouver le reste.'], ['Préférences', 'Comment je veux que mon assistant travaille.'], ['Projets', 'Les projets en cours et leur état.'], ['Décisions', 'Ce qui a été décidé, et pourquoi.'], ['Journal', 'Quelques lignes par session, pas plus.']]
/** Cerveau : une mémoire dont les sillons s'allument et relient cinq notes */
export class Memoire extends Univers {
  taille = [.98, .52]; decale = .55; voile = new THREE.Color('#33041f')
  private cerveau = new THREE.Group(); private uP = { value: 9 }; private uDir = { value: new THREE.Vector3(0, 1, 0) }; private notes: { s: THREE.Sprite; p: THREE.Vector3; m: THREE.ShaderMaterial; e: number }[] = []; private choix = 0; private t0 = 0; private rot = 0; private vr = 0; private auto = 0; private billes: THREE.InstancedMesh; private courbes: THREE.QuadraticBezierCurve3[] = []
  constructor(e: THREE.Vector3, o: Outils) {
    super(e, o); this.ciel('#4a0630', '#b0206e', '#3a0838', '#ff7fb4', .55); this.lumieres('#fff0f4', '#ffb3d4', '#6a0f4a', 2.6, 1.0); this.centre.add(this.cerveau)
    const mat = new THREE.MeshPhysicalMaterial({ color: '#ff6fa6', roughness: .34, envMap: o.env, envMapIntensity: .6, clearcoat: .65, clearcoatRoughness: .2, sheen: .4, sheenColor: new THREE.Color('#ffd0e4') })
    mat.onBeforeCompile = s => { Object.assign(s.uniforms, this.u, { uP: this.uP, uDir: this.uDir }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float creux; varying float vK; varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vK = creux; vL = position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vK; varying vec3 vL; uniform float uT, uP; uniform vec3 uDir;').replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.36, .008, .11), smoothstep(.15, .9, vK));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float da = distance(vL, uDir * 1.9); float onde = exp(-pow((da - uP * 2.6) * 1.5, 2.)); float cours = pow(.5 + .5 * sin(vL.z * 3. + vL.y * 2.4 - uT * 1.6), 4.); totalEmissiveRadiance += smoothstep(.4, 1., vK) * (vec3(1., .55, .12) * (onde * 3.4 + cours * .5) + vec3(1., .12, .4) * .12);') }
    const plis = (x: number, y: number, z: number) => { const a = x * 4.2 + 1.7 * Math.sin(y * 4.1 + z * 2.3) + 1.2 * Math.sin(z * 4.6), b = y * 4.8 + 1.6 * Math.sin(z * 3.9 + 1) + 1.2 * Math.sin(x * 4.4 + 2); return 1 - Math.min(1, Math.abs(Math.sin(a + b * .6) * .8 + Math.sin(b - z * 3.4) * .5) * 1.7) }
    for (const c of [-1, 1]) {
      const g = new THREE.IcosahedronGeometry(1, o.fin ? 56 : 34), p = g.attributes.position, k = new Float32Array(p.count)
      for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const q = plis(x + c * 4, y, z), d = 1 - q * q * .15; k[i] = q; x *= d; y *= d; z *= d; x = x * c > 0 ? x * 1.12 : x * .94; y = y < 0 ? y * .86 : y; p.setXYZ(i, x * 1.12 + c * 1.02, y * 1.52 + (1 - z * z) * .1, z * 2.05) }
      g.setAttribute('creux', new THREE.BufferAttribute(k, 1)); const h = lisser(g); this.cerveau.add(new THREE.Mesh(h, mat))
    }
    const tige = new THREE.Mesh(new THREE.CapsuleGeometry(.36, .9, 12, 30), new THREE.MeshPhysicalMaterial({ color: '#ff9cc2', roughness: .4, envMap: o.env, envMapIntensity: .5 })); tige.position.set(0, -1.65, -.55); tige.rotation.x = -.35; this.cerveau.add(tige)
    const places = [[-2.2, 3.0], [2.7, 2.5], [3.35, -.2], [2.2, -2.85], [-2.4, -2.7]]
    NOTES.forEach(([nom], i) => {
      const s = this.etiquette(nom, .62, i ? '#FFF3F8' : '#FFD23F'), p = new THREE.Vector3(places[i][0], places[i][1], 1.6), dir = p.clone().normalize(), depart = dir.clone().multiply(new THREE.Vector3(1.7, 1.2, 1.4)); s.position.copy(p); this.centre.add(s); const courbe = new THREE.QuadraticBezierCurve3(depart, dir.clone().multiplyScalar(2.6).add(new THREE.Vector3(.4 * (i % 2 ? 1 : -1), .3, .8)), p); this.courbes.push(courbe)
      const m = new THREE.ShaderMaterial({ uniforms: { ...this.u, f: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vUv; uniform float uT, f; void main(){ float p = pow(.5 + .5 * sin(vUv.x * 9. - uT * 4.), 6.); gl_FragColor = vec4(mix(vec3(1., .75, .85), vec3(1.6, .8, .2), f) * (.55 + p * (.5 + f * 1.6)), 1.); }' }); this.centre.add(new THREE.Mesh(new THREE.TubeGeometry(courbe, 40, .035, 8), m)); this.notes.push({ s, p, m, e: 0 })
    })
    this.billes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd86a').multiplyScalar(2.4) }), 40); this.billes.frustumCulled = false; this.centre.add(this.billes)
  }
  choisir(i: number, manuel = true) { this.choix = i; this.t0 = this.t; this.uDir.value.copy(this.notes[i].p).normalize().applyQuaternion(this.cerveau.quaternion.clone().invert()); if (manuel) this.auto = this.t + 9; this.dire(`${NOTES[i][0]} : ${NOTES[i][1]}`); if (manuel) [523, 659, 784].forEach((f, k) => setTimeout(() => this.o.son.note(f * (1 + i * .06), .07, .7), k * 80)); document.querySelectorAll('#notes button').forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))) }
  regler(v: number) { this.choisir(v) }
  clic(r: THREE.Raycaster) { const h = r.intersectObjects(this.notes.map(n => n.s))[0]; if (h) { this.choisir(this.notes.findIndex(n => n.s === h.object)); return true } if (r.intersectObject(this.cerveau, true).length) { this.choisir((this.choix + 1) % 5); return true } return false }
  tirer(dx: number) { this.rot += dx; this.vr = dx * 45 }
  protected pas(dt: number, c: Contexte) {
    const { t, O } = this; if (t > this.auto) { this.choisir(this.uP.value > 8 ? 0 : (this.choix + 1) % 5, false); this.auto = t + 4.5 } this.uP.value = t - this.t0; this.vr += (.12 - this.vr) * (1 - Math.exp(-dt * 1.3)); this.rot += this.vr * dt; this.cerveau.rotation.set(.18 + Math.sin(t * .5) * .05, .55 + this.rot, 0); const b = Math.exp(-(t - this.t0) * 4) * .07; this.cerveau.scale.setScalar(.98 + Math.sin(t * 1.6) * .012 + b)
    const sur = c.rayon?.intersectObjects(this.notes.map(n => n.s))[0]?.object; this.notes.forEach((n, i) => { const v = i === this.choix ? 1 : n.s === sur ? .7 : 0; n.e += (v - n.e) * (1 - Math.exp(-dt * 9)); n.m.uniforms.f.value = n.e; const k = 1 + n.e * .22; n.s.scale.copy(n.s.userData.base).multiplyScalar(k); n.s.position.copy(n.p); n.s.position.y += Math.sin(t * .8 + i * 1.7) * .1 })
    for (let i = 0; i < 40; i++) { const k = i % 5, a = (t * .32 + alea(i) + i * .13) % 1, p = this.courbes[k].getPoint(k === this.choix ? a : 1 - a); O.position.copy(p); O.scale.setScalar((k === this.choix ? .085 : .04) * Math.sin(a * Math.PI)); O.updateMatrix(); this.billes.setMatrixAt(i, O.matrix) } this.billes.instanceMatrix.needsUpdate = true
  }
}
/** L'icosaèdre a ses faces séparées : on recolle les sommets pour une surface lisse */
function lisser(g: THREE.BufferGeometry) {
  const p = g.attributes.position, k = g.attributes.creux, table = new Map<string, number>(), pos: number[] = [], cr: number[] = [], idx: number[] = []
  for (let i = 0; i < p.count; i++) { const c = `${Math.round(p.getX(i) * 4e3)},${Math.round(p.getY(i) * 4e3)},${Math.round(p.getZ(i) * 4e3)}`; let n = table.get(c); if (n === undefined) { n = pos.length / 3; table.set(c, n); pos.push(p.getX(i), p.getY(i), p.getZ(i)); cr.push(k.getX(i)) } idx.push(n) }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); r.setAttribute('creux', new THREE.Float32BufferAttribute(cr, 1)); r.setIndex(idx); r.computeVertexNormals(); g.dispose(); return r
}
