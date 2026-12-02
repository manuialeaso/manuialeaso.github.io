var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-tamper.js — 11-16 21:36 Ping：#791「偵測直接改資料」整個移除（誤鎖太多）。
 *   這支只剩清除：讀檔時把舊的標記（p.afkTp、道具上的 _tq）全部拿掉，之後不再偵測、不再懲罰。
 *   原本的程式備份在 git 歷史（#791～#806）。
 * ========================================================================== */
(function (W) {
  'use strict';var __pi=__P.e(20287);try{
  var strip = function (it) {var __pi=__P.e(20282);try{ if (it && typeof it === 'object' && it._tq) delete it._tq; }finally{__P.x(__pi)}};
  var clean = function () {var __pi=__P.e(20283);try{
    try {
      var p = (typeof player !== 'undefined' && player) ? player : null; if (!p) return;
      var had = !!p.afkTp; if (p.afkTp) delete p.afkTp;
      var eq = p.eq || {}; Object.keys(eq).forEach(function (k) { strip(eq[k]); });
      (p.inv || []).forEach(strip);
      if (had) { try { if (typeof recomputeStats === 'function') recomputeStats(); } catch (e) {} try { if (W.__afkMioRefresh) W.__afkMioRefresh(); } catch (e) {} }
    } catch (e) {}
  }finally{__P.x(__pi)}};
  var wrapLoad = function () {var __pi=__P.e(20285);try{
    var o = W.loadGame; if (typeof o !== 'function' || o.__afkTpClean) return;
    var f = function () {var __pi=__P.e(20284);try{ var r = o.apply(this, arguments); clean(); return r; }finally{__P.x(__pi)}};
    f.__afkTpClean = true; W.loadGame = f;
    try { (0, eval)('loadGame = window.loadGame'); } catch (e) {}
  }finally{__P.x(__pi)}};
  W.addEventListener('load', function () {var __pi=__P.e(20286);try{ wrapLoad(); clean(); setTimeout(function () { wrapLoad(); clean(); }, 3000); }finally{__P.x(__pi)}});
  wrapLoad();
}finally{__P.x(__pi)}})(window);
