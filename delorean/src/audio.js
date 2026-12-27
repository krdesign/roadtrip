// Suono del V6 sintetizzato con WebAudio (nessun file).
export function createAudio() {
  let ctx, master, oscs, filter, windGain, turbo, turboGain, on = true;

  function start() {
    if (ctx) { ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0; master.connect(ctx.destination);
    filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.Q.value = 4;
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) curve[i] = Math.tanh((i / 512 - 1) * 2.6);
    shaper.curve = curve;
    shaper.connect(filter); filter.connect(master);
    oscs = [[0.5, 'sawtooth', 0.35], [1, 'sawtooth', 0.45], [1.5, 'square', 0.14], [2.01, 'triangle', 0.2]].map(([m, type, v]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; g.gain.value = v; o.connect(g); g.connect(shaper); o.start();
      return { o, m };
    });
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    src.connect(lp); lp.connect(windGain); windGain.connect(ctx.destination); src.start();
    turbo = ctx.createOscillator(); turboGain = ctx.createGain(); turboGain.gain.value = 0;
    turbo.connect(turboGain); turboGain.connect(ctx.destination); turbo.start();
    ctx.resume().catch(() => {});
  }

  function update(car) {
    if (!ctx) return;
    const t = ctx.currentTime, f = (car.rpm / 60) * 3;   // V6: 3 scoppi per giro
    for (const { o, m } of oscs) o.frequency.setTargetAtTime(f * m, t, 0.03);
    filter.frequency.setTargetAtTime(250 + car.load * 1700 + car.rpm * 0.12, t, 0.05);
    master.gain.setTargetAtTime(on ? 0.07 + car.load * 0.12 : 0, t, 0.06);
    windGain.gain.setTargetAtTime(on ? Math.min(0.14, car.v / 320) : 0, t, 0.2);
    turbo.frequency.setTargetAtTime(1200 + car.rpm * 0.55, t, 0.15);
    turboGain.gain.setTargetAtTime(on ? car.load * 0.008 : 0, t, 0.2);
  }

  // clac metallico dell'innesto
  function click() {
    if (!ctx || !on) return;
    const t = ctx.currentTime;
    for (const [f, v, d] of [[2300, 0.09, 0.025], [190, 0.22, 0.07]]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.4, t + d);
      g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + d);
    }
  }

  return { start, update, click, toggle: () => (on = !on), suspend: () => ctx?.suspend() };
}
