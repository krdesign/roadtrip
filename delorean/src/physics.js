// Modello motore + trasmissione. Unità SI (m/s, N, kg).
const RATIOS = [3.36, 2.06, 1.38, 1.03, 0.82];
const FINAL = 3.44, WHEEL_R = 0.34, MASS = 1300, IDLE = 900, REDLINE = 6800;

export function createCar() {
  const s = {
    throttle: 0, pedal: 0, rpm: IDLE, v: 0, gear: 0, shift: 0, accel: 0,
    slip: 0, load: 0, temp: 24.5, dist: 56.8, dur: 52 * 60, shifted: false,
  };

  // curva di coppia (Nm): piena tra 2500 e 5500 giri
  const torque = (r) => 420 * Math.max(0.35, 1 - ((r - 4200) / 4600) ** 2);

  s.step = (dt, pressed) => {
    s.pedal = pressed ? 1 : 0;
    const k = pressed ? 9 : 6;
    s.throttle += (s.pedal - s.throttle) * Math.min(1, dt * k);
    s.shifted = false;

    const wheelRpm = (s.v / WHEEL_R) * 60 / (2 * Math.PI);
    const engaged = wheelRpm * RATIOS[s.gear] * FINAL;
    if (s.shift > 0) s.shift -= dt;

    // cambio automatico
    if (s.shift <= 0) {
      if (engaged > REDLINE - 500 && s.gear < 4 && s.throttle > 0.2) {
        s.gear++; s.shift = 0.28; s.shifted = true;
      } else if (engaged < 2000 && s.gear > 0) {
        s.gear--; s.shift = 0.18;
      }
    }

    // frizione che slitta alla partenza
    const launch = IDLE + s.throttle * 3200;
    let target = wheelRpm * RATIOS[s.gear] * FINAL;
    if (s.gear === 0) target = Math.max(target, launch);
    target = Math.min(REDLINE, Math.max(IDLE, target));
    if (s.shift > 0) target = Math.max(IDLE, target * 0.9);
    s.rpm += (target - s.rpm) * Math.min(1, dt * (s.shift > 0 ? 14 : 10));

    const drive = s.shift > 0 ? 0 : torque(s.rpm) * s.throttle * RATIOS[s.gear] * FINAL * 0.88 / WHEEL_R;
    const maxGrip = MASS * 9.81 * 0.82;
    s.slip = Math.max(0, Math.min(1, (drive - maxGrip * 0.8) / (maxGrip * 0.5))) * (s.v < 22 ? 1 : 0);
    const drag = 0.42 * s.v * s.v + (s.v > 0.05 ? 190 : 0);
    const brake = !pressed && s.v > 0 ? 1100 + s.v * 22 : 0;
    const a = (Math.min(drive, maxGrip) - drag - brake) / MASS;
    const nv = Math.max(0, Math.min(60, s.v + a * dt));
    s.accel = (nv - s.v) / Math.max(dt, 1e-4);
    s.v = nv;
    s.load = s.throttle * (s.shift > 0 ? 0.2 : 1);
    s.temp += (24.5 + s.load * 9 - s.temp) * dt * 0.03;
    s.dist += s.v * dt / 1000;
    s.dur += dt;
  };
  s.mph = () => s.v * 2.23694;
  s.WHEEL_R = WHEEL_R;
  return s;
}
