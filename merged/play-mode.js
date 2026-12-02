var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());'use strict';
window.LineagePlayMode = (() => {var __pi=__P.e(72);try{
  const current = document.documentElement.dataset.playMode;
  const picker = document.getElementById('play-mode');
  // 11-27 Ping：預設改成舊版次元（固定站位），自由走動要玩家自己選；換新鍵，讓上線頭幾個小時自動記下的「融合版」不再生效
  const preference = 'giran.playMode.v2';
  const entries = {fusion:'index.html', dimension:'dimension.html'};
  const url = new URL(location.href);
  const roomKey = 'giran.room.v1';
  if (!LineageSite.roomsEnabled) {
    try { sessionStorage.removeItem(roomKey); } catch {}
  }
  function hasRoom() {var __pi=__P.e(65);try{
    if (!LineageSite.roomsEnabled) return false;
    try { return !!JSON.parse(sessionStorage.getItem(roomKey))?.session?.token; }
    catch { return false; }
  }finally{__P.x(__pi)}}
  // The room client settles temporary party slots when the leader or guest leaves.
  if (current === 'dimension' && hasRoom()) {
    const room = new URL('index.html', location.href);
    room.search = url.search;
    room.searchParams.delete('selectCharacter');
    location.replace(room.href);
    return;
  }
  let preferred = 'dimension';
  try {
    const saved = localStorage.getItem(preference);
    if (Object.hasOwn(entries, saved)) preferred = saved;
  } catch {}
  // 11-27 Ping：自由走動暫停開放，只有帶測試口令的裝置能選。口令只存雜湊，開一次「網址#tester=口令」後記在這台裝置。
  const testerKey = 'giran.tester.v1', testerHash = 'c7ff2d65a1b82d566dd4fef8aebca877d3288f9cfcf8967a30b43feb6ff7bce9';
  const fusionOption = picker.querySelector('option[value="fusion"]');
  let tester = false, loaded = false;
  // 11-29 Ping：經典角色只能玩自由走動。這個分頁正在玩經典角色（afk-toggles 經典開機分流記在 sessionStorage）就不擋
  let classicPass = false;
  try { classicPass = sessionStorage.getItem('afk_classic_boot') === '1'; } catch {}
  const classicSlot = () => {var __pi=__P.e(66);try{
    try { const sp = typeof _roleReadSavePlayer === 'function' && typeof _loadSelectedSlot !== 'undefined' ? _roleReadSavePlayer(_loadSelectedSlot) : null; return !!(sp && sp.classicMode); }
    catch { return false; }
  }finally{__P.x(__pi)}};
  document.addEventListener('DOMContentLoaded', () => { loaded = true; }, {once:true});
  // 11-30 Ping：自由走動開放給所有人（不再需要測試口令）
  fusionOption.disabled = false;
  fusionOption.textContent = '融合版（自由走動）';
  picker.value = url.searchParams.get('selectCharacter') === '1' ? current : preferred;
  tester = true;
  function toDimension() {var __pi=__P.e(67);try{
    const target = new URL(entries.dimension, location.href);
    target.searchParams.set('selectCharacter', '1');
    location.replace(target.href);
  }finally{__P.x(__pi)}}
  const verified = (async () => {
    try {
      const given = /^#tester=(.+)$/.exec(location.hash);
      if (given) {
        localStorage.setItem(testerKey, decodeURIComponent(given[1]));
        url.hash = '';
        history.replaceState(history.state, '', location.pathname + location.search);
      }
      const phrase = localStorage.getItem(testerKey);
      if (!phrase) return false;
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(phrase));
      return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('') === testerHash;
    } catch { return false; }
  })().then(ok => {var __pi=__P.e(68);try{
    window.__giranTester = ok;   // 11-30 Ping：地界只開給帶測試口令的裝置
    if (ok) { try { if (typeof rebuildMapCategoryOptions === 'function' && typeof player !== 'undefined' && player?.cls) rebuildMapCategoryOptions(); } catch {} }
    ok = true; tester = true;
    // 11-27 Ping：沒有測試口令的人一打開自由走動頁（index.html）就直接換到舊版次元，不論從哪個按鈕進遊戲（建角、讀檔、快速繼續）都進不了自由走動
    if (!ok && current === 'fusion' && !classicPass) {
      const target = new URL(entries.dimension, location.href);
      target.search = location.search;
      location.replace(target.href);
      return ok;
    }
    if (ok) {
      fusionOption.disabled = false;
      fusionOption.textContent = '融合版（自由走動）';
      picker.value = url.searchParams.get('selectCharacter') === '1' ? current : preferred;
    }
    return ok;
  }finally{__P.x(__pi)}});
  window.addEventListener('hashchange', () => {var __pi=__P.e(69);try{ if (/^#tester=/.test(location.hash)) location.reload(); }finally{__P.x(__pi)}});
  if (current === 'fusion') {
    for (const name of ['openLoadSelect', 'loadEnterSelected']) {
      const original = window[name];
      if (typeof original === 'function') window[name] = function () {var __pi=__P.e(70);try{
        if (!tester) {
          if (name === 'loadEnterSelected' ? classicSlot() : classicPass) return original.apply(this, arguments);
          verified.then(ok => ok ? original.apply(this, arguments) : toDimension()); return;
        }
        return original.apply(this, arguments);
      }finally{__P.x(__pi)}};
    }
  }

  function start() {var __pi=__P.e(71);try{
    const mode = picker.value === 'fusion' && !tester ? 'dimension' : picker.value;
    if (!Object.hasOwn(entries, mode)) return;
    if (mode === 'dimension' && hasRoom()) {
      picker.value = current;
      alert('請先在多人會所離隊，完成隊員結算後即可切換舊版次元。');
      return;
    }
    try { localStorage.setItem(preference, mode); } catch {}
    if (mode === current) return openLoadSelect();
    const target = new URL(entries[mode], location.href);
    target.search = location.search;
    target.hash = location.hash;
    target.searchParams.set('selectCharacter', '1');
    location.assign(target.href);
  }finally{__P.x(__pi)}}

  if (url.searchParams.get('selectCharacter') === '1') {
    picker.value = current;
    url.searchParams.delete('selectCharacter');
    history.replaceState(history.state, '', url.href);
    const open = () => window.openLoadSelect();
    if (loaded) open(); else document.addEventListener('DOMContentLoaded', open, {once:true});
  }
  return {start};
}finally{__P.x(__pi)}})();
