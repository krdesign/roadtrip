// Cruscotto del Figma "dashboard 6 cover" (2592×1000), ridisegnato su canvas:
// base statica esportata dal file + lancette e valori animati.
import { PLATE, NEEDLE } from './assets.js';

const W = 2592, H = 1000, S = 0.75;
const ORANGE = '#e35e17';

const load = (src) => new Promise((ok, ko) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = () => ko(new Error('immagine del cruscotto non caricata'));
  i.src = src;
});

export async function createDash() {
  const [plate, needle] = await Promise.all([load(PLATE), load(NEEDLE)]);

  const canvas = document.createElement('canvas');
  canvas.width = W * S; canvas.height = H * S;
  const g = canvas.getContext('2d');

  // lancetta rasterizzata una sola volta (i filtri SVG sono costosi)
  const nc = document.createElement('canvas');
  nc.width = 464; nc.height = 466;
  nc.getContext('2d').drawImage(needle, 0, 0, 464, 466);

  // base senza i valori dinamici: copio una striscia pulita accanto (mantiene il gradiente)
  const bg = document.createElement('canvas');
  bg.width = W * S; bg.height = H * S;
  const b = bg.getContext('2d');
  b.scale(S, S);
  b.beginPath(); b.roundRect(0, 0, W, H, H / 2); b.clip();
  b.drawImage(plate, 0, 0, W, H);
  const k = plate.width / W;
  const patch = (x, y, w, h, fromX) =>
    b.drawImage(plate, fromX * k, y * k, 6 * k, h * k, x, y, w, h);
  patch(1214, 755, 60, 34, 1345 - 20);   // DUR
  patch(1186, 804, 90, 34, 1320);        // DIS
  patch(1450, 754, 58, 36, 1420);        // FUEL
  patch(1440, 804, 110, 36, 1420);       // TEMP
  patch(1155, 332, 100, 40, 1290);       // consumo
  patch(1120, 414, 360, 20, 1500);       // barra consumo

  const needleAt = (x, y, deg) => {
    g.save();
    g.translate(x, y);
    g.rotate(deg * Math.PI / 180);
    g.drawImage(nc, -232, -234.4);
    g.restore();
  };

  const text = (str, x, y, size, color, align = 'right', maxW) => {
    g.font = `540 ${size}px "Archivo", "SF Pro Expanded", "Segoe UI", system-ui, sans-serif`;
    g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic';
    g.fillText(str, x, y, maxW);
  };

  // v: { mphDeg, rpmDeg, dur, dist, mpg, temp, load, cons, limit }
  function draw(v) {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.drawImage(bg, 0, 0);
    g.setTransform(S, 0, 0, S, 0, 0);

    text(String(v.dur), 1270, 782, 32, '#dbdbdb', 'right', 56);
    text(v.dist.toFixed(1), 1274, 831, 32, '#dbdbdb', 'right', 88);
    text(String(v.mpg), 1504, 782, 32, '#dbdbdb', 'right', 52);
    text('+' + v.temp.toFixed(1), 1544, 831, 32, '#dbdbdb', 'right', 104);
    text(v.cons.toFixed(1), 1154, 363, 36, ORANGE, 'left', 94);

    // barra consumo 0-20-30-60
    g.fillStyle = '#1e1e1e'; g.fillRect(1137, 422, 328, 10);
    const fill = Math.min(1, v.cons / 45) * 298;
    for (let i = 0; i < 3; i++) {
      const w = Math.max(0, Math.min(88, fill - i * 92));
      g.fillStyle = ORANGE; g.fillRect(1167 + i * 92, 422, w, 10);
    }

    // arco carico motore
    g.strokeStyle = ORANGE; g.lineWidth = 15; g.beginPath();
    const a0 = Math.PI * 0.75;
    g.arc(1727, 830, 66, a0, a0 + Math.max(0.12, v.load) * Math.PI * 1.5);
    g.stroke();

    // bagliore sul badge LIMIT 88
    if (v.limit > 0) {
      g.save();
      g.shadowColor = ORANGE; g.shadowBlur = 60 * v.limit;
      g.strokeStyle = `rgba(255,150,60,${v.limit})`; g.lineWidth = 6;
      g.beginPath(); g.arc(858, 791, 37, 0, Math.PI * 2); g.stroke();
      g.restore();
    }

    needleAt(458, 503, v.mphDeg);
    needleAt(2162, 545, v.rpmDeg);
  }

  return { canvas, draw, W, H };
}

// scala del tachimetro: 55 mph in alto, 33.75° ogni 10 mph; sotto i 15 riposa a -150°
export const mphToDeg = (m) => m < 15 ? -150 + m : (Math.min(m, 99) - 55) * 3.375;
// contagiri 0..30: 15 in alto, 6.75° per unità
export const rpmToDeg = (u) => (Math.min(u, 31) - 15) * 6.75;
