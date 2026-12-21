# RESILIA — Prompt maître pour Codex

**Fichier autonome · AI Game Jam 2026/27 · Cameroun · Jeu de stratégie et de gestion de crises urbaines**

Pour lancer le travail, joins ce fichier à Codex dans le dépôt du projet et envoie cette instruction.

> Lis intégralement le prompt maître RESILIA et ses annexes. Exécute la mission dans ce dépôt dès que la période de développement autorisée est ouverte. Construis le jeu, lance-le, joue des parties de contrôle, corrige les défauts et fournis les preuves de test. Commence par inspecter le dépôt puis avance jusqu’à la livraison sans attendre mon accord entre les étapes.

---

## 1. Mission confiée à Codex

Tu es responsable du développement de RESILIA, un jeu de stratégie 2D en français. Le joueur dirige les secours dans une ville fictive inspirée du Cameroun. Il peut donner deux ordres par tour. Chaque ordre mobilise un moyen, du temps et un budget. Une décision prise au marché peut déterminer si l’hôpital continuera à fonctionner quelques tours plus tard.

**Expérience recherchée.** En moins d’une minute, un nouveau joueur doit savoir où se situe la menace, combien de temps il reste, ce qu’il peut faire et ce qu’il sacrifie. À la fin de la partie, il doit pouvoir expliquer une décision qu’il prendrait différemment.

Travaille directement dans le dépôt. Livre une application jouable, ses sources, ses tests, ses données et une démonstration reproductible. Un plan, des maquettes ou un écran d’accueil isolé ne constituent pas une livraison.

### Sources et arbitrages

- L’annexe A reproduit le modèle mathématique v2 complet, issu de RESILIA_Modele_mathematique_12_parties.md. Elle fait autorité sur les équations, paramètres, missions, règles et mesures.
- L’annexe B reprend les exigences d’architecture et la grille du jury de RESILIA_Modelisation_formelle.md. Le présent prompt précise la réalisation, la direction artistique et la vérification. Aucune autre pièce jointe n’est requise.
- Lis le fichier jusqu’au marqueur final. En cas de limite d’affichage, lis-le par sections. Dresse une matrice courte dans docs/traceabilite.md reliant chacune des douze parties à ses modules, tests et preuves. Passe ensuite directement au développement.
- Inspecte les consignes du dépôt, l’état Git, les fichiers existants, les dépendances et les outils disponibles. Préserve les changements de l’équipe. Si un projet existe, réutilise ce qui fonctionne. Ne publie rien à l’extérieur.
- Respecte le règlement remis à l’équipe. Aucun code spécifique au challenge avant 9 h le jour de la compétition. La construction est prévue de 9 h à 15 h. Si le lancement intervient explicitement avant l’ouverture, limite le travail à la lecture et à l’organisation autorisée. Ne déduis pas une date de compétition du seul millésime.
- En cas d’ambiguïté, choisis l’interprétation minimale compatible avec les invariants, note-la dans docs/decisions.md et ajoute un test. N’ajuste jamais discrètement les règles pour obtenir une victoire ou favoriser l’IA.

## 2. Première minute et direction artistique

Ouvre sur la ville et une mission immédiatement accessible. Le bouton principal « Prendre le commandement » lance A. Le sélecteur permet d’ouvrir directement X pour le jury. Prévois une reprise de partie locale et un accès discret au tutoriel.

**Première décision.** À l’ouverture de A, cadre le marché et le bas-fond. Affiche les valeurs initiales réellement lues dans le moteur et l’heure des pluies annoncées. En sélectionnant le marché, le joueur voit le drainage, la population exposée et les moyens mobilisables. Un survol ou une sélection de « Curer » montre le trajet, le coût, la fin estimée et son effet attendu. Autorise une autre réponse, y compris attendre. Après validation, fais apparaître le changement sur la carte et dans le journal.

**Carte.** Compose une ville originale illustrée en vue aérienne légèrement oblique. Conserve une projection inversible entre pixels et cellules. Donne une silhouette identifiable à chaque lieu, des reliefs au nord, un marché aux toits colorés au sud, des canaux, une gare, des rues et des équipements reconnaissables. La carte doit occuper au moins 60 % de la surface utile en jeu sur ordinateur. Masque le quadrillage technique par défaut. Affiche-le à la demande.

**Lisibilité.** Utilise des terrains clairs, des panneaux bleu nuit, du turquoise pour les services disponibles, de l’ambre pour les échéances et du rouge pour les dangers immédiats. Combine symboles, texte, motifs et couleur. Évite les panneaux décoratifs, les icônes emoji à la place des véhicules et les grandes fenêtres qui masquent la crise. Prévois des sprites originaux dessinés localement ou des ressources libres dont la licence est vérifiée.

**Mouvement et son.** Anime les déplacements sur les segments réels, les changements de hauteur d’eau, les panaches et les feux de circulation. Les véhicules bloqués s’arrêtent réellement. Les effets se fondent sur l’état simulé. Ajoute des signaux audio brefs, désactivables, après interaction de l’utilisateur. Respecte la réduction des animations. La vitesse graphique ne change jamais les résultats physiques.

**Commandes.** Prévoir zoom centré sur le pointeur, déplacement de la carte, recentrage, sélection au clavier et à la souris, Espace pour la pause en mode continu, Échap pour annuler la sélection, Entrée pour valider si le foyer n’est pas dans un champ. Empêcher la double validation. Afficher les deux emplacements d’ordre, le budget après validation et le motif précis de chaque indisponibilité. Un ordre conseillé reste modifiable jusqu’à confirmation.

## 3. Architecture et contrats à respecter

Par défaut, utilise TypeScript en mode strict, Vite, Canvas 2D pour la carte, HTML et CSS pour les commandes accessibles, Web Worker pour la recherche, IndexedDB pour la sauvegarde et ts-fsrs compatible FSRS-6. Préfère Vitest et Playwright pour les tests si le dépôt ne possède pas déjà d’équivalents. Verrouille les versions installées. Cible principale, MacBook Air M1, navigateur de bureau, 1 280 × 800 et 1 440 × 900. Fonctionnement local sans clé API, serveur distant, CDN ou police externe.

Sépare les données des règles. Construis une seule transition pure partagée par les humains, les agents, les relectures et le banc d’essai. Les noms ci-dessous sont des contrats indicatifs.

| Contrat | Résultat attendu |
|---|---|
| createGame(config, seed) | État initial validé et source de perturbations privée |
| observe(state) | Copie publique sans graine, table future ni événements non annoncés |
| legalOrders(observation) | Ordres candidats et raisons des blocages |
| validateBatch(state, orders) | Validation atomique des coûts, ressources, routes et réservations |
| step(state, orders, events) | État suivant, événements, bilans de matière et métriques |
| advise(observation, options) | Ordres, règle déclenchée, alternative, conséquences estimées, profondeur et latence |
| replay(snapshot, journal) | Reconstruction déterministe sans écriture pédagogique |
| evaluate(policy, mission, difficulty, seeds) | Résultats bruts par partie, puis comparaison appariée |

Utilise des identifiants stables, un format de sauvegarde versionné et une horloge injectable. Le Worker reçoit uniquement l’observation. Ignore ses réponses périmées grâce à un identifiant de partie et de tour. Un échec de sauvegarde ou un conseil lent ne doit pas bloquer une partie. Conserve une version exécutable sans navigateur pour les simulations en série.

### Points à résoudre explicitement dès les premiers tests

1. La pluie apparaît dans les équations d’eau, de feu et de terrain. Utilise des noms distincts pour la pluie, le risque sanitaire, le stock potable et l’eau de surface. Typage et unités doivent empêcher de les confondre.
2. Les symboles de l’annexe sont locaux. Le débit de drainage retiré ne peut pas dépasser l’eau disponible. Fais les flux à partir d’une photographie immuable. Vérifie les bilans avant tout arrondi.
3. En cas de contradiction entre un seuil narratif et la formule de santé, teste le tour exact d’admission et documente la convention de l’annexe. Une place réservée ne peut jamais servir deux fois.
4. Pour la mission X, distingue les paramètres initiaux cumulés des critères de victoire propres à X. Ne cumule pas les conditions de réussite de A, C, D et F.
5. En relecture, partage les tirages extérieurs et recalcule les conséquences qui dépendent des actions. Ne réinjecte pas le résultat d’une catastrophe qui aurait pu être évitée.
6. Teste la faisabilité des objectifs avec des traces gagnantes. Si un objectif semble impossible, vérifie d’abord le moteur, puis isole la cause. Conserve la configuration de référence et propose séparément une variante versionnée, clairement identifiée.

## 4. IA et tuteur visibles en jeu

Implémente les règles R1 à R11, leur fermeture logique et la provenance des faits. Le planificateur explore des séquences légales à horizon glissant par recherche en faisceau et simulations Monte-Carlo selon la partie 10. L’agent expert reste disponible comme référence et repli identifié.

Dans le panneau « Pourquoi ce conseil ? », afficher la donnée observée, la conséquence anticipée, le choix proposé et une autre action réellement évaluée. Montrer le nombre de simulations, la profondeur atteinte et l’incertitude. Proposer « Préparer ces ordres » et « Garder mon choix ». Un désaccord avec le conseiller n’entraîne aucune pénalité pédagogique.

Le mode « Et si ? » présente deux cartes synchronisées ou un curseur commun entre les deux évolutions, à partir du même état. Séparer visuellement la partie réelle des deux branches simulées. Si le joueur obtient un meilleur résultat, l’afficher aussi clairement que dans le cas inverse.

En Académie, implémente les cinq compétences, les dix cartes, BKT, FSRS, les explications et la persistance de la partie 11. Un essai indépendant met à jour une seule compétence une seule fois. Un indice, une relecture ou un saut n’est pas une erreur. Les révisions reposent sur l’heure civile. Le mode Défi ne doit pas être interrompu par les cartes. Une démonstration synthétique du STI reste isolée des profils réels.

## 5. Ordre de réalisation

Conserve une version jouable à chaque étape. Poursuis les étapes dans l’ordre sans demander de validation intermédiaire. Si le temps est contraint, protège le fonctionnement de la démonstration et signale précisément les écarts.

| Étape | Critère de sortie |
|---|---|
| 1. Partie A complète | Le joueur donne des ordres sur la carte, constate leurs effets, finit 48 tours, obtient un bilan et peut recommencer |
| 2. IA et évaluation | Le conseil provient d’une recherche effective. Une comparaison glouton contre planificateur produit des résultats mesurés. Le diagramme et le README existent |
| 3. B à H puis X | Les huit dynamiques et les cascades utilisent le même moteur. Chaque mission a des objectifs, des ressources et des conséquences observables |
| 4. Expérience complète | Académie, Mission, Défi, Crises en cascade, bac à sable, sauvegarde, « Et si ? », explications et finitions graphiques fonctionnent |
| 5. Livraison | Tests et compilation exécutés, démonstration locale vérifiée, résultats exportés, limites documentées, sauvegarde de démonstration préparée |

Les cinq exigences M1 à M5 sont prioritaires. Vise S1 à S4. Pour S5, si le cœur est validé, crée un visualiseur indépendant qui importe une relecture JSON versionnée et affiche chronologie et services. Teste l’échange de bout en bout avant de le revendiquer.

## 6. Vérifier le jeu comme un joueur et comme un évaluateur

- Automatise tous les tests de la partie 12. Ajoute des cas limites sur les seuils, la fermeture d’un axe pendant un trajet, les ordres concurrents, les stocks et les admissions. Compare le planificateur à l’énumération exhaustive sur le petit cas déterministe prévu.
- Joue dans le navigateur. Lance A, prépare puis annule un ordre, tente une combinaison interdite, valide une intervention légale, vérifie le débit unique, accélère, mets en pause, sauvegarde, recharge et termine. Relance ensuite la même graine et vérifie la relecture.
- Joue X et vérifie au moins une chaîne causale sur plusieurs tours avec les valeurs avant et après. Compare le conseil à l’alternative. Vérifie en Académie la première réponse, l’échéance, la persistance après rechargement et l’absence de double mise à jour.
- Examine des captures de l’ouverture, d’un tour chargé, du panneau de conseil et du bilan aux deux tailles cibles. Corrige les chevauchements, petites polices, zones cliquables décalées, erreurs console et boutons inactifs. Vérifie le lancement depuis le serveur local après désactivation d’Internet.
- Exécute au minimum X sur les graines 101 à 105 avec le glouton et RESILIA en calcul fixe. Archive les dix lignes brutes et les écarts par paire. Lance la campagne étendue si les ressources le permettent. Distingue les résultats réellement obtenus des campagnes restant à lancer. Ne choisis pas les graines selon les résultats.
- Mesure le temps de calcul, les profondeurs et les replis. Indique la machine réellement utilisée. La cible de 300 ms sur M1 ne peut être déclarée validée sur une autre machine. Si tu ne peux pas tester une dimension, indique le blocage et ce qui reste à vérifier.

## 7. Livraison et présentation au jury

Fournis dans le dépôt des commandes reproductibles pour installation, lancement, tests, compilation, comparaison courte et campagne complète. Vérifie les commandes inscrites dans le README. Ajoute les fichiers suivants ou leurs équivalents clairement identifiés.

- README.md avec problème local, installation, contrôles, architecture, fonctionnement de l’IA, évaluation, limites, répartition réelle du travail, bibliothèques, ressources, licences et assistants IA employés. Indiquer « à renseigner par l’équipe » pour les identités inconnues.
- docs/architecture.md avec diagramme Mermaid correspondant aux modules réels, docs/traceabilite.md et docs/decisions.md.
- results/ avec CSV bruts, résumé par mission et graine, paramètres, versions et traces de relecture. Conserver aussi les contre-performances.
- docs/demo.md avec déroulé de trois minutes. Montrer d’abord un choix difficile, puis sa conséquence, la recommandation expliquée, la comparaison mesurée et enfin ce que le joueur apprend. Ajouter une sauvegarde locale qui ouvre directement la situation démontrée et des captures de secours.
- Un build local testé et les sources nécessaires pour le reproduire. Aucun service payant ni identifiant privé.

**Réponse finale attendue de Codex.** Indique comment jouer immédiatement, puis ce qui a été implémenté et testé. Donne les résultats chiffrés disponibles, les chemins des preuves, les limites et les éventuels écarts au modèle. Distingue chaque critère vérifié, partiel ou non testé. Ne conclus pas à une victoire en compétition ou à une efficacité pédagogique à partir de quelques parties.

---

# Annexe A — Référence mathématique intégrale

# RESILIA — Modèle mathématique du jeu et de son intelligence artificielle

**Document autonome · Version 2.0 · AI Game Jam 2026/27 · Cameroun**

> Deux ordres sont possibles avant la pluie. Quel choix protège le mieux les habitants sur les douze prochaines heures, compte tenu du coût, du trajet des secours et de l’incertitude météo ?

La partie 1 définit le problème d’optimisation. Les parties 2 à 7 construisent sa fonction de transition. La partie 8 définit le résultat d’une partie. Les parties 9 et 10 décrivent deux méthodes de décision. La partie 11 formalise le jeu et l’apprentissage. La partie 12 précise comment mettre les hypothèses à l’épreuve.

**Lecture des formules.** Les équations sont en LaTeX dans des blocs Markdown délimités par deux signes dollar. Chaque groupe est accompagné d’une explication en français. Les repères entre parenthèses, par exemple (6.2), identifient les équations dans le texte. Les valeurs numériques sont des conventions ludiques synthétiques. Elles restent à calibrer par des parties d’essai.

| Partie | Contenu |
|---:|---|
| 1 | Formalisation générale du problème |
| 2 | Modélisation mathématique de la ville |
| 3 | Modélisation de la population et des infrastructures |
| 4 | Modélisation des ressources et des interventions |
| 5 | Modélisation individuelle des huit crises |
| 6 | Modélisation des interactions et des crises en cascade |
| 7 | Modélisation du temps, de l’incertitude et des événements |
| 8 | Modélisation des objectifs, des contraintes et du score |
| 9 | Modélisation du système expert |
| 10 | Modélisation de l’agent intelligent de planification |
| 11 | Modélisation du jeu et du tuteur intelligent |
| 12 | Évaluation scientifique et validation expérimentale |

## 1. Formalisation générale du problème

### 1.1 Objet de la décision

Une politique municipale $\pi$ transforme les observations accessibles à chaque tour en une combinaison d’interventions. Le joueur peut suivre cette politique ou la modifier. L’agent doit comparer les effets différés des ordres en respectant les mêmes contraintes et la même information que le joueur.

Une partie est un processus de décision à horizon fini. On note

$$
\mathcal M=(\mathcal X,\mathcal G,\mathcal S,\mathcal A,P,O,J,H),\quad\quad
S_{t+1}=F(S_t,a_t,\xi_t),\quad a_t\in\mathcal A(S_t).
$$

- $\mathcal X$ est la grille, $\mathcal G$ le jeu de graphes. $S_t$ contient les champs physiques, réseaux, habitants, stocks, équipes, missions en cours, commandes persistantes, événements déjà réalisés, compteurs et horloge.
- $O_t$ expose l’état courant et les distributions de prévision. Les tirages futurs et la graine de la partie sont privés au moteur. $P$ est la loi induite par $F$ et les perturbations $\xi_t$.
- $a_t$ est un ensemble de zéro à deux ordres compatibles. Passer est légal. $J$ classe les trajectoires. Le profil du joueur est séparé de l’état physique.
- $H=48$ tours de 15 minutes, départ à 06 h 00, fin à 18 h 00. Le tour $t=0$ couvre 06 h 00–06 h 15. Tous les intervalles écrits [a,b] incluent leurs bornes. Un débit indiqué « par tour » inclut déjà ces 15 minutes.
- Par défaut, la partie attend la validation du joueur. En mode continu, 5 secondes réelles par tour à ×1, pause et vitesses ×2 ou ×4. Les animations interpolent les positions sans modifier la simulation.
- $[x]_+=\max(0,x)$, $c(x)=\min(1,[x]_+)$, $s(f,d)=1$ si $d=0$, sinon $c(f/d)$. Réels en double précision, personnes et tours entiers. Aucun arrondi avant affichage sauf indication explicite. Égalités départagées par identifiant croissant.

### 1.2 État suffisant et mémoire

**(1.1) Décomposition de l’état.** On mémorise également les engagements passés qui auront des effets futurs.

$$
S_t=(t,X_t,Y_t,N_t,I_t,R_t,B_t,L_t,Z_t,M_t).
$$

| Bloc | Contenu minimal |
|---|---|
| X | Eau de surface, intensité du feu, combustible et débris par cellule |
| Y | Déchets, obstruction, eau potable, saturation du sol et files routières |
| N | Position, santé, exposition et attente de chaque habitant |
| I | Intégrité et disponibilité des équipements et des liaisons |
| R | Position, chargement et disponibilité des véhicules |
| B | Budget en crédits |
| L | Missions engagées, réservations, trajets et durées restantes |
| Z | Régime météorologique et calendrier des événements du scénario |
| M | Maxima, cumuls et compteurs nécessaires au bilan |

Deux cartes visuellement identiques peuvent conduire à des résultats différents si une pompe arrive dans un tour sur la première et dans cinq tours sur la seconde. Le bloc L supprime cette ambiguïté. Le calendrier complet appartient au simulateur. Seule sa projection autorisée est visible.

**(1.2) Programme de décision.** En notant $\mathcal H_t=(O_0,a_0,\ldots,O_t)$ l’historique public, on cherche

$$
\pi^\star\in\arg\min_{\pi\in\Pi}^{\mathrm{lex}}
\mathbb E_{\xi}\!\left[J(S_{0:H},a_{0:H-1})\mid S_0\right],
\qquad a_t=\pi_t(\mathcal H_t)\in\mathcal A(S_t).
$$

La politique est non anticipative. Deux historiques publics identiques imposent la même décision pour une politique déterministe, même si la suite des pluies diffère. Le moteur complet est markovien avec le calendrier inclus. Pour le joueur, les événements cachés induisent une observation partielle. Le planificateur de la partie 10 approxime cet objectif.

## 2. Modélisation mathématique de la ville

### 2.1 Grille et quartiers

Grille de 24 × 24 cellules carrées de 50 m de côté, soit 2 500 m² par cellule. Origine au nord-ouest, x vers l’est, y vers le sud, indices de 0 à 23. Les voisins physiques partagent un côté. Le quartier vaut $i=3\lfloor y/8\rfloor+\lfloor x/8\rfloor$. Son nœud est $(8(i\bmod3)+4,8\lfloor i/3\rfloor+4)$. Les noms désignent des secteurs fictifs.

| i | Secteur | Habitants | Assistés | Altitude de base m | Drainage mm/tour | Pente normalisée | Équipement au nœud |
|---|---|---:|---:|---:|---:|---:|---|
| 0 | Collines | 360 | 72 | 34 | 7 | 0,95 | Refuge nord, 240 places |
| 1 | Gare | 480 | 72 | 22 | 6 | 0,45 | Dépôt de collecte et centre de tri |
| 2 | Plateau | 320 | 64 | 24 | 6 | 0,70 | Centrale |
| 3 | École | 420 | 105 | 15 | 5 | 0,30 | Refuge ouest, 240 places |
| 4 | Centre | 600 | 90 | 12 | 5 | 0,20 | Base des secours |
| 5 | Santé | 300 | 90 | 10 | 5 | 0,20 | Hôpital, 36 lits |
| 6 | Bas-fond | 500 | 125 | 3 | 3 | 0,10 | Embarcadère |
| 7 | Marché | 680 | 136 | 4 | 3 | 0,10 | Marché couvert |
| 8 | Rive | 340 | 68 | 2 | 4 | 0,10 | Station d’eau |

Population totale 4 000, dont 822 assistés. Altitude locale $z=Z_i+0.015(7-y\bmod8)+0.005(7-x\bmod8)$ en mètres. Le bord sud des secteurs 6 à 8 évacue au plus 10 mm par tour par cellule de bord. Les autres bords sont fermés. Pour les calculs locaux d’exposition des habitants, utiliser les 16 cellules centrales de chaque secteur (coordonnées locales 2 à 5 incluses sur chaque axe).

**(2.1) Partition de la grille.** Pour $x=(u,v)$, on pose

$$
\mathcal X=\{0,\ldots,23\}^2,\quad
g(x)=3\lfloor v/8\rfloor+\lfloor u/8\rfloor,\quad
X_i=\{x:g(x)=i\}.
$$

$$
\mathcal X=\bigsqcup_{i=0}^8 X_i,\qquad
|X_i|=64,\qquad A_i=64(50)^2=160\,000\ \mathrm{m}^2.
$$

La surface totale est de 1,44 km². Les coordonnées (12,20) donnent $3\times2+1=7$, le marché. Les quatre voisins de x satisfont $\|x-y\|_1=1$ dans la grille.

### 2.2 Graphes et couplage spatial

| Couche | Arêtes | Transport et règle |
|---|---|---|
| Routes | Chaque paire de secteurs partageant un côté, dans les deux sens, plus 3–7 et 1–5 | 14 tronçons physiques, deux files dirigées par tronçon |
| Électricité | 2→1, 2→5, 1→0, 1→4, 4→3, 4→7, 7→6, 5→8 | Arbre de distribution, capacité de 600 kW par branche |
| Eau | 8→7, 8→5, 7→6, 7→4, 4→3, 4→1, 3→0, 5→2 | Arbre, capacité de 18 m³ par branche et par tour |
| Drainage et feu | Voisinage orthogonal sur la grille | Flux locaux, indépendants de la circulation |
| Bateaux | 6–7, 7–8, 6–3, 7–4, 8–5 | Canaux permanents, 1 tour par liaison, sans congestion |

Chaque arête terrestre ou technique suit le segment entre les deux nœuds. Échantillonner extrémités incluses à pas d’une cellule sur l’axe dominant, arrondir au plus proche, demi-entiers vers le haut. Utiliser les mêmes cellules dans les deux directions. Une installation occupe la cellule du nœud.

- Une route ferme si une cellule du segment porte des débris, une hauteur ≥ 250 mm ou un feu ≥ 0,80. Sinon sa capacité est divisée par deux dès 100 mm ou un feu ≥ 0,40. Réouverture automatique après disparition des causes.
- Une branche électrique coupe dès 300 mm, feu ≥ 0,85 ou débris. Une conduite coupe en présence de débris. Une branche coupée a une capacité nulle. Les réseaux sont indépendants sur un même segment.
- Chaque équipement possède une intégrité $h=1$ au départ. À chaque fin de tour, retrancher 0,08 si le nœud atteint 250 mm ou 0,60 de feu, et 0,25 lors d’un nouvel effondrement sur le nœud. Borner à [0,1]. Seules les capacités explicitement multipliées par $h$ ci-dessous sont dégradées. Les bases restent utilisables.
- Les opérations sur une zone restent visibles cellule par cellule. Une moyenne de quartier ne peut jamais rouvrir une route dont un seul point est bloqué.

**(2.2) Passage entre cellules et graphes.** Chaque couche $\ell$ possède un graphe $G^\ell=(V,E^\ell)$, avec $V=\{0,\dots,8\}$. Pour une arête e, $\Gamma_e$ est son ensemble de cellules. Soit $C_i$ le carré central d’exposition.

$$
A_{ix}=\frac{\mathbf{1}_{\{x\in C_i\}}}{16},\qquad
H_{ex}=\mathbf{1}_{\{x\in\Gamma_e\}},\qquad
\bar w_i=\sum_x A_{ix}w_x,\quad w_e^{\max}=\max_{x:H_{ex}=1}w_x.
$$

La moyenne caractérise l’exposition du quartier. Le maximum détecte le point qui interdit le passage. Pour le feu, noter $b_e^{\max}$ le même maximum et $\delta_e$ l’indicateur de débris sur le segment.

$$
\alpha_e=
\begin{cases}
0 & \delta_e=1\ \text{ou}\ w_e^{\max}\ge250\ \text{ou}\ b_e^{\max}\ge0.80,\\
0.5 & w_e^{\max}\ge100\ \text{ou}\ b_e^{\max}\ge0.40\ \text{sinon},\\
1 & \text{autrement}.
\end{cases}
$$

**(2.3) Chemin de durée minimale.** Avec la matrice d’incidence $D_{ve}$ valant +1 au départ, −1 à l’arrivée et 0 ailleurs, pour une origine o et une destination j,

$$
\min_{y\in\{0,1\}^{|E|}}\sum_{e\in E}d_e y_e
\quad\text{sous}\quad Dy=\mathbf e_o-\mathbf e_j,\qquad
y_e=0\ \text{si}\ \alpha_e=0.
$$

Retirer les segments fermés avant de sommer. Les temps positifs autorisent Dijkstra. L’absence de solution interdit le départ. Si origine et destination coïncident, le trajet vide coûte zéro tour.

## 3. Modélisation de la population et des infrastructures

### 3.1 Comptabilité humaine

Identifiants 0 à 3999 par quartier croissant, les assistés en premier. Chaque personne a une origine, une position, une classe autonome ou assistée, un cumul de danger $u=0$ et un statut sanitaire unique parmi indemne, en attente, en ambulance, hospitalisé, stabilisé ou décédé. Le refuge et le transit d’évacuation sont des positions. Conserver une seule entrée par personne, y compris après décès. Les cohortes homogènes sont une optimisation autorisée.

$$
4000=N_{\rm vivants}+N_{\rm morts},\qquad O_j+R_j\le K_j\quad\text{à la réservation}.
$$

La capacité d’un refuge est fixe. Les nouvelles réservations de lits utilisent la capacité active de la dernière phase de service, initialement 36. Si une panne réduit la capacité sous les admissions déjà engagées, conserver les patients et réservations, bloquer toute nouvelle entrée et journaliser le dépassement subi. Jamais d’expulsion automatique. Les personnes hospitalisées ou évacuées sont protégées de l’exposition ambiante pour le reste de leur séjour. Les refuges disposent de réserves indépendantes pour les 12 heures. Les stabilisés restent à l’hôpital hors lit actif. Les demandes municipales restent basées sur la population initiale, approximation qui représente aussi l’activité économique.

**(3.1) États exclusifs.** Pour la personne p, le statut sanitaire k et le lieu l, définir $n_{pkl,t}=1$ exactement lorsque p se trouve dans cette configuration. Inclure les véhicules parmi les lieux et un état absorbant pour les décès.

$$
\sum_{k,l}n_{pkl,t}=1,\quad
N_{k,t}=\sum_{p,l} n_{pkl,t},\quad
N_{k,t+1}=N_{k,t}+\sum_{j\ne k}(F_{jk,t}-F_{kj,t}).
$$

$F_{jk,t}$ compte les transitions sanitaires de j vers k. En sommant sur k, chaque transition entrante annule une sortie. On retrouve les 4 000 personnes, même lorsqu’une ambulance franchit une frontière de quartier. Tous les flux qui quittent le statut décédé valent zéro.

### 3.2 Équipements et dépendances

**(3.2) Intégrité.** Au nœud $x_j$, avec réparation terminée $a_j^{rep}\in\{0,1\}$ et nouvel effondrement $g_j$,

$$
h'_j=c\left(\min(1,h_j+0.40a_j^{rep})-
0.08\mathbf{1}_{\{w_{x_j}\ge250\ \lor\ b_{x_j}\ge0.60\}}-0.25g_j\right).
$$

Le premier dommage n’est compté qu’une fois lorsque feu et eau sont simultanés. Les capacités du tour courant utilisent l’intégrité réparée avant les nouveaux dommages.

**(3.3) Capacité de l’hôpital.** Si $e_5,q_5$ sont les fractions de demande électrique et hydraulique satisfaites,

$$
K_5=\lfloor36h_5\min(e_5,q_5)\rfloor,\quad
K_5^{libre}=[K_5-O_5-R_5]_+.
$$

Avec une intégrité de 1, une alimentation électrique à 80 % et de l’eau à 60 %, la capacité est de 21 lits. Avec 15 lits occupés et 4 réservés, il reste 2 admissions possibles. Si l’eau tombe à 40 %, la capacité passe à 14 et les admissions supplémentaires à zéro. Les engagements antérieurs restent inscrits.

## 4. Modélisation des ressources et des interventions

### 4.1 Ensemble réalisable

Un ordre candidat $a$ encode la cible, la ressource, le trajet et la charge prévue. $x_a$ indique son lancement, $z_m$ l’occupation préalable du moyen m, $u_{ma}$ son utilisation par a, $c_a$ son coût et $P_a(S_t)$ la satisfaction des préconditions.

**(4.1) Décision binaire sous contraintes.**

$$
x_a\in\{0,1\},\qquad \sum_a x_a\le2,\qquad x_a\le P_a(S_t),
\qquad B_{t+1}=B_t-\sum_a c_ax_a\ge0.
$$

$$
z_m+\sum_a u_{ma}x_a\le1,\qquad
\sum_a q_{ja}x_a\le [K_j-O_j-R_j]_+,\qquad
x_a+x_b\le1\quad\forall(a,b)\in\mathcal I_t.
$$

$q_{ja}$ représente les places à réserver et $\mathcal I_t$ les paires incompatibles. Ajouter une contrainte d’unicité analogue pour chaque personne réservée. La somme vide correspond à attendre. Les deux ordres sont validés ensemble.

**(4.2) Temps et effet.** Pour un trajet sans interruption, k tours de service et un éventuel transport après chargement,

$$
D_a=\sum_{e\in p_{\rm aller}}d_e+k_a+\sum_{e\in p_{\rm livraison}}d_e,\qquad
t_{\rm effet}=t+\max(1,D_a)-1.
$$

Un ordre lancé au tour 3, avec deux tours de trajet et un de service, agit en phase 2 du tour 5. Si le service déclenche une pompe de quatre tours, elle agit aux tours 5, 6, 7 et 8. Chaque blocage réel ajoute ses tours d’attente. L’effet de livraison se distingue de l’effet de chargement.

### 4.2 Catalogue des interventions

Budget de départ 1 200 crédits, aucun revenu. Parc initial à la base 4 sauf indication contraire. Deux équipes techniques, deux ambulances, deux camions de collecte en 1, deux bateaux en 6, un bus, une citerne en 8, deux fourgons incendie. Le générateur est un équipement unique télécommandé. Une équipe a au plus une mission. Le joueur choisit la cible et le véhicule, le moteur propose le libre le plus rapide. Les montants ne couvrent qu’un départ, trajet et service compris.

Pour une mission avec chargement, le service se termine au point de prise en charge, puis le trajet de livraison démarre au tour suivant. Si la livraison est sur place, elle est immédiate. Un départ à $t$ avec trajet $d$ et service $k$ produit son effet à la phase 2 du tour $t+d+k-1$. Chaque tronçon consomme son temps entier, figé à l’entrée. Si le prochain tronçon ferme, recalculer le chemin depuis le dernier nœud. Si aucun chemin n’existe, attendre puis réessayer à chaque tour. Un tronçon déjà engagé se termine. Pour dégager un axe, desservir son extrémité accessible la plus proche. Les secours restent au dernier nœud atteint. Une mission bloquée avant chargement peut être annulée gratuitement à un nœud, sans remboursement. Toute réservation inutilisée est libérée.

| Ordre | Moyen | Coût | Service et effet |
|---|---|---:|---|
| Curer i | Technique | 35 | 1 tour, obstruction réduite de 0,65, plancher 0 |
| Pomper i | Technique | 50 | 1 tour, puis retrait maximal de 25 mm/cellule pendant 4 tours, effet immédiat inclus |
| Évacuer i→j | Bus ou bateau | 40 | 1 tour de chargement, 40 ou 25 places, trajet vers refuge 0 ou 3, déchargement à l’arrivée |
| Prioriser i | Télécommande | 5 | Immédiat, placer i en tête de l’ordre électrique jusqu’au prochain changement |
| Groupe i | Générateur | 60 | 100 kW locaux durant 6 tours, un seul déploiement actif |
| Rafraîchir i | Télécommande | 15 | Centre ouvert 6 tours, ajoute 20 kW de demande et réduit le stress thermique si alimenté |
| Collecter i | Camion | 35 | 1 tour de chargement, 1 000 kg maximum, retour au centre 1, déchargement à l’arrivée |
| Trier | Centre 1 | 10 | Immédiat, mode tri actif 6 tours |
| Secourir i | Ambulance | 30 | 1 tour de chargement, 6 patients maximum, transfert en 5 et admission à l’arrivée |
| Corridor e | Télécommande | 10 | Double la capacité de la direction e pendant 4 tours, réduit de 25 % les autres sorties du même nœud |
| Livrer i | Citerne | 30 | Passer par 8, charger en 1 tour jusqu’à 12 m³ disponibles, décharger à destination dans la limite du stockage |
| Éteindre i | Fourgon | 45 | 1 tour, consommer jusqu’à 3 m³ locaux, réduire le feu de 0,65 × fraction d’eau obtenue sur chaque cellule du secteur |
| Coupe-feu i | Technique | 40 | 2 tours, combustible des cellules périphériques du secteur mis à 0 |
| Stabiliser i | Technique | 55 | 2 tours, protection permanente de 0,65 contre les glissements, non cumulable |
| Déblayer e | Technique | 45 | 2 tours, retirer les débris sur toutes les cellules du segment |
| Réparer j | Technique | 50 | 2 tours, restaurer 0,40 d’intégrité, plafond 1 |

Bateaux limités à leur graphe, donc seul le refuge 3 leur est accessible. Choisir les indemnes assistés d’abord, puis les autres, par identifiant. Pour les soins, priorité à l’attente la plus longue puis aux assistés. Réserver places, personnes et lits au départ pour éviter les doubles ordres. Revalider les personnes au chargement, libérer les places devenues inutiles. Une personne décédée ne peut être chargée. En cas de concurrence pour un stock, servir les véhicules par identifiant. Les reliquats dans la citerne restent disponibles pour la livraison suivante.

Interdire les ordres sans cible valide, sans chemin initial pour toutes les étapes, sans capacité, sans demande pertinente ou au-delà du budget. Autoriser prévention, positionnement du générateur et ouverture anticipée. Refuser les doublons de même effet actif sur la même cible, ainsi que deux changements de priorité dans le même tour. Un seul corridor actif par nœud. Les durées temporaires incluent le tour de déclenchement. Les ressources de service ne se téléportent jamais.

## 5. Modélisation individuelle des huit crises

**Convention locale.** La prime désigne la fin du tour. Les symboles des sous-modèles sont locaux. La pluie est mesurée en mm par tour, la puissance en kW, les stocks d’eau potable en m³ et les déchets en kg. Le temps en heures ne multiplie pas une seconde fois un débit déjà exprimé par tour.

### A · Inondation

En chaque cellule $x$, l’eau $w_x$ est en mm, initialement nulle. Un mm représente 2,5 m³. Avec la pluie $r_i$, le drainage nominal $d_i$, l’obstruction $o_i$, le taux d’alimentation de la station $e_8$ et la pompe temporaire $p_i\in\{0,1\}$, calculer

$$
b_x=[w_x+r_i-d_i(1-o_i)(0.5+0.5e_8)-25p_i]_+,\qquad H_x=1000z_x+b_x.
$$

Pour chaque voisin $y$, proposer $f_{xy}=0.12[H_x-H_y]_+$. Ajouter le débit de bord $\min(10,b_x)$ si éligible. Si la somme des sorties est positive, multiplier toutes les sorties par $\min(1,b_x/\sum_y f_{xy})$, bord inclus. Sinon, sorties nulles. La nouvelle eau est $b_x$ moins les sorties ajustées plus les entrées ajustées. Journaliser les retraits effectifs, plafonnés à l’eau disponible, dans l’ordre drainage, pompe, bord. Aucune eau n’est créée par un transfert.

**(5.A) Conservation discrète.** Noter b la lame d’eau nette, y compris après les retraits locaux, et $\partial$ l’exutoire.

$$
\lambda_x=\min\left(1,\frac{b_x}{\sum_y f_{xy}}\right),\quad
F_{xy}=\lambda_x f_{xy},\qquad
w'_x=b_x-\sum_y F_{xy}+\sum_{y\ne\partial}F_{yx}.
$$

Lorsque la somme des sorties proposées est nulle, poser $\lambda_x=1$. La somme sur toutes les cellules donne $\sum_xw'_x=\sum_xb_x-\sum_xF_{x\partial}$. Vérifier ce bilan avant tout arrondi.

### B · Canicule et répartition électrique

La température extérieure $T$ vaut 28 °C hors épisode. Pour la population initiale $N_i$, la demande en kW est

$$
D_i=0.10N_i+40\mathbf{1}_{i=5}+50\mathbf{1}_{i=8}+0.009N_i[T-30]_++20\mathbf{1}_{centre_i}.
$$

Production de $650h_2$ kW sauf événement. Affecter d’abord le générateur à son secteur, dans la limite de sa demande. Parcourir ensuite 5, 8, 4, 7, 6, 3, 0, 1, 2 après éventuel déplacement du secteur prioritaire en tête. Pour chaque destination, fournir le minimum du besoin résiduel, de la production restante et des capacités résiduelles du chemin unique. Décrémenter toutes les capacités utilisées. Le chemin vide n’impose aucune limite. Poser $e_i=s(E_i,D_i)$.

Le stress thermique vaut $r_i^T=c((T-32)/10)(1-0.45e_i-0.45e_i\mathbf{1}_{centre_i})$. Un secteur en panne totale a $e_i=0$. Pas de règle supplémentaire de blackout implicite.

**(5.B) Répartition dans un arbre.** Soit $P_i$ le chemin depuis la centrale et $g_i$ la production locale utilisée. Dans l’ordre de priorité, attribuer

$$
v_i=\min\left([D_i-g_i]_+,P^{rest},\min_{e\in P_i}K_e^{rest}\right),
\quad E_i=v_i+g_i,\quad \sum_i v_i\le650h_2.
$$

Remplacer 650 par la puissance nominale du scénario en cas de panne. Retrancher $v_i$ du solde de la centrale et de chaque branche empruntée. Ainsi deux quartiers qui partagent une branche ne peuvent pas consommer deux fois sa capacité. L’énergie livrée en un tour est $0.25E_i$ kWh.

### C · Collecte et recyclage

Deux stocks par secteur, recyclables et résiduels, en kg. Total initial 300 kg, dont 40 % recyclables. Production par tour $0.01N_i$ kg, même répartition. Au chargement retirer le minimum du disponible et de la capacité, au prorata des deux stocks. Au déchargement transférer au centre. Après les arrivées, le centre traite jusqu’à $300h_1$ kg par tour, recyclables en premier. Il valorise 90 % des recyclables traités en mode tri et 20 % sinon. Tout le reste traité est comptabilisé comme éliminé. Files, camions, quantités valorisées et éliminées initialement à zéro.

$$
o_i'=c(o_i+0.04[W_i/1000-0.7]_+),\qquad r_i^W=c((W_i-1000)/1200).
$$

$W_i$ est la masse en rue après production. L’obstruction initiale est 0,15. Un curage modifie l’obstruction avant le calcul de la pluie. L’obstruction créée par les nouveaux déchets agit au tour suivant.

**(5.C) Bilan par matière.** Pour $k\in\{recyclable,résiduel\}$ et $\omega=(0.4,0.6)$, noter C le chargement, L le déchargement, T le traitement, V le stock embarqué et U la file du centre.

$$
W'_{ik}=W_{ik}+0.01N_i\omega_k-C_{ik},\quad
V'_k=V_k+\sum_i C_{ik}-L_k,\quad U'_k=U_k+L_k-T_k.
$$

La mission C adapte le coefficient de production. La quantité valorisée est $\eta T_{recyclable}$, avec $\eta=0.90$ ou $0.20$. La masse éliminée vaut $\sum_kT_k-\eta T_{recyclable}$.

### D · Urgences et santé

Tout nouvel accident désigne les premiers indemnes disponibles dans le secteur, hors refuge et transit, et les place en attente avec âge zéro. L’hôpital dispose de $\lfloor36h_5\min(e_5,q_5)\rfloor$ lits actifs, où $q_i$ est le taux de satisfaction en eau. Les admissions existantes sont prioritaires. À chaque tour occupé, un lit actif fournit un tour de soin, dans l’ordre d’admission puis d’identifiant. Après 4 tours de soins, le patient est stabilisé. Les lits hors service suspendent le soin. Un patient en ambulance ne reçoit pas encore de soin.

À la phase 5, calculer les risques sur les 16 cellules centrales. Prendre la moyenne de $c((w_x-80)/220)$ pour l’eau, la moyenne du feu pour l’incendie et la fraction couverte de débris pour le terrain. Poser

$$
r_i=c(0.65r_i^{eau}+0.8r_i^{feu}+r_i^{débris}+0.20r_i^T+0.12r_i^W+0.15(1-q_i)).
$$

Pour un indemne non protégé, $u'=\max(0,u+m r_i-0.04)$, avec $m=1.5$ pour les assistés et 1 sinon. À partir de $u'\ge 2+(\mathrm{id}\bmod 11)/5$, entrée en attente. Incrémenter d’un tour l’âge des patients déjà en attente ou en ambulance au début de la phase et toujours sans admission. À 8 tours pour les assistés ou 12 pour les autres, décès et libération des réservations. Toute nouvelle entrée de ce tour commence à zéro. Un patient admis avant cette mise à jour est à temps. Ces délais fictifs servent uniquement à créer des arbitrages ludiques.

**(5.D) Files de soins.** En regroupant les patients par état, A représente les arrivées, L les chargements, H les admissions, S les stabilisations et D les décès dans la file concernée.

$$
M'=M+A-L-D_M,\quad V'=V+L-H-D_V,\quad O'=O+H-S.
$$

La seule taille de file ne permet pas de prévoir les décès. Conserver pour chaque personne son âge d’attente et ses tours de soin validés. Un transfert entre M et V ne réinitialise jamais le délai.

### E · Congestion

Sur chaque direction, file initiale $n_e=10$ véhicules, capacité nominale 30 véhicules/tour, arrivées de base 12. Appliquer coefficient de praticabilité puis corridor et arrondir la capacité vers le bas. La file évolue selon

$$
n'_e=[n_e+A_e-K_e]_+.
$$

Les véhicules civils représentent des demandes de passage indépendantes par tronçon. Une sortie quitte la file, sans réinjection. Les secours sont exclus de ces files. Coût d’un tronçon ouvert $d_e=1+\lfloor n_e/K_e\rfloor$ tours, infini si $K_e=0$. Utiliser Dijkstra, à coût égal choisir la suite de nœuds lexicographiquement minimale. Un passage validé au tour courant utilise les capacités recalculées après les commandes immédiates.

**(5.E) Capacité et durée.** Pour le multiplicateur de corridor $\gamma_e\in\{0.75,1,2\}$,

$$
K_e=\lfloor30\alpha_e\gamma_e\rfloor,\qquad
d_e=\begin{cases}1+\lfloor n_e/K_e\rfloor&K_e>0,\\+\infty&K_e=0.\end{cases}
$$

Une file de 35 véhicules avec 12 arrivées laisse 17 véhicules après un service de 30. Un corridor actif sur une route coupée ne crée aucun passage.

### F · Eau potable

Chaque quartier contient initialement 24 m³ pour une capacité de 50 m³. Besoin par tour $d_i^Q=0.003N_i+1.5\mathbf{1}_{i=5}$ m³. La station propose $16h_8e_8$ m³ par tour. Distribuer par le même algorithme de chemins résiduels que l’électricité, en visant un stock de 30 m³ par quartier, hôpital en premier, puis stocks rapportés à la demande croissants. Ignorer la priorité électrique. La production non distribuée n’est pas prélevée.

Après distribution, livrer aux usagers $C_i=\min(Q_i,d_i^Q)$, déduire cette quantité et poser $q_i=s(C_i,d_i^Q)$. Le feu et la citerne utilisent le stock avant production du tour. Une citerne ne peut charger plus que le stock disponible en 8. Les volumes transportés ne comptent pas deux fois.

**(5.F) Conservation de l’eau potable.** Pour un apport réseau Y calculé comme en (5.B), une livraison L, un chargement de citerne U et un prélèvement incendie F, définir

$$
Q_i^\circ=Q_i+L_i-U_i-F_i,\quad
C_i=\min(d_i^Q,Q_i^\circ+Y_i),\qquad Q'_i=Q_i^\circ+Y_i-C_i.
$$

$$
0\le Q'_i\le50,\quad
\sum_iY_i\le16h_8e_8,\qquad
Q'_{\rm citerne}=Q_{\rm citerne}+\sum_i(U_i-L_i).
$$

Le plafond 16 est remplacé par 7 pendant la panne de F. La station ne prélève que le volume réellement produit. La citerne déplace de l’eau existante.

### G · Incendie

Intensité $b_x$ initialement nulle, combustible $f_x=1$ au marché et à la gare, 0,7 ailleurs. Après extinction, poser $\tilde b_x=[b_x-0.65s(v,3)]_+$ si $v$ m³ ont été engagés pour le secteur, sinon $\tilde b_x=b_x$. Pour chaque cellule, avec vent vers l’est par défaut,

$$
b'_x=c\left(\tilde b_x(0.88+0.35f_x)+f_x\sum_{y\sim x}a_{yx}\tilde b_y-0.015r_i\right),\quad
f'_x=[f_x-0.07\tilde b_x]_+.
$$

$a_{yx}=0.15$ dans le sens du vent, 0,025 à contrevent, 0,06 transversalement. Imposer $b'_x=0$ si $f'_x=0$ ou si $b'_x<0.01$. Une cellule sans combustible ne se rallume pas. Les foyers programmés prennent le maximum entre l’intensité indiquée et l’intensité présente. Pour éviter toute ambiguïté, les foyers annoncés à t apparaissent à l’ouverture du tour t, avant observation et ordres.

**(5.G) Exemple local.** Sans pluie, sans extinction et sans apport voisin, une cellule du marché à 0,5 de feu et 1 de combustible passe à $0.5(0.88+0.35)=0.615$. Son combustible devient $1-0.07(0.5)=0.965$. La cellule voisine à l’est, initialement intacte et de combustible 1, reçoit $0.15(0.5)=0.075$ en utilisant l’ancien état.

### H · Glissements de terrain

Saturation initiale $l_i=0.25$, protection $p_i=0$, terrain intact. À chaque tour

$$
l'_i=c(l_i+0.003r_i-0.012(1-o_i)),\qquad
P_i=\frac{1}{1+\exp(12-6s_i-5l'_i+6p_i)}.
$$

Ici $s_i$ est la pente de la table et $r_i$ la pluie en mm, distincte du risque sanitaire agrégé. Tirer une seule fois par secteur et par tour si pente ≥ 0,6, saturation ≥ 0,65 et terrain intact. Si $U<P_i$, marquer le terrain effondré définitivement et déposer des débris sur les neuf cellules centrées sur le nœud. Les débris peuvent fermer tous les accès. Pour déblayer depuis un voisin, l’équipe agit depuis l’extrémité accessible du tronçon. Une fois le nœud rejoint, elle peut nettoyer les cellules restantes du secteur au même coût et délai. Le nettoyage des débris hors route est un ordre « Déblayer secteur » accessible à partir de son nœud. Une stabilisation terminée avant le tirage est prise en compte.

**(5.H) Réalisation de l’événement.** Si $a_i=1$ indique un terrain encore intact et $U_{it}$ un uniforme sur [0,1),

$$
g_{it}=a_i\mathbf{1}_{\{s_i\ge0.6\}}\mathbf{1}_{\{l'_i\ge0.65\}}\mathbf{1}_{\{U_{it}<P_i\}},\qquad
a'_i=a_i-g_{it}.
$$

Le retrait des débris restaure une liaison. Il ne réinitialise pas le terrain intact.

## 6. Modélisation des interactions et des crises en cascade

### 6.1 Graphe causal orienté

Pour chaque mécanisme k, $\mathrm{Pa}(k)$ désigne les variables dont dépend sa transition. Une interaction existe quand changer un parent, toutes choses égales par ailleurs, peut modifier la sortie. Les poids de ces relations suivent les équations de la partie 5.

$$
X_{k,t+1}=f_k\big(X_{k,t},(X_{j,t-\delta_{jk}})_{j\in\mathrm{Pa}(k)},a_t,\xi_t\big).
$$

Dans cette équation locale, t désigne la phase de calcul. Le décalage vaut zéro pour un parent disponible dans la phase et un pour la photographie précédente. Le tableau indique précisément l’ordre causal.

| Cause | Variable médiatrice | Effet mesurable | Disponibilité |
|---|---|---|---|
| Déchets | Obstruction de fin de tour | Drainage réduit | Pluie du tour suivant |
| Curage terminé | Obstruction réduite | Drainage accru | Même tour |
| Haute eau ou feu | Maximum sur le segment | Capacité de circulation réduite | Prochain départ |
| Débris | Branche électrique ou hydraulique coupée | Débit nul | Prochaine allocation |
| Électricité | Taux de service en 8 | Production potable et drainage | Même tour |
| Eau potable | Fraction satisfaite en 5 | Lits actifs | Même tour |
| Incendie | Prélèvement avant distribution | Réserve disponible réduite | Même tour |
| Congestion | Durée d’un segment | Attente et admissions retardées | À l’entrée du segment |

**(6.1) Sensibilité du drainage.** Tant que le stock d’eau ne borne pas le retrait, $D_i=d_i(1-o_i)(0.5+0.5e_8)$ donne

$$
\frac{\partial D_i}{\partial o_i}=-d_i(0.5+0.5e_8),\qquad
\frac{\partial D_i}{\partial e_8}=0.5d_i(1-o_i).
$$

Au marché avec $d_7=3$, $o_7=0.90$ et $e_8=1$, le drainage passe de 0,30 à 2,25 mm après curage. Le gain de 1,95 mm sur 64 cellules suffisamment mouillées donne $1.95\times64\times2.5=312$ m³ retirés en plus par tour. Sur sol sec le gain réel est nul.

### 6.2 Exemple complet de cascade

Considérons une station à pleine intégrité. L’électricité en 8 passe de 100 % à 10 %. Le stock hospitalier est nul, l’hôpital est prioritaire, sa conduite ouverte et son alimentation électrique propre complète. Les autres demandes restent inchangées. On impose ici la baisse d’alimentation de la station comme perturbation locale de test.

| Grandeur | Avant la panne | Après la panne |
|---|---:|---:|
| Production maximale de la station | 16 m³ | 1,6 m³ |
| Demande de l’hôpital | 2,4 m³ | 2,4 m³ |
| Volume reçu sur la branche 8→5 | 16 m³ | 1,6 m³ |
| Eau consommée par l’hôpital | 2,4 m³ | 1,6 m³ |
| Taux de satisfaction en eau | 1 | 2/3 |
| Lits actifs | 36 | 24 |

Le modèle remplit les réserves jusqu’à 30 m³ selon la priorité hydraulique. Avant la panne, le reliquat du premier tour vaut 13,6 m³. La comparaison ci-dessus part du même stock vide dans les deux branches. Avec un stock hospitalier initial de 0,8 m³, la panne ne réduit pas les lits sur ce tour. Ce contre-exemple montre pourquoi les réserves font partie de l’état.

**(6.2) Mesure d’une interaction.** Pour une perte scalaire L, des perturbations A et B et les mêmes tirages externes,

$$
I_{AB}=L(A,B)-L(A,0)-L(0,B)+L(0,0).
$$

Avec pour perte le nombre de lits indisponibles, A la panne précédente et B l’épuisement d’une réserve initiale de 0,8 m³, on obtient $12-0-0+0=12$. La perte combinée dépasse la somme des pertes isolées.

## 7. Modélisation du temps, de l’incertitude et des événements

**(7.1) Horloges.** Le temps de la ville en minutes depuis minuit est $\tau_t=360+15t$. Les décisions sont prises à $t=0,\dots,47$. Le bilan à $t=48$ correspond à 18 h. Un minuteur d’effet vérifie $m'=[m-1]_+$ après application du tour courant. La pause suspend cette horloge, pas l’heure civile des révisions.

### Ordre strict d’un tour

1. Afficher l’état, les échéances et les prévisions. Calculer le conseil sur une copie. Valider atomiquement les ordres et débiter leurs coûts une seule fois.
2. Appliquer les commandes immédiates. Faire avancer chaque véhicule d’un tour, terminer les services arrivés à échéance et réserver les ressources en transit. Les déplacements utilisent les routes connues au début du tour.
3. Tirer les événements du tour. Calculer dans cet ordre la demande électrique, l’alimentation, la production d’eau, les consommations et les services. Les dommages aux installations utilisent l’exposition du début du tour.
4. Depuis cette photographie commune, calculer les nouveaux déchets, l’eau de surface, le feu, les glissements et les files routières. Les flux entre cellules sont simultanés. Actualiser les routes et les dommages matériels pour le prochain tour.
5. Actualiser les soins, les expositions et la population, puis enregistrer les métriques, le journal et $S_{t+1}$. À $t+1=H$, arrêter après ce bilan. Une intervention inachevée ne reçoit aucun bénéfice anticipé.

Une conséquence circulaire passe par le tour suivant. Une panne provoquée par l’eau au tour 7 modifie le pompage au tour 8. Chaque transition doit produire le même résultat en inversant l’ordre de parcours des cellules.

### 7.2 Lois de perturbation

Pour chaque secteur et tour, la pluie annoncée non nulle est multipliée par 0,75, 1 ou 1,25 avec probabilités 0,20, 0,60 et 0,20. Les arrivées routières de crise reçoivent indépendamment −3, 0 ou +3 avec les mêmes probabilités. Tirages indépendants des glissements. Autres événements déterministes et annoncés quatre tours avant leur apparition. Pour plus tard, supposer le régime courant prolongé, sauf fin d’épisode déjà annoncée. Les dates d’arrivée des patients ne sont pas exposées avant l’annonce. Les flux routiers de base restent fixes.

Générer un tableau privé de variables uniformes pour tous les tours, secteurs et directions avant la partie. Générateur de référence Mulberry32, graine entière non signée, ordre tour puis pluie 0–8, glissement 0–8, puis trafic par paire orientée croissante. Toujours réserver les tirages, même si inutilisés. Archiver la table avec la partie pour garantir la relecture. Les simulations privées de l’IA utilisent d’autres tables générées à partir de $1000000+1000t+n$ pour l’échantillon n. Partager les mêmes futurs entre candidats d’une même décision.

**(7.2) Moments.** Pour la pluie annoncée $\bar r$ et son multiplicateur Z,

$$
(\Pr(Z=0.75),\Pr(Z=1),\Pr(Z=1.25))=(0.2,0.6,0.2),\quad
\mathbb E[Z]=1,\quad \operatorname{Var}(Z)=0.025.
$$

$$
\mathbb E[r]=\bar r,\quad \sigma(r)=\bar r\sqrt{0.025},\qquad
\operatorname{Var}(\Delta A_e)=3.6.
$$

À 24 mm annoncés, les pluies possibles sont 18, 24 et 30 mm. L’écart-type vaut environ 3,79 mm. Les tirages de glissement sont conditionnels à la saturation calculée, même si les nombres uniformes sont indépendants.

**(7.3) Noyau de transition.** Pour un ensemble d’états E,

$$
P_t(E\mid s,a)=\int\mathbf{1}_{\{F(s,a,z)\in E\}}\,d\mu_t(z\mid s).
$$

La même fonction F est utilisée par le jeu, le planificateur et les relectures. La distribution de futurs et l’accès aux informations changent selon l’usage.

## 8. Modélisation des objectifs, des contraintes et du score

### 8.1 Qualité des services

Pour les routes, la qualité est la moyenne sur les 28 directions de $s(K_e,n_e+12)$. Pour les déchets, prendre la moyenne de $1-r_i^W$. Calculer les taux globaux d’électricité et d’eau comme rapports des sommes fournies aux sommes demandées. Le service hospitalier est la capacité active divisée par 36. Toutes les mesures sont prises en fin de tour avec le dernier service calculé.

$$
Q_t=0.25E_t+0.25W_t+0.20H_t+0.15R_t+0.15D_t,\qquad RI=\frac1H\sum_{t=1}^H Q_t.
$$

Ici $W$ signifie eau potable, $D$ propreté. Afficher $100RI$ sur 100 et sa courbe. Pour le classement, minimiser dans l’ordre lexicographique

**(8.1) Composantes normalisées.** Pour les 9 secteurs et 28 directions,

$$
E_t=s\left(\sum_i E_i,\sum_iD_i\right),\quad
W_t=s\left(\sum_i C_i,\sum_i d_i^Q\right),\quad H_t=K_5/36.
$$

$$
R_t=\frac1{28}\sum_e s(K_e,n_e+12),\qquad
D_t=1-\frac19\sum_i r_i^W.
$$

Les poids de Q sont positifs et leur somme vaut 1. Donc $0\le RI\le1$. Avec les cinq services à $(0.8,1,0.5,0.6,1)$, le tour rapporte $0.20+0.25+0.10+0.09+0.15=0.79$. Si les 47 autres tours sont parfaits, $RI=47.79/48=0.995625$.

### 8.2 Arbitrage et victoire

$$
J=(d,\,m,\,u,\,\sum_t(1-Q_t),\,\sum_j(1-h_j),\,budget\ dépensé).
$$

$d$ désigne les morts, $m$ le nombre de conditions spécifiques non satisfaites, $u$ la somme des personnes en attente ou en ambulance à chaque fin de tour. Une condition composée par « et » donne deux tests. La survie prime sur tous les autres critères. Le score de résilience ne remplace pas la victoire. Pour les objectifs « aucun feu » et « secteur stabilisé avant t=10 », garder un indicateur binaire. Pour les compteurs cumulés de la mission E, évaluer le dépassement à la date de la feuille. Une partie perdue continue jusqu’au bilan pour permettre la comparaison.

**Rang.** D si défaite, C si victoire, B si victoire avec ≤ 10 décès et $RI\ge0.80$, A si victoire sans décès et $RI\ge0.90$, S si A et au moins 20 % du budget initial préservé. Retenir le rang maximal atteint. Un record ne se compare qu’à mission, difficulté, version et graine identiques.

**(8.2) Comparaison.** Une trajectoire A est préférable à B dès que sa première composante différente est plus petite.

$$
J_A\prec_{\rm lex}J_B\iff
\exists k:\ J_{A,k}<J_{B,k}\ \land\ \forall j<k,\ J_{A,j}=J_{B,j}.
$$

Soit $g_c$ l’indicateur de réussite de chaque condition de la mission.

$$
m=\sum_c(1-g_c),\qquad
\mathrm{victoire}=\mathbf{1}_{\{d\le40\}}\prod_c g_c,\qquad
u=\sum_{t=1}^{48}(M_t+V_t).
$$

Ici V compte les patients en ambulance. Les contraintes physiques de la partie 4 ne peuvent jamais être violées en échange de points. Le classement de l’agent et la condition de victoire jouent deux rôles distincts. Une stratégie avec zéro mort et un objectif manqué peut être préférée à une victoire avec un mort. Le bilan doit rendre ce compromis explicite.

## 9. Modélisation du système expert

**(9.1) Fermeture logique.** Le système est le quadruplet $(B_F,B_R,\mathcal I,\mathcal E)$ des faits observés, règles, mécanisme d’inférence et traces de justification. Chaque règle instanciée r possède des prémisses $P_r$, une conclusion $c_r$ et une priorité $\rho_r$.

$$
F_0=B_F(O_t),\qquad
F_{n+1}=F_n\cup\{c_r:r\in B_R,\ P_r\subseteq F_n\},\qquad
F^\star=F_n\ \text{si}\ F_{n+1}=F_n.
$$

Les comparaisons numériques sont évaluées sur une photographie fixe avant le chaînage. Les règles ne suppriment aucun fait. Pour un univers fini de K faits possibles, chaque passe productive en ajoute au moins un. La fermeture demande au plus $K-|F_0|$ passes productives.

Un fait comprend identifiant, zone, valeur, tour et provenance. Chaînage avant sans négation récursive, jusqu’à absence de nouveau fait. Dédupliquer par règle, cible et tour. Reconstruire à chaque tour. Les propositions suivantes ont une priorité numérique destinée au filtrage des candidats.

| Règle | Condition observable | Conclusion et ordre suggéré | Priorité |
|---|---|---|---:|
| R1 | Obstruction ≥ 0,60 et pluie moyenne annoncée ≥ 12 dans les 4 tours | Drainage menacé, curer | 75 |
| R2 | R1 ou hauteur maximale ≥ 100 mm, avec assistés présents | Examiner évacuation et pompe | 85 |
| R3 | $e_5$ ou $e_8$ < 0,90 | Prioriser ou déployer le groupe | 90 |
| R4 | Rue ≥ 800 kg ou valorisation insuffisante avec file recyclable | Collecter ou trier | 55 |
| R5 | Patient en attente | Ambulance, priorité 100 si marge ≤ 2 tours, sinon 80 | 80–100 |
| R6 | File ≥ 30 ou arrivées prévues supérieures à la capacité | Corridor | 65 |
| R7 | Réserve inférieure à deux tours de besoin | Livraison | 85 |
| R8 | Feu positif | Éteindre ou établir un coupe-feu dans la zone voisine sous le vent | 95 |
| R9 | Pente ≥ 0,60 et saturation ≥ 0,50 | Stabiliser, puis examiner évacuation | 80 |
| R10 | Débris ou intégrité < 0,80 | Déblayer ou réparer | 70 |
| R11 | Température prévue ≥ 35 °C | Rafraîchir, en priorité les secteurs comptant le plus d’assistés | 60 |

Marge = délai restant avant décès moins trajet de prise en charge, chargement et transfert. Si aucun chemin n’existe, signaler le blocage avec le premier axe critique. Chaque conclusion garde ses prémisses. Les alertes R3, R4, R5 et R6 restent conditionnées à une action légale. Pour R4, considérer la valorisation insuffisante si la mission impose un seuil encore non atteint. L’agent expert seul remplit les deux ordres par priorité décroissante après validation. Le moteur de planification peut rejeter ses suggestions.

**(9.2) Priorité d’un ordre.** S’il existe plusieurs justifications, garder leur trace et la priorité maximale.

$$
\rho(a)=\max\big(\{10\}\cup\{\rho_r:P_r\subseteq F^\star,\ a\in\operatorname{suggestions}(r)\}\big).
$$

**Exemple.** Au marché, obstruction 0,90, pluie prévue de 24 mm et assistés présents. R1 déduit la menace sur le drainage. Une seconde passe active R2. L’agent envisage curage, évacuation et pompage. Si aucun bateau libre ne peut rejoindre le refuge, cette possibilité est retirée par les contraintes de la partie 4. L’explication conserve les faits et la cause du refus.

## 10. Modélisation de l’agent intelligent de planification

### 10.1 Référence théorique

Pour une croyance $b_t(s)=\Pr(S_t=s\mid\mathcal H_t)$ et l’état augmenté des compteurs du score, la récurrence exacte en horizon fini s’écrit

$$
V_H(b)=\mathbb E_b[J],\qquad
V_t(b)=\min_{a\in\mathcal A(b)}^{\rm lex}
\mathbb E_{o'\mid b,a}\big[V_{t+1}(\mathcal B(b,a,o'))\big].
$$

$\mathcal B$ est la mise à jour bayésienne après l’observation suivante. Dans le cas discret à observation déterministe,

$$
\mathcal B(b,a,o')(s')=
\frac{\mathbf{1}_{\{O(s')=o'\}}\sum_s P_t(s'\mid s,a)b(s)}
{\sum_v\mathbf{1}_{\{O(v)=o'\}}\sum_sP_t(v\mid s,a)b(s)}.
$$

Cette équation sert à définir la solution idéale. Le jeu approxime les futurs par échantillonnage et recalcule le conseil après chaque observation.

### 10.2 Recherche en faisceau

**(10.1) Coût empirique d’une séquence u.** Avec N futurs identiques pour tous les candidats et une prolongation commune,

$$
\widehat J_t(u)=\frac1N\sum_{n=1}^N J^{\rm feuille}\big(F^{(u)}(S_t,\xi^{(n)})\big).
$$

$$
B_0=\{()\},\quad C_{k+1}=\{u\oplus a:u\in B_k,\ a\in A_8(u)\},\quad
B_{k+1}=\operatorname{Top6}_{\min,\rm lex}(C_{k+1},\widehat J_t).
$$

$A_8$ désigne le filtre ci-dessous et $\oplus$ la concaténation. Ne jouer que le premier ordre composé de la meilleure séquence de profondeur achevée.

1. Énumérer les ordres légaux. Pour chaque type et cible, conserver le véhicule libre au trajet minimal. Donner aux ordres sans règle une priorité 10. Garder d’abord le meilleur de chaque type, puis compléter à 16 par priorité, délai et identifiant.
2. Construire les simples, paires compatibles et attente. Garder l’attente, les trois meilleurs simples et quatre meilleures paires par somme de priorités. Compléter jusqu’à huit si une catégorie manque. Le joueur conserve accès à toutes les actions légales.
3. Étendre les séquences sur quatre tours avec largeur six. Générer les suites sur la trajectoire de prévision centrale, sans glissement imprévu. Évaluer chaque préfixe sur huit futurs privés à l’aide du même moteur que le jeu. Pour chaque ordre futur devenu illégal, le remplacer par une attente, sans coût. Aucune observation future ne sert à choisir le premier ordre.
4. Pour comparer des préfixes, remplacer $m$ par la somme des écarts normalisés aux objectifs. Pour une borne minimale $L$, utiliser $c((L-x)/\max(1,L))$ et pour une borne maximale $U$, $c((x-U)/\max(1,U))$. Pour une limite stricte entière, réduire U de 1. Pour une condition binaire, 0 si satisfaite, 1 sinon. Évaluer les moyennes sur les tours déjà observés, avec déficit 0 si la fenêtre n’a pas commencé. À l’échéance finale employer le vrai $J$.
5. À chaque feuille intermédiaire, simuler deux tours supplémentaires sans nouvel ordre, dans la limite de H, pour compter les interventions et risques imminents. Classer par moyenne composante par composante des vecteurs, ordre lexicographique, puis par identifiants. Conserver les six meilleurs préfixes, développer, recommander la première combinaison de la meilleure séquence et recommencer au tour suivant.
6. Cible interactive de 300 ms dans un Web Worker. Conserver la dernière profondeur entièrement évaluée. Si aucune profondeur ne termine, afficher « conseil expert de secours » et journaliser le repli. Pour les mesures reproductibles désactiver le plafond temporel. Afficher profondeur, simulations et latence réellement obtenues.

Le faisceau réduit l’espace de recherche. Aucune optimalité globale n’est revendiquée. Les recommandations doivent citer une prémisse réelle, une alternative et la différence estimée à horizon identique. Si les estimations sont égales, l’indiquer. Aucune justification générée ne doit inventer une conséquence.

**Coût maximal à quatre tours.** Avec ces paramètres, au plus $8+3(6\times8)=152$ préfixes sont évalués, contre $8^4=4096$ feuilles pour une exploration complète de quatre décisions à huit choix. Avec huit futurs, cela représente jusqu’à 1 216 évaluations de préfixes. Une évaluation peut simuler plusieurs tours. La latence cible doit être mesurée.

### 10.3 Analyse contrefactuelle

Sauvegarder l’état avant chaque validation, le conseil, les ordres et les perturbations. Pour chaque désaccord, simuler sur huit tours au maximum deux branches, l’une avec l’action humaine, l’autre avec le conseil. À partir du second tour utiliser la même politique experte dans les deux branches avec les mêmes tirages extérieurs. Montrer le premier écart non nul de J et la courbe des services. Choisir le désaccord le plus favorable à l’alternative selon ce vecteur. Si aucune amélioration n’apparaît, l’annoncer. Distinguer ces deux reconstitutions de la partie réellement jouée. Une seule réalisation ne prouve pas que le conseil était meilleur en espérance.

$$
\Delta_t=J_{t:t+h}(S_t,a^{hum},\pi_E,\xi)-J_{t:t+h}(S_t,a^{IA},\pi_E,\xi),
\qquad h=\min(8,H-t).
$$

Un premier écart positif favorise le conseil. Conserver la même politique de continuation $\pi_E$ et les mêmes variables extérieures. Un feu affecté par les choix du joueur doit être recalculé dans chaque branche. Seuls les tirages exogènes sont partagés.

## 11. Modélisation du jeu et du tuteur intelligent

### 11.1 Définition d’une partie

$$
\mathcal D=(G,\mathcal X,S_0,H,\mu,\mathcal A,\{g_c\},\delta),\qquad
\mathcal J_t=(S_t,\mathrm{mode},\mathrm{phase},\mathrm{ordres},\mathrm{profil}).
$$

$\delta$ représente la difficulté. La phase suit le cycle observation → préparation → validation → résolution → observation, jusqu’au bilan. Préparer puis retirer un ordre laisse $S_t$ inchangé. Seule la validation avance le temps. La victoire et le score sont définis en partie 8.

**Écran de jeu.** Au centre, carte 2D avec les 9 quartiers, trames d’eau, foyers, véhicules interpolés, bâtiments et routes barrées. Une couche technique affichée à la fois. Clic sur une cellule pour lire ses valeurs et les branches touchées. Sélection d’un secteur ou tronçon pour lister ordres, prix, temps estimé, places réservées et motifs d’indisponibilité. Un aperçu du trajet précède l’envoi. En haut, heure, budget, population à risque et objectifs chiffrés. À droite, conseil avec boutons « Comparer » et « Préparer ces ordres ». En bas, chronologie, deux emplacements d’ordre, annulation avant confirmation, validation et pause. Doubler la couleur par des pictogrammes et des libellés. Interface française, utilisable sans connexion après installation.

**Modes.** Académie avec STI, Mission libre A–H, Défi comparé à graine fixe, Crises en cascade X et bac à sable avec choix des événements, du budget et de la difficulté. En bac à sable, afficher les métriques sans classement. Prévoir « Rejouer à l’identique » et « Nouvelle graine ». Une relecture n’écrit jamais dans le profil pédagogique.

### 11.2 Paramètres des huit missions et du scénario combiné

Tous les modules restent actifs. Hors événements, pluie nulle, température 28 °C, vent vers l’est, aucun accident ajouté. Stocks, files et installations suivent les valeurs précédentes. Les compteurs, protections et commandes temporaires commencent à zéro. Chaque ligne remplace uniquement les paramètres indiqués. Les conditions portent sur l’état final sauf mention contraire. Les objectifs de mission s’ajoutent au seuil humain commun de 40 décès au maximum.

| ID | Initialisation et événements | Réussite spécifique |
|---|---|---|
| A · Crue | Obstruction 0,90 en 6 et 7. Pluie de 24 mm/tour en 6,7,8 sur [4,15] | Au moins 100 évacués en refuge et moins de 8 tours de fermeture de 6–7 |
| B · Canicule | 40 °C sur [6,33], production nominale 560 kW sur [12,25] | Moyenne de $e_5,e_8$ sur l’épisode ≥ 0,90 et 24 secteurs-tours rafraîchis avec $e_i\ge0.8$ |
| C · Déchets | Masses 1 800 kg en 1,4,7. Production quadruplée dans ces secteurs sur [0,31] | Maximum final en rue ≤ 1 000 kg par secteur et ≥ 1 200 kg valorisés |
| D · Urgences | 8 patients en 4 au départ, puis 6 en 7 au tour 8 et 6 en 1 au tour 16 | Au moins 18 des 20 patients programmés stabilisés |
| E · Trafic | Arrivées de 45 véhicules/tour sur 1→4 et 4→5 sur [0,19], puis 42 sur 7→4 sur [12,27] | Somme sur 48 tours des trois files après service ≤ 5 000 véhicules-tours |
| F · Eau | Stocks de 6 m³ partout sauf 40 en 8. Production nominale 7 m³/tour sur [0,19]. Conduite 8→5 coupée sur [3,13] | Moyenne de $q_5$ ≥ 0,90 et au moins 6 secteurs avec $q_i=1$ à la fin |
| G · Incendie | Foyer 0,9 en (12,20) au départ et 0,7 en (11,12) au tour 9 | Aucun feu final et moins de 36 cellules ayant atteint 0,50 au moins une fois |
| H · Terrain | Saturation 0,62 en 0 et 2. Pluie 18 mm/tour sur ces secteurs sur [3,17] | Au moins un secteur stabilisé avant t=10 et au plus 4 tours d’isolement de 0, mesuré depuis 4 |
| X · Effet domino | Combiner A, C, D et F. Réduire la production électrique nominale à 350 kW sur [8,19]. Budget 1 500 | 12 patients programmés stabilisés, 60 évacués en refuge et indice de résilience ≥ 0,75 |

Les patients et foyers annoncés au départ sont installés avant le premier ordre. Les patients programmés plus tard apparaissent à la phase 3 du tour désigné. Initialiser les réseaux sur les champs de départ, sans prélever de stock. Sur une mission sans cible de valorisation, autoriser tout de même le tri. Un secteur-tour correspond à un secteur pendant un tour. Pour D et X, identifier les patients programmés au moyen d’un registre réservé dès le départ parmi les autonomes, sans les soustraire à l’exposition. S’ils sont déjà en soins à l’événement, conserver leur état. S’ils sont protégés et indemnes, compter l’accident évité comme succès, en l’affichant séparément. Les décès ne sont jamais des succès.

**Difficulté.** Facile multiplie le budget par 1,25 et les arrivées routières excédant 12 ainsi que les pluies par 0,85. Expert utilise 0,85 et 1,15 respectivement. Standard conserve les tables. Arrondir budget et arrivées à l’entier le plus proche. Les seuils de victoire sont des cibles de conception à éprouver avec une trajectoire gagnante enregistrée par mission avant diffusion.

### 11.3 Modèle du domaine et du joueur

**Séparation des rôles.** BKT estime la maîtrise d’une compétence au fil des occasions de raisonnement. FSRS programme le rappel d’un exercice précis en temps civil. Le premier choisit quoi travailler, le second indique quand revoir un exercice. Leur association est une décision de conception de RESILIA, à valider expérimentalement.

La matrice de rattachement $Q_{jk}$ vaut 1 si la carte j cible la compétence k, 0 sinon. On impose $\sum_kQ_{jk}=1$ pour que le résultat d’une carte n’actualise qu’une compétence. Le profil conserve $p_k$, le nombre d’essais indépendants et l’état mémoriel de chaque carte. Il ne modifie jamais les événements de la partie classée.

Cinq compétences, deux exercices initiaux chacune. Proposer cinq réponses par question numérique, soit le résultat correct et quatre distracteurs distincts. Pour une réponse entière positive v, prendre v+1 à v+4, remplacer les deux premiers par v−1 et v−2 si non négatifs, puis mélanger. Pour une réponse textuelle, utiliser les cinq options écrites dans la table. La première est correcte avant mélange. Afficher l’explication après réponse.

| Compétence | Carte | Question et corrigé |
|---|---|---|
| K1 Anticiper | A1 | Intervention de 2 tours puis de 3, départ au début du tour 0. Combien de tours entiers avant la fin des deux ? **5** |
| K1 | A2 | Une route ferme au début du tour 6. Dernier tour de départ pour finir un trajet de 3 tours avant fermeture ? **3** |
| K2 Prioriser | P1 | Une équipe, deux missions de 2 tours, délais de 3 et 6 tours. Quel délai traiter d’abord pour réussir les deux ? **3** |
| K2 | P2 | Il reste 7 tours et le transport complet en prend 5. Quelle marge reste-t-il ? **2** |
| K3 Allouer | R1 | Combien de rotations de 25 places faut-il pour 61 personnes ? **3** |
| K3 | R2 | Combien d’interventions à 35 crédits avec 120 crédits ? **3** |
| K4 Relier les réseaux | C1 | Drainage nominal 8, obstruction 0,75, station entièrement alimentée. Drainage effectif en mm ? **2** |
| K4 | C2 | Après une coupure à la station, quel service diminue directement dans le modèle ? **Production d’eau**, capacité du bus, combustible, pente, budget |
| K5 Raisonner sous incertitude | U1 | Sur 8 simulations, 2 isolements. Fréquence estimée en pourcentage ? **25** |
| K5 | U2 | Une évacuation prudente est suivie d’une absence de glissement. Que peut-on en déduire ? **Une réalisation ne suffit pas**, décision forcément mauvaise, risque initial nul, modèle parfait, prochain glissement certain |

Proposer une carte à l’entrée en Académie, puis aux tours 8, 16, 24, 32 et 40 si le joueur accepte. Pause du temps de jeu pendant la question. Une seule réponse indépendante, avant tout indice, constitue une preuve. Le joueur peut passer. Ne jamais transformer une défaite, un refus de conseil ou une réponse assistée en erreur BKT. En Défi, aucune interruption, bilan seulement.

### 11.4 BKT et mise à jour de la maîtrise

Par compétence, initialiser $p=P(L)=0.30$, apprentissage $T=0.12$, erreur malgré maîtrise $S=0.10$, réussite sans maîtrise $G=0.20$. Ces valeurs sont des hypothèses initiales. Pour une réponse correcte ou incorrecte respectivement,

$$
p^+_1=\frac{p(1-S)}{p(1-S)+(1-p)G},\qquad
p^+_0=\frac{pS}{pS+(1-p)(1-G)}.
$$

Après correction expliquée, $p'=p^+_y+(1-p^+_y)T$. Aucune transition en cas d’abstention. Pas d’oubli BKT explicite. Une réponse correcte initiale donne 0,699512, une erreur initiale 0,164746. Afficher « peu de preuves » avant trois observations indépendantes, puis « à travailler » sous 0,60, « en progression » jusqu’à 0,85 exclu, « maîtrise estimée » au-delà. Un seul identifiant d’essai peut mettre à jour une seule compétence une fois.

**(11.1) Prédiction avant réponse.**

$$
\Pr(Y=1\mid p)=p(1-S)+(1-p)G=0.2+0.7p.
$$

À $p=0.30$, la probabilité de répondre juste vaut 0,41. Une bonne réponse donne un posterior de $0.27/0.41=0.658537$. Après la transition d’apprentissage, $p'=0.658537+0.12(1-0.658537)=0.699512$. Le taux de bonnes réponses observé, la probabilité de réussir et le niveau de maîtrise ne sont donc pas interchangeables.

### 11.5 FSRS et révision espacée

**(11.2) Courbe de rappel de FSRS-6.** Pour une carte déjà apprise, noter $\sigma_j>0$ sa stabilité en jours, $d>0$ la valeur absolue de l’exposant appris et $\tau$ le temps écoulé en jours réels.

$$
f=0.9^{-1/d}-1,\quad
R_j(\tau)=\left(1+f\frac{\tau}{\sigma_j}\right)^{-d},\qquad
I_j(r)=\frac{\sigma_j}{f}\big(r^{-1/d}-1\big).
$$

On vérifie $R_j(0)=1$ et $R_j(\sigma_j)=0.90$. Pour une stabilité de quatre jours et une rétention cible de 90 %, l’intervalle théorique est de quatre jours. La date effective tient compte des phases d’apprentissage et des arrondis du moteur. Utiliser une version compatible FSRS-6 et conserver les paramètres effectivement employés. Les transitions de difficulté et de stabilité sont déléguées à la bibliothèque.

Employer la bibliothèque officielle du projet open-source **ts-fsrs**, installée localement et verrouillée à la version testée dans le fichier de dépendances. Utiliser les paramètres par défaut de cette version, rétention cible 0,90, dispersion aléatoire désactivée. Conserver version, paramètres et historique. Le moteur FSRS conserve notamment difficulté, stabilité, prochaine échéance et dernière révision par carte. Déléguer toute la transition au paquet.

$$
(c'_j,\ell_j)=FSRS_\theta(c_j,g_j,t_{\mathrm{UTC}}).
$$

- Une réponse fausse vaut Again. Une réponse correcte sans assistance vaut Good, ou Hard si le joueur signale une hésitation, Easy s’il signale un rappel très facile. Aucune note automatique fondée sur la vitesse. En cas d’indice ou d’abstention, proposer une correction libre, sans écriture FSRS ni BKT.
- Utiliser l’horloge réelle UTC, jamais les 15 minutes simulées. Une nouvelle partie ne fait pas avancer les échéances. Ne jamais revoir une carte avant sa date dans le parcours noté.
- À chaque occasion, choisir d’abord les cartes échues, par maîtrise BKT croissante puis échéance la plus ancienne. Sinon choisir une carte inédite de la compétence la moins maîtrisée, départage par nombre d’essais puis identifiant. Si aucune n’est disponible, proposer une démonstration non notée.
- Après une erreur, proposer une explication puis une variante libre chiffrée sans crédit supplémentaire. Si $p<0.60$, afficher la chaîne causale avant le prochain exercice libre. Si $p\ge0.85$ et au moins trois essais, proposer une mission combinée. Le joueur reste libre de refuser.
- Stocker localement profil pseudonyme, tentatives, états BKT, cartes, journaux FSRS et paramètres dans IndexedDB. Écriture transactionnelle et idempotente. Prévoir export JSON, import validé et remise à zéro confirmée. Aucune donnée nominative requise. Si FSRS est indisponible, garder BKT, afficher « révisions indisponibles » et ne pas fabriquer de dates.

**Démonstration au jury.** Charger un profil de démonstration distinct comportant des révisions anciennes explicitement synthétiques. Montrer une carte échue, la mise à jour BKT et la nouvelle date. Une démonstration de quelques minutes permet de vérifier la mécanique, pas d’établir un effet durable sur l’apprentissage.

**(11.3) Politique pédagogique.** Soit $D(\tau)$ l’ensemble des cartes échues et $k(j)$ la compétence ciblée. Quand D est non vide,

$$
j^\star=\arg\min_{j\in D(\tau)}^{\rm lex}\big(p_{k(j)},\mathrm{due}_j,j\big).
$$

Sinon, sur les cartes inédites, remplacer la date par le nombre d’essais de la compétence. Une compétence à faible maîtrise peut donner lieu à une démonstration libre sans avancer la date FSRS. On ne multiplie pas maîtrise BKT et rétention FSRS, qui décrivent deux objets distincts.

## 12. Évaluation scientifique et validation expérimentale

### 12.1 Hypothèses à tester

- H1. À scénarios et graines identiques, le planificateur diminue les décès moyens face au glouton.
- H2. À décès comparables, il améliore la résilience moyenne et le nombre de missions réussies.
- H3. L’échantillonnage de futurs apporte un avantage mesurable sur la prévision centrale, pour un temps de calcul acceptable.
- H4. Sur des personnes consentantes et des exercices de transfert inédits, le parcours adaptatif améliore le rappel différé face à un parcours fixe. Cette hypothèse nécessite une étude séparée.

### 12.2 Tests des invariants

| Test | Entrée | Résultat exigé |
|---|---|---|
| Carte | Toutes les cellules | 576 cellules, 64 par secteur, 14 tronçons physiques, 28 directions |
| Population | Initialisation, puis toute transition | 4 000 identifiants uniques, 822 assistés au départ |
| Eau de surface | 100 mm sur une cellule, aucun autre apport ou retrait, flux proposés de 80 et 120 mm | Flux ajustés de 40 et 60 mm, source vide, 250 m³ transférés |
| Drainage | 6 mm, obstruction 0,50, station alimentée à 50 % | 2,25 mm retirables |
| Route | Une seule cellule du trajet à 250 mm | Fermée dans les deux sens |
| File | 35 véhicules, 12 entrées, capacité 30 | Coût de départ 2 tours, 17 véhicules restants |
| Électricité | 100 kW disponibles, demandes successives 80 puis 70, aucune limite locale | 80 et 20 kW livrés |
| Hôpital | Intégrité 1, électricité 0,8, eau 0,6 | 21 lits actifs |
| Budget | 65 crédits, ordres de 40 et 30 | Combinaison refusée, aucun débit |
| Collecte | 1 200 kg dont 40 % recyclables, camion vide | 400 kg recyclables et 600 kg résiduels chargés, 200 kg en rue |
| Feu | Combustible nul et voisin en feu | Aucun embrasement |
| Terrain | Zone déjà effondrée | Aucun deuxième effondrement |
| BKT | Première réponse juste puis test séparé avec erreur initiale | 0,699512 et 0,164746 à $10^{-6}$ près |
| FSRS | 48 tours, horloge réelle figée | Aucun vieillissement artificiel de carte |
| Relecture | Même version, ordres, perturbations | État identique et aucune mise à jour pédagogique |
| Recommandation | Permuter les futurs privés, conserver la même observation | Même conseil en calcul fixe |

Vérifier à chaque transition l’absence de stock négatif, les capacités, les réservations, l’unicité des affectations et les bilans de matière. Pour l’eau potable, stock final y compris citerne = stock initial + production distribuée − consommations − extinction. Pour les déchets, masse initiale + production = rue + camions + file + élimination + valorisation. Tolérance absolue $10^{-6}$ en unité de simulation.

### 12.3 Protocole expérimental

1. **Aléatoire** choisit uniformément parmi les combinaisons légales, attente comprise. Aléa indépendant des événements.
2. **Glouton** minimise le vecteur après un seul tour de prévision centrale, sans prolongation, sur les huit candidats du planificateur. Pour cette baseline, comparer les cinq premières composantes, puis la priorité experte, puis le coût.
3. **Urgence** choisit les deux plus faibles marges de sauvetage compatibles. Hors urgence médicale, choisir les plus grands risques sanitaires puis l’ordre expert associé, sinon attendre.
4. **Expert** applique uniquement les priorités du système symbolique.
5. **RESILIA** utilise le faisceau et les futurs échantillonnés. Ajouter une ablation avec un seul futur central si le temps le permet.

Démonstration minimale M3 sur X, graines 101 à 105, comparant glouton et RESILIA. Campagne complète sur les neuf missions, trois difficultés et graines 101 à 130, soit 4 050 parties pour cinq politiques. Réserver 1 à 20 aux réglages. Comparer par paires sur la même graine, conserver les échecs et afficher effectifs, taux de victoire, décès, attente, RI, coût, médiane et 95e percentile de latence. Pour chaque écart moyen, proposer un intervalle à 95 % par rééchantillonnage de 2 000 jeux de paires. Ne pas conclure à une supériorité sur la seule démonstration.

**Validation de jouabilité.** Conserver pour chaque mission standard une trace de victoire complète sur la graine 7. Si elle manque, marquer la mission « équilibrage en cours ». Comparer également à l’inaction. Si une mission se gagne systématiquement sans agir, revoir sa configuration et versionner la modification. Sur un cas de trois interventions et quatre tours, comparer le solveur à l’énumération exhaustive en désactivant le filtrage et en gardant tous les préfixes. À perturbations identiques et déterministes, le résultat doit coïncider.

**Validation pédagogique.** Comparer les prédictions avant réponse $p(1-S)+(1-p)G$ aux réponses indépendantes par erreur quadratique moyenne. Évaluer séparément le rappel différé sur des cartes revues à échéance. Une étude d’apprentissage exigerait un prétest, un post-test sur des problèmes nouveaux et une comparaison à un parcours fixe. Ne pas assimiler l’évolution de BKT à un gain d’apprentissage démontré.

**(12.1) Estimation appariée.** Pour un indicateur de perte L et une même configuration, les différences calculées sur les mêmes graines sont

$$
d_i=L_i^{IA}-L_i^{base},\quad
\bar d=\frac1n\sum_i d_i,\quad
s_d^2=\frac{\sum_i(d_i-\bar d)^2}{n-1},\quad
SE(\bar d)=\frac{s_d}{\sqrt n}.
$$

Pour les décès, un résultat négatif favorise l’agent. Pour RI, inverser le signe de la perte ou préciser qu’une différence positive est favorable. Rééchantillonner les indices des paires ensemble. Pour une agrégation sur les missions, conserver les mêmes groupes de graines et publier les résultats par mission et difficulté.

**Exemple fictif de calcul.** Sur trois graines, les décès d’une référence seraient (5, 4, 6), ceux de l’IA (3, 4, 5). Les écarts sont (−2, 0, −1), la moyenne vaut −1 et l’erreur type $1/\sqrt3$. Ce calcul illustre la méthode, il ne constitue pas un résultat de RESILIA.

**(12.2) Évaluation prédictive du tuteur.** Pour les n réponses indépendantes enregistrées avant mise à jour, avec $y_i\in\{0,1\}$,

$$
BS=\frac1n\sum_{i=1}^n(\hat p_i-y_i)^2,\qquad
\hat p_i=p_{k,i}(1-S)+(1-p_{k,i})G.
$$

Pour FSRS, utiliser séparément la probabilité de rappel juste avant chaque révision différée. Pour le transfert, comparer les gains moyens prétest–post-test entre parcours. Une carte vue pendant l’entraînement ne peut pas servir de problème inédit au post-test.

### 12.4 Limites et références

Cette formalisation décrit un modèle réduit de jeu. Les seuils de dégâts, les priorités et les coefficients BKT sont des hypothèses de conception. La jouabilité des neuf missions, les temps de réponse et les effets pédagogiques restent à mesurer. Les résultats arithmétiques donnés dans le texte permettent de contrôler les calculs avant l’implémentation.

- AI Game Jam 2026/27, *Games for Resilient Cities*, brief et grille M1–M5, S1–S5 fournis par l’équipe.
- Yudelson, Koedinger et Gordon, [Individualized Bayesian Knowledge Tracing Models](https://www.cs.cmu.edu/~ggordon/yudelson-koedinger-gordon-individualized-bayesian-knowledge-tracing.pdf), formulation du suivi bayésien des compétences.
- Open Spaced Repetition, [description de l’algorithme FSRS](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm) et [implémentation TypeScript ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs). Consigner la version réellement installée et sa licence.
- Open Spaced Repetition, [courbe de rappel FSRS-6 et paramètres](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm/bccece8e7888c8121784ef9d9e8022d4961baf83), [implémentation de référence de la courbe](https://github.com/open-spaced-repetition/srs-benchmark/blob/main/models/fsrs_v6.py).


---

# Annexe B — Architecture et critères de compétition

## 9. Interface et contrat logiciel

**Écran de jeu.** Au centre, carte 2D avec les 9 quartiers, trames d’eau, foyers, véhicules interpolés, bâtiments et routes barrées. Une couche technique affichée à la fois. Clic sur une cellule pour lire ses valeurs et les branches touchées. Sélection d’un secteur ou tronçon pour lister ordres, prix, temps estimé, places réservées et motifs d’indisponibilité. Un aperçu du trajet précède l’envoi. En haut, heure, budget, population à risque et objectifs chiffrés. À droite, conseil avec boutons « Comparer » et « Préparer ces ordres ». En bas, chronologie, deux emplacements d’ordre, annulation avant confirmation, validation et pause. Doubler la couleur par des pictogrammes et des libellés. Interface française, utilisable sans connexion après installation.

**Modes.** Académie avec STI, Mission libre A–H, Défi comparé à graine fixe, Crises en cascade X et bac à sable avec choix des événements, du budget et de la difficulté. En bac à sable, afficher les métriques sans classement. Prévoir « Rejouer à l’identique » et « Nouvelle graine ». Une relecture n’écrit jamais dans le profil pédagogique.

| Module | Entrées | Sorties et responsabilité |
|---|---|---|
| configuration | Données versionnées JSON | Carte, coefficients, missions et textes validés |
| simulation | État, ordres et perturbations | État suivant, événements et contrôles d’invariants |
| réseaux | Grille, graphes, ressources | Chemins, flux, durées et coupures |
| expert | Observation | Faits dérivés, règles et ordres candidats |
| planificateur | Observation, modèles publics, budget de calcul | Conseil, alternatives, traces et durées |
| évaluation | Politiques, missions, graines | Journaux, agrégats CSV et relectures |
| tuteur | Exercice, réponse indépendante, heure UTC | BKT, échéances FSRS et parcours |
| interface | État public et interactions | Carte, ordres, comparaisons et bilan |

```mermaid
flowchart TD
  A["Configuration et événements"] --> B["Simulation et réseaux"]
  B --> C["Observation publique"]
  C --> D["Système expert"]
  D --> E["Planificateur"]
  E --> F["Copies du simulateur"]
  F --> E
  E --> G["Interface de jeu"]
  C --> G
  G -->|Ordres validés| B
  B --> H["Journal et évaluation"]
  H --> I["Bilan et relecture"]
  G -->|Réponses| J["Tuteur BKT et FSRS"]
  J -->|Exercices| G
```

Dépendances autorisées. L’interface appelle le moteur. Le planificateur appelle des copies du moteur. Le moteur ne dépend ni du navigateur, ni du tuteur, ni d’une politique. Les tableaux privés des futurs ne sortent pas du contrôleur de partie. Conserver une copie profonde de l’état aux tours 0, 8, 16, 24, 32, 40 et 48, ainsi que le journal des ordres et événements de tous les tours. Reconstruire les autres états en partant du dernier point de sauvegarde.

### Liste de contrôle du jury

| Critère | Preuve à présenter |
|---|---|
| M1 | Partie en direct, objectif, ordres, conséquences, score et fin |
| M2 | Arbre de décisions exploré et changement de recommandation après modification de l’état |
| M3 | Résultats appariés réels face au glouton |
| M4 | Diagramme du logiciel et explication de la transition d’un tour |
| M5 | README, rôles, licences, outils et limites |
| S1 à S4 | Tests, niveaux, explications, traces, configuration et automatisation |
| S5 | Extension facultative avec interface documentée de relecture pour un visualiseur indépendant. Ne la revendiquer qu’après intégration effective. |

En équipe de trois, répartir moteur et données, IA et évaluation, interface et STI. À deux, associer moteur et IA d’un côté, interface et STI de l’autre, avec tests et démonstration partagés. Chaque membre code et participe à la présentation. L’équipe dispose de six heures de construction selon le brief. Une livraison complète en une heure reste une hypothèse à mesurer.


**FIN DU PROMPT RESILIA — Après lecture, exécute la mission définie au début de ce fichier.**
