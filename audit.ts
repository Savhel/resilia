import { create, observe, step, rank, ri, ids, range, sum } from "./engine";
import { advise, describe, compatible } from "./ai";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import os from "node:os";
let rows = ["mission,variant,seed,control,rank,deaths,wait,RI,cost"],
  timing = ["mission,t,ms,depth,samples,fallback,choice"];
let used = new Set<number>();
for (let m of ids)
  for (let suffix of ["idle", "7", ...("BG".includes(m) ? ["v17"] : [])]) {
    let r = JSON.parse(readFileSync("results/" + m + suffix + ".json", "utf8"));
    let s = create(m, 1, 0, r.variant);
    for (let a of r.journal) {
      for (let o of a) used.add(o.k);
      if (suffix == "7" && s.t % 8 == 0) {
        let x = advise(observe(s), 300);
        assert(compatible(s, x.a));
        timing.push(
          [m, s.t, x.ms, x.done, x.count, +!x.done, describe(x.a)].join(","),
        );
      }
      s = step(s, a, r.draws[s.t]);
    }
    rows.push(
      [
        m,
        +r.variant,
        7,
        suffix == "idle" ? "idle" : "script",
        rank(s),
        s.dead,
        s.totalWait,
        ri(s),
        s.initial - s.budget,
      ].join(","),
    );
  }
writeFileSync("results/missions.csv", rows.join("\n") + "\n");
writeFileSync("results/interactive.csv", timing.join("\n") + "\n");
let times = timing.slice(1).map((x) => x.split(",").map(Number)),
  latency = times.map((x) => x[2]).sort((a, b) => a - b);
console.log({
  cpu: os.cpus()[0].model,
  n: times.length,
  p50: latency[26],
  p95: latency[51],
  depth: sum(times.map((x) => x[3])) / times.length,
  fallbacks: sum(times.map((x) => x[5])),
  missing: range(16).filter((i) => !used.has(i)),
});
