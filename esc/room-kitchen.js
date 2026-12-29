// Room 1: a family kitchen on a Friday evening, a moment before everybody arrives.
import * as T from './three.js';
import { box, cube, cyl, ball, cone, ring, lathe, plane, tube, slab, mesh, put, at, group, live, bake, tex, texMat, tileTex, woodTex, shade, rr, rnd, blob, glow, emit, picture, plant, leaf, textTex, C } from './kit.js';
import { S, shell, onLeft, onRight, door, path } from './frame.js';

const BR = ['#d8a548', 0.28, 0.9], GRN = '#1d5a50', GRN2 = '#174a43', MARB = ['#f1ece4', 0.25];

export function build() {
  const g = new T.Group(), st = group(g), lamps = [], hot = {}, tickers = [];
  const floor = texMat(tileTex((x, y) => (x + y) % 2 ? '#7d2f3a' : '#f3e6d2', 10, { grout: '#b79c86', gap: 4, vary: 0.1, seed: 4 }), { roughness: 0.42 });
  const wallT = tex(512, 512, (c, W, H) => { c.fillStyle = '#f0a98c'; c.fillRect(0, 0, W, H); const r = rnd(9); for (let i = 0; i < 900; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,240,225,.05)' : 'rgba(120,40,30,.04)'; c.beginPath(); c.ellipse(r() * W, r() * H, 6 + r() * 36, 4 + r() * 18, r() * 3, 0, 7); c.fill(); } }, [0.33, 0.33]);
  const wallM = texMat(wallT, { roughness: 0.92 });
  shell(st, { H: 4, floor, base: ['#5b2230', '#d8a548', '#3a1522'], leftWall: wallM, rightWall: wallM, cap: '#fbe9d6', leftHoles: [[-0.95, 1.62, 1.0, 3.12]], rightHoles: [[1.05, 0, 2.55, 2.9]] });
  const L = onLeft(st), R = onRight(st);

  // tiled strip
  const pat = tileTex((x, y, r) => ['#f7f1e6', '#f2eadb'][(x + y) % 2], 8, { grout: '#cdbda6', gap: 5, seed: 8, rep: [1, 1], deco: (c, x, y, q, i, j) => {
    c.save(); c.translate(x + q / 2, y + q / 2); c.strokeStyle = c.fillStyle = (i + j) % 2 ? '#1f6f8b' : '#1d5a50'; c.lineWidth = q * 0.05;
    if ((i + j) % 2) { for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.beginPath(); c.ellipse(0, -q * 0.22, q * 0.09, q * 0.18, 0, 0, 7); c.fill(); } c.fillStyle = '#e8b04a'; c.beginPath(); c.arc(0, 0, q * 0.09, 0, 7); c.fill(); } else { c.beginPath(); c.arc(0, 0, q * 0.28, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, q * 0.1, 0, 7); c.fill(); for (let k = 0; k < 4; k++) { c.rotate(Math.PI / 2); c.beginPath(); c.arc(q * 0.5, q * 0.5, q * 0.2, 0, 7); c.fill(); } }
    c.restore(); } });
  const strip = (P, u0, u1, y0, y1) => { const p = plane(u1 - u0, y1 - y0, texMat(pat, { roughness: 0.3 })); const uv = p.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (u1 - u0) / 1.6, uv.getY(i) * (y1 - y0) / 1.6); put(P, p, (u0 + u1) / 2, (y0 + y1) / 2, 0.012).castShadow = false; };
  pat.wrapS = pat.wrapT = T.RepeatWrapping;
  strip(L, -1.45, 3, 0.95, 1.6); strip(L, 1.02, 3, 1.6, 1.95);
  // skirting + picture rail
  put(R, box(4.05, 0.16, 0.05, '#fbe9d6', 0.015), -0.98, 0.08, 0.025); put(R, box(0.45, 0.16, 0.05, '#fbe9d6', 0.015), 2.78, 0.08, 0.025);

  // ---------- counter run on the left wall ----------
  const top = 0.95, D = 0.78;
  put(L, box(4.42, top - 0.14, D - 0.08, GRN, 0.02), 0.79, (top - 0.14) / 2 + 0.08, (D - 0.08) / 2);
  put(L, box(4.42, 0.1, D - 0.16, '#0e2f2a', 0.01), 0.79, 0.05, (D - 0.16) / 2);
  put(L, box(4.48, 0.075, D + 0.03, MARB, 0.02), 0.77, top - 0.035, (D + 0.03) / 2);
  const front = (u, w, y, h, knob) => { put(L, box(w - 0.05, h - 0.04, 0.03, shade(GRN, 0.05), 0.012), u, y, D - 0.065); put(L, box(w - 0.17, h - 0.16, 0.02, GRN2, 0.008), u, y, D - 0.052); put(L, knob === 'h' ? box(0.2, 0.025, 0.035, BR, 0.01) : ball(0.028, BR, 12), u + (knob === 'h' ? 0 : knob * (w / 2 - 0.1)), knob === 'h' ? y : y + h / 2 - 0.12, D - 0.03); };
  front(0.28, 0.56, 0.47, 0.66, -1); front(-0.28, 0.56, 0.47, 0.66, 1);
  [[2.62, 0.64], [2.62, 0.41], [2.62, 0.2]].forEach((q) => front(q[0], 0.7, q[1], 0.23, 'h'));
  // a cupboard that opens
  put(L, box(0.62, 0.62, 0.02, '#0b1f1c', 0.005), -0.93, 0.47, D - 0.07);
  const cup = live(group(L, -1.22, 0.47, D - 0.05)); put(cup, box(0.58, 0.63, 0.03, shade(GRN, 0.05), 0.012), 0.29, 0, 0); put(cup, box(0.44, 0.49, 0.02, GRN2, 0.008), 0.29, 0, 0.013); put(cup, ball(0.028, BR, 12), 0.5, 0.18, 0.035);
  // oven
  const ov = group(L, 1.55, 0, D - 0.02);
  put(ov, box(1.02, 0.84, 0.1, ['#f4ead8', 0.35], 0.04), 0, 0.47, -0.03); put(ov, box(0.74, 0.42, 0.03, ['#2a1b1d', 0.12, 0.3], 0.03), 0, 0.38, 0.03); put(ov, cyl(0.022, 0.022, 0.72, BR, 12), 0, 0.66, 0.08, 0, 0, Math.PI / 2);
  const ovenGlow = new T.MeshStandardMaterial({ color: '#1a0c08', emissive: '#ff8a2a', emissiveIntensity: 0.15, roughness: 0.2 }); put(ov, box(0.62, 0.3, 0.012, ovenGlow, 0.02), 0, 0.38, 0.046);
  [-0.36, -0.18, 0, 0.18, 0.36].forEach((u) => { put(ov, cyl(0.045, 0.05, 0.04, BR, 16), u, 0.79, 0.035, Math.PI / 2); put(ov, cube(0.01, 0.05, 0.01, '#5b2230'), u, 0.79, 0.057); });
  put(L, box(0.98, 0.03, 0.62, ['#23191f', 0.2, 0.5], 0.012), 1.55, top + 0.015, 0.4);
  [[1.32, 0.26], [1.78, 0.26], [1.32, 0.54], [1.78, 0.54]].forEach((q) => put(L, ring(0.13, 0.018, ['#3c3238', 0.5, 0.6], 6.283, 24), q[0], top + 0.04, q[1], Math.PI / 2));
  // hood
  put(L, box(1.05, 0.12, 0.6, BR, 0.03), 1.55, 2.62, 0.3); put(L, slab([[-0.5, 0], [0.5, 0], [0.2, 0.55], [-0.2, 0.55]], 0.42, BR, 0.01), 1.55, 2.68, 0.02); put(L, box(0.4, 0.9, 0.36, BR, 0.02), 1.55, 3.6, 0.2);
  // big pot with a lid that opens
  const pot = group(L, 1.78, top + 0.05, 0.28); put(pot, cyl(0.2, 0.19, 0.27, ['#c43d3d', 0.3], 28), 0, 0.135, 0); put(pot, cyl(0.18, 0.18, 0.01, ['#7a1f22', 0.6], 24), 0, 0.262, 0); [-1, 1].forEach((s) => put(pot, ring(0.05, 0.014, ['#c43d3d', 0.3], 6.283, 14), s * 0.215, 0.19, 0, Math.PI / 2));
  const lid = live(group(pot, 0, 0.275, 0)); put(lid, lathe([[0, 0.075], [0.1, 0.06], [0.2, 0.012], [0.205, 0], [0, 0]], ['#c43d3d', 0.3], 28), 0, 0, 0); put(lid, ball(0.03, BR, 12), 0, 0.095, 0);
  const pan = group(L, 1.32, top + 0.055, 0.54); put(pan, lathe([[0, 0], [0.15, 0], [0.18, 0.05], [0.17, 0.05], [0.145, 0.012], [0, 0.012]], ['#2a2529', 0.35, 0.5], 28), 0, 0, 0); put(pan, box(0.04, 0.02, 0.26, '#3b2417', 0.01), 0, 0.045, 0.28);
  const eg = put(pan, ball(0.07, ['#fffdf5', 0.4], 16), -0.03, 0.02, 0); eg.scale.y = 0.18; put(pan, ball(0.032, ['#ffb52e', 0.3], 12), -0.03, 0.032, 0).scale.y = 0.6; const eg2 = put(pan, ball(0.06, ['#fffdf5', 0.4], 16), 0.07, 0.02, 0.06); eg2.scale.y = 0.18; put(pan, ball(0.028, ['#ffb52e', 0.3], 12), 0.07, 0.03, 0.06).scale.y = 0.6;
  // sink + tap
  put(L, box(0.62, 0.02, 0.44, ['#c9ccd0', 0.25, 0.8], 0.01), 0, top + 0.006, 0.42); put(L, box(0.52, 0.01, 0.34, ['#5d6368', 0.35, 0.8], 0.01), 0, top + 0.018, 0.42);
  put(L, tube([[0, 0, 0], [0, 0.28, 0], [0, 0.4, 0.07], [0, 0.36, 0.2], [0, 0.3, 0.21]], 0.022, BR), 0, top, 0.12); [-0.12, 0.12].forEach((u) => { put(L, cyl(0.02, 0.028, 0.08, BR, 12), u, top + 0.04, 0.12); put(L, box(0.09, 0.02, 0.02, BR, 0.008), u, top + 0.09, 0.12); });
  // window: dusk outside, curtain, sill with herbs
  const dusk = tex(256, 256, (c, W, H) => { const a = c.createLinearGradient(0, 0, 0, H); a.addColorStop(0, '#2b2a63'); a.addColorStop(0.5, '#a2527e'); a.addColorStop(0.8, '#ff9a5c'); a.addColorStop(1, '#ffc978'); c.fillStyle = a; c.fillRect(0, 0, W, H); c.fillStyle = '#ffffffcc'; [[40, 40], [90, 24], [150, 60], [210, 34], [120, 84]].forEach((p) => c.fillRect(p[0], p[1], 2, 2)); c.fillStyle = '#1f1a3e'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, 190); c.quadraticCurveTo(60, 160, 110, 196); c.quadraticCurveTo(170, 150, 256, 186); c.lineTo(256, H); c.fill(); c.fillStyle = '#ffd98a'; [[30, 214], [46, 222], [130, 218], [190, 210], [204, 222]].forEach((p) => c.fillRect(p[0], p[1], 6, 7)); });
  const wm = new T.MeshBasicMaterial({ map: dusk }); const wp = new T.Mesh(new T.PlaneGeometry(2.05, 1.6), wm); put(L, wp, 0.02, 2.37, -0.19).castShadow = false;
  const fr = '#fbf1e0'; put(L, box(2.1, 0.09, 0.14, fr, 0.02), 0.02, 3.14, 0.0); put(L, box(2.24, 0.08, 0.3, fr, 0.02), 0.02, 1.6, 0.06); [-0.98, 0.02, 1.02].forEach((u) => put(L, box(0.075, 1.5, 0.12, fr, 0.015), u, 2.37, -0.02)); put(L, box(2.0, 0.045, 0.06, fr, 0.01), 0.02, 2.62, -0.03);
  put(L, cyl(0.02, 0.02, 2.5, BR, 10), 0.02, 3.3, 0.14, 0, 0, Math.PI / 2); [-1.24, 1.28].forEach((u) => put(L, ball(0.045, BR, 12), u, 3.3, 0.14));
  const curt = tex(128, 128, (c) => { c.fillStyle = '#f7d9a8'; c.fillRect(0, 0, 128, 128); c.fillStyle = '#d6574e'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(16 + i * 32 + (j % 2) * 16, 16 + j * 32, 5, 0, 7); c.fill(); } }, [3, 1]);
  const val = new T.PlaneGeometry(2.36, 0.5, 60, 4), vp = val.attributes.position; for (let i = 0; i < vp.count; i++) { vp.setZ(i, Math.sin(vp.getX(i) * 22) * 0.035); if (vp.getY(i) < -0.2) vp.setY(i, vp.getY(i) + Math.abs(Math.sin(vp.getX(i) * 5.3)) * 0.07); } val.computeVertexNormals(); put(L, mesh(val, texMat(curt, { side: T.DoubleSide })), 0.02, 3.06, 0.14);
  put(L, plant({ seed: 2, pr: 0.085, len: 0.24, n: 12, pot: '#2f7f8f', leaf: '#4c9c4d' }), -0.6, 1.64, 0.1); put(L, plant({ seed: 6, pr: 0.085, len: 0.2, n: 16, pot: '#e0a63a', leaf: '#69a83f', wide: 0.45 }), 0.55, 1.64, 0.1); put(L, plant({ seed: 9, pr: 0.075, len: 0.28, n: 9, pot: '#b5483f', leaf: '#357f55', wide: 0.2 }), 0.82, 1.64, 0.1);

  // ---------- fridge ----------
  const F = live(group(L, -2.12, 0, 0)), fc = ['#e9b44c', 0.28], fw = 1.12, fh = 2.35, fd = 0.86;
  put(F, box(fw, fh - 0.08, fd, fc, 0.1), 0, fh / 2 + 0.06, fd / 2); [-0.42, 0.42].forEach((u) => put(F, cyl(0.04, 0.03, 0.1, BR, 10), u, 0.05, 0.72));
  const fdoor = live(group(F, -fw / 2 + 0.03, 0, fd)); put(fdoor, box(fw - 0.04, 1.42, 0.09, fc, 0.06), fw / 2 - 0.03, 0.86, 0.03);
  put(F, box(fw - 0.04, 0.66, 0.09, fc, 0.06), 0, 1.98, fd + 0.03); put(F, box(0.05, 0.34, 0.06, BR, 0.02), 0.42, 1.9, fd + 0.1); put(fdoor, box(0.05, 0.5, 0.06, BR, 0.02), fw / 2 + 0.39, 1.12, 0.1);
  put(F, box(0.3, 0.07, 0.02, BR, 0.01), -0.3, 2.14, fd + 0.085);
  const inside = new T.MeshStandardMaterial({ color: '#dff3ff', emissive: '#cfeaff', emissiveIntensity: 0 }); const fi = put(F, box(fw - 0.16, 1.26, 0.03, inside, 0.02), 0, 0.86, fd + 0.004);
  [0.55, 0.95].forEach((y) => { put(F, box(fw - 0.2, 0.02, 0.05, ['#ffffff', 0.2], 0.006), 0, y, fd + 0.02); }); [['#d6453d', -0.3, 0.6], ['#59a14a', -0.12, 0.61], ['#f2c84b', 0.1, 0.6], ['#e77f2e', 0.28, 0.61], ['#fff', -0.25, 1.03], ['#7a4ca0', 0.05, 1.02], ['#d6453d', 0.26, 1.02]].forEach((q) => put(F, ball(0.055, [q[0], 0.4], 12), q[1], q[2], fd + 0.03).scale.z = 0.5);
  const notes = [];
  [['#fff3b0', -0.27, 1.32, 0.08], ['#ffd1dc', 0.1, 1.36, -0.06], ['#cdeac0', -0.24, 0.98, -0.07], ['#bfe3ff', 0.13, 1.0, 0.06]].forEach((q, i) => {
    const n = group(fdoor, fw / 2 - 0.03 + q[1], q[2], 0.083); n.rotation.z = q[3]; put(n, box(0.27, 0.25, 0.006, [q[0], 0.9], 0.003), 0, 0, 0); for (let k = 0; k < 4; k++) put(n, cube(0.19 - (k === 3 ? 0.08 : 0), 0.009, 0.002, '#7b7268'), k === 3 ? 0.04 : 0, 0.05 - k * 0.04, 0.005);
    put(n, cyl(0.024, 0.024, 0.02, [['#d6453d', '#2f7f8f', '#e77f2e', '#7a4ca0'][i], 0.3], 14), 0, 0.1, 0.012, Math.PI / 2); notes.push(n);
  });
  put(F, plant({ seed: 12, pr: 0.15, len: 0.5, n: 15, pot: '#f4ead8', leaf: '#3d8a58' }), -0.28, fh + 0.02, 0.4);
  const bask = group(F, 0.2, fh + 0.02, 0.42); put(bask, lathe([[0, 0], [0.18, 0], [0.23, 0.17], [0.215, 0.17], [0.165, 0.02], [0, 0.02]], ['#b98447', 0.9], 20), 0, 0, 0); [0.05, 0.1, 0.15].forEach((y) => put(bask, ring(0.185 + y * 0.3, 0.012, ['#8f5f2c', 0.9], 6.283, 24), 0, y, 0, Math.PI / 2));
  hot.fridge = { obj: F, at: [-2.05, 1.5, 2.12], look: [-2.1, 1.25, 2.12], dir: [1, 0.12, 0.16], size: 1.9 };

  // ---------- spice shelf (the singing jars) ----------
  const sh = group(L, 2.42, 1.98, 0); put(sh, box(1.02, 0.05, 0.26, '#7a4526', 0.012), 0, 0, 0.13); [-0.4, 0.4].forEach((u) => put(sh, box(0.04, 0.16, 0.2, '#5e3119', 0.01), u, -0.09, 0.1));
  const jars = [], jc = ['#d23b2f', '#f0a81e', '#5fa53a', '#8a4b9e', '#2c8fb3'];
  jc.forEach((c, i) => {
    const j = live(group(sh, -0.4 + i * 0.2, 0.025, 0.13)), m = new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0, roughness: 0.5 });
    put(j, cyl(0.07, 0.07, 0.17, m, 20), 0, 0.09, 0); put(j, cyl(0.076, 0.076, 0.21, new T.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, roughness: 0.05 }), 20), 0, 0.108, 0).castShadow = false; put(j, cyl(0.072, 0.072, 0.05, BR, 20), 0, 0.235, 0); put(j, box(0.08, 0.06, 0.01, '#fff8e8', 0.004), 0, 0.1, 0.078);
    jars.push({ obj: j, mat: m, color: c, halo: glow(j, 0, 0.12, 0.1, 0.62, c, 0) });
  });
  hot.spice = { obj: sh, at: [-2.8, 2.2, -2.42], look: [-2.87, 2.12, -2.42], dir: [1, 0.16, 0.1], size: 1.75 };

  // ---------- right wall: photo string, sideboard, clock ----------
  const sb = group(R, -0.95, 0, 0); blob(st, -0.95, -2.7, 2.6, 1);
  put(sb, box(2.1, 0.62, 0.52, '#8a4b2a', 0.03), 0, 0.5, 0.28); put(sb, box(2.18, 0.05, 0.58, '#a35c33', 0.015), 0, 0.83, 0.29); [-0.9, 0.9].forEach((u) => [0.1, 0.46].forEach((z) => put(sb, cyl(0.035, 0.022, 0.2, '#5e3119', 10), u, 0.1, z)));
  [-0.68, 0, 0.68].forEach((u) => { put(sb, box(0.62, 0.5, 0.02, '#9c5730', 0.012), u, 0.5, 0.545); put(sb, ball(0.026, BR, 12), u, 0.62, 0.565); });
  const bread = group(sb, 0.62, 0.855, 0.28); put(bread, box(0.6, 0.3, 0.32, ['#f4ead8', 0.35], 0.09), 0, 0.15, 0); const bl = live(group(bread, 0, 0.17, -0.1)); put(bl, box(0.56, 0.2, 0.035, ['#c9563c', 0.35], 0.015), 0, 0, 0.27); put(bl, ball(0.022, BR, 10), 0, -0.05, 0.295); put(bread, box(0.48, 0.18, 0.02, '#2a1710', 0.01), 0, 0.14, 0.157);
  const vase = group(sb, -0.72, 0.855, 0.27); put(vase, lathe([[0, 0], [0.09, 0], [0.13, 0.12], [0.1, 0.25], [0.055, 0.32], [0.075, 0.37], [0.06, 0.37], [0, 0.3]], ['#2f7f8f', 0.2], 28), 0, 0, 0);
  const rf = rnd(3); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, q = 0.1 + rf() * 0.14, y = 0.6 + rf() * 0.22; put(vase, tube([[0, 0.33, 0], [Math.cos(a) * q * 0.4, 0.5, Math.sin(a) * q * 0.4], [Math.cos(a) * q, y, Math.sin(a) * q]], 0.007, '#4b8a43', 8), 0, 0, 0); const fcx = ['#ff7a8a', '#ffd166', '#fff4ea'][i % 3]; for (let k = 0; k < 5; k++) { const b = k / 5 * 6.283; put(vase, ball(0.032, fcx, 8), Math.cos(a) * q + Math.cos(b) * 0.035, y + 0.01, Math.sin(a) * q + Math.sin(b) * 0.035).scale.y = 0.6; } put(vase, ball(0.022, '#e08a1e', 8), Math.cos(a) * q, y + 0.022, Math.sin(a) * q); }
  // candles for Friday
  const tray = group(sb, -0.12, 0.855, 0.28); put(tray, cyl(0.24, 0.22, 0.02, ['#e3e6ea', 0.2, 0.9], 28), 0, 0.01, 0); const flames = [];
  [-0.09, 0.09].forEach((u) => { put(tray, lathe([[0, 0], [0.05, 0], [0.02, 0.04], [0.018, 0.1], [0.035, 0.13], [0.03, 0.14], [0, 0.14]], ['#e3e6ea', 0.2, 0.9], 20), u, 0.02, 0); put(tray, cyl(0.02, 0.02, 0.15, '#fff8ea', 12), u, 0.23, 0); const f = live(group(tray, u, 0.335, 0)); const fm = emit('#ffb347', 0); const fl = put(f, ball(0.02, fm, 10), 0, 0, 0); fl.scale.set(0.8, 1.9, 0.8); fl.castShadow = false; flames.push({ f, fm, h: glow(f, 0, 0.01, 0, 0.75, '#ffb04a', 0) }); });
  // string of photos
  const line = [], pics = []; for (let i = 0; i <= 12; i++) { const k = i / 12; line.push([-2.35 + k * 2.75, 2.72 - Math.sin(k * Math.PI) * 0.17, 0.05]); }
  put(R, tube(line, 0.008, '#fff4dd', 40), 0, 0, 0); [[-2.35, 2.72], [0.4, 2.72]].forEach((q) => put(R, ball(0.03, BR, 10), q[0], q[1], 0.04));
  for (let i = 0; i < 5; i++) { const k = 0.1 + i * 0.2, u = -2.35 + k * 2.75, y = 2.72 - Math.sin(k * Math.PI) * 0.17, p = live(group(R, u, y, 0.06)), q = picture(0.36, 0.4, '#fffaf0', 0.035); put(p, q, 0, -0.27, 0); put(p, box(0.03, 0.09, 0.04, '#c98a4b', 0.006), 0, 0, 0.02); p.rotation.z = (i % 2 ? 1 : -1) * 0.04; pics.push({ g: p, m: q.userData.photo, asp: q.userData.asp }); tickers.push((t) => { p.rotation.z = (i % 2 ? 1 : -1) * 0.04 + Math.sin(t * 0.9 + i) * 0.015; }); }
  hot.photos = { obj: pics[2].g, at: [-0.95, 2.35, -2.9], look: [-0.97, 2.38, -2.9], dir: [0.1, 0.05, 1], size: 3.1 };
  // clock
  const ck = group(R, 0.42, 3.4, 0.03); put(ck, cyl(0.33, 0.33, 0.07, BR, 40), 0, 0, 0.02, Math.PI / 2);
  const face = tex(256, 256, (c) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#5b2230'; c.translate(128, 128); for (let i = 0; i < 60; i++) { c.save(); c.rotate(i / 60 * Math.PI * 2); c.fillRect(-(i % 5 ? 1 : 3), -112, i % 5 ? 2 : 6, i % 5 ? 7 : 18); c.restore(); } }); const fp = put(ck, mesh(new T.CircleGeometry(0.285, 40), texMat(face, { roughness: 0.5 })), 0, 0, 0.058); fp.castShadow = false;
  const hh = live(group(ck, 0, 0, 0.066)), mh = live(group(ck, 0, 0, 0.07)); put(hh, box(0.03, 0.16, 0.008, '#5b2230', 0.004), 0, 0.065, 0); put(mh, box(0.02, 0.23, 0.008, '#c43d3d', 0.004), 0, 0.1, 0); put(ck, ball(0.022, BR, 10), 0, 0, 0.075);
  const setClock = (h, m) => { mh.rotation.z = -m / 60 * Math.PI * 2; hh.rotation.z = -((h % 12) + m / 60) / 12 * Math.PI * 2; }; setClock(17, 45);

  // ---------- the table in the middle ----------
  const tb = group(st, 0.35, 0, 0.55); blob(st, 0.35, 0.55, 3.1, 2.4);
  const rug = tex(512, 512, (c, W) => { c.fillStyle = '#1d5a50'; c.beginPath(); c.arc(256, 256, 254, 0, 7); c.fill(); [[236, '#f3e6d2', 8], [214, '#e9b44c', 10], [150, '#f3e6d2', 5], [90, '#e9b44c', 8]].forEach((q) => { c.strokeStyle = q[1]; c.lineWidth = q[2]; c.beginPath(); c.arc(256, 256, q[0], 0, 7); c.stroke(); }); c.fillStyle = '#d6574e'; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; c.beginPath(); c.arc(256 + Math.cos(a) * 182, 256 + Math.sin(a) * 182, 12, 0, 7); c.fill(); } });
  const rg = put(tb, mesh(new T.CircleGeometry(1.75, 56), texMat(rug, { transparent: false, roughness: 1 })), 0, 0.014, 0, -Math.PI / 2); rg.castShadow = false;
  const tw = texMat(woodTex('#b5743f', { planks: 5, seed: 11, vary: 0.12, long: true }), { roughness: 0.5 });
  const tt = put(tb, mesh(new T.CylinderGeometry(1.12, 1.12, 0.075, 56), tw), 0, 0.86, 0); { const uv = tt.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.9, uv.getY(i) * 0.9); }
  put(tb, ring(1.11, 0.035, '#8a4f28', 6.283, 56), 0, 0.86, 0, Math.PI / 2); put(tb, lathe([[0, 0], [0.55, 0], [0.5, 0.06], [0.16, 0.14], [0.11, 0.4], [0.16, 0.7], [0.4, 0.82], [0, 0.82]], '#8a4f28', 32), 0, 0.015, 0);
  const chair = (a) => { const q = group(tb, Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5, -a - Math.PI / 2); put(q, cyl(0.27, 0.25, 0.05, '#c9563c', 28), 0, 0.5, 0); put(q, cyl(0.24, 0.25, 0.04, ['#e9b44c', 1], 28), 0, 0.54, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((s) => put(q, cyl(0.022, 0.018, 0.5, '#8a4f28', 8), s[0] * 0.17, 0.25, s[1] * 0.17, s[1] * 0.08, 0, -s[0] * 0.08)); [-0.17, 0, 0.17].forEach((u) => put(q, cyl(0.014, 0.014, 0.46, '#8a4f28', 8), u, 0.75, -0.22, -0.12)); put(q, box(0.46, 0.1, 0.035, '#8a4f28', 0.015), 0, 0.99, -0.25, -0.12); };
  [2.75, 4.1, -0.35].forEach(chair);
  // salad bowl waiting to be filled
  const bowl = live(group(tb, 0.12, 0.9, 0.1)); put(bowl, lathe([[0, 0], [0.13, 0], [0.16, 0.02], [0.34, 0.2], [0.36, 0.24], [0.335, 0.24], [0.15, 0.045], [0, 0.04]], ['#fff6e6', 0.2], 40), 0, 0, 0); put(bowl, ring(0.35, 0.014, ['#1f6f8b', 0.25], 6.283, 40), 0, 0.237, 0, Math.PI / 2);
  hot.bowl = { obj: bowl, at: [0.47, 1.35, 0.65], look: [0.45, 1.05, 0.65], dir: [0.8, 0.9, 1], size: 2.6 };
  const salad = live(group(bowl, 0, 0.06, 0)), rs = rnd(21); for (let i = 0; i < 46; i++) { const a = rs() * 6.283, q = Math.sqrt(rs()) * 0.25, k = i % 5, y = 0.06 + (0.25 - q) * 0.45 + rs() * 0.03; const col = ['#d6362c', '#5aa63e', '#7fc24f', '#8a4b9e', '#f2d14e'][k]; const e = k === 1 || k === 2 ? leaf(0.14, 0.09, col) : k === 3 ? ring(0.035, 0.009, col, 6.283, 12) : k === 4 ? ball(0.03, col, 8) : box(0.06, 0.05, 0.05, col, 0.012); put(salad, e, Math.cos(a) * q, y, Math.sin(a) * q, rs() * 2, rs() * 6, rs() * 2); } salad.scale.setScalar(0.001); salad.visible = false;
  // cutting board, challah, plates
  const bd = group(tb, -0.5, 0.9, 0.42, 0.5); put(bd, box(0.56, 0.035, 0.36, '#d9a066', 0.015), 0, 0.018, 0); put(bd, box(0.3, 0.012, 0.045, ['#dfe4e8', 0.2, 0.9], 0.004), 0.02, 0.045, 0.08); put(bd, box(0.13, 0.025, 0.035, '#3b2417', 0.01), 0.23, 0.048, 0.08); [0, 1, 2].forEach((i) => put(bd, cyl(0.045, 0.045, 0.012, ['#cfe8a0', 0.5], 16), -0.17 + i * 0.05, 0.045 + i * 0.006, -0.07, 0.15));
  const ch = group(tb, -0.38, 0.9, -0.42, -0.35); put(ch, box(0.62, 0.02, 0.32, ['#fffaf0', 0.95], 0.006), 0, 0.01, 0); for (let i = 0; i < 6; i++) { const b = put(ch, ball(0.095, ['#b86a25', 0.4], 16), -0.21 + i * 0.084, 0.085, (i % 2 ? 1 : -1) * 0.03, 0, (i % 2 ? 1 : -1) * 0.6); b.scale.set(1.05 - Math.abs(i - 2.5) * 0.1, 0.8, 1.2 - Math.abs(i - 2.5) * 0.12); } for (let i = 0; i < 26; i++) put(ch, ball(0.007, '#fff1c9', 5), -0.22 + rs() * 0.44, 0.155 + rs() * 0.01, (rs() - 0.5) * 0.12);
  [[0.72, 0.42], [0.6, -0.5]].forEach((q) => { put(tb, cyl(0.17, 0.12, 0.02, ['#fffaf0', 0.2], 32), q[0], 0.91, q[1]); put(tb, ring(0.15, 0.006, ['#c43d3d', 0.3], 6.283, 32), q[0], 0.921, q[1], Math.PI / 2); });

  // pendant lamp above the table
  const pl = live(group(g, 0.35, 3.05, 0.55)); put(pl, lathe([[0.03, 0.34], [0.1, 0.33], [0.3, 0.2], [0.42, 0], [0.4, 0], [0.28, 0.18], [0.09, 0.3], [0, 0.31]], [BR[0], 0.3, 0.85], 40), 0, 0, 0); put(pl, cyl(0.008, 0.008, 1.4, '#3b2417', 6), 0, 1.0, 0); const bulb = emit('#ffd890', 0); put(pl, ball(0.09, bulb, 16), 0, 0.07, 0).castShadow = false; const ph = glow(pl, 0, 0, 0, 2.4, '#ffca70', 0); const pLight = new T.PointLight('#ffcb7d', 0, 9, 1.6); pLight.position.set(0, -0.15, 0); pl.add(pLight);
  tickers.push((t) => { pl.rotation.z = Math.sin(t * 0.7) * 0.012; pl.rotation.x = Math.cos(t * 0.6) * 0.012; });

  // ---------- door ----------
  const dr = door(g, { x: 1.8, w: 1.5, h: 2.9, bar: ['#5b2230', 0.45, 0.2], light: '#ffdf9a', leaf: (p, w, h) => {
    put(p, box(w - 0.03, h - 0.02, 0.09, GRN, 0.02), w / 2, h / 2, 0); [[0.42, 0.62], [1.32, 0.9]].forEach((q) => [0.27, 0.73].forEach((k) => { put(p, box(w * 0.38, q[1], 0.03, shade(GRN, 0.07), 0.015), w * k, q[0] + 0.1, 0.045); put(p, box(w * 0.29, q[1] - 0.14, 0.03, GRN2, 0.012), w * k, q[0] + 0.1, 0.055); }));
    const gl = new T.MeshStandardMaterial({ color: '#ffe9b8', emissive: '#ffcf70', emissiveIntensity: 0.55, roughness: 0.3 }); [0.27, 0.73].forEach((k) => put(p, box(w * 0.36, 0.56, 0.04, gl, 0.02), w * k, 2.36, 0.045)); put(p, box(0.05, 0.6, 0.07, shade(GRN, 0.07), 0.01), w / 2, 2.36, 0.05); put(p, ball(0.055, BR, 16), w - 0.14, 1.28, 0.1); put(p, cyl(0.02, 0.02, 0.1, BR, 10), w - 0.14, 1.28, 0.05, Math.PI / 2); } });
  [-0.84, 0.84].forEach((u) => put(R, box(0.16, 3.0, 0.12, '#fbe9d6', 0.02), 1.8 + u, 1.5, 0.03)); put(R, box(1.96, 0.18, 0.15, '#fbe9d6', 0.02), 1.8, 3.02, 0.04);
  const sg = textTex(512, 128, (c, W, H) => { c.fillStyle = '#5b2230'; rr(c, 4, 4, W - 8, H - 8, 26); c.fill(); c.strokeStyle = '#e9b44c'; c.lineWidth = 6; rr(c, 14, 14, W - 28, H - 28, 20); c.stroke(); c.fillStyle = '#ffe9c4'; c.font = '700 84px Karantina, sans-serif'; c.fillText('פינת האוכל', W / 2, H / 2 + 4); }); put(R, box(1.16, 0.29, 0.05, texMat(sg, { roughness: 0.6 }), 0.01), 1.8, 3.34, 0.05);
  hot.door = { obj: dr.g, at: [1.8, 1.5, -2.8], look: [1.8, 1.5, -2.9], dir: [0.22, 0.1, 1], size: 2.7 };

  // ---------- extra lamps, switched on one by one ----------
  const under = emit('#ffd9a0', 0); put(L, box(0.8, 0.02, 0.1, under, 0.008), 1.55, 2.55, 0.3).castShadow = false; const uL = new T.PointLight('#ffc27a', 0, 4.5, 1.7); uL.position.set(-2.5, 2.3, -1.5); g.add(uL);
  const sc = live(group(R, -0.95, 3.25, 0.12)); put(sc, cone(0.16, 0.2, ['#fff1d8', 0.6], 24), 0, 0, 0); put(sc, box(0.05, 0.1, 0.12, BR, 0.01), 0, 0.05, -0.06); const scB = emit('#ffd890', 0); put(sc, ball(0.05, scB, 12), 0, -0.09, 0).castShadow = false; const scH = glow(sc, 0, -0.1, 0.05, 1.5, '#ffca70', 0), scL = new T.PointLight('#ffc987', 0, 5, 1.7); scL.position.set(-0.95, 3.0, -2.45); g.add(scL);
  const candL = new T.PointLight('#ff9d3c', 0, 3.2, 1.8); candL.position.set(-1.07, 1.45, -2.5); g.add(candL);
  const frL = new T.PointLight('#cfe9ff', 0, 3.4, 1.8); frL.position.set(-1.7, 1.2, 2.1); g.add(frL);
  lamps.push(
    { set: (k) => { bulb.emissiveIntensity = 2.6 * k; ph.material.opacity = 0.5 * k; pLight.intensity = 7 * k; } },
    { set: (k) => { inside.emissiveIntensity = 0.9 * k; frL.intensity = 3 * k; fdoor.rotation.y = -1.15 * k; } },
    { set: (k) => { under.emissiveIntensity = 2.4 * k; uL.intensity = 3.2 * k; ovenGlow.emissiveIntensity = 0.15 + 1.3 * k; } },
    { set: (k) => { scB.emissiveIntensity = 2.4 * k; scH.material.opacity = 0.25 * k; scL.intensity = 2.6 * k; } },
    { set: (k) => { flames.forEach((f) => { f.fm.emissiveIntensity = 3 * k; f.h.material.opacity = 0.6 * k; }); candL.intensity = 2.2 * k; } });
  tickers.push((t) => { flames.forEach((f, i) => { const n = Math.sin(t * 9 + i * 2) * 0.12 + Math.sin(t * 17 + i) * 0.07; f.f.scale.set(1 - n * 0.3, 1 + n, 1 - n * 0.3); }); });

  // ---------- hidden salad ----------
  const seek = {};
  const item = (id, o, par, x, y, z, s, open) => { const q = live(group(par, x, y, z)); q.add(o); q.scale.setScalar(s || 1); if (open) q.visible = false; seek[id] = { obj: q, open }; };
  const veg = (f) => { const q = new T.Group(); f(q); return q; };
  item('tomato', veg((q) => { put(q, ball(0.1, ['#e0301e', 0.25], 20), 0, 0, 0).scale.y = 0.85; for (let i = 0; i < 5; i++) put(q, leaf(0.08, 0.035, '#3f8f3a'), 0, 0.075, 0, 1.2, i * 1.256, 0, 'YXZ'); }), pot, 0, 0.27, 0, 1, 'lid');
  item('cucumber', veg((q) => { put(q, tube([[-0.17, 0, 0], [-0.06, 0.02, 0.01], [0.06, 0.02, 0.01], [0.17, -0.005, 0]], 0.044, ['#3f8d36', 0.4], 20), 0, 0, 0); put(q, ball(0.044, ['#3f8d36', 0.4], 12), -0.17, 0, 0); put(q, ball(0.044, ['#5aa63e', 0.4], 12), 0.17, -0.005, 0); }), L, -0.93, 0.42, D - 0.02, 1, 'cup');
  item('lemon', veg((q) => { const b = put(q, ball(0.075, ['#ffd62e', 0.35], 18), 0, 0, 0); b.scale.x = 1.3; put(q, ball(0.02, ['#ffd62e', 0.35], 8), 0.1, 0, 0); }), F, 0.2, fh + 0.21, 0.42);
  item('onion', veg((q) => { put(q, ball(0.085, ['#8a2f6b', 0.3], 20), 0, 0, 0).scale.y = 0.88; put(q, cone(0.025, 0.09, '#b98f5a', 8), 0, 0.1, 0); }), bread, 0, 0.1, 0.18, 1, 'bread');
  item('avocado', veg((q) => { put(q, lathe([[0, -0.1], [0.05, -0.095], [0.085, -0.05], [0.082, 0], [0.055, 0.06], [0.03, 0.1], [0, 0.11]], ['#33521f', 0.6], 20), 0, 0, 0, 0, 0, 1.2); }), L, 0.24, 1.7, 0.1);
  const openers = { lid: { obj: lid, set: (k) => { lid.position.set(-0.3 * k, 0.275 + Math.sin(k * Math.PI) * 0.25 - 0.14 * k, 0.14 * k); lid.rotation.z = 0.5 * k; } }, cup: { obj: cup, set: (k) => { cup.rotation.y = -1.9 * k; } }, bread: { obj: bl, set: (k) => { bl.rotation.x = -1.35 * k; } } };

  // clue spots for the last lock
  const clue = [], note = (par, x, y, z, rx, ry, rz) => { const q = live(group(par, x, y, z)); q.rotation.set(rx || 0, ry || 0, rz || 0); put(q, box(0.3, 0.21, 0.008, ['#fffdf4', 0.8], 0.004), 0, 0, 0); put(q, box(0.06, 0.05, 0.01, '#25d366', 0.004), 0.1, 0.06, 0.003); [0, 1, 2].forEach((k) => put(q, cube(0.2 - k * 0.04, 0.012, 0.002, '#9b9186'), k * 0.02 - 0.02, 0.0 - k * 0.035, 0.006)); q.visible = false; clue.push(q); };
  note(tb, 0.72, 0.945, 0.42, -Math.PI / 2, 0, 0.4); note(L, 0.32, 1.12, 0.05, -0.12); note(sb, 0.13, 1.02, 0.36, -0.3, 0.2);

  const steps = path(g, [[0.2, 2.2, 0.2], [1.55, 1.75, -0.3], [2.2, 0.75, 0.25], [1.95, -0.4, -0.2], [1.8, -1.55, 0.1]], (c) => { c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 50, 0, 7); c.stroke(); for (let k = 0; k < 8; k++) { c.rotate(Math.PI / 4); c.beginPath(); c.ellipse(0, -26, 8, 16, 0, 0, 7); c.fill(); } c.beginPath(); c.arc(0, 0, 8, 0, 7); c.fill(); }, '#ffc65a');

  bake(g);
  return { group: g, hot, lamps, door: dr, path: steps, seek, openers, pads: jars, pics, clue, notes, fillTarget: [0.47, 1.15, 0.65],
    bg: 'radial-gradient(120% 70% at 50% 46%, #a5516a 0%, #5a2549 48%, #24102e 100%)', env: ['#ffd9b0', '#c77d6a', '#3a1b26'],
    amb: { sky: '#ffe2cc', ground: '#6b3340', lo: 0.8, hi: 0.72 }, key: { color: '#b9a4ff', color2: '#fff0d8', lo: 0.95, hi: 1.75, pos: [4, 11, 8.5] },
    onStep: (i, w) => { if (i === 0) { salad.visible = true; w.tween(0.9, (k) => salad.scale.setScalar(Math.max(0.001, k))); } if (i === 4) w.tween(1.6, (k) => setClock(17, 45 + 15 * k)); },
    preset: (n) => { if (n > 0) { salad.visible = true; salad.scale.setScalar(1); } }, tick: (t, dt) => tickers.forEach((f) => f(t, dt)) };
}
