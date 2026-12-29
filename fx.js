// Game effects: confetti, fireworks, emoji rain, shake, flashes, floating points, synth sounds, vibration.
(function () {
  'use strict';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cv, ctx, parts = [], raf = 0;
  var COLORS = ['#ff7a59', '#ffb347', '#2fb67c', '#4c7cf3', '#e85dc6', '#ffd23f', '#7b61ff'];

  function canvas() {
    if (cv) return;
    cv = document.createElement('canvas'); cv.className = 'fxcv';
    document.body.appendChild(cv); ctx = cv.getContext('2d');
    size(); window.addEventListener('resize', size);
  }
  function size() { var d = Math.min(2, window.devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
  function loop() {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(function (p) { return p.life > 0 && p.y < innerHeight + 40; });
    parts.forEach(function (p) {
      p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
      var a = Math.min(1, p.life / 30);
      ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      if (p.emoji) { ctx.font = p.s + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(p.emoji, 0, 0); }
      else if (p.dot) { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(0, 0, p.s, 0, 6.283); ctx.fill(); }
      else { ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2 * (0.6 + 0.4 * Math.abs(Math.sin(p.rot * 3)))); }
      ctx.restore();
    });
    if (parts.length) raf = requestAnimationFrame(loop); else { raf = 0; ctx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  function add(p) { canvas(); parts.push(p); if (!raf) raf = requestAnimationFrame(loop); }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function confetti(n, x, y) {
    if (reduce) return;
    x = x == null ? innerWidth / 2 : x; y = y == null ? innerHeight * 0.3 : y;
    for (var i = 0; i < n; i++) {
      var a = rnd(-Math.PI, 0), v = rnd(6, 15);
      add({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 3, g: 0.32, drag: 0.985, rot: rnd(0, 6), vr: rnd(-0.3, 0.3), s: rnd(7, 13), c: COLORS[i % COLORS.length], life: rnd(90, 150) });
    }
  }
  function cannons(n) { // two side cannons
    if (reduce) return;
    [0, 1].forEach(function (side) {
      for (var i = 0; i < n; i++) {
        var a = side ? rnd(-2.6, -2.0) : rnd(-1.1, -0.5), v = rnd(12, 22);
        add({ x: side ? innerWidth + 5 : -5, y: innerHeight * 0.85, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0.35, drag: 0.983, rot: rnd(0, 6), vr: rnd(-0.3, 0.3), s: rnd(7, 13), c: COLORS[i % COLORS.length], life: rnd(110, 170) });
      }
    });
  }
  function firework(x, y) {
    var c = COLORS[Math.floor(Math.random() * COLORS.length)];
    for (var i = 0; i < 46; i++) {
      var a = i / 46 * 6.283, v = rnd(3, 7);
      add({ dot: 1, x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0.06, drag: 0.97, rot: 0, vr: 0, s: rnd(2, 3.5), c: i % 3 ? c : '#fff6c2', life: rnd(50, 80) });
    }
  }
  function fireworks(k) {
    if (reduce) return;
    for (var i = 0; i < k; i++) setTimeout(function () { firework(rnd(60, innerWidth - 60), rnd(90, innerHeight * 0.45)); tone([[rnd(500, 900), 0.12, 'triangle', 0.05]]); }, i * 280);
  }
  function rain(emojis, n, opts) {
    if (reduce) return;
    opts = opts || {};
    for (var i = 0; i < n; i++) {
      add({ emoji: emojis[i % emojis.length], x: rnd(10, innerWidth - 10), y: rnd(-200, -20), vx: rnd(-1, 1), vy: rnd(2, 5), g: opts.g || 0.08, drag: 0.995, rot: rnd(-0.4, 0.4), vr: rnd(-0.04, 0.04), s: rnd(26, 40), life: 260 });
    }
  }
  function burstEmoji(e, n, x, y) {
    if (reduce) return;
    x = x == null ? innerWidth / 2 : x; y = y == null ? innerHeight * 0.3 : y;
    for (var i = 0; i < n; i++) { var a = rnd(-3.0, -0.1), v = rnd(4, 10); add({ emoji: e, x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 0.3, drag: 0.98, rot: rnd(-0.5, 0.5), vr: rnd(-0.1, 0.1), s: rnd(22, 36), life: 110 }); }
  }

  // ---- DOM effects ----
  function shake(el) { el = el || document.getElementById('app'); if (!el || reduce) return; el.classList.remove('fx-shake'); void el.offsetWidth; el.classList.add('fx-shake'); }
  function flash(kind) {
    var d = document.createElement('div'); d.className = 'fx-flash ' + kind; document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 700);
  }
  function floatText(t, cls) {
    var d = document.createElement('div'); d.className = 'fx-float ' + (cls || ''); d.textContent = t; document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 1500);
  }
  function banner(html, cls) {
    var d = document.createElement('div'); d.className = 'fx-banner ' + (cls || ''); d.innerHTML = html; document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 1900);
  }

  // ---- sound (synthesized, no files) ----
  var AC = null;
  function muted() { try { return localStorage.getItem('kn_mute') === '1'; } catch (e) { return false; } }
  function setMuted(m) { try { localStorage.setItem('kn_mute', m ? '1' : '0'); } catch (e) { } }
  function ac() {
    if (AC) return AC;
    var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
    AC = new C(); return AC;
  }
  function tone(seq) { // [[freq, dur, type, vol, slideTo]] played one after another
    if (muted()) return; var a = ac(); if (!a) return;
    if (a.state === 'suspended') a.resume();
    var t = a.currentTime + 0.01;
    seq.forEach(function (s) {
      var o = a.createOscillator(), g = a.createGain();
      o.type = s[2] || 'sine'; o.frequency.setValueAtTime(s[0], t);
      if (s[4]) o.frequency.exponentialRampToValueAtTime(s[4], t + s[1]);
      var v = s[3] == null ? 0.18 : s[3];
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + s[1]);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + s[1] + 0.02);
      if (!s[5]) t += s[1] * 0.85;
    });
  }
  var SND = {
    right: function () { tone([[523, 0.12, 'triangle'], [659, 0.12, 'triangle'], [784, 0.12, 'triangle'], [1047, 0.35, 'triangle']]); },
    half: function () { tone([[523, 0.12, 'triangle'], [659, 0.25, 'triangle']]); },
    wrong: function () { tone([[392, 0.22, 'sawtooth', 0.08], [370, 0.22, 'sawtooth', 0.08], [349, 0.22, 'sawtooth', 0.08], [330, 0.6, 'sawtooth', 0.08, 220]]); },
    streak: function () { tone([[784, 0.08, 'square', 0.07], [988, 0.08, 'square', 0.07], [1175, 0.08, 'square', 0.07], [1568, 0.3, 'square', 0.07]]); },
    win: function () { tone([[523, 0.15, 'triangle'], [523, 0.1, 'triangle'], [523, 0.1, 'triangle'], [698, 0.5, 'triangle'], [880, 0.2, 'triangle'], [784, 0.15, 'triangle'], [1047, 0.6, 'triangle']]); },
    whoosh: function () { tone([[220, 0.35, 'sine', 0.06, 880]]); },
    tick: function () { tone([[880, 0.06, 'square', 0.05]]); },
    go: function () { tone([[1320, 0.25, 'square', 0.06]]); },
    pop: function () { tone([[660, 0.07, 'sine', 0.12, 990]]); }
  };
  function buzz(ms) { if (navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { } }

  // ---- high level ----
  var RIGHT_EMO = ['🎉', '⭐', '🥳', '💥', '🙌', '🤩'];
  var WRONG_EMO = ['🙈', '😅', '🤦', '🫣', '😬'];
  function right(pts, streak, half) {
    if (half) { SND.half(); confetti(40); floatText('+' + pts, 'ok'); return; }
    SND.right(); confetti(110); floatText('+' + pts, 'ok'); buzz(30);
    burstEmoji(RIGHT_EMO[Math.floor(Math.random() * RIGHT_EMO.length)], 6);
    if (streak >= 3) setTimeout(function () {
      SND.streak(); banner('🔥 ' + streak + ' ברצף!' + (streak >= 5 ? ' בלתי ניתנ/ת לעצירה' : ''), 'hot'); cannons(50);
    }, 450);
  }
  function wrong() {
    SND.wrong(); shake(); flash('bad'); buzz([60, 40, 90]);
    burstEmoji(WRONG_EMO[Math.floor(Math.random() * WRONG_EMO.length)], 5);
  }
  function finish(ratio) {
    if (ratio >= 0.7) { SND.win(); cannons(90); fireworks(6); rain(['🏆', '⭐', '🎉'], 18); }
    else if (ratio >= 0.4) { SND.half(); confetti(90); rain(['👏', '🙂'], 10); }
    else { SND.pop(); rain(['💪', '🙃'], 10); }
  }
  window.FX = { tone: tone, confetti: confetti, cannons: cannons, fireworks: fireworks, rain: rain, burstEmoji: burstEmoji, shake: shake, flash: flash, floatText: floatText, banner: banner, snd: SND, buzz: buzz, muted: muted, setMuted: setMuted, right: right, wrong: wrong, finish: finish, unlock: function () { var a = ac(); if (a && a.state === 'suspended') a.resume(); } };
})();
