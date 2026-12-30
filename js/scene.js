// Everything you see: terrain shader, water, sky, plants, golfer, weather and cameras.
const V3 = THREE.Vector3, col = h => new THREE.Color(h);
const GLN = `float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+1.)*.15;}`;

class Kit { // merges coloured primitives into one geometry
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(g, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx, jag = 0) {
    g = g.index ? g.toNonIndexed() : g.clone(); const a = g.attributes.position;
    if (jag) for (let i = 0; i < a.count; i++) { const q = 1 + (hash2(Math.round(a.getX(i) * 50), Math.round(a.getY(i) * 50 + a.getZ(i) * 990)) - .5) * jag; a.setXYZ(i, a.getX(i) * q, a.getY(i) * q, a.getZ(i) * q); }
    g.applyMatrix4(new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz))); g.computeVertexNormals();
    const c = col(color), N = g.attributes.normal; for (let i = 0; i < a.count; i++) { this.p.push(a.getX(i), a.getY(i), a.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.c.push(c.r, c.g, c.b); } return this;
  }
  rod(a, b, r1, r2, color, seg = 7) { const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), g = new THREE.CylinderGeometry(r2, r1, d.length(), seg); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())); const m = A.add(B).multiplyScalar(.5); return this.add(g, color, m.x, m.y, m.z); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}
const ICO = (d = 0) => new THREE.IcosahedronGeometry(1, d);
const PROPS = {
  gorse() { const k = new Kit(); [[0, .6, 0, 1], [.7, .45, .3, .7], [-.6, .45, .5, .75], [.1, .4, -.8, .7]].forEach(([x, y, z, s]) => k.add(ICO(1), 0x46592b, x, y, z, s, 0, 0, s, s * .85, s, .35)); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = .35 + (i % 5) * .2; k.add(ICO(), 0xf2c21a, Math.cos(a) * r, 1.32 - r * .62 + (i % 3) * .08, Math.sin(a) * r, 0, 0, 0, .11); } return k.geo(); },
  thorn() { const k = new Kit().rod([0, 0, 0], [.35, 1.5, 0], .22, .16, 0x57483a).rod([.35, 1.5, 0], [.2, 3, .1], .16, .09, 0x57483a); [[.5, 3.6, 0, 1.5], [1.6, 3.9, .3, 1.15], [-.6, 3.3, .5, 1], [.6, 4.4, -.4, 1.1]].forEach(([x, y, z, s], i) => k.add(ICO(1), i % 2 ? 0x55703a : 0x486332, x, y, z, i, 0, 0, s, s * .7, s, .3)); return k.geo(); },
  cactus() { const k = new Kit(), c = 0x4d7a45; k.rod([0, 0, 0], [0, 4.9, 0], .34, .3, c, 9).add(new THREE.SphereGeometry(.3, 9, 5), c, 0, 4.9, 0); [[1, 1.9, 3.5], [-1, 2.5, 4.2]].forEach(([s, y, t]) => { k.rod([0, y, 0], [s * .95, y + .15, 0], .2, .21, c); k.rod([s * .95, y + .05, 0], [s * .95, t, 0], .22, .19, c, 8).add(new THREE.SphereGeometry(.19, 8, 5), c, s * .95, t, 0); }); k.add(ICO(), 0xf3e6ee, 0, 5.22, 0, 0, 0, 0, .13); return k.geo(); },
  verde() { const k = new Kit().rod([0, 0, 0], [-.3, 1.6, .1], .17, .13, 0x7d8a4a).rod([-.3, 1.6, .1], [.9, 3, .2], .12, .06, 0x7d8a4a).rod([-.3, 1.6, .1], [-1.1, 3, -.2], .12, .06, 0x7d8a4a); [[0, 3.7, 0, 1.5], [1.2, 3.4, .3, 1.1], [-1.3, 3.3, -.3, 1.15], [.2, 3.3, -1.1, 1]].forEach(([x, y, z, s], i) => k.add(ICO(1), i % 2 ? 0x9aa748 : 0x84963f, x, y, z, i, 0, 0, s, s * .6, s, .4)); return k.geo(); },
  agave() { const k = new Kit(); for (let i = 0; i < 13; i++) k.add(new THREE.ConeGeometry(.13, 1.05, 4), i % 2 ? 0x7f9c86 : 0x6a8a78, Math.cos(i * 2.4) * .3, .38, Math.sin(i * 2.4) * .3, Math.sin(i * 2.4) * (.5 + i % 3 * .25), 0, -Math.cos(i * 2.4) * (.5 + i % 3 * .25)); return k.geo(); },
  boulder(c) { return new Kit().add(ICO(1), c, 0, .3, 0, .4, 0, .2, 1.1, .8, 1, .45).add(ICO(), c, .9, .1, .5, 1, 0, 0, .45, .4, .5, .4).geo(); },
  palm() {
    const k = new Kit(); let p = [0, 0, 0]; for (let i = 1; i <= 7; i++) { const q = [(i / 7) ** 2 * 1.5, i / 7 * 8.2, 0]; k.rod(p, q, .24 - i * .012, .22 - i * .014, i % 2 ? 0x7a6350 : 0x6a5545); p = q; }
    for (let i = 0; i < 11; i++) { const a = i * .571, L = 2.9 + i % 2 * .4, c = Math.cos(a), s = Math.sin(a); let b = [p[0], 8.2, 0]; for (let j = 1; j <= 4; j++) { const t = j / 4, e = [p[0] + c * L * t, 8.2 + Math.sin(t * 2.6) * .75 - t * t * 1.5, s * L * t], w = (1 - t) * .42 + .06; const g = new THREE.BufferGeometry(), v = (m, o) => [m[0] - s * o, m[1] - Math.abs(o) * .5, m[2] + c * o], w0 = j === 1 ? .1 : (1 - (j - 1) / 4) * .42 + .06; g.setAttribute('position', new THREE.Float32BufferAttribute([...v(b, -w0), ...b, ...v(e, -w), ...b, ...e, ...v(e, -w), ...b, ...v(b, w0), ...e, ...v(b, w0), ...v(e, w), ...e], 3)); k.add(g, i % 2 ? 0x3f7d3c : 0x2f6a35); b = e; } }
    [0, 2, 4].forEach(a => k.add(ICO(), 0x6b4a2a, p[0] + Math.cos(a) * .25, 8, Math.sin(a) * .25, 0, 0, 0, .17)); return k.geo();
  },
  fern() { const k = new Kit(); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 1 + i % 3 * .25, c = Math.cos(a), s = Math.sin(a), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, c * r * .6 - s * .2, .85, s * r * .6 + c * .2, c * r * .6 + s * .2, .85, s * r * .6 - c * .2, c * r * .6 - s * .2, .85, s * r * .6 + c * .2, c * r * 1.15, .45, s * r * 1.15, c * r * .6 + s * .2, .85, s * r * .6 - c * .2], 3)); k.add(g, [0x3f8a44, 0x2f7038, 0x57a04a][i % 3]); } k.add(ICO(), 0xe8415a, .3, .9, .2, 0, 0, 0, .13).add(ICO(), 0xe8415a, -.4, .8, -.1, 0, 0, 0, .11); return k.geo(); }
};

class View {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.05; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.dpr = Math.min(devicePixelRatio || 1, 2); this.slow = 0; this.t = 0; this.shift = 0; this.shiftTo = 0; this.shiftX = 0; this.shiftXTo = 0;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(56, 1, .1, 4200); this.pos = new V3(); this.look = new V3();
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; this.sun.shadow.mapSize.set(1536, 1536); this.sun.shadow.normalBias = .35; this.sun.shadow.bias = -.0004;
    const c = this.sun.shadow.camera; c.left = c.bottom = -42; c.right = c.top = 42; c.near = 1; c.far = 260;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x666666, 1.4); this.scene.add(this.sun, this.sun.target, this.hemi); this.scene.fog = new THREE.FogExp2(0xffffff, .001);
    this.u = { uT: { value: 0 }, uSun: { value: new V3() }, uSunC: { value: new THREE.Color() }, uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uCloud: { value: .4 }, uGrey: { value: 0 }, uWind: { value: new THREE.Vector2() }, uFog: { value: 0 }, uFoc: { value: new V3() }, uHQ: { value: 1 } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(3600, 32, 20), this.shader(`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`, `varying vec3 d;void main(){vec3 n=normalize(d);float y=max(n.y,0.);vec3 c=mix(uHor,uTop,pow(smoothstep(0.,.62,y),.62));float s=max(dot(n,uSun),0.);c+=uSunC*(pow(s,7.)*.28+pow(s,900.)*7.)*(1.-uGrey*.92);
      vec2 p=n.xz/(n.y+.14)*1.5+uT*.006*(1.+length(uWind)*.12);float f=fbm(p*1.6),k=smoothstep(1.-uCloud*.78,1.12-uCloud*.42,f+.22)*smoothstep(.0,.16,n.y);vec3 cl=mix(mix(uHor,vec3(1.),.45)+uSunC*pow(s,3.)*.35,uTop*.6+uHor*.25,smoothstep(.45,.95,fbm(p*1.6+uSun.xz*.35))*(.35+uGrey*.4));c=mix(c,cl,k*.88);
      c=mix(c,uHor,smoothstep(.12+uFog*.8,0.,n.y));gl_FragColor=vec4(c,1.);`, { side: THREE.BackSide, depthWrite: false })); this.sky.renderOrder = -5; this.scene.add(this.sky);
    this.hole = null; this.buildBall(); this.buildGolfer(); this.buildAim(); this.buildParticles(); this.resize();
  }
  shader(v, f, o = {}, extra = {}) {
    return new THREE.ShaderMaterial({ uniforms: { ...this.u, ...extra }, vertexShader: v, fragmentShader: `uniform float uT,uCloud,uGrey,uFog;uniform vec3 uSun,uSunC,uTop,uHor;uniform vec2 uWind;${GLN}${f}\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`, ...o });
  }
  resize() { const w = innerWidth, h = innerHeight; this.w = w; this.h = h; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w < h ? 58 : 46; this.cam.updateProjectionMatrix(); }

  // ---------- terrain ----------
  terrainMat(w, outer) {
    const L = w.course.look, m = new THREE.MeshLambertMaterial({ color: 0xffffff }), id = w.course.id, u = { uF: { value: w.tex }, uO: { value: new THREE.Vector4(w.x0, w.z0, w.cell, w.nx) }, uNz: { value: w.nz }, uOuter: { value: outer ? 1 : 0 }, uDeep: { value: w.course.deep }, uSea: { value: w.sea }, uLava: { value: id === 'volcano' ? 1 : 0 }, uPot: { value: id === 'links' ? 1 : 0 }, uT: this.u.uT, uCrag: { value: id === 'canyon' || id === 'links' ? 0 : 1 }, uF2: { value: w.tex2 }, uFoc: this.u.uFoc, uHQ: this.u.uHQ, uGrey: this.u.uGrey, uLit: { value: { amber: .95, blossom: .85, volcano: .35, alpine: .5 }[id] || 0 }, uPa: { value: col(DETAIL[id].path) } };
    const two = (n, a) => { u[n + 'A'] = { value: col(a[0]) }; u[n + 'B'] = { value: col(a[1]) }; }; two('uR', L.rough); two('uD', L.deep); two('uFa', L.fair); two('uG', L.green); two('uK', L.rock); two('uL', { amber: [0xc85a1c, 0xe8b030], blossom: [0xffa8c4, 0xffe4ee], alpine: [0xeef4f8, 0xffffff] }[id] || [0x6a5a30, 0x4a6a34]); u.uS = { value: col(L.sandC) }; u.uBe = { value: col(L.beach) }; u.uSh = { value: col(L.shallow) }; u.uAb = { value: col(L.abyss) };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW,vNw;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vNw=normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW,vNw;uniform sampler2D uF;uniform vec4 uO;uniform float uNz,uOuter,uDeep,uSea,uLava,uT,uPot,uCrag,uHQ,uLit,uGrey;uniform sampler2D uF2;uniform vec3 uFoc,uPa,uLA,uLB;uniform vec3 uRA,uRB,uDA,uDB,uFaA,uFaB,uGA,uGB,uKA,uKB,uS,uBe,uSh,uAb;${GLN}`).replace('#include <color_fragment>', `
vec2 p=vW.xz;float dist=length(vViewPosition),nr=smoothstep(60.,6.,dist),md=smoothstep(260.,30.,dist);
vec2 tuv=((p-uO.xy)/uO.z+.5)/vec2(uO.w,uNz);vec4 f=uOuter>.5?vec4(60.):texture2D(uF,tuv),g2=uOuter>.5?vec4(0.,1.,0.,1.):texture2D(uF2,tuv);
float n1=fbm(p*.045),n2=vn(p*.6),n3=vn(p*3.1),n4=vn(p*17.)*nr+.5*(1.-nr),grain=(n3-.5)*.22*md+(n4-.5)*.34*nr;
float e=(vn(p*1.3)-.5)*.7;
vec3 c=mix(uRA,uRB,clamp(n1*1.1+(n2-.5)*.4,0.,1.))*(1.+grain);
float pa=sin(p.x*.083+1.3)*sin(p.y*.071)+.5*sin(p.x*.19+p.y*.13);
float dp=smoothstep(-1.2,1.2,f.x+pa*4.-uDeep+e);
c=mix(c,mix(uDA,uDB,clamp(n2*.7+n3*.5,0.,1.))*(1.+grain*1.7),dp);
if(uOuter>.5&&uLit>.9){float wd=smoothstep(.38,.56,vn(p*.022)*.6+vn(p*.07)*.4)*smoothstep(150.,500.,length(p-uO.xy));c=mix(c,mix(uLA*vec3(1.,.8,.7),uLB,vn(p*.11+9.))*(.35+.75*vn(p*.24)),wd*.8);}
float ny=normalize(vNw).y,rk=1.-smoothstep(.7,.84,ny+(n2-.5)*.06);
float st=vn(vec2(vW.y*.55+n1*2.,3.))*.7+vn(vec2(vW.y*2.3+n1*3.,n2))*.3;if(uCrag>.5)st=.25+.5*vn(vec2(vW.y*.35+n1*3.,(p.x+p.y)*.16))+.35*(vn(vec2((p.x-p.y)*.9,vW.y*.22))-.4);
vec3 rc=mix(uKA,uKB,smoothstep(.25,.75,st))*(.86+.28*n3);
float aa=fwidth(f.x)+.12;
float fa=1.-smoothstep(-aa,aa,f.x+e*.5);
c=mix(c,mix(uFaA,uRB,.42)*(1.+grain*.8),1.-smoothstep(2.-aa,2.4+aa,f.x+e*.5));
float sw=sin(p.x*.42+p.y*.42),sw2=sin(p.x*.42-p.y*.42);
c=mix(c,mix(uFaA,uFaB,.5+.5*smoothstep(-.25,.25,sw))*(1.+grain*.5),fa);
c=mix(c,rc,rk*(1.-step(f.z,0.)));
float pd=g2.g*8.-4.,pw=fwidth(pd)+.08;vec3 pc=uPa*(.82+.36*n3+(n4-.5)*.5*nr)*(1.-.22*smoothstep(.45,.0,abs(pd+.55)));
c=mix(c,c*.7,smoothstep(.7,0.,abs(pd))*.6);c=mix(c,pc,1.-smoothstep(-pw,pw,pd+e*.35));
float lf=smoothstep(.56,.66,vn(p*5.3)*.7+n3*.3+g2.b*.16)*smoothstep(.02,.5,g2.b)*uLit;c=mix(c,mix(uLA,uLB,vn(p*2.7+40.))*(.8+.4*n3),lf*(1.-rk)*mix(1.,.45,fa));
c*=1.-g2.b*.16;
float ga=fwidth(f.y)+.05,g=1.-smoothstep(-ga,ga,f.y);
c=mix(c,mix(uGA,uGB,.5+.25*smoothstep(-.2,.2,sin((p.x+p.y)*1.6))+.25*smoothstep(-.2,.2,sin((p.x-p.y)*1.6)))*(1.+grain*.16),g);
float ba=fwidth(f.z)+.06,b=1.-smoothstep(-ba,ba,f.z+e*.35);
c=mix(c,c*.62,smoothstep(.7,0.,abs(f.z-.15))*.7);
c=mix(c,uS*(1.+.09*sin((p.x*.8+p.y*.6+n2*1.4)*9.)*nr+grain*.5),b);
float sod=b*uPot*smoothstep(.93,.86,normalize(vNw).y);c=mix(c,mix(vec3(.2,.17,.09),vec3(.3,.34,.13),smoothstep(-.4,.4,sin(vW.y*26.+n2*1.5)))*(1.+grain),sod);
c=mix(c,c*vec3(.55,.5,.45),smoothstep(1.5,0.,f.w)*(1.-b)*.75);
float sh=vW.y-uSea;if(uSea>-10.||uLava>.5){c=mix(c,uBe*(1.+grain*.6),smoothstep(2.3,1.1,sh+n2*.8)*(1.-b));}
c=mix(c,mix(uSh,uAb,smoothstep(0.,-5.,sh)),smoothstep(.12,-.5,sh));
if(uSea>-10.){float wv=.22*sin(uT*.8+p.x*.13+p.y*.09)+.12*sin(uT*1.3+p.x*.4-p.y*.31);c=mix(c,vec3(.95,.98,1.),smoothstep(.26,.05,abs(sh-.12-wv))*smoothstep(.3,.62,n3)*.85*(1.-rk*.4));}
c*=1.-g2.r*.52*smoothstep(26.,40.,length(p-uFoc.xz))*(1.-uGrey*.75);
diffuseColor.rgb*=c;
if(uLava>.5){totalEmissiveRadiance+=vec3(1.,.24,.03)*exp(-max(f.w,0.)*.42)*.5*step(f.w,30.);
float v=abs(fbm(p*.012+3.)-.5),hi=smoothstep(70.,150.,vW.y);totalEmissiveRadiance+=vec3(3.2,.62,.08)*smoothstep(.022,.004,v)*hi*uOuter*(.7+.3*sin(uT*.8+p.x*.02));}`).replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
if(uHQ>.5&&dist<90.){float bf=smoothstep(90.,20.,dist);vec2 tl=(vec2(vn(p*2.6+9.),vn(p*2.6+31.))-.5)*mix(1.,.28,max(fa,g))+(vec2(vn(p*9.+5.),vn(p*9.+77.))-.5)*nr*mix(.8,.3,max(fa,g))+vec2(vn(vec2(vW.y*2.2,p.x*.7+p.y*.7))-.5)*rk*2.2;normal=normalize(normal+mat3(viewMatrix)*vec3(tl.x,0.,tl.y)*bf*.75);}`);
    }; m.customProgramCacheKey = () => 'terrain'; return m;
  }
  setWorld(w) {
    if (this.hole) { this.scene.remove(this.hole); this.hole.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); }); this.w3.tex.dispose(); this.w3.tex2.dispose(); }
    this.w3 = w; const H = this.hole = new THREE.Group(); this.scene.add(H); const L = w.course.look, N = w.nx * w.nz, hf = THREE.DataUtils.toHalfFloat, d = new Uint16Array(N * 4);
    for (let i = 0; i < N; i++) { d[i * 4] = hf(clamp(w.fF[i], -60, 200)); d[i * 4 + 1] = hf(clamp(w.fG[i], -60, 60)); d[i * 4 + 2] = hf(clamp(w.fB[i], -60, 60)); d[i * 4 + 3] = hf(clamp(w.fW[i], -60, 60)); }
    const t = w.tex = new THREE.DataTexture(d, w.nx, w.nz, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    const t2 = w.tex2 = new THREE.DataTexture(w.bake(), w.nx, w.nz, THREE.RGBAFormat); t2.minFilter = t2.magFilter = THREE.LinearFilter; t2.needsUpdate = true;
    // inner mesh, with a hanging skirt that hides the seam to the coarse surroundings
    const pos = new Float32Array(N * 3); for (let j = 0, k = 0; j < w.nz; j++) for (let i = 0; i < w.nx; i++, k++) { pos[k * 3] = w.x0 + i * w.cell; pos[k * 3 + 1] = w.H[k] - (i && j && i < w.nx - 1 && j < w.nz - 1 ? 0 : 6); pos[k * 3 + 2] = w.z0 + j * w.cell; }
    const ix = new Uint32Array((w.nx - 1) * (w.nz - 1) * 6); let q = 0; for (let j = 0; j < w.nz - 1; j++) for (let i = 0; i < w.nx - 1; i++) { const a = j * w.nx + i, b = a + 1, c = a + w.nx; ix[q++] = a; ix[q++] = c; ix[q++] = b; ix[q++] = b; ix[q++] = c; ix[q++] = c + 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(w.N, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1));
    const land = new THREE.Mesh(g, this.terrainMat(w)); land.receiveShadow = true; H.add(land); this.outer(w, H); this.water(w, H); this.plants(w, H); this.furniture(w, H); this.details(w, H); this.near = null;
  }
  outer(w, H) {
    const axis = (a, b) => { const o = []; let s = 9, v = a + 1.5; const l = []; while (v > a - 1900) { l.push(v); v -= s; s *= 1.13; } o.push(...l.reverse()); const n = Math.round((b - a - 3) / 9); for (let i = 1; i < n; i++) o.push(lerp(a + 1.5, b - 1.5, i / n)); s = 9; v = b - 1.5; while (v < b + 1900) { o.push(v); v += s; s *= 1.13; } return o; };
    const X = axis(w.x0, w.x1), Z = axis(w.z0, w.z1), p = [], ix = []; for (const z of Z) for (const x of X) { const e = Math.max(w.x0 - x, x - w.x1, w.z0 - z, z - w.z1); p.push(x, w.shape(x, z) - (e < 0 ? 1 : 0), z); }
    for (let j = 0; j < Z.length - 1; j++) for (let i = 0; i < X.length - 1; i++) { if (X[i] >= w.x0 && X[i + 1] <= w.x1 && Z[j] >= w.z0 && Z[j + 1] <= w.z1) continue; const a = j * X.length + i, c = a + X.length; ix.push(a, c, a + 1, a + 1, c, c + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); H.add(new THREE.Mesh(g, this.terrainMat(w, true)));
  }
  water(w, H) {
    const V = `varying vec3 p;void main(){vec4 q=modelMatrix*vec4(position,1.);p=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`;
    const wat = this.shader(V, `varying vec3 p;uniform vec3 uC;void main(){vec3 v=cameraPosition-p;float d=length(v);v/=d;float k=.35+length(uWind)*.055,fd=smoothstep(900.,20.,d);vec2 q=p.xz*.35+uWind*uT*.06;float a=vn(q+uT*.5)+.5*vn(q*2.7-uT*.7),bx=vn(q+vec2(.15,0.)+uT*.5)+.5*vn(q*2.7+vec2(.4,0.)-uT*.7),bz=vn(q+vec2(0.,.15)+uT*.5)+.5*vn(q*2.7+vec2(0.,.4)-uT*.7);
      vec3 n=normalize(vec3((a-bx)*k*fd,1.,(a-bz)*k*fd));float F=pow(1.-max(dot(n,v),0.),4.)*.85+.08;vec3 r=reflect(-v,n);vec3 s=mix(uHor,uTop,pow(clamp(r.y,0.,1.),.55));vec3 c=mix(uC,s,F)+uSunC*pow(max(dot(r,uSun),0.),160.)*3.*(1.-uGrey);c+=smoothstep(1.32,1.45,a)*.16*fd*k;
      c=mix(c,uHor,1.-exp(-uFog*uFog*d*d));gl_FragColor=vec4(c,mix(.74,.97,F));`, { transparent: true }, { uC: { value: col(w.course.look.water) } });
    const lava = this.shader(V, `varying vec3 p;void main(){float d=length(cameraPosition-p);vec2 q=p.xz*.22;float t=uT*.05;float a=fbm(q+vec2(t,-t*.6)+fbm(q*1.7-t)*.9),c=smoothstep(.36,.6,a);vec3 k=mix(vec3(2.6,.62,.05),vec3(1.5,.19,.015),smoothstep(.2,.5,a));k=mix(k,vec3(.09,.03,.03),c*.93)*(.9+.1*sin(uT*1.7+p.x*.2));k=mix(k,uHor,1.-exp(-uFog*uFog*d*d));gl_FragColor=vec4(k,1.);`);
    if (w.sea > -50) { const sea = new THREE.Mesh(new THREE.PlaneGeometry(7000, 7000), wat); sea.rotation.x = -Math.PI / 2; sea.position.set(w.g.x, w.sea, w.g.z); H.add(sea); }
    const ice = this.shader(V, `varying vec3 p;void main(){vec3 v=cameraPosition-p;float d=length(v);v/=d;float a=fbm(p.xz*.09),k=smoothstep(.035,.0,abs(vn(p.xz*.16+a*2.)-.5))+.6*smoothstep(.03,.0,abs(vn(p.xz*.42+7.)-.5)),fr=smoothstep(.52,.75,fbm(p.xz*.22+20.)),F=pow(1.-max(v.y,0.),3.);vec3 c=mix(vec3(.16,.42,.55),vec3(.42,.68,.78),a);c=mix(c,vec3(.9,.97,1.),clamp(k*.55+fr*.75,0.,1.)*smoothstep(400.,30.,d)+fr*.2);vec3 r=reflect(-v,vec3(0.,1.,0.));c=mix(c,mix(uHor,uTop,pow(max(r.y,0.),.5)),F*.75+.06)+uSunC*pow(max(dot(r,uSun),0.),90.)*2.*(1.-uGrey);c=mix(c,uHor,1.-exp(-uFog*uFog*d*d));gl_FragColor=vec4(c,1.);`);
    for (const p of w.ponds) { const sh = new THREE.Shape(), big = Math.max(p.a, p.b) * 1.3; for (let i = 0; i < 72; i++) { const u = i / 72 * 6.28319, c = Math.cos(u), s = Math.sin(u); let lo = 0, hi = big; for (let k = 0; k < 12; k++) { const r = (lo + hi) / 2; World.ell(p, p.x + c * r, p.z - s * r, .1, 2) < .8 ? lo = r : hi = r; } i ? sh.lineTo(c * lo, s * lo) : sh.moveTo(c * lo, s * lo); }
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), p.ice ? ice : p.lava ? lava : wat); m.rotation.x = -Math.PI / 2; m.position.set(p.x, p.y + (p.ice ? .015 : 0), p.z); H.add(m); }
    for (const t of w.streams) {
      const v = [], ix = [], l = t.line; l.forEach((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, m = (t.w / 2 + 1) / Math.hypot(dx, dz); v.push(p.x + dz * m, p.y - .65, p.z - dx * m, p.x - dz * m, p.y - .65, p.z + dx * m); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix); const m = (t.lava ? lava : wat).clone(); m.uniforms = (t.lava ? lava : wat).uniforms; m.side = THREE.DoubleSide; H.add(new THREE.Mesh(g, m));
    }
  }
  sway(m, amt, up) { m.onBeforeCompile = s => { s.uniforms.uT = this.u.uT; s.uniforms.uWind = this.u.uWind; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;uniform vec2 uWind;').replace('#include <project_vertex>', `vec4 mvPosition=instanceMatrix*vec4(transformed,1.);float wq=${amt.toFixed(4)}*position.y*position.y,wl=length(uWind);mvPosition.xz+=(uWind*(.6+.5*sin(uT*(1.5+wl*.12)+mvPosition.x*.3+mvPosition.z*.23))+vec2(sin(uT*2.+mvPosition.x),0.)*.4)*wq;mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;`); if (up) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); }; m.customProgramCacheKey = () => 'sway' + amt + up; return m; }
  tuftGeo() { const k = []; for (let i = 0; i < 6; i++) { const a = i * 1.05, l = .06 + i % 3 * .05, c = Math.cos(a), s = Math.sin(a), h = .75 + i % 2 * .35; k.push(c * l - s * .045, 0, s * l + c * .045, c * l + s * .045, 0, s * l - c * .045, c * (l + .22), h, s * (l + .22)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(k, 3)); const n = new Float32Array(k.length), cc = new Float32Array(k.length); for (let i = 0; i < k.length; i += 3) { n[i + 1] = 1; const v = k[i + 1] > .1 ? 1.15 : .5; cc[i] = cc[i + 1] = cc[i + 2] = v; } g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('color', new THREE.BufferAttribute(cc, 3)); return g; }
  // Instanced copies split into 90 m stretches, so the camera and shadow pass skip what they cannot see.
  scatter(H, geo, mat, list, place, tint, shadow) {
    const bins = {}; list.forEach(e => { const p = e.z !== undefined ? e : { x: e[0], z: e[2] }, k = Math.floor(p.z / 90) + '|' + Math.floor(p.x / 130); (bins[k] = bins[k] || []).push(e); }); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new V3(), s = new V3();
    for (const k in bins) { const b = bins[k], im = new THREE.InstancedMesh(geo, mat, b.length); b.forEach((e, i) => { place(e, p, q, s); im.setMatrixAt(i, m4.compose(p, q, s)); im.setColorAt(i, tint(e, i)); }); im.castShadow = !!shadow; im.computeBoundingSphere(); im.boundingSphere.radius += 3; H.add(im); }
  }
  plants(w, H) {
    const by = {}, up = new V3(0, 1, 0), rk = { volcano: 0x3a353c, canyon: 0xb0593a, links: 0x8a8678, alpine: 0x767e88, blossom: 0x6e7470 }[w.course.id]; w.props.forEach(p => (by[p.type] = by[p.type] || []).push(p));
    const tone = (type, r) => { const t = TINT[type]; return t ? col(t[Math.floor(r * 97) % t.length]).multiplyScalar(1.15 + r * .5) : new THREE.Color().setScalar(1.4 + r * .6); }, leafy = { palm: .0011, fern: .006, bracken: .006, bamboo: .0012 };
    for (const t in by) { const flat = /palm|fern|bracken|bamboo/.test(t), mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: !flat, side: flat ? THREE.DoubleSide : THREE.FrontSide }); if (leafy[t]) this.sway(mat, leafy[t]); this.scatter(H, PROPS[t](rk), mat, by[t], (e, p, q, s) => { p.set(e.x, e.y - .08, e.z); q.setFromAxisAngle(up, t === 'thorn' ? .4 : e.rot); s.setScalar(e.k); }, e => tone(t, (e.x * 7.3 % 1 + 1) % 1), true); }
    const far = {}; w.farTrees.forEach(f => (far[f[0]] = far[f[0]] || []).push({ x: f[1], y: f[2], z: f[3], k: f[4], rot: f[5] })); for (const t in far) { const k = new Kit(); FAR[t](k); this.scatter(H, k.geo(), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), far[t], (e, p, q, s) => { p.set(e.x, e.y - .5, e.z); q.setFromAxisAngle(up, e.rot); s.setScalar(e.k); }, e => tone(t, e.k % 1)); }
    const L = w.course.look.tuft.map(col); this.scatter(H, this.tuftGeo(), this.sway(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), .035, true), w.tall, ([x, y, z, r], p, q, s) => { const h = 1 + r * .9; p.set(x, y - .04, z); q.setFromAxisAngle(up, r * 99); s.set(h * 1.5, h, h * 1.5); }, ([, , , r]) => L[0].clone().lerp(L[1], r));
  }
  // Short grass around the ball, replanted for each shot.
  dress(x, z) {
    const w = this.w3, n = this.u.uHQ.value ? 3400 : 2000; if (!this.near) { const m = this.near = new THREE.InstancedMesh(this.tuftGeo(), this.sway(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), .03, true), 3400); m.frustumCulled = false; m.receiveShadow = true; this.hole.add(m); }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0), A = w.course.look.rough.map(col), B = w.course.look.tuft.map(col); let k = 0;
    for (let i = 0; i < n * 3 && k < n; i++) {
      const a = hash2(i, 1) * 6.283, r = .35 + hash2(i, 2) ** .8 * 24, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, s = w.surface(px, pz); if (s !== 'rough' && s !== 'deep' || w.field(w.fH, px, pz) < .5) continue; if ((w.course.id === 'canyon' || w.course.id === 'alpine' && s === 'deep') && hash2(i, 5) < .6) continue;
      const v = hash2(i, 3), h = (s === 'deep' ? .55 : .2) * (.7 + v * .7); this.near.setMatrixAt(k, m4.compose(new V3(px, w.height(px, pz) - .02, pz), q.setFromAxisAngle(up, v * 99), new V3(h * 1.5 + .1, h, h * 1.5 + .1))); this.near.setColorAt(k++, (s === 'deep' ? B[0].clone().lerp(B[1], v) : A[0].clone().lerp(A[1], v)).multiplyScalar(1.15));
    }
    this.near.count = k; this.near.instanceMatrix.needsUpdate = true; if (this.near.instanceColor) this.near.instanceColor.needsUpdate = true;
  }
  furniture(w, H) {
    const lam = c => new THREE.MeshLambertMaterial({ color: c }), p = w.pin; const disc = (r, c, y) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: -4 })); const n = w.normal(p.x, p.z, [0, 0, 0]); m.quaternion.setFromUnitVectors(new V3(0, 0, 1), new V3(...n)); m.position.set(p.x, p.y + y, p.z); H.add(m); };
    disc(CUP + .014, 0xf4f4ee, .012); disc(CUP, 0x11140f, .018);
    this.flag = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, 2.4, 6), lam(0xf6f6f0)); pole.position.y = 1.2; pole.castShadow = true; const fg = new THREE.PlaneGeometry(.72, .46, 8, 1); fg.translate(.36, 2.14, 0); const cloth = this.cloth = new THREE.Mesh(fg, new THREE.MeshLambertMaterial({ color: 0xffce1f, side: THREE.DoubleSide, emissive: 0x4a3500 })); cloth.castShadow = true; this.flag.add(pole, cloth); this.flag.position.set(p.x, p.y, p.z); H.add(this.flag);
    const a = w.at(0); for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), lam(0xffce1f)); const q = w.at(.9, s * 2.4); m.position.set(q.x, w.height(q.x, q.z) + .1, q.z); m.castShadow = true; H.add(m); }
    if (w.hole.lighthouse) {
      const k = new Kit(), q = w.at(w.length + 44, 14), y = w.height(q.x, q.z); [0, 1, 2, 3].forEach(i => k.add(new THREE.CylinderGeometry(2.55 - i * .35, 2.9 - i * .35, 5, 20), i % 2 ? 0xc8402f : 0xf4f0e6, 0, 2.5 + i * 5, 0)); k.add(new THREE.CylinderGeometry(2.3, 2.3, .4, 20), 0x2b2f33, 0, 20.2, 0).add(new THREE.CylinderGeometry(1.1, 1.1, 2.2, 10), 0xfff0b0, 0, 21.4, 0).add(new THREE.ConeGeometry(1.6, 1.6, 14), 0xc8402f, 0, 23.3, 0).add(new THREE.BoxGeometry(9, 3.4, 5), 0xf4f0e6, 7, 1.6, 1).add(new THREE.ConeGeometry(4.6, 2.2, 4), 0x59636b, 7, 4.4, 1, 0, .785, 0, 1.5, 1, .9);
      const m = new THREE.Mesh(k.geo(), new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(q.x, y - .3, q.z); H.add(m);
    }
    if (w.course.id === 'volcano') { // smoke plume over the crater
      const g = w.g, cx = g.x + Math.sin(g.dir * .5 + .16) * 760, cz = g.z - Math.cos(g.dir * .5 + .16) * 760, y = w.cone(cx + 45, cz); this.plume = [];
      const mat = o => this.shader(`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy*${o.s.toFixed(1)},0.,0.));}`, `varying vec2 v;void main(){float r=length(v-.5)*2.,n=fbm(v*3.+vec2(${o.k.toFixed(1)},-uT*.07));gl_FragColor=vec4(mix(vec3(.12,.11,.13),vec3(1.7,.5,.14),${o.h.toFixed(2)}*(1.-r))*(.7+n*.6),smoothstep(1.,.2,r+n*.7)*.75);`, { transparent: true, depthWrite: false });
      for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat({ s: 130 + i * 62, k: i * 3.1, h: Math.max(0, 1 - i * .3) })); m.position.set(cx + i * i * 9, y + 10 + i * 52, cz); m.frustumCulled = false; H.add(m); }
    }
  }
  // ---------- ball, golfer, aiming ----------
  buildBall() {
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(.036, 16, 12), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x666666 })); this.ball.castShadow = true; this.scene.add(this.ball);
    this.others = [0, 1, 2].map(() => { const m = new THREE.Mesh(this.ball.geometry, this.ball.material.clone()); m.visible = false; m.castShadow = true; this.scene.add(m); return m; });
    this.trail = this.ribbon(420, 0xffffff, .85); this.trailPts = [];
  }
  ribbon(n, color, op) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 8), 4)); const ix = []; for (let i = 0; i < n - 1; i++) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false, fog: false })); m.frustumCulled = false; m.visible = false; m.n = n; this.scene.add(m); return m; }
  drawRibbon(m, pts, width, dash) {
    const P = m.geometry.attributes.position, C = m.geometry.attributes.color, n = Math.min(pts.length, m.n), st = pts.length - n, d = new V3(), v = new V3(), s = new V3(); if (n < 2) { m.visible = false; return; }
    for (let i = 0; i < n; i++) { const a = pts[st + i], b = pts[st + Math.min(n - 1, i + 1)], z = pts[st + Math.max(0, i - 1)]; d.set(b[0] - z[0], b[1] - z[1], b[2] - z[2]); v.set(this.cam.position.x - a[0], this.cam.position.y - a[1], this.cam.position.z - a[2]); const w = width * Math.max(.35, v.length() / 40); s.crossVectors(d, v).normalize().multiplyScalar(w); P.setXYZ(i * 2, a[0] + s.x, a[1] + s.y, a[2] + s.z); P.setXYZ(i * 2 + 1, a[0] - s.x, a[1] - s.y, a[2] - s.z); const al = dash ? (Math.floor((i - this.t * 6) / 3) % 2 ? .15 : 1) * (1 - i / n * .35) : .15 + .85 * i / n; C.setXYZW(i * 2, 1, 1, 1, al); C.setXYZW(i * 2 + 1, 1, 1, 1, al); }
    P.needsUpdate = C.needsUpdate = true; m.geometry.setDrawRange(0, (n - 1) * 6); m.visible = true;
  }
  buildAim() {
    this.arc = this.ribbon(260, 0xffffff, .9); this.ring = new THREE.Group(); const mk = (a, b, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 40), new THREE.MeshBasicMaterial({ color: 0xffce1f, transparent: true, opacity: o, side: THREE.DoubleSide, depthTest: false, fog: false })); m.renderOrder = 5; m.rotation.x = -Math.PI / 2; this.ring.add(m); }; mk(.82, 1, 1); mk(0, .14, 1); mk(0, .82, .16); this.ring.visible = false; this.scene.add(this.ring);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.13, 0, -.16, .13, 0, -.16, 0, 0, .24], 3)); this.slope = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: .85, fog: false, polygonOffset: true, polygonOffsetFactor: -6 }), 700); this.slope.frustumCulled = false; this.slope.visible = false; this.scene.add(this.slope);
  }
  showSlope(on, bx, bz) { // chevrons that slide downhill; colour shows steepness
    this.slope.visible = on; if (!on) return; const w = this.w3, p = w.pin, cx = (bx + p.x) / 2, cz = (bz + p.z) / 2, R = Math.min(17, Math.hypot(bx - p.x, bz - p.z) / 2 + 3), st = Math.max(1, R / 11), n = [0, 0, 0]; this.slopePts = [];
    for (let x = -R; x <= R; x += st) for (let z = -R; z <= R; z += st) { const X = cx + x, Z = cz + z; if (x * x + z * z > R * R || w.field(w.fG, X, Z) > -.2 || this.slopePts.length >= 700) continue; w.normal(X, Z, n); const g = Math.hypot(n[0], n[2]); this.slopePts.push([X, Z, Math.atan2(n[0], n[2]), g]); this.slope.setColorAt(this.slopePts.length - 1, new THREE.Color().setHSL(g < .012 ? .55 : lerp(.36, 0, clamp((g - .012) / .035)), .95, g < .012 ? .85 : .6)); }
    this.slope.count = this.slopePts.length; if (this.slope.instanceColor) this.slope.instanceColor.needsUpdate = true;
  }
  buildGolfer() {
    const G = this.golfer = new THREE.Group(), M = c => new THREE.MeshLambertMaterial({ color: c }), rod = (a, b, r1, r2, m, par) => { const A = new V3(...a), B = new V3(...b), d = B.clone().sub(A), o = new THREE.Mesh(new THREE.CapsuleGeometry(1, 1, 4, 10), m); o.geometry.dispose(); o.geometry = new THREE.CylinderGeometry(r2, r1, d.length(), 10); o.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.clone().normalize()); o.position.copy(A.add(B).multiplyScalar(.5)); o.castShadow = true; par.add(o); const s = new THREE.Mesh(new THREE.SphereGeometry(r2, 10, 8), m); s.position.set(...b); s.castShadow = true; par.add(s); return o; };
    const skin = M(0xc98f6b), shirt = M(0xf4f2ea), trs = M(0x27364a), shoe = M(0xf4f2ea), cap = M(0xffce1f), hair = M(0x4a2e1c), thigh = this.thigh = M(0x27364a), shin = this.shin = M(0x27364a); this.mats = { skin, shirt, legs: trs, hatc: cap, hair }; const steel = M(0xb8bfc4), dark = M(0x1d2024), X = -.92;
    for (const s of [-1, 1]) { rod([X, .08, s * .24], [X + .1, .5, s * .2], .062, .078, shin, G); rod([X + .1, .5, s * .2], [X - .04, .94, s * .1], .08, .105, thigh, G); const f = new THREE.Mesh(new THREE.BoxGeometry(.28, .09, .11), shoe); f.position.set(X + .06, .045, s * .25); f.castShadow = true; G.add(f); }
    const hip = this.hip = new THREE.Mesh(new THREE.SphereGeometry(.15, 14, 10), trs); hip.position.set(X - .05, .95, 0); hip.castShadow = true; G.add(hip); const sk0 = this.skirt = new THREE.Mesh(CYL(.165, .27, .36, 20), trs); sk0.position.set(X - .01, .8, 0); sk0.rotation.z = -.16; sk0.scale.z = 1.12; sk0.castShadow = true; G.add(sk0);
    const T = this.torso = new THREE.Group(); T.position.set(X - .04, .96, 0); G.add(T); const belly = rod([0, -.03, 0], [.1, .24, 0], .158, .165, shirt, T), chest = rod([.1, .24, 0], [.2, .47, 0], .165, .15, shirt, T); belly.scale.z = 1.36; chest.scale.z = 1.4; this.trunk = [belly, chest]; const yoke = this.yoke = new THREE.Group(); T.add(yoke); rod([.2, .47, -.19], [.2, .47, .19], .085, .085, shirt, yoke); rod([.21, .5, 0], [.25, .6, 0], .05, .05, skin, T);
    const hd = this.head = new THREE.Group(); hd.position.set(.29, .69, 0); T.add(hd); const sk = new THREE.Mesh(new THREE.SphereGeometry(.112, 14, 12), skin); sk.scale.y = 1.15; sk.castShadow = true; const add = (par, g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.castShadow = true; par.add(o); return o; }; hd.add(sk);
    add(hd, new THREE.SphereGeometry(.119, 14, 9, 0, 6.3, 0, 1.75), hair, -.012, .018, 0, 0, 0, .42); add(hd, new THREE.SphereGeometry(.02, 6, 5), skin, .115, -.01, 0); for (const z of [-.045, .045]) add(hd, new THREE.SphereGeometry(.012, 6, 5), dark, .102, .025, z); for (const z of [-.11, .11]) add(hd, new THREE.SphereGeometry(.026, 6, 5), skin, 0, 0, z);
    const H0 = this.hairs = { short: new THREE.Group(), pony: new THREE.Group(), long: new THREE.Group(), bun: new THREE.Group() }; for (const k in H0) hd.add(H0[k]); add(H0.pony, new THREE.SphereGeometry(.034, 8, 6), cap, -.118, .03, 0); add(H0.pony, new THREE.SphereGeometry(.05, 10, 8), hair, -.165, -.03, 0, 0, 0, -.35, .9, 1.5, .9); add(H0.pony, new THREE.SphereGeometry(.042, 10, 8), hair, -.185, -.14, 0, 0, 0, .05, .85, 2, .85); add(H0.long, new THREE.SphereGeometry(.12, 14, 10), hair, -.05, -.06, 0, 0, 0, .12, .8, 1.35, 1.1); add(H0.long, new THREE.SphereGeometry(.1, 12, 8), hair, -.075, -.17, 0, 0, 0, .1, .6, 1.1, 1.15); add(H0.bun, new THREE.SphereGeometry(.052, 10, 8), hair, -.13, .06, 0);
    const hats = this.hats = {}, hat = n => { const g = hats[n] = new THREE.Group(); hd.add(g); return g; }; let h1 = hat('cap'); add(h1, new THREE.SphereGeometry(.127, 14, 8, 0, 6.3, 0, 1.45), cap, 0, .035, 0, 0, 0, -.12); add(h1, CYL(.1, .1, .016, 12), cap, .13, .05, 0, 0, 0, -.2); add(h1, new THREE.SphereGeometry(.016, 6, 5), cap, .012, .162, 0);
    h1 = hat('visor'); add(h1, new THREE.CylinderGeometry(.127, .127, .045, 16, 1, true), cap, 0, .06, 0, 0, 0, -.12).material.side = THREE.DoubleSide; add(h1, CYL(.105, .105, .016, 12), cap, .13, .05, 0, 0, 0, -.2);
    h1 = hat('bucket'); add(h1, CYL(.105, .128, .11, 14), cap, 0, .11, 0); add(h1, CYL(.125, .2, .055, 16), cap, 0, .045, 0);
    h1 = hat('flat'); add(h1, new THREE.SphereGeometry(.15, 14, 7, 0, 6.3, 0, 1.57), cap, .015, .062, 0, 0, 0, -.14, 1.08, .5, 1); add(h1, CYL(.09, .09, .016, 12), cap, .12, .055, 0, 0, 0, -.3);
    h1 = hat('beanie'); add(h1, new THREE.SphereGeometry(.13, 14, 8, 0, 6.3, 0, 1.5), cap, 0, .04, 0, 0, 0, 0, 1, 1.2, 1); add(h1, CYL(.134, .134, .05, 16), shoe, 0, .045, 0); add(h1, new THREE.SphereGeometry(.042, 8, 6), shoe, 0, .215, 0);
    const S = [X + .2, 1.4, 0], B = new V3(-S[0], -S[1], 0), len = B.length(), hand = B.clone().multiplyScalar(.63 / len); this.axis = B.clone().normalize().cross(new V3(0, 0, 1)).normalize();
    const A = this.arms = new THREE.Group(); A.position.set(...S); G.add(A); const h = [hand.x, hand.y, 0]; for (const s of [-1, 1]) { const el = [hand.x * .5 - .05, hand.y * .48, s * .14]; rod([-.02, 0, s * .2], el, .062, .05, shirt, A); rod(el, h, .042, .038, skin, A); }
    const C = this.wrist = new THREE.Group(); C.position.copy(hand); A.add(C); const tip = B.clone().sub(hand), gr = tip.clone().multiplyScalar(-.12); const gl = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), shoe); C.add(gl); rod([gr.x, gr.y, 0], [tip.x * .2, tip.y * .2, 0], .015, .013, dark, C); rod([tip.x * .2, tip.y * .2, 0], [tip.x * .97, tip.y * .97, 0], .008, .006, steel, C);
    this.heads = { wood: new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 8), dark), iron: new THREE.Mesh(new THREE.BoxGeometry(.085, .055, .02), steel), putt: new THREE.Mesh(new THREE.BoxGeometry(.11, .03, .045), steel) }; this.heads.wood.scale.set(1, .6, .9); for (const k in this.heads) { const m = this.heads[k]; m.position.set(tip.x - .015, tip.y + .035, .085); m.castShadow = true; C.add(m); }
    this.scene.add(G); this.pose(0);
  }
  setLook(l) { for (const k in this.mats) this.mats[k].color.set(LOOK[k][l[k]] ?? LOOK[k][0]); for (const k in this.hats) this.hats[k].visible = k === l.hat; const f = l.sex === 'f', z = f ? .95 : 1, b = l.bottom || 'long'; this.golfer.scale.set(l.left ? -z : z, z, z); this.thigh.color.set(LOOK[b === 'skirt' ? 'skin' : 'legs'][l[b === 'skirt' ? 'skin' : 'legs']]); this.shin.color.set(LOOK[b === 'long' ? 'legs' : 'skin'][l[b === 'long' ? 'legs' : 'skin']]); this.skirt.visible = b === 'skirt'; this.hip.scale.set(f ? 1.02 : .95, .8, f ? 1.32 : 1.2); this.trunk[0].scale.set(f ? .84 : 1, 1, f ? 1.12 : 1.36); this.trunk[1].scale.set(f ? .92 : 1, 1, f ? 1.2 : 1.4); this.yoke.scale.z = f ? .86 : 1; for (const k in this.hairs) this.hairs[k].visible = k === (l.style || 'short'); this.ball.material.color.set(LOOK.ball[l.ball]); this.ball.material.emissive.set(LOOK.ball[l.ball]).multiplyScalar(.35); }
  // Balls belonging to the players who are waiting
  setOthers(list) { this.others.forEach((m, i) => { const o = list[i]; m.visible = !!o; if (o) { m.position.set(o.x, this.w3.height(o.x, o.z) + .036, o.z); m.material.color.set(LOOK.ball[o.c]); m.material.emissive.set(LOOK.ball[o.c]).multiplyScalar(.35); } }); }
  pose(a, wrist = a * .62) { this.arms.quaternion.setFromAxisAngle(this.axis, a); this.wrist.quaternion.setFromAxisAngle(this.axis, wrist); this.torso.rotation.y = -a * .4; this.head.rotation.y = a > 0 ? a * .36 : a * -.12; }
  setGolfer(x, y, z, aim, club) { this.golfer.position.set(x, y, z); this.golfer.rotation.y = -aim; this.golfer.visible = true; this.heads.wood.visible = !!club.wood; this.heads.putt.visible = !!club.putt; this.heads.iron.visible = !club.wood && !club.putt; }
  // ---------- weather ----------
  buildParticles() {
    const n = 1500, p = [], e = []; for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()]; p.push(...a, ...a); e.push(0, 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('e', new THREE.Float32BufferAttribute(e, 1));
    const U = this.pu = { uV: { value: new V3() }, uCol: { value: new THREE.Color() }, uA: { value: 0 }, uP: { value: 2 } };
    const vs = `attribute float e;uniform vec3 uV;uniform float uT,uP;varying float a;void main(){vec3 B=vec3(26.,16.,26.),q=position*B+uV*uT;q=mod(q-cameraPosition,B)-B*.5;a=1.-e*.8;q+=cameraPosition-uV*e*.035;vec4 m=viewMatrix*vec4(q,1.);gl_PointSize=min(uP*9./max(1.,-m.z),uP*3.);gl_Position=projectionMatrix*m;}`;
    this.rainM = new THREE.LineSegments(g, this.shader(vs, `uniform vec3 uCol;uniform float uA;varying float a;void main(){gl_FragColor=vec4(uCol,uA*a);`, { transparent: true, depthWrite: false }, U));
    this.dustM = new THREE.Points(g, this.shader(vs, `uniform vec3 uCol;uniform float uA;varying float a;void main(){gl_FragColor=vec4(uCol,uA*smoothstep(.5,.1,length(gl_PointCoord-.5)));`, { transparent: true, depthWrite: false }, U)); this.rainM.frustumCulled = this.dustM.frustumCulled = false; this.scene.add(this.rainM, this.dustM);
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(180), 3)); this.burst = new THREE.Points(bg, new THREE.PointsMaterial({ size: .16, transparent: true })); this.burst.frustumCulled = false; this.burst.visible = false; this.scene.add(this.burst); this.bv = [];
  }
  splash(x, y, z, c, power = 1) { this.bv = []; const p = this.burst.geometry.attributes.position; for (let i = 0; i < 60; i++) { p.setXYZ(i, x, y + .1, z); const a = Math.random() * 6.3, r = Math.random() * 1.8 * power; this.bv.push([Math.cos(a) * r, (1.5 + Math.random() * 4.5) * power, Math.sin(a) * r]); } p.needsUpdate = true; this.burst.material.color.set(c); this.burst.material.opacity = 1; this.burst.visible = true; }
  setWeather(W, wx, wz) {
    const L = this.w3.course.look, g = W.grey, lum = c => { const l = c.r * .3 + c.g * .5 + c.b * .2; return new THREE.Color(l, l * 1.03, l * 1.08); }, U = this.u, T = col(L.top), H = col(L.hor);
    U.uTop.value.copy(T.lerp(lum(T).multiplyScalar(1.05), g * .85)); U.uHor.value.copy(H.lerp(lum(H).multiplyScalar(.82), g * .85)); if (W.dust) U.uHor.value.lerp(col(0xd29a62), .75); if (W.ash) U.uHor.value.lerp(col(0x6b4f4c), .5); if (W.bolt) { U.uTop.value.multiplyScalar(.5); U.uHor.value.multiplyScalar(.7); }
    U.uCloud.value = W.cloud; U.uGrey.value = g; U.uFog.value = W.fog * 2; U.uSun.value.set(...L.sunDir).normalize(); U.uSunC.value.copy(col(L.sun)); this.scene.fog.color.copy(U.uHor.value); this.scene.fog.density = W.fog;
    this.sun.color.copy(col(L.sun)).lerp(col(0xffffff), g * .7); this.sunI = L.sunI * (1 - g * .72); this.ambI = L.ambI * (1 + g * .65); this.hemi.color.set(L.amb); this.hemi.groundColor.set(L.gnd); this.W = W; this.wind(wx, wz);
    this.rainM.visible = !!W.rain; this.dustM.visible = !!W.part; const P = this.pu; if (W.rain) { P.uCol.value.set(0xd5e2ea); P.uA.value = .3 + W.rain * .25; } if (W.part) { P.uCol.value.set(W.part[0]); P.uA.value = W.part[1]; P.uP.value = W.part[2] * this.dpr; }
  }
  wind(x, z) { this.u.uWind.value.set(x, z); const W = this.W; this.pu.uV.value.set(x * 1.1, W.rain ? -17 : W.part ? W.part[3] : -.25, z * 1.1); }
  // ---------- per frame ----------
  aimAt(pos, look, k) { if (k >= 1) { this.pos.copy(pos); this.look.copy(look); } else { this.pos.lerp(pos, k); this.look.lerp(look, k); } }
  frame(dt, focus) {
    this.t += dt; this.u.uT.value = this.t; const W = this.w3; if (!W) return;
    const minY = Math.max(W.shapeY(this.pos.x, this.pos.z) + .55, W.sea + 1); if (this.pos.y < minY) this.pos.y = minY;
    this.cam.position.copy(this.pos); this.cam.lookAt(this.look); this.shift = lerp(this.shift, this.shiftTo, 1 - Math.exp(-dt * 6)); this.shiftX = lerp(this.shiftX, this.shiftXTo, 1 - Math.exp(-dt * 6)); this.cam.setViewOffset(this.w, this.h, this.shiftX, this.shift, this.w, this.h); this.sky.position.copy(this.pos);
    if (this.birds) this.fly(dt);
    if (this.flames) this.flames.forEach((f, i) => { f.scale.set(1, .85 + .3 * Math.sin(this.t * 11 + i * 2) * Math.sin(this.t * 7.3 + i), 1); });
    this.flash = Math.max(0, (this.flash || 0) - dt * 3.5); this.sun.intensity = this.sunI + this.flash * 4; this.hemi.intensity = this.ambI + this.flash * 5;
    this.u.uFoc.value.copy(focus); const s = this.u.uSun.value; this.sun.position.set(focus.x + s.x * 130, focus.y + s.y * 130, focus.z + s.z * 130); this.sun.target.position.copy(focus);
    const w = this.u.uWind.value, wl = w.length(), a = Math.atan2(-w.y, w.x); this.cloth.rotation.y = a; const p = this.cloth.geometry.attributes.position, dr = clamp(1 - wl / 7) * .8; for (let i = 0; i < p.count; i++) { const f = i % 9 / 8; p.setX(i, f * .72 * (1 - dr * .45)); p.setZ(i, Math.sin(f * 6 - this.t * (4 + wl * .8)) * .07 * f * (1 + wl * .06)); p.setY(i, (i < 9 ? 2.37 : 1.91) - f * f * dr * .75); } p.needsUpdate = true;
    if (this.slope.visible) { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new V3(0, 1, 0), o = new V3(1, 1, 1); this.slopePts.forEach(([x, z, r, g], i) => { const f = (this.t * (.25 + g * 16) + i * .37) % 1 - .5, X = x + Math.sin(r) * f * .8, Z = z + Math.cos(r) * f * .8, k = (g < .006 ? .35 : .75) * Math.sin((f + .5) * 3.14); this.slope.setMatrixAt(i, m.compose(new V3(X, W.height(X, Z) + .03, Z), q.setFromAxisAngle(up, r), o.setScalar(k + .01))); }); this.slope.instanceMatrix.needsUpdate = true; }
    if (this.burst.visible) { const b = this.burst.geometry.attributes.position; this.bv.forEach((v, i) => { v[1] -= 9.8 * dt; b.setXYZ(i, b.getX(i) + v[0] * dt, b.getY(i) + v[1] * dt, b.getZ(i) + v[2] * dt); }); b.needsUpdate = true; if ((this.burst.material.opacity -= dt * .9) <= 0) this.burst.visible = false; }
    this.ball.scale.setScalar(clamp(this.ball.position.distanceTo(this.pos) * .13, 1, 9)); for (const o of this.others) if (o.visible) o.scale.setScalar(clamp(o.position.distanceTo(this.pos) * .13, 1, 9)); this.r.render(this.scene, this.cam);
    // drop resolution on phones that cannot keep up
    if (dt > .026) this.slow += dt; else this.slow = Math.max(0, this.slow - dt * .7); if (this.slow > 2.5 && this.dpr > 1) { this.slow = 0; if (this.dpr < 1.7) this.u.uHQ.value = 0; this.dpr = Math.max(1, this.dpr - .35); this.resize(); if (this.dpr <= 1.3) this.r.shadowMap.type = THREE.PCFShadowMap; }
  }
}
World.prototype.shapeY = function (x, z) { return this.inside(x, z) ? this.height(x, z) : this.shape(x, z); };
