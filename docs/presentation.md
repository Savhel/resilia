# Présentation en 4 minutes : Effet domino

Ordre choisi : l'échec, le contexte, les formules, la réussite, les résultats. Les chiffres de l'échec et de la réussite ont été obtenus en rejouant la mission dans le jeu avec `demo-domino.mjs`. Le bouton « Démo jury · Effet domino » lance toujours la même partie, donc les mêmes ordres donnent le même résultat.

## Avant de passer

1. Onglet 1 : `RESILIA.html`, sur l'accueil.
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

| Temps | Écran | Français | English |
|---|---|---|---|
| 0:00 | Onglet 1, Lecture ×4 sans ordre | « Il est 7 h, la pluie arrive. Regardez ce qui se passe si personne ne décide. À 9 h, l'hôpital manque d'eau. À 10 h 45, nous dépassons 40 morts : c'est perdu. » | "It is 7 a.m. and rain is coming. Watch what happens if nobody decides. By 9, the hospital runs out of water. By 10:45 we pass 40 deaths: we lost." |
| 0:35 | Diapo 1 | « À Douala, les caniveaux bouchés par les déchets aggravent les inondations. RESILIA apprend à voir ces enchaînements. » | "In Douala, drains blocked by waste make floods worse. RESILIA teaches players to see these chains." |
| 1:05 | Diapo 2 | « Toute la ville tient dans une équation : l'état suivant dépend de l'état actuel, de nos ordres et du hasard. » | "The whole city fits in one equation: the next state depends on the current state, our orders and chance." |
| 1:20 | Diapo 3 | « Les déchets bouchent le drain, l'eau monte, le danger s'accumule pour chaque habitant. Curer rapporte exactement D max fois l'obstruction retirée. » | "Waste blocks the drain, water rises, and danger builds up for each resident. Clearing gains exactly D max times the blockage removed." |
| 1:50 | Diapo 4 | « L'IA simule chaque choix dans plusieurs futurs et garde celui qui cause le moins de décès. » | "The AI simulates each choice in several futures and keeps the one with the fewest deaths." |
| 2:15 | Onglet 2, Lecture ×4 | « Même ville, même pluie, mais dix tours d'ordres bien placés : déchets, pompes, eau potable, évacuation. 25 morts au lieu de 2 450 : mission réussie. » | "Same city, same rain, but ten turns of well-placed orders: waste, pumps, drinking water, evacuation. 25 deaths instead of 2,450: mission accomplished." |
| 3:00 | Diapo 5 | « Sur dix autres parties, le glouton perd toujours. Notre IA gagne les dix, avec 7 décès en moyenne. » | "Over ten other games, the greedy policy always loses. Our AI wins all ten, with 7 deaths on average." |
| 3:30 | Diapo 6 | Savio présente la simulation et l'IA, Christian l'interface 3D et l'évaluation, puis les limites. | Savio covers the simulation and AI, Christian the 3D interface and evaluation, then the limits. |

Secours : `results/domino-echec.mp4` et `results/domino-victoire.mp4`. Les questions probables du jury sont à la fin de `docs/demo.md`.
