/* כיף נס - המשחק! — family quiz built from the family chat.
   All content is encrypted (AES-GCM). The key only travels in the secret link (#k=...). */
(function () {
  'use strict';
  var $app = document.getElementById('app');
  var B = null;           // decrypted bundle
  var KEY = null;         // CryptoKey
  var S = {};             // ui state
  var LS = window.localStorage;
  var mediaCache = {};
  var POINTS = 10;

  // ---------- utils ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function b64u(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function load(k, d) { try { var v = LS.getItem('kn_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }
  function save(k, v) { try { LS.setItem('kn_' + k, JSON.stringify(v)); } catch (e) { } }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function month() { return today().slice(0, 7); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function weekId() { var d = new Date(); var day = (d.getDay() + 1) % 7; d.setDate(d.getDate() - day); return 'w' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()); } // week starts Saturday night/after Friday dinner
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = hash(seed); return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function shuffle(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function fmtD(d) { var p = d.split('-'); return (+p[2]) + '.' + (+p[1]) + '.' + p[0]; }
  function nm(id) { return (B.names && B.names[id]) || id; }
  function col(id) { return (B.colors && B.colors[id]) || '#999'; }
  function toast(t) { var el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el); setTimeout(function () { el.remove(); }, 2600); }
  function num(n) { return Number(n).toLocaleString('en-US'); }
  var MONTHS = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];

  // ---------- crypto ----------
  function getKeyStr() {
    var m = /[#&]k=([A-Za-z0-9_-]+)/.exec(location.hash);
    if (m) { save('key', m[1]); return m[1]; }
    return load('key', null);
  }
  function decrypt(buf) {
    var u = new Uint8Array(buf);
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, KEY, u.slice(12));
  }
  function gunzip(buf) {
    var ds = new DecompressionStream('gzip');
    return new Response(new Blob([buf]).stream().pipeThrough(ds)).arrayBuffer();
  }
  function fetchEnc(path) {
    return fetch(path, { cache: 'force-cache' }).then(function (r) { if (!r.ok) throw new Error('net ' + r.status); return r.arrayBuffer(); }).then(decrypt);
  }
  function mediaUrl(id, poster) {
    var k = id + (poster ? 'p' : '');
    if (!mediaCache[k]) {
      var type = poster ? 'image/jpeg' : (B.media[id] === 'vid' ? 'video/mp4' : 'image/jpeg');
      mediaCache[k] = fetchEnc('m/' + k + '.bin').then(function (b) { return URL.createObjectURL(new Blob([b], { type: type })); });
    }
    return mediaCache[k];
  }
  function fillMedia(root) {
    (root || document).querySelectorAll('[data-mid]').forEach(function (el) {
      var id = el.getAttribute('data-mid'), poster = el.hasAttribute('data-poster');
      mediaUrl(id, poster).then(function (u) {
        el.src = u;
        if (el.tagName === 'VIDEO') {
          mediaUrl(id, true).then(function (p) { el.poster = p; }).catch(function () { });
        }
      }).catch(function () { el.alt = 'לא נטען'; });
    });
  }

  // ---------- backend (Google Apps Script) ----------
  var REMOTE = { scores: [], questions: [], agent: [], ok: false };
  function isAgent(x) { return !!x && x.m === 'agent'; } // events of the secret agent game travel as score rows with m = 'agent', which the leaderboard ignores
  function apiOn() { return !!(B && B.api); }
  function syncRemote() {
    if (!apiOn()) return Promise.resolve();
    return fetch(B.api + '?k=' + encodeURIComponent(B.apiKey) + '&a=all', { redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.scores) { var sc = j.scores.map(function (x) { return { id: String(x.id), p: String(x.p), g: String(x.g), pts: +x.pts || 0, max: +x.max || 0, m: String(x.m), d: String(x.d), shared: +x.shared || 0 }; }).filter(function (x) { return /^\d{4}-\d{2}$/.test(x.m) && S && B.names && B.names[x.p]; }); REMOTE = { scores: sc, agent: j.scores.filter(isAgent), questions: (j.questions || []).filter(function (q) { return q && q.id && q.q; }), ok: true }; flushOutbox(); } })
      .catch(function () { });
  }
  function post(a, d) {
    var box = load('outbox', []); box.push({ a: a, d: d }); save('outbox', box);
    return flushOutbox();
  }
  var flushing = false;
  function flushOutbox() {
    if (!apiOn() || flushing) return Promise.resolve();
    var box = load('outbox', []); if (!box.length) return Promise.resolve();
    flushing = true;
    var item = box[0];
    return fetch(B.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ k: B.apiKey, a: item.a, d: item.d }), redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (j) { flushing = false; if (j && j.ok) { var b = load('outbox', []); b.shift(); save('outbox', b); if (item.a === 'score') REMOTE[isAgent(item.d) ? 'agent' : 'scores'].push(item.d); if (item.a === 'question') REMOTE.questions.push(item.d); return flushOutbox(); } })
      .catch(function () { flushing = false; });
  }
  function wasReset(s) { // per-player reset: drop scores created before the cutoff time (from the bundle)
    var cut = B.resetBefore && B.resetBefore[s.p]; if (!cut) return false;
    var t = +String(s.id).split('-')[1]; return !t || t < cut;
  }
  function allScores() {
    var local = load('scores', []).filter(function (s) { return !wasReset(s); });
    if (!REMOTE.ok) return local;
    var seen = {}; var out = [];
    REMOTE.scores.concat(local).forEach(function (s) { var id = s.id; if (seen[id] || wasReset(s)) return; seen[id] = 1; out.push(s); });
    return out;
  }
  function familyQuestions() {
    var local = load('myq', []);
    var arr = REMOTE.ok ? REMOTE.questions.concat(local) : local;
    var seen = {}, out = [];
    arr.forEach(function (q) { if (!q || seen[q.id]) return; seen[q.id] = 1; try { var o = typeof q.opts === 'string' ? JSON.parse(q.opts) : q.opts; out.push({ id: q.id, g: 'family', lvl: q.kid === true || q.kid === 'TRUE' || q.kid === 'true' ? 'b' : 'a', q: q.q, opts: o, ok: +q.ok, hint: q.hint || 'אין רמז לשאלה הזאת 🙂', reveal: q.reveal || '', by: q.by, about: [] }); } catch (e) { } });
    return out;
  }

  // ---------- players ----------
  function player(id) { for (var i = 0; i < B.players.length; i++) if (B.players[i].id === id) return B.players[i]; return null; }
  function isKid(id) { var p = player(id); return !!(p && p.kid); }
  function current() { return load('me', null); }

  // ---------- games ----------
  // added: the day the game went live. It carries a "חדש" label for NEW_DAYS days; set it on every new game.
  var NEW_DAYS = 14;
  var GAMES = [
    { id: 'daily', ic: '☀️', t: 'השאלות של היום', d: 'סבב חדש כל יום, מכל הסוגים', kid: true },
    { id: 'escape', ic: '🗝️', t: 'חדר בריחה', d: 'שלושה חדרים, חמש חידות בכל אחד ודלת אחת לפתוח', kid: true, added: '2026-12-29' },
    { id: 'agent', ic: '🕵️', t: 'הסוכן הסודי', d: 'משימה סודית לכל אחד בארוחה, ובסוף מנחשים', kid: true, added: '2026-12-29' },
    { id: 'timeline', ic: '🕰️', t: 'ציר הזמן', d: 'ממקמים תמונות והודעות על ציר הזמן', kid: true },
    { id: 'who', ic: '💬', t: 'מי כתב את זה?', d: 'ציטוטים אמיתיים מהצ\'אט' },
    { id: 'tf', ic: '🤪', t: 'אמת או שטות', d: 'זה באמת קרה, או שהמשחק המציא?', kid: true, added: '2026-12-28' },
    { id: 'puzzle', ic: '🧩', t: 'פאזל', d: 'מרכיבים תמונה מהקבוצה. מספר החלקים לפי הגיל', kid: true, added: '2026-12-28' },
    { id: 'pics', ic: '📸', t: 'תמונות וסרטונים', d: 'מי בתמונה, מי שלח ומתי זה צולם', kid: true },
    { id: 'fun', ic: '😂', t: 'מצחיקים, טיולים וסלטים', d: 'הרגעים הכי משעשעים של המשפחה' },
    { id: 'bday', ic: '🎂', t: 'ימי הולדת', d: 'של מי, ומתי חוגגים', kid: true },
    { id: 'count', ic: '🔢', t: 'כמה?', d: 'מנחשים מספרים מהצ\'אט' },
    { id: 'family', ic: '✍️', t: 'השאלות של המשפחה', d: 'שאלות שבני המשפחה הוסיפו', kid: true },
    { id: 'weekly', ic: '🏆', t: 'האתגר השבועי', d: 'אותן שאלות לכולם. המנצח מוכרז בארוחת שישי', kid: true }
  ];
  function isNew(g) { if (!g.added) return false; var days = (Date.now() - new Date(g.added + 'T00:00:00')) / 864e5; return days >= 0 && days < NEW_DAYS; }
  function gameById(id) { for (var i = 0; i < GAMES.length; i++) if (GAMES[i].id === id) return GAMES[i]; }

  function poolFor(game, kid) {
    var Q = B.q;
    var lv = function (q) { return kid ? (q.lvl === 'k' || q.lvl === 'b') : (q.lvl === 'a' || q.lvl === 'b'); };
    var byG = function (gs) { return Q.filter(function (q) { return gs.indexOf(q.g) >= 0 && lv(q); }); };
    if (game === 'who') return byG(['who']);
    if (game === 'pics') return byG(['photo', 'media', 'kid', 'tag']).filter(function (q) { return q.img || q.vid; });
    if (game === 'tf') return byG(['tf']);
    if (game === 'fun') return byG(['fun', 'trip']);
    if (game === 'bday') return byG(['bday']);
    if (game === 'count') return byG(['count']);
    if (game === 'family') return familyQuestions().filter(lv);
    // daily / weekly: everything (the weekly challenge stays without tag and tf questions, so a running week doesn't change)
    if (game === 'weekly') Q = Q.filter(function (q) { return q.g !== 'tag' && q.g !== 'tf'; });
    return Q.filter(lv).concat(familyQuestions().filter(lv));
  }
  // ---------- tagged photos (B.tags = {media id: [people in it]}) ----------
  function inPhoto(q, p) { var t = B.tags && q.img && B.tags[q.img]; return !!t && t.indexOf(p) >= 0; }
  function undated(id) { return (B.undated || []).indexOf(id) >= 0; } // an older photo that was shared again later
  function photosOf(p) { // oldest first
    if (!S.photoMsg) { S.photoMsg = {}; B.msgs.forEach(function (m, i) { var id = m[4] && B.fileIds[m[4]]; if (id) S.photoMsg[id] = i; }); }
    return Object.keys(B.tags || {}).filter(function (id) { return B.tags[id].indexOf(p) >= 0 && S.photoMsg[id] != null; })
      .map(function (id) { return { id: id, i: S.photoMsg[id], d: B.msgs[S.photoMsg[id]][0] }; })
      .sort(function (a, b) { return a.d < b.d ? -1 : 1; });
  }
  function strip(list) { return '<div class="strip">' + list.map(function (x) { return '<button data-act="peek" data-v="' + x.i + '"><img data-mid="' + x.id + '" alt=""><span>' + (undated(x.id) ? 'נוסטלגיה' : x.d.slice(0, 4)) + '</span></button>'; }).join('') + '</div>'; }
  function hello(p) { // personal opening: a few of the player's photos, different ones every day
    var list = photosOf(p); if (!list.length) return '';
    var pick = shuffle(list, rng(today() + p)).slice(0, 6).sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    return '<div class="card hello"><h3>היי ' + esc(nm(p)) + '! 👋</h3>' + strip(pick) + '</div>';
  }
  function album(p) { var list = photosOf(p); return list.length ? '<div class="card"><h3>📷 לאורך השנים</h3>' + strip(list) + '<div class="mut small">לחיצה על תמונה פותחת את השיחה שלה בצ\'אט</div></div>' : ''; }
  function seen() { return load('seen', {}); }
  function markSeen(pid, qid) { var s = seen(); (s[pid] = s[pid] || {})[qid] = 1; save('seen', s); }

  function pickRound(game, pids, n) {
    var kid = pids.every(isKid) ? true : (pids.some(isKid) && pids.length === 1);
    var anyKid = pids.some(isKid);
    var pool = poolFor(game, kid);
    if (anyKid && !kid) { pool = pool.concat(poolFor(game, true)); }
    var seed = game === 'weekly' ? weekId() : (today() + '|' + game + '|' + pids.join(','));
    var r = rng(seed);
    var sn = seen();
    var fresh = pool.filter(function (q) { return !pids.some(function (p) { return sn[p] && sn[p][q.id]; }); });
    if (game === 'weekly') fresh = pool; // same for everyone
    if (fresh.length < n) fresh = pool;
    // weighting: funny & personal first, by game mix for daily
    var scored = fresh.map(function (q) {
      var w = (q.w || 1) + (q.fun ? 2 : 0);
      pids.forEach(function (p) { if (q.about && q.about.indexOf(p) >= 0) w += 2; if (game !== 'weekly' && inPhoto(q, p)) w += 3; });
      return { q: q, k: r() * w };
    }).sort(function (a, b) { return b.k - a.k; }).map(function (x) { return x.q; });
    var out = [];
    if (game === 'daily' || game === 'weekly') {
      var used = {};
      var order = kid ? ['kid', 'photo', 'tag', 'tf', 'bday', 'kid', 'family', 'photo', 'kid', 'bday', 'photo', 'kid'] : ['who', 'photo', 'fun', 'tag', 'tf', 'media', 'when', 'who', 'trip', 'count', 'bday', 'fun', 'family'];
      order.forEach(function (g) {
        if (out.length >= n) return;
        for (var i = 0; i < scored.length; i++) { var q = scored[i]; if (!used[q.id] && q.g === g) { used[q.id] = 1; out.push(q); return; } }
      });
      for (var i = 0; i < scored.length && out.length < n; i++) if (!used[scored[i].id]) { used[scored[i].id] = 1; out.push(scored[i]); }
      // personal "which line did YOU write" question for adults
      if (!kid && pids.length === 1 && n >= 3 && game === 'daily') {
        var sq = selfQuote(pids[0], r); if (sq) out[Math.min(2, out.length - 1)] = sq;
      }
    } else if (game === 'tf') out = pickTf(scored, n);
    else {
      var shown = {}; // the same photo can have several questions: one per round is enough
      var once = scored.filter(function (q) { var m = q.img || q.vid; if (!m) return true; if (shown[m]) return false; shown[m] = 1; return true; });
      out = (once.length < n ? scored : once).slice(0, n);
    }
    return shuffle(out, r).map(function (q) { return prepare(q, pids, r); });
  }
  function pickTf(list, n) { // no picture twice in a round, and never all-true or all-nonsense
    var pics = {}, out = [], rest = [];
    list.forEach(function (q) { if (out.length < n && !(q.img && pics[q.img])) { out.push(q); if (q.img) pics[q.img] = 1; } else rest.push(q); });
    if (out.length >= 3 && out.every(function (q) { return q.ok === out[0].ok; })) {
      var alt = rest.filter(function (q) { return q.ok !== out[0].ok && !(q.img && pics[q.img]); })[0];
      if (alt) out[out.length - 1] = alt;
    }
    return out;
  }
  function selfQuote(pid, r) {
    var mine = B.q.filter(function (q) { return q.g === 'who' && q.about[0] === pid; });
    var other = B.q.filter(function (q) { return q.g === 'who' && q.about[0] !== pid; });
    if (mine.length < 1 || other.length < 3) return null;
    var m = mine[Math.floor(r() * mine.length)];
    var os = shuffle(other, r).slice(0, 3);
    var arr = shuffle([m].concat(os), r);
    return { id: 'self-' + m.id, g: 'self', lvl: 'a', q: 'איזה מהמשפטים האלה כתבת את/ה?', opts: arr.map(function (x) { return x.quote.length > 90 ? x.quote.slice(0, 88) + '…' : x.quote; }), ok: arr.indexOf(m), hint: m.hint, ctx: m.ctx, about: [pid], fun: true };
  }
  function prepare(q, pids, r) {
    q = JSON.parse(JSON.stringify(q));
    var who = pids.length === 1 ? pids[0] : null;
    if (q.selfq && who && q.about && q.about[0] === who) q.q = q.selfq;
    if (q.g === 'photo' && q.lvl === 'a' && who && inPhoto(q, who) && !undated(q.img)) q.q = 'באיזו שנה צולמת כאן?';
    if (q.kidq === 'born') {
      var p = player(who || pids[0]);
      var born = p && p.born;
      if (born) {
        q.opts = ['לפני שנולדתי 👶', 'אחרי שנולדתי 🧒'];
        q.ok = q.date < born ? 0 : 1;
        if (!who) q.q = q.q.replace('לפני שנולדת', 'לפני שנולד/ה ' + nm(pids[0])).replace('שנולדת', 'ש' + nm(pids[0]) + ' נולד/ה');
      } else {
        var y = +q.date.slice(0, 4);
        var ys = [y - 1, y, y + 1].filter(function (v) { return v <= new Date().getFullYear(); });
        q.opts = ys.map(String); q.ok = ys.indexOf(y);
      }
    }
    return q;
  }

  // ---------- speech ----------
  function heVoice() { var v = window.speechSynthesis ? speechSynthesis.getVoices() : []; for (var i = 0; i < v.length; i++) if (/^he|iw/i.test(v[i].lang)) return v[i]; return null; }
  function speak(t, vol) {
    if (!window.speechSynthesis) { toast('אין הקראה בדפדפן הזה'); return; }
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(t); u.lang = 'he-IL'; u.rate = 0.95; if (vol) u.volume = vol; var v = heVoice(); if (v) u.voice = v;
    speechSynthesis.speak(u);
    if (!v && !S.voiceWarned) setTimeout(function () { S.voiceWarned = true; if (!heVoice()) toast('אם לא שומעים: צריך להתקין קול עברי בהגדרות הטלפון'); }, 1500);
  }
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = function () { };

  // ---------- render helpers ----------
  function render(html) { $app.innerHTML = html; window.scrollTo(0, 0); fillMedia($app); renderNav(); }
  // Bottom menu, on every screen and also in the middle of a round. While a round is on hold it carries a button back to it.
  var TABS = [['home', '🏠', 'בית'], ['games', '🎮', 'משחקים'], ['board', '🏆', 'תוצאות'], ['stats', '📊', 'במספרים'], ['add', '✍️', 'הוספה']];
  var TAB_OF = { home: 'home', games: 'games', board: 'board', stats: 'stats', person: 'stats', kidp: 'stats', add: 'add', agent: 'games' }; // other screens keep the tab they were opened from
  var $nav = null;
  function renderNav() {
    if (S.E && S.screen !== 'esc') S.E.hide();
    document.body.classList.toggle('ag-on', S.screen === 'agent');
    if (!$nav) { $nav = document.createElement('nav'); $nav.className = 'nav'; $nav.setAttribute('aria-label', 'תפריט ראשי'); document.body.appendChild($nav); }
    var inGame = !!GAME[S.screen], L = inGame ? null : S.live;
    S.tab = inGame ? 'games' : TAB_OF[S.screen] || S.tab || 'home';
    document.body.classList.toggle('paused', !!L);
    $nav.innerHTML = (L ? '<button class="nav-back" data-go="round">▶️ חזרה למשחק: ' + gameById(L.g).t + (L.pids.join() !== activePids().join() ? ' (' + esc(L.pids.map(nm).join(' + ')) + ')' : '') + '</button>' : '') +
      '<div class="nav-tabs">' + TABS.map(function (t) { return '<button data-go="' + t[0] + '"' + (t[0] === S.tab ? ' class="on" aria-current="page"' : '') + '><span>' + t[1] + '</span>' + t[2] + '</button>'; }).join('') + '</div>';
  }
  function top(backTo, right) { return '<div class="top">' + (backTo ? '<button class="back" data-act="back" data-v="' + backTo + '">→ חזרה</button>' : '<span></span>') + (right || '') + '</div>'; }
  function meChip() { var me = current(); var t = S.shared && S.shared.length > 1 ? S.shared.map(nm).join(' + ') : (me ? nm(me) : 'מי משחק?'); return '<button class="chip" data-go="players">👤 ' + esc(t) + '</button>'; }
  function mediaTag(q, cls) {
    if (q.img) return '<div class="mediawrap"><img class="media ' + (cls || '') + '" data-mid="' + q.img + '" alt=""></div>';
    if (q.vid) return '<div class="mediawrap"><video class="media" data-mid="' + q.vid + '" controls playsinline preload="metadata"></video></div>';
    return '';
  }
  function chatCtx(i, extra, mark) {
    if (i == null || !B.msgs[i]) return '';
    var a = Math.max(0, i - 3), b = Math.min(B.msgs.length - 1, i + 3 + (extra || 0));
    var h = '<div class="chat"><h4>💬 מהצ\'אט · ' + fmtD(B.msgs[i][0]) + '</h4>';
    var lastD = B.msgs[i][0];
    for (var k = a; k <= b; k++) {
      var m = B.msgs[k];
      if (m[0] !== lastD) { h += '<div class="mut small" style="text-align:center">' + fmtD(m[0]) + '</div>'; lastD = m[0]; }
      var media = m[4] ? (B.media[B.fileIds[m[4]]] ? (B.media[B.fileIds[m[4]]] === 'vid' ? '<video class="media" style="max-height:220px;margin-top:4px" data-mid="' + B.fileIds[m[4]] + '" controls playsinline preload="none"></video>' : '<img class="media" style="max-height:220px;margin-top:4px" data-mid="' + B.fileIds[m[4]] + '">') : '<div class="small mut">' + (/^VID/.test(m[4]) ? '🎬 סרטון' : /^PTT|AUD/.test(m[4]) ? '🎤 הודעה קולית' : '📷 תמונה') + '</div>') : '';
      h += '<div class="bub' + (k === i && mark !== false ? ' hl' : '') + '"><div class="who" style="color:' + col(m[2]) + '">' + esc(nm(m[2])) + '<span class="tm">' + m[1] + '</span></div>' + esc(m[3]) + media + '</div>';
    }
    h += '</div>';
    if (b < B.msgs.length - 1 && (extra || 0) < 40) h += '<button class="btn ghost" data-act="more">⬇️ המשך השיחה</button>';
    return h;
  }

  // ---------- screens ----------
  function home() {
    S.screen = 'home';
    var me = current();
    var nextB = nextBirthday();
    render(
      '<div class="hero"><div class="big">🎉</div><h1>כיף נס</h1><p style="font-size:22px;font-weight:800">המשחק!</p><p class="small">' + num(B.stats.total) + ' הודעות · ' + num(B.stats.photos) + ' תמונות · ' + B.stats.years + ' שנים של משפחה</p></div>' +
      '<div class="row" style="justify-content:space-between;margin-bottom:6px">' + meChip() + '<span class="mut small">' + fmtD(today()) + '</span></div>' +
      agentBanner() + (nextB ? '<div class="card" style="padding:12px 14px">🎂 <b>' + esc(nextB.t) + '</b></div>' : '') +
      '<button class="btn" data-go="' + (me ? 'games' : 'players') + '">▶️ שחקו</button>' +
      '<button class="btn sec" data-go="board">🏆 לוח התוצאות</button>' +
      '<button class="btn sec" data-go="stats">📊 הצ\'אט במספרים</button>' +
      '<button class="btn sec" data-go="add">✍️ הוספת שאלה</button>' +
      '<div class="row" style="justify-content:center;gap:10px;margin-top:4px"><button class="tool" data-act="intro">🎬 הפתיח</button><button class="tool" data-act="mute">' + (window.FX && FX.muted() ? '🔇 צלילים כבויים' : '🔊 צלילים פועלים') + '</button></div>' +
      (!apiOn() ? '<div class="banner">גרסת בדיקה: התוצאות נשמרות כרגע רק בטלפון הזה. הלוח המשפחתי יתחבר בקרוב.</div>' : '')
    );
  }
  // ---------- intro (shown once per visit) ----------
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function introBatch(k) { // next k photo+text pairs not shown yet on this phone; starts over when all were seen
    var all = (B.intro || []).filter(function (x) { return x[3]; });
    var seen = load('introSeen', []);
    var fresh = all.filter(function (x) { return seen.indexOf(x[3]) < 0; });
    if (fresh.length < k) { seen = []; fresh = all; }
    var pick = shuffle(fresh).slice(0, k);
    save('introSeen', seen.concat(pick.map(function (x) { return x[3]; })));
    return pick;
  }
  function intro() {
    var SLIDE = 4200;
    var floaters = '🎉 ❤️ 😂 🥗 ✈️ 🎂 📸 🤣 🌴 😍 🍕 🎈'.split(' ');
    var d = document.createElement('div'); d.className = 'intro';
    d.innerHTML = '<div class="in-bg">' + floaters.map(function (e, i) { return '<span style="left:' + (i * 8 + 3) + '%;animation-delay:' + (-i * 1.3) + 's;animation-duration:' + (9 + (i % 4) * 2) + 's">' + e + '</span>'; }).join('') + '</div>' +
      '<button class="in-skip">דלגו למשחק ⏭</button><div class="in-stage"></div>' +
      '<div class="in-title"><div class="in-ic">🎉</div><h1>' + 'כיף נס'.split('').map(function (ch, i) { return '<span style="animation-delay:' + (i * 0.08) + 's">' + (ch === ' ' ? '&nbsp;' : ch) + '</span>'; }).join('') + '</h1>' +
      '<div class="in-stamp">המשחק!</div><div class="in-cnt"><span data-to="' + B.stats.total + '">0</span> הודעות · <span data-to="' + B.stats.photos + '">0</span> תמונות · <span data-to="' + B.stats.years + '">0</span> שנים</div>' +
      '<button class="btn in-go">▶️ יאללה, משחקים!</button><button class="in-more">📸 עוד תמונות וזיכרונות</button></div>';
    document.body.appendChild(d); navPush();
    S.introAbort = function () { closed = true; timers.forEach(clearTimeout); d.remove(); S.introAbort = null; };
    var stage = d.querySelector('.in-stage'), title = d.querySelector('.in-title'), timers = [], closed = false, slides = [], counted = false;
    function close() { // chat-message whirlpool for ~3 s, then fade straight into the games menu
      if (closed) return; closed = true; timers.forEach(clearTimeout);
      if (window.FX) { FX.unlock(); FX.snd.whoosh(); setTimeout(function () { FX.snd.whoosh(); }, 1200); }
      var pool = (B.msgs || []).filter(function (m) { return !m[4] && m[3].length >= 6 && m[3].length <= 34 && /[א-ת]/.test(m[3]) && !/http|<|\n/.test(m[3]); });
      var items = []; for (var i = 0; i < 28; i++) { var m = pool[Math.floor(Math.random() * pool.length)]; if (m) items.push({ name: nm(m[2]), color: col(m[2]), text: m[3] }); }
      d.classList.add('whirl');
      var done = false;
      function finishIntro() { if (done || !d.isConnected) return; done = true; S.introAbort = null; if (current()) go('games'); else go('players'); d.classList.add('out'); setTimeout(function () { d.remove(); }, 500); }
      if (window.Tornado) Tornado(d, items, { duration: 3, seed: Math.floor(Math.random() * 1e6) + 1, done: finishIntro });
      else finishIntro();
      return;
    }
    function showTitle() {
      timers.forEach(clearTimeout); timers = [];
      slides.forEach(function (s) { s.classList.remove('on'); s.classList.add('gone'); });
      title.classList.remove('on'); void title.offsetWidth; title.classList.add('on');
      if (window.FX) { FX.snd.win(); FX.cannons(70); timers.push(setTimeout(function () { FX.fireworks(3); }, 600)); }
      if (counted) return; counted = true;
      d.querySelectorAll('[data-to]').forEach(function (el) {
        var to = +el.getAttribute('data-to'), t0 = performance.now();
        (function tick(now) { var k = Math.min(1, (now - t0) / 1400); el.textContent = num(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1 && !closed) requestAnimationFrame(tick); })(t0);
      });
    }
    function play(k) {
      title.classList.remove('on');
      var qs = introBatch(k);
      stage.innerHTML = qs.map(function (q, i) {
        return '<div class="in-slide' + (i % 2 ? ' alt' : '') + '"><div class="in-photo"><img data-mid="' + q[3] + '" alt=""></div>' +
          '<div class="in-bub"><b style="color:' + col(q[1]) + '">' + esc(nm(q[1])) + '</b><span>' + esc(q[2]) + '</span><i>' + fmtD(q[0]) + '</i></div></div>';
      }).join('');
      fillMedia(stage);
      slides = Array.prototype.slice.call(stage.querySelectorAll('.in-slide'));
      slides.forEach(function (s, i) {
        timers.push(setTimeout(function () { if (i) slides[i - 1].classList.add('gone'); s.classList.add('on'); if (window.FX) FX.snd.pop(); }, 300 + i * SLIDE));
      });
      timers.push(setTimeout(showTitle, 300 + slides.length * SLIDE));
    }
    d.querySelector('.in-skip').addEventListener('click', function (e) { e.stopPropagation(); close(); });
    d.querySelector('.in-go').addEventListener('click', function (e) { e.stopPropagation(); close(); });
    d.querySelector('.in-more').addEventListener('click', function (e) { e.stopPropagation(); if (window.FX) FX.unlock(); play(5); });
    play(4);
  }
  function maybeIntro() {
    try { if (sessionStorage.getItem('kn_intro')) return; sessionStorage.setItem('kn_intro', '1'); } catch (e) { }
    intro();
  }
  function nextBirthday() {
    var t = new Date(); t.setHours(0, 0, 0, 0); var best = null;
    Object.keys(B.bday).forEach(function (p) {
      var b = B.bday[p]; var d = new Date(t.getFullYear(), b[0] - 1, b[1]); if (d < t) d.setFullYear(t.getFullYear() + 1);
      var days = Math.round((d - t) / 864e5); if (!best || days < best.days) best = { p: p, days: days, b: b };
    });
    if (!best || best.days > 30) return null;
    var who = nm(best.p);
    return { t: best.days === 0 ? 'היום יום ההולדת של ' + who + '! מזל טוב 🥳' : best.days === 1 ? 'מחר יום ההולדת של ' + who + '!' : 'עוד ' + best.days + ' ימים יום ההולדת של ' + who + ' (' + best.b[1] + '.' + best.b[0] + ')' };
  }

  function players() {
    S.screen = 'players';
    var mode = S.pmode || 'solo';
    var me = current();
    var h = top('home') + '<h2>מי משחק?</h2>' +
      '<div class="tabs"><button class="' + (mode === 'solo' ? 'on' : '') + '" data-act="pmode" data-v="solo">שחקן אחד</button><button class="' + (mode === 'shared' ? 'on' : '') + '" data-act="pmode" data-v="shared">משחק משותף</button></div>' +
      (mode === 'solo'
        ? '<div class="explain"><b>👤 שחקן אחד</b> בוחרים את השם שלכם ומשחקים לבד מהטלפון שלכם. השאלות מותאמות לגיל שלכם, והניקוד נרשם על שמכם בלוח התוצאות המשפחתי. הטלפון יזכור אתכם לפעם הבאה.</div>'
        : '<div class="explain"><b>👨‍👩‍👧 משחק משותף</b> כמה בני משפחה מאותו בית משחקים יחד על טלפון אחד ומעבירים אותו מיד ליד. כל אחד מקבל בתורו שאלה משלו שמותאמת לגיל שלו, וכל אחד צובר ניקוד לעצמו. בסוף הסבב רואים מי ניצח, והתוצאות של כולם נרשמות בלוח.</div>');
    if (mode === 'solo') {
      B.households.forEach(function (hh) {
        h += '<div class="hh">' + esc(hh.name) + '</div>';
        hh.members.forEach(function (id) {
          var p = player(id); if (!p || p.noplay) return;
          h += '<button class="pl ' + (me === id && !(S.shared && S.shared.length > 1) ? 'on' : '') + '" data-act="pick" data-v="' + id + '"><span class="dot" style="background:' + col(id) + '"></span>' + esc(nm(id)) + (p.kid ? '<span class="age">' + p.age + '</span>' : '') + '</button>';
        });
      });
    } else {
      h += '<p class="mut">בוחרים בית, ואז מסמנים מי מצטרף לסבב.</p>';
      var sel = S.sharedSel || [];
      B.households.forEach(function (hh, i) {
        var ms = hh.members.filter(function (id) { var p = player(id); return p && !p.noplay; });
        if (ms.length < 2) return;
        var open = S.hh === i;
        h += '<button class="pl ' + (open ? 'on' : '') + '" data-act="hh" data-v="' + i + '">👨‍👩‍👧 ' + esc(hh.name) + '<span class="age">' + ms.map(nm).join(', ') + '</span></button>';
        if (open) {
          ms.forEach(function (id) {
            var on = sel.indexOf(id) >= 0;
            h += '<button class="pl ' + (on ? 'on' : '') + '" style="margin-inline-start:22px;width:calc(100% - 22px)" data-act="tog" data-v="' + id + '">' + (on ? '✅ ' : '⬜ ') + esc(nm(id)) + '</button>';
          });
        }
      });
      h += '<button class="btn" data-act="sharedgo" ' + (sel.length < 2 ? 'disabled' : '') + '>יאללה, משחקים יחד (' + sel.length + ')</button>';
    }
    render(h);
  }

  function games() {
    S.screen = 'games';
    var pids = activePids();
    var kid = pids.every(isKid);
    var len = S.len || load('len', 5);
    var h = top('home', meChip()) + agentBanner() + (pids.length === 1 ? hello(pids[0]) : '') + '<h2>מה משחקים?</h2>' +
      '<div class="row" style="margin-bottom:10px"><span class="mut">כמה שאלות:</span>' + [3, 5, 10].map(function (n) { return '<button class="chip ' + (len === n ? 'on' : '') + '" data-act="len" data-v="' + n + '">' + n + '</button>'; }).join('') + '</div>';
    var sc = allScores().filter(function (s) { return s.m === month(); });
    GAMES.forEach(function (g) {
      if (kid && !g.kid) return;
      if (g.id === 'family' && !poolFor('family', kid).length) return;
      var rk = rankIn(sc.filter(function (s) { return s.g === g.id; }), pids[0]);
      var playedToday = load('played', {})[today() + g.id + pids.join(',')];
      h += '<button class="game" data-act="play" data-v="' + g.id + '"><span class="ic">' + g.ic + '</span><span><b>' + g.t + (isNew(g) ? ' <em class="new-tag">חדש</em>' : '') + (playedToday ? ' ✔️' : '') + '</b><span>' + g.d + '</span></span>' + (rk ? '<span class="rk">מקום<br><b style="font-size:18px;color:var(--ink)">' + rk + '</b></span>' : '') + '</button>';
    });
    render(h);
  }
  function rankIn(scores, pid) {
    var t = {}; scores.forEach(function (s) { t[s.p] = (t[s.p] || 0) + (+s.pts); });
    var arr = Object.keys(t).sort(function (a, b) { return t[b] - t[a]; });
    var i = arr.indexOf(pid); return i >= 0 ? i + 1 : null;
  }
  function activePids() { return S.shared && S.shared.length > 1 ? S.shared : [current()]; }

  // ---------- quiz ----------
  function startGame(gid) {
    if (gid === 'escape') return startEscape();
    if (gid === 'agent') { if (window.FX) FX.unlock(); return agentShow('hub'); }
    roundSplash(gid, function () { startGame2(gid); });
  }
  function roundSplash(gid, cb) {
    S.screen = 'splash';
    var g = gameById(gid) || { ic: '🎲', t: '' };
    var pids = activePids();
    var d = document.createElement('div'); d.className = 'splash';
    d.innerHTML = '<div class="sp-ic">' + g.ic + '</div><div class="sp-t">' + esc(g.t) + '</div>' +
      '<div class="sp-who">' + pids.map(function (p) { return '<span class="dot" style="background:' + col(p) + '"></span>' + esc(nm(p)); }).join(' · ') + '</div><div class="sp-n" id="spn"></div>';
    document.body.appendChild(d);
    if (window.FX) { FX.unlock(); FX.snd.whoosh(); }
    var seq = ['3', '2', '1', 'יאללה!'], i = 0, done = false;
    function fin() { if (done || !d.isConnected) return; done = true; d.classList.add('out'); setTimeout(function () { d.remove(); }, 350); cb(); }
    d.addEventListener('click', fin);
    function stepN() {
      if (done) return;
      var el = document.getElementById('spn'); if (!el) return;
      el.textContent = seq[i]; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
      if (window.FX) { if (i < 3) FX.snd.tick(); else { FX.snd.go(); FX.confetti(60, innerWidth / 2, innerHeight * 0.55); } }
      i++; if (i < seq.length) setTimeout(stepN, 520); else setTimeout(fin, 520);
    }
    setTimeout(stepN, 650);
  }
  function startGame2(gid) {
    var pids = activePids(); var n = S.len || load('len', 5);
    if (gid === 'timeline') return startTimeline(pids, n);
    if (gid === 'puzzle') return startPuzzle(pids);
    var qs;
    if (pids.length > 1) {
      var per = pids.map(function (p) { return pickRound(gid, [p], n); });
      qs = []; for (var k = 0; k < n; k++) per.forEach(function (arr) { if (arr[k]) qs.push(arr[k]); });
      if (qs.length % pids.length) qs = qs.slice(0, qs.length - (qs.length % pids.length));
    } else qs = pickRound(gid, pids, n);
    if (!qs.length) { toast('אין עדיין שאלות כאן'); return; }
    S.live = { g: gid, pids: pids };
    S.R = { g: gid, pids: pids, qs: qs, i: 0, pts: {}, max: 0, hint: false, ans: null, more: 0, log: [] };
    pids.forEach(function (p) { S.R.pts[p] = 0; });
    question();
  }
  function question() {
    S.screen = 'q';
    var R = S.R, q = R.qs[R.i], p = R.pids[R.i % R.pids.length];
    var kid = isKid(p);
    var h = top('games', '<span class="mut">' + (R.i + 1) + ' / ' + R.qs.length + '</span>') +
      '<div class="prog"><i style="width:' + (100 * R.i / R.qs.length) + '%"></i></div>' +
      (R.pids.length > 1 ? '<div class="turn"><span class="dot" style="background:' + col(p) + '"></span>התור של ' + esc(nm(p)) + '</div>' : '') +
      '<div class="' + (kid ? 'kid' : '') + (q.g === 'tf' ? ' tfpic' : '') + '">' + mediaTag(q) +
      (q.g === 'tf' && q.quote ? '<div class="tfq"><div class="bub"><div class="who" style="color:' + col(q.by) + '">' + esc(nm(q.by)) + '</div>' + esc(q.quote) + '</div></div>' : q.quote ? '<div class="quote">"' + esc(q.quote) + '"</div>' : '') +
      '<div class="qtext">' + esc(q.q) + '</div>' +
      '<div class="tools"><button class="tool" data-act="speak">🔊 הקראה</button><button class="tool ' + (R.hint ? 'used' : '') + '" data-act="hint">💡 רמז (חצי נקודות)</button></div>' +
      (R.hint ? '<div class="hintbox">💡 ' + esc(q.hint) + '</div>' : '') +
      (q.g === 'tf' ? '<div class="opts2">' + q.opts.map(function (o, k) { return '<button class="opt ' + (k ? 'f' : 't') + '" data-act="ans" data-v="' + k + '"><span>' + (k ? '🤪' : '✅') + '</span>' + esc(o) + '</button>'; }).join('') + '</div>'
        : q.opts.map(function (o, k) { return '<button class="opt" data-act="ans" data-v="' + k + '">' + esc(o) + '</button>'; }).join('')) + '</div>';
    render(h);
    if (kid && !R.spoken) { R.spoken = true; setTimeout(function () { if (S.screen === 'q') speakQ(); }, 400); }
  }
  function speakQ() { var q = S.R.qs[S.R.i]; speak((q.quote ? q.quote + '. ' : '') + q.q + '. ' + q.opts.join(q.g === 'tf' ? ', או ' : '. ')); }
  function answer(k) {
    var R = S.R, q = R.qs[R.i], p = R.pids[R.i % R.pids.length];
    var right = k === q.ok; var pts = right ? (R.hint ? POINTS / 2 : POINTS) : 0;
    R.pts[p] += pts; R.max += POINTS; R.ans = k; R.more = 0;
    R.log.push({ p: p, q: q.id, ok: right });
    markSeen(p, q.id);
    R.streak = R.streak || {}; R.streak[p] = right ? (R.streak[p] || 0) + 1 : 0;
    reveal();
    if (window.FX) { if (right) FX.right(pts, R.streak[p], R.hint); else FX.wrong(); }
  }
  function reveal(quiet) {
    S.screen = 'reveal';
    var R = S.R, q = R.qs[R.i], p = R.pids[R.i % R.pids.length], k = R.ans, right = k === q.ok, kid = isKid(p);
    var em = right ? (R.hint ? '👍' : '🎉') : '🙈';
    var title = right ? (kid ? 'כל הכבוד ' + nm(p) + '!' : (R.hint ? 'נכון, עם רמז' : 'נכון!')) : (kid ? 'כמעט!' : 'לא הפעם');
    var tfq = q.g === 'tf' && (q.quote ? '<div class="tfq"><div class="bub"><div class="who" style="color:' + col(q.by) + '">' + esc(nm(q.by)) + '</div>' + esc(q.quote) + '</div></div>' : mediaTag(q) + '<div class="qtext">' + esc(q.q) + '</div>');
    var h = top('games', '<span class="mut">' + (R.i + 1) + ' / ' + R.qs.length + '</span>') +
      '<div class="res"><div class="em">' + em + '</div><h2>' + esc(title) + '</h2><div class="mut">' + (right ? '+' + (R.hint ? POINTS / 2 : POINTS) + ' נקודות' : 'התשובה: ' + esc(q.opts[q.ok])) + '</div></div>' +
      '<div class="' + (kid ? 'kid' : '') + (tfq ? ' tfpic' : '') + '">' + (tfq ? (q.quote && q.ok === 0 ? '' : tfq) : q.opts.map(function (o, j) { return '<div class="opt ' + (j === q.ok ? 'ok' : (j === k ? 'bad' : '')) + '">' + esc(o) + '</div>'; }).join('')) + '</div>' +
      (q.reveal ? '<div class="reveal">' + esc(q.reveal) + '</div>' : '') +
      (q.ctx != null ? chatCtx(q.ctx, R.more) : '') +
      '<button class="btn" data-act="next">' + (R.i + 1 < R.qs.length ? 'לשאלה הבאה ←' : 'לסיכום ←') + '</button>';
    render(h);
    if (kid && !quiet) speak(title + (right ? '' : '. התשובה: ' + q.opts[q.ok]) + (q.g === 'tf' ? '. ' + q.reveal : ''));
  }
  function next() {
    var R = S.R; R.i++; R.hint = false; R.ans = null; R.spoken = false;
    if (R.i < R.qs.length) return question();
    finish();
  }
  function resumeRound() { // back to the round exactly where it was left
    var L = S.live; if (!L) return go('games');
    if (L.g === 'timeline') return S.T.at === 'tlr' ? tlReveal(true) : timeline();
    if (L.g === 'escape') { S.screen = 'esc'; render(''); return S.E.show(); }
    if (L.g === 'puzzle') return S.P.at === 'pzr' ? pzReveal() : resumePuzzle();
    return S.R.ans == null ? question() : reveal(true);
  }
  function finish() {
    S.live = null;
    var R = S.R; var per = R.max / R.pids.length;
    var scores = load('scores', []);
    var played = load('played', {}); played[today() + R.g + R.pids.join(',')] = 1; save('played', played);
    R.pids.forEach(function (p) {
      var s = { id: p + '-' + Date.now() + '-' + Math.floor(Math.random() * 1e4), p: p, g: R.g, pts: R.pts[p], max: per, m: month(), d: today(), shared: R.pids.length > 1 ? 1 : 0 };
      scores.push(s); post('score', s);
    });
    save('scores', scores);
    S.screen = 'score';
    setTimeout(function () { if (window.FX) { var tot = 0; R.pids.forEach(function (p) { tot += R.pts[p]; }); FX.finish(R.max ? tot / R.max : 0); } }, 300);
    var sc = allScores().filter(function (s) { return s.m === month() && s.g === R.g; });
    var h = top('games') + '<div class="res"><div class="em">🏁</div><h2>סוף הסבב!</h2><div class="mut">' + esc(gameById(R.g).t) + '</div></div>';
    h += '<div class="card">' + R.pids.map(function (p) { var rk = rankIn(sc, p); return '<div class="lb"><span class="dot" style="background:' + col(p) + '"></span><span class="nm">' + esc(nm(p)) + '</span><span class="pt">' + R.pts[p] + ' / ' + per + '</span></div>' + (rk ? '<div class="mut small" style="padding:0 4px 6px">מקום ' + rk + ' החודש במשחק הזה</div>' : ''); }).join('') + '</div>';
    if (R.coop && R.pids.length > 1) h += '<div class="trophy">🗝️ ברחתם יחד!</div>';
    else if (R.pids.length > 1) { var best = R.pids.slice().sort(function (a, b) { return R.pts[b] - R.pts[a]; })[0]; h += '<div class="trophy">👑 המנצח/ת בסבב: <b>' + esc(nm(best)) + '</b></div>'; }
    h += shareRound(R, per, sc);
    h += '<button class="btn" data-act="play" data-v="' + R.g + '">עוד סבב</button><button class="btn sec" data-go="games">משחק אחר</button><button class="btn sec" data-go="board">לוח התוצאות</button>';
    render(h);
  }

  // ---------- escape rooms (esc/, loaded only when opened; the 3D view lives in its own layer above the page) ----------
  function startEscape() {
    var pids = activePids().slice();
    if (S.E && !S.E.dead && S.live && S.live.g === 'escape' && S.E.pids.join() === pids.join()) { return resumeRound(); }
    if (S.E) { S.E.destroy(); S.E = null; }
    if (!B.esc) { toast('חדרי הבריחה לא נטענו, נסו לרענן'); return; }
    S.live = null; S.screen = 'esc';
    render('<div class="center"><div style="font-size:64px">🗝️</div><div class="spinner"></div><p class="mut">מכינים את החדר</p></div>');
    if (window.FX) FX.unlock();
    var css = document.getElementById('esc-css') ? Promise.resolve() : new Promise(function (ok, no) { var l = document.createElement('link'); l.id = 'esc-css'; l.rel = 'stylesheet'; l.href = 'esc/escape.css?v=' + VER; l.onload = ok; l.onerror = function () { l.remove(); no(new Error('css')); }; document.head.appendChild(l); });
    var ask = S.escAsk = {};
    Promise.all([import('./esc/escape.js?v=' + VER), css]).then(function (a) {
      if (S.escAsk !== ask || S.screen !== 'esc') return;
      $app.innerHTML = '';
      S.E = a[0].open({
        B: B, pids: pids, isKid: isKid, player: player, load: load, save: save, esc: esc, nm: nm, col: col, shuffle: shuffle, rng: rng, mediaUrl: mediaUrl, fillMedia: fillMedia, chatCtx: chatCtx, FX: FX, tone: FX.tone,
        puz: B.puz || [], adults: B.players.filter(function (p) { return !p.kid; }).map(function (p) { return p.id; }), year: function (i) { return B.msgs[i] ? B.msgs[i][0].slice(0, 4) : ''; },
        speak: function (t) { speak(t.replace(/["“”]/g, '')); }, hush: function () { if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (x) {} },
        live: function (on) { S.live = on ? { g: 'escape', pids: pids } : null; },
        finish: function (pts) { S.E = null; S.R = { g: 'escape', pids: pids, pts: {}, max: 50 * pids.length, coop: true }; pids.forEach(function (p) { S.R.pts[p] = pts; }); finish(); }
      });
    }).catch(function (e) { console.error(e); if (S.escAsk !== ask || S.screen !== 'esc') return; toast('הטלפון לא הצליח לפתוח את החדר, נסו לרענן'); goBack('games'); });
  }

  // ---------- the secret agent (agent.js) ----------
  function agent() {
    if (S.AG || !B.agent || !window.Agent) return S.AG;
    return (S.AG = Agent({
      B: B, FX: window.FX, load: load, save: save, esc: esc, nm: nm, col: col, rng: rng, player: player, isKid: isKid, me: current, active: activePids, post: post, sync: syncRemote,
      remote: function () { return REMOTE.agent; }, shuffle: function (a, r) { r = r || Math.random; a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; },
      top: top, meChip: meChip, wa: waBtn, toast: toast, speak: speak, back: function () { goBack('agent'); }, here: function () { return S.screen === 'agent'; },
      render: function (h) { S.screen = 'agent'; render(h); },
      enter: function (fn) { var b = snap(); fn(); if (navKey() !== b.k) navPush(b); },
      scores: function (list) { var all = load('scores', []); list.forEach(function (s) { all.push(s); post('score', s); }); save('scores', all); }
    }));
  }
  function agentShow(v, p) { if (!agent()) { toast('המשחק לא נטען, נסו לרענן'); return; } S.screen = 'agent'; S.AG.show(v, p); }
  function agentBanner() { return agent() ? S.AG.banner() : ''; }

  // ---------- timeline game ----------
  function startTimeline(pids, n) {
    var kid = pids.every(isKid);
    var r = rng(today() + '|tl|' + pids.join(','));
    var cards = B.cards.filter(function (c) { return kid ? c.k !== 'quote' : true; });
    var sn = seen();
    var fresh = cards.filter(function (c) { return !pids.some(function (p) { return sn[p] && sn[p]['tl' + c.date + (c.id || c.ctx)]; }); });
    if (fresh.length < n) fresh = cards;
    var media = shuffle(fresh.filter(function (c) { return c.k !== 'quote'; }), r), quotes = shuffle(fresh.filter(function (c) { return c.k === 'quote'; }), r);
    var deck = [];
    while (deck.length < n * pids.length && (media.length || quotes.length)) {
      if (media.length && (deck.length % 3 !== 2 || !quotes.length)) deck.push(media.shift()); else deck.push(quotes.shift());
    }
    S.live = { g: 'timeline', pids: pids };
    S.T = { pids: pids, placed: [], deck: deck, i: 0, pts: {}, max: 0, hint: false, last: null, more: 0, sel: null };
    pids.forEach(function (p) { S.T.pts[p] = 0; });
    timeline();
  }
  function cardThumb(c, sz) {
    var st = sz ? ' style="width:' + sz + 'px;height:' + sz + 'px;object-fit:cover;border-radius:8px;flex:none"' : '';
    if (c.k === 'img') return '<img data-mid="' + c.id + '"' + st + ' alt="">';
    if (c.k === 'vid') return '<img data-mid="' + c.id + '" data-poster' + st + ' alt="">';
    return '<span style="font-size:' + (sz ? 20 : 28) + 'px">💬</span>';
  }
  function cardBig(c) {
    if (c.k === 'img') return '<img class="media" data-mid="' + c.id + '" alt="">';
    if (c.k === 'vid') return '<video class="media" data-mid="' + c.id + '" controls playsinline preload="metadata"></video>';
    return '<div class="quote">"' + esc(c.x) + '"<div class="small mut" style="margin-top:6px">— ' + esc(nm(c.s)) + '</div></div>';
  }
  function cardLabel(c) { return c.k === 'quote' ? esc(c.x) : (c.cap ? esc(c.cap) : (c.k === 'vid' ? 'סרטון' : 'תמונה') + ' מ' + esc(nm(c.s))); }
  function tlYears(c) { var lo = c.k === 'quote' ? 2015 : 2018, hi = +today().slice(0, 4); var ys = []; for (var y = hi; y >= lo; y--) ys.push(y); return ys; }
  function ageLabel(p, y) {
    var pl = player(p); if (!pl || !pl.born) return '';
    var by = +pl.born.slice(0, 4);
    if (y < by) return '<span class="age">👶 לפני שנולדת</span>';
    if (y === by) return '<span class="age">🍼 השנה שנולדת</span>';
    return '<span class="age">' + (pl.f ? 'היית בת ' : 'היית בן ') + (y - by) + '</span>';
  }
  function ageShort(p, y) {
    var pl = player(p); if (!pl || !pl.born) return '';
    var by = +pl.born.slice(0, 4);
    if (y < by) return '<span class="age">👶 טרם</span>';
    if (y === by) return '<span class="age">🍼 נולדת</span>';
    return '<span class="age">' + (pl.f ? 'בת ' : 'בן ') + (y - by) + '</span>';
  }
  function ageWord(p, y) {
    var pl = player(p); if (!pl || !pl.born) return '';
    var by = +pl.born.slice(0, 4);
    return y < by ? 'עוד לא נולדת' : y === by ? 'השנה שנולדת 🍼' : (pl.f ? 'היית בת ' : 'היית בן ') + (y - by);
  }
  // Whole year range fits the screen: a track with a tick per year and a draggable marker that snaps to years.
  function axis(c, p, mode) {
    var T = S.T, ys = tlYears(c).slice().sort(function (a, b) { return a - b; }), lo = ys[0], hi = ys[ys.length - 1], cy = +c.date.slice(0, 4);
    function pct(y) { return (6 + 88 * (y - lo) / Math.max(1, hi - lo)).toFixed(2) + '%'; }
    var n = ys.length, short = n > 9;
    var h = '<div class="ytrack' + (mode === 'reveal' ? ' rev' : '') + '" id="ytrack" data-lo="' + lo + '" data-hi="' + hi + '" data-p="' + p + '">';
    // earlier cards pinned above their year
    ys.forEach(function (y) {
      var on = T.placed.filter(function (x) { return +x.date.slice(0, 4) === y && x !== c; });
      if (on.length) h += '<span class="yt-pin" style="left:' + pct(y) + '">' + cardThumb(on[on.length - 1], 26) + (on.length > 1 ? '<i>' + on.length + '</i>' : '') + '</span>';
    });
    h += '<div class="yt-line"></div>';
    ys.forEach(function (y) {
      var lab = short && (y - lo) % 2 && y !== hi ? '' : String(y);
      h += '<span class="yt-tick' + (lab ? '' : ' mini') + '" style="left:' + pct(y) + '"><i></i><b>' + lab + '</b></span>';
    });
    if (mode === 'reveal') {
      var pk = T.last.pick;
      if (pk !== cy) h += '<span class="yt-mark bad" style="left:' + pct(pk) + '"><em>' + pk + '</em></span>';
      h += '<span class="yt-mark ok" style="left:' + pct(cy) + '"><em>' + cy + ' ✔</em></span>';
      if (pk !== cy) h += '<span class="yt-gap" style="left:' + pct(Math.min(pk, cy)) + ';right:calc(100% - ' + pct(Math.max(pk, cy)) + ')"></span>';
    } else {
      var start = T.sel && T.sel >= lo && T.sel <= hi ? T.sel : Math.round((lo + hi) / 2);
      h += '<span class="yt-thumb" id="ytthumb" style="left:' + pct(start) + '"><span class="yt-bub"><b id="ytyear">' + start + '</b><small id="ytage">' + (isKid(p) ? ageWord(p, start) : '') + '</small></span></span>';
    }
    h += '</div>';
    if (mode !== 'reveal') h += '<div class="mut small" style="text-align:center;margin:-2px 0 6px">גררו את הסמן או הקישו על השנה</div><button class="btn" id="ytok" data-act="pickyr" data-v="' + start + '">זאת השנה! <span id="ytokv">' + start + '</span></button>';
    return h;
  }
  function initTrack() {
    var tr = document.getElementById('ytrack'); if (!tr || tr.classList.contains('rev')) return;
    var lo = +tr.getAttribute('data-lo'), hi = +tr.getAttribute('data-hi'), p = tr.getAttribute('data-p');
    var th = document.getElementById('ytthumb'), ok = document.getElementById('ytok');
    function setY(y, tick) {
      y = Math.max(lo, Math.min(hi, y));
      if (String(y) === ok.getAttribute('data-v') && !tick) return;
      th.style.left = (6 + 88 * (y - lo) / Math.max(1, hi - lo)) + '%';
      document.getElementById('ytyear').textContent = y; document.getElementById('ytokv').textContent = y;
      document.getElementById('ytage').textContent = isKid(p) ? ageWord(p, y) : '';
      if (ok.getAttribute('data-v') !== String(y)) { ok.setAttribute('data-v', y); if (window.FX) FX.snd.tick(); if (navigator.vibrate) try { navigator.vibrate(8); } catch (e) { } }
      S.T.sel = y;
    }
    function fromX(x) { var r = tr.getBoundingClientRect(); var f = ((x - r.left) / r.width - 0.06) / 0.88; return lo + Math.round(f * (hi - lo)); }
    var drag = false;
    tr.addEventListener('pointerdown', function (e) { drag = true; th.classList.add('drag'); try { tr.setPointerCapture(e.pointerId); } catch (x) { } setY(fromX(e.clientX)); e.preventDefault(); });
    tr.addEventListener('pointermove', function (e) { if (drag) setY(fromX(e.clientX)); });
    function up() { drag = false; th.classList.remove('drag'); }
    tr.addEventListener('pointerup', up); tr.addEventListener('pointercancel', up);
  }
  function axisScroll() { initTrack(); }
  function timeline() {
    S.screen = 'tl';
    S.T.at = 'tl';
    var T = S.T, c = T.deck[T.i], p = T.pids[T.i % T.pids.length];
    var h = top('games', '<span class="mut">' + (T.i + 1) + ' / ' + T.deck.length + '</span>') + '<div class="prog"><i style="width:' + (100 * T.i / T.deck.length) + '%"></i></div>' +
      (T.pids.length > 1 ? '<div class="turn"><span class="dot" style="background:' + col(p) + '"></span>התור של ' + esc(nm(p)) + '</div>' : '') +
      '<div class="cur">' + cardBig(c) + '<div class="qtext" style="font-size:18px;margin:8px 0 4px">' + (c.k === 'quote' ? 'באיזו שנה זה נכתב?' : 'באיזו שנה זה צולם?') + ' סמנו על ציר הזמן ⬇️</div>' +
      '<div class="tools"><button class="tool" data-act="tlspeak">🔊 הקראה</button><button class="tool ' + (T.hint ? 'used' : '') + '" data-act="tlhint">💡 רמז (חצי נקודות)</button></div>' +
      (T.hint ? '<div class="hintbox">💡 ' + (c.k === 'quote' ? 'נכתב ב' + MONTHS[+c.date.slice(5, 7) - 1] + ', על ידי ' + esc(nm(c.s)) : 'צולם ב' + MONTHS[+c.date.slice(5, 7) - 1] + (c.cap ? ' · "' + esc(c.cap.slice(0, 50)) + '"' : ' · נשלח על ידי ' + esc(nm(c.s)))) + '</div>' : '') + '</div>' +
      '<div class="mut small" style="margin:6px 2px">בול בשנה = 10 נקודות · שנה אחת ליד = 5 · שנתיים ליד = 2</div>' +
      axis(c, p, 'pick');
    render(h); axisScroll();
  }
  function pickYear(y) {
    var T = S.T, c = T.deck[T.i], p = T.pids[T.i % T.pids.length];
    var d = Math.abs(+c.date.slice(0, 4) - y);
    var base = d === 0 ? POINTS : d === 1 ? 5 : d === 2 ? 2 : 0;
    var pts = T.hint ? Math.floor(base / 2) : base;
    T.pts[p] += pts; T.max += POINTS;
    markSeen(p, 'tl' + c.date + (c.id || c.ctx));
    T.last = { c: c, pick: y, d: d, pts: pts, p: p }; T.more = 0;
    T.placed.push(c);
    T.streak = T.streak || {}; T.streak[p] = d === 0 ? (T.streak[p] || 0) + 1 : 0;
    tlReveal();
    if (window.FX) { if (d === 0) FX.right(pts, T.streak[p], T.hint); else if (d <= 2) FX.right(pts, 0, true); else FX.wrong(); }
  }
  function tlReveal(quiet) {
    S.screen = 'tlr';
    S.T.at = 'tlr';
    var T = S.T, c = T.last.c, d = T.last.d;
    var em = d === 0 ? '🎯' : d === 1 ? '👏' : d === 2 ? '🙂' : '🙈';
    var tt = d === 0 ? 'בול בשנה!' : d === 1 ? 'כמעט! שנה אחת ליד' : d === 2 ? 'קרוב, שנתיים ליד' : 'רחוק הפעם';
    var h = top('games', '<span class="mut">' + (T.i + 1) + ' / ' + T.deck.length + '</span>') +
      '<div class="res"><div class="em">' + em + '</div><h2>' + tt + '</h2><div class="mut">' + fmtD(c.date) + ' · +' + T.last.pts + ' נקודות</div></div>' +
      '<div class="cur" style="padding:8px">' + cardBig(c) + '</div>' +
      axis(c, T.last.p, 'reveal') +
      chatCtx(c.ctx, T.more) +
      '<button class="btn" data-act="tlnext">' + (T.i + 1 < T.deck.length ? 'לכרטיס הבא ←' : 'לסיכום ←') + '</button>';
    render(h); axisScroll();
    if (isKid(T.last.p) && !quiet) speak(tt);
  }
  function tlNext() {
    var T = S.T; T.i++; T.hint = false; T.sel = null;
    if (T.i < T.deck.length) return timeline();
    S.R = { g: 'timeline', pids: T.pids, pts: T.pts, max: T.max };
    finish();
  }

  // ---------- jigsaw puzzle (board itself in puzzle.js) ----------
  var PZ_POINTS = 20;
  var PZ_LEVELS = [[2, 3], [3, 4], [4, 5], [5, 6], [6, 8], [7, 10]]; // 6, 12, 20, 30, 48, 70 pieces
  function pzBase(p) { var pl = player(p); if (!pl || !pl.kid) return 3; var a = parseFloat(pl.age); return a < 5 ? 0 : a < 7 ? 1 : 2; } // the easiest level each player gets, by age
  function pzLevel(p) { var v = load('pzlvl', {})[p], b = pzBase(p); return v > b && v < PZ_LEVELS.length ? v : b; } // harder one the player chose, remembered on this phone
  function pzSize(p) { return PZ_LEVELS[pzLevel(p)]; }
  function pzCount(z) { return z[0] * z[1]; }
  function startPuzzle(pids) { // one puzzle per player
    var r = rng(today() + '|pz|' + pids.join(',')), sn = seen(), used = {}, all = shuffle(B.puz || [], r);
    if (!all.length || !window.Puzzle) { toast('הפאזל לא נטען, נסו לרענן'); return games(); }
    var deck = pids.map(function (p) {
      var free = all.filter(function (z) { return !used[z.id]; });
      var z = free.filter(function (q) { return !(sn[p] && sn[p]['pz' + q.id]); })[0] || free[Math.floor(Math.random() * free.length)];
      used[z.id] = 1; return z;
    });
    S.live = { g: 'puzzle', pids: pids };
    if (S.P && S.P.api) S.P.api.destroy();
    S.P = { pids: pids, deck: deck, i: 0, pts: {}, max: 0 };
    pids.forEach(function (p) { S.P.pts[p] = 0; });
    puzzle();
  }
  function pzSwap(btn) { // another picture for the same player; asks for a second tap once pieces were placed
    var P = S.P, p = P.pids[P.i]; if (!P || P.at !== 'pz') return;
    if (P.api && !P.api.left()) return; // already finished, the result is on its way
    if (P.api && P.api.placed() && !btn.classList.contains('on')) {
      btn.classList.add('on'); btn.textContent = 'להחליף? הקישו שוב';
      setTimeout(function () { if (btn.isConnected) { btn.classList.remove('on'); btn.textContent = '🔄 תמונה אחרת'; } }, 3000);
      return;
    }
    var gone = P.gone = P.gone || {}, sn = seen()[p] || {};
    P.deck.forEach(function (z) { gone[z.id] = 1; });
    var free = B.puz.filter(function (z) { return !gone[z.id]; });
    if (!free.length) { P.gone = {}; P.deck.forEach(function (z) { P.gone[z.id] = 1; }); free = B.puz.filter(function (z) { return !P.gone[z.id]; }); }
    var fresh = free.filter(function (z) { return !sn['pz' + z.id]; }); if (fresh.length) free = fresh;
    if (P.api) P.api.destroy();
    P.deck[P.i] = free[Math.floor(Math.random() * free.length)];
    puzzle();
  }
  function pzMenu() { // opens or closes the list of piece counts
    var m = document.getElementById('pzlv'); if (m) m.hidden = !m.hidden;
  }
  function pzPick(btn, v) { // same picture with another number of pieces; asks for a second tap once pieces were placed
    var P = S.P; if (!P || P.at !== 'pz') return;
    var p = P.pids[P.i];
    if (v === pzLevel(p)) return pzMenu();
    if (P.api && !P.api.left()) return;
    if (P.api && P.api.placed() && !btn.classList.contains('ask')) {
      btn.classList.add('ask'); btn.textContent = 'להתחיל מחדש?';
      setTimeout(function () { if (btn.isConnected) { btn.classList.remove('ask'); btn.textContent = pzCount(PZ_LEVELS[v]); } }, 3000);
      return;
    }
    var all = load('pzlvl', {}); all[p] = v; save('pzlvl', all);
    if (P.api) P.api.destroy();
    puzzle();
  }
  function pzHead() {
    var P = S.P, p = P.pids[P.i], kid = isKid(p), sz = pzSize(p);
    return top('games', '<span class="row"><button class="chip" data-act="pzmenu">🧩 ' + pzCount(sz) + ' חלקים ▾</button><button class="chip" data-act="pzswap">🔄 תמונה אחרת</button></span>') +
      '<div class="pz-lw"><div class="pz-lv" id="pzlv" hidden><b>כמה חלקים?</b>' + PZ_LEVELS.map(function (z, k) { return k < pzBase(p) ? '' : '<button class="chip' + (k === pzLevel(p) ? ' on' : '') + '" data-act="pzpick" data-v="' + k + '">' + pzCount(z) + '</button>'; }).join('') + '</div></div>' +
      (P.pids.length > 1 ? '<div class="turn"><span class="dot" style="background:' + col(p) + '"></span>התור של ' + esc(nm(p)) + '</div>' : '') +
      '<div class="pz-bar"><button class="tool" data-act="pzhint" data-v="part">🔍 חלק מהתמונה' + (kid ? '' : ' <span dir="ltr">(-2)</span>') + '</button><button class="tool" data-act="pzhint" data-v="all">🖼️ כל התמונה' + (kid ? '' : ' <span dir="ltr">(-5)</span>') + '</button></div>';
  }
  function puzzle() {
    S.screen = 'pz';
    var P = S.P, z = P.deck[P.i], p = P.pids[P.i], kid = isKid(p), sz = pzSize(p);
    P.miss = 0; P.cost = 0; P.t0 = 0; P.more = 0; P.api = null; P.at = 'pz'; P.ready = false; P.off = 0; P.t1 = 0;
    render(pzHead() +
      '<div class="pz" id="pz"><div class="center" style="min-height:260px"><div class="spinner"></div></div></div>');
    var el = document.getElementById('pz');
    P.el = el; pzFit(el);
    mediaUrl(z.id).then(function (u) {
      return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = u; });
    }).then(function (im) {
      if (!el.isConnected || P.el !== el) return;
      P.t0 = Date.now();
      P.api = Puzzle(el, { img: im, cols: sz[0], rows: sz[1], fx: z.fx, fy: z.fy, peek: kid ? 5000 : 3000, tol: kid && pzCount(sz) < 30 ? 0.85 : 0.6, seed: hash(z.id + p + today()),
        onMiss: function () { P.miss++; if (window.FX) FX.snd.tick(); },
        onDone: function () { if (S.P !== P) return; if (el.isConnected) pzDone(); else { P.ready = true; P.t1 = Date.now(); } } });
      if (kid) speak('בואו נרכיב פאזל!');
    }).catch(function () { if (el.isConnected) { toast('התמונה לא נטענה, נסו שוב'); games(); } });
  }
  function pzFit(el) { el.style.height = Math.max(340, window.innerHeight - el.getBoundingClientRect().top - ($nav ? $nav.offsetHeight : 0) - 12) + 'px'; }
  function pausePuzzle() { if (S.P && S.P.api && !S.P.off) S.P.off = Date.now(); } // the clock stops while another menu is open
  function resumePuzzle() { // puts the same board back, with every piece where it was
    var P = S.P, el = P.el, p = P.pids[P.i];
    if (!P.api) return puzzle(); // left before the picture was loaded
    if (P.off) { P.t0 += (P.t1 || Date.now()) - P.off; P.off = 0; }
    if (P.ready) { P.ready = false; P.t1 = 0; return pzDone(); }
    S.screen = 'pz';
    render(pzHead());
    $app.appendChild(el); pzFit(el); P.api.resume();
  }
  function pzHint(v) { // shows for 5 seconds; free for kids, costs adults points
    var P = S.P; if (!P || !P.api) return;
    var kid = isKid(P.pids[P.i]), part = v === 'part';
    if (P.api.show(part, kid) && !kid) P.cost += part ? 2 : 5;
  }
  function pzDone() {
    var P = S.P, p = P.pids[P.i], z = P.deck[P.i], kid = isKid(p), n = pzCount(pzSize(p)), bk = n === pzCount(PZ_LEVELS[pzBase(p)]) ? p : p + '|' + n; // best time is kept per piece count
    P.sec = Math.max(1, Math.round((Date.now() - P.t0) / 1000));
    // kids always get full points; adults lose a point for every 3 misplaced drops after the first 10 (more are free in bigger puzzles)
    var pts = kid ? PZ_POINTS : Math.max(PZ_POINTS / 2, PZ_POINTS - Math.ceil(Math.max(0, P.miss - Math.max(10, Math.round(n / 3))) / 3));
    pts = Math.max(5, pts - P.cost);
    P.last = pts; P.pts[p] += pts; P.max += PZ_POINTS;
    markSeen(p, 'pz' + z.id);
    var best = load('pzbest', {}); P.record = !!best[bk] && P.sec < best[bk]; if (!best[bk] || P.sec < best[bk]) { best[bk] = P.sec; save('pzbest', best); }
    pzReveal();
    if (window.FX) { FX.right(pts, 0, false); FX.cannons(50); }
    if (kid) speak('כל הכבוד ' + nm(p) + '! הפאזל מוכן');
  }
  function pzReveal() {
    S.screen = 'pzr';
    var P = S.P;
    P.at = 'pzr';
    var p = P.pids[P.i], z = P.deck[P.i], kid = isKid(p);
    var time = Math.floor(P.sec / 60) + ':' + pad(P.sec % 60);
    render(top('games') + '<div class="res"><div class="em">🧩</div><h2>' + (kid ? 'כל הכבוד ' + esc(nm(p)) + '!' : 'הפאזל מוכן!') + '</h2><div class="mut">+' + P.last + ' נקודות · ' + time + ' דקות' + (kid ? '' : ' · ' + (P.miss === 0 ? 'בלי טעויות' : P.miss === 1 ? 'טעות אחת' : P.miss + ' טעויות')) + '</div>' + (P.record ? '<div class="pill">⏱️ שיא אישי חדש</div>' : '') + '</div>' +
      '<div style="margin-top:10px">' + mediaTag({ img: z.id }) + '</div>' + (z.ctx != null ? chatCtx(z.ctx, P.more) : '') +
      '<button class="btn" data-act="pznext">' + (P.i + 1 < P.deck.length ? 'לפאזל של ' + esc(nm(P.pids[P.i + 1])) + ' ←' : 'לסיכום ←') + '</button>');
  }
  function pzNext() {
    var P = S.P; P.i++;
    if (P.i < P.deck.length) return puzzle();
    S.R = { g: 'puzzle', pids: P.pids, pts: P.pts, max: P.max };
    finish();
  }

  // ---------- share to WhatsApp ----------
  // Opens WhatsApp with the text ready; the sender picks the group there (WhatsApp has no link that pre-fills text for a group).
  // The text must never include the game's link: its #k= part is the decryption key.
  function waBtn(lines) {
    var text = ['*כיף נס - המשחק!* 🎮'].concat(lines).join('\n');
    return '<a class="btn wa" href="https://wa.me/?text=' + encodeURIComponent(text) + '" target="_blank" rel="noopener noreferrer">שיתוף בוואטסאפ</a>' +
      '<div class="mut small wa-tip">בוואטסאפ בוחרים את הקבוצה "כיף נס" ושולחים</div>';
  }
  function shareRound(R, per, sc) {
    var g = gameById(R.g), many = R.pids.length > 1;
    var ps = R.pids.slice().sort(function (a, b) { return R.pts[b] - R.pts[a]; });
    return waBtn([g.ic + ' ' + g.t, ''].concat(ps.map(function (p) {
      var rk = rankIn(sc, p);
      return nm(p) + ': ' + R.pts[p] + ' מתוך ' + per + ' נקודות' + (rk ? (many ? ' (מקום ' + rk + ' החודש)' : '\n🏅 מקום ' + rk + ' החודש במשחק הזה') : '');
    }), ['', 'מי עוקף? 😏']));
  }
  function shareBoard(m, gsel, sc) {
    if (!sc.length) return '';
    var g = gsel === 'all' ? null : gameById(gsel);
    var lines = ['🏆 לוח התוצאות, ' + MONTHS[+m.slice(5) - 1] + ' ' + m.slice(0, 4)];
    if (g) lines.push(g.ic + ' ' + g.t);
    lines.push('');
    totals(sc).forEach(function (o, i) { lines.push((MEDALS[i] || (i + 1) + '.') + ' ' + nm(o.p) + ': ' + num(o.pts) + ' נקודות'); });
    return waBtn(lines);
  }

  // ---------- leaderboard ----------
  var MEDALS = ['🥇', '🥈', '🥉'];
  function totals(sc) { // [{p, pts, n}], best first
    var t = {}; sc.forEach(function (s) { var o = t[s.p] = t[s.p] || { p: s.p, pts: 0, n: 0 }; o.pts += +s.pts; o.n++; });
    return Object.keys(t).map(function (p) { return t[p]; }).sort(function (a, b) { return b.pts - a.pts; });
  }
  function board() {
    S.screen = 'board';
    var all = allScores(); var m = S.bm || month();
    var months = {}; all.forEach(function (s) { months[s.m] = 1; }); months[month()] = 1;
    var ms = Object.keys(months).sort().reverse();
    var gsel = S.bg || 'all';
    var sc = all.filter(function (s) { return s.m === m && (gsel === 'all' || s.g === gsel); });
    var h = top('home') + '<h2>🏆 לוח התוצאות</h2>';
    h += '<div class="row" style="margin-bottom:8px">' + ms.slice(0, 6).map(function (x) { return '<button class="chip ' + (x === m ? 'on' : '') + '" data-act="bm" data-v="' + x + '">' + MONTHS[+x.slice(5) - 1] + ' ' + x.slice(2, 4) + '</button>'; }).join('') + '</div>';
    h += '<div class="row" style="margin-bottom:10px"><button class="chip ' + (gsel === 'all' ? 'on' : '') + '" data-act="bg" data-v="all">הכל</button>' + GAMES.map(function (g) { return '<button class="chip ' + (gsel === g.id ? 'on' : '') + '" data-act="bg" data-v="' + g.id + '">' + g.ic + ' ' + g.t + '</button>'; }).join('') + '</div>';
    h += lbCard('כל המשפחה', sc) + shareBoard(m, gsel, sc);
    // cumulative history
    var tot = {}; all.forEach(function (s) { tot[s.p] = (tot[s.p] || 0) + (+s.pts); });
    var winners = ms.filter(function (x) { return x < month(); }).map(function (x) { var t = {}; all.forEach(function (s) { if (s.m === x) t[s.p] = (t[s.p] || 0) + (+s.pts); }); var w = Object.keys(t).sort(function (a, b) { return t[b] - t[a]; })[0]; return w ? MONTHS[+x.slice(5) - 1] + ': ' + nm(w) : null; }).filter(Boolean);
    h += '<div class="card"><h3>📚 היסטוריה מצטברת</h3>' + (Object.keys(tot).length ? Object.keys(tot).sort(function (a, b) { return tot[b] - tot[a]; }).map(function (p, i) { return '<div class="lb"><span class="pos">' + (i + 1) + '</span><span class="nm">' + esc(nm(p)) + '</span><span class="pt">' + num(tot[p]) + '</span></div>'; }).join('') : '<div class="mut">עוד אין תוצאות. מתחילים לשחק!</div>') +
      (winners.length ? '<div class="mut small" style="margin-top:8px">אלופי החודשים: ' + esc(winners.join(' · ')) + '</div>' : '') + '</div>';
    h += '<div class="trophy"><b>🏆 הגביע הנודד</b><div class="small">כל שישי בארוחה המשפחתית: מי שמוביל/ה באתגר השבועי (מבוגר וילד) מקבל/ת את הגביע לשבוע. התוצאות מתאפסות בתחילת כל חודש, וההיסטוריה נשמרת.</div></div>';
    if (!apiOn()) h += '<div class="banner">כרגע הלוח מציג רק את מי ששיחק בטלפון הזה.</div>';
    render(h);
  }
  function lbCard(title, sc) {
    var arr = totals(sc);
    return '<div class="card"><h3>' + title + '</h3>' + (arr.length ? arr.map(function (o, i) { return '<div class="lb"><span class="pos">' + (MEDALS[i] || (i + 1)) + '</span><span class="dot" style="background:' + col(o.p) + '"></span><span class="nm">' + esc(nm(o.p)) + '</span><span class="mut small">' + o.n + ' סבבים</span><span class="pt">' + num(o.pts) + '</span></div>'; }).join('') : '<div class="mut">עוד אין תוצאות החודש</div>') + '</div>';
  }

  // ---------- stats ----------
  function stats() {
    S.screen = 'stats';
    var st = B.stats, P = B.people;
    var h = top('home') + '<h2>📊 הצ\'אט במספרים</h2>' +
      '<div class="grid2" style="margin-bottom:12px"><div class="stat"><b>' + num(st.total) + '</b><span>הודעות</span></div><div class="stat"><b>' + num(st.photos) + '</b><span>תמונות</span></div><div class="stat"><b>' + num(st.videos) + '</b><span>סרטונים</span></div><div class="stat"><b>' + num(st.activeDays) + '</b><span>ימים פעילים</span></div></div>';
    h += '<div class="card"><h3>👥 כל אחד והסיפור שלו</h3><div class="mut small">לוחצים על שם בשביל כל הפרטים</div>' +
      Object.keys(P).sort(function (a, b) { return P[b].n - P[a].n; }).map(function (p) { return '<button class="person" data-act="person" data-v="' + p + '"><span class="dot" style="background:' + col(p) + ';width:14px;height:14px"></span><span><span class="nm">' + esc(P[p].name) + '</span><br><span class="ttl">' + esc(P[p].title) + '</span></span><span class="n">' + num(P[p].n) + '</span></button>'; }).join('') + '</div>';
    h += '<div class="card"><h3>🧒 הילדים בצ\'אט</h3>' + Object.keys(B.kids).map(function (k) { var x = B.kids[k]; return '<button class="person" data-act="kid" data-v="' + k + '"><span class="dot" style="background:' + col(k) + ';width:14px;height:14px"></span><span><span class="nm">' + esc(x.name) + '</span><br><span class="ttl">' + esc(x.nicks.slice(0, 3).join(' · ')) + '</span></span><span class="n">' + x.mentions + ' אזכורים</span></button>'; }).join('') + '</div>';
    // years
    var ys = st.byYear, mx = Math.max.apply(null, ys.map(function (y) { return y[1]; })); var sy = S.year || ys[ys.length - 1][0];
    h += '<div class="card"><h3>📅 שנה אחרי שנה</h3><div class="mut small">לוחצים על עמודה</div><div class="cols">' + ys.map(function (y) { return '<button class="' + (y[0] === sy ? 'on' : '') + '" data-act="year" data-v="' + y[0] + '" style="height:' + Math.max(3, 100 * y[1] / mx) + '%"></button>'; }).join('') + '</div><div class="colx">' + ys.map(function (y) { return '<span>' + String(y[0]).slice(2) + '</span>'; }).join('') + '</div>';
    var yd = B.years[sy]; if (yd) h += '<h3 style="margin-top:10px">שנת ' + sy + '</h3>' + fact('הודעות', num(yd.n)) + fact('תמונות / סרטונים', yd.img || yd.vid ? num(yd.img) + ' / ' + num(yd.vid) : 'לא בארכיון') + fact('כתב/ה הכי הרבה', esc(nm(yd.top)) + ' (' + num(yd.topN) + ')') + fact('יום השיא', fmtD(yd.peak) + ' · ' + yd.peakN + ' הודעות') + (yd.peakI != null ? '<button class="btn ghost" data-act="peek" data-v="' + yd.peakI + '">מה קרה ביום השיא? 👀</button>' : '');
    h += '</div>';
    // hours
    var hm = Math.max.apply(null, st.hours);
    h += '<div class="card"><h3>🕐 מתי כותבים?</h3><div class="cols" style="height:90px">' + st.hours.map(function (v, i) { return '<button style="height:' + Math.max(3, 100 * v / hm) + '%" title="' + i + '"></button>'; }).join('') + '</div><div class="colx">' + st.hours.map(function (v, i) { return '<span>' + (i % 3 === 0 ? i : '') + '</span>'; }).join('') + '</div><div class="mut small">הכי עמוס: 12:00 בצהריים. הכי שקט: 3 לפנות בוקר.</div></div>';
    // weekday
    var wd = st.weekday, wm = Math.max.apply(null, wd.map(function (x) { return x[1]; }));
    h += '<div class="card"><h3>📆 ימים בשבוע</h3><div class="bars">' + wd.map(function (x) { return '<div class="b"><span class="l">' + x[0] + '</span><span class="t"><i class="bar" style="width:' + (100 * x[1] / wm) + '%"></i></span><span class="v">' + num(x[1]) + '</span></div>'; }).join('') + '</div><div class="mut small">שישי ושבת מובילים. ארוחות שישי עושות את שלהן 🍲</div></div>';
    // pairs
    h += '<div class="card"><h3>🔗 מי מדבר עם מי</h3><div class="mut small">כמה פעמים אחד ענה לשני תוך רבע שעה</div>' + B.pairs.map(function (x) { return '<div class="lb"><span class="nm">' + esc(x[0]) + ' ↔ ' + esc(x[1]) + '</span><span class="pt">' + num(x[2]) + '</span></div>'; }).join('') + '</div>';
    // insights
    h += '<div class="card"><h3>✨ תובנות</h3>' + B.insights.map(function (x) { return '<div class="fact"><span style="font-size:22px">' + x[0] + '</span><span>' + esc(x[1]) + '</span></div>'; }).join('') + '</div>';
    // awards
    h += '<div class="card"><h3>🏅 פרסי הצ\'אט</h3>' + B.awards.map(function (a) { return '<div class="award"><b>' + esc(a[1]) + '</b><span class="mut small">' + esc(a[2]) + '</span><br><span class="pillname" style="background:' + col(a[0]) + '">' + esc(nm(a[0])) + '</span></div>'; }).join('') + '</div>';
    h += '<div class="card"><h3>😀 האימוג\'ים של המשפחה</h3><div style="font-size:26px">' + st.emojiTop.map(function (e) { return e[0]; }).join(' ') + '</div><div class="mut small">' + num(st.emojiTotal) + ' אימוג\'ים בסך הכל. ❤️ במקום הראשון עם ' + num(st.emojiTop[0][1]) + '</div></div>';
    render(h);
  }
  function fact(k, v) { return '<div class="fact"><span class="k">' + k + '</span><span class="v">' + v + '</span></div>'; }
  function person(p) {
    S.screen = 'person';
    var x = B.people[p];
    var h = top('stats') + '<div class="hero" style="background:linear-gradient(135deg,' + col(p) + ',#ffb347)"><div class="big">💬</div><h1 style="font-size:28px">' + esc(x.name) + '</h1><p>' + esc(x.title) + '</p></div>';
    h += album(p);
    h += '<div class="card"><h3>📈 במספרים</h3>' + fact('הודעות', num(x.n) + ' (מקום ' + x.rank + ' במשפחה)') + fact('תמונות / סרטונים', num(x.img) + ' / ' + num(x.vid)) + fact('ימים שכתב/ה בהם', num(x.activeDays)) + fact('השנה הכי פעילה', x.bestYear[0] + ' (' + num(x.bestYear[1]) + ' הודעות)') + fact('השעה האהובה', x.peakHour + ':00') + fact('מילים להודעה', x.avgWords) + fact('"חחח"', num(x.haha) + ' פעמים') + fact('"מזל טוב"', num(x.mazal) + ' פעמים') + fact('הודעות אהבה ❤️', num(x.love)) + fact('שאלות ששאל/ה', num(x.questions)) + fact('לילה (00-05) / בוקר מוקדם (05-07)', x.night + ' / ' + x.early) + '</div>';
    h += '<div class="card"><h3>🔗 קשרים</h3>' + fact('עונה הכי הרבה ל', x.replyTo.map(function (r) { return esc(r[0]) + ' (' + r[1] + ')'; }).join(', ')) + fact('הכי הרבה עונים לו/ה', x.repliedBy.map(function (r) { return esc(r[0]) + ' (' + r[1] + ')'; }).join(', ')) + (x.kids.length ? fact('הנכד/ה או הילד/ה שהכי מוזכר/ת', esc(x.kids[0][0]) + ' (' + x.kids[0][1] + ' פעמים)') : '') + '</div>';
    h += '<div class="card"><h3>🗣️ הסגנון</h3>' + fact('מילים שרק הוא/היא אומר/ת', esc(x.sig.join(' · '))) + fact('אימוג\'ים אהובים', x.emoji.join(' ')) + fact('סך אימוג\'ים', num(x.emojiN)) + '</div>';
    h += '<div class="card"><h3>😂 ההודעה שהכי הצחיקה</h3><div class="quote">"' + esc(x.funniest.x) + '"</div><div class="mut small">' + fmtD(x.funniest.d) + ' · ' + x.funniest.laughs + ' תגובות צחוק</div><button class="btn ghost" data-act="peek" data-v="' + x.funniest.i + '">להקשר המלא 👀</button></div>';
    h += '<div class="card"><h3>🐣 ההודעה הראשונה</h3><div class="quote">"' + esc(x.first.x) + '"</div><div class="mut small">' + fmtD(x.first.d) + '</div><button class="btn ghost" data-act="peek" data-v="' + x.first.i + '">להקשר 👀</button></div>';
    h += '<div class="card"><h3>📜 ההודעה הכי ארוכה</h3><div class="quote">"' + esc(x.longest.x) + '"</div><div class="mut small">' + fmtD(x.longest.d) + ' · ' + x.longest.words + ' מילים</div><button class="btn ghost" data-act="peek" data-v="' + x.longest.i + '">לקרוא הכל 👀</button></div>';
    if (x.summary) h += '<div class="card"><h3>🎤 הסיכום המשעשע</h3><div>' + esc(x.summary) + '</div></div>';
    if (x.fun && x.fun.length) h += '<div class="card"><h3>🤯 נתונים מפתיעים</h3>' + x.fun.map(function (f) { return '<div class="fact fun"><span style="font-size:22px">' + f[0] + '</span><span>' + esc(f[1]) + (f[2] != null ? ' <button class="linkb" data-act="peek" data-v="' + f[2] + '">👀 להציץ</button>' : '') + '</span></div>'; }).join('') + '</div>';
    render(h);
  }
  function kidPage(k) {
    S.screen = 'kidp';
    var x = B.kids[k];
    var h = top('stats') + '<div class="hero" style="background:linear-gradient(135deg,' + col(k) + ',#ffb347)"><div class="big">🧸</div><h1 style="font-size:28px">' + esc(x.name) + '</h1><p>' + esc(x.nicks.join(' · ')) + '</p></div>';
    h += album(k);
    h += '<div class="card">' + fact('הוזכר/ה בצ\'אט', x.mentions + ' פעמים') + fact('הכי הרבה מדברים עליו/ה', x.by.map(function (b) { return esc(b[0]) + ' (' + b[1] + ')'; }).join(', ')) + (B.bday[k] ? fact('יום הולדת', B.bday[k][1] + ' ב' + MONTHS[B.bday[k][0] - 1]) : '') + fact('כינויים בצ\'אט', esc(x.nicks.join(', '))) + '</div>';
    if (x.first) h += '<div class="card"><h3>👶 האזכור הראשון</h3><div class="quote">"' + esc(x.first.x) + '"</div><div class="mut small">' + fmtD(x.first.d) + '</div><button class="btn ghost" data-act="peek" data-v="' + x.first.i + '">להקשר 👀</button></div>';
    if (x.summary) h += '<div class="card"><h3>🎤 הסיכום המשעשע</h3><div>' + esc(x.summary) + '</div></div>';
    render(h);
  }
  function peek(i) {
    S.screen = 'peek'; S.peekI = i; S.more = S.more || 0;
    render(top('stats') + chatCtx(i, S.more));
  }

  // ---------- add question ----------
  function addQ() {
    S.screen = 'add';
    var me = current();
    var h = top('home') + '<h2>✍️ הוספת שאלה</h2><p class="mut">השאלה תיכנס ל"השאלות של המשפחה" ולשאלות היומיות של כולם.</p>' +
      '<label class="field"><span>השאלה</span><textarea id="f_q" rows="2" placeholder="למשל: מה סבא אבי הכי אוהב לאכול בארוחת שישי?"></textarea></label>' +
      [1, 2, 3, 4].map(function (i) { return '<label class="field"><span>תשובה ' + i + (i === 1 ? ' (הנכונה ✅)' : (i > 2 ? ' (לא חובה)' : '')) + '</span><input id="f_o' + i + '"></label>'; }).join('') +
      '<label class="field"><span>רמז (לא חובה)</span><input id="f_h"></label>' +
      '<label class="field"><span>מה מגלים אחרי התשובה? (לא חובה)</span><input id="f_r"></label>' +
      '<label class="field" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="f_k" style="width:auto"> <span style="margin:0">מתאימה גם לילדים</span></label>' +
      '<button class="btn" data-act="saveq">הוספה</button><div class="mut small">נכתב על ידי: ' + esc(me ? nm(me) : 'לא נבחר שחקן') + '</div>';
    var mine = familyQuestions().filter(function (q) { return q.by === me; });
    if (mine.length) h += '<div class="card" style="margin-top:12px"><h3>השאלות שלך</h3>' + mine.map(function (q) { return '<div class="fact">' + esc(q.q) + '</div>'; }).join('') + '</div>';
    render(h);
  }
  function saveQ() {
    var v = function (id) { return (document.getElementById(id).value || '').trim(); };
    var q = v('f_q'), os = [v('f_o1'), v('f_o2'), v('f_o3'), v('f_o4')].filter(Boolean);
    if (!q || os.length < 2 || !v('f_o1')) { toast('צריך שאלה ולפחות שתי תשובות'); return; }
    var r = rng(q + Date.now()); var sh = shuffle(os, r);
    var item = { id: 'fq' + Date.now() + Math.floor(Math.random() * 1e4), q: q, opts: JSON.stringify(sh), ok: sh.indexOf(os[0]), hint: v('f_h'), reveal: v('f_r'), kid: document.getElementById('f_k').checked, by: current() || '', d: today() };
    var mine = load('myq', []); mine.push(item); save('myq', mine); post('question', item);
    toast('השאלה נוספה! תודה 🙏'); addQ();
  }

  // ---------- navigation history (phone back button = one screen back, scroll position kept) ----------
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  try { history.replaceState({ kn: 0 }, ''); } catch (x) {}
  var NAV = [], GAME = { splash: 1, q: 1, reveal: 1, score: 1, tl: 1, tlr: 1, pz: 1, pzr: 1, esc: 1 };
  function navKey() { var s = S.screen; if (GAME[s]) return 'game'; if (s === 'person') return 'person:' + S.personId; if (s === 'kidp') return 'kidp:' + S.kidId; if (s === 'peek') return 'peek:' + S.peekI; if (s === 'agent') return 'agent:' + S.AG.view(); return s || ''; }
  function snap() { return { k: navKey(), s: GAME[S.screen] ? 'round' : S.screen, pid: S.personId, kid: S.kidId, pi: S.peekI, more: S.more || 0, y: window.scrollY, av: S.screen === 'agent' && S.AG.view(), ap: S.screen === 'agent' && S.AG.who() }; }
  function navPush(e) { e = e || snap(); NAV.push(e); try { history.pushState({ kn: NAV.length }, ''); } catch (x) {} }
  function restore(e) {
    S.more = 0;
    if (e.s === 'person') { S.personId = e.pid; person(e.pid); }
    else if (e.s === 'kidp') { S.kidId = e.kid; kidPage(e.kid); }
    else if (e.s === 'peek') { S.more = e.more; S.personId = e.pid; S.kidId = e.kid; peek(e.pi); }
    else if (e.s === 'agent') agentShow(e.av, e.ap);
    else go(e.s || 'home');
    var y = e.y || 0, t0 = Date.now(), moved = false;
    var onUser = function () { moved = true; };
    window.addEventListener('touchstart', onUser, { once: true, passive: true }); window.addEventListener('wheel', onUser, { once: true, passive: true });
    (function again() { if (moved) return; window.scrollTo(0, y); if (Math.abs(window.scrollY - y) > 2 && Date.now() - t0 < 1500) setTimeout(again, 120); })();
  }
  window.addEventListener('popstate', function (ev) {
    if (!B) return;
    document.querySelectorAll('.splash').forEach(function (x) { x.remove(); });
    if (S.introAbort) S.introAbort();
    if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (x) {}
    jumping = 0; pausePuzzle();
    var d = ev.state && ev.state.kn || 0, e = NAV[d]; // a jump can go back several screens at once
    if (e) { NAV.length = d; restore(e); } else try { history.replaceState({ kn: NAV.length }, ''); } catch (x) {}
  });
  var jumping = 0; // a quick double tap must not go back twice
  function jump(n) { if (Date.now() - jumping < 500) return; jumping = Date.now(); history.go(n); }
  function navFind(k) { for (var i = NAV.length - 1; i >= 0; i--) if (NAV[i].k === k) return i; return -1; }
  function goBack(fallback) { if (NAV.length) jump(-1); else go(fallback || 'home'); }

  // ---------- events ----------
  function go(s) {
    S.more = 0;
    if (s !== 'round') setTimeout(checkVersion, 0);
    if (s === 'round') return resumeRound();
    if (s === 'home') return home();
    if (s === 'players') return players();
    if (s === 'games') return current() ? games() : players();
    if (s === 'board') return board();
    if (s === 'stats') return stats();
    if (s === 'add') return addQ();
    if (s === 'agent') return agentShow('hub');
  }
  document.addEventListener('pointerdown', function (e) { // a touch anywhere else closes the piece-count list
    var m = document.getElementById('pzlv'); if (m && !m.hidden && !e.target.closest('#pzlv,[data-act=pzmenu]')) m.hidden = true;
  });
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-go],[data-act]'); if (!el) return;
    if (el.closest('.intro')) return;
    if (el.getAttribute('data-act') === 'back') return goBack(el.getAttribute('data-v'));
    var tg = el.getAttribute('data-go');
    if (tg) {
      if (tg === navKey()) return window.scrollTo(0, 0);
      if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (x) {}
      var at = navFind(tg === 'round' ? 'game' : tg); if (at >= 0) return jump(at - NAV.length); // already open further back: return to it
      if (tg === 'games' && !current()) toast('קודם בוחרים מי משחק');
      pausePuzzle();
    }
    var before = snap();
    handle(el);
    var k = navKey(); if (k !== before.k && !(before.k === 'game' && k === 'game')) navPush(before);
  });
  function handle(el) {
    var g = el.getAttribute('data-go'); if (g) return go(g);
    var a = el.getAttribute('data-act'), v = el.getAttribute('data-v');
    if (a === 'pmode') { S.pmode = v; players(); }
    else if (a === 'pick') { save('me', v); S.shared = null; games(); }
    else if (a === 'hh') { S.hh = +v; S.sharedSel = B.households[+v].members.filter(function (id) { var p = player(id); return p && !p.noplay; }); players(); }
    else if (a === 'tog') { var s = S.sharedSel || []; var i = s.indexOf(v); if (i >= 0) s.splice(i, 1); else s.push(v); S.sharedSel = s; players(); }
    else if (a === 'sharedgo') { S.shared = (S.sharedSel || []).slice(); if (!current()) save('me', S.shared[0]); games(); }
    else if (a === 'len') { S.len = +v; save('len', +v); games(); }
    else if (a === 'play') startGame(v);
    else if (a === 'ag') S.AG.act(v, el);
    else if (a === 'ans') { if (S.R.ans == null) answer(+v); }
    else if (a === 'hint') { if (!S.R.hint) { S.R.hint = true; question(); } }
    else if (a === 'speak') speakQ();
    else if (a === 'next') next();
    else if (a === 'more') { if (S.screen === 'reveal') { S.R.more += 10; reveal(); } else if (S.screen === 'tlr') { S.T.more += 10; tlReveal(); } else if (S.screen === 'pzr') { S.P.more += 10; var yz = window.scrollY; pzReveal(); window.scrollTo(0, yz); } else if (S.screen === 'peek') { S.more = (S.more || 0) + 10; var y = window.scrollY; peek(S.peekI); window.scrollTo(0, y); } }
    else if (a === 'pickyr') pickYear(+v);
    else if (a === 'tlhint') { if (!S.T.hint) { S.T.hint = true; timeline(); } }
    else if (a === 'tlspeak') { var c = S.T.deck[S.T.i]; speak((c.k === 'quote' ? c.x + '. ' : '') + 'איפה זה על ציר הזמן?'); }
    else if (a === 'tlnext') tlNext();
    else if (a === 'pzhint') pzHint(v);
    else if (a === 'pzswap') pzSwap(el);
    else if (a === 'pzmenu') pzMenu();
    else if (a === 'pzpick') pzPick(el, +v);
    else if (a === 'pznext') pzNext();
    else if (a === 'bm') { S.bm = v; board(); }
    else if (a === 'bg') { S.bg = v; board(); }
    else if (a === 'person') { S.personId = v; person(v); }
    else if (a === 'kid') { S.kidId = v; kidPage(v); }
    else if (a === 'year') { S.year = +v; var y2 = window.scrollY; stats(); window.scrollTo(0, y2); }
    else if (a === 'peek') { S.more = 0; peek(+v); }
    else if (a === 'saveq') saveQ();
    else if (a === 'intro') intro();
    else if (a === 'mute') { FX.setMuted(!FX.muted()); home(); if (!FX.muted()) FX.snd.pop(); }
  }

  // ---------- new versions: an open page moves to the newest one by itself, never in the middle of a round ----------
  var VER = (function () { var s = document.querySelector('script[src*="app.js?v="]'); return s ? +s.src.split('v=')[1] : 0; })(), verNew = 0, verAt = 0;
  function applyVersion() {
    if (verNew <= VER || S.live || document.querySelector('.intro,.splash') || ['home', 'games', 'players', 'board', 'stats'].indexOf(S.screen) < 0) return;
    try {
      if (+sessionStorage.getItem('kn_ver') >= verNew) return; // already tried once, don't loop
      sessionStorage.setItem('kn_ver', verNew);
      sessionStorage.setItem('kn_back', JSON.stringify({ s: S.screen, shared: S.shared || null }));
    } catch (e) { return; }
    location.reload();
  }
  function checkVersion() {
    if (!VER || document.hidden) return;
    if (Date.now() - verAt < 60000) return applyVersion();
    verAt = Date.now();
    fetch('index.html?t=' + verAt, { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      var m = /app\.js\?v=(\d+)/.exec(t); if (m) verNew = +m[1]; applyVersion();
    }).catch(function () { });
  }
  document.addEventListener('visibilitychange', checkVersion);
  window.addEventListener('focus', checkVersion);
  setInterval(checkVersion, 5 * 60000);
  function afterUpdate() { // back to the screen (and shared players) from before the reload
    try {
      var b = JSON.parse(sessionStorage.getItem('kn_back')); sessionStorage.removeItem('kn_back');
      if (b) { S.shared = b.shared; if (b.s !== 'home') go(b.s); }
    } catch (e) { }
  }

  // ---------- boot ----------
  function noKey(msg) { $app.innerHTML = '<div class="center"><div style="font-size:60px">🔒</div><h2>כיף נס - המשחק!</h2><p class="mut">' + (msg || 'כדי להיכנס צריך את הקישור הסודי שנשלח בקבוצה המשפחתית.') + '</p></div>'; }
  function boot() {
    var ks = getKeyStr();
    if (!ks) return noKey();
    if (!window.crypto || !crypto.subtle || !window.DecompressionStream) return noKey('הדפדפן הזה ישן מדי. כדאי לעדכן את הטלפון או לפתוח בכרום/ספארי עדכני.');
    crypto.subtle.importKey('raw', b64u(ks), 'AES-GCM', false, ['decrypt']).then(function (k) {
      KEY = k;
      return fetch('data/bundle.bin', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('net'); return r.arrayBuffer(); });
    }).then(decrypt).then(gunzip).then(function (buf) {
      B = JSON.parse(new TextDecoder().decode(buf));
      B.fileIds = B.fileIds || {};
      home(); maybeIntro(); afterUpdate(); checkVersion();
      syncRemote().then(function () { if (S.screen === 'home' || S.screen === 'board') go(S.screen); });
    }).catch(function (e) { console.error(e); save('key', null); noKey('הקישור לא תקין או שהתוכן לא נטען. נסו לפתוח שוב את הקישור המקורי.'); });
  }
  window.addEventListener('online', flushOutbox);
  window.addEventListener('hashchange', function () { if (/k=/.test(location.hash)) location.reload(); });
  boot();
})();
