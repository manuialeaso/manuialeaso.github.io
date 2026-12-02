var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-clancrest.js — NPC 血盟盟徽（12-02 Ping：敵人盟徽設計成圖案而非字體，每個盟都要，宣戰那邊也顯示；測試裝置）
 *   每個 NPC 血盟依名字算出固定的盾徽：盾形 × 分割 × 兩種顏色 × 一個圖騰。同一個世界裡的血盟不會撞成一樣。
 *   W.__afkCrest.of(clan) → { key, url }（url 是 data:image/svg+xml，可以直接放進 <img>）
 *   W.__afkCrest.img(clan, px) → '<img …>'
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(19082);try{
  var W = window;
  var tester = function () { return true; };   // 12-02 Ping：正式推出給所有玩家
  function hash(s) {var __pi=__P.e(19069);try{ var h = 2166136261; s = String(s || ''); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }finally{__P.x(__pi)}}

  var SHIELD = [
    'M2 2H38V22C38 36 28 43 20 46C12 43 2 36 2 22Z',
    'M3 2H37V26C37 37 29 45 20 46C11 45 3 37 3 26Z',
    'M20 1L38 8V24C38 36 28 44 20 47C12 44 2 36 2 24V8Z',
    'M3 2H37V40L20 46L3 40Z',
    'M2 6Q11 1 20 5Q29 1 38 6V26C38 38 28 44 20 47C12 44 2 38 2 26Z'
  ];
  // 分割：第二色蓋住的區域
  var DIV = [
    '',
    '<rect x="20" y="0" width="20" height="48"/>',
    '<rect x="0" y="24" width="40" height="24"/>',
    '<polygon points="0,0 40,48 40,0"/>',
    '<rect x="20" y="0" width="20" height="24"/><rect x="0" y="24" width="20" height="24"/>',
    '<polygon points="0,44 20,22 40,44 40,48 0,48"/>',
    '<polygon points="0,0 7,0 40,40 40,48 33,48 0,8"/><polygon points="40,0 33,0 0,40 0,48 7,48 40,8"/>',
    '<rect x="16" y="0" width="8" height="48"/><rect x="0" y="17" width="40" height="8"/>',
    '<rect x="0" y="0" width="40" height="11"/>',
    '<polygon points="0,0 20,26 40,0"/>'
  ];
  // 圖騰（中心約在 20,23，大小約 18）
  var CHARGE = [
    '<polygon points="20,12 22.6,19.6 30.5,19.6 24.1,24.3 26.6,32 20,27.3 13.4,32 15.9,24.3 9.5,19.6 17.4,19.6"/>',
    '<path d="M24 12A11 11 0 1 0 24 34A8.5 8.5 0 1 1 24 12Z"/>',
    '<path d="M19 9H21V27H25V29H21V32H23V34H17V32H19V29H15V27H19Z"/>',
    '<path d="M11 30V17L15 22L20 14L25 22L29 17V30Z"/><rect x="11" y="31" width="18" height="3"/>',
    '<path d="M20 10C23 15 29 18 27 26C26 31 23 34 20 34C16 34 13 31 13 27C13 22 17 20 17 15C19 18 20 20 20 22C22 19 21 14 20 10Z"/>',
    '<path d="M10 28C10 18 17 12 30 11C26 14 27 16 24 18C28 18 27 21 23 22C26 23 24 26 20 26C21 28 18 30 10 28Z"/>',
    '<path d="M13 34V19H15V15H18V19H22V15H25V19H27V34H22V28A2 2 0 0 0 18 28V34Z"/>',
    '<path d="M9 23Q20 12 31 23Q20 34 9 23Z"/><circle cx="20" cy="23" r="4" fill="var(--bg)"/>',
    '<polygon points="23,9 13,25 19,25 16,37 27,20 21,20"/>',
    '<path d="M19 35V28H12L17 22H14L20 13L26 22H23L28 28H21V35Z"/>',
    '<polygon points="20,10 29,23 20,36 11,23"/>',
    '<path d="M13 21A7 7 0 0 1 27 21C27 25 25 26 25 29H15C15 26 13 25 13 21Z"/><rect x="16" y="30" width="8" height="4"/><circle cx="17.3" cy="21" r="1.8" fill="var(--bg)"/><circle cx="22.7" cy="21" r="1.8" fill="var(--bg)"/>',
    '<path d="M21 10H23V36H21Z"/><path d="M23 12C30 12 32 18 30 24C27 22 25 22 23 22Z"/>',
    '<circle cx="20" cy="23" r="6"/><path d="M20 11V14M20 32V35M8 23H11M29 23H32M11.5 14.5L13.6 16.6M26.4 29.4L28.5 31.5M11.5 31.5L13.6 29.4M26.4 16.6L28.5 14.5" stroke="var(--fg)" stroke-width="2.4" fill="none"/>',
    '<path d="M11 15L15 19L14 13L20 18L26 13L25 19L29 15L27 26C25 31 23 34 20 35C17 34 15 31 13 26Z"/><circle cx="17" cy="23" r="1.3" fill="var(--bg)"/><circle cx="23" cy="23" r="1.3" fill="var(--bg)"/>',
    '<circle cx="15" cy="15" r="4"/><path d="M17.5 17.5L29 29L27 31L25 29L23 31L21 29L24.5 25.5L15.5 16.5Z"/>',
    '<path d="M20 34C12 29 9 24 11 19C12.5 15 17 14 20 18C23 14 27.5 15 29 19C31 24 28 29 20 34Z"/>',
    '<path d="M12 12L28 34M28 12L12 34" stroke="var(--fg)" stroke-width="3.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="28" cy="12" r="2.2"/>'
  ];
  var COLORS = ['#b91c1c', '#1d4ed8', '#15803d', '#6d28d9', '#1f2937', '#c2410c', '#0f766e', '#9d174d'];
  var METALS = ['#e8c547', '#e5e7eb'];

  function design(seed, salt) {var __pi=__P.e(19071);try{
    var h = hash(seed + '#' + (salt || 0)), r = function (n) {var __pi=__P.e(19070);try{ var v = h % n; h = ((Math.floor(h / n) ^ Math.imul(h, 2654435761)) >>> 0); return v; }finally{__P.x(__pi)}};
    var sh = r(SHIELD.length), dv = r(DIV.length), ch = r(CHARGE.length), c1 = r(COLORS.length), c2 = r(COLORS.length - 1), mt = r(2), inv = r(3) === 0;
    if (c2 >= c1) c2++;
    return { sh: sh, dv: dv, ch: ch, c1: c1, c2: c2, mt: mt, inv: inv, key: [sh, dv, ch, c1, dv ? c2 : 0, mt, inv ? 1 : 0].join('.') };
  }finally{__P.x(__pi)}}
  function svg(d) {var __pi=__P.e(19072);try{
    var field = d.inv ? METALS[d.mt] : COLORS[d.c1], second = d.inv ? COLORS[d.c1] : COLORS[d.c2], fg = d.inv ? COLORS[d.c2] : METALS[d.mt];
    var id = 'c' + d.key.replace(/\./g, '_');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 48" style="--fg:' + fg + ';--bg:' + field + '">'
      + '<defs><clipPath id="' + id + '"><path d="' + SHIELD[d.sh] + '"/></clipPath>'
      + '<linearGradient id="g' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient></defs>'
      + '<g clip-path="url(#' + id + ')"><rect width="40" height="48" fill="' + field + '"/><g fill="' + second + '">' + DIV[d.dv] + '</g>'
      + '<g fill="' + fg + '" stroke="#111" stroke-width=".7" stroke-linejoin="round">' + CHARGE[d.ch] + '</g>'
      + '<rect width="40" height="48" fill="url(#g' + id + ')"/></g>'
      + '<path d="' + SHIELD[d.sh] + '" fill="none" stroke="#111" stroke-width="2.2"/><path d="' + SHIELD[d.sh] + '" fill="none" stroke="' + METALS[d.mt] + '" stroke-width=".9" stroke-opacity=".85"/></svg>';
  }finally{__P.x(__pi)}}
  // 同一個世界裡的血盟依清單順序分配，撞到一樣的就換下一個
  var CACHE = {}, USED = {};
  function world() {var __pi=__P.e(19073);try{ try { var w = typeof npcClanGetWorld === 'function' ? npcClanGetWorld(player) : null; return w && Array.isArray(w.clans) ? w.clans.filter(Boolean) : []; } catch (e) { return []; } }finally{__P.x(__pi)}}
  var lastWorld = '';
  function assignWorld() {var __pi=__P.e(19074);try{
    var L = world(), sig = L.map(function (c) { return c.id; }).join(',');
    if (sig === lastWorld) return; lastWorld = sig;
    L.forEach(function (c) { of(c); });
  }finally{__P.x(__pi)}}
  function of(clan) {var __pi=__P.e(19075);try{
    var seed = clan && typeof clan === 'object' ? (clan.id || '') + '|' + (clan.name || '') : String(clan || '');
    var c = CACHE[seed]; if (c) return c;
    var d, s = 0; do { d = design(seed, s++); } while (USED[d.key] && s < 50);
    USED[d.key] = seed;
    c = CACHE[seed] = { key: d.key, url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(d)) };
    return c;
  }finally{__P.x(__pi)}}
  function img(clan, px, extra) {var __pi=__P.e(19076);try{ var c = of(clan); return '<img class="afk-crest" src="' + c.url + '" alt="" width="' + (px || 20) + '" height="' + Math.round((px || 20) * 1.2) + '" style="display:inline-block;vertical-align:middle;flex:none;filter:drop-shadow(0 1px 1px rgba(0,0,0,.7))' + (extra || '') + '">'; }finally{__P.x(__pi)}}
  // 攻城、守城現場用：從世界上的 NPC 血盟挑 n 個（宣戰中的優先）
  function pick(n) {var __pi=__P.e(19078);try{
    assignWorld();
    var L = world(); if (!L.length) { var o = []; for (var i = 0; i < n; i++) o.push({ name: '血盟' + (i + 1), id: 'x' + i + '-' + Math.random() }); return o; }
    var war = L.filter(function (c) { return c.war || c.hostile; }), rest = L.filter(function (c) { return !(c.war || c.hostile); });
    var sh = function (a) {var __pi=__P.e(19077);try{ return a.slice().sort(function () { return Math.random() - .5; }); }finally{__P.x(__pi)}};
    return sh(war).concat(sh(rest)).slice(0, n);
  }finally{__P.x(__pi)}}
  W.__afkCrest = { of: of, img: img, pick: pick, design: design, svg: svg };

  // ── 宣戰列表：每個血盟名字前面放盟徽 ──
  function hookList() {var __pi=__P.e(19081);try{
    var o = W._npcClanHostilePanelHtml; if (typeof o !== 'function' || o.__crest) return;
    var f = function () {var __pi=__P.e(19080);try{
      var html = o.apply(this, arguments);
      try {
        if (!tester()) return html;
        assignWorld();
        var esc = typeof clanEsc === 'function' ? clanEsc : function (x) { return String(x); };
        world().forEach(function (c) {var __pi=__P.e(19079);try{
          var a = '<div class="font-bold text-slate-100 truncate">' + esc(c.name) + '</div>';
          var i = html.indexOf(a); if (i < 0) return;
          html = html.slice(0, i) + '<div class="font-bold text-slate-100 truncate" style="display:flex;align-items:center;gap:8px">' + img(c, 34) + '<span class="truncate">' + esc(c.name) + '</span></div>' + html.slice(i + a.length);
        }finally{__P.x(__pi)}});
      } catch (e) {}
      return html;
    }finally{__P.x(__pi)}};
    f.__crest = true; W._npcClanHostilePanelHtml = f; try { (0, eval)('_npcClanHostilePanelHtml = window._npcClanHostilePanelHtml'); } catch (e) {}
  }finally{__P.x(__pi)}}
  hookList(); W.addEventListener('load', hookList); setTimeout(hookList, 3000);
}finally{__P.x(__pi)}})();
