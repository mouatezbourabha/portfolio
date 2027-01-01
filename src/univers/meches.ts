import * as THREE from 'three'
import { alea, Univers, type Contexte, type Outils } from './commun'

/** Coiffure : un rideau de mèches qu'on peigne avec la souris et qu'on coupe d'un clic */
export class Meches extends Univers {
  taille = [.92, .6]; decale = 1.2; voile = new THREE.Color('#04281f')
  private n: number; private coupe: THREE.InstancedBufferAttribute; private chute: THREE.InstancedBufferAttribute; private brut: Float32Array; private c0: Float32Array; private xs: Float32Array; private main = { value: new THREE.Vector4(0, -9, 0, 0) }; private vent = { value: 0 }; private vx = 0; private dernier = 0; private barre: THREE.Mesh; private LONG = 6.3
  constructor(e: THREE.Vector3, o: Outils) {
    super(e, o); this.ciel('#06392f', '#4fb99b', '#0a4a40', '#d8fff0', .38); this.lumieres('#ffffff', '#c9f5e9', '#0a4a3a', 2.4, 1); const n = this.n = o.fin ? 2600 : 1300, S = 18
    const pos: number[] = [], idx: number[] = []; for (let i = 0; i <= S; i++) { pos.push(-1, i / S, 0, 1, i / S, 0); if (i < S) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) } }
    const racine = new Float32Array(n * 4); this.xs = new Float32Array(n); this.c0 = new Float32Array(n).fill(1); this.brut = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (alea(i) - .5) * 6.2; this.xs[i] = x; racine.set([x, 0, (alea(i + 5) - .5) * .9, alea(i + 11)], i * 4); this.brut[i] = .84 + alea(i + 21) * .16 }
    this.coupe = new THREE.InstancedBufferAttribute(new Float32Array(n).fill(1), 1); this.chute = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(-99), 3); this.coupe.setUsage(THREE.DynamicDrawUsage)
    const mat = (tombe: boolean) => new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { ...this.u, uMain: this.main, uVent: this.vent },
      vertexShader: `attribute vec4 racine; attribute float coupe; attribute vec3 chute; varying float vH, vS, vZ; varying vec3 vT, vP; uniform float uT, uVent; uniform vec4 uMain;
        vec3 forme(float v){ float s = racine.w, bo = v * v; vec3 p = racine.xyz; p.y -= v * ${this.LONG.toFixed(1)};
          float m = floor(racine.x * 3.2) ; p.x += sin(v * 5. + m * 1.7 + uT * .5) * .16 * v + sin(uT * 1.1 + racine.x * 1.3 + v * 2.) * .16 * bo + (s - .5) * .10 * v; p.z += cos(v * 4.4 + m * 2.3 + uT * .4) * .22 * v + sin(uT * .9 + racine.x + v * 3.) * .12 * bo;
          p.x = mix(p.x, (m + .5) / 3.2 + (p.x - racine.x) * .9, smoothstep(.25, 1., v) * .24);
          float d = exp(-pow((p.x - uMain.x) / .85, 2.)) * smoothstep(uMain.y + 1.6, uMain.y - 1.8, p.y); p.x += uMain.z * d * v * 1.5; p.z += uMain.w * d * (.35 + v) * .9; p.x += uVent * bo * 1.2; return p; }
        void main(){ ${tombe ? 'float age = uT - chute.z; float v = mix(chute.x, chute.y, uv2y()); vec3 p = forme(v); vec3 q = forme(v + .01); float g = max(age, 0.); p.y -= 4.6 * g * g + g * racine.w * .8; p.x += (racine.w - .5) * g * 1.6 + sin(g * 5. + racine.w * 9.) * .14 * g; p.z += g * (.5 + racine.w); float ok = chute.z > -50. && age < 1.7 ? 1. : 0.;' : 'float v = position.y * coupe; vec3 p = forme(v); vec3 q = forme(v + .01); float ok = 1.;'}
          vT = normalize(mat3(modelMatrix) * (q - p + vec3(0., ${tombe ? '0.' : '0.'}, 0.) + vec3(0., -1e-4, 0.))); p.x += position.x * mix(.026, .010, smoothstep(.6, 1., position.y)) * ok; vH = v; vS = racine.w; vZ = racine.z; vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; if (ok < .5) gl_Position = vec4(2., 2., 2., 1.); }`.replace('uv2y()', 'position.y'),
      fragmentShader: `varying float vH, vS, vZ; varying vec3 vT, vP; void main(){ vec3 T = normalize(vT), V = normalize(cameraPosition - vP), L = normalize(vec3(-.45, .75, .65)), Hh = normalize(L + V); float th = dot(T, Hh), tl = dot(T, L); float d = .35 + .65 * sqrt(max(0., 1. - tl * tl));
        float s1 = pow(sqrt(max(0., 1. - pow(th + .10 + (vS - .5) * .16, 2.))), 90.), s2 = pow(sqrt(max(0., 1. - pow(th - .12 + (vS - .5) * .3, 2.))), 22.); vec3 b = mix(vec3(.075, .020, .010), vec3(.42, .115, .028), smoothstep(.0, 1., vH + (vS - .5) * .5)); b = mix(b, vec3(.85, .34, .06), smoothstep(.82, 1., vS) * .55);
        vec3 c = b * d * (1.1 + vZ * .9) + vec3(1., .82, .58) * s1 * .42 + vec3(1., .42, .14) * s2 * .22; gl_FragColor = vec4(c, 1.); }`,
    })
    for (const t of [false, true]) { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.instanceCount = n; g.setAttribute('racine', new THREE.InstancedBufferAttribute(racine, 4)); g.setAttribute('coupe', this.coupe); g.setAttribute('chute', this.chute); const m = new THREE.Mesh(g, mat(t)); m.frustumCulled = false; m.position.y = 3.35; this.centre.add(m) }
    const or = new THREE.MeshPhysicalMaterial({ color: '#ffc02e', metalness: 1, roughness: .18, envMap: o.env, envMapIntensity: 1.6 }); this.barre = new THREE.Mesh(new THREE.CapsuleGeometry(.17, 6.7, 12, 30), or); this.barre.rotation.z = Math.PI / 2; this.barre.position.y = 3.4; this.barre.scale.set(1, 1, 3); this.centre.add(this.barre); for (const x of [-3.5, 3.5]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.34, 32, 24), or); b.position.set(x, 3.4, 0); this.centre.add(b) }
  }
  private ici(r: THREE.Raycaster) { const l = r.ray.clone().applyMatrix4(this.centre.matrixWorld.clone().invert()), k = (.4 - l.origin.z) / l.direction.z; return l.at(k, new THREE.Vector3()) }
  private couper(x: number, y: number) { const v = (3.35 - y) / this.LONG; if (v < .06 || v > 1.05) return false; let nb = 0; for (let i = 0; i < this.n; i++) { const d = Math.abs(this.xs[i] - x); if (d > 1.05) continue; const a = this.coupe.getX(i), b = Math.max(.05, v + (alea(i + this.t) - .5) * .03 + d * .015); if (b >= a - .02) continue; this.chute.setXYZ(i, b, a, this.t); this.c0[i] = b; this.coupe.setX(i, b); nb++ } if (nb) { this.chute.needsUpdate = true; this.dernier = this.t; this.o.son.pression(); this.o.son.carte(); this.dire('Coupé. Attends un peu : ça repousse.') } return nb > 0 }
  clic(r: THREE.Raycaster) { const p = this.ici(r); return Math.abs(p.x) < 3.6 && this.couper(p.x, p.y) }
  agir() { this.couper((Math.random() - .5) * 4.4, .6 - Math.random() * 1.8) }
  tirer(dx: number) { this.vx += dx * 3 }
  protected pas(dt: number, c: Contexte) {
    const m = this.main.value; if (c.rayon) { const p = this.ici(c.rayon), v = Math.max(-3, Math.min(3, (p.x - m.x) / Math.max(dt, .008) * .16)); this.vx += (v - this.vx) * (1 - Math.exp(-dt * 9)); m.x += (p.x - m.x) * (1 - Math.exp(-dt * 16)); m.y += (p.y - m.y) * (1 - Math.exp(-dt * 16)); m.w += (.55 - m.w) * (1 - Math.exp(-dt * 6)) } else { this.vx *= Math.exp(-dt * 4); m.w *= Math.exp(-dt * 3) } m.z += (this.vx - m.z) * (1 - Math.exp(-dt * 7)); this.vent.value = Math.sin(this.t * .37) * .14 + Math.sin(this.t * .9) * .05
    if (this.t - this.dernier < 9 || this.t < .1) { const k = this.t - this.dernier - 1.1; for (let i = 0; i < this.n; i++) { const a = Math.min(1, Math.max(0, k / 4.5 - alea(i) * .25)), e = a * a * (3 - 2 * a); this.coupe.setX(i, this.c0[i] + (this.brut[i] - this.c0[i]) * e); if (a >= 1) this.c0[i] = this.brut[i] } this.coupe.needsUpdate = true }
  }
}
