// Canvas tornado for skipping the intro: a swaying 3D funnel of motion-blurred particles that sucks
// the family's chat bubbles off the screen and spins them upward, with storm clouds, lightning and a flash-out.
// Positions are analytic functions of time, so every frame is deterministic and trails are exact.
(function () {
  'use strict';
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  function ease(x) { return x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x); }
  function easeIn(x) { return x <= 0 ? 0 : x >= 1 ? 1 : x * x * x; }

  function bubbleSprite(name, color, text, dpr) {
    var c = document.createElement('canvas'), g = c.getContext('2d');
    var fs = 15 * dpr, ns = 11 * dpr, pad = 9 * dpr, maxW = 230 * dpr;
    var font = '"Rubik","Assistant","Heebo",system-ui,-apple-system,"Segoe UI",Arial,sans-serif';
    g.font = '600 ' + fs + 'px ' + font;
    var t = text; while (g.measureText(t).width > maxW && t.length > 4) t = t.slice(0, -2);
    if (t !== text) t = t.replace(/\s*\S?$/, '') + '…';
    var tw = g.measureText(t).width; g.font = '700 ' + ns + 'px ' + font; var nw = g.measureText(name).width;
    var w = Math.ceil(Math.max(tw, nw) + pad * 2), h = Math.ceil(fs + ns + pad * 2 + 4 * dpr), sh = 10 * dpr;
    c.width = w + sh * 2; c.height = h + sh * 2;
    g = c.getContext('2d'); g.direction = 'rtl'; g.textAlign = 'right';
    g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 8 * dpr; g.shadowOffsetY = 3 * dpr;
    var r = 12 * dpr, x = sh, y = sh;
    g.fillStyle = '#fff'; g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - 3 * dpr); g.quadraticCurveTo(x + w, y + h, x + w - 3 * dpr, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.fill();
    g.shadowColor = 'transparent';
    g.font = '700 ' + ns + 'px ' + font; g.fillStyle = color; g.fillText(name, x + w - pad, y + pad + ns * 0.85);
    g.font = '600 ' + fs + 'px ' + font; g.fillStyle = '#2b2233'; g.fillText(t, x + w - pad, y + pad + ns + 3 * dpr + fs * 0.85);
    return c;
  }

  function tornado(host, items, opts) {
    opts = opts || {};
    var DUR = opts.duration || 3.0;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var cv = document.createElement('canvas'); cv.className = 'tncv';
    var W = host.clientWidth || innerWidth, H = host.clientHeight || innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    host.appendChild(cv);
    var ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var R = rng(opts.seed || 12345);
    var G = H * 0.86, TOP = H * 0.04, SPAN = G - TOP;

    // funnel geometry
    function grow(t) { return ease(t / 0.55); }                       // funnel forms from the ground up
    function collapse(t) { return ease((t - (DUR - 0.55)) / 0.5); }  // lifts off at the end
    function yAt(h) { return G - h * SPAN; }
    function cxAt(h, t) { return W / 2 + Math.sin(h * 2.8 - t * 2.1) * W * 0.07 * (0.3 + h) + Math.sin(t * 1.4) * W * 0.035; }
    function rad(h, t) { return W * (0.028 + 0.40 * Math.pow(h, 1.55)) * (0.25 + 0.75 * grow(t)); }
    function omega(h) { return 7.5 - 4.2 * h; }
    function pos(h, th, t, k) { // k: radius factor
      var r = rad(h, t) * (k || 1), y = yAt(h) - collapse(t) * H * 0.9;
      return { x: cxAt(h, t) + r * Math.cos(th), y: y + r * 0.2 * Math.sin(th), z: Math.sin(th), r: r };
    }

    // particles (dust streaks)
    var P = [], NP = opts.particles || 1500;
    for (var i = 0; i < NP; i++) {
      var ground = i < NP * 0.14;
      P.push({ h0: ground ? R() * 0.06 : Math.pow(R(), 0.8), th0: R() * 6.283, v: ground ? 0.02 : 0.10 + R() * 0.16, k: ground ? 1.6 + R() * 1.8 : 0.75 + R() * 0.5,
        w: ground ? 1.6 : 0.6 + R() * 1.2, c: ground ? 'rgba(214,190,170,' : (R() < 0.75 ? 'rgba(235,228,255,' : 'rgba(255,190,150,'), ground: ground });
    }
    // chat bubbles
    var B = items.slice(0, opts.bubbles || 22).map(function (it, i) {
      return { spr: bubbleSprite(it.name, it.color, it.text, dpr), sx: 20 + R() * (W - 40), sy: 40 + R() * (H - 120), ts: 0.1 + i * 0.05 + R() * 0.12,
        h0: 0.08 + R() * 0.55, th0: R() * 6.283, v: 0.14 + R() * 0.1, tilt: (R() - 0.5) * 0.5 };
    });
    // lightning bolt path
    var bolt = [], bx = W * (0.2 + R() * 0.6);
    for (var j = 0; j <= 14; j++) bolt.push([bx + (R() - 0.5) * 50 + Math.sin(j) * 10, TOP + j * (SPAN * 0.5 / 14)]);
    var LT = DUR * 0.4;

    function bubbleAt(b, t) {
      var u = t - b.ts;
      var hb = Math.min(1.1, b.h0 + Math.max(0, u) * b.v), th = b.th0 + Math.max(0, u) * omega(hb) * 0.55;
      var o = pos(hb, th, t, 1.15);
      var suck = easeIn(u / 0.55);
      var x = b.sx + (o.x - b.sx) * suck, y = b.sy + (o.y - b.sy) * suck, z = o.z * suck;
      var sc = (1 - suck) * 1 + suck * (0.38 + 0.3 * (z + 1) / 2) * (0.7 + 0.45 * Math.min(1, hb));
      var rot = suck * (-Math.cos(th) * 0.35 + b.tilt);
      return { x: x, y: y, z: z, s: sc, rot: rot, a: Math.min(1, t / 0.15) * (1 - collapse(t)) };
    }

    function frame(t) {
      var gT = grow(t), cT = collapse(t);
      // storm sky
      var sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#120a24'); sky.addColorStop(0.55, '#2b2147'); sky.addColorStop(1, '#4a3d5e');
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      // rotating cloud wall at the top
      for (var c = 0; c < 7; c++) {
        var a = t * 0.9 + c * 0.9, cx = W / 2 + Math.cos(a) * W * 0.35, cy = TOP + 30 + Math.sin(a) * 18;
        var rg = ctx.createRadialGradient(cx, cy, 0, cx, cy, W * 0.45);
        rg.addColorStop(0, 'rgba(120,100,160,' + (0.22 * gT) + ')'); rg.addColorStop(1, 'rgba(120,100,160,0)');
        ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H * 0.5);
      }
      // ground glow
      var gg = ctx.createRadialGradient(W / 2, G, 0, W / 2, G, W * 0.6);
      gg.addColorStop(0, 'rgba(230,200,180,' + (0.28 * gT * (1 - cT)) + ')'); gg.addColorStop(1, 'rgba(230,200,180,0)');
      ctx.fillStyle = gg; ctx.fillRect(0, 0, W, H);
      // funnel body: stacked soft ellipses
      ctx.globalCompositeOperation = 'lighter';
      for (var s = 0; s < 46; s++) {
        var h = s / 45; if (h > gT + 0.05) break;
        var r = rad(h, t), y = yAt(h) - cT * H * 0.9, x = cxAt(h, t);
        ctx.fillStyle = 'rgba(150,135,200,' + (0.045 * (1 - cT)) + ')';
        ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.22, 0, 0, 6.283); ctx.fill();
      }
      // particles, back half then front half
      var trail = 0.045;
      function drawParticles(front) {
        for (var i = 0; i < P.length; i++) {
          var p = P[i];
          var h1 = (p.h0 + p.v * t) % 1.05, h0 = h1 - p.v * trail; if (h1 > gT + 0.03 && !p.ground) continue;
          var a1 = p.th0 + omega(h1) * t, a0 = a1 - omega(h1) * trail;
          var q1 = pos(h1, a1, t, p.k); if ((q1.z > 0) !== front) continue;
          var q0 = pos(Math.max(0, h0), a0, t - trail, p.k);
          var al = (front ? 0.55 : 0.18) * (0.4 + 0.6 * gT) * (1 - cT) * (p.ground ? 0.7 : 1) * (h1 > 0.95 ? (1.05 - h1) * 10 : 1);
          ctx.strokeStyle = p.c + al.toFixed(3) + ')'; ctx.lineWidth = p.w * (front ? 1.2 : 0.8);
          ctx.beginPath(); ctx.moveTo(q0.x, q0.y); ctx.lineTo(q1.x, q1.y); ctx.stroke();
        }
      }
      ctx.lineCap = 'round';
      drawParticles(false);
      // bubbles sorted by depth
      ctx.globalCompositeOperation = 'source-over';
      var bs = B.map(function (b) { return { b: b, q: bubbleAt(b, t) }; }).sort(function (u, v) { return u.q.z - v.q.z; });
      function drawB(e) {
        var q = e.q, sp = e.b.spr; if (q.a <= 0) return;
        ctx.save(); ctx.globalAlpha = q.a * (q.z < 0 ? 0.55 + 0.45 * (1 + q.z) : 1);
        ctx.translate(q.x, q.y); ctx.rotate(q.rot); var s = q.s / dpr;
        ctx.drawImage(sp, -sp.width * s / 2, -sp.height * s / 2, sp.width * s, sp.height * s); ctx.restore();
      }
      bs.filter(function (e) { return e.q.z <= 0; }).forEach(drawB);
      ctx.globalCompositeOperation = 'lighter';
      drawParticles(true);
      ctx.globalCompositeOperation = 'source-over';
      bs.filter(function (e) { return e.q.z > 0; }).forEach(drawB);
      // lightning
      var lt = t - LT;
      if (lt > 0 && lt < 0.22) {
        var fl = lt < 0.05 ? 1 : lt < 0.09 ? 0.3 : lt < 0.13 ? 0.8 : (0.22 - lt) / 0.09;
        ctx.fillStyle = 'rgba(220,215,255,' + (0.22 * fl) + ')'; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,255,255,' + fl + ')'; ctx.lineWidth = 2.2; ctx.shadowColor = '#b9a8ff'; ctx.shadowBlur = 18;
        ctx.beginPath(); bolt.forEach(function (pt, i) { if (i) ctx.lineTo(pt[0], pt[1]); else ctx.moveTo(pt[0], pt[1]); }); ctx.stroke(); ctx.shadowBlur = 0;
      }
      // flash out
      var fo = ease((t - (DUR - 0.3)) / 0.3);
      if (fo > 0) { ctx.fillStyle = 'rgba(255,248,241,' + fo + ')'; ctx.fillRect(0, 0, W, H); }
      // fade in over the intro
      cv.style.opacity = Math.min(1, t / 0.25);
    }

    var t0 = null, stopped = false, raf;
    function loop(now) {
      if (stopped) return;
      if (t0 == null) t0 = now;
      var t = (now - t0) / 1000;
      frame(Math.min(t, DUR));
      if (t < DUR) raf = requestAnimationFrame(loop); else { stopped = true; if (opts.done) opts.done(); }
    }
    if (opts.manual) return { frame: frame, canvas: cv };
    raf = requestAnimationFrame(loop);
    return { stop: function () { stopped = true; cancelAnimationFrame(raf); }, canvas: cv };
  }
  window.Tornado = tornado;
})();
