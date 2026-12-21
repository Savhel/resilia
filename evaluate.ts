// Évaluation appariée : mêmes graines et mêmes tirages pour chaque politique.
// L'IA dispose du même temps de réflexion que dans le jeu.
import { create, goals, observe, rank, ri, score, step, table, range, random, sum, State, Order } from "./engine";
import { batches, expert, greedy } from "./ai";
import { dispatch, resilient } from "./cascade";
import { ADVICE_MS } from "./rollout";
import { spawn } from "node:child_process";
import { availableParallelism, cpus } from "node:os";
import { fileURLToPath } from "node:url";
import { writeFileSync } from "node:fs";

const FIRST_SEED = 301;
const missions = ["A", "B", "C", "D", "E", "F", "G", "H", "ACG", "X"];
type Row = { mission: string; policy: string; seed: number; rank: string; deaths: number; wait: number; ri: number; cost: number; p95: number };

function play(mission: string, policy: string, seed: number): Row {
  // B et G utilisent la variante v1, cochée par défaut dans l'interface.
  let s = create(mission, 1, 0, "BG".includes(mission));
  const rand = random(seed + 2000), times: number[] = [];
  const decide: Record<string, (o: State) => Order[]> = {
    random: (o) => { const l = batches(o, undefined, true); return l[Math.floor(rand() * l.length)].a; },
    greedy,
    expert: (o) => expert(o),
    rules: (o) => dispatch(o, 2, -1),
    ai: (o) => resilient(o, ADVICE_MS).a,
  };
  for (const draw of table(seed)) {
    const o = observe(s), start = performance.now(), a = decide[policy](o);
    times.push(performance.now() - start);
    s = step(s, a, draw);
  }
  times.sort((a, b) => a - b);
  return { mission, policy, seed, rank: rank(s), deaths: s.dead, wait: s.totalWait, ri: ri(s), cost: score(s)[5], p95: times[45] };
}

const [, , mission, policy, seed] = process.argv;
if (mission) console.log(JSON.stringify(play(mission, policy, +seed)));
else {
  const jobs = missions.flatMap((m) =>
    ["ai", "greedy", "expert", "random", ...(m === "X" ? ["rules"] : [])].flatMap((p) =>
      range(["X", "ACG"].includes(m) ? 10 : 5).map((n) => [m, p, String(FIRST_SEED + n)])));
  // Quelques cœurs restent libres pour ne pas fausser le délai de l'IA.
  const rows: Row[] = [], workers = Math.max(1, Math.floor(availableParallelism() * 0.67));
  const run = (args: string[]) => new Promise<Row>((ok, fail) => {
    const child = spawn(process.execPath, ["--import", "tsx", fileURLToPath(import.meta.url), ...args], { stdio: ["ignore", "pipe", "inherit"] });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.on("close", (code) => (code ? fail(Error(args.join(" "))) : ok(JSON.parse(out))));
  });
  await Promise.all(range(workers).map(async () => { while (jobs.length) rows.push(await run(jobs.shift()!)); }));
  const keys = ["mission", "policy", "seed", "rank", "deaths", "wait", "ri", "cost", "p95"] as const;
  rows.sort((a, b) => missions.indexOf(a.mission) - missions.indexOf(b.mission) || a.policy.localeCompare(b.policy) || a.seed - b.seed);
  writeFileSync("results/evaluation.csv", keys.join(",") + "\n" + rows.map((r) => keys.map((k) => r[k]).join(",")).join("\n") + "\n");
  const lines = [`Machine : ${cpus()[0]?.model} · Node ${process.version} · ${ADVICE_MS} ms par décision`, "", "| Mission | Politique | Victoires | Décès moyens | Coût moyen | p95 ms |", "|---|---|---:|---:|---:|---:|"];
  for (const m of missions) for (const p of ["random", "greedy", "expert", "rules", "ai"]) {
    const g = rows.filter((r) => r.mission === m && r.policy === p), avg = (f: (r: Row) => number) => sum(g.map(f)) / g.length;
    if (g.length) lines.push(`| ${m} | ${p} | ${g.filter((r) => r.rank !== "D").length}/${g.length} | ${avg((r) => r.deaths).toFixed(1)} | ${avg((r) => r.cost).toFixed(0)} | ${avg((r) => r.p95).toFixed(0)} |`);
  }
  writeFileSync("results/evaluation.md", lines.join("\n") + "\n");
  console.log(lines.join("\n"));
}
