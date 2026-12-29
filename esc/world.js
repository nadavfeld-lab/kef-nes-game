// Renderer, camera, light levels and picking for the escape rooms.
import * as T from './three.js';

const ease = (k) => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
export const outBack = (k) => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
export const outBounce = (x) => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375; };
export const smooth = ease;
const V = (a) => new T.Vector3(a[0], a[1], a[2]);

export function createWorld(host, onTap) {
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.08;
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
  const cv = r.domElement; cv.className = 'esc-cv'; host.appendChild(cv);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 2, 120);
  const hemi = new T.HemisphereLight('#fff', '#888', 1), sun = new T.DirectionalLight('#fff', 1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.025; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -5.6, right: 5.6, top: 6, bottom: -5, near: 1, far: 34 }); scene.add(hemi, sun, sun.target);
  const w = { scene, cam, r, room: null, hemi, sun, W: 1, H: 1, busy: 0, paused: false };
  let maxPR = Math.min(2, window.devicePixelRatio || 1), pr = maxPR, tweens = [], raf = 0, last = 0, slow = 0, frames = 0, dead = false, shadowFor = 2;
  const envs = {};
  function env(top, mid, low) { // a tiny gradient sky, so brass and tiles have something to reflect
    const k = top + mid + low; if (envs[k]) return envs[k];
    const s = new T.Scene(), g = new T.SphereGeometry(10, 24, 16), c = [], p = g.attributes.position, A = new T.Color(top), B = new T.Color(mid), D = new T.Color(low), q = new T.Color();
    for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; q.copy(B).lerp(y > 0 ? A : D, Math.min(1, Math.abs(y) * 1.4)); c.push(q.r, q.g, q.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    [[4, 5, 3], [-3, 6, 4], [5, 3, -4]].forEach((a) => { const m = new T.Mesh(new T.PlaneGeometry(3, 2), new T.MeshBasicMaterial({ color: new T.Color(6, 5.4, 4.6), side: T.DoubleSide })); m.position.set(a[0], a[1], a[2]); m.lookAt(0, 0, 0); s.add(m); });
    const pm = new T.PMREMGenerator(r), t = pm.fromScene(s, 0.03).texture; pm.dispose(); return envs[k] = t;
  }

  // ---------- camera ----------
  const orb = { az: Math.PI / 4, el: 0.52, zoom: 1, look: new T.Vector3(-0.15, 1.35, -0.15) }, now = { p: new T.Vector3(), l: new T.Vector3(), o: 0 };
  let shot = null, mix = 0, from = null, idle = 0, sway = 1; // shot = close-up {p, l, o}
  w.orb = orb;
  function baseDist() { const a = cam.aspect, hf = Math.tan(cam.fov * Math.PI / 360) * a, need = (w.half || 4.4) / hf, vert = 3.9 / Math.tan(cam.fov * Math.PI / 360); return Math.max(need, vert); }
  function orbit(p, l) {
    const d = baseDist() * orb.zoom, az = orb.az + Math.sin(idle * 0.35) * 0.035 * sway, el = orb.el + Math.sin(idle * 0.27) * 0.012 * sway;
    l.copy(orb.look); p.set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)).multiplyScalar(d).add(l);
  }
  const op = new T.Vector3(), ol = new T.Vector3();
  function placeCam() {
    orbit(op, ol);
    const tp = shot ? shot.p : op, tl = shot ? shot.l : ol, to = shot ? shot.o : (w.baseShift || 0), k = ease(mix);
    if (from && mix < 1) { now.p.lerpVectors(from.p, tp, k); now.l.lerpVectors(from.l, tl, k); now.o = from.o + (to - from.o) * k; } else { now.p.copy(tp); now.l.copy(tl); now.o = to; }
    cam.position.copy(now.p); cam.lookAt(now.l);
    if (Math.abs(now.o) > 0.001) cam.setViewOffset(w.W, w.H, 0, now.o * w.H, w.W, w.H); else cam.clearViewOffset();
    cam.updateMatrixWorld();
  }
  function moveTo(s, dur) { from = { p: now.p.clone(), l: now.l.clone(), o: now.o }; shot = s; mix = 0; return tween(dur || 1.1, (k) => { mix = k; }, (k) => k); }
  // look: point to look at, dir: direction the camera stands in, size: world width that should fill the screen, up: 0..1 share of the screen height covered by a panel
  w.focus = (look, dir, size, cover, dur) => { const l = V(look), d = V(dir).normalize(), hf = Math.tan(cam.fov * Math.PI / 360) * Math.min(cam.aspect, 0.85); return moveTo({ l, p: l.clone().addScaledVector(d, size / 2 / hf), o: (cover || 0) / 2 }, dur); };
  w.home = (dur) => moveTo(null, dur);
  w.isClose = () => !!shot;
  w.shot = moveTo;

  // ---------- tweens ----------
  function tween(dur, fn, e) { return new Promise((ok) => { tweens.push({ t: 0, dur, fn, e: e || ease, ok }); }); }
  w.tween = tween; w.wait = (s) => tween(s, () => { });
  w.shadows = (sec) => { shadowFor = Math.max(shadowFor, sec || 0.1); };

  // ---------- rooms ----------
  w.level = 0;
  function applyLight() {
    const m = w.room; if (!m) return; const k = Math.max(0, Math.min(1, w.level)), A = m.amb, L = m.key;
    hemi.color.set(A.sky); hemi.groundColor.set(A.ground); hemi.intensity = A.lo + (A.hi - A.lo) * k;
    sun.color.set(L.color).lerp(new T.Color(L.color2 || L.color), k); sun.intensity = L.lo + (L.hi - L.lo) * k; sun.position.set(L.pos[0], L.pos[1], L.pos[2]);
    scene.environmentIntensity = (m.envLo == null ? 0.18 : m.envLo) + ((m.envHi || 0.55) - (m.envLo == null ? 0.18 : m.envLo)) * k;
    m.lamps.forEach((l) => l.set(l.k || 0));
  }
  w.setLevel = (v) => { w.level = v; applyLight(); };
  w.lamp = (l, k) => { l.k = k; l.set(k); };
  w.show = (room) => {
    if (w.room) scene.remove(w.room.group);
    w.room = room; scene.add(room.group); scene.environment = env(room.env[0], room.env[1], room.env[2]); applyLight(); shadowFor = 0.3;
    host.style.background = room.bg;
  };
  w.free = (room) => { if (w.room === room) { scene.remove(room.group); w.room = null; } room.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && !o.material.userData.shared) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); };

  // ---------- pointer: drag turns the room, pinch zooms, a tap picks ----------
  const ptr = new Map(); let moved = 0, pinch = 0; w.locked = false;
  cv.addEventListener('pointerdown', (e) => { ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = 0; pinch = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) { } });
  cv.addEventListener('pointermove', (e) => {
    const q = ptr.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; moved += Math.abs(dx) + Math.abs(dy);
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (shot || w.locked) return;
    if (ptr.size === 2) { const a = Array.from(ptr.values()), d = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]); if (pinch) orb.zoom = Math.max(0.42, Math.min(1.12, orb.zoom * pinch / d)); pinch = d; moved = 99; } else if (moved > 8) {
      orb.az = Math.max(0.12, Math.min(1.45, orb.az - dx * 0.0052)); orb.el = Math.max(0.2, Math.min(0.95, orb.el + dy * 0.003));
      if (w.onTurn) w.onTurn();
    }
  });
  const up = (e) => { if (!ptr.has(e.pointerId)) return; const n = ptr.size; ptr.delete(e.pointerId); pinch = 0; if (n === 1 && moved < 10 && e.type === 'pointerup') { const b = cv.getBoundingClientRect(); onTap(e.clientX - b.left, e.clientY - b.top); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => { if (shot || w.locked) return; e.preventDefault(); orb.zoom = Math.max(0.42, Math.min(1.12, orb.zoom * (1 + e.deltaY * 0.001))); }, { passive: false });
  const ray = new T.Raycaster(), v2 = new T.Vector2(), v3 = new T.Vector3();
  w.project = (o) => { if (o.isObject3D) o.getWorldPosition(v3); else v3.set(o[0], o[1], o[2]); v3.project(cam); return [(v3.x + 1) / 2 * w.W, (1 - v3.y) / 2 * w.H, v3.z]; };
  // list: [{obj, r}] the thing under the finger, or the nearest one within reach of a fingertip
  w.pick = (x, y, list) => {
    v2.set(x / w.W * 2 - 1, 1 - y / w.H * 2); ray.setFromCamera(v2, cam);
    const hits = ray.intersectObject(w.room.group, true).filter((h) => h.object.visible && !h.object.isSprite && !(h.object.material.transparent && h.object.material.opacity < 0.2));
    if (hits.length) { let o = hits[0].object; while (o) { const f = list.find((c) => c.obj === o); if (f) return f; o = o.parent; } }
    let best = null, bd = 1e9;
    list.forEach((c) => {
      const b = new T.Box3().setFromObject(c.obj), m = b.getCenter(new T.Vector3()), q = w.project([m.x, m.y, m.z]), d = Math.hypot(q[0] - x, q[1] - y);
      if (d < (c.r || 30) && d < bd) { // not through a wall or a cupboard
        const hit = hits[0], far = cam.position.distanceTo(m); if (hit && hit.distance < far - Math.max(0.9, b.getSize(new T.Vector3()).length())) return;
        bd = d; best = c;
      }
    });
    return best;
  };

  function size() { const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return; if (W === w.W && H === w.H && r.getPixelRatio() === pr) return; w.W = W; w.H = H; r.setPixelRatio(pr); r.setSize(W, H); cam.aspect = W / H; cam.updateProjectionMatrix(); }
  w.resize = size;
  function frame(t) {
    if (dead) return; raf = requestAnimationFrame(frame);
    if (w.paused || document.hidden) { last = t; return; }
    const real = (t - last) / 1000; last = t; const dt = Math.min(0.05, Math.max(0.001, real)); idle += dt;
    size(); if (!w.room) return;
    const list = tweens; tweens = [];
    list.forEach((a) => { a.t += dt / a.dur; const k = Math.min(1, a.t); a.fn(a.e(k), k); if (k < 1) tweens.push(a); else a.ok(); });
    if (w.room.tick) w.room.tick(idle, dt);
    placeCam();
    if (shadowFor > 0) { r.shadowMap.needsUpdate = true; shadowFor -= dt; }
    r.render(scene, cam);
    if (w.onFrame) w.onFrame(idle, dt);
    // weak phones: fewer pixels instead of a slow picture
    if (real < 0.5 && !w.fixed) { frames++; if (real > 0.034) slow++; if (frames >= 50) { if (slow > 28 && pr > 0.8) { pr = Math.max(0.8, pr - 0.35); if (pr <= 1.1) w.r.shadowMap.type = T.PCFShadowMap; } frames = slow = 0; } }
  }
  raf = requestAnimationFrame(frame);
  w.destroy = () => { dead = true; cancelAnimationFrame(raf); if (w.room) w.free(w.room); Object.values(envs).forEach((e) => e.dispose()); r.dispose(); r.forceContextLoss(); cv.remove(); };
  w.stats = () => ({ calls: r.info.render.calls, tris: r.info.render.triangles, pr });
  return w;
}
