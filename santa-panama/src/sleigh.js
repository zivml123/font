import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { V3, lerp, clamp, smooth, rng, noise3, fbm, pbrLib, tri, ell, cap, ring, uni, disp, mesh, strut, colored } from './util.js';
const M = (o) => new THREE.MeshPhysicalMaterial(o);
const tube = (pts, r, n = 40, m = 8, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V3(...p)), closed), n, r, m, closed);
const at = (g, x, y, z) => g.translate(x, y, z);

function filigree() { // red lacquer + gold scrollwork: albedo + metalness/roughness
  const mk = (bg, fg, fg2) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);
    g.strokeStyle = fg; g.lineCap = 'round';
    const spiral = (x, y, r, dir, a0, w) => { g.beginPath(); for (let i = 0; i <= 80; i++) { const t = i / 80, a = a0 + dir * t * 11, q = r * (1 - t * .93); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.lineWidth = w; g.stroke(); };
    for (let i = 0; i < 6; i++) { const x = 90 + i * 168, s = i % 2 ? 1 : -1; spiral(x, 285 + s * 26, 58, s, s > 0 ? 3.1 : 0, 7); spiral(x + 62, 285 - s * 52, 27, -s, 2, 5);
      g.fillStyle = fg; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + 86 + Math.cos(k * 1.047) * 13, 285 + s * 10 + Math.sin(k * 1.047) * 13, 9, 5, k * 1.047, 0, 7); g.fill(); } }
    g.lineWidth = 5; for (const y of [185, 392]) { g.beginPath(); for (let x = 0; x <= 1024; x += 8) g.lineTo(x, y + Math.sin(x * .0368) * 7); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  };
  const map = mk('#a30b12', '#f4c25a'); map.colorSpace = THREE.SRGBColorSpace; return { map, mr: mk('rgb(0,70,0)', 'rgb(0,75,255)') };
}

import { hair } from './pelo.js';
export function buildSleigh() {
  const T = pbrLib(), root = new THREE.Group(), add = (g, m, p = root) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const gold = tri(M({ color: 0xf2b84b, metalness: 1, roughness: .24 }), T.lacquer, { scale: 3, normal: .15, albedo: .1 });
  const red = tri(M({ color: 0xb00d14, metalness: .1, roughness: .28, clearcoat: 1, clearcoatRoughness: .08 }), T.lacquer, { scale: 2, normal: .1, albedo: .15 });
  const F = filigree(); const panel = M({ map: F.map, metalnessMap: F.mr, roughnessMap: F.mr, metalness: 1, roughness: 1, clearcoat: 1, clearcoatRoughness: .06 });
  const leather = tri(M({ color: 0x3a1a10, roughness: .6 }), T.rock, { scale: 4, normal: .3 });
  // body
  const top = [[-1.62, 1.62], [-1.45, 1.55], [-1.2, 1.3], [-.75, 1.05], [-.2, .9], [.4, .84], [.9, .95], [1.25, 1.2], [1.42, 1.5], [1.6, 1.62]], bot = [[1.66, 1.42], [1.58, 1.05], [1.3, .68], [.85, .46], [.2, .38], [-.7, .38], [-1.2, .5], [-1.52, .85], [-1.68, 1.3]];
  const prof = new THREE.CatmullRomCurve3([...top, ...bot].map(p => V3(p[0], p[1], 0)), true, 'catmullrom', .5).getPoints(120);
  const shape = new THREE.Shape(prof.map(p => new THREE.Vector2(p.x, p.y)));
  for (const s of [-1, 1]) {
    const g = new THREE.ExtrudeGeometry(shape, { depth: .06, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 2, curveSegments: 1 }); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * .55, uv.getY(i) * .62 + .02);
    add(at(g, 0, 0, s * .66 - .03), panel);
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(prof.filter((_, i) => i % 3 === 0).map(p => V3(p.x, p.y, s * .7)), true), 140, .034, 8, true), gold);
    // runners
    const run = [[-1.95, .16], [-1.7, .03], [-1.2, 0], [0, 0], [1.2, 0], [1.8, .1], [2.2, .42], [2.25, .82], [1.98, 1.02], [1.76, .86], [1.86, .68]];
    add(tube(run.map(p => V3(p[0], p[1], s * .74)), .042, 90, 8), gold);
    for (const x of [-1.1, -.1, .9]) { add(tube([[x, .02, s * .74], [x + .1, .2, s * .72], [x - .05, .42, s * .62]], .03, 12, 6), gold); add(at(new THREE.SphereGeometry(.05, 12, 8), x + .09, .2, s * .72), gold); }
    add(strut(V3(1.75, .1, s * .74), V3(1.3, .72, s * .66), .045), gold);
  }
  const sweep = (pts, m, w = .66) => { const P = [], I = [], U = []; pts.forEach((p, i) => { P.push(p[0], p[1], -w, p[0], p[1], w); U.push(0, i / 8, 1, i / 8); if (i) { const a = i * 2 - 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const mm = m.clone(); mm.onBeforeCompile = m.onBeforeCompile; mm.customProgramCacheKey = m.customProgramCacheKey; mm.side = THREE.DoubleSide; return add(g, mm); };
  const curvePts = (a, n = 30) => new THREE.CatmullRomCurve3(a.map(p => V3(p[0], p[1], 0))).getPoints(n).map(p => [p.x, p.y]);
  sweep(curvePts([...bot].reverse().concat([[1.6, 1.62]])), red); sweep(curvePts([[-1.68, 1.3], [-1.62, 1.6]]), red);
  add(tube([[1.6, 1.63, -.7], [1.62, 1.66, 0], [1.6, 1.63, .7]], .04, 12, 8), gold); add(tube([[-1.62, 1.63, -.7], [-1.64, 1.68, 0], [-1.62, 1.63, .7]], .04, 12, 8), gold);
  add(mesh(uni(.08, ell(-.1, .66, 0, .38, .12, .58), ell(-.42, .98, 0, .13, .36, .58)), [-.7, .45, -.7], [.4, 1.45, .7], .03), leather);
  // lanterns
  const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 4.6, 1.5) });
  for (const s of [-1, 1]) { add(at(new THREE.SphereGeometry(.075, 16, 12), 1.55, 1.24, s * .84), glow); add(at(new THREE.CylinderGeometry(.03, .1, .07, 8), 1.55, 1.35, s * .84), gold); add(at(new THREE.CylinderGeometry(.09, .05, .05, 8), 1.55, 1.14, s * .84), gold); add(strut(V3(1.5, 1.38, s * .68), V3(1.55, 1.38, s * .86), .025), gold); }
  // garland of lights
  const bulbs = []; [[1.0, .9, .6], [.3, 1, .4], [1.0, .25, .15], [.35, .6, 1]].forEach((c, k) => { const gs = []; for (let i = k; i < 34; i += 4) { const p = new THREE.CatmullRomCurve3(top.map(q => V3(q[0], q[1], 0))).getPoint(i / 33); for (const s of [-1, 1]) gs.push(at(new THREE.SphereGeometry(.028, 8, 6), p.x, p.y - .06 + .025 * Math.sin(i * 1.9), s * .735)); } const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(...c).multiplyScalar(5) }); add(mergeGeometries(gs), m).castShadow = false; bulbs.push(m); });
  // sack + presents
  const fold = (x, y, z) => .022 * Math.sin(Math.atan2(z, x + 1.05) * 13 + 3 * noise3(x * 4, y * 4, z * 4)) * smooth(1.2, 1.75, y) + .03 * (noise3(x * 5, y * 5, z * 5) - .5);
  add(mesh(disp(uni(.15, ell(-1.05, 1.15, 0, .42, .6, .52), cap([-1.05, 1.6, 0], [-1.02, 1.86, 0], .24, .1), ell(-1.0, 2.0, 0, .2, .1, .2)), fold), [-1.65, .45, -.7], [-.45, 2.2, .7], .03), tri(M({ color: 0x5c3218, roughness: .9 }), T.cloth, { scale: 3, normal: .7 }));
  add(new THREE.TorusGeometry(.12, .025, 8, 20).rotateX(1.57).translate(-1.02, 1.86, 0), gold);
  const r = rng(5); [[-.72, 1.32, .42, .26, 0x1d7a3a], [-.75, 1.3, -.42, .28, 0x1a4fa0], [-1.38, 1.6, .38, .24, 0xd8d2c4], [-1.4, 1.6, -.36, .22, 0xa11b2b], [.75, .72, .36, .28, 0x1a4fa0], [.75, .7, -.3, .3, 0x1d7a3a]].forEach(([x, y, z, s, c]) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(r() - .5, r() * 3, (r() - .5) * .6); add(new THREE.BoxGeometry(s, s, s), tri(M({ color: c, roughness: .35, clearcoat: .6 }), T.lacquer, { scale: 4, normal: .3 }), g); add(new THREE.BoxGeometry(s * 1.02, s * 1.02, s * .18), gold, g); add(new THREE.BoxGeometry(s * .18, s * 1.02, s * 1.02), gold, g); for (const q of [-1, 1]) add(new THREE.TorusGeometry(s * .17, s * .045, 6, 14).rotateY(q * .6).translate(q * s * .15, s * .62, 0), gold, g); root.add(g); });

  /* ---- Santa ---- */
  const santa = new THREE.Group(); santa.position.set(-.05, .68, 0); root.add(santa);
  const coatM = tri(M({ color: 0x7d0a10, roughness: .92, sheen: 1, sheenRoughness: .45, sheenColor: new THREE.Color(.34, .05, .04) }), T.cloth, { scale: 7, normal: .45, albedo: .55 });
  const furM = tri(M({ color: 0xb9b2a6, roughness: 1, sheen: 1, sheenRoughness: .6, sheenColor: new THREE.Color(.4, .4, .4) }), T.fur, { scale: 5, normal: .8, albedo: .35 });
  const beardM = tri(M({ color: 0x9a948b, roughness: .9, sheen: .6, sheenColor: new THREE.Color(.4, .4, .42) }), T.fur, { scale: 3, normal: .6, albedo: .3 });
  const hairM = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .55, side: THREE.DoubleSide, sheen: .35, sheenColor: new THREE.Color(.4, .4, .4) });
  const fuzz = (o, n, op) => { const h = add(hair(o.geometry, n, op), hairM, o.parent); h.castShadow = false; return h; };
  const skin = tri(M({ vertexColors: true, roughness: .52, sheen: .5, sheenRoughness: .4, sheenColor: new THREE.Color(.35, .1, .06) }), T.rock, { scale: 16, normal: .16, albedo: .22 });
  const black = tri(M({ color: 0x14100e, roughness: .62 }), T.rock, { scale: 5, normal: .15 });
  const wr = (x, y, z) => .02 * (noise3(x * 9, y * 14, z * 9) - .5) + .012 * Math.sin(y * 40 + 8 * noise3(x * 5, y * 3, z * 5));
  const fz = (x, y, z) => .010 * (noise3(x * 45, y * 45, z * 45) - .5) + .004 * (noise3(x * 90, y * 90, z * 90) - .5);
  add(mesh(disp(uni(.12, ell(.08, .42, 0, .33, .36, .36), ell(0, .74, 0, .25, .24, .31), ell(0, .16, 0, .36, .16, .38), cap([.05, .12, .15], [.5, .2, .19], .15, .125), cap([.05, .12, -.15], [.5, .2, -.19], .15, .125), cap([.5, .2, .19], [.56, -.02, .19], .125, .11), cap([.5, .2, -.19], [.56, -.02, -.19], .125, .11)), wr), [-.5, -.2, -.6], [.8, 1.1, .6], .02), coatM, santa);
  add(mesh(uni(.05, cap([.57, -.05, .19], [.58, -.24, .19], .11), cap([.58, -.27, .19], [.76, -.29, .19], .09, .075), cap([.57, -.05, -.19], [.58, -.24, -.19], .11), cap([.58, -.27, -.19], [.76, -.29, -.19], .09, .075)), [.4, -.42, -.35], [.92, .12, .35], .02), black, santa);
  fuzz(add(mesh(disp(uni(.03, ring(.02, .13, 0, .4, .41, .06), ring(.02, .95, 0, .15, .19, .06), cap([.39, .2, 0], [.41, .45, 0], .045), cap([.41, .45, 0], [.23, .88, 0], .045)), fz), [-.52, 0, -.55], [.6, 1.08, .55], .014), furM, santa), 34000, { len: .034, w: .0011, lift: 1.4, flow: (x, y, z) => [noise3(x * 30, y * 30, z * 30) - .5, noise3(x * 30 + 9, y * 30, z * 30) - .6, noise3(x * 30, y * 30 + 9, z * 30) - .5], color: [.86, .83, .77], seed: 3 });
  add(mesh(ring(.075, .43, 0, .335, .365, .036), [-.35, .34, -.45], [.5, .52, .45], .014), black, santa);
  { const b = new THREE.TorusGeometry(.065, .016, 6, 4).rotateZ(.785).rotateY(1.57); add(at(b, .455, .43, 0), gold, santa); }
  const head = new THREE.Group(); head.position.set(.03, 1.0, 0); santa.add(head);
  const cut = (f, g, k) => (x, y, z) => { const a = f(x, y, z), b = -g(x, y, z), h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * .25; };
  let faceS = uni(.03, ell(.02, .15, 0, .148, .19, .132), cap([.15, .205, 0], [.192, .13, 0], .016, .021), ell(.2, .114, 0, .027, .024, .025), ell(.184, .108, .021, .017, .015, .013), ell(.184, .108, -.021, .017, .015, .013), ell(.128, .105, .066, .042, .036, .036), ell(.128, .105, -.066, .042, .036, .036), cap([.142, .205, .022], [.12, .208, .085], .017, .013), cap([.142, .205, -.022], [.12, .208, -.085], .017, .013), ell(.01, .13, .135, .025, .042, .02), ell(.01, .13, -.135, .025, .042, .02), ell(.155, .02, 0, .025, .014, .035));
  faceS = cut(faceS, uni(.001, ell(.176, .164, .05, .03, .019, .027), ell(.176, .164, -.05, .03, .019, .027)), .03);
  faceS = disp(faceS, (x, y, z) => { const az = Math.abs(z), fo = smooth(.215, .235, y) * smooth(.09, .05, az) * .0016 * Math.sin(y * 420 + 2 * noise3(z * 30, 1, 1)), cf = smooth(.078, .09, az) * smooth(.12, .1, az) * smooth(.13, .15, y) * smooth(.19, .175, y) * .0014 * Math.sin(Math.atan2(y - .162, az - .05) * 26), bag = -.0022 * Math.exp(-(((y - .138) / .006) ** 2) - (((az - .05) / .024) ** 2)); return fo + cf + bag * -1; });
  add(mesh(faceS, [-.2, -.08, -.18], [.27, .37, .18], .0058, (x, y, z) => { const az = Math.abs(z), bl = Math.exp(-(((x - .2) ** 2 + (y - .112) ** 2 + z * z) * 900)) * .9 + Math.exp(-(((x - .16) ** 2 + (y - .1) ** 2 + (az - .068) ** 2) * 700)) * .75, soc = Math.exp(-(((y - .16) / .022) ** 2 + ((az - .05) / .03) ** 2)) * .5, lip = Math.exp(-(((y - .02) / .012) ** 2 + (z / .035) ** 2)) * smooth(.14, .16, x), n = noise3(x * 90, y * 90, z * 90) - .5; const q = clamp(bl), l = clamp(lip); return [.62 - .05 * soc + .04 * n - .1 * l, .36 - .13 * q - .07 * soc + .04 * n - .16 * l, .255 - .115 * q - .05 * soc + .035 * n - .1 * l]; }), skin, head);
  const eyeW = M({ color: 0xffffff, roughness: .08, clearcoat: 1 }), iris = M({ color: 0x2a1508, roughness: .05, clearcoat: 1 });
  { const sk = M({ color: new THREE.Color(.5, .27, .19), roughness: .5 }), blue = M({ color: 0x35586e, roughness: .25, clearcoat: 1 }), pup = M({ color: 0x020202, roughness: .05, clearcoat: 1 }); eyeW.color.set(0xd9d0c8);
    for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(.142, .163, s * .05); e.rotation.y = -s * .1; head.add(e); add(new THREE.SphereGeometry(.0205, 24, 18), eyeW, e); add(new THREE.SphereGeometry(.0092, 20, 14).scale(.35, 1, 1).translate(.0186, -.0005, 0), blue, e); add(new THREE.SphereGeometry(.0045, 14, 10).scale(.35, 1, 1).translate(.0211, -.0005, 0), pup, e); add(new THREE.SphereGeometry(.0013, 8, 6).translate(.0226, .0032, -.0026), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.6) }), e);
      add(new THREE.SphereGeometry(.0226, 28, 14, 0, 6.2832, 0, 1.25).rotateZ(-.12), sk, e); add(new THREE.SphereGeometry(.0222, 28, 14, 0, 6.2832, 2.0, 1.14).rotateZ(.1), sk, e); } }
  const strands = (x, y, z) => .007 * Math.sin(Math.atan2(z, x) * 30 + 9 * noise3(x * 7, y * 6, z * 7) + y * 16) + .022 * (noise3(x * 26, y * 11, z * 26) - .5) + .012 * (noise3(x * 60, y * 22, z * 60) - .5);
  fuzz(add(mesh(disp(uni(.05, ell(.09, -.045, 0, .11, .1, .15), ell(.14, -.13, 0, .11, .16, .14), ell(.17, -.26, 0, .08, .14, .09), cap([-.01, .22, .135], [.08, -.03, .13], .022, .055), cap([-.01, .22, -.135], [.08, -.03, -.13], .022, .055), ell(-.09, .08, 0, .1, .12, .14)), strands), [-.26, -.45, -.27], [.36, .25, .27], .0105), beardM, head), 26000, { len: .115, w: .0009, lift: .42, seg: 5, curl: .03, flow: (x, y, z) => [.25, -1, -z * 1.2], color: [.84, .82, .78], vary: .32, seed: 6 });
  fuzz(add(mesh(disp(uni(.012, cap([.212, .068, .018], [.2, .04, .095], .036, .024), cap([.212, .068, -.018], [.2, .04, -.095], .036, .024), cap([.2, .04, .095], [.175, .07, .145], .024, .008), cap([.2, .04, -.095], [.175, .07, -.145], .024, .008), cap([.166, .212, .03], [.142, .207, .085], .011, .007), cap([.166, .212, -.03], [.142, .207, -.085], .011, .007)), (x, y, z) => .005 * Math.sin(z * 170 + y * 90)), [.1, -.02, -.18], [.28, .25, .18], .0065), beardM, head), 7000, { len: .042, w: .0007, lift: .5, curl: .02, flow: (x, y, z) => y > .15 ? [.4, .25, Math.sign(z) * 1] : [.25, -.35, Math.sign(z) * 1], color: [.88, .86, .82], vary: .28, seed: 7 });
  add(mesh(disp(uni(.05, cap([.0, .27, 0], [-.03, .41, -.02], .155, .115), cap([-.03, .41, -.02], [-.09, .52, -.09], .115, .075), cap([-.09, .52, -.09], [-.15, .49, -.22], .075, .05), cap([-.15, .49, -.22], [-.17, .36, -.29], .05, .035)), (x, y, z) => wr(x, y, z) * .45), [-.35, .1, -.42], [.25, .68, .25], .015), coatM, head);
  fuzz(add(mesh(disp(uni(.02, ring(.0, .283, 0, .152, .15, .036, .1), ell(-.175, .3, -.3, .065, .065, .065)), fz), [-.3, .16, -.42], [.25, .4, .25], .011), furM, head), 22000, { len: .03, w: .0009, lift: 1.4, flow: (x, y, z) => [noise3(x * 30, y * 30, z * 30) - .5, noise3(x * 30 + 9, y * 30, z * 30) - .6, noise3(x * 30, y * 30 + 9, z * 30) - .5], color: [.86, .83, .77], seed: 4 });
  const arm = (s) => {
    const sh = new THREE.Group(); sh.position.set(0, .84, s * .27); santa.add(sh); const fo = new THREE.Group(); fo.position.set(.33, 0, 0); sh.add(fo);
    add(mesh(disp(uni(.05, ell(0, 0, 0, .12, .12, .11), cap([0, 0, 0], [.33, 0, 0], .11, .09)), wr), [-.16, -.16, -.16], [.46, .16, .16], .018), coatM, sh);
    add(mesh(disp(cap([0, 0, 0], [.24, 0, 0], .092, .082), wr), [-.13, -.13, -.13], [.36, .13, .13], .018), coatM, fo);
    fuzz(add(mesh(disp((x, y, z) => ring(0, .25, 0, .075, .075, .043)(y, x, z), fz), [.16, -.16, -.16], [.35, .16, .16], .012), furM, fo), 11000, { len: .028, w: .001, lift: 1.4, flow: (x, y, z) => [noise3(x * 30, y * 30, z * 30) - .5, noise3(x * 30 + 9, y * 30, z * 30) - .6, noise3(x * 30, y * 30 + 9, z * 30) - .5], color: [.86, .83, .77], seed: 5 });
    add(mesh(uni(.025, ell(.36, 0, 0, .085, .05, .07), cap([.4, 0, -.03], [.47, 0, -.035], .026), cap([.4, 0, 0], [.485, 0, 0], .027), cap([.4, 0, .03], [.47, 0, .035], .026), cap([.33, .01, -s * .05], [.4, .02, -s * .1], .026, .022)), [.24, -.1, -.16], [.55, .1, .16], .011), black, fo);
    return { sh, fo };
  };
  const armL = arm(-1), armR = arm(1);

  /* ---- Reindeer: skinned SDF body, instanced, gallop in the vertex shader ---- */
  const legs = [{ h: [.42, .98], k: [.45, .53], f: [.42, .06], r: [.115, .052, .036], z: .125, ph: 0 }, { h: [.42, .98], k: [.45, .53], f: [.42, .06], r: [.115, .052, .036], z: -.125, ph: .55 }, { h: [-.5, 1.02], k: [-.6, .54], f: [-.52, .06], r: [.15, .055, .038], z: .125, ph: 3.0 }, { h: [-.5, 1.02], k: [-.6, .54], f: [-.52, .06], r: [.15, .055, .038], z: -.125, ph: 3.5 }];
  const ls = legs.flatMap(l => [cap([l.h[0], l.h[1], l.z], [l.k[0], l.k[1], l.z], l.r[0], l.r[1]), cap([l.k[0], l.k[1], l.z], [l.f[0], l.f[1], l.z], l.r[1] * .9, l.r[2]), cap([l.f[0] + .01, .05, l.z], [l.f[0] + .05, .025, l.z], .046, .042)]);
  const body = uni(.11, ell(.33, 1.13, 0, .33, .27, .215), ell(-.38, 1.14, 0, .34, .25, .21), cap([.3, 1.13, 0], [-.35, 1.15, 0], .23), cap([.52, 1.2, 0], [.86, 1.58, 0], .175, .1), cap([.4, 1.0, 0], [.66, 1.25, 0], .17, .13), ell(-.76, 1.28, 0, .1, .07, .055));
  const headS = uni(.045, cap([.92, 1.68, 0], [1.2, 1.58, 0], .1, .062), ell(1.25, 1.555, 0, .065, .055, .056), ell(.93, 1.7, 0, .12, .1, .09), cap([.88, 1.75, .07], [.8, 1.81, .24], .038, .012), cap([.88, 1.75, -.07], [.8, 1.81, -.24], .038, .012));
  const all = disp(uni(.06, body, headS, ...ls), (x, y, z) => .016 * (noise3(x * 22, y * 40, z * 40) - .5) + (x > .4 && x < .85 && y < 1.5 ? .03 * (noise3(x * 30, y * 9, z * 30) - .5) : 0));
  const rg = mesh(all, [-.95, -.05, -.34], [1.4, 1.92, .34], .02, (x, y, z) => {
    const br = [.2, .098, .046], cr = [.66, .53, .38], dk = [.03, .022, .02]; const mixc = (a, b, t) => a.map((v, i) => lerp(v, b[i], clamp(t))); const n = noise3(x * 9, y * 9, z * 9) - .5;
    let c = mixc(br, cr, smooth(1.02, .88, y + n * .08) * smooth(.75, .85, y) * .8 + smooth(.45, .75, x) * smooth(1.55, 1.3, y) * smooth(.95, 1.05, y) * .9); c = mixc(c, cr, smooth(-.7, -.76, x) * .9);
    c = mixc(c, [.11, .055, .03], smooth(.6, .4, y)); c = mixc(c, dk, smooth(.1, .08, y)); c = mixc(c, cr, smooth(1.15, 1.2, x) * .7 * smooth(1.6, 1.55, y)); return mixc(c, dk, smooth(1.275, 1.295, x)); });
  { const p = rg.attributes.position, A = [], B = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = legs[(x > -.1 ? 0 : 2) + (z > 0 ? 0 : 1)], c = Math.min(cap([l.h[0], l.h[1], l.z], [l.k[0], l.k[1], l.z], l.r[0], l.r[1])(x, y, z), cap([l.k[0], l.k[1], l.z], [l.f[0], l.f[1], l.z], l.r[1], l.r[2])(x, y, z)); const near = y < .78 ? 1 : smooth(.12, .02, c); A.push(...l.h, ...l.k); B.push(near * smooth(l.h[1] + .06, l.h[1] - .26, y), smooth(l.k[1] + .06, l.k[1] - .06, y) * (y < .78 ? 1 : 0), l.ph, x > -.1 ? 1 : -1); } rg.setAttribute('aLegA', new THREE.Float32BufferAttribute(A, 4)); rg.setAttribute('aLegB', new THREE.Float32BufferAttribute(B, 4)); }
  const gait = { uGait: { value: 1 }, uPhase: { value: 0 } };
  const gHead = `attribute vec4 aLegA; attribute vec4 aLegB; attribute float aPh; uniform float uGait,uPhase; mat2 rR(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
   void legAng(out float a,out float b){ float p=uPhase+aPh+aLegB.z; a=uGait*(.68*sin(p)+.12*aLegB.w); b=-uGait*(aLegB.w>0.? .25+.85*max(0.,cos(p)) : .35+.75*max(0.,cos(p+.4))); }\n`;
  const gPos = `{float a,b; legAng(a,b); vec2 q=transformed.xy; q=mix(q,aLegA.zw+rR(b)*(q-aLegA.zw),aLegB.y); q=mix(q,aLegA.xy+rR(a)*(q-aLegA.xy),aLegB.x); transformed.xy=q;}\n`;
  const gNor = `{float a,b; legAng(a,b); objectNormal.xy=rR(b*aLegB.y+a*aLegB.x)*objectNormal.xy;}\n`;
  const deerM = tri(M({ vertexColors: true, roughness: .85, sheen: .7, sheenRoughness: .5, sheenColor: new THREE.Color(.3, .2, .12) }), T.fur, { scale: 2.6, normal: .55, albedo: .6, extra: { key: 'deer', vHead: gHead, vPos: gPos, vNormal: gNor, uniforms: gait } });
  const deer = new THREE.InstancedMesh(rg, deerM, 8); deer.castShadow = deer.receiveShadow = true; deer.frustumCulled = false; root.add(deer);
  const phs = new Float32Array(8).map((_, i) => (i >> 1) * .9 + (i & 1) * .5); rg.setAttribute('aPh', new THREE.InstancedBufferAttribute(phs, 1));
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = s => { Object.assign(s.uniforms, gait); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + gHead).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + gPos); }; deer.customDepthMaterial = dm;
  // antlers
  const ag = []; for (const s of [-1, 1]) { const m = [[.87, 1.76, s * .045], [.74, 1.98, s * .16], [.66, 2.22, s * .27], [.76, 2.46, s * .3], [.95, 2.62, s * .25]]; ag.push(tube(m, .02, 24, 7)); const br = [[[.83, 1.84, s * .08], [.98, 1.92, s * .1], [1.1, 2.04, s * .08]], [[.71, 2.06, s * .2], [.6, 2.14, s * .22], [.5, 2.28, s * .21]], [[.66, 2.26, s * .28], [.54, 2.42, s * .33], [.52, 2.56, s * .34]], [[.74, 2.43, s * .3], [.71, 2.58, s * .35], [.75, 2.7, s * .37]], [[.86, 2.55, s * .28], [.86, 2.68, s * .27], [.9, 2.78, s * .27]]]; br.forEach(b => ag.push(tube(b, .014, 10, 6))); }
  { const fg = hair(rg, 15000, { len: .05, w: .0021, lift: .28, seg: 2, curl: .01, vary: .35, seed: 9, flow: (x, y, z) => x > .5 && y > 1.2 ? [-.6, -1, 0] : y < .95 ? [-.15, -1, 0] : [-1, -.35, 0], mask: (x, y) => y > .5 ? 1 : .15, copy: ['aLegA', 'aLegB'] }); fg.setAttribute('aPh', rg.attributes.aPh); const fm = deerM.clone(); fm.onBeforeCompile = deerM.onBeforeCompile; fm.customProgramCacheKey = deerM.customProgramCacheKey; fm.side = THREE.DoubleSide; const o = new THREE.InstancedMesh(fg, fm, 8); o.instanceMatrix = deer.instanceMatrix; o.frustumCulled = false; root.add(o); }
  const inst = (g, m) => { const o = new THREE.InstancedMesh(g, m, 8); o.castShadow = true; o.frustumCulled = false; o.instanceMatrix = deer.instanceMatrix; root.add(o); return o; };
  inst(mergeGeometries(ag), tri(M({ color: 0x8a6a48, roughness: .7 }), T.fur, { scale: 4, normal: .4 }));
  inst(mergeGeometries([-1, 1].map(s => at(new THREE.SphereGeometry(.021, 12, 8), .99, 1.705, s * .083))), iris);
  const har = []; const band = (cx, cy, cz, ey, ez, tilt, r) => { const p = []; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; p.push(V3(cx + Math.cos(a) * ey * tilt, cy + Math.cos(a) * ey, cz + Math.sin(a) * ez)); } return tube(p, r, 40, 6, true); };
  har.push(band(.55, 1.24, 0, .24, .205, -.65, .028), band(.12, 1.13, 0, .255, .235, 0, .024), band(1.09, 1.62, 0, .088, .085, .3, .011)); for (const s of [-1, 1]) har.push(tube([[.6, 1.14, s * .21], [.1, 1.15, s * .245], [-.5, 1.17, s * .225], [-.85, 1.1, s * .25]], .018, 20, 6)); inst(mergeGeometries(har), tri(M({ color: 0x9c1218, roughness: .45, clearcoat: .4 }), T.rock, { scale: 6, normal: .2 }));
  const bells = []; for (let i = 0; i < 7; i++) { const a = 1.6 + i / 6 * 3.0; bells.push(at(new THREE.SphereGeometry(.034, 10, 8), .55 - Math.cos(a) * .24 * .65 + .035, 1.24 + Math.cos(a) * .25, Math.sin(a) * .225)); } inst(mergeGeometries(bells), gold);
  inst(mergeGeometries([.95, 1.6, 2.2, 4.1, 4.7, 5.35].map(a => at(new THREE.SphereGeometry(.017, 6, 5), .12, 1.13 + Math.cos(a) * .285, Math.sin(a) * .262))), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4, 1.6) })).castShadow = false;

  const reinM = tri(M({ color: 0x4a1a12, roughness: .5 }), T.rock, { scale: 6, normal: .2 }); const reins = [0, 1, 2, 3].map(() => { const o = add(new THREE.BufferGeometry(), reinM); o.frustumCulled = false; return o; });
  const light = new THREE.PointLight(0xffb060, 26, 40, 2); light.position.set(1.9, 2.0, 1.1); root.add(light); const l2 = new THREE.PointLight(0xffc890, 14, 30, 2); l2.position.set(1.2, 2.4, -1.6); root.add(l2);
  const l3 = new THREE.PointLight(0xffc080, 0, 40, 2); l3.position.set(7.5, 3.4, -2.2); root.add(l3); const S = 1.7; root.scale.setScalar(S); const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  /* pose: t, gait 0..1, bend yaw / pitch curvature, wave 0..1 */
  function update(t, { gaitAmt = 1, bendZ = 0, bendY = 0, wave = 0, key = 1 }) {
    gait.uGait.value = gaitAmt; gait.uPhase.value = t * 9.5; light.intensity = 26 * key; l2.intensity = 14 * key; l3.intensity = 34 * Math.max(0, key - .5) * 2;
    const pos = []; for (let i = 0; i < 8; i++) { const r = i >> 1, s = i & 1 ? 1 : -1, x = 3.7 + r * 2.55 + .06 * Math.sin(i * 7.1), a = t * 9.5 + phs[i]; const y = gaitAmt * (.09 * Math.sin(a + .6) + .04 * Math.sin(t * 1.3 + i)) + bendY * x * x, z = s * .62 + bendZ * x * x; e.set(0, -Math.atan(2 * bendZ * x) + (1 - gaitAmt) * .06 * Math.sin(i * 3.3), gaitAmt * .07 * Math.sin(a) + Math.atan(2 * bendY * x) * .8 + (1 - gaitAmt) * .012 * Math.sin(t * 1.5 + i)); m4.compose(V3(x, y, z), q.setFromEuler(e), V3(1, 1, 1)); deer.setMatrixAt(i, m4); pos.push(V3(x, y, z)); }
    deer.instanceMatrix.needsUpdate = true;
    const bob = gaitAmt * .02 * Math.sin(t * 9.5); head.rotation.set(.05 * Math.sin(t * .9), lerp(.12 * Math.sin(t * .7), .62 + .08 * Math.sin(t * 1.1), wave), .04 * Math.sin(t * 1.7)); santa.position.y = .68 + bob; santa.rotation.y = .55 * wave;
    // arms: rot order Z(raise) after Y(spread)
    armL.sh.rotation.set(0, .12, -.62 + bob * 2); armL.fo.rotation.set(0, -.35, .75);
    const wv = Math.sin(t * 7.5) * .38; armR.sh.rotation.set(0, lerp(-.12, -.75, wave), lerp(-.62 + bob * 2, .35, wave), 'YZX'); armR.fo.rotation.set(1.25 * wave, lerp(.35, 0, wave), lerp(.75, .95 + wv, wave), 'ZYX'); 
    const hands = [armL, armR].map(a => { for (const o of [santa, a.sh, a.fo]) o.updateMatrix(); return V3(.42, .0, 0).applyMatrix4(a.fo.matrix).applyMatrix4(a.sh.matrix).applyMatrix4(santa.matrix); });
    reins.forEach((o, i) => { const s = i & 1 ? 1 : -1; o.geometry.dispose(); let p; if (i < 2) { const h = hands[i]; if (i && wave > .4) h.copy(hands[0]); p = [h, V3(1.6, 1.78, s * .3)]; for (let r = 0; r < 4; r++) { const d = pos[r * 2 + i]; p.push(V3(d.x + .1, d.y + 1.42, d.z - s * .1), V3(d.x + .95, d.y + 1.56, d.z - s * .1)); } } else { p = [V3(2.2, .7, s * .72)]; for (let r = 0; r < 4; r++) { const d = pos[r * 2 + i - 2]; p.push(V3(d.x - .85, d.y + 1.1, d.z + s * .25), V3(d.x + .6, d.y + 1.13, d.z + s * .23)); } } o.geometry = tube(p, i < 2 ? .012 : .017, 90, 5); });
    bulbs.forEach((b, i) => { b.userData.c ??= b.color.clone(); b.color.copy(b.userData.c).multiplyScalar(.45 + .75 * (Math.sin(t * 5 + i * 1.57) * .5 + .5)); });
  }
  return { root, update, scale: S };
}
