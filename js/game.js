// Game flow, touch controls and HUD.
const $ = id => document.getElementById(id), calmMotion = matchMedia('(prefers-reduced-motion:reduce)').matches;
const SKILL = { easy: { name: 'Weekend', lane: 44, mull: 3, cupV: 2.7, band: .08, over: .5 }, club: { name: 'Club', lane: 31, mull: 1, cupV: 2.1, band: .05, over: .75 }, tour: { name: 'Tour', lane: 22, mull: 0, cupV: 1.7, band: .025, over: 1 } };
const FORE = { calm: 'Calm', mixed: 'Mixed', wild: 'Wild' };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('fwg.' + k)) ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('fwg.' + k, JSON.stringify(v)); } catch (e) { } } };
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { } };
const G = { st: 'boot', opt: { course: 0, fore: 'mixed', holes: 'f', count: 1, game: 'stroke', ...store.get('opt', {}) }, prev: null, shot: 'normal', shape: 0, spinY: 0, aim: 0, club: 0, t: 0 };
if (!/^(f|b|18)$/.test(G.opt.holes)) G.opt.holes = 'f'; if (!COURSES[G.opt.course]) G.opt.course = 0;
const FMT = { stroke: 'Strokes', match: 'Match', skins: 'Skins' };
// The four golfers saved on this phone; the first G.opt.count of them are playing.
G.golfers = [0, 1, 2, 3].map(i => { const p = store.get('golfers', [])[i] || {}; return { name: '', skill: SKILL[G.opt.skill] ? G.opt.skill : 'easy', ...p, look: { ...newLook(i), ...(p.look && !p.look.sex ? { sex: 'm', style: 'short', bottom: 'long' } : {}), ...p.look } }; });
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), nameOf = (p, i) => (p.name || '').trim() || 'Player ' + (i + 1), hexc = c => '#' + c.toString(16).padStart(6, '0');
// A round holds its players; the fields below always read and write the one whose turn it is.
const OWN = ['skill', 'scores', 'strokes', 'ball', 'tee', 'mull', 'done'];
const bind = r => { for (const k of OWN) { delete r[k]; Object.defineProperty(r, k, { get: () => r.players[r.cur][k], set: v => { r.players[r.cur][k] = v; }, enumerable: false }); } return r; };
const holesOf = r => COURSES[r.course].holes.slice(r.start, r.start + r.n), sum = a => a.reduce((x, y) => x + (y || 0), 0), who = (r = G.r) => nameOf(r.players[r.cur], r.cur), many = () => G.r.players.length > 1;
let view, W;
const wait = () => new Promise(r => setTimeout(r, 40));
function toast(a, b = '', ms = 1700) { const t = $('toast'); t.children[0].textContent = a; t.children[1].textContent = b; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), ms); }
const yds = m => Math.round(m * YD);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const C = () => COURSES[G.r ? G.r.course : G.opt.course], club = () => CLUBS[G.club];

// ---------- weather ----------
function rollWeather(i, turn = 0) {
  const r = rng(G.r.seed * 97 + i * 13 + turn * 5), L = C().weather[G.r.fore], k = L[Math.floor(r() * L.length)], w = WEATHER[k], sp = lerp(w.wind[0], w.wind[1], r());
  Object.assign(G.r, { wx: k, wind: sp, wdir: turn ? G.r.wdir + (r() - .5) : r() * 6.283 });
}
function applyWeather() {
  const w = G.W = WEATHER[G.r.wx], v = G.r.wind * MPH, x = Math.sin(G.r.wdir) * v, z = -Math.cos(G.r.wdir) * v;
  G.env = { wx: x, wz: z, rho: w.rho * C().rho, fric: w.fric * C().roll, bounce: w.bounce, cupV: SKILL[G.r.skill].cupV }; G.calm = { ...G.env, wx: 0, wz: 0 };
  view.setWeather(w, x, z); Sound.set([G.r.wind, w.rain || 0]); $('wMph').textContent = Math.round(G.r.wind) + ' mph'; $('wName').textContent = w.name;
}
// ---------- rounds and holes ----------
async function buildHole(course, i, seed) { W = new World(COURSES[course], i, seed); await wait(); view.setWorld(W); drawMapBase(); }
async function home() {
  G.st = 'home'; G.r = null; $('hud').hidden = true; $('sheet').hidden = true; $('home').hidden = false; $('who').hidden = true; view.setOthers([]); view.shiftTo = innerWidth < innerHeight ? innerHeight * .24 : 0; view.shiftXTo = 0; drawHome(); await homeScene();
}
async function homeScene() {
  const n = G.opt.course; if (G.homeBusy) return; G.homeBusy = true; $('load').classList.remove('off'); $('loadT').textContent = 'Walking out to ' + COURSES[n].name + '…'; await wait();
  await buildHole(n, COURSES[n].title, 3); view.setWeather(WEATHER.breeze, 3, 2); view.golfer.visible = view.arc.visible = view.ring.visible = view.trail.visible = view.slope.visible = view.ball.visible = false; G.homeBusy = false; $('load').classList.add('off'); G.t = 0;
  if (G.st === 'home' && G.opt.course !== n) homeScene();
}
const bestKey = (c, h, skill) => c.id + h + skill;
const face = l => { const h = hexc(LOOK.hatc[l.hatc]), k = l.hat, top = { cap: `<path d="M9 17a11 11 0 0 1 22 0h8v3H9Z" fill="${h}"/>`, visor: `<path d="M9 14h22l8 5H9Z" fill="${h}"/>`, bucket: `<path d="M11 8h18l6 11H5Z" fill="${h}"/>`, flat: `<path d="M8 17q2-12 16-10 10 2 12 10Z" fill="${h}"/>`, beanie: `<circle cx="20" cy="4" r="3.5" fill="#fff"/><path d="M9 18a11 12 0 0 1 22 0Z" fill="${h}"/>`, none: '' }[k]; return `<svg viewBox="0 0 40 40" aria-hidden="true">${{ pony: `<path d="M12 17Q2 18 4 32q6-1 8-9Z" fill="${hexc(LOOK.hair[l.hair])}"/>`, long: `<path d="M9 17q-3 10-1 17h9V17Z" fill="${hexc(LOOK.hair[l.hair])}"/>`, bun: `<circle cx="8" cy="16" r="5" fill="${hexc(LOOK.hair[l.hair])}"/>` }[l.style] || ''}<path d="M4 40q0-9 16-9t16 9Z" fill="${hexc(LOOK.shirt[l.shirt])}"/><circle cx="20" cy="18" r="11" fill="${hexc(LOOK.hair[l.hair])}"/><circle cx="21" cy="21" r="9.5" fill="${hexc(LOOK.skin[l.skin])}"/>${top}</svg>`; };
function drawHome() {
  const o = G.opt, c = COURSES[o.course], P = G.golfers, seg = (lab, key, opts) => `<div class="seg"><span>${lab}</span><div>${opts.map(([v, t]) => `<button data-k="${key}" data-v="${v}" aria-pressed="${o[key] == v}">${t}</button>`).join('')}</div></div>`;
  if (o.count > 1 && o.game === 'match' && o.count !== 2) o.game = 'stroke';
  $('tabs').innerHTML = COURSES.map((c, i) => `<button data-c="${i}" aria-pressed="${i === o.course}">${c.name}</button>`).join('');
  const start = o.holes === 'b' ? 9 : 0, n = o.holes === '18' ? 18 : 9, L = c.holes.slice(start, start + n), par = sum(L.map(h => h.par)), b = store.get('best', {})[bestKey(c, o.holes, P[0].skill)];
  $('cName').textContent = c.sub; $('cBlurb').textContent = c.blurb; $('cBest').textContent = `Par ${par}, ${sum(L.map(h => Math.round(h.pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - h.pts[i][0], p[1] - h.pts[i][1]), 0) * YD))).toLocaleString('en-GB')} yards. ` + (b ? `${nameOf(P[0], 0)}’s best: ${b} (${rel(b - par)})` : 'No score posted yet.');
  $('team').innerHTML = P.map((p, i) => i < o.count ? `<button data-p="${i}" aria-label="Edit ${esc(nameOf(p, i))}">${face(p.look)}<b>${esc(nameOf(p, i))}</b><span>${SKILL[p.skill].name}</span></button>` : i === o.count ? `<button data-add="1" class="add"><i>+</i><span>Add player</span></button>` : '').join('');
  $('opts').innerHTML = seg('Holes', 'holes', [['f', 'Front 9'], ['b', 'Back 9'], ['18', 'All 18']]) + seg('Weather', 'fore', Object.entries(FORE)) + (o.count > 1 ? seg('Game', 'game', Object.entries(FMT).filter(([k]) => k !== 'match' || o.count === 2)) : '');
  const s = store.get('save'); $('cont').hidden = !s; if (s) $('cont').textContent = `Resume ${COURSES[s.course].name}, hole ${(s.next ?? s.hole) + 1}`;
}
// ---------- golfer editor ----------
const PARTS = { skin: 'Body', hair: 'Hair', hat: 'Hat', shirt: 'Top', legs: 'Legs', ball: 'Ball', left: 'Swing' };
function editGolfer(i) {
  G.ed = i; G.part = 'skin'; G.st = 'dress'; G.t = 0; $('home').hidden = true; $('who').hidden = false; $('nm').value = G.golfers[i].name; $('nm').placeholder = 'Player ' + (i + 1); view.shiftTo = innerWidth < innerHeight ? innerHeight * .2 : 0; view.shiftXTo = innerWidth < innerHeight ? 0 : 140;
  const t = W.path[0]; view.ball.visible = view.golfer.visible = true; view.ball.position.set(t.x, W.height(t.x, t.z) + .036, t.z); view.setGolfer(t.x, W.height(t.x, t.z), t.z, W.g.dir, CLUBS[0]); view.dress(t.x, t.z); view.pose(0); drawEditor();
}
function drawEditor() {
  const p = G.golfers[G.ed], l = p.look, q = G.part, dots = k => `<div class="dots">${LOOK[k].map((c, i) => `<button data-l="${k}" data-v="${i}" aria-pressed="${l[k] === i}" aria-label="${PARTS[k] || 'Hat'} colour ${i + 1}"><i style="background:${hexc(c)}"></i></button>`).join('')}</div>`, opts = (a, k, cur) => `<div class="pick" style="grid-template-columns:repeat(${a.length > 4 ? 3 : a.length},minmax(0,1fr))">${a.map(([v, t]) => `<button data-l="${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${t}</button>`).join('')}</div>`;
  $('edit').innerHTML = `<div class="seg"><span>Skill</span><div>${Object.entries(SKILL).map(([k, v]) => `<button data-s="${k}" aria-pressed="${p.skill === k}">${v.name}</button>`).join('')}</div></div><p class="m">${{ easy: 'Wide swing lane, full aiming line, three mulligans.', club: 'Narrower lane, aiming line ignores the wind, one mulligan.', tour: 'Tight lane, no aiming line, no mulligans.' }[p.skill]}</p><div class="parts">${Object.entries(PARTS).map(([k, t]) => `<button data-t="${k}" aria-pressed="${k === q}">${t}</button>`).join('')}</div><div class="panel">${q === 'hat' ? opts(Object.entries(HATS), 'hat', l.hat) + (l.hat === 'none' ? '' : dots('hatc')) : q === 'left' ? opts([['false', 'Right-handed'], ['true', 'Left-handed']], 'left', l.left) : q === 'skin' ? opts([['m', 'Male'], ['f', 'Female']], 'sex', l.sex) + dots(q) : q === 'hair' ? opts(Object.entries(HAIRS), 'style', l.style) + dots(q) : q === 'legs' ? opts(Object.entries(BOTTOMS), 'bottom', l.bottom) + dots(q) : dots(q)}</div><div class="two">${G.opt.count > 1 ? '<button class="alt" data-a="rm">Remove</button>' : ''}<button class="go" data-a="ok">Done</button></div>`;
  view.setLook(l);
}
function leaveEditor() { $('nm').blur(); store.set('golfers', G.golfers); store.set('opt', G.opt); G.st = 'home'; G.t = 0; $('who').hidden = true; $('home').hidden = false; view.shiftTo = innerWidth < innerHeight ? innerHeight * .24 : 0; view.shiftXTo = 0; view.ball.visible = view.golfer.visible = false; drawHome(); }
const rel = d => d === 0 ? 'level' : d > 0 ? '+' + d : '−' + -d;
function save() { return G.r && G.r.players[0].ball ? { ...G.r } : null; }
function newRound() {
  const o = G.opt, players = G.golfers.slice(0, o.count).map(p => ({ name: p.name, look: { ...p.look }, skill: p.skill, scores: [], strokes: 0, mull: SKILL[p.skill].mull, done: 0 }));
  G.r = bind({ course: o.course, fore: o.fore, start: o.holes === 'b' ? 9 : 0, n: o.holes === '18' ? 18 : 9, game: o.count > 1 ? o.game : 'stroke', seed: 1 + Math.floor(Math.random() * 1e6), hole: 0, cur: 0, order: players.map((_, i) => i), players }); loadHole(G.r.start);
}
async function loadHole(i, resume) {
  G.st = 'load'; const c = C(), h = c.holes[i]; $('home').hidden = true; $('sheet').hidden = true; $('load').querySelector('b').textContent = h.name; $('loadT').textContent = `Hole ${i + 1}, par ${h.par}`; $('load').classList.remove('off'); await wait();
  await buildHole(G.r.course, i, G.r.seed); const t = W.path[0];
  if (!resume) { const r = G.r, k = i - r.start; delete r.next; r.hole = i; for (const p of r.players) Object.assign(p, { strokes: 0, ball: [t.x, t.z], tee: true, done: 0 });
    if (k > 0) r.order.sort((a, b) => (r.players[a].scores[k - 1] ?? 99) - (r.players[b].scores[k - 1] ?? 99)); r.cur = r.order[0]; rollWeather(i); } G.prev = null; applyWeather();
  view.setOthers([]); view.ball.visible = true; view.trail.visible = false; $('hud').hidden = false; $('deck').classList.add('off'); $('side').classList.add('wide'); $('bHole').textContent = `${i + 1}  ${h.name}`; setBall(); view.dress(...G.r.ball); G.aim = W.g.dir; $('load').classList.add('off');
  if (calmMotion || resume) { beginAim(); view.shift = view.shiftTo; if (many()) pass(); return; }
  G.st = 'intro'; G.t = 0; $('tag').hidden = true; view.shiftTo = view.shiftXTo = 0; view.arc.visible = view.ring.visible = view.slope.visible = false; view.golfer.visible = false; toast(W.hole.name, W.hole.note, 5200); board(); drawMap();
}
function setBall() { const [x, z] = G.r.ball; G.b = { x, z, y: W.height(x, z) }; view.ball.position.set(x, G.b.y + .036, z); }
function lieKind() { const { x, z } = G.b; return G.r.tee ? 'tee' : W.bushAt(x, z) ? 'bush' : W.surface(x, z); }

// ---------- setting up a shot ----------
function beginAim() {
  G.st = 'aim'; $('sheet').hidden = true; view.golfer.visible = true; view.setLook(G.r.players[G.r.cur].look); view.setOthers(G.r.players.filter((p, i) => i !== G.r.cur && !p.done && !p.tee).map(p => ({ x: p.ball[0], z: p.ball[1], c: p.look.ball }))); G.scout = false; G.settle = 0; setBall(); G.kind = lieKind(); G.pd = dist(G.b, W.pin); G.shot = 'normal'; G.shape = G.spinY = 0; G.pull = 0; G.settleAim = 0; view.pose(0); G.guess = G.r.skill === 'easy' ? G.env : G.calm; caddie(); view.trail.visible = false;
  $('deck').classList.remove('off'); $('side').classList.remove('wide'); $('fly').hidden = true; $('tag').hidden = false; frameShift(); refresh(); drawClubs(true); view.dress(G.b.x, G.b.z); placeCam(1); store.set('save', save()); 
}
function frameShift() { if (innerWidth < innerHeight) { view.shiftTo = $('deck').offsetHeight * .5; view.shiftXTo = 0; } else { view.shiftTo = 0; view.shiftXTo = 158; } }
function caddie() { // sensible first club, distance and aim, which the player is free to change
  const green = G.kind === 'green' || G.kind === 'fringe' && G.pd < 18; G.reach = {};
  G.aim = Math.atan2(W.pin.x - G.b.x, G.b.z - W.pin.z); if (green) { G.club = 12; G.tgt = G.want = G.pd + .3; return; }
  const i = reaching(G.pd); if (reach(i) >= G.pd * .985) { G.club = i; G.tgt = G.want = Math.min(G.pd, reach(i)); return; }
  const s0 = World.poly(W.path, G.b.x, G.b.z), s = lerp(W.path[s0.i].s, W.path[s0.i + 1].s, s0.t), by = able().sort((a, b) => reach(b) - reach(a)); let best = null;
  for (const k of by.slice(0, 7)) for (const o of [0, -7, 7]) for (const pw of [1, .9]) {
    const p = W.at(Math.min(W.length, s + reach(k) * pw), o), aim = Math.atan2(p.x - G.b.x, G.b.z - p.z), e = simulate(W, G.guess, { ...G.b, aim, club: CLUBS[k], power: pw, lie: lieInfo(G.kind, CLUBS[k], C()) }), sf = e.st === 'rest' ? W.surface(e.x, e.z) : 'x';
    const v = dist(e, W.pin) + { fairway: 0, fringe: 0, green: 0, semi: 5, path: 10, ice: 60, rough: 14, sand: 40, deep: 45, rock: 90, x: 400 }[sf] + Math.abs(o) * .3 + (1 - lieInfo(G.kind, CLUBS[k], C()).zone) * 45; if (!best || v < best.v) best = { v, k, aim, d: dist(e, G.b) };
  }
  G.club = best.k; G.aim = best.aim; G.reach = {}; G.tgt = G.want = Math.min(best.d, reach(best.k));
}
// ---------- choosing a distance ----------
const able = () => [...Array(12).keys()].filter(i => i || G.r.tee);
function reach(i) { // how far a full swing finishes from here, bounce and roll included
  const k = G.shot + i; if (G.reach[k]) return G.reach[k]; const c = CLUBS[i], lie = lieInfo(G.kind, c, C()), flat = flatOf(i), e = simulate(W, G.guess, { ...G.b, aim: G.aim, club: c, power: 1, lie, shot: G.shot }), d = total(e);
  let r = d < flat * .65 ? flat * 1.03 : d; for (let j = i + 1; j < 12; j++) { const f = flatOf(j); if (f < flat * .99) { r = Math.max(r, reach(j) * flat / f * .96); break; } } // a bank in the way doesn't make a longer club shorter
  return G.reach[k] = r;
}
const flatOf = i => CLUBS[i].carry / YD * SHOTS[G.shot].carry * lieInfo(G.kind, CLUBS[i], C()).dist;
const total = e => e.st === 'rest' ? dist(e, G.b) : e.st === 'holed' ? G.pd : e.carry ? dist(e.carry, G.b) * 1.04 : dist(e, G.b);
const least = i => CLUBS[i].putt ? .3 : i === 11 || G.shot === 'chip' ? 2 : reach(i) * (CLUBS[i].wedge ? .5 : .7);
function reaching(t) { const L = able(), ok = L.filter(i => reach(i) >= t * .998); return ok.length ? ok.reduce((a, b) => reach(b) < reach(a) ? b : a) : L.reduce((a, b) => reach(b) > reach(a) ? b : a); }
function setTarget(t) { // past either end of a club's range, the right club takes over
  if (club().putt) G.tgt = clamp(t, .3, 75);
  else { if (t > reach(G.club) * 1.002 || t < least(G.club)) { const i = reaching(t); if (i !== G.club) { G.club = i; markClub(); toast('', CLUBS[i].name, 700); Sound.tick(); } } G.tgt = clamp(t, 2, reach(G.club)); }
  G.want = G.tgt;
}
function nudge(d) { // one press of + or -
  if (G.st !== 'aim' || P) return; if (club().putt) setTarget((Math.round(G.tgt * FT) + d) / FT); else { const y = G.tgt * YD, st = y + d * .01 > 100 ? 5 : y > 30 ? 2 : 1, q = d > 0 ? Math.floor(y / st + .02) + 1 : Math.ceil(y / st - .02) - 1; setTarget(q * st / YD); }
  buzz(4); G.aimDirty = true;
}
function solve() { // power that makes the ball finish at the chosen distance
  let p = clamp(G.tgt / reach(G.club), .03, 1), best = null;
  for (let i = 0; i < 8; i++) { const d = total(simulate(W, G.guess, shotSpec(p))), er = Math.abs(d - G.tgt); if (!best || er < best.er) best = { er, p }; if (er < .4) break; p = clamp(p * Math.pow(clamp(G.tgt / Math.max(1, d), .6, 1.6), i < 3 ? 1 : .6), .03, 1); }
  return best.p;
}
// Thumb travel to swing size: 1 is the line on the pad. Close counts as exact, and going past it costs less than it looks.
const LINE = .78, swingOf = pull => { const k = SKILL[G.r.skill], f = pull / LINE, d = f - 1; return Math.abs(d) <= k.band ? 1 : d > 0 ? 1 + (d - k.band) * k.over : Math.max(.02, f / (1 - k.band)); };
const powerOf = pull => G.need * swingOf(pull);
function shotSpec(power) { return { x: G.b.x, z: G.b.z, aim: G.aim, club: club(), power, lie: G.lie, shot: G.shot, shape: G.shape, spinY: G.spinY, range: G.range }; }
function refresh(quick) { // recompute lie, sweet spot, required power and previews after any change
  const c = club(), l = G.lie = lieInfo(G.kind, c, C()), sk = G.r.skill, n = W.normal(G.b.x, G.b.z, [0, 0, 0]), fx = Math.sin(G.aim), fz = -Math.cos(G.aim), up = Math.atan(-(n[0] * fx + n[2] * fz) / n[1]) * 57.3, sd = Math.atan(-(n[0] * -fz + n[2] * fx) / n[1]) * 57.3;
  G.zone = l.zone * G.W.grip * c.zone * (G.shot === 'lob' ? .78 : 1); G.lane = Math.max(5, SKILL[sk].lane * G.zone); G.guess = sk === 'easy' ? G.env : G.calm; if (!quick && G.aimed !== G.aim) { G.reach = {}; G.aimed = G.aim; }
  const dh = W.pin.y - G.b.y;
  if (c.putt) { G.range = Math.max(.2, G.tgt * (1 + (sk === 'tour' ? 0 : dh * G0 * 5 / 7 / greenDecel(G.env) / Math.max(.5, G.pd)))) / l.dist ** 2; G.need = 1; }
  else if (!quick) { G.tgt = Math.min(G.tgt, reach(G.club)); G.need = solve(); }
  preview(G.need); drawDist();
  const pc = v => Math.round(v * 100) + '%', bits = []; if (l.dist < .995) bits.push(pc(l.dist) + ' distance'); if (G.zone / c.zone < .985) bits.push(pc(G.zone / c.zone) + ' sweet spot');
  const sl = [], lh = G.r.players[G.r.cur].look.left; if (!c.putt) { if (Math.abs(up) > 3) sl.push(up > 0 ? 'Uphill lie flies higher.' : 'Downhill lie flies lower.'); if (Math.abs(sd) > 3) sl.push(`Ball ${sd > 0 !== !!lh ? 'above' : 'below'} feet, ${sd > 0 ? 'pulls left' : 'drifts right'}.`); }
  $('lName').textContent = c.putt ? `${G.kind === 'green' ? 'Green' : l.name}: ${(G.pd * FT).toFixed(0)} ft putt` : l.name + (bits.length ? ': ' + bits.join(', ') : ': clean lie');
  $('lText').textContent = c.putt ? (Math.abs(dh) < .02 ? 'Flat to the hole.' : `${Math.abs(dh * 39.37).toFixed(0)} in ${dh > 0 ? 'uphill' : 'downhill'}.`) + ' Arrows run downhill.' + (bits.length && G.kind !== 'green' ? ' Rough ground: ' + bits.join(', ') + '.' : '') : [l.tip, l.spin < .7 ? 'Little spin.' : '', ...sl].filter(Boolean).join(' ').trim() || (G.W.grip < 1 ? `${G.W.name} is shrinking the sweet spot.` : `${c.name}: ${yds(least(G.club))} to ${yds(reach(G.club))} yards from here.`);
  $('drop').hidden = !/deep|bush|rock|sand|ice/.test(G.kind); $('shot').innerHTML = c.putt ? 'Putt' : SHOTS[G.shot].name + '<br>shot'; $('shot').disabled = !!c.putt; $('spin').style.opacity = c.putt ? .35 : 1;
  $('dot').style.transform = `translate(${G.shape * 21}px,${-G.spinY * -21}px)`; $('spinT').textContent = Math.abs(G.shape) + Math.abs(G.spinY) < .12 ? 'Spin' : Math.abs(G.shape) > Math.abs(G.spinY) ? (G.shape > 0 !== !!lh ? 'Fade' : 'Draw') : G.spinY > 0 ? 'Backspin' : 'Topspin';
  view.setGolfer(G.b.x, G.b.y, G.b.z, G.aim, c); view.showSlope(!!c.putt, G.b.x, G.b.z); board(); drawPad(); drawMap();
}
function preview(p) {
  const sk = G.r.skill, c = club(), tr = []; if (c.putt) { const e = simulate(W, G.env, shotSpec(p), false, tr); G.arc = sk === 'tour' ? null : (sk === 'club' ? tr.slice(0, Math.max(4, tr.length * .45 | 0)) : tr).map(a => [a[0], a[1] + .05, a[2]]); G.land = e; view.ring.visible = false; return; }
  const e = simulate(W, G.guess, shotSpec(p), false, tr); G.land = e; G.arc = sk === 'tour' ? null : tr.map(a => [a[0], a[1] + .06, a[2]]); view.ring.position.set(e.x, Math.max(e.y, W.height(e.x, e.z)) + .15, e.z); view.ring.visible = true; view.ring.scale.setScalar(clamp(dist(e, G.b) * .018, .6, 4));
}
const toPar = p => sum(p.scores.map((s, i) => s - C().holes[G.r.start + i].par));
function board() {
  $('bWho').hidden = !many(); if (many()) $('bWho').innerHTML = `<i style="background:${hexc(LOOK.ball[G.r.players[G.r.cur].look.ball])}"></i>${esc(who())}`;
  const h = W.hole, d = dist(G.b, W.pin), dh = W.pin.y - G.b.y, tot = toPar(G.r.players[G.r.cur]);
  $('bPar').textContent = `Par ${h.par}, shot ${G.r.strokes + 1}, ${rel(tot)}`; $('bDist').innerHTML = d < 30 ? `${(d * FT).toFixed(0)} <small>ft</small>` : `${yds(d)} <small>yd</small>`; $('bElev').textContent = d < 30 || Math.abs(dh) < 1.5 ? '' : `${Math.abs(yds(dh))} yd ${dh > 0 ? 'up' : 'down'}`; $('bElev').hidden = !$('bElev').textContent;
}
function drawDist() {
  const c = club(), e = G.land, f = v => c.putt ? Math.round(v * FT) : yds(v); $('dVal').textContent = f(G.tgt) + (c.putt ? ' ft' : ' yd'); let t;
  if (c.putt) t = Math.abs(G.tgt - G.pd) < .4 ? 'to the hole' : `${Math.abs(f(G.tgt - G.pd))} ft ${G.tgt > G.pd ? 'past' : 'short of'} the hole`;
  else { const cy = e.carry ? dist(e.carry, G.b) : 0, r = yds(total(e)) - yds(cy), sf = e.st === 'rest' && W.surface(e.x, e.z), bad = { water: 'finds water', lava: 'finds lava', chasm: 'falls in the gorge', ob: 'goes out of bounds' }[e.st] || (sf === 'sand' ? 'finds sand' : sf === 'deep' ? 'finds ' + C().deepName.toLowerCase() : ''); t = G.r.skill === 'tour' ? 'planned finish' : (cy ? `flies ${yds(cy)}, ` : '') + (bad || Math.abs(total(e) - G.tgt) * YD > 5 && `stops at ${yds(total(e))}` || (r >= 0 ? `rolls ${r}` : `spins back ${-r}`)); }
  $('dSub').textContent = t; $('dist').classList.toggle('pin', Math.abs(G.tgt - G.pd) < .6);
}
function markClub() { [...$('clubs').children].forEach((b, k) => b.setAttribute('aria-pressed', k === G.club)); const b = $('clubs').children[G.club]; if (b) $('clubs').scrollTo({ left: b.offsetLeft - $('clubs').clientWidth / 2 + 29 - $('clubs').offsetLeft, behavior: calmMotion ? 'auto' : 'smooth' }); }
function drawClubs(scroll) {
  $('clubs').innerHTML = CLUBS.map((c, i) => { return `<button data-i="${i}" aria-pressed="${i === G.club}" aria-label="${c.name}"><b>${c.id}</b>${c.putt ? 'Putter' : yds(reach(i)) + ' yd'}</button>`; }).join('');
  if (scroll) { const b = $('clubs').children[G.club]; $('clubs').scrollLeft = b.offsetLeft - $('clubs').clientWidth / 2 + 29 - $('clubs').offsetLeft; }
}
// ---------- cameras ----------
const v1 = () => new THREE.Vector3();
function placeCam(k) {
  const b = G.b, fx = Math.sin(G.aim), fz = -Math.cos(G.aim), p = v1(), l = v1(), putt = club().putt, land = innerWidth > innerHeight;
  if (G.scout && !putt) { const e = G.land, d = Math.max(26, dist(e, b) * .2); p.set(e.x - fx * d, Math.max(e.y, W.height(e.x, e.z)) + d * .95, e.z - fz * d); l.set(e.x, e.y, e.z); }
  else if (G.scout) { const m = Math.max(4, G.pd * .75); p.set((b.x + W.pin.x) / 2 - fx * m * .55, b.y + m * 1.5, (b.z + W.pin.z) / 2 - fz * m * .55); l.set((b.x + W.pin.x) / 2, W.pin.y, (b.z + W.pin.z) / 2); }
  else if (putt) { const back = 4.2 + Math.min(2, G.pd * .09), f = Math.min(8, G.pd * .6); p.set(b.x - fx * back, b.y + 1.95 + Math.min(.8, G.pd * .03), b.z - fz * back); l.set(b.x + fx * f, lerp(b.y, W.pin.y, .4) + .1, b.z + fz * f); }
  else { const back = land ? 5.4 : 5.9; p.set(b.x - fx * back - fz * -.12, b.y + 2.35, b.z - fz * back + fx * .12); const ahead = 16; l.set(b.x + fx * ahead, b.y + .7 + clamp((W.at(W.length).y - b.y) * .06, -.7, 1.2), b.z + fz * ahead); }
  view.aimAt(p, l, k);
}
function flightCam(dt) {
  const b = G.fb, sp = Math.hypot(b.vx, b.vz), v = view, p = v1(), l = v1(b.x, b.y, b.z); l.set(b.x, b.y, b.z); if (G.ft < .55 && !b.putt) { v.look.lerp(l, 1 - Math.exp(-dt * 5)); return; }
  if (b.putt) { const d = Math.max(2.4, Math.min(5, dist(b, W.pin) * .6 + 2)), a = Math.atan2(W.pin.x - G.b.x, G.b.z - W.pin.z); p.set(b.x - Math.sin(a) * d, b.y + 1.5, b.z + Math.cos(a) * d); v.aimAt(p, l, 1 - Math.exp(-dt * 2.6)); return; }
  if (sp > 1) G.hd = Math.atan2(b.vx, -b.vz); const near = b.bounces ? 1 : 0, d = near ? 8 : 15, h = near ? 3.2 : 6; p.set(b.x - Math.sin(G.hd) * d, b.y + h, b.z + Math.cos(G.hd) * d);
  if (!/fly|roll|rest|holed/.test(b.st)) { v.look.lerp(l, 1 - Math.exp(-dt * 4)); return; }
  G.ck = lerp(G.ck, 1, dt * 1.4); v.aimAt(p, l, 1 - Math.exp(-dt * (1 + G.ck * 3)));
}
// ---------- the shot ----------
function strike(power, err) {
  const sw = power / G.need, df = G.tgt * (sw - 1); G.len = Math.abs(sw - 1) < .004 ? '' : club().putt ? '' : `${Math.max(1, Math.abs(yds(df)))} yd ${df > 0 ? 'long' : 'short'}`;
  G.prev = { p: G.r.cur, ball: [...G.r.ball], tee: G.r.tee, strokes: G.r.strokes, wind: G.r.wind, wdir: G.r.wdir, wx: G.r.wx };
  G.spec = { ...shotSpec(power), err }; G.st = 'swing'; G.t = 0; if (!club().putt) Sound.swish(Math.min(1, power)); G.back = Math.min(1.1, club().putt ? power * .22 + .08 : Math.max(.3, power)) * 2.4; $('deck').classList.add('off'); $('side').classList.add('wide'); $('tag').hidden = true; view.arc.visible = view.ring.visible = false; view.showSlope(false); G.scout && (G.scout = false, placeCam(1)); scoutLabel();
}
function impact() {
  const s = G.spec, e = Math.abs(s.err); G.r.strokes++; G.fb = launchBall(W, G.env, s); G.st = 'flight'; G.ft = 0; G.acc = 0; G.hd = G.aim; G.ck = 0; G.safe = [G.b.x, G.b.z]; view.trailPts = []; view.shiftTo = view.shiftXTo = 0; Sound.hit(s.club, e < .33); buzz(e < .33 ? 18 : [10, 30, 10]);
  if (s.lie.kind === 'sand') view.splash(G.b.x, G.b.y, G.b.z, C().look.sandC, .8); $('fly').hidden = false; $('fDist').textContent = '0';
  if (!s.club.putt) { const side = s.err > 0 ? 'right' : 'left'; toast(e < .33 ? G.len ? 'Clean' : 'Pure' : e < 1 ? 'Solid' : e < 2 ? 'Off centre' : 'Mishit', [e < .33 ? '' : e < 1 ? `a touch ${side}` : e < 2 ? `drifting ${side}, losing distance` : `way ${side}`, G.len && 'swing ' + G.len].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase()) || 'Right on your number', 1300); }
}
function hook(k, a, b) { if (k === 'land') { Sound.land(a, b); if (a === 'sand' && b > 3) view.splash(G.fb.x, G.fb.y, G.fb.z, C().look.sandC, .5); if (G.fb.bounces === 0 && !/^(green|sand)$/.test(a)) view.dress(G.fb.x, G.fb.z); } else if (k === 'lip') { toast('Lipped out'); Sound.pin(); } else Sound[k] && Sound[k](); }
function flight(dt) {
  G.ft += dt; const b = G.fb, spd = G.fast ? 3 : 1, g = 1 + Math.sin(view.t * 1.7) * G.W.gust * .5 + Math.sin(view.t * .6 + 1) * G.W.gust * .5, env = { ...G.env, wx: G.env.wx * g, wz: G.env.wz * g }; G.acc += dt * spd;
  while (G.acc > 0 && (b.st === 'fly' || b.st === 'roll')) { const h = b.st === 'fly' ? 1 / 100 : 1 / 200; step(b, h, W, env, hook); G.acc -= h; if (!W.overHazard(b.x, b.z) && W.inside(b.x, b.z)) G.safe = [b.x, b.z]; }
  view.ball.position.set(b.x, b.y + .036, b.z); view.trailPts.push([b.x, b.y + .04, b.z]); if (!b.putt) view.drawRibbon(view.trail, view.trailPts, .055); else view.trail.visible = false;
  const d = dist(b, G.b); $('fDist').textContent = b.putt ? (d * FT).toFixed(0) + ' ft' : yds(d) + ' yd'; flightCam(dt); G.b2 = b;
  if (b.st !== 'fly' && b.st !== 'roll') { G.st = 'settle'; G.settle = 0; ended(b); }
}
const SCORE = { '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Double bogey', 3: 'Triple bogey' };
function ended(b) {
  const r = G.r, h = W.hole; r.tee = false; G.next = 1.2;
  const pen = (t, s) => { r.strokes++; toast(t, s, 2400); G.next = 2.3; buzz([40, 60, 40]); };
  if (b.st === 'holed') { view.ball.visible = false; Sound.cup(); const d = r.strokes - h.par; Sound.cheer(d < 0 ? 3 : d === 0 ? 2 : 1); buzz([20, 40, 20, 40, 60]); toast(r.strokes === 1 ? 'Hole in one' : SCORE[d] || rel(d), h.name + ' in ' + r.strokes, 2400); G.next = 2.5; r.done = r.strokes; return; }
  if (b.st === 'ob') { pen('Out of bounds', '+1, play again from the same spot'); r.tee = G.prev.tee; }
  else if (b.st !== 'rest') {
    const t = { water: ['Splash', 'Water hazard: +1 and a drop'], lava: ['Vaporised', 'Lava: +1 and a new ball'], chasm: ['Into the gorge', '+1 and a drop at the rim'] }[b.st]; pen(...t); view.ball.visible = false;
    b.st === 'water' ? (Sound.splash(), view.splash(b.x, b.y, b.z, 0xe8f6fa, 1.1)) : b.st === 'lava' ? (Sound.sizzle(), view.splash(b.x, b.y, b.z, 0xff7a1e, 1.3)) : Sound.fall();
    const d = W.dropSpot(...G.safe); r.ball = [d.x, d.z];
  } else { r.ball = [b.x, b.z]; const k = W.bushAt(b.x, b.z) ? 'bush' : W.surface(b.x, b.z); if (/deep|sand|bush|rock|ice/.test(k)) toast(lieInfo(k, club(), C()).name, 'That will cost you'); else if (k === 'green' && !b.putt) toast('On the green', (dist(b, W.pin) * FT).toFixed(0) + ' ft left'); }
  if (r.strokes >= h.par + 6) { toast('Picked up', 'Moving on after ' + (h.par + 6), 2200); G.next = 2.3; r.done = h.par + 6; }
}
function afterShot() {
  view.ball.visible = true; const r = G.r, q = Math.random, was = r.cur, putted = club().putt; if (r.done) r.scores[r.hole - r.start] = r.done;
  const live = r.order.filter(i => !r.players[i].done); if (!live.length) return holeDone();
  // tee shots in order of honour, then whoever is farthest away; a player who is putting finishes the hole
  const away = i => Math.hypot(r.players[i].ball[0] - W.pin.x, r.players[i].ball[1] - W.pin.z), tee = live.find(i => r.players[i].tee); if (r.done || !putted) r.cur = tee ?? live.reduce((a, b) => away(b) > away(a) ? b : a);
  r.wdir += (q() - .5) * .35; r.wind = clamp(r.wind * (.88 + q() * .24), G.W.wind[0] * .8, G.W.wind[1] * 1.1); let turned = false;
  if (r.fore !== 'calm' && q() < .1 / r.players.length) { const o = r.wx; rollWeather(r.hole, 1 + Math.floor(q() * 99)); turned = r.wx !== o; } applyWeather(); beginAim(); if (turned) toast('Weather turning', G.W.name + '. ' + G.W.note, 2600); if (r.cur !== was) pass();
}
function pass() { const r = G.r; Sound.turn(); sheet(`<div class="turn">${face(r.players[r.cur].look)}<div><h2>${esc(who())} to play</h2><p class="m">${r.tee ? 'On the tee' : `${lieInfo(G.kind, club(), C()).name}, shot ${r.strokes + 1}, ${G.pd < 30 ? (G.pd * FT).toFixed(0) + ' ft' : yds(G.pd) + ' yd'} to go`}</p></div></div><button class="go" data-a="close">Ready</button>`); }
function mulligan() { const p = G.prev, r = G.r; if (!p || G.st !== 'aim' || !r.players[p.p].mull) return; r.cur = p.p; Object.assign(r, { ball: p.ball, tee: p.tee, strokes: p.strokes, wind: p.wind, wdir: p.wdir, wx: p.wx, done: 0 }); r.scores.length = r.hole - r.start; r.mull--; G.prev = null; applyWeather(); beginAim(); toast('Mulligan', (many() ? who() + ', ' : '') + r.mull + ' left'); }
// ---------- scoring ----------
function skins(r) { // outright low score takes the hole; ties carry over in skins, are halved in match play
  const won = r.players.map(() => 0), played = Math.min(...r.players.map(p => p.scores.length)); let pot = 1;
  for (let i = 0; i < played; i++) { const v = r.players.map(p => p.scores[i]), m = Math.min(...v); if (v.filter(x => x === m).length === 1) { won[v.indexOf(m)] += pot; pot = 1; } else if (r.game === 'skins') pot++; }
  return { won, pot, played };
}
function ranking(r) { const { won } = skins(r), v = r.players.map((p, i) => r.game === 'stroke' ? toPar(p) : -won[i]), m = Math.min(...v); return { v, lead: r.players.map((p, i) => i).filter(i => v[i] === m), gap: [...v].sort((a, b) => a - b)[1] - m }; }
function standing(final) {
  const r = G.r, { won, pot, played } = skins(r), { lead, gap } = ranking(r), nm = i => nameOf(r.players[i], i), names = lead.map(nm).join(' and '), left = r.n - played;
  if (r.game === 'match') return !gap ? (final ? 'All square. Nobody buys lunch.' : 'All square') : final && left ? `${names} wins ${gap} and ${left}` : `${names} ${final ? 'wins' : 'is'} ${gap} up`;
  const list = r.players.map((p, i) => `${nm(i)} ${won[i]}`).join(', ');
  if (r.game === 'skins') return final ? !Math.max(...won) ? 'No skins won' : lead.length > 1 ? `${names} share the skins` : `${names} wins, ${won[lead[0]]} skin${won[lead[0]] > 1 ? 's' : ''}` : 'Skins: ' + list + (pot > 1 ? `. Next hole is worth ${pot}` : '');
  return lead.length > 1 ? `${names} ${final ? 'finish level' : 'are level'}` : `${names} ${final ? 'wins' : 'leads'} by ${gap}`;
}
function card(full) {
  const r = G.r, all = holesOf(r), at = r.hole - r.start, nines = r.n <= 9 ? [0] : full ? [0, 9] : [at < 9 ? 0 : 9];
  return nines.map(o => { const hs = all.slice(o, o + 9), tail = r.n > 9, row = (lab, f, tot, all, cls = '') => `<tr class="${cls}"><td>${lab}</td>${hs.map((h, i) => f(h, i + o)).join('')}<td>${tot}</td>${tail ? `<td>${all}</td>` : ''}</tr>`;
    return `<table><tr><th>Hole</th>${hs.map((h, i) => `<th>${r.start + o + i + 1}</th>`).join('')}<th>${tail ? o ? 'In' : 'Out' : 'All'}</th>${tail ? '<th>All</th>' : ''}</tr>` + row('Par', h => `<td>${h.par}</td>`, sum(hs.map(h => h.par)), sum(all.map(h => h.par)), 'm') + r.players.map((p, i) => row(esc(many() ? nameOf(p, i) : nameOf(p, i) === 'Player 1' ? 'You' : nameOf(p, i)), (h, k) => `<td class="${p.scores[k] < h.par ? 'u' : ''}">${p.scores[k] ?? ''}</td>`, sum(p.scores.slice(o, o + 9)) || '', sum(p.scores) || '')).join('') + '</table>'; }).join('');
}
function sheet(html) { $('sheetC').innerHTML = html; $('sheet').hidden = false; }
function holeDone() {
  const r = G.r, k = r.hole - r.start, h = W.hole, m = many(), rk = m && ranking(r), over = r.hole + 1 >= r.start + r.n || r.game === 'match' && rk.gap > r.n - k - 1; G.st = 'card'; view.setOthers([]);
  const say = s => s === 1 ? 'Hole in one' : SCORE[s - h.par] || rel(s - h.par);
  if (!over) {
    r.next = r.hole + 1; store.set('save', { ...r }); const nx = C().holes[r.next], v = r.players.map(p => p.scores[k]), lo = Math.min(...v), w = v.filter(x => x === lo).length === 1 ? v.indexOf(lo) : -1;
    sheet(`<h2>${m ? w < 0 ? `${h.name} is shared` : `${esc(nameOf(r.players[w], w))} wins ${h.name}` : `${say(v[0])} at ${h.name}`}</h2>${m ? `<p>${esc(standing())}</p>` : ''}${card()}<p class="m">Next: ${nx.name}, par ${nx.par}</p><button class="go" data-a="next">${r.next === 9 && r.start === 0 ? 'On to the back nine' : 'Next hole'}</button>`); return;
  }
  store.set('save', null); const p = r.players[0], tot = sum(p.scores), par = sum(holesOf(r).slice(0, p.scores.length).map(h => h.par)), full = p.scores.length === r.n, best = store.get('best', {}), key = bestKey(C(), r.n === 18 ? '18' : r.n === 9 ? r.start ? 'b' : 'f' : r.n, p.skill), nb = full && (!best[key] || tot < best[key]); if (nb) { best[key] = tot; store.set('best', best); }
  Sound.cheer(3); const note = nb ? `<p>${esc(nameOf(p, 0))}’s best round here at ${SKILL[p.skill].name} level.</p>` : best[key] ? `<p class="m">${esc(nameOf(p, 0))}’s best here is ${best[key]}.</p>` : '';
  sheet(`${m ? `<div class="turn">${rk.lead.map(i => face(r.players[i].look)).join('')}<div><h2>${esc(standing(true))}</h2><p class="m">${C().name}. Strokes: ${r.players.map((p, i) => `${esc(nameOf(p, i))} ${sum(p.scores)}`).join(', ')}</p></div></div>` : `<div><span class="big">${tot}</span> <h2 style="display:inline">${rel(tot - par)} at ${C().name}</h2></div>`}${note}${card(true)}<div class="two"><button class="go" data-a="again">Play again</button><button class="alt" data-a="home">Main menu</button></div>`);
}
function menu() {
  if (G.st !== 'aim') return; const r = G.r, pv = G.prev && r.players[G.prev.p], started = many() && r.players[0].scores.length;
  sheet(`<h2>${C().name}, hole ${r.hole + 1}</h2>${started ? `<p>${esc(standing())}</p>` : ''}${card()}<p>${W.hole.note}</p><p><b>${G.W.name}.</b> ${G.W.note}</p><button class="go" data-a="close">Back to the shot</button><div class="two">${pv && pv.mull ? `<button class="alt" data-a="mull">Mulligan${many() ? ' for ' + esc(nameOf(pv, G.prev.p)) : ''} (${pv.mull} left)</button>` : ''}<button class="alt" data-a="help">How to play</button><button class="alt" data-a="sound">Sound: ${Sound.on ? 'on' : 'off'}</button><button class="alt" data-a="home">Quit to menu</button></div>`);
}
function help() { sheet(`<h2>How to play</h2><p><b>Set the distance.</b> The number under the clubs is where the ball will finish, bounce and roll included. Tap − and +, or slide it. Go past what a club can do and the next one takes over. Tap the number to go back to the pin.</p><p><b>Swing.</b> Pull down on the turf to the yellow line, then swipe up through the ball. Short of the line comes up short, past it goes long. Stay in the pale lane to hit it straight.</p><p><b>Lies.</b> Rough, sand and scrub cut your distance and narrow the lane. Lofted clubs suffer least.</p><p><b>Aim.</b> Drag across the course, or use the Aim buttons.</p><p><b>Shot types.</b> Tap Normal shot to change: Punch stays under the wind, Lob stops quickly, Chip runs along the ground. Drag the red dot for backspin, topspin, draw or fade.</p><p><b>Change your mind?</b> Ease your thumb back up slowly and nothing happens.</p><p><b>Friends.</b> The farthest from the hole plays next, and once you are putting you finish the hole.</p><button class="go" data-a="close">Got it</button>`); }

// ---------- swing pad ----------
const pad = $('pad'), px = pad.getContext('2d'); let P = null;
function padSize() { const r = pad.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); pad.width = r.width * d; pad.height = r.height * d; G.pw = r.width; G.ph = r.height; G.pdpr = d; }
const padGeo = () => ({ by: 30, len: (G.ph - 30 - 16) / 1.1 });
function drawPad() {
  if (!G.ph || Math.abs(pad.getBoundingClientRect().height - G.ph) > 1 || Math.abs(pad.offsetWidth - G.pw) > 1) padSize(); if (!G.ph) return;
  const L = C().look, hex = c => '#' + c.toString(16).padStart(6, '0'), k = G.kind, [a, b] = k === 'sand' ? [L.sandC, L.sandC] : k === 'green' ? L.green : /deep|bush/.test(k) ? L.deep : k === 'rough' ? L.rough : k === 'ice' ? [0x9cc8d8, 0xc8e4ec] : k === 'rock' ? L.rock : L.fair, w = G.pw, h = G.ph, { by, len } = padGeo(), cx = P ? P.x0 : w / 2;
  px.setTransform(G.pdpr, 0, 0, G.pdpr, 0, 0); px.fillStyle = hex(a); px.fillRect(0, 0, w, h); px.fillStyle = 'rgba(0,0,0,.13)'; for (let i = 0; i < 240; i++) { const x = hash2(i, 3) * w, y = hash2(i, 8) * h; px.fillRect(x, y, 1.4, k === 'sand' ? 1.4 : 5); }
  px.fillStyle = 'rgba(255,255,255,.38)'; px.fillRect(cx - G.lane, 0, G.lane * 2, h); px.fillStyle = 'rgba(255,255,255,.4)'; px.fillRect(cx - G.lane * .33, 0, G.lane * .66, h);
  const pull = P ? P.pull : 0, y = by + pull * len, ly = by + LINE * len, bw = Math.max(5, SKILL[G.r.skill].band * LINE * len), un = club().putt ? 'ft' : 'yd', num = v => Math.round(v * (club().putt ? FT : YD)); px.font = '600 13px Barlow,sans-serif'; px.textBaseline = 'middle'; px.textAlign = 'left';
  px.fillStyle = 'rgba(205,38,28,.42)'; px.fillRect(0, ly + bw + 5, w, h);
  if (P) { const yy = by + LINE * .5 * (1 - SKILL[G.r.skill].band) * len; px.fillStyle = 'rgba(0,0,0,.6)'; px.fillRect(0, yy - 1, 9, 2); px.fillText(num(G.tgt * .5), 14, yy); }
  px.fillStyle = '#ffce1f'; px.fillRect(0, ly - bw, w, bw * 2); px.fillStyle = '#16191a'; px.font = '700 17px "Barlow Condensed","Arial Narrow",sans-serif'; if (bw < 9) { px.fillStyle = '#ffce1f'; px.fillRect(0, ly - 10, 52, 20); px.fillStyle = '#16191a'; } px.fillText(num(G.tgt) + ' ' + un, 7, ly + .5);
  if (P) { px.strokeStyle = 'rgba(22,25,26,.55)'; px.lineWidth = 3; px.beginPath(); P.h.forEach((s, i) => i ? px.lineTo(s.x, s.y) : px.moveTo(s.x, s.y)); px.stroke(); px.fillStyle = swingOf(pull) > 1 ? '#cd261c' : '#16191a'; px.beginPath(); px.arc(clamp(P.x, 10, w - 10), y, 15, 0, 7); px.fill(); }
  px.fillStyle = 'rgba(0,0,0,.3)'; px.beginPath(); px.arc(cx + 2, by + 3, 12, 0, 7); px.fill(); px.fillStyle = '#fff'; px.beginPath(); px.arc(cx, by, 12, 0, 7); px.fill();
  if (P && pull > .03) { const t = num(G.tgt * swingOf(pull)) + ' ' + un, right = cx < w / 2 + 2; px.font = '700 30px "Barlow Condensed","Arial Narrow",sans-serif'; px.textAlign = 'center'; const tx = w * .5, ty = by > 40 ? 20 : clamp(y - 38, 20, h); px.lineWidth = 5; px.strokeStyle = '#fff'; px.lineJoin = 'round'; px.strokeText(t, tx, ty); px.fillStyle = '#16191a'; px.fillText(t, tx, ty); }
  if (!P) { px.fillStyle = '#16191a'; px.strokeStyle = 'rgba(255,255,255,.75)'; px.lineWidth = 4; px.lineJoin = 'round'; px.textAlign = 'center'; px.font = '600 14px Barlow,sans-serif'; [['Pull to the', .4], ['line, swipe up', .53]].forEach(([t, q]) => { px.strokeText(t, w / 2, h * q); px.fillText(t, w / 2, h * q); }); }
}
const local = e => { const r = pad.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp || performance.now() }; };
pad.addEventListener('pointerdown', e => {
  Sound.start(); if (G.st !== 'aim' || P) return; if (G.settleAim > 0 || G.aimDirty) { G.settleAim = 0; G.aimDirty = false; refresh(); } e.preventDefault(); try { pad.setPointerCapture(e.pointerId); } catch (x) { }
  const s = local(e), { by } = padGeo(); P = { id: e.pointerId, x0: clamp(s.x, G.pw * .25, G.pw * .75), y0: Math.min(s.y, by + 26), x: s.x, pull: 0, h: [], top: 0 }; P.x0 = s.y > by + 60 ? G.pw / 2 : P.x0; padMove(s);
});
function padMove(s) {
  const { by, len } = padGeo(), raw = (s.y - P.y0) / len, before = P.pull; P.x = s.x; P.pull = clamp(raw, 0, 1.1); P.h.push({ x: s.x, y: by + P.pull * len, raw, t: s.t }); while (P.h.length > 1 && s.t - P.h[1].t > 120) P.h.shift();
  const hi = Math.max(...P.h.map(q => q.raw)); if (raw >= P.top || (hi - raw) / .12 < .5) P.top = Math.max(hi, raw); // the swipe counts from where the thumb last rested
  const edge = LINE * (1 - SKILL[G.r.skill].band); if ((before - edge) * (P.pull - edge) < 0) { buzz(8); Sound.tick(); }
  if (raw <= .02 && P.top > .1 && before > 0) { // thumb has come back up through the ball
    const p = powerOf(clamp(P.top, 0, 1.1)), prev = P.h[P.h.length - 2] || s, f = prev.raw === raw ? 1 : clamp(prev.raw / (prev.raw - raw)), cross = lerp(prev.x, s.x, f), over = p > 1 ? 1 - (p - 1) * 4 : 1, err = (cross - P.x0) / (G.lane * over);
    P = null; G.pull = 0; drawPad(); strike(p, clamp(err, -6, 6)); return;
  }
  G.dirty = true;
}
pad.addEventListener('pointermove', e => { if (!P || e.pointerId !== P.id) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; if (l.length > 1) l.forEach(q => { if (P) padMove(local(q)); }); else padMove(local(e)); });
const padEnd = e => { if (P && e.pointerId === P.id) { P = null; preview(G.need); view.pose(0); drawPad(); } }; pad.addEventListener('pointerup', padEnd); pad.addEventListener('pointercancel', padEnd);

// ---------- aiming, spin and buttons ----------
const gl = $('gl'); let D = null;
gl.addEventListener('pointerdown', e => { Sound.start(); if (G.st === 'intro' && G.t > .4) { beginAim(); if (many()) pass(); return; } if (G.st === 'flight') G.fast = true; if (G.st === 'aim' && !D) { D = { id: e.pointerId, x: e.clientX }; try { gl.setPointerCapture(e.pointerId); } catch (x) { } } });
gl.addEventListener('pointermove', e => { if (!D || e.pointerId !== D.id || G.st !== 'aim') return; G.aim += rad((e.clientX - D.x) * (club().putt ? .035 : .1)); D.x = e.clientX; G.aimDirty = true; });
const glEnd = () => { D = null; G.fast = false; }; gl.addEventListener('pointerup', glEnd); gl.addEventListener('pointercancel', glEnd);
function hold(id, s) { let t; const go = () => { if (G.st === 'aim') { G.aim += s * rad(club().putt ? .2 : .6); G.aimDirty = true; } }, b = $(id); b.addEventListener('pointerdown', () => { go(); t = setTimeout(() => t = setInterval(go, 45), 280); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, () => { clearTimeout(t); clearInterval(t); }); }
hold('nl', -1); hold('nr', 1);
const spin = e => { if (G.st !== 'aim' || club().putt) return; const r = $('ball').getBoundingClientRect(); let x = (e.clientX - r.left - r.width / 2) / 24, y = (e.clientY - r.top - r.height / 2) / 24; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } if (m < .22) x = y = 0; G.shape = x; G.spinY = y; G.aimDirty = true; };
let S = false; $('spin').addEventListener('pointerdown', e => { S = true; try { $('spin').setPointerCapture(e.pointerId); } catch (x) { } spin(e); }); $('spin').addEventListener('pointermove', e => S && spin(e)); for (const k of ['pointerup', 'pointercancel']) $('spin').addEventListener(k, () => S = false);
function pick(i) { if (G.st !== 'aim' || i === G.club) return; G.club = i; if (club().putt) { G.shot = 'normal'; G.shape = G.spinY = 0; } fitClub(); Sound.tick(); markClub(); refresh(); }
function fitClub() { G.tgt = G.want = club().putt ? G.pd + .3 : clamp(G.pd, least(G.club), reach(G.club)); }
$('clubs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); });
$('shot').addEventListener('click', () => { if (G.st !== 'aim') return; const k = Object.keys(SHOTS); G.shot = k[(k.indexOf(G.shot) + 1) % k.length]; Sound.tick(); G.shot === 'chip' ? fitClub() : setTarget(G.shot === 'normal' ? G.pd : G.want); refresh(); drawClubs(); });
function press(id, f) { let t; const b = $(id), stop = () => { clearTimeout(t); clearInterval(t); }; b.addEventListener('pointerdown', () => { Sound.start(); f(); t = setTimeout(() => t = setInterval(f, 90), 320); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, stop); b.addEventListener('click', e => { if (e.detail === 0) f(); }); }
press('dn', () => nudge(-1)); press('up', () => nudge(1));
let dial = null; $('dMid').addEventListener('pointerdown', e => { if (G.st !== 'aim') return; dial = { x: e.clientX, t: G.tgt, m: 0 }; try { $('dMid').setPointerCapture(e.pointerId); } catch (x) { } });
$('dMid').addEventListener('pointermove', e => { if (!dial || G.st !== 'aim') return; const dx = e.clientX - dial.x; if (Math.abs(dx) > 5) dial.m = 1; if (dial.m) { setTarget(club().putt ? dial.t + dx * .12 / FT * 2 : dial.t + dx * (dial.t * YD < 40 ? .15 : .5) / YD); G.aimDirty = true; } });
for (const k of ['pointerup', 'pointercancel']) $('dMid').addEventListener(k, () => { if (dial && !dial.m && k === 'pointerup' && G.st === 'aim') { if (club().putt) setTarget(G.pd + .3); else { G.club = reaching(G.pd); markClub(); setTarget(G.pd); } Sound.tick(); G.aimDirty = true; } dial = null; });
const scoutLabel = () => $('scoutT').textContent = G.scout ? 'Back' : 'Scout', scout = () => { if (G.st === 'aim') { G.scout = !G.scout; scoutLabel(); } }; $('scout').addEventListener('click', scout); $('mapBtn').addEventListener('click', scout);
$('menuBtn').addEventListener('click', menu);
$('drop').addEventListener('click', () => { if (G.st !== 'aim') return; const d = W.dropSpot(G.b.x, G.b.z, true); G.prev = { p: G.r.cur, ball: [...G.r.ball], tee: false, strokes: G.r.strokes, wind: G.r.wind, wdir: G.r.wdir, wx: G.r.wx }; G.r.strokes++; G.r.ball = [d.x, d.z]; beginAim(); toast('Unplayable', '+1 for a clean lie'); });
$('sheet').addEventListener('click', e => { const a = e.target.closest('button')?.dataset.a; if (!a) return; Sound.start(); if (a === 'close') { $('sheet').hidden = true; store.set('seen', 2); } if (a === 'next') loadHole(G.r.hole + 1); if (a === 'again') newRound(); if (a === 'home') home(); if (a === 'mull') mulligan(); if (a === 'help') help(); if (a === 'sound') { Sound.mute(Sound.on); store.set('mute', !Sound.on); menu(); } });
$('home').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || G.homeBusy) return; Sound.start(); const o = G.opt, d = b.dataset; if (d.c) { o.course = +d.c; drawHome(); homeScene(); } if (d.k) { o[d.k] = d.v; drawHome(); }
  if (d.add) { o.count++; editGolfer(o.count - 1); } if (d.p) editGolfer(+d.p); store.set('opt', o); if (b.id === 'play') newRound(); if (b.id === 'cont') resume(store.get('save'));
});
$('edit').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset, p = G.golfers[G.ed]; Sound.start(); Sound.tick(); if (d.s) p.skill = d.s; if (d.t) G.part = d.t; if (d.l === 'sex' && d.v !== p.look.sex) Object.assign(p.look, d.v === 'f' ? { style: p.look.style === 'short' ? 'pony' : p.look.style, bottom: 'skirt' } : { style: 'short', bottom: p.look.bottom === 'skirt' ? 'long' : p.look.bottom }); if (d.l) p.look[d.l] = /^(hat|sex|style|bottom)$/.test(d.l) ? d.v : d.l === 'left' ? d.v === 'true' : +d.v;
  if (d.a === 'rm') { G.golfers.push(...G.golfers.splice(G.ed, 1)); G.opt.count--; } if (d.a) return leaveEditor(); store.set('golfers', G.golfers); drawEditor();
});
$('nm').addEventListener('input', () => { G.golfers[G.ed].name = $('nm').value.slice(0, 12); store.set('golfers', G.golfers); }); $('nm').addEventListener('keydown', e => { if (e.key === 'Enter') $('nm').blur(); });
function upgrade(s) { // rounds saved by the first version had one player and no list
  if (s.players) return s; return { course: s.course, fore: s.fore, start: 0, n: s.n, game: 'stroke', seed: s.seed, hole: s.hole, next: s.ball ? undefined : s.next, wx: s.wx, wind: s.wind, wdir: s.wdir, cur: 0, order: [0], players: [{ name: G.golfers[0].name, look: G.golfers[0].look, skill: s.skill, scores: s.scores, strokes: s.strokes, ball: s.ball, tee: s.tee, mull: s.mull, done: 0 }] };
}
function resume(s) { G.r = bind({ ...upgrade(s) }); const n = G.r.next; n === undefined ? loadHole(G.r.hole, true) : loadHole(n); }

// ---------- minimap ----------
let mapImg, mapT;
function drawMapBase() {
  const c = $('map'), w = W, xs = w.path.map(p => p.x), zs = w.path.map(p => p.z), m = 26, x0 = Math.min(...xs) - m, x1 = Math.max(...xs) + m, z0 = Math.min(...zs) - m, z1 = Math.max(...zs) + 14, cw = 88 * 2, ch = (c.offsetHeight || 142) * 2, k = Math.min(cw / (x1 - x0), ch / (z1 - z0)), L = w.course.look, q = Object.fromEntries(Object.entries({ fairway: L.fair[1], fringe: L.fair[1], green: 0xb6f08c, sand: w.course.id === 'volcano' ? 0x15131a : 0xf5e3b4, ice: 0xa8dcec, rough: L.rough[0], semi: L.fair[0], path: DETAIL[w.course.id].path, deep: L.deep[0], rock: L.rock[0], water: 0x2f8fc0, lava: 0xff6a1a, chasm: 0x4a1d14 }).map(([k, v]) => [k, [v >> 16, v >> 8 & 255, v & 255]]));
  mapT = { k, ox: cw / 2 - (x0 + x1) / 2 * k, oz: ch / 2 - (z0 + z1) / 2 * k }; mapImg = document.createElement('canvas'); mapImg.width = cw; mapImg.height = ch; const x = mapImg.getContext('2d'), im = x.createImageData(cw, ch);
  for (let j = 0, i = 0; j < ch; j++) for (let a = 0; a < cw; a++, i += 4) { const X = clamp((a - mapT.ox) / k, w.x0, w.x1), Z = clamp((j - mapT.oz) / k, w.z0, w.z1), y = w.height(X, Z), h = w.field(w.fH, X, Z) < 1.5 && w.hazard(X, Math.min(y, w.sea > -10 && y < w.sea ? w.sea : y), Z), c = q[h || w.surface(X, Z)], s = h ? 1 : .82 + .4 * (w.normal(X, Z, [0, 0, 0])[0] + .4); im.data[i] = c[0] * s; im.data[i + 1] = c[1] * s; im.data[i + 2] = c[2] * s; im.data[i + 3] = (a - mapT.ox) / k < w.x0 || (a - mapT.ox) / k > w.x1 ? 0 : 255; }
  x.putImageData(im, 0, 0); c.width = cw; c.height = ch;
}
function drawMap(b = G.b) {
  const c = $('map').getContext('2d'), { k, ox, oz } = mapT, at = p => [p.x * k + ox, p.z * k + oz]; c.clearRect(0, 0, mapImg.width, mapImg.height); c.drawImage(mapImg, 0, 0); const [bx, by] = at(b), [pxx, pz] = at(W.pin);
  if (G.st === 'aim' && G.land) { const [lx, ly] = at(G.land); c.strokeStyle = '#fff'; c.lineWidth = 3; c.setLineDash([7, 5]); c.beginPath(); c.moveTo(bx, by); c.lineTo(lx, ly); c.stroke(); c.setLineDash([]); c.strokeStyle = '#ffce1f'; c.lineWidth = 4; c.beginPath(); c.arc(lx, ly, 8, 0, 7); c.stroke(); }
  c.fillStyle = '#cd261c'; c.beginPath(); c.arc(pxx, pz, 5, 0, 7); c.fill(); c.fillStyle = '#fff'; c.strokeStyle = '#16191a'; c.lineWidth = 2; c.beginPath(); c.arc(bx, by, 6, 0, 7); c.fill(); c.stroke();
}
// ---------- main loop ----------
let last = 0; const foc = new THREE.Vector3();
function update(dt) {
  G.t += dt;
  if (G.st === 'home' && !G.homeBusy) { const p = W.at(W.length * .62, 0), a = W.g.dir + Math.sin(G.t * .07) * .35 + .12, d = 120, y = Math.max(W.g.y, p.y); view.aimAt(new THREE.Vector3(W.g.x - Math.sin(a) * d, y + 25, W.g.z + Math.cos(a) * d), new THREE.Vector3(W.g.x, y + 6, W.g.z), 1); foc.set(W.g.x, W.g.y, W.g.z); }
  else if (G.st === 'dress') { const t = W.path[0], a = W.g.dir - 1.05 * (G.golfers[G.ed].look.left ? -1 : 1) + Math.sin(G.t * .5) * .35, y = W.height(t.x, t.z), s = G.golfers[G.ed].look.left ? 1 : -1, gx = t.x + Math.cos(W.g.dir) * s * .8, gz = t.z + Math.sin(W.g.dir) * s * .8, tall = innerWidth < innerHeight, top = 78, room = tall ? innerHeight - $('edit').offsetHeight - top : innerHeight - 40, d = Math.max(3.4, 1.1 * innerHeight / Math.max(90, room) / Math.tan(rad(view.cam.fov / 2))); if (tall) view.shiftTo = innerHeight / 2 - top - room / 2; view.aimAt(new THREE.Vector3(gx - Math.sin(a) * d, y + 1.5, gz + Math.cos(a) * d), new THREE.Vector3(gx, y + .92, gz), 1 - Math.exp(-dt * 7)); foc.set(t.x, y, t.z); }
  else if (G.st === 'intro') { const T = clamp(3 + W.length * .006, 3.8, 5.6), u = clamp(G.t / T), s = lerp(-14, W.length - 46, u * u * (3 - 2 * u)), p = W.at(s), l = W.at(Math.min(W.length, s + 70)), h = lerp(12, 24, Math.sin(u * 3.1)); view.aimAt(new THREE.Vector3(p.x, p.y + h, p.z), new THREE.Vector3(l.x, l.y + 2, l.z), G.t < dt * 1.5 ? 1 : 1 - Math.exp(-dt * 5)); foc.set(l.x, l.y, l.z); if (G.t > T + .5) { beginAim(); toast(G.W.name, G.W.note, 2600); store.get('seen') === 2 ? many() && pass() : help(); } }
  else if (G.st === 'aim') {
    if (G.aimDirty) { G.aimDirty = false; const far = G.solved !== G.tgt + '|' + G.club; refresh(!far); G.solved = G.tgt + '|' + G.club; G.settleAim = .16; } else if (G.settleAim > 0 && (G.settleAim -= dt) <= 0) { refresh(); drawClubs(); }
    if (G.dirty && P) { G.dirty = false; if (P.pull > .03) preview(powerOf(P.pull)); view.pose(P.pull / LINE * Math.max(.35, club().putt ? 1 : G.need) * 2.2 * (club().putt ? .22 : 1), club().putt ? 0 : undefined); drawPad(); drawMap(); }
    placeCam(1 - Math.exp(-dt * 9)); foc.set(G.b.x, G.b.y, G.b.z); if (G.scout) foc.set(G.land.x, G.land.y, G.land.z); if (G.arc) view.drawRibbon(view.arc, G.arc, club().putt ? .035 : .06, true); else view.arc.visible = false;
  }
  else if (G.st === 'swing') { const w = club().putt ? 0 : undefined, pre = .16, dn = club().putt ? .16 : .13; if (G.t < pre) view.pose(G.back * smooth(0, pre, G.t), w); else { const u = (G.t - pre) / dn; view.pose(G.back * (1 - u * u), w); if (u >= 1) { G.through = 0; impact(); } } }
  else if (G.st === 'flight') { if (G.through < 1) { G.through = Math.min(1, G.through + dt * 3.2); view.pose(-G.back * (1 - (1 - G.through) ** 2), club().putt ? 0 : undefined); } flight(dt); foc.set(G.fb.x, G.fb.y, G.fb.z); drawMap(G.fb); }
  else if (G.st === 'settle') { G.settle += dt; flightCam(dt); if (G.settle > G.next) { G.st = 'wait'; afterShot(); } }
  if (G.r && (G.life = (G.life ?? 5) - dt) < 0) { G.life = 7 + Math.random() * 14; if (!G.W?.rain) Sound.life(C().id); }
  if (G.W && G.W.bolt && G.r && !calmMotion && Math.random() < dt * .09) { view.flash = 1; Sound.thunder(); }
  if (G.r && G.W) { const d = v1(); view.cam.getWorldDirection(d); $('arrow').setAttribute('transform', `rotate(${((G.r.wdir || 0) - Math.atan2(d.x, -d.z)) * 57.3})`); }
  if (G.st === 'aim') { const v = new THREE.Vector3(W.pin.x, W.pin.y + 2.7, W.pin.z).project(view.cam), t = $('tag'), x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight; if (!$('toast').classList.contains('on') && v.z < 1 && x > 0 && x < innerWidth && y > 40 && !(club().putt && !G.scout && G.pd < 5)) { t.style.opacity = 1; t.textContent = G.pd < 30 ? (G.pd * FT).toFixed(0) + ' ft' : yds(G.pd) + ' yd'; const bd = $('board'); t.style.transform = `translate(${x}px,${x < bd.offsetWidth + 50 ? Math.max(y, bd.offsetHeight + 46) : y}px) translate(-50%,-130%)`; } else t.style.opacity = 0; }
}
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; if (document.hidden || !W || G.homeBusy || G.st === 'load' || G.st === 'boot') return; update(dt); view.frame(dt, foc); }
addEventListener('resize', () => { if (!view) return; view.resize(); if (G.st === 'aim') { frameShift(); drawPad(); } });
document.addEventListener('touchmove', e => { if (e.cancelable && !e.target.closest?.('.card,#clubs,#nm')) e.preventDefault(); }, { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (Sound.ctx) document.hidden ? Sound.ctx.suspend() : Sound.ctx.resume(); });
gl.addEventListener('webglcontextlost', e => { e.preventDefault(); sheet('<h2>The graphics stopped</h2><p>Your round is saved. Reload the page and tap Resume.</p>'); });
function boot(d) {
  try { view = new View(gl); } catch (e) { $('loadT').textContent = 'This phone or browser can’t show 3D graphics (WebGL). Try Safari or Chrome.'; return; }
  if (store.get('mute')) Sound.mute(true); requestAnimationFrame(loop); d && d.r && (d.r.players || d.r.ball) ? resume(d.r) : home();
}
self.claude?.hot?.snapshot?.(() => ({ r: save() }));
self.claude?.hot?.ready ? self.claude.hot.ready(boot) : boot(self.claude?.hot?.data);
