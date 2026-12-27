// Materiali e dettagli da selleria, condivisi da sedili e abitacolo.
import * as THREE from 'three';

function texture(w, h, paint, rx = 1, ry = 1, color = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// pelle trapuntata a rombi, con impunture arancio
export function quilt(rx, ry, base = '#2b2d35', stitch = '#e35e17') {
  const map = texture(128, 128, (g) => {
    g.fillStyle = base; g.fillRect(0, 0, 128, 128);
    const soft = g.createRadialGradient(64, 64, 6, 64, 64, 66);
    soft.addColorStop(0, 'rgba(255,255,255,.12)'); soft.addColorStop(1, 'rgba(0,0,0,.35)');
    g.fillStyle = soft; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(0, 64); g.lineTo(64, 0); g.lineTo(128, 64); g.lineTo(64, 128); g.closePath(); g.stroke();
    g.strokeStyle = stitch; g.lineWidth = 2; g.setLineDash([7, 6]); g.stroke();
  }, rx, ry);
  return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness: 0.55 });
}

// reticolo forato (altoparlanti)
export function perforated() {
  const map = texture(64, 64, (g) => {
    g.fillStyle = '#4a4d55'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#07080a';
    for (const [x, y] of [[16, 16], [48, 16], [32, 48], [0, 48], [64, 48]]) { g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
  }, 7, 7);
  return new THREE.MeshStandardMaterial({ map, metalness: 0.6, roughness: 0.4 });
}

export function carbonFibre(rx, ry) {
  const map = texture(64, 64, (g) => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const flat = (x + y) % 4 < 2;
      const gr = g.createLinearGradient(x * 8, y * 8, x * 8 + (flat ? 0 : 8), y * 8 + (flat ? 8 : 0));
      gr.addColorStop(0, '#121317'); gr.addColorStop(0.5, '#40434b'); gr.addColorStop(1, '#121317');
      g.fillStyle = gr; g.fillRect(x * 8, y * 8, 8, 8);
    }
  }, rx, ry);
  return new THREE.MeshPhysicalMaterial({ map, metalness: 0.45, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.15 });
}

// impunture: trattini lungo una spezzata
export function stitches(parent, points, color = 0xe35e17, step = 0.022) {
  const pts = points.map((p) => new THREE.Vector3(...p));
  const marks = [];
  for (let i = 1; i < pts.length; i++) {
    const d = pts[i].clone().sub(pts[i - 1]), len = d.length(), n = Math.max(1, Math.floor(len / step));
    d.normalize();
    for (let k = 0; k < n; k++) marks.push([pts[i - 1].clone().addScaledVector(d, ((k + 0.5) / n) * len), d]);
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(step * 0.6, 0.0028, 0.0028),
    new THREE.MeshStandardMaterial({ color, roughness: 0.6, emissive: color, emissiveIntensity: 0.15 }), marks.length);
  const o = new THREE.Object3D();
  marks.forEach(([p, d], i) => {
    o.position.copy(p);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  parent.add(mesh);
  return mesh;
}
