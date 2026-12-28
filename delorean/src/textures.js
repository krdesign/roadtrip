// Mappe PBR generate su canvas: colore (sRGB), rugosità/metallo e normali (dati lineari).
import * as THREE from 'three';
import { rng } from './city.js';

const SIZE = 512;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

// rumore che si ripete senza cuciture
const LATTICE = (() => { const r = rng(42); return Float32Array.from({ length: 65536 }, () => r()); })();
function noise(u, v, fx, fy = fx) {
  const x = u * fx, y = v * fy, x0 = Math.floor(x), y0 = Math.floor(y);
  let a = x - x0, b = y - y0;
  a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
  const at = (i, j) => LATTICE[((((j % fy) + fy) % fy) * 251 + (((i % fx) + fx) % fx) * 7 + fx) & 65535];
  const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * a;
  const low = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * a;
  return top + (low - top) * b;
}
const fbm = (u, v, f) => noise(u, v, f) * 0.55 + noise(u, v, f * 2) * 0.3 + noise(u, v, f * 4) * 0.15;

function texture(data, color) {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  c.getContext('2d').putImageData(new ImageData(data, SIZE, SIZE), 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;      // solo le mappe di colore
  return t;
}

// paint(u, v) → { c: [r,g,b], rough, metal, h }
function bake(paint, depth) {
  const col = new Uint8ClampedArray(SIZE * SIZE * 4), orm = col.slice(), nrm = col.slice();
  const height = new Float32Array(SIZE * SIZE);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = y * SIZE + x, p = paint(x / SIZE, y / SIZE);
    col.set([...p.c, 255], i * 4);
    orm.set([255, p.rough * 255, (p.metal || 0) * 255, 255], i * 4);
    height[i] = p.h;
  }
  const at = (x, y) => height[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const nx = (at(x - 1, y) - at(x + 1, y)) * depth, ny = (at(x, y + 1) - at(x, y - 1)) * depth;
    const l = Math.hypot(nx, ny, 1);
    nrm.set([(nx / l) * 127 + 128, (ny / l) * 127 + 128, (1 / l) * 127 + 128, 255], (y * SIZE + x) * 4);
  }
  const rough = texture(orm, false);
  return { map: texture(col, true), roughnessMap: rough, metalnessMap: rough, normalMap: texture(nrm, false) };
}

function brick(u, v) {                   // 8 mattoni × 24 corsi, malta, sbeccature, colature
  const row = Math.floor(v * 24), bu = u * 8 + (row % 2) * 0.5, bx = bu - Math.floor(bu), by = v * 24 - row;
  const edge = Math.min(bx, 1 - bx) * 3, edgeY = Math.min(by, 1 - by);
  const chip = (noise(u, v, 96) - 0.5) * 0.12;
  const face = smooth(0.07, 0.17, Math.min(edge, edgeY) + chip);
  const tone = noise((Math.floor(bu) % 8) / 8, row / 24, 8, 24), grain = fbm(u, v, 64);
  let c = mix([186, 180, 170], [196, 160, 146].map((k) => k * (0.66 + tone * 0.55 + (grain - 0.5) * 0.35)), face);
  const dirt = smooth(0.45, 0.8, fbm(u, v, 5)) * 0.55 + smooth(0.55, 0.85, noise(u, v, 48, 3)) * 0.4;   // colature
  c = mix(c, [42, 36, 30], dirt);
  return { c, rough: 0.97 - face * 0.14 - tone * 0.05, h: face * 0.9 + grain * 0.35 };
}

function plaster(u, v) {                 // intonaco: grana, crepe, scrostature, aloni
  const grain = fbm(u, v, 96), blotch = fbm(u, v, 4);
  const crack = 1 - smooth(0.004, 0.016, Math.abs(fbm(u, v, 7) - 0.5) + (noise(u, v, 3) > 0.55 ? 0 : 1));
  const peel = smooth(0.66, 0.68, fbm(u, v, 9));
  let c = [222, 214, 202].map((k) => k * (0.86 + blotch * 0.24 + (grain - 0.5) * 0.14));
  c = mix(c, [150, 128, 108], peel);
  c = mix(c, [64, 54, 44], clamp(crack * 0.8 + smooth(0.5, 0.82, noise(u, v, 32, 2)) * 0.35 + smooth(0.6, 0.85, fbm(u, v, 3)) * 0.3));
  return { c, rough: 0.86 + grain * 0.12 + peel * 0.05, h: grain * 0.5 - crack * 0.9 - peel * 0.45 };
}

function metal(u, v) {                   // pannelli rivettati, graffi, ruggine che parte dai bordi
  const px = (u * 3) % 1, py = (v * 3) % 1, edge = Math.min(px, 1 - px, py, 1 - py);
  const rivet = smooth(0.03, 0.022, Math.hypot(Math.min(px, 1 - px) - 0.07, Math.min(py, 1 - py) - 0.07));
  const seam = smooth(0.02, 0.006, edge);
  const rust = smooth(0.56, 0.7, fbm(u, v, 24) * 0.55 + smooth(0.2, 0.0, edge) * 0.45 + smooth(0.55, 0.8, fbm(u, v, 6)) * 0.3);
  const scratch = smooth(0.8, 0.88, noise(u, v, 2, 160)) * smooth(0.5, 0.7, noise(u, v, 12));
  const brush = noise(u, v, 4, 256);
  let c = [176, 182, 192].map((k) => k * (0.86 + brush * 0.24) + scratch * 60);
  c = mix(c, [150, 74, 30].map((k) => k * (0.6 + fbm(u, v, 80) * 0.8)), rust);
  c = mix(c, [30, 28, 30], seam * 0.7);
  return { c, rough: clamp(0.26 + brush * 0.14 + rust * 0.6 - scratch * 0.15), metal: clamp(0.95 - rust * 0.9), h: rivet * 0.8 - seam * 0.7 + rust * fbm(u, v, 64) * 0.5 };
}

function asphalt(u, v) {                 // inerti, rappezzi, crepe, macchie d'olio
  const stone = noise(u, v, 160), fine = noise(u, v, 256);
  const patch = smooth(0.64, 0.655, fbm(u, v, 3));
  const crack = 1 - smooth(0.003, 0.012, Math.abs(fbm(u, v, 5) - 0.5) + (noise(u, v, 4) > 0.5 ? 0 : 1));
  const oil = smooth(0.7, 0.82, fbm(u, v, 11));
  const pebble = smooth(0.62, 0.8, stone);
  let c = [58, 60, 64].map((k) => k * (0.75 + fine * 0.5) + pebble * 70);
  c = mix(c, [34, 35, 38], patch * 0.8);
  c = mix(c, [12, 12, 14], clamp(crack + oil * 0.7));
  return { c, rough: clamp(0.82 + fine * 0.14 - oil * 0.45 - pebble * 0.1), h: pebble * 0.8 + fine * 0.3 - crack * 1.2 };
}

let cache;
export function textureSets() {
  cache ||= { brick: bake(brick, 2.2), plaster: bake(plaster, 1.8), metal: bake(metal, 2.4), asphalt: bake(asphalt, 1.6) };
  return cache;
}

// coordinate in metri sulla faccia (anche con scale diverse): la trama non si stira e non scivola
export function metricUV(shader, tile) {
  shader.vertexShader = 'varying vec3 vMetric;\n' + shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
    vec3 sc = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
    vec2 shift = vec2(0.);
    #ifdef USE_INSTANCING
      sc *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      shift = fract(instanceMatrix[3].xz * vec2(.137, .291));
    #endif
    vec3 mp = position * sc, an = abs(normal);
    vMetric = mp;
    vec2 muv = (an.x > .5 ? mp.zy : an.y > .5 ? mp.xz : mp.xy) / ${tile.toFixed(2)} + shift;
    #ifdef USE_MAP
      vMapUv = muv;
    #endif
    #ifdef USE_NORMALMAP
      vNormalMapUv = muv;
    #endif
    #ifdef USE_ROUGHNESSMAP
      vRoughnessMapUv = muv;
    #endif
    #ifdef USE_METALNESSMAP
      vMetalnessMapUv = muv;
    #endif`);
  shader.fragmentShader = 'varying vec3 vMetric;\n' + shader.fragmentShader;
}

// materiale con trama in metri per i singoli edifici (non istanziati)
export function surface(set, tile, options) {
  const m = new THREE.MeshStandardMaterial({ ...set, roughness: 1, metalness: set === textureSets().metal ? 1 : 0, ...options });
  m.onBeforeCompile = (sh) => metricUV(sh, tile);
  m.customProgramCacheKey = () => `surface-${tile}`;
  return m;
}
