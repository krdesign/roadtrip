// DeLorean: carrozzeria (body.js), ruote e interni. Muso verso +X.
import * as THREE from 'three';
import { createCockpitShell } from './cockpit.js';
import { createYoke } from './yoke.js';
import { createSeat } from './seats.js';
import { createShifter } from './shifter.js';
import { createBody, createWheel, WHEEL_X } from './body.js';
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

export function createModel(dashTexture, timeUnit, onEngage) {
  const brushed = brushedTexture();
  const M = {
    steel: new THREE.MeshPhysicalMaterial({ color: 0xe4e8ee, metalness: 0.92, roughness: 0.4, roughnessMap: brushed, bumpMap: brushed, bumpScale: 0.25, clearcoat: 0.25 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x1c1e23, metalness: 0.55, roughness: 0.42 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0b1620, metalness: 0.75, roughness: 0.08, transparent: true, opacity: 0.95, envMapIntensity: 0.8 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.92 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe8e8ec, metalness: 1, roughness: 0.12 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x8a8e98, metalness: 0.9, roughness: 0.42 }),
    alu: new THREE.MeshStandardMaterial({ color: 0xaeb2b8, metalness: 0.95, roughness: 0.3 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xc7783f, metalness: 1, roughness: 0.3 }),
    red: new THREE.MeshStandardMaterial({ color: 0xc4200f, metalness: 0.6, roughness: 0.3 }),
    orange: new THREE.MeshStandardMaterial({ color: 0xe35e17, metalness: 0.7, roughness: 0.35 }),
    leather: new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.62 }),
    head: new THREE.MeshStandardMaterial({ color: 0x101418, emissive: 0xdfeaff, emissiveIntensity: 2.6, roughness: 0.15 }),
    disc: new THREE.MeshStandardMaterial({ color: 0x77787c, metalness: 1, roughness: 0.35, emissive: 0xff3a00, emissiveIntensity: 0 }),
    hot: new THREE.MeshStandardMaterial({ color: 0x4a4440, metalness: 0.9, roughness: 0.4, emissive: 0xff5a10, emissiveIntensity: 0 }),
  };

  const root = new THREE.Group();   // tutta l'auto
  const body = new THREE.Group();   // scocca (si inclina sulle sospensioni)
  const mech = new THREE.Group();   // ruote
  const interior = new THREE.Group();
  root.add(body, mech, interior);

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
  const coupe = createBody(M, tailMat);
  body.add(coupe);
  const { doors } = coupe.userData;
  let doorA = 0, doorV = 0;

  const wheels = [];
  for (const x of WHEEL_X) for (const z of [1, -1]) {
    const spin = createWheel(M, z);
    spin.position.set(x, 0.34, z * 0.85);
    mech.add(spin);
    wheels.push({ spin, rear: x < 0 });
  }

  // ───── interni + cruscotto Figma ─────
  mesh(box(0.05, 0.42, 1.58, 0.012), M.dark, 0.655, 0.5, 0, interior);     // paratia: regge pedali e piantone
  const carpet = new THREE.MeshStandardMaterial({ color: 0x14151a, roughness: 0.95, envMapIntensity: 0.25 });
  mesh(box(1.82, 0.05, 1.56, 0.012), carpet, -0.24, 0.285, 0, interior);
  for (const z of [0.4, -0.4]) for (const dz of [0.14, -0.14]) mesh(box(0.42, 0.05, 0.05, 0.008), M.dark, -0.36, 0.33, z + dz, interior);
  const floor = mesh(box(1.9, 0.04, 1.5), M.leather, -0.15, 0.3, 0, interior);
  floor.castShadow = false;
  for (const z of [0.4, -0.4]) {
    const seat = createSeat(M);
    seat.position.set(-0.36, 0.44, z);
    interior.add(seat);
  }
  const tunnel = mesh(box(1.3, 0.18, 0.22, 0.06), M.leather, -0.2, 0.41, 0);
  interior.add(tunnel);
  const shifter = createShifter(M, onEngage);
  shifter.group.position.set(0.2, 0.545, 0.07);
  interior.add(shifter.group);

  // plancia e strumentazione (il pilota siede a sinistra, z negativo = sinistra guardando +X)
  const DZ = -0.3, DW = 0.84, DH = DW / 2.592;
  const cockpit = new THREE.Group();
  mesh(box(0.34, 0.12, 1.52, 0.05), M.leather, 0.62, 0.7, 0, cockpit);
  mesh(box(0.3, 0.035, 0.6, 0.015), M.leather, 0.62, 0.775, 0.38, cockpit);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++)
    mesh(box(0.01, 0.006, 0.16, 0.002), M.chrome, 0.445, 0.68 + j * 0.022, 0.2 + i * 0.4, cockpit);
  mesh(box(0.012, 0.008, 1.5, 0.003), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.8, 0.15) }), 0.447, 0.76, 0, cockpit);
  mesh(box(0.1, 0.34, 1.5, 0.04), M.leather, 0.58, 0.48, 0, cockpit);   // fascia bassa: il piantone entra qui
  interior.add(cockpit);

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
  cluster.position.set(0.4, 0.838, DZ);
  cluster.scale.setScalar(0.57);   // 48 cm: misura da quadro vero
  cluster.rotation.order = 'YXZ';
  cluster.rotation.y = -Math.PI / 2;
  cluster.rotation.x = -0.24;
  interior.add(cluster);

  // contatori temporali: a destra del quadro, appoggiati alla plancia
  timeUnit.rotation.order = 'YXZ';
  timeUnit.position.set(0.39, 0.812, 0.075);
  timeUnit.scale.setScalar(0.7);
  timeUnit.rotation.set(-0.2, -Math.PI / 2 - 0.36, 0);
  interior.add(timeUnit);

  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(0.11, 0.745, DZ);
  wheelPivot.rotation.z = -0.3;
  const sw = new THREE.Group(); wheelPivot.add(sw);
  sw.add(createYoke(M));
  sw.scale.set(1, 0.86, 0.86);   // proporzioni rispetto al quadro (0,35 m contro 0,84)
  // piantone
  mesh(cyl(0.03, 0.06, 20), M.alu, 0.035, 0, 0, wheelPivot).rotation.z = Math.PI / 2;
  // piantone fino alla plancia: albero, guaina, soffietto e flangia sulla paratia
  const along = (geo, mat, x) => { mesh(geo, mat, x, 0, 0, wheelPivot).rotation.z = Math.PI / 2; };
  along(cyl(0.022, 0.2, 14), M.chrome, 0.15);
  along(cyl(0.038, 0.2, 24), M.dark, 0.31);
  for (let i = 0; i < 4; i++) along(cyl(0.05 - (i % 2) * 0.008, 0.012, 24), M.leather, 0.392 + i * 0.012);
  along(cyl(0.068, 0.016, 32), M.alu, 0.442);
  along(cyl(0.03, 0.12, 16), M.dark, 0.5);
  // leve sul piantone (frecce e tergicristalli)
  for (const z of [1, -1]) mesh(tube([[0.24, 0, z * 0.035], [0.22, 0.012, z * 0.11], [0.2, 0.02, z * 0.14]], 0.009, 12), M.dark, 0, 0, 0, wheelPivot);
  interior.add(wheelPivot);

  const pedals = [];
  for (let i = 0; i < 3; i++) {
    const p = mesh(box(0.02, 0.11, 0.06), M.alu, 0.5, 0.4, DZ - 0.1 + i * 0.1);
    mesh(tube([[0.008, 0.02, 0], [0.075, 0.09, 0], [0.13, 0.12, 0]], 0.012, 12), M.iron, 0, 0, 0, p);
    mesh(box(0.05, 0.05, 0.04, 0.008), M.dark, 0.135, 0.12, 0, p);
    interior.add(p);
    pedals.push(p);
  }

  // abitacolo completo, solo nella vista Cockpit: sostituisce i pezzi provvisori
  const cabinShell = createCockpitShell();
  interior.add(cabinShell);
  const spare = [floor, cockpit, tunnel];
  function setCockpit(on, portrait, roofless) {
    // al volante sul telefono va più avanti e meno di lato, per restare in vista
    const tight = portrait && !roofless;
    shifter.group.position.set(tight ? 0.3 : 0.2, 0.545, tight ? -0.035 : 0.07);
    for (const o of cabinShell.userData.roof) o.visible = !portrait && !roofless;

    cabinShell.visible = on;
    mech.visible = !on;
    for (const o of spare) o.visible = !on;
  }

  // ───── animazione ─────
  let wheelA = 0, heat = 0, squat = 0, squatV = 0;
  function update(dt, t, car, open) {
    // molla smorzata: salgono decise e si assestano, come con i pistoni a gas
    doorV += (((open ? 1 : 0) - doorA) * 14 - doorV * 5.5) * Math.min(dt, 0.05);
    doorA += doorV * Math.min(dt, 0.05);
    if (!open && doorA < 0) doorA = doorV = 0;
    for (const d of doors) d.pivot.rotation.x = -d.s * 1.2 * doorA;
    wheelA += (car.v / car.WHEEL_R + car.slip * 40) * dt;
    for (const w of wheels) w.spin.rotation.z = -(w.rear ? wheelA : wheelA - car.slip * 0.3);
    heat += (car.load - heat) * dt * (car.load > heat ? 0.6 : 0.25);
    M.hot.emissiveIntensity = heat * 3;
    tailUniforms.uTime.value = t;
    tailUniforms.uBrake.value = !car.pedal && car.v > 0.5 ? 1 : 0;

    // beccheggio su molle (accelerando si siede sul posteriore)
    const target = THREE.MathUtils.clamp(car.accel * 0.0065, -0.05, 0.055);
    squatV += ((target - squat) * 70 - squatV * 9) * dt;
    squat += squatV * dt;
    const bounce = Math.sin(t * 31) * 0.0025 * Math.min(1, car.v / 20);
    body.rotation.z = interior.rotation.z = squat;
    body.position.y = interior.position.y = bounce - Math.abs(squat) * 0.1;

    sw.rotation.x = Math.sin(t * 0.7) * 0.05 * Math.min(1, car.v / 10);
    pedals[2].rotation.z = -car.throttle * 0.4;
    pedals[1].rotation.z = !car.pedal && car.v > 0.5 ? -0.35 : 0;
    shifter.update(dt, car);
  }

  return {
    root, body, mech, interior, update, cluster, timeUnit, setCockpit,
    dashSize: { w: DW, h: DH },
    glass: M.glass, steel: M.steel,
  };
}
