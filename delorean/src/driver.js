// Mani e avambracci del pilota: seguono il volante. Coordinate locali del volante.
import * as THREE from 'three';

export function createHands() {
  const g = new THREE.Group();
  const glove = new THREE.MeshStandardMaterial({ color: 0x17181c, roughness: 0.55 });
  const jacket = new THREE.MeshStandardMaterial({ color: 0x8a2f1c, roughness: 0.85 });
  const add = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  const limb = (a, b, r1, r2, mat) => {
    const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p);
    const m = add(new THREE.CylinderGeometry(r2, r1, d.length(), 16), mat, 0, 0, 0);
    m.position.copy(p).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    add(new THREE.SphereGeometry(r2, 16, 10), mat, ...b);
  };
  for (const k of [1, -1]) {
    const z = k * 0.163;
    for (let i = 0; i < 4; i++) {          // dita avvolte sull'impugnatura
      const f = add(new THREE.TorusGeometry(0.025, 0.0095, 8, 20, Math.PI * 1.35), glove, 0, 0.022 - i * 0.02, z);
      f.rotation.x = Math.PI / 2;
      f.rotation.z = -Math.PI * 0.2 + (k > 0 ? 0 : -Math.PI * 0.3);
    }
    limb([0.004, 0.035, z - k * 0.026], [0.022, -0.012, z - k * 0.04], 0.011, 0.009, glove);   // pollice
    limb([-0.032, -0.012, z + k * 0.012], [-0.07, -0.045, z + k * 0.03], 0.03, 0.028, glove);  // palmo e polso
    limb([-0.07, -0.045, z + k * 0.03], [-0.31, -0.2, z + k * 0.1], 0.03, 0.05, jacket);       // avambraccio
  }
  return g;
}
