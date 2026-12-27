// Coupé a cuneo in acciaio inox, costruita pezzo per pezzo. Muso verso +X.
import * as THREE from 'three';
import { createCockpitShell } from './cockpit.js';
import { createYoke } from './yoke.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V3 = THREE.Vector3;

function brushedTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) {
    const l = 90 + Math.random() * 80;
    g.fillStyle = `rgba(${l},${l},${l},.45)`;
    g.fillRect(Math.random() * 512 - 100, Math.random() * 512, 60 + Math.random() * 200, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function createModel(dashTexture, timeUnit) {
  const brushed = brushedTexture();
  const M = {
    steel: new THREE.MeshPhysicalMaterial({ color: 0xe4e8ee, metalness: 0.92, roughness: 0.3, roughnessMap: brushed, bumpMap: brushed, bumpScale: 0.25, clearcoat: 0.25 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1c1e23, metalness: 0.55, roughness: 0.42 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0a1218, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.72 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.92 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe8e8ec, metalness: 1, roughness: 0.12 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x8a8e98, metalness: 0.9, roughness: 0.42 }),
    alu: new THREE.MeshStandardMaterial({ color: 0xaeb2b8, metalness: 0.95, roughness: 0.3 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xc7783f, metalness: 1, roughness: 0.3 }),
    red: new THREE.MeshStandardMaterial({ color: 0xc4200f, metalness: 0.6, roughness: 0.3 }),
    orange: new THREE.MeshStandardMaterial({ color: 0xe35e17, metalness: 0.7, roughness: 0.35 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.62 }),
    head: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.7, 2) }),
    disc: new THREE.MeshStandardMaterial({ color: 0x77787c, metalness: 1, roughness: 0.35, emissive: 0xff3a00, emissiveIntensity: 0 }),
    hot: new THREE.MeshStandardMaterial({ color: 0x4a4440, metalness: 0.9, roughness: 0.4, emissive: 0xff5a10, emissiveIntensity: 0 }),
  };

  const root = new THREE.Group();   // tutta l'auto
  const body = new THREE.Group();   // scocca (si inclina sulle sospensioni)
  const mech = new THREE.Group();   // meccanica
  const interior = new THREE.Group();
  root.add(body, mech, interior);
  const parts = [];                 // pezzi per la vista esplosa

  function part(obj, parent, explode) {
    parent.add(obj);
    parts.push({ obj, home: obj.position.clone(), explode: new V3(...explode), phase: parts.length });
    return obj;
  }
  function mesh(geo, mat, x = 0, y = 0, z = 0, parent) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  }
  const box = (w, h, d, r = 0.02) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
  const cyl = (r, h, seg = 24) => new THREE.CylinderGeometry(r, r, h, seg);
  const tube = (pts, r, seg = 40) =>
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(...p))), seg, r, 10, false);

  function edges(pts, r, mat, parent) {
    for (let i = 1; i < pts.length; i++) {
      const a = new V3(...pts[i - 1]), b = new V3(...pts[i]), d = b.clone().sub(a);
      const m = mesh(cyl(r, d.length() + r, 6), mat, 0, 0, 0, parent);
      m.position.copy(a).addScaledVector(d, 0.5);
      m.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize());
    }
  }
  function extrude(points, width, bevel = 0.04) {
    const s = new THREE.Shape(points.map((p) => new THREE.Vector2(p[0], p[1])));
    const geo = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3 });
    geo.translate(0, 0, -(width - bevel * 2) / 2);
    // UV in metri per la spazzolatura
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.45, (p.getY(i) + p.getZ(i)) * 0.9);
    geo.computeVertexNormals();
    return geo;
  }

  // ───── scocca ─────
  const arch = (cx, r = 0.43) => {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI;
      pts.push([cx + Math.cos(a) * r, 0.34 + Math.sin(a) * r]);
    }
    return pts;
  };
  // fiancate
  const side = [[2.2, 0.34], [2.22, 0.55], [1.5, 0.74], [0.75, 0.86], [-0.9, 0.93], [-2.02, 0.95], [-2.14, 0.82], [-2.14, 0.34],
    ...arch(-1.32).reverse(), [-0.82, 0.24], [0.9, 0.24], ...arch(1.4).reverse()];
  for (const z of [1, -1]) {
    const g = new THREE.Group();
    mesh(extrude(side, 0.2), M.steel, 0, 0, z * 0.86, g);
    mesh(box(1.75, 0.09, 0.05), M.dark, 0.04, 0.3, z * 0.975, g);       // minigonna
    mesh(box(4.0, 0.018, 0.012), M.dark, 0.02, 0.66, z * 0.963, g);     // linea di cintura
    part(g, body, [0, 0.05, z * 1.35]);
    // passaruota
    for (const cx of [1.4, -1.32]) {
      const a = mesh(new THREE.TorusGeometry(0.45, 0.028, 8, 32, Math.PI), M.dark, cx, 0.34, z * 0.955);
      part(a, body, [cx > 0 ? 0.3 : -0.3, 0.3, z * 1.6]);
    }
  }
  // cofano, ponte posteriore, paraurti
  part(mesh(extrude([[2.18, 0.52], [1.5, 0.75], [0.72, 0.87], [0.72, 0.8], [1.5, 0.66], [2.18, 0.46]], 1.56, 0.015), M.steel), body, [0.9, 0.95, 0]);
  for (let i = 0; i < 2; i++) part(mesh(box(1.1, 0.008, 0.015), M.dark, 1.42, 0.766, i ? 0.42 : -0.42), body, [0.9, 1.15, 0]).rotation.z = -0.165;
  part(mesh(extrude([[-1.42, 0.86], [-2.06, 0.88], [-2.08, 0.96], [-1.42, 0.94]], 1.56, 0.015), M.steel), body, [-0.9, 1.0, 0]);
  part(mesh(extrude([[2.0, 0.24], [2.26, 0.27], [2.27, 0.5], [2.0, 0.52]], 1.86, 0.05), M.dark), body, [1.35, -0.05, 0]);
  part(mesh(extrude([[-2.2, 0.3], [-1.92, 0.27], [-1.92, 0.56], [-2.22, 0.56]], 1.86, 0.05), M.dark), body, [-1.35, -0.05, 0]);
  part(mesh(box(0.2, 0.025, 1.9, 0.01), M.alu, 2.2, 0.245, 0), body, [1.6, -0.2, 0]);

  // fari LED e calandra
  const lights = new THREE.Group();
  for (const z of [1, -1]) {
    mesh(box(0.03, 0.028, 0.56, 0.01), M.head, 2.325, 0.47, z * 0.55, lights);
    for (let i = 0; i < 3; i++) mesh(box(0.02, 0.05, 0.09, 0.008), M.head, 2.325, 0.39, z * (0.42 + i * 0.13), lights);
  }
  part(lights, body, [1.9, 0.15, 0]);
  const grille = new THREE.Group();
  for (let i = 0; i < 6; i++) mesh(box(0.02, 0.012, 0.6, 0.004), M.chrome, 2.325, 0.3 + i * 0.033, 0, grille);
  part(grille, body, [2.2, 0.1, 0]);

  // fascia posteriore con griglia di LED (shader)
  const tailUniforms = { uTime: { value: 0 }, uBrake: { value: 0 } };
  const tailMat = new THREE.ShaderMaterial({
    uniforms: tailUniforms,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 vUv; uniform float uTime,uBrake;
      void main(){
        vec2 g=vec2(vUv.x*44.,vUv.y*5.); vec2 c=floor(g); vec2 f=fract(g)-.5;
        float dot_=step(max(abs(f.x),abs(f.y)),.36);
        float side=step(.25,abs(vUv.x-.5));
        vec3 col=mix(vec3(1.,.05,.02),vec3(1.,.55,.08),step(1.5,c.y)*step(c.y,3.5)*step(.33,abs(vUv.x-.5)));
        float flick=.92+.08*sin(uTime*30.+c.x*13.+c.y*7.);
        float inten=side*(1.6+uBrake*3.)*flick+(1.-side)*.06;
        gl_FragColor=vec4(col*dot_*inten+vec3(.012),1.);
      }`,
  });
  const tail = new THREE.Group();
  const panel = mesh(new THREE.PlaneGeometry(1.74, 0.2), tailMat, -2.195, 0.71, 0, tail);
  panel.rotation.y = -Math.PI / 2;
  mesh(box(0.03, 0.26, 1.82, 0.01), M.dark, -2.17, 0.71, 0, tail);
  part(tail, body, [-1.9, 0.2, 0]);
  const plate = mesh(box(0.03, 0.12, 0.42, 0.008), M.alu, -2.285, 0.45, 0);
  part(plate, body, [-2.3, 0, 0]);

  // abitacolo: parabrezza, tetto, lunotto, finestrini
  const windshield = extrude([[0.74, 0.86], [-0.08, 1.3], [-0.14, 1.27], [0.66, 0.85]], 1.5, 0.01);
  part(mesh(windshield, M.glass), body, [0.55, 1.45, 0]);
  part(mesh(extrude([[-0.08, 1.3], [-0.85, 1.32], [-0.87, 1.25], [-0.12, 1.24]], 1.5, 0.025), M.steel), body, [0, 2.05, 0]);
  part(mesh(extrude([[-0.85, 1.31], [-1.5, 0.97], [-1.56, 0.96], [-0.9, 1.25]], 1.42, 0.01), M.glass), body, [-0.7, 1.55, 0]);
  const louvres = new THREE.Group();
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const l = mesh(box(0.075, 0.018, 1.28, 0.006), M.dark, -0.9 - t * 0.66, 1.34 - t * 0.33, 0, louvres);
    l.rotation.z = 0.2;
  }
  for (const z of [1, -1]) mesh(tube([[-0.86, 1.34, z * 0.64], [-1.58, 0.98, z * 0.66]], 0.018, 4), M.dark, 0, 0, 0, louvres);
  part(louvres, body, [-1.0, 2.1, 0]);

  // porte ad ali di gabbiano (finestrino + montanti)
  const doors = [];
  for (const z of [1, -1]) {
    const hinge = new THREE.Group();
    hinge.position.set(-0.45, 1.31, z * 0.36);
    const d = new THREE.Group();
    d.position.set(0.45, -1.31, -z * 0.36);
    hinge.add(d);
    const win = extrude([[0.6, 0.9], [-0.1, 1.27], [-0.82, 1.28], [-1.3, 0.96]], 0.02, 0.004);
    mesh(win, M.glass, 0, 0, z * 0.79, d);
    edges([[0.68, 0.87, z * 0.8], [-0.08, 1.29, z * 0.77], [-0.84, 1.31, z * 0.77], [-1.45, 0.97, z * 0.8]], 0.03, M.steel, d);
    mesh(box(0.06, 0.4, 0.04), M.dark, -0.45, 1.1, z * 0.8, d);
    mesh(box(0.2, 0.1, 0.16, 0.035), M.steel, 0.66, 0.96, z * 1.04, d);   // specchietto
    mesh(box(0.08, 0.02, 0.14), M.dark, 0.66, 0.91, z * 0.95, d);
    part(hinge, body, [0, 1.0, z * 1.15]);
    doors.push({ hinge, z });
  }

  // ───── telaio, ruote, sospensioni ─────
  const chassis = new THREE.Group();
  for (const z of [0.34, -0.34]) {
    mesh(box(3.5, 0.09, 0.1), M.iron, 0, 0.22, z, chassis);
    mesh(box(0.1, 0.09, 0.62), M.iron, z > 0 ? 1.4 : -1.32, 0.26, 0, chassis);
  }
  for (const x of [-0.7, 0, 0.75]) mesh(box(0.08, 0.06, 1.45), M.iron, x, 0.22, 0, chassis);
  mesh(box(2.0, 0.03, 1.5), M.dark, 0.05, 0.19, 0, chassis);
  part(chassis, mech, [0, -0.1, 0]);

  const wheels = [], springs = [], calipers = [];
  class Helix extends THREE.Curve {
    getPoint(t, o = new V3()) { const a = t * Math.PI * 2 * 7; return o.set(Math.cos(a) * 0.075, t * 0.32, Math.sin(a) * 0.075); }
  }
  for (const [x, z] of [[1.4, 1], [1.4, -1], [-1.32, 1], [-1.32, -1]]) {
    const rear = x < 0;
    const spin = new THREE.Group();
    const tyreProfile = [[0.245, -0.11], [0.31, -0.13], [0.338, -0.1], [0.342, 0], [0.338, 0.1], [0.31, 0.13], [0.245, 0.11]]
      .map((p) => new THREE.Vector2(...p));
    mesh(new THREE.LatheGeometry(tyreProfile, 48), M.rubber, 0, 0, 0, spin).rotation.x = Math.PI / 2;
    for (let i = 0; i < 36; i++) {      // tasselli battistrada
      const a = (i / 36) * Math.PI * 2;
      const t = mesh(box(0.012, 0.03, 0.2, 0.003), M.dark, Math.cos(a) * 0.341, Math.sin(a) * 0.341, 0, spin);
      t.rotation.z = a + Math.PI / 2;
    }
    mesh(new THREE.TorusGeometry(0.245, 0.018, 10, 48), M.chrome, 0, 0, z * 0.11, spin);
    mesh(cyl(0.24, 0.16, 32), M.dark, 0, 0, -z * 0.02, spin).rotation.x = Math.PI / 2;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const s = mesh(box(0.19, 0.03, 0.03, 0.01), M.alu, Math.cos(a) * 0.14, Math.sin(a) * 0.14, z * 0.1, spin);
      s.rotation.z = a + 0.14;
    }
    mesh(cyl(0.065, 0.05), M.chrome, 0, 0, z * 0.11, spin).rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      mesh(cyl(0.011, 0.03, 8), M.iron, Math.cos(a) * 0.04, Math.sin(a) * 0.04, z * 0.14, spin).rotation.x = Math.PI / 2;
    }
    spin.position.set(x, 0.34, z * 0.84);
    part(spin, mech, [rear ? -0.55 : 0.55, 0, z * 1.55]);
    wheels.push({ spin, rear });

    const disc = new THREE.Group();
    mesh(cyl(0.19, 0.035, 40), M.disc, 0, 0, 0, disc).rotation.x = Math.PI / 2;
    mesh(cyl(0.08, 0.09, 24), M.iron, 0, 0, 0, disc).rotation.x = Math.PI / 2;
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, r = i % 2 ? 0.15 : 0.12;
      mesh(cyl(0.011, 0.04, 8), M.dark, Math.cos(a) * r, Math.sin(a) * r, 0, disc).rotation.x = Math.PI / 2;
    }
    disc.position.set(x, 0.34, z * 0.72);
    part(disc, mech, [rear ? -0.45 : 0.45, 0, z * 1.05]);
    wheels.push({ spin: disc, rear });
    const cal = mesh(box(0.1, 0.16, 0.08, 0.03), M.orange, x - 0.17, 0.39, z * 0.72);
    part(cal, mech, [rear ? -0.75 : 0.75, 0.3, z * 0.95]);
    calipers.push(cal);

    const sus = new THREE.Group();
    sus.position.set(x, 0.36, z * 0.56);
    mesh(cyl(0.028, 0.34, 12), M.chrome, 0, 0.16, 0, sus);
    mesh(cyl(0.045, 0.17, 12), M.dark, 0, 0.08, 0, sus);
    const spring = mesh(new THREE.TubeGeometry(new Helix(), 180, 0.014, 8), M.red, 0, 0, 0, sus);
    part(sus, mech, [rear ? -0.15 : 0.15, 1.05, z * 0.55]);
    springs.push({ spring, rear });

    const arm = new THREE.Group();
    for (const dx of [-0.2, 0.2]) mesh(tube([[x + dx, 0.24, z * 0.34], [x, 0.3, z * 0.7]], 0.022, 4), M.iron, 0, 0, 0, arm);
    part(arm, mech, [rear ? -0.2 : 0.2, -0.05, z * 0.7]);
  }

  // ───── motore V6 posteriore con albero, bielle e pistoni ─────
  const engine = new THREE.Group();
  engine.position.set(-1.5, 0.45, 0);
  mech.add(engine);
  parts.push({ obj: engine, home: engine.position.clone(), explode: new V3(-1.15, 0.55, 0), phase: 90 });

  const crank = new THREE.Group();
  engine.add(crank);
  mesh(cyl(0.028, 0.66, 12), M.chrome, 0, 0, 0, crank).rotation.x = Math.PI / 2;
  const pistons = [];
  const throwR = 0.045, rodL = 0.17;
  for (let i = 0; i < 6; i++) {
    const bank = i % 2 ? 1 : -1;
    const zc = -0.22 + Math.floor(i / 2) * 0.22 + (bank > 0 ? 0.035 : -0.035);
    const phase = (i * Math.PI * 2) / 3;
    const tilt = bank * 0.7;
    const web = new THREE.Group();
    web.position.z = zc; web.rotation.z = -phase; crank.add(web);
    mesh(box(0.035, 0.1, 0.02, 0.008), M.iron, 0, 0.018, 0, web);
    mesh(cyl(0.02, 0.05, 10), M.chrome, 0, throwR, 0, web).rotation.x = Math.PI / 2;

    const bankG = new THREE.Group();
    bankG.rotation.z = -tilt; bankG.position.z = zc; engine.add(bankG);
    const piston = new THREE.Group(); bankG.add(piston);
    mesh(cyl(0.062, 0.07, 20), M.alu, 0, 0, 0, piston);
    for (const y of [0.012, 0.026]) mesh(new THREE.TorusGeometry(0.063, 0.003, 6, 24), M.dark, 0, y, 0, piston).rotation.x = Math.PI / 2;
    const rod = mesh(box(0.022, rodL, 0.018, 0.006), M.chrome, 0, 0, 0, bankG);
    // canna trasparente
    mesh(new THREE.CylinderGeometry(0.067, 0.067, 0.17, 24, 1, true), M.glass, 0, 0.19, 0, bankG);
    const head = mesh(box(0.16, 0.055, 0.15, 0.015), M.iron, 0, 0.31, 0, bankG);
    const valves = [];
    for (const dx of [-0.028, 0.028]) {
      const v = new THREE.Group(); bankG.add(v); v.position.x = dx;
      mesh(cyl(0.008, 0.09, 8), M.chrome, 0, 0.3, 0, v);
      mesh(cyl(0.022, 0.008, 14), M.copper, 0, 0.262, 0, v);
      valves.push(v);
    }
    const flash = mesh(new THREE.SphereGeometry(0.045, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(8, 3, 0.6), transparent: true, opacity: 0 }), 0, 0.26, 0, bankG);
    flash.castShadow = false;
    pistons.push({ piston, rod, valves, flash, head, phase, tilt, i });

    // collettore di scarico
    mesh(tube([[bank * 0.2, 0.2, zc], [bank * 0.32, 0.03, zc], [bank * 0.22, -0.12, zc * 0.5], [-0.3, -0.12, bank * 0.28]], 0.022, 24), M.hot, 0, 0, 0, engine);
  }
  mesh(box(0.24, 0.1, 0.6, 0.035), M.iron, 0, -0.11, 0, engine);
  const intake = new THREE.Group();
  mesh(box(0.2, 0.08, 0.5, 0.035), M.alu, 0, 0.3, 0, intake);
  for (let i = 0; i < 7; i++) mesh(box(0.22, 0.012, 0.02, 0.004), M.red, 0, 0.345, -0.21 + i * 0.07, intake);
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1, z = -0.2 + Math.floor(i / 2) * 0.2;
    mesh(tube([[0, 0.3, z], [s * 0.14, 0.36, z], [s * 0.22, 0.26, z]], 0.026, 16), M.alu, 0, 0, 0, intake);
  }
  intake.position.set(-1.5, 0.48, 0);
  part(intake, mech, [-1.15, 1.35, 0]);

  // pulegge, cinghia, volano
  const pulleys = [];
  const belt = new THREE.Group();
  for (const [x, y, r] of [[0, 0, 0.085], [0.17, 0.2, 0.052], [-0.17, 0.19, 0.052]]) {
    const p = new THREE.Group(); p.position.set(x, y, 0); belt.add(p);
    mesh(cyl(r, 0.04, 28), M.alu, 0, 0, 0, p).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) mesh(box(r * 1.6, 0.012, 0.05, 0.003), M.dark, 0, 0, 0, p).rotation.z = (i * Math.PI) / 4;
    pulleys.push({ p, r });
  }
  mesh(tube([[0, -0.09, 0], [0.09, -0.02, 0], [0.225, 0.21, 0], [0.16, 0.255, 0], [0, 0.22, 0], [-0.16, 0.245, 0], [-0.225, 0.19, 0], [-0.09, -0.02, 0], [0, -0.09, 0]], 0.011, 80), M.rubber, 0, 0, 0, belt);
  belt.position.set(-1.5, 0.45, 0.39);
  part(belt, mech, [-1.15, 0.55, 0.75]);

  function gear(r, teeth, mat) {
    const g = new THREE.Group();
    mesh(cyl(r, 0.045, 40), mat, 0, 0, 0, g).rotation.x = Math.PI / 2;
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2;
      mesh(box(0.022, 0.016, 0.043, 0.003), mat, Math.cos(a) * (r + 0.008), Math.sin(a) * (r + 0.008), 0, g).rotation.z = a;
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      mesh(cyl(r * 0.16, 0.05, 12), M.dark, Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, 0, g).rotation.x = Math.PI / 2;
    }
    return g;
  }
  const flywheel = gear(0.15, 48, M.iron);
  flywheel.position.set(-1.5, 0.45, -0.38);
  part(flywheel, mech, [-1.15, 0.55, -0.75]);

  // cambio: coppie di ingranaggi
  const gears = [];
  const gearbox = new THREE.Group();
  const pairs = [[0.11, 0.055], [0.095, 0.07], [0.083, 0.082], [0.068, 0.097], [0.058, 0.107]];
  pairs.forEach(([a, b], i) => {
    const z = -0.14 + i * 0.07;
    const g1 = gear(a, Math.round(a * 230), M.copper); g1.position.set(0, 0.085, z);
    const g2 = gear(b, Math.round(b * 230), M.chrome); g2.position.set(0, -0.085, z);
    gearbox.add(g1, g2);
    gears.push({ g: g1, k: 1 }, { g: g2, k: -a / b });
  });
  for (const y of [0.085, -0.085]) mesh(cyl(0.018, 0.42, 10), M.iron, 0, y, 0, gearbox).rotation.x = Math.PI / 2;
  gearbox.position.set(-1.0, 0.42, 0);
  part(gearbox, mech, [-0.25, 1.15, 0]);

  // semiassi
  const axles = [];
  for (const z of [1, -1]) {
    const a = new THREE.Group();
    mesh(cyl(0.025, 0.5, 10), M.chrome, 0, 0, 0, a).rotation.x = Math.PI / 2;
    for (const e of [-0.2, 0.2]) mesh(cyl(0.05, 0.08, 8), M.dark, 0, 0, e, a).rotation.x = Math.PI / 2;
    a.position.set(-1.32, 0.34, z * 0.44);
    part(a, mech, [-0.1, -0.02, z * 0.6]);
    axles.push(a);
  }

  // turbine e scarichi
  const turbines = [];
  for (const z of [1, -1]) {
    const t = new THREE.Group();
    mesh(new THREE.TorusGeometry(0.075, 0.035, 12, 32), M.alu, 0, 0, 0, t).rotation.y = Math.PI / 2;
    const fan = new THREE.Group(); t.add(fan);
    for (let i = 0; i < 9; i++) {
      const h = new THREE.Group(); h.rotation.x = (i / 9) * Math.PI * 2; fan.add(h);
      mesh(box(0.012, 0.055, 0.028, 0.004), M.chrome, 0, 0.033, 0, h).rotation.y = 0.6;
    }
    t.position.set(-1.82, 0.42, z * 0.27);
    part(t, mech, [-1.6, 0.1, z * 0.75]);
    turbines.push(fan);
    const ex = new THREE.Group();
    mesh(tube([[-1.82, 0.38, z * 0.27], [-1.98, 0.34, z * 0.42], [-2.2, 0.34, z * 0.5]], 0.05), M.hot, 0, 0, 0, ex);
    mesh(new THREE.TorusGeometry(0.062, 0.014, 10, 24), M.chrome, -2.22, 0.34, z * 0.5, ex).rotation.y = Math.PI / 2;
    part(ex, mech, [-2.0, -0.05, z * 0.25]);
  }
  const radiator = new THREE.Group();
  for (let i = 0; i < 26; i++) mesh(box(0.05, 0.24, 0.008, 0.002), M.alu, 0, 0, -0.4 + i * 0.032, radiator);
  for (const y of [0.13, -0.13]) mesh(box(0.08, 0.035, 0.9), M.dark, 0, y, 0, radiator);
  radiator.position.set(1.93, 0.4, 0);
  part(radiator, mech, [1.55, 0.55, 0]);

  // ───── interni + cruscotto Figma ─────
  const floor = mesh(box(1.9, 0.04, 1.5), M.leather, -0.15, 0.3, 0, interior);
  floor.castShadow = false;
  for (const z of [0.4, -0.4]) {
    const seat = new THREE.Group();
    mesh(box(0.5, 0.12, 0.48, 0.05), M.leather, 0, 0, 0, seat);
    const back = mesh(box(0.13, 0.62, 0.48, 0.05), M.leather, -0.3, 0.3, 0, seat);
    back.rotation.z = 0.28;
    for (let i = 0; i < 5; i++) mesh(box(0.34, 0.008, 0.012, 0.003), M.orange, 0, 0.062, -0.12 + i * 0.06, seat);
    seat.position.set(-0.55, 0.44, z);
    part(seat, interior, [0, 1.25, z * 1.0]);
  }
  const tunnel = mesh(box(1.3, 0.18, 0.22, 0.06), M.leather, -0.2, 0.41, 0);
  part(tunnel, interior, [0, 0.8, 0]);
  const shifter = new THREE.Group();
  mesh(cyl(0.012, 0.14, 8), M.chrome, 0, 0.06, 0, shifter);
  mesh(new THREE.SphereGeometry(0.035, 16, 12), M.alu, 0, 0.14, 0, shifter);
  shifter.position.set(-0.05, 0.5, 0);
  part(shifter, interior, [0, 1.45, 0]);

  // plancia e strumentazione (il pilota siede a sinistra, z negativo = sinistra guardando +X)
  const DZ = -0.3, DW = 0.84, DH = DW / 2.592;
  const cockpit = new THREE.Group();
  mesh(box(0.34, 0.12, 1.52, 0.05), M.leather, 0.62, 0.7, 0, cockpit);
  mesh(box(0.3, 0.035, 0.6, 0.015), M.leather, 0.62, 0.775, 0.38, cockpit);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++)
    mesh(box(0.01, 0.006, 0.16, 0.002), M.chrome, 0.445, 0.68 + j * 0.022, 0.2 + i * 0.4, cockpit);
  mesh(box(0.012, 0.008, 1.5, 0.003), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.8, 0.15) }), 0.447, 0.76, 0, cockpit);
  part(cockpit, interior, [0.45, 1.05, 0]);

  const cluster = new THREE.Group();
  const face = mesh(new THREE.PlaneGeometry(DW, DH), new THREE.MeshBasicMaterial({ map: dashTexture, transparent: true, toneMapped: false }), 0, 0, 0.012, cluster);
  face.castShadow = false;
  // guscio a stadio dietro al quadro
  const stadium = (w, h) => {
    const s = new THREE.Shape(), r = h / 2;
    s.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
    s.absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5, false);
    return s;
  };
  const shell = new THREE.ExtrudeGeometry(stadium(DW + 0.03, DH + 0.03), { depth: 0.05, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008 });
  mesh(shell, M.dark, 0, 0, -0.06, cluster);
  const ringPts = stadium(DW + 0.012, DH + 0.012).getSpacedPoints(120).map((p) => new V3(p.x, p.y, 0.008));
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ringPts, true), 200, 0.006, 8, true), M.chrome, 0, 0, 0, cluster);
  cluster.position.set(0.41, 0.875, DZ);
  cluster.rotation.order = 'YXZ';
  cluster.rotation.y = -Math.PI / 2;
  cluster.rotation.x = -0.13;
  part(cluster, interior, [-0.1, 1.75, 0]);

  // contatori temporali: in orizzontale a destra del quadro, in verticale sopra
  timeUnit.rotation.order = 'YXZ';
  part(timeUnit, interior, [-0.35, 1.45, 0.9]);
  const timeHome = parts[parts.length - 1].home;
  const placeTime = (portrait) => {
    if (portrait) timeHome.set(0.45, 1.215, DZ);
    else timeHome.set(0.39, 0.826, 0.305);
    timeUnit.position.copy(timeHome);
    timeUnit.rotation.set(-0.12, -Math.PI / 2 - (portrait ? 0 : 0.3), 0);
    timeUnit.scale.setScalar(portrait ? 1.3 : 1);
  };
  placeTime(false);

  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(0.17, 0.625, DZ);
  wheelPivot.rotation.z = -0.3;
  const sw = new THREE.Group(); wheelPivot.add(sw);
  sw.add(createYoke(M));
  sw.scale.set(1, 0.86, 0.86);   // proporzioni rispetto al quadro (0,35 m contro 0,84)
  // piantone
  mesh(cyl(0.03, 0.06, 20), M.alu, 0.035, 0, 0, wheelPivot).rotation.z = Math.PI / 2;
  mesh(cyl(0.022, 0.24, 14), M.dark, 0.15, 0, 0, wheelPivot).rotation.z = Math.PI / 2;
  part(wheelPivot, interior, [-0.3, 1.3, -0.15]);

  const pedals = [];
  for (let i = 0; i < 3; i++) {
    const p = mesh(box(0.02, 0.11, 0.06), M.alu, 0.5, 0.4, DZ - 0.1 + i * 0.1);
    part(p, interior, [0.4, 0.45, -0.3]);
    pedals.push(p);
  }

  // montanti visibili dall'abitacolo
  const frame = new THREE.Group();
  for (const z of [0.76, -0.76]) mesh(tube([[0.74, 0.84, z], [-0.08, 1.31, z * 0.98]], 0.032, 4), M.dark, 0, 0, 0, frame);
  mesh(tube([[-0.08, 1.31, -0.75], [-0.08, 1.31, 0.75]], 0.032, 4), M.dark, 0, 0, 0, frame);
  interior.add(frame);

  // abitacolo completo, solo nella vista Cockpit: sostituisce i pezzi provvisori
  const cabinShell = createCockpitShell();
  interior.add(cabinShell);
  const spare = [floor, cockpit, frame, tunnel];
  function setCockpit(on, portrait) {
    // compensa la prospettiva: in orizzontale la camera è di lato, il volante va centrato sul quadro
    parts.find((p) => p.obj === wheelPivot).home.z = DZ + (on && !portrait ? 0.042 : 0);
    for (const o of cabinShell.userData.roof) o.visible = !portrait;
    cabinShell.visible = on;
    mech.visible = !on;
    for (const o of spare) o.visible = !on;
  }

  // ───── animazione ─────
  let crankA = 0, gearA = 0, wheelA = 0, heat = 0, brakeHeat = 0, squat = 0, squatV = 0;
  function update(dt, t, car, explode) {
    const slow = 1 - explode * 0.93;         // al rallentatore quando si guardano i pezzi
    crankA += (car.rpm / 60) * Math.PI * 2 * dt * 0.09 * slow + (car.rpm / 60) * dt * 0.02;
    gearA += (car.rpm / 60) * dt * 0.6;
    wheelA += (car.v / car.WHEEL_R + car.slip * 40) * dt * (1 - explode * 0.8);

    crank.rotation.z = -crankA;
    for (const p of pistons) {
      // cinematica biella-manovella nel piano della bancata
      const a = crankA + p.phase - p.tilt;
      const px = Math.sin(a) * throwR, py = Math.cos(a) * throwR;
      const y = py + Math.sqrt(rodL * rodL - px * px);
      p.piston.position.y = y;
      p.rod.position.set(px / 2, (y + py) / 2, 0);
      p.rod.rotation.z = Math.atan2(px, y - py);
      const cyc = (((crankA + p.phase) / 2) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
      p.valves[0].position.y = -Math.max(0, Math.sin(cyc * 2)) * 0.022 * (cyc < 1.57 ? 1 : 0);
      p.valves[1].position.y = -Math.max(0, Math.sin(cyc * 2)) * 0.022 * (cyc > 4.71 ? 1 : 0);
      p.flash.material.opacity = cyc > 3.14 && cyc < 3.9 ? (0.25 + car.load * 0.75) * (1 - (cyc - 3.14) / 0.76) : 0;
      p.flash.scale.setScalar(0.6 + car.load);
    }
    for (const { p, r } of pulleys) p.rotation.z = -crankA * (0.085 / r);
    flywheel.rotation.z = -crankA;
    for (const { g, k } of gears) g.rotation.z = gearA * k;
    for (const a of axles) a.rotation.z = -wheelA;
    for (const w of wheels) w.spin.rotation.z = -(w.rear ? wheelA : wheelA - car.slip * 0.3);
    for (const f of turbines) f.rotation.x += dt * (4 + car.load * 40) * (1 - explode * 0.8);

    heat += (car.load - heat) * dt * (car.load > heat ? 0.6 : 0.25);
    M.hot.emissiveIntensity = heat * 1.6;
    brakeHeat += ((car.pedal ? 0 : Math.min(1, car.v / 25)) - brakeHeat) * dt * 1.4;
    M.disc.emissiveIntensity = brakeHeat * 1.8;
    tailUniforms.uTime.value = t;
    tailUniforms.uBrake.value = !car.pedal && car.v > 0.5 ? 1 : 0;

    // beccheggio su molle (accelerando si siede sul posteriore)
    const target = THREE.MathUtils.clamp(car.accel * 0.0065, -0.05, 0.055) * (1 - explode);
    squatV += ((target - squat) * 70 - squatV * 9) * dt;
    squat += squatV * dt;
    const bounce = Math.sin(t * 31) * 0.0025 * Math.min(1, car.v / 20) * (1 - explode);
    body.rotation.z = interior.rotation.z = squat;
    body.position.y = interior.position.y = bounce - Math.abs(squat) * 0.1;
    for (const s of springs) s.spring.scale.y = 1 + (s.rear ? -1 : 1) * squat * 4 + bounce * 6;

    sw.rotation.x = Math.sin(t * 0.7) * 0.05 * Math.min(1, car.v / 10);
    pedals[2].rotation.z = -car.throttle * 0.4;
    pedals[1].rotation.z = !car.pedal && car.v > 0.5 ? -0.35 : 0;
    shifter.rotation.z = car.shift > 0 ? 0.3 : (car.gear % 2 ? -0.12 : 0.12);

    // vista esplosa, con sfasamento per pezzo
    for (const p of parts) {
      const e = THREE.MathUtils.smoothstep(explode * 1.5 - (p.phase % 9) * 0.055, 0, 1);
      p.obj.position.copy(p.home).addScaledVector(p.explode, e);
      if (e > 0.01) p.obj.position.y += Math.sin(t * 1.2 + p.phase) * 0.012 * e;
    }
  }

  let count = 0;
  root.traverse((o) => { if (o.isMesh) count++; });

  return {
    root, body, mech, interior, update, cluster, placeTime, setCockpit, doors, engine, count,
    dashSize: { w: DW, h: DH },
    glass: M.glass, steel: M.steel,
  };
}
