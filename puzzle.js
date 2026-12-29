// Jigsaw puzzle: real interlocking pieces, dragged by finger from the tray onto the board.
// Puzzle(el, {img, cols, rows, fx, fy, peek, tol, seed, onMiss, onDone}) -> {show(part, pulse), resume(), destroy()}
(function () {
  'use strict';
  function rnd(seed) { var a = seed >>> 0; return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  window.Puzzle = function (el, o) {
    var img = o.img, r = rnd(o.seed || 1), dpr = Math.min(2, window.devicePixelRatio || 1);
    var asp = Math.max(0.75, Math.min(1.34, img.naturalWidth / img.naturalHeight));
    var cols = asp > 1 ? o.rows : o.cols, rows = asp > 1 ? o.cols : o.rows, n = cols * rows;
    var tm = 0, drag = null, sel = null, left = n, dead = false, G = {}, lastW = 0;
    var i, x, y;
    // tab direction of every inner edge: +1 = bulges right/down
    var V = [], H = [];
    for (i = 0; i < n; i++) { V.push(r() < 0.5 ? 1 : -1); H.push(r() < 0.5 ? 1 : -1); }
    var P = [];
    for (y = 0; y < rows; y++) for (x = 0; x < cols; x++) P.push({ c: x, r: y, done: false });
    var order = P.map(function (p, k) { return k; });
    for (i = n - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
    // the tray holds up to 30 pieces; in bigger puzzles the rest wait and come in as places free up
    var cap = Math.min(n, 30), wait = [];
    order.forEach(function (k, s) { if (s < cap) P[k].slot = s; else { P[k].slot = -1; wait.push(P[k]); } });

    el.innerHTML = '<div class="pz-board"><canvas class="pz-ghost"></canvas><div class="pz-cell"></div><div class="pz-note">👀 זכרו את התמונה!</div></div>';
    var board = el.firstChild, ghost = board.firstChild, cell = board.children[1];
    P.forEach(function (p) { p.el = document.createElement('canvas'); p.el.className = 'pz-p'; el.appendChild(p.el); });

    function edge(ctx, x0, y0, dx, dy, nx, ny, L, s, sign) {
      function pt(a, h) { return [x0 + dx * a + nx * h * sign, y0 + dy * a + ny * h * sign]; }
      var c = L / 2, a, b, d;
      if (sign) {
        a = pt(c - 0.1 * s, 0); ctx.lineTo(a[0], a[1]);
        a = pt(c - 0.03 * s, 0.02 * s); b = pt(c - 0.22 * s, 0.23 * s); d = pt(c, 0.23 * s); ctx.bezierCurveTo(a[0], a[1], b[0], b[1], d[0], d[1]);
        a = pt(c + 0.22 * s, 0.23 * s); b = pt(c + 0.03 * s, 0.02 * s); d = pt(c + 0.1 * s, 0); ctx.bezierCurveTo(a[0], a[1], b[0], b[1], d[0], d[1]);
      }
      a = pt(L, 0); ctx.lineTo(a[0], a[1]);
    }
    function path(ctx, p) {
      var w = G.pw, h = G.ph, m = G.m, s = Math.min(w, h), k = p.r * cols + p.c;
      ctx.beginPath(); ctx.moveTo(m, m);
      edge(ctx, m, m, 1, 0, 0, -1, w, s, p.r ? -H[k - cols] : 0);
      edge(ctx, m + w, m, 0, 1, 1, 0, h, s, p.c < cols - 1 ? V[k] : 0);
      edge(ctx, m + w, m + h, -1, 0, 0, 1, w, s, p.r < rows - 1 ? H[k] : 0);
      edge(ctx, m, m + h, 0, -1, -1, 0, h, s, p.c ? -V[k - 1] : 0);
      ctx.closePath();
    }
    function drawImg(ctx, ox, oy) { ctx.drawImage(img, G.sx, G.sy, G.sw, G.sh, ox, oy, G.bw, G.bh); }
    function put(p, cx, cy, sc) { p.x = cx; p.y = cy; p.el.style.transform = 'translate(' + (cx - G.cw / 2) + 'px,' + (cy - G.ch / 2) + 'px) scale(' + sc + ')'; }
    function home(p) { return [G.bx + (p.c + 0.5) * G.pw, G.by + (p.r + 0.5) * G.ph]; }
    function show(p) { p.el.style.visibility = p.slot < 0 ? 'hidden' : ''; }
    function leave(p) { // left the tray: the next waiting piece takes its place
      if (p.out) return; p.out = true;
      var q = wait.shift(); if (q) { q.slot = p.slot; show(q); toSlot(q); }
    }
    function back(p) { // returned to the tray: whoever took its place waits again
      if (p.out) { P.forEach(function (q) { if (q !== p && !q.out && q.slot === p.slot) { q.slot = -1; show(q); wait.unshift(q); } }); p.out = false; }
      toSlot(p);
    }
    function toSlot(p) {
      var row = Math.floor(p.slot / G.tc), col = p.slot % G.tc, inRow = row === G.tr - 1 ? cap - row * G.tc : G.tc;
      put(p, G.W / 2 + (col - (inRow - 1) / 2) * ((G.W - 16) / G.tc), G.ty + (row + 0.5) * (G.th / G.tr), G.ts);
    }
    function layout() {
      var W = el.clientWidth, Hh = el.clientHeight; lastW = W;
      var bh = Hh * 0.6, bw = bh * asp;
      if (bw > W - 26) { bw = W - 26; bh = bw / asp; }
      var iw = img.naturalWidth, ih = img.naturalHeight, sw = iw, sh = iw / asp;
      if (sh > ih) { sh = ih; sw = ih * asp; }
      G = { W: W, H: Hh, bw: bw, bh: bh, bx: (W - bw) / 2, by: 8, sw: sw, sh: sh, sx: (iw - sw) * (o.fx == null ? 50 : o.fx) / 100, sy: (ih - sh) * (o.fy == null ? 50 : o.fy) / 100 };
      G.pw = bw / cols; G.ph = bh / rows; G.m = Math.ceil(0.27 * Math.min(G.pw, G.ph)) + 2; G.cw = G.pw + 2 * G.m; G.ch = G.ph + 2 * G.m;
      G.ty = G.by + bh + 10; G.th = Hh - G.ty - 10;
      var best = 0, TW = W - 16;
      for (var c = 1; c <= cap; c++) {
        var rr = Math.ceil(cap / c), s = Math.min(TW / c / (G.pw * 1.34), G.th / rr / (G.ph * 1.34), 0.95);
        if (s > best) { best = s; G.tc = c; G.tr = rr; G.ts = s; }
      }
      board.style.cssText = 'left:' + G.bx + 'px;top:' + G.by + 'px;width:' + bw + 'px;height:' + bh + 'px';
      ghost.width = bw * dpr; ghost.height = bh * dpr;
      var g = ghost.getContext('2d'); g.scale(dpr, dpr); drawImg(g, 0, 0);
      cell.style.width = G.pw + 'px'; cell.style.height = G.ph + 'px';
      P.forEach(function (p) {
        var cv = p.el; cv.width = Math.ceil(G.cw * dpr); cv.height = Math.ceil(G.ch * dpr); cv.style.width = G.cw + 'px'; cv.style.height = G.ch + 'px';
        var q = cv.getContext('2d'); q.scale(dpr, dpr);
        path(q, p); q.save(); q.clip(); drawImg(q, G.m - p.c * G.pw, G.m - p.r * G.ph);
        path(q, p); q.lineWidth = 2.4; q.strokeStyle = 'rgba(255,255,255,.5)'; q.stroke(); q.restore();
        path(q, p); q.lineWidth = 0.9; q.strokeStyle = 'rgba(40,20,10,.55)'; q.stroke();
        if (p.done) { var hh = home(p); put(p, hh[0], hh[1], 1); } else if (p.loose) put(p, G.bx + p.loose[0] * G.bw, G.by + p.loose[1] * G.bh, 1); else { show(p); if (p.slot >= 0) toSlot(p); }
      });
    }
    function reveal(area, ms) { // area = [top, right, bottom, left] as fractions to hide, or null for everything
      ghost.style.clipPath = area ? 'inset(' + area.map(function (v) { return (v * 100).toFixed(2) + '%'; }).join(' ') + ' round 6px)' : 'none';
      ghost.style.opacity = 1; clearTimeout(tm);
      tm = setTimeout(function () { tm = 0; if (left && !dead) ghost.style.opacity = 0; }, ms);
    }

    function local(e) { var b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
    function inBoard(x, y) { return x > G.bx - 6 && x < G.bx + G.bw + 6 && y > G.by - 6 && y < G.by + G.bh + 6; }
    function select(p) { if (sel) sel.el.classList.remove('sel'); sel = p; if (p) p.el.classList.add('sel'); }
    function down(e) {
      if (drag || dead || !left) return;
      var q = local(e), best = null, bd = 1e9;
      if (sel && inBoard(q[0], q[1])) { // tap a piece, then tap its place
        var s = sel; e.preventDefault(); select(null); s.x = q[0]; s.y = q[1]; drop(s); return;
      }
      P.forEach(function (p) {
        if (p.done || p.slot < 0) return;
        var d = Math.hypot(p.x - q[0], p.y - q[1]);
        if (d < bd && d < Math.max(34, Math.max(G.pw, G.ph) * (p.loose ? 1 : G.ts) * 0.85)) { bd = d; best = p; }
      });
      if (!best) return select(null);
      e.preventDefault();
      // the piece keeps its distance from the pointer; on touch it also floats a little above the finger
      drag = { p: best, id: e.pointerId, x0: q[0], y0: q[1], ox: best.x - q[0], oy: best.y - q[1] - (e.pointerType === 'touch' ? Math.min(30, G.ph * 0.35) : 0), moved: false };
      try { el.setPointerCapture(e.pointerId); } catch (x) { }
      best.el.classList.remove('hint'); best.el.classList.add('up');
      if (window.FX) FX.snd.tick();
    }
    function move(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var q = local(e);
      if (!drag.moved) { if (Math.hypot(q[0] - drag.x0, q[1] - drag.y0) < 6) return; drag.moved = true; select(null); }
      drag.p.el.classList.add('mv');
      put(drag.p, Math.max(0, Math.min(G.W, q[0] + drag.ox)), Math.max(0, Math.min(G.H, q[1] + drag.oy)), 1.06);
    }
    function up(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var p = drag.p, moved = drag.moved; drag = null;
      p.el.classList.remove('up', 'mv');
      if (!moved) return select(sel === p || e.type === 'pointercancel' ? null : p);
      drop(p);
    }
    // near its place: locks. Elsewhere on the board: stays where it was put and can be moved again. Off the board: back to the tray.
    function drop(p) {
      var h = home(p), d = Math.hypot(p.x - h[0], p.y - h[1]);
      if (d < o.tol * Math.min(G.pw, G.ph)) {
        p.done = true; p.loose = null; left--; put(p, h[0], h[1], 1); p.el.classList.remove('loose'); p.el.classList.add('in'); cell.classList.remove('on'); leave(p);
        if (window.FX) { FX.snd.pop(); FX.buzz(15); }
        if (!left) finish();
        return;
      }
      if (!inBoard(p.x, p.y)) { p.loose = null; p.el.classList.remove('loose'); back(p); return; }
      p.loose = [(p.x - G.bx) / G.bw, (p.y - G.by) / G.bh]; p.el.classList.add('loose'); put(p, p.x, p.y, 1); leave(p);
      if (o.onMiss) o.onMiss();
    }
    function finish() {
      setTimeout(function () {
        if (dead) return;
        clearTimeout(tm); ghost.style.clipPath = 'none'; ghost.style.opacity = 1; board.classList.add('full');
        P.forEach(function (p) { p.el.classList.add('melt'); });
        setTimeout(function () { if (!dead) { api.destroy(); o.onDone(); } }, 1500);
      }, 260);
    }
    function resize() { if (!el.isConnected) return; if (Math.abs(el.clientWidth - lastW) > 2 && !drag) layout(); }
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
    el.addEventListener('touchstart', function (e) { if (!dead && e.cancelable) e.preventDefault(); }, { passive: false }); // no scroll or zoom may steal the drag
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    window.addEventListener('resize', resize);
    var api = {
      // show the whole picture, or only the area around a piece that is still missing; false while something is already shown
      show: function (part, pulse) {
        if (tm || dead || !left) return false;
        var open = P.filter(function (p) { return !p.done && p.slot >= 0; }), p = open[Math.floor(Math.random() * open.length)];
        if (!part) { reveal(null, 5000); return true; }
        var k = n > 40 ? 3 : n > 6 ? 2 : 1, c = Math.min(p.c, cols - k), w = Math.min(p.r, rows - k);
        reveal([w / rows, 1 - (c + k) / cols, 1 - (w + k) / rows, c / cols], 5000);
        if (pulse) { P.forEach(function (z) { z.el.classList.remove('hint'); }); void p.el.offsetWidth; p.el.classList.add('hint'); }
        return true;
      },
      // the board was off the page and is back: a piece that was in the air returns to the tray
      resume: function () {
        if (dead) return;
        if (drag) { var p = drag.p; drag = null; p.el.classList.remove('up', 'mv', 'loose'); p.loose = null; back(p); }
        layout();
      },
      left: function () { return left; },
      placed: function () { return n - left; },
      destroy: function () { dead = true; window.removeEventListener('resize', resize); }
    };
    layout();
    if (o.peek) reveal(null, o.peek); // a short look at the full picture first
    return api;
  };
})();
