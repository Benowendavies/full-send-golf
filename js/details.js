// Course dressing: paths and bridges, landmarks with collision, flowers, sea stacks.
// World side decides where things go (so the ball can hit them); View side builds the meshes.
const DETAIL = {
  links: { path: 0xcfc3a2, flower: [0x9b5fb0, 0xc98ad0, 0xf0e27a], wood: 0x6d5a45 },
  canyon: { path: 0xd9a271, flower: [0xf5a51d, 0xf7d048, 0xe0558a], wood: 0x8a5a38 },
  volcano: { path: 0x93868a, flower: [0xe8415a, 0xffc23a, 0xf2f0f5], wood: 0x7a5a3e },
  alpine: { path: 0xb9b2a4, flower: [0x5a78d8, 0xf4f4fa, 0xe8c840], wood: 0x6f4e34 },
  amber: { path: 0xcbb68a, flower: [0xe8dcf0, 0xb080c8, 0xf0c040], wood: 0x9a9080, stone: true },
  blossom: { path: 0xd8cfc0, flower: [0xff9ec2, 0xffffff, 0xc090e0], wood: 0xc23a26, hump: 1.7 }
};
// collision radius and height for each landmark
const SOLID = { castle: [6, 9], boat: [1.5, 3], postbox: [.45, 3], hoodoo: [1.9, 11], mine: [3, 11], tower: [1.8, 9], windpump: [.8, 9], hut: [2.8, 4], hutsea: [2.4, 4], basalt: [3, 5], torch: [.12, 2.4], wreck: [3.2, 4], wagon: [1.4, 2.6], shack: [3, 5], stand: [9, 6], clubhouse: [8, 8], lift: [.5, 11], chalet: [5, 7], logs: [1.8, 1.8], snowman: [.6, 2], cabin: [3, 4.5], bales: [1.6, 1.5], mill: [4.5, 7], folly: [4.2, 7], boathouse: [4, 5], manor: [16, 12], lantern: [.35, 2], teahouse: [4, 5], pagoda: [4, 18], rocks: [1.4, 1.6], vent: [.5, .4] };
Object.assign(World.prototype, {
  buildMounds() { // shaping along the fairway edges, different on every hole
    const r = rng(this.seed + 41), w = this.hole.w; this.mounds = []; if (this.hole.par === 3) return;
    for (let s = 85; s < this.length - 25; s += 24 + r() * 26) for (const k of [-1, 1]) { if (r() < .4) continue; const c = this.at(s + r() * 12, k * (w + 3 + r() * 7)); this.mounds.push({ x: c.x, z: c.z, r: 6 + r() * 6, h: .7 + r() * 1.3 }); }
  },
  moundH(x, z) { let h = 0; for (const m of this.mounds) { const d = ((x - m.x) ** 2 + (z - m.z) ** 2) / (m.r * m.r); if (d < 5) h += m.h * Math.exp(-d * 1.3); } return h; },
  greenShape(r, f) { // r right, f forward from the centre, metres
    const g = this.g, q = Math.min(1.3, Math.hypot(r / g.b, f / g.a));
    switch (this.hole.gs) {
      case 'tier': return .5 * smooth(-2.8, 2.8, f - 1);          // back shelf half a metre up
      case 'bowl': return .42 * q * q;                             // feeds in from the sides
      case 'crown': return .08 - .3 * q ** 3;                      // sheds anything timid
      case 'redan': return -r * .026 - f * .02;                    // runs away to back right
      case 'front': return -.6 * smooth(-g.a * .5, -g.a * 1.05, f); // false front
      case 'saddle': return .34 * (f / g.a) ** 2 - .26 * (r / g.b) ** 2;
    } return 0;
  },
  layPath() { // walking path beside the hole; picks the side with fewer hazards
    const mk = k => { const o = []; for (let s = -4; s <= this.length + 4; s += 2.5) { const near = this.g.b + (this.hole.ponds?.[0].island ? 2.6 : 6), far = this.hole.w + 11, off = this.hole.par === 3 ? lerp(8, near, smooth(0, this.length * .45, s)) : lerp(lerp(8, far, smooth(5, 60, s)), near, smooth(this.length - 60, this.length - 8, s)); const p = this.at(s, k * (off + Math.sin(s * .05 + this.seed) * 2 * smooth(0, 40, s))); o.push({ x: p.x, z: p.z, h: Math.min(this.field(this.fH, p.x, p.z), this.field(this.fI, p.x, p.z)), b: this.field(this.fB, p.x, p.z) }); } return o; };
    const cost = l => l.filter(p => p.h < 1.5 || p.b < 1.5).length, a = mk(1), b = mk(-1); const L = this.trail = cost(a) < cost(b) ? a : b; this.trailSide = L === a ? 1 : -1;
    this.fP = new Float32Array(this.H.length).fill(9); const c = this.cell;
    for (const p of L) { if (p.h < 1.5 || p.b < 1.5) continue; const i0 = Math.round((p.x - this.x0) / c), j0 = Math.round((p.z - this.z0) / c); for (let j = j0 - 4; j <= j0 + 4; j++) for (let i = i0 - 4; i <= i0 + 4; i++) { if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) continue; const k = j * this.nx + i, X = this.x0 + i * c, Z = this.z0 + j * c, q = L[Math.min(L.length - 1, L.indexOf(p) + 1)], dx = q.x - p.x, dz = q.z - p.z, u = q.h < 1.5 ? 0 : clamp(((X - p.x) * dx + (Z - p.z) * dz) / (dx * dx + dz * dz || 1)), d = Math.hypot(X - p.x - dx * u, Z - p.z - dz * u) - 1.15; if (d < this.fP[k]) this.fP[k] = d; } }
    this.bridges = []; for (let i = 1; i < L.length; i++) { if (L[i].h >= 1.5) continue; const a = i - 1; while (i < L.length && L[i].h < 1.5) i++; if (i < L.length) this.bridges.push([a, i]); }
  },
  solid(x, z, r, h) { const p = this.lastSolid = { type: 'mark', x, z, y: this.height(x, z), r, h, cr: 0 }; this.index(p); },
  buildMarks() {
    this.marks = []; const n = [0, 0, 0];
    for (const [kind, s, off, k = 1, r = 0] of this.hole.marks || []) {
      const p = this.at(s, off), rot = Math.atan2(p.tx, -p.tz) + rad(r), y = this.height(p.x, p.z); this.marks.push({ kind, x: p.x, z: p.z, y, rot, k });
      if (kind === 'wall') for (let u = 0; u < k; u += 1.3) { const q = this.at(s + u, off + Math.sin(u * .09) * 2.2); if (this.field(this.fF, q.x, q.z) > 2 && this.field(this.fH, q.x, q.z) > 1 && this.field(this.fP, q.x, q.z) > 1) this.solid(q.x, q.z, .55, 1.05); }
      else if (LEGS[kind]) for (const u of [-1, 1]) this.solid(p.x + Math.cos(rot) * u * LEGS[kind][0] * k, p.z + Math.sin(rot) * u * LEGS[kind][0] * k, LEGS[kind][1] * k, LEGS[kind][2] * k);
      else if (kind === 'bigoak') { this.solid(p.x, p.z, .9 * k, 6 * k); Object.assign(this.lastSolid, { cr: 5.6 * k, cy: 8.4 * k }); }
      else if (SOLID[kind]) this.solid(p.x, p.z, SOLID[kind][0] * k, SOLID[kind][1] * k);
      if (kind === 'swans' || kind === 'cranes') for (const q of this.ponds) if (!q.ice && this.pondSd(q, p.x, p.z) < 0) this.marks[this.marks.length - 1].y = q.y + .1;
    }
    // keep planting clear of landmarks
    const clear = p => this.marks.some(m => m.kind !== 'wall' && Math.hypot(m.x - p.x, m.z - p.z) < ({ castle: 9, sheep: 8, arch: 12, mine: 10, stand: 18, clubhouse: 13, manor: 32, chalet: 8, mill: 8, folly: 7, teahouse: 7, pagoda: 7, boathouse: 7, bigoak: 9, torii: 7, wreck: 8, deer: 7, goats: 6, gate: 10, shack: 6, cabin: 6, bales: 5 }[m.kind] || 4) * (m.kind === 'sheep' ? 1 : m.kind === 'torii' || m.kind === 'gate' ? .6 * m.k : m.k)) || p.type !== 'mark' && this.near(p.x, p.z).some(q => q.type === 'mark' && Math.hypot(q.x - p.x, q.z - p.z) < q.r + 1.8);
    const gone = new Set(this.props.filter(clear)); this.props = this.props.filter(p => !gone.has(p)); for (const [key, l] of this.hashMap) this.hashMap.set(key, l.filter(p => !gone.has(p)));
    this.flowers = []; const r = rng(this.seed + 77);
    for (let i = 0; i < 9000 && this.flowers.length < 1100; i++) { const x = lerp(this.x0, this.x1, r()), z = lerp(this.z0, this.z1, r()); if (noise2(x / 9 + 40, z / 9) < .62 || this.field(this.fF, x, z) < 3 || this.field(this.fH, x, z) < 2 || this.field(this.fB, x, z) < 1 || this.field(this.fP, x, z) < .5 || this.normal(x, z, n)[1] < .8) continue; this.flowers.push([x, this.height(x, z), z, r()]); }
    this.pebbles = []; for (let i = 0; i < 6000 && this.pebbles.length < 700; i++) { const x = lerp(this.x0, this.x1, r()), z = lerp(this.z0, this.z1, r()); if (noise2(x / 7, z / 7 + 60) < .6 || this.field(this.fF, x, z) < 4 || this.field(this.fH, x, z) < .3 || this.field(this.fI, x, z) < .5 || this.field(this.fB, x, z) < 1) continue; this.pebbles.push([x, this.height(x, z), z, r()]); }
    this.reeds = []; this.pads = []; for (const p of this.ponds) if (!p.ice && !p.lava) for (let i = 0; i < 700; i++) { const a = r() * 6.283, q = .75 + r() * .5, x = p.x + Math.cos(a) * p.a * q, z = p.z + Math.sin(a) * p.a * q, d = this.pondSd(p, x, z), cl = noise2(x / 6, z / 6); if (d > -1.2 && d < 1 && cl > .5 && this.reeds.length < 420) this.reeds.push([x, Math.max(p.y - .1, this.height(x, z)), z, r()]); else if (d < -2 && d > -9 && cl > .62 && this.pads.length < 260) this.pads.push([x, p.y + .025, z, r()]); }
    this.stacks = []; for (const c of this.coasts) for (let i = 0; i < c.line.length; i += Math.max(1, Math.round(c.line.length / 40))) { const p = c.line[i], q = c.line[i + 1]; if (!q || r() < .45) continue; const l = Math.hypot(q.x - p.x, q.z - p.z), d = 26 + r() * 70, x = p.x - (q.z - p.z) / l * d * c.side, z = p.z + (q.x - p.x) / l * d * c.side; if (this.coastSd(x, z) > 18) this.stacks.push([x, z, 2 + r() * 5, r()]); }
  }
});

// landmarks you can play through: [half span, leg radius, leg height]
const LEGS = { arch: [9, 2.6, 12], torii: [4, .36, 6], gate: [9, .75, 4] };
Object.assign(World.prototype, {
  // Baked tree shade, path, leaf litter: one small texture the ground shader reads.
  bake() {
    const n = this.nx * this.nz, d = new Uint8Array(n * 4), S = this.course.look.sunDir, c = this.cell, spot = (x, z, r, ch, v) => { const i0 = Math.max(0, Math.floor((x - r - this.x0) / c)), i1 = Math.min(this.nx - 1, Math.ceil((x + r - this.x0) / c)), j0 = Math.max(0, Math.floor((z - r - this.z0) / c)), j1 = Math.min(this.nz - 1, Math.ceil((z + r - this.z0) / c)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = Math.hypot(this.x0 + i * c - x, this.z0 + j * c - z) / r; if (q < 1) { const k = (j * this.nx + i) * 4 + ch; d[k] = Math.min(255, d[k] + v * (1 - q * q) * 255); } } };
    for (let i = 0; i < n; i++) { d[i * 4 + 1] = (clamp(this.fP[i], -4, 4) + 4) / 8 * 255; d[i * 4 + 3] = 255; }
    for (const p of this.props) { const R = p.bush ? p.cr * 1.2 : p.cr || p.r, cy = p.cy || p.h * .5, k = Math.min(14, cy / S[1]); spot(p.x - S[0] * k, p.z - S[2] * k, R * 1.35 + 1, 0, p.bush ? .6 : 1); if (p.cr && p.type !== 'bamboo') spot(p.x, p.z, p.cr * (p.bush ? 1.2 : 2.4) + 1.5, 2, p.bush ? .2 : .8); }
    return d;
  }
});

const MARK = { // each returns a Kit in local space: +x right, -z forward
  castle(k) { // broken curtain wall with one round tower still standing
    const c = [0x8d877a, 0x847e72, 0x969082];
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; if (i > 5 && i < 9) continue; const h = 2.2 + noise2(i * .45, 3) * 4.2; k.add(new THREE.BoxGeometry(1.42, h, 1), c[i % 3], Math.cos(a) * 5.4, h / 2 - .5, Math.sin(a) * 5.4, 0, -a + 1.57, 0); if (i % 2 && h > 3.8) k.add(new THREE.BoxGeometry(.7, .7, 1), c[1], Math.cos(a) * 5.4, h - .2, Math.sin(a) * 5.4, 0, -a + 1.57, 0); }
    k.add(new THREE.CylinderGeometry(2, 2.3, 9, 14), c[0], -4.4, 4, -3).add(new THREE.CylinderGeometry(2.25, 2.1, .6, 14), c[2], -4.4, 8.4, -3); for (let i = 0; i < 9; i++) { if (i === 3 || i === 4) continue; const a = i / 9 * 6.283; k.add(new THREE.BoxGeometry(.75, .9, .5), c[1], -4.4 + Math.cos(a) * 2, 9.1, -3 + Math.sin(a) * 2, 0, -a + 1.57, 0); }
    k.add(new THREE.BoxGeometry(.35, 1.2, .3), 0x26241f, -2.3, 5, -3).add(new THREE.BoxGeometry(.3, 1.2, .35), 0x26241f, -4.4, 6, -.95); for (let i = 0; i < 9; i++) k.add(ICO(), c[i % 3], hash2(i, 1) * 15 - 7, 0, hash2(i, 2) * 15 - 7, i, 0, 0, .4 + hash2(i, 3) * .4);
  },
  boat(k) { const g = new THREE.SphereGeometry(1, 12, 6, 0, 6.3, 1.57, 1.57); k.add(g, 0x2b6ea0, 0, .8, 0, 0, 0, .16, 1.05, .85, 2.9).add(new THREE.CylinderGeometry(1, 1, .1, 14), 0xf0ead8, 0, .84, 0, 0, 0, .16, 1.1, 1, 3).add(new THREE.CylinderGeometry(1, 1, .1, 14), 0x5a4632, 0, .88, 0, 0, 0, .16, .92, 1, 2.75).add(new THREE.BoxGeometry(1.7, .1, .35), 0xb08a5a, 0, .95, .7, 0, 0, .16).add(new THREE.BoxGeometry(1.8, .1, .35), 0xb08a5a, 0, .95, -.7, 0, 0, .16); },
  postbox(k) { k.add(new THREE.CylinderGeometry(.38, .38, 1.5, 16), 0xd02418, 0, .85, 0).add(new THREE.CylinderGeometry(.42, .42, .16, 16), 0x1b1b1b, 0, .1, 0).add(new THREE.CylinderGeometry(.45, .42, .14, 16), 0xd02418, 0, 1.62, 0).add(new THREE.SphereGeometry(.4, 14, 5, 0, 6.3, 0, 1.57), 0xd02418, 0, 1.68, 0, 0, 0, 0, 1, .4, 1).add(new THREE.BoxGeometry(.4, .06, .06), 0x111111, 0, 1.38, .37).add(new THREE.BoxGeometry(.24, .3, .05), 0xf7f3e6, 0, 1.05, .37); },
  sheep(k) { for (const [x, z, a] of [[0, 0, .4], [3.4, 1.8, 2], [-2.6, 3.2, -1], [1.2, 5.4, 3]]) { const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + c * u - s * v, z + s * u + c * v]; let q = at(0, 0); k.add(ICO(1), 0xf1ecdf, q[0], .72, q[1], 0, -a, 0, .62, .42, .4, .2); q = at(.66, 0); k.add(ICO(1), 0x2c2826, q[0], .66, q[1], 0, -a, -.5, .2, .16, .14); for (const [u, v] of [[.32, .18], [.32, -.18], [-.32, .18], [-.32, -.18]]) { q = at(u, v); k.add(new THREE.CylinderGeometry(.05, .04, .5, 5), 0x2c2826, q[0], .22, q[1]); } } },
  hoodoo(k) { const c = [0x9c4a2c, 0xad5b38, 0x94432a, 0xb96a44]; let y = -.5; for (let i = 0; i < 9; i++) { const h = .9 + hash2(i, 6) * .8, r = i === 7 ? 2.1 : i === 8 ? 1.5 : 1.75 - i * .13 + hash2(i, 9) * .3; k.add(new THREE.CylinderGeometry(r * .92, r, h, 9), c[i % 4], Math.sin(i) * .12, y + h / 2, 0, 0, i, 0, 1, 1, 1, .16); y += h * .96; } },
  arch(k) { const c = [0x9c4a2c, 0xa95636, 0x95442b]; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI, r = 2.9 - Math.sin(a) * 1.3; k.add(ICO(1), c[i % 3], Math.cos(a) * 9, Math.sin(a) * 10.5 - .4, Math.sin(i * 2) * .4, i, 0, 0, r, r * .95, r, .32); } },
  mine(k) { const w = 0x7a5236; for (const x of [-1, 1]) for (const z of [-1, 1]) k.rod([x * 2.4, 0, z * 2.4], [x * .8, 9, z * .8], .17, .14, w, 5); for (const y of [2.5, 5, 7.4]) { const s = 2.4 - y * .178; for (const [a, b] of [[[-s, y, -s], [s, y, -s]], [[-s, y, s], [s, y, s]], [[-s, y, -s], [-s, y, s]], [[s, y, -s], [s, y, s]], [[-s, y, s], [s * .8, y + 2, s * .8]]]) k.rod(a, b, .09, .09, w, 4); } k.add(new THREE.TorusGeometry(1.05, .1, 5, 18), 0x33302e, 0, 9.9, 0).rod([-1.05, 9.9, 0], [1.05, 9.9, 0], .05, .05, 0x33302e, 4).rod([0, 8.85, 0], [0, 10.95, 0], .05, .05, 0x33302e, 4).add(new THREE.BoxGeometry(5, 3, 4), 0x96683f, 5.6, 1.4, 1).add(new THREE.ConeGeometry(3.7, 1.5, 4), 0x5a5048, 5.6, 3.6, 1, 0, .785, 0, 1.05, 1, .9); for (const z of [-5, -7.2]) k.add(new THREE.BoxGeometry(1.2, .8, 1.7), 0x4a4644, 0, .85, z).add(ICO(1), 0xd9822b, 0, 1.25, z, 0, 0, 0, .55, .35, .7, .4); for (const x of [-.5, .5]) k.add(new THREE.BoxGeometry(.1, .1, 11), 0x4a4644, x, .12, -6); },
  tower(k) { const w = 0x6d4c34; for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) k.rod([x * 1.2, 0, z * 1.2], [x, 5, z], .13, .12, w, 5); k.rod([-1.4, .6, 1.3], [1.2, 4.6, 1.2], .07, .07, w, 4).rod([1.4, .6, 1.3], [-1.2, 4.6, 1.2], .07, .07, w, 4).add(new THREE.CylinderGeometry(1.9, 1.9, 3, 16), 0x9b6d47, 0, 6.5, 0).add(new THREE.ConeGeometry(2.2, 1.2, 16), 0x59504a, 0, 8.6, 0); for (const y of [5.4, 6.5, 7.6]) k.add(new THREE.CylinderGeometry(1.94, 1.94, .1, 16), 0x3a3634, 0, y, 0); },
  windpump(k) { const m = 0x9aa0a2; for (const x of [-1, 1]) for (const z of [-1, 1]) k.rod([x, 0, z], [x * .15, 8, z * .15], .07, .05, m, 4); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; k.add(new THREE.BoxGeometry(.42, 1.35, .04), i % 2 ? 0xd8dcdc : 0xc0c6c6, Math.sin(a) * 1.15, 8.3 + Math.cos(a) * 1.15, .5, 0, .3, -a); } k.add(new THREE.BoxGeometry(.05, .9, 1.6), 0xc8402f, 0, 8.3, -1.5).add(new THREE.CylinderGeometry(1.6, 1.6, .7, 16), 0x7f8587, 2.8, .3, 0).add(new THREE.CylinderGeometry(1.5, 1.5, .05, 16), 0x3d8d96, 2.8, .6, 0); },
  hut(k) { const b = 0x9a7248; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; k.rod([Math.cos(a) * 2.2, 0, Math.sin(a) * 2.2], [Math.cos(a) * 2.2, 2.5, Math.sin(a) * 2.2], .11, .1, b, 5); } k.add(new THREE.CylinderGeometry(2.15, 2.15, 1.1, 14), 0xb88a56, 0, .55, 0).add(new THREE.ConeGeometry(3.5, 1.6, 14), 0xb59a5c, 0, 3.1, 0, 0, 0, 0, 1, 1, 1, .1).add(new THREE.ConeGeometry(2.3, 1.7, 12), 0xcbb072, 0, 4, 0, 0, 0, 0, 1, 1, 1, .1); },
  basalt(k) { for (let i = 0; i < 30; i++) { const a = i * 2.4, r = Math.sqrt(i) * .62, h = 5.2 - r * 1.1 + hash2(i, 5) * 1.6; k.add(new THREE.CylinderGeometry(.56, .56, h, 6), [0x47434a, 0x36333a, 0x57525a][i % 3], Math.cos(a) * r, h / 2 - .5, Math.sin(a) * r); } },
  torch(k) { k.rod([0, 0, 0], [0, 2.1, 0], .06, .05, 0x6b4c30, 6).add(new THREE.CylinderGeometry(.16, .1, .3, 8), 0x3a2a1c, 0, 2.2, 0); }
};
Object.assign(View.prototype, {
  details(w, H) {
    const D = DETAIL[w.course.id], mat = () => new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide }), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0);
    const L = w.trail;
    const k = new Kit(); // bridges span whatever the path could not cross
    for (const [a, b] of w.bridges) {
      const A = L[a], B = L[b], ya = w.height(A.x, A.z) + .18, yb = w.height(B.x, B.z) + .18, len = Math.hypot(B.x - A.x, B.z - A.z), n = Math.max(3, Math.round(len / .8)), dx = (B.x - A.x) / len, dz = (B.z - A.z) / len, deep = Math.min(ya, yb) - w.height((A.x + B.x) / 2, (A.z + B.z) / 2) > 7 && !w.ponds.some(p => w.pondSd(p, (A.x + B.x) / 2, (A.z + B.z) / 2) < 0), sag = deep && len > 18 ? Math.min(3.2, len * .035) : -Math.min(4.5, len * .035 * (D.hump || 1) + .4), Y = t => lerp(ya, yb, t) - Math.sin(t * Math.PI) * sag, at = (t, o, h) => [lerp(A.x, B.x, t) - dz * o, Y(t) + h, lerp(A.z, B.z, t) + dx * o];
      for (let i = 0; i <= n; i++) { const p = at(i / n, 0, 0); k.add(new THREE.BoxGeometry(2, .1, len / n * .82), i % 3 ? D.wood : 0x5d4836, p[0], p[1], p[2], 0, Math.atan2(dx, dz), 0); }
      const posts = Math.max(2, Math.round(len / 4)), rail = D.hump ? D.wood : 0xd8c9a4; if (D.stone) { for (const o of [-1, 1]) for (let i = 0; i < n; i++) { const p = at((i + .5) / n, o, .28); k.add(BOX(.28, .75, len / n * 1.04), i % 2 ? 0xa89c84 : 0x988c76, p[0], p[1], p[2], 0, Math.atan2(dx, dz), 0); } } else for (const o of [-1, 1]) for (let i = 0; i <= posts; i++) { k.rod(at(i / posts, o, -.1), at(i / posts, o, 1.05), .06, .05, D.wood, 4); if (i) { k.rod(at((i - 1) / posts, o, 1), at(i / posts, o, 1), .035, .035, rail, 4); k.rod(at((i - 1) / posts, o, .5), at(i / posts, o, .5), .025, .025, rail, 4); } }
      if (len < 40 && len > 9) for (let i = 1; i < posts; i++) for (const o of [-.9, .9]) { const p = at(i / posts, o, 0), y = w.height(p[0], p[2]); k.rod([p[0], Math.max(y, p[1] - 40), p[2]], p, .14, .12, D.wood, 5); }
    }
    const tm = L[1] && w.at(-9, w.trailSide * 5.5); if (tm) { const y = w.height(tm.x, tm.z), a = Math.atan2(tm.tx, -tm.tz), c = Math.cos(a), s = Math.sin(a); k.add(new THREE.BoxGeometry(1.8, .1, .5), D.wood, tm.x, y + .5, tm.z, 0, -a, 0); for (const o of [-.7, .7]) k.add(new THREE.BoxGeometry(.1, .5, .45), 0x4a4038, tm.x + c * o, y + .25, tm.z + s * o, 0, -a, 0); }
    if (k.p.length) { const m = new THREE.Mesh(k.geo(), mat()); m.castShadow = true; H.add(m); }
    this.flames = [];
    for (const M of w.marks) {
      if (M.kind === 'wall') continue; const c = new Kit(); MARK[M.kind](c); const m = new THREE.Mesh(c.geo(), mat()); m.material.color.setScalar(1.7); m.castShadow = true; m.position.set(M.x, M.y - .1, M.z); m.rotation.y = -M.rot; m.scale.setScalar(M.k); H.add(m);
      if (M.kind === 'torch') { const f = new THREE.Mesh(new THREE.ConeGeometry(.13, .5, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 1.7, .25) })); f.position.set(M.x, M.y + 2.5, M.z); H.add(f); this.flames.push(f); }
    }
    this.vents(w, H); this.extras(w, H, k => { const m = new THREE.Mesh(k.geo(), mat()); m.castShadow = true; H.add(m); return m; });
    const stones = []; for (const M of w.marks) if (M.kind === 'wall') { const [, s, off] = w.hole.marks.find(d => d[0] === 'wall' && Math.hypot(w.at(d[1], d[2]).x - M.x, w.at(d[1], d[2]).z - M.z) < .1); for (let u = 0; u < M.k; u += .62) { const p = w.at(s + u, off + Math.sin(u * .09) * 2.2); if (w.field(w.fF, p.x, p.z) > 2 && w.field(w.fH, p.x, p.z) > 1 && w.field(w.fP, p.x, p.z) > 1) for (let r = 0; r < 3; r++) stones.push([p.x, w.height(p.x, p.z) + .16 + r * .34, p.z, hash2(Math.round(u * 9), r)]); } }
    const rk0 = { volcano: 0x4a444a, canyon: 0xb8623c, alpine: 0x8a939c, blossom: 0x7a807a, amber: 0x8a8068 }[w.course.id] || 0x9a9484, inst = (geo, list, fn, colr, sh) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ flatShading: true }), list.length); list.forEach((e, i) => { fn(e, i, im); im.setColorAt(i, colr(e, i)); }); im.frustumCulled = false; im.castShadow = !!sh; H.add(im); };
    inst(new THREE.IcosahedronGeometry(1, 0), stones, ([x, y, z, r], i, im) => im.setMatrixAt(i, m4.compose(new V3(x, y, z), q.setFromEuler(new THREE.Euler(r * 9, r * 20, 0)), new V3(.44, .25, .36))), ([, , , r]) => col(0x8b867a).lerp(col(0xb5ae9d), r), true);
    inst(new THREE.IcosahedronGeometry(1, 0), w.flowers, ([x, y, z, r], i, im) => im.setMatrixAt(i, m4.compose(new V3(x, y + .16 + r * .16, z), q.identity(), new V3(.055 + r * .045, .05 + r * .03, .055 + r * .045))), (e, i) => col(D.flower[(e[3] * 3) | 0]).multiplyScalar(1.3));
    inst(new THREE.IcosahedronGeometry(1, 0), w.pebbles, ([x, y, z, r], i, im) => im.setMatrixAt(i, m4.compose(new V3(x, y, z), q.setFromEuler(new THREE.Euler(r * 9, r * 30, 0)), new V3(.1 + r * r * .3, .07 + r * r * .2, .1 + r * r * .24))), ([, , , r]) => col(rk0).multiplyScalar(.8 + r * .6));
    const rk = w.course.id === 'volcano' ? 0x4a444a : 0x8a8574, sk = new Kit(); for (const [x, z, r, v] of w.stacks) { sk.add(new THREE.CylinderGeometry(r * .5, r, r * (1.6 + v * 2), 8, 4), rk, x, w.sea + r * (.5 + v * .8), z, 0, v * 6, .06, 1, 1, 1, .3); sk.add(ICO(1), w.course.id === 'volcano' ? 0x3f6a3e : 0x9a9a5a, x, w.sea + r * (1.3 + v * 1.8), z, 0, v, 0, r * .52, r * .16, r * .52, .3); } if (sk.p.length) { const m = new THREE.Mesh(sk.geo(), mat()); m.material.color.setScalar(1.6); H.add(m); }
  }
});

Object.assign(View.prototype, {
  vents(w, H) {
    for (const M of w.marks) if (M.kind === 'vent') for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.shader(`varying vec2 v;void main(){v=uv;float s=${(3.4 + i * 2.4).toFixed(1)}*${M.k.toFixed(1)};gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy*s,0.,0.));}`, `varying vec2 v;void main(){float r=length(v-.5)*2.,n=fbm(v*2.6+vec2(${(i * 4.1).toFixed(1)},-uT*.35));gl_FragColor=vec4(mix(uHor,vec3(1.),.45),smoothstep(1.,.15,r+n*.75)*${(.6 - i * .14).toFixed(2)});`, { transparent: true, depthWrite: false })); m.position.set(M.x + i * .5, M.y + 1.2 + i * 2.1, M.z); H.add(m);
    }
  },
  extras(w, H, put) {
    const k = new Kit(), D = DETAIL[w.course.id], id = w.course.id, post = (x, z, h, c) => { const y = w.height(x, z); k.rod([x, y - .1, z], [x, y + h, z], .035, .035, 0xf4f4ee, 5).rod([x, y + h - .22, z], [x, y + h, z], .042, .042, c, 5); };
    if (w.hole.par > 3) for (const [yd, c] of [[100, 0xd8382c], [150, 0xf4f4ee], [200, 0xffce1f]]) for (const o of [-1, 1]) { const p = w.at(w.length - yd / YD, o * (w.hole.w + 2.5)); if (w.field(w.fH, p.x, p.z) > 1.5 && w.field(w.fI, p.x, p.z) > 1) post(p.x, p.z, yd === 150 ? 1.7 : 1.1, c); }
    for (let s = -30; s < w.length + 30; s += 22) for (const o of [-1, 1]) { const p = w.at(s, o * 78); if (w.inside(p.x, p.z) && w.field(w.fH, p.x, p.z) > 2 && w.height(p.x, p.z) > w.sea + 1.5) post(p.x, p.z, .9, 0xf4f4ee); } // out-of-bounds stakes
    for (const b of w.bunkers) { const x = b.x + Math.cos(b.k * 7) * (b.a + 1.4), z = b.z + Math.sin(b.k * 7) * (b.b + 1.6); if (w.field(w.fB, x, z) < .4 || w.field(w.fG, x, z) < 1 || w.field(w.fH, x, z) < 1) continue; const y = w.height(x, z) + .06, a = b.k, c = Math.cos(a), s = Math.sin(a); k.rod([x - c * .8, y, z - s * .8], [x + c * .8, y + .03, z + s * .8], .022, .022, 0xc89a5a, 4).add(BOX(.06, .1, .6), 0xc8483a, x + c * .8, y + .03, z + s * .8, 0, -a, 0); }
    const T = w.at(5.5, -w.trailSide * 3.6), ty = w.height(T.x, T.z), a = Math.atan2(T.tx, -T.tz); k.add(BOX(.09, .75, .09), D.stone ? 0x8a7a5e : D.wood, T.x - Math.cos(a) * .42, ty + .35, T.z - Math.sin(a) * .42).add(BOX(.09, .75, .09), D.stone ? 0x8a7a5e : D.wood, T.x + Math.cos(a) * .42, ty + .35, T.z + Math.sin(a) * .42);
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 150; const c = cv.getContext('2d'); c.fillStyle = '#16191a'; c.fillRect(0, 0, 256, 150); c.fillStyle = '#ffce1f'; c.fillRect(0, 0, 92, 150); c.fillStyle = '#16191a'; c.font = '700 92px "Barlow Condensed","Arial Narrow",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(w.idx + 1, 46, 80, 84); c.fillStyle = '#fff'; c.font = '700 46px "Barlow Condensed","Arial Narrow",sans-serif'; c.fillText('Par ' + w.hole.par, 174, 48, 150); c.fillText(Math.round(w.length * YD) + ' yd', 174, 104, 150);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.15, .68), new THREE.MeshBasicMaterial({ map: tx, side: THREE.DoubleSide })); sg.position.set(T.x, ty + .85, T.z); sg.rotation.y = -a; H.add(sg);
    // chairlift cable and chairs between neighbouring pylons
    const lf = w.marks.filter(m => m.kind === 'lift'); for (let i = 1; i < lf.length; i++) { const A = lf[i - 1], B = lf[i], l = Math.hypot(B.x - A.x, B.z - A.z), nx = -(B.z - A.z) / l, nz = (B.x - A.x) / l; if (l > 170) continue; for (const o of [-2.5, 2.5]) { let q; const N = Math.round(l / 9); for (let j = 0; j <= N; j++) { const t = j / N, p = [lerp(A.x, B.x, t) + nx * o, lerp(A.y, B.y, t) + 11 - Math.sin(t * Math.PI) * 2.4, lerp(A.z, B.z, t) + nz * o]; if (q) k.rod(q, p, .03, .03, 0x33383c, 3); if (j % 3 === 1) k.rod(p, [p[0], p[1] - 1.9, p[2]], .03, .03, 0x55606a, 3).add(BOX(1.1, .1, .5), 0xc8402c, p[0], p[1] - 2, p[2], 0, -Math.atan2(nz, nx), 0).add(BOX(1.1, .6, .07), 0xc8402c, p[0], p[1] - 1.7, p[2] + .25, 0, -Math.atan2(nz, nx), 0); q = p; } } }
    if (id === 'blossom' && w.ponds.length) for (const p of w.ponds) if (!p.ice) for (let i = 0; i < 9; i++) { const u = i * 2.4, r = .35 + i % 4 * .12, x = p.x + Math.cos(u) * p.a * r, z = p.z + Math.sin(u) * p.b * r; if (w.pondSd(p, x, z) < -1.5) k.add(ICO(1), [0xf08a2a, 0xf4f0e6, 0xd83a22][i % 3], x, p.y - .02, z, 0, u, 0, .42, .07, .13).add(CONE(.13, .28, 3), 0xf4f0e6, x - Math.cos(u) * .5, p.y - .01, z + Math.sin(u) * .5, 0, u, 1.57, 1, 1, .3); }
    put(k);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0);
    if (w.reeds.length) this.scatter(H, this.tuftGeo(), this.sway(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), .03, true), w.reeds, ([x, y, z, r], p, q, s) => { p.set(x, y - .1, z); q.setFromAxisAngle(up, r * 99); s.set(1.3, 1.5 + r * 1.1, 1.3); }, ([, , , r]) => col(0x6a8a3a).lerp(col(0xb8a860), r));
    if (w.pads.length) { const g = new THREE.CircleGeometry(.42, 9, .3, 5.7); g.rotateX(-Math.PI / 2); this.scatter(H, g, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), w.pads, ([x, y, z, r], p, q, s) => { p.set(x, y, z); q.setFromAxisAngle(up, r * 40); s.setScalar(.7 + r); }, ([, , , r]) => col(0x4a8a44).lerp(col(0x7ab050), r)); this.scatter(H, new THREE.IcosahedronGeometry(.16, 0), new THREE.MeshLambertMaterial({ flatShading: true }), w.pads.filter(e => e[3] > .72), ([x, y, z], p, q, s) => { p.set(x, y + .1, z); q.identity(); s.set(1, .8, 1); }, ([, , , r]) => col(r > .86 ? 0xffffff : 0xff9ec2)); }
    // a flock on a slow loop above the hole
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -.28, 0, 0, .3, 1, 1, .1, 0, 0, -.28, -1, 1, .1, 0, 0, .3], 3)); g.computeVertexNormals(); const n = { links: 11, canyon: 4, volcano: 8, alpine: 3, amber: 12, blossom: 7 }[id]; const m = this.birds = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: { links: 0xf6f6f2, canyon: 0x2a2220, volcano: 0xe8503a, alpine: 0x3a3228, amber: 0x26241f, blossom: 0xfafafa }[id], side: THREE.DoubleSide }), n); m.frustumCulled = false; m.big = id === 'canyon' || id === 'alpine' ? 1.7 : id === 'blossom' ? 1.1 : .75; H.add(m); const c0 = w.at(w.length * .6); this.birdC = [c0.x, Math.max(w.g.y, c0.y) + (m.big > 1.5 ? 42 : 26), c0.z];
  },
  fly() {
    const M = this.birds, [cx, cy, cz] = this.birdC, m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0), big = M.big, slow = big > 1.5; for (let i = 0; i < M.count; i++) { const a = this.t * (slow ? .1 : .16) + (slow ? i * 1.7 : i % 2 * -.05 * i + i * .035), R = (slow ? 34 : 70) + i * 3.1, f = slow ? .22 + .12 * Math.sin(this.t * 1.3 + i) : .15 + .6 * Math.sin(this.t * 9 + i * 1.3); m.compose(new V3(cx + Math.cos(a) * R, cy + Math.sin(a * 2 + i) * 4 + i % 3, cz + Math.sin(a) * R * 1.3), q.setFromAxisAngle(up, -a + Math.PI), new V3(big, big * f, big)); M.setMatrixAt(i, m); } M.instanceMatrix.needsUpdate = true;
  }
});
