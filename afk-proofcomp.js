/* ============================================================================
 * afk-proofcomp.js — 次元獵殺證明補發（12-02 Ping）
 *
 *   原因：11-30 02:53 把次元獵殺證明改到時光屋掉落，但時光屋的掉落放行清單漏了它，
 *         到 12-02 13:13 修好為止，時光屋一張都沒掉。
 *   對象：這段期間上線過、而且人在時光屋掛機的角色（每個角色一次；經典模式沒有）。
 *   算法：補發張數 ＝ 期間內掛機小時數 × 這個角色在時光屋每小時的擊殺數 × 1% × 回調比例
 *     ‧掛機小時數：角色紀錄裡這段期間有上線的小時數（每個小時算一格，最多 58 格），再加離線結算紀錄裡時光屋的時數。
 *     ‧每小時擊殺數：補發前先在時光屋實際打滿 MEASURE_MS（10 分鐘）量出來，量的是這個角色自己的速度。
 *     ‧回調比例 RATIO：0.4（12-02 Ping 定：4 折）。
 *     ‧上限 CAP：單一角色最多補這麼多張。
 *   發放：量完當下直接放進背包，系統訊息說明一次。不走信箱（信箱是整台裝置共用，沒辦法分角色）。
 *   判斷「人在時光屋」：補發時角色要在次元模式的時光屋裡打怪（量擊殺速度的那 10 分鐘）；
 *     期間內的上線時數沒辦法分辨在哪張圖，所以一律當成在時光屋——從沒去過時光屋的角色不會去量，也就不會拿到。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  if (typeof DB === 'undefined' || typeof W.killMob !== 'function') return;
  var PROOF = 'dimensional_hunt_proof';
  var W0 = Date.UTC(2026, 10, 29, 18, 53), W1 = Date.UTC(2026, 11, 2, 5, 13);   // 11-30 02:53 ～ 12-02 13:13（台灣時間）
  var RATIO = 0.4, CAP = 12000, MEASURE_MS = 10 * 60 * 1000, RATE = 0.01;
  var KEY = 'afk_proofcomp_';
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var here = function () { try { return mapState.current === 'time_room' && document.documentElement.dataset.playMode === 'dimension'; } catch (e) { return false; } };
  var offline = function () { try { return (typeof W.__afkOfflineNow === 'function' && W.__afkOfflineNow()) || (typeof state !== 'undefined' && state && state.ff); } catch (e) { return false; } };
  var read = function () { try { return JSON.parse(localStorage.getItem(KEY + currentSlot) || 'null'); } catch (e) { return null; } };
  var write = function (o) { try { localStorage.setItem(KEY + currentSlot, JSON.stringify(o)); } catch (e) {} };

  // 期間內的掛機小時數
  function hoursOf(p) {
    var on = 0, off = 0;
    try { Object.keys((p.afkCurLog && p.afkCurLog.h) || {}).forEach(function (k) { var t = Number(k) * 3600000; if (t >= W0 - 3600000 && t <= W1) on++; }); } catch (e) {}
    try {
      JSON.parse(localStorage.getItem('afk_hist_' + currentSlot) || '[]').forEach(function (h) {
        if (!h || h.checkpoint || h.map !== '時光屋' || h.source === 'background') return;
        var a = Math.max(W0, Number(h.closeTs) || 0), b = Math.min(W1, Number(h.loginTs) || 0);
        if (b > a) off += Math.min(b - a, Number(h.settledMs) || 0) / 3600000;
      });
    } catch (e) {}
    return { on: on, off: Math.round(off * 10) / 10 };
  }
  W.__afkProofComp = {
    // 試算：給定每小時擊殺數，回傳會補幾張（不發放）
    estimate: function (killsPerHour) { var p = P(); if (!p) return null; var h = hoursOf(p), n = Math.floor((h.on + h.off) * killsPerHour * RATE * RATIO); return { online: h.on, offline: h.off, killsPerHour: killsPerHour, ratio: RATIO, cap: CAP, grant: Math.min(CAP, n) }; },
    state: function () { return read(); }
  };

  var oKill = W.killMob;
  W.killMob = function (idx) {
    var m = null; try { m = mapState.mobs[idx]; } catch (e) {}
    var live = !!(m && !m._dead);
    var r = oKill.apply(this, arguments);
    try { if (live && m._dead) count(); } catch (e) {}
    return r;
  };
  try { (0, eval)('killMob = window.killMob'); } catch (e) {}

  var lastAt = 0, mem = null, memSlot = null;
  function count() {
    var p = P(); if (!p || p.classicMode || p.afkProofComp || !here()) return;
    var ff = false; try { ff = !!(typeof state !== 'undefined' && state && state.ff); } catch (e) {}
    if (ff) { lastAt = 0; return; }   // 離線補跑期間不量（補跑的結算會把這段時間拿到的東西照比例放大）
    var h = hoursOf(p); if (h.on + h.off <= 0) { p.afkProofComp = { n: 0, at: Date.now() }; return; }
    if (!mem || memSlot !== currentSlot) { mem = read() || { k: 0, ms: 0 }; memSlot = currentSlot; lastAt = 0; }   // 量測進度放記憶體，每 50 隻寫一次（重新整理後接著量）
    var s = mem, now = (typeof state !== 'undefined' && state && Number(state.ticks) || 0) * 100;   // 用遊戲時間量（分頁在背景時遊戲是一段一段補跑的，看時鐘會量錯）
    if (lastAt && now > lastAt && now - lastAt < 5000) s.ms += now - lastAt;   // 只算連續在打的時間（中間停超過 5 秒不算）
    lastAt = now; s.k++;
    if (s.ms < MEASURE_MS || offline()) { if (s.k % 50 === 0) write(s); return; }   // 量滿了但還在背景補跑 → 等回到前景再發
    var perHour = s.k / (s.ms / 3600000);
    var n = Math.min(CAP, Math.floor((h.on + h.off) * perHour * RATE * RATIO));
    p.afkProofComp = { n: n, at: Date.now(), on: h.on, off: h.off, kph: Math.round(perHour) };
    mem = null;
    try { localStorage.removeItem(KEY + currentSlot); } catch (e) {}
    if (n > 0) {
      try { gainItem(PROOF, n, true, true); } catch (e) {}
      try { logSys('<span class="text-cyan-300 font-bold">補發次元獵殺證明 ' + n.toLocaleString() + ' 張。</span><span class="text-slate-300">11-30 到 12-02 中午時光屋沒有正常掉落，依你這段期間的掛機時數（' + (h.on + h.off) + ' 小時）與目前的擊殺速度補上。</span>'); } catch (e) {}
    }
    try { if (typeof saveGame === 'function') saveGame(); } catch (e) {}
  }
})();
