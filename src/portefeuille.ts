import * as THREE from 'three'
import { chemin, ECART, EP, H, L, matieres, piece } from './cuir'

export const CARTES = [
  { nom: 'Couronne de Lune', fond: '#4A2BD8', encre: '#FFFFFF' }, { nom: 'Change Blindspot', fond: '#FF5A4E', encre: '#1A0A12' },
  { nom: 'CODETRACE', fond: '#12B8B0', encre: '#06232B' }, { nom: 'Bureau SUP', fond: '#FFD23F', encre: '#1A1405' },
  { nom: 'Cerveau', fond: '#F58BB4', encre: '#2A0B1B' }, { nom: 'Cours particuliers', fond: '#2F6BFF', encre: '#FFFFFF' },
  { nom: 'Coiffure', fond: '#C9F5E9', encre: '#08302A' }, { nom: 'Mouatez Bourabha', fond: '#F6F6F2', encre: '#15151B' },
]

/** Un petit dessin par projet, dans un carré de 200 */
function dessin(x: CanvasRenderingContext2D, i: number, plein: string) {
  x.save(); x.strokeStyle = x.fillStyle = plein; x.lineWidth = 13; x.lineCap = x.lineJoin = 'round'
  const trait = (...p: number[]) => { x.beginPath(); for (let k = 0; k < p.length; k += 2) k ? x.lineTo(p[k], p[k + 1]) : x.moveTo(p[0], p[1]); x.stroke() }, rond = (a: number, b: number, r: number, f = true) => { x.beginPath(); x.arc(a, b, r, 0, 7); f ? x.fill() : x.stroke() }
  if (i === 0) { x.beginPath(); [25, 160, 12, 60, 62, 105, 100, 35, 138, 105, 188, 60, 175, 160].forEach((v, k, t) => { if (k % 2 === 0) k ? x.lineTo(v, t[k + 1]) : x.moveTo(v, t[k + 1]) }); x.closePath(); x.fill() }
  if (i === 1) { trait(40, 50, 100, 105, 165, 55); trait(100, 105, 60, 165); trait(100, 105, 155, 155); rond(40, 50, 21); rond(165, 55, 21); rond(60, 165, 21); rond(155, 155, 21); rond(100, 105, 30) }
  if (i === 2) { trait(20, 50, 95, 50); trait(125, 50, 180, 50); trait(50, 100, 150, 100); trait(20, 150, 70, 150); trait(100, 150, 180, 150) }
  if (i === 3) { rond(100, 100, 76, false); trait(100, 55, 100, 100, 135, 122) }
  if (i === 4) { x.beginPath(); for (let k = 0; k < 90; k++) { const a = k * .21, r = 12 + k * .74; x.lineTo(100 + Math.cos(a) * r, 100 + Math.sin(a) * r) } x.stroke() }
  if (i === 5) { trait(15, 130, 185, 130); x.beginPath(); for (let k = 0; k <= 40; k++) { const t = k / 40 * 4.6 - .3; x.lineTo(20 + k * 4, 130 - (t * t - 4 * t + 3) * 27) } x.stroke(); rond(65, 130, 14); rond(135, 130, 14) }
  if (i === 6) { trait(70, 125, 150, 20); trait(130, 125, 50, 20); rond(52, 152, 27, false); rond(148, 152, 27, false) }
  x.restore()
}
export const CL = 8.56, CH = 5.4;
const NIVEAUX = [2.42, 1.22, .02, -1.18]
/** Centre de la première carte une fois sortie : la porte vers le premier projet */
export const PORTE = new THREE.Vector3(L / 2, 6.6, 1.7)
const lisse = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export class Couture {
  mesh: THREE.InstancedMesh; h: Float32Array; v: Float32Array; n: number
  private O = new THREE.Object3D()
  constructor(public pts: { x: number; y: number; a: number }[], mat: THREE.Material, long = .27, gros = .042, public boucle = true) {
    this.n = pts.length; this.h = new Float32Array(this.n); this.v = new Float32Array(this.n)
    const g = new THREE.CapsuleGeometry(gros, long - gros, 5, 9); g.rotateZ(Math.PI / 2); this.mesh = new THREE.InstancedMesh(g, mat, this.n); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false
  }
  /** Pince le fil : l'onde court ensuite le long de la couture */
  pincer(x: number, y: number, f: number) { let q = -1, d = .3; this.pts.forEach((p, i) => { const e = Math.hypot(p.x - x, p.y - y); if (e < d) { d = e; q = i } }); if (q >= 0) this.v[q] += f; return q }
  pas(dt: number) {
    const { h, v, n } = this
    for (let s = 0; s < 2; s++) { for (let i = 0; i < n; i++) { const a = h[(i + n - 1) % n], b = h[(i + 1) % n]; v[i] += ((a + b - 2 * h[i]) * 1500 - h[i] * 60 - v[i] * 2.6) * dt / 2 } for (let i = 0; i < n; i++) h[i] = Math.max(-.02, Math.min(.35, h[i] + v[i] * dt / 2)) }
  }
  placer(z: (x: number, y: number) => number) {
    const { O } = this; this.pts.forEach((p, i) => { O.position.set(p.x, p.y, z(p.x, p.y) + Math.max(0, this.h[i])); O.rotation.set(0, 0, p.a + .10); O.updateMatrix(); this.mesh.setMatrixAt(i, O.matrix) }); this.mesh.instanceMatrix.needsUpdate = true
  }
}

export class Portefeuille {
  groupe = new THREE.Group(); rabat = new THREE.Group(); dos = new THREE.Group()
  presse = { value: new THREE.Vector4(L / 2, 0, 0, 0) }; courbe = { value: 0 }
  coutures: Couture[] = []; bouton = new THREE.Group(); cartes: { m: THREE.Mesh; y0: number }[] = []
  portail = { tDedans: { value: null as THREE.Texture | null }, uEcran: { value: new THREE.Vector2(1, 1) }, uPortail: { value: 0 }, tFace: { value: null as THREE.Texture | null }, uLueur: { value: 0 } }
  course: { value: number }; reflet = { value: 0 }
  private tranche: THREE.Mesh; private languette: THREE.Mesh; private cLang: Couture; private rapport = { ouvert: -1, lang: -1 }
  constructor(r: THREE.WebGLRenderer, env: THREE.Texture, fin: boolean, logo: HTMLImageElement) {
    const { cuir, fil, lueurFil } = matieres(r, env, fin ? 1024 : 512), nx = fin ? 96 : 56, ny = fin ? 76 : 44
    const ombre = <T extends THREE.Object3D>(o: T) => { o.traverse(e => { e.castShadow = e.receiveShadow = true }); return o }
    this.groupe.add(this.dos, this.rabat); this.course = lueurFil

    // Dorure du rabat : le logo et le mot « Portfolio »
    const c = document.createElement('canvas'); c.width = fin ? 2048 : 1024; c.height = Math.round(c.width * H / L); const x = c.getContext('2d')!, u = c.width / L
    x.drawImage(logo, (L - 2.75) * u, (H - 2.36) * u, 1.75 * u, 1.75 * 70 / 103 * u); x.fillStyle = '#F4F4EE'; x.font = `700 ${1.62 * u}px 'Instrument Sans'`; x.letterSpacing = `${-.05 * u}px`; x.fillText('Portfolio', .92 * u, (H - 1.18) * u)
    const decor = new THREE.CanvasTexture(c); decor.colorSpace = THREE.SRGBColorSpace; decor.anisotropy = 8; decor.premultiplyAlpha = true

    const gp = piece(L, H, EP, .62, .42, nx, ny)
    const devant = ombre(new THREE.Mesh(gp, cuir({}, { uPresse: this.presse, uCourbe: this.courbe, decor }))); devant.position.z = ECART / 2; this.rabat.add(devant)
    const arriere = ombre(new THREE.Mesh(gp, cuir())); arriere.position.z = -ECART / 2; this.dos.add(arriere)
    const cRabat = new Couture(chemin(L, H, .62, .42, .38), fil); this.rabat.add(cRabat.mesh); this.coutures.push(cRabat)
    const cDos = new Couture(chemin(L, H, .62, .42, .38), fil); this.dos.add(cDos.mesh); cDos.placer(() => -ECART / 2 + EP / 2 - .012); this.coutures.push(cDos)
    const cDedans = new Couture(chemin(L, H, .62, .42, .38), fil); this.rabat.add(cDedans.mesh); cDedans.placer(() => ECART / 2 - EP / 2 + .012)

    // Tranche : l'arc de cuir qui relie les deux côtés
    const gt = new THREE.PlaneGeometry(1, 1, 24, 16); this.tranche = ombre(new THREE.Mesh(gt, cuir({ normalScale: new THREE.Vector2(.4, .4) }))); this.tranche.frustumCulled = false; this.groupe.add(this.tranche)

    // Languette et bouton-pression
    const gl = piece(4.45, 1.72, .15, .84, .24, 70, 26, 0); this.languette = ombre(new THREE.Mesh(gl, cuir({ color: '#1b1b20' }))); this.languette.frustumCulled = false; gl.userData.repos = gl.attributes.position.array.slice(); this.dos.add(this.languette)
    this.cLang = new Couture(chemin(4.45, 1.72, .84, .24, .33).filter(p => p.x > .5), fil, .22, .034); this.dos.add(this.cLang.mesh)
    const metal = new THREE.MeshPhysicalMaterial({ color: '#FFC400', metalness: .75, roughness: .2, envMap: env, envMapIntensity: 1.35, clearcoat: 1, clearcoatRoughness: .08 })
    const profil = new THREE.SplineCurve([[0, .2], [.12, .195], [.24, .15], [.31, .075], [.33, .02], [.37, .035], [.41, .02], [.42, -.03]].map(p => new THREE.Vector2(p[0], p[1])))
    const gb = new THREE.LatheGeometry(profil.getPoints(40).reverse(), 48); gb.rotateX(Math.PI / 2); const tete = ombre(new THREE.Mesh(gb, metal)); this.bouton.add(tete); this.dos.add(this.bouton)
    const femelle = new THREE.Mesh(new THREE.TorusGeometry(.2, .07, 12, 36), metal); femelle.position.set(L - 1.16, 0, ECART / 2 + EP / 2); this.rabat.add(femelle)

    // Poches et cartes : quatre de chaque côté
    const formes = NIVEAUX.map((n, k) => { const h = k ? Math.min(CH, n + 1.02 + H / 2 - .3) : CH, g = piece(CL, h, .045, .36, 0, 40, 30, 0), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / CL, 1 - (h / 2 - p.getY(i)) / CH); g.translate(0, (CH - h) / 2, 0); return g })
    const contenu = (cote: THREE.Group, z0: number, sens: number, debut: number) => {
      const g = new THREE.Group(); g.position.set(sens > 0 ? 0 : L, 0, z0); if (sens < 0) g.rotation.y = Math.PI; cote.add(g)
      NIVEAUX.forEach((y, k) => {
        const carte = CARTES[debut + k], face = this.dessinerCarte(carte, logo, debut + k, fin), z = EP / 2 + .05 + k * .085
        const mat = debut + k === 0 ? (this.portail.tFace.value = face, this.matPortail(this.portail)) : this.matCarte(face, env)
        const m = ombre(new THREE.Mesh(formes[k], mat)); m.position.set((L - CL) / 2, y - CH / 2 + 1.02, z); g.add(m); this.cartes.push({ m, y0: m.position.y })
        const haut = y + .02, bas = -H / 2 + .2, gs = piece(L - .5, haut - bas, .07, .26, .2, fin ? 60 : 36, fin ? 44 : 26, .006)
        const poche = ombre(new THREE.Mesh(gs, cuir({ color: '#1a1a1f' }))); poche.position.set(.25, (haut + bas) / 2, z + .045); g.add(poche)
        const pts = chemin(L - .5, haut - bas, .26, .17, .3).filter(p => Math.abs(p.y - (haut - bas) / 2 + .17) < .02)
        const cs = new Couture(pts, fil, .2, .03); cs.placer(() => .035); poche.add(cs.mesh)
      })
    }
    contenu(this.dos, -ECART / 2, 1, 0); contenu(this.rabat, ECART / 2, -1, 4)
    this.regler(0, 0, 0)
  }

  dessinerCarte(d: (typeof CARTES)[number], logo: HTMLImageElement, i: number, fin: boolean) {
    const c = document.createElement('canvas'); c.width = fin ? 1024 : 640; c.height = Math.round(c.width * CH / CL); const x = c.getContext('2d')!, k = c.width / 1024
    x.fillStyle = d.fond; x.fillRect(0, 0, c.width, c.height); x.fillStyle = d.encre; x.scale(k, k); x.font = "800 74px 'Anybody'"; x.textBaseline = 'middle'; x.fillText(d.nom, 52, 66)
    if (i === 7) x.drawImage(logo, 880, 32, 96, 96 * 70 / 103)
    else { x.save(); x.translate(904, 24); x.scale(.42, .42); dessin(x, i, d.encre); x.restore(); x.save(); x.globalAlpha = .16; x.translate(560, 150); x.scale(2.5, 2.5); dessin(x, i, d.encre); x.restore() }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t
  }

  // Carte vernie : un reflet la balaie en diagonale quand elle bouge
  private matCarte(face: THREE.Texture, env: THREE.Texture) {
    const m = new THREE.MeshPhysicalMaterial({ map: face, roughness: .5, envMap: env, envMapIntensity: .4, clearcoat: .6, clearcoatRoughness: .22 })
    m.onBeforeCompile = s => { s.uniforms.uReflet = this.reflet; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vC;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vC = uv;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vC; uniform float uReflet;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n float dg = vC.x + vC.y * .45 - uReflet * 2.2 + .5; vec3 iris = .5 + .5 * cos(6.283 * (dg * 1.6 + vec3(0., .33, .67))); totalEmissiveRadiance += (iris * .6 + .4) * exp(-dg * dg * 60.) * .30 + diffuseColor.rgb * .20;`) }
    m.customProgramCacheKey = () => 'carte'; return m
  }

  /** Une carte dressée dans un monde : on passe à travers pour entrer dans le suivant */
  porte(i: number, logo: HTMLImageElement, fin: boolean) {
    const u = { ...this.portail, uPortail: { value: 0 }, tFace: { value: this.dessinerCarte(CARTES[i], logo, i, fin) as THREE.Texture | null }, tDedans: { value: null as THREE.Texture | null } }, g = piece(CL, CH, .045, .36, 0, 40, 30, 0), p = g.attributes.position, uv = g.attributes.uv
    for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / CL, 1 - (CH / 2 - p.getY(k)) / CH); g.translate(-CL / 2, 0, 0)
    const m = new THREE.Mesh(g, this.matPortail(u)); m.visible = false; return { m, u }
  }

  // La première carte devient une fenêtre : elle montre le monde du projet vu depuis la caméra
  private matPortail(u: Record<string, THREE.IUniform>) {
    return new THREE.ShaderMaterial({
      uniforms: u, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vec4 p = modelViewMatrix * vec4(position, 1.); vV = -p.xyz; vN = normalMatrix * normal; gl_Position = projectionMatrix * p; }',
      fragmentShader: /* glsl */ `varying vec2 vUv; varying vec3 vN, vV; uniform sampler2D tDedans, tFace; uniform vec2 uEcran; uniform float uPortail, uLueur;
        void main(){ vec3 c = texture2D(tFace, vUv).rgb; 
          float ouvre = smoothstep(0., .25, uPortail * 1.3 - length((vUv - .5) * vec2(1., .7)) * .9); vec3 d = texture2D(tDedans, gl_FragCoord.xy / uEcran).rgb;
          c = mix(c, d, ouvre);
          float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), 3.); c += f * .2 * (1. - ouvre); gl_FragColor = vec4(c, 1.); }`,
    })
  }

  /** ouvert : 0 à 1 ; lang : 0 fermée, 1 déroulée ; sortie : la première carte monte */
  regler(ouvert: number, lang: number, sortie: number) {
    const th = ouvert * Math.PI * .955, R = ECART / 2; this.rabat.rotation.y = -th; this.courbe.value = 0
    if (Math.abs(ouvert - this.rapport.ouvert) > 1e-4) {
      const p = this.tranche.geometry.attributes.position, uv = this.tranche.geometry.attributes.uv, e = Math.PI - th
      for (let j = 0; j <= 16; j++) for (let i = 0; i <= 24; i++) { const n = j * 25 + i, t = Math.min(1, Math.max(0, (i - 4) / 16)), a = -Math.PI / 2 - t * e, y = (.5 - j / 16) * (H - .22), q = R + .03 + EP * .3 * Math.sin(t * Math.PI) * Math.min(1, e), d0 = Math.max(0, 4 - i) * .2, d1 = Math.max(0, i - 20) * .2; p.setXYZ(n, Math.cos(a) * q + d0 + d1 * Math.cos(th), y, Math.sin(a) * q + d1 * Math.sin(th)); uv.setXY(n, i / 24 * .5, y / 3.4) }
      p.needsUpdate = uv.needsUpdate = true; this.tranche.geometry.computeVertexNormals(); this.rapport.ouvert = ouvert
      const n0 = this.tranche.geometry.attributes.normal; n0.needsUpdate = true
    }
    if (Math.abs(lang - this.rapport.lang) > 1e-4) {
      const g = this.languette.geometry, p = g.attributes.position, q = g.userData.repos as Float32Array
      for (let i = 0; i < p.count; i++) { const [px, pz, a] = this.enrouler(q[i * 3], q[i * 3 + 2], lang); p.setXYZ(i, px, q[i * 3 + 1], pz); void a }
      p.needsUpdate = true; g.computeVertexNormals(); this.rapport.lang = lang
      const O = new THREE.Object3D(); this.cLang.pts.forEach((s, i) => { const [px, pz, a] = this.enrouler(s.x, .068, lang); O.position.set(px, s.y, pz); O.rotation.set(0, -a, 0); O.rotateZ(s.a + .1); O.updateMatrix(); this.cLang.mesh.setMatrixAt(i, O.matrix) }); this.cLang.mesh.instanceMatrix.needsUpdate = true
      const [bx, bz, a] = this.enrouler(3.62, .06, lang); this.bouton.position.set(bx, 0, bz); this.bouton.rotation.y = Math.PI - a
    }
    this.cartes.forEach((c, i) => { const e = lisse(.35 + (i % 4) * .06, .85 + (i % 4) * .05, ouvert); const g = i > 3 ? 7 - i : i, j = Math.min(1, Math.max(0, (ouvert - .42 - g * .045) / .42)); c.m.position.y = c.y0 - (i % 4 === 3 ? .3 : .75) * (1 - e) + Math.sin(j * Math.PI) ** 2 * (2.5 - (i % 4) * .35); c.m.rotation.z = Math.sin(j * Math.PI) * (i % 2 ? .07 : -.07) })
    const c = this.cartes[0], h = lisse(0, .72, sortie), av = lisse(.45, 1, sortie), z0 = EP / 2 + .05
    c.m.position.y += (PORTE.y - c.y0) * h; c.m.position.z = z0 + (PORTE.z + ECART / 2 - z0) * av; c.m.rotation.x = Math.sin(h * Math.PI) * -.12
  }

  // La languette part du dos, contourne le bord et se pose sur le devant
  private enrouler(s: number, z: number, lang: number): [number, number, number] {
    const r = ECART / 2 + EP / 2 + .1, lc = Math.PI * r, b = Math.PI * (1 - lang) + .22 * lang, R = lc / b, s0 = s - .55
    if (s0 < 0) return [L - .32 + s0, -r - z, 0]
    const a = Math.min(s0, lc) / R; let x = R * Math.sin(a), y = R * (1 - Math.cos(a)); if (s0 > lc) { x += Math.cos(b) * (s0 - lc); y += Math.sin(b) * (s0 - lc) }
    return [L - .32 + x + Math.sin(a) * z, -r + y - Math.cos(a) * z, a]
  }

  animer(dt: number) {
    const c = this.coutures[0]; c.pas(dt); const p = this.presse.value, k = this.courbe.value
    c.placer((x, y) => ECART / 2 + EP / 2 - .012 + k * x * x / (L * L) - p.z * Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / 1.7))
  }
}
