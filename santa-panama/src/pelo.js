import * as THREE from 'three';
import { rng, noise3, V3 } from './util.js';
/* Real hair: tapered, curved ribbons rooted on a mesh surface */
export function hair(src, n, { len = .1, w = .0012, lift = .5, flow = () => [0, -1, 0], curl = .02, seg = 4, color = [.8, .77, .72], vary = .2, mask = () => 1, seed = 1, copy = [] }) {
  const r = rng(seed), p = src.attributes.position, nn = src.attributes.normal, c = src.attributes.color, P = [], N = [], C = [], I = [], X = Object.fromEntries(copy.map(k => [k, []]));
  let made = 0; for (let t = 0; made < n && t < n * 8; t++) {
    const i = Math.floor(r() * p.count), x = p.getX(i) + (r() - .5) * .012, y = p.getY(i) + (r() - .5) * .012, z = p.getZ(i) + (r() - .5) * .012, m = mask(x, y, z); if (r() > m) continue; made++;
    const no = V3(nn.getX(i), nn.getY(i), nn.getZ(i)), f = V3(...flow(x, y, z)), d = no.clone().multiplyScalar(lift).add(f).normalize(), L = len * (.6 + .6 * r()) * (.5 + .5 * m), q = V3(x, y, z), ph = noise3(x * 22, y * 22, z * 22) * 12 + r() * 1.2, side = d.clone().cross(no); if (side.lengthSq() < 1e-6) side.set(0, 0, 1); side.normalize(); const s2 = side.clone().cross(d);
    const base = made, ang = r() * 3.14, wd = side.clone().multiplyScalar(Math.cos(ang)).addScaledVector(s2, Math.sin(ang)), k = 1 - vary * r(), b0 = P.length / 3; const col = c ? [c.getX(i) * k * 1.15, c.getY(i) * k * 1.15, c.getZ(i) * k * 1.15] : color.map(v => v * k);
    for (let s = 0; s <= seg; s++) { const u = s / seg, ww = w * (1 - u * .85); const o = q.clone().addScaledVector(d, L * u).addScaledVector(side, curl * L * 8 * (Math.sin(ph + u * 5) - Math.sin(ph)) * u).add(V3(0, -L * .3 * u * u, 0)); for (const e of [-1, 1]) { P.push(o.x + wd.x * ww * e, o.y + wd.y * ww * e, o.z + wd.z * ww * e); const h = no.clone().addScaledVector(wd, e * .45).normalize(); N.push(h.x, h.y, h.z); const sh = .55 + .5 * u; C.push(col[0] * sh, col[1] * sh, col[2] * sh); for (const a of copy) { const A = src.attributes[a]; for (let g = 0; g < A.itemSize; g++) X[a].push(A.array[i * A.itemSize + g]); } } if (s) { const a = b0 + s * 2 - 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); for (const a of copy) g.setAttribute(a, new THREE.Float32BufferAttribute(X[a], src.attributes[a].itemSize)); g.setIndex(I); return g;
}
