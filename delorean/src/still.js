// Render statico isometrico. still.html = auto ferma; still.html?flash = un istante prima del salto.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createDash } from './dash.js';
import { createModel } from './car.js';
import { createTimeCircuits } from './timecircuits.js';

const FLASH = location.search.includes('flash');
const W = innerWidth, H = innerHeight;
let seed = 7;
const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
const V3 = THREE.Vector3;

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true });
renderer.setSize(W, H);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = FLASH ? 1.05 : 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(FLASH ? 0x03040c : 0x070a13);

const env = new THREE.Scene();
env.background = new THREE.Color(0x0b0e16);
const strip = (w, h, color, k, x, y, z) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
};
strip(14, 4, 0xbfd4ff, 1.6, 0, 9, 0);
strip(12, 1.2, 0xffffff, 2.4, 0, 3, 8);
strip(12, 1.2, 0x9db8ff, 1.4, 0, 3, -8);
strip(3, 6, 0xff7a2a, 2.2, -9, 2, 2);
strip(3, 6, 0x2aa8ff, 2.0, 9, 2, -3);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, 0.02).texture;
scene.environmentIntensity = 1.2;

// camera isometrica vera (ortografica, 45° e 35,26°)
const span = FLASH ? 6.4 : 4.9;
const camera = new THREE.OrthographicCamera(-span * W / H / 2, span * W / H / 2, span / 2, -span / 2, 0.1, 100);
const look = new V3(FLASH ? -0.7 : 0, 0.55, 0);
camera.position.copy(look).addScaledVector(new V3(1, Math.SQRT1_2 * 1.0, 1).normalize(), 20);
camera.lookAt(look);

const key = new THREE.DirectionalLight(0xfff0e2, FLASH ? 0.8 : 2);
key.position.set(2, 7, 4);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
key.shadow.radius = 6;
scene.add(key, new THREE.HemisphereLight(0x8fa6d8, 0x20140c, 0.5));
const lamp = (color, i, x, y, z, d = 6) => {
  const l = new THREE.PointLight(color, i, d);
  l.position.set(x, y, z); scene.add(l);
};
lamp(0x2aa8ff, 5, -2.4, 0.6, 1.8);
lamp(0xff7a2a, 4, 0.2, 0.15, 1.4, 3);

// pavimento scuro con griglia al neon che sfuma
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshStandardMaterial({ color: 0x0b0d14, roughness: 0.85, metalness: 0.1 }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
scene.add(floor);
const grid = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
  fragmentShader: `varying vec3 w; void main(){
    vec2 g=abs(fract(w.xz)-.5); float l=smoothstep(.485,.5,max(g.x,g.y));
    float f=exp(-dot(w.xz,w.xz)*.045);
    gl_FragColor=vec4(vec3(.05,.45,.8)*l*f*.55 + vec3(.02,.05,.1)*f,1.); }`,
}));
grid.rotation.x = -Math.PI / 2; grid.position.y = 0.002;
scene.add(grid);

// ───── auto ─────
const dash = await createDash();
dash.draw({ mphDeg: FLASH ? 111 : -150, rpmDeg: FLASH ? 80 : -76, dur: 52, dist: 56.8, temp: 24.5, mpg: 33, load: FLASH ? 0.9 : 0.1, cons: FLASH ? 42 : 25.9, limit: FLASH ? 1 : 0 });
const tex = new THREE.CanvasTexture(dash.canvas);
tex.colorSpace = THREE.SRGBColorSpace;
const time = createTimeCircuits(renderer);
if (FLASH) time.update(88);
const model = createModel(tex, time.unit);
model.setCockpit(false, false);
model.update(0.016, 0, { v: 0, slip: 0, load: FLASH ? 1 : 0.15, pedal: FLASH, accel: 0, rpm: 900, gear: 1, shift: 0, throttle: 0, WHEEL_R: 0.34 }, false);
if (FLASH) model.root.traverse((o) => { if (o.material?.emissive && o.material.emissive.getHex() === 0xff5a10) o.material.emissiveIntensity = 4; });
scene.add(model.root);

// ───── effetti ─────
function sprite(inner, mid) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, inner); r.addColorStop(0.25, mid); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const blue = sprite('rgba(255,255,255,1)', 'rgba(70,170,255,.55)');
const fire = sprite('rgba(255,245,200,1)', 'rgba(255,100,10,.6)');
function glow(map, x, y, z, s, opacity = 1, sy = s) {
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity }));
  m.position.set(x, y, z); m.scale.set(s, sy, 1);
  scene.add(m);
  return m;
}
// aloni di fari e coda
for (const z of [0.47, -0.47]) glow(blue, 2.34, 0.42, z, 0.7, 0.45);
for (const z of [0.55, -0.55]) glow(fire, -2.42, 0.7, z, 0.75, 0.35);

if (FLASH) {
  const core = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 3.2, 5) });
  const halo = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 0.5, 2), transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false });
  // fulmine: spezzata con spostamento del punto medio, con qualche ramo
  function bolt(a, b, jitter, r, branches = 2) {
    let pts = [a, b];
    for (let k = 0, j = jitter; k < 5; k++, j *= 0.55) {
      pts = pts.flatMap((p, i) => (i === pts.length - 1 ? [p] : [p, p.clone().lerp(pts[i + 1], 0.5).add(new V3(rnd(-j, j), rnd(-j, j), rnd(-j, j)))]));
    }
    const path = new THREE.CurvePath();
    for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
    for (const [mat, k] of [[core, 1], [halo, 3.6]]) scene.add(new THREE.Mesh(new THREE.TubeGeometry(path, 260, r * k * 0.75, 6, false), mat));
    for (let i = 0; i < branches; i++) {
      const s = pts[Math.floor(rnd(4, pts.length - 4))];
      bolt(s, s.clone().add(new V3(rnd(-0.7, 0.3), rnd(-0.2, 0.7), rnd(-0.6, 0.6))), jitter * 0.45, r * 0.45, 0);
    }
  }
  const front = () => new V3(2.6 + rnd(-0.1, 0.2), rnd(0.2, 1.0), rnd(-1, 1));
  for (let i = 0; i < 4; i++) {
    const s = i % 2 ? 1 : -1;
    bolt(front(), new V3(rnd(-0.5, 0.3), rnd(1.45, 1.75), s * rnd(0.3, 1)), 0.3, 0.008);
    bolt(new V3(rnd(1.6, 2.3), rnd(0.5, 0.9), s * 1.08), new V3(rnd(-2.4, -1.7), rnd(0.3, 1.2), s * rnd(1.0, 1.4)), 0.34, 0.007);
  }
  for (const [x, y, z, s] of [[2.6, 0.55, 0, 2.6], [2.5, 0.8, 0.7, 1.1], [2.5, 0.4, -0.8, 1.1], [-0.3, 1.55, 0.2, 1.0], [1.4, 0.35, 1.05, 1.1], [-1.32, 0.35, 1.05, 1.1]]) glow(blue, x, y, z, s * 0.6, 0.3);
  glow(blue, 2.7, 0.55, 0, 5, 0.45, 0.1);   // lama di luce orizzontale
  lamp(0x66c4ff, 9, 2.9, 1.2, 0.6, 6);
  lamp(0x66c4ff, 5, -0.5, 1.9, 0.8, 5);

  // scie di fuoco dietro le ruote
  for (const z of [0.86, -0.86]) {
    for (let i = 0; i < 150; i++) {
      const t = i / 150, x = -1.55 - t * 4.6;
      glow(fire, x + rnd(-0.07, 0.07), 0.06 + rnd(0, 0.2) * (1 - t * 0.5), z + rnd(-0.07, 0.07), 0.45 * (1 - t * 0.55), 0.5 * (1 - t), rnd(0.2, 0.55) * (1 - t * 0.5));
    }
    lamp(0xff6a10, 8, -2.9, 0.4, z, 4);
  }
  // scintille
  const spark = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 1.4, 0.35) });
  for (let i = 0; i < 130; i++) {
    const p = new V3(rnd(-4.5, -1.2), Math.pow(rnd(), 2) * 1.1, (rnd() > 0.5 ? 1 : -1) * rnd(0.75, 1.5));
    const m = new THREE.Mesh(new THREE.BoxGeometry(rnd(0.03, 0.16), 0.008, 0.008), spark);
    m.position.copy(p); m.rotation.set(0, rnd(-0.3, 0.3), rnd(-0.6, 0.1));
    scene.add(m);
  }
}

const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), FLASH ? 0.5 : 0.45, FLASH ? 0.45 : 0.5, FLASH ? 1.0 : 0.9));
composer.addPass(new OutputPass());
document.fonts.ready.then(() => { composer.render(); window.__ready = true; });
