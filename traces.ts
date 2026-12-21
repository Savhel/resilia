import {
  create,
  ids,
  Order,
  validate,
  step,
  goals,
  score,
  table,
  rank,
} from "./engine";
import { writeFileSync } from "node:fs";

for (let m of ids)
  for (let run of "BG".includes(m) ? [0, 1, 2] : [0, 1]) {
    let active = run > 0,
      variant = run == 2;
    let s = create(m, 1, 0, variant),
      journal: Order[][] = [],
      draws = table(7),
      cascade = [];
    for (let t = 0; t < 48; t++) {
      let a: Order[] = [];
      function add(k: number, i: number, j?: number, v?: number) {
        let o = { k, i, j, v };
        try {
          validate(s, [...a, o]);
          a.push(o);
        } catch {}
      }
      if (active)
        switch (m) {
          case "X": {
            let schedule = [
              [0, 61, 67],
              [1, 26, 64],
              [2, 27, 84],
              [3, 26, 16],
              [4, 17, 104],
              [6, 18],
              [7, 100],
              [8, 67, 84],
              [9, 17, 16],
              [10, 64, 87],
              [11, 18],
              [13, 61, 101],
              [14, 17],
              [15, 16],
              [16, 18],
              [17, 81],
              [19, 16, 17],
              [21, 18],
              [23, 16],
              [24, 17],
              [26, 18],
            ];
            for (let code of schedule.find((x) => x[0] == t)?.slice(1) ?? [])
              add(
                Math.floor(code / 10),
                code % 10,
                code < 30 && code >= 20 ? 3 : undefined,
              );
            break;
          }
          case "A":
            if (t < 5) add(2, t % 2 ? 7 : 6, 3);
            if (t >= 3 && t < 38) {
              for (let i of [6, 7, 8].sort(
                (a, b) =>
                  s.w[100 + 192 * Math.floor(b / 3) + 8 * (b % 3)] -
                  s.w[100 + 192 * Math.floor(a / 3) + 8 * (a % 3)],
              ))
                add(1, i);
            }

            if (t < 3) {
              add(0, 7);
              add(0, 6);
            }
            break;
          case "B":
            if (t >= 6 && t < 34) {
              for (let i of [1, 2, 0, 3, 6, 7, 4, 5, 8]) add(5, i);
              if (t >= 11) add(4, 1);
            }
            break;
          case "C":
            for (let i of [1, 4, 7].sort((a, b) => s.trash[b] - s.trash[a]))
              if (s.trash[i] > 790) add(6, i);
            if (t < 26) add(7, 1);
            break;
          case "D":
            for (let i of [4, 7, 1]) add(8, i);
            break;
          case "E":
            if (t < 20) {
              add(9, 1, 4);
              add(9, 4, 5);
            }
            if (t >= 12 && t <= 28) add(9, 7, 4);
            break;
          case "F":
            if ([0, 3, 8, 14].includes(t)) add(10, t < 8 ? 4 : t == 8 ? 0 : 7);
            break;
          case "G":
            if (t == 0) add(12, 8);
            if (t == 6) add(12, 4);
            add(11, 7);
            add(11, 4);
            break;
          case "H":
            if (t < 3) {
              add(13, 0);
              add(13, 2);
            } else {
              add(1, 0);
              add(1, 2);
            }
            break;
        }
      journal.push(a);
      s = step(s, a, draws[t]);
      if (m == "X")
        cascade.push([
          s.t,
          s.obs[7],
          s.rain[7],
          s.w[492],
          s.e[8],
          s.stock[5],
          s.q[5],
          s.beds,
          s.dead,
        ]);
    }
    let result = {
      version: 1,
      variant,
      m,
      seed: 7,
      difficulty: 1,
      active,
      journal,
      draws,
      goals: goals(s),
      rank: rank(s),
      score: score(s),
      curve: s.curve,
      cascade,
    };
    writeFileSync(
      "results/" + m + (variant ? "v17" : active ? "7" : "idle") + ".json",
      JSON.stringify(result),
    );
    console.log(
      m,
      active,
      rank(s),
      s.dead,
      goals(s).map((x) => x[1]),
    );
  }
