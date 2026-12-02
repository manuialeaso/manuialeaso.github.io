var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-bodyflags.js — 用 body 上的 class 取代融合版 CSS 的 body:has(...)（效能，11-11）
 *
 *   body:has(...) 會讓「整頁任何地方一變動」就重算整頁樣式；戰鬥畫面每 0.1 秒都在變，掛機時很吃效能。
 *   這裡改成：只在需要時（元素出現／消失、class 改變）重新判斷一次，結果寫成 body 的 class，CSS 改看 class。
 *     afk-f-ingame   ＝ #game-screen 存在且沒有 .hidden
 *     afk-f-modal    ＝ 設定、狀態、提示等全畫面視窗開著
 *     afk-f-ovl      ＝ 屬性說明、天賦巔峰、職業 這三種大視窗開著
 *     afk-f-classov  ＝ 職業視窗開著且不是內嵌模式
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(16952);try{
  var d = document, MODAL = '#afk-toggles-overlay,#afk-ms-overlay,#afk-ps-overlay,#afk-pwa-notice,#afk-radio-menu,#afk-stg-menu.open,#m-fsv-modal.open,#m-stg-modal.open,#m-hist-modal.open,#m-diag-modal.open,#m-rid-modal.open,#m-mobname-modal.open,#afk-alert-modal.open,#afk-confirm-modal.open';
  var set = function (c, on) {var __pi=__P.e(16945);try{ var b = d.body; if (b && b.classList.contains(c) !== on) b.classList.toggle(c, on); }finally{__P.x(__pi)}};
  var raisedDialogs = ['item-modal','poly-modal','town-interaction-container','card-book','equip-book','misc-book','relic-book','collection-panel'];
  var layoutIds = new Set(raisedDialogs.concat(['town-view','battle-view','app-stage','col-center']));
  function syncLayout() {var __pi=__P.e(16947);try{
    var stage=d.getElementById('app-stage'),column=d.getElementById('col-center');
    if(stage)stage.classList.toggle('afk-dialog-raised',raisedDialogs.some(function(id){var __pi=__P.e(16946);try{
      var el=d.getElementById(id);
      return el && !el.classList.contains('hidden') && stage.contains(el);
    }finally{__P.x(__pi)}}));
    if(!column)return;
    var town=d.getElementById('town-view'),field=d.getElementById('battle-view');
    column.classList.toggle('afk-town-column',!!(town && column.contains(town) && !town.classList.contains('hidden')));
    column.classList.toggle('afk-fitted-field',!!(field && column.contains(field) && field.classList.contains('area-fit') && !field.classList.contains('hidden')));
  }finally{__P.x(__pi)}}
  var sync = function () {var __pi=__P.e(16948);try{
    queued = false; if (!d.body) return;
    syncLayout();
    var gs = d.getElementById('game-screen'), co = d.getElementById('class-overlay');
    set('afk-f-ingame', !!(gs && !gs.classList.contains('hidden')));
    set('afk-f-modal', !!d.querySelector(MODAL));
    set('afk-f-ovl', !!(d.getElementById('attribute-help') || d.getElementById('growth-overlay') || co));
    set('afk-f-classov', !!(co && !co.classList.contains('class-embedded')));
  }finally{__P.x(__pi)}};
  var queued = false;
  var q = function () {var __pi=__P.e(16949);try{ if (!queued) { queued = true; (window.requestAnimationFrame || setTimeout)(sync); } }finally{__P.x(__pi)}};
  var start = function () {var __pi=__P.e(16951);try{
    sync();
    try {
      new MutationObserver(function (list) {var __pi=__P.e(16950);try{
        for (var i = 0; i < list.length; i++) {
          var m = list[i];
          if (m.type === 'childList' ? m.target === d.body || m.target.id === 'lm-detail' ||
              Array.prototype.some.call(m.addedNodes,function(n){return layoutIds.has(n.id);}) ||
              Array.prototype.some.call(m.removedNodes,function(n){return layoutIds.has(n.id);})
              : (m.target.id && (layoutIds.has(m.target.id) || m.target.id === 'game-screen' || m.target.id === 'class-overlay' || /modal|menu/.test(m.target.id)))) { q(); return; }
        }
      }finally{__P.x(__pi)}}).observe(d.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    } catch (e) {}
    setInterval(sync, 2000);   // 保險：漏掉的情況兩秒內也會對上
  }finally{__P.x(__pi)}};
  if (d.body) start(); else d.addEventListener('DOMContentLoaded', start);
}finally{__P.x(__pi)}})();
