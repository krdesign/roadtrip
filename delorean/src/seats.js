// Sedile sportivo a guscio: fianchetti, trapunta, poggiatesta, cinture e guide. Guarda verso +X.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { quilt, carbonFibre, stitches } from './trim.js';

const V3 = THREE.Vector3;

export function createSeat(M) {
  const seat = new THREE.Group();
  const hide = new THREE.MeshStandardMaterial({ color: 0x23252c, roughness: 0.52 });
  const belt = new THREE.MeshStandardMaterial({ color: 0xd4520f, roughness: 0.75 });
  const cushion = quilt(3, 3), panel = quilt(3, 5), shell = carbonFibre(5, 5);
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = seat) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const box = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
  const roll = (pts, r, parent = seat) => {           // cordone imbottito con estremità tonde
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p)));
    add(new THREE.TubeGeometry(c, 40, r, 16, false), hide, 0, 0, 0, parent);
    for (const t of [0, 1]) add(new THREE.SphereGeometry(r, 16, 12), hide, 0, 0, 0, parent).position.copy(c.getPoint(t));
  };

  // seduta
  add(box(0.46, 0.07, 0.36, 0.03), hide, 0.02, -0.01, 0);
  add(box(0.36, 0.03, 0.25, 0.014), cushion, 0.02, 0.033, 0);
  for (const k of [1, -1]) {
    roll([[-0.2, 0.05, k * 0.19], [0.0, 0.052, k * 0.185], [0.2, 0.035, k * 0.17]], 0.043);
    stitches(seat, [[-0.18, 0.083, k * 0.155], [0.0, 0.085, k * 0.15], [0.19, 0.068, k * 0.137]]);
  }
  roll([[0.235, 0.012, -0.17], [0.255, 0.02, 0], [0.235, 0.012, 0.17]], 0.038);    // rinforzo sotto le ginocchia

  // schienale
  const back = new THREE.Group();
  back.position.set(-0.22, 0.02, 0);
  back.rotation.z = 0.24;
  seat.add(back);
  const outline = (grow) => {
    const s = new THREE.Shape();
    const w = [[0.19, 0.02], [0.215, 0.2], [0.245, 0.4], [0.2, 0.52], [0.13, 0.58]].map(([z, y]) => [z + grow, y]);
    s.moveTo(-w[0][0], w[0][1]);
    s.lineTo(w[0][0], w[0][1]);
    s.splineThru(w.slice(1).map((p) => new THREE.Vector2(...p)));
    s.lineTo(-w[4][0], w[4][1]);
    s.splineThru(w.slice(0, 4).reverse().map(([z, y]) => new THREE.Vector2(-z, y)));
    return s;
  };
  const slab = (grow, depth, mat, x) => {
    const g = new THREE.ExtrudeGeometry(outline(grow), { depth, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 20 });
    g.rotateY(Math.PI / 2);
    add(g, mat, x, 0, 0, back);
  };
  slab(0.012, 0.025, shell, -0.085);                 // guscio in carbonio
  slab(-0.012, 0.055, hide, -0.05);                  // imbottitura
  add(box(0.03, 0.4, 0.22, 0.014), panel, 0.022, 0.25, 0, back);
  for (const k of [1, -1]) {
    roll([[0.02, 0.05, k * 0.165], [0.05, 0.22, k * 0.18], [0.055, 0.38, k * 0.2], [0.015, 0.52, k * 0.15]], 0.042, back);
    stitches(back, [[0.062, 0.07, k * 0.13], [0.092, 0.22, k * 0.142], [0.097, 0.38, k * 0.162], [0.06, 0.5, k * 0.12]]);
    add(box(0.012, 0.05, 0.03, 0.006), M.chrome, 0.018, 0.485, k * 0.065, back);   // asole delle cinture
    // cintura a tre punti d'ancoraggio
    const path = [[0.02, 0.49, k * 0.065], [0.044, 0.4, k * 0.07], [0.042, 0.24, k * 0.055], [0.042, 0.09, k * 0.028]];
    for (let i = 1; i < path.length; i++) {
      const a = new V3(...path[i - 1]), d = new V3(...path[i]).sub(a);
      const m = add(new THREE.BoxGeometry(0.004, d.length() + 0.004, 0.026), belt, 0, 0, 0, back);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize());
    }
  }
  const buckle = add(new THREE.CylinderGeometry(0.032, 0.032, 0.018, 28), M.alu, 0.048, 0.085, 0, back);
  buckle.rotation.z = Math.PI / 2;
  add(new THREE.CylinderGeometry(0.012, 0.012, 0.024, 16), M.orange, 0.05, 0.085, 0, back).rotation.z = Math.PI / 2;

  // poggiatesta
  for (const k of [1, -1]) add(new THREE.CylinderGeometry(0.008, 0.008, 0.06, 10), M.chrome, -0.035, 0.6, k * 0.05, back);
  add(box(0.085, 0.11, 0.22, 0.04), hide, -0.02, 0.66, 0, back);
  add(box(0.02, 0.07, 0.15, 0.01), cushion, 0.022, 0.66, 0, back);
  add(box(0.004, 0.006, 0.09, 0.002), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.55, 0.08) }), 0.034, 0.66, 0, back);

  // guide e regolazione
  for (const k of [1, -1]) {
    add(box(0.46, 0.022, 0.035, 0.006), M.alu, 0, -0.088, k * 0.14);
    add(box(0.07, 0.05, 0.03, 0.006), M.dark, -0.12, -0.058, k * 0.14);
    add(box(0.07, 0.05, 0.03, 0.006), M.dark, 0.14, -0.058, k * 0.14);
  }
  add(new THREE.CylinderGeometry(0.03, 0.03, 0.016, 24), M.alu, -0.19, 0.0, 0.235).rotation.x = Math.PI / 2;
  return seat;
}
