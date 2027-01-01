// Convertit les deux mots du titre en tracés, pour les dessiner dans la scène à l'identique du HTML.
// Le mot du dessous est resserré jusqu'à faire la même largeur que celui du dessus.
import * as fontkit from 'fontkit'
import fs from 'node:fs'
const f = fontkit.openSync('node_modules/@fontsource-variable/anybody/files/anybody-latin-wdth-normal.woff2')
const mot = (texte, wdth, wght) => {
  const v = f.getVariation({ wdth, wght })
  const run = v.layout(texte)
  let x = 0, d = ''
  run.glyphs.forEach((g, i) => {
    const p = run.positions[i]
    for (const c of g.path.commands) {
      const a = c.args.map((n, k) => +((k % 2 ? -n - p.yOffset : n + x + p.xOffset) / f.unitsPerEm).toFixed(4))
      d += { moveTo: 'M', lineTo: 'L', quadraticCurveTo: 'Q', bezierCurveTo: 'C', closePath: 'Z' }[c.command] + a.join(' ')
    }
    x += p.xAdvance
  })
  return { d, large: +(x / f.unitsPerEm).toFixed(4), wdth }
}
const variante = (w1, wght) => {
  const haut = mot('Mouatez', w1, wght)
  let a = 50, b = 150
  for (let i = 0; i < 20; i++) { const m = (a + b) / 2; mot('Bourabha', m, wght).large > haut.large ? b = m : a = m }
  return { haut, bas: mot('Bourabha', +a.toFixed(1), wght), wght }
}
const large = variante(150, 800), etroit = variante(78, 800)
fs.writeFileSync('src/titre-traces.ts', '// Fichier généré par outils/titre.mjs\nexport const titres = ' + JSON.stringify({ large, etroit }) + ' as const\nexport const ascendante = ' + f.ascent / f.unitsPerEm + '\nexport const descendante = ' + -f.descent / f.unitsPerEm + '\n')
for (const [n, v] of Object.entries({ large, etroit })) console.log(n, v.haut.large, v.haut.wdth, v.bas.large, v.bas.wdth)
