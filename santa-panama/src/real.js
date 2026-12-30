import * as THREE from 'three';
import { V3, lerp, clamp, smooth, noise3 } from './util.js';
import { makeSky, skyU } from './sky.js';
import { buildSleigh } from './sleigh.js';
import { makeFX } from './fx.js';
import { makePost } from './post.js';
import { SHOTS } from './real-shots.js';
/* Real photographs / satellite imagery + 3D sleigh, matched light, shared post chain */
const load = (u) => new Promise((ok, no) => new THREE.TextureLoader().load(new URL('../' + u, import.meta.url).href, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, no));
export async function create(canvas, W, H, opt = {}) {
  let a = 0; for (const s of SHOTS) { s.t0 = a; a += s.d; } const DUR = a;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); renderer.setSize(W, H, false); renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45, W / H, .5, 90000), sky = makeSky(renderer); scene.add(sky.dome);
  const sl = buildSleigh(); sl.root.matrixAutoUpdate = false; scene.add(sl.root); const fx = makeFX(); scene.add(fx.grp); fx.C.uH.value = H;
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 10, far: 400 }); sun.shadow.bias = -.0005; sun.shadow.normalBias = .04; const hemi = new THREE.HemisphereLight(0xffffff, 0x777777, .5); scene.add(sun, sun.target, hemi);
  const post = makePost(renderer, W, H, opt);
  // photo plate: scene-referred via inverse tone curve so it survives grading untouched
  const pu = { t: { value: null }, uR: { value: new THREE.Vector4(.5, .5, 1, 1) }, uE: { value: 1 }, uG: { value: V3(1, 1, 1) } };
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: pu, depthWrite: false, depthTest: false, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,1.,1.); }', fragmentShader: `uniform sampler2D t; uniform vec4 uR; uniform float uE; uniform vec3 uG; varying vec2 v; void main(){ vec3 y=min(texture2D(t,uR.xy+(v-.5)*uR.zw).rgb*uG,vec3(.94));
    y=inverse(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602))*y; y=clamp(y,0.,.97); vec3 A=1.-.983729*y,B=.0245786-.432951*y,C=-.238081*y; vec3 x=(-B+sqrt(max(B*B-4.*A*C,0.)))/(2.*A); x=inverse(mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777))*x; gl_FragColor=vec4(max(x,0.)/(1.25*uE),1.); }` })); plate.frustumCulled = false; plate.renderOrder = -20; scene.add(plate);
  const shad = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .55 })); shad.receiveShadow = true; scene.add(shad);
  const sat = SHOTS.some(s => s.sat) ? await load('fotos/satelite.jpg') : null; const ground = new THREE.Mesh(new THREE.PlaneGeometry(19860, 15560).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: sat, roughness: .8, transparent: true, envMapIntensity: .5 })); scene.add(ground); ground.renderOrder = -4;
  { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), d = g.createImageData(256, 256); for (let i = 0; i < 65536; i++) { const x = i % 256 / 255, y = (i >> 8) / 255, k = smooth(0, .1, Math.min(x, 1 - x, y, 1 - y)) * 255; d.data.set([k, k, k, 255], i * 4); } g.putImageData(d, 0, 0); ground.material.alphaMap = new THREE.CanvasTexture(c);
    const wide = new THREE.Mesh(new THREE.PlaneGeometry(96000, 96000).rotateX(-Math.PI / 2).translate(0, -40, 0), new THREE.MeshStandardMaterial({ map: sat ? await load('fotos/satelite-amplia.jpg') : null, roughness: .8, envMapIntensity: .5 })); wide.renderOrder = -5; wide.position.y = 0; ground.add(wide); }
  for (const s of SHOTS) if (s.photo) s.tex = await load(s.photo);
  await Promise.all([['Script', 'great-vibes-latin-400-normal'], ['Caps', 'cinzel-latin-400-normal']].map(async ([n, f]) => { const ff = new FontFace(n, `url(${new URL('../vendor/' + f + '.woff2', import.meta.url)})`); await ff.load(); document.fonts.add(ff); }));
  const card = ([a, b, y]) => { const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; const g = c.getContext('2d'); g.textAlign = 'center'; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 24; g.fillStyle = '#fff3d6'; g.font = `${a.length > 10 ? 150 : 190}px Script`; g.fillText(a, 960, 1080 * y); g.font = '40px Caps'; g.letterSpacing = '14px'; for (let i = 0; i < 2; i++) g.fillText(b, 967, 1080 * y + 88); const t = new THREE.CanvasTexture(c); t.premultiplyAlpha = true; return t; };
  for (const s of SHOTS) { const e = s.sunEl * Math.PI / 180, z = s.sunAz * Math.PI / 180; s.dir = V3(Math.sin(z) * Math.cos(e), Math.sin(e), -Math.cos(z) * Math.cos(e)); skyU.uSunDir.value.copy(s.dir); skyU.uSunCol.value.setRGB(...s.sun).multiplyScalar(s.si); skyU.uNight.value = s.night || 0; s.sky = sky.bake(); skyU.tSky.value = s.sky; s.env = sky.env(); if (s.title) s.card = card(s.title); }
  const E = 1 / 240, UP = V3(0, 1, 0), P = (s, t) => V3(...s.pos(t));
  const M4 = (s, t) => { const p = P(s, t), v = P(s, t + E).sub(P(s, t - E)), sp = v.length() / (2 * E), hd = V3(...s.head), f = sp > .5 ? v.normalize().lerp(hd, s.hk ?? 0).normalize() : hd.normalize(); const y = UP.clone().applyAxisAngle(f, s.bank ? s.bank(t) : 0), z = f.clone().cross(y).normalize(); y.copy(z).cross(f); const k = sl.scale; return { p, f, sp, m: new THREE.Matrix4().makeBasis(f, y, z).setPosition(p).scale(V3(k, k, k)) }; };
  const setCam = (c, s, t) => { const q = s.cam(t), n = (a, f) => noise3(t * f + a, a * 3.1, s.t0) - .5, k = s.shake ?? .15; c.position.set(...q.p).add(V3(n(1, 1.2), n(5, 1.4), 0).multiplyScalar(k)); c.fov = q.f; c.lookAt(...q.l); c.updateProjectionMatrix(); c.updateMatrixWorld(); return q; };
  let cur = null, fr = 0; const pc = camera.clone(), prevVP = new THREE.Matrix4(), dummy = { mesh: { visible: false }, u: { tRefl: { value: null }, uRM: { value: null } } };
  function render(T, fps = 24) {
    T = clamp(T, 0, DUR - 1e-4); const s = SHOTS.findLast(q => T >= q.t0), t = T - s.t0, dt = 1 / fps;
    if (s !== cur) { cur = s; skyU.uSunDir.value.copy(s.dir); skyU.uSunCol.value.setRGB(...s.sun).multiplyScalar(s.si); skyU.uNight.value = s.night || 0; skyU.tSky.value = s.sky; scene.environment = s.env; scene.environmentIntensity = s.envK ?? 1; sun.color.setRGB(...s.sun); sun.intensity = s.si; hemi.intensity = s.hemi ?? .3; hemi.color.setRGB(...(s.amb || [.8, .85, 1])); post.uF.uExp.value = s.exp; post.uF.uBloom.value = s.photo ? (s.night ? .05 : .022) : .08; post.uMb.uSh.value = s.photo ? .22 : .45; pu.uE.value = s.exp; post.uCl.uLay.value.set(...(s.cl || [900, 1000, 0, 0])); post.uCo.uFog.value = s.sat ? 1.05 : 0; plate.visible = !!s.photo; sky.dome.visible = !s.photo; ground.visible = !!s.sat; pu.t.value = s.tex || null; if (s.grade) pu.uG.value.set(...s.grade); else pu.uG.value.set(1, 1, 1); shad.visible = s.ground !== undefined; if (shad.visible) shad.position.y = s.ground + .02;
      fx.setPath(q => { const o = M4(s, q); return { p: o.p, f: o.f, v: o.sp }; }, -4, s.d + .1); fx.uT.uTouch.value = s.touch ?? 99; fx.uT.uGround.value = s.touch !== undefined ? s.ground : 0; fx.uT.uAmt.value = s.dust ?? 1; fx.C.uExp.value = 1 / Math.max(.8, s.exp); fx.uS.uSnow.value = 0; }
    const q = setCam(camera, s, t); setCam(pc, s, t - dt); prevVP.multiplyMatrices(pc.projectionMatrix, pc.matrixWorldInverse);
    if (s.photo) { const r = s.pan(t), im = s.tex.image, ar = (W / H) / (im.width / im.height); pu.uR.value.set(r[0], r[1], r[2], r[2] / ar); }
    const A = M4(s, t), B = M4(s, t - dt); sl.root.matrix.copy(A.m); sl.root.matrixWorldNeedsUpdate = true; sl.update(T, { gaitAmt: s.gait ? s.gait(t) : 1, wave: s.wave ? s.wave(t) : 0, key: s.key ?? .35 });
    fx.C.uTime.value = t; skyU.uTime.value = T; fx.uS.uC.value.copy(camera.position); const c = A.p.clone().addScaledVector(A.f, 8); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(s.sunEl < 5 ? V3(.5, .5, .7).normalize() : s.dir, 150); 
    post.uCl.uFrame.value = fr++ % 64; post.uCl.uWind.value.set(9, 0, 4); let tx = 0; if (s.title) { post.uF.tT.value = s.card; tx = smooth(...s.tin, t) * (s.tout ? 1 - smooth(...s.tout, t) : 1); } post.uF.uText.value = tx;
    post.uF.uFade.value = (s.t0 ? 1 : smooth(0, .8, t)) * 1;
    post.render(scene, camera, dummy, { refl: false, hideInRefl: [], prevVP, prevObj: B.m, obj: A.m });
  }
  return { render, DUR };
}
