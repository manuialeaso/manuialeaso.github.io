var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-matwh.js — 副本材料從倉庫補足（玩家 2026-11-03；外掛開關 matwh，預設開；經典模式不套用）
 *
 *   進副本要交的材料，背包不夠時直接從倉庫拿（只拿差的那幾個，倉庫上鎖的不拿）。顯示的持有數＝背包＋倉庫。
 *   套用的地方：
 *     ‧星途遠征（席琳結晶、夢艷結晶；afk-starroad 呼叫 __afkMatWh）
 *     ‧時空裂痕（龜裂之核 1）、暗夢星迴（龜裂之核 1,000；afk-dreamstar、afk-fix1101 連續挑戰）
 *     ‧黑暗妖精聖地／受詛咒的聖地（死亡騎士之書）、崩壞的長老會議廳（吉爾塔斯的封印）：進場與頭目再臨
 *     ‧需鑰匙的地圖（四軍王之室、底比斯／提卡爾祭壇）：選單進場、「出發」、擊敗後再臨
 *   頭目再臨（打完要再交一個才復活）背包沒有時，一次從倉庫補最多 10 個，免得每打一隻就存一次檔。
 *   寫入照核心倉庫的交易流程：先存角色、再存倉庫，任一步失敗就還原（whTxnSnapshot／whTxnCommit）。
 *   數量讀取：倉庫只讀不改時直接解 _lzGet(whKey())（同 afk-bracelet 的 weaveOwned），1.5 秒快取。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(13316);try{
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'matwh', name: '副本材料從倉庫補足', group: '遊戲玩法', seal: true,
    desc: '進副本要交的材料（星途遠征、時空裂痕、暗夢星迴、聖地、軍王之室與祭壇的鑰匙）背包不夠時，直接從倉庫補足' });
  var P = function () {var __pi=__P.e(13289);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var on = function () {var __pi=__P.e(13290);try{ var p = P(); return !!(p && !p.classicMode && (!T || T.enabled('matwh'))); }finally{__P.x(__pi)}};
  var n1 = function (it) {var __pi=__P.e(13291);try{ return Math.max(1, Math.floor(Number(it && it.cnt) || 1)); }finally{__P.x(__pi)}};
  var nm = function (id) {var __pi=__P.e(13292);try{ return (DB.items[id] && DB.items[id].n) || id; }finally{__P.x(__pi)}};
  var sys = function (h) {var __pi=__P.e(13293);try{ try { if (typeof logSys === 'function' && !(typeof state !== 'undefined' && state && state.ff)) logSys(h); } catch (e) {} }finally{__P.x(__pi)}};

  var bag = function (id) {var __pi=__P.e(13295);try{ var p = P(); return p ? (p.inv || []).reduce(function (a, i) {var __pi=__P.e(13294);try{ return a + (i && i.id === id && !i.lock ? n1(i) : 0); }finally{__P.x(__pi)}}, 0) : 0; }finally{__P.x(__pi)}};
  var cache = { at: 0, key: null, m: null };
  var whMap = function () {var __pi=__P.e(13297);try{
    if (!on() || typeof _lzGet !== 'function' || typeof whKey !== 'function') return {};
    var k = whKey(), now = Date.now();
    if (cache.m && cache.key === k && now - cache.at < 1500) return cache.m;
    var m = {};
    try {
      var s = _lzGet(k);
      if (s) {
        var tombs = {}; try { tombs = typeof _whTombsRead === 'function' ? _whTombsRead() : {}; } catch (e) {}
        (JSON.parse(s).items || []).forEach(function (i) {var __pi=__P.e(13296);try{ if (i && i.id && !i.lock && !(i.uid != null && tombs[i.uid])) m[i.id] = (m[i.id] || 0) + n1(i); }finally{__P.x(__pi)}});
      }
    } catch (e) { m = {}; }
    cache = { at: now, key: k, m: m };
    return m;
  }finally{__P.x(__pi)}};
  var wh = function (id) { return whMap()[id] || 0; };
  var total = function (id) { return bag(id) + wh(id); };
  var flush = function () { cache.m = null; };

  // 讓背包至少有 need 個（從倉庫拿差額；extra＝倉庫夠的話多拿幾個，最多拿到 need＋extra）
  var pull = function (id, need, extra) {var __pi=__P.e(13299);try{
    var p = P(); if (!p || !id) return false;
    var have = bag(id); if (have >= need) return true;
    if (!on() || typeof loadWarehouse !== 'function' || typeof whTxnCommit !== 'function' || typeof whTxnSnapshot !== 'function') return false;
    var w = loadWarehouse(); if (!w || !Array.isArray(w.items)) return false;
    var avail = w.items.reduce(function (a, i) {var __pi=__P.e(13298);try{ return a + (i && i.id === id && !i.lock ? n1(i) : 0); }finally{__P.x(__pi)}}, 0);
    var want = need - have; if (avail < want) return false;
    var n = Math.min(avail, want + Math.max(0, Math.floor(extra || 0)));
    var snap = whTxnSnapshot(), left = n;
    for (var j = w.items.length - 1; j >= 0 && left > 0; j--) {
      var it = w.items[j]; if (!it || it.id !== id || it.lock) continue;
      var c = n1(it), u = Math.min(c, left); left -= u;
      if (c - u <= 0) w.items.splice(j, 1); else it.cnt = c - u;
    }
    try { gainItem(id, n, true, true); } catch (e) { if (typeof whTxnRestore === 'function') whTxnRestore(snap); return false; }
    if (bag(id) < have + n) { if (typeof whTxnRestore === 'function') whTxnRestore(snap); return false; }   // 背包放不下
    var ok = false; try { ok = whTxnCommit(w, snap); } catch (e) { ok = false; }
    flush();
    if (!ok) return false;
    sys('<span class="text-cyan-300">從倉庫取出 ' + nm(id) + ' ×' + n.toLocaleString() + '。</span>');
    try { if (typeof renderTabs === 'function' && !(state && state.ff)) renderTabs(true); } catch (e) {}
    return true;
  }finally{__P.x(__pi)}};
  var txt = function (id) {var __pi=__P.e(13300);try{ var b = bag(id), w = wh(id); return w > 0 ? (b + w).toLocaleString() + '（背包 ' + b.toLocaleString() + '＋倉庫 ' + w.toLocaleString() + '）' : b.toLocaleString(); }finally{__P.x(__pi)}};
  W.__afkMatWh = { on: on, bag: bag, wh: wh, total: total, pull: pull, txt: txt, flush: flush };
  if (typeof W.saveWarehouse === 'function') {
    var oSave = W.saveWarehouse;
    W.saveWarehouse = function () {var __pi=__P.e(13301);try{ flush(); return oSave.apply(this, arguments); }finally{__P.x(__pi)}};
  }

  var wrap = function (name, fn) {var __pi=__P.e(13303);try{
    var o = W[name]; if (typeof o !== 'function') { console.warn('[AFK-matwh] 找不到 ' + name); return; }
    W[name] = function () {var __pi=__P.e(13302);try{ try { if (on()) fn.apply(this, arguments); } catch (e) { console.warn('[AFK-matwh] ' + name, e); } return o.apply(this, arguments); }finally{__P.x(__pi)}};
    try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  }finally{__P.x(__pi)}};
  var CORE = 'mat_crack_core';
  // ── 時空裂痕 ──
  wrap('enterRift', function () {var __pi=__P.e(13304);try{ var p = P(); if (p.riftRewardMs == null && !(state && state.riftRun)) pull(CORE, 1); }finally{__P.x(__pi)}});
  if (typeof W.renderRiftEntrance === 'function') {
    var oEnt = W.renderRiftEntrance;
    W.renderRiftEntrance = function (container) {var __pi=__P.e(13306);try{
      var r = oEnt.apply(this, arguments);
      try {
        if (on() && container && wh(CORE) > 0) {
          container.querySelectorAll('div.text-xs').forEach(function (d) {var __pi=__P.e(13305);try{ if (/目前持有 \d+/.test(d.innerHTML)) d.innerHTML = d.innerHTML.replace(/目前持有 [\d,]+/, '目前持有 ' + txt(CORE)); }finally{__P.x(__pi)}});
        }
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
  }
  // ── 聖地／長老會議廳 ──
  wrap('sanctuaryEnter', function (mapKey, costId) { if (costId) pull(costId, 1); });
  if (typeof W._sanctItemCount === 'function') {
    var oSc = W._sanctItemCount;
    W._sanctItemCount = function (id) {var __pi=__P.e(13307);try{ var r = oSc.apply(this, arguments); try { if (on() && (id === 'item_dk_book' || id === 'item_giltas_seal')) r += wh(id); } catch (e) {} return r; }finally{__P.x(__pi)}};
    try { (0, eval)('_sanctItemCount = window._sanctItemCount'); } catch (e) {}
  }
  wrap('sanctBossRespawnCharge', function () {var __pi=__P.e(13308);try{
    var cost = null; try { cost = SANCT_RESPAWN_COST[mapState.current]; } catch (e) {}
    if (cost) pull(cost, 1, 9);
  }finally{__P.x(__pi)}});
  // ── 需鑰匙的地圖 ──
  var needKeyOf = function (v) {var __pi=__P.e(13309);try{
    try { for (var c in MAP_CATEGORIES) { var e = (MAP_CATEGORIES[c] || []).find(function (m) { return m.v === v; }); if (e) return e.needKey || null; } } catch (e) {}
    return null;
  }finally{__P.x(__pi)}};
  var kingKey = function (v) {var __pi=__P.e(13310);try{ try { var kr = KING_ROOMS[v]; return kr ? (kr.key || 'item_king_key') : null; } catch (e) { return null; } }finally{__P.x(__pi)}};
  wrap('changeMap', function (force) {var __pi=__P.e(13311);try{
    if (force) return;
    var el = document.getElementById('map-select'), tgt = el && el.value;
    if (!tgt || tgt === mapState.current) return;
    var k = needKeyOf(tgt); if (k) pull(k, 1);
  }finally{__P.x(__pi)}});
  wrap('departToLastBattle', function () {var __pi=__P.e(13312);try{ var p = P(), k = kingKey(p.lastBattleMap); if (k) pull(k, 1); }finally{__P.x(__pi)}});
  wrap('settleDeadMobs', function () {var __pi=__P.e(13313);try{ if (state && state._kbVictory) { var k = kingKey(mapState.current); if (k) pull(k, 1, 9); } }finally{__P.x(__pi)}});
  wrap('kbRoomRespawn', function () {var __pi=__P.e(13314);try{ var k = kingKey(mapState.current); if (k) pull(k, 1, 9); }finally{__P.x(__pi)}});
  if (typeof W.mapOptDisabled === 'function') {
    var oDis = W.mapOptDisabled;
    W.mapOptDisabled = function (m) {var __pi=__P.e(13315);try{
      try { if (m && m.needKey && on() && bag(m.needKey) < 1 && wh(m.needKey) > 0) return oDis.call(this, Object.assign({}, m, { needKey: null })); } catch (e) {}
      return oDis.apply(this, arguments);
    }finally{__P.x(__pi)}};
    try { (0, eval)('mapOptDisabled = window.mapOptDisabled'); } catch (e) {}
  }
}finally{__P.x(__pi)}})();
