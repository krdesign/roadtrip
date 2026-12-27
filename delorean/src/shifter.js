// Pomello del cambio: griglia a H, cuffia in pelle, quadrante con la marcia inserita.
// La leva passa sempre dalla folle, sia salendo sia scalando. +X avanti, +Z destra.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const DX = 0.036, DZ = 0.038;
// posizione di N, 1, 2, 3, 4, 5 nella griglia [avanti, destra]
const GATE = { N: [0, 0], 1: [1, -1], 2: [-1, -1], 3: [1, 0], 4: [-1, 0], 5: [1, 1] };
const LABELS = ['1', '2', '3', '4', '5'];

function dialTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.draw = (cur) => {
    g.fillStyle = '#0b0c10'; g.fillRect(0, 0, 256, 256);
    const at = (k) => [128 + GATE[k][1] * 66, 128 - GATE[k][0] * 66];
    g.strokeStyle = '#5d626e'; g.lineWidth = 9; g.lineCap = 'round';
    g.beginPath();
    g.moveTo(62, 128); g.lineTo(194, 128);
    for (const x of [62, 128, 194]) { g.moveTo(x, 128); g.lineTo(x, x === 194 ? 90 : 90); if (x !== 194) { g.moveTo(x, 128); g.lineTo(x, 166); } }
    g.stroke();
    g.font = '700 46px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const k of [...LABELS, 'N']) {
      const [x, y] = at(k), on = k === cur;
      if (k === 'N' && !on) continue;
      g.fillStyle = on ? '#e35e17' : '#0b0c10';
      g.beginPath(); g.arc(x, y, 30, 0, Math.PI * 2); g.fill();
      g.fillStyle = on ? '#ffffff' : '#c9ccd4';
      g.fillText(k, x, y + 3);
    }
    t.needsUpdate = true;
  };
  t.draw('N');
  return t;
}

export function createShifter(M, onEngage = () => {}) {
  const group = new THREE.Group();
  const add = (geo, mat, x = 0, y = 0, z = 0, parent = group) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 0.75, 0.1) });

  // torretta cava e piastra con un'asola intagliata per ogni marcia
  add(new RoundedBoxGeometry(0.15, 0.1, 0.15, 3, 0.025), M.dark, 0, -0.085, 0);
  add(new THREE.BoxGeometry(0.11, 0.004, 0.11), M.rubber, 0, -0.033, 0);        // fondo dell'incasso
  const h = 0.0075;
  const outline = [[-DZ - h, -DX - h], [-DZ + h, -DX - h], [-DZ + h, -h], [-h, -h], [-h, -DX - h], [h, -DX - h], [h, -h],
    [DZ + h, -h], [DZ + h, DX + h], [DZ - h, DX + h], [DZ - h, h], [h, h], [h, DX + h], [-h, DX + h], [-h, h],
    [-DZ + h, h], [-DZ + h, DX + h], [-DZ - h, DX + h]].map(([u, v]) => new THREE.Vector2(u, v));
  const plate = new THREE.Shape([[-0.07, -0.07], [0.07, -0.07], [0.07, 0.07], [-0.07, 0.07]].map(([u, v]) => new THREE.Vector2(u, v)));
  plate.holes.push(new THREE.Path(outline));
  const plateGeo = new THREE.ExtrudeGeometry(plate, { depth: 0.03, bevelEnabled: true, bevelSize: 0.0018, bevelThickness: 0.0018, bevelSegments: 2 });
  // disegno nel piano (destra, avanti) e lo stendo in orizzontale
  plateGeo.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
  add(plateGeo, M.alu, 0, -0.033, 0);
  const edge = outline.map((p) => new THREE.Vector3(p.y, 0.0005, p.x));
  group.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(edge), new THREE.LineBasicMaterial({ color: 0x15161a })));
  for (const x of [-0.062, 0.062]) for (const z of [-0.062, 0.062]) add(new THREE.CylinderGeometry(0.0042, 0.0042, 0.004, 10), M.chrome, x, 0, z);
  for (const z of [-0.073, 0.073]) add(new THREE.BoxGeometry(0.13, 0.004, 0.003), glow, 0, -0.012, z);

  // numero inciso in testa a ogni asola, e spia sul fondo: si accendono con la marcia inserita
  const marks = {};
  for (const k of LABELS) {
    const [fwd, right] = GATE[k];
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.font = '800 52px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(k, 32, 35);
    const map = new THREE.CanvasTexture(c);
    const label = add(new THREE.PlaneGeometry(0.02, 0.02), new THREE.MeshBasicMaterial({ map, transparent: true, color: 0x1a1b20, toneMapped: false }), fwd * 0.057, 0.0025, right * DZ);
    label.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    label.castShadow = false;
    const lamp = add(new THREE.BoxGeometry(DX * 0.8, 0.002, 0.008), glow, fwd * DX * 0.6, -0.029, right * DZ);
    lamp.visible = false;
    marks[k] = { label, lamp };
  }
  const light = (cur) => {
    for (const k of LABELS) {
      marks[k].lamp.visible = k === cur;
      marks[k].label.material.color.setHex(k === cur ? 0xff6a1a : 0x1a1b20);
    }
  };

  // leva: il perno è in fondo alla torretta, così attraversa la piastra dentro l'asola
  const PIVOT = -0.2;
  const lever = new THREE.Group();
  lever.position.y = PIVOT;
  group.add(lever);
  const profile = [[0.016, 0], [0.012, 0.007], [0.0145, 0.014], [0.011, 0.021], [0.0135, 0.028], [0.01, 0.035], [0.012, 0.042], [0.009, 0.05]]
    .map((p) => new THREE.Vector2(...p));
  add(new THREE.LatheGeometry(profile, 24), M.leather, 0, 0.212, 0, lever);                                   // cuffia a soffietto
  add(new THREE.TorusGeometry(0.016, 0.002, 8, 32), M.orange, 0, 0.214, 0, lever).rotation.x = Math.PI / 2; // cucitura
  add(new THREE.CylinderGeometry(0.0062, 0.0062, 0.13, 16), M.chrome, 0, 0.215, 0, lever);
  add(new THREE.CylinderGeometry(0.017, 0.012, 0.018, 24), M.alu, 0, 0.269, 0, lever);

  const knob = new THREE.Group();
  knob.position.y = 0.3;
  knob.rotation.z = 0.55;            // quadrante inclinato verso il pilota
  lever.add(knob);
  const body = [[0.001, -0.028], [0.022, -0.026], [0.036, -0.012], [0.042, 0.006], [0.041, 0.02], [0.034, 0.028], [0.001, 0.03]]
    .map((p) => new THREE.Vector2(...p));
  add(new THREE.LatheGeometry(body, 40), M.leather, 0, 0, 0, knob);
  add(new THREE.TorusGeometry(0.042, 0.004, 10, 48), M.chrome, 0, 0.012, 0, knob).rotation.x = Math.PI / 2;
  add(new THREE.TorusGeometry(0.0335, 0.0022, 8, 48), glow, 0, 0.03, 0, knob).rotation.x = Math.PI / 2;
  const tex = dialTexture();
  const dial = add(new THREE.CircleGeometry(0.033, 40), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, 0.0312, 0, knob);
  dial.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);                        // l'alto del disegno guarda avanti
  dial.castShadow = false;
  add(new THREE.BoxGeometry(0.01, 0.022, 0.014), M.orange, 0.012, -0.004, 0.042, knob);   // tasto laterale

  const pos = new THREE.Vector2();   // posizione attuale nella griglia (avanti, destra)
  let target = 'N', path = [], kick = 0;
  return {
    group,
    update(dt, car) {
      const name = car.v < 0.3 && !car.pedal ? 'N' : String(car.gear + 1);
      if (name !== target) {
        target = name;
        const [x, z] = GATE[name];
        // fuori dall'asola, di lato lungo la folle, dentro la nuova marcia
        path = [new THREE.Vector2(0, pos.y), new THREE.Vector2(0, z), new THREE.Vector2(x, z)];
        tex.draw(name);
        light(null);
      }
      let step = dt * 10;
      while (path.length && step > 0) {
        const d = pos.distanceTo(path[0]);
        if (d <= step) {
          pos.copy(path.shift()); step -= d;
          if (!path.length) { kick = 1; light(target); onEngage(); }     // in fondo all'asola: scatto
        } else { pos.lerp(path[0], step / d); step = 0; }
      }
      kick = Math.max(0, kick - dt * 5);
      const bounce = Math.sin(kick * 14) * kick * 0.1;
      lever.rotation.z = -Math.atan(pos.x * DX / -PIVOT) * (1 + bounce);
      lever.rotation.x = Math.atan(pos.y * DZ / -PIVOT);
    },
  };
}
