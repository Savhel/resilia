# RESILIA: twelve hours to protect the city

*[Version française](README.md)*

In Douala, drains blocked by waste make floods worse. RESILIA puts the player in charge of emergency services in a fictional city inspired by Cameroon. Team **Secure Shell**, AI Game Jam 2026/27.

## Setup and controls

Double-click `RESILIA.html` to open it in Chrome. The whole game is in that file and runs offline. The interface is in French.

- Mouse: click a district, pick an action, then confirm. Scroll to zoom, drag to move the view, right-drag to rotate around the city.
- Keyboard: arrows to browse the map, Enter to confirm, Escape to cancel, Space to pause.
- At most two orders per 15-minute turn, from 6:00 to 18:00 (48 turns).
- A mission is won with 40 deaths or fewer and every objective met. Ranks go from S to D, and D is a loss.

To rebuild the game (Node 20 or later):

```sh
npm ci
npm run build      # produces RESILIA.html
npm test           # engine, AI and tutor
npm run browser    # full games in offline Chrome
npm run evaluate   # AI against the baselines
npm run dev        # development server
```

## Architecture

See the [diagram and turn sequence](docs/architecture.md) (in French).

| File | Role |
|---|---|
| `city.json` | City data: population, networks, costs |
| `engine.ts` | Simulation: water, fire, power, roads, medical care |
| `ai.ts` | 11 expert rules, greedy policy, earlier beam search |
| `rollout.ts` | Planner for missions A to H and ACG |
| `cascade.ts` | Planner for mission X |
| `worker.ts` | Runs the AI in the background |
| `main.ts` | Interface and game flow |
| `world.ts` | 3D city: terrain, roads, canals, buildings |
| `scene3d.ts` | Water, fire, waste, rain, vehicles, camera |
| `map.ts` | 2D fallback map, without graphics acceleration |
| `tutor.ts` | Academy mode: skill tracking and reviews |
| `evaluate.ts` | Evaluation |
| `docs/concept-card.md` | [Concept card](docs/concept-card.md) |
| `Presentation.html` | Slides, with the [4-minute script](docs/presentation.md) |

## AI component

The advisor suggests up to two orders per turn. It starts from expert rules and a greedy choice, simulates each option 16 turns ahead (10 for X), then replays the best ones under several possible weather outcomes. The technique is called rollout.

- Input: the visible state of the city and a four-turn forecast. The AI never receives the seed or the future random draws.
- Output: the orders, the expected plan, an alternative and the criterion that separates them.
- Why this technique: a resident waiting for care dies after 8 or 12 turns. An AI with a shorter horizon cannot see the deaths it causes, which is why our first version lost to the greedy baseline.
- Second technique: Academy mode estimates what the player has mastered (BKT) and schedules reviews (FSRS).

## Evaluation

Every policy plays the same games with the same random draws. The AI gets 400 ms per decision, as in the game. Seeds start at 301. Mission X was tuned on seeds 1 to 5.

| Mission | Random | Greedy | Expert rules | AI |
|---|---:|---:|---:|---:|
| A | 0/5 · 1227.4 | 5/5 · 0.0 | 5/5 · 0.0 | 5/5 · 0.0 |
| B | 3/5 · 3.0 | 5/5 · 0.0 | 5/5 · 7.0 | 5/5 · 0.0 |
| C | 0/5 · 369.8 | 5/5 · 0.0 | 5/5 · 0.0 | 5/5 · 0.0 |
| D | 0/5 · 17.6 | 5/5 · 0.0 | 5/5 · 0.0 | 5/5 · 0.0 |
| E | 0/5 · 0.0 | 5/5 · 0.0 | 5/5 · 0.0 | 5/5 · 0.0 |
| F | 0/5 · 92.0 | 5/5 · 37.0 | 5/5 · 37.0 | 5/5 · 37.0 |
| G | 0/5 · 1573.8 | 5/5 · 0.0 | 5/5 · 0.0 | 5/5 · 0.0 |
| H | 0/5 · 343.6 | 4/5 · 0.0 | 5/5 · 0.0 | 5/5 · 0.0 |
| ACG | 0/10 · 2112.1 | 3/10 · 127.0 | 6/10 · 79.3 | 10/10 · 2.4 |
| X | 0/10 · 1771.3 | 0/10 · 333.5 | 0/10 · 257.5 | 10/10 · 7.4 |

Each cell gives wins, then average deaths. B and G use their variant, which is ticked by default.

The AI wins every measured game. The gap shows on missions that combine several crises: on X it averages 7.4 deaths against 333.5 for the greedy policy, which loses all ten games. The rules written for X, played without simulation, also lose all ten (48 deaths). On single-crisis missions the rules already win every game, and the AI mostly spends the same or less.

Raw data: [evaluation.csv](results/evaluation.csv), [evaluation.md](results/evaluation.md).

## Team

- Savio Tsafack Fotso: simulation and AI (`engine.ts`, `ai.ts`, `rollout.ts`, `cascade.ts`)
- Christian Voukeng Djiokeng: interface, tests and evaluation (`main.ts`, `world.ts`, `scene3d.ts`, `map.ts`, `test.ts`, `evaluate.ts`)

## Reuse

| Item | Use | Licence |
|---|---|---|
| ts-fsrs 5.4.2 | Review scheduling | [MIT](docs/LICENCE-ts-fsrs.txt) |
| Three.js 0.188.0 | 3D rendering | MIT |
| Lucide 1.94.0 | Icons | ISC |
| KaTeX | Formulas in the slides | MIT |
| Manrope, Barlow Condensed (Fontsource) | Fonts | OFL 1.1 |
| Vite, tsx, Prettier, Node types | Development tools | MIT |
| TypeScript, Playwright | Typing, Chrome tests | Apache 2.0 |
| `ville.png` | Picture for the 2D fallback map, generated with Gemini | Google terms of use |

The thinking is the team's: the problem, the scenario, the modelling and the design choices. AI assistants were used to generate the code and documents, and suggested some technical solutions that the team adopted.

Coding assistants: OpenAI Codex wrote the first version of the game, tests and documentation. Claude Code wrote the 3D city (`world.ts`, `scene3d.ts`), the `rollout.ts` planner, the evaluation and the documentation update.

## Limits, risks and next steps

- The city's figures are invented. The game must not be used to run real rescue operations.
- The 3D view enlarges water height and waste so they can be seen. Exact values are in the right-hand panel.
- The evaluation covers standard difficulty, with 5 or 10 games per mission.
- Players could follow the AI without thinking. The "Et si ?" (what if) screen therefore compares their choice with the advisor's.
- Learning gains have not been measured with players.
- B and G have no known solution in their original version.
- Next: calibrate the city with real data from Douala, test the game with students, then send alerts through Telegram. Games can already be exported as JSON and opened in `Relecture.html`.
