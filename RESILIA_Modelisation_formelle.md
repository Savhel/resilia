# RESILIA — Modélisation mathématique et spécification du jeu

**Version 1.0 · AI Game Jam 2026/27 · Cameroun · Document de référence pour Codex**

> Dans une ville fictive inspirée des contrastes entre les bas-fonds de Douala et les reliefs de Yaoundé, le joueur dirige les interventions municipales. Il dispose de deux ordres par tour. Faut-il évacuer le marché, dégager les caniveaux ou préserver l’électricité de la station de pompage avant la pluie ?

**Décision de conception.** La grille décrit où les phénomènes se produisent. Les graphes décrivent ce qui peut circuler. Les cellules touchées coupent des liaisons, les liaisons déterminent quels secours arrivent, les secours modifient la grille. Toutes les missions utilisent le même moteur.

**Portée.** Les valeurs ci-dessous sont des paramètres de jeu synthétiques, fixés pour rendre le prototype reproductible. Elles ne sont ni des données municipales ni des prévisions de danger. Ce document définit des règles à implémenter et à tester. Il ne présente aucun résultat de partie mesuré.

## 1. Contrat de simulation

Une partie est un processus de décision à horizon fini. On note

$$
\mathcal M=(\mathcal X,\mathcal G,\mathcal S,\mathcal A,P,O,J,H),\quad
S_{t+1}=F(S_t,a_t,\xi_t),\quad a_t\in\mathcal A(S_t).
$$

- $\mathcal X$ est la grille, $\mathcal G$ le jeu de graphes. $S_t$ contient les champs physiques, réseaux, habitants, stocks, équipes, missions en cours, commandes persistantes, événements déjà réalisés, compteurs et horloge.
- $O_t$ expose l’état courant et les distributions de prévision. Les tirages futurs et la graine de la partie sont privés au moteur. $P$ est la loi induite par $F$ et les perturbations $\xi_t$.
- $a_t$ est un ensemble de zéro à deux ordres compatibles. Passer est légal. $J$ classe les trajectoires. Le profil du joueur est séparé de l’état physique.
- $H=48$ tours de 15 minutes, départ à 06 h 00, fin à 18 h 00. Le tour $t=0$ couvre 06 h 00–06 h 15. Tous les intervalles écrits [a,b] incluent leurs bornes. Un débit indiqué « par tour » inclut déjà ces 15 minutes.
- Par défaut, la partie attend la validation du joueur. En mode continu, 5 secondes réelles par tour à ×1, pause et vitesses ×2 ou ×4. Les animations interpolent les positions sans modifier la simulation.
- $[x]_+=\max(0,x)$, $c(x)=\min(1,[x]_+)$, $s(f,d)=1$ si $d=0$, sinon $c(f/d)$. Réels en double précision, personnes et tours entiers. Aucun arrondi avant affichage sauf indication explicite. Égalités départagées par identifiant croissant.

### Ordre strict d’un tour

1. Afficher l’état, les échéances et les prévisions. Calculer le conseil sur une copie. Valider atomiquement les ordres et débiter leurs coûts une seule fois.
2. Appliquer les commandes immédiates. Faire avancer chaque véhicule d’un tour, terminer les services arrivés à échéance et réserver les ressources en transit. Les déplacements utilisent les routes connues au début du tour.
3. Tirer les événements du tour. Calculer dans cet ordre la demande électrique, l’alimentation, la production d’eau, les consommations et les services. Les dommages aux installations utilisent l’exposition du début du tour.
4. Depuis cette photographie commune, calculer les nouveaux déchets, l’eau de surface, le feu, les glissements et les files routières. Les flux entre cellules sont simultanés. Actualiser les routes et les dommages matériels pour le prochain tour.
5. Actualiser les soins, les expositions et la population, puis enregistrer les métriques, le journal et $S_{t+1}$. À $t+1=H$, arrêter après ce bilan. Une intervention inachevée ne reçoit aucun bénéfice anticipé.

Une conséquence circulaire passe par le tour suivant. Une panne provoquée par l’eau au tour 7 modifie le pompage au tour 8. Chaque transition doit produire le même résultat en inversant l’ordre de parcours des cellules.

## 2. Carte hybride entièrement déterminée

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

## 3. Population, ressources et ordres

### 3.1 Comptabilité humaine

Identifiants 0 à 3999 par quartier croissant, les assistés en premier. Chaque personne a une origine, une position, une classe autonome ou assistée, un cumul de danger $u=0$ et un statut sanitaire unique parmi indemne, en attente, en ambulance, hospitalisé, stabilisé ou décédé. Le refuge et le transit d’évacuation sont des positions. Conserver une seule entrée par personne, y compris après décès. Les cohortes homogènes sont une optimisation autorisée.

$$
4000=N_{vivants}+N_{décédés},\qquad occupation_j+réservations_j\le capacité_j.
$$

La capacité d’un refuge est fixe. Les nouvelles réservations de lits utilisent la capacité active de la dernière phase de service, initialement 36. Si une panne réduit la capacité sous les admissions déjà engagées, conserver les patients et réservations, bloquer toute nouvelle entrée et journaliser le dépassement subi. Jamais d’expulsion automatique. Les personnes hospitalisées ou évacuées sont protégées de l’exposition ambiante pour le reste de leur séjour. Les refuges disposent de réserves indépendantes pour les 12 heures. Les stabilisés restent à l’hôpital hors lit actif. Les demandes municipales restent basées sur la population initiale, approximation qui représente aussi l’activité économique.

### 3.2 Contrat d’une intervention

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

## 4. Équations des huit crises

### A · Inondation

En chaque cellule $x$, l’eau $w_x$ est en mm, initialement nulle. Un mm représente 2,5 m³. Avec la pluie $r_i$, le drainage nominal $d_i$, l’obstruction $o_i$, le taux d’alimentation de la station $e_8$ et la pompe temporaire $p_i\in\{0,1\}$, calculer

$$
b_x=[w_x+r_i-d_i(1-o_i)(0.5+0.5e_8)-25p_i]_+,\qquad H_x=1000z_x+b_x.
$$

Pour chaque voisin $y$, proposer $f_{xy}=0.12[H_x-H_y]_+$. Ajouter le débit de bord $\min(10,b_x)$ si éligible. Si la somme des sorties est positive, multiplier toutes les sorties par $\min(1,b_x/\sum_y f_{xy})$, bord inclus. Sinon, sorties nulles. La nouvelle eau est $b_x$ moins les sorties ajustées plus les entrées ajustées. Journaliser les retraits effectifs, plafonnés à l’eau disponible, dans l’ordre drainage, pompe, bord. Aucune eau n’est créée par un transfert.

### B · Canicule et répartition électrique

La température extérieure $T$ vaut 28 °C hors épisode. Pour la population initiale $N_i$, la demande en kW est

$$
D_i=0.10N_i+40\mathbf1_{i=5}+50\mathbf1_{i=8}+0.009N_i[T-30]_++20\mathbf1_{centre_i}.
$$

Production de $650h_2$ kW sauf événement. Affecter d’abord le générateur à son secteur, dans la limite de sa demande. Parcourir ensuite 5, 8, 4, 7, 6, 3, 0, 1, 2 après éventuel déplacement du secteur prioritaire en tête. Pour chaque destination, fournir le minimum du besoin résiduel, de la production restante et des capacités résiduelles du chemin unique. Décrémenter toutes les capacités utilisées. Le chemin vide n’impose aucune limite. Poser $e_i=s(E_i,D_i)$.

Le stress thermique vaut $r_i^T=c((T-32)/10)(1-0.45e_i-0.45e_i\mathbf1_{centre_i})$. Un secteur en panne totale a $e_i=0$. Pas de règle supplémentaire de blackout implicite.

### C · Collecte et recyclage

Deux stocks par secteur, recyclables et résiduels, en kg. Total initial 300 kg, dont 40 % recyclables. Production par tour $0.01N_i$ kg, même répartition. Au chargement retirer le minimum du disponible et de la capacité, au prorata des deux stocks. Au déchargement transférer au centre. Après les arrivées, le centre traite jusqu’à $300h_1$ kg par tour, recyclables en premier. Il valorise 90 % des recyclables traités en mode tri et 20 % sinon. Tout le reste traité est comptabilisé comme éliminé. Files, camions, quantités valorisées et éliminées initialement à zéro.

$$
o_i'=c(o_i+0.04[W_i/1000-0.7]_+),\qquad r_i^W=c((W_i-1000)/1200).
$$

$W_i$ est la masse en rue après production. L’obstruction initiale est 0,15. Un curage modifie l’obstruction avant le calcul de la pluie. L’obstruction créée par les nouveaux déchets agit au tour suivant.

### D · Urgences et santé

Tout nouvel accident désigne les premiers indemnes disponibles dans le secteur, hors refuge et transit, et les place en attente avec âge zéro. L’hôpital dispose de $\lfloor36h_5\min(e_5,q_5)\rfloor$ lits actifs, où $q_i$ est le taux de satisfaction en eau. Les admissions existantes sont prioritaires. À chaque tour occupé, un lit actif fournit un tour de soin, dans l’ordre d’admission puis d’identifiant. Après 4 tours de soins, le patient est stabilisé. Les lits hors service suspendent le soin. Un patient en ambulance ne reçoit pas encore de soin.

À la phase 5, calculer les risques sur les 16 cellules centrales. Prendre la moyenne de $c((w_x-80)/220)$ pour l’eau, la moyenne du feu pour l’incendie et la fraction couverte de débris pour le terrain. Poser

$$
r_i=c(0.65r_i^{eau}+0.8r_i^{feu}+r_i^{débris}+0.20r_i^T+0.12r_i^W+0.15(1-q_i)).
$$

Pour un indemne non protégé, $u'=\max(0,u+m r_i-0.04)$, avec $m=1.5$ pour les assistés et 1 sinon. À partir de $u'\ge 2+(\mathrm{id}\bmod 11)/5$, entrée en attente. Incrémenter d’un tour l’âge des patients déjà en attente ou en ambulance au début de la phase et toujours sans admission. À 8 tours pour les assistés ou 12 pour les autres, décès et libération des réservations. Toute nouvelle entrée de ce tour commence à zéro. Un patient admis avant cette mise à jour est à temps. Ces délais fictifs servent uniquement à créer des arbitrages ludiques.

### E · Congestion

Sur chaque direction, file initiale $n_e=10$ véhicules, capacité nominale 30 véhicules/tour, arrivées de base 12. Appliquer coefficient de praticabilité puis corridor et arrondir la capacité vers le bas. La file évolue selon

$$
n'_e=[n_e+A_e-K_e]_+.
$$

Les véhicules civils représentent des demandes de passage indépendantes par tronçon. Une sortie quitte la file, sans réinjection. Les secours sont exclus de ces files. Coût d’un tronçon ouvert $d_e=1+\lfloor n_e/K_e\rfloor$ tours, infini si $K_e=0$. Utiliser Dijkstra, à coût égal choisir la suite de nœuds lexicographiquement minimale. Un passage validé au tour courant utilise les capacités recalculées après les commandes immédiates.

### F · Eau potable

Chaque quartier contient initialement 24 m³ pour une capacité de 50 m³. Besoin par tour $d_i^Q=0.003N_i+1.5\mathbf1_{i=5}$ m³. La station propose $16h_8e_8$ m³ par tour. Distribuer par le même algorithme de chemins résiduels que l’électricité, en visant un stock de 30 m³ par quartier, hôpital en premier, puis stocks rapportés à la demande croissants. Ignorer la priorité électrique. La production non distribuée n’est pas prélevée.

Après distribution, livrer aux usagers $C_i=\min(Q_i,d_i^Q)$, déduire cette quantité et poser $q_i=s(C_i,d_i^Q)$. Le feu et la citerne utilisent le stock avant production du tour. Une citerne ne peut charger plus que le stock disponible en 8. Les volumes transportés ne comptent pas deux fois.

### G · Incendie

Intensité $b_x$ initialement nulle, combustible $f_x=1$ au marché et à la gare, 0,7 ailleurs. Après extinction, poser $\tilde b_x=[b_x-0.65s(v,3)]_+$ si $v$ m³ ont été engagés pour le secteur, sinon $\tilde b_x=b_x$. Pour chaque cellule, avec vent vers l’est par défaut,

$$
b'_x=c\left(\tilde b_x(0.88+0.35f_x)+f_x\sum_{y\sim x}a_{yx}\tilde b_y-0.015r_i\right),\quad
f'_x=[f_x-0.07\tilde b_x]_+.
$$

$a_{yx}=0.15$ dans le sens du vent, 0,025 à contrevent, 0,06 transversalement. Imposer $b'_x=0$ si $f'_x=0$ ou si $b'_x<0.01$. Une cellule sans combustible ne se rallume pas. Les foyers programmés prennent le maximum entre l’intensité indiquée et l’intensité présente. Pour éviter toute ambiguïté, les foyers annoncés à t apparaissent à l’ouverture du tour t, avant observation et ordres.

### H · Glissements de terrain

Saturation initiale $l_i=0.25$, protection $p_i=0$, terrain intact. À chaque tour

$$
l'_i=c(l_i+0.003r_i-0.012(1-o_i)),\qquad
P_i=\frac{1}{1+\exp(12-6s_i-5l'_i+6p_i)}.
$$

Ici $s_i$ est la pente de la table et $r_i$ la pluie en mm, distincte du risque sanitaire agrégé. Tirer une seule fois par secteur et par tour si pente ≥ 0,6, saturation ≥ 0,65 et terrain intact. Si $U<P_i$, marquer le terrain effondré définitivement et déposer des débris sur les neuf cellules centrées sur le nœud. Les débris peuvent fermer tous les accès. Pour déblayer depuis un voisin, l’équipe agit depuis l’extrémité accessible du tronçon. Une fois le nœud rejoint, elle peut nettoyer les cellules restantes du secteur au même coût et délai. Le nettoyage des débris hors route est un ordre « Déblayer secteur » accessible à partir de son nœud. Une stabilisation terminée avant le tirage est prise en compte.

## 5. Missions prêtes à configurer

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

## 6. Décisions, score et fin de partie

Pour les routes, la qualité est la moyenne sur les 28 directions de $s(K_e,n_e+12)$. Pour les déchets, prendre la moyenne de $1-r_i^W$. Calculer les taux globaux d’électricité et d’eau comme rapports des sommes fournies aux sommes demandées. Le service hospitalier est la capacité active divisée par 36. Toutes les mesures sont prises en fin de tour avec le dernier service calculé.

$$
Q_t=0.25E_t+0.25W_t+0.20H_t+0.15R_t+0.15D_t,\qquad RI=\frac1H\sum_{t=1}^H Q_t.
$$

Ici $W$ signifie eau potable, $D$ propreté. Afficher $100RI$ sur 100 et sa courbe. Pour le classement, minimiser dans l’ordre lexicographique

$$
J=(d,\,m,\,u,\,\sum_t(1-Q_t),\,\sum_j(1-h_j),\,budget\ dépensé).
$$

$d$ désigne les morts, $m$ le nombre de conditions spécifiques non satisfaites, $u$ la somme des personnes en attente ou en ambulance à chaque fin de tour. Une condition composée par « et » donne deux tests. La survie prime sur tous les autres critères. Le score de résilience ne remplace pas la victoire. Pour les objectifs « aucun feu » et « secteur stabilisé avant t=10 », garder un indicateur binaire. Pour les compteurs cumulés de la mission E, évaluer le dépassement à la date de la feuille. Une partie perdue continue jusqu’au bilan pour permettre la comparaison.

**Rang.** D si défaite, C si victoire, B si victoire avec ≤ 10 décès et $RI\ge0.80$, A si victoire sans décès et $RI\ge0.90$, S si A et au moins 20 % du budget initial préservé. Retenir le rang maximal atteint. Un record ne se compare qu’à mission, difficulté, version et graine identiques.

## 7. Intelligence artificielle et système expert

### 7.1 Base de connaissances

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

### 7.2 Incertitude et reproductibilité

Pour chaque secteur et tour, la pluie annoncée non nulle est multipliée par 0,75, 1 ou 1,25 avec probabilités 0,20, 0,60 et 0,20. Les arrivées routières de crise reçoivent indépendamment −3, 0 ou +3 avec les mêmes probabilités. Tirages indépendants des glissements. Autres événements déterministes et annoncés quatre tours avant leur apparition. Pour plus tard, supposer le régime courant prolongé, sauf fin d’épisode déjà annoncée. Les dates d’arrivée des patients ne sont pas exposées avant l’annonce. Les flux routiers de base restent fixes.

Générer un tableau privé de variables uniformes pour tous les tours, secteurs et directions avant la partie. Générateur de référence Mulberry32, graine entière non signée, ordre tour puis pluie 0–8, glissement 0–8, puis trafic par paire orientée croissante. Toujours réserver les tirages, même si inutilisés. Archiver la table avec la partie pour garantir la relecture. Les simulations privées de l’IA utilisent d’autres tables générées à partir de $1000000+1000t+n$ pour l’échantillon n. Partager les mêmes futurs entre candidats d’une même décision.

### 7.3 Recherche en faisceau et Monte-Carlo

1. Énumérer les ordres légaux. Pour chaque type et cible, conserver le véhicule libre au trajet minimal. Donner aux ordres sans règle une priorité 10. Garder d’abord le meilleur de chaque type, puis compléter à 16 par priorité, délai et identifiant.
2. Construire les simples, paires compatibles et attente. Garder l’attente, les trois meilleurs simples et quatre meilleures paires par somme de priorités. Compléter jusqu’à huit si une catégorie manque. Le joueur conserve accès à toutes les actions légales.
3. Étendre les séquences sur quatre tours avec largeur six. Générer les suites sur la trajectoire de prévision centrale, sans glissement imprévu. Évaluer chaque préfixe sur huit futurs privés à l’aide du même moteur que le jeu. Pour chaque ordre futur devenu illégal, le remplacer par une attente, sans coût. Aucune observation future ne sert à choisir le premier ordre.
4. Pour comparer des préfixes, remplacer $m$ par la somme des écarts normalisés aux objectifs. Pour une borne minimale $L$, utiliser $c((L-x)/\max(1,L))$ et pour une borne maximale $U$, $c((x-U)/\max(1,U))$. Pour une limite stricte entière, réduire U de 1. Pour une condition binaire, 0 si satisfaite, 1 sinon. Évaluer les moyennes sur les tours déjà observés, avec déficit 0 si la fenêtre n’a pas commencé. À l’échéance finale employer le vrai $J$.
5. À chaque feuille intermédiaire, simuler deux tours supplémentaires sans nouvel ordre, dans la limite de H, pour compter les interventions et risques imminents. Classer par moyenne composante par composante des vecteurs, ordre lexicographique, puis par identifiants. Conserver les six meilleurs préfixes, développer, recommander la première combinaison de la meilleure séquence et recommencer au tour suivant.
6. Cible interactive de 300 ms dans un Web Worker. Conserver la dernière profondeur entièrement évaluée. Si aucune profondeur ne termine, afficher « conseil expert de secours » et journaliser le repli. Pour les mesures reproductibles désactiver le plafond temporel. Afficher profondeur, simulations et latence réellement obtenues.

Le faisceau réduit l’espace de recherche. Aucune optimalité globale n’est revendiquée. Les recommandations doivent citer une prémisse réelle, une alternative et la différence estimée à horizon identique. Si les estimations sont égales, l’indiquer. Aucune justification générée ne doit inventer une conséquence.

### 7.4 Analyse « Et si ? »

Sauvegarder l’état avant chaque validation, le conseil, les ordres et les perturbations. Pour chaque désaccord, simuler sur huit tours au maximum deux branches, l’une avec l’action humaine, l’autre avec le conseil. À partir du second tour utiliser la même politique experte dans les deux branches avec les mêmes tirages extérieurs. Montrer le premier écart non nul de J et la courbe des services. Choisir le désaccord le plus favorable à l’alternative selon ce vecteur. Si aucune amélioration n’apparaît, l’annoncer. Distinguer ces deux reconstitutions de la partie réellement jouée. Une seule réalisation ne prouve pas que le conseil était meilleur en espérance.

## 8. STI hybride BKT et FSRS

**Séparation des rôles.** BKT estime la maîtrise d’une compétence au fil des occasions de raisonnement. FSRS programme le rappel d’un exercice précis en temps civil. Le premier choisit quoi travailler, le second indique quand revoir un exercice. Leur association est une décision de conception de RESILIA, à valider expérimentalement.

### 8.1 Domaine et preuves pédagogiques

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

### 8.2 Bayesian Knowledge Tracing

Par compétence, initialiser $p=P(L)=0.30$, apprentissage $T=0.12$, erreur malgré maîtrise $S=0.10$, réussite sans maîtrise $G=0.20$. Ces valeurs sont des hypothèses initiales. Pour une réponse correcte ou incorrecte respectivement,

$$
p^+_1=\frac{p(1-S)}{p(1-S)+(1-p)G},\qquad
p^+_0=\frac{pS}{pS+(1-p)(1-G)}.
$$

Après correction expliquée, $p'=p^+_y+(1-p^+_y)T$. Aucune transition en cas d’abstention. Pas d’oubli BKT explicite. Une réponse correcte initiale donne 0,699512, une erreur initiale 0,164746. Afficher « peu de preuves » avant trois observations indépendantes, puis « à travailler » sous 0,60, « en progression » jusqu’à 0,85 exclu, « maîtrise estimée » au-delà. Un seul identifiant d’essai peut mettre à jour une seule compétence une fois.

### 8.3 Free Spaced Repetition Scheduler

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

## 10. Validation et protocole expérimental

### Tests avec résultats attendus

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

### Comparaison des agents

1. **Aléatoire** choisit uniformément parmi les combinaisons légales, attente comprise. Aléa indépendant des événements.
2. **Glouton** minimise le vecteur après un seul tour de prévision centrale, sans prolongation, sur les huit candidats du planificateur. Pour cette baseline, comparer les cinq premières composantes, puis la priorité experte, puis le coût.
3. **Urgence** choisit les deux plus faibles marges de sauvetage compatibles. Hors urgence médicale, choisir les plus grands risques sanitaires puis l’ordre expert associé, sinon attendre.
4. **Expert** applique uniquement les priorités du système symbolique.
5. **RESILIA** utilise le faisceau et les futurs échantillonnés. Ajouter une ablation avec un seul futur central si le temps le permet.

Démonstration minimale M3 sur X, graines 101 à 105, comparant glouton et RESILIA. Campagne complète sur les neuf missions, trois difficultés et graines 101 à 130, soit 4 050 parties pour cinq politiques. Réserver 1 à 20 aux réglages. Comparer par paires sur la même graine, conserver les échecs et afficher effectifs, taux de victoire, décès, attente, RI, coût, médiane et 95e percentile de latence. Pour chaque écart moyen, proposer un intervalle à 95 % par rééchantillonnage de 2 000 jeux de paires. Ne pas conclure à une supériorité sur la seule démonstration.

**Validation de jouabilité.** Conserver pour chaque mission standard une trace de victoire complète sur la graine 7. Si elle manque, marquer la mission « équilibrage en cours ». Comparer également à l’inaction. Si une mission se gagne systématiquement sans agir, revoir sa configuration et versionner la modification. Sur un cas de trois interventions et quatre tours, comparer le solveur à l’énumération exhaustive en désactivant le filtrage et en gardant tous les préfixes. À perturbations identiques et déterministes, le résultat doit coïncider.

**Validation pédagogique.** Comparer les prédictions avant réponse $p(1-S)+(1-p)G$ aux réponses indépendantes par erreur quadratique moyenne. Évaluer séparément le rappel différé sur des cartes revues à échéance. Une étude d’apprentissage exigerait un prétest, un post-test sur des problèmes nouveaux et une comparaison à un parcours fixe. Ne pas assimiler l’évolution de BKT à un gain d’apprentissage démontré.

## 11. Consigne de réalisation à transmettre à Codex

> Construis RESILIA conformément à cette spécification en TypeScript, avec Vite, Canvas 2D, contrôles HTML accessibles, Web Worker pour la planification, ts-fsrs local et tests automatisés. Respecte le règlement de la compétition, notamment l’heure autorisée de début du code spécifique. Lis le document entier avant de modifier le projet. Préserve les travaux existants. Sépare strictement simulation, politiques, configurations, interface et STI. Utilise les paramètres et les unités ci-dessus. En cas de contradiction, consigne le choix minimal dans un journal de décisions et ajoute un test.
>
> Fournis d’abord une partie A jouable du début au bilan avec actions, déplacements, IA de planification effective, comparaison gloutonne et relecture. Étends ensuite le même moteur à B–H et X, puis complète l’Académie, les profils, les modes et le bilan contrefactuel. Conserve les huit crises dans le périmètre final. Ne remplace jamais un calcul par une animation, un résultat fictif ou une recommandation préécrite.
>
> Exécute les tests de la section 10, la compilation et des parties sans interface. Vérifie dans le navigateur la sélection, l’annulation, le refus d’ordres incompatibles, la fin de partie, le rechargement et le fonctionnement hors ligne sans CDN. Fournis les commandes exactes d’installation, de démarrage, de test et d’évaluation. Produis un rapport des mesures réellement exécutées et liste les limites restantes. Aucune affirmation de réussite sans trace.
>
> Livre le dépôt, les données JSON versionnées, le verrou de dépendances, le diagramme d’architecture, le README et les résultats CSV. Dans le README, renseigne le problème local, les commandes, le rôle de chaque module, les entrées et sorties de l’IA, la baseline, les métriques, les contributions réelles, chaque réutilisation et sa licence, ainsi que les assistants IA employés. Ne fabrique aucun nom de membre, aucune licence ni aucune mesure. Prépare une démonstration locale reproductible et une capture de secours.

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

## 12. Références et limites

- AI Game Jam 2026/27, *Games for Resilient Cities*, brief et grille M1–M5, S1–S5 fournis par l’équipe.
- Yudelson, Koedinger et Gordon, [Individualized Bayesian Knowledge Tracing Models](https://www.cs.cmu.edu/~ggordon/yudelson-koedinger-gordon-individualized-bayesian-knowledge-tracing.pdf), formulation du suivi bayésien des compétences.
- Open Spaced Repetition, [description de l’algorithme FSRS](https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm) et [implémentation TypeScript ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs). Consigner la version réellement installée et sa licence.
- Les paramètres hydrauliques, sanitaires, urbains, pédagogiques et les seuils de victoire sont des choix de conception. La ville est fictive. Aucune validation opérationnelle ou clinique n’est revendiquée. Les interventions relèvent exclusivement des règles du jeu.

