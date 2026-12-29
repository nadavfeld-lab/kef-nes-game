// Room 2: a bungalow on the beach at sunset. A monkey made a mess and the boat to the airport is stuck.
import * as T from './three.js';
import { box, cube, cyl, ball, cone, ring, lathe, plane, tube, slab, mesh, put, at, group, live, bake, tex, texMat, woodTex, shade, rr, rnd, blob, glow, emit, picture, plant, leaf, textTex, C } from './kit.js';
import { S, shell, onLeft, onRight, door, path } from './frame.js';

const BAM = '#d9a95c', BAMD = '#a8742f', WHITE = '#fff7ea', TEAK = '#8d5230';

function bamboo(L, r, c) { const g = new T.Group(); put(g, cyl(r, r, L, [c || BAM, 0.5], 12), 0, 0, 0); const n = Math.max(1, Math.round(L / 0.42)); for (let i = 0; i <= n; i++) put(g, ring(r, r * 0.16, [shade(c || BAM, -0.25), 0.6], 6.283, 14), 0, -L / 2 + i * L / n, 0, Math.PI / 2); return g; }
export function monkey() { // sitting, faces +z
  const g = new T.Group(), a = ['#a9713f', 0.95], f = ['#f0c79b', 0.8];
  put(g, ball(0.19, a, 20), 0, 0.2, 0).scale.set(0.95, 1.15, 0.9); put(g, ball(0.13, f, 18), 0, 0.2, 0.085).scale.set(0.95, 1.2, 0.7);
  [-1, 1].forEach((s) => { put(g, tube([[s * 0.12, 0.08, 0.04], [s * 0.24, 0.17, 0.16], [s * 0.2, 0.0, 0.24]], 0.045, a, 12), 0, 0, 0); put(g, ball(0.055, f, 12), s * 0.2, -0.01, 0.27).scale.set(0.9, 0.6, 1.4); });
  const arm = live(group(g, 0.14, 0.32, 0.03)); arm.name = 'arm'; put(arm, tube([[0, 0, 0], [0.14, -0.08, 0.08], [0.16, 0.1, 0.17]], 0.035, a, 12), 0, 0, 0); put(arm, ball(0.045, f, 12), 0.16, 0.12, 0.18);
  put(g, tube([[-0.14, 0.32, 0.03], [-0.25, 0.2, 0.1], [-0.17, 0.09, 0.2]], 0.035, a, 12), 0, 0, 0); put(g, ball(0.045, f, 12), -0.16, 0.08, 0.21);
  const h = live(group(g, 0, 0.53, 0.04)); h.name = 'head'; put(h, ball(0.16, a, 22), 0, 0, 0); put(h, ball(0.065, f, 14), -0.055, 0.015, 0.115).scale.z = 0.55; put(h, ball(0.065, f, 14), 0.055, 0.015, 0.115).scale.z = 0.55; put(h, ball(0.085, f, 16), 0, -0.06, 0.11).scale.set(1.1, 0.75, 0.8);
  [-1, 1].forEach((s) => { put(h, ball(0.06, a, 14), s * 0.165, 0.01, 0).scale.z = 0.5; put(h, ball(0.04, f, 12), s * 0.172, 0.01, 0.018).scale.z = 0.5; put(h, ball(0.021, ['#1b0f0a', 0.1], 12), s * 0.052, 0.025, 0.153); put(h, ball(0.006, ['#ffffff', 0.1], 6), s * 0.052 + 0.006, 0.033, 0.172); });
  put(h, tube([[-0.04, -0.075, 0.17], [0, -0.093, 0.18], [0.04, -0.075, 0.17]], 0.006, '#5b2e1c', 8), 0, 0, 0); put(h, cone(0.035, 0.07, a, 8), 0, 0.165, 0.02, 0.4);
  const t = live(group(g, 0, 0.08, -0.14)); t.name = 'tail'; put(t, tube([[0, 0, 0], [0.02, -0.12, -0.14], [0, -0.38, -0.12], [-0.02, -0.52, 0.0], [0.05, -0.55, 0.1], [0.1, -0.46, 0.08]], 0.026, a, 26), 0, 0, 0);
  return g;
}
export function boat(c) { // long-tail boat, about 1.3 long, bow to +x
  const g = new T.Group(), N = 14, pos = [], uv = [], add = (a, b, c0, d) => { [a, b, c0, a, c0, d].forEach((p) => { pos.push(p[0], p[1], p[2]); uv.push(0, 0); }); };
  const sec = (k) => { const x = -0.6 + k * 1.3, w = 0.15 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.18 + k * 0.82)), 0.7), y = 0.12 + Math.pow(k, 5) * 0.34; return [[x, y, -w], [x, Math.max(0, y - 0.15 + Math.pow(k, 4) * 0.02), 0], [x, y, w]]; };
  for (let i = 0; i < N; i++) { const a = sec(i / N), b = sec((i + 1) / N); add(a[0], a[1], b[1], b[0]); add(a[1], a[2], b[2], b[1]); add(b[0], b[1], a[1], a[0]); add(b[1], b[2], a[2], a[1]); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals(); put(g, mesh(geo, [c, 0.6]), 0, 0, 0);
  [-0.35, -0.1, 0.15].forEach((x) => put(g, box(0.05, 0.015, 0.26, '#e9cf9c', 0.004), x, 0.11, 0)); [[-0.42, -0.11], [-0.42, 0.11], [0.12, -0.12], [0.12, 0.12]].forEach((q) => put(g, cyl(0.008, 0.008, 0.26, '#5e3119', 6), q[0], 0.24, q[1])); put(g, box(0.66, 0.02, 0.32, '#f6efe0', 0.01), -0.15, 0.375, 0);
  [['#ff4f7b', 0], ['#ffd23f', 0.025], ['#2fb6c7', 0.05]].forEach((q) => put(g, ring(0.03, 0.011, q[0], 6.283, 12), 0.645 - q[1] * 0.4, 0.36 - q[1], 0, 0, Math.PI / 2)); return g;
}

export function build() {
  const g = new T.Group(), st = group(g), lamps = [], hot = {}, tickers = [], r = rnd(17);
  const floor = texMat(woodTex('#b9774a', { planks: 9, seed: 5, vary: 0.2 }), { roughness: 0.62 });
  const mat = (a, b) => tex(256, 256, (c) => { c.fillStyle = a; c.fillRect(0, 0, 256, 256); const s = 32; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const h = (x + y) % 2; c.save(); c.translate(x * s, y * s); for (let k = 0; k < 4; k++) { c.fillStyle = shade(b, (h ? -0.1 : 0.12) + ((k * 7 + x * 3 + y * 5) % 5 - 2) * 0.03); if (h) c.fillRect(1, k * 8 + 1, s - 2, 6.4); else c.fillRect(k * 8 + 1, 1, 6.4, s - 2); } c.restore(); } }, [0.85, 0.85]);
  const wv = texMat(mat('#8b5a25', '#dcb06a'), { roughness: 0.85 });
  shell(st, { H: 3.6, floor, base: ['#7a4526', '#f0d9a4', '#27b5b8'], leftWall: wv, rightWall: wv, leftHoles: [[-2.45, 1.0, 1.15, 3.15]], rightHoles: [[1.05, 0, 2.55, 2.9]] });
  const L = onLeft(st), R = onRight(st);
  // bamboo frame
  const post = (P, u, y0, y1, rr0) => put(P, bamboo(y1 - y0, rr0 || 0.075), u, (y0 + y1) / 2, 0.06), beam = (P, u0, u1, y, rr0, z) => put(P, bamboo(u1 - u0, rr0 || 0.07), (u0 + u1) / 2, y, z == null ? 0.06 : z, 0, 0, Math.PI / 2);
  [-2.95, -2.45, 1.15, 2.93].forEach((u) => post(L, u, 0, 3.6)); [1.0, 3.15].forEach((y) => beam(L, -2.5, 1.2, y)); beam(L, -3, 3, 3.6, 0.09); beam(R, -3, 3, 3.6, 0.09); beam(R, -2.9, 1.0, 1.05, 0.05); post(R, 0.98, 0, 3.6); post(R, 2.63, 0, 3.6); [-0.65].forEach((u) => post(L, u, 1.0, 3.15, 0.045));
  // thatch hanging over the top of the walls
  const thatch = (P) => { for (let row = 0; row < 3; row++) for (let u = -3.1 + row * 0.05; u < 3.05; u += 0.105) { const q = put(P, leaf(0.5 + r() * 0.24, 0.13, shade(['#c79a4c', '#b98a3e', '#dcb263'][row], (r() - 0.5) * 0.3)), u, 3.86 - row * 0.1, -0.12 + row * 0.13); q.rotation.set(2.45 + r() * 0.35, (r() - 0.5) * 0.5, (r() - 0.5) * 0.25); q.castShadow = false; } }; thatch(L); thatch(R); put(L, box(6.3, 0.1, 0.5, '#a87a35', 0.03), 0, 3.8, -0.1); put(R, box(6.3, 0.1, 0.5, '#a87a35', 0.03), 0, 3.8, -0.1);

  // ---------- the sea outside ----------
  const sea = new T.ShaderMaterial({ uniforms: { t: { value: 0 }, k: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform float t,k;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float H=.47;vec3 c;vec2 s=vec2(.62,.6);if(u.y>H){float y=(u.y-H)/(1.-H);c=mix(vec3(1.,.56,.27),vec3(.93,.27,.42),smoothstep(0.,.42,y));c=mix(c,vec3(.32,.17,.47),smoothstep(.35,1.,y));float d=distance(u*vec2(1.65,1.),s*vec2(1.65,1.));c+=vec3(1.,.75,.35)*exp(-d*9.)*.8;c=mix(c,vec3(1.,.93,.7),smoothstep(.078,.07,d));float cl=smoothstep(.55,.75,n(vec2(u.x*5.+t*.02,u.y*22.)));c=mix(c,vec3(1.,.68,.55),cl*.45*smoothstep(0.,.3,y));
    float is=.05*smoothstep(.0,.12,u.x)*smoothstep(.34,.2,u.x)*(1.+.5*n(vec2(u.x*22.,0.)))+.035*smoothstep(.78,.86,u.x)*(1.+.6*n(vec2(u.x*30.,3.)));if(u.y<H+is*1.6)c=mix(vec3(.24,.13,.33),vec3(.5,.22,.36),y*6.);}
    else{float y=(H-u.y)/H;float w=n(vec2(u.x*9./(y+.25),y*34.-t*.6))*.6+n(vec2(u.x*24./(y+.3)+t*.3,y*80.-t))*.4;c=mix(vec3(.96,.48,.36),vec3(.1,.52,.6),smoothstep(0.,.55,y));c=mix(c,vec3(.13,.72,.7),smoothstep(.5,1.,y));c+=vec3(1.,.8,.5)*smoothstep(.62,.8,w)*(.55-.35*y);float g=exp(-pow((u.x-s.x)*(7.-y*3.),2.));c+=vec3(1.,.7,.35)*g*smoothstep(.45,.75,w)*(1.1-y);}
    gl_FragColor=vec4(c*mix(.82,1.05,k),1.);
    #include <colorspace_fragment>
    }` });
  const sp = new T.Mesh(new T.PlaneGeometry(4.9, 2.7), sea); sp.userData.keep = true; put(live(group(L, -0.65, 2.0, -0.55)), sp, 0, 0, 0); tickers.push((t) => { sea.uniforms.t.value = t; });
  const bay = live(group(L, 0, 1.22, -0.33)); const b1 = live(boat('#a03a4a')), b2 = live(boat('#1f7f8f')), b3 = live(boat('#d98a2b')); [[b1, -1.75, 0, 0.62], [b2, -0.75, 0.14, 0.5], [b3, 0.35, -0.02, 0.62]].forEach((q, i) => { const e = put(bay, q[0], q[1], q[2], 0, 0, i === 1 ? Math.PI : 0); e.scale.setScalar(q[3]); tickers.push((t) => { e.position.y = q[2] + Math.sin(t * 1.1 + i * 2) * 0.018; e.rotation.z = Math.sin(t * 0.9 + i) * 0.03; }); });
  hot.bay = { obj: sp, at: [-2.9, 1.95, 0.75], look: [-3.1, 1.95, 0.7], dir: [1, 0.08, -0.05], size: 3.6 };

  // ---------- palm behind the corner ----------
  const palm = live(group(g, -3.75, 0, -3.75)); const tr = []; for (let i = 0; i <= 8; i++) tr.push([Math.sin(i / 8 * 1.3) * 0.75, -0.5 + i * 0.78, Math.sin(i / 8 * 1.1) * 0.62]); put(palm, tube(tr, 0.12, ['#9a7650', 0.95], 30), 0, 0, 0); for (let i = 1; i < 15; i++) { const k = i / 15 * 8, a = Math.floor(k), f = k - a, p = tr[a].map((v, j) => v + (tr[Math.min(8, a + 1)][j] - v) * f); put(palm, ring(0.125, 0.017, ['#7a5a3a', 0.95], 6.283, 12), p[0], p[1], p[2], Math.PI / 2 - 0.1); }
  const crown = live(group(palm, tr[8][0], tr[8][1], tr[8][2]));
  const frond = (L0, c) => { const f = new T.Group(), pts = []; for (let i = 0; i <= 10; i++) { const k = i / 10; pts.push([0, L0 * (0.5 * k - 0.75 * k * k), L0 * k * 0.95]); } put(f, tube(pts, 0.018, ['#8a9a3f', 0.8], 12), 0, 0, 0); for (let i = 1; i <= 10; i++) { const p = pts[i], ln = 0.62 * Math.sin(Math.PI * (0.16 + i / 10 * 0.76)); [-1, 1].forEach((s) => { const l = put(f, leaf(ln, 0.12, shade(c, (r() - 0.5) * 0.25)), p[0], p[1], p[2]); l.rotation.set(1.9, s * 1.05, 0, 'YXZ'); }); } return f; };
  for (let i = 0; i < 9; i++) put(crown, frond(1.75 + r() * 0.4, ['#3f8f4a', '#58a34c', '#2f7a4c'][i % 3]), 0, 0, 0, 0, i / 9 * 6.283 + r() * 0.2, 0); [0, 2.1, 4.2].forEach((a) => put(crown, ball(0.13, ['#7a4a26', 0.9], 14), Math.cos(a) * 0.15, -0.14, Math.sin(a) * 0.15)); tickers.push((t) => { crown.rotation.z = Math.sin(t * 0.6) * 0.035; crown.rotation.x = Math.cos(t * 0.5) * 0.03; });

  // ---------- bed in the corner ----------
  const bed = group(st, -1.78, 0, -2.0); blob(st, -1.7, -1.75, 3.1, 2.6);
  put(bed, box(2.1, 0.28, 1.75, TEAK, 0.05), 0, 0.2, 0); put(bed, box(1.98, 0.24, 1.66, WHITE, 0.09), 0.03, 0.44, 0.02); put(bed, box(1.2, 0.27, 1.7, ['#17a2a6', 0.9], 0.09), 0.44, 0.445, 0.02); put(bed, box(0.24, 0.275, 1.71, ['#ffd166', 0.9], 0.08), 0.05, 0.446, 0.02); put(bed, box(0.09, 0.95, 1.8, TEAK, 0.04), -1.05, 0.62, 0);
  [['#ff6b81', -0.42], ['#ffd166', 0.42]].forEach((q) => { const p = put(bed, box(0.2, 0.42, 0.62, [q[0], 0.95], 0.1), -0.83, 0.73, q[1]); p.rotation.z = 0.35; }); put(bed, box(0.16, 0.3, 0.42, ['#ff8f5a', 0.95], 0.08), -0.62, 0.68, 0).rotation.z = 0.4;
  [[-0.98, -0.82], [0.98, -0.82], [-0.98, 0.82], [0.98, 0.82]].forEach((q) => put(bed, bamboo(2.35, 0.035), q[0], 1.18, q[1])); [-0.82, 0.82].forEach((z) => put(bed, bamboo(2.05, 0.03), 0, 2.34, z, 0, 0, Math.PI / 2)); [-0.98, 0.98].forEach((x) => put(bed, bamboo(1.72, 0.03), x, 2.34, 0, Math.PI / 2));
  const net = new T.MeshStandardMaterial({ color: '#fff6ea', transparent: true, opacity: 0.5, side: T.DoubleSide, roughness: 1, depthWrite: false }); const drape = (w, h, x, y, z, ry) => { const q = new T.PlaneGeometry(w, h, 24, 6), p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 26) * 0.03); q.computeVertexNormals(); const m = put(bed, mesh(q, net), x, y, z, 0, ry || 0); m.castShadow = false; m.renderOrder = 4; }; drape(0.34, 1.62, 0.86, 1.52, 0.84); drape(0.34, 1.62, -0.84, 1.52, 0.84); drape(0.34, 1.62, 1.0, 1.52, 0.68, Math.PI / 2); drape(0.34, 1.62, 1.0, 1.52, -0.68, Math.PI / 2);
  const va = new T.PlaneGeometry(2.0, 0.3, 40, 3), vp = va.attributes.position; for (let i = 0; i < vp.count; i++) { vp.setZ(i, Math.sin(vp.getX(i) * 20) * 0.03); if (vp.getY(i) < -0.1) vp.setY(i, vp.getY(i) + 0.12 * Math.abs(Math.cos(vp.getX(i) * 4.7))); } va.computeVertexNormals(); const vm = put(bed, mesh(va, net), 0, 2.22, 0.85); vm.castShadow = false; vm.renderOrder = 4;

  // ---------- right wall: postcard frame ----------
  const pf = live(group(R, 0.17, 2.45, 0.07)), pic = picture(0.86, 0.86, ['#17a2a6', 0.4], 0.09); put(pf, pic, 0, 0, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach((q) => { put(pf, slab([[0.07, 0], [0.02, 0.02], [0, 0.07], [-0.02, 0.02], [-0.07, 0], [-0.02, -0.02], [0, -0.07], [0.02, -0.02]], 0.02, ['#ffd166', 0.6]), q[0] * 0.47, q[1] * 0.47, 0.025); });
  hot.card = { obj: pf, at: [0.17, 2.45, -2.85], look: [0.17, 2.45, -2.9], dir: [0.15, 0.05, 1], size: 2.0 };
  // safe on a small table
  const tab = group(R, 0.2, 0, 0); blob(st, 0.2, -2.6, 1.5, 1.1); put(tab, box(1.12, 0.06, 0.6, TEAK, 0.02), 0, 0.66, 0.36); [[-0.48, 0.12], [0.48, 0.12], [-0.48, 0.6], [0.48, 0.6]].forEach((q) => put(tab, bamboo(0.64, 0.032), q[0], 0.32, q[1])); put(tab, box(1.0, 0.03, 0.5, TEAK, 0.01), 0, 0.2, 0.36);
  const sf = live(group(tab, -0.12, 0.69, 0.34)); put(sf, box(0.66, 0.56, 0.46, ['#3d5a80', 0.4, 0.45], 0.05), 0, 0.29, 0); put(sf, box(0.5, 0.42, 0.02, '#132033', 0.02), 0, 0.29, 0.225); const sdoor = live(group(sf, -0.27, 0.29, 0.235)); put(sdoor, box(0.54, 0.45, 0.05, ['#4f76a3', 0.35, 0.5], 0.025), 0.27, 0, 0.01); put(sdoor, cyl(0.105, 0.115, 0.05, ['#e3b04b', 0.25, 0.9], 32), 0.24, 0.02, 0.05, Math.PI / 2); put(sdoor, cyl(0.06, 0.06, 0.04, ['#1b2433', 0.3, 0.6], 24), 0.24, 0.02, 0.085, Math.PI / 2); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; put(sdoor, cube(0.008, 0.02, 0.006, '#1b2433'), 0.24 + Math.cos(a) * 0.088, 0.02 + Math.sin(a) * 0.088, 0.077, 0, 0, a - Math.PI / 2); } put(sdoor, box(0.035, 0.16, 0.045, ['#e3b04b', 0.25, 0.9], 0.012), 0.45, 0.02, 0.055);
  const passes = live(group(sf, 0.02, 0.1, 0.06)); [['#1f3c88', 0], ['#1f3c88', 0.03], ['#7d1f3a', 0.06]].forEach((q, i) => put(passes, box(0.22, 0.024, 0.3, [q[0], 0.6], 0.006), i * 0.014 - 0.02, q[1] + 0.02, 0, 0, i * 0.2)); passes.visible = false; const sfGlow = glow(sf, 0, 0.3, 0.3, 1.5, '#ffd166', 0);
  hot.safe = { obj: sf, at: [0.08, 1.1, -2.4], look: [0.08, 0.98, -2.5], dir: [0.12, 0.2, 1], size: 1.6 };
  put(tab, plant({ seed: 31, pr: 0.085, len: 0.32, n: 10, pot: '#ff8f5a', leaf: '#3f9a58', wide: 0.4 }), 0.42, 0.69, 0.32);

  // ---------- left wall, near the corner: travel photos on a map ----------
  const mp = live(group(L, 2.02, 2.1, 0.05)); const map = tex(512, 512, (c, W, H) => { c.fillStyle = '#efe0b9'; c.fillRect(0, 0, W, H); c.fillStyle = '#7cc3bd'; c.fillRect(18, 18, W - 36, H - 36); c.fillStyle = '#e8c981'; [[90, 120, 70, 50], [200, 90, 90, 46], [330, 140, 110, 70], [130, 260, 60, 90], [410, 260, 46, 60], [250, 220, 50, 30], [390, 400, 60, 34], [210, 400, 40, 24]].forEach((q) => { c.beginPath(); for (let a = 0; a < 14; a++) { const an = a / 14 * 6.283, k = 0.75 + r() * 0.45; c.lineTo(q[0] + Math.cos(an) * q[2] * k, q[1] + Math.sin(an) * q[3] * k); } c.fill(); }); c.strokeStyle = '#c0392b'; c.lineWidth = 5; c.setLineDash([12, 10]); c.beginPath(); c.moveTo(180, 130); c.quadraticCurveTo(300, 40, 410, 250); c.quadraticCurveTo(330, 330, 220, 390); c.stroke(); c.setLineDash([]); });
  put(mp, box(1.46, 1.5, 0.03, '#a8742f', 0.012), 0, 0, 0); put(mp, plane(1.38, 1.42, texMat(map)), 0, 0, 0.017).castShadow = false; const pics = [];
  [[-0.42, 0.4], [0.08, 0.5], [0.46, 0.08], [0.1, -0.34], [-0.4, -0.3]].forEach((q, i) => { const p = live(group(mp, q[0], q[1], 0.04)), z = picture(0.33, 0.33, '#fffaf0', 0.03); put(p, z, 0, 0, 0); put(p, ball(0.028, [['#ff4f7b', '#ffd23f', '#17a2a6', '#7a4ca0', '#ff8f5a'][i], 0.3], 12), 0, 0.18, 0.04); p.rotation.z = (i % 2 ? 1 : -1) * 0.09; pics.push({ g: p, m: z.userData.photo, asp: 1 }); });
  hot.map = { obj: mp, at: [-2.85, 2.1, -2.02], look: [-2.9, 2.1, -2.02], dir: [1, 0.05, 0.1], size: 2.4 };

  // ---------- middle: rug, open suitcase, lounge chair, coconut table ----------
  const rug = tex(512, 512, (c) => { for (let i = 16; i > 0; i--) { c.fillStyle = ['#f6e3bd', '#ff8f5a', '#f6e3bd', '#17a2a6'][i % 4]; c.beginPath(); c.arc(256, 256, i * 16, 0, 7); c.fill(); c.strokeStyle = 'rgba(90,50,20,.25)'; c.lineWidth = 2; for (let a = 0; a < 90; a++) { const an = a / 90 * 6.283; c.beginPath(); c.moveTo(256 + Math.cos(an) * i * 16, 256 + Math.sin(an) * i * 16); c.lineTo(256 + Math.cos(an + 0.03) * (i - 1) * 16, 256 + Math.sin(an + 0.03) * (i - 1) * 16); c.stroke(); } } });
  const rg = put(st, mesh(new T.CircleGeometry(1.5, 50), texMat(rug, { roughness: 1 })), 0.55, 0.014, 0.75, -Math.PI / 2); rg.castShadow = false;
  const cs = live(group(st, 0.3, 0.02, 0.6, 0.75)); blob(st, 0.3, 0.6, 1.9, 1.5, 0.01); put(cs, box(1.15, 0.26, 0.78, ['#ff6b57', 0.4], 0.07), 0, 0.15, 0); put(cs, box(1.02, 0.02, 0.66, '#ffe3c2', 0.02), 0, 0.285, 0); [-0.32, 0.32].forEach((x) => put(cs, box(0.05, 0.27, 0.8, ['#c94536', 0.5], 0.015), x, 0.15, 0));
  const clid = live(group(cs, 0, 0.28, -0.38)); put(clid, box(1.15, 0.2, 0.78, ['#ff6b57', 0.4], 0.07), 0, 0.09, 0.39); put(clid, box(1.0, 0.02, 0.64, '#ffe3c2', 0.02), 0, -0.015, 0.39); clid.rotation.x = -1.95;
  [['#17a2a6', -0.3, 0.05], ['#ffd166', 0.05, -0.12], ['#fff7ea', 0.32, 0.08]].forEach((q) => put(cs, box(0.32, 0.09, 0.4, [q[0], 0.95], 0.035), q[1], 0.32, q[2], 0, q[1])); [[-0.4, 'סמוי'], [0.35, '✈']].forEach((q, i) => put(cs, box(0.18, 0.12, 0.006, [i ? '#ffd166' : '#17a2a6', 0.6], 0.003), q[0], 0.16, 0.393));
  hot.case = { obj: cs, at: [0.3, 0.75, 0.6], look: [0.3, 0.55, 0.6], dir: [0.8, 0.9, 1], size: 2.7 };
  const lo = group(st, 2.05, 0, -0.45, -0.25); blob(st, 2.0, -0.35, 1.5, 1.4); put(lo, lathe([[0, 0], [0.36, 0], [0.3, 0.12], [0.34, 0.3], [0.5, 0.42], [0.46, 0.44], [0, 0.36]], [BAM, 0.8], 26), 0, 0, 0); [0.05, 0.18, 0.3].forEach((y) => put(lo, ring(0.335, 0.012, BAMD, 6.283, 26), 0, y, 0, Math.PI / 2)); put(lo, cyl(0.42, 0.4, 0.13, ['#ff8f5a', 1], 28), 0, 0.46, 0); const bk = put(lo, ring(0.46, 0.05, [BAM, 0.8], Math.PI * 1.15, 30), 0, 0.72, -0.1, -0.25, 0, -0.24); put(lo, mesh(new T.CircleGeometry(0.46, 30), texMat(mat('#8b5a25', '#e2b873'), { side: T.DoubleSide })), 0, 0.72, -0.11, -0.25); put(lo, box(0.42, 0.3, 0.14, ['#17a2a6', 1], 0.07), 0, 0.68, 0.02, -0.25);
  const ct = group(st, 1.95, 0, 1.25); blob(st, 1.95, 1.25, 1.2, 1.2); put(ct, cyl(0.38, 0.36, 0.07, '#a86a3c', 32), 0, 0.42, 0); put(ct, cyl(0.17, 0.24, 0.4, '#7a4526', 18), 0, 0.2, 0);
  const coco = group(ct, -0.1, 0.455, 0.05); put(coco, ball(0.13, ['#6fae45', 0.6], 20), 0, 0.12, 0); put(coco, cyl(0.075, 0.09, 0.03, '#fffdf4', 18), 0, 0.235, 0); put(coco, cyl(0.009, 0.009, 0.24, '#ff4f7b', 8), 0.03, 0.34, 0, 0, 0, -0.3); put(coco, cone(0.1, 0.05, ['#ffd23f', 0.6], 10), -0.06, 0.38, 0, 0, 0, 0.3); put(coco, cyl(0.005, 0.005, 0.2, '#e9cf9c', 6), -0.035, 0.3, 0, 0, 0, 0.3);
  [0, 1, 2].forEach((i) => put(ct, tube([[0, 0, 0], [0.09, 0.035, 0.03], [0.17, 0.02, 0.09]], 0.026, ['#ffd62e', 0.5], 10), 0.05 + i * 0.012, 0.47 + i * 0.02, -0.2 + i * 0.03, 0, i * 0.35));
  // surfboard + plants
  const sb = group(L, -2.72, 0, 0.32); const sh = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * 6.283; sh.push([Math.sin(a) * 0.26 * (1 - 0.12 * Math.cos(a)), 1.16 - Math.cos(a) * 1.14]); } put(sb, slab(sh, 0.04, ['#fff7ea', 0.2], 0.015), 0, 0, 0, -0.14); put(sb, slab(sh.map((p) => [p[0] * 0.3, p[1] * 0.94 + 0.07]), 0.012, ['#ff6b57', 0.25], 0.002), 0, 0, 0.06, -0.14); [0.7, 1.7].forEach((y) => put(sb, box(0.46, 0.07, 0.01, ['#17a2a6', 0.25], 0.003), 0, y, 0.066 - y * 0.139 + 0.0, -0.14));
  put(st, plant({ seed: 41, pr: 0.2, len: 0.85, n: 13, pot: '#17a2a6', leaf: '#2f8f57', wide: 0.42 }), -2.55, 0, 2.55); blob(st, -2.55, 2.55, 0.9, 0.9);

  // paper lanterns across the corner
  const lc = ['#ff5f7e', '#ffd166', '#ff8f5a', '#3cc7c0', '#ffd166', '#ff5f7e', '#ff8f5a'], lan = [], str = []; const A = [-2.85, 3.35, 2.4], M0 = [-2.3, 2.95, -2.3], Bp = [1.0, 3.5, -2.6]; const curve = new T.QuadraticBezierCurve3(new T.Vector3(...A), new T.Vector3(-0.6, 2.3, -0.6), new T.Vector3(...Bp)); for (let i = 0; i <= 30; i++) { const p = curve.getPoint(i / 30); str.push([p.x, p.y, p.z]); } put(st, tube(str, 0.008, '#5e3119', 60), 0, 0, 0).castShadow = false;
  lc.forEach((c, i) => { const p = curve.getPoint(0.08 + i * 0.14), q = live(group(g, p.x, p.y - 0.17, p.z)), m = new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.05, roughness: 0.9 }); const b = put(q, ball(0.145, m, 20), 0, 0, 0); b.scale.y = 0.86; b.castShadow = false; [-0.07, 0, 0.07].forEach((y) => put(q, ring(Math.sqrt(0.0212 - y * y * 1.35), 0.004, '#fff2d8', 6.283, 20), 0, y, 0, Math.PI / 2).castShadow = false); put(q, cyl(0.04, 0.04, 0.02, '#5e3119', 12), 0, 0.125, 0); lan.push({ q, m, h: glow(q, 0, 0, 0, 1.1, c, 0) }); tickers.push((t) => { q.rotation.z = Math.sin(t * 1.1 + i) * 0.06; }); });

  // monkey on the wall
  const mk = live(monkey()); put(g, mk, -2.78, 3.62, 1.55, 0, 1.0); mk.scale.setScalar(1.05); const mh = mk.getObjectByName('head'), mt = mk.getObjectByName('tail'), ma = mk.getObjectByName('arm'); tickers.push((t) => { mh.rotation.y = Math.sin(t * 0.55) * 0.5; mh.rotation.z = Math.sin(t * 0.8) * 0.12; mt.rotation.z = Math.sin(t * 1.4) * 0.22; ma.rotation.x = Math.max(0, Math.sin(t * 0.5)) * Math.sin(t * 9) * 0.35; });

  // ---------- door to the pier ----------
  const dr = door(g, { x: 1.8, w: 1.5, h: 2.9, bar: [BAM, 0.55], bolt: ['#7a4526', 0.8], light: '#ffd7a0', leaf: (p, w, h) => {
    const wt = texMat(woodTex('#1c9a9c', { planks: 5, seed: 14, vary: 0.16, long: true }), { roughness: 0.6 }); wt.map.rotation = Math.PI / 2; const m = put(p, cube(w - 0.03, h - 0.02, 0.08, wt), w / 2, h / 2, 0);
    [0.42, h - 0.42].forEach((y) => put(p, box(w - 0.08, 0.2, 0.05, '#13797c', 0.015), w / 2, y, 0.05)); put(p, ring(0.24, 0.05, ['#fff7ea', 0.5], 6.283, 30), w / 2, 2.05, 0.06); [0, 1, 2, 3].forEach((i) => put(p, ring(0.24, 0.054, ['#ff5f57', 0.5], 0.5, 10), w / 2, 2.05, 0.061, 0, 0, i * Math.PI / 2 + 0.5)); put(p, cyl(0.03, 0.03, 0.34, ['#e3b04b', 0.3, 0.9], 12), w - 0.14, 1.25, 0.1); } });
  const sg = textTex(512, 128, (c, W, H) => { c.fillStyle = '#fff2d2'; rr(c, 4, 4, W - 8, H - 8, 18); c.fill(); c.fillStyle = '#c6473a'; c.font = '700 84px Karantina, sans-serif'; c.fillText('לסירה ולשדה', W / 2, H / 2 + 4); }); put(R, box(1.16, 0.29, 0.05, texMat(sg), 0.01), 1.8, 3.12, 0.46, 0, 0, 0.02);
  hot.door = { obj: dr.g, at: [1.8, 1.5, -2.8], look: [1.8, 1.45, -2.9], dir: [0.22, 0.1, 1], size: 2.7 };
  // torches by the door
  const tor = [0.99, 2.8].map((x, i) => { const q = live(group(g, x, 0, -2.78)); put(q, bamboo(1.75, 0.03), 0, 0.88, 0); put(q, lathe([[0, 0], [0.05, 0], [0.1, 0.16], [0.085, 0.16], [0, 0.03]], [BAMD, 0.8], 16), 0, 1.72, 0); const f = live(group(q, 0, 1.98, 0)), m = emit('#ff9a35', 0), m2 = emit('#ffe08a', 0); put(f, cone(0.065, 0.24, m, 12), 0, 0, 0).castShadow = false; put(f, ball(0.05, m2, 12), 0, -0.07, 0).castShadow = false; return { f, m, m2, h: glow(q, 0, 2.0, 0.02, 1.3, '#ff9a3c', 0) }; });
  tickers.push((t) => tor.forEach((q, i) => { const n = Math.sin(t * 11 + i * 3) * 0.13 + Math.sin(t * 19 + i) * 0.08; q.f.scale.set(1 - n * 0.4, 1 + n, 1 - n * 0.4); q.f.rotation.z = n * 0.3; }));

  const PL = (c, x, y, z, d) => { const p = new T.PointLight(c, 0, d || 5, 1.7); p.position.set(x, y, z); g.add(p); return p; };
  const l0 = PL('#ffb46b', -0.6, 2.3, -0.4, 8), l1 = PL('#ffe0a6', 0.2, 2.9, -2.2, 4), l2 = PL('#ffc37a', -2.2, 2.3, -1.6, 4.5), l3 = PL('#ffd166', 0.4, 1.3, -1.9, 3.6), l4 = PL('#ff9440', 1.9, 1.9, -2.1, 4.5);
  const spot = emit('#ffe8bd', 0); put(R, box(0.5, 0.05, 0.08, [BAMD, 0.7], 0.02), 0.17, 3.12, 0.2); put(R, box(0.42, 0.02, 0.05, spot, 0.008), 0.17, 3.09, 0.2).castShadow = false;
  lamps.push(
    { set: (k) => { clid.rotation.x = -1.95 + 1.95 * k; lan.forEach((q) => { q.m.emissiveIntensity = 0.05 + 0.95 * k; q.h.material.opacity = 0.3 * k; }); l0.intensity = 7 * k; } },
    { set: (k) => { spot.emissiveIntensity = 2.4 * k; l1.intensity = 3 * k; } }, { set: (k) => { l2.intensity = 3.2 * k; } },
    { set: (k) => { sdoor.rotation.y = -1.9 * k; passes.visible = k > 0.05; sfGlow.material.opacity = 0.35 * k; l3.intensity = 2.2 * k; } },
    { set: (k) => { tor.forEach((q) => { q.m.emissiveIntensity = 2 * k; q.m2.emissiveIntensity = 2.4 * k; q.h.material.opacity = 0.55 * k; }); l4.intensity = 4 * k; b3.position.x = 0.35 + 2.2 * k; } });

  // ---------- what the monkey scattered ----------
  const seek = {}, item = (id, par, x, y, z, ry, f, s) => { const q = live(group(par, x, y, z, ry)); const o = new T.Group(); f(o); q.add(o); q.scale.setScalar(s || 1); seek[id] = { obj: q }; };
  item('glasses', bed, 0.35, 0.62, 0.35, 0.6, (o) => { [-0.075, 0.075].forEach((x) => { put(o, ring(0.055, 0.012, ['#1b1b22', 0.3], 6.283, 18), x, 0.05, 0); put(o, mesh(new T.CircleGeometry(0.052, 18), ['#23304f', 0.05, 0.6]), x, 0.05, 0.002); put(o, box(0.012, 0.012, 0.15, ['#1b1b22', 0.3], 0.004), x * 1.72, 0.06, -0.075); }); put(o, box(0.05, 0.012, 0.012, ['#1b1b22', 0.3], 0.004), 0, 0.06, 0); }, 1.25);
  item('hat', bed, 0.98, 2.38, 0.82, 0.4, (o) => { put(o, lathe([[0, 0.13], [0.09, 0.13], [0.12, 0.02], [0.24, 0], [0.24, -0.012], [0, 0]], ['#efcf8d', 0.95], 26), 0, 0, 0); put(o, ring(0.118, 0.016, '#ff4f7b', 6.283, 26), 0, 0.035, 0, Math.PI / 2); o.rotation.z = -0.25; });
  item('flipflop', st, 2.55, 0.03, 2.35, 0.7, (o) => { const q = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * 6.283; q.push([Math.cos(a) * (0.075 + 0.012 * Math.sin(a)), Math.sin(a) * 0.17]); } put(o, slab(q, 0.03, ['#ff4f7b', 0.8], 0.006), 0, 0, 0, -Math.PI / 2); put(o, tube([[-0.06, 0.03, 0.0], [0, 0.075, -0.05], [0, 0.035, -0.1]], 0.01, '#ffd23f', 10), 0, 0, 0); put(o, tube([[0.06, 0.03, 0.0], [0, 0.075, -0.05], [0, 0.035, -0.1]], 0.01, '#ffd23f', 10), 0, 0, 0); }, 1.25);
  item('camera', L, 0.72, 1.07, 0.13, 0, (o) => { put(o, box(0.22, 0.14, 0.08, ['#2b2f38', 0.5], 0.02), 0, 0.075, 0); put(o, cyl(0.05, 0.05, 0.06, ['#14161b', 0.3, 0.4], 22), 0, 0.075, 0.06, Math.PI / 2); put(o, cyl(0.036, 0.036, 0.01, ['#5d8fd6', 0.05, 0.6], 22), 0, 0.075, 0.093, Math.PI / 2); put(o, box(0.07, 0.03, 0.05, ['#c9ccd0', 0.3, 0.8], 0.008), 0, 0.155, 0); put(o, cyl(0.014, 0.014, 0.02, '#ff4f4f', 10), 0.08, 0.155, 0); }, 1.05);
  item('ball', lo, 0, 0.6, 0.12, 0, (o) => { const cs2 = ['#ff5f57', '#fff7ea', '#ffd23f', '#fff7ea', '#17a2a6', '#fff7ea']; cs2.forEach((c, i) => put(o, mesh(new T.SphereGeometry(0.14, 6, 14, i / 6 * 6.283, 6.283 / 6), [c, 0.35]), 0, 0.12, 0)); o.rotation.z = 0.5; });

  const clue = [], note = (par, x, y, z, rx, ry, rz) => { const q = live(group(par, x, y, z)); q.rotation.set(rx || 0, ry || 0, rz || 0); put(q, box(0.3, 0.21, 0.008, ['#fffdf4', 0.8], 0.004), 0, 0, 0); put(q, box(0.06, 0.05, 0.01, '#25d366', 0.004), 0.1, 0.06, 0.003); [0, 1, 2].forEach((k) => put(q, cube(0.2 - k * 0.04, 0.012, 0.002, '#9b9186'), k * 0.02 - 0.02, -k * 0.035, 0.006)); q.visible = false; clue.push(q); };
  note(ct, 0.16, 0.472, 0.18, -Math.PI / 2, 0, 0.4); note(bed, 0.62, 0.6, -0.1, -Math.PI / 2, 0, 0.9); note(L, -1.7, 1.17, 0.1, -0.35);

  const steps = path(g, [[-0.1, 2.3, 0.5, 0.55], [0.95, 2.0, -0.4, 0.55], [1.3, 0.55, 0.3, 0.55], [1.25, -0.65, -0.3, 0.55], [1.7, -1.75, 0.2, 0.55]], (c) => { // shells
    c.beginPath(); c.moveTo(0, 42); for (let i = 0; i <= 20; i++) { const a = Math.PI + 0.25 + i / 20 * (Math.PI - 0.5), k = 48 + (i % 4 === 2 ? 0 : i % 2 ? -3 : -7); c.lineTo(Math.cos(a) * k, Math.sin(a) * k + 14); } c.closePath(); c.fill(); c.globalCompositeOperation = 'destination-out'; c.lineWidth = 4; for (let i = 1; i < 5; i++) { const a = Math.PI + 0.25 + i / 5 * (Math.PI - 0.5); c.beginPath(); c.moveTo(0, 36); c.lineTo(Math.cos(a) * 40, Math.sin(a) * 40 + 14); c.stroke(); } }, '#ffe08a');

  bake(g);
  return { group: g, hot, lamps, door: dr, path: steps, seek, pics, clue, card: { m: pic.userData.photo, asp: 1 }, fillTarget: [0.3, 0.6, 0.6],
    bg: 'radial-gradient(130% 75% at 50% 45%, #ff9d6c 0%, #d14f79 42%, #4b2a78 100%)', env: ['#ffc9a0', '#ff8f7a', '#3a5a6a'],
    amb: { sky: '#ffd3c0', ground: '#7a4a6a', lo: 0.85, hi: 0.85 }, key: { color: '#ff9fb0', color2: '#ffe0b8', lo: 1.0, hi: 1.8, pos: [4, 11, 8.5] },
    onStep: () => { }, preset: () => { }, tick: (t, dt) => tickers.forEach((f) => f(t, dt)) };
}
