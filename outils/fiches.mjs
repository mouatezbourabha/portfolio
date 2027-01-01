// Écrit projets/<nom>/index.html à partir des textes ci-dessous : node outils/fiches.mjs
import fs from 'node:fs'
const SITE = 'https://mouatezbourabha.netlify.app', GIT = 'https://github.com/mouatezbourabha/'
const F = [
  { id: 'couronne-de-lune', image: 'couronne', nom: 'Couronne de Lune', fond: '#4A2BD8', encre: '#FFFFFF', sombre: '#140B45', bref: 'Un jeu de combat de plateforme en 2D, réalisé à 5 à EPITA. En cours de conception.', git: 'couronne-de-lune', titre: 'Comment on y joue',
    probleme: ['Le but d’un combat ne doit pas être seulement de taper. Ici, il faut tenir une couronne pour marquer, jusqu’à 100 points, pendant que le terrain change sous les pieds de tout le monde.'],
    fait: ['Le jeu tient sur quelques règles :', ['Les plateformes s’effritent : elles ne tiennent pas toute la partie.', 'Les phases de la lune changent la partie toutes les 30 secondes.', 'Plus un joueur mène, plus il vaut cher.', 'En 2 contre 2, les partenaires sont liés.'], 'Nous sommes cinq. Le jeu est prévu en Python avec Pygame, avec une IA adverse et un mode en réseau.'],
    resultat: ['Le jeu est en conception. Le code du groupe est sur le GitLab de l’école ; le dépôt GitHub présente le projet, sans le code.'],
    figure: '<figure class="petite"><img src="/captures-projets/couronne-de-lune.svg" width="900" height="660" loading="lazy" alt="Dessin : deux combattants sous la pleine lune, une couronne entre eux"><figcaption>Une illustration, pas une image du jeu.</figcaption></figure>' },
  { id: 'change-blindspot', nom: 'Change Blindspot', fond: '#FF5A4E', encre: '#1A0A12', sombre: '#2a0612', bref: 'Savoir ce qu’un changement va casser, avant de l’écrire.', git: 'change-blindspot',
    probleme: ['On modifie une fonction, et quelque chose casse ailleurs, dans un fichier auquel on n’avait pas pensé. On le découvre après, quand les tests échouent ou quand quelqu’un s’en rend compte.', 'Je voulais poser la question avant : si je change ça, qu’est-ce qui ne marche plus ?'],
    fait: ['Un outil qui lit un projet Python, TypeScript ou JavaScript sur l’ordinateur. Il établit qui utilise quoi, simule le changement en mémoire, puis montre ce qui casse, ce qui est touché et quels tests relancer.', 'Il n’exécute jamais le code et ne modifie aucun fichier. Il s’utilise dans le terminal, dans un tableau de bord, ou depuis Claude Code.', 'J’ai choisi la direction et vérifié ce qui sortait. L’IA m’a aidé à aller plus vite.'],
    decision: ['L’outil devait-il deviner quand il n’est pas sûr ? J’ai choisi que non.', 'L’analyse ne demande aucune IA : ce sont des vérificateurs de types, Pyright et le compilateur TypeScript, qui disent qui utilise quoi. Quand ils ne savent pas, l’appel est listé comme inconnu. On perd des réponses, mais on peut croire celles qui restent.'],
    resultat: ['Je l’ai comparé au compilateur TypeScript sur 36 vraies modifications : les 2 252 erreurs étaient toutes prévues, et aucune de trop.', 'Il a des limites. En Python sans annotations de types, il sait moins souvent sur quel objet une méthode est appelée. Et la première analyse d’un gros projet prend plusieurs dizaines de secondes.'],
    figure: '<figure><img src="/captures-projets/change-blindspot.webp" width="1440" height="900" loading="lazy" alt="Le simulateur de Change Blindspot : supprimer la fonction entry casse 15 endroits dans 3 fichiers, avec un risque de 55 sur 100"><figcaption>Une vraie simulation : supprimer une fonction d’un projet Python. En rouge, ce qui ne marcherait plus.</figcaption></figure>' },
  { id: 'codetrace', nom: 'CODETRACE', fond: '#12B8B0', encre: '#06232B', sombre: '#02201f', bref: 'Voir ce que l’IA a vraiment fait dans ton code.', git: 'codetrace',
    probleme: ['Un assistant de code modifie des dizaines de lignes en quelques minutes. À la fin, on voit le résultat, mais on ne sait plus quelle ligne vient de quelle action, ni ce qui a changé sans qu’on le remarque.'],
    fait: ['Un outil qui enregistre les sessions de Claude Code dans un projet, puis répond dans un tableau de bord local : quelles lignes ont changé, par quelle action, et avec quel effet technique.', 'Il est gratuit et open source. Il n’appelle aucune IA, ne demande pas de compte et n’envoie rien hors de l’ordinateur.', 'J’ai choisi la direction et vérifié ce qui sortait. L’IA m’a aidé à aller plus vite.'],
    decision: ['Comment dire « c’est l’IA qui a écrit cette ligne » sans mentir ? Trois niveaux, visibles au premier coup d’œil :', ['Trait plein : confirmé. Le fichier contient exactement ce que l’action annonce.', 'Tirets : déduit. Le fichier a changé pendant une commande de l’IA.', 'Pointillés : inconnu. Aucune action n’a été vue, et l’outil n’accuse personne.']],
    resultat: ['Une démonstration rejoue une vraie session sur une petite boutique en TypeScript, avec une erreur, un test qui échoue et deux changements que l’IA n’a pas faits.', 'Ses limites sont écrites : il n’a été essayé que sur Windows 11, et il ne peut pas dire si le code est correct.'],
    figure: '<figure><img src="/captures-projets/codetrace.webp" width="1440" height="900" loading="lazy" alt="Le tableau de bord de CODETRACE : à gauche les fichiers modifiés, au centre le code avant et après, à droite l’action et son effet"><figcaption>À gauche, les fichiers et leur origine. Au centre, avant et après. À droite, l’action et son effet sur le code.</figcaption></figure>' },
  { id: 'bureau-sup', nom: 'Bureau SUP', fond: '#FFD23F', encre: '#1A1405', sombre: '#2b1503', bref: 'Mon tableau de bord d’étudiant : quel cours maintenant, et où sont mes notes.', git: 'bureau-sup',
    probleme: ['Mon planning était à un endroit, mes cours à un autre. Pour savoir quoi faire et ouvrir la bonne page, il fallait passer de l’un à l’autre plusieurs fois par jour.'],
    fait: ['Une page qui montre le cours du moment, la journée en matin, après-midi et soir, la semaine, et chaque matière reliée à ses cours. Une recherche s’ouvre avec Ctrl K.', 'Un script lit le planning et prépare les données affichées, toutes les deux heures.'],
    decision: ['La page ne pouvait pas lire mon planning directement. Fallait-il réécrire le planning, ou en faire une copie ?', 'J’ai choisi la copie, mise à jour par un script séparé. Les données ont parfois un peu de retard, mais le planning reste intact.'],
    resultat: ['J’en suis à la version 6. Le code est sur GitHub, sans mon emploi du temps ni mes identifiants : ouverte seule, la page s’affiche donc sans données.'] },
  { id: 'cerveau', nom: 'Cerveau', fond: '#F58BB4', encre: '#2A0B1B', sombre: '#33041f', bref: 'Une mémoire pour mon assistant de code, rangée dans cinq notes.',
    probleme: ['Un assistant de code oublie tout entre deux sessions. Il fallait lui réexpliquer mes projets à chaque fois, et chaque explication coûte du temps et des tokens.'],
    fait: ['Un dossier de notes dans Obsidian. L’assistant lit d’abord l’index, qui est court, puis seulement la note dont il a besoin. À la fin d’une session, il écrit ce qui a été fait.'],
    figure: '<ul class="notes"><li>Index<span>La seule note lue à chaque fois : elle dit où trouver le reste.</span></li><li>Préférences<span>Comment je veux que mon assistant travaille.</span></li><li>Projets<span>Les projets en cours et leur état.</span></li><li>Décisions<span>Ce qui a été décidé, et pourquoi.</span></li><li>Journal<span>Quelques lignes par session, pas plus.</span></li></ul>',
    decision: ['Tout noter, ou presque rien ? Une mémoire trop longue coûte aussi cher que de tout réexpliquer.', 'La règle est donc stricte : une information à un seul endroit, trois à cinq lignes par session, et une note qui dépasse 150 lignes est résumée.'],
    resultat: ['Je m’en sers pour tous mes projets, y compris ce site. Le dossier reste privé, parce qu’il parle de mon travail en cours.'] },
]
const bloc = t => Array.isArray(t) ? `<ul>${t.map(x => `<li>${x}</li>`).join('')}</ul>` : `<p>${t}</p>`
const point = (titre, t) => `  <section class="point"><h2>${titre}</h2><div class="texte">${t.map(bloc).join('')}</div></section>`
F.forEach((f, i) => {
  const s = F[(i + 1) % F.length], im = f.image ?? f.id, url = `${SITE}/projets/${f.id}/`
  const html = `<!doctype html>
<html lang="fr" style="--fond:${f.fond};--encre:${f.encre};--sombre:${f.sombre};--apres:${s.fond};--apres-encre:${s.encre}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${f.nom}, un projet de Mouatez Bourabha</title>
<meta name="description" content="${f.bref}"><link rel="canonical" href="${url}"><meta name="robots" content="index, follow"><meta name="author" content="Mouatez Bourabha"><meta name="theme-color" content="${f.sombre}">
<meta property="og:type" content="article"><meta property="og:title" content="${f.nom}"><meta property="og:description" content="${f.bref}"><meta property="og:url" content="${url}"><meta property="og:locale" content="fr_FR"><meta property="og:image" content="${SITE}/partage.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="96x96" href="/favicon.png"><link rel="stylesheet" href="/src/fiche.css">
</head>
<body>
<a class="aller" href="#fiche">Aller au texte</a>
<header class="tete">
  <picture><source media="(max-width: 760px)" srcset="/affiches/${im}-mobile.webp"><img src="/affiches/${im}.webp" alt="" fetchpriority="high"></picture>
  <nav aria-label="Navigation"><a href="/#${f.id}">Retour au portefeuille</a><a href="/#contact">Contact</a></nav>
  <div><h1>${f.nom}</h1><p class="bref">${f.bref}</p></div>
</header>
<main id="fiche">
${point('Le problème', f.probleme)}
${point(f.titre ?? 'Ce que j’ai fait', f.fait)}
${f.figure ? `  ${f.figure}\n` : ''}${f.decision ? point('La décision difficile', f.decision) + '\n' : ''}${point('Le résultat', f.resultat)}
${f.git ? `  <div class="liens"><a class="bouton" href="${GIT}${f.git}">Voir sur GitHub</a></div>\n` : ''}</main>
<a class="suite" href="/projets/${s.id}/"><span>Projet suivant<strong>${s.nom}</strong></span></a>
</body>
</html>
`.replace(/ ([:?!;»])(?=[ <])/g, '\u00a0$1').replace(/« /g, '«\u00a0')
  fs.mkdirSync(`projets/${f.id}`, { recursive: true }); fs.writeFileSync(`projets/${f.id}/index.html`, html)
})
fs.writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...F.map(f => `/projets/${f.id}/`)].map(u => `  <url><loc>${SITE}${u}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>`).join('\n')}\n</urlset>\n`)
