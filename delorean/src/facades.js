// Materiali procedurali per le città: facciate, vetrine e ologrammi (tutto in shader).
import * as THREE from 'three';

export const cityTime = { value: 0 };

const NOISE = `
  float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y); }
  // rettangolo con bordo antialias (p in celle 0..1)
  float rect(vec2 p, vec2 half_, vec2 w){ vec2 d=smoothstep(half_+w,half_-w,abs(p-.5)); return d.x*d.y; }
`;

// Le coordinate sono quelle dell'edificio (posizione × scala): il disegno non "scivola" quando scorre.
function patch(material, uniforms, body) {
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms, { uTime: cityTime });
    sh.vertexShader = 'varying vec3 vB; varying vec3 vS; varying vec3 vN0;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vS=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
      #ifdef USE_INSTANCING
        vS*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      #endif
      vB=position*vS; vN0=normal;`);
    sh.fragmentShader = `varying vec3 vB; varying vec3 vS; varying vec3 vN0; uniform float uTime,uK; uniform vec3 uA,uB;
      ${NOISE}` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float side=step(abs(vN0.y),.5);
        float alongX=step(.5,abs(vN0.z));
        vec2 uv=vec2(mix(vB.z,vB.x,alongX), vB.y+vS.y*.5);   // metri lungo la facciata e da terra
        float wide=mix(vS.z,vS.x,alongX), seed=h21(vec2(vS.y,vS.x)+alongX);
        vec3 glowC=vec3(0.); float rough=-1.;
        ${body}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n if(rough>=0.) roughnessFactor=rough;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance+=glowC;');
  };
  material.customProgramCacheKey = () => body;
  return material;
}

const uni = (a, b) => ({ uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) } });

// pannelli di cemento con giunti e colature (centro commerciale 1985)
export function concreteFacade(color) {
  return patch(new THREE.MeshStandardMaterial({ color, roughness: 0.92 }), uni(0x000000, 0x000000), `
    vec2 p=uv/vec2(2.4,1.2), w=fwidth(p)*1.5;
    vec2 seam=smoothstep(vec2(0.),w+.012,abs(fract(p)-.5)*-1.+.5);
    diffuseColor.rgb*=mix(1.,mix(.55,1.,seam.x*seam.y),side);
    diffuseColor.rgb*=.75+.5*vn(uv*2.3)*vn(uv*.4+seed*9.)+.15;
    diffuseColor.rgb*=1.-.45*side*smoothstep(.55,.85,vn(vec2(uv.x*3.,uv.y*.25)))*smoothstep(vS.y*.3,vS.y,uv.y);
  `);
}

// vetrina illuminata con scaffali, merce, sagome e riflesso
export function shopWindow() {
  return patch(new THREE.MeshStandardMaterial({ color: 0x120c08, roughness: 0.12, metalness: 0.3 }), uni(0xffc57a, 0x7a3a20), `
    vec3 room=mix(uB,uA,smoothstep(0.,vS.y,uv.y))*(.7+.3*vn(uv*1.5));
    float shelf=step(.9,fract(uv.y*2.2))*step(.25,uv.y);
    vec2 g=vec2(uv.x*5.,floor(uv.y*2.2));
    float goods=step(fract(uv.y*2.2),.25+.5*h21(floor(g)))*rect(vec2(fract(g.x),.5),vec2(.3,1.),vec2(.05))*step(.35,h21(floor(g)+4.));
    vec3 item=.5+.5*cos(6.28*(h21(floor(g))+vec3(0.,.33,.66)));
    room=mix(room,item*.8,goods*step(.2,uv.y)); room*=1.-.6*shelf;
    float px=(fract(uv.x/2.6+seed)-.5)*2.6;   // sagoma di un passante
    float man=step(length(vec2(px,uv.y-1.12)),.13)+step(abs(px),.2-.05*uv.y)*step(uv.y,1.0);
    room=mix(room,vec3(.05,.025,.02),clamp(man,0.,1.)*step(.6,h21(vec2(floor(uv.x/2.6+seed),seed))));
    float refl=smoothstep(.06,0.,abs(fract((uv.x+uv.y*1.3)/3.1)-.5))*.35;
    glowC=(room+refl)*side*alongX*1.25;
  `);
}

// cartellone olografico animato
export function hologram(a, b, seed) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { uTime: cityTime, uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uSeed: { value: seed } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 vUv; uniform float uTime,uSeed; uniform vec3 uA,uB; ${NOISE}
      void main(){
        float t=uTime+uSeed*7.;
        vec2 p=vUv; p.x+=step(.96,h21(vec2(floor(p.y*24.),floor(t*7.))))*.05;   // disturbo
        vec2 q=(p-.5)*vec2(1.,1.6);
        float rings=smoothstep(.02,0.,abs(fract(length(q)*5.-t*.6)-.5)-.04)*step(length(q),.42);
        float bars=step(p.y,.12+.3*vn(vec2(floor(p.x*16.),t*1.5)))*step(.15,fract(p.x*16.))*step(.06,p.y);
        float text_=step(.55,h21(floor(vec2(p.x*22.+t*3.,p.y*14.))))*step(.82,p.y)*step(p.y,.93);
        float edge=step(.48,max(abs(p.x-.5),abs(p.y-.5)));
        float scan=.75+.25*sin(p.y*220.-t*12.);
        vec3 col=mix(uA,uB,p.y)*(.07+rings*.8+bars+text_+edge)*scan;
        gl_FragColor=vec4(col*1.4,1.);
      }`,
  });
}
