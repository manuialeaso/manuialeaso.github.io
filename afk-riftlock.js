var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* afk-riftlock.js — 次元裂縫相關 NPC 的資格鎖（Ping 11-07 21:08）
 *   還沒達到開放條件（完成二次轉生、打贏終焉第三階層）時：
 *   席琳神殿的「裂縫之門」「次元的鍛造師」顯示成灰色，點了只會看到開放條件。
 *   聖衣修練改版：星鑄師只要求二轉，避免終焉失敗後無法回收碎衣。
 *   條件跟席琳的祈禱介面「踏進次元裂縫」按鈕共用 __afkDimRift.canOpen（afk-dimrift.js）。
 *   載入順序：放在 afk-zodiac / afk-riftdungeons / afk-dimrelic 之後，才能最先攔到 interactNPC。
 */
(function () {
  'use strict';var __pi=__P.e(16720);try{
  var W = window;
  var LOCK = { npc_afk_riftgate: 1, npc_afk_dimsmith: 1, npc_afk_elena: 1 };
  var P = function () {var __pi=__P.e(16711);try{ return (typeof player !== 'undefined' && player && player.cls) ? player : null; }finally{__P.x(__pi)}};
  var why = function (id) {var __pi=__P.e(16712);try{
    var p = P(), DR = W.__afkDimRift;
    // 回收破碎聖衣不能被「第三階層必須獲勝」封死；黃道副本本身仍檢查二轉。
    if(id==='npc_afk_elena')return !p||p.classicMode?'經典模式沒有聖衣修練。':Math.floor(p.rebirth||0)<2?'要完成二次轉生。':'';
    if (!p || !DR || typeof DR.canOpen !== 'function') return '';
    try { return DR.canOpen(p) || ''; } catch (e) { return ''; }
  }finally{__P.x(__pi)}};
  var esc = function (s) {var __pi=__P.e(16714);try{ return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {var __pi=__P.e(16713);try{ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};
  var npcDef = function (id) {var __pi=__P.e(16715);try{
    try { var t = DB.towns || {}; for (var k in t) { var l = (t[k] && t[k].npcs) || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; } } catch (e) {}
    return null;
  }finally{__P.x(__pi)}};
  W.__afkRiftLocked = why;

  // 點 NPC：沒資格就只顯示開放條件
  if (typeof W.interactNPC === 'function') {
    var oI = W.interactNPC;
    W.interactNPC = function (id) {var __pi=__P.e(16716);try{
      var w = LOCK[id] ? why(id) : '';
      if (w) {
        var n = npcDef(id) || { n: '', title: '' };
        var html = '<div class="p-3 text-sm leading-relaxed text-slate-300">'
          + '<div class="font-bold text-slate-400 mb-2">🔒 尚未開放</div>'
          + '<div>達到開放條件後才能使用。</div>'
          + '<div class="mt-2 text-amber-300">開放條件：'+(id==='npc_afk_elena'?'完成二次轉生。':'完成二次轉生，並打贏終焉第三階層。')+'</div>'
          + '<div class="mt-1 text-slate-400">目前：' + esc(w) + '</div>'
          + '<div class="mt-2 text-slate-500 text-xs">詳細內容可以先在小百科查看。</div></div>';
        if (typeof W.openTownFloatWindow === 'function') { try { W.openTownFloatWindow(n.n, '尚未開放', function (div) { if (div) div.innerHTML = html; }); return; } catch (e) {} }
        try { var box = document.getElementById('interaction-content'); if (box) box.innerHTML = html; } catch (e) {}
        return;
      }
      return oI.apply(this, arguments);
    }finally{__P.x(__pi)}};
    try { (0, eval)('interactNPC = window.interactNPC'); } catch (e) {}
  }

  // 城鎮地圖：沒資格的 NPC 顯示灰色
  if (typeof W.renderTownNPCMap === 'function') {
    var oT = W.renderTownNPCMap;
    W.renderTownNPCMap = function (townId) {var __pi=__P.e(16719);try{
      var r = oT.apply(this, arguments);
      try {
        {
          var names = {};
          ((DB.towns[townId] && DB.towns[townId].npcs) || []).forEach(function (n) {var __pi=__P.e(16717);try{ if (LOCK[n.id]&&why(n.id)) names[n.n + '|' + n.title] = why(n.id); }finally{__P.x(__pi)}});
          document.querySelectorAll('#town-npc-map .town-npc').forEach(function (el) {var __pi=__P.e(16718);try{
            var nm = el.querySelector('.tn-name'), tt = el.querySelector('.tn-title');
            if (nm && names[nm.textContent + '|' + (tt ? tt.textContent : '')]) { el.style.filter = 'grayscale(1)'; el.style.opacity = '.45'; el.title = '尚未開放：'+names[nm.textContent + '|' + (tt ? tt.textContent : '')]; if (tt) tt.textContent = '尚未開放'; }
          }finally{__P.x(__pi)}});
        }
      } catch (e) {}
      return r;
    }finally{__P.x(__pi)}};
    try { (0, eval)('renderTownNPCMap = window.renderTownNPCMap'); } catch (e) {}
  }
}finally{__P.x(__pi)}})();
