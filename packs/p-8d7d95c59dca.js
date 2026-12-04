/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-matprice.js, afk-screen.js */
;try{/*@ afk-matprice.js */
/* ============================================================================
 * afk-matprice.js — 材料賣價重算（玩家 2026-10-27：材料不能都賣 30 元；依怪物等級、稀缺性、需求量計價，最低 500）
 *
 * 只改「賣給商人」的價格（核心 getSellPrice），不動物品定價 d.p，所以：收購 NPC、黑市、古物委託的分級、
 * 工坊工錢（依成品定價）全部照舊；商店有在賣的材料（布料）不碰，免得買來轉賣賺錢。
 *
 * 材料＝沒有使用效果的素材類物品（etc／mat／gem、沒有 eff 的 misc），排除裝備、藥水、卷軸、技能書、卡片、
 * 任務道具、娃娃、遺物、不可販賣品。
 *
 * 賣價 ＝ max(500, 等級值 × 頭目 × 稀缺 × 需求)，取到十位：
 *   等級值：來源怪物最高等級 lv → lv × 10（Lv50＝500、Lv80＝800、Lv99＝990）；沒有怪會掉的（只能製作／兌換／程式發放）照原本賣價
 *   頭目：有頭目會掉 ×2
 *   稀缺：來源裡最低掉落率 r（%）→ clamp(√(1 ÷ r), 1, 5)（≥1%＝1、0.1%＝3.2、≤0.04%＝5）
 *   需求：被幾條配方用到 n、總需求量 c → 1 + min(1, 0.1n) + min(0.5, c ÷ 200)（最多 ×2.5）
 * 上限約 25,000；原本賣價比算出來的高就維持原本（定價本來就高的不會變便宜）。
 * ========================================================================== */
(function () {
  'use strict';
  var __T = window.AFK_TOGGLES;
  if (__T && __T.register) __T.register({ id: 'matprice', name: '材料賣價重算', desc: '材料賣給商人的價格依掉落怪物等級、稀缺性、配方需求量重算（最低 500）；關掉照原版賣價', group: '遊戲玩法' });
  if (__T && !__T.enabled('matprice')) { console.log('[AFK] 外掛開關「材料賣價重算」已關閉'); return; }
  var W = window;
  if (typeof W.getSellPrice !== 'function' || typeof DB === 'undefined' || !DB.items) { console.warn('[AFK-matprice] 找不到 getSellPrice，略過'); return; }
  if (W.getSellPrice.__afkMatPrice) return;
  var MIN = 500;
  var cache = null;
  var isMat = function (d) {
    if (!d || d.noSell || d.questItem || d.card || d.doll || d.relic || d.eff || d.ttmiAction || d.afkZomg) return false;
    if (['wpn', 'arm', 'acc', 'pot', 'scroll', 'skillbk', 'book', 'quest'].indexOf(d.type) >= 0) return false;
    return d.type === 'etc' || d.type === 'mat' || d.type === 'gem' || d.type === 'misc' || d.type === undefined;
  };
  var build = function () {
    var src = Object.create(null), dem = Object.create(null), shop = Object.create(null), byName = Object.create(null);
    try { Object.keys(DB.mobs).forEach(function (k) { var m = DB.mobs[k]; if (m && m.n && !byName[m.n]) byName[m.n] = m; }); } catch (e) {}
    try {
      Object.keys(MOB_DROPS).forEach(function (mn) {
        var mob = byName[mn]; if (!mob) return;
        (MOB_DROPS[mn] || []).forEach(function (e) { if (!e || !e[0]) return; var s = src[e[0]] || (src[e[0]] = { lv: 0, boss: false, rate: Infinity }); s.lv = Math.max(s.lv, mob.lv || 1); if (mob.boss) s.boss = true; var r = Number(e[1]); if (isFinite(r) && r > 0) s.rate = Math.min(s.rate, r); });
      });
    } catch (e) {}
    try { Object.keys(CRAFT_RECIPES).forEach(function (k) { (CRAFT_RECIPES[k] || []).forEach(function (r) { (r.req || []).forEach(function (q) { if (!q || q.id === 'gold') return; var d = dem[q.id] || (dem[q.id] = [0, 0]); d[0]++; d[1] += Number(q.cnt) || 1; }); }); }); } catch (e) {}
    try { Object.keys(SHOP_LISTS).forEach(function (k) { (SHOP_LISTS[k] || []).forEach(function (it) { shop[typeof it === 'string' ? it : (it && it.id)] = 1; }); }); } catch (e) {}
    try { if (W.AFK_TTMI_ITEMS && W.AFK_TTMI_ITEMS.shopStock) W.AFK_TTMI_ITEMS.shopStock().forEach(function (id) { shop[id] = 1; }); } catch (e) {}
    cache = { src: src, dem: dem, shop: shop, price: Object.create(null) };
  };
  var calc = function (id) {
    if (!cache) build();
    if (cache.price[id] != null) return cache.price[id];
    var d = DB.items[id], v = 0;
    if (isMat(d) && !cache.shop[id]) {
      var s = cache.src[id], dm = cache.dem[id] || [0, 0];
      if (s) {
        var base = s.lv * 10 * (s.boss ? 2 : 1);
        var sc = isFinite(s.rate) ? Math.max(1, Math.min(5, Math.sqrt(1 / s.rate))) : 1;
        var demand = 1 + Math.min(1, 0.1 * dm[0]) + Math.min(0.5, dm[1] / 200);
        v = Math.max(MIN, Math.round(base * sc * demand / 10) * 10);
      } else if ((d.p || 0) > 0) v = MIN;   // 只能製作／兌換的材料：至少 500
    }
    cache.price[id] = v; return v;
  };
  var o = W.getSellPrice;
  W.getSellPrice = function (item) {
    var r = o.apply(this, arguments);
    try { if (item && item.id) { var v = calc(item.id); if (v > r) return v; } } catch (e) {}
    return r;
  };
  W.getSellPrice.__afkMatPrice = true;
  W.AFK_MATPRICE = { calc: calc, isMat: isMat, invalidate: function () { cache = null; }, min: MIN };
  console.log('[AFK-matprice] 已啟用：材料賣價依等級／稀缺／需求重算，最低 ' + MIN);
})();

}catch(e){try{console.error("[pack] afk-matprice.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-screen.js */
/* ============================================================================
 * afk-screen.js — 掛機模式（手機省電掛機；玩家 2026-10-28）
 *
 * 手機瀏覽器切到背景約 30 秒就會凍結網頁，記憶體不夠還會直接清掉分頁（下次載入只能走 70% 離線結算）。
 * 網頁沒辦法在背景跑，所以改成「留在前景、但盡量省電」：
 *   ‧螢幕常亮（Screen Wake Lock；iOS 16.4+ Safari、Android Chrome 支援）：不會自動鎖定、不會被凍結
 *   ‧全黑畫面：OLED 螢幕顯示黑色幾乎不耗電；只留很暗的小字（等級、經驗、金幣、擊殺數、HP、地圖），每分鐘換位置防烙印
 *   ‧遊戲照常 100% 戰鬥（gameLoop 不動），但畫面不重畫：
 *       主畫面隱藏（瀏覽器不繪製）、戰鬥特效與傷害數字關閉、角色逐幀動畫暫停、
 *       畫面更新（_updateUIImpl／_renderMobsImpl）改成每 5 秒一次（保留畫面更新裡的任何附帶邏輯）
 *   ‧按「結束掛機」回到正常畫面，立刻完整重畫一次（11-11 起拿掉點兩下結束，避免誤觸）
 * 入口：熱鍵列左上角的 🌙；也可以 AFK_SCREEN.start()／stop()。同一個分頁自動重新整理後會回到掛機模式。
 * 不改存檔、不改任何戰鬥數值；只是暫停「畫」。
 * ========================================================================== */
(function () {
  'use strict';
  var __T = window.AFK_TOGGLES;
  if (__T && __T.register) __T.register({ id: 'screen', name: '掛機模式（省電）', desc: '熱鍵列的 🌙：螢幕常亮、全黑省電畫面，戰鬥照常進行', group: '遊戲介面' });
  if (__T && !__T.enabled('screen')) { console.log('[AFK] 外掛開關「掛機模式（省電）」已關閉'); return; }
  var W = window;
  if (W.AFK_SCREEN) return;
  var on = false, lock = null, ov = null, timer = 0, moveTimer = 0, start = null, kills = 0, lastTap = 0, lastX = 0, lastY = 0, saved = {};
  var THROTTLE = 5000;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var fmt = function (n) { n = Math.floor(Number(n) || 0); return n.toLocaleString(); };
  var dur = function (ms) { var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ' 小時 ' : '') + m + ' 分'; };

  // ── 畫面更新節流：掛機中每 5 秒才真的畫一次 ──
  var lastDraw = { ui: 0, mobs: 0 };
  var wrapDraw = function (name, key) {
    var o = W[name]; if (typeof o !== 'function' || o.__afkScreen) return;
    var w = function () { if (on) { var t = Date.now(); if (t - lastDraw[key] < THROTTLE) return; lastDraw[key] = t; } return o.apply(this, arguments); };
    w.__afkScreen = true; W[name] = w;
  };
  // ── 逐幀動畫：掛機中不動 ──
  var wrapSkip = function (name) {
    var o = W[name]; if (typeof o !== 'function' || o.__afkScreen) return;
    var w = function () { if (on) return; return o.apply(this, arguments); };
    w.__afkScreen = true; W[name] = w;
  };
  var install = function () {
    wrapDraw('_updateUIImpl', 'ui'); wrapDraw('_renderMobsImpl', 'mobs');
    ['_playerMorphApply', '_allySpritesApply', '_petAnimApply'].forEach(wrapSkip);
  };
  // 擊殺計數
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = null; try { m = mapState.mobs[idx]; } catch (e) {}
      var alive = !!(m && !m._dead);
      var r = oKill.apply(this, arguments);
      try { if (on && alive) kills++; } catch (e) {}
      return r;
    };
  }

  // ── 螢幕常亮 ──
  var wakeOk = function () { return !!(navigator.wakeLock && navigator.wakeLock.request); };
  var acquire = function () {
    if (!on || !wakeOk()) return;
    try { navigator.wakeLock.request('screen').then(function (l) { lock = l; try { l.addEventListener('release', function () { lock = null; }); } catch (e) {} paint(); }).catch(function () { lock = null; paint(); }); } catch (e) {}
  };
  document.addEventListener('visibilitychange', function () { if (on && document.visibilityState === 'visible' && !lock) acquire(); });

  // ── 畫面 ──
  var css = function () {
    if (document.getElementById('afk-screen-css')) return;
    var s = document.createElement('style'); s.id = 'afk-screen-css';
    s.textContent = 'body.afk-screen-on #app-stage,body.afk-screen-on #creation-screen{visibility:hidden!important}'
      + '#afk-screen{position:fixed;inset:0;z-index:2147483000;background:#000;color:#3a3a3a;font:13px/1.7 system-ui,sans-serif;user-select:none;-webkit-user-select:none;touch-action:manipulation;overflow:hidden}'
      + '#afk-screen .as-box{position:absolute;max-width:86vw;padding:10px 12px;transition:none}'
      + '#afk-screen .as-t{color:#4a4a4a;font-weight:700;margin-bottom:2px}#afk-screen b{color:#5a5a5a;font-weight:600}'
      + '#afk-screen .as-warn{color:#6b4a2a}#afk-screen .as-hp{color:#5a3434}'
      + '#afk-screen .as-exit{position:absolute;right:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));color:#3a3a3a;border:1px solid #222;border-radius:6px;padding:6px 10px;background:#000;font-size:12px}';
    (document.head || document.documentElement).appendChild(s);
  };
  var paint = function () {
    if (!on || !ov) return;
    var p = P(), box = ov.querySelector('.as-box'); if (!p || !box) return;
    var hp = Math.max(0, Math.floor(p.hp || 0)), mhp = Math.max(1, Math.floor(p.mhp || 1)), req = 0;
    try { req = getExpReq(p.lv); } catch (e) {}
    var pct = isFinite(req) && req > 0 ? Math.min(100, (p.exp || 0) / req * 100).toFixed(2) + '%' : '—';
    var map = ''; try { map = (typeof mapDisplayName === 'function' && mapDisplayName(mapState.current)) || mapState.current || ''; } catch (e) {}
    var el = start ? Date.now() - start.t : 0, dl = (p.lv || 1) - (start ? start.lv : 0), dg = (p.gold || 0) - (start ? start.gold : 0);
    var low = hp / mhp < 0.3, dead = !!p.dead;
    box.innerHTML = '<div class="as-t">🌙 掛機中・' + dur(el) + '</div>'
      + '<div>' + (p.n || p.name || '') + '　Lv <b>' + (p.lv || 1) + '</b>' + (dl > 0 ? '（+' + dl + '）' : '') + '　經驗 <b>' + pct + '</b></div>'
      + '<div class="' + (low || dead ? 'as-hp' : '') + '">HP <b>' + fmt(hp) + '</b> / ' + fmt(mhp) + (dead ? '　已死亡' : '') + '</div>'
      + '<div>擊殺 <b>' + fmt(kills) + '</b>　金幣 <b>' + (dg >= 0 ? '+' : '') + fmt(dg) + '</b></div>'
      + '<div>' + map + '</div>'
      + (!wakeOk() ? '<div class="as-warn">這個瀏覽器不支援螢幕常亮：請到手機設定把「自動鎖定」改成「永不」，否則鎖螢幕後會停住。</div>' : (!lock ? '<div class="as-warn">螢幕常亮未啟用（點一下畫面重試）</div>' : ''))
      + '<div style="margin-top:4px">點兩下螢幕回到遊戲</div>';
  };
  var move = function () {
    if (!ov) return; var box = ov.querySelector('.as-box'); if (!box) return;
    box.style.left = Math.floor(Math.random() * 30 + 4) + 'vw'; box.style.top = Math.floor(Math.random() * 55 + 10) + 'vh';
  };

  function startMode() {
    if (on) return; var p = P(); if (!p) return;
    install(); css();
    on = true; kills = 0; start = { t: Date.now(), lv: p.lv || 1, gold: p.gold || 0 };
    saved = { vfx: W.__vfxOff, num: W.__vfxNumOff };
    W.__vfxOff = true; W.__vfxNumOff = true;
    document.body.classList.add('afk-screen-on');
    ov = document.createElement('div'); ov.id = 'afk-screen';
    ov.innerHTML = '<div class="as-box"></div><div class="as-exit">結束掛機</div>';
    ov.addEventListener('click', function (e) {
      if (e.target.closest('.as-exit')) { stopMode(); return; }
      // 玩家 11-11 10:24：點兩下結束要留著（同一個位置附近、0.35 秒內連點兩下才算，減少誤觸）
      var t = Date.now(), x = e.clientX || 0, y = e.clientY || 0;
      if (t - lastTap < 350 && Math.abs(x - lastX) < 40 && Math.abs(y - lastY) < 40) { stopMode(); return; }
      lastTap = t; lastX = x; lastY = y;
      if (!lock) acquire();
    });
    document.body.appendChild(ov);
    move(); paint(); acquire();
    try { sessionStorage.setItem('afk_screen_on', '1'); } catch (e) {}
    timer = setInterval(paint, THROTTLE); moveTimer = setInterval(move, 60000);
    try { if (typeof logSys === 'function') logSys('<span class="text-slate-400">🌙 進入掛機模式：螢幕常亮、畫面全黑省電，戰鬥照常進行。點兩下螢幕或按「結束掛機」回來。</span>'); } catch (e) {}
  }
  function stopMode() {
    if (!on) return;
    on = false; clearInterval(timer); clearInterval(moveTimer);
    try { sessionStorage.removeItem('afk_screen_on'); } catch (e) {}
    try { if (lock) lock.release(); } catch (e) {} lock = null;
    W.__vfxOff = saved.vfx; W.__vfxNumOff = saved.num;
    document.body.classList.remove('afk-screen-on');
    if (ov) { ov.remove(); ov = null; }
    var el = start ? Date.now() - start.t : 0;
    try { if (typeof _updateUIImpl === 'function') _updateUIImpl(); if (typeof _renderMobsImpl === 'function') _renderMobsImpl(); if (typeof renderTabs === 'function') renderTabs(true); } catch (e) {}
    try { if (typeof logSys === 'function') logSys('<span class="text-slate-400">🌙 結束掛機模式（' + dur(el) + '，擊殺 ' + fmt(kills) + '）。</span>'); } catch (e) {}
  }

  // 自動重新整理（更新版本、定時釋放記憶體）後回到掛機模式：同一個分頁內記住狀態
  try { if (sessionStorage.getItem('afk_screen_on') === '1') { var tries = 0, iv = setInterval(function () { tries++; var p = P(); if (p && document.getElementById('game-screen') && !document.getElementById('game-screen').classList.contains('hidden')) { clearInterval(iv); startMode(); } else if (tries > 600) { clearInterval(iv); try { sessionStorage.removeItem('afk_screen_on'); } catch (e) {} } }, 1000); } } catch (e) {}
  W.AFK_SCREEN = { start: startMode, stop: stopMode, on: function () { return on; }, wakeLock: function () { return !!lock; }, supported: wakeOk };
  console.log('[AFK-screen] 已啟用：掛機模式（熱鍵列 🌙）');
})();

}catch(e){try{console.error("[pack] afk-screen.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
