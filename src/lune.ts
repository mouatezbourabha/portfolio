import * as THREE from 'three'
import { Passe } from './passe'
import { PORTE } from './portefeuille'

const alea = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) }
const lisse = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const BRUIT = /* glsl */ `float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float br(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fb(vec3 p){ return br(p) * .5 + br(p * 2.1) * .27 + br(p * 4.3) * .14 + br(p * 8.7) * .09; }`

/** Couronne de Lune : la phase de la lune décide de la lumière et du sol qui reste sous la couronne */
export class MondeLune {
  scene = new THREE.Scene(); u = { uT: { value: 0 }, uDir: { value: new THREE.Vector3(0, 0, 1) }, uF: { value: 1 }, uLune: { value: new THREE.Vector3() }, uRL: { value: 8.6 }, uEcl: { value: 0 } }
  phase = Math.PI; vitesse = 0; f = 1
  couronne = new THREE.Group(); arene = new THREE.Group(); private tour = 0; vTour = .5
  private blocs: THREE.InstancedMesh; private etat: { x: number; z: number; rang: number; h: number; s: number; v: number; g: number }[] = []; private lum = new THREE.DirectionalLight('#dfe4ff', 3); private O = new THREE.Object3D(); private rond: THREE.PointLight
  lune: THREE.Mesh; private chaleur!: THREE.InstancedBufferAttribute; private debris: THREE.InstancedMesh; private rivaux: { m: THREE.InstancedMesh; p: THREE.Vector3[]; o: THREE.Vector3 }[] = []; private faisceau: THREE.Mesh; private choc = 9; private recul = 0; private eclats: THREE.InstancedMesh; private ecl = Array.from({ length: 90 }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0 }))
  constructor(r: THREE.WebGLRenderer, env: THREE.Texture, fin: boolean) {
    const s = this.scene, C = PORTE; this.u.uLune.value.set(C.x + 1.5, C.y + 4.8, C.z - 52)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 40, 28), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */ `varying vec3 vP; uniform float uT, uF, uRL, uEcl; uniform vec3 uLune; ${BRUIT}
        void main(){ vec3 d = normalize(vP - cameraPosition); float h = d.y; vec3 c = mix(vec3(.16, .085, .62), vec3(.030, .020, .20), smoothstep(-.02, .55, h)); c = mix(c, vec3(.62, .20, .62), exp(-abs(h + .06) * 8.) * .62); c = mix(c, vec3(1., .42, .34), exp(-abs(h + .13) * 14.) * .5);
          vec3 l = normalize(uLune - cameraPosition); float a = acos(clamp(dot(d, l), -1., 1.)), r = asin(uRL / length(uLune - cameraPosition)); float hal = max(a - r, 0.);
          c += vec3(.55, .60, 1.) * (exp(-hal * 5.) * .42 + exp(-hal * 22.) * .34) * (.12 + .88 * uF);
          // éclipse : couronne solaire autour de la nouvelle lune
          vec3 ax = normalize(cross(l, vec3(0., 1., 0.))), ay = cross(ax, l); float an = atan(dot(d, ay), dot(d, ax)); float ray = .55 + .45 * fb(vec3(cos(an) * 3.2, sin(an) * 3.2, uT * .12)) + .35 * sin(an * 9. + uT * .2) * sin(an * 5. - uT * .13);
          c *= 1. - uEcl * .55; c += uEcl * (vec3(1., .72, .42) * exp(-hal * 46. / ray) * 3.2 + vec3(1., .32, .42) * exp(-hal * 11. / ray) * .55);
          // étoile filante, toutes les cinq secondes
          float cy = floor(uT / 5.), ft = fract(uT / 5.) * 5.; vec3 e0 = normalize(vec3(-.55 + h3(vec3(cy, 1., 2.)) * .9, .34 + h3(vec3(cy, 5., 3.)) * .28, -1.)), ev = normalize(vec3(.8, -.32, 0.)); vec3 ep = e0 + ev * ft * .75; float s0 = dot(d - ep, ev); float tr = length(d - ep - ev * clamp(s0, -.22, 0.)); c += vec3(.85, .9, 1.) * smoothstep(.0035, .0, tr) * smoothstep(-.22, 0., s0) * smoothstep(.9, .5, ft) * smoothstep(0., .08, ft) * 1.6;
          vec3 q = d * 150.; vec3 g = floor(q); float st = h3(g); vec3 fr = fract(q) - .5; c += step(.988, st) * smoothstep(.32, .0, length(fr)) * (.55 + .45 * sin(uT * 1.5 + st * 900.)) * (1.25 - uF * .7) * smoothstep(-.02, .2, h);
          float nu = fb(vec3(d.xz / max(abs(h) + .13, .13) * 1.15 + vec2(uT * .012, 0.), uT * .015)); c = mix(c, mix(vec3(.25, .13, .72), vec3(.80, .72, 1.), nu * (.35 + .65 * uF)), smoothstep(.46, .74, nu) * smoothstep(-.02, -.20, h) * .8); gl_FragColor = vec4(c, 1.); }` })); dome.position.copy(C); s.add(dome)

    // Le relief de la lune est calculé une seule fois, dans une texture
    const carte = new THREE.WebGLRenderTarget(fin ? 2048 : 1024, fin ? 1024 : 512, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false, anisotropy: 8 })
    new Passe(/* glsl */ `varying vec2 vUv; ${BRUIT}
      float crat(vec3 p, float e){ vec3 q = p * e, g = floor(q); float r = 0.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++){ vec3 o = g + vec3(x, y, z); vec3 c = o + .5 + (vec3(h3(o), h3(o + 7.), h3(o + 13.)) - .5) * .8; float R = .16 + .34 * h3(o + 21.); float d = length(q - c) / R; if (d < 1.35) r += (smoothstep(1.35, 1., d) * smoothstep(.72, 1., d) * .7 - smoothstep(.95, .3, d) * .65) * R * 2.; } return r; }
      void main(){ float a = vUv.x * 6.2831853, b = (1. - vUv.y) * 3.14159265; vec3 n = vec3(-cos(a) * sin(b), cos(b), sin(a) * sin(b)); gl_FragColor = vec4(crat(n, 2.2) * .8 + crat(n + 3.1, 4.6) * .42 + fb(n * 5.) * .25, smoothstep(.42, .62, fb(n * 1.7 + 4.)), 0., 1.); }`).rendre(r, carte); r.setRenderTarget(null)
    this.lune = new THREE.Mesh(new THREE.SphereGeometry(this.u.uRL.value, 96, 64), new THREE.ShaderMaterial({ uniforms: { ...this.u, tCarte: { value: carte.texture } }, vertexShader: 'varying vec3 vN, vO; varying vec2 vUv; void main(){ vUv = uv; vN = normalize(normal); vO = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: /* glsl */ `varying vec3 vN, vO; varying vec2 vUv; uniform vec3 uDir; uniform sampler2D tCarte;
        void main(){ vec3 n = normalize(vN); float s = max(length(n.xz), .08); vec3 t = vec3(n.z, 0., -n.x) / s, b = cross(n, t); vec2 e = vec2(.0016, .0032), k = texture2D(tCarte, vUv).rg; float h = k.r;
          float du = (texture2D(tCarte, vUv + vec2(e.x, 0.)).r - texture2D(tCarte, vUv - vec2(e.x, 0.)).r) / (e.x * 12.566 * s), dv = (texture2D(tCarte, vUv + vec2(0., e.y)).r - texture2D(tCarte, vUv - vec2(0., e.y)).r) / (e.y * 6.283); vec3 m = normalize(n - (t * du + b * dv) * .055);
          float l = smoothstep(-.10, .75, dot(m, uDir)) * smoothstep(-.12, .22, dot(n, uDir)); vec3 c = mix(vec3(1., .985, .93), vec3(.66, .68, .86), k.g * .75) * (.95 + h * .20);
          vec3 v = normalize(cameraPosition - vO); float bord = pow(1. - max(dot(n, v), 0.), 3.); gl_FragColor = vec4(c * l * 1.0 + vec3(.075, .05, .27) * (1. - l) + vec3(.4, .42, 1.) * bord * .28, 1.); }` }))
    this.lune.position.copy(this.u.uLune.value); s.add(this.lune)

    s.add(new THREE.HemisphereLight('#8a7cff', '#ff6a5a', .85)); const L = this.lum; L.castShadow = true; L.shadow.mapSize.setScalar(fin ? 1024 : 512); const o = L.shadow.camera; o.left = o.bottom = -9; o.right = o.top = 9; o.near = 1; o.far = 60; L.shadow.normalBias = .05; L.shadow.radius = 4
    this.arene.position.set(C.x + 1.2, C.y - 3.1, C.z - 19); s.add(this.arene); L.target.position.copy(this.arene.position); s.add(L, L.target)
    this.rond = new THREE.PointLight('#ffc23a', 26, 9, 1.8); this.rond.position.set(0, 2.1, 0); this.arene.add(this.rond)

    // Le sol : des dalles hexagonales, les plus loin du centre tombent les premières
    const pas = 1.08, rMax = 5.6; for (let q = -7; q <= 7; q++) for (let r = -7; r <= 7; r++) { const x = pas * (q + r / 2), z = pas * r * .866, d = Math.hypot(x, z); if (d > rMax) continue; const n = this.etat.length; this.etat.push({ x, z, rang: Math.min(1, Math.max(0, d / rMax * .92 + (alea(n + 3) - .5) * .2)), h: 1.1 + (1 - d / rMax) * 2.6 + alea(n) * .9, s: 0, v: 0, g: alea(n + 50) }) }
    const forme = new THREE.Shape(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; i ? forme.lineTo(Math.cos(a) * .56, Math.sin(a) * .56) : forme.moveTo(Math.cos(a) * .56, Math.sin(a) * .56) } forme.closePath()
    const gh = new THREE.ExtrudeGeometry(forme, { depth: 1, bevelEnabled: true, bevelSize: .045, bevelThickness: .05, bevelSegments: 3, curveSegments: 1 }); gh.rotateX(Math.PI / 2)
    this.blocs = new THREE.InstancedMesh(gh, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: .62, envMap: env, envMapIntensity: .25 }), this.etat.length); this.chaleur = new THREE.InstancedBufferAttribute(new Float32Array(this.etat.length), 1); gh.setAttribute('chaleur', this.chaleur)
    { const m = this.blocs.material as THREE.MeshStandardMaterial; m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float chaleur; varying float vCh; varying float vHy;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vCh = chaleur; vHy = position.y;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCh; varying float vHy;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += mix(vec3(1., .07, .06), vec3(1., .26, .04), vCh) * vCh * (.35 + .75 * smoothstep(-.4, .05, vHy));') } } this.blocs.castShadow = this.blocs.receiveShadow = true; this.blocs.frustumCulled = false
    const c = new THREE.Color(); this.etat.forEach((b, i) => this.blocs.setColorAt(i, c.set(alea(i + 9) > .82 ? '#8C7BFF' : '#5A45C9').offsetHSL((alea(i) - .5) * .03, 0, (alea(i + 5) - .5) * .09))); this.arene.add(this.blocs)

    // La couronne
    const or = new THREE.MeshPhysicalMaterial({ color: '#FFC02E', metalness: 1, roughness: .2, envMap: env, envMapIntensity: 1.7, clearcoat: .6, clearcoatRoughness: .15, emissive: '#7a3d00', emissiveIntensity: .35, side: THREE.DoubleSide })
    const N = 200, M = 14, pos: number[] = [], idx: number[] = [], prof = (a: number) => .62 + .78 * Math.pow(Math.abs(Math.cos(a * 2.5)), 1.7)
    for (const e of [0, .075]) for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const a = i / N * 6.28318, y = prof(a) * j / M, r = 1.02 + y * .17 - e; pos.push(Math.sin(a) * r, y, Math.cos(a) * r) }
    for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = k * (N + 1) * (M + 1) + i * (M + 1) + j, b = a + M + 1; k ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1) }
    const D = (N + 1) * (M + 1); for (let i = 0; i < N; i++) { const a = i * (M + 1) + M, b = a + M + 1; idx.push(a, b, a + D, b, b + D, a + D) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const K = this.couronne; K.add(new THREE.Mesh(g, or))
    for (const [y, r, e] of [[.02, 1.0, .085], [.34, 1.05, .05]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, e, 14, 90), or); t.rotation.x = Math.PI / 2; t.position.y = y; K.add(t) }
    const gemme = (c: string) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .06, envMap: env, envMapIntensity: 1.6, clearcoat: 1, emissive: c, emissiveIntensity: .35 }), g1 = gemme('#FF3D5A'), g2 = gemme('#3F7BFF'), boule = new THREE.SphereGeometry(.12, 24, 18), pierre = new THREE.SphereGeometry(.115, 24, 18)
    for (let i = 0; i < 5; i++) { const a = i * 1.256637, b = new THREE.Mesh(boule, or); b.position.set(Math.sin(a) * 1.25, 1.46, Math.cos(a) * 1.25); K.add(b); const p = new THREE.Mesh(pierre, i % 2 ? g2 : g1); p.scale.set(1, 1.25, .7); p.position.set(Math.sin(a) * 1.07, .18, Math.cos(a) * 1.07); p.lookAt(Math.sin(a) * 9, .18, Math.cos(a) * 9); K.add(p) }
    K.traverse(m => { m.castShadow = true }); K.scale.setScalar(.92); this.arene.add(K)

    // Des morceaux d'arène flottent tout autour
    this.debris = new THREE.InstancedMesh(gh, new THREE.MeshStandardMaterial({ color: '#5a45c9', roughness: .6, envMap: env, envMapIntensity: .3 }), fin ? 90 : 48); this.debris.frustumCulled = false; this.arene.add(this.debris)
    // Deux joueurs de lumière se disputent la couronne
    const bille = new THREE.SphereGeometry(1, 16, 12); for (const c of ['#ff4a3d', '#3f8bff']) { const m = new THREE.InstancedMesh(bille, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(3.2) }), 46); m.frustumCulled = false; this.arene.add(m); this.rivaux.push({ m, p: Array.from({ length: 46 }, () => new THREE.Vector3(0, 1, 0)), o: new THREE.Vector3() }) }
    this.eclats = new THREE.InstancedMesh(bille, new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc23a').multiplyScalar(3) }), 90); this.eclats.frustumCulled = false; this.arene.add(this.eclats)
    // Le clair de lune qui tombe sur la couronne
    this.faisceau = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 3.1, 15, 48, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: this.u, vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.); vV = normalize(-p.xyz); vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec2 vUv; varying vec3 vN, vV; uniform float uF, uT, uEcl; void main(){ float b = pow(abs(dot(vN, vV)), 2.2); float s = .7 + .3 * sin(vUv.x * 44. + uT * .5) * sin(vUv.x * 17. - uT * .3); gl_FragColor = vec4(mix(vec3(.72, .74, 1.), vec3(1., .6, .3), uEcl) * b * s * smoothstep(0., .18, vUv.y) * smoothstep(1., .55, vUv.y) * (.02 + uF * uF * .12) * (1. - uEcl), 1.); }' })); this.faisceau.position.y = 7.1; this.arene.add(this.faisceau)
    this.animer(0, true)
  }
  /** Un clic frappe l'arène : les dalles se soulèvent en vague et les joueurs sont projetés */
  frapper() { this.choc = 0; this.recul = 1; this.vTour = 13; this.ecl.forEach(e => { const a = Math.random() * 6.283, s = 2 + Math.random() * 5; e.p.set(0, 1.4, 0); e.v.set(Math.cos(a) * s, 2 + Math.random() * 5.5, Math.sin(a) * s); e.t = .7 + Math.random() * .9 }) }
  /** Sur un écran étroit, la lune est plus petite et plus basse */
  cadrer(portrait: boolean) { const C = PORTE; this.u.uRL.value = portrait ? 4.9 : 7.4; this.lune.scale.setScalar(this.u.uRL.value / 8.6); this.u.uLune.value.set(C.x + (portrait ? 2.6 : 1.5), C.y + (portrait ? -.9 : 3.7), C.z - 52); this.lune.position.copy(this.u.uLune.value) }
  animer(dt: number, net = false) {
    this.u.uT.value += dt; this.f = (1 - Math.cos(this.phase)) / 2; this.u.uF.value += (this.f - this.u.uF.value) * (net ? 1 : 1 - Math.exp(-dt * 6))
    this.u.uDir.value.set(Math.sin(this.phase), .16, -Math.cos(this.phase)).normalize()
    const d = this.u.uDir.value, f = this.u.uF.value; this.lum.position.copy(this.arene.position).add(new THREE.Vector3(d.x * 13 - 4, 15, 9 - f * 3)); this.lum.intensity = .55 + f * 3.4; this.rond.intensity = 24 - f * 13 + this.u.uEcl.value * 26
    this.u.uEcl.value = 1 - lisse(.015, .17, f); this.choc += dt; this.recul *= Math.exp(-dt * 1.7); const T = this.u.uT.value
    const seuil = .13 + f * 1.02
    this.etat.forEach((b, i) => {
      const but = lisse(seuil - .06, seuil + .10, b.rang); if (net) b.s = but
      b.v += ((but - b.s) * (but > b.s ? 7 : 15) - b.v * (but > b.s ? 3.2 : 5.4)) * dt; const onde = this.choc < 2.2 ? .75 * Math.exp(-(((Math.hypot(b.x, b.z) - this.choc * 7.5) / .8) ** 2) - this.choc * 1.1) : 0; b.s = Math.max(-.05, b.s + b.v * dt); const s = Math.max(0, b.s), O = this.O
      O.position.set(b.x * (1 + s * .16), -s * s * 9 + (s > .01 && s < .2 ? Math.sin(this.u.uT.value * 34 + i) * .02 : 0) + b.s * .1 + onde + Math.sin(this.u.uT.value * .8 + b.x * .5) * .03, b.z * (1 + s * .16)); O.rotation.set((b.g - .5) * s * 3, (b.g - .5) * s, (alea(i + 70) - .5) * s * 3); const e = 1 - lisse(.62, 1, s); O.scale.set(e, b.h * e, e); O.updateMatrix(); this.blocs.setMatrixAt(i, O.matrix); this.chaleur.setX(i, Math.min(1, Math.max(onde * 1.3, lisse(.0, .05, s) * lisse(.75, .2, s), .55 * lisse(-.12, .0, b.rang - seuil) * (1 - lisse(.0, .05, s)) * (f < .97 ? 1 : 0) * (.7 + .3 * Math.sin(T * 3 + i)))))
    }); this.blocs.instanceMatrix.needsUpdate = true; this.chaleur.needsUpdate = true
    const O = this.O; for (let i = 0; i < this.debris.count; i++) { const a = alea(i + .3) * 6.283 + T * (.03 + alea(i + 4) * .05), r = 7.5 + alea(i + 8) * 9, e = (.1 + alea(i + 2) ** 3 * .5) * lisse(-7.5, -5, Math.cos(a) * r) * lisse(5.5, 2.5, Math.sin(a) * r * .8 - 2); O.position.set(Math.cos(a) * r, -3 + alea(i + 6) * 9 * (.5 + f * .5) + Math.sin(T * .5 + i) * .25, Math.sin(a) * r * .8 - 2); O.rotation.set(T * .2 * (alea(i) - .5) + i, i * 2, T * .15); O.scale.set(e, e * 1.4, e); O.updateMatrix(); this.debris.setMatrixAt(i, O.matrix) } this.debris.instanceMatrix.needsUpdate = true
    const pas = net ? 46 : 1; for (let n = 0; n < pas; n++) this.rivaux.forEach((q, i) => {
      const t = T * 1.9 + i * Math.PI - (pas - n) * .016 * (net ? 1 : 0) * 1.9, r = 2.0 + .55 * Math.sin(t * .63 + i * 2) + this.recul * 4.2; q.o.set(Math.cos(t) * r, 1.45 + .75 * Math.sin(t * 1.37 + i) + this.recul * 1.8, Math.sin(t) * r); q.p.pop(); q.p.unshift(q.o.clone())
    })
    this.rivaux.forEach(q => { q.p.forEach((p, i) => { O.position.copy(p); O.rotation.set(0, 0, 0); O.scale.setScalar(i ? .12 * (1 - i / 46) ** 1.2 : .19); O.updateMatrix(); q.m.setMatrixAt(i, O.matrix) }); q.m.instanceMatrix.needsUpdate = true })
    this.ecl.forEach((e, i) => { if (e.t > 0) { e.t -= dt; e.v.y -= 9 * dt; e.p.addScaledVector(e.v, dt) } O.position.copy(e.p); O.scale.setScalar(Math.max(0, e.t) * .055); O.updateMatrix(); this.eclats.setMatrixAt(i, O.matrix) }); this.eclats.instanceMatrix.needsUpdate = true
    this.vTour += (.5 - this.vTour) * (1 - Math.exp(-dt * .9)); this.tour += this.vTour * dt; const K = this.couronne; K.rotation.set(.14, this.tour, .08 * Math.sin(this.u.uT.value * .7)); K.position.y = .95 + Math.sin(this.u.uT.value * 1.1) * .13
  }
}
export const nomPhase = (p: number) => { const t = ((p / 6.28318) % 1 + 1) % 1; return t < .06 || t > .94 ? 'Nouvelle lune' : t < .2 ? 'Premier croissant' : t < .3 ? 'Premier quartier' : t < .44 ? 'Lune gibbeuse' : t < .56 ? 'Pleine lune' : t < .7 ? 'Lune gibbeuse' : t < .8 ? 'Dernier quartier' : 'Dernier croissant' }
