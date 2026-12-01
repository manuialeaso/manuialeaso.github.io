/* ============================================================================
 * afk-bossstagger.js — 頭目重擊打斷（重硬直）與「不動」（Ping 12-01 13:29 上線）
 *
 *   頭目一次打你超過最大 HP 8%：攻擊、施法延後 0.5 秒（重硬直）。
 *   每次重硬直累積 25 點不動值，滿 100 進入「不動」3 秒，這段時間不會再被打斷；5 秒沒被打斷，不動值歸零。
 *   一夫萬敵（單人攻城、守城）裡由它自己的規則處理，這裡不重複算。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  if (W.__afkBossStagger) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return S().ticks || 0; };
  var CFG = { pct: 0.08, ticks: 5, poisePer: 25, immune: 30, reset: 50 };
  var poise = { v: 0, until: 0, last: 0 };
  var stagger = function (t) {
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
  };
<<<<<<< HEAD
  var hook = function () {
    var R = W.AFK_RELIC_RUNTIME; if (!R || typeof R.incoming !== 'function' || R.incoming.__bossStagger) return;
=======
  var hooked = false;   // 只包一次（後面的外掛會再包一層，不能靠最外層的記號判斷）
  var hook = function () {
    var R = W.AFK_RELIC_RUNTIME; if (hooked || !R || typeof R.incoming !== 'function') return;
    hooked = true;
>>>>>>> main
    var o = R.incoming;
    var f = function (actor, amount, attacker) {
      var d = o.apply(this, arguments);
      try {
        var p = P();
        if (p && actor === p && attacker && attacker.boss && !attacker._ss && d > (p.mhp || 1) * CFG.pct) stagger(CFG.ticks);
      } catch (e) {}
      return d;
    };
    f.__bossStagger = true; R.incoming = f;
  };
  hook(); W.addEventListener('load', function () { setTimeout(hook, 2000); });
  W.__afkBossStagger = { stagger: stagger, poise: poise, CFG: CFG };
})();
