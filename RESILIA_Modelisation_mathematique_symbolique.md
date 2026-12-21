# RESILIA — Modélisation mathématique et formelle d’un système intelligent de gestion de crises urbaines

**Modèle général du jeu, de l’aide à la décision et du système tutoriel intelligent**

Une municipalité sait que de fortes pluies sont possibles. Elle peut mobiliser une équipe pour dégager les caniveaux du marché ou l’envoyer protéger une infrastructure. Si elle choisit le marché, le drainage peut s’améliorer avant la pluie. Si l’équipe arrive trop tard, la route de l’hôpital risque de devenir impraticable. Comment comparer ces décisions avant de connaître la pluie qui tombera réellement ?

Cette question sert de fil conducteur. Nous allons d’abord décrire la ville, puis écrire les lois qui la font évoluer. Nous pourrons ensuite définir ce que signifie « mieux décider », construire un agent qui compare les options et expliquer au joueur les conséquences de ses choix.

### Comment lire ce document

Une même équation doit pouvoir représenter des villes de tailles différentes. La population, le budget, les durées, les vitesses, les seuils et les coefficients restent donc symboliques. Les valeurs zéro et un servent notamment à exprimer l’absence, la présence, les proportions et le passage au tour suivant.

| Nature | Question | Exemple |
|---|---|---|
| Paramètre | Quelle propriété est fixée avant la partie ? | La capacité nominale de drainage $D_i^{\max}$ |
| Variable d’état | Que sait-on actuellement ? | Le taux d’obstruction $O_i(t)$ |
| Variable de décision | Que peut choisir le joueur ? | Envoyer une équipe au quartier $i$ |
| Perturbation | Que subit la ville ? | L’intensité de pluie $R_i(t)$ |
| Grandeur calculée | Que déduit-on du modèle ? | Le débit de drainage $D_i(t)$ |

L’indice $i$ désigne un quartier et $t$ un instant de décision. L’écriture $D_i(t)$ se lit « débit de drainage du quartier i à l’instant t ». Le symbole $\Delta t$ désigne la durée séparant deux décisions. On écrit $[x]_+=\max(0,x)$ pour ne garder que la partie positive de $x$, et $c(x)=\min(1,\max(0,x))$ pour ramener une proportion dans son domaine.

## 1. Formalisation générale du problème

### 1.1 Problème posé

Considérons une ville constituée de quartiers interconnectés. Chaque quartier possède une population, des infrastructures et des caractéristiques environnementales propres. Plusieurs crises peuvent y apparaître, se propager et se renforcer. La municipalité dispose de moyens limités pour prévenir les dommages, secourir les habitants et rétablir les services.

Le joueur incarne cette autorité. À chaque décision, il choisit où intervenir, avec quels moyens, à quel moment et dans quel ordre. Une intervention en cours limite ses possibilités futures.

### 1.2 Représentation formelle du système

On représente l’ensemble du problème par le tuple

$$
\mathcal M=\langle
\mathcal G,\mathcal P,\mathcal I,\mathcal R,\mathcal C,
\mathcal S,\mathcal A,\mathcal T,\mathcal O,\mathcal U,\mathcal K,H
\rangle.
$$

Un tuple est ici une liste ordonnée des éléments nécessaires pour définir le problème.

| Symbole | Définition |
|---|---|
| $\mathcal G$ | Grille et réseaux de la ville |
| $\mathcal P$ | Ensemble des habitants |
| $\mathcal I$ | Ensemble des infrastructures |
| $\mathcal R$ | Ensemble des ressources mobilisables |
| $\mathcal C$ | Ensemble des types de crises |
| $\mathcal S$ | Ensemble des états possibles de la ville |
| $\mathcal A$ | Ensemble des décisions envisageables |
| $\mathcal T$ | Loi décrivant comment la ville change d’état |
| $\mathcal O$ | Fonction qui détermine ce que le joueur peut observer |
| $\mathcal U$ | Critère permettant de comparer les résultats des décisions |
| $\mathcal K$ | Ensemble des connaissances expertes |
| $H$ | Nombre de pas de temps couverts par la partie |

### 1.3 L’équation centrale du projet

$$
\boxed{S_{t+1}=F(S_t,a_t,\xi_t)}
$$

- $S_t\in\mathcal S$ est l’état actuel de la ville. Il contient aussi les interventions déjà lancées et leurs durées restantes.
- $a_t$ est l’ensemble des ordres donnés à cet instant.
- $\xi_t$ regroupe les événements extérieurs survenant pendant le tour.
- $F$ est la fonction qui applique les interventions et les lois d’évolution.
- $S_{t+1}$ est le nouvel état obtenu.

**Interprétation.** L’état futur dépend de la situation de départ, des décisions et des événements que le joueur ne contrôle pas. Les équations des huit crises détaillent chacune une partie de $F$.

Une politique $\pi$ est une stratégie qui indique quelle décision prendre en fonction des informations disponibles. Si $o_t=\mathcal O(S_t)$ est l’observation courante et $\mathcal H_t$ l’historique des observations et décisions jusqu’à cet instant, alors

$$
a_t=\pi(\mathcal H_t)\in\mathcal A(S_t).
$$

$\mathcal A(S_t)$ contient uniquement les décisions réalisables dans cet état. La partie 4 définit cet ensemble et la partie 8 précise comment comparer les politiques.

## 2. Modélisation mathématique de la ville

### 2.1 Pourquoi deux représentations ?

L’eau peut se déplacer entre deux lieux voisins même si aucune route ne les relie. À l’inverse, une ambulance doit suivre des routes praticables. On associe donc une grille pour les phénomènes physiques à des graphes pour les déplacements et les réseaux techniques.

### 2.2 La grille spatiale

Soient $n_x$ le nombre de colonnes et $n_y$ le nombre de lignes. L’ensemble des cellules est

$$
\mathcal X=\{1,\ldots,n_x\}\times\{1,\ldots,n_y\}.
$$

Une cellule $x=(u,v)$ est repérée par sa colonne $u$ et sa ligne $v$. On lui associe une superficie $A_x$, une altitude $z_x$, une hauteur d’eau $h_x(t)$ et une intensité de feu $b_x(t)$. Son voisinage $\mathcal N(x)$ regroupe les cellules qui partagent un côté avec elle.

L’ensemble $V$ contient les quartiers. La fonction $g:\mathcal X\to V$ associe chaque cellule à son quartier. Le territoire et la superficie du quartier $i$ sont donc

$$
\mathcal X_i=\{x\in\mathcal X:g(x)=i\},
\qquad A_i=\sum_{x\in\mathcal X_i}A_x.
$$

### 2.3 Les graphes multicouches

Pour chaque type de réseau $\ell$, on définit un graphe $G^\ell=(V,E^\ell)$ où $E^\ell$ contient les liaisons de ce réseau.

| Couche | Ce qui circule | Grandeur qui limite le passage |
|---|---|---|
| Routière | Véhicules et équipes | Capacité de circulation |
| Électrique | Puissance électrique | Puissance transmissible |
| Hydraulique | Eau potable | Débit des conduites |
| Drainage | Eau de ruissellement | Débit d’évacuation |
| Navigable | Bateaux | Accessibilité des voies d’eau |

La représentation complète est $\mathcal G=(\mathcal X,g,\{G^\ell\}_{\ell})$. Les liaisons peuvent être orientées lorsque le sens du transfert compte.

### 2.4 Comment la grille agit-elle sur une route ?

On note $\Gamma_{ij}$ l’ensemble des cellules traversées par la route reliant les quartiers $i$ et $j$. La hauteur d’eau moyenne d’un quartier et la hauteur maximale sur une route sont

$$
\bar h_i(t)=\frac{\sum_{x\in\mathcal X_i}A_x h_x(t)}{A_i},
\qquad
h_{ij}^{\max}(t)=\max_{x\in\Gamma_{ij}}h_x(t).
$$

La moyenne décrit la situation générale. Le maximum permet de détecter un passage critique. Si $h_{ij}^{\rm fermeture}$ est le seuil au-delà duquel la route est impraticable, alors

$$
h_{ij}^{\max}(t)\ge h_{ij}^{\rm fermeture}
\Longrightarrow a_{ij}(t)=0.
$$

$a_{ij}(t)\in[0,1]$ représente la praticabilité de la route. Une route fermée a une capacité nulle. La présence de feu ou de débris peut aussi réduire cette praticabilité.

## 3. Modélisation de la population et des infrastructures

### 3.1 Population

Pour éviter de traiter séparément des habitants qui ont exactement la même situation, on peut les regrouper en cohortes. Dans cette partie, la lettre $g$ en indice désigne une cohorte. Son état est décrit par

$$
p_g(t)=\big(N_g(t),o_g,l_g(t),v_g,s_g(t),u_g(t)\big).
$$

| Terme | Signification |
|---|---|
| $N_g(t)$ | Nombre de personnes dans la cohorte |
| $o_g$ | Quartier d’origine |
| $l_g(t)$ | Localisation actuelle, y compris un véhicule ou un refuge |
| $v_g$ | Niveau de vulnérabilité |
| $s_g(t)$ | État sanitaire |
| $u_g(t)$ | Situation de protection, par exemple en attente d’évacuation ou à l’abri |

Une personne évacuée peut encore avoir besoin de soins. On distingue donc sa situation sanitaire de sa protection. Si seule une partie d’une cohorte est évacuée, on la sépare en deux groupes dont la somme des effectifs reste inchangée.

En supposant une ville sans entrée ni sortie de population pendant la partie, on impose

$$
N_{\rm initial}=N_{\rm vivants}(t)+N_{\rm décédés}(t).
$$

### 3.2 Exposition aux crises

Considérons une cohorte $g$ située dans le quartier $i$. Pour chaque crise $k\in\mathcal C$, on définit son intensité normalisée $r_{ik}(t)$, la sensibilité $v_{gk}$ de la cohorte, la fraction de protection $\eta_{gk}(t)$ et un taux de danger de référence $\lambda_k^{\rm ref}$ par unité de temps. Les trois premières grandeurs sont comprises entre zéro et un.

Sous l’hypothèse simplificatrice que les taux de danger s’additionnent, on obtient

$$
\lambda_g(t)=\sum_{k\in\mathcal C}
\lambda_k^{\rm ref}\,r_{ik}(t)\,v_{gk}\big(1-\eta_{gk}(t)\big).
$$

Si ce taux reste constant pendant le tour, la probabilité de subir le dommage étudié est

$$
p_g^{\rm dommage}(t)=1-\exp\big(-\lambda_g(t)\Delta t\big).
$$

La première équation mesure la pression exercée par les crises. La seconde transforme ce taux en probabilité. On définit séparément le dommage étudié, par exemple une nouvelle blessure, et la population qui peut encore le subir. Ces probabilités sont des hypothèses de simulation pédagogique.

### 3.3 Infrastructures

Chaque infrastructure $j\in\mathcal I$ possède une capacité nominale $C_j^{\max}$, une intégrité physique $h_j^{\rm infra}(t)\in[0,1]$ et un ensemble $\mathcal D_j$ de services indispensables.

Pour une ressource $r$ requise en quantité positive, on définit son taux de satisfaction par

$$
q_{jr}(t)=\min\left(1,\frac{Q_{jr}^{\rm fourni}(t)}{Q_{jr}^{\rm requis}(t)}\right).
$$

Une demande nulle est considérée comme satisfaite. Si chaque ressource est indispensable, on retient le service le moins disponible.

$$
C_j^{\rm eff}(t)=C_j^{\max}h_j^{\rm infra}(t)
\min_{r\in\mathcal D_j} q_{jr}(t).
$$

Pour une infrastructure autonome, le facteur de dépendance vaut un. Pour les lits d’un hôpital, on arrondit la capacité effective à l’entier inférieur. Si l’eau constitue déjà le facteur limitant, améliorer uniquement l’électricité ne libère aucun lit supplémentaire.

## 4. Modélisation des ressources et des interventions

### 4.1 Trois comportements à distinguer

| Ressource | Variable à suivre | Effet d’une intervention |
|---|---|---|
| Moyen réutilisable | Position, mission et disponibilité | Une ambulance reste mobilisée jusqu’à la fin du transport |
| Stock consommable | Quantité restante | Le carburant diminue lorsqu’il est utilisé |
| Capacité partagée | Occupation et réservations | Un lit réservé réduit les admissions encore possibles |

### 4.2 Définition d’un ordre

Un ordre $a$ est caractérisé par son origine, sa destination, les moyens nécessaires, sa quantité, son coût, ses préconditions et ses effets. Pour une intervention comprenant un trajet d’approche, un service et une livraison éventuelle, sa date de fin est

$$
\tau_a^{\rm fin}=\tau_a^{\rm départ}
+d_a^{\rm approche}+d_a^{\rm service}+d_a^{\rm livraison}.
$$

Les $\tau$ sont des dates et les $d$ des durées. Une phase absente a une durée nulle. Si une route ferme, la durée résiduelle est recalculée. Le départ d’un bateau et l’arrivée des personnes au refuge sont deux événements distincts.

### 4.3 Variables de décision et contraintes

Pour chaque ordre candidat $a$ au tour $t$, on définit

$$
x_a(t)=
\begin{cases}
1 & \text{si le joueur lance cet ordre},\\
0 & \text{sinon}.
\end{cases}
$$

Les sommes suivantes portent sur les ordres candidats du tour. Soient $L_t$ le nombre maximal d’ordres, $B_t$ le budget disponible, $c_a$ le coût et $P_a(S_t)$ l’indicateur que les préconditions de l’ordre sont réunies.

$$
\sum_a x_a(t)\le L_t,\qquad
\sum_a c_a x_a(t)\le B_t,\qquad x_a(t)\le P_a(S_t).
$$

Pour un moyen $m$, $z_m(t)$ vaut un s’il est déjà occupé et $u_{ma}$ vaut un si l’ordre $a$ a besoin de ce moyen. L’exclusivité s’écrit

$$
z_m(t)+\sum_a u_{ma}x_a(t)\le1.
$$

Pour un refuge $j$, on note $O_j$ les places occupées, $R_j$ les places déjà réservées et $q_{ja}$ les places demandées par le nouvel ordre.

$$
\sum_a q_{ja}x_a(t)\le [C_j^{\rm eff}(t)-O_j(t)-R_j(t)]_+.
$$

Deux évacuations peuvent être réalisables séparément et incompatibles ensemble. C’est pourquoi on vérifie la somme des demandes avant de confirmer la décision.

Pour tout consommable $r$, son stock $Z_r$ obéit au bilan

$$
Z_r(t+1)=Z_r(t)+A_r(t)-U_r(t),\qquad
0\le Z_r(t+1)\le Z_r^{\max}.
$$

$A_r(t)$ est la quantité reçue et $U_r(t)$ la quantité effectivement utilisée durant le tour. Le budget suit la même logique. Toutes ces contraintes définissent l’ensemble $\mathcal A(S_t)$.


## 5. Modélisation individuelle des huit crises

Chaque phénomène possède sa propre grandeur d’état. On suit un volume pour l’eau, une puissance pour l’électricité, une masse pour les déchets et un nombre de personnes pour les urgences. Les symboles introduits dans chaque sous-partie s’appliquent au phénomène étudié. Les débits sont multipliés par $\Delta t$ pour obtenir des quantités par tour.

### A. Inondations

**Question.** Quel volume d’eau reste-t-il dans un quartier après la pluie, les écoulements et les interventions ?

Soit $V_i(t)$ le volume d’eau de surface du quartier $i$. On note $A_i$ sa superficie, $R_i(t)$ la hauteur de pluie efficace par unité de temps, $q_{ij}(t)$ le débit qui s’écoule de $i$ vers $j$, $D_i(t)$ le débit de drainage et $U_i(t)$ le débit de pompage.

$$
V_i(t+1)=V_i(t)+\Delta t\left(
A_i R_i(t)+\sum_jq_{ji}(t)-\sum_jq_{ij}(t)-D_i(t)-U_i(t)
\right).
$$

Le produit $A_iR_i(t)$ correspond au volume apporté par la pluie par unité de temps. La première somme est l’eau reçue des voisins et la seconde l’eau qui les rejoint. Les retraits effectifs sont limités à l’eau disponible.

Pour représenter l’effet des déchets, on introduit $O_i(t)$, la proportion de drainage obstruée, et $D_i^{\max}$, le débit maximal sans obstruction.

$$
D_i^{\rm disponible}(t)=D_i^{\max}(1-O_i(t)),\qquad
0\le D_i(t)\le D_i^{\rm disponible}(t).
$$

**Passage à la grille.** Le même bilan s’applique à une cellule $x$. Sa hauteur est $h_x=V_x/A_x$. Entre deux cellules voisines $x$ et $y$, un modèle d’écoulement possible est

$$
q_{xy}^{\rm proposé}(t)=\kappa_{xy}
\big[(z_x+h_x(t))-(z_y+h_y(t))\big]_+.
$$

$\kappa_{xy}$ transforme une différence de niveau en débit. L’eau s’écoule vers le niveau de surface le plus bas. Les flux proposés sont réduits proportionnellement si leur somme dépasse le volume mobilisable pendant le tour. Le volume du quartier est $\sum_{x\in\mathcal X_i}V_x$. On ne fait pas évoluer une seconde fois ce même volume à l’échelle du quartier.

**Décision du joueur.** Curer augmente le drainage disponible. Pomper retire de l’eau. Évacuer réduit l’exposition des habitants sans modifier le volume d’eau.

### B. Canicule et énergie

**Question.** Comment répartir la puissance disponible quand la demande augmente avec la température ?

On note $T_i(t)$ la température, $T_i^{\rm ref}$ le seuil de déclenchement de la demande supplémentaire, $D_i^{\rm base}(t)$ la demande électrique habituelle et $\alpha_i$ la puissance supplémentaire demandée par degré au-dessus du seuil.

$$
D_i^E(t)=D_i^{\rm base}(t)+\alpha_i[T_i(t)-T_i^{\rm ref}]_+.
$$

Si $E_i(t)$ désigne la puissance réellement fournie et $E^{\max}(t)$ la puissance totale disponible,

$$
0\le E_i(t)\le D_i^E(t),\qquad
\sum_i E_i(t)\le E^{\max}(t).
$$

Pour une ligne électrique $e$, on note $f_e^E$ le flux qui la traverse et $K_e^E$ sa puissance transmissible. La contrainte locale est $|f_e^E(t)|\le K_e^E(t)$. À chaque nœud, la puissance reçue et produite doit égaler la puissance consommée et transmise dans ce modèle sans pertes.

$$
\delta_i^E(t)=D_i^E(t)-E_i(t).
$$

$\delta_i^E$ est la puissance manquante. Sur le tour, l’énergie non fournie vaut $\delta_i^E(t)\Delta t$. Une production globale suffisante ne garantit pas que chaque ligne puisse acheminer la puissance requise.

**Décision du joueur.** Donner priorité à une station de pompage peut être utile à plusieurs quartiers, même si sa population locale est faible.

### C. Déchets et recyclage

**Question.** La collecte et le traitement suivent-ils le rythme de production des déchets ?

Pour un quartier $i$ et une catégorie de déchets $k$, $W_{ik}$ désigne la masse en rue, $G_{ik}$ la masse produite pendant le tour et $C_{ik}$ la masse collectée.

$$
W_{ik}(t+1)=W_{ik}(t)+G_{ik}(t)-C_{ik}(t).
$$

La collecte est limitée par la masse accessible au moment du chargement et par la capacité libre du camion. Une fois collectés, les déchets sont en transit. On note $V_k$ la masse embarquée, $L_k$ la masse livrée au centre, $U_k$ la masse en attente de traitement et $T_k$ la masse traitée pendant le tour.

$$
V_k(t+1)=V_k(t)+\sum_i C_{ik}(t)-L_k(t),
$$

$$
U_k(t+1)=U_k(t)+L_k(t)-T_k(t).
$$

Si $\eta_k$ est la fraction valorisable effectivement récupérée, la masse recyclée vaut $\eta_k T_k(t)$. Le reste doit être compté parmi les résidus traités.

Soit $W_i^{\rm exposé}(t)$ la masse susceptible de boucher les caniveaux et $N_i^{\rm curage}(t)$ l’effort de nettoyage réalisé. Les paramètres $\alpha_i^W$ et $\beta_i^W$ traduisent respectivement la contribution des déchets et l’efficacité du curage.

$$
O_i(t+1)=c\left(O_i(t)+\alpha_i^W W_i^{\rm exposé}(t)\Delta t
-\beta_i^W N_i^{\rm curage}(t)\right).
$$

**Décision du joueur.** Collecter évite une accumulation future. Curer agit directement sur l’obstruction déjà présente. Cette distinction donne un sens différent à chaque action.

### D. Urgences médicales

**Question.** Quels patients secourir, dans quel ordre et vers quel hôpital les transporter ?

On note $M_{ik}$ le nombre de patients en attente dans le quartier $i$ et la classe de gravité $k$. Pendant le tour, $A_{ik}$ représente les nouveaux cas, $L_{ik}$ les patients embarqués, $F_{ik}^{\rm entrée}$ et $F_{ik}^{\rm sortie}$ les changements de classe et $D_{ik}$ les décès dans cette file.

$$
M_{ik}(t+1)=M_{ik}(t)+A_{ik}(t)-L_{ik}(t)
+F_{ik}^{\rm entrée}(t)-F_{ik}^{\rm sortie}(t)-D_{ik}(t).
$$

Les patients embarqués passent dans une file de transport. L’admission devient effective à l’arrivée. Pour chaque patient ou cohorte $p$, on suit le délai maximal simulé $d_p^{\max}$, le temps déjà attendu $w_p(t)$ et la durée estimée $\tau_{pj}(t)$ jusqu’à l’admission à l’hôpital $j$.

$$
m_{pj}(t)=d_p^{\max}-w_p(t)-\tau_{pj}(t).
$$

La marge $m_{pj}$ mesure le retard supplémentaire que cette intervention peut supporter. Une marge négative signale que le délai risque d’être dépassé. La réservation du lit doit respecter la partie 4.

**Décision du joueur.** Comparer les marges permet de distinguer deux groupes de même taille dont les délais ou les trajets diffèrent.

### E. Congestion urbaine

**Question.** Combien de temps les secours mettent-ils réellement à traverser la ville ?

Pour une route $(i,j)$, $n_{ij}(t)$ est le nombre de véhicules en attente. Les quantités $f_{ij}^{\rm entrée}$ et $f_{ij}^{\rm sortie}$ comptent les arrivées et les départs pendant le tour. La capacité nominale $K_{ij}$ est exprimée en véhicules par tour.

$$
n_{ij}(t+1)=n_{ij}(t)+f_{ij}^{\rm entrée}(t)-f_{ij}^{\rm sortie}(t).
$$

$$
K_{ij}^{\rm eff}(t)=a_{ij}(t)K_{ij},\qquad
0\le f_{ij}^{\rm sortie}(t)\le
\min\big(n_{ij}(t)+f_{ij}^{\rm entrée}(t),K_{ij}^{\rm eff}(t)\big).
$$

Lorsque la capacité est positive, on note $\rho_{ij}=n_{ij}/K_{ij}^{\rm eff}$ la charge relative. Avec $d_{ij}$ la longueur, $v_{ij}^{\rm libre}$ la vitesse sans congestion et $\alpha,\beta$ deux paramètres positifs de sensibilité, une loi de trajet possible est

$$
\tau_{ij}(t)=\frac{d_{ij}}{v_{ij}^{\rm libre}}
\left(1+\alpha\rho_{ij}(t)^\beta\right).
$$

Si la capacité est nulle, la durée est infinie. Pour une origine $o$ et une destination $d$, $\mathcal P_{od}(t)$ désigne les chemins actuellement praticables. Le trajet de durée estimée minimale est

$$
p^\star\in\arg\min_{p\in\mathcal P_{od}(t)}
\sum_{(i,j)\in p}\tau_{ij}(t).
$$

**Décision du joueur.** Un détour peut être plus rapide. Si aucun chemin n’est praticable, il faut rouvrir une liaison ou utiliser un autre moyen de transport.

### F. Pénurie d’eau potable

**Question.** Comment satisfaire la demande quand la production et le transport sont limités ?

$Q_i$ désigne le stock potable. Pendant un tour, $P_i$ est le volume produit, $L_i$ le solde des livraisons par citerne après déduction des chargements, $f_{ij}$ le volume envoyé par conduite, $C_i$ le volume consommé par les usagers, $F_i$ le volume utilisé contre les incendies et $W_i^{\rm perte}$ les pertes d’eau.

$$
Q_i(t+1)=Q_i(t)+P_i(t)+L_i(t)+\sum_j f_{ji}(t)
-\sum_j f_{ij}(t)-C_i(t)-F_i(t)-W_i^{\rm perte}(t).
$$

$$
0\le Q_i(t+1)\le Q_i^{\max},\qquad
0\le C_i(t)\le D_i^Q(t).
$$

$Q_i^{\max}$ est la capacité du réservoir et $D_i^Q$ la demande potable du tour. Si une station dépend de l’électricité, avec une production nominale $P_i^{\max}$ par tour et un taux de satisfaction électrique $q_i^E$,

$$
P_i(t)\le P_i^{\max}q_i^E(t).
$$

**Décision du joueur.** L’électricité permet de produire de l’eau. Les citernes déplacent un volume déjà disponible. La réserve accumulée peut éviter qu’une panne électrique se traduise immédiatement par une pénurie.

### G. Incendies urbains

**Question.** Faut-il concentrer les moyens sur le foyer actuel ou protéger les zones voisines ?

Pour chaque cellule $x$, $b_x$ est l’intensité normalisée du feu et $f_x$ la fraction de combustible restant. On note $\alpha_x$ le coefficient de croissance, $\delta_x$ celui d’extinction naturelle, $w_{yx}$ l’influence du feu voisin en $y$, $u_x$ l’effort d’extinction par unité de temps et $\gamma_x$ son efficacité.

$$
b_x(t+1)=c\left(
b_x(t)+\Delta t\left[
\alpha_x b_x(t)f_x(t)
+f_x(t)\sum_{y\in\mathcal N(x)}w_{yx}(t)b_y(t)
-\delta_x b_x(t)-\gamma_x u_x(t)
\right]\right).
$$

Avec $\mu_x$ le taux de consommation du combustible,

$$
f_x(t+1)=[f_x(t)-\mu_x b_x(t)\Delta t]_+.
$$

Quand le combustible est épuisé, on éteint le foyer de cette cellule. Le vent peut modifier les coefficients $w_{yx}$. Une même intensité peut ainsi se propager davantage dans une direction.

**Décision du joueur.** Un coupe-feu réduit le combustible disponible. Une intervention d’extinction agit sur l’intensité actuelle et consomme de l’eau.

### H. Glissements de terrain

**Question.** Comment prendre une décision préventive face à un événement dont la réalisation est incertaine ?

Soient $S_i^{\rm sol}$ la saturation du sol, $R_i$ la pluie, $D_i^{\rm sol}$ le drainage du sol et $\alpha_i,\beta_i$ les coefficients qui transforment ces flux en variation de saturation.

$$
S_i^{\rm sol}(t+1)=c\left(S_i^{\rm sol}(t)+
\Delta t\big(\alpha_iR_i(t)-\beta_iD_i^{\rm sol}(t)\big)\right).
$$

Pour un terrain encore intact, on construit un indicateur $z_i^{\rm risque}$ à partir de la pente $s_i$, de la fragilité $\phi_i$, de la saturation actualisée et de la protection $\psi_i(t)$.

$$
z_i^{\rm risque}=\theta_{\rm base}+
\theta_s s_i+\theta_h S_i^{\rm sol}(t+1)+
\theta_f\phi_i-\theta_p\psi_i(t).
$$

$\theta_{\rm base}$ est le niveau de référence. Les autres coefficients sont positifs et mesurent l’influence de chaque facteur. Une fonction logistique transforme cet indicateur en probabilité d’effondrement pour le tour.

$$
p_i^{\rm glissement}(t)=\frac{1}{1+\exp(-z_i^{\rm risque})}.
$$

On tire une variable uniforme $U_i(t)$ entre zéro et un. L’effondrement survient si le terrain est intact et si $U_i(t)<p_i^{\rm glissement}(t)$. Il n’est plus tiré sur un terrain déjà effondré.

**Décision du joueur.** Stabiliser réduit la probabilité d’effondrement. Évacuer réduit le nombre de personnes exposées. Déblayer rétablit l’accès après l’événement.


## 6. Modélisation des interactions et des crises en cascade

### 6.1 Dépendance entre phénomènes

Soit $X_t^k$ l’état de la crise $k$ et $\mathcal D(k)$ l’ensemble des autres phénomènes qui influencent son évolution. Sa transition générale est

$$
X_{t+1}^k=F_k\left(X_t^k,(X_t^j)_{j\in\mathcal D(k)},a_t,\xi_t\right).
$$

$F_k$ est la loi locale décrite en partie 5. Une interaction apparaît lorsque la sortie d’une équation sert d’entrée à une autre.

| Phénomène initial | Variable transmise | Conséquence possible |
|---|---|---|
| Déchets | Obstruction $O_i$ | Réduction du drainage |
| Inondation | Hauteur maximale $h_{ij}^{\max}$ | Fermeture d’une route |
| Congestion | Durée $\tau_{ij}$ | Réduction de la marge d’un patient |
| Panne électrique | Satisfaction $q_i^E$ | Production potable limitée |
| Pénurie d’eau | Volume disponible pour l’extinction | Progression du feu |
| Glissement de terrain | Présence de débris | Interruption d’une liaison |

### 6.2 Démonstration symbolique de l’intérêt du curage

Reprenons le problème du marché. L’obstruction actuelle est $O_i$. Une intervention achevée la réduit d’une quantité $\Delta O_i$ comprise entre zéro et $O_i$. Le drainage disponible avant et après intervention vaut

$$
D_i^{\rm avant}=D_i^{\max}(1-O_i),
\qquad
D_i^{\rm après}=D_i^{\max}(1-O_i+\Delta O_i).
$$

En soustrayant les deux expressions,

$$
\boxed{D_i^{\rm après}-D_i^{\rm avant}=D_i^{\max}\Delta O_i}.
$$

Si l’eau disponible suffit à utiliser toute cette capacité et si les autres flux sont identiques, le volume supplémentaire évacué au cours du tour est

$$
\Delta V_i=D_i^{\max}\Delta O_i\,\Delta t.
$$

Le gain moyen de hauteur d’eau est alors $\Delta V_i/A_i$. Pour savoir si la route de l’hôpital reste ouverte, il faut ensuite vérifier les cellules de la route. Une baisse de la moyenne ne suffit pas à le prouver.

**Ce que l’on vient de montrer.** L’action du joueur a un effet mesurable, obtenu par soustraction de deux situations comparables. Si le sol est sec ou si l’équipe arrive après la crue, le gain réalisé pendant le tour peut être nul.

### 6.3 Boucles de rétroaction

L’eau peut endommager l’alimentation d’une pompe, ce qui limite le pompage et augmente l’eau au tour suivant. Pour éviter de recalculer cette boucle indéfiniment, chaque phénomène lit les valeurs disponibles au début de sa phase. On valide ensemble les nouveaux états physiques. Leurs conséquences sur les réseaux s’appliquent au calcul suivant.

## 7. Modélisation du temps, de l’incertitude et des événements

### 7.1 Temps de simulation

Si $\tau_0$ est la date de départ, la date du tour $t$ est

$$
\tau_t=\tau_0+t\Delta t,\qquad t\in\{0,\ldots,H\}.
$$

Une intervention de durée $d_a$ nécessite $\lceil d_a/\Delta t\rceil$ intervalles de simulation. Les symboles d’arrondi supérieur garantissent que la fin d’une mission n’est pas anticipée. Une accélération de l’affichage ne modifie ni $\Delta t$ ni les lois physiques.

### 7.2 Prévision et réalisation

Pour un horizon futur $h$, on écrit

$$
\xi_{t+h}=\widehat\xi_{t+h\mid t}+\varepsilon_{t,h}.
$$

- $\widehat\xi_{t+h\mid t}$ est la prévision faite au tour $t$ pour le tour $t+h$.
- $\varepsilon_{t,h}$ est l’erreur de prévision encore inconnue au tour $t$.
- $\xi_{t+h}$ est la réalisation qui sera observée ultérieurement.

L’agent dispose de la prévision et d’hypothèses sur les erreurs. Le joueur dispose des mêmes informations. Le moteur conserve les réalisations futures hors de leur portée.

Pour un état actuel $s$, une décision $a$ et un ensemble d’états possibles $E$, la loi de transition de la partie 1 est

$$
\mathcal T(E\mid s,a)=\Pr\big(F(s,a,\xi_t)\in E\mid S_t=s,a_t=a\big).
$$

Une même décision peut donc produire plusieurs résultats. Le cas où les perturbations sont entièrement connues correspond à une transition déterministe.

### 7.3 Déroulement d’un tour

1. Observer l’état actuel, les alertes et les prévisions.
2. Formuler les conseils et laisser le joueur valider ses ordres.
3. Réserver les moyens, avancer les missions et appliquer les effets arrivés à échéance.
4. Réaliser les événements extérieurs, répartir les services et calculer les flux physiques.
5. Actualiser les réseaux, les populations, les ressources et les indicateurs.
6. Enregistrer l’état suivant et vérifier si l’horizon est atteint.

## 8. Modélisation des objectifs, des contraintes et du score

### 8.1 Comment reconnaître une bonne stratégie ?

Une trajectoire est la suite des états et décisions observés pendant une partie. On lui associe un vecteur de pertes

$$
J=(D,H_{\rm san},S_{\rm déf},I_{\rm dom},C_{\rm total}).
$$

| Symbole | Définition |
|---|---|
| $D$ | Nombre de décès cumulés |
| $H_{\rm san}$ | Dommages sanitaires non mortels cumulés, mesurés ici en temps d’attente des patients |
| $S_{\rm déf}$ | Durée cumulée de déficit de services, pondérée par leur importance |
| $I_{\rm dom}$ | Dommages matériels encore présents au terme de la partie |
| $C_{\rm total}$ | Coût cumulé des interventions |

En notant $M^{\rm attente}(t)$ le nombre de patients sans admission, transport compris, $\omega_j$ l’importance de l’infrastructure $j$ et $c_a$ le coût d’un ordre,

$$
H_{\rm san}=\sum_{t=0}^{H-1}M^{\rm attente}(t)\Delta t,\qquad
I_{\rm dom}=\sum_{j\in\mathcal I}\omega_j(1-h_j^{\rm infra}(H)),
$$

$$
C_{\rm total}=\sum_{t=0}^{H-1}\sum_a c_a x_a(t).
$$

Le critère $\mathcal U$ retenu est un ordre de préférence lexicographique. On minimise d’abord les décès, puis, en cas d’égalité, les dommages sanitaires, puis les autres composantes dans l’ordre indiqué.

$$
\boxed{\pi^\star\in\arg\min_{\pi\in\Pi}^{\rm lex}\mathbb E[J(\pi)]}.
$$

$\Pi$ regroupe les politiques respectant les contraintes de la partie 4 et l’information de la partie 7. L’espérance $\mathbb E$ représente la moyenne théorique sur les événements possibles. Une économie de budget ne peut donc pas compenser une augmentation des décès attendus.

### 8.2 Mesurer la résilience sur toute la partie

Pour chaque service essentiel $k$ de l’ensemble $\mathcal E$, on compare le service fourni $F_k(t)$ au service demandé $D_k(t)$. Lorsque la demande est positive,

$$
q_k(t)=\min\left(1,\frac{F_k(t)}{D_k(t)}\right).
$$

En l’absence de demande, le service est considéré comme satisfait. Chaque poids $w_k$ représente l’importance relative du service.

$$
Q(t)=\sum_{k\in\mathcal E}w_kq_k(t),\qquad w_k\ge0,\qquad \sum_k w_k=1.
$$

La performance instantanée $Q(t)$ décrit la qualité des services au tour $t$. L’indice de résilience $RI$ est sa moyenne dans le temps.

$$
RI=\frac1H\sum_{t=0}^{H-1}Q(t),\qquad
S_{\rm déf}=\sum_{t=0}^{H-1}(1-Q(t))\Delta t=H\Delta t(1-RI).
$$

Deux villes peuvent avoir entièrement récupéré en fin de partie et présenter des indices différents. Celle qui a maintenu ses services plus longtemps obtient le meilleur indice.

### 8.3 Conditions de victoire

Une mission fixe un ensemble $\mathcal B$ de conditions. Chaque indicateur $g_b$ vaut un si la condition $b$ est satisfaite et zéro sinon.

$$
\mathrm{Victoire}=\prod_{b\in\mathcal B}g_b.
$$

Une condition peut imposer un minimum de personnes évacuées ou une durée maximale de fermeture d’une route. Le seuil appartient à la mission. Le score de résilience mesure la qualité des services, tandis que la victoire vérifie les objectifs annoncés au joueur.

## 9. Modélisation du système expert

### 9.1 Composants

$$
SE=\langle BF,BC,MI,ME\rangle.
$$

- $BF$, la base de faits, contient les observations actuelles.
- $BC$, la base de connaissances, contient les règles de raisonnement.
- $MI$, le moteur d’inférence, déduit de nouveaux faits à partir des faits connus.
- $ME$, le mécanisme d’explication, conserve les règles et les observations qui justifient chaque conclusion.

### 9.2 De l’observation à la recommandation

Soient $\theta_O$ le seuil d’obstruction jugé critique, $\theta_R$ le seuil de pluie forte et $\widehat R_i$ la pluie prévue sur la période considérée.

$$
O_i(t)\ge\theta_O\ \land\ \widehat R_i\ge\theta_R
\Longrightarrow \mathrm{DrainageMenacé}(i).
$$

$$
\mathrm{DrainageMenacé}(i)\ \land\ \mathrm{PopulationExposée}(i)
\Longrightarrow \mathrm{ÉvacuationÀÉtudier}(i).
$$

Le symbole $\land$ signifie que les deux conditions doivent être satisfaites. La première conclusion sert de prémisse à la seconde règle. C’est le principe du chaînage avant.

### 9.3 Formalisation du chaînage avant

Soit $F_n$ l’ensemble des faits connus après $n$ passes. Pour une règle $r$, $P_r$ est l’ensemble de ses prémisses et $c_r$ sa conclusion.

$$
F_0=BF,\qquad F_{n+1}=F_n\cup\{c_r:r\in BC,\ P_r\subseteq F_n\}.
$$

Le raisonnement s’arrête lorsque $F_{n+1}=F_n$. Pour une base finie de faits possibles et des règles qui ajoutent uniquement des faits pendant la passe, ce processus se termine.

Le système expert indique pourquoi une intervention mérite d’être étudiée. Il reste à comparer les effets futurs de cette intervention aux autres choix réalisables.

## 10. Modélisation de l’agent intelligent de planification

### 10.1 Quelle décision faut-il prendre maintenant ?

On note $h$ la profondeur de planification, limitée par le temps restant. Une séquence candidate est

$$
\mathbf a=(a_t,a_{t+1},\ldots,a_{t+h-1}).
$$

Chaque décision doit être réalisable dans l’état simulé où elle est appliquée. Le premier ordre est choisi maintenant. Les suivants représentent un plan provisoire.

### 10.2 Simulation de Monte-Carlo

Soient $N$ le nombre de futurs simulés et $\xi^{(n)}$ la suite de perturbations du futur $n$. Pour une séquence $\mathbf a$, on note $J_h(\mathbf a,\xi^{(n)})$ les pertes simulées à l’horizon $h$, complétées si nécessaire par une estimation des risques restant à cette date.

$$
\widehat J_h(\mathbf a)=
\frac1N\sum_{n=1}^{N}J_h(\mathbf a,\xi^{(n)}).
$$

Le calcul est effectué séparément pour chaque composante du vecteur de pertes. Pour comparer équitablement deux séquences, on les soumet aux mêmes perturbations extérieures. Si un ordre futur devient impossible, la simulation le remplace par une attente sans coût.

### 10.3 Recherche en faisceau

Explorer toutes les décisions successives devient rapidement coûteux. La recherche en faisceau conserve les $K$ séquences les mieux évaluées à chaque profondeur.

Soient $B_d$ les séquences conservées à la profondeur $d$, $A(u)$ les prolongements candidats d’une séquence $u$ et $u\oplus a$ la séquence obtenue en lui ajoutant une décision.

$$
B_0=\{()\},\qquad C_{d+1}=\{u\oplus a:u\in B_d,\ a\in A(u)\}.
$$

$$
B_{d+1}=\operatorname{Meilleurs}_K(C_{d+1},\widehat J_{d+1}).
$$

À partir de la séquence vide, on développe les décisions possibles, on simule leurs conséquences et on conserve les plus prometteuses. La meilleure séquence trouvée est

$$
\mathbf a^\star\in\arg\min_{\mathbf a\in B_h}^{\rm lex}\widehat J_h(\mathbf a).
$$

L’agent recommande la première décision de $\mathbf a^\star$. Au tour suivant, il recommence avec la situation réellement observée. C’est la planification à horizon glissant. Une séquence éliminée tôt aurait pu devenir meilleure plus tard. La méthode ne garantit donc pas l’optimum global.

### 10.4 Planification par déroulement

La version livrée du jeu remplace la recherche en faisceau par un déroulement (*rollout*). Soient $\mathcal A_0(S_t)$ quelques premiers choix, proposés par les règles et par le glouton, et $\mu$ une stratégie de base qui joue les tours suivants. Pour chaque premier choix $a$,

$$
\widehat J_h(a,\mu)=\frac1N\sum_{n=1}^{N}J_h\big(S_t,\,a,\,\mu,\,\xi^{(n)}\big),
\qquad
a_t^\star\in\arg\min_{a\in\mathcal A_0(S_t),\,\mu}^{\rm lex}\widehat J_h(a,\mu).
$$

L'horizon $h$ doit dépasser le délai au bout duquel un patient sans soins meurt. Sinon, la simulation s'arrête avant d'avoir compté les décès causés par la décision. Le classement place les objectifs manqués juste après les décès.

## 11. Modélisation du jeu et du tuteur intelligent

### 11.1 Qu’est-ce qu’un scénario ?

$$
\mathcal D=\langle\mathcal G,S_0,\mathcal C_{\rm actives},H,\mu,\mathcal B\rangle.
$$

$\mathcal G$ est la ville, $S_0$ l’état initial incluant moyens et budget, $\mathcal C_{\rm actives}$ les crises déclenchées, $H$ l’horizon, $\mu$ la loi des événements et $\mathcal B$ les conditions de victoire. Les missions individuelles et les crises en cascade se distinguent par ces données.

Le jeu propose une phase d’observation, une phase de décision, une résolution et un bilan. Préparer un ordre ne modifie pas la ville. Seule sa validation autorise la transition vers l’état suivant.

### 11.2 Que veut-on apprendre au joueur ?

Le système tutoriel intelligent distingue les connaissances du domaine, le modèle de l’apprenant, la stratégie pédagogique et l’interface. Les compétences suivies sont l’anticipation, la priorisation, l’allocation des ressources, la compréhension des interdépendances et le raisonnement sous incertitude.

Deux questions sont complémentaires.

- **BKT** estime dans quelle mesure le joueur maîtrise une compétence.
- **FSRS** détermine quand proposer à nouveau un exercice pour entretenir son rappel.

### 11.3 BKT — estimation de la maîtrise

Pour une compétence donnée, on note $p$ la probabilité de maîtrise avant l’exercice, $G$ la probabilité de répondre juste sans maîtriser, $S$ la probabilité de se tromper malgré la maîtrise et $T$ la probabilité d’apprendre après une occasion de pratique.

La probabilité de répondre correctement est

$$
\Pr(\mathrm{juste})=p(1-S)+(1-p)G.
$$

Une réponse juste peut venir de la maîtrise ou d’une réussite sans maîtrise. La règle de Bayes permet de mettre à jour l’estimation. Pour une réponse juste,

$$
p^+=\frac{p(1-S)}{p(1-S)+(1-p)G}.
$$

Pour une réponse fausse,

$$
p^+=\frac{pS}{pS+(1-p)(1-G)}.
$$

Dans les deux cas, $p^+$ est l’estimation après observation. Une fois la correction expliquée, on tient compte de l’apprentissage possible.

$$
p_{\rm suivant}=p^++(1-p^+)T.
$$

Chaque compétence possède son propre état. Une réponse autonome à un exercice ciblé peut le modifier. Une catastrophe imprévisible après une décision prudente, une réponse révélée ou un refus de suivre l’IA ne constitue pas une preuve d’erreur.

### 11.4 FSRS — planification des révisions

Pour une carte d’exercice $j$, on note $\sigma_j$ sa stabilité mémorielle exprimée en jours, $\tau$ le temps civil écoulé depuis la révision, $d>0$ la valeur absolue de l’exposant de décroissance et $r_{\rm ref}$ le niveau de rappel qui définit la stabilité dans la version de FSRS retenue.

On écrit la courbe de rappel sous forme symbolique

$$
f=r_{\rm ref}^{-1/d}-1,\qquad
R_j(\tau)=\left(1+f\frac{\tau}{\sigma_j}\right)^{-d}.
$$

$R_j(\tau)$ estime la probabilité de rappel. Quand $\tau=\sigma_j$, on retrouve $R_j(\sigma_j)=r_{\rm ref}$. Le niveau de référence de la courbe et l’objectif choisi pour la révision sont deux notions distinctes.

Si $r^\star$ est la probabilité de rappel souhaitée, résoudre $R_j(\tau)=r^\star$ donne l’intervalle théorique

$$
I_j(r^\star)=\frac{\sigma_j}{f}\left((r^\star)^{-1/d}-1\right).
$$

La mise à jour de la stabilité et de la difficulté après une réponse est confiée au modèle FSRS choisi. Elle dépend de l’historique de la carte et de la qualité du rappel. L’horloge de révision suit le temps réel. Accélérer la simulation urbaine ne fait pas vieillir la mémoire de l’apprenant.

### 11.5 Articulation entre les deux modèles

Soient $\mathcal E(\tau)$ les cartes arrivées à échéance, $k(j)$ la compétence de la carte $j$ et $p_{k(j)}$ sa maîtrise estimée par BKT. Si des cartes sont dues, le tuteur peut choisir

$$
j^\star\in\arg\min_{j\in\mathcal E(\tau)}p_{k(j)}.
$$

À maîtrise égale, il choisit l’échéance la plus ancienne. S’il n’y a aucune carte à revoir, il peut proposer un exercice inédit sur une compétence fragile. Cette règle est un choix pédagogique du projet.

### 11.6 Analyse contrefactuelle « Et si ? »

On repart du même état $S_t$. Une branche commence par l’ordre du joueur $a_t^J$, l’autre par le conseil $a_t^{IA}$. Les deux emploient ensuite la même stratégie de continuation $\pi_c$ et les mêmes événements extérieurs $\xi$. Pour une perte mesurée $L$,

$$
\Delta L_t=L(S_t,a_t^J,\pi_c,\xi)-L(S_t,a_t^{IA},\pi_c,\xi).
$$

Si $\Delta L_t$ est positif, l’alternative a réduit cette perte dans la simulation. S’il est négatif, le choix du joueur a fait mieux. La comparaison peut être répétée sur plusieurs futurs pour distinguer une décision robuste d’un résultat favorable par hasard.

## 12. Évaluation scientifique et validation expérimentale

### 12.1 Que veut-on vérifier ?

Il faut distinguer la correction des équations, la qualité des décisions proposées et l’apprentissage du joueur. Une IA performante en simulation ne démontre pas à elle seule l’efficacité pédagogique du jeu.

| Objet | Question | Moyen de vérification |
|---|---|---|
| Moteur | Les lois et contraintes sont-elles respectées ? | Bilans de matière, conservation des personnes et disponibilité des ressources |
| Planificateur | L’anticipation améliore-t-elle les décisions ? | Comparaison à des stratégies de référence sur les mêmes situations |
| Tuteur | Les estimations correspondent-elles aux réponses futures ? | Prédictions enregistrées avant réponse et révisions différées |
| Apprentissage | Le joueur transfère-t-il ses compétences ? | Exercices nouveaux avant et après entraînement |

### 12.2 Validation du moteur

Pour un stock quelconque $Z$, on note $E_t$ les entrées et $S_t^{\rm sortie}$ les sorties. L’erreur de bilan vaut

$$
e_t=Z(t+1)-Z(t)-E_t+S_t^{\rm sortie}.
$$

Un bilan exact donne $e_t=0$ à l’erreur d’arrondi près. Pour l’eau de surface, les transferts internes doivent s’annuler lorsqu’on somme tous les quartiers. Pour les déchets, inclure les camions et les centres de traitement. Pour les habitants, vérifier l’unicité de chaque personne pendant les évacuations.

### 12.3 Comparaison des stratégies

Comparer un agent aléatoire, un agent glouton qui privilégie le bénéfice immédiat, un agent fondé sur l’urgence, le système expert seul et le planificateur complet. Conserver les mêmes états initiaux, informations accessibles et tirages extérieurs.

Pour une mesure de perte $L$ et une répétition $n$, on définit l’écart apparié entre l’IA et une stratégie de référence.

$$
d_n=L_n^{IA}-L_n^{\rm référence},\qquad
\bar d=\frac1N\sum_{n=1}^N d_n.
$$

$N$ est le nombre de répétitions. Pour les décès ou le temps d’attente, une moyenne négative favorise l’IA. Pour un indicateur à maximiser comme la résilience, une différence positive lui est favorable.

Afin de mesurer la variabilité des écarts, on calcule, pour $N>1$,

$$
s_d^2=\frac{1}{N-1}\sum_{n=1}^N(d_n-\bar d)^2,\qquad
SE(\bar d)=\frac{s_d}{\sqrt N}.
$$

$s_d$ est l’écart-type des différences. $SE$ mesure l’incertitude sur leur moyenne lorsque les répétitions sont indépendantes. Présenter les résultats par scénario et indiquer le temps de calcul nécessaire à chaque décision.

Sur une instance suffisamment petite, énumérer toutes les séquences réalisables permet de comparer le planificateur à une solution optimale pour cette instance.

### 12.4 Évaluation du tuteur

Pour chaque exercice $n$, $\widehat p_n$ est la probabilité de réussite prédite avant la réponse et $y_n$ vaut un pour une réponse correcte, zéro sinon. Sur $N$ observations, le score de Brier vaut

$$
BS=\frac1N\sum_{n=1}^{N}(\widehat p_n-y_n)^2.
$$

Plus ce score est faible, plus les probabilités prédites sont proches des résultats observés. Pour BKT, utiliser la probabilité de réponse juste. Pour FSRS, évaluer séparément le rappel lors des révisions différées.

Enfin, si $A_{\rm avant}$ et $A_{\rm après}$ mesurent les performances sur des exercices de transfert comparables, le gain est $G=A_{\rm après}-A_{\rm avant}$. Comparer ce gain entre un parcours adaptatif et un parcours fixe permet d’étudier l’apport pédagogique du tuteur.

### Conclusion du modèle

Le problème initial se résume à choisir, à chaque instant, une décision réalisable dont les conséquences futures attendues sont les plus favorables selon les priorités retenues. La ville fournit l’état, les crises décrivent son évolution, les ressources limitent les décisions, le système expert identifie les risques, le planificateur compare les futurs et le tuteur aide le joueur à comprendre ses choix.

Le modèle reste valable lorsque la ville, les moyens disponibles ou la durée de la partie changent. Fixer leurs valeurs constitue une étape distincte de paramétrage. Tester ces valeurs sur des parties constitue ensuite l’étape de validation.

