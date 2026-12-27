// Scie di velocità: linee che sfrecciano intorno all'abitacolo, più lunghe quanto più si corre.
import * as THREE from 'three';

export function createStreaks(scene) {
  const N = 260, pos = new Float32Array(N * 6), end = new Float32Array(N * 2), seed = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    const side = Math.random() < 0.5 ? -1 : 1, top = Math.random() < 0.2;
    const y = top ? 2 + Math.random() * 2.5 : 0.12 + Math.random() * 2.4;
    const z = top ? (Math.random() - 0.5) * 7 : side * (1.7 + Math.random() * 4);
    const x = Math.random() * 40, s = Math.random();
    pos.set([x, y, z, x, y, z], i * 6);
    end.set([0, 1], i * 2); seed.set([s, s], i * 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('end', new THREE.BufferAttribute(end, 1));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const uniforms = { uDist: { value: 0 }, uSpeed: { value: 0 } };
  const lines = new THREE.LineSegments(geo, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute float end,seed; uniform float uDist,uSpeed; varying float vA;
      void main(){ vec3 p=position;
        p.x=mod(p.x-uDist*(1.+seed*.5),40.)-14.+end*(.2+uSpeed*uSpeed*5.);
        vA=(1.-end)*(.25+seed*.75)*smoothstep(.25,1.,uSpeed);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying float vA; void main(){ gl_FragColor=vec4(vec3(.65,.8,1.)*1.5,vA*.7); }`,
  }));
  lines.frustumCulled = false;
  scene.add(lines);
  return (dist, speed) => { uniforms.uDist.value = dist % 4000; uniforms.uSpeed.value = speed; lines.visible = speed > 0.25; };
}
