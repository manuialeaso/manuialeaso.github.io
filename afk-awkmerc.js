var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-awkmerc.js — 覺醒職業當傭兵：核心的職業判斷一律當成原職業（Ping 11-18 20:02「製作完整版 每個職業都開放」）
 *
 *   原本核心不認得覺醒職業：傭兵只會普攻、數值照法師那一段算、各職業精通（巨斧、劍術、雙刀…）都吃不到。
 *   這裡在核心處理傭兵的期間（傭兵的每一拍、出手、施法、維持增益、被打、數值重算）把傭兵的 cls 暫時換成原職業，結束後換回來：
 *     雷神→法師、狂戰士→戰士、神聖劍士→騎士、暗黑騎士→黑暗妖精、魔劍士→龍騎士。
 *   存檔、名單、介面上看到的還是覺醒職業。覺醒職業自己的技能目前只有你本人有（傭兵沒有對應的掛點）。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(17516);try{
  var W = window;
  var CLS = function () {var __pi=__P.e(17496);try{ var A = W.__afkAwaken; return (A && A.CLS) || null; }finally{__P.x(__pi)}};
  var baseOf = function (c) {var __pi=__P.e(17497);try{ var M = CLS(); return M && M[c] && M[c].base ? M[c].base : null; }finally{__P.x(__pi)}};
  var P = function () {var __pi=__P.e(17498);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var isAlly = function (a) {var __pi=__P.e(17499);try{ var p = W.__afkAwkLeader || P(); return !!(a && p && a !== p && (p.allies || []).indexOf(a) >= 0); }finally{__P.x(__pi)}};
  var swap = function (a) {var __pi=__P.e(17500);try{ if (!a || a._awkSw) return false; var b = baseOf(a.cls); if (!b) return false; a._awkSw = a.cls; a.cls = b; return true; }finally{__P.x(__pi)}};
  var back = function (a) {var __pi=__P.e(17501);try{ if (a && a._awkSw) { a.cls = a._awkSw; delete a._awkSw; } }finally{__P.x(__pi)}};
  var leader = function () {var __pi=__P.e(17502);try{ var p = P(); return p && !p._awkSw ? p : null; }finally{__P.x(__pi)}};
  // 包住「第一個參數是傭兵」的函式
  var wrapAlly = function (n, idx) {var __pi=__P.e(17504);try{
    var o = W[n]; if (typeof o !== 'function' || o.__afkAwkM) return;
    var f = function () {var __pi=__P.e(17503);try{
      var a = arguments[idx], did = false;
      try { did = isAlly(a) && swap(a); } catch (e) {}
      try { return o.apply(this, arguments); } finally { if (did) back(a); }
    }finally{__P.x(__pi)}};
    f.__afkAwkM = true; W[n] = f; try { (0, eval)(n + ' = window.' + n); } catch (e) {}
  }finally{__P.x(__pi)}};
  // 傭兵的每一拍：整隊換、整隊換回
  var wrapTick = function () {var __pi=__P.e(17506);try{
    var o = W.alliesTick; if (typeof o !== 'function' || o.__afkAwkM) return;
    var f = function () {var __pi=__P.e(17505);try{
      var p = leader(), list = [];
      try { if (p) GiranPartyView.combatAllies(p).forEach(function (a) { if (a && swap(a)) list.push(a); }); } catch (e) {}
      try { return o.apply(this, arguments); } finally { list.forEach(back); }
    }finally{__P.x(__pi)}};
    f.__afkAwkM = true; W.alliesTick = f; try { (0, eval)('alliesTick = window.alliesTick'); } catch (e) {}
  }finally{__P.x(__pi)}};
  // 數值重算：核心重算傭兵時把 player 換成傭兵、_recomputingAlly＝true
  var wrapRe = function () {var __pi=__P.e(17508);try{
    var o = W.recomputeStats; if (typeof o !== 'function' || o.__afkAwkM) return;
    var f = function () {var __pi=__P.e(17507);try{
      var did = false, p = null;
      try { if (typeof _recomputingAlly !== 'undefined' && _recomputingAlly) { p = P(); did = swap(p); } } catch (e) {}
      try { return o.apply(this, arguments); } finally { if (did) back(p); }
    }finally{__P.x(__pi)}};
    f.__afkAwkM = true; W.recomputeStats = f; try { (0, eval)('recomputeStats = window.recomputeStats'); } catch (e) {}
  }finally{__P.x(__pi)}};
  // 整個遊戲 tick 期間都換（各外掛有「每拍算一次」的快取，例如轉生技藝的人數上限；只包傭兵函式會被快取蓋掉）
  var wrapGameTick = function () {var __pi=__P.e(17510);try{
    var o = W.tick; if (typeof o !== 'function' || o.__afkAwkM) return;
    var f = function () {var __pi=__P.e(17509);try{
      var p = leader(), list = [];
      try { if (p) GiranPartyView.combatAllies(p).forEach(function (a) { if (a && swap(a)) list.push(a); }); } catch (e) {}
      try { return o.apply(this, arguments); } finally { list.forEach(back); }
    }finally{__P.x(__pi)}};
    f.__afkAwkM = true; W.tick = f; try { (0, eval)('tick = window.tick'); } catch (e) {}
  }finally{__P.x(__pi)}};
  // 傭兵經驗結算（待領紀錄要記覺醒職業，領取時才對得上）：結算當下先換回來
  var wrapSettle = function () {var __pi=__P.e(17512);try{
    var o = W._settleAllyExp; if (typeof o !== 'function' || o.__afkAwkM) return;
    var f = function (a) {var __pi=__P.e(17511);try{ var sw = a && a._awkSw ? a.cls : null; if (sw) back(a); try { return o.apply(this, arguments); } finally { if (sw) swap(a); } }finally{__P.x(__pi)}};
    f.__afkAwkM = true; W._settleAllyExp = f; try { (0, eval)('_settleAllyExp = window._settleAllyExp'); } catch (e) {}
  }finally{__P.x(__pi)}};
  var hook = function () {var __pi=__P.e(17513);try{
    if (!CLS()) return;
    wrapTick(); wrapRe(); wrapSettle();
    ['allyAttackOnce', 'allyCastMagic', 'allyCastNonDamage', 'allyCastPhysicalSkill', 'allyMaintainBuffs'].forEach(function (n) { wrapAlly(n, 0); });
    wrapAlly('enemyAttackAlly', 1);
    wrapAlly('applyMobMagicToAlly', 2);
  }finally{__P.x(__pi)}};
  hook(); W.addEventListener('load', function () {var __pi=__P.e(17514);try{ hook(); setTimeout(function () { hook(); wrapGameTick(); }, 2500); }finally{__P.x(__pi)}});
  setInterval(function () {var __pi=__P.e(17515);try{ try { var o = W.tick; if (typeof o === 'function' && !o.__afkAwkM && CLS()) wrapGameTick(); } catch (e) {} }finally{__P.x(__pi)}}, 5000);   // 之後有外掛再包一層 tick 時，重新包到最外面
  W.__afkAwkMerc = { swap: swap, back: back, baseOf: baseOf };
}finally{__P.x(__pi)}})();
