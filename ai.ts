import {
  C,
  State,
  Order,
  area,
  from,
  roads,
  cap,
  origin,
  assisted,
  plan,
  validate,
  step,
  score,
  table,
  central,
  weather,
  demand,
  zones,
  range,
  sum,
  reading,
} from "./engine";
export const label = (o: Order) =>
  C.actions[o.k] +
  " · " +
  C.names[o.i] +
  (o.j == null ? "" : " → " + C.names[o.j]);
export const describe = (a: Order[]) => a.map(label).join(" + ") || "Attendre";
export function options(i: number) {
  let out: Order[] = [];
  for (let k of range(16)) {
    if (k == 7 && i != 1) continue;
    if (k == 2) for (let j of [0, 3]) out.push({ k, i, j });
    else {
      if (k != 9) out.push({ k, i });
      if (k == 9 || k == 14)
        for (let e of roads) if (from(e) == i) out.push({ k, i, j: e % 10 });
    }
  }
  return out;
}
export function facts(s: State) {
  let forecast = range(5).map((d) => weather(s, s.t + d));
  return zones.map((i) => {
    let rain = Math.max(...forecast.map((x) => x.rain[i])),
      height = Math.max(...area[i].map((p) => s.w[p])),
      fire = Math.max(...area[i].map((p) => s.fire[p])),
      temp = Math.max(...forecast.map((x) => x.temp));
    let rules: {
      id: string;
      why: string;
      p: number;
      k: number[];
      i: number;
      t: number;
      j?: number;
    }[] = [];
    function add(
      id: string,
      test: boolean,
      why: string,
      p: number,
      k: number[],
      j?: number,
    ) {
      if (test && !rules.some((r) => r.id == id && r.j == j))
        rules.push({ id, why, p, k, i, t: s.t, j });
    }
    let start = origin.indexOf(i),
      ids = range(C.pop[i]).map((n) => start + n),
      help = ids.filter((p) => assisted[p] && !s.status[p]).length,
      waiting = ids.filter((p) => s.status[p] == 1);
    add(
      "R1",
      s.obs[i] >= 0.6 && rain >= 12,
      "Obstruction " + Math.round(s.obs[i] * 100) + " %, pluie " + rain + " mm",
      75,
      [0],
    );
    add(
      "R3",
      [5, 8].includes(i) && s.e[i] < 0.9,
      "Électricité " + Math.round(100 * s.e[i]) + " %",
      90,
      [3, 4],
    );
    add(
      "R4",
      s.trash[i] >= 800,
      "Rue " + Math.round(s.trash[i]) + " kg",
      55,
      [6],
    );
    add(
      "R4-tri",
      i == 1 && s.m == "C" && s.recycled < 1200 && s.bin > 0,
      "Recyclables en file",
      55,
      [7],
    );
    if (waiting.length) {
      let margin =
        Math.min(...waiting.map((p) => (assisted[p] ? 8 : 12) - s.age[p])) -
        plan(s, { k: 8, i }).time;
      add(
        "R5",
        true,
        waiting.length + " patients, marge " + margin + " tours",
        margin <= 2 ? 100 : 80,
        [8],
      );
    }
    for (let e of roads)
      if (from(e) == i)
        add(
          "R6",
          s.queue[e] >= 30 || forecast.some((w) => w.traffic(e) > cap(s, e)),
          "File " + s.queue[e] + ", capacité " + cap(s, e),
          65,
          [9],
          e % 10,
        );
    add(
      "R7",
      s.stock[i] < 2 * demand[i],
      "Eau " + s.stock[i].toFixed(1) + " m³",
      85,
      [10],
    );
    add("R8", fire > 0, "Feu " + fire.toFixed(2), 95, [11]);
    add(
      "R8-vent",
      i % 3 > 0 && area[i - 1].some((p) => s.fire[p] > 0),
      "Feu à l’ouest",
      95,
      [12],
    );
    add(
      "R9",
      C.slope[i] >= 0.6 && s.sat[i] >= 0.5,
      "Saturation " + s.sat[i].toFixed(2),
      80,
      [13, 2],
    );
    add(
      "R10",
      s.h[i] < 0.8 || area[i].some((p) => s.debris[p] > 0),
      "Intégrité " + s.h[i].toFixed(2) + " ou débris",
      70,
      [14, 15],
    );
    add("R11", temp >= 35, temp + " °C, " + help + " assistés", 60, [5]);
    let n;
    do {
      n = rules.length;
      add(
        "R2",
        help > 0 && (height >= 100 || rules.some((r) => r.id == "R1")),
        (height >= 100 ? height.toFixed(0) + " mm" : "R1") +
          ", " +
          help +
          " assistés",
        85,
        [1, 2],
      );
    } while (n != rules.length);
    return rules;
  });
}
export const candidates = (s: State) => reading(s, () => listCandidates(s));
function listCandidates(s: State) {
  let f = facts(s),
    all = zones
      .flatMap(options)
      .map((o) => {
        let a = plan(s, o),
          rules = f[o.i].filter(
            (r) => r.k.includes(o.k) && (r.j == null || r.j == o.j),
          );
        return {
          o,
          rules,
          p: Math.max(10, ...rules.map((r) => r.p)),
          time: a.time,
          why: a.why,
        };
      })
      .filter((a) => !a.why)
      .sort(
        (a, b) =>
          b.p - a.p ||
          (a.o.k == 5 && b.o.k == 5 ? C.help[b.o.i] - C.help[a.o.i] : 0) ||
          a.time - b.time ||
          a.o.k - b.o.k ||
          a.o.i - b.o.i,
      );
  return all;
}
export function compatible(s: State, a: Order[]) {
  try {
    validate(s, a);
    return true;
  } catch {
    return false;
  }
}
export const expert = (s: State, all = candidates(s)) =>
  reading(s, () => pickExpert(s, all));
function pickExpert(s: State, all: ReturnType<typeof candidates>) {
  let a: Order[] = [];
  for (let x of all)
    if (x.p > 10 && a.length < 2 && compatible(s, [...a, x.o])) a.push(x.o);
  return a;
}
export const batches = (s: State, all = candidates(s), full = false) =>
  reading(s, () => listBatches(s, all, full));
function listBatches(s: State, all: ReturnType<typeof candidates>, full: boolean) {
  let top = all.filter((x, i) => all.findIndex((y) => y.o.k == x.o.k) == i);
  let list = full
    ? all
    : all.filter(
        (x) =>
          top.includes(x) ||
          all.filter((y) => !top.includes(y)).indexOf(x) < 16 - top.length,
      );
  let singles = list.map((x) => ({ a: [x.o], p: x.p })),
    pairs: typeof singles = [];
  for (let [i, x] of list.entries())
    for (let y of list.slice(i + 1))
      if (compatible(s, [x.o, y.o]))
        pairs.push({ a: [x.o, y.o], p: x.p + y.p });
  pairs.sort((a, b) => b.p - a.p);
  let first = [
    { a: [] as Order[], p: 0 },
    ...singles.slice(0, 3),
    ...pairs.slice(0, 4),
  ];
  return full
    ? [first[0], ...singles, ...pairs]
    : first.concat(singles.slice(3), pairs.slice(4)).slice(0, 8);
}
export function lex(a: number[], b: number[]) {
  for (let i = 0; i < a.length; i++) if (a[i] != b[i]) return a[i] - b[i];
  return 0;
}
export function greedy(s: State) {
  return batches(s)
    .map((x) => {
      let v = score(step(s, x.a), true);
      v.splice(5, 0, -x.p);
      return { ...x, v };
    })
    .sort((a, b) => lex(a.v, b.v))[0].a;
}
export function advise(
  s: State,
  ms = Infinity,
  N = 8,
  width = 6,
  depth = 4,
  unfiltered?: Order[][],
) {
  let start = performance.now(),
    deadline = start + ms - 8,
    samples = range(N).map((n) => table(1000000 + 1000 * s.t + n)),
    count = 0,
    done = 0,
    all = candidates(s);
  type Branch = {
    base: State;
    states: State[];
    seq: Order[][];
    v: number[];
    spread: number;
  };
  let beam: Branch[] = [
      { base: s, states: range(N).map(() => s), seq: [], v: [], spread: 0 },
    ],
    last: Branch[] = [],
    tree: number[] = [];
  search: for (let d = 0; d < Math.min(depth, 48 - s.t); d++) {
    let next: Branch[] = [];
    for (let b of beam) {
      if (performance.now() >= deadline) break search;
      for (let { a } of unfiltered
        ? unfiltered.filter((a) => compatible(b.base, a)).map((a) => ({ a }))
        : batches(b.base, d ? undefined : all)) {
        if (performance.now() >= deadline) break search;
        let base = step(b.base, a),
          states: State[] = [],
          scores: number[][] = [];
        for (let n = 0; n < N; n++) {
          if (performance.now() >= deadline) break search;
          let x = b.states[n];
          let legal = compatible(x, a)
            ? a
            : a.filter((o) => compatible(x, [o])).slice(0, 1);
          x = step(x, legal, N == 1 ? central : samples[n][x.t]);
          states.push(x);
          for (let k = 0; k < 2 && x.t < 48; k++)
            x = step(x, [], N == 1 ? central : samples[n][x.t]);
          scores.push(score(x, true));
          count++;
        }
        let v = range(6).map((i) => sum(scores.map((x) => x[i])) / N);
        next.push({
          base,
          states,
          seq: b.seq.concat([a]),
          v,
          spread: Math.sqrt(sum(scores.map((x) => (x[0] - v[0]) ** 2)) / N),
        });
      }
    }
    last = next.sort(
      (a, b) =>
        lex(a.v, b.v) ||
        JSON.stringify(a.seq).localeCompare(JSON.stringify(b.seq)),
    );
    beam = last.slice(0, width);
    tree.push(last.length);
    done++;
  }
  let best = last[0],
    a = best?.seq[0] ?? expert(s, all),
    alt = last.find((b) => describe(b.seq[0]) != describe(a));
  return {
    a,
    seq: best?.seq,
    alt: alt?.seq[0],
    v: best?.v,
    other: alt?.v,
    spread: best?.spread,
    tree,
    done,
    count,
    ms: performance.now() - start,
    reasons: all.filter((x) => a.includes(x.o)).flatMap((x) => x.rules),
    alerts: all.flatMap((x) => x.rules).slice(0, 3),
  };
}
