// Render offline: node render.mjs <out.mp4|dir> [--w 1920 --h 1080 --fps 24 --from 0 --to 42 --at 1,5,9]
import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module';
const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require('playwright-core'); }
const a = process.argv.slice(2), o = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; }, out = a[0], W = +o('w', 1920), H = +o('h', 1080), fps = +o('fps', 24), root = import.meta.dirname;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const srv = http.createServer((q, r) => { const f = path.join(root, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1');
await new Promise(r => srv.once('listening', r));
const b = await pw.chromium.launch({ args: ['--use-angle=' + o('angle', 'swiftshader'), '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] }), p = await b.newPage({ viewport: { width: W, height: H } }); p.setDefaultTimeout(0);
p.on('console', m => { const t = m.text(); if (!/GPU stall|ReadPixels/.test(t)) console.log('[page]', t.slice(0, 1500)); }); p.on('pageerror', e => console.log('[err]', e.stack));
const t0 = Date.now(); await p.goto(`http://127.0.0.1:${srv.address().port}/index.html?${a.includes('--real') ? 'real&' : ''}capture&w=${W}&h=${H}&s=${o('s', 4)}`); if (o('cam')) await p.evaluate(c => { globalThis.__cam = JSON.parse(c); }, o('cam')); await p.waitForFunction('window.ready', null, { timeout: 600000 }); console.log('ready', (Date.now() - t0) / 1000);
fs.mkdirSync(out, { recursive: true }); const at = o('at'); const list = at ? at.split(',').map(t => [t, +t]) : Array.from({ length: Math.round((+o('to', 42) - +o('from', 0)) * fps) }, (_, i) => { const n = Math.round(+o('from', 0) * fps) + i; return [String(n).padStart(5, '0'), n / fps]; });
for (const [n, t] of list) { const f = path.join(out, `f_${n}.jpg`); if (!at && fs.existsSync(f)) continue; const r = await p.evaluate(([t, f]) => window.shot(t, f), [t, fps]); fs.writeFileSync(f + '.tmp', Buffer.from(r.u.split(',')[1], 'base64')); fs.renameSync(f + '.tmp', f); console.log(n, Math.round(r.ms) + 'ms'); }
await b.close(); srv.close();
