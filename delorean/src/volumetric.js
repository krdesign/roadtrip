// Luce nell'aria: coni additivi senza profondità, e nebbia che si addensa in basso.
import * as THREE from 'three';

// nebbia: cresce con la distanza e vicino a terra (vale per tutti i materiali con fog)
THREE.ShaderChunk.fog_pars_vertex = `#ifdef USE_FOG
  varying float vFogDepth; varying float vFogY;
#endif`;
THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vFogY = dot(viewMatrix[1].xyz, mvPosition.xyz - viewMatrix[3].xyz);   // quota nel mondo
#endif`;
THREE.ShaderChunk.fog_pars_fragment = THREE.ShaderChunk.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth; varying float vFogY;');
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  float thick = fogDensity * (1. + .9 * exp(-max(vFogY, 0.) / 2.8));
  float fogFactor = 1. - exp(- thick * thick * vFogDepth * vFogDepth);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);
#endif`;

// cono con vertice nell'origine, lungo 1 verso -Y, raggio 1 alla base
export function beamGeometry() {
  return new THREE.CylinderGeometry(0.06, 1, 1, 32, 8, true).translate(0, -0.5, 0);
}

export function beamMaterial({ uniforms = {}, offset = '', strength = 0.3, floor = [0.1, 1.9] }) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uStrength: { value: strength }, uColor: { value: new THREE.Color(0xffffff) }, ...uniforms },
    vertexShader: `${offset ? 'uniform float uBlockX[8];' : ''}
      varying float vAlong; varying vec3 vN; varying vec3 vV; varying float vY; varying vec3 vC;
      uniform vec3 uColor;
      void main(){
        vAlong = -position.y;
        mat4 m = modelMatrix, full = modelMatrix;
        vec4 p = vec4(position, 1.);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; full = modelMatrix * instanceMatrix;
        #endif
        ${offset}
        vec4 w = m * p;
        vY = w.y;
        #ifdef USE_INSTANCING_COLOR
          vC = instanceColor;
        #else
          vC = uColor;
        #endif
        vec4 mv = viewMatrix * w;
        vec3 s2 = vec3(dot(full[0].xyz, full[0].xyz), dot(full[1].xyz, full[1].xyz), dot(full[2].xyz, full[2].xyz));
        vN = normalize(mat3(viewMatrix) * mat3(full) * (normal / s2));
        vV = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform float uStrength;
      varying float vAlong; varying vec3 vN; varying vec3 vV; varying float vY; varying vec3 vC;
      void main(){
        float core = pow(abs(dot(normalize(vN), normalize(vV))), 1.8);        // bordi sfumati
        float fall = pow(1. - clamp(vAlong, 0., 1.), 1.15);                     // più intenso alla lampada
        float soft = smoothstep(${floor[0].toFixed(2)}, ${floor[1].toFixed(2)}, vY);   // nessun taglio su strada e auto
        float near = smoothstep(1.5, 6., length(vV));                          // non abbaglia da vicino
        float far = exp(-length(vV) * .018);
        gl_FragColor = vec4(vC * (core * fall * soft * near * far * uStrength), 1.);
      }`,
  });
}

// i due fasci davanti ai fari
export function createHeadBeams() {
  const material = beamMaterial({ strength: 0.45, floor: [0.02, 0.6] });
  material.uniforms.uColor.value.set(0xcfe0ff);
  const group = new THREE.Group();
  for (const z of [0.6, -0.6]) {
    const cone = new THREE.Mesh(beamGeometry(), material);
    cone.position.set(2.3, 0.5, z);
    cone.scale.set(0.9, 8, 0.9);
    cone.rotation.z = Math.PI / 2 - 0.035;      // lungo +X, appena in giù
    cone.frustumCulled = false;
    group.add(cone);
  }
  return { group, material };
}
