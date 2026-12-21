# Conventions et limites de RESILIA

## Périmètre et règlement

Le prompt maître, annexe A v2 puis annexe B, fixe la référence. Les doubles exemplaires du modèle numérique et de la modélisation formelle ont les mêmes empreintes respectives. Le dossier initial contenait les spécifications, sans dépôt Git. Le développement a commencé après la relance « continues alors » le 21 décembre 2026, après 9 h à Douala. Cette relance a été interprétée comme l’autorisation de commencer. La date officielle et les éventuelles règles additionnelles ne figurent pas dans les pièces vérifiées. L’éligibilité au concours reste à confirmer. Aucun envoi externe de la candidature.

## Arbitrages du simulateur

- Les identifiants des habitants sont les indices des tableaux. Les statuts 0 à 7 signifient indemne, attente, ambulance, hospitalisé, stabilisé, décédé, en évacuation, en refuge. Le véhicule porte la liste des identifiants réservés. Le refuge conserve un effectif global par destination. La position individuelle exacte après déchargement en refuge est agrégée.
- Les patients programmés sont les premiers autonomes de leur secteur. Une entrée à la phase événementielle commence à âge zéro. Une personne déjà en attente et admise au début du dernier tour admissible est sauvée. La première phase de soins compte immédiatement. Les personnes déjà protégées au moment de l’accident comptent parmi les succès. Le bilan regroupe les accidents évités et les patients stabilisés.
- Les deux matières de déchets restent au rapport 40/60 dans les rues et camions. Le centre les comptabilise séparément après livraison. L’eau superficielle est en millimètres, la réserve potable en mètres cubes, la pluie en millimètres par tour et le risque est sans dimension. Ces champs numériques ont des noms distincts. TypeScript ne contrôle pas leurs unités à la compilation.
- Les branches techniques et les routes utilisent les mêmes segments. Les effets de corridor interviennent avant les déplacements. La durée d’un tronçon reste figée pendant le trajet. Pour les ordres concurrents, le premier choix de la liste réserve en premier. Une même action de transport vers deux destinations à partir du même secteur est bloquée pendant une validation. Une annulation à un nœud libère les réservations, sans restitution du prix de départ.
- Le secteur-tour rafraîchi est compté pendant la chaleur. Le maximum de pluie prévue dans la fenêtre de quatre tours déclenche R1. Le compteur d’isolement de H est évalué par accessibilité depuis le Centre. Le scénario X superpose les événements de A, C, D et F et emploie uniquement les trois objectifs de X et la limite humaine commune.
- L’ordre de traitement de la carte est fixe. Les flux sont calculés depuis les anciens champs. Un test inverse le parcours des 576 cellules et compare les champs d’eau et de feu à 10⁻⁶ près. Les résidus de bilan contrôlent le réseau potable, les déchets et les flux superficiels. Le champ runoff conserve les cumuls de pluie, de drainage, de pompage et de sortie au bord en millimètres additionnés sur la grille. Multiplier par 2,5 pour convertir en mètres cubes.
- Les versions de référence B et G sont en équilibrage. Le script B refroidit de nombreux secteurs mais l’offre de puissance laisse des quartiers sans alimentation. En G, le foyer de 0,9 au nœud du marché ferme les voies à 0,8 avant tout départ. Ces observations expliquent les échecs des traces essayées et ne démontrent pas l’impossibilité de gagner. La variante facultative v1 de B utilise 36 °C au lieu de 40. Celle de G déplace le premier foyer de deux cellules vers l’est, en (14,20). La case de variante est décochée à l’ouverture. Les comparaisons X restent sur la référence.
- Les chiffres sont synthétiques et ne servent pas à la conduite de secours réels. Une trace scriptée peut être ajustée à la graine 7. Seules les parties appariées servent à comparer les politiques.

## Écarts connus

Le calendrier et plusieurs coefficients sont intégrés à engine.ts. Le bac à sable combine les épisodes A à H et le budget. La planification énumère des couples action-cible avec sélection du moyen le plus rapide. La politique aléatoire étendue utilise également cette convention. Les choix de véhicule manuels supplémentaires ne sont donc pas équiprobables. L’expert conserve la provenance textuelle et les règles par zone. Il manque l’identification automatique du premier axe critique dans tous les cas de blocage. Le tri des égalités du faisceau utilise la sérialisation des ordres. Les dossiers de test des performances portent sur Node. La durée du transfert et du démarrage du Worker s’y ajoute en jeu.

La comparaison rétrospective utilise les tours pour lesquels une réponse du Worker était disponible. Les annulations ultérieures de la partie réelle ne sont pas réinjectées dans les deux suites expertes. Le contrôle de double validation combine les événements clavier et un délai de 180 ms. La sauvegarde locale est limitée à une partie. Les profils sont persistés en une écriture par réponse avec identifiant d’essai. Les modifications simultanées depuis plusieurs onglets ne sont pas fusionnées. La bibliothèque FSRS est incluse localement. Si la programmation d’une révision échoue, le tuteur conserve la mise à jour BKT et signale l’indisponibilité. Chaque compétence dispose d’une variante libre. Le parcours de transfert, le rappel différé et les gains d’apprentissage restent à étudier.

## Révision du planificateur, 21 décembre 2026

La première version cherchait en faisceau sur quatre tours, prolongés de deux tours sans action. Sur X, elle causait plus de décès que le glouton (714 contre 324,8 en moyenne sur les graines 101 à 105, results/short.csv). Un habitant en attente meurt après 8 tours s'il est assisté, 12 sinon : la recherche s'arrêtait avant de voir les décès qu'elle provoquait.

- L'horizon passe à 16 tours dans rollout.ts, au-delà du délai de décès. X garde un planificateur propre dans cascade.ts, avec un horizon de 10 tours et des stratégies écrites pour cette mission.
- Les trajets sont mémorisés pendant la lecture d'un état. Les candidats et les décisions sont restés identiques à ceux de l'ancien moteur sur 960 états comparés.
- Le temps de réflexion passe de 220 à 400 ms, parce qu'à 220 ms Chrome terminait parfois une seule simulation et l'explication n'avait rien à comparer.
- B et G se jouent par défaut dans leur variante v1. Aucune politique essayée ne gagne leurs versions d'origine, accessibles en décochant la case.

## Vue 3D

La première interface posait des rectangles colorés sur une image. La ville est maintenant construite en 3D avec Three.js, à partir des altitudes et des réseaux de city.json. `scene3d.ts` lit l'état du moteur et n'écrit rien dedans : les règles et les mesures ne dépendent pas de l'affichage.

- La nappe d'eau suit les hauteurs calculées pour chaque cellule. Un mètre d'eau occupe 1,7 unité 3D alors qu'une cellule de 50 m en mesure une : la hauteur est agrandie 85 fois, sinon la crue serait invisible.
- Les tas de déchets suivent la masse en rue du quartier, et les bouchons des canaux suivent son obstruction.
- Les flammes et la fumée suivent l'intensité du feu par cellule. Les bâtiments des cellules brûlées restent noirs.
- Le jeu baisse la définition si l'affichage ralentit, et revient à la carte 2D si le navigateur n'a pas d'accélération graphique.
