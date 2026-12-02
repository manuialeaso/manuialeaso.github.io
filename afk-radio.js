var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-radio.js — 📻 電台：登入畫面的音樂可以自選（玩家 2026-10-30 17:00；外掛開關 radio，預設開）
 *
 *   位置：首頁左上角「🎚️ 外掛」按鈕旁邊（跟它一樣，只在首頁／選角顯示，進遊戲就藏起來）。
 *   選項：原本的登入音樂（預設）／電台歌曲（玩家 2026-10-30 17:24 提供的音檔 → assets/bgm/radio_title.mp3，
 *         原檔是 AAC，轉成 128 kbps MP3，1 分 52 秒、1.8 MB）。選擇存在這台電腦的瀏覽器裡。
 *   播放交給遊戲本身的背景音樂系統：登入畫面（標題）換成這首，循環播放、淡入淡出、音量與「背景音樂」開關都照原本設定；
 *   進創角或進遊戲就換回遊戲的曲子。
 *   （17:00 版本原本用 YouTube 嵌入播放器，17:24 改用玩家提供的音檔，不再連 YouTube。）
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(10854);try{
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'radio', name: '電台（登入畫面音樂自選）', group: '遊戲介面',
    desc: '首頁「外掛」按鈕旁的電台：登入畫面要聽原本的音樂，還是電台歌曲' });
  var on = function () { return !T || T.enabled('radio'); };
  var SCENE = 'afk_radio', FILE = 'radio_title', KEY = 'afk_radio_choice';
  var CH = [{ id: 'orig', n: '原本的登入音樂', ic: '🎵' }, { id: 'song', n: '電台歌曲', ic: '📻' }];
  var choice = function () {var __pi=__P.e(10836);try{ try { var v = localStorage.getItem(KEY); return (v === 'song' || v === 'yt') ? 'song' : 'orig'; } catch (e) { return 'orig'; } }finally{__P.x(__pi)}};   // 'yt'＝17:00 版本存的選擇，沿用
  var setChoice = function (v) {var __pi=__P.e(10837);try{ try { localStorage.setItem(KEY, v); } catch (e) {} }finally{__P.x(__pi)}};
  var cfgOn = function () {var __pi=__P.e(10838);try{ try { return !(typeof _bgmCfg !== 'undefined' && _bgmCfg && _bgmCfg.on === false); } catch (e) { return true; } }finally{__P.x(__pi)}};
  var inGame = function () {var __pi=__P.e(10839);try{ var gs = document.getElementById('game-screen'); return !!(gs && !gs.classList.contains('hidden')); }finally{__P.x(__pi)}};
  var standalone = function () {var __pi=__P.e(10840);try{ try { return !!new URLSearchParams(location.search).get('view'); } catch (e) { return false; } }finally{__P.x(__pi)}};

  // ── 登記曲目，讓核心的背景音樂系統來播 ──
  try {
    if (typeof BGM_TRACKS !== 'undefined' && BGM_TRACKS) BGM_TRACKS[SCENE] = FILE;   // 核心初始化時會一起預解析網址
    if (typeof _bgmInited !== 'undefined' && _bgmInited && typeof _bgmResolve === 'function') _bgmResolve(SCENE, FILE);
  } catch (e) {}
  var oDetect = W._bgmDetectScene;
  if (typeof oDetect === 'function') {
    W._bgmDetectScene = function () {var __pi=__P.e(10841);try{
      var s = oDetect.apply(this, arguments);
      return (s === 'title' && on() && choice() === 'song') ? SCENE : s;
    }finally{__P.x(__pi)}};
  }
  var refresh = function () {var __pi=__P.e(10842);try{ try { if (typeof _bgmUrl !== 'undefined' && !_bgmUrl[SCENE] && typeof _bgmResolve === 'function') _bgmResolve(SCENE, FILE); _bgmScene = null; if (typeof _bgmTick === 'function') _bgmTick(); } catch (e) {} }finally{__P.x(__pi)}};

  // ── 按鈕與選單（外掛按鈕旁邊）──
  var css = function () {var __pi=__P.e(10843);try{
    if (document.getElementById('afk-radio-css')) return;
    var st = document.createElement('style'); st.id = 'afk-radio-css';
    st.textContent = '#afk-radio-btn{position:fixed;z-index:100001;background:rgba(15,23,42,.92);border:1px solid #64748b;color:#e2e8f0;border-radius:8px;padding:4px 9px;font-size:14px;font-weight:700;line-height:1.35;cursor:pointer}'
      + '#afk-radio-menu{position:fixed;z-index:100002;background:#0f172a;border:1px solid #475569;border-radius:8px;padding:6px;min-width:220px;box-shadow:0 8px 24px rgba(0,0,0,.5)}'
      + '#afk-radio-menu button{display:block;width:100%;text-align:left;padding:6px 8px;border-radius:6px;color:#e2e8f0;font-size:14px;background:transparent;border:0;cursor:pointer}'
      + '#afk-radio-menu button:hover{background:#1e293b}#afk-radio-menu button.on{background:#1d4ed8}'
      + '#afk-radio-menu small{display:block;color:#94a3b8;font-size:11px;padding:4px 8px 0}';
    document.head.appendChild(st);
  }finally{__P.x(__pi)}};
  var menuLayer = null, outsideListener = null;
  var dismissMenu = function () {var __pi=__P.e(10844);try{ menuLayer = null; var m = document.getElementById('afk-radio-menu'); if (m && m.parentNode) m.parentNode.removeChild(m); if (outsideListener) { document.removeEventListener('click', outsideListener, true); outsideListener = null; } }finally{__P.x(__pi)}};
  var closeMenu = function () {var __pi=__P.e(10845);try{ if (menuLayer && W.AFK_UI) W.AFK_UI.closeLayer(menuLayer); else dismissMenu(); }finally{__P.x(__pi)}};
  var pick = function (v) {var __pi=__P.e(10846);try{ setChoice(v === 'song' ? 'song' : 'orig'); closeMenu(); refresh(); }finally{__P.x(__pi)}};
  var openMenu = function (btn) {var __pi=__P.e(10851);try{
    css(); if (document.getElementById('afk-radio-menu')) { closeMenu(); return; }
    var m = document.createElement('div'); m.id = 'afk-radio-menu';
    var cur = choice(), r = btn.getBoundingClientRect();
    m.style.left = r.left + 'px'; m.style.top = (r.bottom + 4) + 'px';
    m.innerHTML = CH.map(function (c) {var __pi=__P.e(10847);try{ return '<button type="button" data-v="' + c.id + '" class="' + (c.id === cur ? 'on' : '') + '">' + c.ic + ' ' + c.n + (c.id === cur ? '　✓' : '') + '</button>'; }finally{__P.x(__pi)}}).join('')
      + '<small>只在登入畫面播放；音量跟「背景音樂」設定一樣。' + (cfgOn() ? '' : '<br>（背景音樂目前關著，兩種都不會播）') + '</small><button type="button" data-radio-close>關閉</button>';
    m.addEventListener('click', function (e) {var __pi=__P.e(10848);try{ var b = e.target.closest('[data-v]'); if (b) pick(b.getAttribute('data-v')); }finally{__P.x(__pi)}});
    document.body.appendChild(m);
    m.querySelector('[data-radio-close]').addEventListener('click', closeMenu);
    if (W.AFK_UI && W.AFK_UI.openLayer) menuLayer = W.AFK_UI.openLayer(dismissMenu);
    setTimeout(function () {var __pi=__P.e(10850);try{ if (!m.isConnected) return; outsideListener = function (e) {var __pi=__P.e(10849);try{ if (!e.target.closest('#afk-radio-menu,#afk-radio-btn')) closeMenu(); }finally{__P.x(__pi)}}; document.addEventListener('click', outsideListener, true); }finally{__P.x(__pi)}}, 0);
  }finally{__P.x(__pi)}};
  var placeBtn = function () {var __pi=__P.e(10852);try{
    var b = document.getElementById('afk-radio-btn');
    if (!on()) { if (b && b.parentNode) b.parentNode.removeChild(b); return; }
    if (!document.body) return;
    if (!b) { css(); b = document.createElement('button'); b.id = 'afk-radio-btn'; b.type = 'button'; b.textContent = '📻 電台'; b.title = '登入畫面的音樂'; b.addEventListener('click', function () { openMenu(b); }); document.body.appendChild(b); }
    var e = document.getElementById('afk-toggles-entry');
    var hide = inGame() || standalone() || (e && e.style.display === 'none');
    b.style.display = hide ? 'none' : '';
    if (hide) { if (!document.getElementById('afk-radio-menu')?.classList.contains('lm-surface')) closeMenu(); return; }
    if (e) { var r = e.getBoundingClientRect(); b.style.left = (r.right + 6) + 'px'; b.style.top = r.top + 'px'; }
    else { b.style.left = '90px'; b.style.top = '6px'; }
  }finally{__P.x(__pi)}};
  var boot = function () {var __pi=__P.e(10853);try{ placeBtn(); setInterval(function () { if (!document.hidden) placeBtn(); }, 1000); }finally{__P.x(__pi)}};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  W.__afkRadio = { SCENE: SCENE, FILE: FILE, choice: choice, pick: pick, close: closeMenu, sync: placeBtn };
}finally{__P.x(__pi)}})();
