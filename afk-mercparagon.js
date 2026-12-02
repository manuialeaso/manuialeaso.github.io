var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-mercparagon.js — 傭兵也累積巔峰經驗（Ping 11-14 13:17：蘑菇秘境的經驗會算進巔峰，但隊伍傭兵沒吃到）
 *
 *   原本：擊殺時只有你自己的巔峰經驗會增加（LineageGrowth.gainXP），傭兵只拿一般經驗，滿等後就什麼都沒有。
 *   現在：每隻沒倒地的傭兵，照跟你同一套算法（怪物經驗 × 組隊加成 × 娃娃經驗加成 × 該傭兵自己的倍率）
 *         累積巔峰經驗；傭兵結算經驗時（回村刷新、解雇）一起記進待領，該角色下次載入或回村時加進他的巔峰。
 *   ‧巔峰本來的條件照舊：該角色要 1 轉 Lv100 以上才會累積。
 *   ‧蘑菇秘境的加強（經驗 ×5、×2）是乘在怪物經驗上，所以傭兵的巔峰也吃得到。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(17208);try{
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'mercparagon', name: '傭兵累積巔峰經驗', group: '遊戲玩法', desc: '隊伍傭兵擊殺時也累積巔峰經驗，結算時記給該角色' });
  if (T && !T.enabled('mercparagon')) return;
  var N = function (x) { return Number(x) || 0; };
  var P = function () {var __pi=__P.e(17195);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var KEY = 'afk_merc_paragon_v1';
  var readQ = function () {var __pi=__P.e(17196);try{ try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }finally{__P.x(__pi)}};
  var writeQ = function (q) {var __pi=__P.e(17197);try{ try { localStorage.setItem(KEY, JSON.stringify(q)); } catch (e) {} }finally{__P.x(__pi)}};
  var idOf = function (slot, seed) {var __pi=__P.e(17198);try{ return String(slot) + '|' + String(seed || ''); }finally{__P.x(__pi)}};

  // ── 累積：擊殺時 ──
  var gainFor = function (a, mob) {var __pi=__P.e(17199);try{
    if (!a || a._downed || N(a.rebirth) < 1 || N(a.lv) < 100 || a.classicMode) return 0;
    var v = N(mob.exp);
    try { v *= 1 + N(partyExpBonusPct()) / 100; } catch (e) {}
    try { v *= 1 + N(dollFieldVal('expBonus')) / 100; } catch (e) {}
    try { if (typeof W.__afkTtmiExpMult === 'function') v *= N(W.__afkTtmiExpMult(a)) || 1; } catch (e) {}
    try { if (typeof W.__afkExpShare === 'function') v *= N(W.__afkExpShare(a)) || 1; } catch (e) {}
    return Math.floor(v);
  }finally{__P.x(__pi)}};
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {var __pi=__P.e(17201);try{
      var m = typeof mapState !== 'undefined' && mapState.mobs ? mapState.mobs[idx] : null, was = !!(m && m._dead);
      var r = oKill.apply(this, arguments);
      try {
        var p = P();
        if (m && !was && m._dead && p && !p.classicMode && N(m.exp) > 0) (p.allies || []).forEach(function (a) {var __pi=__P.e(17200);try{ var g = gainFor(a, m); if (g > 0) a._pgGained = N(a._pgGained) + g; }finally{__P.x(__pi)}});
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
  }

  // ── 結算：跟一般經驗同時（回村刷新、解雇）記進待領 ──
  var bank = function (a) {var __pi=__P.e(17202);try{
    if (!a || !(N(a._pgGained) > 0)) return;
    var q = readQ(), k = idOf(a._slot, a.enSeed); q[k] = N(q[k]) + Math.floor(N(a._pgGained)); writeQ(q); a._pgGained = 0;
  }finally{__P.x(__pi)}};
  ['_settleAllyExp', '_settleAllyExpDirect'].forEach(function (fn) {var __pi=__P.e(17204);try{
    if (typeof W[fn] !== 'function') return;
    var o = W[fn];
    W[fn] = function (ally) {var __pi=__P.e(17203);try{ try { bank(ally); } catch (e) {} return o.apply(this, arguments); }finally{__P.x(__pi)}};
    try { (0, eval)(fn + ' = window.' + fn); } catch (e) {}
  }finally{__P.x(__pi)}});

  // ── 領取：該角色載入或回村時 ──
  var claim = function () {var __pi=__P.e(17205);try{
    var p = P(); if (!p || p.classicMode || typeof currentSlot === 'undefined' || currentSlot == null) return;
    var q = readQ(), k = idOf(currentSlot, p.enSeed), v = Math.floor(N(q[k])); if (!(v > 0)) return;
    var G = W.LineageGrowth; if (!G || typeof G.gainXP !== 'function') return;
    delete q[k]; writeQ(q);
    try { G.gainXP(v); if (typeof logSys === 'function') logSys('<span class="text-emerald-300">當傭兵期間累積的巔峰經驗 ' + v.toLocaleString() + ' 已領取。</span>'); } catch (e) { q = readQ(); q[k] = N(q[k]) + v; writeQ(q); }
  }finally{__P.x(__pi)}};
  if (typeof W.loadGame === 'function') { var oLoad = W.loadGame; W.loadGame = function () {var __pi=__P.e(17206);try{ var r = oLoad.apply(this, arguments); setTimeout(claim, 500); return r; }finally{__P.x(__pi)}}; }
  if (typeof W.mercExpClaimPending === 'function') { var oClaim = W.mercExpClaimPending; W.mercExpClaimPending = function () {var __pi=__P.e(17207);try{ var r = oClaim.apply(this, arguments); try { claim(); } catch (e) {} return r; }finally{__P.x(__pi)}}; try { (0, eval)('mercExpClaimPending = window.mercExpClaimPending'); } catch (e) {} }

  W.__afkMercParagon = { claim: claim, bank: bank, gainFor: gainFor, KEY: KEY };
}finally{__P.x(__pi)}})();
