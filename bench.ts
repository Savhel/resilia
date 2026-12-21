import {
  create,
  step,
  observe,
  ids,
  table,
  score,
  rank,
  ri,
  random,
  sum,
  range,
  assisted,
  plan,
  Order,
} from "./engine";
import { advise, greedy, expert, batches, candidates } from "./ai";
import { writeFileSync, appendFileSync } from "node:fs";
import os from "node:os";
let full = process.argv.includes("full"),
  file = "results/" + (full ? "full" : "short");

writeFileSync(
  file + ".csv",
  "mission,difficulty,seed,policy,win,deaths,wait,RI,cost,p50ms,p95ms,depth,fallbacks\n",
);
for (let m of full ? ids : "X")
  for (let difficulty of full ? [0, 1, 2] : [1]) {
    let group = [];
    for (let seed of range(full ? 30 : 5).map((x) => 101 + x)) {
      let pair = [];
      for (let policy of full
        ? ["greedy", "random", "urgent", "expert", "resilia"]
        : ["greedy", "resilia"]) {
        let s = create(m, difficulty),
          draws = table(seed),
          journal: Order[][] = [],
          r = random(seed + 2000),
          times = [],
          depth = 0,
          fallback = 0;
        for (let d of draws) {
          let o = observe(s),
            start = performance.now(),
            a: Order[];
          if (policy == "resilia") {
            let x = advise(o);
            a = x.a;
            depth += x.done;
            fallback += +!x.done;
          } else if (policy == "random") {
            let list = batches(o, undefined, true);
            a = list[Math.floor(r() * list.length)].a;
          } else if (policy == "urgent") {
            let list = candidates(o);
            let margin = (i: number) => {
              let order = plan(o, { k: 8, i });
              return (
                Math.min(
                  ...(order.job?.people ?? []).map(
                    (id) => (assisted[id] ? 8 : 12) - o.age[id],
                  ),
                ) - order.time
              );
            };
            let rescue = list.filter((x) => x.o.k == 8);
            a = expert(
              o,
              rescue.length
                ? rescue.sort((a, b) => margin(a.o.i) - margin(b.o.i))
                : list
                    .filter((x) => o.risk[x.o.i] > 0)
                    .sort((a, b) => o.risk[b.o.i] - o.risk[a.o.i]),
            );
          } else a = policy == "expert" ? expert(o) : greedy(o);
          times.push(performance.now() - start);
          journal.push(a);
          s = step(s, a, d);
        }
        times.sort((a, b) => a - b);
        let row = [
          +(rank(s) != "D"),
          s.dead,
          s.totalWait,
          ri(s),
          score(s)[5],
          times[23],
          times[45],
          depth / 48,
          fallback,
        ];
        pair.push(row);
        appendFileSync(
          file + ".csv",
          [m, difficulty, seed, policy, ...row].join(",") + "\n",
        );
        if (!full)
          writeFileSync(
            "results/" + policy + seed + ".json",
            JSON.stringify({
              version: 1,
              m,
              difficulty,
              seed,
              journal,
              draws,
              curve: s.curve,
              score: score(s),
            }),
          );
        console.log(m, seed, policy, s.dead, ri(s), times[45]);
      }
      group.push(pair);
    }
    let rand = random(42),
      stats = group[0].slice(1).map((_, p) => {
        let delta = group.map((a) => a[p + 1].map((x, i) => x - a[0][i]));
        return {
          delta,
          ci: delta[0].map((_, i) => {
            let boot = range(2000)
              .map(
                () =>
                  sum(
                    delta.map(
                      () => delta[Math.floor(rand() * delta.length)][i],
                    ),
                  ) / delta.length,
              )
              .sort((a, b) => a - b);
            return [
              sum(delta.map((x) => x[i])) / delta.length,
              boot[50],
              boot[1949],
            ];
          }),
        };
      });
    writeFileSync(
      file + m + difficulty + ".json",
      JSON.stringify(
        {
          machine: os.cpus()[0]?.model,
          node: process.version,
          N: 8,
          width: 6,
          depth: 4,
          group,
          stats,
        },
        null,
        2,
      ),
    );
  }
