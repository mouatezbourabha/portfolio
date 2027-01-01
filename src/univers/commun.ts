import * as THREE from 'three'

export const alea = (n: number) => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s) }
export const lisse = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const BRUIT = /* glsl */ `float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float br(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`

export interface Contexte { rayon: THREE.Raycaster | null; appuye: boolean; vx: number }
export interface Outils { env: THREE.Texture; fin: boolean; son: { note(f: number, g?: number, l?: number): void; pression(): void; carte(): void } }

/** Un projet = un monde. Son centre est toujours au même endroit par rapport à sa porte d'entrée. */
export abstract class Univers {
  scene = new THREE.Scene(); centre = new THREE.Group(); t = 0; u = { uT: { value: 0 } }; dire: (texte: string) => void = () => {}
  abstract voile: THREE.Color
  protected O = new THREE.Object3D()
  constructor(public entree: THREE.Vector3, protected o: Outils) { this.centre.position.copy(entree).add(new THREE.Vector3(.9, 0, -19)); this.scene.add(this.centre) }
  taille = [1, .6]; decale = .9
  cadrer(portrait: boolean) { this.centre.scale.setScalar(this.taille[+portrait]); this.centre.position.x = this.entree.x + (portrait ? -.12 : this.decale) }
  animer(dt: number, c: Contexte) { this.t += dt; this.u.uT.value = this.t; this.pas(dt, c) }
  protected abstract pas(dt: number, c: Contexte): void
  clic(_r: THREE.Raycaster): boolean { return false }
  tirer(_dx: number) {}
  agir() {}
  regler(_v: number) {}

  /** Ciel : trois couleurs, une grande lueur derrière le sujet, des nappes de brume */
  protected ciel(bas: string, milieu: string, haut: string, lueur: string, force = 1, extra: Record<string, THREE.IUniform> = {}, code = '') {
    const c = (h: string) => ({ value: new THREE.Color(h) })
    const m = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: { ...this.u, a: c(bas), b: c(milieu), c: c(haut), l: c(lueur), uC: { value: this.centre.position }, ...extra },
      vertexShader: 'varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 vP; uniform float uT; uniform vec3 a, b, c, l, uC; ${Object.entries(extra).map(([k, v]) => `uniform ${typeof v.value === 'number' ? 'float' : 'vec3'} ${k};`).join(' ')} ${BRUIT}
        void main(){ vec3 d = normalize(vP - cameraPosition); vec3 k = mix(b, a, smoothstep(.05, -.42, d.y)); k = mix(k, c, smoothstep(.0, .5, d.y));
          float s = max(dot(d, normalize(uC - cameraPosition)), 0.); k += l * (pow(s, 9.) * .55 + pow(s, 50.) * .35) * ${force.toFixed(2)};
          float n = br(vec3(d.xy * 3.2, uT * .05)) * .6 + br(vec3(d.xy * 7. + 3., uT * .07)) * .4; k *= .86 + n * .28; ${code} gl_FragColor = vec4(k, 1.); }`,
    })); m.position.copy(this.entree); m.renderOrder = -10; this.scene.add(m); return m
  }
  protected lumieres(cle: string, ciel: string, sol: string, force = 2.6, ambiance = 1.1) {
    const d = new THREE.DirectionalLight(cle, force); d.position.copy(this.centre.position).add(new THREE.Vector3(-6, 10, 11)); d.target = this.centre; this.scene.add(d, new THREE.HemisphereLight(ciel, sol, ambiance)); return d
  }
  /** Texte net dans la scène, toujours face à la caméra */
  protected etiquette(texte: string, taille = .5, fond = '#FFFFFF', encre = '#15151B') {
    const c = document.createElement('canvas'), x = c.getContext('2d')!, f = "700 64px 'Instrument Sans'"; x.font = f; const l = Math.ceil(x.measureText(texte).width) + 72; c.width = l; c.height = 112; x.font = f; x.fillStyle = fond; x.beginPath(); x.roundRect(0, 0, l, 112, 56); x.fill(); x.fillStyle = encre; x.textBaseline = 'middle'; x.fillText(texte, 36, 60)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: false })); s.renderOrder = 5; s.scale.set(taille * l / 112, taille, 1); s.userData.base = s.scale.clone(); return s
  }
}
