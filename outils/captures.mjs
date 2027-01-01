// node outils/captures.mjs <large|mobile> <dossier> <positions en écrans, séparées par des virgules>
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import { reperes } from './reperes.mjs'
const [, , mode = 'large', dossier = 'captures', liste = '0', extra = ''] = process.argv
fs.mkdirSync(dossier, { recursive: true })
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] })
const c = await b.newContext(mode === 'mobile' ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
const p = await c.newPage()
const vus = new Set(); p.on('console', m => !vus.has(m.text()) && vus.add(m.text()) && vus.size < 5 && ['error', 'warning'].includes(m.type()) && console.log(mode, m.type(), m.text().slice(0, 1500))); p.on('pageerror', e => console.log(mode, 'ERREUR', e.message))
const t0 = Date.now(); await p.goto('http://127.0.0.1:5199/')
await p.waitForSelector('html.vivant', { timeout: 40000 }).catch(() => console.log('jamais vivant')); console.log(mode, 'pret en', Date.now() - t0, 'ms', await p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'); return g.getParameter(g.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? 7937) }))
await p.waitForSelector('html[data-mondes]', { timeout: 40000 }).catch(() => console.log('mondes pas prets')); console.log(mode, 'mondes prets en', Date.now() - t0); const R = await reperes(p)
for (const s of liste.split(',')) {
  const [n, d = 0] = s.split('+'); await p.evaluate(s => scrollTo(0, innerHeight * s), (n in R ? R[n] : +n) + +d); await p.waitForTimeout(2600)
  await p.screenshot({ path: `${dossier}/${mode}-${s}.png` })
}
if (extra === 'eclipse') {
  await p.evaluate(() => scrollTo(0, innerHeight * 4.6)); await p.waitForTimeout(1200)
  await p.evaluate(() => { const r = document.querySelector('#phase'); r.value = 1; r.dispatchEvent(new Event('input')) }); await p.waitForTimeout(700); await p.screenshot({ path: dossier + '/' + mode + '-chute.png' }); await p.waitForTimeout(1600); await p.screenshot({ path: dossier + '/' + mode + '-eclipse.png' })
  await p.evaluate(() => { const r = document.querySelector('#phase'); r.value = 48; r.dispatchEvent(new Event('input')) }); await p.waitForTimeout(1800)
  await (mode === 'mobile' ? p.touchscreen.tap(270, 560) : p.mouse.click(1060, 700)); await p.waitForTimeout(330); await p.screenshot({ path: dossier + '/' + mode + '-choc.png' })
}
if (extra === 'gestes') for (const [n, x, y, a] of [['change-blindspot', 700, 420, 1500], ['codetrace', 1000, 450, 700], ['bureau-sup', 0, 0, 0], ['cerveau', 1030, 430, 700], ['cours-particuliers', 960, 500, 260], ['coiffure', 1000, 480, 420]]) {
  await p.evaluate(s => scrollTo(0, innerHeight * s), R[n]); await p.waitForTimeout(1900)
  if (n === 'bureau-sup') await p.evaluate(() => { const r = document.querySelector('#heure'); r.value = 42; r.dispatchEvent(new Event('input')) }).then(() => p.waitForTimeout(1500))
  else if (mode === 'mobile') await p.touchscreen.tap(210, y); else { await p.mouse.move(x - 60, y); await p.mouse.move(x, y, { steps: 6 }); await p.mouse.click(x, y) }
  await p.waitForTimeout(a); await p.screenshot({ path: dossier + '/' + mode + '-g-' + n + '.png' })
}
console.log(mode, 'niveau', await p.evaluate(() => document.documentElement.dataset.niveau ?? 0)); await b.close()
