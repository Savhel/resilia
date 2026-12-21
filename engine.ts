import data from "./city.json";
export const C = data,
  ids = "ABCDEFGHX",
  range = (n: number) => Array.from({ length: n }, (_, i) => i),
  zones = range(9),
  cells = range(576),
  sum = (a: number[]) => a.reduce((x, y) => x + y, 0),
  clip = (x: number) => Math.min(1, Math.max(0, x)),
  arr = (n = 9, x = 0): number[] => Array(n).fill(x);
export const zone = (p: number) =>
    Math.floor(p / 192) * 3 + Math.floor((p % 24) / 8),
  node = (i: number) => 100 + 8 * (i % 3) + 192 * Math.floor(i / 3),
  area = zones.map((i) => cells.filter((p) => zone(p) == i)),
  center = area.map((a) =>
    a.filter(
      (p) =>
        p % 8 >= 2 &&
        p % 8 <= 5 &&
        Math.floor(p / 24) % 8 >= 2 &&
        Math.floor(p / 24) % 8 <= 5,
    ),
  );
const neighbors = cells.map((p) =>
    [p - 24, p + 24, p - 1, p + 1].filter(
      (q) => q >= 0 && q < 576 && Math.abs((q % 24) - (p % 24)) <= 1,
    ),
  ),
  alt = cells.map(
    (p) =>
      1000 * C.height[zone(p)] +
      15 * (7 - (Math.floor(p / 24) % 8)) +
      5 * (7 - (p % 8)),
  );
export const from = (e: number) => Math.floor(e / 10),
  dirs = (a: number[]) =>
    a.flatMap((e) => [e, (e % 10) * 10 + from(e)]).sort((a, b) => a - b),
  roads = dirs(C.roads),
  boats = dirs(C.canals),
  line: Record<number, number[]> = {};
for (const e of roads)
  line[e] = zones.map(
    (i) => node(from(e)) + ((node(e % 10) - node(from(e))) * i) / 8,
  );
export function random(seed: number) {
  return () => {
    let x = (seed += 0x6d2b79f5);
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
export function table(seed: number) {
  let r = random(seed);
  return range(48).map(() => range(46).map(r));
}
export type Order = { k: number; i: number; j?: number; v?: number };
type Job = {
  o: Order;
  v: number;
  to: number;
  end: number;
  left: number;
  load: boolean;
  people: number[];
  cargo: number;
  next: number;
  travel: number;
  duration: number;
  blocked: boolean;
};
export const fleet = [
  "Technique",
  "Technique",
  "Ambulance",
  "Ambulance",
  "Camion",
  "Camion",
  "Bateau",
  "Bateau",
  "Bus",
  "Citerne",
  "Fourgon",
  "Fourgon",
];
const vehicles = [
  [0, 1],
  [0, 1],
  [6, 7, 8],
  [],
  [],
  [],
  [4, 5],
  [],
  [2, 3],
  [],
  [9],
  [10, 11],
  [0, 1],
  [0, 1],
  [0, 1],
  [0, 1],
];
export const origin = C.pop.flatMap((n, i) => arr(n, i)),
  first = zones.map((i) => origin.indexOf(i)),
  assisted = origin.map((i, p) => p - origin.indexOf(i) < C.help[i]),
  patients = [4, 7, 1].map((i, j) =>
    range(j ? 6 : 8).map((x) => origin.indexOf(i) + C.help[i] + x),
  );
export function create(m = "A", difficulty = 1, budget = 0, variant = false) {
  if (
    !m ||
    ![...m].every((x) => ids.includes(x)) ||
    ![0, 1, 2].includes(difficulty)
  )
    throw Error("Configuration");
  let has = (x: string) => m.includes(x) || (m == "X" && "ACDF".includes(x)),
    initial =
      budget ||
      Math.round((m == "X" ? 1500 : 1200) * [1.25, 1, 0.85][difficulty]);
  let s = {
    m,
    variant,
    difficulty,
    initial,
    budget: initial,
    t: 0,
    events: [...ids.slice(0, 8)].filter(has).join(""),
    limit: 48,
    w: arr(576),
    fire: arr(576),
    fuel: cells.map<number>((p) => ([1, 7].includes(zone(p)) ? 1 : 0.7)),
    debris: arr(576),
    burn: arr(576),
    h: arr(9, 1),
    e: arr(9, 1),
    q: arr(9, 1),
    stock: zones.map<number>((i) => (has("F") ? (i == 8 ? 40 : 6) : 24)),
    trash: zones.map<number>((i) =>
      has("C") && [1, 4, 7].includes(i) ? 1800 : 300,
    ),
    obs: zones.map<number>((i) => (has("A") && i >= 6 && i <= 7 ? 0.9 : 0.15)),
    sat: zones.map<number>((i) =>
      has("H") && [0, 2].includes(i) ? 0.62 : 0.25,
    ),
    fallen: arr(),
    stable: arr(),
    pump: arr(),
    cool: arr(),
    gen: arr(),
    corr: arr(90),
    queue: arr(90, 10),
    priority: -1,
    sort: 0,
    recycled: 0,
    disposed: 0,
    bin: 0,
    residual: 0,
    tank: 0,
    pos: [4, 4, 4, 4, 1, 1, 6, 6, 4, 8, 4, 4],
    jobs: [] as Job[],
    status: new Uint8Array(4000),
    age: new Uint8Array(4000),
    admit: new Uint8Array(4000),
    care: new Uint8Array(4000),
    danger: new Float64Array(4000),
    refuge: arr(),
    beds: 36,
    risk: arr(),
    dead: 0,
    waiting: 0,
    totalWait: 0,
    closed: 0,
    isolation: 0,
    early: false,
    heat: 0,
    heatN: 0,
    cooled: 0,
    traffic: 0,
    hospital: 0,
    curve: [] as number[],
    log: [] as string[],
    rain: arr(),
    temp: 28,
    services: arr(5, 1),
    balance: arr(3),
    flow:arr(576,-1),
    runoff: { rain: 0, drained: 0, pumped: 0, border: 0 },
  };
  if (has("D")) for (let p of patients[0]) s.status[p] = 1;
  if (has("G")) s.fire[variant || m==="ACG" ? node(7) + 2 : node(7)] = m==="ACG"?.48:.9;
  if(m==="ACG")s.obs[7]=.55
  s.waiting = has("D") ? 8 : 0;
  return s;
}
export type State = ReturnType<typeof create>;
export function observe(s: State) {
  let o = structuredClone(s);
  o.limit = s.t + 4;
  return o;
}
export function cap(s: State, e: number) {
  let a = 1;
  for (let p of line[e]) {
    if (s.debris[p] || s.w[p] >= 250 || s.fire[p] >= 0.8) return 0;
    if (s.w[p] >= 100 || s.fire[p] >= 0.4) a = 0.5;
  }
  return Math.floor(
    30 *
      a *
      (s.corr[e]
        ? 2
        : roads.some((d) => from(d) == from(e) && s.corr[d])
          ? 0.75
          : 1),
  );
}
// Mémoire des trajets, valable uniquement pendant une lecture sans modification
// de l'état. Les transitions (step) n'y passent jamais.
let memo: { s: State; routes: Map<number, ReturnType<typeof findRoute>> } | null = null;
export function reading<T>(s: State, run: () => T): T {
  if (memo?.s === s) return run();
  const previous = memo;
  memo = { s, routes: new Map() };
  try {
    return run();
  } finally {
    memo = previous;
  }
}
export function route(s: State, a: number, b: number, boat = false) {
  if (memo?.s !== s) return findRoute(s, a, b, boat);
  const key = a * 100 + b * 10 + Number(boat);
  let found = memo.routes.get(key);
  if (!found) memo.routes.set(key, (found = findRoute(s, a, b, boat)));
  return found;
}
function findRoute(s: State, a: number, b: number, boat: boolean) {
  let paths = [{ path: [a], time: 0 }],
    seen = new Set<number>();
  while (paths.length) {
    paths.sort(
      (x, y) =>
        x.time - y.time || x.path.join("").localeCompare(y.path.join("")),
    );
    let { path, time } = paths.shift()!,
      u = path.at(-1)!;
    if (u == b) return { path, time };
    if (seen.has(u)) continue;
    seen.add(u);
    for (let e of boat ? boats : roads)
      if (from(e) == u && !seen.has(e % 10)) {
        let k = boat ? 1 : cap(s, e);
        if (k)
          paths.push({
            path: [...path, e % 10],
            time: time + 1 + (boat ? 0 : Math.floor(s.queue[e] / k)),
          });
      }
  }
  return { path: [], time: Infinity };
}
export const occupied = (s: State) =>
  s.status.reduce((n, x) => n + Number(x == 3), 0);
export function plan(s: State, o: Order, jobs = s.jobs) {
  let { k, i, j } = o,
    cost = C.cost[k],
    why = "",
    time = 1,
    path: number[] = [],
    job: Job | undefined;
  if (!zones.includes(i) || !C.actions[k] || s.t >= 48)
    why = "Cible ou tour invalide";
  else if (cost > s.budget) why = "Budget insuffisant";
  else if (jobs.some((x) => x.o.k == k && x.o.i == i && x.o.j == j))
    why = "Intervention en cours";
  else if (
    [
      () => !s.obs[i],
      () => s.pump[i],
      () => ![0, 3].includes(j ?? -1) || j == i,
      () => s.priority == i,
      () => s.gen.some(Boolean),
      () => s.cool[i],
      () => !s.trash[i],
      () => i != 1 || s.sort,
      () => !s.status.includes(1),
      () => !roads.includes(i * 10 + (j ?? -100)) ||
        roads.some((e) => from(e) == i && s.corr[e]),
      () => i == 8 || s.stock[i] >= 50 || !(s.stock[8] + s.tank),
      () => !area[i].some((p) => s.fire[p]) || !s.stock[i],
      () => !area[i].some((p) => s.fuel[p]),
      () => s.stable[i] || C.slope[i] < 0.6,
      () => !(j == null ? area[i] : line[i * 10 + j] || []).some((p) => s.debris[p]),
      () => s.h[i] >= 1,
    ][k]()
  )
    why = [
      "Drain dégagé",
      "Pompe active",
      "Refuge invalide",
      "Déjà prioritaire",
      "Groupe engagé",
      "Centre ouvert",
      "Rue vide",
      "Tri actif ou hors gare",
      "Aucun patient",
      "Axe absent ou corridor actif",
      "Stock indisponible ou plein",
      "Feu absent ou réserve vide",
      "Sans combustible",
      "Pente faible ou protégée",
      "Sans débris",
      "Intégrité maximale",
    ][k];
  else if (vehicles[k].length) {
    let best = Infinity;
    why = "Moyen occupé";
    for (let v of vehicles[k]) {
      if ((o.v != null && v != o.v) || jobs.some((x) => x.v == v)) continue;
      let boat = v == 6 || v == 7,
        end = k == 2 ? j! : k == 8 ? 5 : k == 6 ? 1 : k == 10 ? i : -1,
        left = k >= 12 ? 2 : 1;
      for (let to of k == 14 && j != null ? [i, j] : [k == 10 ? 8 : i]) {
        let a = route(s, s.pos[v], to, boat),
          b = end < 0 ? { time: 0, path: [] } : route(s, to, end, boat);
        if (!job) why = "Trajet coupé";
        if (a.time + b.time >= best) continue;
        let people: number[] = [];
        if (k == 2 || k == 8) {
          let free =
            (k == 2 ? 240 - s.refuge[end] : s.beds - occupied(s)) -
            sum(
              jobs
                .filter((x) => x.end == end && x.o.k == k)
                .map((x) => x.people.length),
            );
          let reserved = new Set(jobs.flatMap((x) => x.people));
          for (let p = first[i]; p < 4000 && origin[p] == i; p++)
            if (s.status[p] == (k == 2 ? 0 : 1) && !reserved.has(p))
              people.push(p);
          if (k == 8)
            people.sort(
              (a, b) =>
                s.age[b] - s.age[a] ||
                Number(assisted[b]) - Number(assisted[a]),
            );
          if (free <= 0 || !people.length) {
            why = free <= 0 ? "Capacité réservée" : "Aucune personne éligible";
            continue;
          }
          people = people.slice(0, Math.min(free, k == 8 ? 6 : boat ? 25 : 40));
        }
        best = a.time + b.time;
        time = best + left;
        path = a.path.concat(b.path.slice(1));
        why = "";
        job = {
          o,
          v,
          to,
          end,
          left,
          people,
          cargo: 0,
          load: false,
          next: -1,
          travel: 0,
          duration: 0,
          blocked: false,
        };
      }
    }
  }
  return { why, time, path, job, cost };
}
export function validate(s: State, orders: Order[]) {
  if (orders.length > 2 || sum(orders.map((o) => C.cost[o.k])) > s.budget)
    throw Error("Deux ordres maximum dans le budget");
  let jobs = s.jobs.slice();
  for (let [n, o] of orders.entries()) {
    if (n && o.k == orders[0].k && (o.k == 3 || o.k == 4 || o.i == orders[0].i))
      throw Error("Ordres incompatibles");
    let a = plan(s, o, jobs);
    if (a.why) throw Error(a.why);
    if (a.job) jobs.push(a.job);
  }
  return jobs.slice(s.jobs.length);
}
function advance(s: State) {
  let used = 0;
  s.jobs = s.jobs
    .sort((a, b) => a.v - b.v)
    .filter((x) => {
      let {
          v,
          o: { k, i, j },
        } = x,
        boat = v == 6 || v == 7;
      if (s.pos[v] != x.to) {
        if (!x.travel) {
          let r = route(s, s.pos[v], x.to, boat);
          x.blocked = !r.path.length;
          if (x.blocked) return true;
          x.next = r.path[1];
          x.duration = x.travel = boat
            ? 1
            : 1 +
              Math.floor(
                s.queue[s.pos[v] * 10 + x.next] /
                  cap(s, s.pos[v] * 10 + x.next),
              );
        }
        if (!--x.travel) s.pos[v] = x.next;
        if (!x.load || s.pos[v] != x.to) return true;
      }
      if (!x.load) {
        if (--x.left) return true;
        s.log.push(C.actions[k] + " · " + C.names[i]);
        if (k == 0) s.obs[i] = Math.max(0, s.obs[i] - 0.65);
        if (k == 1) s.pump[i] = 4;
        if (k == 2 || k == 8) {
          x.people = x.people.filter((p) => s.status[p] == (k == 2 ? 0 : 1));
          for (let p of x.people) s.status[p] = k == 2 ? 6 : 2;
        }
        if (k == 6) {
          x.cargo = Math.min(1000, s.trash[i]);
          s.trash[i] -= x.cargo;
        }
        if (k == 10) {
          let q = Math.min(12 - s.tank, s.stock[8]);
          s.tank += q;
          s.stock[8] -= q;
        }
        if (k == 11) {
          let q = Math.min(3, s.stock[i]);
          s.stock[i] -= q;
          used += q;
          for (let p of area[i])
            s.fire[p] = Math.max(0, s.fire[p] - (0.65 * q) / 3);
        }
        if (k == 12)
          for (let p of area[i])
            if (
              [0, 7].includes(p % 8) ||
              [0, 7].includes(Math.floor(p / 24) % 8)
            )
              s.fuel[p] = 0;
        if (k == 13) {
          s.stable[i] = 0.65;
          if (s.t < 10) s.early = true;
        }
        if (k == 14)
          for (let p of j == null ? area[i] : line[i * 10 + j]) s.debris[p] = 0;
        if (k == 15) s.h[i] = Math.min(1, s.h[i] + 0.4);
        if (x.end < 0) return false;
        x.load = true;
        x.to = x.end;
        if (x.to != s.pos[v]) return true;
      }
      if (k == 6) {
        s.bin += 0.4 * x.cargo;
        s.residual += 0.6 * x.cargo;
      }
      if (k == 10) {
        let q = Math.min(s.tank, 50 - s.stock[i]);
        s.stock[i] += q;
        s.tank -= q;
      }
      for (let p of x.people) {
        s.status[p] = k == 2 ? 7 : 3;
        if (k == 2) s.refuge[x.end]++;
        else s.admit[p] = s.t;
      }
      s.log.push("Arrivée · " + C.names[x.end] + " · " + fleet[v]);
      return false;
    });
  return used;
}
export function network(
  s: State,
  tree: number[],
  order: number[],
  supply: number,
  need: number[],
  cut = false,
) {
  let power = tree === C.power,
    remaining = arr(9, power ? 600 : 18),
    out = arr();
  for (let i of order) {
    let a = Math.min(supply, need[i]),
      path: number[] = [];
    for (let u = i; tree[u] >= 0; u = tree[u]) {
      path.push(u);
      let e = tree[u] * 10 + u;
      if (
        (cut && e == 85) ||
        line[e].some(
          (p) => s.debris[p] || (power && (s.w[p] >= 300 || s.fire[p] >= 0.85)),
        )
      )
        a = 0;
      a = Math.min(a, remaining[u]);
    }
    for (let u of path) remaining[u] -= a;
    supply -= a;
    out[i] = a;
  }
  return out;
}
export const demand = C.pop.map((n, i) => 0.003 * n + (i == 5 ? 1.5 : 0)),
  drain = (s: State, i: number) =>
    C.drain[i] * (1 - s.obs[i]) * (0.5 + 0.5 * s.e[8]);
export function weather(s: State, t = s.t) {
  let u = Math.min(s.limit, t),
    on = (m: string, a: number, b: number) =>
      s.events.includes(m) && u >= a && u <= b,
    scale = [0.85, 1, 1.15][s.difficulty];
  return {
    rain: zones.map(
      (i) =>
        scale *
        (on("A", 4, 15) && i >= 6
          ? 24
          : on("H", 3, 17) && [0, 2].includes(i)
            ? 18
            : 0),
    ),
    temp: on("B", 6, 33) ? (s.variant ? 36 : 40) : 28,
    power: s.m == "X" && u >= 8 && u <= 19 ? 350 : on("B", 12, 25) ? 560 : 650,
    water: on("F", 0, 19) ? 7 : 16,
    cut: on("F", 3, 13),
    traffic: (e: number) =>
      Math.round(
        on("E", 0, 19) && [14, 45].includes(e)
          ? 45 * scale
          : on("E", 12, 27) && e == 74
            ? 42 * scale
            : 12,
      ),
  };
}
export const scaleFlow = (water: number, total: number) =>
  total ? Math.min(1, water / total) : 1;
// Extension pédagogique v1. Le combustible diffus accroît la propagation
// uniquement dans les rues encombrées du scénario ACG.
export function wasteBoost(s:State,i:number){
return s.m==="ACG"?.6*clip((s.trash[i]-700)/1100):0
}
export const clog=(kg:number)=>.04*Math.max(0,kg/1000-.7)
export function fields(s: State, order = cells) {
  let net = arr(576),
    out = arr(576),
    fire = arr(576),
    before = sum(s.w),
    rain = 0,
    drained = 0,
    pumped = 0,
    border = 0,
    wet = s.rain.some(Boolean) || s.w.some(Boolean);
  s.flow=arr(576,-1)
  if (wet) {
    for (let p of order) {
      let i = zone(p);
      const available = s.w[p] + s.rain[i];
      const removal = Math.min(available, drain(s, i));
      const pumping = Math.min(available - removal, s.pump[i] ? 25 : 0);
      net[p] = available - removal - pumping;
      rain += s.rain[i];
      drained += removal;
      pumped += pumping;
    }
    for (let p of order)
      if (net[p]) {
        let edge = p >= 552 ? Math.min(10, net[p]) : 0,
          total = edge,
          h = alt[p] + net[p];
        for (let q of neighbors[p])
          total += 0.12 * Math.max(0, h - alt[q] - net[q]);
        let ratio = scaleFlow(net[p], total);
        border += edge * ratio;
        out[p] += Math.max(0, net[p] - total * ratio);
        let strongest=0
        for (let q of neighbors[p]){
          const transfer=0.12 * Math.max(0, h - alt[q] - net[q]) * ratio
          out[q]+=transfer
          if(transfer>strongest){s.flow[p]=q;strongest=transfer}
        }
      }
    s.w = out;
  }
  s.runoff = { rain, drained, pumped, border };
  s.balance[0] = sum(out) + drained + pumped + border - before - rain;
  if (s.fire.some(Boolean))
    for (let p of order) {
      let b = s.fire[p],
        f = s.fuel[p],
        next = b * (0.88 + 0.35 * f) - 0.015 * s.rain[zone(p)];
      for (let q of neighbors[p])
        next += f * s.fire[q] * (q == p - 1 ? 0.15 : q == p + 1 ? 0.025 : 0.06);
      const boost=wasteBoost(s,zone(p))
      if(boost&&f>0)next+=boost*Math.max(0,next+.015*s.rain[zone(p)]-.88*b)
      s.fuel[p] = Math.max(0, f - 0.07 * b);
      fire[p] = s.fuel[p] && next >= 0.01 ? clip(next) : 0;
      if (fire[p] >= 0.5 || b >= 0.5) s.burn[p] = 1;
    }
  s.fire = fire;
}
const garbage = (s: State) =>
  sum(s.trash) +
  s.bin +
  s.residual +
  s.disposed +
  s.recycled +
  sum(s.jobs.map((x) => x.cargo));
export const central = arr(46, 0.5);
export function cancel(s: State, v: number) {
  let job = s.jobs.find((x) => x.v == v);
  if (!job?.blocked || job.load || job.travel)
    throw Error("Annulation réservée aux moyens bloqués avant chargement");
  return { ...s, jobs: s.jobs.filter((x) => x.v != v) };
}
export function step(old: State, orders: Order[] = [], draw = central) {
  if (old.t >= 48) throw Error("Bilan atteint");
  let s = { ...old };
  for (let key of Object.keys(old) as (keyof State)[]) {
    let a = old[key];
    if (Array.isArray(a) || ArrayBuffer.isView(a))
      Object.assign(s, { [key]: (a as number[]).slice() });
  }
  s.jobs = old.jobs.map((x) => ({ ...x }));
  s.log = [];
  s.jobs.push(...validate(s, orders));
  for (let { k, i, j } of orders) {
    s.budget -= C.cost[k];
    s.log.push(C.actions[k] + " → " + C.names[i] + " −" + C.cost[k]);
    if (k == 3) s.priority = i;
    if (k == 4) s.gen[i] = 6;
    if (k == 5) s.cool[i] = 6;
    if (k == 7) s.sort = 6;
    if (k == 9) s.corr[i * 10 + j!] = 4;
  }
  let used = advance(s),
    t = s.t,
    w = weather(s),
    noise = (x: number) => (x < 0.2 ? -1 : x < 0.8 ? 0 : 1);
  s.temp = w.temp;
  s.rain = w.rain.map((r, i) => r * (1 + 0.25 * noise(draw[i])));
  if (s.events.includes("D") && t <= s.limit && (t == 8 || t == 16))
    for (let p of patients[t / 8]) if (!s.status[p]) s.status[p] = 1;
  let need = C.pop.map(
      (n, i) =>
        0.1 * n +
        (i == 5 ? 40 : i == 8 ? 50 : 0) +
        0.009 * n * Math.max(0, s.temp - 30) +
        (s.cool[i] ? 20 : 0),
    ),
    local = need.map((x, i) => (s.gen[i] ? Math.min(x, 100) : 0));
  let power = network(
    s,
    C.power,
    [5, 8, 4, 7, 6, 3, 0, 1, 2].sort(
      (a, b) => Number(b == s.priority) - Number(a == s.priority),
    ),
    w.power * s.h[2],
    need.map((x, i) => x - local[i]),
  );
  s.e = need.map((x, i) => clip((power[i] + local[i]) / x));
  let water = network(
    s,
    C.water,
    zones
      .slice()
      .sort((a, b) =>
        a == 5
          ? -1
          : b == 5
            ? 1
            : s.stock[a] / demand[a] - s.stock[b] / demand[b],
      ),
    w.water * s.h[8] * s.e[8],
    s.stock.map((x) => Math.max(0, 30 - x)),
    w.cut,
  );
  let consumption = water.map((x, i) => Math.min((s.stock[i] += x), demand[i]));
  s.q = consumption.map((x, i) => {
    s.stock[i] -= x;
    return x / demand[i];
  });
  s.balance[1] =
    sum(s.stock) +
    s.tank -
    sum(old.stock) -
    old.tank -
    sum(water) +
    sum(consumption) +
    used;
  s.beds = Math.floor(36 * s.h[5] * Math.min(s.e[5], s.q[5]));
  if (
    s.beds <
    occupied(s) +
      sum(s.jobs.filter((x) => x.o.k == 8).map((x) => x.people.length))
  )
    s.log.push("Lits engagés au-delà de la capacité");
  let limit = 300 * s.h[1],
    rec = Math.min(limit, s.bin),
    res = Math.min(limit - rec, s.residual),
    value = rec * (s.sort ? 0.9 : 0.2);
  s.bin -= rec;
  s.residual -= res;
  s.recycled += value;
  s.disposed += rec + res - value;
  roads.forEach((e, n) => {
    let a = w.traffic(e);
    s.queue[e] = Math.max(
      0,
      s.queue[e] + a + (a == 12 ? 0 : 3 * noise(draw[18 + n])) - cap(s, e),
    );
  });
  fields(s);
  let produced = 0;
  for (let i of zones) {
    let p = node(i),
      add =
        0.01 *
        C.pop[i] *
        (s.events.includes("C") && [1, 4, 7].includes(i) && t <= 31 ? 4 : 1);
    s.trash[i] += add;
    produced += add;
    let l = (s.sat[i] = clip(
      s.sat[i] + 0.003 * s.rain[i] - 0.012 * (1 - s.obs[i]),
    ));
    s.obs[i] = clip(s.obs[i] + clog(s.trash[i]));
    if (old.w[p] >= 250 || old.fire[p] >= 0.6) s.h[i] = clip(s.h[i] - 0.08);
    if (
      !s.fallen[i] &&
      l >= 0.65 &&
      C.slope[i] >= 0.6 &&
      draw[i + 9] <
        1 / (1 + Math.exp(12 - 6 * C.slope[i] - 5 * l + 6 * s.stable[i]))
    ) {
      s.fallen[i] = 1;
      s.h[i] = clip(s.h[i] - 0.25);
      s.log.push("Glissement · " + C.names[i]);
      for (let a of [-24, 0, 24])
        for (let b of [-1, 0, 1]) s.debris[p + a + b] = 1;
    }
    let heat =
      clip((s.temp - 32) / 10) * (1 - 0.45 * s.e[i] * (s.cool[i] ? 2 : 1));
    s.risk[i] = clip(
      sum(
        center[i].map(
          (p) =>
            0.65 * clip((s.w[p] - 80) / 220) + 0.8 * s.fire[p] + s.debris[p],
        ),
      ) /
        16 +
        0.2 * heat +
        0.12 * clip((s.trash[i] - 1000) / 1200) +
        0.15 * (1 - s.q[i]),
    );
    if (s.temp >= 35 && s.cool[i] && s.e[i] >= 0.8) s.cooled++;
  }
  s.balance[2] = garbage(s) - garbage(old) - produced;
  let admitted: number[] = [];
  s.waiting = 0;
  for (let p = 0; p < 4000; p++) {
    let a = s.status[p];
    if (a == 0) {
      let u = (s.danger[p] = Math.max(
        0,
        s.danger[p] + (assisted[p] ? 1.5 : 1) * s.risk[origin[p]] - 0.04,
      ));
      if (u >= 2 + (p % 11) / 5) s.status[p] = 1;
    } else if (a == 3) admitted.push(p);
    else if (
      (a == 1 || a == 2) &&
      old.status[p] &&
      ++s.age[p] >= (assisted[p] ? 8 : 12)
    ) {
      s.status[p] = 5;
      s.dead++;
    }
    if (s.status[p] == 1 || s.status[p] == 2) s.waiting++;
  }
  for (let p of admitted
    .sort((a, b) => s.admit[a] - s.admit[b])
    .slice(0, s.beds))
    if (++s.care[p] == 4) s.status[p] = 4;
  for (let x of s.jobs)
    x.people = x.people.filter(
      (p) => s.status[p] == (x.o.k == 2 ? (x.load ? 6 : 0) : x.load ? 2 : 1),
    );
  s.totalWait += s.waiting;
  s.hospital += s.q[5];
  if (s.temp >= 35) {
    s.heat += (s.e[5] + s.e[8]) / 2;
    s.heatN++;
  }
  s.traffic += s.queue[14] + s.queue[45] + s.queue[74];
  if (!cap(s, 67)) s.closed++;
  if (s.m.includes("H") && !route(s, 4, 0).path.length) s.isolation++;
  s.services = [
    (sum(power) + sum(local)) / sum(need),
    sum(consumption) / sum(demand),
    s.beds / 36,
    sum(roads.map((e) => clip(cap(s, e) / (s.queue[e] + 12)))) / 28,
    1 - sum(s.trash.map((x) => clip((x - 1000) / 1200))) / 9,
  ];
  s.curve.push(
    sum(s.services.map((x, i) => x * [0.25, 0.25, 0.2, 0.15, 0.15][i])),
  );
  for (let a of [s.pump, s.gen, s.cool, s.corr])
    for (let i = 0; i < a.length; i++) if (a[i]) a[i]--;
  if (s.sort) s.sort--;
  s.t++;
  if (s.t == 9 && s.limit >= 9 && s.events.includes("G"))
    s.fire[299] = Math.max(0.7, s.fire[299]);
  if (
    s.balance.some((x) => !(Math.abs(x) < 1e-6)) ||
    s.stock.some((x) => x < 0 || x > 50) ||
    s.budget < 0 ||
    s.refuge.some((x) => x > 240)
  )
    throw Error("Bilan incohérent");
  return s;
}
export const ri = (s: State) => (s.t ? sum(s.curve) / s.t : 1);
export function goals(s: State): [string, number, number, boolean][] {
  let saved = patients
    .flatMap((a, n) => (n == 0 || s.t > n * 8 ? a : []))
    .filter((p) => [4, 6, 7].includes(s.status[p])).length;
  switch (s.m) {
    case "ACG":
      return [["Feu",Number(s.fire.some(Boolean)),0,false],["Marché (kg)",s.trash[7],1000,false],["En refuge",sum(s.refuge),60,true]]
    case "A":
      return [
        ["En refuge", sum(s.refuge), 100, true],
        ["Fermeture 6–7", s.closed, 7, false],
      ];
    case "B":
      return [
        ["Énergie critique", s.heatN ? s.heat / s.heatN : 1, 0.9, true],
        ["Rafraîchis", s.cooled, 24, true],
      ];
    case "C":
      return [
        ["Rue max. kg", Math.max(...s.trash), 1000, false],
        ["Valorisés kg", s.recycled, 1200, true],
      ];
    case "D":
      return [["Patients sauvés", saved, 18, true]];
    case "E":
      return [["Files cumulées", s.traffic, 5000, false]];
    case "F":
      return [
        ["Eau hôpital", s.t ? s.hospital / s.t : 1, 0.9, true],
        ["Secteurs servis", s.q.filter((x) => x == 1).length, 6, true],
      ];
    case "G":
      return [
        ["Feu", Number(s.fire.some(Boolean)), 0, false],
        ["Cellules brûlées", sum(s.burn), 35, false],
      ];
    case "H":
      return [
        ["Stabilisé avant T10", +s.early, 1, true],
        ["Isolement", s.isolation, 4, false],
      ];
    default:
      return [
        ["Patients sauvés", saved, 12, true],
        ["En refuge", sum(s.refuge), 60, true],
        ["Résilience", ri(s), 0.75, true],
      ];
  }
}
export function score(s: State, leaf = false) {
  return [
    s.dead,
    sum(
      goals(s).map(([, x, y, min]) => {
        let d = (y - x) * (min ? 1 : -1);
        return leaf && s.t < 48 ? clip(d / Math.max(1, y)) : +(d > 0);
      }),
    ),
    s.totalWait,
    s.t - sum(s.curve),
    9 - sum(s.h),
    s.initial - s.budget,
  ];
}
export const rank = (s: State) =>
  s.dead > 40 || score(s)[1]
    ? "D"
    : !s.dead && ri(s) >= 0.9
      ? s.budget >= s.initial * 0.2
        ? "S"
        : "A"
      : s.dead <= 10 && ri(s) >= 0.8
        ? "B"
        : "C";
