var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* afk-summoncloth.js — 召喚儀式的魔術布（遺物 189）改版（Ping 11-15）
 *   召喚控制戒指放背包就有效 → 布不再給召喚控制，改成所有召喚物都強化：
 *   法師召喚上限 +1／+1／+2／+3（至少 8）／+6（至少 11）；妖精屬性精靈 +1／+1／+1／+2／+2 隻；
 *   席琳眷屬：一口氣召喚 20＋布的加成 隻後立刻融合（融合魔獸傷害 ×隻數÷20，在 afk-arts）。
 *   生命、傷害、魔力、修復在 afk-relic-defense（onCompanionStats／summonLimit／beforeCast／tick）。
 *   這支要放在 afk-relic-runtime 之後、afk-arts 之前：精靈分身要在殷海薩眷屬 ×5、遺物生命同步之前做好。 */
(function (W) {
  'use strict';var __pi=__P.e(5298);try{
  var R = W.AFK_RELIC_RUNTIME; if (!R) return;
  var on = function () {var __pi=__P.e(5288);try{ return !W.AFK_TOGGLES || W.AFK_TOGGLES.enabled('relicfx'); }finally{__P.x(__pi)}};
  var P = function () {var __pi=__P.e(5289);try{ return typeof player !== 'undefined' ? player : null; }finally{__P.x(__pi)}};
  var CNT = [1, 1, 2, 3, 6], SP = [1, 1, 1, 2, 2];
  var src = function (o) {var __pi=__P.e(5290);try{ try { return R.sources(o).find(function (x) { return x.catalogId === 189; }) || (R.inheritedSource ? R.inheritedSource(o, 189, 'summonCtrl') : null) || null; } catch (e) { return null; } }finally{__P.x(__pi)}};
  var stage = function (o) {var __pi=__P.e(5291);try{ var s = on() && o && src(o); return s ? Math.max(0, Math.min(4, Number(s.stage) || 0)) : -1; }finally{__P.x(__pi)}};
  W.__afkSummonCloth = { stage: stage, extraSummon: function (o) {var __pi=__P.e(5292);try{ var s = stage(o); return s < 0 ? 0 : CNT[s]; }finally{__P.x(__pi)}}, extraSpirit: function (o) {var __pi=__P.e(5293);try{ var s = stage(o); return s < 0 ? 0 : SP[s]; }finally{__P.x(__pi)}} };

  try { var d = DB.items.relic_summon_cloth; if (d) { d.req = 'mage,elf'; d.relicRole = '法師召喚物、妖精屬性精靈用脛甲，兼具精神加成'; } } catch (e) {}

  // 物品說明：布不再給召喚控制（戒指放背包就有效），拿掉核心自動加上的那一行
  if (typeof W.relicPurposeLabels === 'function') {
    var oRL = W.relicPurposeLabels;
    W.relicPurposeLabels = function (d) {var __pi=__P.e(5294);try{ var r = oRL.apply(this, arguments); try { if (d && d.summonCtrl && d.relic) r = r.filter(function (x) { return !/^召喚控制/.test(x); }); } catch (e) {} return r; }finally{__P.x(__pi)}};
    try { (0, eval)('relicPurposeLabels = window.relicPurposeLabels'); } catch (e) {}
  }

  // 妖精：屬性精靈多召喚幾隻（只有玩家自己；傭兵精靈走抽象模型）
  if (typeof W.summonV2CastFor === 'function') {
    var oSC = W.summonV2CastFor;
    W.summonV2CastFor = function (skId) {var __pi=__P.e(5295);try{
      var r = oSC.apply(this, arguments);
      try {
        var p = P();
        if (r && p && (skId === 'sk_elf_summon' || skId === 'sk_elf_summon2')) {
          var n = W.__afkSummonCloth.extraSpirit(p), L = p.summonsV2 || [], base = L[0];
          if (n > 0 && base) {
            for (var i = 1; i <= n; i++) { var c = Object.assign({}, base); c.uid = (typeof uid === 'function') ? uid() : (base.uid + '_c' + i); c._atkCd = (base._atkCd || 5) + i * 3; L.push(c); }
            if (typeof logCombat === 'function') logCombat('召喚儀式的魔術布：多召喚了 ' + n + ' 隻屬性精靈。', 'magic', 'summon');
            try { if (typeof renderSummonPanel === 'function') renderSummonPanel(true); } catch (e) {}
          }
        }
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
    try { (0, eval)('summonV2CastFor = window.summonV2CastFor'); } catch (e) {}
  }

  // 席琳眷屬：20 隻＋布的加成（要包在最外層，所有腳本載入後才裝）
  var installCount = function () {var __pi=__P.e(5297);try{
    if (typeof W._sumCountFor !== 'function' || W._sumCountFor.__cloth) return;
    var oC = W._sumCountFor;
    var f = function (name, owner) {var __pi=__P.e(5296);try{
      var o = owner || P(), n = oC.apply(this, arguments);
      try { if (n > 0 && W.__afkArtOf && W.__afkArtOf(o) === 'm_shilen') return 20 + W.__afkSummonCloth.extraSummon(o); } catch (e) {}
      // 11-16（Ping）：固定 1 隻的高階召喚（變形怪首領、巨大牛人、黑豹）只有席琳眷屬能突破上限；
      //   其他人（布、職業進化 +1 等）照魅力：每 reqCha 點（黑豹 44）一隻
      try {
        var e = n > 1 && typeof W._sumTierOf === 'function' && W._sumTierOf(name);
        if (e && e.tier.fixedCount && e.tier.reqCha) n = Math.min(n, Math.max(1, Math.floor(((o && o.d && o.d.cha) || 0) / e.tier.reqCha)));
      } catch (e2) {}
      return n;
    }finally{__P.x(__pi)}};
    f.__cloth = 1; W._sumCountFor = f;
    try { (0, eval)('_sumCountFor = window._sumCountFor'); } catch (e) {}
  }finally{__P.x(__pi)}};
  if (document.readyState === 'complete') setTimeout(installCount, 0); else W.addEventListener('load', function () { setTimeout(installCount, 0); });
}finally{__P.x(__pi)}})(window);
