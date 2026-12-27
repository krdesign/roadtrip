// Abitacolo chiuso, mostrato solo nella vista Cockpit (muso verso +X, pilota a z<0).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function grain(base, spread) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const v = base + (Math.random() - 0.5) * spread;
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, 0.6 + Math.random(), 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  return t;
}

export function createCockpitShell() {
  const shell = new THREE.Group();
  const bump = grain(128, 120);
  const M = {
    leather: new THREE.MeshStandardMaterial({ color: 0x33353e, roughness: 0.58, bumpMap: bump, bumpScale: 0.6 }),
    soft: new THREE.MeshStandardMaterial({ color: 0x41444f, roughness: 0.75, bumpMap: bump, bumpScale: 0.4 }),
    black: new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.9 }),
    alu: new THREE.MeshStandardMaterial({ color: 0xb4b8be, metalness: 0.95, roughness: 0.28 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 0.95, roughness: 0.36 }),
    led: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.55, 0.08) }),
    cyan: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 0.9, 1.1) }),
    mirror: new THREE.MeshStandardMaterial({ color: 0x2b3a52, metalness: 1, roughness: 0.12 }),
  };
  function mesh(geo, mat, x, y, z) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = false;
    m.receiveShadow = true;
    shell.add(m);
    return m;
  }
  const box = (w, h, d, mat, x, y, z, r = 0.02) =>
    mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), mat, x, y, z);
  const bar = (a, b, rx, rz, mat) => {     // barra tra due punti (montanti)
    const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p);
    const m = box(rx, d.length(), rz, mat, 0, 0, 0, 0.03);
    m.position.copy(p).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  };

  // plancia: piano superiore, palpebra, fascia inferiore fino al pavimento
  box(0.3, 0.07, 1.62, M.leather, 0.6, 0.68, 0, 0.035);
  box(0.06, 0.008, 1.56, M.led, 0.45, 0.678, 0, 0.003);
  box(0.12, 0.34, 1.62, M.soft, 0.56, 0.475, 0, 0.04);
  box(0.16, 0.1, 1.62, M.black, 0.52, 0.29, 0, 0.03);
  box(0.02, 0.006, 1.5, M.alu, 0.497, 0.625, 0);
  // palpebra/supporto del quadro e delle date
  box(0.09, 0.05, 0.3, M.black, 0.45, 0.728, -0.3, 0.015);
  box(0.09, 0.035, 0.18, M.black, 0.45, 0.72, 0.075, 0.012);
  // bocchette
  for (const z of [-0.66, 0.02, 0.6, 0.71]) {
    box(0.015, 0.055, 0.1, M.black, 0.497, 0.57, z, 0.008);
    for (let i = 0; i < 3; i++) box(0.008, 0.005, 0.085, M.alu, 0.488, 0.555 + i * 0.017, z, 0.001);
  }
  // cassettino passeggero
  box(0.012, 0.13, 0.36, M.leather, 0.497, 0.43, 0.5, 0.006);
  box(0.012, 0.012, 0.07, M.alu, 0.488, 0.475, 0.5);
  // comandi centrali e console
  box(0.04, 0.16, 0.26, M.black, 0.49, 0.47, 0.1, 0.012);
  for (let i = 0; i < 3; i++) {
    const k = mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.025, 24), M.alu, 0.465, 0.445, 0.025 + i * 0.075);
    k.rotation.z = Math.PI / 2;
    box(0.006, 0.014, 0.003, M.led, 0.451, 0.457, 0.025 + i * 0.075, 0.001);
    box(0.008, 0.022, 0.055, i === 1 ? M.cyan : M.soft, 0.466, 0.515, 0.025 + i * 0.075, 0.004);
  }
  box(0.62, 0.06, 0.24, M.leather, 0.18, 0.39, 0.05, 0.02);
  for (const z of [-0.072, 0.172]) box(0.6, 0.008, 0.006, M.led, 0.18, 0.422, z, 0.002);

  // pavimento e paratie
  box(1.9, 0.05, 1.66, M.black, -0.3, 0.25, 0);

  for (const z of [-1, 1]) {   // portiere
    box(1.7, 0.6, 0.08, M.soft, -0.2, 0.56, z * 0.83, 0.03);
    box(1.7, 0.05, 0.11, M.leather, -0.2, 0.865, z * 0.81, 0.02);
    box(0.7, 0.06, 0.1, M.leather, -0.05, 0.57, z * 0.765, 0.025);
    box(1.4, 0.006, 0.006, M.led, -0.1, 0.72, z * 0.787, 0.002);
    box(0.09, 0.022, 0.012, M.alu, 0.2, 0.67, z * 0.785, 0.006);
    const sp = mesh(new THREE.TorusGeometry(0.085, 0.008, 8, 40), M.alu, 0.34, 0.45, z * 0.788);
    const cone = mesh(new THREE.CircleGeometry(0.08, 40), M.black, 0.34, 0.45, z * 0.787);
    if (z > 0) cone.rotation.y = Math.PI;
    sp.castShadow = false;
    // montanti
    bar([0.74, 0.69, z * 0.78], [0.08, 1.23, z * 0.68], 0.07, 0.09, M.leather);
    bar([0.71, 0.7, z * 0.72], [0.07, 1.215, z * 0.625], 0.008, 0.008, M.black);
    // specchietto esterno
    box(0.07, 0.085, 0.17, M.steel, 0.7, 0.8, z * 0.95, 0.035);
    box(0.004, 0.06, 0.14, M.mirror, 0.662, 0.8, z * 0.95, 0.002);
  }

  // tetto e retrovisore (nascosti in verticale: lì sopra stanno i contatori)
  const roof = [
    box(0.12, 0.07, 1.46, M.leather, 0.07, 1.27, 0, 0.03),
    box(0.6, 0.04, 1.46, M.black, -0.28, 1.31, 0),
    box(0.012, 0.06, 0.012, M.black, 0.18, 1.215, 0.1),
    box(0.03, 0.048, 0.16, M.black, 0.18, 1.175, 0.1, 0.02),
    box(0.004, 0.032, 0.135, M.mirror, 0.163, 1.175, 0.1, 0.002),
  ];
  shell.userData.roof = roof;

  // cofano in acciaio visto dal parabrezza
  const hood = new THREE.Shape([[0.76, 0.66], [1.5, 0.66], [2.22, 0.5], [2.22, 0.46], [0.76, 0.6]].map((p) => new THREE.Vector2(...p)));
  const geo = new THREE.ExtrudeGeometry(hood, { depth: 1.66, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 });
  geo.translate(0, 0, -0.83);
  mesh(geo, M.steel, 0, 0, 0);
  for (const z of [-0.42, 0.42]) box(0.72, 0.006, 0.014, M.black, 1.12, 0.676, z, 0.002);
  for (const z of [-0.79, 0.79]) box(1.3, 0.05, 0.09, M.steel, 1.42, 0.615, z, 0.02).rotation.z = -0.1;

  return shell;
}
