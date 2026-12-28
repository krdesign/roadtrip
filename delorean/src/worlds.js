// Tre ambientazioni che scorrono all'infinito: parcheggio 1985, piazza 1955, città 2055.
import * as THREE from 'three';
import { cityTime, shopWindow, hologram } from './facades.js';
import { textureSets, surface } from './textures.js';
import { createCity, rng, CITY_LOOP } from './city.js';

const C = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);

export const WORLDS = [
  {
    name: 'PARCHEGGIO · 1985',
    sky: { low: C(0x05080f), high: C(0x010208), glow: C(0xff6a20, 0.12), glow2: C(0x2060a0, 0.14) },
    fog: C(0x070a12), density: 0.018, sun: C(0xcfdcff), sunI: 2.2, hemi: C(0x9ab4e8), hemiI: 0.8,
  },
  {
    name: 'PIAZZA · 1955',
    sky: { low: C(0x0b1636), high: C(0x02040e), glow: C(0xffa84a, 0.16), glow2: C(0x4a6ad0, 0.2) },
    fog: C(0x0a1024), density: 0.015, sun: C(0xb8ccff), sunI: 1.7, hemi: C(0x7f98d8), hemiI: 0.8,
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
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: k, color: 0x111111, transparent: true, roughness: 0.3, side: THREE.DoubleSide }));
}

export function createWorlds(scene, { skyU, sun, hemi }) {
  const mats = new Map();
  const std = (color, o = {}) => {
    const k = color + JSON.stringify(o);
    if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o }));
    return mats.get(k);
  };
  const lit = (color, k) => std(0x000000, { emissive: color, emissiveIntensity: k, roughness: 0.25 });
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
    const g = new THREE.Group(); g.position.set(x, 0, z); g.userData.x0 = x;
    groups[i].add(g); movers[i].push(g);
    return g;
  };
  const rand = rng(7);                     // seme fisso anche per ologrammi e traffico
  const city = createCity(scene);

  const T = textureSets();
  const mall = surface(T.plaster, 3.2, { color: 0x6a6272 }), glassFront = shopWindow();

  // ───── 1985: parcheggio di un centro commerciale ─────
  world();
  const pole = std(0x1c1f24, { metalness: 0.8, roughness: 0.4 });
  for (const [x, z] of [[-72, -27], [-24, -28], [24, -27], [72, -28]]) {   // centro commerciale
    const m = mover(0, x, z);
    box(m, mall, [0, 3, 0], [34, 6, 6]);
    box(m, glassFront, [0, 1.3, 3.02], [30, 1.8, 0.05]);
    for (let k = -14; k <= 14; k += 2.5) box(m, std(0x14121a), [k, 1.3, 3.06], [0.18, 2, 0.06]);
    box(m, lit(0xff3a50, 2.5), [0, 5.6, 3.05], [34, 0.08, 0.05]);
  }
  for (const x of [-30, 33]) {             // insegna
    const m = mover(0, x, -23);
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
  const clockHands = [];
  for (const x of [0, 96]) {             // torre dell'orologio
    const m = mover(1, x, -19);
    const stone = surface(T.brick, 2.4, { color: 0xf0e2c8 });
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

  let current = 0;
  function set(i) {
    current = i;
    const w = WORLDS[i];
    groups.forEach((g, k) => (g.visible = k === i));
    for (const k of ['low', 'high', 'glow', 'glow2']) skyU[k].value.copy(w.sky[k]);
    scene.fog.color.copy(w.fog);
    sun.color.copy(w.sun); sun.intensity = w.sunI;
    hemi.color.copy(w.hemi); hemi.intensity = w.hemiI;
    city.setStyle(i);
  }

  let dist = 0;
  function update(dt, t, v) {
    dist += v * dt;
    city.update(dist);
    cityTime.value = t;
    // i monumenti seguono la stessa distanza dei blocchi, così restano nei loro varchi
    for (const m of movers[current]) m.position.x = ((((m.userData.x0 - dist + CITY_LOOP / 2) % CITY_LOOP) + CITY_LOOP) % CITY_LOOP) - CITY_LOOP / 2;
    if (current === 2) {
      for (const f of flyers) {
        f.position.x += (f.userData.v - v) * dt;
        f.position.x = ((((f.position.x + 60) % 120) + 120) % 120) - 60;
      }
      for (const r of spinners) r.rotation.x += dt * 0.3;
    }
    scene.fog.density = WORLDS[current].density;
  }

  set(0);
  // per misurare: accende e spegne tutto lo scenario
  const show = (v) => { groups[current].visible = v; city.group.visible = v; };
  return { set, update, show, get index() { return current; } };
}
