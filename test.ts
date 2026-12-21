import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  weather,
  goals,
  fields,
  cells,
  cancel,
  C,
  ids,
  origin,
  assisted,
  area,
  roads,
  scaleFlow,
  cap,
  create,
  drain,
  network,
  step,
  node,
  line,
  Order,
  table,
  observe,
  score,
  rank,
  State,
  range,
  central,
  patients,
  plan,
} from "./engine";
import { facts, advise, lex, expert, compatible } from "./ai";
import { rollout, HORIZON } from "./rollout";
import { resilient } from "./cascade";
import { importProfile, update, profile, choose } from "./tutor";
const near = (a: number, b: number) =>
  assert(Math.abs(a - b) < 1e-6, a + " ≠ " + b);
let count = 0;
function test(name: string, run: () => void) {
  run();
  count++;
  console.log("OK", name);
}
test("Partition et registre", () => {
  assert.equal(area.flat().length, 576);
  assert(area.every((x) => x.length == 64));
  assert.equal(roads.length, 28);
  assert.equal(C.roads.length, 14);
  assert.equal(origin.length, 4000);
  assert.equal(assisted.filter(Boolean).length, 822);
});
test("Ordre des cellules, drainage plafonné et bilans complets", () => {
  let a = create("AG");
  a.w = cells.map((p) => p % 31);
  a.rain[7] = 24;
  a.pump[7] = 4;
  let b = structuredClone(a);
  fields(a);
  fields(b, cells.slice().reverse());
  for (let p of cells) {
    near(a.w[p], b.w[p]);
    near(a.fire[p], b.fire[p]);
  }
  near(a.balance[0], 0);
  near(b.balance[0], 0);
  let dry = create();
  dry.w[0] = 0.1;
  dry.pump[0] = 4;
  fields(dry);
  near(dry.runoff.drained, 0.1);
  near(dry.runoff.pumped, 0);
});
test("Flux, drainage, fermeture, file", () => {
  let ratio = scaleFlow(100, 200);
  assert.deepEqual([80 * ratio, 120 * ratio, 200 * ratio * 2.5], [40, 60, 250]);
  let s = create();
  s.obs[1] = 0.5;
  s.e[8] = 0.5;
  near(drain(s, 1), 2.25);
  s.w[line[67][3]] = 250;
  assert.equal(cap(s, 67) + cap(s, 76), 0);
  s.queue[47] = 35;
  assert.equal(plan(s, { k: 0, i: 7 }).time, 3);
  assert.equal(step(s).queue[47], 17);
  s.w[line[67][3]] = 249;
  assert.equal(cap(s, 67), 15);
});
test("Électricité, eau et lits", () => {
  let s = create();
  assert.deepEqual(
    network(s, C.power, [0, 1], 100, [80, 70]).slice(0, 2),
    [80, 20],
  );
  s.h[8] = 0.09;
  s.stock.fill(0);
  near(step(s).q[5], 0.6);
  assert.equal(step(s).beds, 21);
  s.h[8] = 0.1;
  assert.equal(step(s).beds, 24);
  s.stock[5] = 0.8;
  assert.equal(step(s).beds, 36);
});
test("Atomicité, affectation et unicité", () => {
  let s = create();
  s.budget = 65;
  assert.throws(() =>
    step(s, [
      { k: 2, i: 6, j: 3 },
      { k: 10, i: 5 },
    ]),
  );
  assert.equal(s.budget, 65);
  assert.throws(() =>
    step(s, [
      { k: 0, i: 6, v: 0 },
      { k: 1, i: 7, v: 0 },
    ]),
  );
  let x = step(create(), [{ k: 0, i: 7 }]);
  assert.equal(x.budget, 1165);
  near(x.obs[7], 0.9);
  near(step(x).obs[7], 0.25);
  let y = step(create(), [
    { k: 2, i: 6, j: 3, v: 6 },
    { k: 2, i: 7, j: 3, v: 7 },
  ]);
  assert.equal(new Set(y.jobs.flatMap((x) => x.people)).size, 50);
});
test("Fermeture sur trajet et reprise", () => {
  let s = step(create(), [{ k: 0, i: 0 }]);
  let u = s.pos[0];
  for (let e of roads) if (Math.floor(e / 10) == u) s.debris[line[e][1]] = 1;
  s = step(s);
  assert(s.jobs[0].blocked);
  assert.equal(cancel(s, 0).jobs.length, 0);
  assert.equal(cancel(s, 0).budget, s.budget);
  assert.equal(s.pos[0], u);
  s.debris.fill(0);
  assert.equal(step(s).pos[0], 0);
});
test("Priorité, réparation et déblaiement", () => {
  let s = create("B");
  s.t = 12;
  let n = step(s, [{ k: 3, i: 2 }]);
  assert.equal(n.priority, 2);
  assert.equal(n.e[2], 1);
  assert.throws(() =>
    step(s, [
      { k: 3, i: 1 },
      { k: 3, i: 2 },
    ]),
  );
  s = create();
  s.h[4] = 0.35;
  s.debris[line[47][3]] = 1;
  n = step(
    step(s, [
      { k: 15, i: 4 },
      { k: 14, i: 4, j: 7 },
    ]),
  );
  near(n.h[4], 0.75);
  assert.equal(cap(n, 47), 30);
});
test("Collecte et tri", () => {
  let s = create();
  s.trash[4] = 1200;
  s.pos[4] = 4;
  let n = step(s, [{ k: 6, i: 4 }]);
  near(n.jobs[0].cargo * 0.4, 400);
  near(n.jobs[0].cargo * 0.6, 600);
  near(n.trash[4] - 6, 200);
});
test("Feu sans combustible et terrain déjà effondré", () => {
  let s = create("G");
  s.fuel[493] = 0;
  assert.equal(step(s).fire[493], 0);
  s = create("H");
  s.sat[0] = 1;
  s.fallen[0] = 1;
  assert.equal(
    step(
      s,
      [],
      central.map(() => 0),
    ).debris[node(0)],
    0,
  );
});
test("Admission limite, soins et décès en transit", () => {
  let s = create("D"),
    p = patients[0][0];
  s.age[p] = 10;
  s.pos[2] = 4;
  let n = step(s, [{ k: 8, i: 4 }]);
  assert.equal(n.status[p], 2);
  assert.equal(n.age[p], 11);
  let a = step(n);
  assert.equal(a.status[p], 3);
  assert.equal(a.care[p], 1);
  for (let i = 0; i < 3; i++) a = step(a);
  assert.equal(a.status[p], 4);
  n.jobs[0].travel = 2;
  n.jobs[0].next = 5;
  let b = step(n);
  assert.equal(b.status[p], 5);
  assert(!b.jobs[0].people.includes(p));
});
test("BKT, horloge civile, idempotence et sélection", () => {
  for (let ok of [true, false]) {
    let a = profile(),
      now = Date.UTC(2026, 11, 21);
    update(a, 0, "test", ok, 3, now);
    update(a, 1, "test", ok, 3, now);
    near(a.p[0], ok ? 0.699512 : 0.164746);
    assert.equal(a.history.length, 1);
    assert.notEqual(choose(a, now), 0);
    let date = a.memory[0].due.getTime();
    table(7).reduce((s, d) => step(s, [], d), create());
    assert.equal(a.memory[0].due.getTime(), date);
    assert.equal(choose(a, date), 0);
    update(a, 0, "review", true, 3, date);
    assert.equal(typeof a.history[1].recall, "number");
    let b = importProfile(JSON.parse(JSON.stringify(a)));
    assert.deepEqual(b.p, a.p);
    b.history.push(b.history[0]);
    assert.throws(() => importProfile(b));
  }
});
test("Fermeture logique, conseil reproductible et repli", () => {
  let s = observe(create("A"));
  assert.deepEqual(
    facts(s)[7].map((x) => x.id),
    ["R1", "R2"],
  );
  assert(!("seed" in s));
  assert(!("draws" in s));
  let a = advise(s, Infinity, 2, 2, 2);
  assert.deepEqual(a.a, advise(structuredClone(s), Infinity, 2, 2, 2).a);
  assert.deepEqual(advise(s, 0).a, expert(s));
  let other = step(step(s, [{ k: 0, i: 7 }]));
  assert.notDeepEqual(expert(s), expert(other));
});
test("Onze règles et fenêtre d’annonce", () => {
  let observed = new Set<string>();
  for (let m of ids) {
    let state = create(m);
    for (let t of [0, 2, 4, 8, 12]) {
      state.t = t;
      if (t === 12) {
        state.h[4] = 0.5;
        state.e[8] = 0.8;
        state.stock[5] = 0;
      }
      for (let r of facts(observe(state)).flat()) observed.add(r.id);
    }
  }
  for (let i = 1; i <= 11; i++) assert(observed.has("R" + i));
  let b = create("B");
  assert.equal(weather(observe(b), 6).temp, 28);
  b.t = 2;
  assert.equal(weather(observe(b), 6).temp, 40);
  let x = create("X");
  assert.equal(goals(x).length, 3);
  assert.equal(x.initial, 1500);
  assert.equal(x.waiting, 8);
  assert.equal(x.stock[5], 6);
  assert.equal(x.trash[7], 1800);
});
test("Difficultés et causalité du terrain", () => {
  for (let d = 0; d < 3; d++) {
    let s = create("A", d);
    assert.equal(s.initial, [1500, 1200, 1020][d]);
    near(weather(s, 4).rain[7], [20.4, 24, 27.6][d]);
    for (let m of ids) {
      let state = create(m, d);
      for (let draw of table(8)) state = step(state, [], draw);
      assert.equal(state.t, 48);
      assert.throws(() => step(state));
    }
  }
  let h = create("H");
  h.sat[0] = 1;
  let draw = central.slice();
  draw[9] = 0.1;
  let protectedState = structuredClone(h);
  protectedState.stable[0] = 0.65;
  assert.equal(step(h, [], draw).fallen[0], 1);
  assert.equal(step(protectedState, [], draw).fallen[0], 0);
});
test("Cascade X et répétition des perturbations", () => {
  let x = create("X"),
    r = JSON.parse(readFileSync("results/X7.json", "utf8"));
  for (let a of r.journal) {
    x = step(x, a, r.draws[x.t]);
    if (x.t == 11) {
      near(x.stock[5], 0.6);
      assert.equal(x.beds, 36);
    }
    if (x.t == 12) {
      near(x.q[5], 0.25);
      assert.equal(x.beds, 9);
    }
    if (x.t == 13) assert.equal(x.beds, 0);
    if (x.t == 15) assert.equal(x.beds, 36);
  }
});
test("Exhaustif, trois interventions, quatre tours", () => {
  let s = create("C");
  s.t = 44;
  s.curve = range(44).map(() => 1);
  let orders: Order[] = [
    { k: 6, i: 1 },
    { k: 7, i: 1 },
    { k: 0, i: 7 },
  ];
  let choices = [
    [],
    ...orders.map((x) => [x]),
    [orders[0], orders[1]],
    [orders[0], orders[2]],
    [orders[1], orders[2]],
  ];
  let best = [Infinity],
    leaves = 0;
  function visit(x: State) {
    if (x.t == 48) {
      let v = score(x, true);
      if (lex(v, best) < 0) best = v;
      leaves++;
      return;
    }
    for (let a of choices) if (compatible(x, a)) visit(step(x, a));
  }
  visit(s);
  let result = advise(s, Infinity, 1, Infinity, 4, choices);
  assert.equal(result.tree[3], leaves);
  assert.deepEqual(result.v, best);
  console.log(leaves, "feuilles");
});
test("Relectures, invariants et résultats archivés", () => {
  for (let name of [...ids]
    .flatMap((m) => [m + "7", m + "idle"])
    .concat(["Bv17", "Gv17"])
    .concat(
      range(5).flatMap((i) => ["resilia" + (101 + i), "greedy" + (101 + i)]),
    )) {
    let r = JSON.parse(readFileSync("results/" + name + ".json", "utf8")),
      s = create(r.m, 1, 0, r.variant);
    assert.deepEqual(r.draws, table(r.seed));
    for (let a of r.journal) {
      let old = structuredClone(s);
      let n = step(s, a, r.draws[s.t]);
      assert.deepEqual(old, s);
      s = n;
      let people = s.jobs.flatMap((x) => x.people);
      assert.equal(people.length, new Set(people).size);
      assert.equal(s.jobs.length, new Set(s.jobs.map((x) => x.v)).size);
      assert.equal(s.status.length, 4000);
      assert.equal(s.dead, s.status.filter((x) => x == 5).length);
      assert(s.w.every((x) => x >= 0));
      assert(s.trash.every((x) => x >= 0));
    }
    assert.equal(s.t, 48);
    assert.deepEqual(score(s), r.score);
    assert.deepEqual(s.curve, r.curve);
    if (r.rank) assert.equal(rank(s), r.rank);
  }
});
test("Planificateur : ordres légaux, répétable, sans accès à la graine", () => {
  for (let m of ["A", "D", "F", "H", "ACG", "X"]) {
    let s = observe(create(m)),
      copy = structuredClone(s),
      a = resilient(s),
      b = resilient(s);
    assert.deepEqual(s, copy);
    assert(compatible(s, a.a));
    assert.deepEqual(a.a, b.a);
    assert.deepEqual(a.v, b.v);
    assert(!("seed" in s) && !("draws" in s));
  }
  assert(HORIZON > 12, "L’horizon doit dépasser le délai de décès");
});
test("Planificateur : repli si le temps est écoulé", () => {
  let r = rollout(observe(create("H")), 0);
  assert.equal(r.count, 1);
  assert(compatible(create("H"), r.a));
});
test("Planificateur : D et H gagnées, là où l’horizon court échouait", () => {
  for (let m of ["D", "H"]) {
    let s = create(m);
    for (let d of table(11)) s = step(s, rollout(observe(s), Infinity, 1).a, d);
    assert.equal(s.dead, 0);
    assert.notEqual(rank(s), "D");
  }
});
console.log(count, "groupes validés");
