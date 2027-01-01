// Mesures sur la version compilée : poids, LCP, images par seconde, interactions, clavier. ~40 s
import { chromium } from 'playwright-core'
import { reperes } from './reperes.mjs'
const mode = process.argv[2] ?? 'large', base = 'http://127.0.0.1:5198/'
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-frame-rate-limit', '--disable-gpu-vsync'] })
const c = await b.newContext(mode === 'mobile' ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2.6, isMobile: true, hasTouch: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
const p = await c.newPage(), cdp = await c.newCDPSession(p); let octets = 0, err = []; await cdp.send('Network.enable'); cdp.on('Network.loadingFinished', e => { octets += e.encodedDataLength })
p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'error' && err.push(m.text().slice(0, 200)))
await p.addInitScript(() => { window.lcp = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) window.lcp = [Math.round(e.startTime), e.element?.tagName] }).observe({ type: 'largest-contentful-paint', buffered: true }) })
const t0 = Date.now(); await p.goto(base); await p.waitForSelector('html.vivant', { timeout: 30000 }); console.log(mode, 'scène prête', Date.now() - t0, 'ms ; LCP', await p.evaluate(() => window.lcp), '; poids', (octets / 1e6).toFixed(2), 'Mo')
await p.waitForSelector('html[data-mondes]', { timeout: 30000 }); console.log(mode, 'tous les mondes prêts', Date.now() - t0, 'ms'); const R = await reperes(p)
const ips = s => p.evaluate(async s => { scrollTo(0, innerHeight * s); await new Promise(r => setTimeout(r, 1300)); let n = 0, pire = 0, d = performance.now(), a = d; while (a - d < 1000) { const t = await new Promise(requestAnimationFrame); pire = Math.max(pire, performance.now() - a); a = performance.now(); n++ } return n + ' i/s (pire ' + Math.round(pire) + ' ms)' }, s)
for (const [n, s] of [['accueil', 0], ['ouverture', 2.3], ...Object.entries(R).slice(1), ['porte 2', R['change-blindspot'] + 1.6], ['porte 6', R['cours-particuliers'] + 1.2], ['retour', R.coiffure + 1.35]]) console.log(mode, n, await ips(s))
const dits = () => p.evaluate(() => [...document.querySelectorAll('.dit')].map(e => e.textContent))
for (const [n, sel] of [['change-blindspot', '#agir-impact'], ['codetrace', '#agir-trace'], ['cerveau', '#notes button:nth-child(4)'], ['coiffure', '#agir-meches'], ['bureau-sup', '#heure'], ['cours-particuliers', '#abscisse']]) { await p.evaluate(s => scrollTo(0, innerHeight * s), R[n]); await p.waitForTimeout(700); await p.focus(sel); await p.keyboard.press(sel === '#heure' || sel === '#abscisse' ? 'Home' : 'Enter'); await p.waitForTimeout(500) }
console.log(mode, 'clavier', await dits()); await p.evaluate(() => { document.activeElement.blur(); scrollTo(0, innerHeight * 4.6) }); await p.waitForTimeout(1200)
console.log(mode, 'niveau', await p.evaluate(() => document.documentElement.dataset.niveau ?? 0), 'débordement', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth))
// la lune : curseur clavier puis glisser
const phase = () => p.evaluate(() => [document.querySelector('#phase').value, document.querySelector('#nom-phase').textContent]); const a = await phase()
await p.focus('#phase'); for (let i = 0; i < 20; i++) await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300); const f1 = await phase(); await p.evaluate(() => document.activeElement.blur())
if (mode !== 'mobile') { await p.mouse.move(1000, 300); await p.mouse.down(); for (let i = 0; i < 12; i++) { await p.mouse.move(1000 + i * 22, 300); await p.waitForTimeout(16) } await p.mouse.up(); await p.waitForTimeout(900) }
console.log(mode, 'phase', a, '-> clavier', f1, '-> glisser', await phase())
await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(900); await p.click('.presente .bouton'); await p.waitForTimeout(7200)
console.log(mode, 'bouton Ouvrir -> écran', await p.evaluate(() => (scrollY / innerHeight).toFixed(2) + ' ' + location.hash + ' focus ' + document.activeElement.tagName + ' nuit ' + document.documentElement.classList.contains('nuit')))
console.log(mode, 'erreurs', err); await b.close()
