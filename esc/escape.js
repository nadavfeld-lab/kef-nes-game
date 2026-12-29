// Escape rooms: lobby, the way through a room, locks and lights, saving, and the way out.
// open(api) is called by app.js. Family content comes only from api.B.esc (encrypted bundle).
import * as T from './three.js';
import { createWorld, outBack, outBounce } from './world.js';
import { key3d, setPhoto, live, glow, resetMats } from './kit.js';
import * as M from './puzzles.js';

const ROOMS = { kitchen: () => import('./room-kitchen.js'), beach: () => import('./room-beach.js'), container: () => import('./room-container.js') };
const KH = '<svg viewBox="0 0 24 32"><path d="M12 2a8 8 0 0 0-4.200 14.800L5 29h14l-2.800-12.200A8 8 0 0 0 12 2z"/></svg>';
const IC = {
  hint: '<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.600 10.800c.7.600 1.100 1.300 1.100 2.200h5c0-.9.400-1.600 1.100-2.200A6 6 0 0 0 12 3z"/></svg>',
  say: '<svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6l-5 4H4zM16.500 8.500a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>', go: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>'
};
const h = (cls, html, tag) => { const d = document.createElement(tag || 'div'); if (cls) d.className = cls; if (html != null) d.innerHTML = html; return d; };
const clock = (s) => { s = Math.floor(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const V3 = (a) => new T.Vector3(a[0], a[1], a[2]);

export function open(A) {
  const E = A.B.esc, rooms = E.rooms, root = h('esc'); document.body.appendChild(root);
  root.innerHTML = '<div class="esc-bg"></div><div class="esc-bg b"></div><div class="esc-stage"></div><div class="esc-veil"></div><div class="esc-lobby"></div><div class="esc-hud"></div><button class="esc-beacon" tabindex="-1"><i></i><b></b></button><div class="esc-card"></div><div class="esc-panel" role="dialog"></div><div class="esc-note"></div><div class="esc-over"></div>';
  const $ = (s) => root.querySelector(s), stage = $('.esc-stage'), hud = $('.esc-hud'), lobby = $('.esc-lobby'), card = $('.esc-card'), panel = $('.esc-panel'), beacon = $('.esc-beacon'), over = $('.esc-over'), noteBox = $('.esc-note'), veil = $('.esc-veil'), bgs = root.querySelectorAll('.esc-bg');
  let W, tapFn = null, dead = false, bgI = 0, G = null, L = { i: 0 }, built = {}, token = 0, beaconAt = null, lastDraw = 0;
  const pkey = A.pids.join(','), kids = A.pids.filter(A.isKid), minAge = Math.min(...A.pids.map((p) => (A.isKid(p) ? +(A.player(p).age || 5) : 99)));
  const mixed = kids.length && kids.length < A.pids.length;
  const store = () => A.load('esc', {}), write = (f) => { const s = store(); f(s); A.save('esc', s); };
  const autoLvl = () => (kids.length === A.pids.length ? (Math.max(...kids.map((p) => +(A.player(p).age || 5))) >= 7 ? 1 : 0) : 2);
  let lvl = autoLvl(); if (mixed && store()['lv' + pkey] === 'k') lvl = minAge >= 7 ? 1 : 0;
  const saved = (id) => { const c = store().cur; return c && c.room === id && c.k === pkey && c.lvl === lvl && c.step < 5 ? c : null; }, best = (id) => (store().best || {})[id + '|' + pkey + '|' + (lvl === 2 ? 2 : 1)] || 0;
  try { W = createWorld(stage, (x, y) => { if (tapFn) tapFn(x, y); }); } catch (e) { root.remove(); throw e; }
  const fit = () => { const n = document.querySelector('.nav-tabs'); root.style.bottom = (n ? n.offsetHeight : 0) + 'px'; W.resize(); }; fit(); window.addEventListener('resize', fit);
  function bg(css) { bgI = 1 - bgI; bgs[bgI].style.background = css; bgs[bgI].classList.add('on'); bgs[1 - bgI].classList.remove('on'); }
  const img = (id) => A.mediaUrl(id).then((u) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; }));

  async function get(def) { // builds a room once; a room that was played is built again
    const b = built[def.id]; if (b && !b.used) return b;
    if (b) { W.free(b); delete built[def.id]; }
    const m = await ROOMS[def.id](); const r = m.build(); r.id = def.id; built[def.id] = r; return r;
  }
  function look(r, n, lamps) { // the state of the room after n solved riddles
    r.lamps.forEach((l, i) => { l.k = i < (lamps == null ? n : lamps) ? 1 : 0; l.set(l.k); }); W.setLevel((lamps == null ? n : lamps) / 5);
    r.path.forEach((p, i) => { p.m.material.opacity = i < n ? 0.95 : 0.1; p.s.material.opacity = i < n ? 0.35 : 0; }); r.door.locks.forEach((l, i) => { l.visible = i >= n; }); r.door.bars.forEach((l, i) => { l.visible = i >= n; }); if (r.preset) r.preset(n); W.shadows(0.4);
  }
  const mode = (m) => { root.dataset.mode = m; };

  // ================= lobby =================
  async function showLobby(i, dir) {
    const t = ++token; mode('lobby'); G = null; A.live(false); tapFn = null; W.locked = true; W.baseShift = 0; beaconAt = null; closePanel(true); card.className = 'esc-card'; over.className = 'esc-over'; over.innerHTML = '';
    L.i = (i + rooms.length) % rooms.length; const def = rooms[L.i], cur = saved(def.id), b = best(def.id); root.dataset.room = def.id;
    const right = new T.Vector3(1, 0, -1).normalize();
    if (W.room && dir) { const g = W.room.group; await W.tween(0.24, (k) => { g.position.copy(right).multiplyScalar(-dir * 11 * k); }, (k) => k * k); g.position.set(0, 0, 0); if (t !== token) return; }
    lobby.innerHTML = `<div class="lb-top"><small>${cur ? 'באמצע הבריחה' : b ? 'כבר ברחתם מכאן' : 'חדר בריחה'}</small><h1>${A.esc(def.t)}</h1><p>${A.esc(def.s)}</p></div>
      <button class="lb-ar r" data-d="-1" aria-label="החדר הקודם">${IC.go}</button><button class="lb-ar l" data-d="1" aria-label="החדר הבא">${IC.go}</button>
      <div class="lb-bot">${mixed ? `<div class="lb-lv"><button data-lv="k" class="${lvl < 2 ? 'on' : ''}">חידות לילדים</button><button data-lv="a" class="${lvl === 2 ? 'on' : ''}">חידות למבוגרים</button></div>` : ''}
      <div class="lb-keys">${[0, 1, 2, 3, 4].map((k) => `<span class="${(cur ? k < cur.step : b) ? 'on' : ''}">${KH}</span>`).join('')}</div>
      <button class="esc-btn big" data-go2="1">${cur ? 'ממשיכים מכאן' : b ? 'בורחים שוב' : 'נכנסים לחדר'}</button>
      <div class="lb-sub">${cur ? (5 - cur.step === 1 ? 'נשאר מנעול אחד' : 'נשארו ' + (5 - cur.step) + ' מנעולים') + ' · <button data-new="1">להתחיל מחדש</button>' : b ? 'השיא שלכם: ' + clock(b) : 'חמש חידות, חמישה מנעולים, דלת אחת'}</div>
      <div class="lb-dots">${rooms.map((r, k) => `<button data-r="${k}" class="${k === L.i ? 'on' : ''}" aria-label="${A.esc(r.t)}">${r.ic}</button>`).join('')}</div></div>`;
    lobby.classList.remove('in'); root.classList.add('busy');
    await nap(30); const r = await get(def); if (t !== token || dead) return;
    W.show(r); stage.style.background = 'none'; bg(r.bg); W.orb.az = Math.PI / 4; W.orb.el = 0.52; W.orb.zoom = 1.12; look(r, cur ? cur.step : 0, cur ? cur.step : 5); r.path.forEach((p) => { if (!cur) p.m.material.opacity = 0.5; });
    if (cur) restoreSeek(r, def, cur);
    root.classList.remove('busy'); veil.classList.remove('on'); lobby.classList.add('in');
    const g = r.group; W.tween(0.6, (k) => { g.position.copy(right).multiplyScalar((dir || 0) * 11 * (1 - k)); if (!dir) { g.scale.setScalar(0.9 + 0.1 * k); } }, dir ? (k) => 1 - Math.pow(1 - k, 3) : outBack); W.shadows(0.8);
    if (kids.length === A.pids.length && dir != null) A.speak(def.t);
    const nx = rooms[(L.i + 1) % rooms.length]; setTimeout(() => { if (mode && root.dataset.mode === 'lobby' && !dead && t === token && !W.paused) ROOMS[nx.id](); }, 900);
  }
  lobby.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || root.classList.contains('busy')) return; A.FX.unlock();
    if (b.dataset.d) { A.FX.snd.whoosh(); return showLobby(L.i + +b.dataset.d, +b.dataset.d); }
    if (b.dataset.r) { const k = +b.dataset.r; if (k !== L.i) { A.FX.snd.whoosh(); showLobby(k, k > L.i ? 1 : -1); } return; }
    if (b.dataset.lv) { lvl = b.dataset.lv === 'k' ? (minAge >= 7 ? 1 : 0) : 2; write((s) => { s['lv' + pkey] = b.dataset.lv; }); return showLobby(L.i); }
    if (b.dataset.new) { write((s) => { delete s.cur; }); if (built[rooms[L.i].id]) built[rooms[L.i].id].used = 1; return showLobby(L.i); }
    if (b.dataset.go2) enter(rooms[L.i]);
  });
  let sx = null; stage.addEventListener('pointerdown', (e) => { sx = root.dataset.mode === 'lobby' ? [e.clientX, e.clientY] : null; }, true);
  stage.addEventListener('pointerup', (e) => { if (!sx || root.classList.contains('busy')) return; const dx = e.clientX - sx[0]; sx = null; if (Math.abs(dx) > 45) { const d = dx > 0 ? 1 : -1; showLobby(L.i + d, d); } }, true); // like turning a Hebrew page

  // ================= a room =================
  function restoreSeek(r, def, cur) {
    def.steps.forEach((s, k) => { if (s.k !== 'seek') return; const f = cur.step > k ? s.items.map((x) => x[0]) : cur.step === k ? (cur.sub.found || []) : []; f.forEach((id) => { const q = r.seek[id]; if (!q) return; q.obj.visible = false; q.gone = 1; if (q.open) { r.openers[q.open].set(1); r.openers[q.open].on = 1; } }); });
    def.steps.forEach((s, k) => { if (cur.step <= k || !cur.pics) return; if (s.k === 'order') hang(r, cur.pics, 0); if (s.k === 'rings' && cur.photo) img(cur.photo).then((im) => setPhoto(r.card.m, im, r.card.asp)).catch(() => { }); });
    if (r.cat && cur.step >= 5) r.onStep(4, W);
  }
  const hang = (r, ids, pop) => ids.forEach((id, i) => { const p = r.pics && r.pics[i]; if (p) img(id).then((im) => { setPhoto(p.m || p.g.children[0].userData.photo, im, p.asp || 1); if (pop) W.tween(0.5, (k) => p.g.scale.setScalar(0.6 + 0.4 * k), outBack); }).catch(() => { }); });
  async function enter(def) {
    if (G) return; const t = ++token; let cur = saved(def.id); const fresh = !cur;
    if (fresh) { cur = { room: def.id, k: pkey, lvl, seed: Date.now() % 1e9, step: 0, sub: {}, pts: [], t: 0 }; write((s) => { s.cur = cur; }); }
    const r = W.room; G = { def, r, cur, rs: def.steps }; r.used = 1; A.live(true); mode('intro'); lobby.classList.remove('in'); W.locked = true;
    Object.keys(built).forEach((k) => { if (built[k] !== r) { W.free(built[k]); delete built[k]; } });
    drawHud(); if (!fresh) { W.orb.zoom = 1; play(); return; }
    // the lights go out one by one, then the locks snap shut
    const kid = lvl < 2; over.className = 'esc-over on intro'; over.innerHTML = `<h1>${A.esc(def.t)}</h1><p>${A.esc(kid ? def.introk : def.intro)}</p><em>הקישו כדי להתחיל</em>`; if (kid) A.speak(def.introk);
    r.path.forEach((p) => W.tween(0.8, (k) => { p.m.material.opacity = 0.5 - 0.4 * k; }));
    for (let i = 4; i >= 0; i--) { if (t !== token) return; const l = r.lamps[i], v0 = W.level; W.orb.zoom = 1; A.tone([[260 - (4 - i) * 26, 0.16, 'triangle', 0.14, 120]]); await W.tween(0.26, (k) => { l.k = 1 - k; W.setLevel(v0 + (i / 5 - v0) * k); }); }
    let go; const tap = new Promise((ok) => { go = ok; }); over.onclick = () => go();
    const door = def.steps && r.hot.door; await W.focus(door.look, door.dir, door.size * 1.05, 0, 1.3); if (t !== token) return;
    r.door.locks.forEach((l, i) => { const x = l.rotation.z; setTimeout(() => { A.tone([[150, 0.07, 'square', 0.09, 70]]); A.FX.buzz(12); W.shadows(0.4); W.tween(0.45, (k, p) => { l.rotation.z = x + Math.sin(p * 18) * 0.35 * (1 - p); }); }, i * 170); });
    await Promise.race([tap, nap(kid ? 4200 : 4200)]); over.classList.add('out'); if (t !== token) return; await W.home(1.2); over.className = 'esc-over'; over.onclick = null; if (t === token) play();
  }
  const savePlay = () => { if (G) write((s) => { s.cur = G.cur; }); };
  function drawHud() {
    const c = G.cur; hud.innerHTML = `<button class="hx" data-x="1" aria-label="יציאה מהחדר">${IC.x}</button><div class="hk">${[0, 1, 2, 3, 4].map((k) => `<span class="${k < c.step ? 'on' : k === c.step ? 'now' : ''}">${KH}</span>`).join('')}</div><time>${clock(c.t)}</time>`;
  }
  hud.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) { stopMech(); savePlay(); A.hush(); const id = G && G.def.id; if (W.isClose()) W.home(0.5); G = null; showLobby(rooms.findIndex((r) => r.id === id)); } });
  const st = () => G.rs[G.cur.step], hotOf = () => G.r.hot[st().hot];

  function play() {
    if (G.cur.step >= 5) return finale(); mode('play'); W.locked = false; W.baseShift = 0.075; tapFn = roomTap; const s = st(), kid = lvl < 2; G.mech = null; G.idle = 0; G.hints = G.cur.hints || 0; G.rng = A.rng(G.cur.seed + '|' + G.cur.step + '|' + G.def.id);
    if (s.k === 'wheels') { G.r.clue.forEach((n) => { n.visible = true; n.userData.k0 = n.userData.k0 || n.scale.x; }); W.shadows(0.3); G.cur.sub.notes = G.cur.sub.notes || []; }
    if (s.k === 'seek') G.cur.sub.found = G.cur.sub.found || [];
    const t = kid ? s.tk : s.t; card.innerHTML = `<div class="c-tag">חידה ${G.cur.step + 1} מתוך 5<span>${A.esc(s.n)}</span></div><p>${A.esc(t)}</p><div class="c-tray"></div><div class="c-act"><button data-c="say" aria-label="הקראה">${IC.say}</button><button data-c="hint">${IC.hint}<span>רמז${kid ? '' : ' (3-)'}</span></button></div>`;
    tray(); card.className = 'esc-card on'; drawHud(); if (kid) A.speak(t);
    aim();
  }
  function aim() { // what the glowing marker points at
    const s = st(), kid = lvl < 2; G.point = null;
    if (s.k === 'seek') G.point = null; else if (s.k === 'wheels') { const n = G.cur.sub.notes, k = [0, 1, 2].find((i) => !n[i]); G.point = kid && k != null ? { o: G.r.clue[k], t: 'פתק' } : { at: hotOf().at, t: s.n, hot: 1 }; } else G.point = { at: hotOf().at, t: s.n, hot: 1 };
    G.pointAt = kid || (s.k === 'wheels' && G.cur.sub.notes.filter(Boolean).length === 3) ? 0.6 : 7; if (G.mech) G.point = null;
  }
  function tray() {
    const s = st(), d = card.querySelector('.c-tray'); if (!d) return;
    if (s.k === 'seek') d.innerHTML = s.items.map((x) => `<span class="${G.cur.sub.found.indexOf(x[0]) >= 0 ? 'on' : ''}" title="${A.esc(x[2])}">${x[1]}</span>`).join('');
    else if (s.k === 'wheels') d.innerHTML = [0, 1, 2].map((i) => `<span class="nt ${G.cur.sub.notes[i] ? 'on' : ''}" data-n="${i}">✉️</span>`).join('') + '<button class="c-go" data-c="open">אל המנעול</button>'; else d.innerHTML = '';
  }
  card.addEventListener('click', (e) => {
    const b = e.target.closest('[data-c],[data-n]'); if (!b || !G) return;
    if (b.dataset.n) { if (G.cur.sub.notes[+b.dataset.n]) readNote(+b.dataset.n); return; }
    if (b.dataset.c === 'say') A.speak(lvl < 2 ? st().tk : st().t); else if (b.dataset.c === 'open') openStep(); else hint();
  });
  beacon.addEventListener('click', () => { if (!G || !G.point) return; if (G.point.hot) openStep(); else if (G.point.o) {
    const o = G.point.o, i = G.r.clue.indexOf(o), op = Object.keys(G.r.openers || {}).find((k) => G.r.openers[k].obj === o), q = Object.keys(G.r.seek).find((k) => G.r.seek[k].obj === o), it = q && (st().items || []).find((x) => x[0] === q); G.point = null; G.idle = 0;
    if (i >= 0) { if (!G.cur.sub.notes[i]) takeNote(i); } else if (op) { if (!G.r.openers[op].on) openIt(op); } else if (it && !G.r.seek[q].gone) found(it, o);
  } });

  function kidCode() { const r = A.rng(G.cur.seed + '|code'); const a = [0, 1, 2].map(() => Math.floor(r() * 5)); if (a[0] === a[1] && a[1] === a[2]) a[1] = (a[1] + 2) % 5; return a; }
  const say = (t) => { noteBox.textContent = t; noteBox.classList.remove('on'); void noteBox.offsetWidth; noteBox.classList.add('on'); };
  function wiggle(o) { const z = o.rotation.z; W.tween(0.4, (k, p) => { o.rotation.z = z + Math.sin(p * 20) * 0.05 * (1 - p); }); }

  function roomTap(x, y) {
    if (!G || G.busy) return; const s = st(), r = G.r, list = []; G.idle = 0; A.FX.unlock();
    if (s.k === 'seek') { s.items.forEach((q) => { const o = r.seek[q[0]]; if (o && o.obj.visible && !o.gone) list.push({ obj: o.obj, seek: q, r: 36 }); }); }
    if (r.openers) Object.keys(r.openers).forEach((k) => { if (!r.openers[k].on) list.push({ obj: r.openers[k].obj, op: k, r: 26 }); });
    if (s.k === 'wheels') r.clue.forEach((n, i) => { if (n.visible) list.push({ obj: n, note: i, r: 38 }); });
    list.push({ obj: hotOf().obj, hot: 1, r: 44 });
    G.rs.forEach((q, i) => { if (i !== G.cur.step && r.hot[q.hot] && q.hot !== s.hot) list.push({ obj: r.hot[q.hot].obj, other: i, r: 30 }); });
    list.push({ obj: r.door.g, door: 1, r: 20 });
    const p = W.pick(x, y, list); if (!p) return;
    if (p.op) return openIt(p.op); if (p.seek) return found(p.seek, p.obj); if (p.note != null) return takeNote(p.note);
    if (p.hot) { if (s.k === 'seek') { wiggle(p.obj); return say('חסרים עוד ' + (s.items.length - G.cur.sub.found.length)); } return openStep(); }
    if (p.door) { r.door.locks.forEach((l) => { if (l.visible) wiggle(l); }); A.tone([[130, 0.06, 'square', 0.07], [110, 0.08, 'square', 0.07]]); return say(5 - G.cur.step === 1 ? 'עוד מנעול אחד' : 'עוד ' + (5 - G.cur.step) + ' מנעולים'); }
    wiggle(p.obj); A.FX.snd.tick(); say(p.other < G.cur.step ? 'את זה כבר פתרתם' : 'זה עוד יחכה לתורו');
  }
  function openIt(k) {
    const o = G.r.openers[k]; o.on = 1; A.tone([[240, 0.12, 'triangle', 0.12, 420]]); W.shadows(0.8); W.tween(0.6, (q) => o.set(q)); let some = 0;
    Object.keys(G.r.seek).forEach((id) => { const q = G.r.seek[id]; if (q.open === k && !q.gone) { q.obj.visible = true; some = 1; } }); if (!some) say('ריק');
  }
  function found(q, obj) {
    const f = G.cur.sub.found; if (f.indexOf(q[0]) >= 0) return; f.push(q[0]); savePlay(); const it = G.r.seek[q[0]]; it.gone = 1; const mine = G; G.r.group.attach(obj);
    const a = obj.position.clone(), b = V3(G.r.fillTarget), s0 = obj.scale.x; A.tone([[M.NOTES[(f.length - 1) % 5] * 1.5, 0.14, 'triangle', 0.16], [M.NOTES[(f.length - 1) % 5] * 2, 0.3, 'triangle', 0.14]]); A.FX.buzz(15); say(q[2] + '!'); if (lvl < 2) A.speak(q[2]); tray();
    W.shadows(1.2); W.tween(1.05, (k) => { obj.position.lerpVectors(a, b, k); obj.position.y += Math.sin(k * Math.PI) * 0.9; obj.rotation.y += 0.12; obj.scale.setScalar(s0 * (1 + Math.sin(k * Math.PI) * 0.7) * (k > 0.85 ? (1 - k) / 0.15 : 1) + 0.0001); }).then(() => { obj.visible = false; if (mine === G && !G.busy && G.cur.sub.found === f && f.length === st().items.length) solved(); });
  }
  const noteHtml = (i) => { const s = st(); if (lvl < 1) return `<div class="nk"><b>${i + 1}</b><span>${s.kids[kidCode()[i]]}</span></div>`; const n = s.notes[i]; return `<div class="nb"><b style="color:${A.col(n.by)}">${A.esc(A.nm(n.by))}</b><p>${A.esc(n.x)}</p></div>`; };
  function takeNote(i) { const n = G.r.clue[i]; if (!G.cur.sub.notes[i]) { G.cur.sub.notes[i] = 1; savePlay(); W.tween(0.4, (k) => { n.scale.setScalar(n.userData.k0 * (1 - k) + 0.001); }).then(() => { n.visible = false; W.shadows(0.2); }); A.tone([[880, 0.08, 'sine', 0.12, 1200]]); } tray(); readNote(i); aim(); }
  function readNote(i) { const k = G.cur.sub.notes.filter(Boolean).length; over.className = 'esc-over on read'; over.innerHTML = `<div class="paper">${noteHtml(i)}<small>${k === 3 ? 'כל הפתקים אצלכם' : 'פתק ' + k + ' מתוך 3'}</small></div>`; over.onclick = () => { over.className = 'esc-over'; over.onclick = null; if (k === 3 && lvl < 2 && G && !G.mech) openStep(); }; }

  // ---------- the riddle itself ----------
  function openStep() {
    if (!G || G.mech || G.busy) return; const s = st(); if (s.k === 'seek') return; const free = s.k === 'seq', hot = hotOf(), kid = lvl < 2;
    beaconAt = null; G.point = null; card.className = 'esc-card'; A.FX.snd.whoosh(); W.locked = true; const cover = free ? 0.2 : 0.6;
    W.focus(hot.look, hot.dir, hot.size * (free ? 1 : 1.25), cover, 1.05); tapFn = null;
    panel.className = 'esc-panel k-' + s.k; panel.innerHTML = `<div class="p-head"><button data-p="x" aria-label="חזרה לחדר">${IC.x}</button><h2>${A.esc(s.n)}</h2><button data-p="say" aria-label="הקראה">${IC.say}</button><button data-p="hint" class="ph">${IC.hint}<span>${kid ? '' : '3-'}</span></button></div>${free ? '' : `<p class="p-t">${A.esc(kid ? s.tk : s.t)}</p>`}<div class="p-body"></div>`;
    const g = G, c = { A, W, room: G.r, step: s, lvl, sub: G.cur.sub, rnd: A.rng(G.cur.seed + '|' + G.cur.step + '|' + G.def.id + '|m'), el: panel.querySelector('.p-body'), img, tone: A.tone, buzz: A.FX.buzz,
      save: savePlay, say: (t) => { if (kid) A.speak(t); }, note: say, bad: () => { A.tone([[190, 0.14, 'triangle', 0.13, 120]]); A.FX.buzz(30); }, cost: (n) => { if (!kid) { G.cur.sub.miss = (G.cur.sub.miss || 0) + n; savePlay(); } }, kidCode, notesHtml: () => [0, 1, 2].map((i) => (G.cur.sub.notes[i] ? `<button data-n="${i}">${noteHtml(i)}</button>` : '<span class="nq">?</span>')).join(''),
      zoom: (id) => { over.className = 'esc-over on zoom'; over.innerHTML = `<img data-mid="${id}" alt="">`; A.fillMedia(over); over.onclick = () => { over.className = 'esc-over'; over.onclick = null; }; },
      done: () => { if (G === g && G.mech && !G.busy) { G.cur.pics = c.order || G.cur.pics; G.cur.photo = c.photo || G.cur.photo; solved(c); } } };
    G.c = c; G.mech = M[s.k](c); if (free) tapFn = (x, y) => { if (c.tap) c.tap(x, y); };
    requestAnimationFrame(() => panel.classList.add('on'));
  }
  panel.addEventListener('click', (e) => { const b = e.target.closest('[data-p]'), n = e.target.closest('.w-tray [data-n]'); if (n) { const i = +n.dataset.n; over.className = 'esc-over on read'; over.innerHTML = `<div class="paper">${noteHtml(i)}</div>`; over.onclick = () => { over.className = 'esc-over'; over.onclick = null; }; return; } if (!b || !G) return; const s = st(); if (b.dataset.p === 'x') { stopMech(); closePanel(); W.home(0.9); play(); } else if (b.dataset.p === 'say') A.speak(lvl < 2 ? s.tk : s.t); else hint(); });
  function stopMech() { if (G && G.mech) { G.mech.stop(); G.mech = null; } }
  function closePanel(now) { panel.classList.remove('on'); if (now) panel.className = 'esc-panel'; }

  // ---------- hints: free for children; adults lose 3 points, or have the lock opened for them ----------
  function hint() {
    if (!G || G.busy) return; const kid = lvl < 2, s = st(), n = G.cur.hints || 0;
    if (kid) return n >= 3 ? ask() : give();
    ask();
    function ask() { over.className = 'esc-over on ask'; over.innerHTML = `<div class="ask"><h2>${kid ? 'צריך עזרה?' : 'תקועים?'}</h2><button class="esc-btn" data-k="1">${kid ? 'עוד רמז' : 'רמז · יורדות 3 נקודות'}</button><button class="esc-btn alt" data-k="2">${kid ? 'תפתחו לי את המנעול' : 'תפתחו לי · נשארות 2 נקודות'}</button><button class="esc-btn no" data-k="0">אני אסתדר</button></div>`;
      over.onclick = (e) => { const b = e.target.closest('[data-k]'); if (!b && e.target !== over) return; over.className = 'esc-over'; over.onclick = null; if (!b || !G) return; if (b.dataset.k === '1') give(); if (b.dataset.k === '2') skip(); }; }
    function give() { G.cur.hints = (G.cur.hints || 0) + 1; savePlay(); let t;
      if (G.mech) t = G.mech.hint(); else if (s.k === 'seek') { const id = s.items.map((x) => x[0]).find((x) => G.cur.sub.found.indexOf(x) < 0); t = s.hints[id]; const q = G.r.seek[id]; G.point = { o: q.open && !q.obj.visible ? G.r.openers[q.open].obj : q.obj, t: '' }; G.pointAt = 0; G.idle = 0; G.pointEnd = kid ? 9 : 5; } else if (s.k === 'wheels') { const k = [0, 1, 2].find((i) => !G.cur.sub.notes[i]); if (k != null) { G.point = { o: G.r.clue[k], t: 'פתק' }; G.pointAt = 0; t = 'הנה אחד הפתקים'; } else { t = s.hint; G.cur.sub.h2 = 1; } } else { t = 'זה מחכה לכם ליד ' + s.n; G.pointAt = 0; }
      if (t) { say(t); if (kid) A.speak(t); } }
    function skip() { G.cur.sub.skip = 1; savePlay(); if (s.k === 'seek') { s.items.forEach((x) => { const q = G.r.seek[x[0]]; if (q.gone) return; if (q.open && !G.r.openers[q.open].on) openIt(q.open); q.obj.visible = true; found(x, q.obj); }); return; } if (s.k === 'wheels') G.cur.sub.notes = [1, 1, 1]; if (!G.mech) openStep(); const g = G; setTimeout(() => { if (G === g && G.mech) G.mech.auto(); }, s.k === 'seq' ? 1300 : 1100); }
  }

  // ---------- a lock falls ----------
  async function solved(c) {
    const g = G, s = st(), i = G.cur.step, r = G.r, hot = hotOf(), kid = lvl < 2, sub = G.cur.sub; G.busy = 1; tapFn = null; W.locked = true; beaconAt = null; G.point = null;
    const pts = kid ? 10 : sub.skip ? 2 : Math.max(2, 10 - 3 * (G.cur.hints || 0) - Math.min(4, sub.miss || 0));
    G.cur.pts[i] = pts; G.cur.step = i + 1; G.cur.sub = {}; G.cur.hints = 0; savePlay();
    stopMech(); closePanel(); card.className = 'esc-card'; A.FX.snd.right(); A.FX.buzz(40); r.clue.forEach((n) => { n.visible = false; });
    banner(s.done, pts); if (kid) A.speak(s.done);
    if (s.k === 'order' && c) hang(r, c.order, 1); if (s.k === 'rings' && c) img(c.photo).then((im) => setPhoto(r.card.m, im, r.card.asp)).catch(() => { });
    r.onStep(i, W); await W.wait(s.k === 'torch' ? 1.9 : s.k === 'order' || s.k === 'rings' ? 1.2 : 0.5); if (g !== G) return;
    // the key comes out of the riddle and flies to its lock
    const lock = r.door.locks[i], bar = r.door.bars[i], key = live(key3d('#ffcf5a')), halo = glow(key, 0, 0, 0, 1.5, '#ffd978', 0.75); r.group.add(key); key.position.copy(V3(hot.at)); key.scale.setScalar(0.01);
    W.home(1.0); A.tone([[1047, 0.1, 'sine', 0.13], [1319, 0.1, 'sine', 0.13], [1568, 0.4, 'sine', 0.13]]);
    await W.tween(0.55, (k) => { key.scale.setScalar(1.7 * Math.max(0.01, k)); key.position.y = hot.at[1] + 0.35 * k; key.rotation.y = k * 5; }, outBack); if (g !== G) return;
    const lp = new T.Vector3(); r.door.g.updateWorldMatrix(true, false); lock.getWorldPosition(lp); lp.z += 0.3; lp.y -= 0.18; const from = key.position.clone(); W.focus(r.hot.door.look, r.hot.door.dir, r.hot.door.size * 1.15, 0, 1.25); A.FX.snd.whoosh();
    await W.tween(1.25, (k) => { key.position.lerpVectors(from, lp, k); key.position.y += Math.sin(k * Math.PI) * 0.75; key.position.z += Math.sin(k * Math.PI) * 0.5; key.rotation.set(-Math.PI / 2 * k, 5 + 7.566 * k, 0); key.scale.setScalar(1.7 - 0.8 * k); }); if (g !== G) return;
    await W.tween(0.22, (k) => { key.position.z = lp.z - 0.12 * k; }); A.tone([[900, 0.03, 'square', 0.1], [500, 0.05, 'square', 0.1]]); await W.tween(0.25, (k) => { key.rotation.y = 12.566 + 1.57 * k; }); if (g !== G) return;
    const sh = lock.getObjectByName('shackle'), y0 = sh.position.y; await W.tween(0.16, (k) => { sh.position.y = y0 + 0.07 * k; sh.rotation.y = 0.7 * k; }, outBack);
    const ly = lock.position.y, lx = lock.position.x, fall = Math.max(0.35, Math.sqrt(ly) * 0.62); W.shadows(2.2); key.visible = false; setTimeout(() => { A.tone([[120, 0.1, 'square', 0.16, 60], [180, 0.06, 'square', 0.08, 90]]); A.FX.buzz([25, 60, 12]); }, fall * 390);
    W.tween(fall, (k) => { lock.position.y = ly + (0.36 - ly) * k; lock.position.z = 0.115 + 0.42 * Math.min(1, k); lock.position.x = lx + 0.1 * k; lock.rotation.z = -0.9 * k; }, outBounce).then(() => W.tween(0.5, (k) => { lock.scale.setScalar(1 - k * 0.999); }).then(() => { lock.visible = false; }));
    const by = bar.position.y; await W.tween(0.7, (k) => { bar.position.x = -0.5 * k * k; bar.rotation.z = -1.15 * k; bar.position.y = by - k * k * (by + 0.1); bar.position.z = 0.09 + 0.3 * k; }, (k) => k * k); bar.visible = false; r.group.remove(key); if (g !== G) return;
    // a lamp comes on, a mark lights up on the way to the door
    const l = r.lamps[i], p = r.path[i], v = W.level; W.home(1.15); drawHud(); A.tone([[M.NOTES[i], 0.5, 'sine', 0.12, null, 1], [M.NOTES[i] * 1.5, 0.7, 'sine', 0.08]]);
    await W.tween(1.1, (k) => { l.k = k; p.m.material.opacity = 0.1 + 0.85 * k; p.s.material.opacity = 0.35 * k + 0.6 * Math.sin(k * Math.PI); W.setLevel(v + ((i + 1) / 5 - v) * k); }); W.shadows(0.4);
    if (g !== G) return; G.busy = 0; if (G.cur.step >= 5) finale(); else play();
  }
  function banner(t, pts) { const b = h('esc-banner', `<b>${A.esc(t)}</b><span>+${pts}</span>`); root.append(b); setTimeout(() => b.remove(), 2300); }

  // ================= out =================
  async function finale() {
    const g = G, d = G.def, r = G.r, c = G.cur, kid = lvl < 2, sec = c.t; mode('out'); W.locked = true; G.busy = 1; tapFn = null; A.hush();
    const total = c.pts.reduce((a, b) => a + (b || 0), 0), old = best(d.id), rec = !old || sec < old, bk = d.id + '|' + pkey + '|' + (lvl === 2 ? 2 : 1);
    write((s) => { s.best = s.best || {}; if (rec) s.best[bk] = Math.floor(sec); delete s.cur; });
    const D = r.door, hd = r.hot.door; await W.focus(hd.look, hd.dir, hd.size * 1.3, 0, 1.2); if (g !== G) return;
    D.beyond.visible = D.flare.visible = true; A.tone([[98, 0.9, 'sawtooth', 0.035, 140]]); W.shadows(3); A.FX.buzz([30, 50, 30]);
    W.tween(1.7, (k) => { D.leaf.rotation.y = 1.75 * k; D.beyond.material.opacity = Math.min(1, k * 1.6); D.flare.material.opacity = 0.75 * k; }); await W.wait(0.9); if (g !== G) return; A.FX.snd.win();
    const e = V3([D.x, 1.35, -3.6]); W.shot({ l: e.clone().add(new T.Vector3(0, 0, -6)), p: e.clone().add(new T.Vector3(0, 0.1, 0.4)), o: 0 }, 1.9); setTimeout(() => veil.classList.add('on'), 1050); await W.wait(1.9); if (g !== G) return;
    over.className = 'esc-over on end'; over.innerHTML = `<div class="end"><div class="pol"><img data-mid="${d.end.img}" alt=""><span>${A.esc(d.end.s)}</span></div><h1>${A.esc(d.end.t)}</h1><div class="nums"><div><b>${clock(sec)}</b><span>${rec && old ? 'שיא חדש!' : old ? 'השיא: ' + clock(old) : 'זמן הבריחה'}</span></div><div><b>${total}</b><span>נקודות מתוך 50</span></div></div><button class="esc-btn big" data-f="1">לסיום ולניקוד</button>${A.chatCtx(d.end.i)}</div>`;
    over.querySelectorAll('.chat ~ .btn').forEach((b) => b.remove()); A.fillMedia(over); over.scrollTop = 0; W.paused = true; if (kid) A.speak('כל הכבוד! ' + d.end.t); A.FX.cannons(70); setTimeout(() => A.FX.fireworks(3), 500);
    over.onclick = (x) => { if (!x.target.closest('[data-f]')) return; over.onclick = null; G = null; destroy(); A.finish(total); };
  }

  // ---------- every frame: clock, marker ----------
  W.onFrame = (t, dt) => {
    if (!G) { beacon.classList.remove('on'); return; } const m = root.dataset.mode;
    if (m === 'play') { const a = Math.floor(G.cur.t); G.cur.t += dt; if (Math.floor(G.cur.t) !== a) { const e = hud.querySelector('time'); if (e) e.textContent = clock(G.cur.t); if (a % 5 === 4) savePlay(); } G.idle += dt; }
    if (m === 'play' && !G.mech && !G.busy && lvl < 2 && !G.point && st().k === 'seek' && G.idle > 8) { const s = st(), x = s.items.map((q) => q[0]).find((q) => G.cur.sub.found.indexOf(q) < 0), q = x && G.r.seek[x]; if (q) { G.point = { o: q.open && !q.obj.visible ? G.r.openers[q.open].obj : q.obj, t: '' }; G.pointAt = 0; G.idle = 0; G.pointEnd = 6; } }
    if (G.point && G.pointEnd && G.idle > G.pointEnd) { G.point = null; G.pointEnd = 0; }
    const show = m === 'play' && G.point && !G.mech && !G.busy && !W.isClose() && G.idle >= G.pointAt; if (show && G.point.hot) G.pointAt = 0; beacon.classList.toggle('on', !!show); if (!show) return;
    let p; if (G.point.o) { const b = new T.Box3().setFromObject(G.point.o), q = b.getCenter(new T.Vector3()); p = W.project([q.x, q.y, q.z]); } else p = W.project(G.point.at);
    beacon.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`; const lb = beacon.lastChild; if (lb.textContent !== G.point.t) lb.textContent = G.point.t; const hw = lb.offsetWidth / 2 + 8; lb.style.left = Math.max(hw - p[0], Math.min(W.W - hw - p[0], 0)).toFixed(0) + 'px';
  };
  function hide() { if (dead) return; savePlay(); W.paused = true; root.hidden = true; }
  function show() { if (dead) return; root.hidden = false; W.paused = !!over.querySelector('.end') && over.classList.contains('on'); fit(); }
  function destroy() { if (dead) return; dead = true; token++; stopMech(); savePlay(); window.removeEventListener('resize', fit); W.destroy(); Object.values(built).forEach((r) => { if (r !== W.room) W.free(r); }); resetMats(); root.remove(); }

  // the first room to show: one in progress, else the first that was not solved yet
  let first = rooms.findIndex((r) => saved(r.id)); if (first < 0) first = rooms.findIndex((r) => !best(r.id)); if (first < 0) first = Math.floor(Date.now() / 864e5) % rooms.length;
  veil.classList.add('on'); showLobby(first);
  root.dbg = { get G() { return G; }, W };
  return { hide, show, destroy, get dead() { return dead; }, pids: A.pids };
}
