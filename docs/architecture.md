# Architecture et déroulement d’un tour

```mermaid
flowchart TD
  Config[city.json] --> E[engine.ts · simulation et réseaux]
  M[main.ts · session privée et interface] -->|ordres et tirages du tour| E
  E -->|état suivant| M
  M -->|observation| W[worker.ts]
  W --> P[cascade.ts · choix du planificateur]
  P -->|mission X| D1[cascade.ts · 6 stratégies, 10 tours]
  P -->|autres missions| L[rollout.ts · 10 départs environ, 16 tours]
  D1 --> A[ai.ts · 11 règles expertes, glouton]
  L --> A
  D1 -->|copies et futurs partagés| E
  L -->|copies et futurs partagés| E
  W -->|identifiant de tour et conseil| M
  M --> V[scene3d.ts · vue 3D]
  V --> WO[world.ts · décor Three.js]
  M -.->|sans accélération| V2[map.ts · carte 2D]
  M --> T[tutor.ts · BKT et ts-fsrs]
  T --> D[(IndexedDB)]
  M -->|sauvegarde via tutor.store| D
  B[evaluate.ts · parties appariées] --> P
  B --> A
  B --> CSV[results/evaluation.csv]
  TR[traces.ts] --> J[JSON v1]
  M --> J
  J --> R[Relecture.html]
```

Le contrôleur de session crée 48 lignes de 46 uniformes Mulberry32. Chaque ligne contient neuf tirages de pluie, neuf de glissement et 28 de trafic. La graine et la table restent hors de l’état transmis au Worker. L’observation fixe la borne des prévisions à quatre tours. Le calendrier du scénario est codé dans le moteur partagé. Le conseiller prolonge le dernier régime connu pour les dates ultérieures. Cette séparation repose sur le code du conseiller et sur les entrées du Worker. Le client local peut lire le code des missions.

1. Le joueur prépare jusqu’à deux actions. La validation travaille sur une liste provisoire de réservations. Une erreur interrompt la transition avant tout débit sur l’état retenu.
2. Le moteur copie les tableaux, applique les commandes immédiates, puis avance les véhicules par identifiant. Dijkstra départage les chemins de durée égale par leur suite de nœuds. Une fermeture bloque le prochain départ. Un moyen déjà engagé termine le tronçon.
3. Le moteur répartit la puissance sur l’arbre électrique, puis l’eau potable en tenant compte des capacités résiduelles. La satisfaction à Santé détermine les lits. Les équipements subissent ensuite les dommages liés à leur exposition initiale.
4. Le moteur calcule le ruissellement depuis une photographie commune, le feu, les files, les déchets et les glissements. Les cellules des segments déterminent la disponibilité des voies. Les expositions centrales déterminent le risque sanitaire.
5. Le moteur met à jour les soins et les files de patients puis les cinq services. Il vérifie les résidus des bilans. Le contrôleur conserve un instantané tous les huit tours et un journal des décisions. La relecture repart de l’instantané précédent. Les deux branches de « Et si ? » réemploient les tirages et recalculent les événements dépendant des actions.

## Comment l'IA choisit

1. Les règles expertes et le glouton proposent des premiers ordres, auxquels s'ajoutent les meilleures combinaisons classées par priorité.
2. Chaque premier choix est simulé sur 16 tours (10 pour X). Après le premier tour, une stratégie de base joue la suite.
3. Les quatre meilleurs départs sont rejoués sur d'autres futurs tirés au hasard. Tous affrontent les mêmes tirages, ce qui rend la comparaison équitable.
4. Le classement compare les décès, puis les objectifs manqués, l'attente, les services, les dommages et enfin le coût.

Le calcul s'arrête après 400 ms et renvoie le meilleur plan trouvé. `advise`, dans ai.ts, est l'ancienne recherche en faisceau. Elle sert encore au test exhaustif sur 616 feuilles.

## Échange avec le visualiseur

Le fichier JSON de version 1 décrit la mission m, la graine seed, la difficulté difficulty (0 à 2), la variante éventuelle, les 48 tableaux d’ordres journal et les 48 valeurs curve de qualité globale entre 0 et 1. Chaque ordre porte k, indice dans actions de city.json, i, secteur de départ ou cible, et éventuellement j, destination, et v, véhicule. Les traces du banc ajoutent draws et score. Les sauvegardes de reprise utilisent IndexedDB et conservent les tableaux typés et la Map des instantanés. Le JSON exporté sert à la chronologie.

Ouvrir Relecture.html, sélectionner par exemple results/X7.json et déplacer le curseur. Le visualiseur autonome contrôle la version, les dimensions, les ordres et la courbe. Il affiche les services agrégés du tour et la résilience cumulée. La reconstruction physique est vérifiée séparément par test.ts.
