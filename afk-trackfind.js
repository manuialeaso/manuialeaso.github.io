var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-trackfind.js — 魔物追蹤：直接輸入名稱搜尋（玩家 2026-11-04 10:16）
 *
 *   奧貝勒／赫特／帝倫的追蹤視窗最上面多一個搜尋欄：輸入魔物名稱（部分文字即可），
 *   列出所有可追蹤地區裡名字相符的魔物「魔物名 — 地區」，點一下就幫你選好地區和那隻魔物。
 *   只是幫忙選，追蹤費用、規則照舊（頭目照原本的限制）。
 *   2026-11-06：結果改成「一隻魔物一筆、底下列出牠出現的地區」，完全相同的名字排最前、頭目放最後；
 *   按 Enter 直接選第一個；名字完全相同、只出現在一個地區時打完就自動選好；中文輸入法組字中不會打斷。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(10982);try{
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'trackfind', name: '魔物追蹤：名稱搜尋', group: '介面', desc: '追蹤 NPC 視窗可以直接輸入魔物名稱搜尋' });
  if (T && !T.enabled('trackfind')) return;
  if (typeof W.renderObelNPC !== 'function') return;
  var q = '';
  var esc = function (s) {var __pi=__P.e(10962);try{ return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {var __pi=__P.e(10961);try{ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}};
  var maps = function () {var __pi=__P.e(10963);try{ try { return (typeof obelMapList === 'function') ? obelMapList() : []; } catch (e) { return []; } }finally{__P.x(__pi)}};
  // 名稱正規化：去空白、全形半形括號一致、大小寫不分
  var norm = function (t) {var __pi=__P.e(10964);try{ return String(t || '').replace(/\s+/g, '').replace(/（/g, '(').replace(/）/g, ')').toLowerCase(); }finally{__P.x(__pi)}};
  // 回傳「魔物」清單（同一隻在很多地圖出現只算一筆，地圖列在底下）；排序：完全相同 > 開頭相同 > 包含；可追蹤的在前；再依等級
  var search = function (txt) {var __pi=__P.e(10968);try{
    var key = norm(txt); if (!key) return [];
    var byId = {};
    maps().forEach(function (m) {var __pi=__P.e(10966);try{
      var ids = (DB.maps && DB.maps[m.v]) || [];
      ids.forEach(function (id) {var __pi=__P.e(10965);try{
        var mb = DB.mobs[id]; if (!mb || !mb.n) return;
        var nn = norm(mb.n), pos = nn.indexOf(key); if (pos < 0) return;
        var o = byId[id] || (byId[id] = { id: id, n: mb.n, lv: mb.lv, boss: !!mb.boss, rank: nn === key ? 0 : pos === 0 ? 1 : 2, maps: [], seen: {} });
        if (!o.seen[m.v]) { o.seen[m.v] = 1; o.maps.push({ v: m.v, t: m.t }); }
      }finally{__P.x(__pi)}});
    }finally{__P.x(__pi)}});
    return Object.keys(byId).map(function (k) { return byId[k]; }).sort(function (a, b) {var __pi=__P.e(10967);try{
      return (a.boss - b.boss) || (a.rank - b.rank) || ((a.lv || 0) - (b.lv || 0)) || (a.n < b.n ? -1 : 1);
    }finally{__P.x(__pi)}}).slice(0, 40);
  }finally{__P.x(__pi)}};
  var pick = function (map, id) {var __pi=__P.e(10970);try{
    try {
      (0, eval)('_obelSel.map = ' + JSON.stringify(map) + '; _obelSel.mob = "";');
      if (typeof W.onObelMobToggle === 'function') W.onObelMobToggle(id);
      else { var el = document.getElementById('interaction-content'); if (el) W.renderObelNPC(el); }
      // 選好後把那隻捲到看得到的地方
      setTimeout(function () {var __pi=__P.e(10969);try{ var c = document.querySelector('#interaction-content input[type=checkbox]:checked'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest' }); }finally{__P.x(__pi)}}, 30);
    } catch (e) { console.warn('[AFK-trackfind]', e); }
  }finally{__P.x(__pi)}};
  var listHtml = function () {var __pi=__P.e(10973);try{
    var r = search(q);
    if (!q.trim()) return '';
    if (!r.length) return '<div class="text-slate-500 text-xs px-1">找不到名稱含「' + esc(q) + '」的魔物</div>';
    return r.map(function (x) {var __pi=__P.e(10972);try{
      var head = '<span class="' + (typeof getMobColor === 'function' ? getMobColor(x.lv) : '') + '">' + esc(x.n) + '</span> <span class="text-xs text-slate-500">Lv' + (x.lv || '?') + '</span>'
        + (x.boss ? ' <span class="text-xs text-rose-300">頭目（無法追蹤）</span>' : '');
      if (x.boss) return '<div class="py-1 px-2 text-sm opacity-60">' + head + '</div>';
      var chips = x.maps.map(function (m) {var __pi=__P.e(10971);try{ return '<button type="button" class="afk-tf-pick text-xs py-0.5 px-2 rounded bg-slate-700 hover:bg-sky-800 border border-slate-600" data-map="' + esc(m.v) + '" data-id="' + esc(x.id) + '">' + esc(m.t) + '</button>'; }finally{__P.x(__pi)}}).join('');
      return '<div class="py-1 px-2 rounded hover:bg-slate-800/70"><div class="text-sm">' + head + '</div><div class="flex flex-wrap gap-1 mt-0.5">' + chips + '</div></div>';
    }finally{__P.x(__pi)}}).join('');
  }finally{__P.x(__pi)}};
  // 打完名字按 Enter：第一隻可追蹤的魔物、第一個地區直接選好；只有一隻＋一個地區時打完就自動選
  var autoPick = function (force) {var __pi=__P.e(10974);try{
    var r = search(q).filter(function (x) { return !x.boss; });
    if (!r.length) return false;
    var only = r.length === 1 && r[0].maps.length === 1 && r[0].rank === 0;
    if (force || only) { pick(r[0].maps[0].v, r[0].id); return true; }
    return false;
  }finally{__P.x(__pi)}};
  var paintList = function (box) {var __pi=__P.e(10975);try{ var l = box.querySelector('.afk-tf-list'); if (l) l.innerHTML = listHtml(); }finally{__P.x(__pi)}};
  var inject = function (div) {var __pi=__P.e(10980);try{
    if (!div || div.querySelector('#afk-tf-box')) return;
    var p = (typeof player !== 'undefined') ? player : null;
    if (p && p.tracking && p.tracking.until > Date.now()) return;   // 追蹤中不顯示
    var sel = div.querySelector('select'); if (!sel) return;
    var box = document.createElement('div');
    box.id = 'afk-tf-box';
    box.className = 'flex flex-col gap-1';
    box.innerHTML = '<input id="afk-tf-input" type="search" placeholder="🔍 輸入魔物名稱（按 Enter 直接選第一個）" class="w-full bg-slate-900 border border-slate-600 text-white px-2 py-2 rounded text-sm" value="' + esc(q) + '">'
      + '<div class="afk-tf-list max-h-48 overflow-y-auto flex flex-col bg-slate-800/40 rounded"></div>';
    sel.parentNode.insertBefore(box, sel);
    paintList(box);
    var inp = box.querySelector('#afk-tf-input');
    var composing = false;
    inp.addEventListener('compositionstart', function () { composing = true; });
    inp.addEventListener('compositionend', function () {var __pi=__P.e(10976);try{ composing = false; q = inp.value; paintList(box); autoPick(false); }finally{__P.x(__pi)}});
    inp.addEventListener('input', function () {var __pi=__P.e(10977);try{ q = inp.value; paintList(box); if (!composing) autoPick(false); }finally{__P.x(__pi)}});
    inp.addEventListener('keydown', function (ev) {var __pi=__P.e(10978);try{ if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); q = inp.value; autoPick(true); } }finally{__P.x(__pi)}});
    box.addEventListener('click', function (ev) {var __pi=__P.e(10979);try{
      var b = ev.target.closest && ev.target.closest('.afk-tf-pick'); if (!b) return;
      pick(b.getAttribute('data-map'), b.getAttribute('data-id'));
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};
  var oR = W.renderObelNPC;
  W.renderObelNPC = function (div) {var __pi=__P.e(10981);try{
    var hadFocus = document.activeElement && document.activeElement.id === 'afk-tf-input';
    var r = oR.apply(this, arguments);
    try { inject(div); if (hadFocus) { var i = document.getElementById('afk-tf-input'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } } catch (e) { console.warn('[AFK-trackfind]', e); }
    return r;
  }finally{__P.x(__pi)}};
  try { (0, eval)('renderObelNPC = window.renderObelNPC'); } catch (e) {}
  W.__afkTrackFind = { search: search, pick: pick };
}finally{__P.x(__pi)}})();
