import * as THREE from 'three';
export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function hash3(x, y, z) { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
const mod = (a, n) => ((a % n) + n) % n;
// periodic value noise (period p; 0 = none)
export function noise3(x, y, z, p = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let fx = x - xi, fy = y - yi, fz = z - zi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const h = p ? (a, b, c) => hash3(mod(a, p), mod(b, p), mod(c, p)) : hash3;
  const l = (a, b, t) => a + (b - a) * t;
  return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), fx), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), fx), fy),
    l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), fx), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), fx), fy), fz);
}
export function fbm(x, y, z, o = 4, p = 0) { let a = .5, s = 0, n = 0; for (let i = 0; i < o; i++) { s += a * noise3(x, y, z + i * 7, p); n += a; a *= .5; x *= 2; y *= 2; if (p) p *= 2; } return s / n; }
export function worley(x, y, z, p) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z); let m = 9;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
    const a = mod(xi + i, p), b = mod(yi + j, p), c = mod(zi + k, p);
    const dx = xi + i + hash3(a, b, c) - x, dy = yi + j + hash3(a + 57, b, c) - y, dz = zi + k + hash3(a, b + 91, c) - z;
    m = Math.min(m, dx * dx + dy * dy + dz * dz);
  } return Math.min(1, Math.sqrt(m));
}

/* ---------- Procedural PBR maps: rgb = tangent normal, a = height ---------- */
export function pbrTex(size, fn, strength = 2) {
  const h = new Float32Array(size * size), d = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = fn(x / size, y / size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const g = (a, b) => h[mod(b, size) * size + mod(a, size)];
    const dx = (g(x - 1, y) - g(x + 1, y)) * strength * size / 64, dy = (g(x, y - 1) - g(x, y + 1)) * strength * size / 64;
    const l = 1 / Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
    d[i] = (dx * l * .5 + .5) * 255; d[i + 1] = (dy * l * .5 + .5) * 255; d[i + 2] = (l * .5 + .5) * 255; d[i + 3] = clamp(g(x, y)) * 255;
  }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
let _tex;
export function pbrLib() {
  if (_tex) return _tex; const n = 256;
  _tex = {
    fur: pbrTex(n, (u, v) => .5 * noise3(u * 64, v * 10, 1, 0) * 1 + .5 * fbm(u * 8, v * 8, 3, 4, 8), 2.2),
    cloth: pbrTex(n, (u, v) => .35 + .2 * Math.sin(u * 201.06) * Math.sin(v * 201.06) + .45 * fbm(u * 6, v * 6, 2, 4, 6), 1.2),
    rock: pbrTex(n, (u, v) => .6 * fbm(u * 5, v * 5, 5, 5, 5) + .4 * worley(u * 6, v * 6, .5, 6), 3),
    grass: pbrTex(n, (u, v) => .6 * noise3(u * 64, v * 64, 1, 64) + .4 * fbm(u * 8, v * 8, 9, 4, 8), 2.5),
    concrete: pbrTex(n, (u, v) => .5 + .3 * fbm(u * 8, v * 8, 4, 6, 8) - (((u * 4) % 1) < .015 || ((v * 4) % 1) < .015 ? .3 : 0), 1),
    water: pbrTex(n, (u, v) => { const q = fbm(u * 5, v * 5, 1, 5, 5); return Math.pow(1 - Math.abs(2 * q - 1), 2); }, 1.6),
    leaf: pbrTex(n, (u, v) => 1 - worley(u * 12, v * 12, .3, 12) * .8, 2.5),
    plaster: pbrTex(n, (u, v) => { const c = Math.abs(fbm(u * 5, v * 5, 11, 5, 5) - .5); return .35 + .5 * fbm(u * 9, v * 9, 6, 5, 9) - .3 * Math.exp(-c * 90); }, 1.5),
    paver: pbrTex(512, (u, v) => { const r = Math.floor(v * 8), x = u * 6 + (r % 2) * .5, fx = x % 1, fy = (v * 8) % 1, id = hash3(mod(Math.floor(x), 6), r, 3), e = Math.min(fx, 1 - fx) * 1.33, g = Math.min(e, Math.min(fy, 1 - fy)); return smooth(.015, .09, g) * (.55 + .3 * id) + .22 * fbm(u * 16, v * 16, 2, 4, 16) * smooth(.0, .06, g); }, 1.6),
    brick: pbrTex(n, (u, v) => { const r = Math.floor(v * 16), x = u * 6 + (r % 2) * .5, fx = x % 1, fy = (v * 16) % 1, g = Math.min(Math.min(fx, 1 - fx) * 2.6, Math.min(fy, 1 - fy)); return smooth(.03, .14, g) * (.5 + .35 * hash3(mod(Math.floor(x), 6), r, 9)) + .15 * noise3(u * 64, v * 64, 1, 64); }, 1.6),
    wood: pbrTex(n, (u, v) => { const q = fbm(u * 4, v * 32, 4, 4, 4); return .3 + .5 * q + .2 * Math.sin((u * 6 + q) * 25.13 * .5) ** 2; }, 1.6),
    shell: pbrTex(n, (u, v) => .45 + .35 * (1 - worley(u * 14, v * 14, .5, 14)) + .2 * fbm(u * 7, v * 7, 4, 4, 7), 1.6),
    lacquer: pbrTex(n, (u, v) => .5 + .25 * fbm(u * 6, v * 6, 8, 5, 6), .35),
  };
  return _tex;
}
/* Triplanar detail (normal + roughness + albedo modulation) injected in a standard material */
export function tri(mat, tex, { scale = 1, normal = .6, albedo = .4, rough = .2, world = false, rest = false, extra } = {}) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTri = { value: tex }; s.uniforms.uTriP = { value: new THREE.Vector4(scale, normal, albedo, rough) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLP; varying vec3 vLN;' + (rest ? 'attribute vec3 rest,restN;' : '') + (extra?.vHead || ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (extra?.vNormal || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (extra?.vPos || '') + (world ? `
        vec4 wpT=vec4(position,1.); vec3 wnT=normal;
        #ifdef USE_INSTANCING
          wpT=instanceMatrix*wpT; wnT=mat3(instanceMatrix)*wnT;
        #endif
        vLP=(modelMatrix*wpT).xyz; vLN=mat3(modelMatrix)*wnT;` : rest ? 'vLP=rest; vLN=restN;' : 'vLP=position; vLN=normal;'));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vLP; varying vec3 vLN; uniform sampler2D uTri; uniform vec4 uTriP; ${world ? '' : 'uniform mat3 normalMatrix;'} float triH; vec3 triOff; ${extra?.fHead || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 w=pow(abs(normalize(vLN)),vec3(4.)); w/=(w.x+w.y+w.z); vec3 q=vLP*uTriP.x;
        vec4 a=texture2D(uTri,q.zy), b=texture2D(uTri,q.xz), c=texture2D(uTri,q.xy);
        a.xy=a.xy*2.-1.; b.xy=b.xy*2.-1.; c.xy=c.xy*2.-1.;
        triOff=w.x*vec3(0.,a.y,a.x)+w.y*vec3(b.x,0.,b.y)+w.z*vec3(c.x,c.y,0.); triH=dot(w,vec3(a.a,b.a,c.a));
        diffuseColor.rgb*=mix(1.,triH*2.,uTriP.z); ${extra?.fColor || ''} }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+(.5-triH)*uTriP.w,.04,1.);' + (extra?.fRough || ''))
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\nnormal=normalize(normal+uTriP.y*(${world ? 'mat3(viewMatrix)' : 'normalMatrix'}*triOff));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (extra?.fEmis || ''));
    extra?.uniforms && Object.assign(s.uniforms, extra.uniforms);
  };
  const key = 'tri' + world + rest + (extra ? extra.key : ''); mat.customProgramCacheKey = () => key; return mat;
}

/* ---------- SDF primitives + naive surface nets mesher ---------- */
export const ell = (cx, cy, cz, rx, ry, rz) => (x, y, z) => { x -= cx; y -= cy; z -= cz; const a = Math.hypot(x / rx, y / ry, z / rz), b = Math.hypot(x / rx / rx, y / ry / ry, z / rz / rz); return b < 1e-6 ? -Math.min(rx, ry, rz) : a * (a - 1) / b; };
export const cap = (a, b, r1, r2 = r1) => (x, y, z) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]; const t = clamp((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz)); return Math.hypot(px - ux * t, py - uy * t, pz - uz * t) - lerp(r1, r2, t); };
export const ring = (cx, cy, cz, ex, ez, r, tilt = 0) => (x, y, z) => { x -= cx; y -= cy + tilt * x; z -= cz; const q = (Math.hypot(x / ex, z / ez) - 1) * Math.min(ex, ez); return Math.hypot(q, y) - r; };
export const uni = (k, ...f) => (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < f.length; i++) { const e = f[i](x, y, z), h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; } return d; };
export const disp = (f, g) => (x, y, z) => { const d = f(x, y, z); return Math.abs(d) < .15 ? d + g(x, y, z) : d; };
export function mesh(f, lo, hi, h, color) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1;
  const v = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), I = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[I(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const P = [], N = [], C = [], T = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const c = []; let m = 0; for (let q = 0; q < 8; q++) { c[q] = v[I(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of E) if ((c[a] < 0) !== (c[b] < 0)) { const t = c[a] / (c[a] - c[b]); sx += lerp(a & 1, b & 1, t); sy += lerp(a >> 1 & 1, b >> 1 & 1, t); sz += lerp(a >> 2, b >> 2, t); n++; }
    const x = lo[0] + (i + sx / n) * h, y = lo[1] + (j + sy / n) * h, z = lo[2] + (k + sz / n) * h, e = h * .5;
    let gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1;
    id[I(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(gx / l, gy / l, gz / l); if (color) { const q = color(x, y, z); C.push(q[0], q[1], q[2]); }
  }
  const quad = (a, b, c, d, fl) => { if (Math.min(a, b, c, d) < 0) return; fl ? T.push(a, b, c, a, c, d) : T.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = v[I(i, j, k)] < 0;
    if (s !== v[I(i + 1, j, k)] < 0) quad(id[I(i, j - 1, k - 1)], id[I(i, j, k - 1)], id[I(i, j, k)], id[I(i, j - 1, k)], s);
    if (s !== v[I(i, j + 1, k)] < 0) quad(id[I(i - 1, j, k - 1)], id[I(i - 1, j, k)], id[I(i, j, k)], id[I(i, j, k - 1)], s);
    if (s !== v[I(i, j, k + 1)] < 0) quad(id[I(i - 1, j - 1, k)], id[I(i, j - 1, k)], id[I(i, j, k)], id[I(i - 1, j, k)], s);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  if (color) g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(T); return g;
}
/* box strut between two points */
export function strut(a, b, w, h = w) {
  const d = b.clone().sub(a), g = new THREE.BoxGeometry(d.length(), h, w), x = d.clone().normalize();
  let z = V3(0, 1, 0).cross(x); if (z.length() < .01) z = V3(0, 0, 1); z.normalize().negate(); const y = z.clone().cross(x);
  if (y.y < 0) { y.negate(); z.negate(); } z.copy(x).cross(y);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(x, y, z).setPosition(a.clone().add(b).multiplyScalar(.5))); return g;
}
export function colored(g, c) { const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
