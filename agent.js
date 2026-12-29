/* The secret agent: everyone gets a secret mission for the family dinner, and at the end they guess each other's.
   Missions, code names and faces come from the encrypted bundle (B.agent).
   One evening is a log of small events, shared through the same backend as the scores (rows with m = 'agent'),
   so any number of phones can take part and one phone can serve several people. */
window.Agent = function (X) {
  'use strict';
  var B = X.B, D = B.agent, esc = X.esc, nm = X.nm, FX = X.FX;
  var M = {}; D.ms.forEach(function (m) { M[m[0]] = { id: m[0], lv: m[1], pic: m[2], t: m[3], to: m[4] }; });
  var view = 'hub', who = null, E = null, G = null, F = null, sel = null, setup = false, open = false, foldOpen = false, busy = false, sig = '', timer = 0, hideT = 0;
  var PTS = { done: 20, tried: 5, guess: 5, stealth: 10 };

  // ---------- the evening ----------
  function evening() { var d = new Date(Date.now() - 5 * 36e5); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); } // a dinner that ends after midnight is still the same evening
  function level(p) { var pl = X.player(p); return !pl || !pl.kid ? 'a' : parseFloat(pl.age) >= 7 ? 'b' : 'k'; }
  function plays(p) { var pl = X.player(p); return !!pl && !pl.noplay; }
  function rows() { // shared rows first: when two phones opened the evening together, everyone follows the one that arrived first
    var seen = {}, out = [];
    X.remote().concat(X.load('agent', [])).forEach(function (r) {
      if (seen[r.id]) return; seen[r.id] = 1;
      try { var x = typeof r.shared === 'string' ? JSON.parse(r.shared.replace(/^'/, '')) : r.shared; if (x && x.t && x.e) { x.id = r.id; out.push(x); } } catch (e) { }
    });
    return out;
  }
  function read() {
    var day = evening(), all = rows(), last = null;
    all.forEach(function (x) { if (x.t === 'open' && x.e.split('.')[0] === day && (!last || +x.e.split('.')[1] > +last.e.split('.')[1])) last = x; });
    if (!last) return (E = null);
    var e = { id: last.e, day: day, at: last.at, by: last.by, who: last.who.slice(), m: {}, seen: {}, swap: {}, done: {}, guess: {}, act: null, end: null };
    Object.keys(last.m).forEach(function (p) { e.m[p] = last.m[p]; });
    all.filter(function (x) { return x.e === e.id; }).sort(function (a, b) { return a.at - b.at; }).forEach(function (x) {
      if (x.t === 'add' && e.who.indexOf(x.p) < 0) { e.who.push(x.p); if (x.m) e.m[x.p] = x.m; }
      else if (x.t === 'seen') e.seen[x.p] = 1;
      else if (x.t === 'swap') e.swap[x.p] = 1;
      else if (x.t === 'done') e.done[x.p] = x.v;
      else if (x.t === 'guess') e.guess[x.p] = x.g;
      else if (x.t === 'gstart') e.act = x.act;
      else if (x.t === 'end') e.end = x;
    });
    return (E = e);
  }
  function put(t, x, key) { // key: only one such event can exist in an evening (the first one wins)
    x.t = t; x.at = Date.now(); x.e = x.e || E.id;
    var r = { id: 'ag-' + x.e + '-' + t + (x.p ? '-' + x.p : '') + (key ? '' : '-' + x.at), p: X.me() || '', g: 'agent', pts: 0, max: 0, m: 'agent', d: evening(), shared: JSON.stringify(x) };
    var keep = X.load('agent', []).filter(function (o) { return (o.id || '').slice(3, 13) >= evening(); }); // older evenings live in the shared log
    keep.push(r); X.save('agent', keep); X.post('score', r); read();
  }
  function phase() { return !E ? 'none' : E.end ? 'end' : E.act ? 'guess' : 'play'; }
  function token(p) { var a = E.m[p]; return a && a[E.swap[p] ? 1 : 0]; }
  function mission(tok) { var s = String(tok).split('~'), m = M[s[0]] || { pic: '❓', t: 'משימה סודית', id: '' }; return { id: m.id, pic: m.pic, x: s[1] || null, t: m.t.replace('{x}', s[1] ? nm(s[1]) : '') }; }
  function targets(m, p, list) {
    return list.filter(function (q) {
      if (q === p) return false;
      if (Array.isArray(m.to)) return m.to.indexOf(q) >= 0;
      if (!plays(q)) return false; // a baby gets only missions written for a baby
      return m.to === '*' || (m.to === 'a') === (level(q) === 'a');
    });
  }
  function pool(lv) { return D.ms.map(function (m) { return M[m[0]]; }).filter(function (m) { return m.lv === lv || (lv === 'b' && ['k3', 'k5', 'k6', 'k13', 'k18', 'k19', 'k22', 'k27'].indexOf(m.id) >= 0); }); }
  function deal(people, list, taken) { // two missions each (the second one waits for a swap), no mission twice, targets spread out
    var used = taken || {}, load = {}, out = {}, past = {};
    rows().forEach(function (x) { if (x.m && (x.t === 'open' || x.t === 'add') && x.at > Date.now() - 45 * 864e5) (x.t === 'open' ? Object.keys(x.m) : [x.p]).forEach(function (p) { [].concat(x.t === 'open' ? x.m[p] : x.m).forEach(function (k) { past[p + k.split('~')[0]] = 1; }); }); });
    [0, 1].forEach(function (round) {
      X.shuffle(people.filter(plays)).forEach(function (p) {
        var c = X.shuffle(pool(level(p))).filter(function (m) { return m.to == null || targets(m, p, list).length; });
        var m = c.filter(function (m) { return !used[m.id] && !past[p + m.id]; })[0] || c.filter(function (m) { return !used[m.id]; })[0] || c[0];
        used[m.id] = 1;
        var x = m.to == null ? null : X.shuffle(targets(m, p, list)).sort(function (a, b) { return (load[a] || 0) - (load[b] || 0); })[0];
        if (x && !round) load[x] = (load[x] || 0) + 1;
        (out[p] = out[p] || [])[round] = m.id + (x ? '~' + x : '');
      });
    });
    return out;
  }
  function code(p) { var c = X.shuffle(D.codes, X.rng('code' + E.id)); return c[Math.max(0, E.who.indexOf(p)) % c.length]; }
  // Who guesses about whom: a ring, so every agent gets about the same number of guessers.
  function suspects(p) {
    var a = X.shuffle(E.act, X.rng('ring' + E.id)), i = a.indexOf(p), n = Math.min(a.length - 1, { a: 6, b: 4, k: 3 }[level(p)]), out = [];
    for (var k = 1; k <= n; k++) out.push(a[(i + k) % a.length]);
    return out;
  }
  function options(agent, guesser) { // the same decoys for everyone, so people can argue about them
    var r = X.rng('opt' + E.id + agent), real = token(agent), rm = mission(real), live = {};
    E.act.forEach(function (p) { live[token(p).split('~')[0]] = 1; });
    var dec = X.shuffle(pool(level(agent)), r).filter(function (m) { return !live[m.id] && (m.to == null || targets(m, agent, E.who).length); }).slice(0, 3).map(function (m, i) {
      var c = m.to == null ? [] : targets(m, agent, E.who);
      return m.id + (m.to == null ? '' : '~' + (i === 0 && c.indexOf(rm.x) >= 0 ? rm.x : c[Math.floor(r() * c.length)]));
    });
    return X.shuffle([real].concat(dec.slice(0, { a: 3, b: 2, k: 1 }[level(guesser)])), r);
  }
  function results() {
    var res = {}, pts = {};
    E.act.forEach(function (p) {
      var g = E.act.filter(function (q) { return E.guess[q] && E.guess[q][p] != null; }), ok = g.filter(function (q) { return E.guess[q][p] === token(p); });
      res[p] = { k: token(p), done: E.done[p] ? 1 : 0, by: ok, n: g.length, st: E.done[p] && g.length >= 2 && ok.length <= Math.floor(g.length / 3) ? 1 : 0 };
    });
    E.act.forEach(function (p) {
      pts[p] = (res[p].done || level(p) !== 'a' ? PTS.done : PTS.tried) + (res[p].st ? PTS.stealth : 0) + PTS.guess * E.act.filter(function (q) { return res[q].by.indexOf(p) >= 0; }).length;
    });
    return { res: res, pts: pts };
  }

  // ---------- pieces ----------
  function face(p, cls) { return D.faces[p] ? '<span class="ag-face ' + (cls || '') + '"><img data-mid="' + D.faces[p] + '" alt=""></span>' : '<span class="ag-face ' + (cls || '') + '" style="background:' + X.col(p) + '">' + esc(nm(p).charAt(0)) + '</span>'; }
  function picture(m, cls) { // the mission as a picture sentence, for those who don't read yet
    var parts = window.Intl && Intl.Segmenter ? Array.from(new Intl.Segmenter('he', { granularity: 'grapheme' }).segment(m.pic), function (s) { return s.segment; }) : Array.from(m.pic);
    return '<div class="ag-pic ' + (cls || '') + '" aria-hidden="true">' + parts.map(function (c) { return c === '@' ? (m.x ? face(m.x) : '') : '<i>' + c + '</i>'; }).join('') + '</div>';
  }
  function say(t, vol) { X.speak(t.replace(/["“”׳]/g, ''), vol); }
  function dayName() { var d = new Date((E ? E.day : evening()) + 'T12:00:00').getDay(); return d === 5 ? 'ארוחת שישי' : 'יום ' + ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', '', 'שבת'][d]; }
  function btn(cmd, t, cls) { return '<button class="btn ' + (cls || '') + '" data-act="ag" data-v="' + cmd + '">' + t + '</button>'; }
  function twice(el, t) { // a second tap confirms
    if (el.classList.contains('sure')) return true;
    var old = el.innerHTML; el.classList.add('sure'); el.innerHTML = t;
    setTimeout(function () { if (el.isConnected) { el.classList.remove('sure'); el.innerHTML = old; } }, 4000);
    return false;
  }
  function draw(html, cls) { clearTimeout(hideT); X.render('<div class="ag ' + (cls || '') + '">' + X.top(view === 'hub' ? 'games' : 'agent', X.meChip()) + html + '</div>'); }
  function mine() { // the people this phone probably serves: whoever is playing on it, and the small kids of the household
    var a = X.active().slice(), me = a[0];
    if (me && !X.isKid(me)) B.households.forEach(function (h) { if (h.members.indexOf(me) >= 0) h.members.forEach(function (p) { if (X.isKid(p) && a.indexOf(p) < 0) a.push(p); }); });
    return a.filter(function (p) { return E.who.indexOf(p) >= 0 && plays(p); });
  }

  // ---------- main screen ----------
  function hub(keep) {
    var y = window.scrollY; view = 'hub'; read(); var ph = phase(); sig = stamp();
    if (ph === 'none' || setup) drawSetup(); else if (ph === 'play') drawPlay(); else if (ph === 'guess') drawGuess(); else drawEnd();
    if (keep) window.scrollTo(0, y);
    watch();
  }
  function title(sub) { return '<div class="ag-head"><div class="ag-spy">🕵️</div><div><h2>מבצע ' + dayName() + '</h2><p>' + sub + '</p></div></div>'; }
  function drawSetup() {
    if (!sel) sel = B.players.map(function (p) { return p.id; });
    var n = sel.filter(plays).length;
    draw('<div class="ag-head"><div class="ag-spy">🕵️</div><div><h2>הסוכן הסודי</h2><p>לכל אחד משימה סודית לארוחה</p></div></div>' +
      '<div class="ag-steps"><div><b>✉️</b>פותחים מעטפה, בסוד</div><div><b>🤫</b>מבצעים בלי להיתפס</div><div><b>🔎</b>בסוף מנחשים מה הייתה המשימה של כל אחד</div></div>' +
      '<h3>מי בארוחה היום?</h3><div class="ag-grid">' + B.players.map(function (p) { var on = sel.indexOf(p.id) >= 0; return '<button class="ag-who' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-act="ag" data-v="tog:' + p.id + '">' + face(p.id) + '<span>' + esc(nm(p.id)) + '</span>' + (p.noplay ? '<small>משתתף בלי משימה</small>' : '') + '</button>'; }).join('') + '</div>' +
      '<button class="btn" data-act="ag" data-v="start"' + (n < 3 || busy ? ' disabled' : '') + '>' + (busy ? 'מחלקים משימות…' : '✉️ לחלק ' + n + ' משימות') + '</button>' +
      (n < 3 ? '<p class="ag-note">צריך לפחות שלושה סוכנים</p>' : '<p class="ag-note">מספיק שאחד לוחץ. כל השאר נכנסים למשחק מהטלפון שלהם, והמעטפה כבר מחכה.</p>') +
      (setup ? btn('nosetup', 'בעצם לא, חזרה לערב הנוכחי', 'sec') : ''));
  }
  function envBtn(p, big) {
    var s = E.seen[p], self = p === X.me();
    return '<button class="ag-env' + (big ? ' big' : '') + (s ? ' opened' : '') + '" data-act="ag" data-v="env:' + p + '"><span class="flap"></span>' + face(p, 'seal') + '<span class="nm">' + (big && self ? 'המעטפה שלך' : esc(nm(p))) + '</span><span class="st">' + (s ? (big ? 'נפתחה. אפשר להציץ שוב' : 'נפתחה ✔') : big ? 'סגורה. לפתוח בסוד' : 'סגורה') + '</span></button>';
  }
  function drawPlay() {
    var my = mine(), rest = E.who.filter(function (p) { return plays(p) && my.indexOf(p) < 0; }), all = E.who.filter(plays);
    var done = all.filter(function (p) { return E.done[p]; }).length, op = all.filter(function (p) { return E.seen[p]; }).length, me = X.me();
    var out = B.players.filter(function (p) { return E.who.indexOf(p.id) < 0; }).map(function (p) { return p.id; });
    draw(title(op + ' מתוך ' + all.length + ' מעטפות נפתחו') +
      (me && E.who.indexOf(me) < 0 ? btn('add:' + me, '✋ גם אני בארוחה, רוצה משימה') : '') +
      (my.length ? envBtn(my[0], true) + (my.length > 1 ? '<div class="ag-envs">' + my.slice(1).map(function (p) { return envBtn(p); }).join('') + '</div>' : '') : '') +
      (done ? '<div class="ag-tick">😏 ' + (done === 1 ? 'משימה אחת כבר בוצעה' : done + ' משימות כבר בוצעו') + '. מישהו שם לב?</div>' : '') +
      '<details class="ag-more"' + (foldOpen ? ' open' : '') + '><summary>למי שאין טלפון ביד: מעטפות נוספות</summary><p class="ag-note">מעבירים את הטלפון, ורק מי שהמעטפה שלו מסתכל.</p><div class="ag-envs">' + rest.map(function (p) { return envBtn(p); }).join('') + '</div></details>' +
      '<details class="ag-more"' + (open ? ' open' : '') + '><summary>הזמנה, תוספות והתחלה מחדש</summary>' +
      (out.length ? '<p class="ag-note">מישהו הצטרף לארוחה?</p><div class="row">' + out.map(function (p) { return '<button class="chip" data-act="ag" data-v="add:' + p + '">➕ ' + esc(nm(p)) + '</button>'; }).join('') + '</div>' : '') +
      X.wa(['🕵️ *הסוכן הסודי* יצא לדרך!', 'המשימות של ' + dayName() + ' מחכות במעטפות.', '', 'נכנסים למשחק, בוחרים "הסוכן הסודי" ופותחים מעטפה. לא מראים לאף אחד 🤫']) +
      btn('again', '🔄 לבטל ולחלק משימות מחדש', 'sec') + '</details>' +
      btn('gstart', '🔎 סוף הארוחה, מתחילים לנחש', 'sec'));
  }
  function drawGuess() {
    var my = mine().filter(function (p) { return E.act.indexOf(p) >= 0; }), order = my.concat(E.act.filter(function (p) { return my.indexOf(p) < 0; }));
    var left = E.act.filter(function (p) { return !E.guess[p]; });
    draw(title('מי עשה מה? הגיע הזמן לנחש') +
      '<div class="ag-list">' + order.map(function (p) {
        var g = !!E.guess[p];
        return '<button data-act="ag" data-v="guess:' + p + '"' + (g ? ' disabled' : '') + '>' + face(p) + '<b>' + esc(nm(p)) + '</b><span>' + (g ? '✅ סיום' : '🔎 לנחש') + '</span></button>';
      }).join('') + '</div>' +
      (left.length ? '<p class="ag-note">' + (left.length === 1 ? 'מחכים לסוכן אחד.' : 'מחכים ל-' + left.length + ' סוכנים.') + ' אפשר לנחש מכל טלפון, וגם להעביר טלפון אחד בין כולם.</p>' : '<p class="ag-note">כולם ניחשו. שמים טלפון אחד באמצע השולחן ומתחילים.</p>') +
      btn('end', '🥁 לחשיפה הגדולה', left.length ? 'sec' : 'ag-pulse'));
  }
  function drawEnd() {
    draw(title('כל המשימות על השולחן') + btn('fin', '🥁 לחשיפה הגדולה', 'ag-pulse') + table() + shareEnd() + btn('again', '🔄 עוד סבב של משימות', 'sec'));
  }
  function ranking() { return Object.keys(E.end.pts).sort(function (a, b) { return E.end.pts[b] - E.end.pts[a]; }); }
  function place(p) { var pts = E.end.pts; return Object.keys(pts).filter(function (q) { return pts[q] > pts[p]; }).length; } // equal points share a place
  function table() {
    return '<div class="ag-paper"><h3>תוצאות המבצע</h3>' + ranking().map(function (p) { var i = place(p), r = E.end.res[p]; return '<div class="ag-row"><b>' + (['🥇', '🥈', '🥉'][i] || i + 1) + '</b>' + face(p) + '<span>' + esc(nm(p)) + '<small>' + (r.done ? 'המשימה בוצעה' : 'ניסיון יפה') + (r.st ? ', בלי להיחשף 🥷' : '') + '</small></span><b>' + E.end.pts[p] + '</b></div>'; }).join('') + '</div>';
  }
  function shareEnd() {
    var r = ranking();
    return X.wa(['🕵️ *הסוכן הסודי*, מבצע ' + dayName(), ''].concat(r.map(function (p) { var i = place(p); return (['🥇', '🥈', '🥉'][i] || (i + 1) + '.') + ' ' + nm(p) + ': ' + E.end.pts[p] + ' נקודות'; }), ['', '*המשימות שנחשפו:*'], r.map(function (p) { return (E.end.res[p].done ? '✅ ' : '🙈 ') + nm(p) + ': ' + mission(E.end.res[p].k).t; })));
  }

  // ---------- fingerprint gate: only the right person looks ----------
  function gate(p, next) {
    who = p; var self = p === X.me() && X.active().length === 1, small = level(p) === 'k';
    draw('<div class="ag-gate">' + face(p, 'xl') + '<h2>' + (self ? 'זיהוי סוכן' : 'הטלפון עובר ל' + esc(nm(p))) + '</h2><p>' + (next === 'card' ? 'סוד! המסך הזה רק בשביל ' + esc(nm(p)) + ' 🤫' : 'מנחשים לבד, בלי להציץ 🤫') + '</p>' +
      '<button class="ag-finger" data-act="ag" data-v="scan:' + next + '" aria-label="זיהוי אצבע"><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M50 14c-20 0-34 15-34 34 0 10 1 18 4 26M50 26c-13 0-22 10-22 23 0 13 2 22 7 32M50 38c-6 0-10 5-10 11 0 15 3 25 9 36M50 49c1 14 4 23 10 33M50 38c6 0 10 5 10 11 0 11 2 19 7 27M50 26c13 0 22 10 22 23 0 8 1 14 4 20M50 14c20 0 34 15 34 34 0 5 0 8 1 12"/></svg><i></i></button>' +
      '<p class="ag-note">' + (small ? 'שמים אצבע 👆' : 'נוגעים כדי להזדהות') + '</p></div>');
    if (small) say(nm(p) + ', שימו אצבע על העיגול');
  }
  function scan(el, next) {
    if (el.classList.contains('scan')) return;
    el.classList.add('scan'); if (FX) { FX.unlock(); FX.tone([[330, 0.18, 'sine', 0.06, 660], [440, 0.18, 'sine', 0.06, 880], [880, 0.12, 'triangle', 0.1], [1175, 0.25, 'triangle', 0.1]]); }
    if (navigator.vibrate) try { navigator.vibrate([20, 60, 20, 60, 40]); } catch (e) { }
    var p = who; setTimeout(function () { if (!el.isConnected || who !== p) return; if (next === 'card') card(true); else startGuess(p); }, 1050);
  }
  function card(first) {
    var p = who, lv = level(p), m = mission(token(p)), kid = lv !== 'a';
    if (!E.seen[p]) put('seen', { p: p }, true);
    var on = !!E.done[p];
    draw('<div class="ag-open' + (first ? ' anim' : '') + '"><div class="ag-card' + (lv === 'k' ? ' small' : '') + '"><div class="ag-stamp">סודי ביותר</div><div class="ag-code">שם קוד<b>' + esc(code(p)) + '</b></div>' +
      picture(m, kid ? 'xl' : '') + '<div class="ag-text">' + esc(m.t) + '</div>' + (on ? '<div class="ag-stamp ok">בוצע!</div>' : '') + '</div></div>' +
      (kid ? btn('whisper', '👂 להקשיב למשימה בשקט') + '<p class="ag-note">מנמיכים קצת, ומצמידים את הטלפון לאוזן. צריך עזרה? מותר לבחור מבוגר אחד שיהיה שותף לסוד.</p>' : '') +
      (phase() === 'play' ? btn(on ? 'undone' : 'done', on ? 'רגע, עוד לא ביצעתי' : '✅ ביצעתי!', on ? 'sec' : 'ag-ok') : '') +
      btn('hide', '🙈 הבנתי, להסתיר') +
      (phase() === 'play' && !E.swap[p] && !on ? btn('swap', '🔄 להחליף משימה (פעם אחת)', 'ghost') : ''), 'in-env');
    if (first && FX) setTimeout(function () { FX.snd.whoosh(); }, 150);
    clearTimeout(hideT); hideT = setTimeout(function () { if (view === 'env' && X.here()) back(); }, 60000); // a phone left on the table hides the secret
  }
  function back() { who = null; clearTimeout(hideT); X.back(); }

  // ---------- guessing ----------
  function startGuess(p) {
    if (!E.act || E.act.indexOf(p) < 0 || E.guess[p]) return back();
    G = { p: p, list: suspects(p), i: E.done[p] == null || !E.done[p] ? -1 : 0, g: {} }; askGuess();
  }
  function askGuess(quiet) {
    var p = G.p, lv = level(p), kid = lv !== 'a', h;
    if (G.i < 0) {
      var m = mission(token(p));
      h = '<div class="ag-q"><h2>המשימה שלך</h2><div class="ag-paper mid">' + picture(m, kid ? 'xl' : '') + '<div class="ag-text">' + esc(m.t) + '</div></div><h2>הצליח לך?</h2></div><div class="opts2">' +
        '<button class="ag-opt" data-act="ag" data-v="did:1"><i>✅</i>כן!</button><button class="ag-opt" data-act="ag" data-v="did:0"><i>🙈</i>לא הפעם</button></div>';
      if (lv === 'k' && !quiet) say('הצליחה לך המשימה הסודית? כן, או לא');
    } else {
      var a = G.list[G.i], o = options(a, p);
      h = '<div class="ag-prog">' + G.list.map(function (x, i) { return '<i class="' + (i < G.i ? 'on' : i === G.i ? 'now' : '') + '"></i>'; }).join('') + '</div><div class="ag-q">' + face(a, 'xl') + '<h2>מה הייתה המשימה של ' + esc(nm(a)) + '?</h2></div>' +
        (kid ? btn('read', '🔊 להקריא', 'sec') : '') +
        o.map(function (k) { var m = mission(k); return '<button class="ag-opt line' + (lv === 'k' ? ' small' : '') + '" data-act="ag" data-v="pick:' + k + '">' + picture(m) + '<span>' + esc(m.t) + '</span></button>'; }).join('') +
        (G.i > 0 ? btn('prev', 'לניחוש הקודם', 'ghost') : '');
      if (lv === 'k' && !quiet) readGuess();
    }
    draw(h, 'in-guess');
  }
  function readGuess() { var a = G.list[G.i]; say('מה הייתה המשימה של ' + nm(a) + '? ' + options(a, G.p).map(function (k) { return mission(k).t; }).join('. או: ') + '?'); }
  function pick(k) {
    G.g[G.list[G.i]] = k; G.i++; if (FX) FX.snd.pop();
    if (G.i < G.list.length) return askGuess();
    var p = G.p; put('guess', { p: p, g: G.g }); G = null;
    if (X.isKid(p)) say('כל הכבוד ' + nm(p) + '! סיימת לנחש');
    if (FX) FX.confetti(50);
    X.toast('הניחושים של ' + nm(p) + ' נשמרו'); back();
  }

  // ---------- the big reveal ----------
  function fin() {
    view = 'fin'; if (!F || F.e !== E.id) F = { e: E.id, i: 0, up: false };
    var list = X.shuffle(Object.keys(E.end.res), X.rng('fin' + E.id));
    if (F.i >= list.length) {
      var w = ranking()[0], tied = ranking().filter(function (p) { return E.end.pts[p] === E.end.pts[w]; });
      draw('<div class="ag-q"><div class="ag-tied">' + tied.map(function (p) { return face(p, 'xl'); }).join('') + '</div><h2>👑 ' + (tied.length > 1 ? 'אלופי הערב: ' : 'במקום הראשון: ') + esc(tied.map(nm).join(', ')) + '</h2></div>' + table() + shareEnd() + '<button class="btn sec" data-go="board">🏆 לוח התוצאות</button>');
      if (!F.party) { F.party = 1; if (FX) { FX.snd.win(); FX.cannons(70); FX.fireworks(3); } }
      return;
    }
    var p = list[F.i], r = E.end.res[p], m = mission(r.k);
    draw('<div class="ag-prog">' + list.map(function (x, i) { return '<i class="' + (i < F.i ? 'on' : i === F.i ? 'now' : '') + '"></i>'; }).join('') + '</div><div class="ag-q">' + face(p, 'xl') + '<h2>' + esc(nm(p)) + '</h2><p>שם קוד: ' + esc(code(p)) + '</p></div>' +
      (F.up ? '<div class="ag-paper mid ag-drop">' + picture(m, 'xl') + '<div class="ag-text">' + esc(m.t) + '</div><div class="ag-stamp ' + (r.done ? 'ok' : 'no') + '">' + (r.done ? 'בוצע!' : 'כמעט') + '</div></div>' +
        '<div class="ag-by">' + (r.by.length ? '<b>🔎 מי עלה על זה:</b><div class="row">' + r.by.map(function (q) { return '<span class="chip">' + face(q) + esc(nm(q)) + '</span>'; }).join('') + '</div>' : r.n ? '<b>🥷 אף אחד לא גילה!</b>' : '<b>אף אחד לא ניחש הפעם</b>') + (r.st ? '<p>10 נקודות בונוס על התגנבות מושלמת</p>' : '') + '</div>' +
        btn('fnext', F.i + 1 < list.length ? 'לסוכן הבא ←' : 'למי הכתר? 👑')
        : '<div class="ag-env big shut"><span class="flap"></span><span class="ag-face seal">?</span><span class="nm">מה הייתה המשימה?</span></div>' + btn('fup', '🥁 לפתוח את המעטפה', 'ag-pulse')));
  }
  function reveal() {
    F.up = true; fin();
    var list = X.shuffle(Object.keys(E.end.res), X.rng('fin' + E.id)), p = list[F.i], r = E.end.res[p];
    if (FX) { if (r.done) { FX.snd.right(); FX.confetti(r.st ? 120 : 60); if (r.st) FX.burstEmoji('🥷', 10); } else FX.snd.half(); }
    say('המשימה של ' + nm(p) + ' הייתה ' + mission(r.k).t);
  }

  // ---------- several phones ----------
  function stamp() { return E ? [E.id, E.who.length, Object.keys(E.seen), Object.keys(E.done).map(function (p) { return p + E.done[p]; }), Object.keys(E.guess), !!E.act, !!E.end].join('|') : 'none'; }
  function watch() {
    if (timer) return;
    timer = setInterval(function () {
      if (!X.here()) { clearInterval(timer); timer = 0; return; }
      if (document.hidden || view !== 'hub' || busy) return;
      X.sync().then(function () { if (!X.here() || view !== 'hub' || busy || document.querySelector('.ag .sure')) return; read(); if (stamp() !== sig) { if (E) setup = setup && phase() !== 'none'; hub(true); } });
    }, 8000);
  }
  function fresh(cb) { busy = true; Promise.race([X.sync(), new Promise(function (ok) { setTimeout(ok, 9000); })]).then(function () { busy = false; read(); cb(); }); }
  document.addEventListener('visibilitychange', function () { if (document.hidden && X.here() && view === 'env' && document.querySelector('.ag-open')) gate(who, 'card'); });
  document.addEventListener('toggle', function (e) { if (e.target.classList && e.target.classList.contains('ag-more')) { if (e.target.querySelector('.wa')) open = e.target.open; else foldOpen = e.target.open; } }, true);

  function start() {
    var list = sel.slice(), was = E && E.id; drawBusy();
    fresh(function () {
      if (E && E.id !== was) { setup = false; X.toast('מישהו כבר חילק משימות, המעטפות מוכנות'); return X.here() && hub(); }
      var n = E ? +E.id.split('.')[1] + 1 : 1, id = evening() + '.' + n;
      put('open', { e: id, by: X.me() || '', who: list, m: deal(list, list) }, true);
      setup = false; sel = null; F = null;
      if (FX) { FX.snd.win(); FX.burstEmoji('✉️', 16); }
      if (X.here()) hub();
    });
  }
  function drawBusy() { busy = true; drawSetup(); }
  function finish(el) {
    var left = E.act.filter(function (p) { return !E.guess[p]; });
    if (left.length && !twice(el, 'עוד לא ניחשו: ' + esc(left.map(nm).join(', ')) + '. לחשוף בכל זאת?')) return;
    el.disabled = true; el.textContent = 'אוספים את הניחושים…';
    fresh(function () {
      if (!E.end) {
        var r = results(); put('end', { pts: r.pts, res: r.res }, true);
        if (E.end) X.scores(Object.keys(r.pts).map(function (p) { return { id: p + '-' + E.at + '-ag', p: p, g: 'agent', pts: r.pts[p], max: 60, m: E.day.slice(0, 7), d: E.day, shared: 0 }; }));
      }
      if (X.here() && view === 'hub') X.enter(fin);
    });
  }

  function act(v, el) {
    var i = v.indexOf(':'), c = i < 0 ? v : v.slice(0, i), a = i < 0 ? '' : v.slice(i + 1);
    if (busy) return;
    if (c === 'tog') { var k = sel.indexOf(a), y = window.scrollY; if (k >= 0) sel.splice(k, 1); else sel.push(a); drawSetup(); window.scrollTo(0, y); }
    else if (c === 'start') start();
    else if (c === 'nosetup') { setup = false; hub(); }
    else if (c === 'again') { if (E.end || twice(el, 'כל המשימות הנוכחיות יתבטלו. בטוח?')) { setup = true; sel = E.who.slice(); hub(); } }
    else if (c === 'add') { put('add', { p: a, m: plays(a) ? deal([a], E.who.concat(a), E.who.reduce(function (o, p) { (E.m[p] || []).forEach(function (t) { o[t.split('~')[0]] = 1; }); return o; }, {}))[a] : null }, true); X.toast(plays(a) ? 'יש מעטפה חדשה ל' + nm(a) : nm(a) + ' בארוחה'); hub(true); }
    else if (c === 'env') { view = 'env'; gate(a, 'card'); }
    else if (c === 'guess') { view = 'guess'; gate(a, 'guess'); }
    else if (c === 'scan') scan(el, a);
    else if (c === 'whisper') say(mission(token(who)).t, 0.35);
    else if (c === 'done') { put('done', { p: who, v: 1 }); card(); if (FX) { FX.snd.right(); FX.confetti(70); } }
    else if (c === 'undone') { put('done', { p: who, v: 0 }); card(); }
    else if (c === 'swap') { if (twice(el, 'להחליף? אין דרך חזרה')) { put('swap', { p: who }, true); card(true); } }
    else if (c === 'hide') back();
    else if (c === 'gstart') {
      var on = E.who.filter(function (p) { return plays(p) && E.seen[p]; });
      if (on.length < 3) return X.toast('צריך לפחות שלוש מעטפות פתוחות כדי לנחש');
      var off = E.who.filter(function (p) { return plays(p) && !E.seen[p]; });
      if (!twice(el, off.length ? 'לא פתחו מעטפה ולא ישתתפו: ' + esc(off.map(nm).join(', ')) + '. להתחיל?' : 'כולם סיימו לאכול? להתחיל')) return;
      el.disabled = true;
      fresh(function () { if (!E.act) put('gstart', { act: E.who.filter(function (p) { return plays(p) && E.seen[p]; }) }, true); if (X.here()) hub(); });
    }
    else if (c === 'did') { if (+a !== (E.done[G.p] ? 1 : 0) || E.done[G.p] == null) put('done', { p: G.p, v: +a }); G.i = 0; askGuess(); }
    else if (c === 'pick') pick(a);
    else if (c === 'prev') { G.i--; askGuess(); }
    else if (c === 'read') readGuess();
    else if (c === 'end') finish(el);
    else if (c === 'fin') { F = null; fin(); }
    else if (c === 'fup') reveal();
    else if (c === 'fnext') { F.i++; F.up = false; fin(); }
  }
  function show(v, p) { // opening the game, or coming back to one of its screens
    read();
    if (v === 'env' && E && phase() !== 'end' && p) { view = v; return gate(p, 'card'); }
    if (v === 'guess' && phase() === 'guess' && p && !E.guess[p]) { view = v; if (G && G.p === p) return askGuess(true); return gate(p, 'guess'); }
    if (v === 'fin' && phase() === 'end') return fin();
    hub(); X.sync().then(function () { if (X.here() && view === 'hub' && !busy && !document.querySelector('.ag .sure')) { read(); if (stamp() !== sig) hub(true); } });
  }
  return {
    show: show, act: act, view: function () { return view; }, who: function () { return who; },
    banner: function () { // on the home and games screens while an evening is on
      read(); var ph = phase(); if (ph !== 'play' && ph !== 'guess') return '';
      var me = X.me(), t = ph === 'guess' ? 'הגיע הזמן לנחש מה עשה כל סוכן' : me && E.m[me] && !E.seen[me] ? 'יש לך מעטפה סגורה' : 'המבצע יצא לדרך';
      return '<button class="ag-ban" data-act="play" data-v="agent"><span>🕵️</span><b>הסוכן הסודי<small>' + t + '</small></b><i>←</i></button>';
    }
  };
};
