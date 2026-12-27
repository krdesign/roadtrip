// Contatori temporali a sette segmenti al centro della plancia.
import * as THREE from 'three';

const W = 1024, H = 660, R = 130;
const FONT = '"SF Pro Display", "Roboto Condensed", "Arial Narrow", "Segoe UI", system-ui, sans-serif';
const ORANGE = '#e35e17', CYAN = '#6eabb2', WHITE = '#dbdbdb', GREY = '#a3a3a3';
// stessa palette del quadro Figma
const ROWS = [
  { title: 'DESTINATION', on: ORANGE },
  { title: 'PRESENT', on: WHITE },
  { title: 'LAST DEPARTED', on: CYAN },
];
const DESTINATIONS = [[1955, 10, 5, 6, 0], [2055, 9, 21, 16, 29], [1985, 9, 26, 1, 35]];

export function createTimeCircuits(renderer) {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

  let dest = 0, offset = new Date(1985, 9, 26, 1, 15) - Date.now(), last = new Date(1985, 9, 26, 1, 0), key = '';
  const destDate = () => { const [y, m, d, h, n] = DESTINATIONS[dest]; const t = new Date(2000, m, d, h, n); t.setFullYear(y); return t; };
  const present = () => new Date(Date.now() + offset);

  function text(str, x, y, size, color, align = 'center', weight = 500) {
    g.font = `${weight} ${size}px ${FONT}`;
    g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic';
    g.fillText(str, x, y);
  }

  function background() {
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#000'; g.beginPath(); g.roundRect(4, 4, W - 8, H - 8, R); g.fill();
    const sheen = g.createLinearGradient(0, 0, 0, H * 0.3);
    sheen.addColorStop(0, 'rgba(255,255,255,.09)'); sheen.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sheen; g.fill();
    g.strokeStyle = '#3c3b3b'; g.lineWidth = 4; g.stroke();
  }

  const COLS = [['MONTH', 150], ['DAY', 285], ['YEAR', 485], ['HOUR', 715], ['MIN', 870]];

  function drawRow(i, date, blink) {
    const row = ROWS[i], top = 34 + i * 180, two = (n) => String(n).padStart(2, '0'), h = date.getHours();
    const values = [two(date.getMonth() + 1), two(date.getDate()), String(date.getFullYear()), two(h % 12 || 12), two(date.getMinutes())];
    text(row.title, W / 2, top + 28, 28, row.on);
    COLS.forEach(([name, x], k) => {
      text(name, x, top + 62, 19, GREY);
      text(values[k], x, top + 138, 84, row.on);
    });
    text(h < 12 ? 'AM' : 'PM', 618, top + 134, 30, row.on);
    if (blink) text(':', 792, top + 132, 76, row.on);
    // trattino arancio come sulla barra "Consumption"
    g.fillStyle = '#454545'; g.fillRect(150, top + 160, W - 300, 2);
    g.fillStyle = row.on; g.fillRect(W / 2 - 60, top + 158, 120, 6);
  }

  // barra di potenza verso gli 88 mph
  function powerBar(p) {
    for (let i = 0; i < 22; i++) {
      g.fillStyle = i < Math.round(p * 22) ? ORANGE : '#1e1e1e';
      g.fillRect(264 + i * 23, 596, 19, 12);
    }
    text('0', 240, 610, 24, ORANGE); text('88', 796, 610, 24, ORANGE, 'center');
  }

  function update(mph = 0) {
    const now = present(), blink = Math.floor(Date.now() / 500) % 2 === 0;
    const p = Math.min(1, mph / 88);
    const k = `${dest}|${Math.floor(now / 60000)}|${blink}|${+last}|${Math.round(p * 22)}`;
    if (k === key) return;
    key = k;
    background();
    [destDate(), now, last].forEach((d, i) => drawRow(i, d, blink));
    powerBar(p);
    texture.needsUpdate = true;
  }

  // salto temporale a 88 mph
  function jump() {
    last = present();
    offset = destDate() - Date.now();
    dest = (dest + 1) % DESTINATIONS.length;
  }

  // unità 3D: guscio scuro e anello cromato, come il quadro principale
  const unit = new THREE.Group();
  const w = 0.34, h = (w * H) / W, r = (w * R) / W;
  const rounded = (rw, rh, rr) => {
    const p = new THREE.Shape(), x = rw / 2, y = rh / 2;
    p.moveTo(-x + rr, -y); p.lineTo(x - rr, -y); p.absarc(x - rr, -y + rr, rr, -Math.PI / 2, 0);
    p.lineTo(x, y - rr); p.absarc(x - rr, y - rr, rr, 0, Math.PI / 2);
    p.lineTo(-x + rr, y); p.absarc(-x + rr, y - rr, rr, Math.PI / 2, Math.PI);
    p.lineTo(-x, -y + rr); p.absarc(-x + rr, -y + rr, rr, Math.PI, Math.PI * 1.5);
    return p;
  };
  const shell = new THREE.Mesh(
    new THREE.ExtrudeGeometry(rounded(w + 0.012, h + 0.012, r), { depth: 0.04, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006 }),
    new THREE.MeshStandardMaterial({ color: 0x1c1e23, metalness: 0.55, roughness: 0.42 }));
  shell.position.z = -0.05;
  shell.castShadow = shell.receiveShadow = true;
  const pts = rounded(w + 0.008, h + 0.008, r).getSpacedPoints(120).map((p) => new THREE.Vector3(p.x, p.y, 0.004));
  const ring = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 220, 0.0045, 8, true),
    new THREE.MeshStandardMaterial({ color: 0xe8e8ec, metalness: 1, roughness: 0.12 }));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false }));
  face.position.z = 0.003;
  unit.add(shell, ring, face);

  update();
  return { unit, width: w, height: h, update, jump };
}
