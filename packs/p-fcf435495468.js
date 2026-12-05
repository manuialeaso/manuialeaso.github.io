/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-itemsearch.js, afk-invlist.js, afk-eqlist.js, afk-npclist.js, afk-npctext.js, afk-npclabel.js, afk-mobname.js, afk-trackinfo.js, afk-titles.js, afk-trackmaps.js, afk-relicguard.js, afk-wpnfix.js, afk-enhtarget.js, afk-retrial.js, afk-attrbatch.js, afk-dualele.js, afk-batchenh.js, afk-cursebatch.js, afk-sellguard.js, afk-battlebuffs.js, afk-skillbar.js, afk-toast.js, afk-touchtip.js, afk-notip.js, afk-dollcursor.js, afk-anyclass.js, afk-locksafe.js, afk-buyercompat.js, afk-traditional.js, afk-warehouse.js, afk-whbatch.js */
;try{/*@ afk-itemsearch.js */
/* ============================================================================
 * afk-itemsearch.js — 背包(武器/防具/道具分頁)的「名稱搜尋」
 *
 * 作法:搜尋框放在 #tab-content-panel 層(分頁 div 的「外面」)——核心 renderTabs 只重建各分頁
 *   div 的內容、不動 panel 本身 → 搜尋框永遠是同一顆節點,打字(含中文組字)不會被戰鬥掉寶/裝備
 *   刷新的重繪打斷。三個分頁共用同一個關鍵字;只在 武器/防具/道具 分頁顯示。
 * 過濾:比對列的 textContent(含名稱/詞綴/強化值,子字串命中即顯示),純顯示層、不動遊戲資料。
 *   ⚠ 隱藏一律 style.setProperty('display','none','important')——條列式外掛(afk-invlist)給每列
 *   display:flex !important,一般 inline display:none 會被壓過(=搜尋看起來沒作用,踩過)。
 * 列的位置:上游 1.8 皮膚把列放在 .classic-inventory-viewport 內層,先找它、沒有才退回分頁 div。
 * 優雅降級:renderTabs 不存在就安靜停用。
 * ========================================================================== */
(function () {
  'use strict';
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('itemsearch')) return;   // 🎚️ 外掛開關:關掉就透明放行原版行為

  var q = '';   // 三分頁共用的查詢字串(單一事實來源;框是常駐節點,值也一直在)
  var TAB_IDS = ['tab-weapons', 'tab-armors', 'tab-items'];

  function injectCss() {
    if (document.getElementById('afk-isearch-css')) return;
    var st = document.createElement('style');
    st.id = 'afk-isearch-css';
    st.textContent = [
      '#afk-isearch{flex:none;padding:6px 10px 4px;background:#1e293b;display:none;}',
      '#afk-isearch.is-on{display:block;}',
      '#afk-isearch input{width:100%;box-sizing:border-box;background:#0f172a;border:1px solid #475569;border-radius:8px;color:#e2e8f0;padding:6px 10px;font-size:16px;font-family:inherit;outline:none;}',   /* 📱 字級一定要 ≥16px:iOS Safari 對更小的輸入框會在聚焦時自動放大整頁、且不會自己縮回來(玩家回報「搜尋會自動放大」) */
      '#afk-isearch input:focus{border-color:#b89243;}',
      '#afk-isearch input::placeholder{color:#64748b;}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function norm(s) { return (s || '').toLowerCase(); }

  // 過濾「實際裝物品列的容器」的直接子元素:textContent 含關鍵字才顯示。
  function filterTab(tabId) {
    var tabDiv = document.getElementById(tabId);
    if (!tabDiv) return;
    var container = tabDiv.querySelector('.classic-inventory-viewport') || tabDiv;
    var kw = norm(q.trim());
    for (var i = 0; i < container.children.length; i++) {
      var el = container.children[i];
      if (el.id === 'afk-isearch') continue;
      if (el.classList.contains('classic-list-toolbar')) continue;   // 快速操作頭部不過濾
      if (!kw || norm(el.textContent).indexOf(kw) >= 0) el.style.removeProperty('display');
      else el.style.setProperty('display', 'none', 'important');     // !important:蓋過條列式的 display:flex !important
    }
  }
  function filterAll() { TAB_IDS.forEach(filterTab); }

  // 只在 武器/防具/道具 分頁顯示搜尋框
  function syncVisible() {
    var box = document.getElementById('afk-isearch');
    if (!box) return;
    var on = TAB_IDS.some(function (id) {
      var d = document.getElementById(id);
      return d && !d.classList.contains('hidden');
    });
    box.classList.toggle('is-on', on);
  }

  function ensureBox() {
    if (document.getElementById('afk-isearch')) return true;
    var panel = document.getElementById('tab-content-panel');
    var anchor = document.getElementById(TAB_IDS[0]);
    if (!panel || !anchor) return false;
    var box = document.createElement('div');
    box.id = 'afk-isearch';
    var inp = document.createElement('input');
    inp.id = 'afk-isearch-input'; inp.type = 'search'; inp.autocomplete = 'off';
    inp.placeholder = '🔍 搜尋名稱…(武/防/道具共用)';
    inp.addEventListener('input', function () { q = inp.value; filterAll(); });
    box.appendChild(inp);
    panel.insertBefore(box, panel.firstElementChild);   // 分頁 div 外面:核心重繪不會碰到
    syncVisible();
    return true;
  }

  if (typeof window.renderTabs === 'function' && !window.renderTabs.__afkISearch) {
    var _origTabs = window.renderTabs;
    var wrapped = function () {
      var r = _origTabs.apply(this, arguments);
      // 重建後的新列要重套目前的關鍵字。沒在搜尋(關鍵字空)時新列本來就全可見，
      // 整輪掃描純浪費——renderTabs 每次射箭/擊殺都會被呼叫，大背包一輪就是幾千次 style 操作。
      try { ensureBox(); if (norm(q.trim())) filterAll(); } catch (e) {}
      return r;
    };
    wrapped.__afkISearch = true;
    window.renderTabs = wrapped;
  }

  if (typeof window.switchTab === 'function' && !window.switchTab.__afkISearch) {
    var _origSwitch = window.switchTab;
    var wrappedSwitch = function () {
      var r = _origSwitch.apply(this, arguments);
      try { ensureBox(); syncVisible(); } catch (e) {}
      return r;
    };
    wrappedSwitch.__afkISearch = true;
    window.switchTab = wrappedSwitch;
  }

  injectCss();
  ensureBox();
  if (typeof window.renderTabs === 'function') {
    console.log('[AFK-itemsearch] hooks OK — 背包(武/防/道)分頁支援名稱搜尋。');
  } else {
    console.warn('[AFK-itemsearch] 找不到 renderTabs,名稱搜尋停用。');
  }
})();

}catch(e){try{console.error("[pack] afk-itemsearch.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-invlist.js */
/**
 * afk-invlist.js — 背包「條列式」顯示（像我方舊 main：一行一物品，取代上游 1.8 皮膚格狀）
 *
 * 上游 v3.0.40 起背包改成「1.8 皮膚」：.classic-inventory-shell(背景藝術圖·固定比例) 內
 *   .classic-inventory-viewport(4 欄 grid) 排 .list-item(格狀·以圖示為主)。我方舊 main 是條列式
 *   (一行一物品：小圖示 + 全名 + 詞綴/強化/廢品標籤)。
 *
 * 這支「純 CSS 覆寫」把外殼藝術拆掉、grid 改成單欄列表、每格改成整寬一行。桌機/手機通用、可開關
 *   (關掉 → body 不帶 .afk-invlist → 完全回上游格狀皮膚)。item 內容本來就含圖示+全名，改排版即成條列。
 */
(function () {
    'use strict';
    if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('invlist')) return;   // 🎚️ 外掛開關

    // 一列的幾何(與下面 .list-item 那條規則對應)。ROW_BOX 是實測的整列高度——min-height 只是地板(34)，
    //   內容(圖示 + 一行字)實際把它撐到 38；量法見下面 ROW_CONTENT_H 的註解。
    var ROW_BOX = 38, ROW_PADDING_Y = 5 * 2, ROW_BORDER_Y = 1 * 2;
    var ROW_CONTENT_H = ROW_BOX - ROW_PADDING_Y - ROW_BORDER_Y;

    var CSS = [
        // 外殼：拆掉藝術背景圖與固定比例，改成「吃掉分頁剩餘高度」的彈性容器。
        //   ⚠ 不可用 height:100%：分頁是直向 flex，外殼上面還有「快速操作」工具列(約 55px)，
        //     100% 是對「分頁全高」算的 → 外殼比剩餘空間高一截、底部被 overflow:hidden 裁掉又捲不到
        //     (桌機看不到背包最後幾列、也找不到地方拉·玩家回報)。flex:1+min-height:0 才是扣掉工具列後的剩餘高。
        'body.afk-invlist .classic-inventory-shell{aspect-ratio:auto !important;background:none !important;flex:1 1 auto !important;height:auto !important;min-height:0 !important;max-width:100% !important;}',
        // 視窗：絕對定位的 4 欄 grid → 靜態單欄直向清單，正常捲動
        //   ⚠ iOS 觸控捲動：溢出量小時（如武器只多幾件）沒有 -webkit-overflow-scrolling:touch 會滑不動、
        //     觸控被外層 #game-screen 吃掉（防具/道具溢出大反而滑得動）。補齊 iOS 觸控三件套。
        'body.afk-invlist .classic-inventory-viewport{position:static !important;inset:auto !important;left:auto !important;top:auto !important;width:100% !important;height:100% !important;display:flex !important;flex-direction:column !important;gap:3px !important;padding:4px !important;grid-template-columns:none !important;grid-auto-rows:auto !important;background:transparent !important;overflow-y:auto !important;-webkit-overflow-scrolling:touch !important;touch-action:pan-y !important;overscroll-behavior:contain !important;}',
        // 每格：滿寬一行(圖示 + 名稱靠左、勾選/標籤靠右)
        //   ⚠ flex:0 0 auto 不可省：viewport 是固定高的直向 flex，子項預設會被壓縮 →
        //     物品一多列高被壓到 min-height 以下，而本檔又把 overflow 改成 visible(格狀皮膚原本靠 hidden 裁掉)
        //     → 名稱直接溢出疊到下一列上(玩家回報「背包名稱疊在一起」)。列各自撐開、整份交給捲軸。
        'body.afk-invlist .classic-inventory-viewport > .list-item{flex:0 0 auto !important;width:100% !important;height:auto !important;min-height:34px;aspect-ratio:auto !important;display:flex !important;align-items:center !important;justify-content:space-between !important;padding:5px 9px !important;border:1px solid #334155 !important;border-radius:6px !important;background:rgba(15,23,42,.55) !important;box-shadow:none !important;overflow:visible !important;}',
        // 📜 只排版「畫得到的那幾列」：條列式把整份背包攤成一長條（2083 件的真實存檔＝防具分頁 1405 列、
        //   近 58,000px 高），瀏覽器一次就得把每一列都排版 → 之後遊戲裡**任何一次讀版面**
        //   （getBoundingClientRect、設 scrollTop）都要把整份清單重排一遍。而遊戲每秒做幾十次這種事
        //   （8fps 貼圖換向、狀態列對位、掉一件東西就重建清單），手指正在滑的時候主執行緒被鎖住幾百毫秒、
        //   來不及畫的區塊送出空白 → 玩家看到「上下滑動時畫面閃爍破圖」（2026-08-10 回報）。
        //   實測（手機模擬 412×915・防具分頁・交錯 A/B 各 4 輪取中位數）：
        //     一次強制重排 117ms → 25ms；掉一件東西重建清單 288ms → 208ms。
        //   捲動幾何完全不變：300 步 × 100px（涵蓋 30,000px）逐步比對，位移偏差 0px、捲動高度全程不變。
        // ⚠ contain-intrinsic-size 給的是**內容框**高度，padding 與框線瀏覽器會自己加上去 ——
        //   直接填整列的 38px 會讓捲動高度多算 35%（踩過：58,045 → 79,199）。
        //   `auto` 關鍵字＝已經進過畫面的列改用實測值，所以這個估值只影響「從沒被捲到過」的列，
        //   日後列高變了也會自己修正。不認得 content-visibility 的瀏覽器（iOS < 18）整條忽略、行為同以前。
        'body.afk-invlist .classic-inventory-viewport > .list-item{content-visibility:auto;contain-intrinsic-size:auto ' + ROW_CONTENT_H + 'px;}',
        'body.afk-invlist .classic-inventory-viewport > .list-item:hover{border-color:#7dd3fc !important;filter:none;background:rgba(30,41,59,.75) !important;}',
        // 🚫 無法裝備／無法學習：上面那條整片鋪底的 background 帶 !important，會把核心給的 bg-red-950/40
        //   壓掉（Tailwind 那個 class 沒有 !important）→ 條列式下「能不能穿」只剩右側一個 10px 紅字，
        //   滑過一整排根本認不出來。這裡把紅底補回來，再加左緣紅條讓它在一長串裡跳出來。
        //   兩種選法各自寫成獨立規則、不可併成 selector list：:has() 在舊瀏覽器（iOS < 15.4）不認得，
        //   併在一起會讓整條規則連同前半段一起失效。
        'body.afk-invlist .classic-inventory-viewport > .list-item.bg-red-950\\/40{background:rgba(80,12,22,.55) !important;border-color:#9f1239 !important;border-left-width:4px !important;}',
        'body.afk-invlist .classic-inventory-viewport > .list-item:has(.classic-item-flags .text-red-500){background:rgba(80,12,22,.55) !important;border-color:#9f1239 !important;border-left-width:4px !important;}',
        'body.afk-invlist .classic-inventory-viewport > .list-item.bg-red-950\\/40:hover{background:rgba(110,18,30,.7) !important;}',
        'body.afk-invlist .classic-inventory-viewport > .list-item:has(.classic-item-flags .text-red-500):hover{background:rgba(110,18,30,.7) !important;}',
        'body.afk-invlist .classic-item-main{justify-content:flex-start !important;gap:8px !important;width:auto !important;height:auto !important;flex:1 1 auto;min-width:0;}',
        'body.afk-invlist .classic-icon-box{width:26px !important;height:26px !important;flex:0 0 26px !important;}',
        'body.afk-invlist .classic-icon-box img,body.afk-invlist .classic-item-main .classic-icon-box img{width:100% !important;height:100% !important;}',
        'body.afk-invlist .classic-name-box{display:flex !important;flex-flow:row wrap !important;align-items:baseline !important;gap:0 8px !important;justify-content:flex-start !important;text-align:left !important;min-width:0;width:auto !important;height:auto !important;}',
        'body.afk-invlist .classic-item-flags{white-space:normal !important;}',
        // 格狀皮膚把強化值/數量、🔒、廢品標籤都絕對定位在「圖示格」四角，但條列模式下它們的定位錨
        //   .classic-item-main 是整條列 → 會壓在名稱上。強化值/數量 getItemFullName 已含(+9、(3))→ 直接收掉；
        //   🔒 與 廢品 改回文流排在名稱後面。
        'body.afk-invlist .classic-inventory-viewport > .list-item .classic-icon-corner-value{display:none !important;}',
        'body.afk-invlist .classic-inventory-viewport > .list-item .classic-item-lock-badge,body.afk-invlist .classic-inventory-viewport > .list-item .classic-item-junk-label{position:static !important;left:auto !important;right:auto !important;top:auto !important;bottom:auto !important;flex:0 0 auto !important;width:auto !important;height:auto !important;max-width:none !important;max-height:none !important;margin-left:6px !important;background:transparent !important;}',
        // 條列不需要「空格填充」與皮膚捲動箭頭
        'body.afk-invlist .classic-inventory-scroll{display:none !important;}',
        // 11-20 Ping 回報「點道具會跳到下面兩格、再點又彈回來，一直往下跑」：電腦版長名稱會換成兩、三行（列高 38／60／84 混在一起），
        //   但可視範圍（afk-perf）與 content-visibility 都假設每列 38px → 清單一重建（點道具就會重建）位置就跑掉。
        //   電腦版名稱改成一行、放不下用「…」，每列一樣高；完整名稱在點開的道具說明裡。手機合併版（m-unified）有自己的兩行固定列高，不動。
        'body.afk-invlist:not(.m-unified) .classic-inventory-viewport .classic-name-box{flex-wrap:nowrap !important;overflow:hidden !important;}',
        'body.afk-invlist:not(.m-unified) .classic-inventory-viewport .classic-name-box > span:not(.classic-slot-name):not(.classic-item-flags){display:block !important;min-width:0 !important;flex:0 1 auto !important;white-space:nowrap !important;overflow:hidden !important;text-overflow:ellipsis !important;}',
        'body.afk-invlist:not(.m-unified) .classic-inventory-viewport .classic-item-flags{flex:0 0 auto !important;white-space:nowrap !important;}',
        // 11-20：關掉捲動錨定——清單補建（afk-perf 可視範圍）時瀏覽器會想「保持某一列不動」而自己改捲動位置，跟補建互相追 → 一直往下跑
        'body.afk-invlist .classic-inventory-viewport{overflow-anchor:none !important;}',
        'body.afk-invlist .classic-grid-empty{display:none !important;}',
        // 上游把這個捲動區的捲軸關掉(scrollbar-width:none)，因為皮膚背景圖畫了假的上下箭頭鈕；
        //   但條列模式把那兩顆假箭頭藏了 → 桌機變成兩邊都沒有、只剩滾輪(玩家回報「只有能力那格有拉條」)。
        //   只給有精準指標的桌機開回真捲軸(手機用手指捲、不必佔 8px 寬)。
        '@media (hover:hover) and (pointer:fine){',
        'body.afk-invlist .classic-inventory-viewport{scrollbar-width:thin !important;scrollbar-color:#8a6547 #17161b !important;}',
        'body.afk-invlist .classic-inventory-viewport::-webkit-scrollbar{width:8px !important;height:8px !important;}',
        'body.afk-invlist .classic-inventory-viewport::-webkit-scrollbar-track{background:#17161b;border-radius:2px;}',
        'body.afk-invlist .classic-inventory-viewport::-webkit-scrollbar-thumb{background:#5c4739;border:1px solid #8a6547;border-radius:2px;}',
        '}'
    ].join('\n');

    var st = document.createElement('style'); st.id = 'afk-invlist-style'; st.textContent = CSS;
    (document.head || document.documentElement).appendChild(st);

    function on() { if (document.body) document.body.classList.add('afk-invlist'); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', on);
    else on();
    // 保險：有些流程可能重設 body class → 定期確保還在（背景分頁跳過）
    setInterval(function () { if (!document.hidden) on(); }, 3000);

    try { console.log('[AFK-invlist] hooks OK — 背包條列式已套用（可於外掛開關關閉回原版格狀）。'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-invlist.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-eqlist.js */
/**
 * afk-eqlist.js — 「裝備」分頁條列式
 *
 * 核心的 renderTabs 本來就把 #tab-equip 畫成完整的部位條列(圖示/E 角標/套裝發光/
 * 鎖定/戒指等級需求/點列開物品視窗),只是 js/19 的嵌入式 12 格圖形視窗會整面蓋在上面。
 * 本外掛只做一件事:包 setEquipmentPanelEmbedded(切到裝備分頁的唯一入口,js/10 switchTab
 * 呼叫),一律以 orig(false) 讓圖形視窗不顯示(false 同時還原 host 占位 class 與高度),
 * 底下核心自己維護的條列就露出來。不自己刻列表 → 零渲染分歧、零維護負擔。
 * 關掉外掛開關 → 完全回原版圖形視窗。
 */
(function () {
    'use strict';
    if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('eqlist')) return;   // 🎚️ 外掛開關
    if (typeof window.setEquipmentPanelEmbedded !== 'function') {
        try { console.warn('[AFK-eqlist] 缺核心函式(setEquipmentPanelEmbedded),裝備條列式停用。'); } catch (e) {}
        return;
    }

    var _orig = window.setEquipmentPanelEmbedded;
    // The unified phone character page uses the same native paper-doll as its preview.
    // Keep the saved desktop list preference without hiding the phone equipment page.
    // 11-16 Ping：手機版也照「裝備條列式」設定（勾了就條列，取消勾選才是圖形）
    window.setEquipmentPanelEmbedded = function (visible) { return _orig.call(this, false); };

    try { console.log('[AFK-eqlist] hooks OK — 裝備分頁條列式已啟用(外掛開關可關回圖形視窗)。'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-eqlist.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-npclist.js */
/**
 * afk-npclist.js — 村莊 NPC 條列式(比照裝備/背包條列式)
 *
 * 開啟時把村莊畫面的「地圖站位 NPC」(#town-npc-map)換成一行一 NPC 的列表:
 * sprite 圖示+名稱+職稱+一句介紹,點列=開該 NPC 功能(同點地圖上的 NPC)。
 * 作法:包 renderTownNPCMap(村莊 NPC 渲染唯一入口;可見性過濾/入口告示/玩家收購
 * NPC 的規則全在核心內)——讓原函式照跑建好 .town-npc 元素,再從那些元素「鏡射」
 * 出列表列,點列代理原元素的 click(零重複核心規則,核心改過濾/新增 NPC 自動跟上);
 * 地圖本體用 body class + CSS 藏起來。NPC 功能視窗是浮動視窗(不切視圖),列表照常駐。
 * 關掉外掛開關 → 完全回原版地圖站位。
 */
(function () {
    'use strict';
    if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('npclist')) return;   // 🎚️ 外掛開關
    if (typeof window.renderTownNPCMap !== 'function' || !document.getElementById('town-npc-map')) {
        try { console.warn('[AFK-npclist] 缺核心掛點(renderTownNPCMap/#town-npc-map),村莊 NPC 條列式停用。'); } catch (e) {}
        return;
    }

    var st = document.createElement('style');
    st.id = 'afk-npclist-css';
    st.textContent = [
        'body.afk-npclist #town-npc-map{display:none!important;}',
        '#afk-npclist{width:100%;flex:1 1 auto;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:5px;padding-bottom:12px;}',
        // 🚨 flex:0 0 auto 不可拿掉:列表是 flex column,列預設 flex-shrink:1 → 列數一多就被容器高度「壓扁」,
        //    壓到 min-height 後兩行介紹的字直接被裁掉(看起來像字太擠)。要的是「列各自撐開、整份用捲的」。
        '.afk-npcl-row{flex:0 0 auto;display:flex;align-items:center;gap:10px;min-height:46px;padding:9px 12px;border:1px solid #334155;border-radius:8px;background:rgba(15,23,42,.55);color:#e2e8f0;text-align:left;cursor:pointer;width:100%;font-size:14px;}',
        '.afk-npcl-row:hover{background:rgba(30,41,59,.85);}',
        '.afk-npcl-ico{flex:0 0 40px;width:40px;height:40px;display:flex;align-items:flex-end;justify-content:center;overflow:hidden;}',
        '.afk-npcl-ico img{max-width:100%;max-height:100%;object-fit:contain;}',
        '.afk-npcl-main{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:3px;}',
        '.afk-npcl-name{font-weight:700;}',
        '.afk-npcl-title{color:#94a3b8;font-size:12px;font-weight:400;margin-left:6px;}',
        '.afk-npcl-desc{color:#94a3b8;font-size:12.5px;line-height:1.55;overflow-wrap:anywhere;}',
        // 📐 核心給 #town-view 的 16:9 是為了「800×450 的地圖圖片」;地圖已被換成列表 → 這個比例只會把
        //    列表壓成一小條、下面留一大片空白。改成吃滿剩餘高度(整條鏈都要放行,否則某一層 flex:0 0 auto 就卡住)。
        //    只在手機動:桌機 800×450 本來就夠放,不需要改版面。
        '@media (max-width: 768px), (max-height: 520px) and (pointer: coarse){',
        'body.afk-npclist #game-screen.afk-town-visible #col-center{flex:1 1 auto !important;min-height:0;}',
        'body.afk-npclist #col-center.afk-town-column #map-view-panel{flex:1 1 auto !important;min-height:0;}',
        'body.afk-npclist #town-view:not(.hidden){aspect-ratio:auto !important;height:auto !important;flex:1 1 auto !important;min-height:200px;}',
        '}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
    document.body.classList.add('afk-npclist');
    const townView = document.getElementById('town-view'), gameScreen = document.getElementById('game-screen');
    if (townView && gameScreen) {
        const syncTown = () => gameScreen.classList.toggle('afk-town-visible', !townView.classList.contains('hidden'));
        syncTown();
        new MutationObserver(syncTown).observe(townView, {attributes: true, attributeFilter: ['class']});
    }

    function buildList(townId) {
        var map = document.getElementById('town-npc-map'); if (!map) return;
        var host = document.getElementById('afk-npclist');
        if (!host) { host = document.createElement('div'); host.id = 'afk-npclist'; map.insertAdjacentElement('afterend', host); }
        host.innerHTML = '';
        var npcs = (typeof DB !== 'undefined' && DB.towns && DB.towns[townId] && DB.towns[townId].npcs) || [];   // DB 是 let 全域,不在 window 上
        map.querySelectorAll('.town-npc').forEach(function (el) {
            var nameEl = el.querySelector('.tn-name'), titleEl = el.querySelector('.tn-title'), bodyImg = el.querySelector('.tn-body');
            var name = nameEl ? nameEl.textContent : '';
            var data = null;
            for (var i = 0; i < npcs.length; i++) if (npcs[i].n === name) { data = npcs[i]; break; }

            var row = document.createElement('button');
            row.type = 'button'; row.className = 'afk-npcl-row';
            var ico = document.createElement('span'); ico.className = 'afk-npcl-ico';
            if (bodyImg && bodyImg.getAttribute('src')) {
                var img = document.createElement('img');
                img.src = bodyImg.getAttribute('src'); img.alt = ''; img.draggable = false;
                var tint = bodyImg.style && bodyImg.style.filter; if (tint) img.style.filter = tint;
                img.onerror = function () { this.remove(); };
                ico.appendChild(img);
            }
            var main = document.createElement('span'); main.className = 'afk-npcl-main';
            var line1 = document.createElement('span');
            var nm = document.createElement('span'); nm.className = 'afk-npcl-name'; nm.textContent = name;
            var tt = document.createElement('span'); tt.className = 'afk-npcl-title'; tt.textContent = titleEl ? titleEl.textContent : '';
            line1.appendChild(nm); line1.appendChild(tt);
            main.appendChild(line1);
            if (data && data.d) {
                var de = document.createElement('span'); de.className = 'afk-npcl-desc'; de.textContent = data.d;
                main.appendChild(de);
            }
            row.appendChild(ico); row.appendChild(main);
            row.addEventListener('click', function () { el.click(); });   // 代理原地圖 NPC 的點擊(interactNPC/浮動入口/玩家收購)
            host.appendChild(row);
        });
    }

    // 地圖被我們用 display:none 藏起來,但核心的站立動畫(_townNpcAnimTick)只認 .hidden class →
    // 它會對看不見的 NPC 每秒換 8 次 sprite src(8 隻 NPC＝每秒 64 次),停在村莊就一直跑,純浪費電。
    // 不去搶 .hidden(核心開關 NPC 功能視窗時會自己加減),改成清空動畫清單＝畫面凍在第 0 幀。
    // 反正地圖看不見,凍住沒有任何損失;清單圖示也因此每次都是同一幀。
    function freezeMapAnim() {
        if (typeof _townNpcSprites === 'undefined' || !Array.isArray(_townNpcSprites)) return;
        _townNpcSprites.length = 0;
    }

    var _orig = window.renderTownNPCMap;
    window.renderTownNPCMap = function (townId) {
        var r = _orig.apply(this, arguments);
        try { buildList(townId); } catch (e) {}
        freezeMapAnim();   // 一定要排在 buildList 之後:清單是從地圖那些 .tn-body 鏡射出來的
        return r;
    };

    try { console.log('[AFK-npclist] hooks OK — 村莊 NPC 條列式已啟用(外掛開關可關回地圖站位)。'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-npclist.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-npctext.js */
/* ============================================================================
 * afk-npctext.js — NPC／物品說明文字校正（只改顯示用的 d，不動任何數值與功能）
 *
 * 核心 js/00-data.js 不能直接改，這裡在載入時覆寫幾段寫得不清楚或跟實際規則不符的說明：
 *   ‧芬／喬爾／萊恩「提供物品製作服務」→ 列出實際能做的成品（取自 CRAFT_RECIPES[npc.id]）
 *   ‧拉達爾：製作畫面跟莫莉共用 CRAFT_RECIPES.npc_moli（js/14 renderMoliCraft），列出那份成品
 *   ‧倉庫 NPC「四個存檔角色共用」→ 倉庫依模式分桶（js/12 whKey／modeSuffix：一般、經典各一個），所有存檔位共用
 *   ‧魔法娃娃商人：卡片合成實際是「同階已開圖鑑卡任意湊 10 張」可跨怪（js/15 _cardSynthGreedy），另有銀／金卡兌換與娃娃合成
 *   ‧希米哲：SHIMIZHE_REWARDS 五件藍海賊裝備任選一件（js/12 shimizheEx）
 *   ‧賦予武器／盔甲／飾品祝福卷軸：沒有任何用途（noUse、無配方／任務使用、p:0）
 * 不是開關；經典模式也套用（經典只記 NPC id，不還原說明文字）。
 * 載入順序：放在 js/00-data.js、js/14-craft-pandora.js 之後即可；載入當下跑一次，window load 時再跑一次，
 *   讓之後才加進 DB.towns 的倉庫 NPC 也套到。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var itemN = function (id) { try { var d = DB.items[id]; return d && d.n ? d.n : null; } catch (e) { return null; } };
  var recipeNames = function (key) {
    try {
      var rs = (typeof CRAFT_RECIPES !== 'undefined' && CRAFT_RECIPES[key]) || [], out = [];
      rs.forEach(function (r) { var n = r && itemN(r.result); if (n && out.indexOf(n) < 0) out.push(n); });
      return out;
    } catch (e) { return []; }
  };
  var CRAFT = {
    npc_finn: ['芬在工坊裡敲打不停，', 'npc_finn'],
    npc_joel: ['喬爾是個沉默而可靠的老匠人，', 'npc_joel'],
    npc_ryan: ['萊恩在爐火旁默默打磨成品，', 'npc_ryan'],
    npc_ladal: ['拉達爾揉皮裁料樣樣精通，', 'npc_moli']
  };
  var WH_TAIL = '所有存檔角色共用（經典模式的角色另外共用一個倉庫）。';
  var apply = function () {
    if (typeof DB === 'undefined' || !DB.towns) return;
    Object.keys(DB.towns).forEach(function (t) {
      ((DB.towns[t] && DB.towns[t].npcs) || []).forEach(function (npc) {
        if (!npc || !npc.id) return;
        var c = CRAFT[npc.id];
        if (c) {
          var names = recipeNames(c[1]);
          if (names.length) npc.d = c[0] + '能用材料製作：' + names.join('、') + '。';
          return;
        }
        if (npc.type === 'warehouse' && typeof npc.d === 'string') {
          npc.d = npc.d.replace(/(四個|所有)存檔角色共用。?$/, WH_TAIL);
          return;
        }
        if (npc.id === 'npc_doll_merchant') {
          npc.d = '蒐羅怪物卡片的魔法娃娃商人。卡片合成：已開通圖鑑的同階卡片（普卡或銀卡）任意湊滿 10 張，就換 1 張高一階的卡片——不同怪物的卡可以混著湊，換出來的是你持有最多張的那隻怪物（上鎖的卡不會被拿去用）。'
            + '圖鑑已開到金階的怪物，多出來的銀卡 1 張換 1 個魔法娃娃的袋子、金卡 1 張換 1 個高級魔法娃娃的盒子。這裡也能合成魔法娃娃。';
          return;
        }
        if (npc.id === 'npc_shimizhe') {
          var rw = []; try { rw = (typeof SHIMIZHE_REWARDS !== 'undefined' ? SHIMIZHE_REWARDS : []).map(itemN).filter(Boolean); } catch (e) {}
          if (rw.length) npc.d = '希米哲在岸邊久候，盼著尋回亡子的遺物。帶來 兒子的信、兒子的遺骸、兒子的肖像畫 各一，可從 ' + rw.join('、') + ' 中任選一件兌換。';
        }
      });
    });
    ['new_item_bless_wpn', 'new_item_bless_arm', 'new_item_bless_acc'].forEach(function (id) {
      try { if (DB.items && DB.items[id]) DB.items[id].d = '很久以前的祝福卷軸，現在已經沒有任何用途。'; } catch (e) {}
    });
  };
  apply();
  try { W.addEventListener('load', apply); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-npctext.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-npclabel.js */
/* ============================================================================
 * afk-npclabel.js — 村莊 NPC 的名牌不要跑出畫面外
 *
 * 問題(玩家回報·已重現):炎魔謁見所的「炎魔的輔佐官」名字看不到。
 *   量出來的原因是**上方出界**,不是左右:名牌是貼在 NPC 立繪的正上方
 *   (css/style.css 的 .tn-label:bottom:100% + margin-bottom),而這位站得高(y=32%)、
 *   立繪又特別高 → 名牌整個跑到地圖頂端**外面** 68px,被上面的面板蓋掉。
 *   ⚠️ 這與視窗寬度無關:實測 1400 / 1024 / 860 三種寬度都一樣差 68px(所以不是「窄視窗才有」)。
 *
 *   核心的 _resolveTownLabelOverlap 只在「為了閃開別的名牌而往上抬」時檢查地圖頂端,
 *   **名牌自己天生就在頂端外**的情況它不管(那不是它抬上去的)。
 *
 * 作法:包住核心那支,等它排完之後把每個名牌夾回「地圖與視窗的交集」內——
 *   上方出界 → 調 margin-bottom 把它往下壓(與核心同一個位移管道,不會互相打架);
 *   左右出界 → 用 translateX 微調(順手處理:名字長又站得靠邊的 NPC 同樣會被切,如視窗
 *   窄到 860px 時這位的名牌右緣就會超出瀏覽器)。
 *   視窗大小改變時重跑一次(核心不會為了 resize 重排名牌)。
 *
 * 優雅降級:找不到那支核心函式就 console.warn 後安靜停用,不影響遊戲。
 * ========================================================================== */
(function () {
  'use strict';

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'npclabel', name: '村莊名牌不出界', group: '遊戲介面', def: true,
      desc: '村莊裡站得高或靠邊的 NPC，名字不會跑到畫面外'
    });
    if (!AFK_TOGGLES.enabled('npclabel')) return;
  }

  var PAD = 4;   // 離邊緣留一點縫,不要貼死

  function clamp() {
    var map = document.getElementById('town-npc-map');
    if (!map || map.classList.contains('hidden')) return;
    var mr = map.getBoundingClientRect();
    // 版面還沒安定就別夾:剛切進村莊時量到的地圖矩形可能是暫時值(高度極小/位置還在 0),
    //   那時算出來的「可視上緣」是錯的,會得到「不用移」的結論而卡在錯的位置(踩過:時好時壞)
    if (!mr.width || mr.height < 60) return;
    // 看得見的範圍＝地圖 ∩ 視窗(窄視窗時地圖自己就有一截在畫面外)
    var minX = Math.max(mr.left, 0) + PAD;
    var maxX = Math.min(mr.right, window.innerWidth || mr.right) - PAD;
    var minY = Math.max(mr.top, 0) + PAD;
    // 核心量位移時會除以縮放比,這裡沿用同一套(地圖被 CSS 縮放時才不會壓過頭)
    var scale = (mr.width / (map.offsetWidth || mr.width)) || 1;

    var npcs = map.querySelectorAll('.town-npc');
    var i, el, l, r;

    // ① 名牌被擠到地圖上方外面 → **把整個 NPC 往下挪**,而不是把名牌壓到牠臉上。
    //    (先把牠往下移到名牌進得來為止;牠自己的腳不可以掉出地圖下緣。)
    for (i = 0; i < npcs.length; i++) {
      el = npcs[i]; l = el.querySelector('.tn-label');
      if (!l) continue;
      // 🚨 用 margin-top 位移,**不可以用 transform**:.town-npc 的 CSS 帶
      //    `transition: transform .12s`,設完馬上量會量到動畫途中的值 → 下面兩步依據錯的數字
      //    再補一次位移,結果名牌被推到立繪身上(踩過,而且時好時壞)。margin 沒有 transition。
      el.style.marginTop = '';                        // 先歸零再量(冪等:重跑不會越推越下面)
      r = l.getBoundingClientRect();
      if (!r.height || r.top >= minY) continue;
      var need = (minY - r.top) / scale;
      var er = el.getBoundingClientRect();
      var room = (Math.min(mr.bottom, window.innerHeight || mr.bottom) - PAD - er.bottom) / scale;
      var dy = Math.max(0, Math.min(need, room));     // 沒空間就有多少挪多少,剩下的交給 ②
      if (dy > 0.5) el.style.marginTop = Math.round(dy) + 'px';
    }

    // ②③ 11-12 起由核心 _resolveTownLabelOverlap 處理（上下左右找空位、不出地圖），這裡只清掉舊版留下的位移
    for (i = 0; i < npcs.length; i++) { l = npcs[i].querySelector('.tn-label'); if (l) l.style.transform = ''; }
  }

  function init() {
    if (typeof window._resolveTownLabelOverlap !== 'function') {
      console.warn('[AFK-npclabel] 找不到核心的名牌排版函式，名牌防出界停用（遊戲照常運作）。');
      return;
    }
    if (window._resolveTownLabelOverlap.__afkNpcLabel) return;
    var orig = window._resolveTownLabelOverlap;
    var burst = [];
    function clampSoon() {   // 立繪是逐張載入的,版面會再動好幾次 → 補跑幾次直到安定(clamp 是冪等的)
      burst.forEach(clearTimeout); burst = [];
      try { clamp(); } catch (e) {}   // 純視覺,出錯不影響遊戲
      [120, 400, 900].forEach(function (ms) {
        burst.push(setTimeout(function () { try { clamp(); } catch (e) {} }, ms));
      });
    }
    // 11-12：順序改成「先把太高的 NPC 往下挪 → 再讓核心排名牌」，不然核心排好的名牌又被這裡推亂（手機上全部疊在一起）
    var run = function () { try { clamp(); } catch (e) {} return orig.apply(this, arguments); };
    clampSoon = function () {
      burst.forEach(clearTimeout); burst = [];
      [120, 400, 900].forEach(function (ms) { burst.push(setTimeout(function () { try { run(); } catch (e) {} }, ms)); });
    };
    window._resolveTownLabelOverlap = function () {
      var r = run.apply(this, arguments);
      clampSoon();
      return r;
    };
    window._resolveTownLabelOverlap.__afkNpcLabel = true;

    var t = null;
    window.addEventListener('resize', function () {
      clearTimeout(t);
      t = setTimeout(function () { try { run(); } catch (e) {} }, 120);
    });

    console.log('[AFK-npclabel] hooks OK — 村莊 NPC 名牌會夾在畫面內。');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-npclabel.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-mobname.js */
/* ============================================================================
 * afk-mobname.js — 顯示怪物名稱模式(首頁「⚙ 其他功能」設定項)
 *
 * 原版行為:戰鬥畫面的怪物名字平常隱藏(opacity:0),滑鼠移到「怪物圖片」上才浮出。
 * 本外掛加一個三選一設定,讓玩家自選名字顯示方式:
 *   - all     全部常駐顯示   :場上所有怪的名字一直顯示
 *   - locked  鎖定中常駐顯示 :只有目前鎖定攻擊的那隻(.mob-target.active)名字常駐,其餘維持移游標才顯示
 *   - vanilla 原版行為       :維持原版(移游標到圖片才顯示)
 *
 * 實作:純 CSS + body 上一個 data 屬性驅動,不碰原作者的渲染邏輯。
 *   戰鬥畫面每 tick 會整列重繪 #mob-list,但屬性掛在 body、規則走後代選擇器,
 *   新生成的怪卡自動套用,無需在每次重繪後補 JS(零 per-tick 成本)。
 *   只「加上 opacity:1」,原版的 hover 顯示規則照常運作(任何模式下 hover 都會顯示)。
 *
 * 設定存自己的 localStorage 鍵(afk_mobname_mode),不碰原作者存檔。
 * 優雅降級:抓不到 #main-menu / AFK_SETTINGS 也照樣套用已存的顯示模式,只是少了設定入口。
 * 掛接:在 index.html 的 </body> 前加一行 <script src="afk-mobname.js"></script>
 * ========================================================================== */
(function () {
  'use strict';
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('mobname')) return;   // 🎚️ 外掛開關:關掉就透明放行原版行為

  var STORAGE_KEY = 'afk_mobname_mode';
  var DEFAULT_MODE = 'locked';
  var MODES = [
    { k: 'all',     label: '全部常駐顯示',   desc: '場上所有怪物的名字一直顯示，不用移游標' },
    { k: 'locked',  label: '鎖定中常駐顯示', desc: '預設顯示攻擊目標的名字，其他怪物移入游標時顯示' },
    { k: 'vanilla', label: '原版行為',       desc: '名字平常隱藏，滑鼠移到怪物圖片上才顯示' }
  ];

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }
  function readMode() {
    try { var v = localStorage.getItem(STORAGE_KEY); return (v && MODES.some(function (m) { return m.k === v; })) ? v : DEFAULT_MODE; }
    catch (e) { return DEFAULT_MODE; }
  }
  function saveMode(mode) { try { localStorage.setItem(STORAGE_KEY, mode); } catch (e) {} }
  function applyMode(mode) { if (document.body) document.body.setAttribute('data-afk-mobname', mode); }

  function injectCSS() {
    if (document.getElementById('afk-mobname-style')) return;
    var s = document.createElement('style');
    s.id = 'afk-mobname-style';
    // 只加 opacity:1(原版 hover 規則不動)。選擇器特異性高於原版 `#battle-view .mob-name`,再加 !important 保險。
    s.textContent = [
      'body[data-afk-mobname="all"] #battle-view .mob-name{opacity:1 !important;}',
      'body[data-afk-mobname="locked"] #battle-view .mob-target.active .mob-name{opacity:1 !important;}',
      /* 手機:顯示模式開啟時讓怪名「完整顯示」——覆蓋原版/手機版的截斷(area-fit 五格的 nowrap+省略號、
         非 area-fit 的 -webkit-line-clamp:2)。使用者指定:不換行、直接超出卡片、左右置中(靠 .mob-name 的
         flex justify-center,超寬的單行 span 會置中並往左右對稱溢出;battle-view overflow:hidden 在框邊收邊)。
         那些遊戲規則都沒帶 !important,故此處 !important 即蓋過。 */
      'body.m-mobile[data-afk-mobname="all"] #battle-view .mob-name,body.m-mobile[data-afk-mobname="locked"] #battle-view .mob-target.active .mob-name{white-space:nowrap !important;overflow:visible !important;}',
      'body.m-mobile[data-afk-mobname="all"] #battle-view .mob-name>span,body.m-mobile[data-afk-mobname="locked"] #battle-view .mob-target.active .mob-name>span{white-space:nowrap !important;overflow:visible !important;text-overflow:clip !important;max-width:none !important;-webkit-line-clamp:unset !important;}',
      /* 設定 modal */
      '#m-mobname-modal{display:none;position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:1000;background:rgba(2,6,23,0.82);align-items:flex-start;justify-content:center;padding:24px 12px;font-family:system-ui,"Segoe UI",sans-serif;}',
      '#m-mobname-modal.open{display:flex;}',
      '#m-mobname-card{width:min(460px,96vw);max-height:calc(100dvh - var(--orig-bar-h,0px) - 48px);display:flex;flex-direction:column;background:#0f172a;border:1px solid #334155;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,.6);overflow:hidden;}',
      '#m-mobname-head{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #1e293b;flex:0 0 auto;}',
      '#m-mobname-title{font-size:16px;font-weight:bold;color:#fff;}',
      '#m-mobname-close{width:34px;height:34px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;border-radius:8px;font-size:15px;cursor:pointer;line-height:1;}',
      '#m-mobname-close:active{background:#334155;}',
      '#m-mobname-body{flex:1 1 auto;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;}',
      '.m-mobname-opt{display:flex;gap:10px;align-items:flex-start;background:#111c30;border:1px solid #1e293b;border-radius:9px;padding:11px 12px;cursor:pointer;transition:border-color .12s,background .12s;}',
      '.m-mobname-opt:hover{background:#16233b;}',
      '.m-mobname-opt.on{border-color:#38bdf8;background:#16273f;}',
      '.m-mobname-opt input{margin-top:2px;flex:0 0 auto;width:16px;height:16px;accent-color:#38bdf8;cursor:pointer;}',
      '.m-mobname-opt-txt{display:flex;flex-direction:column;gap:3px;}',
      '.m-mobname-opt-label{font-size:14.5px;font-weight:bold;color:#e2e8f0;}',
      '.m-mobname-opt-desc{font-size:12.5px;color:#94a3b8;line-height:1.5;}',
      '.m-mobname-foot{color:#64748b;font-size:12px;text-align:center;margin-top:4px;line-height:1.6;}'
    ].join('');
    document.head.appendChild(s);
  }

  var _layer = null;
  function renderBody() {
    var cur = readMode();
    var body = document.getElementById('m-mobname-body');
    if (!body) return;
    body.innerHTML = '';
    MODES.forEach(function (m) {
      var lab = document.createElement('label');
      lab.className = 'm-mobname-opt' + (m.k === cur ? ' on' : '');
      lab.innerHTML =
        '<input type="radio" name="afk-mobname" value="' + m.k + '"' + (m.k === cur ? ' checked' : '') + '>' +
        '<span class="m-mobname-opt-txt">' +
          '<span class="m-mobname-opt-label">' + m.label + '</span>' +
          '<span class="m-mobname-opt-desc">' + m.desc + '</span>' +
        '</span>';
      lab.querySelector('input').addEventListener('change', function () {
        saveMode(m.k); applyMode(m.k); renderBody();   // 立即套用 + 重繪高亮
      });
      body.appendChild(lab);
    });
    var foot = document.createElement('div');
    foot.className = 'm-mobname-foot';
    foot.textContent = '選好即時生效，設定會記住。';
    body.appendChild(foot);
  }
  function openModal() {
    var m = document.getElementById('m-mobname-modal'); if (!m) return;
    renderBody();
    m.classList.add('open');
    _layer = window.AFK_UI ? AFK_UI.openLayer(hideModal) : null;   // 手機返回鍵 / ESC 可關
  }
  function hideModal() { var m = document.getElementById('m-mobname-modal'); if (m) m.classList.remove('open'); _layer = null; }
  function closeModal() { if (_layer && window.AFK_UI) AFK_UI.closeLayer(_layer); else hideModal(); }

  function buildModal() {
    if (document.getElementById('m-mobname-modal')) return;
    var modal = document.createElement('div');
    modal.id = 'm-mobname-modal';
    modal.innerHTML =
      '<div id="m-mobname-card">' +
        '<div id="m-mobname-head">' +
          '<span id="m-mobname-title">🏷️ 顯示怪物名稱</span>' +
          '<button id="m-mobname-close" title="關閉">✕</button>' +
        '</div>' +
        '<div id="m-mobname-body"></div>' +
      '</div>';
    document.body.appendChild(modal);
    document.getElementById('m-mobname-close').addEventListener('click', closeModal);
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  }

  function init() {
    injectCSS();
    applyMode(readMode());   // 先套用已存的顯示模式(即使沒有設定入口也生效)

    var menu = document.getElementById('main-menu');
    if (!menu) { console.warn('[AFK-mobname] 找不到 #main-menu,顯示模式仍已套用,但少了設定入口。'); return; }
    buildModal();
    window.AFK_SETTINGS = window.AFK_SETTINGS || { _items: [], add: function (it) { this._items.push(it); } };
    AFK_SETTINGS.add({ label: '🏷️ 顯示怪物名稱', onClick: openModal });
    console.log('[AFK-mobname] hooks OK — 顯示怪物名稱設定已加入首頁設定選單。');
  }

  ready(init);
})();

}catch(e){try{console.error("[pack] afk-mobname.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-trackinfo.js */
/* ============================================================================
 * afk-trackinfo.js — 狀態欄補充（魔物追蹤時間／龍裔／血盟 Buff／生效中套裝／找王／迴避王）
 *
 * 一支外掛、一個開關，補的都是同一件事：**明明生效中、玩家卻在畫面上看不到的東西**，
 * 全部接在能力面板底部那行「狀態:」後面（手機由 afk-battlebuffs 鏡射到戰鬥框下方）。
 *
 *   狀態: 加速 / 保護罩 … / 龍裔 / 血盟Buff / 寒冰套裝 / 🔍 追蹤:黑豹 3時12分
 *
 * 各格的來歷：
 *   ・🔍 魔物追蹤——城堡的追蹤 NPC（奧貝勒／赫特／帝倫）花金幣追蹤指定地圖的指定怪，效期 8 小時，
 *     期間該圖出怪有 50%（戴小獵犬的追蹤鼻 70%）固定變成那隻。上游只有「回去問 NPC」才看得到還剩多久。
 *     人在被追蹤的那張圖 → 青色（正在生效）；在別張圖 → 灰色，滑鼠移上去（或長按）說要去哪張圖。
 *     時間用牆鐘算（追蹤是關遊戲也會流逝的真實時間）。
 *   ・龍裔——龍血套裝 3 件的 10 秒減傷。它不是技能（`DB.skills` 查不到）→ 上游狀態欄的技能迴圈跳過它，
 *     右上角圖示列也沒有對應的圖檔可用（assets/ 是上游鏡像，不能自己塞）→ 只能走文字。
 *   ・血盟 Buff——開著就一直在加數值，但只有血盟分頁看得到。
 *   ・一般裝備套裝（寒冰／真．冥皇／司祭苦行…）——裝備分頁的欄位會亮琥珀金框，但戰鬥中看不到。
 *     （席琳套裝的「組名 n/5」上游本來就有，不重複顯示。）
 *
 * 作法：包核心 renderStatusEffects()（每 tick 會重寫 #dt-buffs 的內容），在原函式跑完後把這幾格補上去
 *   ——不改核心、上游怎麼改那行的內容都不衝突。
 *   ・沒東西可補 → 立刻早退，零 DOM 動作（這是每 tick 都會經過的路徑）。
 *   ・state.ff（離線補跑）期間直接不做事：原函式此時也是 return，畫面本來就不刷新。
 *   ・原函式在「沒有任何增益」時輸出「狀態: 正常」→ 這時把「正常」換掉而不是接在它後面
 *     （顯示「狀態: 正常 / 🔍 追蹤…」很怪）。比對不到「正常」也只是退化成接在後面，不會壞。
 *
 * 兩個「不自己抄一份」的地方（抄了就會跟上游走鐘，而且是安靜的）：
 *   ・套裝門檻直接從核心 recomputeStats 的原始碼撈 setCheck['xxx'] >= N ——
 *     ⚠️ 認的是 js/02（數值真正生效的地方），不是 js/10 那份欄位底色判定：兩邊對抗魔套裝就不一致
 *     （js/02 要 3 件才 MR+5、js/10 亮 2 件）。撈不到任何一組就不顯示套裝那段（安靜降級）。
 *   ・血盟 Buff 不自己查：getClanBuffStats() 內部會讀 localStorage ＋ 解壓 ＋ JSON.parse，
 *     每 tick 呼叫等於每秒做十次。改成「包住它、記下核心自己算出來的結果」——零額外成本，
 *     而且開關／貢獻不足自動關閉都會走 calcStats → 一定會被記到。
 *
 * 掛接：在 index.html 的 </body> 前 <script src="afk-trackinfo.js">；
 *   載入順序要排在 afk-battlebuffs 之前（手機戰鬥框下方的鏡射才含這幾格）。
 * ========================================================================== */
(function () {
  'use strict';

  function on() { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled('trackinfo'); }

  // ⚠ player/state/mapState/DB/BUFF_NAMES 在核心是 let/const/function 宣告＝不掛在 window 上
  //   （window.player 永遠 undefined，寫成 window.player && … 會整支安靜失效）。
  //   外掛是普通 <script>，直接用識別字就讀得到同一個全域繫結。

  // ── 🔍 魔物追蹤（回傳 null＝沒有追蹤／資料不全，呼叫端直接不顯示）───────
  function buildSpan() {
    var tr = (typeof player !== 'undefined') && player.tracking;
    if (!tr || !tr.until || !(tr.until > Date.now())) return null;

    var left = tr.until - Date.now();
    var h = Math.floor(left / 3600000), m = Math.floor((left % 3600000) / 60000);
    var mobName = (typeof DB !== 'undefined' && DB.mobs[tr.mob] && DB.mobs[tr.mob].n);
    if (!mobName) return null;   // 查不到怪（存檔殘值／上游刪怪）→ 寧可不顯示，也不要顯示 undefined
    var here = (typeof mapState !== 'undefined') && tr.map === mapState.current;
    var mapName = (window.AFK_EXTRA && AFK_EXTRA.mapName) ? AFK_EXTRA.mapName(tr.map) : tr.map;

    var span = document.createElement('span');
    span.className = 'afk-statusadd afk-trackinfo font-bold ' + (here ? 'text-cyan-300' : 'text-slate-500');
    span.title = here ? '追蹤中：這張圖該怪的出現率提高' : '追蹤的地圖不是這裡（要到「' + mapName + '」才生效）';
    span.textContent = '🔍 追蹤:' + mobName + ' ' + (h > 0 ? h + '時' : '') + m + '分';
    return span;
  }

  // ── 血盟 Buff：包住核心的查詢函式，只記結果 ──────────────────────────
  var _clanOn = null;   // null＝還沒觀察到（第一次顯示時補問一次）
  function hookClanBuff() {
    if (typeof getClanBuffStats !== 'function') return;
    var orig = getClanBuffStats;
    window.getClanBuffStats = function (p) {
      var r = orig.apply(this, arguments);
      // 傭兵重算也會呼叫（p＝該傭兵）→ 只認玩家自己那次
      if (p == null || (typeof player !== 'undefined' && p === player)) _clanOn = !!r;
      return r;
    };
  }
  function clanActive() {
    if (_clanOn === null) { try { _clanOn = !!getClanBuffStats(); } catch (e) { _clanOn = false; } }
    return _clanOn;
  }

  // ── 套裝：門檻取自核心原始碼，名稱取自 DB.sets ──────────────────────
  var _thr = null;
  function thresholds() {
    if (_thr) return _thr;
    _thr = {};
    try {
      var re = /setCheck\[['"]([A-Za-z_0-9]+)['"]\]\s*>=\s*(\d+)/g, src = (window.__afkCoreSrc && window.__afkCoreSrc.recomputeStats) || String(recomputeStats), m;   // 2026-10-30：其他外掛包過 recomputeStats 後原始碼讀不到門檻 → 用 afk-toggles 先存的核心原始碼
      while ((m = re.exec(src))) { var n = +m[2]; if (!_thr[m[1]] || n < _thr[m[1]]) _thr[m[1]] = n; }   // 同一組有多階時取最低（＝開始有效果的那階）
    } catch (e) {}
    if (!Object.keys(_thr).length) console.warn('[AFK-trackinfo] 讀不到核心的套裝件數門檻（上游可能改了 recomputeStats 的寫法），狀態欄不顯示套裝。');
    return _thr;
  }
  // 套裝代碼 → 中文名：DB.sets 反查（舊 14 組），名字只掛在各件裝備 set 欄位上的較新幾組補在這裡
  //   （同 afk-wiki 的 EQ_SET_CN_EXTRA；上游再新增而這裡沒補時退回第一件裝備的名字，不會露英文代碼）
  var SET_CN_EXTRA = {
    orin: '歐林西瑪套裝', icequeen_charm: '冰之女王魅力套裝', frost: '寒冰套裝',
    bluepirate: '藍海賊套裝', emperor: '真．冥皇套裝', priest: '遺物・司祭苦行套裝'
  };
  var _cn = null;
  function setName(code) {
    if (!_cn) {
      _cn = {};
      try {
        for (var k in DB.sets) {
          var s = DB.sets[k]; if (!s || !s.items) continue;
          for (var i = 0; i < s.items.length; i++) { var d = DB.items[s.items[i]]; if (d && d.set && !_cn[d.set]) _cn[d.set] = s.n; }
        }
      } catch (e) {}
      for (var e2 in SET_CN_EXTRA) if (!_cn[e2]) _cn[e2] = SET_CN_EXTRA[e2];
    }
    if (_cn[code]) return _cn[code];
    try { for (var id in DB.items) if (DB.items[id].set === code) return '套裝：' + DB.items[id].n; } catch (e3) {}
    return code;
  }
  // 換裝才會變 → 每秒重算一次就夠（狀態欄每 0.1 秒重畫一次，不必跟著掃裝備欄）
  var _sets = [], _setsAt = 0;
  function activeSets() {
    var now = Date.now();
    if (now - _setsAt < 1000) return _sets;
    _setsAt = now;
    _sets = [];
    var thr = thresholds(); if (!Object.keys(thr).length) return _sets;
    var cnt = {}, seen = {};
    for (var k in player.eq) {
      var e = player.eq[k]; if (!e || seen[e.id]) continue;
      var d = DB.items[e.id]; if (!d || !d.set) continue;
      seen[e.id] = 1;                                        // 同款物品只算一件（同核心計件）
      cnt[d.set] = (cnt[d.set] || 0) + 1;
    }
    for (var s in cnt) if (thr[s] && cnt[s] >= thr[s]) _sets.push(setName(s));
    return _sets;
  }

  // ── 龍裔／血盟／套裝這三格（追蹤那格自己是 DOM，另外接在最後）──────────
  function buffRows() {
    var out = [];
    if (typeof player === 'undefined' || !player || !player.cls) return out;
    if (player.buffs && (player.buffs.sk_set_dragonscion || 0) > 0) {
      out.push({ t: (typeof BUFF_NAMES !== 'undefined' && BUFF_NAMES.sk_set_dragonscion) || '龍裔', c: 'text-orange-300' });
    }
    if (clanActive()) out.push({ t: '血盟Buff', c: 'text-emerald-300' });
    var s = activeSets();
    for (var i = 0; i < s.length; i++) out.push({ t: s[i], c: 'text-amber-400' });   // 琥珀金＝裝備分頁套裝欄位的框光同色
    // 11-20：其他外掛要顯示在狀態列的格子（例：afk-riftrules 的「臨終詛咒 ×層數」）—— 每個函式回傳 {t,c,ti} 或 null
    try { (window.__afkStatusExtra || []).forEach(function (f) { var r = f(); if (r && r.t) out.push(r); }); } catch (e) {}

    // ── 找王／迴避王 ────────────────────────────────────────────
    // 這兩個都設定在別的面板裡，戰鬥中完全看不出「現在到底有沒有在作用」；更麻煩的是它們會互相影響：
    // 沒指定要躲哪幾隻時，找王開著會把迴避整個壓住。玩家回報過「設了躲黑長者、勾與不勾一樣會遇到」
    // 就是這個狀況，而畫面上一點線索都沒有 → 這兩格要能看出「壓住了」。
    // ⚠️ 兩支來源外掛都可以被玩家關掉：關掉找王＝那格不顯示；關掉迴避外掛＝退回上游的「全部都躲」，
    //   而核心那顆勾選框仍在 → 照樣顯示「迴避王:全部」，都是正確的。
    var br = window.AFK_BOSSRING, ba = window.AFK_BOSSAVOID;
    var hunting = false;
    try { hunting = !!(br && typeof br.huntEnabled === 'function' && br.huntEnabled()); } catch (e) {}
    if (hunting) out.push({ t: '找王', c: 'text-sky-300', ti: '傳送控制戒指自動找 BOSS：場上沒王就用瞬移卷軸召一隻來' });
    var tchk = document.getElementById('set-teleport');
    if (tchk && tchk.checked) {
      var ids = null;
      try { ids = (ba && typeof ba.picked === 'function') ? ba.picked(mapState.current) : null; } catch (e2) {}
      var who = (!ids || !ids.length) ? '全部'
        : (ids.length === 1 && DB.mobs[ids[0]] ? DB.mobs[ids[0]].n : ids.length + ' 隻');
      var muted = hunting && (!ids || !ids.length);   // 沒指定＝全部都躲 → 這時才會被找王壓住
      out.push({
        t: '迴避王:' + who,
        c: muted ? 'text-slate-500' : 'text-rose-300',
        strike: muted,   // 灰色還是會被當成「只是比較不重要」，劃掉才一眼看得出「這條現在沒作用」
        ti: muted ? '自動找 BOSS 進行中，這張圖暫時不迴避。到「迴避對象」指定要躲哪幾隻，那幾隻就會照樣躲。'
          : '這張圖遇到這些頭目會用瞬移卷軸離開'
      });
    }
    return out;
  }

  // 轉生標籤：緊接在「狀態: 」後面、排在所有增益前（玩家 2026-10-30 13:18）
  function addRebirth(el, tag) {
    if (!tag) return;
    var head = el.firstChild;
    if (!head || head.nodeType !== 3 || !/^狀態:/.test(head.nodeValue)) { el.insertBefore(tag, el.firstChild); return; }
    var rest = head.nodeValue.replace(/^狀態:\s*/, '');
    head.nodeValue = '狀態: ';
    var after = head.nextSibling;
    el.insertBefore(tag, after);
    var sepTxt = rest ? ' / ' + rest : (after && !(after.nodeType === 1 && after.tagName === 'DIV') ? ' / ' : '');
    if (sepTxt) el.insertBefore(document.createTextNode(sepTxt), tag.nextSibling);
  }

  function append() {
    var el = (window.__afkBuffTextTarget || document.getElementById('dt-buffs'));
    if (!el || el.querySelector('.afk-statusadd')) return;   // 沒有面板／本輪已補過就不做

    var spans = buffRows().map(function (r) {
      var sp = document.createElement('span');
      sp.className = 'afk-statusadd font-bold ' + r.c;
      sp.textContent = r.t;
      if (r.ti) sp.title = r.ti;
      // ⚠️ 用 inline style 不用 Tailwind 的 line-through:那份 css 是預先建置過的,
      //   grep 過 css/tailwind-built.css **沒有**這條 → 寫了會安靜不生效。
      if (r.strike) sp.style.textDecoration = 'line-through';
      return sp;
    });
    var track = buildSpan(); if (track) spans.push(track);   // 🔍 追蹤固定排最後（時間類，不是身上的增益）
    // 玩家 2026-10-30 13:18：是否轉生、幾轉，放在狀態列最前面（經典模式沒有轉生，不顯示）
    var rebirthTag = null;
    try {
      if (typeof player !== 'undefined' && player && !player.classicMode) {
        var rb = Math.max(0, Math.floor(Number(player.rebirth) || 0)), RB_N = ['未轉生', '一轉', '二轉', '三轉', '四轉', '五轉'];
        var rs = document.createElement('span');
        rs.className = 'afk-statusadd afk-rebirth-tag font-bold'; rs.id = 'afk-rebirth-tag'; rs.style.cursor = 'pointer';
        // 玩家 2026-11-02 18:08：「一轉」改成「轉生者」；有隱藏稱號時接在後面
        // 12-04（Ping）：所有稱號都接在後面（afk-titles 的稱號一覽；隱藏稱號只顯示名字）
        var ttl = [], ttlTip = ''; try { var TB = window.__afkTitleBook; if (TB) { ttl = TB.owned(player).map(function (t) { return t.n; }); ttlTip = TB.tip(player); } } catch (e) {}
        // 2026-11-03：打倒死亡女神的光環「勝者的榮耀」也接在後面（原本狀態列看不到，玩家以為沒生效）
        try { var FBo = window.__afkFinalBoss; if (FBo && FBo.won && FBo.won(player)) ttl.push('勝者的榮耀'); } catch (e) {}
        var lbTip = ''; try { var LBk = window.__afkLimitBreak, ld = LBk && LBk.describe && LBk.describe(); if (ld && ld.active) { ttl.push('限界解放'); lbTip = '\n限界解放・' + ld.cls + '：' + ld.rule + '\n目前：' + ld.now; } } catch (e) {}   // 11-13 Ping：限界解放（二轉後自動生效，沒有 NPC）跟轉生資訊一起顯示
        rs.textContent = '🔄 ' + (rb === 1 ? '轉生者' : rb >= 2 ? '轉生者（' + (RB_N[rb] || (rb + ' 轉')) + '）' : RB_N[0]) + (ttl.length ? '・' + ttl.join('・') : '');
        // 玩家 11-06：打贏死亡女神（勝者的榮耀）還沒轉生也亮黃色
        rs.style.color = rb >= 2 ? '#f0abfc' : (rb === 1 || ttl.indexOf('勝者的榮耀') >= 0) ? '#fcd34d' : '#94a3b8';
        rs.title = rb ? '已轉生 ' + rb + ' 次' : '還沒轉生';
        if (lbTip) rs.title += lbTip;
        if (ttlTip) rs.title += '\n' + ttlTip;
        if (ttl.indexOf('勝者的榮耀') >= 0) rs.title += '\n勝者的榮耀：全能力 +50、五屬性抗性 +100、AC −50、魔防 +50、傷害減免 +10、受到一般攻擊 10% 閃避';
        rebirthTag = rs;
      }
    } catch (e) {}
    if (!spans.length) { addRebirth(el, rebirthTag); return; }

    // 「狀態: 正常」＝沒有任何增益 → 把「正常」讓給我們這幾格；否則以 " / " 接在既有增益後面
    var first = el.firstChild, sep = ' / ';
    if (first && first.nodeType === 3 && /正常\s*$/.test(first.nodeValue)) {
      first.nodeValue = first.nodeValue.replace(/正常\s*$/, '');
      sep = '';
    }
    var abnormal = el.querySelector('div');   // 下方的「異常:」區塊（可能不存在）→ 要插在它前面
    for (var i = 0; i < spans.length; i++) {
      if (sep) el.insertBefore(document.createTextNode(sep), abnormal || null);
      sep = ' / ';
      el.insertBefore(spans[i], abnormal || null);
    }
    addRebirth(el, rebirthTag);
  }

  function init() {
    if (typeof window.renderStatusEffects !== 'function') {
      console.warn('[AFK-trackinfo] 找不到 renderStatusEffects（上游可能改名），狀態欄補充停用。');
      return;
    }
    hookClanBuff();
    var orig = window.renderStatusEffects;
    window.renderStatusEffects = function () {
      var r = orig.apply(this, arguments);
      if (typeof state !== 'undefined' && state.ff) return r;   // 離線補跑期間不動畫面（原函式同樣早退）
      if (on()) { try { append(); } catch (e) {} }
      return r;
    };
    console.log('[AFK-trackinfo] hooks OK — 狀態欄補上魔物追蹤時間／龍裔／血盟 Buff／生效中套裝／找王／迴避王。');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-trackinfo.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-titles.js */
/* ============================================================================
 * afk-titles.js — 稱號一覽（Ping 12-04 22:29）
 *
 *   ‧所有稱號都列出取得方式與效果；隱藏規則的稱號只顯示名字，取得方式不公開。
 *   ‧狀態列「轉生者（二轉）」那一格：身上有的稱號全部接在後面，點一下跳出取得方式與效果（滑鼠移上去也看得到）。
 *   ‧小百科「稱號」分頁：列出全部公開的稱號。
 *   這支只負責「列出來」，各稱號的效果仍在原本的檔案（afk-awaken-road、afk-dimrift、afk-mio、afk-castlewar…）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var classic = function (p) { return !!(p && p.classicMode); };
  var mio = function (p) { try { var M = W.__afkMio; return M && M.compute ? M.compute(p) : null; } catch (e) { return null; } };
  var awkName = function (p) { try { var A = W.__afkAwaken; return A && A.CLS && A.CLS[p.cls] ? A.CLS[p.cls].n : ''; } catch (e) { return ''; } };
  var hiddenOn = function () { return !W.AFK_TOGGLES || W.AFK_TOGGLES.enabled('hiddenbonus'); };
  // n：顯示的名字（可以是函式）；how：取得方式；fx：效果；hidden：隱藏規則（不公開取得方式、小百科不列）
  var BOOK = [
    { id: 'awaken', n: function (p) { return '醒來的' + (awkName(p) || '〇〇'); }, list: '醒來的〇〇（〇〇＝你的覺醒職業）',
      how: '覺醒職業完成「覺醒之路」第 5 章：單人打倒「本職的殘影」。',
      fx: '造成的傷害 +3%、受到的傷害 −3%（覺醒職業才有效）。',
      has: function (p) { var q = p.awkRoad; return !!(q && q.t && q.cls === p.cls); } },
    { id: 'agent', n: '代理之人',
      how: '第一次打通封印戰「裂縫之中」（次元裂縫副本第三階，每週一次；要先打過墮光天使 阿納金第 5 形態，入場要 1 把境滅亡域鑰匙）。',
      fx: '次元裂縫的侵蝕每秒少扣 1% 最大 HP；最低保留點數 +50。',
      has: function (p) { return !!(p.afkDimRift && p.afkDimRift.agent); } },
    { id: 'astro', n: '占星者',
      how: '密奧之卡 22 張全部升到「馬賽」以上。',
      fx: '次元裂縫取回力量 +5%（22 張全部馬賽的套裝加成另計：造成的傷害 +10%、受到的傷害 −10%）。',
      has: function (p) { var o = mio(p); return !!(o && o.title === '占星者'); } },
    { id: 'astro2', n: '創世占星者',
      how: '密奧之卡 22 張全部升到「創世」。',
      fx: '包含占星者的效果（取回力量 +5%）；次元裂縫最低保留點數 +25。',
      has: function (p) { var o = mio(p); return !!(o && o.title === '創世占星者'); } },
    { id: 'unify', n: function () { try { return W.__afkCastleWar.unifyTitle() || '統一天下'; } catch (e) { return '統一天下'; } }, list: '統一天下（還有反賊沒投降時是「統一天下 肅清反賊中」）',
      how: '血盟同時持有七座城堡。七座城的反賊全部投降後，從「統一天下 肅清反賊中」變成「統一天下」。',
      fx: '顯示在城堡徽章；七城的血盟福利照持有城堡計算。',
      has: function () { try { return !!W.__afkCastleWar.unifyTitle(); } catch (e) { return false; } } },
    { id: 'lord', n: function () { try { return (typeof W.__afkCastleBadge === 'function' && W.__afkCastleBadge()) || ''; } catch (e) { return ''; } }, list: '〇〇城主（王族）／〇〇城（其他職業）',
      how: '血盟攻下並持有城堡。王族顯示「〇〇城主」，其他職業顯示城名。',
      fx: '顯示在城堡徽章；血盟福利照持有城堡計算。',
      has: function () { try { return typeof W.__afkCastleBadge === 'function' && !!W.__afkCastleBadge() && !(W.__afkCastleWar && W.__afkCastleWar.unifyTitle()); } catch (e) { return false; } } },
    // ── 隱藏規則：只顯示名字 ──
    { id: 'politics', n: '政治手腕', hidden: true, has: function (p) { var T = W.__afkTitles; return hiddenOn() && !!(T && T.has && T.has('politics', p)); } },
    { id: 'history', n: '知曉歷史', hidden: true, has: function (p) { var T = W.__afkTitles; return hiddenOn() && !!(T && T.has && T.has('history', p)); } },
    { id: 'starweaver', n: '織星者', hidden: true, has: function (p) { var S = W.__afkStarWeaver; return !!(S && S.has && S.has(p)); } },
    { id: 'legacy', n: '守護傳承', hidden: true, has: function (p) { var G = W.__afkGuardRing; return !!(G && G.legacy && G.legacy(p)); } }
  ];
  var nameOf = function (t, p) { return typeof t.n === 'function' ? t.n(p) : t.n; };
  var owned = function (p) {
    p = p || P(); if (!p || classic(p)) return [];
    return BOOK.filter(function (t) { try { return !!t.has(p); } catch (e) { return false; } }).map(function (t) { return { id: t.id, n: nameOf(t, p), how: t.how || '', fx: t.fx || '', hidden: !!t.hidden }; }).filter(function (x) { return !!x.n; });
  };
  // 狀態列提示：每個稱號一行「名字：取得方式／效果」
  var tip = function (p) {
    return owned(p).map(function (t) { return t.hidden ? '稱號「' + t.n + '」：隱藏稱號' : '稱號「' + t.n + '」\n　取得：' + t.how + '\n　效果：' + t.fx; }).join('\n');
  };
  // 小百科
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var wiki = function () {
    var p = P(), mine = {}; owned(p).forEach(function (t) { mine[t.id] = 1; });
    var rows = BOOK.filter(function (t) { return !t.hidden; }).map(function (t) {
      return '<tr><td style="padding:6px;border-bottom:1px solid #334155;white-space:nowrap;color:#fde68a;font-weight:700">' + esc(t.list || nameOf(t, p) || '') + (mine[t.id] ? '<div style="color:#86efac;font-size:12px;font-weight:400">已取得</div>' : '') + '</td>'
        + '<td style="padding:6px;border-bottom:1px solid #334155">' + esc(t.how) + '</td><td style="padding:6px;border-bottom:1px solid #334155">' + esc(t.fx) + '</td></tr>';
    }).join('');
    return '<div class="m-wiki-card"><div style="color:#cbd5e1;margin-bottom:8px">身上有的稱號會接在狀態列「轉生者」那一格後面；點一下那一格可以看每個稱號的取得方式與效果。另外還有幾個隱藏稱號，取得方式不公開。</div>'
      + '<table style="width:100%;border-collapse:collapse;font-size:14px"><tr><th style="text-align:left;padding:6px;color:#fde68a">稱號</th><th style="text-align:left;padding:6px;color:#fde68a">取得方式</th><th style="text-align:left;padding:6px;color:#fde68a">效果</th></tr>' + rows + '</table></div>';
  };
  // 點狀態列「轉生者」那一格：跳出身上稱號的取得方式與效果（手機看不到滑鼠提示）
  var pop = function () {
    var p = P(); if (!p) return; var old = document.getElementById('afk-title-pop'); if (old) { old.remove(); return; }
    var L = owned(p), box = document.createElement('div'); box.id = 'afk-title-pop';
    box.style.cssText = 'position:fixed;left:50%;top:12%;transform:translateX(-50%);z-index:9999;max-width:92vw;width:440px;max-height:70vh;overflow:auto;background:#0f172a;border:1px solid #a78bfa;border-radius:10px;padding:12px 14px;color:#e2e8f0;font-size:14px;line-height:1.6;box-shadow:0 8px 30px rgba(0,0,0,.6)';
    var rb = Math.max(0, Math.floor(Number(p.rebirth) || 0));
    var h = '<div style="font-weight:700;color:#f0abfc;margin-bottom:6px">' + (rb ? '轉生者（已轉生 ' + rb + ' 次）' : '還沒轉生') + '</div>';
    if (!L.length) h += '<div style="color:#94a3b8">目前沒有稱號。全部稱號的取得方式見小百科「稱號」。</div>';
    L.forEach(function (t) { h += '<div style="margin:6px 0;padding-top:6px;border-top:1px solid #334155"><b style="color:#fde68a">' + esc(t.n) + '</b>' + (t.hidden ? '<div style="color:#94a3b8">隱藏稱號</div>' : '<div><span style="color:#93c5fd">取得：</span>' + esc(t.how) + '</div><div><span style="color:#86efac">效果：</span>' + esc(t.fx) + '</div>') + '</div>'; });
    h += '<div style="text-align:right;margin-top:8px"><span role="button" tabindex="0" id="afk-title-pop-x" style="display:inline-block;padding:4px 14px;border:1px solid #64748b;border-radius:6px;cursor:pointer">關閉</span></div>';
    box.innerHTML = h; document.body.appendChild(box);
    var x = document.getElementById('afk-title-pop-x'); if (x) x.onclick = function () { box.remove(); };
  };
  document.addEventListener('click', function (e) { try { var t = e.target && e.target.closest && e.target.closest('#afk-rebirth-tag'); if (t) { e.stopPropagation(); pop(); } } catch (x) {} }, true);
  W.__afkTitleBook = { BOOK: BOOK, owned: owned, tip: tip, wiki: wiki };
})();

}catch(e){try{console.error("[pack] afk-titles.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-trackmaps.js */
/* ============================================================================
 * afk-trackmaps.js — 魔物追蹤選單補上選不到的地圖
 *
 * 為什麼需要（2026-08-05 玩家回報「地獄奴隸沒有地圖可以追蹤」）：
 *   核心 obelMapList() 只掃 MAP_CATEGORIES 的 wild/dungeon/special/rift/pirate_island 五類，
 *   不在那五類的圖天生選不到。上游對這種圖的做法是逐張補進 OBEL_EXTRA_MAPS
 *   （遺忘之島途中/本島、風木地監就是這樣補的），本外掛把剩下沒補的一次補齊。
 *
 * 只補選單，不碰出怪判定，也不代表能進得去——
 *   核心 js/03 的判定是「tracking.map === mapState.current 且該怪在這張圖的怪表裡」，
 *   選進去之後兩個條件本來就成立；至於怎麼進場（交道具、母圖傳送…）一律照原本的規矩，
 *   追蹤選單只決定「到了那張圖之後哪隻怪變常見」。
 *
 * 一律無條件列出，不看背包/進度（使用者拍板）：清單不隨進度變動，行為單純可預期。
 *   代價：還沒解鎖的人也看得到，可能花 10 萬買了追蹤卻還進不去。
 *
 * ⚠️ 補的三批「來歷不同」，同步上游時照這張表判斷，別一律當成 bug 或一律當成刻意：
 *
 *   ① 黑暗妖精聖地(dark_elf_sanctuary) ＝ 補上游的漏
 *      上游 2026-06-30 建 OBEL_EXTRA_MAPS 時這張圖還不存在（2026-07-13 才誕生），
 *      之後沒回頭補。全核心沒有任何一句話說它不能追蹤——對照之下隱藏區/純BOSS房/攻城/攀登層
 *      每種排除都各有註解。它是唯一一張「8 種一般怪卻完全不能追蹤」的正常獵場，
 *      地獄奴隸(sanct_hellslave)自上游 v3.4.21 起只住這裡（遺物 奴隸粗布衫 的唯一來源）。
 *      → 上游哪天自己補了，本外掛偵測到重複會讓路。
 *
 *   ② 傲慢之塔2~10樓(pride_2_10) ＝ 刻意偏離上游設計
 *      上游 2026-07-19 只開放「持支配符 → 可追蹤 pride_N_(N+9)」，N 只列 11、21⋯91
 *      ＝剛好就是有支配符的九組；而支配符的道具說明把「城堡的魔物追蹤可指定該樓層區間的魔物」
 *      寫成自己的賣點 → 塔內追蹤本來是支配符特權，2~10樓沒有符（符只做了那九組）就不該能追蹤。
 *      我們選擇一律開放。
 *
 *   ③ 隱藏狩獵區域(hidden_*·6 張) ＝ 上游明確拒絕過，我們選擇推翻
 *      上游在建 OBEL_EXTRA_MAPS 的**同一個 commit**（2026-06-30，隱藏區系統上線後三天）
 *      寫下「🚫 隱藏狩獵區域…用戶要求不開放追蹤·維持只能由母圖傳送進入」——是看過之後的決定，不是遺漏。
 *      我們照樣開放：追蹤不會把人送進去，玩家仍得自己在母圖手動放傳送術／手動用瞬移卷軸才進得去，
 *      「只能由母圖傳送進入」這條並沒有被破壞。進去之後沒有時間限制、可以一直待著打，所以追蹤是有用的。
 *
 * 隱藏區的清單與名稱一律由核心的 HIDDEN_AREA_PARENT / HIDDEN_AREA_NAMES 推導，不寫死——
 *   上游增減隱藏區或改名都會自動跟上。名稱後面補「（母圖名）」是必要的不是裝飾：
 *   隱藏區的「黑魔法研究室」跟地監選單既有的 dark_magic_lab 完全同名、是兩張不同的圖，
 *   不標母圖會在下拉出現兩個一模一樣的選項。
 *
 * 掛接：只包 obelMapList（全域函式）。缺它就 warn 後停用。
 * ========================================================================== */
(function () {
  'use strict';

  var FIXED_MAPS = [
    { v: 'dark_elf_sanctuary', t: '黑暗妖精聖地' },
    { v: 'pride_2_10', t: '傲慢之塔2~10樓' }
  ];

  function enabled() { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled('trackmaps'); }

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'trackmaps', name: '追蹤可選的地圖變多', def: true, group: '遊戲玩法',
      desc: '可以追蹤黑暗妖精聖地、傲慢之塔2~10樓與象牙塔密室等隱藏區域'
    });
  }

  //   HIDDEN_AREA_PARENT / HIDDEN_AREA_NAMES 是核心的頂層 const → 不掛 window，只能用裸名讀
  //   （寫 window.HIDDEN_AREA_NAMES 會靜默拿到 undefined）。js/15 讀它們也是同一種寫法。
  function hiddenMaps() {
    var out = [];
    if (typeof HIDDEN_AREA_PARENT === 'undefined' || typeof HIDDEN_AREA_NAMES === 'undefined') return out;
    for (var parent in HIDDEN_AREA_PARENT) {
      var v = HIDDEN_AREA_PARENT[parent], name = HIDDEN_AREA_NAMES[v];
      if (!name) continue;
      var pe = (typeof mapEntryOf === 'function') ? mapEntryOf(parent) : null;
      out.push({ v: v, t: name + (pe && pe.t ? '（' + pe.t + '）' : '') });
    }
    return out;
  }

  function init() {
    var orig = window.obelMapList;
    if (typeof orig !== 'function') { console.warn('[AFK-trackmaps] 缺 obelMapList，停用'); return; }
    window.obelMapList = function () {
      var out = orig.apply(this, arguments);
      if (!enabled() || !Array.isArray(out)) return out;
      if (typeof DB === 'undefined' || !DB.maps) return out;   // DB 同樣是頂層 const，裸名讀
      FIXED_MAPS.concat(hiddenMaps()).forEach(function (e) {
        if (!DB.maps[e.v]) return;
        if (out.some(function (x) { return x && x.v === e.v; })) return;   // 上游自己補了就讓路，不出現兩筆
        out.push({ v: e.v, t: e.t });
      });
      return out.filter(function (x) { return !x || x.v !== 'twisted_spacetime'; });   // 12-05 Ping：扭亂時空不能追蹤，選單不列
    };
    console.log('[AFK-trackmaps] hooks OK — 追蹤選單補上 ' + (FIXED_MAPS.length + hiddenMaps().length) + ' 張圖。');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-trackmaps.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-relicguard.js */
/* ============================================================================
 * afk-relicguard.js — 背包「快速廢品」的全選不要把遺物一起標成廢品
 *
 * 上游的快速廢品面板按「全選」＝該分頁所有未鎖定物品全部勾起來，遺物（🏺）也在內；
 * 玩家想一次清掉一堆雜物時，很容易連遺物一起標成廢品被自動賣掉（玩家回報）。
 *
 * 本外掛只縮小「全選」這顆的作用範圍：
 *   ・全選／取消全選 → 只動非遺物；已經手動勾起來的遺物不會被它連帶勾起或取消。
 *   ・全選框的打勾狀態（含半選）也只看非遺物，否則會出現「明明全選了框卻沒滿」。
 *   ・遺物仍可逐件手動勾選 → 真的想丟的人照樣丟得掉，只是不會「順手」被丟。
 *
 * 作法：包核心的 quickJunkSelectAll()（換掉全選行為）與 buildQuickHeader()（修正表頭那顆
 *   checkbox 的狀態），資格判定沿用核心的 _qjEligibleItems/isRelic（單一真相，上游改規則自動跟著改）。
 *   任何一支核心函式不在 → 印 warn 後安靜停用，不影響遊戲。
 *
 * 掛接：在 index.html 的 </body> 前 <script src="afk-relicguard.js">。
 * ========================================================================== */
(function () {
  'use strict';

  function on(type) {
    if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('relicguard')) return false;
    // 11-17（Ping）：快速廢品的「保護遺物」取消勾選時，全選也包含遺物（不再強制保護）
    try { var f = player.qjFilter && type && player.qjFilter[type]; if (f && f.relic === false) return false; } catch (e) {}
    return true;
  }

  // 全選的作用範圍＝核心認定「可批次標記廢品」的物品扣掉遺物
  function selectable(type) {
    return _qjEligibleItems(type).filter(function (i) { return !isRelic(DB.items[i.id]); });
  }

  function init() {
    var missing = ['quickJunkSelectAll', 'buildQuickHeader', '_qjEligibleItems', 'isRelic', 'renderTabs']
      .filter(function (n) { return typeof window[n] !== 'function'; });
    if (missing.length || typeof quickJunk === 'undefined') {
      console.warn('[AFK-relicguard] 缺少核心函式/狀態（' + (missing.join(',') || 'quickJunk') + '），遺物保護停用。');
      return;
    }

    var origSelectAll = window.quickJunkSelectAll;
    window.quickJunkSelectAll = function (type, checked) {
      if (!on(type)) return origSelectAll.apply(this, arguments);
      var st = quickJunk[type];
      selectable(type).forEach(function (i) { if (checked) st.sel[i.uid] = true; else delete st.sel[i.uid]; });
      renderTabs(true);
    };

    var origHeader = window.buildQuickHeader;
    window.buildQuickHeader = function (type) {
      var hdr = origHeader.apply(this, arguments);
      if (!on(type) || !quickJunk[type] || !quickJunk[type].active) return hdr;
      try {
        var cb = hdr.querySelector('label input[type="checkbox"]');
        if (!cb) return hdr;
        var list = selectable(type), sel = quickJunk[type].sel;
        var all = list.length > 0 && list.every(function (i) { return sel[i.uid]; });
        cb.checked = all;
        cb.indeterminate = !all && list.some(function (i) { return sel[i.uid]; });
      } catch (e) {}
      return hdr;
    };

    console.log('[AFK-relicguard] hooks OK — 快速廢品的「全選」不再包含遺物。');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-relicguard.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-wpnfix.js */
/* ============================================================================
 * afk-wpnfix.js — 補上游漏掉的武器設定（說明有寫、資料沒實作的那種）
 *
 * 新武器的說明文字會列出特效（「切割；貫穿；弱點曝光…」），但真正讓特效生效的是
 * 物品資料上的欄位、以及 js/10 的武器分類表 `WEAPON_TAGS`。作者漏填時武器照樣能穿能打，
 * 只有那個特效安靜地不觸發——沒有錯誤訊息，玩家只覺得「這把怪怪的」。
 *
 * 本檔逐件補回「說明已經寫、資料卻沒有」的部分（2026-08-03 全武器掃過一輪，玩家回報三件）：
 *   飛翼的混沌雙刀   缺分類「雙刀」→ 出血精通不出血、雙刃 5%、黑妖雙重破壞、暗影套裝 3 件爆擊
 *                     全部不觸發，攻速還被當成雙手劍（雙擊照常，因為 comboRate 直接寫在資料上）
 *   猴子的金箍棒     缺分類「單手鈍器」→ 說明寫的鈍擊（命中後拖慢敵人出手 1 秒）不觸發（貫穿它本來就有，寫在物品資料上）
 *   烈炎燒灼的滾燙巨劍 缺 eff:'cleave' → 說明寫的切割（重擊後攻速 +20%）不觸發
 *   凜冽的青色火炎    缺 weakExpose → 說明寫的弱點曝光疊不了層（它的屠宰者正是吃這個層數）
 *   火山怪獸的熔岩噴嘴 缺 weakExpose → 同上
 *
 * 一律「只在上游是空的時候才補」，作者哪天自己填了就原樣放行，不會蓋掉他的值、
 * 也不必回頭刪這支（自動讓路）。
 *
 * 另一類（2026-08-15 加）：**資料有、但程式碼那條路沒接上**——
 *   共鳴奇古獸「幻影衝擊」、寒冰奇古獸「心靈破壞」、解除封印的巴風特魔杖「熾焰地裂術」
 *   這三把的內建魔法傷害，沒有經過幻覺套裝的鉤子 illusionMagicDmg()，
 *   於是 2 件的回 MP、5 件的傷害加倍都吃不到。而幻覺套裝的說明就寫著「魔爆及**武器內建**／
 *   免費觸發魔法」，同一批的 spellProc / procSkill / 立方 / 魔爆 / 紅惡靈逆襲也全都接上了；
 *   上游刻意排除的三種（一般傷害法術／共鳴／反射）則是「有呼叫但傳 false」並附註解 → 這三把是漏接。
 *   兩把奇古獸還是幻術士專屬武器，跟幻覺套裝本來就是同一套配裝，最該吃到的反而漏掉。
 *   這一條外掛包不住（傷害在核心函式內部算完就直接扣血），走核心補丁 12 開一個鉤子回來問這支，
 *   本檔只回答「要不要修」＝同一個 wpnfix 開關。玩家關掉＝原版行為，不必重載頁面。
 *
 * 掛接：在 index.html 的 </body> 前 <script src="afk-wpnfix.js">。
 * ========================================================================== */
(function () {
  'use strict';

  // 分類表（js/10 WEAPON_TAGS）漏登記的
  var MISSING_TAGS = {
    relic_wing_chaos_blades: ['雙刀'],      // 飛翼的混沌雙刀（黑暗妖精遺物）
    relic_monkey_staff: ['單手鈍器']        // 猴子的金箍棒（說明就寫「單手鈍器。」）
  };
  // 物品資料漏填的欄位（值＝說明文字承諾的那個特效所需要的）
  var MISSING_FIELDS = {
    relic_scorch_greatsword: { eff: 'cleave' },   // 說明第一項就是「切割」
    relic_cold_blueflame: { weakExpose: true },   // 說明第一項就是「弱點曝光」
    relic_lava_nozzle: { weakExpose: true }
  };
  // ⚠ 金箍棒不必補貫穿：js/10 有條「所有鈍器/鋼爪都給 ignHardSkin」的批次規則是照分類表跑的，
  //   它沒分類本該漏掉，但作者在物品資料上直接寫了 ignHardSkin: true → 已經有了，別再補一次。

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'wpnfix', name: '補武器漏掉的特效', group: '遊戲玩法', def: true,
      desc: '幾把武器的說明有寫、原版卻沒生效的特效（切割、弱點曝光、鈍擊、出血精通、內建魔法沒吃到幻覺套裝…）補回來'
    });
  }
  function on() { try { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled('wpnfix'); } catch (e) { return true; } }

  // 核心補丁 12 在四個扣血點問這支：回 true 才讓那筆傷害走幻覺套裝的鉤子。
  // 每次觸發才問一次（奇古獸 1%+強化、巴風特杖 25%），成本可忽略；不快取才能即時反映開關。
  window.__afkIlluWpnFix = on;

  // ⚠ getWeaponTags 只有下面的分類補丁需要，缺了不能讓整支停掉——幻覺那條（上面的鉤子）跟它無關。
  if (typeof window.getWeaponTags === 'function') {
    var _orig = window.getWeaponTags;
    window.getWeaponTags = function (id) {
      var tags = _orig.apply(this, arguments);
      if (tags && tags.length) return tags;   // 上游有登記（含日後補上）→ 一律以上游為準
      var fix = on() ? MISSING_TAGS[id] : null;
      return fix || tags;                     // 回同一個陣列實例，與上游一致（呼叫端只讀不改）
    };
  } else {
    console.warn('[AFK-wpnfix] 找不到 getWeaponTags，武器分類補丁停用（其餘照常）。');
  }

  // 欄位型的補丁沒有「每次呼叫」的掛點，只能在載入時寫進 DB.items；
  // 玩家關掉這支要重載頁面才會退回原版（開關面板本來就要重載，與其他外掛一致）。
  var patched = 0;
  try {
    if (on() && typeof DB !== 'undefined' && DB.items) {
      for (var id in MISSING_FIELDS) {
        var d = DB.items[id]; if (!d) continue;
        var f = MISSING_FIELDS[id];
        for (var k in f) { if (!d[k]) { d[k] = f[k]; patched++; } }   // 上游已填就不動
      }
    }
    // 攻速家族(js/01 atkSpdFamily)會把結果快取在 d._spdFam；若在本檔載入前已被算過，
    // 那份是「沒有分類」時算出來的，要丟掉才會用補上的分類重算。
    if (typeof DB !== 'undefined' && DB.items) {
      for (var tid in MISSING_TAGS) { if (DB.items[tid]) delete DB.items[tid]._spdFam; }
    }
  } catch (e) {}

  console.log('[AFK-wpnfix] hooks OK — 補了 ' + Object.keys(MISSING_TAGS).length + ' 件武器的分類、' + patched + ' 個漏填欄位，幻覺套裝鉤子已就位。');
})();

}catch(e){try{console.error("[pack] afk-wpnfix.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-enhtarget.js */
/* ============================================================================
 * afk-enhtarget.js — 快速強化目標值上限 +12 → +15
 *
 * 核心的「⚡ 快速強化」(背包武器/防具分頁的批次強化)目標下拉硬寫 +1~+12
 * (js/10 buildQuickEnhanceHeader),有玩家嫌太低。其實執行端(_quickEnhanceUnit)
 * 只鉗各裝備自己的強化上限(enhanceCap=淬鍊),+13~+15 本來就能單抽衝到——
 * 純粹是下拉選單沒給選項。本外掛把選項補到 +15;超過個別裝備上限的目標,
 * 核心本來就會逐件夾到該裝備的上限,不會衝過頭。
 *
 * 作法:包 buildQuickEnhanceHeader,在回傳表頭裡的目標 select 補 +13~+15 選項
 * (玩家選過的目標 >12 時重繪也保得住選取狀態)。核心函式不在 → warn 後停用。
 *
 * 掛接:在 index.html 的 </body> 前 <script src="afk-enhtarget.js">。
 * ========================================================================== */
(function () {
  'use strict';

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'enhtarget', name: '快速強化可衝到 +15', group: '遊戲介面', def: true,
      desc: '「⚡ 快速強化」的目標可以選到 +15（原本只到 +12）'
    });
  }
  function on() { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled('enhtarget'); }

  var MAX_TARGET = 15;   // 上游下拉硬寫 12;執行端只鉗 enhanceCap(各裝備淬鍊上限),15 在單抽本來就衝得到

  function init() {
    if (typeof window.buildQuickEnhanceHeader !== 'function' || typeof quickEnh === 'undefined') {
      console.warn('[AFK-enhtarget] 缺少核心函式/狀態(buildQuickEnhanceHeader/quickEnh),快速強化上限擴充停用。');
      return;
    }
    var orig = window.buildQuickEnhanceHeader;
    window.buildQuickEnhanceHeader = function (type) {
      var hdr = orig.apply(this, arguments);
      try {
        if (!on()) return hdr;
        var st = quickEnh[type];
        var sel = hdr && hdr.querySelector ? hdr.querySelector('select[id^="qe-target-"]') : null;
        if (!st || !st.active || !sel) return hdr;
        for (var t = 13; t <= MAX_TARGET; t++) {
          var op = document.createElement('option');
          op.value = t; op.textContent = '+' + t;
          if ((st.target || 0) === t) op.selected = true;
          sel.appendChild(op);
        }
      } catch (e) {}
      return hdr;
    };
    console.log('[AFK-enhtarget] hooks OK — 快速強化目標值可選到 +' + MAX_TARGET + '。');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-enhtarget.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-retrial.js */
/* ============================================================================
 * afk-retrial.js — 試煉批次兌換：試煉道具持續掉落＋自訂數量重複兌換（不動試煉狀態）
 *
 * 原版的職業試煉（15/30/45 級＝player.trialQ、50 級＝player.trialStage）每個角色
 * 只能完成一次，且試煉道具「達需求數量即停止掉落」。本外掛：
 *   ・外掛開啟時試煉道具「持續掉落」：無視「達量即停」與「已完成就不掉」，
 *     照原版規則 100% 掉落，掛機可累積多份材料。
 *   ・原版試煉 UI 下方加「🔌 外掛批次兌換」：顯示持有量，數量輸入＋「全部」＋
 *     兌換鈕，一次扣 N 份材料、發 N 份獎勵（發獎照抄核心 trialQComplete 的流程，
 *     含 _tradLootCtx 傳統模式強化值上下文）。
 *
 * 🔑 設計原則：player.trialQ / player.trialStage 等試煉狀態「只讀不寫」——接取、
 *   完成、開魔族神殿全部走原版流程；外掛兌換只是「扣道具＋發獎勵」，跟一般
 *   NPC 兌換同一類寫入，把出錯面壓到最小。
 *
 * 適用範圍：15/30/45 級試煉「已接取之後」（進行中或已完成）；50 級試煉「走到
 *   最終兌換階段之後」。前置階段照原版打（那些只是開門劇情，沒有可刷的獎勵；
 *   50 級階段道具多半 maxHold 1，也維持原版掉落行為）。
 *
 * 注意：上游離線/背景分頁結算（js/27）本來就不發試煉道具（_offlineTrialItem 一律
 *   跳過），所以「掛機」＝遊戲開著在前景跑才會掉；本外掛不去動那套統計結算。
 *
 * 作法：純外掛，包三支核心全域函式——trialItemActive()（放寬掉落閘）與
 *   trialQHTML()／build50TrialHTML()（注入外掛區塊），不需任何核心補丁。
 *   任何核心函式不在 → 印 warn 後安靜停用，不影響遊戲。
 *
 * 掛接：在 index.html 的 </body> 前 <script src="afk-retrial.js">。
 * ========================================================================== */
(function () {
  'use strict';
  var QCP = function () { return (typeof questCls === 'function') ? questCls(player) : player.cls; };   // 11-16：覺醒職業照本職的試煉

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'retrial', name: '試煉批次兌換', group: '遊戲玩法', def: true,
      desc: '試煉道具會一直掉（收滿了、已完成也照掉），面板可一次兌換多份獎勵'
    });
  }
  function on() { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled('retrial'); }

  var MAX_EX = 100;   // 單次兌換上限：發獎勵是逐件 gainItem（含重繪/存檔），一次幾百件會把畫面卡死

  // 在區塊 HTML 的最後一個 </div> 之前塞入內容（落在同一張卡片內）
  function inject(html, extraHtml) {
    var i = html.lastIndexOf('</div>');
    if (i < 0) return html;
    return html.slice(0, i) + extraHtml + html.slice(i);
  }

  function rerender(rr) {
    if (typeof window._trialRerender === 'function') _trialRerender(rr);
    else if (typeof closeNpcInteraction === 'function') closeNpcInteraction();
  }

  // 15/30/45：目前材料可兌換幾份
  function setsOfQ(c) {
    var n = Infinity;
    c.reqs.forEach(function (p) { n = Math.min(n, Math.floor(questCountId(p[0]) / (p[1] || 1))); });
    return isFinite(n) ? n : 0;
  }
  function qtyVal(id, max) {
    var el = document.getElementById(id), v = el ? parseInt(el.value) : 1;
    if (!v || v < 1) v = 1;
    return Math.min(v, max);
  }
  // 照抄核心 trialQComplete/trialRun 的發獎方式（傳統模式：獎勵裝備隨機自帶強化值）
  function grant(rewardIds, times) {
    var _sv = _tradLootCtx; _tradLootCtx = true;
    try {
      for (var i = 0; i < times; i++) rewardIds.forEach(function (id) { gainItem(id, 1, false, false); });
    } finally { _tradLootCtx = _sv; }
  }

  // ── 外掛區塊 HTML（qk＝qty input id）──
  function blockHTML(matsHtml, sets, qk, exCall, rewardNote) {
    var h = '<div class="mt-2 p-2 rounded border border-slate-600">'
      + '<div class="text-sky-300 font-bold text-xs mb-1">🔌 外掛批次兌換（道具會持續掉落）</div>'
      + '<div class="text-xs text-slate-400 mb-1">目前持有：' + matsHtml + (rewardNote || '') + '</div>';
    if (sets >= 1) {
      var cap = Math.min(sets, MAX_EX);
      h += '<div class="flex items-center gap-2 flex-wrap">'
        + '<input id="' + qk + '" type="number" min="1" max="' + cap + '" value="1" onclick="event.stopPropagation()"'
        + ' class="w-16 bg-slate-900 border border-slate-600 text-white text-center rounded py-1">'
        + '<button class="btn px-3 py-1 text-sm font-bold bg-slate-700 border-slate-500" onclick="document.getElementById(\'' + qk + '\').value=' + cap + '">全部</button>'
        + '<button class="btn bg-emerald-800 hover:bg-emerald-700 py-1 px-4 font-bold text-sm" onclick="' + exCall + '">兌換（最多 ×' + cap + '）</button>'
        + (sets > MAX_EX ? '<span class="text-xs text-slate-500">單次上限 ' + MAX_EX + '，可分多次兌換</span>' : '')
        + '</div>';
    } else {
      h += '<div class="text-xs text-slate-500">材料不足 1 份，無法兌換。</div>';
    }
    return h + '</div>';
  }

  window.AFK_RETRIAL = {
    exQ: function (key, rr) {
      if (!on()) return;
      var c = TRIAL_Q[key];
      if (!c || !player || !player.cls || QCP() !== c.cls) return;
      var sets = setsOfQ(c);
      if (sets < 1) { logSys('<span class="text-red-400 font-bold">材料不足，無法兌換。</span>'); return; }
      var n = qtyVal('afk-rt-qty-' + key, Math.min(sets, MAX_EX));
      c.reqs.forEach(function (p) { questConsumeId(p[0], (p[1] || 1) * n); });
      grant(c.rewards, n);
      logSys('<span class="c-legend font-bold">🔌 外掛批次兌換 ×' + n + '：</span><span class="text-amber-200">獲得 '
        + c.rewards.map(function (id) { return DB.items[id].n + '×' + n; }).join('、') + '。</span>');
      saveGame(); if (typeof renderTabs === 'function') renderTabs(); rerender(rr);
    },
    ex50: function () {
      if (!on() || !player || !player.cls) return;
      var cfg = TRIAL_50_CFG[QCP()];
      if (!cfg) return;
      var need = cfg.exMatCnt || 1, sets = Math.floor(questCountId(cfg.exMat) / need);
      if (sets < 1) { logSys('<span class="text-red-400 font-bold">材料不足，無法兌換。</span>'); return; }
      var n = qtyVal('afk-rt-qty-t50', Math.min(sets, MAX_EX));
      questConsumeId(cfg.exMat, need * n);
      grant(cfg.rewards.map(function (r) { return r.id; }), n);
      logSys('<span class="c-legend font-bold">🔌 外掛批次兌換 ×' + n + '：</span><span class="text-amber-200">獲得 '
        + cfg.rewards.map(function (r) { return r.nm + '×' + n; }).join('、') + '。</span>');
      saveGame(); if (typeof renderTabs === 'function') renderTabs();
      var f = window['AFK_RETRIAL_R50_' + cfg.npc];   // 由 build50TrialHTML wrapper 記錄的重繪函式
      if (typeof f === 'function') { var _c = document.getElementById('interaction-content'); if (_c) { f(_c); return; } }
      if (typeof closeNpcInteraction === 'function') closeNpcInteraction();
    }
  };

  function init() {
    var missing = ['trialQHTML', 'build50TrialHTML', 'trialQState', 'trialItemActive', 'questCountId', 'questConsumeId', 'gainItem', 'saveGame', 'logSys']
      .filter(function (n) { return typeof window[n] !== 'function'; });
    if (missing.length || typeof TRIAL_Q === 'undefined' || typeof TRIAL_50_CFG === 'undefined'
      || typeof TRIAL_ITEM_Q === 'undefined' || typeof TRIAL50_ITEM === 'undefined') {
      console.warn('[AFK-retrial] 缺少核心函式/資料（' + (missing.join(',') || 'TRIAL_*') + '），試煉批次兌換停用。');
      return;
    }

    // 掉落閘放寬（外掛開著就生效）：
    //   15/30/45：已接取過（進行中或已完成）就掉、無視達量即停；
    //   50 級：走到最終兌換階段之後（含已完成）最終材料照掉。
    //   未接取／前置階段＝原版行為原封不動（orig 回 true 的一律照舊）。
    var origActive = window.trialItemActive;
    window.trialItemActive = function (id) {
      var r = origActive.apply(this, arguments);
      if (r || !on()) return r;
      try {
        if (!player || !player.cls) return r;
        var ks = TRIAL_ITEM_Q[id];
        if (ks) return ks.some(function (k) { return TRIAL_Q[k].cls === QCP() && trialQState(k) >= 1; });
        var t = TRIAL50_ITEM[id];
        if (t && t.ex && QCP() === t.cls) {
          var cfg = TRIAL_50_CFG[QCP()];
          return !!cfg && (player.trialStage || 0) >= cfg.stages.length + 1;
        }
      } catch (e) {}
      return r;
    };

    var origQ = window.trialQHTML;
    window.trialQHTML = function (key, rr) {
      var out = origQ.apply(this, arguments);
      try {
        var c = TRIAL_Q[key];
        if (!on() || !out || !c || trialQState(key) < 1) return out;   // 未接取：維持原版（先走原版接取）
        var matsHtml = c.reqs.map(function (p) { return DB.items[p[0]].n + '×' + questCountId(p[0]); }).join('、');
        var rw = '　→ 每份獎勵：' + c.rewards.map(function (id) { return DB.items[id].n; }).join('＋');
        return inject(out, blockHTML(matsHtml, setsOfQ(c), 'afk-rt-qty-' + key,
          'AFK_RETRIAL.exQ(\'' + key + '\',\'' + rr + '\')', rw));
      } catch (e) {}
      return out;
    };

    var orig50 = window.build50TrialHTML;
    window.build50TrialHTML = function (npcName) {
      var out = orig50.apply(this, arguments);
      try {
        if (!on() || !player || !player.cls) return out;
        var cfg = TRIAL_50_CFG[QCP()];
        if (!cfg || cfg.npc !== npcName) return out;
        var st = player.trialStage || 0, nStages = cfg.stages.length;
        if (st < nStages + 1) return out;   // 還沒走到最終兌換階段：維持原版
        // 記錄「這位 NPC 的重繪函式」給 ex50 就地重繪用（核心沒把呼叫端函式名傳進來，改由已知對照）
        var R50 = { '迪嘉勒廷': 'renderDigallatin', '希蓮恩': 'renderShenien', '多文': 'renderDuwen', '普洛凱爾': 'renderProcel' };
        window['AFK_RETRIAL_R50_' + npcName] = R50[npcName] ? window[R50[npcName]] : null;
        var need = cfg.exMatCnt || 1;
        var matsHtml = cfg.exMatNm + '×' + questCountId(cfg.exMat) + '（每份需 ' + need + ' 個）';
        var rw = '　→ 每份獎勵：' + cfg.rewards.map(function (r) { return r.nm; }).join('＋');
        var block = '<div class="px-4 pb-4">'
          + blockHTML(matsHtml, Math.floor(questCountId(cfg.exMat) / need), 'afk-rt-qty-t50', 'AFK_RETRIAL.ex50()', rw)
          + '</div>';
        return out + block;   // 50 級各分支結尾都已把卡片關掉，直接接在後面
      } catch (e) {}
      return out;
    };

    console.log('[AFK-retrial] hooks OK — 試煉批次兌換/持續掉落就緒。');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-retrial.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-attrbatch.js */
/* ============================================================================
 * afk-attrbatch.js — 象牙塔『碧恩』賦予屬性：一鍵衝到指定階段／星數
 *
 * 原版一次只能點一張（js/11 doBianAttr）：屬性提升 7%、第5階後附加/重抽魔法 1%，
 * 而且每點一張都跑 calcStats+updateUI+renderTabs+saveGame+重繪面板。要衝到
 * 第5階再上 ★3，手點的次數是天文數字。本外掛在碧恩面板下方加一塊批次區：
 * 選「部位／屬性／目標（第1~5階 或 ★1~★3）／最多消耗張數」→ 一次跑完。
 *
 * 🔑 作法：規則不重寫。把 doBianAttr 的副作用（logSys / calcStats / updateUI /
 *   renderTabs / saveGame / renderBianAttr）暫時換成空函式，在迴圈裡反覆呼叫
 *   核心函式，跑完再真的重算＋存檔＋重繪一次。7%、1%、掉星、第4/5階的 +10/+11
 *   門檻全部沿用核心那一份，上游改規則我們自動跟上。
 *
 * 停止條件：達成目標／張數用盡／卷軸用完／「這一輪卷軸沒被扣掉」。最後一項＝
 *   核心把這次操作擋下來了（+10/+11 門檻、遺物、武器本身已有觸發技能…），此時
 *   把核心自己吐的那句訊息當成停止原因顯示，不必在外掛重寫一份判斷條件。
 *
 * ⚠️ 衝星是硬衝：核心規則是「抽到不同技能就掉回 ★1」，批次不會因此停手（設計如此）。
 *
 * 掛接：在 index.html 的 </body> 前 <script src="afk-attrbatch.js">。
 * ========================================================================== */
(function () {
  'use strict';

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'attrbatch', name: '一鍵附魔（碧恩）', group: '遊戲玩法', def: true,
      desc: '象牙塔碧恩的「賦予屬性」可以選目標階段／星數，一次把卷軸燒到定位'
    });
  }
  function on() { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled('attrbatch'); }

  // 副作用暫時關掉的核心函式（跑批次時換成空函式，跑完還原並各呼叫一次）
  var MUTE = ['logSys', 'calcStats', 'updateUI', 'renderTabs', 'saveGame', 'renderBianAttr'];
  var ELE_NAMES = { fire: '🔥 火', water: '💧 水', wind: '🌪 風', earth: '⛰ 地' };   // 下拉用（emoji 是代理對，別用 slice 去掉圖示）
  var ELE_PLAIN = { fire: '火', water: '水', wind: '風', earth: '地' };
  var TARGETS = ['t1', 't2', 't3', 't4', 't5', 's1', 's2', 's3'];

  var S = { slot: 'wpn', ele: '', target: 't5' };   // 面板選取狀態（重繪要保得住）

  function tgtLabel(v) { return v.charAt(0) === 't' ? ('第' + v.slice(1) + '階') : ('★' + v.slice(1)); }
  function stars(n) { var s = ''; for (var i = 0; i < n; i++) s += '★'; return s; }
  function plain(html) { return String(html == null ? '' : html).replace(/<[^>]*>/g, '').trim(); }
  function scrollCnt(id) { var it = player.inv.find(function (i) { return i.id === id; }); return it ? (it.cnt || 0) : 0; }
  function skName(id) { return (DB.skills[id] && DB.skills[id].n) || id; }

  function slotList() {
    var out = [{ k: 'wpn', n: '武器' }];
    if (player && player.eq && player.eq.offwpn) out.push({ k: 'offwpn', n: '副手武器' });
    return out;
  }
  // 目前狀態的白話描述（屬性階段＋附加魔法星級）
  function attrText(it) {
    if (!it) return '（未裝備）';
    var a = getAttrAffix(it.attr), m = getAttrMagicProc(it);
    var s = a ? (a.n + ' 第' + a.tier + '階') : '無屬性';
    if (m) s += '　' + stars(m.star) + ' ' + skName(m.skId) + ' ' + m.rate + '%';
    return s;
  }
  // 是否已達目標（階段目標＝該屬性且階數夠；星數目標＝該屬性第5階且星數夠）
  function reached(it, ele, target) {
    var a = getAttrAffix(it.attr);
    if (!a || a.ele !== ele) return false;
    if (target.charAt(0) === 't') return a.tier >= Number(target.slice(1));
    if (a.tier < 5) return false;
    var m = getAttrMagicProc(it);
    return !!m && m.star >= Number(target.slice(1));
  }

  function blockHTML() {
    var slots = slotList();
    if (!slots.some(function (s) { return s.k === S.slot; })) S.slot = 'wpn';
    var it = player.eq[S.slot];
    var cur = it ? getAttrAffix(it.attr) : null;
    if (!S.ele || !ATTR_SCROLLS[S.ele]) S.ele = cur ? cur.ele : 'fire';

    var h = '<div class="mt-1 p-2 rounded border border-slate-600">'
      + '<div class="text-sky-300 font-bold text-xs mb-1">🔌 外掛一鍵附魔</div>';

    if (!it) return h + '<div class="text-xs text-slate-500">請先裝備武器。</div></div>';

    var cfg = ATTR_SCROLLS[S.ele], have = scrollCnt(cfg.id);
    h += '<div class="text-xs text-slate-400 mb-2">目前：<span class="text-slate-200">' + attrText(it) + '</span></div>';

    var slotSel = '';
    if (slots.length > 1) {
      slotSel = '<select onchange="AFK_ATTRBATCH.pick(\'slot\',this.value)" class="bg-slate-800 border border-slate-600 text-slate-200 text-xs font-bold rounded px-1 py-1">'
        + slots.map(function (s) { return '<option value="' + s.k + '"' + (s.k === S.slot ? ' selected' : '') + '>' + s.n + '</option>'; }).join('')
        + '</select>';
    }
    var eleSel = '<select onchange="AFK_ATTRBATCH.pick(\'ele\',this.value)" class="bg-slate-800 border border-slate-600 text-slate-200 text-xs font-bold rounded px-1 py-1">'
      + Object.keys(ATTR_SCROLLS).map(function (e) { return '<option value="' + e + '"' + (e === S.ele ? ' selected' : '') + '>' + ELE_NAMES[e] + '</option>'; }).join('')
      + '</select>';
    var tgtSel = '<select onchange="AFK_ATTRBATCH.pick(\'target\',this.value)" class="bg-slate-800 border border-slate-600 text-slate-200 text-xs font-bold rounded px-1 py-1">'
      + TARGETS.map(function (t) { return '<option value="' + t + '"' + (t === S.target ? ' selected' : '') + '>' + tgtLabel(t) + '</option>'; }).join('')
      + '</select>';

    h += '<div class="flex items-center gap-1 flex-wrap text-xs text-slate-400 mb-1">'
      + (slotSel ? '部位 ' + slotSel + '　' : '') + '屬性 ' + eleSel + '　目標 ' + tgtSel + '</div>'
      + '<div class="flex items-center gap-2 flex-wrap text-xs text-slate-400">最多消耗'
      + '<input id="afk-ab-qty" type="number" min="1" max="' + have + '" value="' + have + '" onclick="event.stopPropagation()"'
      + ' class="w-20 bg-slate-900 border border-slate-600 text-white text-center rounded py-1">張'
      + '<button class="btn px-2 py-1 text-xs font-bold bg-slate-700 border-slate-500" onclick="document.getElementById(\'afk-ab-qty\').value=' + have + '">全部</button>'
      + '<span class="' + (have > 0 ? 'text-slate-400' : 'text-red-400') + '">持有 ' + have + ' 張</span>'
      + '<button class="btn bg-emerald-800 hover:bg-emerald-700 py-1 px-4 font-bold text-sm ml-auto"'
      + (have > 0 ? ' onclick="AFK_ATTRBATCH.run()"' : ' disabled') + '>一鍵附魔</button>'
      + '</div>';

    if (reached(it, S.ele, S.target)) h += '<div class="text-xs text-emerald-300 mt-1">已達成此目標。</div>';
    else if (cur && cur.ele !== S.ele) h += '<div class="text-xs text-red-300 mt-1">⚠ 與目前屬性不同：一旦成功會變成 ' + ELE_PLAIN[S.ele] + ' 第1階，原本的 ' + cur.n + ' 與附加魔法會消失。</div>';
    return h + '</div>';
  }

  function repaint() {
    var el = document.getElementById('interaction-content');
    if (el && typeof renderBianAttr === 'function') renderBianAttr(el);
  }

  // 批次本體：反覆呼叫核心 doBianAttr，副作用先靜音，跑完統一收尾
  function doRun(slotKey, ele, target, limit) {
    var cfg = ATTR_SCROLLS[ele];
    var it0 = player.eq[slotKey];
    var before = attrText(it0);
    var used = 0, attrWin = 0, magicWin = 0, stop = '';
    var msgs = [];
    var saved = {};

    MUTE.forEach(function (k) { saved[k] = window[k]; });
    window.logSys = function (m) { msgs.push(m); };
    window.calcStats = window.updateUI = window.renderTabs = window.saveGame = window.renderBianAttr = function () {};
    try {
      while (used < limit) {
        var it = player.eq[slotKey];
        if (!it) { stop = '武器已不在該欄位。'; break; }
        if (reached(it, ele, target)) break;
        var c0 = scrollCnt(cfg.id);
        if (c0 <= 0) { stop = '卷軸用完了。'; break; }
        var a0 = getAttrAffix(it.attr), m0 = getAttrMagicProc(it);
        msgs.length = 0;
        doBianAttr(slotKey, ele);
        var c1 = scrollCnt(cfg.id);
        if (c1 >= c0) { stop = plain(msgs[msgs.length - 1]) || '被擋下了。'; break; }   // 沒扣卷軸＝核心把這次擋下
        used += c0 - c1;
        var a1 = getAttrAffix(it.attr), m1 = getAttrMagicProc(it);
        if ((a1 ? a1.ele + a1.tier : '') !== (a0 ? a0.ele + a0.tier : '')) attrWin++;
        if ((m1 ? m1.skId + m1.star : '') !== (m0 ? m0.skId + m0.star : '')) magicWin++;
      }
    } finally {
      MUTE.forEach(function (k) { window[k] = saved[k]; });
    }

    calcStats(); updateUI(); renderTabs(true); saveGame();
    var itN = player.eq[slotKey];
    var parts = [];
    if (attrWin) parts.push('屬性成功 ' + attrWin + ' 次');
    if (magicWin) parts.push('魔法成功 ' + magicWin + ' 次');
    logSys('<span class="c-legend font-bold">🔌 一鍵附魔（目標 ' + tgtLabel(target) + '）：</span>消耗 ' + used + ' 張 '
      + cfg.n + '，<span class="text-slate-400">' + before + '</span> ⇒ <span class="text-amber-200">' + attrText(itN) + '</span>'
      + (parts.length ? '（' + parts.join('、') + '）' : '') + '。'
      + (stop ? '<span class="text-amber-300"> 中止：' + stop + '</span>' : ''));
    repaint();
  }

  window.AFK_ATTRBATCH = {
    pick: function (k, v) { S[k] = v; repaint(); },
    run: function () {
      if (!on()) return;
      var slotKey = S.slot, ele = S.ele, target = S.target;
      var it = player.eq[slotKey];
      if (!it) { logSys('<span class="text-red-400">該欄位沒有裝備武器。</span>'); return; }
      if (reached(it, ele, target)) { logSys('<span class="text-amber-300">已達成 ' + tgtLabel(target) + '，不需要再燒卷軸。</span>'); return; }
      var cfg = ATTR_SCROLLS[ele], have = scrollCnt(cfg.id);
      if (have < 1) { logSys('<span class="text-red-400">缺少 ' + cfg.n + '。</span>'); return; }
      var el = document.getElementById('afk-ab-qty');
      var qty = el ? parseInt(el.value, 10) : have;
      if (!qty || qty < 1) qty = have;
      var limit = Math.min(qty, have);

      var cur = getAttrAffix(it.attr);
      var msg = '對 ' + plain(getItemFullName(it)) + ' 使用 ' + cfg.n + '，衝到「' + tgtLabel(target) + '」。\n'   // AFK_UI.confirm 會做 HTML 逃脫，名稱要先去標籤
        + '本次最多消耗 ' + limit + ' 張（持有 ' + have + ' 張）。\n目前：' + attrText(it);
      if (cur && cur.ele !== ele) msg += '\n⚠ 屬性不同：一旦成功會變成 ' + ELE_PLAIN[ele] + ' 第1階，原本的 ' + cur.n + ' 與附加魔法會消失。';
      if (target.charAt(0) === 's') msg += '\n⚠ 衝星會硬衝：抽到不同技能會掉回 ★1，批次不會因此停手。';

      var go = function () { doRun(slotKey, ele, target, limit); };
      if (window.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '一鍵附魔', message: msg, okText: '開始', danger: true, onOk: go });
      else if (confirm(msg)) go();
    }
  };

  function init() {
    var missing = ['renderBianAttr', 'doBianAttr', 'getAttrAffix', 'getAttrMagicProc', 'getItemFullName', 'logSys', 'saveGame', 'calcStats', 'updateUI', 'renderTabs']
      .filter(function (n) { return typeof window[n] !== 'function'; });
    if (missing.length || typeof ATTR_SCROLLS === 'undefined') {
      console.warn('[AFK-attrbatch] 缺少核心函式/資料（' + (missing.join(',') || 'ATTR_SCROLLS') + '），一鍵附魔停用。');
      return;
    }
    var orig = window.renderBianAttr;
    window.renderBianAttr = function (el) {
      var r = orig.apply(this, arguments);
      try {
        if (on() && el && player && player.eq) {
          var host = el.firstElementChild || el;   // 原版整塊包在一個 flex-col 容器裡，塞進去才對齊
          host.insertAdjacentHTML('beforeend', blockHTML());
        }
      } catch (e) {}
      return r;
    };
    console.log('[AFK-attrbatch] hooks OK — 碧恩一鍵附魔就緒。');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-attrbatch.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-dualele.js */
/* ============================================================================
 * afk-dualele.js — 雙屬性武器：本身帶屬性的武器再賦予「不同」屬性時，兩種屬性同時有效
 *
 * 原版（js/08 getWpnEle → resolveWeaponElement）：武器有屬性卷軸詞綴就用詞綴的屬性，
 *   武器本身的屬性（DB def.ele，目前只有遺物；+15 遺物可在碧恩上屬性卷軸，見 afk-relicplus）被整個蓋掉。
 *
 * 本外掛的規則（玩家 2026-11-04）：
 *   - 武器本身屬性 A ≠ 卷軸屬性 B → 這把武器同時是 A＋B。
 *   - 一般攻擊的屬性剋制倍率：取 A、B 對目標「比較有利」的那個（×1.4 / ×1 / ×0.6 取大）。
 *   - 跟屬性有關的加成（潮濕吃風 ×2、火屬性弱點 +30%、四之牙臂甲對應屬性 ×1.2、遺物的屬性印記與屬性易傷）：A 或 B 符合就算。
 *   - 觸發：武器本身的觸發照舊用 A；卷軸附加魔法照舊用 B（兩者本來就各算各的）。
 *   - 遺物自己的機制看的是武器本身的屬性 A（不再被卷軸蓋成 B）。
 *   - 同一種屬性（A＝B）→ 沒有額外效果。卷軸以外的情況（沒有本身屬性、沒有卷軸）完全不變。
 *   - 經典模式、關掉本開關 → 回到原版（卷軸屬性蓋掉本身屬性）。
 *   - 傭兵拿這種武器同樣適用。
 *
 * 掛接：
 *   - 包 getWpnEle：雙屬性時回本身屬性 A（遺物機制、傭兵路徑都用這個當主屬性）。
 *   - window.__afkDualEleMult / __afkDualEleHas / __afkDualElePartner：給核心補丁 93（js/03、js/04、js/06 的一般攻擊屬性判斷）
 *     與 afk-relic-runtime（印記／易傷）、afk-relic-weapon-bridge（傭兵雙擊等）呼叫；沒有雙屬性時一律原樣回傳。
 *   - 包 buildItemDescHTML：說明多一行【屬性：A＋B】。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'dualele', name: '雙屬性武器', group: '遊戲玩法', seal: true, def: true,
    desc: '本身有屬性的武器再賦予不同屬性時，兩種屬性同時有效' });
  function on() { return !T || T.enabled('dualele'); }

  var ELES = { fire: '火', water: '水', wind: '風', earth: '地' };
  var P = function () { return typeof player !== 'undefined' ? player : null; };

  // 回傳 { a: 本身屬性, b: 卷軸屬性 } 或 null。inst＝武器實例（含 attr），省略時用 owner（或玩家）的主手。
  function pairOf(owner, inst, def) {
    if (!on()) return null;
    var p = P(); if (p && p.classicMode) return null;
    if (!inst) { var o = owner || p; inst = o && o.eq && o.eq.wpn; }
    if (!inst || typeof DB === 'undefined') return null;
    var d = DB.items[inst.id]; if (!d || d.type !== 'wpn') return null;
    if (def && def !== d) return null;   // 揮的是另一把武器
    var a = d.ele;
    if (!ELES[a] || typeof getAttrAffix !== 'function') return null;
    var aff = getAttrAffix(inst.attr), b = aff && aff.ele;
    if (!ELES[b] || a === b) return null;
    return { a: a, b: b };
  }
  // 12-01 Ping：左右手的屬性都算——一般攻擊的屬性＝主手（含雙屬性）＋副手。副手是武器用它的屬性；四之牙臂甲用臂甲對應的屬性。
  //   屬性剋制取最有利的那個；「這一下是 X 屬性」的效果（臂甲倍率、追加火傷、餘燼復燃…）主手或副手任一邊有 X 就算。
  function eleSet(owner, inst, noGuard) {
    if (!on()) return null;
    var p = P(); if (p && p.classicMode) return null;
    var o = owner || p; if (!o || !o.eq || typeof DB === 'undefined') return null;
    var out = [], add = function (e) { if (ELES[e] && out.indexOf(e) < 0) out.push(e); };
    try {
      var w = inst || o.eq.wpn, wd = w && DB.items[w.id];
      if (w && wd) { add(typeof getWpnEle === 'function' ? getWpnEle(w, wd, o) : wd.ele); var pr = pairOf(o, w); if (pr) { add(pr.a); add(pr.b); } }
      var off = o.eq.offwpn, od = off && typeof off === 'object' && DB.items[off.id];
      if (od && od.type === 'wpn') { add(od.ele); try { var af = typeof getAttrAffix === 'function' && getAttrAffix(off.attr); if (af) add(af.ele); } catch (e) {} }
      var sh = o.eq.shield, sd = sh && typeof sh === 'object' && DB.items[sh.id];
      if (!noGuard && sd && sd.eleWpnMult) add(sd.eleWpnMult.ele);
      if (!noGuard && o.d && o.d.eleWpnMult) add(o.d.eleWpnMult.ele);
    } catch (e) {}
    return out.length ? out : null;
  }
  W.__afkEleSet = function (owner, inst) { return eleSet(owner, inst); };
  W.__afkElIs = function (c, x) { return !!c && (c.element === x || c.element2 === x || !!(c.elements && c.elements.indexOf(x) >= 0)); };
  function ecm(e, te) { return typeof elementCounterMult === 'function' ? elementCounterMult(e, te) : 1; }

  // 一般攻擊的屬性剋制：取兩種屬性裡較有利的倍率
  W.__afkDualEleMult = function (m, owner, inst, defEle) {
    var set = eleSet(owner, inst);
    if (set) { var best = m; set.forEach(function (e) { best = Math.max(best, ecm(e, defEle)); }); return best; }
    var pr = pairOf(owner, inst); if (!pr) return m;
    return Math.max(m, ecm(pr.a, defEle), ecm(pr.b, defEle));
  };
  // 這一擊的屬性 ele 是否也算 want（雙屬性武器的 A、B 互相算）
  W.__afkDualEleHas = function (ele, want, owner, inst) {
    if (ele === want) return true;
    // 12-01 Ping：四之牙臂甲自己的「對應屬性武器 ×倍率」只看武器（主手、副手武器），臂甲本身的屬性不算
    var o2 = owner || P(), guardAsk = !!(o2 && o2.d && o2.d.eleWpnMult && o2.d.eleWpnMult.ele === want);
    var set = eleSet(owner, inst, guardAsk); if (set && set.indexOf(want) >= 0) return true;
    var pr = pairOf(owner, inst); if (!pr) return false;
    return (ele === pr.a || ele === pr.b) && (want === pr.a || want === pr.b);
  };
  // 另一個屬性（ele 是 A 回 B、是 B 回 A；不是雙屬性回 null）
  W.__afkDualElePartner = function (ele, owner, inst, def) {
    var pr = pairOf(owner, inst, def);
    if (!pr) { var set = eleSet(owner); if (set) { for (var i = 0; i < set.length; i++) if (set[i] !== ele) return set[i]; } return null; }
    return ele === pr.a ? pr.b : ele === pr.b ? pr.a : null;
  };
  W.__afkDualElePair = function (inst) { return pairOf(null, inst); };

  // 主屬性＝武器本身的屬性（遺物機制看這個，不再被卷軸蓋掉）
  if (typeof W.getWpnEle === 'function') {
    var oEle = W.getWpnEle;
    W.getWpnEle = function (wpnInst, wpnBase, owner) {
      var r = oEle.apply(this, arguments);
      try { var pr = wpnInst && pairOf(owner, wpnInst, wpnBase); if (pr && r === pr.b) return pr.a; } catch (e) {}
      return r;
    };
  } else console.warn('[afk-dualele] 找不到 getWpnEle，停用');

  // 說明：【屬性：火＋風】
  if (typeof W.buildItemDescHTML === 'function') {
    var oDesc = W.buildItemDescHTML;
    W.buildItemDescHTML = function (item) {
      var h = oDesc.apply(this, arguments);
      try {
        var pr = item && pairOf(null, item);
        if (pr && typeof h === 'string') {
          h = h.replace('一般攻擊轉為' + ELES[pr.b] + '屬性', '一般攻擊再加上' + ELES[pr.b] + '屬性');
          h += '<br><span class="text-amber-200 font-bold">【屬性：' + ELES[pr.a] + '＋' + ELES[pr.b] + '】</span>'
            + '<span class="text-amber-100">兩種屬性同時有效：打怪的屬性剋制取對你較有利的一種，兩種屬性的弱點加成都吃得到。</span>';
        }
      } catch (e) {}
      return h;
    };
  }
})();

}catch(e){try{console.error("[pack] afk-dualele.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-batchenh.js */
/* ============================================================================
 * afk-batchenh.js — 同款批次強化
 *
 * 玩家在背包點一件武器／防具／飾品，物品視窗多一顆「同款批次強化」：
 *   找出背包裡「完整名稱一模一樣」的同款（同 id、同強化值、同祝福／屬性／遠古／套裝／★
 *   ——以核心 getItemFullName 為準，另比 id 與 en），排除鎖定、遺物、無法強化者，
 *   讓玩家選：數量 N、卷軸（一般／祝福；飾品只有一般）、方式
 *     (a) 每件一張：每件只用一張卷軸；
 *     (b) 逐件衝到 +X：一件衝到目標、爆掉或卷軸用完才換下一件。
 *   設定 → 確認（件數、卷軸持有/需要、會不會爆）→ 執行 → 結果（成功/沒變化/消失、強化值分布、剩餘卷軸）。
 *
 * 🔑 機率一律不自己算：每一張卷軸都呼叫核心 doEnhance（js/08，單抽強化的唯一實作；
 *   成敗走 enhanceRollOutcome、祝福跳級走 blessEnhanceGain、遺物/noEnhance/上限都由它擋）。
 *   作法同 afk-cursebatch：把 doEnhance 的副作用（logSys / calcStats / renderTabs / saveGame /
 *   closeModal）暫時換成空函式，迴圈呼叫 window.doEnhance（含其他外掛的包裝，如亞丁近衛裝備
 *   禁止一般強化），結束後統一 calcStats → renderTabs(true) → saveGame() 一次。
 *   「卷軸沒被扣」＝核心擋下了 → 整批停止，把核心吐的訊息當原因。
 *
 * ⚠️ 背包堆疊（cnt>1）要先自己拆一件出來再交給 doEnhance——核心每次呼叫都會再拆一件，
 *   拿原堆疊 uid 連打會變成拆出 N 件各 +1。跑完把存活件用核心 invMergeBack 併回同簽章堆疊。
 * ⚠️ 補跑中（state.ff）一律拒絕；鎖定、遺物、亞丁近衛裝備不列入同款。
 * ⚠️ 強化值有變的件會清掉廢品標記（避免衝上去的裝備被自動販賣掃走）。
 *
 * 入口：包 window.openModal（js/10），在 #modal-actions 尾端加按鈕（同款可強化 ≥2 件才出現）。
 * 測試：window.AFK_BATCHENH.run(uid, {n, bless, mode:'one'|'target', target}) 不開 UI 直接跑、回傳結果。
 *
 * 掛接：在 index.html 的 </body> 前 <script src="afk-batchenh.js">（排在 afk-ui 之後）。
 * ========================================================================== */
(function () {
  'use strict';

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'batchenh', name: '同款批次強化', group: '遊戲介面', def: true,
      desc: '物品視窗可把背包裡同款裝備一次強化多件'
    });
  }
  function on() { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled('batchenh'); }

  var MUTE = ['logSys', 'calcStats', 'renderTabs', 'saveGame', 'closeModal'];
  var EDGE = '#765036', GOLD = '#e8c48a', INK = '#ddd8d2', SUB = '#b3aa9e';

  // ── 資料判斷 ────────────────────────────────────────────────
  function plain(html) { return String(html == null ? '' : html).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function enOf(it) { return Number(it && it.en) || 0; }
  function fmtEn(en) { return en < 0 ? String(en) : '+' + en; }
  function busy() { return typeof state !== 'undefined' && state && state.ff; }

  // 卷軸 id（與核心 showEnhanceOptions / _quickEnhanceUnit 同一套；飾品沒有祝福卷）
  function scrollIds(d) {
    if (d.type === 'wpn') return { norm: 'scroll_weapon', bless: 'scroll_weapon_b' };
    if (d.type === 'arm') return { norm: 'scroll_armor', bless: 'scroll_armor_b' };
    if (d.type === 'acc') return { norm: 'scroll_acc', bless: null };
    return null;
  }
  function scrollCnt(id) {
    if (!id) return 0;
    var n = 0;
    player.inv.forEach(function (i) { if (i.id === id) n += (i.cnt || 0); });
    return n;
  }
  function scrollStack(id) { return player.inv.find(function (i) { return i.id === id && (i.cnt || 0) > 0; }) || null; }

  // 這件能不能被批次強化（不看鎖定——鎖定在分組時另外排除，讓點到鎖定件也能處理其他同款）
  function enhanceable(it, d) {
    if (!it || !d) return false;
    if (d.type !== 'wpn' && d.type !== 'arm' && d.type !== 'acc') return false;
    if (d.isArrow || d.noEnhance || d.afkZomg) return false;
    if (typeof isRelic === 'function' && isRelic(d)) return false;   // 核心：遺物不能用一般強化卷
    if (typeof _qeCanSelect === 'function') {   // 核心「快速強化」的資格判定（單一真相，其他外掛也會包它）
      var t = d.type === 'wpn' ? 'wpn' : 'arm';
      if (!_qeCanSelect(d, Object.assign({}, it, { lock: false }), t)) return false;
    }
    return true;
  }
  function groupKey(it) {
    var nm = '';
    try { nm = getItemFullName(Object.assign({}, it, { cnt: 1 })); } catch (e) { nm = ''; }   // 名稱尾巴的 (數量) 不入鍵
    return it.id + '|' + enOf(it) + '|' + nm;
  }
  // 同款群組：{ item, d, key, entries[], count, en, cap, safe, ids }
  function groupOf(uidOrItem) {
    var it = typeof uidOrItem === 'object' ? uidOrItem : player.inv.find(function (i) { return i.uid === uidOrItem; });
    if (!it || player.inv.indexOf(it) < 0) return null;   // 只處理背包裡的（身上裝備不在 inv）
    var d = DB.items[it.id];
    if (!enhanceable(it, d)) return null;
    var key = groupKey(it);
    var entries = player.inv.filter(function (i) { return !i.lock && i.id === it.id && enhanceable(i, d) && groupKey(i) === key; });
    var count = 0;
    entries.forEach(function (e) { count += (e.cnt || 1); });
    return { item: it, d: d, key: key, entries: entries, count: count, en: enOf(it),
             cap: enhanceCap(d), safe: d.safe || 0, ids: scrollIds(d) };
  }

  // 規劃：數量/卷軸/方式 正規化 + 摘要數字（不擲骰）
  function plan(g, opt) {
    opt = opt || {};
    var n = Math.max(1, Math.min(g.count, Math.floor(Number(opt.n) || g.count)));
    var bless = !!(opt.bless && g.ids.bless && DB.items[g.ids.bless]);
    var sid = bless ? g.ids.bless : g.ids.norm;
    var mode = opt.mode === 'target' ? 'target' : 'one';
    var target = Math.min(g.cap, Math.max(g.en + 1, Math.floor(Number(opt.target) || 0) || Math.max(g.safe, g.en + 1)));
    var steps = mode === 'one' ? 1 : (target - g.en);
    var need = n * steps;                       // 全部成功時的張數（爆掉的件會少用；武器 +9 起「沒變化」會多用）
    var have = scrollCnt(sid);
    var risky = (mode === 'one' ? g.en : target - 1) >= g.safe;   // 有任何一擲落在安定值以上＝可能消失
    var extra = g.d.type === 'wpn' && (mode === 'one' ? g.en : target - 1) >= 9;   // 核心：武器 +9 起有 1/6「沒變化」（卷軸照扣）
    return { n: n, bless: bless, sid: sid, mode: mode, target: target, need: need, have: have, risky: risky, extra: extra,
             atCap: g.en >= g.cap };
  }

  // ── 執行（核心 doEnhance × N）──────────────────────────────
  function run(uidOrItem, opt) {
    var res = { ok: false };
    if (!on()) { res.error = '同款批次強化已關閉。'; return res; }
    if (typeof player === 'undefined' || !player || !player.cls || !Array.isArray(player.inv)) { res.error = '尚未載入角色。'; return res; }
    if (busy()) { res.error = '離線補跑中，請等補跑結束再強化。'; return res; }
    var g = groupOf(uidOrItem);
    if (!g) { res.error = '這件裝備不能批次強化。'; return res; }
    var p = plan(g, opt);
    if (p.atCap) { res.error = '已達強化上限。'; return res; }
    if (p.have <= 0) { res.error = (DB.items[p.sid] ? DB.items[p.sid].n : '強化卷軸') + ' 不足。'; return res; }

    var name0 = plain(getItemFullName(Object.assign({}, g.item, { cnt: 1 })));
    var d = g.d, sid = p.sid, startEn = g.en;
    var queue = g.entries.slice();   // 依序從這些堆疊拆件
    var done = [];                   // 拆出來的單件 uid（全部要併回堆疊）
    var touched = {};                // 真的用到卷軸的單件 uid（只有這些算進結果分布）
    var stats = { success: 0, same: 0, gone: 0, reached: 0, used: 0, untouched: 0 };
    var stop = '', msgs = [];
    var saved = {};
    MUTE.forEach(function (k) { saved[k] = window[k]; });
    window.logSys = function (m) { msgs.push(m); };
    window.calcStats = window.renderTabs = window.saveGame = window.closeModal = function () {};
    var processed = 0;
    try {
      for (var k = 0; k < p.n; k++) {
        // 拆一件出來（堆疊 cnt>1 時；只剩 1 件就直接用它本身）
        var src = null;
        while (queue.length) {
          var q = queue[0];
          if (player.inv.indexOf(q) >= 0 && (q.cnt || 1) > 0 && !q.lock) { src = q; break; }
          queue.shift();
        }
        if (!src) { stop = '同款裝備不夠了。'; break; }
        var unit;
        if ((src.cnt || 1) > 1) {
          src.cnt -= 1;
          unit = Object.assign({}, src, { cnt: 1, uid: uid() });
          player.inv.push(unit);
        } else { unit = src; queue.shift(); }
        done.push(unit.uid);
        processed++;

        var tid = unit.uid, tries = 0, gone = false, blocked = false;
        while (true) {
          var t = player.inv.find(function (i) { return i.uid === tid; });
          if (!t) { gone = true; break; }
          if (p.mode === 'one' ? tries >= 1 : enOf(t) >= p.target) break;
          if (enOf(t) >= g.cap) break;
          var sc = scrollStack(sid);
          if (!sc) { stop = DB.items[sid].n + ' 用完了。'; break; }
          var c0 = sc.cnt;
          msgs.length = 0;
          activeScroll = sc;
          window.doEnhance(tid, false);   // ← 核心單抽強化（機率／祝福跳級／爆裝都在裡面）
          activeScroll = null;
          if (sc.cnt >= c0) { blocked = true; stop = plain(msgs[msgs.length - 1]) || '被擋下了。'; break; }
          tries++; stats.used += c0 - sc.cnt; touched[tid] = true;
        }
        var tN = player.inv.find(function (i) { return i.uid === tid; });
        if (!tN) stats.gone++;
        else if (enOf(tN) > startEn) { stats.success++; if (p.mode === 'target' && enOf(tN) >= p.target) stats.reached++; }
        else if (tries > 0) stats.same++;
        else { stats.untouched++; processed--; }   // 一張都沒用到（卷軸剛好用完 / 被擋）
        if (blocked || (stop && !gone)) break;
      }
    } catch (e) {
      console.warn('[AFK-batchenh] 執行中斷', e);
      stop = '執行中斷。';
    } finally {
      activeScroll = null;
      MUTE.forEach(function (k2) { window[k2] = saved[k2]; });
    }
    stats.untouched += Math.max(0, p.n - processed - stats.untouched);

    // 存活件：清掉變動件的廢品標記 → 併回同簽章堆疊（核心 invMergeBack）
    var dist = {};
    var survivors = [];
    done.forEach(function (u) {
      var it = player.inv.find(function (i) { return i.uid === u; });
      if (!it) return;
      var en = enOf(it);
      if (en !== startEn) { it.junk = false; delete it.junkSince; delete it._autoSellQty; delete it._ruleJunk; }
      if (touched[u]) dist[en] = (dist[en] || 0) + 1;
      survivors.push(it);
    });
    survivors.forEach(function (it) {
      var idx = player.inv.indexOf(it);
      if (idx < 0) return;
      player.inv.splice(idx, 1);
      try { if (!invMergeBack(it)) player.inv.push(it); } catch (e) { player.inv.push(it); }
    });

    try { calcStats(); } catch (e) {}
    try { renderTabs(true); } catch (e) {}
    try { if (player && player.cls) saveGame(); } catch (e) { console.warn('[AFK-batchenh] 存檔失敗', e); }

    var distArr = Object.keys(dist).map(Number).sort(function (a, b) { return a - b; })
      .map(function (en) { return { en: en, cnt: dist[en] }; });
    res = {
      ok: true, name: name0, id: g.item.id, startEn: startEn, mode: p.mode, target: p.mode === 'target' ? p.target : startEn + 1,
      bless: p.bless, scroll: DB.items[sid].n, requested: p.n, processed: processed,
      success: stats.success, reached: stats.reached, same: stats.same, gone: stats.gone, untouched: stats.untouched,
      used: stats.used, left: scrollCnt(sid), dist: distArr,
      distText: distArr.map(function (x) { return fmtEn(x.en) + ' ×' + x.cnt; }).join('、'), stop: stop
    };
    try {
      logSys('<span class="text-amber-300 font-bold">同款批次強化：</span>' + esc(name0) + ' ×' + processed
        + '　成功 ' + res.success + '、沒變化 ' + res.same + '、<span class="text-red-400">消失 ' + res.gone + '</span>'
        + (res.distText ? '　⇒ ' + res.distText : '') + '，用了 ' + res.used + ' 張' + res.scroll + '。'
        + (stop ? '<span class="text-amber-300"> 中止：' + esc(stop) + '</span>' : ''));
    } catch (e) {}
    return res;
  }

  // ── 介面 ────────────────────────────────────────────────────
  var modal = null, card = null, layer = null, CUR = null;

  function injectCss() {
    if (document.getElementById('afk-be-css')) return;
    var PANEL = 'linear-gradient(180deg,var(--lineage-panel,#302f39) 0%,#2a2933 55%,var(--lineage-panel-deep,#24232b) 100%)';
    var BTN = 'linear-gradient(180deg,#332c2c 0%,#211e22 55%,#17161a 100%)';
    var BTN_H = 'linear-gradient(180deg,#493a34 0%,#2c2527 58%,#1b181c 100%)';
    var BTN_ON = 'linear-gradient(180deg,#704b34 0%,#3f2c26 58%,#231b1c 100%)';
    var s = document.createElement('style');
    s.id = 'afk-be-css';
    s.textContent = [
      '#afk-be-modal{display:none;position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:9000;background:rgba(8,6,8,.78);align-items:center;justify-content:center;padding:16px;}',
      '#afk-be-modal.open{display:flex;}',
      '#afk-be-card{width:min(400px,100%);max-height:100%;display:flex;flex-direction:column;background:' + PANEL + ';border:2px solid ' + EDGE + ';border-radius:.35rem;color:' + INK + ';font-size:14px;line-height:1.6;box-shadow:inset 0 0 0 1px rgba(12,10,12,.78),inset 0 1px rgba(220,177,116,.14),0 10px 26px rgba(0,0,0,.7);padding:14px 16px;}',
      '#afk-be-card h3{flex:none;margin:0 0 10px;color:' + GOLD + ';font-size:16px;font-weight:bold;letter-spacing:.06em;text-shadow:1px 1px 0 #000;border-bottom:1px solid #5a3b29;padding-bottom:6px;}',
      '#afk-be-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;}',
      '.afk-be-item{display:flex;align-items:center;gap:8px;background:linear-gradient(180deg,#2b2830 0%,#211f26 100%);border:1px solid #4e3526;border-radius:.25rem;padding:6px 8px;margin-bottom:10px;}',
      '.afk-be-item img{width:28px;height:28px;object-fit:contain;flex:none;}',
      '.afk-be-item .nm{font-weight:bold;flex:1;min-width:0;}',
      '.afk-be-item .ct{color:' + SUB + ';white-space:nowrap;}',
      '.afk-be-row{display:flex;align-items:center;gap:8px;margin-bottom:9px;flex-wrap:wrap;}',
      '.afk-be-row > label.k{width:44px;flex:none;color:' + SUB + ';}',
      '.afk-be-seg{display:flex;flex:1;gap:6px;min-width:0;}',
      '.afk-be-seg button,.afk-be-btn,.afk-be-row select,.afk-be-row input[type=number]{background:' + BTN + ';border:1px solid ' + EDGE + ';border-radius:.25rem;color:#f1ede8;font-size:14px;font-family:inherit;padding:6px 8px;}',
      '.afk-be-seg button{flex:1;min-width:0;cursor:pointer;white-space:nowrap;}',
      '.afk-be-seg button:hover:not([disabled]),.afk-be-btn:hover:not([disabled]){background:' + BTN_H + ';border-color:#a97a50;}',
      '.afk-be-seg button.on{background:' + BTN_ON + ';border-color:#c0935d;color:#fff3df;font-weight:bold;}',
      '.afk-be-seg button[disabled]{opacity:.4;cursor:not-allowed;}',
      '.afk-be-row input[type=number]{width:72px;font-size:16px;padding:4px 6px;}',
      '.afk-be-row input[type=range]{flex:1;min-width:90px;accent-color:#c0935d;}',
      '.afk-be-row select{padding:4px 6px;}',
      '.afk-be-sum{background:#17161b;border:1px solid #4e3526;border-radius:.25rem;padding:8px 10px;margin:4px 0 12px;}',
      '.afk-be-sum b{color:' + GOLD + ';font-variant-numeric:tabular-nums;}',
      '.afk-be-sum .bad{color:#f87171;}.afk-be-sum .good{color:#86efac;}.afk-be-sum .warn{color:#fbbf24;}',
      '.afk-be-btns{flex:none;display:flex;gap:8px;margin-top:4px;}',
      '.afk-be-btn{flex:1;padding:9px;font-weight:bold;cursor:pointer;}',
      '.afk-be-btn.go{background:' + BTN_ON + ';border-color:#c0935d;color:#fff3df;}',
      '.afk-be-btn.danger{background:linear-gradient(180deg,#6b2a26 0%,#43201d 58%,#251515 100%);border-color:#b2504a;color:#ffe2dc;}',
      '.afk-be-btn[disabled]{opacity:.4;cursor:not-allowed;}',
      '.afk-be-res{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:10px;text-align:center;}',
      '.afk-be-res div{background:#17161b;border:1px solid #4e3526;border-radius:.25rem;padding:6px 2px;}',
      '.afk-be-res b{display:block;font-size:20px;color:' + GOLD + ';font-variant-numeric:tabular-nums;}',
      '.afk-be-res .g b{color:#86efac;}.afk-be-res .r b{color:#f87171;}',
      '.afk-be-res span{color:' + SUB + ';font-size:13px;}',
      // 開關按鈕（物品視窗內，沿用核心按鈕 class，只補銅金配色）
      '.afk-be-open{border-color:' + EDGE + '!important;background:linear-gradient(180deg,#493a34 0%,#2c2527 58%,#1b181c 100%)!important;color:' + GOLD + '!important;}'
    ].join('');
    (document.head || document.documentElement).appendChild(s);
  }
  function build() {
    injectCss();
    modal = document.createElement('div');
    modal.id = 'afk-be-modal';
    modal.innerHTML = '<div id="afk-be-card"></div>';
    document.body.appendChild(modal);
    card = modal.querySelector('#afk-be-card');
    modal.addEventListener('click', function (e) { if (e.target === modal && CUR && CUR.view !== 'running') close(); });
  }
  function show() {
    if (!modal) build();
    if (!modal.classList.contains('open')) {
      modal.classList.add('open');
      layer = (window.AFK_UI && AFK_UI.openLayer) ? AFK_UI.openLayer(hide) : null;   // 返回鍵 / ESC 關閉
    }
  }
  function hide() { if (modal) modal.classList.remove('open'); layer = null; CUR = null; }
  function close() { if (layer && window.AFK_UI && AFK_UI.closeLayer) AFK_UI.closeLayer(layer); else hide(); }

  function itemHead(g, cntText) {
    var icon = '';
    try { icon = '<img src="' + getIconUrl(g.d) + '" onerror="this.style.display=\'none\'">'; } catch (e) {}
    var nm = getItemFullName(Object.assign({}, g.item, { cnt: 1 }));
    return '<div class="afk-be-item">' + icon + '<span class="nm">' + nm + '</span><span class="ct">' + cntText + '</span></div>';
  }

  function renderSetup() {
    var g = groupOf(CUR.uid);
    if (!g) { close(); return; }
    var o = CUR.opt;
    var p = plan(g, o);
    o.n = p.n; o.bless = p.bless; o.target = p.target;
    var normN = scrollCnt(g.ids.norm), blessN = g.ids.bless ? scrollCnt(g.ids.bless) : 0;
    var tOpts = '';
    for (var t = g.en + 1; t <= g.cap; t++) tOpts += '<option value="' + t + '"' + (t === p.target ? ' selected' : '') + '>' + fmtEn(t) + (t <= g.safe ? '（安定）' : '') + '</option>';

    var h = '<h3>同款批次強化</h3><div id="afk-be-body">' + itemHead(g, '背包 ' + g.count + ' 件');
    h += '<div class="afk-be-row"><label class="k">數量</label>'
      + '<input type="range" id="afk-be-n-r" min="1" max="' + g.count + '" value="' + p.n + '">'
      + '<input type="number" id="afk-be-n" min="1" max="' + g.count + '" value="' + p.n + '"></div>';
    h += '<div class="afk-be-row"><label class="k">卷軸</label><div class="afk-be-seg">'
      + '<button type="button" data-bless="0" class="' + (!p.bless ? 'on' : '') + '">一般（' + normN + '）</button>'
      + (g.ids.bless ? '<button type="button" data-bless="1" class="' + (p.bless ? 'on' : '') + '"' + (blessN > 0 ? '' : ' disabled') + '>祝福（' + blessN + '）</button>' : '')
      + '</div></div>';
    h += '<div class="afk-be-row"><label class="k">方式</label><div class="afk-be-seg">'
      + '<button type="button" data-mode="one" class="' + (p.mode === 'one' ? 'on' : '') + '">每件一張</button>'
      + '<button type="button" data-mode="target" class="' + (p.mode === 'target' ? 'on' : '') + '">逐件衝到</button>'
      + '</div><select id="afk-be-t"' + (p.mode === 'target' ? '' : ' disabled style="opacity:.4"') + '>' + tOpts + '</select></div>';
    h += '<div class="afk-be-sum">' + sumHTML(g, p) + '</div>';
    h += '</div><div class="afk-be-btns"><button type="button" class="afk-be-btn" data-act="cancel">取消</button>'
      + '<button type="button" class="afk-be-btn go" data-act="next"' + (p.have > 0 ? '' : ' disabled') + '>下一步</button></div>';
    card.innerHTML = h;

    var nR = card.querySelector('#afk-be-n-r'), nI = card.querySelector('#afk-be-n');
    var setN = function (v, from) {
      v = Math.max(1, Math.min(g.count, Math.floor(Number(v) || 1)));
      o.n = v; if (from !== nR) nR.value = v; if (from !== nI) nI.value = v;
      card.querySelector('.afk-be-sum').innerHTML = sumHTML(g, plan(g, o));
    };
    nR.addEventListener('input', function () { setN(nR.value, nR); });
    nI.addEventListener('change', function () { setN(nI.value, nI); });
    card.querySelectorAll('[data-bless]').forEach(function (b) { b.addEventListener('click', function () { o.bless = b.getAttribute('data-bless') === '1'; renderSetup(); }); });
    card.querySelectorAll('[data-mode]').forEach(function (b) { b.addEventListener('click', function () { o.mode = b.getAttribute('data-mode'); renderSetup(); }); });
    card.querySelector('#afk-be-t').addEventListener('change', function () { o.target = Number(this.value); renderSetup(); });
    card.querySelector('[data-act="cancel"]').addEventListener('click', close);
    card.querySelector('[data-act="next"]').addEventListener('click', function () { CUR.view = 'confirm'; renderConfirm(); });
  }

  function sumHTML(g, p) {
    var sn = DB.items[p.sid].n;
    var s = '強化 <b>' + p.n + '</b> 件，' + (p.mode === 'one' ? '每件一張 → ' + fmtEn(g.en + 1) + (p.bless ? ' 起' : '') : '逐件衝到 <b>' + fmtEn(p.target) + '</b>') + '<br>'
      + sn + '：需要' + (p.mode === 'one' ? ' ' : '最多 ') + '<b>' + p.need + '</b> 張，持有 <b' + (p.have < p.need ? ' class="bad"' : '') + '>' + p.have + '</b> 張';
    if (p.have <= 0) s += '<br><span class="bad">沒有' + sn + '。</span>';
    else if (p.have < p.need) s += '<br><span class="warn">卷軸不夠，用完就停。</span>';
    if (p.extra) s += '<br><span class="warn">武器 +9 起可能「沒變化」，卷軸照扣。</span>';
    s += '<br>' + (p.risky
      ? '<span class="bad">超過安定值 ' + fmtEn(g.safe) + '，失敗的裝備會消失。</span>'
      : '<span class="good">都在安定值 ' + fmtEn(g.safe) + ' 內，必定成功。</span>');
    return s;
  }

  function renderConfirm() {
    var g = groupOf(CUR.uid);
    if (!g) { close(); return; }
    var p = plan(g, CUR.opt);
    var h = '<h3>確認強化</h3><div id="afk-be-body">' + itemHead(g, '× ' + p.n)
      + '<div class="afk-be-sum">' + sumHTML(g, p) + '</div></div>'
      + '<div class="afk-be-btns"><button type="button" class="afk-be-btn" data-act="back">返回</button>'
      + '<button type="button" class="afk-be-btn ' + (p.risky ? 'danger' : 'go') + '" data-act="go">開始強化</button></div>';
    card.innerHTML = h;
    card.querySelector('[data-act="back"]').addEventListener('click', function () { CUR.view = 'setup'; renderSetup(); });
    card.querySelector('[data-act="go"]').addEventListener('click', function () {
      if (busy()) { renderError('離線補跑中，請等補跑結束再強化。'); return; }
      CUR.view = 'running';
      var r = run(CUR.uid, CUR.opt);
      if (!r.ok) { renderError(r.error); return; }
      CUR.view = 'result';
      renderResult(r);
    });
  }

  function renderResult(r) {
    var h = '<h3>強化結果</h3><div id="afk-be-body">'
      + '<div class="afk-be-item"><span class="nm">' + esc(r.name) + '</span><span class="ct">× ' + r.processed + '</span></div>'
      + '<div class="afk-be-res">'
      + (r.mode === 'target'
        ? '<div class="g"><b>' + r.reached + '</b><span>達標 ' + fmtEn(r.target) + '</span></div>'
          + '<div><b>' + (r.success - r.reached + r.same) + '</b><span>沒到目標</span></div>'
        : '<div class="g"><b>' + r.success + '</b><span>成功</span></div>'
          + '<div><b>' + r.same + '</b><span>沒變化</span></div>')
      + '<div class="r"><b>' + r.gone + '</b><span>消失</span></div></div>'
      + '<div class="afk-be-sum">'
      + (r.distText ? '現在：<b>' + esc(r.distText) + '</b><br>' : '全部消失了。<br>')
      + '用了 <b>' + r.used + '</b> 張' + esc(r.scroll) + '，剩 <b>' + r.left + '</b> 張'
      + (r.untouched ? '<br><span class="warn">' + r.untouched + ' 件沒強化到' + (r.stop ? '：' + esc(r.stop) : '。') + '</span>'
                     : (r.stop ? '<br><span class="warn">' + esc(r.stop) + '</span>' : ''))
      + '</div></div>'
      + '<div class="afk-be-btns"><button type="button" class="afk-be-btn go" data-act="ok">關閉</button></div>';
    card.innerHTML = h;
    card.querySelector('[data-act="ok"]').addEventListener('click', close);
  }
  function renderError(msg) {
    card.innerHTML = '<h3>同款批次強化</h3><div id="afk-be-body"><div class="afk-be-sum"><span class="bad">' + esc(msg) + '</span></div></div>'
      + '<div class="afk-be-btns"><button type="button" class="afk-be-btn" data-act="ok">關閉</button></div>';
    card.querySelector('[data-act="ok"]').addEventListener('click', close);
  }

  function open(uid0, opt) {
    if (!on()) return false;
    if (busy()) { try { logSys('<span class="text-amber-300">離線補跑中，請等補跑結束再強化。</span>'); } catch (e) {} return false; }
    var g = groupOf(uid0);
    if (!g) return false;
    try { if (typeof closeModal === 'function') closeModal(); } catch (e) {}
    CUR = { uid: g.item.uid, view: 'setup', opt: Object.assign({ n: g.count, bless: false, mode: 'one', target: Math.max(g.safe, g.en + 1) }, opt || {}) };
    // 玩家 11-11 15:29：手機版關物品視窗時，介面會在下一刻收掉它的「返回」層，連帶把剛開的批次強化視窗一起關掉 → 等它收完再開
    var cur0 = CUR;
    setTimeout(function () { if (CUR !== cur0) return; show(); renderSetup(); }, 30);
    return true;
  }

  window.AFK_BATCHENH = {
    group: function (u) { var g = groupOf(u); return g ? { key: g.key, count: g.count, en: g.en, safe: g.safe, cap: g.cap, uids: g.entries.map(function (e) { return e.uid; }) } : null; },
    plan: function (u, opt) { var g = groupOf(u); return g ? plan(g, opt) : null; },
    run: run,     // 不開 UI 直接跑：run(uid, {n, bless, mode:'one'|'target', target}) → 結果物件
    open: open,
    close: close
  };

  // ── 入口：物品視窗加按鈕 ─────────────────────────────────────
  function init() {
    var missing = ['openModal', 'doEnhance', 'getItemFullName', 'enhanceCap', 'invMergeBack', 'logSys', 'saveGame', 'calcStats', 'renderTabs', 'closeModal', 'uid']
      .filter(function (n) { return typeof window[n] !== 'function'; });
    if (missing.length) {
      console.warn('[AFK-batchenh] 缺少核心函式（' + missing.join(',') + '），同款批次強化停用。');
      return;
    }
    var orig = window.openModal;
    window.openModal = function (item, isEq, slot) {
      var r = orig.apply(this, arguments);
      try {
        if (!on() || isEq || !item || busy()) return r;
        var g = groupOf(item.uid);
        if (!g || g.count < 2 || g.en >= g.cap) return r;
        var act = document.getElementById('modal-actions');
        if (!act) return r;
        injectCss();
        var html = '<button class="col-span-2 w-full btn afk-be-open py-3 text-lg font-bold mt-2" onclick="AFK_BATCHENH.open(\'' + g.item.uid + '\')">同款批次強化（' + g.count + ' 件）</button>';
        var enhBtn = act.querySelector('button[onclick^="showEnhanceOptions"]');   // 緊貼核心「強化」鈕下方；找不到就放最後
        if (enhBtn) enhBtn.insertAdjacentHTML('afterend', html);
        else act.insertAdjacentHTML('beforeend', html);
      } catch (e) {}
      return r;
    };
    console.log('[AFK-batchenh] hooks OK — 同款批次強化就緒。');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-batchenh.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-cursebatch.js */
/* ============================================================================
 * afk-cursebatch.js — 詛咒卷軸（紅武／紅防）一鍵弱化 ＋ 補回滿強化裝備的入口
 *
 * 解兩件事：
 *  1)「一張一張點」：核心 executeCurseDeEnhance（js/10）一次降 1 階、100% 成功、
 *     最低 -1，而且每點一張都跑 calcStats+renderTabs+saveGame+closeModal。
 *     本外掛給一個「目標強化值」下拉，一次降到定位。
 *  2)「點滿的不能用」：物品視窗那顆「強化」鈕的顯示條件含 !isMaxEnhanced(item)
 *     （js/10 openModal），裝備一到強化上限整顆鈕就消失——而詛咒卷軸的入口在那顆
 *     鈕底下，於是 +15 的裝備完全沒地方用詛咒卷軸。本外掛把弱化入口直接掛在物品
 *     視窗上，不看 isMaxEnhanced，滿強化也點得到。
 *
 * 🔑 作法：規則不重寫。把 executeCurseDeEnhance 的副作用（logSys / calcStats /
 *   renderTabs / saveGame / closeModal）暫時換成空函式，在迴圈裡反覆呼叫核心函式。
 *   -1 下限、卷軸扣除都沿用核心那一份；「這一輪卷軸沒被扣掉」＝核心擋下了，
 *   把它自己吐的訊息當停止原因。
 *
 * ⚠️ 背包裡數量>1 的裝備要「先自己拆一件出來」再進迴圈：核心每次呼叫都會拆一件，
 *   若一直拿原始 uid 重複呼叫，會變成拆出 N 件各 -1，而不是一件 -N。
 *
 * 掛接：在 index.html 的 </body> 前 <script src="afk-cursebatch.js">。
 * ========================================================================== */
(function () {
  'use strict';

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'cursebatch', name: '一鍵弱化（詛咒卷軸）', group: '遊戲玩法', def: true,
      desc: '詛咒卷軸可一次降到指定強化值；已強化到上限的裝備也點得到'
    });
  }
  function on() { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled('cursebatch'); }

  var MUTE = ['logSys', 'calcStats', 'renderTabs', 'saveGame', 'closeModal'];
  var MIN_EN = -1;   // 核心 executeCurseDeEnhance 的下限（沿用；此處只用於畫下拉選項）

  function plain(html) { return String(html == null ? '' : html).replace(/<[^>]*>/g, '').trim(); }
  function scrollIdOf(d) { return d.type === 'wpn' ? 'scroll_weapon_c' : (d.type === 'arm' ? 'scroll_armor_c' : ''); }
  function scrollCnt(id) { var it = player.inv.find(function (i) { return i.id === id; }); return it ? (it.cnt || 0) : 0; }
  function findItem(uid, isEq) {
    return isEq ? Object.values(player.eq).find(function (e) { return e && e.uid === uid; })
                : player.inv.find(function (i) { return i.uid === uid; });
  }
  // 這件裝備可不可以用詛咒卷軸（箭矢／無法強化／遺物排除；已在 -1 就沒得降）
  function eligible(item, d) {
    if (!d || !item) return false;
    if (d.type !== 'wpn' && d.type !== 'arm') return false;
    if (d.isArrow || d.noEnhance || isRelic(d)) return false;
    return (Number(item.en) || 0) > MIN_EN;
  }

  function panelHTML(item, d, goal) {
    var en = Number(item.en) || 0;
    var sid = scrollIdOf(d), have = scrollCnt(sid), need = en - goal;
    var opts = '';
    for (var t = en - 1; t >= MIN_EN; t--) opts += '<option value="' + t + '"' + (t === goal ? ' selected' : '') + '>' + t + '</option>';
    var enough = have >= need;
    var stopAt = enough ? goal : en - have;
    return '<select id="afk-cb-goal" onchange="AFK_CURSEBATCH.reopen(Number(this.value))"'
      + ' class="col-span-2 w-full bg-slate-800 border border-slate-600 text-slate-200 font-bold rounded px-2 py-2 mb-1">' + opts + '</select>'
      + '<div class="col-span-2 text-sm ' + (enough ? 'text-slate-400' : 'text-red-300') + ' mb-1">需要 ' + need + ' 張 · 持有 ' + have + ' 張'
      + (enough ? '' : ' → 卷軸不足，會停在 ' + stopAt) + '</div>'
      + '<button class="col-span-2 w-full btn border-red-800 bg-red-950 hover:bg-red-900 py-3 text-base font-bold c-cursed shadow"'
      + (have > 0 ? ' onclick="AFK_CURSEBATCH.run()"' : ' disabled') + '>'
      + (have > 0 ? '一鍵降到 ' + stopAt + '（消耗 ' + Math.min(need, have) + ' 張）' : '沒有詛咒卷軸') + '</button>';
  }

  var CUR = null;   // 目前面板鎖定的 {uid,isEq,goal}

  // 批次本體：反覆呼叫核心 executeCurseDeEnhance，副作用先靜音，跑完統一收尾
  function doRun(startUid, isEq, goal) {
    var item = findItem(startUid, isEq);
    if (!item) return;
    var d = DB.items[item.id], sid = scrollIdOf(d);
    var fn0 = getItemFullName(item);

    // 背包堆疊：自己先拆一件出來（核心每次呼叫都會拆，重複呼叫原始 uid 會拆出 N 件各 -1）
    if (!isEq && (item.cnt || 1) > 1) {
      item.cnt -= 1;
      var single = Object.assign({}, item, { cnt: 1, uid: uid() });
      player.inv.push(single);
      item = single;
    }
    var tid = item.uid, used = 0, stop = '', msgs = [];
    var saved = {};
    MUTE.forEach(function (k) { saved[k] = window[k]; });
    window.logSys = function (m) { msgs.push(m); };
    window.calcStats = window.renderTabs = window.saveGame = window.closeModal = function () {};
    try {
      while (true) {
        var t = findItem(tid, isEq);
        if (!t || (Number(t.en) || 0) <= goal) break;
        var c0 = scrollCnt(sid);
        if (c0 <= 0) { stop = '詛咒卷軸用完了。'; break; }
        msgs.length = 0;
        executeCurseDeEnhance(tid, isEq, sid);
        var c1 = scrollCnt(sid);
        if (c1 >= c0) { stop = plain(msgs[msgs.length - 1]) || '被擋下了。'; break; }
        used += c0 - c1;
      }
    } finally {
      MUTE.forEach(function (k) { window[k] = saved[k]; });
    }

    calcStats(); renderTabs(true); saveGame();
    var itN = findItem(tid, isEq);
    var enN = itN ? (Number(itN.en) || 0) : goal;
    logSys('<span class="c-legend font-bold">🔌 一鍵弱化：</span>消耗 ' + used + ' 張 <span class="c-cursed">'
      + DB.items[sid].n + '</span>，' + fn0 + ' ⇒ <span class="text-red-300 font-bold">' + (enN < 0 ? enN : '+' + enN) + ' ' + d.n + '</span>。'
      + (stop ? '<span class="text-amber-300"> 中止：' + stop + '</span>' : ''));

    if (itN && typeof openModal === 'function') {
      var slot = isEq ? Object.keys(player.eq).find(function (k) { return player.eq[k] === itN; }) : undefined;
      openModal(itN, isEq, slot);
    } else if (typeof closeModal === 'function') closeModal();
  }

  window.AFK_CURSEBATCH = {
    // 把物品視窗換成弱化面板（沿用原版「強化 → 選卷軸」那種換頁式）
    open: function (uid, isEq, goal) {
      if (!on()) return;
      var item = findItem(uid, isEq);
      if (!item) return;
      var d = DB.items[item.id];
      if (!eligible(item, d)) return;
      var en = Number(item.en) || 0;
      if (goal == null || goal >= en || goal < MIN_EN) goal = MIN_EN;
      CUR = { uid: uid, isEq: isEq, goal: goal };

      var nm = document.getElementById('modal-item-name');
      nm.innerHTML = '弱化 ' + getItemFullName(item);
      nm.className = 'text-xl font-bold mb-3 border-b border-slate-600 pb-3 c-cursed';
      document.getElementById('modal-item-desc').innerHTML =
        '使用「' + DB.items[scrollIdOf(d)].n + '」降低強化值：<b>100% 成功、不會爆裝</b>，最低到 ' + MIN_EN + '。<br>目標強化值：';
      document.getElementById('modal-actions').innerHTML = panelHTML(item, d, goal)
        + '<button class="col-span-2 w-full btn py-3 bg-slate-700 text-lg font-bold mt-2" onclick="returnToItemModal(\'' + uid + '\', ' + isEq + ')">返回</button>';
    },
    reopen: function (goal) { if (CUR) window.AFK_CURSEBATCH.open(CUR.uid, CUR.isEq, goal); },
    run: function () {
      if (!on() || !CUR) return;
      var item = findItem(CUR.uid, CUR.isEq);
      if (!item) return;
      var d = DB.items[item.id], sid = scrollIdOf(d);
      var el = document.getElementById('afk-cb-goal');
      var goal = el ? Number(el.value) : CUR.goal;
      var en = Number(item.en) || 0, have = scrollCnt(sid);
      if (have < 1) { logSys('<span class="text-red-400">缺少 ' + DB.items[sid].n + '。</span>'); return; }
      var willUse = Math.min(en - goal, have), stopAt = en - willUse;
      var msg = '對 ' + plain(getItemFullName(item)) + ' 使用 ' + DB.items[sid].n + '。\n'   // AFK_UI.confirm 會做 HTML 逃脫，名稱要先去標籤
        + '消耗 ' + willUse + ' 張（持有 ' + have + ' 張），強化值 ' + (en < 0 ? en : '+' + en) + ' ⇒ ' + stopAt + '。\n弱化不可逆，卷軸不會退還。';
      var go = function () { doRun(CUR.uid, CUR.isEq, goal); };
      if (window.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '一鍵弱化', message: msg, okText: '開始', danger: true, onOk: go });
      else if (confirm(msg)) go();
    }
  };

  function init() {
    var missing = ['openModal', 'executeCurseDeEnhance', 'returnToItemModal', 'getItemFullName', 'isRelic', 'logSys', 'saveGame', 'calcStats', 'renderTabs', 'closeModal']
      .filter(function (n) { return typeof window[n] !== 'function'; });
    if (missing.length) {
      console.warn('[AFK-cursebatch] 缺少核心函式（' + missing.join(',') + '），一鍵弱化停用。');
      return;
    }
    var orig = window.openModal;
    window.openModal = function (item, isEq, slot) {
      var r = orig.apply(this, arguments);
      try {
        if (!on() || !item) return r;
        var d = DB.items[item.id];
        if (!eligible(item, d)) return r;
        var sid = scrollIdOf(d), have = scrollCnt(sid);
        if (have < 1) return r;   // 沒有詛咒卷軸就不佔位（同原版「有卷軸才列」的作風）
        var act = document.getElementById('modal-actions');
        if (!act) return r;
        act.insertAdjacentHTML('beforeend',
          '<button class="col-span-2 w-full btn border-red-800 bg-red-950 hover:bg-red-900 c-cursed py-3 text-lg font-bold mt-2"'
          + ' onclick="AFK_CURSEBATCH.open(\'' + item.uid + '\', ' + !!isEq + ')">🔻 弱化（詛咒卷軸 ×' + have + '）</button>');
      } catch (e) {}
      return r;
    };
    console.log('[AFK-cursebatch] hooks OK — 詛咒卷軸一鍵弱化就緒。');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-cursebatch.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-sellguard.js */
/* ==========================================================================
 * afk-sellguard.js — 防手滑把裝備賣掉(兩道防線,各自可關)
 *
 * 解決什麼(玩家回報·已重現):手機上「點兩下裝備」東西會憑空消失。
 *   核心 js/10 背包列:點一下 → 230ms 後開物品視窗;點兩下(瀏覽器要判定成 dblclick,
 *   約 300ms 內且手指沒移動)→ 直接裝備。兩下慢一點或手指動一下就不算雙擊 →
 *   第一下先把視窗打開,**第二下落在視窗上**;而視窗裡「裝備」正下方就是
 *   「販賣／全部賣出」,兩顆都沒有二次確認 → 當場賣掉。
 *   實測(Pixel 7 版面·兩下間隔 350ms):背包第 7 列的高度剛好壓在販賣鈕上,
 *   日誌出現「賣出了 1 個 保護者斗篷,獲得 25500 金幣」。
 *   中不中要看那一列剛好落在哪個高度 → 一整套只掉一兩件,看起來像「偶爾會不見」。
 *   ⚠️ 本職不能穿的裝備最危險:雙擊沒有任何反應(視窗裡是灰掉的「無法裝備」),
 *      玩家會再多點幾下 → 撞上的機率最高。
 *
 * 兩道防線(獨立開關,不是父子——關掉任一道,另一道照樣有效):
 *   A. modalguard  物品視窗剛跳出來的 450ms 內,落在視窗內的點擊一律吞掉。
 *      治的是上面那條路:第二下再快也是在視窗開啟之後才到。零文字、零摩擦。
 *   B. sellconfirm 賣掉「留得住的裝備」(有強化值/詞綴/傳說/遺物)前先問一次。
 *      治的是「真的手滑點到販賣」——A 擋不到的那種。
 *
 * 為什麼不改核心:販賣鈕是 js/10 openModal 內的模板字串,一改下次同步就沒了。
 *   這裡只包 window.openModal(記時間戳)與 window.sellItem(問一句),不動核心。
 *
 * 優雅降級:缺 openModal / sellItem 就 console.warn 後安靜停用,不影響遊戲。
 * 掛接:排在 afk-cursebatch 之後(它也包 openModal;我們後包＝在最外層,拿得到最終狀態)。
 * ========================================================================== */
(function () {
    'use strict';

    // register 必須早於第一次 enabled():找不到登錄項時 enabled() 一律回 true(afk-toggles.js)
    if (window.AFK_TOGGLES) {
        AFK_TOGGLES.register({
            id: 'modalguard', name: '物品視窗防誤觸', group: '遊戲介面', def: true,
            desc: '物品視窗剛跳出來的瞬間不吃點擊；雙擊裝備沒被判定成雙擊時，第二下不會打在販賣上'
        });
        AFK_TOGGLES.register({
            id: 'sellconfirm', name: '賣掉好裝備前先問', group: '遊戲介面', def: true,
            desc: '有強化值、詞綴、傳說或遺物的裝備，按販賣會先跳一次確認'
        });
    }
    function on(id) { try { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled(id); } catch (e) { return true; } }

    var NEED = ['openModal', 'sellItem'];
    for (var i = 0; i < NEED.length; i++) {
        if (typeof window[NEED[i]] !== 'function') {
            try { console.warn('[AFK-sellguard] 缺核心函式 ' + NEED[i] + '，防誤觸停用。'); } catch (e) {}
            return;
        }
    }

    // ── A. 物品視窗剛開的瞬間不吃點擊 ──────────────────────────
    // 450ms 的來歷:單擊延遲 230ms(js/10)＋人看到視窗跳出來再按下去至少 300ms。
    //   取 450 才涵蓋得到「兩下間隔 500~700ms」這種最常見的失敗雙擊(第二下落在開窗後 ~270~470ms)。
    var GUARD_MS = 450;
    var _armUntil = 0;

    var _openModal = window.openModal;
    window.openModal = function () {
        var r = _openModal.apply(this, arguments);
        try {
            var m = document.getElementById('item-modal');
            if (m && !m.classList.contains('hidden')) _armUntil = Date.now() + GUARD_MS;
        } catch (e) {}
        return r;
    };

    // capture 階段攔:核心的鈕是 inline onclick(掛在鈕自己身上·bubble 階段),
    //   在 document 的 capture 階段 stopPropagation 就到不了它。
    document.addEventListener('click', function (ev) {
        if (!on('modalguard') || Date.now() >= _armUntil) return;
        var m = document.getElementById('item-modal');
        if (!m || m.classList.contains('hidden')) return;
        if (!ev.target || !m.contains(ev.target)) return;
        // 關閉鈕不擋：誤按關閉沒有損失，擋掉反而像按鈕失靈（介面測試與快速點擊都會踩到）
        try { var b = ev.target.closest && ev.target.closest('button'); if (b && /closeModal\(/.test(b.getAttribute('onclick') || '')) return; } catch (e) {}
        ev.preventDefault();
        ev.stopPropagation();
        if (ev.stopImmediatePropagation) ev.stopImmediatePropagation();
    }, true);

    // ── B. 賣掉「留得住的裝備」前先問一次 ───────────────────────
    // 判準對齊自動販賣規則的那幾道保護(js/10 _autoSellDecision):祝福/遠古/屬性/套裝/傳說/遺物,
    //   再加上「強化過的」。白板 +0 不問——那才是玩家真的在清背包的東西,每件都問等於天天被煩。
    function worthAsking(it) {
        var d = DB.items[it.id];
        if (!d) return false;
        if (d.legend) return true;
        try { if (typeof isRelic === 'function' && isRelic(d)) return true; } catch (e) {}
        return !!((it.en || 0) > 0 || it.anc || it.bless === true || it.attr || it.seteff);
    }
    // 核心的全名尾巴會帶整疊數量「(2)」,但這裡賣的可能只有 1 個 → 去掉,數量由前面的「N 個」講
    function plainName(it) {
        var n = '';
        try { if (typeof _autoSellPlainItemName === 'function') n = _autoSellPlainItemName(it); } catch (e) {}
        if (!n) { try { n = (DB.items[it.id] && DB.items[it.id].n) || it.id; } catch (e) { n = String(it.id); } }
        return String(n).replace(/\s*\(\d+\)\s*$/, '');
    }

    var _sellItem = window.sellItem;
    window.sellItem = function (uidv, count, unitPrice) {
        if (!on('sellconfirm') || typeof confirm !== 'function') return _sellItem.apply(this, arguments);
        var it = null;
        try { it = (player.inv || []).filter(function (x) { return x && x.uid === uidv; })[0]; } catch (e) {}
        if (!it || !worthAsking(it)) return _sellItem.apply(this, arguments);   // 找不到就放行,由核心自己判(它本來就會 return)
        var n = Math.min(Number(count) || 1, it.cnt || 1);
        var got = n * (Number(unitPrice) || 0);
        var unit = ' 金幣';
        try { var dd = DB.items[it.id]; if (dd && dd.relic && window.__afkRelicSell) { got = n * window.__afkRelicSell.price(it.id); unit = ' 龍之鑽石'; } } catch (e) {}   // 遺物改收龍鑽（afk-relicsell）
        var msg = '賣掉' + (n > 1 ? ' ' + n + ' 個' : '') + '「' + plainName(it) + '」換 ' + got.toLocaleString() + unit + '？賣掉就拿不回來。';
        if (!confirm(msg)) return;
        return _sellItem.apply(this, arguments);
    };

    try { console.log('[AFK-sellguard] hooks OK — 物品視窗防誤觸 + 賣掉好裝備前先問。'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-sellguard.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-battlebuffs.js */
/* ============================================================================
 * afk-battlebuffs.js — 手機戰鬥畫面下方鏡射一整條「狀態」欄（增益／異常／魔物追蹤）
 *
 * 上游把狀態欄（#dt-buffs：「狀態: 加速 / 保護罩 …」＋「異常: 中毒 …」）放在背包→能力分頁裡，
 * 手機一次只顯示一欄 → 打怪時看不到自己身上有什麼 buff、有沒有中毒，得切分頁去看。
 * 本外掛在戰鬥框正下方插一塊 #m-battle-buffs，把那條狀態欄「整條」鏡射過來（不是挑幾樣），
 * 內容包含 afk-trackinfo 補上去的那幾格（🔍 追蹤／龍裔／血盟 Buff／生效中套裝）——所以載入順序必須排在它後面。
 *
 * 作法：包核心 renderStatusEffects()（狀態欄本來就是它在寫），原函式跑完後把 innerHTML 複製一份。
 *   ・不另開 timer：狀態欄何時更新，鏡射就何時更新（上游每 tick 會呼叫一次）。
 *   ・內容字串沒變就不寫 DOM（每 tick 都會經過，避免無謂的 innerHTML 重排）。
 *   ・state.ff（離線補跑）期間直接不做事，比照原函式。
 *
 * 顯示時機一律自己判，不讀別的外掛掛的 class（那些可被玩家關掉）：
 *   ・手機 → 與核心手機版面同一條 media query；桌機永遠 display:none（那裡本來就看得到狀態欄）。
 *   ・平板缺口（我方手機殼在、上游手機 media query 不在）→ 自己算一次（tabletGap），不讀 afk-battlehud 的 class。
 *     這裡讀 body.m-mobile 是對的：手機殼被關掉＝畫面回三欄，狀態欄本來就看得到，這塊不該出現。
 *   ・在不在戰鬥 → 看 #battle-view 有沒有 .hidden（村莊/城鎮時整塊自動收起）。
 *   ・切到背包/隊伍欄時，這塊在 #col-center 裡會跟著整欄隱藏，不必特別處理。
 *
 * 掛接：在 index.html 的 </body> 前 <script src="afk-battlebuffs.js">；DOM 掛點 #m-battle-buffs。
 * ========================================================================== */
(function () {
  'use strict';
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('battlebuffs')) return;   // 🎚️ 外掛開關:關掉就沒有這塊(狀態欄仍在能力分頁裡)

  // 與 css/style.css 手機版面那條完全一致（afk-mapbar / afk-battlehud 也用同一條）
  var MOBILE_MQ = '(max-width: 768px), (max-height: 520px) and (pointer: coarse)';
  var host = null, lastHTML = '', mq = null;

  // 平板缺口:我方已套手機殼(單欄+底部導覽),但上游那條窄 media query 不成立 → CSS 不會生效,改用 body class 補
  function tabletGap() {
    try {
      if (!document.body.classList.contains('m-mobile')) return false;
      if (!mq) mq = matchMedia(MOBILE_MQ);
      return !mq.matches;
    } catch (e) { return false; }
  }

  function injectCSS() {
    if (document.getElementById('afk-battlebuffs-style')) return;
    var s = document.createElement('style');
    s.id = 'afk-battlebuffs-style';
    s.textContent = [
      /* 外觀無條件宣告(沒顯示時 display:none 看不到);max-height 讓 buff 一多時自己捲,不把戰鬥框擠掉 */
      '#m-battle-buffs{display:none;flex:0 0 auto;margin:2px 12px 8px;padding:8px 12px;max-height:22vh;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y pinch-zoom;overscroll-behavior:contain;background:#0f172a;border:1px solid #334155;border-radius:10px;color:#e2e8f0;font-size:13px;line-height:1.5;}',
      /* .on 由 JS 掛（＝現在在戰鬥畫面）；顯示條件:手機 media query，或平板缺口(body class 由本檔自己算) */
      '@media ' + MOBILE_MQ + '{',
      '#m-battle-buffs.on{display:block;}',
      '}',
      'body.afk-buffs-tab #m-battle-buffs.on{display:block;}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(s);
  }

  //  平板 body class 要在「遊戲迴圈還沒跑」時就正確(主選單/剛進遊戲),故 init 與視窗變動時也各套一次
  function applyTab() {
    var tab = tabletGap();
    if (document.body.classList.contains('afk-buffs-tab') !== tab) document.body.classList.toggle('afk-buffs-tab', tab);
  }

  function inBattle() {
    var bv = document.getElementById('battle-view');
    return !!(bv && !bv.classList.contains('hidden'));
  }

  function sync() {
    var src = (window.__afkBuffTextTarget || document.getElementById('dt-buffs'));
    if (!host || !src) return;
    var show = inBattle();
    applyTab();
    if (host.classList.contains('on') !== show) host.classList.toggle('on', show);
    if (!show) return;                       // 村莊/城鎮：收起來就不必再同步內容
    var html = src.innerHTML;
    if (html === lastHTML) return;           // 每 tick 都會經過 → 沒變就不動 DOM
    host.innerHTML = html;
    lastHTML = html;
  }

  function init() {
    var bv = document.getElementById('battle-view');
    if (!bv || !bv.parentNode || typeof window.renderStatusEffects !== 'function') {
      console.warn('[AFK-battlebuffs] 找不到 #battle-view 或 renderStatusEffects（上游可能改了結構），戰鬥狀態欄停用。');
      return;
    }
    injectCSS();
    host = document.createElement('div');
    host.id = 'm-battle-buffs';
    bv.parentNode.insertBefore(host, bv.nextSibling);   // 戰鬥框正下方
    applyTab();
    addEventListener('resize', applyTab);
    addEventListener('orientationchange', applyTab);

    var orig = window.renderStatusEffects;
    window.renderStatusEffects = function () {
      var r = orig.apply(this, arguments);
      if (typeof state !== 'undefined' && state.ff) return r;   // 離線補跑期間不動畫面
      try { sync(); } catch (e) {}
      return r;
    };
    console.log('[AFK-battlebuffs] hooks OK — 手機戰鬥畫面下方已鏡射狀態欄。');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-battlebuffs.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-skillbar.js */
/* ============================================================================
 * afk-skillbar.js — 手機戰鬥畫面下方的「主動技能」快捷列
 *
 * 上游把手動施放的技能（傳送術／能量感測／迷魅術／絕對屏障）只放在背包→技能分頁的技能書裡。
 * 手機一次只顯示一欄 → 想放絕對屏障或迷魅術得先切到技能分頁、翻到對的階、再點那一格，
 * 而這幾支正好都是「戰鬥中臨時要按」的技能，等切完分頁人早就死了（玩家回報）。
 * 本外掛在戰鬥框正下方插一列 #m-skillbar，把「已學會的手動技能」直接做成按鈕。
 *
 * 名單不寫死：掃 DB.skills 取 type==='manual' 且玩家已學會的，依 tier 排序 —— 上游日後新增
 *   手動技能會自動出現在這列，不必回來改這支。點下去就是核心的 manualCast(id)，
 *   MP／冷卻／沉默／屏障中不可行動……全部由核心自己判（我們不重刻條件，只把入口搬過來）。
 *
 * 按鈕只有圖示（與技能書同一張，認圖不認字），一排固定 5 格。畫面上唯一的字是冷卻剩幾秒
 *   （蓋在圖示上）；現在按不動（冷卻中／MP 不夠／屏障期間）就整顆調淡。技能名與說明走長按
 *   （data-tip-skill + .tip-host，由 afk-touchtip 借核心的資料框顯示；那支關掉也只是沒說明）。
 *
 * 顯示時機一律自己判，不讀別的外掛掛的 class（那些可被玩家關掉）：
 *   ・手機 → 與核心手機版面同一條 media query；桌機永遠 display:none（技能書本來就在旁邊）。
 *   ・平板缺口（我方手機殼在、上游手機 media query 不在）→ 自己算一次（tabletGap）。
 *   ・在不在戰鬥 → 看 #battle-view 有沒有 .hidden（村莊/城鎮時整列自動收起）。
 *   ・一支手動技能都還沒學 → 整列不出現（新角色不該多一條空框）。
 *
 * 位置：#battle-view 之後、#m-battle-buffs（afk-battlebuffs 的狀態欄）之前。找不到狀態欄
 *   （那支被玩家關掉）就直接接在戰鬥框後面 —— 位置需求是「戰鬥區下方」，不依賴那支存在。
 *
 * 更新：包核心 renderStatusEffects()（上游每 tick 呼叫一次），簽章沒變就不動 DOM；
 *   冷卻進簽章時已換算成「秒」，所以冷卻中最多每秒改一次畫面，不是每 100ms。
 *   按鈕本體只在「技能名單變了」時才重建 —— 免得手指按著的那顆被重繪掉、點擊失效。
 *
 * 掛接：在 index.html 的 </body> 前 <script src="afk-skillbar.js">；DOM 掛點 #m-skillbar。
 * ========================================================================== */
(function () {
  'use strict';

  // 先登錄再問開關：關掉時本檔提早 return，但面板仍列得出這一項（玩家才有辦法開回來）
  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'skillbar', name: '手機主動技能列', group: '遊戲介面', def: true,
      desc: '戰鬥框下方多一列已學會的手動技能按鈕（絕對屏障、迷魅術…），不用切到技能分頁'
    });
    if (!AFK_TOGGLES.enabled('skillbar')) return;
  }

  // 與 css/style.css 手機版面那條完全一致（afk-mapbar / afk-battlehud / afk-battlebuffs 也用同一條）
  var MOBILE_MQ = '(max-width: 768px), (max-height: 520px) and (pointer: coarse)';
  var TICKS_PER_SEC = 10;   // 核心 TICK_MS=100 → manualCd 是 tick 數，除以這個才是秒
  var COLS = 5;             // 一排幾格（格子寬度固定，不隨學會幾支技能而變）
  var ICON_MAX = 44;        // 圖示上限 px（技能圖檔原生 64px，放太大會糊）

  var host = null, mq = null, lastIds = '', lastSig = '';
  var btns = {};   // skId → { el, cd, mp }

  // 平板缺口：我方已套手機殼(單欄+底部導覽)，但上游那條窄 media query 不成立 → CSS 不會生效，改用 body class 補
  function tabletGap() {
    try {
      if (!document.body.classList.contains('m-mobile')) return false;
      if (!mq) mq = matchMedia(MOBILE_MQ);
      return !mq.matches;
    } catch (e) { return false; }
  }

  function injectCSS() {
    if (document.getElementById('afk-skillbar-style')) return;
    var s = document.createElement('style');
    s.id = 'afk-skillbar-style';
    s.textContent = [
      /* 外觀無條件宣告（沒顯示時 display:none 看不到）。固定 5 欄格線：技能再多也是一排 5 個、
         第 6 個換下一排，格子寬度不會因為學會幾支而變 —— 位置固定，手指才記得住。 */
      '#m-skillbar{display:none;grid-template-columns:repeat(' + COLS + ',1fr);gap:6px;flex:0 0 auto;margin:2px 12px 0;padding:6px;background:#0f172a;border:1px solid #334155;border-radius:10px;}',
      /* .on 由 JS 掛（＝現在在戰鬥畫面、且至少有一支手動技能）；顯示條件：手機 media query，或平板缺口 */
      '@media ' + MOBILE_MQ + '{',
      '#m-skillbar.on{display:grid;}',
      '}',
      'body.afk-skillbar-tab #m-skillbar.on{display:grid;}',
      '.mskb-btn{display:flex;align-items:center;justify-content:center;padding:4px;background:#1e293b;border:1px solid #475569;border-radius:8px;cursor:pointer;touch-action:manipulation;}',
      /* 🚨 現在按不動只調淡、不用 disabled 屬性:disabled 的元素不吃 touch/mouse 事件,
         長按看說明(afk-touchtip 走 touchstart 委派)會連帶失效——而冷卻中正是最想看說明的時候。
         按下去由核心 manualCast 自己擋並寫日誌(「技能冷卻中。」/「MP 不足。」),條件不重刻一份。 */
      '.mskb-btn.is-off{opacity:.45;}',
      /* 圖檔原生 64px：封頂在 ICON_MAX 免得放大糊掉，窄機才靠 width:100% 縮小 */
      '.mskb-ico{position:relative;display:block;width:100%;max-width:' + ICON_MAX + 'px;aspect-ratio:1;}',
      '.mskb-ico img{width:100%;height:100%;object-fit:contain;display:block;filter:drop-shadow(0 1px 2px #000);}',
      '.mskb-cd{position:absolute;inset:0;display:none;align-items:center;justify-content:center;border-radius:5px;background:rgba(2,6,23,.74);color:#fca5a5;font-size:15px;font-weight:700;font-family:inherit;}',
      '.mskb-btn.is-cd .mskb-cd{display:flex;}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(s);
  }

  function applyTab() {
    var tab = tabletGap();
    if (document.body.classList.contains('afk-skillbar-tab') !== tab) document.body.classList.toggle('afk-skillbar-tab', tab);
  }

  function inBattle() {
    var bv = document.getElementById('battle-view');
    return !!(bv && !bv.classList.contains('hidden'));
  }

  /** 已學會的手動技能 id（依 tier 由小到大；上游新增 type:'manual' 會自動吃到） */
  function manualIds() {
    if (typeof DB === 'undefined' || !DB.skills) return [];
    if (typeof player === 'undefined' || !player || !player.skills) return [];
    var out = [];
    for (var id in DB.skills) {
      var sk = DB.skills[id];
      if (sk && sk.type === 'manual' && player.skills.indexOf(id) !== -1) out.push(id);
    }
    out.sort(function (a, b) { return (+DB.skills[a].tier || 0) - (+DB.skills[b].tier || 0); });
    return out;
  }

  /** 這支技能現在要花多少 MP（走核心的 getMpCost，含各種減免；算不出來就用基礎值） */
  function mpCost(sk) {
    try { return player.d && player.d.getMpCost ? player.d.getMpCost(sk.mp || 0, sk.tier) : (sk.mp || 0); }
    catch (e) { return sk.mp || 0; }
  }

  function rebuild(ids) {
    host.innerHTML = '';
    btns = {};
    ids.forEach(function (id) {
      var sk = DB.skills[id];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'mskb-btn tip-host';
      b.setAttribute('data-tip-skill', id);   // 長按看說明（afk-touchtip 借核心資料框；那支關掉也只是沒說明）
      b.setAttribute('aria-label', sk.n);
      b.onclick = function () { try { manualCast(id); } catch (e) {} };

      var ico = document.createElement('span');
      ico.className = 'mskb-ico';
      var img = document.createElement('img');
      img.src = (typeof getIconUrl === 'function') ? getIconUrl(sk, true) : '';
      img.alt = '';
      img.onerror = function () { this.style.display = 'none'; };
      var cd = document.createElement('span');
      cd.className = 'mskb-cd';
      ico.appendChild(img); ico.appendChild(cd);

      b.appendChild(ico);
      host.appendChild(b);
      btns[id] = { el: b, cd: cd };
    });
  }

  function sync() {
    if (!host) return;
    applyTab();
    var ids = inBattle() ? manualIds() : [];
    var show = ids.length > 0;
    if (host.classList.contains('on') !== show) host.classList.toggle('on', show);
    if (!show) return;

    var key = ids.join(',');
    if (key !== lastIds) { rebuild(ids); lastIds = key; lastSig = ''; }

    // 冷卻換算成「秒」才進簽章 → 冷卻中最多每秒重寫一次，不是每 100ms
    var barrier = false;
    try { barrier = typeof inAbsBarrier === 'function' && inAbsBarrier(); } catch (e) {}
    var sig = barrier ? 'B' : '-', st = [];
    ids.forEach(function (id) {
      var sk = DB.skills[id];
      var cdSec = Math.ceil(Math.max(0, (player.manualCd && player.manualCd[id]) || 0) / TICKS_PER_SEC);
      var cost = mpCost(sk);
      st.push({ id: id, cdSec: cdSec, cost: cost, noMp: player.mp < cost });
      sig += '|' + id + ':' + cdSec + ':' + cost + ':' + (player.mp < cost ? 1 : 0);
    });
    if (sig === lastSig) return;
    lastSig = sig;

    st.forEach(function (s) {
      var b = btns[s.id];
      if (!b) return;
      var off = barrier || s.cdSec > 0 || s.noMp;
      b.el.classList.toggle('is-cd', s.cdSec > 0);
      b.el.classList.toggle('is-off', off);
      b.el.setAttribute('aria-disabled', off ? 'true' : 'false');
      var cdTxt = s.cdSec > 0 ? String(s.cdSec) : '';
      if (b.cd.textContent !== cdTxt) b.cd.textContent = cdTxt;
    });
  }

  function init() {
    var bv = document.getElementById('battle-view');
    if (!bv || !bv.parentNode || typeof window.renderStatusEffects !== 'function' || typeof window.manualCast !== 'function') {
      console.warn('[AFK-skillbar] 找不到 #battle-view / renderStatusEffects / manualCast（上游可能改了結構），主動技能列停用。');
      return;
    }
    injectCSS();
    host = document.createElement('div');
    host.id = 'm-skillbar';
    // 戰鬥框正下方；狀態欄(afk-battlebuffs)在的話排在它上面，不在就直接接戰鬥框
    var buffs = document.getElementById('m-battle-buffs');
    bv.parentNode.insertBefore(host, (buffs && buffs.parentNode === bv.parentNode) ? buffs : bv.nextSibling);
    applyTab();
    addEventListener('resize', applyTab);
    addEventListener('orientationchange', applyTab);

    var orig = window.renderStatusEffects;
    window.renderStatusEffects = function () {
      var r = orig.apply(this, arguments);
      if (typeof state !== 'undefined' && state.ff) return r;   // 離線補跑期間不動畫面
      try { sync(); } catch (e) {}
      return r;
    };
    console.log('[AFK-skillbar] hooks OK — 手機戰鬥框下方已加上主動技能列。');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-skillbar.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-toast.js */
/* ============================================================================
 * afk-toast.js — 手機:點按鈕觸發的系統日誌訊息,同時用 toast 浮出提示
 *
 * 為什麼:手機版系統日誌是「可開關的浮動面板」,平常收起來。像倉庫「一鍵存入」這種
 *   按鈕的回饋(寫進 logSys)收進日誌就看不到了,使用者點下去毫無感覺。本外掛把
 *   「使用者點擊當下、同步寫進 logSys 的訊息」抓出來,用 toast 浮現一份。
 *
 * 怎麼避免洗頻(核心):只抓「click 事件同步派發期間」呼叫的 logSys。
 *   戰鬥/掛機是 tick(setInterval)在跑,掉落/金幣/升級那些洗版訊息不在任何 click 的
 *   同步窗內,自然不會被抓到 → 只有「真的點了按鈕」才會冒 toast。
 *   另一道防線:一次點擊若同步吐出大量 logSys(如載入存檔時把整段離線掛機掉落一次性
 *   寫進日誌),屬「批次洗版」非按鈕回饋 → 超過 FLOOD_CAP 就整批略過(不會冒幾百則)。
 *
 * 範圍:只在 body.m-mobile(手機版面,由 afk-mobile.js 依 matchMedia 切換)顯示;
 *   桌機系統日誌常駐可見,不需要 toast。
 *
 * 優雅降級:沒有 logSys 就 console.warn 後安靜停用,不影響遊戲。
 *
 * 掛接:在 index.html </body> 前加一行 <script src="afk-toast.js"></script>
 *   (純包 logSys + 自注 DOM,無「必須命中的原作者 DOM 掛點」,故不列入 smoke-hooks。)
 * ========================================================================== */
(function () {
  'use strict';
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('mobile')) return;   // 🎚️ 併入「手機版面」開關(toast 屬手機介面一部分)

  var TOAST_MS = 3500;          // 每則 toast 停留時間(毫秒)
  var MAX_TOASTS = 1;           // 畫面同時最多幾張,超過移除最舊(使用者要求只留一張)
  var MAX_LINES_PER_CLICK = 4;  // 單次點擊抓到多則(如某些一鍵操作)時最多顯示幾則
  var FLOOD_CAP = 6;            // 單次點擊產生超過這麼多則 logSys → 視為結算/批次洗版,整批不冒 toast

  function init() {
    if (typeof window.logSys !== 'function') {
      console.warn('[AFK-toast] 找不到 logSys,toast 停用。');
      return;
    }

    injectCSS();

    // toast 要浮在最上面(含蓋過官方版指引橫幅)。橫幅的 z-index 已是 int 上限、沒有更大的數字可壓過,
    // 故 toast 用同一個上限值 → 平手時由 DOM 順序決勝 → 這裡確保容器永遠排在 body 最後。
    // (橫幅被移除時 gameLoop 會重掛、屆時它會跑到後面;每次 toast 都重新確認位置就不會被它蓋回去。)
    var container = null;
    function ensureContainer() {
      if (!container) {
        container = document.createElement('div');
        container.id = 'm-toast-wrap';
      }
      if (container !== document.body.lastElementChild) document.body.appendChild(container);
      return container;
    }

    // click 派發是同步的:capture 階段先把旗標立起來(早於各 onclick),
    // onclick 同步呼叫的 logSys 會被收進 buf;本輪 task 跑完後用 setTimeout(0) flush。
    // 一次點擊若同步吐出大量 logSys(如載入存檔時的離線結算把整段掛機掉落一次性寫日誌),
    // 是「批次洗版」而非按鈕回饋 → 超過 FLOOD_CAP 就標記整批略過,不冒 toast。
    var inClick = false;
    var buf = [];
    var flooded = false;
    document.addEventListener('click', function () {
      inClick = true;
      buf = [];
      flooded = false;
      setTimeout(function () {
        var msgs = buf;
        var wasFlood = flooded;
        buf = [];
        inClick = false;
        flooded = false;
        if (wasFlood || !msgs.length) return;                        // 批次洗版整批略過
        if (!document.body.classList.contains('m-mobile')) return;   // 只手機顯示
        showToast(msgs);
      }, 0);
    }, true);

    // 包住 logSys:原行為照跑(訊息照樣進日誌);若在點擊同步窗內,順手收進 buf。
    // 補跑/結算期間(state.ff)的訊息不收(那是背景批次,不是使用者點按鈕的即時回饋)。
    var orig = window.logSys;
    window.logSys = function (msg) {
      var r = orig.apply(this, arguments);
      if (inClick && typeof msg === 'string' && !(window.state && window.state.ff)) {
        if (buf.length >= FLOOD_CAP) flooded = true;   // 超量 → 標記整批洗版,停止累積
        else buf.push(msg);
      }
      return r;
    };

    function showToast(msgs) {
      var wrap = ensureContainer();
      var card = document.createElement('div');
      card.className = 'm-toast';
      var shown = msgs.slice(-MAX_LINES_PER_CLICK);
      // logSys 訊息本身帶顏色 span,直接以 innerHTML 呈現保留配色(遊戲自家內容,可信)。
      card.innerHTML = shown.map(function (m) {
        return '<div class="m-toast-line">' + m + '</div>';
      }).join('');
      if (msgs.length > shown.length) {
        card.insertAdjacentHTML('afterbegin',
          '<div class="m-toast-more">…(共 ' + msgs.length + ' 則,顯示最後 ' + shown.length + ' 則)</div>');
      }
      wrap.appendChild(card);
      while (wrap.children.length > MAX_TOASTS) wrap.removeChild(wrap.firstChild);

      requestAnimationFrame(function () { card.classList.add('m-toast-in'); });

      var killed = false;
      function kill() {
        if (killed) return;
        killed = true;
        card.classList.remove('m-toast-in');
        card.addEventListener('transitionend', function () {
          if (card.parentNode) card.parentNode.removeChild(card);
        });
        setTimeout(function () { if (card.parentNode) card.parentNode.removeChild(card); }, 400);
      }
      // 2026-10-30 QA：toast 不吃點擊（原本點一下提早關，但它疊在視窗右上角的「關閉」上，第一下會被吃掉）
      setTimeout(kill, TOAST_MS);
    }

    function injectCSS() {
      var css = [
        /* 浮在畫面最頂端,刻意不讓開官方版指引橫幅——直接蓋在它上面(使用者要求),把遊戲畫面完整留給遊戲。
           z-index 用 int 上限與橫幅打平,再靠 DOM 順序壓過它(見 ensureContainer)。toast 是點擊回饋、3.5 秒自動消失。 */
        '#m-toast-wrap{position:fixed;left:50%;transform:translateX(-50%);top:14px;z-index:2147483647;display:flex;flex-direction:column;gap:8px;width:min(92vw,420px);pointer-events:none;}',
        '#m-toast-wrap .m-toast{pointer-events:none;background:rgba(15,23,42,.96);border:1px solid #334155;border-left:3px solid #38bdf8;border-radius:10px;padding:10px 14px;box-shadow:0 6px 20px rgba(0,0,0,.5);color:#e2e8f0;font-size:14px;line-height:1.5;word-break:break-word;opacity:0;transform:translateY(-10px);transition:opacity .22s ease,transform .22s ease;}',
        '#m-toast-wrap .m-toast.m-toast-in{opacity:1;transform:translateY(0);}',
        '#m-toast-wrap .m-toast-line + .m-toast-line{margin-top:4px;}',
        '#m-toast-wrap .m-toast-more{color:#94a3b8;font-size:12px;margin-bottom:4px;}'
      ].join('\n');
      var st = document.createElement('style');
      st.id = 'm-toast-style';
      st.textContent = css;
      document.head.appendChild(st);
    }

    console.log('[AFK-toast] hooks OK');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-toast.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-touchtip.js */
/* ============================================================================
 * afk-touchtip.js — 手機長按看資料(技能/商店/製作/收集冊/背包)
 *
 * 為什麼:核心的資料提示框(.game-tooltip)是純 hover 型——js/14 在 document 上委派
 *   mousemove,靠 e.target.closest('.tip-host') 決定要顯示誰。手機沒有 hover:
 *     - Android Chrome 手指放開後會補送一組假滑鼠事件 → 那框「碰巧」會跳一下;
 *     - iOS Safari 對 <button> 不補這組事件 → 技能格之類根本看不到任何資料。
 *   更糟的是有些格子的 click 是「會產生後果」的(技能格直接 manualCast 把技能放出去、
 *   快速強化/廢品勾選模式下點整列就勾選),玩家想看資料就得先付出代價。
 *
 * 行為:在 document 上做一次長按委派(capture 階段 touchstart),按住 .tip-host 約 400ms 後
 *   **不自建資料框**,而是直接朝該元素派一個合成的 mousemove,讓核心自己算內容、自己定位
 *   .game-tooltip。好處:技能/實例物品/收集冊/製作/商店五種內容格式全部自動吃到(內容產生器
 *   buildSkillTipHTML / buildItemTipHTML 關在 js/14 的 IIFE 裡,外掛本來就拿不到),而且畫面上
 *   永遠只有核心那一顆框,天生不會有雙框(Android 補送的假事件只是再更新同一顆)。
 *   收起=朝 document.body 派一次 mousemove(目標不是 tip-host → 核心自己 hideTip)。
 *
 * 🚨 長按觸發後要攔掉隨後那次 click/mousedown/mouseup:否則長按技能格會把技能放出去、
 *   長按勾選列會誤勾;而核心的 `document mousedown → hideTip` 會在手指放開的瞬間
 *   把剛顯示的框收掉(Android 補送事件順序 mousemove→mousedown→…)。攔截用時戳窗,
 *   逾時自動失效,一般短點擊完全不受影響。
 *
 * 不含倉庫:#wh-inv-list / #wh-store-list 由 afk-warehouse.js 自己那套長按處理(它自建
 *   資料框、有自己的 click guard,已上線驗過)。兩套同時作用在同一格會互踩(它顯示自製框時
 *   會加 body.afk-wh-lp 把核心 .game-tooltip 用 !important 蓋掉),故本檔明確排除那兩個容器。
 *
 * 🏷️ 第二條路:原生 title 屬性(2026-08-02 加)
 *   遊戲有一批說明不是走 .tip-host,而是直接寫在元素的 `title=`——瀏覽器只在**滑鼠停留**時
 *   顯示,手機完全看不到。最有感的是威頓村「漢」的**精通選擇**:四個「道」的說明全在 title 裡,
 *   手機玩家等於是在沒有說明的情況下做一個要花錢才能改的決定(玩家回報)。
 *   這條沒有核心框可借(核心只會畫 .tip-host 那種),所以自己畫一個小框,內容就是 title 純文字。
 *   兩條路互斥:先找 .tip-host,沒有才找 title,畫面上永遠只有一個框。
 *
 * 🚫 點一下不閃框(2026-10-31):手指點一下時瀏覽器補送的假 mousemove 會讓核心資料框閃一下(快速廢品勾選時很礙事),
 *   放開手指 800ms 內的真 mousemove 一律攔下;長按看資料不受影響。
 *
 * 優雅降級:非觸控裝置直接不啟用;長按後核心沒把框叫出來就什麼都不做(也不攔 click),
 *   任何一步失敗都不影響遊戲原本操作。
 * ========================================================================== */
(function () {
    'use strict';

    // 🚫 點一下不閃資料框（玩家 2026-10-31 15:30：手機快速廢品勾選時，點一下就跳出物品說明，礙事又多餘——點物品本來就會開完整說明）。
    //    原因：手指點一下，瀏覽器會補送一個「真的」mousemove → 核心的懸停資訊框以為滑鼠移上去而顯示。
    //    放開手指後 800ms 內的真 mousemove 一律攔下（不管「手機長按看資料」開不開都生效，只在觸控裝置）；
    //    長按看資料是本檔自己派的合成事件（isTrusted=false），不受影響。
    (function () {
        var touchDev = false;
        try { touchDev = ('ontouchstart' in window) || (window.matchMedia && window.matchMedia('(pointer:coarse)').matches); } catch (e) {}
        if (!touchDev) return;
        var tapEndAt = 0, TAP_MOUSE_MS = 800;
        document.addEventListener('touchend', function () { tapEndAt = Date.now(); }, { passive: true, capture: true });
        window.addEventListener('mousemove', function (e) {
            if (!e.isTrusted || !tapEndAt) return;
            if (Date.now() - tapEndAt > TAP_MOUSE_MS) { tapEndAt = 0; return; }
            if (e.stopImmediatePropagation) e.stopImmediatePropagation();
            e.stopPropagation();
        }, true);
    })();

    // 先登錄再問開關:關掉時本檔提早 return,但面板仍列得出這一項(玩家才有辦法開回來)
    if (window.AFK_TOGGLES) {
        AFK_TOGGLES.register({
            id: 'touchtip', name: '手機長按看資料', group: '遊戲介面', def: true,
            desc: '手機長按技能、商品、背包物品就能看說明（僅手機）'
        });
        if (!AFK_TOGGLES.enabled('touchtip')) return;
    }

    var LP_MS = 400;              // 長按判定時間
    var LP_MOVE_TOL = 10;         // 位移超過此值視為捲動,取消長按
    var LP_GUARD_MS = 900;        // 長按觸發後在此時間內攔掉滑鼠事件(擋誤觸 + 擋核心 mousedown 把框收掉)
    var HOST_SEL = '.tip-host';
    var EXCLUDE_SEL = '#wh-inv-list,#wh-store-list';   // 倉庫兩清單由 afk-warehouse.js 自理(見檔頭)
    var TIP_SEL = '.game-tooltip';

    var isTouch = (function () {
        try {
            return ('ontouchstart' in window)
                || (window.matchMedia && window.matchMedia('(pointer:coarse)').matches);
        } catch (e) { return false; }
    })();
    if (!isTouch) return;   // 桌機本來就有 hover,不需要也不該掛

    if (typeof window.MouseEvent !== 'function') {
        console.warn('[AFK-touchtip] 環境不支援合成 MouseEvent,長按看資料已停用。');
        return;
    }

    var timer = null, sx = 0, sy = 0, guardUntil = 0, pressEl = null;

    function clearTimer() { if (timer) { clearTimeout(timer); timer = null; } pressEl = null; }

    function fireMouseMove(target, x, y) {
        try {
            target.dispatchEvent(new MouseEvent('mousemove', {
                bubbles: true, cancelable: true, view: window, clientX: x, clientY: y
            }));
        } catch (e) {}
    }

    // 「我們叫出過框」的旗標:捲動/觸控事件量很大,不能每次都去查 DOM。
    //   沒叫過就一定不用收(核心自己 hover 叫出來的由核心自己收),直接早退。
    var shown = false;
    var _tipEl = null;
    function tipVisible() {
        try {
            if (!_tipEl || !_tipEl.isConnected) _tipEl = document.querySelector(TIP_SEL);
            var el = _tipEl;
            return !!(el && el.style.display !== 'none' && el.offsetWidth > 0);
        } catch (e) { return false; }
    }

    function hideTip() {
        shown = false;
        if (!document.body) return;
        fireMouseMove(document.body, 0, 0);   // 目標不是 tip-host → 核心委派自己收框
    }

    function show(host, x, y) {
        timer = null;
        fireMouseMove(host, x, y);
        // 核心沒把框叫出來(資料查不到/條件不符)就當作沒發生:不攔 click,讓該格原本的操作照常
        if (tipVisible()) { shown = true; guardUntil = Date.now() + LP_GUARD_MS; }
    }

    // ── 原生 title 的那條路(見檔頭「第二條路」)──────────────────────────
    var titleBox = null;
    function ensureTitleBox() {
        if (titleBox && titleBox.isConnected) return titleBox;
        titleBox = document.createElement('div');
        titleBox.id = 'afk-tt-title';
        // 外觀比照核心 .game-tooltip(css/style.css),讓兩條路長得一樣
        titleBox.style.cssText = 'position:fixed;z-index:100500;max-width:min(280px,86vw);display:none;pointer-events:none;'
            + 'background:#26252d;color:#e5e1dc;border:1px solid #8d6846;border-radius:8px;padding:10px 12px;'
            + 'font-size:13px;line-height:1.5;box-shadow:0 12px 30px rgba(0,0,0,.78),inset 0 0 0 1px #141318;';
        document.body.appendChild(titleBox);
        return titleBox;
    }
    // 頂端不可壓到非官方橫幅(它 z-index 是 int 上限,壓不過;貼上去只會被蓋住看不到)
    function topLimit() {
        try {
            var bar = document.getElementById('_orig_pbar');
            if (bar) { var r = bar.getBoundingClientRect(); if (r.height > 0) return r.bottom + 4; }
        } catch (e) {}
        return 4;
    }
    function showTitle(el, text, x, y) {
        timer = null;
        var box = ensureTitleBox();
        box.textContent = text;
        box.style.display = 'block';
        var w = box.offsetWidth, h = box.offsetHeight;
        var left = Math.max(4, Math.min(x - w / 2, window.innerWidth - w - 4));
        var top = y + 18;                                    // 預設放手指下方
        if (top + h > window.innerHeight - 4) top = y - h - 18;   // 下方放不下就翻到上方
        box.style.left = left + 'px';
        box.style.top = Math.max(topLimit(), top) + 'px';
        titleShown = true;
        guardUntil = Date.now() + LP_GUARD_MS;
    }
    var titleShown = false;
    function hideTitle() {
        titleShown = false;
        if (titleBox) titleBox.style.display = 'none';
    }

    function injectCSS() {
        if (document.getElementById('afk-touchtip-style')) return;
        var s = document.createElement('style');
        s.id = 'afk-touchtip-style';
        // iOS Safari 長按會跳原生「拷貝/查詢」callout 蓋住資料框,並把圖示/文字選起來
        //   帶 title 的元素同理(那條路也是長按才看得到);只擋 callout 與圖片拖曳,不動一般文字的選取。
        //   ⚠️ 一定要連 `[title] img` 一起擋:狀態圖示是 `<div title><img></div>`,長按時跳出來的
        //     「下載圖片/拷貝圖片」選單是**圖片**發出來的,只擋外層那個 div 沒有用(玩家回報)。
        s.textContent = HOST_SEL + '{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;}'
            + '[title]{-webkit-touch-callout:none;}'
            + '[title] img{-webkit-touch-callout:none;-webkit-user-drag:none;user-select:none;}';
        (document.head || document.documentElement).appendChild(s);
    }

    document.addEventListener('touchstart', function (e) {
        clearTimer();
        // 新的一次觸控開始 → 上一次長按的攔截窗結束。要攔的假滑鼠事件是長按放開後「馬上」補送的,
        //   中間不會夾新的 touchstart;不清掉的話長按看完資料後 0.9 秒內想點別的鈕會被整個吃掉。
        guardUntil = 0;
        if (shown && tipVisible()) hideTip();   // 再按一下畫面任一處就收起(只收我們自己叫出來的)
        if (titleShown) hideTitle();
        var t = e.touches && e.touches[0];
        if (!t) return;
        if (!e.target || !e.target.closest) return;
        sx = t.clientX; sy = t.clientY;
        var host = e.target.closest(HOST_SEL);
        if (host && !host.closest(EXCLUDE_SEL)) {
            pressEl = host;
            timer = setTimeout(function () { show(host, sx, sy); }, LP_MS);
            return;
        }
        // 沒有 .tip-host → 找原生 title(精通四個「道」的說明就在這裡)
        var tEl = e.target.closest('[title]');
        if (!tEl || tEl.closest(EXCLUDE_SEL)) return;
        var txt = (tEl.getAttribute('title') || '').trim();
        if (!txt) return;
        pressEl = tEl;
        timer = setTimeout(function () { showTitle(tEl, txt, sx, sy); }, LP_MS);
    }, { passive: true, capture: true });   // 不 preventDefault → 標 passive,不拖累捲動

    document.addEventListener('touchmove', function (e) {
        if (!timer) return;
        var t = e.touches && e.touches[0];
        if (!t) return;
        if (Math.abs(t.clientX - sx) > LP_MOVE_TOL || Math.abs(t.clientY - sy) > LP_MOVE_TOL) clearTimer();
    }, { passive: true, capture: true });

    document.addEventListener('touchend', clearTimer, { passive: true, capture: true });
    document.addEventListener('touchcancel', clearTimer, { passive: true, capture: true });
    // 捲動時收掉「已經顯示的」框(內容在框底下跑掉了);scroll 不冒泡,要用 capture 才收得到。
    // ⚠ 捲動事件量很大:先看便宜的旗標,沒叫出過框就什麼都不做,不要每次都查 DOM。
    // 🚨 **不可無條件取消「還在按著的長按」**:戰鬥中系統日誌每寫一行就自動捲到底(#sys-log 會發
    //    scroll 事件),那不是玩家在捲 —— 無條件清掉會讓長按看說明在戰鬥中隨機失敗(玩家回報
    //    「有時候按了沒反應」)。手指真的移動有 touchmove 會擋,這裡只在「捲的那個容器就包著
    //    你按住的東西」時才取消(＝手指底下的東西真的位移了)。
    document.addEventListener('scroll', function (e) {
        if (timer && pressEl && e.target && e.target.contains && e.target.contains(pressEl)) clearTimer();
        if (shown && tipVisible()) hideTip();
        if (titleShown) hideTitle();
    }, { passive: true, capture: true });

    // 🚨 長按已顯示資料 → 攔掉隨後那組滑鼠事件(見檔頭)。capture 階段掛在 document,
    //    才擋得住格子上 inline 的 onclick(事件根本到不了目標)。
    function guard(e) {
        if (!guardUntil) return;
        if (Date.now() > guardUntil) { guardUntil = 0; return; }
        if (e.type === 'click') guardUntil = 0;   // 一次點擊只擋一次,之後恢復正常
        e.preventDefault();
        e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    }
    document.addEventListener('mousedown', guard, true);
    document.addEventListener('mouseup', guard, true);
    document.addEventListener('click', guard, true);

    // 🚨 長按我們接手的元素時,擋掉瀏覽器自己的長按選單(Android Chrome 的「下載圖片/拷貝圖片」、
    //    iOS 的分享選單)。CSS 的 -webkit-touch-callout 只有 iOS 吃,Android 一定要攔 contextmenu。
    //    只攔「我們真的會顯示說明」的那些元素,其餘(例如想長按複製文字)完全不動。
    //    本檔在非觸控裝置已提早 return,所以桌機的右鍵選單不受影響。
    document.addEventListener('contextmenu', function (e) {
        if (!e.target || !e.target.closest) return;
        if (e.target.closest(HOST_SEL + ',[title]')) e.preventDefault();
    }, true);

    injectCSS();
    console.log('[AFK-touchtip] hooks OK — 長按 .tip-host 顯示原版資料框、長按帶 title 的元素顯示其說明(倉庫清單除外,由 afk-warehouse 自理)。');
})();

}catch(e){try{console.error("[pack] afk-touchtip.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-notip.js */
/* ============================================================================
 * afk-notip.js — 關閉物品懸停資訊框（給嫌 hover 資訊框擋路的玩家;預設不啟用）
 *
 * 核心(js/14)在 document 的 mousemove 對 .tip-host 顯示單一 .game-tooltip:
 * 滑鼠掃過武器/防具/道具就彈出大張資訊框,有玩家嫌擋路。本外掛開啟後把
 * 「物品類」的懸停資訊框藏掉;技能說明(_id 前綴 SK:)照常顯示——擋路抱怨
 * 針對的是物品框,技能頁沒有別的地方能看技能能力。
 *
 * 作法:自己在 document 掛一支 mousemove(載入順序在核心之後→同一事件裡core
 * 先顯示、本檔後藏,同幀內完成不閃爍),依 tooltip 元素的 _id 前綴判斷內容類型。
 * 只在「滑鼠環境」(hover:hover + pointer:fine)動作:手機的長按看資料
 * (afk-touchtip/afk-warehouse)走同一顆 tooltip,不能被誤殺。
 *
 * 掛接:在 index.html 的 </body> 前 <script src="afk-notip.js">。
 * ========================================================================== */
(function () {
  'use strict';

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'notip', name: '關閉物品懸停資訊框', group: '遊戲介面', def: false,
      desc: '滑鼠移到物品上不再彈出說明框（技能說明照常）'
    });
    if (!AFK_TOGGLES.enabled('notip')) return;
  } else {
    return;   // 沒有開關中樞就不啟用:本外掛是「預設關」的偏好,不能在讀不到設定時自作主張關掉資訊框
  }

  var mouseEnv = false;
  try { mouseEnv = window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (e) {}
  if (!mouseEnv) { console.log('[AFK-notip] 非滑鼠環境(觸控),不動任何資訊框。'); return; }

  document.addEventListener('mousemove', function () {
    var el = document.querySelector('.game-tooltip');
    if (!el || el.style.display === 'none') return;
    if (el._id && String(el._id).indexOf('SK:') === 0) return;   // 技能說明保留
    el.style.display = 'none';
  });

  console.log('[AFK-notip] hooks OK — 物品懸停資訊框已關閉(技能說明保留)。');
})();

}catch(e){try{console.error("[pack] afk-notip.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-dollcursor.js */
/* ============================================================================
 * afk-dollcursor.js — 關閉魔法娃娃的游標變更（融合版固定啟用）
 *
 * 上游行為:裝備 slot:doll 的魔法娃娃時,`applyDollCursor()`(js/02)會做三件事——
 *   ① `document.body.style.cursor` 換成 `assets/doll/<娃娃名>.png`
 *   ② body 加 `has-doll-cursor`,CSS `body.has-doll-cursor * { cursor: inherit !important }`
 *      讓按鈕、清單等可點擊處也一併變成娃娃圖(連手指游標都沒了)
 *   ③ 啟用 `#doll-cursor-glow` —— 跟著滑鼠跑的一顆光點
 *
 * 手機為什麼也會看到:那顆光點是掛在 `mousemove` 上的,而觸控點一下瀏覽器會補送一次
 *   合成 mousemove → 光點就停在你剛剛點的位置不動。手機沒有滑鼠游標,只有這顆看得到,
 *   所以「關掉娃娃游標」在手機上等於「關掉那顆點」——兩者是同一個開關,不能只關一半。
 *
 * 做法:包住 `applyDollCursor`。開關關 → 原樣轉呼叫,一個 byte 都不改;
 *   開關開 → 不呼叫原函式,並主動把上面三樣清乾淨(可能是先前就已經套上的)。
 *
 * 融合版依玩家要求固定勾選，不再提供個別開關；統一隱藏娃娃游標與跟隨光點。
 *
 * 優雅降級:找不到 `applyDollCursor` 就 console.warn 後安靜停用(遊戲照常運作)。
 * ========================================================================== */
(function () {
  'use strict';

  if (window.AFK_TOGGLES) AFK_TOGGLES.register({
    id: 'dollcursor', name: '關閉魔法娃娃游標', group: '系統與其他', def: true,
    desc: '裝魔法娃娃時不要把滑鼠游標換成娃娃圖；手機點下去也不會留一顆光點'
  });
  // 讀不到開關中樞 → 當「關閉」(透明放行原版)。這支是拿掉上游功能的,不確定時不要動它。
  function on() { try { return !!(window.AFK_TOGGLES && AFK_TOGGLES.enabled('dollcursor')); } catch (e) { return false; } }

  if (typeof window.applyDollCursor !== 'function') {
    try { console.warn('[AFK-dollcursor] 找不到 applyDollCursor，關閉娃娃游標停用。'); } catch (e) {}
    return;
  }
  if (window.applyDollCursor.__afkNoDoll) { try { console.log('[AFK-dollcursor] hooks OK'); } catch (e) {} return; }   // 冪等：重複載入不疊包

  var orig = window.applyDollCursor;

  function clearDollCursor() {
    try {
      if (document.body.style.cursor) document.body.style.cursor = '';
      if (document.body.classList.contains('has-doll-cursor')) document.body.classList.remove('has-doll-cursor');   // 少了這行,CSS 的全頁 cursor:inherit 會留著
      var g = document.getElementById('doll-cursor-glow');
      if (g && g.classList.contains('active')) g.classList.remove('active');                 // 手機上「點一下留一顆光點」的就是它
    } catch (e) {}
  }

  window.applyDollCursor = function () {
    if (!on()) return orig.apply(this, arguments);
    clearDollCursor();
  };
  window.applyDollCursor.__afkNoDoll = true;

  // 玩家在遊戲中把開關打開再重新整理時,載入角色的 calcStats 會再經過一次包裝版 → 自然就清掉了;
  // 但外掛載入時序若晚於某次 calcStats,畫面上會殘留 → 進來先主動清一次,不必等下一次重算。
  if (on()) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', clearDollCursor);
    else clearDollCursor();
  }

  try { console.log('[AFK-dollcursor] hooks OK'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-dollcursor.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-anyclass.js */
/* ============================================================================
 * afk-anyclass.js — 去除裝備的職業與性別限制（預設關）
 *
 * 開啟後:武器/防具/飾品(含遺物)一律不看職業與性別,任何角色都能裝
 *   (法師拿雙手劍、戰士拿弓、男角穿「冰之女王魅力禮服」…)。
 *
 * 作法:核心的裝備資格判定只有一個入口 —— js/08 的 checkCanEquip(裝備、背包紅底、
 *   物品視窗的「裝備」鈕、飾品商店清單、傭兵能不能穿隊長的裝備,全都問它)。本檔包住它,
 *   **只在它執行的那一瞬間**把兩道閘拿掉、跑完立刻還原:
 *     ① 職業:reqAllowsClass / darkEquipOk / illusionEquipOk / dragonEquipOk / warriorEquipOk / royalEquipOk 一律放行
 *     ② 性別:把該件的 d.reqAvatar 暫時拿掉(核心是寫死在 checkCanEquip 裡的 if,沒有函式可換)
 *   這樣做的理由是**不重寫規則**:遺物、負重強化、劍術精通例外全部照作者原本的邏輯跑,
 *   上游改規則我們自動跟著改;我們只讓「職業」與「性別」那兩關永遠過。
 *   ⚠️ 反過來說,絕不可把 reqAllowsClass 永久換掉 —— 它同時管職業限定藥水(慎重/勇敢/精靈餅乾)
 *   與物品資訊框的「適用職業」圖示,永久換掉會連那些一起解除、資訊框也會變成全職業都能用。
 *   同理 d.reqAvatar 是 DB 共用資料,只在這一次呼叫內拿掉、finally 一定放回去。
 *
 * 已知的連帶效果(都是「同一個判定」的必然結果,不是 bug):
 *   ・飾品商店會列出原本職業不符而看不到的飾品(武器/防具本來就全列)。
 *   ・傭兵也能穿隊長給的跨職業裝備(核心用同一支 checkCanEquip 判隊員)。
 *   ・關掉本外掛後再讀檔,核心會把「現在穿不上的」自動卸回背包(作者原本就有的機制,
 *     訊息寫的是「因負重強化改版」;裝備只是回背包,不會消失)。
 *
 * 另補兩處「裝得上卻沒作用」——穿戴限制一解除就會浮現,兩處都跟著本開關走:
 *   ① 真夏納變身的跨職業武器速度(見下方 patchTrueShanna)
 *   ② 死靈之書的骷髏復生(見下方 patchNecroBook)
 *
 * 掛接:在 index.html 的 </body> 前 <script src="afk-anyclass.js">。
 * ========================================================================== */
(function () {
  'use strict';

  // ⚠️ 這支預設「關」,所以讀不到 AFK_TOGGLES 時要當**關閉**——不可沿用其他外掛那條
  //    「讀不到就當開啟」(那是給預設開的外掛用的,套在這裡會變成沒有開關就自動改動遊戲規則)。
  function on() { return !!(window.AFK_TOGGLES && AFK_TOGGLES.enabled('anyclass')) || !!(typeof player !== 'undefined' && player && player.rebirth > 0); }   // ♻️ 輪迴轉生的角色一律不限職業（afk-rebirth）

  // 職業那幾關(js/08):checkCanEquip 執行期間暫時一律放行;不在的就跳過(上游改名不會壞)
  var CLASS_GATES = ['reqAllowsClass', 'darkEquipOk', 'illusionEquipOk', 'dragonEquipOk', 'warriorEquipOk', 'royalEquipOk'];
  function pass() { return true; }

  function init() {
    if (typeof window.checkCanEquip !== 'function') {
      console.warn('[AFK-anyclass] 找不到核心 checkCanEquip,裝備職業限制解除停用。');
      return;
    }
    var origCheck = window.checkCanEquip;
    window.checkCanEquip = function (item) {
      if (!on()) return origCheck.apply(this, arguments);
      var saved = [];
      CLASS_GATES.forEach(function (n) {
        if (typeof window[n] !== 'function') return;
        saved.push([n, window[n]]);
        window[n] = pass;
      });
      // 性別那關寫死在 checkCanEquip 內,沒有函式可換 → 只好把這一件的 reqAvatar 暫時拿掉
      //    ⚠️ DB 是 `const DB`(js/00),**不會**掛上 window → 只能 `typeof DB` 探,寫 window.DB 一律 undefined
      //       (踩過:寫成 window.DB 時整段安靜不生效,職業解除了、性別那 4 件還是穿不上)
      var d = null, avatarReq;
      try { d = (item && typeof DB !== 'undefined' && DB.items) ? DB.items[item.id] : null; } catch (e) {}
      if (d && d.reqAvatar) { avatarReq = d.reqAvatar; d.reqAvatar = ''; }
      try { return origCheck.apply(this, arguments); }
      finally {   // 一定還原,原函式丟例外也一樣
        saved.forEach(function (kv) { window[kv[0]] = kv[1]; });
        if (avatarReq !== undefined) d.reqAvatar = avatarReq;
      }
    };

    patchTrueShanna();
    patchNecroBook();
    console.log('[AFK-anyclass] hooks OK — 裝備職業/性別限制解除（預設關，於外掛開關面板開啟）。');
  }

  // ── 真夏納變身:跨職業武器也要有攻速/硬直 ────────────────────────────────
  // 核心的真夏納速度表是「逐職業一份」,而每一份只列**那個職業原本能用的武器種類**
  //   (js/02 SHANNA_APM_PROFILES:龍騎士那份沒有魔杖,因為原版龍騎士拿不到魔杖)。
  //   本外掛讓他拿得到之後,那個組合在核心眼中是不存在的 → apm/hitstun 回 null →
  //   變身資訊連「攻擊間隔」「受擊硬直」兩行都不顯示,退回角色自己的速度(實測龍騎士拿魔杖
  //   每分 51.4 下,而長劍是 124 下),看起來就像沒拿武器(玩家回報)。
  //
  // 補法:只在原函式「查不到值」時,改用核心自己那張全職業共用的逐武器表 TRUE_SHANNA_APM 補上,
  //   硬直與走速的算式原封不動抄核心同一行 —— 等於把「可用武器家族」那道閘打開,速度數值仍由核心決定。
  //   ⚠️ 這會改到平衡(龍騎士拿魔杖 51.4→124),所以跟著 anyclass 這個開關走:關掉就完全是原版。
  //   ⚠️ TRUE_SHANNA_APM / SHANNA_DAGGER_LONG_HITSTUN 都是 `const`,**不在 window 上**(同 DB/player),
  //      一律用 typeof 探,寫 window.X 會安靜失效。
  function patchTrueShanna() {
    if (typeof window.trueShannaSpeedForActor !== 'function' || window.trueShannaSpeedForActor.__afkAnyClass) return;
    if (typeof TRUE_SHANNA_APM === 'undefined') {
      console.warn('[AFK-anyclass] 找不到真夏納速度表，跨職業武器的變身速度維持原版（其餘功能不受影響）。');
      return;
    }
    var origTS = window.trueShannaSpeedForActor;
    window.trueShannaSpeedForActor = function () {
      var r = origTS.apply(this, arguments);
      if (!on() || !r || r.apm != null) return r;          // 沒開／本來就查得到 → 原樣
      var fam = r.family;
      if (!fam || TRUE_SHANNA_APM[fam] == null) return r;   // 空手、或連核心那張表都沒有的家族 → 維持原版
      r.apm = TRUE_SHANNA_APM[fam];
      var longStun = (typeof SHANNA_DAGGER_LONG_HITSTUN !== 'undefined') && SHANNA_DAGGER_LONG_HITSTUN.has(r.avatar);
      r.hitstun = (fam === '匕首' && longStun) ? 2.6 : 2.1;   // 抄 js/02 同一行
      r.wlk = (fam === '單手劍') ? 15 : 16;                   // 抄 js/02 同一行
      return r;
    };
    window.trueShannaSpeedForActor.__afkAnyClass = true;
  }

  // ── 死靈之書:跨職業也能喚起骷髏 ──────────────────────────────────────────
  // 核心把「骷髏復生」綁在造屍術(sk_zombie)身上——死靈之書只是把那個技能改寫成擊殺觸發
  //   (js/07 的 castSkill 直接 return、不施法不耗 MP),所以 js/23 necroBookPassiveEnabled
  //   除了「裝著書」還要求「學過造屍術」與「造屍術那一列的自動有勾」。
  //   而造屍術是**六階**法師魔法(js/00 tier:6),依 js/01 skillReqLv 只有法師(Lv24)與
  //   妖精(Lv48)學得到——王族只能學一/二階(魔法精通再開到三~五階)、騎士/戰士/幻術士/
  //   龍騎士/黑暗妖精也各自沒有 → 他們裝上書只有「擊殺全隊回 1%」那半段有效
  //   (那段只看有沒有裝),骷髏永遠不會出現(玩家回報)。
  //
  // 補法同 checkCanEquip:只在 necroBookPassiveEnabled 執行的那一瞬間放行那兩支、跑完還原,
  //   「活著沒」「有沒有裝書」仍由核心自己判;骷髏的階級/數值/上限/清除也全部沒動。
  //   ⚠️ **已經學過造屍術的一律照原本規則走**:他技能面板上有那一列勾選框,關掉是他的意思,
  //      硬開回來等於搶走玩家的控制。沒學過的職業面板上根本沒那一列可勾 → 只能「裝上書＝開」,
  //      卸下書或關掉本外掛,核心 necroSkeletonTick 自己會把骷髏收掉。
  //   ⚠️ 這會改到平衡(王族等職業多了六隻骷髏),所以跟著 anyclass 開關走:關掉就完全是原版。
  var NECRO_GATES = ['_necroKnows', '_necroAutoEnabled'];

  function patchNecroBook() {
    if (typeof window.necroBookPassiveEnabled !== 'function' || window.necroBookPassiveEnabled.__afkAnyClass) return;
    var missing = NECRO_GATES.filter(function (n) { return typeof window[n] !== 'function'; });
    if (missing.length) {
      console.warn('[AFK-anyclass] 找不到核心 ' + missing.join('／') + '，跨職業的骷髏復生停用（其餘功能不受影響）。');
      return;
    }
    var origPassive = window.necroBookPassiveEnabled;
    var origKnows = window._necroKnows;   // 先留原函式參照:下面會暫時把 window._necroKnows 換掉
    window.necroBookPassiveEnabled = function (owner) {
      var r = origPassive.apply(this, arguments);
      if (r || !on() || origKnows(owner)) return r;   // 本來就成立／沒開／學得會 → 原樣
      var saved = [];
      NECRO_GATES.forEach(function (n) { saved.push([n, window[n]]); window[n] = pass; });
      try { return origPassive.apply(this, arguments); }
      finally { saved.forEach(function (kv) { window[kv[0]] = kv[1]; }); }
    };
    window.necroBookPassiveEnabled.__afkAnyClass = true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-anyclass.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-locksafe.js */
/* ============================================================================
 * afk-locksafe.js — 上鎖的裝備不會被潘朵拉的收購／遺物布告欄拿走
 *
 * 問題(玩家回報·已重現):遺物布告欄與安全區的龍鑽／金幣收購 NPC 在挑「要交出去的那一件」時
 *   只比對 物品 id、強化值、數量(js/24 的 _findMatches),**完全沒看 `lock`** → 背包裡上鎖的
 *   那件會被直接交易掉。實測:把一把上鎖的「亞連」放進背包 → 找金幣收購員成交 → 那把消失、
 *   金幣入帳,全程沒有任何警告。
 *
 *   這與全專案其他破壞性路徑的規則相反(核心自己在 js/04 的血盟掉落池就寫著「鎖定件與任務/
 *   收集冊類不列入,與全專案其他破壞性路徑一致」),所以認定是上游漏了這一處,不是設計。
 *
 * 作法:那幾支的挑選邏輯關在 js/24 的 IIFE 裡(_findMatches 拿不到),但**入口是全域函式**。
 *   包住入口,在它執行的那一瞬間把「上鎖的物品」從 player.inv 暫時抽掉 → 核心挑不到它們,
 *   會照原本的流程回報「道具欄與倉庫內都沒有符合的物品」;跑完立刻把背包按**原順序**組回去。
 *   連同兩支畫面函式一起包,畫面才不會先說「可以交」、按下去卻說沒有(前後一致)。
 *
 * 🚨 還原必須以「核心跑完後的 player.inv」為準再組回去,不能直接把舊陣列指回去:
 *   核心成交時是 `player.inv = player.inv.filter(...)`(換成新陣列)。若無腦還原舊陣列,
 *   玩家剛剛真的賣掉的東西會被「復活」;反過來若忘了把藏起來的接回去,上鎖的東西就真的消失了。
 *   故：上鎖的一律留、沒上鎖的看核心有沒有把它拿走、核心新加的補在最後。數量遞減(cnt--)是
 *   就地改同一個物件,不受影響。
 *
 * 倉庫不處理:核心的 whDeposit(js/12)本來就擋下「鎖定物品需先解鎖才能存入倉庫」,倉庫裡不會有
 *   上鎖的東西;而倉庫那條路要動 loadWarehouse/saveWarehouse,做錯會把倉庫寫壞,不值得為
 *   不存在的情境冒險。
 *
 * 優雅降級:那幾支全域函式一支都沒有(上游改名)就 console.warn 後安靜停用,不影響遊戲。
 * ========================================================================== */
(function () {
  'use strict';

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'locksafe', name: '上鎖裝備不被收購', group: '遊戲介面', def: true,
      desc: '潘朵拉的收購與遺物布告欄不會拿走你上鎖的裝備'
    });
    if (!AFK_TOGGLES.enabled('locksafe')) return;
  }

  // 會「挑背包裡的東西交出去」的入口(前兩支會真的消耗,後兩支是畫面,一起包才不會前後不一致)
  var TARGETS = ['performWanderingBuyerTrade', 'pandoraExchangeRelic', 'renderWanderingBuyerDialog', 'pandoraRelicBoardHTML'];

  function withLockedHidden(fn, thisArg, args) {
    // ⚠️ 一定要用 `typeof player` 探，**不可寫 window.player**：核心是 `let player`(js/01)，
    //    宣告在全域語彙環境、**不會掛上 window** → window.player 永遠 undefined，
    //    整段會安靜地什麼都不做（wrapper 掛得好好的、測起來卻完全沒效果，踩過兩次；同 DB）。
    var p = (typeof player !== 'undefined') ? player : null;
    var orig = p && p.inv;
    if (!Array.isArray(orig)) return fn.apply(thisArg, args);

    var hidden = [], visible = [], i, it;
    for (i = 0; i < orig.length; i++) { it = orig[i]; if (it && it.lock) hidden.push(it); else visible.push(it); }
    if (!hidden.length) return fn.apply(thisArg, args);   // 沒有上鎖的東西 → 完全不介入

    p.inv = visible;
    try {
      return fn.apply(thisArg, args);
    } finally {
      var after = Array.isArray(p.inv) ? p.inv : visible;
      var keep = [];
      for (i = 0; i < orig.length; i++) {                 // 照原順序重建
        it = orig[i];
        if (it && it.lock) keep.push(it);                 // 上鎖的一定留著
        else if (after.indexOf(it) >= 0) keep.push(it);   // 沒上鎖的:核心沒拿走才留
      }
      for (i = 0; i < after.length; i++) {                // 核心新加的(這幾支理論上不會,但不能漏)
        if (orig.indexOf(after[i]) < 0) keep.push(after[i]);
      }
      p.inv = keep;
    }
  }

  var wrapped = [];
  TARGETS.forEach(function (name) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__afkLockSafe) return;
    window[name] = function () { return withLockedHidden(orig, this, arguments); };
    window[name].__afkLockSafe = true;
    wrapped.push(name);
  });

  if (!wrapped.length) {
    console.warn('[AFK-locksafe] 找不到潘朵拉收購/布告欄的入口函式，上鎖保護停用（遊戲照常運作）。');
    return;
  }
  console.log('[AFK-locksafe] hooks OK — 上鎖物品不會被收購/布告欄拿走（已包住 ' + wrapped.join('、') + '）。');
})();

}catch(e){try{console.error("[pack] afk-locksafe.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-buyercompat.js */
/* ==========================================================================
 * afk-buyercompat.js — 收購 NPC 向下兼容:收 +6 的單,手上只有更高強化的也能交
 *
 * 玩家要什麼:安全區叫賣的收購 NPC 指名「+6 的某某裝備」時,現在必須剛好 +6 才交得掉,
 *   於是得為了收購單特地留一件低強化的。放寬成「≥ 需求」之後,背包/倉庫就不用囤那些。
 *   (只有這一處有強化值門檻:遺物布告欄委託的 en 恆為 null、黑市收購單上架的是新生成的 en:0。)
 *
 * 🚨 這件事的風險不在「能不能交」,在「交的是哪一件」:
 *   核心 _findMatches 是「背包由前往後 → 倉庫由前往後,第一個命中就用」。目前因為要求完全相等,
 *   同 id 同 en 同詞綴的本來就疊在一起,挑到誰都一樣;一旦放寬成 ≥,**需求 +0 的白板單就可能
 *   直接把「太初 祝福的 +15 同款」交出去**,而 _consumeMatchedItems 是直接 splice,救不回。
 *   所以核心補丁只開一個「這一件通不通過」的鉤子,**「挑哪一件」100% 留在這裡**:
 *     ① 有剛好符合需求的 → 回 null 完全不介入(不跳確認、走原版流程),對既有情境零影響
 *     ② 沒有 → 只挑最不心疼的一件:無詞綴優先 → 強化值最小 → 背包優先於倉庫
 *     ③ 上鎖的一律不列入候選(自己判,不倚賴 afk-locksafe 是否被玩家關掉)
 *     ④ 畫面上在按下去**之前**就寫出要交哪一件
 *     ⑤ 真的要交出比需求高的,先跳一次確認
 *
 * 為什麼需要核心補丁(不是純外掛能包的):_findMatches 關在 js/24 的 IIFE 裡拿不到。唯一的替代路
 *   是「暫時把某件的 en 改成需求值騙過核心」,但成交後核心自己會 saveGame()(js/24) → 那一疊
 *   +15 會被真的寫成 +6。壞法是「玩家的裝備安靜變質」,不值得。故走錨點補丁(補丁 13),
 *   而補丁本身在鉤子回 null / 外掛沒載 / 開關關掉時與上游行為完全等價。
 *
 * ⚠️ 報酬不會因為你交更高強化的而變多:報酬在叫賣者生成當下就用**需求值**算完寫進 buyer.price /
 *   buyer.reward,成交時只是把那個數字發出去。這是刻意不寫在畫面上的——對話框本來就已經把實際
 *   金額/鑽石數印出來了,再補一句「不變」是廢話。
 *
 * 掛接:排在 afk-locksafe.js **之後**(它也包 performWanderingBuyerTrade /
 *   renderWanderingBuyerDialog;我們後包＝在最外層,算候選時看得到完整背包、自己排除上鎖的)。
 * 優雅降級:核心入口函式或補丁鉤子不在就 console.warn 後安靜停用,收購維持原版嚴格相等。
 * ========================================================================== */
(function () {
    'use strict';

    if (window.AFK_TOGGLES) {
        AFK_TOGGLES.register({
            id: 'buyercompat', name: '收購向下兼容', group: '遊戲介面', def: true,
            desc: '收 +6 的收購單，手上只有更高強化的也能交；交出去之前會先問一次'
        });
    }
    function on() {
        try { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled('buyercompat'); } catch (e) { return true; }
    }

    var _origTrade = window.performWanderingBuyerTrade;
    var _origDialog = window.renderWanderingBuyerDialog;
    if (typeof _origTrade !== 'function' || typeof _origDialog !== 'function') {
        console.warn('[AFK-buyercompat] 找不到收購 NPC 的入口函式，向下兼容停用（收購維持原版）。');
        return;
    }

    // ── 一次「核心呼叫」內共用的暫存 ───────────────────────────────
    //   核心一次成交會呼叫 _findMatches 兩次(先預檢、再在 _withStateLock 內重算),
    //   兩次必須挑到同一件 → 用 session 快取把「挑哪一件」釘住。
    var _sess = null;   // { picks:{reqKey→pick|null}, wh:倉庫items|null }

    function _withSession(fn, thisArg, args, seedKey, seedPick) {
        var prev = _sess;
        _sess = { picks: {}, wh: null };
        if (seedKey) _sess.picks[seedKey] = seedPick;
        try { return fn.apply(thisArg, args); } finally { _sess = prev; }
    }

    function _reqKey(req) { return String(req && req.id) + '|' + String(req && req.en); }

    function _warehouseItems() {
        if (_sess && _sess.wh) return _sess.wh;
        var arr = [];
        try {
            if (typeof loadWarehouse === 'function') {
                var w = loadWarehouse();
                if (w && Array.isArray(w.items)) arr = w.items;
            }
        } catch (e) {}
        if (_sess) _sess.wh = arr;
        return arr;
    }

    // 「這件心不心疼」——判準沿用 afk-sellguard 的 worthAsking(它已經定義過一次,不要再造一份)。
    //   差別:這裡不看 en>0(每個候選依定義都比需求高),強化值是另一條排序鍵。
    function _fancy(it) {
        var d = null;
        try { d = DB.items[it.id]; } catch (e) {}
        if (d && d.legend) return true;
        try { if (d && typeof isRelic === 'function' && isRelic(d)) return true; } catch (e) {}
        return !!(it.anc || it.bless === true || it.attr || it.seteff);
    }

    // 回傳 null = 不介入(有剛好符合的、或沒有可用候選);否則 { source, item, en }
    function _computePick(req) {
        var wantEn = Math.floor(Number(req && req.en) || 0);
        var p = (typeof player !== 'undefined') ? player : null;   // ⚠️ player 是 js/01 的 let,不在 window 上
        var inv = (p && Array.isArray(p.inv)) ? p.inv : [];
        var hasExact = false, cands = [];

        function scan(list, source) {
            for (var i = 0; i < list.length; i++) {
                var it = list[i];
                if (!it || it.id !== req.id) continue;
                var cnt = Math.floor(Number(it.cnt));
                if (!isFinite(cnt) || cnt < 1) cnt = 1;
                if (cnt < 1) continue;
                if (it.lock) continue;                     // 上鎖的一律當作不存在(含判斷「有沒有剛好符合的」)
                var en = Math.floor(Number(it.en) || 0);
                if (en === wantEn) { hasExact = true; continue; }
                if (en < wantEn) continue;
                // 倉庫的物件每次 loadWarehouse 都是新的 → 只能靠 uid 對上;沒有 uid 就不當候選(寧可少做)
                if (source === 'warehouse' && it.uid == null) continue;
                cands.push({ source: source, item: it, en: en, fancy: _fancy(it) });
            }
        }
        scan(inv, 'inventory');
        scan(_warehouseItems(), 'warehouse');

        if (hasExact || !cands.length) return null;
        cands.sort(function (a, b) {
            if (a.fancy !== b.fancy) return a.fancy ? 1 : -1;                       // 無詞綴優先
            if (a.en !== b.en) return a.en - b.en;                                  // 強化值最小
            return (a.source === b.source) ? 0 : (a.source === 'inventory' ? -1 : 1); // 背包優先於倉庫
        });
        return cands[0];
    }

    function _isPick(it, sourceName, pick) {
        if (!pick || sourceName !== pick.source) return false;
        if (it === pick.item) return true;
        return !!(it && pick.item && it.uid != null && it.uid === pick.item.uid);
    }

    // ── 核心補丁 13 的鉤子:核心只問「這一件通不通過」 ───────────────
    //   回 null = 我沒意見,照原版嚴格相等。沒有 session(不是我們包住的呼叫)一律不表態。
    window.__afkBuyerEnMatch = function (it, req, sourceName) {
        if (!_sess || !on()) return null;
        var key = _reqKey(req);
        if (!(key in _sess.picks)) _sess.picks[key] = _computePick(req);
        var pick = _sess.picks[key];
        if (!pick) return null;
        return _isPick(it, sourceName, pick);
    };

    // ── 顯示用 ────────────────────────────────────────────────
    function _plainName(it) {
        var n = '';
        try { if (typeof _autoSellPlainItemName === 'function') n = _autoSellPlainItemName(it); } catch (e) {}
        if (!n) { try { n = (DB.items[it.id] && DB.items[it.id].n) || it.id; } catch (e) { n = String(it.id); } }
        return String(n).replace(/\s*\(\d+\)\s*$/, '');   // 核心全名尾巴會帶整疊數量,這裡只交 1 件
    }
    function _pickText(pick) {
        return _plainName(pick.item) + '（' + (pick.source === 'warehouse' ? '倉庫' : '背包') + '）';
    }
    function _esc(s) {
        return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
        });
    }

    // 目前這位叫賣者要什麼(拿不到就整個不介入 → 退回原版嚴格相等,不會默默交出高強化的)
    function _reqOf(wandererId) {
        try {
            if (typeof getWanderingBuyersForTown !== 'function') return null;
            var town = (typeof mapState !== 'undefined' && mapState) ? mapState.current : null;
            var list = getWanderingBuyersForTown(town) || [];
            for (var i = 0; i < list.length; i++) {
                var w = list[i];
                if (!w) continue;
                if (!wandererId || w.id === wandererId) return { id: w.itemId, en: w.en, w: w };
            }
        } catch (e) {}
        return null;
    }

    // ── 包 ①:對話框——按下去之前就把要交的那一件寫出來 ──────────────
    window.renderWanderingBuyerDialog = function (div, wandererId) {
        if (!on()) return _origDialog.apply(this, arguments);
        var self = this, args = arguments;
        var req = _reqOf(wandererId);
        if (!req || req.en == null) return _origDialog.apply(self, args);
        var pick = _computePick(req);
        var r = _withSession(_origDialog, self, args, _reqKey(req), pick);
        if (pick && div) {
            try {
                var main = div.querySelector('.wandering-buyer-offer-main');
                if (main) {
                    main.insertAdjacentHTML('beforeend',
                        '<div class="afk-buyercompat-donor" style="margin-top:4px;color:#fbbf24;font-size:12px;">' +
                        '將交出：' + _esc(_pickText(pick)) + '</div>');
                }
            } catch (e) {}
        }
        return r;
    };

    // ── 包 ②:成交——要交出比需求高的就先問一次 ──────────────────────
    window.performWanderingBuyerTrade = function (wandererId) {
        if (!on()) return _origTrade.apply(this, arguments);
        var self = this, args = arguments;
        var req = _reqOf(wandererId);
        if (!req || req.en == null) return _origTrade.apply(self, args);
        var pick = _computePick(req);
        var key = _reqKey(req);
        if (!pick) return _withSession(_origTrade, self, args, key, null);   // 有剛好符合的 → 原版流程

        var msg = '將交出：' + _pickText(pick);
        try {   // 寫清楚「高強化用低強化的價格賣出」與實際報酬，避免誤賣
            var have = Math.floor(Number(pick.item.en) || 0);
            var w = req.w || {};
            var pay = w.currency === 'gold'
                ? (Math.max(1, Math.floor(Number(w.price) || 1))).toLocaleString() + ' 金幣'
                : '龍之鑽石 × ' + Math.max(1, Math.floor(Number(w.reward) || 1));
            msg += '\n\n你的 +' + have + ' 會用 +' + req.en + ' 的價格賣出，只拿到 ' + pay + '。\n高出的強化值不會多算錢，確定要賣嗎？';
        } catch (e) {}
        var go = function () { _withSession(_origTrade, self, args, key, pick); };
        if (window.AFK_UI && typeof AFK_UI.confirm === 'function') {
            AFK_UI.confirm({ title: '交出更高強化的裝備', message: msg, okText: '確定', cancelText: '取消', danger: true, onOk: go });
        } else if (typeof confirm === 'function') {
            if (confirm(msg)) go();
        } else {
            go();
        }
    };

    console.log('[AFK-buyercompat] hooks OK — 收購向下兼容（挑最不心疼的一件、上鎖不列入、交付前確認）。');
})();

}catch(e){try{console.error("[pack] afk-buyercompat.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-traditional.js */
/**
 * afk-traditional.js — 傳統模式(偽)／自動衝裝
 *
 * 玩家視角：某個角色開了這功能後，「打到的 / 製作的 / 潘朵拉來的」裝備會自帶隨機強化值
 *   （商店買的維持 +0）。手動強化照常可用（可以繼續衝）。每個角色各自開關、隨時可改、只影響之後拿到的。
 *
 * 實作：
 *   - 核心只被 apply-core-patches.mjs 改一行（gainItem 的 `let _tEn = 0` → 呼叫 window.__afkTradRollEn）。
 *     強化值在 gainItem「簽章疊加之前」就定好，堆疊/詞綴全走上游原路，正確不出錯。
 *   - 本外掛提供 __afkTradRollEn：對「該角色有開 + 非商店(forceNormal 假) + 裝備(武/防/飾·非箭矢·可強化·非遺物)」
 *     回傳隨機強化值（權重表 1:1 沿用舊傳統模式，夾到該裝備強化上限 capEn），其餘一律 0。
 *   - 遺物（玩家 2026-11-06）：隨機 +0～+5（RELIC_EN），由 afk-relicplus 轉成遺物合成等級；
 *     遺物掉落機率不算隊伍組合加成（一律 1 人），再加「偷懶懲罰」÷2。
 *   - 每角色開關存 localStorage afk_trad_<slot>；未開/未載/關掉本外掛 → 恆 0，與原版完全一致。
 *
 * 開關：afk-toggles 的 'traditional'（整個功能總開關）＋ 每存檔位各自的開關（本檔）。
 */
(function () {
    'use strict';
    if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('traditional')) return;   // 🎚️ 總開關關掉→不提供鉤子，gainItem 回原版恆 +0

    // ── 隨機強化值權重表（1:1 沿用舊傳統模式；[強化值, 權重]）──────────
    var TRAD_EN_TABLES = {
        wpn6: [[20,1],[19,3],[18,5],[17,7],[16,8],[15,10],[14,12],[13,13],[12,15],[11,17],[10,18],[9,20],[8,22],[7,23],[6,25],[5,27],[4,28],[3,30],[2,32],[1,33],[0,151]],
        wpn0: [[20,1],[19,3],[18,5],[17,7],[16,8],[15,10],[14,12],[13,13],[12,15],[11,17],[10,18],[9,20],[8,22],[7,23],[6,25],[5,27],[4,28],[3,30],[2,32],[1,33],[0,151]],
        arm6: [[15,1],[14,3],[13,5],[12,7],[11,8],[10,10],[9,12],[8,13],[7,15],[6,30],[5,30],[4,30],[3,30],[2,30],[1,30],[0,246]],
        arm4: [[15,1],[14,3],[13,5],[12,7],[11,8],[10,10],[9,12],[8,13],[7,15],[6,17],[5,18],[4,37],[3,37],[2,37],[1,37],[0,243]],
        arm0: [[15,1],[14,3],[13,5],[12,7],[11,8],[10,10],[9,12],[8,13],[7,15],[6,17],[5,18],[4,20],[3,22],[2,23],[1,25],[0,301]],
        acc0: [[5,1],[4,3],[3,5],[2,7],[1,8],[0,476]]
    };
    function tableFor(d) {
        if (!d) return null;
        var safe = d.safe || 0;
        if (d.type === 'wpn') return safe >= 6 ? TRAD_EN_TABLES.wpn6 : TRAD_EN_TABLES.wpn0;
        if (d.type === 'arm') return safe >= 6 ? TRAD_EN_TABLES.arm6 : (safe >= 4 ? TRAD_EN_TABLES.arm4 : TRAD_EN_TABLES.arm0);
        if (d.type === 'acc') return TRAD_EN_TABLES.acc0;
        return null;
    }
    function rnd() { return (typeof lootRng === 'function') ? lootRng('afktraden') : Math.random(); }   // 有 committed RNG 就用（防 SL 重抽）
    function rollEnhance(d) {
        var tbl = tableFor(d);
        if (!tbl) return 0;
        var total = 0, i;
        for (i = 0; i < tbl.length; i++) total += tbl[i][1];
        var r = rnd() * total, acc = 0, lvl = 0;
        for (i = 0; i < tbl.length; i++) { acc += tbl[i][1]; if (r < acc) { lvl = tbl[i][0]; break; } }
        // 🔒 夾到該裝備的實際強化上限（使用者要求「不超過上限」）；capEn 是核心函式
        return (typeof capEn === 'function') ? capEn(lvl, d) : Math.min(lvl, 15);
    }

    // 遺物的隨機強化值：+0 50%、+1 20%、+2 13%、+3 9%、+4 5%、+5 3%
    var RELIC_EN = [[5, 3], [4, 5], [3, 9], [2, 13], [1, 20], [0, 50]];
    function rollRelic() {
        var total = 0, i; for (i = 0; i < RELIC_EN.length; i++) total += RELIC_EN[i][1];
        var r = rnd() * total, acc = 0;
        for (i = 0; i < RELIC_EN.length; i++) { acc += RELIC_EN[i][1]; if (r < acc) return RELIC_EN[i][0]; }
        return 0;
    }

    // ── 每存檔位開關 ──────────────────────────────────────────
    function slotOf() { return (typeof currentSlot !== 'undefined' && currentSlot != null) ? currentSlot : null; }
    function key(slot) { return 'afk_trad_' + slot; }
    // 🚀 isOn 掛在 gainItem 熱路徑(每個掉落物問一次),快取避免同步 IO;本檔是唯一寫入者(比照 afk-bossring)
    var _onCache = {};
    function isOn(slot) {
        if (slot == null) slot = slotOf();
        if (slot == null) return false;
        if (slot in _onCache) return _onCache[slot];
        try { return (_onCache[slot] = localStorage.getItem(key(slot)) === '1'); } catch (e) { return false; }
    }
    function setOn(slot, on) { try { localStorage.setItem(key(slot), on ? '1' : '0'); } catch (e) {} _onCache[slot] = !!on; }

    // ── 核心鉤子：gainItem 的 _tEn 由這裡決定 ────────────────────
    //   d=物品定義, forceNormal=商店等「不給強化」旗標, noAffix=寵物白板(仍給強化)
    window.__afkTradRollEn = function (d, forceNormal, noAffix) {
        if (forceNormal) return 0;                                  // 🛒 商店/起始裝：不給
        if (!isOn()) return 0;                                      // 該角色沒開
        if (!d) return 0;
        var isEquip = (d.type === 'wpn' && !d.isArrow) || d.type === 'arm' || d.type === 'acc';
        if (!isEquip) return 0;                                     // 只給裝備（武/防/飾），箭矢/材料/消耗品不給
        // 🏺 遺物：最多 +5（玩家 2026-11-06）。回傳的強化值由 afk-relicplus 每 3 秒轉成遺物合成等級（+1～+5）；遺物合成沒開就維持 +0
        if ((typeof isRelic === 'function' && isRelic(d)) || d.relic) return (window.__afkRelicData && window.__afkRelicData.enabled && window.__afkRelicData.enabled()) ? rollRelic() : 0;
        if (d.noEnhance) return 0;                                  // 無法強化的裝備（古老系列）恆 +0
        return rollEnhance(d);
    };

    // ── 遺物掉落機率（玩家 2026-11-06）：有開傳統的角色 ──
    //   1. 不算隊伍組合加成：核心的遺物機率會乘「有效隊伍人數」（partyDropRate），這裡除回去 → 一律當 1 人算
    //      （夢域鏡另有「最多 ×8」的調整，一樣除掉）
    //   2. 偷懶懲罰：再 ÷2
    //   兔腳等其他遺物掉落加成照舊。核心每次判定遺物都會問 __afkRelicDropMult，所以包在它外面。
    var TRAD_RELIC_LAZY = 0.5;
    function partyNow() {
        try {
            var p = (typeof player !== 'undefined') ? player : null; if (!p) return 1;
            var have = Math.max(1, Number(typeof partyRewardMult === 'function' ? partyRewardMult() : 1) || 1);
            if (p.sherineDream && p.sherineMad) return Math.min(8, 1 + (p.allies || []).filter(function (a) { return a && !a._downed; }).length);   // 夢域鏡：relicplus 已把隊伍倍率換成最多 ×8
            return have;
        } catch (e) { return 1; }
    }
    var inRelicMult = false;
    function wrapRelicMult() {
        var o = window.__afkRelicDropMult;
        if (o && o.__afkTrad) return true;
        var base = (typeof o === 'function') ? o : function () { return (typeof mainPlayerHasEquippedEffect === 'function' && mainPlayerHasEquippedEffect('relicDropX2')) ? 2 : 1; };
        var w = function () {
            if (inRelicMult) return base.apply(this, arguments);   // 被別的外掛（afk-rift2）夾在中間包了兩層時，只算一次
            inRelicMult = true;
            var m;
            try { m = base.apply(this, arguments); } finally { inRelicMult = false; }
            try {
                var p = (typeof player !== 'undefined') ? player : null;
                if (p && !p._allyName && isOn()) m = m / partyNow() * TRAD_RELIC_LAZY;
            } catch (e) {}
            return m;
        };
        w.__afkTrad = true;
        window.__afkRelicDropMult = w;
        return true;
    }
    wrapRelicMult();
    window.addEventListener('load', wrapRelicMult);   // 萬一 afk-relicplus 晚一步才定義，load 時再包一次

    // ── 對外 API ──────────────────────────────────────────────
    window.AFK_TRAD = { isOn: isOn, setOn: setOn, roll: rollEnhance, relicLazy: TRAD_RELIC_LAZY, partyNow: partyNow };

    // ── UI：選角卡片右上角「傳統」checkbox ──────────────────────
    //   卡片每次 renderLoadSelect 都 innerHTML 重建 → wrap 後每次重繪重注入（同 afk-slotinfo 手法）。
    //   只掛「有角色」的卡；點擊 stopPropagation，免得觸發選卡/雙擊進入。
    function decorateCards() {
        var grid = document.getElementById('load-slot-grid');
        if (!grid) return;
        var cards = grid.querySelectorAll('.load-slot-card.filled');
        for (var i = 0; i < cards.length; i++) {
            (function (card) {
                var old = card.querySelector('.afk-trad-cb'); if (old) old.remove();
                var slot = parseInt(card.getAttribute('data-slot'), 10);
                if (!slot) return;
                try { if (getComputedStyle(card).position === 'static') card.style.position = 'relative'; } catch (e) {}
                var lab = document.createElement('span');
                lab.className = 'afk-trad-cb';
                lab.title = '傳統模式(偽)：開啟的角色，打到／製作／潘朵拉來的裝備自帶隨機強化值（商店買的維持 +0）。隨時可改，只影響之後拿到的裝備。';
                // 位置用百分比:神龕邊框圖(#load-select-overlay,z-index 同層但 DOM 較後)會蓋住卡片外緣,要落在拱門開口內
                lab.style.cssText = 'position:absolute;top:9%;right:10%;z-index:4;display:flex;align-items:center;gap:3px;padding:2px 5px;border-radius:7px;background:rgba(2,6,23,.78);font-size:.62rem;font-weight:700;color:#e2e8f0;cursor:pointer;text-shadow:0 1px 2px #000;';
                var cb = document.createElement('input');
                cb.type = 'checkbox';
                cb.checked = isOn(slot);
                cb.style.cssText = 'width:13px;height:13px;flex:none;accent-color:#a78bfa;cursor:pointer;margin:0;';
                var txt = document.createElement('span');
                txt.textContent = '傳統';
                lab.appendChild(cb); lab.appendChild(txt);
                // 阻斷冒泡：不讓點擊變成「選卡/雙擊進入」；點文字也切換
                lab.addEventListener('click', function (e) {
                    e.stopPropagation();
                    if (e.target !== cb) { cb.checked = !cb.checked; }
                    setOn(slot, cb.checked);
                });
                lab.addEventListener('dblclick', function (e) { e.stopPropagation(); });
                card.appendChild(lab);
            })(cards[i]);
        }
    }
    function wrapRenderLoad() {
        if (typeof window.renderLoadSelect !== 'function' || window.renderLoadSelect.__afkTrad) return false;
        var orig = window.renderLoadSelect;
        var wrapped = function () { orig.apply(this, arguments); try { decorateCards(); } catch (e) {} };
        wrapped.__afkTrad = true;
        window.renderLoadSelect = wrapped;
        return true;
    }
    var okUi = wrapRenderLoad();

    try { console.log('[AFK-traditional] hooks OK — 傳統模式(偽)/自動衝裝已就緒（核心鉤子 __afkTradRollEn；選角卡 checkbox ' + (okUi ? '✓' : '✗') + '）。'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-traditional.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-warehouse.js */
/**
 * afk-warehouse.js — 倉庫擴充(純外掛,自 main 的核心版移植):
 *   ① 金幣「全部存入/全部取出」鈕(填滿數量欄後走核心 whGold,交易快照/防複製全重用)。
 *   ② 主分類補「遺物」(橫跨武器/防具/飾品;原本分類下仍查得到,不動 whCategory)。
 *   ③ 主分類補「席琳遺骸」,子分類=套裝名(詞綴在實例 seteff 上,核心 whMatchFilter 只吃 id
 *      → 套裝子分類改在 render 後依清單列的 data-tip-uid 反查實例後過濾,不動核心簽名)。
 *   ④ 觸控裝置長按倉庫/背包清單物品 → 顯示物品資料(核心只有 hover tooltip,手機看不到)。
 *   ⑤ 「只列可穿」勾選 ＋ 穿不了的列標紅(核心倉庫兩欄只印物品全名,完全看不出本職業能不能穿,
 *      四個角色共用一個倉庫時尤其難挑)。判定一律走核心 checkCanEquip,不自己重寫職業規則。
 *   ⑥ 背包區塊可摺疊(手機:兩份清單上下疊、整個視窗一起捲,背包擋在倉庫前面)。
 *
 * 作法:包 whSubCatOptions/whMatchFilter/whMatchSearch/renderWarehouseNPC 四支全域;缺任一→console.warn 後停用。
 */
(function () {
    'use strict';
    if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('warehouse')) return;   // 🎚️ 外掛開關
    if (typeof window.renderWarehouseNPC !== 'function' || typeof window.whGold !== 'function'
        || typeof window.loadWarehouse !== 'function' || typeof window.whSubCatOptions !== 'function'
        || typeof window.whMatchFilter !== 'function' || typeof window.whMatchSearch !== 'function'
        || typeof window.checkCanEquip !== 'function') {
        try { console.warn('[AFK-warehouse] 缺核心倉庫函式,倉庫擴充停用。'); } catch (e) {}
        return;
    }

    // ── 「只列可穿」──────────────────────────────────────────────
    // 判定一律呼叫核心 checkCanEquip(職業/性別頭像/負重強化/劍術精通全在裡面),外掛不重寫規則。
    // 它只讀 item.id,故傳 {id:...} 即可(倉庫的過濾點只拿得到 id)。
    var _wearOnly = false;
    // 寵物裝備(petwpn/petarm)是給寵物穿的,拿玩家職業去判會一律變「不可穿」→ 排除(同核心 js/10 比較卡的作法)
    function _isPlayerGear(d) {
        return !!d && (d.type === 'wpn' || d.type === 'arm' || d.type === 'acc')
            && d.slot !== 'petwpn' && d.slot !== 'petarm';
    }
    function _cannotWear(id) {
        var d = DB.items[id];
        if (!_isPlayerGear(d)) return false;   // 非玩家裝備(道具/材料/寵物裝)不參與判定
        try { return !checkCanEquip({ id: id }); } catch (e) { return false; }
    }
    // ── 魔法書:已學習／無法學習 ────────────────────────────────
    // 倉庫兩欄只印物品全名,顏色只反映稀有度 → 四個角色共用一個倉庫時,分不出哪本自己學過、
    // 哪本這個職業根本學不了。背包(核心 js/10:285-296)本來就有這兩個標記,這裡把同一件事補到倉庫。
    // 🚨 判定一律用核心自己那兩條,不重寫:已學習＝player.skills 有它;無法學習＝skillReqLv() 回 undefined
    //    (那支已經含魔導精通之類的特例,自己判職業表一定會漏)。
    function _bookState(id) {
        var d = DB.items[id];
        if (!d || d.type !== 'skillbk') return '';
        try {
            if (player && player.skills && player.skills.indexOf(d.sk) >= 0) return 'learned';
            if (typeof skillReqLv === 'function' && skillReqLv(DB.skills[d.sk], d.sk) === undefined) return 'cant';
        } catch (e) {}
        return '';
    }
    window.__afkWhWearOnly = function (on) {
        _wearOnly = !!on;
        renderWarehouseNPC(document.getElementById('interaction-content'));
    };

    // ── 主分類擴充:relic / remains ──────────────────────────────
    var _subOpts = window.whSubCatOptions, _relicSubs = null;
    window.whSubCatOptions = function () {
        try {
            // Ping 11-12 19:40：遺物改成依部位分（單手劍、頭盔、戒指…），只列遺物真的有的部位
            if (_whFilter === 'relic') {
                if (_relicSubs) return _relicSubs;
                var cats = (typeof EQUIP_CATEGORIES !== 'undefined' ? EQUIP_CATEGORIES : []), has = {};
                Object.keys(DB.items).forEach(function (k) { var d = DB.items[k]; if (d && !/~/.test(k) && typeof isRelic === 'function' && isRelic(d)) { var c = typeof equipCatKey === 'function' ? equipCatKey(k, d) : null; if (c) has[c] = 1; } });
                var out = cats.filter(function (c) { return has[c.key]; }).map(function (c) { return { key: c.key, name: (c.group === '武器' ? '武器・' : c.group === '飾品' ? '飾品・' : '防具・') + c.name }; });
                Object.keys(has).forEach(function (k) { if (!out.some(function (o) { return o.key === k; })) out.push({ key: k, name: k === 'tshirt' ? '防具・內衣' : k === 'quiver' ? '武器・箭筒' : k }); });
                return (_relicSubs = out);
            }
            if (_whFilter === 'remains') return (typeof SHERINE_EFFECTS !== 'undefined' ? SHERINE_EFFECTS : []).map(function (n) { return { key: n, name: n }; });
        } catch (e) {}
        return _subOpts.apply(this, arguments);
    };
    var _match = window.whMatchFilter;
    window.whMatchFilter = function (id) {
        try {
            if (_wearOnly && _cannotWear(id)) return false;
            if (_whFilter === 'relic') {
                var d = DB.items[id];
                if (!d || typeof isRelic !== 'function' || !isRelic(d)) return false;
                return !_whSubFilter || (typeof equipCatKey === 'function' ? equipCatKey(id, d) : d.type) === _whSubFilter;
            }
            if (_whFilter === 'remains') {
                var d2 = DB.items[id];
                return !!(d2 && d2.remains);   // 套裝名子分類看「實例」的 seteff → render 後過濾(见 afterRender)
            }
            // 上游 v3.9.29（lostshin 5469b8371，Ping 11-12 要求移植）：遺物、席琳遺骸只列在自己的分類，不再混進一般武器、防具（搜尋仍跨分類）
            if (_whFilter === 'weapon' || _whFilter === 'armor') {
                var d3 = DB.items[id];
                if (d3 && (d3.remains || (typeof isRelic === 'function' && isRelic(d3)))) return false;
            }
        } catch (e) {}
        return _match.apply(this, arguments);
    };
    // 搜尋中核心走的是 whMatchSearch(不經 whMatchFilter)，「只列可穿」要在這裡也生效才一致
    var _search = window.whMatchSearch;
    window.whMatchSearch = function (it) {
        try { if (_wearOnly && it && _cannotWear(it.id)) return false; } catch (e) {}
        return _search.apply(this, arguments);
    };

    // ── 金幣全部存入/取出:填滿數量欄再走核心 whGold(整套交易保護重用) ──
    window.__afkWhGoldAll = function (dir) {
        try {
            var w = loadWarehouse();
            var amt = dir === 'in' ? (player.gold || 0) : ((w && w.gold) || 0);
            if (amt <= 0) return;
            var inp = document.getElementById('wh-gold-amt');
            if (inp) inp.value = amt;
            whGold(dir);
        } catch (e) {}
    };

    // ── 觸控長按看物品資料 ─────────────────────────────────────
    // 核心把格子的 click 寫死成 whDeposit/whWithdraw、資訊只掛在桌機 mousemove tooltip 上,
    // 手機因此完全看不到物品資料;這裡在兩個清單容器上做事件委派補上長按檢視。
    var LP_MS = 450;          // 長按判定時間
    var LP_MOVE_TOL = 10;     // 位移超過此值視為捲動,取消長按
    var LP_CLICK_GUARD_MS = 900;   // 長按觸發後在此時間內攔掉一次 click(否則放開手指東西就被存/取走)
    var LP_Z = 2147483000;    // 11-12：手機整合版的倉庫頁（.lm-detail）是 z-index 100100，原本的 9700 被蓋在底下＝長按看不到；改成最上層（開機畫面 2147483646 以下）

    var _isTouch = (function () {
        try {
            return ('ontouchstart' in window)
                || (window.matchMedia && window.matchMedia('(pointer:coarse)').matches);
        } catch (e) { return false; }
    })();

    var _lpTimer = null, _lpX = 0, _lpY = 0, _lpGuardUntil = 0, _lpTip = null;

    function _lpGetTip() {
        if (_lpTip && _lpTip.parentNode) return _lpTip;
        // 自建一顆,不重用核心 .game-tooltip:那顆有 _id 快取且 document mousedown 會 hideTip,兩邊會互踩
        var el = document.createElement('div');
        el.id = 'afk-wh-tip';
        el.setAttribute('style', 'position:fixed;left:0;top:0;display:none;z-index:' + LP_Z + ';'
            + 'max-width:min(84vw,340px);max-height:60vh;overflow-y:auto;'
            + 'background:rgba(15,23,42,0.98);border:1px solid #475569;border-radius:6px;'
            + 'padding:8px 10px;box-shadow:0 6px 24px rgba(0,0,0,0.6);'
            + 'pointer-events:none;-webkit-user-select:none;user-select:none;');
        document.body.appendChild(el);
        _lpTip = el;
        return el;
    }
    function _lpHide() {
        try { if (_lpTip) _lpTip.style.display = 'none'; } catch (e) {}
        try { document.body.classList.remove('afk-wh-lp'); } catch (e) {}
    }

    function _lpInjectCSS() {
        if (!_isTouch || document.getElementById('afk-wh-lp-style')) return;
        var s = document.createElement('style'); s.id = 'afk-wh-lp-style';
        s.textContent = [
            // iOS Safari 長按可點元素會跳原生「拷貝/查詢」callout 蓋住自製資料框,關掉它與文字選取
            '#wh-inv-list [data-tip-uid],#wh-store-list [data-tip-uid]{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;}',
            // 本框顯示時蓋掉核心的 hover 提示框:Android Chrome 會在手指放開後補送假滑鼠事件,
            //   核心那顆(只綁 mousemove)照樣跳出來 → 同一件物品出現兩個一模一樣的框(玩家回報)。
            //   iOS 對 <button> 不補這組事件,核心那顆跳不出來,所以自製這顆仍要留著。
            //   ⚠ 必須 !important:核心是用 inline style 開關它,沒有 !important 蓋不過。
            'body.afk-wh-lp .game-tooltip{display:none !important;}'
        ].join('\n');
        (document.head || document.documentElement).appendChild(s);
    }

    // 依格子的 data-tip-uid/data-tip-src 反查實例(與遺骸子分類過濾同一套反查邏輯)
    function _lpFindItem(src, uidv) {
        try {
            if (src === 'wh') {
                var w = loadWarehouse();
                return ((w && w.items) || []).find(function (x) { return x && String(x.uid) === String(uidv); }) || null;
            }
            return ((player && player.inv) || []).find(function (x) { return x && String(x.uid) === String(uidv); }) || null;
        } catch (e) { return null; }
    }

    function _lpShow(host, x, y) {
        if (typeof getItemFullName !== 'function' || typeof buildItemDescHTML !== 'function') return;
        var it = _lpFindItem(host.getAttribute('data-tip-src') || 'inv', host.getAttribute('data-tip-uid'));
        if (!it) return;
        var el = _lpGetTip();
        var color = typeof getItemColor === 'function' ? getItemColor(it) : 'text-white';
        el.innerHTML = '<div class="font-bold text-base ' + color + '" style="margin-bottom:4px;">' + getItemFullName(it) + '</div>'
            + '<div class="text-slate-300" style="font-size:12px;line-height:1.5;">' + buildItemDescHTML(it) + '</div>';
        el.style.display = 'block';
        // 先顯示才量得到尺寸,再夾在視窗內(手指附近但不出畫面)
        var pad = 14, w = el.offsetWidth, h = el.offsetHeight;
        var left = x + pad, top = y - h - pad;
        if (left + w > window.innerWidth - 6) left = x - pad - w;
        if (top < 6) top = y + pad;
        if (top + h > window.innerHeight - 6) top = window.innerHeight - 6 - h;
        el.style.left = Math.max(4, left) + 'px';
        el.style.top = Math.max(4, top) + 'px';
        try { document.body.classList.add('afk-wh-lp'); } catch (e) {}   // 同時蓋掉核心的 hover 提示框(見 _lpInjectCSS)
        _lpGuardUntil = Date.now() + LP_CLICK_GUARD_MS;
    }

    function _lpClear() { if (_lpTimer) { clearTimeout(_lpTimer); _lpTimer = null; } }

    function bindLongPress(host) {
        if (!_isTouch || !host || host.dataset.afkLp) return;
        _lpInjectCSS();
        host.dataset.afkLp = '1';   // 容器由核心重繪時整顆換掉,旗標跟著消失 → 不會重複綁

        host.addEventListener('touchstart', function (e) {
            _lpClear(); _lpHide();
            var t = e.touches && e.touches[0]; if (!t) return;
            var cell = e.target && e.target.closest ? e.target.closest('[data-tip-uid]') : null;
            if (!cell) return;
            _lpX = t.clientX; _lpY = t.clientY;
            _lpTimer = setTimeout(function () {
                _lpTimer = null;
                try { _lpShow(cell, _lpX, _lpY); } catch (err) {}
            }, LP_MS);
        }, { passive: true });

        // 不 preventDefault:清單要能垂直捲動,只用位移取消長按
        host.addEventListener('touchmove', function (e) {
            if (!_lpTimer) return;
            var t = e.touches && e.touches[0]; if (!t) return;
            if (Math.abs(t.clientX - _lpX) > LP_MOVE_TOL || Math.abs(t.clientY - _lpY) > LP_MOVE_TOL) _lpClear();
        }, { passive: true });

        host.addEventListener('touchend', _lpClear, { passive: true });
        host.addEventListener('touchcancel', function () { _lpClear(); }, { passive: true });
        host.addEventListener('scroll', function () { _lpClear(); _lpHide(); }, { passive: true });

        // 🚨 長按已顯示資料 → 攔掉隨後那次 click,否則看資料的同時東西就被存入/取出了。
        // capture 階段才擋得住格子上 inline 的 onclick;逾時自動失效,不影響一般短點擊。
        host.addEventListener('click', function (e) {
            if (!_lpGuardUntil || Date.now() > _lpGuardUntil) { _lpGuardUntil = 0; return; }
            _lpGuardUntil = 0;
            e.preventDefault();
            e.stopPropagation();
            if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        }, true);
    }

    if (_isTouch) {
        // 點畫面任一處 / 捲動任何祖先容器都收起
        document.addEventListener('touchstart', function (e) {
            if (!_lpTip || _lpTip.style.display === 'none') return;
            var inList = e.target && e.target.closest ? e.target.closest('#wh-inv-list,#wh-store-list') : null;
            if (!inList) _lpHide();
        }, true);
        // 戰鬥日誌自動捲到底也會打進這個 capture handler(每秒數次)→ 資料框沒開就早退,不做無條件 DOM 寫入
        document.addEventListener('scroll', function () {
            if (!_lpTip || _lpTip.style.display === 'none') return;
            _lpHide();
        }, { capture: true, passive: true });
    }

    // ── 「不可穿」列的樣式(核心兩欄只有物品全名,顏色只反映稀有度、跟能不能穿無關) ──
    function _wearCSS() {
        if (document.getElementById('afk-wh-wear-style')) return;
        var s = document.createElement('style'); s.id = 'afk-wh-wear-style';
        s.textContent = [
            // ⚠️ class 名刻意寫兩次(.afk-wh-noeq.afk-wh-noeq)不是筆誤,是拿掉「靠載入順序決勝」這個變數:
            //   1.8 皮膚在 css/style.css 有 `#interaction-content [class*="bg-slate-"]{background-color:#282730 !important}`,
            //   而倉庫每一列都帶 bg-slate-800 → 該選擇器是 1 id + 1 屬性,跟單寫一次 class 的
            //   `#wh-store-list .afk-wh-noeq` 權重完全相同。同權重時由「後載入者」勝,目前本外掛的 <style>
            //   是執行期才 append 到 head 尾端所以贏得了;但那是巧合,皮膚哪天改成執行期注入就會倒過來。
            //   重複 class 把權重墊高一級,先後順序就不影響結果。
            '#wh-inv-list .afk-wh-noeq.afk-wh-noeq,#wh-store-list .afk-wh-noeq.afk-wh-noeq{background:rgba(80,12,22,.55) !important;border-color:#9f1239 !important;border-left-width:4px !important;}',
            '#wh-inv-list .afk-wh-noeq.afk-wh-noeq:hover,#wh-store-list .afk-wh-noeq.afk-wh-noeq:hover{background:rgba(110,18,30,.7) !important;}',
            // 字樣與顏色跟背包那邊對齊(核心 js/10 是 text-red-500 text-[10px] font-bold 的 [無法裝備])
            '#wh-inv-list .afk-wh-noeq::after,#wh-store-list .afk-wh-noeq::after{content:"　[無法裝備]";font-size:10px;font-weight:bold;color:#ef4444;}',
            // 魔法書:無法學習＝同一套紅底(跟「無法裝備」是同一類「這隻用不了」,不該長得不一樣);
            //         已學習＝灰底壓暗(核心背包用 bg-slate-900 opacity-70,這裡用等效的底色,不動整列透明度以免圖示也一起糊掉)
            '#wh-inv-list .afk-wh-nolearn.afk-wh-nolearn,#wh-store-list .afk-wh-nolearn.afk-wh-nolearn{background:rgba(80,12,22,.55) !important;border-color:#9f1239 !important;border-left-width:4px !important;}',
            '#wh-inv-list .afk-wh-nolearn.afk-wh-nolearn:hover,#wh-store-list .afk-wh-nolearn.afk-wh-nolearn:hover{background:rgba(110,18,30,.7) !important;}',
            '#wh-inv-list .afk-wh-nolearn::after,#wh-store-list .afk-wh-nolearn::after{content:"　[無法學習]";font-size:10px;font-weight:bold;color:#ef4444;}',
            '#wh-inv-list .afk-wh-learned.afk-wh-learned,#wh-store-list .afk-wh-learned.afk-wh-learned{background:rgba(15,23,42,.85) !important;border-color:#475569 !important;border-left-width:4px !important;}',
            '#wh-inv-list .afk-wh-learned.afk-wh-learned:hover,#wh-store-list .afk-wh-learned.afk-wh-learned:hover{background:rgba(30,41,59,.9) !important;}',
            '#wh-inv-list .afk-wh-learned::after,#wh-store-list .afk-wh-learned::after{content:"　[已學習]";font-size:10px;font-weight:bold;color:#94a3b8;}'
        ].join('\n');
        (document.head || document.documentElement).appendChild(s);
    }
    // 逐列反查實例 → 標「本職業穿不了」與魔法書的「已學習／無法學習」
    //   (「只列可穿」關掉時才看得到穿不了那些,開著時那些列本來就被濾掉了;魔法書不受該篩選影響)
    function _markNoEquip() {
        var w = loadWarehouse();
        [['wh-inv-list', (player && player.inv) || []], ['wh-store-list', (w && w.items) || []]].forEach(function (pair) {
            var host = document.getElementById(pair[0]); if (!host) return;
            host.querySelectorAll('[data-tip-uid]').forEach(function (el) {
                var uidv = el.getAttribute('data-tip-uid');
                var it = pair[1].find(function (i) { return i && String(i.uid) === String(uidv); });
                if (!it) return;
                if (_cannotWear(it.id)) el.classList.add('afk-wh-noeq');
                var st = _bookState(it.id);
                if (st === 'cant') el.classList.add('afk-wh-nolearn');
                else if (st === 'learned') el.classList.add('afk-wh-learned');
            });
        });
    }
    // ── 背包區塊可摺疊 ──────────────────────────────────────────
    // 手機版面下上游把兩個清單的限高解掉(css/style.css 手機 MQ 內
    // `#warehouse-window-content #wh-inv-list,#wh-store-list{max-height:none!important}`),
    // 兩份清單改成上下疊、整個視窗一起捲 → 背包 88 件就有 3,300px,要看倉庫得先滑過整個背包。
    // 摺起背包,倉庫才會直接出現在畫面上。
    //
    // 「現在是不是那個版面」直接問清單的 computed max-height,不看 body class 也不複製那條 media query:
    //   body.m-mobile 由可被玩家關掉的 afk-mobile 掛(關掉就判成桌機);複製 media query 則是上游改了
    //   我們這邊會安靜失效。max-height 有沒有被解掉,正是「會不會擋住倉庫」的直接成因。
    var LS_FOLD = 'afk_wh_invfold';
    function _foldRead() { try { return localStorage.getItem(LS_FOLD) === '1'; } catch (e) { return false; } }
    function _foldWrite(v) { try { localStorage.setItem(LS_FOLD, v ? '1' : '0'); } catch (e) {} }

    function _foldCSS() {
        if (document.getElementById('afk-wh-fold-style')) return;
        var s = document.createElement('style'); s.id = 'afk-wh-fold-style';
        // 藏「標題以外的所有兄弟」而不是只藏 #wh-inv-list:批次存取(afk-whbatch)會把它的工具列
        // insertBefore 到清單前面,而且它的注入時機不保證早於這裡 → 用 CSS 涵蓋整欄才不會漏掉後來才出現的。
        s.textContent = '.afk-wh-invfold > *:not(:first-child){display:none !important;}';
        (document.head || document.documentElement).appendChild(s);
    }

    // 摺疊時把標題後半的「(點擊存入 ▶)」換成灰色的「(已收起,點擊展開)」:
    //   ① 那句話在摺疊時是錯的指示 —— 清單都收起來了,根本沒東西可點。
    //   ② 狀態是記住的,下次開倉庫會直接看到「背包」與「倉庫」兩行標題疊在一起、背包底下空空的,
    //      不講清楚會被讀成「背包是空的」。
    //   ③ 我們的 ▶ 箭頭跟原標題結尾的「存入 ▶」同一個符號,一行兩個 ▶ 很難看出哪個是摺疊狀態。
    // 只換括號那段、名字沿用上游原字(不寫死「背包」),上游改字也跟著變。
    function _foldLabel(head, folded) {
        var lab = head.querySelector('.afk-wh-lab'); if (!lab) return;
        var orig = head.dataset.afkLabel || '';
        lab.textContent = '';
        if (!folded) { lab.textContent = orig; return; }
        var i = orig.indexOf('（');
        lab.appendChild(document.createTextNode(i > 0 ? orig.slice(0, i) : orig));
        var tag = document.createElement('span');
        tag.textContent = '（已收起，點擊展開）';
        tag.setAttribute('style', 'color:#94a3b8;font-weight:400;');
        lab.appendChild(tag);
    }

    function _foldApply(col, head, folded) {
        col.classList.toggle('afk-wh-invfold', folded);
        head.dataset.afkFold = folded ? '1' : '0';
        head.setAttribute('aria-expanded', folded ? 'false' : 'true');
        var caret = head.querySelector('.afk-wh-caret');
        if (caret) caret.textContent = folded ? '▶' : '▼';
        _foldLabel(head, folded);
    }

    function _injectInvFold() {
        var list = document.getElementById('wh-inv-list'); if (!list) return;
        if (getComputedStyle(list).maxHeight !== 'none') return;   // 清單本來就限高(桌機)→ 沒有擋住倉庫的問題
        var col = list.parentElement; if (!col) return;
        var head = col.firstElementChild;
        if (!head || head === list || head.querySelector('.afk-wh-caret')) return;
        _foldCSS();
        var caret = document.createElement('span');
        caret.className = 'afk-wh-caret';
        caret.style.cssText = 'display:inline-block;width:1em;';
        // 標題是純文字時才接手內容(重建成 caret+文字兩段);上游哪天在標題裡放了元素就只加箭頭,不動它
        if (!head.children.length) {
            head.dataset.afkLabel = (head.textContent || '').trim();
            head.textContent = '';
            var lab = document.createElement('span');
            lab.className = 'afk-wh-lab';
            head.appendChild(lab);
        }
        head.insertBefore(caret, head.firstChild);
        head.setAttribute('style', 'cursor:pointer;-webkit-user-select:none;user-select:none;padding:4px 0;');
        head.setAttribute('role', 'button');
        head.setAttribute('tabindex', '0');
        head.title = '摺疊／展開背包';
        head.addEventListener('click', function () {
            var next = head.dataset.afkFold !== '1';
            _foldWrite(next);
            _foldApply(col, head, next);
        });
        _foldApply(col, head, _foldRead());
    }

    // 分類列插入「只列可穿」勾選(核心每次重繪整塊 innerHTML → 每次重新插)
    function _injectWearToggle() {
        var sel = document.querySelector('select[onchange*="whSetFilter"]');
        if (!sel || document.getElementById('afk-wh-wearonly')) return;
        var searching = false;
        try { searching = (typeof _whSearchActive === 'function') && _whSearchActive(); } catch (e) {}
        if (!searching && _whFilter === 'item') return;   // 道具分類沒有可穿概念,不佔版面
        var lab = document.createElement('label');
        lab.className = 'flex items-center gap-1 text-sm cursor-pointer select-none whitespace-nowrap ' + (_wearOnly ? 'text-emerald-300' : 'text-slate-300');
        lab.title = '只列出本職業穿得上的裝備（判定同背包的「無法裝備」；道具、材料、寵物裝備不受影響）';
        lab.innerHTML = '<input type="checkbox" id="afk-wh-wearonly" class="w-4 h-4"' + (_wearOnly ? ' checked' : '') + '> 只列可穿';
        lab.querySelector('input').addEventListener('change', function () { window.__afkWhWearOnly(this.checked); });
        var sub = document.querySelector('select[onchange*="whSetSubFilter"]');
        var anchor = sub || sel;
        anchor.parentNode.insertBefore(lab, anchor.nextSibling);
    }

    // ── render 後處理:注入鈕/選項 + 遺骸套裝子分類過濾 ─────────────
    function afterRender() {
        try {
            bindLongPress(document.getElementById('wh-inv-list'));
            bindLongPress(document.getElementById('wh-store-list'));
        } catch (e) {}
        var inp = document.getElementById('wh-gold-amt');
        if (!inp) return;   // 倉庫面板不在畫面上
        try { _wearCSS(); _injectWearToggle(); _markNoEquip(); _injectInvFold(); } catch (e) {}
        var goldRow = inp.parentElement;
        if (goldRow && !document.getElementById('afk-wh-allin')) {
            var mk = function (id, txt, tip, dir, style) {
                var b = document.createElement('button');
                b.id = id; b.type = 'button'; b.textContent = txt;
                b.title = tip; b.setAttribute('aria-label', tip);
                b.className = 'btn px-2 text-sm font-bold h-8 inline-flex items-center justify-center';
                b.setAttribute('style', style);
                b.addEventListener('click', function () { window.__afkWhGoldAll(dir); });
                return b;
            };
            // 圖示鈕(文字太佔位);沿用核心存入/取出鈕的配色,一眼看得出同組
            goldRow.appendChild(mk('afk-wh-allin', '📥', '金幣全部存入', 'in', 'background: linear-gradient(135deg, #0c4a5e 0%, #0e7490 28%, #0a3d4d 52%, #11657e 76%, #093440 100%); color: #a5f3fc; border-color: #0891b2;'));
            goldRow.appendChild(mk('afk-wh-allout', '📤', '金幣全部取出', 'out', 'background: linear-gradient(135deg, #6b2a10 0%, #b3490e 28%, #5a230e 52%, #9a3e0c 76%, #4a1d0c 100%); color: #fed7aa; border-color: #c2410c;'));
        }
        // 主分類下拉補 遺物/席琳遺骸(核心每次重繪都重建 select → 每次補)
        var sel = document.querySelector('select[onchange*="whSetFilter"]');
        if (sel && !sel.querySelector('option[value="relic"]')) {
            [['relic', '遺物'], ['remains', '席琳遺骸']].forEach(function (o) {
                var op = document.createElement('option');
                op.value = o[0]; op.textContent = o[1];
                sel.appendChild(op);
            });
        }
        if (sel && (_whFilter === 'relic' || _whFilter === 'remains')) sel.value = _whFilter;
        // 席琳遺骸+選了套裝名:依清單列 uid 反查實例 seteff 過濾(核心 whMatchFilter 只吃 id 看不到詞綴)
        if (_whFilter === 'remains' && _whSubFilter) {
            var w = loadWarehouse();
            var lists = [['wh-inv-list', (player && player.inv) || []], ['wh-store-list', (w && w.items) || []]];
            lists.forEach(function (pair) {
                var host = document.getElementById(pair[0]); if (!host) return;
                host.querySelectorAll('[data-tip-uid]').forEach(function (el) {
                    var uidv = el.getAttribute('data-tip-uid');
                    var it = pair[1].find(function (i) { return i && String(i.uid) === String(uidv); });
                    var g = it && it.seteff ? String(it.seteff).slice(0, 2) : '';
                    if (g !== String(_whSubFilter).slice(0, 2)) el.style.display = 'none';
                });
            });
        }
    }
    var _render = window.renderWarehouseNPC;
    window.renderWarehouseNPC = function () {
        // 📌 捲動保底:手機 PWA 上核心的「innerHTML 重繪→立刻恢復 scrollTop」會偏移(iOS 在版面
        //   還沒重算時設 scrollTop 可能被舊高度鉗制/錨定,玩家回報捲下去後每存一次往上跳一格),
        //   且本外掛 afterRender 又在核心恢復之後才補注入金幣鈕。這裡在「重繪+補注入都完成」後
        //   再恢復一次,並用 rAF 於版面計算完成後補一發。
        var c0 = document.getElementById('warehouse-window-content');
        var s0 = c0 ? c0.scrollTop : 0;
        var r = _render.apply(this, arguments);
        try { afterRender(); } catch (e) {}
        try {
            var c1 = document.getElementById('warehouse-window-content');
            if (c1 && s0 > 0) { c1.scrollTop = s0; requestAnimationFrame(function () { c1.scrollTop = s0; }); }
        } catch (e) {}
        return r;
    };

    try { console.log('[AFK-warehouse] hooks OK — 倉庫擴充(金幣全存取/遺物/席琳遺骸分類/只列可穿)已啟用。'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-warehouse.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-whbatch.js */
/* ==========================================================================
 * afk-whbatch.js — 倉庫批次存取(勾選 + 全選 + 一次搬完)
 *
 * 解決什麼:
 *   核心每搬「一件」都跑完整一輪 whTxnCommit ＝ saveGame() + saveWarehouse()
 *   (js/12:452/480),再加 renderTabs(true) + 整塊 innerHTML 重繪。倉庫幾千格時
 *   搬一件要等好幾百毫秒,要清空倉庫等於按幾千次、每次都等 → 實務上做不到。
 *
 * 作法(不改核心·全部走核心自己的交易保護):
 *   進「批次模式」後點清單=勾選(不搬移),按執行才一次搬完:
 *     whTxnSnapshot() → 迴圈搬 N 件 → whTxnCommit() 一次 → 重繪一次。
 *   這正是核心 whOneClickDeposit(js/12:393) 的既有模式,只是改由玩家勾選要搬哪些。
 *   ⚠️ 合併/uid 換發/廢品旗標/收集冊登錄/倉庫上限 全部逐條比照核心 whDeposit/whWithdraw,
 *      不自己另立規則(唯一差別:批次一律「整疊」搬,不看「數量」欄)。
 *
 * 為什麼要自己建 sig/uid 索引:
 *   核心 _whStackFind 是 Array.find(線性),單筆呼叫沒問題;批次 N 筆就是 O(N²) ——
 *   3477 格會做上百萬次 itemSig 字串組裝(實測會卡住幾秒)。這裡改「一次建 Map、邊搬邊更新」,
 *   查找結果與 _whStackFind 完全一致(同 sig 取最先出現的那格·排除 gw)。
 *
 * 🎚️ 預設「關」:它會改掉「點清單」原本的意思(原版點一下就直接搬走),不該在沒人要求時
 *   悄悄變更既有操作手感 → 要用的人自己到「🎚️ 外掛」打開。
 *   ⚠️ 寫法是「包核心函式型」(見 CLAUDE.md 契約):照樣安裝 wrapper、每次重繪才問 enabled(),
 *   關掉時把注入的 UI 收乾淨並透明放行原函式。所以開關即時生效、不必重新整理,
 *   smoke 也照樣看得到 hooks OK。
 *   ⚠️ register 必須排在第一次 enabled() 之前:AFK_TOGGLES.enabled() 找不到登錄項時
 *   預設值一律回 true(afk-toggles.js:39),先問就會把 def:false 問成 true。
 *
 * 優雅降級:缺任何核心倉庫函式就 console.warn 後安靜停用,不影響遊戲。
 * ========================================================================== */
(function () {
    'use strict';

    if (window.AFK_TOGGLES) AFK_TOGGLES.register({
        id: 'whbatch', name: '倉庫批次存取', group: '遊戲介面', def: false,
        desc: '倉庫可勾選、全選、一次搬完；開著的時候點清單是勾選，不會直接搬'
    });
    // 讀不到開關中樞 → 不啟用:預設關的偏好不可在讀不到設定時自作主張開啟(同 afk-notip)
    function on() { try { return !!window.AFK_TOGGLES && AFK_TOGGLES.enabled('whbatch'); } catch (e) { return false; } }

    // const 宣告的核心常數不掛 window(WH_MAX/WH_NO_STORE),只能以裸名取;取不到才用已知值兜底
    function core(name, fallback) { try { return eval(name); } catch (e) { return fallback; } }   // eslint-disable-line no-eval

    var NEED = ['renderWarehouseNPC', 'loadWarehouse', 'whTxnSnapshot', 'whTxnCommit',
        '_whStackAbsorb', '_whClearJunkState', 'itemSig', 'uid', 'renderTabs', 'updateUI'];
    for (var i = 0; i < NEED.length; i++) {
        if (typeof window[NEED[i]] !== 'function') {
            try { console.warn('[AFK-whbatch] 缺核心函式 ' + NEED[i] + ',倉庫批次存取停用。'); } catch (e) {}
            return;
        }
    }

    var _batch = false;           // 批次模式開關
    var selInv = {}, selWh = {};  // 已勾選的 uid(跨重繪保留;執行後清空)

    function n(o) { var c = 0; for (var k in o) if (o[k]) c++; return c; }
    function clear(o) { for (var k in o) delete o[k]; }
    function inTown() {
        try { return !!(typeof mapState !== 'undefined' && mapState.current && String(mapState.current).indexOf('town_') === 0); }
        catch (e) { return false; }
    }
    function noStore(id) { var L = core('WH_NO_STORE', []); return !!(L && L.indexOf && L.indexOf(id) >= 0); }
    function whMax() { var v = core('WH_MAX', 20000); return (typeof v === 'number' && v > 0) ? v : 20000; }
    function say(html) { try { if (typeof logSys === 'function') logSys(html); } catch (e) {} }

    // ── 搬移中的遮罩 ───────────────────────────────────────────────
    // 搬移本身很便宜(索引化的單趟掃描),貴的是**搬完之後把兩份清單整個重畫**——成本看的是
    // 「清單有幾列」而不是「搬了幾件」,所以只搬 10 件進一個 4,500 格的倉庫一樣慢。
    // 實測(真實存檔·背包 2000／倉庫 4500·CPU 4 倍節流≈中階手機)整趟 2.8 秒,其中
    // 重畫倉庫面板 1.22 秒、存檔 0.69 秒、重畫背包分頁 0.19 秒 —— 都是同步的,期間畫面完全不動。
    // 沒有便宜的加速法(要快得重寫核心的清單渲染成虛擬捲動),所以改成「先讓玩家知道在忙」。
    var BUSY_MIN_ROWS = 500;   // 要重畫的總列數;低於此在手機上也 100ms 內做完,跳個遮罩反而是閃一下
    function rowsAbout() {
        try { return ((player && player.inv) || []).length + ((loadWarehouse() || {}).items || []).length; }
        catch (e) { return 0; }
    }
    function busy(work) {
        if (rowsAbout() < BUSY_MIN_ROWS) { work(); return; }
        var el = document.createElement('div');
        el.id = 'afk-whb-busy';
        el.innerHTML = '<div>搬移中，請稍候…</div>';
        document.body.appendChild(el);
        // rAF 之後再 setTimeout(0):只用其中一個,同步的重活會跟這次插入合併進同一幀 → 遮罩根本沒被畫出來。
        requestAnimationFrame(function () {
            setTimeout(function () {
                try { work(); } finally { var e = document.getElementById('afk-whb-busy'); if (e) e.remove(); }
            }, 0);
        });
    }

    // ── sig 索引:等價於核心 _whStackFind(同 sig 取最先出現者·gw 永不合併) ──────
    function buildSigIdx(arr) {
        var m = {};
        for (var i = 0; i < arr.length; i++) {
            var it = arr[i];
            if (!it || it.gw) continue;
            var k = itemSig(it);
            if (!(k in m)) m[k] = it;
        }
        return m;
    }
    function findStack(idx, it) { return (it && !it.gw) ? (idx[itemSig(it)] || null) : null; }
    function addStack(idx, it) { if (it && !it.gw) { var k = itemSig(it); if (!(k in idx)) idx[k] = it; } }
    function uidSet(arr) { var s = {}; for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].uid != null) s[arr[i].uid] = 1; return s; }

    // ── 批次取出:倉庫 → 背包 ─────────────────────────────────────
    // ⚠️ 一律「掃來源陣列、比對勾選集合」,不可用 uid 當索引(uid → 物品):
    //    實測玩家倉庫存在「兩格共用同一個 uid」的既有損壞(4998 格裡 17 組)。uid 索引只留得下最後一格,
    //    另一格會連同數量一起被 filter 掉＝真實遺失(第一版就是這樣少了 35 件)。
    //    畫面上同 uid 的兩列都會一起打勾,語意就是兩格都要搬 → 逐格處理才對得上。
    function runWithdraw(uids) {
        if (!inTown()) { say('<span class="text-red-400">離開安全區後無法使用倉庫。</span>'); return; }
        var w = loadWarehouse();
        var snap = whTxnSnapshot();
        var sel = {};
        for (var s = 0; s < uids.length; s++) sel[uids[s]] = 1;
        var invIdx = buildSigIdx(player.inv || []);
        var invUids = uidSet(player.inv || []);
        var keep = [], moved = 0, ids = {};
        for (var i = 0; i < w.items.length; i++) {
            var it = w.items[i];
            if (!it || it.uid == null || !sel[it.uid]) { keep.push(it); continue; }
            // 比照核心 whWithdraw:uid 與背包撞號才換發;清掉廢品暫態旗標;併入同 sig 堆疊
            if (invUids[it.uid]) it.uid = uid();
            invUids[it.uid] = 1;
            _whClearJunkState(it);
            var stack = findStack(invIdx, it);
            if (stack) _whStackAbsorb(stack, it, (it.cnt || 1));
            else { player.inv.push(it); addStack(invIdx, it); }
            ids[it.id] = 1; moved++;
        }
        if (!moved) { say('<span class="text-slate-400">沒有可取出的物品。</span>'); return; }
        w.items = keep;
        if (!whTxnCommit(w, snap)) { refresh(); return; }
        // 🗡️🧰🏺 收集冊:比照核心,只有角色與倉庫都寫入成功才登錄
        for (var id in ids) {
            try { if (typeof registerEquipObtained === 'function') registerEquipObtained(id); } catch (e) {}
            try { if (typeof registerMiscObtained === 'function') registerMiscObtained(id); } catch (e) {}
            try { if (typeof registerRelicObtained === 'function') registerRelicObtained(id); } catch (e) {}
        }
        clear(selWh);
        refresh();
        say('<span class="text-amber-300 font-bold">批次取出：已取出 ' + moved + ' 格到背包。</span>');
    }

    // ── 批次存入:背包 → 倉庫 ─────────────────────────────────────
    function runDeposit(uids) {
        if (!inTown()) { say('<span class="text-red-400">離開安全區後無法使用倉庫。</span>'); return; }
        var w = loadWarehouse();
        var snap = whTxnSnapshot();
        var MAX = whMax();
        var sel = {};
        for (var s = 0; s < uids.length; s++) sel[uids[s]] = 1;
        var whIdx = buildSigIdx(w.items);
        var keep = [], moved = 0, full = false, skipNoStore = 0, skipLock = 0;
        var inv = player.inv || [];
        for (var j = 0; j < inv.length; j++) {
            var it = inv[j];
            if (!it || it.uid == null || !sel[it.uid] || full) { keep.push(it); continue; }
            if (noStore(it.id)) { skipNoStore++; keep.push(it); continue; }
            if (it.lock) { skipLock++; keep.push(it); continue; }          // 鎖定物品需先解鎖(同核心)
            if (window.__afkItemGuard && window.__afkItemGuard.blocked(it, 'store')) { skipLock++; keep.push(it); continue; }   // 🛡 物品保護：設定成不能存（2026-10-29）
            var stack = findStack(whIdx, it);
            if (!stack && w.items.length >= MAX) { full = true; keep.push(it); continue; }   // 滿了就停,其餘留在背包
            if (stack) _whStackAbsorb(stack, it, (it.cnt || 1));
            else { w.items.push(_whClearJunkState(it)); addStack(whIdx, it); }
            moved++;
        }
        if (!moved) {
            say(full ? '<span class="text-red-400">倉庫已滿（上限 ' + MAX + ' 格）。</span>'
                : '<span class="text-slate-400">沒有可存入的物品' + (skipNoStore ? '（' + skipNoStore + ' 項不可存入）' : '') + '。</span>');
            return;
        }
        player.inv = keep;
        if (!whTxnCommit(w, snap)) { refresh(); return; }
        clear(selInv);
        refresh();
        say('<span class="text-cyan-300 font-bold">批次存入：已存入 ' + moved + ' 格'
            + (full ? '（倉庫已滿，其餘未存入）' : '')
            + (skipNoStore ? '，' + skipNoStore + ' 項不可存入已略過' : '')
            + (skipLock ? '，' + skipLock + ' 項鎖定或受保護已略過' : '') + '。</span>');
    }

    function refresh() {
        try { renderTabs(true); } catch (e) {}
        try { updateUI(); } catch (e) {}
        try { renderWarehouseNPC(document.getElementById('interaction-content')); } catch (e) {}
    }

    // ── UI ────────────────────────────────────────────────────────
    function css() {
        if (document.getElementById('afk-whb-css')) return;
        var s = document.createElement('style'); s.id = 'afk-whb-css';
        s.textContent = [
            '#afk-whb-toggle.on{background:#0e7490 !important;color:#cffafe !important;border-color:#22d3ee !important;}',
            '.afk-whb-bar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;padding:5px 7px;',
            '  background:#0b1220;border:1px solid #334155;border-radius:7px;font-size:12px;color:#cbd5e1;}',
            '.afk-whb-bar button{background:#1e293b;border:1px solid #475569;color:#e2e8f0;border-radius:6px;',
            '  padding:3px 9px;font-size:12px;font-weight:bold;cursor:pointer;font-family:inherit;line-height:1.5;}',
            '.afk-whb-bar button:hover{background:#273449;}',
            '.afk-whb-bar button:disabled{opacity:.45;cursor:not-allowed;}',
            '.afk-whb-go{background:#0e7490 !important;border-color:#0891b2 !important;color:#cffafe !important;}',
            '.afk-whb-cnt{color:#fcd34d;font-weight:bold;}',
            /* 勾選框用 ::before 畫,不往幾千列插 DOM(重繪成本會直接翻倍) */
            '.afk-whb-mode [data-tip-uid]::before{content:"☐ ";color:#94a3b8;font-weight:bold;}',
            '.afk-whb-mode [data-tip-uid].afk-whb-on::before{content:"☑ ";color:#22d3ee;}',
            '.afk-whb-mode [data-tip-uid].afk-whb-on{background:rgba(14,116,144,.45) !important;border-color:#22d3ee !important;}',
            '.afk-whb-mode [data-tip-uid].afk-whb-no{opacity:.4;}',
            '.afk-whb-mode [data-tip-uid].afk-whb-no::before{content:"— ";}',
            /* 搬移中遮罩:蓋住整個畫面才擋得住「以為沒反應又多點幾下」 */
            '#afk-whb-busy{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;',
            '  background:rgba(2,6,23,.72);}',
            '#afk-whb-busy>div{padding:14px 22px;border-radius:10px;background:#0b1220;border:1px solid #0891b2;',
            '  color:#cffafe;font-size:15px;font-weight:bold;}'
        ].join('');
        (document.head || document.documentElement).appendChild(s);
    }

    // 這一列能不能搬(存入側:不可存倉的排除;取出側全部可搬)
    function rowItem(src, u) {
        try {
            if (src === 'wh') { var w = loadWarehouse(); return (w.items || []).find(function (x) { return x && String(x.uid) === String(u); }) || null; }
            return ((player && player.inv) || []).find(function (x) { return x && String(x.uid) === String(u); }) || null;
        } catch (e) { return null; }
    }

    function eachRow(host, fn) {
        if (!host) return;
        var rows = host.querySelectorAll('[data-tip-uid]');
        for (var i = 0; i < rows.length; i++) fn(rows[i], rows[i].getAttribute('data-tip-uid'));
    }

    function paint() {
        var pairs = [['wh-inv-list', selInv], ['wh-store-list', selWh]];
        for (var p = 0; p < pairs.length; p++) {
            var host = document.getElementById(pairs[p][0]); if (!host) continue;
            host.classList.toggle('afk-whb-mode', _batch);
            var sel = pairs[p][1];
            eachRow(host, function (row, u) { row.classList.toggle('afk-whb-on', !!sel[u]); });
        }
        bars();
    }

    // 存入側:不可存倉的列標成不可選(避免全選勾一堆搬不動的)
    function markNoStore() {
        var host = document.getElementById('wh-inv-list'); if (!host || !_batch) return;
        var inv = (player && player.inv) || [], map = {};
        for (var i = 0; i < inv.length; i++) if (inv[i] && inv[i].uid != null) map[inv[i].uid] = inv[i];
        eachRow(host, function (row, u) { var it = map[u]; if (it && noStore(it.id)) row.classList.add('afk-whb-no'); });
    }

    function selectAll(side) {
        var host = document.getElementById(side === 'wh' ? 'wh-store-list' : 'wh-inv-list');
        var sel = side === 'wh' ? selWh : selInv;
        eachRow(host, function (row, u) { if (!row.classList.contains('afk-whb-no')) sel[u] = 1; });
        paint();
    }

    function bars() {
        var defs = [
            { id: 'wh-inv-list', side: 'inv', sel: selInv, act: '存入', cls: 'afk-whb-go' },
            { id: 'wh-store-list', side: 'wh', sel: selWh, act: '取出', cls: 'afk-whb-go' }
        ];
        for (var i = 0; i < defs.length; i++) {
            var d = defs[i];
            var list = document.getElementById(d.id); if (!list) continue;
            var bar = document.getElementById('afk-whb-bar-' + d.side);
            if (!_batch) { if (bar) bar.remove(); continue; }
            if (!bar) {
                bar = document.createElement('div');
                bar.id = 'afk-whb-bar-' + d.side;
                bar.className = 'afk-whb-bar';
                list.parentNode.insertBefore(bar, list);
            }
            var listed = 0, selectable = 0;
            eachRow(list, function (row) { listed++; if (!row.classList.contains('afk-whb-no')) selectable++; });
            var cnt = n(d.sel);
            bar.innerHTML = '';
            var mk = function (txt, cls, on, dis) {
                var b = document.createElement('button');
                b.type = 'button'; b.textContent = txt; if (cls) b.className = cls;
                b.disabled = !!dis; b.addEventListener('click', on); bar.appendChild(b); return b;
            };
            mk('全選此清單 (' + selectable + ')', '', (function (side) { return function () { selectAll(side); }; })(d.side), !selectable);
            mk('清除', '', (function (sel) { return function () { clear(sel); paint(); }; })(d.sel), !cnt);
            var lab = document.createElement('span');
            // 面板抬頭寫的是「點倉庫物品＝取出」,批次模式下語意相反 → 沒勾東西時就地講清楚
            lab.innerHTML = cnt ? ('已勾 <span class="afk-whb-cnt">' + cnt + '</span> 格')
                : '<span style="color:#94a3b8;">點清單＝勾選（不會搬走）</span>';
            bar.appendChild(lab);
            mk('批次' + d.act + ' ▶', d.cls, (function (side, sel, act) {
                return function () {
                    var uids = []; for (var k in sel) if (sel[k]) uids.push(k);
                    if (!uids.length) return;
                    busy(function () { (side === 'wh' ? runWithdraw : runDeposit)(uids); });
                };
            })(d.side, d.sel, d.act), !cnt);
        }
    }

    // 批次模式下:點清單=勾選,不觸發核心的 whDeposit/whWithdraw(inline onclick 要用 capture 才擋得住)
    function bindList(host) {
        if (!host || host.dataset.afkWhb) return;
        host.dataset.afkWhb = '1';   // 容器每次重繪都換新的 → 旗標跟著消失,不會重複綁
        host.addEventListener('click', function (e) {
            if (!_batch) return;
            var cell = e.target && e.target.closest ? e.target.closest('[data-tip-uid]') : null;
            if (!cell || !host.contains(cell)) return;
            e.preventDefault(); e.stopPropagation();
            if (e.stopImmediatePropagation) e.stopImmediatePropagation();
            if (cell.classList.contains('afk-whb-no')) return;   // 不可存倉的列不給勾
            var sel = cell.getAttribute('data-tip-src') === 'wh' ? selWh : selInv;
            var u = cell.getAttribute('data-tip-uid');
            if (sel[u]) delete sel[u]; else sel[u] = 1;
            cell.classList.toggle('afk-whb-on', !!sel[u]);
            bars();
        }, true);
    }

    function injectToggle() {
        var anchor = document.querySelector('button[onclick*="sortWarehouse"]');
        if (!anchor || document.getElementById('afk-whb-toggle')) return;
        var b = document.createElement('button');
        b.id = 'afk-whb-toggle';
        b.type = 'button';
        b.textContent = '🗂️ 批次';
        b.className = 'btn px-4 text-sm font-bold h-8 inline-flex items-center justify-center';
        b.title = '批次模式：點清單只勾選不搬移，勾完按「批次存入／取出」一次搬完（整疊）。搬幾百格也只存檔一次，比一件一件點快得多。';
        b.setAttribute('style', 'background: linear-gradient(135deg, #164e63 0%, #0e7490 28%, #0c3f52 52%, #0891b2 76%, #082f3d 100%); color: #cffafe; border-color: #06b6d4;');
        if (_batch) b.classList.add('on');
        b.addEventListener('click', function () {
            _batch = !_batch;
            if (!_batch) { clear(selInv); clear(selWh); }
            b.classList.toggle('on', _batch);
            paint(); markNoStore(); bars();
        });
        anchor.parentNode.insertBefore(b, anchor.nextSibling);
    }

    // 開關關掉(或玩家在面板上關掉)→ 收乾淨注入的 UI,讓倉庫回到原版:點一下就直接搬
    function teardown() {
        _batch = false; clear(selInv); clear(selWh);
        var t = document.getElementById('afk-whb-toggle'); if (t) t.remove();
        ['afk-whb-bar-inv', 'afk-whb-bar-wh'].forEach(function (id) { var b = document.getElementById(id); if (b) b.remove(); });
        ['wh-inv-list', 'wh-store-list'].forEach(function (id) {
            var h = document.getElementById(id); if (!h) return;
            h.classList.remove('afk-whb-mode');
            eachRow(h, function (row) { row.classList.remove('afk-whb-on'); row.classList.remove('afk-whb-no'); });
        });
    }

    function afterRender() {
        if (!document.getElementById('wh-inv-list')) return;   // 倉庫面板不在畫面上
        if (!on()) { teardown(); return; }                     // 🎚️ 關掉＝透明放行原版行為
        css();
        injectToggle();
        bindList(document.getElementById('wh-inv-list'));
        bindList(document.getElementById('wh-store-list'));
        markNoStore();
        paint();
    }

    var _render = window.renderWarehouseNPC;
    window.renderWarehouseNPC = function () {
        var r = _render.apply(this, arguments);
        try { afterRender(); } catch (e) { try { console.warn('[AFK-whbatch] afterRender', e); } catch (e2) {} }
        return r;
    };

    // 已在檔頭 register(必須早於第一次 enabled(),見檔頭說明)
    try { console.log('[AFK-whbatch] hooks OK — 倉庫批次存取已掛上（預設關，於「🎚️ 外掛」開啟）。'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-whbatch.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
