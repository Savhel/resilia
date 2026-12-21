import {icon,actions,places,icons} from "./art"
import {
  cancel,
  origin,clog,wasteBoost,area,
  cap,
  from,
  C,
  ids,
  State,
  Order,
  create,
  observe,
  table,
  step,
  validate,
  plan,
  node,
  zone,
  range,
  sum,
  goals,
  ri,
  rank,
  score,
  weather,
  drain,
  fleet,
  line,
  roads,
} from "./engine";
import { resilient } from "./cascade";
import { greedy, options, advise, describe, expert, lex, label } from "./ai";
import { city } from "./map";
import { scene3d } from "./scene3d";
import {
  exercises,
  importProfile,
  cards,
  skills,
  profile,
  Profile,
  choose,
  update,
  store,
} from "./tutor";
const el = (id: string) => document.getElementById(id)!,
  val = (id: string) => (el(id) as HTMLInputElement).value,
  aside = document.querySelector("aside")!,
  foot = document.querySelector("footer")!,
  modal = document.querySelector("dialog")!,
  canvas = document.querySelector("canvas")!;
const click = (id: string, f: () => void) => {
    el(id).onclick = f;
  },
  btn = (id: string, name: string, cls = "") =>
    '<button id="' + id + '" class="' + cls + '">' + name + "</button>",
  notice = (x: string) => (el("notice").textContent = x);
const hour = (t: number) =>
    String(6 + Math.floor(t / 4)).padStart(2, "0") +
    " h " +
    String((t % 4) * 15).padStart(2, "0"),
  fmt = (x: number) => +x.toFixed(2),
  bars = (s: State, c = "") =>
    '<div class="bars ' +
    c +
    '">' +
    s.curve
      .map(
        (q) =>
          '<i title="' +
          fmt(q * 100) +
          '" style="height:' +
          100 * q +
          '%"></i>',
      )
      .join("") +
    "</div>";
let vehicle = -1;
let s = create(),
  seed = 7,
  draws = table(seed),
  p = node(7),
  grid = false,
  path: number[] = [],
  playing = false,
  sound = false,
  speed = 1,
  timer = 0,
  mode = "Mission",
  draft: Order[] = [],
  journal: Order[][] = [],
  logs: string[] = [],
  id = 0,
  answer: ReturnType<typeof advise> | undefined,
  worker: Worker,
  student = profile(),
  initialBudget = 0;
let cancellations: Record<number, number[]> = {};
let snapshots = new Map<number, State>(),
  choices: (Order[] | null)[] = [];
function tool(id:string, glyph:keyof typeof icons, title:string){
const b=el(id);b.title=title;b.setAttribute('aria-label',title);b.innerHTML=icon(glyph)
}
el('brand').innerHTML=icon('ShieldCheck')+'RESILIA'
tool('home','House','Accueil');tool('help','BookOpen','Guide de jeu');tool('sound','VolumeX','Activer le son')
tool('grid','Grid3x3','Quadrillage');tool('plus','Plus','Zoom avant');tool('minus','Minus','Zoom arrière');tool('reset','LocateFixed','Recentrer')
el('layer').insertAdjacentHTML('beforebegin',icon('Layers'))
el('intro').innerHTML='<div class="kicker">'+icon('Radio')+' CAMEROUN &nbsp; / &nbsp; STRATÉGIE URBAINE</div><h1>RESILIA</h1><h2>Douze heures pour<br>protéger la ville.</h2><div class="brief">'+icon('Users')+'4 000 habitants <i></i>'+icon('Clock3')+'48 tours <i></i>'+icon('Route')+'2 ordres par tour</div>'
const pickCell = (x: number) => {
  p = x;
  vehicle = -1;
  path = [];
  if (playing) panel();
};
// Sans accélération graphique, ou avec ?2d dans l'adresse, l'ancienne carte illustrée prend le relais.
function openMap() {
  const fast = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  const gpu = fast?.getExtension("WEBGL_debug_renderer_info");
  const software = gpu && /swiftshader|llvmpipe|software/i.test(fast!.getParameter(gpu.UNMASKED_RENDERER_WEBGL));
  if (!fast || (software && !location.search.includes("3d")) || location.search.includes("2d")) return city(canvas, pickCell);
  fast.getExtension("WEBGL_lose_context")?.loseContext();
  try {
    return scene3d(canvas, pickCell);
  } catch (error) {
    console.info("Vue 3D indisponible, carte 2D utilisée", error);
    const flat = canvas.cloneNode() as HTMLCanvasElement;
    canvas.replaceWith(flat);
    return city(flat, pickCell);
  }
}
const map = openMap();
setInterval(() => map.draw(s, p, val("layer"), path, grid), 50);
click("grid", () => {grid=!grid;el("grid").classList.toggle("active",grid)});
click("reset", () => map.scale(1));
click("plus", () => map.scale(1.3));
click("minus", () => map.scale(0.8));
click("sound", () => {
  sound = !sound;
  tool("sound",sound?"Volume2":"VolumeX",sound?"Couper le son":"Activer le son")
  beep();
});
function beep() {
  if (sound) {
    let a = new AudioContext(),
      o = a.createOscillator(),
      v = a.createGain();
    v.gain.value = 0.04;
    o.connect(v).connect(a.destination);
    o.start();
    o.stop(a.currentTime + 0.12);
    o.onended = () => a.close();
  }
}
function pause() {
  clearInterval(timer);
  timer = 0;
  if (el("auto")) el("auto").textContent = "Lecture";
}
function dialog(html: string) {
  pause();
  modal.innerHTML = html + "<hr>" + btn("back", "Fermer");
  click("back", () => modal.close());
  if (!modal.open) modal.showModal();
}
click("help", () =>
  dialog(
    "<h2>Diriger les secours</h2><p>Choisissez un quartier sur la carte. Survolez un ordre pour voir son trajet et sa durée. Cliquez pour le préparer. Cliquez sur son emplacement en bas pour le retirer.</p><p>Validez zéro à deux ordres par quart d’heure. Le bleu indique l’eau, les tirets rouges une route fermée. Surveillez les réservations et les délais avant d’envoyer les secours.</p><p>Flèches pour explorer, molette pour zoomer, glisser pour déplacer. Entrée valide, Espace suspend la lecture et Échap annule la préparation.</p>",
  ),
);
function save() {
  return {
    version: 1,
    variant: s.variant,
    m: s.m,
    difficulty: s.difficulty,
    initialBudget,
    mode,
    seed,
    cancellations,
    journal,
    choices,
    draws,
    logs,
    snapshots,
    curve: s.curve,
    score: score(s),
  };
}
let saved: ReturnType<typeof save> | undefined;
function download(data: unknown, name: string) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data)], { type: "application/json" }),
  );
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function restore(t: number) {
  let n = Math.floor(t / 8) * 8,
    x = snapshots.get(n)!;
  for (; n < t; n++) {
    x = step(x, journal[n], draws[n]);
    for (let v of cancellations[n + 1] ?? []) x = cancel(x, v);
  }
  return x;
}
const goalsText = () =>
  goals(s)
    .map(
      ([name, x, y, min]) =>
        "<div>" +
        name +
        " <em>" +
        fmt(x) +
        " " +
        (min ? "≥" : "≤") +
        " " +
        y +
        "</em></div>",
    )
    .join("") +
  "Décès " +
  s.dead +
  " ≤ 40";
function home() {
  document.body.className="welcome"
  el("objectives").innerHTML="";el("weather").innerHTML=""
  aside.scrollTop=0
  pause();
  worker?.terminate();
  playing = false;
  id++;
  s = create();
  p = node(7);
  map.scale(1);
  path = [];
  draft = [];
  (el("layer") as HTMLSelectElement).value = "Ville";
  el("metrics").innerHTML = "";
  notice("06 h 00 · Marché sélectionné · Pluies dès 07 h 00");
  aside.innerHTML =
    '<div class="tag">'+icon("Radio")+' SALLE DE CRISE</div><h2>Votre mission</h2><label for="mission">Scénario</label><select id="mission">' +
    C.missions
      .map(
        (x, i) =>
          '<option value="' + ids[i] + '">' + ids[i] + " · " + x + "</option>",
      )
      .join("") +
    '<option value="ACG">Cascades · Déchets, feu et crue</option></select><label id="variantBox" hidden><input type="checkbox" checked style="width:auto" id="variant"> Variante v1 · B à 36 °C ou G à l’est du marché</label><label>Mode</label><select id="mode">' +
    ["Mission", "Académie", "Défi", "Bac à sable", "Démo STI"]
      .map((x) => "<option>" + x + "</option>")
      .join("") +
    '</select><label>Difficulté</label><select id="difficulty"><option>Facile</option><option selected>Standard</option><option>Expert</option></select><div id="sandbox" hidden><label>Épisodes A à H combinés</label><input id="mix" value="AF" maxlength="8"><label>Crédits</label><input type="number" id="money" value="1500"></div><hr>' +
    btn("start", "Prendre le commandement"+icon("ArrowRight"), "wide primary") +
    (saved
      ? btn(
          "resume",
          "Reprendre · " + saved.m + " · " + hour(saved.journal.length),
          "wide",
        )
      : "") +
    btn("demo", icon("Play")+"Démo jury · Effet domino", "wide")+btn("chainDemo",icon("Flame")+"Démo 3D · Déchets, feu et crue","wide");
  foot.innerHTML =
    "<b>06 h 00 — 18 h 00</b> · 48 tours de 15 minutes · Simulation fictive inspirée du Cameroun";
  el("mission").onchange = () => {
    el("variantBox").hidden = !"BG".includes(val("mission"));
  };
  el("mode").onchange = () =>
    (el("sandbox").hidden = val("mode") != "Bac à sable");
  click("start", () => {
    let sandbox = val("mode") == "Bac à sable",
      m = sandbox ? val("mix").toUpperCase() : val("mission");
    if (
      sandbox &&
      (!/^[A-H]+$/.test(m) ||
        +val("money") < 1 ||
        !Number.isInteger(+val("money")))
    )
      return notice("Choisir les lettres A à H et un budget entier positif.");
    start(
      m,
      (el("difficulty") as HTMLSelectElement).selectedIndex,
      val("mode"),
      7,
      sandbox ? +val("money") : 0,
      0,
      !sandbox &&
        "BG".includes(m) &&
        (el("variant") as HTMLInputElement).checked,
    );
  });
  if (saved)
    click("resume", () => {
      let r = saved!;
      ({
        mode,
        seed,
        cancellations = {},
        draws,
        journal,
        logs,
        choices,
        snapshots,
        initialBudget,
      } = structuredClone(r));
      s = restore(journal.length);
      vehicle = -1;
      if (mode == "Académie") student = real;
      if (mode == "Démo STI") student = profile();
      playing = true;
      render();
    });
  click("chainDemo",()=>start("ACG",1,"Mission",7))
  click("demo", () => start("X", 1, "Mission", 7, 0, 4));
}
click("home", home);
function start(
  m: string,
  d: number,
  kind: string,
  n: number,
  budget = 0,
  skip = 0,
  variant = false,
) {
  vehicle = -1;
  mode = kind;
  seed = n;
  draws = table(seed);
  initialBudget = budget;
  s = create(m, d, budget, variant);
  journal = [];
  cancellations = {};
  logs = [];
  choices = [];
  snapshots = new Map([[0, s]]);
  p = node(m == "H" ? 0 : m == "D" ? 4 : 7);
  playing = true;
  draft = [];
  path = [];
  for (let t = 0; t < skip; t++) {
    let a: Order[] =
      t == 0
        ? [
            { k: 8, i: 4 },
            { k: 0, i: 7 },
          ]
        : t == 1
          ? [{ k: 2, i: 6, j: 3 }]
          : [];
    journal.push(a);
    choices.push(null);
    s = step(s, a, draws[t]);
    logs.push(hour(t) + " " + describe(a));
  }
  render();
  if (skip) {
    saved = structuredClone(save());
    store("game", saved).catch(() => notice("Sauvegarde indisponible"));
  }
  if (kind == "Démo STI") {
    student = profile();
    update(student, 0, "ancien", true, 3, Date.now() - 86400000 * 100);
    quiz();
  } else if (kind == "Académie") {
    student = real;
    quiz();
  }
}
function render() {
  document.body.className=s.t==48?"finished":"playing"
  if(!s.t||s.t==48)aside.scrollTop=0
  answer = undefined;
  worker?.terminate();
  id++;
  let exposed = origin.reduce(
    (n, i, p) => n + Number(s.risk[i] > 0 && s.status[p] <= 1),
    0,
  );
  const stat=(glyph:keyof typeof icons,name:string,value:string,color:string)=>'<div class="stat" style="--tone:'+color+'">'+icon(glyph)+'<div><small>'+name+'</small><b>'+value+'</b></div></div>'
  el('metrics').innerHTML=stat('Clock3','Tour '+s.t+' / 48',hour(s.t),'#d1e3f6')+stat('Wallet','Budget',s.budget+' cr','#ffbe60')+stat('Users','Exposés',exposed+' <small>· '+s.waiting+' en attente</small>','#ff9768')+stat('HeartPulse','Décès',s.dead+' <small>/ 40</small>','#ff747d')+stat('Activity','Résilience',fmt(ri(s)*100)+' %','#4ee6c2')
  el('objectives').innerHTML=icon('Target')+'<div><b>Mission '+s.m+' · '+(s.m=='ACG'?'Cascades v1':C.missions[ids.indexOf(s.m)]??'Sur mesure')+'</b><small>'+goals(s).map(([label,x,target,min])=>label+' '+fmt(x)+' '+(min?'≥':'≤')+' '+target).join(' &nbsp; · &nbsp; ')+'</small></div>'
  el('weather').innerHTML=icon('CloudRain')+'<b>'+s.temp+' °C</b>'
  if (s.t == 48) {
    pause();
    playing = false;
    aside.innerHTML =
      '<div class="tag">BILAN · 18 H 00</div><h1>' +
      (mode == "Bac à sable"
        ? "Simulation"
        : rank(s) == "D"
          ? "Mission échouée"
          : "Victoire · " + rank(s)) +
      "</h1>" +
      goalsText() +
      bars(s) +
      "<p>" +
      s.totalWait +
      " personnes-tours d’attente · " +
      (s.initial - s.budget) +
      " crédits engagés</p>" +
      btn("what", "Et si ?", "wide") +
      btn("again", "Rejouer à l’identique", "wide primary") +
      btn("new", "Nouvelle graine", "wide") +
      btn("export", "Exporter la relecture", "wide");
    click("again", () =>
      start(s.m, s.difficulty, mode, seed, initialBudget, 0, s.variant),
    );
    click("new", () =>
      start(
        s.m,
        s.difficulty,
        "Mission",
        crypto.getRandomValues(new Uint32Array(1))[0],
        initialBudget,
        0,
        s.variant,
      ),
    );
    click("export", () => download(save(), "resilia"));
    click("what", compare);
    foot.innerHTML = btn("history", "Chronologie") + "Graine " + seed;
    click("history", historyView);
    if (mode == "Défi") {
      let baseline = create(s.m, s.difficulty, 0, s.variant);
      for (let draw of draws)
        baseline = step(baseline, greedy(observe(baseline)), draw);
      let verdict = lex(score(s), score(baseline));
      aside.insertAdjacentHTML(
        "beforeend",
        "<h3>Défi · " +
          (verdict < 0
            ? "Vous gagnez"
            : verdict > 0
              ? "Avantage au glouton"
              : "Égalité") +
          "</h3><p>Glouton · " +
          baseline.dead +
          " décès · RI " +
          fmt(ri(baseline) * 100) +
          "</p>",
      );
    }
    notice("Fin des opérations · " + s.dead + " décès");
    return;
  }
  panel();
  controls();
  notice(
    bulletin().join(" / ") ||
      logs.at(-1) ||
      "Choisissez une intervention ou validez pour attendre.",
  );
  worker = new Worker(new URL("./worker.ts", import.meta.url), {
    type: "module",
  });
  worker.onmessage = (e) => {
    if (e.data.id == id) {
      answer = e.data.result;
      updateAdvice();
    }
  };
  worker.onerror = (e) => {
    console.warn(e.message, e.lineno);
    answer = resilient(observe(s), 100);
    updateAdvice();
  };
  worker.postMessage({ id, s: observe(s) });
}
const effects = [
  "−65 points d’obstruction",
  "−25 mm durant 4 tours",
  "Transport au refuge",
  "Servi en premier",
  "100 kW · 6 tours",
  "Réduit le stress · 6 tours",
  "Jusqu’à 1 000 kg",
  "90 % recyclés · 6 tours",
  "Vers l’hôpital",
  "Capacité doublée",
  "Jusqu’à 12 m³",
  "−0,65 de feu avec 3 m³",
  "Retire le combustible périphérique",
  "Protection permanente",
  "Retire les débris",
  "+40 points d’intégrité",
];
function bulletin() {
  let notes: string[] = [];
  let time = s.t;
  if (s.events.includes("D"))
    for (let t of [8, 16])
      if (t >= time && t <= time + 4)
        notes.push(hour(t) + " · 6 urgences à " + C.names[t == 8 ? 7 : 1]);
  if (s.events.includes("G") && time >= 5 && time <= 9)
    notes.push("08 h 15 · foyer au Centre");
  for (let t = time; t <= Math.min(47, time + 4); t++) {
    let w = weather(s, t),
      before = t > time ? weather(s, t - 1) : undefined;
    if (w.cut && !before?.cut)
      notes.push(hour(t) + " · conduite Rive–Santé coupée");
    if (w.power < 650 && w.power != before?.power)
      notes.push(hour(t) + " · centrale " + w.power + " kW");
    if (w.temp >= 35 && w.temp != before?.temp)
      notes.push(hour(t) + " · " + w.temp + " °C");
    if (w.rain.some(Boolean) && !before?.rain.some(Boolean))
      notes.push(
        hour(t) +
          " · pluie sur " +
          w.rain.flatMap((r, i) => (r ? [C.names[i]] : [])).join(", "),
      );
  }
  return notes;
}
function whyWinner(a:ReturnType<typeof advise>){
if(!a.v||!a.other)return "Aucune autre combinaison évaluée."
const j=a.v.findIndex((x,i)=>x!==a.other![i])
if(j<0)return "Projections identiques. Départage par ordre des candidats."
let units=["décès","déficit des objectifs","personnes-tours d’attente","perte de services","dommages","crédits dépensés"]
let better=a.v[j],other=a.other[j]
let digits=Math.abs(other-better)<.01?6:2
return "Critère décisif · "+units[j]+" · "+Number(better.toFixed(digits))+" contre "+Number(other.toFixed(digits))+"."
}
function causalView(i:number){
let d=drain(s,i),mass=s.trash[i],obstruction=s.obs[i],increase=clog(mass),fire=wasteBoost(s,i)
let flood=area[i].filter(p=>s.w[p]>=100).length,burning=area[i].filter(p=>s.fire[p]>0).length
let after=Math.min(1,obstruction+increase),next=C.drain[i]*(1-after)*(.5+.5*s.e[8])
dialog('<div class="tag">CHAÎNE CAUSALE · '+C.names[i]+'</div><h2>Où va l’eau ?</h2><div class="causes"><b>'+fmt(mass)+' kg en rue</b><p>Au-delà de 700 kg, les déchets augmentent l’obstruction. À masse constante, ils ajoutent '+fmt(100*increase)+' points par tour avant plafonnement.</p><b>Obstruction '+fmt(100*obstruction)+' % → '+fmt(100*after)+' %</b><p>À alimentation constante, le drainage potentiel passe de '+fmt(d)+' à '+fmt(next)+' mm par tour. Un curage retire jusqu’à 65 points d’obstruction.</p><b>'+flood+' cellules à 100 mm ou plus</b><p>Les traits clairs indiquent le sens du plus grand transfert d’eau mesuré. À 250 mm sur un axe, la circulation s’arrête.</p><b>'+burning+' cellules en feu</b><p>'+(s.m==='ACG'?'Cascades v1 · La surcharge de déchets augmente la croissance et la transmission du feu de '+fmt(fire*100)+' % sur les cellules combustibles. Le vent propage le feu vers l’est. La pluie atténue les flammes.':'Dans ce scénario, le feu dépend du combustible, des voisins, du vent et de la pluie. Choisissez « Déchets · feu · crue » pour étudier la surcharge combustible.')+'</p></div>')
}
function updateAdvice(){
if(!answer||!el('advisor'))return
el('advice').textContent='Pourquoi ce conseil ?'
const reason=answer.reasons[0]??answer.alerts[0]
el('suggestion').textContent=describe(answer.a)
el('evidence').textContent=answer.other?whyWinner(answer):reason?C.names[reason.i]+' · '+reason.why:answer.count+' simulations · profondeur '+answer.done
el('prepare').hidden=false
}
function panel() {
  let i = zone(p),
    exposed = origin.reduce(
      (n, x, id) => n + Number(i == x && !s.status[id]),
      0,
    ),
    list = options(i),
    w = range(5).map((d) => weather(s, s.t + d)),
    rain = w.findIndex((x) => x.rain[i] > 0);
  aside.innerHTML =
    '<article id="advisor"><div class="tag">'+icon('BrainCircuit')+' CONSEILLER IA</div><b id="suggestion">Calcul en cours…</b><small id="evidence"></small><div class="row">'+btn('prepare','Préparer')+btn('what',icon('Split')+'Et si ?')+'</div>'+btn('advice','Conseil en calcul…','wide')+'</article>'+
    '<div class="sector"><div class="tag">'+mode+' · SECTEUR '+i+(s.variant?' · V1':'')+'</div><h2>'+icon(places[i])+C.names[i]+btn("history",icon("History")+"Journal")+'</h2>'+
    '<div class="readings"><div><small>Habitants</small><b>'+C.pop[i]+'</b></div><div><small>Obstruction</small><b style="color:'+(s.obs[i]>=.6?'#ff995e':'#63ebcb')+'">'+Math.round(s.obs[i]*100)+' %</b></div><div><small>Eau</small><b>'+fmt(s.w[p])+' mm</b></div></div>'+
    '<small class="forecast">'+icon("CloudRain")+(rain<0?"Pluie nulle à 1 h":w[rain].rain[i]+" mm dès "+hour(s.t+rain))+' · Drainage '+fmt(drain(s,i))+' mm</small></div>'+
    btn("causes",icon("Recycle")+Math.round(s.trash[i])+" kg &nbsp; → &nbsp; "+Math.round(s.obs[i]*100)+" % bouché"+(s.m==="ACG"?" · feu +"+fmt(wasteBoost(s,i)*100)+" %":"")+icon("ChevronRight"),"wide")+
    '<details><summary>Données du quartier</summary>'+exposed+' indemnes sur place · '+C.help[i]+' assistés au départ · '+fmt(s.trash[i])+' kg en rue<br>Cellule '+
    (p % 24) +
    ", " +
    Math.floor(p / 24) +
    " · " +
    fmt(s.w[p]) +
    " mm · Feu " +
    fmt(s.fire[p]) +
    " · Débris " +
    s.debris[p] +
    " · Axes " +
    roads
      .filter((e) => line[e].includes(p))
      .map((e) => Math.floor(e / 10) + "→" + (e % 10))
      .join(", ") +
    "<br>Eau " +
    fmt(s.stock[i]) +
    " m³ · Énergie " +
    fmt(100 * s.e[i]) +
    " % · " +
    s.beds +
    " lits actifs · Saturation " +
    fmt(s.sat[i]) +
    "</details>" +
    (["Académie", "Démo STI"].includes(mode)
      ? btn("profile", "Progression", "wide")
      : "") +
    '<h3>Interventions</h3><select id="vehicle" aria-label="Véhicule"><option value="-1">Moyen libre le plus rapide</option>' +
    fleet
      .map(
        (name, v) =>
          '<option value="' +
          v +
          '" ' +
          (vehicle == v ? "selected" : "") +
          ">" +
          name +
          " " +
          (v + 1) +
          " · " +
          C.names[s.pos[v]] +
          "</option>",
      )
      .join("") +
    '</select><div id="orders"></div><details><summary>Indisponibles</summary><div id="blocked"></div></details><h3>Moyens engagés</h3>' +
    s.jobs
      .map(
        (x) =>
          fleet[x.v] +
          " " +
          (x.v + 1) +
          " · " +
          label(x.o) +
          " " +
          (x.blocked ? "bloqué" : "") +
          (x.blocked && !x.load
            ? btn("cancel" + x.v, "Annuler sans remboursement")
            : "") +
          "<br>",
      )
      .join("");
  click('causes',()=>causalView(i))
  el('prepare').hidden=true
  click('prepare',()=>{if(answer){draft=answer.a.slice();vehicle=-1;controls();panel()}})
  updateAdvice()
  for (let x of s.jobs)
    if (x.blocked && !x.load)
      click("cancel" + x.v, () => {
        s = cancel(s, x.v);
        (cancellations[s.t] ??= []).push(x.v);
        if (s.t % 8 == 0) snapshots.set(s.t, s);
        logs.push(hour(s.t) + " · Annulation " + label(x.o));
        draft = [];
        render();
        saved = structuredClone(save());
        store("game", saved).catch(() => notice("Sauvegarde indisponible"));
      });
  aside.insertAdjacentHTML(
    "beforeend",
    "<details><summary>Capacités et délais</summary>École " +
      s.refuge[3] +
      "/240 · Collines " +
      s.refuge[0] +
      "/240 · Hôpital " +
      s.beds +
      " lits actifs<br>" +
      s.jobs
        .filter((j) => j.people.length)
        .map(
          (j) =>
            fleet[j.v] +
            " " +
            (j.v + 1) +
            " · " +
            j.people.length +
            " places réservées vers " +
            C.names[j.end],
        )
        .join("<br>") +
      "</details>",
  );
  let axes = roads.filter((e) => line[e].includes(p));
  if (axes.length) {
    let block = document.createElement("details");
    block.innerHTML =
      "<summary>Tronçons · " +
      axes.length +
      " directions</summary>" +
      axes
        .map(
          (e) =>
            "<p>" +
            C.names[from(e)] +
            " → " +
            C.names[e % 10] +
            " · file " +
            s.queue[e] +
            " · capacité " +
            cap(s, e) +
            "</p>" +
            btn("axis" + e, "Corridor · 10 cr"),
        )
        .join("");
    aside.querySelector("details")!.after(block);
    for (let e of axes) {
      let o = { k: 9, i: from(e), j: e % 10 },
        b = el("axis" + e) as HTMLButtonElement;
      try {
        validate(s, [...draft, o]);
      } catch (error) {
        b.disabled = true;
        b.textContent = (error as Error).message;
      }
      b.onmouseenter = () => (path = [o.i, o.j]);
      b.onclick = () => {
        draft.push(o);
        panel();
        controls();
      };
    }
  }
  el("vehicle").onchange = () => {
    vehicle = +val("vehicle");
    panel();
  };
  list.sort((a,b)=>{
    const priority=(o:Order)=>s.m=="ACG"?[11,6,0,1,2].indexOf(o.k)<0?99:[11,6,0,1,2].indexOf(o.k):o.k
    return priority(a)-priority(b)
  })
  for (let o of list) {
    if (vehicle >= 0 && ![3, 4, 5, 7, 9].includes(o.k)) o.v = vehicle;
    let a = plan(s, o, [...s.jobs, ...validate(s, draft)]),
      why = a.why;
    try {
      validate(s, [...draft, o]);
    } catch (e) {
      why = (e as Error).message;
    }
    let b = document.createElement("button");
    b.disabled = !!why;
    b.className = "order";
    b.innerHTML = icon(actions[o.k])+
      "<span>" +
      a.cost +
      " cr</span>" +
      C.actions[o.k] +
      (o.j == null ? "" : " → " + C.names[o.j]) +
      "<small>" +
      (why ||
        hour(s.t + a.time) +
          " · " +
          effects[o.k] +
          (a.job ? " · " + fleet[a.job.v] + " " + (a.job.v + 1) : "") +
          (a.job?.people.length
            ? " · " + a.job.people.length + " places"
            : "")) +
      "</small>";
    b.onmouseenter = b.onfocus = () => {
      path = a.path;
      notice(a.path.map((x) => C.names[x]).join(" → ") + " · " + effects[o.k]);
    };
    b.onmouseleave=()=>{path=[];notice(bulletin().join(" / ")||logs.at(-1)||"Choisissez une intervention ou validez pour attendre.")}
    b.onclick = () => {
      draft.push(o);
      vehicle = -1;
      path = a.path;
      controls();
      panel();
    };
    el(why ? "blocked" : "orders").append(b);
  }
  click("history", historyView);
  click("what", compare);
  click("advice", advice);
  if (el("profile")) click("profile", progress);
}
function controls() {
  foot.innerHTML =
    '<div class="timeline"><b>'+hour(s.t)+'</b><small>Tour '+s.t+' / 48</small><progress max="48" value="'+s.t+'"></progress></div>'+
    btn("auto", timer ? "Pause" : "Lecture") +
    btn("speed", "×" + speed) +
    range(2)
      .map((i) =>
        btn(
          "slot" + i,
          draft[i] ? label(draft[i]) + " ×" : icon("Plus")+"Ordre " + (i + 1) + " · libre",
          "order",
        ),
      )
      .join("") +
    "<small>Solde prévu<br><b>" +
    (s.budget - sum(draft.map((o) => C.cost[o.k]))) +
    " crédits</b></small>" +
    btn(
      "go",
      (draft.length ? "Valider les ordres" : "Attendre 15 min")+icon("ChevronRight"),
      "primary",
    );
  for (let i of range(2))
    click("slot" + i, () => {
      draft.splice(i, 1);
      path = [];
      panel();
      controls();
    });
  click("go", commit);
  click("auto", () => {
    if (timer) pause();
    else {
      timer = window.setInterval(commit, 5000 / speed);
      el("auto").textContent = "Pause";
    }
  });
  click("speed", () => {
    speed = speed == 4 ? 1 : speed * 2;
    let on = timer;
    pause();
    controls();
    if (on) el("auto").click();
  });
}
let last = -1000;
function commit() {
  if (!playing || modal.open || performance.now() - last < 180) return;
  last = performance.now();
  let next = step(s, draft, draws[s.t]);
  if (next.beds != s.beds)
    next.log.push("Lits actifs " + s.beds + " → " + next.beds);
  if (next.waiting != s.waiting)
    next.log.push("Attente " + s.waiting + " → " + next.waiting);
  if (next.dead > s.dead) next.log.push("Décès +" + (next.dead - s.dead));
  journal.push(draft);
  choices.push(answer?.a ?? null);
  logs.push(hour(s.t) + " · " + describe(draft) + " · " + next.log.join(" / "));
  s = next;
  if (s.t % 8 == 0) snapshots.set(s.t, s);
  draft = [];
  path = [];
  beep();
  render();
  saved = structuredClone(save());
  store("game", saved).catch(() => notice("Sauvegarde locale indisponible"));
  if (mode == "Académie" && s.t % 8 == 0 && s.t < 48) quiz();
}
function historyView() {
  dialog(
    "<h2>Journal des opérations</h2><p>" +
      bulletin().join("<br>") +
      "</p><p>" +
      ["Électricité", "Eau", "Hôpital", "Routes", "Propreté"]
        .map((x, i) => x + " " + fmt(s.services[i] * 100) + " %")
        .join(" · ") +
      "</p>" +
      bars(s) +
      logs
        .slice()
        .reverse()
        .map((x) => "<p>" + x + "</p>")
        .join(""),
  );
}
function advice() {
  let a = answer;
  if (!a) return notice("Le conseiller calcule les trajectoires.");
  let reasons = Array.from(
    new Set(
      (a.reasons.length ? a.reasons : a.alerts).map(
        (r) => r.id + " · " + C.names[r.i] + " · " + r.why,
      ),
    ),
  );
  if (!reasons.length)
    reasons.push(
      s.waiting + " patients en attente · " + s.budget + " crédits disponibles",
    );
  dialog(
    "<h2>" +
      (a.done ? "Conseil · " + describe(a.a) : "Conseil expert de secours") +
      "</h2><p>" +
      reasons.join("<br>") +
      '<div class="decision">'+whyWinner(a)+'</div><small>'+"Simulation de stratégies · horizon "+a.done+" tours · "+(a.tree[0]||0)+" premiers choix"+'</small>'+
      (a.done ? "" : "</p><p>" + describe(a.a)) +
      "</p><p>" +
      a.count +
      " simulations · profondeur " +
      a.done +
      " · " +
      Math.round(a.ms) +
      " ms · choix " +
      a.tree.join(" → ") +
      "</p>" +
      (a.seq
        ? "<details><summary>Plan évalué · premier futur</summary>" +
          a.seq
            .map((x, i) => hour(s.t + i) + " · " + describe(x))
            .join("<br>") +
          "</details>"
        : "") +
      (a.v
        ? "<p>Décès estimés " +
          fmt(a.v[0]) +
          " (écart type " +
          fmt(a.spread) +
          ") · déficit " +
          fmt(a.v[1]) +
          " · attente " +
          fmt(a.v[2]) +
          "</p>"
        : "") +
      (a.alt
        ? "<p>Alternative · " +
          describe(a.alt) +
          "<br>Décès " +
          fmt(a.other![0]) +
          " · déficit " +
          fmt(a.other![1]) +
          " · attente " +
          fmt(a.other![2]) +
          " · pertes de service " +
          fmt(a.other![3]) +
          " contre " +
          fmt(a.v![3]) +
          " · coûts " +
          fmt(a.other![5]) +
          " contre " +
          fmt(a.v![5]) +
          (lex(a.v!, a.other!) == 0 ? " · Égalité" : "") +
          "</p>"
        : "") +
      btn("take", "Préparer ces ordres", "primary") +
      btn("keep", "Garder mon choix"),
  );
  click("take", () => {
    draft = a.a.slice();
    modal.close();
    panel();
    controls();
  });
  click("keep", () => modal.close());
}
function compare() {
  let best: number[] | undefined,
    pair: State[][] = [],
    turn = 0;
  choices.forEach((a, t) => {
    if (!a || describe(a) == describe(journal[t])) return;
    let branches = [journal[t], a].map((first) => {
      let x = restore(t),
        states = [x];
      for (let j = t; j < Math.min(48, t + 8); j++) {
        x = step(x, j == t ? first : expert(observe(x)), draws[j]);
        states.push(x);
      }
      return states;
    });
    let diff = score(branches[0].at(-1)!).map(
      (x, i) => x - score(branches[1].at(-1)!)[i],
    );
    if (!best || lex(diff, best) > 0) {
      best = diff;
      pair = branches;
      turn = t;
    }
  });
  if (!best)
    return dialog(
      "Aucun désaccord enregistré. Attendez le conseil avant de valider une décision différente pour comparer les deux suites.",
    );
  let last = pair[0].length - 1;
  dialog(
    "<h2>Et si ? · simulations depuis " +
      hour(turn) +
      '</h2><p>Les deux branches reprennent ensuite les décisions de l’expert.</p><input type="range" id="cursor" min="0" max="' +
      last +
      '" value="' +
      last +
      '"><div id="comparison"></div>',
  );
  function show() {
    let n = +val("cursor"),
      a = pair[0][n],
      b = pair[1][n],
      v = score(a),
      w = score(b),
      j = v.findIndex((x, i) => x != w[i]);
    el("comparison").innerHTML =
      hour(a.t) +
      " · " +
      (j < 0
        ? "Égalité"
        : (v[j] < w[j]
            ? "Votre choix est meilleur"
            : "Le conseil est meilleur") +
          " · " +
          [
            "décès",
            "objectifs manqués",
            "attente",
            "services perdus",
            "dégâts",
            "dépenses",
          ][j] +
          " " +
          fmt(v[j]) +
          " contre " +
          fmt(w[j])) +
      "<h3>Votre choix · " +
      describe(journal[turn]) +
      "</h3>" +
      bars(a) +
      "<h3>Conseil · " +
      describe(choices[turn]!) +
      "</h3>" +
      bars(b, "alt");
  }
  el("cursor").oninput = show;
  show();
}
function due(index: number) {
  return student.unavailable || !student.memory[index]
    ? "révisions indisponibles"
    : new Date(student.memory[index].due).toLocaleString("fr-FR");
}
function quiz() {
  pause();
  let index = choose(student),
    free = index == null;
  index ??= 0;
  let [name, q, correct, why, ...others] = cards[index],
    id = crypto.randomUUID(),
    hint = free,
    done = false;
  let answers = [
    correct,
    ...(others.length
      ? others
      : [-1, -2, 3, 4].map((x) => String(+correct + x))),
  ].sort(() => Math.random() - 0.5);
  dialog(
    '<div class="tag">' +
      (mode == "Démo STI" ? "SYNTHÉTIQUE · " : "") +
      (free ? "LIBRE · " : "") +
      name +
      " · " +
      skills[index >> 1] +
      "</div><h2>" +
      q +
      '</h2><select id="grade"><option value="3">Rappel normal</option><option value="2">Hésitation</option><option value="4">Très facile</option></select>' +
      answers.map((a, i) => btn("reply" + i, a, "wide")).join("") +
      btn("hint", "Indice") +
      btn("skip", "Passer") +
      '<p id="why"></p>',
  );
  click("skip", () => modal.close());
  click("hint", () => {
    hint = true;
    el("why").textContent = why;
  });
  answers.forEach((a, i) =>
    click("reply" + i, () => {
      if (done) return;
      done = true;
      if (!hint) {
        update(student, index, id, a == correct, +val("grade") as 2 | 3 | 4);
        if (mode == "Académie")
          store("profile", student).catch(() =>
            notice("Profil non sauvegardé"),
          );
      }
      let [chain, practice, solution] = exercises[index >> 1],
        strong = student.p[index >> 1] >= 0.85 && student.n[index >> 1] >= 3;
      dialog(
        "<h2>" +
          (a == correct ? "Exact" : "Réponse · " + correct) +
          "</h2><p>" +
          why +
          "</p>" +
          (hint
            ? "Exercice libre"
            : "Maîtrise estimée " +
              student.p[index >> 1].toFixed(6) +
              " · Révision " +
              due(index)) +
          (a == correct
            ? ""
            : "<details><summary>Exercice libre</summary><p>" +
              chain +
              "</p>" +
              practice +
              "<details><summary>Correction</summary>" +
              solution +
              "</details></details>") +
          (strong ? btn("combine", "Essayer X · crises combinées") : ""),
      );
      if (strong)
        click("combine", () => {
          modal.close();
          start("X", 1, "Mission", 7);
        });
    }),
  );
}
function progress() {
  let delayed = student.history.filter((h) => h.recall != null),
    recall = delayed.length
      ? fmt(
          sum(delayed.map((h) => (h.recall! - Number(h.ok)) ** 2)) /
            delayed.length,
        )
      : "—";
  let bs = student.history.length
    ? fmt(
        sum(student.history.map((h) => (h.prediction - Number(h.ok)) ** 2)) /
          student.history.length,
      )
    : "—";
  dialog(
    "<h2>Progression</h2><p>Erreur quadratique BKT · " +
      bs +
      "<br>Rappel FSRS · " +
      recall +
      " sur " +
      delayed.length +
      " révisions</p>" +
      skills
        .map(
          (x, i) =>
            "<p>" +
            x +
            " · " +
            fmt(student.p[i] * 100) +
            " % · " +
            student.n[i] +
            " essais · " +
            (student.n[i] < 3
              ? "peu de preuves"
              : student.p[i] < 0.6
                ? "à travailler"
                : student.p[i] < 0.85
                  ? "en progression"
                  : "maîtrise estimée") +
            "</p>",
        )
        .join("") +
      student.history
        .slice(-5)
        .map(
          (h) =>
            "<small>" +
            cards[h.index][0] +
            " · échéance " +
            due(h.index) +
            "</small>",
        )
        .join("") +
      btn("out", "Exporter") +
      btn("clear", "Réinitialiser") +
      '<input type="file" id="import" accept=".json">',
  );
  click("out", () => download(student, "profil"));
  click("clear", () => {
    if (confirm("Effacer le profil ?")) replace(profile());
  });
  function replace(x: Profile) {
    student = x;
    if (mode == "Académie") {
      real = x;
      store("profile", x);
    }
    progress();
  }
  el("import").onchange = async () => {
    try {
      let x = JSON.parse(
        await (el("import") as HTMLInputElement).files![0].text(),
      );
      replace(importProfile(x));
    } catch {
      dialog("Profil invalide");
    }
  };
}
document.onkeydown = (e) => {
  if (
    !playing ||
    modal.open ||
    e.repeat ||
    ["INPUT", "SELECT"].includes((e.target as HTMLElement).tagName)
  )
    return;
  if (e.key == "Escape") {
    draft = [];
    path = [];
    panel();
    controls();
  }
  if (e.key == "Enter" && !(e.target instanceof HTMLButtonElement)) commit();
  if (e.code == "Space") {
    e.preventDefault();
    el("auto").click();
  }
  let d: Record<string, number> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -24,
    ArrowDown: 24,
  };
  if (d[e.key]) {
    e.preventDefault();
    p = Math.max(0, Math.min(575, p + d[e.key]));
    panel();
  }
};
let real = profile();
home();
Promise.all([store<Profile>("profile"), store<ReturnType<typeof save>>("game")])
  .then(([a, b]) => {
    real = a ?? real;
    saved = b;
    if (!playing && b) home();
  })
  .catch(() => notice("Stockage indisponible"));
