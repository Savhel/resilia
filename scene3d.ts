// Vue 3D : lit l'état du moteur et l'affiche. Aucune règle du jeu ici.
import * as THREE from "three";
import { MapControls } from "three/examples/jsm/controls/MapControls.js";
import { State, C, area, cap, fleet, from, node, random, range, roads, zone, zones, origin } from "./engine";
import { Batch, SEA, XZ, base, buildWorld, canalLine, canalOffset, cellAt, cellXZ, ground, inZone, lambert, nodeXZ, ribbon, roadDistance, smooth } from "./world";
import { places, icon } from "./art";

// Hauteur affichée pour un mètre d'eau : la crue est agrandie pour rester lisible.
const DEPTH = 1.7, TRASH = 230;
const wave = `
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float swell(vec2 p,float t){return noise(p*2.2+vec2(t*.35,t*.2))*.6+noise(p*5.-vec2(t*.5,-t*.3))*.3+noise(p*11.+vec2(t*.8,0.))*.12;}`;

export function scene3d(canvas: HTMLCanvasElement, select: (p: number) => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1.5, 0.5, 120), rand = random(77);
  scene.fog = new THREE.Fog("#bcd3dd", 38, 78);
  scene.background = new THREE.Color("#bcd3dd");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const time = { value: 0 }, sunDirection = { value: new THREE.Vector3(0.4, 0.8, 0.3) }, sky = { value: new THREE.Color("#bcd3dd") }, day = { value: 1 };
  const sky3 = new THREE.HemisphereLight("#d9ecff", "#8d7650", 1.5), sun = new THREE.DirectionalLight("#fff0d2", 3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 70 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sky3, sun, sun.target);
  const world = buildWorld(scene);

  // Eau : mer, puis nappe de crue qui suit les hauteurs calculées par le moteur.
  const waterMaterial = (flood: boolean) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: time, uSun: sunDirection, uSky: sky, uDay: day },
    vertexShader: `attribute float depth;varying float vDepth;varying vec3 vP;void main(){vDepth=depth;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uTime,uDay;uniform vec3 uSun,uSky;varying float vDepth;varying vec3 vP;${wave}
      void main(){${flood ? "if(vDepth<.004)discard;" : ""}
        vec2 p=vP.xz;float e=.05,s=swell(p,uTime);
        vec3 n=normalize(vec3((s-swell(p+vec2(e,0.),uTime))*1.5,1.,(s-swell(p+vec2(0.,e),uTime))*1.5));
        vec3 v=normalize(cameraPosition-vP);float fres=pow(1.-max(dot(n,v),0.),3.);
        float d=smoothstep(0.,.5,vDepth);
        vec3 c=${flood ? "mix(vec3(.17,.15,.085),vec3(.03,.13,.15),d)" : "mix(vec3(.03,.27,.26),vec3(.01,.08,.14),smoothstep(12.5,22.,p.y))"};
        c*=.35+1.1*s;c=mix(c,uSky*uSky,.10+.5*fres+.38*smoothstep(.56,.74,s));
        c+=vec3(1.,.93,.75)*pow(max(dot(n,normalize(uSun+v)),0.),180.)*.9;
        float foam=${flood ? "(1.-smoothstep(0.,.09,vDepth))*smoothstep(.45,.7,noise(p*9.+uTime*.4))" : "smoothstep(.62,.8,noise(p*vec2(2.,7.)+vec2(0.,uTime*.5)))*(1.-smoothstep(12.4,14.4,p.y))"};
        c=mix(c,vec3(.93,.95,.9),foam*.55)*uDay;
        gl_FragColor=vec4(c,${flood ? "smoothstep(.0,.05,vDepth)*mix(.8,.96,d)" : ".94"});
        #include <colorspace_fragment>
      }`,
  });
  const seaGeometry = new THREE.PlaneGeometry(90, 40, 1, 1).rotateX(-Math.PI / 2).translate(0, SEA, 31);
  seaGeometry.setAttribute("depth", new THREE.Float32BufferAttribute(Array(4).fill(1), 1));
  scene.add(new THREE.Mesh(seaGeometry, waterMaterial(false)));
  const floodGeometry = new THREE.PlaneGeometry(27, 26, 135, 130).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
  const fp = floodGeometry.attributes.position as THREE.BufferAttribute, depth = new THREE.BufferAttribute(new Float32Array(fp.count), 1);
  floodGeometry.setAttribute("depth", depth);
  const floodBase = range(fp.count).map((k) => base(fp.getX(k), fp.getZ(k))), floodGround = range(fp.count).map((k) => ground(fp.getX(k), fp.getZ(k)));
  const flood = new THREE.Mesh(floodGeometry, waterMaterial(true));
  flood.frustumCulled = false;
  flood.renderOrder = 2;
  scene.add(flood);
  const water = new Float32Array(576);
  function waterDepth(x: number, z: number) {
    const u = Math.min(23, Math.max(0, x + 11.5)), v = Math.min(23, Math.max(0, z + 11.5)), a = Math.floor(u), b = Math.floor(v), c = Math.min(23, a + 1), d = Math.min(23, b + 1), f = u - a, g = v - b;
    const w = (water[b * 24 + a] * (1 - f) + water[b * 24 + c] * f) * (1 - g) + (water[d * 24 + a] * (1 - f) + water[d * 24 + c] * f) * g;
    return Math.min(0.95, (w / 1000) * DEPTH) * (1 - smooth(11.8, 13.2, Math.abs(x)));
  }
  const waterLevel = (x: number, z: number) => { const d = waterDepth(x, z); return d < 0.01 ? -9 : base(x, z) + d - 0.05; };
  function updateFlood() {
    let any = false;
    for (let k = 0; k < fp.count; k++) {
      const d = waterDepth(fp.getX(k), fp.getZ(k)), y = floodBase[k] + d - 0.05;
      any ||= d > 0.01;
      fp.setY(k, d < 0.01 ? floodBase[k] - 0.3 : y);
      depth.setX(k, d < 0.01 ? 0 : Math.max(0, y - floodGround[k]));
    }
    flood.visible = any;
    fp.needsUpdate = depth.needsUpdate = true;
  }

  // Feu et fumée : particules animées par la carte graphique.
  function particles(max: number, smoke: boolean) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(max * 3), 3));
    g.setAttribute("info", new THREE.BufferAttribute(new Float32Array(max * 3), 3));
    g.setDrawRange(0, 0);
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: smoke ? THREE.NormalBlending : THREE.AdditiveBlending,
      uniforms: { uTime: time, uScale: { value: 600 }, uDay: day },
      vertexShader: `attribute vec3 info;uniform float uTime,uScale;varying float vLife,vSeed,vPower;void main(){
        vSeed=info.x;vPower=info.y;vLife=fract(uTime*${smoke ? ".16" : ".75"}*(.7+.6*info.x)+info.x*7.);vec3 p=position;
        p.y+=vLife*${smoke ? "4.2" : "1.7"}*(.45+vPower);
        p.x+=${smoke ? "vLife*vLife*2.2+" : ""}sin(uTime*2.+info.x*40.)*.07*vLife;p.z+=cos(uTime*1.7+info.x*70.)*.06*vLife;
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_PointSize=uScale*info.z*${smoke ? "(.35+1.5*vLife)" : "(1.05-.75*vLife)"}/-v.z;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform float uTime,uDay;varying float vLife,vSeed,vPower;${wave}void main(){vec2 q=gl_PointCoord-.5;
        float n=noise(q*6.+vec2(vSeed*50.,uTime*${smoke ? ".4" : "2.5"}+vSeed*9.));float a=1.-smoothstep(.08,.5,length(q)+(n-.5)*.3);if(length(q)>.5)a=0.;
        ${smoke
          ? "a*=smoothstep(0.,.15,vLife)*(1.-vLife)*.8;gl_FragColor=vec4(mix(vec3(.018,.016,.015),vec3(.16,.155,.15),vLife)*(.5+.5*uDay)+n*.02,a);"
          : "a*=smoothstep(0.,.08,vLife)*(1.-vLife);vec3 c=mix(vec3(1.,.42,.06),vec3(.8,.05,.005),smoothstep(.0,.55,vLife+n*.3));gl_FragColor=vec4(c*1.5,a*.75);"}
        #include <colorspace_fragment>
      }`,
    });
    const mesh = new THREE.Points(g, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = smoke ? 4 : 3;
    scene.add(mesh);
    return {
      m,
      fill(list: number[][]) {
        const p = g.attributes.position as THREE.BufferAttribute, i = g.attributes.info as THREE.BufferAttribute, n = Math.min(max, list.length);
        for (let k = 0; k < n; k++) { p.setXYZ(k, list[k][0], list[k][1], list[k][2]); i.setXYZ(k, list[k][3], list[k][4], list[k][5]); }
        p.needsUpdate = i.needsUpdate = true;
        g.setDrawRange(0, n);
      },
    };
  }
  const flames = particles(9000, false), smoke = particles(3500, true), glow = range(2).map(() => { const l = new THREE.PointLight("#ff7a2a", 0, 7, 1.6); scene.add(l); return l; });
  const embers = new Batch(new THREE.CircleGeometry(0.62, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.62, depthWrite: false }));
  for (const p of range(576)) { const [x, z] = cellXZ(p); embers.add(x, base(x, z) + 0.065, z, 1, 1, 1, "#17100c"); }
  embers.build(scene, false);
  function updateFire(s: State) {
    const f: number[][] = [], k: number[][] = [], hot: [number, number][] = [], r = random(5), hide = new THREE.Matrix4().makeScale(0, 0, 0);
    // Les cheminées de la centrale fument tant qu'elle fonctionne.
    const [px, pz] = nodeXZ(2);
    for (const o of [1.45, 2.25]) for (const n of range(9)) k.push([px + o, ground(px + 1.8, pz - 1.9) + 2.4, pz - 2.6, n / 9, 0.25 * s.h[2], 0.42]);
    for (let p = 0; p < 576; p++) {
      const [x, z] = cellXZ(p), v = s.fire[p];
      embers.mesh.setMatrixAt(p, s.burn[p] || v > 0.05 ? embers.matrices[p] : hide);
      if (!v) continue;
      hot.push([v, p]);
      const y = Math.max(ground(x, z), waterLevel(x, z));
      for (let n = 0; n < Math.round(10 + 26 * v); n++) f.push([x + (r() - 0.5) * 1.1, y + r() * 0.35 * v, z + (r() - 0.5) * 1.1, r(), v, 0.42 + 0.62 * v * r()]);
      for (let n = 0; n < Math.round(5 + 9 * v); n++) k.push([x + (r() - 0.5) * 0.8, y + 0.5, z + (r() - 0.5) * 0.8, r(), 0.4 + v * 0.6, 1 + v * 0.8]);
    }
    embers.mesh.instanceMatrix.needsUpdate = true;
    flames.fill(f);
    smoke.fill(k);
    hot.sort((a, b) => b[0] - a[0]);
    glow.forEach((l, n) => {
      const h = hot[n ? Math.floor(hot.length / 2) : 0];
      l.userData.power = h ? 9 * h[0] : 0;
      if (h) { const [x, z] = cellXZ(h[1]); l.position.set(x, ground(x, z) + 1, z); }
    });
  }

  // Déchets : des tas commencent au bord des rues puis débordent sur la chaussée.
  const bags = new Batch(new THREE.IcosahedronGeometry(0.5, 0), lambert("#fff")), boxes = new Batch(new THREE.BoxGeometry(1, 0.7, 0.8), lambert("#fff"));
  const slots = zones.map((i) => {
    const [cx, cz] = nodeXZ(i), heaps: XZ[] = [], out: { batch: Batch; id: number }[] = [];
    for (let k = 0; heaps.length < 17 && k < 4000; k++) {
      const x = cx + (rand() - 0.5) * 7.4, z = cz + (rand() - 0.5) * 7.4, d = roadDistance(x, z);
      if (d > 0.24 && d < 0.46 && Math.hypot(x - cx, z - cz) > 0.9 && heaps.every((h) => Math.hypot(h[0] - x, h[1] - z) > 0.8)) heaps.push([x, z]);
    }
    for (let n = 0; n < TRASH; n++) {
      const heap = heaps[n % heaps.length], layer = Math.floor(n / heaps.length), spread = 0.12 + layer * 0.042, a = rand() * 6.28, d = Math.sqrt(rand()) * spread;
      const x = heap[0] + Math.cos(a) * d, z = heap[1] + Math.sin(a) * d, size = 0.15 + rand() * 0.13, batch = rand() < 0.68 ? bags : boxes;
      const y = base(x, z) + 0.05 + size * 0.3 + Math.max(0, spread - d) * 0.62 * rand();
      batch.add(x, y, z, size * 1.15, size * 0.95, size, batch === bags ? ["#1d2126", "#22262b", "#e9e7df", "#2f6fae", "#3a8f5a", "#c9c4b6"][Math.floor(rand() * 6)] : ["#a87a4a", "#c39256", "#d8483b", "#e0b33a", "#7f5a38"][Math.floor(rand() * 5)], rand() * 6, rand());
      out.push({ batch, id: batch.matrices.length - 1 });
    }
    return out;
  });
  // Bouchons des canaux : leur nombre suit l'obstruction du quartier.
  const plugs = zones.map(() => [] as number[]);
  for (const e of C.canals) {
    const [a, b] = canalLine(e);
    for (let k = 0; k < 130; k++) {
      const t = rand(), x = a[0] + (b[0] - a[0]) * t + (rand() - 0.5) * 0.28, z = a[1] + (b[1] - a[1]) * t + (rand() - 0.5) * 0.28, i = inZone(x, z), size = 0.11 + rand() * 0.09;
      if (i < 0) continue;
      bags.add(x, base(x, z) + 0.03, z, size, size * 0.6, size, ["#2a2f2c", "#e4e2da", "#3f7fb5", "#b9a26c", "#4b8a55"][Math.floor(rand() * 5)], rand() * 6);
      plugs[i].push(bags.matrices.length - 1);
    }
  }
  bags.build(scene);
  boxes.build(scene);
  const none = new THREE.Matrix4().makeScale(0, 0, 0), shownTrash = Array(9).fill(-1), shownPlug = Array(9).fill(-1), trash = Array(9).fill(0) as number[];
  function updateTrash(s: State) {
    let changed = false;
    for (const i of zones) {
      const n = Math.round(TRASH * Math.min(1, Math.max(0, (trash[i] - 200) / 1900))), q = Math.round(plugs[i].length * s.obs[i]);
      if (n !== shownTrash[i]) { slots[i].forEach(({ batch, id }, k) => batch.mesh.setMatrixAt(id, k < n ? batch.matrices[id] : none)); shownTrash[i] = n; changed = true; }
      if (q !== shownPlug[i]) { plugs[i].forEach((id, k) => bags.mesh.setMatrixAt(id, k < q ? bags.matrices[id] : none)); shownPlug[i] = q; changed = true; }
    }
    if (changed) bags.mesh.instanceMatrix.needsUpdate = boxes.mesh.instanceMatrix.needsUpdate = true;
  }

  // Glissements de terrain.
  const mud = new Batch(new THREE.DodecahedronGeometry(0.5, 0), lambert("#fff"));
  for (const p of range(576)) for (const n of range(5)) { const [x, z] = cellXZ(p), u = x + (rand() - 0.5) * 0.9, v = z + (rand() - 0.5) * 0.9, a = n ? 0.25 + rand() * 0.35 : 1.25; mud.add(n ? u : x, base(u, v) + (n ? 0.2 : 0), n ? v : z, a, n ? a : 0.5, a, n ? ["#8d8272", "#6f6557", "#7a4f30"][n % 3] : "#7b4a2b", rand() * 6, rand()); }
  mud.build(scene);

  // Pluie.
  const RAIN = 5200, rainGeometry = new THREE.BufferGeometry(), drops: number[] = [], ends: number[] = [];
  for (let n = 0; n < RAIN; n++) { const x = (rand() - 0.5) * 24, z = (rand() - 0.5) * 24, y = rand(); for (const e of [0, 1]) { drops.push(x, y, z); ends.push(e, zone(cellAt(x, z))); } }
  rainGeometry.setAttribute("position", new THREE.Float32BufferAttribute(drops, 3));
  rainGeometry.setAttribute("info", new THREE.Float32BufferAttribute(ends, 2));
  const rainPower = { value: Array(9).fill(0) as number[] };
  const rain = new THREE.LineSegments(rainGeometry, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTime: time, uRain: rainPower },
    vertexShader: `attribute vec2 info;uniform float uTime,uRain[9];varying float vA;void main(){float r=0.;for(int k=0;k<9;k++)if(k==int(info.y+.5))r=uRain[k];
      vA=step(fract(position.y*91.7),r)*.42;float y=fract(position.y-uTime*1.5)*9.;vec3 p=vec3(position.x-y*.05,y+info.x*.42,position.z);gl_Position=vA>0.?projectionMatrix*modelViewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);}`,
    fragmentShader: `varying float vA;void main(){gl_FragColor=vec4(.86,.93,1.,vA);}`,
  }));
  rain.frustumCulled = false;
  rain.renderOrder = 5;
  scene.add(rain);

  // Véhicules des secours.
  const shape = (parts: [number, number, number, number, number, number, string][]) => {
    const g = new THREE.Group();
    for (const [w, h, d, x, y, z, color] of parts) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lambert(color)); m.position.set(x, y, z); g.add(m); }
    return g;
  };
  const wheels: [number, number, number, number, number, number, string][] = [-0.17, 0.17].map((x) => [0.11, 0.11, 0.27, x, 0.055, 0, "#15181a"]);
  const looks: Record<string, () => THREE.Group> = {
    Technique: () => shape([...wheels, [0.56, 0.12, 0.25, 0, 0.13, 0, "#f08a24"], [0.18, 0.16, 0.24, 0.17, 0.26, 0, "#ffb347"], [0.3, 0.08, 0.2, -0.1, 0.23, 0, "#5b6166"], [0.42, 0.04, 0.05, -0.05, 0.37, 0, "#ffd44a"]]),
    Ambulance: () => shape([...wheels, [0.6, 0.27, 0.27, 0, 0.22, 0, "#ffffff"], [0.61, 0.05, 0.28, 0, 0.19, 0, "#e02a2a"], [0.16, 0.02, 0.05, -0.06, 0.365, 0, "#e02a2a"], [0.05, 0.02, 0.16, -0.06, 0.366, 0, "#e02a2a"], [0.07, 0.05, 0.2, 0.17, 0.38, 0, "#2c7cff"]]),
    Camion: () => shape([...wheels, [0.42, 0.3, 0.28, -0.12, 0.25, 0, "#3f9a4f"], [0.2, 0.24, 0.27, 0.22, 0.21, 0, "#f2f2ea"], [0.05, 0.34, 0.3, -0.34, 0.24, 0, "#2b6a38"]]),
    Bateau: () => shape([[0.66, 0.12, 0.28, 0, 0.09, 0, "#e8562c"], [0.5, 0.06, 0.2, 0, 0.16, 0, "#ffd9a8"], [0.16, 0.16, 0.18, -0.1, 0.24, 0, "#ffffff"]]),
    Bus: () => shape([...wheels, [0.86, 0.32, 0.29, 0, 0.25, 0, "#ffd033"], [0.78, 0.1, 0.295, 0, 0.31, 0, "#2a3b47"]]),
    Citerne: () => shape([...wheels, [0.5, 0.26, 0.26, -0.12, 0.25, 0, "#3f9bd8"], [0.2, 0.25, 0.27, 0.27, 0.21, 0, "#f4f4ef"]]),
    Fourgon: () => shape([...wheels, [0.68, 0.25, 0.28, 0, 0.21, 0, "#d3202a"], [0.5, 0.04, 0.09, -0.06, 0.37, 0, "#e9e9e4"], [0.07, 0.06, 0.2, 0.24, 0.37, 0, "#2c7cff"]]),
  };
  const vehicles = fleet.map((name) => { const g = looks[name](); g.traverse((o) => (o.castShadow = false)); g.scale.setScalar(1.25); scene.add(g); return { g, x: NaN, z: NaN, turn: 0 }; });
  const alarm = new Batch(new THREE.TorusGeometry(0.42, 0.035, 6, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial());
  range(12).forEach(() => alarm.add(0, 0, 0, 1, 1, 1, "#ff4b3a"));
  alarm.build(scene, false);
  function destination(s: State, v: number): XZ {
    const job = s.jobs.find((j) => j.v === v), a = nodeXZ(s.pos[v]), boat = fleet[v] === "Bateau";
    if (job?.travel) {
      const b = nodeXZ(job.next), t = 1 - job.travel / job.duration, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), x = a[0] + dx * t, z = a[1] + dz * t;
      if (boat) return Math.abs(dx) > 1 ? [x, z + canalOffset] : [x - canalOffset, z];
      return [x - (dz / l) * 0.17, z + (dx / l) * 0.17];
    }
    if (boat) return [a[0] + (v % 2 ? 0.45 : -0.45), a[1] + canalOffset];
    const angle = v * 0.785 + 0.39, far = 0.72 + (v > 7 ? 0.5 : 0);
    return [a[0] + Math.cos(angle) * far, a[1] + Math.sin(angle) * far];
  }

  // Circulation ordinaire et habitants.
  const cars = new Batch(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), lambert("#fff"));
  const PER = 7;
  roads.forEach(() => range(PER).forEach((k) => cars.add(0, 0, 0, 0, 0, 0, k % 3 ? "#f3c51f" : ["#e8e8e4", "#3a4b57", "#a83a30"][Math.floor(rand() * 3)])));
  cars.build(scene, false);
  const people = new Batch(new THREE.CapsuleGeometry(0.5, 1.2, 2, 6).translate(0, 1.1, 0), lambert("#fff")), WALK = 170, WAIT = 22;
  const walkers = range(WALK).map((k) => {
    const [cx, cz] = nodeXZ([7, 7, 7, 4, 1, 6, 8, 3, 5, 0, 2][k % 11]), a = rand() * 6.28, d = 0.9 + rand() * 2.8;
    people.add(0, 0, 0, 0, 0, 0, ["#c23f5b", "#e5a52f", "#2e78b7", "#3c9463", "#efe8d8", "#7d4ea0"][k % 6]);
    return { x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, a: rand() * 6.28, r: 0.15 + rand() * 0.35, v: 0.3 + rand() * 0.7 };
  });
  const victims = zones.flatMap((i) => range(WAIT).map((k) => { people.add(0, 0, 0, 0, 0, 0, "#ff3b2f"); const [x, z] = nodeXZ(i), a = k * 2.4, d = 0.85 + 0.12 * Math.sqrt(k) * 1.6; return { i, k, x: x + Math.cos(a) * d, z: z + Math.sin(a) * d }; }));
  people.build(scene, false);
  const waiting = Array(9).fill(0) as number[];

  // Équipements posés par le joueur, et tentes des refuges.
  const kit = (make: () => THREE.Group, dx: number, dz: number) => zones.map((i) => { const g = make(), [x, z] = nodeXZ(i); g.position.set(x + dx, ground(x + dx, z + dz), z + dz); g.visible = false; scene.add(g); return g; });
  const pumps = kit(() => shape([[0.42, 0.26, 0.3, 0, 0.2, 0, "#1f7fd1"], [0.16, 0.16, 0.16, 0.05, 0.4, 0, "#ffd23f"], [0.9, 0.08, 0.08, 0.55, 0.08, 0, "#20242a"]]), -0.95, 0.55);
  const generators = kit(() => shape([[0.5, 0.32, 0.32, 0, 0.18, 0, "#f2b51d"], [0.08, 0.3, 0.08, 0.15, 0.45, 0, "#33383c"]]), 0.95, 0.55);
  const shelters = kit(() => { const g = shape([[0.9, 0.05, 0.7, 0, 0.5, 0, "#55c7f2"], [0.05, 0.5, 0.05, -0.4, 0.25, -0.3, "#eee"], [0.05, 0.5, 0.05, 0.4, 0.25, -0.3, "#eee"], [0.05, 0.5, 0.05, -0.4, 0.25, 0.3, "#eee"], [0.05, 0.5, 0.05, 0.4, 0.25, 0.3, "#eee"]]); return g; }, 0.95, -0.75);
  const tents = new Batch(new THREE.ConeGeometry(0.24, 0.3, 4).rotateY(Math.PI / 4).translate(0, 0.15, 0), lambert("#fff"));
  for (const i of [0, 3]) for (const k of range(10)) { const [x, z] = nodeXZ(i), u = x + 0.95 + (k % 5) * 0.46, v = z - 0.95 - Math.floor(k / 5) * 0.5; tents.add(u, ground(u, v), v, 1, 1, 1, "#f4f1e6"); }
  tents.build(scene);

  // Barrières sur les routes coupées et couleurs du trafic.
  const barriers = new Batch(new THREE.BoxGeometry(0.18, 0.13, 0.05), lambert("#fff"));
  for (const e of C.roads) for (const t of [0.3, 0.7]) for (const k of range(4)) { const a = nodeXZ(from(e)), b = nodeXZ(e % 10), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), o = (k - 1.5) * 0.17, x = a[0] + dx * t - (dz / l) * o, z = a[1] + dz * t + (dx / l) * o; barriers.add(x, base(x, z) + 0.3, z, 1, 1, 1, k % 2 ? "#ffffff" : "#e3271c", Math.atan2(-dx, -dz)); }
  barriers.build(scene, false);
  const flows = C.roads.map((e) => { const m = new THREE.Mesh(ribbon(nodeXZ(from(e)), nodeXZ(e % 10), 0.5, 0.06), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })); m.visible = false; m.renderOrder = 3; scene.add(m); return m; });

  // Couche d'analyse, grille et cellule choisie, drapées sur le relief.
  const pixels = new Uint8Array(576 * 4), layerTexture = new THREE.DataTexture(pixels, 24, 24);
  layerTexture.magFilter = layerTexture.minFilter = THREE.LinearFilter;
  const drape = new THREE.PlaneGeometry(24, 24, 120, 120).rotateX(-Math.PI / 2), dp = drape.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < dp.count; k++) dp.setY(k, Math.max(SEA, ground(dp.getX(k), dp.getZ(k))) + 0.075);
  const overlay = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uMap: { value: layerTexture }, uGrid: { value: 0 }, uCell: { value: new THREE.Vector2(-9, -9) } },
    vertexShader: "varying vec2 vC;void main(){vC=position.xz+12.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `uniform sampler2D uMap;uniform float uGrid;uniform vec2 uCell;varying vec2 vC;void main(){vec4 c=texture2D(uMap,vC/24.);vec2 f=abs(fract(vC)-.5);float line=smoothstep(.46,.49,max(f.x,f.y));
      c=mix(c,vec4(1.,1.,1.,.4),line*uGrid);vec2 q=abs(vC-uCell-.5);float here=step(max(q.x,q.y),.5);c=mix(c,vec4(1.,.8,.3,.95),here*smoothstep(.4,.43,max(q.x,q.y)));gl_FragColor=c;}`,
  });
  const drapeMesh = new THREE.Mesh(drape, overlay);
  drapeMesh.renderOrder = 3;
  scene.add(drapeMesh);
  const ring = new THREE.Mesh(new THREE.RingGeometry(1, 1.06, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#ffbe59", transparent: true, opacity: 0.95, depthWrite: false, depthTest: false }));
  ring.renderOrder = 6;
  scene.add(ring);
  const pathMaterial = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: time }, vertexShader: "varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform float uTime;varying vec2 vU;void main(){float d=step(.4,fract(vU.y*1.6-uTime*1.2+abs(vU.x-.5)*.6));gl_FragColor=vec4(mix(vec3(.02,.2,.25),vec3(.16,1.,.8),d),.92);}" });
  const pathGroup = new THREE.Group();
  scene.add(pathGroup);
  let pathKey = "";
  function updatePath(path: number[]) {
    if (path.join() === pathKey) return;
    pathKey = path.join();
    for (const m of pathGroup.children) (m as THREE.Mesh).geometry.dispose();
    pathGroup.clear();
    path.slice(1).forEach((b, k) => { if (b === path[k]) return; const m = new THREE.Mesh(ribbon(nodeXZ(path[k]), nodeXZ(b), 0.26, 0.085), pathMaterial); m.renderOrder = 4; pathGroup.add(m); });
  }

  // Étiquettes HTML : lisibles à tout niveau de zoom et cliquables.
  const holder = document.createElement("div");
  holder.id = "labels";
  canvas.after(holder);
  holder.addEventListener("wheel", (e) => { e.preventDefault(); canvas.dispatchEvent(new WheelEvent("wheel", e)); }, { passive: false });
  const labels = zones.map((i) => {
    const b = document.createElement("button");
    b.innerHTML = icon(places[i]) + "<span>" + C.names[i] + "</span><small></small>";
    b.tabIndex = -1;
    b.onclick = () => select(node(i));
    holder.append(b);
    const [x, z] = nodeXZ(i);
    return { b, note: b.querySelector("small")!, at: new THREE.Vector3(x, base(x, z) + 0.75, z) };
  });

  // Caméra : glisser déplace, clic droit fait tourner, molette zoome.
  const controls = new MapControls(camera, canvas), home = { eye: new THREE.Vector3(0, 25.5, 26.5), look: new THREE.Vector3(0, 0.4, 1.1) };
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.12, zoomToCursor: true, minDistance: 6, maxDistance: 38, maxPolarAngle: 1.22, minPolarAngle: 0.15 });
  let goal: { eye: THREE.Vector3; look: THREE.Vector3 } | null = null;
  function scale(z: number) {
    const look = z === 1 ? home.look.clone() : controls.target.clone(), eye = z === 1 ? home.eye.clone() : camera.position.clone().sub(look);
    if (z === 1) { if (camera.aspect < 1.35) eye.sub(look).multiplyScalar(1.35 / camera.aspect).add(look); }
    else eye.setLength(Math.min(38, Math.max(6, eye.length() / z))).add(look);
    goal = { eye, look };
  }
  camera.position.copy(home.eye);
  controls.target.copy(home.look);
  controls.addEventListener("start", () => (goal = null));
  let down = [0, 0];
  const ray = new THREE.Raycaster();
  canvas.addEventListener("pointerdown", (e) => (down = [e.clientX, e.clientY]));
  canvas.addEventListener("click", (e) => {
    if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), camera);
    const hit = ray.intersectObject(world.terrain)[0], p = hit ? cellAt(hit.point.x, hit.point.z) : -1;
    if (p >= 0) select(p);
  });
  let quality = Math.min(devicePixelRatio, 1.75);
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(quality);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    for (const p of [flames, smoke]) p.m.uniforms.uScale.value = (h * quality) / (2 * Math.tan((camera.fov * Math.PI) / 360));
  };
  new ResizeObserver(resize).observe(canvas);

  let view: { s: State; p: number; layer: string; path: number[]; grid: boolean } | undefined, seen: State | undefined, layerKey = "", welcome = false;
  // Lumière : le soleil suit l'heure du jeu, la pluie assombrit la ville.
  let hourNow = 0, storm = 0;
  function light(s: State, dt: number) {
    const wet = Math.min(1, Math.max(...s.rain) / 20), target = welcome ? 26 : s.t;
    hourNow += (target - hourNow) * Math.min(1, dt * 1.5);
    storm += (wet - storm) * Math.min(1, dt * 1.5);
    const a = Math.PI * (0.12 + (hourNow / 48) * 0.74), height = Math.sin(a), low = 1 - smooth(0.35, 0.8, height);
    sun.position.set(Math.cos(a) * 26, 8 + height * 20, 13);
    sunDirection.value.copy(sun.position).normalize();
    sun.color.set("#fff3dc").lerp(new THREE.Color("#ff9e58"), low * 0.8);
    sun.intensity = (2.1 + height * 1.4) * (1 - 0.5 * storm);
    sky3.intensity = (1.35 + 0.5 * height) * (1 - 0.12 * storm);
    sky.value.set("#bfd9e6").lerp(new THREE.Color("#f0c195"), low * 0.55).lerp(new THREE.Color("#64727c"), storm * 0.85);
    day.value = 1 - 0.2 * storm - 0.12 * low;
    world.uniforms.night.value = Math.max(low * 0.8, storm * 0.7);
    (scene.background as THREE.Color).copy(sky.value);
    scene.fog!.color.copy(sky.value);
  }
  // Mise à jour à chaque nouveau tour.
  function arrive(s: State, jump: boolean) {
    waiting.fill(0);
    s.status.forEach((x, p) => { if (x === 1) waiting[origin[p]]++; });
    world.burn(s.burn);
    world.uniforms.power.value = s.e.slice();
    rainPower.value = s.rain.map((r) => Math.min(1, r / 26));
    rain.visible = s.rain.some(Boolean);
    updateFire(s);
    for (let p = 0; p < 576; p++) for (const n of range(5)) mud.mesh.setMatrixAt(p * 5 + n, s.debris[p] ? mud.matrices[p * 5 + n] : none);
    mud.mesh.instanceMatrix.needsUpdate = true;
    C.roads.forEach((e, k) => { const shut = !cap(s, e); for (const n of range(8)) barriers.mesh.setMatrixAt(k * 8 + n, shut ? barriers.matrices[k * 8 + n] : none); });
    barriers.mesh.instanceMatrix.needsUpdate = true;
    for (const i of zones) { pumps[i].visible = !!s.pump[i]; generators[i].visible = !!s.gen[i]; shelters[i].visible = !!s.cool[i]; }
    [0, 3].forEach((i, r) => range(10).forEach((k) => tents.mesh.setMatrixAt(r * 10 + k, k < Math.ceil(s.refuge[i] / 24) ? tents.matrices[r * 10 + k] : none)));
    tents.mesh.instanceMatrix.needsUpdate = true;
    if (jump) { water.set(s.w); s.trash.forEach((x, i) => (trash[i] = x)); vehicles.forEach((v) => (v.x = NaN)); }
    renderer.shadowMap.needsUpdate = true;
  }
  function analyse(s: State, layer: string) {
    const key = s.t + layer + s.trash[0] + s.m;
    if (key === layerKey && seen === s) return;
    layerKey = key;
    const value: Record<string, (i: number) => number> = { Risque: (i) => s.risk[i], "Électricité": (i) => 1 - s.e[i], Potable: (i) => 1 - s.q[i], "Déchets": (i) => Math.min(1, s.trash[i] / 2000), Terrain: (i) => s.sat[i], Drainage: (i) => s.obs[i] };
    for (const i of zones) { const v = value[layer]?.(i) ?? 0, c = [60 + 190 * Math.min(1, v * 2), 190 * (1 - v * 0.85), 90 * (1 - v)]; for (const p of area[i]) pixels.set([c[0], c[1], c[2], value[layer] ? 60 + 130 * v : 0], p * 4); }
    layerTexture.needsUpdate = true;
    C.roads.forEach((e, k) => { flows[k].visible = layer === "Trafic"; const q = s.queue[e]; (flows[k].material as THREE.MeshBasicMaterial).color.set(!cap(s, e) ? "#e02b20" : q >= 30 ? "#f39a1b" : "#19b58c"); });
  }

  const pose = new THREE.Object3D(), screen = new THREE.Vector3();
  let before = performance.now(), slow = 0, frames = 0;
  function put(b: Batch, k: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, turn = 0) {
    pose.position.set(x, y, z); pose.rotation.set(0, turn, 0); pose.scale.set(sx, sy, sz); pose.updateMatrix(); b.mesh.setMatrixAt(k, pose.matrix);
  }
  function frame(now: number) {
    requestAnimationFrame(frame);
    const gap = (now - before) / 1000, dt = Math.min(0.1, gap);
    before = now;
    if (!view || document.hidden || !canvas.clientWidth) return;
    // Baisse la définition si la machine ne suit pas.
    if (++frames > 40) { slow = slow * 0.95 + gap * 0.05; if (slow > 0.045 && quality > 0.65) { quality = Math.max(0.65, quality * 0.8); slow = 0; frames = 0; resize(); } }
    if (!calm) time.value += dt;
    const { s, p, layer, path, grid } = view, t = time.value, fresh = s !== seen;
    analyse(s, layer);
    if (fresh) { const jump = !seen || seen.m !== s.m || s.t !== seen.t + 1; if (jump) hourNow = s.t; arrive(s, jump); seen = s; }
    light(s, dt);
    let moving = fresh;
    const ease = 1 - Math.exp(-dt * 2.2);
    for (let k = 0; k < 576; k++) { const d = s.w[k] - water[k]; if (Math.abs(d) > 0.3) { water[k] += d * ease; moving = true; } }
    if (moving) updateFlood();
    for (const i of zones) trash[i] += (s.trash[i] - trash[i]) * ease;
    updateTrash(s);
    glow.forEach((l, n) => (l.intensity = (l.userData.power ?? 0) * (0.8 + 0.2 * Math.sin(t * 13 + n * 2) + 0.1 * Math.sin(t * 29))));

    vehicles.forEach((v, id) => {
      const [x, z] = destination(s, id), job = s.jobs.find((j) => j.v === id);
      if (Number.isNaN(v.x)) { v.x = x; v.z = z; }
      const dx = x - v.x, dz = z - v.z, d = Math.hypot(dx, dz), go = Math.min(d, dt * Math.max(1.2, d * 1.8));
      if (d > 0.02) { v.x += (dx / d) * go; v.z += (dz / d) * go; if (d > 0.1) { const a = Math.atan2(-dz, dx), turn = Math.atan2(Math.sin(a - v.turn), Math.cos(a - v.turn)); v.turn += turn * Math.min(1, dt * 7); } }
      const y = fleet[id] === "Bateau" ? Math.max(base(v.x, v.z) + 0.02, waterLevel(v.x, v.z)) + 0.015 * Math.sin(t * 2 + id) : base(v.x, v.z) + 0.045;
      v.g.position.set(v.x, y, v.z);
      v.g.rotation.y = v.turn;
      const size = job?.blocked ? 1 + 0.15 * Math.sin(t * 6) : 0;
      put(alarm, id, v.x, y + 0.08, v.z, size, size, size);
    });
    alarm.mesh.instanceMatrix.needsUpdate = true;
    roads.forEach((e, r) => {
      const a = nodeXZ(from(e)), b = nodeXZ(e % 10), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), open = cap(s, e), n = Math.min(PER, 1 + Math.floor(s.queue[e] / 9)), jam = s.queue[e] >= 30, turn = Math.atan2(-dz, dx);
      for (let k = 0; k < PER; k++) {
        const f = open && !jam ? (k / n + t * 0.05 + r * 0.37) % 1 : 0.88 - k * (0.42 / l), u = 0.1 + f * 0.8, x = a[0] + dx * u - (dz / l) * 0.16, z = a[1] + dz * u + (dx / l) * 0.16, on = k < n && waterDepth(x, z) < 0.13 ? 1 : 0;
        put(cars, r * PER + k, x, base(x, z) + 0.05, z, 0.27 * on, 0.13 * on, 0.14 * on, turn);
      }
    });
    cars.mesh.instanceMatrix.needsUpdate = true;
    walkers.forEach((w, k) => { const a = w.a + t * w.v, x = w.x + Math.cos(a) * w.r, z = w.z + Math.sin(a) * w.r, i = inZone(x, z), ok = i >= 0 && s.risk[i] < 0.08 && waterDepth(x, z) < 0.03 ? 0.085 : 0; put(people, k, x, ground(x, z), z, ok, ok * 0.95, ok); });
    victims.forEach((v, k) => { const on = v.k < Math.min(WAIT, Math.ceil(waiting[v.i] / 6)) ? 0.105 : 0; put(people, WALK + k, v.x, Math.max(ground(v.x, v.z), waterLevel(v.x, v.z) - 0.06) + on * 0.5 * Math.abs(Math.sin(t * 5 + v.k)), v.z, on, on, on); });
    people.mesh.instanceMatrix.needsUpdate = true;

    const i = zone(p), [nx, nz] = nodeXZ(i), pulse = 1.05 + 0.06 * Math.sin(t * 3);
    ring.visible = !welcome;
    ring.position.set(nx, base(nx, nz) + 0.1, nz);
    ring.scale.setScalar(pulse);
    overlay.uniforms.uGrid.value = grid ? 1 : 0;
    overlay.uniforms.uCell.value.set(p === node(i) || welcome ? -9 : p % 24, Math.floor(p / 24));
    updatePath(welcome ? [] : path);

    const start = document.body.classList.contains("welcome");
    if (start !== welcome) { welcome = start; holder.hidden = start; controls.enabled = !start; if (!start) { goal = null; scale(1); camera.position.copy(goal!.eye); controls.target.copy(goal!.look); } }
    if (welcome) {
      const a = -0.35 + 0.28 * Math.sin(t * 0.07);
      controls.target.set(-3.4, 0.9, 1.5);
      camera.position.set(-3.4 + Math.sin(a) * 19, 9.5, 1.5 + Math.cos(a) * 19);
      camera.lookAt(controls.target);
    } else {
      if (goal) { const k = 1 - Math.exp(-dt * 7); camera.position.lerp(goal.eye, k); controls.target.lerp(goal.look, k); if (camera.position.distanceTo(goal.eye) < 0.02) goal = null; }
      controls.target.x = Math.min(12, Math.max(-12, controls.target.x));
      controls.target.z = Math.min(12, Math.max(-12, controls.target.z));
      controls.update();
      labels.forEach(({ b, note, at }, k) => {
        screen.copy(at).project(camera);
        b.style.transform = `translate(-50%,-100%) translate(${((screen.x + 1) / 2) * canvas.clientWidth}px,${((1 - screen.y) / 2) * canvas.clientHeight}px)`;
        b.className = (k === i ? "chosen " : "") + (s.risk[k] > 0.1 ? "danger" : "");
        const text = [waiting[k] ? waiting[k] + " à secourir" : "", s.pump[k] ? "Pompe " + s.pump[k] : "", s.cool[k] ? "Fraîcheur " + s.cool[k] : "", s.gen[k] ? "Groupe " + s.gen[k] : "", s.refuge[k] ? s.refuge[k] + " / 240" : "", k === 5 && s.beds < 36 ? s.beds + " lits" : "", s.stable[k] ? "Stabilisé" : ""].filter(Boolean).slice(0, 2).join(" · ");
        if (note.textContent !== text) note.textContent = text;
      });
    }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  return {
    scale,
    draw(s: State, p: number, layer: string, path: number[], grid: boolean) { view = { s, p, layer, path, grid }; },
  };
}
