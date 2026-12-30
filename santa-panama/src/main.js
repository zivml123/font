import * as THREE from 'three';
import { V3, lerp, clamp, smooth, noise3 } from './util.js';
import { makeSky, skyU } from './sky.js';
import { makeOcean } from './ocean.js';
import { buildWorld, G0, STRIP } from './world.js';
import { buildSleigh } from './sleigh.js';
import { makeFX } from './fx.js';
import { makePost } from './post.js';

export const DUR = 42;
const cr = (pts) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'catmullrom', .5); return u => u < 0 ? c.getPoint(0).add(c.getTangent(0).multiplyScalar(u * c.getLength())) : u > 1 ? c.getPoint(1).add(c.getTangent(1).multiplyScalar((u - 1) * c.getLength())) : c.getPoint(u); };
const off = (o, a, u, r) => o.p.clone().addScaledVector(o.fh, a).add(V3(0, u, 0)).addScaledVector(o.rh, r);
/* Shots: d duration, el sun elevation(deg), P(t) sleigh path, cam(t, o) → {p,l,f} */
const p1 = cr([[-6600, 1505, 900], [-6300, 1520, 860], [-6000, 1478, 800], [-5700, 1500, 760], [-5400, 1450, 700]]);
const p2 = cr([[-4560, 430, 2050], [-4950, 250, 1560], [-5260, 175, 1010], [-5420, 158, 560], [-5470, 170, 60], [-5380, 200, -480]]);
const p3 = cr([[-3500, 120, 1700], [-3000, 100, 1300], [-2300, 74, 900], [-1600, 62, 640], [-900, 74, 560], [-200, 98, 620]]);
const p4 = cr([[2250, 150, 1240], [1900, 95, 1080], [1550, 58, 950], [1200, 40, 860], [900, 30, 812], [760, 24, 802]]);
const TOUCH = 2.7, STOP = 5.6;
const p5 = t => { const u = clamp((STOP - t) / STOP, 0, 9), x = 392 + 330 * Math.pow(u, 2.1); const a = Math.max(0, TOUCH - t) / TOUCH; const b = t > TOUCH ? .5 * Math.abs(Math.sin((t - TOUCH) * 5.5)) * Math.exp(-(t - TOUCH) * 3.4) : 0; return V3(x, G0 + .1 + 24 * Math.pow(a, 1.75) + b, STRIP.z + 5 * Math.pow(a, 2)); };
const SHOTS = [
  { d: 8, el: 7, sun: [1, .66, .38], si: 3.4, exp: .60, night: .0, cl: [930, 1500, .74, 1], P: t => p1(t / 8), cam: (t, o) => { const u = smooth(0, 8, t); return { p: off(o, lerp(46, 15, u), lerp(9, 3.4, u), lerp(-34, -14.5, smooth(1, 8, t))), l: off(o, lerp(6, 6.5, u), 2.4, 0), f: lerp(40, 44, u) }; }, title: 0 },
  { d: 7, el: 4, sun: [1, .55, .28], si: 2.8, exp: .72, night: .32, cl: [900, 1500, .42, .9], P: t => p2(t / 7), cam: (t, o) => { const u = smooth(0, 7, t); return { p: off(o, lerp(-34, -25, u), lerp(12, 8, u), lerp(-9, 15, u)), l: off(o, 34, lerp(-6, -2, u), lerp(-4, -6, u)), f: 54 }; } },
  { d: 8, el: 1.8, sun: [1, .42, .17], si: 2.2, exp: .92, night: .62, cl: [900, 1450, .40, .85], P: t => p3(t / 8), cam: (t, o) => { const u = smooth(.5, 7.6, t); return { p: off(o, lerp(6, 34, u), lerp(3, 7, u), lerp(34, 19, u)), l: off(o, lerp(9, 2, u), lerp(6, 5, u), lerp(-4, -4, u)), f: lerp(48, 50, u) }; } },
  { d: 6, el: .4, sun: [1, .34, .13], si: 1.4, exp: 1.12, night: .82, cl: [900, 1450, .38, .8], P: t => p4(t / 6), cam: (t, o) => { const u = smooth(0, 6, t); return { p: off(o, lerp(-40, -25, u), lerp(15, 6, u), lerp(14, -8, u)), l: off(o, 40, lerp(-7, .5, u), lerp(-2, 0, u)), f: lerp(50, 55, u) }; } },
  { d: 7, el: -2.2, sun: [.5, .42, .6], si: .45, exp: 1.45, night: 1, cl: [900, 1450, .36, .7], P: p5, cam: (t, o) => { const u = smooth(0, 6, t); return { p: V3(o.p.x + lerp(20, 3, u), lerp(9.5, 7.4, u), STRIP.z + lerp(13, 15.5, u)), l: V3(o.p.x - lerp(2, 9, u), lerp(G0 + 3 + (o.p.y - G0) * .62, G0 + 3.6, u), STRIP.z - lerp(0, 1, u)), f: lerp(56, 52, u) }; }, touch: TOUCH, snow: .8 },
  { d: 6, el: -4.5, sun: [.4, .45, .8], si: .4, exp: 1.75, night: 1, cl: [900, 1450, .34, .6], P: t => p5(99), cam: (t, o) => { const u = smooth(1.1, 6, t), w = smooth(1.7, 5.6, t); return { p: V3(o.p.x + lerp(-2.6, 17, u), G0 + lerp(3.5, 7.2, u), STRIP.z + lerp(6.4, 17, u)), l: V3(o.p.x - lerp(-.1, 11, w), G0 + lerp(2.6, 10.5, w), STRIP.z - lerp(0, 14, w)), f: lerp(31, 60, u) }; }, snow: 1, fw: -1.0, wave: 1, title: 1 },
];
{ let a = 0; for (const s of SHOTS) { s.t0 = a; a += s.d; } }

export async function create(canvas, W, H, opt = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }); renderer.setSize(W, H, false); renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, W / H, .8, 45000);
  const sky = makeSky(renderer); scene.add(sky.dome); const world = buildWorld(); scene.add(world.group); const ocean = makeOcean(world.shoreTex, world.shoreRect); scene.add(ocean.mesh);
  const sl = buildSleigh(); sl.root.matrixAutoUpdate = false; scene.add(sl.root); const fx = makeFX(); scene.add(fx.grp);
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 10, far: 900 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06; scene.add(sun, sun.target); const hemi = new THREE.HemisphereLight(0x8fa8e0, 0xffb070, 0); scene.add(hemi); const fwL = new THREE.PointLight(0xffffff, 0, 0, 1.2); fwL.position.set(330, 90, 700); scene.add(fwL);
  const post = makePost(renderer, W, H, opt); world.pU.uH.value = fx.C.uH.value = H;
  // title cards
  await Promise.all([['Script', 'great-vibes-latin-400-normal'], ['Caps', 'cinzel-latin-400-normal']].map(async ([n, f]) => { const ff = new FontFace(n, `url(${new URL('../vendor/' + f + '.woff2', import.meta.url)})`); await ff.load(); document.fonts.add(ff); }));
  const titles = [['Navidad', 'SOBRE  PANAMÁ', .19], ['¡Feliz Navidad, Panamá!', 'OCEAN  REEF  ISLAND', .20]].map(([a, b, y]) => { const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; const g = c.getContext('2d'); g.textAlign = 'center'; g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 26; g.fillStyle = '#fff3d6'; g.font = `${a.length > 10 ? 150 : 190}px Script`; g.fillText(a, 960, 1080 * y); g.font = '40px Caps'; g.letterSpacing = '14px'; g.fillText(b, 967, 1080 * y + 88); g.fillText(b, 967, 1080 * y + 88); const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; return t; });
  const AZ = V3(-.9, 0, .42).normalize();
  SHOTS.forEach(s => { const e = s.el * Math.PI / 180; s.dir = V3(AZ.x * Math.cos(e), Math.sin(e), AZ.z * Math.cos(e)); s.col = new THREE.Color(...s.sun).multiplyScalar(s.si); });
  function setSun(s) { skyU.uSunDir.value.copy(s.dir); skyU.uSunCol.value.copy(s.el < 0 ? new THREE.Color(0, 0, 0) : s.col); skyU.uNight.value = s.night; }
  SHOTS.forEach(s => { setSun(s); s.sky = sky.bake(); skyU.tSky.value = s.sky; s.env = sky.env(); });
  const E = 1 / 240;
  function pose(s, t) { const a = s.P(t - E), b = s.P(t + E), p = s.P(t), d = b.clone().sub(a), v = d.length() / (2 * E); let f = v > .4 ? d.normalize() : V3(-1, 0, 0); if (s.P === p5 || s.wave) { f = V3(-1, 0, 0).lerp(f, .55 * smooth(1, 30, v)).normalize(); if (s.touch && t < TOUCH) f.y += .22 * smooth(TOUCH - 1.3, TOUCH - .25, t) , f.normalize(); } const fh = V3(f.x, 0, f.z).normalize(), rh = V3(-fh.z, 0, fh.x);
    return { p, f, fh, rh, v }; }
  const M4 = (s, t) => { const o = pose(s, t), a = pose(s, t - .25), b = pose(s, t + .25); const yaw = Math.atan2(a.fh.clone().cross(b.fh).y, a.fh.dot(b.fh)) / .5; const free = !(s.touch || s.wave); const bank = free ? clamp(yaw * 1.1, -.6, .6) + .05 * Math.sin(t * 1.1) : 0; const y = V3(0, 1, 0).applyAxisAngle(o.f, -bank), z = o.f.clone().cross(y).normalize(); y.copy(z).cross(o.f); const k = sl.scale; const m = new THREE.Matrix4().makeBasis(o.f, y, z).setPosition(o.p).scale(V3(k, k, k)); const dy = (b.f.y - a.f.y) / .5; const sp = Math.max(o.v, 20); return { o, m, bendZ: free ? clamp(-yaw * k / sp * .5 * 1.5, -.012, .012) : 0, bendY: free ? clamp(dy * k / sp * .5, -.01, .01) : 0 }; };
  function camAt(s, t) { if (globalThis.__cam) return { p: V3(...__cam[0]), l: V3(...__cam[1]), f: __cam[2] }; const o = pose(s, t), c = s.cam(t, o), n = (a, f) => (noise3(t * f + a, a * 3.1, s.t0) - .5); const k = s.wave ? .08 : .35; c.p.add(V3(n(1, 1.3), n(5, 1.6), n(9, 1.2)).multiplyScalar(k)); c.l.add(V3(n(13, 1.7), n(17, 1.9), n(21, 1.4)).multiplyScalar(k)); return c; }
  const setCam = (cam, c) => { cam.position.copy(c.p); cam.fov = c.f; cam.up.set(0, 1, 0); cam.lookAt(c.l); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  let cur = null, frame = 0; const pc = new THREE.PerspectiveCamera(50, W / H, .8, 45000), prevVP = new THREE.Matrix4();
  function render(T, fps = 24, shutter = .5) {
    T = clamp(T, 0, DUR - 1e-4); const s = SHOTS.findLast(q => T >= q.t0), t = T - s.t0, dt = 1 / fps;
    if (s !== cur) { cur = s; setSun(s); skyU.tSky.value = s.sky; scene.environment = s.env; const mo = s.el < 0; sun.color.setRGB(mo ? .45 : s.sun[0], mo ? .55 : s.sun[1], mo ? .95 : s.sun[2]); hemi.intensity = mo ? .16 : 0; sun.intensity = mo ? .35 : s.si * 1.25; post.uCl.uLay.value.set(...s.cl); post.uF.uExp.value = s.exp; fx.C.uExp.value = 1 / Math.max(.8, s.exp) * 1.0; fx.uS.uSnow.value = s.snow || 0; fx.setPath(q => { const o = pose(s, q); return o; }, -4, s.d + .1); fx.uT.uTouch.value = s.touch ?? 99; fx.uT.uGround.value = s.touch || s.wave ? G0 : 0; fx.uT.uAmt.value = s.wave ? .0 : 1; world.group.userData.treeLight.intensity = 900 * s.night; ocean.u.uSea.value = s.t0 < 20 ? .8 : 1; }
    const c = camAt(s, t); setCam(pc, camAt(s, t - dt)); prevVP.multiplyMatrices(pc.projectionMatrix, pc.matrixWorldInverse); setCam(camera, c);
    const A = M4(s, t), B = M4(s, t - dt); sl.root.matrix.copy(A.m); sl.root.matrixWorldNeedsUpdate = true;
    const wave = s.wave ? smooth(-.2, .5, t) : 0, gaitAmt = s.wave ? 0 : s.touch ? lerp(1, 0, smooth(STOP - 1.9, STOP - .1, t)) : 1; sl.update(T, { gaitAmt, bendZ: A.bendZ, bendY: A.bendY, wave, key: lerp(.35, 1, s.night) });
    fx.C.uTime.value = t; skyU.uTime.value = T; ocean.u.uC.value.set(camera.position.x, camera.position.y * .6, camera.position.z); fx.uS.uC.value.copy(camera.position);
    ocean.u.uGlow.value.copy(A.o.p).add(V3(0, 3, 0)); ocean.u.uGlowC.value.setRGB(1, .6, .25).multiplyScalar(1.4 * s.night);
    fx.uF.uF0.value = s.fw ?? 1e9; if (s.fw !== undefined) { const g = fx.glow(t); fwL.color.copy(g.c.multiplyScalar(1 / Math.max(g.g, .001))); fwL.intensity = 90 * g.g; } else fwL.intensity = 0;
    const ld = s.el < 0 ? V3(.62, .55, -.4).normalize() : V3(s.dir.x, Math.max(s.dir.y, .09), s.dir.z).normalize(); const tg = A.o.p.clone().addScaledVector(A.o.fh, 8); sun.target.position.copy(tg); sun.position.copy(tg).addScaledVector(ld, 420); 
    const sp = s.dir.clone().multiplyScalar(1000).add(camera.position).project(camera); const fv = camera.getWorldDirection(V3(0, 0, 0)).dot(s.dir) > 0 && s.el > 0; post.uF.uSunS.value.set(sp.x * .5 + .5, sp.y * .5 + .5, fv ? smooth(1.3, .9, Math.max(Math.abs(sp.x), Math.abs(sp.y))) : 0); post.uF.uSunC.value.copy(s.col);
    post.uCl.uFrame.value = frame++ % 64; post.uCl.uWind.value.set(9, 0, 4); post.uMb.uSh.value = shutter;
    let tx = 0; if (s.title === 0) { tx = smooth(1.0, 2.2, t) * (1 - smooth(5.2, 6.4, t)); post.uF.tT.value = titles[0]; } if (s.title === 1) { tx = smooth(2.9, 3.9, t); post.uF.tT.value = titles[1]; } post.uF.uText.value = tx;
    const cut = s.t0 ? smooth(0, .12, t + .05) : smooth(0, 1.1, t); post.uF.uFade.value = cut * (s.wave ? 1 - smooth(s.d - .8, s.d - .05, t) : 1);
    post.render(scene, camera, ocean, { refl: s.t0 > 0, hideInRefl: [], prevVP, prevObj: B.m, obj: A.m });
  }
  return { render, renderer, info: () => renderer.info.render };
}
