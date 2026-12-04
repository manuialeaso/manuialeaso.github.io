/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-bosslines.js, afk-bosswatch.js, afk-skillup.js, afk-dreamquest.js, afk-evolve.js, afk-mapboss.js, afk-bosscard.js */
;try{/*@ afk-bosslines.js */
/* ============================================================================
 * afk-bosslines.js — 頭目台詞（玩家 2026-11-05 05:29／05:32：全部地圖的王都要有登場、死亡台詞，含半血、四分之一血；先上線）
 *
 *   每隻頭目：登場、HP 第一次 ≤ 70%、≤ 50%、≤ 25%、倒下，各在系統日誌顯示一句（以頭目名稱開頭）。
 *   每個階段可以有多句（陣列），每次到那個階段才從裡面隨機挑一句（玩家 2026-11-05 19:44：五個階段各 10 句輪換）；同一隻頭目同一階段不會連續兩次同一句。
 *   台詞資料在 afk-bosslines-data.js（window.__afkBossLinesData = { lines: { key: {open,half,quarter,death} }, names: { 怪物名: key } }）；
 *   同一個角色的不同版本（夢域鏡、瘋狂、謀叛…）共用一個 key。其他外掛可以 __afkBossLines.add(名稱, {...}) 登記自己的頭目。
 *   補跑期間不顯示（一刻都不影響戰鬥）；經典模式不顯示；開關 bosslines（預設開）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'bosslines', name: '頭目台詞', group: '遊戲介面', seal: true,
    desc: '頭目登場、血量剩七成、剩一半、剩四分之一、倒下時，在系統日誌說一句話' });
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var on = function () { var p = P(); return (!T || T.enabled('bosslines')) && !!p && !p.classicMode; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var D = W.__afkBossLinesData || { lines: {}, ids: {}, stages: [] };
  // 11-17（Ping「分段讀取」）：台詞資料 290KB 不擋開遊戲——頁面載入完 3 秒後才在背景載入（afk-lazy 的 bosslines）；載入前頭目不說話
  if (!W.__afkBossLinesData) W.addEventListener('load', function () { setTimeout(function () { try { if (!W.__afkBossLinesData && W.__afkLazy && W.__afkLazy.SRC && W.__afkLazy.SRC.bosslines) W.__afkLazy.load('bosslines'); } catch (e) {} }, 3000); });
  var extra = {};
  // 名字 → key；多階段頭目（四龍副本的最終龍、九尾狐）記下第一與最後階段的名字：登場只在第一階段說、倒下只在最後階段說，半血／四分之一同一場只說一次
  var NAMES = null, FIRST = {}, LAST = {}, STAGEKEY = {};
  var names = function () {
    if (W.__afkBossLinesData && D !== W.__afkBossLinesData) { D = W.__afkBossLinesData; NAMES = null; FIRST = {}; LAST = {}; STAGEKEY = {}; }   // 11-17：台詞資料改成開遊戲後才載入
    if (NAMES) return NAMES;
    NAMES = {};
    try {
      var st = {}; (D.stages || []).forEach(function (k) { st[k] = 1; });
      Object.keys(D.ids || {}).forEach(function (k) {
        var ids = D.ids[k] || [], ns = [];
        ids.forEach(function (id) { var m = DB.mobs[id]; if (m && m.n) { NAMES[m.n] = k; if (ns.indexOf(m.n) < 0) ns.push(m.n); } });
        if (st[k] && ns.length > 1) { STAGEKEY[k] = 1; FIRST[ns[0]] = 1; LAST[ns[ns.length - 1]] = 1; }
      });
    } catch (e) {}
    return NAMES;
  };
  var keyOf = function (n) { return names()[n] || n; };
  var enc = {};   // 多階段頭目同一場的進度：key → { s, h, q, at }
  var lastPick = {};   // key|階段 → 上次說的那句（避免連續同一句）
  // 抽台詞用自己的亂數（不動 Math.random）：台詞只是表演，不能改變戰鬥的亂數序列（固定種子的測試、重播都靠它）
  var seed = (Date.now() ^ 0x9e3779b9) >>> 0;
  var rnd = function () { seed ^= seed << 13; seed >>>= 0; seed ^= seed >>> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; };
  var pick = function (k, stage, v) {
    if (!Array.isArray(v)) return v;
    var arr = v.filter(Boolean); if (!arr.length) return null; if (arr.length === 1) return arr[0];
    var id = k + '|' + stage, prev = lastPick[id], t, n = 0;
    do { t = arr[Math.floor(rnd() * arr.length)]; } while (t === prev && ++n < 8);
    lastPick[id] = t; return t;
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var linesOf = function (m) {
    if (!m || !m.n) return null;
    if (extra[m.n]) return extra[m.n];
    var k = keyOf(m.n);
    return (D.lines && D.lines[k]) || null;
  };
  var isBoss = function (m) { return !!(m && typeof m === 'object' && (m.boss || m._afkTrLayer || m._bossLines) && m.race !== '建築' && !m.trollPlayer && !m._pvpDuelFoe && !m.siegeEnemy); };
  var quiet = function () { var s = S(); return !!(s.ff || (typeof catchupActive === 'function' && catchupActive())); };
  // 補跑（含手機跟不上時的靜音快跑）期間先排隊，下一次正常畫面時補印；排太久（> 5 秒）或太多（> 4 句）的丟掉，免得一次洗版
  var queue = [];
  var out = function (n, t) {
    // 放在系統日誌（玩家 2026-11-05 14:45：不要放在「敵人」戰鬥紀錄裡）
    try { if (typeof logSys === 'function') logSys('<span class="font-bold" style="color:#fda4af">' + esc(n) + '</span><span style="color:#fecdd3">：「' + esc(t) + '」</span>'); } catch (e) {}
  };
  var say = function (m, key) {
    var L = linesOf(m), t = L && pick(keyOf(m.n), key, L[key]); if (!t) return;
    if (quiet()) { queue.push({ n: m.n, t: t, at: Date.now() }); if (queue.length > 4) queue.shift(); return; }
    out(m.n, t);
  };
  var flush = function () {
    if (!queue.length || quiet()) return;
    var now = Date.now(), q = queue; queue = [];
    for (var i = 0; i < q.length; i++) if (now - q[i].at <= 5000) out(q[i].n, q[i].t);
  };
  var scan = function () {
    if (!on() || typeof mapState === 'undefined' || !mapState || !mapState.mobs) return;
    flush();
    var ms = mapState.mobs;
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i]; if (!isBoss(m) || m._dead || W.GiranBossRooms?.unseen(mapState.current,m)) continue;
      var st = m._afkBl || (m._afkBl = {});
      var k = keyOf(m.n), staged = !!STAGEKEY[k], e = null;
      if (staged) { if (FIRST[m.n] || !enc[k] || Date.now() - enc[k].at > 1800000) { if (!st.o) enc[k] = { s: 0, h: 0, q: 0, at: Date.now() }; } e = enc[k] || (enc[k] = { s: 0, h: 0, q: 0, at: Date.now() }); }
      if (!st.o) { st.o = 1; if (!staged || FIRST[m.n]) say(m, 'open'); }
      var hp = Number(m.hp) || 0, cur = Number(m.curHp);
      if (!(hp > 0) || !(cur > 0)) continue;
      var h = e || st;
      // 一下掉很多（例如 80% → 20%）只說最低那一階，跳過的不補說
      if (!h.q && cur <= hp * 0.25) { h.q = h.h = h.s = 1; say(m, 'quarter'); }
      else if (!h.h && cur <= hp * 0.5) { h.h = h.s = 1; say(m, 'half'); }
      else if (!h.s && cur <= hp * 0.7) { h.s = 1; say(m, 'p70'); }
    }
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () { var r = oTick.apply(this, arguments); try { scan(); } catch (e) {} return r; };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = (typeof mapState !== 'undefined' && mapState && mapState.mobs) ? mapState.mobs[idx] : null;
      var r = oKill.apply(this, arguments);
      try {
        if (m && m._dead && isBoss(m) && on()) { var st = m._afkBl || (m._afkBl = {}); if (!st.d) { st.d = 1; var k = keyOf(m.n); if (!STAGEKEY[k] || LAST[m.n]) say(m, 'death'); }  }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('killMob = window.killMob'); } catch (e) {}
  }
  W.__afkBossLines = {
    add: function (name, l) { if (name && l) extra[name] = l; },
    get: linesOf, scan: scan, data: function () { return D; },
    count: function () { names(); return Object.keys(D.lines || {}).length + Object.keys(extra).length; }
  };
})();

}catch(e){try{console.error("[pack] afk-bosslines.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-bosswatch.js */
/* ============================================================================
 * afk-bosswatch.js — 頭目卡住保險（玩家 2026-11-04「謀反者副本 會有王卡住問題」；Ping 核准；外掛開關 bosswatch，預設開）
 *
 *   只看「頭目」（boss 或謀叛者的低語各層的怪），不看一般怪、建築（攻城塔、城門、樓梯）、攻城區、木人場、玩家對手。
 *   一、HP 0 卻沒倒下：某些扣血路徑扣完沒有呼叫 killMob（或 killMob 過程丟例外），頭目就停在 0 HP、打不到也不會死，
 *       副本等不到牠倒下就卡住。HP ≤ 0 持續 3 秒（30 tick）→ 走正常的 killMob（經驗、掉落、各外掛的擊殺結算照跑）。
 *       刻意不死的狀態一律交給 killMob 自己的包裝決定（女神幽影、三段變身、安塔瑞斯通關寫入失敗回 1 HP…），
 *       它們把 HP 拉回來或不讓牠死，這裡就不再動（同一隻每 10 秒最多再試一次）。
 *       HP 變成 NaN／不是數字：換回上一次的正常 HP（沒有就回滿），不當成死亡。
 *   二、打不動：你鎖定的頭目 60 秒 HP 完全沒變 → 清掉「過期或時間不合理」的免疫／反彈屏障（_reflectWall：結束時間不是數字、
 *       已經過期、或還要超過 5 分鐘）。仍在有效期間內的免疫、女神與夢域鏡四龍的永久免疫（規則本身，不是旗標）、
 *       幽影、時空四龍、攻城鏡像都不碰。
 *   三、要王倒下才會推進的副本裡，王不能迷魅（2026-11-04 Ping：所有副本都會王卡住）：迷魅成功會把怪直接從場上拿走、
 *       不經過 killMob，謀叛者／異界祭壇的層數、火焰之影與哈爾巴斯、幽靈船長、安塔瑞斯巢穴的下一區、傲慢之塔的樓梯都等不到。
 *       範圍：安塔瑞斯巢穴、時空裂痕、暗夢星迴、傲慢之塔攀登與外掛副本（軍王之室、祭壇、龍窟、聖地會自己重生，不受影響）。
 *   玩家看不到任何訊息（強制擊殺時 killMob 本來就會記「擊敗了…」）；診斷寫在 console 與 window.__afkBossWatch.log。
 *   要排在所有包 tick、killMob 的外掛之後（放 afk-intdmg 前一支）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'bosswatch', name: '頭目卡住保險', group: '系統與其他',
    desc: '頭目 HP 歸零卻沒倒下時自動結算擊殺；過期的免疫屏障卡住時自動清掉；要打倒王才會前進的副本裡，王不能被迷魅' });
  var on = function () { return !T || T.enabled('bosswatch'); };
  var P0 = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var CFG = { zombieTicks: 30, retryTicks: 100, stallTicks: 600, maxWall: 3000 };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : null; };
  var tk = function () { var s = S(); return (s && Number(s.ticks)) || 0; };
  var LOG = [];
  var note = function (msg) { LOG.push([tk(), msg]); if (LOG.length > 50) LOG.shift(); try { console.warn('[AFK-bosswatch] ' + msg); } catch (e) {} };

  var skipMap = function (cur) {
    if (!cur || /^town_/.test(cur) || cur === 'training') return true;
    try { if (typeof isSiegeArea === 'function' && isSiegeArea(cur)) return true; } catch (e) {}
    return false;
  };
  var watched = function (m) {
    if (!m || m._dead || typeof m !== 'object') return false;
    if (!(m.boss || m._afkTrLayer)) return false;
    if (m.race === '建築' || m.trollPlayer || m._pvpDuelFoe || m._afkCharmSnap) return false;
    return true;
  };
  // 要「王倒下」才會推進的副本：安塔瑞斯巢穴、時空裂痕、暗夢星迴、傲慢之塔攀登與外掛副本。這些地方的王被迷魅會直接從場上消失、
  //   不經過 killMob → 層數／波數／船長／下一區永遠等不到（王卡住）。軍王之室、底比斯／提卡爾祭壇、龍窟、聖地是空格 5 秒後重生
  //   （雙王祭壇另有「兩隻都不在＝全滅」的核心保險），迷魅不會卡住，照原本規則可以迷魅。
  var PLUGIN_DG = { afk_traitor_whisper: 1, afk_hardin_time: 1, afk_giltas_altar: 1, afk_flame_depth: 1, afk_halpas_nest: 1, afk_final_sea: 1,
    afk_soul_room: 1, afk_ghostship: 1, afk_starroad: 1, rift_battle: 1,
    afk_guard_dg_moon: 1, afk_guard_dg_steel: 1, afk_guard_dg_swan: 1, afk_guard_dg_shadow: 1, afk_guard_dg_magic: 1 };   // 守護者之戒的五個騎士副本（afk-guardring）
  var instanceMap = function (cur) {
    if (!cur || /^town_/.test(cur)) return false;
    if (PLUGIN_DG[cur]) return true;
    try { if (typeof ANTHARAS_AREA_BOSS !== 'undefined' && ANTHARAS_AREA_BOSS[cur]) return true; } catch (e) {}
    var s = S(); return !!(s && (s.dreamStar || s.prideClimb || s.antharas || s.riftRun));
  };
  // 永久免疫是規則本身的頭目：打不動是設計，不清任何東西
  var designedImmune = function (m) { return !!(m._afkFinal || m._afkApostle || m._g3Dragon || m._afkDragonStage); };

  var fixNaN = function (m) {
    if (typeof m.curHp === 'number' && !isNaN(m.curHp)) return false;
    var b = Number(m._afkWdHp); m.curHp = (b > 0 && isFinite(b)) ? b : (Number(m.hp) > 0 ? Number(m.hp) : 1);
    note(m.n + ' 的 HP 不是數字，已還原為 ' + m.curHp);
    return true;
  };
  var forceKill = function (idx, m) {
    var t = tk();
    if (m._afkWdTry != null && t - m._afkWdTry < CFG.retryTicks && t >= m._afkWdTry) return;
    m._afkWdTry = t;
    note(m.n + ' HP ' + m.curHp + ' 卻沒倒下 ' + CFG.zombieTicks + ' tick 以上，強制結算擊殺');
    try { killMob(idx); } catch (e) { note('killMob 丟例外：' + (e && e.message)); }
    if (!m._dead && !(m.curHp > 0)) note(m.n + ' 仍未倒下（' + m.curHp + '），稍後再試');
  };
  var staleWall = function (m, t) {
    var w = m._reflectWall; if (!w) return false;
    var u = Number(w.until);
    return !isFinite(u) || u < t || u - t > CFG.maxWall;
  };
  var unstick = function (m) {
    var t = tk(), cleared = [];
    if (staleWall(m, t)) { cleared.push('_reflectWall(until=' + m._reflectWall.until + ')'); m._reflectWall = null; }
    if (cleared.length) note(m.n + ' HP ' + CFG.stallTicks + ' tick 沒變，清掉過期的狀態：' + cleared.join('、'));
    return cleared;
  };

  var step = function () {
    var s = S(); if (!s || typeof mapState === 'undefined' || !mapState || !mapState.mobs) return;
    if (typeof player === 'undefined' || !player || !player.cls) return;
    var cur = mapState.current; if (skipMap(cur)) return;
    var t = tk(), ms = mapState.mobs, dg = instanceMap(cur);
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i]; if (!watched(m)) continue;
      if (dg && !m.noCharm) { m.noCharm = true; m._afkWdNoCharm = true; }
      if (dg && !m.noAutoTeleport) { m.noAutoTeleport = true; m._afkWdNoTp = true; }   // 四、副本裡勾「迴避頭目」不會用瞬移卷軸把王甩掉（甩掉＝沒倒下就消失，層數／下一道門等不到；玩家 2026-11-05）   // 三、副本裡的王不能迷魅（迷魅只能手動、在兩刻之間施放，每一刻結束時標上就來得及）
      if (fixNaN(m)) continue;
      // 一、HP 0 卻沒倒下
      if (!(m.curHp > 0)) {
        if (m._afkWdZ == null || t < m._afkWdZ) m._afkWdZ = t;
        else if (t - m._afkWdZ >= CFG.zombieTicks) forceKill(i, m);
        continue;
      }
      m._afkWdZ = null;
      // 二、鎖定中、HP 一直沒變
      if (m._afkWdHp !== m.curHp || m._afkWdAt == null || t < m._afkWdAt) { m._afkWdHp = m.curHp; m._afkWdAt = t; continue; }
      if (mapState.targetIdx !== i || player.dead || designedImmune(m)) { m._afkWdAt = t; continue; }
      if (t - m._afkWdAt >= CFG.stallTicks) { m._afkWdAt = t; unstick(m); }
    }
  };

  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var t0 = tk(), r = oTick.apply(this, arguments);
      if (tk() !== t0 && on()) { try { step(); } catch (e) { try { console.warn('[AFK-bosswatch]', e); } catch (e2) {} } }
      return r;
    };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }
  // 五、要打倒王才會前進的副本裡不能瞬移（玩家 2026-11-05 01:24「使用瞬移會卡住不出怪」）：瞬移＝把場上的王直接清掉、沒有倒下，
  //   下一道門／下一層永遠等不到。擋在瞬間移動卷軸與傳送術最前面：不消耗卷軸、不扣 MP。
  var tpBlocked = function () { var p = P0(); if (!on() || !p || p.classicMode) return false; var cur = (typeof mapState !== 'undefined' && mapState) ? mapState.current : ''; return !!(cur && !/^town_/.test(cur) && cur !== 'training' && instanceMap(cur)); };
  var tpMsg = function (what) { try { if (typeof logSys === 'function') logSys('<span class="text-red-400">副本裡的空間被封住了，無法使用' + what + '。</span>'); } catch (e) {} };
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (u) {
      try {
        if (tpBlocked()) { var it = (P0().inv || []).find(function (x) { return x && x.uid === u; }), d = it && DB.items[it.id];
          if (d && d.eff === 'teleport_scroll') { if (!arguments[1]) tpMsg('瞬間移動卷軸'); return; } }
      } catch (e) {}
      return oUse.apply(this, arguments);
    };
    try { (0, eval)('useItem = window.useItem'); } catch (e) {}
  }
  if (typeof W.manualCast === 'function') {
    var oCast = W.manualCast;
    W.manualCast = function (sid) {
      try { if (tpBlocked() && DB.skills[sid] && DB.skills[sid].mEff === 'teleport') { tpMsg('傳送術'); return; } } catch (e) {}
      return oCast.apply(this, arguments);
    };
    try { (0, eval)('manualCast = window.manualCast'); } catch (e) {}
  }
  W.__afkBossWatch = { CFG: CFG, step: step, instanceMap: instanceMap, tpBlocked: tpBlocked, watched: watched, staleWall: staleWall, unstick: unstick, log: LOG };
})();

}catch(e){try{console.error("[pack] afk-bosswatch.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-skillup.js */
/* ============================================================================
 * afk-skillup.js — 技能強化（玩家 2026-11-06 18:22 選 B 方案、18:33 同意開工；設計稿 docs/skill-upgrade-design.md B 方案第二版）
 *   外掛開關 skillup（預設開；經典模式沒有）。狀態：測試版，Ping 試玩確認後才上線。
 *
 *   NPC：席琳神殿「技藝導師 薇爾娜」。每個角色各自升級（player.afkSkillUp＝0～3），照順序、必定成功：
 *     一：席琳結晶 100,000          → 全部職業技能 +5%，招牌技能第一段
 *     二：夢艷結晶 100,000          → 再 +5%（累計 +10%），招牌技能第二段
 *     三：轉生用時空材料六種各 1,000 → 再 +10%（累計 +20%），招牌技能第三段
 *   傭兵：吃「他自己的」階段。傭兵是招募當下的快照，所以來源角色升級後要重新招募才生效（Ping 18:33）。
 *
 *   第一批（施放當下讀的數值）＋第二批（戰鬥內部的倍率、機率，11-06 晚）都做完；跟設計稿不同的地方見 SIG_NOTE。
 *   這一版做到的：
 *     ‧+%：施放職業技能當下造成的傷害（玩家 castSkill、傭兵各種施技函式）、立方與冰雪颶風這類持續技能的每一跳、治療技能的回復量。
 *     ‧招牌技能：施放當下讀技能資料的那些數值（發數、骰數、持續、HP／MP 消耗、追加傷害、箭數、刀數），
 *       施放那一下暫時把 DB.skills 換成「施放者自己的階段」的數值，放完立刻還原（玩家、傭兵各算各的）。
 *     ‧面板：增幅防禦的傷害減免、鏡像的迴避（recomputeStats 之後補差額；傭兵重算時 player 會暫時換成傭兵，所以同一套）。
 *     ‧隱藏規則連動（都不寫進任何說明）：
 *         幻術士做過技能強化（≥ 一）→ 取消隱藏規則十三的攻擊魔法 −30%；
 *         流星雨二：副目標 ×0.8 → ×1.0；流星雨三：範圍冷卻 3.5 → 2 秒；
 *         呼喚盟友一：冷卻 3 → 2.5 秒。
 *   HP 消耗「降到 0」一律做成 1：龍血 5 件的「HP 消耗技傷害 +20%」看 sk.hpCost 有沒有值，0 會把這個加成弄掉。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'skillup', name: '技能強化', group: '遊戲內容',
    desc: '席琳神殿「技藝導師 薇爾娜」：用席琳結晶、夢艷結晶、轉生用時空材料強化職業技能（三個階段）' });
  if (T && !T.enabled('skillup')) return;
  if (typeof DB === 'undefined' || !DB.skills) { console.warn('[AFK-skillup] 找不到 DB.skills，略過'); return; }

  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return Number(S().ticks) || 0; };
  var sys = function (h) { try { logSys(h); } catch (e) {} };

  // ── 階段 ──
  var PCT = [0, 0.05, 0.10, 0.20];
  var stageOf = function (a) {
    if (!a || a.classicMode) return 0;
    var me = P(); if (me && me.classicMode) return 0;
    var s = Math.floor(Number(a.afkSkillUp) || 0);
    return Math.max(0, Math.min(3, s));
  };
  var pctOf = function (a) { return PCT[stageOf(a)] || 0; };

  // ── 費用 ──
  var SHER = 'sherine_crystal', DREAM = 'afk_dream_crystal';
  var TS = ['afk_ts_contempt_earth', 'afk_ts_contempt_water', 'afk_ts_contempt_wind', 'afk_ts_contempt_fire', 'afk_ts_dark_stardust', 'afk_ts_dream_dust'];
  var COST = [null, [[SHER, 100000]], [[DREAM, 100000]], TS.map(function (id) { return [id, 1000]; })];
  var nameOf = function (id) { try { return (DB.items[id] && DB.items[id].n) || id; } catch (e) { return id; } };
  var count = function (id) { var p = P(); return p ? (p.inv || []).reduce(function (s, it) { return s + (it && it.id === id && !it.lock ? Math.max(1, Number(it.cnt) || 1) : 0); }, 0) : 0; };
  var take = function (id, n) {
    var p = P(); if (count(id) < n) return false;
    for (var j = p.inv.length - 1; j >= 0 && n > 0; j--) { var it = p.inv[j]; if (!it || it.id !== id || it.lock) continue; var q = Math.min(n, it.cnt || 1); it.cnt = (it.cnt || 1) - q; n -= q; if (it.cnt <= 0) p.inv.splice(j, 1); }
    return true;
  };
  var pullWh = function (list) {   // 倉庫裡的材料先搬到背包
    try { var MW = W.__afkMatWh; if (MW && MW.on && MW.on()) list.forEach(function (x) { var lack = x[1] - count(x[0]); if (lack > 0) { try { MW.pull(x[0], lack); } catch (e) {} } }); } catch (e) {}
  };
  var lacks = function (st) { return (COST[st] || []).filter(function (x) { return count(x[0]) < x[1]; }).map(function (x) { return nameOf(x[0]) + '還差 ' + (x[1] - count(x[0])).toLocaleString(); }); };
  var upgrade = function () {
    var p = P(); if (!p || p.classicMode) return false;
    var st = stageOf(p) + 1; if (st > 3) return false;
    pullWh(COST[st]);
    var miss = lacks(st);
    if (miss.length) { sys('<span class="text-amber-300">技能強化第' + '一二三'.charAt(st - 1) + '階段：' + miss.join('；') + '。</span>'); return false; }
    COST[st].forEach(function (x) { take(x[0], x[1]); });
    p.afkSkillUp = st;
    sys('<span class="font-bold" style="color:#fde68a">📖 薇爾娜替你重新磨亮了技藝——技能強化第' + '一二三'.charAt(st - 1) + '階段完成。</span>');
    try { calcStats(); } catch (e) {}
    try { saveGame(); } catch (e) {}
    try { if (typeof renderTabs === 'function') renderTabs(true); } catch (e) {}
    return true;
  };

  // ── 招牌技能（施放當下讀的數值）──
  //   每一筆：{ 階段: function (sk) → 要暫時換上的欄位 }；階段越高，前面階段的也一起套。
  var rep = function (arr, n) { var out = []; for (var i = 0; i < n; i++) out.push((arr[i % arr.length] || arr[0]).slice()); return out; };
  var SIG = {
    // 騎士
    sk_shock_stun:      { 1: function (sk) { return { skillAddDmg: (sk.skillAddDmg || 0) + 300 }; } },       // +500 真實 → +800
    sk_counter_barrier: { 1: function (sk) { return { dur: (sk.dur || 64) * 2 }; } },                        // 64 → 128
    // 法師
    sk_meteor:          { 1: function (sk) { return { multiDmg: rep(sk.multiDmg || [[2, 9]], 15) }; },        // 12 → 15 發
                          3: function (sk) { return { mp: 45 }; } },                                          // MP 60 → 45
    sk_blizzard_storm:  { 1: function (sk) { return { dur: Math.round((sk.dur || 32) * 1.5) }; } },          // 32 → 48
    // 妖精
    sk_elf_triple:      { 1: function (sk) { var dream = false; try { dream = !!(W.__afkDreamHell && W.__afkDreamHell.on()); } catch (e) {} return { hits: (sk.hits || 3) + (dream ? 2 : 1) }; } },   // 3 → 4 箭（夢域鏡 10 → 12）
    sk_elf_preciseshot: { 1: function (sk) { return { dur: (sk.dur || 64) * 2 }; } },                        // 64 → 128
    // 龍騎士
    sk_dragon_slaughter:      { 2: function (sk) { return { hits: (sk.hits || 3) + 1 }; },                    // 3 → 4 刀
                                3: function () { return { hpCost: 1 }; } },                                   // 16 → 1
    sk_dragon_deathlightning: { 1: function (sk) { var d = (sk.multiDmg && sk.multiDmg[0]) || [8, 8]; return { multiDmg: [[d[0] + 3, d[1]]] }; },   // 8 顆骰 → 11 顆
                                2: function () { return { hpCost: 20 }; } },                                  // 35 → 20
    sk_dragon_bloodlust:      { 2: function (sk) { return { dur: (sk.dur || 300) * 2 }; },                    // 300 → 600
                                3: function () { return { hpCost: 1 }; } },                                   // 30 → 1
    // 幻術士
    sk_illu_pain:       { 1: function (sk) { return { dur: (sk.dur || 64) * 2 }; },                          // 64 → 128
                          2: function () { return { hpCost: 1 }; } },                                         // 40 → 1
    sk_illu_cube_burn:    { 1: function (sk) { return { dur: Math.round((sk.dur || 20) * 1.5) }; } },        // 20 → 30
    sk_illu_cube_quake:   { 1: function (sk) { return { dur: Math.round((sk.dur || 20) * 1.5) }; } },
    sk_illu_cube_shock:   { 1: function (sk) { return { dur: Math.round((sk.dur || 20) * 1.5) }; } },
    sk_illu_cube_harmony: { 1: function (sk) { return { dur: Math.round((sk.dur || 20) * 1.5) }; } },
    // 王族
    sk_royal_precise:   { 1: function (sk) { return { dur: (sk.dur || 16) * 2 }; } }                         // 16 → 32
  };

  var patchFor = function (actor, sk) {
    var id = sk && sk._afkSuId; if (!id || !SIG[id]) return null;
    var st = stageOf(actor); if (!st) return null;
    var out = null;
    for (var s = 1; s <= st; s++) { var f = SIG[id][s]; if (f) { var o = f(sk); out = Object.assign(out || {}, o); } }
    return out;
  };
  Object.keys(SIG).forEach(function (id) { if (DB.skills[id]) { try { Object.defineProperty(DB.skills[id], '_afkSuId', { value: id, enumerable: false }); } catch (e) {} } });

  // ── 施放情境：誰在放哪一招 ──
  var stack = [];
  var FLAGS = ['darkCrit', 'call', 'counter', 'atk', 'spirit', 'frost', 'cube'];
  var cur = function () { return stack.length ? stack[stack.length - 1] : null; };
  // 暫時換欄位：有的欄位是別的外掛裝的 getter（例：三重矢的 hits），所以存「描述子」、換成一般欄位、用完把描述子裝回去
  var applyPatch = function (sk, patch) {
    var saved = [];
    Object.keys(patch).forEach(function (k) {
      var d = Object.getOwnPropertyDescriptor(sk, k);
      try { Object.defineProperty(sk, k, { value: patch[k], writable: true, configurable: true, enumerable: d ? d.enumerable : true }); saved.push([k, d]); } catch (e) {}
    });
    return function () {
      for (var i = saved.length - 1; i >= 0; i--) {
        var k = saved[i][0], d = saved[i][1];
        try { if (d) Object.defineProperty(sk, k, d); else delete sk[k]; } catch (e) {}
      }
    };
  };
  var withCtx = function (actor, sk, fn, self, args, extra) {
    var patch = sk ? patchFor(actor, sk) : null, undo = patch ? applyPatch(sk, patch) : null;
    var par = cur(), inh = {};
    if (par && par.actor === actor) FLAGS.forEach(function (f) { if (par[f]) inh[f] = par[f]; });   // 同一個人巢狀施放（例：會心一擊、呼喚盟友外層）沿用外層的標記
    stack.push(Object.assign(inh, { actor: actor, sk: sk, pct: true, n: 0 }, extra || {}));
    try { return fn.apply(self, args); }
    finally { stack.pop(); if (undo) undo(); }
  };
  var isMember = function (x) { var p = P(); return !!(p && x && (x === p || (p.allies || []).indexOf(x) >= 0)); };

  // 玩家施技
  if (typeof W.castSkill === 'function') {
    var oCast = W.castSkill;
    W.castSkill = function (skId) {
      var p = P(), sk = DB.skills[skId];
      if (!p || !sk || !stageOf(p)) return oCast.apply(this, arguments);
      var before = (p._afkCallCd || 0), r = withCtx(p, sk, oCast, this, arguments);
      if (r && sk.callAllies && stageOf(p) >= 1 && (p._afkCallCd || 0) > before && (p._afkCallCd || 0) > tk()) p._afkCallCd -= 5;   // 呼喚盟友一：3 → 2.5 秒
      return r;
    };
  }
  // 傭兵施技（第一個參數是傭兵；sk 在第二個參數，沒有的用 null）
  var wrapAlly = function (name, skArg, extra) {
    var o = W[name]; if (typeof o !== 'function' || o._afkSu) return;
    var f = function (ally) {
      if (!ally || !stageOf(ally)) return o.apply(this, arguments);
      var sk = skArg != null ? arguments[skArg] : null;
      return withCtx(ally, (sk && typeof sk === 'object') ? sk : null, o, this, arguments, extra);
    };
    f._afkSu = true; W[name] = f;
  };
  [['allyCastMagic', 1], ['allyCastNonDamage', 1], ['allyCastPhysicalSkill', 1], ['allyCastCrush', 1], ['allyCastFixedStatus', 1],
    ['allyCastSlaughter', 1], ['allyCastMpDmg', 1], ['allyStormTick', 1], ['allyDarkCrit', null], ['allyCubeTick', null, { cube: true }]].forEach(function (x) { wrapAlly(x[0], x[1], x[2]); });
  // 傭兵三重矢：核心固定射 3 箭，一階再補 1 箭
  if (typeof W.allyTripleShot === 'function') {
    var oTri = W.allyTripleShot;
    W.allyTripleShot = function (ally) {
      if (!ally || !stageOf(ally)) return oTri.apply(this, arguments);
      return withCtx(ally, null, function () {
        var r = oTri.apply(this, arguments);
        try { var t = getTarget(); if (t && t.curHp > 0 && typeof allyAttackOnce === 'function') allyAttackOnce(ally, 270); } catch (e) {}
        return r;
      }, this, arguments);
    };
  }
  // 傭兵自己維持增益（持續、HP 消耗照他自己的階段）：逐招套數值
  if (typeof W.allyMaintainBuffs === 'function') {
    var oMB = W.allyMaintainBuffs;
    W.allyMaintainBuffs = function (ally) {
      if (!ally || !stageOf(ally)) return oMB.apply(this, arguments);
      var undos = [];
      try {
        (ally.skills || []).forEach(function (sid) {
          var sk = DB.skills[sid], patch = sk ? patchFor(ally, sk) : null; if (patch) undos.push(applyPatch(sk, patch));
        });
        return oMB.apply(this, arguments);
      } finally {
        for (var i = undos.length - 1; i >= 0; i--) undos[i]();
      }
    };
  }
  // 傭兵呼喚盟友冷卻
  if (typeof W.allyRoyalAct === 'function') {
    var oRA = W.allyRoyalAct;
    W.allyRoyalAct = function (ally) {
      var before = ally ? (ally._afkCallCd || 0) : 0, r = oRA.apply(this, arguments);
      try { if (ally && stageOf(ally) >= 1 && (ally._afkCallCd || 0) > before && (ally._afkCallCd || 0) > tk()) ally._afkCallCd -= 5; } catch (e) {}
      return r;
    };
  }
  // 玩家的持續技能（立方每一跳、冰雪颶風這類增益每一跳）
  if (typeof W.cubeTick === 'function') {
    var oCube = W.cubeTick;
    W.cubeTick = function () { var p = P(); if (!p || !stageOf(p)) return oCube.apply(this, arguments); return withCtx(p, null, oCube, this, arguments, { cube: true }); };
  }
  if (typeof W.stormBuffTick === 'function') {
    var oStorm = W.stormBuffTick;
    W.stormBuffTick = function (sk, noMageBonus) {
      var p = P(); if (!p || !stageOf(p) || noMageBonus) return oStorm.apply(this, arguments);   // noMageBonus＝魔女套裝觸發的冰雪暴，不是職業技能
      return withCtx(p, null, oStorm, this, arguments);
    };
  }

  // ── +%：傷害（以及第二批各種「打出去那一下」的加成，見 dealt）──
  var dmgHooked = false;
  var hookDamage = function () {
    var C = W.AFK_CARD_COMBAT; if (dmgHooked) return true; if (!C || typeof C.damage !== 'function') return false; dmgHooked = true;
    var o = C.damage;
    var f = function (actor, target, amount, opt) {
      try { if (actor && target && !isMember(target) && amount > 0) amount = dealt(actor, target, amount, opt || {}); } catch (e) {}
      return o.call(this, actor, target, amount, opt);
    };
    f._afkSu = true; C.damage = f; return true;
  };
  var dmgOk = function () { return dmgHooked; };
  var dealtHooks = [];
  var dealt = function (actor, target, amount, opt) {
    var c = cur();
    if (c && actor === c.actor) {
      c.n++;
      for (var i = 0; i < dealtHooks.length; i++) amount = dealtHooks[i](c, actor, target, amount, opt);
      if (c.pct) { var k = pctOf(actor); if (k > 0) amount = amount * (1 + k); }
      if (c.mult) amount = amount * c.mult;
    }
    amount = markMult(actor, target, amount);
    return Math.max(1, Math.floor(amount));
  };
  if (!hookDamage()) { try { document.addEventListener('DOMContentLoaded', hookDamage); } catch (e) {} }

  // ── +%：治療 ──
  if (typeof W.rollHealingSpell === 'function') {
    var oHeal = W.rollHealingSpell;
    W.rollHealingSpell = function (sk, dStats, caster, target) {
      var v = oHeal.apply(this, arguments);
      try { var k = pctOf(caster); if (k > 0 && v > 0 && !(sk && sk.fullRestore)) v = Math.floor(v * (1 + k)); } catch (e) {}
      return v;
    };
  }

  // ── 面板：增幅防禦、鏡像 ──
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oRe.apply(this, arguments);
      try {
        var p = P(), st = stageOf(p); if (!p || !st || !p.d) return r;
        var b = p.buffs || {};
        if (b.sk_reduction_armor > 0) {
          var lv = Math.max(1, Number(p.lv) || 1), base = Math.floor(lv / 10), now = st >= 3 ? Math.floor(lv / 6) : Math.floor(lv / 8);
          if (now > base) p.d.dr = (Number(p.d.dr) || 0) + (now - base);
        }
        if (b.sk_illu_mirror > 0) p.d.er = (Number(p.d.er) || 0) + 10;   // 鏡像 +25 → +35
      } catch (e) {}
      return r;
    };
  }

  // ── 隱藏規則連動（不寫進任何說明）──
  var linkHidden = function () {
    var H = W.__afkHidden;
    if (typeof W.__afkSpellRoll === 'function' && !W.__afkSpellRoll._afkSu) {
      var oRoll = W.__afkSpellRoll;
      var f = function (a, t, sk, targets, ally) {
        var r = oRoll.apply(this, arguments);
        try {
          if (!r || !a) return r;
          var st = stageOf(a);
          if (st >= 1 && a.cls === 'illusion' && H && H.illuSk && H.illuSk(sk) && H.ILLU_CUT) r.mult = r.mult / H.ILLU_CUT;   // 十三：幻術士做過技能強化就取消
          if (st >= 2 && sk && sk._afkSuId === 'sk_meteor' && H && H.SPLASH && Math.abs(r.mult - H.SPLASH) < 1e-9) r.mult = 1;   // 流星雨二：副目標 ×1.0（仍不爆擊）
        } catch (e) {}
        return r;
      };
      f._afkSu = true; W.__afkSpellRoll = f;
    }
    if (typeof W.__afkHiddenAoeCd === 'function' && !W.__afkHiddenAoeCd._afkSu) {
      var oCd = W.__afkHiddenAoeCd;
      var g = function (sk, a) {
        var v = oCd.apply(this, arguments);
        try { var who = a || P(); if (v > 0 && sk && sk._afkSuId === 'sk_meteor' && stageOf(who) >= 3) v = Math.min(v, 20); } catch (e) {}   // 流星雨三：3.5 → 2 秒
        return v;
      };
      g._afkSu = true; W.__afkHiddenAoeCd = g;
    }
  };
  linkHidden(); try { document.addEventListener('DOMContentLoaded', linkHidden); } catch (e) {}

  // ════════════════ 第二批：要改戰鬥內部算法的招牌效果（11-06 18:50 Ping：繼續做到完成）════════════════
  //   原則：核心檔不動，只包全域函式；核心裡寫死的機率／倍率（狂暴、雙重破壞、勇猛意志）用「施放者是升過級的人時，
  //   先把核心那一段關掉、改由這裡照新數值重擲」的方式做，所以不會跟原本的疊兩次。
  var EV = function (x) { try { return (0, eval)(x); } catch (e) { return undefined; } };
  var rnd = function () { return Math.random(); };
  var hasSk = function (a, id) { return !!(a && a.skills && a.skills.indexOf(id) >= 0); };
  var mOf = function (a, id) { try { if (typeof W._afkM === 'function') return !!W._afkM(a, id); } catch (e) {} return !!(a && a.mastery === id); };
  var tagsOf = function (a) { try { return (a && a.eq && a.eq.wpn && typeof getWeaponTags === 'function') ? getWeaponTags(a.eq.wpn.id) : []; } catch (e) { return []; } };
  var artOf = function (a) { return a && a.rebirth > 0 ? a.rebirthArt : null; };
  var party = function () { var p = P(); return p ? [p].concat(GiranPartyView.combatAllies(p)) : []; };
  var PHYS = { melee: 1, ranged: 1, phys: 1 };

  // ── 目標身上的印記：暈住的頭目、被凍住、奪命之雷打到的王（全隊打牠都加）──
  var mark = function (t, key, ticks, k) { if (!t) return; var m = t._afkSuMk || (t._afkSuMk = {}); m[key] = { until: tk() + ticks, k: k }; };
  var partyBuff = { until: -1, k: 0 };   // 勇猛意志三：全隊 3 秒傷害 +10%
  var markMult = function (actor, target, amount) {
    if (!isMember(actor)) return amount;
    var m = target && target._afkSuMk, t = tk();
    if (m) Object.keys(m).forEach(function (key) {
      var x = m[key]; if (!x || x.until < t) return;
      if (key === 'frost' && !(target.st && target.st.freeze > 0)) return;
      amount *= 1 + x.k;
    });
    if (partyBuff.until >= t) amount *= 1 + partyBuff.k;
    return amount;
  };

  // ── 一般攻擊：狂暴、雙重破壞、勇猛意志、粉碎對頭目 ──
  var DD_W = ['雙刀', '鋼爪'];
  var ddChance = function (a) { return 10 + ((a.lv || 1) >= 45 ? Math.floor(((a.lv || 1) - 45) / 5) : 0); };
  var hide = function (a) {   // 回傳還原函式；只關掉「這個角色有升級、而且會由這裡重擲」的那幾項
    var st = stageOf(a), undo = [];
    if (!st) return null;
    if (hasSk(a, 'sk_warrior_berserk')) { var i = a.skills.indexOf('sk_warrior_berserk'); a.skills.splice(i, 1); undo.push(function () { a.skills.splice(i, 0, 'sk_warrior_berserk'); }); a._afkSuBz = true; }
    if (a.buffs && a.buffs.sk_dark_double > 0) { var v = a.buffs.sk_dark_double; a.buffs.sk_dark_double = 0; undo.push(function () { a.buffs.sk_dark_double = v; }); a._afkSuDd = true; }
    if (a.buffs && a.buffs.sk_royal_bravewill > 0 && artOf(a) !== 'r_sword') { var b = a.buffs.sk_royal_bravewill; a.buffs.sk_royal_bravewill = 0; undo.push(function () { a.buffs.sk_royal_bravewill = b; }); a._afkSuBw = true; }
    return function () { for (var j = undo.length - 1; j >= 0; j--) undo[j](); };
  };
  var rerollAtk = function (a, amount, ranged) {
    var st = stageOf(a), t = tk();
    if (a._afkSuBz && !ranged && rnd() < 0.07) {   // 狂暴一：5% → 7%；二：×2 → ×2.5；三：之後 3 秒攻速 +20%
      amount *= st >= 2 ? 2.5 : 2;
      if (st >= 3 && a === P()) { var was = (a._afkSuBzUntil || 0) > t; a._afkSuBzUntil = t + 30; if (!was) { try { calcStats(); } catch (e) {} } }
    }
    if (a._afkSuDd) {   // 雙重破壞一：+3%；二：×2.5；三：匕首也有效
      var tg = tagsOf(a), okW = DD_W.some(function (x) { return tg.indexOf(x) >= 0; }) || (st >= 3 && tg.indexOf('匕首') >= 0);
      if (okW && rnd() * 100 < ddChance(a) + 3) amount *= st >= 2 ? 2.5 : 2;
    }
    if (a._afkSuBw && rnd() < (mOf(a, 'k_royal_sword') ? 0.2 : 0.1) + 0.05) {   // 勇猛意志一：+5%；二：×1.8；三：全隊 3 秒 +10%
      amount *= st >= 2 ? 1.8 : 1.5;
      if (st >= 3) { partyBuff.until = t + 30; partyBuff.k = 0.10; }
    }
    return amount;
  };
  var unflag = function (a) { a._afkSuBz = a._afkSuDd = a._afkSuBw = false; };
  if (typeof W.playerAttack === 'function') {
    var oPA = W.playerAttack;
    W.playerAttack = function () {
      var p = P(); if (!p || !stageOf(p)) return oPA.apply(this, arguments);
      var undo = hide(p);
      try { return withCtx(p, null, oPA, this, arguments, { pct: false, atk: true }); }
      finally { if (undo) undo(); unflag(p); }
    };
  }
  dealtHooks.push(function (c, a, t, amount, opt) {
    if (!c.atk || !PHYS[opt.kind]) return amount;
    amount = rerollAtk(a, amount, opt.kind === 'ranged');
    var st = stageOf(a);
    if (st >= 3 && hasSk(a, 'sk_warrior_crush') && t.boss && opt.kind !== 'ranged') amount += crushBonus(a) * 1.2 * 0.25;   // 粉碎三：對頭目再 ×1.25（加在粉碎那一份上）
    return amount;
  });
  if (typeof W._allyAtkBuffProcs === 'function') {   // 傭兵一般攻擊的增益判定（狂暴、勇猛意志、雙重破壞都在這裡）
    var oAB = W._allyAtkBuffProcs;
    W._allyAtkBuffProcs = function (ally, dmg, isRanged) {
      if (!ally || !stageOf(ally)) return oAB.apply(this, arguments);
      var undo = hide(ally), r;
      try { r = oAB.apply(this, arguments); r = Math.max(1, Math.floor(rerollAtk(ally, r, !!isRanged))); }
      finally { if (undo) undo(); unflag(ally); }
      return r;
    };
  }
  var crushBonus = function (a) { return 2 + Math.max(0, (a.lv || 1) - 44); };

  // ── 反擊屏障：二 ×2 → ×2.5；三 必定爆擊 ──
  var counterCtx = 0;
  ['procCounter', 'procIai'].forEach(function (name) {
    var o = W[name]; if (typeof o !== 'function') return;
    W[name] = function () {
      var p = P(); if (!p || !stageOf(p)) return o.apply(this, arguments);
      counterCtx++;
      try { return withCtx(p, null, o, this, arguments, { pct: false, counter: true }); } finally { counterCtx--; }
    };
  });
  dealtHooks.push(function (c, a, t, amount) {
    if (c.counter && stageOf(a) >= 2 && a.buffs && a.buffs.sk_counter_barrier > 0) amount *= 1.25;
    return amount;
  });
  var allyReact = 0;
  ['allyReactCounter', 'allyReactIai'].forEach(function (name) {
    var o = W[name]; if (typeof o !== 'function') return;
    W[name] = function () { allyReact++; try { return o.apply(this, arguments); } finally { allyReact--; } };
  });
  if (typeof W._allyStrikeWithIllu === 'function') {
    var oASI = W._allyStrikeWithIllu;
    W._allyStrikeWithIllu = function (ally, mob, opts) {
      var st = stageOf(ally), bar = !!(ally && ally.buffs && ally.buffs.sk_counter_barrier > 0);
      if (allyReact && st >= 3 && bar) { opts = Object.assign({}, opts || {}, { forceCrit: true }); arguments[2] = opts; }
      var r = oASI.apply(this, arguments);
      try { if (allyReact && st >= 2 && bar && r && r.dmg > 0) r.dmg = Math.max(1, Math.floor(r.dmg * 1.25)); } catch (e) {}
      return r;
    };
  }

  // ── getPhysicalDmg：強制爆擊（反擊屏障三、暗隱術二、三重矢三的最後一箭）──
  if (typeof W.getPhysicalDmg === 'function') {
    var oGPD = W.getPhysicalDmg;
    W.getPhysicalDmg = function () {
      try {
        var p = P(), c = cur(), force = false;
        if (p && c && c.actor === p) {
          var st = stageOf(p);
          if (c.counter && st >= 3 && p.buffs && p.buffs.sk_counter_barrier > 0) force = true;
          if (c.atk && p._afkSuSure) { force = true; p._afkSuSure = false; }
          if (c.sk && c.sk._afkSuId === 'sk_elf_triple' && st >= 3) { c.arrow = (c.arrow || 0) + 1; if (c.arrow === (c.sk.hits || 3)) force = true; }
        }
        if (force) { var args = Array.prototype.slice.call(arguments); while (args.length < 8) args.push(undefined); args[7] = true; return oGPD.apply(this, args); }
      } catch (e) {}
      return oGPD.apply(this, arguments);
    };
  }

  // ── 三重矢二：夢域鏡遞減 −10% → −6%（每支箭）──
  if (typeof W.__afkTripleArrowMult === 'function') {
    var oTAM = W.__afkTripleArrowMult;
    W.__afkTripleArrowMult = function (actor, opt) {
      var v = oTAM.apply(this, arguments);
      try {
        if (stageOf(actor) >= 2 && !(opt && opt.second)) {
          var c = cur(); if (c && c.actor === actor) { c.tri = (c.tri || 0) + 1; var n = c.tri; v = n <= 3 ? 1 : Math.max(0.30, 1 - 0.06 * (n - 3)); }
        }
      } catch (e) {}
      return v;
    };
  }

  // ── 精準射擊三：期間無視硬皮（玩家一般攻擊與技能）──
  if (typeof W.mobHardSkin === 'function') {
    var oMHS = W.mobHardSkin;
    W.mobHardSkin = function (m) {
      try { var p = P(), c = cur(); if (p && c && c.actor === p && stageOf(p) >= 3 && p.buffs && p.buffs.sk_elf_preciseshot > 0) return 0; } catch (e) {}
      return oMHS.apply(this, arguments);
    };
  }

  // ── 屠宰者一：每層弱點曝光 +10 → +15（每刀）；會心一擊二：倍率上限 ×10 → ×12 ──
  dealtHooks.push(function (c, a, t, amount) {
    var id = c.sk && c.sk._afkSuId, st = stageOf(a);
    if (id === 'sk_dragon_slaughter' && st >= 1 && (t.weakExpose || 0) > 0) amount += 5 * t.weakExpose;
    if (c.darkCrit && st >= 2) amount *= 1.2;
    return amount;
  });
  // 會心一擊：一 HP 消耗 50% → 40%；二 ×1.2（上面）；三 MP 只扣一半
  var DCRIT = DB.skills.sk_dark_crit;
  if (DCRIT) { try { Object.defineProperty(DCRIT, '_afkSuId', { value: 'sk_dark_crit', enumerable: false }); } catch (e) {} }
  var darkCritAround = function (a, fn, self, args) {
    var st = stageOf(a), hp0 = a === P() ? a.hp : a.curHp, mp0 = a.mp, mhp = a.mhp || 1;
    var r = withCtx(a, null, fn, self, args, { pct: true, darkCrit: true });
    try {
      var hp1 = a === P() ? a.hp : a.curHp;
      if (hp1 < hp0 && st >= 1) { var back = Math.floor(mhp * 0.1); if (a === P()) a.hp = Math.min(mhp, a.hp + back); else a.curHp = Math.min(mhp, a.curHp + back); }
      if (st >= 3 && a.mp < mp0) a.mp = Math.floor(mp0 / 2);
    } catch (e) {}
    return r;
  };
  if (DCRIT && typeof W.castSkill === 'function') {
    var oCast2 = W.castSkill;
    W.castSkill = function (skId) {
      var p = P(); if (skId === 'sk_dark_crit' && p && stageOf(p)) return darkCritAround(p, oCast2, this, arguments);
      return oCast2.apply(this, arguments);
    };
  }
  if (typeof W.allyDarkCrit === 'function') {
    var oADC = W.allyDarkCrit;
    W.allyDarkCrit = function (ally) { if (ally && stageOf(ally)) return darkCritAround(ally, oADC, this, arguments); return oADC.apply(this, arguments); };
  }

  // ── 呼喚盟友：二 傭兵補的那一下 ×1.3；三 寵物、召喚物、城堡護衛也補一下 ──
  if (typeof W.allyAttackOnce === 'function') {
    var oAAO = W.allyAttackOnce;
    W.allyAttackOnce = function (ally) {
      var c = cur();
      if (c && c.call && stageOf(c.actor) >= 2 && ally) return withCtx(ally, null, oAAO, this, arguments, { pct: false, mult: 1.3 });
      return oAAO.apply(this, arguments);
    };
  }
  var callExtras = function () {
    var t = null; try { t = getTarget(); } catch (e) {} if (!t || !(t.curHp > 0)) return;
    var p = P(); if (!p) return;
    try { if (typeof petsOutList === 'function' && typeof petAttackOnce === 'function' && typeof petDerive === 'function') petsOutList().forEach(function (pet) { if (!pet || pet._downed) return; var d = petDerive(pet); if (d && t.curHp > 0) petAttackOnce(pet, d, t); }); } catch (e) {}
    try { if (typeof guardAttackOnce === 'function' && typeof guardDerive === 'function') (p.guardsV2 || []).forEach(function (g) { if (!g || g._downed || t.curHp <= 0) return; var d = guardDerive(g); if (d) guardAttackOnce(g, d, t); }); } catch (e) {}
    try { if (typeof summonV2AttackOnce === 'function') (p.summonsV2 || []).forEach(function (s) { if (!s || s._downed || t.curHp <= 0) return; var d = EV('typeof _sumDeriveAny === "function" ? _sumDeriveAny : null'); d = d ? d(s) : null; if (d) summonV2AttackOnce(s, d, t); }); } catch (e) {}
    try { var i = mapState.mobs.findIndex(function (m) { return m && m.uid === t.uid; }); if (t.curHp <= 0 && i !== -1) killMob(i); } catch (e) {}
  };
  if (typeof W.castSkill === 'function') {
    var oCast3 = W.castSkill;
    W.castSkill = function (skId) {
      var p = P(), sk = DB.skills[skId];
      if (!p || !sk || !sk.callAllies || !stageOf(p)) return oCast3.apply(this, arguments);
      var r = withCtx(p, null, oCast3, this, arguments, { pct: false, call: true });
      if (r && stageOf(p) >= 3) callExtras();
      return r;
    };
  }
  if (typeof W.allyRoyalAct === 'function') {
    var oRA2 = W.allyRoyalAct;
    W.allyRoyalAct = function (ally) { if (ally && stageOf(ally) >= 2) return withCtx(ally, null, oRA2, this, arguments, { pct: false, call: true }); return oRA2.apply(this, arguments); };
  }

  // ── 精準目標：二 等級 ÷10 → ÷8（沒精通 ÷15 → ÷12）；三 對頭目效果 ×1.5 ──
  if (typeof W.fragileMult === 'function') {
    var oFM = W.fragileMult;
    W.fragileMult = function (t) {
      var v = oFM.apply(this, arguments);
      try {
        var p = P(), pp = null;
        if (p && p.buffs && p.buffs.sk_royal_precise > 0) pp = p;
        else if (p) GiranPartyView.combatAllies(p).some(function (a) { if (a && !a._downed && a.buffs && a.buffs.sk_royal_precise > 0) { pp = a; return true; } return false; });
        var st = stageOf(pp);
        if (pp && st >= 2) {
          var div = pp.mastery === 'k_royal_pledge' || mOf(pp, 'k_royal_pledge') ? 10 : 15, lv = pp.lv || 1;
          var oldK = (1 + lv / div) / 100, newK = (1 + lv / (div === 10 ? 8 : 12)) / 100;
          if (st >= 3 && t && t.boss) newK *= 1.5;
          v = v / (1 + oldK) * (1 + newK);
        }
        if (titanFlag.on && titanFlag.t === tk()) { titanFlag.on = false; var a0 = titanFlag.a; if (stageOf(a0) >= 2) v *= 1.3; if (stageOf(a0) >= 3) { var heal = Math.floor((a0.mhp || 0) * 0.01); if (a0 === P()) a0.hp = Math.min(a0.mhp, a0.hp + heal); } }
      } catch (e) {}
      return v;
    };
  }

  // ── 泰坦：一 門檻 80% → 90%（沒精通 40% → 50%）；二 反射量 +30%；三 每次反射回 HP 1% ──
  var titanFlag = { on: false, t: -1, a: null };
  if (typeof W.titanThreshold === 'function') {
    var oTT = W.titanThreshold;
    W.titanThreshold = function () {
      var v = oTT.apply(this, arguments);
      try {
        var p = P();
        if (p && stageOf(p) >= 1) {
          v = Math.min(0.95, v + 0.1);
          if (p.hp < p.mhp * v && (hasSk(p, 'sk_warrior_titan_rock') || hasSk(p, 'sk_warrior_titan_magic'))) { titanFlag.on = true; titanFlag.t = tk(); titanFlag.a = p; }   // 下一個傷害倍率查詢＝這一下的反射
        }
      } catch (e) {}
      return v;
    };
  }

  // ── 精靈：一 精靈傷害 +20%；二 全體法術 15% → 25%；三 全體法術傷害 +30% ──
  if (typeof W.spiritAttackOnce === 'function') {
    var oSAO = W.spiritAttackOnce;
    W.spiritAttackOnce = function (s, t, owner) {
      var o = owner || P(), st = stageOf(o);
      if (!st) return oSAO.apply(this, arguments);
      var K = EV('typeof SPIRIT_KING !== "undefined" ? SPIRIT_KING : null'), p0 = K && K.aoe ? K.aoe.p : null;
      if (K && K.aoe && st >= 2) K.aoe.p = 0.25;
      try { return withCtx(o, null, oSAO, this, arguments, { pct: false, spirit: true }); }
      finally { if (K && K.aoe && p0 != null) K.aoe.p = p0; }
    };
  }
  dealtHooks.push(function (c, a, t, amount) {
    if (!c.spirit) return amount;
    var st = stageOf(a);
    amount *= 1.2;
    if (c.n > 1 && st >= 3) amount *= 1.3;   // 第一下是精靈本身，之後是全體法術
    return amount;
  });

  // ── 疼痛的歡愉三：反彈 +30% ──
  var linkPain = function () {
    if (typeof W.__afkPainRf !== 'function' || W.__afkPainRf._afkSu) return;
    var o = W.__afkPainRf;
    var f = function (ent) { var v = o.apply(this, arguments); try { if (stageOf(ent) >= 3 && v > 0) v = v * 1.3; } catch (e) {} return v; };
    f._afkSu = true; W.__afkPainRf = f;
  };
  linkPain(); try { document.addEventListener('DOMContentLoaded', linkPain); } catch (e) {}

  // ── 冰雪颶風：二 每 4 秒 → 3 秒（玩家）；三 冰凍命中 −3 → +3、被凍住的敵人受到的傷害 +15% ──
  var STORM = DB.skills.sk_blizzard_storm;
  if (STORM) {
    try {
      var baseIv = STORM.stormInterval || 40;
      Object.defineProperty(STORM, 'stormInterval', { configurable: true, enumerable: true,
        get: function () { var p = P(), c = cur(); if (!c && p && stageOf(p) >= 2 && p.buffs && p.buffs.sk_blizzard_storm > 0) return 30; return baseIv; },
        set: function (v) { baseIv = v; } });
    } catch (e) {}
  }
  if (typeof W.stormBuffTick === 'function') {
    var oSBT = W.stormBuffTick;
    W.stormBuffTick = function (sk) {
      var p = P();
      if (!(sk === STORM && p && stageOf(p) >= 3)) return oSBT.apply(this, arguments);
      var undo = applyPatch(sk, { freezeHitOff: 3 });
      try { return withCtx(p, null, oSBT, this, arguments, { pct: true, frost: true }); } finally { undo(); }
    };
  }
  dealtHooks.push(function (c, a, t, amount) { if (c.frost) mark(t, 'frost', 60, 0.15); return amount; });

  // ── 立方：二 四種的觸發間隔各 −1 秒；三 立方的傷害、回復 +30% ──
  var CUBES = ['sk_illu_cube_burn', 'sk_illu_cube_quake', 'sk_illu_cube_shock', 'sk_illu_cube_harmony'];
  var cubePatch = function (a) {
    var st = stageOf(a), undos = [];
    if (st < 2) return null;
    CUBES.forEach(function (id) {
      var sk = DB.skills[id]; if (!sk || !sk.cube) return;
      var pt = { iv: Math.max(10, (sk.cube.iv || 40) - 10) };
      if (st >= 3 && sk.cube.val) pt.val = Math.round(sk.cube.val * 1.3);
      undos.push(applyPatch(sk.cube, pt));
    });
    return function () { for (var i = undos.length - 1; i >= 0; i--) undos[i](); };
  };
  ['cubeTick', 'allyCubeTick'].forEach(function (name) {
    var o = W[name]; if (typeof o !== 'function') return;
    W[name] = function () {
      var a = name === 'cubeTick' ? P() : arguments[0];
      var undo = a ? cubePatch(a) : null;
      try { return o.apply(this, arguments); } finally { if (undo) undo(); }
    };
  });
  dealtHooks.push(function (c, a, t, amount) { if (c.cube && stageOf(a) >= 3) amount *= 1.3; return amount; });

  // ── 異常狀態：技能施放中的異常 → 持續 +%、失敗時依 +% 再判定一次；衝擊之暈三 8 秒、暈住頭目；奪命之雷三 王的易傷 ──
  if (typeof W.applyMobStatus === 'function') {
    var oAMS = W.applyMobStatus;
    W.applyMobStatus = function (m, st0, name) {
      var c = cur(), a = c && c.actor, s = stageOf(a);
      if (!m || !st0 || !s || !c.pct) return oAMS.apply(this, arguments);
      var k = pctOf(a), stx = Object.assign({}, st0), kind = stx.kind;
      if (stx.dur) stx.dur = Math.round(stx.dur * (1 + k) * 10) / 10;
      if (name === '衝擊之暈' && kind === 'stun' && s >= 3) stx.dur = Math.max(stx.dur, Math.round(8 * (1 + k) * 10) / 10);
      var args = Array.prototype.slice.call(arguments); args[1] = stx;
      var before = m.st ? (m.st[kind] || 0) : 0, r = oAMS.apply(this, args);
      var ok = !!(m.st && (m.st[kind] || 0) > before);
      if (!ok && !(m.boss && typeof BOSS_IMMUNE !== 'undefined' && BOSS_IMMUNE.indexOf(kind) >= 0) && rnd() < k) { r = oAMS.apply(this, args); ok = !!(m.st && (m.st[kind] || 0) > before); }
      try {
        if (name === '衝擊之暈' && s >= 3 && ok && m.boss) mark(m, 'stunboss', 80, 0.10);
        if (c.sk && c.sk._afkSuId === 'sk_dragon_deathlightning' && s >= 3 && m.boss && !ok) mark(m, 'dlvuln', 60, 0.10);
      } catch (e) {}
      return r;
    };
  }
  // 衝擊之暈二：敏捷加的暈眩率上限 60% → 70%（轉生騎士的全畫面衝擊之暈，afk-knight-shock 問這裡）
  W.__afkSkillUpStunCap = function (a) { return stageOf(a) >= 2 ? 0.7 : 0.6; };

  // ── 受到傷害：增幅防禦、暗隱術三、鏡像三 ──
  var R = W.AFK_RELIC_RUNTIME;
  if (R && typeof R.incoming === 'function') {
    var oInc = R.incoming;
    R.incoming = function (actor, amount, attacker, opts) {
      var v = oInc.apply(this, arguments);
      try {
        var s = stageOf(actor); if (!s || !(v > 0) || !isMember(actor)) return v;
        var b = actor.buffs || {}, kind = (opts && opts.kind) || 'melee', t = tk(), me = actor === P();
        var hp = me ? actor.hp : actor.curHp, mhp = actor.mhp || 1;
        if (b.sk_dark_stealth > 0 && s >= 3 && kind === 'magic') {   // 暗隱術三：也能迴避一次魔法
          b.sk_dark_stealth = 0; actor._darkStealthCd = t + 30;
          try { logCombat('<span class="text-fuchsia-300">' + (me ? '你' : '協力·' + (actor._allyName || '')) + '的暗影隱蔽擋下了魔法。</span>', 'evade'); } catch (e) {}
          if (me) { try { calcStats(); } catch (e) {} }
          return 0;
        }
        if (b.sk_illu_mirror > 0 && s >= 3 && t >= (actor._afkSuMirror || 0)) {   // 鏡像三：每 20 秒擋下一次攻擊
          actor._afkSuMirror = t + 200;
          try { logCombat('<span class="text-sky-300">' + (me ? '你' : '協力·' + (actor._allyName || '')) + '的鏡像替你擋下了這一擊。</span>', 'evade'); } catch (e) {}
          return 0;
        }
        if (b.sk_reduction_armor > 0) {
          var lv = Math.max(1, actor.lv || 1), dr = s >= 3 ? Math.floor(lv / 6) : Math.floor(lv / 8);
          if (s >= 2 && kind === 'magic') v = Math.max(1, v - dr);   // 增幅防禦二：同樣多的魔法傷害減免
          if (s >= 3 && hp < mhp * 0.3) v = Math.max(1, v - dr);    // 增幅防禦三：HP<30% 減免再 ×2
        }
      } catch (e) {}
      return v;
    };
  }

  // ── 迴避之後：暗隱術二 下一擊必定爆擊；鏡像二 20% 反擊 ──
  (function () {
    var prev = W.__afkOnEvade;
    W.__afkOnEvade = function (ent, mob) {
      if (typeof prev === 'function') { try { prev.apply(this, arguments); } catch (e) {} }
      try {
        var s = stageOf(ent); if (!s || ent !== P()) return;
        if (s >= 2 && ent.buffs && ent.buffs.sk_dark_stealth > 0) ent._afkSuSure = true;
        if (s >= 2 && ent.buffs && ent.buffs.sk_illu_mirror > 0 && mob && mob.curHp > 0 && rnd() < 0.2 && typeof W.procCounter === 'function') W.procCounter(mob);
      } catch (e) {}
    };
  })();

  // ── 每一刻之後：暗隱術冷卻、魔法屏障、狂暴的攻速結束 ──
  var lastShield = 0;
  var postTick = function () {
    var p = P(); if (!p || p.classicMode) return;
    var t = tk();
    party().forEach(function (a) {   // 暗隱術：一 冷卻 5 → 4 秒；三 3 秒
      if (!a) return; var s = stageOf(a); if (!s) return;
      var cd = a._darkStealthCd || 0;
      if (cd > t && a._afkSuCdSeen !== cd && cd - t >= 45) { var nc = cd - (s >= 3 ? 20 : 10); a._darkStealthCd = nc; a._afkSuCdSeen = nc; }
    });
    var s = stageOf(p);
    if (s) {
      var sh = (p.buffs && p.buffs.sk_magic_shield) || 0;
      if (lastShield > 0 && sh <= 0 && (p.magicShieldCd || 0) >= 3) {   // 魔法屏障剛擋下：一 冷卻 3 → 1 秒；二 回 MP 10%
        p.magicShieldCd = 1;
        if (s >= 2) p.mp = Math.min(p.mmp || 0, (p.mp || 0) + Math.floor((p.mmp || 0) * 0.1));
      }
      lastShield = sh;
      if (s >= 3 && sh <= 0 && !(p.magicShieldCd > 0) && hasSk(p, 'sk_magic_shield') && t % 10 === 0 && !String(mapState.current || '').startsWith('town_')) { try { castSkill('sk_magic_shield'); } catch (e) {} }   // 三：自動重新展開
      if (p._afkSuBzUntil && p._afkSuBzUntil <= t) { p._afkSuBzUntil = 0; try { calcStats(); } catch (e) {} }
    }
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () { var r = oTick.apply(this, arguments); try { postTick(); } catch (e) {} return r; };
  }

  // ── 面板（recomputeStats 之後）：血之渴望、狂暴攻速、粉碎、精準射擊、全部增益的數值 +% ──
  var BUFF_KEYS = ['meleeDmg', 'meleeHit', 'rangedDmg', 'rangedHit', 'extraDmg', 'extraHit', 'magicDmg', 'er', 'mpR', 'dr'];
  if (typeof W.recomputeStats === 'function') {
    var oRe2 = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oRe2.apply(this, arguments);
      try {
        var p = P(), s = stageOf(p); if (!p || !s || !p.d) return r;
        var d = p.d, b = p.buffs || {}, k = pctOf(p), t = tk();
        if (b.sk_dragon_bloodlust > 0 && d.aspd) d.aspd = d.aspd * 1.15 / 1.20;   // 血之渴望一：+15% → +20%
        if ((p._afkSuBzUntil || 0) > t && d.aspd) d.aspd = d.aspd / 1.2;          // 狂暴三：3 秒攻速 +20%
        if (hasSk(p, 'sk_warrior_crush')) { var cb = crushBonus(p); d.meleeDmg = (d.meleeDmg || 0) + Math.round(cb * 0.2); if (s >= 2) d.rangedDmg = (d.rangedDmg || 0) + Math.round(cb * 1.2 * 0.5); }   // 粉碎一 ×1.2、二 遠程吃一半
        if (s >= 2 && b.sk_elf_preciseshot > 0) d.rangedCrit = (d.rangedCrit || 0) + 5;   // 精準射擊二
        if (k > 0) Object.keys(b).forEach(function (sid) {   // 增益數值 +%（只算自己學會的職業技能）
          if (!(b[sid] > 0) || !hasSk(p, sid)) return; var sk = DB.skills[sid]; if (!sk || !sk.d) return;
          BUFF_KEYS.forEach(function (key) { var v = Number(sk.d[key]) || 0; if (v) d[key] = (Number(d[key]) || 0) + Math.round(v * k); });
          if (sk.d.ac) d.ac = (Number(d.ac) || 0) - Math.round(sk.d.ac * k);
        });
      } catch (e) {}
      return r;
    };
  }

  // ── NPC：席琳神殿 技藝導師 薇爾娜 ──
  var NPC_ID = 'npc_afk_skillup', TOWN = 'town_sherine', NPC_SPR = '6804';   // 女性外型（席琳神殿裡沒人用）
  try {
    var def = { id: NPC_ID, n: '技藝導師 薇爾娜', title: '技能強化', type: 'quest', classicHide: true,
      d: '在席琳神殿替冒險者重新磨亮技藝的導師。她說，技藝不會因為輪迴而消失，只會被遺忘。' };
    var L = W.__afkLore; if (L && L.addNpc) L.addNpc(TOWN, def, NPC_SPR, null); else if (DB.towns && DB.towns[TOWN]) DB.towns[TOWN].npcs.push(def);
    if (typeof NPC_SPR_FIXED !== 'undefined' && !NPC_SPR_FIXED[NPC_ID]) NPC_SPR_FIXED[NPC_ID] = NPC_SPR;
  } catch (e) {}

  // 介面只顯示自己職業的招牌技能（玩家 2026-11-06 20:19）；隱藏規則的部分只寫「更強」
  var STAGE_TXT = [null,
    { n: '第一階段', all: '全部職業技能 +5%（傷害、治療、增益數值、異常狀態的機率與持續）' },
    { n: '第二階段', all: '全部職業技能累計 +10%' },
    { n: '第三階段', all: '全部職業技能累計 +20%' }];
  var CLS_TXT = {
    knight: [null,
      ['衝擊之暈：追加傷害提高', '反擊屏障：持續加倍', '增幅防禦：傷害減免提高'],
      ['衝擊之暈：暈眩機率上限提高', '反擊屏障：反擊、居合傷害 ×2.5', '增幅防禦：也減少魔法傷害'],
      ['衝擊之暈：暈眩 8 秒，暈住頭目時全隊對牠的傷害 +10%', '反擊屏障：反擊、居合必定爆擊', '增幅防禦：減免再提高，HP 低於 30% 時加倍']],
    mage: [null,
      ['流星雨：15 發', '冰雪颶風：持續 1.5 倍', '魔法屏障：擋下後更快能再放'],
      ['流星雨：範圍傷害更強', '冰雪颶風：每 3 秒一次', '魔法屏障：擋下時回復 MP'],
      ['流星雨：MP 消耗降低、冷卻更短', '冰雪颶風：更容易凍住，凍住的敵人受到傷害 +15%', '魔法屏障：自動重新展開']],
    elf: [null,
      ['三重矢：多 1 箭', '精準射擊：持續加倍', '召喚強力屬性精靈：精靈傷害 +20%'],
      ['三重矢：席琳夢域鏡裡後面的箭不容易變弱', '精準射擊：期間遠距離爆擊率 +5%', '召喚強力屬性精靈：精靈王更常放全體法術'],
      ['三重矢：最後一箭必定爆擊', '精準射擊：期間無視硬皮', '召喚強力屬性精靈：全體法術傷害 +30%']],
    dark: [null,
      ['會心一擊：HP 消耗 50% → 40%', '雙重破壞：更容易觸發', '暗隱術：冷卻 5 → 4 秒'],
      ['會心一擊：倍率 ×10 → ×12', '雙重破壞：×2 → ×2.5', '暗隱術：迴避後下一擊必定爆擊'],
      ['會心一擊：只消耗一半 MP', '雙重破壞：拿匕首也有效', '暗隱術：冷卻 3 秒，也能擋一次魔法']],
    dragon: [null,
      ['屠宰者：每層弱點曝光的加成提高', '奪命之雷：骰數 8 → 11', '血之渴望：攻速 +15% → +20%'],
      ['屠宰者：3 → 4 刀', '奪命之雷：HP 消耗 35 → 20', '血之渴望：持續加倍'],
      ['屠宰者：幾乎不消耗 HP', '奪命之雷：打不暈王時，讓王 6 秒受到的傷害 +10%', '血之渴望：幾乎不消耗 HP']],
    illusion: [null,
      ['疼痛的歡愉：持續加倍', '鏡像：迴避提高', '立方：持續 1.5 倍'],
      ['疼痛的歡愉：幾乎不消耗 HP', '鏡像：迴避成功時可能反擊', '立方：觸發間隔縮短'],
      ['疼痛的歡愉：反彈 +30%', '鏡像：每 20 秒擋下一次攻擊', '立方：效果 +30%']],
    warrior: [null,
      ['粉碎：加成 ×1.2', '狂暴：更容易觸發', '泰坦：更早觸發'],
      ['粉碎：遠程攻擊也有一半', '狂暴：×2 → ×2.5', '泰坦：反射傷害 +30%'],
      ['粉碎：對頭目更強', '狂暴：觸發後 3 秒攻速 +20%', '泰坦：每次反射回復 HP']],
    royal: [null,
      ['呼喚盟友：冷卻縮短', '精準目標：持續加倍', '勇猛意志：更容易觸發'],
      ['呼喚盟友：傭兵那一下 ×1.3', '精準目標：效果提高', '勇猛意志：×1.5 → ×1.8'],
      ['呼喚盟友：寵物、召喚物、城堡護衛也一起出手', '精準目標：對頭目 ×1.5', '勇猛意志：觸發時全隊 3 秒傷害 +10%']]
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var render = function (box) {
    var p = P(); if (!box || !p) return;
    var st = stageOf(p), h = '<p class="afk-lore">「技藝不會因為輪迴而消失，只會被遺忘。把材料拿來，我幫你想起來。」</p>';
    h += '<p class="note">目前：' + (st ? STAGE_TXT[st].n + '（' + STAGE_TXT[st].all + '）' : '還沒強化') + '。每個角色各自計算，照順序升級，一定成功。傭兵要「重新招募」才會用到新的階段。</p>';
    for (var s = 1; s <= 3; s++) {
      var done = st >= s, next = st + 1 === s, T2 = STAGE_TXT[s];
      var cost = COST[s].map(function (x) { var have = count(x[0]); return esc(nameOf(x[0])) + ' ×' + x[1].toLocaleString() + (next ? '（背包 ' + have.toLocaleString() + '）' : ''); }).join('、');
      var sig = (CLS_TXT[p.cls] && CLS_TXT[p.cls][s]) || [];
      h += '<div class="card' + (done ? ' on' : '') + '"><b>' + T2.n + (done ? '（完成）' : '') + '</b><p>' + T2.all + '</p>' +
        (sig.length ? '<p>' + sig.map(function (x) { return '・' + esc(x); }).join('<br>') + '</p>' : '') + '<p class="note">材料：' + cost + '</p>' +
        (next ? '<button type="button" data-su="1">強化</button>' : '') + '</div>';
    }
    box.innerHTML = h;
  };
  var css = function () {
    if (document.getElementById('afk-skillup-css')) return;
    var s = document.createElement('style'); s.id = 'afk-skillup-css';
    s.textContent = '.afk-su{color:#e2e8f0;font-size:14px;line-height:1.7}.afk-su p{margin:6px 0}.afk-su .note{color:#cbd5e1}' +
      '.afk-su .card{border:1px solid #334155;border-radius:8px;padding:10px 12px;margin:10px 0;background:rgba(15,23,42,.6)}' +
      '.afk-su .card.on{border-color:#facc15;box-shadow:0 0 8px rgba(161,98,7,.6)}.afk-su .card b{color:#fde68a;font-size:15px}' +
      '.afk-su button{padding:6px 14px;border-radius:6px;background:#6d28d9;color:#fff;border:1px solid #a78bfa;font-size:14px;font-weight:bold}';
    document.head.appendChild(s);
  };
  var embed = function (div) {
    if (!div) return; css();
    div.innerHTML = '<div class="afk-su"><div class="box"></div></div>';
    var host = div.querySelector('.afk-su');
    host.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b || !b.dataset.su) return;
      var go = function () { upgrade(); render(host.querySelector('.box')); };
      var msg = '確定要進行技能強化嗎？材料會直接扣掉，不能還原。';
      if (W.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '技能強化', message: msg, okText: '強化', cancelText: '取消', onOk: go }); else if (confirm(msg)) go();
    });
    render(host.querySelector('.box'));
  };
  if (typeof W.interactNPC === 'function') {
    var oNpc = W.interactNPC;
    W.interactNPC = function (npcId) {
      var r = oNpc.apply(this, arguments);
      if (npcId === NPC_ID) { try { embed(document.getElementById('interaction-content')); } catch (e) {} }
      return r;
    };
  }

  var SIG_NOTE = ['召喚強力屬性精靈：只做傷害 +20%（HP 沒加）；三改成「全體法術傷害 +30%」', '立方三：改成「效果 +30%」（立方本來就能同時展開）', '魔法屏障三：改成「自動重新展開」（傭兵沒有屏障的擋招判定）',
    '泰坦三：改成「每次反射回 HP 1%」（子彈的迴避 +50 寫死在核心）', '只有你本人有：冰雪颶風每 3 秒、泰坦門檻與反射、暗隱術迴避後必爆、鏡像反擊、三重矢最後一箭必爆、狂暴攻速、呼喚盟友三（寵物等一起出手）',
    '勇猛意志：修習「血誓王劍」的人維持原本的觸發（技藝那一段另外擲），不換成強化後的數值'];
  W.__afkSkillUp = { CLS_TXT: CLS_TXT, dmgOk: dmgOk, stageOf: stageOf, pctOf: pctOf, upgrade: upgrade, SIG: SIG, SIG_NOTE: SIG_NOTE, COST: COST, patchFor: patchFor, NPC_ID: NPC_ID,
    _set: function (n) { var p = P(); if (p) { p.afkSkillUp = Math.max(0, Math.min(3, n | 0)); try { calcStats(); } catch (e) {} } } };
  console.log('[AFK] 已啟用：技能強化（席琳神殿 技藝導師 薇爾娜）');
})();

}catch(e){try{console.error("[pack] afk-skillup.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-dreamquest.js */
/* ============================================================================
 * afk-dreamquest.js — 夢域鏡任務線「水面下的證詞」（7 章；設計稿 docs/story-design.md 第三節 a、第七節；Ping 11-07 05:18「劇情現在開始實作」）
 *
 *   開放：世界是席琳夢域鏡，而且挑戰過終焉第一階層（輸贏都算，player.afkFinal 有紀錄）。
 *   接取人：伊奧（1、7）、扎爾（2）、魔法師 喬（3）、迷幻森林之母（4）、奧拉奇里亞（5）、無名的說書人（6，新 NPC，席琳神殿，完成第 5 章後才出現）。
 *   每位接取人都看得到整條任務線（共用 afk-lore-kit 的卡片介面）。
 *   任務道具只在夢域鏡世界、接取中、還沒集滿時掉（不走 MOB_DROPS，改由 killMob 判斷，才能限定世界與「一般怪」）。
 *   額外條件：
 *     第 3 章：要先完成「知識與背叛」第 7 章。
 *     第 5 章：要打贏終焉第二階層（afkFinalTier.t2 === 'win'）。
 *     第 6 章：八位長老各算一次、第 5 章四條龍各算一次（同一隻重複打不會多給）。
 *     第 7 章：暗夢星迴的試煉頭目 ×3；時空裂痕（夢域鏡）撐過 30 分鐘 → 光之楔的碎片；交付時身上要裝著粹煉過的之魂。
 *   獎勵一律在第一次交付時給（每個角色每章只做一次）。
 *   經典模式沒有；外掛開關 dreamquest。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  if (W.AFK_TOGGLES && W.AFK_TOGGLES.register) W.AFK_TOGGLES.register({ id: 'dreamquest', name: '劇情「水面下的證詞」', desc: '夢域鏡任務線 7 章（伊奧、扎爾、喬、迷幻森林之母、奧拉奇里亞、無名的說書人）', group: '劇情', def: true });
  if (W.AFK_TOGGLES && !W.AFK_TOGGLES.enabled('dreamquest')) return;
  var L = W.__afkLore;
  if (!L || typeof DB === 'undefined' || typeof TRIAL_Q === 'undefined') { console.warn('[AFK-dreamquest] 缺少 afk-lore-kit，略過'); return; }
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var QC = function (p) { return (typeof questCls === 'function') ? questCls(p) : (p && p.cls); };   // 11-16：覺醒職業照本職的任務線走
  var esc = L.esc, sys = L.sys;
  var classic = function (p) { return !!(p && p.classicMode); };
  var dreamOn = function (p) { p = p || P(); return !!(p && p.sherineDream && p.sherineMad); };
  var triedFinal = function (p) { return !!(p && p.afkFinal && typeof p.afkFinal === 'object'); };
  var LINE_ID = 'dreamq';
  var STORY_NPC = 'npc_afk_storyteller', STORY_N = '無名的說書人';
  var IMG = 'assets/icons/items/';

  // ── 任務道具 ──
  var Q = {
    drop: { id: 'afk_dq_drop', n: '倒映金光的水滴', img: IMG + '原石碎片.png', d: '伊娃王國的水滴，本該是黑色的夢裡，卻浮著一點會灼手的金光。' },
    grace: { id: 'afk_dq_grace', n: '灼痕恩賜殘片', img: IMG + '原石碎片.png', d: '從怪物身上剝下的「席琳的恩賜」，邊緣留著聖光的灼痕。' },
    ledger: { id: 'afk_dq_ledger', n: '死神的收魂簿', img: IMG + '古老的交易文件.png', d: '鐮刀死神的簿子。上面寫的亡魂歸處不是冥界，而是「天上」。' },
    plan: { id: 'afk_dq_plan', n: '鏡門的設計稿', img: IMG + '古代的卷軸.png', d: '象牙塔學者畫的鏡門草圖，落款不是名字，而是一道光。' },
    note: { id: 'afk_dq_note', n: '老師的批註', img: IMG + '古代的卷軸.png', d: '哈汀之影留下的一行字：「這扇門只能從外面開。」' },
    dew: { id: 'afk_dq_dew', n: '發光的生命之露', img: IMG + '原石碎片.png', d: '提卡爾深處被截下的生命之露，正發著不屬於世界之樹的光。' },
    book: { id: 'afk_dq_book', n: '祭壇的供奉帳', img: IMG + '妖魔搜索文件.png', d: '庫庫爾坎祭壇的帳冊，收件人一欄寫的不是庫庫爾坎。' },
    scar: { id: 'afk_dq_scar', n: '龍的夢痕', img: IMG + '原石碎片.png', d: '四龍做著同一個夢：母親在一座很高的塔上，被光切成兩半。' },
    echo: { id: 'afk_dq_echo', n: '裂痕的核心殘響', img: IMG + '原石碎片.png', d: '吉爾塔斯撕開的裂痕裡，有一道是連到天上的。' },
    stair: { id: 'afk_dq_stair', n: '斷裂的天梯石', img: IMG + '原石碎片.png', d: '傲慢之塔頂端掉落的石塊，表面刻著通往神界的階梯紋。' },
    sutra: { id: 'afk_dq_sutra', n: '被改寫的經文', img: IMG + '古代的卷軸.png', d: '長老們藏著的經文，一頁之中有兩種不同時代的筆跡。' },
    eye: { id: 'afk_dq_eye', n: '投影背後的金色眼睛', img: IMG + '原石碎片.png', d: '暗夢星迴的投影倒下時，背後留下一隻還在轉動的金色眼睛。' },
    wedge: { id: 'afk_dq_wedge', n: '光之楔的碎片', img: IMG + '原石碎片.png', d: '把夢域鏡釘在某人視線底下的楔子碎片。' }
  };
  L.addItem('afk_dq_lens', { n: '無光的鏡片', type: 'etc', c: 'text-fuchsia-300', img: IMG + '原石碎片.png', noUse: true, noSell: true, questItem: true,
    d: '映不出任何光的鏡片。伊奧說：帶著它沉進死亡之海，你會看見一直在看你的東西。（不會消耗）' });

  var DREAM_TAIL = '（只在席琳夢域鏡世界掉落）';
  var PRIDE_TOP = ['艾莉絲', '木乃伊王', '土精靈王', '水精靈王', '風精靈王', '火精靈王', '騎士范德'];
  var ELDERS = ['長老．琪娜', '長老．安迪斯', '長老．巴塔斯', '長老．巴洛斯', '長老．巴陸德', '長老．拉曼斯', '長老．泰瑪斯', '長老．艾迪爾'];
  var DRAGONS = ['安塔瑞斯', '法利昂', '巴拉卡斯', '林德拜爾'];
  var PRIDE_MAPS = ['pride_91_100']; for (var pf = 91; pf <= 100; pf++) PRIDE_MAPS.push('pride_f' + pf);
  // 掉落規則：maps＝在這些地圖打倒一般怪；names＝打倒這些名字的怪（含頭目）；uniq＝同一種只算一次
  var RULE = {
    afk_dq_drop: { maps: ['eva_kingdom'] },
    // 11-21（Ping 回報）：傲慢之塔「攀登」模式每層是 pride_f91～pride_f100，原本只認 pride_91_100 → 攀登時不會掉
    afk_dq_grace: { maps: PRIDE_MAPS, normalOnly: true },
    afk_dq_ledger: { names: ['邪惡的鐮刀死神', '邪惡的鐮刀死神(支配)'] },
    afk_dq_plan: { maps: ['zone_41'] },
    afk_dq_note: { names: ['哈汀之影'] },
    afk_dq_dew: { maps: ['tikal_deep'] },
    afk_dq_book: { names: ['提卡爾杰弗雷庫(雄)', '提卡爾杰弗雷庫(雌)'], uniqCap: 2 },
    afk_dq_scar: { dragon: true },
    afk_dq_echo: { names: ['真‧吉爾塔斯'] },
    afk_dq_stair: { maps: PRIDE_MAPS, normalOnly: true },
    afk_dq_sutra: { names: ELDERS, uniq: true },
    afk_dq_eye: { dreamStar: true }
  };

  var ch = function (o) { return o; };
  var line = L.defineLine({
    id: LINE_ID, name: '水面下的證詞', hostIds: ['npc_io', 'npc_afk_zal', 'npc_afk_joe', 'npc_mother', 'npc_orachilia', STORY_NPC], hostN: '伊奧',
    intro: '「女神的夢裡從來不下雨。最近，水面上卻浮著光。」——你在死亡之海打倒的席琳，真的是你以為的那個人嗎？（只在席琳夢域鏡世界接取、掉落；要先挑戰過終焉第一階層）',
    outro: '「戴上之魂。它比我們都更早知道。」之魂發出低語：「……終於，沒有光在看了。」帶著無光的鏡片，再沉進死亡之海一次吧。',
    chapters: [
      ch({ lv: 80, title: '不會乾的淚', map: '伊娃王國（任一怪物）・接取：席琳神殿 伊奧',
        story: '伊奧：「女神的夢裡從來不下雨。最近，水面上卻浮著光。」伊娃王國是水之都，席琳原本的水之權柄就在這裡。夢裡的水本來該是黑的——去伊娃王國看看，水是從那裡開始變亮的。',
        reqs: [Object.assign({ need: 30, mobs: [] }, Q.drop, { d: Q.drop.d + DREAM_TAIL })],
        first: [['sherine_crystal', 30], ['afk_dream_crystal', 100], ['afk_mio_shard', 20]] }),
      ch({ lv: 80, title: '恩賜的顏色', map: '傲慢之塔 91～100 樓（一般怪＋邪惡的鐮刀死神）・接取：席琳神殿 扎爾',
        story: '扎爾：「我收了一輩子的魂，從沒見過會發光的。」怪物身上的「席琳的恩賜」帶著聖光的灼痕；鐮刀死神的收魂簿上寫著：歸處——天上。冥界的女主人，什麼時候改住到天上了？',
        reqs: [Object.assign({ need: 40, mobs: [] }, Q.grace, { d: Q.grace.d + DREAM_TAIL }), Object.assign({ need: 3, mobs: [] }, Q.ledger, { d: Q.ledger.d + DREAM_TAIL })],
        first: [['afk_hell_essence', 10], ['afk_asc_shard', 3], ['mat_soulstone_shard', 50]] }),
      ch({ lv: 80, title: '象牙塔的鏡門', map: '象牙塔 8 樓（一般怪）＋哈汀之影・接取：象牙塔 魔法師 喬（要先完成「知識與背叛」）',
        story: '喬：「你每次沉進死亡之海，是誰開的門？你想過嗎？」象牙塔很久以前造過「邊緣卡瑪洛卡」，能讓人傳送進別人的夢。最近有人帶著殷海薩的神諭，要學者造一扇直通神明之夢的鏡門——塔拉斯拒絕了，被逐出塔的那批學者答應了。',
        reqs: [Object.assign({ need: 25, mobs: [] }, Q.plan, { d: Q.plan.d + DREAM_TAIL }), Object.assign({ need: 1, mobs: [] }, Q.note, { d: Q.note.d + DREAM_TAIL })],
        first: [['afk_reverie_crystal', 5], ['ttmi_7102', 500], ['afk_cancel_scroll', 20]] }),
      ch({ lv: 80, title: '被截下的露水', map: '提卡爾神廟地區深處（一般怪）＋庫庫爾坎祭壇 杰弗雷庫・接取：妖精森林 迷幻森林之母',
        story: '迷幻森林之母：「哈爾巴斯睡了，樹卻還在變輕。」生命之露被截下供奉庫庫爾坎，帳上寫的收件人卻不是庫庫爾坎；祭壇上供奉的不是神像，是一面鏡子。世界之樹正在被吸，吸的人不是哈爾巴斯。',
        reqs: [Object.assign({ need: 30, mobs: [] }, Q.dew, { d: Q.dew.d + DREAM_TAIL }), Object.assign({ need: 4, mobs: [] }, Q.book, { d: Q.book.d + '（杰弗雷庫雄、雌各 2 本）' + DREAM_TAIL })],
        first: [['afk_void_stone', 2], ['afk_lament_gem', 50]], dia: 200 }),
      ch({ lv: 80, title: '母親被切開的那一夜', map: '四龍巢穴（任一階的四條龍各一次）＋異界祭壇 真‧吉爾塔斯・接取：燃柳村 奧拉奇里亞（要打贏終焉第二階層）',
        story: '奧拉奇里亞：「第一次諸神之戰，我求過母親住手。這一次……我想求的是另一位。」四龍做著同一個夢：母親在一座很高的塔上被光切成兩半。吉爾塔斯的殘響證明，他撕開的裂痕有一道是連到天上的。',
        reqs: [Object.assign({ need: 4, mobs: [] }, Q.scar, { d: Q.scar.d + '（安塔瑞斯、法利昂、巴拉卡斯、林德拜爾各一次）' + DREAM_TAIL }), Object.assign({ need: 1, mobs: [] }, Q.echo, { d: Q.echo.d + DREAM_TAIL })],
        first: [['afk_fate_unlock', 1], ['afk_asc_stone_wpn', 1], ['afk_hp_scale', 5]] }),
      ch({ lv: 80, title: '拜溫的天梯', map: '傲慢之塔 91～100 樓（一般怪）＋格蘭肯神殿．長老之室 八位長老・接取：席琳神殿 無名的說書人',
        story: '說書人：「人類改寫過一次神話，我笑了。這一次改寫的是神自己，我笑不出來。」拜溫的塔頂還連著神界的門。天使阿納金帶著席琳走上這座塔，對她說「母親願意讓妳回來」。她走到第九十九層，門裡映著一片沒有見過的天空——那是她最後一次完整地回頭。',
        reqs: [Object.assign({ need: 40, mobs: [] }, Q.stair, { d: Q.stair.d + DREAM_TAIL }), Object.assign({ need: 8, mobs: [] }, Q.sutra, { d: Q.sutra.d + '（八位長老各一頁）' + DREAM_TAIL })],
        first: [['afk_abyss_key', 3], ['afk_dark_stardust', 20], ['afk_asc_stone_arm', 1]] }),
      ch({ lv: 80, title: '監視之眼', map: '暗夢星迴（試煉頭目）＋時空裂痕（夢域鏡，撐過 30 分鐘）・接取：席琳神殿 伊奧（交付時要裝著粹煉過的之魂）',
        story: '伊奧：「你一直以為天上那個是月亮吧？死亡之海沒有月亮。」暗夢星迴的夢境者投影，是有人用來觀察強者、記錄戰法的眼睛；光之楔把夢域鏡釘在她的視線底下。打碎眼睛、拿回楔片，戴上之魂——它比我們都更早知道。',
        reqs: [Object.assign({ need: 3, mobs: [] }, Q.eye, { d: Q.eye.d + DREAM_TAIL }), Object.assign({ need: 1, mobs: [] }, Q.wedge, { d: Q.wedge.d + '（席琳夢域鏡的時空裂痕撐過 30 分鐘，結算時取得）' })],
        first: [['afk_runebox_3', 1], ['afk_dream_dust', 100], ['afk_fate_unlock', 1], ['afk_dq_lens', 1]],
        // 11-18：第三階層已經挑戰過（只能一次）或是織星者 → 交付時直接看真相對話（afk-finaltiers）
        onDone: function (p) { try { var used = !!(p && p.afkFinalTier && p.afkFinalTier.t3), sw = !!(p && p.afkStarWeaver); if ((used || sw) && W.__afkTruthTalk) setTimeout(function () { W.__afkTruthTalk(p); }, 1500); } catch (e) {} } })
    ]
  });

  var keyOf = function (i, p) { return L.keyOf(line, i, QC(p || P() || {}) || ''); };
  var chIndexOfKey = function (key) { var m = /^afkL_dreamq_(\d+)_/.exec(String(key || '')); return m ? Number(m[1]) - 1 : -1; };
  var have = function (id) { return typeof questCountId === 'function' ? questCountId(id) : 0; };
  var state = function (p) { p.afkDreamQ = p.afkDreamQ && typeof p.afkDreamQ === 'object' ? p.afkDreamQ : {}; return p.afkDreamQ; };
  var soulRefined = function (p) { var e = p && p.eq && p.eq.rem_soul; return !!(e && typeof e.seteff === 'string' && e.seteff.charAt(e.seteff.length - 1) === '夢'); };
  var hardinDone = function (p) { return trialQStateFor(p, 'afkL_hardin_7_' + QC(p)) === 2; };
  var tier2Won = function (p) { return !!(p.afkFinalTier && p.afkFinalTier.t2 === 'win'); };

  // 每一章額外的接取條件（回傳不能接的原因）
  var gate = function (i, p) {
    if (classic(p)) return '經典模式沒有這條劇情。';
    if (!dreamOn(p)) return '只有在席琳夢域鏡世界才能接取（向席琳祈禱開啟）。';
    if (!triedFinal(p)) return '先去死亡之海挑戰一次終焉第一階層。';
    if (i === 2 && !hardinDone(p)) return '魔法師 喬：「先把老師的事了結。」（要先完成「知識與背叛」第 7 章）';
    if (i === 4 && !tier2Won(p)) return '奧拉奇里亞：「你還沒見過幻影背後的她。」（要先打贏終焉第二階層）';
    return '';
  };

  // 11-21：隊長替隊員接取、交付也要過同樣的條件（看隊員自己的存檔）
  (W.__afkQGates = W.__afkQGates || []).push(function (key, p) { var i = chIndexOfKey(key); return i >= 0 && p ? gate(i, p) : ''; });
  (W.__afkQDoneGates = W.__afkQDoneGates || []).push(function (key, p) { return chIndexOfKey(key) === 6 && p && !soulRefined(p) ? '伊奧：「戴上粹煉過的之魂再來。」（隊員要裝著粹煉過的之魂才能交付）' : ''; });
  if (typeof W.trialQAccept === 'function') {
    var oAcc = W.trialQAccept;
    W.trialQAccept = function (key) {
      var i = chIndexOfKey(key), p = P();
      if (i >= 0 && p) { var why = gate(i, p); if (why) { sys('<span class="text-amber-300">' + esc(why) + '</span>'); return; } }
      return oAcc.apply(this, arguments);
    };
  }
  if (typeof W.trialQComplete === 'function') {
    var oDone = W.trialQComplete;
    W.trialQComplete = function (key) {
      var i = chIndexOfKey(key), p = P(), before = i >= 0 ? trialQState(key) : 0;
      if (i === 6 && p && !soulRefined(p)) { sys('<span class="text-amber-300">伊奧：「戴上粹煉過的之魂再來。」（要裝著粹煉過的之魂才能交付）</span>'); return; }
      var r = oDone.apply(this, arguments);
      try {
        if (i >= 0 && p && before === 1 && trialQState(key) === 2) {
          var c = line.chapters[i];
          if (c.dia && typeof W.pandoraAdjustSharedDiamonds === 'function') { W.pandoraAdjustSharedDiamonds(c.dia); sys('<span class="text-amber-200">另外得到 龍之鑽石 ×' + c.dia + '</span>'); }
          if (i === 6) sys('<span class="text-fuchsia-300 font-bold">之魂發出低語：「……終於，沒有光在看了。」</span>');
          try { saveGame(); } catch (e) {}
        }
      } catch (e) { console.warn('[AFK-dreamquest] done', e); }
      return r;
    };
  }

  // ── 掉落 ──
  var giveOne = function (p, id, why) {
    try { gainItem(id, 1, true, true); } catch (e) { return; }
    var d = DB.items[id] || {};
    sys('<span class="text-fuchsia-300">✦ 水面下的證詞：取得 ' + esc(d.n || id) + '（' + Math.min(have(id), needOf(id)) + '／' + needOf(id) + '）' + (why ? '・' + esc(why) : '') + '</span>');
  };
  var NEED = {};
  line.chapters.forEach(function (c, i) { c.reqs.forEach(function (r) { NEED[r.id] = { need: r.need, i: i }; }); });
  var needOf = function (id) { return (NEED[id] || {}).need || 0; };
  var activeFor = function (id, p) { var x = NEED[id]; if (!x) return false; return trialQStateFor(p, keyOf(x.i, p)) === 1 && have(id) < x.need; };
  var dragonOf = function (n) { n = String(n || ''); for (var j = 0; j < DRAGONS.length; j++) if (n.indexOf(DRAGONS[j]) >= 0) return DRAGONS[j]; return ''; };
  function onKill(m) {
    var p = P(); if (!p || !m || classic(p) || !dreamOn(p)) return;
    var map = (typeof mapState !== 'undefined' && mapState) ? mapState.current : '', n = m.n || '';
    Object.keys(RULE).forEach(function (id) {
      if (!activeFor(id, p)) return;
      var r = RULE[id], st = state(p), hit = false, why = '';
      if (r.maps && r.maps.indexOf(map) >= 0 && !(r.normalOnly && m.boss)) hit = true;
      // 玩家 11-11：夢域鏡裡怪名可能加了前後綴 → 用「包含」比對；供奉帳的雄雌計數若跟手上本數對不起來（掉了、被賣、交過）就重算
      if (r.uniqCap && st.altar) { var tot = 0; for (var an in st.altar) tot += st.altar[an] || 0; if (tot > have(id)) st.altar = {}; }
      // 11-21（Ping 回報）：長老經文、龍的傷痕也一樣——記錄裡給過的數量比手上多（刪掉、賣掉、弄丟），就重算，否則永遠不會再掉
      if (r.uniq && st.elders) { var te = 0; for (var en in st.elders) te += st.elders[en] ? 1 : 0; if (te > have(id)) st.elders = {}; }
      if (r.dragon && st.dragons) { var td = 0; for (var dn in st.dragons) td += st.dragons[dn] ? 1 : 0; if (td > have(id)) st.dragons = {}; }
      var nm = r.names ? r.names.filter(function (x) { return n === x || n.indexOf(x) >= 0; })[0] : null;
      var nn = nm || n;
      if (r.names && r.names.indexOf(nn) >= 0) {
        if (r.uniq) { st.elders = st.elders || {}; if (!st.elders[nn]) { st.elders[nn] = 1; hit = true; why = nn; } }
        else if (r.uniqCap) { st.altar = st.altar || {}; var c = st.altar[nn] || 0; if (c < r.uniqCap) { st.altar[nn] = c + 1; hit = true; why = nn; } }
        else hit = true;
      }
      if (r.dragon && m.boss) { var dg = dragonOf(n); st.dragons = st.dragons || {}; if (dg && !st.dragons[dg]) { st.dragons[dg] = 1; hit = true; why = dg; } }
      if (r.dreamStar && m._dreamStar) hit = true;
      if (hit) giveOne(p, id, why);
    });
  }
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = null;
      try { m = (typeof mapState !== 'undefined' && mapState.mobs) ? mapState.mobs[idx] : null; if (m && (m._dead || m.curHp > 0 && !m._dqDying)) { /* 照常處理 */ } } catch (e) {}
      var snap = m ? { n: m.n, boss: !!m.boss, _dreamStar: !!m._dreamStar, dead: !!m._dead } : null;
      var r = oKill.apply(this, arguments);
      try { if (snap && !snap.dead) onKill(snap); } catch (e) { console.warn('[AFK-dreamquest] kill', e); }
      return r;
    };
  }
  // 光之楔的碎片：夢域鏡的時空裂痕撐過 30 分鐘，結算時給
  if (typeof W.riftEndRun === 'function') {
    var oEnd = W.riftEndRun;
    W.riftEndRun = function () {
      var r = oEnd.apply(this, arguments);
      try {
        var p = P(), info = p && p.afkRift2Reward;
        if (p && info && info.mode === 'dream' && info.min >= 30 && activeFor('afk_dq_wedge', p) && info !== state(p).lastRift) { state(p).lastRift = info; giveOne(p, 'afk_dq_wedge', '撐過 ' + Math.floor(info.min) + ' 分鐘'); }
      } catch (e) { console.warn('[AFK-dreamquest] rift', e); }
      return r;
    };
  }

  // ── 無名的說書人（席琳神殿；夢域鏡世界、完成第 5 章後才會開口）──
  L.addNpc('town_sherine', { id: STORY_NPC, n: STORY_N, title: '劇情', type: 'quest', classicHide: true,
    d: '高大的老人，影子比他本人大很多。他說自己只是個講故事的人，講的卻總是眾神的事。' }, '1254', [60, 72]);   // Ping 11-12 席琳神殿重排
  var storyVisible = function (p) { if (p && !classic(p) && W.AFK_RIFTQ && trialQStateFor(p, W.AFK_RIFTQ.keyR(4, p)) === 2) return true;   // 11-18：「吞噬天空的光」第 5 章完成後也會開口（第 6 章）
    return !!(p && !classic(p) && dreamOn(p) && trialQStateFor(p, keyOf(4, p)) === 2); };
  if (typeof W.interactNPC === 'function') {
    var oNpc = W.interactNPC;
    W.interactNPC = function (npcId) {
      var r = oNpc.apply(this, arguments);
      try {
        if (npcId === STORY_NPC) {
          var div = document.getElementById('interaction-content'), p = P();
          if (div && p && !storyVisible(p)) div.innerHTML = '<div class="text-sm text-slate-400">說書人看了你一眼，沒有說話。</div>';
        }
      } catch (e) {}
      return r;
    };
  }

  W.AFK_DREAMQ = { line: line, keyOf: keyOf, gate: gate, rule: RULE, onKill: onKill, soulRefined: soulRefined };
  console.log('[AFK-dreamquest] 已啟用：夢域鏡任務線「水面下的證詞」7 章');
})();

}catch(e){try{console.error("[pack] afk-dreamquest.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-evolve.js */
/* ============================================================================
 * afk-evolve.js — 職業進化（第一批：召喚、寵物、爆發流派＋王族「意志」；設計稿 skill-evolution-design 第四版、evolution-batch1、decisions-1107）
 *
 *   NPC：席琳神殿 技藝導師 薇爾娜（跟技能強化同一位，頁面下方多一段「職業進化」）。
 *   三段（照順序，選了流派就不能換）：
 *     一：本人 1 轉以上；交出同職業 0 轉 Lv100 的存檔 → 選流派，拿第一段效果。
 *     二：本人 2 轉；交出同職業 1 轉 Lv100 的存檔 → 第二段效果＋第二段光環。
 *     三：本人 2 轉、而且打贏終焉第三階層；交出同職業 2 轉 Lv100 的存檔 → 第三段效果＋第三段光環。
 *   交出的存檔會被刪除（兩次確認，第二次要打字輸入角色名）；交過的角色（enSeed）記在帳號上，不能再交一次。
 *   傭兵：不能進化；隊長（你）的光環會分享給傭兵。
 *   這一版做的是「數值類」效果（召喚物／寵物的 HP 與傷害、爆擊傷害、對低血頭目的加成、光環）；
 *     需要改核心機制的（召喚隻數、寵物出戰上限、繼承面板、召喚物替你施法、幼龍、全職業增益技能…）列在 TODO，第二輪再做。
 *   經典模式沒有；外掛開關 evolve。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  if (W.AFK_TOGGLES && W.AFK_TOGGLES.register) W.AFK_TOGGLES.register({ id: 'evolve', name: '職業進化', desc: '席琳神殿 技藝導師 薇爾娜：交出同職業存檔，三段進化（流派、光環）', group: '成長', def: true });
  if (W.AFK_TOGGLES && !W.AFK_TOGGLES.enabled('evolve')) return;
  if (typeof DB === 'undefined') return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var NPC_ID = 'npc_afk_skillup', USED_KEY = 'afk_evo_used_v1';
  var CLS_N = { knight: '騎士', mage: '法師', elf: '妖精', dark: '黑暗妖精', illusion: '幻術士', dragon: '龍騎士', warrior: '戰士', royal: '王族' };

  // ── 流派（數值已含混合 ×1.2）──
  //   comp：玩家自己的同伴（pet／summon／spirit）最大 HP、直接傷害 +%（累計）
  //   crit：玩家自己的爆擊傷害 +點（%）；lowBoss：對 HP 低於 30% 的頭目，爆擊傷害再 +點
  //   team：隊伍（不含你）的直接傷害 +%（爆擊傷害加成以期望值換算：爆擊率 30%）
  //   selfCut：你給隊伍的精準目標、呼喚盟友效果 −%（影之君主的代價）
  //   aura：[二段, 三段] 光環；aura 物件 { dmg（全隊造成傷害 +%）, crit（全隊爆擊傷害 +點）, comp（全隊召喚物、寵物傷害 +%）, compTaken（召喚物、寵物受到的傷害 −%）, exSelf（不含你） }
  var AURA_SUMMON = [{ comp: 10 }, { compTaken: 15 }], AURA_SUMMON_X = [{ comp: 12 }, { compTaken: 18 }];
  var AURA_BURST = [{ dmg: 5 }, { crit: 10 }], AURA_BURST_X = [{ dmg: 6 }, { crit: 12 }];
  var S = {
    mage_minion: { cls: 'mage', n: '眷屬之主', type: '召喚・本職（召喚精通）', st: [
      { comp: [{ k: ['summon'], hp: 20, dmg: 20 }], t: '召喚術、造屍術的眷屬 HP、傷害 +20%' },
      { comp: [{ k: ['summon'], hp: 10, dmg: 10 }], t: '眷屬 HP、傷害再 +10%；召喚術多召 1 隻' },
      { comp: [{ k: ['summon'], hp: 30, dmg: 30 }], t: '眷屬繼承你的力量：HP、傷害再 +30%；眷屬每一下 20% 機率替你施法（再打一次同樣的傷害）' }], aura: AURA_SUMMON },
    mage_spirit: { cls: 'mage', n: '精靈使', type: '召喚・混合（借妖精，強化召喚效果）', st: [
      { comp: [{ k: ['summon'], dmg: 48 }], t: '眷屬傷害 +48%（含屬性附加 24%）' },
      { comp: [{ k: ['summon'], dmg: 18 }], t: '眷屬傷害再 +18%；眷屬每一下 15% 機率放出同屬性的全體法術（其他敵人各受 50%）' },
      { comp: [{ k: ['summon'], hp: 36, dmg: 36 }], t: '眷屬繼承你的力量：HP、傷害再 +36%' }], aura: AURA_SUMMON_X },
    elf_king: { cls: 'elf', n: '精靈王的契約', type: '召喚・本職（精靈精通）', st: [
      { comp: [{ k: ['spirit'], hp: 20, dmg: 20 }], t: '精靈王 HP、傷害 +20%' },
      { comp: [{ k: ['spirit'], dmg: 15 }], t: '精靈王傷害再 +15%；召喚屬性精靈時多召一隻' },
      { comp: [{ k: ['spirit'], hp: 30, dmg: 30 }], t: '精靈王繼承你的力量：HP、傷害再 +30%' }], aura: AURA_SUMMON },
    illu_legion: { cls: 'illusion', n: '幻象軍團', type: '召喚・本職（幻術精通）', st: [
      { comp: [{ k: ['summon'], dmg: 20 }], t: '幻象傷害 +20%' },
      { comp: [{ k: ['summon'], hp: 20, dmg: 15 }], t: '幻象 HP +20%、傷害再 +15%；召喚時多召 1 隻' },
      { comp: [{ k: ['summon'], hp: 30, dmg: 30 }], t: '幻象繼承你的智力：HP、傷害再 +30%' }], aura: AURA_SUMMON },
    dragon_brood: { cls: 'dragon', n: '龍之眷屬', type: '召喚・混合（借法師召喚）', st: [
      { comp: [{ k: ['summon', 'pet'], hp: 12, dmg: 24 }], t: '你的召喚物、寵物傷害 +24%、HP +12%；幼龍跟著你，每 15 秒吐息一次（全體敵人各受你最近一擊的 100%）' },
      { comp: [{ k: ['summon', 'pet'], dmg: 18 }], t: '傷害再 +18%' },
      { comp: [{ k: ['summon', 'pet'], hp: 36, dmg: 36 }], t: '繼承你的力量：HP、傷害再 +36%' }], aura: AURA_SUMMON_X },
    warrior_cry: { cls: 'warrior', n: '戰吼統帥', type: '召喚・混合（借王族號令，作用在傭兵與城堡護衛）', st: [
      { team: 12, t: '傭兵、城堡護衛造成的傷害 +12%' },
      { team: 12, t: '戰吼：傭兵、護衛造成的傷害再 +12%' },
      { team: 12, t: '傭兵、護衛造成的傷害再 +12%；傭兵不吃次元裂縫的斬殺線，受到致命傷害時撐住 1 HP（每人 60 秒一次）' }], aura: AURA_SUMMON_X },
    royal_pet: { cls: 'royal', n: '王者的夥伴', type: '寵物・本職（夥伴精通）', st: [
      { comp: [{ k: ['pet'], hp: 20, dmg: 20 }], t: '出戰寵物 HP、傷害 +20%' },
      { comp: [{ k: ['pet'], hp: 10, dmg: 15 }], t: '寵物 HP +10%、傷害再 +15%；寵物出戰上限 +1' },
      { comp: [{ k: ['pet'], hp: 30, dmg: 30 }], t: '寵物繼承你的力量：HP、傷害再 +30%' }], aura: AURA_SUMMON },
    illu_beast: { cls: 'illusion', n: '幻獸使', type: '寵物・混合（借王族夥伴）', st: [
      { comp: [{ k: ['pet'], hp: 24, dmg: 24 }], t: '出戰寵物傷害、HP +24%' },
      { comp: [{ k: ['pet'], dmg: 12 }], t: '寵物傷害再 +12%；寵物每一下 10% 機率讓目標混亂 3 秒（頭目無效）' },
      { comp: [{ k: ['pet'], hp: 36, dmg: 36 }], t: '寵物繼承你的智力：HP、傷害再 +36%' }], aura: AURA_SUMMON_X },
    royal_morale: { cls: 'royal', n: '士氣爆發', type: '爆發・本職（血盟精通）——只給隊伍，你本人吃不到', st: [
      { team: 5, comp: [{ k: ['pet', 'summon', 'spirit'], dmg: 5 }], t: '隊伍（不含你）爆擊傷害 +15%（換算傷害 +5%）' },
      { team: 6, comp: [{ k: ['pet', 'summon', 'spirit'], dmg: 6 }], t: '士氣高昂：隊伍攻擊速度、爆擊率提升（換算傷害 +6%）' },
      { teamLow: 10, t: '頭目 HP 低於 30% 時，隊伍爆擊傷害再 +30%（換算傷害 +10%）' }], aura: [{ dmg: 5, exSelf: true }, { crit: 10, exSelf: true }] },
    royal_shadow: { cls: 'royal', n: '影之君主', type: '爆發・混合（借黑暗妖精）——自己爆發，給隊伍的變少', st: [
      { crit: 18, selfCut: 50, t: '你的爆擊傷害 +18%；代價：呼喚盟友讓傭兵補的那一下 −50%' },
      { crit: 12, t: '你的爆擊傷害再 +12%；施放勇猛意志後接下來 3 次一般攻擊必定爆擊' },
      { lowBoss: 36, t: '頭目 HP 低於 30% 時，你的爆擊傷害再 +36%' }], aura: AURA_BURST_X },
    royal_will: { cls: 'royal', n: '意志', type: '混合・只有隊長能用（減傷、爆發、治療的單人短時間型）', st: [
      { taken: 6, t: '受到的傷害 −6%；自身增益持續時間 +24%；學會全職業的增益技能（含幻覺、覺醒）' },
      { buffMult: 50, taken: 6, t: '自身增益的數值 ×1.5；受到的傷害再 −6%' },
      { buffMult: 50, crit: 36, t: '自身增益的數值 ×2；爆擊傷害 +36%' }], aura: [{ dmg: 6, selfOnly: true }, { crit: 12, selfOnly: true }] },
    dark_fatal: { cls: 'dark', n: '致命一擊', type: '爆發・本職（爆擊精通）', st: [
      { crit: 15, t: '爆擊傷害 +15%' },
      { crit: 15, t: '爆擊傷害再 +15%；會心一擊之後的攻擊技冷卻 −30%' },
      { lowBoss: 30, t: '頭目 HP 低於 30% 時，爆擊傷害再 +30%' }], aura: AURA_BURST },
    knight_wall: { cls: 'knight', n: '不動的城壁', type: '防禦・本職（防禦精通）', st: [
      { taken: 8, t: '受到的傷害 −8%' },
      { taken: 6, allyTaken: 6, t: '受到的傷害再 −6%；傭兵受到的傷害 −6%' },
      { bossTaken: 10, t: '受到頭目的傷害再 −10%' }], aura: [{ compTaken: 10 }, { dmg: 4 }] },
    knight_holy: { cls: 'knight', n: '聖騎士', type: '隊伍・混合（借王族號令）', st: [
      { team: 8, t: '傭兵造成的傷害 +8%' },
      { team: 8, taken: 4, t: '傭兵造成的傷害再 +8%；你受到的傷害 −4%' },
      { lowBoss: 30, t: '頭目 HP 低於 30% 時，你的爆擊傷害再 +30%' }], aura: AURA_BURST },
    warrior_berserk: { cls: 'warrior', n: '狂戰', type: '爆發・本職（狂怒精通）', st: [
      { crit: 15, t: '爆擊傷害 +15%' },
      { crit: 15, lowSelf: 10, t: '爆擊傷害再 +15%；HP 低於 50% 時造成的傷害 +10%' },
      { lowBoss: 30, t: '頭目 HP 低於 30% 時，爆擊傷害再 +30%' }], aura: AURA_BURST },
    mage_dragon: { cls: 'mage', n: '龍語者', type: '爆發・混合（借龍騎士）', st: [
      { mcrit: 18, t: '攻擊魔法爆擊傷害 +18%' },
      { mcrit: 18, t: '攻擊魔法爆擊傷害再 +18%；龍語：攻擊魔法 15% 機率再唱一次（50% 傷害）' },
      { mcrit: 36, t: '攻擊魔法爆擊傷害再 +36%' }], aura: AURA_BURST_X },
    illu_blade: { cls: 'illusion', n: '幻刃', type: '爆發・混合（借黑暗妖精）', st: [
      { crit: 18, critRate: 6, t: '爆擊率 +6%、爆擊傷害 +18%' },
      { crit: 12, t: '爆擊傷害再 +12%；施放疼痛的歡愉後接下來 3 次一般攻擊必定爆擊' },
      { lowBoss: 36, t: '頭目 HP 低於 30% 時，爆擊傷害再 +36%' }], aura: AURA_BURST_X }
  };
  var TODO_OLD = '第二輪：召喚隻數 +1、寵物出戰上限 +1、多召一隻精靈、召喚物替你施法、幼龍、幻惑、戰吼撐住斬殺、會心一擊冷卻、龍語、勇猛意志後必爆、疼痛的歡愉後必爆、意志學會全職業增益技能。騎士、戰士本職等其他流派也在第二輪。';

  var TODO = '數值都是暫定，之後用存檔實測再調。';
  var rec = function (p) { p = p || P(); if (!p) return null; if (!p.afkEvo || typeof p.afkEvo !== 'object') p.afkEvo = { school: '', stage: 0 }; return p.afkEvo; };
  var stageOf = function (p) { var r = p && !p.classPath && p.afkEvo; return r && S[r.school] ? Math.max(0, Math.min(3, r.stage | 0)) : 0; };
  var schoolOf = function (p) { var r = p && !p.classPath && p.afkEvo; return r && S[r.school] ? S[r.school] : null; };
  var sum = function (p, key) { var sc = schoolOf(p), n = stageOf(p), v = 0; if (!sc) return 0; for (var i = 0; i < n; i++) v += Number(sc.st[i][key]) || 0; return v; };
  var compBonus = function (p, kind) { var sc = schoolOf(p), n = stageOf(p), hp = 0, dmg = 0; if (!sc) return { hp: 0, dmg: 0 }; for (var i = 0; i < n; i++) (sc.st[i].comp || []).forEach(function (c) { if (c.k.indexOf(kind) >= 0) { hp += c.hp || 0; dmg += c.dmg || 0; } }); return { hp: hp, dmg: dmg }; };
  var auraOf = function (p) { var sc = schoolOf(p), n = stageOf(p), a = []; if (!sc || !sc.aura) return a; if (n >= 2) a.push(sc.aura[0]); if (n >= 3) a.push(sc.aura[1]); return a; };
  var classic = function (p) { return !!(p && p.classicMode); };
  var leader = function () { var p = P(); return p && !classic(p) ? p : null; };

  // ── 數值：玩家自己（爆擊傷害、爆擊率、受到傷害、增益）──
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oRe.apply(this, arguments);
      try {
        var p = leader(); if (p && p.d && stageOf(p)) {
          var c = sum(p, 'crit'), mc = sum(p, 'mcrit'), cr = sum(p, 'critRate');
          auraOf(p).forEach(function (a) { if (a.crit && !a.exSelf) c += a.crit; });
          if (c) { p.d.meleeCritDmg = (p.d.meleeCritDmg || 0) + c; p.d.rangedCritDmg = (p.d.rangedCritDmg || 0) + c; p.d.magicCritDmg = (p.d.magicCritDmg || 0) + c; }
          if (mc) p.d.magicCritDmg = (p.d.magicCritDmg || 0) + mc;
          if (cr) { p.d.meleeCrit = (p.d.meleeCrit || 0) + cr; p.d.rangedCrit = (p.d.rangedCrit || 0) + cr; p.d.magicCrit = (p.d.magicCrit || 0) + cr; }
          scaleBuffs(p);
        }
      } catch (e) { console.warn('[AFK-evolve] stats', e); }
      return r;
    };
  }
  // 意志：自身增益數值 ×1.5／×2（做法同技能強化：身上有效的職業增益技能，數值欄位再加一份）
  var BUFF_KEYS = ['meleeDmg', 'meleeHit', 'rangedDmg', 'rangedHit', 'extraDmg', 'extraHit', 'magicDmg', 'er', 'mpR', 'dr'];
  function scaleBuffs(p) {
    var m = sum(p, 'buffMult') / 100; if (!m) return;
    var d = p.d, b = p.buffs || {};
    Object.keys(b).forEach(function (sid) {
      if (!(b[sid] > 0)) return; var sk = DB.skills[sid]; if (!sk || !sk.d || sk.type === 'atk') return;
      BUFF_KEYS.forEach(function (key) { var v = Number(sk.d[key]) || 0; if (v) d[key] = (Number(d[key]) || 0) + Math.round(v * m); });
      if (sk.d.ac) d.ac = (Number(d.ac) || 0) - Math.round(sk.d.ac * m);
    });
  }

  // ── 同伴（寵物、召喚物、精靈）：HP、傷害 ──
  var R = W.AFK_RELIC_RUNTIME;
  if (R && typeof R.dispatch === 'function') {
    var oDis = R.dispatch;
    R.dispatch = function (event, c) {
      var r = oDis.apply(this, arguments);
      try {
        if (event === 'onCompanionStats' && c) {
          var p = leader(); if (p && stageOf(p)) {
            var kind = c.companionKind || 'summon';
            if (c.owner === p) { var b = compBonus(p, kind); if (b.hp) c.maxHpMult = (c.maxHpMult || 1) * (1 + b.hp / 100); if (b.dmg) c.directDamageMult = (c.directDamageMult || 1) * (1 + b.dmg / 100); }
            auraOf(p).forEach(function (a) { if (a.comp && !a.selfOnly) c.directDamageMult = (c.directDamageMult || 1) * (1 + a.comp / 100); });
          }
        }
      } catch (e) {}
      return r;
    };
  }

  // ── 造成的傷害：隊伍加成、對低血頭目的爆擊、光環 ──
  var isAlly = function (p, a) { return !!(p && a && a !== p && (p.allies || []).indexOf(a) >= 0); };
  var lowBoss = function (t) { return !!(t && t.boss && (t.curHp || 0) < (t.hp || t.mhp || 1) * 0.3); };
  var critRatio = function (a, kind, add) { var d = (a && a.d) || {}, cd = Number(kind === 'magic' ? d.magicCritDmg : kind === 'ranged' ? d.rangedCritDmg : d.meleeCritDmg) || 50; return (1 + (cd + add) / 100) / (1 + cd / 100); };
  function outgoing(actor, target, amount, opt) {
    var p = leader(); if (!p || !stageOf(p) || !(amount > 0)) return amount;
    var mine = actor === p, ally = isAlly(p, actor), pk = opt && opt.packet, crit = !!(pk && pk.crit), kind = opt && opt.kind;
    if (mine) {
      var lb = sum(p, 'lowBoss'); if (lb && crit && lowBoss(target)) amount *= critRatio(p, kind, lb);
      var ls = sum(p, 'lowSelf'); if (ls && p.hp < p.mhp * 0.5) amount *= 1 + ls / 100;
      if (pk && !crit && (p._evoForceCrit || 0) > 0) { p._evoForceCrit--; amount *= 1 + (Number((p.d || {})[kind === 'ranged' ? 'rangedCritDmg' : 'meleeCritDmg']) || 50) / 100; }
      EV.last = amount; EV.lastT = target;
    }
    if (ally) {
      var tm = sum(p, 'team'); if (tm) amount *= 1 + tm / 100;
      var tl = sum(p, 'teamLow'); if (tl && lowBoss(target)) amount *= 1 + tl / 100;
    }
    auraOf(p).forEach(function (a) {
      if (!a.dmg) return;
      if (a.selfOnly && !mine) return;
      if (a.exSelf && mine) return;
      if (mine || ally) amount *= 1 + a.dmg / 100;
    });
    return amount;
  }
  var hooked = false;
  var hookDamage = function () {
    var C = W.AFK_CARD_COMBAT; if (hooked || !C || typeof C.damage !== 'function') return hooked;
    var o = C.damage; hooked = true;
    C.damage = function (actor, target, amount, opt) { try { amount = Math.max(1, Math.floor(outgoing(actor, target, amount, opt || {}))); } catch (e) {} return o.call(this, actor, target, amount, opt); };
    return true;
  };
  if (!hookDamage()) { try { document.addEventListener('DOMContentLoaded', hookDamage); } catch (e) {} }
  // 影之君主：呼喚盟友讓傭兵補的那一下 ×0.5
  var inCall = false;
  if (typeof W.castSkill === 'function') {
    var oCast = W.castSkill;
    W.castSkill = function (skId) { var sk = DB.skills[skId]; if (!sk || !sk.callAllies) return oCast.apply(this, arguments); inCall = true; try { return oCast.apply(this, arguments); } finally { inCall = false; } };
  }
  if (typeof W.allyAttackOnce === 'function') {
    var oAo = W.allyAttackOnce;
    W.allyAttackOnce = function () {
      var p = leader(), cut = p ? sum(p, 'selfCut') : 0, C = W.AFK_CARD_COMBAT, o = C && C.damage;
      if (!cut || !inCall || !o) return oAo.apply(this, arguments);
      C.damage = function (a, t, n, opt) { return o.call(this, a, t, Math.max(1, Math.floor(n * (1 - cut / 100))), opt); };
      try { return oAo.apply(this, arguments); } finally { C.damage = o; }
    };
  }
  // 受到的傷害（意志第二段 −12%；召喚物、寵物光環）
  var RI = R && R.incoming;
  if (R && typeof RI === 'function') {
    R.incoming = function (target, damage, attacker, opts) {
      var out = RI.apply(this, arguments);
      try {
        var p = leader(); if (p && stageOf(p) && typeof out === 'number') {
          if (target === p) { var tk = sum(p, 'taken'); if (tk) out = out * (1 - tk / 100); var bt = sum(p, 'bossTaken'); if (bt && attacker && attacker.boss) out = out * (1 - bt / 100); }
          else if (isAlly(p, target)) { var at = sum(p, 'allyTaken'); if (at) out = out * (1 - at / 100); if (has(p, 'warrior_cry', 3) && out >= (target.curHp || 0) && tkNow() >= (target._evoHold || 0)) { target._evoHold = tkNow() + 600; out = Math.max(0, (target.curHp || 1) - 1); } }
          else if (target && !isAlly(p, target) && target !== p) { auraOf(p).forEach(function (a) { if (a.compTaken) out = out * (1 - a.compTaken / 100); }); }
        }
      } catch (e) {}
      return out;
    };
  }

  // ── 第二輪：召喚、寵物、施法、必爆、增益 ──
  var EV = { last: 0 };
  var tkNow = function () { return (typeof state !== 'undefined' && state && state.ticks) || 0; };
  var has = function (p, school, st) { return !!(p && p.afkEvo && p.afkEvo.school === school && stageOf(p) >= st); };
  if (typeof W._sumCountFor === 'function') {
    var oCnt = W._sumCountFor;
    W._sumCountFor = function (name, owner) { var n = oCnt.apply(this, arguments); try { var p = leader(), o = owner || P(); if (n > 0 && o === p && (has(p, 'mage_minion', 2) || has(p, 'illu_legion', 2))) n += 1; } catch (e) {} return n; };
    try { (0, eval)('_sumCountFor = window._sumCountFor'); } catch (e) {}
  }
  if (typeof W.summonV2CastFor === 'function') {
    var oSum = W.summonV2CastFor;
    W.summonV2CastFor = function (skId) {
      var r = oSum.apply(this, arguments);
      try { var p = leader(); if (r && p && /^sk_elf_summon/.test(skId) && has(p, 'elf_king', 2) && p.summonsV2 && p.summonsV2.length === 1) { var c = JSON.parse(JSON.stringify(p.summonsV2[0])); c.uid = (typeof uid === 'function' ? uid() : 'evo' + Date.now()); c._atkCd = 8; p.summonsV2.push(c); } } catch (e) {}
      return r;
    };
    try { (0, eval)('summonV2CastFor = window.summonV2CastFor'); } catch (e) {}
  }
  var RCo = W.AFK_RELIC_COMPANIONS;
  if (RCo && typeof RCo.petSlots === 'function') { var oSlots = RCo.petSlots; RCo.petSlots = function (base) { var v = oSlots.apply(this, arguments); try { if (has(leader(), 'royal_pet', 2)) v += 1; } catch (e) {} return v; }; }
  var liveMobs = function () { return ((typeof mapState !== 'undefined' && mapState.mobs) || []).filter(function (m) { return m && !m._dead && m.curHp > 0; }); };
  var hurtMob = function (m, v) { if (!m || m._dead || !(v > 0)) return; m.curHp -= Math.floor(v); if (m.curHp <= 0) { var i = mapState.mobs.indexOf(m); if (i >= 0) { m.curHp = 0; try { killMob(i); } catch (e) {} } } };
  var isSummon = function (p, a) { return !!(p && a && (p.summonsV2 || []).indexOf(a) >= 0); };
  var isPet = function (p, a) { try { return !!(p && a && typeof petsOutList === 'function' && petsOutList().indexOf(a) >= 0); } catch (e) { return false; } };
  var hook2 = false;
  var hookDamage2 = function () {
    var C = W.AFK_CARD_COMBAT; if (hook2 || !C || typeof C.damage !== 'function') return hook2;
    var o = C.damage; hook2 = true;
    C.damage = function (actor, target, amount, opt) {
      var v = o.apply(this, arguments);
      try {
        var p = leader(); if (p && target && v > 0 && !(opt && opt._evoNested)) {
          var summ = isSummon(p, actor), pet = !summ && isPet(p, actor), mine = actor === p;
          if (summ && has(p, 'mage_minion', 3) && Math.random() < 0.2) setTimeout(function () { hurtMob(target, v); }, 0);
          if (summ && has(p, 'mage_spirit', 2) && Math.random() < 0.15) setTimeout(function () { liveMobs().filter(function (m) { return m !== target; }).forEach(function (m) { hurtMob(m, v * 0.5); }); }, 0);
          if (pet && has(p, 'illu_beast', 2) && !target.boss && Math.random() < 0.1) { var st = target.st || (target.st = {}); st.confuse = Math.max(st.confuse || 0, 30); }
          if (mine && opt && opt.kind === 'magic' && !opt.packet && has(p, 'mage_dragon', 2) && Math.random() < 0.15) setTimeout(function () { hurtMob(target, v * 0.5); }, 0);
        }
      } catch (e) {}
      return v;
    };
    return true;
  };
  if (!hookDamage2()) { try { document.addEventListener('DOMContentLoaded', hookDamage2); } catch (e) {} }
  // 必爆、會心一擊冷卻、增益持續時間
  if (typeof W.castSkill === 'function') {
    var oCast2 = W.castSkill;
    W.castSkill = function (skId) {
      var p = leader(), sk = DB.skills[skId], before = p && p.buffs ? (p.buffs[skId] || 0) : 0;
      var r = oCast2.apply(this, arguments);
      try {
        if (p && sk) {
          if (skId === 'sk_royal_bravewill' && has(p, 'royal_shadow', 2) && (p.buffs[skId] || 0) > before) p._evoForceCrit = 3;
          if (skId === 'sk_illu_pain' && has(p, 'illu_blade', 2) && (p.buffs[skId] || 0) > before) p._evoForceCrit = 3;
          if (skId === 'sk_dark_crit' && has(p, 'dark_fatal', 2) && p.cds && p.cds.atkSk > 0) p.cds.atkSk = Math.floor(p.cds.atkSk * 0.7);
          if (sk.type === 'buff' && !sk.summon && has(p, 'royal_will', 1)) { var now = p.buffs[skId] || 0; if (now > before) p.buffs[skId] = before + Math.round((now - before) * 1.24); }
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('castSkill = window.castSkill'); } catch (e) {}
  }
  // 意志：學會全職業的增益技能（裝備給的技能每次重算都會重建，這裡跟著加回去）
  var WILL_SKIP = /^sk_helm_/;
  var willSkills = null;
  var willList = function () { if (willSkills) return willSkills; willSkills = Object.keys(DB.skills).filter(function (k) { var s = DB.skills[k]; return s && s.type === 'buff' && !s.summon && !s.awCls && !WILL_SKIP.test(k); }); return willSkills; };   // 11-24 Ping：覺醒職業的增益（復仇屏障、黃金盔甲…）只有覺醒職業能放，不列進王者意志
  if (typeof W.recomputeStats === 'function') {
    var oRe2 = W.recomputeStats;
    W.recomputeStats = function () {
      var p0 = P(), isLeader = p0 && !p0._allyName && !(typeof _recomputingAlly !== 'undefined' && _recomputingAlly);
      if (isLeader && has(p0, 'royal_will', 1)) { p0.grantedSkills = p0.grantedSkills || []; }
      var r = oRe2.apply(this, arguments);
      try {
        var p = P(); if (p && isLeader && has(p, 'royal_will', 1)) { p.grantedSkills = p.grantedSkills || []; willList().forEach(function (k) { if ((p.skills || []).indexOf(k) < 0) { p.grantedSkills.push(k); p.skills.push(k); } });
          // 之前意志帶進來的覺醒職業增益：放不出來（一直跳「不是你的技能」）→ 拿掉
          var awDrop = p.grantedSkills.filter(function (k) { var x = DB.skills[k]; return x && x.awCls && x.awCls !== p.cls; });
          if (awDrop.length) { p.grantedSkills = p.grantedSkills.filter(function (k) { return awDrop.indexOf(k) < 0; }); p.skills = p.skills.filter(function (k) { return awDrop.indexOf(k) < 0; }); }
        }
        // Ping 11-12 17:48：轉成新版流派（或沒有意志）後，意志加進來的別職業增益技能要拿掉——原本會一直留在技能清單、自動施放清單裡
        else if (p && isLeader && Array.isArray(p.skills)) {
          var gmOn = !(p.classPath && p.classPath.route) || !!(p.eq && p.eq.wpn && String(p.eq.wpn.id) === '99999'), /* 只有轉成流派的角色才清 GM 學到的 */ g = p.grantedSkills || [], gmSum = gmOn ? [] : (p._afkGmLearned || []).filter(function (k) { var x = DB.skills[k]; return x && x.type === 'buff' && x.summon && !WILL_SKIP.test(k); }), drop = willList().concat(gmSum).filter(function (k) { var sk = DB.skills[k]; if (p.skills.indexOf(k) < 0 || g.indexOf(k) >= 0) return false; if ((gmOn && (p._afkGmLearned || []).indexOf(k) >= 0) || (p._afkRulerLearned || []).indexOf(k) >= 0) return false; /* 主宰者學到的保留；GM 武器學到的只有拿著 GM 武器時保留（Ping 11-13 02:40） */ var lv; try { lv = typeof skillReqLv === 'function' ? skillReqLv(sk, k) : 0; } catch (e) { lv = 0; } return lv === undefined; });
          if (drop.length) { p.skills = p.skills.filter(function (k) { return drop.indexOf(k) < 0; }); if (Array.isArray(p._afkGmLearned)) p._afkGmLearned = p._afkGmLearned.filter(function (k) { return drop.indexOf(k) < 0; }); /* 不然 afk-gm-skills 每次重算會補回來；再拿 GM 武器會重新學會 */ if (p.buffs) drop.forEach(function (k) { delete p.buffs[k]; }); try { drop.forEach(function (k) { var el = document.getElementById('auto-sk-' + k); if (el) el.checked = false; }); } catch (e) {} }
        }
      } catch (e) {}
      return r;
    };
  }
  // 幼龍：每 15 秒吐息
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var t0 = tkNow(), r = oTick.apply(this, arguments);
      try { var p = leader(), t = tkNow(); if (p && t !== t0 && t % 150 === 0 && has(p, 'dragon_brood', 1) && !p.dead && EV.last > 0) { var ms = liveMobs().filter(function (m) { return !m.isAlly; }); if (ms.length) { ms.forEach(function (m) { hurtMob(m, EV.last); }); try { logCombat('<span class="text-orange-300">【幼龍的吐息】</span>火焰掃過了全場。', 'magic', 'summon'); } catch (e) {} } } } catch (e) {}
      return r;
    };
  }
  W.__afkExecImmune = function (x) { var p = leader(); return !!(p && x && x !== p && has(p, 'warrior_cry', 3) && isAlly(p, x)); };

  // ── 交出存檔 ──
  var usedList = function () { try { return JSON.parse(localStorage.getItem(USED_KEY) || '[]') || []; } catch (e) { return []; } };
  var markUsed = function (seed) { var a = usedList(); if (seed && a.indexOf(seed) < 0) a.push(seed); try { localStorage.setItem(USED_KEY, JSON.stringify(a)); } catch (e) {} };
  var slotMax = function () { return typeof SAVE_SLOT_MAX !== 'undefined' ? SAVE_SLOT_MAX : 16; };
  var readSlot = function (n) { try { return typeof _roleReadSavePlayer === 'function' ? _roleReadSavePlayer(n) : null; } catch (e) { return null; } };
  var needRebirth = function (stage) { return stage - 1; };   // 第 N 段要交 (N−1) 轉的存檔
  var candidates = function (p, stage) {
    var out = [], used = usedList();
    for (var n = 1; n <= slotMax(); n++) {
      if (n === currentSlot) continue;
      var q = readSlot(n); if (!q || q.cls !== p.cls) continue;
      var why = '';
      if (!Number.isInteger(q.lv) || q.lv < 100) why = '要 Lv100 以上';
      else if (!Number.isInteger(q.rebirth == null ? 0 : q.rebirth) || (q.rebirth == null ? 0 : q.rebirth) !== needRebirth(stage)) why = '要 ' + needRebirth(stage) + ' 轉';
      else if (!!q.classicMode !== !!p.classicMode) why = '模式不同';
      else if (q.enSeed && used.indexOf(q.enSeed) >= 0) why = '已經交過';
      out.push({ slot: n, q: q, why: why });
    }
    return out;
  };
  var gate = function (p, stage) {
    if (classic(p)) return '經典模式沒有職業進化。';
    var rb = Math.floor(p.rebirth || 0);
    if (stage === 1 && rb < 1) return '要先轉生一次。';
    if (stage === 2 && rb < 2) return '第二段要二轉。';
    if (stage === 3 && (rb < 2 || !(p.afkFinalTier && p.afkFinalTier.t3 === 'win'))) return '第三段要二轉，而且本人打贏終焉第三階層（次元裂縫資格）。';
    return '';
  };
  function deleteSlot(n) {
    var old = readSlot(n), fp = (typeof _roleFingerprint === 'function') ? _roleFingerprint(old) : '';
    if (fp && typeof _roleMarkDeleted === 'function' && !_roleMarkDeleted(fp)) return false;
    try { if (typeof petReleaseSlotAssignments === 'function') petReleaseSlotAssignments(n); } catch (e) {}
    try { if (typeof mercLedgerPurgeSlot === 'function') mercLedgerPurgeSlot(n); } catch (e) {}
    try { if (typeof antharasForgetRoleClear === 'function') antharasForgetRoleClear(old, n); } catch (e) {}
    _lsRemove('lineage_idle_save_' + n); _lsRemove('lineage_idle_save_' + n + '_bak');
    try { if (typeof clanOnRoleDeleted === 'function') clanOnRoleDeleted(old); } catch (e) {}
    return !_lsGet('lineage_idle_save_' + n);
  }
  function evolve(slot, schoolId) {
    if (W.LineageClassUI) { W.LineageClassUI.open('route'); return; }
    var p = P(), r = rec(p); if (!p) return;
    var stage = stageOf(p) + 1; if (stage > 3) return;
    var why = gate(p, stage); if (why) { sys('<span class="text-amber-300">' + esc(why) + '</span>'); return; }
    if (stage === 1) { if (!S[schoolId] || S[schoolId].cls !== p.cls) { sys('<span class="text-amber-300">請先選一個流派。</span>'); return; } }
    var c = candidates(p, stage).filter(function (x) { return x.slot === slot && !x.why; })[0];
    if (!c) { sys('<span class="text-amber-300">這個存檔不能交出。</span>'); return; }
    var q = c.q, nm = q.name || '未命名', sc = stage === 1 ? S[schoolId] : schoolOf(p);
    if (!confirm('職業進化第 ' + stage + ' 段：' + sc.n + '\n\n要交出存檔 ' + slot + '：' + CLS_N[q.cls] + ' Lv' + q.lv + '（' + Math.floor(q.rebirth || 0) + ' 轉）「' + nm + '」。\n這個角色會被永久刪除。' + (stage === 1 ? '\n流派選了以後不能換。' : '') + '\n\n確定嗎？')) return;
    var typed = prompt('請輸入要交出的角色名稱「' + nm + '」確認：', '');
    if (typed === null) return;
    if (typed.trim() !== nm) { alert('角色名稱不正確，已取消。'); return; }
    if (typeof _roleOtherActiveSessions === 'function' && _roleOtherActiveSessions().length) { alert('偵測到其他遊戲分頁，已取消。請先關閉其他角色。'); return; }
    if (!deleteSlot(slot)) { alert('刪除存檔失敗，已取消。'); return; }
    markUsed(q.enSeed);
    if (stage === 1) r.school = schoolId;
    r.stage = stage; r.at = Date.now();
    try { if (typeof calcStats === 'function') calcStats(); } catch (e) {}
    try { saveGame(); } catch (e) {}
    sys('<span class="text-fuchsia-300 font-bold">✦ 職業進化第 ' + stage + ' 段：' + esc(sc.n) + '。</span><span class="text-slate-300">' + esc(sc.st[stage - 1].t) + '</span>');
  }

  // ── 介面（薇爾娜頁面下方）──
  var CSS = '.aev{margin-top:12px;padding:10px;border:1px solid #6b3f6e;border-radius:6px;background:rgba(60,24,64,.22)}.aev h4{font-size:15px;font-weight:bold;color:#f0c4f5;margin-bottom:6px}.aev .row{font-size:13px;line-height:1.6;color:#ddd3c3}.aev .sc{display:block;margin:6px 0;padding:6px 8px;border:1px solid #514138;border-radius:4px;background:#24222a;cursor:pointer}.aev .sc.on{border-color:#e879f9}.aev .sl{display:flex;gap:8px;align-items:center;margin:4px 0}.aev .muted{color:#8f877d}';
  var pick = '';
  function render(div) {
    var p = P(); if (!p || !div) return;
    if (!document.getElementById('aev-css')) { var st = document.createElement('style'); st.id = 'aev-css'; st.textContent = CSS; document.head.appendChild(st); }
    var box = div.querySelector('#aev') || document.createElement('div'); box.id = 'aev'; box.className = 'aev';
    var n = stageOf(p), sc = schoolOf(p), h = '<h4>✦ 職業進化' + (sc ? '：' + esc(sc.n) + '（第 ' + n + '／3 段）' : '') + '</h4>';
    if (classic(p)) { box.innerHTML = h + '<div class="row muted">經典模式沒有職業進化。</div>'; if (!box.parentNode) div.appendChild(box); return; }
    h += '<div class="row muted">交出同職業 Lv100 的存檔（第一段 0 轉、第二段 1 轉、第三段 2 轉），讓這個角色走上一條流派。交出的存檔會被刪除；流派選了以後不能換。傭兵不能進化，但吃得到你的光環。</div>';
    if (sc) {
      h += '<div class="row">' + sc.st.map(function (s, i) { return (i < n ? '✅' : '▫️') + ' 第 ' + (i + 1) + ' 段：' + esc(s.t); }).join('<br>') + '</div>';
      var au = sc.aura || []; if (au.length) h += '<div class="row muted">光環：第二段 ' + esc(auraTxt(au[0])) + '；第三段 ' + esc(auraTxt(au[1])) + '</div>';
    } else {
      var mine = Object.keys(S).filter(function (k) { return S[k].cls === p.cls; });
      if (!mine.length) h += '<div class="row muted">' + CLS_N[p.cls] + '的流派在第二輪開放。</div>';
      mine.forEach(function (k) { var x = S[k]; h += '<label class="sc' + (pick === k ? ' on' : '') + '" data-aev-pick="' + k + '"><img src="assets/evolve/evo_' + k + '.webp" alt="" onerror="this.remove()" style="width:36px;height:36px;vertical-align:middle;margin-right:8px;border-radius:5px"><b style="color:#f1d9a6">' + esc(x.n) + '</b>　<span class="muted">' + esc(x.type) + '</span><br>' + x.st.map(function (s, i) { return '第 ' + (i + 1) + ' 段：' + esc(s.t); }).join('<br>') + '</label>'; });
    }
    if (n < 3 && (sc || Object.keys(S).some(function (k) { return S[k].cls === p.cls; }))) {
      var stage = n + 1, why = gate(p, stage);
      h += '<div class="row" style="margin-top:6px"><b>第 ' + stage + ' 段：</b>交出同職業 ' + needRebirth(stage) + ' 轉 Lv100 的存檔</div>';
      if (why) h += '<div class="row" style="color:#f87171">' + esc(why) + '</div>';
      else {
        var cs = candidates(p, stage);
        if (!cs.length) h += '<div class="row muted">沒有可以交出的同職業存檔。</div>';
        cs.forEach(function (c) { h += '<div class="sl"><span>存檔 ' + c.slot + '：' + esc(c.q.name || '未命名') + ' Lv' + c.q.lv + '（' + Math.floor(c.q.rebirth || 0) + ' 轉）</span>' + (c.why ? '<span class="muted">' + esc(c.why) + '</span>' : '<button class="btn py-1 px-3 font-bold" data-aev-slot="' + c.slot + '">交出並進化</button>') + '</div>'; });
      }
    }
    box.innerHTML = h;
    if (!box.parentNode) div.appendChild(box);
    box.onclick = function (e) {
      var a = e.target.closest('[data-aev-pick]'); if (a) { pick = a.getAttribute('data-aev-pick'); render(div); return; }
      var b = e.target.closest('[data-aev-slot]'); if (b) { evolve(Number(b.getAttribute('data-aev-slot')), pick); render(div); }
    };
  }
  function auraTxt(a) { if (!a) return ''; var t = []; if (a.dmg) t.push('造成的傷害 +' + a.dmg + '%'); if (a.crit) t.push('爆擊傷害 +' + a.crit + '%'); if (a.comp) t.push('召喚物、寵物傷害 +' + a.comp + '%'); if (a.compTaken) t.push('召喚物、寵物受到的傷害 −' + a.compTaken + '%'); return (a.selfOnly ? '你自己' : a.exSelf ? '全隊（不含你）' : '全隊') + t.join('、'); }
  if (typeof W.interactNPC === 'function') {
    var oNpc = W.interactNPC;
    W.interactNPC = function (npcId) { var r = oNpc.apply(this, arguments); if (npcId === NPC_ID) { try { render(document.getElementById('interaction-content')); } catch (e) { console.warn('[AFK-evolve] ui', e); } } return r; };
  }

  W.__afkEvolve = { S: S, TODO: TODO, stageOf: stageOf, schoolOf: schoolOf, sum: sum, compBonus: compBonus, auraOf: auraOf, candidates: candidates, gate: gate, evolve: evolve, render: render, outgoing: outgoing };
  console.log('[AFK-evolve] 已啟用：職業進化（第一批 14 流派）');
})();

}catch(e){try{console.error("[pack] afk-evolve.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-mapboss.js */
/* ============================================================================
 * afk-mapboss.js — 地圖王、副本王（設計稿 rift-zodiac-plan 第六節；Ping 11-07 05:18「全部製作」）
 *
 *   地圖王（野外）：在那張地圖打倒 300 隻一般怪後出現；倒下後要再打 300 隻。離開地圖時牠會回去，回來就再出現。
 *   副本王（地監）：進入那一層、待滿 10 分鐘（遊戲時間）後出現；倒下後 30 分鐘（現實時間）才會再出現。
 *   Ping 11-14 18:46／19:33：地圖王、副本王規則一樣——在那張地圖打倒 300 隻一般怪出現，倒下後再打 300 隻；
 *     同一隻王的地圖累計打倒 3000 隻之後，改成每打倒 100 隻一般怪骰一次：野外 1%、地監 0.5%，不保證出現；
 *     不吃任何速度、隊伍、模式加成。（原本副本王「待滿 10 分鐘、倒下 30 分鐘重生」的規則取消）
 *   等級＝那張地圖一般怪的最高等級 +5；HP＝同等級地區霸主的 1.5 倍（再 ×(1＋0.15×傭兵數)）。
 *   每隻王兩種招式（見 MECH_D）；打倒得到原型怪的掉落、經驗與金幣 ×3、「王之徽章」×1（收集 30 個換地圖王卡片：之後設計）。
 *   設計稿裡的「獨眼巨人地區」「黑龍的傷痕」「盜賊地區」「沉船之墓」遊戲裡沒有這幾張圖，改放到最接近的地圖；大王烏賊留給次元裂縫副本 D。
 *   次元裂縫的裂縫版（多一個機制、掉次元密奧卡）跟裂縫本體一起做。
 *   經典模式沒有；外掛開關 mapboss。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES, L = W.__afkLore;
  if (T && T.register) T.register({ id: 'mapboss', name: '地圖王、副本王', group: '遊戲內容', desc: '在牠的地圖打倒一般怪會遇到地圖王、副本王；掉王之徽章' });
  if (T && !T.enabled('mapboss')) return;
  if (!L || typeof DB === 'undefined' || !DB.mobs || !DB.maps) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return Number(S().ticks) || 0; };
  var esc = L.esc, sys = L.sys, clog = L.clog;
  var REF = 65, KILLS = 300, DUR_MAX = 18000;
  var LATE_KILLS = 3000, ROLL_EVERY = 100, ROLL_RATE = { field: 0.01, dungeon: 0.005 };

  // ── 名單 ── type: field／dungeon；mech 兩個；proto＝外觀與掉落來源；minion＝手下
  var K = [
    { id: 'gorun', type: 'field', maps: ['talking_island'], n: '島嶼的老樹精 哥倫', proto: '石頭高崙', minion: '地靈', race: '植物', e: 'earth', mech: ['summon', 'regen'], lore: '說話之島最老的一棵樹。牠先讓小樹精出來擋路，教冒險者要先清掉小怪。' },
    { id: 'dela', type: 'field', maps: ['zone_01'], n: '墮落的樹妖 黛菈', proto: '卡司特王', minion: '那魯加妖魔', race: '植物', e: 'earth', mech: ['root', 'summon'], lore: '被妖魔森林的汙泥染黑的樹妖，藤蔓會把人纏在原地。' },
    { id: 'sarna', type: 'field', maps: ['elf_forest'], n: '叢林的巨蟒 薩爾納', proto: '蛇女', minion: '萊肯', race: '動物', e: 'earth', mech: ['root', 'poison'], lore: '從奇岩叢林游進妖魔森林的巨蟒，纏住獵物之後慢慢注毒。' },
    { id: 'odi', type: 'field', maps: ['gludio'], n: '叛逃的騎士 歐迪', proto: '黑騎士搜索隊', minion: '骷髏', race: '人類', e: 'none', mech: ['block', 'enrage'], lore: '從古魯丁守備隊叛逃的騎士，盾牌擋下一半的刀劍。' },
    { id: 'kajie', type: 'field', maps: ['windwood'], n: '沙塵的盜賊王 卡傑', proto: '哈維', minion: '蜥蜴人', race: '人類', e: 'wind', mech: ['ambush', 'steal'], lore: '風木一帶的盜賊王。消失在沙塵裡，再從背後出手。' },
    { id: 'kentgen', type: 'field', maps: ['kent'], n: '肯特的斷劍將軍', proto: '長老', minion: '侏儒戰士', race: '人類', e: 'none', mech: ['summon', 'adds'], lore: '肯特城破時沒有撤退的將軍。衛兵還站著，他就不會倒。' },
    { id: 'scar', type: 'field', maps: ['giran'], n: '盜賊團長 刀疤', proto: '強盜頭目', minion: '強盜', race: '人類', e: 'none', mech: ['steal', 'summon'], lore: '奇岩外圍的盜賊團長。會順手摸走一名隊員的金幣，打倒他才拿得回來。' },
    { id: 'melo', type: 'field', maps: ['heine'], n: '潮汐的女巫 梅洛', proto: '蛇女', minion: '鱷魚', race: '亞人', e: 'water', mech: ['quake', 'shieldM'], lore: '海音沼澤的女巫，每隔一陣子就掀起水柱。' },
    { id: 'polly', type: 'field', maps: ['zone_02'], n: '獨眼巨人之王 波利', proto: '獨眼巨人', minion: '冰原狼人', race: '巨人', e: 'earth', mech: ['ambush', 'enrage'], lore: '從奇岩深山走到歐瑞的獨眼巨人之王，投出的巨石能砸倒一名戰士。' },
    { id: 'fenris', type: 'field', maps: ['zone_03'], n: '雪原的冰狼王 芬里斯', proto: '冰原老虎', minion: '冰原狼人', race: '動物', e: 'water', mech: ['summon', 'adds'], lore: '歐瑞雪原的冰狼王，狼群全倒之前，牠不會正面迎戰。' },
    { id: 'saka', type: 'field', maps: ['desert'], n: '流沙的蠍王 薩卡', proto: '毒蠍', minion: '毒蠍', race: '動物', e: 'earth', mech: ['invuln', 'poison'], lore: '沙漠流沙下的蠍王，鑽進沙裡時刀槍不入，出來時一尾巴就是劇毒。' },
    { id: 'karan', type: 'field', maps: ['zone_04', 'zone_05'], n: '不散的戰魂 卡蘭', proto: '艾爾摩將軍', minion: '艾爾摩士兵', race: '不死', e: 'none', mech: ['revive', 'summon'], lore: '艾爾摩激戰地上不肯散去的戰魂，第一次倒下時會再站起來。' },
    { id: 'wag', type: 'field', maps: ['silver_knight'], n: '銀色的狼人 瓦格', proto: '萊肯', minion: '狼人', race: '狼人', e: 'none', mech: ['enrage', 'regen'], lore: '銀騎士村外的狼人頭目，傷口一轉眼就會癒合。' },
    { id: 'red', type: 'field', maps: ['pirate_wild'], n: '海賊船長 黑鬍子雷德', proto: '高等蜥蜴人', minion: '狂暴蜥蜴人', race: '人類', e: 'fire', mech: ['quake', 'steal'], lore: '海賊島的船長，開砲轟得整片海灘都在冒煙。' },
    { id: 'isfi', type: 'field', maps: ['eva_kingdom'], n: '深海的守護者 伊斯菲', proto: '奎斯坦修', minion: '人魚', race: '亞人', e: 'water', mech: ['regen', 'shieldP'], lore: '伊娃王國的守護者，在水裡會一直回復。' },
    { id: 'sphinx', type: 'field', maps: ['thebes_desert'], n: '沙暴的獅身人面', proto: '底比斯 斯芬克斯(黑)', minion: '底比斯 尖碑石奴', race: '底比斯', e: 'earth', mech: ['shieldM', 'shieldP'], lore: '底比斯沙漠的守謎者，輪流張開兩種屏障，答錯的人寸步難行。' },
    { id: 'kuku', type: 'field', maps: ['tikal_area'], n: '羽蛇的祭司 庫庫', proto: '提卡爾艾庫艾托', minion: '提卡爾艾庫阿茲特', race: '提卡爾', e: 'wind', mech: ['invuln', 'summon'], lore: '提卡爾神廟的祭司，祭壇燃起時誰也傷不了他。' },
    { id: 'ronin', type: 'field', maps: ['sunrise_castle'], n: '無名的落武者', proto: '鎌鼬長兄', minion: '嗚釜', race: '妖怪', e: 'none', mech: ['ambush', 'block'], lore: '日出之國城墎裡的落武者。拔刀的那一瞬間，就是最大 HP 的四成。' },
    { id: 'drake', type: 'field', maps: ['dragon_valley'], n: '黑鱗的幼龍', proto: '幼龍', minion: '思克巴', race: '龍', e: 'fire', mech: ['quake', 'enrage'], lore: '龍之谷深處孵出的黑鱗幼龍，吐息一掃就是一整排。' },
    // 副本王
    { id: 'spiderq', type: 'dungeon', maps: ['zone_07'], n: '地底的蜘蛛女王', proto: '楊果里恩', minion: '楊果里恩', race: '蜘蛛', e: 'earth', mech: ['root', 'summon'], lore: '古魯丁地監的蜘蛛女王，蛛網會把人黏在原地。' },
    { id: 'keeper', type: 'dungeon', maps: ['zone_14'], n: '被遺忘的守墓人', proto: '骷髏斧手', minion: '骷髏', race: '不死', e: 'none', mech: ['summon', 'revive'], lore: '說話之島地監最深處的守墓人，一直在召回骷髏。' },
    { id: 'one', type: 'dungeon', maps: ['zone_17'], n: '夢魘的幼龍 歐涅', proto: '幼龍', minion: '那魯加妖魔', race: '龍', e: 'none', mech: ['root', 'enrage'], lore: '眠龍洞穴裡做惡夢的幼龍，會讓一名隊員沉睡。' },
    { id: 'warden', type: 'dungeon', maps: ['zone_21'], n: '奇岩的監獄長', proto: '黑暗精靈', minion: '地獄犬', race: '黑暗妖精', e: 'none', mech: ['curse', 'block'], lore: '奇岩地監的監獄長，鎖鏈會讓整隊一起痛。' },
    { id: 'pharaoh', type: 'dungeon', maps: ['zone_25'], n: '法老的影子', proto: '食人妖精王', minion: '食人妖精', race: '不死', e: 'earth', mech: ['curse', 'summon'], lore: '沙漠地監裡的法老殘影，詛咒讓生命一點一點流走。' },
    { id: 'bone', type: 'dungeon', maps: ['zone_31'], n: '龍骨的守衛', proto: '阿魯巴', minion: '思克巴', race: '不死', e: 'fire', mech: ['shieldP', 'quake'], lore: '龍之谷地監最深處的骨盾守衛。' },
    { id: 'antguard', type: 'dungeon', maps: ['zone_33'], n: '巨蟻的近衛長', proto: '巨大強化白螞蟻', minion: '巨大突擊螞蟻', race: '昆蟲', e: 'earth', mech: ['adds', 'summon'], lore: '螞蟻洞窟的近衛長，兵蟻還活著時幾乎打不動。' },
    { id: 'rat', type: 'dungeon', maps: ['zone_36'], n: '下水道的毒鼠王', proto: '鼠人', minion: '鼠人', race: '動物', e: 'none', mech: ['poison', 'summon'], lore: '地下通道的毒鼠王，毒會一層一層疊上去。' },
    { id: 'golem', type: 'dungeon', maps: ['zone_41'], n: '失控的魔導人偶', proto: '活鎧甲', minion: '影魔', race: '高崙', e: 'none', mech: ['shieldM', 'shieldP'], lore: '象牙塔 8 樓失控的魔導人偶，在物理與魔法護盾之間切換。' },
    { id: 'watcher', type: 'dungeon', maps: ['rastabad_cave3'], n: '暗影的監視者', proto: '黑暗精靈使', minion: '黑暗妖精殘兵(劍)', race: '黑暗妖精', e: 'none', mech: ['ambush', 'curse'], lore: '拉斯塔巴德地下洞穴的監視者，從暗處出手。' },
    // 玩家 11-11：每張圖都要有特殊頭目（第二批，所有還沒有頭目的一般地圖、地監各樓層）
    { id: 'recruit', type: 'field', maps: ['training'], n: '修練場的教官人偶', proto: '妖魔弓箭手', minion: '妖魔', race: '妖魔', e: 'fire', mech: ['summon', 'regen'], lore: '新兵修練場角落那具會自己動的教官人偶。打得太慢它會一直叫助手上場。', add1111: true },
    { id: 'spartoi', type: 'field', maps: ['silent_outer'], n: '沉默的骨兵長', proto: '史巴托', minion: '歐熊', race: '不死', e: 'earth', mech: ['revive', 'summon'], lore: '沉默洞穴外徘徊的骨兵隊長，倒下一次還會把骨頭拼回去。', add1111: true },
    { id: 'hermit', type: 'field', maps: ['hidden_cave'], n: '洞穴的隱遁王 薩爾瓦', proto: '烈炎獸', minion: '黑暗精靈使', race: '地獄犬', e: 'fire', mech: ['ambush', 'enrage'], lore: '大洞穴隱遁者村莊外的獸王，從岩縫裡撲出來咬人。', add1111: true },
    { id: 'giantking', type: 'dungeon', maps: ['giant_tomb'], n: '巨人墓的守陵王', proto: '巨大墳墓守護者', minion: '墳墓守護者騎士', race: '墳墓守護者', e: 'fire', mech: ['shieldP', 'summon'], lore: '古代巨人之墓最後一道門的守衛，石甲擋得住刀劍。', add1111: true },
    { id: 'crystal', type: 'dungeon', maps: ['crystal_cave1'], n: '水晶洞的鋼心巨像', proto: '鋼鐵高崙', minion: '冰原老虎', race: '高崙', e: 'earth', mech: ['block', 'regen'], lore: '被水晶養大的鋼鐵高崙，碎裂的地方會長出新的晶體。', add1111: true },
    { id: 'ghoulking', type: 'dungeon', maps: ['zone_06'], n: '腐土的食屍鬼王 格魯', proto: '食屍鬼', minion: '史巴托', race: '不死', e: 'earth', mech: ['poison', 'summon'], lore: '古魯丁地監淺層的食屍鬼王，爪子上的腐土會讓傷口潰爛。', add1111: true },
    { id: 'elder13', type: 'dungeon', maps: ['zone_13'], n: '地監的老長老 歐巴', proto: '長老', minion: '石頭高崙', race: '長老', e: 'none', mech: ['shieldM', 'curse'], lore: '說話之島地監裡最老的長老，咒語一念傷口就難以癒合。', add1111: true },
    { id: 'pan', type: 'dungeon', maps: ['zone_15'], n: '污染的森林之主 潘恩', proto: '污染的潘', minion: '妖魔鬥士', race: '潘', e: 'fire', mech: ['root', 'regen'], lore: '眠龍洞穴入口那頭被汙染的潘，笛聲會讓人動彈不得。', add1111: true },
    { id: 'dudama', type: 'dungeon', maps: ['zone_16'], n: '都達瑪拉的大族長', proto: '都達瑪拉妖魔', minion: '羅孚妖魔', race: '妖魔', e: 'fire', mech: ['summon', 'adds'], lore: '統領眠龍洞穴二樓三個妖魔部族的大族長。手下還在，牠就躲在後面。', add1111: true },
    { id: 'crypt18', type: 'dungeon', maps: ['zone_18'], n: '奇岩墓穴的屍骨將', proto: '史巴托', minion: '食屍鬼', race: '不死', e: 'earth', mech: ['revive', 'block'], lore: '奇岩地監一樓的骨將，舉著殘破的盾擋下一半的攻擊。', add1111: true },
    { id: 'lykan', type: 'dungeon', maps: ['zone_19'], n: '月下的狼人頭目 萊卡', proto: '萊肯', minion: '歐熊', race: '狼人', e: 'wind', mech: ['enrage', 'ambush'], lore: '奇岩地監二樓的狼人頭目，聞到血就發狂。', add1111: true },
    { id: 'kastel', type: 'dungeon', maps: ['zone_20'], n: '卡司特的掘地將軍', proto: '卡司特', minion: '妖魔殭屍', race: '卡司特', e: 'earth', mech: ['quake', 'summon'], lore: '在奇岩地監三樓挖洞的卡司特將軍，一跺腳整層都在晃。', add1111: true },
    { id: 'shelob', type: 'dungeon', maps: ['zone_22'], n: '沙下的毒蛛 夏洛', proto: '夏洛伯', minion: '骷髏弓箭手', race: '蜘蛛', e: 'earth', mech: ['poison', 'root'], lore: '沙漠地監一樓的毒蛛，蛛絲黏住就跑不掉。', add1111: true },
    { id: 'ogre23', type: 'dungeon', maps: ['zone_23'], n: '沙窟的食人妖精隊長', proto: '食人妖精', minion: '食屍鬼', race: '食人妖精', e: 'fire', mech: ['enrage', 'steal'], lore: '沙漠地監二樓的食人妖精隊長，什麼都要搶，連金幣也不放過。', add1111: true },
    { id: 'ogre24', type: 'dungeon', maps: ['zone_24'], n: '沙窟的食人妖精祭司', proto: '食人妖精', minion: '史巴托', race: '食人妖精', e: 'fire', mech: ['curse', 'regen'], lore: '沙漠地監三樓替法老守門的祭司。', add1111: true },
    { id: 'skelwar', type: 'dungeon', maps: ['zone_26'], n: '龍谷的骷髏劍聖', proto: '骷髏鬥士', minion: '骷髏神射手', race: '不死', e: 'earth', mech: ['block', 'revive'], lore: '龍之谷地監入口的骷髏劍聖，生前是屠龍隊的一員。', add1111: true },
    { id: 'monia', type: 'dungeon', maps: ['zone_27'], n: '織網的莫妮亞女王', proto: '莫妮亞', minion: '骷髏鬥士', race: '蜘蛛', e: 'earth', mech: ['root', 'poison'], lore: '龍之谷地監二樓的蜘蛛女王，整層都是她的網。', add1111: true },
    { id: 'aruba', type: 'dungeon', maps: ['zone_28'], n: '阿魯巴的巨人首領', proto: '阿魯巴', minion: '莫妮亞', race: '巨人', e: 'earth', mech: ['quake', 'enrage'], lore: '龍之谷地監三樓的巨人首領，一拳能把岩壁打穿。', add1111: true },
    { id: 'scuba', type: 'dungeon', maps: ['zone_29'], n: '思克巴的戰爭母后', proto: '思克巴', minion: '阿魯巴', race: '思克巴', e: 'earth', mech: ['summon', 'adds'], lore: '龍之谷地監四樓的思克巴母后，產下的戰士會擋在她前面。', add1111: true },
    { id: 'scubaq', type: 'dungeon', maps: ['zone_30'], n: '龍谷深處的思克巴女帝', proto: '思克巴女皇', minion: '思克巴', race: '思克巴', e: 'earth', mech: ['summon', 'shieldM'], lore: '龍之谷地監最深處自封女帝的思克巴，周圍有魔法屏障守護。', add1111: true },
    { id: 'whiteant', type: 'dungeon', maps: ['zone_32'], n: '白蟻巢的工兵長', proto: '巨大白螞蟻', minion: '白螞蟻群', race: '昆蟲', e: 'water', mech: ['summon', 'regen'], lore: '螞蟻洞窟一樓的工兵長，只要巢還在牠就一直補兵。', add1111: true },
    { id: 'naga', type: 'dungeon', maps: ['zone_34'], n: '地下水道的蛇女祭司', proto: '蛇女', minion: '鼠人', race: '蛇女', e: 'water', mech: ['curse', 'shieldM'], lore: '地下通道一樓的蛇女祭司，對著水道唸著聽不懂的咒文。', add1111: true },
    { id: 'eyes', type: 'dungeon', maps: ['zone_35'], n: '千眼的監視者 歐庫', proto: '多眼怪', minion: '蛇女', race: '眼魔', e: 'wind', mech: ['root', 'invuln'], lore: '地下通道二樓的多眼怪首領，每一隻眼睛都在看著你。', add1111: true },
    { id: 'armor37', type: 'dungeon', maps: ['zone_37'], n: '象牙塔的守門巨像', proto: '鋼鐵高崙', minion: '活鎧甲', race: '高崙', e: 'earth', mech: ['shieldP', 'block'], lore: '象牙塔四樓的守門巨像，魔法師把它當成最後一道牆。', add1111: true },
    { id: 'armor38', type: 'dungeon', maps: ['zone_38'], n: '象牙塔的空殼騎士', proto: '活鎧甲', minion: '密密', race: '魔法生物', e: 'earth', mech: ['block', 'revive'], lore: '象牙塔五樓的空殼鎧甲，裡面早就沒有人了，卻還在巡邏。', add1111: true },
    { id: 'reaper', type: 'dungeon', maps: ['zone_39'], n: '象牙塔的收魂者', proto: '死神', minion: '紅鬼魂', race: '不死', e: 'earth', mech: ['curse', 'ambush'], lore: '象牙塔六樓的死神，悄悄出現在你背後收走靈魂。', add1111: true },
    { id: 'wraith', type: 'dungeon', maps: ['zone_40'], n: '象牙塔的哀泣亡靈', proto: '紅鬼魂', minion: '鬼魂', race: '不死', e: 'earth', mech: ['invuln', 'poison'], lore: '象牙塔七樓的亡靈，哭聲裡帶著讓人窒息的寒氣。', add1111: true },
    { id: 'ohm1', type: 'dungeon', maps: ['rastabad_cave1'], n: '狂暴的歐姆統領', proto: '狂暴的歐姆裝甲兵', minion: '歐姆裝甲兵', race: '歐姆', e: 'water', mech: ['enrage', 'shieldP'], lore: '拉斯塔巴德地下洞穴一樓的歐姆統領，盔甲厚到刀劍砍不進去。', add1111: true },
    { id: 'remnant', type: 'dungeon', maps: ['rastabad_cave2'], n: '殘兵的指揮官 薩恩', proto: '黑暗妖精殘兵(雙手劍)', minion: '黑暗妖精殘兵(法師)', race: '黑暗妖精', e: 'none', mech: ['summon', 'adds'], lore: '拉斯塔巴德地下洞穴二樓收攏殘兵的指揮官。', add1111: true },
    { id: 'gate', type: 'field', maps: ['rastabad_gate'], n: '正門的鐵壁將軍', proto: '黑暗妖精將軍', minion: '黑暗妖精警衛(矛)', race: '黑暗妖精', e: 'none', mech: ['block', 'summon'], lore: '拉斯塔巴德正門的守將，沒有他的允許誰也進不去。', add1111: true },
    { id: 'tamer', type: 'field', maps: ['rastabad_beast'], n: '受詛咒的馴獸王', proto: '受詛咒的馴獸師', minion: '拉斯塔巴德馴獸師', race: '拉斯塔巴德', e: 'fire', mech: ['summon', 'enrage'], lore: '魔獸訓練場的馴獸王，被自己養的魔獸反咬後受了詛咒。', add1111: true },
    { id: 'bast', type: 'dungeon', maps: ['thebes_pyramid'], n: '金字塔的守墓神官', proto: '底比斯 巴斯(紅)', minion: '底比斯 阿努斯(黑)', race: '底比斯', e: 'none', mech: ['curse', 'revive'], lore: '金字塔內部守護法老長眠的神官，死了也會從棺材裡爬起來。', add1111: true },
    { id: 'sadtio', type: 'field', maps: ['tikal_deep'], n: '神廟深處的血祭司', proto: '提卡爾薩德提歐(黃)', minion: '提卡爾薩德司卡(紅)', race: '提卡爾', e: 'none', mech: ['regen', 'shieldM'], lore: '提卡爾神廟深處主持血祭的祭司，祭壇的血會讓他恢復。', add1111: true },
    { id: 'elemlab', type: 'dungeon', maps: ['dark_magic_lab'], n: '失控的四元素核心', proto: '地元素守護者', minion: '水元素守護者', race: '元素', e: 'earth', mech: ['shieldM', 'shieldP'], lore: '黑魔法研究室裡失控的元素核心，輪流張開不同的屏障。', add1111: true },
    { id: 'necro', type: 'dungeon', maps: ['necro_training'], n: '冥法軍的教頭', proto: '重裝歐姆戰士', minion: '血騎士', race: '歐姆', e: 'earth', mech: ['enrage', 'block'], lore: '冥法軍訓練場的教頭，專門把新兵打到站不起來。', add1111: true },
    { id: 'bandit', type: 'field', maps: ['bandit_area'], n: '強盜的游擊頭子 巴洛', proto: '強盜游擊隊長', minion: '強盜狙擊手', race: '強盜', e: 'none', mech: ['steal', 'ambush'], lore: '強盜出沒地真正的頭子，打完就跑，搶完再回來。', add1111: true },
    { id: 'tiger', type: 'field', maps: ['cyclops_area'], n: '森林的白虎王 塔加', proto: '森林老虎', minion: '獨眼巨人', race: '動物', e: 'water', mech: ['ambush', 'enrage'], lore: '獨眼巨人出沒地的虎王，連獨眼巨人都怕牠。', add1111: true },
    { id: 'scarbeast', type: 'field', maps: ['dark_dragon_scar'], n: '闇龍傷痕的異界獸', proto: '特提斯', minion: '食腐獸', race: '異界生物', e: 'none', mech: ['poison', 'regen'], lore: '從闇龍的傷痕裂縫鑽出來的異界獸，傷口會自己癒合。', add1111: true },
    { id: 'lizardk', type: 'field', maps: ['giran_jungle'], n: '密林的蜥蜴王 戈札', proto: '蜥蜴', minion: '艾托', race: '邪惡蜥蜴', e: 'water', mech: ['root', 'poison'], lore: '密林地帶的蜥蜴王，舌頭一捲就把人拖進沼澤。', add1111: true },
    { id: 'handy', type: 'field', maps: ['underworld_path'], n: '海底隧道的怪手', proto: '怪手', minion: '人形殭屍', race: '魔法生物', e: 'wind', mech: ['root', 'summon'], lore: '海底隧道裡從牆上伸出來的大怪手，抓住誰就不放。', add1111: true },
    { id: 'dwarfgen', type: 'field', maps: ['oren_dwarf_village'], n: '侏儒部落的大將軍', proto: '精銳 侏儒將軍', minion: '精銳 侏儒咒術師', race: '侏儒', e: 'earth', mech: ['summon', 'adds'], lore: '侏儒部落的大將軍，躲在咒術師和斧頭兵後面發號施令。', add1111: true },
    { id: 'jelly', type: 'dungeon', maps: ['ivory_yahee'], n: '火焰之影的果凍王', proto: '果凍怪', minion: '閃電球', race: '史萊姆', e: 'wind', mech: ['regen', 'invuln'], lore: '象牙塔火焰之影裡越長越大的果凍王，打不死就會一直變大。', add1111: true },
    { id: 'lykan2', type: 'field', maps: ['ti_north'], n: '北島的狼群首領', proto: '萊肯', minion: '侏儒咒術師', race: '狼人', e: 'wind', mech: ['summon', 'enrage'], lore: '北島的狼人首領，帶著狼群在雪地裡繞圈。', add1111: true },
    { id: 'orcelder', type: 'field', maps: ['ti_orc_village'], n: '妖魔部落的大長者', proto: '長者', minion: '妖魔槍兵', race: '長老', e: 'none', mech: ['curse', 'summon'], lore: '說話之島妖魔部落的大長者，部落的戰士都聽他的。', add1111: true },
    { id: 'griffin', type: 'field', maps: ['windwood_wasteland'], n: '荒地的格利芬王', proto: '格利芬', minion: '蜥蜴人', race: '格利芬', e: 'wind', mech: ['ambush', 'quake'], lore: '風木荒地上空盤旋的格利芬王，俯衝下來就是一陣狂風。', add1111: true },
    { id: 'wingdemon', type: 'dungeon', maps: ['training_dg1'], n: '修練地監的翼魔教官', proto: '翼魔', minion: '邪惡的高崙', race: '惡魔', e: 'wind', mech: ['ambush', 'shieldP'], lore: '修練地監一樓的翼魔教官，專門找落單的冒險者。', add1111: true },
    { id: 'ogrechief', type: 'dungeon', maps: ['training_dg2'], n: '邪惡的食人妖精大首領', proto: '邪惡的食人妖精首領', minion: '邪惡的食人妖精', race: '食人妖精', e: 'fire', mech: ['enrage', 'summon'], lore: '修練地監二樓的食人妖精大首領。', add1111: true },
    { id: 'desire', type: 'dungeon', maps: ['desire_cave'], n: '慾望洞穴的四元之主', proto: '土之守護者', minion: '水之守護者', race: '元素', e: 'earth', mech: ['shieldM', 'regen'], lore: '慾望洞穴深處四元素的主人，會實現人心底的慾望，代價是你的命。', add1111: true },
    { id: 'lab', type: 'dungeon', maps: ['demon_lab_1'], n: '魔族實驗室的試作兵器', proto: '秘密實驗室騎兵', minion: '秘密實驗室警備隊(槍兵)', race: '拉斯塔巴德', e: 'earth', mech: ['block', 'revive'], lore: '魔族實驗室做出來的試作兵器，壞掉一次還能自己重新啟動。', add1111: true },
    { id: 'kraken', type: 'field', maps: ['ship_grave'], n: '大王烏賊', proto: '隱藏的半魚人', minion: '惡靈', race: '水生物', e: 'water', mech: ['root', 'adds'], lore: '船舶之墓下的大王烏賊，觸手把沉船一艘一艘拖進海底。', add1111: true },
  ];
  var MECH_N = { summon: '召喚', enrage: '狂暴', quake: '震地', regen: '再生', shieldM: '魔法屏障', shieldP: '物理屏障', root: '纏繞', block: '格擋', ambush: '伏擊', adds: '護衛', steal: '偷竊', revive: '不散', poison: '疊毒', invuln: '遁形', curse: '詛咒' };
  var MECH_D = {
    summon: '每 45 秒，手下少於 2 名時叫 2 名', enrage: 'HP 30% 以下：攻擊速度 ×1.5、造成的傷害 ×1.3', quake: '每 30 秒全隊受到最大 HP 6% 的傷害', regen: '每 10 秒回復最大 HP 2%',
    shieldM: '每 40 秒張開 6 秒：魔法傷害無效', shieldP: '每 40 秒張開 6 秒：物理傷害無效', root: '每 25 秒讓隊伍裡一個人暈眩 3 秒', block: '一般攻擊打牠時 50% 被格擋（傷害減半）',
    ambush: '每 25 秒消失 3 秒，接著對一名隊員造成最大 HP 30% 的傷害', adds: '手下還活著時，受到的傷害 −50%', steal: '每 60 秒偷走你身上 2% 的金幣（最多 100 萬），打倒牠全部拿回',
    revive: '第一次倒下時以 30% HP 站起來', poison: '每 10 秒全隊疊 1 層毒（每層每秒最大 HP 0.3%，最多 10 層），打倒牠就解除', invuln: '每 30 秒遁形 3 秒，期間不受傷害', curse: '每 20 秒全隊受到最大 HP 8% 的傷害'
  };

  // ── 怪物資料 ──
  var protoOf = function (n) { var hit = null; for (var k in DB.mobs) if (DB.mobs[k] && DB.mobs[k].n === n) { hit = k; if (!DB.mobs[k].afkTtmi) break; } return hit; };
  var mobIdByName = function (n) { for (var k in DB.mobs) if (DB.mobs[k] && DB.mobs[k].n === n && !DB.mobs[k].boss) return k; return null; };
  var BADGE = 'afk_mb_badge', BYMAP = {}, BY = {};
  L.addItem(BADGE, { n: '王之徽章', type: 'misc', c: 'text-amber-300', img: 'assets/icons/items/法令軍王徽印.png', p: 0, noSell: true,
    d: '打倒地圖王、副本王得到的徽章。在「收藏 → 怪物」卡片收集冊的王者分頁可以換卡片：30 個換普卡、300 個換銀卡（只能換打倒過的王）。' });
  // 玩家 11-11 13:58：79 隻都有自己的圖了（assets/anim/<名稱>/idle、attack、hurt、death），不再借原型怪的動畫；裂縫版（名稱加「（裂縫）」）共用同一套
  var GETG = function (n) { try { return (0, eval)(n); } catch (e) { return null; } };
  var ownArt = function (b) {
    try {
      var names = GETG('MOB_ANIM_NAMES'), alias = GETG('MOB_ANIM_ALIAS'); if (!names) return;
      names.add(b.n); names.add(b.n + '（裂縫）');
      if (alias) { delete alias[b.n]; alias[b.n + '（裂縫）'] = b.n; }
      var pk = protoOf(b.proto); if (pk && DB.mobs[pk] && DB.mobs[pk].img && !DB.mobs[b.mobId].img) DB.mobs[b.mobId].img = DB.mobs[pk].img;   // 圖鑑小圖照舊用原型怪的
    } catch (e) {}
  };
  K.forEach(function (b) {
    b.mobId = 'afk_mb_' + b.id;
    var pk = protoOf(b.proto), base = pk ? JSON.parse(JSON.stringify(DB.mobs[pk])) : {};
    ['n', 'afkTtmi', 'hard', 'img', 'boss', 'mag', 'mag2', 'mag3', 'transformTo'].forEach(function (k) { delete base[k]; });
    L.addMob(b.mobId, Object.assign(base, { s: 'L', beh: '主動', lv: REF }, { n: b.n, boss: true, race: b.race, e: b.e, hp: 30000, ac: -65, mr: 90, exp: 5000, goldMin: 3000, goldMax: 7000,
      atkSpd: 1.6, dmg: [3, 40], db: 40, hit: 80, afkMb: b.id,
      mag: { skn: b.n.split(' ').pop() + '的重擊', cd: 70, chance: 0.4, dmg: [4, 60], db: 80, ele: b.e, alwaysHit: true } }));
    ownArt(b);
    try { if (typeof MOB_DROPS !== 'undefined' && !MOB_DROPS[b.n] && MOB_DROPS[b.proto]) MOB_DROPS[b.n] = MOB_DROPS[b.proto].filter(function (x) { return !(DB.items[x[0]] && DB.items[x[0]].questItem); }).map(function (x) { return x.slice(); }); } catch (e) {}
    b.maps.forEach(function (m) { BYMAP[m] = b; });
    BY[b.id] = b;
  });
  var mapMaxLv = function (id) { var ls = (DB.maps[id] || []).map(function (k) { return DB.mobs[k]; }).filter(function (m) { return m && !m.boss; }).map(function (m) { return Number(m.lv) || 1; }); return ls.length ? Math.max.apply(null, ls) : 30; };
  var scale = function (base, Lv, hpMult) {
    var k = Lv / REF, m = JSON.parse(JSON.stringify(base));
    m.lv = Lv; m.hp = Math.max(1, Math.round(base.hp * Math.pow(k, 2.5) * (hpMult || 1)));
    if (Array.isArray(base.dmg)) m.dmg = [base.dmg[0], Math.max(2, Math.round(base.dmg[1] * k))];
    m.db = Math.max(0, Math.round((base.db || 0) * Math.pow(k, 1.3))); m.hit = Math.round((base.hit || 0) * k); m.ac = Math.round((base.ac || 0) * k); m.mr = Math.round((base.mr || 0) * k);
    ['mag', 'mag2'].forEach(function (f) { var s = m[f]; if (!s) return; if (Array.isArray(s.dmg)) { s.dmg = [s.dmg[0], Math.max(2, Math.round(s.dmg[1] * k))]; s.db = Math.round((s.db || 0) * Math.pow(k, 1.3)); } });
    m.exp = Math.round((base.exp || 0) * k * k * 3); m.goldMin = Math.round((base.goldMin || 0) * k * 3); m.goldMax = Math.round((base.goldMax || 0) * k * 3);
    return m;
  };
  var allyCount = function () { var p = P(); return p ? (p.allies || []).filter(Boolean).length : 0; };

  // ── 狀態 ──
  var act = null;
  var store = function () { var p = P(); if (!p) return { kills: {}, next: {}, stats: {} }; var s = p.afkMb && typeof p.afkMb === 'object' ? p.afkMb : (p.afkMb = {}); s.kills = s.kills || {}; s.next = s.next || {}; s.stats = s.stats || {}; return s; };
  var stat = function (id) { var s = store().stats; return s[id] || (s[id] = { met: 0, kills: 0 }); };
  var classic = function () { var p = P(); return !!(p && p.classicMode); };
  var busy = function () {
    try { if (W.__afkWorldEvents && W.__afkWorldEvents.active && W.__afkWorldEvents.active()) return true; } catch (e) {}
    try { if (W.__afkRegionBoss && W.__afkRegionBoss.active && W.__afkRegionBoss.active()) return true; } catch (e) {}
    try { if (typeof W.__afkOfflineNow === 'function' && W.__afkOfflineNow()) return true; } catch (e) {}
    var s = S(); return !!(s.riftRun || s._afkFinal || s.antharas || s.prideClimb);
  };
  var onField = function (role) { return (mapState.mobs || []).map(function (m, i) { return [m, i]; }).filter(function (x) { var m = x[0]; return m && act && m._afkMb === act.id && !m._dead && m.curHp > 0 && (role === 'boss' ? m._mbBoss : role === 'minion' ? m._mbMinion : true); }); };
  // 11-16（Ping）：地圖王、副本王的招式（含格擋）只有夢域鏡以上才有；一般、席琳、瘋狂席琳的王不放招式
  var dreamUp = function () { try { return !!((W.__afkDreamHell && W.__afkDreamHell.on && W.__afkDreamHell.on()) || riftOn()); } catch (e) { return false; } };
  var has = function (k) { if (!dreamUp()) return false; return act && (BY[act.id].mech.indexOf(k) >= 0 || act.extra === k); };
  var ALL_MECH = ['summon', 'enrage', 'quake', 'regen', 'shieldM', 'shieldP', 'root', 'block', 'ambush', 'adds', 'poison', 'invuln', 'curse'];
  var riftOn = function () { try { return !!(W.__afkDimRiftOn && W.__afkDimRiftOn()); } catch (e) { return false; } };
  var slotFor = function () { var ms = mapState.mobs || [], i; for (i = 0; i < ms.length; i++) if (!ms[i] || ms[i]._dead) return i; for (i = 0; i < ms.length; i++) if (ms[i] && !ms[i].boss) return i; return -1; };
  var start = function (b, slot) {
    var idx = slot == null ? slotFor() : slot; if (idx < 0) return false;
    var Lv = Math.max(10, Math.min(130, mapMaxLv(mapState.current) + 5));
    var m = scale(DB.mobs[b.mobId], Lv, 1.5 * (1 + 0.15 * allyCount()));
    var rf = riftOn(); if (rf && !W.TwistedSpace?.here()) { m.hp = Math.round(m.hp * 1.5); if (m.hit) m.hit = Math.round(m.hit * 4 / 3); }
    var mob = L.boss.place(idx, m, { mobId: b.mobId, _afkMb: b.id, _mbBoss: true, _mbL: Lv, _dimRift: rf });
    if (!mob) return false;
    var t = tk();
    act = { id: b.id, map: mapState.current, born: t, summonAt: t + 150, quakeAt: t + 300, regenAt: t + 100, shieldAt: t + 200, shieldKind: 0, rootAt: t + 250, ambushAt: t + 250, stealAt: t + 600, poisonAt: t + 100, invulnAt: t + 300, curseAt: t + 200, layers: 0, stolen: 0, revived: false, enraged: false };
    if (rf) { var pool = ALL_MECH.filter(function (k) { return b.mech.indexOf(k) < 0; }); act.extra = pool[Math.floor(Math.random() * pool.length)]; mob.n = mob.n + '（裂縫）'; }
    stat(b.id).met++;
    try { if (typeof vfxBossEntrance === 'function' && !S().ff) vfxBossEntrance(mob); } catch (e) {}
    try { if (!S().ff) renderMobs(); } catch (e) {}
    sys('<span class="font-bold" style="color:#fcd34d;text-shadow:0 0 8px #000">👑 ' + (b.type === 'field' ? '地圖王' : '副本王') + '「' + esc(b.n) + '」出現了！</span><span class="text-slate-300">（Lv' + Lv + (dreamUp() ? '，' + b.mech.concat(act.extra ? [act.extra] : []).map(function (k) { return MECH_N[k]; }).join('、') + (act.extra ? '；次元裂縫：多了一種機制' : '') : '') + '）</span>');
    return true;
  };
  var giveBack = function () { var p = P(); if (p && act && act.stolen > 0) { p.gold = (Number(p.gold) || 0) + act.stolen; sys('<span class="text-amber-200">拿回被偷走的金幣 ' + act.stolen.toLocaleString() + '。</span>'); act.stolen = 0; } };
  var end = function (why) {
    if (!act) return;
    var b = BY[act.id];
    onField().forEach(function (x) { if (why !== 'kill' || !x[0]._mbBoss) mapState.mobs[x[1]] = null; });
    try { if (!S().ff) renderMobs(); } catch (e) {}
    if (why === 'kill') giveBack();
    if (why === 'leave') { sys('<span style="color:#fcd34d">👑 ' + esc(b.n) + ' 回到了巢穴。</span>'); if (late(b)) lateRec().lucky[b.id] = 1; else store().kills[b.id] = KILLS; }
    if (why === 'time') sys('<span style="color:#fcd34d">👑 ' + esc(b.n) + ' 不再理會你們，回到了巢穴。</span>');
    act = null;
  };

  // 野外：打倒一般怪計數
  // 累計打倒數、機率階段的計數與「骰中了」（野外、地監同一套）
  var lateRec = function () { var s = store(); s.life = s.life || {}; s.roll = s.roll || {}; s.lucky = s.lucky || {}; return s; };
  var late = function (b) { return (lateRec().life[b.id] || 0) >= LATE_KILLS; };
  var countKill = function (m) {
    if (!m || m.boss || m._afkMb || classic()) return;
    var b = BYMAP[mapState.current]; if (!b) return;
    var s = lateRec();
    if (late(b)) {
      if (!act && !s.lucky[b.id]) { s.roll[b.id] = (s.roll[b.id] || 0) + 1; if (s.roll[b.id] >= ROLL_EVERY) { s.roll[b.id] = 0; if (Math.random() < ROLL_RATE[b.type]) s.lucky[b.id] = 1; } }
      s.life[b.id] = (s.life[b.id] || 0) + 1;
      return;
    }
    s.life[b.id] = (s.life[b.id] || 0) + 1;
    s.kills[b.id] = Math.min(KILLS, (s.kills[b.id] || 0) + 1);
  };
  var tryStart = function () {
    if (act || classic() || busy()) return;
    var p = P(); if (!p || p.dead) return;
    var b = BYMAP[mapState.current]; if (!b) return;
    var s = lateRec();
    if (late(b)) { if (s.lucky[b.id] && start(b)) s.lucky[b.id] = 0; return; }
    if ((s.kills[b.id] || 0) >= KILLS && start(b)) s.kills[b.id] = 0;
  };

  // ── 招式 ──
  var party = function () { return L.boss.party().filter(function (x) { return x && !x.dead && !x._downed; }); };
  var mhpOf = function (x) { return x === P() ? (x.mhp || 1) : (x.mhp || x.curHp || 1); };
  var stun = function (x, ticks) { try { var B = W.AFK_RELIC_DEFENSE_BRIDGE; if (B && B.setStatus) B.setStatus(x, 'stun', ticks, null); else if (x.statuses) x.statuses.stun = ticks; } catch (e) {} };
  var skills = function (m) {
    var t = tk(), b = BY[act.id];
    if (L.boss.halted(m)) { ['summonAt', 'quakeAt', 'regenAt', 'shieldAt', 'rootAt', 'ambushAt', 'stealAt', 'poisonAt', 'invulnAt', 'curseAt'].forEach(function (k) { act[k]++; }); return; }
    if (has('enrage') && !act.enraged && m.curHp <= m.hp * 0.3) { act.enraged = true; m._mbEnraged = true; m.atkSpd = Math.max(0.3, (Number(m.atkSpd) || 1.6) / 1.5); clog('<span class="font-bold" style="color:#f87171">【狂暴】</span>' + esc(m.n) + ' 怒吼起來——攻擊速度 ×1.5、傷害 ×1.3！'); }
    if (has('summon') && t >= act.summonAt) { act.summonAt = t + 450; var mid = mobIdByName(b.minion); if (mid && onField('minion').length < 2) { var n = L.boss.summon(mid, 2, { _afkMb: act.id, _mbMinion: true }); if (n) clog('<span class="font-bold" style="color:#fcd34d">【召喚】</span>' + esc(m.n) + ' 叫來了 ' + n + ' 名' + esc(b.minion) + '。'); } }
    if (has('quake') && t >= act.quakeAt) { act.quakeAt = t + 300; party().forEach(function (x) { L.boss.hurt(x, mhpOf(x) * 0.06, true, m); }); clog('<span class="font-bold" style="color:#fb923c">【震地】</span>' + esc(m.n) + '——全隊受到最大 HP 6% 的傷害。'); }
    if (has('curse') && t >= act.curseAt) { act.curseAt = t + 200; party().forEach(function (x) { L.boss.hurt(x, mhpOf(x) * 0.08, true, m); }); clog('<span class="font-bold" style="color:#c084fc">【詛咒】</span>' + esc(m.n) + '——全隊受到最大 HP 8% 的傷害。'); }
    if (has('regen') && t >= act.regenAt) { act.regenAt = t + 100; if (m.curHp < m.hp) m.curHp = Math.min(m.hp, m.curHp + Math.ceil(m.hp * 0.02)); }
    if ((has('shieldM') || has('shieldP')) && t >= act.shieldAt) {
      act.shieldAt = t + 400; var kinds = ['shieldM', 'shieldP'].filter(has), k = kinds[act.shieldKind++ % kinds.length], magic = k === 'shieldM';
      m._reflectWall = { kind: magic ? 'magic' : 'phys', until: t + 60, block: true, afkRb: true };
      clog('<span class="font-bold" style="color:#a78bfa">【' + MECH_N[k] + '】</span>' + esc(m.n) + ' 張開了' + MECH_N[k] + '——6 秒內' + (magic ? '魔法' : '物理') + '傷害無效。');
    }
    if (has('root') && t >= act.rootAt) { act.rootAt = t + 250; var ps = party(), v = ps[Math.floor(Math.random() * ps.length)]; if (v) { stun(v, 30); clog('<span class="font-bold" style="color:#86efac">【纏繞】</span>' + esc(m.n) + ' 困住了 ' + esc(v === P() ? '你' : (v._allyName || '傭兵')) + '（3 秒）。'); } }
    if (has('ambush')) {
      if (!act.hideUntil && t >= act.ambushAt) { act.hideUntil = t + 30; clog('<span class="font-bold" style="color:#94a3b8">【伏擊】</span>' + esc(m.n) + ' 消失了……'); }
      else if (act.hideUntil && t >= act.hideUntil) { act.hideUntil = 0; act.ambushAt = t + 250; var ps2 = party(), v2 = ps2[Math.floor(Math.random() * ps2.length)]; if (v2) { L.boss.hurt(v2, mhpOf(v2) * 0.3, true, m); clog('<span class="font-bold" style="color:#f87171">【伏擊】</span>' + esc(m.n) + ' 從背後出手——' + esc(v2 === P() ? '你' : (v2._allyName || '傭兵')) + ' 受到最大 HP 30% 的傷害！'); } }
    }
    if (has('steal') && t >= act.stealAt) { act.stealAt = t + 600; var p = P(), g = Math.min(1000000, Math.floor((Number(p.gold) || 0) * 0.02)); if (g > 0) { p.gold -= g; act.stolen += g; clog('<span class="font-bold" style="color:#fcd34d">【偷竊】</span>' + esc(m.n) + ' 摸走了 ' + g.toLocaleString() + ' 金幣（打倒牠就拿得回來）。'); } }
    if (has('poison')) {
      if (t >= act.poisonAt) { act.poisonAt = t + 100; act.layers = Math.min(10, act.layers + 1); }
      if (act.layers && t % 10 === 0) party().forEach(function (x) { L.boss.hurt(x, mhpOf(x) * 0.003 * act.layers, true, m); });
    }
    if (has('invuln') && t >= act.invulnAt) { act.invulnAt = t + 300; act.invulnUntil = t + 30; clog('<span class="font-bold" style="color:#94a3b8">【遁形】</span>' + esc(m.n) + ' 遁形了——3 秒內不受傷害。'); }
  };
  var step = function () {
    if (!act) { if (tk() % 10 === 0) tryStart(); return; }
    if (mapState.current !== act.map) { end('leave'); return; }
    var bb = onField('boss')[0]; if (!bb) { end('leave'); return; }
    if (tk() - act.born > DUR_MAX) { end('time'); return; }
    skills(bb[0]);
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () { var t0 = tk(), r = oTick.apply(this, arguments); if (tk() !== t0) { try { step(); } catch (e) { console.warn('[AFK-mapboss] tick', e); } } return r; };
  }
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob) { return mob && mob._mbEnraged && mob._afkMb ? 1.3 : 1; });
  // 對王造成的傷害：格擋、護衛、遁形、伏擊中
  var hooked = false;
  var hookDamage = function () {
    var C = W.AFK_CARD_COMBAT; if (hooked || !C || typeof C.damage !== 'function') return hooked;
    var o = C.damage; hooked = true;
    C.damage = function (actor, target, amount, opt) {
      try {
        if (target && target._mbBoss && act && target._afkMb === act.id && amount > 0) {
          var t = tk();
          if ((act.invulnUntil || 0) > t || (act.hideUntil || 0) > t) amount = 1;
          else {
            if (has('block') && opt && opt.packet && Math.random() < 0.5) amount = amount * 0.5;
            if (has('adds') && onField('minion').length) amount = amount * 0.5;
          }
        }
      } catch (e) {}
      return o.call(this, actor, target, Math.max(1, Math.floor(amount)), opt);
    };
    return true;
  };
  if (!hookDamage()) { try { document.addEventListener('DOMContentLoaded', hookDamage); } catch (e) {} }
  // 擊殺
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = mapState.mobs ? mapState.mobs[idx] : null, wasDead = !!(m && m._dead);
      if (m && !wasDead && m._mbBoss && act && m._afkMb === act.id && has('revive') && !act.revived) {
        act.revived = true; m.curHp = Math.ceil(m.hp * 0.3);
        clog('<span class="font-bold" style="color:#fcd34d">【不散】</span>' + esc(m.n) + ' 又站了起來！'); return;
      }
      var r = oKill.apply(this, arguments);
      try {
        if (m && !wasDead) countKill(m);
        if (m && m._dead && m._mbBoss && !m._mbPaid && act && m._afkMb === act.id) {
          m._mbPaid = true; var b = BY[act.id];
          if (!m._twisted) gainItem(BADGE, 1, true, true); stat(act.id).kills++;
          sys('<span class="font-bold" style="color:#fcd34d">👑 ' + esc(b.n) + ' 倒下了！</span>' + (m._twisted ? '' : '<span class="text-amber-300">得到 王之徽章 ×1</span>'));
          try { if (W.__afkBossCardKill) W.__afkBossCardKill(b, m); } catch (e2) {}   // 王者卡冊（afk-bosscard.js）
          end('kill');
        }
      } catch (e) { console.warn('[AFK-mapboss] kill', e); }
      return r;
    };
  }

  (W.LineageAbsoluteDamageGates=W.LineageAbsoluteDamageGates||[]).push(function(a,t,n){return t&&t._mbBoss&&act&&t._afkMb===act.id&&((act.invulnUntil||0)>tk()||(act.hideUntil||0)>tk())?0:n;});
  // 11-17：靈魂石訓練所叫出地圖王／副本王時，照牠原本地圖的等級放大（跟在原地圖出現時一樣，單人＝不加傭兵倍率）
  var scaledFor = function (mobId) {
    var b = null; K.some(function (x) { if (x.mobId === mobId) { b = x; return true; } return false; });
    if (!b || !DB.mobs[mobId]) return null;
    var lv = 0; (b.maps || []).forEach(function (mp) { lv = Math.max(lv, mapMaxLv(mp)); });
    return scale(DB.mobs[mobId], Math.max(10, Math.min(130, (lv || REF) + 5)), 1.5);
  };
  W.__afkMapBoss = { scaledFor: scaledFor, LIST: K, BY: BY, BYMAP: BYMAP, MECH_N: MECH_N, MECH_D: MECH_D, KILLS: KILLS, spawnAt: function (id,slot) { return !!(!act && BY[id] && start(BY[id],slot)); }, active: function () { return act; }, store: store, stats: stat, start: function (id) { var b = BY[id]; return b ? start(b) : false; }, end: end, step: step };
  try { console.log('[AFK-mapboss] 已載入：地圖王 ' + K.filter(function (x) { return x.type === 'field'; }).length + ' 隻、副本王 ' + K.filter(function (x) { return x.type === 'dungeon'; }).length + ' 隻'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-mapboss.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-bosscard.js */
/* ============================================================================
 * afk-bosscard.js — 王者卡冊（地圖王、副本王專屬的卡片收集冊；設計稿 docs/boss-card-design.md，Ping 11-11 15:58 定案）
 *
 *   收錄：afk-mapboss.js 的 79 隻王，分「野外」「地監」兩頁；卡面用每隻王的怪物圖（11-17 起；找不到才用 assets/bosscard/<代號>.png 立繪）。
 *   階級：普／銀／金／白金／鑽石。登錄規則同卡片收集冊：普 1 分、銀 10 分、金 100 分，滿 100 分＝金階；
 *         白金、鑽石直接登錄成該階。還沒到這一階就自動登錄，已經到了就以實體卡進背包。
 *   掉落（每次打倒王；乘隊伍人數，最多 ×8；不吃席琳、夢域鏡的掉落倍率）：
 *         普 5%、銀 1%、金 0.1%；白金 0.02%（只有夢域鏡，次元裂縫不算）；鑽石 0.005%（只有次元裂縫）。
 *   兌換：王之徽章 30 個 → 指定一隻打倒過的王的普卡；300 個 → 銀卡（金卡以上只能打）。
 *   完成加成（每頁取最高一檔）：
 *         野外：對頭目造成的傷害 +1／2／3／4／5%
 *         地監：受到頭目的傷害 −1／2／3／4／5%
 *         79 隻全部金卡以上：達成「王者收藏家」，對頭目造成的傷害再 +2%
 *   王者積分：登錄用掉的卡（普 1、銀 10、金 100、白金 1,000、鑽石 10,000）全部加總，跨角色共用、只增不減。
 *   進度存在 localStorage「lineage_bosscard_v1」（跨角色共用，跟著轉移碼／備份走）。
 *   經典模式沒有；外掛開關 bosscard。之後：鑽石卡以上可以兌換七階以上的魔法娃娃（還沒定案）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'bosscard', name: '王者卡冊', group: '遊戲內容', desc: '卡片收集冊多兩個分頁「王者・野外」「王者・地監」，收錄地圖王、副本王（收藏 → 怪物）。', def: true });
  if (T && T.enabled && !T.enabled('bosscard')) return;
  var MB = W.__afkMapBoss;
  if (!MB || typeof DB === 'undefined' || !DB.items) return;

  var KEY = 'lineage_bosscard_v1', BADGE = 'afk_mb_badge';
  var TIERS = [
    { t: 1, k: 'p', n: '普卡', col: 'c-card-common', img: 'assets/icons/items/普卡.png', pts: 1, rate: 0.05, price: 100 },
    { t: 2, k: 's', n: '銀卡', col: 'c-card-silver', img: 'assets/icons/items/銀卡.png', pts: 10, rate: 0.01, price: 1000 },
    { t: 3, k: 'g', n: '金卡', col: 'c-card-gold', img: 'assets/icons/items/金卡.png', pts: 100, rate: 0.001, price: 10000 },
    { t: 4, k: 'w', n: '白金卡', col: 'c-card-plat', img: 'assets/icons/items/白金卡.png', pts: 1000, rate: 0.0002, price: 100000 },
    { t: 5, k: 'd', n: '鑽石卡', col: 'c-card-diamond', img: 'assets/icons/items/鑽石卡.png', pts: 10000, rate: 0.00005, price: 1000000 }
  ];
  var TABS = [
    { k: 'field', n: '野外', stat: '對頭目造成的傷害', vals: [1, 2, 3, 4, 5], sign: '+' },
    { k: 'dungeon', n: '地監', stat: '受到頭目的傷害', vals: [1, 2, 3, 4, 5], sign: '−' }
  ];
  var EX = [{ t: 1, cost: 30 }, { t: 2, cost: 300 }];
  var LIST = MB.LIST.slice();
  var BY = {}; LIST.forEach(function (b) { BY[b.id] = b; });
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var classic = function () { var p = P(); return !!(p && (p.classicMode || p.traditionalMode)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sys = function (h) { try { logSys(h); } catch (e) {} };
  var cid = function (code, t) { return 'bcard_' + TIERS[t - 1].k + '_' + code; };

  // ── 進度（跨角色共用） ──
  var cache = null;
  var load = function () {
    if (cache) return cache;
    var d = null; try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    if (!d || typeof d !== 'object') d = {};
    d.s = d.s || {}; d.x = d.x || {}; d.k = d.k || {}; d.pts = Number(d.pts) || 0;
    return (cache = d);
  };
  var save = function () { try { localStorage.setItem(KEY, JSON.stringify(load())); } catch (e) {} };
  W.addEventListener('storage', function (e) { if (e.key === KEY) cache = null; });
  var score = function (code) { return Math.min(100, Number(load().s[code]) || 0); };
  var tierOf = function (code) { var s = score(code), x = Number(load().x[code]) || 0; var t = s >= 100 ? 3 : s >= 10 ? 2 : s >= 1 ? 1 : 0; return Math.max(t, x); };
  var tabTier = function (k) { var m = 5, any = false; LIST.forEach(function (b) { if (b.type !== k) return; any = true; m = Math.min(m, tierOf(b.id)); }); return any ? m : 0; };
  var allGold = function () { return LIST.every(function (b) { return b.type === 'nz' || tierOf(b.id) >= 3; }); };   // 「王者收藏家」只算原本的 79 隻
  var bonus = function () {
    var out = 0, inn = 0, f = tabTier('field'), d = tabTier('dungeon');
    if (f > 0) out += TABS[0].vals[f - 1]; if (d > 0) inn += TABS[1].vals[d - 1];
    if (TABS[2]) { var z = tabTier('nz'); if (z > 0) out += TABS[2].vals[z - 1]; }   // 新地區的王（afk-newzones 登錄）
    if (allGold()) out += 2;
    return { out: out / 100, inn: inn / 100 };
  };
  var BON = { out: 0, inn: 0 };
  var refresh = function () { BON = bonus(); };

  // ── 卡片道具 ──
  var css = document.createElement('style');
  css.textContent = '.c-card-plat{color:#e2e8f0;text-shadow:0 0 7px #94a3b8}.c-card-diamond{color:#67e8f9;text-shadow:0 0 8px #06b6d4}'
    + '.afk-bcw .bc-h{font-size:26px;font-weight:700;color:#fbbf24}.afk-bcw .bc-h small{font-size:15px;color:#94a3b8;font-weight:400;margin-left:10px}'
    + '.afk-bcw .bc-line{margin:8px 0;color:#e2e8f0;font-size:15px;line-height:1.7}.afk-bcw .bc-line b.ok{color:#fde68a}.afk-bcw .bc-line .dim{color:#64748b}'
    + '.afk-bcw .bc-grid{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:12px}'
    + '.afk-bcw .bc-card{position:relative;width:136px;border:1px solid #334155;border-radius:8px;background:rgba(30,41,59,.7);padding:8px;text-align:center;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px}'
    + '.afk-bcw .bc-card.t1{border-color:#a8a29e}.afk-bcw .bc-card.t2{border-color:#cbd5e1}.afk-bcw .bc-card.t3{border-color:#f59e0b;box-shadow:0 0 8px rgba(245,158,11,.4)}'
    + '.afk-bcw .bc-card.t4{border-color:#e2e8f0;box-shadow:0 0 10px rgba(226,232,240,.5)}.afk-bcw .bc-card.t5{border-color:#67e8f9;box-shadow:0 0 12px rgba(6,182,212,.6)}'
    + '.afk-bcw .bc-card.sel{outline:3px solid #fbbf24}.afk-bcw .bc-pic{background:radial-gradient(#57534e,#1c1917);border-radius:6px}.afk-bcw .bc-card img{display:block;width:100%;height:120px;object-fit:contain}'
    + '.afk-bcw .bc-pic.mob{background:none;width:64px;height:64px;margin-top:14px;display:flex;align-items:center;justify-content:center}.afk-bcw .bc-pic.mob>*{transform:scale(.68);transform-origin:center bottom}.afk-bcw .bc-pic.mob img{width:64px;height:64px;object-fit:contain}'
    + '.afk-bcw .bc-card img.sil{filter:brightness(0) opacity(.75)}.afk-bcw .bc-nm{font-size:14px;font-weight:700;color:#fff;line-height:1.3}.afk-bcw .bc-sub{font-size:11px;color:#94a3b8;line-height:1.35}.afk-bcw .bc-card .bc-bar{width:100%}'
    + '.afk-bcw .bc-tag{position:absolute;top:4px;left:4px;font-size:10px;padding:0 4px;border-radius:4px;background:rgba(0,0,0,.5);color:#cbd5e1}.afk-bcw .bc-tb{position:absolute;top:4px;right:4px;font-size:10px;padding:0 4px;border-radius:4px;background:rgba(0,0,0,.5);font-weight:700}'
    + '.afk-bcw .bc-tr{font-size:12px;margin-top:2px}.afk-bcw .bc-bar{height:4px;background:#292524;border-radius:2px;margin-top:3px;overflow:hidden}.afk-bcw .bc-bar i{display:block;height:100%;background:#f59e0b}'
    + '.afk-bcw .bc-det{margin-top:12px;padding:12px;border:1px solid #57534e;border-radius:10px;background:#1c1917;color:#e7e5e4;font-size:14px;line-height:1.7}'
    + '.afk-bcw .bc-det button{margin:6px 8px 0 0;padding:8px 14px;border-radius:6px;border:1px solid #b45309;background:#78350f;color:#fde68a;font-weight:700}.afk-bcw .bc-det button:disabled{opacity:.4}'
  css.textContent += '@media (max-width:640px){.afk-bcw .bc-card{width:31%}.afk-bcw .bc-nm{font-size:12px}.afk-bcw .bc-h{font-size:20px}}';
  document.head.appendChild(css);

  var typeN = function (b) { return b.type === 'field' ? '野外' : b.type === 'nz' ? '新地區' : '地監'; };
  var mkItems = function (b) {
    TIERS.forEach(function (x) {
      var id = cid(b.id, x.t);
      DB.items[id] = { n: b.n + ' 的' + x.n, type: 'misc', c: x.col, img: x.img, p: x.price, gachaWeight: 0, noTrade: false, bossCard: b.id, bossCardTier: x.t,
        d: '王者卡片（' + typeN(b) + '王）。這隻王在卡片收集冊的王者分頁已經登錄到這一階以上，多的卡留著收藏或賣掉；之後可以拿來兌換魔法娃娃。' };
    });
  };
  LIST.forEach(mkItems);
  // 其他外掛登錄的王（afk-newzones：新地區的 19 隻王，第三個分頁「王者・新地區」）
  var register = function (arr) {
    (arr || []).forEach(function (b) { if (!b || !b.id || BY[b.id]) return; LIST.push(b); BY[b.id] = b; mkItems(b); });
    if (!TABS.some(function (t) { return t.k === 'nz'; })) TABS.push({ k: 'nz', n: '新地區', stat: '對頭目造成的傷害', vals: [1, 2, 3, 4, 5], sign: '+' });
    refresh();
  };

  // ── 取得卡片（自動登錄或進背包） ──
  var acquire = function (code, t, n, why) {
    n = Math.max(1, n || 1); var b = BY[code], x = TIERS[t - 1], d = load(); if (!b || !x) return;
    var used = 0;
    if (t <= 3) {
      while (used < n && score(code) < 100) { d.s[code] = Math.min(100, score(code) + x.pts); used++; }
    } else if ((Number(d.x[code]) || 0) < t) { d.x[code] = t; used = 1; }
    if (used) {
      d.pts += used * x.pts; save(); refresh();
      sys('<span class="' + x.col + ' font-bold">🎴 卡片收集冊（王者）登錄了「' + esc(b.n) + '」（' + x.n + (used > 1 ? ' ×' + used : '') + '）！</span>' + (why ? '<span class="text-slate-400">（' + why + '）</span>' : ''));
      try { if (typeof calcStats === 'function') calcStats(); } catch (e) {}
    }
    if (n > used) { try { gainItem(cid(code, t), n - used, true, true); } catch (e) {} sys('<span class="' + x.col + '">得到 ' + esc(b.n) + ' 的' + x.n + ' ×' + (n - used) + '</span>'); }
    if (isOpen()) render();
  };

  // ── 打倒王時 ──
  var rnd = function () { return Math.random(); };
  var dreamOn = function () { try { return !!(W.__afkDreamHell && W.__afkDreamHell.on && W.__afkDreamHell.on()); } catch (e) { return false; } };
  var riftOn = function () { try { return !!(typeof W.__afkDimRiftOn === 'function' && W.__afkDimRiftOn()); } catch (e) { return false; } };
  var partyN = function () { var p = P(); var n = 1 + ((p && p.allies) || []).filter(function (a) { return a && a.enSeed && !a._downed; }).length; return Math.min(8, n); };
  W.__afkBossCardKill = function (b, m, kills, sample, report) {
    if (!b || classic()) return;
    if (m?._twisted && m._twistedBossCardPaid) return;
    if (m?._twisted) m._twistedBossCardPaid = true;
    var d = load(); if (!d.k[b.id]) { d.k[b.id] = 1; save(); }
    var mult = m?._twisted ? 1 : partyN(), rift = riftOn() || !!(m && m._dimRift), dream = dreamOn() && !rift;
    var remaining = kills == null ? 1 : kills;
    for (var i = TIERS.length - 1; i >= 0 && remaining > 0; i--) {
      var x = TIERS[i];
      if (x.t === 4 && !dream) continue;
      if (x.t === 5 && !rift) continue;
      var count = sample ? sample(remaining,x.rate*mult) : Number(rnd() < x.rate*mult);
      if (!count) continue;
      acquire(b.id, x.t, count, '打倒掉落');
      if (report) report(cid(b.id,x.t),count);
      remaining -= count;
    }
    if (isOpen()) render();
  };

  // ── 戰鬥加成 ──
  var hookOut = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.__afkBossCard) return;
    var o = C.damage;
    C.damage = function (actor, target, amount) {
      var r = o.apply(this, arguments);
      try { if (r > 0 && BON.out > 0 && target && target.boss && actor && actor.cls && !classic()) r = Math.max(1, Math.floor(r * (1 + BON.out))); } catch (e) {}
      return r;
    };
    C.__afkBossCard = true;
  };
  hookOut(); W.addEventListener('load', hookOut);
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob) { return (mob && mob.boss && BON.inn > 0 && !classic()) ? 1 - BON.inn : 1; });

  // ── 兌換 ──
  var badges = function () { try { var p = P(); return (p.inv || []).reduce(function (s, it) { return s + (it && it.id === BADGE ? (Number(it.cnt) || 1) : 0); }, 0); } catch (e) { return 0; } };
  var spendBadges = function (n) {
    var p = P(); if (!p || badges() < n) return false;
    var left = n;
    for (var i = 0; i < p.inv.length && left > 0; i++) {
      var it = p.inv[i]; if (!it || it.id !== BADGE) continue;
      var c = Number(it.cnt) || 1, use = Math.min(c, left); left -= use;
      if (c - use > 0) it.cnt = c - use; else { p.inv.splice(i, 1); i--; }
    }
    return left === 0;
  };
  var exchange = function (code, t) {
    var b = BY[code], e = EX.filter(function (x) { return x.t === t; })[0];
    if (!b || !e || classic()) return;
    if (!load().k[code]) { sys('<span class="text-red-300">還沒打倒過「' + esc(b.n) + '」，不能兌換牠的卡。</span>'); return; }
    if (!spendBadges(e.cost)) { sys('<span class="text-red-300">王之徽章不夠（要 ' + e.cost + ' 個）。</span>'); return; }
    acquire(code, t, 1, '王之徽章 ×' + e.cost + ' 兌換');
    try { if (typeof saveGame === 'function') saveGame(); if (typeof renderTabs === 'function') renderTabs(true); } catch (x) {}
    render();
  };

  // ── 介面：放在「收藏 → 怪物」卡片收集冊裡，多兩個分頁「王者・野外」「王者・地監」（Ping 11-11 16:15） ──
  var ui = { sel: null };
  var curTab = function () { try { var r = String((0, eval)('_cardBookRegion') || ''); if (r.indexOf('boss_') !== 0) return null; r = r.slice(5); return TABS.some(function (t) { return t.k === r; }) ? r : null; } catch (e) { return null; } };
  var isOpen = function () { var el = document.getElementById('card-book'); return !!(el && !el.classList.contains('hidden') && curTab()); };
  // 11-17（Ping）：卡面改成跟其他卡冊一樣用怪物本身的圖（動畫第一張），不用立繪；找不到圖才退回立繪
  var mobPic = function (b, seen) {
    var portrait = b.card || ('assets/bosscard/' + b.id + '.png');
    try {
      var mob = (typeof DB !== 'undefined' && DB.mobs[b.mobId]) || {};
      var mi = typeof mobStillImg === 'function' ? mobStillImg(b.n, mob.img, false) : { src: mob.img || portrait, fb: [] };
      mi = { src: mi.src, fb: (mi.fb || []).concat([portrait]) };
      if (typeof _codexMobThumbHtml === 'function') return _codexMobThumbHtml(b.n, mi, seen ? '' : ' sil');
      return '<img src="' + mi.src + '" alt=""' + (seen ? '' : ' class="sil"') + '>';
    } catch (e) { return '<img src="' + portrait + '" alt=""' + (seen ? '' : ' class="sil"') + '>'; }
  };
  var ELE = { earth: '地', fire: '火', water: '水', wind: '風' };
  var BMC = {};
  var bossMob = function (b) {   // 新地區的王沒有 mobId → 用名字找（找一次記住）
    if (typeof DB === 'undefined' || !DB.mobs) return {};
    if (b.mobId && DB.mobs[b.mobId]) return DB.mobs[b.mobId];
    if (!(b.n in BMC)) { BMC[b.n] = null; for (var k in DB.mobs) if (DB.mobs[k] && DB.mobs[k].n === b.n) { BMC[b.n] = k; break; } }
    return (BMC[b.n] && DB.mobs[BMC[b.n]]) || {};
  };
  var subInfo = function (b, t) {   // 跟一般卡冊一樣（11-20 Ping）：銅卡起 Lv；銀卡起 HP・屬性（＋種族）；金卡起 AC・MR、出沒
    if (t < 1) return '';
    var mob = bossMob(b), q = function (v) { return v != null ? esc(String(v)) : '?'; };
    var s = '<div class="bc-sub bc-lv">Lv ' + q(mob.lv) + '</div>';
    if (t < 2) return s;
    s += '<div class="bc-sub">HP ' + (mob.hp != null ? esc(Number(mob.hp).toLocaleString()) : '?') + '・屬性 ' + (ELE[b.e] || '無') + '</div>' + (b.race ? '<div class="bc-sub">種族 ' + esc(b.race) + '</div>' : '');
    if (t >= 3) {
      s += '<div class="bc-sub">AC ' + q(mob.ac) + '・MR ' + q(mob.mr) + '</div>';
      var ms = (b.maps || []).map(mapName).slice(0, 3).join('、'); if (ms) s += '<div class="bc-sub">出沒：' + esc(ms) + '</div>';
    }
    return s;
  };
  var mapName = function (k) { try { return (typeof _cardMapName === 'function' && _cardMapName(k)) || k; } catch (e) { return k; } };
  var bodyHtml = function (tk) {
    var tab = TABS.filter(function (t) { return t.k === tk; })[0], list = LIST.filter(function (b) { return b.type === tk; });
    var cnt = [0, 0, 0, 0, 0]; list.forEach(function (b) { var t = tierOf(b.id); for (var i = 0; i < t; i++) cnt[i]++; });
    var tt = tabTier(tk), d = load();
    var h = '<div class="afk-bcw"><div class="bc-h">王者・' + tab.n + '<small>收集 ' + TIERS.map(function (x, i) { return x.n.replace('卡', '') + cnt[i]; }).join(' / ') + '　共 ' + list.length + ' 種</small></div>';
    h += '<div class="bc-line">完成加成（取最高）：' + TIERS.map(function (x, i) { var ok = tt >= x.t; return '<b class="' + (ok ? 'ok' : 'dim') + '">全' + x.n + ' ' + tab.stat + ' ' + tab.sign + tab.vals[i] + '%' + (ok ? ' ✓' : '') + '</b>'; }).join(' / ') + '</div>';
    h += '<div class="bc-line">79 隻王全部金卡以上：<b class="' + (allGold() ? 'ok' : 'dim') + '">達成「王者收藏家」：對頭目造成的傷害再 +2%' + (allGold() ? ' ✓' : '') + '</b></div>';
    h += '<div class="bc-line">王者積分 <b class="ok">' + d.pts.toLocaleString() + '</b>　·　王之徽章 <b class="ok">' + badges() + '</b> 個（30 個換普卡、300 個換銀卡，只能換打倒過的王；點卡片兌換）</div>';
    h += '<div class="bc-grid">';
    list.forEach(function (b) {
      var t = tierOf(b.id), s = score(b.id), seen = t > 0 || !!d.k[b.id], x = TIERS[t - 1];
      h += '<div class="bc-card t' + t + (ui.sel === b.id ? ' sel' : '') + '" data-bc="' + b.id + '"><span class="bc-tag">' + typeN(b) + '</span>'
        + (x ? '<span class="bc-tb ' + x.col + '">' + x.n + '</span>' : '')
        + '<div class="bc-pic mob">' + mobPic(b, seen) + '</div>'
        + '<div class="bc-nm">' + (seen ? esc(b.n) : '？？？') + '</div>'
        + subInfo(b, t)
        + '<div class="bc-tr ' + (x ? x.col : 'text-slate-500') + '">' + (x ? x.n : (d.k[b.id] ? '已打倒、未登錄' : '未遇見')) + '</div>'
        + (t < 3 ? '<div class="bc-bar"><i style="width:' + s + '%"></i></div>' : '') + '</div>';
    });
    h += '</div>';
    var sb = ui.sel && BY[ui.sel];
    if (sb && sb.type === tk) {
      var st = tierOf(sb.id), killed = !!d.k[sb.id];
      h += '<div class="bc-det"><b style="color:#fbbf24;font-size:16px">' + esc(sb.n) + '</b>　' + (st ? '<span class="' + TIERS[st - 1].col + '">' + TIERS[st - 1].n + '</span>' : '未登錄') + '　積分 ' + score(sb.id) + '/100'
        + '<br>出沒：' + (sb.where ? esc(sb.where) : sb.maps.map(mapName).map(esc).join('、') + (sb.type === 'field' ? '（在那張地圖打倒一般怪會遇到）' : '（在那一層打倒一般怪會遇到）'))
        + (killed ? '' : '<br><span style="color:#fca5a5">還沒打倒過這隻王，打倒一次後才能用王之徽章兌換。</span>')
        + '<br>' + EX.map(function (e) { var x = TIERS[e.t - 1]; return '<button type="button" data-ex="' + e.t + '"' + (killed && badges() >= e.cost ? '' : ' disabled') + '>王之徽章 ×' + e.cost + ' → ' + x.n + '</button>'; }).join('')
        + '</div>';
    }
    return h + '</div>';
  };
  var render = function () { try { if (typeof renderCardBook === 'function') renderCardBook(); } catch (e) {} };
  var paint = function () {
    var tabHost = document.getElementById('card-book-tabs'), host = document.getElementById('card-book-body'); if (!tabHost || !host || classic()) return;
    var cur = curTab();
    TABS.forEach(function (t) {
      var tt = tabTier(t.k), on = cur === t.k;
      tabHost.insertAdjacentHTML('beforeend', '<button onclick="cardBookTab(\'boss_' + t.k + '\')" class="btn px-3 py-1.5 text-sm font-bold whitespace-nowrap ' + (on ? 'bg-amber-800 border-amber-500 text-amber-100' : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700') + '">👑 王者・' + t.n + (tt > 0 ? '<span class="' + TIERS[tt - 1].col + '"> ●</span>' : '') + '</button>');
    });
    if (cur) { cache = null; refresh(); host.innerHTML = bodyHtml(cur); }
  };
  if (typeof W.renderCardBook === 'function') {
    var oRCB = W.renderCardBook;
    W.renderCardBook = function () { var r = oRCB.apply(this, arguments); try { paint(); } catch (e) { console.warn('[AFK-bosscard]', e); } return r; };
    try { (0, eval)('renderCardBook = window.renderCardBook'); } catch (e) {}
  }
  document.addEventListener('click', function (e) {
    var host = document.getElementById('card-book-body'); if (!host || !curTab() || !host.contains(e.target)) return;
    var t = e.target;
    var ex = t.closest && t.closest('[data-ex]'); if (ex) { exchange(ui.sel, Number(ex.getAttribute('data-ex'))); return; }
    var c = t.closest && t.closest('[data-bc]'); if (c) { ui.sel = c.getAttribute('data-bc'); render(); var det = host.querySelector('.bc-det'); if (det && det.scrollIntoView) det.scrollIntoView({ block: 'nearest' }); }
  });
  var open = function () { try { (0, eval)("_cardBookRegion = 'boss_field'"); if (typeof openCardBook === 'function') openCardBook(); } catch (e) {} };
  var close = function () { try { if (typeof closeCardBook === 'function') closeCardBook(); } catch (e) {} };

  refresh();
  W.__afkBossCard = { register: register, TIERS: TIERS, TABS: TABS, EX: EX, LIST: LIST, open: open, close: close, acquire: acquire, exchange: exchange, tierOf: tierOf, score: score, tabTier: tabTier, bonus: function () { return BON; }, load: load, cid: cid };
})();

}catch(e){try{console.error("[pack] afk-bosscard.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
