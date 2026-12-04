/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-quotawarn.js, afk-notice.js, afk-history.js, afk-reissueid.js */
;try{/*@ afk-quotawarn.js */
/* ============================================================================
 * afk-quotawarn.js — 存檔空間快滿時在首頁顯示警告(防玩家角色/倉庫默默消失)
 *
 * 背景:瀏覽器給每個網站的 localStorage 只有約 5MB。上游改版持續新增儲存項目
 * (收集冊/戰鬥暫存/離線收益…),加上加掛版把存檔位開到 16 格,重度玩家可能把
 * 配額用滿——滿了之後 setItem 會失敗,輕則進度存不進去,重則角色/倉庫資料
 * 消失(已有玩家中獎)。核心存檔失敗時只在 console 警告,玩家根本看不到。
 *
 * 本外掛在「首頁」檢查 localStorage 用量,超過 80% 就在選單頂端放一張紅色
 * 警告卡,用白話請玩家刪掉不玩的角色釋放空間。只在首頁顯示(選角/遊戲中不打
 * 擾);每次回到首頁重新計算,降到門檻以下自動消失。全程唯讀,不動任何存檔。
 *
 * 用量估算與「⚙ 設定 → 檢查存檔大小」(afk-storage)同一套:Σ(key+value 字元數)
 * ÷ 5MiB 字元。配額實際因瀏覽器而異,故文案寫「約」。
 *
 * 掛接:在 index.html 的 </body> 前 <script src="afk-quotawarn.js">。
 * ========================================================================== */
(function () {
  'use strict';

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'quotawarn', name: '存檔空間警告', group: '系統與其他', def: true,
      desc: '存檔空間快滿時在首頁提醒，避免爆滿害角色或倉庫消失'
    });
    if (!AFK_TOGGLES.enabled('quotawarn')) return;
  }

  var WARN_PCT = 80;                 // 超過這個百分比才警告
  var CAP_CHARS = 5 * 1024 * 1024;   // 配額參考上限(與 afk-storage 檢查存檔大小同一套;實測此引擎約 520 萬字元)

  function usagePct() {
    var total = 0;
    try {
      for (var k in localStorage) {
        if (!Object.prototype.hasOwnProperty.call(localStorage, k)) continue;
        var v = null;
        try { v = localStorage.getItem(k); } catch (e) {}
        total += k.length + (v ? v.length : 0);
      }
    } catch (e) { return 0; }
    return total / CAP_CHARS * 100;
  }

  function ensureBanner(pct) {
    var menu = document.getElementById('main-menu');
    if (!menu) return;
    var el = document.getElementById('afk-quotawarn');
    if (pct < WARN_PCT) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.id = 'afk-quotawarn';
      el.style.cssText = 'width:100%;max-width:18rem;margin:0 auto 10px;padding:10px 12px;box-sizing:border-box;'
        + 'background:#450a0a;border:2px solid #dc2626;border-radius:10px;color:#fecaca;'
        + 'font-size:13px;line-height:1.7;text-align:left;';
      menu.insertBefore(el, menu.firstChild);
    }
    el.innerHTML = '<div style="font-weight:700;font-size:14px;color:#fca5a5;margin-bottom:4px;">⚠️ 存檔空間快滿了（已用約 ' + Math.round(pct) + '%）</div>'
      + '瀏覽器給這個遊戲的儲存空間快用完了，<b>滿了之後新的進度會存不進去，角色或倉庫資料可能會消失</b>。'
      + '<br><b>先試這個</b>：到「⚙ 設定 → 檢查存檔大小」看看，若有很多<b>未壓縮</b>的存檔，'
      + '就到左上角<b>🎚️ 外掛</b>打開<b>「存檔即時壓縮」</b>，佔用能縮到約 1/10（代價是每次存檔會多花一點時間壓縮）。'
      + '<br><span style="color:#fca5a5;">還是不夠的話，再<b>刪掉幾個不玩的角色</b>釋放空間（想留下的角色可先在選角畫面點「匯出進度」存成備份檔）。</span>';
  }

  // 只在首頁可見時計算(全掃 localStorage 有成本);每次「回到首頁」重算一次
  var _wasVisible = false;
  function tick() {
    var menu = document.getElementById('main-menu');
    var visible = !!menu && !menu.classList.contains('hidden');
    if (visible && !_wasVisible) ensureBanner(usagePct());
    _wasVisible = visible;
  }
  tick();
  setInterval(function () { if (!document.hidden) tick(); }, 1000);   // 背景分頁看不到首頁,跳過

  console.log('[AFK-quotawarn] hooks OK — 存檔空間超過 ' + WARN_PCT + '% 時首頁會顯示警告。');
})();

}catch(e){try{console.error("[pack] afk-quotawarn.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-notice.js */
/* ============================================================================
 * afk-notice.js — 首頁公告卡（通用框架；目前沒有公告 → 整支安靜停用）
 *
 * 要發新公告：把下面的 NOTICE 從 null 改成一組設定即可（title / html / 連結），
 * 不必動 index.html、smoke 或其他外掛。公告結束就把 NOTICE 改回 null。
 *
 * 卡片插在首頁左側標題區(#login-title-layer，標題下方)。純顯示、全程唯讀，不動存檔。
 *   - 放 #login-title-layer 而非 #main-menu：桌機寬版是左右分欄(左=標題區、右=按鈕)，
 *     放標題區才會落在「左邊那塊」；手機單欄時標題區在最上、卡片自然落在標題與按鈕之間，
 *     兩種佈局同一個注入點就都對(實測桌機/手機皆不擋按鈕、不破版)。
 *   - #login-title-layer 是上游靜態 DOM(穩定 id)；讀不到才退回 #main-menu。
 *
 * 掛接：index.html </body> 前 <script src="afk-notice.js">。
 * ========================================================================== */
(function () {
  'use strict';

  // ── 公告設定：沒有公告時保持 null ────────────────────────────
  // 範例（2026-07 的「更新去留投票」就是這樣設的，要發新公告照抄改字即可）：
  //   var NOTICE = {
  //     title: '📢 更新去留投票',
  //     html: '請幫忙投票，決定這個加掛版接下來要<b>繼續跟進上游更新</b>還是<b>退回舊版本</b>：',
  //     linkText: '👉 點我填投票表單',
  //     linkUrl: 'https://forms.gle/eaNeqVAYFxnhLwTE9'
  //   };
  //   遊戲內按鈕：把 linkUrl 換成 action: function () { ... }
  var NOTICE = null;   // 2026-10-28：改版公告不放進遊戲（玩家只要宣傳文案）

  if (!NOTICE) {   // 沒有公告：不註冊開關(免開關面板多一列沒用的)、不插任何 DOM
    console.log('[AFK-notice] hooks OK — 目前沒有公告，未顯示任何卡片。');
    return;
  }

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'notice', name: '首頁公告', group: '系統與其他', def: true,
      desc: '首頁顯示公告（有公告時才出現）'
    });
    if (!AFK_TOGGLES.enabled('notice')) return;
  }

  function ensureCard() {
    if (document.getElementById('afk-notice')) return;
    // 左側標題區(桌機=左框、手機=最上)；上游若移除該 id 才退回按鈕欄頂部
    var host = document.getElementById('main-menu') || document.getElementById('login-title-layer');   // 2026-10-28：放標題區會把標題撐高、壓到左欄外掛入口 → 改放按鈕欄頂部
    if (!host) return;
    var el = document.createElement('div');
    el.id = 'afk-notice';
    el.style.cssText = 'width:100%;max-width:20rem;margin:12px auto 8px;padding:10px 12px;box-sizing:border-box;'
      + 'background:#1e293b;border:2px solid #38bdf8;border-radius:10px;color:#e0f2fe;'
      + 'font-size:13px;line-height:1.7;text-align:left;';
    var html = '<div style="font-weight:700;font-size:14px;color:#7dd3fc;margin-bottom:4px;">' + NOTICE.title + '</div>' + NOTICE.html;
    if (NOTICE.action) {
      html += '<br><button type="button" id="afk-notice-go" style="display:inline-block;margin-top:6px;padding:5px 12px;background:#0284c7;color:#fff;border:0;border-radius:6px;font-weight:700;cursor:pointer;">' + (NOTICE.linkText || '👉 點我看看') + '</button>';
    } else if (NOTICE.linkUrl) {
      html += '<br><a href="' + NOTICE.linkUrl + '" target="_blank" rel="noopener" style="display:inline-block;margin-top:6px;padding:5px 12px;background:#0284c7;color:#fff;border-radius:6px;font-weight:700;text-decoration:none;">'
        + (NOTICE.linkText || '👉 點我看看') + '</a>';
    }
    el.innerHTML = html;
    if (host.id === 'main-menu' && host.firstChild) host.insertBefore(el, host.firstChild); else host.appendChild(el);
    var go = el.querySelector('#afk-notice-go'); if (go) go.addEventListener('click', NOTICE.action);
  }

  // 只在首頁可見時插卡；每次回到首頁確保還在（比照 afk-quotawarn 的可見性守衛）
  //   可見性沿用 #main-menu(進遊戲後會被切 .hidden)；卡片本體則掛在標題區。
  var _wasVisible = false;
  function tick() {
    var menu = document.getElementById('main-menu');
    var visible = !!menu && !menu.classList.contains('hidden');
    if (visible && !_wasVisible) ensureCard();
    _wasVisible = visible;
  }
  tick();
  setInterval(tick, 1000);

  console.log('[AFK-notice] hooks OK — 首頁公告卡已啟用。');
})();

}catch(e){try{console.error("[pack] afk-notice.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-history.js */
/* ============================================================================
 * afk-history.js — 首頁「⚙ 設定」選單 → 離線掛機歷史紀錄
 *
 * 把「📜 離線掛機紀錄」註冊成首頁設定選單的一項(選單本身由 afk-storage 渲染)。
 * 點開後彈出 modal,把每個存檔位角色「最近 5 筆離線掛機」列成可比較的卡片:
 *   時間範圍(關閉→登入、真實時長)、地點、經驗/金錢(含 /10分 平均)、升級、
 *   獲得道具(依品階上色)、擊殺各怪數量(多→少)。
 *
 * 上方工具列可:① 選只看某個存檔位 / 全部;② 多選要顯示哪些欄位(經驗/金錢/道具/擊殺),方便整理。
 *
 * 資料來源:js/offline.js(核心離線掛機)結算離線時寫進的 localStorage 鍵 afk_hist_<slot>(陣列)。
 * 角色身分:呼叫遊戲全域 slotSummary(n) 唯讀讀存檔摘要(名稱/職業/等級),讀不到就只顯示存檔位。
 *
 * 🔒 對玩家存檔唯讀:只讀 afk_hist_<slot> 與存檔摘要,絕不寫入遊戲存檔、不呼叫 saveGame、不碰任何遊戲資料。
 *           (顯示偏好——存檔篩選 / 排序 / 欄位多選——會存進我們自己的 afk_hist_prefs 記住,跨開啟保留;這是外掛自己的 key,與遊戲存檔無關。)
 *
 * 優雅降級:抓不到 #main-menu 就安靜停用,不影響遊戲。
 * 掛接:在 index.html 的 </body> 前加一行 <script src="afk-history.js"></script>
 * ========================================================================== */
(function () {
  'use strict';
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('history')) return;   // 🎚️ 外掛開關:關掉就透明放行原版行為

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  var HIST_RE = /^afk_hist_(\d+)$/;
  var CLS_NAME = { knight: '騎士', mage: '法師', elf: '妖精', dark: '黑暗妖精', illusion: '幻術士', dragon: '龍騎士', warrior: '戰士', royal: '王族' };
  var FIELD_DEFS = [{ k: 'exp', label: '經驗' }, { k: 'gold', label: '金錢' }, { k: 'items', label: '道具' }, { k: 'kills', label: '擊殺' }, { k: 'perf', label: '結算耗時' }];

  // ----- 顯示偏好(存進外掛自己的 afk_hist_prefs 記住,不碰遊戲存檔):看哪個存檔位、排序方式、顯示哪些欄位 -----
  var slotFilter = 'all';
  var sortMode = 'slot';   // 'slot'=依存檔分組(預設);'time'=全部攤平依時間新→舊
  var fState = { exp: true, gold: true, items: true, kills: true, perf: false };   // perf(結算耗時)＝診斷向,預設關,由工具列開關開啟

  var PREFS_KEY = 'afk_hist_prefs';
  function loadPrefs() {
    try {
      var p = JSON.parse(localStorage.getItem(PREFS_KEY));
      if (!p || typeof p !== 'object') return;
      if (typeof p.slotFilter === 'string') slotFilter = p.slotFilter;   // 存檔已無紀錄時 renderToolbar 會自動回退 'all'
      if (p.sortMode === 'slot' || p.sortMode === 'time') sortMode = p.sortMode;
      if (p.fState && typeof p.fState === 'object') FIELD_DEFS.forEach(function (f) { if (typeof p.fState[f.k] === 'boolean') fState[f.k] = p.fState[f.k]; });
    } catch (e) {}
  }
  function savePrefs() {
    try { localStorage.setItem(PREFS_KEY, JSON.stringify({ slotFilter: slotFilter, sortMode: sortMode, fState: fState })); } catch (e) {}
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function fmtNum(n) { try { return (n || 0).toLocaleString(); } catch (e) { return '' + (n || 0); } }

  // epoch ms → 本地時間「M月D日 HH:mm」(玩家裝置在地時間=他離線/登入的當地時刻)
  function fmtClock(ms) {
    var d = new Date(ms);
    if (isNaN(d.getTime())) return '?';
    var hh = ('0' + d.getHours()).slice(-2), mm = ('0' + d.getMinutes()).slice(-2);
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + hh + ':' + mm;
  }
  // 時長(ms)→「X 時 Y 分」/「X 分」/「X 秒」
  function fmtDur(ms) {
    var totalMin = Math.floor(ms / 60000);
    if (totalMin < 1) return Math.max(1, Math.round(ms / 1000)) + ' 秒';
    var h = Math.floor(totalMin / 60), m = totalMin % 60;
    if (h <= 0) return m + ' 分';
    return h + ' 時' + (m ? ' ' + m + ' 分' : '');
  }
  // 平均效率(對齊遊戲「經驗/10分、金幣/10分」);分母用「實際結算時間 settledMs」才不會被 24h 上限/陣亡稀釋
  function per10(val, settledMs) {
    if (!settledMs || settledMs <= 0) return 0;
    return Math.floor(val / (settledMs / 600000));
  }

  // 掃 localStorage 取得「有離線紀錄」的存檔位(由小到大),每個附 records
  function collectSlots() {
    var slots = [];
    for (var k in localStorage) {
      if (!Object.prototype.hasOwnProperty.call(localStorage, k)) continue;
      var m = HIST_RE.exec(k);
      if (!m) continue;
      var recs = [];
      try { recs = JSON.parse(localStorage.getItem(k)) || []; } catch (e) { recs = []; }
      if (!Array.isArray(recs) || !recs.length) continue;
      slots.push({ slot: m[1], recs: recs });
    }
    slots.sort(function (a, b) { return (+a.slot) - (+b.slot); });
    return slots;
  }

  // 角色摘要(唯讀讀存檔);回 { name, cls(中文) } 或 null
  function slotInfo(slot) {
    var sum = null;
    try { if (typeof slotSummary === 'function') sum = slotSummary(slot); } catch (e) {}
    if (!sum) return null;
    var cls = sum.cls || ''; if (CLS_NAME[cls]) cls = CLS_NAME[cls];
    return { name: sum.name || '未命名', cls: cls, lv: sum.lv || 1 };
  }
  function slotHeadHTML(slot, count) {
    var info = slotInfo(slot);
    var title = info
      ? '存檔 ' + slot + ' · <span class="m-hist-cname">' + esc(info.name) + '</span> <span class="m-hist-cmeta">' + esc(info.cls) + ' Lv.' + info.lv + '</span>'
      : '存檔 ' + slot;
    return '<div class="m-hist-slot-head">' + title + '<span class="m-hist-count">最近 ' + count + ' 筆</span></div>';
  }
  // 存檔下拉選項的純文字標籤(option 不放 HTML)
  function slotOptLabel(slot) {
    var info = slotInfo(slot);
    return info ? ('存檔 ' + slot + ' · ' + info.name + '（' + info.cls + ' Lv.' + info.lv + '）') : ('存檔 ' + slot);
  }

  function kindBadge(r) {
    var kind = r.kind;
    if (kind === 'climb') return '<span class="m-hist-badge bg-sky">攀登</span>';
    if (kind === 'oblivion') return '<span class="m-hist-badge bg-teal">遺忘之島</span>';
    // 🐍 KING_ROOMS 同時涵蓋「軍王之室」與「祭壇」(底比斯/提卡爾)兩種鑰匙房——offline 一律記 kind='king',
    //    但祭壇不是軍王之室。地點名(r.map)已含正確字樣(…祭壇 / …軍王之室),直接依它標對的 badge(也修好舊紀錄)。
    if (kind === 'king') {
      var label = (r.map && r.map.indexOf('祭壇') >= 0) ? '祭壇' : '軍王之室';
      return '<span class="m-hist-badge bg-amber">' + label + '</span>';
    }
    return '';
  }

  // 依時間排序時,卡片內標出這筆是哪個存檔/角色(依存檔分組時已有區塊標題,不需要)
  function cardSlotTag(slot) {
    var info = slotInfo(slot);
    var t = info
      ? '存檔 ' + slot + ' · <span class="m-hist-cname">' + esc(info.name) + '</span> <span class="m-hist-cmeta">' + esc(info.cls) + ' Lv.' + info.lv + '</span>'
      : '存檔 ' + slot;
    return '<div class="m-hist-cardslot">' + t + '</div>';
  }

  function recordCard(r, slotTagHTML) {
    var html = '<div class="m-hist-card">';
    if (slotTagHTML) html += slotTagHTML;   // 時間排序模式:標出來自哪個存檔/角色
    // 時間列(永遠顯示)
    html += '<div class="m-hist-time">🕒 <b>' + fmtClock(r.closeTs) + '</b> → <b>' + fmtClock(r.loginTs) + '</b>'
      + '<span class="m-hist-dur">（共 ' + fmtDur(r.realMs) + '）</span>';
    if (r.capped) {   // 上限時數:紀錄自帶 capH(2026-10-27 起改 48h 時加);沒有這欄的舊紀錄是在舊上限 24h 下寫的
      var _capH = r.capH || 24;
      html += '<span class="m-hist-flag flag-cap" title="離線超過 ' + _capH + ' 小時,實際只結算到上限">已達 ' + _capH + 'h 上限</span>';
    }
    if (r.died) html += '<span class="m-hist-flag flag-died">陣亡</span>';
    html += '</div>';
    // 地點(永遠顯示)
    html += '<div class="m-hist-map">📍 ' + esc(r.map || '?') + ' ' + kindBadge(r) + '</div>';
    // 經驗 / 升級 / 金錢(升級跟著「經驗」一起開關)
    var stats = [];
    if (fState.exp && r.exp > 0) stats.push('<span class="m-hist-stat"><span class="lbl">經驗</span> <b class="v-exp">+' + fmtNum(r.exp) + '</b>'
      + '<span class="avg">平均 ' + fmtNum(per10(r.exp, r.settledMs)) + ' / 10分</span></span>');
    if (fState.exp && r.lv > 0) stats.push('<span class="m-hist-stat"><span class="lbl">升級</span> <b class="v-lv">+' + r.lv + ' 級</b></span>');
    if (fState.gold && r.gold > 0) stats.push('<span class="m-hist-stat"><span class="lbl">金錢</span> <b class="v-gold">+' + fmtNum(r.gold) + '</b>'
      + '<span class="avg">平均 ' + fmtNum(per10(r.gold, r.settledMs)) + ' / 10分</span></span>');
    if (stats.length) html += '<div class="m-hist-stats">' + stats.join('') + '</div>';
    // ⏱ 結算耗時：診斷向，預設關，由工具列「結算耗時」開關開啟；舊紀錄無此資料則不顯示。
    //   組成改用「遊戲時間」講給玩家聽：完整模擬＝逐格真跑的那段、快轉＝其餘快速結算的那段（合計＝這次補跑的遊戲時間）。
    if (fState.perf && r.settleMs != null) {
      var _simMs = (r.simTicks || 0) * 100;                          // 每拍＝100ms 遊戲時間
      var _fastMs = Math.max(0, (r.settledMs || 0) - _simMs);        // 其餘＝快轉掉的遊戲時間
      var _why = '';
      try { if (r.fastWhy && window.__afk && __afk.fastWhyText) _why = __afk.fastWhyText(r.fastWhy); } catch (e) {}
      // 「每個事件多貴」與「存檔占多少」——分辨慢在「算太多次」還是「卡在存檔」,兩者要修的地方完全不同
      var _cost = [];
      if (r.fastEvents) _cost.push('快轉事件 ' + fmtNum(r.fastEvents) + ' 個，平均 ' + (r.settleMs / r.fastEvents).toFixed(2) + ' 毫秒');
      if (r.ckptMs != null && r.ckptN) _cost.push('中途存檔 ' + r.ckptN + ' 次共 ' + (r.ckptMs / 1000).toFixed(1) + ' 秒（占 ' + Math.round(r.ckptMs / Math.max(1, r.settleMs) * 100) + '%）');
      // 背景／等畫面／切片分佈：分辨「每次都貴一點」和「大部分很快但卡了幾次超大的」
      if (r.hiddenMs) _cost.push('切到背景 ' + (r.hiddenMs / 1000).toFixed(1) + ' 秒');
      if (r.paceMs != null) _cost.push('等畫面 ' + (r.paceMs / 1000).toFixed(1) + ' 秒');
      if (r.sliceN) _cost.push('最久一段 ' + r.sliceMax + ' 毫秒');
      if (r.settleSeq) _cost.push('本次開啟第 ' + r.settleSeq + ' 次結算');
      html += '<div class="m-hist-perf">⏱ 結算耗時 ' + (r.settleMs / 1000).toFixed(1) + ' 秒（完整模擬 ' + fmtDur(_simMs) + ' · 快轉 ' + fmtDur(_fastMs) + '）'
        + (_why ? '<br>└ ' + esc(_why) : '')
        + (_cost.length ? '<br>└ ' + esc(_cost.join(' · ')) : '') + '</div>';
    }
    // 道具(依品階上色)
    if (fState.items && r.items && r.items.length) {
      var its = r.items.map(function (it) {
        return '<span class="m-hist-item ' + esc(it.c || 'text-slate-200') + '">' + esc(it.n) + ' ×' + fmtNum(it.cnt) + '</span>';
      }).join('');
      html += '<div class="m-hist-row"><span class="m-hist-rowlbl">道具</span><span class="m-hist-rowval">' + its + '</span></div>';
    }
    // 擊殺:顯示一律「多 → 少」(不管儲存順序,先複製再排序、不動原陣列)
    if (fState.kills && r.kills && r.kills.length) {
      var ks = r.kills.slice().sort(function (a, b) { return b.cnt - a.cnt; }).map(function (k) {
        return '<span class="m-hist-kill">' + esc(k.n) + ' ×' + fmtNum(k.cnt) + '</span>';
      }).join('');
      html += '<div class="m-hist-row"><span class="m-hist-rowlbl">擊殺</span><span class="m-hist-rowval">' + ks + '</span></div>';
    }
    if (r.keysUsed > 0) html += '<div class="m-hist-keys">🔑 消耗軍王的鑰匙 ' + r.keysUsed + ' 把</div>';
    html += '</div>';
    return html;
  }

  // 工具列:存檔下拉 + 欄位多選 chips。slotFilter / fState 變動時只重畫清單。
  function renderToolbar() {
    var tb = document.getElementById('m-hist-toolbar');
    if (!tb) return;
    var slots = collectSlots();
    if (slotFilter !== 'all' && !slots.some(function (s) { return s.slot === slotFilter; })) slotFilter = 'all';   // 選的存檔已無紀錄 → 回全部
    var opts = '<option value="all">全部存檔</option>';
    slots.forEach(function (s) { opts += '<option value="' + s.slot + '">' + esc(slotOptLabel(s.slot)) + '</option>'; });
    var chips = FIELD_DEFS.map(function (f) {
      return '<span class="m-hist-chip' + (fState[f.k] ? ' on' : '') + '" data-field="' + f.k + '">' + f.label + '</span>';
    }).join('');
    tb.innerHTML =
      '<div class="m-hist-tb-row"><span class="m-hist-tb-lbl">存檔</span>' +
        '<select id="m-hist-slot-sel" class="m-hist-sel">' + opts + '</select></div>' +
      '<div class="m-hist-tb-row"><span class="m-hist-tb-lbl">排序</span>' +
        '<select id="m-hist-sort-sel" class="m-hist-sel">' +
          '<option value="slot">依存檔分組</option>' +
          '<option value="time">依時間（新 → 舊）</option>' +
        '</select></div>' +
      '<div class="m-hist-tb-row"><span class="m-hist-tb-lbl">顯示</span>' +
        '<div class="m-hist-chips">' + chips + '</div></div>';
    var sel = tb.querySelector('#m-hist-slot-sel');
    sel.value = slotFilter;
    sel.addEventListener('change', function () { slotFilter = this.value; savePrefs(); renderList(); });
    var sortSel = tb.querySelector('#m-hist-sort-sel');
    sortSel.value = sortMode;
    sortSel.addEventListener('change', function () { sortMode = this.value; savePrefs(); renderList(); });
    tb.querySelectorAll('.m-hist-chip').forEach(function (c) {
      c.addEventListener('click', function () {
        var k = this.getAttribute('data-field');
        fState[k] = !fState[k];
        this.classList.toggle('on', fState[k]);
        savePrefs();
        renderList();
      });
    });
  }

  function renderList() {
    var list = document.getElementById('m-hist-list');
    if (!list) return;
    var slots = collectSlots().filter(function (s) { return slotFilter === 'all' || s.slot === slotFilter; });
    if (!slots.length) {
      list.innerHTML = '<div class="m-hist-none">目前還沒有任何離線掛機紀錄。<br>離線掛機並重新登入結算後,這裡就會逐筆累積(每個角色保留最近 5 筆)。</div>';
      return;
    }
    if (sortMode === 'time') {
      // 全部攤平,依「登入(結算)時間」新 → 舊排;跨存檔時每張卡標出來自哪個角色(單一存檔篩選時不必標)
      var flat = [];
      slots.forEach(function (s) { s.recs.forEach(function (r) { flat.push({ slot: s.slot, r: r }); }); });
      flat.sort(function (a, b) { return (b.r.loginTs || b.r.closeTs || 0) - (a.r.loginTs || a.r.closeTs || 0); });
      var showTag = (slotFilter === 'all');
      var thtml = '';
      flat.forEach(function (x) { thtml += recordCard(x.r, showTag ? cardSlotTag(x.slot) : ''); });
      list.innerHTML = thtml;
      return;
    }
    var html = '';
    slots.forEach(function (s) {
      html += '<div class="m-hist-slot">' + slotHeadHTML(s.slot, s.recs.length);
      s.recs.forEach(function (r) { html += recordCard(r); });
      html += '</div>';
    });
    list.innerHTML = html;
  }

  var _layer = null;
  function openModal() {
    var m = document.getElementById('m-hist-modal'); if (!m) return;
    renderToolbar();
    renderList();
    m.classList.add('open');
    _layer = window.AFK_UI ? AFK_UI.openLayer(hideModal) : null;
  }
  function hideModal() { var m = document.getElementById('m-hist-modal'); if (m) m.classList.remove('open'); _layer = null; }
  function closeModal() { if (_layer && window.AFK_UI) AFK_UI.closeLayer(_layer); else hideModal(); }

  function buildModal() {
    if (document.getElementById('m-hist-modal')) return;
    var modal = document.createElement('div');
    modal.id = 'm-hist-modal';
    modal.innerHTML =
      '<div id="m-hist-card">' +
        '<div id="m-hist-head">' +
          '<span id="m-hist-title">📜 離線掛機紀錄</span>' +
          '<button id="m-hist-close" title="關閉">✕</button>' +
        '</div>' +
        '<div id="m-hist-body">' +
          '<div id="m-hist-toolbar"></div>' +
          '<div id="m-hist-list"></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    document.getElementById('m-hist-close').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  }

  function injectCSS() {
    if (document.getElementById('m-hist-style')) return;
    var s = document.createElement('style');
    s.id = 'm-hist-style';
    s.textContent = [
      '#m-hist-modal{display:none;position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:1000;background:rgba(2,6,23,0.82);align-items:flex-start;justify-content:center;padding:24px 12px;font-family:system-ui,"Segoe UI",sans-serif;}',
      '#m-hist-modal.open{display:flex;}',
      '#m-hist-card{width:min(620px,96vw);max-height:calc(100dvh - var(--orig-bar-h,0px) - 48px);display:flex;flex-direction:column;background:#0f172a;border:1px solid #334155;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,.6);overflow:hidden;}',
      '#m-hist-head{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #1e293b;flex:0 0 auto;}',
      '#m-hist-title{font-size:16px;font-weight:bold;color:#fff;}',
      '#m-hist-close{width:34px;height:34px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;border-radius:8px;font-size:15px;cursor:pointer;line-height:1;}',
      '#m-hist-close:active{background:#334155;}',
      '#m-hist-body{flex:1 1 auto;overflow-y:auto;padding:14px;}',
      // 工具列:吸頂,滑動清單時固定在上方
      '#m-hist-toolbar{position:sticky;top:0;z-index:2;background:#0f172a;margin:-14px -14px 12px;padding:12px 14px;border-bottom:1px solid #1e293b;display:flex;flex-direction:column;gap:8px;}',
      '.m-hist-tb-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}',
      '.m-hist-tb-lbl{color:#94a3b8;font-size:12px;flex:0 0 auto;width:30px;}',
      '.m-hist-sel{flex:1 1 auto;min-width:0;background:#1e293b;border:1px solid #334155;color:#e2e8f0;border-radius:7px;padding:6px 9px;font-size:13px;font-family:inherit;}',
      '.m-hist-chips{display:flex;flex-wrap:wrap;gap:6px;}',
      '.m-hist-chip{cursor:pointer;user-select:none;font-size:12.5px;border-radius:999px;padding:4px 13px;border:1px solid #334155;background:#1e293b;color:#64748b;}',
      '.m-hist-chip.on{background:#1d4ed8;border-color:#3b82f6;color:#fff;font-weight:bold;}',
      '.m-hist-none{color:#94a3b8;text-align:center;padding:26px 10px;font-size:14px;line-height:1.8;}',
      '.m-hist-slot{margin-bottom:18px;}',
      '.m-hist-slot:last-child{margin-bottom:0;}',
      '.m-hist-slot-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:14px;color:#e2e8f0;font-weight:bold;padding:0 2px 7px;border-bottom:1px solid #1e293b;margin-bottom:9px;}',
      '.m-hist-cname{color:#fcd34d;}',
      '.m-hist-cmeta{color:#94a3b8;font-weight:normal;font-size:12px;}',
      '.m-hist-count{flex:0 0 auto;color:#64748b;font-size:11.5px;font-weight:normal;}',
      '.m-hist-card{background:#111c30;border:1px solid #1e293b;border-radius:9px;padding:10px 11px;margin-bottom:9px;}',
      '.m-hist-card:last-child{margin-bottom:0;}',
      '.m-hist-cardslot{font-size:12.5px;color:#e2e8f0;font-weight:bold;margin-bottom:7px;padding-bottom:6px;border-bottom:1px dashed #334155;}',
      '.m-hist-time{font-size:13px;color:#cbd5e1;display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;}',
      '.m-hist-time b{color:#e2e8f0;}',
      '.m-hist-dur{color:#7dd3fc;}',
      '.m-hist-flag{font-size:11px;font-weight:bold;border-radius:6px;padding:1px 7px;}',
      '.flag-cap{background:rgba(180,83,9,.22);color:#fcd34d;border:1px solid #b45309;}',
      '.flag-died{background:rgba(220,38,38,.18);color:#fca5a5;border:1px solid #b91c1c;}',
      '.m-hist-map{font-size:13.5px;color:#fda4af;margin-top:6px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;}',
      '.m-hist-badge{font-size:11px;font-weight:bold;border-radius:6px;padding:1px 7px;color:#0f172a;}',
      '.m-hist-badge.bg-sky{background:#7dd3fc;}',
      '.m-hist-badge.bg-teal{background:#5eead4;}',
      '.m-hist-badge.bg-amber{background:#fcd34d;}',
      '.m-hist-stats{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:8px;}',
      '.m-hist-stat{font-size:13px;color:#cbd5e1;display:inline-flex;align-items:baseline;gap:5px;}',
      '.m-hist-stat .lbl{color:#94a3b8;font-size:12px;}',
      '.m-hist-stat .v-exp{color:#c4b5fd;}',
      '.m-hist-stat .v-gold{color:#fde047;}',
      '.m-hist-stat .v-lv{color:#86efac;}',
      '.m-hist-stat .avg{color:#64748b;font-size:11.5px;margin-left:3px;}',
      '.m-hist-perf{color:#64748b;font-size:11.5px;margin-top:4px;}',
      '.m-hist-row{display:flex;gap:8px;margin-top:8px;font-size:13px;}',
      '.m-hist-rowlbl{flex:0 0 auto;color:#94a3b8;font-size:12px;padding-top:1px;}',
      '.m-hist-rowval{flex:1 1 auto;display:flex;flex-wrap:wrap;gap:4px 8px;}',
      '.m-hist-item{font-weight:bold;}',
      '.m-hist-kill{color:#e2e8f0;}',
      '.m-hist-keys{margin-top:7px;font-size:12.5px;color:#fcd34d;}'
    ].join('');
    document.head.appendChild(s);
  }

  function init() {
    var menu = document.getElementById('main-menu');
    if (!menu) { console.warn('[AFK-history] 找不到 #main-menu,離線紀錄停用。'); return; }
    loadPrefs();   // 還原上次的顯示偏好(存檔篩選/排序/欄位)
    injectCSS();
    buildModal();
    // 註冊進首頁「⚙ 設定」選單(由 afk-storage 渲染合併;此處只負責 add 一項)
    window.AFK_SETTINGS = window.AFK_SETTINGS || { _items: [], add: function (it) { this._items.push(it); } };
    AFK_SETTINGS.add({ label: '📜 離線掛機紀錄', onClick: openModal });
    console.log('[AFK-history] hooks OK — 離線掛機紀錄已加入首頁設定選單。');
  }

  ready(init);
})();

}catch(e){try{console.error("[pack] afk-history.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-reissueid.js */
/* ==========================================================================
 * afk-reissueid.js — 換發身分證(重新發放所有角色的身分碼 enSeed)
 *
 * 解決什麼:
 *   核心以 player.enSeed 當「唯一角色識別」。用匯出/匯入複製角色會讓多格共用同一組
 *   enSeed,在遊戲眼中就是同一個人 → 寵物歸屬(js/22 'char:'+enSeed)、血盟成員記錄
 *   (js/25 clanRoleId)、傭兵換角判定(js/06 purgeReplacedAllies)全部互相打架。
 *   上游因此在 importSave(js/13:517-528)加了重複身分掃描,撞號一律擋下不給匯入。
 *
 *   本外掛把「現行所有存檔位」各換一組全新身分碼,於是:
 *     ① 各格身分獨立 → 寵物/血盟/傭兵不再互相干擾
 *     ② 手上的舊備份檔(帶舊碼)全部變成「陌生人」→ 可以直接匯入當成不同角色
 *
 * 為什麼全部換而不是只換撞號的:
 *   只換撞號的話,沒被換到的那格仍持有舊碼 → 匯入同一份舊備份還是會撞。全換才能讓
 *   所有舊備份一律成為陌生人,這正是玩家要的「同一份存檔匯入成不同人」。
 *
 * 🚨 安全前提(缺一不可,程式內都有檔):
 *   - 只在「主選單/未載入角色」時可用。已載入角色時記憶體 player 仍是舊碼,磁碟換新後
 *     _roleFingerprint 對不上 → _roleSaveAllowed() 恆 false → 該格從此靜默存不進去(死鎖)。
 *   - 全程直接讀寫 localStorage,不呼叫任何原作寫檔函式(saveGame/petRosterSave/…)。
 *   - 逐 key 驗證寫入成功,任何一步失敗立刻中止並回報,不做「寫一半」。
 *
 * 連帶資料一起改(不改的話換完更亂):
 *   存檔      p.enSeed / p._roleEpoch / p.mercPrefs / p.mercLedgerOutbox
 *   傭兵      p.allies[] 全部解除(換發後身分獨立·舊招募快照沒意義;順帶解開「來源角色卡在受僱身份出不來」的死結——
 *             撞號時刪僱主也解不掉·見 js/06 受僱鎖)。清前結算經驗+記住喝水/技能設定,重新招募即還原
 *   僱傭登記  fb5_mercenary_employment_v1_*(受僱鎖唯一資料源)整批清除
 *   寵物名冊  outOwner 'char:<舊碼>' → 新碼(靠 outSlot 決定歸屬;判不出來就收回,見下)
 *   血盟      members[<舊碼>] 與 modes[].leaderId → 新碼
 *   傭兵帳本  fb5_merc_exp_ledger 內 {slot,enSeed} 的 enSeed → 新碼(待領經驗才不會失效)
 *   離線暫存  lineage_idle_offline_v1_{checkpoint,claim,catchup}_<碼> 整把改名到新碼(js/27)
 *
 * 優雅降級:核心函式/常數缺任何一個就安靜停用,不影響遊戲。
 * ========================================================================== */
(function () {
  'use strict';
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('reissueid')) return;

  // 核心常數優先取用(別自己寫死,上游改了才不會默默對不上);取不到才用已知預設值兜底
  function core(name, fallback) { try { return eval(name); } catch (e) { return fallback; } }   // eslint-disable-line no-eval
  var SAVE_PREFIX = 'lineage_idle_save_';
  var PET_ROSTER = core('PET_ROSTER_KEY', 'fb5_pet_roster');
  var CLAN_KEY = core('CLAN_STATE_KEY', 'fb5_clan_state_v1');
  var MERC_KEY = core('MERC_LEDGER_KEY', 'fb5_merc_exp_ledger');
  var EMP_BASE = core('MERC_EMPLOYMENT_KEY_BASE', 'fb5_mercenary_employment_v1_');   // 僱傭登記前綴(js/06;受僱鎖唯一資料源,傭兵全解後要一併清)
  // 傭兵可記憶的喝水＋技能設定欄位(比照 js/06 MERC_PREF_FIELDS):解除前存進 mercPrefs,重新招募即還原。
  //   ⚠️ 本地變數名不能與 core() 要 eval 的全域名同字(否則直接 eval 會抓到本地那顆尚未賦值的 var → undefined),故改叫 KEYS。
  var MERC_PREF_KEYS = core('MERC_PREF_FIELDS', ['_atkSkill', '_healSkill', '_convertSkill', '_healHpPct', '_potHpPct', '_hpSkillPct', '_castMpPct', '_hpSafePct']);
  var REISSUE_LOG_KEY = 'afk_reissue_log';    // 換發對照表(舊碼→新碼),很小,留著方便事後查帳
  // 上游離線收益的三把暫存鍵。前綴與組法必須與 js/27 的 OFFLINE_STORE_PREFIX / _offlineStoreKey 一致
  //   (那兩者是 IIFE 內的區域宣告,外部取不到,只能照抄;上游改了這裡就搬不到,但只是留孤兒不會弄壞收益)。
  var OFFLINE_PREFIX = 'lineage_idle_offline_v1_';
  var OFFLINE_KINDS = ['checkpoint', 'claim', 'catchup'];
  function offlineKey(kind, seed) { return OFFLINE_PREFIX + kind + '_' + encodeURIComponent(String(seed)); }
  // 🐉 安塔瑞斯「每日通關」自 v3.8.34 起改成逐參與者記錄,key 以身分(enSeed)組成——換發後對不上就等於當天可再通關一次。
  //   前綴取核心常數(取不到才用已知值);identity 組法必須與 js/05 antharasRoleRef 一致。
  var ANT_DAY_BASE = core('ANTHARAS_ROLE_DAY_KEY', 'fb5_antharas_role_clear_day_v2_');
  function antDayKey(classic, identity) { return ANT_DAY_BASE + (classic ? 'classic_' : 'normal_') + encodeURIComponent(identity); }
  var CONFIRM_PHRASE = '換發身分證';          // 執行前要玩家手動打進去(擋手滑;同上游刪角要打角色名)

  function slotMax() { return (typeof SAVE_SLOT_MAX !== 'undefined') ? SAVE_SLOT_MAX : 16; }

  // 舊檔沒有 enSeed 時核心的衍生式。⚠️ 必須與 js/13:1436 / js/13:342 / js/13:518 逐字相同,
  //   不同就會算出兩個指紋 → _roleSaveAllowed 永遠 false(上游在 js/13:339-341 有重話警告)。
  function deriveSeed(p) {
    return 'es' + _seedHash((p.name || '') + '|' + (p.cls || '') + '|lz').toString(36);
  }
  function newSeed() {
    return 'es' + (typeof uid === 'function' ? uid() + uid()
      : Math.random().toString(36).slice(2, 11) + Math.random().toString(36).slice(2, 11));
  }
  function newEpoch() { return 're_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2); }
  function petStamp() { return (typeof _petNowStamp === 'function') ? _petNowStamp() : Date.now(); }

  // 簽章包裝的三種資料(存檔/寵物名冊/血盟)讀寫格式一致:_lzSet(key, _saveWrap(JSON))
  //   簽章不符一律回 null → 呼叫端跳過不動它(絕不覆蓋讀不懂的資料)
  function readWrapped(key) {
    var raw = _lzGet(key);
    if (raw == null) return null;
    var un = _saveUnwrap(raw);
    if (!un.ok) return null;
    try { return JSON.parse(un.payload); } catch (e) { return null; }
  }
  function writeWrapped(key, obj) { return !!_lzSet(key, _saveWrap(JSON.stringify(obj))); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // ── 掃描:每格現況與新碼(純唯讀,產生「打算怎麼換」的計畫) ────────────────────
  function buildPlan() {
    var plan = [], seen = {};
    for (var s = 1; s <= slotMax(); s++) {
      var obj = readWrapped(SAVE_PREFIX + s);
      if (!obj || !obj.p || !obj.p.cls) continue;
      var oldSeed = obj.p.enSeed || deriveSeed(obj.p);
      seen[oldSeed] = (seen[oldSeed] || 0) + 1;
      plan.push({
        slot: s, oldSeed: oldSeed, newSeed: newSeed(),
        name: obj.p.name || '(未命名)', cls: obj.p.cls, lv: obj.p.lv || obj.p.level || '?',
        classic: !!obj.p.classicMode, hadSeed: !!obj.p.enSeed   // 供安塔瑞斯每日通關 key 搬家(舊檔沒 enSeed 時核心用 legacy 身分)
      });
    }
    plan.forEach(function (e) { e.dup = seen[e.oldSeed] > 1; });
    return plan;
  }

  // 解除傭兵前把該傭兵未結算的累積經驗記入待領帳本(比照 js/06 _settleAllyExp 的紀錄格式)。
  //   useSeed = 來源角色「換發後的新碼」→ 來源角色下次載入即以新碼領到(換發已把它的存檔改成新碼)。
  function settleAllyExp(ally, employerP, slotN, useSeed) {
    try {
      var banked = Math.floor((ally && ally._expGained) || 0);
      if (banked <= 0) return false;
      var rec = {
        uid: 'MX' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 1e9).toString(36),
        party: (employerP && employerP.name ? employerP.name : '?') + '@' + slotN,
        slot: String(ally._slot), cls: ally.cls, name: ally.name || '', enSeed: useSeed || ally.enSeed || '',
        exp: banked, ts: Date.now(), reason: 'dismiss', claimed: false
      };
      var writeLedger = function () {
        var raw = _lzGet(MERC_KEY), list;
        try { list = raw ? JSON.parse(raw) : []; } catch (e) { list = []; }
        if (!Array.isArray(list)) list = [];
        list.push(rec); _lzSet(MERC_KEY, JSON.stringify(list));
      };
      if (typeof _mercLedgerLocked === 'function') { if (!_mercLedgerLocked(writeLedger)) writeLedger(); }
      else writeLedger();
      return true;
    } catch (e) { return false; }
  }

  // ── 換發本體 ──────────────────────────────────────────────────────────────
  //   回傳 {ok, steps:[...], error}。任何一步寫入失敗就 ok:false,呼叫端據此提示玩家。
  function reissue(plan) {
    var bySlot = {}, byOldSeed = {}, claim = {};
    plan.forEach(function (e) {
      bySlot[String(e.slot)] = e;
      (byOldSeed[e.oldSeed] = byOldSeed[e.oldSeed] || []).push(e);
      // 一組舊碼被多格共用時,「單一份」的連帶資料(血盟成員記錄)只能給一格 → 給格號最小的
      if (!claim[e.oldSeed] || e.slot < claim[e.oldSeed].slot) claim[e.oldSeed] = e;
    });

    var steps = [], fail = null, freedMercs = 0, settledExp = 0;
    function note(t) { steps.push(t); }

    // 1) 各存檔位:身分碼 + 角色世代 + 檔內以身分碼為鍵的傭兵資料
    for (var i = 0; i < plan.length && !fail; i++) {
      var e = plan[i], key = SAVE_PREFIX + e.slot;
      var obj = readWrapped(key);
      if (!obj || !obj.p) { fail = '第 ' + e.slot + ' 格讀取失敗(簽章不符?),已中止'; break; }
      var p = obj.p;
      p.enSeed = e.newSeed;
      p._roleEpoch = newEpoch();   // 世代一併換新:舊分頁若還開著,它會失去寫入權(正是我們要的)

      // mercPrefs 既有記憶(來源角色身分碼為鍵):先把舊碼 → 新碼(下面解除傭兵時再把「當前設定」覆蓋上去,現行值優先)。
      //   撞號時同一組舊碼的設定複製給所有共用它的新碼(偏好值無害,寧可多留)。
      if (p.mercPrefs && typeof p.mercPrefs === 'object') {
        var np = {};
        Object.keys(p.mercPrefs).forEach(function (k) {
          var group = byOldSeed[k];
          if (group) group.forEach(function (g) { np[g.newSeed] = p.mercPrefs[k]; });
          else np[k] = p.mercPrefs[k];
        });
        p.mercPrefs = np;
      }
      // 🔓 解除所有招募中的傭兵:換發後各角色身分全部獨立,舊傭兵快照本就綁在舊身分關係上 → 清掉最乾淨,
      //   並順帶解開「來源角色卡在受僱身份、出不了安全區」的死結(撞號時連刪僱主都解不掉,見 js/06 受僱鎖)。
      //   清前保住不吃虧:①各傭兵喝水/技能設定存進「來源新碼」下的 mercPrefs(重新招募即還原)
      //   ②累積經驗結算進待領帳本(用來源新碼→來源角色下次載入即領到)。
      if (Array.isArray(p.allies) && p.allies.length) {
        p.allies.forEach(function (a) {
          if (!a) return;
          var asrc = bySlot[String(a._slot)];
          var srcNewSeed = asrc ? asrc.newSeed : (a.enSeed || '');   // 來源角色換發後的身分碼(不在計畫內=來源格空,退回舊碼·無害)
          if (srcNewSeed) {
            if (!p.mercPrefs || typeof p.mercPrefs !== 'object') p.mercPrefs = {};
            var pref = {};
            MERC_PREF_KEYS.forEach(function (f) { if (a[f] !== undefined && a[f] !== null) pref[f] = a[f]; });
            pref._autoBuff = (a._autoBuff && typeof a._autoBuff === 'object') ? JSON.parse(JSON.stringify(a._autoBuff)) : {};
            p.mercPrefs[srcNewSeed] = pref;   // 現行設定覆蓋上面 re-key 的舊值
          }
          if (settleAllyExp(a, p, e.slot, srcNewSeed)) settledExp++;
          freedMercs++;
        });
        p.allies = [];
      }
      if (Array.isArray(p.mercLedgerOutbox)) {
        p.mercLedgerOutbox.forEach(function (r) {
          if (!r) return;
          var src = bySlot[String(r.slot)];
          if (src && r.enSeed === src.oldSeed) r.enSeed = src.newSeed;
        });
      }
      if (!writeWrapped(key, obj)) { fail = '第 ' + e.slot + ' 格寫入失敗(空間不足?),已中止'; break; }
      note('第 ' + e.slot + ' 格 ' + e.name + ' → ' + e.newSeed);
    }
    if (fail) return { ok: false, error: fail, steps: steps };

    // 1b) 傭兵已全部解除 → 清掉所有僱傭登記(受僱鎖的唯一資料源;殘留會讓「擔任傭兵」殘影/鎖定不散)。
    //     走 _lsGet/_lsRemove(與 js/06 同層·未壓縮);EMP_BASE 對不上只是清不到,不會弄壞任何東西。
    try {
      ['normal', 'classic'].forEach(function (mode) {
        var idxKey = EMP_BASE + mode;
        if (_lsGet(idxKey) != null) _lsRemove(idxKey);
        for (var bn = 1; bn <= slotMax(); bn++) {
          var bk = EMP_BASE + mode + '_leader_' + bn;
          if (_lsGet(bk) != null) _lsRemove(bk);
        }
      });
    } catch (eb) {}
    if (freedMercs) note('解除全部招募中傭兵 ' + freedMercs + ' 名(斷開受僱糾纏·各角色可重新招募;設定已保留' + (settledExp ? '、' + settledExp + ' 筆待領經驗已結算' : '') + ')');

    // 2) 寵物名冊(一般 / 經典兩桶,各含匯入前備份)
    //    outOwner 判不出歸屬時一律收回(outOwner=null)——留著指向舊碼會被每一格都判成
    //    「其他角色出戰中」,連放生鈕與收回鈕都不顯示(js/22:1212),那是救不回來的死結。
    var petMoved = 0, petFreed = 0;
    [PET_ROSTER, PET_ROSTER + '_classic'].forEach(function (base) {
      [base, base + '_bak'].forEach(function (k) {
        var arr = readWrapped(k);
        if (!Array.isArray(arr)) return;
        var touched = false;
        arr.forEach(function (pet) {
          if (!pet || !pet.outOwner) return;
          var src = bySlot[String(pet.outSlot)];
          if (src && pet.outOwner === 'char:' + src.oldSeed) {
            pet.outOwner = 'char:' + src.newSeed; pet.outV = petStamp(); touched = true; petMoved++;
          } else {
            pet.outOwner = null; pet.outSlot = null; pet.outV = petStamp(); touched = true; petFreed++;
          }
        });
        if (touched && !writeWrapped(k, arr)) fail = fail || ('寵物名冊 ' + k + ' 寫入失敗');
      });
    });
    if (fail) return { ok: false, error: fail, steps: steps };
    if (petMoved || petFreed) {
      note('寵物歸屬:' + petMoved + ' 隻改掛新身分' + (petFreed ? '、' + petFreed + ' 隻判不出歸屬已收回' : ''));
    }

    // 3) 血盟:成員記錄與盟主 id 都是身分碼
    var st = readWrapped(CLAN_KEY);
    if (st && st.members && typeof st.members === 'object') {
      var nm = {}, moved = 0;
      Object.keys(st.members).forEach(function (id) {
        var e2 = claim[id];
        if (e2) { nm[e2.newSeed] = st.members[id]; moved++; } else { nm[id] = st.members[id]; }
      });
      st.members = nm;
      ['normal', 'classic'].forEach(function (m) {
        var info = st.modes && st.modes[m];
        if (info && info.leaderId && claim[info.leaderId]) info.leaderId = claim[info.leaderId].newSeed;
      });
      if (!writeWrapped(CLAN_KEY, st)) return { ok: false, error: '血盟資料寫入失敗', steps: steps };
      if (moved) note('血盟成員記錄:' + moved + ' 筆改掛新身分(貢獻度保留)');
    }

    // 4) 傭兵待領經驗帳本(無簽章包裝的純 JSON;有跨分頁鎖,拿得到就照規矩拿)
    try {
      var raw = _lzGet(MERC_KEY);
      if (raw) {
        var list = JSON.parse(raw), n = 0;
        if (Array.isArray(list)) {
          list.forEach(function (r) {
            if (!r) return;
            var src = bySlot[String(r.slot)];
            if (src && r.enSeed === src.oldSeed) { r.enSeed = src.newSeed; n++; }
          });
          var writeLedger = function () { _lzSet(MERC_KEY, JSON.stringify(list)); };
          if (typeof _mercLedgerLocked === 'function') { if (!_mercLedgerLocked(writeLedger)) writeLedger(); }
          else writeLedger();
          if (n) note('傭兵待領經驗:' + n + ' 筆改掛新身分');
        }
      }
    } catch (e) { note('⚠️ 傭兵帳本處理略過(' + (e.message || e) + '),不影響其他項'); }

    // 5) 上游離線收益(js/27)的暫存:三把鍵都以身分碼命名,不搬就變成永遠沒人清的孤兒,
    //    且離線暫存退回存檔內較舊的那份(存檔裡的 offlineHunt 才是權威,故收益本身不會錯)。
    //    ⚠️ 走 _lsGet/_lsSet/_lsRemove(與 js/27 同一層):這些鍵不經 LZ 壓縮,且打包版是檔案儲存不是 localStorage。
    //    撞號(同一組舊碼被多格共用)時分不出暫存屬於哪一格 → 一律清除,不硬塞給任一格:
    //    checkpoint 帶著 awaySince/狩獵圖/每分鐘產出,給錯格會結算出別人的離線收益。
    try {
      var offMoved = 0, offDropped = 0;
      Object.keys(byOldSeed).forEach(function (old) {
        var group = byOldSeed[old];
        var to = group.length === 1 ? group[0].newSeed : '';   // 唯一歸屬才搬,共用的一律丟棄
        OFFLINE_KINDS.forEach(function (kind) {
          var from = offlineKey(kind, old);
          var raw = _lsGet(from);
          if (raw == null) return;
          if (!to) { _lsRemove(from); offDropped++; return; }
          // 先寫新的、確認成功才刪舊的:寫不進去就原封留著,寧可留孤兒也不要把資料弄丟
          if (_lsSet(offlineKey(kind, to), raw)) { _lsRemove(from); offMoved++; }
        });
      });
      if (offMoved || offDropped) {
        note('離線收益暫存:' + offMoved + ' 筆改掛新身分' + (offDropped ? '、' + offDropped + ' 筆判不出歸屬已清除' : ''));
      }
    } catch (e) { note('⚠️ 離線暫存處理略過(' + (e.message || e) + '),不影響其他項'); }

    // 5.5) 安塔瑞斯每日通關(js/05,v3.8.34 起逐身分一把 key):不搬 → 那筆紀錄對不上,當天可以再通關一次,
    //      舊 key 也成為永遠沒人清的孤兒。逐格搬(每格身分各自獨立,不像離線暫存會有撞號歸屬問題);
    //      舊檔沒 enSeed 時核心用 legacy 身分(legacy|格號|名字|職業),兩種都試著搬。
    try {
      var antMoved = 0, antGroups = {};
      plan.forEach(function (e) {
        var olds = ['seed|' + e.oldSeed];
        if (!e.hadSeed) olds.push(['legacy', String(e.slot), e.name === '(未命名)' ? '' : e.name, e.cls].join('|'));
        olds.forEach(function (idOld) {
          var from = antDayKey(e.classic, idOld);
          (antGroups[from] = antGroups[from] || []).push(antDayKey(e.classic, 'seed|' + e.newSeed));
        });
      });
      // 舊碼被多格共用時：那筆「今天已通關」原本就同時擋住這幾格 → 拆開後每一格都各留一份，
      //   不然沒拿到的那幾格今天就能再打一次（等於換發送一次通關）。
      Object.keys(antGroups).forEach(function (from) {
        var raw = _lsGet(from);
        if (raw == null) return;
        var okAll = true;
        antGroups[from].forEach(function (to) { if (_lsSet(to, raw)) antMoved++; else okAll = false; });
        if (okAll) _lsRemove(from);   // 全部寫得進去才刪舊的,寧可留孤兒也不弄丟紀錄
      });
      if (antMoved) note('安塔瑞斯每日通關紀錄:' + antMoved + ' 筆改掛新身分');
    } catch (e) { note('⚠️ 安塔瑞斯每日通關處理略過(' + (e.message || e) + '),不影響其他項'); }

    // 6) 對照表留檔(很小,事後查帳用)
    try {
      var log = { at: Date.now(), map: plan.map(function (e) { return { slot: e.slot, from: e.oldSeed, to: e.newSeed }; }) };
      localStorage.setItem(REISSUE_LOG_KEY, JSON.stringify(log));
    } catch (e) {}

    return { ok: true, steps: steps };
  }

  // ── UI ────────────────────────────────────────────────────────────────────
  var modal = null, layer = null;

  function injectCss() {
    if (document.getElementById('m-rid-css')) return;
    var s = document.createElement('style');
    s.id = 'm-rid-css';
    s.textContent = [
      '#m-rid-modal{display:none;position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:1000;background:rgba(2,6,23,0.85);align-items:flex-start;justify-content:center;padding:24px 12px;font-family:system-ui,"Segoe UI",sans-serif;}',
      '#m-rid-modal.open{display:flex;}',
      '#m-rid-card{width:min(600px,96vw);max-height:calc(100dvh - var(--orig-bar-h,0px) - 48px);display:flex;flex-direction:column;background:#0f172a;border:1px solid #334155;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,.6);overflow:hidden;}',
      '#m-rid-head{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #1e293b;flex:0 0 auto;}',
      '#m-rid-title{font-size:16px;font-weight:bold;color:#fff;}',
      '#m-rid-close{width:34px;height:34px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;border-radius:8px;font-size:15px;cursor:pointer;line-height:1;}',
      '#m-rid-body{flex:1 1 auto;overflow-y:auto;padding:14px;color:#cbd5e1;font-size:13.5px;line-height:1.65;}',
      '#m-rid-foot{flex:0 0 auto;padding:12px 14px;border-top:1px solid #1e293b;display:flex;flex-direction:column;gap:10px;}',
      '.m-rid-h{color:#fcd34d;font-weight:bold;font-size:14px;margin:14px 0 6px;}',
      '.m-rid-h:first-child{margin-top:0;}',
      '.m-rid-box{background:#1e293b;border-radius:8px;padding:10px 12px;}',
      '.m-rid-warn{background:#3f1d1d;border:1px solid #7f1d1d;border-radius:8px;padding:10px 12px;color:#fecaca;}',
      '.m-rid-stop{background:#450a0a;border:2px solid #dc2626;border-radius:8px;padding:12px;color:#fee2e2;margin-bottom:4px;}',
      '.m-rid-stop b{color:#fca5a5;}',
      '.m-rid-type{color:#e2e8f0;font-size:13px;}',
      '.m-rid-type b{color:#fca5a5;font-family:ui-monospace,Consolas,monospace;}',
      '#m-rid-phrase{width:100%;margin-top:6px;padding:9px 10px;border:1px solid #475569;border-radius:8px;background:#0b1220;color:#e2e8f0;font-size:14px;}',
      '.m-rid-ok{background:#052e1a;border:1px solid #14532d;border-radius:8px;padding:10px 12px;color:#bbf7d0;}',
      '.m-rid-row{display:flex;justify-content:space-between;gap:10px;padding:3px 0;border-bottom:1px solid #263449;}',
      '.m-rid-row:last-child{border-bottom:0;}',
      '.m-rid-seed{font-family:ui-monospace,Consolas,monospace;font-size:11.5px;color:#94a3b8;}',
      '.m-rid-dup{color:#fca5a5;}',
      '.m-rid-chk{display:flex;align-items:flex-start;gap:9px;color:#e2e8f0;font-size:13px;cursor:pointer;}',
      '.m-rid-chk input{margin-top:3px;width:17px;height:17px;flex:0 0 auto;cursor:pointer;}',
      '#m-rid-go{width:100%;padding:11px;border:0;border-radius:8px;background:#b91c1c;color:#fff;font-size:14.5px;font-weight:bold;cursor:pointer;}',
      '#m-rid-go:disabled{background:#334155;color:#64748b;cursor:not-allowed;}',
      '#m-rid-ul{margin:0;padding-left:20px;}',
      '#m-rid-ul li{margin:4px 0;}'
    ].join('');
    document.head.appendChild(s);
  }

  function build() {
    injectCss();
    modal = document.createElement('div');
    modal.id = 'm-rid-modal';
    modal.innerHTML =
      '<div id="m-rid-card">' +
        '<div id="m-rid-head"><span id="m-rid-title">🆔 換發身分證</span>' +
        '<button id="m-rid-close" title="關閉">✕</button></div>' +
        '<div id="m-rid-body"></div>' +
        '<div id="m-rid-foot"></div>' +
      '</div>';
    document.body.appendChild(modal);
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    document.getElementById('m-rid-close').addEventListener('click', close);
  }

  function hide() { if (modal) modal.classList.remove('open'); layer = null; }
  function close() { if (layer && window.AFK_UI) AFK_UI.closeLayer(layer); else hide(); }

  function open() {
    if (!modal) build();
    var body = document.getElementById('m-rid-body');
    var foot = document.getElementById('m-rid-foot');

    // 已載入角色時嚴禁執行:磁碟換新碼而記憶體還是舊碼 → 該格從此靜默存不進去。
    //   ⚠️ 核心是 `let player`(js/01:1264),let 宣告的全域「不會」掛上 window ——
    //      寫成 window.player 會恆為 undefined、這道保護等於沒有(測試抓到過)。一律用 typeof 判。
    if (typeof player !== 'undefined' && player && player.cls) {
      body.innerHTML = '<div class="m-rid-warn"><b>請先回到主選單再操作</b><br>' +
        '目前正在遊玩角色。換發身分證必須在「還沒載入任何角色」的狀態下進行,' +
        '否則這個角色的進度會從此存不進去。<br><br>請先回主選單(或重新整理頁面),再從設定選單開啟本功能。</div>';
      foot.innerHTML = '';
      show();
      return;
    }

    var plan = buildPlan();
    if (!plan.length) {
      body.innerHTML = '<div class="m-rid-box">目前沒有任何角色存檔,不需要換發。</div>';
      foot.innerHTML = '';
      show();
      return;
    }

    var dupCount = plan.filter(function (e) { return e.dup; }).length;
    var rows = plan.map(function (e) {
      return '<div class="m-rid-row"><span>第 ' + e.slot + ' 格　' + esc(e.name) + '</span>' +
        '<span class="m-rid-seed' + (e.dup ? ' m-rid-dup' : '') + '">' + esc(e.oldSeed) +
        (e.dup ? ' ⚠ 撞號' : '') + '</span></div>';
    }).join('');

    body.innerHTML =
      '<div class="m-rid-stop"><b>🛑 大部分玩家用不到這個功能,也不需要用。</b><br>' +
      '它會<b>改寫你每一格存檔</b>,而且<b>沒有復原鈕</b>。本功能要配合遊戲內部的存檔格式運作,' +
      '<b>遊戲改版後格式若有變動,有可能導致存檔損毀</b>——動手前請務必先把<b>所有角色</b>匯出成檔案。<br>' +
      '只有在你曾經用匯出/匯入複製過角色、' +
      '而且正遇到下面其中一種狀況時才需要:<br>' +
      '<ul id="m-rid-ul"><li>匯入存檔時被擋下,出現「<b>相同角色已存在於存檔 N</b>」</li>' +
      '<li>寵物在不同角色之間互相搶,或是<b>放生鈕、收回鈕整個不見</b></li>' +
      '<li>血盟貢獻度、盟主身分好像和另一個角色<b>共用</b></li></ul>' +
      '沒有上述狀況的話,請直接關掉這個視窗,不要動它。</div>' +

      '<div class="m-rid-h">這是什麼</div>' +
      '<div class="m-rid-box">遊戲用一組看不見的「身分碼」分辨每個角色。用匯出/匯入複製出來的角色會共用同一組碼,' +
      '在遊戲眼中就是<b>同一個人</b>——寵物歸屬、血盟成員、傭兵都會互相打架,而且相同的存檔再也匯入不進來' +
      '(會出現「相同角色已存在」)。<br><br>本功能<b>把每一格都換發一組全新的身分碼</b>。換完之後:' +
      '<br>• 各格身分互相獨立,寵物/血盟/傭兵不再打架<br>' +
      '• 你手上的舊備份檔全部變成「陌生人」,<b>同一份存檔可以重複匯入成不同角色</b></div>' +

      '<div class="m-rid-h">目前狀況（' + plan.length + ' 個角色' +
        (dupCount ? '，其中 <span class="m-rid-dup">' + dupCount + ' 格身分碼重複</span>' : '') + '）</div>' +
      '<div class="m-rid-box">' + rows + '</div>' +

      '<div class="m-rid-h">⚠️ 換發後會有這些影響</div>' +
      '<div class="m-rid-warn"><ul id="m-rid-ul">' +
      '<li><b>寵物</b>——出戰中的寵物會跟著改掛到新身分,正常可用。但若名冊裡有<b>判斷不出屬於哪一格</b>的寵物,' +
      '會一律先<b>收回保管</b>(不會消失,自己重新出戰即可)。</li>' +
      '<li><b>血盟</b>——血盟本身、名稱、陣營、等級都不受影響,下次載入角色會自動重新加入。' +
      '但同一組舊碼被多格共用時,<b>成員記錄(含貢獻度)只會保留給格號最小的那一格</b>,其餘各格貢獻度從 0 開始' +
      '(貢獻度不足 5 點時開不了血盟 Buff,捐一點金幣就補回來)。<b>盟主身分</b>同樣只留給格號最小的那格。</li>' +
      '<li><b>傭兵</b>——<b>所有招募中的傭兵都會被解除</b>(換發後身分全部獨立,舊招募關係一併清掉,' +
      '順帶解決「角色卡在受僱身份、出不了安全區」的死結)。各角色之後到傭兵面板即可<b>重新招募</b>' +
      '(免費);每個傭兵的<b>喝水/技能設定會被記住、累積經驗會結算入帳</b>,不吃虧。</li>' +
      '<li><b>其他分頁</b>——如果你在別的分頁或另一台裝置開著同一個角色,那邊會停止寫入存檔' +
      '(這是刻意的保護)。換發後請把其他分頁全部關掉重開。</li>' +
      '<li><b>離線收益</b>——暫存資料會跟著改掛新身分。但<b>身分碼重複的那幾格</b>因為分不出暫存屬於誰,' +
      '會直接清掉,最多少算幾分鐘的背景時間(離線收益本身記在存檔裡,不受影響)。</li>' +
      '<li><b>安塔瑞斯每日通關</b>——今天已通關的紀錄會跟著改掛新身分，不會因此多打一次。</li>' +
      '<li><b>不受影響</b>——等級、裝備、背包、金幣、倉庫、收集冊、離線掛機紀錄完全不動。</li>' +
      '</ul></div>' +

      '<div class="m-rid-h">動手前請先匯出所有角色</div>' +
      '<div class="m-rid-warn">這個動作<b>沒有復原鈕</b>,而且會<b>改寫每一格存檔</b>。' +
      '遊戲改版後存檔格式若有變動,<b>有可能導致存檔損毀</b>——一旦發生,只有你自己的備份檔救得回來。<br>' +
      '請先回主選單用原本的<b>「匯出存檔」</b>,把<b>每一個角色</b>都存成檔案再繼續。' +
      '<br>(換發後這些備份檔依然能匯入,而且會被當成全新的角色。)</div>';

    // 兩道閘(勾選已備份 + 手動打字)才解鎖。打字這關沿用上游刪角的作法(js/13:844 要求輸入角色名),
    //   目的就是讓「手滑點到」不可能執行到底。
    foot.innerHTML =
      '<label class="m-rid-chk"><input type="checkbox" id="m-rid-agree">' +
      '<span>我已經把<b>所有角色都匯出成檔案備份</b>了,也知道萬一存檔損毀只能靠這些備份還原。</span></label>' +
      '<div class="m-rid-type">確認執行請輸入 <b>' + esc(CONFIRM_PHRASE) + '</b>:' +
      '<input type="text" id="m-rid-phrase" autocomplete="off" spellcheck="false" placeholder="' + esc(CONFIRM_PHRASE) + '"></div>' +
      '<button id="m-rid-go" disabled>開始換發全部 ' + plan.length + ' 個角色的身分證</button>';

    var agree = document.getElementById('m-rid-agree');
    var phrase = document.getElementById('m-rid-phrase');
    var go = document.getElementById('m-rid-go');
    function sync() { go.disabled = !(agree.checked && phrase.value.trim() === CONFIRM_PHRASE); }
    agree.addEventListener('change', sync);
    phrase.addEventListener('input', sync);
    go.addEventListener('click', function () { confirmRun(plan); });
    show();
  }

  function show() {
    modal.classList.add('open');
    layer = window.AFK_UI ? AFK_UI.openLayer(hide) : null;   // 手機返回鍵 / ESC 可關
  }

  function confirmRun(plan) {
    var msg = '即將把 ' + plan.length + ' 個角色全部換發新的身分碼,' +
      '每一格存檔都會被改寫。\n\n這個動作沒有復原鈕,做完只能靠你剛剛匯出的備份檔還原。\n\n確定要繼續嗎?';
    var run = function () { doRun(plan); };
    if (window.AFK_UI && AFK_UI.confirm) {
      AFK_UI.confirm({ title: '最後確認', message: msg, okText: '確定換發', cancelText: '再想想', danger: true, onOk: run });
    } else if (window.confirm(msg)) { run(); }
  }

  function doRun(plan) {
    var body = document.getElementById('m-rid-body');
    var foot = document.getElementById('m-rid-foot');
    var r;
    try { r = reissue(plan); }
    catch (e) { r = { ok: false, error: '發生未預期錯誤:' + (e.message || e), steps: [] }; }

    var list = r.steps.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
    if (r.ok) {
      body.innerHTML = '<div class="m-rid-ok"><b>✅ 換發完成</b><br>' +
        '所有角色都拿到新的身分碼了。你手上的舊備份檔現在可以直接匯入成不同角色。</div>' +
        '<div class="m-rid-h">做了這些</div><div class="m-rid-box"><ul id="m-rid-ul">' + list + '</ul></div>' +
        '<div class="m-rid-h">接下來</div><div class="m-rid-box">按下面的按鈕重新整理頁面讓變更生效。' +
        '若你有其他分頁開著這個遊戲,請一併關掉重開。</div>';
      foot.innerHTML = '<button id="m-rid-go">重新整理頁面</button>';
      document.getElementById('m-rid-go').addEventListener('click', function () { location.reload(); });
    } else {
      body.innerHTML = '<div class="m-rid-warn"><b>❌ 換發中止</b><br>' + esc(r.error) + '</div>' +
        (list ? '<div class="m-rid-h">中止前已完成的部分</div><div class="m-rid-box"><ul id="m-rid-ul">' + list + '</ul></div>' +
          '<div class="m-rid-warn">已完成的部分是有效的,但整體只做了一半。<b>請重新整理頁面後再執行一次</b>' +
          '(已換過的格會拿到再一組新碼,不影響正確性);若持續失敗,請用備份檔還原。</div>' : '');
      foot.innerHTML = '<button id="m-rid-go">重新整理頁面</button>';
      document.getElementById('m-rid-go').addEventListener('click', function () { location.reload(); });
    }
  }

  // ── 掛載 ──────────────────────────────────────────────────────────────────
  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  ready(function () {
    if (typeof _lzGet !== 'function' || typeof _lzSet !== 'function' ||
        typeof _saveWrap !== 'function' || typeof _saveUnwrap !== 'function' ||
        typeof _seedHash !== 'function') {
      console.warn('[AFK-reissueid] 缺少核心存檔函式,已停用。');
      return;
    }
    if (window.AFK_TOGGLES) {
      AFK_TOGGLES.register({
        id: 'reissueid', name: '換發身分證', group: '存檔工具', def: true, parent: 'storage',
        desc: '⚠️ 把複製出來的角色換成各自獨立的身分；會改寫全部存檔且無法復原'
      });
    }
    window.AFK_SETTINGS = window.AFK_SETTINGS || { _items: [], add: function (it) { this._items.push(it); } };
    // 標籤就要看得出是危險工具:它跟同選單裡那些純唯讀的查看工具(存檔大小/掛機紀錄/快取診斷)
    //   不同,會實際改寫每一格存檔,不能長得像「點點看也沒差」。
    AFK_SETTINGS.add({ label: '🆔 換發身分證（進階·會改存檔）', onClick: open });
    console.log('[AFK-reissueid] hooks OK — 設定選單已加入「換發身分證」。');
  });
})();

}catch(e){try{console.error("[pack] afk-reissueid.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
