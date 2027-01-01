import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { alea, lisse, Univers, type Contexte, type Outils } from './commun'

const EXEMPLES = [['return total', 'return total * 1.2'], ['if user:', 'if user and user.actif:'], ['for i in range(9):', 'for i in range(len(notes)):'], ['ouvrir(fichier)', 'ouvrir(fichier, "utf-8")'], ['print(resultat)', ''], ['', 'assert moyenne(notes) <= 20'], ['delai = 5', 'delai = 30'], ['', 'verifier(entree)']]
/** CODETRACE : une comète (l'IA) survole un mur de code et laisse une trace sur chaque ligne modifiée */
export class Trace extends Univers {
  taille = [1, .41]; decale = 2.2; voile = new THREE.Color('#02201f')
  private pos: { a: number; y: number; l: number; ligne: number; genre: number }[] = []; private mur: THREE.InstancedMesh; private chaud: THREE.InstancedBufferAttribute; private h: Float32Array; private s: Float32Array; private v: Float32Array
  private queue: THREE.InstancedMesh; private q = Array.from({ length: 70 }, () => new THREE.Vector3()); private phase = 0; private rayonMur = 7.4; private lampe = new THREE.PointLight('#aefff0', 40, 9, 1.6); private actuel = -1; private angle = 0; private va = 0; private etinc: THREE.Points; private choisi = -1; private fixe = 0
  constructor(e: THREE.Vector3, o: Outils) {
    super(e, o); this.ciel('#021f24', '#06605f', '#021a24', '#19d8c4', .8); this.lumieres('#d8fff6', '#4fe0d0', '#02303a', 1.7, .8)
    const R = 26; let n = 0, ret = 0
    for (let r = 0; r < R; r++) {
      if (alea(r * 3 + 1) < .13) { ret = 0; continue } ret = Math.max(0, Math.min(4, ret + Math.round((alea(r * 7) - .42) * 2.6))); let a = -.74 + ret * .085; const fin = Math.min(.74, a + .35 + alea(r * 11 + 2) * 1.15)
      while (true) { const l = .05 + alea(n + 60) * .13; if (a + l > fin) break; this.pos.push({ a: a + l / 2, y: (R / 2 - r) * .37, l, ligne: r, genre: Math.floor(alea(r * 7) * 3) }); a += l + .022; n++ }
    }
    this.h = new Float32Array(n); this.s = new Float32Array(n); this.v = new Float32Array(n);
    const g = new RoundedBoxGeometry(1, .25, .22, 3, .10); this.chaud = new THREE.InstancedBufferAttribute(new Float32Array(n), 1); g.setAttribute('chaud', this.chaud); const genre = new THREE.InstancedBufferAttribute(new Float32Array(this.pos.map(p => p.genre)), 1); g.setAttribute('genre', genre)
    const m = new THREE.MeshPhysicalMaterial({ roughness: .38, envMap: o.env, envMapIntensity: .45, clearcoat: .5 })
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float chaud, genre; varying float vC, vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vC = chaud; vG = genre;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vC, vG;').replace('#include <color_fragment>', '#include <color_fragment>\n vec3 g_ = vG < .5 ? vec3(1., .62, .06) : vG < 1.5 ? vec3(1., .13, .09) : vec3(.35, 1., .35); diffuseColor.rgb = mix(diffuseColor.rgb, g_, smoothstep(0., .4, vC));').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += g_ * vC * 1.05;') }
    this.mur = new THREE.InstancedMesh(g, m, n); this.mur.frustumCulled = false; const c = new THREE.Color(); this.pos.forEach((p, i) => this.mur.setColorAt(i, c.set(['#0f7f7c', '#1aa79f', '#0b5f68', '#39c7b6'][Math.floor(alea(i + 3) * 4)]))); this.centre.add(this.mur)
    this.queue = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#d6fff4').multiplyScalar(2.4) }), 70); this.queue.frustumCulled = false; this.centre.add(this.queue, this.lampe)
    const gp = new THREE.BufferGeometry(), pp = new Float32Array(400 * 3); for (let i = 0; i < 1200; i++) pp[i] = (alea(i) - .5) * 16; gp.setAttribute('position', new THREE.BufferAttribute(pp, 3)); this.etinc = new THREE.Points(gp, new THREE.PointsMaterial({ color: '#7ff5e2', size: .035, transparent: true, opacity: .6 })); this.centre.add(this.etinc)
  }
  private sur(a: number, y: number, avance: number, out: THREE.Vector3) { const R = this.rayonMur - avance; return out.set(Math.sin(a) * R, y, -Math.cos(a) * R + 4.6) }
  private montrer(i: number) { const p = this.pos[i], [av, ap] = EXEMPLES[p.ligne % EXEMPLES.length]; const el = document.querySelector<HTMLElement>('#avant-apres'); if (!el) return; this.actuel = p.ligne; el.innerHTML = ''; const l = (t: string, c: string, s: string) => { const d = document.createElement('code'); d.className = c; d.textContent = s + ' ' + t; el.append(d) }; if (av) l(av, 'retire', '−'); if (ap) l(ap, 'ajoute', '+'); this.dire(`Exemple : ligne ${p.ligne + 12}, ${!av ? 'ajoutée' : !ap ? 'supprimée' : 'modifiée'} par l’IA.`) }
  agir() { const l = this.pos.map((p, i) => [p, i] as const).filter(([p, i]) => this.h[i] > .25 && p.ligne !== this.actuel && Math.abs(p.y) < 3), q = l.length ? l[Math.floor(Math.random() * l.length)][1] : Math.floor(Math.random() * this.pos.length); this.choisi = this.pos[q].ligne; this.fixe = this.t + 4; this.pos.forEach((p, i) => { if (p.ligne === this.choisi) this.h[i] = 1 }); this.montrer(q); this.o.son.note(990, .07, .5) }
  clic(r: THREE.Raycaster) { this.mur.boundingSphere = null; const h = r.intersectObject(this.mur, false)[0]; if (h?.instanceId === undefined) return false; this.choisi = this.pos[h.instanceId].ligne; this.fixe = this.t + 4; this.pos.forEach((p, i) => { if (p.ligne === this.choisi) this.h[i] = 1 }); this.montrer(h.instanceId); this.o.son.note(990, .07, .5); return true }
  tirer(dx: number) { this.angle += dx * .35; this.va = dx * 12 }
  protected pas(dt: number, c: Contexte) {
    const { O, t } = this; this.va *= Math.exp(-dt * 3); this.angle += this.va * dt; this.angle *= Math.exp(-dt * .25); this.centre.rotation.y = this.angle
    if (this.actuel < 0) this.montrer(Math.floor(this.pos.length / 2))
    this.phase += dt * .62; const f = this.phase, a = Math.sin(f * 1.13) * .70, y = Math.sin(f * 1.71 + 1) * 3.4 + Math.sin(f * .6) * .6, T = this.sur(a, y, 1.0 + .35 * Math.sin(f * 3), new THREE.Vector3()); this.q.pop(); this.q.unshift(T); this.lampe.position.copy(T)
    let sur = -1; if (c.rayon) { this.mur.boundingSphere = null; const h = c.rayon.intersectObject(this.mur, false)[0]; if (h?.instanceId !== undefined) { sur = this.pos[h.instanceId].ligne; if (sur !== this.actuel) { this.montrer(h.instanceId); this.o.son.note(700 + sur, .03, .15) } } }
    if (t < this.fixe) sur = this.choisi
    const P = new THREE.Vector3(); this.pos.forEach((p, i) => {
      if (Math.abs(p.a - a) < .10 && Math.abs(p.y - y) < .26 && alea(p.ligne + 2) > .2) { if (this.h[i] < .4) this.v[i] += 7; this.h[i] = 1 } this.h[i] = Math.max(0, this.h[i] - dt * .10)
      const but = lisse(0, .5, this.h[i]) * .42 + (p.ligne === sur ? .75 : 0); this.v[i] += ((but - this.s[i]) * 120 - this.v[i] * 11) * dt; this.s[i] += this.v[i] * dt; this.sur(p.a, p.y + Math.sin(t * .8 + p.a * 3) * .03, this.s[i], P)
      O.position.copy(P); O.rotation.set(0, -p.a, 0); O.scale.set(p.l * this.rayonMur * .97, 1 + (p.ligne === sur ? .35 : 0), 1); O.updateMatrix(); this.mur.setMatrixAt(i, O.matrix); this.chaud.setX(i, Math.max(lisse(0, .6, this.h[i]) * .8, p.ligne === sur ? 1 : 0))
    }); this.mur.instanceMatrix.needsUpdate = this.chaud.needsUpdate = true
    this.q.forEach((p, i) => { O.position.copy(p); O.rotation.set(0, 0, 0); O.scale.setScalar(i ? .10 * (1 - i / 70) ** 1.4 : .19); O.updateMatrix(); this.queue.setMatrixAt(i, O.matrix) }); this.queue.instanceMatrix.needsUpdate = true; this.etinc.rotation.y = t * .02
  }
}
