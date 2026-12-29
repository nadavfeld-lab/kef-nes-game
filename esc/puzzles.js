// The riddles of the escape rooms. Every mechanic gets the same context c and returns {hint, auto, stop}:
//   c.el panel body · c.step content of the step · c.lvl 0 small child, 1 child, 2 adult · c.sub saved progress of the step · c.rnd seeded random
//   c.done() solved · c.cost(n) lose points · c.say(t) read aloud (children) · c.note(t) one line of feedback · c.img(id) -> Promise<Image>
// hint() helps and returns the line to show; auto() solves the riddle.
const el = (cls, html, tag) => { const d = document.createElement(tag || 'div'); if (cls) d.className = cls; if (html != null) d.innerHTML = html; return d; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pickN = (c, a, n) => c.A.shuffle(a, c.rnd).slice(0, n);
const again = (d, cls) => { d.classList.remove(cls); void d.offsetWidth; d.classList.add(cls); };
export const NOTES = [392, 440, 523, 587, 698];
const ping = (c, f, len, vol) => c.tone([[f, len || 0.5, 'sine', vol || 0.16, null, 1], [f * 2, (len || 0.5) * 0.7, 'triangle', (vol || 0.16) * 0.35, null, 1], [f * 3.01, (len || 0.5) * 0.4, 'sine', (vol || 0.16) * 0.12, null, 1]]);

// ---------- who wrote it / who is in the picture ----------
export function who(c) {
  const kid = c.lvl < 2, pool = kid ? c.step.kids : c.step.pool, n = kid ? (c.lvl ? 4 : 3) : 4;
  let list = kid ? pickN(c, pool, n) : pickN(c, pool, n), i = Math.min(c.sub.i || 0, n - 1), opts = [], busy = false, dead = false;
  const dots = el('esc-dots'), stage = el('who-stage'), row = el(kid ? 'who-pics' : 'who-names'); c.el.append(dots, stage, row);
  function draw() {
    if (dead) return; busy = false; const q = list[i];
    dots.innerHTML = list.map((x, k) => `<i class="${k < i ? 'on' : k === i ? 'now' : ''}"></i>`).join('');
    if (kid) {
      stage.innerHTML = `<div class="who-ask">${c.A.esc(q[0])}</div>`; opts = c.A.shuffle([q].concat(pickN(c, pool.filter((p) => p !== q), 2)), c.rnd);
      row.innerHTML = opts.map((o, k) => `<button data-k="${k}"><img data-mid="${o[1]}" alt=""></button>`).join(''); c.A.fillMedia(row); c.say(q[0]);
    } else {
      stage.innerHTML = `<div class="who-note" style="--r:${(c.rnd() * 5 - 2.5).toFixed(1)}deg"><b class="pin"></b><p>${c.A.esc(q[0])}</p><span>· ${c.A.year(q[2])} ·</span></div>`;
      opts = c.A.shuffle([q[1]].concat(pickN(c, c.A.adults.filter((p) => p !== q[1]), 3)), c.rnd);
      row.innerHTML = opts.map((o, k) => `<button data-k="${k}" style="--c:${c.A.col(o)}"><i></i>${c.A.esc(c.A.nm(o))}</button>`).join('');
    }
  }
  const right = (o) => kid ? o === list[i] : o === list[i][1];
  async function good(b) {
    busy = true; if (b) b.classList.add('ok'); ping(c, 660 + i * 80, 0.35); const q = list[i];
    if (!kid) { const s = el('stamp', c.A.esc(c.A.nm(q[1]))); s.style.setProperty('--c', c.A.col(q[1])); stage.firstChild.appendChild(s); } else { stage.firstChild.textContent = q[2]; c.say(q[2]); }
    await wait(kid ? 1900 : 1150); if (dead) return; stage.firstChild.classList.add('off'); await wait(260); if (dead) return;
    i++; c.sub.i = i; c.save(); if (i >= n) { dots.innerHTML = list.map(() => '<i class="on"></i>').join(''); c.done(); } else draw();
  }
  row.onclick = (e) => {
    const b = e.target.closest('button'); if (!b || busy || b.disabled) return;
    if (right(opts[+b.dataset.k])) return good(b);
    b.disabled = true; again(b, 'no'); c.bad(); if (kid) c.say('עוד לא. נסו שוב!'); else c.cost(1);
  };
  draw();
  return {
    hint() { const bad = Array.from(row.children).filter((b) => !b.disabled && !right(opts[+b.dataset.k])); bad.slice(0, kid ? 1 : 2).forEach((b) => { b.disabled = true; }); return kid ? 'הורדתי אחת. מי נשאר?' : 'הורדתי שני שמות'; },
    auto() { i = n - 1; c.sub.i = 0; if (!busy) c.done(); busy = true; }, stop() { dead = true; } };
}

// ---------- put the pictures in order ----------
export function order(c) {
  const kid = c.lvl < 2, S = c.step; let pics;
  if (kid) { const k = S.kids; pics = (c.lvl ? k : [k[0], k[1 + Math.floor(c.rnd() * (k.length - 2))], k[k.length - 1]]).map((p, i) => ({ id: p[0], cap: p[1], o: i })); } else if (S.pool === 'puz') {
    const by = {}; c.A.shuffle(c.A.puz.filter((z) => (S.skip || []).indexOf(z.id) < 0), c.rnd).forEach((z) => { const y = z.d.slice(0, 4); if (!by[y]) by[y] = z; });
    pics = c.A.shuffle(Object.keys(by), c.rnd).slice(0, 5).sort().map((y, i) => ({ id: by[y].id, cap: y, o: i }));
  } else pics = S.pics.map((p, i) => ({ id: p[0], cap: p[1], name: p[2], o: i }));
  c.order = pics.map((p) => p.id);
  const mix = c.A.shuffle(pics, c.rnd), n = pics.length; if (mix.every((p, i) => p.o === i)) mix.reverse();
  const g = el('ord n' + n, mix.map((p, k) => `<div class="ord-c" data-k="${k}"><img data-mid="${p.id}" alt=""><b></b><em></em>${kid ? '' : '<button class="zoom" aria-label="הגדלה">⤢</button>'}</div>`).join('')); c.el.append(g); c.A.fillMedia(g);
  let seq = [], busy = false, tries = 0; const cell = (p) => g.children[mix.indexOf(p)];
  function badge() { mix.forEach((p, k) => { const i = seq.indexOf(p), d = g.children[k]; d.classList.toggle('sel', i >= 0); d.classList.toggle('lock', !!p.lock); d.querySelector('b').textContent = i >= 0 ? i + 1 : ''; }); }
  function free() { for (let i = 0; i < n; i++) if (!seq[i]) return i; return -1; }
  async function check() {
    if (seq.filter(Boolean).length < n) return; busy = true; tries++; await wait(350);
    const ok = seq.filter((p, i) => p.o === i).length;
    if (ok === n) return win();
    c.bad(); again(g, 'shake');
    c.note(kid ? 'כמעט! ' + (ok ? 'הנכונות נשארות במקום' : 'ננסה שוב') : ok ? ok + ' מתוך ' + n + ' במקום הנכון' : 'אף אחת עדיין לא במקום'); if (kid) c.say('כמעט! ננסה שוב.');
    await wait(700); seq = seq.map((p, i) => { if (kid && p.o === i) { p.lock = 1; return p; } return p.lock ? p : null; }); badge(); busy = false;
  }
  async function win() { busy = true; badge(); for (const p of pics) { const d = cell(p); d.classList.add('ok'); d.querySelector('em').textContent = p.cap + (p.name ? ' · ' + p.name : ''); ping(c, NOTES[p.o], 0.35); await wait(300); } await wait(kid ? 700 : 1300); c.done(); }
  g.onclick = (e) => {
    const d = e.target.closest('.ord-c'); if (!d || busy) return; const p = mix[+d.dataset.k];
    if (e.target.closest('.zoom')) return c.zoom(p.id);
    if (p.lock) return; const i = seq.indexOf(p); if (i >= 0) seq[i] = null; else { const f = free(); if (f < 0) return; seq[f] = p; ping(c, NOTES[f], 0.18, 0.1); } badge(); check();
  };
  return {
    hint() { if (busy) return ''; const p = pics.filter((q) => !q.lock)[0]; seq = seq.map((q) => (q && q.lock ? q : null)); for (let k = 0; k < (kid ? 1 : 2); k++) { const q = pics.filter((x) => !x.lock)[0]; if (q) { q.lock = 1; seq[q.o] = q; cell(q).querySelector('em').textContent = q.cap; } } badge(); if (pics.every((q) => q.lock)) check(); return p ? (kid ? 'הנה הראשונה!' : 'שתי הראשונות כבר במקום') : ''; },
    auto() { pics.forEach((p) => { p.lock = 1; seq[p.o] = p; }); if (!busy) win(); }, stop() { } };
}

// ---------- combination drums ----------
const h2 = (c) => el('w-cap', c.lvl && c.sub.notes.some(Boolean) ? 'הקישו על פתק כדי לקרוא את כולו' : '');
export function wheels(c) {
  const kid = c.lvl < 1, S = c.step, sym = kid ? S.kids : '0123456789'.split(''), N = sym.length;
  const code = kid ? c.kidCode() : S.code.split('').map(Number), v = code.map(() => (kid ? 0 : 0)), drums = []; let busy = false, raf = 0, dead = false;
  if (kid && code.every((x) => x === 0)) v[0] = 1;
  const tray = el('w-tray'), box = el('w-box'), go = el('esc-btn w-go', 'פתיחה', 'button'); box.dir = 'ltr'; if (kid) tray.dir = 'ltr';
  code.forEach((x, i) => {
    if (S.sep && !kid && i === S.sep) box.append(el('w-sep', '<i></i><i></i>'));
    const d = el('drum', '<div class="cyl">' + '<span></span>'.repeat(7) + '</div><u></u>'); d.setAttribute('role', 'spinbutton'); box.append(d); drums.push(d);
    let y0 = null, v0 = 0, mv = 0;
    d.onpointerdown = (e) => { if (busy) return; y0 = e.clientY; v0 = v[i]; mv = 0; d.setPointerCapture(e.pointerId); };
    d.onpointermove = (e) => { if (y0 == null) return; const dy = e.clientY - y0; mv = Math.max(mv, Math.abs(dy)); const was = Math.round(v[i]); v[i] = v0 - dy / 46; if (Math.round(v[i]) !== was) c.tone([[1500, 0.02, 'square', 0.03]]); paint(i); };
    d.onpointerup = d.onpointercancel = (e) => { if (y0 == null) return; y0 = null; let to = Math.round(v[i]); if (mv < 6) { const b = d.getBoundingClientRect(); to = Math.round(v0) + (e.clientY < b.top + b.height / 2 ? -1 : 1); } roll(i, to); };
  });
  c.el.append(tray, h2(c), box, go);
  function paint(i) { const cy = drums[i].firstChild, base = Math.round(v[i]), f = v[i] - base; for (let k = -3; k <= 3; k++) { const s = cy.children[k + 3], a = (k - f) * 34; s.textContent = sym[(((base + k) % N) + N) % N]; s.style.transform = `rotateX(${-a}deg) translateZ(var(--rad))`; s.style.opacity = Math.max(0, Math.cos(a * Math.PI / 180) * 1.5 - 0.45); } }
  function roll(i, to, ms) { const from = v[i], t0 = performance.now(), D = ms || 180; c.tone([[1200, 0.025, 'square', 0.035]]); return new Promise((ok) => { (function f(t) { if (dead) return; const k = Math.min(1, Math.max(0, (t - t0) / D)), e = 1 - Math.pow(1 - k, 3); v[i] = from + (to - from) * e; paint(i); if (k < 1) requestAnimationFrame(f); else { v[i] = ((to % N) + N) % N; paint(i); ok(); } })(t0); }); }
  const val = () => v.map((x) => ((Math.round(x) % N) + N) % N);
  function notes() { tray.innerHTML = c.notesHtml(); }
  async function win() { busy = true; box.classList.add('ok'); ping(c, 880, 0.4); await wait(650); c.done(); }
  go.onclick = () => { if (busy) return; if (val().every((x, i) => x === code[i])) return win(); c.bad(); again(box, 'shake'); c.note(kid ? 'עוד לא. הסתכלו על הפתקים' : 'המנעול לא זז'); if (kid) c.say('עוד לא. נסתכל שוב על הפתקים'); };
  drums.forEach((d, i) => paint(i)); notes();
  return {
    hint() { if (kid) { const i = val().findIndex((x, k) => x !== code[k]); if (i >= 0) roll(i, code[i], 500); return 'סידרתי גלגל אחד'; } if (!c.sub.h2) { c.sub.h2 = 1; return S.hint; } roll(0, code[0], 500); roll(1, code[1], 700); return 'שני הגלגלים הראשונים במקום'; },
    async auto() { busy = true; await Promise.all(code.map((x, i) => roll(i, x, 500 + i * 160))); if (!dead) win(); }, refresh: notes, stop() { dead = true; } };
}

// ---------- a picture cut into turning rings ----------
export function rings(c) {
  const kid = c.lvl < 2, n = [3, 3, 5][c.lvl], tol = kid ? 14 : 7, ph = c.step.pool[Math.floor(c.rnd() * c.step.pool.length)], wrap = el('rings'), R = [], a = []; c.photo = ph[0];
  for (let i = 0; i < n; i++) { const d = el('ring-d'), k = 100 * (1 - i / (n + 0.35)); d.style.width = d.style.height = k + '%'; d.style.backgroundSize = 10000 / k + '%'; wrap.append(d); R.push(d); let s = 40 + c.rnd() * 280; a.push(s); }
  c.el.append(wrap); let busy = true, dead = false, drag = null;
  const norm = (x) => { x = ((x % 360) + 360) % 360; return x > 180 ? x - 360 : x; }, paint = () => R.forEach((d, i) => { d.style.transform = `translate(-50%,-50%) rotate(${a[i]}deg)`; d.classList.toggle('on', Math.abs(norm(a[i])) < 0.5); });
  c.img(ph[0]).then((im) => { // square crop around the subject
    const s = Math.min(im.naturalWidth, im.naturalHeight), cv = document.createElement('canvas'); cv.width = cv.height = 640; const X = Math.max(0, Math.min(im.naturalWidth - s, im.naturalWidth * ph[1] / 100 - s / 2)), Y = Math.max(0, Math.min(im.naturalHeight - s, im.naturalHeight * ph[2] / 100 - s / 2));
    cv.getContext('2d').drawImage(im, X, Y, s, s, 0, 0, 640, 640); const u = cv.toDataURL('image/jpeg', 0.85); R.forEach((d) => { d.style.backgroundImage = `url(${u})`; }); busy = false; wrap.classList.add('in');
  });
  const ang = (e, b) => Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI;
  function turn(i, d) { a[i] += d; if (!kid && i + 1 < n) a[i + 1] -= d * 0.6; }
  wrap.onpointerdown = (e) => { if (busy) return; const b = wrap.getBoundingClientRect(), r = Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) / (b.width / 2); if (r > 1.08) return; let i = 0; while (i + 1 < n && r < 1 - (i + 1) / (n + 0.35)) i++; drag = { i, p: ang(e, b), acc: 0 }; R[i].classList.add('hold'); wrap.setPointerCapture(e.pointerId); };
  wrap.onpointermove = (e) => { if (!drag) return; const p = ang(e, wrap.getBoundingClientRect()), d = norm(p - drag.p); drag.p = p; drag.acc += Math.abs(d); if (drag.acc > 12) { drag.acc = 0; c.tone([[900 + drag.i * 90, 0.015, 'square', 0.018]]); } turn(drag.i, d); paint(); };
  wrap.onpointerup = wrap.onpointercancel = () => { if (!drag) return; const i = drag.i; R[i].classList.remove('hold'); drag = null; const x = norm(a[i]); if (Math.abs(x) < tol) { turn(i, -x); a[i] = 0; ping(c, NOTES[i % 5], 0.3); if (kid) c.buzz(15); } paint(); test(); };
  function test() { if (!busy && a.every((x) => Math.abs(norm(x)) < tol * 0.8)) win(); }
  async function win() { busy = true; wrap.classList.add('spin'); a.forEach((x, i) => { a[i] = x - norm(x); }); paint(); await wait(500); if (dead) return; wrap.classList.add('done'); ping(c, 784, 0.5); await wait(1300); if (!dead) c.done(); }
  paint();
  return { hint() { const i = a.findIndex((x) => Math.abs(norm(x)) > 0.5); if (i < 0 || busy) return ''; wrap.classList.add('spin'); a[i] -= norm(a[i]); paint(); setTimeout(() => { wrap.classList.remove('spin'); test(); }, 500); return kid ? 'סידרתי טבעת אחת' : 'מתחילים מבחוץ ומתקדמים פנימה. טבעת אחת כבר במקום'; }, auto() { if (!busy) win(); else c.done(); }, stop() { dead = true; } };
}

// ---------- sliding boats / crates: clear the way to the right ----------
const BOARDS = [
  ['0120 0221 0020 3021 2221', '0120 1320 0020 3121 2121', '0120 2121 0020 2320 0220', '0120 3221 1221 2021 0020', '0120 0221 2121 0020 2020', '0120 2021 1220 3221 0320', '0120 3021 0220 0020 2021', '0120 1320 1220 2021 0020'],
  ['0220 1021 3121 2020 2321 0420 4221 2121', '0220 1030 1420 0320 3221 4221 2121 0021', '0220 2430 4221 3221 0320 4021 1120 2221', '0220 2221 3120 0320 0021 1430 4221 3221', '0220 2221 2030 3221 1321 2420 4121 0120', '0220 2020 4221 3221 1321 0321 3120 2420', '0220 1420 2121 2020 3221 4021 0120 4221', '0220 0420 4021 2420 2330 0021 1020 2121'],
  ['0220 2430 1421 5021 4221 2221 5321 0020 0321 3120 2021', '0220 2221 0021 3121 2421 0520 0320 2020 4321 3321 4021', '0220 4221 2520 4520 3131 2031 4020 2420 4120 0421 0320', '0220 3020 0021 1330 0520 4120 5231 4221 1120 4421 3121', '0220 5221 0120 4020 5421 2420 0321 2530 2131 3021 4221', '0220 2530 3020 4121 1430 0021 0331 5121 2021 3221 5321', '0220 1321 2520 0520 5421 4320 2430 0030 5021 3121 2121', '0220 1021 4221 2020 1320 2421 4421 3121 3321 0421 5131', '0220 5031 2221 3120 2420 4421 0530 1021 0321 3020 2021', '0220 3020 0421 1430 2021 3530 5131 3320 2221 0320 4121']];
const HULL = ['#c2483f', '#2b8a9b', '#e9e2d2', '#3f7a4c', '#5b6fb5', '#b5603a'], WOOD = ['#b9814d', '#a56f3e', '#c79a66', '#8f5f36', '#b78a55'];
function pieceSvg(skin, L, i, main) { // drawn lying down, 100 units a cell
  const w = L * 100;
  if (skin === 'boat') {
    const c = main ? '#ffc53d' : HULL[i % HULL.length], d = main ? '#a8650f' : 'rgba(0,0,0,.32)';
    return `<svg viewBox="0 0 ${w} 100"><path d="M10 50C10 26 22 20 40 18H${w - 78}C${w - 40} 20 ${w - 16} 38 ${w - 6} 50C${w - 16} 62 ${w - 40} 80 ${w - 78} 82H40C22 80 10 74 10 50Z" fill="rgba(0,30,50,.28)" transform="translate(-3 7)"/><path d="M10 50C10 26 22 20 40 18H${w - 78}C${w - 40} 20 ${w - 16} 38 ${w - 6} 50C${w - 16} 62 ${w - 40} 80 ${w - 78} 82H40C22 80 10 74 10 50Z" fill="${c}"/><path d="M20 50C20 33 28 28 44 27H${w - 80}C${w - 50} 29 ${w - 32} 42 ${w - 24} 50C${w - 32} 58 ${w - 50} 71 ${w - 80} 73H44C28 72 20 67 20 50Z" fill="#9b6a3f"/><path d="M28 39H${w - 52}M26 50H${w - 34}M28 61H${w - 52}" stroke="rgba(60,30,10,.35)" stroke-width="2"/><rect x="38" y="24" width="${w - 128}" height="52" rx="9" fill="${main ? '#fff3cf' : '#f5efe2'}"/><path d="M${38 + (w - 128) / 2} 24V76" stroke="${d}" stroke-width="3" opacity=".5"/><rect x="38" y="24" width="${w - 128}" height="12" rx="6" fill="#fff" opacity=".7"/>${main ? `<path d="M${38 + (w - 128) / 2} 35l5 10 11 1.500-8 7.500 2 11-10-5.200-10 5.200 2-11-8-7.500 11-1.500z" fill="#e08a12"/>` : ''}<circle cx="${w - 40}" cy="50" r="6" fill="${main ? '#ff5f57' : '#fff'}"/></svg>`;
  }
  const c = main ? '#e9a53a' : WOOD[i % WOOD.length]; let s = `<svg viewBox="0 0 ${w} 100"><rect x="7" y="11" width="${w - 10}" height="88" rx="8" fill="rgba(0,0,0,.35)"/><rect x="5" y="5" width="${w - 10}" height="88" rx="7" fill="${c}"/>`;
  for (let k = 1; k < 4; k++) s += `<path d="M8 ${5 + k * 22}H${w - 8}" stroke="rgba(45,20,5,.5)" stroke-width="3"/><path d="M14 ${k * 22 - 4}q${w / 4} -5 ${w / 2} 0t${w / 2 - 30} 0" stroke="rgba(60,30,10,.18)" stroke-width="2" fill="none"/>`;
  s += [[5], [w - 25]].map((q) => `<rect x="${q[0]}" y="5" width="20" height="88" rx="4" fill="${c}"/><rect x="${q[0]}" y="5" width="20" height="88" rx="4" fill="rgba(60,25,5,.25)"/><circle cx="${q[0] + 10}" cy="17" r="3" fill="#f3e3c0"/><circle cx="${q[0] + 10}" cy="81" r="3" fill="#f3e3c0"/>`).join('') + `<rect x="5" y="5" width="${w - 10}" height="7" rx="4" fill="#fff" opacity=".28"/>`;
  if (main) s += `<circle cx="${w / 2}" cy="49" r="30" fill="#7c2f17"/><path d="M${w / 2} 25l6.500 15.500 17-3.500-11 13 11 13-17-3.500-6.500 15.500-6.500-15.500-17 3.500 11-13-11-13 17 3.500z" fill="#ffe08a"/>`;
  return s + '</svg>';
}
export function slide(c) {
  const n = [4, 5, 6][c.lvl], row = [1, 2, 2][c.lvl], bs = BOARDS[c.lvl], P = bs[Math.floor(c.rnd() * bs.length)].split(' ').map((s) => ({ x: +s[0], y: +s[1], L: +s[2], v: s[3] === '1' }));
  const skin = c.step.skin, bd = el('sl sl-' + skin), inn = el('sl-in'); bd.style.setProperty('--n', n); bd.dir = 'ltr'; const gate = el('sl-gate', '<i></i><i></i><i></i>'); gate.style.top = (row / n) * 100 + '%'; gate.style.height = 100 / n + '%'; bd.append(inn, gate); c.el.append(bd);
  let busy = false, dead = false, moves = 0;
  const place = (p) => { p.d.style.left = p.x / n * 100 + '%'; p.d.style.top = p.y / n * 100 + '%'; };
  P.forEach((p, i) => { const d = p.d = el('sl-p' + (p.v ? ' v' : '') + (i ? '' : ' main')); d.style.width = (p.v ? 1 : p.L) / n * 100 + '%'; d.style.height = (p.v ? p.L : 1) / n * 100 + '%'; d.innerHTML = '<div style="--L:' + p.L + '">' + pieceSvg(skin, p.L, i, !i) + '</div>'; place(p); inn.append(d);
    let s = null;
    d.onpointerdown = (e) => { if (busy) return; const r = range(p), cell = inn.clientWidth / n; s = { q: p.v ? e.clientY : e.clientX, lo: (r[0] - pos(p)) * cell, hi: (r[1] - pos(p)) * cell, cell, m: 0 }; d.setPointerCapture(e.pointerId); d.classList.add('hold'); };
    d.onpointermove = (e) => { if (!s) return; s.m = Math.max(s.lo, Math.min(s.hi, (p.v ? e.clientY : e.clientX) - s.q)); d.style.transform = p.v ? `translateY(${s.m}px)` : `translateX(${s.m}px)`; };
    d.onpointerup = d.onpointercancel = () => { if (!s) return; const k = Math.round(s.m / s.cell); s = null; d.classList.remove('hold'); d.style.transform = ''; if (k) { set(p, pos(p) + k); moves++; c.tone([[skin === 'boat' ? 300 : 160, 0.09, 'triangle', 0.12, skin === 'boat' ? 420 : 90]]); test(); } }; });
  const pos = (p) => (p.v ? p.y : p.x), set = (p, q) => { if (p.v) p.y = q; else p.x = q; place(p); };
  function range(p) { const g = {}; P.forEach((o) => { if (o !== p) for (let k = 0; k < o.L; k++) g[o.v ? o.x + ',' + (o.y + k) : o.x + k + ',' + o.y] = 1; }); const at = (q) => (p.v ? p.x + ',' + q : q + ',' + p.y); let a = pos(p), b = a; while (a > 0 && !g[at(a - 1)]) a--; while (b + p.L < n && !g[at(b + p.L)]) b++; return [a, b]; }
  function test() { if (P[0].x === n - 2) win(); }
  async function win() { busy = true; await wait(180); const d = P[0].d; d.classList.add('go'); d.style.left = '130%'; c.tone([[330, 0.5, 'sine', 0.12, 660]]); bd.classList.add('ok'); await wait(1000); if (!dead) c.done(); }
  function plan() { // shortest way out from here
    const st = P.map(pos), key = (a) => a.join(''), from = { [key(st)]: null }; let q = [st];
    while (q.length) { const nx = []; for (const s of q) { if (s[0] === n - 2) { const out = []; let k = key(s); while (from[k]) { out.unshift(from[k].m); k = from[k].k; } return out; } const g = new Int8Array(n * n).fill(-1); P.forEach((p, i) => { for (let k = 0; k < p.L; k++) g[p.v ? (s[i] + k) * n + p.x : p.y * n + s[i] + k] = i; });
      P.forEach((p, i) => { [-1, 1].forEach((dr) => { let v = s[i]; for (;;) { const e = dr < 0 ? v - 1 : v + p.L; if (e < 0 || e >= n || g[p.v ? e * n + p.x : p.y * n + e] >= 0) break; v += dr; const t = s.slice(); t[i] = v; const k = key(t); if (!(k in from)) { from[k] = { m: [i, v], k: key(s) }; nx.push(t); } } }); }); } q = nx; }
    return [];
  }
  async function play(k) { if (busy) return; busy = true; const w = plan().slice(0, k); for (const m of w) { if (dead) return; set(P[m[0]], m[1]); c.tone([[skin === 'boat' ? 300 : 160, 0.09, 'triangle', 0.1, 200]]); await wait(k > 4 ? 260 : 420); } busy = false; test(); }
  return { hint() { play(c.lvl === 2 ? 3 : 1); return c.lvl === 2 ? 'הזזתי שלושה מהלכים בשבילכם' : 'הנה מהלך אחד'; }, auto() { play(99); }, stop() { dead = true; } };
}

// ---------- a torch over a dark picture ----------
export function torch(c) {
  const kid = c.lvl < 2, S = c.step, box = el('torch', '<img alt=""><div class="dark"></div><div class="found"></div>'), im = box.firstChild, dk = box.children[1], fo = box.children[2]; c.el.append(box);
  let x = 0.2, y = 0.82, hold = 0, dead = false, won = false, R = [0.24, 0.19, 0.13][c.lvl], last = 0, raf = 0, on = false, t0 = performance.now();
  c.img(S.img).then((i) => { im.src = i.src; box.style.aspectRatio = i.naturalWidth + '/' + i.naturalHeight; });
  const mv = (e) => { if (won) return; on = true; const b = box.getBoundingClientRect(); x = (e.clientX - b.left) / b.width; y = (e.clientY - b.top - (e.pointerType === 'touch' ? 34 : 0)) / b.height; };
  box.onpointerdown = (e) => { box.setPointerCapture(e.pointerId); mv(e); }; box.onpointermove = (e) => { if (e.buttons || e.pointerType === 'mouse') mv(e); };
  (function f(t) { if (dead) return; raf = requestAnimationFrame(f); const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (won) return; if (!on) { const k = (t - t0) / 1000; x = 0.3 + Math.sin(k * 0.8) * 0.16; y = 0.8 + Math.sin(k * 1.3) * 0.05; }
    const b = box.clientWidth, r = R * b * (1 + Math.sin(t / 90) * 0.012); dk.style.background = `radial-gradient(circle ${r * 1.5}px at ${x * b}px ${y * box.clientHeight}px, rgba(255,214,140,.10) 0, rgba(255,200,120,.10) 45%, rgba(8,8,18,.8) 74%, rgba(6,6,14,.975) 100%)`;
    const d = Math.hypot(x - S.at[0], (y - S.at[1]) * box.clientHeight / b); if (on && d < S.r * (kid ? 2 : 1.3)) { hold += dt; if (hold > (kid ? 0.35 : 0.6)) win(); } else hold = 0; })(t0);
  async function win() { if (won) return; won = true; dk.classList.add('off'); fo.style.left = S.at[0] * 100 + '%'; fo.style.top = S.at[1] * 100 + '%'; fo.classList.add('on'); c.tone([[880, 0.12, 'sine', 0.14, 1320], [700, 0.35, 'sine', 0.14, 500]]); c.buzz(40); if (kid) c.say('הנה הוא! מיאו!'); await wait(2100); if (!dead) c.done(); }
  return { hint() { R *= 1.5; return kid ? 'הגדלתי את האור. חפשו באמצע' : 'אור חזק יותר. הוא עומד על הארגזים, קרוב לאמצע'; }, auto() { on = true; x = S.at[0]; y = S.at[1]; win(); }, stop() { dead = true; cancelAnimationFrame(raf); } };
}

// ---------- lanterns / jars that sing (in the room itself) ----------
export function seq(c) {
  const W = c.W, pads = c.room.pads, lens = [[2, 3, 4], [3, 4, 5], [3, 4, 5, 6]][c.lvl], S = []; while (S.length < lens[lens.length - 1]) { const k = Math.floor(c.rnd() * pads.length); if (S[S.length - 1] !== k) S.push(k); }
  let r = Math.min(c.sub.r || 0, lens.length - 1), at = 0, busy = true, dead = false, guide = false; const dots = el('esc-dots'), msg = el('seq-msg'), re = el('esc-mini', 'לשמוע שוב', 'button'); c.el.append(dots, msg, re);
  const base = pads.map((p) => [p.mat.emissiveIntensity, p.halo.material.opacity, p.obj.scale.x]);
  function flash(i, len) { const p = pads[i], b = base[i]; ping(c, NOTES[i], len || 0.5, 0.2); return W.tween(len || 0.5, (k) => { const e = Math.sin(Math.min(1, k * 1.05) * Math.PI) ** 0.6 || 0; p.mat.emissiveIntensity = b[0] + (2.6 - b[0]) * e; p.halo.material.opacity = b[1] + (0.95 - b[1]) * e; if (p.light) p.light.intensity = 4 * e + (p.base || 0) * 2.6 * (1 - e); p.obj.scale.setScalar(b[2] * (1 + 0.13 * e)); }, (k) => k); }
  const show = () => { dots.innerHTML = lens.map((x, k) => `<i class="${k < r ? 'on' : k === r ? 'now' : ''}"></i>`).join(''); };
  async function demo() { busy = true; show(); msg.textContent = 'הקשיבו והסתכלו'; re.disabled = true; await W.wait(0.55); for (let k = 0; k < lens[r]; k++) { if (dead) return; await flash(S[k], c.lvl === 2 ? 0.46 : 0.62); await W.wait(0.07); } if (dead) return; at = 0; busy = false; msg.textContent = 'תורכם'; re.disabled = false; if (guide) blink(); }
  async function blink() { while (guide && !dead) { if (!busy) { const p = pads[S[at]], b = base[S[at]]; await W.tween(0.5, (k) => { p.halo.material.opacity = b[1] + 0.5 * Math.sin(k * Math.PI); }, (k) => k); } await W.wait(0.25); } }
  re.onclick = () => { if (!busy) demo(); };
  c.tap = async (x, y) => {
    if (busy) return; const h = W.pick(x, y, pads.map((p, i) => ({ obj: p.obj, i, r: 60 }))); if (!h) return;
    if (h.i !== S[at]) { busy = true; guide = false; c.bad(); msg.textContent = 'אופס, מקשיבים שוב'; if (c.lvl < 2) c.say('נקשיב שוב'); flash(h.i, 0.3); await W.wait(0.9); return demo(); }
    at++; if (at < lens[r]) return flash(h.i, 0.34); busy = true; guide = false; await flash(h.i, 0.4); if (dead) return; r++; c.sub.r = r; c.save(); show();
    if (r >= lens.length) { msg.textContent = 'מושלם!'; for (let i = 0; i < pads.length; i++) { flash(i, 0.3); await W.wait(0.09); } await W.wait(0.4); if (!dead) c.done(); } else { msg.textContent = c.lvl === 2 ? 'נכון. עכשיו ארוך יותר' : 'יופי! עוד אחת'; await W.wait(0.7); demo(); }
  };
  setTimeout(() => { if (!dead) demo(); }, 1100);
  return { S, hint() { if (guide) return 'הבא בתור מהבהב'; guide = true; if (!busy) blink(); return 'הבא בתור מהבהב'; }, auto() { busy = true; c.sub.r = 0; c.done(); }, stop() { dead = true; c.tap = null; pads.forEach((p, i) => { p.mat.emissiveIntensity = base[i][0]; p.halo.material.opacity = base[i][1]; p.obj.scale.setScalar(base[i][2]); }); } };
}
