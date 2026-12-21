// Décor 3D de la ville : relief, routes, canaux, bâtiments. Tout est construit
// par le code, à partir des altitudes et des réseaux de city.json.
import * as THREE from "three";
import { C, random, range, zone } from "./engine";

export type XZ = [number, number];
export const SEA = 0.15;
const HALF = 11.5, STEP = [-7.5, 0.5, 8.5];
// Une cellule du moteur mesure une unité 3D.
export const cellXZ = (p: number): XZ => [(p % 24) - HALF, Math.floor(p / 24) - HALF];
export const nodeXZ = (i: number): XZ => [STEP[i % 3], STEP[Math.floor(i / 3)]];
export const cellAt = (x: number, z: number) => {
  const c = Math.round(x + HALF), r = Math.round(z + HALF);
  return c < 0 || r < 0 || c > 23 || r > 23 ? -1 : r * 24 + c;
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const heights = C.height.map((h) => 0.4 + h * 0.075);

// Altitude lissée, sans détail : sert aussi de référence à la nappe d'eau.
export function base(x: number, z: number) {
  const place = (v: number) => (v < STEP[1] ? { i: 0, t: smooth(STEP[0], STEP[1], v) } : { i: 1, t: smooth(STEP[1], STEP[2], v) });
  const a = place(x), b = place(z), at = (c: number, r: number) => heights[r * 3 + c];
  let y = mix(mix(at(a.i, b.i), at(a.i + 1, b.i), a.t), mix(at(a.i, b.i + 1), at(a.i + 1, b.i + 1), a.t), b.t);
  if (z < -11.5) y += Math.min(5, (-11.5 - z) * 0.45) * (0.7 + 0.3 * Math.sin(x * 0.6));
  if (x < -12 && z < 4) y += Math.min(3, (-12 - x) * 0.4) * (0.6 + 0.4 * Math.sin(z * 0.7));
  return mix(y, -0.7, smooth(11.9, 14.2, z + 0.35 * Math.sin(x * 0.9)));
}
const roadLines = C.roads.map((e) => [nodeXZ(Math.floor(e / 10)), nodeXZ(e % 10)] as [XZ, XZ]);
export const canalOffset = 1.15;
export function canalLine(e: number): [XZ, XZ] {
  const a = nodeXZ(Math.floor(e / 10)), b = nodeXZ(e % 10);
  const [ox, oz] = Math.abs(a[0] - b[0]) > 1 ? [0, canalOffset] : [-canalOffset, 0];
  return [[a[0] + ox, a[1] + oz], [b[0] + ox, b[1] + oz]];
}
const canalLines = C.canals.map(canalLine);
function distance(x: number, z: number, [a, b]: [XZ, XZ]) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
}
export const roadDistance = (x: number, z: number) => Math.min(...roadLines.map((l) => distance(x, z, l)));
export const canalDistance = (x: number, z: number) => Math.min(...canalLines.map((l) => distance(x, z, l)));
export function ground(x: number, z: number) {
  const detail = 0.05 * Math.sin(x * 2.3 + z * 1.1) * Math.sin(z * 2.9 - x * 0.7) + 0.02 * Math.sin(x * 6.1) * Math.sin(z * 5.3);
  const inside = Math.abs(x) < 13 && Math.abs(z) < 13;
  if (!inside) return base(x, z) + detail * 2;
  return base(x, z) + detail * smooth(0.45, 1.2, roadDistance(x, z)) - 0.16 * (1 - smooth(0.12, 0.26, canalDistance(x, z)));
}

export const lambert = (color: THREE.ColorRepresentation, extra: THREE.MeshLambertMaterialParameters = {}) =>
  new THREE.MeshLambertMaterial({ color, flatShading: true, ...extra });

// Bande posée sur le relief (routes, canaux, trajets).
export function ribbon(a: XZ, b: XZ, width: number, lift: number, height = ground) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(length / 0.2);
  const nx = -(b[1] - a[1]) / length, nz = (b[0] - a[0]) / length, pos: number[] = [], uv: number[] = [], index: number[] = [];
  for (let k = 0; k <= n; k++)
    for (let s = 0; s <= 4; s++) {
      const o = (s / 4 - 0.5) * width, x = mix(a[0], b[0], k / n) + nx * o, z = mix(a[1], b[1], k / n) + nz * o;
      pos.push(x, height(x, z) + lift, z);
      uv.push(s / 4, (k / n) * length);
      if (k < n && s < 4) {
        const q = k * 5 + s;
        index.push(q, q + 1, q + 5, q + 1, q + 6, q + 5);
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

// Regroupe des milliers d'objets identiques en un seul appel de dessin.
export class Batch {
  matrices: THREE.Matrix4[] = [];
  colors: THREE.Color[] = [];
  cells: number[] = [];
  mesh!: THREE.InstancedMesh;
  constructor(public geometry: THREE.BufferGeometry, public material: THREE.Material) {}
  add(x: number, y: number, z: number, sx: number, sy: number, sz: number, color: THREE.ColorRepresentation, turn = 0, tilt = 0) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, turn, 0)), new THREE.Vector3(sx, sy, sz));
    this.matrices.push(m);
    this.colors.push(new THREE.Color(color));
    this.cells.push(cellAt(x, z));
  }
  build(parent: THREE.Object3D, shadow = true) {
    this.mesh = new THREE.InstancedMesh(this.geometry, this.material, Math.max(1, this.matrices.length));
    this.matrices.forEach((m, i) => this.mesh.setMatrixAt(i, m));
    this.colors.forEach((c, i) => this.mesh.setColorAt(i, c));
    this.mesh.count = this.matrices.length;
    this.mesh.castShadow = this.mesh.receiveShadow = shadow;
    this.mesh.frustumCulled = false;
    parent.add(this.mesh);
    return this;
  }
}

const boxGeometry = () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
const roofGeometry = () => new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).translate(0, 0.5, 0);

export function buildWorld(scene: THREE.Scene) {
  const rand = random(2026), pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const uniforms = { power: { value: Array(9).fill(1) as number[] }, night: { value: 0 } };

  // Relief coloré selon l'altitude, la pente et la distance aux rues.
  const land = new THREE.PlaneGeometry(64, 52, 256, 208).rotateX(-Math.PI / 2).translate(0, 0, -5);
  const spot = land.attributes.position as THREE.BufferAttribute, tint: number[] = [], c = new THREE.Color();
  for (let k = 0; k < spot.count; k++) {
    const x = spot.getX(k), z = spot.getZ(k), y = ground(x, z);
    spot.setY(k, y);
    const inside = Math.abs(x) < 12.4 && Math.abs(z) < 12.4, n = Math.sin(x * 3.7 + z) * Math.sin(z * 4.1 - x);
    if (y < 0.42) c.set("#d9bd84");
    else if (inside && roadDistance(x, z) < 0.95) c.set("#b99a6c");
    else if (inside) c.set(n > 0.1 ? "#6f9446" : "#86a052").lerp(new THREE.Color("#b5814f"), 0.28);
    else c.set(n > 0 ? "#3d6b35" : "#4b7a3c");
    c.offsetHSL(0, 0, n * 0.02);
    tint.push(c.r, c.g, c.b);
  }
  land.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
  land.computeVertexNormals();
  const terrain = new THREE.Mesh(land, new THREE.MeshLambertMaterial({ vertexColors: true }));
  terrain.receiveShadow = true;
  scene.add(terrain);

  // Chaussées, trottoirs et marquage.
  const walk = lambert("#c9bda5", { side: THREE.DoubleSide, flatShading: false }), asphalt = lambert("#41464c", { side: THREE.DoubleSide, flatShading: false });
  asphalt.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vRoad;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRoad=uv;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vRoad;").replace(
      "#include <color_fragment>",
      "#include <color_fragment>\nfloat dash=step(abs(vRoad.x-.5),.03)*step(.5,fract(vRoad.y*2.));float edge=step(.44,abs(vRoad.x-.5))*step(abs(vRoad.x-.5),.475);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93),max(dash,edge*.6));",
    );
  };
  asphalt.defines = { USE_UV: "" };
  for (const [a, b] of roadLines) {
    const w = new THREE.Mesh(ribbon(a, b, 0.98, 0.022), walk), r = new THREE.Mesh(ribbon(a, b, 0.66, 0.036), asphalt);
    w.receiveShadow = r.receiveShadow = true;
    scene.add(w, r);
  }
  for (const i of range(9)) {
    const [x, z] = nodeXZ(i);
    for (const [radius, lift, color] of [[0.78, 0.03, "#c9bda5"], [0.62, 0.044, "#41464c"], [0.2, 0.06, "#e9dfc6"], [0.16, 0.075, "#5f9a45"]] as const) {
      const disc = new THREE.CircleGeometry(radius, 40, 0).rotateX(-Math.PI / 2).translate(x, base(x, z) + lift, z);
      const m = new THREE.Mesh(disc, lambert(color, { flatShading: false }));
      m.receiveShadow = true;
      scene.add(m);
    }
  }
  const canalMaterial = lambert("#2f8f93", { flatShading: false, side: THREE.DoubleSide }), rim = lambert("#a9a294", { side: THREE.DoubleSide });
  canalLines.forEach((l) => {
    scene.add(new THREE.Mesh(ribbon(l[0], l[1], 0.56, -0.012, base), rim));
    scene.add(new THREE.Mesh(ribbon(l[0], l[1], 0.36, 0.004, base), canalMaterial));
  });

  // Façades : fenêtres calculées en coordonnées du monde, éteintes en cas de coupure.
  const facade = lambert("#ffffff");
  facade.onBeforeCompile = (s) => {
    s.uniforms.uPower = uniforms.power;
    s.uniforms.uNight = uniforms.night;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace(
      "#include <project_vertex>",
      "#include <project_vertex>\nvec4 wp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;\n#endif\nvW=(modelMatrix*wp).xyz;",
    );
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vW;uniform float uPower[9];uniform float uNight;float win;float lit;")
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec3 fn=normalize(cross(dFdx(vW),dFdy(vW)));float along=abs(fn.x)>abs(fn.z)?vW.z:vW.x;
        vec2 cell=vec2(along*5.5,vW.y*5.);vec2 f=fract(cell);
        win=step(abs(fn.y),.4)*step(.24,f.x)*step(f.x,.76)*step(.25,f.y)*step(f.y,.75);
        lit=step(.45,fract(sin(dot(floor(cell),vec2(12.98,78.23)))*43758.5));
        float burnt=1.-smoothstep(.05,.2,max(diffuseColor.r,diffuseColor.g));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.27,.34),win*.8*(1.-burnt));win*=1.-burnt;`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        int col=int(clamp(floor((vW.x+12.)/8.),0.,2.)),row=int(clamp(floor((vW.z+12.)/8.),0.,2.));int id=row*3+col;float pw=0.;
        for(int k=0;k<9;k++)if(k==id)pw=uPower[k];
        totalEmissiveRadiance+=win*lit*smoothstep(.3,.8,pw)*mix(.12,1.,uNight)*vec3(1.,.72,.34);`);
  };
  const box = new Batch(boxGeometry(), facade), plain = new Batch(boxGeometry(), lambert("#fff")), roof = new Batch(roofGeometry(), lambert("#fff")),
    tube = new Batch(new THREE.CylinderGeometry(0.5, 0.5, 1, 18).translate(0, 0.5, 0), lambert("#fff", { flatShading: false })),
    trunk = new Batch(new THREE.CylinderGeometry(0.35, 0.5, 1, 5).translate(0, 0.5, 0), lambert("#fff")),
    crown = new Batch(new THREE.IcosahedronGeometry(0.5, 1), lambert("#fff")),
    rock = new Batch(new THREE.DodecahedronGeometry(0.5, 0), lambert("#fff"));
  // Une palme est une feuille pliée ; sept feuilles forment un palmier.
  const leaf = new THREE.BufferGeometry();
  leaf.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 0.5, 0.14, 0.13, 0.55, 0.2, 0, 0.5, 0.14, -0.13, 1, -0.18, 0], 3));
  leaf.setIndex([0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3]);
  leaf.computeVertexNormals();
  const palm = new Batch(leaf, lambert("#fff", { side: THREE.DoubleSide }));

  const taken: [number, number, number][] = [];
  const free = (x: number, z: number, r: number, street = 0.62) =>
    roadDistance(x, z) > r + street - 0.1 && canalDistance(x, z) > r + 0.28 && taken.every((t) => Math.hypot(t[0] - x, t[1] - z) > t[2] + r);
  const walls = ["#f0dfbf", "#e8c9a0", "#d9e4dc", "#f2ead8", "#e5b98d", "#a9cbd1", "#eec7bd"], roofs = ["#b5532f", "#9d4327", "#c66b3d", "#8c4a35", "#5c7f91", "#a8a29a"];
  function house(x: number, z: number, w: number, d: number, h: number, color = pick(walls), cover = pick(roofs), stilts = 0) {
    const y = Math.min(ground(x - w / 2, z - d / 2), ground(x + w / 2, z + d / 2), ground(x, z));
    if (stilts) for (const a of [-0.4, 0.4]) for (const b of [-0.4, 0.4]) trunk.add(x + a * w, y - 0.1, z + b * d, 0.06, stilts + 0.12, 0.06, "#6d4f35");
    box.add(x, y + stilts - 0.04, z, w, h + 0.04, d, color);
    roof.add(x, y + stilts + h, z, w * 1.2, h * 0.55, d * 1.2, cover);
  }
  function tower(x: number, z: number, w: number, d: number, h: number, color: string) {
    const y = ground(x, z) - 0.05;
    box.add(x, y, z, w, h, d, color);
    plain.add(x, y + h, z, w * 1.04, 0.05, d * 1.04, "#d8d3c8");
    plain.add(x + w * 0.15, y + h + 0.05, z, w * 0.35, 0.13, d * 0.35, "#9aa3a8");
  }
  function palmTree(x: number, z: number, size: number) {
    const y = ground(x, z), turn = rand() * 6;
    trunk.add(x, y - 0.05, z, 0.09 * size, 0.85 * size, 0.09 * size, "#8a6a47", 0, (rand() - 0.5) * 0.12);
    for (const k of range(7)) palm.add(x, y + 0.8 * size, z, 0.5 * size, 0.5 * size, 0.6 * size, k % 2 ? "#4f9440" : "#3b7d36", turn + k * 0.9);
  }
  function tree(x: number, z: number, size: number) {
    const y = ground(x, z), flower = rand() < 0.06 ? pick(["#d8482c", "#9a63b5"]) : pick(["#3f7a35", "#4f8a3b", "#5d9640", "#2f6a32"]);
    trunk.add(x, y - 0.05, z, 0.1 * size, 0.4 * size, 0.1 * size, "#6e4f36");
    crown.add(x, y + 0.55 * size, z, 0.62 * size, 0.55 * size, 0.62 * size, flower, rand() * 6);
    crown.add(x + 0.16 * size, y + 0.72 * size, z + 0.08 * size, 0.42 * size, 0.4 * size, 0.42 * size, flower, rand() * 6);
  }

  // Repères des neuf quartiers. Chaque emplacement est réservé avant les maisons.
  const at = (i: number, dx: number, dz: number): XZ => { const [x, z] = nodeXZ(i); return [x + dx, z + dz]; };
  const reserve = ([x, z]: XZ, r: number): XZ => { taken.push([x, z, r]); return [x, z]; };
  {
    const [x, z] = reserve(at(0, -2, -1.9), 1.5), y = ground(x, z); // Refuge des Collines
    house(x, z, 1.7, 1, 0.55, "#ead9b8", "#a34a2b"); house(x - 0.9, z + 0.9, 0.7, 0.7, 0.4, "#ead9b8", "#a34a2b");
    for (const k of range(9)) rock.add(x - 1.9 + rand() * 1.2, y + 0.1, z - 1.2 - rand(), 0.6 + rand() * 0.9, 0.7 + rand() * 1.2, 0.7 + rand() * 0.7, "#8a8578", k);
  }
  {
    const [x, z] = reserve(at(1, -1.9, -1.7), 1.7), y = ground(x, z); // Gare
    box.add(x, y, z, 2.7, 0.6, 0.8, "#f1dfba"); roof.add(x, y + 0.6, z, 3, 0.35, 1.05, "#b9522f");
    box.add(x, y, z + 0.1, 0.75, 1.05, 0.9, "#f7ead0"); roof.add(x, y + 1.05, z + 0.1, 0.95, 0.4, 1.1, "#a5431f");
    for (const o of [-1, -1.35]) plain.add(x + 1.6, y + 0.01, z + o, 7, 0.03, 0.05, "#5b5148");
    for (const k of range(22)) plain.add(x - 1.7 + k * 0.32, y, z - 1.17, 0.07, 0.025, 0.55, "#7a5f45");
    for (const k of range(5)) { box.add(x + k * 0.72, y + 0.07, z - 1.17, 0.66, 0.27, 0.27, k ? "#f0f0e8" : "#1f5fa8"); plain.add(x + k * 0.72, y + 0.07, z - 1.17, 0.665, 0.09, 0.275, "#1f5fa8"); }
    const [u, v] = reserve(at(1, -2.2, 1.9), 1.1), w = ground(u, v); // Centre de tri
    plain.add(u, w, v, 1.5, 0.5, 0.9, "#7f9b87"); plain.add(u, w + 0.5, v, 1.6, 0.06, 1, "#4d6b57");
    for (const [k, color] of ["#2f7d4a", "#d6a72b", "#2b62a5"].entries()) plain.add(u - 0.5 + k * 0.5, w, v + 0.72, 0.32, 0.24, 0.24, color);
  }
  {
    const [x, z] = reserve(at(2, 1.8, -1.9), 1.8), y = ground(x, z); // Centrale
    box.add(x, y, z, 2.2, 0.7, 1, "#c9ccc8"); plain.add(x - 0.6, y + 0.7, z, 0.8, 0.25, 0.8, "#9aa1a3");
    for (const o of [-0.35, 0.45]) for (const k of range(5)) tube.add(x + o, y + 0.3 + k * 0.42, z - 0.7, 0.42 - k * 0.035, 0.42, 0.42 - k * 0.035, k % 2 ? "#c23b2c" : "#f3efe6");
    for (const o of [0, 0.75]) tube.add(x + 1.6, y, z - 0.4 + o, 0.6, 0.6, 0.6, "#dcdcd4");
    for (const k of range(3)) { const px = x - 1.7, pz = z - 0.8 + k * 0.8; trunk.add(px, y, pz, 0.07, 1.3, 0.07, "#6a7176"); plain.add(px, y + 1.1, pz, 0.6, 0.04, 0.04, "#6a7176"); }
  }
  {
    const [x, z] = reserve(at(3, -1.9, -2), 1.5), y = ground(x, z); // École
    box.add(x, y, z, 2.3, 0.65, 0.6, "#f0e2c4"); roof.add(x, y + 0.65, z, 2.6, 0.3, 0.85, "#b24f2f");
    box.add(x - 0.9, y, z + 0.8, 0.55, 0.5, 1.1, "#f0e2c4"); roof.add(x - 0.9, y + 0.5, z + 0.8, 0.75, 0.25, 1.35, "#b24f2f");
    trunk.add(x + 0.5, y, z + 0.75, 0.04, 1.1, 0.04, "#ddd");
    for (const [k, color] of ["#0b7a4b", "#ce1126", "#fcd116"].entries()) plain.add(x + 0.58 + k * 0.13, y + 0.8, z + 0.75, 0.13, 0.26, 0.02, color);
    const [u, v] = reserve(at(3, -2.4, 1.7), 1.15), w = ground(u, v) + 0.03; // Terrain de football
    plain.add(u, w - 0.1, v, 2, 0.14, 1.25, "#4aa23c"); for (const o of [-0.96, 0, 0.96]) plain.add(u + o, w + 0.04, v, 0.03, 0.008, 1.15, "#fff");
    for (const o of [-0.57, 0.57]) plain.add(u, w + 0.04, v + o, 1.92, 0.008, 0.03, "#fff");
  }
  {
    const [x, z] = reserve(at(4, -1.8, -1.9), 1.1); // Centre
    tower(x, z, 0.95, 0.85, 2.5, "#e9e6dd"); tower(x, z + 0.1, 1.5, 1.1, 0.55, "#f3efe4");
    const a = reserve(at(4, 1.9, -2.1), 0.9); tower(a[0], a[1], 0.8, 0.8, 1.9, "#9dbccb");
    const y = ground(a[0] + 0.95, a[1] + 0.6); taken.push([a[0] + 0.95, a[1] + 0.6, 0.45]); tube.add(a[0] + 0.95, y, a[1] + 0.6, 0.75, 1.6, 0.75, "#e2ddcf");
    const b = reserve(at(4, 2, 1.9), 1.2), h = ground(b[0], b[1]); // Base des secours
    box.add(b[0], h, b[1], 1.7, 0.55, 0.9, "#d9523f"); plain.add(b[0], h + 0.55, b[1], 1.8, 0.07, 1, "#f1ece0"); for (const k of range(3)) plain.add(b[0] - 0.5 + k * 0.5, h, b[1] + 0.45, 0.36, 0.36, 0.03, "#f4f4ef");
    tower(b[0] - 0.6, b[1] - 0.55, 0.35, 0.35, 1.15, "#d9523f");
  }
  {
    const [x, z] = reserve(at(5, 1.9, -1.9), 1.6), y = ground(x, z); // Hôpital
    tower(x, z, 1.9, 0.9, 1.15, "#f6f7f5"); tower(x - 0.8, z + 0.55, 0.8, 1.1, 0.75, "#eef3f3"); tower(x + 0.8, z + 0.5, 0.75, 1, 0.55, "#eef3f3");
    plain.add(x, y + 1.21, z, 0.6, 0.03, 0.17, "#e02a2a"); plain.add(x, y + 1.21, z, 0.17, 0.03, 0.6, "#e02a2a");
    plain.add(x, y + 0.66, z + 0.46, 0.4, 0.12, 0.03, "#e02a2a"); plain.add(x, y + 0.52, z + 0.46, 0.12, 0.4, 0.03, "#e02a2a");
  }
  {
    const [x, z] = at(6, -0.2, 3.3); // Embarcadère
    plain.add(x, SEA + 0.12, z + 0.9, 0.5, 0.05, 2.6, "#92704b"); plain.add(x, SEA + 0.12, z + 2, 2, 0.05, 0.4, "#92704b");
    for (const k of range(6)) trunk.add(x - 0.8 + (k % 3) * 0.8, -0.6, z + 1.85 + Math.floor(k / 3) * 0.3, 0.07, 0.9, 0.07, "#5d4630");
    for (const k of range(5)) { crown.add(x + (k < 3 ? -1.5 : 1.4) + k * 0.12, SEA + 0.04, z + 0.9 + (k % 3) * 0.55, 0.85, 0.16, 0.24, ["#c2402e", "#2673a8", "#e0a02c", "#2e8c5a", "#e7e0cf"][k], 0.2); }
    reserve([x, z], 0.7);
  }
  {
    const [x, z] = reserve(at(7, 1.9, -1.8), 1.4), y = ground(x, z); // Marché couvert
    box.add(x, y, z, 2, 0.5, 1.2, "#ecd2a2"); roof.add(x, y + 0.5, z, 2.4, 0.5, 1.55, "#bd5a31");
    const canopy = ["#e2b52d", "#cf3e3a", "#2869b3", "#d96ba0", "#e87f2c", "#3a9a67"];
    for (let n = 0, k = 0; n < 42 && k < 900; k++) {
      const [u, v] = at(7, (rand() - 0.5) * 7, (rand() - 0.5) * 6.4);
      if (!free(u, v, 0.24, 0.6)) continue;
      taken.push([u, v, 0.27]); n++;
      const h = ground(u, v); trunk.add(u - 0.17, h, v - 0.14, 0.03, 0.32, 0.03, "#7c5f41"); trunk.add(u + 0.17, h, v + 0.14, 0.03, 0.32, 0.03, "#7c5f41");
      roof.add(u, h + 0.29, v, 0.56, 0.16, 0.5, pick(canopy)); plain.add(u, h, v, 0.34, 0.12, 0.2, pick(["#a97b4c", "#d99a3b", "#7da04b", "#c4563b"]));
    }
  }
  {
    const [x, z] = reserve(at(8, 1.9, -1.9), 1.7), y = ground(x, z); // Station d'eau
    for (const o of [-0.75, 0.75]) { tube.add(x + o, y, z + 0.3, 1.35, 0.22, 1.35, "#c8ccc6"); tube.add(x + o, y + 0.2, z + 0.3, 1.18, 0.035, 1.18, "#2fa7b0"); plain.add(x + o, y + 0.24, z + 0.3, 1.2, 0.03, 0.06, "#e8e3d2"); }
    box.add(x, y, z - 0.85, 1.7, 0.45, 0.5, "#e8e3d4"); tube.add(x + 1.35, y, z - 0.8, 0.12, 1.1, 0.12, "#9aa3a8"); tube.add(x + 1.35, y + 1.05, z - 0.8, 0.6, 0.42, 0.6, "#4b93c2");
  }
  // Tissu urbain autour des repères : immeubles au centre, maisons ailleurs, pilotis au bas-fond.
  const density = [34, 60, 34, 52, 58, 44, 90, 46, 44];
  for (const i of range(9)) {
    const [cx, cz] = nodeXZ(i);
    for (let n = 0, k = 0; n < density[i] && k < 1600; k++) {
      const x = cx + (rand() - 0.5) * 8.4, z = cz + (rand() - 0.5) * 8.2, big = i === 4 || (i === 5 && rand() < 0.4) || (i === 1 && rand() < 0.25);
      const w = big ? 0.5 + rand() * 0.3 : 0.4 + rand() * 0.24, d = big ? 0.5 + rand() * 0.25 : 0.4 + rand() * 0.2;
      if (z > 11.4 || ground(x, z) < 0.38 || !free(x, z, Math.max(w, d) * 0.62)) continue;
      taken.push([x, z, Math.max(w, d) * 0.62]); n++;
      if (big) tower(x, z, w, d, 0.6 + rand() * (i === 4 ? 1.3 : 0.6), pick(["#e6ded0", "#cfd8da", "#eee6d6", "#d9c5ab"]));
      else house(x, z, w, d, 0.28 + rand() * 0.16, undefined, undefined, i === 6 ? 0.1 : 0);
    }
  }
  for (let k = 0; k < 900; k++) {
    const x = (rand() - 0.5) * 24.4, z = (rand() - 0.5) * 24 - 0.3;
    if (ground(x, z) < 0.36 || !free(x, z, 0.12, 0.52)) continue;
    taken.push([x, z, 0.14]);
    if (rand() < 0.45) palmTree(x, z, 0.75 + rand() * 0.45); else tree(x, z, 0.65 + rand() * 0.5);
  }
  for (let k = 0; k < 1100; k++) {
    const x = (rand() - 0.5) * 58, z = -30 + rand() * 44;
    if (Math.abs(x) < 12.6 && z > -12.3 || ground(x, z) < 0.4) continue;
    if (rand() < 0.25) palmTree(x, z, 1 + rand() * 0.6); else tree(x, z, 1.1 + rand() * 1.1);
  }
  const buildings = [box, plain, roof, crown, palm, trunk, tube];
  for (const b of [...buildings, rock]) b.build(scene);

  return {
    terrain,
    uniforms,
    // Noircit durablement les bâtiments des cellules qui ont brûlé.
    burn(cells: number[]) {
      const soot = new THREE.Color("#0b0908"), shade = new THREE.Color(), gone = new THREE.Matrix4().makeScale(0, 0, 0);
      for (const b of buildings) {
        b.colors.forEach((color, k) => b.mesh.setColorAt(k, cells[b.cells[k]] ? shade.copy(color).lerp(soot, 0.94) : color));
        // Les feuillages brûlés disparaissent, il reste les troncs noircis.
        if (b === crown || b === palm) {
          b.matrices.forEach((m, k) => b.mesh.setMatrixAt(k, cells[b.cells[k]] ? gone : m));
          b.mesh.instanceMatrix.needsUpdate = true;
        }
        if (b.mesh.instanceColor) b.mesh.instanceColor.needsUpdate = true;
      }
    },
  };
}
export const inZone = (x: number, z: number) => { const p = cellAt(x, z); return p < 0 ? -1 : zone(p); };
