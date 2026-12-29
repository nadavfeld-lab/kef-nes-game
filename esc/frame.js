// What every room shares: the cut-away shell, the exit door with its five locks, and the glowing path to it.
import * as T from './three.js';
import { box, cyl, ball, ring, mesh, put, group, live, bake, padlock, edgeShade, glow, texMat, tex, cube } from './kit.js';

export const S = 3; // the floor runs from -3 to 3 both ways; walls stand at x = -3 (left) and z = -3 (right)

export function wall(parent, side, H, holes, mat, o) { // holes: [[u0, y0, u1, y1, arch]] where u runs left to right as seen from inside
  o = o || {}; const th = o.th || 0.2, s = new T.Shape();
  const a = -S - (side === 'left' ? 0 : 0), b = S;
  s.moveTo(a, 0); s.lineTo(b, 0); s.lineTo(b, H); s.lineTo(a, H); s.closePath();
  (holes || []).forEach((h) => {
    const p = new T.Path(); p.moveTo(h[0], h[1]); p.lineTo(h[2], h[1]);
    if (h[4]) { const r = (h[2] - h[0]) / 2; p.lineTo(h[2], h[3] - r); p.absarc((h[0] + h[2]) / 2, h[3] - r, r, 0, Math.PI, false); } else { p.lineTo(h[2], h[3]); p.lineTo(h[0], h[3]); }
    p.closePath(); s.holes.push(p);
  });
  const m = mesh(new T.ExtrudeGeometry(s, { depth: th, bevelEnabled: false, curveSegments: 20 }), mat);
  if (side === 'left') { m.rotation.y = Math.PI / 2; m.position.set(-S - th, 0, 0); } else m.position.set(0, 0, -S - th);
  parent.add(m); return m;
}
// place something on the left wall with the same (u, y, out) coordinates as the right wall
export function onLeft(parent) { const g = group(parent, -S, 0, 0, Math.PI / 2); return g; }
export function onRight(parent) { return group(parent, 0, 0, -S, 0); }

export function shell(g, o) {
  const H = o.H || 4;
  const f = put(g, mesh(new T.PlaneGeometry(S * 2, S * 2), o.floor), 0, 0, 0, -Math.PI / 2); f.castShadow = false;
  const w = 0.2, L = S * 2 + w, c = -w / 2; // the tray the room stands on
  put(g, box(L, 0.22, L, o.base[0], 0.05), c, -0.115, c);
  put(g, box(L + 0.22, 0.2, L + 0.22, o.base[1], 0.06), c, -0.3, c);
  put(g, box(L - 0.3, 0.3, L - 0.3, o.base[2] || o.base[1], 0.08), c, -0.52, c);
  wall(g, 'left', H, o.leftHoles, o.leftWall); wall(g, 'right', H, o.rightHoles, o.rightWall);
  if (o.cap) { put(g, box(w + 0.05, 0.09, L + 0.05, o.cap, 0.02), -S - w / 2, H + 0.03, c); put(g, box(L + 0.05, 0.09, w + 0.05, o.cap, 0.02), c, H + 0.03, -S - w / 2); }
  edgeShade(g, S * 2, 1.0, 0, 0.5, -S + 0.006); edgeShade(g, S * 2, 1.0, -S + 0.006, 0.5, 0, 0, Math.PI / 2);
  edgeShade(g, S * 2, 1.1, 0, 0.007, -S + 0.55, -Math.PI / 2, 0, Math.PI); edgeShade(g, S * 2, 1.1, -S + 0.55, 0.007, 0, -Math.PI / 2, 0, -Math.PI / 2);
  edgeShade(g, H, 1.1, -S + 0.55, H / 2, -S + 0.008, 0, 0, -Math.PI / 2); edgeShade(g, H, 1.1, -S + 0.008, H / 2, -S + 0.55, 0, Math.PI / 2, Math.PI / 2);
  return f;
}

// Exit door on the right wall. Five bars, each held by a padlock; a solved riddle drops one.
export function door(g, o) {
  const w = o.w || 1.5, h = o.h || 2.9, D = live(group(g, o.x, 0, -S));
  const leaf = live(group(D, -w / 2, 0, -0.1)); // hinge on its left side
  o.leaf(leaf, w, h);
  const bars = [], locks = [], n = 5;
  for (let i = 0; i < n; i++) {
    const y = h * (0.13 + 0.185 * i), b = live(group(D, 0, y, 0.09));
    put(b, box(w + 0.34, 0.12, 0.05, o.bar || ['#8b9096', 0.38, 0.85], 0.02), 0, 0, 0);
    [-1, 1].forEach((s) => [0.09, 0.2].forEach((q) => put(b, ball(0.022, o.bolt || ['#d9c48f', 0.3, 0.9], 8), s * (w / 2 + 0.17 - q), 0, 0.028)));
    bars.push(b);
    const l = live(padlock(o.lock || '#d9a441', o.shackle)); l.position.set(i % 2 ? w * 0.2 : -w * 0.2, y + 0.075, 0.115); l.rotation.z = (i % 2 ? 1 : -1) * 0.05; D.add(l); locks.push(l);
  }
  // light waiting on the other side
  const beyond = new T.Mesh(new T.PlaneGeometry(w + 0.5, h + 0.4), new T.MeshBasicMaterial({ color: o.light || '#fff0c8', transparent: true, opacity: 0, map: tex(64, 128, (c, W, H) => { const a = c.createRadialGradient(W / 2, H * 0.55, 4, W / 2, H * 0.55, H * 0.75); a.addColorStop(0, '#ffffff'); a.addColorStop(1, 'rgba(255,255,255,.35)'); c.fillStyle = a; c.fillRect(0, 0, W, H); }) }));
  beyond.position.set(0, h / 2, -0.24); beyond.userData.keep = true; beyond.visible = false; D.add(beyond);
  const flare = glow(D, 0, h * 0.5, 0.2, 6.5, o.light || '#ffe2a0', 0); flare.visible = false;
  return { g: D, leaf, bars, locks, beyond, flare, w, h, x: o.x, slide: !!o.slide };
}

// Five glowing marks on the floor, from the middle of the room to the door.
export function path(g, pts, draw, color) {
  return pts.map((p, i) => {
    const t = tex(128, 128, (c) => { c.translate(64, 64); c.fillStyle = '#fff'; c.strokeStyle = '#fff'; draw(c, i); });
    const m = new T.Mesh(new T.PlaneGeometry(p[3] || 0.5, p[3] || 0.5), new T.MeshBasicMaterial({ map: t, color, transparent: true, opacity: 0.1, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4 }));
    m.rotation.set(-Math.PI / 2, 0, p[2] || 0); m.position.set(p[0], 0.02, p[1]); m.renderOrder = 3; m.userData.keep = true; g.add(m);
    const s = glow(g, p[0], 0.12, p[1], 1.1, color, 0); return { m, s };
  });
}
export { bake, live };
