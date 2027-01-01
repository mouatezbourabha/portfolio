import { chromium } from 'playwright-core'
const b = await chromium.launch({ channel: 'chrome', headless: true })
await Promise.all([['large', 1440, 900], ['mobile', 390, 844]].map(async ([n, width, height]) => { const p = await (await b.newContext({ viewport: { width, height }, reducedMotion: 'reduce' })).newPage(); p.on('pageerror', e => console.log(n, e.message)); await p.goto('http://127.0.0.1:5199/'); await p.waitForTimeout(1200); await p.screenshot({ path: `captures/statique-${n}.png`, fullPage: true }); console.log(n, await p.evaluate(() => document.documentElement.className + ' canvas affiché : ' + (getComputedStyle(document.querySelector('canvas')).display !== 'none'))) }))
await b.close()
