var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ============================================================================
 * js/offline.js — 離線掛機(核心模組;關閉瀏覽器也能結算掛機收益)
 *
 * 2026-07-10 由外掛 afk-offline.js 移入核心(git mv,歷史保留)。對外相容不變:
 *   - localStorage 鍵沿用 afk_ts_/afk_map_/afk_pride_/afk_obl_/afk_hist_<slot>(玩家零遷移)。
 *   - window.__afk 介面沿用(afk-mobile 用 stamp、afk-slotinfo 用 mapName/capHours、afk-history 用 histKey)。
 *   - 開機訊息沿用「[AFK] hooks OK」(smoke 檢查認這個前綴)。
 *
 * 設計原則:
 *   - 離線戰鬥直接跑核心 tick()/killMob() 管線,平衡/掉落與在線一致。
 *   - 撞死即停、結算到死亡前(不做不死,避免無敵 exploit);存活則結算後接回原狩獵圖續掛。
 *   - per-slot 心跳:多分頁掛不同角色用各自的 afk_ts_<slot>,互不干擾。
 *   - 時間切片 + 進度遮罩,長補跑不凍結頁面。
 *   - 💾 分段檢查點:結算每 ~CKPT_MS 就 saveGame 並把錨點推進到「已結算到的時間點」——
 *     結算中被關頁/重整/系統殺掉,下次載入只補剩下沒算的,整晚收益不再無聲蒸發。
 *
 * 掛接點(核心直呼,不再 monkey-patch):
 *   - js/13 loadGame:開頭 offlinePreLoad() 擷取離線錨點 → 載入成功結尾 offlineAfterLoad(pre) 結算。
 *   - js/13 saveGame / js/11 changeMap:結尾 offlineStamp() 蓋錨點。
 *   - js/05 killMob / js/08 gainItem:結算期間經 window.__afkKillTally/__afkGainTally 計數(平時 null 零開銷)。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(3795);try{
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('offline')) return;   // 🎚️ 外掛開關:關掉→不掛任何鉤子,遊戲回原版(無離線結算)
  // 子選項:掛機期間持續遭到追殺(預設關)。核心用牆鐘比對追殺到期時間,補跑時牆鐘幾乎凍結 → 不處理就等於離線自動豁免追殺。
  //   ⚠ id 維持 offlinechase(玩家設定就是存這個 id),只改顯示名稱與說明:2026-07-31 起它同時管
  //     「NPC 血盟群戰」——兩者都是「離線時會不會被玩家型 NPC 纏上」,而且都是結算變慢的來源,
  //     分成兩個開關會變成「要兩個都關才有效」,玩家只關一個就困惑。
  if (window.AFK_TOGGLES) AFK_TOGGLES.register({
    id: 'offlinechase', name: '掛機期間遭遇玩家對戰', group: '遊戲玩法', parent: 'offline', def: false,
    desc: '離線掛機也會被記恨你的玩家追殺、被捲入血盟群戰；結算時間會明顯變長'
  });
  function chaseOn() {var __pi=__P.e(3636);try{ return !!(window.AFK_TOGGLES && AFK_TOGGLES.enabled('offlinechase')); }finally{__P.x(__pi)}}
  // 子選項（玩家 2026-10-29）：離線掛機不會死亡——關閉瀏覽器的離線結算、分頁在背景的補跑期間，
  //   角色 HP 歸零時不會倒下，而是當場回滿 HP 繼續掛（回到畫面時告訴你站起來幾次）。關掉＝照原本「撞死即停」。
  if (window.AFK_TOGGLES) AFK_TOGGLES.register({
    id: 'offlinenodeath', name: '離線掛機不會死亡', group: '遊戲玩法', parent: 'offline', def: true,
    desc: '離線結算與分頁在背景補跑期間，HP 歸零時不會倒下，直接回滿 HP 繼續掛；關掉＝照原本撞死即停'
  });
  var _noDeathN = 0;
  var _fastStepOn = false;   // ⚡ 快速段正在跑一步(fastStepGuarded 期間為 true)
  function noDeathOn() {var __pi=__P.e(3637);try{ return !window.AFK_TOGGLES || AFK_TOGGLES.enabled('offlinenodeath'); }finally{__P.x(__pi)}}
  function offlineNow() {var __pi=__P.e(3638);try{
    if (catchingUp) return true;
    try { if (typeof _ffAcc !== 'undefined' && _ffAcc && typeof document !== 'undefined' && document.hidden) return true; } catch (e) {}
    return false;
  }finally{__P.x(__pi)}}
  window.__afkOfflineNow = offlineNow;   // 給其他外掛判斷「離線補跑／背景補跑中」（afk-kurt-hunt）
  function installNoDeath() {var __pi=__P.e(3641);try{
    if (typeof window.killPlayer !== 'function' || window.killPlayer.__afkNoDeath) return;
    var _kp = window.killPlayer;
    window.killPlayer = function () {var __pi=__P.e(3639);try{
      // ⚡ 快速段的一步(見 runCatchup 的 fastStepGuarded):那段時間的 HP 軌跡不模擬,步驟結束會把隊伍 HP/MP 還原,
      //   步驟中途被「擊殺時扣血」的效果扣到 0 不算真的倒下(線上同一段時間會被喝水/治療補回來)。與「不會死亡」開關無關。
      if (_fastStepOn && typeof player !== 'undefined' && player && !player.dead) { player.hp = 1; return; }
      if (noDeathOn() && offlineNow() && typeof player !== 'undefined' && player && !player.dead) {
        player.hp = player.mhp || 1; _noDeathN++;
        return;
      }
      return _kp.apply(this, arguments);
    }finally{__P.x(__pi)}};
    window.killPlayer.__afkNoDeath = true;
    if (typeof window.tick === 'function' && !window.tick.__afkNoDeath) {
      var _t = window.tick;
      window.tick = function () {var __pi=__P.e(3640);try{
        var r = _t.apply(this, arguments);
        if (_noDeathN && !offlineNow()) { var n = _noDeathN; _noDeathN = 0; try { logSys('<span class="text-emerald-300">離線掛機期間倒下 ' + n + ' 次，每次都當場回滿 HP 繼續掛（外掛開關「離線掛機不會死亡」）。</span>'); } catch (e) {} }
        return r;
      }finally{__P.x(__pi)}};
      window.tick.__afkNoDeath = true;
    }
  }finally{__P.x(__pi)}}
  if (document.readyState === 'complete') setTimeout(installNoDeath, 0); else window.addEventListener('load', function () { setTimeout(installNoDeath, 0); });

  // ----- 可調參數 ---------------------------------------------------------
  // 離線收益上限(小時)。2026-10-27 玩家要求 24 → 48；2026-10-28 玩家要求改回 24。
  //   選角掛機資訊(afk-slotinfo)、離線紀錄(afk-history)、診斷檔(afk-diag)、手機登出提示(afk-mobile)都讀 window.__afk.capHours,改這裡就好。
  var CAP_HOURS        = 24;
  var CAP_MS           = CAP_HOURS * 3600 * 1000;
  var HEARTBEAT_MS     = 5 * 1000;              // 活著時多久蓋一次時間戳
  var BIG_BAG_HINT     = 800;                   // 🎒 背包超過幾件才在結算畫面提醒(低於此的差異玩家感覺不到,顯示只是雜訊)
  var CKPT_MS          = 5 * 1000;              // 💾 結算檢查點間隔(真實毫秒):每滿就把已結算收益 saveGame＋錨點推進到已結算時點;結算被中斷最多丟這麼久的量
  // ⚠ iOS 上「結算到一半變白畫面」= Safari 把整個分頁回收掉。檢查點是最可疑的記憶體來源:
  //   每次都把整份存檔明文寫進 localStorage,並再 postMessage 一份給壓縮 Worker(結構化複製=再一份),
  //   主執行緒還留著 _lzWorkerRaw 那份參照直到 Worker 回訊。存檔大(背包幾萬筆)時壓縮跟不上,
  //   多份數 MB 字串就會同時卡在記憶體;若 localStorage 配額被撐爆(iOS 每 origin 約 5MB),
  //   核心還會退回「主執行緒同步壓縮」——那是秒級的整頁凍結。
  //   對策:壓縮還沒消化完就跳過這一輪(背壓),但最多跳到 CKPT_MAX_MS 就一定補存一次。
  //   ⚠ 不把基本間隔拉長:檢查點正是「結算中被系統殺掉也不會整晚白算」的保命機制,
  //     在「已經會被殺」的裝置上拉長間隔等於每次被殺丟更多進度,只在真的有記憶體壓力時才退讓。
  var CKPT_MAX_MS      = 30 * 1000;             // 不論背壓多嚴重,超過這麼久一定補存一次(保命上限)
  // 壓縮 Worker 還有幾份存檔沒消化完(核心 js/00 的 _lzWorkerRaw;它可能被重新指派,每次重讀)
  function lzBacklog() {var __pi=__P.e(3642);try{
    try { var raw = window._lzWorkerRaw; return raw ? Object.keys(raw).length : 0; } catch (e) { return 0; }
  }finally{__P.x(__pi)}}
  var OVERLAY_MIN_TICK = 3000;                  // 補跑超過這麼多 tick 才顯示進度遮罩(約 5 分鐘)
  // 「每段最多跑這麼久就 await raf 讓出一次」＝畫面更新間隔(進度遮罩只在讓出時重繪、期間頁面凍結)。
  //   值小→讓出多、畫面順但等影格開銷大、結算慢;值大→相反。故依「要補跑的時間長短」動態取值:
  //   短離線(本來就快)用小值求順,長離線(才需要快)用大值求速度,中間線性漸變 → 兼顧順暢與速度。
  var SLICE_MIN_MS     = 28;                    // 短離線:接近一個影格(~16ms),畫面順
  var SLICE_MAX_MS     = 250;                   // 長離線:讓出少、結算快
  var SLICE_SHORT_TICK = 3000;                  // ≤5 分鐘(=遮罩門檻)以下一律用最小值(順)
  var SLICE_LONG_TICK  = 36000;                 // ≥1 小時一律用最大值(快);兩者之間線性內插
  // ⚠ 別為了「進度條看起來比較順」把手機的切片調小:2026-07-20 曾把手機上限改成 160ms,
  //   玩家立刻回報「離線結算變慢」——切片小=讓出次數多=多花的都是等影格的時間(250→160 約慢 5%),
  //   而換來的只是觀感。結算跑得快本身就是玩家最在意的事,維持單一上限。
  function sliceFor(totalTicks) {var __pi=__P.e(3643);try{
    if (totalTicks <= SLICE_SHORT_TICK) return SLICE_MIN_MS;
    if (totalTicks >= SLICE_LONG_TICK) return SLICE_MAX_MS;
    var f = (totalTicks - SLICE_SHORT_TICK) / (SLICE_LONG_TICK - SLICE_SHORT_TICK);
    return Math.round(SLICE_MIN_MS + f * (SLICE_MAX_MS - SLICE_MIN_MS));
  }finally{__P.x(__pi)}}
  // tick 數 → 友善時間字串(進度遮罩顯示「已結算 X / 共 Y」用)
  function fmtCatchupTime(ticks) {var __pi=__P.e(3644);try{
    var s = Math.round(ticks * TICK_MS / 1000);
    if (s < 60) return s + ' 秒';
    var m = Math.floor(s / 60);
    if (m < 60) return m + ' 分' + (s % 60 ? ' ' + (s % 60) + ' 秒' : '');
    var h = Math.floor(m / 60);
    return h + ' 小時' + (m % 60 ? ' ' + (m % 60) + ' 分' : '');
  }finally{__P.x(__pi)}}
  var TS_PREFIX        = 'afk_ts_';

  // ----- 自我檢查:核心掛點都在才啟用,否則安靜退出(遊戲照常運作) ----------
  if (typeof window.saveGame !== 'function' ||
      typeof window.loadGame !== 'function' ||
      typeof window.tick !== 'function' ||
      typeof window.settleDeadMobs !== 'function' ||
      typeof window.startGameTimers !== 'function') {
    console.warn('[AFK] 缺少核心函式掛點(saveGame/loadGame/tick/...),離線功能停用。');
    return;
  }
  try { void state; void player; void currentSlot; void TICK_MS; }
  catch (e) {
    console.warn('[AFK] 缺少核心全域(state/player/currentSlot/TICK_MS),離線功能停用。');
    return;
  }

  // ----- 小工具 -----------------------------------------------------------
  function validSlot() {var __pi=__P.e(3645);try{ var n = +currentSlot; return Number.isInteger(n) && n >= 1; }finally{__P.x(__pi)}}  // 「有沒有選到存檔位」即可,不綁格數:currentSlot 由原作設成真實格號,故無需追蹤上限(原作加格不必再改這)
  function tsKey()      { return TS_PREFIX + currentSlot; }
  function mapKey()     { return 'afk_map_' + currentSlot; }
  function prideKey()   { return 'afk_pride_' + currentSlot; }
  function oblKey()     { return 'afk_obl_' + currentSlot; }
  function readTs()     {var __pi=__P.e(3646);try{ try { return +localStorage.getItem(tsKey()) || 0; } catch (e) { return 0; } }finally{__P.x(__pi)}}
  function readMap()    {var __pi=__P.e(3647);try{ try { return localStorage.getItem(mapKey()) || ''; } catch (e) { return ''; } }finally{__P.x(__pi)}}
  // 攀登狀態:原作 saveGame 不存 state.prideClimb/...(且 loadGame 一律回村),所以由外掛自己記一份,
  //   登入後才能還原並回到那層續爬。樓層區間(pride_x_y)是選單地圖,走 afk_map 即可,不靠這份。
  function readPride()  {var __pi=__P.e(3648);try{ try { var s = localStorage.getItem(prideKey()); return s ? JSON.parse(s) : null; } catch (e) { return null; } }finally{__P.x(__pi)}}
  // 遺忘之島旅程:原作 saveGame 不存 state.oblivion(且 loadGame 一律回村),同攀登由外掛自己記一份,
  //   登入後還原並接回島上續掛。島/途中地圖(oblivion_island/oblivion_travel)非選單地圖,走 enterOblivionMap 進場(不能用 gotoMap)。
  function readObl()    {var __pi=__P.e(3649);try{ try { var s = localStorage.getItem(oblKey()); return s ? JSON.parse(s) : null; } catch (e) { return null; } }finally{__P.x(__pi)}}
  // 蓋時間戳(=現在),順手記下「即時所在地圖」(changeMap 不會存檔,光看存檔 blob 會誤判還在村莊)。
  // ⚠ 結算期間(catchingUp)一律跳過:錨點只能由檢查點以「已結算到的時間點」推進——
  //   否則心跳/存檔/落點 changeMap 把錨點蓋成「現在」,結算一被中斷整段離線時間就此蒸發(2026-07-10 修)。
  // ⚠ 背景跟不上（2026-11-05 玩家回報：同時開別的遊戲、分頁在背景放半小時，回來「離線掛機 0 分鐘」、整段沒掛到）：
  //   背景只靠 Worker 每秒跑一次主迴圈（每次最多算 80ms），一刻太慢就越欠越多，欠著的時候存檔也延後不寫。
  //   這時心跳若照樣把錨點蓋成「現在」，分頁被瀏覽器回收、重新載入後 → 讀到的是半小時前的存檔，離線時間卻只算到幾秒前
  //   → 整段時間蒸發。錨點改成「遊戲實際算到的時間」＝現在 − 還欠著的時間；欠超過 3 秒就不推進錨點
  //   （停在最後一次跟上的時間點，重新載入時由離線結算補回）。
  var LAG_HOLD_MS = 3000;
  function coreLagMs() {var __pi=__P.e(3650);try{
    try { var d = (typeof _tickDebt !== 'undefined') ? Number(_tickDebt) : 0; return d > 0 && isFinite(d) ? d : 0; } catch (e) { return 0; }
  }finally{__P.x(__pi)}}
  // 12-01 修（玩家回報「掛一早上，之後一直輪迴結算、換地圖回來又回到原地圖」）：
  //   手機前景長時間跟不上（欠 ≥3 秒）時，舊版連「存檔成功」那一刻也不推進錨點、連所在地圖都不記
  //   → 錨點與地圖一路停在早上 → 每次換角／重開都從早上重算一次、而且被放回早上的地圖。
  //   改成：① 存檔成功＝遊戲已算到「現在 − 欠的時間」而且已寫進存檔 → 一定推進錨點；
  //         ② 欠著的時候（心跳、換圖）錨點照舊不動，但所在地圖照樣記下來。
  function stamp(force) {var __pi=__P.e(3651);try{
    if (catchingUp) return;
    var lag = coreLagMs();
    if (lag >= LAG_HOLD_MS && force !== true) { stampMapOnly(); return; }
    stampCore(Date.now() - lag);
  }finally{__P.x(__pi)}}
  function stampMapOnly() {var __pi=__P.e(3652);try{
    try {
      if (!validSlot()) return;
      var gs = document.getElementById('game-screen');
      if (!gs || gs.classList.contains('hidden')) return;
      if (typeof mapState !== 'undefined' && mapState && mapState.current) localStorage.setItem(mapKey(), mapState.current);
    } catch (e) {}
  }finally{__P.x(__pi)}}
  window.__afkOfflineLagMs = coreLagMs;
  function stampCore(ts) {var __pi=__P.e(3653);try{
    try {
      if (!validSlot()) return;
      // 只在「真的進到遊戲畫面」時記錄。開始選單/創角/載入前 game-screen 是 hidden,此時
      // mapState 還是模組預設的 'training'、currentSlot 又預設 1 → 在這 stamp 會把「第一隻」的
      // afk_map 蓋成 training(且只波及 slot 1),害離線結算跑錯地圖。守在這裡根治。
      var gs = document.getElementById('game-screen');
      if (!gs || gs.classList.contains('hidden')) return;
      localStorage.setItem(tsKey(), ts);
      if (typeof mapState !== 'undefined' && mapState && mapState.current) localStorage.setItem(mapKey(), mapState.current);
      // 攀登中才記攀登狀態(在第幾樓/是否排名);非攀登就清掉,避免下次登入誤判
      if (typeof state !== 'undefined' && state && state.prideClimb) {
        localStorage.setItem(prideKey(), JSON.stringify({ climb: true, ranked: !!state.prideRanked, floor: state.prideFloor || 2, startMs: state.prideStartMs || 0 }));
      } else {
        localStorage.removeItem(prideKey());
      }
      // 🏝️ 遺忘之島旅程中才記旅程狀態(島/途中);非旅程就清掉,避免下次登入誤判
      if (typeof state !== 'undefined' && state && state.oblivion) {
        localStorage.setItem(oblKey(), JSON.stringify({ phase: state.oblivion }));
      } else {
        localStorage.removeItem(oblKey());
      }
    } catch (e) {}
  }finally{__P.x(__pi)}}
  function raf() {var __pi=__P.e(3656);try{
    return new Promise(function (resolve) {var __pi=__P.e(3655);try{
      var done = false;
      var fin = function () {var __pi=__P.e(3654);try{ if (!done) { done = true; resolve(); } }finally{__P.x(__pi)}};
      try { requestAnimationFrame(fin); } catch (e) { /* ignore */ }
      setTimeout(fin, 50); // 後援:分頁在背景時 rAF 可能不觸發
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}

  // ----- 背景節拍器(Worker)----------------------------------------------
  // 分頁切到背景時,瀏覽器把 rAF / setTimeout 嚴重降速(背景 setTimeout 最低約 1 秒)→ 補跑幾乎停住、
  // 切走就不算。用一個 Web Worker 當「不被降速的計時器」在背景催補跑繼續。只動「催下一段」這層,
  // 不碰戰鬥/存檔邏輯,結算結果與前景完全一致。
  //   - 前景(可見):仍走 rAF(順、快、與原本行為一致,零回歸)。
  //   - 背景(隱藏):走 Worker,且「算一段留一段空隙」(約 6 成工作週期=溫和),單分頁不吃滿一核、
  //     多隻角色多分頁同時背景跑也不會把 CPU 榨乾。
  //   - Worker 起不來(CSP / 本機 file://)→ 自動退回 setTimeout(最壞=跟以前一樣會被降速,不會更糟)。
  var _ticker = null, _tickerBad = false;
  function ticker() {var __pi=__P.e(3657);try{
    if (_ticker || _tickerBad) return _ticker;
    try {
      var src = 'onmessage=function(e){setTimeout(function(){postMessage(1)},(e.data&&e.data.gap)||0)}';
      _ticker = new Worker(URL.createObjectURL(new Blob([src], { type: 'application/javascript' })));
    } catch (e) { _tickerBad = true; _ticker = null; }
    return _ticker;
  }finally{__P.x(__pi)}}
  function killTicker() {var __pi=__P.e(3658);try{ try { if (_ticker) _ticker.terminate(); } catch (e) {} _ticker = null; }finally{__P.x(__pi)}}
  function workerGap(gap) {var __pi=__P.e(3662);try{
    return new Promise(function (resolve) {var __pi=__P.e(3661);try{
      var w = ticker(), done = false;
      var fin = function () {var __pi=__P.e(3659);try{ if (done) return; done = true; resolve(); }finally{__P.x(__pi)}};
      if (!w) { setTimeout(fin, gap); return; }   // Worker 不可用 → 退回 setTimeout
      var on = function () {var __pi=__P.e(3660);try{ try { w.removeEventListener('message', on); } catch (e) {} fin(); }finally{__P.x(__pi)}};
      w.addEventListener('message', on);
      setTimeout(fin, gap + 2000);                 // 保險:Worker 沒回(被凍/出錯)也不會卡死
      try { w.postMessage({ gap: gap }); } catch (e) { fin(); }
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}
  // 結算進行中時指向當下那一輪的檢查點函式(結束時清成 null)。切到背景 / 關掉 App 前先存一次:
  //   iOS 在背景會直接回收整個分頁(玩家看到的就是回來變白畫面),等下一次定時檢查點就來不及。
  var _ckptNow = null;
  function ckptOnLeave() {var __pi=__P.e(3663);try{ var f = _ckptNow; if (typeof f === 'function') f(); }finally{__P.x(__pi)}}
  try {
    document.addEventListener('visibilitychange', function () {var __pi=__P.e(3664);try{ if (document.visibilityState === 'hidden') ckptOnLeave(); }finally{__P.x(__pi)}});
    window.addEventListener('pagehide', ckptOnLeave);
  } catch (e) {}

  // 補跑每段之間的「讓出」:前景 rAF(順、快);背景 Worker 溫和節拍(續跑不卡、不榨乾 CPU)。
  function pace(sliceMs) {var __pi=__P.e(3665);try{
    var hidden = (typeof document !== 'undefined' && document.visibilityState === 'hidden');
    if (!hidden) return raf();
    var gap = Math.max(16, Math.round((sliceMs || 60) * 0.6));   // 背景空隙≈算一段的 0.6 倍 → 約 6 成工作週期(溫和)
    return workerGap(gap);
  }finally{__P.x(__pi)}}

  // ----- 進度遮罩 ---------------------------------------------------------
  var overlayEl = null, overlayBar = null, overlayTxt = null, overlayFill = null;
  // 「長按放棄剩餘收益」:_holdStart=按住起始時間(0=沒按住);_abortCatchup=放棄旗標(迴圈會跳出)。
  var HOLD_MS = 1500;           // 按住這麼久才放棄
  var HOLD_SLICE_MS = 30;       // 按住期間把結算切片縮小,讓「按滿 1.5 秒就立刻停」不延遲
  var _holdStart = 0, _abortCatchup = false;
  function showOverlay(totalTicks) {var __pi=__P.e(3668);try{
    if (overlayEl) return;
    _abortCatchup = false; _holdStart = 0;
    overlayEl = document.createElement('div');
    overlayEl.setAttribute('style', [
      'position:fixed', 'inset:0', 'z-index:99999',
      'background:rgba(2,6,23,0.92)', 'display:flex', 'flex-direction:column',
      'align-items:center', 'justify-content:center', 'gap:16px',
      'font-family:system-ui,sans-serif', 'color:#e2e8f0'
    ].join(';'));
    var title = document.createElement('div');
    title.textContent = '離線掛機結算中…';
    title.setAttribute('style', 'font-size:20px;font-weight:bold;color:#fcd34d');
    var barWrap = document.createElement('div');
    barWrap.setAttribute('style', 'width:min(70vw,420px);height:14px;background:#1e293b;border-radius:8px;overflow:hidden;border:1px solid #334155');
    overlayBar = document.createElement('div');
    overlayBar.setAttribute('style', 'height:100%;width:0%;background:linear-gradient(90deg,#22c55e,#86efac)');   // ⚠ 不要加 transition：補跑迴圈每 250ms 同步卡住主執行緒,寬度動畫跑不動會讓進度條看起來一直空著(踩過);直接瞬間套用寬度最準
    barWrap.appendChild(overlayBar);
    overlayTxt = document.createElement('div');
    overlayTxt.setAttribute('style', 'font-size:13px;color:#94a3b8');
    overlayTxt.textContent = '0%';
    overlayEl.appendChild(title);
    overlayEl.appendChild(barWrap);
    overlayEl.appendChild(overlayTxt);

    // 🎒 背包很大時才提醒:結算時間與背包件數成正比(掉落疊放、自動賣出規則都要逐件跑)。
    //   刻意「有大背包才顯示」——一般玩家看到只會變成沒意義的常駐雜訊。
    try {
      var _invN = (player && Array.isArray(player.inv)) ? player.inv.length : 0;
      if (_invN >= BIG_BAG_HINT) {
        var hint = document.createElement('div');
        hint.setAttribute('style', 'font-size:12.5px;color:#fbbf24;max-width:min(80vw,460px);text-align:center;line-height:1.6;margin-top:2px;');
        hint.textContent = '背包 ' + _invN.toLocaleString() + ' 件，件數越多結算越久；賣掉或存進倉庫可以加快。';
        overlayEl.appendChild(hint);
      }
    } catch (e) {}

    // 「長按放棄剩餘收益」按鈕 + 上方「放棄中」讀條。
    //   ⚠ 讀條用 transform:scaleX(走合成器/GPU 執行緒),不用 width transition——補跑會卡住主執行緒,
    //     width 動畫跑不動(空白條踩過);transform 不受主執行緒阻塞,按住時照樣順順填滿。
    var holdLabel = document.createElement('div');
    holdLabel.setAttribute('style', 'font-size:12px;color:#fca5a5;height:15px;opacity:0;transition:opacity .15s;margin-top:6px;');
    holdLabel.textContent = '放棄中…';
    var holdTrack = document.createElement('div');
    holdTrack.setAttribute('style', 'width:min(60vw,260px);height:6px;background:#3f1d1d;border-radius:4px;overflow:hidden;opacity:0;transition:opacity .15s;');
    overlayFill = document.createElement('div');
    overlayFill.setAttribute('style', 'height:100%;width:100%;background:#ef4444;transform-origin:left;transform:scaleX(0);');
    holdTrack.appendChild(overlayFill);
    var abandonBtn = document.createElement('button');
    abandonBtn.setAttribute('style', 'margin-top:4px;padding:10px 22px;font-size:14px;font-weight:bold;color:#fecaca;background:#7f1d1d;border:1px solid #b91c1c;border-radius:10px;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:none;');
    abandonBtn.textContent = '長按放棄剩餘收益';
    overlayEl.appendChild(holdLabel);
    overlayEl.appendChild(holdTrack);
    overlayEl.appendChild(abandonBtn);

    function startHold(e) {var __pi=__P.e(3666);try{
      if (e) e.preventDefault();
      if (_holdStart) return;
      _holdStart = performance.now();
      holdLabel.style.opacity = '1'; holdTrack.style.opacity = '1';
      overlayFill.style.transition = 'none'; overlayFill.style.transform = 'scaleX(0)';
      void overlayFill.offsetWidth;   // 強制重排,讓接下來的 transition 確實從 0 開始
      overlayFill.style.transition = 'transform ' + HOLD_MS + 'ms linear';
      overlayFill.style.transform = 'scaleX(1)';
    }finally{__P.x(__pi)}}
    function cancelHold() {var __pi=__P.e(3667);try{
      if (!_holdStart) return;
      _holdStart = 0;
      holdLabel.style.opacity = '0'; holdTrack.style.opacity = '0';
      overlayFill.style.transition = 'transform .12s ease-out'; overlayFill.style.transform = 'scaleX(0)';
    }finally{__P.x(__pi)}}
    abandonBtn.addEventListener('pointerdown', startHold);
    abandonBtn.addEventListener('pointerup', cancelHold);
    abandonBtn.addEventListener('pointerleave', cancelHold);
    abandonBtn.addEventListener('pointercancel', cancelHold);

    document.body.appendChild(overlayEl);
  }finally{__P.x(__pi)}}
  function updateOverlay(frac, done, total, realTotal) {var __pi=__P.e(3669);try{
    if (!overlayBar) return;
    var pct = Math.min(100, Math.round(frac * 100));
    overlayBar.style.width = pct + '%';
    // 12-01：比例結算時寫清楚「離線多久、模擬 10 分鐘、其餘照比例」，不再只寫「共 10 分」讓人以為只算 10 分鐘
    overlayTxt.textContent = (realTotal > total)
      ? pct + '%　離線 ' + fmtCatchupTime(realTotal) + '：先模擬 ' + fmtCatchupTime(total) + '，其餘照比例入帳（已模擬 ' + fmtCatchupTime(done) + '）'
      : pct + '%　已結算 ' + fmtCatchupTime(done) + ' / 共 ' + fmtCatchupTime(total);
  }finally{__P.x(__pi)}}
  function removeOverlay() {var __pi=__P.e(3670);try{
    if (overlayEl && overlayEl.parentNode) overlayEl.parentNode.removeChild(overlayEl);
    overlayEl = overlayBar = overlayTxt = overlayFill = null;
    _holdStart = 0;   // _abortCatchup 留給摘要判斷,下次 showOverlay 才重置
  }finally{__P.x(__pi)}}

  // ----- 收益快照 / 摘要 --------------------------------------------------
  function snapshot() {var __pi=__P.e(3672);try{
    var inv = {};
    try { (player.inv || []).forEach(function (i) {var __pi=__P.e(3671);try{ if (i && i.id) inv[i.id] = (inv[i.id] || 0) + (i.cnt || 1); }finally{__P.x(__pi)}}); } catch (e) {}
    return { gold: player.gold || 0, exp: player.exp || 0, lv: player.lv || 0, inv: inv };
  }finally{__P.x(__pi)}}
  function fmt(n) {var __pi=__P.e(3673);try{ try { return (n || 0).toLocaleString(); } catch (e) { return '' + n; } }finally{__P.x(__pi)}}
  // 道具名顏色 class:直接借原作 getItemColor(遺物海藍/傳說琥珀金/席琳套裝/祝福金/詛咒紅/基底色),
  //   與作者補跑摘要(js/03 _ffFinishCatchup)同一套判斷——不自己重刻品階規則,上游改配色就跟著變。
  //   摘要以 id 彙總(不分強化值/詞綴),故與作者一樣傳 en:0;查不到物品就退回無色。
  function itemColorClass(id) {var __pi=__P.e(3674);try{
    try { if (typeof getItemColor === 'function' && typeof DB !== 'undefined' && DB.items && DB.items[id]) return getItemColor({ id: id, en: 0 }) || ''; } catch (e) {}
    return '';
  }finally{__P.x(__pi)}}
  function itemHTML(it) {var __pi=__P.e(3675);try{
    var cls = itemColorClass(it.id);
    return cls ? ('<span class="' + cls + ' font-bold">' + it.n + '×' + it.d + '</span>') : (it.n + '×' + it.d);
  }finally{__P.x(__pi)}}
  // 道具串外層要包 sys-item-gain:css/style.css 對 `#sys-log .sys-item-gain *` 把一般道具壓成米色、
  //   只讓傳說(橘)與遺物(藍)發光。少了這層就變成每件各自的基底色,與作者補跑摘要看起來是兩套。
  function itemsHTML(items) {var __pi=__P.e(3676);try{
    return '<span class="sys-item-gain">' + items.map(itemHTML).join('、') + '</span>';
  }finally{__P.x(__pi)}}
  // 軍王之室:背包現有「軍王的鑰匙」總數(供離線摘要算消耗了幾把)
  function countKingKeys() {var __pi=__P.e(3678);try{
    try { return (player.inv || []).reduce(function (s, i) {var __pi=__P.e(3677);try{ return s + ((i && i.id === 'item_king_key') ? (i.cnt || 1) : 0); }finally{__P.x(__pi)}}, 0); }
    catch (e) { return 0; }
  }finally{__P.x(__pi)}}

  // ----- 📜 離線掛機歷史紀錄(只寫自己的 afk_hist_<slot>,絕不呼叫 saveGame、不碰原作者存檔) ----
  var HIST_PREFIX = 'afk_hist_';
  var HIST_MAX    = 5;                          // 每個角色最多保留最近幾筆(同一個 key 一個陣列)
  function histKey() { return HIST_PREFIX + currentSlot; }
  // 📝 快轉狀態代碼 → 給玩家看的中文。紀錄裡只存代碼,顯示端(離線掛機紀錄／診斷檔)才轉字——
  //   舊紀錄沒有這欄、或代碼是新版才有的,一律回空字串不顯示,不會露出生代碼。
  var FAST_WHY_TEXT = {
    scaled:         '快速結算：先實際打 10 分鐘，其餘時間照這 10 分鐘的收益推算；遺物等稀有掉落依這張地圖平常的掉落率另外擲骰',
    cache:          '快轉：沿用上次量到的統計，連取樣都免了',
    sampled:        '快轉：取樣通過後啟用',
    sampling:       '完整模擬：取樣還沒通過就結算完了',
    'few-kills':    '完整模擬：取樣期間殺不到 8 隻，樣本不可信',
    'hp-low':       '完整模擬：取樣期間血量掉太低，為了保住「撞死即停」不快轉',
    climb:          '完整模擬：攀登不適用快轉',
    king:           '完整模擬：軍王之室不適用快轉',
    'obl-travel':   '完整模擬：遺忘之島途中不適用快轉',
    short:          '完整模擬：離線太短，本來就不需要快轉',
    'short-remain': '完整模擬：取樣後剩餘時間太短，不值得切',
    levelup:        '重新取樣：離線期間升級，戰力變了要重量殺速',
    dry:            '重新取樣：消耗品用完又補不到貨，戰局質變',
    'king-left':    '快轉收尾：鑰匙用完被傳回村莊',
    'hunt-orders':  '依隊長狩獵設定逐拍結算',
    'twisted-fee':  '金幣不足，扭亂時空的狩獵已結束，已回到席琳神殿',
    'hunt-home':    '隊長啟動保護，全隊已回村',
    error:          '完整模擬：快轉途中發生異常，安全起見退回',
    debug:          '完整模擬：除錯強制'
  };
  function fastWhyText(code) { return FAST_WHY_TEXT[code] || ''; }
  // 背包前後差 → [{n,cnt,c}](c=品階顏色 class,同摘要走 itemColorClass);依數量多→少排序(顯示用)
  function invDeltaList(before, after) {var __pi=__P.e(3679);try{
    var ids = {}, out = [];
    for (var k in before.inv) ids[k] = 1;
    for (var k2 in after.inv) ids[k2] = 1;
    for (var id in ids) {
      var d = (after.inv[id] || 0) - (before.inv[id] || 0);
      if (d > 0) {
        var dd = (typeof DB !== 'undefined' && DB.items && DB.items[id]) ? DB.items[id] : null;
        out.push({ id: id, n: dd ? dd.n : id, cnt: d, c: itemColorClass(id) });
      }
    }
    out.sort(function (a, b) { return b.cnt - a.cnt; });
    return out;
  }finally{__P.x(__pi)}}
  // ⚠ 唯一寫入點:把一筆紀錄寫進 afk_hist_<slot> 陣列、截到上限。純 localStorage.setItem,不動玩家存檔、不 saveGame。
  //   同 closeTs 覆寫(upsert):檢查點期間反覆更新「進行中」的同一筆、結算完成時覆寫成最終版,
  //   同一段離線不會拆成多筆、中斷也不會漏記。
  function recordHistory(rec) {var __pi=__P.e(3680);try{
    try {
      if (!validSlot()) return;
      var arr = [];
      try { var raw = localStorage.getItem(histKey()); if (raw) arr = JSON.parse(raw) || []; } catch (e) { arr = []; }
      if (!Array.isArray(arr)) arr = [];
      var hit = -1;
      for (var j = 0; j < arr.length; j++) { if (arr[j] && arr[j].closeTs === rec.closeTs) { hit = j; break; } }
      if (hit >= 0) arr[hit] = rec; else arr.unshift(rec);
      if (arr.length > HIST_MAX) arr = arr.slice(0, HIST_MAX);
      localStorage.setItem(histKey(), JSON.stringify(arr));
    } catch (e) { console.warn('[AFK] recordHistory error:', e); }
  }finally{__P.x(__pi)}}
  // 地圖 id → 顯示名稱(查原作者的 MAP_CATEGORIES);查不到就回 id 本身
  // 地圖 id → 中文名：統一委派 afk-extradata 共用解析(離線收益摘要 + 選角掛機地點 afk-slotinfo 委派此函式都走這份)。
  //   本檔(核心)比外掛 afk-extradata 早載入,但本函式在「執行期」才被呼叫,屆時 AFK_EXTRA 已就緒;缺了則退回 id。
  function mapName(id) {var __pi=__P.e(3681);try{ try { return (window.AFK_EXTRA && AFK_EXTRA.mapName) ? AFK_EXTRA.mapName(id) : (id || '?'); } catch (e) { return id || '?'; } }finally{__P.x(__pi)}}
  // 略過離線結算時,在系統日誌講一句白話原因(先前只寫 console,玩家只看到「載入很快、什麼都沒有」,無從判斷;2026-07-10 加)
  function skipNote(msg) {var __pi=__P.e(3682);try{
    try { if (typeof logSys === 'function') logSys('<span class="text-slate-400">🌙 ' + msg + '</span>'); } catch (e) {}
  }finally{__P.x(__pi)}}
  // 累積總經驗(等級已過的各級需求總和 + 目前這級經驗)。player.exp 是「當級經驗」升級會歸零,
  // 直接相減在升級時會變負;改用累積值相減才正確(getExpReq=每級所需經驗,核心遊戲全域函式)。
  function expTotal(lv, exp) {var __pi=__P.e(3683);try{
    var t = exp || 0;
    if (typeof getExpReq === 'function') {
      for (var i = 1; i < (lv || 1); i++) { var r = getExpReq(i); if (!isFinite(r)) break; t += r; }
    }
    return t;
  }finally{__P.x(__pi)}}
  // 攀登:把某一樓的 before→after 快照差,整理成 { floor, exp, gold, lv, items } 一行用
  function climbSegDelta(floor, b, a) {var __pi=__P.e(3684);try{
    var exp = expTotal(a.lv, a.exp) - expTotal(b.lv, b.exp); if (exp < 0) exp = 0;
    var items = [], ids = {};
    for (var k in b.inv) ids[k] = 1; for (var k2 in a.inv) ids[k2] = 1;
    for (var id in ids) { var d = (a.inv[id] || 0) - (b.inv[id] || 0); if (d > 0) items.push({ id: id, n: (typeof DB !== 'undefined' && DB.items && DB.items[id]) ? DB.items[id].n : id, d: d }); }
    items.sort(function (x, y) { return y.d - x.d; });
    return { floor: floor, exp: exp, gold: (a.gold || 0) - (b.gold || 0), lv: (a.lv || 0) - (b.lv || 0), items: items };
  }finally{__P.x(__pi)}}
  // 攀登專屬的離線摘要:逐層列出收益(一層一行),樓層用中文。沒有任何收益的樓層省略不列。
  function summarizeClimb(segs, doneTicks, died, totalTicks) {var __pi=__P.e(3687);try{
    var mins = Math.round(doneTicks * TICK_MS / 60000);
    var timeStr = mins < 60 ? (mins + ' 分鐘') : (Math.floor(mins / 60) + ' 小時' + (mins % 60 ? ' ' + (mins % 60) + ' 分鐘' : ''));
    var reached = segs.length ? segs[segs.length - 1].floor : (segs[0] ? segs[0].floor : 0);
    var fromFloor = segs.length ? segs[0].floor : 0;
    var head = `<span class="text-sky-300 font-bold">🌙 離線攀登傲慢之塔 ${timeStr}</span>（${fromFloor} 樓 → ${reached} 樓）：`;
    try { logSys(head); } catch (e) { console.log('[AFK]', head.replace(/<[^>]+>/g, '')); }
    var shown = 0;
    segs.forEach(function (s) {var __pi=__P.e(3685);try{
      var parts = [];
      if (s.gold > 0) parts.push(`<span class="text-yellow-400 font-bold">${fmt(s.gold)} 金幣</span>`);
      if (s.lv   > 0) parts.push(`<span class="text-green-400 font-bold">升 ${s.lv} 級</span>`);
      if (s.exp  > 0) parts.push(`<span class="text-purple-400 font-bold">${fmt(s.exp)} 經驗</span>`);
      if (s.items.length) parts.push(itemsHTML(s.items));
      if (!parts.length) return;   // 該樓沒收益就省略
      shown++;
      var ln = `<span class="text-rose-200">傲慢之塔 ${s.floor} 樓</span>：` + parts.join('、') + '。';
      try { logSys(ln); } catch (e) { console.log('[AFK]', ln.replace(/<[^>]+>/g, '')); }
    }finally{__P.x(__pi)}});
    if (!shown) { try { logSys('（本次攀登無明顯收益）'); } catch (e) {} }
    var _cExp = 0, _cGold = 0;
    segs.forEach(function (s) {var __pi=__P.e(3686);try{ _cExp += s.exp || 0; _cGold += s.gold || 0; }finally{__P.x(__pi)}});
    try { effLines(_cExp, _cGold, doneTicks, totalTicks, died); } catch (e) {}
    if (died) { try { logSys('<span class="text-red-500 font-bold">離線攀登中陣亡，已結算至死亡前並送回村莊。</span>'); } catch (e) {} }
  }finally{__P.x(__pi)}}
  // 📊 效率行(對齊遊戲「本圖效率統計」的 經驗/10分、金幣/10分),一般圖與攀登摘要共用:
  //   - 存活:分母＝實際結算時間 doneTicks(已扣掉長按放棄的部分;離線超過上限時就是上限)。
  //   - 陣亡:撞死即停 → doneTicks 只到死亡那一刻。此時拆兩行讓玩家對照——
  //       「每 10 分鐘」＝整段離線(可結算的時間,= totalTicks)平均,死後倒地的時間也算進去;
  //       「死亡前效率」＝只算倒下前真的在打的那段,才是這張圖的真實速度。
  //   回傳數字給 window.__afk.last.eff(測試/除錯看),不影響顯示。
  function effLines(dExp, dGold, doneTicks, totalTicks, died) {var __pi=__P.e(3688);try{
    var doneMin = doneTicks * TICK_MS / 60000;
    var wholeTicks = (died && totalTicks > doneTicks) ? totalTicks : doneTicks;
    var wholeMin = wholeTicks * TICK_MS / 60000;
    if (!(doneMin > 0) || !(dExp > 0 || dGold > 0)) return null;   // 沒結算到時間或沒有收益(摘要那行會寫「無明顯收益」)→ 不印,避免 0/0 與「只剩花掉的錢」這種雜訊
    var per10 = function (v, m) { return Math.floor(v / m * 10); };
    var out = { exp10: per10(dExp, wholeMin), gold10: per10(dGold, wholeMin), wholeMin: wholeMin };
    var note = (wholeTicks > doneTicks) ? `（整段離線 ${hhmm(wholeTicks)} 平均）` : '';
    var ln = `<span class="text-amber-300">📊 每 10 分鐘：經驗 ${fmt(out.exp10)}、金幣 ${fmt(out.gold10)}${note}</span>`;
    try { logSys(ln); } catch (e) { console.log('[AFK]', ln.replace(/<[^>]+>/g, '')); }
    if (died) {
      out.preExp10 = per10(dExp, doneMin); out.preGold10 = per10(dGold, doneMin); out.preMin = doneMin;
      var ln2 = `<span class="text-rose-300">💀 死亡前效率：每 10 分鐘 經驗 ${fmt(out.preExp10)}、金幣 ${fmt(out.preGold10)}（實際掛了 ${hhmm(doneTicks)} 後倒下）</span>`;
      try { logSys(ln2); } catch (e) { console.log('[AFK]', ln2.replace(/<[^>]+>/g, '')); }
    }
    return out;
  }finally{__P.x(__pi)}}
  // tick 數 → 「hh:mm」(效率行用;不足 1 分鐘以 1 分鐘計,免得出現「掛了 00:00 後倒下」)
  function hhmm(ticks) {var __pi=__P.e(3689);try{
    var m = Math.max(1, Math.round(ticks * TICK_MS / 60000));
    var h = Math.floor(m / 60); m = m % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }finally{__P.x(__pi)}}
  function summarize(before, after, doneTicks, died, huntMap, kingInfo, totalTicks) {var __pi=__P.e(3690);try{
    var mins = Math.round(doneTicks * TICK_MS / 60000);
    var dGold = (after.gold || 0) - (before.gold || 0);
    var dExp  = expTotal(after.lv, after.exp) - expTotal(before.lv, before.exp);
    if (dExp < 0) dExp = 0;   // 保險:經驗只增不減,理論上不會 < 0
    var dLv   = (after.lv   || 0) - (before.lv   || 0);
    var items = [];
    var ids = {};
    for (var k in before.inv) ids[k] = 1;
    for (var k2 in after.inv) ids[k2] = 1;
    for (var id in ids) {
      var delta = (after.inv[id] || 0) - (before.inv[id] || 0);
      if (delta > 0) {
        var nm = (typeof DB !== 'undefined' && DB.items && DB.items[id]) ? DB.items[id].n : id;
        items.push({ id: id, n: nm, d: delta });
      }
    }
    items.sort(function (a, b) { return b.d - a.d; });
    var itemStr = items.length ? itemsHTML(items) : '';

    window.__afk.last = { mins: mins, gold: dGold, exp: dExp, lv: dLv, died: !!died, ticks: doneTicks, items: items.length };

    var timeStr = mins < 60 ? (mins + ' 分鐘')
                : (Math.floor(mins / 60) + ' 小時' + (mins % 60 ? ' ' + (mins % 60) + ' 分鐘' : ''));   // ≥60 分進位成「X 小時 Y 分鐘」
    var line = `<span class="text-sky-300 font-bold">🌙 離線掛機 ${timeStr}</span>（在 <b>${mapName(huntMap)}</b>），獲得：`;
    var parts = [];
    if (dGold > 0) parts.push(`<span class="text-yellow-400 font-bold">${fmt(dGold)} 金幣</span>`);
    if (dLv   > 0) parts.push(`<span class="text-green-400 font-bold">升 ${dLv} 級</span>`);
    if (dExp  > 0) parts.push(`<span class="text-purple-400 font-bold">${fmt(dExp)} 經驗</span>`);
    if (itemStr)   parts.push(itemStr);
    line += parts.length ? parts.join('、') : '（無明顯收益）';
    line += '。';
    try { logSys(line); } catch (e) { console.log('[AFK]', line.replace(/<[^>]+>/g, '')); }
    // ⚔ 鑰匙房(軍王之室／祭壇):附帶「擊敗輪數 / 消耗鑰匙」;若因鑰匙用完被傳回村,多一行提示。
    //   房型與鑰匙名走核心 kingRoomLabel/kingRoomKeyName 通用文案(祭壇不是軍王之室、鑰匙也各異)。
    var _krLabel = (typeof kingRoomLabel === 'function') ? kingRoomLabel(huntMap) : '軍王之室';
    var _krKey = (typeof kingRoomKeyName === 'function') ? kingRoomKeyName(huntMap) : '軍王的鑰匙';
    if (kingInfo && kingInfo.kills > 0) {
      var kl = `<span class="text-amber-300">⚔ ${_krLabel}：本次擊敗頭目 <b>${kingInfo.kills}</b> 輪`
        + (kingInfo.keysUsed > 0 ? `，消耗 <b>${kingInfo.keysUsed}</b> 把${_krKey}` : ``) + `。</span>`;
      try { logSys(kl); } catch (e) { console.log('[AFK]', kl.replace(/<[^>]+>/g, '')); }
    }
    if (kingInfo && kingInfo.depleted) {
      try { logSys(`<span class="text-amber-300 font-bold">🔑 ${_krKey}已用完，已自動傳回村莊。</span>`); }
      catch (e) { console.log('[AFK] ' + _krKey + '已用完，已自動傳回村莊。'); }
    }
    // 🏴 擋掉的血盟團戰:不講的話玩家只會發現「離線好像都沒遇到團戰」卻不知道為什麼,那是靜默的行為變更。
    //   只有真的擋到才顯示(沒擋到不印),不會變成常駐雜訊;順便告訴他開關在哪、開了要付什麼代價。
    //   ⚠ 刻意**不報次數**:我們是在原作擲骰之前就攔下來,沒有模擬「已經在打的期間不會再開新的」,
    //     算出來的次數會高估好幾倍(實測開關打開時實際開 44 場,同條件我們的估法會算成兩百多)。
    //     寧可不給數字,也不要給一個看起來精確但錯的數字。
    if (_gbBlocked > 0) {
      var gb = '<span class="text-slate-400">🏴 離線期間略過了血盟團戰（設定 →「掛機期間遭遇玩家對戰」可開啟，但結算時間會明顯變長）。</span>';
      try { logSys(gb); } catch (e) { console.log('[AFK] 離線期間略過了血盟團戰。'); }
    }
    window.__afk.last.eff = effLines(dExp, dGold, doneTicks, totalTicks, died);
    if (died) {
      try { logSys('<span class="text-red-500 font-bold">離線期間角色陣亡，進度已結算至死亡前。</span>'); }
      catch (e) { console.log('[AFK] 離線期間陣亡，結算至死亡前。'); }
    }
  }finally{__P.x(__pi)}}

  // 切換地圖(關閉 ff 下的 log,switchMap 內部 logSys 會被靜音)
  function gotoMap(mapKey) {var __pi=__P.e(3691);try{
    try {
      if (typeof setMapSelectors === 'function') setMapSelectors(mapKey);
      var sel = document.getElementById('map-select');
      if (sel) {
        // 🏛️ 通用支援「非選單地圖」(隱藏狩獵區域等只在 DB.maps、不在地圖選單的房間圖):選單沒有就臨時補一個 option,
        //    changeMap(true) 才讀得到值進得去(等同 enterHiddenArea 的通用化)。免為每張新隱藏圖各寫特例。
        //    註:真正「有旅程進度」的攀登/遺忘之島仍走各自的 enterPrideFloor/enterOblivionMap(要還原狀態),不適用此通用路。
        if (!Array.prototype.some.call(sel.options, function (o) { return o.value === mapKey; })) {
          var o = document.createElement('option'); o.value = mapKey;
          o.textContent = (typeof mapName === 'function' ? mapName(mapKey) : mapKey);
          sel.appendChild(o);
        }
        sel.value = mapKey;
      }
      if (typeof changeMap === 'function') changeMap(true);
    } catch (e) { console.warn('[AFK] gotoMap(' + mapKey + ') 失敗:', e); }
  }finally{__P.x(__pi)}}
  function homeTown() {var __pi=__P.e(3692);try{
    // 🏘️ v3.0.94 對齊線上回村：優先「上一個待過的安全區」getLastTown(內含地圖有效性/城堡24h時效檢查,無紀錄自退回家鄉);缺函式(向後相容)才退 getHomeTown
    try {
      if (typeof getLastTown === 'function') return getLastTown();
      return (typeof getHomeTown === 'function') ? getHomeTown() : 'town_silver_knight';
    }
    catch (e) { return 'town_silver_knight'; }
  }finally{__P.x(__pi)}}

  // ----- 離線補跑(時間切片) ----------------------------------------------
  var catchingUp = false;
  var _gbBlocked = 0;      // 🏴 本次結算擋掉幾次 NPC 血盟群戰(供結算摘要提示玩家)
  var _gbPossible = false; // 本次結算的玩家是否真的處於「會被開團」的處境(每次結算只判一次,見 runCatchup)
  var _settleSeq = 0;   // 本次頁面開啟後跑過幾次結算(連續切角色會累積,用來檢驗「越後面越慢」)
  var killTally = null;   // 📜 非 null 時(只在補跑中)累計各怪擊殺數 {怪名:次數};線上遊玩為 null → killMob 的計數判斷零開銷
  var gainTally = null;   // ⚡ 非 null 時(只在補跑中)累計各物品獲得數 {物品id:數量};供快速結算把「淨變化」還原成「真實消耗」(消耗=期初+獲得−期末)
  var _forceNoFast = false;   // 🧪 debug:forceCatchup(mins, true) 可強制全模擬(A/B 比對快速結算保真度用)
  // ⚡ 結算期間擋「核心逐殺觸發的 saveGame」(killMob 每殺一隻頭目就存檔一次,無 ff 守衛;
  //   大存檔的 JSON.stringify+壓縮是結算的大宗成本——頭目密集圖 24h 可達數百次)。
  //   檢查點與結算尾自己要存時暫時放行(見 doCheckpoint);錨點不動,被擋掉的段落中斷了也只是重算,不丟收益。
  var _saveSquelch = false;
  // ⏱ 結算分段計時:只在結算期間掛上(runCatchup 開頭裝、finally 拆),平時完全不存在 → 線上零開銷。
  //   為什麼要有:玩家回報「同一台裝置、同一張圖,兩隻角色差幾十倍」時,舊欄位(總耗時＋事件數)分不出
  //   時間花在哪——「平均 ms/事件」的分母只是快轉呼叫次數,一個事件可能殺 1 隻也可能殺 20 隻,兩隻角色
  //   的數字根本不同單位,拿來相比會把人帶去錯的方向(2026-07-31 查過一輪才發現)。
  //   包這幾支就能把 擊殺全鏈(掉落/經驗/收集冊)、出怪、血盟讀取、存檔、localStorage 分開計。
  //   量測成本:每殺約 8 次 performance.now(),佔比 <1%,而且只在結算期間付。
  function perfSegInstall() {var __pi=__P.e(3699);try{
    var seg = { kill: 0, spawn: 0, clan: 0, save: 0, lsGet: 0, lsSet: 0, lsGetKB: 0 }, undo = [];
    function wrap(name, key) {var __pi=__P.e(3694);try{
      var f = window[name];
      if (typeof f !== 'function') return;
      window[name] = function () {var __pi=__P.e(3693);try{ var t = performance.now(); try { return f.apply(this, arguments); } finally { seg[key] += performance.now() - t; } }finally{__P.x(__pi)}};
      undo.push(function () { window[name] = f; });
    }finally{__P.x(__pi)}}
    wrap('killMob', 'kill'); wrap('spawnMob', 'spawn'); wrap('_clanReadState', 'clan'); wrap('saveGame', 'save');
    try {
      var proto = Object.getPrototypeOf(localStorage) || Storage.prototype;
      var g = proto.getItem, s = proto.setItem;
      proto.getItem = function (k) {var __pi=__P.e(3695);try{ var v = g.call(this, k); seg.lsGet++; seg.lsGetKB += (v ? v.length : 0) / 1024; return v; }finally{__P.x(__pi)}};
      proto.setItem = function (k, v) {var __pi=__P.e(3696);try{ seg.lsSet++; return s.call(this, k, v); }finally{__P.x(__pi)}};
      undo.push(function () {var __pi=__P.e(3697);try{ proto.getItem = g; proto.setItem = s; }finally{__P.x(__pi)}});
    } catch (e) {}
    seg.done = function () {var __pi=__P.e(3698);try{ undo.forEach(function (f) { try { f(); } catch (e) {} }); undo = []; }finally{__P.x(__pi)}};
    return seg;
  }finally{__P.x(__pi)}}
  // ═══ ⏩ 離線比例結算（玩家 2026-12-01 選 A）═══════════════════════════════
  //   離線超過 10 分鐘：前 10 分鐘照常逐拍真實模擬，剩下的時間依這 10 分鐘的實際收益「照比例」入帳——
  //   經驗（隊長、傭兵、寵物、成長經驗）、金幣、掉落物、消耗品用量都照比例；擊殺紀錄也照比例。
  //   10 分鐘內撞死、中途放棄、隊長命令回村 → 不放大，只算真的跑完的那段。
  //   攀登、軍王之室、遺忘之島、扭亂時空有「推進／收費」的流程，照舊整段模擬。
  var SCALE_ON = true;   // 12-02 重新開啟（Ping）：稀有掉落改用「掉落率紀錄」推算，見 scaleItemCount
  // ── 🎲 掉落率紀錄（12-02）：平常打怪（線上＋補跑）每殺一隻，記下這隻當場掉了哪些東西，按「地圖＋是否在次元裂縫」分開累計。
  //   比例結算時，10 分鐘樣本裡掉得少的東西（遺物、龍鑽這類）改用這份長期紀錄的「每殺一隻掉幾個」×推算的殺怪數，
  //   再照機率擲骰（不是 10 分鐘掉 0 就 0、掉 1 就 ×48）。掉得多的東西（金幣以外的一般材料）照樣本比例。
  // 12-02 Ping：用掉落率推算的稀有物品打 7 折（實測整段快轉對照偏多 30～60%，部分是結算後才會被圖鑑收走的東西）；遺物不打折
  var SCALE_RARE_MULT = 0.7;
  var DRATE_PREFIX = 'afk_drate_', DRATE_MAX_K = 300000, DRATE_SAMPLE_OK = 30;
  var _scaling = false, _gainDepth = 0;
  var _drate = null, _drateSlot = null, _drateDirty = false, _killDepth = 0;
  function drateKey() {var __pi=__P.e(3700);try{ var m = (typeof mapState !== 'undefined' && mapState && mapState.current) || ''; var r = false; try { r = !!(window.__afkDimRiftOn && window.__afkDimRiftOn()); } catch (e) {} return m + (r ? '#r' : ''); }finally{__P.x(__pi)}}
  function drateLoad() {var __pi=__P.e(3701);try{
    if (_drate && _drateSlot === currentSlot) return _drate;
    drateSave(); _drateSlot = currentSlot; _drate = {};
    try { var t = localStorage.getItem(DRATE_PREFIX + currentSlot); if (t) _drate = JSON.parse(t) || {}; } catch (e) { _drate = {}; }
    return _drate;
  }finally{__P.x(__pi)}}
  function drateSave() {var __pi=__P.e(3702);try{ if (!_drateDirty || !_drate || _drateSlot == null) return; _drateDirty = false; try { localStorage.setItem(DRATE_PREFIX + _drateSlot, JSON.stringify(_drate)); } catch (e) {} }finally{__P.x(__pi)}}
  function drateBucket() {var __pi=__P.e(3703);try{
    if (!validSlot()) return null;
    var d = drateLoad(), k = drateKey(); if (!k || k.indexOf('town_') === 0) return null;
    var b = d[k]; if (!b) b = d[k] = { k: 0, i: {} };
    if (b.k >= DRATE_MAX_K) { b.k = Math.floor(b.k / 2); for (var id in b.i) { b.i[id] = b.i[id] / 2; if (b.i[id] < 0.01) delete b.i[id]; } }
    return b;
  }finally{__P.x(__pi)}}
  function drateKill() {var __pi=__P.e(3704);try{ var b = drateBucket(); if (b) { b.k++; _drateDirty = true; } }finally{__P.x(__pi)}}
  function drateGain(id, cnt) {var __pi=__P.e(3705);try{ if (id === 'afk_blood_dia' || !(cnt > 0)) return; var b = drateBucket(); if (b) { b.i[id] = (b.i[id] || 0) + cnt; _drateDirty = true; } }finally{__P.x(__pi)}}
  function poisson(l) {var __pi=__P.e(3706);try{ if (l <= 0) return 0; if (l > 30) return scaleRound(l); var L = Math.exp(-l), k = 0, p = 1; do { k++; p *= Math.random(); } while (p > L); return k - 1; }finally{__P.x(__pi)}}
  setInterval(drateSave, 60000);
  window.addEventListener('pagehide', drateSave);
  var SCALE_REAL_TICKS = Math.round(10 * 60 * 1000 / TICK_MS);
  function scaleExpTot(lv, exp) {var __pi=__P.e(3707);try{ var t = exp || 0; for (var i = 1; i < (lv || 1); i++) { var r = getExpReq(i); if (!isFinite(r)) break; t += r; } return t; }finally{__P.x(__pi)}}
  function scaleAllies() {var __pi=__P.e(3708);try{ try { return (window.GiranPartyView && GiranPartyView.combatAllies && GiranPartyView.combatAllies()) || []; } catch (e) { return []; } }finally{__P.x(__pi)}}
  function scaleBegin() {var __pi=__P.e(3712);try{
    var sc = { pet: 0, growth: 0, allies: [], undo: [] };
    scaleAllies().forEach(function (a) {var __pi=__P.e(3709);try{ if (a) sc.allies.push({ a: a, t: scaleExpTot(a.lv, a.exp) }); }finally{__P.x(__pi)}});
    if (typeof window.petsGainExp === 'function') {
      var pg = window.petsGainExp; window.petsGainExp = function (n) {var __pi=__P.e(3710);try{ if (n > 0) sc.pet += n; return pg.apply(this, arguments); }finally{__P.x(__pi)}};
      sc.undo.push(function () { window.petsGainExp = pg; });
    }
    if (window.LineageGrowth && typeof LineageGrowth.gainXP === 'function') {
      var LG = window.LineageGrowth, gx = LG.gainXP; LG.gainXP = function (n) {var __pi=__P.e(3711);try{ if (n > 0) sc.growth += n; return gx.apply(this, arguments); }finally{__P.x(__pi)}};
      sc.undo.push(function () { LG.gainXP = gx; });
    }
    return sc;
  }finally{__P.x(__pi)}}
  // 推算出來的東西是一次補進背包的，自動賣出規則的「等待秒數」還沒過 → 收尾那次自動賣出會漏掉它們（整段快轉時這些早就照規則賣掉換成金幣）。
  //   這裡先套一次規則，把已標成廢品的時間往前調，讓收尾的自動賣出照規則賣掉。玩家關掉自動賣出就不動。
  function scaleSellReady() {var __pi=__P.e(3713);try{
    try {
      if (!player || player.autoSellOn === false || typeof applyAutoSellRules !== 'function') return;
      applyAutoSellRules();
      (player.inv || []).forEach(function (i) { if (i && i.junk) i.junkSince = 1; });
    } catch (e) {}
  }finally{__P.x(__pi)}}
  function scaleStop(sc) {var __pi=__P.e(3714);try{ if (!sc) return; sc.undo.forEach(function (f) { try { f(); } catch (e) {} }); sc.undo = []; }finally{__P.x(__pi)}}
  function scaleRound(x) {var __pi=__P.e(3715);try{ var f = Math.floor(x); return f + (Math.random() < x - f ? 1 : 0); }finally{__P.x(__pi)}}
  function scaleApply(sc, before, r) {var __pi=__P.e(3717);try{
    if (!(r > 0)) return;
    var now = snapshot();
    var K = 0; if (killTally) for (var kk in killTally) K += killTally[kk] || 0;   // 樣本 10 分鐘殺了幾隻
    var hb = null; try { hb = drateLoad()[drateKey()] || null; } catch (e) {}
    sc.rare = {};
    // 金幣
    var dg = (now.gold || 0) - (before.gold || 0); if (dg > 0) player.gold = (player.gold || 0) + Math.floor(dg * r);
    // 隊長經驗
    var dx = scaleExpTot(now.lv, now.exp) - scaleExpTot(before.lv, before.exp);
    if (dx > 0) { player.exp = (player.exp || 0) + Math.floor(dx * r); try { checkLvUp(); } catch (e) {} }
    // 傭兵經驗（各自升級）
    sc.allies.forEach(function (x) {var __pi=__P.e(3716);try{
      var a = x.a; if (!a) return;
      var d = scaleExpTot(a.lv, a.exp) - x.t; if (!(d > 0)) return;
      a.exp = (a.exp || 0) + Math.floor(d * r);
      var cap = typeof window.__afkLvCap === 'function' ? window.__afkLvCap(a) : 100, up = 0;
      while ((a.lv || 1) < cap && a.exp >= getExpReq(a.lv)) { a.exp -= getExpReq(a.lv); a.lv++; if (a.lv >= 50) a.bonus = (a.bonus || 0) + 1; up++; }
      if ((a.lv || 1) >= cap) a.exp = 0;
      if (up > 0) { try { if (typeof _allyLevelRecompute === 'function') _allyLevelRecompute(a); } catch (e) {} }
    }finally{__P.x(__pi)}});
    // 寵物、成長經驗
    try { if (sc.pet > 0 && typeof petsGainExp === 'function') petsGainExp(Math.floor(sc.pet * r)); } catch (e) {}
    try { if (sc.growth > 0 && window.LineageGrowth) LineageGrowth.gainXP(Math.floor(sc.growth * r)); } catch (e) {}
    // 物品：多出來的照比例再拿；用掉的消耗品照比例再扣（不夠就扣到 0）
    var ids = {}, k;
    for (k in before.inv) ids[k] = 1; for (k in now.inv) ids[k] = 1;
    if (hb && hb.k > K && K > 0) for (k in hb.i) ids[k] = 1;   // 樣本裡沒掉、但這張圖平常會掉的東西也要算
    for (var id in ids) {
      if (id === 'afk_blood_dia') continue;   // 12-01：血龍鑽是帳號共用的鏡像，絕不照比例補（之前因此暴增）
      if (!DB.items[id]) continue;
      var d = (now.inv[id] || 0) - (before.inv[id] || 0), n;
      if (d < DRATE_SAMPLE_OK && hb && hb.k > K && K > 0 && hb.i[id] > 0) {
        // 樣本掉得少：用長期紀錄的每殺掉落率 × 推算的殺怪數，照機率擲骰（樣本本身已計入紀錄）
        var _rf = (typeof isRelic === 'function' && isRelic(DB.items[id])) ? 1 : SCALE_RARE_MULT;
        n = poisson(hb.i[id] / hb.k * K * r * _rf); if (n > 0) sc.rare[id] = n;
        if (d < 0) d = 0;   // 紀錄只管掉落；這個東西同時有消耗的話，消耗不再另外扣
        if (n <= 0) continue;
        try { gainItem(id, n, true); } catch (e) {}
        continue;
      }
      if (!d) continue;
      n = scaleRound(Math.abs(d) * r); if (n <= 0) continue;
      if (d > 0) { try { gainItem(id, n, true); } catch (e) {} }
      else {
        for (var i = player.inv.length - 1; i >= 0 && n > 0; i--) {
          var it = player.inv[i]; if (!it || it.id !== id || !(it.cnt > 0)) continue;
          var t = Math.min(n, it.cnt); it.cnt -= t; n -= t; if (it.cnt <= 0) player.inv.splice(i, 1);
        }
      }
    }
    // 擊殺紀錄（離線掛機紀錄用）
    if (killTally) for (var kn in killTally) killTally[kn] = Math.round(killTally[kn] * (1 + r));
  }finally{__P.x(__pi)}}

  async function runCatchup(totalTicks, withOverlay, huntMap, prePride, preObl, timing) {
    if (catchingUp) return;
    catchingUp = true;
    killTally = {};   // 📜 本次補跑的擊殺計數歸零
    gainTally = {};   // ⚡ 本次補跑的獲得計數歸零
    window.__afkKillTally = killTally;   // 核心 killMob/gainItem 在結算期間經這兩個計數(平時 null → 零開銷)
    window.__afkGainTally = gainTally;
    var _perfSeg = perfSegInstall();     // ⏱ 分段計時(只在結算期間掛上,結束即拆;平時零開銷)
    var prevFf0, prevInTick0;   // 先宣告在 try 外:例外時 finally 才有得還原
    var _perfT0 = performance.now(), _realSimTicks = 0, _fastEvents = 0;   // ⏱ 診斷:結算耗時與組成(玩家回報「結算慢」時看這行就知道卡在哪段)
    var _ckptMs = 0, _ckptN = 0;   // ⏱ 其中有多少真實時間是花在檢查點存檔(見 doCheckpoint)
    // ⏱ 2026-07-30 追查「同一台裝置、同一晚,一隻角色結算 3.9 秒、另一隻 156.7 秒」時補的量測。
    //   平均值分不出「每次都貴一點」和「大部分很快但卡了幾次超大的」,而後者(記憶體壓力/垃圾回收/
    //   分頁被切到背景)在桌機上模擬不出來,只能在玩家那台記。全部都是讀一個變數或加一個計數器。
    var _hiddenMs = 0, _hiddenAt = 0;      // 結算期間分頁處於背景的累計時間(背景時瀏覽器會停掉畫面更新→每個切片都要等更久)
    var _paceMs = 0;                       // 讓出等畫面更新的累計時間(這段不是在計算)
    var _sliceMax = 0, _sliceN = 0;        // 單一切片最久花了多久 / 切片總數
    var _sliceHist = [0, 0, 0, 0, 0, 0, 0];   // 切片耗時分佈:<32 / <64 / <128 / <256 / <512 / <1024 / >=1024 ms
    var _simSliceMs = 0, _fastSliceMs = 0; // 切片層級的歸屬:整片都在真模擬 vs 有跑到快轉事件
    var _invMax = 0;                       // 結算期間背包最大長度(gainItem 成本與它成正比,而結束前會被自動賣出清掉→事後看不出來)
    _settleSeq++;                          // 本次頁面開啟後的第幾次結算(連續切角色時,後面幾次是在前面留下的記憶體上跑)
    var _seqThis = _settleSeq;
    // 出戰寵物數:名冊是模式共用的,只有 petsOutList() 知道「掛在這隻角色身上的」是哪幾隻。開頭讀一次就好。
    var _petsOut = -1;
    try { if (typeof petsOutList === 'function') _petsOut = petsOutList().length; } catch (e) {}
    function _visHandler() {var __pi=__P.e(3718);try{
      if (document.visibilityState === 'hidden') _hiddenAt = performance.now();
      else if (_hiddenAt) { _hiddenMs += performance.now() - _hiddenAt; _hiddenAt = 0; }
    }finally{__P.x(__pi)}}
    try { document.addEventListener('visibilitychange', _visHandler); if (document.visibilityState === 'hidden') _hiddenAt = performance.now(); } catch (e) {}
    function _sliceDone(ms, hadFastEvent) {var __pi=__P.e(3719);try{
      _sliceN++;
      if (ms > _sliceMax) _sliceMax = ms;
      var b = ms < 32 ? 0 : ms < 64 ? 1 : ms < 128 ? 2 : ms < 256 ? 3 : ms < 512 ? 4 : ms < 1024 ? 5 : 6;
      _sliceHist[b]++;
      if (hadFastEvent) _fastSliceMs += ms; else _simSliceMs += ms;
      try { var n = (player.inv || []).length; if (n > _invMax) _invMax = n; } catch (e) {}
    }finally{__P.x(__pi)}}
    // ⚡ 結算期間 gainItem 一律帶 deferUi=true(上游 v3.6.97 為批次發獎新增的第 6 參):
    //   跳過每次獲得的 autoSortInventory——它以 state.ticks 節流(每 100 拍),快速段一個事件就跳幾十拍
    //   → 幾乎每殺必觸發全背包排序,24h 累計近萬次。結算尾統一排一次(見落點後)。renderTabs 本就被 ff 擋,無差。
    var _giDefer = null;
    if (typeof window.gainItem === 'function') {
      _giDefer = window.gainItem;
      window.gainItem = function (id, cnt, silent, forceNormal, affixOld) {var __pi=__P.e(3720);try{
        return _giDefer.call(this, id, cnt, silent, forceNormal, affixOld, true);
      }finally{__P.x(__pi)}};
    }
    try {   // 🛡️ 全程包死:任何一步丟例外都不可讓 catchingUp 卡在 true——否則同頁面之後所有角色載入都會靜默跳過結算(2026-07-10 修)

    // 🎯 魔物追蹤:until 是牆鐘時間,離線中過期的話補跑時 spawnMob 的「until > Date.now()」整段不成立
    //   → 明明關遊戲時追蹤還有效,離線收益卻完全吃不到追蹤。使用者決定(2026-07-07):離線當下追蹤仍有效
    //   → 整段離線時間都視為有效——補跑期間暫時把 until 撐到結算之後,結束時還原原值
    //   (過期的照樣過期、沒過期的剩餘時數不變,線上行為零影響)。
    //   offStart=離線起點:真實離線用心跳 closeTs;debug forceCatchup 無 timing → 視同「剛剛過去 totalTicks」。
    var offStart = (timing && timing.closeTs) || (Date.now() - totalTicks * TICK_MS);
    // ⏳ 牆鐘型效期(追蹤／被追殺)的「補跑期間暫時延長」——原值記在 _wallHolds,結算結束與**每次檢查點存檔前**都要還原,
    //   否則被撐長的到期時間會被寫進存檔(結算中途關頁就白賺一段效期;追殺則變成白賺被追殺的時間)。
    var _extendTo = Date.now() + totalTicks * TICK_MS + 3600000;   // 撐過整段補跑(含結算本身的真實耗時)綽綽有餘
    var _wallHolds = [];   // [{obj, orig}] —— obj.until 會被暫時改寫
    if (player.tracking && player.tracking.until && player.tracking.until > offStart) _wallHolds.push({ obj: player.tracking, orig: player.tracking.until });
    if (chaseOn() && Array.isArray(player.trollPlayers)) {   // 😤 子選項開啟:關遊戲當下還沒過期的追殺,離線期間照樣有效
      player.trollPlayers.forEach(function (t) {var __pi=__P.e(3721);try{
        if (t && t.until && !t.noExpire && !t.pvpRevenge && t.until > offStart) _wallHolds.push({ obj: t, orig: t.until });
      }finally{__P.x(__pi)}});
    }
    function wallHoldsApply() {var __pi=__P.e(3722);try{ _wallHolds.forEach(function (h) { h.obj.until = _extendTo; }); }finally{__P.x(__pi)}}
    function wallHoldsRestore() {var __pi=__P.e(3723);try{ _wallHolds.forEach(function (h) { h.obj.until = h.orig; }); }finally{__P.x(__pi)}}
    wallHoldsApply();

    var sliceMs = sliceFor(totalTicks);   // 依補跑長短決定畫面更新間隔:短→順、長→快
    var isClimb = !!(prePride && prePride.climb && !prePride.ranked && typeof enterPrideFloor === 'function');   // 排名挑戰不自動續
    var isObl = !isClimb && !!(preObl && preObl.phase && typeof enterOblivionMap === 'function');   // 🏝️ 遺忘之島旅程:同攀登,還原 state.oblivion 後用 enterOblivionMap 進場(島地圖非選單地圖)
    // ⚔ 軍王之室:選單地圖,走通用 gotoMap 即可重進;補跑時數「擊敗輪數/消耗鑰匙/是否因鑰匙用完被傳回村」供摘要顯示
    var isKing = !isClimb && !isObl && (typeof KING_ROOMS !== 'undefined') && !!KING_ROOMS[huntMap];
    var kingKeysBefore = isKing ? countKingKeys() : 0;
    var kingLeftRoom = false;   // 補跑期間因鑰匙用完被原作傳回村(離開了軍王之室)

    // 暫停 live loop,避免結算期間與主迴圈交錯;結算後再以全新計時重啟
    try { if (typeof _gameLoopId !== 'undefined' && _gameLoopId !== null) { clearInterval(_gameLoopId); _gameLoopId = null; } } catch (e) {}

    prevFf0 = state.ff; prevInTick0 = state.inTick;
    state.ff = true; state.inTick = true;        // 先靜音,再切到關閉時所在的位置
    if (isClimb) {
      // 攀登:還原原作不存檔的攀登旗標,用 enterPrideFloor 進場(ff=true 故不碰 DOM);補跑期間照常爬樓/撞死即停
      state.prideClimb = true;
      state.prideRanked = !!prePride.ranked;
      state.prideFloor = prePride.floor || 2;
      if (prePride.startMs) state.prideStartMs = prePride.startMs;
      enterPrideFloor(state.prideFloor);
    } else if (isObl) {
      // 遺忘之島:還原原作不存檔的旅程旗標,用 enterOblivionMap 進場(ff=true 故不碰 DOM)。
      // 補跑期間「途中擊敗傳送門→進本島」由原作 settleDeadMobs 內的 state._oblivionAdvance 流程自動處理。
      state.oblivion = preObl.phase;
      state._oblivionAdvance = false;
      enterOblivionMap(huntMap);
    } else {
      // Loading a slot briefly shows the home town. Restore the deadline from
      // the saved map only when resuming that same hunt.
      var feeDue = huntMap === window.TwistedSpace?.map ? mapState.twistedFeeDue : null;
      gotoMap(huntMap);
      if (Number.isSafeInteger(feeDue) && mapState.current === huntMap) mapState.twistedFeeDue = feeDue;
      // 🌑 聖地 BOSS 房離線續戰：視同「繼續打你關遊戲時正在打的那隻（已付過入場費）」→ 第一隻免費、之後每次復活扣 1 入場道具
      //   （sanctBossRespawnCharge 於 state.ff 照扣；扣光被踢回長老會議廳、後續空轉自然停）。
      if (typeof SANCT_RESPAWN_COST !== 'undefined' && SANCT_RESPAWN_COST[huntMap]) mapState._sanctBossSpawned = false;
    }

    // 🏴 關遊戲時正在 NPC 血盟群戰中 → **不必自己收**:上游 changeMap 在地圖真的改變時就會呼叫
    //   npcClanOnLeaveBattleArea,而 force 進場時它用的理由碼正好就是 'cancel'(不扣士氣)。
    //   而我們進場一定是「村莊 → 狩獵圖」(loadGame 會先強制回村),地圖必然改變 → 上游已經處理掉了。
    //   (曾經在這裡自己補一次 npcClanGroupBattleEnd('cancel'),實測從未被執行到＝死碼,已移除。)
    //   玩家真正失去的是「本來會開打的團戰」,結算摘要要告訴他。這裡先判一次「他有沒有可能被開團」
    //   (要有 NPC 血盟正在對他宣戰且仇恨>80,跟原作 npcClanMaybeStartGroupBattle 的候選條件一致)——
    //   只算一次,不影響效能;沒這個閘的話,沒血盟/沒宣戰的玩家也會收到「略過了 N 次團戰」的雜訊。
    _gbBlocked = 0;
    _gbPossible = false;
    if (!chaseOn()) {
      try {
        var _w = (typeof npcClanGetWorld === 'function') ? npcClanGetWorld(player) : null;
        _gbPossible = !!(_w && Array.isArray(_w.clans) && _w.clans.some(function (c) { return c && c.war && c.hatred > 80; }));
      } catch (e) {}
    }

    var before = snapshot();
    var _scaleFull = totalTicks, _scale = null;
    // 12-02 重新開啟比例結算（Ping）：遺物等稀有掉落改由掉落率紀錄推算（scaleApply）。
    // 12-01 20:42 玩家回報「之前掛 8 小時有 5～6 個遺物，今天掛 12 小時 1 個都沒有」：比例結算只真跑 10 分鐘，
    //   遺物這類稀有掉落 10 分鐘內幾乎掉不到，乘多少倍都是 0 → 先關掉比例結算，回到原本的整段快轉。
    if (SCALE_ON && !window.__afkScaleOff && !isClimb && !isKing && !isObl && !(window.TwistedSpace && TwistedSpace.here && TwistedSpace.here()) && totalTicks > SCALE_REAL_TICKS) {
      _scale = scaleBegin(); totalTicks = SCALE_REAL_TICKS;   // ⏩ 只真跑前 10 分鐘，剩下照比例（見 scaleApply）
    }
    if (withOverlay) showOverlay(totalTicks);

    // 攀登:逐層記錄收益。segStart=本層起始快照、segFloor=本層樓層;偵測 state.prideFloor 變動(往上爬或結束)就封一段。
    var climbSegs = isClimb ? [] : null;
    var segStart = isClimb ? before : null;
    var segFloor = isClimb ? (state.prideFloor || 2) : 0;

    // ═══ ⚡ 混合快速結算(2026-07-06 上線;2026-07-10 改「事件驅動」,使用者核可) ═══════
    // 長離線先「真模擬取樣」量出平均殺速與安全度;夠安全就把剩餘時間改成「事件驅動逐殺」:
    //   出怪走核心 maybeSpawnMobs()(js/03 與 tick() 同一份排程——出怪延遲/長老之室 BOSS 節流/
    //   後排格/席琳與日光加速全部照原作生效,時間直接跳到「下一隻出怪/殺完這隻」的事件點),
    //   殺怪走 killMob → settleDeadMobs 真實獎勵管線——掉落表擲骰/經驗/升級/任務/卡片/收集冊/
    //   誘捕/傭兵經驗一律照真;只有「殺一隻的純戰鬥耗時(svcPerKill)」與「消耗品每拍耗率」是取樣平均。
    //   (2026-07-08 曾實測舊寫法「spawnMob(0) 連續出怪」在長老之室這類節流圖收益偏高 ~13%,
    //    事件驅動重用真實排程+真實場面佔位後,節流自然生效,結構上不再分歧。)
    // 一律退回全模擬的情況:特殊地圖(攀登/遺忘之島「途中」/軍王之室,由 fastEligible 排除——
    //   王房實測快速無利可圖且失真,見 fastEligible 上方註解;遺忘之島「本島」納入快速)、取樣最低血量過低
    //   (可能會死→維持撞死即停的忠實性)、殺太少(樣本不可信)。
    // 消耗品斷貨且自動購買補不上(戰局質變)→ 不永久退出:改「重新取樣+固定 70% 血量門檻」重新評估新戰局
    //   (沒藥還撐得穩就回快速;撐不穩維持真模擬保住撞死即停。2026-07-10 起,先前是永久退回全模擬)。
    // 升級 → 戰力變了殺速會變 → 退回真模擬重新取樣。HP/MP 軌跡不用模擬:結算存活本就補滿(見下方落點)。
    var FAST_SAMPLE_TICKS = 3000;     // 首次取樣:5 分鐘(3000 拍)
    var FAST_RESAMPLE_TICKS = 1200;   // 升級後重取樣:2 分鐘
    var FAST_MIN_KILLS = 8;           // 取樣至少殺 8 隻,平均殺速才勉強可信(低於此→延長,仍不足→全模擬)
    var FAST_GOOD_KILLS = 60;         // 樣本殺數低於此 → 平均殺速統計誤差偏大(~±13%),延長取樣一次收斂
    var FAST_MIN_HP_PCT = 70;         // 血量安全門檻起點 %(取樣 + BOSS safe 共用):真模擬 done=0 時的門檻
    var HP_FLOOR_ZERO_TICKS = 12000;  // 血量門檻「線性降到 0」的時點:真模擬連續存活滿 20 分鐘(12000 拍)沒死 → 門檻歸 0(之後一律切快速、BOSS 一律 safe)。撐過這段=打得過→完全信任;死了外層撞死即停,根本走不到門檻歸 0。
    var FAST_MIN_REMAIN = 6000;       // 取樣後剩不到 10 分鐘 → 全模擬本來就快,不值得切
    // 🏝️ 遺忘之島「本島」納入快速(2026-07-10 使用者提議):本島=無限刷怪圖、無後續推進,與一般圖同等待遇;
    //   「途中」(travel)那段維持全模擬——怪組與本島不同,取樣不能混用。但它只是「打倒傳送門 BOSS 才進本島」
    //   的過場、通常幾十秒就結束,所以資格不在這裡定死:進本島後由主迴圈的 oblWaitIsland 重判(見該處)。
    // ⚔ 軍王之室維持全模擬(2026-07-10 實測後決定):曾實作納入快速並 A/B(真實存檔 Lv96 法師,6h)——
    //   魔獸軍王之室快速 +23%(抽驗以滿 MP 開打 vs 全模擬持續耗魔的穩態,對打耗時被量短)、底比斯 -16%,
    //   而結算耗時「幾乎沒變快」(19→20s / 16→10s):王房的內容就是 BOSS 對打本身,首打+5% 抽驗全是真打,
    //   沒有可跳過的小怪 farming → 快速模式無利可圖。全模擬跑王房本來就快(24h ≈ 75 秒)。
    //   (事件迴圈仍保留 _kbRespawnAt 時間軸與 kingLeftRoom 偵測——若日後重啟,把下行 !isKing 拿掉即可。)
    var useHuntOrders=!!(window.GiranRoam?.manual() || window.GiranHunt?.exactSettlement()),orderTown=null;
    var fastEligible = !window.TwistedSpace?.here() && !isClimb && !isKing && (!isObl || (preObl && preObl.phase === 'island'))
      && totalTicks >= (FAST_SAMPLE_TICKS + FAST_MIN_REMAIN) && !_forceNoFast && !useHuntOrders;
    var fastMode = false, fastOff = false;   // fastOff = 本次補跑永久退出快速段
    // 📝 快轉狀態代碼(寫進離線紀錄的 fastWhy,供離線掛機紀錄／診斷檔顯示為什麼慢)。
    //   語意=「本次結算最後一次決定快轉狀態的原因」:不合格的當下就定案;合格的先記 sampling,
    //   之後由快取命中 / evalSample / 各退出分支改寫。順序不可調——不合格的原因要由「最specific」往下判,
    //   遺忘之島本島但時間太短該記 short 而非 obl-travel。
    var fastWhy = fastEligible ? 'sampling'
      : useHuntOrders ? 'hunt-orders'
      : _forceNoFast ? 'debug'
      : isClimb ? 'climb'
      : isKing ? 'king'
      : (isObl && !(preObl && preObl.phase === 'island')) ? 'obl-travel'
      : 'short';
    _forceNoFast = false;   // 🧪 一次性:用過即歸零,不影響之後的真實離線結算
    // 🏝️ 從「途中」出發時,資格要等打倒傳送門進本島才重判(見主迴圈的 oblWaitIsland 分支)——
    //   過場通常只有幾十秒,一次定死會讓後面整晚都逐格真模擬(玩家存檔實測:8.5h 要 120 秒,本島快轉只要 10 秒)。
    //   認 fastWhy 而不是自己再組一次條件:'obl-travel' 的語意正是「只差在人還在途中」,
    //   攀登/軍王之室/debug 各自有自己的代碼,不會誤開。
    var oblWaitIsland = (fastWhy === 'obl-travel');
    var _dryHit = false;        // 消耗品斷貨旗標:fastAdvance 補不上貨時設起,主迴圈據此走「重取樣」而非永久退出
    var hpFloorFixed = false;   // 斷貨(戰局質變)後改用固定 70% 門檻——「撐過 20 分鐘=打得過」的信任基礎已失效,不再隨時間放寬
    // 血量安全門檻(取樣 + BOSS safe 共用):隨真模擬存活拍數 done 從 70% 線性降到 0(20 分鐘歸 0)。
    //   即時用 done 算,故取樣評估、BOSS safe 判定各自用「當下」的門檻;越撐越信任,撐滿 20 分鐘完全放行。
    function hpFloorNow() {var __pi=__P.e(3724);try{
      if (hpFloorFixed) return FAST_MIN_HP_PCT / 100;
      return Math.max(0, (FAST_MIN_HP_PCT / 100) * (1 - done / HP_FLOOR_ZERO_TICKS));
    }finally{__P.x(__pi)}}
    // 🐲 BOSS 策略(懶驗證):每「種」BOSS(按名字)第一次遇到 → 逐拍真模擬打到倒下,記錄實際耗時與安全度;
    //   之後同名 BOSS:安全的 → 即殺但時間按「該 BOSS 實測耗時」推進(不是小怪均速);對打時血量掉太深的 → 每次都真打。
    //   打輸=外層撞死即停;打不動=照實耗完時間。純 BOSS 圖因此自然接近全真模擬。
    var fastBossUid = null, fastBossName = '', fastBossStart = 0, fastBossMinHp = 1, fastBossKills0 = 0, fastBossOwnKills0 = 0;
    var BOSS_REVERIFY_P = 0.05;   // 🐲 抽驗:每 ~20 隻「已驗證安全」的同名 BOSS 抽 1 隻真打,實測耗時/同場小怪數做移動平均——單一首打樣本變異極大(同隻 BOSS 兩輪量到 27 vs 316 拍),外推整晚會嚴重失真
    var bossStats = {};   // {怪名: {ticks:實測耗時(移動平均), safe:對打全程血量未低於安全線, minor:對戰期間同場被清掉的小怪數(移動平均)}}
    // ⚡ 批次擊殺模型:AOE 角色一次法術同時清多隻,「一次殺一隻、每殺推進一次」的串行模型會把清場速度壓低、
    //   出怪跟不上 → 高吞吐圖(龍之谷/火龍窟)收益偏低 30~40%(2026-07-10 真實存檔實測)。改成取樣量「死亡事件」:
    //   svcPerEvent=平均每次死亡事件的純戰鬥拍數(場上有怪的拍數÷死亡事件數)、batchPerEvent=平均每次事件同時死幾隻;
    //   快速段一個事件殺一批、推進一個事件間隔。單體角色 batch≈1,行為同舊;AOE 角色 batch>1,清場速度跟上真實。
    var svcPerEvent = 0, batchPerEvent = 1, busyTicks = 0, deathEvents = 0, _prevKillSum = 0;
    var consumePerTick = null, consumeAcc = null, buffSecAcc = 0;
    var sampleFrom = 0, sampleKills0 = 0, sampleBusy0 = 0, sampleEvents0 = 0, sampleCnt0 = null, sampleGain0 = null, sampleMinHp = 1;
    var sampleEnd = fastEligible ? FAST_SAMPLE_TICKS : Infinity, sampleGrew = false;
    var lastLv = player.lv;
    var _junkEvery = (typeof JUNK_AUTOSELL_TICKS !== 'undefined') ? JUNK_AUTOSELL_TICKS : 100;

    // ═══ 💾 結算統計快取(2026-07-10,使用者核可) ═══════════════════════════════
    // 結算量到的統計(殺速/每種 BOSS 實測/消耗率)存進存檔(player._offStats)帶簽章;下次同簽章
    // 直接進快速段 → 跳過 5 分鐘取樣與每種 BOSS 首打,同圖同實力的每日結算恆定秒級。
    // 簽章=引擎版+地圖+等級+世界模式(席琳/瘋狂/經典/傳統)+全裝備(id+強化) → 任一變動即失效重取樣;
    // 另設 72h 時效(防遊戲平衡改版後舊統計久留);撞死時清除(這套統計不可信)。
    var OFFSTATS_MAX_AGE_MS = 72 * 3600 * 1000;
    function offStatsSig() {var __pi=__P.e(3725);try{
      var eq = [];
      try { for (var k in player.eq) { var e = player.eq[k]; if (e && e.id) eq.push(k + ':' + e.id + ':' + (e.en || 0)); } } catch (e) {}
      eq.sort();
      return ['v3', mapState.current, player.lv, player.sherineWorld ? 1 : 0, player.sherineMad ? 1 : 0,
        player.classicMode ? 1 : 0, player.traditionalMode ? 1 : 0, eq.join(',')].join('|');   // v2:2026-07-11 上游大移植(遺物效果/傭兵攻速/能力上限100/藥水隨機)殺速普遍改變,讓全體舊統計失效重取樣;v3:既有存檔的 boss 統計可能是「瞬移逃離被誤記成安全擊殺」的髒值(照它走會把玩家想躲的 BOSS 全部秒殺),一律作廢重取樣
    }finally{__P.x(__pi)}}
    function saveOffStats() {var __pi=__P.e(3726);try{   // 量到新統計就更新快取(隨檢查點/結算尾的 saveGame 固化進存檔)
      try {
        if (!(svcPerEvent > 0)) return;
        if (hpFloorFixed) return;   // 斷貨後的「質變戰局」統計不寫快取:簽章不含消耗品庫存,隔天補貨後會拿沒藥的殺速亂算
        player._offStats = { v: 1, sig: offStatsSig(), svcE: svcPerEvent, batch: batchPerEvent, consume: consumePerTick || {}, boss: bossStats, savedAt: Date.now() };
      } catch (e) {}
    }finally{__P.x(__pi)}}
    // ═══ 結算統計快取(宣告結束) ═══════════════════════════════════════════════

    function invCntMap() {var __pi=__P.e(3728);try{   // 全部持有量(背包+裝備欄,箭矢掛在 eq.arrow 的 cnt 上)
      var m = {};
      try {
        (player.inv || []).forEach(function (i) {var __pi=__P.e(3727);try{ if (i && i.id) m[i.id] = (m[i.id] || 0) + (i.cnt || 1); }finally{__P.x(__pi)}});
        for (var k in player.eq) { var e = player.eq[k]; if (e && e.id && e.cnt) m[e.id] = (m[e.id] || 0) + e.cnt; }
      } catch (e) {}
      return m;
    }finally{__P.x(__pi)}}
    function tallySum(t) {var __pi=__P.e(3729);try{ var s = 0; for (var k in t) s += t[k]; return s; }finally{__P.x(__pi)}}
    function beginSample(from) {var __pi=__P.e(3730);try{
      sampleFrom = from; sampleKills0 = tallySum(killTally); sampleBusy0 = busyTicks; sampleEvents0 = deathEvents; sampleCnt0 = invCntMap();
      _prevKillSum = sampleKills0;
      sampleGain0 = {}; for (var k in gainTally) sampleGain0[k] = gainTally[k];
      sampleMinHp = 1;
    }finally{__P.x(__pi)}}
    function evalSample() {var __pi=__P.e(3731);try{   // 取樣窗結束:夠安全 → 進快速段;殺數不足 → 延長一次;血量沒過(隨時間下降的)門檻 → 繼續真模擬觀察
      var kills = tallySum(killTally) - sampleKills0;
      // 血量門檻隨真模擬存活拍數線性下降(hpFloorNow,70% → 20 分鐘歸 0):穩定低血但打不死的角色(吸血流卡低檔)
      //   撐越久門檻越低,最晚 20 分鐘門檻歸 0 必過 → 不會整晚全模擬。done 在「尚未切快速」期間就等於真模擬存活拍數;
      //   角色若真的會被磨死,取樣期間就死了、外層撞死即停,根本走不到這裡評估。
      if (sampleMinHp < hpFloorNow()) { fastWhy = 'hp-low'; sampleGrew = false; beginSample(done); sampleEnd = done + FAST_SAMPLE_TICKS; return; }   // 沒過→再真模擬一段(那時門檻更低),直到過關或時間耗盡
      if (kills < FAST_GOOD_KILLS && !sampleGrew) { sampleGrew = true; sampleEnd = done + FAST_SAMPLE_TICKS * 2; return; }   // 殺數不足以收斂平均殺速 → 延長取樣(再 +10 分鐘)
      if (kills < FAST_MIN_KILLS) {
        fastOff = true; fastWhy = 'few-kills'; console.info('[AFK] 快速結算不啟用:取樣擊殺數太少(' + kills + '),樣本不可信,全程真模擬。'); return;
      }
      var winTicks = Math.max(1, done - sampleFrom);
      // ⚡ 事件驅動:只取「純戰鬥」拍數(場上有怪的拍),出怪等待交給真實排程推進——
      //   否則等待時間被算進殺速、事件迴圈又再等一次出怪 → 雙重計時、收益偏低。
      var evs = Math.max(1, deathEvents - sampleEvents0);
      svcPerEvent = Math.max(1, (busyTicks - sampleBusy0) / evs);
      batchPerEvent = Math.max(1, kills / evs);
      var cnt1 = invCntMap(), ids = {}, k;
      for (k in sampleCnt0) ids[k] = 1;
      for (k in cnt1) ids[k] = 1;
      consumePerTick = {}; consumeAcc = {};
      for (k in ids) {
        var d = DB.items[k]; if (!d) continue;
        // 只認消耗品(藥水/卷軸/箭/肉):避免把「掉落的裝備被自動賣廢品」誤判成消耗
        if (!(d.type === 'pot' || d.type === 'scroll' || d.isArrow)) continue;
        var used = (sampleCnt0[k] || 0) + ((gainTally[k] || 0) - (sampleGain0[k] || 0)) - (cnt1[k] || 0);
        if (used > 0) consumePerTick[k] = used / winTicks;   // 每「拍」速率:消耗跟時間走(BOSS 一場耗時長、耗得多,按殺算會低估)
      }
      fastMode = true; fastWhy = 'sampled';
      saveOffStats();   // 💾 新量到的殺速/消耗率 → 更新統計快取
      console.info('[AFK] ⚡ 快速結算啟動(事件驅動):每事件 ' + svcPerEvent.toFixed(1) + ' 拍、同時死 ' + batchPerEvent.toFixed(2) + ' 隻,每拍消耗 ' + JSON.stringify(consumePerTick));
    }finally{__P.x(__pi)}}
    // 🧪 線上會被 autoActions 自動續期的 buff(勾選的藥水/卷軸增益+勾選自動施放的技能 buff):
    //   快速段不跑 autoActions,這些 buff 的秒數若自然歸零就沒人續 → 加速類一掉,出怪延遲從 ~20 拍變 ~33 拍,
    //   spawn-limited 圖收益被砍 2~3 成(2026-07-10 真實存檔實測龍之谷 -24% 的主因)。
    //   解法:快速段把「有勾自動維持」的 buff 秒數扣到 1 就停住(視同線上持續續期);藥水消耗量本就由
    //   consumePerTick(取樣的每拍耗率)扣帳,不會少扣錢/藥。
    var _maintainedBuffs = null;
    function maintainedBuffSet() {var __pi=__P.e(3734);try{
      var s = {};
      try {
        [['set-haste', 'haste'], ['set-brave', 'brave'], ['set-blue', 'blue'], ['set-cautious', 'cautious'],
         ['set-elfcookie', 'elfcookie'], ['set-poly', 'poly'], ['set-magicbarrier', 'sk_magic_shield']].forEach(function (c) {var __pi=__P.e(3732);try{
          var el = document.getElementById(c[0]); if (el && el.checked) s[c[1]] = 1;
        }finally{__P.x(__pi)}});
        (player.skills || []).forEach(function (sid) {var __pi=__P.e(3733);try{
          var chk = document.getElementById('auto-sk-' + sid); if (chk && chk.checked) s[sid] = 1;
        }finally{__P.x(__pi)}});
      } catch (e) {}
      return s;
    }finally{__P.x(__pi)}}
    function fastRefill(id) {var __pi=__P.e(3736);try{   // 斷貨 → 比照原作 autoActions / 外掛 autobuy 的自動購買;補不了 → false(退回全模擬)
      try {
        var on = function (cid) {var __pi=__P.e(3735);try{ var el = document.getElementById(cid); return !!(el && el.checked); }finally{__P.x(__pi)}};
        var potSel = document.getElementById('set-pot');
        if (potSel && potSel.value === id && on('set-auto-buy-pot')) {   // 治癒藥水:自動補貨 100 瓶(同 autoActions)
          var unit = shopPrice(DB.items[id].p);
          if (player.gold >= 100 * unit) { player.gold -= 100 * unit; gainItem(id, 100, true, true); return true; }
          return false;
        }
        // 增益藥水/卷軸:上游「自動使用＝自動購買」——缺貨時看的是「自動使用」那個勾選框,沒有獨立的自動購買框
        //   (獨立那批 set-auto-buy-* 的 DOM id 上游早已移除;問一個不存在的 id 會永遠補不到貨,同 fastTeleportAwayBoss 那個坑)
        var useChk = { potion_haste: 'set-haste', potion_brave: 'set-brave', potion_blue: 'set-blue', new_item_140: 'set-cautious', new_item_139: 'set-elfcookie', scroll_poly: 'set-poly', scroll_magicbarrier: 'set-magicbarrier', scroll_teleport: 'set-teleport' }[id];
        if (useChk && on(useChk)) {   // 買 1 瓶(同 autoActions)
          var p = shopPrice(DB.items[id].p);
          if (player.gold >= p) { player.gold -= p; gainItem(id, 1, true, true); return true; }
          return false;
        }
        if (typeof window.__afkAutobuyCheck === 'function') {   // 肉/魔法屏障卷軸:外掛 autobuy(玩家有開才會補)
          window.__afkAutobuyCheck();
          for (var i = 0; i < player.inv.length; i++) if (player.inv[i] && player.inv[i].id === id) return true;
        }
      } catch (e) {}
      return false;
    }finally{__P.x(__pi)}}
    function fastConsumeOne(id) {var __pi=__P.e(3737);try{   // 消耗 1 個;箭矢直接走原作 consumeArrow(自動換裝/自動買箭/沙哈之箭不扣,行為 1:1)
      try {
        var d = DB.items[id] || {};
        if (d.isArrow) return (typeof consumeArrow === 'function') ? consumeArrow() !== null : false;
        var idx = -1, i;
        for (i = 0; i < player.inv.length; i++) if (player.inv[i] && player.inv[i].id === id) { idx = i; break; }
        if (idx < 0) {
          if (!fastRefill(id)) return false;
          for (i = 0; i < player.inv.length; i++) if (player.inv[i] && player.inv[i].id === id) { idx = i; break; }
          if (idx < 0) return false;
        }
        var it = player.inv[idx];
        if ((it.cnt || 1) > 1) it.cnt = (it.cnt || 1) - 1; else player.inv.splice(idx, 1);
        return true;
      } catch (e) { return false; }
    }finally{__P.x(__pi)}}
    function fastAdvance(adv) {var __pi=__P.e(3738);try{   // 推進虛擬時間 adv 拍:done / state.ticks / 消耗品(每拍速率) / 自動賣廢品;回 false = 消耗品斷貨補不上
      done += adv; if (done > totalTicks) done = totalTicks;
      state.ticks += Math.round(adv);   // 絕對拍計數跟上(召喚/buff 的 endTick、賣廢品排程都依此)
      // ⏳ 玩家 buff 是「秒數」計時、只在 tick() 每秒遞減 → 快速段不跑 tick() 會凍結。
      //   凍結的後果:召喚物依絕對 endTick 在快速段照樣到期消失,但召喚 buff 的秒數還是正的
      //   → 回線上後自動施放判定「buff 還在」不重新召喚,精靈就這樣不見(2026-07-07 玩家回報,妖精強力屬性精靈)。
      //   同步扣秒讓 buff 跟時間走:歸零後回線上第一輪 autoActions 即自動重施(含重新召喚),與在線掛機行為一致。
      buffSecAcc += adv / 10;
      var _secs = Math.floor(buffSecAcc);
      if (_secs > 0 && player && player.buffs) {
        buffSecAcc -= _secs;
        if (_maintainedBuffs == null) _maintainedBuffs = maintainedBuffSet();   // 每次結算建一次(設定在結算期間不變)
        var _ended = false;
        for (var bk in player.buffs) {
          if (player.buffs[bk] > 0) {
            if (_maintainedBuffs[bk]) { player.buffs[bk] = Math.max(1, player.buffs[bk] - _secs); continue; }   // 🧪 線上會自動續期的 buff → 扣到 1 停住不歸零(見 maintainedBuffSet 註解)
            player.buffs[bk] -= _secs;
            if (player.buffs[bk] <= 0) { player.buffs[bk] = 0; _ended = true; }
          }
        }
        if (_ended) { try { calcStats(); } catch (e) {} }   // 到期重算(比照 tick() 的 _buffEnded → calcStats)
      }
      for (var id in consumePerTick) {   // 消耗品照取樣「每拍」速率扣;斷貨且補不上 → 戰局質變,設 _dryHit 由主迴圈轉「重取樣」
        consumeAcc[id] = (consumeAcc[id] || 0) + consumePerTick[id] * adv;
        while (consumeAcc[id] >= 1) { consumeAcc[id] -= 1; if (!fastConsumeOne(id)) { _dryHit = true; return false; } }
      }
      try {   // 自動賣廢品:照原作 tick 的排程(state._junkSellAt,每 100 拍),避免 24h 掉落塞爆背包/超重
        if (state._junkSellAt == null) state._junkSellAt = state.ticks + _junkEvery;
        if (state.ticks >= state._junkSellAt) {
          if (typeof autoSellJunk === 'function' && (!player || player.autoSellOn !== false)) autoSellJunk();
          state._junkSellAt = state.ticks + _junkEvery;
        }
      } catch (e) {}
      return true;
    }finally{__P.x(__pi)}}
    function fastTeleportAwayBoss(m) {var __pi=__P.e(3741);try{   // 🌀 快速段模擬「遇 BOSS 自動瞬移逃離」:1:1 重放線上 autoActions 的瞬移分支;成功甩掉回 true
      try {
        var tChk = document.getElementById('set-teleport');
        if (!(tChk && tChk.checked)) return false;                                   // 未勾選自動瞬移 → 照打
        if (!m || !m.boss || m.noAutoTeleport) return false;                         // 非 BOSS、或 noAutoTeleport(卡瑞/樓梯/傳送門)→ 不瞬移
        // 🔌 玩家在這張圖只挑了某幾隻要躲 → 沒挑到的照打。線上是靠 afk-bossavoid 暫時改旗標讓 autoActions
        //    自己少看到牠們;快速段不跑 autoActions(是本函式 1:1 重放),所以要在這裡主動問一次。
        //    外掛沒載入/被關掉 → 問不到 → 維持上游原行為(全部躲)。
        if (window.AFK_BOSSAVOID && AFK_BOSSAVOID.shouldAvoid && !AFK_BOSSAVOID.shouldAvoid(m)) return false;
        // 頂層條件照 autoActions(js/07):攻城區/純BOSS房 BOSS 即目標不逃;攀登/時空裂痕本就不走快速段;
        // 遺忘之島本島雖走快速段,但島上禁傳送(與線上一致)→ 這裡照 autoActions 一樣早退、照打
        if (isSiegeArea(mapState.current) || PURE_BOSS_MAPS.includes(mapState.current)) return false;
        if (state.prideClimb || state.oblivion || state.riftRun) return false;
        // 找卷軸,缺貨就自動買 1 張——上游「勾選自動使用＝同意自動購買」,只看金幣、不看任何勾選框。
        //   ⚠ 這裡曾經去問一個上游早已刪掉的勾選框 id(set-auto-buy-teleport):getElementById 回 null → 條件永遠假
        //   → 快速段一律補不到卷軸 → 迴避頭目在整個快速段等於沒勾(而線上照樣會買、玩家因此背包常態 0 張)。
        var item = player.inv.find(function (i) {var __pi=__P.e(3739);try{ return i && i.id === 'scroll_teleport'; }finally{__P.x(__pi)}});
        if (!item) {
          var cost = shopPrice(DB.items.scroll_teleport.p);
          if (player.gold >= cost) { player.gold -= cost; gainItem('scroll_teleport', 1, true, true); item = player.inv.find(function (i) {var __pi=__P.e(3740);try{ return i && i.id === 'scroll_teleport'; }finally{__P.x(__pi)}}); }
        }
        if (!item) return false;                                                     // 沒卷軸又補不到 → 退回硬打,同線上
        var bossUid = m.uid;
        // ⭐ 直接走原作 useItem(silent):它自己套用「行動限制/軍王之室/prideTeleportBlocked(排名·11F+無支配符)/遺忘之島」全部守衛,
        //    被擋下就不 consume、不 doTeleport(卷軸不會白扣)。不自己刻地圖清單 → 永遠與原作瞬移規則同步,不分歧。
        useItem(item.uid, true);
        return !mapState.mobs.some(function (x) { return x && x.uid === bossUid; });  // BOSS 已被 doTeleport 清掉 → 瞬移成功;仍在(被守衛擋下)→ 回 false 照打
      } catch (e) { return false; }
    }finally{__P.x(__pi)}}
    function fastAliveIdx() {var __pi=__P.e(3742);try{   // 場上「最早出生」的活怪格位(=原作 getTarget 的鎖定序);-1=空場
      var best = -1, bestBorn = Infinity;
      for (var i = 0; i < mapState.mobs.length; i++) {
        var m = mapState.mobs[i];
        if (m && !m._dead && (m._born || 0) < bestBorn) { best = i; bestBorn = m._born || 0; }
      }
      return best;
    }finally{__P.x(__pi)}}
    function fastKillMinors(n) {var __pi=__P.e(3743);try{   // 🐲 BOSS 秒殺時,補回「對戰那段時間同場被 AOE/傭兵/寵物清掉的小怪」收益。
      //   事件驅動版:優先殺「真實場上」的小怪(騰出格位讓排程自然補怪),差額再找空格臨時 spawn 補殺。
      //   ⚠ 補殺抽到 BOSS 不可丟棄(2026-07-10 修):BOSS 對打期間出的怪照樣可能抽中下一隻 BOSS(可共存圖如火龍窟/龍之谷,
      //   全模擬 BOSS 率=出怪數的 1%)。丟棄=BOSS 率被砍近半。改成「留在場上」,由後續事件走 BOSS 路徑處理(不計入本次補殺配額)。
      //   只走 killMob→settleDeadMobs 拿真實掉落/經驗;不推進時間、不扣消耗品——那段時間與消耗已由呼叫端 fastAdvance(_bs.ticks) 一次涵蓋。
      var e, i, idx;
      for (e = 0; e < n; e++) {
        idx = -1;
        for (i = 0; i < mapState.mobs.length; i++) { var m = mapState.mobs[i]; if (m && !m._dead && !m.boss) { idx = i; break; } }
        if (idx < 0) break;
        try { killMob(idx); settleDeadMobs(); } catch (e1) { return; }
      }
      for (; e < n; e++) {
        idx = -1;
        for (i = 0; i < mapState.mobs.length; i++) if (!mapState.mobs[i]) { idx = i; break; }
        if (idx < 0) break;
        try {
          spawnMob(idx);
          var mm = mapState.mobs[idx];
          if (!mm) break;
          if (mm.boss) { e--; continue; }   // 抽到 BOSS → 留在場上待後續事件處理;不計入小怪配額。同名 BOSS 不會出現在這:視窗主 BOSS 尚在場上,核心 spawnMob 的同名限制會擋(可共存圖的「異名 BOSS」才進得來,對應線上行為)
          killMob(idx);
          settleDeadMobs();
        } catch (e2) { break; }
      }
    }finally{__P.x(__pi)}}
    // 🤝 快速段的一步不改變任何人的 HP/MP(2026-11-05 玩家回報:同一張圖線上掛傭兵不會倒,離線一晚回來全躺)。
    //   快速段本來就「不模擬 HP/MP 軌跡」(不跑 tick → 沒有喝水、治療、HoT、自然回復),但擊殺仍走真實 killMob,
    //   掛在擊殺上的扣血效果(例:席琳夢域鏡每殺一隻小怪全隊扣最大 HP 1%,afk-dreamcost)照扣、回血那一半卻沒有
    //   → 實測 Lv106 王族帶 7 名 Lv150 傭兵在夢域火龍窟:線上 5 分鐘傭兵最低 56%、0 人倒;離線取樣 5 分鐘後一進快速段,
    //     第 6~8 分鐘 7 人全倒(擊殺扣掉 240 萬 HP,沒有任何回補)。
    //   這段時間的代價已由取樣量到的「每拍消耗」扣在藥水上,HP 的危險由取樣與 BOSS 真打的血量門檻把關(傭兵也算)。
    //   所以每一步前後記住隊伍 HP/MP/倒地狀態並還原;步驟中途被扣到 0 的隊長由 killPlayer 包裝擋下(見 installNoDeath)。
    //   經典模式不動(規則不改;經典模式沒有夢域,這條扣血不存在)。
    function partySnap() {var __pi=__P.e(3747);try{
      var s = { hp: player.hp, mp: player.mp, al: [], pets: [], sums: [] };
      (player.allies || []).forEach(function (a) {var __pi=__P.e(3744);try{ if (a) s.al.push([a, a.curHp, a.mp, a._downed, a._reviveCd]); }finally{__P.x(__pi)}});
      try { if (typeof petsOutList === 'function') petsOutList().forEach(function (p) {var __pi=__P.e(3745);try{ if (p) s.pets.push([p, p.hp, p._downed]); }finally{__P.x(__pi)}}); } catch (e) {}
      (player.summonsV2 || []).forEach(function (m) {var __pi=__P.e(3746);try{ if (m) s.sums.push([m, m.hp, m._downed]); }finally{__P.x(__pi)}});
      return s;
    }finally{__P.x(__pi)}}
    function partyRestore(s) {var __pi=__P.e(3751);try{
      if (!player.dead) {
        player.hp = Math.min(s.hp, player.mhp || s.hp);
        player.mp = Math.min(s.mp, player.mmp || s.mp);
      }
      s.al.forEach(function (r) {var __pi=__P.e(3748);try{
        var a = r[0];
        if ((player.allies || []).indexOf(a) < 0) return;
        a._downed = r[3]; a._reviveCd = r[4];
        a.curHp = Math.min(r[1], a.mhp || r[1]);
        a.mp = Math.min(r[2], a.mmp || r[2]);
      }finally{__P.x(__pi)}});
      s.pets.forEach(function (r) {var __pi=__P.e(3749);try{ if (!r[2] && !r[0]._downed) r[0].hp = r[1]; }finally{__P.x(__pi)}});   // 寵物倒地另有流程(_petDown),不硬拉回;只還原血量
      s.sums.forEach(function (r) {var __pi=__P.e(3750);try{ if (!r[2] && !r[0]._downed) r[0].hp = r[1]; }finally{__P.x(__pi)}});
    }finally{__P.x(__pi)}}
    // 🎫 倒地傭兵的自動復活(線上 alliesTick:15 秒冷卻一過,身上有復活卷軸就自動用;巨靈的承諾耳環立即)。
    //   快速段不跑 tick → 冷卻不倒數、卷軸不會用,取樣或 BOSS 真打時倒下的傭兵會整晚躺著。這裡照推進的拍數倒數,直接呼叫原作那支函式。
    function fastAllyRevive(adv) {var __pi=__P.e(3753);try{
      if (!(adv > 0)) return;
      GiranPartyView.combatAllies().forEach(function (a) {var __pi=__P.e(3752);try{
        if (!a || !a._downed) return;
        if ((a._reviveCd || 0) > 0) a._reviveCd = Math.max(0, a._reviveCd - adv);
        try { if (typeof tryAutoReviveMercScroll === 'function') tryAutoReviveMercScroll(a); } catch (e) {}
      }finally{__P.x(__pi)}});
    }finally{__P.x(__pi)}}
    function fastStepGuarded() {var __pi=__P.e(3754);try{
      if (player.classicMode) return fastEventStep();
      var snap = partySnap(), t0 = state.ticks, ok;
      _fastStepOn = true;
      try { ok = fastEventStep(); }
      finally { _fastStepOn = false; partyRestore(snap); }
      fastAllyRevive(state.ticks - t0);
      return ok;
    }finally{__P.x(__pi)}}
    function fastEventStep() {var __pi=__P.e(3755);try{   // ⚡ 事件驅動快速段的一步:原作排程出怪 → 殺「最早出生」那隻(或推進到下一個出怪時點);回 false = 退回全模擬
      try {
        maybeSpawnMobs();   // 核心 js/03 與 tick() 同一份排程:空格排 delay、到時 spawnMob——出怪延遲/長老之室節流/後排格/加速效果全照原作
        var ti = fastAliveIdx();
        if (ti < 0) {   // 空場:時間直接跳到「最近的出怪時點」,下一輪由排程出怪
          var nextAt = Infinity;
          for (var i = 0; i < (mapState.spawnAt || []).length; i++) {
            if (mapState.spawnAt[i] != null && mapState.spawnAt[i] < nextAt) nextAt = mapState.spawnAt[i];
          }
          // ⚔ 軍王之室:王死後全場清空、下一輪由 state._kbRespawnAt(5 秒後 kbRoomRespawn 耗鑰匙復活)驅動,
          //   不在 spawnAt 裡——把它也納入事件時間軸,否則空場會被誤判成地圖異常退回全模擬
          if (typeof KING_ROOMS !== 'undefined' && KING_ROOMS[mapState.current] && state._kbRespawnAt != null && state._kbRespawnAt < nextAt) nextAt = state._kbRespawnAt;
          if (!isFinite(nextAt)) return false;   // 沒怪又沒有任何出怪排程(地圖異常)→ 退回全模擬
          return fastAdvance(Math.max(1, nextAt - state.ticks));
        }
        var _m0 = mapState.mobs[ti];
        if (_m0.boss) {   // 🐲 BOSS:第一次(或未驗證安全、或 5% 抽驗)→ 真模擬對打;其餘 → 即殺但時間按「該 BOSS 實測耗時」推進
          if (fastTeleportAwayBoss(_m0)) return fastAdvance(1);   // 🌀 勾了自動瞬移且該圖可瞬移 → 甩掉不打(約當一拍;下輪排程重出)
          var _bs = bossStats[_m0.n];
          if (_bs && _bs.safe && Math.random() >= BOSS_REVERIFY_P) {
            // 🐲 秒殺(時間按實測移動平均推進)。順序刻意是「先補小怪 → 推進視窗時間 → 最後才殺 BOSS」:
            //   對打視窗期間 BOSS 留在場上,補殺與視窗內的出怪抽選經過核心 spawnMob 的
            //   「同名限一隻/bossInBattle/長老節流」時看得到它——單一 BOSS 種的圖(傲慢樓層)才不會
            //   在視窗內又抽出同名 BOSS(2026-07-10 修:先殺後補會讓 BOSS 率超發 +30%)。
            var _uid0 = _m0.uid;
            fastKillMinors(_bs.minor || 0);   // 補回這隻 BOSS 對戰期間同場小怪的收益(時間/消耗由下方 fastAdvance 一次涵蓋)
            var _okAdv = fastAdvance(_bs.ticks);
            for (var bi = 0; bi < mapState.mobs.length; bi++) {
              var _bm2 = mapState.mobs[bi];
              if (_bm2 && _bm2.uid === _uid0 && !_bm2._dead) { killMob(bi); settleDeadMobs(); maybeSpawnMobs(); break; }
            }
            return _okAdv;
          }
          fastBossUid = _m0.uid; fastBossName = _m0.n || '?'; fastBossStart = done; fastBossMinHp = 1; fastBossKills0 = tallySum(killTally);   // 記真打起始殺數 → 倒下時算對戰期間清掉的小怪數
          fastBossOwnKills0 = killTally[fastBossName] || 0;   // 這「種」BOSS 的起始擊殺數 → 收尾要靠它分辨「真的打死」與「只是不在場上」
          console.info('[AFK] ⚔ 快速結算遇到 BOSS「' + fastBossName + '」(' + (_bs && _bs.safe ? '抽驗' : '首次') + ')→ 切回真模擬對打,倒下後同名 BOSS 才可快轉。');
          return true;   // 不推進時間、不扣消耗品——接下來的真模擬拍會照實計(場上其他怪由真模擬一併處理)
        }
        // ⚡ 批次擊殺:一個「死亡事件」殺 batchPerEvent 隻(小數位用機率補整),AOE 角色一次清一批與線上一致;
        //   批次只吃小怪,輪到 BOSS(最早出生)時本事件收尾,下一事件走上面的 BOSS 路徑。
        var _want = Math.floor(batchPerEvent) + ((Math.random() < (batchPerEvent % 1)) ? 1 : 0);
        var _killed = 0;
        while (_killed < _want) {
          var ki = fastAliveIdx();
          if (ki < 0) break;
          if (mapState.mobs[ki].boss) break;
          killMob(ki);
          settleDeadMobs();
          _killed++;
        }
        maybeSpawnMobs();   // ⏱ 殺完「立刻」把空格排上重生計時——重生計時起點=怪死當下(與線上一致)。
                            //   若等下一輪(時間已推進)才排,每殺晚一拍 → 出怪率被系統性壓低(spawn-limited 圖對這個順序很敏感)。
      } catch (e) { console.warn('[AFK] 快速結算步驟出錯,退回全模擬:', e); return false; }
      // 時間按「實際殺數」比例推進:場上不夠殺滿一批(供給不足/被 BOSS 截斷)時只付對應比例——
      //   否則出怪跟不上時每 1 隻也付整批的時間,殺速被人為拖慢(供給受限圖 -20% 的來源之一)。
      return fastAdvance(svcPerEvent * (_killed / batchPerEvent));
    }finally{__P.x(__pi)}}
    // 💾 統計快取命中 → 直接進快速段(跳過取樣與 BOSS 首打);未命中 → 照常從取樣開始。
    //   簽章含 mapState.current,所以遺忘之島進本島後再問一次(見主迴圈 oblWaitIsland)會拿到本島那份快取。
    function tryOffStatsCache() {var __pi=__P.e(3756);try{
      if (!(player._offStats && player._offStats.v === 1 && player._offStats.svcE > 0
            && player._offStats.sig === offStatsSig()
            && (Date.now() - (player._offStats.savedAt || 0)) < OFFSTATS_MAX_AGE_MS)) return false;
      svcPerEvent = player._offStats.svcE;
      batchPerEvent = Math.max(1, player._offStats.batch || 1);
      consumePerTick = {}; for (var _ck in player._offStats.consume) consumePerTick[_ck] = player._offStats.consume[_ck];
      consumeAcc = {};
      bossStats = player._offStats.boss || {};
      fastMode = true; fastWhy = 'cache';
      console.info('[AFK] 💾 統計快取命中:跳過取樣與 BOSS 首打,直接快速結算(每事件 ' + svcPerEvent.toFixed(1) + ' 拍×' + batchPerEvent.toFixed(2) + ' 隻,BOSS 快取 ' + Object.keys(bossStats).length + ' 種)。');
      return true;
    }finally{__P.x(__pi)}}
    if (fastEligible) tryOffStatsCache();
    if (fastEligible && !fastMode) beginSample(0);
    // ═══ 混合快速結算(宣告結束;主迴圈內 fastMode 分支使用) ═════════════════════

    var done = 0, died = false, _runErr = null;

    // ═══ 💾 分段檢查點 ══════════════════════════════════════════════════════
    // 每 CKPT_MS 真實毫秒把「已結算到的收益」saveGame 固化,並把錨點推進到「closeTs + 已結算拍數」
    // (絕不是「現在」)。結算中被關頁/重整/PWA 被系統殺掉 → 下次載入從錨點續算剩餘,整晚收益不再無聲蒸發。
    // stamp() 在 catchingUp 期間一律跳過(心跳/存檔/落點 changeMap 都蓋不了錨點),錨點只由這裡推進。
    // debug forceCatchup 無 timing → 不做檢查點、不動錨點(維持既有 debug 行為:不寫紀錄、結束才 stamp)。
    var _ckptLastMs = performance.now();
    function buildHistRec(checkpoint) {var __pi=__P.e(3761);try{   // 同 closeTs 的最終結算會取代檢查點。
      var a2 = snapshot();
      var hKills = [];
      for (var kn in killTally) hKills.push({ n: kn, cnt: killTally[kn] });
      hKills.sort(function (x, y) { return x.cnt - y.cnt; });   // 數量「少 → 多」(稀有/BOSS 殺得少自然排前面)
      var hKind, hMap;
      if (climbSegs && (climbSegs.length || segFloor > 0)) {
        hKind = 'climb';
        var _f0 = climbSegs.length ? climbSegs[0].floor : segFloor;
        var _f1 = segFloor > 0 ? segFloor : (climbSegs.length ? climbSegs[climbSegs.length - 1].floor : _f0);
        hMap = '傲慢之塔（' + _f0 + ' → ' + _f1 + ' 樓）';
      } else if (isObl) { hKind = 'oblivion'; hMap = mapName(oblEndMap || (mapState && mapState.current) || huntMap); }
      else if (isKing)  { hKind = 'king';     hMap = mapName(huntMap); }
      else              { hKind = 'normal';   hMap = mapName(huntMap); }
      var hExp = expTotal(a2.lv, a2.exp) - expTotal(before.lv, before.exp); if (hExp < 0) hExp = 0;
      var loginTs2 = (timing && timing.loginTs) || Date.now();
      return {
        v: 1, roleSeed: player.enSeed, checkpoint: !!checkpoint, source: timing.source || 'offline',
        closeTs: timing.closeTs,            // 關閉(離線開始)時間
        loginTs: loginTs2,                  // 登入(離線結束)時間
        realMs: Math.max(0, loginTs2 - timing.closeTs),   // 真實離線時間(未封頂)→ 顯示「共 X 時 Y 分」
        settledMs: done * TICK_MS,          // 實際結算時間 → 算平均效率用
        capped: (loginTs2 - timing.closeTs) > CAP_MS,     // 真實時間是否超過上限(CAP_HOURS;超過時實際只結算到上限)
        capH: CAP_HOURS,                    // 寫紀錄當下的上限時數(舊紀錄沒有這欄 → afk-history/afk-diag 當成舊上限 24h)
        kind: hKind,                        // normal / climb / oblivion / king
        map: hMap,
        exp: hExp,
        gold: (a2.gold || 0) - (before.gold || 0),
        lv: (a2.lv || 0) - (before.lv || 0),
        items: invDeltaList(before, a2),
        kills: hKills,
        died: !!(died || player.dead),
        keysUsed: isKing ? Math.max(0, kingKeysBefore - countKingKeys()) : 0,
        // ⏱ 本次結算的真實牆鐘耗時＋組成（診斷用·只顯示在離線掛機紀錄，不進遊戲日誌）：
        //   settleMs＝結算花的實際秒數；simTicks＝逐格真模擬的格數；fastEvents＝快速結算的事件數。
        settleMs: Math.max(0, Math.round(performance.now() - _perfT0)),
        simTicks: _realSimTicks,
        fastEvents: _fastEvents,
        fastWhy: fastWhy,                   // 為什麼快／為什麼慢(代碼;中文對照見 FAST_WHY_TEXT)
        ckptMs: Math.round(_ckptMs),        // settleMs 裡有多少是花在檢查點存檔(壓縮慢的裝置上可能是大宗)
        ckptN: _ckptN,
        // ⏱ 「為什麼這台這隻特別慢」的鑑別資料(見上方宣告處的說明)
        hiddenMs: Math.round(_hiddenMs + (_hiddenAt ? performance.now() - _hiddenAt : 0)),   // 結算期間分頁在背景多久
        paceMs: Math.round(_paceMs),        // 其中有多少是在等畫面更新(不是計算)
        sliceN: _sliceN,                    // 切片數
        sliceMax: Math.round(_sliceMax),    // 最久的一個切片(卡頓的指紋:均勻慢→接近平均,卡住→遠大於平均)
        sliceHist: _sliceHist.slice(),      // 切片耗時分佈 <32/<64/<128/<256/<512/<1024/>=1024 ms
        simMs: Math.round(_simSliceMs),     // 切片層級歸屬:純真模擬的切片共花多久
        fastMs: Math.round(_fastSliceMs),   // 有跑到快轉事件的切片共花多久
        invMax: _invMax,                    // 結算期間背包峰值
        // ⚡ 「一個事件到底代表幾隻怪」——沒有這兩個,fastEvents 與 settleMs 相除得到的數字在角色之間不可比。
        batchE: (typeof batchPerEvent === 'number') ? Math.round(batchPerEvent * 100) / 100 : null,   // 每個死亡事件殺幾隻
        svcE: (typeof svcPerEvent === 'number') ? Math.round(svcPerEvent * 100) / 100 : null,         // 每個事件推進幾拍
        perf: (function () {var __pi=__P.e(3757);try{ try { return { kill: Math.round(_perfSeg.kill), spawn: Math.round(_perfSeg.spawn), clan: Math.round(_perfSeg.clan), save: Math.round(_perfSeg.save), lsGet: _perfSeg.lsGet, lsSet: _perfSeg.lsSet, lsGetMB: Math.round(_perfSeg.lsGetKB / 1024) }; } catch (e) { return null; } }finally{__P.x(__pi)}})(),
        pvpOn: (function () {var __pi=__P.e(3758);try{ try { return !!player.pvpOn; } catch (e) { return null; } }finally{__P.x(__pi)}})(),          // 野外 PVP 開關(開了野外圖每次出怪多跑玩家 NPC 生成)
        trollN: (function () {var __pi=__P.e(3759);try{ try { return (player.trollPlayers || []).length; } catch (e) { return -1; } }finally{__P.x(__pi)}})(),   // 被追殺人數
        allies: (function () {var __pi=__P.e(3760);try{ try { return (player.allies || []).length; } catch (e) { return -1; } }finally{__P.x(__pi)}})(),
        petsOut: _petsOut,                  // 出戰寵物數(名冊是模式共用的,診斷檔只印得出全域總數→這裡記「這隻角色的」)
        settleSeq: _seqThis                 // 本次頁面開啟後的第幾次結算
      };
    }finally{__P.x(__pi)}}
    // 切到背景 / 關掉 App 前主動存一次:iOS 在背景更容易被系統直接丟掉整個分頁,
    //   靠下一次定時檢查點就來不及(等於白算)。結算結束時要記得解除,別讓它留著指向舊的閉包。
    _ckptNow = function () {var __pi=__P.e(3762);try{
      try {
        if (!timing || !timing.closeTs || done <= 0 || player.dead || !state.running) return;
        doCheckpoint();
      } catch (e) {}
    }finally{__P.x(__pi)}};
    function doCheckpoint() {var __pi=__P.e(3763);try{
      // ⏱ 量自己花掉多少真實時間:存檔(壓縮)在慢裝置上可能很貴,而它是「每 CKPT_MS 一次」——
      //   單次成本一旦逼近 CKPT_MS,結算時間就會失控放大(越慢→存越多次→更慢)。
      //   把它跟結算總耗時並排記進離線紀錄,才分得出「真的在算」還是「卡在存檔」(2026-07-30 玩家回報結算 30 分鐘時加)。
      var _ck0 = performance.now();
      try {
        var _sq = _saveSquelch; _saveSquelch = false;   // ⚡ 檢查點是「該存的存檔」:暫時放行 saveGame 擋板
        wallHoldsRestore();   // 💾 存檔前先把被撐長的效期(追蹤／追殺)還原,結算中途關頁也不會把假到期時間留在存檔裡
        try { if (typeof saveGame === 'function') saveGame(); } finally { _saveSquelch = _sq; wallHoldsApply(); }   // ff 下 logSys 靜音,不會洗「進度已儲存」;saveGame 尾端的 offlineStamp 被 catchingUp 擋掉,不影響錨點
        stampCore(timing.closeTs + done * TICK_MS);       // 錨點=已結算到的時間點(絕不用 now,剩餘離線時間才不會被吃掉)
        _ckptN++; _ckptMs += performance.now() - _ck0;    // 先累計再寫紀錄,這一次的成本才會進到這筆紀錄裡
        recordHistory(buildHistRec(true));                // 已結算部分先寫進離線紀錄(同 closeTs 覆寫,不會多筆)
      } catch (eCk) {}
      _ckptLastMs = performance.now();
    }finally{__P.x(__pi)}}
    // ═══ 分段檢查點(宣告結束) ═══════════════════════════════════════════════

    _saveSquelch = true;   // ⚡ 補跑迴圈期間擋核心逐殺 saveGame(檢查點/結算尾照存,見 doCheckpoint 與迴圈後)
    try {
      while (done < totalTicks && !_abortCatchup && !orderTown) {
        if (player.dead || !state.running) { died = !!player.dead; break; }
        var t0 = performance.now(), _evBefore = _fastEvents;
        while (done < totalTicks && !player.dead && state.running && !_abortCatchup &&
               (performance.now() - t0) < (_holdStart ? HOLD_SLICE_MS : sliceMs)) {   // 按住放棄時切片縮小,讓 1.5 秒一到就立刻停
          if (fastMode) {
            // ⚔ 軍王之室:鑰匙用完 → 核心 kbVictoryTeleport 已把人傳回村(mapState 變了)→ 剩餘時間在村莊,收快速段
            if (isKing && !kingLeftRoom && mapState && mapState.current !== huntMap) {
              kingLeftRoom = true; fastMode = false; fastOff = true; fastWhy = 'king-left';
              console.info('[AFK] ⚔ 軍王之室:鑰匙用完被傳回村,剩餘離線時間無戰鬥收益。');
              continue;
            }
            if (fastBossUid != null) {   // 🐲 BOSS 對打中:逐拍真模擬(死亡由外層撞死即停接手;打不動就照實耗完時間)
              tick();
              settleDeadMobs();
              done++; _realSimTicks++;
              var _hpB = (player.mhp > 0) ? (player.hp / player.mhp) : 1;
              if (_hpB < fastBossMinHp) fastBossMinHp = _hpB;
              var _bAlive = mapState.mobs.some(function (x) {var __pi=__P.e(3764);try{ return x && x.uid === fastBossUid && !x._dead; }finally{__P.x(__pi)}});   // 事件驅動:BOSS 可能在任一格位,依 uid 掃全場
              if (!_bAlive) {   // BOSS 離開場上 → 先分辨「真的被打死」還是「只是不在場上」,再決定要不要記統計
                fastBossUid = null;
                // 🌀 沒有經 killMob 死掉卻不在場上 = 被瞬移走(tick() 裡的 autoActions 迴避頭目)或場面被重置。
                //   不可當成「打贏了、而且只花這幾拍、血量沒掉=safe」記進 bossStats —— 那會讓之後同名 BOSS 全部走
                //   「即殺」路徑,玩家勾的迴避頭目變成「每隻都打死拿掉落」(踩過:3h 離線秒殺 188 隻死亡騎士,
                //   而且 safe 統計還會存進存檔,隔天連首打都省、整晚照殺)。這種情況不留任何統計,下次照樣先試瞬移。
                if ((killTally[fastBossName] || 0) <= fastBossOwnKills0) {
                  console.info('[AFK] ⚔ BOSS「' + fastBossName + '」未被擊殺就離開場上(瞬移逃離/場面重置)→ 不記錄對打統計,下次仍照迴避設定處理。');
                } else {
                  var _durB = Math.max(1, done - fastBossStart);
                  var _safeB = fastBossMinHp >= hpFloorNow();   // 安全線跟取樣共用同一條門檻(隨存活時間降到 0):撐滿 20 分鐘後 BOSS 首遇打得贏就 safe → 秒殺
                  var _minorB = Math.max(0, (tallySum(killTally) - fastBossKills0) - 1);   // 對戰期間總殺數 − BOSS 本身 1 = 同場被 AOE/傭兵/寵物清掉的小怪數
                  var _prevB = bossStats[fastBossName];
                  // 🐲 移動平均:抽驗(已有安全實測)→ 與舊值各半混合;首次/上次不安全 → 直接採用本次。
                  //   單一樣本的對打耗時變異極大(同 BOSS 27 vs 316 拍),平均化避免一次幸運/倒楣樣本外推整晚。
                  bossStats[fastBossName] = (_prevB && _prevB.safe && _safeB)
                    ? { ticks: (_prevB.ticks + _durB) / 2, safe: true, minor: Math.round(((_prevB.minor || 0) + _minorB) / 2) }
                    : { ticks: _durB, safe: _safeB, minor: _minorB };
                  saveOffStats();   // 💾 新量到的 BOSS 實測 → 更新統計快取(下次同簽章連首打都免)
                  console.info('[AFK] ⚔ BOSS「' + fastBossName + '」倒下:實測 ' + Math.round(_durB) + ' 拍、同場小怪 ' + _minorB + ' 隻' + (_safeB ? ',之後同名 BOSS 即殺、時間按實測(移動平均)推進並補回小怪。' : ',對打時血量偏低(' + Math.round(fastBossMinHp * 100) + '%) → 之後每次都真打。'));
                }
              }
              if (fastBossUid == null && player.lv !== lastLv) {   // BOSS 經驗大,常直接升級 → 重新取樣殺速
                lastLv = player.lv;
                fastMode = false; fastWhy = 'levelup'; sampleGrew = false; sampleEnd = done + FAST_RESAMPLE_TICKS;
                beginSample(done);
              }
              continue;
            }
            // ⚡ 快速段:一次一個事件(出怪排程推進/一批真實獎勵管線)。
            //   失敗分兩種:消耗品斷貨(_dryHit)=戰局質變 → 重新取樣(固定 70% 門檻)評估「沒藥的新戰局」,
            //   撐得穩就回快速;其他(出怪異常等)→ 安全網,永久退回全模擬。
            _fastEvents++;
            if (!fastStepGuarded()) {
              if (_dryHit) {
                _dryHit = false;
                fastMode = false; fastWhy = 'dry'; sampleGrew = false; hpFloorFixed = true;
                sampleEnd = done + FAST_SAMPLE_TICKS;
                beginSample(done);
                console.info('[AFK] ⚡ 消耗品斷貨(戰局質變):退出快速段重新取樣(固定 70% 血量門檻),新戰局撐得穩再回快速。');
                continue;
              }
              fastMode = false; fastOff = true; fastWhy = 'error';
              console.info('[AFK] ⚡ 快速結算退回全模擬(步驟異常),剩餘時間照真模擬。');
              continue;
            }
            if (player.lv !== lastLv) {   // 升級 → 戰力變了 → 重新取樣殺速
              lastLv = player.lv;
              fastMode = false; fastWhy = 'levelup'; sampleGrew = false; sampleEnd = done + FAST_RESAMPLE_TICKS;
              beginSample(done);
            }
            continue;
          }
          tick();
          settleDeadMobs();
          done++; _realSimTicks++;
          if (huntMap === window.TwistedSpace?.map && mapState.current === 'town_sherine' && TwistedSpace.hasFeeReturn()) {
            orderTown = mapState.current;
            fastWhy = 'twisted-fee';
            break;
          }
          // 🏝️ 途中→本島(原作 settleDeadMobs 打倒傳送門後改的 mapState.current):過場結束,本島與一般圖同等待遇 → 開放快轉。
          //   取樣一律從這裡重新起算(beginSample 會把 busyTicks/deathEvents/背包等基準點全部重設),
          //   途中那段的怪組不會混進本島的殺速樣本——這正是「途中不快轉」原本要保護的東西。
          //   lastLv 要一起對齊:途中升級時沒人維護它(下面那段有 fastEligible 守門),不對齊的話進快速段第一個事件就判成 levelup 重取樣。
          if (oblWaitIsland && mapState && mapState.current === 'oblivion_island') {
            oblWaitIsland = false;
            if (totalTicks - done >= FAST_SAMPLE_TICKS + FAST_MIN_REMAIN) {
              fastEligible = true; lastLv = player.lv;
              if (!tryOffStatsCache()) {
                fastWhy = 'sampling'; sampleGrew = false; sampleEnd = done + FAST_SAMPLE_TICKS; beginSample(done);
                console.info('[AFK] 🏝️ 已抵達遺忘之島本島:過場結束,開始取樣評估快速結算。');
              }
            }
          }
          if (fastEligible && !fastOff) {   // 取樣段:記錄最低血量+「場上有怪」拍數(純戰鬥耗時)+死亡事件數(AOE 同拍多殺=1 事件),窗滿就評估要不要切快速
            if (mapState.mobs.some(function (m) { return m && !m._dead; })) busyTicks++;
            var _ks = tallySum(killTally);
            if (_ks > _prevKillSum) { deathEvents++; _prevKillSum = _ks; }
            var _hpP = (player.mhp > 0) ? (player.hp / player.mhp) : 1;
            if (_hpP < sampleMinHp) sampleMinHp = _hpP;
            // 🤝 傭兵也算進血量門檻(還站著的才算;倒地的照線上規則留在地上):快速段不模擬任何人的 HP 軌跡,
            //   線上會把傭兵慢慢磨倒的圖,要靠取樣這段真模擬撐過門檻才放行快轉——否則只有隊長安全就快轉,傭兵的危險被跳過。
            if (!player.classicMode) {
              var _al = GiranPartyView.combatAllies();
              if (_al) for (var _ai = 0; _ai < _al.length; _ai++) {
                var _a = _al[_ai];
                if (!_a || _a._downed || !(_a.mhp > 0)) continue;
                var _ap = (_a.curHp || 0) / _a.mhp;
                if (_ap < sampleMinHp) sampleMinHp = _ap;
              }
            }
            if (player.lv !== lastLv) lastLv = player.lv;   // 取樣中升級:樣本自然涵蓋新戰力,不需特別處理
            if (done >= sampleEnd) {
              if (totalTicks - done >= FAST_MIN_REMAIN) evalSample();
              else { fastOff = true; fastWhy = 'short-remain'; }   // 剩太少,全模擬跑完就好
            }
          }
          if (isKing && !kingLeftRoom && mapState && mapState.current !== huntMap) kingLeftRoom = true;   // 鑰匙用完→原作已把人傳出軍王之室
          if(useHuntOrders&&mapState.current.startsWith('town_')){orderTown=mapState.current;fastWhy='hunt-home';break;}
          if (climbSegs) {
            var nf = state.prideFloor || 0;
            if (nf !== segFloor) {   // 樓層變了(爬上去或攀登結束)→ 結算剛剛那一層
              var sNow = snapshot();
              climbSegs.push(climbSegDelta(segFloor, segStart, sNow));
              segStart = sNow; segFloor = nf;
            }
          }
        }
        _sliceDone(performance.now() - t0, _fastEvents > _evBefore);   // ⏱ 切片耗時分佈(卡頓的指紋)＋背包峰值
        if (withOverlay) updateOverlay(done / totalTicks, done, totalTicks, _scale ? _scaleFull : 0);
        // 💾 分段檢查點(見上方宣告):間隔依結算長短動態;壓縮 Worker 還沒消化完就先跳過(背壓,
        //    避免多份數 MB 存檔字串同時堆在記憶體),但拖過 CKPT_MAX_MS 一定補存一次。
        if (timing && timing.closeTs && done > 0 && !player.dead && state.running) {
          var sinceCkpt = performance.now() - _ckptLastMs;
          if (sinceCkpt >= CKPT_MAX_MS || (sinceCkpt >= CKPT_MS && !lzBacklog())) doCheckpoint();
        }
        var _pt0 = performance.now();
        await pace(sliceMs);   // 前景 rAF / 背景 Worker 溫和節拍(切走也續算)
        _paceMs += performance.now() - _pt0;   // ⏱ 這段是「等畫面更新」不是計算;分頁切到背景時會暴增
        // 「長按放棄剩餘收益」按滿 HOLD_MS → 設旗標跳出(已算到的收益本就累積保留,等同撞死即停)
        if (_holdStart && (performance.now() - _holdStart) >= HOLD_MS) _abortCatchup = true;
      }
    } catch (e) {
      // ⚠ 例外＝結算就此中止,收益只算到中斷處(常常是 0 分鐘)。只寫 console 的話手機玩家永遠看不到,
      //   畫面上只剩一句「離線掛機 0 分鐘」,死因無從查起 → 留到摘要後印在日誌上(結算期間 logSys 靜音,此處印不出來)。
      _runErr = e;
      console.error('[AFK] 離線補跑發生例外，已中止:', e);
    } finally {
      _saveSquelch = false;   // ⚡ 迴圈結束(完成/死亡/例外)即解除擋板:落點/結算尾的 saveGame 要照常運作
      killTicker();   // 補跑結束(完成/死亡/例外)→ 關掉背景節拍器 Worker,不殘留
      _ckptNow = null;   // 解除「切到背景先存一次」的鉤子(閉包已失效)
      // ⏱ 解除本輪的背景計時監聽:不解的話每結算一次就疊一個,而且會把之後的背景時間算到舊那筆頭上
      try { document.removeEventListener('visibilitychange', _visHandler); } catch (e) {}
      if (_hiddenAt) { _hiddenMs += performance.now() - _hiddenAt; _hiddenAt = 0; }
      settleDeadMobs();
    }

    scaleStop(_scale);
    if (_scale && !died && !player.dead && !_runErr && !_abortCatchup && !orderTown && done >= SCALE_REAL_TICKS && _scaleFull > done) {
      try { _scaling = true; try { scaleApply(_scale, before, (_scaleFull - done) / done); scaleSellReady(); } finally { _scaling = false; } done = _scaleFull; totalTicks = _scaleFull; fastWhy = 'scaled'; } catch (e) { console.warn('[AFK] scale', e); }
    }
    var after = snapshot();
    var oblEndMap = isObl ? (mapState && mapState.current) : null;   // 落點前先記下旅程實際結束地圖(死亡會被改成村莊,先存起來給摘要用)
    // 攀登:封最後一段(還停在某層 → 用該層;已結束則 segFloor 已是 0,改記在最後到過的真實樓層)
    if (climbSegs && segFloor > 0) climbSegs.push(climbSegDelta(segFloor, segStart, after));

    // 結算後落點:陣亡(或拿不到狩獵圖)→ 回村莊甦醒;存活 → 接回原本掛機的位置繼續掛。
    // 回狩獵圖前先補滿 HP/MP(等同「甦醒」),避免一上圖就低血暴斃。
    if (died) { try { delete player._offStats; } catch (e) {} }   // 💾 撞死 → 這套統計不可信(快取簽章代表的配置會死),清除、下次照常取樣
    player.dead = false;
    if (isClimb) {
      if (died) {
        // 撞死即停:比照原作 revive() 的「塔中死亡回城」——排名先依目前樓層結算,再結束攀登、回村
        try { if (state.prideClimb && state.prideRanked && typeof prideRecord === 'function') prideRecord(state.prideFloor || 2); } catch (e) {}
        state.prideClimb = false; state.prideRanked = false; state.prideFloor = 0;
        gotoMap(homeTown());
      } else if (state.prideClimb) {
        // 存活且仍在攀登 → 補滿 HP/MP,回到目前樓層(補跑期間可能已往上爬)繼續
        try { if (player.mhp) player.hp = player.mhp; if (player.mmp) player.mp = player.mmp; } catch (e) {}
        state.ff = prevFf0; state.inTick = prevInTick0;   // 攀登存活:先還原 ff,enterPrideFloor 才會渲染戰鬥畫面
        enterPrideFloor(state.prideFloor || 2);
      } else {
        // 攀登於補跑期間自然結束(爬到頂被原作結算)→ 落到村莊
        gotoMap(homeTown());
      }
    } else if (isObl) {
      if (died) {
        // 撞死即停:比照原作 revive() 的「旅程中死亡回村並結束旅程」
        state.oblivion = null; state._oblivionAdvance = false;
        gotoMap(homeTown());
      } else {
        // 存活 → 補滿 HP/MP,留在島上(補跑期間可能已從途中進到本島)續掛;state.oblivion 維持不動,saveGame 後由 stamp 續記旅程
        try { if (player.mhp) player.hp = player.mhp; if (player.mmp) player.mp = player.mmp; } catch (e) {}
        state.ff = prevFf0; state.inTick = prevInTick0;   // 先還原 ff,enterOblivionMap 才會渲染戰鬥畫面
        enterOblivionMap(mapState.current);
      }
    } else if(orderTown){
      gotoMap(orderTown);
    } else if (!died && huntMap) {
      // 🔧 軍王之室:只有「補跑期間真的因鑰匙用完被原作傳回村(kingLeftRoom)」才把落點放村莊。
      //   不要只看「背包 0 鑰匙」——用最後一把鑰匙進場(進場即扣→0 鑰匙)、軍王還沒打死就短暫離線回來的人,
      //   應留在房內續打,不能因「0 鑰匙」被誤傳回村。
      if (isKing && kingLeftRoom) {
        gotoMap(homeTown());
      } else {
        try { if (player.mhp) player.hp = player.mhp; if (player.mmp) player.mp = player.mmp; } catch (e) {}
        gotoMap(huntMap);
      }
    } else {
      gotoMap(homeTown());
    }
    if (state.ff !== prevFf0) { state.ff = prevFf0; state.inTick = prevInTick0; }   // 還原 ff(攀登存活分支上面已還原 → 此處不動作)
    if (fastWhy === 'twisted-fee') TwistedSpace.reportFeeReturn();
    wallHoldsRestore();   // ⏳ 還原追蹤／追殺的原到期時間(見補跑開頭;一定要在下方 saveGame 之前)
    // 🗑️ 補跑期間自動賣出被節流(見 installOfflineHooks),收尾強制跑一次,免得最後一段的廢品沒賣到
    try { if (typeof window.__afkAutoSellFlush === 'function') window.__afkAutoSellFlush(); } catch (e) {}

    // 重啟 live loop(startGameTimers 內含去重,且重設 _loopLast=null → 不會把結算花掉的真實秒數再補一次)
    try { startGameTimers(); } catch (e) {}

    // 持久化離線收益(否則玩家在下次自動存檔前重載會丟失);saveGame 同時會蓋上新時間戳
    try { if (typeof saveGame === 'function') saveGame(); } catch (e) {}

    var kingInfo = null;
    if (isKing) {
      var kingKeysUsed = Math.max(0, kingKeysBefore - countKingKeys());
      kingInfo = { keysUsed: kingKeysUsed, kills: kingKeysUsed + (kingLeftRoom ? 1 : 0), depleted: kingLeftRoom };
    }
    if (_giDefer) { window.gainItem = _giDefer; _giDefer = null; }   // ⚡ 還原 gainItem(解除強制 deferUi);之後的獲得恢復即時排序/重繪
    try { if (typeof autoSortInventory === 'function') autoSortInventory(); } catch (e) {}   // 結算期間跳過的背包排序,在此統一補一次(內含玩家開關與節流判斷)
    if (climbSegs && climbSegs.length) summarizeClimb(climbSegs, done, died, totalTicks);   // 攀登:逐層摘要
    else summarize(before, after, done, died, (isObl && oblEndMap) ? oblEndMap : huntMap, kingInfo, totalTicks);   // 遺忘之島:用實際結束地圖顯示地圖名;軍王之室:附帶擊敗輪數/鑰匙消耗摘要
    // ⏱ 結算耗時（＋真模擬/快速事件組成）不再印進遊戲日誌／console，改存進離線掛機紀錄（見 buildHistRec 的 settleMs/simTicks/fastEvents），平常不顯示。
    if (_runErr) {   // 結算中途拋例外 → 把死因印出來(見上方 catch);沒這行的話玩家只看得到「離線掛機 0 分鐘」,完全不知道發生什麼事
      var _eEsc = function (s) {var __pi=__P.e(3765);try{ return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }finally{__P.x(__pi)}};
      var _eMsg = _eEsc((_runErr && _runErr.message) ? _runErr.message : _runErr);
      var _eStack = (_runErr && _runErr.stack) ? String(_runErr.stack) : '';
      var _eAt = _eStack.split('\n').slice(1, 4).map(function (s) { return s.trim(); }).filter(Boolean);   // 印 3 層:只印 1 層時看不出是「誰」被改壞的
      // 🕵️ 第三方腳本判定:遊戲(含全部外掛)都是同源載入的一般 <script>,堆疊不會出現 extension:// 或
      //   「eval at …」這種來源。出現就代表有瀏覽器擴充／使用者腳本(油猴之類)改寫了遊戲函式——常見手法是
      //   拿 fn.toString() 重新 eval 一份,那份會**掉光閉包**,於是任何 monkey-patch 的 wrapper 一被呼叫就噴
      //   「xxx is not defined」。這種只有玩家自己停用得掉,叫他回報給作者只會把他導向錯的地方。
      //   (2026-07-29 兩名玩家回報:第三方 gmRebindFn 重綁了 afk-training 包住的傭兵受擊函式 → 結算第一拍就中斷。)
      //   **只認最上面那一層**(＝真正丟出錯誤的那行是誰的),不掃整條堆疊:堆疊底部是「誰呼叫的」,
      //   那裡出現外來框架很正常(主控台、自動化工具都算),拿它判會把我方的真 bug 說成第三方——
      //   而那比漏判更糟:玩家就不回報了,我們什麼都不知道。誤判方向要偏向「當成我們的錯」。
      var _foreign = false;
      try {
        var _o = location.origin, _top = _eAt[0] || '';
        _foreign = /extension:\/\//i.test(_top) || (_top.indexOf('eval at ') >= 0 && _top.indexOf(_o) < 0);
      } catch (e) {}
      try {
        if (typeof logSys === 'function') logSys('<span class="text-red-400 font-bold">⚠ 離線結算中斷：' + _eMsg + '</span>'
          + (_eAt.length ? '<br><span style="color:#94a3b8;font-size:.85em;">' + _eAt.map(_eEsc).join('<br>') + '</span>' : '')
          + '<br><span style="color:#94a3b8;font-size:.85em;">收益只結算到中斷前。'
          + (_foreign
            ? '偵測到<b>瀏覽器擴充／使用者腳本</b>（油猴之類）改寫了遊戲函式，是它讓結算中斷的，不是遊戲本身的問題。請先停用那類腳本再重新載入。'
            : '請把這段訊息回報給作者。')
          + '</span>');
      } catch (e) {}
    }
    if (_abortCatchup) {   // 玩家長按放棄:標一句「已略過剩餘」(收益只算到放棄當下,剩餘時間不再結算、不會重算)
      var _skipMin = Math.max(0, Math.round((totalTicks - done) * TICK_MS / 60000));
      try { if (typeof logSys === 'function') logSys('<span style="color:#fca5a5;font-weight:bold;">⏭ 已放棄剩餘約 ' + _skipMin + ' 分鐘的離線收益（你提前結束了結算）。</span>'); } catch (e) {}
    }

    // 📜 寫離線掛機歷史紀錄(僅在「有 timing(真實離線)且真的結算了 done>0 tick」時記;debug forceCatchup 無 timing → 不記)
    //   與檢查點共用 buildHistRec/recordHistory:同 closeTs 覆寫 → 檢查點寫的「進行中」版本在此被最終版取代。
    try {
      if (timing && timing.closeTs && done > 0) recordHistory(buildHistRec());
    } catch (e) { console.warn('[AFK] 寫離線紀錄失敗:', e); }
    try { if (typeof updateUI === 'function') updateUI(); } catch (e) {}
    try { if (typeof renderTabs === 'function') renderTabs(true); } catch (e) {}

    } catch (eRun) {   // 🛡️ 結算流程例外:已結算的收益由檢查點/期間的 saveGame 保留,絕不讓旗標卡死
      console.error('[AFK] 離線結算發生例外，已中止:', eRun);
      try { if (typeof logSys === 'function') logSys('<span class="text-red-400">離線結算發生錯誤而提前中止，已保留結算到目前為止的收益。</span>'); } catch (e2) {}
    } finally {
      killTicker();                                        // 冪等:正常路徑內層 finally 已關過
      _saveSquelch = false;                                // 保險:例外路徑也不可讓 saveGame 擋板卡住(否則之後線上全部存不了檔)
      if (_giDefer) { window.gainItem = _giDefer; _giDefer = null; }   // 保險:例外路徑也要還原 gainItem(正常路徑已還原 → 此處不動作)
      killTally = null; gainTally = null;                  // 回到「線上不計數」狀態
      window.__afkKillTally = null; window.__afkGainTally = null;
      try { if (_perfSeg && _perfSeg.done) _perfSeg.done(); } catch (e4) {}   // ⏱ 分段計時一定要拆(例外路徑也是):留著會讓線上每次存取 localStorage 都多繞一層
      if (prevFf0 !== undefined && state.ff !== prevFf0) { state.ff = prevFf0; state.inTick = prevInTick0; }   // 例外時的保險還原(正常路徑已還原 → 此處不動作)
      try { if (typeof startGameTimers === 'function') startGameTimers(); } catch (e3) {}   // 內含去重,正常路徑已重啟 → 無事
      removeOverlay();
      catchingUp = false;   // 先解旗標再 stamp(stamp 在 catchingUp 期間一律跳過)
      stamp();
    }
  }

  // 載入後決定要不要結算離線。preMap/preTs 由 loadGame 開頭的 offlinePreLoad() 在「回村甦醒之前」擷取——
  // 因為 loadGame 會在村莊甦醒(內部呼叫 changeMap → offlineStamp),會把 afk_map/afk_ts 覆寫成
  // 現在(村莊),晚讀就拿不到真正的離線狀態。
  function maybeCatchup(preMap, preTs, prePride, preObl) {var __pi=__P.e(3766);try{
    if (!validSlot() || !state || !state.running) return;
    var last = preTs;
    var savedMap = preMap;   // afk_map 缺值的後備讀圖已在 offlinePreLoad 做掉(必須趁 blob 未被回村甦醒的存檔蓋掉前讀,這裡太晚)
    var isClimb = !!(prePride && prePride.climb && !prePride.ranked);   // 排名挑戰不自動續(防重載刷分/閃死),只續一般攀登
    var isObl = !!(preObl && preObl.phase && typeof enterOblivionMap === 'function');   // 🏝️ 上次在遺忘之島旅程中(島/途中):同攀登,還原旅程並接回島上續掛
    if (isObl && !savedMap) savedMap = (preObl.phase === 'island') ? 'oblivion_island' : 'oblivion_travel';   // afk_map 缺值時用旅程階段推地圖
    var now = Date.now();
    // ⚠ 這裡「不可」先 stamp:結算完成前錨點必須停在 closeTs——先蓋成「現在」的話,結算一被中斷
    //   (關頁/重整/PWA 被系統殺)整段離線時間就此蒸發(2026-07-10 修)。略過結算的情況由 5 秒心跳自然接手蓋新錨點。
    if (prePride && prePride.climb && prePride.ranked) {
      // 排名挑戰:依原作設計「重載＝回城放棄該次排名」,不自動續(心跳 stamp 會把 game-screen 開啟後的非攀登狀態清掉攀登旗標)
      console.info('[AFK] 上次在傲慢之塔排名挑戰中：依設計不自動續(重載＝回城、該次排名作廢)。');
      skipNote('上次在傲慢之塔「排名挑戰」中：依設計重載＝回城、該次排名作廢，不結算離線收益。');
      return;
    }
    if (savedMap === 'rift_battle') {
      // 🌀 時空裂痕:時間排名挑戰(停留越久排名/獎勵越高、每 5 分鐘強制頭目逐漸把你打死)。
      //   非選單地圖(enterRiftMap 進場、不走 changeMap)、state.riftRun 在暫態 state 上不存檔 → reload 一律已回村。
      //   離線自動續＝刷排名/刷獎勵 exploit;比照排名攀登,離線不續、不結算(等同原作「中途離開＝該次作廢」)。
      //   若不擋:savedMap='rift_battle' 非 town_/非攻城 → 會被當一般圖跑 gotoMap('rift_battle'),
      //   但它不是選單地圖 → setMapSelectors 設不上 → mapState.current 變空 → 空轉、收益歸零(同遺忘之島舊雷)。
      console.info('[AFK] 上次在時空裂痕(時間排名挑戰)中：依設計不自動續、不結算離線收益。');
      skipNote('上次在「時空裂痕」中：時間排名挑戰依設計不結算離線收益（該次挑戰已作廢）。');
      return;
    }
    if (savedMap === 'afk_dummy') {
      // 🥊 木人場(afk-training 外掛):打不死的木人、純測 DPS,沒有經驗/掉落/金錢。關在木人場時 afk_map 戳成 afk_dummy
      //   → 離線一律不結算(本來就沒收益可算);重開後 loadGame 強制回村(setMapSelectors+changeMap(true)),假地圖/假怪都被覆蓋。
      console.info('[AFK] 上次在木人場(測 DPS)中：不結算離線收益。');
      skipNote('上次在木人場（測 DPS）：木人無獎勵，離線期間無收益。');
      return;
    }
    // 🌑 黑暗妖精聖地兩間純 BOSS 房（吉爾塔斯／冥皇丹特斯）：比照「離線＝線上照跑」，照常結算——
    //   離線每次 BOSS 復活照線上規則扣 1 入場道具（死亡騎士之書／吉爾塔斯的封印，見 js/03 sanctBossRespawnCharge），
    //   扣光後被踢回長老會議廳、後續時間自然空轉停止。等於「你人在裡面掛機」的相同結果，不再特別排除。
    if (!last) {
      // 沒有舊時間戳(外掛剛裝 / 全新角色)→ 不結算離線收益;但若上次在攀登/遺忘之島,仍要把人帶回原地(零補跑)
      if (isClimb || isObl) runCatchup(0, false, savedMap, prePride, preObl);
      return;
    }
    var gap = now - last;
    // 不設「近期活躍就略過」的鎖:重新整理也照常結算那一小段 → 配合存活回原狩獵圖,刷新不會被丟回村莊。
    // 攀登/遺忘之島不受「村莊/攻城」這兩道略過閘:它本來就不是村莊/攻城圖,且即使 gap≈0(立即重整)也要把人放回原地續掛。
    if (!isClimb && !isObl) {
      // 🧑‍🤝‍🧑 受僱傭兵：上游把傭兵鎖在安全區、不能自行掛機（線上也一樣）→ 一進來就跳過，不進 runCatchup。
      //   放在村莊閘之前＝就算離線錨點還凍在上一張狩獵圖，也不會白跑 24h、更不會誤發掛機收益（經驗改由待領帳本領）。
      //   用不走 2 秒記憶的 currentRoleIsMercenary（memo 可能殘留剛切換前的角色值），try 包底＝偵測失敗就照常往下走。
      var _asMerc = false;
      try { _asMerc = (typeof currentRoleIsMercenary === 'function') && currentRoleIsMercenary(); } catch (e) {}
      if (_asMerc) {
        console.info('[AFK] 受僱傭兵：被鎖在安全區、不自行掛機，略過離線結算。');
        skipNote('這隻角色目前受僱為其他角色的傭兵，無法自行掛機，想恢復離線掛機請先解散傭兵身分。');
        return;
      }
      if (!savedMap || savedMap.indexOf('town_') === 0) {
        console.info('[AFK] 關閉時位於村莊/無有效地圖，無離線戰鬥收益。');
        skipNote('上次關閉時人在村莊/安全區（' + (savedMap ? mapName(savedMap) : '無地圖') + '），離線期間沒有戰鬥收益。要離線掛機請先前往狩獵地圖再關閉遊戲。');
        return;
      }
      if (typeof isSiegeArea === 'function' && isSiegeArea(savedMap)) {
        console.info('[AFK] 關閉時位於攻城區，略過離線結算。');
        skipNote('上次關閉時位於攻城區：攻城戰不結算離線收益。');
        return;
      }
      // 🛡️ 通用保險:地圖不在 DB.maps(無怪池可撈)→ 一律略過,不硬跑(避免空轉)。
      //   涵蓋未來「還沒補邏輯的新特殊戰場」(時空裂痕式暫態戰場等)。隱藏狩獵區域在 DB.maps,不受影響、照常結算。
      if (typeof DB !== 'undefined' && DB.maps && !DB.maps[savedMap]) {
        console.info('[AFK] 上次地圖「' + savedMap + '」非標準狩獵圖(不在 DB.maps)，離線略過以免空轉。');
        skipNote('上次所在的「' + mapName(savedMap) + '」屬特殊戰場，不支援離線結算。');
        return;
      }
    }

    var ms = Math.min(gap, CAP_MS);
    var ticks = Math.floor(ms / TICK_MS);
    // 次元裂縫：離線不算侵蝕；12-02 Ping 改成全額（原 11-07 規則只算一半時間）
    if (ticks <= 0 && !isClimb && !isObl) return;   // 一般圖 gap≈0 直接 no-op;攀登/遺忘之島 gap≈0 仍要回到原地(ticks=0 補跑空轉,落點會 enterPrideFloor/enterOblivionMap)
    runCatchup(Math.max(0, ticks), ticks > OVERLAY_MIN_TICK, savedMap, prePride, preObl, { closeTs: last, loginTs: now });   // timing → 供寫離線歷史紀錄(done>0 才會真的記)
  }finally{__P.x(__pi)}}

  // ----- 核心掛點(loadGame / saveGame / changeMap 直呼;2026-07-10 起不再 monkey-patch) -------
  // 蓋錨點:js/13 saveGame 與 js/11 changeMap 的結尾呼叫(「切圖後馬上關瀏覽器」時 5 秒心跳來不及,由 changeMap 當下記錄)
  window.offlineStamp = stamp;
  // js/13 loadGame 開頭呼叫:必須在「回村甦醒(內部 changeMap → offlineStamp 覆寫 afk_map/afk_ts/afk_pride)」之前擷取上次離線狀態
  window.offlinePreLoad = function () {var __pi=__P.e(3767);try{
    var map = readMap();
    // 後援:舊資料沒有 afk_map → 現在(loadGame 一開頭)就從存檔 blob 補讀所在地圖。
    //   ⚠ 一定要在這裡讀、不能等到 maybeCatchup:載入流程的「回村甦醒」會觸發存檔
    //   (mercBankAlliesAtTown 傭兵入庫時 saveGame),blob 的所在地圖屆時已被蓋成村莊,
    //   晚讀會誤判「關閉時人在村莊」而跳過整段離線結算(2026-07-10 踩過)。
    if (!map) {
      try {
        var _u = (typeof _saveUnwrap === 'function' && typeof _lzGet === 'function') ? _saveUnwrap(_lzGet('lineage_idle_save_' + currentSlot)) : null;
        var _pj = (_u && _u.payload) ? JSON.parse(_u.payload) : null;
        map = (_pj && _pj.ms && _pj.ms.current) || '';
      } catch (e) {}
    }
    return { map: map, ts: readTs(), pride: readPride(), obl: readObl() };
  }finally{__P.x(__pi)}};
  // js/13 loadGame 成功載入(state.running=true 之後)呼叫:決定要不要結算離線
  window.offlineAfterLoad = function (pre) {var __pi=__P.e(3768);try{
    if (!pre || player?.dead) return;
    try { maybeCatchup(pre.map, pre.ts, pre.pride, pre.obl); } catch (e) { console.warn('[AFK] offlineAfterLoad error:', e); }
  }finally{__P.x(__pi)}};

  // 📜⚡ 擊殺/獲得計數:js/05 killMob、js/08 gainItem 直接讀 window.__afkKillTally/__afkGainTally
  //   (只在結算期間指向 killTally/gainTally 同一物件,平時 null → 熱路徑只多一次 truthy 判斷、零累計開銷)。
  window.__afkKillTally = null;
  window.__afkGainTally = null;

  // 時空裂痕/排名攀登的入口**沒有**「不支援離線」提示:上游核心(renderRiftEntrance/renderPrideEntrance)自己不寫,
  //   我方也不包 wrapper 注入 → 玩家只在離線回來時看到 maybeCatchup 那兩段 skipNote。要補提示得另開外掛 wrapper。

  // ----- 心跳 + 關閉前蓋章 -------------------------------------------------
  setInterval(function () {var __pi=__P.e(3769);try{
    if (validSlot() && state && state.running) stamp();
  }finally{__P.x(__pi)}}, HEARTBEAT_MS);
  window.addEventListener('beforeunload', stamp);
  window.addEventListener('pagehide', stamp);

  // ----- ⏩ 背景欠太多 → 改交給離線結算（玩家 2026-11-12：休眠掛網整晚，起床補跑還要兩個多小時）-----
  //   分頁在背景（或螢幕關掉、電腦省電）時，瀏覽器把遊戲壓到每秒、甚至每分鐘才跑一次，時間越欠越多。
  //   回到畫面時核心會逐 tick 補跑（js/03 gameLoop），長時間要等很久；離線結算（runCatchup）有「先取樣、再逐殺快轉」，
  //   同一段時間快很多，而且有檢查點、結算摘要。欠超過 HANDOVER_MS 就把剩下的時間交給它。
  //   跟關掉遊戲再打開的離線結算同一套規則；不適合快轉的地方（攀登、遺忘之島、時空裂痕、木人場、攻城、
  //   次元裂縫、非狩獵圖、受僱傭兵）照舊由核心逐 tick 補跑。
  var HANDOVER_MS = 15 * 60 * 1000;   // 12-01 比例結算關掉，回到原本的 15 分鐘
  function handoverMap() {var __pi=__P.e(3770);try{
    try {
      if (!state || !state.running || !player || player.dead) return '';
      if (state.prideClimb || state.oblivion || state.riftRun) return '';
      var m = (typeof mapState !== 'undefined' && mapState && mapState.current) || '';
      if (!m || m.indexOf('town_') === 0 || m === 'rift_battle' || m === 'afk_dummy') return '';
      if (typeof DB === 'undefined' || !DB.maps || !DB.maps[m]) return '';
      if (typeof isSiegeArea === 'function' && isSiegeArea(m)) return '';
      // 12-02（Ping：手機發燙、回來只補一小段）：次元裂縫原本不交接 → 回到畫面時由核心逐拍重跑整段（手機要跑幾十分鐘、全程滿載），
      //   而且前景重跑會吃侵蝕、撞死就停。改成跟一般圖一樣交給離線結算快轉；時間照背景欠的全額補，與原本背景照跑的收益一致。
      if (typeof currentRoleIsMercenary === 'function' && currentRoleIsMercenary()) return '';
      return m;
    } catch (e) { return ''; }
  }finally{__P.x(__pi)}}
  function tryHandover() {var __pi=__P.e(3771);try{
    try {
      if (catchingUp || document.hidden || !validSlot()) return false;
      var debt = coreLagMs();
      if (debt < HANDOVER_MS) return false;
      var m = handoverMap(); if (!m) return false;
      var ticks = Math.floor(Math.min(debt, CAP_MS) / TICK_MS);
      if (typeof _ffCancelScheduledLoop === 'function') _ffCancelScheduledLoop();
      if (typeof _ffAcc !== 'undefined' && _ffAcc && typeof _ffFinishCatchup === 'function') _ffFinishCatchup();   // 核心已補的那一段先收尾（摘要、存檔）
      _tickDebt = 0;
      var now = Date.now();
      console.info('[AFK] 背景欠 ' + Math.round(debt / 60000) + ' 分鐘 → 改用離線結算（快轉）');
      var closeTs = now - ticks * TICK_MS;
      runCatchup(ticks, true, m, null, null, { closeTs: closeTs, loginTs: now, source:'background' });
      return true;
    } catch (e) { console.warn('[AFK] handover', e); return false; }
  }finally{__P.x(__pi)}}
  document.addEventListener('visibilitychange', function () {var __pi=__P.e(3772);try{ if (!document.hidden) setTimeout(tryHandover, 50); }finally{__P.x(__pi)}});
  setInterval(tryHandover, 1000);   // 螢幕喚醒但分頁一直在前景（沒有 visibilitychange）時也接得到

  // ----- 除錯介面 ----------------------------------------------------------
  window.__afk = {
    version: '2.0.0',   // 2.x=核心版(js/offline.js);1.x=外掛版(afk-offline.js,已退役)
    capHours: CAP_HOURS,
    handover: tryHandover,   // 背景欠太多 → 改交給離線結算（測試用）
    stamp: stamp,
    readTs: readTs,
    mapName: mapName,   // 對外:地圖 id→中文名(供 afk-mobile 在匯入頁顯示「掛在哪張地圖」)
    // 對外:結算是否進行中。結算迴圈是非同步的(每個檢查點讓出主執行緒),期間「換掉 currentSlot/player」
    //   會讓剩下的 tick 與錨點推進算到新角色頭上 → 任何「就地換角」都必須先問這個(afk-mobile 換角在用)。
    busy: function () { return catchingUp; },
    histKey: histKey,   // 對外:目前角色的離線紀錄 key(供 afk-history)
    fastWhyText: fastWhyText,   // 對外:離線紀錄的 fastWhy 代碼→中文(供 afk-history／afk-diag 顯示,對照表只留這一份)
    setCkptMs: function (ms) {var __pi=__P.e(3773);try{ CKPT_MS = Math.max(200, +ms || 5000); }finally{__P.x(__pi)}},   // 🧪 測試用:縮短檢查點間隔(驗「結算中斷只丟尾段」)
    forceCatchup: function (mins, noFast) {var __pi=__P.e(3774);try{ _forceNoFast = !!noFast; runCatchup(Math.floor((mins || 60) * 60000 / TICK_MS), true, (typeof mapState !== 'undefined' && mapState && mapState.current) || ''); }finally{__P.x(__pi)}}   // 帶當前地圖,否則 gotoMap(undefined) 空轉零收益;noFast=true 強制全模擬(A/B 用)
  };

  // ═══ 外掛化掛點:自己 monkey-patch 上游原版核心(取代舊「核心直呼」;上游沒這些鉤子) ═══
  //   saveGame/changeMap 尾端蓋錨點;loadGame 前後擷取+結算;killMob/gainItem 結算期間計數。
  //   全部保留原函式並 apply(),關掉本外掛(上方 gate return)則核心完全原版。
  (function installOfflineHooks() {var __pi=__P.e(3794);try{
    if (typeof saveGame === 'function') {
      var _save = saveGame;
      window.saveGame = function () {var __pi=__P.e(3775);try{
        if (_saveSquelch) return;   // ⚡ 結算迴圈期間擋核心逐殺存檔(頭目擊殺後 saveGame 無 ff 守衛);檢查點/結算尾經 doCheckpoint 放行
        var r = _save.apply(this, arguments); try { stamp(r !== false); } catch (e) {} return r;   // 12-01：存檔成功一定推進錨點（見 stamp）
      }finally{__P.x(__pi)}};
    }
    if (typeof changeMap === 'function') {
      var _cm = changeMap;
      window.changeMap = function () {var __pi=__P.e(3776);try{ var r = _cm.apply(this, arguments); try { stamp(); } catch (e) {} return r; }finally{__P.x(__pi)}};
    }
    // ⚡ 補跑熱點:純函式記憶化 + 補跑期間跳過白做的整理。
  //   全部只吃「同一個輸入 → 同一個答案」這條性質,所以地圖在補跑中換來換去(攀登逐層、遺忘之島途中→本島、
  //   軍王之室被傳回村)也不影響——快取的 key 就是輸入本身,不是「假設地圖不變」。
  function installFfPerfHooks() {var __pi=__P.e(3782);try{
    // 1) _saveUnwrap(raw):驗簽章要對整包 payload 算雜湊,而核心每殺一隻怪都重讀整包血盟狀態 → 同一份字串重複驗。
    //    純函式(同字串必同結果),用「最近 8 份字串」的小快取即可;回傳物件每次複製一份,避免呼叫端改到共用物件。
    if (typeof _saveUnwrap === 'function') {
      var _uw = _saveUnwrap, _uwKeys = [], _uwVals = Object.create(null), UW_MAX = 8;
      window._saveUnwrap = function (raw) {var __pi=__P.e(3777);try{
        if (typeof raw !== 'string' || raw.length < 64) return _uw.apply(this, arguments);
        var hit = _uwVals[raw];
        if (!hit) {
          hit = _uw.call(this, raw);
          _uwVals[raw] = hit; _uwKeys.push(raw);
          while (_uwKeys.length > UW_MAX) delete _uwVals[_uwKeys.shift()];
        }
        return { payload: hit.payload, signed: hit.signed, ok: hit.ok };
      }finally{__P.x(__pi)}};
    }
    // 2) _seedHash(str):純雜湊,被簽章/身分指紋反覆呼叫同一批字串
    if (typeof _seedHash === 'function') {
      var _sh = _seedHash, _shKeys = [], _shVals = Object.create(null), SH_MAX = 64;
      window._seedHash = function (str) {var __pi=__P.e(3778);try{
        if (typeof str !== 'string' || str.length < 32) return _sh.apply(this, arguments);
        if (!(str in _shVals)) {
          _shVals[str] = _sh.call(this, str); _shKeys.push(str);
          while (_shKeys.length > SH_MAX) delete _shVals[_shKeys.shift()];
        }
        return _shVals[str];
      }finally{__P.x(__pi)}};
    }
    // 3) isSiegeArea(地圖 id):純查表(SIEGE_OUTER_INNER 是常數清單),換圖只是查新 key
    if (typeof isSiegeArea === 'function') {
      var _isa = isSiegeArea, _isaVals = Object.create(null);
      window.isSiegeArea = function (v) {var __pi=__P.e(3779);try{
        var k = String(v);
        if (!(k in _isaVals)) _isaVals[k] = _isa.call(this, v);
        return _isaVals[k];
      }finally{__P.x(__pi)}};
    }
    // 4) pvpEnsureState():每次呼叫都把性向鎖(最多 200 筆)、復仇名單、社交私訊名單(最多 20 人 × 12 則)、
    //    擊殺密語(最多 20 筆)整包重新正規化一遍,而上游把它掛在「每次出怪」(js/03 spawnMob)與「每次擊殺」
    //    (pvpOnKillMob)上 → 24 小時結算被呼叫 12~16 萬次。清單全空時幾乎免費,一有內容就是結算的最大熱點。
    //    補跑期間用便宜簽章判斷「有沒有變」,沒變就跳過;非補跑一律照跑(線上行為不動)。
    //    🚨 簽章只能放 O(1) 又代表「結構真的變了」的東西(清單長度)。
    //    ⚠ 性向值(alignmentValue)絕對不可放進簽章:每殺一隻普通怪它就 +1(js/03 pvpChangeAlignment(1)),
    //      放進去等於每殺一隻就 miss 一次,直到性向值撞到 ±32767 上限才會開始命中 —— 也就是清單有內容
    //      (被追殺過/有復仇名單/殺過白目玩家)時整晚都在重算,快取形同虛設。它在 pvpEnsureState 裡只是
    //      夾範圍,而每個寫入點自己都夾過了,所以命中時自己補一次即可。pvpOn 同理:靠 npcClanWarActive
    //      (自帶 2 秒快取)當場問,不靠簽章,否則補跑中途被 NPC 血盟宣戰會漏掉開紅。
    if (typeof pvpEnsureState === 'function') {
      var _pes = pvpEnsureState, _pesSig = null;
      window.pvpEnsureState = function () {var __pi=__P.e(3780);try{
        if (!(typeof state !== 'undefined' && state && state.ff && !state.ffSmall)) { _pesSig = null; return _pes.apply(this, arguments); }
        var sig;
        try {
          var sc = player.socialNpcContacts, rv = player.pvpRevengeList,
              tp = player.trollPlayers, kw = player.pvpKillWhispers;
          sig = (sc ? sc.length : -1) + '|' + (sc && sc[0] ? (sc[0].lastChatAt || 0) : 0)
              + '|' + (rv ? rv.length : -1) + '|' + (tp ? tp.length : -1) + '|' + (kw ? kw.length : -1);
        } catch (e) { sig = null; }
        if (sig != null && sig === _pesSig) {
          try {   // 跳過整包正規化,但「有語意」的兩件事照做
            if (typeof pvpClampAlignment === 'function') player.alignmentValue = pvpClampAlignment(player.alignmentValue);
            if (player.pvpOn === undefined) player.pvpOn = false;
            if (typeof npcClanWarActive === 'function' && npcClanWarActive(player)) player.pvpOn = true;
          } catch (e) {}
          return;
        }
        var r = _pes.apply(this, arguments);
        _pesSig = sig;
        return r;
      }finally{__P.x(__pi)}};
    }
    // 5) updateUI():核心那支在補跑期間本來就會早退(state.ff),但上游 js/28 的包裝**在呼叫核心之前**
    //    先跑 _pvpSyncTravelButtons()——純畫面同步(getElementById＋classList.toggle＋textContent),
    //    而 killMob 每殺一隻就叫一次 updateUI → 幾萬次全在改「補跑期間根本沒人看」的 DOM。
    //    CPU profile(6x 限速·8 小時結算)實測:整條 updateUI 鏈占 7.2%,而核心 updateUI 自己只有 0.1%
    //    ——那 7% 全是包裝層的畫面同步。補跑期間整條跳過。
    //    ⚠ 只認自家的 catchingUp(不是 state.ff):範圍縮到「離線結算」這一種,背景補跑/小補跑照原樣走。
    //    落點還原 ff 之後結算尾會再叫一次 updateUI(見 runCatchup 收尾),畫面不會停在舊狀態。
    if (typeof updateUI === 'function') {
      var _uui = updateUI;
      window.updateUI = function () {var __pi=__P.e(3781);try{ if (catchingUp) return; return _uui.apply(this, arguments); }finally{__P.x(__pi)}};
    }
    console.log('[AFK] ⚡ 補跑熱點快取已掛上(_saveUnwrap/_seedHash/isSiegeArea/pvpEnsureState/updateUI)');
  }finally{__P.x(__pi)}}

  // 🏴 NPC 血盟群戰:補跑期間不啟動(除非玩家開了「掛機期間遭遇玩家對戰」)。
  //   為什麼擋:群戰一開打,場上就持續補滿敵盟的**玩家型 NPC**——那是完整職業對戰,比打一般怪貴得多,
  //   而且會把快轉逼回全模擬。實測(6x 限速·同角色同圖·只改這一個條件):每事件成本從 194µs
  //   跳到數千~數十萬µs(變異很大,因為對手強弱每次不同)。這是唯一掃到會炸的角色狀態——
  //   追殺清單、血盟資料量、卡瑞任務道具、背包、傭兵、寵物都不會。
  //   為什麼當「規則」處理而不是硬修效能:攻城區、時空裂痕、排名攀登**本來就都排除在離線之外**,
  //   理由都是「那是玩家在場的即時對戰,不該自動幫他打」。群戰是同一類。
  //   代價(寫在開關說明裡讓玩家自己選):離線拿不到敵盟玩家的噴裝(10%~3%·遺物 0.001%)、
  //   血盟戰爭進度不推進。打贏群戰本身沒有獎勵(只有一句日誌),所以損失比想像中小。
  //   ⚠ 只有王族加入血盟並主動對 NPC 血盟宣戰才會遇到群戰 → 這條只影響那一小群玩家。
  if (typeof npcClanMaybeStartGroupBattle === 'function') {
    var _startGB = npcClanMaybeStartGroupBattle;
    window.npcClanMaybeStartGroupBattle = function () {var __pi=__P.e(3783);try{
      if (catchingUp && !chaseOn()) {
        // ⚠ 這裡不能直接 _gbBlocked++:本函式掛在**每次擊殺**上,無條件計數會變成「略過了兩萬次團戰」的胡說。
        //   照原作 v3.7.30 的「先骰再讀」同一招:先擲同一個機率,骰不中就跟原作一樣什麼都沒發生(不計數),
        //   骰中了才算「本來會開一場」。仍然完全跳過昂貴的血盟世界讀取,零成本。
        //   再加 _gbPossible(每次結算只算一次:玩家有沒有處於「會被開團」的處境)當閘,
        //   否則沒血盟/沒宣戰的玩家也會被通知「略過了 N 次團戰」,那是純雜訊。
        var _p = (typeof NPC_CLAN_GROUP_CHANCE !== 'undefined') ? NPC_CLAN_GROUP_CHANCE : 0.01;
        if (_gbPossible && Math.random() < _p) _gbBlocked++;
        return false;
      }
      return _startGB.apply(this, arguments);
    }finally{__P.x(__pi)}};
  }
  installFfPerfHooks();

  // 🗑️ 自動賣出在補跑期間節流:核心每 10 遊戲秒就把「整個背包」逐件跑一次規則判定(applyAutoSellRules)。
    //   12 小時補跑＝4,320 次全背包掃描,大背包(2000 件)在低階手機上這一項就佔掉結算時間的一半以上(6x 限速實測)。
    //   補跑期間改成每 AUTOSELL_CKPT_TICKS(5 遊戲分鐘)一次:賣出總量與金幣不變(規則的等待秒數本來就只有 60 秒,
    //   5 分鐘一輪照樣過門檻),只是賣出時點在「壓縮時間」裡稍晚——玩家看不到中間狀態。線上行為完全不動。
    if (typeof autoSellJunk === 'function') {
      var AUTOSELL_CKPT_TICKS = 3000;
      var _asj = autoSellJunk, _asjLastTick = -1e9;
      window.autoSellJunk = function (manual) {var __pi=__P.e(3784);try{
        if (catchingUp && !manual) {
          var t = (typeof state !== 'undefined' && state) ? (state.ticks || 0) : 0;
          if (t - _asjLastTick < AUTOSELL_CKPT_TICKS) return;   // 還沒到節流間隔 → 這次跳過(下一輪再賣,總量不變)
          _asjLastTick = t;
        }
        return _asj.apply(this, arguments);
      }finally{__P.x(__pi)}};
      // 收尾用:重設節流後跑一次「正常」自動賣(仍會先套規則、仍吃規則的延遲秒數;不是玩家的一鍵賣)
      window.__afkAutoSellFlush = function () {var __pi=__P.e(3785);try{
        _asjLastTick = -1e9;
        if (!player || player.autoSellOn === false) return;
        try { _asj.call(window); } catch (e) {}
      }finally{__P.x(__pi)}};
    }
    if (typeof loadGame === 'function') {
      var _load = loadGame;
      window.loadGame = function () {var __pi=__P.e(3786);try{
        var pre = null; try { pre = window.offlinePreLoad(); } catch (e) {}   // ⚠ 必須在原 loadGame(回村甦醒會蓋 afk_map)之前擷取
        var r = _load.apply(this, arguments);
        try { window.offlineAfterLoad(pre); } catch (e) { try { console.warn('[AFK] offlineAfterLoad error:', e); } catch (_) {} }
        return r;
      }finally{__P.x(__pi)}};
    }
    if (typeof killMob === 'function') {
      var _km = killMob;
      window.killMob = function (idx) {var __pi=__P.e(3787);try{
        var m0 = null; try { m0 = mapState.mobs[idx]; } catch (e) {}
        var live = !!(m0 && !m0._dead && m0.n);
        if (live && window.__afkKillTally) { try { window.__afkKillTally[m0.n] = (window.__afkKillTally[m0.n] || 0) + 1; } catch (e) {} }
        _killDepth++;
        try { var r = _km.apply(this, arguments); } finally { _killDepth--; }
        try { if (live && m0._dead && !_scaling) drateKill(); } catch (e) {}
        return r;
      }finally{__P.x(__pi)}};
    }
    if (typeof gainItem === 'function') {
      var _gi = gainItem;
      window.gainItem = function (id, cnt) {var __pi=__P.e(3788);try{
        if (_killDepth > 0 && _gainDepth === 0 && !_scaling && id) { try { drateGain(id, cnt == null ? 1 : cnt); } catch (e) {} }   // 只記掉落本身；拿到東西時順便合成出來的（巢狀 gainItem）不算，免得跟樣本重複
        if (window.__afkGainTally && id) { try { window.__afkGainTally[id] = (window.__afkGainTally[id] || 0) + (cnt == null ? 1 : cnt); } catch (e) {} }
        _gainDepth++;
        try { return _gi.apply(this, arguments); } finally { _gainDepth--; }
      }finally{__P.x(__pi)}};
    }
    // ── 背景分頁回前景:交回核心逐 tick 補跑(遊戲照跑),不走上游的一次結算 ──
    //   離線=關閉遊戲;分頁切背景遊戲照跑,回來把那段時間補回來——這是本外掛的前提,不是可調的偏好。
    //   上游 v3.7.17 把 visibilitychange/bfcache 從 queueCatchupMs 改成 settleBackgroundMs → offlineSettleCatchup
    //   (統計一次結算),但那套要靠上游自己的實戰取樣,而取樣鉤子正是補丁 8 讓位掉的 → 我方沒有 profile,
    //   它會走「沒有合格樣本」分支:只 _offlineAdvanceCombatTime(推進 state.ticks、扣光 buff/冷卻/藥水時間)、
    //   清掉 _tickDebt、然後零收益返回。實測背景 3 小時 = 收益 0,同期 afk-offline 結算為 1,733 萬金幣。
    //   → 改回 queueCatchupMs:核心補跑本來就有時間預算讓步(FF_BUDGET_MS)＋抽樣快轉(債>10 分鐘 1 抵 10),
    //     不會凍住分頁,也就是上游宣稱要避免的問題其實核心早就處理過了。
    if (typeof settleBackgroundMs === 'function' && typeof queueCatchupMs === 'function') {
      var _sbg = settleBackgroundMs;
      window.settleBackgroundMs = function (ms, reason) {var __pi=__P.e(3789);try{
        if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('offline')) return _sbg.apply(this, arguments);   // 關掉本外掛 → 完全回上游行為
        return queueCatchupMs(ms) || true;   // 回 true:讓核心當作「已受理」,不印那句「一次結算失敗」
      }finally{__P.x(__pi)}};
    }

    // ── ff 洩漏守衛(包核心全域,不動核心檔):補跑期間 sprite 幀凍結、戰鬥音效靜音 ──
    //   上游 8fps ticker 只看 document.hidden:補跑中照推玩家/傭兵 sprite 幀,受擊又是 HP-delta 驅動
    //   (補跑每拍都在扣血)→ 人物站在凍結畫面上狂播受傷動作;音效逐拍觸發、回前景全部疊在一起爆播(玩家回報)。
    //   sprite 用 ffSmall 放行小補跑(≤2秒前景微卡頓,否則正常遊玩偶爾停格);音效連小補跑也靜音(疊音更煩)。
    ['_playerMorphApply', '_allySpritesApply'].forEach(function (fn) {var __pi=__P.e(3791);try{
      if (typeof window[fn] === 'function' && !window[fn].__afkFfGuard) {
        var _o = window[fn];
        window[fn] = function () {var __pi=__P.e(3790);try{ if (typeof state !== 'undefined' && state && state.ff && !state.ffSmall) return; return _o.apply(this, arguments); }finally{__P.x(__pi)}};
        window[fn].__afkFfGuard = true;
      }
    }finally{__P.x(__pi)}});
    ['playSfx', 'playMobHurt', 'playSpellCast', 'playMobKill'].forEach(function (fn) {var __pi=__P.e(3793);try{
      if (typeof window[fn] === 'function' && !window[fn].__afkFfGuard) {
        var _o = window[fn];
        window[fn] = function () {var __pi=__P.e(3792);try{ if (typeof state !== 'undefined' && state && state.ff) return; return _o.apply(this, arguments); }finally{__P.x(__pi)}};
        window[fn].__afkFfGuard = true;
      }
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}})();

  console.log('[AFK] hooks OK — 離線掛機(外掛)已啟用(上限 ' + CAP_HOURS + ' 小時，撞死即停，存活回原狩獵圖，分段檢查點防中斷)。');
}finally{__P.x(__pi)}})();
