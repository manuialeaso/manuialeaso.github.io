var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-shieldblock.js — 持盾格擋（Ping 12-01 22:28 確認數值；先開給測試裝置）
 *
 *   拿盾時，怪物的近戰普通攻擊有機率被完全擋下（這一下不扣血），頭上冒「格擋」。
 *     騎士（含神聖劍士）：10% ＋ 盾牌每強化 1 級 +1%，最多 25%
 *     王族：8% ＋ 盾牌每強化 1 級 +1%，最多 20%
 *     其他職業：4% ＋ 盾牌每強化 1 級 +0.5%，最多 10%
 *   擋不了：魔法、持續傷害、反射、怪物重擊（含頭目重擊）、攻城箭雨。臂甲、魔法書、水晶球不算盾。經典模式不適用。
 *   跟盾牌原本的「格檔（減半）」分開算：先判斷這裡的完全格擋，沒擋下才走原本的減半格檔。
 * ========================================================================== */
(function (W) {
  'use strict';var __pi=__P.e(18439);try{
  if (W.__afkShieldBlock) return;
  var tester = function () { return true; };   // 12-02 Ping：正式推出給所有玩家
  var P = function () {var __pi=__P.e(18432);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var AW = { paladin: 'knight', berserker: 'warrior', thunder: 'mage', darkknight: 'dark', runeblade: 'dragon' };   // 覺醒職業照原職業算
  var rate = function (p) {var __pi=__P.e(18433);try{
    var sh = p && p.eq && p.eq.shield; if (!sh || typeof DB === 'undefined') return 0;
    var it = DB.items[sh.id] || {}; if (it.armguard || /臂甲|魔法書|法書|水晶球|心眼/.test(it.n || '')) return 0;   // 臂甲、魔法書、水晶球這類副手不是盾
    var en = Math.max(0, Number(sh.en) || 0), c = AW[p.cls] || p.cls;
    if (c === 'knight') return Math.min(25, 10 + en);
    if (c === 'royal') return Math.min(20, 8 + en);
    return Math.min(10, 4 + en * 0.5);
  }finally{__P.x(__pi)}};
  var n = 0, lastFx = 0;
  var fx = function () {var __pi=__P.e(18435);try{
    try {
      var st = typeof state !== 'undefined' ? state : null; if (st && st.ff) return;
      var now = performance.now(); if (now - lastFx < 350) return; lastFx = now;
      var bv = document.getElementById('battle-view'), me = document.getElementById('player-morph-sprite');
      if (!bv || !me || bv.classList.contains('hidden')) return;
      var a = bv.getBoundingClientRect(), b = me.getBoundingClientRect(); if (!(b.width > 0)) return;
      var k = (bv.offsetWidth || a.width) / (a.width || 1);
      var el = document.createElement('div');
      el.textContent = '格擋';
      el.style.cssText = 'position:absolute;left:0;top:0;z-index:71;pointer-events:none;width:60px;text-align:center;font:900 16px/1 sans-serif;color:#e0f2fe;text-shadow:0 0 3px #000,0 0 8px #38bdf8,1px 1px 0 #000;transition:transform .6s ease-out,opacity .6s ease-in';
      var x = ((b.left + b.width / 2) - a.left) * k - 30, y = (b.top - a.top) * k + 10;
      el.style.translate = Math.round(x) + 'px ' + Math.round(y) + 'px';
      bv.appendChild(el);
      requestAnimationFrame(function () {var __pi=__P.e(18434);try{ el.style.transform = 'translateY(-22px)'; el.style.opacity = '0'; }finally{__P.x(__pi)}});
      setTimeout(function () { try { el.remove(); } catch (e) {} }, 700);
    } catch (e) {}
  }finally{__P.x(__pi)}};
  var install = function () {var __pi=__P.e(18437);try{
    var R = W.AFK_RELIC_RUNTIME;
    if (!R || typeof R.incoming !== 'function') return false;
    if (R.__afkShieldBlock) return true;
    var o = R.incoming;
    R.incoming = function (actor, amount, attacker, info) {var __pi=__P.e(18436);try{
      try {
        var p = P();
        if (p && actor === p && tester() && !p.classicMode && attacker && amount > 0 && info && info.kind === 'melee' && !info.heavy && !info.origin) {
          var r = rate(p);
          if (r > 0 && Math.random() * 100 < r) {
            n++; fx();
            if (n % 5 === 1) try { if (typeof logCombat === 'function') logCombat('<span class="font-bold" style="color:#7dd3fc">【格擋】</span>你用盾牌擋下了 ' + (attacker.n || '敵人') + ' 的攻擊。', 'player-special'); } catch (e) {}
            return 0;
          }
        }
      } catch (e) {}
      return o.apply(this, arguments);
    }finally{__P.x(__pi)}};
    R.__afkShieldBlock = true;
    return true;
  }finally{__P.x(__pi)}};
  (function retry(k) {var __pi=__P.e(18438);try{ if (!install() && k < 240) setTimeout(function () { retry(k + 1); }, 250); }finally{__P.x(__pi)}})(0);
  W.__afkShieldBlock = { rate: function () { return rate(P()); }, count: function () { return n; } };
}finally{__P.x(__pi)}})(window);
