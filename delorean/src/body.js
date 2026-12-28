// Carrozzeria: coupé a cuneo ispirata alla DMC-12, rivista in chiave futuristica.
// Superfici continue (sezioni interpolate), così spigoli e passaruota restano arrotondati. Muso verso +X.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V3 = THREE.Vector3;
export const WHEEL_X = [1.4, -1.32];

// spline monotona (Fritsch-Carlson): curve morbide senza gobbe
function spline(pts) {
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]));
  return (x) => {
    let i = 0;
    while (i < n - 2 && x > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = THREE.MathUtils.clamp((x - pts[i][0]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
    return pts[i][1] * (2 * t3 - 3 * t2 + 1) + m[i] * h * (t3 - 2 * t2 + t) + pts[i + 1][1] * (-2 * t3 + 3 * t2) + m[i + 1] * h * (t3 - t2);
  };
}

// ── scocca bassa ──
const X0 = -2.2, X1 = 2.26;
const halfW = spline([[X0, 0.84], [-2.1, 0.94], [-1.7, 0.99], [-1.2, 1.0], [-0.4, 0.96], [0.6, 0.96], [1.4, 0.99], [1.9, 0.95], [2.14, 0.89], [X1, 0.74]]);
const deck = spline([[X0, 0.86], [-2.1, 0.93], [-1.7, 0.95], [-0.9, 0.93], [0, 0.88], [0.8, 0.85], [1.4, 0.8], [1.9, 0.67], [2.14, 0.58], [X1, 0.5]]);
const sill = spline([[X0, 0.42], [-2.1, 0.31], [-1.7, 0.25], [1.9, 0.24], [2.14, 0.26], [X1, 0.33]]);
const archR = 0.4;
const floorAt = (x) => {
  let y = sill(x);
  for (const c of WHEEL_X) if (Math.abs(x - c) < archR) y = Math.max(y, 0.34 + Math.sqrt(archR * archR - (x - c) ** 2));
  return Math.min(y, deck(x) - 0.07);
};
const flare = (x) => WHEEL_X.reduce((s, c) => s + 0.035 * Math.exp(-(((x - c) / 0.34) ** 2)), 0);

// mezza sezione: dal centro sotto al centro sopra, [z, y]
function lowerSection(x) {
  const w = halfW(x) + flare(x), b = floorAt(x), top = deck(x), sh = Math.max(top - 0.07, b + 0.02);
  return [[0, b], [w * 0.5, b], [w * 0.86, b], [w * 0.95, b + 0.012], [w * 0.99, b + (sh - b) * 0.25], [w, b + (sh - b) * 0.55],
    [w * 0.985, b + (sh - b) * 0.85], [w * 0.955, sh], [w * 0.9, sh + (top - sh) * 0.7], [w * 0.74, top - 0.008], [w * 0.4, top + 0.004], [0, top + 0.008]];
}

// ── abitacolo (vetri e tetto) ──
const C0 = -1.72, C1 = 0.98;
const roofTop = spline([[C0, 0.955], [-1.3, 1.11], [-0.9, 1.255], [-0.5, 1.315], [-0.12, 1.29], [0.3, 1.13], [0.7, 0.95], [C1, 0.84]]);
function cabinSection(x) {
  const base = deck(x) - 0.035, top = Math.max(roofTop(x), base + 0.012), h = top - base;
  const wb = Math.min(halfW(x) * 0.9, 0.87), wt = wb * (1 - 0.3 * Math.min(1, h / 0.42));
  return [[wb, base], [wb * 0.985, base + h * 0.18], [(wb + wt) / 2 + 0.012, base + h * 0.55], [wt + 0.01, base + h * 0.86],
    [wt * 0.9, base + h * 0.965], [wt * 0.55, top - 0.004], [0, top]];
}

function sample(section, x, n) {
  const c = new THREE.CatmullRomCurve3(section(x).map(([z, y]) => new V3(0, y, z)), false, 'centripetal');
  return c.getSpacedPoints(n).map((p) => [p.z, p.y]);
}

// superficie fra x0 e x1; pick(x, j/n) sceglie il materiale di ogni faccia
function loft(section, x0, x1, nx, n, pick, materials, caps, isDoor) {
  const pos = [], uv = [], idx = [], groups = materials.map(() => []);
  const cut = [1, -1].map(() => materials.map(() => []));
  const ring = 2 * n + 1;
  for (let i = 0; i <= nx; i++) {
    const x = x0 + (x1 - x0) * (i / nx), half = sample(section, x, n);
    for (let k = 0; k < ring; k++) {
      const j = k <= n ? k : 2 * n - k, s = k <= n ? 1 : -1;
      pos.push(x, half[j][1], half[j][0] * s);
      uv.push(x * 0.45, k / ring * 3);
    }
  }
  for (let i = 0; i < nx; i++) {
    const x = x0 + (x1 - x0) * ((i + 0.5) / nx);
    for (let k = 0; k < ring - 1; k++) {
      const j = k < n ? k : 2 * n - k - 1;
      const a = i * ring + k, b = a + ring;
      // a z positiva la normale deve uscire dal fianco
      const u = (j + 0.5) / n;
      (isDoor(x, u) ? cut[k < n ? 0 : 1] : groups)[pick(x, u)].push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const fill = (target, lists) => {
    const out = [];
    lists.forEach((g, m) => { target.addGroup(out.length, g.length, m); for (const v of g) out.push(v); });
    target.setIndex(out);
  };
  // normali calcolate sulla superficie intera, così porte e scocca combaciano senza stacchi
  geo.setIndex([groups, ...cut].flatMap((lists) => lists.flat()));
  geo.computeVertexNormals();
  // cuce le normali dove l'anello si richiude
  const nor = geo.attributes.normal;
  for (let i = 0; i <= nx; i++) {
    const a = i * ring, b = a + ring - 1, v = new V3().fromBufferAttribute(nor, a).add(new V3().fromBufferAttribute(nor, b)).normalize();
    nor.setXYZ(a, v.x, v.y, v.z); nor.setXYZ(b, v.x, v.y, v.z);
  }
  fill(geo, groups);
  const doorGeos = cut.map((lists) => {
    const d = new THREE.BufferGeometry();
    for (const name of ['position', 'uv', 'normal']) d.setAttribute(name, geo.attributes[name]);
    fill(d, lists);
    return d;
  });
  const group = new THREE.Group();
  const main = new THREE.Mesh(geo, materials);
  main.castShadow = main.receiveShadow = true;
  group.add(main);
  group.userData = { geo, doorGeos };
  for (const [x, mat, dir] of caps) {
    const half = sample(section, x, n);
    const shape = new THREE.Shape();
    half.forEach(([z, y], j) => (j ? shape.lineTo(z, y) : shape.moveTo(z, y)));
    for (let j = n - 1; j >= 0; j--) shape.lineTo(-half[j][0], half[j][1]);
    const cap = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat);
    cap.rotation.y = dir * Math.PI / 2;
    cap.position.x = x;
    group.add(cap);
  }
  return group;
}

// punto sul fianco a una certa quota (per cornici, fughe e strisce LED)
function sideZ(section, x, y) {
  const s = sample(section, x, 60);
  let z = 0;
  for (let i = 1; i < s.length; i++) {
    const [z0, y0] = s[i - 1], [z1, y1] = s[i];
    if ((y - y0) * (y - y1) <= 0 && y1 !== y0) z = Math.max(z, z0 + (z1 - z0) * (y - y0) / (y1 - y0));
  }
  return z;
}

export function createBody(M, tailMat) {
  const g = new THREE.Group();
  const add = (geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const box = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
  const line = (pts, r, mat, parent = g) => {
    const m = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), pts.length * 4, r, 8, false), mat);
    parent.add(m);
    return m;
  };
  const along = (section, x0, x1, yOf, out, side, steps = 40) =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const x = x0 + (x1 - x0) * (i / steps), y = yOf(x);
      return [x, y, side * (sideZ(section, x, y) + out)];
    });
  const cyan = new THREE.MeshStandardMaterial({ color: 0x041014, emissive: 0x42d8ff, emissiveIntensity: 1.9, roughness: 0.2 });
  const amber = new THREE.MeshStandardMaterial({ color: 0x140a02, emissive: 0xff8a1c, emissiveIntensity: 2.4, roughness: 0.2 });

  // porte ad ali di gabbiano: la cerniera corre lungo il tetto
  const HY = 1.29, HZ = 0.15;
  const doors = [1, -1].map((s) => {
    const pivot = new THREE.Group(), inner = new THREE.Group();
    pivot.position.set(0, HY, s * HZ);
    inner.position.set(0, -HY, -s * HZ);      // dentro si ragiona in coordinate auto
    pivot.add(inner);
    g.add(pivot);
    return { pivot, inner, s };
  });
  const open = new THREE.MeshBasicMaterial({ visible: false });   // vano abitacolo: niente lamiera
  const lining = new THREE.MeshStandardMaterial({ color: 0x14161b, roughness: 0.7, side: THREE.BackSide });
  const trim = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.75, 0.1) });
  const hang = (geo, mat, parent) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // scocca: acciaio spazzolato, gonne scure, plancia interna nera
  const lower = loft(lowerSection, X0, X1, 260, 36,
    (x, u) => (u < 0.3 ? 1 : x > -0.95 && x < 0.8 && u > 0.82 ? 2 : 0),
    [M.steel, M.dark, open], [[X0, M.dark, -1], [X1, M.dark, 1]],
    (x, u) => x > -0.67 && x < 0.61 && u > 0.3 && u < 0.83);
  g.add(lower);
  hang(lower.userData.geo, [lining, lining, open], g);
  // vetri, tetto, montanti
  const cab = loft(cabinSection, C0, C1, 200, 30, (x, u) => {
    if (x < -0.8) return u < (x < -1.3 ? 0.34 : 0.6) && x < -0.82 ? 1 : u < 0.62 ? 1 : 0;   // montante C e lunotto
    if (x < -0.64) return 2;                                                                    // montante B
    if (x < -0.08) return u > 0.66 ? 1 : 0;                                                     // tetto
    return u > 0.6 && u < 0.68 ? 2 : 0;                                                         // montante A
  }, [M.glass, M.steel, M.dark], [], (x, u) => x > -0.64 && x < 0.6 && u < (x > -0.08 ? 0.6 : 0.86));
  g.add(cab);
  doors.forEach(({ inner, s }, i) => {
    const low = lower.userData.doorGeos[i];
    hang(low, [M.steel, M.dark, open], inner);
    hang(low, [lining, lining, open], inner);                                  // pannello interno
    hang(cab.userData.doorGeos[i], [M.glass, M.steel, M.dark], inner);
    // filo luminoso sul bordo interno, si vede a porta aperta
    line(along(lowerSection, -0.62, 0.56, () => 0.36, -0.012, s, 20), 0.006, trim, inner);
  });

  for (const s of [1, -1]) {
    const door = doors[s > 0 ? 0 : 1].inner;
    // fascia paracolpi, filo LED sulla linea di cintura, sottoscocca luminosa
    line(along(lowerSection, -2.12, -1.74, () => 0.52, 0.004, s, 12), 0.026, M.dark);
    line(along(lowerSection, -0.9, -0.67, () => 0.52, 0.004, s, 6), 0.026, M.dark);
    line(along(lowerSection, -0.66, 0.6, () => 0.52, 0.004, s, 16), 0.026, M.dark, door);
    line(along(lowerSection, 0.61, 0.98, () => 0.52, 0.004, s, 6), 0.026, M.dark);
    line(along(lowerSection, 1.82, 2.18, () => 0.45, 0.004, s, 12), 0.022, M.dark);
    for (const [x0, x1, parent] of [[-2.1, -0.67, g], [-0.66, 0.6, door], [0.61, 2.12, g]])
      line(along(lowerSection, x0, x1, (x) => deck(x) - 0.092, 0.006, s, 40), 0.007, cyan, parent);
    line(along(lowerSection, -0.86, 0.94, () => 0.265, 0.008, s, 20), 0.009, amber);
    // porta ad ali di gabbiano: fughe e taglio sul tetto
    for (const x of [0.6, -0.68]) line(Array.from({ length: 16 }, (_, i) => {
      const y = 0.29 + (deck(x) - 0.075 - 0.29) * (i / 15), xx = x + (i / 15) * (x > 0 ? 0.06 : -0.03);
      return [xx, y, s * (sideZ(lowerSection, xx, y) + 0.002)];
    }), 0.0045, M.rubber);
    line(along(lowerSection, -0.68, 0.6, () => 0.29, 0.002, s, 20), 0.0045, M.rubber);
    line(along(cabinSection, -0.64, 0.62, (x) => deck(x) - 0.005, 0.006, s, 30), 0.011, M.dark, door);
    line(Array.from({ length: 24 }, (_, i) => {
      const x = -0.64 + (1.3 * i) / 23, sec = cabinSection(x);
      return [x, sec[4][1] + 0.006, s * (sec[4][0] + 0.006)];
    }), 0.012, M.dark, door);
    // parafanghi: profilo scuro attorno alla ruota
    for (const c of WHEEL_X) line(Array.from({ length: 25 }, (_, i) => {
      const a = 0.06 + (i / 24) * (Math.PI - 0.12), x = c + Math.cos(a) * archR, y = 0.34 + Math.sin(a) * archR;
      return [x, y, s * (halfW(x) + flare(x)) * 0.99];
    }), 0.022, M.dark);
    // specchietto a camera
    line([[0.56, 0.86, s * 0.86], [0.55, 0.93, s * 1.08]], 0.014, M.dark, door);
    door.add(add(box(0.2, 0.065, 0.11, 0.032), M.steel, 0.54, 0.945, s * 1.11));
    door.add(add(box(0.012, 0.035, 0.08, 0.005), cyan, 0.438, 0.945, s * 1.11));
    // presa d'aria sul montante posteriore
    for (let i = 0; i < 4; i++) {
      const x = -1.12 - i * 0.07, y = deck(x) + 0.055 - i * 0.008;
      add(box(0.035, 0.012, 0.12, 0.005), M.dark, x, y, s * (sideZ(cabinSection, x, y) - 0.035));
    }
  }

  // cofano: nervatura centrale e fughe
  const onDeck = (x, z, lift = 0.01) => {
    const sec = lowerSection(x);
    const p = sec.slice(-4).reverse();
    let i = 0;
    while (i < p.length - 2 && Math.abs(z) > p[i + 1][0]) i++;
    const t = THREE.MathUtils.clamp((Math.abs(z) - p[i][0]) / (p[i + 1][0] - p[i][0]), 0, 1);
    return [x, THREE.MathUtils.lerp(p[i][1], p[i + 1][1], t) + lift, z];
  };
  for (const z of [-0.56, 0, 0.56]) line(Array.from({ length: 20 }, (_, i) => onDeck(1.0 + (1.1 * i) / 19, z, 0.004)), z ? 0.004 : 0.007, z ? M.rubber : M.chrome);
  for (const x of [1.0, 2.1]) line(Array.from({ length: 13 }, (_, i) => onDeck(x, -0.56 + (1.12 * i) / 12, 0.004)), 0.004, M.rubber);

  // lunotto: le famose lamelle, curve come il tetto
  for (let i = 0; i < 9; i++) {
    const x = -0.92 - i * 0.085, sec = cabinSection(x);
    const half = [sec[6], sec[5], sec[4]];
    const pts = [...half.slice().reverse(), ...half.slice(1)].map(([z, y], k) => [x, y + 0.022, (k < 2 ? -1 : 1) * z * 0.94]);
    line(pts, 0.017, M.dark);
  }
  for (const s of [1, -1]) line(Array.from({ length: 12 }, (_, i) => {
    const x = -0.88 - (0.78 * i) / 11, sec = cabinSection(x);
    return [x, sec[4][1] + 0.014, s * sec[4][0] * 0.96];
  }), 0.02, M.dark);

  // muso: mascherina nera, quattro fari rettangolari, griglia e marchio
  add(box(0.05, 0.15, 1.44, 0.024), M.rubber, X1 + 0.005, 0.42, 0);
  for (const s of [1, -1]) for (const z of [0.37, 0.57]) {
    add(box(0.02, 0.092, 0.172, 0.016), M.chrome, X1 + 0.028, 0.42, s * z);
    add(box(0.012, 0.07, 0.15, 0.012), M.dark, X1 + 0.038, 0.42, s * z);
    add(box(0.008, 0.016, 0.13, 0.004), M.head, X1 + 0.046, 0.44, s * z);
    add(box(0.008, 0.016, 0.13, 0.004), M.head, X1 + 0.046, 0.40, s * z);
  }
  for (let i = 0; i < 5; i++) add(box(0.012, 0.008, 0.5, 0.003), M.alu, X1 + 0.033, 0.375 + i * 0.022, 0);
  const badge = (w, h, x, y, dir) => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const q = c.getContext('2d');
    q.fillStyle = '#e9ecf2'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '900 50px system-ui, sans-serif';
    q.fillText('D M C', 128, 34);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = add(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true }), x, y, 0);
    m.rotation.y = dir * Math.PI / 2;
    m.castShadow = false;
  };
  badge(0.24, 0.06, X1 + 0.052, 0.42, 1);
  add(box(0.16, 0.035, 1.5, 0.016), M.dark, 2.19, 0.265, 0);
  add(box(0.02, 0.01, 1.1, 0.004), cyan, X1 + 0.012, 0.318, 0);

  // coda: pannello LED a blocchi, paraurti, due propulsori
  add(box(0.05, 0.27, 1.62, 0.04), M.rubber, X0 - 0.005, 0.69, 0);
  const panel = add(new THREE.PlaneGeometry(1.52, 0.19), tailMat, X0 - 0.034, 0.69, 0);
  panel.rotation.y = -Math.PI / 2;
  panel.castShadow = false;
  for (const z of [-0.5, -0.25, 0.25, 0.5]) add(box(0.012, 0.2, 0.012, 0.004), M.rubber, X0 - 0.038, 0.69, z);
  badge(0.26, 0.065, X0 - 0.046, 0.69, -1);
  add(box(0.12, 0.15, 1.76, 0.06), M.dark, X0 + 0.02, 0.44, 0);
  add(box(0.02, 0.1, 0.4, 0.008), M.alu, X0 - 0.045, 0.45, 0);
  for (const s of [1, -1]) {
    const pod = add(new THREE.CylinderGeometry(0.085, 0.1, 0.22, 32), M.alu, X0 - 0.06, 0.36, s * 0.55);
    pod.rotation.z = Math.PI / 2;
    add(new THREE.TorusGeometry(0.072, 0.016, 12, 36), M.hot, X0 - 0.172, 0.36, s * 0.55).rotation.y = Math.PI / 2;
    add(new THREE.CircleGeometry(0.066, 32), M.rubber, X0 - 0.171, 0.36, s * 0.55).rotation.y = -Math.PI / 2;
  }
  g.userData.doors = doors;
  return g;
}

// ruota a turbina carenata
export function createWheel(M, side) {
  const spin = new THREE.Group();
  const add = (geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    spin.add(m);
    return m;
  };
  const profile = [[0.245, -0.11], [0.3, -0.135], [0.332, -0.11], [0.343, -0.05], [0.343, 0.05], [0.332, 0.11], [0.3, 0.135], [0.245, 0.11]]
    .map((p) => new THREE.Vector2(...p));
  add(new THREE.LatheGeometry(profile, 56), M.rubber).rotation.x = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.25, 0.25, 0.18, 40), M.dark, 0, 0, -side * 0.02).rotation.x = Math.PI / 2;
  add(new THREE.TorusGeometry(0.247, 0.016, 12, 56), M.chrome, 0, 0, side * 0.115);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const blade = add(new RoundedBoxGeometry(0.17, 0.055, 0.022, 2, 0.01), M.alu, Math.cos(a) * 0.15, Math.sin(a) * 0.15, side * 0.112);
    blade.rotation.z = a + 0.5;
  }
  add(new THREE.SphereGeometry(0.085, 28, 16), M.chrome, 0, 0, side * 0.09).scale.z = 0.55;
  add(new THREE.TorusGeometry(0.205, 0.005, 8, 56), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.9, 2.6) }), 0, 0, side * 0.128);
  return spin;
}
