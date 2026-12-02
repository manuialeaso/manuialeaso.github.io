var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-txnsave.js — 玩家操作的存檔不延後（玩家 2026-10-30 11:08：倉庫操作取消「角色進度無法安全儲存」）
 *
 * 原因：核心在「補跑」期間（離線補跑，或背景分頁被節流後一次補好幾拍：_tickDebt ≥ 100ms）會把 saveGame() 延後、回傳 false，
 *   避免補跑殺頭目時每殺一隻就整份存檔。但玩家自己按的操作——倉庫存取、寵物放生、建立血盟、遺物合成、變身卡升階……——
 *   都要求「這一下一定要存進去」，拿到 false 就整筆取消並顯示「倉庫操作取消：角色進度無法安全儲存」。
 *   剛回到遊戲（歡迎回來）或分頁剛切回前景時最容易撞上。
 * 改法：只有在遊戲迴圈「正在跑 tick」裡呼叫的存檔才延後（那才是補跑本身觸發的）；
 *   其他時候（玩家點按鈕觸發的存檔）一律照常寫入，用核心本來就有的「最終存檔」旗標 __fb5CloseFlush 繞過延後。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(3151);try{
  var W = window, depth = 0, bypassed = 0;
  var wrapTick = function () {var __pi=__P.e(3147);try{
    if (typeof W.tick !== 'function' || W.tick.__afkTxnTick) return;
    var o = W.tick;
    W.tick = function () {var __pi=__P.e(3146);try{ depth++; try { return o.apply(this, arguments); } finally { depth--; } }finally{__P.x(__pi)}};
    W.tick.__afkTxnTick = true;
  }finally{__P.x(__pi)}};
  var wrapSave = function () {var __pi=__P.e(3149);try{
    if (typeof W.saveGame !== 'function' || W.saveGame.__afkTxnSave) return;
    var o = W.saveGame;
    W.saveGame = function () {var __pi=__P.e(3148);try{
      if (depth > 0 || W.__fb5CloseFlush) return o.apply(this, arguments);
      var busy = false; try { busy = typeof catchupActive === 'function' && catchupActive(); } catch (e) {}
      if (!busy) return o.apply(this, arguments);
      bypassed++;
      W.__fb5CloseFlush = true;
      try { return o.apply(this, arguments); } finally { W.__fb5CloseFlush = false; }
    }finally{__P.x(__pi)}};
    W.saveGame.__afkTxnSave = true;
  }finally{__P.x(__pi)}};
  wrapTick(); wrapSave();
  W.__afkTxnSave = { inTick: function () { return depth > 0; }, bypassed: function () { return bypassed; },
    _asTick: function (fn) {var __pi=__P.e(3150);try{ depth++; try { return fn(); } finally { depth--; } }finally{__P.x(__pi)}} };   // 測試用
}finally{__P.x(__pi)}})();
