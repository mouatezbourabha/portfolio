import * as THREE from 'three'
import { alea, Univers, type Contexte, type Outils } from './commun'

const f = (x: number) => x * x - 4 * x + 3, EX = 1.36, EY = .92, X = (x: number) => (x - 2) * EX, Y = (y: number) => (y - .9) * EY
/** Cours particuliers : un essaim de billes dessine f(x) = x² − 4x + 3 */
export class Courbe extends Univers {
  taille = [.95, .6]; decale = 1.4; voile = new THREE.Color('#040f45')
  private but: THREE.Vector3[] = []; private p: THREE.Vector3[] = []; private v: THREE.Vector3[] = []; private r: number[] = []; private billes: THREE.InstancedMesh; private point: THREE.Mesh; private x = 0; private cx = .2; private libre = 0; private rac: THREE.Sprite[] = []; private rot = 0; private tang: THREE.Mesh; private avant = ''
  constructor(e: THREE.Vector3, o: Outils) {
    super(e, o); this.ciel('#050f4a', '#1a45d8', '#081255', '#6aa0ff', .5); this.lumieres('#f2f6ff', '#9db8ff', '#0a1a70', 2.6, 1.1)
    const nc = o.fin ? 250 : 170, c = new THREE.Color(), cols: string[] = []; const aj = (x: number, y: number, z: number, r: number, k: string) => { this.but.push(new THREE.Vector3(x, y, z)); this.r.push(r); cols.push(k) }
    for (let i = 0; i < nc; i++) { const x = -.12 + 4.24 * i / (nc - 1); aj(X(x) + (alea(i) - .5) * .06, Y(f(x)) + (alea(i + 5) - .5) * .06, (alea(i + 9) - .5) * .3, .085 + alea(i + 3) * .055, ['#ffd23f', '#ffb21f', '#ffe27a'][i % 3]) }
    for (let i = 0; i < 62; i++) aj(X(-.4 + 4.8 * i / 61), Y(0), 0, .042, '#dfe8ff'); for (let i = 0; i < 58; i++) aj(X(0), Y(-1.4 + 5 * i / 57), 0, .042, '#dfe8ff'); for (const k of [1, 2, 3, 4]) for (let i = 0; i < 5; i++) aj(X(k), Y(0) + (i - 2) * .07, 0, .045, '#dfe8ff')
    for (const k of [1, 3]) aj(X(k), Y(0), .1, .27, '#ff5a4e'); const n = this.but.length
    this.but.forEach((b, i) => { this.p.push(new THREE.Vector3((alea(i) - .5) * 22, (alea(i + 1) - .5) * 14, (alea(i + 2) - .5) * 12)); this.v.push(new THREE.Vector3()) })
    this.billes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshPhysicalMaterial({ roughness: .28, envMap: o.env, envMapIntensity: .7, clearcoat: .8, clearcoatRoughness: .15, emissive: '#ffffff', emissiveIntensity: .05 }), n); this.billes.frustumCulled = false; cols.forEach((k, i) => this.billes.setColorAt(i, c.set(k))); this.centre.add(this.billes)
    this.point = new THREE.Mesh(new THREE.SphereGeometry(.2, 32, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color('#bfe0ff').multiplyScalar(2.6) })); this.tang = new THREE.Mesh(new THREE.CapsuleGeometry(.03, 3, 6, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#9cc8ff').multiplyScalar(1.5) })); this.centre.add(this.point, this.tang)
    const place = (t: string, x: number, y: number, s: number, a?: string, b?: string) => { const q = this.etiquette(t, s, a, b); q.position.set(x, y, .7); this.centre.add(q); this.rac.push(q) }; place('x = 1', X(1) - .1, Y(0) - .72, .48, '#FF5A4E', '#1A0A12'); place('x = 3', X(3) + .1, Y(0) - .72, .48, '#FF5A4E', '#1A0A12'); place('f(x) = x² − 4x + 3', X(2), Y(3.2), .66, '#FFFFFF', '#0b1c6b')
    const grille = new THREE.GridHelper(60, 60, '#5b86ff', '#3560e0'); grille.position.set(0, -4.2, 0); (grille.material as THREE.Material).transparent = true; (grille.material as THREE.Material).opacity = .35; this.centre.add(grille)
  }
  regler(v: number) { this.cx = v / 100 * 4; this.libre = this.t + 8 }
  tirer(dx: number) { this.rot += dx * .5 }
  clic(r: THREE.Raycaster) { const o = this.centre.worldToLocal(r.ray.at(14, new THREE.Vector3())); this.p.forEach((p, i) => { const d = p.clone().sub(o); d.z += (alea(i) - .5) * 2; const l = d.length(); this.v[i].addScaledVector(d.normalize(), 26 / (1 + l * l * .4)) }); this.o.son.carte(); return true }
  protected pas(dt: number, c: Contexte) {
    const { O, t } = this; let R: THREE.Ray | null = null; if (c.rayon) { const inv = this.centre.matrixWorld.clone().invert(); R = c.rayon.ray.clone().applyMatrix4(inv); const k = -R.origin.z / R.direction.z, hx = R.origin.x + R.direction.x * k; if (t > this.libre && Math.abs(hx) < 3.6) this.cx = Math.min(4.1, Math.max(-.1, hx / EX + 2)) } else if (t > this.libre) this.cx = 2 + Math.sin(t * .55) * 1.95
    const q = new THREE.Vector3(), a = new THREE.Vector3(); this.p.forEach((p, i) => { const v = this.v[i]; a.copy(this.but[i]).sub(p).multiplyScalar(34); v.addScaledVector(a, dt); if (R) { R.closestPointToPoint(p, q); q.subVectors(p, q); const l = q.lengthSq(); if (l < .55) v.addScaledVector(q, dt * 46 / (l + .12)) } v.multiplyScalar(Math.exp(-dt * 6.2)); p.addScaledVector(v, dt); O.position.copy(p); O.position.z += Math.sin(t * 1.4 + p.x * 1.5) * .05; O.scale.setScalar(this.r[i]); O.updateMatrix(); this.billes.setMatrixAt(i, O.matrix) }); this.billes.instanceMatrix.needsUpdate = true
    this.x += (this.cx - this.x) * (1 - Math.exp(-dt * 8)); const y = f(this.x); this.point.position.set(X(this.x), Y(y), .35); this.tang.position.copy(this.point.position); this.tang.rotation.z = Math.atan2((2 * this.x - 4) * EY, EX) - Math.PI / 2; this.rot *= Math.exp(-dt * 1.2); this.centre.rotation.set(-.05, this.rot + Math.sin(t * .4) * .12 - .1, 0)
    const n = (v: number) => (Math.round(v * 10) / 10 + 0).toFixed(1).replace('.', ',').replace('-0,0', '0,0').replace('-', '−'), s = `f(${n(this.x)}) = ${n(f(Math.round(this.x * 10) / 10))}`; if (s !== this.avant) { this.avant = s; this.dire(Math.abs(this.x - 1) < .05 || Math.abs(this.x - 3) < .05 ? s + ' : c’est une racine.' : s); const e = document.querySelector<HTMLInputElement>('#abscisse'); if (e && document.activeElement !== e) e.value = String(this.x / 4 * 100); e?.setAttribute('aria-valuetext', s) }
  }
}
