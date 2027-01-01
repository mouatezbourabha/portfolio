// Position (en écrans) du milieu de chaque projet, pour les captures : node outils/reperes.mjs
export const reperes = p => p.evaluate(() => { const o = {}; document.querySelectorAll('main > section').forEach(e => { o[e.id] = (e.getBoundingClientRect().top + scrollY) / innerHeight + (e.classList.contains('projet') ? .4 : 0) }); return o })
