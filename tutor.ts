import {
  fsrs,
  createEmptyCard,
  Rating,
  Card,
  generatorParameters,
} from "ts-fsrs";
export const params = generatorParameters({
    request_retention: 0.9,
    enable_fuzz: false,
  }),
  scheduler = fsrs(params);
export const cards = [
  [
    "A1",
    "Deux interventions successives de 2 et 3 tours. Durée totale ?",
    "5",
    "Additionner les durées. 2 + 3 = 5 tours.",
  ],
  [
    "A2",
    "Fermeture au début du tour 6. Dernier départ pour 3 tours de trajet ?",
    "3",
    "Les tours 3, 4 et 5 sont disponibles.",
  ],
  [
    "P1",
    "Deux missions de 2 tours, délais de 3 et 6 tours. Quel délai traiter en premier ?",
    "3",
    "Une deuxième intervention se termine après 4 tours.",
  ],
  [
    "P2",
    "7 tours disponibles, 5 nécessaires. Quelle marge ?",
    "2",
    "La marge vaut 7 − 5.",
  ],
  [
    "R1",
    "Combien de rotations de 25 places pour 61 personnes ?",
    "3",
    "Deux voyages laissent 11 personnes.",
  ],
  [
    "R2",
    "Combien de missions à 35 crédits pour 120 crédits ?",
    "3",
    "Trois coûtent 105 et quatre coûtent 140.",
  ],
  [
    "C1",
    "Drainage 8 mm, obstruction 75 %, pleine alimentation. Combien de mm retirables ?",
    "2",
    "8 × 0,25 = 2 mm.",
  ],
  [
    "C2",
    "Quel service diminue directement si la station perd son alimentation ?",
    "Production d’eau",
    "La puissance alimente la station, qui remplit les stocks.",
    "Capacité du bus",
    "Combustible",
    "Pente",
    "Budget",
  ],
  [
    "U1",
    "Deux isolements sur huit simulations. Fréquence en % ?",
    "25",
    "2 ÷ 8 = 0,25.",
  ],
  [
    "U2",
    "Après une évacuation prudente, aucun glissement. Que conclure ?",
    "Une réalisation ne suffit pas",
    "Il faut comparer plusieurs futurs possibles.",
    "Décision forcément mauvaise",
    "Risque initial nul",
    "Modèle parfait",
    "Prochain glissement certain",
  ],
];
export const skills = [
  "Anticiper",
  "Prioriser",
  "Allouer",
  "Relier les réseaux",
  "Incertitude",
];
export function profile() {
  return {
    version: 1,
    library: "5.4.2",
    params,
    unavailable: false,
    p: skills.map(() => 0.3),
    n: skills.map(() => 0),
    memory: {} as Record<number, Card>,
    history: [] as {
      id: string;
      index: number;
      prediction: number;
      ok: boolean;
      time: number;
      review: unknown;
      recall?: number;
      grade: number;
    }[],
  };
}
export type Profile = ReturnType<typeof profile>;
export function choose(p: Profile, now = Date.now()) {
  let due = (i: number) => new Date(p.memory[i]?.due).getTime(),
    k = (i: number) => i >> 1;
  return cards
    .map((_, i) => i)
    .filter((i) => !p.memory[i] || due(i) <= now)
    .sort(
      (a, b) =>
        +!!p.memory[b] - +!!p.memory[a] ||
        p.p[k(a)] - p.p[k(b)] ||
        (p.memory[a] ? due(a) - due(b) : p.n[k(a)] - p.n[k(b)]) ||
        a - b,
    )[0];
}
export function update(
  p: Profile,
  index: number,
  id: string,
  ok: boolean,
  grade: 2 | 3 | 4 = 3,
  time = Date.now(),
) {
  if (
    p.history.some((h) => h.id == id) ||
    (p.memory[index] && new Date(p.memory[index].due).getTime() > time)
  )
    return;
  let k = index >> 1,
    x = p.p[k],
    prediction = 0.2 + 0.7 * x,
    posterior = ok ? (0.9 * x) / prediction : (0.1 * x) / (1 - prediction);
  let review, recall;
  try {
    if (p.memory[index])
      recall = scheduler.get_retrievability(
        p.memory[index],
        new Date(time),
        false,
      );
    let result = scheduler.next(
      p.memory[index] ?? createEmptyCard(new Date(time)),
      new Date(time),
      ok ? grade : Rating.Again,
    );
    p.memory[index] = result.card;
    review = result.log;
    p.unavailable = false;
  } catch {
    p.unavailable = true;
  }
  p.p[k] = 0.12 + 0.88 * posterior;
  p.n[k]++;
  p.history.push({ id, index, prediction, ok, time, review, recall, grade });
}
export function store<T>(key: string, data?: T): Promise<T> {
  return new Promise((resolve, reject) => {
    let req = indexedDB.open("resilia", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("local");
    req.onerror = () => reject(req.error);
    req.onsuccess = () => {
      let db = req.result,
        tx = db.transaction("local", data ? "readwrite" : "readonly"),
        obj = tx.objectStore("local"),
        r = data ? obj.put(data, key) : obj.get(key);
      tx.oncomplete = () => {
        db.close();
        resolve(data ?? r.result);
      };
      tx.onabort = () => reject(tx.error);
    };
  });
}

export const exercises = [
  [
    "Départ → trajet → service",
    "Une intervention exige 4 tours de trajet puis 2 de service. Durée totale ?",
    "4 + 2 = 6 tours.",
  ],
  [
    "Délai − durée → marge",
    "Une route ferme dans 8 tours. Le trajet dure 5 tours. Quelle marge reste-t-il ?",
    "8 − 5 = 3 tours.",
  ],
  [
    "Personnes ÷ places → arrondi supérieur",
    "Combien de rotations de 20 places pour 45 personnes ?",
    "Deux rotations transportent 40 personnes. Il en faut trois.",
  ],
  [
    "Obstruction → débit → eau évacuée",
    "Avec 10 mm nominaux et 60 % d’obstruction, quel débit à pleine puissance ?",
    "10 × 0,40 = 4 mm par tour.",
  ],
  [
    "Cas observés ÷ simulations → fréquence",
    "Trois isolements sur 12 futurs. Quelle fréquence ?",
    "3 / 12 = 25 %.",
  ],
];
export function importProfile(x: Profile) {
  if (x.version != 1 || !Array.isArray(x.history) || x.library != "5.4.2")
    throw Error("Version");
  let a = profile();
  for (let h of x.history) {
    if (
      !Number.isInteger(h.index) ||
      !cards[h.index] ||
      typeof h.ok != "boolean" ||
      !Number.isFinite(new Date(h.time).getTime()) ||
      typeof h.id != "string" ||
      !h.id
    )
      throw Error("Essai invalide");
    let grade = h.grade ?? (h.review as { rating: number })?.rating;
    if (h.ok && ![2, 3, 4].includes(grade)) throw Error("Note");
    update(a, h.index, h.id, h.ok, (h.ok ? grade : 3) as 2 | 3 | 4, h.time);
  }
  if (a.history.length != x.history.length) throw Error("Essais incohérents");
  return a;
}
