/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-cjcharm.js, afk-proofcomp.js, afk-tamper.js */
;try{/*@ afk-cjcharm.js */
/* ============================================================================
 * afk-cjcharm.js — 蘑菇秘境的掉落（Ping 11-19 12:12）
 *
 *   ‧蘑菇秘境的蘑菇不再沿用一般「蘑菇」的掉落（蘑菇汁、菌菇傘帽都不掉）。
 *   ‧改掉新遺物「CJ的幸運符」：每隻 0.0001%（跟其他遺物一樣吃遺物掉落加成）。
 *   ‧CJ的幸運符：耳環，遺物掉落判定 ×4（等於戴兩個幸運暴走兔腳；跟兔腳的效果不疊加，取比較高的；兩個幸運符也只算一次）。
 *     不能強化、不能合成／昇華／進化、黑市遺物自選不賣，也不會從其他遺物隨機池（玩家 NPC、攻城）出現。
 *   規則本體：afk-relicplus __afkRelicDropMult 讀 relicNoStack；afk-relicshop sellable、afk-siege2 relicBases 排除 relicNoStack。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  if (typeof DB === 'undefined' || !DB.items) return;
  var ID = 'relic_cj_charm', MAP = 'growth_mushroom', RATE = 0.0001;
  if (!DB.items[ID]) DB.items[ID] = {
    n: 'CJ的幸運符', type: 'acc', slot: 'ear', relic: true, noEnhance: true, ac: 0,
    relicDropX2: true, relicNoStack: true, req: 'all', p: 10000, gachaWeight: 0,
    img: 'assets/icons/gpt/cj_charm.webp',
    d: '【遺物】蘑菇秘境深處撿到的幸運符，背面歪歪扭扭刻著「CJ」。遺物掉落判定 ×4。效果只算一個：戴兩個不會加倍，也不跟幸運暴走兔腳疊加（取比較高的）。'
  };
  // 蘑菇秘境：整張掉落表換成只有 CJ的幸運符（包在最外層：載入時包一次，load 後再確認一次）
  var wrap = function () {
    var oF = W.__afkDropListFilter; if (oF && oF.__afkCj) return;
    var f = function (mob, list) {
      var r = typeof oF === 'function' ? (oF.apply(this, arguments) || list) : list;
      try { if (typeof mapState !== 'undefined' && mapState && mapState.current === MAP) return [[ID, RATE]]; } catch (e) {}
      return r;
    };
    f.__afkCj = true; if (oF && oF.__afkDimOnly) f.__afkDimOnly = true; W.__afkDropListFilter = f;
  };
  wrap(); W.addEventListener('load', function () { setTimeout(function () { var o = W.__afkDropListFilter; if (o && !o.__afkCj) wrap(); }, 50); });
  // 物品說明：兔腳的「×2」字樣換成 ×4
  if (typeof W.relicPurposeLabels === 'function') {
    var oRL = W.relicPurposeLabels;
    W.relicPurposeLabels = function (d) { var r = oRL.apply(this, arguments); try { if (d && d.relicNoStack && Array.isArray(r)) r = r.map(function (x) { return /^遺物尋寶/.test(x) ? '遺物尋寶（遺物掉落判定次數×4；戴兩個不會加倍，不跟幸運暴走兔腳疊加）' : x; }); } catch (e) {} return r; };
    try { (0, eval)('relicPurposeLabels = window.relicPurposeLabels'); } catch (e) {}
  }
  // 11-19 16:13 Ping：秘境只給經驗、金幣、CJ的幸運符——其他系統在打倒怪物時直接塞進背包的東西（次元結晶（戒）、夢艷結晶…）也擋掉
  var inKill = 0, onMap = function () { try { return typeof mapState !== 'undefined' && mapState && mapState.current === MAP; } catch (e) { return false; } };
  var wrapKill = function () {
    var o = W.killMob; if (typeof o !== 'function' || o.__afkCj) return;
    var f = function () { if (!onMap()) return o.apply(this, arguments); inKill++; try { return o.apply(this, arguments); } finally { inKill--; } };
    f.__afkCj = true; W.killMob = f; try { (0, eval)('killMob = window.killMob'); } catch (e) {}
  };
  var wrapGain = function () {
    var o = W.gainItem; if (typeof o !== 'function' || o.__afkCj) return;
    var f = function (id) { if (inKill > 0 && id !== ID && onMap()) return null; return o.apply(this, arguments); };
    f.__afkCj = true; W.gainItem = f; try { (0, eval)('gainItem = window.gainItem'); } catch (e) {}
    var oL = W.logSys;
    if (typeof oL === 'function' && !oL.__afkCj) { var g = function (h) { if (inKill > 0 && onMap() && /留下了|掉了/.test(String(h)) && String(h).indexOf(DB.items[ID].n) < 0) return; return oL.apply(this, arguments); }; g.__afkCj = true; W.logSys = g; try { (0, eval)('logSys = window.logSys'); } catch (e) {} }
  };
  W.addEventListener('load', function () { setTimeout(function () { wrapKill(); wrapGain(); }, 80); });
  // 12-04 Ping：秘境裡也不掉寵物蛋、不誘捕寵物（afk-pet3c 問這個）
  W.__afkCjMap = onMap;
  // 玩家 NPC 的「全部遺物等機率抽」不放這件
  if (typeof W.allRelicIds === 'function') {
    var oAll = W.allRelicIds;
    W.allRelicIds = function () { return (oAll.apply(this, arguments) || []).filter(function (id) { var d = DB.items[id]; return !(d && d.relicNoStack); }); };
  }
})();

}catch(e){try{console.error("[pack] afk-cjcharm.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-proofcomp.js */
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
    var h = hoursOf(p); if (h.on + h.off <= 0) { p.afkProofComp = { n: 0, at: Date.now() }; return; }
    if (!mem || memSlot !== currentSlot) { mem = read() || { k: 0, ms: 0 }; memSlot = currentSlot; lastAt = 0; }   // 量測進度放記憶體，每 50 隻寫一次（重新整理後接著量）
    var s = mem, now = (typeof state !== 'undefined' && state && Number(state.ticks) || 0) * 100;   // 用遊戲時間量（分頁在背景時遊戲是一段一段補跑的，看時鐘會量錯）
    if (lastAt && now > lastAt && now - lastAt < 5000) s.ms += now - lastAt;   // 只算連續在打的時間（中間停超過 5 秒不算）
    lastAt = now; s.k++;
    if (s.ms < MEASURE_MS || offline()) { if (s.k % 50 === 0) write(s); return; }   // 補跑期間照樣量（用的是遊戲時間），但不在補跑中發：補跑的結算會把這段時間拿到的東西照比例放大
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

}catch(e){try{console.error("[pack] afk-proofcomp.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-tamper.js */
/* ============================================================================
 * afk-tamper.js — 11-16 21:36 Ping：#791「偵測直接改資料」整個移除（誤鎖太多）。
 *   這支只剩清除：讀檔時把舊的標記（p.afkTp、道具上的 _tq）全部拿掉，之後不再偵測、不再懲罰。
 *   原本的程式備份在 git 歷史（#791～#806）。
 * ========================================================================== */
(function (W) {
  'use strict';
  var strip = function (it) { if (it && typeof it === 'object' && it._tq) delete it._tq; };
  var clean = function () {
    try {
      var p = (typeof player !== 'undefined' && player) ? player : null; if (!p) return;
      var had = !!p.afkTp; if (p.afkTp) delete p.afkTp;
      var eq = p.eq || {}; Object.keys(eq).forEach(function (k) { strip(eq[k]); });
      (p.inv || []).forEach(strip);
      if (had) { try { if (typeof recomputeStats === 'function') recomputeStats(); } catch (e) {} try { if (W.__afkMioRefresh) W.__afkMioRefresh(); } catch (e) {} }
    } catch (e) {}
  };
  var wrapLoad = function () {
    var o = W.loadGame; if (typeof o !== 'function' || o.__afkTpClean) return;
    var f = function () { var r = o.apply(this, arguments); clean(); return r; };
    f.__afkTpClean = true; W.loadGame = f;
    try { (0, eval)('loadGame = window.loadGame'); } catch (e) {}
  };
  W.addEventListener('load', function () { wrapLoad(); clean(); setTimeout(function () { wrapLoad(); clean(); }, 3000); });
  wrapLoad();
})(window);

}catch(e){try{console.error("[pack] afk-tamper.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
