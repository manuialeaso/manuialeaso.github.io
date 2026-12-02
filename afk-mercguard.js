var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-mercguard.js — 傭兵招募被擋下時跳彈窗（原版只寫系統日誌，玩家看不到）
 *
 * 為什麼需要（2026-07-25 玩家回報）：核心 toggleAlly 擋下招募時只 logSys 一行紅字，
 *   而且下一行馬上被「遊戲進度已儲存。」推走 → 玩家盯著召喚視窗只會看到「點了沒反應」。
 *   踩到的實例：該角色正擔任自己的安塔瑞斯助戰者（換另一隻角色去招募就正常，極難自己想到）。
 *   另一種同樣安靜的是「協力傭兵已達上限」（非王族 3 名、王族 3＋魅力/15）。
 *
 * 做法：不重刻任何擋下條件（必漏、必分歧）——招募期間暫時包住 logSys 收集訊息，
 *   事後比對「傭兵數有沒有增加」；沒增加就把**核心自己吐的那句紅字原文**丟進彈窗。
 *   上游改文案或新增擋下條件，這裡自動跟著變。
 *
 * 刻意「不」在召喚清單那幾列加註記（使用者決定：版面乾淨優先）——列上照舊只有召喚鈕，
 *   點下去才用彈窗說明原因。每列都掛一段理由會把窄畫面的列撐成三四行。
 *
 * 掛接：只包 toggleAlly（全域函式）。缺它就 warn 後停用。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(4780);try{

  function enabled() {var __pi=__P.e(4774);try{ return !window.AFK_TOGGLES || AFK_TOGGLES.enabled('mercguard'); }finally{__P.x(__pi)}}

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'mercguard', name: '傭兵招募擋下提示', def: true, group: '遊戲介面',
      desc: '傭兵召喚點了沒反應時，跳視窗說明原因'
    });
  }

  function strip(html) {var __pi=__P.e(4775);try{
    return String(html == null ? '' : html).replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '').trim();
  }finally{__P.x(__pi)}}
  //   純告知用單鈕彈窗:直接呼叫 alert——afk-ui 已把 window.alert 接管成自製彈窗(手機也吃返回鍵關閉);
  //   不用 AFK_UI.confirm,那是二選一的框、會多一顆沒有意義的「取消」。
  function popup(msg) { try { alert(msg); } catch (e) {} }

  function wrapToggle() {var __pi=__P.e(4778);try{
    var orig = window.toggleAlly;
    window.toggleAlly = function (slotN) {var __pi=__P.e(4777);try{
      if (!enabled() || typeof isAllyActive !== 'function') return orig.apply(this, arguments);
      var wasActive = false;
      try { wasActive = isAllyActive(slotN); } catch (e) {}
      if (wasActive) return orig.apply(this, arguments);   // 解散不管
      var before = (player && player.allies) ? player.allies.length : 0;
      var caught = [];
      var _log = window.logSys;
      if (typeof _log === 'function') {
        window.logSys = function (msg) {var __pi=__P.e(4776);try{ caught.push(msg); return _log.apply(this, arguments); }finally{__P.x(__pi)}};
      }
      try {
        return orig.apply(this, arguments);
      } finally {
        if (typeof _log === 'function') window.logSys = _log;
        var after = (player && player.allies) ? player.allies.length : 0;
        if (after === before) {   // 沒招募成功 → 把核心自己給的理由推到玩家面前
          var reason = '';
          for (var i = caught.length - 1; i >= 0; i--) {
            if (/text-red-400/.test(String(caught[i]))) { reason = strip(caught[i]); break; }
          }
          if (reason) popup(reason);
        }
      }
    }finally{__P.x(__pi)}};
  }finally{__P.x(__pi)}}

  function init() {var __pi=__P.e(4779);try{
    if (typeof window.toggleAlly !== 'function') {
      console.warn('[AFK-mercguard] 缺 toggleAlly，停用');
      return;
    }
    wrapToggle();
    console.log('[AFK-mercguard] hooks OK');
  }finally{__P.x(__pi)}}

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}finally{__P.x(__pi)}})();
