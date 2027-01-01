// Contrôle du site publié : adresses, erreurs, chargement, passage vers une fiche et retour
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import path from 'node:path'
const B = process.argv[2] ?? 'https://mouatezbourabha.netlify.app'
const fichiers = fs.readdirSync('dist', { recursive: true }).map(f => f.split(path.sep).join('/')).filter(f => fs.statSync('dist/' + f).isFile()).map(f => '/' + f.replace(/index\.html$/, ''))
const ko = (await Promise.all(fichiers.map(async f => { const r = await fetch(B + f); return r.ok ? null : r.status + ' ' + f }))).filter(Boolean); console.log(fichiers.length, 'adresses,', ko.length, 'en erreur', ko.join(' '))
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
await Promise.all([['large', { viewport: { width: 1440, height: 900 } }], ['mobile', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }]].map(async ([n, o]) => {
  const p = await (await b.newContext(o)).newPage(), err = []; p.on('pageerror', e => err.push(e.message)); p.on('console', m => m.type() === 'error' && err.push(m.text().slice(0, 200)))
  const t = Date.now(); await p.goto(B + '/'); await p.waitForSelector('html.vivant', { timeout: 40000 }); console.log(n, 'scène prête', Date.now() - t, 'ms'); await p.screenshot({ path: `captures/${n}-enligne.png` }); await p.waitForSelector('html[data-mondes]', { timeout: 40000 })
  await p.evaluate(() => { const e = document.querySelector('#cerveau'); scrollTo(0, e.getBoundingClientRect().top + scrollY + innerHeight * .4) }); await p.waitForTimeout(2500); await p.screenshot({ path: `captures/${n}-enligne2.png` }); await p.click('#cerveau .bouton'); await p.waitForURL('**/projets/cerveau/'); await p.click('nav a'); await p.waitForSelector('html.vivant', { timeout: 40000 }); await p.waitForTimeout(800); console.log(n, 'fiche puis retour', await p.evaluate(() => document.querySelector('.jauge [aria-current]')?.hash), 'erreurs', err)
})); await b.close()
