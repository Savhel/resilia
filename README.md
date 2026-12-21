# RESILIA : douze heures pour protéger la ville

*[English version](README.en.md)*

À Douala, les caniveaux bouchés par les déchets aggravent les inondations. RESILIA fait vivre ce problème au joueur, qui dirige les secours d'une ville fictive inspirée du Cameroun. Équipe **Secure Shell**, AI Game Jam 2026/27.

## Installation et commandes

Ouvrir `RESILIA.html` par double-clic dans Chrome. Le jeu tient dans ce fichier et fonctionne sans Internet.

- Souris : cliquer sur un quartier, choisir une intervention, puis valider. Molette pour zoomer, glisser pour déplacer la vue, clic droit pour tourner autour de la ville.
- Clavier : flèches pour parcourir la carte, Entrée pour valider, Échap pour annuler, Espace pour la pause.
- Deux ordres au maximum par tour de 15 minutes, de 6 h à 18 h, soit 48 tours.
- La mission est gagnée avec 40 décès au plus et tous ses objectifs atteints. Le rang va de S à D, et D est une défaite.

Pour reconstruire le jeu (Node 20 ou plus récent) :

```sh
npm ci
npm run build      # produit RESILIA.html
npm test           # moteur, IA et tuteur
npm run browser    # parties dans Chrome hors ligne
npm run evaluate   # IA contre les politiques de référence
npm run dev        # serveur de développement
```

## Architecture

Le [diagramme et le déroulement d'un tour](docs/architecture.md) sont dans docs.

| Fichier | Rôle |
|---|---|
| `city.json` | Données de la ville : population, réseaux, coûts |
| `engine.ts` | Simulation : eau, feu, électricité, routes, soins |
| `ai.ts` | 11 règles expertes, glouton, ancienne recherche en faisceau |
| `rollout.ts` | Planificateur des missions A à H et ACG |
| `cascade.ts` | Planificateur de la mission X |
| `worker.ts` | Calcul de l'IA en arrière-plan |
| `main.ts` | Interface et déroulement des parties |
| `world.ts` | Ville 3D : relief, routes, canaux, bâtiments |
| `scene3d.ts` | Eau, feu, déchets, pluie, véhicules, caméra |
| `map.ts` | Carte 2D de secours, sans accélération graphique |
| `tutor.ts` | Mode Académie : suivi des acquis et révisions |
| `evaluate.ts` | Évaluation |
| `docs/concept-card.md` | [Fiche du concept](docs/concept-card.md) |
| `Presentation.html` | Diapos, avec le [script de 4 minutes](docs/presentation.md) |

## Composant d'IA

Le conseiller propose jusqu'à deux ordres par tour. Il part de règles expertes et d'un choix glouton, simule chaque option sur 16 tours (10 pour X), puis rejoue les meilleures sur plusieurs météos possibles. Cette technique s'appelle le *rollout*.

- Entrée : l'état visible de la ville et les prévisions à quatre tours. L'IA ne reçoit ni la graine ni les tirages futurs.
- Sortie : les ordres, le plan envisagé, une alternative et le critère qui les départage.
- Raison du choix : un habitant en attente de soins meurt après 8 ou 12 tours. Une IA qui regarde moins loin ne voit pas les décès qu'elle cause, et notre première version perdait contre le glouton pour cette raison.
- Seconde technique : le mode Académie estime ce que le joueur maîtrise (BKT) et programme ses révisions (FSRS).

## Évaluation

Chaque politique joue les mêmes parties, avec les mêmes tirages. L'IA a 400 ms par décision, comme dans le jeu. Les graines commencent à 301. Celles qui ont servi à régler X vont de 1 à 5.

| Mission | Hasard | Glouton | Règles expertes | IA |
|---|---:|---:|---:|---:|
| A | 0/5 · 1227,4 | 5/5 · 0,0 | 5/5 · 0,0 | 5/5 · 0,0 |
| B | 3/5 · 3,0 | 5/5 · 0,0 | 5/5 · 7,0 | 5/5 · 0,0 |
| C | 0/5 · 369,8 | 5/5 · 0,0 | 5/5 · 0,0 | 5/5 · 0,0 |
| D | 0/5 · 17,6 | 5/5 · 0,0 | 5/5 · 0,0 | 5/5 · 0,0 |
| E | 0/5 · 0,0 | 5/5 · 0,0 | 5/5 · 0,0 | 5/5 · 0,0 |
| F | 0/5 · 92,0 | 5/5 · 37,0 | 5/5 · 37,0 | 5/5 · 37,0 |
| G | 0/5 · 1573,8 | 5/5 · 0,0 | 5/5 · 0,0 | 5/5 · 0,0 |
| H | 0/5 · 343,6 | 4/5 · 0,0 | 5/5 · 0,0 | 5/5 · 0,0 |
| ACG | 0/10 · 2112,1 | 3/10 · 127,0 | 6/10 · 79,3 | 10/10 · 2,4 |
| X | 0/10 · 1771,3 | 0/10 · 333,5 | 0/10 · 257,5 | 10/10 · 7,4 |

Une case indique les victoires, puis les décès moyens. B et G sont jouées dans leur variante, cochée par défaut.

L'IA gagne toutes les parties mesurées. L'écart se voit sur les missions qui combinent plusieurs crises : sur X, elle compte 7,4 décès en moyenne contre 333,5 pour le glouton, qui perd les dix parties. Les règles écrites pour X, jouées sans simulation, perdent aussi les dix (48 décès). Sur les missions à une seule crise, les règles gagnent déjà partout, et l'IA apporte surtout une dépense égale ou plus faible.

Mesures brutes : [evaluation.csv](results/evaluation.csv), [evaluation.md](results/evaluation.md).

## Équipe

- Savio Tsafack Fotso : simulation et IA (`engine.ts`, `ai.ts`, `rollout.ts`, `cascade.ts`)
- Christian Voukeng Djiokeng : interface, tests et évaluation (`main.ts`, `world.ts`, `scene3d.ts`, `map.ts`, `test.ts`, `evaluate.ts`)

## Réutilisation

| Élément | Usage | Licence |
|---|---|---|
| ts-fsrs 5.4.2 | Calendrier des révisions | [MIT](docs/LICENCE-ts-fsrs.txt) |
| Three.js 0.188.0 | Rendu 3D | MIT |
| Lucide 1.94.0 | Icônes | ISC |
| KaTeX | Formules des diapos | MIT |
| Manrope, Barlow Condensed (Fontsource) | Polices | OFL 1.1 |
| Vite, tsx, Prettier, types Node | Outils de développement | MIT |
| TypeScript, Playwright | Typage, tests dans Chrome | Apache 2.0 |
| `ville.png` | Image de la carte 2D de secours, générée avec Gemini | Conditions d'utilisation de Google |

La réflexion vient de l'équipe : le problème, le scénario, la modélisation et les choix de conception. Les assistants d'IA ont servi à générer le code et les documents, et ont proposé certaines solutions techniques, que l'équipe a retenues.

Assistants de programmation : OpenAI Codex a écrit la première version du jeu, des tests et de la documentation. Claude Code a écrit la ville 3D (`world.ts`, `scene3d.ts`), le planificateur `rollout.ts`, l'évaluation et la mise à jour de la documentation.

## Limites, risques et suite

- Les chiffres de la ville sont inventés. Le jeu ne doit pas servir à conduire de vrais secours.
- La vue 3D agrandit la hauteur de l'eau et la taille des déchets pour qu'on les voie. Les valeurs exactes sont dans le panneau de droite.
- L'évaluation porte sur la difficulté standard, avec 5 ou 10 parties par mission.
- Un joueur peut suivre l'IA sans réfléchir. L'écran « Et si ? » compare donc son choix à celui du conseiller.
- Les gains d'apprentissage n'ont pas été mesurés auprès de joueurs.
- B et G n'ont pas de solution connue dans leur version d'origine.
- Suite envisagée : calibrer la ville avec des données réelles de Douala, faire tester le jeu par des élèves, puis envoyer les alertes par Telegram. Le jeu exporte déjà ses parties en JSON, lisibles dans `Relecture.html`.
