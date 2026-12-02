var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * afk-savelite.js — 存檔減負（玩家 2026-10-30 18:10「每 5 秒自動存檔有用嗎？會卡吧」；外掛開關 savelite，預設開）
 *
 *   查到的事實（10-30 存檔，王族 Lv100＋7 傭兵，桌機）：
 *   - 核心的定時自動存檔是每 5 分鐘一次；但「每殺一隻頭目就整份存一次」（js/05 killMob），
 *     刷王房頭目 5 秒重生 → 最快每 5 秒一次全量存檔。
 *   - 一次存檔 50～100 ms（手機約 3～5 倍）：存檔前的角色檢查 _roleSaveAllowed 約 24 ms（每次都把磁碟上
 *     整份存檔解壓＋驗簽＋JSON.parse 一遍，只為了比對角色指紋，而且一次存檔問兩次）、序列化 12 ms、簽章 12 ms、
 *     「存檔即時壓縮」開著時再加約 40 ms。
 *
 *   做法（兩件）：
 *   一、角色檢查快取：記住「磁碟上那份存檔的原始字串 → 角色指紋」。磁碟內容沒變（同一個字串）就直接用記住的指紋；
 *       自己剛存進去的、背景壓縮換成壓縮版的，都直接更新記錄；任何別的寫入（還原備份、別的外掛、別的分頁）→ 字串不同 → 照原本重讀。
 *       判斷結果跟原本完全一樣，只是不用每次重讀。
 *   二、頭目擊殺存檔節流：殺頭目觸發的存檔，距離上一次存檔不到 30 秒就先記著，30 秒到了再補存一次。
 *       關頁、切到背景、回城、換地圖、手動存檔、5 分鐘定時存檔都照樣立刻存；最壞情況（瀏覽器當掉）少存最多 30 秒。
 *   三、（2026-11-01）傭兵被復活、補跑結束、傭兵經驗結算觸發的存檔也一樣 30 秒節流（謀叛者的低語 4 分鐘原本存 119 次）。
 *   關掉開關＝完全原本的行為。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(10679);try{
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'savelite', name: '存檔減負', group: '系統與其他',
    desc: '打頭目觸發的自動存檔最多 30 秒一次（關頁、切背景、回城、定時存檔照樣立刻存）；存檔前的角色檢查不再每次重讀整份存檔，減少卡頓' });
  var on = function () { return !T || T.enabled('savelite'); };
  var GAP = 30000;
  if (typeof W.saveGame !== 'function' || typeof W._roleSaveAllowed !== 'function' || typeof W._lsSet !== 'function') return;
  var KEY = function () {var __pi=__P.e(10665);try{ return 'lineage_idle_save_' + currentSlot; }finally{__P.x(__pi)}};
  var st = { saves: 0, skipped: 0, cacheHit: 0, cacheMiss: 0 };

  // ── 一、角色檢查快取 ──
  var cache = null, inSave = 0, saveFp = '', inWorker = 0;
  var oLsSet = W._lsSet;
  W._lsSet = function (k, v) {var __pi=__P.e(10666);try{
    var r = oLsSet.apply(this, arguments);
    try {
      if (typeof k === 'string' && k.indexOf('lineage_idle_save_') === 0) {
        if (r && inSave && saveFp && k === KEY()) cache = { key: k, raw: v, fp: saveFp };          // 自己剛存的：指紋就是目前角色
        else if (r && inWorker && cache && cache.key === k) cache.raw = v;                            // 背景壓縮把同一份換成壓縮版（核心已確認磁碟沒被別人改過）
        else if (cache && cache.key === k) cache = null;                                             // 其他任何寫入：作廢
      }
    } catch (e) { cache = null; }
    return r;
  }finally{__P.x(__pi)}};
  try { _lsSet = W._lsSet; } catch (e) {}
  var oSetRaw = W._lzSetStoredRaw;
  if (typeof oSetRaw === 'function') { W._lzSetStoredRaw = function () {var __pi=__P.e(10667);try{ cache = null; var w = inSave; inSave = 0; try { return oSetRaw.apply(this, arguments); } finally { inSave = w; cache = null; } }finally{__P.x(__pi)}}; }
  var oGetW = W._getLzWorker;
  if (typeof oGetW === 'function') {
    W._getLzWorker = function () {var __pi=__P.e(10669);try{
      var w = oGetW.apply(this, arguments);
      try {
        if (w && !w.__afkSaveLite && typeof w.onmessage === 'function') {
          var om = w.onmessage; w.__afkSaveLite = true;
          w.onmessage = function () {var __pi=__P.e(10668);try{ inWorker++; try { return om.apply(this, arguments); } finally { inWorker--; } }finally{__P.x(__pi)}};
        }
      } catch (e) {}
      return w;
    }finally{__P.x(__pi)}};
  }
  var storedFp = function (slot) {var __pi=__P.e(10670);try{
    var k = 'lineage_idle_save_' + slot, raw = _lsGet(k);
    if (cache && cache.key === k && cache.raw === raw) { st.cacheHit++; return cache.fp; }
    st.cacheMiss++;
    var sp = _roleReadSavePlayer(slot), fp = sp ? _roleFingerprint(sp) : null;
    cache = { key: k, raw: raw, fp: fp };
    return fp;
  }finally{__P.x(__pi)}};
  var oAllowed = W._roleSaveAllowed;
  W._roleSaveAllowed = function () {var __pi=__P.e(10671);try{
    if (!on() || typeof _roleReadSavePlayer !== 'function' || typeof _roleFingerprint !== 'function' || typeof ROLE_DELETED_GUARD_KEY === 'undefined') return oAllowed.apply(this, arguments);
    var fp = _roleFingerprint(player);
    if (!fp) return false;
    var guards = _roleReadObject(ROLE_DELETED_GUARD_KEY), sfp = storedFp(currentSlot);
    if (guards[fp] && sfp !== fp) return false;   // 同核心：已刪除名單只擋不在這格的角色
    return !sfp || sfp === fp;
  }finally{__P.x(__pi)}};
  try { _roleSaveAllowed = W._roleSaveAllowed; } catch (e) {}

  // ── 二、頭目擊殺存檔節流 ──
  var inKill = 0, lastSave = 0, pending = false, pendSlot = null;
  var oKill = W.killMob;
  if (typeof oKill === 'function') {
    W.killMob = function () {var __pi=__P.e(10672);try{ inKill++; try { return oKill.apply(this, arguments); } finally { inKill--; } }finally{__P.x(__pi)}};
    try { killMob = W.killMob; } catch (e) {}
  }
  // 三、（2026-11-01：謀叛者的低語實測 4 分鐘存了 119 次）傭兵倒下被復活（復活卷軸、返生術）每復活一名就整份存一次（73 次）、
  //     補跑結束時補存殺頭目延後的存檔（19 次，每次約 80 ms）、傭兵經驗結算（7 次）——跟殺頭目一樣歸進 30 秒節流。
  var inSoft = 0;
  ['_reviveAllyDone', '_ffFinishCatchup', '_settleAllyExpDirect'].forEach(function (fn) {var __pi=__P.e(10674);try{
    var o = W[fn]; if (typeof o !== 'function') return;
    W[fn] = function () {var __pi=__P.e(10673);try{ inSoft++; try { return o.apply(this, arguments); } finally { inSoft--; } }finally{__P.x(__pi)}};
    try { (0, eval)(fn + ' = window.' + fn); } catch (e) {}
  }finally{__P.x(__pi)}});
  var oSave = W.saveGame;
  W.saveGame = function () {var __pi=__P.e(10675);try{
    var now = Date.now();
    if (on() && (inKill || inSoft) && !W.__fb5CloseFlush && now - lastSave < GAP) { pending = true; pendSlot = currentSlot; st.skipped++; return true; }
    inSave++; try { saveFp = (typeof _roleFingerprint === 'function' && player) ? _roleFingerprint(player) : ''; } catch (e) { saveFp = ''; }
    var r;
    try { r = oSave.apply(this, arguments); } finally { inSave--; if (!inSave) saveFp = ''; }
    if (r) { lastSave = Date.now(); pending = false; st.saves++; }
    return r;
  }finally{__P.x(__pi)}};
  try { saveGame = W.saveGame; } catch (e) {}
  var flushTick = function () {var __pi=__P.e(10676);try{
    try {
      if (!pending) return;
      if (pendSlot !== currentSlot || !player || !player.cls) { pending = false; return; }
      if (Date.now() - lastSave < GAP || player.dead) return;
      pending = false; W.saveGame();
    } catch (e) {}
  }finally{__P.x(__pi)}};
  setInterval(flushTick, 1000);
  W.__afkSaveLite = { adopt: function (k, raw, fp) {var __pi=__P.e(10677);try{ if (k === KEY() && raw && fp) cache = { key: k, raw: raw, fp: fp }; }finally{__P.x(__pi)}}, GAP: GAP, tick: flushTick, stats: function () {var __pi=__P.e(10678);try{ return { saves: st.saves, skipped: st.skipped, cacheHit: st.cacheHit, cacheMiss: st.cacheMiss, pending: pending }; }finally{__P.x(__pi)}}, _cache: function () { return cache; } };
}finally{__P.x(__pi)}})();
