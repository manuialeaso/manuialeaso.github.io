'use strict';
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
(function (W) {
  if (W.__afkSiegeCrowd) return;
  var SS = function () { return W.__afkSiegeSolo; };
  var MF = function () { try { return typeof ANIM_MANIFEST !== 'undefined' ? ANIM_MANIFEST : null; } catch (e) { return null; } };
  var fc = function (name, st) { var m = MF(), e = m && m['assets/anim/' + name]; return (e && e[st + '_']) || 1; };
  var src = function (name, st, i) { return 'assets/anim/' + name + '/' + st + '_' + i + '.png'; };
  var mobile = function () { try { return !!(W.GiranPartyView && GiranPartyView.mobile && GiranPartyView.mobile()); } catch (e) { return false; } };
  var now = function () { return performance.now(); };
  var rnd = function (a, b) { return a + Math.random() * (b - a); };
  var pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };

  var ALLY_MELEE = ['玩家男騎士', '玩家女騎士', '玩家男戰士', '玩家女戰士', '玩家男龍騎士', '玩家王子', '玩家男黑暗妖精'];
  var ALLY_ARCH = ['玩家男妖精', '玩家女妖精'];
  var FOE_MELEE = ['黑暗妖精士兵', '黑暗妖精警衛(矛)', '黑暗妖精殘兵(劍)', '黑暗妖精殘兵(雙手劍)', '黑暗妖精巡守'];
  var FOE_ARCH = ['黑暗妖精殘兵(弓)', '黑暗妖精警衛(十字弓)'];
  var ARCH_HEAL = 0.02, ARCH_HP = 3, ARCH_RESPAWN = 30000, MELEE_RESPAWN = [2600, 4200], BODY_MS = 2000, FADE_MS = 600, REINF_MS = 1100;

  var S = null;   // 這一場的狀態
  var P = function () { try { return typeof player !== 'undefined' ? player : null; } catch (e) { return null; } };
  function clanChar() {
    try {
      var p = P(), n = (p && (p.clanName || (p.clan && (p.clan.name || p.clan)))) || '';
      var m = typeof n === 'string' && n.match(/[^\s\d\p{P}]/u);   // 血盟名的第一個字（純數字的名字用「盟」）
      if (m) return m[0];
    } catch (e) {}
    return '盟';
  }
  function css() {
    if (document.getElementById('afk-ss-crowd-css')) return;
    var s = document.createElement('style'); s.id = 'afk-ss-crowd-css';
    s.textContent = '.ss-crowd{position:absolute;left:0;top:0;width:96px;height:96px;pointer-events:none}'
      + '.ss-crowd>img{display:block;width:96px;height:96px;object-fit:contain;pointer-events:none}'
      + '.ss-badge{position:absolute;left:0;top:0;z-index:66;width:17px;height:17px;border-radius:3px;font:700 11px/15px sans-serif;text-align:center;pointer-events:none;box-shadow:0 0 3px rgba(0,0,0,.8)}'
      + '.ss-badge.ally{background:#1e3a8a;color:#e0f2fe;border:1px solid #93c5fd}'
      + '.ss-badge.foe{background:#7f1d1d;color:#fee2e2;border:1px solid #fca5a5}'
      + '.ss-arrow{position:absolute;left:0;top:0;z-index:67;width:26px;height:2px;pointer-events:none;transform-origin:0 50%;background:linear-gradient(90deg,rgba(254,240,138,0),#fde68a 60%,#fff)}';
    document.head.appendChild(s);
  }
  function field() { return W.GiranCombat && GiranCombat.field; }
  function view() { return document.getElementById('battle-view'); }

  // 螢幕位移（相對開場時隊長腳下）→ 找最近、還沒被用掉的可走格
  function cellsFor(targets, f, used) {
    var L = f.point(P()); if (!L) return [];
    var t = f.terrain, a = t.project(L.x, L.y), floor = f.board.floor || [], out = [];
    var proj = floor.map(function (c) { var p = t.project(c[0], c[1]); return [c, p[0] - a[0], p[1] - a[1]]; });
    targets.forEach(function (tg) {
      var best = null, bd = 46 * 46;
      for (var i = 0; i < proj.length; i++) {
        var q = proj[i], k = q[0][0] + ',' + q[0][1]; if (used[k]) continue;
        if (Math.abs(q[1]) < 70 && Math.abs(q[2]) < 70) continue;   // 隊長身邊留空
        var dx = q[1] - tg[0], dy = q[2] - tg[1], d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = q[0]; }
      }
      if (best) { used[best[0] + ',' + best[1]] = 1; out.push(best); } else out.push(null);
    });
    return out;
  }
  function makeUnit(side, role, name, cell, flip) {
    var v = view(); if (!v || !cell) return null;
    var node = document.createElement('div'); node.className = 'dm-placed ss-crowd';
    var img = document.createElement('img'); img.className = 'pet-body'; img.alt = ''; img.setAttribute('aria-hidden', 'true');
    if (flip) node.style.transform = 'scaleX(-1)';
    node.appendChild(img); v.appendChild(node);
    var badge = document.createElement('div'); badge.className = 'ss-badge ' + side; badge.textContent = side === 'ally' ? S.allyMark : S.foeMark; v.appendChild(badge);
    var u = { side: side, role: role, name: name, cell: cell, node: node, img: img, badge: badge, st: 'idle', fr: 0, ft: 0, next: now() + rnd(0, 1500), hp: role === 'archer' ? ARCH_HP : 1, dead: false, deadAt: 0, back: 0, src: '' };
    setPose(u, 'idle'); return u;
  }
  function setPose(u, st) { u.st = st; u.fr = 0; u.ft = now(); u.n = fc(u.name, st); show(u); }
  function show(u) { var s = src(u.name, u.st, u.fr); if (u.src !== s) { u.src = s; u.img.src = s; } }
  function kill(u, why) {
    if (u.dead) return; u.dead = true; u.deadAt = now(); setPose(u, 'death');
    if (u.role === 'archer' && u.side === 'foe') {
      S.archDead++; u.back = 0;   // 弓手不自己復活，由補員計時補
      if (why === 'player') {
        S.cut++;
        // 12-01 Ping：每砍倒 1 名弓手回 2% 生命（直接回，不吃攻城的治療減半）
        var p = P(), heal = 0;
        try { if (p && !p.dead && p.mhp > 0) { heal = Math.min(p.mhp - p.hp, Math.round(p.mhp * ARCH_HEAL)); if (heal > 0) p.hp += heal; } } catch (e) {}
        say('砍倒一名妖精弓手' + (heal > 0 ? '，回復 ' + heal.toLocaleString() + ' 生命' : '') + '，箭陣剩 ' + aliveArch() + ' 人。');
      }
    } else u.back = now() + rnd(MELEE_RESPAWN[0], MELEE_RESPAWN[1]);
  }
  // 倒下的人身體留 2 秒，之後從後排補一個人上來（從後方 3 格滑到原本的位置）
  function revive(u) {
    u.dead = false; u.hp = u.role === 'archer' ? ARCH_HP : 1; u.node.style.opacity = ''; u.badge.style.display = ''; setPose(u, 'idle');
    if (u.role === 'melee' && S && S.front) { var dir = u.cell[1] >= S.front ? 1 : -1; u.slide = { from: [u.cell[0], u.cell[1] + dir * 3], t0: now() }; u.next = now() + REINF_MS; }
  }
  function aliveArch() { return S ? S.foeArch.filter(function (u) { return !u.dead; }).length : 0; }
  function say(t) { try { if (typeof logCombat === 'function') logCombat('<span class="text-amber-300">' + t + '</span>', 'player-heavy'); } catch (e) {} }

  function arrow(from, to) {
    var v = view(); if (!v || !from || !to) return;
    var el = document.createElement('div'); el.className = 'ss-arrow'; v.appendChild(el);
    S.arrows.push({ el: el, from: from, to: to, t0: now(), dur: rnd(260, 380) });
  }
  function posOf(u) { return { cell: u.cell, up: 52 }; }
  function playerPos() { var f = field(), L = f && f.point(P()); return L ? { cell: [L.x, L.y], up: 48 } : null; }

  // ── 12-01 Ping：戰場改到肯特「外城門」（南側城牆，門洞 x 33150～33153、牆在 y 32805～32806，兩側是門樓）。
  //   兩邊的箭陣排在各自後方（見 layout），中間門洞口是 PK 的地方。
  var GATE = { door: [33151, 32806], gateMob: [33151, 32807], wallY: 32805,
    wallXs: [33148, 33155, 33146, 33157, 33144, 33159, 33142, 33161, 33140, 33163, 33138, 33165, 33136, 33167, 33134, 33169],
    behind: [[33150, 32802], [33152, 32802], [33149, 32801], [33153, 32801], [33151, 32800], [33148, 32800]] };
  var KENT = { door: GATE.door, landing: [33151, 32810] };   // 舊名留著（別的檔案可能還在讀）
  // 一塊矩形站位，離城門中線近的排前面
  function rect(x0, x1, y0, y1, step) {
    var o = []; step = step || 1;
    for (var y = y0; y <= y1; y++) for (var x = x0 + ((y - y0) % 2 && step > 1 ? 1 : 0); x <= x1; x += step) o.push([x, y]);
    return o.sort(function (a, b) { return (Math.abs(a[0] - GATE.door[0]) - Math.abs(b[0] - GATE.door[0])) || (a[1] - b[1]); });
  }
  function wallLine(n) { return GATE.wallXs.slice(0, n).map(function (x) { return [x, GATE.wallY]; }); }
  // 12-01 Ping：「後面都是牆，妖精站牆上射不到外面」→ 兩邊各在自己後方排一個大箭陣（電腦 6×6、手機 4×4），
  //   中間（門洞口一帶）是衝進去 PK 的地方；兩邊的箭都射向對方要 PK 的人，你要扛著箭陣壓力打。
  //   守方箭陣在門洞後面的空地（城內），攻方箭陣在城外空地；近戰兩邊各一排擠在門洞口互砍。
  function grid(cx, y0, cols, rows) { var o = [], x0 = cx - Math.floor(cols / 2); for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) o.push([x0 + c, y0 + r]); return o; }
  function layout(def, half) {
    var g = half ? 4 : 6, mel = half ? 8 : 14;
    var inner = grid(GATE.door[0], half ? 32798 : 32796, g, g);    // 門洞後面（城內）
    var outer = grid(GATE.door[0], 32821, g, g);                     // 城外空地
    if (!def) return {   // 攻城：守軍箭陣在門後、守軍堵門洞口；你在中間；盟軍近戰在你後面，盟軍箭陣在更後面
      foeArch: inner, foeArchFlip: false,
      foeMelee: rect(33145, 33157, 32810, 32812).slice(0, mel), foeFlip: false,
      allyMelee: rect(33144, 33158, 32815, 32817).slice(0, mel), allyFlip: true,
      allyArch: outer, allyArchFlip: true,
      start: [33151, 32813], front: 32813 };
    return {   // 守城：你守門洞口；我方近戰在你兩側、我方箭陣在門後；攻城軍近戰壓上來，他們的箭陣在城外
      allyArch: inner, allyArchFlip: false,
      allyMelee: [[33148, 32810], [33154, 32810], [33147, 32811], [33155, 32811], [33149, 32809], [33153, 32809], [33150, 32808], [33152, 32808], [33146, 32812], [33156, 32812], [33145, 32811], [33157, 32811], [33149, 32807], [33153, 32807]].slice(0, half ? 6 : 12), allyFlip: false,
      foeMelee: rect(33143, 33159, 32813, 32815).slice(0, mel + 4), foeFlip: true,
      foeArch: outer, foeArchFlip: true,
      start: [33151, 32810], front: 32812 };
  }
  function world() { var f = field(); return f && f.terrain && f.terrain.world; }
  function walkable(x, y) {
    var w = world(); if (!w || !w.map || !w.map.d) return true;
    var d = w.map.d, lx = x - d.gameX0, ly = y - d.gameY0;
    try { var rg = w.regionAt(lx, ly); if (!rg || !rg.ready) return true; return !!w.pass(lx, ly); } catch (e) { return true; }   // 鏡頭外還沒載入的地形當成空地（城外大多是空地）
  }
  // 站位格：走得到、沒被用掉；擋到就往旁邊 2 格內找
  function snap(c, used) {
    for (var r = 0; r <= 2; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      var x = c[0] + dx, y = c[1] + dy, key = x + ',' + y;
      if (!used[key] && walkable(x, y)) { used[key] = 1; return [x, y]; }
    }
    return null;
  }
  function cellsAt(targets, f, used, avoid, fixed) {
    var out = [];
    targets.forEach(function (c) {
      if (avoid && Math.max(Math.abs(c[0] - avoid[0]), Math.abs(c[1] - avoid[1])) <= 1) return;   // 隊長身邊留空
      if (fixed) { var key = c[0] + ',' + c[1]; if (!used[key]) { used[key] = 1; out.push(c.slice()); } return; }   // 城牆上的弓手：站在牆頭
      var q = snap(c, used); if (q) out.push(q);
    });
    return out;
  }
  // 真正會打你的敵人從哪裡冒出來：攻城＝門洞口（堵門的守軍）；守城＝門前空地（衝上來的攻城軍）
  function spawnCell(mode) {
    var x = GATE.door[0] - 2 + Math.floor(Math.random() * 5), y = mode === 'def' ? 32813 + Math.floor(Math.random() * 2) : 32811 + Math.floor(Math.random() * 2);
    for (var i = 0; i < 6 && !walkable(x, y); i++) x += (x < GATE.door[0] ? 1 : -1);
    return [x, y];
  }
  function gateCell() { return GATE.gateMob.slice(); }
  function build() {
    var f = field(); if (!f) return false;
    css();
    var half = mobile(), r = SS().run, def = r && r.mode === 'def', L = layout(def, half);
    S = { built: true, mode: r && r.mode, units: [], foeArch: [], allyArch: [], melee: [], arrows: [], archDead: 0, cut: 0,
      allyMark: clanChar(), foeMark: def ? '攻' : '守', nextArchBack: now() + ARCH_RESPAWN, nextAllyShot: now() + 1500, nextFoeShot: now() + 2200,
      nextClash: now() + 800, lastVolleys: r ? r.volleys : 0, lastHit: 0, maxArch: 1, gateOpen: !!def, told: false, front: L.front };
    // 隊長站位：守城＝台階；攻城＝盟軍方陣前面
    var start = L.start.slice();
    try { if (f.relocate) f.relocate(start.slice()); } catch (e) {}
    var add = function (cells, side, role, names, flip, list) { cells.forEach(function (c) { var u = makeUnit(side, role, pick(names), c, flip); if (u) { list.push(u); S.units.push(u); } }); };
    // 城牆上的弓手直接放（固定格）；地上的方陣要等換位後的可走格算好（下一幀）再放
    S.pending = { L: L, def: def, start: start, add: add, tries: 0 };
    S.maxArch = S.foeArch.length || 1;
    return true;
  }
  function placeGround() {
    var q = S && S.pending, f = field(); if (!q || !f) return;
    var floor = f.board && f.board.floor || [];
    var w = world(), d = w && w.map && w.map.d;
    var ok = d && w.regionAt && [[GATE.door[0], 32797], [GATE.door[0], 32814]].every(function (c) { var r = w.regionAt(c[0] - d.gameX0, c[1] - d.gameY0); return r && r.ready; });
    if (!ok && ++q.tries < 40) return;   // 城門一帶的地形還沒載好，等下一次
    S.pending = null;
    var L = q.L, used = {}; used[q.start[0] + ',' + q.start[1]] = 1;
    used[GATE.gateMob[0] + ',' + GATE.gateMob[1]] = 1;
    q.add(cellsAt(L.foeArch, f, used, q.start), 'foe', 'archer', FOE_ARCH, L.foeArchFlip, S.foeArch);
    q.add(cellsAt(L.allyArch, f, used, q.start), 'ally', 'archer', ALLY_ARCH, L.allyArchFlip, S.allyArch);
    q.add(cellsAt(L.foeMelee, f, used, q.start), 'foe', 'melee', FOE_MELEE, L.foeFlip, S.melee);
    q.add(cellsAt(L.allyMelee, f, used, q.start), 'ally', 'melee', ALLY_MELEE, L.allyFlip, S.melee);
    S.maxArch = S.foeArch.length || 1;
  }
  function clear() {
    if (!S) return;
    S.units.forEach(function (u) { try { u.node.remove(); u.badge.remove(); } catch (e) {} });
    S.arrows.forEach(function (a) { try { a.el.remove(); } catch (e) {} });
    S = null;
  }

  function frame() {
    requestAnimationFrame(frame);
    if (!S) return;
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
        if (u.back && tn >= u.back) revive(u);
      } else if (u.st === 'idle' && tn >= u.next) {
        if (u.role === 'melee') { setPose(u, 'attack'); u.next = tn + rnd(600, 1500); }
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
  }
  requestAnimationFrame(frame);

  // 戰況（每 0.3 秒）
  function think() {
    if (!S) return;
    if (S.pending) { try { placeGround(); } catch (e) {} }
    var r = SS() && SS().run, f = field(), tn = now();
    if (!r || !f) return;
    var aliveF = S.foeArch.filter(function (u) { return !u.dead; }), aliveA = S.allyArch.filter(function (u) { return !u.dead; });
    // 箭雨＝箭陣射的：每次箭雨畫幾支箭飛向你
    if (r.volleys !== S.lastVolleys) {
      S.lastVolleys = r.volleys; var pp = playerPos();
      aliveF.slice().sort(function () { return Math.random() - .5; }).slice(0, Math.min(6, aliveF.length)).forEach(function (u, i) {
        setTimeout(function () { if (S && !u.dead) { setPose(u, 'attack'); arrow(posOf(u), pp); } }, i * 70);
      });
    }
    // 兩邊箭陣射向中間要 PK 的人：我方箭陣射敵方近戰，敵方箭陣射我方近戰（射你的是上面的箭雨）
    var meleeOf = function (side) { return S.melee.filter(function (u) { return u.side === side && !u.dead && !u.slide; }); };
    var salvo = function (shooters, targets, key) {
      if (tn < S[key] || !shooters.length || !targets.length) return;
      S[key] = tn + rnd(450, 900);
      if (S.arrows.length > 36) return;   // 同時在飛的箭太多就這一輪先不射（省效能）
      var n = Math.min(shooters.length, 2 + Math.floor(Math.random() * 3));
      shooters.slice().sort(function () { return Math.random() - .5; }).slice(0, n).forEach(function (sh, i) {
        var tg = pick(targets);
        setTimeout(function () {
          if (!S || sh.dead) return; setPose(sh, 'attack');
          setTimeout(function () { if (!S) return; arrow(posOf(sh), posOf(tg)); setTimeout(function () { if (!S || tg.dead) return; if (Math.random() < 0.12) kill(tg); else setPose(tg, 'hurt'); }, 330); }, 200);
        }, i * 90);
      });
    };
    salvo(aliveA, meleeOf('foe'), 'nextAllyShot');
    salvo(aliveF, meleeOf('ally'), 'nextFoeShot');
    // 兩側混戰：偶爾有人倒下（之後補人）
    if (tn >= S.nextClash) {
      S.nextClash = tn + rnd(350, 800);
      var live = S.melee.filter(function (u) { return !u.dead && !u.slide; });
      if (live.length && Math.random() < 0.4) kill(pick(live)); else if (live.length) setPose(pick(live), 'hurt');
    }
    // 箭陣補員
    if (tn >= S.nextArchBack) {
      S.nextArchBack = tn + ARCH_RESPAWN;
      var down = S.foeArch.filter(function (u) { return u.dead && tn - u.deadAt > 2500; });
      if (down.length) revive(pick(down));
    }
    // 衝進箭陣：隊長貼著弓手就砍得倒（像木樁）
    // 攻城：城門倒了（打到守門將）才衝得上城牆砍箭陣
    if (!S.gateOpen && r.stage >= 2) { S.gateOpen = true; if (!S.told) { S.told = true; say('外城門倒了！衝進門洞，把門後的妖精箭陣砍下來。'); } }
    var L = f.point(P()), reach = S.mode === 'def' ? 2 : 5;
    if (L && S.gateOpen && !P().dead && tn - S.lastHit >= 300) {
      for (var i = 0; i < aliveF.length; i++) {
        var u = aliveF[i];
        if (Math.max(Math.abs(u.cell[0] - L.x), Math.abs(u.cell[1] - L.y)) <= reach) {
          S.lastHit = tn; u.hp--; if (u.hp <= 0) kill(u, 'player'); else setPose(u, 'hurt'); break;
        }
      }
    }
  }
  setInterval(think, 300);

  // 點弓手＝衝過去
  document.addEventListener('click', function (e) {
    if (!S) return;
    var v = view(), f = field(); if (!v || !f || !f.walkTo || !v.contains(e.target)) return;
    var rc = v.getBoundingClientRect(), k = (v.offsetWidth || rc.width) / (rc.width || 1);
    var mx = (e.clientX - rc.left) * k, my = (e.clientY - rc.top) * k, best = null, bd = 50 * 50;
    S.foeArch.forEach(function (u) {
      if (u.dead) return; var p = f.terrain.project(u.cell[0], u.cell[1]), dx = p[0] - mx, dy = p[1] - 40 - my, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = u; }
    });
    if (best && S.gateOpen) {
      // 攻城：走到城牆內側（門洞後的空地）去砍；守城：走到箭陣前面
      var c = best.cell, goal = S.mode === 'def' ? snap([c[0], c[1] - 1], {}) : snap([c[0], c[1] + 1], {});
      if (goal) setTimeout(function () { try { f.walkTo(goal); } catch (er) {} }, 0);
    }
  }, true);

  // 開場／收場：看一夫萬敵有沒有在跑、是不是自由模式
  setInterval(function () {
    var s = SS(), r = s && s.run, f = field();
    var on = !!(r && f && typeof mapState !== 'undefined' && mapState.current === s.MAP && f.map === s.MAP && f.ready && f.ready());
    if (on && !S) { try { build(); } catch (e) { console.warn('[siege-crowd]', e); clear(); } }
    else if (!on && S && !(r && typeof mapState !== 'undefined' && mapState.current === s.MAP)) clear();
  }, 500);

  W.__afkSiegeCrowd = {
    // 箭雨強度：箭陣全員 1 倍，全滅剩 0.4 倍；沒有箭陣（舊版次元畫面）＝1
    volleyMult: function () { if (!S || !S.foeArch.length) return 1; return 0.4 + 0.6 * aliveArch() / S.maxArch; },
    get state() { return S; }, build: build, clear: clear, spawnCell: spawnCell, gateCell: gateCell, layout: layout, GATE: GATE
  };
})(window);
