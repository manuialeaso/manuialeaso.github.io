var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-bossstagger.js — 頭目重擊打斷（重硬直）與「不動」（Ping 12-01 13:29 上線）
 *
 *   頭目一次打你超過最大 HP 8%：攻擊、施法延後 0.5 秒（重硬直）。
 *   每次重硬直累積 25 點不動值，滿 100 進入「不動」3 秒，這段時間不會再被打斷；5 秒沒被打斷，不動值歸零。
 *   一夫萬敵（單人攻城、守城）裡由它自己的規則處理，這裡不重複算。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(18184);try{
  var W = window;
  if (W.__afkBossStagger) return;
  var P = function () {var __pi=__P.e(18179);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var S = function () {var __pi=__P.e(18180);try{ return (typeof state !== 'undefined' && state) ? state : {}; }finally{__P.x(__pi)}};
  var tk = function () { return S().ticks || 0; };
  var CFG = { pct: 0.08, ticks: 5, poisePer: 25, immune: 30, reset: 50 };
  var poise = { v: 0, until: 0, last: 0 };
  var stagger = function (t) {var __pi=__P.e(18181);try{
    var s = S(), p = P(); if (!p || p.dead) return false;
    var now = tk();
    if (poise.until > now) return false;
    if (now - poise.last > CFG.reset) poise.v = 0;
    poise.last = now;
    s.pDmgTick = (Number(s.pDmgTick) || 0) - t;
    s.pOffDmgTick = (Number(s.pOffDmgTick) || 0) - t;
    if (p.cds) p.cds.atkSk = Math.max(0, Number(p.cds.atkSk) || 0) + t;
    poise.v += CFG.poisePer;
    if (poise.v >= 100) {
      poise.v = 0; poise.until = now + CFG.immune;
      try { if (!s.ff && typeof logCombat === 'function') logCombat('<span class="text-amber-200 font-bold">【不動】</span>穩住了腳步，3 秒內不會再被頭目的重擊打斷。', 'player'); } catch (e) {}
    }
    return true;
  }finally{__P.x(__pi)}};
  var hooked = false;   // 只包一次（後面的外掛會再包一層，不能靠最外層的記號判斷）
  var hook = function () {var __pi=__P.e(18183);try{
    var R = W.AFK_RELIC_RUNTIME; if (hooked || !R || typeof R.incoming !== 'function') return;
    hooked = true;
    var o = R.incoming;
    var f = function (actor, amount, attacker) {var __pi=__P.e(18182);try{
      var d = o.apply(this, arguments);
      try {
        var p = P();
        if (p && actor === p && attacker && attacker.boss && !attacker._ss && d > (p.mhp || 1) * CFG.pct) stagger(CFG.ticks);
      } catch (e) {}
      return d;
    }finally{__P.x(__pi)}};
    f.__bossStagger = true; R.incoming = f;
  }finally{__P.x(__pi)}};
  hook(); W.addEventListener('load', function () { setTimeout(hook, 2000); });
  W.__afkBossStagger = { stagger: stagger, poise: poise, CFG: CFG };
}finally{__P.x(__pi)}})();
