// Room 3: inside a shipping container that arrived from Morocco. Dawn outside, lanterns inside, and something is moving behind the crates.
import * as T from './three.js';
import { box, cube, cyl, ball, cone, ring, lathe, plane, tube, slab, mesh, put, at, group, live, bake, tex, texMat, tileTex, woodTex, shade, rr, rnd, blob, glow, emit, picture, plant, leaf, textTex, cat, C } from './kit.js';
import { S, shell, onLeft, onRight, door, path } from './frame.js';

const STEEL = '#2f6d9a', RUST = '#a5512b', BRASS = ['#d9a045', 0.28, 0.92];

function corr(w, h, color, o) { // corrugated steel sheet in the xy plane, facing +z
  o = o || {}; const p = o.p || 0.3, d = o.d || 0.075, xs = []; for (let x = 0; x < w - 1e-4; x += p) [[0, 0], [0.32, 0], [0.45, 1], [0.87, 1]].forEach((q) => { if (x + q[0] * p < w) xs.push([x + q[0] * p, q[1] * d]); }); xs.push([w, 0]);
  const pos = [], uv = []; for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1]; [[a, 0], [b, 0], [b, h], [a, 0], [b, h], [a, h]].forEach((v) => { pos.push(v[0][0] - w / 2, v[1], v[0][1]); uv.push(v[0][0] / 3, v[1] / 3); }); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return mesh(g, color);
}
function rustTex(base, seed) { return tex(1024, 1024, (c, W, H) => { const r = rnd(seed); c.fillStyle = base; c.fillRect(0, 0, W, H); for (let i = 0; i < 500; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,10,30,.06)'; c.fillRect(r() * W, r() * H, 3 + r() * 14, 30 + r() * 240); } for (let i = 0; i < 46; i++) { const x = r() * W, y = r() * H, s = 6 + r() * 34; for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(' + (140 + r() * 50 | 0) + ',' + (62 + r() * 30 | 0) + ',30,.17)'; c.beginPath(); c.ellipse(x + (r() - 0.5) * s, y + (r() - 0.5) * s, s * r() * 0.8, s * r() * 0.6, r() * 3, 0, 7); c.fill(); } const l = c.createLinearGradient(0, y, 0, y + s * 5); l.addColorStop(0, 'rgba(150,72,35,.3)'); l.addColorStop(1, 'rgba(150,72,35,0)'); c.fillStyle = l; c.fillRect(x - 3, y, 5 + r() * 6, s * 5); } }, [1, 1]); }
function crate(w, h, d, c, seed) { // slatted wooden box standing on the origin
  const g = new T.Group(), r = rnd(seed || 1), t = 0.035, n = Math.max(2, Math.round(h / 0.17)), sl = h / n; put(g, box(w - 0.05, h - 0.04, d - 0.05, '#2c180d', 0.01), 0, h / 2, 0);
  for (let i = 0; i < n; i++) { const y = sl * (i + 0.5), k = () => shade(c, (r() - 0.5) * 0.3); put(g, box(w, sl - 0.018, t, k(), 0.008), 0, y, d / 2 - t / 2); put(g, box(w, sl - 0.018, t, k(), 0.008), 0, y, -d / 2 + t / 2); put(g, box(t, sl - 0.018, d - t, k(), 0.008), w / 2 - t / 2, y, 0); put(g, box(t, sl - 0.018, d - t, k(), 0.008), -w / 2 + t / 2, y, 0); }
  const m = Math.max(2, Math.round(d / 0.17)); for (let i = 0; i < m; i++) put(g, box(w, t, d / m - 0.018, shade(c, (r() - 0.5) * 0.3), 0.008), 0, h - t / 2 + 0.004, -d / 2 + d / m * (i + 0.5));
  [-1, 1].forEach((s) => { put(g, box(0.07, h, 0.02, shade(c, -0.18), 0.006), s * (w / 2 - 0.05), h / 2, d / 2 + 0.008); put(g, box(0.02, h, 0.07, shade(c, -0.18), 0.006), w / 2 + 0.008, h / 2, s * (d / 2 - 0.05)); }); return g;
}
export function lantern(c, s, seed) { // hanging pierced lantern, origin at the hook
  const g = new T.Group(), m = new T.MeshStandardMaterial({ color: shade(c, -0.35), emissive: c, emissiveIntensity: 0, roughness: 0.35, map: null });
  const pat = tex(256, 256, (x) => { x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#20120a'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.save(); x.translate(i * 64 + 32, j * 64 + 32); x.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, q = k % 2 ? 13 : 27; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); } x.rect(32, -32, -64, 64); x.fill('evenodd'); x.restore(); } }, [2, 1]); m.emissiveMap = pat; m.map = pat;
  put(g, lathe([[0.012, 0], [0.012, -0.06], [0.05, -0.1], [0.06, -0.16], [0.16, -0.24], [0.175, -0.27]], BRASS, 8), 0, 0, 0); const body = put(g, lathe([[0.165, -0.27], [0.2, -0.36], [0.2, -0.5], [0.14, -0.63]], m, 8), 0, 0, 0); body.castShadow = false;
  put(g, lathe([[0.15, -0.62], [0.15, -0.65], [0.06, -0.69], [0.03, -0.76], [0, -0.8]], BRASS, 8), 0, 0, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; put(g, tube([[Math.sin(a) * 0.17, -0.27, Math.cos(a) * 0.17], [Math.sin(a) * 0.205, -0.36, Math.cos(a) * 0.205], [Math.sin(a) * 0.205, -0.5, Math.cos(a) * 0.205], [Math.sin(a) * 0.145, -0.63, Math.cos(a) * 0.145]], 0.009, BRASS, 8), 0, 0, 0); } [-0.27, -0.63].forEach((y) => put(g, ring(y < -0.5 ? 0.147 : 0.17, 0.013, BRASS, 6.283, 16), 0, y, 0, Math.PI / 2));
  put(g, ring(0.03, 0.007, BRASS, 6.283, 12), 0, 0.025, 0); g.scale.setScalar(s || 1); return { g, m };
}
function kilim(c0, c1, c2, c3, seed) { return tex(512, 768, (c, W, H) => { c.fillStyle = c0; c.fillRect(0, 0, W, H); const zig = (y, h, col, n) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, y + h); for (let i = 0; i <= n * 2; i++) c.lineTo(i / (n * 2) * W, y + (i % 2 ? 0 : h)); c.closePath(); c.fill(); }; const band = (y, h, col) => { c.fillStyle = col; c.fillRect(0, y, W, h); };
  [0, 1].forEach((f) => { c.save(); if (f) { c.translate(0, H); c.scale(1, -1); } band(0, 26, c3); band(26, 10, c2); zig(48, 34, c1, 12); band(82, 12, c1); zig(100, 34, c2, 8); band(134, 8, c2); c.restore(); });
  for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const x = W * (0.25 + i * 0.5), y = 232 + j * 152; [[112, 70, c1], [88, 54, c0], [66, 40, c2], [40, 24, c3], [16, 9, c0]].forEach((q) => { c.fillStyle = q[2]; c.beginPath(); const n = 6; for (let s = 0; s < 4; s++) for (let k = 0; k < n; k++) { const t = k / n, sx = [1, -1, -1, 1][s], sy = [1, 1, -1, -1][s]; const u = s % 2 ? t : 1 - t; const px = Math.round(q[0] * u / 9) * 9, py = Math.round(q[1] * (1 - u) / 9) * 9; c.lineTo(x + sx * px, y + sy * py); } c.closePath(); c.fill(); }); }
  c.fillStyle = 'rgba(0,0,0,.09)'; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1.4); c.fillStyle = 'rgba(255,255,255,.05)'; for (let x = 0; x < W; x += 5) c.fillRect(x, 0, 1.4, H); }); }

export function build() {
  const g = new T.Group(), st = group(g), lamps = [], hot = {}, tickers = [], r = rnd(23);
  const floor = texMat(woodTex('#6f4a30', { planks: 7, seed: 8, vary: 0.25 }), { roughness: 0.75 }), wm = texMat(rustTex(STEEL, 5), { roughness: 0.5, metalness: 0.35 }), dark = ['#1e4766', 0.6, 0.4];
  shell(st, { H: 3.5, floor, base: ['#8f4425', '#24557c', '#173a57'], leftWall: dark, rightWall: dark, rightHoles: [[0.55, 0, 2.65, 3.0]] });
  const L = onLeft(st), R = onRight(st);
  put(L, corr(5.9, 3.4, wm), 0, 0.05, 0.005); put(R, corr(3.36, 3.4, wm), -1.27, 0.05, 0.005); put(R, box(0.26, 3.4, 0.1, wm, 0.01), 2.84, 1.7, 0.04); put(R, box(2.4, 0.42, 0.1, wm, 0.01), 1.6, 3.24, 0.04);
  // steel frame with corner castings
  const fr = [RUST, 0.6, 0.35]; put(L, box(6.3, 0.2, 0.3, fr, 0.03), 0, 3.56, -0.08); put(R, box(6.3, 0.2, 0.3, fr, 0.03), 0, 3.56, -0.08); put(L, box(6, 0.13, 0.12, fr, 0.02), 0, 0.065, 0.06); put(R, box(3.4, 0.13, 0.12, fr, 0.02), -1.25, 0.065, 0.06); put(L, box(0.2, 3.5, 0.3, fr, 0.03), -2.95, 1.75, -0.06); put(R, box(0.2, 3.5, 0.3, fr, 0.03), 2.95, 1.75, -0.06); put(st, box(0.16, 3.5, 0.16, fr, 0.03), -2.93, 1.75, -2.93);
  [[-3.1, 3.6, -3.1], [-3.1, 3.6, 2.98], [2.98, 3.6, -3.1]].forEach((q) => { put(st, box(0.36, 0.3, 0.36, [RUST, 0.5, 0.45], 0.04), q[0], q[1], q[2]); });
  const stencil = textTex(1024, 256, (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(240,235,220,.85)'; c.font = '700 190px Karantina, sans-serif'; c.fillText('כיף נס 210420', W / 2, H / 2); c.globalCompositeOperation = 'destination-out'; const q = rnd(4); for (let i = 0; i < 260; i++) { c.fillStyle = 'rgba(0,0,0,' + q() * 0.7 + ')'; c.beginPath(); c.arc(q() * W, q() * H, q() * 7, 0, 7); c.fill(); } }); const sm = new T.MeshStandardMaterial({ map: stencil, transparent: true, roughness: 0.8, depthWrite: false }); const spn = put(L, plane(2.5, 0.62, sm), -0.9, 2.95, 0.095); spn.castShadow = false; spn.renderOrder = 2;

  // ---------- rugs ----------
  const k1 = texMat(kilim('#a3263a', '#f0b23e', '#f6e7cd', '#1b3d5c', 1), { roughness: 1 }), k2 = texMat(kilim('#123f4a', '#e2703a', '#f6e0b8', '#8d2140', 2), { roughness: 1 });
  const rug = put(st, mesh(new T.PlaneGeometry(2.3, 3.4), k1), 0.75, 0.016, 0.85, -Math.PI / 2, 0, 0.12); rug.castShadow = false; for (let i = 0; i < 24; i++) [-1, 1].forEach((s) => { const u = -1.12 + i * 0.097, a = 0.12; put(st, cube(0.018, 0.008, 0.11, '#f6e7cd'), 0.75 + u * Math.cos(a) + s * 1.75 * -Math.sin(a) * -1, 0.02, 0.85 - u * Math.sin(a) + s * 1.75 * Math.cos(a), 0, a, 0); });
  put(L, mesh(new T.PlaneGeometry(1.35, 2.0), k2), -1.85, 1.55, 0.12).castShadow = false; put(L, cyl(0.03, 0.03, 1.6, BRASS, 10), -1.85, 2.57, 0.13, 0, 0, Math.PI / 2); [-1.05, -2.65].forEach((u) => put(L, ball(0.05, BRASS, 12), u, 2.57, 0.13));
  // rolled rugs in the corner
  [['#c0392b', -2.55, -2.5, 2.1], ['#1f7a7a', -2.28, -2.62, 1.85], ['#e0a030', -2.62, -2.2, 1.7], ['#6b3fa0', -2.33, -2.32, 1.5]].forEach((q, i) => { const t = put(st, cyl(0.13, 0.13, q[3], [q[0], 1], 20), q[1], q[3] / 2, q[2], 0.05 * (i % 2 ? 1 : -1), 0, 0.05); [0.12, 0.2, 0.5, 0.58].forEach((k) => put(st, ring(0.132, 0.012, ['#f6e7cd', 1], 6.283, 20), q[1] - (k - 0.5) * q[3] * 0.05, q[3] * k, q[2] + (k - 0.5) * q[3] * 0.05 * (i % 2 ? 1 : -1), Math.PI / 2)); });

  // ---------- crates by the left wall (the sliding riddle) ----------
  blob(st, -2.0, -0.4, 2.4, 3.4); put(st, crate(1.05, 0.85, 0.95, '#a87443', 3), -2.3, 0, -1.25, 0, 0.05); put(st, crate(0.95, 0.75, 0.9, '#8f5d33', 5), -2.36, 0.86, -1.22, 0, -0.08); put(st, crate(0.62, 0.45, 0.6, '#b98350', 6), -2.4, 1.62, -1.2, 0, 0.25);
  const mv = live(group(st, -2.22, 0, 0.35)); put(mv, crate(1.1, 0.95, 1.05, '#b07a48', 9), 0, 0, 0, 0, -0.04); put(mv, crate(0.7, 0.55, 0.66, '#96633a', 10), -0.08, 0.96, 0.05, 0, 0.2); const st2 = textTex(256, 128, (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = 'rgba(60,20,10,.8)'; c.font = '700 76px Karantina, sans-serif'; c.fillText('שביר!', W / 2, H / 2); }); const s2 = put(mv, plane(0.62, 0.31, new T.MeshStandardMaterial({ map: st2, transparent: true, depthWrite: false })), 0.57, 0.5, 0.05, 0, Math.PI / 2 - 0.04); s2.castShadow = false; s2.renderOrder = 2;
  hot.crates = { obj: mv, at: [-2.0, 1.75, 0.35], look: [-2.1, 0.95, -0.15], dir: [1, 0.35, 0.35], size: 3.1 };
  // iron hoops, like in the real shipment
  [[0.55, 0.02, 0.0], [0.48, 0.09, 0.2], [0.4, 0.13, -0.15]].forEach((q, i) => put(st, ring(q[0], 0.02, ['#6b4530', 0.6, 0.6], 6.283, 40), -2.72 + q[1], q[0] + 0.02, 1.85 + q[2] * 0.6, 0, Math.PI / 2 - 0.25, 0));

  // ---------- the dark gap: two eyes ----------
  const gap = live(group(R, -1.42, 0, 0.1)); blob(st, -0.9, -2.45, 2.9, 1.5);
  put(gap, crate(0.75, 1.05, 0.75, '#9c6a3c', 13), -0.66, 0, 0.42, 0, 0.04); put(gap, crate(0.75, 1.05, 0.75, '#b07a48', 14), 0.72, 0, 0.42, 0, -0.03); put(gap, crate(2.15, 0.42, 0.72, '#8f5d33', 15), 0.03, 1.06, 0.42); put(gap, box(0.66, 1.0, 0.05, ['#050608', 1], 0.01), 0.03, 0.52, 0.08);
  const eyes = live(group(gap, 0.03, 0.44, 0.38)), em = emit('#c8ff6a', 1.6); [-0.075, 0.075].forEach((x) => { const e = put(eyes, ball(0.036, em, 14), x, 0, 0); e.scale.set(1, 0.95, 0.4); e.castShadow = false; const p = put(eyes, ball(0.016, ['#06110a', 0.2], 10), x, 0, 0.014); p.scale.set(0.45, 1.6, 0.3); p.castShadow = false; }); const eg = glow(eyes, 0, 0, 0.05, 0.8, '#b8ff5a', 0.35);
  tickers.push((t) => { const c = t % 4.6, b = c < 0.14 || (c > 0.34 && c < 0.46) ? 0.08 : 1; eyes.scale.y += (b - eyes.scale.y) * 0.5; eyes.position.x = 0.03 + Math.sin(t * 0.4) * 0.07; });
  const kt = live(cat({ a: '#f7f3ea', b: '#2b2a2e', eye: '#9ad35a' })); kt.visible = false; kt.scale.setScalar(1.25); put(gap, kt, 0.03, 0, 0.3);
  const kh = kt.getObjectByName('head'), ktl = kt.getObjectByName('tail'); tickers.push((t) => { kh.rotation.y = Math.sin(t * 0.7) * 0.4; kh.rotation.z = Math.sin(t * 0.9) * 0.1; ktl.rotation.y = Math.sin(t * 1.6) * 0.25; });
  hot.gap = { obj: gap, at: [-1.4, 0.95, -2.35], look: [-1.39, 0.6, -2.5], dir: [0.12, 0.14, 1], size: 2.0 };
  // on top of the gap crates: tea set
  const tea = group(gap, 0.2, 1.49, 0.42); put(tea, cyl(0.34, 0.3, 0.02, BRASS, 32), 0, 0.01, 0); put(tea, lathe([[0, 0], [0.08, 0], [0.13, 0.08], [0.12, 0.17], [0.06, 0.24], [0.05, 0.27], [0.07, 0.29], [0.02, 0.36], [0.022, 0.39], [0, 0.4]], ['#dfe3e6', 0.18, 0.95], 26), -0.08, 0.02, 0); put(tea, tube([[0.03, 0.1, 0], [0.12, 0.14, 0], [0.13, 0.24, 0], [0.18, 0.28, 0]], 0.017, ['#dfe3e6', 0.18, 0.95], 14), -0.0, 0.02, 0); put(tea, ring(0.075, 0.012, ['#dfe3e6', 0.18, 0.95], Math.PI, 16), -0.21, 0.18, 0, 0, 0, Math.PI / 2); [['#d6453d', 0.18, 0.1], ['#2f9e6e', 0.2, -0.1], ['#2f7fc1', 0.08, 0.19]].forEach((q) => { put(tea, cyl(0.035, 0.028, 0.09, new T.MeshStandardMaterial({ color: q[0], transparent: true, opacity: 0.75, roughness: 0.1 }), 16), q[1], 0.065, q[2]); put(tea, ring(0.034, 0.005, BRASS, 6.283, 16), q[1], 0.095, q[2], Math.PI / 2); });
  put(gap, lathe([[0, 0], [0.13, 0], [0.18, 0.05], [0.17, 0.08], [0.02, 0.36], [0.035, 0.4], [0, 0.43]], ['#2a7f9e', 0.3], 26), -0.62, 1.49, 0.42);

  // ---------- notes on a clipboard board (who said what) ----------
  const bd = live(group(R, 0.12, 1.95, 0.13)); put(bd, box(0.92, 1.12, 0.04, '#c08a52', 0.02), 0, 0, 0); put(bd, box(0.98, 0.06, 0.06, '#7a4526', 0.012), 0, 0.57, 0.005); put(bd, box(0.98, 0.06, 0.06, '#7a4526', 0.012), 0, -0.57, 0.005); [-0.47, 0.47].forEach((x) => put(bd, box(0.06, 1.2, 0.06, '#7a4526', 0.012), x, 0, 0.005));
  [['#fff3c9', -0.21, 0.27, 0.06], ['#d9f2e6', 0.2, 0.24, -0.07], ['#ffe0d0', -0.2, -0.22, -0.05], ['#dbe7ff', 0.2, -0.25, 0.06]].forEach((q, i) => { const n = group(bd, q[1], q[2], 0.028); n.rotation.z = q[3]; put(n, box(0.34, 0.36, 0.008, [q[0], 0.9], 0.004), 0, 0, 0); for (let k = 0; k < 5; k++) put(n, cube(k === 4 ? 0.13 : 0.25, 0.012, 0.002, '#8b7d70'), k === 4 ? 0.06 : 0, 0.08 - k * 0.05, 0.006); put(n, ball(0.022, [['#d6453d', '#e0a030', '#2f7fc1', '#7a4ca0'][i], 0.3], 12), 0, 0.14, 0.015); });
  hot.board = { obj: bd, at: [0.12, 2.0, -2.8], look: [0.12, 1.95, -2.87], dir: [0.14, 0.06, 1], size: 1.9 };

  // ---------- low table, poufs, jars, spice sacks ----------
  const tb = group(st, 0.85, 0.02, 0.75); blob(st, 0.85, 0.75, 1.5, 1.5, 0.01); const mo = tex(512, 512, (c) => { c.fillStyle = '#f3e4c4'; c.beginPath(); c.arc(256, 256, 256, 0, 7); c.fill(); c.translate(256, 256); const cs = ['#1b6f7a', '#d9582f', '#1b3d5c', '#e7ab36', '#1b6f7a']; for (let q = 0; q < 5; q++) { const R0 = 236 - q * 46, n = 32 - q * 5; for (let i = 0; i < n; i++) { c.save(); c.rotate(i / n * 6.283 + (q % 2 ? Math.PI / n : 0)); c.translate(R0, 0); c.fillStyle = cs[(q + (i % 2)) % 5]; c.beginPath(); const s = R0 * 6.283 / n * 0.44; c.moveTo(-17, 0); c.lineTo(0, -s); c.lineTo(17, 0); c.lineTo(0, s); c.fill(); c.restore(); } } c.fillStyle = '#d9582f'; c.beginPath(); for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, q = k % 2 ? 18 : 36; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); });
  const tp = put(tb, mesh(new T.CylinderGeometry(0.58, 0.55, 0.07, 40), '#7a4526'), 0, 0.42, 0); const tt = put(tb, mesh(new T.CircleGeometry(0.555, 40), texMat(mo, { roughness: 0.3 })), 0, 0.457, 0, -Math.PI / 2); tt.castShadow = false; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; put(tb, box(0.05, 0.4, 0.05, '#5e3119', 0.01), Math.cos(a) * 0.4, 0.2, Math.sin(a) * 0.4, 0, -a); }
  const pouf = (x, z, c, c2) => { blob(st, x, z, 1.0, 1.0, 0.01); const p = group(st, x, 0.02, z); put(p, ball(0.36, [c, 0.6], 28), 0, 0.2, 0).scale.y = 0.6; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; put(p, tube([[Math.cos(a) * 0.04, 0.42, Math.sin(a) * 0.04], [Math.cos(a) * 0.25, 0.365, Math.sin(a) * 0.25], [Math.cos(a) * 0.365, 0.2, Math.sin(a) * 0.365]], 0.009, c2, 10), 0, 0, 0); } put(p, cyl(0.06, 0.06, 0.012, c2, 14), 0, 0.417, 0); }; pouf(1.75, 0.2, '#d9582f', '#f6e0b8'); pouf(0.35, 1.75, '#1f7a7a', '#f0b23e'); pouf(-0.35, 0.35, '#8d2140', '#f0b23e');
  const jar = (x, z, h, c, c2) => { blob(st, x, z, h * 1.1, h * 1.1); const q = group(st, x, 0, z); put(q, lathe([[0, 0], [h * 0.2, 0], [h * 0.36, h * 0.35], [h * 0.34, h * 0.6], [h * 0.17, h * 0.84], [h * 0.15, h * 0.94], [h * 0.21, h], [h * 0.17, h], [h * 0.12, h * 0.9], [0, h * 0.86]], [c, 0.45], 30), 0, 0, 0); [0.42, 0.52].forEach((k) => put(q, ring(h * 0.363, h * 0.014, [c2, 0.5], 6.283, 30), 0, h * k, 0, Math.PI / 2)); }; jar(-2.35, 2.55, 0.85, '#c9653a', '#f6e0b8'); jar(-1.75, 2.62, 0.55, '#2a7f9e', '#f6e7cd');
  [['#e08a1e', 2.5, 2.5], ['#c0392b', 2.0, 2.72], ['#d9b52c', 2.62, 1.95]].forEach((q) => { blob(st, q[1], q[2], 0.75, 0.75); const s = group(st, q[1], 0, q[2]); put(s, lathe([[0, 0], [0.2, 0], [0.25, 0.1], [0.23, 0.24], [0.25, 0.3], [0.21, 0.3], [0, 0.26]], ['#cdb48a', 1], 20), 0, 0, 0); put(s, cone(0.21, 0.24, [q[0], 1], 24), 0, 0.39, 0); });

  // ---------- five lanterns (the singing riddle) ----------
  const pads = [], lc = ['#ff4b3a', '#ffb02e', '#35c97a', '#3fa8ff', '#c25bff'], rod = []; for (let i = 0; i <= 14; i++) { const k = i / 14; rod.push([-2.2 + k * 3.4, 3.05 - Math.sin(k * Math.PI) * 0.16, -0.6 + 0.0 * k]); }
  put(st, tube([[-2.92, 3.3, -0.15], [-1.5, 3.12, -0.5], [0.2, 3.1, -1.1], [1.7, 3.32, -2.85]], 0.014, ['#4a3324', 0.6, 0.5], 40), 0, 0, 0); const cv = new T.CatmullRomCurve3([[-2.92, 3.3, -0.15], [-1.5, 3.12, -0.5], [0.2, 3.1, -1.1], [1.7, 3.32, -2.85]].map((p) => new T.Vector3(...p)));
  lc.forEach((c, i) => { const p = cv.getPointAt(0.13 + i * 0.185), q = live(group(g, p.x, p.y, p.z)), l = lantern(c, 0.92, i), drop = [0.16, 0.34, 0.12, 0.34, 0.16][i]; put(q, cyl(0.006, 0.006, drop, BRASS, 6), 0, -drop / 2, 0); put(q, l.g, 0, -drop - 0.03, 0); const h = glow(q, 0, -drop - 0.42, 0.05, 1.7, c, 0), pl = new T.PointLight(c, 0, 4.5, 1.7); pl.position.set(0, -drop - 0.42, 0); if (i % 2 === 0) q.add(pl); pads.push({ obj: q, mat: l.m, color: c, halo: h, light: i % 2 === 0 ? pl : null }); tickers.push((t) => { q.rotation.z = Math.sin(t * 0.8 + i) * 0.03; }); });
  hot.lanterns = { obj: pads[2].obj, at: [-0.55, 3.0, -0.85], look: [-0.4, 2.35, -0.9], dir: [0.6, 0.05, 1], size: 4.9 };

  // ---------- control box + door ----------
  const cb = live(group(R, 0.12, 1.02, 0.12)); put(cb, box(0.42, 0.52, 0.14, ['#e0a030', 0.4, 0.4], 0.03), 0, 0, 0.05); put(cb, box(0.32, 0.16, 0.02, ['#10251a', 0.2], 0.01), 0, 0.12, 0.125); const lcd = emit('#ff5a36', 1.2); [-0.1, -0.04, 0.04, 0.1].forEach((x) => put(cb, box(0.03, 0.08, 0.008, lcd, 0.004), x, 0.12, 0.138)); [0.1, 0.14].forEach((y) => put(cb, cube(0.012, 0.012, 0.008, lcd), 0, y, 0.138)); for (let i = 0; i < 6; i++) put(cb, box(0.07, 0.055, 0.025, ['#3a2a18', 0.5], 0.01), -0.1 + (i % 3) * 0.1, -0.07 - Math.floor(i / 3) * 0.085, 0.125); put(cb, tube([[0.2, 0.1, 0.05], [0.32, 0.12, 0.03], [0.4, 0.3, 0.02]], 0.016, ['#1b1b1b', 0.6], 14), 0, 0, 0);
  const cg = glow(cb, 0, 0.12, 0.2, 0.7, '#ff6a3c', 0.3);
  hot.box = { obj: cb, at: [0.12, 1.12, -2.7], look: [0.12, 1.02, -2.82], dir: [0.14, 0.12, 1], size: 1.5 };
  const dr = door(g, { x: 1.6, w: 2.02, h: 2.98, bar: [RUST, 0.45, 0.6], lock: '#d9a045', light: '#ffc27a', leaf: (p, w, h) => { const dm = texMat(rustTex('#2b6590', 12), { roughness: 0.5, metalness: 0.35 }); put(p, box(w - 0.03, h - 0.02, 0.07, dm, 0.015), w / 2, h / 2, -0.02); const c = put(p, corr(w - 0.2, h - 0.2, dm, { p: 0.34, d: 0.05 }), w / 2, 0.1, 0.017); [w * 0.28, w * 0.72].forEach((x) => { put(p, cyl(0.026, 0.026, h - 0.12, ['#aab2b8', 0.3, 0.85], 12), x, h / 2, 0.11); [0.4, 1.5, 2.6].forEach((y) => put(p, box(0.12, 0.07, 0.07, ['#7b848b', 0.4, 0.8], 0.012), x, y, 0.1)); }); } });
  hot.door = { obj: dr.g, at: [1.6, 1.5, -2.8], look: [1.6, 1.5, -2.9], dir: [0.22, 0.1, 1], size: 3.0 };
  const beam = new T.Mesh(new T.PlaneGeometry(0.05, 2.9), new T.MeshBasicMaterial({ color: '#ffb56a', transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false })); beam.userData.keep = true; put(g, beam, 2.63, 1.5, -2.87);

  const PL = (c, x, y, z, d) => { const p = new T.PointLight(c, 0, d || 5, 1.7); p.position.set(x, y, z); g.add(p); return p; };
  const l1 = PL('#ffc07a', -1.6, 1.6, 1.2, 5), l2 = PL('#ffd9a0', 0.1, 2.7, -2.1, 4), l4 = PL('#ffd08a', -1.4, 1.2, -1.6, 4.5);
  const fl = live(group(st, -1.55, 0.02, 1.55)), flm = emit('#ffbf6a', 0); put(fl, lathe([[0, 0], [0.1, 0], [0.12, 0.03], [0.12, 0.05], [0, 0.05]], BRASS, 20), 0, 0, 0); put(fl, cyl(0.085, 0.085, 0.24, flm, 18), 0, 0.17, 0).castShadow = false; put(fl, lathe([[0.1, 0], [0.1, 0.03], [0.04, 0.1], [0, 0.11]], BRASS, 20), 0, 0.29, 0); put(fl, ring(0.06, 0.008, BRASS, 6.283, 18), 0, 0.45, 0); const flh = glow(fl, 0, 0.2, 0, 1.6, '#ffb45a', 0);
  const bl = emit('#ffe2ad', 0); put(R, box(0.6, 0.05, 0.1, ['#3b2417', 0.6], 0.02), 0.12, 2.72, 0.24); put(R, box(0.5, 0.02, 0.06, bl, 0.008), 0.12, 2.69, 0.24).castShadow = false;
  lamps.push(
    { set: (k) => pads.forEach((p) => { p.base = k; p.mat.emissiveIntensity = 0.08 + 1.15 * k; p.halo.material.opacity = 0.32 * k; if (p.light) p.light.intensity = 2.6 * k; }) },
    { set: (k) => { mv.position.z = 0.35 + 1.0 * k; mv.position.x = -2.22 + 0.05 * k; flm.emissiveIntensity = 2.4 * k; flh.material.opacity = 0.42 * k; l1.intensity = 3 * k; } },
    { set: (k) => { bl.emissiveIntensity = 2.4 * k; l2.intensity = 2.8 * k; } },
    { set: (k) => { lcd.emissive.set(k > 0.5 ? '#4dff9a' : '#ff5a36'); cg.material.color.set(k > 0.5 ? '#4dff9a' : '#ff6a3c'); beam.material.opacity = 0.55 + 0.35 * k; } },
    { set: (k) => { l4.intensity = 3.4 * k; } });

  const clue = [], note = (par, x, y, z, rx, ry, rz) => { const q = live(group(par, x, y, z)); q.rotation.set(rx || 0, ry || 0, rz || 0); put(q, box(0.3, 0.21, 0.008, ['#fffdf4', 0.8], 0.004), 0, 0, 0); put(q, box(0.06, 0.05, 0.01, '#25d366', 0.004), 0.1, 0.06, 0.003); [0, 1, 2].forEach((k) => put(q, cube(0.2 - k * 0.04, 0.012, 0.002, '#9b9186'), k * 0.02 - 0.02, -k * 0.035, 0.006)); q.visible = false; clue.push(q); };
  note(tb, 0.12, 0.475, 0.15, -Math.PI / 2, 0, 0.5); note(st, 1.78, 0.47, 0.22, -Math.PI / 2, 0, -0.3); note(L, 0.05, 1.05, 0.12, -0.05, 0, 0.1);

  const steps = path(g, [[-0.75, 2.35, 0.35, 0.58], [0.0, 2.55, -0.25, 0.58], [2.15, 1.3, 0.2, 0.58], [1.95, -0.7, -0.15, 0.58], [1.65, -1.75, 0.1, 0.58]], (c) => { // paw prints
    c.beginPath(); c.ellipse(0, 20, 27, 22, 0, 0, 7); c.fill(); [[-32, -8, -0.4], [-12, -28, -0.12], [12, -28, 0.12], [32, -8, 0.4]].forEach((q) => { c.beginPath(); c.ellipse(q[0], q[1], 10, 14, q[2], 0, 7); c.fill(); }); }, '#9dffc4');

  bake(g);
  return { group: g, hot, lamps, door: dr, path: steps, pads, clue, seek: {}, cat: { obj: kt, eyes, gap },
    bg: 'radial-gradient(130% 75% at 50% 45%, #3d6f8f 0%, #1d3f63 45%, #0d1a35 100%)', env: ['#7fb0d8', '#d98a5a', '#2a1a20'],
    amb: { sky: '#bcd8ff', ground: '#6a3d30', lo: 0.75, hi: 0.95 }, key: { color: '#8fb4ff', color2: '#ffdcae', lo: 0.9, hi: 1.9, pos: [4, 11, 8.5] },
    onStep: (i, w) => { if (i === 4) { eyes.visible = false; kt.visible = true; w.tween(1.4, (k) => { kt.position.z = 0.3 + 0.95 * k; kt.position.y = Math.abs(Math.sin(k * Math.PI * 3)) * 0.12; w.shadows(0.2); }); } }, preset: () => { }, tick: (t, dt) => tickers.forEach((f) => f(t, dt)) };
}
