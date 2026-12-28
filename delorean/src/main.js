import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createDash, mphToDeg, rpmToDeg } from './dash.js';
import { createModel } from './car.js';
import { createCar } from './physics.js';
import { createAudio } from './audio.js';
import { createTimeCircuits } from './timecircuits.js';
import { createWorlds, WORLDS } from './worlds.js';
import { textureSets } from './textures.js';
import { createMirror } from './reflect.js';
import { createHeadBeams } from './volumetric.js';
import { createStreaks } from './speed.js';
import { createJumpFx } from './jumpfx.js';

const $ = (id) => document.getElementById(id);
const V3 = THREE.Vector3;

async function boot() {
  const renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
  const DPR = Math.min(devicePixelRatio, 1.75);
  renderer.setPixelRatio(DPR);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05070c);
  scene.fog = new THREE.FogExp2(0x070a12, 0.022);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.03, 200);

  // ambiente per i riflessi: softbox e neon
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0b0e16);
  const strip = (w, h, color, k, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m);
  };
  strip(14, 4, 0xbfd4ff, 2.2, 0, 9, 0);
  strip(12, 1.2, 0xffffff, 3, 0, 3, 8);
  strip(12, 1.2, 0x9db8ff, 1.6, 0, 3, -8);
  strip(3, 6, 0xff7a2a, 2.4, -9, 2, 2);
  strip(3, 6, 0x2aa8ff, 2.0, 9, 2, -3);
  strip(30, 30, 0x1a1c22, 1, 0, -6, 0);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(envScene, 0.02).texture;

  scene.environmentIntensity = 1.5;

  // cielo: orizzonte al neon, per staccare la sagoma dal fondo
  const skyU = { uLab: { value: 0 } };
  for (const k of ['low', 'high', 'glow', 'glow2']) skyU[k] = { value: new THREE.Color() };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec3 vP; uniform float uLab; uniform vec3 low,high,glow,glow2;
      void main(){ float h=normalize(vP).y;
        vec3 c=mix(low,high,smoothstep(0.,.5,h));
        c+=glow*exp(-abs(h)*14.)+glow2*exp(-abs(h-.09)*9.);
        c=mix(c,mix(vec3(.018,.024,.038),vec3(.004,.006,.01),smoothstep(0.,.6,h)),uLab);
        gl_FragColor=vec4(c,1.); }`,
  }));
  scene.add(sky);

  // luci e ombre
  const hemi = new THREE.HemisphereLight(0x9ab4e8, 0x1a120c, 0.9);
  scene.add(hemi);
  const moon = new THREE.DirectionalLight(0xcfdcff, 3.2);
  moon.position.set(3, 6, 4);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 18 });
  moon.shadow.bias = -0.0004;
  moon.shadow.normalBias = 0.02;
  scene.add(moon);
  const rim = new THREE.PointLight(0xff6a1a, 9, 9);
  rim.position.set(-3.4, 1.2, -1.8);
  const fill = new THREE.PointLight(0x2a8cff, 7, 9);
  fill.position.set(2.8, 1.6, -2.6);
  const cabin = new THREE.PointLight(0xffb27a, 0.35, 2);
  cabin.position.set(-0.1, 1.12, -0.05);
  const footwell = new THREE.PointLight(0xff8a3c, 0, 1.4);
  footwell.position.set(0.15, 0.5, 0.05);
  scene.add(rim, fill, cabin, footwell);
  const key = new THREE.DirectionalLight(0xfff0e0, 1.4);
  key.position.set(-2, 3, -5);
  scene.add(key);
  for (const z of [0.6, -0.6]) {
    const s = new THREE.SpotLight(0xdfe9ff, 22, 24, 0.4, 0.7, 1.6);
    s.position.set(2.45, 0.55, z);
    s.target.position.set(12, 0, z * 2);
    scene.add(s, s.target);
  }

  // strada: asfalto bagnato procedurale, che scorre
  const road = { uDist: { value: 0 }, uSpeed: { value: 0 }, uFire: { value: 0 }, uLab: skyU.uLab, uMode: { value: 0 } };
  // asfalto: mappe ripetute ogni 4 m, che scorrono con la distanza
  const asphalt = textureSets().asphalt;
  for (const t of [asphalt.map, asphalt.roughnessMap, asphalt.normalMap]) t.repeat.set(40, 15);
  const roadMat = new THREE.MeshStandardMaterial({ map: asphalt.map, roughnessMap: asphalt.roughnessMap, normalMap: asphalt.normalMap, roughness: 1, metalness: 0.1, normalScale: new THREE.Vector2(0.45, 0.45), envMap: scene.environment, envMapIntensity: 0.4 });
  const mirror = createMirror();
  roadMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, road, mirror.uniforms);
    sh.vertexShader = 'varying vec3 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    sh.fragmentShader = `varying vec3 vW; uniform float uDist,uSpeed,uFire,uLab,uMode; float puddle, damp;
      uniform sampler2D uMirror; uniform mat4 uMirrorMatrix;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    ` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float x=vW.x+uDist;
        float blur=1.+uSpeed*.25;
        // pozzanghere e aloni d'acqua asciugata
        float water=n(vec2(x*.3,vW.z*.55))+.28*n(vec2(x*1.4,vW.z*2.1))+.06*n(vec2(x*7./blur,vW.z*9.));
        puddle=smoothstep(.74,.8,water)*(1.-uLab);
        damp=smoothstep(.56,.74,water)*(1.-uLab);
        float tide=smoothstep(.022,0.,abs(water-.6))+.6*smoothstep(.018,0.,abs(water-.52));
        float wear=.45+diffuseColor.r*9.;
        float dash=step(abs(abs(vW.z)-1.75),.06)*step(fract(x/4.),.5);
        float edge=step(abs(abs(vW.z)-5.2),.08);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.77,.72)*wear,dash);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.45,.08)*wear,edge);
        if(uMode<.5){ // stalli del parcheggio
          float az=abs(vW.z);
          float stall=step(abs(fract(x/3.)-.5),.02)*step(5.4,az)*step(az,9.5)+step(abs(az-9.5),.05);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.6),clamp(stall,0.,1.));
        } else if(uMode<1.5){ // marciapiedi e doppia linea
          diffuseColor.rgb=mix(diffuseColor.rgb*1.6,vec3(.85,.6,.1),step(abs(abs(vW.z)-.09),.035));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.29,.25)*(1.-.3*step(.96,fract(x))),step(6.4,abs(vW.z)));
        }
        vec2 gq=abs(fract(vW.xz*2.)-.5);
        float grid=step(.485,max(gq.x,gq.y))*smoothstep(9.,2.,length(vW.xz));
        diffuseColor.rgb*=1.-.35*damp-.35*puddle;
        diffuseColor.rgb+=vec3(.012,.013,.015)*tide*(1.-puddle);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.03,.035,.045)+grid*vec3(.08,.2,.3),uLab);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor=mix(mix(mix(roughnessFactor,.35,damp),.07,puddle),.6,uLab);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal=normalize(mix(normal,nonPerturbedNormal,max(puddle,uLab)));`)
      .replace('#include <opaque_fragment>', `
        // riflesso planare: deformato dalle normali, sfocato in verticale, più forte di taglio
        vec3 nW=inverseTransformDirection(normal,viewMatrix);
        vec4 rc=uMirrorMatrix*vec4(vW,1.);
        vec2 ruv=rc.xy/rc.w+nW.xz*mix(.045,.008,puddle);
        float spread=mix(mix(.022,.012,damp),.0025,puddle);
        vec3 refl=vec3(0.); float sum=0.;
        for(int i=-4;i<=4;i++){
          float g=exp(-float(i*i)/8.);
          refl+=texture2D(uMirror,ruv+vec2(0.,float(i)*spread*.5)).rgb*g; sum+=g;
        }
        refl/=sum;
        float graze=pow(1.-clamp(normalize(cameraPosition-vW).y,0.,1.),3.);
        float k=mix(mix(.07,.22,damp),.62,puddle)*mix(1.,2.4,graze)*(1.-uLab);
        outgoingLight=mix(outgoingLight,refl,clamp(k,0.,.95));
        #include <opaque_fragment>`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        // scie di fuoco a 88 mph
        float lane=exp(-pow((abs(vW.z)-.84)*16.,2.));
        float flame=n(vec2(x*5.,vW.z*9.))*n(vec2(x*13.+uDist,vW.z*20.));
        float behind=smoothstep(-.9,-1.6,vW.x)*smoothstep(-18.,-4.,vW.x);
        if(uMode>1.5){ // griglia al neon
          vec2 q=abs(fract(vec2(x/3.,vW.z/2.6))-.5);
          totalEmissiveRadiance+=(vec3(.0,.5,.8)*step(.488,q.x)+vec3(.7,.05,.45)*step(.485,q.y))*(1.-uLab);
        }
        totalEmissiveRadiance+=vec3(9.,2.6,.3)*uFire*lane*behind*smoothstep(.12,.6,flame);`);
  };
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(160, 60), roadMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const beams = createHeadBeams();
  scene.add(beams.group);
  const worlds = createWorlds(scene, { skyU, sun: moon, hemi });
  const streaks = createStreaks(scene);

  // particelle: fiamme, fumo gomme, scintille
  function particles(max, additive, soft) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(max * 3), colr = new Float32Array(max * 4), size = new Float32Array(max);
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colr, 4));
    geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: { uH: { value: 1 } },
      vertexShader: `attribute vec4 color; attribute float size; uniform float uH; varying vec4 vC;
        void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv;
          gl_PointSize=size*uH*projectionMatrix[1][1]*.5/max(.1,-mv.z); }`,
      fragmentShader: `varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.;
          gl_FragColor=vec4(vC.rgb,vC.a*smoothstep(1.,${soft.toFixed(2)},d)); }`,
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    scene.add(points);
    const list = Array.from({ length: max }, () => ({ life: 0 }));
    let next = 0;
    return {
      mat,
      emit(o) { Object.assign(list[next], o, { max: o.life }); next = (next + 1) % max; },
      update(dt, drift) {
        list.forEach((p, i) => {
          if (p.life <= 0) { colr[i * 4 + 3] = 0; size[i] = 0; return; }
          p.life -= dt;
          const k = Math.max(0, p.life / p.max);
          p.vy += p.g * dt;
          p.x += (p.vx - drift * p.drag) * dt; p.y += p.vy * dt; p.z += p.vz * dt;
          if (p.y < 0.02 && p.g < 0) { p.y = 0.02; p.vy *= -0.4; }
          pos.set([p.x, p.y, p.z], i * 3);
          colr.set([p.r * (0.4 + 0.6 * k), p.gr * k, p.b * k, p.a * k], i * 4);
          size[i] = p.s * (1 + (1 - k) * p.grow);
        });
        for (const n of ['position', 'color', 'size']) geo.attributes[n].needsUpdate = true;
      },
    };
  }
  const fire = particles(500, true, 0.0);
  const smoke = particles(400, false, 0.1);
  const rain = particles(350, true, 0.2);

  // cruscotto + auto
  let audio = null;
  const dash = await createDash();
  const dashTex = new THREE.CanvasTexture(dash.canvas);
  dashTex.colorSpace = THREE.SRGBColorSpace;
  dashTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const time = createTimeCircuits(renderer);
  const model = createModel(dashTex, time.unit, () => { audio?.click(); navigator.vibrate?.(12); });
  scene.add(model.root);

  // post: bloom + sfocatura di velocità, aberrazione, vignetta
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.26, 0.4, 1.2);   // soglia alta, forza bassa: brillano solo le luci
  // limita i picchi HDR: un singolo riflesso non deve accecare il bloom
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
      void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; gl_FragColor=vec4(clamp(c,0.,3.),1.); }`,
  }));
  composer.addPass(bloom);
  const fx = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uKeep: { value: 0 }, uSpeed: { value: 0 }, uTime: { value: 0 }, uFlash: { value: 0 }, uCenter: { value: new THREE.Vector2(0.5, 0.55) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uSpeed,uTime,uFlash,uKeep; uniform vec2 uCenter; varying vec2 vUv;
      void main(){
        vec2 d=vUv-uCenter; float r=length(d);
        float amt=uSpeed*uSpeed*smoothstep(.16,.7,r)*.11*mix(1.,smoothstep(.56,.7,vUv.y),uKeep);  // nel cockpit il quadro resta nitido
        vec3 c=vec3(0.);
        for(int i=0;i<8;i++){
          vec2 u=vUv-d*amt*(float(i)/7.);
          float ca=.0015*uSpeed*r*r*4.;
          c+=vec3(texture2D(tDiffuse,u+d*ca).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-d*ca).b);
        }
        c/=8.;
        c*=1.-.55*smoothstep(.35,.95,r);
        c+=vec3(.6,.75,1.)*uFlash;
        c+=(fract(sin(dot(vUv+fract(uTime),vec2(12.9898,78.233)))*43758.5453)-.5)*.012;
        gl_FragColor=vec4(c,1.);
      }`,
  });
  composer.addPass(fx);
  composer.addPass(new OutputPass());

  const jumpFx = createJumpFx(scene);

  // ───── input ─────
  const car = createCar();
  audio = createAudio();
  let view = 'cockpit', yaw = 0.75, pitch = 0.22, zoom = 1;
  let holds = 0, burstUntil = 0, keyDown = false, auto = false, doorsOpen = false;
  const pointers = new Map();
  let pinch = 0;
  let head = 0, headGoal = 0, headMax = 0.45;   // rotazione della testa (rad, positivo = destra)
  const press = () => { audio.start(); burstUntil = performance.now() + 1100; $('hint').classList.add('off'); };

  const cv = $('gl');
  const startGas = (p) => { if (p.mode === 'pending' && !doorsOpen && view !== 'interior') { p.mode = 'gas'; holds++; press(); } };
  function setDoors(open) {
    doorsOpen = open;
    $('doors').setAttribute('aria-pressed', open);
    if (!open) return;
    auto = false; $('auto').setAttribute('aria-pressed', false);
    car.v = 0; holds = 0; burstUntil = 0;
    if (view !== 'exterior') setView('exterior');
    yaw = 1.05; pitch = 0.18;
  }
  cv.addEventListener('pointerdown', (e) => {
    try { cv.setPointerCapture(e.pointerId); } catch { /* puntatore sintetico */ }
    const p = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, down: performance.now(), mode: 'pending' };
    pointers.set(e.pointerId, p);
    // nel cockpit aspetto un attimo per capire se è uno swipe
    if (view === 'cockpit') p.timer = setTimeout(() => startGas(p), 160);
    else startGas(p);
  });
  cv.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (view === 'cockpit') {
      const tx = p.x - p.x0;
      const early = p.mode === 'gas' && performance.now() - p.down < 450;
      if ((p.mode === 'pending' || early) && Math.abs(tx) > 24 && Math.abs(tx) > Math.abs(p.y - p.y0)) {
        clearTimeout(p.timer);
        if (p.mode === 'gas') { holds = Math.max(0, holds - 1); burstUntil = 0; }
        p.mode = 'look';
        p.from = head;
      }
      // trascino la scena: dito verso sinistra = guardo a destra
      if (p.mode === 'look') headGoal = THREE.MathUtils.clamp(p.from - (tx / innerWidth) * 1.1, -0.25, headMax);
      return;
    }
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch) zoom = THREE.MathUtils.clamp(zoom * pinch / d, 0.45, 1.8);
      pinch = d;
    } else {
      yaw -= dx * 0.006;
      pitch = THREE.MathUtils.clamp(pitch + dy * 0.004, -0.02, 1.25);
    }
  });
  const release = (e) => {
    const p = pointers.get(e.pointerId);
    pinch = 0;
    if (!p) return;
    pointers.delete(e.pointerId);
    clearTimeout(p.timer);
    if (p.mode === 'gas') holds = Math.max(0, holds - 1);
    else if (p.mode === 'pending' && e.type === 'pointerup' && !doorsOpen && view !== 'interior') press();    // tocco rapido
    else if (p.mode === 'look') {                                        // scatto su strada o date
      const moved = head - p.from;
      headGoal = moved > 0.07 ? headMax : moved < -0.07 ? 0 : headGoal > headMax / 2 ? headMax : 0;
    }
  };
  cv.addEventListener('pointerup', release);
  cv.addEventListener('pointercancel', release);
  $('look').addEventListener('click', () => { headGoal = headGoal > headMax / 2 ? 0 : headMax; });
  cv.addEventListener('wheel', (e) => { zoom = THREE.MathUtils.clamp(zoom * (1 + e.deltaY * 0.001), 0.45, 1.8); }, { passive: true });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('keydown', (e) => {
    if (view === 'cockpit' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) headGoal = e.code === 'ArrowRight' ? headMax : 0;
    if ((e.code === 'Space' || e.code === 'ArrowUp') && e.target === document.body) { e.preventDefault(); if (!keyDown) press(); keyDown = true; }
  });
  addEventListener('keyup', (e) => { if (e.code === 'Space' || e.code === 'ArrowUp') keyDown = false; });
  addEventListener('blur', () => { holds = 0; keyDown = false; for (const p of pointers.values()) clearTimeout(p.timer); pointers.clear(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) audio.suspend(); });

  function setView(v) {
    view = v;
    head = headGoal = 0;
    for (const p of pointers.values()) clearTimeout(p.timer);
    for (const b of document.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed', b.dataset.view === v);
    if (v === 'exterior') { yaw = 0.75; pitch = 0.2; zoom = 1; }
    if (v === 'interior') { yaw = 2.55; pitch = 0.78; zoom = 1; }
    $('hint').hidden = v === 'interior';
    $('hud').classList.toggle('show', v === 'exterior');
  }
  for (const b of document.querySelectorAll('[data-view]')) b.addEventListener('click', () => setView(b.dataset.view));
  $('doors').addEventListener('click', () => setDoors(!doorsOpen));
  $('sound').addEventListener('click', () => { audio.start(); $('sound').setAttribute('aria-pressed', audio.toggle()); });
  $('auto').addEventListener('click', () => { audio.start(); auto = !auto; $('auto').setAttribute('aria-pressed', auto); });

  const hud = $('hud'), hg = hud.getContext('2d');
  hud.width = 1296; hud.height = 500;

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(DPR);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    fire.mat.uniforms.uH.value = smoke.mat.uniforms.uH.value = rain.mat.uniforms.uH.value = h * DPR;
    jumpFx.resize(h * DPR);
    mirror.resize(w * DPR, h * DPR);
  }
  addEventListener('resize', resize);
  resize();
  setView('cockpit');

  // ───── loop ─────
  const camPos = new V3(-6, 2.5, 4), camAim = new V3(), wantPos = new V3(), wantAim = new V3(), tmp = new V3(), norm = new V3();
  let last = performance.now(), t = 0, dist = 0, needleM = mphToDeg(0), needleR = rpmToDeg(3.6), vm = 0, vr = 0;
  let lift = 0, flash = 0, jumpT = -1, armed = true, lock = false, dashT = 0, fov = 45, shownGear = '';

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now; t += dt;
    const held = keyDown || holds > 0;
    if (!held) lock = false;
    const pressed = !lock && (auto || held || now < burstUntil);
    car.step(dt, pressed);
    audio.update(car);
    const mph = car.mph(), speed = Math.min(1, mph / 95);
    const roll = car.v * 1.35;   // il paesaggio scorre un po' più veloce del reale: si percepisce meglio
    dist += roll * dt;

    // lancette con inerzia
    vm += ((mphToDeg(mph) - needleM) * 130 - vm * 16) * dt; needleM += vm * dt;
    const units = car.rpm / 250 + (car.rpm > 6000 ? Math.sin(t * 60) * 0.25 : 0);
    vr += ((rpmToDeg(units) - needleR) * 190 - vr * 17) * dt; needleR += vr * dt;

    renderer.toneMappingExposure = 1.2;
    if (doorsOpen && (car.v > 1 || view !== 'exterior')) setDoors(false);
    model.update(dt, t, car, doorsOpen);

    road.uDist.value = dist % 4000;
    road.uSpeed.value = roll;
    for (const tx of [asphalt.map, asphalt.roughnessMap, asphalt.normalMap]) tx.offset.x = (dist / 4) % 1;
    worlds.update(dt, t, roll);
    streaks(dist, speed);

    // salto temporale a 88 mph: lampo, sparizione, nuova epoca
    if (jumpT < 0 && armed && mph >= 88) { jumpT = 0; armed = false; flash = 1; }
    if (jumpT >= 0) {
      const before = jumpT;
      jumpT += dt;
      if (before < 1.5 && jumpT >= 1.5) {
        time.jump();
        const next = (worlds.index + 1) % WORLDS.length;
        worlds.set(next);
        road.uMode.value = next;
        road.uFire.value = 0;
        $('place').textContent = WORLDS[next].name;
        car.v = 17; car.gear = 1; flash = 1.3; burstUntil = 0; auto = false; lock = true;
        $('auto').setAttribute('aria-pressed', false);
      }
      if (jumpT > 3) jumpT = -1;
    }
    if (!armed && jumpT < 0 && mph < 60) armed = true;
    const vanished = jumpT > 0.45 && jumpT < 1.5 && view === 'exterior';
    model.root.visible = !vanished;
    flash = Math.max(0, flash - dt * 1.8);
    const burning = jumpT >= 0 && jumpT < 1.5 ? 1.4 : mph >= 84 ? (mph - 84) / 4 : 0;
    road.uFire.value += (burning - road.uFire.value) * Math.min(1, dt * 4);
    // fulmini e fuoco: montano da 76 mph, massimi durante il salto
    const power = jumpT >= 0 && jumpT < 1.5 ? 1 : jumpT < 0 && armed ? THREE.MathUtils.clamp((mph - 76) / 11, 0, 1) : 0;
    jumpFx.update(dt, { power, cockpit: view === 'cockpit', gone: vanished, roll });
    if (power > 0.6 && !vanished && Math.random() < dt * 5) flash = Math.max(flash, 0.22 * power);

    // particelle
    const calm = 1;
    for (const z of vanished ? [] : [0.5, -0.5]) {
      if (car.load > 0.4 && Math.random() < car.load * calm) {
        const n = car.shift > 0 ? 9 : 2;
        for (let i = 0; i < n; i++) fire.emit({ x: -2.24, y: 0.34, z, vx: -2.5 - Math.random() * 3, vy: (Math.random() - 0.5) * 0.4, vz: (Math.random() - 0.5) * 0.3, g: 0, drag: 0.1, life: 0.08 + Math.random() * (car.shift > 0 ? 0.22 : 0.08), r: car.rpm > 5200 ? 5 : 1.2, gr: 2, b: car.rpm > 5200 ? 0.8 : 5, a: 0.8, s: 0.1, grow: 1.2 });
      }
      if (car.slip > 0.05 && Math.random() < car.slip) smoke.emit({ x: -1.5 + Math.random() * 0.2, y: 0.08, z: z * 1.7, vx: -1.5 - Math.random() * 2, vy: 0.3 + Math.random() * 0.6, vz: (Math.random() - 0.5) * 1.4, g: 0.1, drag: 0.4, life: 1.1, r: 0.42, gr: 0.45, b: 0.5, a: 0.3, s: 0.28, grow: 3.5 });
      if (mph > 70 && Math.random() < 0.5 * calm) fire.emit({ x: -1.45, y: 0.04, z: z * 1.7, vx: -3 - Math.random() * 4, vy: Math.random() * 2.2, vz: (Math.random() - 0.5) * 1.5, g: -9, drag: 0.5, life: 0.5, r: 6, gr: 2.4, b: 0.4, a: 1, s: 0.03, grow: 0 });
    }
    if (car.v > 8 && view !== 'cockpit' && Math.random() < speed) rain.emit({ x: 9, y: 0.2 + Math.random() * 2.6, z: (Math.random() - 0.5) * 8, vx: 0, vy: 0, vz: 0, g: 0, drag: 1.3, life: 0.6, r: 0.6, gr: 0.8, b: 1.3, a: 0.5, s: 0.035, grow: 0 });
    fire.update(dt, car.v * 0.4); smoke.update(dt, car.v * 0.3); rain.update(dt, car.v);

    // camera
    const aspect = camera.aspect, narrow = aspect < 1;
    model.interior.visible = true;
    model.body.visible = view === 'exterior';
    model.setCockpit(view !== 'exterior', narrow, view === 'interior');
    cabin.intensity = view === 'exterior' ? 0.35 : view === 'interior' ? 1.4 : 0.85;
    footwell.intensity = view === 'exterior' ? 0 : 0.3;
    let wantFov = 42;
    if (view === 'cockpit') {
      // occhi di un pilota seduto: 85 cm dal quadro, 57 cm dal volante, un po' più in alto
      model.interior.updateWorldMatrix(true, false);
      wantFov = narrow ? 72 : aspect > 2 ? 44 : 52;
      wantPos.set(-0.45, 1.14, -0.3).applyMatrix4(model.interior.matrixWorld);
      wantAim.set(0.4, narrow ? 0.85 : 0.875, narrow ? -0.3 : -0.22).applyMatrix4(model.interior.matrixWorld);
    } else if (view === 'interior') {
      // spaccato senza tetto: si trascina per girare intorno all'abitacolo
      const R = 2.15 * zoom * Math.max(1, 1.05 / aspect), y = yaw, p = Math.max(0.3, pitch);
      wantAim.set(-0.3, 0.55, 0);
      wantPos.set(wantAim.x + Math.cos(y) * Math.cos(p) * R, wantAim.y + Math.sin(p) * R, Math.sin(y) * Math.cos(p) * R);
      wantFov = 42;
    } else {
      const R = 6.4 * zoom * Math.max(1, 1.15 / aspect);
      const sway = pointers.size ? 0 : Math.sin(t * 0.23) * 0.08;
      wantAim.set(-0.1, 0.6, 0);
      wantPos.set(Math.cos(yaw + sway) * Math.cos(pitch) * R, Math.max(0.25, Math.sin(pitch) * R + wantAim.y), Math.sin(yaw + sway) * Math.cos(pitch) * R);
      wantFov = 40 + speed * 9 * calm;
    }
    const k = Math.min(1, dt * 4);
    camPos.lerp(wantPos, k); camAim.lerp(wantAim, k);
    fov += (wantFov + car.throttle * 3 + (view === 'cockpit' ? speed * speed * 9 : 0) - fov) * k;
    camera.fov = fov;
    lift += ((view === 'exterior' ? 0.09 : 0) - lift) * k;
    camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight * lift, innerWidth, innerHeight);
    camera.position.copy(camPos);
    const shake = (speed * 0.006 + car.load * 0.0025 + car.slip * 0.006 + flash * 0.02) * calm * (view === 'cockpit' ? 0.3 : 1);
    // testa che ruota dal quadro verso le date
    const look = $('look');
    look.hidden = !(view === 'cockpit' && narrow);
    if (view === 'cockpit') {
      model.timeUnit.getWorldPosition(tmp);
      const toDates = Math.atan2(tmp.z - camPos.z, tmp.x - camPos.x);
      headMax = narrow ? toDates : 0.3;
      head += (Math.min(headGoal, headMax) - head) * Math.min(1, dt * 7);
      const turned = THREE.MathUtils.clamp(head / headMax, 0, 1);
      if (narrow) camera.fov = fov * (1 - 0.3 * turned);    // ci si avvicina un po' per leggere
      camera.updateProjectionMatrix();
      const text = turned > 0.5 ? '‹ Strada' : 'Date ›';
      if (look.textContent !== text) look.textContent = text;
    }
    camera.position.x += (Math.random() - 0.5) * shake;
    camera.position.y += (Math.random() - 0.5) * shake;
    if (view === 'cockpit') {
      tmp.subVectors(camAim, camPos).applyAxisAngle(new V3(0, 1, 0), -head).add(camera.position);
      camera.lookAt(tmp);
    } else camera.lookAt(camAim);

    fx.uniforms.uSpeed.value = speed * calm;
    fx.uniforms.uKeep.value = view === 'cockpit' ? 1 : 0;
    beams.group.visible = view !== 'interior' && !vanished;
    beams.material.uniforms.uStrength.value = view === 'cockpit' ? 0.13 : 0.5;
    fx.uniforms.uTime.value = t;
    fx.uniforms.uFlash.value = flash * flash * 0.8;
    bloom.strength = view === 'cockpit' ? 0.18 : 0.24 + road.uFire.value * 0.3;

    time.update(mph);

    // texture del cruscotto a ~30 fps
    dashT += dt;
    if (dashT > 0.032) {
      dashT = 0;
      dash.draw({
        mphDeg: needleM, rpmDeg: needleR,
        dur: Math.floor(car.dur / 60), dist: car.dist, temp: car.temp,
        mpg: Math.round(33 - car.load * 17), load: car.load * 0.9 + 0.1,
        cons: 25.9 + car.load * 17 + speed * 3 - (car.pedal ? 0 : speed * 14),
        limit: mph > 78 ? (mph > 86 ? 0.6 + 0.4 * Math.sin(t * 18) : 0.4) : 0,
      });
      dashTex.needsUpdate = true;
      if (view !== 'cockpit') { hg.clearRect(0, 0, 1296, 500); hg.drawImage(dash.canvas, 0, 0, 1296, 500); }
    }
    $('mph').textContent = Math.round(mph);
    const gear = car.v < 0.3 && !pressed ? 'N' : String(car.gear + 1);
    if (gear !== shownGear) $('gear').textContent = shownGear = gear;

    mirror.render(renderer, scene, camera, ground);
    composer.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  $('load').remove();
  window.__sim = { setDoors, orbit: (y, p, z) => { yaw = y; pitch = p; zoom = z; }, car, setView, worlds };
}

boot().catch((e) => { $('load').textContent = 'Errore: ' + e.message; console.error(e); });
