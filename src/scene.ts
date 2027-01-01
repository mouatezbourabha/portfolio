import * as THREE from 'three'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type Lenis from 'lenis'
import { ECART, EP, H as HP, L as LP, studio } from './cuir'
import { MondeLune, nomPhase } from './lune'
import { Objectif } from './objectif'
import { Portefeuille, PORTE } from './portefeuille'
import { Son } from './son'
import { ascendante, descendante, titres } from './titre-traces'
import { Cadran } from './univers/cadran'
import { Memoire } from './univers/cerveau'
import type { Contexte, Univers } from './univers/commun'
import { Courbe } from './univers/courbe'
import { Impact } from './univers/impact'
import { Meches } from './univers/meches'
import { Trace } from './univers/trace'

const NUIT = new THREE.Color(.035, .02, .2)

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!
const borne = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const doux = (a: number, b: number, x: number) => { const t = borne((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const ETROIT = '(max-width: 760px), (max-aspect-ratio: 9/10)', SOL = -HP / 2 - .02

export async function lancer(lenis: Lenis) {
  const racine = document.documentElement, toile = $<HTMLCanvasElement>('canvas'), tactile = matchMedia('(pointer: coarse)').matches, leger = tactile || Math.min(innerWidth, innerHeight) < 620
  let dprMax = leger ? 1.75 : 1.6, echant = 4
  const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false })
  rendu.toneMapping = THREE.NoToneMapping; rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap; rendu.setClearColor(0x000000, 0)
  toile.addEventListener('webglcontextlost', e => { e.preventDefault(); racine.classList.remove('vivant', 'titre-scene') }); toile.addEventListener('webglcontextrestored', () => racine.classList.add('vivant', 'titre-scene'))
  await Promise.all([document.fonts.load("800 40px 'Anybody'"), document.fonts.load("700 40px 'Instrument Sans'")])
  const logo = new Image(); logo.src = '/logo-mb.svg'; logo.width = 1030; logo.height = 700; await logo.decode()

  // ---------- Dehors : le studio et le portefeuille ----------
  const dehors = new THREE.Scene(), env = studio(rendu), pf = new Portefeuille(rendu, env, !leger, logo), lune = new MondeLune(rendu, env, !leger), obj = new Objectif(), son = new Son(); dehors.add(pf.groupe)
  const cle = new THREE.DirectionalLight('#fff4e2', 2.5); cle.position.set(-9, 17, 21); cle.target.position.set(3, 0, 0); cle.castShadow = true; cle.shadow.mapSize.setScalar(leger ? 1024 : 2048); { const o = cle.shadow.camera; o.left = -17; o.right = 17; o.top = 14; o.bottom = -13; o.near = 4; o.far = 52 } cle.shadow.normalBias = .03; cle.shadow.bias = -.0004; cle.shadow.radius = 5
  const bord = new THREE.DirectionalLight('#9fb4ff', 1.3); bord.position.set(18, 6, -9); dehors.add(cle, cle.target, bord, new THREE.HemisphereLight('#ffffff', '#b9b4ae', .9))
  // Une lampe suit la souris au ras du cuir, une autre s'allume à l'intérieur
  const lampe = new THREE.PointLight('#ffd9a0', 0, 15, 1.6), coeur = new THREE.PointLight('#ffb03a', 0, 22, 1.5); coeur.position.set(4.6, -2.6, 2.4); dehors.add(lampe, coeur)
  const uFond = { uNuit: { value: 0 }, uEcran: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 }, uSouris: { value: new THREE.Vector2(.5, .5) }, uAsp: { value: 1.6 } }
  const FOND = /* glsl */ `uniform vec2 uEcran, uSouris; uniform float uT, uAsp, uNuit;
    vec3 fond(){ vec2 p = gl_FragCoord.xy / uEcran; vec2 q = vec2((p.x - .5) * uAsp, p.y - .5), m = (uSouris - .5) * .10; vec3 c = mix(mix(vec3(.70, .705, .69), vec3(.80, .81, .80), p.y), mix(vec3(.16, .055, .36), vec3(.045, .025, .20), p.y), uNuit);
      float w = max(uAsp, .8); float j = exp(-dot(q - vec2(.40 * w + .05 * sin(uT * .13), .34 + .05 * cos(uT * .17)) - m, q - vec2(.40 * w + .05 * sin(uT * .13), .34 + .05 * cos(uT * .17)) - m) * 5.);
      vec2 b = q - vec2(-.44 * w + .06 * cos(uT * .11), -.36 + .05 * sin(uT * .15)) + m; vec2 r = q - vec2(.47 * w + .05 * sin(uT * .19 + 2.), -.22 + .06 * sin(uT * .12)) - m * .6;
      c = mix(c, mix(vec3(1., .80, .09), vec3(.95, .36, .16), uNuit), j * mix(.80, .34, uNuit)); c = mix(c, vec3(.30, .38, 1.), exp(-dot(b, b) * 5.) * .62); c = mix(c, vec3(1., .26, .16), exp(-dot(r, r) * 7.) * .62); c = mix(c, vec3(1., .42, .20), exp(-dot(q * vec2(.8, 1.9) - vec2(0., -.30), q * vec2(.8, 1.9) - vec2(0., -.30)) * 5.) * .55 * uNuit); return c; }`
  const dome = new THREE.Mesh(new THREE.SphereGeometry(400, 16, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, blending: THREE.NoBlending, uniforms: uFond, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: FOND + 'void main(){ gl_FragColor = vec4(fond(), 0.); }' })); dome.renderOrder = -5; dome.frustumCulled = false; dehors.add(dome)
  // Le sol a exactement la couleur du fond : on ne voit que l'ombre
  const matSol = new THREE.ShadowMaterial(); matSol.transparent = false; matSol.blending = THREE.NoBlending; const uOmbre = { value: new THREE.Vector4() }
  matSol.onBeforeCompile = s => { Object.assign(s.uniforms, uFond, { uOmbre }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = (modelMatrix * vec4(position, 1.)).xyz;')
    s.fragmentShader = 'varying vec3 vW; uniform vec4 uOmbre;\n' + FOND + s.fragmentShader.replace(/gl_FragColor = [^;]+;/, `
      vec2 q = abs(vW.xz - uOmbre.xy) - uOmbre.zw; float d = length(max(q, 0.)); float ao = exp(-d * 1.7) * .55 + exp(-d * .42) * .22; float o = 1. - getShadowMask(); float loin = smoothstep(46., 14., length(vW.xz - uOmbre.xy)); vec3 c = fond(); c *= mix(vec3(1.), vec3(.40, .40, .47), clamp(o * .34 + ao, 0., 1.) * loin); gl_FragColor = vec4(c, 0.);`).replace('#include <colorspace_fragment>', '').replace('#include <tonemapping_fragment>', '').replace('#include <fog_fragment>', '') }
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), matSol); sol.rotation.x = -Math.PI / 2; sol.position.set(5, SOL, 0); sol.receiveShadow = true; dehors.add(sol)

  // Des paillettes d'or s'échappent quand il s'ouvre ; leur place ne dépend que de l'ouverture, donc tout est réversible
  const NP = leger ? 160 : 320, gp = new THREE.BufferGeometry(); { const p = new Float32Array(NP * 3), g = new Float32Array(NP * 3); for (let i = 0; i < NP; i++) { p.set([Math.random() * LP * .9, (Math.random() - .5) * HP * .8, 0], i * 3); g.set([(Math.random() - .5) * 19, 1 + Math.random() * 9, 1 + Math.random() * 11], i * 3) } gp.setAttribute('position', new THREE.BufferAttribute(p, 3)); gp.setAttribute('elan', new THREE.BufferAttribute(g, 3)) }
  const uOr = { uO: { value: 0 }, uT: uFond.uT, uH: { value: 900 } }, or = new THREE.Points(gp, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: uOr, vertexShader: 'attribute vec3 elan; uniform float uO, uT, uH; varying float vA; void main(){ float h = fract(elan.x * 7.3 + elan.y); float t = clamp(uO * 1.35 - h * .35, 0., 1.); float e = 1. - pow(1. - t, 2.4); vec3 p = position + elan * e + vec3(sin(uT * .6 + h * 20.), cos(uT * .5 + h * 30.) - t * t * 2.5, 0.) * .5 * e; vec4 c = modelViewMatrix * vec4(p, 1.); vA = smoothstep(0., .06, t) * (.6 + .4 * sin(uT * 3. + h * 50.)); gl_PointSize = uH * (.05 + h * .10) / max(-c.z, 1.); gl_Position = projectionMatrix * c; }', fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1., .66, .16) * 2.4, smoothstep(1., .3, d) * vA); }' })); or.frustumCulled = false; dehors.add(or)

  // ---------- La chaîne des mondes : 0 studio, 1 lune, 2 à 7 projets, 8 retour au studio ----------
  const PAS = 14, portes = [PORTE.clone(), PORTE.clone().add(new THREE.Vector3(0, .6, -12.5))]; while (portes.length < 8) portes.push(portes[portes.length - 1].clone().add(new THREE.Vector3(0, 0, -PAS)))
  const outils = { env, fin: !leger, son }, faire = [Impact, Trace, Cadran, Memoire, Courbe, Meches], faits: (Univers | undefined)[] = [], DITS = ['impact', 'trace', 'cadran', 'memoire', 'courbe', 'meches']
  const seuils = portes.slice(1).map((p, i) => { const q = pf.porte(i + 1, logo, !leger); q.m.position.copy(p); return q }) // seuils[i] se dresse dans le monde i + 1
  lune.scene.add(seuils[0].m)
  const univers = (i: number) => { let u = faits[i - 2]; if (!u) { u = faits[i - 2] = new faire[i - 2](portes[i - 1], outils); u.cadrer(portrait); u.scene.add(seuils[i - 1].m); const d = $('#dit-' + DITS[i - 2]); u.dire = t => { d.textContent = t } } return u }
  const sceneDe = (i: number) => i === 0 || i === 8 ? dehors : i === 1 ? lune.scene : univers(i).scene
  const camD = new THREE.PerspectiveCamera(), decalage = new THREE.Vector3(), camDe = (i: number) => i === 8 ? camD : cam

  const cam = new THREE.PerspectiveCamera(36, 1, .03, 900); let rtO!: THREE.WebGLRenderTarget, rtI!: THREE.WebGLRenderTarget, L = 1, H = 1, portrait = false

  // ---------- Titre ----------
  const ct = document.createElement('canvas'), texTitre = new THREE.CanvasTexture(ct); texTitre.generateMipmaps = false; texTitre.minFilter = THREE.LinearFilter; obj.u.tTitre.value = texTitre
  const h1 = $('h1'), spans = [...h1.querySelectorAll('span')]; let bt = { x: 0, y: 0, l: 1, h: 1 }
  const dessinerTitre = () => {
    const v = matchMedia(ETROIT).matches ? titres.etroit : titres.large, t = parseFloat(getComputedStyle(h1).fontSize), r = spans.map(s => s.getBoundingClientRect()), pr = Math.min(devicePixelRatio, 2), m = 8
    bt = { x: r[0].left - m, y: r[0].top + scrollY - m, l: v.haut.large * t + 2 * m, h: r[1].bottom - r[0].top + 2 * m }; ct.width = bt.l * pr; ct.height = bt.h * pr
    const c = ct.getContext('2d')!; c.fillStyle = '#000'; c.fillRect(0, 0, ct.width, ct.height); c.fillStyle = '#fff'
    ;[v.haut, v.bas].forEach((mot, i) => { const base = r[i].top - r[0].top + r[i].height / 2 + (ascendante - descendante) / 2 * t + m; c.setTransform(pr * t, 0, 0, pr * t, m * pr, base * pr); c.fill(new Path2D(mot.d)) })
    texTitre.dispose(); texTitre.needsUpdate = true
  }

  // ---------- Parcours, en hauteurs d'écran ----------
  const vue = { x: 0, y: 0, z: 0, cx: 0, cy: 0, cz: 0, dx: 0, dy: 0, lang: 0, ouvert: 0, sortie: 0, portail: 0, nuit: 0, voile: 0, phase: 1.05, porte: 0 }, depart = { ...vue }
  let tl: gsap.core.Timeline | undefined
  const parcours = () => {
    tl?.scrollTrigger?.kill(); tl?.kill(); const p = portrait, P = PORTE
    Object.assign(vue, depart, p ? { x: 10.4, y: -1.1, z: 27, cx: LP / 2, cy: 0, cz: 0, dx: -.02, dy: .022 } : { x: 14.5, y: -1.9, z: 19.5, cx: LP / 2, cy: .1, cz: 0, dx: -.17, dy: -.02 })
    const t = tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } }), v = (d: number, f: number, o: Partial<typeof vue>, ease = 'sine.inOut') => t.to(vue, { ...o, duration: f - d, ease }, d)
    v(.05, .5, { lang: 1 }, 'power1.inOut'); v(.38, 1.5, { ouvert: 1 }, 'sine.inOut')
    v(.4, 1.15, { nuit: 1 }, 'sine.inOut')
    v(0, .5, p ? { x: 8, z: 26, y: -.6 } : { x: 12.6, y: -1.5, z: 20, dx: -.1, dy: -.01 }, 'sine.in')
    v(.5, 1.5, p ? { x: LP / 2 - .6, y: .2, z: 27.5, dx: 0, dy: 0 } : { x: 1.2, y: .7, z: 25.5, cx: 0, cy: .1, dx: 0, dy: 0 }, 'sine.out')
    v(1.62, 2.2, p ? { x: 8.8, y: -1.6, z: 7.5, cx: 6.6, cy: .8 } : { x: 11.4, y: -2.6, z: 5.6, cx: 7.6, cy: .4 }, 'sine.inOut')
    v(1.85, 2.65, { sortie: 1 }, 'sine.inOut'); v(2.2, 2.72, { x: P.x, y: P.y + .1, z: P.z + (p ? 19 : 11.5), cx: P.x, cy: P.y, cz: P.z }, 'sine.inOut'); v(2.38, 2.75, { portail: 1 }, 'sine.inOut')
    v(2.72, 3.45, { z: P.z - 2.6, y: P.y, cy: P.y - .4, cz: P.z - 19 }, 'sine.in'); v(3.2, 3.95, { dx: p ? 0 : -.17, dy: p ? -.055 : -.01, voile: 1 }, 'sine.inOut'); v(3.1, 4.5, { phase: 2.72 }, 'sine.inOut')
    v(3.45, 4.5, { z: P.z - 4.6, y: P.y + .5, cy: P.y - .3 }, 'sine.out'); v(4.6, 4.8, { sortie: 0, portail: 0 })
    const E = innerHeight, blocs = [...document.querySelectorAll<HTMLElement>('.projet')].map(e => { const h = e.getBoundingClientRect().top + scrollY; return [h / E, (h + e.offsetHeight) / E] }), ici = p ? 0 : .9
    blocs.forEach(([, b], i) => {
      const A = portes[i], N = portes[i + 1]
      v(b - 1.05, b - .1, { porte: i + 1 }, 'none'); v(b - 1, b - .35, { x: N.x, y: N.y, cx: N.x, cy: N.y, cz: N.z, dx: 0, dy: 0, voile: 0 })
      v(b - .35, b + .3, { z: N.z - 2.2, cz: N.z - 19 }, 'sine.in')
      if (i < 6) {
        const [h1, b1] = blocs[i + 1], c = i % 2 ? 1 : -1; v(b + .3, h1 + .1, { x: N.x + (p ? .5 : 1.5) * c, y: N.y + .5, z: N.z - 4.6, cx: N.x + ici, dx: p ? 0 : -.17, dy: p ? -.03 : -.01, voile: 1 }, 'sine.out')
        if (b1 - 1.02 > h1 + .1) v(h1 + .1, b1 - 1.02, { x: N.x - (p ? .5 : 1.5) * c, y: N.y + 1 }, 'sine.inOut')
      }
      void A
    })
    // Retour au studio : les cartes rentrent, le portefeuille se referme
    const b = blocs[6][1], D = decalage.set(p ? LP / 2 - .6 : 1, .5, 34).sub(portes[7]), s = (x: number, y: number, z: number, cx: number, cy: number, cz: number) => ({ x: x - D.x, y: y - D.y, z: z - D.z, cx: cx - D.x, cy: cy - D.y, cz: cz - D.z })
    v(b + .3, b + 1, { ...(p ? s(LP / 2 - .6, .2, 27.5, LP / 2, .1, 0) : s(1.2, .7, 25.5, 0, .1, 0)) }, 'sine.out'); v(b + .75, b + 1.9, { ouvert: 0 }, 'sine.inOut'); v(b + 1.8, b + 2.3, { lang: 0 }, 'power1.inOut')
    v(b + 1, b + 2.35, { ...(p ? s(10.4, -.4, 27, LP / 2, 0, 0) : s(14.5, -1.6, 19.5, LP / 2, .1, 0)), dx: p ? -.02 : -.17, dy: p ? .05 : 0, voile: .75 }, 'sine.inOut')
    ScrollTrigger.create({ animation: t, trigger: 'main', start: 'top top', end: 'bottom bottom', scrub: true }); ScrollTrigger.refresh()
  }
  const tailler = (tout = true) => {
    const l = toile.clientWidth, h = toile.clientHeight, d = Math.min(devicePixelRatio, dprMax); portrait = l / h < .9; rendu.setPixelRatio(1); rendu.setSize(Math.round(l * d), Math.round(h * d), false); L = rendu.domElement.width; H = rendu.domElement.height
    rtO?.dispose(); rtI?.dispose(); const o = { type: THREE.HalfFloatType, samples: echant }; rtO = new THREE.WebGLRenderTarget(L, H, o); rtI = new THREE.WebGLRenderTarget(L, H, o); uFond.uEcran.value.set(L, H); uFond.uAsp.value = l / h; pf.portail.uEcran.value.set(L, H); obj.halo.tailler(L, H); uOr.uH.value = H; cam.aspect = l / h; cam.fov = portrait ? 46 : 36; lune.cadrer(portrait); faits.forEach(u => u?.cadrer(portrait)); seuils.forEach(q => q.m.scale.setScalar(portrait ? .42 : .75))
    if (tout) { dessinerTitre(); parcours() }
  }
  let tl0 = innerWidth, th0 = innerHeight
  addEventListener('resize', () => { if (tactile && innerWidth === tl0 && Math.abs(innerHeight - th0) < 140) return; tl0 = innerWidth; th0 = innerHeight; tailler() })

  // ---------- Curseur ----------
  const souris = new THREE.Vector2(), avant = new THREE.Vector2(), lent = new THREE.Vector2(), rayon = new THREE.Raycaster(), P = new THREE.Vector3(), face = new THREE.Plane(new THREE.Vector3(0, 0, 1), -(ECART / 2 + EP / 2)); let dansPage = false
  const viser = (e: PointerEvent | MouseEvent) => souris.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / toile.clientHeight * 2)
  const surLeCuir = () => { rayon.setFromCamera(souris, camDe(monde)); return eta.ouvert < .02 && !dedans && rayon.ray.intersectPlane(face, P) && P.x > 0 && P.x < LP && Math.abs(P.y) < HP / 2 ? P : null }
  let dedans = false, monde = 0, tire: { x: number; id: number } | null = null, touche = false, appuye = 0, chemine = 0
  addEventListener('pointerdown', e => { viser(e); chemine = 0; if ((e.target as Element).closest('a, button, input, label')) return; if (e.pointerType !== 'mouse') { avant.copy(souris); dansPage = true } if (dedans) { tire = { x: e.clientX, id: e.pointerId }; lune.vitesse = 0 } else if (surLeCuir()) appuye = 1 })
  addEventListener('pointermove', e => { viser(e); if (!dansPage) avant.copy(souris); dansPage = true; chemine += Math.abs(e.movementX) + Math.abs(e.movementY); if (tire?.id === e.pointerId) { const d = (e.clientX - tire.x) / Math.min(innerWidth, 1100) * 4.6; tire.x = e.clientX; if (monde === 1) { tourner(d); lune.vitesse = lune.vitesse * .6 + d * 60 * .4 } else if (monde < 8) univers(monde).tirer(d) } })
  for (const n of ['pointerup', 'pointercancel'] as const) addEventListener(n, e => { tire = null; appuye = 0; if (e.pointerType !== 'mouse') dansPage = false })
  document.addEventListener('pointerleave', () => { dansPage = false })
  addEventListener('click', e => {
    if ((e.target as Element).closest('a, button, input, label') || chemine > 14) return; viser(e)
    if (dedans && monde > 1) { rayon.setFromCamera(souris, cam); univers(monde).clic(rayon) } else if (dedans) { rayon.setFromCamera(souris, cam); if (rayon.intersectObject(lune.arene, true).length) { lune.frapper(); son.pression(); [880, 1174.7, 1760].forEach((f, i) => setTimeout(() => son.note(f, .08, 1.2), i * 70)) } }
    else if (monde === 0 && surLeCuir()) aller('#couronne-de-lune')
  })
  const reglage = $<HTMLInputElement>('#phase'), dit = $<HTMLOutputElement>('#nom-phase')
  const tourner = (d: number) => { touche = true; lune.phase = (lune.phase + d + 6.28318) % 6.28318 }
  reglage.addEventListener('input', () => { touche = true; lune.vitesse = 0; lune.phase = +reglage.value / 100 * 6.28318 })

  // Les mêmes gestes au clavier : un bouton ou un curseur par projet
  const gestes: [string, number][] = [['#agir-impact', 2], ['#agir-trace', 3], ['#agir-meches', 7]]; gestes.forEach(([id, i]) => $(id).addEventListener('click', () => univers(i).agir()))
  for (const [id, i] of [['#heure', 4], ['#abscisse', 6]] as const) $<HTMLInputElement>(id).addEventListener('input', e => univers(i).regler(+(e.target as HTMLInputElement).value))
  document.querySelectorAll('#notes button').forEach((b, k) => b.addEventListener('click', () => univers(5).regler(k)))
  document.querySelectorAll<HTMLElement>('.outil').forEach(o => { const d = o.querySelector('.dit'); if (!d) return; o.addEventListener('focusin', () => d.setAttribute('aria-live', 'polite')); o.addEventListener('focusout', () => d.removeAttribute('aria-live')) })

  // ---------- Une image ----------
  const pos = new THREE.Vector3(), vis = new THREE.Vector3(), Q = new THREE.Vector3(), dec = new THREE.Vector2(), liens = [...document.querySelectorAll<HTMLAnchorElement>('.jauge a')], sections = liens.map(a => $(a.hash)), jauge = $('.jauge'), presente = $('.presente')
  const colles = [...document.querySelectorAll<HTMLElement>('.projet')].map(s => [s, s.querySelector<HTMLElement>('.colle')!] as const)
  const eta = { lang: 0, ouvert: 0, sortie: 0, portail: 0, nuit: 0, porte: 0 }, ctx: Contexte = { rayon: null, appuye: false, vx: 0 }; let actif = -1, temps = 0, enfonce = 0, vEnf = 0, nomAvant = '', leve = new Float32Array(8), vLeve = new Float32Array(8), clic = 0, zAvant = 20, flash = 0
  const caler = () => { pos.set(vue.x, vue.y, vue.z); vis.set(vue.cx, vue.cy, vue.cz); dec.set(vue.dx, vue.dy); eta.lang = vue.lang; eta.ouvert = vue.ouvert; eta.sortie = vue.sortie; eta.portail = vue.portail; eta.nuit = vue.nuit; eta.porte = vue.porte }
  const image = (dt: number) => {
    temps += dt; const k = 1 - Math.exp(-dt * 10); lent.lerp(dansPage && !tactile ? souris : Q.set(0, 0, 0) as unknown as THREE.Vector2, 1 - Math.exp(-dt * 3))
    pos.lerp(Q.set(vue.x, vue.y, vue.z), k); vis.lerp(Q.set(vue.cx, vue.cy, vue.cz), k); dec.x += (vue.dx - dec.x) * k; dec.y += (vue.dy - dec.y) * k; const l0 = eta.lang, o0 = eta.ouvert, s0 = eta.sortie
    for (const c of ['lang', 'ouvert', 'sortie', 'portail', 'nuit', 'porte'] as const) eta[c] += (vue[c] - eta[c]) * k
    const pres = (z: number) => portes.reduce((m, q) => Math.min(m, Math.abs(z - q.z)), 99), ample = borne(Math.abs(pos.z - vis.z) / 20, .08, 1) * (1 - doux(2.4, 1.2, pres(pos.z)) * .9)
    cam.position.set(pos.x + lent.x * 1.5 * ample, pos.y + lent.y * .8 * ample, pos.z); cam.lookAt(vis); cam.setViewOffset(1000 * cam.aspect, 1000, dec.x * 1000 * cam.aspect, dec.y * 1000, 1000 * cam.aspect, 1000); cam.updateMatrixWorld()
    const avance = (zAvant - cam.position.z) / Math.max(dt, .004); zAvant = cam.position.z; const etait = monde; monde = portes.reduce((n, q) => n + +(cam.position.z < q.z + .03), 0); dedans = monde > 0 && monde < 8; if (monde === 8) { camD.copy(cam, false); camD.position.add(decalage); camD.updateMatrixWorld() } if (etait !== monde) flash = Math.min(.5, Math.abs(avance) * .03)
    flash *= Math.exp(-dt * 5); obj.u.uFlash.value = flash; const pv = doux(9, 1.5, pres(cam.position.z)) * borne((Math.abs(avance) - 1.5) / 15) * .5; obj.u.uVitesse.value += (pv - obj.u.uVitesse.value) * (1 - Math.exp(-dt * 8))
    if ((l0 < .06) !== (eta.lang < .06)) { clic = 1; son.pression() } if ((o0 < .12) !== (eta.ouvert < .12)) son.cuir(); if ((s0 < .2) !== (eta.sortie < .2)) son.carte(); clic *= Math.exp(-dt * 9)

    // la carte suivante se dresse, puis s'ouvre
    let ouvre = monde === 0 ? eta.portail : 0; seuils.forEach((q, i) => { const a = borne(eta.porte - i), leve = doux(0, .62, a), o = doux(.42, 1, a); q.m.visible = monde === i + 1 && a > .001; if (!q.m.visible) return; ouvre = o; q.u.uPortail.value = o; const c = portes[i + 1]; q.m.position.set(c.x, c.y - 7.5 * (1 - leve), c.z); q.m.rotation.set(-.5 * (1 - leve), .5 * (1 - leve), 0) })
    const suite = ouvre > .001 ? monde + 1 : -1; if (suite === 8) { camD.copy(cam, false); camD.position.add(decalage); camD.updateMatrixWorld() }
    const studioVu = monde === 0 || monde === 8 || suite === 8

    // le cuir s'enfonce sous le curseur, la couture vibre comme une corde
    const c = tactile && !appuye ? null : dansPage ? surLeCuir() : null, vit = souris.distanceTo(avant)
    vEnf += (((c ? .13 + appuye * .2 : 0) - enfonce) * 190 - vEnf * 15) * dt; enfonce += vEnf * dt; const pr = pf.presse.value; if (c) { const f = enfonce < .02 ? 1 : 1 - Math.exp(-dt * 13); pr.x += (c.x - pr.x) * f; pr.y += (c.y - pr.y) * f; if (vit > .002 && pf.coutures[0].pincer(c.x, c.y, borne(vit * 60, .8, 4.5)) % 2 === 0) son.note(330 + (c.x + c.y + 4) * 38, .05, .35) } pr.z = enfonce
    if (studioVu) {
      pf.regler(borne(eta.ouvert), borne(eta.lang), borne(eta.sortie)); pf.animer(Math.min(dt, .033)); pf.bouton.scale.setScalar(1 + clic * .18); uFond.uNuit.value = eta.nuit; uOr.uO.value = doux(.08, 1, eta.ouvert); cle.intensity = 2.5 - eta.nuit * 1.25
      const pic = doux(.03, .3, eta.ouvert) * (1 - doux(.75, 1.05, eta.ouvert) * .72); coeur.intensity = pic * 20; pf.course.value = eta.lang > .02 && eta.sortie < .98 ? (temps * .16 + eta.ouvert) % 1 : -1; pf.reflet.value = eta.ouvert * 1.15 + (temps * .09) % 1.6 * doux(.95, 1, eta.ouvert)
      { const lx = tactile || !dansPage ? LP / 2 + Math.sin(temps * .6) * 4.2 : c ? c.x : LP / 2 + lent.x * 8, ly = tactile || !dansPage ? Math.cos(temps * .8) * 2.4 : c ? c.y : lent.y * 4.5, kl = 1 - Math.exp(-dt * 7); lampe.position.x += (lx - lampe.position.x) * kl; lampe.position.y += (ly - lampe.position.y) * kl; lampe.position.z = 2.5; lampe.intensity = 15 - doux(.3, 1, eta.ouvert) * 9 }
      let sur = -1; if (dansPage && !tactile && eta.ouvert > .85 && eta.sortie < .1 && monde === 0) { rayon.setFromCamera(souris, cam); const t = rayon.intersectObjects(pf.cartes.map(q => q.m), false)[0]; if (t) sur = pf.cartes.findIndex(q => q.m === t.object) }
      pf.cartes.forEach((q, i) => { vLeve[i] += (((i === sur ? .42 : 0) - leve[i]) * 210 - vLeve[i] * 15) * dt; leve[i] += vLeve[i] * dt; q.m.position.y += leve[i] })
      const e = eta.ouvert, ang = e * Math.PI * .955, x0 = Math.min(0, Math.cos(ang) * LP), x1 = LP; uOmbre.value.set((x0 + x1) / 2, Math.sin(ang) * LP * .28, (x1 - x0) / 2 - .3, .35 + Math.sin(ang) * LP * .22)
    }
    pf.portail.uPortail.value = monde === 0 ? eta.portail : 0
    // la lune suit le défilement tant qu'on ne l'a pas prise en main
    if (!touche) lune.phase += (vue.phase - lune.phase) * k; else if (!tire) { tourner(lune.vitesse * dt); lune.vitesse *= Math.exp(-dt * 2.6) }
    const pas = Math.min(dt, .033); if (monde === 1 || suite === 1) lune.animer(pas)
    ctx.rayon = null; if (dansPage && monde > 1 && monde < 8 && suite < 0) { rayon.setFromCamera(souris, cam); ctx.rayon = rayon } ctx.appuye = !!tire; for (const i of [monde, suite]) if (i > 1 && i < 8) univers(i).animer(pas, i === monde ? ctx : { rayon: null, appuye: false, vx: 0 })
    uFond.uT.value = temps; uFond.uSouris.value.set(lent.x * .5 + .5, lent.y * .5 + .5); avant.copy(souris)

    // le monde suivant d'abord, puis celui où l'on est, qui le montre à travers la carte
    pf.portail.tDedans.value = null; if (suite > 0) { rendu.setRenderTarget(rtI); rendu.clear(); rendu.render(sceneDe(suite), camDe(suite)) }
    if (monde === 0) pf.portail.tDedans.value = rtI.texture; else if (dedans) seuils[monde - 1].u.tDedans.value = rtI.texture
    rendu.setRenderTarget(rtO); rendu.clear(); rendu.render(sceneDe(monde), camDe(monde))
    const vuePar = rtO.texture; obj.u.tImage.value = vuePar; obj.halo.rendre(rendu, vuePar, L, H, dedans ? 1.02 : 1.35); obj.u.uHalo.value = dedans ? .62 : .42 + eta.nuit * .3; obj.u.uDedans.value = +(monde > 0); obj.u.uTeinte.value.copy(monde > 1 && monde < 8 ? univers(monde).voile : NUIT); obj.u.uVoile.value.set((portrait ? .80 : .80) * vue.voile, .62, .46, +portrait)
    const y = bt.y - scrollY, ch = toile.clientHeight; obj.u.uTitre.value.set(bt.x / innerWidth, 1 - (y + bt.h) / ch, bt.l / innerWidth, bt.h / ch); presente.style.opacity = String(1 - doux(.38, .62, scrollY / innerHeight)); obj.u.uTitreA.value = y + bt.h > 0 ? 1 - doux(.05, .24, scrollY / innerHeight) : 0; obj.passe.rendre(rendu, null)

    racine.classList.toggle('nuit', monde > 0 || eta.nuit > .5); racine.classList.toggle('prise', dedans && !!tire)
    if (monde === 1) { const n = nomPhase(lune.phase); if (n !== nomAvant) { dit.textContent = nomAvant = n; reglage.setAttribute('aria-valuetext', n) } if (document.activeElement !== reglage || tire || Math.abs(lune.vitesse) > .01) reglage.value = String(lune.phase / 6.28318 * 100) }
    // le texte s'efface avant de passer sous le menu
    colles.forEach(([s, c]) => { const r = s.getBoundingClientRect(), o = r.top < innerHeight && r.bottom > 0 ? doux(.42, .92, r.bottom / innerHeight) : 1; if (c.dataset.o !== o.toFixed(2)) c.style.opacity = c.dataset.o = o.toFixed(2) })
    const mil = innerHeight * .5, h = sections.map(s => s.getBoundingClientRect().top); let i = 0; h.forEach((t, j) => { if (t < mil) i = j }); if (i !== actif) { liens.forEach((a, j) => j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); actif = i }
    jauge.style.setProperty('--descente', ((i + (i < h.length - 1 ? borne((mil - h[i]) / (h[i + 1] - h[i])) : 0)) / (h.length - 1)).toFixed(3))
  }

  // ---------- Navigation ----------
  const aller = (id: string, foyer = true) => {
    const e = $(id), y = Math.min(e.getBoundingClientRect().top + scrollY + (e.classList.contains('projet') ? innerHeight * (id === '#couronne-de-lune' ? .55 : .35) : 0), racine.scrollHeight - innerHeight), d = Math.abs(y - scrollY) / innerHeight
    lenis.scrollTo(y, { duration: borne(.8 + d * 1.45, .8, 6.4), easing: t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2, force: true }); history.replaceState(null, '', id)
    if (foyer) { const c = e.querySelector<HTMLElement>('h1, h2')!; c.tabIndex = -1; c.style.outline = 'none'; c.focus({ preventScroll: true }) }
  }
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); aller(a.hash) }))
  $('#son').addEventListener('click', e => { const a = son.basculer(), b = e.currentTarget as HTMLElement; b.textContent = a ? 'Son activé' : 'Son coupé'; b.setAttribute('aria-pressed', String(a)) })

  tailler()
  // Retour d'une fiche : on arrive directement dans le bon monde
  if (location.hash.length > 1) { const e = document.getElementById(location.hash.slice(1)); if (e) lenis.scrollTo(Math.min(e.getBoundingClientRect().top + scrollY + (e.classList.contains('projet') ? innerHeight * .4 : 0), racine.scrollHeight - innerHeight), { immediate: true, force: true }) }
  ScrollTrigger.update(); caler(); cam.updateProjectionMatrix()
  await Promise.all([rendu.compileAsync(dehors, cam), rendu.compileAsync(lune.scene, cam)]); image(.016); racine.classList.add('vivant', 'titre-scene')

  // Les autres mondes se préparent un par un, sans bloquer la page
  void (async () => { const mini = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: echant }); for (let i = 2; i < 8; i++) { await new Promise(r => setTimeout(r, 60)); const u = univers(i); await rendu.compileAsync(u.scene, cam); u.animer(.016, { rayon: null, appuye: false, vx: 0 }); rendu.setRenderTarget(mini); rendu.render(u.scene, cam) } mini.dispose(); racine.dataset.mondes = 'prets' })()

  // ---------- Boucle, avec baisse de qualité automatique ----------
  let somme = 0, nb = 0, niveau = 0, chauffe = 0
  const baisser = () => { niveau++; racine.dataset.niveau = String(niveau); if (niveau === 1) dprMax = Math.min(dprMax, 1.25), echant = 2; else if (niveau === 2) dprMax = 1; else if (niveau === 3) { dprMax = .85; cle.shadow.mapSize.setScalar(512); cle.shadow.map?.dispose(); cle.shadow.map = null } else dprMax = .65; tailler(false) }
  gsap.ticker.add((t, delta) => {
    lenis.raf(t * 1000); if (document.hidden) return; image(Math.min(delta / 1000, .05))
    if (delta < 200 && ++chauffe > 40) { somme += delta; if (++nb >= 50) { if (somme / nb > (leger ? 30 : 19.5) && niveau < 4) { baisser(); chauffe = 0 } somme = nb = 0 } }
  })
}
