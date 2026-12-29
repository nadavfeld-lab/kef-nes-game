// Small modelling kit for the escape rooms: bevelled primitives, hand-drawn canvas textures, and baking many small meshes into a few.
import * as T from './three.js';

export const C = (h) => new T.Color(h);
const mats = {};
// Plain coloured materials share one vertex-coloured material per finish, so a whole room is only a few draw calls.
export function finish(rough, metal) {
  const k = 'f' + rough + '_' + metal;
  if (!mats[k]) { mats[k] = new T.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal }); mats[k].userData.shared = true; }
  return mats[k];
}
export function resetMats() { Object.keys(mats).forEach((k) => { mats[k].dispose(); delete mats[k]; }); }

function paint(geo, color) {
  const n = geo.attributes.position.count, a = new Float32Array(n * 3), c = C(color);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new T.BufferAttribute(a, 3));
  return geo;
}
// m: '#color', ['#color', rough, metal] or a ready material
export function mesh(geo, m) {
  let mat;
  if (typeof m === 'string') { paint(geo, m); mat = finish(0.75, 0); }
  else if (Array.isArray(m)) { paint(geo, m[0]); mat = finish(m[1] == null ? 0.75 : m[1], m[2] || 0); }
  else mat = m;
  const x = new T.Mesh(geo, mat); x.castShadow = true; x.receiveShadow = true; return x;
}
export const box = (w, h, d, m, r) => mesh(new T.RoundedBoxGeometry(w, h, d, 2, Math.min(r == null ? 0.03 : r, w / 2.01, h / 2.01, d / 2.01)), m);
export const cube = (w, h, d, m) => mesh(new T.BoxGeometry(w, h, d), m);
export const cyl = (r1, r2, h, m, s, open) => mesh(new T.CylinderGeometry(r1, r2, h, s || 24, 1, !!open), m);
export const ball = (r, m, s) => mesh(new T.SphereGeometry(r, s || 20, Math.round((s || 20) * 0.7)), m);
export const cone = (r, h, m, s) => mesh(new T.ConeGeometry(r, h, s || 20), m);
export const ring = (R, r, m, arc, s) => mesh(new T.TorusGeometry(R, r, 10, s || 32, arc || Math.PI * 2), m);
export const lathe = (pts, m, s) => mesh(new T.LatheGeometry(pts.map((p) => new T.Vector2(p[0], p[1])), s || 32), m);
export const plane = (w, h, m) => mesh(new T.PlaneGeometry(w, h), m);
export const tube = (pts, r, m, seg) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))), seg || 24, r, 8, false), m);
export function slab(shapePts, depth, m, bevel) { // extruded outline [[x,y]...]
  const s = new T.Shape(); shapePts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath();
  return mesh(new T.ExtrudeGeometry(s, { depth, bevelEnabled: !!bevel, bevelSize: bevel || 0, bevelThickness: bevel || 0, bevelSegments: 2, curveSegments: 12 }), m);
}
export function at(o, x, y, z, rx, ry, rz) { o.position.set(x, y, z); if (rx || ry || rz) o.rotation.set(rx || 0, ry || 0, rz || 0); return o; }
export function put(parent, o, x, y, z, rx, ry, rz) { at(o, x || 0, y || 0, z || 0, rx, ry, rz); parent.add(o); return o; }
export const group = (parent, x, y, z, ry) => { const g = new T.Group(); g.position.set(x || 0, y || 0, z || 0); if (ry) g.rotation.y = ry; if (parent) parent.add(g); return g; };
export const live = (g) => { g.userData.live = true; return g; }; // moves or changes later: baked on its own

// Merge everything below g into one mesh per material. Groups marked live() stay separate and are baked by themselves.
export function bake(g) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert(), by = new Map(), drop = [], subs = [];
  (function walk(o) {
    o.children.slice().forEach((c) => {
      if (c.userData.live) { subs.push(c); return; }
      if (c.isMesh && !c.userData.keep) {
        const geo0 = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        Object.keys(geo0.attributes).forEach((k) => { if (['position', 'normal', 'uv', 'color'].indexOf(k) < 0) geo0.deleteAttribute(k); });
        geo0.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, c.matrixWorld));
        const key = c.material.uuid + (c.castShadow ? 'c' : '') + (c.receiveShadow ? 'r' : '') + (c.renderOrder || 0);
        if (!by.has(key)) by.set(key, { m: c.material, cast: c.castShadow, rec: c.receiveShadow, ro: c.renderOrder, g: [] });
        by.get(key).g.push(geo0); drop.push(c);
      }
      walk(c);
    });
  })(g);
  drop.forEach((c) => { while (c.children.length) c.parent.attach(c.children[0]); c.geometry.dispose(); c.parent.remove(c); });
  by.forEach((v) => {
    const x = new T.Mesh(v.g.length > 1 ? T.mergeGeometries(v.g) : v.g[0], v.m); x.castShadow = v.cast; x.receiveShadow = v.rec; x.renderOrder = v.ro; x.userData.keep = true; g.add(x);
  });
  subs.forEach(bake);
  return g;
}

// ---------- canvas textures ----------
export function rnd(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}
export const texMat = (map, o) => new T.MeshStandardMaterial(Object.assign({ map, roughness: 0.8 }, o || {}));
export function shade(hex, k) { const c = C(hex); if (k >= 0) c.lerp(C('#ffffff'), k); else c.lerp(C('#000000'), -k); return '#' + c.getHexString(); }
export function woodTex(base, o) { // planks running along x
  o = o || {}; const n = o.planks || 6, r = rnd(o.seed || 7);
  return tex(1024, 1024, (g, W, H) => {
    const ph = H / n;
    for (let i = 0; i < n; i++) {
      let x = -r() * 500;
      while (x < W) {
        const len = o.long ? W * 3 : 420 + r() * 380, tone = shade(base, (r() - 0.5) * (o.vary == null ? 0.22 : o.vary));
        g.save(); g.beginPath(); g.rect(x, i * ph, len, ph); g.clip();
        g.fillStyle = tone; g.fillRect(x, i * ph, len, ph);
        for (let k = 0; k < 26; k++) { // grain
          const y0 = i * ph + r() * ph, a = r() * 5; g.strokeStyle = r() < 0.7 ? 'rgba(45,22,8,' + (0.05 + r() * 0.13) + ')' : 'rgba(255,225,180,' + (0.04 + r() * 0.09) + ')'; g.lineWidth = 0.8 + r() * 2.4;
          g.beginPath(); g.moveTo(x, y0); for (let q = 0; q <= len; q += 60) g.lineTo(x + q, y0 + Math.sin(q / 110 + i * 3 + k) * a); g.stroke();
        }
        if (r() < 0.35) { const kx = x + 60 + r() * (len - 120), ky = i * ph + ph * (0.3 + r() * 0.4); for (let q = 5; q > 0; q--) { g.strokeStyle = 'rgba(50,24,8,.16)'; g.lineWidth = 2; g.beginPath(); g.ellipse(kx, ky, q * 5, q * 2.6, 0, 0, 7); g.stroke(); } }
        g.fillStyle = 'rgba(20,8,0,.5)'; g.fillRect(x + len - 3, i * ph, 3, ph);
        g.restore(); x += len;
      }
      g.fillStyle = 'rgba(20,8,0,.55)'; g.fillRect(0, i * ph, W, 3.5); g.fillStyle = 'rgba(255,235,205,.13)'; g.fillRect(0, i * ph + 3.5, W, 2);
    }
  }, o.rep || [1, 1]);
}
export function tileTex(cols, n, o) { // square tiles, optional colour picker (x, y) => hex
  o = o || {}; const r = rnd(o.seed || 3);
  return tex(1024, 1024, (g, W) => {
    g.fillStyle = o.grout || '#d8cbb8'; g.fillRect(0, 0, W, W); const s = W / n, gap = o.gap || 5;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const base = typeof cols === 'function' ? cols(x, y, r) : cols[(x + y) % cols.length], c = shade(base, (r() - 0.5) * (o.vary == null ? 0.12 : o.vary));
      const gx = x * s + gap / 2, gy = y * s + gap / 2, q = s - gap;
      g.fillStyle = c; rr(g, gx, gy, q, q, 5); g.fill();
      const l = g.createLinearGradient(gx, gy, gx + q, gy + q); l.addColorStop(0, 'rgba(255,255,255,.17)'); l.addColorStop(0.5, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(0,0,0,.13)'); g.fillStyle = l; g.fill();
      if (o.deco) o.deco(g, gx, gy, q, x, y, r);
    }
  }, o.rep || [1, 1]);
}
export function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
let blobT, glowT;
export function blobTex() { return blobT || (blobT = tex(128, 128, (g) => { const a = g.createRadialGradient(64, 64, 4, 64, 64, 64); a.addColorStop(0, 'rgba(0,0,0,.62)'); a.addColorStop(0.55, 'rgba(0,0,0,.3)'); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); })); }
export function glowTex() { return glowT || (glowT = tex(128, 128, (g) => { const a = g.createRadialGradient(64, 64, 0, 64, 64, 64); a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(0.18, 'rgba(255,255,255,.55)'); a.addColorStop(0.5, 'rgba(255,255,255,.13)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 128, 128); })); }
let aoMat, blobMat;
export function blob(parent, x, z, w, d, y, k) { // soft contact shadow under furniture
  blobMat = blobMat || new T.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const m = new T.Mesh(new T.PlaneGeometry(w, d), blobMat); m.rotation.x = -Math.PI / 2; m.position.set(x, (y || 0) + 0.012, z); m.renderOrder = 1; parent.add(m); if (k) { m.material = blobMat.clone(); m.material.opacity = k; } return m;
}
export function edgeShade(parent, w, h, x, y, z, rx, ry, rz) { // darkening along a corner: gradient strip, dark at its bottom edge
  aoMat = aoMat || new T.MeshBasicMaterial({ map: tex(8, 128, (g) => { const a = g.createLinearGradient(0, 128, 0, 0); a.addColorStop(0, 'rgba(12,6,20,.62)'); a.addColorStop(0.4, 'rgba(12,6,20,.2)'); a.addColorStop(1, 'rgba(12,6,20,0)'); g.fillStyle = a; g.fillRect(0, 0, 8, 128); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const m = new T.Mesh(new T.PlaneGeometry(w, h), aoMat); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); m.renderOrder = 1; parent.add(m); return m;
}
export function glow(parent, x, y, z, size, color, op) {
  const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity: op == null ? 0.6 : op, blending: T.AdditiveBlending, depthWrite: false }));
  s.position.set(x, y, z); s.scale.set(size, size, 1); s.userData.base = op == null ? 0.6 : op; parent.add(s); return s;
}
export const emit = (color, k) => new T.MeshStandardMaterial({ color: '#000', emissive: color, emissiveIntensity: k == null ? 1 : k, roughness: 0.6 });
export function textTex(w, h, draw) { return tex(w, h, (g) => { g.direction = 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h); }); }

// ---------- pictures ----------
export function photoMat() { return new T.MeshStandardMaterial({ color: '#cbbfae', roughness: 0.55 }); }
export function setPhoto(mat, img, asp) { // crops to the frame's aspect
  const iw = img.naturalWidth, ih = img.naturalHeight; let sw = iw, sh = iw / asp; if (sh > ih) { sh = ih; sw = ih * asp; }
  const H = 384, W = Math.round(H * asp);
  const t = tex(W, H, (g) => g.drawImage(img, (iw - sw) / 2, (ih - sh) * 0.4, sw, sh, 0, 0, W, H));
  mat.map = t; mat.color.set('#fff'); mat.needsUpdate = true;
}
// a small photo print or framed picture facing +z
export function picture(w, h, frame, border) {
  const g = new T.Group(), m = photoMat(), b = border || 0.05;
  put(g, box(w + b * 2, h + b * 2, 0.05, frame || '#f6f0e4', 0.012), 0, 0, 0);
  const p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.position.z = 0.0265; p.receiveShadow = true; g.add(p);
  g.userData.photo = m; g.userData.asp = w / h; return g;
}

// ---------- shared props ----------
export function padlock(body, shackle) { // front faces +z, hangs from the origin
  const g = new T.Group();
  put(g, box(0.3, 0.25, 0.11, [body, 0.32, 0.85], 0.045), 0, -0.22, 0);
  put(g, cyl(0.042, 0.042, 0.02, ['#2b1a0c', 0.6, 0.3], 16), 0, -0.2, 0.056, Math.PI / 2);
  put(g, box(0.026, 0.075, 0.02, ['#2b1a0c', 0.6, 0.3], 0.006), 0, -0.245, 0.056);
  const s = live(group(g, 0, -0.1, 0)); s.name = 'shackle';
  put(s, ring(0.085, 0.022, [shackle || '#d9dde2', 0.25, 0.95], Math.PI, 20), 0, 0.07, 0);
  put(s, cyl(0.022, 0.022, 0.09, [shackle || '#d9dde2', 0.25, 0.95], 10), 0.085, 0.03, 0); put(s, cyl(0.022, 0.022, 0.09, [shackle || '#d9dde2', 0.25, 0.95], 10), -0.085, 0.03, 0);
  return g;
}
export function key3d(color) {
  const g = new T.Group(), m = [color || '#ffcf5a', 0.22, 0.95];
  put(g, ring(0.1, 0.03, m), 0, 0.16, 0); put(g, cyl(0.024, 0.024, 0.3, m, 12), 0, -0.07, 0);
  put(g, box(0.09, 0.035, 0.03, m, 0.008), 0.045, -0.2, 0); put(g, box(0.065, 0.035, 0.03, m, 0.008), 0.035, -0.13, 0);
  return g;
}
export function cat(o) { // sitting cat, faces +z, about 0.75 high
  o = o || {}; const a = o.a || '#f4f1ea', b = o.b || a, g = new T.Group(), R = 0.85;
  const body = put(g, ball(0.2, [a, R], 24), 0, 0.2, 0); body.scale.set(0.95, 1.12, 1.15);
  const chest = put(g, ball(0.145, [a, R], 20), 0, 0.36, 0.07); chest.scale.set(1, 1.35, 0.95);
  [-1, 1].forEach((s) => { put(g, cyl(0.045, 0.05, 0.3, [a, R], 12), s * 0.075, 0.15, 0.17); const p = put(g, ball(0.055, [s > 0 ? b : a, R], 12), s * 0.075, 0.03, 0.2); p.scale.set(1, 0.7, 1.35); const h = put(g, ball(0.12, [s < 0 ? b : a, R], 16), s * 0.15, 0.12, -0.03); h.scale.set(0.75, 1, 1.25); });
  const head = live(group(g, 0, 0.56, 0.12)); head.name = 'head';
  const hd = put(head, ball(0.155, [a, R], 24), 0, 0, 0); hd.scale.set(1.08, 0.95, 0.95);
  const patch = put(head, ball(0.15, [b, R], 20), 0.03, 0.035, -0.015); patch.scale.set(1.05, 0.9, 0.95);
  [-1, 1].forEach((s) => {
    put(head, cone(0.06, 0.13, [b, R], 4), s * 0.093, 0.15, -0.01, 0, s * 0.5, -s * 0.18); put(head, cone(0.034, 0.08, ['#f0a7a0', R], 4), s * 0.093, 0.143, 0.02, 0.08, s * 0.5, -s * 0.18);
    put(head, ball(0.031, [o.eye || '#7fd36b', 0.15], 14), s * 0.062, 0.012, 0.128).scale.z = 0.55; const pu = put(head, ball(0.017, ['#0c0c0c', 0.1], 10), s * 0.062, 0.012, 0.146); pu.scale.set(0.55, 1.15, 0.45);
    [-0.02, 0.012].forEach((dy) => put(head, cyl(0.0025, 0.0025, 0.15, ['#ffffff', 0.6], 4), s * 0.12, -0.045 + dy, 0.13, 0, 0, Math.PI / 2 + s * dy * 8));
  });
  const mz = put(head, ball(0.05, ['#ffffff', R], 14), 0, -0.05, 0.122); mz.scale.set(1.15, 0.75, 0.7); put(head, ball(0.016, ['#e98e8a', 0.4], 10), 0, -0.022, 0.158);
  const tail = live(group(g, 0, 0.07, -0.19)); tail.name = 'tail';
  put(tail, tube([[0, 0, 0], [0.13, 0.02, -0.1], [0.27, 0.06, -0.02], [0.3, 0.16, 0.1], [0.24, 0.24, 0.14]], 0.036, [b, R]), 0, 0, 0); put(tail, ball(0.037, [b, R], 10), 0.24, 0.24, 0.14);
  return g;
}
export function plant(o) { // pot + leaves
  o = o || {}; const g = new T.Group(), r = rnd(o.seed || 5), pr = o.pr || 0.2;
  put(g, lathe([[0, 0], [pr * 0.72, 0], [pr, pr * 1.5], [pr * 1.1, pr * 1.5], [pr * 1.1, pr * 1.7], [pr * 0.92, pr * 1.7], [pr * 0.9, pr * 1.45], [0, pr * 1.45]], [o.pot || '#c4673e', 0.8]), 0, 0, 0);
  const n = o.n || 11;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * 0.5, L = (o.len || 0.55) * (0.7 + r() * 0.6), t = 0.35 + r() * 0.75; put(g, leaf(L, L * (o.wide || 0.3), shade(o.leaf || '#3f8f4f', (r() - 0.5) * 0.35)), 0, pr * 1.5, 0, 0, a, 0).rotateX(t); }
  return g;
}
export function leaf(L, w, color) { // curved blade growing up along +y, bending to +z
  const N = 7, pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const t = i / N, ww = Math.sin(Math.PI * Math.pow(t, 0.75)) * w * 0.5 + 0.004, y = L * (t - 0.18 * t * t), z = L * 0.5 * t * t; pos.push(-ww, y, z + ww * 0.35, 0, y, z, ww, y, z + ww * 0.35); uv.push(0, t, 0.5, t, 1, t); }
  for (let i = 0; i < N; i++) { const a = i * 3; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); idx.push(a + 3, a + 1, a, a + 3, a + 4, a + 1, a + 4, a + 2, a + 1, a + 4, a + 5, a + 2); }
  const g0 = new T.BufferGeometry(); g0.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g0.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g0.setIndex(idx);
  const g = g0.toNonIndexed(); g.computeVertexNormals(); return mesh(g, [color, 0.7]);
}
