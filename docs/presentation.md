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

Dans `Presentation.html` : flèches pour changer de diapo, L pour passer en anglais, F pour le plein écran.

| Temps | Écran | Français | English |
|---|---|---|---|
| 0:00 | Diapo 1, puis onglet 1 en Lecture ×4 sans ordre | « Il est 7 h, la pluie arrive. Regardez si personne ne décide. À 9 h, l'hôpital manque d'eau. À 10 h 45, 77 morts : c'est perdu. » | "It is 7 a.m. and rain is coming. Watch what happens if nobody decides. By 9, the hospital runs out of water. By 10:45, 77 deaths: we lost." |
| 0:35 | Diapo 2 | « À Douala, les déchets bouchent les caniveaux. Notre ville tient dans une équation : l'état, vos ordres et le hasard donnent l'état suivant. » | "In Douala, waste blocks the drains. Our city fits in one equation: the state, your orders and chance give the next state." |
| 0:50 | Diapo 3 | « Chaque ambulance suit le chemin le plus rapide, calculé par Dijkstra. Ici, trois tours. Deux heures quarante-cinq plus tard, l'eau a coupé les deux routes. » | "Each ambulance takes the fastest route, found with Dijkstra's algorithm. Here, three turns. Two hours and forty-five minutes later, water has cut both roads." |
| 1:10 | Diapo 4 | « Les déchets bouchent, le drain faiblit, l'eau monte, la route ferme, le danger s'accumule. Chaque équation nourrit la suivante. » | "Waste blocks, the drain weakens, water rises, the road closes, danger builds up. Each equation feeds the next." |
| 1:30 | Diapo 5 | « Un curage à 35 crédits, et le drain évacue 7,5 fois plus. Il suffit d'une soustraction pour le prouver. » | "One clearing for 35 credits, and the drain removes 7.5 times more. A subtraction is enough to prove it." |
| 1:45 | Diapo 6 | « Pour comparer deux stratégies, on regarde d'abord les décès. L'argent passe en dernier. » | "To compare two strategies, we look at deaths first. Money comes last." |
| 1:55 | Diapo 7 | « Première intelligence : onze règles qui s'enchaînent et qui expliquent leur conseil. Seules, elles perdent. » | "First intelligence: eleven rules that chain together and explain their advice. Alone, they lose." |
| 2:10 | Diapo 8 | « Seconde intelligence : chaque choix est simulé dans plusieurs futurs, avec la même pluie. On garde celui qui sauve le plus de vies. » | "Second intelligence: each choice is simulated in several futures, with the same rain. We keep the one that saves the most lives." |
| 2:35 | Diapo 9, puis onglet 2 en Lecture ×4 | « Même ville, même pluie. Déchets, pompes, eau potable, évacuation. 25 morts au lieu de 2 450 : mission réussie. » | "Same city, same rain. Waste, pumps, drinking water, evacuation. 25 deaths instead of 2,450: mission accomplished." |
| 3:15 | Diapo 10 | « Sur dix autres parties, notre IA gagne tout, avec 7 décès en moyenne. Le glouton perd tout, avec 333. » | "Over ten other games, our AI wins them all, with 7 deaths on average. The greedy policy loses them all, with 333." |
| 3:35 | Diapo 11 | Chacun dit ce qu'il a fait, puis une limite et la suite. | Each member says what they did, then one limit and the next step. |

Les deux annexes servent aux questions : la liste des algorithmes avec leur fichier, et le tuteur. En secours, `results/domino-echec.mp4` et `results/domino-victoire.mp4`. Les questions probables du jury sont à la fin de `docs/demo.md`.
