/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-dmgfont.js, afk-matwh.js, afk-hadesinfo.js, afk-riftchain.js, afk-partylead.js, afk-bossdrain.js, afk-charm.js, afk-bossarts.js, afk-reflectcap.js, afk-petbite.js, afk-starweaver.js, afk-carve.js, afk-guardring.js */
;try{/*@ afk-dmgfont.js */
/* ============================================================================
 * afk-dmgfont.js — 🔤 傷害字體（玩家 2026-11-05；外掛開關 dmgfont，預設開；經典模式沒有）
 *
 *   潘朵拉黑市多一個分頁「🔤 字體販賣所」：用龍之鑽石買傷害字體，買一次全帳號共用，隨時可換回「經典」。
 *   只換「你這邊打出去的傷害」——遊戲裡所有飄字都畫在怪物身上（你、傭兵、召喚物打出去的），所以整層換；
 *   「未命中」維持原樣。每款只收錄數字與少數字（爆擊、重擊、億、萬…），字型檔 1～4 KB（assets/fonts/dmg/，皆 OFL 授權）。
 *   第一批 8 款＋泡泡彩虹（Ping 定：每款 500 萬龍鑽）。第二批 8 款（11-12）：漫畫爆擊、機甲終端、墨韻武俠、元素共鳴、王者金字、街機連段、霓虹賽博、暗黑分級。加新款＝在 FONTS 加一筆（id、名稱、說明、價格、字型檔、CSS）。
 *   繁星、泡泡彩虹：數字改用中文單位（1億 2345萬）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'dmgfont', name: '傷害字體（潘朵拉黑市・字體販賣所）', group: '介面', def: true, seal: true,
    desc: '潘朵拉黑市多一個「字體販賣所」分頁，用龍之鑽石買傷害數字的字體；關掉一律用經典字體' });
  var on = function () { return !T || T.enabled('dmgfont'); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var el = function (id) { return document.getElementById(id); };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n) { return Number(n || 0).toLocaleString(); };
  var LS = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };

  var DIR = 'assets/fonts/dmg/';
  var SEL = function (id) { return 'body.dmgf-' + id + ' #vfx-layer .vfx-dmg:not(.vfx-miss),.dmgf-pv.dmgf-' + id + ' .vfx-dmg'; };
  var CRIT = function (id) { return 'body.dmgf-' + id + ' #vfx-layer .vfx-dmg.vfx-crit .vfx-dmg-value,.dmgf-pv.dmgf-' + id + ' .vfx-dmg.vfx-crit .vfx-dmg-value'; };
  var CC = function (id) { return 'body.dmgf-' + id + ' #vfx-layer .vfx-dmg.vfx-critical .vfx-dmg-value,.dmgf-pv.dmgf-' + id + ' .vfx-dmg.vfx-critical .vfx-dmg-value'; };   // 只有爆擊（不含重擊）
  var TAG = function (id, col) { return 'body.dmgf-' + id + ' #vfx-layer .vfx-dmg .vfx-dmg-tag,.dmgf-pv.dmgf-' + id + ' .vfx-dmg .vfx-dmg-tag{-webkit-text-fill-color:' + col + '!important;color:' + col + '!important}'; };
  // 11-27 Ping：漸層不再直接畫在數字外框，改記在 --dmgf-ink，由字本體那層（.vfx-dmg-ink）畫；光暈記在 --dmgf-glow，由底下那層（.vfx-dmg-glow）用文字陰影畫。
  //   原本每款都用 filter:drop-shadow 疊光暈，每個數字每一幀都要重算；實測 70 個數字同時飄時 14 幀 → 51 幀。
  var GRAD = function (g) { return '--dmgf-ink:' + g + ';-webkit-text-fill-color:transparent!important;color:transparent!important;'; };
  var INK = function (t) { return '<i class="vfx-dmg-glow">' + t + '</i><span class="vfx-dmg-ink">' + t + '</span>'; };
  // 每一款：id、n 名稱、d 說明、price 龍鑽、fam 字型、css(sel, crit) 回傳這款的樣式
  var FONTS = [
    { id: 'honey', n: '蜜糖彈跳', d: '圓胖的糖果字，奶黃、橘、蜜桃粉三色漸層，彈出來再往上飄；爆擊變粉紫藍漸層、抖一下。', price: 5000000, fam: 'honey', css: function (s, c) {
      return s + '{font-family:"afkdmg-honey",sans-serif!important;' + GRAD('linear-gradient(#fffbd1,#ffd54f 35%,#ff9a3c 65%,#ff6f91)') + '-webkit-text-stroke:0!important;text-shadow:none!important;--dmgf-glow:1px 0 0 #4e2a0c,-1px 0 0 #4e2a0c,0 1px 0 #4e2a0c,0 -1px 0 #4e2a0c,0 2px 0 #4e2a0c,0 0 2px #000;animation-name:dmgfPop!important}'
        + c + '{' + GRAD('linear-gradient(#ffe4f7,#f472b6 35%,#c026d3 65%,#818cf8)') + 'animation:dmgfShake .35s ease-out}' + TAG('honey', '#fde68a'); } },
    { id: 'pixel', n: '古都像素', d: '像素字分成白、青、粉、黃四段色帶，粗黑框，直直往上升；爆擊變金橘紅色帶。', price: 5000000, fam: 'pixel', css: function (s, c) {
      return s + '{font-family:"afkdmg-pixel",monospace!important;' + GRAD('linear-gradient(#ffffff 0 28%,#7df9ff 28% 52%,#ff7ad9 52% 76%,#ffe66b 76%)') + '-webkit-text-stroke:2px #000!important;text-shadow:none!important;--dmgf-glow:2px 2px 0 #000;-webkit-font-smoothing:none;animation-name:dmgfRise!important;animation-timing-function:linear!important}'
        + c + '{' + GRAD('linear-gradient(#fff8b0 0 28%,#ffd000 28% 52%,#ff8a00 52% 76%,#ff3d6e 76%)') + '}' + TAG('pixel', '#ffe600'); } },
    { id: 'crystal', n: '水晶之章', d: '冰晶白、淡藍、薰衣草紫、粉紅的漸層字，帶淡藍光，往下掉再小彈兩下；爆擊是金黃到粉紅。', price: 5000000, fam: 'crystal', css: function (s, c) {
      return s + '{font-family:"afkdmg-crystal",monospace!important;font-size:calc(15px + var(--vfx-font-bonus,0px))!important;' + GRAD('linear-gradient(170deg,#ffffff,#bae6fd 35%,#a5b4fc 65%,#f0abfc)') + '-webkit-text-stroke:1px #1e3a8a!important;text-shadow:none!important;--dmgf-glow:0 0 4px #7dd3fc,2px 2px 0 #10204a;animation:dmgfDrop 1.05s ease-out forwards!important}'
        + 'body.dmgf-crystal #vfx-layer .vfx-dmg.vfx-crit,.dmgf-pv.dmgf-crystal .vfx-dmg.vfx-crit{font-size:calc(22px + var(--vfx-font-bonus,0px))!important}'
        + c + '{' + GRAD('linear-gradient(170deg,#fffbe0,#fde68a 35%,#fbbf24 65%,#f472b6)') + '--dmgf-glow:0 0 6px #facc15}' + TAG('crystal', '#fde68a'); } },
    { id: 'horde', n: '部落榮光', d: '金黃、橘、珊瑚紅漸層的奇幻襯線字，往上飄、微微偏一邊；爆擊變橘紅紫漸層，先爆大再縮回。', price: 5000000, fam: 'horde', css: function (s, c) {
      return s + '{font-family:"afkdmg-horde",serif!important;' + GRAD('linear-gradient(#fff3b0,#ffd100 40%,#ff9f1c 70%,#ff5d73)') + '-webkit-text-stroke:0!important;text-shadow:none!important;--dmgf-glow:1px 0 0 #000,-1px 0 0 #000,0 1px 0 #000,0 -1px 0 #000,0 2px 2px #000;animation-name:dmgfDrift!important}'   // 這款字很細，描邊會蓋掉漸層 → 用陰影描黑邊
        + 'body.dmgf-horde #vfx-layer .vfx-dmg.vfx-crit,.dmgf-pv.dmgf-horde .vfx-dmg.vfx-crit{animation:dmgfBurst 1.05s ease-out forwards!important}'
        + c + '{' + GRAD('linear-gradient(#ffe0a3,#ff8a00 40%,#ff3d7f 75%,#c026d3)') + '}' + TAG('horde', '#ffb020'); } },
    { id: 'inferno', n: '地獄烈焰', d: '熔岩金、橘、深紅、暗紫漸層的碑文字，慢慢往上飄；爆擊冒出橘色火光、會閃。', price: 5000000, fam: 'inferno', css: function (s, c) {
      return s + '{font-family:"afkdmg-inferno",serif!important;' + GRAD('linear-gradient(#ffe08a,#ff7b2e 35%,#e11d48 70%,#7e22ce)') + '-webkit-text-stroke:0!important;text-shadow:none!important;--dmgf-glow:1px 0 0 #000,-1px 0 0 #000,0 1px 0 #000,0 -1px 0 #000,0 2px 3px #000;letter-spacing:1px}'
        + c + '{' + GRAD('linear-gradient(#fff4b8,#ffb020 35%,#ff4d00 65%,#ff2a6d)') + '--dmgf-glow:0 0 6px #ff4d00,0 0 12px #ff2200;animation:dmgfFlicker .18s steps(2) 5}' + TAG('inferno', '#ffb020'); } },
    { id: 'stellar', n: '恆星', d: '白、淡紫、天藍、粉紅漸層的襯線字，罩著紫色光暈，旁邊閃著星光；爆擊光暈更亮。', price: 5000000, fam: 'stellar', css: function (s, c) {
      return s + '{font-family:"afkdmg-stellar",serif!important;' + GRAD('linear-gradient(160deg,#ffffff,#e9d5ff 30%,#a5b4fc 60%,#f9a8d4)') + '-webkit-text-stroke:0!important;text-shadow:none!important;--dmgf-glow:0 0 1px #fff,0 0 4px #a855f7,0 2px 2px #2e1065}'
        + s + '::before,' + s + '::after{content:"✦";position:absolute;font-family:sans-serif;color:#fff;-webkit-text-fill-color:#fff;text-shadow:0 0 6px #e9d5ff;pointer-events:none;animation:dmgfTwinkle .5s ease-in-out infinite alternate}'
        + s + '::before{left:-8px;top:-6px;font-size:.5em}' + s + '::after{right:-8px;bottom:-2px;font-size:.4em;animation-delay:.25s}'
        + c + '{' + GRAD('linear-gradient(160deg,#ffffff,#f5d0fe 25%,#e879f9 55%,#818cf8 85%)') + '--dmgf-glow:0 0 2px #fff,0 0 6px #e879f9,0 0 10px #9333ea}' + TAG('stellar', '#f5d0fe'); } },
    { id: 'nova', n: '新星世界', d: '粉紅到淡紫藍的漸層圓體字，白色描邊發光。', price: 5000000, fam: 'nova', css: function (s, c) {
      return s + '{font-family:"afkdmg-nova",sans-serif!important;' + GRAD('linear-gradient(170deg,#ff5fd2 10%,#d18bff 50%,#9cc8ff 90%)') + '-webkit-text-stroke:1.5px #fff!important;text-shadow:none!important;--dmgf-glow:0 0 3px #f0abfc,0 1px 1px #4c1d95}'
        + c + '{' + GRAD('linear-gradient(170deg,#ff2fc1,#b26bff 50%,#6fb2ff)') + '--dmgf-glow:0 0 5px #fff}' + TAG('nova', '#fff0fb'); } },
    { id: 'starry', n: '繁星', d: '紫藍漸層的粗字，數字用中文單位（1億 2345萬），旁邊閃著金色星光。', price: 5000000, fam: 'starry', zh: true, css: function (s, c) {
      return s + '{font-family:"afkdmg-starry",sans-serif!important;' + GRAD('linear-gradient(100deg,#4338ca,#7c3aed 35%,#d946ef 65%,#3b82f6)') + '-webkit-text-stroke:1.5px #fff!important;text-shadow:none!important;--dmgf-glow:0 0 2px #c4b5fd,0 2px 1px #1e1b4b}'
        + s + '::before,' + s + '::after{content:"✦";position:absolute;font-family:sans-serif;color:#fde68a;-webkit-text-fill-color:#fde68a;-webkit-text-stroke:0;pointer-events:none;animation:dmgfTwinkle .45s ease-in-out infinite alternate}'
        + s + '::before{left:-4px;top:-6px;font-size:.5em}' + s + '::after{right:-6px;top:30%;font-size:.4em;animation-delay:.2s}'
        + c + '{' + GRAD('linear-gradient(100deg,#6d28d9,#c026d3 45%,#2563eb)') + '}' + TAG('starry', '#fde68a'); } },
    { id: 'rainbow', n: '泡泡彩虹', d: '粉嫩的彩虹漸層圓體字，像肥皂泡一樣閃著流光；數字用中文單位（1億 2345萬）。', price: 5000000, fam: 'nova', zh: true, css: function (s, c) {
      return s + '{font-family:"afkdmg-nova",sans-serif!important;' + GRAD('linear-gradient(100deg,#ffb3d9,#fff3a8 20%,#b8ffd9 40%,#a8e8ff 60%,#d9b8ff 80%,#ffb3d9)') + '--dmgf-ink-size:200% 100%;-webkit-text-stroke:1.5px rgba(255,255,255,.95)!important;text-shadow:none!important;--dmgf-glow:0 0 3px #fff,0 0 6px #e9d5ff,0 1px 1px #6b21a8;animation-name:dmgfPop!important}'
        + s + '::before{content:"✦";position:absolute;left:-10px;top:-4px;font-size:.55em;font-family:sans-serif;color:#fff;-webkit-text-fill-color:#fff;-webkit-text-stroke:0;text-shadow:0 0 6px #fbcfe8;pointer-events:none;animation:dmgfTwinkle .4s ease-in-out infinite alternate}'
        + c + '{' + GRAD('linear-gradient(100deg,#ff8fc8,#ffe96b 20%,#7dffbf 40%,#7fd8ff 60%,#c49bff 80%,#ff8fc8)') + '--dmgf-ink-size:200% 100%;animation:dmgfShimmer 1s linear infinite}'
        + TAG('rainbow', '#fff0fb'); } },
    // ── 第二批（Ping 11-12 19:17）：只取風格、不搬原版，字型皆 OFL ──
    { id: 'comic', two: true, n: '漫畫爆擊', d: '美式漫畫的粗體字，檸檬黃到橘的漸層、粗黑框、微微歪斜，砰一下彈出；爆擊變粉紅到洋紅、後面爆出放射狀的對話框。', price: 5000000, fam: 'comic', css: function (s, c) {
      return s + '{font-family:"afkdmg-comic",sans-serif!important;' + GRAD('linear-gradient(#fffbb0,#ffe100 40%,#ffa600 75%,#ff6b35)') + '-webkit-text-stroke:0!important;text-shadow:none!important;--dmgf-glow:1px 0 0 #000,-1px 0 0 #000,0 1px 0 #000,0 -1px 0 #000,1px 1px 0 #000,3px 3px 0 #000;letter-spacing:1px;animation-name:dmgfComic!important}'
        + 'body.dmgf-comic #vfx-layer .vfx-dmg.vfx-critical,.dmgf-pv.dmgf-comic .vfx-dmg.vfx-critical{padding:12px 26px;background:radial-gradient(ellipse closest-side,#fff 0 62%,#000 64% 70%,transparent 72%),repeating-conic-gradient(#ffd600cc 0 6deg,transparent 6deg 18deg)!important;background-size:100% 100%,100% 100%!important;-webkit-background-clip:border-box!important;background-clip:border-box!important;border-radius:50%;--dmgf-glow:none}'
        + CC('comic') + '{' + GRAD('linear-gradient(#ffb3d1,#ff2d55 45%,#d6006b 75%,#8b5cf6)') + '-webkit-text-stroke:0!important;--dmgf-glow:1px 0 0 #000,-1px 0 0 #000,0 1px 0 #000,0 -1px 0 #000,2px 2px 0 #000}' + TAG('comic', '#ff2d55'); } },
    { id: 'mecha', two: true, n: '機甲終端', d: '白到冰藍漸層的科技字，從側邊滑出、帶一點殘影；分三級漸層：重擊黃橘、爆擊橘粉、超大爆擊紅紫。', price: 5000000, fam: 'mecha', css: function (s, c) {
      return s + '{font-family:"afkdmg-mecha",sans-serif!important;' + GRAD('linear-gradient(#ffffff,#e2e8f0 40%,#7dd3fc 75%,#a5b4fc)') + '-webkit-text-stroke:0!important;text-shadow:none!important;--dmgf-glow:1px 1px 0 #000,-3px 0 2px #38bdf855;letter-spacing:1px;animation-name:dmgfSlide!important}'
        + 'body.dmgf-mecha #vfx-layer .vfx-dmg.vfx-heavy .vfx-dmg-value,.dmgf-pv.dmgf-mecha .vfx-dmg.vfx-heavy .vfx-dmg-value' + '{' + GRAD('linear-gradient(#fef9c3,#facc15 45%,#f97316)') + '}'
        + CC('mecha') + '{' + GRAD('linear-gradient(#fed7aa,#fb923c 45%,#f43f5e 85%)') + '}'
        + 'body.dmgf-mecha #vfx-layer .vfx-dmg.vfx-critical.dmgf-t3 .vfx-dmg-value,.dmgf-pv.dmgf-mecha .vfx-dmg.vfx-critical.dmgf-t3 .vfx-dmg-value' + '{' + GRAD('linear-gradient(#fecaca,#ef4444 45%,#a21caf 85%)') + '--dmgf-glow:0 0 6px #ef4444}' + TAG('mecha', '#e2e8f0'); } },
    { id: 'ink', two: true, n: '墨韻武俠', d: '毛筆寫的數字，淡紫、紫藤暈到青碧的彩墨，墨邊描黑，暈開後散去；爆擊變朱紅到深紅，旁邊蓋一個「爆」字印章。', price: 5000000, fam: 'ink', css: function (s, c) {
      return s + '{font-family:"afkdmg-ink",serif!important;' + GRAD('linear-gradient(160deg,#c4b5fd,#a78bfa 30%,#5eead4 70%,#e7e5e4)') + '-webkit-text-stroke:0!important;text-shadow:none!important;--dmgf-glow:1px 0 0 #1c1917,-1px 0 0 #1c1917,0 1px 0 #1c1917,0 -1px 0 #1c1917,0 0 4px #000;animation-name:dmgfInk!important}'
        + CC('ink') + '{' + GRAD('linear-gradient(160deg,#f87171,#dc2626 40%,#991b1b 75%,#7c2d12)') + '}'
        + 'body.dmgf-ink #vfx-layer .vfx-dmg.vfx-critical::after,.dmgf-pv.dmgf-ink .vfx-dmg.vfx-critical::after{content:"爆";position:absolute;right:-24px;top:-6px;font-family:"afkdmg-ink",serif;font-size:.55em;line-height:1;color:#fff;-webkit-text-fill-color:#fff;background:#b91c1c;padding:3px;border-radius:3px;transform:rotate(12deg);text-shadow:none;box-shadow:0 0 0 2px #7f1d1d}'
        + 'body.dmgf-ink #vfx-layer .vfx-dmg.vfx-critical .vfx-dmg-tag,.dmgf-pv.dmgf-ink .vfx-dmg.vfx-critical .vfx-dmg-tag{display:none}' + TAG('ink', '#44403c'); } },
    { id: 'element', two: true, n: '元素共鳴', d: '圓胖的粗體字，漸層顏色跟著屬性走：火（金橘紅）、水（冰藍靛）、風（嫩綠青）、地（金黃琥珀）、魔法（粉紫藍）、無屬性（白銀紫）；爆擊外圈發白光。', price: 5000000, fam: 'element', css: function (s, c) {
      var E = { fire: '#ffe08a,#ff8a3d 45%,#ff3d3d', water: '#e0f7ff,#38bdf8 45%,#6366f1', wind: '#eaffd0,#4ade80 45%,#14b8a6', earth: '#fff3b0,#facc15 45%,#d97706', magic: '#fbcfe8,#c084fc 45%,#6366f1', normal: '#ffffff,#e2e8f0 45%,#c4b5fd' };
      var t = s + '{font-family:"afkdmg-element",sans-serif!important;-webkit-text-stroke:2px #1e1b2e!important;text-shadow:none!important;--dmgf-glow:0 2px 0 #1e1b2e;animation-name:dmgfPop!important}';
      Object.keys(E).forEach(function (k) { t += 'body.dmgf-element #vfx-layer .vfx-dmg.dmgf-e-' + k + ',body.dmgf-element #vfx-layer .vfx-dmg.dmgf-e-' + k + ' .vfx-dmg-value,.dmgf-pv.dmgf-element .vfx-dmg.dmgf-e-' + k + ',.dmgf-pv.dmgf-element .vfx-dmg.dmgf-e-' + k + ' .vfx-dmg-value{' + GRAD('linear-gradient(' + E[k] + ')') + '}'; });
      return t + c + '{--dmgf-glow:0 0 4px #fff,0 0 8px #fff8}' + TAG('element', '#fff'); } },
    { id: 'royal', two: true, n: '王者金字', d: '超粗的金屬字，香檳金、琥珀、玫瑰粉到淡紫的漸層，重重落下、震一下；爆擊變得巨大，後面炸開一圈金光。', price: 5000000, fam: 'royal', css: function (s, c) {
      return s + '{font-family:"afkdmg-royal",sans-serif!important;' + GRAD('linear-gradient(#fffbea,#fde68a 25%,#f59e0b 50%,#f472b6 78%,#a78bfa)') + '-webkit-text-stroke:1.5px #3b2300!important;text-shadow:none!important;--dmgf-glow:0 2px 1px #000;animation-name:dmgfSlam!important}'
        + 'body.dmgf-royal #vfx-layer .vfx-dmg.vfx-critical,.dmgf-pv.dmgf-royal .vfx-dmg.vfx-critical{font-size:calc(40px + var(--vfx-font-bonus,0px))!important;--dmgf-glow:0 0 10px #fbbf24,0 0 3px #fff7}'
        + c + '{' + GRAD('linear-gradient(#ffffff,#fef08a 20%,#fb923c 45%,#f43f5e 70%,#8b5cf6)') + '}' + TAG('royal', '#fde68a'); } },
    { id: 'arcade', two: true, n: '街機連段', d: '方正的街機字，白、黃、橘紅到桃紅的漸層，紅黑雙層框；連續打中會在下面數「12 HITS」；爆擊變黃到青的漸層。', price: 5000000, fam: 'arcade', css: function (s, c) {
      return s + '{font-family:"afkdmg-arcade",sans-serif!important;' + GRAD('linear-gradient(#ffffff,#ffe14d 40%,#ff6b6b 70%,#ff3cac)') + '-webkit-text-stroke:1.5px #b91c1c!important;text-shadow:none!important;--dmgf-glow:2px 2px 0 #000,-1px -1px 0 #000;animation-name:dmgfRise!important}'
        + c + '{' + GRAD('linear-gradient(#fff8b0,#ffe600 40%,#7cff6b 70%,#00e5ff)') + '}'
        + '.dmgf-hits{display:none}body.dmgf-arcade #vfx-layer .dmgf-hits,.dmgf-pv.dmgf-arcade .dmgf-hits{display:block;font-size:.5em;color:#ffe600;-webkit-text-fill-color:#ffe600;-webkit-text-stroke:1px #000;letter-spacing:1px;text-align:center}' + TAG('arcade', '#ffe600'); } },
    { id: 'neon', two: true, n: '霓虹賽博', d: '霓虹燈字，青、藍紫到粉紫的漸層，有一點故障般的抖動；爆擊變粉紫到青的漸層、會閃。', price: 5000000, fam: 'neon', css: function (s, c) {
      return s + '{font-family:"afkdmg-neon",sans-serif!important;' + GRAD('linear-gradient(100deg,#e0fbff,#67e8f9 35%,#a78bfa 70%,#f0abfc)') + '-webkit-text-stroke:0!important;text-shadow:none!important;--dmgf-glow:0 0 2px #fff,0 0 6px #22d3ee,0 0 10px #a855f7;animation-name:dmgfGlitch!important}'
        + c + '{' + GRAD('linear-gradient(100deg,#ffffff,#f0abfc 30%,#e879f9 60%,#22d3ee)') + '--dmgf-glow:0 0 2px #fff,0 0 8px #e879f9,0 0 16px #d946ef;animation:dmgfFlicker .14s steps(2) 6}' + TAG('neon', '#a5f3fc'); } },
    { id: 'tier', two: true, n: '暗黑分級', d: '碑文體字，用漸層顏色分傷害等級：一般銀白、重擊天藍到靛、爆擊金黃到琥珀、超大爆擊橘到紅。', price: 5000000, fam: 'inferno', css: function (s, c) {
      return s + '{font-family:"afkdmg-inferno",serif!important;' + GRAD('linear-gradient(#ffffff,#e0e7ff 50%,#c7d2fe)') + '-webkit-text-stroke:0!important;text-shadow:none!important;--dmgf-glow:1px 0 0 #000,-1px 0 0 #000,0 1px 0 #000,0 -1px 0 #000,0 2px 3px #000;letter-spacing:1px}'
        + 'body.dmgf-tier #vfx-layer .vfx-dmg.vfx-heavy .vfx-dmg-value,.dmgf-pv.dmgf-tier .vfx-dmg.vfx-heavy .vfx-dmg-value' + '{' + GRAD('linear-gradient(#dbeafe,#60a5fa 45%,#6366f1)') + '}'
        + CC('tier') + '{' + GRAD('linear-gradient(#fef9c3,#facc15 45%,#f59e0b)') + '}'
        + 'body.dmgf-tier #vfx-layer .vfx-dmg.vfx-critical.dmgf-t3 .vfx-dmg-value,.dmgf-pv.dmgf-tier .vfx-dmg.vfx-critical.dmgf-t3 .vfx-dmg-value' + '{' + GRAD('linear-gradient(#fed7aa,#fb923c 45%,#ef4444)') + '--dmgf-glow:0 0 8px #ea580c}' + TAG('tier', '#e7e5e4'); } }
  ];
  var FBY = {}; FONTS.forEach(function (f) { FBY[f.id] = f; });

  // ── 擁有／使用（全帳號共用：存在 localStorage，跟龍之鑽石一樣不分角色） ──
  var K_OWN = 'afk_dmgfont_own', K_USE = 'afk_dmgfont_use';
  function owned() { try { var a = JSON.parse(LS(K_OWN) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function isOwned(id) { return owned().indexOf(id) >= 0; }
  function using() { var u = LS(K_USE) || ''; return FBY[u] && isOwned(u) ? u : ''; }
  function classic() { var p = P(); return !!(p && p.classicMode); }
  function apply() {
    var b = document.body; if (!b) return;
    FONTS.forEach(function (f) { b.classList.remove('dmgf-' + f.id); });
    var u = on() && !classic() ? using() : '';
    if (u) { css(); b.classList.add('dmgf-' + u); }
  }
  function diaReady() { return typeof W.pandoraGetSharedDiamonds === 'function' && typeof W.pandoraAdjustSharedDiamonds === 'function'; }
  function dia() { try { return Math.max(0, Math.floor(Number(W.pandoraGetSharedDiamonds()) || 0)); } catch (e) { return 0; } }
  function buy(id) {
    var f = FBY[id]; if (!f) return '沒有這款字體。';
    if (isOwned(id)) return '你已經有這款了。';
    if (!diaReady()) return '龍之鑽石帳戶還沒準備好，稍後再試。';
    if (dia() < f.price) return '龍之鑽石不夠（要 ' + fmt(f.price) + ' 顆）。';
    var r = null; try { r = W.pandoraAdjustSharedDiamonds(-f.price) || {}; } catch (e) { r = {}; }
    if (!r.ok) return '扣款失敗，沒有買成。';
    var a = owned(); a.push(id); LS(K_OWN, JSON.stringify(a));
    LS(K_USE, id); apply();
    return '';
  }

  // ── 樣式 ──
  function css() {
    if (el('afk-dmgfont-css')) return;
    var s = document.createElement('style'); s.id = 'afk-dmgfont-css';
    var t = FONTS.map(function (f) { return '@font-face{font-family:"afkdmg-' + f.fam + '";src:url("' + DIR + f.fam + '.woff2?v=1") format("woff2");font-display:swap}'; }).join('');
    t += '@keyframes dmgfPop{0%{transform:translate(-50%,-50%) scale(.35);opacity:0}14%{transform:translate(-50%,-55%) scale(1.25);opacity:1}28%{transform:translate(-50%,-55%) scale(1)}100%{transform:translate(-50%,calc(-180% - 34px)) scale(1);opacity:0}}'
      + '@keyframes dmgfRise{0%{transform:translate(-50%,-50%);opacity:1}75%{opacity:1}100%{transform:translate(-50%,calc(-200% - 34px));opacity:0}}'
      + '@keyframes dmgfDrop{0%{transform:translate(-50%,-150%);opacity:0}18%{transform:translate(-50%,-50%);opacity:1}30%{transform:translate(-50%,-80%)}42%{transform:translate(-50%,-50%)}52%{transform:translate(-50%,-62%)}62%{transform:translate(-50%,-50%)}85%{opacity:1}100%{transform:translate(-50%,calc(-50% - 34px));opacity:0}}'
      + '@keyframes dmgfDrift{0%{transform:translate(-50%,-50%);opacity:1}70%{opacity:1}100%{transform:translate(-20%,calc(-190% - 34px));opacity:0}}'
      + '@keyframes dmgfBurst{0%{transform:translate(-50%,-50%) scale(2.2);opacity:.2}12%{transform:translate(-50%,-50%) scale(1);opacity:1}70%{opacity:1}100%{transform:translate(-30%,calc(-170% - 34px)) scale(1);opacity:0}}'
      + '@keyframes dmgfShake{0%,100%{transform:none}25%{transform:translateX(-3px) rotate(-4deg)}75%{transform:translateX(3px) rotate(4deg)}}'
      + '@keyframes dmgfComic{0%{transform:translate(-50%,-50%) scale(.2) rotate(-12deg);opacity:0}12%{transform:translate(-50%,-55%) scale(1.3) rotate(-6deg);opacity:1}24%{transform:translate(-50%,-55%) scale(1) rotate(-6deg)}100%{transform:translate(10%,calc(-170% - 34px)) scale(1) rotate(-6deg);opacity:0}}'
      + '@keyframes dmgfSlide{0%{transform:translate(-130%,-50%);opacity:0}14%{transform:translate(-50%,-50%);opacity:1}75%{opacity:1}100%{transform:translate(-50%,calc(-160% - 34px));opacity:0}}'
      + '@keyframes dmgfInk{0%{transform:translate(-50%,-50%) scale(1.25);opacity:0;filter:blur(3px)}18%{transform:translate(-50%,-50%) scale(1);opacity:1;filter:blur(0)}70%{opacity:1;filter:blur(0)}100%{transform:translate(-50%,calc(-110% - 34px)) scale(1.15);opacity:0;filter:blur(4px)}}'
      + '@keyframes dmgfSlam{0%{transform:translate(-50%,-190%) scale(1.6);opacity:0}16%{transform:translate(-50%,-50%) scale(1);opacity:1}22%{transform:translate(-46%,-50%)}28%{transform:translate(-54%,-50%)}34%{transform:translate(-50%,-50%)}75%{opacity:1}100%{transform:translate(-50%,calc(-130% - 34px));opacity:0}}'
      + '@keyframes dmgfGlitch{0%{transform:translate(-50%,-50%);opacity:0}8%{transform:translate(-46%,-50%) skewX(-12deg);opacity:1}14%{transform:translate(-54%,-52%) skewX(10deg)}20%{transform:translate(-50%,-55%) skewX(0)}80%{opacity:1}100%{transform:translate(-50%,calc(-170% - 34px));opacity:0}}'
      + '@keyframes dmgfFlicker{50%{opacity:.55}}@keyframes dmgfShimmer{from{background-position:0 0}to{background-position:200% 0}}'
      + '@keyframes dmgfTwinkle{from{opacity:.25;transform:scale(.6)}to{opacity:1;transform:scale(1.15)}}'
      + '@media (prefers-reduced-motion:reduce){[class*="dmgf-"] .vfx-dmg::before,[class*="dmgf-"] .vfx-dmg::after{animation:none!important}}'
      // 預覽：不飄、不消失
      + '.dmgf-pv{position:relative;height:64px;border-radius:8px;background:linear-gradient(#1e3a5f,#0f172a);display:flex;align-items:center;justify-content:center;gap:22px;overflow:hidden}'
      + '.dmgf-pv .vfx-dmg{position:relative!important;left:auto!important;top:auto!important;transform:none!important;animation:none!important;opacity:1!important}'
      + '.dmgf-pv .vfx-dmg.vfx-crit .vfx-dmg-value{animation:none!important}'
      + '[class*="dmgf-"] .vfx-dmg .vfx-dmg-value{position:relative}'
      + '[class*="dmgf-"] .vfx-dmg .vfx-dmg-ink{position:relative;display:inline-block;background:var(--dmgf-ink,none);background-size:var(--dmgf-ink-size,auto);background-position:inherit;-webkit-background-clip:text;background-clip:text}'
      + '[class*="dmgf-"] .vfx-dmg .vfx-dmg-glow{display:block!important;position:absolute;left:0;top:0;font-style:normal;white-space:nowrap;pointer-events:none;background:none;-webkit-text-fill-color:transparent;color:transparent;-webkit-text-stroke:0;text-shadow:var(--dmgf-glow,none)}'
      + '[class*="dmgf-"] .vfx-dmg .vfx-dmg-tag,[class*="dmgf-"] .vfx-dmg .dmgf-hits{text-shadow:var(--dmgf-glow,none)}'
      + '.dmgf-shop{padding:4px 2px;display:flex;flex-direction:column;gap:8px}'
      + '.dmgf-card{border:1px solid #6b21a8;border-radius:10px;background:#0f0a1acc;padding:8px}'
      + '.dmgf-card.on{border-color:#facc15;box-shadow:0 0 0 1px #facc15}'
      + '.dmgf-row{display:flex;align-items:center;gap:8px;margin-top:6px}.dmgf-row .nm{flex:1;min-width:0}.dmgf-row .nm b{color:#f5d0fe;font-size:15px}.dmgf-row .nm span{display:block;font-size:12px;color:#cbd5e1;line-height:1.4}'
      + '.dmgf-row button{min-width:84px;min-height:36px;border-radius:7px;border:1px solid #a855f7;background:#581c87;color:#fdf4ff;font-weight:800;cursor:pointer;padding:0 8px}'
      + '.dmgf-row button.use{background:#14532d;border-color:#22c55e}.dmgf-row button[disabled]{opacity:.45;cursor:not-allowed}'
      + '.dmgf-top{display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#e9d5ff}.dmgf-msg{min-height:18px;font-size:12.5px;color:#fde68a}'
      + '.afk-pd-tabs{display:flex;gap:6px;justify-content:center;margin:4px 0 6px;flex-shrink:0}.afk-pd-tabs button{padding:6px 14px;border-radius:6px;border:1px solid #6b21a8;background:#1e1b2e;color:#d8b4fe;font-weight:700;font-size:14px}'
      + '.afk-bd-tabs button[aria-pressed="true"]{background:#7e22ce;color:#fff;border-color:#c084fc}';
    FONTS.forEach(function (f) { t += f.css(SEL(f.id), CRIT(f.id)); });
    s.textContent = t; document.head.appendChild(s);
  }

  // ── 繁星：中文單位 ──
  function zhNum(n) {
    n = Math.floor(Number(n) || 0);
    if (n >= 1e8) { var a = Math.floor(n / 1e8), b = Math.floor((n % 1e8) / 1e4); return a + '億' + (b ? ' ' + b + '萬' : ''); }
    if (n >= 1e4) { var c = Math.floor(n / 1e4), d = n % 1e4; return c + '萬' + (d ? ' ' + d : ''); }
    return String(n);
  }
  var avg = 0, hits = 0, lastHit = 0;   // 爆擊分級用的近期平均傷害；街機連段的連擊數
  function hookNumber() {
    if (typeof W._vfxNumber !== 'function' || W._vfxNumber._afkDmgf) return typeof W._vfxNumber === 'function';
    var o = W._vfxNumber;
    var nw = function (x, y, dmg, ele, big) {
      var r = o.apply(this, arguments);
      if (!r || ele === 'shield') return r;
      try {
        var cu = using(), u = !!(cu && FBY[cu].zh && document.body.classList.contains('dmgf-' + cu));
        if (cu && FBY[cu].two && ele !== 'miss' && typeof dmg === 'number') {   // 第二批：屬性顏色、爆擊分級、連擊數
          r.classList.add('dmgf-e-' + (ele && /^(fire|water|wind|earth|magic)$/.test(ele) ? ele : 'normal'));
          if (big === 'crit' && avg > 0 && dmg >= avg * 2.5) r.classList.add('dmgf-t3');
          avg = avg ? avg * 0.95 + dmg * 0.05 : dmg;
          if (cu === 'arcade') {
            var nowT = Date.now();
            hits = nowT - lastHit < 1500 ? hits + 1 : 1;
            lastHit = nowT;
            if (hits >= 2) {
              var hs = r.dmCombo || (r.dmCombo = document.createElement('span'));
              hs.className = 'dmgf-hits';
              hs.textContent = hits + ' HITS';
              r.appendChild(hs);
            }
          }
        }   // 用中文單位的字體（繁星、泡泡彩虹）
        if (u && ele !== 'miss' && typeof dmg === 'number' && dmg >= 1e4) {
          r.dmValue.data = zhNum(dmg);
        }
      } catch (e) {}
      return r;
    };
    nw._afkDmgf = true;
    W._vfxNumber = nw;
    try { (0, eval)('_vfxNumber = window._vfxNumber'); } catch (e) {}
    return true;
  }

  // ── 黑市分頁（跟 afk-blooddia 的「商品／血龍鑽兌換」同一排；沒有那排就自己放一排） ──
  var tab = 'market', msg = '';
  function pv(id, extra) {
    var c = id ? ' dmgf-' + id : '';
    var zh = id && FBY[id] && FBY[id].zh, big = zh ? '1億 2345萬' : '123456', nrm = zh ? '2萬 3456' : '23456';
    var two = id && FBY[id] && FBY[id].two;   // 第二批：多一個重擊、顯示屬性顏色／爆擊分級／連擊數
    if (two) return '<div class="dmgf-pv' + c + '"' + (extra || '') + '><div class="vfx-dmg dmgf-e-fire" style="font-size:20px;color:#ff7a45">' + INK(nrm) + (id === 'arcade' ? '<span class="dmgf-hits">7 HITS</span>' : '') + '</div><div class="vfx-dmg vfx-crit vfx-heavy dmgf-e-water" style="font-size:26px;color:#ffd54f"><span class="vfx-dmg-tag">重擊</span><span class="vfx-dmg-value">' + INK('58210') + '</span></div><div class="vfx-dmg vfx-crit vfx-critical dmgf-t3 dmgf-e-wind" style="font-size:32px;color:#ff3b30"><span class="vfx-dmg-tag">爆擊</span><span class="vfx-dmg-value">' + INK(big) + '</span></div></div>';
    return '<div class="dmgf-pv' + c + '"' + (extra || '') + '><div class="vfx-dmg" style="font-size:20px;color:#f1f5f9">' + INK(nrm) + '</div><div class="vfx-dmg vfx-crit vfx-critical" style="font-size:32px;color:#ff3b30"><span class="vfx-dmg-tag">爆擊</span><span class="vfx-dmg-value">' + INK(big) + '</span></div></div>';
  }
  function shopHtml() {
    var u = using();
    var h = '<div class="dmgf-shop"><div class="dmgf-top"><span>🔤 字體販賣所・只換你打出去的傷害數字</span><span>💎 ' + (diaReady() ? fmt(dia()) : '—') + '</span></div>';
    h += '<div class="dmgf-msg" id="dmgf-msg">' + esc(msg) + '</div>';
    h += '<div class="dmgf-card' + (u ? '' : ' on') + '">' + pv('') + '<div class="dmgf-row"><div class="nm"><b>經典</b><span>遊戲原本的傷害字體，永遠免費。</span></div><button type="button" class="use" data-dmgf="use:"' + (u ? '' : ' disabled') + '>' + (u ? '換回' : '使用中') + '</button></div></div>';
    FONTS.forEach(function (f) {
      var own = isOwned(f.id), cur = u === f.id;
      h += '<div class="dmgf-card' + (cur ? ' on' : '') + '">' + pv(f.id) + '<div class="dmgf-row"><div class="nm"><b>' + esc(f.n) + '</b><span>' + esc(f.d) + '</span></div>'
        + (own ? '<button type="button" class="use" data-dmgf="use:' + f.id + '"' + (cur ? ' disabled' : '') + '>' + (cur ? '使用中' : '使用') + '</button>'
          : '<button type="button" data-dmgf="buy:' + f.id + '"' + (diaReady() && dia() >= f.price ? '' : ' disabled') + '>💎 ' + fmt(f.price) + '</button>') + '</div></div>';
    });
    return h + '<div class="gh-sm" style="font-size:11.5px;color:#94a3b8">買一次全帳號共用（所有角色都能用）。「未命中」維持原樣。</div></div>';
  }
  function decorate(div) {
    if (!div || !on() || classic()) return;
    var panel = div.querySelector('.pandora-market-panel'); if (!panel) return;
    css();
    var title = panel.querySelector('.pandora-market-title');
    var tabs = panel.querySelector('.afk-bd-tabs');
    if (!tabs) {
      tabs = document.createElement('div'); tabs.className = 'afk-bd-tabs afk-pd-tabs'; tabs.setAttribute('role', 'tablist');
      tabs.innerHTML = '<button type="button" role="tab" data-pdt="market" aria-pressed="' + (tab === 'market') + '">商品</button>';
      if (title && title.nextSibling) panel.insertBefore(tabs, title.nextSibling); else panel.insertBefore(tabs, panel.firstChild);
    }
    // 11-16：「交易所」改由 afk-trade 提供（寄賣攤，掛在 afk-blooddia 的分頁列），這裡不再放「準備中」的空分頁
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('data-pdt', 'font'); b.textContent = '字體販賣所';
    tabs.appendChild(b);
    tabs.addEventListener('click', function (ev) {   // 按到血龍鑽那邊的分頁 → 我們退回「不是字體頁」
      var t = ev.target.closest('[data-bdtab],[data-pdt]'); if (!t) return;
      if (t.hasAttribute('data-bdtab')) { tab = 'market'; return; }
      ev.stopPropagation(); tab = t.getAttribute('data-pdt'); msg = ''; rerender(div);
    }, true);
    if (tab === 'font') {
      Array.prototype.forEach.call(tabs.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      Array.prototype.forEach.call(panel.children, function (c) { if (c !== title && c !== tabs) c.style.display = 'none'; });
      var box = document.createElement('div'); box.innerHTML = shopHtml(); var pg = box.firstChild; panel.appendChild(pg);
      pg.addEventListener('click', function (ev) {
        var t = ev.target.closest('[data-dmgf]'); if (!t || t.disabled) return;
        var a = t.getAttribute('data-dmgf').split(':');
        if (a[0] === 'buy') {
          var f = FBY[a[1]];
          if (!t.hasAttribute('data-sure')) { t.setAttribute('data-sure', '1'); t.textContent = '確定購買？'; msg = '再按一次確定，花 ' + fmt(f.price) + ' 顆龍之鑽石買「' + f.n + '」。'; var m = el('dmgf-msg'); if (m) m.textContent = msg; return; }
          var e = buy(a[1]); msg = e || ('買好了「' + f.n + '」，已經換上。'); return rerender(div);
        }
        if (a[0] === 'use') { LS(K_USE, a[1] || ''); apply(); msg = a[1] ? '換上「' + FBY[a[1]].n + '」。' : '換回經典字體。'; rerender(div); }
      });
    } else { b.setAttribute('aria-pressed', 'false'); }
  }
  function rerender(div) { try { W.pandoraRenderMarket(div); } catch (e) { console.warn('[AFK-dmgfont]', e); } }
  function hookMarket() {
    if (typeof W.pandoraRenderMarket !== 'function') return false;
    if (W.pandoraRenderMarket._afkDmgf) return true;
    var o = W.pandoraRenderMarket;
    var nw = function (div) { var r = o.apply(this, arguments); try { decorate(div); } catch (e) { console.warn('[AFK-dmgfont] 黑市分頁', e); } return r; };
    nw._afkDmgf = true;
    W.pandoraRenderMarket = nw;
    try { (0, eval)('pandoraRenderMarket = window.pandoraRenderMarket'); } catch (e) {}
    return true;
  }

  W.__afkDmgFont = { FONTS: FONTS, owned: owned, using: using, buy: buy, apply: apply, zhNum: zhNum, on: on, pv: pv };
  if (!on()) return;
  var tries = 0;
  (function boot() {
    var a = hookNumber(), b = hookMarket();
    if (a && b) return;
    if (++tries < 40) setTimeout(boot, 500);
  })();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply); else apply();
  if (typeof W.loadGame === 'function' && !W.loadGame._afkDmgf) {
    var oLoad = W.loadGame;
    W.loadGame = function () { var r = oLoad.apply(this, arguments); setTimeout(function () { try { apply(); } catch (e) {} }, 300); return r; };
    W.loadGame._afkDmgf = true;
  }
  setInterval(function () { try { var b = document.body, u = using(); if (u && !classic() && !b.classList.contains('dmgf-' + u)) apply(); } catch (e) {} }, 5000);
  console.log('[AFK-dmgfont] 已啟用：傷害字體 ' + FONTS.length + ' 款');
})();

}catch(e){try{console.error("[pack] afk-dmgfont.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-matwh.js */
/* ============================================================================
 * afk-matwh.js — 副本材料從倉庫補足（玩家 2026-11-03；外掛開關 matwh，預設開；經典模式不套用）
 *
 *   進副本要交的材料，背包不夠時直接從倉庫拿（只拿差的那幾個，倉庫上鎖的不拿）。顯示的持有數＝背包＋倉庫。
 *   套用的地方：
 *     ‧星途遠征（席琳結晶、夢艷結晶；afk-starroad 呼叫 __afkMatWh）
 *     ‧時空裂痕（龜裂之核 1）、暗夢星迴（龜裂之核 1,000；afk-dreamstar、afk-fix1101 連續挑戰）
 *     ‧黑暗妖精聖地／受詛咒的聖地（死亡騎士之書）、崩壞的長老會議廳（吉爾塔斯的封印）：進場與頭目再臨
 *     ‧需鑰匙的地圖（四軍王之室、底比斯／提卡爾祭壇）：選單進場、「出發」、擊敗後再臨
 *   頭目再臨（打完要再交一個才復活）背包沒有時，一次從倉庫補最多 10 個，免得每打一隻就存一次檔。
 *   寫入照核心倉庫的交易流程：先存角色、再存倉庫，任一步失敗就還原（whTxnSnapshot／whTxnCommit）。
 *   數量讀取：倉庫只讀不改時直接解 _lzGet(whKey())（同 afk-bracelet 的 weaveOwned），1.5 秒快取。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'matwh', name: '副本材料從倉庫補足', group: '遊戲玩法', seal: true,
    desc: '進副本要交的材料（星途遠征、時空裂痕、暗夢星迴、聖地、軍王之室與祭壇的鑰匙）背包不夠時，直接從倉庫補足' });
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var on = function () { var p = P(); return !!(p && !p.classicMode && (!T || T.enabled('matwh'))); };
  var n1 = function (it) { return Math.max(1, Math.floor(Number(it && it.cnt) || 1)); };
  var nm = function (id) { return (DB.items[id] && DB.items[id].n) || id; };
  var sys = function (h) { try { if (typeof logSys === 'function' && !(typeof state !== 'undefined' && state && state.ff)) logSys(h); } catch (e) {} };

  var bag = function (id) { var p = P(); return p ? (p.inv || []).reduce(function (a, i) { return a + (i && i.id === id && !i.lock ? n1(i) : 0); }, 0) : 0; };
  var cache = { at: 0, key: null, m: null };
  var whMap = function () {
    if (!on() || typeof _lzGet !== 'function' || typeof whKey !== 'function') return {};
    var k = whKey(), now = Date.now();
    if (cache.m && cache.key === k && now - cache.at < 1500) return cache.m;
    var m = {};
    try {
      var s = _lzGet(k);
      if (s) {
        var tombs = {}; try { tombs = typeof _whTombsRead === 'function' ? _whTombsRead() : {}; } catch (e) {}
        (JSON.parse(s).items || []).forEach(function (i) { if (i && i.id && !i.lock && !(i.uid != null && tombs[i.uid])) m[i.id] = (m[i.id] || 0) + n1(i); });
      }
    } catch (e) { m = {}; }
    cache = { at: now, key: k, m: m };
    return m;
  };
  var wh = function (id) { return whMap()[id] || 0; };
  var total = function (id) { return bag(id) + wh(id); };
  var flush = function () { cache.m = null; };

  // 讓背包至少有 need 個（從倉庫拿差額；extra＝倉庫夠的話多拿幾個，最多拿到 need＋extra）
  var pull = function (id, need, extra) {
    var p = P(); if (!p || !id) return false;
    var have = bag(id); if (have >= need) return true;
    if (!on() || typeof loadWarehouse !== 'function' || typeof whTxnCommit !== 'function' || typeof whTxnSnapshot !== 'function') return false;
    var w = loadWarehouse(); if (!w || !Array.isArray(w.items)) return false;
    var avail = w.items.reduce(function (a, i) { return a + (i && i.id === id && !i.lock ? n1(i) : 0); }, 0);
    var want = need - have; if (avail < want) return false;
    var n = Math.min(avail, want + Math.max(0, Math.floor(extra || 0)));
    var snap = whTxnSnapshot(), left = n;
    for (var j = w.items.length - 1; j >= 0 && left > 0; j--) {
      var it = w.items[j]; if (!it || it.id !== id || it.lock) continue;
      var c = n1(it), u = Math.min(c, left); left -= u;
      if (c - u <= 0) w.items.splice(j, 1); else it.cnt = c - u;
    }
    try { gainItem(id, n, true, true); } catch (e) { if (typeof whTxnRestore === 'function') whTxnRestore(snap); return false; }
    if (bag(id) < have + n) { if (typeof whTxnRestore === 'function') whTxnRestore(snap); return false; }   // 背包放不下
    var ok = false; try { ok = whTxnCommit(w, snap); } catch (e) { ok = false; }
    flush();
    if (!ok) return false;
    sys('<span class="text-cyan-300">從倉庫取出 ' + nm(id) + ' ×' + n.toLocaleString() + '。</span>');
    try { if (typeof renderTabs === 'function' && !(state && state.ff)) renderTabs(true); } catch (e) {}
    return true;
  };
  var txt = function (id) { var b = bag(id), w = wh(id); return w > 0 ? (b + w).toLocaleString() + '（背包 ' + b.toLocaleString() + '＋倉庫 ' + w.toLocaleString() + '）' : b.toLocaleString(); };
  W.__afkMatWh = { on: on, bag: bag, wh: wh, total: total, pull: pull, txt: txt, flush: flush };
  if (typeof W.saveWarehouse === 'function') {
    var oSave = W.saveWarehouse;
    W.saveWarehouse = function () { flush(); return oSave.apply(this, arguments); };
  }

  var wrap = function (name, fn) {
    var o = W[name]; if (typeof o !== 'function') { console.warn('[AFK-matwh] 找不到 ' + name); return; }
    W[name] = function () { try { if (on()) fn.apply(this, arguments); } catch (e) { console.warn('[AFK-matwh] ' + name, e); } return o.apply(this, arguments); };
    try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  };
  var CORE = 'mat_crack_core';
  // ── 時空裂痕 ──
  wrap('enterRift', function () { var p = P(); if (p.riftRewardMs == null && !(state && state.riftRun)) pull(CORE, 1); });
  if (typeof W.renderRiftEntrance === 'function') {
    var oEnt = W.renderRiftEntrance;
    W.renderRiftEntrance = function (container) {
      var r = oEnt.apply(this, arguments);
      try {
        if (on() && container && wh(CORE) > 0) {
          container.querySelectorAll('div.text-xs').forEach(function (d) { if (/目前持有 \d+/.test(d.innerHTML)) d.innerHTML = d.innerHTML.replace(/目前持有 [\d,]+/, '目前持有 ' + txt(CORE)); });
        }
      } catch (e) {}
      return r;
    };
  }
  // ── 聖地／長老會議廳 ──
  wrap('sanctuaryEnter', function (mapKey, costId) { if (costId) pull(costId, 1); });
  if (typeof W._sanctItemCount === 'function') {
    var oSc = W._sanctItemCount;
    W._sanctItemCount = function (id) { var r = oSc.apply(this, arguments); try { if (on() && (id === 'item_dk_book' || id === 'item_giltas_seal')) r += wh(id); } catch (e) {} return r; };
    try { (0, eval)('_sanctItemCount = window._sanctItemCount'); } catch (e) {}
  }
  wrap('sanctBossRespawnCharge', function () {
    var cost = null; try { cost = SANCT_RESPAWN_COST[mapState.current]; } catch (e) {}
    if (cost) pull(cost, 1, 9);
  });
  // ── 需鑰匙的地圖 ──
  var needKeyOf = function (v) {
    try { for (var c in MAP_CATEGORIES) { var e = (MAP_CATEGORIES[c] || []).find(function (m) { return m.v === v; }); if (e) return e.needKey || null; } } catch (e) {}
    return null;
  };
  var kingKey = function (v) { try { var kr = KING_ROOMS[v]; return kr ? (kr.key || 'item_king_key') : null; } catch (e) { return null; } };
  wrap('changeMap', function (force) {
    if (force) return;
    var el = document.getElementById('map-select'), tgt = el && el.value;
    if (!tgt || tgt === mapState.current) return;
    var k = needKeyOf(tgt); if (k) pull(k, 1);
  });
  wrap('departToLastBattle', function () { var p = P(), k = kingKey(p.lastBattleMap); if (k) pull(k, 1); });
  wrap('settleDeadMobs', function () { if (state && state._kbVictory) { var k = kingKey(mapState.current); if (k) pull(k, 1, 9); } });
  wrap('kbRoomRespawn', function () { var k = kingKey(mapState.current); if (k) pull(k, 1, 9); });
  if (typeof W.mapOptDisabled === 'function') {
    var oDis = W.mapOptDisabled;
    W.mapOptDisabled = function (m) {
      try { if (m && m.needKey && on() && bag(m.needKey) < 1 && wh(m.needKey) > 0) return oDis.call(this, Object.assign({}, m, { needKey: null })); } catch (e) {}
      return oDis.apply(this, arguments);
    };
    try { (0, eval)('mapOptDisabled = window.mapOptDisabled'); } catch (e) {}
  }
})();

}catch(e){try{console.error("[pack] afk-matwh.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-hadesinfo.js */
/* ============================================================================
 * afk-hadesinfo.js — 冥王域說明（玩家 2026-11-03；跟著冥王域開關 hades；經典模式沒有冥王域）
 *
 *   時空裂痕入口的冥王域按鈕下面列出轉生要的東西：
 *     ‧還沒轉生：「收集滿材料（共 6 種）就可轉生」＋六種時空材料各自有沒有、Lv100、要先挑戰過死亡女神。
 *     ‧轉生一次：第二次轉生要的八職業不屈的命運（各有沒有）、二轉決戰、Lv150。
 *   第一次跟死亡女神打完（贏或輸、中途離開都算）：提醒去時空裂痕入口的冥王域轉生，順便寫出還缺哪幾種材料（每個角色提醒一次）。
 *   按冥王域時：缺的材料倉庫裡有就先拿進背包（倉庫補足開關 matwh）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  var on = function () { var p = P(); return !!(p && !p.classicMode && (!T || T.enabled('hades'))); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var DS = W.__afkDreamStarCfg || {};
  var TS = ['afk_ts_contempt_earth', 'afk_ts_contempt_water', 'afk_ts_contempt_wind', 'afk_ts_contempt_fire', 'afk_ts_dark_stardust', 'afk_ts_dream_dust'];
  var FATE = [['royal', '王族'], ['knight', '騎士'], ['elf', '妖精'], ['mage', '法師'], ['dark', '黑暗妖精'], ['dragon', '龍騎士'], ['illusion', '幻術師'], ['warrior', '戰士']];
  var inBag = function (id) { var p = P(); return !!(p && (p.inv || []).some(function (x) { return x && x.id === id && (x.cnt == null || x.cnt > 0); })); };
  var MW = function () { var m = W.__afkMatWh; return m && m.on() ? m : null; };
  var has = function (id) { var m = MW(); return inBag(id) || !!(m && m.wh(id) > 0); };   // 倉庫裡的也算（按冥王域時先拿進背包）
  var nm = function (id) { return (DB.items[id] && DB.items[id].n) || id; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var mark = function (ok) { return ok ? '<span class="text-emerald-300">✓</span>' : '<span class="text-red-400">✗</span>'; };
  var firstDone = function (p) { var r = p && p.afkFinal; return !!(r && !r.pending); };
  var R2 = function () { return W.__afkRebirth2 || null; };

  var info = function () {
    var p = P(); if (!p || !on()) return '';
    if (!(p.rebirth > 0)) {
      var got = TS.filter(has).length;
      return '<div id="afk-hades-info" class="text-xs leading-relaxed bg-slate-950/70 border border-rose-900 rounded p-2 text-slate-200">'
        + '<div class="font-bold text-rose-200">收集滿材料（共 ' + TS.length + ' 種）就可轉生（目前 ' + got + '／' + TS.length + '）</div>'
        + TS.map(function (id) { return mark(has(id)) + ' ' + esc(nm(id)); }).join('、')
        + '<div>另外要 ' + mark((p.lv || 1) >= 100) + ' Lv100、' + mark(firstDone(p)) + ' 先挑戰過死亡女神 席琳（席琳神殿，席琳夢域鏡的世界）。' + (MW() ? '' : '材料要放在背包裡。') + '</div></div>';
    }
    if (p.rebirth === 1) {
      var r = R2(), rec = r && r.rec2 ? r.rec2(p) : null, got2 = FATE.filter(function (f) { return has('afk_fate_' + f[0]); }).length;
      return '<div id="afk-hades-info" class="text-xs leading-relaxed bg-slate-950/70 border border-rose-900 rounded p-2 text-slate-200">'
        + '<div class="font-bold text-rose-200">第二次轉生要：八職業的不屈的命運（目前 ' + got2 + '／8）</div>'
        + FATE.map(function (f) { return mark(has('afk_fate_' + f[0])) + ' ' + f[1]; }).join('、')
        + '<div>另外要 ' + mark(!!(rec && !rec.pending)) + ' 挑戰過二轉決戰（席琳神殿，席琳夢域鏡的世界）、' + mark((p.lv || 1) >= 150) + ' Lv150。不屈的命運在暗夢星迴打頭目取得。</div></div>';
    }
    return '';
  };
  if (typeof W.renderRiftEntrance === 'function') {
    var oEnt = W.renderRiftEntrance;
    W.renderRiftEntrance = function (container) {
      var r = oEnt.apply(this, arguments);
      try { var b = container && container.querySelector('#afk-hades-btn'); if (b && !container.querySelector('#afk-hades-info')) { var h = info(); if (h) b.insertAdjacentHTML('afterend', h); } } catch (e) { console.warn('[AFK-hadesinfo]', e); }
      return r;
    };
  }
  // 按冥王域：缺的材料先從倉庫拿
  var wrapHades = function () {
    if (typeof W.enterHades !== 'function' || W.enterHades.__afkHi) return;
    var o = W.enterHades;
    W.enterHades = function () {
      try {
        var p = P(), MW = W.__afkMatWh;
        // 二轉的材料由確認按鈕一次取齊。這裡只處理一轉。
        if (p && !(p.rebirth > 0) && on() && MW && MW.on() && !(typeof state !== 'undefined' && state && state.riftRun)) {
          TS.forEach(function (id) { if (!inBag(id) && MW.wh(id) > 0) MW.pull(id, 1); });
        }
      } catch (e) {}
      return o.apply(this, arguments);
    };
    W.enterHades.__afkHi = true;
    W.unlockHades = W.enterHades;
  };
  wrapHades(); W.addEventListener('load', wrapHades);

  // 第一次跟死亡女神打完：提醒去冥王域
  var hint = function () {
    var p = P(); if (!p || !on() || p.rebirth > 0) return;
    var r = p.afkFinal; if (!r || r.pending || r.hadesHint) return;
    r.hadesHint = true;
    var miss = TS.filter(function (id) { return !has(id); }).map(nm);
    try {
      logSys('<span class="font-bold" style="color:#fda4af;">⚰️ 不論輸贏，輪迴的門已經為你打開——到「時空裂痕入口」按「冥王域」轉生。</span>'
        + '<span class="text-amber-200">要收集滿 ' + TS.length + ' 種時空材料' + (miss.length ? '（還缺：' + esc(miss.join('、')) + '）' : '（已經集齊）') + '，並到 Lv100。</span>');
    } catch (e) {}
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick, n = 0;
    W.tick = function () {
      var res = oTick.apply(this, arguments);
      if (++n % 10 === 0) { try { hint(); } catch (e) {} }
      return res;
    };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }
  W.__afkHadesInfo = { info: info, hint: hint, TS: TS };
})();

}catch(e){try{console.error("[pack] afk-hadesinfo.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-riftchain.js */
/* ============================================================================
 * afk-riftchain.js — 時空裂痕連續挑戰（玩家 2026-11-03；外掛開關 riftchain，預設開；經典模式沒有）
 *
 *   時空裂痕入口選 1～10 趟按「連續挑戰」：每一趟結束（倒下、撐滿完全通關）自動領取獎勵，1.5 秒後自動再進下一趟，
 *   直到趟數打完、龜裂之核不夠、或你自己離開（切換地圖、撤離）為止。最後一趟結束也會自動領獎。
 *   暗夢星迴不算在這裡（它有自己的連續挑戰：afk-fix1101）。
 *   狀態只放在 state（不存檔）：重新整理就停止。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'riftchain', name: '時空裂痕連續挑戰', group: '遊戲玩法', seal: true,
    desc: '時空裂痕入口可以設定連續挑戰 1～10 趟：每趟結束自動領取獎勵，再自動進下一趟' });
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var on = function () { var p = P(); return !!(p && !p.classicMode && (!T || T.enabled('riftchain'))); };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var MAX = 10, ENTRY = 'town_rift';
  var chain = function () { return S()._afkRiftChain || null; };
  var stop = function (why) {
    var c = chain(); if (!c) return;
    S()._afkRiftChain = null;
    sys('<span class="text-violet-300">時空裂痕連續挑戰結束：完成 ' + c.run + '／' + c.total + ' 趟' + (why ? '（' + why + '）' : '') + '。</span>');
    redraw();
  };
  var redraw = function () { try { var c = document.getElementById('interaction-content'); if (c && c.querySelector('#afk-rc-box') && typeof W.renderRiftEntrance === 'function') { c.innerHTML = ''; W.renderRiftEntrance(c); } } catch (e) {} };
  var claim = function () { var p = P(); if (p && p.riftRewardMs != null && typeof W.claimRiftReward === 'function') { try { W.claimRiftReward(); } catch (e) { console.warn('[AFK-riftchain] claim', e); } } };
  var enter = function () { try { W.enterRift(); } catch (e) { console.warn('[AFK-riftchain] enter', e); } return !!S().riftRun; };

  W.afkRiftChainStart = function () {
    var p = P(); if (!p || !on()) return;
    if (S().riftRun) { sys('<span class="text-amber-300">你已經在時空裂痕裡。</span>'); return; }
    var sel = document.getElementById('afk-rc-n'), n = Math.max(1, Math.min(MAX, Math.floor(Number(sel && sel.value) || 1)));
    try { localStorage.setItem('afk_riftchain_n', String(n)); } catch (e) {}
    claim();
    S()._afkRiftChain = { total: n, run: 0, manual: false };
    if (!enter()) { S()._afkRiftChain = null; return; }
    chain().run = 1;
    sys('<span class="text-violet-300 font-bold">時空裂痕連續挑戰開始：第 1／' + n + ' 趟。</span>');
  };
  W.afkRiftChainStop = function () { stop('你按了停止'); };

  // 自己離開＝停止（切換地圖、撤離）；倒下與完全通關會繼續
  if (typeof W.changeMap === 'function') {
    var oCM = W.changeMap;
    W.changeMap = function (force) {
      try { var c = chain(); if (c && !force && S().riftRun) { var el = document.getElementById('map-select'); if (el && el.value !== mapState.current) c.manual = true; } } catch (e) {}
      return oCM.apply(this, arguments);
    };
    try { (0, eval)('changeMap = window.changeMap'); } catch (e) {}
  }
  if (typeof W.riftEvacuate === 'function') {
    var oEv = W.riftEvacuate;
    W.riftEvacuate = function () { try { var c = chain(); if (c && S().riftRun) c.manual = true; } catch (e) {} return oEv.apply(this, arguments); };
    try { (0, eval)('riftEvacuate = window.riftEvacuate'); } catch (e) {}
  }
  var next = function (tries) {
    var c = chain(); if (!c) return;
    var p = P(); if (!p) { S()._afkRiftChain = null; return; }
    if (S().riftRun) return;
    if (p.dead || (typeof mapState !== 'undefined' && mapState.current !== ENTRY)) {
      if (tries < 5) { setTimeout(function () { next(tries + 1); }, 1500); return; }
      stop('你不在時空裂痕入口'); return;
    }
    claim();
    if (c.run >= c.total) { S()._afkRiftChain = null; sys('<span class="text-violet-300 font-bold">時空裂痕連續挑戰完成：共 ' + c.total + ' 趟。</span>'); redraw(); return; }
    if (!enter()) { stop('沒辦法再進入，龜裂之核可能不夠了'); return; }
    c.run++;
    sys('<span class="text-violet-300 font-bold">時空裂痕連續挑戰：第 ' + c.run + '／' + c.total + ' 趟。</span>');
  };
  if (typeof W.riftEndRun === 'function') {
    var oEnd = W.riftEndRun;
    W.riftEndRun = function () {
      var was = !!S().riftRun, ds = !!S().dreamStar;
      var r = oEnd.apply(this, arguments);
      try {
        var c = chain();
        if (c && was && !ds && !S().riftRun) {
          if (c.manual) stop('你自己離開了時空裂痕');
          else setTimeout(function () { next(0); }, 1500);
        }
      } catch (e) { console.warn('[AFK-riftchain] end', e); }
      return r;
    };
    try { (0, eval)('riftEndRun = window.riftEndRun'); } catch (e) {}
  }

  // 入口：趟數＋按鈕
  if (typeof W.renderRiftEntrance === 'function') {
    var oEnt = W.renderRiftEntrance;
    W.renderRiftEntrance = function (container) {
      var r = oEnt.apply(this, arguments);
      try {
        if (!on() || !container || container.querySelector('#afk-rc-box')) return r;
        var btn = container.querySelector('button[onclick="enterRift()"]'); if (!btn) return r;
        var c = chain(), def = 3; try { def = Math.max(1, Math.min(MAX, Number(localStorage.getItem('afk_riftchain_n')) || 3)); } catch (e) {}
        var opts = ''; for (var i = 1; i <= MAX; i++) opts += '<option value="' + i + '"' + (i === def ? ' selected' : '') + '>' + i + ' 趟</option>';
        var h = '<div id="afk-rc-box" class="flex items-center gap-2 bg-slate-900/70 border border-violet-700 rounded-lg p-2 text-sm text-slate-200">'
          + (c ? '<span class="flex-1">連續挑戰中：第 ' + c.run + '／' + c.total + ' 趟</span><button type="button" class="btn py-1 px-3 font-bold bg-red-950 border border-red-700 text-red-200" onclick="afkRiftChainStop()">停止</button>'
            : '<span class="flex-1">連續挑戰（每趟結束自動領獎、再進下一趟）</span><select id="afk-rc-n" class="bg-slate-800 border border-slate-600 rounded px-1 py-1">' + opts + '</select>'
              + '<button type="button" class="btn py-1 px-3 font-bold bg-violet-800 border border-violet-400 text-white" onclick="afkRiftChainStart()">連續挑戰</button>')
          + '</div>';
        btn.insertAdjacentHTML('afterend', h);
      } catch (e) { console.warn('[AFK-riftchain] ui', e); }
      return r;
    };
  }
  W.__afkRiftChain = { chain: chain, stop: stop, next: next, MAX: MAX };
})();

}catch(e){try{console.error("[pack] afk-riftchain.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-partylead.js */
/* ============================================================================
 * afk-partylead.js — 隊伍換隊長（玩家 2026-11-03；外掛開關 partylead，預設開；經典模式沒有）
 *
 *   傭兵管理（招募傭兵的 NPC 畫面）每位隊員多一顆「當隊長」：那位隊員變成你操作的角色（隊長），
 *   原本的隊長回到那位隊員原本的位置當隊員；其他隊員與順序不變，不用解散再一個一個招募。
 *   做法（全部走核心原本的流程，不直接改存檔）：
 *     1. 每位隊員照「解散」結算經驗（_settleAllyExp，帳本制）並記住喝水／技能設定（snapshotMercPrefs）→ 清空隊伍、存檔、更新僱傭表
 *     2. returnToCharacterSelect（最終存檔、停計時器）→ currentSlot＝新隊長 → loadGame
 *     3. 新隊長照原本順序 toggleAlly 把大家招回來（舊隊長放在新隊長原本的位置）
 *   只能在安全區；離線結算中不能換。招不回來的隊員（模式不同、次元突破者的限制…）照核心原本的提示。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'partylead', name: '隊伍換隊長', group: '遊戲介面', seal: true,
    desc: '傭兵管理畫面可以指定任一隊員當隊長，原本的隊長變成隊員，不用解散重組' });
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var on = function () { var p = P(); return !!(p && !p.classicMode && (!T || T.enabled('partylead'))); };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var inTown = function () { return !!(typeof mapState !== 'undefined' && mapState && String(mapState.current || '').indexOf('town_') === 0); };
  var busy = function () {
    try { if (W.__afk && typeof W.__afk.busy === 'function' && W.__afk.busy()) return true; } catch (e) {}
    try { if (typeof catchupActive === 'function' && catchupActive()) return true; } catch (e) {}
    return false;
  };

  var swap = function (slotN) {
    var p = P(); slotN = String(slotN);
    if (!p || !on()) return { ok: false, msg: '目前不能換隊長。' };
    if (!inTown()) return { ok: false, msg: '只能在安全區換隊長。' };
    if (busy()) return { ok: false, msg: '離線結算中，結束後才能換隊長。' };
    if (typeof state !== 'undefined' && state && (state.riftRun || state.antharas || state._afkFinal)) return { ok: false, msg: '副本裡不能換隊長。' };
    var allies = (p.allies || []).filter(Boolean), idx = -1;
    allies.forEach(function (a, i) { if (String(a._slot) === slotN) idx = i; });
    if (idx < 0) return { ok: false, msg: '這個角色不在隊伍裡。' };
    if (typeof slotSummary === 'function' && !slotSummary(slotN)) return { ok: false, msg: '存檔 ' + slotN + ' 沒有角色。' };
    var oldSlot = String(currentSlot), oldName = p.name || ('存檔 ' + oldSlot), newName = allies[idx]._allyName || ('存檔 ' + slotN);
    var order = allies.map(function (a) { return String(a._slot); }); order[idx] = oldSlot;
    // 1. 照解散結算
    allies.forEach(function (a) {
      try { if (typeof snapshotMercPrefs === 'function') snapshotMercPrefs(a); } catch (e) {}
      try { if (typeof _settleAllyExp === 'function') _settleAllyExp(a, 'dismiss'); } catch (e) {}
    });
    p.allies = [];
    try { saveGame(); } catch (e) {}
    try { if (typeof syncMercenaryEmploymentRegistry === 'function') syncMercenaryEmploymentRegistry(true); } catch (e) {}
    // 2. 換角色
    try { if (W.__afk && W.__afk.stamp) W.__afk.stamp(); } catch (e) {}
    var left = false;
    try { left = (typeof returnToCharacterSelect === 'function') && returnToCharacterSelect(); } catch (e) {}
    if (!left) { try { saveGame(); } catch (e) {} }
    currentSlot = Number(slotN);
    W.loadGame();
    var np = P();
    if (!np || String(currentSlot) !== slotN) return { ok: false, msg: '換隊長失敗：讀不到存檔 ' + slotN + '。' };
    // 新隊長存檔裡留著的舊隊伍先照解散結算清掉（不然下面 toggleAlly 會把同一個人解散掉）
    if ((np.allies || []).length) {
      np.allies.filter(Boolean).forEach(function (a) {
        try { if (typeof snapshotMercPrefs === 'function') snapshotMercPrefs(a); } catch (e) {}
        try { if (typeof _settleAllyExp === 'function') _settleAllyExp(a, 'dismiss'); } catch (e) {}
      });
      np.allies = [];
      try { saveGame(); } catch (e) {}
      try { if (typeof syncMercenaryEmploymentRegistry === 'function') syncMercenaryEmploymentRegistry(true); } catch (e) {}
    }
    // 3. 照原本順序招回來
    var back = 0;
    order.forEach(function (s) {
      try { toggleAlly(s); } catch (e) { console.warn('[AFK-partylead] toggleAlly', e); }
      if ((np.allies || []).some(function (a) { return a && String(a._slot) === s; })) back++;
    });
    var msg = esc(newName) + ' 成為隊長，' + esc(oldName) + ' 回到隊員的位置' + (back < order.length ? '（' + (order.length - back) + ' 名隊員沒有回到隊伍，看上面的訊息）' : '') + '。';
    sys('<span class="text-emerald-300 font-bold">' + msg + '</span>');
    try { updateUI(); renderTabs(true); } catch (e) {}
    return { ok: true, msg: msg, back: back, order: order };
  };
  W.afkPartyLeader = function (slotN) {
    var p = P(); if (!p) return;
    var a = (p.allies || []).find(function (x) { return x && String(x._slot) === String(slotN); });
    if (!a) return;
    var go = function () { var r = swap(slotN); if (!r.ok) sys('<span class="text-red-400">' + esc(r.msg) + '</span>'); };
    var m = '讓 ' + (a._allyName || ('存檔 ' + slotN)) + ' 當隊長？\n你現在的角色會換成他，原本的你回到他的位置當隊員；其他隊員不變。';
    if (W.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '換隊長', message: m, okText: '換隊長', cancelText: '取消', onOk: go });
    else if (confirm(m)) go();
  };

  if (typeof W.renderAllyNPC === 'function') {
    var oR = W.renderAllyNPC;
    W.renderAllyNPC = function (div) {
      var r = oR.apply(this, arguments);
      try {
        if (!on() || !div) return r;
        div.querySelectorAll('button[onclick^="dismissAlly("]').forEach(function (b) {
          var m = /dismissAlly\('([^']+)'\)/.exec(b.getAttribute('onclick') || ''); if (!m || b.parentElement.querySelector('[data-afk-lead]')) return;
          var nb = document.createElement('button');
          nb.type = 'button'; nb.className = 'btn py-1 px-3 text-sm font-bold bg-violet-950 border-violet-700 text-violet-100';
          nb.setAttribute('data-afk-lead', m[1]); nb.textContent = '當隊長';
          nb.addEventListener('click', function (e) { e.stopPropagation(); W.afkPartyLeader(m[1]); });
          b.parentElement.insertBefore(nb, b);
        });
      } catch (e) { console.warn('[AFK-partylead] ui', e); }
      return r;
    };
    try { (0, eval)('renderAllyNPC = window.renderAllyNPC'); } catch (e) {}
  }
  W.__afkPartyLead = { swap: swap };
})();

/* 11-23 Ping：換隊長（或任何換角色）後自動販賣停掉。
 *   原因：state.ticks 換成新角色自己的進度，但核心的自動賣廢品倒數 state._junkSellAt 沒有清，
 *   還停在舊角色的 tick 數（例如 3,399 萬 vs 新角色 3.6 萬）→ 要等很久才會再賣。
 *   做法：讀檔後把倒數清掉讓核心重排；另外每 5 秒檢查一次，倒數離現在太遠（超過 10 分鐘）也清掉。 */
(function () {
  'use strict';
  var W = window;
  var fix = function () { try { if (typeof state !== 'undefined' && state && state._junkSellAt != null && state._junkSellAt - (state.ticks || 0) > 6000) state._junkSellAt = null; } catch (e) {} };
  if (typeof W.loadGame === 'function' && !W.loadGame._afkJunkAt) {
    var oLoad = W.loadGame;
    W.loadGame = function () { var r = oLoad.apply(this, arguments); try { if (typeof state !== 'undefined' && state) state._junkSellAt = null; } catch (e) {} return r; };
    W.loadGame._afkJunkAt = true;
    Object.keys(oLoad).forEach(function (k) { if (!(k in W.loadGame)) W.loadGame[k] = oLoad[k]; });
  }
  setInterval(fix, 5000);
})();

}catch(e){try{console.error("[pack] afk-partylead.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-bossdrain.js */
/* ============================================================================
 * afk-bossdrain.js — 副本裡王倒下時吸走全隊 MP（玩家 2026-11-03；外掛開關 bossdrain，預設開；經典模式不套用）
 *                    ＋隱藏規則：不死系屍爆（開關 hiddenbonus；不寫進小百科、遊戲裡不出現說明）
 *
 * 一、王的殘響（玩家看得到，寫進小百科）
 *   副本與時空裂痕裡，王（頭目）倒下的瞬間，隊伍裡每個角色（你與傭兵，倒下的不算）：
 *     MP ≥ 最大 MP 10%：失去最大 MP 的 10%；
 *     MP ＜ 最大 MP 10%：改失去最大 HP 的 10%（不會因此倒下，最少留 1 HP）。
 *   副本＝時空裂痕（含暗夢星迴）、龍的巢穴／最終決戰（state.antharas、_afkFinal）、軍王之室與底比斯／提卡爾祭壇（KING_ROOMS）、
 *        純頭目房（PURE_BOSS_MAPS：龍的棲息地、受詛咒的聖地、崩壞的長老會議廳）、黑暗妖精聖地、
 *        外掛副本（afk_ 開頭的地圖：星途遠征、幽靈船、異界祭壇、哈汀的時空、謀叛者的低語、哈爾巴斯…；木人場 afk_dummy 除外）。
 *   時空裂痕裡每秒最多一次（同一秒好幾隻王倒下只算一次；2026-11-03 fixE，上一次的 tick 記在 window.__afkDrainAt，不存檔）。
 * 二、隱藏規則：怪物死亡時屍爆，隊伍裡每個角色受到最大 HP 3% 的真實傷害（只在夢域鏡；會倒下；吃符文「骸」的真實傷害減免）。
 *     11-20：改成 2 秒合併、分 5 秒扣完、每秒最多 3%（CB）。
 *     Ping 11-15：原本只有不死系、5%；改成全部怪物（建築與暗夢星迴自爆的那隻除外）、3%。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'bossdrain', name: '王的殘響（副本）', group: '遊戲玩法', seal: true,
    desc: '副本與時空裂痕裡王倒下時，全隊失去最大 MP 10%（MP 不到 10% 的人改失去最大 HP 10%）' });
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var drainOn = function () { var p = P(); return !!(p && !p.classicMode && (!T || T.enabled('bossdrain'))); };
  var hiddenOn = function () { if (W.__afkTestNoCorpse) return false; var p = P(); return !!(p && !p.classicMode && (!T || T.enabled('hiddenbonus'))); };   // 測試瀏覽器預設關（只有 test-fixb 打開）
  var dreamOn = function () { try { return !!(W.__afkDreamHell && W.__afkDreamHell.on()); } catch (e) { return false; } };
  var CFG = { mp: 0.10, hp: 0.10, corpse: 0.03 };
  var SANCT = ['dark_elf_sanctuary', 'cursed_dark_elf_sanctuary', 'collapsed_elder_council_hall'];
  var instance = function () {
    try {
      var st = S(), c = (typeof mapState !== 'undefined' && mapState) ? String(mapState.current || '') : '';
      if (!c || c.indexOf('town_') === 0) return false;
      if (st.riftRun || st.dreamStar || st._afkFinal || st.antharas) return true;
      if (typeof KING_ROOMS !== 'undefined' && KING_ROOMS[c]) return true;
      if (typeof PURE_BOSS_MAPS !== 'undefined' && PURE_BOSS_MAPS.indexOf(c) >= 0) return true;
      if (SANCT.indexOf(c) >= 0) return true;
      return /^afk_/.test(c) && c !== 'afk_dummy';
    } catch (e) { return false; }
  };
  var members = function () {
    var p = P(), out = []; if (!p) return out;
    if (!p.dead && p.hp > 0) out.push(p);
    GiranPartyView.combatAllies(p).forEach(function (a) { if (a && !a._downed && (a.curHp || 0) > 0) out.push(a); });
    return out;
  };
  var clog = function (h) { try { if (!S().ff && typeof logCombat === 'function') logCombat(h, 'enemy'); } catch (e) {} };

  var drain = function () {
    var p = P(), n = 0;
    members().forEach(function (t) {
      var self = t === p, mmp = Math.max(0, Number(t.mmp) || 0), mp = Math.max(0, Number(t.mp) || 0);
      if (mmp > 0 && mp >= mmp * CFG.mp) { t.mp = Math.max(0, mp - Math.floor(mmp * CFG.mp)); n++; return; }
      var mhp = Math.max(1, Number(t.mhp) || 1), cut = Math.floor(mhp * CFG.hp);
      if (self) p.hp = Math.max(1, (Number(p.hp) || 1) - cut); else t.curHp = Math.max(1, (Number(t.curHp) || 1) - cut);
      n++;
    });
    if (n) clog('<span class="font-bold" style="color:#a78bfa">【王的殘響】</span>王倒下的餘波掃過全隊：失去最大 MP 的 ' + Math.round(CFG.mp * 100) + '%（MP 不夠的人改失去最大 HP 的 ' + Math.round(CFG.hp * 100) + '%）。');
  };
  var corpse = function (pct) {
    var p = P(), dead = false; pct = pct || CFG.corpse;
    members().forEach(function (t) {
      if (dead) return;
      var dmg = Math.max(1, Math.floor((Number(t.mhp) || 1) * pct));
      if (typeof W.__afkTrueCut === 'function') { try { dmg = W.__afkTrueCut(t, dmg); } catch (e) {} }
      if (typeof W.__afkShieldEat === 'function') dmg = W.__afkShieldEat(t, dmg);   // 11-18 Ping：一般怪的爆炸先扣護盾
      if (!(dmg > 0)) return;
      if (t === p) { p.hp -= dmg; if (p.hp <= 0 && typeof killPlayer === 'function') { killPlayer(); dead = true; } }
      else { t.curHp -= dmg; if (t.curHp <= 0) { t.curHp = 0; t._downed = true; t._reviveCd = 150; } }
    });
  };

  // 11-20（Ping 13:50）：屍爆改成「2 秒內倒下的合成一次、分 5 秒扣完、每秒最多 3%」——打得快不會被一下炸光
  //   一次的量：第一隻 3%，每多一隻 +0.5%，最多 6%；照樣會倒下、照樣先扣護盾、吃符文「骸」。回村或離開夢域鏡就清掉。
  var CB = { win: 20, dur: 50, first: 0.03, inc: 0.005, cap: 0.06, dps: 0.03, n: 0, until: 0, cur: [] };
  var cbTick = function () {
    var t = Number(S().ticks) || 0;
    if (!hiddenOn() || !dreamOn() || (typeof mapState !== 'undefined' && /^town_/.test(String(mapState.current || '')))) { CB.n = 0; CB.cur.length = 0; return; }
    if (CB.n && t >= CB.until) { var tot = Math.min(CB.cap, CB.first + CB.inc * (CB.n - 1)); CB.cur.push({ ps: tot * 10 / CB.dur, until: t + CB.dur }); CB.n = 0; }
    if (!CB.cur.length || t % 10) return;
    var sum = 0; CB.cur = CB.cur.filter(function (e) { if (e.until > t) { sum += e.ps; return true; } return false; });
    var d = Math.min(CB.dps, sum); if (d > 0 && P() && !P().dead) { corpse(d); CB.pct = (CB.pct || 0) + d; }
  };
  var bindCb = function () { var X = W.__afkProc; if (X && X.on && !bindCb.done) { X.on('tick', cbTick); bindCb.done = true; } };
  bindCb(); W.addEventListener('load', function () { setTimeout(bindCb, 200); });

  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = (typeof mapState !== 'undefined' && mapState.mobs) ? mapState.mobs[idx] : null, was = !!(m && m._dead);
      var r = oKill.apply(this, arguments);
      try {
        if (m && m._dead && !was && !m._afkBd && P()) {
          m._afkBd = true;
          if (m.boss && drainOn() && instance()) {
            // 時空裂痕（玩家 2026-11-03 核准）：同一秒有好幾隻王倒下只算一次殘響（20 分鐘後頭目大量、每秒死 1～2 隻會把全隊一直壓在 1 HP）
            var tk0 = Number(S().ticks) || 0, inRift = !!(S().riftRun && mapState.current === 'rift_battle');
            if (!inRift || !(W.__afkDrainAt != null && tk0 - W.__afkDrainAt < 10 && tk0 >= W.__afkDrainAt)) { if (inRift) W.__afkDrainAt = tk0; drain(); }
          }
          if (m.race !== '建築' && !m._dsBlast && hiddenOn() && dreamOn() && !P().dead) { if (!CB.n) CB.until = (Number(S().ticks) || 0) + CB.win; CB.n++; }   // 11-20：改成 2 秒合併（見 CB）
        }
      } catch (e) { console.warn('[AFK-bossdrain]', e); }
      return r;
    };
  }
  W.__afkBossDrain = { CFG: CFG, CB: CB, instance: instance, drain: drain, corpse: corpse };
})();

}catch(e){try{console.error("[pack] afk-bossdrain.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-charm.js */
/* ============================================================================
 * afk-charm.js — 迷魅術改版（玩家 2026-11-03；外掛開關 charmrework，預設開；經典模式照原版）
 *
 * 一、學習：所有職業都能學（同一本「魔法書(迷魅術)」）
 *     法師、王族 Lv20；其他職業（騎士、妖精、黑暗妖精、幻術士、龍騎士、戰士）Lv40。
 * 二、施放：只能手動施放。MP 200、冷卻 5 秒；同時最多 1 隻被迷魅的怪物；持續 15 分鐘。
 * 三、成功率：v ＝ 魅力 ＋ ⌊智力÷3⌋ ＋ ⌊精神÷5⌋ − 怪物魔防
 *     v 是負數 → 取絕對值；v 大於 100 → 去掉百位數（v mod 100，例：250 → 50、1234 → 34；剛好 100 不變）
 *     先擲 5% 怪物抵抗（一定有），沒抵抗再擲 v% 成功。
 *     頭目（王／首領）：成功率固定 5%。
 *     不能迷魅：帶「不可迷魅」的怪、攻城區、其他玩家角色、終焉的女神與使徒、木人場（afk-training 另擋）。
 * 四、被迷魅的怪物離開敵方、替你作戰（沿用原版的僕人：不會被打、照牠的攻擊速度攻擊）。
 * 五、迷魅頭目：
 *     ‧牠的一般攻擊會波及你方角色：你與每名傭兵受到牠這次造成傷害的 30%
 *     ‧牠會繼續施放自己的技能：傷害型技能同時打到敵人與你方全體（你、傭兵、寵物、召喚物、城堡護衛）；
 *       控制、異常類技能只落在你方全體
 *     ‧每 3 分鐘 15% 機率殺死隊伍中隨機一名角色（含你）；15 分鐘結束時若一個都沒殺，結束時殺一名
 *       被殺的角色不能復活、被送回村莊；傭兵要等你回到村莊才會恢復；被殺的是你 → 迷魅隨之解除
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'charmrework', name: '迷魅術改版', group: '遊戲玩法', seal: true,
    desc: '所有職業都能學迷魅術；成功率看魅力、智力、精神與怪物魔防；可以迷魅頭目（5%），但頭目會反噬你的隊伍' });
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var now = function () { return Number(S().ticks) || 0; };
  var on = function () { var p = P(); return (!T || T.enabled('charmrework')) && !!(p && !p.classicMode); };
  // 規則是否套用（不需要已載入角色：小百科、技能說明用）；已載入經典模式角色時不套用
  var ruleOn = function () { var p = P(); return (!T || T.enabled('charmrework')) && !(p && p.classicMode); };
  var SK = 'sk_charm';
  var CFG = { mp: 200, cdTicks: 50, durTicks: 9000, resist: 5, bossRate: 5, splash: 0.30, killEvery: 1800, killPct: 15,
    lvMain: 20, lvOther: 40, mainCls: { mage: 1, royal: 1 } };
  var clog = function (h, kind) { try { if (!S().ff && typeof logCombat === 'function') logCombat(h, kind || 'magic'); } catch (e) {} };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var mobName = function (m) { return '<span class="' + (typeof getMobColor === 'function' ? getMobColor(m.lv) : '') + '">' + m.n + '</span>'; };

  // ── 成功率公式 ──
  var charmValue = function (cha, int, wis, mr) {
    var v = Math.floor(Number(cha) || 0) + Math.floor((Number(int) || 0) / 3) + Math.floor((Number(wis) || 0) / 5) - Math.floor(Number(mr) || 0);
    if (v < 0) v = -v;
    while (v > 100) v = v % 100;
    return v;
  };
  var rateFor = function (p, t) {
    if (t && t.boss) return CFG.bossRate;
    var d = (p && p.d) || {};
    return charmValue(d.cha, d.int, d.wis, t ? t.mr : 0);
  };
  // 擲骰：回傳 'ok'｜'resist'｜'fail'
  var rollCharm = function (p, t) {
    if (t.boss) return Math.random() * 100 < CFG.bossRate ? 'ok' : 'fail';
    if (Math.random() * 100 < CFG.resist) return 'resist';
    return Math.random() * 100 < rateFor(p, t) ? 'ok' : 'fail';
  };
  var blockedTarget = function (t) {
    if (!t) return '沒有目標。';
    if (t.noCharm) return '這個目標無法被迷魅。';
    if (t.trollPlayer || t._pvpDuelFoe || t._afkFinal || t._afkApostle) return '這個目標無法被迷魅。';
    try { if (typeof isSiegeArea === 'function' && isSiegeArea(mapState.current)) return '攻城區無法使用迷魅術。'; } catch (e) {}
    return '';
  };

  // ── 學習等級：所有職業 ──
  var reqLv = function (cls) { return CFG.mainCls[cls] ? CFG.lvMain : CFG.lvOther; };
  if (typeof W.skillReqLv === 'function') {
    var oReq = W.skillReqLv;
    W.skillReqLv = function (sk, skId) {
      if ((skId === SK || (sk && DB.skills[SK] === sk)) && on()) return reqLv(P().cls);
      return oReq.apply(this, arguments);
    };
  }

  // ── 技能資料：改版時顯示 MP 200 與說明（經典模式照原版） ──
  var DESC = '只能手動施放；冷卻 5 秒、持續 15 分鐘，同時只能有 1 隻僕人。成功率看魅力、智力、精神與目標的魔防（魅力影響最大），目標另有 5% 機率抵抗；對頭目固定 5%。被迷魅的頭目一般攻擊照原本的傷害、同時波及你方角色 30%、施放技能也會打到你方全體，而且可能殺死隊伍中的一名角色；15 分鐘一到迷魅一定解除。';
  try {
    var skd = DB.skills[SK];
    if (skd) {
      var baseMp = skd.mp;
      Object.defineProperty(skd, 'mp', { configurable: true, enumerable: true, get: function () { return ruleOn() ? CFG.mp : baseMp; }, set: function () {} });
      Object.defineProperty(skd, 'desc', { configurable: true, enumerable: true, get: function () { return ruleOn() ? DESC : undefined; }, set: function () {} });
    }
  } catch (e) { console.warn('[AFK-charm] skill data', e); }

  // ── 施放 ──
  var snapMob = function (t) {
    var o = {};
    try {
      Object.keys(t).forEach(function (k) {
        if (k.charAt(0) === '_' || k === 'st') return;
        var v = t[k]; if (typeof v === 'function') return;
        o[k] = v;
      });
      o = JSON.parse(JSON.stringify(o));
    } catch (e) { o = { n: t.n, lv: t.lv, boss: true, hp: t.hp, mr: t.mr, dmg: t.dmg, db: t.db, e: t.e }; }
    o.curHp = o.hp || 1; o.uid = 'afk-charm-' + (t.uid || now()); o._afkCharmSnap = true;
    return o;
  };
  var cast = function () {
    var p = P(), sk = DB.skills[SK];
    if (!p || !sk || (p.skills || []).indexOf(SK) < 0) return;
    if (typeof inAbsBarrier === 'function' && inAbsBarrier()) { sys('絕對屏障期間與世界隔絕，無法行動。'); return; }
    var st = p.statuses || {};
    if (st.silence > 0 || st.magicseal > 0) { sys('你被沉默／魔法封印，無法施放魔法。'); return; }
    if (st.stun > 0 || st.freeze > 0 || st.stone > 0 || st.paralyze > 0 || st.sleep > 0) { sys('你目前無法行動。'); return; }
    var granted = p.grantedSkills && p.grantedSkills.indexOf(SK) >= 0;
    if (!granted && p.lv < reqLv(p.cls)) { sys('等級不足，無法使用此技能。'); return; }
    if ((p.manualCd[SK] || 0) > 0) { sys('技能冷卻中。'); return; }
    if (p.d && p.d.charmOnHit) { sys('裝備斯克巴女皇的魅惑之吻時，迷魅術會改為命中後自動施展。'); return; }
    if (p.charmed) { sys('你已經有一隻被迷魅的僕人了（同時只能有 1 隻）。'); return; }
    var t = (typeof getTarget === 'function') ? getTarget() : null;
    var why = blockedTarget(t); if (why) { sys(why); return; }
    if ((p.mp || 0) < CFG.mp) { sys('MP 不足（需要 ' + CFG.mp + '）。'); return; }
    var mp0 = p.mp;
    p.mp -= CFG.mp;
    p.manualCd[SK] = CFG.cdTicks;
    var r = rollCharm(p, t);
    if (r === 'ok') {
      var idx = mapState.mobs.findIndex(function (m) { return m && m.uid === t.uid; });
      p.buffs = p.buffs || {};
      p.buffs[SK] = Math.ceil(CFG.durTicks / 10);
      p.charmed = {
        skId: SK, n: '迷魅：' + t.n, dmgDice: t.dmg && t.dmg[1] ? t.dmg : [1, 4],
        interval: Math.max(10, Math.floor((t.atkSpd || 2) * 10)), ele: 'none', kind: 'melee',
        hitBonus: (t.hit || 0), proc: null, cd: 10, endTick: now() + CFG.durTicks + 10,
        _afkC: { boss: !!t.boss, el: 0, killed: 0, db: Number(t.db) || 0 }
      };
      if (t.boss) p.charmed._afkMob = snapMob(t);
      clog(mobName(t) + ' 成為你的僕人。' + (t.boss ? '<span class="text-rose-400 font-bold">牠的力量也在侵蝕你的隊伍……</span>' : ''));
      try { if (typeof playSpellFx === 'function') playSpellFx(sk.n, t); } catch (e) {}
      if (idx !== -1) { mapState.mobs[idx] = null; try { renderMobs(); } catch (e) {} }
    } else clog(r === 'resist' ? mobName(t) + ' 抵抗了迷魅術。' : '迷魅術失敗了。', 'miss');
    try { if (typeof manaMasteryRefund === 'function' && (typeof _afkM === 'function' ? _afkM(p, 'i_mana') : p.mastery === 'i_mana')) manaMasteryRefund(mp0 - p.mp); } catch (e) {}
    try { calcStats(); updateUI(); } catch (e) {}
  };
  if (typeof W.manualCast === 'function') {
    var oMC = W.manualCast;
    W.manualCast = function (skId) {
      if (skId !== SK || !on()) return oMC.apply(this, arguments);
      try { if (mapState && mapState.current === 'afk_dummy') return oMC.apply(this, arguments); } catch (e) {}   // 木人場：交給木人場自己擋
      return cast();
    };
  }

  // ── 隊伍 ──
  var party = function () {
    var p = P(), out = []; if (!p) return out;
    if (!p.dead && p.hp > 0) out.push(p);
    GiranPartyView.combatAllies(p).forEach(function (a) { if (a && !a._downed && (a.curHp || 0) > 0) out.push(a); });
    return out;
  };
  var who = function (x) { return x === P() ? '你' : '協力·' + (x._allyName || '傭兵'); };

  // ── 頭目的一般攻擊波及你方角色 30% ──
  if (typeof W.summonAttack === 'function') {
    var oSA = W.summonAttack;
    W.summonAttack = function (sm) {
      var p = P();
      if (!p || !sm || sm !== p.charmed || !sm._afkC || !sm._afkC.boss || !on()) return oSA.apply(this, arguments);
      var before = [];
      try { (mapState.mobs || []).forEach(function (m) { if (m && !m._dead && m.curHp > 0) before.push([m, m.curHp]); }); } catch (e) {}
      // 被迷魅的王，普攻照王原本的傷害（骰＋傷害加值）：暫時把加值算進目標減傷的反向，打完還原
      var db = Number(sm._afkC.db) || 0, adj = [];
      if (db) before.forEach(function (b) { adj.push([b[0], b[0].dr]); b[0].dr = (Number(b[0].dr) || 0) - db; });
      var r;
      try { r = oSA.apply(this, arguments); }
      finally { adj.forEach(function (a) { if (a[1] === undefined) delete a[0].dr; else a[0].dr = a[1]; }); }
      try {
        var dealt = 0;
        before.forEach(function (b) { dealt += Math.max(0, b[1] - Math.max(0, Number(b[0].curHp) || 0)); });
        if (dealt > 0) splash(Math.floor(dealt * CFG.splash), sm);
      } catch (e) { console.warn('[AFK-charm] splash', e); }
      return r;
    };
  }
  var splash = function (dmg, sm) {
    if (!(dmg > 0)) return;
    var p = P(), hit = [];
    party().forEach(function (x) {
      if (x === p) {
        p.hp -= dmg; hit.push('你');
        if (p.hp <= 0 && typeof killPlayer === 'function') killPlayer();
      } else {
        x.curHp -= dmg; hit.push(who(x));
        if (x.curHp <= 0) { x.curHp = 0; x._downed = true; x._reviveCd = 150; }
      }
    });
    if (hit.length) clog('<span class="text-rose-300">' + (sm.n || '僕人') + ' 的攻擊波及了你的隊伍：</span>' + hit.join('、') + (hit.length > 1 ? ' 各' : ' ') + '受到 ' + dmg + ' 點傷害。', 'enemy');
    try { updateUI(); } catch (e) {}
  };

  // ── 頭目繼續施放自己的技能 ──
  var MAGK = ['mag', 'mag2', 'mag3', 'mag4', 'mag5'];
  var HARM = ['stone', 'paralyze', 'silence', 'magicseal', 'freeze', 'sleep', 'scald', 'stun', 'slowatk', 'poison', 'burn', 'bleed', 'frost_breath', 'weaken', 'disease', 'potionfrost', 'foulwater'];
  var castBossSkill = function (sm, mob, sk) {
    var p = P(); if (!p || p.dead) return;
    if (!(sk.dmg || HARM.indexOf(sk.type) >= 0)) return;   // 自我增益、治療、召喚等不放
    // 敵方：傷害型技能也打到畫面上所有敵人
    if (sk.dmg && sk.dmg[1]) {
      var hit = 0;
      (mapState.mobs || []).forEach(function (m, i) {
        if (!m || m._dead || !(m.curHp > 0)) return;
        var d = Math.max(1, (typeof roll === 'function' ? roll(sk.dmg[0], sk.dmg[1]) : sk.dmg[0]) + (Number(sk.db) || 0));
        m.curHp -= d; hit++;
        try { if (typeof mobWake === 'function') mobWake(m); } catch (e) {}
        if (m.curHp <= 0 && typeof killMob === 'function') killMob(i);
      });
      if (hit) { try { renderMobs(); } catch (e) {} }
    }
    // 你方全體
    var skn = sk.skn || '技能', set = (typeof MOB_PARTY_AOE_SKILLS !== 'undefined') ? MOB_PARTY_AOE_SKILLS : null;
    var had = set ? set.has(skn) : true, sk2 = sk.skn ? sk : Object.assign({}, sk, { skn: skn });
    if (set && !had) set.add(skn);
    mob.curHp = mob.hp || 1;
    if (!mob.st) mob.st = (typeof newMobStatus === 'function') ? newMobStatus() : {};
    clog('<span class="text-rose-400 font-bold">【' + esc(mob.n) + '】</span>被迷魅的頭目施放 ' + esc(skn) + '，力量不分敵我地擴散！', 'enemy');
    try { if (typeof castMobMagic === 'function') castMobMagic(mob, sk2); }
    catch (e) { console.warn('[AFK-charm] boss skill', e); }
    finally { if (set && !had) set.delete(skn); }
  };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var bossSkillTick = function (sm) {
    var mob = sm._afkMob; if (!mob) return;
    var cd = mob._magCd || (mob._magCd = {});
    MAGK.forEach(function (mk) {
      var sk = mob[mk]; if (!sk || !(sk.cd > 0)) return;
      if (sk.reqAlign != null) return;
      if (cd[mk] == null) cd[mk] = sk.cd;
      if (--cd[mk] > 0) return;
      cd[mk] = sk.cd;
      if (sk.chance !== undefined && Math.random() > sk.chance) return;
      castBossSkill(sm, mob, sk);
    });
  };

  // ── 頭目反噬：每 3 分鐘 15%；15 分鐘結束時沒殺過就殺一名 ──
  var doomKill = function (sm, reason) {
    var p = P(), list = party(); if (!p || !list.length) return null;
    var v = list[Math.floor(Math.random() * list.length)];
    var nm = (sm && sm.n ? sm.n.replace(/^迷魅：/, '') : '頭目');
    if (sm && sm._afkC) sm._afkC.killed = (sm._afkC.killed || 0) + 1;
    if (v === p) {
      sys('<span class="text-red-500 font-bold">' + esc(nm) + (reason === 'end' ? ' 在迷魅消散的瞬間' : ' 掙脫了片刻的束縛，') + '奪走了你的性命！</span>你被送回村莊，迷魅也隨之解除。');
      var rift = !!S().riftRun;
      p._afkCharmDoomed = true;
      try { if (typeof killPlayer === 'function') killPlayer(); } catch (e) { console.warn('[AFK-charm] kill', e); }
      p._afkCharmDoomed = false;
      p.charmed = null; if (p.buffs) p.buffs[SK] = 0;
      if (!rift && typeof revive === 'function') { try { revive(); } catch (e) { console.warn('[AFK-charm] revive', e); } }
    } else {
      v.curHp = 0; v._downed = true; v._reviveCd = 150; v._afkCharmDoom = true;
      sys('<span class="text-red-500 font-bold">' + esc(nm) + (reason === 'end' ? ' 在迷魅消散的瞬間' : ' 掙脫了片刻的束縛，') + '殺死了' + who(v) + '！</span>這場戰鬥無法再復活牠，要回到村莊才會恢復。');
      try { if (typeof renderSquadPanel === 'function') renderSquadPanel(); } catch (e) {}
    }
    try { updateUI(); } catch (e) {}
    return v;
  };
  var endCharm = function (p, sm) {
    p.charmed = null; if (p.buffs) p.buffs[SK] = 0;
    clog('<span class="text-purple-300">' + esc(sm.n) + '</span> 的迷魅效果結束，消失了。');
  };
  var charmTick = function () {
    var p = P(); if (!p || p.dead) return;
    var sm = p.charmed; if (!sm || !sm._afkC) return;
    var c = sm._afkC;
    c.el = (Number(c.el) || 0) + 1;
    var left = CFG.durTicks - c.el;
    if (left <= 0) {
      endCharm(p, sm);
      if (c.boss && !c.killed) doomKill(sm, 'end');
      return;
    }
    sm.endTick = now() + left + 10;
    if (p.buffs) p.buffs[SK] = Math.ceil(left / 10) + 1;
    if (!c.boss || !on()) return;
    bossSkillTick(sm);
    if (p.charmed !== sm || p.dead) return;
    if (c.el % CFG.killEvery === 0 && Math.random() * 100 < CFG.killPct) doomKill(sm, 'roll');
  };

  // ── 被殺的角色不能復活 ──
  var doomed = function (a) { return !!(a && a._afkCharmDoom); };
  var inTown = function () { try { return String(mapState.current || '').indexOf('town_') === 0; } catch (e) { return false; } };
  if (typeof W.reviveMercenary === 'function') {
    var oRM = W.reviveMercenary;
    W.reviveMercenary = function (slotN) {
      var p = P(), a = p && (p.allies || []).find(function (x) { return x && String(x._slot) === String(slotN); });
      if (doomed(a) && !inTown()) { sys('<span class="text-slate-400">' + esc(a._allyName || '傭兵') + ' 被頭目奪走了性命，這場戰鬥無法復活；回到村莊就會恢復。</span>'); return; }
      return oRM.apply(this, arguments);
    };
  }
  if (typeof W.tryAutoReviveMercScroll === 'function') {
    var oTAR = W.tryAutoReviveMercScroll;
    W.tryAutoReviveMercScroll = function (a) { if (doomed(a) && !inTown()) return false; return oTAR.apply(this, arguments); };
  }
  if (typeof W._reviveAllyDone === 'function') {
    var oRAD = W._reviveAllyDone;
    W._reviveAllyDone = function (a) { if (doomed(a) && !inTown()) return; return oRAD.apply(this, arguments); };
  }
  if (typeof W.reviveDownedMercsAtTown === 'function') {
    var oRDT = W.reviveDownedMercsAtTown;
    W.reviveDownedMercsAtTown = function () {
      try { var p = P(); (p && p.allies || []).forEach(function (a) { if (a) delete a._afkCharmDoom; }); } catch (e) {}
      return oRDT.apply(this, arguments);
    };
  }
  if (typeof W.reviveInPlace === 'function') {
    var oRIP = W.reviveInPlace;
    W.reviveInPlace = function () { var p = P(); if (p && p._afkCharmDoomed) return; return oRIP.apply(this, arguments); };
  }

  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var t0 = now();
      try { return oTick.apply(this, arguments); }
      finally {
        try {
          if (now() !== t0) charmTick();
          var p = P();
          if (p && inTown()) (p.allies || []).forEach(function (a) { if (a && a._afkCharmDoom) { delete a._afkCharmDoom; } });
          if (p && !inTown()) (p.allies || []).forEach(function (a) { if (a && a._afkCharmDoom && !a._downed) { a.curHp = 0; a._downed = true; a._reviveCd = 150; } });
        } catch (e) { console.warn('[AFK-charm] tick', e); }
      }
    };
  }

  W.__afkCharm = { CFG: CFG, on: on, ruleOn: ruleOn, charmValue: charmValue, rateFor: rateFor, rollCharm: rollCharm, reqLv: reqLv, cast: cast, doomKill: doomKill, charmTick: charmTick, splash: splash, castBossSkill: castBossSkill, snapMob: snapMob };
  console.log('[AFK-charm] 迷魅術改版已啟用（所有職業可學、頭目 5%、15 分鐘）');
})();

}catch(e){try{console.error("[pack] afk-charm.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-bossarts.js */
/* ============================================================================
 * afk-bossarts.js — 頭目秘技（玩家 2026-11-03；外掛開關 bossarts，預設開；經典模式不套用）
 *
 *   範圍：副本、席琳夢域鏡、終焉裡的頭目。每隻頭目每 45 秒從下面四招隨機施放一招
 *   （被冰凍、暈眩、石化、沉睡、麻痺、魔法封印、真空時不施放，等解除後再放）。
 *     一、能量粉碎：隨機一名角色魔防 −400，5 秒；魔法屏障（法術或魔法卷軸）擋得下（擋下後屏障消失）
 *     二、汙濁之水：隨機一名角色 AC +400（變差），5 秒；魔法屏障擋得下
 *     三、汙濁之水（全體）：隊伍裡所有角色（你與傭兵）陷入全部負面狀態 3 秒，無法解除
 *     四、恐慌：隨機一名角色陷入全部負面狀態 10 秒，只有魔法相消術能解除
 *   「角色」＝你與傭兵（倒下的不算）。
 *   副本＝時空裂痕（含暗夢星迴）、龍的巢穴／最終決戰、軍王之室與底比斯／提卡爾祭壇（KING_ROOMS）、
 *        純頭目房（PURE_BOSS_MAPS）、黑暗妖精聖地、外掛副本（afk_ 開頭的地圖；木人場除外）——同 afk-bossdrain。
 *   全部負面狀態＝暈眩、冰凍、石化、麻痺、沉睡、沉默、魔法封印、中毒、灼燒、燙傷、邪靈之氣、弱化、疾病、目盲、
 *                藥水霜化、汙濁之水（治癒減半）、緩速、破壞盔甲（沿用核心既有狀態；持續傷害類本身不扣血）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'bossarts', name: '頭目秘技', group: '遊戲玩法', seal: true,
    desc: '副本、席琳夢域鏡、終焉的頭目每 45 秒施放一招：能量粉碎、汙濁之水、汙濁之水（全體）、恐慌' });
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var now = function () { return Number(S().ticks) || 0; };
  var on = function () { var p = P(); return (!T || T.enabled('bossarts')) && !!(p && !p.classicMode); };
  var CFG = { every: 450, mr: 400, ac: 400, shortTicks: 50, allTicks: 30, panicTicks: 100 };
  var KEYS = ['stun', 'freeze', 'stone', 'paralyze', 'sleep', 'silence', 'magicseal', 'poison', 'burn', 'scald', 'evilAura',
    'weaken', 'disease', 'blind', 'potionFrost', 'foulWater', 'slowAtk', 'armorBreak'];
  var ARTS = [
    { k: 'crush', n: '能量粉碎' },
    { k: 'foul', n: '汙濁之水' },
    { k: 'foulAll', n: '汙濁之水（全體）' },
    { k: 'panic', n: '恐慌' }
  ];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var clog = function (h) { try { if (!S().ff && typeof logCombat === 'function') logCombat(h, 'enemy'); } catch (e) {} };
  var mobName = function (m) { return '<span class="' + (typeof getMobColor === 'function' ? getMobColor(m.lv) : '') + '">' + esc(m.n) + '</span>'; };

  // ── 範圍 ──
  var SANCT = ['dark_elf_sanctuary', 'cursed_dark_elf_sanctuary', 'collapsed_elder_council_hall'];
  var instance = function () {
    try {
      var st = S(), c = (typeof mapState !== 'undefined' && mapState) ? String(mapState.current || '') : '';
      if (!c || c.indexOf('town_') === 0) return false;
      if (st.riftRun || st.dreamStar || st._afkFinal || st.antharas) return true;
      if (typeof KING_ROOMS !== 'undefined' && KING_ROOMS[c]) return true;
      if (typeof PURE_BOSS_MAPS !== 'undefined' && PURE_BOSS_MAPS.indexOf(c) >= 0) return true;
      if (SANCT.indexOf(c) >= 0) return true;
      return /^afk_/.test(c) && c !== 'afk_dummy';
    } catch (e) { return false; }
  };
  var dream = function () { try { return !!(W.__afkDreamHell && W.__afkDreamHell.on()); } catch (e) { return false; } };
  var inScope = function () {
    try { var c = String(mapState.current || ''); if (!c || c.indexOf('town_') === 0 || c === 'afk_dummy') return false; } catch (e) { return false; }
    return instance() || dream() || !!S()._afkFinal;
  };

  // ── 隊伍 ──
  var isP = function (x) { return x === P(); };
  var alive = function (x) { return isP(x) ? (!x.dead && x.hp > 0) : (!!x && !x._downed && (x.curHp || 0) > 0); };
  var party = function () { var p = P(); if (!p) return []; return [p].concat(GiranPartyView.combatAllies(p)).filter(function (x) { return x && alive(x); }); };
  var who = function (x) { return isP(x) ? '你' : '協力·' + esc(x._allyName || '傭兵'); };
  var stOf = function (x) { return x.statuses || (x.statuses = {}); };
  var recalc = function (x) {
    try {
      if (isP(x)) { if (typeof calcStats === 'function') calcStats(); }
      else if (typeof _allyLevelRecompute === 'function') _allyLevelRecompute(x);
    } catch (e) {}
  };
  var shielded = function (x) { return !!(x.buffs && (x.buffs.sk_magic_shield || 0) > 0); };
  var useShield = function (x) {   // 與核心魔法屏障擋技能相同：屏障消失，3 秒內不能再放
    x.buffs.sk_magic_shield = 0; if (isP(x)) x.magicShieldCd = 3;
  };

  // ── 能力值：魔防 −400／AC +400 ──
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oRe.apply(this, arguments);
      try {
        var e = (typeof player !== 'undefined') ? player : null, t = now();   // 傭兵重算時 player 會暫時換成那名傭兵
        if (e && e.d) {
          if ((e._afkBaMr || 0) > t) e.d.mr = (Number(e.d.mr) || 0) - CFG.mr;
          if ((e._afkBaAc || 0) > t) e.d.ac = (Number(e.d.ac) || 0) + CFG.ac;
        }
      } catch (e2) {}
      return r;
    };
    try { (0, eval)('recomputeStats = window.recomputeStats'); } catch (e) {}
  }

  // ── 鎖定的負面狀態 ──
  // x._afkBaLock = { until: tick, cancel: true＝只有魔法相消術能解 }
  var applyLock = function (x) {
    var L = x._afkBaLock; if (!L) return;
    var left = L.until - now();
    if (left <= 0 || !alive(x)) { delete x._afkBaLock; return; }
    var st = stOf(x), changed = false;
    KEYS.forEach(function (k) {
      if (!((st[k] || 0) > 0)) changed = true;
      if ((st[k] || 0) < left) st[k] = left;
    });
    if (!(st.poisonTick > 0)) { st.poisonDmg = st.poisonDmg || 0; st.poisonTick = st.poisonTick || 0; }
    if (!st.armorBreakPct) st.armorBreakPct = 50;
    return changed;
  };
  var lock = function (x, ticks, cancel) {
    var L = x._afkBaLock, until = now() + ticks;
    if (L && L.until >= until && (L.cancel || !cancel)) return;   // 已有更久、而且一樣難解的
    x._afkBaLock = { until: Math.max(until, L ? L.until : 0), cancel: L ? (L.cancel && cancel) : !!cancel };
    applyLock(x); recalc(x);
  };
  var clearLock = function (x) {
    if (!x || !x._afkBaLock) return;
    var st = stOf(x);
    KEYS.forEach(function (k) { st[k] = 0; });
    delete x._afkBaLock; recalc(x);
  };
  // 魔法相消術：一次解一人（核心 teamCleanseOne）→ 那人如果中了恐慌，整組解掉
  if (typeof W.teamCleanseOne === 'function') {
    var oTCO = W.teamCleanseOne;
    W.teamCleanseOne = function (kinds) {
      var isCancel = Array.isArray(kinds) && kinds.indexOf('foulWater') >= 0 && kinds.indexOf('freeze') >= 0;
      if (isCancel) {
        var p = P(), panicked = p ? [p].concat(GiranPartyView.combatAllies(p)).filter(function (x) { return x && alive(x) && x._afkBaLock && x._afkBaLock.cancel; }) : [];
        if (panicked.length) {
          var m = panicked[0];
          clearLock(m);
          clog('<span class="text-emerald-300 font-bold">魔法相消術</span>驅散了' + who(m) + '的恐慌！');
          return m;
        }
      }
      return oTCO.apply(this, arguments);
    };
    try { (0, eval)('teamCleanseOne = window.teamCleanseOne'); } catch (e) {}
  }
  if (typeof W.teamHasCurableStatus === 'function') {   // 中了恐慌就算「有得解」：讓傭兵的自動相消會去解
    var oTHC = W.teamHasCurableStatus;
    W.teamHasCurableStatus = function (kinds) {
      if (Array.isArray(kinds) && kinds.indexOf('foulWater') >= 0 && kinds.indexOf('freeze') >= 0) {
        var p = P(); if (p && [p].concat(GiranPartyView.combatAllies(p)).some(function (x) { return x && alive(x) && x._afkBaLock && x._afkBaLock.cancel; })) return true;
      }
      return oTHC.apply(this, arguments);
    };
    try { (0, eval)('teamHasCurableStatus = window.teamHasCurableStatus'); } catch (e) {}
  }

  // ── 施放 ──
  var pick = function () { var l = party(); return l.length ? l[Math.floor(Math.random() * l.length)] : null; };
  var doArt = function (mob, k) {
    var a = ARTS.filter(function (x) { return x.k === k; })[0]; if (!a) return false;
    var head = mobName(mob) + ' 施放<span class="font-bold" style="color:#f472b6;">【' + a.n + '】</span>';
    if (k === 'foulAll') {
      var l = party(); if (!l.length) return false;
      l.forEach(function (x) { lock(x, CFG.allTicks, false); });
      clog(head + '，全隊陷入所有負面狀態 ' + (CFG.allTicks / 10) + ' 秒，無法解除！');
      return true;
    }
    var x = pick(); if (!x) return false;
    if (k === 'panic') {
      lock(x, CFG.panicTicks, true);
      clog(head + '，' + who(x) + '陷入恐慌：所有負面狀態 ' + (CFG.panicTicks / 10) + ' 秒，只有魔法相消術能解除！');
      return true;
    }
    if (shielded(x)) { useShield(x); clog(head + '，被' + who(x) + '的魔法屏障擋了下來。'); return true; }
    if (k === 'crush') { x._afkBaMr = now() + CFG.shortTicks; recalc(x); clog(head + '，' + who(x) + '的魔防 −' + CFG.mr + '（' + (CFG.shortTicks / 10) + ' 秒）！'); }
    else { x._afkBaAc = now() + CFG.shortTicks; recalc(x); clog(head + '，' + who(x) + '的 AC +' + CFG.ac + '（' + (CFG.shortTicks / 10) + ' 秒）！'); }
    return true;
  };
  var busy = function (m) {
    var s = m.st || {};
    return s.freeze > 0 || s.stun > 0 || s.stone > 0 || s.sleep > 0 || s.paralyze > 0 || s.magicseal > 0 || s.vacuum > 0;
  };
  var bossTick = function () {
    if (!on() || !inScope()) return;
    var p = P(); if (!p || p.dead) return;
    var t = now();
    (mapState.mobs || []).forEach(function (m) {
      if (!m || !m.boss || m._dead || !(m.curHp > 0) || m.trollPlayer) return;
      if (m._afkBaAt == null || m._afkBaAt - t > CFG.every) m._afkBaAt = t + CFG.every;
      if (t < m._afkBaAt || busy(m) || p.dead) return;
      m._afkBaAt = t + CFG.every;
      doArt(m, ARTS[Math.floor(Math.random() * ARTS.length)].k);
    });
  };
  // 到期：魔防／AC 還原、鎖定狀態維持
  var upkeep = function () {
    var p = P(); if (!p) return;
    var t = now();
    [p].concat(GiranPartyView.combatAllies(p)).forEach(function (x) {
      if (!x) return;
      if (!alive(x)) { if (x._afkBaLock) delete x._afkBaLock; }
      else if (x._afkBaLock) applyLock(x);
      var re = false;
      if (x._afkBaLock && x._afkBaLock.until - t > CFG.panicTicks) delete x._afkBaLock;   // 讀檔後時間軸重算：不留殘
      if (x._afkBaMr && (x._afkBaMr <= t || x._afkBaMr - t > CFG.shortTicks)) { delete x._afkBaMr; re = true; }
      if (x._afkBaAc && (x._afkBaAc <= t || x._afkBaAc - t > CFG.shortTicks)) { delete x._afkBaAc; re = true; }
      if (re) recalc(x);
    });
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var t0 = now();
      try { return oTick.apply(this, arguments); }
      finally { try { if (now() !== t0) { bossTick(); upkeep(); } } catch (e) { console.warn('[AFK-bossarts] tick', e); } }
    };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }

  // 倒下＝恐慌／汙濁之水（全體）一起結束（11-24 Ping：信念之塔中了全部負面狀態後倒下，原地復活起來還是全身異常、動不了）
  //   倒下的期間遊戲時間停住，upkeep 跑不到「倒下就解除」那一段，鎖定一直留著，復活後又被套回去。
  //   改成：倒下當下、以及任何方式復活之前，都把鎖定拿掉（狀態本身由復活清掉）。
  var dropLock = function (x) { try { if (x && x._afkBaLock) delete x._afkBaLock; } catch (e) {} };
  if (typeof W.killPlayer === 'function') {
    var oKP = W.killPlayer;
    W.killPlayer = function () { var r = oKP.apply(this, arguments); try { var p = P(); if (p && p.dead) dropLock(p); } catch (e) {} return r; };
    try { (0, eval)('killPlayer = window.killPlayer'); } catch (e) {}
  }
  ['reviveInPlace', 'revive', '_reviveAllyDone'].forEach(function (fn) {
    var o = W[fn]; if (typeof o !== 'function') return;
    W[fn] = function (ally) { try { dropLock(fn === '_reviveAllyDone' ? ally : P()); } catch (e) {} return o.apply(this, arguments); };
    try { (0, eval)(fn + ' = window.' + fn); } catch (e) {}
  });

  W.__afkBossArts = { CFG: CFG, KEYS: KEYS, ARTS: ARTS, on: on, inScope: inScope, instance: instance, doArt: doArt, lock: lock, clearLock: clearLock, bossTick: bossTick, upkeep: upkeep };
})();

}catch(e){try{console.error("[pack] afk-bossarts.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-reflectcap.js */
/* ============================================================================
 * afk-reflectcap.js — 血壁空間（反彈）減弱（玩家 2026-11-03 核准上線；開關 reflectcap，預設開；經典模式不套用）
 *
 * 核心 reflectWallOnDamage（js/04:1801）：怪物張開血壁空間（吉爾塔斯的反擊屏障、夢域鏡王登場的 1 秒反彈、四龍的龍鱗反射…）時，
 * 打過去的傷害原數彈回打的人。實測 11-01 存檔在時空裂痕 30 分被吉爾塔斯一秒彈十幾下、滿血歸零（NOTES-fixD）。
 * 改成：
 *   ‧反彈的傷害 −30%（×0.7，無條件捨去）；
 *   ‧同一隻怪每秒最多反彈 5 次（第 6 下起這一秒不反彈）；
 *   ‧同一個角色（你或傭兵）每秒被反彈的總量最多是他最大 HP 的 20%（超過的部分不反彈）。
 *   「每秒」＝遊戲時間 10 下（state.ticks / 10 取整）。免疫型的血壁（block：恐怖的面貌、夢域小怪出生免疫）不受影響、照舊。
 * 作法：包 reflectWallOnDamage（最外層，排在 afk-arts、afk-dreamhell、afk-training 之後），只改傳進去的傷害；
 *   這一下不反彈時，暫時拿掉怪物的 _reflectWall 再呼叫原函式（反擊屏障等其他判定照跑），呼叫完放回去。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'reflectcap', name: '血壁空間減弱', group: '遊戲玩法', seal: true,
    desc: '怪物反彈的傷害 −30%；同一隻怪每秒最多反彈 5 次；每個角色每秒被反彈的總量最多是自己最大 HP 的 20%' });
  var CFG = { mult: 0.7, perSec: 5, hpCap: 0.20 };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var on = function () { var p = P(); return !!(p && !p.classicMode && !W.__afkTestNoReflectCap && (!T || T.enabled('reflectcap'))); };   // __afkTestNoReflectCap：只給測試用（量反彈精確數字的測試）
  var sec = function () { return Math.floor(((typeof state !== 'undefined' && state && state.ticks) || 0) / 10); };
  var taken = new WeakMap();   // 角色 → { s: 秒, sum: 這一秒已反彈 }
  var matches = function (rw, kind) {
    if (!rw || rw.block) return false;
    var k = rw.kind === 'all' ? kind : rw.kind;
    return k === kind || (k === 'phys' && (kind === 'melee' || kind === 'ranged'));
  };
  if (typeof W.reflectWallOnDamage !== 'function') { try { console.warn('[AFK-reflectcap] 找不到 reflectWallOnDamage，未啟用'); } catch (e) {} return; }
  var o = W.reflectWallOnDamage;
  W.reflectWallOnDamage = function (mob, dmg, kind, ally) {
    var plan = null;   // null＝照原本；{ v }＝改成反彈 v；{ skip }＝這一下不反彈
    try {
      var rw = mob && mob._reflectWall, t = (typeof state !== 'undefined' && state) ? state.ticks : 0;
      if (on() && dmg > 0 && matches(rw, kind) && t <= rw.until && mob.curHp > 0 && !mob._dead) {
        var who = ally || P(), s = sec();
        var c = mob._afkRwCap; if (!c || c.s !== s) c = mob._afkRwCap = { s: s, n: 0 };
        var g = taken.get(who); if (!g || g.s !== s) { g = { s: s, sum: 0 }; taken.set(who, g); }
        var room = Math.max(0, Math.floor((Number(who.mhp) || 0) * CFG.hpCap) - g.sum);
        var v = Math.min(Math.floor(dmg * CFG.mult), room);
        if (c.n >= CFG.perSec || !(v > 0)) plan = { skip: rw };
        else { c.n++; g.sum += v; plan = { v: v }; }
      }
    } catch (e) { plan = null; }
    if (!plan) return o.apply(this, arguments);
    if (plan.v) return o.call(this, mob, plan.v, kind, ally);
    mob._reflectWall = null;
    try { return o.call(this, mob, dmg, kind, ally); } finally { if (!mob._reflectWall) mob._reflectWall = plan.skip; }
  };
  try { (0, eval)('reflectWallOnDamage = window.reflectWallOnDamage'); } catch (e) {}
  W.__afkReflectCap = { CFG: CFG, on: on };
})();

}catch(e){try{console.error("[pack] afk-reflectcap.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-petbite.js */
/* ============================================================================
 * afk-petbite.js — 寵物「傷口撕咬」（玩家 2026-11-03 核准上線；開關 petbite，預設開；經典模式不套用）
 *
 * 寵物的一般攻擊（petAttackOnce 沒帶技能名；熊貓爆擊、勾爪這類技能追擊不算）、以及寵物施放的傷害法術（2026-11-05 起，範圍法術每個目標各一層）
 *   打中怪物時，替那隻怪疊 1 層「傷口撕咬」：
 *   每層 AC +5（更容易被命中）、魔防 −5（最低到 0）、火水風地四種屬性抗性各 −1；最多 5 層。
 *   持續 5 秒，每次打中都重新計時；5 秒內沒被寵物打中，所有層數一起消失（還原時照實際扣掉的量加回）。
 *   可以和暈眩弱化（afk-mech1031 六）、王暈眩破綻等疊加——作法同暈眩弱化：直接改怪物的 ac／mr／res*，記住扣了多少，到期加回。
 * 判定「打中」：包 petAttackOnce，在它的命中分支呼叫 _petAfterDamage(target) 時記一層（未命中不會呼叫）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'petbite', name: '寵物傷口撕咬', group: '遊戲玩法', seal: true,
    desc: '寵物一般攻擊或法術打中怪物時疊 1 層：AC +5、魔防 −5、火水風地抗性 −1，最多 5 層，持續 5 秒（打中就重新計時）' });
  var CFG = { max: 5, ac: 5, mr: 5, res: 1, dur: 50 }, RES4 = ['resFire', 'resWater', 'resWind', 'resEarth'];
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var on = function () { var p = P(); return !!(p && !p.classicMode && (!T || T.enabled('petbite'))); };
  var tk = function () { return (typeof state !== 'undefined' && state && Number(state.ticks)) || 0; };
  var add = function (m) {
    if (!m || m._dead || !(m.curHp > 0)) return;
    var w = m._afkPetBite || (m._afkPetBite = { n: 0, until: 0, mr: 0 });
    w.until = tk() + CFG.dur;
    if (w.n >= maxN()) return;
    w.n++;
    m.ac = (Number(m.ac) || 0) + CFG.ac;
    var mr = Number(m.mr) || 0, cut = Math.min(CFG.mr, Math.max(0, mr)); m.mr = mr - cut; w.mr += cut;
    RES4.forEach(function (k) { m[k] = (Number(m[k]) || 0) - CFG.res; });
  };
  var expire = function (m, force) {
    var w = m && m._afkPetBite; if (!w || !w.n || (!force && tk() <= w.until)) return;
    m.ac = (Number(m.ac) || 0) - CFG.ac * w.n;
    m.mr = (Number(m.mr) || 0) + w.mr;
    RES4.forEach(function (k) { m[k] = (Number(m[k]) || 0) + CFG.res * w.n; });
    m._afkPetBite = null;
  };
  // 大絕第三版：靈契使「靈契號令」期間上限 ×2；「契約審判」一次疊滿
  var maxN = function () { var k = 1; try { k = W.__afkBiteCapMult ? Math.max(1, Number(W.__afkBiteCapMult()) || 1) : 1; } catch (e) {} return CFG.max * k + (W.__afkBiteCapAdd ? Math.max(0, Number(W.__afkBiteCapAdd()) || 0) : 0); };   /* 寵物第三版：分支、能力可以加上限 */
  var fill = function (m) { if (!on()) return; var guard = 0; while (m && !m._dead && m.curHp > 0 && (!m._afkPetBite || m._afkPetBite.n < maxN()) && guard++ < 50) add(m); };
  var cur = null;   // 正在結算的寵物一般攻擊
  if (typeof W.petAttackOnce === 'function') {
    var oA = W.petAttackOnce;
    W.petAttackOnce = function (p, d, target, forceCrit, addDmg, skName) {
      var prev = cur; cur = (!skName && on()) ? { t: target } : null;
      try { return oA.apply(this, arguments); } finally { cur = prev; }
    };
    try { (0, eval)('petAttackOnce = window.petAttackOnce'); } catch (e) {}
  }
  // 寵物施放的法術打中也算（玩家 2026-11-05 14:31）：petCastSkill 的傷害型法術對每個目標各呼叫一次 _petAfterDamage → 每個目標各疊 1 層
  var spell = 0;
  if (typeof W.petCastSkill === 'function') {
    var oS = W.petCastSkill;
    W.petCastSkill = function () {
      spell += on() ? 1 : 0;
      try { return oS.apply(this, arguments); } finally { if (spell > 0) spell--; }
    };
    try { (0, eval)('petCastSkill = window.petCastSkill'); } catch (e) {}
  }
  if (typeof W._petAfterDamage === 'function') {
    var oAf = W._petAfterDamage;
    W._petAfterDamage = function (m) {
      try { if (cur && m && m === cur.t) { cur = null; add(m); } else if (spell > 0 && m) add(m); } catch (e) {}
      return oAf.apply(this, arguments);
    };
    try { (0, eval)('_petAfterDamage = window._petAfterDamage'); } catch (e) {}
  }
  if (typeof W.tick === 'function') {
    var oT = W.tick;
    W.tick = function () {
      var r = oT.apply(this, arguments);
      try { var ms = (typeof mapState !== 'undefined' && mapState.mobs) || []; for (var i = 0; i < ms.length; i++) if (ms[i] && ms[i]._afkPetBite) expire(ms[i], !on()); } catch (e) {}
      return r;
    };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }
  W.__afkPetBite = { CFG: CFG, on: on, add: add, expire: expire, fill: fill, max: maxN };
})();

}catch(e){try{console.error("[pack] afk-petbite.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-starweaver.js */
/* ============================================================================
 * afk-starweaver.js — 稱號「織星者」（玩家 2026-11-04 03:14 定案；外掛開關 starweaver，預設開；經典模式沒有）
 *
 *   下面條件「同時」全部達成時自動得到，得到後永久保留（player.afkStarWeaver = { at }）：
 *     1. 七座城都是你的（統一天下：afk-castle-guards unified）
 *     2. 冒險者公會 S 級（afk-hunter isS）
 *     3. 遠征位階「上位者」（afk-expedition rank ≥ 4）
 *     4. 至少一個地區的村長（afk-village chiefOf）
 *     5. 密奧之卡全部點亮，而且全部升到最高階（馬賽；afk-mio 每張 stage ≥ 3）
 *     6. 擁有織羽手環（afk_brace_weave_3；背包、身上、倉庫任一，afk-bracelet weaveOwned）
 *     7、8. 隱藏稱號「政治手腕」「知曉歷史」（afk-village __afkTitles.has）
 *     9. 轉生過（rebirth ≥ 1）
 *    10. 日輪聖甲蟲滿級（afk-scarab lv ≥ 100）
 *    11. 變身卡冊（神話、天上、時空；afk-card-codex）全部點亮而且全部 7 星
 *        ※ 不含變身收集冊（afk-poly-codex 的普通／銀／金）：「點亮＋星數」是卡冊的規則
 *    12. 星途遠征打通：跟守衛強化「星途意志」同一個判斷（目前世界的星門次數用完，或兩項基本能力 200；afk-guardup starDone）
 *    13. 身上裝滿 6 件至高的支配（relicEvo；afk-relicplus 同時最多只能裝 6 件，所以「全身」＝裝滿這 6 件，部位不限）
 *   任一個系統被關掉（外掛開關）時，那一條算沒達成。
 *   檢查：每 5 秒（補跑離線時不檢查），還沒得到才檢查；得到時系統訊息通知。
 *   效果：目前只有稱號（狀態列、小百科席琳分頁的條件清單）。之後的新難度會用到（window.__afkStarWeaver.has）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'starweaver', name: '稱號：織星者', group: '遊戲內容', seal: true,
    desc: '隱藏稱號' });
  var on = function () { return !T || T.enabled('starweaver'); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var classic = function (p) { return !!(p && p.classicMode); };
  var tryB = function (f) { try { return !!f(); } catch (e) { return false; } };
  var EVO_N = 6;   // afk-relicplus EVO_MAX_EQUIP

  var evoCount = function (p) {
    var n = 0; Object.keys((p && p.eq) || {}).forEach(function (k) { var e = p.eq[k], d = e && DB.items[e.id]; if (d && d.relicEvo != null) n++; });
    return n;
  };
  var cardAll = function (p) {
    var A = W.AFK_CARD_ASCENSION, C = W.AFK_CARD_CODEX; if (!A || !A.catalog || !C || !C.bonusOf) return false;
    if (T && !T.enabled('card-ascension')) return false;
    var all = 0; ['mythic', 'celestial', 'spacetime'].forEach(function (t) { all += (A.catalog[t] || []).length; });
    var b = C.bonusOf(p); return all > 0 && b.lit >= all && b.full >= all;
  };
  var mioAll = function (p) {
    var M = W.__afkMio; if (!M || !M.CARDS || (T && !T.enabled('mio'))) return false;
    var top = 3, cards = (p.afkMio && p.afkMio.cards) || {};
    return M.CARDS.length > 0 && M.CARDS.every(function (c, i) { return (Number(cards[i]) || 0) >= top; });
  };
  var starDone = function (p) {
    var G = W.__afkGuardUp; if (G && G.starDone) return G.starDone(p);
    var SR = W.__afkStarRoad; if (!SR || !SR.store || !SR.worldOf || !SR.CFG) return false;   // 守衛強化關掉時：同一套判斷自己算
    var w = SR.worldOf(p), cap = Number(SR.CFG.cap[w]) || 0;
    return (cap > 0 && (Number(SR.store(p).pts[w]) || 0) >= cap) || !!(SR.noDrop && SR.noDrop(p));
  };
  // [id, 玩家看到的條件, 判斷]；倉庫要讀存檔的那條放最後
  var CONDS = [
    ['reborn', '轉生過（一轉以上）', function (p) { return Number(p.rebirth) > 0; }],
    ['castles', '七座城都是你的（統一天下）', function (p) { var C = W.__afkCastleGuards; return !!(C && C.unified && C.unified()); }],
    ['hunter', '冒險者公會 S 級', function (p) { var H = W.__afkHunter; return !!(H && H.isS && H.isS(p)); }],
    ['exped', '遠征位階「上位者」', function (p) { return !!W.__afkExpedition && (!T || T.enabled('expedition')) && !!p.afkExped && Number(p.afkExped.rank) >= 4; }],
    ['chief', '至少一個地區的村長', function (p) { var V = W.__afkVillage; return !!(V && V.on && V.on() && V.chiefOf && V.chiefOf(p)); }],
    ['politics', '隱藏稱號「政治手腕」', function (p) { var Ti = W.__afkTitles; return !!(Ti && Ti.has && Ti.has('politics', p)); }],
    ['history', '隱藏稱號「知曉歷史」', function (p) { var Ti = W.__afkTitles; return !!(Ti && Ti.has && Ti.has('history', p)); }],
    ['mio', '密奧之卡全部點亮，而且全部升到最高階（馬賽）', mioAll],
    ['scarab', '日輪聖甲蟲升到 100 級', function (p) { var SC = W.__afkScarab; return !!SC && (!T || T.enabled('scarab')) && !!p.afkScarab && Number(p.afkScarab.lv) >= 100; }],
    ['cards', '變身卡冊（神話、天上、時空）全部點亮，而且全部 7 星', cardAll],
    ['starroad', '星途遠征打通（目前世界的星門次數用完，或兩項基本能力已達 200）', starDone],
    ['relic', '身上裝滿 ' + EVO_N + ' 件至高的支配', function (p) { return evoCount(p) >= EVO_N; }],
    ['weave', '擁有織羽手環（背包、身上或倉庫）', function (p) { var B = W.__afkBracelet; return !!(B && B.weaveOwned && p === P() && B.weaveOwned() > 0); }]
  ];
  var has = function (p) { p = p || P(); return !!(p && on() && !classic(p) && p.afkStarWeaver && p.afkStarWeaver.at); };
  var progress = function (p) {
    p = p || P(); if (!p) return [];
    return CONDS.map(function (c) { return { id: c[0], n: c[1], ok: !classic(p) && tryB(function () { return c[2](p); }) }; });
  };
  var allMet = function (p) { if (!p || classic(p)) return false; for (var i = 0; i < CONDS.length; i++) if (!tryB(function () { return CONDS[i][2](p); })) return false; return true; };
  var check = function (quiet) {
    var p = P(); if (!p || !on() || classic(p) || has(p)) return false;
    if (!allMet(p)) return false;
    p.afkStarWeaver = { at: Date.now() };
    if (!quiet) try { logSys('<span class="font-bold" style="color:#c4b5fd;">✦ 你得到了稱號「織星者」。</span><span class="afk-lore">「七座城、每一處村落、每一顆星都記得你的名字——你把它們織成了同一片夜空。」</span>'); } catch (e) {}
    try { saveGame(); } catch (e) {}
    return true;
  };
  var last = 0;
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var r = oTick.apply(this, arguments);
      try { if (!S().ff) { var now = Date.now(); if (now - last >= 5000) { last = now; check(); } } } catch (e) {}
      return r;
    };
  }
  W.__afkStarWeaver = { CONDS: CONDS, EVO_N: EVO_N, has: has, progress: progress, allMet: allMet, check: check, evoCount: evoCount, on: on };
  console.log('[AFK-starweaver] 已啟用：稱號「織星者」');
})();

}catch(e){try{console.error("[pack] afk-starweaver.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-carve.js */
/* ============================================================================
 * afk-carve.js — 刻印與印記 第二版（玩家 2026-11-04 04:44 定案；設計稿 docs/engrave-design.md；外掛開關 carve，預設開；經典模式沒有）
 *
 *   NPC：歐瑞村莊 刻印師「邪迪克爾」。舊的「刻印」欄位已改名「遠征徽記」（afk-expedition 的 eq.engrave／afkEngrave），
 *   這裡全部改用 it.afkCarve，不會撞名。
 *
 *   一、孔位：武器（主手）、盔甲、頭盔、手套、長靴、斗篷，每件 1 孔，全身最多 6 個；同一種刻印全身最多算 2 個。
 *       it.afkCarve = { k: 刻印種類, lv: 1～5, dir: null｜'you'｜'kun'｜'mi', s: 0～5（印記等級，0＝還是刻印）}
 *       成長：空孔 → 刻印 Lv1～5（7 種挑一種）→ 選方向升成印記 Lv1～5（尤／鯤／彌）。升級一定成功。
 *   二、7 種刻印（Lv1～5）：血咒、暗棲、蝕毒、井泉、淚晶、記憶、龍煉（KINDS）。
 *       每級：材料 5／10／20／40／80（那種刻印自己的材料）＋金幣 10／20／30／40／50 萬。
 *   三、印記：原本刻印的效果 ×1.5（以 Lv5 為準），再加方向效果（DIRS）。
 *       每級（玩家 11-04 04:44 新表 SEAL_COST）：印記材料 100／200／300／500／800、原本的刻印材料 5000／5000／10000／10000／15000、
 *       龍之鑽石 5000／5000／10000／10000／15000、席琳結晶 10000／10000／15000／15000／20000、夢艷結晶 5000／5000／10000／10000／15000、金幣 1 億。
 *       龍之鑽石直接扣帳號的龍鑽（不走 afk-diacost，那邊會另外收等比例金幣）。
 *       勇氣之證、身體的印記本來是飾品：整件用掉，強化值不算（先用強化值低的）。
 *   四、套裝（6 孔裡同方向的印記孔數，等級不限）：3 格、6 格（SETS）。鯤 6 格另外：受到的異常狀態持續時間 −15%。
 *   五、蝕刻：攻擊技能、攻擊魔法命中時機率（彌之印記相加）讓目標下一次受到的傷害 ×1.5（彌 6 格 ×1.8）；
 *       不分來源都吃、吃掉就消失、同目標 1 層（再觸發只刷新）、最多存在 5 秒。
 *   六、轉移：付金幣把刻印移到同部位的另一件裝備，不會失敗、不掉等級。刻印 Lv × 10 萬；印記 Lv × 10 萬 × 3。
 *   八、魄印（11-19）：印記 Lv5 → 魄尤／魄鯤／魄彌 1～5 階（PO、PO_COST、PO_SETS），只在次元裂縫有效；掛 afk-dimrift 的 __afkDimHooks、REDUCE、RECOVER。
 *   七、取得：DROPS（地圖 key → 材料）。一般怪 0.3%（乘隊伍人數的掉寶倍率），頭目 20%（1～3 個）；
 *       印記材料只有頭目掉：勇氣之證 3%、身體的印記 2%、古代技能書 1%。
 *       兌換：刻印材料 10 個 → 其他種刻印材料 1 個，手續費 1 萬金幣。
 *   材料：背包不夠時用倉庫的（afk-matwh 開著才會；倉庫上鎖的不拿）。
 *   面板：能力分頁「異常狀態抵抗」加上鯤的抵抗；下面多一列「異常狀態持續時間 −N%」（粹煉之魂、上位者的刻印石、鯤 6 格一起算）。
 *   掛點：AFK_CARD_COMBAT.damage（afk-procfx dealt）、__afkTakenMods、afk-procfx taken／tick／kill、recomputeStats、__afkMaxAdd、
 *        castIntervalTicks（施放間隔）、AFK_RELIC_RUNTIME.castCost（MP 消耗）、rollHealingSpell、playerEquipPotionBonusPct、
 *        playerStatusResisted（異常狀態抵抗照核心「相加」的算法補上）、__afkHiddenAoeCd（範圍魔法冷卻長度）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'carve', name: '刻印師 邪迪克爾（刻印與印記）', group: '遊戲內容', seal: true,
    desc: '歐瑞村莊的刻印師邪迪克爾：武器、盔甲、頭盔、手套、長靴、斗篷各刻一個刻印，升到 Lv5 後升成尤／鯤／彌之印記，同方向 3 格、6 格有套裝效果' });
  if (T && !T.enabled('carve')) return;
  var K = W.__afkNpcKit, L = W.__afkLore, X = W.__afkProc;
  if (!K || !L || typeof DB === 'undefined' || !DB.items) { console.warn('[AFK-carve] 需要 afk-npc-kit、afk-lore-kit，略過'); return; }
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var on = function (p) { p = p || P(); return !!(p && !p.classicMode); };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return Number(S().ticks) || 0; };
  var esc = K.esc;
  var nm = function (id) { return (DB.items[id] || {}).n || id; };
  var fmt = function (n) { return Number(n || 0).toLocaleString(); };
  var f1 = function (n) { if (typeof n === 'string') return n; return (Math.round(Number(n || 0) * 10) / 10).toLocaleString(); };
  var rnd = function () { return api.roll(); };

  // ── 資料 ──
  var KINDS = [
    { k: 'curse', ch: '血咒', mat: 'ttmi_61', v: [4, 5, 6, 7, 8], d: function (a) { return '一般攻擊命中時 4% 機率讓目標「血咒」5 秒：受到的傷害 +' + f1(a) + '%'; } },
    { k: 'dark', ch: '暗棲', mat: 'ttmi_775', v: [1, 2, 3, 4, 5], d: function (a) { return '迴避 +' + f1(a); } },
    { k: 'venom', ch: '蝕毒', mat: 'ttmi_797', v: [2, 3, 4, 5, 6], d: function (a) { return '對中毒、流血、燃燒中的目標，造成的傷害 +' + f1(a) + '%'; } },
    { k: 'well', ch: '井泉', mat: 'ttmi_11447', v: [2, 4, 6, 8, 10], d: function (a) { return '攻擊魔法、攻擊技能的 MP 消耗 −' + f1(a) + '%'; } },
    { k: 'tear', ch: '淚晶', mat: 'ttmi_11448', v: [3, 6, 9, 12, 15], d: function (a) { return '受到的治療、藥水回復量 +' + f1(a) + '%'; } },
    { k: 'memory', ch: '記憶', mat: 'ttmi_11606', v: [1, 2, 3, 4, 5], d: function (a) { return '攻擊技能、攻擊魔法的施放間隔 −' + f1(a) + '%'; } },
    { k: 'dragon', ch: '龍煉', mat: 'ttmi_13636', v: [3, 6, 9, 12, 15], v2: [2, 4, 6, 8, 10], d: function (a, b) { return '火、水、風、地屬性抗性各 +' + f1(a) + '；對龍族的傷害 +' + f1(b) + '%'; } }
  ];
  var KB = {}; KINDS.forEach(function (x) { KB[x.k] = x; });
  var SEAL_X = 1.5;
  var DIRS = {
    you: { n: '尤', mat: 'ttmi_2443', c: '#fca5a5', dmg: [0.5, 1, 1.5, 2, 3], cd: [2, 4, 6, 8, 10],
      d: function (i) { return '造成的傷害 +' + f1(this.dmg[i]) + '%、爆擊傷害 +' + f1(this.cd[i]) + '%'; } },
    kun: { n: '鯤', mat: 'ttmi_2518', c: '#7dd3fc', cut: [0.5, 1, 1.5, 2, 3], abn: [1, 2, 3, 4, 5], hp: [1, 2, 3, 4, 5], reg: [2, 4, 6, 8, 10],
      d: function (i) { return '受到的傷害 −' + f1(this.cut[i]) + '%、異常狀態抵抗 +' + f1(this.abn[i]) + '%、最大 HP +' + f1(this.hp[i]) + '%、HP 自然恢復 +' + f1(this.reg[i]); } },
    mi: { n: '彌', mat: 'ttmi_14482', c: '#c4b5fd', sk: [0.6, 1.2, 1.8, 2.4, 3], etch: [2, 3, 4, 5, 6],
      d: function (i) { return '攻擊技能、攻擊魔法造成的傷害 +' + f1(this.sk[i]) + '%；命中時 ' + f1(this.etch[i]) + '% 機率「蝕刻」目標'; } }
  };
  var DIR_KEYS = ['you', 'kun', 'mi'];
  var SETS = {
    you: ['爆擊率 +3%', '尤之怒：每第 10 次一般攻擊必定爆擊，那一下傷害 ×2'],
    kun: ['異常狀態抵抗 +5%、受到的治療 +5%', '鯤之甲：單次受到超過最大 HP 30% 的傷害時，那一下傷害 −50%（冷卻 30 秒）；受到的異常狀態持續時間 −15%'],
    mi: ['攻擊技能、攻擊魔法的 MP 消耗 −10%', '彌之刻：蝕刻的倍率 ×1.5 → ×1.8，範圍魔法的 3 秒冷卻縮短 0.5 秒']
  };
  var ENG_COST = [[5, 100000], [10, 200000], [20, 300000], [40, 400000], [80, 500000]];
  var SEAL_COST = [
    { mark: 100, mat: 5000, dia: 5000, sc: 10000, dc: 5000, gold: 100000000 },
    { mark: 200, mat: 5000, dia: 5000, sc: 10000, dc: 5000, gold: 100000000 },
    { mark: 300, mat: 10000, dia: 10000, sc: 15000, dc: 10000, gold: 100000000 },
    { mark: 500, mat: 10000, dia: 10000, sc: 15000, dc: 10000, gold: 100000000 },
    { mark: 800, mat: 15000, dia: 15000, sc: 20000, dc: 15000, gold: 100000000 }
  ];
  var SC = 'sherine_crystal', DC = 'afk_dream_crystal';
  var EX = { n: 10, gold: 10000 };
  var MOVE = { lv: 100000, seal: 3 };
  var SLOTS = [['wpn', '武器'], ['armor', '盔甲'], ['helm', '頭盔'], ['gloves', '手套'], ['boots', '長靴'], ['cloak', '斗篷']];
  var SLOT_N = {}; SLOTS.forEach(function (s) { SLOT_N[s[0]] = s[1]; });
  var MAX_SAME = 2;
  var CURSE = { chance: 0.04, dur: 50 }, ETCH = { mult: 1.5, mult6: 1.8, dur: 50 }, FURY_N = 10, KUN_ARMOR = { hp: 0.3, cut: 0.5, cd: 300 }, KUN_DUR = 0.85, AOE_CUT = 5;
  var SET3 = { crit: 3, abn: 5, heal: 5, mp: 10 };
  // ── 魄印（Ping 2026-11-19 10:56 定案；曲線 80～100）：印記 Lv5 → 進階魄印 1 階（侵蝕龍鱗 20＋胤魂石 1），2～5 階各要胤魂石 2～5。
  //   新效果只在次元裂縫開著時有效；原本印記的效果全部保留。it.afkCarve.p＝魄印階數（0＝還沒進階）
  var PO = {
    you: { n: '魄尤', off: [1, 2, 3, 4, 5], boss: [0.5, 1, 1.5, 2, 2.5],
      d: function (i) { return '次元裂縫裡：抵銷「造成的傷害 −30%」' + f1(this.off[i]) + '%、對頭目的傷害 +' + f1(this.boss[i]) + '%'; } },
    kun: { n: '魄鯤', ero: [0.05, 0.1, 0.15, 0.2, 0.25], light: [3, 6, 9, 12, 15],
      d: function (i) { return '次元裂縫裡：地圖侵蝕每秒少扣最大 HP ' + f1(this.ero[i]) + '%、光蝕每層的效果 −' + f1(this.light[i]) + '%'; } },
    mi: { n: '魄彌', cast: [1, 2, 3, 4, 5], mr: [3, 6, 9, 12, 15],
      d: function (i) { return '次元裂縫裡：攻擊技能、攻擊魔法的施放間隔 −' + f1(this.cast[i]) + '%、魔防與抗性被侵蝕的程度 −' + f1(this.mr[i]) + '%'; } }
  };
  var PO_SETS = {
    you: ['次元裂縫裡：取回力量 +5%', '破縫：次元裂縫裡，頭目 HP 30% 以下時，你造成的傷害 +15%'],
    kun: ['次元裂縫裡：取回力量 +5%', '不沉：次元裂縫裡，王的斬殺線對你從 HP 10% 改成 5%；光蝕最多 20 層 → 15 層'],
    mi: ['次元裂縫裡：取回力量 +5%', '裂隙詠唱：次元裂縫裡，蝕刻的倍率再 +0.2、蝕刻機率 +3%']
  };
  var PO_CAP = { light: 60, cast: 20, mr: 60 }, PO_SET = { recover: 5, crack: 0.3, crackDmg: 15, exec: 5, lightMax: 5, etchMult: 0.2, etch: 3 };
  var SCALE = 'afk_rd_scale', YIN = 'afk_yin_stone';
  var PO_COST = [[[SCALE, 20], [YIN, 1]], [[YIN, 2]], [[YIN, 3]], [[YIN, 4]], [[YIN, 5]]];
  var dimOn = function () { try { return !!(W.__afkDimRiftOn && W.__afkDimRiftOn()); } catch (e) { return false; } };

  // 材料說明：拿掉「系統尚未開放」那一行（afk-dropcut 寫的），改成實際用途
  KINDS.forEach(function (x) {
    var d = DB.items[x.mat]; if (!d) return;
    if (x.k === 'curse' && d.ttmiAction === 'box') { d.type = 'etc'; d.noUse = true; delete d.ttmiAction; delete d.eff; delete d.ttmiBoxCooldown; d.d = ''; }   // 原本是 22 小時開一次的箱子：改成刻印材料，免得被一鍵開箱開掉
    d.d = String(d.d || '').replace(/\n?【刻印】[^\n]*/g, '').replace(/^\n+/, '') + (d.d ? '\n' : '') + '【刻印】歐瑞村莊的刻印師邪迪克爾用它刻「' + x.ch + '」；10 個可以換 1 個其他種刻印材料。';
  });
  DIR_KEYS.forEach(function (k) {
    var d = DB.items[DIRS[k].mat]; if (!d) return;
    d.d = String(d.d || '').replace(/\n?【印記】[^\n]*/g, '') + '\n【印記】歐瑞村莊的刻印師邪迪克爾用它把刻印 Lv5 升成「' + DIRS[k].n + '之印記」' + (d.type === 'acc' ? '（整件用掉，強化值不算）' : '') + '。';
  });

  // 魄印材料的說明（侵蝕龍鱗、胤魂石由別的外掛建立；載入順序不一定，load 後再補一次）
  var poMatDesc = function () {
    [[SCALE, '進階成魄印時用 20 片'], [YIN, '魄印升階用：1 階 1 顆、2 階 2 顆……5 階 5 顆']].forEach(function (x) {
      var d = DB.items[x[0]]; if (!d) return;
      d.d = String(d.d || '').replace(/\n?【魄印】[^\n]*/g, '') + '\n【魄印】歐瑞村莊的刻印師邪迪克爾把印記 Lv5 進階成魄印（' + x[1] + '）。';
    });
  };
  poMatDesc(); W.addEventListener('load', poMatDesc);

  // ── 物品上的刻印 ──
  var cv = function (it) { var c = it && it.afkCarve; return (c && KB[c.k] && c.lv >= 1) ? c : null; };
  var sealed = function (c) { return !!(c && c.s > 0 && DIRS[c.dir]); };
  var poOf = function (c) { return c && sealed(c) && c.s >= 5 && c.p > 0 ? Math.min(5, Math.floor(c.p)) : 0; };
  var label = function (c) { if (!c) return ''; var k = KB[c.k]; if (poOf(c)) return PO[c.dir].n + ' ' + poOf(c) + ' 階（' + k.ch + '）'; return sealed(c) ? DIRS[c.dir].n + '之印記 Lv' + c.s + '（' + k.ch + '）' : '刻印：' + k.ch + ' Lv' + c.lv; };
  var kindVal = function (c, which) { var k = KB[c.k], arr = which === 2 ? k.v2 : k.v; if (!arr) return 0; return sealed(c) ? arr[4] * SEAL_X : arr[Math.max(0, Math.min(4, c.lv - 1))]; };
  var slotOf = function (d) {
    if (!d) return null;
    if (d.type === 'wpn' && !d.isArrow) return 'wpn';
    if (d.type === 'arm' && SLOT_N[d.slot] && d.slot !== 'wpn') return d.slot;
    return null;
  };

  // ── 全身效果 ──
  var cache = { key: null, v: null }, pcache = new WeakMap(), pgen = 0;
  var NONE = { cnt: { you: 0, kun: 0, mi: 0 }, kind: {}, er: 0, res: 0, dragon: 0, curse: 0, venom: 0, mp: 0, heal: 0, pot: 0, cast: 0, dmg: 0, critDmg: 0, crit: 0,
    cut: 0, abn: 0, hp: 0, reg: 0, sk: 0, etch: 0, etchMult: ETCH.mult, fury: false, armor: false, dur: 0, aoe: 0,
    pcnt: { you: 0, kun: 0, mi: 0 }, poOff: 0, poBoss: 0, poEro: 0, poLight: 0, poCast: 0, poMr: 0 };
  var fx = function (p) {
    p = p || P(); if (!on(p) || !p.eq) return NONE;
    var key = SLOTS.map(function (s) { var it = p.eq[s[0]], c = cv(it); return c ? s[0] + c.k + c.lv + (c.dir || '') + (c.s || 0) + 'p' + poOf(c) : ''; }).join('|');
    var _pc = pcache.get(p); if (_pc && _pc.key === key && _pc.gen === pgen) return _pc.v;   // 12-02 效能：每個人各記一份（原本只記最後一個人，你和傭兵輪流查就每次重算）
    var o = JSON.parse(JSON.stringify(NONE)), lists = {};
    SLOTS.forEach(function (s) {
      var c = cv(p.eq[s[0]]); if (!c) return;
      (lists[c.k] = lists[c.k] || []).push(c);
      if (sealed(c)) {
        o.cnt[c.dir]++;
        var D = DIRS[c.dir], i = c.s - 1;
        if (c.dir === 'you') { o.dmg += D.dmg[i]; o.critDmg += D.cd[i]; }
        else if (c.dir === 'kun') { o.cut += D.cut[i]; o.abn += D.abn[i]; o.hp += D.hp[i]; o.reg += D.reg[i]; }
        else { o.sk += D.sk[i]; o.etch += D.etch[i]; }
        var pt = poOf(c);
        if (pt) {
          o.pcnt[c.dir]++; var Q = PO[c.dir], j = pt - 1;
          if (c.dir === 'you') { o.poOff += Q.off[j]; o.poBoss += Q.boss[j]; }
          else if (c.dir === 'kun') { o.poEro += Q.ero[j]; o.poLight += Q.light[j]; }
          else { o.poCast += Q.cast[j]; o.poMr += Q.mr[j]; }
        }
      }
    });
    Object.keys(lists).forEach(function (k) {
      var arr = lists[k].sort(function (a, b) { return kindVal(b) - kindVal(a); }).slice(0, MAX_SAME), a = 0, b = 0;   // 同一種最多算 2 個
      arr.forEach(function (c) { a += kindVal(c); b += kindVal(c, 2); });
      o.kind[k] = a;
      if (k === 'curse') o.curse = a; else if (k === 'dark') o.er = a; else if (k === 'venom') o.venom = a; else if (k === 'well') o.mp += a;
      else if (k === 'tear') { o.heal += a; o.pot += a; } else if (k === 'memory') o.cast = a; else if (k === 'dragon') { o.res = a; o.dragon = b; }
    });
    if (o.cnt.you >= 3) o.crit += SET3.crit;
    if (o.cnt.you >= 6) o.fury = true;
    if (o.cnt.kun >= 3) { o.abn += SET3.abn; o.heal += SET3.heal; }
    if (o.cnt.kun >= 6) { o.armor = true; o.dur = 1 - KUN_DUR; }
    if (o.cnt.mi >= 3) o.mp += SET3.mp;
    if (o.cnt.mi >= 6) { o.etchMult = ETCH.mult6; o.aoe = AOE_CUT; }
    o.mp = Math.min(90, o.mp);
    o.poLight = Math.min(PO_CAP.light, o.poLight); o.poCast = Math.min(PO_CAP.cast, o.poCast); o.poMr = Math.min(PO_CAP.mr, o.poMr);
    cache = { key: key, p: p, v: o }; pcache.set(p, { key: key, v: o, gen: pgen });
    return o;
  };
  var bump = function () { cache.key = null; pgen++; };

  // ── 能力值 ──
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oRe.apply(this, arguments);
      try {
        var p = P(), f = p && p.d ? fx(p) : NONE;
        if (f !== NONE) {
          var d = p.d, n = function (k, v) { if (v) d[k] = (Number(d[k]) || 0) + v; };
          n('er', f.er); ['resFire', 'resWater', 'resWind', 'resEarth'].forEach(function (k) { n(k, f.res); });
          n('hpR', f.reg);
          ['meleeCrit', 'rangedCrit', 'magicCrit'].forEach(function (k) { n(k, f.crit); });
          ['meleeCritDmg', 'rangedCritDmg', 'magicCritDmg'].forEach(function (k) { n(k, f.critDmg); });
        }
      } catch (e) { console.warn('[AFK-carve] stats', e); }
      return r;
    };
    try { (0, eval)('recomputeStats = window.recomputeStats'); } catch (e) {}
  }
  if (W.__afkMaxAdd && W.__afkMaxAdd.add) W.__afkMaxAdd.add(function (p) { if (p !== P()) return; var f = fx(p); if (f.hp > 0) p.mhp = Math.round((Number(p.mhp) || 0) * (1 + f.hp / 100)); });
  // 施放間隔（攻擊用的那一條；輔助不動）
  if (typeof W.castIntervalTicks === 'function') {
    var oCI = W.castIntervalTicks;
    W.castIntervalTicks = function (p, support) {
      var v = oCI.apply(this, arguments);
      try { if (!support && p && p === P()) { var fc = fx(p), c = fc.cast; if (c > 0) v = Math.max(0.000001, v * (1 - c / 100)); if (fc.poCast > 0 && dimOn()) v = Math.max(0.000001, v * (1 - fc.poCast / 100)); } } catch (e) {}
      return v;
    };
    try { (0, eval)('castIntervalTicks = window.castIntervalTicks'); } catch (e) {}
  }
  // MP 消耗（攻擊技能、攻擊魔法）
  var hookCost = function () {
    var R = W.AFK_RELIC_RUNTIME; if (!R || typeof R.castCost !== 'function' || R.castCost._afkCarve) return;
    var o = R.castCost;
    R.castCost = function (actor, skill) {
      var v = o.apply(this, arguments);
      try { if (actor && actor === P() && skill && skill.type === 'atk' && v > 0 && v < Number.MAX_SAFE_INTEGER) { var m = fx(actor).mp; if (m > 0) v = Math.max(0, Math.ceil(v * (1 - m / 100))); } } catch (e) {}
      return v;
    };
    R.castCost._afkCarve = true;
  };
  hookCost(); W.addEventListener('load', hookCost);
  // 治療、藥水
  if (typeof W.rollHealingSpell === 'function') {
    var oHeal = W.rollHealingSpell;
    W.rollHealingSpell = function (sk, dS, caster, target) {
      var v = oHeal.apply(this, arguments);
      try { if (v > 0 && target && target === P()) { var h = fx(target).heal; if (h > 0) v = Math.floor(v * (1 + h / 100)); } } catch (e) {}
      return v;
    };
    try { (0, eval)('rollHealingSpell = window.rollHealingSpell'); } catch (e) {}
  }
  if (typeof W.playerEquipPotionBonusPct === 'function') {
    var oPot = W.playerEquipPotionBonusPct;
    W.playerEquipPotionBonusPct = function () { var v = oPot.apply(this, arguments); try { v += fx().pot; } catch (e) {} return v; };
    try { (0, eval)('playerEquipPotionBonusPct = window.playerEquipPotionBonusPct'); } catch (e) {}
  }
  // 範圍魔法冷卻：彌 6 格縮短 0.5 秒（afk-balance1101 讀 __afkHiddenAoeCd 當冷卻長度）
  (function () {
    var o = W.__afkHiddenAoeCd;
    W.__afkHiddenAoeCd = function (sk, x) {
      var v = 0; try { v = typeof o === 'function' ? Number(o(sk, x)) || 0 : 0; } catch (e) {}
      try {
        var B = W.__afkBalance1101, p = P();
        if (p && (x === p || x == null) && B && B.isAoe && B.isAoe(sk)) { var a = fx(p).aoe; if (a > 0) v = Math.max(1, (v > 0 ? v : B.AOE_CD) - a); }
      } catch (e) {}
      return v;
    };
  })();

  // ── 異常狀態抵抗：照核心「全身相加、最高 100%」的算法補上鯤的抵抗 ──
  var basePct = function (p, kind) {
    var immF = { freeze: 'immFreeze', stun: 'immStun', paralyze: 'immParalyze', sleep: 'immSleep', slow: 'immSlow', poison: 'immPoison', burn: 'immBurn', blind: 'immBlind' }[kind];
    var resF = { freeze: 'freezeResist', stun: 'stunResist', paralyze: 'paralyzeResist', sleep: 'sleepResist', slow: 'slowResist', poison: 'poisonResist' }[kind];
    var pct = 0, imm = false;
    try { (typeof WEIGHT_COUNT_SLOTS !== 'undefined' ? WEIGHT_COUNT_SLOTS : []).forEach(function (k) { var e = p.eq && p.eq[k], dd = e && DB.items[e.id]; if (!dd) return; if (immF && dd[immF]) imm = true; if (resF && dd[resF]) pct += Number(dd[resF]) || 0; if (dd.abnormalResist) pct += Number(dd.abnormalResist) || 0; }); } catch (e) {}
    if (kind === 'stun' && p.skills && p.skills.indexOf('sk_royal_kingguard') >= 0) pct += 20;
    return imm ? 100 : Math.min(100, pct);
  };
  if (typeof W.playerStatusResisted === 'function') {
    var oRes = W.playerStatusResisted;
    W.playerStatusResisted = function (kind) {
      var r = oRes.apply(this, arguments);
      if (r) return r;
      try {
        var p = P(), x = fx(p).abn; if (!(x > 0)) return r;
        var a = basePct(p, kind) / 100; if (a >= 1) return r;
        var q = (Math.min(1, a + x / 100) - a) / (1 - a);   // 原本沒擋下的那部分再擲一次，合起來＝相加
        if (rnd() < q) return true;
      } catch (e) {}
      return r;
    };
    try { (0, eval)('playerStatusResisted = window.playerStatusResisted'); } catch (e) {}
  }

  // ── 攻擊、受傷 ──
  var ctx = { sk: null };
  if (typeof W.castSkill === 'function') {
    var oCast = W.castSkill;
    W.castSkill = function (skId) {
      var prev = ctx.sk; ctx.sk = DB.skills[skId] || null;
      try { return oCast.apply(this, arguments); } finally { ctx.sk = prev; }
    };
    try { (0, eval)('castSkill = window.castSkill'); } catch (e) {}
  }
  var afflicted = function (m) {
    if (!m) return false;
    if (m.st && m.st.poison > 0) return true;
    if (m.bleeds && m.bleeds.length) return true;
    if (m._burstPoison && m._burstPoison.left > 0) return true;
    if (m._burnDot && m._burnDot.left > 0) return true;
    var s = m._afkStack; if (s && ((s.poison && s.poison.length) || (s.burn && s.burn.length))) return true;
    return false;
  };
  var isDragon = function (m) { return !!(m && (m.race === '龍' || m.race === '飛龍')); };
  var fury = { n: 0 };
  var stats = { curse: 0, etch: 0, etchEat: 0, fury: 0, armor: 0 };
  var popFx = function (key, text, color) { try { if (X) { X.pop('carve' + key, null, text, color); X.note('carve' + key, '<span style="color:' + color + '">【' + esc(text) + '】</span>'); } } catch (e) {} };
  var dealt = function (actor, target, v, opt) {
    var p = P(); if (!p || !on(p) || !target || target === p || !(v > 0)) return v;
    var t = tk();
    // 蝕刻、血咒：不分來源都算
    var e = target._afkEtch;
    if (e) { if (t <= e.until && t >= e.at) { v *= e.mult; target._afkEtch = null; stats.etchEat++; } else target._afkEtch = null; }
    var cu = target._afkCurse;
    if (cu) { if (t <= cu.until && t >= cu.at) v *= 1 + cu.pct / 100; else target._afkCurse = null; }
    if (actor !== p) return v;
    var f = fx(p); if (f === NONE) return v;
    var m = 1, pk = opt && opt.packet, skill = ctx.sk && ctx.sk.type === 'atk' && !pk;
    if (f.dmg) m *= 1 + f.dmg / 100;
    if (f.venom && afflicted(target)) m *= 1 + f.venom / 100;
    if (f.dragon && isDragon(target)) m *= 1 + f.dragon / 100;
    if (f.sk && skill) m *= 1 + f.sk / 100;
    if ((f.poBoss || f.pcnt.you >= 6) && target.boss && dimOn()) {   // 魄尤：對頭目；破縫：頭目 HP 30% 以下
      if (f.poBoss) m *= 1 + f.poBoss / 100;
      if (f.pcnt.you >= 6 && (Number(target.curHp) || 0) < (Number(target.hp) || 0) * PO_SET.crack) m *= 1 + PO_SET.crackDmg / 100;
    }
    if (pk && f.fury) {
      fury.n++;
      if (fury.n >= FURY_N) {
        fury.n = 0; stats.fury++;
        var cd = pk.ranged ? Number(p.d && p.d.rangedCritDmg) || 0 : Number(p.d && p.d.meleeCritDmg) || 0;
        m *= (pk.crit ? 1 : 1 + cd / 100) * 2;
        popFx('fury', '尤之怒', DIRS.you.c);
      }
    }
    v *= m;
    if (pk && f.curse && rnd() < CURSE.chance) { target._afkCurse = { at: t, until: t + CURSE.dur, pct: f.curse }; stats.curse++; popFx('curse', '血咒', '#f87171'); }
    var mi6 = f.pcnt.mi >= 6 && dimOn(), ech = f.etch + (mi6 && f.etch ? PO_SET.etch : 0);
    if (skill && ech && rnd() < ech / 100) { target._afkEtch = { at: t, until: t + ETCH.dur, mult: f.etchMult + (mi6 ? PO_SET.etchMult : 0) }; stats.etch++; popFx('etch', '蝕刻', DIRS.mi.c); }
    return v;
  };
  if (X) {
    X.on('dealt', dealt);
    X.on('taken', function (ent, dmg) {
      var p = P(); if (!p || ent !== p || !(dmg > 0)) return dmg;
      var f = fx(p); if (!f.armor) return dmg;
      if (dmg > (p.mhp || 0) * KUN_ARMOR.hp && tk() >= (p._afkKunArmorAt || -1e9) + KUN_ARMOR.cd) { p._afkKunArmorAt = tk(); stats.armor++; popFx('armor', '鯤之甲', DIRS.kun.c); return dmg * KUN_ARMOR.cut; }
      if (tk() < (p._afkKunArmorAt || 0)) p._afkKunArmorAt = -1e9;   // 讀檔後 tick 重算
      return dmg;
    });
  }
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent) { var p = P(); if (!p || ent !== p) return 1; var c = fx(p).cut; return c > 0 ? 1 - c / 100 : 1; });

  // ── 異常狀態持續時間（每 tick 看新上身或被刷新的狀態，跟粹煉之魂同一套做法）──
  var DEBUFFS = ['stun', 'freeze', 'stone', 'poison', 'burn', 'scald', 'bleed', 'sleep', 'silence', 'paralyze', 'magicseal', 'armorBreak', 'slowAtk', 'bind',
    'blind', 'weaken', 'disease', 'potionFrost', 'foulWater', 'slow', 'broken', 'confuse', 'panic', 'terror', 'fragile', 'curse', 'decay', 'mrhalf'];
  var lastSt = { p: null, v: null };
  var durTick = function () {
    var p = P(); if (!p || !on(p)) return;
    var st = p.statuses, f = fx(p); if (!st || typeof st !== 'object' || !(f.dur > 0)) { lastSt.p = null; return; }
    var prev = lastSt.p === p ? lastSt.v : {}, now = {};
    DEBUFFS.forEach(function (k) { var v = Number(st[k]) || 0; if (v > 0 && v > (Number(prev[k]) || 0)) { v = Math.max(Number(prev[k]) || 0, Math.max(1, Math.round(v * (1 - f.dur)))); st[k] = v; } now[k] = v; });
    lastSt.p = p; lastSt.v = now;
  };
  if (X) X.on('tick', durTick);
  // 所有來源合計（面板用）：粹煉之魂、上位者的刻印石、鯤 6 格；各自乘上去
  var durParts = function (p) {
    var out = [];
    try { var SD = W.__afkSherineDream; if (SD && SD.soulRefined && !p.classicMode && SD.soulRefined(p)) out.push(['粹煉之魂', 1 - SD.SOUL_CUT]); } catch (e) {}
    try { var EP = W.__afkExpedition, r = EP && EP.stoneOf && EP.stoneOf(p); if (r && r.debuff && EP.slotOn(p)) out.push([nm('afk_engrave_4') || '上位者的刻印石', 1 - r.debuff]); } catch (e) {}
    var f = fx(p); if (f.dur > 0) out.push(['鯤 6 格', f.dur]);
    try { var GR = W.__afkGuardRing; if (GR && GR.durCut) { var gc = GR.durCut(p); if (gc > 0) out.push(['守護者之戒', gc]); } } catch (e) {}   // afk-guardring 自己縮短（跟其他來源一起最多 −70%）
    try { var BD = W.__afkBraceDim, bc = BD && BD.durCut ? BD.durCut(p) : 0; if (bc > 0) out.push(['手環・次元參', bc]); } catch (e) {}   // 12-03：抵抗之手環・次元參（次元裂縫裡 −15%）
    return out;
  };
  var durTotal = function (p) { var m = 1; durParts(p).forEach(function (x) { m *= 1 - x[1]; }); return (1 - m) * (typeof W.__afkDimPanelF === 'function' ? W.__afkDimPanelF(p) : 1); };   // 次元裂縫的面板壓制也打折

  // ── 魄印：次元裂縫的掛點（afk-dimrift 的 __afkDimHooks、REDUCE、RECOVER）──
  (function () {
    var HK = W.__afkDimHooks = W.__afkDimHooks || { outAdd: [], lightCut: [], execPct: [], lightMaxCut: [], eroMult: [] };
    var me = function (p) { return !!(p && p === P() && on(p)); };
    HK.outAdd.push(function (p) { return me(p) ? fx(p).poOff / 100 : 0; });
    HK.lightCut.push(function (p) { return me(p) ? fx(p).poLight / 100 : 0; });
    HK.lightMaxCut.push(function (p) { return me(p) && fx(p).pcnt.kun >= 6 ? PO_SET.lightMax : 0; });
    HK.execPct.push(function (x) { return me(x) && fx(x).pcnt.kun >= 6 ? PO_SET.exec : null; });
    HK.eroMult.push(function (p) { return me(p) ? 1 - fx(p).poMr / 100 : 1; });
    var hookLists = function () {
      var DR = W.__afkDimRift; if (!DR || !DR.REDUCE || DR.REDUCE.__afkPo) return; DR.REDUCE.__afkPo = true;
      DR.REDUCE.push(['魄鯤', function (p) { return fx(p).poEro; }, function (p) { return me(p) && fx(p).poEro > 0; }]);
      DR.RECOVER.push(['魄印套裝', function (p) { if (!me(p)) return 0; var f = fx(p); return DIR_KEYS.filter(function (k) { return f.pcnt[k] >= 3; }).length * PO_SET.recover; }]);
    };
    hookLists(); W.addEventListener('load', hookLists); setTimeout(hookLists, 0);
  })();

  // ── 面板 ──
  var paint = function () {
    var p = P(); if (!p) return;
    var a = document.getElementById('afk-abn-res'), er = document.getElementById('dt-er');
    var f = fx(p);
    if (a && f.abn > 0) { var base = 0; try { base = W.__afkOverflow && W.__afkOverflow.abnPct ? W.__afkOverflow.abnPct(p) : 0; } catch (e) {} var t = f1(Math.min(100, base + f.abn)) + '%'; if (a.textContent !== t) a.textContent = t; }
    var anchor = a ? a.parentNode : (er ? er.parentNode : null); if (!anchor || !anchor.parentNode) return;
    var el = document.getElementById('afk-abn-dur');
    if (!el) {
      var div = document.createElement('div'); div.id = 'afk-abn-dur-row';
      div.innerHTML = '<span>異常狀態持續時間</span><strong id="afk-abn-dur">0%</strong>';
      anchor.parentNode.insertBefore(div, anchor.nextSibling); el = document.getElementById('afk-abn-dur');
    }
    var row = el.parentNode; row.style.display = on(p) ? '' : 'none';
    var tot = durTotal(p), txt = tot > 0 ? '−' + f1(tot * 100) + '%' : '0%';
    if (el.textContent !== txt) el.textContent = txt;
    var parts = durParts(p), tit = parts.length ? '受到的負面狀態秒數縮短：' + parts.map(function (x) { return x[0] + ' −' + f1(x[1] * 100) + '%'; }).join('、') + '（各自相乘）' : '受到的負面狀態秒數縮短（鯤之印記 6 格、粹煉之魂等）';
    if (row.title !== tit) row.title = tit;
  };
  if (typeof W._updateUIImpl === 'function') {
    var oU = W._updateUIImpl;
    W._updateUIImpl = function () { var r = oU.apply(this, arguments); try { paint(); } catch (e) {} return r; };
    try { (0, eval)('_updateUIImpl = window._updateUIImpl'); } catch (e) {}
  }

  // ── 物品說明、簽章 ──
  if (typeof W.itemSig === 'function') {
    var oSig = W.itemSig;
    W.itemSig = function (it) { var s0 = oSig.apply(this, arguments), c = cv(it); return c ? s0 + '|CV' + c.k + c.lv + (c.dir || '') + (c.s || 0) + (poOf(c) ? 'P' + poOf(c) : '') : s0; };
    try { (0, eval)('itemSig = window.itemSig'); } catch (e) {}
  }
  var tipLine = function (it) { var c = cv(it); if (!c) return ''; var col = sealed(c) ? DIRS[c.dir].c : '#fdba74'; return '<span class="font-bold" style="color:' + col + '">【' + esc(label(c)) + '】</span>'; };
  if (typeof W.buildItemDescHTML === 'function') {
    var oDesc = W.buildItemDescHTML;
    W.buildItemDescHTML = function (it) {
      var h = oDesc.apply(this, arguments);
      try { var c = cv(it); if (c && on()) { var k = KB[c.k]; h = tipLine(it) + '<br><span class="text-slate-300 text-sm">' + esc(k.d(kindVal(c), kindVal(c, 2))) + (sealed(c) ? '；' + esc(DIRS[c.dir].d(c.s - 1)) : '') + (poOf(c) ? '；' + esc(PO[c.dir].d(poOf(c) - 1)) : '') + '</span><br>' + h; } } catch (e) {}
      return h;
    };
    try { (0, eval)('buildItemDescHTML = window.buildItemDescHTML'); } catch (e) {}
  }
  (W.__afkAxLines = W.__afkAxLines || []).push(function (it) { return on() ? (tipLine(it) || null) : null; });

  // ── 材料：背包＋倉庫 ──
  var MW = function () { var m = W.__afkMatWh; return m && m.on && m.on() ? m : null; };
  var n1 = function (it) { return Math.max(1, Math.floor(Number(it && it.cnt) || 1)); };
  var bagHave = function (id) { var p = P(); return p ? (p.inv || []).reduce(function (a, i) { return a + (i && i.id === id && !i.lock && !cv(i) ? n1(i) : 0); }, 0) : 0; };
  var dia = function () { try { return Math.max(0, Math.floor(Number(W.pandoraGetSharedDiamonds()) || 0)); } catch (e) { return 0; } };
  var have = function (id) {
    var p = P(); if (!p) return 0;
    if (id === 'gold') return Math.max(0, Math.floor(Number(p.gold) || 0));
    if (id === 'dia') return dia();
    var m = MW(); return bagHave(id) + (m ? m.wh(id) : 0);
  };
  var nameOf = function (id) { return id === 'gold' ? '金幣' : id === 'dia' ? '龍之鑽石' : nm(id); };
  var missOf = function (need) {
    var out = [];
    need.forEach(function (q) { var h = have(q[0]); if (h < q[1]) out.push(nameOf(q[0]) + '還差 ' + fmt(q[1] - h)); });
    return out.length ? out.join('、') + '。' : null;
  };
  var byEn = function (a, b) { return (Number(a.en) || 0) - (Number(b.en) || 0); };
  // 一次扣完（先背包、再倉庫；龍鑽最後扣；任何一步失敗就還原）。change() 在扣之後、存檔之前執行
  var pay = function (need, change) {
    var p = P(); if (!p) return '請先進入遊戲。';
    var miss = missOf(need); if (miss) return miss;
    var bagNeed = [], whNeed = [], gold = 0, d = 0;
    need.forEach(function (q) {
      if (q[0] === 'gold') gold += q[1]; else if (q[0] === 'dia') d += q[1];
      else { var b = Math.min(bagHave(q[0]), q[1]); if (b > 0) bagNeed.push([q[0], b]); if (q[1] - b > 0) whNeed.push([q[0], q[1] - b]); }
    });
    var w = null;
    if (whNeed.length) {
      if (!MW() || typeof loadWarehouse !== 'function' || typeof whTxnCommit !== 'function') return '倉庫現在拿不到材料，請先把材料放到背包。';
      w = loadWarehouse(); if (!w || !Array.isArray(w.items)) return '倉庫現在拿不到材料，請先把材料放到背包。';
      for (var i = 0; i < whNeed.length; i++) {
        var id = whNeed[i][0], left = whNeed[i][1];
        var rows = w.items.map(function (it, j) { return { it: it, j: j }; }).filter(function (x) { return x.it && x.it.id === id && !x.it.lock && !cv(x.it); }).sort(function (a, b) { return byEn(a.it, b.it); });
        var rm = [];
        rows.forEach(function (x) { if (left <= 0) return; var c = n1(x.it), u = Math.min(c, left); left -= u; if (c - u <= 0) rm.push(x.j); else x.it.cnt = c - u; });
        if (left > 0) return nameOf(id) + '還差 ' + fmt(left) + '。';
        rm.sort(function (a, b) { return b - a; }).forEach(function (j) { w.items.splice(j, 1); });
      }
    }
    var snap = typeof whTxnSnapshot === 'function' ? whTxnSnapshot() : { inv: JSON.parse(JSON.stringify(p.inv || [])), gold: p.gold };
    bagNeed.forEach(function (q) {
      var left = q[1];
      var rows = p.inv.filter(function (it) { return it && it.id === q[0] && !it.lock && !cv(it); }).sort(byEn);
      rows.forEach(function (it) { if (left <= 0) return; var c = n1(it), u = Math.min(c, left); left -= u; if (c - u <= 0) p.inv.splice(p.inv.indexOf(it), 1); else it.cnt = c - u; });
    });
    p.gold = Math.max(0, Math.floor(Number(p.gold) || 0) - gold);
    if (d > 0) { var r = null; try { r = W.pandoraAdjustSharedDiamonds(-d) || {}; } catch (e) { r = {}; } if (!r.ok) { p.inv = snap.inv; p.gold = snap.gold; return '龍之鑽石扣不下來，請稍後再試。'; } }
    var undo = null; try { undo = change(); } catch (e) { console.warn('[AFK-carve] change', e); }
    var ok = true;
    if (w) { try { ok = whTxnCommit(w, snap); } catch (e) { ok = false; } try { if (W.__afkMatWh && W.__afkMatWh.flush) W.__afkMatWh.flush(); } catch (e) {} }
    else { try { if (typeof saveGame === 'function') saveGame(); } catch (e) {} }
    if (!ok) {
      if (typeof undo === 'function') { try { undo(); } catch (e) {} }
      if (d > 0) { try { W.pandoraAdjustSharedDiamonds(d); } catch (e) {} }
      try { if (typeof saveGame === 'function') saveGame(); } catch (e) {}
      return '存檔失敗，這次沒有扣任何東西。';
    }
    return null;
  };

  // ── 選裝備 ──
  var uidOf = function () { return 'CV' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 1e9).toString(36); };
  var resolve = function (ref) {
    var p = P(); if (!p || !ref) return null;
    if (ref.indexOf('eq:') === 0) { var s = ref.slice(3); return SLOT_N[s] ? (p.eq[s] || null) : null; }
    var u = ref.slice(4), it = (p.inv || []).find(function (x) { return x && x.uid === u; });
    if (!it) return null;
    if (n1(it) > 1) { it.cnt = n1(it) - 1; var one = JSON.parse(JSON.stringify(it)); one.uid = uidOf(); one.cnt = 1; p.inv.push(one); it = one; }
    return it;
  };
  var kindCount = function (p, k, exceptSlot) { return SLOTS.filter(function (s) { if (s[0] === exceptSlot) return false; var c = cv(p.eq[s[0]]); return c && c.k === k; }).length; };
  var done = function (msg) {
    bump();
    try { if (msg && typeof logSys === 'function') logSys(msg); } catch (e) {}
    try { if (typeof recomputeStats === 'function') recomputeStats(); } catch (e) {}
    try { if (typeof renderTabs === 'function') renderTabs(true); } catch (e) {}
    try { if (typeof updateUI === 'function') updateUI(); } catch (e) {}
  };
  var guard = function () { var p = P(); if (!p) return '請先進入遊戲。'; if (!on(p)) return '經典模式沒有刻印。'; return null; };

  // 下一步要付的東西：{ act, need, txt }
  var nextStep = function (it, arg) {
    var c = cv(it);
    if (!c) { var k = KB[arg]; if (!k) return { err: '請選一種刻印。' }; return { act: 'engrave', k: k, need: [[k.mat, ENG_COST[0][0]], ['gold', ENG_COST[0][1]]], to: 1 }; }
    var kk = KB[c.k];
    if (!sealed(c)) {
      if (c.lv < 5) return { act: 'up', need: [[kk.mat, ENG_COST[c.lv][0]], ['gold', ENG_COST[c.lv][1]]], to: c.lv + 1 };
      var D = DIRS[arg]; if (!D) return { err: '請選一個方向。' };
      var q = SEAL_COST[0]; return { act: 'seal', dir: arg, need: [[D.mat, q.mark], [kk.mat, q.mat], ['dia', q.dia], [SC, q.sc], [DC, q.dc], ['gold', q.gold]], to: 1 };
    }
    if (c.s >= 5) {
      var pt = poOf(c); if (pt >= 5) return { err: '已經升到最高了。' };
      return { act: 'po', need: PO_COST[pt], to: pt + 1 };
    }
    var q2 = SEAL_COST[c.s], D2 = DIRS[c.dir];
    return { act: 'sealUp', need: [[D2.mat, q2.mark], [kk.mat, q2.mat], ['dia', q2.dia], [SC, q2.sc], [DC, q2.dc], ['gold', q2.gold]], to: c.s + 1 };
  };
  var ACT = {
    // 刻印、升級、升成印記：slot＝裝備欄位；arg＝刻印種類（空孔時）或方向（Lv5 時）
    up: function (slot, arg) {
      var g = guard(); if (g) return g;
      var p = P(); if (!SLOT_N[slot]) return '這個部位不能刻。';
      var it = p.eq[slot]; if (!it || !slotOf(DB.items[it.id])) return '這個部位沒有裝備。';
      var st = nextStep(it, arg); if (st.err) return st.err;
      if (st.act === 'engrave' && kindCount(p, st.k.k, slot) >= MAX_SAME) return '「' + st.k.ch + '」全身最多 2 個。';
      var before = it.afkCarve ? JSON.parse(JSON.stringify(it.afkCarve)) : null;
      var err = pay(st.need, function () {
        if (st.act === 'engrave') it.afkCarve = { k: st.k.k, lv: 1, dir: null, s: 0 };
        else if (st.act === 'up') it.afkCarve.lv = st.to;
        else if (st.act === 'seal') { it.afkCarve.dir = st.dir; it.afkCarve.s = 1; }
        else if (st.act === 'po') it.afkCarve.p = st.to;
        else it.afkCarve.s = st.to;
        return function () { if (before) it.afkCarve = before; else delete it.afkCarve; };
      });
      if (err) return err;
      done(st.act === 'po' ? '<span class="font-bold" style="color:' + DIRS[it.afkCarve.dir].c + '">侵蝕的光滲進紋路——' + esc(SLOT_N[slot]) + '的印記成了【' + esc(label(it.afkCarve)) + '】。</span>' : '<span class="font-bold" style="color:#fdba74">邪迪克爾的刻刀落下——' + esc(SLOT_N[slot]) + '刻上了【' + esc(label(it.afkCarve)) + '】。</span>');
      return null;
    },
    fee: function (it) { var c = cv(it); if (!c) return 0; return sealed(c) ? c.s * MOVE.lv * MOVE.seal * (poOf(c) ? 2 : 1) : c.lv * MOVE.lv; },
    // 轉移：from、to 是 'eq:欄位' 或 'inv:uid'，同部位
    move: function (fromRef, toRef) {
      var g = guard(); if (g) return g;
      var p = P(), src = resolve(fromRef), dst = toRef && toRef.indexOf('inv:') === 0 ? null : resolve(toRef);
      if (!src || !cv(src)) return '找不到要轉移的刻印。';
      var peek = dst || (function () { var u = String(toRef || '').slice(4); return (p.inv || []).find(function (x) { return x && x.uid === u; }); })();
      if (!peek) return '找不到要刻上去的裝備。';
      if (peek === src) return '要選另一件裝備。';
      var sd = slotOf(DB.items[src.id]), dd = slotOf(DB.items[peek.id]);
      if (!sd || sd !== dd) return '只能轉移到同部位的裝備。';
      if (cv(peek)) return '那件裝備已經有刻印了。';
      if (toRef.indexOf('eq:') === 0 && fromRef.indexOf('eq:') !== 0 && kindCount(p, src.afkCarve.k, toRef.slice(3)) >= MAX_SAME) return '「' + KB[src.afkCarve.k].ch + '」全身最多 2 個。';
      var fee = ACT.fee(src), c = src.afkCarve;
      dst = dst || resolve(toRef);
      var err = pay([['gold', fee]], function () { dst.afkCarve = c; delete src.afkCarve; return function () { src.afkCarve = c; delete dst.afkCarve; }; });
      if (err) return err;
      done('<span class="font-bold" style="color:#fdba74">【' + esc(label(c)) + '】轉移到' + esc(nm(dst.id)) + '。</span>');
      return null;
    },
    // 兌換：from 種材料 10×times → to 種 1×times，手續費 1 萬×times
    exchange: function (from, to, times) {
      var g = guard(); if (g) return g;
      var a = KB[from], b = KB[to]; times = Math.max(1, Math.floor(Number(times) || 1));
      if (!a || !b) return '請選要換的材料。'; if (a === b) return '要換成另一種材料。';
      var err = pay([[a.mat, EX.n * times], ['gold', EX.gold * times]], function () { try { gainItem(b.mat, times, true, true); } catch (e) {} return null; });
      if (err) return err;
      done('<span class="text-amber-200">' + esc(nm(a.mat)) + ' ×' + fmt(EX.n * times) + ' 換成 ' + esc(nm(b.mat)) + ' ×' + fmt(times) + '。</span>');
      return null;
    }
  };

  // ── 掉落 ──
  var range = function (pre, a, b) { var o = []; for (var i = a; i <= b; i++) o.push(pre + i); return o; };
  var DROPS = {
    curse: ['rastabad_cave2', 'rastabad_cave3', 'rastabad_gate', 'rastabad_beast', 'dark_magic_lab', 'necro_training'],
    dark: ['dark_elf_sanctuary', 'hidden_cave', 'elf_grave'],
    venom: ['desert', 'zone_33', 'hidden_antqueen', 'thebes_desert'],
    well: ['zone_37', 'zone_38', 'zone_39', 'zone_40', 'zone_41', 'ivory_yahee'],
    tear: ['pride_2_10', 'pride_11_20', 'pride_21_30'].concat(range('pride_f', 2, 30)),
    memory: ['oblivion_island', 'oblivion_travel'],
    dragon: ['dragon_valley', 'zone_28', 'zone_29', 'zone_30', 'zone_31']
  };
  var SEAL_DROPS = {
    you: { rate: 0.03, maps: ['antharas_nest_1', 'antharas_nest_2', 'antharas_nest_3', 'antharas_lair', 'afk_hardin_time'].concat(['fafurion', 'valakas', 'lindvior'].reduce(function (a, d) { return a.concat(['cr_' + d + '_nest_1', 'cr_' + d + '_nest_2', 'cr_' + d + '_nest_3', 'cr_' + d + '_lair']); }, [])) },
    kun: { rate: 0.02, maps: ['pride_41_50', 'pride_51_60', 'pride_61_70', 'pride_71_80', 'pride_81_90', 'pride_91_100'].concat(range('pride_f', 41, 100)) },
    mi: { rate: 0.01, maps: ['king_baranka_room', 'law_king_room', 'necro_king_room', 'assassin_king_room'], sherine: true }
  };
  var RATE = { mob: 0.003, boss: 0.20, bossMin: 1, bossMax: 3 };
  var MAP_ENG = {}, MAP_SEAL = {};
  Object.keys(DROPS).forEach(function (k) { DROPS[k].forEach(function (m) { (MAP_ENG[m] = MAP_ENG[m] || []).push(k); }); });
  Object.keys(SEAL_DROPS).forEach(function (k) { SEAL_DROPS[k].maps.forEach(function (m) { (MAP_SEAL[m] = MAP_SEAL[m] || []).push(k); }); });
  var MAP_N = { dark_elf_sanctuary: '黑暗妖精聖地', oblivion_island: '遺忘之島', oblivion_travel: '遺忘之島途中', hidden_antqueen: '巨蟻女皇棲息地' };   // 不在地圖選單裡的地方
  var mapName = function (v) { if (MAP_N[v]) return MAP_N[v]; try { for (var c in MAP_CATEGORIES) { var e = (MAP_CATEGORIES[c] || []).find(function (m) { return m.v === v; }); if (e) return e.t; } } catch (e) {} return null; };
  var onKill = function (m) {
    var p = P(); if (!on(p) || !m || m._afkCarveRoll || m._train || m.siegeEnemy || m.pledgeEnemy || m.siegeV2 || m._kbNoReward) return;
    m._afkCarveRoll = true;
    var cur = (typeof mapState !== 'undefined' && mapState && mapState.current) || '';
    var eng = MAP_ENG[cur], seal = MAP_SEAL[cur] || [];
    if (m.boss && m._sherine && seal.indexOf('mi') < 0) seal = seal.concat(['mi']);
    (eng || []).forEach(function (k) {
      var id = KB[k].mat; if (!DB.items[id]) return;
      if (m.boss) { if (rnd() < RATE.boss) { var n = RATE.bossMin + Math.floor(rnd() * (RATE.bossMax - RATE.bossMin + 1)); gainItem(id, n); } }
      else { var r = typeof partyDropRate === 'function' ? partyDropRate(RATE.mob) : RATE.mob; if (rnd() < r) gainItem(id, 1); }
    });
    if (m.boss) seal.forEach(function (k) { var id = DIRS[k].mat; if (DB.items[id] && rnd() < SEAL_DROPS[k].rate) gainItem(id, 1); });
  };
  if (X) X.on('kill', onKill);
  // 掉落查詢的取得方式
  (function () {
    var DX = W.AFK_DEX_EXTRA; if (!DX || !DX.acq) return;
    var names = function (list) { var seen = {}, out = []; list.forEach(function (v) { var n = mapName(v); if (n && !seen[n]) { seen[n] = 1; out.push(n); } }); return out; };
    KINDS.forEach(function (k) { var ns = names(DROPS[k.k]); if (ns.length) DX.acq(k.mat, ns.join('、') + '：一般怪很少掉（隊伍人越多越容易），頭目常常掉 1～3 個。也可以在歐瑞村莊的刻印師邪迪克爾用其他刻印材料 10 個換 1 個。'); });
    DX.acq(DIRS.you.mat, '四龍副本、哈汀的時空的頭目偶爾掉。');
    DX.acq(DIRS.kun.mat, '傲慢之塔 41 樓以上各層的頭目偶爾掉。');
    DX.acq(DIRS.mi.mat, '拉斯塔巴德的軍王之室、席琳世界的頭目偶爾掉。');
  })();

  // ── NPC 與介面 ──
  var NPC_ID = 'npc_afk_xadikel', NPC_N = '邪迪克爾';
  L.addNpc('town_oren', { id: NPC_ID, n: NPC_N, title: '刻印師', type: 'carve', classicHide: true,
    d: '歐瑞村莊的刻印師邪迪克爾，能在武器與防具上刻下刻印，再把刻印升成尤、鯤、彌三種印記。' }, '920', [58, 76]);
  var ui = { slot: 'wpn', kind: 'curse', dir: 'you', exFrom: 'curse', exTo: 'dark', err: '', msg: '' };
  var CSS_ID = 'afk-carve-css';
  var css = function () {
    K.css(); if (document.getElementById(CSS_ID)) return;
    var s = document.createElement('style'); s.id = CSS_ID;
    s.textContent = '#afk-cv .cv-grid{display:grid;grid-template-columns:minmax(220px,1fr) 2fr;gap:12px;align-items:start}'
      + '@media (max-width:720px){#afk-cv .cv-grid{grid-template-columns:1fr}}'
      + '#afk-cv .cv-slot{display:flex;gap:8px;align-items:center;padding:6px 8px;border:1px solid #334155;border-radius:8px;background:#1e293b;margin-bottom:6px;cursor:pointer;width:100%;text-align:left;color:#e2e8f0}'
      + '#afk-cv .cv-slot.on{border-color:#f59e0b;background:#422006;box-shadow:inset 3px 0 0 #f59e0b}'
      + '#afk-cv .cv-slot .cv-sn{font-weight:700;color:#fde68a;min-width:2.6em}'
      + '#afk-cv .cv-slot .cv-it{font-size:12px;color:#94a3b8}#afk-cv .cv-slot .cv-c{font-size:13px;font-weight:700}'
      + '#afk-cv .cv-set{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 10px}'
      + '#afk-cv .cv-set span{padding:3px 10px;border-radius:999px;border:1px solid #475569;background:#0f172a;font-weight:700;font-size:13px}'
      + '#afk-cv .cv-set span.lit{border-color:currentColor}'
      + '#afk-cv select{background:#0f172a;color:#e2e8f0;border:1px solid #475569;border-radius:6px;padding:6px;font-size:13px}';
    document.head.appendChild(s);
  };
  var setTxt = function (p) { var f = fx(p); return DIR_KEYS.map(function (k) { return DIRS[k].n + ' ' + f.cnt[k] + '／6'; }).join('、'); };
  var reqHtml = function (need) { return need.map(function (q) { return K.reqTxt(have(q[0]), q[1], esc(nameOf(q[0]))); }).join('　'); };
  var curDesc = function (c) { var k = KB[c.k]; return esc(k.d(kindVal(c), kindVal(c, 2))) + (sealed(c) ? '；' + esc(DIRS[c.dir].d(c.s - 1)) : '') + (poOf(c) ? '；' + esc(PO[c.dir].d(poOf(c) - 1)) : ''); };
  var html = function () {
    var p = P(), f = fx(p);
    var h = '<div class="ax-lore">「刻在裝備上的紋路，會一路陪著那件裝備。換裝備時，把刻印交給我搬過去就好。」</div>';
    h += K.matBar(KINDS.map(function (k) { return { img: K.iconUrl(DB.items[k.mat]), n: nm(k.mat), v: have(k.mat), tip: ' data-tip-id="' + k.mat + '"' }; })
      .concat(DIR_KEYS.map(function (k) { return { img: K.iconUrl(DB.items[DIRS[k].mat]), n: nm(DIRS[k].mat), v: have(DIRS[k].mat), tip: ' data-tip-id="' + DIRS[k].mat + '"' }; }))
      .concat([SCALE, YIN].filter(function (id) { return DB.items[id]; }).map(function (id) { return { img: K.iconUrl(DB.items[id]), n: nm(id), v: have(id), tip: ' data-tip-id="' + id + '"' }; }))
      .concat([{ img: K.iconUrl(DB.items[SC]), n: nm(SC), v: have(SC) }, { img: K.iconUrl(DB.items[DC]), n: nm(DC), v: have(DC) }, { img: 'assets/icons/items/龍之鑽石.png', n: '龍之鑽石', v: have('dia') }]));
    h += '<div class="cv-set">' + DIR_KEYS.map(function (k) { var n = f.cnt[k]; return '<span class="' + (n >= 3 ? 'lit' : '') + '" style="color:' + (n >= 3 ? DIRS[k].c : '#94a3b8') + '">' + DIRS[k].n + ' ' + n + '／6</span>'; }).join('') + '</div>';
    var setLines = []; DIR_KEYS.forEach(function (k) { if (f.cnt[k] >= 3) setLines.push(DIRS[k].n + ' 3 格：' + SETS[k][0]); if (f.cnt[k] >= 6) setLines.push(DIRS[k].n + ' 6 格：' + SETS[k][1]); });
    DIR_KEYS.forEach(function (k) { if (f.pcnt[k] >= 3) setLines.push(PO[k].n + ' 3 格：' + PO_SETS[k][0]); if (f.pcnt[k] >= 6) setLines.push(PO[k].n + ' 6 格：' + PO_SETS[k][1]); });
    if (setLines.length) h += '<div class="ax-note">' + setLines.map(esc).join('<br>') + '</div>';
    // 左：6 格
    var left = SLOTS.map(function (s) {
      var it = p.eq[s[0]], c = cv(it);
      return '<button type="button" class="cv-slot' + (ui.slot === s[0] ? ' on' : '') + '" data-cvs="' + s[0] + '">' + (it ? K.invIco(it, 'eq', true) : '') + '<div><div><span class="cv-sn">' + s[1] + '</span> '
        + (c ? '<span class="cv-c" style="color:' + (sealed(c) ? DIRS[c.dir].c : '#fdba74') + '">' + esc(label(c)) + '</span>' : '<span class="cv-it">（空孔）</span>') + '</div>'
        + '<div class="cv-it">' + (it ? esc(String(getItemFullNameSafe(it)).replace(/<[^>]+>/g, '')) : '沒有裝備') + '</div></div></button>';
    }).join('');
    // 右：升級、轉移
    var right = '', it = p.eq[ui.slot], c = cv(it);
    if (!it) right += '<div class="ax-note">這個部位沒有裝備。</div>';
    else {
      right += '<div class="ax-h">' + esc(SLOT_N[ui.slot]) + '：' + (c ? esc(label(c)) : '空孔') + '</div>';
      if (c) right += '<div class="ax-desc">' + curDesc(c) + '</div>';
      if (!c) {
        KINDS.forEach(function (k) {
          var st = nextStep(it, k.k), full = kindCount(p, k.k, ui.slot) >= MAX_SAME;
          right += K.rowHtml({ key: 'en-' + k.k, ico: K.itemIco(k.mat), name: '刻上「' + k.ch + '」', color: '#fdba74', desc: esc(k.d(k.v[0], k.v2 ? k.v2[0] : 0)) + '（Lv5：' + esc(k.d(k.v[4], k.v2 ? k.v2[4] : 0)) + '）',
            req: reqHtml(st.need), why: full ? '「' + k.ch + '」全身最多 2 個' : '', btns: [['up:' + k.k, '刻上', !missOf(st.need) && !full]] }, 'data-cv');
        });
      } else if (!sealed(c) && c.lv < 5) {
        var st = nextStep(it);
        right += K.rowHtml({ key: 'lv', ico: K.itemIco(KB[c.k].mat), name: KB[c.k].ch + ' Lv' + c.lv + ' → Lv' + st.to, color: '#fdba74', desc: esc(KB[c.k].d(KB[c.k].v[st.to - 1], KB[c.k].v2 ? KB[c.k].v2[st.to - 1] : 0)),
          req: reqHtml(st.need), btns: [['up:', '升到 Lv' + st.to, !missOf(st.need)]] }, 'data-cv');
      } else if (!sealed(c)) {
        DIR_KEYS.forEach(function (k) {
          var st2 = nextStep(it, k), D = DIRS[k];
          right += K.rowHtml({ key: 'dir-' + k, ico: K.itemIco(D.mat), name: '升成「' + D.n + '之印記」Lv1', color: D.c, desc: '原本的效果 ×1.5；' + esc(D.d(0)) + '<br>3 格：' + esc(SETS[k][0]) + '<br>6 格：' + esc(SETS[k][1]),
            req: reqHtml(st2.need), btns: [['up:' + k, '升成印記', !missOf(st2.need)]] }, 'data-cv');
        });
      } else if (c.s < 5) {
        var st3 = nextStep(it), D3 = DIRS[c.dir];
        right += K.rowHtml({ key: 'seal', ico: K.itemIco(D3.mat), name: D3.n + '之印記 Lv' + c.s + ' → Lv' + st3.to, color: D3.c, desc: esc(D3.d(st3.to - 1)),
          req: reqHtml(st3.need), btns: [['up:', '升到 Lv' + st3.to, !missOf(st3.need)]] }, 'data-cv');
      } else if (poOf(c) < 5) {
        var st4 = nextStep(it), Q = PO[c.dir], pt0 = poOf(c);
        right += K.rowHtml({ key: 'po', ico: K.itemIco(pt0 ? YIN : SCALE), name: pt0 ? Q.n + ' ' + pt0 + ' 階 → ' + st4.to + ' 階' : '進階成「' + Q.n + '」1 階', color: DIRS[c.dir].c,
          desc: (pt0 ? '' : '原本印記的效果全部保留，再加：') + esc(Q.d(st4.to - 1)) + (pt0 ? '' : '<br>3 格：' + esc(PO_SETS[c.dir][0]) + '<br>6 格：' + esc(PO_SETS[c.dir][1])),
          req: reqHtml(st4.need), btns: [['up:', pt0 ? '升到 ' + st4.to + ' 階' : '進階魄印', !missOf(st4.need)]] }, 'data-cv');
      } else right += '<div class="ax-note">已經升到最高了。</div>';
      // 轉移
      var sd = slotOf(DB.items[it.id]);
      var cands = (p.inv || []).filter(function (x) { return x && !x.lock && slotOf(DB.items[x.id]) === sd && (c ? !cv(x) : !!cv(x)); }).slice(0, 30);
      right += '<div class="ax-h">轉移</div>';
      if (!cands.length) right += '<div class="ax-note">' + (c ? '背包裡沒有同部位、還沒刻印的裝備。' : '背包裡沒有同部位、有刻印的裝備。') + '</div>';
      cands.forEach(function (x) {
        var from = c ? 'eq:' + ui.slot : 'inv:' + x.uid, to = c ? 'inv:' + x.uid : 'eq:' + ui.slot, src = c ? it : x, fee = ACT.fee(src);
        right += K.rowHtml({ key: 'mv-' + x.uid, ico: K.invIco(x, 'inv'), name: c ? '移到這件：' + K.fullName(x) : '移到身上：【' + esc(label(cv(x))) + '】', color: '#e2e8f0', desc: c ? '' : K.fullName(x),
          req: K.reqTxt(have('gold'), fee, '金幣'), btns: [['mv:' + from + '>' + to, '轉移', have('gold') >= fee]] }, 'data-cv');
      });
    }
    h += '<div class="cv-grid"><div>' + left + '</div><div>' + right + '</div></div>';
    // 兌換
    var opt = function (cur) { return KINDS.map(function (k) { return '<option value="' + k.k + '"' + (k.k === cur ? ' selected' : '') + '>' + esc(nm(k.mat)) + '（' + fmt(have(k.mat)) + '）</option>'; }).join(''); };
    var a = KB[ui.exFrom] || KINDS[0];
    h += '<div class="ax-h">材料兌換</div>' + K.rowHtml({ key: 'ex', ico: K.itemIco(a.mat), name: '刻印材料 ' + EX.n + ' 個 → 其他種 1 個', color: '#fde68a',
      pick: '<select id="afk-cv-exf" aria-label="拿出去的材料">' + opt(ui.exFrom) + '</select> → <select id="afk-cv-ext" aria-label="換回來的材料">' + opt(ui.exTo) + '</select>',
      req: K.reqTxt(have(a.mat), EX.n, esc(nm(a.mat))) + '　' + K.reqTxt(have('gold'), EX.gold, '金幣'),
      btns: [['ex:1', '換 1 個', have(a.mat) >= EX.n && have('gold') >= EX.gold && ui.exFrom !== ui.exTo], ['ex:10', '換 10 個', have(a.mat) >= EX.n * 10 && have('gold') >= EX.gold * 10 && ui.exFrom !== ui.exTo]] }, 'data-cv');
    h += '<div class="ax-err">' + esc(ui.err) + '</div><div class="ax-msg">' + esc(ui.msg) + '</div>';
    return h;
  };
  var getItemFullNameSafe = function (it) { try { return getItemFullName(it); } catch (e) { return nm(it.id); } };
  var render = function (host) {
    var p = P(); if (!host) return;
    if (!p || !on(p)) { host.innerHTML = '<div class="ax-note">「刻刀今天不出鞘。」</div>'; return; }
    css(); K.repaint(host, html());
  };
  var bind = function (host) {
    host.addEventListener('click', function (ev) {
      var s = ev.target.closest('[data-cvs]'); if (s) { ui.slot = s.getAttribute('data-cvs'); ui.err = ''; ui.msg = ''; render(host); return; }
      var b = ev.target.closest('button[data-cv]'); if (!b || b.disabled) return;
      var a = b.getAttribute('data-cv'), err = null;
      if (a.indexOf('up:') === 0) err = ACT.up(ui.slot, a.slice(3) || undefined);
      else if (a.indexOf('mv:') === 0) { var q = a.slice(3).split('>'); err = ACT.move(q[0], q[1]); }
      else if (a.indexOf('ex:') === 0) err = ACT.exchange(ui.exFrom, ui.exTo, Number(a.slice(3)));
      ui.err = err || ''; ui.msg = err ? '' : '完成了。';
      render(host);
    });
    host.addEventListener('change', function (ev) {
      var id = ev.target.id, v = ev.target.value;
      if (id === 'afk-cv-exf') ui.exFrom = v; else if (id === 'afk-cv-ext') ui.exTo = v; else return;
      ui.err = ''; ui.msg = ''; render(host);
    });
  };
  var embed = function (div) {
    if (!div) return;
    var host = document.createElement('div'); host.className = 'afk-ax'; host.id = 'afk-cv';
    div.innerHTML = ''; div.appendChild(host);
    ui.err = ''; ui.msg = '';
    render(host); bind(host);
  };
  K.hookNpc(NPC_ID, NPC_N, '刻印師', embed);

  var api = W.__afkCarve = { NPC_ID: NPC_ID, KINDS: KINDS, KB: KB, DIRS: DIRS, SETS: SETS, ENG_COST: ENG_COST, SEAL_COST: SEAL_COST, EX: EX, MOVE: MOVE, SLOTS: SLOTS, DROPS: DROPS, SEAL_DROPS: SEAL_DROPS, RATE: RATE,
    PO: PO, PO_SETS: PO_SETS, PO_COST: PO_COST, PO_CAP: PO_CAP, PO_SET: PO_SET, poOf: poOf,
    CURSE: CURSE, ETCH: ETCH, FURY_N: FURY_N, KUN_ARMOR: KUN_ARMOR, KUN_DUR: KUN_DUR, SEAL_X: SEAL_X,
    fx: fx, bump: bump, cv: cv, label: label, kindVal: kindVal, act: ACT, nextStep: nextStep, have: have, durTotal: durTotal, durParts: durParts, durTick: durTick,
    onKill: onKill, dealt: dealt, ui: ui, embed: embed, render: render, paint: paint, mapName: mapName, stats: function () { return Object.assign({}, stats); }, ctx: ctx,
    roll: function () { return Math.random(); } };
  console.log('[AFK-carve] 已啟用：歐瑞村莊刻印師邪迪克爾（刻印與印記）');
})();

}catch(e){try{console.error("[pack] afk-carve.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-guardring.js */
/* ============================================================================
 * afk-guardring.js — 守護者之戒（設計稿 docs/guardian-ring-design.md 第三版，以第十三節「第三版定案」為準；
 *   外掛開關 guardring，預設開；經典模式完全沒有；轉生後才顯示、才生效）
 *
 *   一、一顆石頭、五個騎士各自的進度（p.afkGuard.k[騎士] = 0～6：0 沒有、1～3 上半部 ★1～★3、4～6 完整 ★1～★3）。
 *       同時只配戴一個「主誓約」（p.afkGuard.main）；第一次選免費，之後換主誓約 1 億金幣、只能在村莊。
 *       宙斯的光／闇（p.afkGuard.zeus＝'light'｜'dark'）免費切換，只能在村莊。
 *   二、效果（數值都在下面的表）：主誓約那一枚的專屬效果＋共通部分（3.6）＋騎士之印共鳴（第四節）。
 *       ★1、★2＝★3 的 50%、80%（冷卻、間隔不打折）。
 *       庇護者之戒（五個都金印）：主誓約完整 ★3＋其他四個騎士上半部 ★3 的專屬效果（月光的歐文形態不帶入；宙斯照目前的面）；
 *         守護者光環（只在次元裂縫難度）：五屬性抗性被侵蝕最多扣到 500（面板本來就不到 500 的照面板）。
 *       隱藏規則「守護傳承」（只寫在 docs/formulas.md）：職業是騎士、配戴任何一枚 → 戒指全部效果 ×1.5（冷卻、間隔、代價不乘），得到稱號。
 *   三、裝備格：裝備視窗第二頁、密奧正上方（核心補丁「守護者格」）。p.eq.guard 是不存進存檔、不被 for…in 掃到的唯讀屬性，
 *       只讓「掃 WEIGHT_COUNT_SLOTS 的地方」（異常狀態抵抗、負重）與裝備格看得到；其他數值都在 recomputeStats 之後直接加。
 *   四、滿月共用計時（W.__afkFullMoon）：現實時間每 24 分鐘有 4 分鐘滿月，戰鬥畫面左上角顯示月亮。
 *   五、五個騎士副本：劇情任務做完才開；只有席琳夢域鏡每天 3 次，次元裂縫難度每天 1 次（裂縫未開放時灰色）。
 *       3 波小怪＋1 王，限時 15 分鐘，打倒王才結束；換角色／重新整理接回（p.afkGuard.run，比照星途遠征）。
 *   六、可替換的表：TOKENS（專屬信物：原道具 id → 夢域鏡＋原名；原道具從所有掉落表拿掉）、BOSS_LINES（頭目台詞）、QUESTS（劇情對話）。
 *   七、材料掉落：四龍眼淚只在四龍副本（夢域鏡）的小怪掉、原本會掉的怪改成不掉；次元結晶與裂縫材料掛在 __afkDimRiftOn()。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'guardring', name: '守護者之戒', group: '遊戲內容', seal: true,
    desc: '轉生後在海音找伊席蘿蒂：五名騎士各自的劇情與副本，收集材料升級守護者之戒，配戴一枚當主誓約' });
  if (T && !T.enabled('guardring')) return;
  if (typeof DB === 'undefined' || !DB.items || !DB.mobs) return;
  var L = W.__afkLore, K = W.__afkNpcKit, X = W.__afkProc;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var QC = function (p) { return (typeof questCls === 'function') ? questCls(p) : (p && p.cls); };   // 11-16：覺醒職業照本職的任務線走
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var clog = function (h, c) { try { if (typeof logCombat === 'function' && !S().ff) logCombat(h, c || 'enemy'); } catch (e) {} };
  var tk = function () { return Number(S().ticks) || 0; };
  var rnd = function () { return api.roll(); };
  var fmt = function (n) { return Number(n || 0).toLocaleString(); };
  var dayKey = function () { return Math.floor((api.now() + 8 * 3600000) / 86400000); };
  var inTown = function () { try { return /^town_/.test(mapState.current || ''); } catch (e) { return false; } };
  var mobs = function () { return (typeof mapState !== 'undefined' && mapState.mobs) || []; };
  var hiddenOn = function () { return !T || T.enabled('hiddenbonus'); };

  // ═══════════════════════════ 一、騎士與數值 ═══════════════════════════
  var KEYS = ['moon', 'steel', 'swan', 'shadow', 'magic'];
  var KN = {
    moon:   { n: '月光騎士 絲莉安', s: '絲莉安', short: '月光', ele: 'wind',  c: '#a5b4fc', set: '月光', town: 'town_gludin',       ring: 'guardring-art/moon-96.png', big: 'guardring-art/moon-256.png' },
    steel:  { n: '鋼鐵騎士 阿頓',   s: '阿頓',   short: '鋼鐵', ele: 'fire',  c: '#fca5a5', set: '鐵衛', town: 'town_witon',        ring: 'guardring-art/steel-96.png', big: 'guardring-art/steel-256.png' },
    swan:   { n: '天鵝騎士 伊席蘿蒂', s: '伊席蘿蒂', short: '天鵝', ele: 'water', c: '#7dd3fc', set: '白鳥', town: 'town_heine',  ring: 'guardring-art/swan-96.png', big: 'guardring-art/swan-256.png' },
    shadow: { n: '影子騎士 克里斯特', s: '克里斯特', short: '影子', ele: 'earth', c: '#c4b5fd', set: '暗影', town: 'town_silent', ring: 'guardring-art/shadow-96.png', big: 'guardring-art/shadow-256.png' },
    magic:  { n: '魔法騎士 宙斯',   s: '宙斯',   short: '魔法', ele: 'all',   c: '#fde68a', set: null,   town: 'town_ivory_tower',  ring: 'guardring-art/magic-96.png', big: 'guardring-art/magic-256.png' }
  };
  var ART = { final: 'guardring-art/final-96.png', finalBig: 'guardring-art/final-256.png', stone: 'assets/icons/accessories/守護者的戒指.png' };   // 戒指圖：scripts/build-guardring-icons.py
  var ELES = ['fire', 'water', 'wind', 'earth'], ELE_N = { fire: '火', water: '水', wind: '風', earth: '地' };
  // 專屬效果：[上半部 ★3, 完整 ★3]（★1、★2 照比例）
  var VAL = {
    moon:   { abn: [5, 10], resNone: [10, 20], cleanse: [15, 25], owen: [1, 2] },
    steel:  { dr: [10, 20], mhp: [800, 1500], weight: [1000, 2000], iron: [20, 30], rcd: [10, 20] },
    swan:   { healIn: [15, 25], waterTrue: [40, 80], song: [3, 5], pet: [20, 40], petTaken: [10, 20] },
    shadow: { durX: [5, 10], er: [8, 12], vsAbn: [3, 5], shadowStep: [1, 1] },
    magic:  { regen: [50, 100], res5: [30, 60], magTaken: [10, 20], mhp: [300, 600], mmp: [300, 600] }
  };
  var CD = { cleanse: [20, 15], song: [30, 20], shadowStep: [10, 5] };   // 秒，不打折
  var OWEN = { every: 5, cost: 10 };   // 歐文：每 5 秒回血；代價：你造成的傷害 −10%（不打折、不乘守護傳承）
  var ZEUS = { light: { regen: [50, 100], magTaken: [5, 5] }, dark: { magDmg: [5, 10], mpCost: [10, 15], healCut: 10 } };
  // 玩家 2026-11-05 12:38：上半部 ★1／★2＝上半部 ★3 的 50%／80%；完整 ★1／★2＝上半部 ★3 ＋（完整 ★3 − 上半部 ★3）× 33%／67%
  var r1 = function (v) { return v >= 10 ? Math.round(v) : Math.round(v * 10) / 10; };
  var STAR_SCALE = [0.5, 0.8, 1], FULL_STEP = [0.33, 0.67, 1];
  var stepVal = function (pair, s) { return s <= 3 ? pair[0] * STAR_SCALE[s - 1] : pair[0] + (pair[1] - pair[0]) * FULL_STEP[s - 4]; };
  // 冷卻／間隔：上半部不打折（上半部 ★3 的值）；完整 ★1／★2 照同樣比例往完整 ★3 內插，取整到秒時往短的取
  var stepCd = function (pair, s) { return s <= 3 ? pair[0] : Math.floor(pair[0] + (pair[1] - pair[0]) * FULL_STEP[s - 4] + 1e-9); };
  // 共通部分（3.6）：第 1～6 階段
  //   照 3.6 表的上半部 ★3、完整 ★3；其他四星跟專屬效果同一套（上半部 50%／80%、完整 33%／67% 內插；玩家 2026-11-05 13:51）
  var COMMON = { abn: [0, 0, 20, 0, 0, 30], dur: [0, 0, 12, 0, 0, 20], pet: [0, 0, 35, 0, 0, 60], weight: [0, 0, 1200, 0, 0, 2000], mhp: [0, 0, 1000, 0, 0, 1800] };
  Object.keys(COMMON).forEach(function (f) { var c = COMMON[f]; [1, 2, 4, 5].forEach(function (s) { c[s - 1] = r1(stepVal([c[2], c[5]], s)); }); });
  // 騎士之印（第四節）：[印數, 銀, 金]
  var RESO = {
    2: { silver: { abn: 5 }, gold: { abn: 10 } },
    3: { silver: { dur: 5 }, gold: { dur: 8 } },
    4: { silver: { pet: 10, weight: 500 }, gold: { pet: 20, weight: 1000 } },
    5: { silver: { guard: 40, cd: 180, mercs: false }, gold: { guard: 60, cd: 120, mercs: true } }
  };
  var GUARD = { hpPct: 25, dur: 5 };   // 五騎士的守護：HP 第一次低於 25%，5 秒
  var CAPS = { abn: 100, overStep: 10, overGain: 2, overMax: 10, durMax: 70, auraFloor: 500 };
  var CC = ['stun', 'freeze', 'stone', 'paralyze', 'sleep'];
  var DEBUFFS = ['stun', 'freeze', 'stone', 'poison', 'burn', 'scald', 'bleed', 'sleep', 'silence', 'paralyze', 'magicseal', 'armorBreak', 'slowAtk', 'bind',
    'blind', 'weaken', 'disease', 'potionFrost', 'foulWater', 'slow', 'broken', 'confuse', 'panic', 'terror', 'fragile', 'curse', 'decay', 'mrhalf'];
  var half = function (s) { return s >= 4 ? 1 : 0; };
  var star = function (s) { return s >= 4 ? s - 3 : s; };
  var stageN = function (s) { return !s ? '未取得' : (s <= 3 ? '上半部 ★' + s : '完整 ★' + (s - 3)); };
  var markOf = function (s) { return s >= 6 ? 'gold' : s >= 3 ? 'silver' : null; };
  // 某騎士某階段的專屬效果（未乘守護傳承）
  var valOf = function (k, s, opt) {
    opt = opt || {}; if (!(s > 0) || !VAL[k]) return null;
    var o = {};
    Object.keys(VAL[k]).forEach(function (f) { o[f] = r1(stepVal(VAL[k][f], s)); });
    if (o.cleanse != null) o.cleanseCd = stepCd(CD.cleanse, s);
    if (o.song != null) o.songCd = stepCd(CD.song, s);
    if (o.shadowStep != null) o.shadowCd = stepCd(CD.shadowStep, s);
    if (k === 'moon' && opt.noOwen) delete o.owen;
    if (k === 'magic' && opt.face !== 'none') {
      var face = opt.face === 'dark' ? 'dark' : 'light';
      if (face === 'light') { o.regen += r1(stepVal(ZEUS.light.regen, s)); o.magTaken += r1(stepVal(ZEUS.light.magTaken, s)); }
      else { o.magDmg = r1(stepVal(ZEUS.dark.magDmg, s)); o.mpCost = r1(stepVal(ZEUS.dark.mpCost, s)); o.healCut = ZEUS.dark.healCut; }
    }
    return o;
  };
  var txtOf = function (k, o) {
    if (!o) return [];
    var t = [];
    if (k === 'moon') {
      t.push('異常狀態抵抗 +' + o.abn + '%', '無屬性抗性 +' + o.resNone, '月光庇護：被暈眩、冰凍、石化、麻痺、睡眠時 ' + o.cleanse + '% 機率立刻解除（冷卻 ' + o.cleanseCd + ' 秒）');
      if (o.owen != null) t.push('歐文：滿月時切換成歐文，全隊（你、傭兵、寵物、召喚物）每 ' + OWEN.every + ' 秒回最大 HP ' + o.owen + '%；這段時間你造成的傷害 −' + OWEN.cost + '%');
    } else if (k === 'steel') {
      t.push('傷害減免 +' + o.dr, '最大 HP +' + fmt(o.mhp), '負重 +' + fmt(o.weight), '鋼鐵之軀：暈眩、麻痺、冰凍、石化期間受到的傷害 −' + o.iron + '%', '遠距離爆擊傷害 +' + o.rcd + '%');
    } else if (k === 'swan') {
      t.push('受到的治療 +' + o.healIn + '%', '對弱點是水屬性的怪，每次打中額外 ' + o.waterTrue + ' 點真實傷害', '天鵝之歌：每 ' + o.songCd + ' 秒，全隊各清除 1 個異常狀態，並回最大 HP ' + o.song + '%',
        '寵物與召喚物傷害、命中 +' + o.pet, '寵物與召喚物受到的傷害 −' + o.petTaken + '%');
    } else if (k === 'shadow') {
      t.push('異常狀態持續時間 −' + o.durX + '%', '迴避 +' + o.er, '影遁：迴避成功時，下一個上身的異常狀態無效（冷卻 ' + o.shadowCd + ' 秒）', '對處於異常狀態的目標，造成的傷害 +' + o.vsAbn + '%');
    } else if (k === 'magic') {
      t.push('HP、MP 自然恢復量與每罐治癒藥水 +' + o.regen, '火、水、風、地、無屬性抗性各 +' + o.res5, '受到的魔法傷害 −' + o.magTaken + '%', '最大 HP、MP 各 +' + fmt(o.mhp));
      if (o.magDmg != null) t.push('黑暗之星：魔法傷害 +' + o.magDmg + '%、攻擊魔法 MP 消耗 −' + o.mpCost + '%、受到的治療 −' + o.healCut + '%');
    }
    return t;
  };

  // ═══════════════════════════ 二、道具 ═══════════════════════════
  var addItem = function (id, def) { if (!DB.items[id]) DB.items[id] = Object.assign({ type: 'etc', p: 0, gachaWeight: 0, noJunk: true, noSell: true, noUse: true, weight: 0 }, def); try { if (typeof ITEM_WEIGHTS !== 'undefined' && ITEM_WEIGHTS[DB.items[id].n] == null) ITEM_WEIGHTS[DB.items[id].n] = 0; } catch (e) {} return DB.items[id]; };
  var IMG = function (f) { return 'assets/icons/items/' + f + '.png'; };
  var M = {
    emblem: 'afk_guard_emblem', shard: 'afk_guard_shard', dim: 'afk_guard_dimcrystal',
    oath: { fire: 'afk_guard_oath_fire', water: 'afk_guard_oath_water', wind: 'afk_guard_oath_wind', earth: 'afk_guard_oath_earth' },
    tear: { earth: 'ttmi_9636', fire: 'ttmi_9637', water: 'ttmi_9638', wind: 'ttmi_9639' },
    contempt: { fire: 'afk_contempt_fire', water: 'afk_contempt_water', wind: 'afk_contempt_wind', earth: 'afk_contempt_earth' },
    dream: 'afk_dream_crystal', key: 'afk_abyss_key'
  };
  // 裂縫材料：次元裂縫（docs/dimension-rift-design.md）還沒做；先用這幾個 id，裂縫做好時換成它的 id 即可（已經有的道具不會被覆蓋）
  var RIFT = { glim: 'afk_guard_rift_glim', memory: 'afk_guard_rift_memory', thread: 'afk_guard_rift_thread', sand: 'afk_guard_rift_sand', scale: 'afk_guard_rift_scale' };
  addItem(M.emblem, { n: '褪色的誓約紋章', c: 'text-amber-200', img: IMG('冥法軍團印記'), d: '五名騎士按在守護者之石上的誓約，褪了色仍看得出紅獅的紋樣。騎士副本的王掉落；升級守護者之戒的上半部要用。' });
  addItem(M.shard, { n: '斷誓的環片', c: 'text-slate-200', img: IMG('原石碎片'), d: '從裂縫裡撿回來的戒環碎片。升級守護者之戒的完整版要用。' });
  addItem(M.dim, { n: '次元結晶（戒）', c: 'text-sky-300', img: IMG('召喚球碎片'), d: '次元裂縫裡凝成的結晶。升級守護者之戒（上半部 ★3）要用。' });
  ELES.forEach(function (e) { addItem(M.oath[e], { n: '龍誓結晶(' + ELE_N[e] + ')', c: 'text-orange-200', img: IMG('哀石結晶'), d: '四龍副本・次元裂縫的最終龍留下的結晶。升級守護者之戒的完整版要用。' }); });
  addItem(RIFT.glim, { n: '裂縫碎光（戒）', c: 'text-sky-200', img: IMG('光明的鱗片'), d: '次元裂縫裡的碎光。守護者之戒專用：跟一般的裂縫碎光一起掉落（同樣數量）。' });
  addItem(RIFT.memory, { n: '席琳的水之記憶（戒）', c: 'text-cyan-200', img: IMG('人魚之鱗'), d: '次元裂縫裡席琳留下的記憶。守護者之戒專用：跟一般的席琳的水之記憶一起掉落（同樣數量）。' });
  addItem(RIFT.thread, { n: '天空的縫線（戒）', c: 'text-indigo-200', img: IMG('封印的妖怪之魂'), d: '縫補天空用的線。守護者之戒專用：跟一般的天空的縫線一起掉落（同樣數量）。' });
  addItem(RIFT.sand, { n: '凝結的時之沙（戒）', c: 'text-yellow-200', img: IMG('冰之結晶'), d: '凝住的時間。守護者之戒專用：跟一般的凝結的時之沙一起掉落（同樣數量）。' });
  addItem(RIFT.scale, { n: '侵蝕龍鱗（戒）', c: 'text-purple-300', img: IMG('地龍鱗'), d: '被侵蝕的龍鱗。守護者之戒專用：跟一般的侵蝕龍鱗一起掉落（同樣數量）。' });
  // 專屬信物（第十三節：從目前會掉落的道具挑，新做「夢域鏡 ＋原名」；原道具 11-20 起恢復原本的掉落與古物學者委託）
  //   2026-11-05 同事調查的首選（尚待玩家確認，可替換）：原道具留在 AFK_TTMI_ITEMS.junk() 清單裡（劇情委託靠排序位置），只是不掉、不抽
  var TOKENS = {
    moon:   { base: 'ttmi_14564', n: '圓月寶珠（戒）' },
    steel:  { base: 'ttmi_11479', n: '火神之槌（戒）' },
    swan:   { base: 'ttmi_9643',  n: '古老水珍珠（戒）' },
    shadow: { base: 'ttmi_4319',  n: '闇之氣息（戒）' },
    magic:  { base: 'ttmi_7090',  n: '占星術師的符咒（戒）' }
  };
  var tokenId = function (k) { return 'afk_guard_token_' + k; };
  var syncTokens = function () {
    KEYS.forEach(function (k) {
      var t = TOKENS[k], b = t.base && DB.items[t.base], id = tokenId(k), d = DB.items[id] || addItem(id, {});
      d.n = t.n || (b ? b.n + '（戒）' : '信物（戒）');   // 11-20 Ping：改成「○○（戒）」跟其他戒指材料一致
      d.c = 'text-fuchsia-300'; d.img = (b && b.img) || IMG('光明的鱗片');
      d.d = KN[k].s + '的試煉（夢域鏡）裡，王必掉的信物；次元裂縫難度不掉。升級' + KN[k].short + '守護者之戒的上半部要用。';
    });
  };
  syncTokens();
  // 戒指（只顯示在裝備格，不會出現在背包）
  var ringId = function (k) { return 'afk_guard_ring_' + k; };
  KEYS.forEach(function (k) {
    DB.items[ringId(k)] = DB.items[ringId(k)] || { n: KN[k].short + '守護者之戒', type: 'acc', slot: 'guard', req: 'all', safe: 0, p: 0, gachaWeight: 0, noEnhance: true, noTrade: true, noSell: true, noJunk: true,
      weight: 0, c: 'c-legend', img: KN[k].ring, afkGuard: k, d: KN[k].n + '的守護者之戒。' };
    try { if (typeof ITEM_WEIGHTS !== 'undefined') ITEM_WEIGHTS[DB.items[ringId(k)].n] = 0; } catch (e) {}
  });
  try { if (typeof WEIGHT_COUNT_SLOTS !== 'undefined' && WEIGHT_COUNT_SLOTS.indexOf('guard') < 0) WEIGHT_COUNT_SLOTS.push('guard'); } catch (e) {}

  // 材料：上半部（第八節＋第十三節）、完整
  var REFINE_PART = { heart: 'rem_heart', eye: 'rem_eye', scale: 'rem_scale', blood: 'rem_blood', bone: 'rem_bone' };
  var COST = {
    up: [
      { emblem: 30, token: 10,  refine: { heart: 5, eye: 5, scale: 20 },  contempt: 3, dream: 5000, dim: 0,    key: 1, dia: 10000 },
      { emblem: 40, token: 20, refine: { heart: 8, eye: 8, blood: 20 },  contempt: 5, dream: 8000, dim: 0,    key: 3, dia: 15000 },
      { emblem: 60, token: 30, refine: { heart: 10, eye: 10, bone: 30 }, contempt: 8, dream: 0,    dim: 1000, key: 5, dia: 20000 }
    ],
    full: [
      { shard: 10, oath: 20, scale: 10, tear: 500, rift: { glim: 300 },  sand: 0, dia: 30000 },
      { shard: 15, oath: 30, scale: 15, tear: 500, rift: { memory: 1 },  sand: 5, dia: 50000 },
      { shard: 25, oath: 50, scale: 25, tear: 500, rift: { thread: 2 },  sand: 0, dia: 100000 }
    ],
    change: 100000000
  };
  var DREAM_SET = { '月光': '血月', '白鳥': '冥鴉', '鐵衛': '冥鐵', '暗影': '深淵' };
  // 淬鍊材料（席琳遺骸夢域淬鍊過的「血月之心」這類）：背包裡、沒上鎖、夢域淬鍊過、指定套裝的指定部位
  var refineName = function (set, part) { return (DREAM_SET[set] || set) + (DB.items[REFINE_PART[part]] || {}).n; };
  var refineList = function (set, part) {
    var p = P(); if (!p) return [];
    var want = set + '夢', id = REFINE_PART[part];
    return (p.inv || []).filter(function (it) { return it && it.id === id && !it.lock && it.seteff === want; });
  };
  var refineCount = function (set, part) { return refineList(set, part).reduce(function (s, it) { return s + Math.max(1, Number(it.cnt) || 1); }, 0); };
  var refineTake = function (set, part, n) {
    var p = P(), list = refineList(set, part);
    for (var i = 0; i < list.length && n > 0; i++) { var it = list[i], c = Math.max(1, Number(it.cnt) || 1), u = Math.min(c, n); n -= u; if (c - u <= 0) p.inv.splice(p.inv.indexOf(it), 1); else it.cnt = c - u; }
    return n <= 0;
  };
  var have = function (id) { try { return typeof questCountId === 'function' ? questCountId(id) : 0; } catch (e) { return 0; } };
  var haveWh = function (id) { try { return typeof whCountId === 'function' ? whCountId(id) : 0; } catch (e) { return 0; } };
  var take = function (id, n) { if (!(n > 0)) return; if (typeof questConsumeId === 'function') questConsumeId(id, n); };
  var c4 = function (n) { return Math.ceil(n / 4); };
  // 下一星需要的材料：[{ kind:'item'|'refine'|'dia', id, set, part, n, label }]
  var needOf = function (k, s) {
    var out = [], add = function (o) { if (o.n > 0) out.push(o); };
    if (s >= 6) return out;
    var ele = KN[k].ele, magic = k === 'magic';
    if (s < 3) {
      var c = COST.up[s];
      add({ id: M.emblem, n: c.emblem }); add({ id: tokenId(k), n: c.token });
      if (magic) {
        ['moon', 'steel', 'swan', 'shadow'].forEach(function (o) { Object.keys(c.refine).forEach(function (part) { add({ kind: 'refine', set: KN[o].set, part: part, n: c4(c.refine[part]) }); }); });
        ELES.forEach(function (e) { add({ id: M.contempt[e], n: Math.ceil(c.contempt / 2) }); });
        add({ id: M.key, n: c.key });
      } else {
        Object.keys(c.refine).forEach(function (part) { add({ kind: 'refine', set: KN[k].set, part: part, n: c.refine[part] }); });
        add({ id: M.contempt[ele], n: c.contempt });
      }
      add({ id: M.dream, n: c.dream }); add({ id: M.dim, n: c.dim });
      add({ kind: 'dia', n: c.dia });
    } else {
      var f = COST.full[s - 3];
      add({ id: M.shard, n: f.shard });
      if (magic) { ELES.forEach(function (e) { add({ id: M.oath[e], n: c4(f.oath) }); add({ id: M.tear[e], n: c4(f.tear) }); }); add({ id: RIFT.sand, n: f.sand }); }
      else { add({ id: M.oath[ele], n: f.oath }); add({ id: M.tear[ele], n: f.tear }); }
      add({ id: RIFT.scale, n: f.scale });
      Object.keys(f.rift).forEach(function (rk) { add({ id: RIFT[rk], n: f.rift[rk] * (k === 'swan' && rk === 'memory' ? 2 : 1) }); });
      add({ kind: 'dia', n: f.dia });
    }
    return out;
  };
  var needHave = function (x) {
    if (x.kind === 'refine') return refineCount(x.set, x.part);
    if (x.kind === 'dia') { var DC = W.__afkDiaCost; return DC && !DC.check(x.n) ? x.n : 0; }
    return have(x.id);
  };
  var needLabel = function (x) {
    if (x.kind === 'refine') return refineName(x.set, x.part) + '（夢域淬鍊）';
    if (x.kind === 'dia') { var DC = W.__afkDiaCost; return DC ? DC.txt(x.n) : '龍之鑽石 ' + fmt(x.n); }
    return (DB.items[x.id] || {}).n || x.id;
  };

  // ═══════════════════════════ 三、狀態 ═══════════════════════════
  var store = function (p) {
    p = p || P(); if (!p) return null;
    var g = p.afkGuard;
    if (!g || typeof g !== 'object') g = p.afkGuard = {};
    if (!g.k || typeof g.k !== 'object') g.k = {};
    if (!g.q || typeof g.q !== 'object') g.q = {};
    if (g.zeus !== 'dark') g.zeus = 'light';
    if (g.day !== dayKey()) { g.day = dayKey(); g.used = {}; }
    if (!g.used || typeof g.used !== 'object') g.used = {};
    return g;
  };
  var stageOf = function (p, k) { var g = p && p.afkGuard; var v = g && g.k ? Math.max(0, Math.min(6, Math.floor(Number(g.k[k]) || 0))) : 0; if (W.__afkTpGet) v = Math.max(0, Math.min(6, Math.floor(W.__afkTpGet(p, 'guard', k, v)))); return v; };
  var sysOn = function (p) { return !!(p && !p.classicMode && (Number(p.rebirth) || 0) > 0); };
  var mainOf = function (p) { var g = p && p.afkGuard; var k = g && g.main; return (k && KN[k] && stageOf(p, k) > 0) ? k : null; };
  var legacy = function (p) { return !!(p && hiddenOn() && sysOn(p) && p.cls === 'knight' && mainOf(p)); };
  var shelter = function (p) { return !!(p && mainOf(p) && KEYS.every(function (k) { return stageOf(p, k) >= 6; })); };
  var marks = function (p) { var n = 0, g = 0; KEYS.forEach(function (k) { var m = markOf(stageOf(p, k)); if (m) n++; if (m === 'gold') g++; }); return { n: n, gold: g }; };
  var riftOn = function () { try { return typeof W.__afkDimRiftOn === 'function' && !!W.__afkDimRiftOn(); } catch (e) { return false; } };
  var dreamOn = function (p) { p = p || P(); return !!(p && !p.classicMode && p.sherineDream && p.sherineMad); };

  // 全部效果（已乘守護傳承）
  var ZERO = function () { return { abn: 0, dur: 0, durX: 0, durR: 0, pet: 0, weight: 0, mhp: 0, mmp: 0, dr: 0, er: 0, resNone: 0, res5: 0, regen: 0, rcd: 0, healIn: 0, healCut: 0,
    waterTrue: 0, petTaken: 0, magTaken: 0, iron: 0, vsAbn: 0, magDmg: 0, mpCost: 0, cleanse: null, song: null, shadow: null, owen: null, guard: null }; };
  var compute = function (p) {
    var E = ZERO(); E.on = false;
    if (!p || !sysOn(p)) return E;
    var main = mainOf(p); if (!main) return E;
    var s = stageOf(p, main), g = store(p), face = g.zeus;
    E.on = true; E.main = main; E.stage = s; E.legacy = legacy(p); E.mult = E.legacy ? 1.5 : 1; E.shelter = shelter(p);
    var addV = function (k, o) {
      if (!o) return;
      ['abn', 'pet', 'weight', 'mhp', 'mmp', 'dr', 'er', 'resNone', 'res5', 'regen', 'rcd', 'healIn', 'waterTrue', 'petTaken', 'magTaken', 'iron', 'vsAbn', 'magDmg', 'mpCost'].forEach(function (f) { if (o[f]) E[f] += o[f]; });
      if (o.durX) E.durX = Math.round((1 - (1 - E.durX / 100) * (1 - o.durX / 100)) * 10000) / 100;
      if (o.healCut) E.healCut += o.healCut;
      if (o.cleanse) E.cleanse = { ch: o.cleanse, cd: o.cleanseCd };
      if (o.song) E.song = { pct: o.song, cd: o.songCd };
      if (o.shadowStep) E.shadow = { cd: o.shadowCd };
      if (o.owen) E.owen = { pct: o.owen };
    };
    addV(main, valOf(main, s, { face: face }));
    if (E.shelter) KEYS.forEach(function (k) { if (k !== main) addV(k, valOf(k, 3, { face: face, noOwen: true })); });
    var i = s - 1;
    E.abn += COMMON.abn[i]; E.dur = COMMON.dur[i]; E.pet += COMMON.pet[i]; E.weight += COMMON.weight[i]; E.mhp += COMMON.mhp[i];
    var mk = marks(p); E.marks = mk;
    [2, 3, 4, 5].forEach(function (n) {
      if (mk.n < n) return;
      var R = mk.gold >= n ? RESO[n].gold : RESO[n].silver;
      if (R.abn) E.abn += R.abn; if (R.dur) E.durR = R.dur; if (R.pet) E.pet += R.pet; if (R.weight) E.weight += R.weight;
      if (R.guard) E.guard = { red: R.guard, cd: R.cd, mercs: R.mercs, gold: mk.gold >= n };
    });
    var x15 = function (v) { return Math.round(v * 1.5 * 10) / 10; };
    if (E.legacy) {
      ['abn', 'dur', 'durX', 'durR', 'pet', 'weight', 'mhp', 'mmp', 'dr', 'er', 'resNone', 'res5', 'regen', 'rcd', 'healIn', 'waterTrue', 'petTaken', 'magTaken', 'iron', 'vsAbn', 'magDmg', 'mpCost'].forEach(function (f) { E[f] = x15(E[f]); });
      if (E.cleanse) E.cleanse.ch = x15(E.cleanse.ch); if (E.song) E.song.pct = x15(E.song.pct); if (E.owen) E.owen.pct = x15(E.owen.pct); if (E.guard) E.guard.red = x15(E.guard.red);
    }
    ['durX', 'magTaken', 'petTaken', 'iron', 'mpCost'].forEach(function (f) { E[f] = Math.min(90, E[f]); });
    if (E.guard) E.guard.red = Math.min(90, E.guard.red);
    if (E.cleanse) E.cleanse.ch = Math.min(100, E.cleanse.ch);
    E.aura = E.shelter && riftOn();
    return E;
  };
  var cache = { p: null, v: null, at: -1 };
  var cur = function () { var p = P(); if (!cache.v || cache.p !== p || cache.at !== tk()) cache = { p: p, v: compute(p), at: tk() }; return cache.v; };
  var refresh = function () { cache.v = null; try { if (typeof recomputeStats === 'function' && P()) recomputeStats(); } catch (e) {} };

  // ── 裝備格（唯讀屬性：不存檔、for…in 掃不到）──
  var VIRT = {}; KEYS.forEach(function (k) { VIRT[k] = { id: ringId(k), uid: 'afk-guard-' + k, en: 0, cnt: 1 }; });
  var slotOn = function (p) { return !!(p && sysOn(p) && (!T || T.enabled('guardring'))); };
  W.__afkGuardSlotOn = slotOn;
  // 11-18 19:18 Ping：守護者之戒自己那套裂縫材料開始掉——裂縫掉同名材料時（次元裂縫怪物、裂縫副本），同時給一份戒指用的
  var TWIN = { afk_rift_shard: RIFT.glim, afk_rd_water: RIFT.memory, afk_rd_thread: RIFT.thread, afk_rd_sand: RIFT.sand, afk_rd_scale: RIFT.scale };
  W.__afkGuardTwin = function (id, n) { var t = TWIN[id], p = P(); if (!t || !(n > 0) || !slotOn(p)) return; try { gainItem(t, n, true, true); } catch (e) {} };
  var ensureSlot = function (p) {
    if (!p || !p.eq || typeof p.eq !== 'object') return;
    var d = Object.getOwnPropertyDescriptor(p.eq, 'guard');
    if (d && d.get && d.get.__afkGuard) return;
    if (d && !d.configurable) return;
    try {
      delete p.eq.guard;
      var getter = function () { var q = P(); if (q && q.eq !== this) q = null; var who = q || p; if (!slotOn(who)) return null; var k = mainOf(who); return k ? VIRT[k] : null; };
      getter.__afkGuard = true;
      Object.defineProperty(p.eq, 'guard', { get: getter, set: function () {}, enumerable: false, configurable: true });
    } catch (e) {}
  };
  // 異常狀態抵抗、負重放在戒指上（核心掃 WEIGHT_COUNT_SLOTS）
  var syncRing = function (p) {
    var E = compute(p), mk = E.marks || { n: 0, gold: 0 };
    KEYS.forEach(function (k) {
      var d = DB.items[ringId(k)]; if (!d) return;
      var on = E.on && E.main === k;
      d.abnormalResist = on ? E.abn : 0; d.weightCap = on ? E.weight : 0;
      d.img = on && E.shelter ? ART.final : KN[k].ring;   // 庇護者之戒：換成第六張圖
      d.d = KN[k].n + '的守護者之戒。' + (on ? '【主誓約：' + KN[k].short + ' ' + stageN(E.stage) + '】【騎士之印：金 ' + mk.gold + '、銀 ' + (mk.n - mk.gold) + '】' : '');
    });
    return E;
  };

  // ═══════════════════════════ 四、數值掛點 ═══════════════════════════
  var RES4 = ['resFire', 'resWater', 'resWind', 'resEarth'];
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      var p = P();
      try { if (p) { ensureSlot(p); syncRing(p); } cache.v = null; } catch (e) {}
      var r = oRe.apply(this, arguments);
      try {
        if (p && p.d && slotOn(p)) {
          var E = cur(), d = p.d; if (E.on) {
            d.dr = (Number(d.dr) || 0) + E.dr; d.er = (Number(d.er) || 0) + E.er;
            RES4.forEach(function (k) { d[k] = (Number(d[k]) || 0) + E.res5; });
            d.resNone = (Number(d.resNone) || 0) + E.res5 + E.resNone;
            d.hpR = (Number(d.hpR) || 0) + E.regen; d.mpR = (Number(d.mpR) || 0) + E.regen;
            d.rangedCritDmg = (Number(d.rangedCritDmg) || 0) + E.rcd;
          }
        }
      } catch (e) { console.warn('[AFK-guardring] stats', e); }
      return r;
    };
    try { (0, eval)('recomputeStats = window.recomputeStats'); } catch (e) {}
  }
  if (W.__afkMaxAdd && W.__afkMaxAdd.add) W.__afkMaxAdd.add(function (p) { if (!p || p !== P() || !slotOn(p)) return; var E = cur(); if (!E.on) return; if (E.mhp) p.mhp = (Number(p.mhp) || 0) + E.mhp; if (E.mmp) p.mmp = (Number(p.mmp) || 0) + E.mmp; });
  // 寵物、召喚物
  var petAdd = function (r) { var p = P(); if (!p || !slotOn(p) || !r) return r; var E = cur(); if (E.on && E.pet) { r.dmg = (r.dmg || 0) + E.pet; r.hit = (r.hit || 0) + E.pet; } return r; };
  if (typeof W.petGearBonus === 'function') {
    var oPG = W.petGearBonus;
    W.petGearBonus = function () { var r = oPG.apply(this, arguments); try { r = petAdd(r); } catch (e) {} return r; };
    try { (0, eval)('petGearBonus = window.petGearBonus'); } catch (e) {}
  }
  if (typeof W.summonGearBonus === 'function') {
    var oSG = W.summonGearBonus;
    W.summonGearBonus = function (owner) { var r = oSG.apply(this, arguments); try { if (!owner || owner === P()) r = petAdd(r); } catch (e) {} return r; };
    try { (0, eval)('summonGearBonus = window.summonGearBonus'); } catch (e) {}
  }
  // 受到的治療（治療魔法、治癒藥水）
  var healPct = function () { var E = cur(); return E.on ? E.healIn - E.healCut : 0; };
  if (typeof W.rollHealingSpell === 'function') {
    var oHeal = W.rollHealingSpell;
    W.rollHealingSpell = function (sk, dS, caster, target) {
      var v = oHeal.apply(this, arguments);
      try { if (v > 0 && target && target === P() && slotOn(target)) { var h = healPct(); if (h) v = Math.max(1, Math.floor(v * (1 + h / 100))); } } catch (e) {}
      return v;
    };
    try { (0, eval)('rollHealingSpell = window.rollHealingSpell'); } catch (e) {}
  }
  if (typeof W.playerEquipPotionBonusPct === 'function') {
    var oPot = W.playerEquipPotionBonusPct;
    W.playerEquipPotionBonusPct = function () { var v = oPot.apply(this, arguments); try { var p = P(); if (p && slotOn(p)) v += healPct(); } catch (e) {} return v; };
    try { (0, eval)('playerEquipPotionBonusPct = window.playerEquipPotionBonusPct'); } catch (e) {}
  }
  // 攻擊魔法的 MP 消耗（黑暗之星）
  var hookCost = function () {
    var R = W.AFK_RELIC_RUNTIME; if (!R || typeof R.castCost !== 'function' || R.castCost._afkGuard || R._afkGuardCost) return; R._afkGuardCost = true;
    var o = R.castCost;
    R.castCost = function (actor, skill) {
      var v = o.apply(this, arguments);
      try { if (actor && actor === P() && slotOn(actor) && skill && skill.type === 'atk' && v > 0 && v < Number.MAX_SAFE_INTEGER) { var m = cur().mpCost; if (m > 0) v = Math.max(0, Math.ceil(v * (1 - m / 100))); } } catch (e) {}
      return v;
    };
    Object.keys(o).forEach(function (f) { R.castCost[f] = o[f]; });   // 其他外掛（afk-carve）認自己的旗標，load 時才不會再包一層
    R.castCost._afkGuard = true;
  };
  hookCost(); W.addEventListener('load', hookCost);
  // 寵物、召喚物受到的傷害
  var hookComp = function () {
    var R = W.AFK_RELIC_COMPANIONS; if (!R || typeof R.incoming !== 'function' || R.incoming._afkGuard || R._afkGuardIn) return; R._afkGuardIn = true;
    var o = R.incoming;
    R.incoming = function (ent, dmg) {
      var v = o.apply(this, arguments);
      try { var p = P(); if (p && ent && ent !== p && (p.allies || []).indexOf(ent) < 0 && slotOn(p) && v > 0) { var c = cur().petTaken; if (c > 0) v = Math.max(1, Math.floor(v * (1 - c / 100))); } } catch (e) {}
      return v;
    };
    Object.keys(o).forEach(function (f) { R.incoming[f] = o[f]; });
    R.incoming._afkGuard = true;
  };
  hookComp(); W.addEventListener('load', hookComp);
  // 受到的傷害（核心合併）：魔法、鋼鐵之軀、五騎士的守護
  var ccOn = function (st) { if (!st) return false; for (var i = 0; i < CC.length; i++) if ((Number(st[CC[i]]) || 0) > 0) return true; return false; };
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob, kind) {
    var p = P(); if (!p || !slotOn(p)) return 1;
    var E = cur(); if (!E.on) return 1;
    var m = 1;
    if (ent === p) {
      if (kind === 'magic' && E.magTaken) m *= 1 - E.magTaken / 100;
      if (E.iron && ccOn(p.statuses)) m *= 1 - E.iron / 100;
      if (E.guard && tk() < (Number(p._gdGuardUntil) || 0)) m *= 1 - E.guard.red / 100;
    } else if ((p.allies || []).indexOf(ent) >= 0) {
      if (E.guard && E.guard.mercs && tk() < (Number(ent._gdGuardUntil) || 0)) m *= 1 - E.guard.red / 100;
    }
    return m;
  });

  // ── 滿月（共用計時）──
  var MOON = { cycle: 24 * 60000, full: 4 * 60000 };
  var fullMoon = function () { var t = api.now() % MOON.cycle; return t >= 0 && t < MOON.full; };
  var moonLeft = function () { var t = api.now() % MOON.cycle; return fullMoon() ? MOON.full - t : MOON.cycle - t; };
  if (!W.__afkFullMoon) W.__afkFullMoon = { on: fullMoon, left: moonLeft, MOON: MOON };
  var owenOn = function (p) { var E = cur(); return !!(E.on && E.owen && fullMoon() && p && !p.dead); };

  var fire = function (key, label, color) {
    if (!X) return; var E = cur();
    X.pop('gd' + key, KN[E.main] ? KN[E.main].ring : '', label, color || '#fde68a');
    X.note('gd' + key, '<span style="color:' + (color || '#fde68a') + '">💍【' + esc(label) + '】</span>');
  };
  var isPartyMember = function (a) { var p = P(); return !!(p && a && (a === p || (p.allies || []).indexOf(a) >= 0)); };
  var stOf = function (e) { var p = P(); return e === p ? p.statuses : (e.statuses || e._statuses); };
  var clearOne = function (e) { var st = stOf(e); if (!st) return false; for (var i = 0; i < DEBUFFS.length; i++) { if ((Number(st[DEBUFFS[i]]) || 0) > 0) { st[DEBUFFS[i]] = 0; return true; } } return false; };
  var clearAll = function (e) { var st = stOf(e); if (!st) return; DEBUFFS.forEach(function (k) { if ((Number(st[k]) || 0) > 0) st[k] = 0; }); };
  var healE = function (e, pct) {
    var p = P(); if (!e || !(pct > 0)) return;
    if (e === p) { if (!p.dead) p.hp = Math.min(p.mhp, (p.hp || 0) + Math.floor((p.mhp || 0) * pct / 100)); return; }
    if (e._downed || !(e.curHp > 0)) return;
    e.curHp = Math.min(e.mhp, e.curHp + Math.floor((e.mhp || 0) * pct / 100));
  };
  var petsOut = function () { try { return typeof petsOutList === 'function' ? petsOutList() : []; } catch (e) { return []; } };
  var sumsOut = function () { try { return typeof summonV2List === 'function' ? summonV2List() : []; } catch (e) { return []; } };
  // 持續時間：我們這一份（共通、影子騎士、共鳴、抵抗溢出），跟其他來源一起最多 −70%
  var rawAbn = function (p) { var s = 0; try { (typeof WEIGHT_COUNT_SLOTS !== 'undefined' ? WEIGHT_COUNT_SLOTS : []).forEach(function (k) { var e = p.eq && p.eq[k], dd = e && DB.items[e.id]; if (dd && dd.abnormalResist) s += Number(dd.abnormalResist) || 0; }); } catch (e) {} return s; };
  var overDur = function (p) { var o = Math.max(0, rawAbn(p) - CAPS.abn); return Math.min(CAPS.overMax, Math.floor(o / CAPS.overStep) * CAPS.overGain); };
  var _inOther = false;
  var otherDurMult = function (p) { var m = 1; if (_inOther) return m; _inOther = true; try { var C = W.__afkCarve; if (C && C.durParts) C.durParts(p).forEach(function (x) { if (x[0] !== '守護者之戒') m *= 1 - x[1]; }); } catch (e) {} _inOther = false; return m; };
  var durCut = function (p) {
    if (_inOther) return 0;   // 刻印那邊算「其他來源」時回頭問我們：不算自己，免得互相呼叫到堆疊爆掉
    p = p || P(); var E = cur(); if (!p || !E.on) return 0;
    var mine = (1 - E.dur / 100) * (1 - E.durX / 100) * (1 - E.durR / 100) * (1 - overDur(p) / 100);
    var floor = (1 - CAPS.durMax / 100) / Math.max(0.0001, otherDurMult(p));
    return Math.max(0, 1 - Math.max(mine, Math.min(1, floor)));
  };
  var lastSt = { p: null, v: null };
  var durTick = function (p, E) {
    var st = p.statuses; if (!st || typeof st !== 'object') { lastSt.p = null; return; }
    var prev = lastSt.p === p ? lastSt.v : {}, now = {}, cut = E.on ? durCut(p) : 0;
    DEBUFFS.forEach(function (k) {
      var v = Number(st[k]) || 0;
      if (v > 0 && v > (Number(prev[k]) || 0)) {
        // 月光庇護：暈眩、冰凍、石化、麻痺、睡眠剛上身時
        if (E.cleanse && CC.indexOf(k) >= 0 && tk() >= (Number(p._gdCleanseAt) || 0) && rnd() < E.cleanse.ch / 100) { p._gdCleanseAt = tk() + E.cleanse.cd * 10; st[k] = 0; v = 0; fire('cleanse', '月光庇護', '#a5b4fc'); }
        else if (cut > 0) { v = Math.max(Number(prev[k]) || 0, Math.max(1, Math.round(v * (1 - cut)))); st[k] = v; }
      }
      now[k] = v;
    });
    lastSt.p = p; lastSt.v = now;
  };
  var guardTick = function (e, E, t) {
    var hp = e === P() ? e.hp : e.curHp, ratio = (Number(hp) || 0) / Math.max(1, Number(e.mhp) || 1), below = ratio < GUARD.hpPct / 100;
    if (below && !e._gdBelow && t >= (Number(e._gdGuardAt) || 0) && hp > 0) {
      e._gdGuardAt = t + E.guard.cd * 10; e._gdGuardUntil = t + GUARD.dur * 10; clearAll(e);
      fire('guard', E.guard.gold ? '王的五騎士' : '五騎士的守護', '#fcd34d');
    }
    e._gdBelow = below;
  };
  var swan = { next: 0 }, owen = { next: 0 };
  if (X) {
    X.on('tick', function () {
      var p = P(); if (!p || !slotOn(p)) return;
      ensureSlot(p);
      var E = cur(), t = tk();
      durTick(p, E);
      if (!E.on || p.dead) return;
      if (E.guard) { guardTick(p, E, t); if (E.guard.mercs) GiranPartyView.combatAllies(p).forEach(function (a) { if (a && !a._downed) guardTick(a, E, t); }); }
      if (E.song && X.inCombat()) {
        if (t >= swan.next || swan.next - t > E.song.cd * 10) {
          swan.next = t + E.song.cd * 10;
          [p].concat(GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed; })).forEach(function (e) { clearOne(e); healE(e, E.song.pct); });
          fire('song', '天鵝之歌', '#7dd3fc');
        }
      }
      if (owenOn(p)) {
        if (t >= owen.next || owen.next - t > OWEN.every * 10) {
          owen.next = t + OWEN.every * 10;
          [p].concat(GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed; })).forEach(function (e) { healE(e, E.owen.pct); });
          petsOut().forEach(function (pt) { try { if (pt.hp > 0) pt.hp = Math.min(typeof petMhpEff === 'function' ? petMhpEff(pt) : (pt.mhp || pt.hp), pt.hp + Math.floor((typeof petMhpEff === 'function' ? petMhpEff(pt) : (pt.mhp || 0)) * E.owen.pct / 100)); } catch (e) {} });
          sumsOut().forEach(function (s) { if (s && s.hp > 0 && s.mhp) s.hp = Math.min(s.mhp, s.hp + Math.floor(s.mhp * E.owen.pct / 100)); });
          if (X.inCombat()) fire('owen', '歐文', '#e0e7ff');
        }
      }
    });
    // 造成的傷害：歐文的代價、黑暗之星、對異常狀態的目標、水屬性弱點的真實傷害
    X.on('dealt', function (actor, target, v, opt) {
      var p = P(); if (!p || actor !== p || !slotOn(p) || !target || target === p) return v;
      var E = cur(); if (!E.on) return v;
      var m = 1;
      if (owenOn(p)) m *= 1 - OWEN.cost / 100;
      if (E.magDmg && opt.kind === 'magic') m *= 1 + E.magDmg / 100;
      if (E.vsAbn && target.st) { for (var i = 0; i < DEBUFFS.length; i++) if ((Number(target.st[DEBUFFS[i]]) || 0) > 0) { m *= 1 + E.vsAbn / 100; break; } }
      v = v * m;
      if (E.waterTrue && !opt.inherited && typeof isElementCounter === 'function') { try { if (target.e && isElementCounter('water', target.e)) v += E.waterTrue; } catch (e) {} }
      return v;
    });
    // 影遁
    X.on('evade', function () { var p = P(); if (!p || !slotOn(p)) return; var E = cur(); if (E.shadow && tk() >= (Number(p._gdShadowAt) || 0)) { p._gdShadowAt = tk() + E.shadow.cd * 10; p._gdShadowReady = true; fire('shadow', '影遁', '#c4b5fd'); } });
    X.on('resist', function () { var p = P(); if (p && p._gdShadowReady && slotOn(p) && cur().shadow) { p._gdShadowReady = false; return true; } return false; });
    // 宙斯：每罐治癒藥水 +N
    X.on('potion', function () { var p = P(); if (!p || !slotOn(p)) return; var E = cur(); if (E.on && E.regen > 0 && p.hp > 0) p.hp = Math.min(p.mhp, p.hp + Math.floor(E.regen)); });
  }

  // 守護者光環：次元裂縫的侵蝕最多把五屬性抗性扣到 500（面板本來就不到 500 的照面板）。給次元裂縫的侵蝕呼叫。
  var resFloor = function (p, eroded, panel) {
    p = p || P(); eroded = Number(eroded) || 0; panel = Number(panel) || 0;
    if (!p || !slotOn(p) || !cur().aura) return eroded;
    return Math.max(eroded, Math.min(panel, CAPS.auraFloor));
  };
  W.__afkGuardResFloor = resFloor;

  // ═══════════════════════════ 五、配戴、升級 ═══════════════════════════
  var save = function () { try { if (typeof saveGame === 'function' && P()) saveGame(); } catch (e) {} };
  var after = function () { refresh(); try { if (typeof updateUI === 'function') updateUI(); if (typeof refreshEquipmentWindow === 'function') refreshEquipmentWindow(); } catch (e) {} save(); };
  var canUp = function (p, k) {
    if (!sysOn(p)) return '轉生後才能使用。';
    var s = stageOf(p, k); if (s >= 6) return '已經升到最高。';
    if (s < 3 && !questDone(p, k)) return '先完成' + KN[k].s + '的劇情。';
    if (s >= 3 && !riftOn() && !api.testRift) return '完整版要等次元裂縫開放。';
    var miss = needOf(k, s).filter(function (x) { return needHave(x) < x.n; });
    if (miss.length) return '材料不夠：' + miss.map(function (x) { return needLabel(x) + ' 還差 ' + fmt(x.n - needHave(x)); }).join('、');
    return null;
  };
  var upgrade = function (k) {
    var p = P(); if (!p || !KN[k]) return false;
    var why = canUp(p, k); if (why) { sys('<span class="text-amber-300">' + esc(why) + '</span>'); return false; }
    var s = stageOf(p, k), need = needOf(k, s), DC = W.__afkDiaCost;
    if (W.__afkCraftLock && W.__afkCraftLock.stop(need)) return false;   // 暫停次元裂縫材料的製作
    var dia = need.filter(function (x) { return x.kind === 'dia'; })[0];
    if (dia && DC && !DC.pay(dia.n)) { sys('<span class="text-amber-300">龍之鑽石暫時無法扣除，沒有升級。</span>'); return false; }
    need.forEach(function (x) { if (x.kind === 'refine') refineTake(x.set, x.part, x.n); else if (x.kind !== 'dia') take(x.id, x.n); });
    var g = store(p); g.k[k] = s + 1;
    if (!g.main) g.main = k;
    sys('<span class="c-legend font-bold">💍 ' + esc(KN[k].short) + '守護者之戒升到' + stageN(s + 1) + '。</span>' + (markOf(s + 1) && markOf(s + 1) !== markOf(s) ? '（得到' + (markOf(s + 1) === 'gold' ? '金' : '銀') + '印）' : ''));
    if (shelter(p) && !g.shelterAt) { g.shelterAt = api.now(); sys('<span class="c-legend font-bold">💍 五枚守護者之戒都是金印——守護者之戒成為「庇護者之戒」。</span>'); }
    after(); return true;
  };
  var canWear = function (p, k) {
    if (!sysOn(p)) return '轉生後才能使用。';
    if (!(stageOf(p, k) > 0)) return '還沒有這一枚。';
    var g = store(p); if (g.main === k) return '已經配戴中。';
    if (!inTown()) return '只能在村莊更換。';
    if (g.main && mainOf(p) && (Number(p.gold) || 0) < COST.change) return '更換主誓約要金幣 ' + fmt(COST.change) + '。';
    return null;
  };
  var wear = function (k) {
    var p = P(); if (!p || !KN[k]) return false;
    var why = canWear(p, k); if (why) { sys('<span class="text-amber-300">' + esc(why) + '</span>'); return false; }
    var g = store(p);
    if (g.main && mainOf(p)) p.gold = Math.max(0, (Number(p.gold) || 0) - COST.change);
    g.main = k;
    sys('<span class="c-legend font-bold">💍 主誓約換成' + esc(KN[k].n) + '。</span>');
    after(); return true;
  };
  var setFace = function (face) {
    var p = P(); if (!p || !sysOn(p)) return false;
    if (!inTown()) { sys('<span class="text-amber-300">只能在村莊切換。</span>'); return false; }
    var g = store(p); g.zeus = face === 'dark' ? 'dark' : 'light';
    sys('<span class="font-bold" style="color:#fde68a">宙斯的戒指轉向了' + (g.zeus === 'dark' ? '「黑暗之星」' : '「幸運之子」') + '。</span>');
    after(); return true;
  };

  // ═══════════════════════════ 六、劇情任務（骨架；對話是佔位，小說寫好再換）═══════════════════════════
  // s：0 還沒接、1 進行中（打怪）、2 回報 → 完成（副本開啟）
  //   NPC（小說 54a～54e 的線索人物；own＝新做的 NPC，否則接在遊戲原本的 NPC 後面一個分頁）。對話先照小說寫的暫定版，小說審完再換。
  var QUESTS = {
    moon:   { npc: 'npc_afk_guard_moon', own: true, n: '老船夫', t: '碼頭', mob: ['風元素守護者', '深淵風靈'], need: 30,
      talk: ['「絲莉安？那孩子每個月有一夜不見人影。他托我收著一樣東西——船燈裡那片月之羽。」', '「風裡最近不太平靜。你替我把那些東西打散，我就把燈打開給你看。」', '「羽毛在發光……今晚是滿月。去吧，她在夢的那一邊等你。」'] },
    steel:  { npc: 'npc_masha', own: false, n: '馬沙', t: '鐵匠', mob: ['暗黑黑騎士', '血騎士'], need: 30,
      talk: ['「巴爾森的盾，我替阿頓保管了十六年。邊緣的鐵是我包的。」', '「黑騎士又在路上晃了。先替我清掉他們，我再告訴你那面盾的事。」', '「盾在，他就在——阿頓一直這麼說。去夢裡把那副鎧甲帶回來吧。」'] },
    swan:   { npc: 'npc_afk_guard_swan', own: true, n: '乳母諾娜', t: '燈塔', mob: ['深淵水靈', '水元素守護者'], need: 30,
      talk: ['「伊席蘿蒂出生那一夜，海在唱歌。我抱著她，在燈塔下聽了一整夜。」', '「那首歌又響起來了，水裡的東西都醒了。替我讓牠們安靜下來。」', '「歌聲在夢裡最清楚。陪她去聽完那首歌吧。」'] },
    shadow: { npc: 'npc_brudica', own: false, n: '布魯迪卡', t: '試煉', mob: ['影魔', '黑暗妖精盜賊'], need: 30,
      talk: ['「克里斯特？他只失手過一次。那一夜的事，他到現在都不肯說。」', '「洞裡的影子越來越多了。替我把牠們揪出來。」', '「他追的那個人，在夢裡等著。這一次，換你陪他追上去。」'] },
    magic:  { npc: 'npc_taras', own: false, n: '塔拉斯', t: '試煉', mob: ['象牙塔黑魔法師', '象牙塔黑長者'], need: 30,
      talk: ['「宙斯在七樓的鏡室待過整整一年。出來的時候，他把鏡子蓋上了。」', '「塔裡的黑魔法師又多了。先替我清一清。」', '「鏡子裡的那一個，還在等他——去見見黑暗之星吧。」'] }
  };
  var qOf = function (p, k) { var g = store(p); var q = g && g.q[k]; if (!q || typeof q !== 'object') q = g.q[k] = { s: 0, n: 0 }; return q; };
  var questDone = function (p, k) { return !!(p && p.afkGuard && p.afkGuard.q && p.afkGuard.q[k] && p.afkGuard.q[k].s >= 3); };
  var redLionDone = function (p) {
    try { var line = L && L.lines && L.lines.redlion; if (!line || typeof trialQStateFor !== 'function') return true; return trialQStateFor(p, L.keyOf(line, line.chapters.length - 1, QC(p))) === 2; } catch (e) { return true; }
  };
  var questWhy = function (p, k) {
    if (!sysOn(p)) return '轉生後才能接。';
    if (!redLionDone(p)) return '先完成劇情「紅獅之誓」。';
    return null;
  };
  var questStep = function (k) {
    var p = P(); if (!p || !QUESTS[k]) return false;
    var q = qOf(p, k), Q = QUESTS[k];
    if (q.s === 0) { var why = questWhy(p, k); if (why) { sys('<span class="text-amber-300">' + esc(why) + '</span>'); return false; } q.s = 1; q.n = 0; }
    else if (q.s === 1) { if (q.n < Q.need) return false; q.s = 3; sys('<span class="c-legend font-bold">💍 ' + esc(KN[k].s) + '的副本開啟了。到海音的' + esc(estiName()) + '那裡進入。</span>'); }
    else return false;
    save(); return true;
  };
  if (X) X.on('kill', function (m) {
    var p = P(); if (!p || !slotOn(p) || !m || m._gdQ) return; m._gdQ = true;
    KEYS.forEach(function (k) { var q = p.afkGuard && p.afkGuard.q && p.afkGuard.q[k]; if (q && q.s === 1 && QUESTS[k].mob.indexOf(m.n) >= 0 && q.n < QUESTS[k].need) { q.n++; if (q.n === QUESTS[k].need) sys('<span class="text-amber-200">' + esc(KN[k].s) + '交代的事辦完了，回去找' + esc(QUESTS[k].n) + '。</span>'); } });
  });

  // ═══════════════════════════ 七、騎士副本 ═══════════════════════════
  var DG = { daily: { dream: 3, rift: 1 }, waves: 3, perWave: 8, step: 0.10, timeMs: 15 * 60 * 1000, bossHp: 2, home: 'town_heine' };
  var mapOf = function (k) { return 'afk_guard_dg_' + k; };
  var keyOfMap = {}; KEYS.forEach(function (k) { keyOfMap[mapOf(k)] = k; });
  // 王的名字、外觀（借遊戲現有的動畫）、小怪
  var DGK = {
    moon:   { map: '月光的另一半', boss: '滿月的歐文', anim: '月之精靈歐薇', animId: 'siege_ovi', mobs: ['深淵風靈', '風元素守護者'] },
    steel:  { map: '鐵匠鋪的盾',   boss: '巴爾森的鎧甲', anim: '象牙塔活鎧甲', animId: 'iv_armor', mobs: ['暗黑黑騎士', '血騎士'] },
    swan:   { map: '海音的深淵',   boss: '海音的深淵歌姬', anim: '人魚', animId: 'mermaid', mobs: ['深淵水靈', '水元素守護者'] },
    shadow: { map: '失手的那一夜', boss: '沒有影子的人', anim: '魔族暗殺團', animId: 'demon_assassin', mobs: ['影魔', '黑暗妖精盜賊'] },
    magic:  { map: '象牙塔頂',     boss: '黑暗之星', anim: '象牙塔黑魔法師', animId: 'iv_blackmage', mobs: ['象牙塔黑長者', '象牙塔惡靈'] }
  };
  // 頭目台詞（2026-11-05 同事寫的版本，可替換）：登場｜半血｜四分之一｜倒下
  var BOSS_LINES = {
    moon:   { open: '你守了他十六年，卻從來不敢看我一眼。', half: '滿月照得到的地方，你都躲不開我。', quarter: '我也想守著他……用我自己的方式！', death: '……原來，拿不起劍的那一半，也在守著他。' },
    steel:  { open: '鐵匠的兒子，拿得起父親的盾嗎？', half: '（鎧甲裡傳出低語）……盾，舉得太低了。', quarter: '快走……趁我……還認得你……', death: '……好，這面盾，交給你了。' },
    swan:   { open: '公主，海底的王在等你回來唱完那首歌。', half: '聽見了嗎？浪聲在替我和聲。', quarter: '這首歌……為什麼你也會唱？', death: '這首歌……原來是為了守住岸上的人。' },
    shadow: { open: '影子是殺不死影子的。', half: '那一夜，你的刀慢了半步。', quarter: '我不是逃了。我一直在等你。', death: '……你終於追上來了。' },
    magic:  { open: '幸運之子，你把運氣都花在別人身上了。', half: '光的那一半，教不會你這一招。', quarter: '看清楚——這就是你不敢走完的路。', death: '去吧……光跟闇，本來就是同一顆星。' }
  };
  var linesReg = {};
  var regLines = function () {
    var BL = W.__afkBossLines; if (!BL || typeof BL.add !== 'function') return false;
    KEYS.forEach(function (k) { var n = DGK[k].boss; if (linesReg[n] === BOSS_LINES[k]) return; try { BL.add(n, BOSS_LINES[k]); linesReg[n] = BOSS_LINES[k]; } catch (e) {} });
    return true;
  };
  var sayLine = function (m, kind) {
    if (regLines()) return;   // 全遊戲的頭目台詞系統接手
    var k = m && m._gdKey, ln = k && BOSS_LINES[k] && BOSS_LINES[k][kind]; if (!ln) return;
    clog('<span class="font-bold" style="color:' + KN[k].c + '">' + esc(m.n) + '：</span><span style="color:' + KN[k].c + '">「' + esc(ln) + '」</span>', 'enemy');
  };
  KEYS.forEach(function (k) {
    var mp = mapOf(k);
    try { if (L && L.aliasAnim && !L.aliasAnim(DGK[k].boss, DGK[k].anim)) { var am = DB.mobs[DGK[k].animId]; if (am && am.n) L.aliasAnim(DGK[k].boss, am.n); } } catch (e) {}   // afk-knightnames 把歐薇改名成歐文：舊名的動畫條目還在，先用舊名
    var first = Object.keys(DB.mobs).filter(function (id) { return DB.mobs[id] && DB.mobs[id].n === DGK[k].mobs[0]; })[0];
    DB.maps[mp] = first ? [first] : [];
    try { if (typeof SPECIAL_AREA_BG !== 'undefined') SPECIAL_AREA_BG[mp] = 'assets/area/地監深層.jpg'; } catch (e) {}
    try { if (typeof MAP_DESC !== 'undefined' && !MAP_DESC[mp]) MAP_DESC[mp] = KN[k].n + '的試煉。'; } catch (e) {}
    try { if (typeof SANCTUARY_MAP_NAMES !== 'undefined') SANCTUARY_MAP_NAMES[mp] = '守護者的試煉：' + DGK[k].map; } catch (e) {}
  });
  try { W.__afkNoOfflineMaps = (W.__afkNoOfflineMaps || []).concat(KEYS.map(mapOf)); } catch (e) {}
  // 數值：照你的等級找最接近的地監頭目／一般怪當底，換上這個騎士的名字和屬性
  var dungeonMaps = function () { try { return ((MAP_CATEGORIES || {}).dungeon || []).map(function (m) { return m.v; }); } catch (e) { return []; } };
  var POOL = null;
  var pools = function () {
    if (POOL) return POOL;
    POOL = { boss: [], mob: [] }; var seen = {};
    dungeonMaps().forEach(function (v) { (DB.maps[v] || []).forEach(function (id) { var m = DB.mobs[id]; if (!m || seen[id] || m.afkTtmi || m.questOnly || m.race === '建築') return; seen[id] = 1; (m.boss ? POOL.boss : POOL.mob).push(id); }); });
    return POOL;
  };
  var nearest = function (list, lv) { var best = null, bd = 1e9; list.forEach(function (id) { var d = Math.abs((Number(DB.mobs[id].lv) || 1) - lv); if (d < bd) { bd = d; best = id; } }); return best; };
  var idByName = function (n) { for (var id in DB.mobs) if (DB.mobs[id] && DB.mobs[id].n === n) return id; return null; };
  var ELE_MOB = { wind: 'wind', fire: 'fire', water: 'water', earth: 'earth', all: null };
  var tpl = function (k, boss, fieldLevel) {
    var p = P(), lv = Math.min(120, Math.max(30, fieldLevel || Number(p && p.lv) || 1)), pl = pools();
    var ref = nearest(boss ? pl.boss : pl.mob, lv); if (!ref) return null;
    var o = JSON.parse(JSON.stringify(DB.mobs[ref]));
    var name = boss ? DGK[k].boss : DGK[k].mobs[Math.floor(rnd() * DGK[k].mobs.length) % DGK[k].mobs.length];
    o.n = name; if (ELE_MOB[KN[k].ele]) o.e = ELE_MOB[KN[k].ele];
    delete o.transformTo; delete o.transformHpPct;
    var src = boss ? (DB.mobs[DGK[k].animId] ? DGK[k].animId : idByName(DGK[k].anim)) : idByName(name);
    if (src && DB.mobs[src].img) o.img = DB.mobs[src].img;
    return { base: o, id: boss ? ref : (src || ref) };
  };
  var run = null, lastMap = null, leaving = false;
  var runOf = function (p) { var g = p && p.afkGuard; return g && g.run && typeof g.run === 'object' ? g.run : null; };
  var usedOf = function (p, k, mode) { var g = store(p); var u = g.used[k] = g.used[k] || {}; return Number(u[mode]) || 0; };
  var canEnter = function (k, mode) {
    var p = P(); mode = mode || 'dream';
    if (!p) return '請先進入遊戲。';
    if (!sysOn(p)) return '轉生後才能進入。';
    if (!questDone(p, k)) return '先完成' + KN[k].s + '的劇情。';
    if (mode === 'rift') { if (!riftOn()) return '次元裂縫尚未開放。'; }
    else if (!dreamOn(p)) return '只有在席琳夢域鏡的世界才能進入。';
    if (usedOf(p, k, mode) >= DG.daily[mode]) return '今天的 ' + DG.daily[mode] + ' 次已經用完，明天再來。';
    if (run && !run.done) return '已經在試煉裡了。';
    return null;
  };
  var showBattle = function () {
    try {
      var mapPanel = document.getElementById('town-view').parentElement;
      document.getElementById('battle-view').classList.remove('hidden');
      document.getElementById('combat-log-panel').classList.remove('hidden');
      document.getElementById('town-view').classList.add('hidden');
      document.getElementById('town-view').classList.remove('flex');
      mapPanel.classList.remove('flex-1', 'overflow-hidden');
    } catch (e) {}
  };
  var enter = function (k, mode) {
    mode = mode || 'dream';
    var p = P(), why = canEnter(k, mode); if (why) { sys('<span class="text-amber-300">' + esc(why) + '</span>'); return false; }
    if (typeof mercenaryRoleBattleBlocked === 'function' && mercenaryRoleBattleBlocked(mapOf(k))) return false;
    try { if (typeof closeNpcInteraction === 'function') closeNpcInteraction(); } catch (e) {}
    closeView();
    var g = store(p); g.used[k] = g.used[k] || {}; g.used[k][mode] = usedOf(p, k, mode) + 1;
    var MP = mapOf(k);
    mapState.current = MP; p.lastBattleMap = MP;
    mapState.mobs = [null, null, null, null, null]; mapState.spawnAt = [null, null, null, null, null];
    mapState.targetIdx = -1; mapState.forceBoss = false;
    run = { k: k, mode: mode, wave: 1, killed: 0, spawned: 0, boss: false, done: false, until: api.now() + DG.timeMs };
    g.run = run; lastMap = MP;
    sys('<span class="font-bold" style="color:' + KN[k].c + '">💍 你踏進了' + esc(KN[k].s) + '的試煉「' + esc(DGK[k].map) + '」。（今天第 ' + usedOf(p, k, mode) + '／' + DG.daily[mode] + ' 次）</span>');
    try { if (typeof _vfxClearAll === 'function') _vfxClearAll(); } catch (e) {}
    showBattle();
    try { if (typeof applyAreaBackground === 'function') applyAreaBackground(); } catch (e) {}
    try { renderMobs(); syncMapSelectors(); updateUI(); renderTabs(true); } catch (e) {}
    save();
    return true;
  };
  var leave = function (msg) {
    var t0 = run; run = null;
    try { var ps = P(); if (ps && ps.afkGuard) delete ps.afkGuard.run; } catch (e) {}
    if (msg) sys(msg);
    setTimeout(function () { try { if (keyOfMap[mapState.current] && run === null) { setMapSelectors(DG.home); changeMap(true); save(); } } catch (e) {} }, 1500);
    return t0;
  };
  var victory = function (m) {
    var p = P(), k = run.k, mode = run.mode, got = [];
    var mult = 1; try { mult = typeof partyRewardMult === 'function' ? Math.max(1, Number(partyRewardMult()) || 1) : 1; } catch (e) {}
    var em = 3 + Math.floor(rnd() * 3) % 3 + (mode === 'rift' ? 1 : 0); em = Math.max(1, Math.floor(em * mult));
    gainItem(M.emblem, em, true, true); got.push(DB.items[M.emblem].n + ' ×' + em);
    if (mode !== 'rift') { gainItem(tokenId(k), 1, true, true); got.push(DB.items[tokenId(k)].n + ' ×1'); }   // 玩家 11-11 14:13：次元裂縫不掉「○○（戒）」信物
    if (mode === 'rift') { gainItem(M.shard, 1, true, true); got.push(DB.items[M.shard].n + ' ×1'); }
    var g = store(p); g.clears = g.clears || {}; g.clears[k] = (Number(g.clears[k]) || 0) + 1;
    run.done = true;
    leave('<span class="text-yellow-300 font-bold">🏆 ' + esc(KN[k].s) + '的試煉通過了。你得到：' + got.join('、') + '。</span>');
  };
  if (typeof W.spawnMob === 'function') {
    var oSpawn = W.spawnMob;
    W.spawnMob = function (idx) {
      var cur0 = mapState.current, k = keyOfMap[cur0];
      if (!k) return oSpawn.apply(this, arguments);
      var keep = function () { if (!mapState.mobs[idx] || mapState.mobs[idx]._dead) mapState.mobs[idx] = null; };
      if (!run || run.done || run.k !== k || !L || !L.boss) return keep();
      if (mapState.mobs[idx] && !mapState.mobs[idx]._dead) return;
      var mult = 1 + DG.step * (run.wave - 1);
      if (run.wave <= DG.waves) {
        if (run.spawned >= DG.perWave) return keep();
        var t = tpl(k, false); if (!t) return keep();
        var m = L.boss.place(idx, t.base, { mobId: t.id, _gdRun: true, _gdKey: k, noAutoTeleport: true, noCharm: true });
        m.hp = Math.max(1, Math.round(m.hp * mult)); m.curHp = m.hp;
        if (Array.isArray(m.dmg)) m.dmg = [m.dmg[0], Math.max(2, Math.round(m.dmg[1] * mult))];
        run.spawned++;
      } else {
        if (idx !== 1 || !run.boss) return keep();
        var tb = tpl(k, true); if (!tb) return keep();
        var b = L.boss.place(idx, tb.base, { mobId: tb.id, boss: true, _gdRun: true, _gdBoss: true, _gdKey: k, noAutoTeleport: true, noCharm: true });
        b.hp = Math.max(1, Math.round(b.hp * DG.bossHp * mult)); b.curHp = b.hp;
        run.boss = false;
        clog('<span class="font-bold" style="color:' + KN[k].c + '">【' + esc(DGK[k].map) + '】</span>' + esc(b.n) + ' 出現了。', 'enemy');
        sayLine(b, 'open');
        try { if (typeof vfxBossEntrance === 'function' && !S().ff) vfxBossEntrance(b); } catch (e) {}
      }
      try { if (!S().ff) renderMobs(); } catch (e) {}
    };
    try { (0, eval)('spawnMob = window.spawnMob'); } catch (e) {}
  }
  if (X) X.on('kill', function (m) {
    try {
      if (!m || !m._gdRun || m._gdDone || !run || run.done || keyOfMap[mapState.current] !== run.k) return;
      m._gdDone = true;
      if (m._gdBoss) { sayLine(m, 'death'); victory(m); return; }
      run.killed++;
      if (run.killed >= DG.perWave) {
        run.wave++; run.killed = 0; run.spawned = 0;
        if (run.wave > DG.waves) { run.boss = true; sys('<span style="color:' + KN[run.k].c + '">試煉的盡頭，有人在等你。</span>'); }
        else sys('<span style="color:' + KN[run.k].c + '">第 ' + run.wave + '／' + DG.waves + ' 波。</span>');
      }
    } catch (e) { console.warn('[AFK-guardring] kill', e); }
  });
  if (X) X.on('tick', function () {
    try {
      var cur0 = mapState.current, pc = P();
      if (cur0 !== lastMap) { if (keyOfMap[lastMap] && run) run = null; lastMap = cur0; }
      if (run && pc && runOf(pc) !== run) run = null;   // 換了角色
      var k = keyOfMap[cur0];
      if (!run && k && pc && !pc.dead) {   // 換角色回來、重新整理：接回存著的那一趟
        var sr = runOf(pc);
        if (sr && !sr.done && sr.k === k && Number(sr.until) > api.now() && Number(sr.wave) >= 1) {
          run = sr;
          var alive = mobs().filter(function (x) { return x && x._gdRun && !x._dead; });
          if (run.wave <= DG.waves) run.spawned = run.killed + alive.filter(function (x) { return !x._gdBoss; }).length;
          else run.boss = !alive.some(function (x) { return x._gdBoss; });
        } else if (!leaving) { leaving = true; leave('<span class="text-amber-300">試煉已經結束，你回到了海音。</span>'); setTimeout(function () { leaving = false; }, 2000); }
      }
      if (!run || !k || run.done) return;
      var alive2 = mobs().filter(function (x) { return x && x._gdRun && !x._dead; });
      if (run.wave > DG.waves) {
        var b = alive2.filter(function (x) { return x._gdBoss; })[0];
        if (!b && !run.boss) run.boss = true;   // 王沒倒下就不見了 → 重新出現
        if (b && b.hp > 0) {
          if (!b._gdHalf && b.curHp <= b.hp * 0.5) { b._gdHalf = true; sayLine(b, 'half'); }
          if (!b._gdQuarter && b.curHp <= b.hp * 0.25) { b._gdQuarter = true; sayLine(b, 'quarter'); }
        }
      } else run.spawned = Math.min(run.spawned, run.killed + alive2.length);   // 小怪沒倒下就不見了 → 補回來
      if (pc && pc.dead) leave('<span class="text-red-400">你在試煉裡倒下了，這次失敗。</span>');
      else if (api.now() > run.until) leave('<span class="text-red-400">時間到，試煉失敗。</span>');
    } catch (e) {}
  });

  // ═══════════════════════════ 八、掉落 ═══════════════════════════
  // 四龍副本的地圖 → 屬性
  var DRAGON_ELE = function (mp) { if (!mp) return null; if (/^antharas_/.test(mp)) return 'earth'; if (/^cr_fafurion_/.test(mp)) return 'water'; if (/^cr_valakas_/.test(mp)) return 'fire'; if (/^cr_lindvior_/.test(mp)) return 'wind'; return null; };
  var DROP = { tear: 0.55, dimMob: 0.01, shardBoss: 0.05, shardFinal: [1, 2], oathFinal: [2, 4], oathMob: 0.005 };
  var mats = function () { return W.__afkGuardMats || null; };   // afk-guardmats 已經負責四龍眼淚（11-05 先上線）→ 這裡不再重複處理
  // 11-20 02:21 Ping：信物的原型（火神之槌、圓月寶珠、古老水珍珠、闇之氣息、占星術師的符咒）恢復原本的怪物掉落與古物學者委託
  var removed = function () { var o = {}; if (!mats()) ELES.forEach(function (e) { o[M.tear[e]] = 1; }); return o; };
  var prevDF = W.__afkDropListFilter;
  W.__afkDropListFilter = function (mob, list) {
    if (typeof prevDF === 'function') list = prevDF(mob, list) || list;
    try { if (!list || !list.length) return list; var R = removed(); if (!list.some(function (x) { return x && R[x[0]]; })) return list; return list.filter(function (x) { return !(x && R[x[0]]); }); } catch (e) { return list; }
  };
  // 古物學者的常駐委託不抽這些（劇情委託的排序清單不動）
  var prevSkip = W.__afkBountySkip;
  W.__afkBountySkip = function (id) { try { if (typeof prevSkip === 'function' && prevSkip(id)) return true; } catch (e) {} return !!removed()[id]; };
  W.addEventListener('load', function () { try { regLines(); } catch (e) {} });
  var randIn = function (a) { return a[0] + Math.floor(rnd() * (a[1] - a[0] + 1)) % (a[1] - a[0] + 1); };
  var give = function (id, n, m) { if (!(n > 0)) return; gainItem(id, n, true, true); sys('<span class="text-amber-200">' + esc(m.n) + ' 留下了 ' + esc((DB.items[id] || {}).n || id) + ' ×' + n + '。</span>'); };
  if (X) X.on('kill', function (m) {
    var p = P(); if (!p || !slotOn(p) || !m || m._gdDrop || m._train || m.siegeEnemy) return; m._gdDrop = true;
    var ele = DRAGON_ELE(mapState.current);
    try {
      if (!mats() && ele && dreamOn(p) && !m.boss && rnd() < DROP.tear) give(M.tear[ele], 1, m);   // 四龍眼淚：四龍副本的小怪（夢域鏡）
      if (riftOn()) {
        if (rnd() < DROP.dimMob) give(M.dim, 1, m);   // 次元結晶（戒）：11-23 Ping 每隻 1%（王也一樣）
        if (ele) {
          var final = !!m._afkDragonStage;
          if (final) { give(M.shard, randIn(DROP.shardFinal), m); give(M.oath[ele], randIn(DROP.oathFinal), m); }
          else if (m.boss) { if (rnd() < DROP.shardBoss) give(M.shard, 1, m); }
          else if (rnd() < DROP.oathMob) give(M.oath[ele], 1, m);
        }
      }
    } catch (e) { console.warn('[AFK-guardring] drop', e); }
  });

  // ═══════════════════════════ 九、介面 ═══════════════════════════
  var estiName = function () { try { var n = (DB.towns.town_heine.npcs || []).filter(function (x) { return x.id === 'npc_esti'; })[0]; return (n && n.n) || '伊席蘿蒂'; } catch (e) { return '伊席蘿蒂'; } };
  var CSS = '.afk-gd{color:#e7e5e4;font-size:13px;line-height:1.55}'
    + '.afk-gd .gd-hd{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid #6b5a3a;border-radius:10px;background:linear-gradient(135deg,rgba(120,90,30,.35),rgba(24,22,30,.9) 60%)}'
    + '.afk-gd .gd-hd b{font-size:16px;color:#f5d28a;letter-spacing:1px}.afk-gd .gd-hd small{display:block;color:#a8a29e;font-size:12px}'
    + '.afk-gd .gd-row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;margin-top:8px}'
    + '.afk-gd .gd-k{position:relative;display:flex;flex-direction:column;align-items:center;padding:6px 2px;border:1px solid #3f3a46;border-radius:8px;background:rgba(24,22,30,.85);cursor:pointer;color:inherit;font:inherit;min-width:0}'
    + '.afk-gd .gd-k img{width:56px;height:56px;object-fit:contain}.afk-gd .gd-k span{font-size:11px;white-space:nowrap}.afk-gd .gd-k i{font-style:normal;font-size:10px;color:#fde68a}'
    + '.afk-gd .gd-k.sel{border-color:#f5d28a;box-shadow:0 0 0 1px #f5d28a inset}.afk-gd .gd-k.main{background:rgba(68,52,24,.6)}.afk-gd .gd-k u{position:absolute;top:2px;right:4px;text-decoration:none;font-size:10px}'
    + '.afk-gd .gd-card{margin-top:8px;padding:10px;border:1px solid #6b5a3a;border-radius:10px;background:rgba(20,18,26,.92)}'
    + '.afk-gd .gd-sec{margin-top:10px;font-weight:bold;color:#e7d2a7}'
    + '.afk-gd ul{margin:4px 0 0 18px;list-style:disc}.afk-gd .muted{color:#a8a29e;font-size:12px}'
    + '.afk-gd .need{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.afk-gd .need span{padding:1px 7px;border-radius:99px;font-size:11px;background:rgba(127,29,29,.45);color:#fecaca}.afk-gd .need span.ok{background:rgba(20,83,45,.5);color:#bbf7d0}'
    + '.afk-gd .acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center}'
    + '.afk-gd button.gb{padding:6px 12px!important;border-radius:8px!important;font-weight:bold;font-size:13px;border:1px solid #fcd34d!important;background:linear-gradient(#b45309,#78350f)!important;color:#fffbeb!important;cursor:pointer;opacity:1!important}'
    + '.afk-gd button.gb[disabled]{border-color:#3f3a46!important;background:#1c1a22!important;color:#57534e!important;cursor:not-allowed}'
    + '.afk-gd .why{color:#fca5a5;font-size:12px}'
    + '#afk-gd-ov{position:fixed;inset:0;z-index:10040;background:rgba(2,6,23,.72);display:flex;align-items:center;justify-content:center;padding:12px}'
    + '#afk-gd-ov .afk-gd{width:min(720px,100%);max-height:min(92vh,100%);overflow-y:auto;background:#17151d;border:1px solid #8b6d3a;border-radius:14px;padding:12px}'
    + '#afk-gd-moon{position:absolute;left:8px;bottom:8px;z-index:6;font-size:22px;line-height:1;filter:drop-shadow(0 0 6px #fef3c7);pointer-events:auto;cursor:default}'
    + '@media (max-width:480px){.afk-gd .gd-k img{width:44px;height:44px}}';
  var css = function () { if (document.getElementById('afk-gd-css')) return; var st = document.createElement('style'); st.id = 'afk-gd-css'; st.textContent = CSS; document.head.appendChild(st); };
  var ui = { sel: null };
  var stars = function (s) { var h = s >= 4 ? 3 : s, f = s >= 4 ? s - 3 : 0, o = ''; for (var i = 1; i <= 3; i++) o += i <= f ? '★' : (i <= h ? '☆' : '·'); return o; };
  var html = function (p, mode) {
    var g = store(p), E = compute(p), mk = marks(p), main = mainOf(p);
    var sel = ui.sel && KN[ui.sel] ? ui.sel : (main || 'moon'); ui.sel = sel;
    var npc = mode === 'npc';
    var hdImg = E.shelter ? ART.finalBig : main ? KN[main].big : ART.stone;
    var h = '<div class="gd-hd"><img src="' + esc(hdImg) + '" style="width:64px;height:64px;object-fit:contain"><div><b>守護者之誓</b><small>'
      + (main ? '主誓約：' + esc(KN[main].n) + '（' + stageN(stageOf(p, main)) + '）' : '還沒有配戴守護者之戒') + (E.shelter ? '　<span class="c-legend">庇護者之戒</span>' : '') + (E.legacy ? '　<span style="color:#fcd34d">守護傳承</span>' : '') + '</small></div></div>';
    h += '<div class="gd-row">' + KEYS.map(function (k) {
      var s = stageOf(p, k), m = markOf(s);
      return '<button type="button" class="gd-k' + (k === sel ? ' sel' : '') + (k === main ? ' main' : '') + '" data-gd="sel:' + k + '"><img src="' + esc(KN[k].ring) + '"' + (s ? '' : ' style="filter:grayscale(1);opacity:.45"') + '>'
        + '<span style="color:' + KN[k].c + '">' + KN[k].short + '</span><i>' + stars(s) + '</i>' + (m ? '<u style="color:' + (m === 'gold' ? '#fcd34d' : '#e5e7eb') + '">' + (m === 'gold' ? '金' : '銀') + '</u>' : '') + '</button>';
    }).join('') + '</div>';
    var s = stageOf(p, sel), q = qOf(p, sel), Q = QUESTS[sel];
    h += '<div class="gd-card"><div style="font-size:15px;font-weight:bold;color:' + KN[sel].c + '">' + esc(KN[sel].n) + '　<span class="muted">' + stageN(s) + '</span></div>';
    var cv = valOf(sel, s || 1, { face: g.zeus }), nv = s < 6 ? valOf(sel, s + 1, { face: g.zeus }) : null;
    h += '<div class="gd-sec">' + (s ? '目前' : '上半部 ★1') + '</div><ul>' + txtOf(sel, cv).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    if (s && nv) h += '<div class="gd-sec">下一星（' + stageN(s + 1) + '）</div><ul>' + txtOf(sel, nv).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    h += '<div class="muted" style="margin-top:4px">每一枚另有共通效果：異常狀態抵抗 +' + COMMON.abn[Math.max(0, (s || 1) - 1)] + '%、異常狀態持續時間 −' + COMMON.dur[Math.max(0, (s || 1) - 1)] + '%、寵物與召喚物傷害／命中 +' + COMMON.pet[Math.max(0, (s || 1) - 1)] + '、負重 +' + fmt(COMMON.weight[Math.max(0, (s || 1) - 1)]) + '、最大 HP +' + fmt(COMMON.mhp[Math.max(0, (s || 1) - 1)]) + '（只算配戴中的那一枚）</div>';
    // 劇情
    if (!questDone(p, sel)) {
      var qs = q.s === 0 ? '還沒開始：到' + esc((DB.towns[KN[sel].town] || {}).n || '') + '找' + esc(Q.n) + '。' : '進行中：打倒' + esc(Q.mob.join('、')) + ' ' + q.n + '／' + Q.need + '，再回去找' + esc(Q.n) + '。';
      h += '<div class="gd-sec">劇情</div><div>' + qs + '</div>';
    }
    // 下一星材料
    if (s < 6) {
      var need = needOf(sel, s);
      h += '<div class="gd-sec">升到' + stageN(s + 1) + '要的材料</div><div class="need">' + need.map(function (x) {
        var hv = needHave(x), wh = x.kind ? 0 : haveWh(x.id);
        return '<span class="' + (hv >= x.n ? 'ok' : '') + '">' + esc(needLabel(x)) + (x.kind === 'dia' ? '' : ' ' + fmt(hv) + '／' + fmt(x.n) + (wh ? '（倉庫 ' + fmt(wh) + '）' : '')) + '</span>';
      }).join('') + '</div>';
    }
    if (npc) {
      var why = canUp(p, sel), we = canWear(p, sel);
      h += '<div class="acts"><button class="gb" data-gd="up:' + sel + '"' + (why ? ' disabled' : '') + '>升級</button>'
        + (stageOf(p, sel) > 0 && main !== sel ? '<button class="gb" data-gd="wear:' + sel + '"' + (we ? ' disabled' : '') + '>配戴' + (main ? '（金幣 ' + fmt(COST.change) + '）' : '') + '</button>' : '')
        + ['dream', 'rift'].map(function (md) { var w = canEnter(sel, md); return '<button class="gb" data-gd="enter:' + sel + ':' + md + '"' + (w ? ' disabled title="' + esc(w) + '"' : '') + '>進入試煉' + (md === 'rift' ? '（次元裂縫）' : '') + '（' + Math.max(0, DG.daily[md] - usedOf(p, sel, md)) + '／' + DG.daily[md] + '）</button>'; }).join('')
        + '</div>' + (why && stageOf(p, sel) < 6 ? '<div class="why">' + esc(why) + '</div>' : '') + (we && stageOf(p, sel) > 0 && main !== sel ? '<div class="why">' + esc(we) + '</div>' : '');
    }
    h += '</div>';
    // 下方：宙斯、共鳴、庇護者
    h += '<div class="gd-card">';
    if (stageOf(p, 'magic') > 0) h += '<div>宙斯的戒指：<b style="color:#fde68a">' + (g.zeus === 'dark' ? '黑暗之星' : '幸運之子') + '</b>' + (npc ? '　<button class="gb" data-gd="face:' + (g.zeus === 'dark' ? 'light' : 'dark') + '"' + (inTown() ? '' : ' disabled') + '>切換成' + (g.zeus === 'dark' ? '幸運之子' : '黑暗之星') + '</button>' : '') + '</div>';
    h += '<div style="margin-top:6px">騎士之印：金 ' + mk.gold + '、銀 ' + (mk.n - mk.gold) + '</div><ul>' + [2, 3, 4, 5].map(function (n) {
      var on = mk.n >= n, gold = mk.gold >= n, R = RESO[n][gold ? 'gold' : 'silver'];
      var t = R.abn ? '異常狀態抵抗 +' + R.abn + '%' : R.dur ? '異常狀態持續時間 −' + R.dur + '%' : R.pet ? '寵物與召喚物傷害／命中 +' + R.pet + '、負重 +' + fmt(R.weight)
        : (gold ? '王的五騎士' : '五騎士的守護') + '：HP 第一次低於 ' + GUARD.hpPct + '% 時解除身上所有異常狀態，' + GUARD.dur + ' 秒內受到的傷害 −' + R.guard + '%（冷卻 ' + R.cd + ' 秒）' + (R.mercs ? '；傭兵也各有一次' : '');
      return '<li style="' + (on ? '' : 'color:#78716c') + '">' + n + ' 印：' + esc(t) + '</li>';
    }).join('') + '</ul>';
    var gn = KEYS.filter(function (k) { return stageOf(p, k) >= 6; }).length;
    h += '<div style="margin-top:6px">庇護者之戒：金印 ' + gn + '／5' + (E.shelter ? '（已達成）' : '') + '</div><div class="muted">五枚都是金印時，主誓約的完整 ★3 之外，再得到其他四名騎士上半部 ★3 的專屬效果（月光的歐文形態除外）；在次元裂縫裡，五種屬性抗性被侵蝕時最多扣到 500。</div>';
    h += '<div class="muted" style="margin-top:4px">' + (W.__afkFullMoon && W.__afkFullMoon.on() ? '🌕 現在是滿月（還有 ' + Math.ceil(moonLeft() / 60000) + ' 分鐘）' : '🌙 離下一次滿月還有 ' + Math.ceil(moonLeft() / 60000) + ' 分鐘') + '</div>';
    if (!npc) h += '<div class="muted" style="margin-top:4px">升級、配戴要到海音找' + esc(estiName()) + '。</div>';
    h += '</div>';
    return h;
  };
  var bind = function (box, mode, rerender) {
    box.querySelectorAll('[data-gd]').forEach(function (b) {
      b.onclick = function (ev) {
        ev.stopPropagation();
        var a = b.getAttribute('data-gd').split(':');
        if (a[0] === 'sel') ui.sel = a[1];
        else if (mode === 'npc' && a[0] === 'up') upgrade(a[1]);
        else if (mode === 'npc' && a[0] === 'wear') wear(a[1]);
        else if (mode === 'npc' && a[0] === 'face') setFace(a[1]);
        else if (mode === 'npc' && a[0] === 'enter') { enter(a[1], a[2]); return; }
        else if (a[0] === 'q') { questStep(a[1]); }
        else if (a[0] === 'close') { closeView(); return; }
        rerender();
      };
    });
  };
  var renderInto = function (box, mode) {
    var p = P(); if (!p || !box) return;
    css();
    if (!sysOn(p)) { box.innerHTML = '<div class="afk-gd"><div class="muted">轉生後才能使用守護者之戒。</div></div>'; return; }
    box.innerHTML = '<div class="afk-gd">' + html(p, mode) + (mode === 'view' ? '<div class="acts"><button class="gb" data-gd="close">關閉</button></div>' : '') + '</div>';
    bind(box, mode, function () { renderInto(box, mode); });
  };
  // 唯讀檢視（角色資訊、裝備格）
  var closeView = function () { var o = document.getElementById('afk-gd-ov'); if (o) o.remove(); };
  var openView = function () {
    var p = P(); if (!slotOn(p)) return;
    closeView();
    var ov = document.createElement('div'); ov.id = 'afk-gd-ov';
    ov.addEventListener('click', function (e) { if (e.target === ov) closeView(); });
    document.body.appendChild(ov); renderInto(ov, 'view');
  };
  W.__afkGuardSlotClick = function () { openView(); };
  // 條列式裝備分頁點戒指：開面板（不開物品視窗）；戒指不能卸下
  var isRing = function (it) { return !!(it && typeof it.id === 'string' && it.id.indexOf('afk_guard_ring_') === 0); };
  if (typeof W.openModal === 'function') {
    var oModal = W.openModal;
    W.openModal = function (item) { if (isRing(item) && slotOn(P())) { openView(); return; } return oModal.apply(this, arguments); };
    try { (0, eval)('openModal = window.openModal'); } catch (e) {}
  }
  if (typeof W.unequipItem === 'function') {
    var oUneq = W.unequipItem;
    W.unequipItem = function (slot) { if (slot === 'guard') return; return oUneq.apply(this, arguments); };
    try { (0, eval)('unequipItem = window.unequipItem'); } catch (e) {}
  }
  // 劇情對話（佔位）
  var questHtml = function (k) {
    var p = P(), q = qOf(p, k), Q = QUESTS[k], why = q.s === 0 ? questWhy(p, k) : null;
    var line = q.s === 0 ? Q.talk[0] + Q.talk[1] : q.s === 1 ? (q.n >= Q.need ? Q.talk[2] : Q.talk[1]) : Q.talk[2];
    var h = '<div class="gd-card" id="afk-gd-q-' + k + '"><div class="gd-sec" style="margin-top:0">' + esc(Q.t) + ' ' + esc(Q.n) + '</div><div style="color:#e7d2a7">' + esc(line) + '</div>';
    if (q.s === 0) h += '<div class="acts"><button class="gb" data-gd="q:' + k + '"' + (why ? ' disabled' : '') + '>答應' + esc(Q.n) + '</button></div>' + (why ? '<div class="why">' + esc(why) + '</div>' : '');
    else if (q.s === 1) h += '<div>打倒' + esc(Q.mob.join('、')) + '：' + q.n + '／' + Q.need + '</div><div class="acts"><button class="gb" data-gd="q:' + k + '"' + (q.n >= Q.need ? '' : ' disabled') + '>回報</button></div>';
    else h += '<div class="muted">副本已經開啟：到海音找' + esc(estiName()) + '進入試煉。</div>';
    return h + '</div>';
  };
  // 騎士 NPC（伊席蘿蒂用 npc_esti）
  if (K) KEYS.forEach(function (k) {
    var Q = QUESTS[k]; if (!Q.own) return;
    K.addNpc(KN[k].town, { id: Q.npc, n: Q.n, title: Q.t, type: 'quest', classicHide: true, d: Q.t + ' ' + Q.n + '。' }, null);
    K.hookNpc(Q.npc, Q.n, Q.t, function (div) {
      if (!div) return; css();
      var p = P();
      if (!sysOn(p)) { div.innerHTML = '<div class="afk-gd"><div class="muted">「……你還不是我要等的人。」</div></div>'; return; }
      var paint = function () { div.innerHTML = '<div class="afk-gd">' + questHtml(k) + '</div>'; bind(div, 'quest', paint); };
      paint();
    });
  });
  // 伊席蘿蒂（npc_esti）：海音的那一位多一個「守護者之誓」分頁；沒有血盟資格的轉生角色也看得到她（只有這個分頁）
  var origVis = typeof W.clanNpcVisible === 'function' ? W.clanNpcVisible : null;
  var extraEsti = function (npcId, townId) {
    var p = P(); if (npcId !== 'npc_esti' || townId !== 'town_heine' || !slotOn(p)) return false;
    try { return !(origVis && origVis.call(W, npcId, townId)); } catch (e) { return true; }
  };
  if (origVis) {
    W.clanNpcVisible = function (npcId, townId) { var r = origVis.apply(this, arguments); if (r) return r; try { if (extraEsti(npcId, townId)) return true; } catch (e) {} return r; };
    try { (0, eval)('clanNpcVisible = window.clanNpcVisible'); } catch (e) {}
  }
  if (typeof W.clanNpcDisplayName === 'function') {
    var oDN = W.clanNpcDisplayName;
    W.clanNpcDisplayName = function () { try { if (mapState.current === 'town_heine' && extraEsti('npc_esti', 'town_heine')) return estiName(); } catch (e) {} return oDN.apply(this, arguments); };
    try { (0, eval)('clanNpcDisplayName = window.clanNpcDisplayName'); } catch (e) {}
  }
  try { var NR = W.__afkNpcTabs && W.__afkNpcTabs.RULES; if (NR && !NR.some(function (r) { return r[1] === 'guardoath'; })) NR.push(['#afk-guard-oath', 'guardoath', '守護者之誓'], ['.afk-gd-qtab', 'gdquest', '守護者']); } catch (e) {}
  var QNPC = {}; KEYS.forEach(function (k) { if (!QUESTS[k].own) QNPC[QUESTS[k].npc] = k; });
  // 布魯迪卡發布影子騎士的守護者任務 → 所有職業都看得到他（玩家 2026-11-06）；黑暗妖精試煉仍只有黑妖能接（核心會對其他職業回「外人不得參與」）
  try { var ts = DB.towns && DB.towns.town_silent; (ts && ts.npcs || []).forEach(function (n) { if (n && n.id === 'npc_brudica') delete n.darkOnly; }); } catch (e) {}
  if (typeof W.interactNPC === 'function') {
    var oNpc = W.interactNPC;
    W.interactNPC = function (npcId, townId) {
      var extra = false; try { extra = extraEsti(npcId, townId || (mapState && mapState.current)); } catch (e) {}
      var r = oNpc.apply(this, arguments);
      try {
        if (npcId === 'npc_esti' && (townId || mapState.current) === 'town_heine' && slotOn(P())) {
          var div = document.getElementById('interaction-content'); if (!div) return r;
          if (extra) { div.innerHTML = ''; var nm = document.getElementById('interaction-npc-name'); if (nm) nm.innerText = estiName(); var tt = document.getElementById('interaction-npc-title'); if (tt) tt.innerText = '[天鵝騎士]'; }
          var box = div.querySelector('#afk-guard-oath'); if (!box) { box = document.createElement('div'); box.id = 'afk-guard-oath'; div.appendChild(box); }
          renderInto(box, 'npc');
        }
        var qk = QNPC[npcId];
        if (qk && sysOn(P()) && (!questDone(P(), qk) || qOf(P(), qk).s)) {   // 遊戲原本的 NPC：接一個「守護者」分頁
          var div2 = document.getElementById('interaction-content');
          if (div2) {
            var host = div2.querySelector('#afk-gd-qhost-' + qk); if (!host) { host = document.createElement('div'); host.id = 'afk-gd-qhost-' + qk; host.className = 'afk-gd afk-gd-qtab'; div2.appendChild(host); }
            css(); var paintQ = function () { host.innerHTML = questHtml(qk); bind(host, 'quest', paintQ); }; paintQ();
          }
        }
      } catch (e) { console.warn('[AFK-guardring] npc', e); }
      return r;
    };
    try { (0, eval)('interactNPC = window.interactNPC'); } catch (e) {}
  }
  // 能力分頁：「守護者之誓」查看鈕＋滿月月亮
  var paintInfo = function () {
    var p = P(), er = document.getElementById('dt-er'); if (!er) return;
    var row = document.getElementById('afk-gd-info-row');
    if (!row) {
      row = document.createElement('div'); row.id = 'afk-gd-info-row';
      row.innerHTML = '<span>守護者之誓</span><strong><button type="button" id="afk-gd-info" style="padding:0 8px;border:1px solid #a16207;border-radius:6px;background:#422006;color:#fde68a;font-size:12px">查看</button></strong>';
      var anchor = er.parentNode; if (!anchor || !anchor.parentNode) return;
      anchor.parentNode.appendChild(row);
      row.querySelector('#afk-gd-info').onclick = function () { openView(); };
    }
    var show = slotOn(p);
    if (row.style.display !== (show ? '' : 'none')) row.style.display = show ? '' : 'none';
  };
  var paintMoon = function () {
    var p = P(), bv = document.getElementById('battle-view'); if (!bv) return;
    var el = document.getElementById('afk-gd-moon'), show = !!(slotOn(p) && fullMoon());
    if (!show) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'afk-gd-moon'; el.textContent = '🌕'; if (getComputedStyle(bv).position === 'static') bv.style.position = 'relative'; bv.appendChild(el); css(); }
    var t = '滿月：還有 ' + Math.ceil(moonLeft() / 60000) + ' 分鐘'; if (el.title !== t) el.title = t;
  };
  if (typeof W._updateUIImpl === 'function') {
    var oU = W._updateUIImpl;
    W._updateUIImpl = function () { var r = oU.apply(this, arguments); try { paintInfo(); } catch (e) {} try { paintMoon(); } catch (e) {} return r; };
    try { (0, eval)('_updateUIImpl = window._updateUIImpl'); } catch (e) {}
  }
  setInterval(function () { try { if (!S().ff) paintMoon(); } catch (e) {} }, 5000);

  function growthRestore(q){
    if(!q){run=null;lastMap=mapState.current;return;}
    if(!KN[q.k]||!['dream','rift'].includes(q.mode)||q.done||!(q.until>api.now())||!Number.isInteger(q.wave)||q.wave<1||q.wave>DG.waves+1||mapState.current!==mapOf(q.k))throw Error('守護者試煉已逾時或進度不相容，請結束本輪');
    run=JSON.parse(JSON.stringify(q));store(P()).run=run;lastMap=mapOf(q.k);leaving=false;
  }
  var api = W.__afkGuardRing = {
    growthCheckpoint:function(){return run&&!run.done?JSON.parse(JSON.stringify(run)):null;},growthRestore:growthRestore,
    KEYS: KEYS, KN: KN, VAL: VAL, CD: CD, OWEN: OWEN, ZEUS: ZEUS, COMMON: COMMON, RESO: RESO, GUARD: GUARD, CAPS: CAPS, COST: COST, M: M, RIFT: RIFT, TOKENS: TOKENS, BOSS_LINES: BOSS_LINES, QUESTS: QUESTS, DG: DG, DGK: DGK, DROP: DROP,
    MOON: MOON, ART: ART, stepVal: stepVal, stepCd: stepCd, DREAM_SET: DREAM_SET, REFINE_PART: REFINE_PART,
    store: store, stageOf: stageOf, mainOf: mainOf, sysOn: sysOn, slotOn: slotOn, legacy: legacy, shelter: shelter, marks: marks, valOf: valOf, txtOf: txtOf, compute: compute, cur: cur, refresh: refresh,
    ensureSlot: ensureSlot, syncRing: syncRing, durCut: durCut, overDur: overDur, resFloor: resFloor, fullMoon: fullMoon, moonLeft: moonLeft,
    needOf: needOf, needHave: needHave, needLabel: needLabel, refineName: refineName, refineCount: refineCount, canUp: canUp, upgrade: upgrade, canWear: canWear, wear: wear, setFace: setFace,
    questDone: questDone, questStep: questStep, qOf: qOf, mapOf: mapOf, canEnter: canEnter, enter: enter, leave: leave, run: function () { return run; }, tokenId: tokenId, ringId: ringId, syncTokens: syncTokens,
    removed: removed, regLines: regLines, openView: openView, closeView: closeView, renderInto: renderInto, estiName: estiName, stageN: stageN,
    fieldBoss: function (key,level) { return tpl(key,true,level)?.base; },
    roll: function () { return Math.random(); }, now: function () { return Date.now(); }, testRift: false
  };
})();

}catch(e){try{console.error("[pack] afk-guardring.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
