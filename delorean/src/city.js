// Città istanziata: una geometria per tipo, migliaia di copie, blocchi riciclati lungo la strada.
// Stesso seme = stessa città a ogni avvio.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { textureSets, metricUV } from './textures.js';
import { cityTime } from './facades.js';
import { beamGeometry, beamMaterial } from './volumetric.js';

export const SEED = 1985;
export const BLOCK = 24, BLOCKS = 8;
export const CITY_LOOP = BLOCK * BLOCKS;
const HALF = CITY_LOOP / 2;

export function rng(...keys) {           // mulberry32, con le chiavi mescolate nel seme
  let a = SEED;
  for (const k of keys) a = Math.imul(a ^ (k + 0x9e3779b9), 0x85ebca6b) >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const r = (lo = 0, hi = 1) => lo + next() * (hi - lo);
  r.int = (n) => Math.floor(next() * n);
  r.pick = (list) => list[r.int(list.length)];
  return r;
}

const STYLES = [   // 1985 · 1955 · 2055
  {
    walls: [0x6a5650, 0x7b6a58, 0x55606c, 0x6e4a42, 0x807a70], trim: 0x9a948a, floors: [1, 4], back: [2, 6],
    lit: [0xffd9a0, 0xfff0d0, 0xbfe0ff], litRate: 0.28, dark: 0x141c28,
    signs: [0xff5a6a, 0x6fe6ff, 0xffd23a], signRate: 0.55, pole: 0x2a2e36, lamp: 0xdfe9ff,
    paints: [0x8a2a2a, 0x2a4a75, 0x9a9fa6, 0x3f6044, 0xd4cfbf, 0x22262c, 0xb07a2a],
    curb: 0x6a6a6c, words: [0, 8], parkedRate: 0.62,
  },
  {
    walls: [0x9c4a36, 0xc9a678, 0x5f8580, 0xbd7a48, 0x805a6c, 0xa8603c], trim: 0xefe3cc, floors: [1, 3], back: [2, 4],
    lit: [0xffb456, 0xffcf80, 0xffe6b0], litRate: 0.42, dark: 0x1c2534,
    signs: [0xfff2d0, 0xffc46a, 0xff8a6a], signRate: 0.8, pole: 0x24362c, lamp: 0xffd58a,
    paints: [0x7ac4c0, 0xd9534a, 0xf0e4c8, 0x35507a, 0x3a6a4a],
    curb: 0x8a7a68, words: [8, 16], parkedRate: 0.45,
  },
  {
    walls: [0x221a3a, 0x14202e, 0x2a1430, 0x101a24, 0x1c1c30], trim: 0x3a3360, floors: [4, 11], back: [6, 16],
    lit: [0x18d8ff, 0xff2a9d, 0x9a5cff, 0x35ff9a, 0xbfd8ff], litRate: 0.36, dark: 0x0c1020,
    signs: [0xff2a9d, 0x18d8ff, 0x9a5cff, 0x35ff9a], signRate: 0.9, pole: 0x1a1430, lamp: 0x9fe8ff,
    paints: [0x2a2450, 0x3a4a68, 0x6a2a58, 0x1c5a68, 0xb8c0d0],
    curb: 0x2a2440, words: [16, 24], parkedRate: 0.35,
  },
];

const WORDS = [
  'HOTEL', 'PIZZA', 'VIDEO CLUB', 'ARCADE', 'BURGER', '24 ORE', 'GOMMISTA', 'HI-FI',
  'CAFFÈ', 'CINEMA', 'BARBIERE', 'DRUGSTORE', 'DISCHI', 'FORNAIO', 'RADIO TV', 'OFFICINA',
  'OLOCAFÈ', 'SKYWAY', 'NEOMODA', 'ROBOTAXI', 'CYBER BAR', 'SUSHI 55', 'ORBIT', 'SYNTH',
];

function atlas() {                       // tutte le scritte in un'unica texture
  const c = document.createElement('canvas');
  c.width = 512; c.height = 2048;
  const g = c.getContext('2d'), h = c.height / WORDS.length;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  WORDS.forEach((word, i) => {
    g.fillStyle = 'rgb(20,20,20)'; g.fillRect(4, i * h + 4, 504, h - 8);
    g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(10, i * h + 10, 492, h - 20);
    g.fillStyle = '#fff';
    g.font = `800 ${h * 0.6}px "Arial Narrow", Arial, sans-serif`;
    g.fillText(word, 256, i * h + h / 2 + 3, 460);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// — geometrie: una per tipo —
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
function tint(geo, k) {                  // colore per vertice: moltiplica il colore dell'istanza
  const n = geo.attributes.position.count, c = new Float32Array(n * 3).fill(k);
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}
function carGeometry() {
  const parts = [
    tint(box(3.9, 0.42, 1.7, 0, 0.56, 0), 1), tint(box(1.9, 0.06, 1.55, -0.25, 1.27, 0), 1),
    tint(box(2.1, 0.46, 1.5, -0.25, 1.0, 0), 0.06), tint(box(0.06, 0.16, 1.6, 1.96, 0.5, 0), 0.7),
    tint(box(0.06, 0.16, 1.6, -1.96, 0.5, 0), 0.7),
  ];
  for (const x of [-1.25, 1.3]) for (const z of [-0.8, 0.8]) {
    parts.push(tint(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 14).rotateX(Math.PI / 2).translate(x, 0.33, z), 0.02));
  }
  return mergeGeometries(parts);
}
function poleGeometry() {                // palo con braccio verso +Z
  return mergeGeometries([
    new THREE.CylinderGeometry(0.06, 0.09, 5.6, 8).translate(0, 2.8, 0),
    new THREE.CylinderGeometry(0.14, 0.17, 0.4, 8).translate(0, 0.2, 0),
    box(0.07, 0.07, 1.3, 0, 5.56, 0.62), box(0.34, 0.12, 0.5, 0, 5.54, 1.2),
  ]);
}
function wireGeometry() {                // campata unitaria: x 0→1, freccia verso il basso
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.5, -2, 0), new THREE.Vector3(1, 0, 0));
  return new THREE.TubeGeometry(curve, 16, 0.022, 4, false);
}

export function createCity(scene) {
  const blockX = { value: new Array(BLOCKS).fill(0) };
  const group = new THREE.Group();
  scene.add(group);
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  const types = {};

  // ogni blocco possiede una fascia fissa di istanze: scorre con un solo uniform, si riscrive quando rientra
  function type(name, geo, material, per, look = {}) {
    material.onBeforeCompile = (sh) => {
      sh.uniforms.uBlockX = blockX;
      sh.vertexShader = `uniform float uBlockX[${BLOCKS}];\n` + sh.vertexShader.replace('#include <project_vertex>', `
        vec4 mvPosition = instanceMatrix * vec4(transformed, 1.);
        mvPosition.x += uBlockX[gl_InstanceID / ${per}];
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`);
      if (look.flicker) {
        sh.uniforms.uTime = cityTime;
        sh.vertexShader = 'uniform float uTime; varying float vFlick;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          float id = fract(sin(float(gl_InstanceID) * 91.73) * 4375.54);
          float beat = fract(sin(floor(uTime * 13. + id * 50.) * 12.989) * 43758.55);
          vFlick = id > .8 ? (beat > .7 ? .12 : 1.) : 1.;`);
        sh.fragmentShader = 'varying float vFlick;\n' + sh.fragmentShader;
      }
      if (look.tile) metricUV(sh, look.tile);
      // sporco che sale da terra e ruggine alla base dei metalli
      if (look.grime) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float low = 1. - smoothstep(0., ${look.grime.toFixed(2)}, vMetric.y);
        diffuseColor.rgb *= 1. - .6 * low;
        ${look.rust ? 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19,.055,.012), low * low * (.6 + .4 * sin(vMetric.y * 31. + vMetric.x * 47.)));' : ''}`);
      if (look.emit) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        ${look.emit}`);
      if (name === 'sign') sh.vertexShader = 'attribute float aTile;\n' + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
        vMapUv = vec2(uv.x, 1. - (aTile + 1. - uv.y) / ${WORDS.length}.);
        vEmissiveMapUv = vMapUv;`);
    };
    material.envMap = scene.environment;
    material.customProgramCacheKey = () => `city-${name}-${per}`;
    const mesh = new THREE.InstancedMesh(geo, material, per * BLOCKS);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < per * BLOCKS; i++) mesh.setColorAt(i, color.set(0xffffff));
    group.add(mesh);
    types[name] = { mesh, per, n: 0, base: 0 };
  }
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const T = textureSets();
  const mapped = (set, o) => std({ ...set, roughness: 1, metalness: set === T.metal ? 1 : 0, ...o });
  // le luci: stesso materiale PBR, l'emissione prende il colore dell'istanza
  const light = (k) => ({ emit: `totalEmissiveRadiance = vColor * ${k.toFixed(2)}; diffuseColor.rgb *= .1;` });
  const wallBox = () => box(1, 1, 1, 0, 0.5, 0);

  type('brick', wallBox(), mapped(T.brick, { envMapIntensity: 0.35 }), 26, { tile: 2.4, grime: 1.8 });
  type('plaster', wallBox(), mapped(T.plaster, { envMapIntensity: 0.5 }), 48, { tile: 3.2, grime: 1.4 });
  type('clad', wallBox(), mapped(T.metal, { envMapIntensity: 1.3 }), 26, { tile: 3, grime: 2.5, rust: true });
  // vetri: scuri e a specchio; quelli accesi emettono luce
  type('window', new THREE.PlaneGeometry(1, 1), std({ roughness: 0.06, metalness: 0.85, envMapIntensity: 1.4 }), 1100,
    { emit: 'float on = smoothstep(.1, .2, max(vColor.r, max(vColor.g, vColor.b))); totalEmissiveRadiance = vColor * on * 1.7; diffuseColor.rgb *= 1. - on * .9;' });
  const words = atlas();
  type('sign', new THREE.PlaneGeometry(1, 1), std({ map: words, emissiveMap: words, emissive: 0xffffff, roughness: 0.3, side: THREE.DoubleSide }), 24,
    { flicker: true, emit: 'totalEmissiveRadiance *= vColor * 1.6 * vFlick; diffuseColor.rgb *= .1;' });
  type('walk', wallBox(), mapped(T.plaster, { envMapIntensity: 0.4 }), 40, { tile: 2 });
  type('pole', poleGeometry(), mapped(T.metal, { envMapIntensity: 1.2 }), 4, { tile: 1.2, grime: 1.3, rust: true });
  type('lamp', box(0.28, 0.05, 0.4), std({ roughness: 0.2 }), 4, light(3));
  type('wire', wireGeometry(), std({ roughness: 0.55, metalness: 0.3 }), 14);
  // carrozzeria pulita e lucida, senza graffi né ruggine
  type('car', carGeometry(), std({ vertexColors: true, metalness: 0.7, roughness: 0.18, envMapIntensity: 1.3 }), 10);
  type('post', box(0.1, 0.84, 0.1, 0, 0.42, 0), mapped(T.metal), 8, { tile: 0.8, grime: 0.45, rust: true });
  type('glint', box(0.13, 0.16, 0.13), std({ roughness: 0.15 }), 8, light(2.4));
  // fasci sotto i lampioni: stesso scorrimento a blocchi, materiale a parte
  {
    const per = 4;
    const material = beamMaterial({ uniforms: { uBlockX: blockX }, offset: `p.x += uBlockX[gl_InstanceID / ${per}];`, strength: 0.42 });
    const mesh = new THREE.InstancedMesh(beamGeometry(), material, per * BLOCKS);
    mesh.frustumCulled = false;
    for (let i = 0; i < per * BLOCKS; i++) mesh.setColorAt(i, color.set(0xffffff));
    group.add(mesh);
    types.beam = { mesh, per, n: 0, base: 0 };
  }
  const tiles = new THREE.InstancedBufferAttribute(new Float32Array(24 * BLOCKS), 1);
  types.sign.mesh.geometry.setAttribute('aTile', tiles);

  function put(name, hex, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0) {
    const t = types[name];
    if (t.n >= t.per) return -1;
    const i = t.base + t.n++;
    dummy.position.set(x, y, z);
    dummy.scale.set(sx, sy, sz);
    dummy.rotation.set(0, ry, 0);
    dummy.updateMatrix();
    t.mesh.setMatrixAt(i, dummy.matrix);
    t.mesh.setColorAt(i, color.set(hex));
    return i;
  }

  let style = 0;
  const glowing = Array.from({ length: BLOCKS }, () => []);
  let here = null;
  const FLOOR = 1.5;
  // palazzo con fronte verso la strada: finestre sul fronte e sul fianco che si vede arrivando
  function building(r, s, x, side, front, w, floors, depth, detail) {
    const h = 1.2 + floors * FLOOR, z = side * (front + depth / 2), wall = r.pick(s.walls);
    const skin = style === 2 ? 'clad' : r() < 0.55 ? 'brick' : 'plaster';
    // il colore dell'istanza moltiplica la mappa: lo schiarisco per non spegnerla
    put(skin, color.set(wall).multiplyScalar(style === 2 ? 3.2 : 1.5).getHex(), x, 0, z, w, h, depth);
    put('plaster', s.trim, x, h, z, w + 0.25, 0.18, depth + 0.25);
    const faces = [{ n: w, at: (u) => [x + u, side * (front - 0.02)], ry: side > 0 ? Math.PI : 0 }];
    if (detail) faces.push({ n: depth, at: (u) => [x - w / 2 - 0.02, z + u], ry: -Math.PI / 2 });
    for (const f of faces) {
      const cols = Math.max(1, Math.floor(f.n / 1.15));
      for (let level = detail ? 1 : 0; level < floors; level++) {
        const rowLit = r() < 0.12;
        for (let c = 0; c < cols; c++) {
          const [wx, wz] = f.at((c - (cols - 1) / 2) * (f.n / cols));
          const on = r() < (rowLit ? 0.85 : s.litRate);
          const hex = on ? r.pick(s.lit) : s.dark;
          put('window', on ? color.set(hex).multiplyScalar(0.18 + 0.82 * r() ** 1.6).getHex() : hex,
            wx, 1.35 + level * FLOOR + 0.35, wz, 0.66, style === 2 ? 1.1 : 0.82, 1, f.ry);
        }
      }
    }
    if (detail) {                        // vetrina al piano terra e insegne
      put('window', color.set(r.pick(s.lit)).multiplyScalar(r(0.35, 0.8)).getHex(), x, 0.95, side * (front - 0.03), w * 0.78, 1.1, 1, faces[0].ry);
      if (r() < s.signRate) sign(r, s, x, 1.95, side * (front - 0.06), Math.min(w * 0.7, 3.4), 0.62, faces[0].ry);
      if (r() < s.signRate * 0.6) {      // insegna a bandiera, di fronte a chi guida
        const tall = r(1.7, 2.5);
        sign(r, s, x - w / 2 + 0.4, r(2.9, Math.max(3, h - 0.6)), side * (front - tall / 2 - 0.1), tall, tall / 4, -Math.PI / 2);
      }
    }
  }
  function sign(r, s, x, y, z, w, h, ry) {
    const word = s.words[0] + r.int(s.words[1] - s.words[0]);
    const i = put('sign', r.pick(s.signs), x, y, z, w, h, 1, ry);
    if (i >= 0) { tiles.array[i] = word; here.push({ x, y, z, hex: color.getHex() }); }
  }

  function fill(slot, num) {
    const s = STYLES[style], r = rng(style, num), mod = ((num % BLOCKS) + BLOCKS) % BLOCKS;
    for (const t of Object.values(types)) { t.base = slot * t.per; t.n = 0; }
    const x0 = -BLOCK / 2;
    here = glowing[slot];
    here.length = 0;

    for (const side of [-1, 1]) {
      // marciapiede: lastre, cordolo e banchina di sosta
      for (let k = 0; k < 8; k++) put('walk', color.set(s.curb).multiplyScalar(r(0.8, 1.1)).getHex(), x0 + 1.5 + k * 3, 0, side * 10.1, 2.94, 0.14, 2.8);
      put('walk', s.trim, 0, 0, side * 8.62, BLOCK - 0.05, 0.18, 0.18);

      // fronte strada (1985: a sinistra c'è il parcheggio; 1955: varco per la torre dell'orologio)
      const open = side < 0 && (style === 0 || (style === 1 && mod % 4 === 0));
      if (!open) {
        for (let x = x0; x < -x0 - 3;) {
          const w = Math.min(r(3.4, 7.2), -x0 - x);
          building(r, s, x + w / 2, side, 11.6 + r(0, 0.5), w - r(0.15, 0.6),
            s.floors[0] + r.int(s.floors[1] - s.floors[0] + 1), r(3, 5), true);
          x += w;
        }
      }
      // seconda fila, a chiudere l'orizzonte
      const far = style === 0 && side < 0 ? 37 : 23;
      for (let x = x0; x < -x0 - 4;) {
        const w = Math.min(r(5, 9), -x0 - x);
        building(r, s, x + w / 2, side, far + r(0, 9), w - r(0.3, 1.2),
          s.back[0] + r.int(s.back[1] - s.back[0] + 1), r(3, 6), false);
        x += w;
      }

      // auto parcheggiate
      for (let k = 0; k < 4; k++) {
        const x = x0 + 3 + k * 6 + r(-0.5, 0.5);
        if (r() > s.parkedRate || (style === 0 && side < 0 && mod === 0)) continue;
        put('car', r.pick(s.paints), x, 0, side * 7.6 + r(-0.12, 0.12), r(0.9, 1.08), r(0.92, 1.12), 1, r() < 0.5 ? 0 : Math.PI);
      }
      if (style === 0 && side < 0 && mod !== 0) {   // altre file nel parcheggio
        for (const z of [-13.5, -19]) for (let k = 0; k < 7; k++) {
          const yaw = Math.PI / 2 + r(-0.06, 0.06) + (r() < 0.5 ? Math.PI : 0);
          if (r() < 0.4) put('car', r.pick(s.paints), x0 + 2 + k * 3.2, 0, z, 1, r(0.92, 1.12), 1, yaw);
        }
      }

      // lampioni e cavi tra un palo e l'altro
      for (let k = 0; k < 2; k++) {
        const x = x0 + 6 + k * 12;
        put('pole', s.pole, x, 0, side * 9.0, 1, r(0.96, 1.04), 1, side > 0 ? Math.PI : 0);
        put('lamp', s.lamp, x, 5.45, side * 7.8);
        put('beam', s.lamp, x, 5.42, side * 7.8, 2.3, 5.4, 2.3);
        for (const [dy, dz] of [[5.6, 0], [5.2, 0.16], [4.75, -0.14]]) put('wire', 0x0a0a0c, x, dy, side * 9 + dz, 12, r(0.2, 0.5), 1);
      }
      for (let k = 0; k < 4; k++) {
        const x = x0 + 3 + k * 6;
        put('post', 0xffffff, x, 0, side * 5.6);
        put('glint', [0xff9a30, 0xf4ead0, 0x18d8ff][style], x, 0.74, side * 5.6);
      }
    }
    // cavi che attraversano la strada
    put('wire', 0x0a0a0c, x0 + r(3, 9), r(6.3, 7), -9, 18, r(0.35, 0.8), 1, -Math.PI / 2);
    put('wire', 0x0a0a0c, x0 + r(14, 21), r(6.5, 7.4), -9, 18, r(0.3, 0.7), 1, -Math.PI / 2 + r(-0.12, 0.12));

    for (const t of Object.values(types)) {
      dummy.scale.set(0, 0, 0); dummy.updateMatrix();
      for (let i = t.n; i < t.per; i++) t.mesh.setMatrixAt(t.base + i, dummy.matrix);
      t.mesh.instanceMatrix.addUpdateRange(t.base * 16, t.per * 16);
      t.mesh.instanceColor.addUpdateRange(t.base * 3, t.per * 3);
      t.mesh.instanceMatrix.needsUpdate = t.mesh.instanceColor.needsUpdate = true;
    }
    tiles.needsUpdate = true;
  }

  const numbers = Array.from({ length: BLOCKS }, (_, i) => i - BLOCKS / 2);
  let dist = 0;
  const place = () => numbers.forEach((n, slot) => (blockX.value[slot] = n * BLOCK - dist));
  const rebuild = () => numbers.forEach((n, slot) => fill(slot, n));

  const lampLights = Array.from({ length: 4 }, () => new THREE.PointLight(0xffffff, 0, 20, 2));
  const signLights = Array.from({ length: 3 }, () => new THREE.PointLight(0xffffff, 0, 18, 2));
  group.add(...lampLights, ...signLights);
  const near = [];
  function shine() {
    // i pali sono a x ≡ -6 - dist (mod 12): i due che stringono l'auto, per lato
    const ahead = (((-6 - dist) % 12) + 12) % 12;
    lampLights.forEach((l, i) => {
      const x = i < 2 ? ahead : ahead - 12;
      l.position.set(x, 5.2, i % 2 ? 7.8 : -7.8);
      l.color.set(STYLES[style].lamp);
      l.intensity = 75 * (1 - Math.abs(x) / 12);
    });
    near.length = 0;
    for (let slot = 0; slot < BLOCKS; slot++) for (const s of glowing[slot]) {
      const x = s.x + blockX.value[slot];
      if (Math.abs(x) < 16) near.push({ ...s, x });
    }
    near.sort((a, b) => Math.abs(a.x) - Math.abs(b.x));
    const edge = Math.abs(near[signLights.length]?.x ?? 16);
    signLights.forEach((l, i) => {
      const s = near[i];
      if (!s) return (l.intensity = 0);
      l.position.set(s.x, s.y, s.z - Math.sign(s.z) * 1.2);
      l.color.set(s.hex);
      l.intensity = 45 * Math.max(0, 1 - Math.abs(s.x) / edge);
    });
  }

  return {
    group,
    setStyle(i) { style = i; rebuild(); place(); shine(); },
    update(d) {
      dist = d;
      numbers.forEach((n, slot) => {
        while (numbers[slot] * BLOCK - dist < -HALF) { numbers[slot] += BLOCKS; fill(slot, numbers[slot]); }
      });
      place();
      shine();
    },
    get instances() { return Object.values(types).reduce((a, t) => a + t.mesh.count, 0); },
  };
}
