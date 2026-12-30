// Turns one hole's data into terrain: a height grid, surface distance fields, hazards and planting.
class World {
  constructor(course, idx, pinSeed = 1) {
    this.course = course; this.idx = idx; this.hole = course.holes[idx];
    this.seed = 1000 * (COURSES.indexOf(course) + 1) + idx * 77;
    this.cell = 1.5; this.sea = course.sea;
    this.buildPath(); this.buildHazards(); this.buildGrid(); this.layPath(); this.placePin(pinSeed); this.plant(); this.buildMarks();
  }
  buildPath() {
    const h = this.hole, c = new THREE.CatmullRomCurve3(h.pts.map(p => new THREE.Vector3(p[0], p[2], -p[1])), false, 'centripetal');
    this.length = c.getLength(); const n = Math.round(this.length / 5);
    this.path = c.getSpacedPoints(n).map((p, i) => ({ x: p.x, y: p.y, z: p.z, s: i / n * this.length }));
    this.minY = Math.min(...this.path.map(p => p.y));
    const P = this.path, xs = P.map(p => p.x), zs = P.map(p => p.z), m = 84;
    this.x0 = Math.min(...xs) - m; this.x1 = Math.max(...xs) + m; this.z0 = Math.min(...zs) - m; this.z1 = Math.max(...zs) + m * .6;
    const e = P[n], a = P[n - 1], tx = e.x - a.x, tz = e.z - a.z, l = Math.hypot(tx, tz);
    const [ga, gb, rot] = h.green, r = this.rnd = rng(this.seed);
    this.g = { x: e.x, y: e.y + .4, z: e.z, a: ga, b: gb, ang: Math.atan2(tx, -tz) + rad(rot), dir: Math.atan2(tx, -tz), tx: (r() - .5) * .036, tz: .012 + r() * .016, ph: r() * 6 };
  }
  // Point s metres along the hole and off metres to the right.
  at(s, off = 0) {
    const P = this.path, n = P.length - 1, f = clamp(s / this.length) * n, i = Math.min(n - 1, Math.floor(f)), a = P[i], b = P[i + 1], t = f - i;
    const l = Math.hypot(b.x - a.x, b.z - a.z), tx = (b.x - a.x) / l, tz = (b.z - a.z) / l, ex = s < 0 ? s : s > this.length ? s - this.length : 0;
    return { x: lerp(a.x, b.x, t) + tx * ex - tz * off, z: lerp(a.z, b.z, t) + tz * ex + tx * off, y: lerp(a.y, b.y, t), tx, tz };
  }
  static poly(pts, x, z) { // nearest distance to a polyline, with side (+ is right) and position
    let bd = 1e18, bi = 0, bt = 0, side = 1, bc = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1));
      const ex = x - a.x - dx * t, ez = z - a.z - dz * t, d = ex * ex + ez * ez;
      if (d > bd + 1e-6) continue;
      // at a shared corner both segments tie: trust the one the point is more square to
      const cr = (dx * (z - a.z) - dz * (x - a.x)) / (Math.hypot(dx, dz) || 1);
      if (d < bd - 1e-6 || Math.abs(cr) > Math.abs(bc)) { bd = d; bi = i; bt = t; bc = cr; side = cr >= 0 ? 1 : -1; }
    }
    return { d: Math.sqrt(bd), i: bi, t: bt, side };
  }
  base(x, z) { // ground before hazards and green are shaped
    let sw = 0, sy = 0; const P = this.path;
    for (let i = 0; i < P.length; i += 3) { const d = (x - P[i].x) ** 2 + (z - P[i].z) ** 2 + 260, w = 1 / (d * d); sw += w; sy += w * P[i].y; }
    const c = this.course, near = World.poly(P, x, z), off = near.d - (this.hole.w || 16), k = this.seed * .13;
    let n = c.duney ? 1 - Math.abs(noise2(x / c.scale + k, z / c.scale) * 2 - 1) : fbm(x / c.scale + k, z / c.scale);
    const n2 = noise2(x / 19 + k, z / 19 - k) - .5;
    return sy / sw + (n * 1.3 - .45) * c.amp * smooth(-4, 34, off) + n2 * lerp(.7, 2, smooth(0, 25, off));
  }
  line(def) { // expand a cut, stream or coast definition into a polyline
    const out = [], wob = (i) => (noise2(i * .31 + this.seed, 3.7) - .5);
    if (def.pts) return def.pts.map(p => ({ x: p[0], z: -p[1] }));
    if (def.along) { for (let s = def.along[0]; s <= def.along[1]; s += 8) { const o = def.off + wob(s / 8) * 14; out.push(this.at(s, o)); } return out; }
    if (def.s !== undefined) {
      const c = this.at(def.s), a = rad(def.ang || 0), rx = -c.tz, rz = c.tx, dx = rx * Math.cos(a) - rz * Math.sin(a), dz = rx * Math.sin(a) + rz * Math.cos(a);
      for (let u = -420; u <= 420; u += 7) { const w = wob(u / 9) * 14 * smooth(10, 60, Math.abs(u)); out.push({ x: c.x + dx * u - dz * w, z: c.z + dz * u + dx * w }); }
      return out;
    }
    for (let s = -700; s <= this.length + 700; s += 20) out.push(this.at(s, def.side * (def.off + wob(s / 20) * 22)));
    return out;
  }
  buildHazards() {
    const h = this.hole;
    this.coasts = (h.coasts || []).map(d => ({ ...d, line: this.line(d) }));
    this.cuts = (h.cuts || []).map(d => ({ floor: this.sea - 3, wall: 11, ...d, line: d.ring ? null : this.line(d) }));
    this.streams = (h.streams || []).map(d => {
      let line = this.line(d), mid = line.reduce((b, p, i) => { const q = World.poly(this.path, p.x, p.z).d; return q < b[0] ? [q, i] : b; }, [1e9, 0])[1], a = mid, b = mid;
      const ok = p => p && this.coastSd(p.x, p.z) < -5;
      while (ok(line[a - 1])) a--; while (ok(line[b + 1])) b++;
      line = line.slice(a, b + 1); line.forEach(p => p.y = this.base(p.x, p.z));
      for (let k = 0; k < 6; k++) line.forEach((p, i) => { if (i && i < line.length - 1) p.y = (line[i - 1].y + p.y * 2 + line[i + 1].y) / 4; });
      return { ...d, line, kind: d.lava ? 'lava' : 'water' };
    });
    this.ponds = (h.ponds || []).map(d => {
      const c = d.g ? { x: this.g.x, z: this.g.z, tx: Math.sin(this.g.dir), tz: -Math.cos(this.g.dir) } : this.at(d.s, d.off);
      return { ...d, x: c.x, z: c.z, ang: Math.atan2(c.tx, -c.tz), y: d.g ? this.g.y - 1.9 : this.base(c.x, c.z) - .9, kind: d.lava ? 'lava' : 'water' };
    });
    this.buildMounds(); this.alts = (h.alt || []).map(([s, off, a, b, up = 0]) => { const c = this.at(s, off); return { x: c.x, z: c.z, a, b, up, ang: Math.atan2(c.tx, -c.tz) }; });
    const r = this.rnd, g = this.g; this.bunkers = [];
    for (const [s, off, a, b, dep = this.course.bd || 1.5] of h.fb || []) { const c = this.at(s, off); this.bunkers.push({ x: c.x, z: c.z, a, b, dep, ang: Math.atan2(c.tx, -c.tz), k: r() * 9 }); }
    for (const [deg, a, b, dep = this.course.bd || 1.5] of h.gb || []) {
      const t = g.dir + Math.PI - rad(deg), ux = Math.sin(t), uz = -Math.cos(t), lx = Math.cos(g.ang) * ux + Math.sin(g.ang) * uz, lz = -Math.sin(g.ang) * ux + Math.cos(g.ang) * uz;
      const R = 1 / Math.hypot(lx / g.b, lz / g.a) + b + 1.6; this.bunkers.push({ x: g.x + ux * R, z: g.z + uz * R, a, b, dep, ang: t + Math.PI / 2, k: r() * 9 });
    }
  }
  static ell(o, x, z, wob = 0, k = 0) { // approximate signed distance to a wobbly ellipse; a lies along its direction
    const dx = x - o.x, dz = z - o.z, c = Math.cos(o.ang), s = Math.sin(o.ang), lx = c * dx + s * dz, lz = -s * dx + c * dz;
    const q = Math.hypot(lx / o.b, lz / o.a), th = Math.atan2(lz, lx), m = 1 + wob * (Math.sin(th * 2 + k) * .6 + Math.sin(th * 3 + k * 2) * .4);
    const len = Math.hypot(lx, lz); return q < 1e-6 ? -Math.min(o.a, o.b) : len * (1 - m / q);
  }
  coastSd(x, z) { let m = -1e9; for (const c of this.coasts) { const n = World.poly(c.line, x, z); m = Math.max(m, n.d * n.side * c.side + (noise2(x / 14, z / 14) - .5) * 7); } return m; }
  cutSd(c, x, z) { const w = (noise2(x / 13 + 5, z / 13) - .5) * 7; return c.ring ? Math.abs(Math.hypot(x - this.g.x, z - this.g.z) - c.ring[0]) - c.ring[1] / 2 + w * .7 : World.poly(c.line, x, z).d - c.w / 2 + w; }
  streamAt(t, x, z) { const n = World.poly(t.line, x, z), a = t.line[n.i], b = t.line[n.i + 1]; return { sd: n.d - t.w / 2 + (noise2(x / 5, z / 5) - .5) * 1.6, y: lerp(a.y, b.y, n.t) }; }
  greenSd(x, z) { return World.ell(this.g, x, z, .07, this.g.ph); }
  pondSd(p, x, z) { const d = World.ell(p, x, z, .1, 2); return p.island ? Math.max(d, p.island - this.greenSd(x, z)) : d; }
  greenH(x, z) {
    const g = this.g, dx = x - g.x, dz = z - g.z, c = Math.cos(g.dir), s = Math.sin(g.dir), r = c * dx + s * dz, f = s * dx - c * dz;
    return g.y + r * g.tx + f * g.tz + this.greenShape(r, f) + .16 * Math.sin(dx * .21 + g.ph) * Math.cos(dz * .19 + g.ph);
  }
  // Full terrain at a point. Returns height and writes surface distances to o.
  shape(x, z, o) {
    let I = 60; const G = this.greenSd(x, z), isl = this.ponds.find(p => p.island), c = this.course;
    let h = this.base(x, z), H = 60, W = 60;
    const ox = Math.max(this.x0 - x, x - this.x1, 0), oz = Math.max(this.z0 - z, z - this.z1, 0), od = Math.hypot(ox, oz);
    if (od > 0) h += this.far(x, z, od); else h += this.moundH(x, z);
    let A = 60; for (const a of this.alts) { const d = World.ell(a, x, z, .1, 1); A = Math.min(A, d); h += a.up * smooth(11, -1, d); }
    for (const p of this.ponds) {
      const d = this.pondSd(p, x, z); if (p.ice) { I = Math.min(I, d); h = lerp(h, p.y, smooth(12, 0, d)); if (d > 0) h += smooth(0, 1.5, d) * smooth(8, 1.5, d) * .35; continue; }
      H = Math.min(H, d); if (p.lava || c.id !== 'volcano') W = Math.min(W, d);
      h = lerp(h, p.y + .9, smooth(16, 0, d)); if (d < 0) h -= smooth(0, -4, d) * 2.8;
    }
    for (const t of this.streams) {
      const q = this.streamAt(t, x, z); H = Math.min(H, q.sd); W = Math.min(W, q.sd);
      h = lerp(h, q.y, smooth(9, 0, q.sd)); if (q.sd < 0) h -= smooth(0, -2.2, q.sd) * 2.2;
    }
    h = lerp(h, this.greenH(x, z), smooth(isl ? isl.island + 1.5 : 13, .5, G));
    let B = 60;
    for (const b of this.bunkers) {
      if (Math.abs(x - b.x) + Math.abs(z - b.z) > 60) continue;
      const d = World.ell(b, x, z, .13, b.k); B = Math.min(B, d);
      if (d < 3) h += smooth(3, .2, d) * .28 - smooth(.3, -2.2, d) * (b.dep + .28);
    }
    const tee = this.path[0], tq = World.poly(this.path, x, z), ta = this.at(0), ux = x - tee.x, uz = z - tee.z;
    const T = Math.max(Math.abs(-ta.tz * ux + ta.tx * uz) - 4.5, Math.abs(ta.tx * ux + ta.tz * uz) - 6);
    h = lerp(h, tee.y, smooth(9, 0, T));
    for (const k of this.cuts) {
      const d = this.cutSd(k, x, z); H = Math.min(H, d + 1.5);
      h = lerp(h, k.floor, smooth(1.5, -k.wall, d) * .85 + smooth(0, -3, d) * .15);
    }
    if (this.coasts.length) {
      const d = this.coastSd(x, z), be = this.coasts[0].beach; H = Math.min(H, (be ? 6 : 3) - d);
      h = lerp(h, -6, be ? smooth(-16, 26, d) : smooth(-4, 12, d));
    }
    if (c.id === 'volcano') h = Math.max(h, this.cone(x, z));
    if (o) {
      const fs = this.hole.fs || (this.hole.par === 3 ? this.length - 26 : 52), s = lerp(this.path[tq.i].s, this.path[tq.i + 1].s, tq.t), w = this.hole.w * (1 + .2 * Math.sin(s * .023 + this.seed));
      let F = (s < fs ? Math.hypot(tq.d, fs - s) : tq.d) - w;
      F = Math.max(Math.min(F, A), 4 - H, 2.5 - I); F = Math.min(F, G - 2.4, T);
      o.F = F; o.G = G; o.B = B; o.H = H; o.W = W; o.I = I; o.pd = tq.d; o.T = T;
    }
    return h;
  }
  far(x, z, d) { // scenery beyond the hole
    const k = this.seed;
    switch (this.course.id) {
      case 'links': return (fbm(x / 210 + 3, z / 210) - .3) * 42 * smooth(40, 480, d);
      case 'canyon': { const m = fbm(x / 230 + k, z / 230 + 4), q = smooth(14, 90, d); return q * (smooth(.44, .475, m) * 34 + smooth(.55, .58, m) * 42 + smooth(.64, .66, m) * 34 + m * 8) + smooth(500, 1300, d) * 40; }
      case 'alpine': { const r = 1 - Math.abs(noise2(x / 330 + k, z / 330) * 2 - 1), r2 = 1 - Math.abs(noise2(x / 120 + 9, z / 120 + k) * 2 - 1); return (r * r * 300 + r2 * r2 * 70) * smooth(70, 760, d) + fbm(x / 90, z / 90) * 26 * smooth(20, 160, d); }
      case 'amber': return (fbm(x / 250 + k, z / 250) - .3) * 52 * smooth(40, 520, d) + smooth(500, 1500, d) * 30;
      case 'blossom': { const m = fbm(x / 190 + k, z / 190 + 2), n = noise2(x / 70, z / 70); return smooth(.5, .66, m) * (95 + n * 45) * smooth(80, 260, d) + (m - .3) * 26 * smooth(30, 200, d); }
    }
    return -smooth(60, 330, d + (noise2(x / 90, z / 90) - .5) * 120) * 26;
  }
  cone(x, z) {
    const g = this.g, cx = g.x + Math.sin(g.dir * .5 + .16) * 760, cz = g.z - Math.cos(g.dir * .5 + .16) * 760, r = Math.hypot(x - cx, z - cz), a = Math.atan2(z - cz, x - cx);
    return 330 * Math.exp(-r / 235) - 26 - smooth(48, 0, r) * 70 + Math.sin(a * 11 + r * .012) * 7 * smooth(20, 200, r) * smooth(600, 200, r);
  }
  buildGrid() {
    const c = this.cell; this.nx = Math.ceil((this.x1 - this.x0) / c) + 1; this.nz = Math.ceil((this.z1 - this.z0) / c) + 1;
    this.x1 = this.x0 + (this.nx - 1) * c; this.z1 = this.z0 + (this.nz - 1) * c;
    const N = this.nx * this.nz; this.H = new Float32Array(N); this.fF = new Float32Array(N); this.fG = new Float32Array(N); this.fB = new Float32Array(N); this.fH = new Float32Array(N); this.fW = new Float32Array(N); this.fI = new Float32Array(N); this.N = new Float32Array(N * 3);
    const o = {};
    for (let j = 0, k = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++, k++) {
      this.H[k] = this.shape(this.x0 + i * c, this.z0 + j * c, o); this.fF[k] = o.F; this.fG[k] = o.G; this.fB[k] = o.B; this.fH[k] = o.H; this.fW[k] = o.W; this.fI[k] = o.I;
    }
    for (let j = 0, k = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++, k++) {
      const l = i ? k - 1 : k, r = i < this.nx - 1 ? k + 1 : k, u = j ? k - this.nx : k, d = j < this.nz - 1 ? k + this.nx : k;
      const gx = (this.H[r] - this.H[l]) / ((r - l) * c), gz = (this.H[d] - this.H[u]) / ((d - u) / this.nx * c), m = 1 / Math.hypot(gx, 1, gz);
      this.N[k * 3] = -gx * m; this.N[k * 3 + 1] = m; this.N[k * 3 + 2] = -gz * m;
    }
  }
  inside(x, z) { return x > this.x0 + 3 && x < this.x1 - 3 && z > this.z0 + 3 && z < this.z1 - 3; }
  cellAt(x, z) {
    const u = clamp((x - this.x0) / this.cell, 0, this.nx - 1.001), v = clamp((z - this.z0) / this.cell, 0, this.nz - 1.001), i = Math.floor(u), j = Math.floor(v);
    return [j * this.nx + i, u - i, v - j];
  }
  // Same diagonal split as the mesh, so the ball sits exactly on what you see.
  height(x, z) {
    const [k, u, v] = this.cellAt(x, z), H = this.H, a = H[k], b = H[k + 1], c = H[k + this.nx], d = H[k + this.nx + 1];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  field(f, x, z) { const [k, u, v] = this.cellAt(x, z); return lerp(lerp(f[k], f[k + 1], u), lerp(f[k + this.nx], f[k + this.nx + 1], u), v); }
  normal(x, z, out) {
    const [k, u, v] = this.cellAt(x, z), N = this.N, a = k * 3, b = a + 3, c = a + this.nx * 3, d = c + 3;
    for (let i = 0; i < 3; i++) out[i] = lerp(lerp(N[a + i], N[b + i], u), lerp(N[c + i], N[d + i], u), v);
    const m = 1 / Math.hypot(out[0], out[1], out[2]); out[0] *= m; out[1] *= m; out[2] *= m; return out;
  }
  surface(x, z) {
    if (this.field(this.fB, x, z) < 0) return 'sand';
    if (this.field(this.fG, x, z) < 0) return 'green';
    if (this.field(this.fI, x, z) < 0) return 'ice';
    const f = this.field(this.fF, x, z); if (f < 0) return this.field(this.fG, x, z) < 2.4 ? 'fringe' : 'fairway';
    const n = this.normal(x, z, [0, 0, 0]); if (n[1] < .74) return 'rock';
    if (this.field(this.fP, x, z) < 0) return 'path';
    if (f < 2.2) return 'semi';
    return f + patch(x, z) * 4 > this.course.deep ? 'deep' : 'rough';
  }
  // What has the ball gone into, if anything?
  hazard(x, y, z) {
    if (y <= this.sea + .03) return this.course.seaKind;
    if (this.course.seaKind === 'chasm' && y < this.minY - 9 && y < this.height(x, z) + .3) return 'chasm';
    for (const p of this.ponds) if (!p.ice && y <= p.y && this.pondSd(p, x, z) < 0) return p.kind;
    for (const t of this.streams) { const q = this.streamAt(t, x, z); if (q.sd < 0 && y <= q.y - .6) return t.kind; }
    return null;
  }
  overHazard(x, z) { return this.field(this.fH, x, z) < 0 || this.height(x, z) < Math.max(this.sea + .3, this.course.seaKind === 'chasm' ? this.minY - 8 : -99); }
  // Nearest fair drop to a point, never much closer to the hole.
  dropSpot(x, z, clean) {
    let best = null, bs = 1e9; const n = [0, 0, 0], d0 = Math.hypot(x - this.pin.x, z - this.pin.z);
    for (let r = 0; r < 70; r += 1.5) {
      if (r > bs) break;
      for (let a = 0; a < 20; a++) {
        const px = x + Math.sin(a / 20 * 6.283) * r, pz = z + Math.cos(a / 20 * 6.283) * r; if (!this.inside(px, pz)) continue;
        if (this.overHazard(px, pz) || this.field(this.fI, px, pz) < 1 || this.field(this.fH, px, pz) < 2 || this.normal(px, pz, n)[1] < .9 || this.field(this.fB, px, pz) < 1 || this.bushAt(px, pz, 1) || clean && !/fair|rough|fringe|semi/.test(this.surface(px, pz))) continue;
        const s = r + Math.max(0, d0 - Math.hypot(px - this.pin.x, pz - this.pin.z)) * 1.5; if (s < bs) { bs = s; best = { x: px, z: pz }; }
      }
    }
    return best || { x: this.path[0].x, z: this.path[0].z };
  }
  placePin(seed) {
    const r = rng(seed * 31 + this.seed), g = this.g; let best = null, bv = 9;
    for (let i = 0; i < 14; i++) { // prefer a flatter spot, away from the edge
      const a = r() * 6.283, q = .25 + r() * .33, lx = Math.cos(a) * g.b * q, lz = Math.sin(a) * g.a * q, c = Math.cos(g.ang), s = Math.sin(g.ang), x = g.x + c * lx - s * lz, z = g.z + s * lx + c * lz;
      const v = 1 - this.normal(x, z, [0, 0, 0])[1] + r() * .0002; if (v < bv) { bv = v; best = { x, z }; }
    }
    this.pin = { ...best, y: this.height(best.x, best.z) };
  }
  plant() {
    const r = rng(this.seed + 5), id = this.course.id, n = [0, 0, 0], h = this.hole; this.props = []; this.hashMap = new Map(); this.tall = [];
    // type: r = trunk or body radius, h = height, cr/cy = canopy radius and centre height, bush = soft clump you can end up in
    const T = {
      gorse: { cr: 1.45, bush: true, h: 1.5 }, thorn: { r: .2, h: 3, cr: 2, cy: 3.7 }, cactus: { r: .34, h: 5.2 }, verde: { r: .16, h: 2.6, cr: 2.3, cy: 3.5 },
      agave: { cr: .95, bush: true, h: .9 }, boulder: { r: 1, h: 1.1 }, palm: { r: .2, h: 8, cr: 2.4, cy: 8.4 }, fern: { cr: 1.3, bush: true, h: 1.1 },
      pine: { r: .28, h: 4, cr: 2.3, cy: 4.6 }, sapling: { r: .1, h: 1.6, cr: 1, cy: 1.6 }, juniper: { cr: 1.2, bush: true, h: .9 },
      oak: { r: .38, h: 4, cr: 3.5, cy: 6 }, birch: { r: .16, h: 5, cr: 2, cy: 6.4 }, bracken: { cr: 1.2, bush: true, h: 1 },
      cherry: { r: .24, h: 2.6, cr: 2.8, cy: 4.3 }, bamboo: { r: .7, h: 7, cr: 1.5, cy: 7 }, azalea: { cr: 1.15, bush: true, h: 1.05 }
    };
    // [type, how many per 9 hectares, clearance from the fairway]
    const mix = {
      links: [['gorse', 330 * (h.gorse || 1), h.gorse ? 4.5 : 7], ['thorn', 30, 16], ['boulder', 30, 9]], canyon: [['cactus', 95, 8], ['verde', 60, 9], ['agave', 150, 5], ['boulder', 120, 5]], volcano: [['palm', 200, 8], ['fern', 300, 6], ['boulder', 80, 6]],
      alpine: [['pine', 330, 8], ['sapling', 80, 7], ['juniper', 80, 6], ['boulder', 45, 7]], amber: [['oak', 190, 9], ['birch', 110, 8], ['bracken', 190, 6]], blossom: [['cherry', 170, 8], ['bamboo', 150, 9], ['azalea', 200, 5], ['boulder', 45, 6]]
    }[id];
    const area = (this.x1 - this.x0) * (this.z1 - this.z0) / 90000, wood = id === 'alpine' || id === 'amber', gate = h.gorse || h.grove ? .3 : wood ? .36 : .47; if (h.grove) { mix[1][1] *= 5; mix[1][2] = 5; mix[0][1] *= .25; }
    const put = (type, x, z, k, rot) => { const t = T[type], y = this.height(x, z), p = { type, x, y, z, k, rot, r: (t.r || 0) * k, h: t.h * k, cr: (t.cr || 0) * k, cy: (t.cy || 0) * k, bush: t.bush }; this.props.push(p); this.index(p); };
    const fits = (x, z, min) => this.inside(x, z) && !(this.field(this.fF, x, z) < min || this.field(this.fG, x, z) < 10 || this.field(this.fB, x, z) < 3 || this.field(this.fP, x, z) < 1.6 || this.field(this.fH, x, z) < 2.5 || this.field(this.fI, x, z) < 1.5 || this.normal(x, z, n)[1] < .8 || this.height(x, z) < this.sea + 1.2);
    if (h.avenue) for (let s = 40; s < this.length - 20; s += 15) for (const k of [-1, 1]) { const p = this.at(s, k * (h.w + 8)); if (fits(p.x, p.z, 4)) put('oak', p.x, p.z, 1.15 + r() * .15, r() * 6.283); }
    for (const [type, cnt, min] of mix) { const N = cnt * area * (T[type].bush ? 1 : h.trees || 1); for (let i = 0, made = 0; i < N * 5 && made < N; i++) {
      const x = lerp(this.x0 + 4, this.x1 - 4, r()), z = lerp(this.z0 + 4, this.z1 - 4, r());
      if (noise2(x / 24 + type.length * 9, z / 24) < gate || !fits(x, z, min) || World.poly(this.path, x, z).d < h.w * .75 + 4) continue;
      if (!T[type].bush && this.near(x, z).some(q => !q.bush && Math.hypot(q.x - x, q.z - z) < 2.4)) continue;
      put(type, x, z, .75 + r() * .6, r() * 6.283); made++;
    } }
    const keep = { canyon: .45, alpine: .3, amber: .6 }[id] || 1;
    for (let i = 0; i < 9000 * area && this.tall.length < 7000; i++) {
      const x = lerp(this.x0, this.x1, r()), z = lerp(this.z0, this.z1, r()); if (this.surface(x, z) !== 'deep' || this.field(this.fH, x, z) < 1) continue;
      if (r() > keep) continue; this.tall.push([x, this.height(x, z), z, r()]);
    }
    // trees on the hills outside the hole, for looks only
    this.farTrees = []; const kinds = { links: [['thorn'], 140], canyon: [['cactus', 'verde'], 260], volcano: [['palm'], 420], alpine: [['pine'], 1300], amber: [['oak', 'oak', 'birch'], 1500], blossom: [['cherry', 'cherry', 'bamboo'], 620] }[id];
    for (let i = 0; i < 4200 && this.farTrees.length < kinds[1]; i++) {
      const a = r() * 6.283, d = 6 + r() ** 1.5 * 330, cx = (this.x0 + this.x1) / 2, cz = (this.z0 + this.z1) / 2, x = cx + clamp(Math.cos(a) * 1.6, -1, 1) * ((this.x1 - this.x0) / 2 + d), z = cz + clamp(Math.sin(a) * 1.6, -1, 1) * ((this.z1 - this.z0) / 2 + d);
      if (this.inside(x, z) || noise2(x / 55, z / 55) < (id === 'amber' ? .3 : .4)) continue; const y = this.shape(x, z), q = [[9, 0], [-9, 0], [0, 9], [0, -9]].map(o => this.shape(x + o[0], z + o[1])), y2 = Math.min(...q); if (y < this.sea + 2 || Math.max(y, ...q) - Math.min(y, y2) > 8.5 || id === 'alpine' && y > this.path[0].y + 110) continue;
      if (this.cuts.some(c => this.cutSd(c, x, z) < 8)) continue; this.farTrees.push([kinds[0][Math.floor(r() * kinds[0].length)], x, Math.min(y, y2), z, 1 + r() * .7, r() * 6.283]);
    }
  }
  index(p) { const k = Math.floor(p.x / 10) + ',' + Math.floor(p.z / 10); (this.hashMap.get(k) || this.hashMap.set(k, []).get(k)).push(p); }
  near(x, z) { const i = Math.floor(x / 10), j = Math.floor(z / 10), o = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const l = this.hashMap.get((i + a) + ',' + (j + b)); if (l) o.push(...l); } return o; }
  bushAt(x, z, pad = 0) { return this.near(x, z).find(p => (p.bush || p.r) && Math.hypot(p.x - x, p.z - z) < (p.bush ? p.cr : p.r) + pad); }
}
