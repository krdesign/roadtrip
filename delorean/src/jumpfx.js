// Effetti della partenza nel tempo: fulmini, scie di fuoco, scintille e bagliore davanti al muso.
import * as THREE from 'three';

const V3 = THREE.Vector3;
const rnd = (a, b) => a + Math.random() * (b - a);

function glowTexture(mid) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, mid); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// spezzata con spostamento del punto medio
function jagged(a, b, j) {
  let pts = [a, b];
  for (let k = 0; k < 4; k++, j *= 0.55) {
    pts = pts.flatMap((p, i) => (i === pts.length - 1 ? [p] : [p, p.clone().lerp(pts[i + 1], 0.5).add(new V3(rnd(-j, j), rnd(-j, j), rnd(-j, j)))]));
  }
  const path = new THREE.CurvePath();
  for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
  return path;
}

export function createJumpFx(scene) {
  const add = (o) => { o.frustumCulled = false; o.visible = false; scene.add(o); return o; };
  const core = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 3.2, 5), fog: false });
  const halo = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.15, 0.55, 2), transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const bolts = Array.from({ length: 12 }, () => [add(new THREE.Mesh(new THREE.BufferGeometry(), core)), add(new THREE.Mesh(new THREE.BufferGeometry(), halo))]);

  // dove scoccano: intorno alla scocca, oppure davanti al parabrezza se si è al volante
  const around = () => {
    const s = Math.random() < 0.5 ? -1 : 1;
    const k = Math.random();
    if (k < 0.35) return [new V3(rnd(2.4, 2.8), rnd(0.2, 1), rnd(-1, 1)), new V3(rnd(-0.6, 0.4), rnd(1.4, 1.9), s * rnd(0.2, 1))];
    if (k < 0.8) return [new V3(rnd(1.2, 2.4), rnd(0.3, 0.9), s * 1.12), new V3(rnd(-2.6, -1.4), rnd(0.3, 1.3), s * rnd(1.05, 1.5))];
    return [new V3(rnd(-1, 1), rnd(1.35, 1.6), rnd(-0.6, 0.6)), new V3(rnd(-2, 2), rnd(1.6, 2.8), rnd(-1.8, 1.8))];
  };
  const ahead = () => {
    const s = Math.random() < 0.5 ? -1 : 1;
    const a = new V3(rnd(2.3, 3.4), rnd(0.7, 1.1), s * rnd(0.6, 1.3));
    return [a, new V3(rnd(3.5, 8), rnd(0.9, 2.8), a.z * rnd(-0.6, 1.8))];
  };

  // fuoco: due scie che restano sull'asfalto
  const N = 130, fireMap = glowTexture('rgba(255,120,20,.7)');
  const pos = new Float32Array(N * 2 * 3), seed = new Float32Array(N * 2 * 2);
  for (let i = 0; i < N * 2; i++) seed.set([(i % N) / N, Math.random()], i * 2);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 2));
  const fu = { uTime: { value: 0 }, uLen: { value: 0 }, uOff: { value: 0 }, uFade: { value: 0 }, uH: { value: 800 }, map: { value: fireMap } };
  const fire = add(new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: fu, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec2 seed; uniform float uTime,uLen,uOff,uFade,uH; varying float vA; varying float vT;
      void main(){
        float side=gl_VertexID<${N}?1.:-1.;
        float t=seed.x, f=fract(seed.y*7.+uTime*(1.5+seed.y));
        vec3 p=vec3(-1.45-t*uLen-uOff+(seed.y-.5)*.2, .05+f*.55*(1.-t*.6), side*.86+(fract(seed.y*31.)-.5)*.2*(1.+f));
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float s=(.55-.3*t)*(1.-f*.6);
        gl_PointSize=s*uH*projectionMatrix[1][1]*.5/max(-mv.z,.5);
        vA=uFade*(1.-f)*(1.-t*.55); vT=f;
      }`,
    fragmentShader: `uniform sampler2D map; varying float vA; varying float vT;
      void main(){ vec3 c=texture2D(map,gl_PointCoord).rgb; gl_FragColor=vec4(c*mix(vec3(1.6,1.,.5),vec3(1.2,.25,.05),vT),vA*.75); }`,
  })));

  // scintille
  const S = 90, sparkPos = new Float32Array(S * 6);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparks = add(new THREE.LineSegments(sparkGeo, new THREE.LineBasicMaterial({ color: new THREE.Color(4, 2, 0.5), transparent: true, blending: THREE.AdditiveBlending, fog: false })));

  const blue = glowTexture('rgba(70,170,255,.55)');
  const sprite = () => add(new THREE.Sprite(new THREE.SpriteMaterial({ map: blue, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })));
  const portal = sprite(), blade = sprite();
  const light = new THREE.PointLight(0x66c4ff, 0, 10);
  light.position.set(2.8, 1.3, 0);
  const ember = new THREE.PointLight(0xff6a10, 0, 7);
  ember.position.set(-2.8, 0.5, 0);
  scene.add(light, ember);

  let time = 0, next = 0, len = 0, off = 0, fade = 0;
  return {
    resize(h) { fu.uH.value = h; },
    update(dt, { power, cockpit, gone, roll }) {
      time += dt;
      // le scie crescono con la potenza; a salto avvenuto restano indietro e si spengono
      if (power > 0.05 && !gone) { len += (2 + power * 7 - len) * Math.min(1, dt * 3); off = 0; fade = Math.max(fade, power); }
      else { off += roll * dt * (gone ? 0.15 : 1); fade = Math.max(0, fade - dt * 0.45); }
      fu.uTime.value = time; fu.uLen.value = len; fu.uOff.value = off; fu.uFade.value = fade;
      fire.visible = fade > 0.01;
      ember.intensity = fade * rnd(5, 9);

      const live = gone ? 0 : power;
      if ((next -= dt) <= 0) {
        next = 0.06;
        const count = Math.round(live * (cockpit ? 6 : bolts.length));
        bolts.forEach(([a, b], i) => {
          a.visible = b.visible = i < count && Math.random() < 0.8;
          if (!a.visible) return;
          const path = jagged(...(cockpit ? ahead() : around()), cockpit ? 0.45 : 0.32);
          const r = (cockpit ? 0.008 : 0.009) * rnd(0.6, 1.3);
          a.geometry.dispose(); b.geometry.dispose();
          a.geometry = new THREE.TubeGeometry(path, 96, r, 5, false);
          b.geometry = new THREE.TubeGeometry(path, 96, r * 3, 5, false);
        });
      }
      if (live <= 0.01) for (const [a, b] of bolts) a.visible = b.visible = false;

      sparks.visible = live > 0.25 && !cockpit;
      if (sparks.visible) {
        for (let i = 0; i < S; i++) {
          const x = rnd(-4.5, -1.3), y = Math.random() ** 2 * 1.2, z = (i % 2 ? 1 : -1) * rnd(0.75, 1.5), l = rnd(0.05, 0.25) * live;
          sparkPos.set([x, y, z, x - l, y + rnd(-0.04, 0.08), z], i * 6);
        }
        sparkGeo.attributes.position.needsUpdate = true;
      }

      const flicker = rnd(0.8, 1.15);
      portal.visible = blade.visible = live > 0.02;
      portal.position.set(cockpit ? 14 : 2.8, cockpit ? 1.2 : 0.6, 0);
      portal.scale.setScalar((cockpit ? 9 : 2.6) * live * flicker);
      portal.material.opacity = live * (cockpit ? 0.55 : 0.35);
      blade.position.copy(portal.position);
      blade.scale.set((cockpit ? 22 : 6) * live * flicker, cockpit ? 0.5 : 0.12, 1);
      blade.material.opacity = live * 0.5;
      light.intensity = live * 10 * flicker;
    },
  };
}
