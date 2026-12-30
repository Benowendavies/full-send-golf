// Clubs, lies and ball flight. The aiming preview and the real shot run through the same step().
const CLUBS = [
  { id: 'D', name: 'Driver', carry: 250, launch: 12, lift: .0024, zone: .8, wood: true }, { id: '3W', name: '3 wood', carry: 228, launch: 13.5, lift: .0026, zone: .88, wood: true },
  { id: '5W', name: '5 wood', carry: 210, launch: 15, lift: .0028, zone: .93, wood: true }, { id: '4H', name: '4 hybrid', carry: 194, launch: 16, lift: .003, zone: .96, long: true },
  { id: '5i', name: '5 iron', carry: 178, launch: 17, lift: .0031, zone: .98, long: true }, { id: '6i', name: '6 iron', carry: 165, launch: 18.5, lift: .0032, zone: 1 },
  { id: '7i', name: '7 iron', carry: 152, launch: 20, lift: .0033, zone: 1 }, { id: '8i', name: '8 iron', carry: 139, launch: 22.5, lift: .0034, zone: 1.03 },
  { id: '9i', name: '9 iron', carry: 126, launch: 25, lift: .0035, zone: 1.06 }, { id: 'PW', name: 'Pitching wedge', carry: 111, launch: 28, lift: .0036, zone: 1.1, wedge: true },
  { id: 'SW', name: 'Sand wedge', carry: 84, launch: 34, lift: .0037, zone: 1.14, wedge: true, sand: true }, { id: 'LW', name: 'Lob wedge', carry: 62, launch: 42, lift: .0037, zone: 1.14, wedge: true, sand: true },
  { id: 'P', name: 'Putter', putt: true, carry: 0, launch: 0, lift: 0, zone: 1 }
];
const SHOTS = { normal: { name: 'Normal', carry: 1, launch: 1, lift: 1 }, punch: { name: 'Punch', carry: .8, launch: .55, lift: .7 }, lob: { name: 'Lob', carry: .86, launch: 1.3, lift: 1.08 }, chip: { name: 'Chip', carry: .42, launch: .5, lift: .5 } };
// dist: distance kept. zone: sweet spot kept. spin: spin kept.
function lieInfo(kind, club, course) {
  const L = {
    tee: ['Tee', 1, 1.1, 1], fairway: ['Fairway', 1, 1, 1], fringe: ['Fringe', .97, .97, .95], green: ['Green', 1, 1, 1],
    semi: ['First cut', .95, .9, .85], path: ['Path', .9, .78, .8], rough: ['Rough', .87, .74, .6], deep: [course.deepName, .66, .5, .35], sand: [course.sand, .7, .58, .8], bush: [course.bushName, .36, .32, .2], rock: ['Bare rock', .85, .5, .6], ice: ['Ice', .88, .55, .55]
  }[kind];
  let [name, dist, zone, spin] = L, tip = '';
  if (kind === 'sand') { if (club.sand) { dist = .92; zone = .86; tip = 'Right club for it.'; } else if (club.wood) { dist = .45; zone = .35; tip = 'Wrong club: try a sand wedge.'; } else tip = 'A sand wedge copes better.'; }
  if ((kind === 'deep' || kind === 'bush') && (club.wood || club.long)) { dist *= .7; zone *= .8; tip = 'Long clubs snag: take more loft.'; }
  if (kind === 'ice') tip = 'Feet slip on the ice.';
  if (kind === 'rough' && club.wood) { dist *= .92; zone *= .88; }
  if (club.putt && kind !== 'green' && kind !== 'fringe') { dist = .5; }
  return { kind, name, dist, zone, spin, tip };
}
const SURF = { // bounce, forward speed kept on landing, roll friction
  green: [.36, .72, .056], fringe: [.36, .66, .1], fairway: [.4, .7, .12], tee: [.4, .7, .12], semi: [.32, .6, .2], path: [.6, .82, .1], rough: [.24, .5, .42], deep: [.13, .32, .9], sand: [.04, .2, 1.5], rock: [.55, .8, .25], ice: [.46, .95, .06], bush: [.05, .2, 1.6]
};
const DRAG = .0044, CUP = .095;
function flatCarry(v, launch, lift) { // still-air carry on level ground
  let x = 0, y = 0, vx = v * Math.cos(launch), vy = v * Math.sin(launch); const dt = 1 / 60;
  for (let i = 0; i < 900; i++) { const s = Math.hypot(vx, vy), ax = -DRAG * s * vx - lift * s * vy, ay = -G0 - DRAG * s * vy + lift * s * vx; vx += ax * dt; vy += ay * dt; x += vx * dt; y += vy * dt; if (y <= 0) break; }
  return x;
}
const speedCache = new Map();
function speedFor(carry, launch, lift) { // launch speed that produces a given carry
  const key = carry.toFixed(1) + '|' + launch.toFixed(3) + '|' + lift.toFixed(5); if (speedCache.has(key)) return speedCache.get(key);
  let a = .5, b = 110; for (let i = 0; i < 20; i++) { const m = (a + b) / 2; flatCarry(m, launch, lift) < carry ? a = m : b = m; }
  if (speedCache.size > 4000) speedCache.clear(); speedCache.set(key, a); return a;
}
const greenDecel = env => SURF.green[2] * G0 * env.fric;
// Build the ball's launch state. err: 0 is pure, +/-1 is the edge of the sweet spot.
function launchBall(w, env, s) {
  const { x, z, aim, club, power, err = 0, lie, shot = 'normal', shape = 0, spinY = 0, range = 10 } = s, b = { x, y: w.height(x, z), z, vx: 0, vy: 0, vz: 0, lift: 0, bs: 0, tilt: 0, t: 0, rolled: 0, bounces: 0, st: 'fly', putt: false };
  const e = Math.abs(err), sg = Math.sign(err), out = Math.max(0, e - 1);
  if (club.putt) {
    const a = aim + rad(sg * Math.min(4, Math.max(0, e - .33) * .5 + out * .6)), v = Math.sqrt(2 * greenDecel(env) * Math.max(.05, power * range)) * lie.dist;
    b.vx = Math.sin(a) * v; b.vz = -Math.cos(a) * v; b.st = 'roll'; b.putt = true; return b;
  }
  const S = SHOTS[shot], n = w.normal(x, z, [0, 0, 0]), fx = Math.sin(aim), fz = -Math.cos(aim), up = Math.atan2(-(n[0] * fx + n[2] * fz), n[1]), side = Math.atan2(-(n[0] * -fz + n[2] * fx), n[1]);
  const off = e < .33 ? 0 : (e - .33) * 1.7 + out * 2.6;
  const over = power > 1 ? 1 + (power - 1) * .6 : power, carry = club.carry / YD * S.carry * lie.dist * over * (1 - Math.min(.35, out * .06)) * (1 - Math.max(0, spinY) * .03);
  const l0 = rad(club.launch) * S.launch, lf = club.lift * S.lift, v = speedFor(Math.max(2, carry), l0, lf);
  const launch = clamp(l0 + up * .55, rad(3), rad(66)), a = aim + rad(sg * Math.min(13, off));
  b.vx = Math.sin(a) * Math.cos(launch) * v; b.vz = -Math.cos(a) * Math.cos(launch) * v; b.vy = Math.sin(launch) * v; b.y += .03;
  b.lift = lf * (1 + spinY * .1); b.tilt = rad(sg * Math.min(26, off * 2.6) + shape * 13) - side * .45;
  b.bs = Math.pow(lf / .0036, 2.4) * lie.spin * (1 + spinY * .85) * (shot === 'lob' ? 1.15 : 1) * Math.min(1, .35 + power * .75);
  return b;
}
const _n = [0, 0, 0];
function step(b, dt, w, env, hook) {
  b.t += dt;
  if (b.st === 'fly') {
    const ag = Math.max(0, b.y - w.height(b.x, b.z)), wf = .35 + .65 * Math.min(1, ag / 18), rx = b.vx - env.wx * wf, ry = b.vy, rz = b.vz - env.wz * wf, s = Math.hypot(rx, ry, rz) || 1e-6, h = Math.hypot(rx, rz) || 1e-6;
    const Rx = -rz / h, Rz = rx / h, uy = h / s, L = b.lift * env.rho * s * s, ct = Math.cos(b.tilt) * L, st = Math.sin(b.tilt) * L, D = DRAG * env.rho * s;
    // lift acts at right angles to the airflow, leaned over by tilt (positive curves right)
    b.vx += (-D * rx + (-(rx / h) * ry / s) * ct + Rx * st) * dt; b.vy += (-G0 - D * ry + uy * ct) * dt; b.vz += (-D * rz + (-(rz / h) * ry / s) * ct + Rz * st) * dt;
    b.lift *= 1 - dt * .03; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    collide(b, w, env, dt, hook);
    if (!w.inside(b.x, b.z)) { b.st = 'ob'; return; }
    const hz = w.hazard(b.x, b.y, b.z); if (hz) { b.st = hz; return; }
    const pd = Math.hypot(b.x - w.pin.x, b.z - w.pin.z);
    if (pd < .1 && b.y < w.pin.y + 2.3 && !b.pinHit) { b.pinHit = true; b.vx *= -.12; b.vz *= -.12; b.vy *= .4; hook && hook('pin'); }
    const gy = w.height(b.x, b.z);
    if (b.y <= gy) {
      b.y = gy; if (pd < CUP * 1.4 && Math.hypot(b.vx, b.vz) < 9) { b.st = 'holed'; return; }
      const sf = w.surface(b.x, b.z), [e, k] = SURF[sf]; w.normal(b.x, b.z, _n);
      const vn = b.vx * _n[0] + b.vy * _n[1] + b.vz * _n[2]; let tx = b.vx - vn * _n[0], ty = b.vy - vn * _n[1], tz = b.vz - vn * _n[2]; const vt = Math.hypot(tx, ty, tz) || 1e-6;
      if (vn < 0) {
        const soft = sf === 'sand' ? 1 : env.bounce, en = e * soft * (1 - Math.min(.45, -vn / 70)), grab = b.bs * -vn * .3 * (sf === 'green' ? 1 : .75), nv = Math.max(-1.8, vt * Math.min(.9, k * (.8 + .2 * env.bounce)) - grab), q = nv / vt;
        hook && hook('land', sf, -vn); b.bounces++; if (b.bounces === 1) b.carry = { x: b.x, z: b.z };
        b.vx = tx * q - vn * en * _n[0]; b.vy = ty * q - vn * en * _n[1]; b.vz = tz * q - vn * en * _n[2]; b.bs *= .5; b.lift *= .3; b.tilt *= .4;
        if (-vn * en < .75) { b.st = 'roll'; b.vy = 0; }
      }
    }
  } else if (b.st === 'roll') {
    const sf = w.surface(b.x, b.z); w.normal(b.x, b.z, _n);
    let sp = Math.hypot(b.vx, b.vz); const mu = SURF[sf][2] * (sf === 'sand' ? 1 : env.fric) * (1 + Math.max(0, b.rolled - 14) * .3), g = G0 * 5 / 7, gx = _n[0] * _n[1] * g, gz = _n[2] * _n[1] * g, gs = Math.hypot(gx, gz), fr = mu * G0;
    if (sp < .06 && gs <= fr * 1.15) { b.st = 'rest'; b.vx = b.vz = 0; return; }
    b.vx += gx * dt; b.vz += gz * dt; sp = Math.hypot(b.vx, b.vz) || 1e-6; const ns = Math.max(0, sp - fr * dt); b.vx *= ns / sp; b.vz *= ns / sp; b.rolled += dt;
    const px = b.x, pz = b.z, py = b.y; b.x += b.vx * dt; b.z += b.vz * dt;
    collide(b, w, env, dt, hook);
    if (!w.inside(b.x, b.z)) { b.st = 'ob'; return; }
    const gy = w.height(b.x, b.z), hz = w.hazard(b.x, gy, b.z); if (hz) { b.y = gy; b.st = hz; return; }
    if (gy < py - .05 - ns * dt * .5 && ns > 2.5) { b.y = py; b.vy = 0; b.st = 'fly'; b.lift = 0; b.bs = 0; return; }
    b.y = gy; if (b.rolled > 30) { b.st = 'rest'; return; }
    const dx = w.pin.x - px, dz = w.pin.z - pz, l2 = (b.x - px) ** 2 + (b.z - pz) ** 2, t = l2 ? clamp((dx * (b.x - px) + dz * (b.z - pz)) / l2) : 0, d = Math.hypot(px + (b.x - px) * t - w.pin.x, pz + (b.z - pz) * t - w.pin.z);
    if (d < CUP) {
      if (ns < env.cupV * (1 - .55 * (d / CUP) ** 2)) { b.st = 'holed'; return; }
      if (!b.lip) { b.lip = true; const c = (b.vx * dz - b.vz * dx) > 0 ? 1 : -1, a = c * .6 * (d / CUP), vx = b.vx; b.vx = (vx * Math.cos(a) - b.vz * Math.sin(a)) * .72; b.vz = (vx * Math.sin(a) + b.vz * Math.cos(a)) * .72; hook && hook('lip'); }
    }
  }
}
function collide(b, w, env, dt, hook) {
  for (const p of w.near(b.x, b.z)) {
    const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz), h = b.y - p.y;
    if (p.cr && b.t > .12) {
      const inC = p.bush ? d < p.cr && h < p.h : (dx * dx + dz * dz + (h - p.cy) ** 2) < p.cr * p.cr;
      if (inC) {
        const k = Math.exp(-dt * (p.bush ? 9 : 5)); b.vx *= k; b.vz *= k; b.vy *= k; b.bs *= k; b.lift *= k;
        if (b.leaf !== p) { b.leaf = p; const r = hash2(Math.round(b.x * 90), Math.round(b.z * 90)) - .5; b.vx += -b.vz * r * .35; b.vz += b.vx * r * .35; hook && hook('leaf'); }
      }
    }
    if (p.r && d < p.r + .03 && h < p.h && h > -1) {
      const nx = dx / (d || 1), nz = dz / (d || 1), vn = b.vx * nx + b.vz * nz; b.x = p.x + nx * (p.r + .04); b.z = p.z + nz * (p.r + .04);
      if (vn < 0) { b.vx -= 1.5 * vn * nx; b.vz -= 1.5 * vn * nz; b.vx *= .7; b.vz *= .7; hook && hook('knock'); }
    }
  }
}
// Run a shot to its end. carryOnly stops at first landing.
function simulate(w, env, s, carryOnly, trace) {
  const b = launchBall(w, env, s); let apex = b.y, i = 0; const y0 = b.y;
  for (; i < 9000 && (b.st === 'fly' || b.st === 'roll'); i++) {
    if (trace && i % 5 === 0) trace.push([b.x, b.y, b.z]);
    step(b, b.st === 'fly' ? 1 / 100 : 1 / 200, w, env); apex = Math.max(apex, b.y); if (carryOnly && b.bounces) break;
  }
  if (trace) trace.push([b.x, b.y, b.z]); b.apex = apex - y0; return b;
}
