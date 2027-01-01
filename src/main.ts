import './style.css'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)
const racine = document.documentElement
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches
const webgl = (() => { try { return !!document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: false }) } catch { return false } })()

const statique = () => {
  racine.classList.add('statique'); racine.classList.remove('vivant')
  const suivre = () => racine.classList.toggle('nuit', scrollY > innerHeight * .92)
  addEventListener('scroll', suivre, { passive: true }); suivre()
  document.querySelector<HTMLElement>('#son')!.hidden = true
}

if (calme || !webgl) statique()
else {
  const lenis = new Lenis({ lerp: .11, anchors: false })
  lenis.on('scroll', ScrollTrigger.update); gsap.ticker.lagSmoothing(0)
  // La scène arrive après le premier affichage du texte
  requestAnimationFrame(() => setTimeout(() => import('./scene').then(m => m.lancer(lenis)).catch(e => { console.error(e); lenis.destroy(); statique() }), 0))
}
