# Traçabilité de RESILIA

Les numéros renvoient à l’annexe A du prompt maître v2. Les résultats des contrôles automatisés figurent dans results/tests.txt. Les limites par mécanisme sont détaillées dans decisions.md.

| Partie | Sources | Contrôle | Preuve |
|---|---|---|---|
| 1. Décision | engine.ts, main.ts | Observation, 48 validations et fin de partie | test.ts, browser.mjs et bilan1280.png |
| 2. Ville | city.json, engine.ts, map.ts | 576 cellules, 14 axes, fermeture à 250 mm | Partition et registre, Flux et drainage |
| 3. Population | engine.ts | 4 000 personnes, 822 assistées, admission limite, lits | Admission, Électricité et relectures |
| 4. Interventions | engine.ts | Débit atomique, réservations, fermeture, annulation, réparation | Atomicité, Fermeture sur trajet, Priorité |
| 5. Crises | engine.ts | Conservation, collecte, refus de réembrasement ou de second glissement | test.ts et results/missions.csv |
| 6. Cascades | engine.ts, traces.ts | Stock vide, 0,8 m³ tampon, puis chronologie de X | results/X7.json, champ cascade |
| 7. Aléas | engine.ts, main.ts | Régénération des 48 × 46 uniformes et contrôle des états | Relectures de 30 parties |
| 8. Objectifs | engine.ts | Rang, score et inaction sur graine 7 | results/missions.csv |
| 9. Expert | ai.ts | R1 implique R2, effet du curage et repli | Onze règles et fenêtre d’annonce, Fermeture logique, conseil1280.png |
| 10. Planification | rollout.ts, cascade.ts, ai.ts, worker.ts | Ordres légaux, répétabilité, repli hors délai, faisceau contre 616 feuilles | test.ts, results/evaluation.csv |
| 11. Jeu et tuteur | main.ts, map.ts, tutor.ts | BKT, échéance figée, unicité, rechargement hors ligne | test.ts, browser.mjs, results/browser.json, captures |
| 12. Évaluation | evaluate.ts, traces.ts, audit.ts | Dix scénarios par paires, cinq politiques au plus | results/evaluation.csv, evaluation.md, missions.csv |

## Grille de présentation

| Critère | État | Ce que le jury peut contrôler |
|---|---|---|
| M1 | Vérifié sur A | Partie complète sous Chrome hors ligne, bilan, reprise, redémarrage. Sept victoires de référence scriptées sur neuf. |
| M2 | Vérifié | Le conseil change les ordres joués. L’interface montre le plan, l’alternative et le critère qui les départage. |
| M3 | Vérifié | results/evaluation.md : IA contre hasard, glouton et règles sur les mêmes graines. |
| M4 | Vérifié | Diagramme et ordre des opérations dans architecture.md. |
| M5 | Vérifié | README en français et en anglais, rôles, licences et outils d’IA déclarés. |
| S1–S4 | Partiels | Tests, trois difficultés, explications, traces et commandes reproductibles. Équilibrage B et G, campagne complète et étude pédagogique en attente. Le brief joint regroupe S1 à S4. |
| S5 | Vérifié pour le JSON v1 | Export navigateur vers Relecture.html hors ligne, lecture des ordres du premier tour et déplacement au tour 48. |
