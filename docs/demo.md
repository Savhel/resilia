# Présentation en 4 minutes / 4-minute presentation

Avant de passer : ouvrir `RESILIA.html`, `README.md` et `docs/architecture.md` dans trois onglets. Lancer une fois « Démo jury » pour vérifier l'affichage. Les captures de secours sont dans `results`.

| Temps | À l'écran | Français | English |
|---|---|---|---|
| 0:00 | Accueil | « À Douala, les caniveaux bouchés par les déchets aggravent les inondations. Notre jeu s'adresse aux élèves et aux habitants : ils ont douze heures pour protéger 4 000 personnes. » | "In Douala, drains blocked by waste make floods worse. Our game is for students and residents: they have twelve hours to protect 4,000 people." |
| 0:30 | Accueil, « Démo 3D · Déchets, feu et crue », zoom sur le Marché, puis « Collecter » et « Éteindre » | « Au marché, 1 800 kg de déchets bouchent le drain à 55 %. Ils nourrissent l'incendie, et la pluie arrive à 7 h. J'ai deux ordres : je collecte et j'éteins. » Valider, attendre quelques tours et montrer l'eau qui monte. | "At the market, 1,800 kg of waste block 55% of the drain. It feeds the fire, and rain starts at 7:00. I have two orders: I collect and I put out the fire." |
| 1:15 | Accueil, « Démo jury · Effet domino », puis « Pourquoi ce conseil ? » | « Ici, plusieurs crises se combinent. L'IA simule ses options sur dix tours, compare les décès et explique ce qui a fait la différence. » | "Here several crises combine. The AI simulates its options ten turns ahead, compares deaths and explains what made the difference." |
| 2:00 | Jouer un autre ordre, puis « Et si ? » | « Je peux refuser son conseil. Le jeu compare alors les deux suites. » | "I can turn its advice down. The game then compares both outcomes." |
| 2:25 | README, tableau d'évaluation | « Sur dix parties, le glouton perd toujours, avec 333 décès en moyenne. Notre IA gagne les dix, avec 7 décès. Notre première IA perdait contre le glouton : elle ne regardait pas assez loin pour voir les décès. » | "Over ten games, the greedy policy always loses, with 333 deaths on average. Our AI wins all ten, with 7 deaths. Our first AI lost to the greedy baseline because it did not look far enough ahead to see the deaths." |
| 3:00 | Architecture | « Le moteur, l'IA et l'interface sont séparés. » Chacun dit ce qu'il a fait. | "The engine, the AI and the interface are separate." Each member says what they did. |
| 3:30 | README, réutilisation et limites | « Les icônes, les polices et le calendrier de révision sont réutilisés, l'image vient de Gemini. Les chiffres de la ville sont inventés. Ensuite, nous voulons des données réelles de Douala. » | "We reused icons, fonts and the review scheduler, and the picture comes from Gemini. The city's figures are invented. Next, we want real data from Douala." |

# Questions probables du jury

**Où est l'IA, si vous avez des règles ?** Sur X, nos règles seules perdent toutes les parties. La planification utilise ces règles comme point de départ, simule les conséquences et choisit. C'est `rollout.ts` et `cascade.ts`.

**L'IA triche-t-elle ?** Non. `observe` lui donne l'état visible et quatre tours de prévision. Les tirages futurs restent dans `main.ts`, et l'IA en simule d'autres.

**Pourquoi 16 tours ?** Une personne assistée meurt après 8 tours d'attente, les autres après 12. L'horizon doit dépasser ce délai. X utilise 10 tours, car ses stratégies sont propres à la mission.

**Pourquoi pas de réseau de neurones ?** Nous avons un simulateur rapide, donc l'IA peut tester ses choix directement, sans données d'entraînement, et elle peut montrer son plan.

**Comment comparez-vous les stratégies ?** Mêmes graines et mêmes tirages pour toutes. On regarde d'abord les décès, puis les objectifs et l'attente.

**Quelle est la faiblesse de l'IA ?** Sur les missions à une seule crise, les règles expertes gagnent autant de parties qu'elle : elle fait surtout des économies. Sur X, elle s'appuie sur des stratégies écrites pour cette mission. Nous n'avons mesuré que la difficulté standard.

**Qu'avez-vous fait avec les assistants de code ?** Codex a écrit la première version, Claude Code a refait le planificateur et l'évaluation. L'équipe a choisi le sujet et fourni le cahier des charges.
