var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());'use strict';
// 12-01 Ping：一夫萬敵（自由模式）的戰場氣氛——兩軍混戰、妖精箭陣、血盟徽章。
//   ・盟軍（玩家職業的騎士、戰士、妖精…）和守軍（黑暗妖精）在城門前兩側互砍：有攻擊動作、會倒下、過幾秒補人。
//   ・攻城（外城門）：守方 6×6 妖精箭陣排在門洞後面（城內），守軍堵在門洞口；城門倒了才衝得進門砍箭陣（點一下弓手＝衝過去）。
//     守城反過來：你守在門洞口一夫當關，我方箭陣在門後，攻城軍在城外空地壓上來，後面是他們的 6×6 箭陣。
//     中間門洞口是 PK 的地方，兩邊的箭都射向對方要 PK 的人。
//   ・人數：電腦約 100 人（兩邊箭陣各 36、近戰各 14 上下），手機箭陣 4×4、近戰 8。倒下的人身體留 2 秒，後排再補一個人上來。
//   ・弓手站著不動像木樁。箭雨就是他們射的；
//     每砍倒 1 名回 2% 生命；箭陣人越少，箭雨越輕（全滅時只剩 4 成）。每 30 秒補 1 名弓手。
//   ・我方弓手在後排跟箭陣互射，偶爾射倒一名。
//   ・頭上有血盟徽章：我方是自己血盟的字，敵方是「守」（守城時敵方是「攻」）。
//   ・背景軍隊不能選取、不會打你、不算擊殺。只在自由模式出現。
(function (W) {var __pi=__P.e(18397);try{
  if (W.__afkSiegeCrowd) return;
  var SS = function () { return W.__afkSiegeSolo; };
  var MF = function () {var __pi=__P.e(18309);try{ try { return typeof ANIM_MANIFEST !== 'undefined' ? ANIM_MANIFEST : null; } catch (e) { return null; } }finally{__P.x(__pi)}};
  var fc = function (name, st) {var __pi=__P.e(18310);try{ var m = MF(), e = m && m['assets/anim/' + name]; return (e && e[st + '_']) || 1; }finally{__P.x(__pi)}};
  var src = function (name, st, i) {var __pi=__P.e(18311);try{ return 'assets/anim/' + name + '/' + st + '_' + i + '.png'; }finally{__P.x(__pi)}};
  var mobile = function () {var __pi=__P.e(18312);try{ try { return !!(W.GiranPartyView && GiranPartyView.mobile && GiranPartyView.mobile()); } catch (e) { return false; } }finally{__P.x(__pi)}};
  var now = function () { return performance.now(); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (a) {var __pi=__P.e(18313);try{ return a[Math.floor(Math.random() * a.length)]; }finally{__P.x(__pi)}};

  var ALLY_MELEE = ['玩家男騎士', '玩家女騎士', '玩家男戰士', '玩家女戰士', '玩家男龍騎士', '玩家王子', '玩家男黑暗妖精'];
  var ALLY_ARCH = ['玩家男妖精', '玩家女妖精'];
  var FOE_MELEE = ['黑暗妖精士兵', '黑暗妖精警衛(矛)', '黑暗妖精殘兵(劍)', '黑暗妖精殘兵(雙手劍)', '黑暗妖精巡守'];
  var FOE_ARCH = ['黑暗妖精殘兵(弓)', '黑暗妖精警衛(十字弓)'];
  var ARCH_HEAL = 0.02, ARCH_HP = 3, ARCH_RESPAWN = 30000, MELEE_RESPAWN = [2600, 4200], BODY_MS = 2000, FADE_MS = 600, REINF_MS = 1100;

  var S = null;   // 這一場的狀態
  var P = function () {var __pi=__P.e(18314);try{ try { return typeof player !== 'undefined' ? player : null; } catch (e) { return null; } }finally{__P.x(__pi)}};
  function clanChar() {var __pi=__P.e(18315);try{
    try {
      var p = P(), n = (p && (p.clanName || (p.clan && (p.clan.name || p.clan)))) || '';
      var m = typeof n === 'string' && n.match(/[^\s\d\p{P}]/u);   // 血盟名的第一個字（純數字的名字用「盟」）
      if (m) return m[0];
    } catch (e) {}
    return '盟';
  }finally{__P.x(__pi)}}
  // ── 盟徽（12-01 Ping）：現場每個血盟有自己的盟徽（底色＋一個字）；我方盟徽可以在入口改，存在角色存檔 ──
  var EM_CH = ['狼', '鷹', '龍', '夜', '血', '霸', '風', '雷', '影', '月', '炎', '獅', '虎', '鐵', '魂', '星', '櫻', '劍', '蒼', '狂'];
  var EM_BG = ['#7f1d1d', '#14532d', '#581c87', '#78350f', '#164e63', '#831843', '#3f3f46', '#365314', '#7c2d12', '#4c1d95', '#0f766e', '#713f12'];
  var MY_BG = ['#1e3a8a', '#7f1d1d', '#14532d', '#581c87', '#78350f', '#164e63', '#831843', '#3f3f46', '#0f766e', '#713f12'];
  function myEmblem() {var __pi=__P.e(18316);try{ var p = P(), e = p && p.afkEmblem; return { ch: (e && e.ch) || clanChar(), bg: (e && e.bg) || '#1e3a8a' }; }finally{__P.x(__pi)}}
  function rndClans(n, avoid) {var __pi=__P.e(18318);try{
    // 12-02 Ping：敵方盟徽改成圖案——用世界上真正的 NPC 血盟和它們的盾徽（afk-clancrest）
    var CR = W.__afkCrest; if (CR && CR.pick) return CR.pick(n).map(function (c) {var __pi=__P.e(18317);try{ return { crest: CR.of(c).url, name: c.name }; }finally{__P.x(__pi)}});
    var ch = EM_CH.filter(function (c) { return c !== avoid; }).sort(function () { return Math.random() - .5; }), bg = EM_BG.slice().sort(function () { return Math.random() - .5; }), o = [];
    for (var i = 0; i < n; i++) o.push({ ch: ch[i % ch.length], bg: bg[i % bg.length] });
    return o;
  }finally{__P.x(__pi)}}
  function editEmblem(host) {var __pi=__P.e(18325);try{
    var p = P(); if (!p) return;
    var old = host && host.querySelector('.afk-ss-emb'); if (old) { old.remove(); return; }
    var cur = myEmblem(), box = document.createElement('div'); box.className = 'afk-ss-emb';
    box.style.cssText = 'margin-top:8px;padding:8px;border:1px solid #64748b;border-radius:6px;background:rgba(15,23,42,.6);text-align:left';
    box.innerHTML = '<div style="font-size:13px;color:#e2e8f0;margin-bottom:6px">我方盟徽：一個字＋底色（攻城、守城現場顯示在我方士兵頭上）</div>'
      + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><input maxlength="1" value="' + cur.ch + '" style="width:44px;font-size:18px;text-align:center;background:#0f172a;color:#fff;border:1px solid #64748b;border-radius:4px">'
      + MY_BG.map(function (c) {var __pi=__P.e(18319);try{ return '<button type="button" data-bg="' + c + '" style="width:26px;height:26px;border-radius:4px;background:' + c + ';border:2px solid ' + (c === cur.bg ? '#fde68a' : '#475569') + '"></button>'; }finally{__P.x(__pi)}}).join('')
      + '<span class="prev" style="display:inline-block;width:26px;height:26px;border-radius:4px;font:700 16px/24px sans-serif;text-align:center;color:#fff;border:1px solid #fde68a"></span>'
      + '<button type="button" data-save="1" class="btn px-3 py-1 text-sm font-bold bg-emerald-900 border border-emerald-500 text-white">儲存</button></div>';
    var inp = box.querySelector('input'), prev = box.querySelector('.prev'), bg = cur.bg;
    var paint = function () {var __pi=__P.e(18320);try{ prev.textContent = (inp.value || '盟').slice(0, 1); prev.style.background = bg; }finally{__P.x(__pi)}};
    box.querySelectorAll('button[data-bg]').forEach(function (b) {var __pi=__P.e(18323);try{ b.onclick = function () {var __pi=__P.e(18322);try{ bg = b.getAttribute('data-bg'); box.querySelectorAll('button[data-bg]').forEach(function (x) {var __pi=__P.e(18321);try{ x.style.borderColor = x === b ? '#fde68a' : '#475569'; }finally{__P.x(__pi)}}); paint(); }finally{__P.x(__pi)}}; }finally{__P.x(__pi)}});
    inp.oninput = paint; paint();
    box.querySelector('button[data-save]').onclick = function () {var __pi=__P.e(18324);try{
      var ch = (inp.value || '').trim().slice(0, 1); if (!ch) { try { alert('請輸入一個字。'); } catch (e) {} return; }
      p.afkEmblem = { ch: ch, bg: bg }; try { if (typeof saveGame === 'function') saveGame(); } catch (e) {}
      try { if (typeof logSys === 'function') logSys('我方盟徽改成「' + ch + '」。'); } catch (e) {}
      box.remove();
    }finally{__P.x(__pi)}};
    (host || document.body).appendChild(box);
  }finally{__P.x(__pi)}}
  function css() {var __pi=__P.e(18326);try{
    if (document.getElementById('afk-ss-crowd-css')) return;
    var s = document.createElement('style'); s.id = 'afk-ss-crowd-css';
    s.textContent = '.ss-crowd{position:absolute;left:0;top:0;width:96px;height:96px;pointer-events:none}'
      + '.ss-crowd>img{display:block;width:96px;height:96px;object-fit:contain;pointer-events:none}'
      + '.ss-badge{position:absolute;left:0;top:0;z-index:66;width:17px;height:17px;border-radius:3px;font:700 11px/15px sans-serif;text-align:center;pointer-events:none;box-shadow:0 0 3px rgba(0,0,0,.8)}'
      + '.ss-badge.ally{background:#1e3a8a;color:#e0f2fe;border:1px solid #93c5fd}'
      + '.ss-badge.foe{background:#7f1d1d;color:#fee2e2;border:1px solid #fca5a5}'
      + '.ss-badge.crest{width:18px;height:22px;background:none;border:0;box-shadow:none;border-radius:0}.ss-badge.crest img{width:100%;height:100%;display:block;filter:drop-shadow(0 1px 1px rgba(0,0,0,.85))}.ss-badge.crest.sm{width:15px;height:18px}'
      + '.ss-badge.em{color:#fff;border:1px solid rgba(255,255,255,.75)}.ss-badge.sm{width:14px;height:14px;font-size:9px;line-height:12px;opacity:.9}'
      + '.ss-fx{position:absolute;left:0;top:0;z-index:68;width:84px;height:84px;margin:-42px 0 0 -42px;border-radius:50%;pointer-events:none;animation:ssBoom .6s ease-out forwards}'
      + '.ss-fx.fire{background:radial-gradient(circle,#fff7ae 0,#fb923c 35%,rgba(220,38,38,.5) 55%,rgba(220,38,38,0) 70%)}'
      + '.ss-fx.ice{background:radial-gradient(circle,#f0f9ff 0,#7dd3fc 35%,rgba(14,165,233,.45) 55%,rgba(14,165,233,0) 70%);box-shadow:0 0 0 2px rgba(186,230,253,.7) inset}'
      + '.ss-fx.heal{background:radial-gradient(circle,rgba(220,252,231,.9) 0,rgba(74,222,128,.6) 40%,rgba(22,163,74,0) 70%);animation-name:ssRise}'
      + '.ss-fx.cancel{width:90px;height:90px;margin:-45px 0 0 -45px;background:radial-gradient(circle,rgba(0,0,0,0) 40%,rgba(196,181,253,.9) 52%,rgba(124,58,237,.6) 60%,rgba(124,58,237,0) 70%)}'
      + '.ss-fx.bolt{width:16px;height:150px;margin:-150px 0 0 -8px;border-radius:8px;background:linear-gradient(180deg,rgba(254,249,195,0),#fef08a 30%,#fff 60%,#facc15);box-shadow:0 0 12px #fde047;animation-name:ssBolt;animation-duration:.45s}'
      + '@keyframes ssBoom{0%{transform:scale(.2);opacity:1}70%{opacity:.85}100%{transform:scale(1.6);opacity:0}}'
      + '@keyframes ssRise{0%{transform:translateY(10px) scale(.5);opacity:.2}40%{opacity:1}100%{transform:translateY(-30px) scale(1.2);opacity:0}}'
      + '@keyframes ssBolt{0%{opacity:0;transform:scaleY(.2);transform-origin:50% 100%}20%{opacity:1;transform:scaleY(1)}100%{opacity:0}}'
      + '.ss-arrow{position:absolute;left:0;top:0;z-index:67;width:26px;height:2px;pointer-events:none;transform-origin:0 50%;background:linear-gradient(90deg,rgba(254,240,138,0),#fde68a 60%,#fff)}';
    document.head.appendChild(s);
  }finally{__P.x(__pi)}}
  function field() {var __pi=__P.e(18327);try{ return W.GiranCombat && GiranCombat.field; }finally{__P.x(__pi)}}
  function view() {var __pi=__P.e(18328);try{ return document.getElementById('battle-view'); }finally{__P.x(__pi)}}

  // 螢幕位移（相對開場時隊長腳下）→ 找最近、還沒被用掉的可走格
  function cellsFor(targets, f, used) {var __pi=__P.e(18331);try{
    var L = f.point(P()); if (!L) return [];
    var t = f.terrain, a = t.project(L.x, L.y), floor = f.board.floor || [], out = [];
    var proj = floor.map(function (c) {var __pi=__P.e(18329);try{ var p = t.project(c[0], c[1]); return [c, p[0] - a[0], p[1] - a[1]]; }finally{__P.x(__pi)}});
    targets.forEach(function (tg) {var __pi=__P.e(18330);try{
      var best = null, bd = 46 * 46;
      for (var i = 0; i < proj.length; i++) {
        var q = proj[i], k = q[0][0] + ',' + q[0][1]; if (used[k]) continue;
        if (Math.abs(q[1]) < 70 && Math.abs(q[2]) < 70) continue;   // 隊長身邊留空
        var dx = q[1] - tg[0], dy = q[2] - tg[1], d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = q[0]; }
      }
      if (best) { used[best[0] + ',' + best[1]] = 1; out.push(best); } else out.push(null);
    }finally{__P.x(__pi)}});
    return out;
  }finally{__P.x(__pi)}}
  function makeUnit(side, role, name, cell, flip, em) {var __pi=__P.e(18332);try{
    var v = view(); if (!v || !cell) return null;
    var node = document.createElement('div'); node.className = 'dm-placed ss-crowd';
    var img = document.createElement('img'); img.className = 'pet-body'; img.alt = ''; img.setAttribute('aria-hidden', 'true');
    if (flip) node.style.transform = 'scaleX(-1)';
    node.appendChild(img); v.appendChild(node);
    var badge = document.createElement('div'); badge.className = 'ss-badge ' + (side === 'ally' ? 'ally' : 'foe'); badge.textContent = side === 'ally' ? S.allyMark : S.foeMark;
    if (em && em.crest) { badge.className = 'ss-badge crest' + (side === 'clan' ? ' sm' : ''); badge.textContent = ''; var ci = document.createElement('img'); ci.src = em.crest; ci.alt = ''; badge.appendChild(ci); if (em.name) badge.title = em.name; }
    else if (em) { badge.className = 'ss-badge em' + (side === 'clan' ? ' sm' : ''); badge.textContent = em.ch; badge.style.background = em.bg; }
    v.appendChild(badge);
    var u = { side: side, role: role, name: name, cell: cell, node: node, img: img, badge: badge, st: 'idle', fr: 0, ft: 0, next: now() + rnd(0, 1500), hp: role === 'archer' ? ARCH_HP : 1, dead: false, deadAt: 0, back: 0, src: '' };
    setPose(u, 'idle'); return u;
  }finally{__P.x(__pi)}}
  function setPose(u, st) {var __pi=__P.e(18333);try{ u.st = st; u.fr = 0; u.ft = now(); u.n = fc(u.name, st); show(u); }finally{__P.x(__pi)}}
  function show(u) {var __pi=__P.e(18334);try{ var s = src(u.name, u.st, u.fr); if (u.src !== s) { u.src = s; u.img.src = s; } }finally{__P.x(__pi)}}
  function kill(u, why) {var __pi=__P.e(18335);try{
    if (u.dead) return; u.dead = true; u.deadAt = now(); setPose(u, 'death');
    if (u.role === 'archer' && u.side === 'foe') {
      S.archDead++; u.back = 0;   // 弓手不自己復活，由補員計時補
      if (why === 'player') {
        S.cut++;
        try { if (SS() && SS().onArch) SS().onArch(); } catch (e) {}
        // 12-01 Ping：每砍倒 1 名弓手回 2% 生命（直接回，不吃攻城的治療減半）
        var p = P(), heal = 0;
        try { if (p && !p.dead && p.mhp > 0) { heal = Math.min(p.mhp - p.hp, Math.round(p.mhp * ARCH_HEAL)); if (heal > 0) p.hp += heal; } } catch (e) {}
        say('砍倒一名妖精弓手' + (heal > 0 ? '，回復 ' + heal.toLocaleString() + ' 生命' : '') + '，箭陣剩 ' + aliveArch() + ' 人。');
      }
    } else u.back = now() + rnd(MELEE_RESPAWN[0], MELEE_RESPAWN[1]);
  }finally{__P.x(__pi)}}
  // 倒下的人身體留 2 秒，之後從後排補一個人上來（從後方 3 格滑到原本的位置）
  function revive(u) {var __pi=__P.e(18336);try{
    u.dead = false; u.hp = u.role === 'archer' ? ARCH_HP : 1; u.node.style.opacity = ''; u.badge.style.display = ''; setPose(u, 'idle');
    if (u.role === 'melee' && S && S.front) { var dir = u.cell[1] >= S.front ? 1 : -1; u.slide = { from: [u.cell[0], u.cell[1] + dir * 3], t0: now() }; u.next = now() + REINF_MS; }
  }finally{__P.x(__pi)}}
  function aliveArch() {var __pi=__P.e(18337);try{ return S ? S.foeArch.filter(function (u) { return !u.dead; }).length : 0; }finally{__P.x(__pi)}}
  function say(t) {var __pi=__P.e(18338);try{ try { if (typeof logCombat === 'function') logCombat('<span class="text-amber-300">' + t + '</span>', 'player-heavy'); } catch (e) {} }finally{__P.x(__pi)}}

  // 三重矢：一次三支，稍微錯開（12-01 Ping：兩邊都瘋狂放三重矢，純畫面）
  function triple(sh, tg, toPos) {var __pi=__P.e(18341);try{
    var to = toPos || posOf(tg), from = posOf(sh);
    [0, 1, 2].forEach(function (k) {var __pi=__P.e(18340);try{ setTimeout(function () {var __pi=__P.e(18339);try{ if (S) arrow(from, { cell: to.cell, up: to.up + (k - 1) * 10 }); }finally{__P.x(__pi)}}, k * 60); }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}
  function arrow(from, to) {var __pi=__P.e(18342);try{
    var v = view(); if (!v || !from || !to) return;
    var el = document.createElement('div'); el.className = 'ss-arrow'; v.appendChild(el);
    S.arrows.push({ el: el, from: from, to: to, t0: now(), dur: rnd(260, 380) });
  }finally{__P.x(__pi)}}
  // 法術特效（12-01 Ping：場上要有各種技能施放特效；純畫面，沒有傷害）
  var FX_MAX = function () { return mobile() ? 6 : 24; };
  function spell(kind, cell, up) {var __pi=__P.e(18344);try{
    var v = view(), f = field(); if (!v || !f || !cell || (S && S.fx.length >= FX_MAX())) return;
    var p = f.terrain.project(cell[0], cell[1]), el = document.createElement('div');
    el.className = 'ss-fx ' + kind; el.style.translate = Math.round(p[0]) + 'px ' + Math.round(p[1] - (up == null ? 40 : up)) + 'px';
    v.appendChild(el); if (S) S.fx.push(el);
    setTimeout(function () {var __pi=__P.e(18343);try{ try { el.remove(); } catch (e) {} if (S) { var i = S.fx.indexOf(el); if (i >= 0) S.fx.splice(i, 1); } }finally{__P.x(__pi)}}, 700);
  }finally{__P.x(__pi)}}
  function posOf(u) { return { cell: u.cell, up: 52 }; }
  function playerPos() {var __pi=__P.e(18345);try{ var f = field(), L = f && f.point(P()); return L ? { cell: [L.x, L.y], up: 48 } : null; }finally{__P.x(__pi)}}

  // ── 12-01 Ping：戰場改到肯特「外城門」（南側城牆，門洞 x 33150～33153、牆在 y 32805～32806，兩側是門樓）。
  //   兩邊的箭陣排在各自後方（見 layout），中間門洞口是 PK 的地方。
  var GATE = { door: [33151, 32806], gateMob: [33151, 32807], wallY: 32805,
    wallXs: [33148, 33155, 33146, 33157, 33144, 33159, 33142, 33161, 33140, 33163, 33138, 33165, 33136, 33167, 33134, 33169],
    behind: [[33150, 32802], [33152, 32802], [33149, 32801], [33153, 32801], [33151, 32800], [33148, 32800]] };
  var KENT = { door: GATE.door, landing: [33151, 32810] };   // 舊名留著（別的檔案可能還在讀）
  // 一塊矩形站位，離城門中線近的排前面
  function rect(x0, x1, y0, y1, step) {var __pi=__P.e(18347);try{
    var o = []; step = step || 1;
    for (var y = y0; y <= y1; y++) for (var x = x0 + ((y - y0) % 2 && step > 1 ? 1 : 0); x <= x1; x += step) o.push([x, y]);
    return o.sort(function (a, b) {var __pi=__P.e(18346);try{ return (Math.abs(a[0] - GATE.door[0]) - Math.abs(b[0] - GATE.door[0])) || (a[1] - b[1]); }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}
  function wallLine(n) {var __pi=__P.e(18348);try{ return GATE.wallXs.slice(0, n).map(function (x) { return [x, GATE.wallY]; }); }finally{__P.x(__pi)}}
  // 12-01 Ping：「後面都是牆，妖精站牆上射不到外面」→ 兩邊各在自己後方排一個大箭陣（電腦 6×6、手機 4×4），
  //   中間（門洞口一帶）是衝進去 PK 的地方；兩邊的箭都射向對方要 PK 的人，你要扛著箭陣壓力打。
  //   守方箭陣在門洞後面的空地（城內），攻方箭陣在城外空地；近戰兩邊各一排擠在門洞口互砍。
  function grid(cx, y0, cols, rows) {var __pi=__P.e(18349);try{ var o = [], x0 = cx - Math.floor(cols / 2); for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) o.push([x0 + c, y0 + r]); return o; }finally{__P.x(__pi)}}
  function layout(def, half) {var __pi=__P.e(18353);try{
    var g = half ? 4 : 6, mel = half ? 8 : 14;
    var inner = grid(GATE.door[0], half ? 32798 : 32796, g, g);    // 門洞後面（城內）6×6
    var outer = grid(GATE.door[0], 32821, g, g);                     // 城外空地 6×6
    var big = half ? grid(GATE.door[0], 32797, 5, 5) : grid(GATE.door[0], 32793, 9, 9);   // 攻城：守方 9×9 箭陣（手機 5×5）
    var gs = half ? 3 : 5, three = [33141, 33151, 33161].map(function (x) { return grid(x, 32821, gs, gs); });   // 守城：城外三團（電腦 5×5×3、手機 3×3×3）
    // 現場其他血盟：兩兩互砍（假裝搶位置）、後面排隊
    var pairs = [[[33126, 32815], [33129, 32818]], [[33172, 32815], [33175, 32818]], [[33122, 32827], [33125, 32830]], [[33178, 32827], [33181, 32830]]].slice(0, half ? 2 : 4);
    var queues = [[33136, 32830], [33166, 32830], [33151, 32836]].slice(0, half ? 1 : 3);
    var sq = half ? 4 : 7, squads = [];
    var block2 = function (a, n, w) {var __pi=__P.e(18350);try{ var o = []; for (var i = 0; i < n; i++) o.push([a[0] + i % w, a[1] + Math.floor(i / w)]); return o; }finally{__P.x(__pi)}};
    pairs.forEach(function (pr) {var __pi=__P.e(18351);try{ squads.push({ cells: block2(pr[0], sq, 4), flip: false }); squads.push({ cells: block2(pr[1], sq, 4), flip: true }); }finally{__P.x(__pi)}});
    queues.forEach(function (q) {var __pi=__P.e(18352);try{ squads.push({ cells: block2(q, half ? 4 : 8, 2), flip: !def, queue: true }); }finally{__P.x(__pi)}});
    if (!def) return {   // 攻城：守軍 9×9 箭陣在門後、守軍堵門洞口；你在中間；盟軍近戰在你後面，盟軍箭陣在更後面
      foeArch: big, foeArchFlip: false, archGroups: null,
      foeMelee: rect(33145, 33157, 32810, 32812).slice(0, mel), foeFlip: false,
      allyMelee: rect(33144, 33158, 32815, 32817).slice(0, mel), allyFlip: false,   // 12-02：玩家圖原本面向左下（朝城牆），不要翻
      allyArch: outer, allyArchFlip: false, squads: squads,
      start: [33151, 32813], front: 32813 };
    return {   // 守城：你守門洞口；我方近戰在你兩側、我方箭陣在門後；攻城軍近戰壓上來，他們的箭陣在城外分三團
      allyArch: inner, allyArchFlip: false,
      allyMelee: [[33148, 32810], [33154, 32810], [33147, 32811], [33155, 32811], [33149, 32809], [33153, 32809], [33150, 32808], [33152, 32808], [33146, 32812], [33156, 32812], [33145, 32811], [33157, 32811], [33149, 32807], [33153, 32807]].slice(0, half ? 6 : 12), allyFlip: false,
      foeMelee: rect(33143, 33159, 32813, 32815).slice(0, mel + 4), foeFlip: true,
      foeArch: [].concat.apply([], three), foeArchFlip: true, archGroups: three.map(function (g2) { return g2.length; }), squads: squads,
      start: [33151, 32810], front: 32812 };
  }finally{__P.x(__pi)}}
  function world() {var __pi=__P.e(18354);try{ var f = field(); return f && f.terrain && f.terrain.world; }finally{__P.x(__pi)}}
  function walkable(x, y) {var __pi=__P.e(18355);try{
    var w = world(); if (!w || !w.map || !w.map.d) return true;
    var d = w.map.d, lx = x - d.gameX0, ly = y - d.gameY0;
    try { var rg = w.regionAt(lx, ly); if (!rg || !rg.ready) return true; return !!w.pass(lx, ly); } catch (e) { return true; }   // 鏡頭外還沒載入的地形當成空地（城外大多是空地）
  }finally{__P.x(__pi)}}
  // 站位格：走得到、沒被用掉；擋到就往旁邊 2 格內找
  function snap(c, used) {var __pi=__P.e(18356);try{
    for (var r = 0; r <= 2; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      var x = c[0] + dx, y = c[1] + dy, key = x + ',' + y;
      if (!used[key] && walkable(x, y)) { used[key] = 1; return [x, y]; }
    }
    return null;
  }finally{__P.x(__pi)}}
  function cellsAt(targets, f, used, avoid, fixed) {var __pi=__P.e(18358);try{
    var out = [];
    targets.forEach(function (c) {var __pi=__P.e(18357);try{
      if (avoid && Math.max(Math.abs(c[0] - avoid[0]), Math.abs(c[1] - avoid[1])) <= 1) return;   // 隊長身邊留空
      if (fixed) { var key = c[0] + ',' + c[1]; if (!used[key]) { used[key] = 1; out.push(c.slice()); } return; }   // 城牆上的弓手：站在牆頭
      var q = snap(c, used); if (q) out.push(q);
    }finally{__P.x(__pi)}});
    return out;
  }finally{__P.x(__pi)}}
  // 真正會打你的敵人從哪裡冒出來：攻城＝門洞口（堵門的守軍）；守城＝門前空地（衝上來的攻城軍）
  function spawnCell(mode) {var __pi=__P.e(18359);try{
    var x = GATE.door[0] - 2 + Math.floor(Math.random() * 5), y = mode === 'def' ? 32813 + Math.floor(Math.random() * 2) : 32811 + Math.floor(Math.random() * 2);
    for (var i = 0; i < 6 && !walkable(x, y); i++) x += (x < GATE.door[0] ? 1 : -1);
    return [x, y];
  }finally{__P.x(__pi)}}
  function gateCell() { return GATE.gateMob.slice(); }
  function build() {var __pi=__P.e(18362);try{
    var f = field(); if (!f) return false;
    css();
    var half = mobile(), r = SS().run, def = r && r.mode === 'def', L = layout(def, half);
    S = { built: true, mode: r && r.mode, units: [], foeArch: [], allyArch: [], melee: [], arrows: [], archDead: 0, cut: 0,
      allyMark: clanChar(), foeMark: def ? '攻' : '守', nextArchBack: now() + ARCH_RESPAWN, nextAllyShot: now() + 1500, nextFoeShot: now() + 2200,
      nextClash: now() + 800, lastVolleys: r ? r.volleys : 0, lastHit: 0, maxArch: 1, gateOpen: !!def, told: false, front: L.front, mor: !!(r && r.mor), start: L.start.slice() };
    S.fx = [];
    S.myEm = myEmblem(); S.clans = rndClans(half ? 6 : (def ? 10 : 9), S.myEm.ch);
    // 隊長站位：守城＝台階；攻城＝盟軍方陣前面
    var start = L.start.slice();
    try { if (f.relocate) f.relocate(start.slice()); } catch (e) {}
    var add = function (cells, side, role, names, flip, list, emf, queue) {var __pi=__P.e(18361);try{ cells.forEach(function (c, i) {var __pi=__P.e(18360);try{ var u = makeUnit(side, role, pick(names), c, flip, emf ? emf(i) : null); if (u) { if (queue) u.queue = true; list.push(u); S.units.push(u); } }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};
    // 城牆上的弓手直接放（固定格）；地上的方陣要等換位後的可走格算好（下一幀）再放
    S.pending = { L: L, def: def, start: start, add: add, tries: 0 };
    S.maxArch = S.foeArch.length || 1;
    return true;
  }finally{__P.x(__pi)}}
  function placeGround() {var __pi=__P.e(18367);try{
    var q = S && S.pending, f = field(); if (!q || !f) return;
    var floor = f.board && f.board.floor || [];
    var w = world(), d = w && w.map && w.map.d;
    var ok = d && w.regionAt && [[GATE.door[0], 32797], [GATE.door[0], 32814]].every(function (c) {var __pi=__P.e(18363);try{ var r = w.regionAt(c[0] - d.gameX0, c[1] - d.gameY0); return r && r.ready; }finally{__P.x(__pi)}});
    if (!ok && ++q.tries < 40) return;   // 城門一帶的地形還沒載好，等下一次
    S.pending = null;
    var L = q.L, used = {}; used[q.start[0] + ',' + q.start[1]] = 1;
    used[GATE.gateMob[0] + ',' + GATE.gateMob[1]] = 1;
    var C = S.clans, mine = function () { return S.myEm; };
    // 敵方盟徽：攻城＝守城方一個盟；守城＝攻城軍好幾個盟（箭陣三團各一個盟，近戰混著）
    var foeArchEm = q.def && L.archGroups ? function (i) {var __pi=__P.e(18364);try{ var k = 0, n = 0; while (k < L.archGroups.length - 1 && i >= n + L.archGroups[k]) { n += L.archGroups[k]; k++; } return C[k % C.length]; }finally{__P.x(__pi)}} : function () { return C[0]; };
    var foeMelEm = q.def ? function () {var __pi=__P.e(18365);try{ return C[Math.floor(Math.random() * Math.min(4, C.length))]; }finally{__P.x(__pi)}} : function () { return C[0]; };
    q.add(cellsAt(L.foeArch, f, used, q.start), 'foe', 'archer', FOE_ARCH, L.foeArchFlip, S.foeArch, foeArchEm);
    q.add(cellsAt(L.allyArch, f, used, q.start), 'ally', 'archer', ALLY_ARCH, L.allyArchFlip, S.allyArch, mine);
    q.add(cellsAt(L.foeMelee, f, used, q.start), 'foe', 'melee', FOE_MELEE, L.foeFlip, S.melee, foeMelEm);
    q.add(cellsAt(L.allyMelee, f, used, q.start), 'ally', 'melee', ALLY_MELEE, L.allyFlip, S.melee, mine);
    // 其他血盟：兩兩互砍、排隊（背景，不算擊殺）
    (L.squads || []).forEach(function (sqd, k) {var __pi=__P.e(18366);try{
      var em = C[(k + (q.def ? 4 : 1)) % C.length], names = Math.random() < 0.5 ? ALLY_MELEE : FOE_MELEE;
      q.add(cellsAt(sqd.cells, f, used, q.start), 'clan', 'melee', names, sqd.flip, S.melee, function () { return em; }, sqd.queue);
    }finally{__P.x(__pi)}});
    S.maxArch = S.foeArch.length || 1;
  }finally{__P.x(__pi)}}
  function clear() {var __pi=__P.e(18369);try{
    if (!S) return;
    S.units.forEach(function (u) {var __pi=__P.e(18368);try{ try { u.node.remove(); u.badge.remove(); } catch (e) {} }finally{__P.x(__pi)}});
    S.arrows.forEach(function (a) { try { a.el.remove(); } catch (e) {} });
    (S.fx || []).forEach(function (el) { try { el.remove(); } catch (e) {} });
    S = null;
  }finally{__P.x(__pi)}}

  // 12-02 效能：沒有一夫萬敵戰場時不跑每幀迴圈（開場 build 時才啟動）
  var rafOn = false;
  function startFrames() {var __pi=__P.e(18370);try{ if (!rafOn) { rafOn = true; requestAnimationFrame(frame); } }finally{__P.x(__pi)}}
  function frame() {var __pi=__P.e(18371);try{
    if (!S) { rafOn = false; return; }
    requestAnimationFrame(frame);
    var f = field(); if (!f || !f.ready || !f.ready()) return;
    var t = f.terrain, H = t.height || 1, tn = now();
    // 動畫＋位置
    for (var i = 0; i < S.units.length; i++) {
      var u = S.units[i];
      if (tn - u.ft >= 100) {
        u.ft = tn;
        if (u.st === 'death') { if (u.fr < u.n - 1) u.fr++; }
        else if (u.fr < u.n - 1) u.fr++;
        else if (u.st === 'attack' || u.st === 'hurt') { u.st = 'idle'; u.fr = 0; u.n = fc(u.name, 'idle'); }
        else u.fr = 0;
        show(u);
      }
      if (u.dead) {
        var gone = tn - u.deadAt;
        if (gone > BODY_MS) { var op = Math.max(0, 1 - (gone - BODY_MS) / FADE_MS); u.node.style.opacity = String(op); u.badge.style.display = op > 0 ? '' : 'none'; }
        if (u.back && tn >= u.back) { if (S.mor && S.gateOpen && u.side === 'foe' && u.role === 'melee') u.back = tn + 1000; else revive(u); }   // 12-02：衝陣期間堵門的敵兵不補人
      } else if (u.st === 'idle' && tn >= u.next) {
        if (u.role === 'melee' && !u.queue) { setPose(u, 'attack'); u.next = tn + rnd(600, 1500); }
        else u.next = tn + rnd(800, 1600);
      }
      var cx = u.cell[0], cy = u.cell[1];
      if (u.slide) { var sk = (tn - u.slide.t0) / REINF_MS; if (sk >= 1) u.slide = null; else { cx = u.slide.from[0] + (cx - u.slide.from[0]) * sk; cy = u.slide.from[1] + (cy - u.slide.from[1]) * sk; } }
      var p = t.project(cx, cy), x = Math.round(p[0]), y = Math.round(p[1]);
      u.node.style.translate = (x - 48) + 'px ' + (y - 88) + 'px';
      u.node.style.setProperty('z-index', String(4 + Math.max(0, Math.min(60, Math.floor(60 * y / H)))), 'important');
      u.badge.style.translate = (x - 8) + 'px ' + (y - 104) + 'px';
    }
    // 箭
    for (var j = S.arrows.length - 1; j >= 0; j--) {
      var a = S.arrows[j], k = (tn - a.t0) / a.dur;
      if (k >= 1) { a.el.remove(); S.arrows.splice(j, 1); continue; }
      var p0 = t.project(a.from.cell[0], a.from.cell[1]), p1 = t.project(a.to.cell[0], a.to.cell[1]);
      var x0 = p0[0], y0 = p0[1] - a.from.up, x1 = p1[0], y1 = p1[1] - a.to.up, ang = Math.atan2(y1 - y0, x1 - x0);
      var x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 26;
      a.el.style.translate = x + 'px ' + y + 'px'; a.el.style.rotate = ang + 'rad';
    }
  }finally{__P.x(__pi)}}
  // 戰況（每 0.3 秒）
  function think() {var __pi=__P.e(18387);try{
    if (!S) return;
    if (S.pending) { try { placeGround(); } catch (e) {} }
    var r = SS() && SS().run, f = field(), tn = now();
    if (!r || !f) return;
    var aliveF = S.foeArch.filter(function (u) { return !u.dead; }), aliveA = S.allyArch.filter(function (u) { return !u.dead; });
    // 箭雨＝箭陣射的：每次箭雨畫幾支箭飛向你
    if (r.volleys !== S.lastVolleys) {
      S.lastVolleys = r.volleys; var pp = playerPos();
      aliveF.slice().sort(function () { return Math.random() - .5; }).slice(0, Math.min(mobile() ? 6 : 14, aliveF.length)).forEach(function (u, i) {var __pi=__P.e(18373);try{
        setTimeout(function () {var __pi=__P.e(18372);try{ if (S && !u.dead) { setPose(u, 'attack'); triple(u, null, pp); } }finally{__P.x(__pi)}}, i * 70);
      }finally{__P.x(__pi)}});
    }
    // 兩邊箭陣射向中間要 PK 的人：我方箭陣射敵方近戰，敵方箭陣射我方近戰（射你的是上面的箭雨）
    var meleeOf = function (side) {var __pi=__P.e(18375);try{ return S.melee.filter(function (u) {var __pi=__P.e(18374);try{ return u.side === side && !u.dead && !u.slide; }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};
    var salvo = function (shooters, targets, key) {var __pi=__P.e(18380);try{
      if (tn < S[key] || !shooters.length || !targets.length) return;
      S[key] = tn + (mobile() ? rnd(300, 600) : rnd(180, 360));
      if (S.arrows.length > (mobile() ? 36 : 180)) return;   // 同時在飛的箭太多就這一輪先不射（省效能）
      var n = Math.min(shooters.length, mobile() ? 3 + Math.floor(Math.random() * 3) : 6 + Math.floor(Math.random() * 6));
      shooters.slice().sort(function () { return Math.random() - .5; }).slice(0, n).forEach(function (sh, i) {var __pi=__P.e(18379);try{
        var tg = pick(targets);
        setTimeout(function () {var __pi=__P.e(18378);try{
          if (!S || sh.dead) return; setPose(sh, 'attack');
          setTimeout(function () {var __pi=__P.e(18377);try{ if (!S) return; triple(sh, tg); setTimeout(function () {var __pi=__P.e(18376);try{ if (!S || tg.dead) return; if (Math.random() < 0.12) kill(tg); else setPose(tg, 'hurt'); }finally{__P.x(__pi)}}, 330); }finally{__P.x(__pi)}}, 200);
        }finally{__P.x(__pi)}}, i * 90);
      }finally{__P.x(__pi)}});
    }finally{__P.x(__pi)}};
    // 法術：兩邊（和旁邊互砍的血盟）一直有人施法，火球、冰矛、雷擊、治癒輪流放（純畫面）
    if (tn >= (S.nextSpell || 0)) {
      S.nextSpell = tn + (mobile() ? rnd(700, 1200) : rnd(220, 420));
      var casters = S.units.filter(function (u) { return !u.dead && !u.queue; });
      for (var cn = mobile() ? 1 : 3; cn > 0 && casters.length; cn--) (function () {var __pi=__P.e(18384);try{
        var c = pick(casters), kinds = ['fire', 'ice', 'bolt', 'fire', 'ice', 'heal'], k = pick(kinds);
        var foes = S.units.filter(function (u) {var __pi=__P.e(18381);try{ return !u.dead && u.side !== c.side; }finally{__P.x(__pi)}}), friends = S.units.filter(function (u) {var __pi=__P.e(18382);try{ return !u.dead && u.side === c.side; }finally{__P.x(__pi)}});
        var tg = k === 'heal' ? pick(friends) : pick(foes.length ? foes : casters);
        if (tg) { setPose(c, fc(c.name, 'skill') > 1 ? 'skill' : 'attack'); setTimeout(function () {var __pi=__P.e(18383);try{ if (S) spell(k, tg.cell, k === 'heal' ? 30 : 44); }finally{__P.x(__pi)}}, 120 + Math.random() * 200); }
      }finally{__P.x(__pi)}})();
    }
    salvo(aliveA, meleeOf('foe'), 'nextAllyShot');
    salvo(aliveF, meleeOf('ally'), 'nextFoeShot');
    // 兩側混戰：偶爾有人倒下（之後補人）
    if (tn >= S.nextClash) {
      S.nextClash = tn + rnd(350, 800);
      var live = S.melee.filter(function (u) {var __pi=__P.e(18385);try{ return !u.dead && !u.slide && !u.queue; }finally{__P.x(__pi)}});
      if (live.length && Math.random() < 0.4) kill(pick(live)); else if (live.length) setPose(pick(live), 'hurt');
    }
    // 箭陣補員
    if (tn >= S.nextArchBack) {
      S.nextArchBack = tn + ARCH_RESPAWN;
      var down = S.foeArch.filter(function (u) {var __pi=__P.e(18386);try{ return u.dead && tn - u.deadAt > 2500; }finally{__P.x(__pi)}});
      if (down.length) revive(pick(down));
    }
    // 衝進箭陣：隊長貼著弓手就砍得倒（像木樁）
    // 攻城：城門倒了（打到守門將）才衝得上城牆砍箭陣
    if (r.mor) S.gateOpen = r.openUntil > ((typeof state !== 'undefined' && state && state.ticks) || 0);
    else if (!S.gateOpen && r.stage >= 2) { S.gateOpen = true; if (!S.told) { S.told = true; say('外城門倒了！衝進門洞，把門後的妖精箭陣砍下來。'); } }
    var L = f.point(P()), reach = S.mode === 'def' ? 2 : 5;
    if (L && S.gateOpen && !P().dead && tn - S.lastHit >= 300) {
      for (var i = 0; i < aliveF.length; i++) {
        var u = aliveF[i];
        if (Math.max(Math.abs(u.cell[0] - L.x), Math.abs(u.cell[1] - L.y)) <= reach) {
          S.lastHit = tn; u.hp--; if (u.hp <= 0) kill(u, 'player'); else setPose(u, 'hurt'); break;
        }
      }
    }
  }finally{__P.x(__pi)}}
  setInterval(think, 300);

  // 點弓手＝衝過去
  document.addEventListener('click', function (e) {var __pi=__P.e(18390);try{
    if (!S) return;
    var v = view(), f = field(); if (!v || !f || !f.walkTo || !v.contains(e.target)) return;
    var rc = v.getBoundingClientRect(), k = (v.offsetWidth || rc.width) / (rc.width || 1);
    var mx = (e.clientX - rc.left) * k, my = (e.clientY - rc.top) * k, best = null, bd = 50 * 50;
    S.foeArch.forEach(function (u) {var __pi=__P.e(18388);try{
      if (u.dead) return; var p = f.terrain.project(u.cell[0], u.cell[1]), dx = p[0] - mx, dy = p[1] - 40 - my, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = u; }
    }finally{__P.x(__pi)}});
    if (best && S.gateOpen) {
      // 攻城：走到城牆內側（門洞後的空地）去砍；守城：走到箭陣前面
      var c = best.cell, goal = S.mode === 'def' ? snap([c[0], c[1] - 1], {}) : snap([c[0], c[1] + 1], {});
      // 12-02 Ping：衝陣只有 15 秒，用走的到不了箭陣——點弓手直接衝到他面前（衝鋒），身上一道光
      if (goal) setTimeout(function () {var __pi=__P.e(18389);try{ try { var pp = playerPos(); if (f.relocate) f.relocate(goal.slice()); else f.walkTo(goal); if (pp) spell('heal', pp.cell, 30); spell('bolt', goal, 44); } catch (er) {} }finally{__P.x(__pi)}}, 0);
    }
  }finally{__P.x(__pi)}}, true);

  // 開場／收場：看一夫萬敵有沒有在跑、是不是自由模式
  setInterval(function () {var __pi=__P.e(18391);try{
    var s = SS(), r = s && s.run, f = field();
    var on = !!(r && f && typeof mapState !== 'undefined' && mapState.current === s.MAP && f.map === s.MAP && f.ready && f.ready());
    if (on && !S) { try { build(); startFrames(); } catch (e) { console.warn('[siege-crowd]', e); clear(); } }
    else if (!on && S && !(r && typeof mapState !== 'undefined' && mapState.current === s.MAP)) clear();
  }finally{__P.x(__pi)}}, 500);

  W.__afkSiegeCrowd = {
    // 箭雨強度：箭陣全員 1 倍，全滅剩 0.4 倍；沒有箭陣（舊版次元畫面）＝1
    volleyMult: function () {var __pi=__P.e(18392);try{ if (!S || !S.foeArch.length) return 1; return 0.4 + 0.6 * aliveArch() / S.maxArch; }finally{__P.x(__pi)}},
    get state() { return S; }, build: build, clear: clear, spawnCell: spawnCell, gateCell: gateCell, layout: layout, GATE: GATE, editEmblem: editEmblem, myEmblem: myEmblem,
    spellAtPlayer: function (kind) {var __pi=__P.e(18393);try{ if (!S) return; var pp = playerPos(); if (pp) spell(kind || 'cancel', pp.cell, 44); }finally{__P.x(__pi)}},
    startCell: function (mode) {var __pi=__P.e(18394);try{ return mode === 'def' ? [33151, 32810] : [33151, 32813]; }finally{__P.x(__pi)}},
    // 開門瞬間：門洞口的守軍（背景）倒一片，看得出防線被打開
    clearFront: function () {var __pi=__P.e(18396);try{ if (!S) return; S.melee.forEach(function (u) {var __pi=__P.e(18395);try{ if (u.side === 'foe' && !u.dead) kill(u); }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}}   // 12-02 Ping：衝陣時門口的敵兵全部倒下
  };
}finally{__P.x(__pi)}})(window);
