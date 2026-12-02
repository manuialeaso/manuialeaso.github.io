var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-relicguard.js — 背包「快速廢品」的全選不要把遺物一起標成廢品
 *
 * 上游的快速廢品面板按「全選」＝該分頁所有未鎖定物品全部勾起來，遺物（🏺）也在內；
 * 玩家想一次清掉一堆雜物時，很容易連遺物一起標成廢品被自動賣掉（玩家回報）。
 *
 * 本外掛只縮小「全選」這顆的作用範圍：
 *   ・全選／取消全選 → 只動非遺物；已經手動勾起來的遺物不會被它連帶勾起或取消。
 *   ・全選框的打勾狀態（含半選）也只看非遺物，否則會出現「明明全選了框卻沒滿」。
 *   ・遺物仍可逐件手動勾選 → 真的想丟的人照樣丟得掉，只是不會「順手」被丟。
 *
 * 作法：包核心的 quickJunkSelectAll()（換掉全選行為）與 buildQuickHeader()（修正表頭那顆
 *   checkbox 的狀態），資格判定沿用核心的 _qjEligibleItems/isRelic（單一真相，上游改規則自動跟著改）。
 *   任何一支核心函式不在 → 印 warn 後安靜停用，不影響遊戲。
 *
 * 掛接：在 index.html 的 </body> 前 <script src="afk-relicguard.js">。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(6521);try{

  function on(type) {var __pi=__P.e(6514);try{
    if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('relicguard')) return false;
    // 11-17（Ping）：快速廢品的「保護遺物」取消勾選時，全選也包含遺物（不再強制保護）
    try { var f = player.qjFilter && type && player.qjFilter[type]; if (f && f.relic === false) return false; } catch (e) {}
    return true;
  }finally{__P.x(__pi)}}

  // 全選的作用範圍＝核心認定「可批次標記廢品」的物品扣掉遺物
  function selectable(type) {var __pi=__P.e(6515);try{
    return _qjEligibleItems(type).filter(function (i) { return !isRelic(DB.items[i.id]); });
  }finally{__P.x(__pi)}}

  function init() {var __pi=__P.e(6520);try{
    var missing = ['quickJunkSelectAll', 'buildQuickHeader', '_qjEligibleItems', 'isRelic', 'renderTabs']
      .filter(function (n) {var __pi=__P.e(6516);try{ return typeof window[n] !== 'function'; }finally{__P.x(__pi)}});
    if (missing.length || typeof quickJunk === 'undefined') {
      console.warn('[AFK-relicguard] 缺少核心函式/狀態（' + (missing.join(',') || 'quickJunk') + '），遺物保護停用。');
      return;
    }

    var origSelectAll = window.quickJunkSelectAll;
    window.quickJunkSelectAll = function (type, checked) {var __pi=__P.e(6518);try{
      if (!on(type)) return origSelectAll.apply(this, arguments);
      var st = quickJunk[type];
      selectable(type).forEach(function (i) {var __pi=__P.e(6517);try{ if (checked) st.sel[i.uid] = true; else delete st.sel[i.uid]; }finally{__P.x(__pi)}});
      renderTabs(true);
    }finally{__P.x(__pi)}};

    var origHeader = window.buildQuickHeader;
    window.buildQuickHeader = function (type) {var __pi=__P.e(6519);try{
      var hdr = origHeader.apply(this, arguments);
      if (!on(type) || !quickJunk[type] || !quickJunk[type].active) return hdr;
      try {
        var cb = hdr.querySelector('label input[type="checkbox"]');
        if (!cb) return hdr;
        var list = selectable(type), sel = quickJunk[type].sel;
        var all = list.length > 0 && list.every(function (i) { return sel[i.uid]; });
        cb.checked = all;
        cb.indeterminate = !all && list.some(function (i) { return sel[i.uid]; });
      } catch (e) {}
      return hdr;
    }finally{__P.x(__pi)}};

    console.log('[AFK-relicguard] hooks OK — 快速廢品的「全選」不再包含遺物。');
  }finally{__P.x(__pi)}}

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}finally{__P.x(__pi)}})();
