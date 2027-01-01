import * as THREE from 'three'
import { Passe } from './passe'

export const L = 10.6, H = 8.2, EP = .17, ECART = 1.05 // largeur, hauteur, épaisseur d'un rabat, espace entre les deux

/** Grain du cuir : des cellules irrégulières séparées par de fins plis, en tuile sans raccord */
export function grainDeCuir(r: THREE.WebGLRenderer, taille: number) {
  const cible = new THREE.WebGLRenderTarget(taille, taille, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false, anisotropy: 8 })
  const relief = new THREE.WebGLRenderTarget(taille, taille, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, depthBuffer: false })
  new Passe(/* glsl */ `
    varying vec2 vUv;
    vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
    vec2 cell(vec2 uv, float n){ vec2 p = uv * n, g = floor(p), f = fract(p); float a = 9., b = 9.;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 o = vec2(x, y); vec2 q = o + h2(mod(g + o, n)) * .9 - f; float d = dot(q, q); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return vec2(sqrt(a), sqrt(b)); }
    float haut(vec2 uv){ vec2 w = uv + .006 * vec2(sin(uv.y * 25.13), cos(uv.x * 25.13)); vec2 a = cell(w, 36.), b = cell(w + .37, 83.);
      return .72 * smoothstep(0., .34, a.y - a.x) + .30 * smoothstep(0., .4, b.y - b.x) - .12 * a.x; }
    void main(){ gl_FragColor = vec4(haut(vUv)); }`).rendre(r, relief)
  new Passe(`varying vec2 vUv; uniform sampler2D t; void main(){ float e = 1. / ${taille.toFixed(1)}, h = texture2D(t, vUv).r; vec3 n = normalize(vec3(h - texture2D(t, vUv + vec2(e, 0.)).r, h - texture2D(t, vUv + vec2(0., e)).r, .16 * ${(1024 / taille).toFixed(2)})); gl_FragColor = vec4(n * .5 + .5, h); }`, { t: { value: relief.texture } }).rendre(r, cible); relief.dispose()
  r.setRenderTarget(null); return cible.texture
}

const arrondi = (x: number, y: number, l: number, h: number, r: number) => { const qx = Math.abs(x) - l + r, qy = Math.abs(y) - h + r; return -(Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r) }

/** Un morceau de cuir rembourré : bord arrondi, sillon de couture, légères bosses. Origine : milieu du bord gauche. */
export function piece(l: number, h: number, ep: number, rayon: number, sillon: number, nx = 90, ny = 72, vie = .02): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], bord = ep * .62
  // davantage de points près des bords
  const serre = (t: number) => { const s = t * 2 - 1; return Math.sign(s) * (1 - Math.pow(1 - Math.abs(s), 1.7)) }
  for (const face of [1, -1]) {
    const b = pos.length / 3
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      let x = serre(i / nx) * l / 2, y = serre(j / ny) * h / 2
      const cx = Math.abs(x) - (l / 2 - rayon), cy = Math.abs(y) - (h / 2 - rayon)
      if (cx > 0 && cy > 0) { const m = Math.max(cx, cy), k = m / Math.hypot(cx, cy); x = Math.sign(x) * (l / 2 - rayon + cx * k); y = Math.sign(y) * (h / 2 - rayon + cy * k) }
      const s = Math.max(0, arrondi(x, y, l / 2, h / 2, rayon)), u = Math.min(1, s / bord)
      let z = ep / 2 * Math.sqrt(Math.max(0, 1 - (1 - u) ** 2))
      if (sillon) z -= .045 * Math.exp(-(((s - sillon) / .085) ** 2))
      z += u * vie * (Math.sin(x * 1.3 + y * .7) + Math.sin(y * 1.9 - x * .8 + 2)) * Math.min(1, s)
      pos.push(x + l / 2, y, z * face); uv.push((x + l / 2) / 3.4, y / 3.4)
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i, d = a + nx + 1; face > 0 ? idx.push(a, a + 1, d, a + 1, d + 1, d) : idx.push(a, d, a + 1, a + 1, d, d + 1) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g
}

/** Points réguliers le long d'un rectangle arrondi : l'emplacement des points de couture */
export function chemin(l: number, h: number, r: number, retrait: number, pas: number): { x: number; y: number; a: number }[] {
  const w = l - 2 * retrait, k = h - 2 * retrait, q = Math.max(.02, r - retrait * .6), arc = Math.PI / 2 * q, P = 2 * (w - 2 * q) + 2 * (k - 2 * q) + 4 * arc, n = Math.round(P / pas), out: { x: number; y: number; a: number }[] = []
  for (let i = 0; i < n; i++) {
    let s = i / n * P, x = 0, y = 0, a = 0
    const c: [number, number, number, number, number][] = [[-w / 2 + q, k / 2, 0, w - 2 * q, 0], [w / 2 - q, k / 2 - q, 1, arc, Math.PI / 2], [w / 2, k / 2 - q, 0, k - 2 * q, -Math.PI / 2], [w / 2 - q, -k / 2 + q, 1, arc, 0], [w / 2 - q, -k / 2, 0, w - 2 * q, Math.PI], [-w / 2 + q, -k / 2 + q, 1, arc, -Math.PI / 2], [-w / 2, -k / 2 + q, 0, k - 2 * q, Math.PI / 2], [-w / 2 + q, k / 2 - q, 1, arc, Math.PI]]
    for (const [cx, cy, t, len, d] of c) { if (s > len) { s -= len; continue } if (t) { const f = d - s / q; x = cx + Math.cos(f) * q; y = cy + Math.sin(f) * q; a = f - Math.PI / 2 } else { x = cx + Math.cos(d) * s; y = cy + Math.sin(d) * s; a = d } break }
    out.push({ x: x + l / 2, y, a })
  }
  return out
}

export function matieres(r: THREE.WebGLRenderer, env: THREE.Texture, taille: number) {
  const grain = grainDeCuir(r, taille)
  const cuir = (o: Partial<THREE.MeshPhysicalMaterialParameters> = {}, plie?: { uPresse: THREE.IUniform; uCourbe: THREE.IUniform; decor?: THREE.Texture }) => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#101014', roughness: .46, metalness: 0, normalMap: grain, normalScale: new THREE.Vector2(.5, .5), envMap: env, envMapIntensity: 1.0, clearcoat: .38, clearcoatRoughness: .34, sheen: .25, sheenColor: new THREE.Color('#8f98c8'), sheenRoughness: .6, side: THREE.DoubleSide, ...o })
    if (plie) {
      m.onBeforeCompile = s => {
        s.uniforms.uPresse = plie.uPresse; s.uniforms.uCourbe = plie.uCourbe; s.uniforms.tDecor = { value: plie.decor ?? null }
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec4 uPresse; uniform float uCourbe; varying vec3 vL;')
          .replace('#include <beginnormal_vertex>', /* glsl */ `#include <beginnormal_vertex>
            vL = position; vec2 dp = position.xy - uPresse.xy; float gp = uPresse.z * exp(-dot(dp, dp) / 1.7) * step(0., position.z); float cb = uCourbe * 2. * position.x / ${(L * L).toFixed(2)};
            objectNormal = normalize(objectNormal + vec3(-dp.x * gp * 1.18 - cb, -dp.y * gp * 1.18, 0.) * objectNormal.z);`)
          .replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed.z += uCourbe * position.x * position.x / ${(L * L).toFixed(2)} - gp;`)
        if (plie.decor) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL; uniform sampler2D tDecor; float encre;')
          .replace('#include <color_fragment>', `#include <color_fragment>\n vec4 dc = texture2D(tDecor, vec2(vL.x / ${L.toFixed(2)}, vL.y / ${H.toFixed(2)} + .5)); encre = dc.a * step(0., vL.z); diffuseColor.rgb = mix(diffuseColor.rgb, dc.rgb / max(dc.a, .001), encre);`)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .30, encre);')
      }
      m.customProgramCacheKey = () => 'cuir' + !!plie.decor
    }
    return m
  }
  const fil = new THREE.MeshPhysicalMaterial({ color: '#FFC814', roughness: .55, envMap: env, envMapIntensity: .9, sheen: .6, sheenColor: new THREE.Color('#fff0a0') })
  const lueurFil = { value: -1 }
  fil.onBeforeCompile = s => {
    s.uniforms.uCourse = lueurFil
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vF; varying float vI;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vF = position; vI = float(gl_InstanceID) / 94.;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vF; varying float vI; uniform float uCourse;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n float co = fract(vI - uCourse + .5) - .5; totalEmissiveRadiance += vec3(1., .55, .08) * (uCourse < 0. ? 0. : exp(-co * co * 160.) * 5. + .25);`).replace('#include <color_fragment>', `#include <color_fragment>
      float tors = sin(vF.x * 62. + atan(vF.z, vF.y) * 2.); diffuseColor.rgb *= .74 + .26 * smoothstep(-.9, .3, tors);`)
  }
  return { cuir, fil, grain, lueurFil }
}

/** Studio photo : de grandes sources douces, pour les reflets du cuir et du métal */
export function studio(r: THREE.WebGLRenderer) {
  const s = new THREE.Scene(), p = new THREE.PMREMGenerator(r)
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.MeshBasicMaterial({ color: '#7f8794', side: THREE.BackSide })))
  const boite = (c: string, k: number, x: number, y: number, z: number, l: number, h: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m) }
  boite('#ffffff', 9, -9, 17, 12, 22, 9); boite('#fff2dc', 7, 24, 4, 9, 4, 26); boite('#dfe8ff', 4, -26, 2, 4, 6, 24); boite('#ff7a6a', 3, 12, -16, 8, 20, 6); boite('#ffffff', 5, 0, 8, -26, 30, 8); boite('#20222a', 1, 0, -20, 0, 60, 60)
  const t = p.fromScene(s, .03).texture; p.dispose(); return t
}
