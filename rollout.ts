import { State, Order, step, score, table, range, sum } from "./engine";
import { advise, batches, candidates, describe, expert, greedy, lex } from "./ai";

// Un décès survient 8 à 12 tours après l'exposition. L'horizon doit dépasser ce délai.
export const HORIZON = 16;
// Temps de réflexion par tour, identique en jeu et dans l’évaluation.
export const ADVICE_MS = 400;
type Policy = (s: State) => Order[];
type Branch = { a: Order[]; next: Policy; seq: Order[][]; scores: number[][] };

// Recherche par déroulement : chaque premier choix est prolongé par une
// stratégie de base, puis les futurs sont comparés avec les mêmes tirages.
export function rollout(s: State, ms = Infinity, N = 8): ReturnType<typeof advise> {
  const start = performance.now(),
    deadline = start + ms - 12,
    all = candidates(s),
    horizon = Math.min(HORIZON, 48 - s.t);
  const branches: Branch[] = [];
  const add = (a: Order[], next: Policy) => {
    if (!branches.some((b) => b.next === next && describe(b.a) === describe(a)))
      branches.push({ a, next, seq: [a], scores: [] });
  };
  const rules: Policy = (x) => expert(x);
  // Les prolongements par règles coûtent le moins : ils passent en premier.
  add(expert(s, all), rules);
  add(greedy(s), rules);
  for (const { a } of batches(s, all)) add(a, rules);
  add(greedy(s), greedy);
  add(expert(s, all), greedy);
  let count = 0;
  // La première branche est toujours évaluée : le conseil a donc un repli.
  const run = (b: Branch, n: number) => {
    const draws = table(1000000 + 1000 * s.t + n);
    let x = s;
    for (let t = 0; t < horizon; t++) {
      if (count && performance.now() > deadline) return false;
      const orders = t ? b.next(x) : b.a;
      if (!n && t) b.seq.push(orders);
      x = step(x, orders, draws[x.t]);
    }
    b.scores.push(score(x, true));
    count++;
    return true;
  };
  for (const b of branches) if (!run(b, 0)) break;
  const mean = (b: Branch, n = b.scores.length) =>
    range(6).map((i) => sum(b.scores.slice(0, n).map((v) => v[i])) / n);
  // Les meilleurs départs sont confirmés sur des futurs supplémentaires.
  const finalists = branches
    .filter((b) => b.scores.length)
    .sort((a, b) => lex(mean(a), mean(b)))
    .slice(0, 4);
  let futures = 1;
  confirm: for (let n = 1; n < N; n++) {
    for (const b of finalists) if (!run(b, n)) break confirm;
    futures++;
  }
  const ranked = finalists
    .map((b) => ({ ...b, v: mean(b, futures) }))
    .sort((a, b) => lex(a.v, b.v));
  const best = ranked[0],
    alt = ranked.find((b) => describe(b.a) !== describe(best.a)),
    deaths = best.scores.slice(0, futures).map((v) => v[0]);
  return {
    a: best.a,
    seq: best.seq,
    v: best.v,
    spread: Math.sqrt(sum(deaths.map((d) => (d - best.v[0]) ** 2)) / futures),
    alt: alt?.a,
    other: alt?.v,
    tree: [branches.length, finalists.length],
    done: horizon,
    count,
    ms: performance.now() - start,
    reasons: all
      .filter((x) => best.a.some((o) => describe([o]) === describe([x.o])))
      .flatMap((x) => x.rules),
    alerts: all.flatMap((x) => x.rules).slice(0, 3),
  };
}
