var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-lazy.js — 用到才載入（Ping 11-13 20:28／22:05：做成分頁區塊，點了那個區塊才打開）
 *
 *   目前：小百科（afk-game-guide.js＋afk-wiki.js，約 750KB）開遊戲時不載入，點「📚 小百科」或其他地方連到小百科時才載入。
 *   ‧網址：index.html 裡的 window.__AFK_LAZY_SRC（stamp-code-versions 會一起更新 ?v=）。
 *   ‧載入前先放同樣位置的按鈕；真正的小百科載入後自己的按鈕會略過（同 id），API 換成真的。
 *   ‧獨立頁（?view=wiki）直接載入。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(4197);try{
  var W = window, SRC = W.__AFK_LAZY_SRC || {};
  var loading = {};
  var loadOne = function (url) {var __pi=__P.e(4178);try{
    return new Promise(function (res, rej) {var __pi=__P.e(4177);try{
      var s = document.createElement('script'); s.src = url; s.async = false;
      s.onload = function () { res(); }; s.onerror = function () { rej(new Error('載入失敗：' + url)); };
      document.body.appendChild(s);
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};
  var load = function (name) {var __pi=__P.e(4181);try{
    if (loading[name]) return loading[name];
    var list = SRC[name] || [];
    loading[name] = list.reduce(function (p, u) {var __pi=__P.e(4179);try{ return p.then(function () { return loadOne(u); }); }finally{__P.x(__pi)}}, Promise.resolve());
    loading[name].catch(function (e) {var __pi=__P.e(4180);try{ loading[name] = null; try { if (typeof logSys === 'function') logSys('<span class="text-red-400">' + e.message + '，請重新整理再試一次。</span>'); } catch (e2) {} }finally{__P.x(__pi)}});
    return loading[name];
  }finally{__P.x(__pi)}};

  // ── 小百科 ──
  var isStandalone = function () {var __pi=__P.e(4182);try{ try { return new URLSearchParams(location.search).get('view') === 'wiki'; } catch (e) { return false; } }finally{__P.x(__pi)}};
  var stub = null;
  var real = function () {var __pi=__P.e(4183);try{ return W.AFK_WIKI_API && W.AFK_WIKI_API !== stub ? W.AFK_WIKI_API : null; }finally{__P.x(__pi)}};
  var withWiki = function (fn, btn) {var __pi=__P.e(4187);try{
    var r = real(); if (r) { fn(r); return; }
    var old = btn && btn.textContent; if (btn) { btn.disabled = true; btn.textContent = '📚 載入中…'; }
    load('wiki').then(function () {var __pi=__P.e(4184);try{ return new Promise(function (r) { setTimeout(r, 0); }); }finally{__P.x(__pi)}}).then(function () {var __pi=__P.e(4185);try{ if (btn) { btn.disabled = false; btn.textContent = old; } var r2 = real(); if (r2) fn(r2); }finally{__P.x(__pi)}}, function () {var __pi=__P.e(4186);try{ if (btn) { btn.disabled = false; btn.textContent = old; } }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}};
  stub = W.AFK_WIKI_API = {
    lazy: true,
    goto: function (opts) {var __pi=__P.e(4188);try{ withWiki(function (r) { r.goto(opts || {}); }); }finally{__P.x(__pi)}},
    close: function () {}, isOpen: function () { return false; },
    searchHits: function () { return []; }, searchReady: function () { return false; },
    searchHitsAsync: function (q, n, cb) {var __pi=__P.e(4190);try{ withWiki(function (r) {var __pi=__P.e(4189);try{ if (r.searchHitsAsync) r.searchHitsAsync(q, n, cb); else if (cb) cb(r.searchHits ? r.searchHits(q, n) : []); }finally{__P.x(__pi)}}); }finally{__P.x(__pi)}},
    warmSearch: function () {var __pi=__P.e(4191);try{ withWiki(function (r) { if (r.warmSearch) r.warmSearch(); }); }finally{__P.x(__pi)}}
  };
  var openWiki = function (e) {var __pi=__P.e(4192);try{ withWiki(function (r) { r.goto({}); }, e && e.currentTarget); }finally{__P.x(__pi)}};
  var injectButtons = function () {var __pi=__P.e(4194);try{
    var menu = document.getElementById('main-menu');
    if (menu && !document.getElementById('m-wiki-open')) {
      var row = document.createElement('div'); row.className = 'm-wiki-entry-row';
      var b = document.createElement('button'); b.id = 'm-wiki-open'; b.type = 'button';
      b.className = 'btn text-xl py-4 bg-indigo-700 hover:bg-indigo-600 border-indigo-500 m-wiki-entry-main'; b.textContent = '📚 小百科';
      b.addEventListener('click', openWiki);
      var nt = document.createElement('button'); nt.id = 'm-wiki-newtab'; nt.type = 'button';
      nt.className = 'btn py-4 bg-indigo-700 hover:bg-indigo-600 border-indigo-500 m-wiki-entry-newtab'; nt.textContent = '↗';
      nt.title = '在新分頁開啟小百科'; nt.setAttribute('aria-label', '在新分頁開啟小百科');
      nt.addEventListener('click', function () {var __pi=__P.e(4193);try{ window.open(location.href.split('?')[0].split('#')[0] + '?view=wiki', '_blank'); }finally{__P.x(__pi)}});
      row.appendChild(b); row.appendChild(nt); menu.appendChild(row);
      // 這兩顆按鈕的排版本來由小百科的樣式表給，載入前先補最少的樣式
      if (!document.getElementById('afk-lazy-css')) { var st = document.createElement('style'); st.id = 'afk-lazy-css'; st.textContent = '.m-wiki-entry-row{display:flex;gap:8px}.m-wiki-entry-main{flex:1}.m-wiki-entry-newtab{width:56px}'; document.head.appendChild(st); }
    }
    var panel = document.getElementById('tab-automation');
    if (panel && !document.getElementById('m-afk-nav-wiki')) {
      var row2 = document.getElementById('m-afk-navrow');
      if (!row2) {
        row2 = document.createElement('div'); row2.id = 'm-afk-navrow'; row2.className = 'bg-slate-800 p-3 rounded-lg border border-slate-700';
        row2.innerHTML = '<div class="text-sm text-amber-400 mb-2 border-b border-slate-700 pb-1 font-bold">🔌 外掛</div><div id="m-afk-navrow-btns" style="display:flex;gap:8px;"></div>';
        panel.appendChild(row2);
      }
      var b2 = document.createElement('button'); b2.id = 'm-afk-nav-wiki'; b2.type = 'button';
      b2.className = 'btn py-2 text-sm bg-slate-700 hover:bg-slate-600 border-slate-500'; b2.style.flex = '1'; b2.textContent = '📚 小百科';
      b2.addEventListener('click', openWiki);
      row2.querySelector('#m-afk-navrow-btns').appendChild(b2);
    }
  }finally{__P.x(__pi)}};
  var ready = function (fn) {var __pi=__P.e(4195);try{ if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }finally{__P.x(__pi)}};
  ready(function () {var __pi=__P.e(4196);try{ if (isStandalone()) load('wiki'); else injectButtons(); }finally{__P.x(__pi)}});

  W.__afkLazy = { load: load, SRC: SRC };
}finally{__P.x(__pi)}})();
