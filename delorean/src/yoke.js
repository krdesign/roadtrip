// Volante futuristico tipo Formula 1, senza pulsanti. Sagoma nel piano Y-Z, faccia verso -X (pilota).
import * as THREE from 'three';

function carbon() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    const horizontal = (x + y) % 4 < 2;
    const grad = g.createLinearGradient(x * 8, y * 8, x * 8 + (horizontal ? 0 : 8), y * 8 + (horizontal ? 8 : 0));
    grad.addColorStop(0, '#15161a'); grad.addColorStop(0.5, '#4a4d55'); grad.addColorStop(1, '#15161a');
    g.fillStyle = grad; g.fillRect(x * 8, y * 8, 8, 8);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(22, 22);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// metà destra del contorno, poi specchiata: così il volante è perfettamente simmetrico
function mirrored(path, start, curves) {
  path.moveTo(0, start);
  for (const c of curves) path.bezierCurveTo(...c);
  const pts = [[0, start], ...curves.map((c) => [c[4], c[5]])];
  for (let i = curves.length - 1; i >= 0; i--) {
    const [x1, y1, x2, y2] = curves[i], [px, py] = pts[i];
    path.bezierCurveTo(-x2, y2, -x1, y1, -px, py);
  }
  return path;
}

export function createYoke(M) {
  const yoke = new THREE.Group();
  const shape = mirrored(new THREE.Shape(), 0.078, [
    [0.05, 0.078, 0.08, 0.086, 0.11, 0.108],     // parte alta, leggermente ribassata al centro
    [0.14, 0.128, 0.19, 0.125, 0.2, 0.085],      // spalla
    [0.212, 0.035, 0.205, -0.045, 0.19, -0.085], // impugnatura
    [0.178, -0.115, 0.14, -0.118, 0.125, -0.092],
    [0.11, -0.068, 0.09, -0.078, 0.07, -0.088],
    [0.05, -0.096, 0.02, -0.096, 0, -0.096],     // base piatta
  ]);
  for (const k of [1, -1]) {                     // aperture per le mani
    const hole = new THREE.Path();
    hole.moveTo(k * 0.088, 0.062);
    hole.bezierCurveTo(k * 0.12, 0.09, k * 0.158, 0.092, k * 0.162, 0.062);
    hole.bezierCurveTo(k * 0.17, 0.02, k * 0.166, -0.035, k * 0.153, -0.062);
    hole.bezierCurveTo(k * 0.138, -0.082, k * 0.11, -0.045, k * 0.088, -0.048);
    hole.bezierCurveTo(k * 0.072, -0.03, k * 0.072, 0.035, k * 0.088, 0.062);
    shape.holes.push(hole);
  }
  const extrude = (sh, depth, bevel) => {
    const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 24 });
    geo.rotateY(-Math.PI / 2);
    geo.translate(depth / 2, 0, 0);
    return geo;
  };
  const add = (geo, mat, x = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.x = x;
    m.castShadow = m.receiveShadow = true;
    yoke.add(m);
    return m;
  };

  const weave = new THREE.MeshPhysicalMaterial({ map: carbon(), metalness: 0.5, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.12 });
  add(extrude(shape, 0.018, 0.007), weave);

  const grip = new THREE.MeshStandardMaterial({ color: 0x26272d, roughness: 0.92 });
  const tube = (pts, r, mat, x = 0) =>
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([z, y]) => new THREE.Vector3(0, y, z))), 48, r, 16, false), mat, x);
  const ball = new THREE.SphereGeometry(0.023, 16, 12);
  for (const k of [1, -1]) {
    const line = [[k * 0.17, 0.098], [k * 0.188, 0.062], [k * 0.19, 0.0], [k * 0.18, -0.055], [k * 0.167, -0.088]];
    tube(line, 0.023, grip);
    for (const [z, y] of [line[0], line[line.length - 1]]) add(ball, grip).position.set(0, y, z);
    tube([[k * 0.176, 0.085], [k * 0.19, 0.03], [k * 0.184, -0.04], [k * 0.171, -0.075]], 0.0022, M.orange, -0.023); // cucitura
    // palette del cambio dietro
    const paddle = add(new THREE.BoxGeometry(0.008, 0.11, 0.04), M.alu, 0.032);
    paddle.position.set(0.032, 0.01, k * 0.12);
    paddle.rotation.x = k * 0.12;
  }

  // nucleo centrale rialzato, liscio
  const hub = mirrored(new THREE.Shape(), 0.042, [
    [0.035, 0.042, 0.06, 0.04, 0.062, 0.02],
    [0.064, -0.005, 0.05, -0.045, 0.03, -0.055],
    [0.02, -0.06, 0.01, -0.06, 0, -0.06],
  ]);
  const gloss = new THREE.MeshPhysicalMaterial({ color: 0x0a0b0e, metalness: 0.7, roughness: 0.16, clearcoat: 1 });
  add(extrude(hub, 0.012, 0.005), gloss, -0.018);
  const rimPts = hub.getSpacedPoints(120).map((p) => new THREE.Vector3(0, p.y, p.x));
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 160, 0.0018, 8, true), M.alu, -0.031);

  const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.75, 0.1) });
  tube([[-0.04, 0.004], [0, -0.003], [0.04, 0.004]], 0.0024, led, -0.032);
  tube([[-0.085, 0.074], [-0.04, 0.066], [0, 0.064], [0.04, 0.066], [0.085, 0.074]], 0.0026, led, -0.018);
  return yoke;
}
