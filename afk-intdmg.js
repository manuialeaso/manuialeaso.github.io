var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-intdmg.js — 傷害與 HP 一律整數（玩家 2026-11-04：席琳恩賜頭目身上飄出「0.599999999996275」「3.200000000023523」；外掛開關 intdmg，預設開）
 *
 *   真正的原因修在源頭：
 *     ‧afk-procfx 的 dealt／taken 掛點：刻印（造成的傷害 +N%、血咒、蝕刻 ×1.5、尤之怒）、密奧之卡、聖紋都直接把傷害乘上百分比，
 *       結果沒取整數就扣到怪物（和你）身上 → 怪物 HP 帶小數，飄字用「上一幀 HP − 這一幀 HP」算傷害，就跑出 0.599999999996275。
 *     ‧afk-card-combat：封印減半的變身卡首擊倍率是 ×7.5、持續傷害補差額也可能帶小數。
 *   這支是最後一道保險（以後新加的倍率忘了取整數也不會再出現小數）：
 *     一、卡冊結算 AFK_CARD_COMBAT.damage 包最外層：回傳取整數；NaN／Infinity 當 0。
 *     二、每一刻結束：怪物、你、傭兵、寵物、召喚物、城堡護衛的 HP 有小數就進位（差不到 1 點；活著的不會因此變 0）；
 *         NaN／Infinity 換回上一次的整數值。怪物在畫面飄字前也再整理一次（飄字取樣在 tick 之後）。
 *     三、能力重算（你與傭兵）結束時 HP／MP 上限取整數（核心的 CON 成長每級帶小數，例如 14384.9375，畫面本來就只顯示整數）。
 *     四、傷害飄字：顯示前取整數；不是有限正數就不顯示。
 *   要排在所有會包 AFK_CARD_COMBAT.damage、tick、recomputeStats 的外掛之後（外掛層最後一支）。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(16740);try{
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'intdmg', name: '傷害與 HP 取整數', group: '系統與其他',
    desc: '傷害、HP 一律整數，不再出現帶小數的傷害數字' });
  var on = function () { return !T || T.enabled('intdmg'); };
  var P = function () {var __pi=__P.e(16721);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};

  // 傷害：有限正數取整數，其他（0、負的、NaN、Infinity）當 0
  var whole = function (v) {var __pi=__P.e(16722);try{ v = Number(v); if (!isFinite(v) || !(v > 0)) return 0; return Math.floor(v); }finally{__P.x(__pi)}};
  // HP：小數進位（浮點誤差 1e-6 內四捨五入）；NaN／Infinity 換回上一次的整數值
  var last = new WeakMap();
  var fixHp = function (o, key) {var __pi=__P.e(16723);try{
    if (!o || typeof o !== 'object') return;
    var v = o[key]; if (typeof v !== 'number') return;
    var g = last.get(o);
    if (!isFinite(v)) {
      var b = g && g[key];
      o[key] = (typeof b === 'number' && isFinite(b)) ? b : 0;
      try { console.warn('[AFK-intdmg] ' + key + ' 不是有限數字（' + v + '），已還原為 ' + o[key]); } catch (e) {}
      return;
    }
    if (v !== Math.floor(v)) { var r = Math.round(v); v = Math.abs(v - r) < 1e-6 ? r : (v > 0 ? Math.ceil(v) : Math.floor(v)); o[key] = v; }
    if (!g) { g = {}; last.set(o, g); }
    g[key] = v;
  }finally{__P.x(__pi)}};
  W.__afkFixHp = fixHp;
  var fixMobs = function () {var __pi=__P.e(16724);try{ var ms = (typeof mapState !== 'undefined' && mapState && mapState.mobs) || []; for (var i = 0; i < ms.length; i++) { var m = ms[i]; if (m) { fixHp(m, 'curHp'); fixHp(m, 'hp'); } } }finally{__P.x(__pi)}};
  var each = function (list, key) {var __pi=__P.e(16725);try{ if (list && list.length) for (var i = 0; i < list.length; i++) fixHp(list[i], key); }finally{__P.x(__pi)}};
  var n = 0;
  var sweep = function () {var __pi=__P.e(16726);try{
    fixMobs();
    var p = P(); if (!p) return;
    fixHp(p, 'hp');
    each(p.allies, 'curHp');
    each(p.summonsV2, 'hp');
    each(p.guardsV2, 'hp');
    if ((++n % 10) === 0 && typeof W.petsOutList === 'function') { try { each(W.petsOutList(), 'hp'); } catch (e) {} }
  }finally{__P.x(__pi)}};
  W.__afkIntSweep = sweep;

  // ── 一、卡冊結算最外層 ──
  //   2026-11-04 修（玩家「謀反者副本 會有王卡住」）：原本每一刻檢查「最外層不是我就再包一層」，afk-goddess3 也每一刻做同樣的事
  //   → 兩支輪流各包一層、每一刻多兩層，打一兩分鐘就「Maximum call stack size exceeded」，之後每一下卡冊結算都丟例外、王打不動。
  //   改成存取子：之後任何外掛把 C.damage 換成新函式，寫入當下就自動包上取整數這一層（新函式身上的旗標如 __g3 一併複製到外層，
  //   各外掛「最外層沒有我的旗標就再包」的檢查才會停手）；寫回本來就是我包過的函式（暫時換掉再還原）不再多包。
  var mkInt = function (o) {var __pi=__P.e(16728);try{
    if (typeof o !== 'function' || o.__afkInt) return o;
    var f = function () {var __pi=__P.e(16727);try{ var v = o.apply(this, arguments); return on() ? whole(v) : v; }finally{__P.x(__pi)}};
    try { Object.keys(o).forEach(function (k) { f[k] = o[k]; }); } catch (e) {}
    f.__afkInt = true;
    return f;
  }finally{__P.x(__pi)}};
  var wrapDamage = function () {var __pi=__P.e(16729);try{
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function') return;
    var d = Object.getOwnPropertyDescriptor(C, 'damage');
    if (d && d.get && d.get.__afkInt) return;
    var cur = mkInt(C.damage);
    var get = function () { return cur; }; get.__afkInt = true;
    try { Object.defineProperty(C, 'damage', { configurable: true, enumerable: true, get: get, set: function (v) { cur = mkInt(v); } }); }
    catch (e) { try { if (!C.damage.__afkInt) C.damage = cur; } catch (e2) {} }
  }finally{__P.x(__pi)}};

  // ── 二、每一刻結束 ──
  var wrapTick = function () {var __pi=__P.e(16731);try{
    if (typeof W.tick !== 'function' || W.tick.__afkInt) return;
    var o = W.tick;
    var f = function () {var __pi=__P.e(16730);try{ var r = o.apply(this, arguments); try { if (on()) { wrapDamage(); sweep(); } } catch (e) {} return r; }finally{__P.x(__pi)}};
    f.__afkInt = true; W.tick = f;
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }finally{__P.x(__pi)}};

  // ── 三、能力重算後 HP／MP 上限取整數（傭兵重算時全域 player 暫時是那個傭兵）──
  var FLAT = ['meleeDmg', 'meleeHit', 'rangedDmg', 'rangedHit', 'magicDmg', 'magicHit', 'extraDmg', 'extraHit', 'extraMp', 'dmgBonus', 'hit', 'dr', 'mr', 'hpR', 'mpR', 'str', 'dex', 'con', 'int', 'wis', 'cha'];
  var wrapRecompute = function () {var __pi=__P.e(16734);try{
    if (typeof W.recomputeStats !== 'function' || W.recomputeStats.__afkInt) return;
    var o = W.recomputeStats;
    var f = function () {var __pi=__P.e(16733);try{
      var r = o.apply(this, arguments);
      try {
        var p = (typeof player !== 'undefined') ? player : null;
        if (on() && p && typeof p === 'object') {
          if (typeof p.mhp === 'number' && isFinite(p.mhp)) p.mhp = Math.max(1, Math.floor(p.mhp));
          if (typeof p.mmp === 'number' && isFinite(p.mmp)) p.mmp = Math.max(0, Math.floor(p.mmp));
          if (typeof p.hp === 'number' && p.hp > p.mhp) p.hp = p.mhp;
          if (typeof p.mp === 'number' && p.mp > p.mmp) p.mp = p.mmp;
          if (typeof p.curHp === 'number' && p.curHp > p.mhp) p.curHp = p.mhp;
          // Ping 11-12 21:49：面板的固定數值（傷害、命中、減免…）被百分比倍率乘出小數 → 一律四捨五入成整數
          var dd = p.d; if (dd && typeof dd === 'object') FLAT.forEach(function (k) {var __pi=__P.e(16732);try{ var v = dd[k]; if (typeof v === 'number' && isFinite(v) && v !== Math.round(v)) dd[k] = Math.round(v); }finally{__P.x(__pi)}});
        }
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
    f.__afkInt = true; W.recomputeStats = f;
    try { (0, eval)('recomputeStats = window.recomputeStats'); } catch (e) {}
  }finally{__P.x(__pi)}};

  // ── 四、傷害飄字 ──
  var wrapVfx = function () {var __pi=__P.e(16737);try{
    if (typeof W._vfxQueueDmg === 'function' && !W._vfxQueueDmg.__afkInt) {
      var oq = W._vfxQueueDmg;
      var fq = function (m) {var __pi=__P.e(16735);try{ try { if (on() && m) { fixHp(m, 'curHp'); fixHp(m, '_vfxHp'); } } catch (e) {} return oq.apply(this, arguments); }finally{__P.x(__pi)}};
      fq.__afkInt = true; W._vfxQueueDmg = fq;
      try { (0, eval)('_vfxQueueDmg = window._vfxQueueDmg'); } catch (e) {}
    }
    if (typeof W._vfxNumber === 'function' && !W._vfxNumber.__afkInt) {
      var on2 = W._vfxNumber;
      var fn = function (x, y, dmg) {var __pi=__P.e(16736);try{
        if (on() && typeof dmg === 'number') { dmg = whole(dmg); if (!dmg) return; arguments[2] = dmg; }
        return on2.apply(this, arguments);
      }finally{__P.x(__pi)}};
      fn.__afkInt = true; W._vfxNumber = fn;
      try { (0, eval)('_vfxNumber = window._vfxNumber'); } catch (e) {}
    }
  }finally{__P.x(__pi)}};

  var install = function () {var __pi=__P.e(16738);try{ wrapDamage(); wrapTick(); wrapRecompute(); wrapVfx(); }finally{__P.x(__pi)}};
  install();
  // 其他外掛有些在 load 才包：load 之後再確認一次自己還在最外層（不在就再包一層，取整數兩次也一樣）
  W.addEventListener('load', function () {var __pi=__P.e(16739);try{ setTimeout(function () { install(); }, 0); }finally{__P.x(__pi)}});
}finally{__P.x(__pi)}})();
