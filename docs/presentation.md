# Présentation en 4 minutes : Effet domino

Ordre choisi : le problème, le modèle et ses algorithmes sur les diapos, puis l'échec, la réussite et les résultats dans le jeu. Les chiffres de l'échec et de la réussite ont été obtenus en rejouant la mission dans le jeu avec `demo-domino.mjs`. Le bouton « Démo jury · Effet domino » lance toujours la même partie, donc les mêmes ordres donnent le même résultat.

## Avant de passer

1. Onglet 1 : `RESILIA.html`, « Démo jury · Effet domino », vitesse sur ×4, sans donner d'ordre.
2. Onglet 2 : `RESILIA.html`, « Démo jury · Effet domino ». Jouer la recette ci-dessous jusqu'à 10 h 15, régler la vitesse sur ×4 et s'arrêter là. Ne pas recharger cet onglet.
3. Onglet 3 : `Presentation.html`. Les flèches du clavier changent de diapo.

## Échouer

Lancer « Démo jury · Effet domino », régler la vitesse sur ×4, puis cliquer sur « Lecture » sans donner d'ordre.

| Heure | Ce qui se passe |
|---|---|
| 9 h 00 | L'hôpital n'a plus d'eau : 9 lits sur 36 fonctionnent |
| 10 h 00 | 1 129 personnes attendent des soins, le drain du marché est bouché à 100 % |
| 10 h 45 | 77 décès : la limite de 40 est dépassée |
| 12 h 15 | 532 décès. Mettre en pause ici |
| 18 h 00 | 2 450 décès, mission échouée |

Pomper sans arrêt ne suffit pas non plus : 1 680 décès. L'eau baisse, mais les déchets et le manque d'eau potable continuent de rendre les habitants malades.

## Réussir

Pour chaque ordre, cliquer sur le quartier, puis sur l'intervention. Valider avec le bouton vert. Quand aucun ordre n'est indiqué, valider sans rien choisir.

| Heure affichée | Ordre 1 | Ordre 2 |
|---|---|---|
| 7 h 00 | Gare, Collecter | Marché, Collecter |
| 7 h 15 | Marché, Évacuer vers École | Centre, Collecter |
| 7 h 30 | Marché, Pomper | Bas-fond, Pomper |
| 7 h 45 | Rive, Pomper | |
| 8 h 00 | aucun | |
| 8 h 15 | Plateau, Livrer | Marché, Évacuer vers École |
| 8 h 30 | Marché, Pomper | Centre, Collecter |
| 8 h 45 | Marché, Collecter | |
| 9 h 00 | Bas-fond, Pomper | Rive, Pomper |
| 9 h 15 | Bas-fond, Livrer | |
| 9 h 30 et 9 h 45 | aucun | |
| 10 h 00 | Marché, Secourir | Marché, Évacuer vers École |
| À partir de 10 h 15 | Lecture en ×4 jusqu'à 18 h | |

Résultat : victoire de rang C, 25 décès pour une limite de 40, 145 personnes en refuge, 12 patients sauvés sur 12 demandés, 710 crédits restants. Les 12 patients sont juste au seuil : un ordre oublié peut faire perdre.

L'idée à retenir : enlever les déchets d'abord, pomper avant que l'eau s'installe, livrer de l'eau potable, évacuer tôt.

## Script

Dans `Presentation.html` : flèches pour changer de diapo, L pour passer en anglais, F pour le plein écran. La présentation ne contient aucun chiffre du jeu. L'échec, la réussite et les résultats se montrent ensuite dans le jeu.

| Temps | Écran | Français | English |
|---|---|---|---|
| 0:00 | Diapo 1 | « Déchets, chaleur, incendies, inondations. Comment protéger une ville quand tout arrive en même temps ? » | "Waste, heat, fires, floods. How do you protect a city when everything strikes at once?" |
| 0:08 | Diapo 2 | « Un caniveau bouché, une route sous l'eau, et l'ambulance n'arrive plus. Il faut savoir où agir en premier. » | "One blocked drain, one flooded road, and the ambulance cannot get through. We need to know where to act first." |
| 0:20 | Diapo 3 | « Nous décrivons la ville par douze éléments : ce qui la compose, ce qui la fait changer, ce qui permet de décider. » | "We describe the city with twelve elements: what it is made of, what makes it change, what makes decisions possible." |
| 0:32 | Diapo 4 | « Une équation donne l'état suivant à partir de l'état actuel, des décisions et du hasard. » | "One equation gives the next state from the current state, the decisions and chance." |
| 0:42 | Diapo 5 | « L'eau et le feu avancent de case en case. C'est assez précis pour voir la rue coupée, assez rapide pour simuler beaucoup de futurs. » | "Water and fire move cell by cell: precise enough to see the street that is cut, fast enough to simulate many futures." |
| 0:55 | Diapo 6 | « Quand le courant manque, un partage égal prive aussi l'hôpital. Nous servons par priorité. » | "When power is short, equal shares also starve the hospital. We serve by priority." |
| 1:05 | Diapo 7 | « Pourquoi Dijkstra ? Un parcours en largeur compte les routes et ignore les bouchons. Dijkstra garantit le trajet le plus rapide. » | "Why Dijkstra? Breadth-first search counts roads and ignores traffic. Dijkstra guarantees the fastest trip." |
| 1:20 | Diapo 8 | « Chaque équation nourrit la suivante. Une soustraction montre ce que rapporte un curage. » | "Each equation feeds the next. One subtraction shows what clearing a drain brings." |
| 1:32 | Diapo 9 | « Une somme pondérée donnerait un prix à la vie. Nous comparons les vies d'abord. » | "A weighted sum would put a price on life. We compare lives first." |
| 1:42 | Diapo 10 | « Le chaînage avant enchaîne les règles et explique chaque alerte. » | "Forward chaining links the rules and explains every alert." |
| 1:52 | Diapo 11 | « Le glouton ne voit que le coup suivant. Le faisceau voit plus loin, mais pas assez. » | "Greedy only sees the next move. Beam search sees further, but still not far enough." |
| 2:04 | Diapo 12 | « Monte-Carlo essaie chaque décision dans plusieurs futurs, avec la même pluie pour toutes. » | "Monte Carlo tries each decision in several futures, with the same rain for all." |
| 2:19 | Diapo 13 | « BKT estime ce que la personne maîtrise, FSRS choisit quand réviser. » | "BKT estimates what the person has mastered, FSRS picks when to review." |
| 2:29 | Diapo 14 | « Comprendre la chaîne, c'est savoir où la couper. Voyons-le. » | "Understand the chain, and you know where to break it. Let us see it." |
| 2:35 | Onglet 1, Lecture ×4 sans ordre | « Personne ne décide. L'hôpital manque d'eau, puis la limite est dépassée : mission échouée. » | "Nobody decides. The hospital runs out of water, then the limit is passed: mission failed." |
| 3:00 | Onglet 2, Lecture ×4 | « Même ville, même pluie, avec les bons ordres : déchets, pompes, eau potable, évacuation. » | "Same city, same rain, with the right orders: waste, pumps, drinking water, evacuation." |
| 3:20 | Pendant la lecture | « Nous avons comparé cinq stratégies sur dix parties identiques. L'IA gagne les dix, les autres aucune. » | "We compared five strategies on ten identical games. The AI wins all ten, the others none." |
| 3:40 | Écran de victoire | « Mission réussie. Merci. » | "Mission accomplished. Thank you." |

Le règlement demande de déclarer les assistants IA. Ils ne figurent plus sur les diapos : ils sont dans le `README.md`, et il faut le dire si le jury pose la question (Codex et Claude Code pour le code, Gemini pour l'image de la ville).

En secours : `results/domino-echec.mp4` et `results/domino-victoire.mp4`. Les questions probables du jury sont à la fin de `docs/demo.md`.
