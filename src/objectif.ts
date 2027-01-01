import * as THREE from 'three'
import { Passe } from './passe'

/** Halo : ce qui est très lumineux déborde, à trois tailles différentes */
class Halo {
  t: [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget][]
  extrait = new Passe(`varying vec2 vUv; uniform sampler2D t; uniform vec2 p; uniform float seuil; void main(){ vec3 c = vec3(0.); for (int x = 0; x < 2; x++) for (int y = 0; y < 2; y++) c += min(texture2D(t, vUv + (vec2(x, y) - .5) * p).rgb, vec3(6.)); c *= .25; float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(seuil, seuil + .55, m), 1.); }`, { t: { value: null }, p: { value: new THREE.Vector2() }, seuil: { value: 1 } })
  flou = new Passe(`varying vec2 vUv; uniform sampler2D t; uniform vec2 p; void main(){ vec3 c = texture2D(t, vUv).rgb * .227; c += (texture2D(t, vUv + p * 1.385).rgb + texture2D(t, vUv - p * 1.385).rgb) * .316; c += (texture2D(t, vUv + p * 3.231).rgb + texture2D(t, vUv - p * 3.231).rgb) * .0703; gl_FragColor = vec4(c, 1.); }`, { t: { value: null }, p: { value: new THREE.Vector2() } })
  constructor() { const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.t = [0, 1, 2].map(() => [new THREE.WebGLRenderTarget(4, 4, o), new THREE.WebGLRenderTarget(4, 4, o)]) }
  tailler(l: number, h: number) { this.t.forEach(([a, b], i) => { const d = 4 << i; a.setSize(Math.max(2, l / d | 0), Math.max(2, h / d | 0)); b.setSize(a.width, a.height) }) }
  rendre(r: THREE.WebGLRenderer, source: THREE.Texture, l: number, h: number, seuil: number) {
    const e = this.extrait.mat.uniforms, f = this.flou.mat.uniforms; e.t.value = source; e.p.value.set(2 / l, 2 / h); e.seuil.value = seuil; this.extrait.rendre(r, this.t[0][0])
    this.t.forEach(([a, b], i) => { f.t.value = i ? this.t[i - 1][0].texture : a.texture; f.p.value.set(1 / a.width, 0); this.flou.rendre(r, b); f.t.value = b.texture; f.p.value.set(0, 1 / a.height); this.flou.rendre(r, a) })
  }
}

/** Dernière étape : on choisit le monde, on pose le titre, on règle les couleurs */
export class Objectif {
  halo = new Halo()
  u = { tImage: { value: null as THREE.Texture | null }, h0: { value: this.halo.t[0][0].texture }, h1: { value: this.halo.t[1][0].texture }, h2: { value: this.halo.t[2][0].texture }, tTitre: { value: null as THREE.Texture | null }, uTitre: { value: new THREE.Vector4(0, 0, 1, 1) }, uTitreA: { value: 0 }, uDedans: { value: 0 }, uVoile: { value: new THREE.Vector4(0, 1, 0, 0) }, uFlash: { value: 0 }, uVitesse: { value: 0 }, uHalo: { value: 1 }, uTeinte: { value: new THREE.Color(.035, .02, .2) } }
  passe = new Passe(/* glsl */ `
    varying vec2 vUv; uniform sampler2D tImage, h0, h1, h2, tTitre; uniform vec4 uTitre, uVoile; uniform vec3 uTeinte; uniform float uTitreA, uDedans, uFlash, uVitesse, uHalo;
    vec3 neutre(vec3 c){ float x = min(c.r, min(c.g, c.b)); float o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)); const float s = .76; if (p < s) return c; float d = 1. - s; float n = 1. - d * d / (p + d - s); c *= n / p; return mix(c, vec3(n), 1. - 1. / (.15 * (p - n) + 1.)); }
    float bruit(){ return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); }
    void main(){
      vec4 a = texture2D(tImage, vUv); vec3 c = a.rgb;
      if (uVitesse > .004) { vec2 v = (vUv - .5) * uVitesse; vec3 s = vec3(0.); float j = bruit(); for (int i = 0; i < 9; i++){ float k = (float(i) + j) / 9.; s += vec3(texture2D(tImage, vUv - v * k * 1.12).r, texture2D(tImage, vUv - v * k).g, texture2D(tImage, vUv - v * k * .88).b); } c = s / 9.; }
      c += (texture2D(h0, vUv).rgb * .34 + texture2D(h1, vUv).rgb * .30 + texture2D(h2, vUv).rgb * .34) * uHalo;
      if (uDedans > .5) { float v = uVoile.x * mix(smoothstep(uVoile.y, .0, vUv.x), max(smoothstep(uVoile.z, 1., vUv.y), .92 * smoothstep(.36, .10, vUv.y)), uVoile.w); v = max(v, .62 * smoothstep(.88, .97, vUv.y)); c = mix(c, uTeinte, v); c *= 1. - .25 * smoothstep(.5, 1., length(vUv - .5) * 1.25); }
      c += uFlash * vec3(.62, .5, 1.);
      c = neutre(c);
      if (uTitreA > .001) { vec2 t = (vUv - uTitre.xy) / uTitre.zw; if (t.x > 0. && t.x < 1. && t.y > 0. && t.y < 1.) { float k = texture2D(tTitre, t).r * uTitreA; c = mix(c, mix(vec3(.0065, .0065, .012), vec3(.96), smoothstep(.2, .8, a.a)), k); } }
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
      // un demi-niveau de bruit : évite les bandes dans les dégradés
      gl_FragColor.rgb += (bruit() - .5) / 255.;
    }`, this.u)
}
