// All sound is synthesised, so there are no files to load.
const Sound = {
  ctx: null, on: true,
  start() {
    if (this.ctx) { this.ctx.state === 'suspended' && this.ctx.resume().catch(() => {}); return; }
    try {
      const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.out = C.createGain(); this.out.gain.value = this.on ? .8 : 0; this.out.connect(C.destination);
      const b = this.buf = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const loop = (type, f, q) => { const s = C.createBufferSource(), fl = C.createBiquadFilter(), g = C.createGain(); s.buffer = b; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl).connect(g).connect(this.out); s.start(); return { fl, g }; };
      this.wind = loop('bandpass', 380, .8); this.rain = loop('highpass', 2600, .4); this.set(this.amb || [0, 0]);
    } catch (e) { this.ctx = null; }
  },
  set([wind, rain]) { this.amb = [wind, rain]; if (!this.ctx) return; const t = this.ctx.currentTime; this.wind.g.gain.setTargetAtTime(Math.min(.2, wind * .011), t, .8); this.wind.fl.frequency.setTargetAtTime(280 + wind * 22, t, 1); this.rain.g.gain.setTargetAtTime(rain * .07, t, .8); },
  mute(m) { this.on = !m; if (this.out) this.out.gain.value = m ? 0 : .8; },
  noise(dur, type, f, vol, f2, delay = 0) {
    if (!this.ctx) return; const C = this.ctx, t = C.currentTime + delay, s = C.createBufferSource(), fl = C.createBiquadFilter(), g = C.createGain();
    s.buffer = this.buf; fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(fl).connect(g).connect(this.out); s.start(t, Math.random()); s.stop(t + dur);
  },
  tone(f, dur, vol, type = 'sine', delay = 0, f2) {
    if (!this.ctx) return; const C = this.ctx, t = C.currentTime + delay, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); o.connect(g).connect(this.out); o.start(t); o.stop(t + dur);
  },
  hit(club, pure) { if (club.putt) return this.tone(900, .06, .25, 'triangle'); this.noise(.09, 'bandpass', club.wood ? 1500 : 2400, .9); this.tone(club.wood ? 520 : 900, .09, .35, 'triangle', 0, 200); this.noise(.35, 'highpass', 1200, .12, 4500); if (pure) this.tone(1500, .3, .07); },
  land(s, v) { const k = Math.min(1, v / 18); s === 'sand' ? this.noise(.22, 'lowpass', 900, .5 * k + .1) : s === 'ice' ? (this.tone(2300, .12, .22 * k + .05, 'triangle', 0, 1500), this.tone(620, .3, .2 * k, 'sine', .02, 420)) : s === 'rock' ? this.tone(1700, .07, .3, 'square') : this.tone(130, .1, .5 * k, 'sine', 0, 60); },
  splash() { this.noise(.7, 'lowpass', 2200, .6, 300); this.tone(320, .25, .2, 'sine', .05, 90); },
  sizzle() { this.noise(1.3, 'highpass', 1800, .4, 5000); this.tone(70, .5, .5, 'sawtooth', 0, 40); },
  fall() { this.tone(1300, 1.3, .12, 'sine', 0, 180); this.noise(.2, 'lowpass', 400, .3, 0, 1.3); },
  cup() { [0, .07, .13, .18].forEach((d, i) => this.tone(620 - i * 60, .06, .3, 'triangle', d)); },
  cheer(k) { this.noise(1.6 + k * .5, 'bandpass', 900, .1 + k * .07, 1300, .2); [0, .12, .24].slice(0, k).forEach((d, i) => this.tone([523, 659, 784][i], .35, .12, 'triangle', .25 + d)); },
  leaf() { this.noise(.2, 'highpass', 2500, .25); }, knock() { this.tone(260, .08, .5, 'square', 0, 120); }, pin() { this.tone(2100, .4, .2); },
  // a rising or falling call with a little vibrato, for birds
  call(f, f2, dur, vol, delay = 0, type = 'sine', vib = 0) {
    if (!this.ctx) return; const C = this.ctx, t = C.currentTime + delay, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    if (vib) { const l = C.createOscillator(), a = C.createGain(); l.frequency.value = 26; a.gain.value = vib; l.connect(a).connect(o.frequency); l.start(t); l.stop(t + dur); }
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * .2); g.gain.exponentialRampToValueAtTime(.0004, t + dur); o.connect(g).connect(this.out); o.start(t); o.stop(t + dur);
  },
  // each course has its own wildlife, heard now and then between shots
  life(id) {
    const r = Math.random, v = .022 + r() * .03;
    if (id === 'links') { const n = 2 + Math.floor(r() * 3); for (let i = 0; i < n; i++) this.call(1250 + r() * 90, 820, .34, v, i * .42, 'sawtooth'); }
    else if (id === 'canyon') this.call(2500, 1500, 1.2, v * .8, 0, 'sawtooth', 40);
    else if (id === 'volcano') { const n = 3 + Math.floor(r() * 3); r() < .5 ? [...Array(n)].forEach((_, i) => this.call(900 + i * 130, 1500 + i * 160, .16, v, i * .2)) : [...Array(9)].forEach((_, i) => this.call(3600, 3500, .05, v * .5, i * .11)); }
    else if (id === 'alpine') { const f = 560 + r() * 90; for (let i = 0; i < 4; i++) { this.tone(f, .5, v, 'triangle', i * .55 + r() * .08); this.tone(f * 2.7, .3, v * .4, 'sine', i * .55); } } // cowbell down the valley
    else if (id === 'amber') r() < .4 ? [0, .38, .76].forEach(d => this.call(620, 470, .26, v, d, 'sawtooth')) : [...Array(6)].forEach((_, i) => this.call(2600 + r() * 1400, 2400 + r() * 1700, .11, v, i * .14));
    else if (id === 'blossom') r() < .5 ? [0, 1, 2, 3].forEach(i => this.tone([1047, 1175, 1397, 1568, 1760][Math.floor(r() * 5)], 1.6, v, 'sine', i * .28 + r() * .1)) : (this.call(1500, 1520, .8, v), this.call(1700, 3000, .14, v * 1.4, .85), this.call(3000, 2100, .22, v * 1.3, 1)); // wind chime or bush warbler
  },
  swish(p) { this.noise(.2, 'bandpass', 500, .1 + p * .14, 2200); }, turn() { this.tone(784, .25, .16, 'triangle'); this.tone(1175, .4, .14, 'triangle', .12); },
  thunder() { this.noise(2.6, 'lowpass', 260, 1, 50, .5 + Math.random()); }, tick() { this.tone(1200, .025, .06, 'square'); }
};
