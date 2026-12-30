// Small maths, random and noise helpers shared by every other script.
const YD = 1.09361, FT = 3.28084, MPH = 0.44704, G0 = 9.81;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
// Smoothstep that also works when a > b (falling edge).
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const rad = d => d * Math.PI / 180;
function rng(seed) {
  let a = seed >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function hash2(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
function noise2(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return lerp(lerp(hash2(xi, yi), hash2(xi + 1, yi), u), lerp(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u), v);
}
const fbm = (x, y) => noise2(x, y) * .55 + noise2(x * 2.1 + 7, y * 2.1 + 3) * .3 + noise2(x * 4.3 + 1, y * 4.3 + 9) * .15;
// Deep-rough patchiness. The terrain shader contains the same formula, so look and lie agree.
const patch = (x, z) => Math.sin(x * .083 + 1.3) * Math.sin(z * .071) + .5 * Math.sin(x * .19 + z * .13);
