// Fabrique 40 s de musique hors ligne et mesure : volume, crêtes, silences, aigus
import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage(); p.on('pageerror', e => console.log('ERREUR', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()))
await p.goto('http://127.0.0.1:5199/'); await p.waitForSelector('html.vivant')
console.log(await p.evaluate(async () => {
  const { Son } = await import('/src/son.ts'), S = 40, c = new OfflineAudioContext(1, 44100 * S, 44100), s = new Son(); s.preparer(c); s.maitre.gain.value = .5; s.ecrire(S - 4)
  const x = (await c.startRendering()).getChannelData(0), db = v => Math.round(200 * Math.log10(v + 1e-9)) / 10, w = []; let pic = 0, tot = 0, haut = 0, y = 0, y2 = 0; const a = 1 - Math.exp(-2 * Math.PI * 2000 / 44100)
  for (let i = 0; i < x.length; i++) { pic = Math.max(pic, Math.abs(x[i])); y += (x[i] - y) * a; y2 += (y - y2) * a; haut += (x[i] - y2) ** 2; tot += x[i] ** 2 } for (let i = 0; i < x.length; i += 22050) { let e = 0; for (let j = 0; j < 22050; j++) e += x[i + j] ** 2; w.push(db(Math.sqrt(e / 22050))) }
  return { creteDb: db(pic), moyenDb: db(Math.sqrt(tot / x.length)), partAuDessusDe2kHz: (haut / tot * 100).toFixed(2) + ' %', parDemiSeconde: w.join(' ') }
}))
await p.click('#son'); await p.waitForTimeout(1500); console.log(await p.textContent('#son')); await p.click('#son'); console.log(await p.textContent('#son')); await b.close()
