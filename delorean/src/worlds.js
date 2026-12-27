// Tre ambientazioni che scorrono all'infinito: parcheggio 1985, piazza 1955, città 2055.
import * as THREE from 'three';
import { cityTime, brickFacade, concreteFacade, towerFacade, shopWindow, hologram } from './facades.js';

const LOOP = 126;
const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);

export const WORLDS = [
  {
    name: 'PARCHEGGIO · 1985',
    sky: { low: C(0x05080f), high: C(0x010208), glow: C(0xff6a20, 0.12), glow2: C(0x2060a0, 0.14) },
    fog: C(0x070a12), density: 0.018, sun: C(0xcfdcff), sunI: 2.2, hemi: C(0x9ab4e8), hemiI: 0.8,
  },
  {
    name: 'PIAZZA · 1955',
    sky: { low: C(0xd8784a, 0.55), high: C(0x2b4a86, 0.55), glow: C(0xffb050, 0.55), glow2: C(0xff6a80, 0.22) },
    fog: C(0x9a5f50, 0.55), density: 0.012, sun: C(0xffb070), sunI: 3.2, hemi: C(0xffd9b0), hemiI: 1.3,
  },
  {
    name: 'METROPOLI · 2055',
    sky: { low: C(0x1a0630), high: C(0x02010a), glow: C(0xff1f9a, 0.45), glow2: C(0x10d0ff, 0.3) },
    fog: C(0x180828), density: 0.016, sun: C(0x9ad8ff), sunI: 1.8, hemi: C(0xc080ff), hemiI: 1.1,
  },
];

function sign(text, color, w, h, k = 2.2, bg = null) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = Math.round((512 * h) / w);
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height); }
  g.font = `800 ${c.height * 0.62}px "Arial Narrow", Arial, sans-serif`;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color;
  g.fillText(text, 256, c.height / 2 + 2, 490);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: C(0xffffff, k), side: THREE.DoubleSide }));
}

export function createWorlds(scene, { skyU, sun, hemi }) {
  const mats = new Map();
  const std = (color, o = {}) => {
    const k = color + JSON.stringify(o);
    if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o }));
    return mats.get(k);
  };
  const lit = (color, k) => new THREE.MeshBasicMaterial({ color: C(color, k) });
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 12);
  const add = (parent, geo, mat, [x, y, z], [w, h, d]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.scale.set(w, h, d);
    parent.add(m);
    return m;
  };
  const box = (p, mat, pos, size) => add(p, boxGeo, mat, pos, size);
  const cyl = (p, mat, pos, r, h) => add(p, cylGeo, mat, pos, [r, h, r]);

  const groups = [], movers = [], spinners = [], flyers = [];
  const world = () => { const g = new THREE.Group(); scene.add(g); groups.push(g); movers.push([]); return g; };
  const mover = (i, x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    groups[i].add(g); movers[i].push(g);
    return g;
  };
  const rand = (a, b) => a + Math.random() * (b - a);

  const mall = concreteFacade(0x4a4452), glassFront = shopWindow();
  const bricks = [0x9c4a36, 0xc9a678, 0x5f8580, 0xbd7a48, 0x805a6c].map(brickFacade);
  const towers = [[0xff2a9d, 0x18d8ff], [0x18d8ff, 0x9a5cff], [0x9a5cff, 0xff2a9d], [0x35ff9a, 0x18d8ff]].map(([a, b]) => towerFacade(a, b));

  // ───── 1985: parcheggio di un centro commerciale ─────
  world();
  const pole = std(0x1c1f24, { metalness: 0.8, roughness: 0.4 });
  for (let i = 0; i < 14; i++) {
    const z = i % 2 ? 9 : -9, m = mover(0, i * 9 - 63, z);
    cyl(m, pole, [0, 3, 0], 0.08, 6);
    box(m, pole, [0, 6, 0], [0.12, 0.08, 1.4]);
    for (const s of [-0.6, 0.6]) box(m, lit(0xdfe9ff, 3), [0, 5.93, s], [0.4, 0.08, 0.4]);
  }
  const paints = [0x6b1d1d, 0x1d3a5f, 0x8a8f96, 0x2f4a32, 0xc9c4b4, 0x171a1f];
  for (let i = 0; i < 26; i++) {           // auto parcheggiate
    const z = (i % 2 ? 1 : -1) * rand(11, 14), m = mover(0, rand(-63, 63), z);
    const paint = std(paints[i % paints.length], { metalness: 0.7, roughness: 0.35 });
    box(m, paint, [0, 0.55, 0], [1.8, 0.45, 3.8]);
    box(m, std(0x0a1016, { metalness: 0.9, roughness: 0.1 }), [0, 1.0, -0.2], [1.65, 0.45, 2]);
    box(m, paint, [0, 1.24, -0.2], [1.67, 0.06, 1.7]);
    for (const x of [-0.85, 0.85]) for (const w of [-1.25, 1.25]) cyl(m, std(0x080808), [x, 0.33, w], 0.33, 0.24).rotation.z = Math.PI / 2;
  }
  for (const [x, z] of [[-42, -26], [0, -27], [42, -26]]) {   // centro commerciale
    const m = mover(0, x, z);
    box(m, mall, [0, 3, 0], [34, 6, 6]);
    box(m, glassFront, [0, 1.3, 3.02], [30, 1.8, 0.05]);
    for (let k = -14; k <= 14; k += 2.5) box(m, std(0x14121a), [k, 1.3, 3.06], [0.18, 2, 0.06]);
    box(m, lit(0xff3a50, 2.5), [0, 5.6, 3.05], [34, 0.08, 0.05]);
  }
  for (const x of [-30, 33]) {             // insegna
    const m = mover(0, x, -17);
    cyl(m, pole, [0, 3, 0], 0.18, 6);
    const s = sign('PINI GEMELLI', '#ffd23a', 7, 1.6, 2, '#10203a'); s.position.y = 6.6; m.add(s);
    const s2 = sign('CENTRO COMMERCIALE', '#7fe9ff', 6, 0.7); s2.position.set(0, 5.35, 0.05); m.add(s2);
  }
  {                                        // furgone del laboratorio
    const m = mover(0, 9, -8);
    box(m, std(0xb9bcc0, { metalness: 0.5, roughness: 0.45 }), [-0.5, 1.6, 0], [4.6, 2.3, 2.3]);
    box(m, std(0x9a1c14, { metalness: 0.5 }), [-0.5, 1.2, 1.17], [4.6, 0.22, 0.02]);
    box(m, std(0xb9bcc0, { metalness: 0.5 }), [2.4, 1.15, 0], [1.3, 1.4, 2.2]);
    for (const x of [-2, 1.9]) for (const z of [-1.05, 1.05]) cyl(m, std(0x080808), [x, 0.45, z], 0.45, 0.3).rotation.x = Math.PI / 2;
    const s = sign('LABORATORIO MOBILE', '#1a1a1a', 3.6, 0.55, 0.8); s.position.set(-0.5, 2.1, 1.18); m.add(s);
  }

  // ───── 1955: piazza di paese con torre dell'orologio ─────
  world();
  const shops = ['CAFFÈ', 'CINEMA', 'BARBIERE', 'DRUGSTORE', 'DISCHI', 'FORNAIO', 'RADIO TV'];
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? 1 : -1, x = Math.floor(i / 2) * 11.45 - 63, m = mover(1, x, side * 11);
    const h = rand(3.6, 6.4);
    box(m, bricks[i % bricks.length], [0, h / 2, side * 1.5], [9.6, h, 3]);
    box(m, std(0xefe3cc), [0, h + 0.12, side * 1.5], [10, 0.25, 3.3]);
    box(m, glassFront, [0, 1.15, -side * 0.02], [7.4, 1.6, 0.05]);
    for (let k = -3; k <= 3; k += 1.5) box(m, std(0x3a2a20), [k, 1.15, -side * 0.06], [0.12, 1.7, 0.05]);
    box(m, std(i % 3 ? 0xb4382a : 0x2f6a5a), [0, 2.25, -side * 0.45], [8, 0.12, 1]).rotation.x = side * 0.28;
    box(m, std(0x8a3a2a), [rand(-3, 3), h + 0.6, side * 1.8], [0.5, 1, 0.5]);          // comignolo
    box(m, std(0x6a5a4a), [rand(-3, 3), h + 0.45, side * 1.2], [1.4, 0.5, 0.9]);
    const s = sign(shops[i % shops.length], '#fff2d0', 3.6, 0.7, 1.4, '#3a1c14');
    s.position.set(0, 2.85, -side * 0.08); s.rotation.y = side > 0 ? Math.PI : 0; m.add(s);
  }
  for (let i = 0; i < 16; i++) {
    const m = mover(1, i * 7.9 - 63, (i % 2 ? 1 : -1) * 7.6);
    cyl(m, std(0x4a3020), [0, 1, 0], 0.14, 2);
    for (const [x, y, z, r] of [[0, 2.4, 0, 0.9], [0.4, 3, 0.2, 0.65], [-0.45, 2.9, -0.2, 0.6]])
      add(m, new THREE.IcosahedronGeometry(1, 1), std(0x46603a, { flatShading: true }), [x, y, z], [r, r, r]);
  }
  const iron = std(0x20302a, { metalness: 0.7, roughness: 0.4 });
  for (let i = 0; i < 18; i++) {           // lampioni d'epoca e idranti
    const z = (i % 2 ? 1 : -1) * 6.9, m = mover(1, i * 7 - 61, z);
    cyl(m, iron, [0, 1.6, 0], 0.05, 3.2); cyl(m, iron, [0, 0.2, 0], 0.13, 0.4);
    add(m, new THREE.SphereGeometry(1, 12, 8), lit(0xffd58a, 3), [0, 3.35, 0], [0.18, 0.22, 0.18]);
    cyl(m, std(0xb3261c), [2.4, 0.3, -Math.sign(z) * 0.3], 0.14, 0.6);
    add(m, new THREE.SphereGeometry(1, 10, 6), std(0xb3261c), [2.4, 0.62, -Math.sign(z) * 0.3], [0.16, 0.12, 0.16]);
  }
  const chrome = std(0xdfe2e6, { metalness: 1, roughness: 0.15 });
  for (let i = 0; i < 10; i++) {           // auto d'epoca parcheggiate
    const z = (i % 2 ? 1 : -1) * 6, m = mover(1, i * 12.6 - 60, z);
    const paint = std([0x7ac4c0, 0xd9534a, 0xf0e4c8, 0x35507a][i % 4], { metalness: 0.55, roughness: 0.25 });
    box(m, paint, [0, 0.55, 0], [3.4, 0.45, 1.5]);
    add(m, new THREE.SphereGeometry(1, 16, 10), paint, [-0.2, 0.8, 0], [1.1, 0.55, 0.7]);
    box(m, chrome, [1.72, 0.5, 0], [0.1, 0.16, 1.55]); box(m, chrome, [-1.72, 0.5, 0], [0.1, 0.16, 1.55]);
    for (const x of [-1.1, 1.1]) for (const dz of [-0.72, 0.72]) {
      cyl(m, std(0x0c0c0c), [x, 0.33, dz], 0.33, 0.2).rotation.x = Math.PI / 2;
      cyl(m, chrome, [x, 0.33, dz * 1.16], 0.15, 0.02).rotation.x = Math.PI / 2;
    }
  }
  const clockHands = [];
  for (const x of [-20, 43]) {             // torre dell'orologio
    const m = mover(1, x, -19);
    const stone = concreteFacade(0xd9cbb0);
    box(m, stone, [0, 4, 0], [14, 8, 4]);
    for (let k = -5; k <= 5; k += 2.5) cyl(m, std(0xf0e6d2), [k, 3, 2.3], 0.35, 6);
    box(m, stone, [0, 6.6, 2.2], [13, 0.9, 0.8]);
    box(m, stone, [0, 11, 0], [4.6, 6, 3.6]);
    add(m, new THREE.ConeGeometry(1, 1, 4), std(0x35524a), [0, 15.4, 0], [3.4, 2.8, 3.4]).rotation.y = Math.PI / 4;
    add(m, new THREE.CircleGeometry(1, 40), lit(0xfff0c8, 1.6), [0, 11.8, 1.83], [1.5, 1.5, 1]);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      box(m, std(0x151515), [Math.sin(a) * 1.25, 11.8 + Math.cos(a) * 1.25, 1.86], [0.07, 0.2, 0.02]).rotation.z = -a;
    }
    for (const [len, a] of [[0.75, -1.833], [1.15, -0.45]]) {   // ferme alle 10:04
      const hand = new THREE.Group(); hand.position.set(0, 11.8, 1.9); hand.rotation.z = a;
      box(hand, std(0x151515), [0, len / 2, 0], [0.11, len, 0.03]);
      m.add(hand); clockHands.push(hand);
    }
  }

  // ───── 2055: metropoli al neon ─────
  world();
  const neon = [0xff2a9d, 0x18d8ff, 0x9a5cff, 0x35ff9a];
  const tower = std(0x140f24, { metalness: 0.8, roughness: 0.25 });
  for (let i = 0; i < 44; i++) {
    const side = i % 2 ? 1 : -1, m = mover(2, rand(-63, 63), side * rand(10, 30));
    const h = rand(8, 30), w = rand(2.5, 5), n = neon[i % 4];
    box(m, towers[i % 4], [0, h / 2, 0], [w, h, w]);
    box(m, lit(n, 2), [0, h + 0.05, 0], [w * 1.04, 0.08, w * 1.04]);
    cyl(m, tower, [0, h + 1.2, 0], 0.05, 2.4);
    for (const x of [-w / 2, w / 2]) box(m, lit(n, 2.2), [x, h / 2, -side * (w / 2 + 0.01)], [0.07, h, 0.05]);
  }
  ['OLOCAFÈ', 'SKYWAY', 'NEOMODA', 'ROBOTAXI'].forEach((t, i) => {
    const side = i % 2 ? 1 : -1, m = mover(2, i * 31 - 55, side * 8.5);
    cyl(m, tower, [0, 2.2, 0], 0.1, 4.4);
    const s = sign(t, `#${neon[i].toString(16).padStart(6, '0')}`, 4, 1, 3); s.position.y = 4.9; s.rotation.y = side > 0 ? Math.PI : 0; m.add(s);
  });
  for (let i = 0; i < 5; i++) {            // portali luminosi sopra la strada
    const m = mover(2, i * 25 - 60, 0);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(7.4, 0.07, 8, 72), lit(neon[i % 3], 2.5));
    ring.rotation.y = Math.PI / 2; ring.position.y = 1.2; m.add(ring);
    spinners.push(ring);
  }
  for (let i = 0; i < 10; i++) {           // ologrammi pubblicitari
    const side = i % 2 ? 1 : -1, m = mover(2, i * 12.6 - 60, side * rand(8.6, 9.8));
    const h = new THREE.Mesh(new THREE.PlaneGeometry(rand(2.4, 3.6), rand(3.5, 5.5)), hologram(neon[i % 4], neon[(i + 1) % 4], i));
    h.position.y = rand(4, 7); h.rotation.y = side > 0 ? Math.PI + 0.5 : -0.5; m.add(h);
  }
  for (let i = 0; i < 14; i++) {           // traffico volante
    const f = new THREE.Group();
    box(f, tower, [0, 0, 0], [1.6, 0.4, 0.8]);
    box(f, lit(0x9fe8ff, 3), [0.82, 0, 0], [0.05, 0.12, 0.6]);
    box(f, lit(0xff3050, 3), [-0.82, 0, 0], [0.05, 0.12, 0.6]);
    f.position.set(rand(-50, 50), rand(4, 13), rand(-9, 9));
    f.userData.v = (i % 2 ? 1 : -1) * rand(5, 16);
    if (f.userData.v < 0) f.rotation.y = Math.PI;
    groups[2].add(f); flyers.push(f);
  }

  const far = [
    [towerFacade(0x6a3a10, 0x30486a, 0.18), 3, 9], [brickFacade(0x6a4038), 3, 8], [towers[1], 14, 46],
  ];
  far.forEach(([mat, lo, hi], k) => {
    const mesh = new THREE.InstancedMesh(boxGeo, mat, 90), d = new THREE.Object3D();
    for (let i = 0; i < 90; i++) {
      const a = (i / 90) * Math.PI * 2 + rand(-0.03, 0.03), r = rand(44, 62), h = rand(lo, hi);
      d.position.set(Math.cos(a) * r, h / 2, Math.sin(a) * r);
      d.scale.set(rand(2.5, 6), h, rand(2.5, 6)); d.rotation.y = -a;
      d.updateMatrix(); mesh.setMatrixAt(i, d.matrix);
    }
    groups[k].add(mesh);
  });
  const reflect = [lit(0xff9a30, 2.5), lit(0xf4ead0, 1.8), lit(0x18d8ff, 3)];
  for (let k = 0; k < 3; k++) for (let i = 0; i < 42; i++) {
    const z = (i % 2 ? 1 : -1) * 5.6, m = mover(k, Math.floor(i / 2) * 6 - 63, z);
    box(m, std(0x9a9da4), [0, 0.42, 0], [0.1, 0.84, 0.1]);
    box(m, reflect[k], [0, 0.74, 0], [0.13, 0.16, 0.13]);
  }

  let current = 0;
  function set(i) {
    current = i;
    const w = WORLDS[i];
    groups.forEach((g, k) => (g.visible = k === i));
    for (const k of ['low', 'high', 'glow', 'glow2']) skyU[k].value.copy(w.sky[k]);
    scene.fog.color.copy(w.fog);
    sun.color.copy(w.sun); sun.intensity = w.sunI;
    hemi.color.copy(w.hemi); hemi.intensity = w.hemiI;
  }

  function update(dt, t, v, explode) {
    cityTime.value = t;
    for (const m of movers[current]) { m.position.x -= v * dt; if (m.position.x < -LOOP / 2) m.position.x += LOOP; }
    if (current === 2) {
      for (const f of flyers) {
        f.position.x += (f.userData.v - v) * dt;
        f.position.x = ((((f.position.x + 60) % 120) + 120) % 120) - 60;
      }
      for (const r of spinners) r.rotation.x += dt * 0.3;
    }
    groups[current].visible = explode < 0.5;       // nella vista pezzi resta solo il laboratorio
    scene.fog.density = WORLDS[current].density * (1 - explode);
  }

  set(0);
  return { set, update, get index() { return current; } };
}
