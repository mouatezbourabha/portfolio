// Fabrique les images fixes (chargement, sans WebGL, mouvement réduit) à partir de la vraie scène
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import { reperes } from './reperes.mjs'
fs.mkdirSync('public/affiches', { recursive: true })
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] })
await Promise.all([['', 1600, 1000, 1], ['-mobile', 390, 844, 2]].map(async ([suf, width, height, d]) => {
  const p = await (await b.newContext({ viewport: { width, height }, deviceScaleFactor: d, isMobile: !!suf, hasTouch: !!suf })).newPage()
  await p.goto('http://127.0.0.1:5199/'); await p.waitForSelector('html[data-mondes]', { timeout: 40000 })
  const R = await reperes(p); await p.addStyleTag({ content: 'header, .jauge, main > section > * { visibility: hidden !important } h1 { top: -3000px !important }' }); await p.setViewportSize({ width: width + 160, height }); await p.waitForTimeout(300); await p.setViewportSize({ width, height }); await p.waitForTimeout(1200)
  for (const [n, s] of [['couverture', 0], ['couronne', 4.6], ...Object.entries(R).slice(2)]) {
    await p.evaluate(s => scrollTo(0, innerHeight * s), s); await p.waitForTimeout(2300); const png = (await p.screenshot()).toString('base64')
    const w = await p.evaluate(async png => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/webp', .8).split(',')[1] }, png)
    fs.writeFileSync(`public/affiches/${n}${suf}.webp`, Buffer.from(w, 'base64'))
  }
})); await b.close()
