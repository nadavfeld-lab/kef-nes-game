// Jigsaw puzzle: real interlocking pieces, dragged by finger from the tray onto the board.
// Puzzle(el, {img, cols, rows, fx, fy, ghost, tol, seed, onMiss, onDone}) -> {ghost(on), hint(), destroy()}
(function () {
  'use strict';
  function rnd(seed) { var a = seed >>> 0; return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  window.Puzzle = function (el, o) {
    var img = o.img, r = rnd(o.seed || 1), dpr = Math.min(2, window.devicePixelRatio || 1);
    var asp = Math.max(0.75, Math.min(1.34, img.naturalWidth / img.naturalHeight));
    var cols = asp > 1 ? o.rows : o.cols, rows = asp > 1 ? o.cols : o.rows, n = cols * rows;
    var ghostOn = !!o.ghost, peek = !!o.peek, drag = null, left = n, dead = false, G = {}, lastW = 0;
    var i, x, y;
    // tab direction of every inner edge: +1 = bulges right/down
    var V = [], H = [];
    for (i = 0; i < n; i++) { V.push(r() < 0.5 ? 1 : -1); H.push(r() < 0.5 ? 1 : -1); }
    var P = [];
    for (y = 0; y < rows; y++) for (x = 0; x < cols; x++) P.push({ c: x, r: y, done: false });
    var order = P.map(function (p, k) { return k; });
    for (i = n - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
    order.forEach(function (k, s) { P[k].slot = s; });

    el.innerHTML = '<div class="pz-board"><canvas class="pz-ghost"></canvas><div class="pz-cell"></div></div>';
    var board = el.firstChild, ghost = board.firstChild, cell = board.lastChild;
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
    function toSlot(p) {
      var row = Math.floor(p.slot / G.tc), col = p.slot % G.tc, inRow = row === G.tr - 1 ? n - row * G.tc : G.tc;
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
      for (var c = 1; c <= n; c++) {
        var rr = Math.ceil(n / c), s = Math.min(TW / c / (G.pw * 1.34), G.th / rr / (G.ph * 1.34), 0.95);
        if (s > best) { best = s; G.tc = c; G.tr = rr; G.ts = s; }
      }
      board.style.cssText = 'left:' + G.bx + 'px;top:' + G.by + 'px;width:' + bw + 'px;height:' + bh + 'px';
      ghost.width = bw * dpr; ghost.height = bh * dpr;
      var g = ghost.getContext('2d'); g.scale(dpr, dpr); drawImg(g, 0, 0);
      showGhost();
      cell.style.width = G.pw + 'px'; cell.style.height = G.ph + 'px';
      P.forEach(function (p) {
        var cv = p.el; cv.width = Math.ceil(G.cw * dpr); cv.height = Math.ceil(G.ch * dpr); cv.style.width = G.cw + 'px'; cv.style.height = G.ch + 'px';
        var q = cv.getContext('2d'); q.scale(dpr, dpr);
        path(q, p); q.save(); q.clip(); drawImg(q, G.m - p.c * G.pw, G.m - p.r * G.ph);
        path(q, p); q.lineWidth = 2.4; q.strokeStyle = 'rgba(255,255,255,.5)'; q.stroke(); q.restore();
        path(q, p); q.lineWidth = 0.9; q.strokeStyle = 'rgba(40,20,10,.55)'; q.stroke();
        if (p.done) { var hh = home(p); put(p, hh[0], hh[1], 1); } else toSlot(p);
      });
    }
    function showGhost() { ghost.style.opacity = peek ? 1 : ghostOn ? 0.3 : 0; }

    function local(e) { var b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }
    function down(e) {
      if (drag || dead || !left) return;
      var q = local(e), best = null, bd = 1e9;
      P.forEach(function (p) { if (p.done) return; var d = Math.hypot(p.x - q[0], p.y - q[1]); if (d < bd) { bd = d; best = p; } });
      if (!best || bd > Math.max(34, Math.max(G.pw, G.ph) * G.ts * 0.85)) return;
      e.preventDefault();
      // on touch the piece floats above the finger, so it stays visible
      drag = { p: best, id: e.pointerId, lift: e.pointerType === 'touch' ? Math.min(60, G.ph * 0.55) : 0 };
      try { el.setPointerCapture(e.pointerId); } catch (x) { }
      best.el.classList.remove('hint'); best.el.classList.add('up');
      put(best, q[0], q[1] - drag.lift, 1.06);
      if (window.FX) FX.snd.tick();
    }
    function move(e) { if (!drag || e.pointerId !== drag.id) return; var q = local(e); drag.p.el.classList.add('mv'); put(drag.p, Math.max(0, Math.min(G.W, q[0])), Math.max(0, Math.min(G.H, q[1] - drag.lift)), 1.06); }
    function up(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var p = drag.p, h = home(p), d = Math.hypot(p.x - h[0], p.y - h[1]); drag = null;
      p.el.classList.remove('up', 'mv');
      if (e.type !== 'pointercancel' && d < o.tol * Math.min(G.pw, G.ph)) {
        p.done = true; left--; put(p, h[0], h[1], 1); p.el.classList.add('in'); cell.classList.remove('on');
        if (window.FX) { FX.snd.pop(); FX.buzz(15); }
        if (!left) finish();
        return;
      }
      var over = p.x > G.bx && p.x < G.bx + G.bw && p.y > G.by && p.y < G.by + G.bh;
      toSlot(p);
      if (e.type !== 'pointercancel' && over && o.onMiss) o.onMiss();
    }
    function finish() {
      setTimeout(function () {
        if (dead || !el.isConnected) return;
        ghost.style.opacity = 1; board.classList.add('full');
        P.forEach(function (p) { p.el.classList.add('melt'); });
        setTimeout(function () { if (!dead && el.isConnected) { api.destroy(); o.onDone(); } }, 1500);
      }, 260);
    }
    function resize() { if (!el.isConnected) return api.destroy(); if (Math.abs(el.clientWidth - lastW) > 2 && !drag) layout(); }
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    window.addEventListener('resize', resize);
    var api = {
      ghost: function (on) { ghostOn = on; showGhost(); },
      hint: function () { // pulse one piece and the place it belongs to
        var open = P.filter(function (p) { return !p.done; }); if (!open.length || drag) return;
        var p = open[Math.floor(Math.random() * open.length)];
        P.forEach(function (z) { z.el.classList.remove('hint'); }); cell.classList.remove('on'); void cell.offsetWidth;
        cell.style.left = p.c * G.pw + 'px'; cell.style.top = p.r * G.ph + 'px'; cell.classList.add('on'); p.el.classList.add('hint');
      },
      destroy: function () { dead = true; window.removeEventListener('resize', resize); }
    };
    layout();
    if (peek) setTimeout(function () { peek = false; if (left) showGhost(); }, o.peek); // a short look at the full picture first
    return api;
  };
})();
