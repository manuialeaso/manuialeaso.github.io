/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-mobile.js, afk-uiscale.js, afk-backnav.js, afk-battlehud.js, afk-mapbar.js, afk-mobile-scale.js, afk-nozoom.js, afk-noptr.js, afk-statusicon.js, afk-petui.js, afk-slotinfo.js, afk-loadslots.js, afk-dex.js, afk-illufix.js */
;try{/*@ afk-mobile.js */
/**
 * afk-mobile.js — 手機薄殼（2026-07 重寫）
 *
 * 背景：上游 v3.5 手機版面已改成「流動式」——#app-stage 由 CSS position:fixed;inset:0 填滿視窗、
 *   內層三欄 flex 隨視窗自然縮成單欄。手機版面「內部」直接用上游原版，不再覆寫（舊版整包覆寫會與
 *   上游新 app-stage 打架、把版面弄爛）。
 *
 * 這支只做兩件「外殼」層的事，不動版面結構：
 *   1. 手機幾何下的彈窗/浮動窗讓位（頂端讓開橫幅、底部讓開自製導覽列）。
 *      🚨 橫幅量測與「主畫面讓位」已搬去 afk-banner.js（基礎設施、不可被關）——本支是可被玩家關掉的
 *      外掛，讓位跟著它一起消失會讓平板玩家(關掉手機版面換三欄)整個頂端被橫幅蓋住（2026-07-23 回報）。
 *      本支只讀 --orig-bar-h / AFK_BANNER，不再自己量。
 *   2. 提供 window.__afkm.isMobile（afk-offline 等沿用）。
 */
(function () {
    'use strict';
    if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('mobile')) return;   // 🎚️ 外掛開關

    function detectMobile() {
        if (document.documentElement.dataset.mobileShell === 'unified') return innerWidth <= 820 || (innerWidth <= 1024 && innerHeight <= 520 && matchMedia('(pointer: coarse)').matches);
        try {
            return (matchMedia && matchMedia('(pointer:coarse)').matches) ||
                /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') ||
                (window.innerWidth || 9999) <= 820;
        } catch (e) { return false; }
    }

    // 上游全螢幕彈窗/浮動窗的「安全區」讓位：頂端讓開橫幅(--orig-bar-h)、底部讓開底部導覽(--m-nav-h)。
    //   --orig-bar-h 由 afk-banner 量測寫入、--m-nav-h 由本外掛量測寫入(無橫幅/無導覽時為 0px → 規則等同不動)，公式一律：
    //   可用高度 = 100dvh - var(--orig-bar-h) - var(--m-nav-h)。新的被蓋案例優先併進下面 ①~④ 的清單，別另立公式。
    // 上游手機版把彈窗分兩型(css/style.css 手機 media query)：
    //   A. 頂端錨定 top:8px + height:calc(100dvh-16px) 的浮動窗(倉庫/道具詳情/城鎮互動)
    //   B. flex 置中容器 + 內卡 max-height:calc(100dvh-16px)(自動賣出/各圖鑑/收藏/潘朵拉寶箱…)
    //   兩型的 100dvh 都不知道橫幅與導覽 → A 型改 top/height，B 型改容器 padding + 內卡 max-height。
    //   ⚠ B 型光改容器 padding 不夠：內卡比 padding 後的剩餘空間高時，flex 置中會「上下均分溢出」，
    //     頂端照樣鑽進橫幅底下(自動賣出規則的標題/Close 被蓋就是這樣來的)——必須同時壓內卡 max-height。
    // 彈窗清單由 afk-banner 單一維護(桌機幾何那組規則也吃同一份)；本支只在手機幾何下重用。
    //   (afk-banner 不可被停用，正常一定拿得到；取不到時退成不匹配任何元素的選擇器，避免產出無效 CSS)
    var MODAL_HOSTS = (window.AFK_BANNER && AFK_BANNER.MODAL_HOSTS) || '#afk-no-such-element';
    var MODAL_BOXES = (window.AFK_BANNER && AFK_BANNER.MODAL_BOXES) || '#afk-no-such-element';
    // 上游 css/style.css「手機版面」那條 media query 的原文條件。凡是要覆寫上游手機規則的，都必須包進同一條——
    //   本檔 detectMobile() 只要 pointer:coarse 就算手機，範圍比它大(觸控平板在我們眼中是手機、在上游眼中是桌機)，
    //   裸寫 body.m-mobile:not(.m-unified) 會讓平板拿到「我們的手機規則 + 上游的桌機幾何」的混搭版。
    var MOBILE_GEOM_MQ = '(max-width: 768px), (max-height: 520px) and (pointer: coarse)';
    var _styleInjected = false;
    function ensureOffsetStyle() {
        if (_styleInjected) return; _styleInjected = true;
        var st = document.createElement('style');
        st.id = 'afk-mobile-bar-offset';
        // 主畫面(#app-stage/#creation-screen/#game-screen)的橫幅讓位在 afk-banner，這裡只補手機幾何專屬的部分。
        st.textContent =
            // 🆕 卡片式選角面板 #load-select-panel(手機)本身 position:absolute;inset:0;overflow:auto;min-height:100dvh，
            //   但它在被橫幅讓位縮短的 #creation-screen 內 → min-height:100dvh 比容器高 → creation-screen 也被迫捲，
            //   兩層巢狀捲動打架＝滾一下就卡住(使用者回報)。把它的 min-height 改成剛好=讓位後可視高度 → 只剩它單層捲。
            'body.m-mobile:not(.m-unified) #load-select-panel:not(.hidden){ min-height: calc(100dvh - var(--orig-bar-h, 0px)) !important; overscroll-behavior: contain !important; }\n'
            // 選角面板顯示時，讓外層 #creation-screen 完全不捲(它自己會捲)→ 只剩 panel 單層捲，不再兩層打架卡住。
            + 'body.m-mobile:not(.m-unified) #creation-screen:has(#load-select-panel:not(.hidden)){ overflow: hidden !important; }\n'
            //   ① 置中類 Tailwind modal(.fixed.inset-0·flex 置中)：padding 把置中內容夾進安全區(遊戲畫面容器用 id 非這組 class，不受影響)。
            + 'body.m-mobile:not(.m-unified) .fixed.inset-0{ padding-top: var(--orig-bar-h, 0px); padding-bottom: var(--m-nav-h, 0px); }\n'
            //   ② A 型·頂端錨定的浮動窗(倉庫/道具詳情/黑市·NPC)：核心手機把它們釘 top:8px + 100dvh 高、無視橫幅與導覽
            //      (這幾個 z-index 都低於 #m-nav → 底段整條被導覽蓋住、內層捲到底也看不到)。
            //      ⚠ 核心是 #id !important 規則，:is(.class) 特異度壓不過(倉庫踩過)，必須用「實際 id」選擇器才蓋得掉。
            //      🚨 必須跟上游「手機幾何」同一條 media query：這三個窗的 top:8px/transform:none 是上游寫在
            //      (max-width:768px),(max-height:520px) and (pointer:coarse) 裡的。而本檔的 detectMobile() 只要
            //      pointer:coarse 就算手機 → 平板(寬 > 768 的觸控裝置)會拿到「我們的 top:8px」卻沒有上游的
            //      transform:none，殘留的 translate(-50%,-50%) 把整個視窗往上推半個身高(實測 top 到 -211~-489，
            //      上半截整個跑出畫面)。加上這層 media query，寬螢幕就乖乖走下面的桌機幾何。
            + '@media ' + MOBILE_GEOM_MQ + '{\n'
            + '  body.m-mobile:not(.m-unified) #warehouse-window-frame, body.m-mobile:not(.m-unified) #item-modal:not(.hidden), body.m-mobile:not(.m-unified) #town-interaction-container:not(.hidden){ top: calc(8px + var(--orig-bar-h, 0px)) !important; height: calc(100dvh - 16px - var(--orig-bar-h, 0px) - var(--m-nav-h, 0px)) !important; }\n'
            + '}\n'
            //   ③ B 型·置中彈窗容器(含內聯 position:fixed 與 .fixed.inset-0 兩種都有的)：padding 夾安全區 + 內卡壓 max-height。
            + 'body.m-mobile:not(.m-unified) :is(' + MODAL_HOSTS + '){ padding-top: calc(var(--orig-bar-h, 0px) + 8px) !important; padding-bottom: calc(var(--m-nav-h, 0px) + 8px) !important; }\n'
            // 手機橫拿（高度 ≤520px，玩家 2026-10-31 14:11）：「冒險地圖」標題列兩排大按鈕吃掉一半高度、把戰場擠到熱鍵底下 → 縮成一排小按鈕
            + '@media (orientation: landscape) and (max-height: 520px){'
            + 'body.m-mobile:not(.m-unified) #map-view-panel>.panel-header{display:flex !important;align-items:center !important;padding:3px 8px !important;flex-wrap:nowrap !important;gap:8px !important;min-height:38px !important;height:auto !important;flex:0 0 auto !important;}'
            + 'body.m-mobile:not(.m-unified) #map-view-panel>.panel-header>span:first-child{font-size:14px !important;white-space:nowrap !important;gap:6px !important;}'
            + 'body.m-mobile:not(.m-unified) #map-view-panel>.panel-header>div{display:flex !important;flex-wrap:nowrap !important;gap:6px !important;width:auto !important;flex:1 1 auto !important;justify-content:flex-end !important;}'
            + 'body.m-mobile:not(.m-unified) #map-view-panel>.panel-header>div>:is(button,select,span){padding:2px 8px !important;font-size:13px !important;min-height:0 !important;height:30px !important;width:auto !important;min-width:0 !important;flex:0 1 auto !important;}'
            + '}\n'
            + 'body.m-mobile:not(.m-unified) :is(' + MODAL_BOXES + '){ max-height: calc(100dvh - var(--orig-bar-h, 0px) - var(--m-nav-h, 0px) - 16px) !important; }\n'
            //   ④ transform 置中的裝備視窗「獨立模式」：中心對齊安全區中線、封頂高度。
            //      ⚠ 必須排除嵌入模式(.equipment-window-embedded·js/19 init 就掛上、現行永遠嵌入)：嵌入時 frame 由 JS 內聯
            //        top:0 對齊 host，這裡的 top !important 會壓過內聯值把 12 格整個往下推出安全區(踩過)。
            + 'body.m-mobile:not(.m-unified) #equipment-window:not(.equipment-window-embedded) .equipment-window-frame{ top: calc(50% + var(--orig-bar-h, 0px) / 2 - var(--m-nav-h, 0px) / 2) !important; max-height: calc(100dvh - 16px - var(--orig-bar-h, 0px) - var(--m-nav-h, 0px)) !important; }\n'
            //   ④' 桌機/平板幾何(寬 ≥769 且高 ≥521)的彈窗讓位在 afk-banner.js——那組不可隨本外掛被關掉。
            //      ③④ 只掛 body.m-mobile:not(.m-unified)，是手機幾何專屬。
            //   ⑤ 右欄分頁(統計/道具/收藏…)：核心手機把 #tab-content-panel 設固定高+內層 overflow-auto，與外層 #game-screen 捲動疊成「雙捲軸」。
            //      讓分頁內容順流展開→只由 #game-screen 單層捲動(與 左/中 欄一致)；黏頂的 #mobile-vitals/分頁列照舊固定。
            //      ⚠ 必須排除 .equipment-panel-host：「裝備」分頁是核心的「嵌入式裝備視窗」(js/19)——#equipment-window 以
            //        position:fixed 蓋在 #tab-content-panel 的視窗座標上，依賴 host 有明確高度(--equipment-panel-height)。
            //        這條 auto 高度與那條同特異度、本檔較晚載入會蓋掉它 → host 塌掉、12 格裝備框整個錯位(踩過)。
            //      🚨 整組必須跟上游「手機幾何」同一條 media query：這裡把分頁攤平、交給 #game-screen 單層捲，
            //        而 #game-screen 的 overflow-y:auto 是上游寫在該 media query 裡的。平板(觸控·寬>768)在
            //        detectMobile() 眼中是手機、在上游眼中是桌機 → 內層被這裡關掉捲動、外層又還是不捲的桌機三欄，
            //        兩層都不捲＝道具/防具/設定分頁超出的部分永遠看不到也滑不到(2026-07-25 平板玩家回報)。
            + '@media ' + MOBILE_GEOM_MQ + '{\n'
            + '  body.m-mobile:not(.m-unified) #tab-content-panel:not(.equipment-panel-host){ height: auto !important; min-height: 0 !important; overflow: visible !important; }\n'
            + '  body.m-mobile:not(.m-unified) #tab-content-panel:not(.equipment-panel-host) > .ability-window-tab, body.m-mobile:not(.m-unified) #tab-content-panel:not(.equipment-panel-host) > [id^="tab-"]{ height: auto !important; overflow: visible !important; }\n'
            //      ⚠ 背包條列式(afk-invlist)把 .classic-inventory-viewport 設成自己的捲動容器(overflow:auto+overscroll contain),
            //        分頁流式化後它 height 撐開、沒東西可捲 → 手勢在它身上被 contain 擋死、不鏈給 #game-screen=整頁滑不動。
            //        手機流式下退回普通元素,由 #game-screen 單層捲動(桌機/平板不受影響,invlist 原規則照舊)。
            //        touch-action 用 manipulation 不用 auto:捲動權限跟 auto 一樣,但這裡帶 !important,寫 auto 會把
            //        afk-nozoom 的「不雙擊放大」在背包整片打回來(玩家連點道具時整頁被放大)。
            + '  body.m-mobile:not(.m-unified) #tab-content-panel:not(.equipment-panel-host) .classic-inventory-shell{ height: auto !important; }\n'
            + '  body.m-mobile:not(.m-unified) #tab-content-panel:not(.equipment-panel-host) .classic-inventory-viewport{ height: auto !important; overflow: visible !important; overscroll-behavior: auto !important; touch-action: manipulation !important; }\n'
            + '}\n'
            //   ⑥ 內層捲動區的 iOS 觸控三件套：溢出量小時沒有這組會「滑不動」(觸控被外層吃掉·afk-invlist 踩過同一雷)；
            //      overscroll-behavior:contain 同時擋「捲到底把後面的遊戲畫面一起帶著捲」的連鎖(雙層捲軸打架)。
            + 'body.m-mobile:not(.m-unified) :is(.classic-skill-grid-scroll, #warehouse-window-content, #interaction-content, .as-box, #combat-log, #sys-log, #card-book-body, #equip-book-body, #misc-book-body, #relic-book-body, #modal-compare, #item-modal > div:not(#modal-compare)){ -webkit-overflow-scrolling: touch; touch-action: pan-y pinch-zoom; overscroll-behavior: contain; }\n'
            //      ⚠ 一定要帶 pinch-zoom:只寫 pan-y 會連「兩指捏合縮放」一起關掉(捏合被算在 touch-action 的許可清單裡),
            //        玩家在倉庫/裝備比對裡放大不了(回報過)。要擋的只是單指原生捲動打架,不是縮放。
            //   ⑥b 道具視窗說明文字:卡片是 .panel(flex 直欄),上游手機 CSS 給 #modal-item-desc 設 min-height:0
            //      = 允許縮到比內容矮 → 文字被壓扁溢出畫在按鈕底下(裝備比對開啟時最明顯)。鎖 flex-shrink,
            //      內容撐開改由外層卡片(上游 overflow-y:auto)捲動。寫這裡不動上游 css,同步原版也不會丟。
            + 'body.m-mobile:not(.m-unified) #modal-item-desc{ flex: 0 0 auto !important; }\n'
            //   ⑦ 嵌入式裝備視窗:body 層級 fixed 圖層,原生捲動鏈走 DOM 祖先碰不到 #game-screen(手指拖 12 格區=划不動)。
            //      touch-action:none 關掉原生捲動(免 iOS 對 body 橡皮筋),垂直拖曳由 bindEquipTouchScroll 轉發給 #game-screen。
            + 'body.m-mobile:not(.m-unified) #equipment-window.equipment-window-embedded:not(.hidden){ touch-action: pinch-zoom; }\n'
            //   ⑦b 上游 floating-ui.css 給裝備框/倉庫框寫死 touch-action:none(桌機用來讓滑鼠拖曳視窗不被瀏覽器搶手勢)。
            //      祖先只要有一層不允許捏合,整個子樹就縮放不了 → 手機在倉庫裡怎麼捏都沒反應。改成 pinch-zoom:
            //      單指原生捲動照舊關著(拖曳視窗邏輯不受影響),只把兩指縮放放行。
            + 'body.m-mobile:not(.m-unified) :is(.equipment-window-frame, .warehouse-window-frame){ touch-action: pinch-zoom !important; }\n'
            // 登入頁：上游用「絕對定位藝術舞台」——#main-menu(top:31%) 與 #login-meta-layer(版權·pin bottom:4%) 各自絕對定位。
            //   我方往 #main-menu 注入了掉落查詢/小百科/外掛框後它變很高 → 蓋到底部版權層(文字重疊·使用者回報)。
            //   手機改成「流式堆疊」(DOM 序 title→menu→meta 自然由上而下排)，不再重疊；藝術背景圖 absolute inset:0 照樣鋪滿。
            + 'body.m-mobile:not(.m-unified) #login-art-stage{ height:auto !important; min-height:100dvh; aspect-ratio:auto !important; display:flex !important; flex-direction:column !important; justify-content:flex-start !important; }\n'
            + 'body.m-mobile:not(.m-unified) #login-title-layer, body.m-mobile:not(.m-unified) #main-menu, body.m-mobile:not(.m-unified) #login-meta-layer{ position:static !important; left:auto !important; right:auto !important; top:auto !important; bottom:auto !important; width:auto !important; transform:none !important; }\n'
            + 'body.m-mobile:not(.m-unified) #login-title-layer{ margin-top:14px; }\n'
            + 'body.m-mobile:not(.m-unified) #login-meta-layer{ margin:10px auto 18px !important; text-align:center; }';
        (document.head || document.documentElement).appendChild(st);
    }

    // 選角畫面（手機直式）：#load-art-stage 是 overflow:hidden 的固定高（1040px）舞台，動作鈕區
    //   #load-action-panel 絕對定位在 top:854px；選到「有角色」的槽時鈕會變成 4 顆全寬（進入/匯出/刪除/返回）
    //   ＝222px 高 → 底端 1076px 超出舞台，最後一顆「返回」被裁掉一截。鈕數隨選中槽狀態變動，
    //   所以用量測撐高（min-height 壓得過 CSS 的 height）而不是寫死一個新高度，上游日後增減鈕也不會再壞。
    var LOAD_STAGE_PAD = 16;                                        // 撐高後留給底部的呼吸空間
    var LOAD_MOBILE_MQ = '(max-width: 600px) and (orientation: portrait)';   // 與 css/style.css 那條手機選角規則同條件
    var _loadMQ = null, _loadRO = null;
    function fitLoadStage() {
        var stage = document.getElementById('load-art-stage');
        var panel = document.getElementById('load-action-panel');
        if (!stage || !panel) return;
        if (!_loadMQ) { try { _loadMQ = matchMedia(LOAD_MOBILE_MQ); } catch (e) { return; } }
        if (!_loadMQ.matches) { stage.style.minHeight = ''; return; }   // 桌機是 aspect-ratio 版面，不可干預
        stage.style.minHeight = (panel.offsetTop + panel.offsetHeight + LOAD_STAGE_PAD) + 'px';
    }
    function watchLoadStage() {
        var panel = document.getElementById('load-action-panel');
        if (!panel) return;
        fitLoadStage();
        if (_loadRO || typeof ResizeObserver !== 'function') return;
        try { _loadRO = new ResizeObserver(fitLoadStage); _loadRO.observe(panel); } catch (e) {}
    }

    // body.m-mobile:not(.m-unified)：只是「現在是手機」的標記（afk-toast/mobname/diag/skin/training/dograce 靠它做各自的
    //   手機 QoL，如 toast 只手機顯示、怪名換行）。本外掛只設這個 class，不再掛任何版面覆寫 CSS。
    function syncMobileClass() {
        if (!document.body) return;
        document.body.classList.toggle('m-mobile', detectMobile());
    }

    function run() {
        syncMobileClass();
        ensureOffsetStyle();
        watchLoadStage();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
    else run();
    window.addEventListener('resize', function () { syncMobileClass(); fitLoadStage(); });

    // ── 底部導覽列 + 浮動日誌（手機外殼）─────────────────────────
    // 上游手機把三欄（#col-left 狀態/隊伍/技能、#col-center 戰鬥/地圖/日誌、#col-right 背包分頁）直向堆疊。
    //   底部導覽一次只顯示一欄；日誌（#log-row 含戰鬥/系統）拆進浮動面板、由「📜 日誌」開關（不佔戰鬥視圖）。
    //   純「顯示/隱藏整欄 + 補滿寬 + 搬日誌」，不動欄「內部」排版 → 與上游版面相容；離開遊戲/桌機一律還原。
    var VIEWS = [
        { id: 'center', label: '⚔️ 戰鬥' },
        { id: 'left', label: '👥 隊伍' },
        { id: 'right', label: '🎒 背包' },
        { id: 'log', label: '📜 日誌' },
        { id: 'logout', label: '🚪 登出' }   // 特判：不是切欄，而是跳確認窗→存檔→回首頁
    ];
    var _navStyled = false;
    function ensureNavStyle() {
        if (_navStyled) return; _navStyled = true;
        var css = [
            'body:not(.m-mobile) #m-nav,body:not(.m-mobile) #m-log-sheet{display:none !important;}',
            'body.m-mobile:not(.m-unified) #m-nav{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:9600;background:#0f172a;border-top:1px solid #334155;padding-bottom:env(safe-area-inset-bottom,0px);}',
            'body.m-mobile:not(.m-unified) #m-nav .m-nav-btn{flex:1;background:transparent;border:none;color:#94a3b8;font-size:12px;font-weight:600;padding:10px 2px;cursor:pointer;}',
            'body.m-mobile:not(.m-unified) #m-nav .m-nav-btn.on{color:#38bdf8;background:rgba(56,189,248,.08);}',
            // 一次只顯示一欄，補滿寬（覆寫上游 col 固定寬）
            'body.m-mobile:not(.m-unified) #col-left,body.m-mobile:not(.m-unified) #col-center,body.m-mobile:not(.m-unified) #col-right{display:none !important;width:100% !important;max-width:none !important;}',
            'body.m-mobile:not(.m-unified).mview-left #col-left{display:flex !important;}',
            'body.m-mobile:not(.m-unified).mview-center #col-center{display:flex !important;}',
            'body.m-mobile:not(.m-unified).mview-right #col-right{display:flex !important;}',
            // 底部讓位：--m-nav-h=導覽實測高度(含 iPhone safe-area 的 env padding；量測見 applyNavH)。
            //   寫死 60px 在實機 iPhone 會不夠(導覽 ~59px + home 條 safe-area ~34px)→ 清單最後一兩列被蓋。
            'body.m-mobile:not(.m-unified) #game-screen{padding-bottom:calc(8px + var(--m-nav-h,0px)) !important;}',
            // 核心補跑進度條釘在畫面底部 18px、z-index 只有 90 → 手機會整條躲在導覽列(9600)底下看不到。
            'body.m-mobile:not(.m-unified) #ff-progress-indicator{bottom:calc(10px + var(--m-nav-h,0px)) !important;}',
            // 浮動日誌面板
            'body.m-mobile:not(.m-unified) #m-log-sheet{display:none;position:fixed;left:0;right:0;bottom:var(--m-nav-h,0px);height:46vh;z-index:9500;background:#0b1222;border-top:2px solid #475569;box-shadow:0 -10px 30px rgba(0,0,0,.6);flex-direction:column;}',
            'body.m-mobile:not(.m-unified).mlog-open #m-log-sheet{display:flex;}',
            'body.m-mobile:not(.m-unified) #m-log-hd{display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border-bottom:1px solid #334155;color:#cbd5e1;font-weight:700;flex:0 0 auto;}',
            'body.m-mobile:not(.m-unified) #m-log-hd button{background:#1e293b;border:1px solid #334155;color:#e2e8f0;border-radius:6px;padding:2px 12px;cursor:pointer;}',
            'body.m-mobile:not(.m-unified) #m-log-body{flex:1;overflow:auto;padding:6px;min-height:0;}',
            'body.m-mobile:not(.m-unified) #m-log-body #log-row{flex-direction:column !important;height:100%;gap:0;}',
            // 像 main：一次只顯示一個日誌（戰鬥/系統），由標題列 ⇆ 切換
            'body.m-mobile:not(.m-unified) #m-log-body #combat-log-panel,body.m-mobile:not(.m-unified) #m-log-body #syslog-panel{height:100% !important;flex:1 1 100% !important;min-height:0;}',
            'body.m-mobile:not(.m-unified).mlog-sys #m-log-body #combat-log-panel{display:none !important;}',
            'body.m-mobile:not(.m-unified):not(.mlog-sys) #m-log-body #syslog-panel{display:none !important;}',
            'body.m-mobile:not(.m-unified) #m-log-hd .m-log-sw{background:#1e293b;border:1px solid #334155;color:#7dd3fc;border-radius:6px;padding:2px 10px;margin-right:6px;cursor:pointer;}',
            // 從系統日誌點 NPC 名字彈出的選單（叫賣/嘲諷、擊殺密語）：核心給的 z-index 只有 260/261，
            //   而日誌在手機被搬進 fixed 的 #m-log-sheet(9500) → 選單掛在 body 上、開了卻整個被面板蓋住，
            //   玩家看到「點名字沒反應」；再點一下想試試看，那一下反而觸發核心的 document 關閉器把它關掉。
            //   拉到面板與導覽列之上（仍低於登出遮罩，不會壓到逃生門）。
            'body.m-mobile:not(.m-unified) .wandering-shout-menu,body.m-mobile:not(.m-unified) .wandering-taunt-menu,body.m-mobile:not(.m-unified) .pvp-kill-whisper-menu{z-index:9700 !important;max-height:60vh;overflow-y:auto;}',
            // 登出確認視窗（自製，取代原生 confirm）
            // 容器頂端讓開橫幅、底部讓開自製導覽列(公式同本檔其他彈窗)；內卡再壓 max-height:100%——
            //   只改容器 padding 不夠：內卡比剩餘空間高時 flex 置中會「上下均分溢出」，頂端照樣鑽進橫幅底下。
            //   內卡的 100% 是相對容器「內容框」(已扣掉上面兩者)，不必重寫一次 100dvh 的算式，橫幅高度變了也自動跟上。
            '#m-logout-modal{display:none;position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:99998;background:rgba(2,6,23,0.7);align-items:center;justify-content:center;padding:24px 24px calc(24px + var(--m-nav-h,0px));}',
            '#m-logout-modal.open{display:flex;}',
            '#m-logout-card{display:flex;flex-direction:column;max-height:100%;width:min(520px,94vw);background:#0f172a;border:1px solid #334155;border-radius:12px;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.6);}',
            '#m-logout-card>*{flex:none;}',   // 卡片一縮，只准角色清單縮（下面那條 flex:0 1 auto），訊息與按鈕維持原樣
            '#m-logout-msg{color:#e2e8f0;font-size:15px;line-height:1.7;text-align:center;margin-bottom:18px;}',
            // 切換角色清單：兩欄，格數多(16 格)時自己捲，不要把整張卡片撐爆
            '#m-logout-roster-t{color:#94a3b8;font-size:12px;margin-bottom:6px;}',
            '#m-logout-card #m-logout-slots{flex:0 1 auto;min-height:0;display:grid;grid-template-columns:1fr 1fr;gap:6px;align-content:start;overflow-y:auto;margin-bottom:16px;padding-bottom:2px;}',
            '#m-logout-hr{border:none;border-top:1px solid #334155;margin:0 0 16px;}',
            '.m-logout-slot{display:flex;align-items:center;gap:6px;min-width:0;background:#1e293b;border:1px solid #334155;border-radius:8px;padding:6px 8px;}',
            '.m-logout-slot-n{flex:1;min-width:0;color:#e2e8f0;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
            '.m-logout-slot-go{flex:none;background:#334155;border:1px solid #475569;color:#cbd5e1;border-radius:6px;padding:3px 9px;font-size:12px;font-family:inherit;cursor:pointer;touch-action:manipulation;}',
            '.m-logout-slot-go:active{background:#475569;}',
            '.m-logout-slot-cur{flex:none;color:#38bdf8;font-size:12px;font-weight:bold;}',
            '#m-logout-btns{display:flex;gap:10px;}',
            '#m-logout-btns button{flex:1;padding:11px;border-radius:8px;font-size:15px;font-weight:bold;cursor:pointer;font-family:inherit;border:1px solid #334155;touch-action:manipulation;}',
            '#m-logout-cancel{background:#1e293b;color:#cbd5e1;}',
            '#m-logout-cancel:active{background:#334155;}',
            '#m-logout-ok{background:#b45309;color:#fff;border-color:#d97706;}',
            '#m-logout-ok:active{background:#92400e;}',
            // 登出遮罩：按確定後立刻蓋住，撐過 reload 重開機那幾秒
            '#m-logout-overlay{position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:100000;background:#020617;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;}',
            '#m-logout-overlay-spin{width:38px;height:38px;border:3px solid #334155;border-top-color:#f59e0b;border-radius:50%;animation:m-logout-spin 0.8s linear infinite;}',
            '#m-logout-overlay-txt{color:#e2e8f0;font-size:15px;letter-spacing:0.5px;}',
            '@keyframes m-logout-spin{to{transform:rotate(360deg);}}'
        ].join('\n');
        var st = document.createElement('style'); st.id = 'afk-mobile-nav-style'; st.textContent = css;
        (document.head || document.documentElement).appendChild(st);
    }

    // 浮動日誌：把 #log-row 搬進面板（記原始父層供還原）
    var _logHome = null;
    function ensureLogSheet() {
        var sheet = document.getElementById('m-log-sheet');
        if (!sheet) {
            sheet = document.createElement('div'); sheet.id = 'm-log-sheet';
            sheet.innerHTML = '<div id="m-log-hd"><span id="m-log-title">📜 戰鬥／系統日誌</span><span style="display:flex;align-items:center;"><button type="button" class="m-log-sw">⇆ 切換</button><button type="button" id="m-log-close">✕ 關閉</button></span></div><div id="m-log-body"></div>';
            document.body.appendChild(sheet);
            sheet.querySelector('#m-log-close').addEventListener('click', closeLog);
            sheet.querySelector('.m-log-sw').addEventListener('click', switchLog);
        }
        return sheet;
    }
    function moveLogToSheet() {
        var row = document.getElementById('log-row'); if (!row) return;
        var body = ensureLogSheet().querySelector('#m-log-body');
        if (row.parentNode !== body) { if (!_logHome) _logHome = row.parentNode; body.appendChild(row); }
    }
    function restoreLog() {
        var row = document.getElementById('log-row');
        if (row && _logHome && row.parentNode !== _logHome) _logHome.appendChild(row);
        var sheet = document.getElementById('m-log-sheet'); if (sheet) sheet.remove();
        document.body.classList.remove('mlog-open');
    }
    // ⚠ #syslog-panel 的 id 是歷史遺留名，實際內容是「世界頻道」(上游 v3.6.50 起)；
    //   真正的系統日誌 #sys-log 在 #combat-log-panel 內、由核心 switchLogTab('sys') 切換。
    //   故手機 ⇆ 切換＝在「戰鬥/系統日誌面板」與「世界頻道」之間切，標題要照這個對應。
    function setLogTitle() {
        var t = document.getElementById('m-log-title'); if (!t) return;
        t.textContent = document.body.classList.contains('mlog-sys') ? '🌐 世界頻道' : '📜 戰鬥／系統日誌';
    }
    function switchLog() {
        document.body.classList.toggle('mlog-sys');
        setLogTitle();
    }
    function openLog() { moveLogToSheet(); document.body.classList.add('mlog-open'); updateNavActive(); }
    function closeLog() { document.body.classList.remove('mlog-open'); updateNavActive(); }
    function toggleLog() { if (document.body.classList.contains('mlog-open')) closeLog(); else openLog(); }

    // --- 登出回首頁：自製確認窗（不用原生 confirm，iOS Safari 會抑制）→ 存檔 → 記離線錨點 → reload ---
    function saveBeforeLeaving() {
        var previous = window.__fb5CloseFlush, saved = false;
        try { window.__fb5CloseFlush = true; saved = typeof window.saveGame === 'function' && window.saveGame() === true; }
        catch (e) { saved = false; }
        finally { window.__fb5CloseFlush = previous; }
        if (!saved) alert('進度尚未成功保存，已停止登出或切換角色。請保留目前畫面，先檢查存檔與修復。');
        return saved;
    }
    function doLogout() {
        ensureNavStyle();
        var m = document.getElementById('m-logout-modal') || buildLogoutModal();
        renderLogoutRoster();   // 每次打開都重讀：別的分頁改過名字/刪過角色時不要顯示舊的
        try { var mm = m.querySelector('#m-logout-msg'); if (mm) mm.innerHTML = logoutMsg(); } catch (e) {}   // 2026-10-30 QA：依狀態說明會不會離線掛機
        m.classList.add('open');
    }
    function logoutMsg() {
        var cap = (window.__afk && window.__afk.capHours) || 48, why = '';
        try { if (typeof currentRoleIsMercenary === 'function' && currentRoleIsMercenary()) why = '這隻角色目前受僱為其他角色的傭兵，登出後<b>不會</b>離線掛機。'; } catch (e) {}
        try { if (!why && typeof mapState !== 'undefined' && String(mapState.current || '').indexOf('town_') === 0) why = '目前人在村莊（安全區），登出後<b>不會</b>有離線收益；要離線掛機請先到狩獵地圖。'; } catch (e) {}
        return '回首頁前會<b>自動幫你存檔</b>，進度不會遺失。<br>' + (why || '登出後會開始離線掛機（上限 ' + cap + ' 小時）。') + '<br>確定回首頁？';
    }
    function buildLogoutModal() {
        var m = document.createElement('div');
        m.id = 'm-logout-modal';
        m.innerHTML =
            '<div id="m-logout-card">' +
            '<div id="m-logout-roster-t">切換角色</div>' +
            '<div id="m-logout-slots"></div>' +
            '<hr id="m-logout-hr">' +
            '<div id="m-logout-msg">回首頁前會<b>自動幫你存檔</b>，進度不會遺失。<br>登出後會開始離線掛機（上限 ' + ((window.__afk && window.__afk.capHours) || 48) + ' 小時）。<br>確定回首頁？</div>' +
            '<div id="m-logout-btns"><button id="m-logout-cancel" type="button">取消</button><button id="m-logout-ok" type="button">確定回首頁</button></div>' +
            '</div>';
        document.body.appendChild(m);
        function close() { m.classList.remove('open'); }
        m.addEventListener('click', function (e) { if (e.target === m) close(); });
        m.querySelector('#m-logout-cancel').addEventListener('click', close);
        m.querySelector('#m-logout-ok').addEventListener('click', function () {
            if (!saveBeforeLeaving()) return;   // Verified save is required before leaving the role.
            try { if (window.__afk && window.__afk.stamp) window.__afk.stamp(); } catch (e) {}   // 存完蓋錨點：存檔時間=離線起算時間
            showLogoutOverlay();   // 立刻蓋遮罩：reload 重開機那幾秒別看到殘留戰鬥畫面
            requestAnimationFrame(function () { requestAnimationFrame(function () { try { location.reload(); } catch (e) {} }); });
        });
        return m;
    }
    function showLogoutOverlay(msg) {
        if (document.getElementById('m-logout-overlay')) return;
        var o = document.createElement('div');
        o.id = 'm-logout-overlay';
        o.innerHTML = '<div id="m-logout-overlay-spin"></div><div id="m-logout-overlay-txt"></div>';
        o.querySelector('#m-logout-overlay-txt').textContent = msg || '已自動存檔，正在回首頁…';
        document.body.appendChild(o);
    }
    // 回首頁那條走 reload、遮罩隨頁面一起消失；換角沒有重整，做完要自己收掉。
    function hideLogoutOverlay() {
        var o = document.getElementById('m-logout-overlay'); if (o) o.remove();
    }

    // --- 登出窗裡的「切換角色」清單 ---------------------------------------
    //   只列「有角色」的存檔位：這個窗唯一能做的事是跳到別隻，空格子在這裡不能創角也不能匯入＝純佔位，
    //   手機上還會把下面的確認鈕擠下去。掃描範圍一律走 SAVE_SLOT_MAX（跟「選角 16 格分頁」那支開關無關——
    //   有角色就列得出來，才不會有「某隻角色哪裡都進不去」的狀況）。
    //   名稱（未命名顯示職業）＋切換鈕；目前這隻標「目前」；名稱過長由 CSS 省略號處理。
    //   除了自己以外沒有別隻時，整段（標題／清單／分隔線）都不顯示，登出窗回到單純的確認窗。
    function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
    // 離線結算/補跑進行中＝不可換角：那兩支迴圈都是非同步的（做一段就讓出主執行緒），中途把 currentSlot／
    //   player 換掉，剩下的 tick 與錨點推進就會算到新角色頭上（實測會把上一隻的結算進度寫進新角色的
    //   afk_ts_<slot>）。結算幾秒就結束，等它跑完再換即可；玩家也可用結算畫面的「長按放棄」提早結束。
    function settling() {
        try { if (window.__afk && typeof __afk.busy === 'function' && __afk.busy()) return true; } catch (e) {}
        try { if (typeof catchupActive === 'function' && catchupActive()) return true; } catch (e) {}
        return false;
    }
    // 上游沒有「存檔位數量」這種常數（選角畫面把 2 頁 × 每頁 4 格寫死在 js/13），
    //   SAVE_SLOT_MAX=16 是我方核心補丁加的；讀不到就退回上游的 8。
    var UPSTREAM_SLOT_MAX = 8;
    function slotMax() { return (typeof SAVE_SLOT_MAX !== 'undefined') ? SAVE_SLOT_MAX : UPSTREAM_SLOT_MAX; }
    function showRoster(show, box, t, hr) {
        box.style.display = show ? '' : 'none';
        if (t) t.style.display = show ? '' : 'none';
        if (hr) hr.style.display = show ? '' : 'none';
    }
    function renderLogoutRoster() {
        var box = document.getElementById('m-logout-slots'), t = document.getElementById('m-logout-roster-t'), hr = document.getElementById('m-logout-hr');
        if (!box) return;
        if (typeof slotSummary !== 'function') {   // 核心沒這支就整段不顯示（優雅降級，登出本身照常）
            showRoster(false, box, t, hr);
            return;
        }
        var cur = (typeof currentSlot !== 'undefined') ? String(currentSlot) : '', html = '', n, sum, nm, others = 0;
        var busy = settling();   // 結算中：不給切換鈕（按了也不會動＝當作壞掉），改在標題講原因
        for (n = 1; n <= slotMax(); n++) {
            sum = null;
            try { sum = slotSummary(n); } catch (e) { sum = null; }
            if (!sum) continue;   // 空格子不列
            nm = esc(sum.name || sum.cls || ('存檔 ' + n));
            if (String(n) !== cur) others++;
            html += '<div class="m-logout-slot"><span class="m-logout-slot-n" title="' + nm + '">' + nm + '</span>' +
                (String(n) === cur ? '<span class="m-logout-slot-cur">目前</span>'
                    : (busy ? '' : '<button type="button" class="m-logout-slot-go" data-slot="' + n + '">切換</button>')) + '</div>';
        }
        showRoster(others > 0, box, t, hr);   // 只有自己一隻＝沒得切，整段收掉
        if (!others) { box.innerHTML = ''; return; }
        if (t) t.textContent = busy ? '切換角色（離線結算中，結束後才能切換）' : '切換角色';
        box.innerHTML = html;
        box.querySelectorAll('.m-logout-slot-go').forEach(function (b) {
            b.addEventListener('click', function () { switchToSlot(parseInt(b.getAttribute('data-slot'), 10)); });
        });
    }

    // 換角＝就地「存檔→蓋離線錨點→換 currentSlot→loadGame()」，跟首頁選角按「進入遊戲」
    // （核心 loadEnterSelected）走的是同一條路，中間不重整。
    //   核心對重入是安全的：startGameTimers() 先清掉舊計時器再註冊、loadGame 開頭會把上一角色的寵物進度
    //   flush 進共用桶。實測連換 24 次（每次都跑一輪離線結算）：JS heap 從 10MB 爬到約 21.5MB 後打平、
    //   不再成長，活著的 interval 恆為 27，tick 速率全程 29~31/3s（＝不是漏，是兩隻角色與各種快取的穩態）。
    //   ⚠ 舊版走「sessionStorage 記一格 → location.reload → 重整後計時器接手載入」，重整途中任何一環
    //   （鍵被別人消掉、那格當下讀不到摘要）都只會安靜地停在首頁，玩家看到的就是「按了只是回首頁」。
    function switchToSlot(n) {
        if (!(n > 0) || typeof window.loadGame !== 'function') return;
        var ok = false;
        try { ok = (typeof slotSummary === 'function') && !!slotSummary(n); } catch (e) { ok = false; }
        if (!ok) { renderLogoutRoster(); return; }   // 那格已沒角色（別的分頁刪掉了）→ 重畫清單，不硬闖
        // 🚨 沒載入角色時絕不往下走：下面每一步都會寫存檔，在「未載入/currentSlot 不是預期那格」跑等於蓋掉別人的檔
        if (typeof player === 'undefined' || !player || !player.cls) return;
        if (settling()) { renderLogoutRoster(); return; }   // 離線結算中不給換（原因見 settling()）
        if (!saveBeforeLeaving()) return;
        var m = document.getElementById('m-logout-modal'); if (m) m.classList.remove('open');
        showLogoutOverlay('已自動存檔，正在切換角色…');   // 下面是同步的、會卡住一下 → 先讓遮罩畫出來
        requestAnimationFrame(function () {
            requestAnimationFrame(function () {
                // ⚠ 蓋離線錨點必須排在最前面：stamp 看到 game-screen 被藏起來就會放棄（returnToCharacterSelect 會藏），
                //   而 currentSlot 此時還是舊的＝錨點正好記在「要離開的這隻」身上。
                try { if (window.__afk && window.__afk.stamp) window.__afk.stamp(); } catch (e) {}
                // 走核心自己的「離開角色」流程：最終存檔（帶 player.cls 守衛）＋停計時器＋取消進行中的離線補跑
                //   ＋清 VFX ＋釋放多分頁角色佔用。自己土法只呼叫 saveGame 的話，上面這些殘留會跟著帶進下一隻。
                var left = false;
                try { left = (typeof returnToCharacterSelect === 'function') && returnToCharacterSelect(); } catch (e) {}
                if (!left) { hideLogoutOverlay(); alert('角色切換尚未完成，已保留目前角色。請先檢查存檔與修復。'); return; }
                try { currentSlot = n; window.loadGame(); } catch (e) { try { console.warn('[AFK-mobile] 換角載入失敗', e); } catch (e2) {} }
                hideLogoutOverlay();
            });
        });
    }

    function setView(id) {
        if (document.body.classList.contains('mlog-open')) closeLog();   // 切欄一併收日誌
        document.body.classList.remove('mview-left', 'mview-center', 'mview-right');
        document.body.classList.add('mview-' + id);
        updateNavActive();
    }
    function currentView() { var m = document.body.className.match(/mview-(left|center|right)/); return m ? m[1] : null; }
    function updateNavActive() {
        var nav = document.getElementById('m-nav'); if (!nav) return;
        var view = currentView(), logOpen = document.body.classList.contains('mlog-open');
        var btns = nav.querySelectorAll('.m-nav-btn');
        for (var i = 0; i < btns.length; i++) {
            var id = btns[i].getAttribute('data-view');
            btns[i].classList.toggle('on', id === 'log' ? logOpen : (!logOpen && id === view));
        }
    }
    // --m-nav-h：底部導覽實際佔高(含 safe-area padding)。無導覽(桌機/首頁)時 0 → 讓位規則自動失效。
    function applyNavH() {
        var nav = document.getElementById('m-nav');
        var h = 0;
        if (nav && document.body.classList.contains('m-mobile')) {
            try { h = Math.ceil(nav.getBoundingClientRect().height); } catch (e) {}
        }
        document.documentElement.style.setProperty('--m-nav-h', h + 'px');
    }

    function buildNav() {
        if (!detectMobile()) return;
        var gs = document.getElementById('game-screen');
        if (!gs || gs.classList.contains('hidden')) return;   // 只在遊戲畫面建
        ensureNavStyle();
        moveLogToSheet();   // 手機一律把日誌搬出戰鬥欄（放進面板，預設收合）
        if (!document.getElementById('m-nav')) {
            var nav = document.createElement('div'); nav.id = 'm-nav';
            VIEWS.forEach(function (v) {
                var btn = document.createElement('button');
                btn.className = 'm-nav-btn'; btn.type = 'button';
                btn.setAttribute('data-view', v.id); btn.textContent = v.label;
                btn.addEventListener('click', v.id === 'log' ? toggleLog : (v.id === 'logout' ? doLogout : function (id) { return function () { setView(id); }; }(v.id)));
                nav.appendChild(btn);
            });
            document.body.appendChild(nav);
            var justEntered = true;   // nav 剛建立=剛進遊戲(navTick 每 1.5 秒重呼叫 buildNav,只有這輪為真)
        }
        if (!currentView()) setView('center');   // 預設戰鬥
        else updateNavActive();
        if (justEntered) autoOpenSysLog();   // 必須在 setView 之後:setView 會 closeLog,先開會被關掉
    }
    // 登入即開日誌並切到「系統日誌」分頁:離線掛機結算摘要印在系統日誌,一進遊戲就看得到(使用者要求)。
    // ⚠ 系統日誌在 #combat-log-panel 內、由核心 switchLogTab('sys') 切;不是 #syslog-panel(那是世界頻道)。
    //   舊寫法 switchLog() 會把 mlog-sys 打開→顯示世界頻道、把離線摘要藏起來(標題也錯標成系統日誌)。
    // 只在「這次進入遊戲」做一次(nav 重建=重新登入才再做),之後玩家自己開關/切頁不受干擾。
    function autoOpenSysLog() {
        openLog();
        if (document.body.classList.contains('mlog-sys')) switchLog();   // 確保顯示戰鬥/系統面板,不是世界頻道
        try { if (typeof switchLogTab === 'function') switchLogTab('sys'); } catch (e) {}   // 面板內分頁切到系統日誌(離線摘要在此)
        setLogTitle();
    }
    function navTick() {
        if (document.documentElement.dataset.mobileShell === 'unified') return;
        var gs = document.getElementById('game-screen');
        var inGame = detectMobile() && gs && !gs.classList.contains('hidden');
        if (inGame) buildNav();
        else {
            var nav = document.getElementById('m-nav'); if (nav) nav.remove();
            restoreLog();   // 離開遊戲：日誌搬回原位、收面板
            document.body.classList.remove('mview-left', 'mview-center', 'mview-right');
        }
        applyNavH();
    }
    // 嵌入式裝備視窗(js/19)的觸控捲動轉發:視窗是 body 層級 fixed、蓋滿分頁區,原生觸控捲不到 #game-screen。
    // 垂直拖曳改手動推 #game-screen.scrollTop(js/19 有掛 scroll→fitEquipmentWindowToViewport,視窗會跟著對齊);
    // 拖出位移就吞掉後續 click(capture),免得滑完誤點裝備格。
    function bindEquipTouchScroll() {
        var win = document.getElementById('equipment-window');
        if (!win || win.__afkTouchScroll) return; win.__afkTouchScroll = true;
        var y0 = 0, st0 = 0, moved = false;
        win.addEventListener('touchstart', function (e) {
            if (!document.body.classList.contains('m-mobile')) return;
            var gs = document.getElementById('game-screen'); if (!gs) return;
            y0 = e.touches[0].clientY; st0 = gs.scrollTop; moved = false;
        }, { passive: true });
        win.addEventListener('touchmove', function (e) {
            if (!document.body.classList.contains('m-mobile')) return;
            var gs = document.getElementById('game-screen'); if (!gs) return;
            var dy = e.touches[0].clientY - y0;
            if (Math.abs(dy) > 8) moved = true;
            gs.scrollTop = st0 - dy;
        }, { passive: true });
        win.addEventListener('click', function (e) {
            if (moved) { moved = false; e.stopPropagation(); e.preventDefault(); }
        }, true);
    }
    if (document.documentElement.dataset.mobileShell !== 'unified') bindEquipTouchScroll();

    if (document.documentElement.dataset.mobileShell !== 'unified') setInterval(function () { if (!document.hidden) navTick(); }, 1500);   // 背景分頁不必維護版面;回前景由下一輪或下方 MutationObserver 補上
    navTick();
    // 🚀 遊戲畫面一顯示(#game-screen 移除 .hidden)就「立刻」重建手機殼,不等下一次 1.5s 輪詢。
    //    否則登入後會先看到上游桌機堆疊版面、隔最多 1.5 秒才 reshape 成手機殼(底部導覽/單欄)→ 明顯閃一下。
    //    MutationObserver 回呼在 class 變更後、下次繪製前以 microtask 觸發,手機殼多半趕在畫面繪出前套上。
    (function () {
        var gs = document.getElementById('game-screen');
        if (!gs || typeof MutationObserver === 'undefined') return;
        try { new MutationObserver(function () { navTick(); }).observe(gs, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
    })();

    // ── 對外介面（afk-offline 沿用 isMobile；setView/openLog 供離線結算後開日誌）──
    //   setLog('sys')＝離線結算後把日誌切到「系統日誌」分頁（摘要印在那）；其餘只開日誌。
    window.__afkm = { version: '2.0.0', logout: doLogout, isMobile: detectMobile, setView: setView, openLog: openLog, setLog: function (which) { if (which === 'sys') autoOpenSysLog(); else openLog(); } };

    try { console.log('[AFK-mobile] hooks OK — 手機薄殼（橫幅讓位·版面用上游原版）。'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-mobile.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-uiscale.js */
/* ============================================================================
 * afk-uiscale.js — 畫面調整（玩家 2026-10-29；外掛開關，預設關；只限電腦版）
 *
 *   ‧整體縮放：60%～100%，每格 5%，開啟時預設 80%（「重設」也回到 80%）。
 *     只縮放遊戲主畫面（#game-screen）；登入、創角、選角畫面維持原本比例。
 *   ‧每個框都能拖：
 *       左欄｜中間｜右欄 的寬度（兩條直線）
 *       中間的 冒險地圖／日誌列 的高度（一條橫線）
 *       日誌列裡 戰鬥日誌｜世界頻道 的寬度比例（一條直線）
 *     用滑鼠拖，或點一下線後用方向鍵調整；雙擊線＝這條線回到預設。
 *   ‧設定記在這台裝置（localStorage），不跟著存檔走。
 *   ‧手機版禁用：手機（含平板手機版面）或視窗寬度不到 900 時，什麼都不套用，也不出現按鈕。
 *   ‧左下角的「🖥 80%」按鈕打開調整面板。
 *   ‧2026-10-29 修正：拖過日誌高度後村莊畫面溢出、蓋到日誌列（地圖面板不再溢出，村莊畫面縮到剩下的高度、維持 16:9）。
 * 想法參考自其他天堂放置專案的「UI 縮放＋可拖曳欄寬」，程式自己寫。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'uiscale', name: '畫面調整（縮放與框大小，電腦版）', group: '遊戲介面', def: false,
    desc: '遊戲畫面整體縮放 60%～100%（預設 80%），左右欄、地圖／日誌、戰鬥日誌／世界頻道都能拖曳調整大小；選角畫面不受影響；手機版不套用。設定只存在這台裝置' });
  if (T && !T.enabled('uiscale')) return;
  var KEY = 'afk_uiscale_v1';
  var DEF = { scale: 0.8, left: 340, right: 380, log: 0, split: 50 };   // log：日誌列高度（0＝原本的自動）；split：戰鬥日誌佔日誌列的 %
  var MIN = 0.6, MAX = 1, STEP = 0.05, WMIN = 240, WMAX = 640, HMIN = 140, HMAX = 900, SMIN = 20, SMAX = 80;
  var num = function (v, d) { v = Number(v); return isFinite(v) ? v : d; };
  var load = function () {
    var o = null; try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
    o = o && typeof o === 'object' ? o : {};
    return { scale: num(o.scale, DEF.scale) || DEF.scale, left: num(o.left, DEF.left) || DEF.left, right: num(o.right, DEF.right) || DEF.right, log: num(o.log, DEF.log), split: num(o.split, DEF.split) || DEF.split };
  };
  var cfg = load();
  var save = function () { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch (e) {} };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var mobile = function () {
    try { if (W.__afkm && typeof W.__afkm.isMobile === 'function' && W.__afkm.isMobile()) return true; } catch (e) {}
    return W.innerWidth < 900 || document.documentElement.classList.contains('m-mobile') || (document.body && document.body.classList.contains('m-mobile'));
  };
  var $ = function (id) { return document.getElementById(id); };
  var css = document.createElement('style'); css.id = 'afk-uiscale-css';
  css.textContent = '.afk-ui-gutter{flex:0 0 8px;align-self:stretch;cursor:col-resize;border-radius:4px;background:transparent;outline:none;margin:0 -6px;position:relative;z-index:5}'
    + '.afk-ui-gutter::after{content:"";position:absolute;top:0;bottom:0;left:3px;width:2px;background:#47556966;border-radius:2px}'
    + '.afk-ui-gutter.h{flex:0 0 8px;cursor:row-resize;margin:-6px 0;align-self:auto;width:100%}'
    + '.afk-ui-gutter.h::after{top:3px;bottom:auto;left:0;right:0;width:auto;height:2px}'
    + '.afk-ui-gutter:hover::after,.afk-ui-gutter:focus::after,.afk-ui-gutter.drag::after{background:#fbbf24}'
    + 'body.afk-ui-dragging{user-select:none}body.afk-ui-dragging.col{cursor:col-resize}body.afk-ui-dragging.row{cursor:row-resize}'
    + 'body.afk-ui-on #game-screen #map-view-panel.afk-ui-maph{flex:1 1 0 !important;min-height:0 !important}'
    + 'body.afk-ui-on #game-screen #log-row.afk-ui-logh{flex:0 0 var(--afk-ui-log) !important;min-height:0 !important}'
    // 2026-10-29（玩家：縮放版破圖）：拖過日誌高度後地圖面板變矮，村莊畫面（800×450、16:9）還是原本大小 → 整塊溢出蓋到日誌列。
    //   地圖面板不准溢出；村莊畫面改成「吃滿地圖面板剩下的高度、維持 16:9 置中」，NPC 條列式在裡面自己捲。
    + 'body.afk-ui-on #game-screen #map-view-panel{overflow:hidden}'
    // 縮放舞台不再整片旋轉／位移；保留原時長和 animationend，避免清理事件累積。
    // 個別角色的受傷、施法、攻擊特效仍正常播放。
    + '@keyframes afkFixedBattleStage{from{transform:none}to{transform:none}}'
    + 'body.afk-ui-on #game-screen #battle-view.vfx-shake,body.afk-ui-on #game-screen #battle-view.vfx-bossshake{animation-name:afkFixedBattleStage!important}'
    + 'body.afk-ui-on #game-screen #map-view-panel.afk-ui-maph #town-view:not(.hidden){flex:1 1 0 !important;min-height:0 !important;height:auto !important;width:auto !important;max-width:100% !important;aspect-ratio:16/9;align-self:center}'
    + 'body.afk-ui-on #game-screen #map-view-panel.afk-ui-maph #battle-view:not(.hidden){flex:1 1 0 !important;min-height:0 !important;height:auto !important;width:auto !important;max-width:100% !important;align-self:center}'
    + 'body.afk-ui-on.afk-npclist #game-screen #map-view-panel.afk-ui-maph #town-view:not(.hidden){width:100% !important;aspect-ratio:auto}'   // NPC 條列式：沒有地圖圖片，寬度吃滿
    + 'body.afk-ui-on #game-screen #combat-log-panel.afk-ui-split{flex:0 0 calc(var(--afk-ui-split) - 8px) !important}'
    + '#afk-ui-btn{position:fixed;left:8px;bottom:8px;z-index:60;font-size:12px;padding:3px 8px;border-radius:6px;background:#0f172acc;border:1px solid #475569;color:#e2e8f0;cursor:pointer}'
    + '#afk-ui-pop{position:fixed;left:8px;bottom:38px;z-index:61;background:#0f172af2;border:1px solid #64748b;border-radius:8px;padding:10px 12px;color:#e2e8f0;font-size:13px;min-width:250px;box-shadow:0 6px 24px #000a}'
    + '#afk-ui-pop input[type=range]{width:100%}#afk-ui-pop .row{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:6px}#afk-ui-pop button{padding:2px 8px;border:1px solid #64748b;border-radius:5px;background:#1e293b;color:#e2e8f0;cursor:pointer}';
  document.head.appendChild(css);

  var inGame = function () { var gs = $('game-screen'); return !!(gs && !gs.classList.contains('hidden')); };
  var apply = function () {
    var gs = $('game-screen'), L = $('col-left'), R = $('col-right'), M = $('map-view-panel'), LR = $('log-row'), CL = $('combat-log-panel');
    var on = !mobile();
    document.body.classList.toggle('afk-ui-on', on);
    if (gs) gs.style.zoom = on && cfg.scale !== 1 ? String(cfg.scale) : '';
    if (L) { L.style.width = on ? cfg.left + 'px' : ''; L.style.flex = on ? '0 0 ' + cfg.left + 'px' : ''; }
    if (R) { R.style.width = on ? cfg.right + 'px' : ''; R.style.flex = on ? '0 0 ' + cfg.right + 'px' : ''; }
    var lh = on && cfg.log > 0;
    if (gs) gs.style.setProperty('--afk-ui-log', cfg.log + 'px');
    if (M) M.classList.toggle('afk-ui-maph', lh);
    if (LR) LR.classList.toggle('afk-ui-logh', lh);
    if (gs) gs.style.setProperty('--afk-ui-split', cfg.split + '%');
    if (CL) CL.classList.toggle('afk-ui-split', on && cfg.split !== DEF.split);
    document.querySelectorAll('.afk-ui-gutter').forEach(function (g) { g.style.display = on ? '' : 'none'; });
    var b = $('afk-ui-btn'); if (b) { b.textContent = '🖥 ' + Math.round(cfg.scale * 100) + '%'; b.style.display = on && inGame() ? '' : 'none'; }
    if (!on) { var p = $('afk-ui-pop'); if (p) p.remove(); }
    try { W.dispatchEvent(new Event('resize')); } catch (e) {}
  };
  // 每條線：key＝要改的設定、axis＝x／y、sign＝往右（下）拖時數值變大(+1)或變小(-1)
  var SPEC = {
    left: { axis: 'x', sign: 1, min: WMIN, max: WMAX, label: '調整左欄寬度' },
    right: { axis: 'x', sign: -1, min: WMIN, max: WMAX, label: '調整右欄寬度' },
    log: { axis: 'y', sign: -1, min: HMIN, max: HMAX, label: '調整地圖與日誌的高度' },
    split: { axis: 'x', sign: 1, min: SMIN, max: SMAX, label: '調整戰鬥日誌與世界頻道的寬度', pct: true }
  };
  var gutter = function (key) {
    var sp = SPEC[key], g = document.createElement('div');
    g.className = 'afk-ui-gutter' + (sp.axis === 'y' ? ' h' : ''); g.tabIndex = 0; g.dataset.side = key;
    g.setAttribute('role', 'separator'); g.setAttribute('aria-orientation', sp.axis === 'y' ? 'horizontal' : 'vertical'); g.setAttribute('aria-label', sp.label + '（雙擊回到預設）');
    var start = 0, startV = 0, span = 1;
    var cur = function () {   // 日誌高度 0＝自動：開始拖的時候先量現在的高度
      if (key === 'log' && !(cfg.log > 0)) { var lr = $('log-row'); return lr ? Math.round(lr.getBoundingClientRect().height / (cfg.scale || 1)) : 340; }
      return cfg[key];
    };
    var move = function (ev) {
      var d = ((sp.axis === 'y' ? ev.clientY : ev.clientX) - start) / (cfg.scale || 1);
      if (sp.pct) d = d / span * 100;
      cfg[key] = clamp(Math.round(startV + sp.sign * d), sp.min, sp.max); apply();
    };
    var up = function () { g.classList.remove('drag'); document.body.classList.remove('afk-ui-dragging', 'col', 'row'); W.removeEventListener('pointermove', move); W.removeEventListener('pointerup', up); save(); };
    g.addEventListener('pointerdown', function (ev) {
      ev.preventDefault(); start = sp.axis === 'y' ? ev.clientY : ev.clientX; startV = cur();
      if (sp.pct) { var lr = $('log-row'); span = lr ? Math.max(1, lr.getBoundingClientRect().width / (cfg.scale || 1)) : 1; }
      g.classList.add('drag'); document.body.classList.add('afk-ui-dragging', sp.axis === 'y' ? 'row' : 'col');
      W.addEventListener('pointermove', move); W.addEventListener('pointerup', up);
    });
    g.addEventListener('dblclick', function () { cfg[key] = DEF[key]; apply(); save(); });
    g.addEventListener('keydown', function (ev) {
      var k = ev.key, d = 0;
      if (sp.axis === 'x') d = k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0; else d = k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0;
      if (!d) return;
      ev.preventDefault(); cfg[key] = clamp(cur() + sp.sign * d * (sp.pct ? 2 : 10), sp.min, sp.max); apply(); save();
    });
    return g;
  };
  var pop = function () {
    var old = $('afk-ui-pop'); if (old) { old.remove(); return; }
    var p = document.createElement('div'); p.id = 'afk-ui-pop';
    p.innerHTML = '<b>畫面調整</b><div class="row"><span>整體縮放</span><span id="afk-ui-val"></span></div>'
      + '<input type="range" id="afk-ui-range" min="' + MIN * 100 + '" max="' + MAX * 100 + '" step="' + STEP * 100 + '" aria-label="整體縮放">'
      + '<div class="row"><span id="afk-ui-sz" style="color:#cbd5e1"></span></div>'
      + '<div class="row"><button type="button" id="afk-ui-reset">全部重設（80%、預設大小）</button><button type="button" id="afk-ui-close">關閉</button></div>'
      + '<div style="color:#94a3b8;font-size:12px;margin-top:6px">框的大小：拖曳框與框中間的細線，或點一下細線後用方向鍵；雙擊細線＝那條線回到預設。只縮放遊戲畫面，選角畫面不變。</div>';
    document.body.appendChild(p);
    var r = p.querySelector('#afk-ui-range'), sync = function () {
      r.value = Math.round(cfg.scale * 100); p.querySelector('#afk-ui-val').textContent = Math.round(cfg.scale * 100) + '%';
      p.querySelector('#afk-ui-sz').textContent = '左欄 ' + cfg.left + '／右欄 ' + cfg.right + '／日誌高 ' + (cfg.log > 0 ? cfg.log : '自動') + '／戰鬥日誌 ' + cfg.split + '%';
    };
    r.addEventListener('input', function () { cfg.scale = clamp(Math.round(Number(r.value) / 5) * 5 / 100, MIN, MAX); apply(); sync(); save(); });
    p.querySelector('#afk-ui-reset').onclick = function () { cfg = { scale: DEF.scale, left: DEF.left, right: DEF.right, log: DEF.log, split: DEF.split }; apply(); sync(); save(); };
    p.querySelector('#afk-ui-close').onclick = function () { p.remove(); };
    sync();
  };
  var install = function () {
    var gs = $('game-screen'), L = $('col-left'), C = $('col-center'), R = $('col-right'), LR = $('log-row'), SY = $('syslog-panel');
    if (!gs || !L || !C || !R || document.querySelector('.afk-ui-gutter')) return;
    gs.insertBefore(gutter('left'), C); gs.insertBefore(gutter('right'), R);
    if (LR && LR.parentNode === C) C.insertBefore(gutter('log'), LR);
    if (LR && SY && SY.parentNode === LR) LR.insertBefore(gutter('split'), SY);
    var b = document.createElement('button'); b.type = 'button'; b.id = 'afk-ui-btn'; b.title = '畫面調整'; b.onclick = pop; document.body.appendChild(b);
    apply();
    // 進出遊戲畫面（選角 ↔ 遊戲）時切換按鈕顯示
    try { new MutationObserver(function () { var bb = $('afk-ui-btn'); if (bb) bb.style.display = !mobile() && inGame() ? '' : 'none'; if (!inGame()) { var pp = $('afk-ui-pop'); if (pp) pp.remove(); } }).observe(gs, { attributes: true, attributeFilter: ['class'] }); } catch (e) {}
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install); else install();
  var rt = 0, last = null;
  W.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { var m = mobile(); if (m !== last) { last = m; apply(); } }, 150); });
  W.__afkUiScale = { cfg: function () { return cfg; }, apply: apply, mobile: mobile, DEF: DEF, set: function (o) { Object.assign(cfg, o || {}); cfg.scale = clamp(cfg.scale, MIN, MAX); apply(); save(); } };
})();

}catch(e){try{console.error("[pack] afk-uiscale.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-backnav.js */
/* ============================================================================
 * afk-backnav.js — 手機「返回鍵 / 返回手勢」回首頁
 *
 * 需求:在「角色選擇(載入進度 / 新遊戲)」與「創角」這兩個子畫面,按 Android 返回鍵 /
 *   iOS 返回手勢時 → 回到首頁主選單,而不是離開頁面 / 關掉 PWA。
 *
 * 作法(完全不改作者碼,只包住作者的畫面切換函式 + 向 AFK_NAV 押一層歷史):
 *   - 每次畫面切換後 syncTrap():「人在子畫面就恰好押一格 history 攔截層,回到首頁/進遊戲就退掉那格」。
 *   - 使用者按返回 → AFK_NAV 回呼本檔的 onBack → 呼叫作者原生返回(loadBackToMenu / backToMenu)退一層。
 *   返回鍵的每一層都對齊畫面上「返回」鈕的行為:創角 →(backToMenu)角色選擇 →(loadBackToMenu)首頁。
 *   ⚠ 因此創角退回角色選擇後「還在子畫面」,必須再押回一格,否則下一次返回就直接關掉 PWA。
 *
 * ⚠ 掛的函式名/面板 id 要跟著上游走:上游把選角畫面換成卡片式的 #load-select-panel + openLoadSelect/
 *   loadBackToMenu 後,舊的 openSlotSelect/#slot-select-panel 整組不存在 → install() 抓不到函式會安靜
 *   停用(輪詢 40 次後放棄),返回鍵直接關掉 PWA、沒有任何錯誤訊息。同步上游後要順手確認這幾個名字還在。
 *
 * 範圍:只在手機啟用(桌機瀏覽器返回鍵維持原生行為);非子畫面(首頁 / 遊戲中)一律放行原生行為。
 *   遊戲中的「回首頁」另由 afk-mobile 的 🚪登出鈕處理,不在本檔範圍。
 *
 * 優雅降級:抓不到作者函式就輪詢幾次,真的沒有就安靜停用,不影響遊戲。
 * 掛接:在 index.html </body> 前 <script src="afk-backnav.js">;smoke 以本檔的 hooks OK log 驗它還掛得上。
 * ========================================================================== */
(function () {
  'use strict';
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('backnav')) return;   // 🎚️ 外掛開關:關掉就透明放行原版行為

  function isMobile() {
    try {
      var sc = window.__mobileScaling;
      if (sc && typeof sc.isMobileDevice === 'function' && sc.isMobileDevice()) return true;
    } catch (e) {}
    return (navigator.maxTouchPoints || 0) > 0
      || (window.matchMedia && window.matchMedia('(max-width: 768px)').matches)
      || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
      || navigator.standalone === true;
  }

  var SUBS = ['load-select-panel', 'creation-panel'];
  // ⚠ 不能只看自己有沒有 .hidden:loadGame 進遊戲時只把外層 #creation-screen 藏起來、
  //   不會去動 #load-select-panel 自己的 class → 只看 class 會誤判「還在選角畫面」→ 攔截層退不掉,
  //   留在歷史上變孤兒格;登出 reload 後更沒人認領,每輪迴一次就多按一下返回鍵(玩家回報)。
  //   getClientRects 為空 = 自己或任一祖先被藏起來,才是真的看不到。
  function vis(id) {
    var e = document.getElementById(id);
    return !!(e && !e.classList.contains('hidden') && e.getClientRects().length);
  }
  function subVisible() { for (var i = 0; i < SUBS.length; i++) if (vis(SUBS[i])) return true; return false; }

  var trap = null;   // 目前押著的攔截層(AFK_NAV 的 handle);null = 沒押

  function pushTrap() {
    if (trap || !window.AFK_NAV) return;
    trap = AFK_NAV.push(onBack);
  }
  function consumeTrap() {
    if (!trap) return;
    var h = trap; trap = null;
    AFK_NAV.pop(h);
  }
  // 使用者按了返回鍵 → AFK_NAV 已經把這層摘掉,先清 trap 再退一層畫面,
  //   退完若還在子畫面(創角→角色選擇)由 syncTrap 重新押一格。
  function onBack() {
    trap = null;
    if (!subVisible()) return;
    routeBack();
    syncTrap();
  }

  // 人在子畫面就恰好押著一格攔截狀態,否則退掉——每次畫面切換後呼叫,history 永遠跟畫面一致
  function syncTrap() {
    if (!isMobile()) return;
    if (subVisible()) pushTrap(); else consumeTrap();
  }

  function routeBack() {
    // 依目前所在子畫面呼叫作者原生返回(與畫面上的「返回」鈕同一層邏輯:創角→角色選擇→首頁)
    if (vis('creation-panel') && typeof window.backToMenu === 'function') window.backToMenu();
    else if (vis('load-select-panel') && typeof window.loadBackToMenu === 'function') window.loadBackToMenu();
  }

  // ⚠ 本檔不自己聽 popstate:歷史層統一由 AFK_NAV 管(它會在退到本層下方時呼叫上面的 onBack)。
  //   各自聽 popstate 正是「返回鍵要按好多下」的成因——別人發的 back 也會通知自己,誤判成使用者要離開。

  // 包住「進入子畫面」的函式 → 進去後押上攔截狀態(整個子流程只押一個)
  function wrapEnter(name) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__afkBack) return;
    var w = function () {
      var r = orig.apply(this, arguments);
      try { syncTrap(); } catch (e) {}
      return r;
    };
    w.__afkBack = true; window[name] = w;
  }
  // 包住「用按鈕退一層 / 進遊戲」的函式 → 同步 history(離開子畫面才 pop;創角→角色選擇仍在子畫面,那格要留著)
  function wrapLeave(name) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__afkBack) return;
    var w = function () {
      var r = orig.apply(this, arguments);
      try { syncTrap(); } catch (e) {}
      return r;
    };
    w.__afkBack = true; window[name] = w;
  }

  function install() {
    if (typeof window.openLoadSelect !== 'function') return false;
    wrapEnter('openLoadSelect');   // 首頁 → 角色選擇
    wrapEnter('showCreation');     // 角色選擇 → 創角
    wrapLeave('loadBackToMenu');   // 角色選擇「返回」鈕 → 首頁
    wrapLeave('backToMenu');       // 創角「返回」鈕 → 首頁
    wrapLeave('startGame');        // 創角 → 進遊戲
    wrapLeave('loadGame');         // 角色選擇(載入)→ 進遊戲
    return true;
  }

  // ⚠ 「hooks OK」只有在真的包上作者函式後才印:smoke 就是靠這行判定本外掛還活著,無條件印會讓
  //   「上游改了函式名 → 整支安靜停用」照樣測得過(踩過,選角畫面換成 openLoadSelect 後失效沒人發現)。
  function announce() {
    console.log('[AFK-backnav] hooks OK — 手機返回鍵/手勢在「角色選擇/創角」回上層已掛上。');
  }
  if (install()) announce();
  else {
    var n = 0, iv = setInterval(function () {
      if (install()) { clearInterval(iv); announce(); }
      else if (++n > 40) { clearInterval(iv); console.warn('[AFK-backnav] 找不到 openLoadSelect(上游可能改了選角畫面的函式名/面板 id),返回鍵處理停用。'); }
    }, 150);
  }
})();

}catch(e){try{console.error("[pack] afk-backnav.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-battlehud.js */
/* ============================================================================
 * afk-battlehud.js — 手機戰鬥畫面的加強版狀態列（取代上游只有 HP/MP 兩條的 #mobile-vitals）
 *
 * 上游手機版在戰鬥畫面頂端釘一條 #mobile-vitals，只有 HP / MP 兩條血條。本外掛換成資訊完整的一條：
 *   第一列：暱稱 / 等級 / 防(AC) / 魔防(MR) / 金幣 ＋ 席琳的世界標記
 *   第二列：HP / MP 雙血條（條上直接寫數值）
 *   底  部：經驗值細線（整條的最下緣，不佔高度）
 *
 * 資料來源＝把桌機狀態面板既有元素的文字/寬度「鏡射」過來（只讀 id，不碰原作者的計算與渲染）：
 *   st-class(暱稱) / st-lv / st-ac / st-mr / st-gold / txt-hp / txt-mp / bar-hp / bar-mp / bar-exp。
 *   讀不到就顯示 '--'，任何一項失效都不會影響其他項，也不會弄壞遊戲。
 *
 * 🔮 席琳的世界只顯示一個字（席＝一般、瘋＝瘋狂），狀態列本身不換底色——底色會蓋掉血條的辨識度，
 *   而且 body 上早有核心給的 .sherine-world / .sherine-mad，要辨識世界狀態不缺這一味。
 *
 * 兩種顯示模式（都自己判，不讀別的外掛掛的 class）：
 *   ①手機：條件＝與核心顯示 #mobile-vitals 完全同一條 media query，位置＝上游手機單欄流的第一個（sticky 釘頂）。
 *   ②平板缺口：我方手機殼已套上、但上游那條窄 media query 不成立（例：直向 890px 觸控平板）→ #game-screen
 *     其實還是桌機三欄，所以改放進「目前顯示的那一欄」裡當普通區塊（見 placeStrip）。
 *     這裡讀 body.m-mobile 是對的：手機殼被關掉＝畫面回三欄，桌機完整狀態面板本來就看得到，這條不該出現。
 *
 * 掛接：在 index.html 的 </body> 前 <script src="afk-battlehud.js">；DOM 掛點 #m-status 列入 smoke。
 * ========================================================================== */
(function () {
  'use strict';
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('battlehud')) return;   // 🎚️ 外掛開關:關掉就退回上游原版的 #mobile-vitals

  // ⚠ 必須與 css/style.css 裡「顯示 #mobile-vitals」那條 media query 一字不差,否則會出現
  //   「兩條狀態列同時在」或「兩條都不見」的破口(例如橫向手機 max-height 那半條)。
  //   ⚠ 也不可為了平板把它放寬:模式①的 CSS(sticky/order:-11)是「上游手機單欄版面」的一員,
  //   放寬到 890px 會讓這條變成桌機三欄裡的第四欄 → 戰鬥區被擠掉、喝水鈕消失(2026-07-26 玩家回報)。
  //   平板走模式②(placeStrip)處理,不動這條。
  var MOBILE_MQ = '(max-width: 768px), (max-height: 520px) and (pointer: coarse)';
  var MIRROR_MS = 300;   // 鏡射頻率:值多半沒變,只在真的變了才寫 DOM,300ms 對眼睛已是即時

  var SRC = {   // 鏡射來源:桌機狀態面板的元素 id(上游改 id 的話這裡會顯示 '--',不會壞遊戲)
    name: 'st-class', nameFallback: 'st-classname',
    lv: 'st-lv', ac: 'st-ac', mr: 'st-mr', gold: 'st-gold',
    hp: 'txt-hp', mp: 'txt-mp', hpBar: 'bar-hp', mpBar: 'bar-mp', expBar: 'bar-exp'
  };

  // 🚧 非官方橫幅自己量:它 z-index 是 int 上限,壓得過任何外掛,狀態列釘在 top:0 會被整條蓋掉。
  //   afk-mobile 也量了同一個橫幅(--orig-bar-h)並把 #game-screen 整個下移,但那支可以被玩家關掉——
  //   讀它的變數等於「別人關了我就被蓋住」。故這裡自己找、自己算,兩支各自成立、互不依賴。
  //   算法是「橫幅底緣超出 #game-screen 頂端多少」→ afk-mobile 已讓位時差值為 0,不會重複讓位。
  // 找到過就記著:整支的成本都在這裡(走一遍 body 子節點 + 每個 getComputedStyle),
  //   而橫幅是外部注入後就固定的節點。節點被移掉才重找。
  var _banner = null;
  function findBanner() {
    if (_banner && _banner.isConnected) return _banner;
    _banner = findBannerScan();
    return _banner;
  }
  function findBannerScan() {
    var els = document.body ? document.body.children : [];
    for (var i = 0; i < els.length; i++) {
      var e = els[i], s;
      if (!e || e.tagName !== 'DIV') continue;
      try { s = getComputedStyle(e); } catch (_) { continue; }
      if (s.position === 'fixed' && s.top === '0px' && parseInt(s.zIndex || '0', 10) > 1000000) {
        if (/shines871|官方|非官方|轉載/.test(e.textContent || '')) return e;
      }
    }
    return null;
  }
  function fitTop() {
    var gs = document.getElementById('game-screen'), strip = document.getElementById('m-status');
    if (!gs || !strip) return;
    if (document.body.classList.contains('afk-hud-tab')) { strip.style.top = ''; }   // 平板缺口是靜態區塊,不需要 sticky 讓位
    var bar = findBanner(), barBottom = bar ? Math.max(0, Math.ceil(bar.getBoundingClientRect().bottom)) : 0;
    // 狀態列是 sticky in #game-screen → 要的是「橫幅底緣超出容器頂端多少」(容器已被讓位時為 0)
    var top = Math.max(0, barBottom - Math.round(gs.getBoundingClientRect().top));
    var v = top + 'px';
    if (strip.style.top !== v) strip.style.top = v;
    // 角色資訊彈窗是 fixed 貼視窗 → 要的是橫幅在視窗內的絕對底緣
    document.documentElement.style.setProperty('--afk-hud-bar-h', barBottom + 'px');
  }

  // 節流版:最多每 FIT_MIN_MS 量一次,期間內的重複請求併成一次(尾端補跑,不會漏掉最後那次變動)
  var FIT_MIN_MS = 300;
  var _fitLast = 0, _fitPending = null;
  function fitTopThrottled() {
    var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    var wait = FIT_MIN_MS - (now - _fitLast);
    if (wait <= 0) { _fitLast = now; fitTop(); return; }
    if (_fitPending) return;
    _fitPending = setTimeout(function () {
      _fitPending = null;
      _fitLast = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      fitTop();
    }, wait);
  }

  // 剛切到遊戲畫面時版面還在安頓(橫幅圖載入、afk-mobile 讓位、字型換行)→ 隔幾個時間點各量一次
  function refitSoon() {
    try { requestAnimationFrame(function () { requestAnimationFrame(fitTop); }); } catch (e) { fitTop(); }
    [120, 400, 1200, 2500].forEach(function (ms) { setTimeout(fitTop, ms); });
  }

  function txt(id) { var e = document.getElementById(id); return e ? e.textContent.trim() : ''; }
  function barW(id) { var e = document.getElementById(id); return (e && e.style.width) ? e.style.width : '0%'; }
  function setTxt(el, v) { if (el && el.textContent !== v) el.textContent = v; }
  function setW(el, v) { if (el && el.style.width !== v) el.style.width = v; }

  function buildStrip() {
    var d = document.createElement('div');
    d.id = 'm-status';
    d.innerHTML =
      '<div class="ms-row ms-row1">' +
        '<span class="ms-seg ms-name"><b id="ms-name">--</b></span>' +
        '<span class="ms-seg ms-lv">Lv <b id="ms-lv">--</b></span>' +
        '<span class="ms-seg ms-ac">防 <b id="ms-ac">--</b></span>' +
        '<span class="ms-seg ms-mr">魔防 <b id="ms-mr">--</b></span>' +
        '<span class="ms-seg ms-gold">💰 <span id="ms-gold">--</span></span>' +
      '</div>' +
      '<div class="ms-row ms-row2">' +
        '<div class="ms-bar ms-hp"><i class="ms-bar-fill" id="ms-hp-bar"></i><span class="ms-bar-txt"><b>HP</b> <span id="ms-hp">--</span></span></div>' +
        '<div class="ms-bar ms-mp"><i class="ms-bar-fill" id="ms-mp-bar"></i><span class="ms-bar-txt"><b>MP</b> <span id="ms-mp">--</span></span></div>' +
        // 🔮 席琳標記放血條右邊(＝分家版王冠的位置);血條是 flex:1 自動讓出這一格的寬度
        '<span class="ms-seg ms-sherine" id="ms-sherine" style="display:none"></span>' +
        '<span class="ms-seg ms-info" title="點狀態列看完整角色資訊">ⓘ</span>' +
      '</div>' +
      '<div id="ms-exp"></div>';
    return d;
  }

  // --- 角色資訊彈窗 -----------------------------------------------------------
  // 點狀態列 → 把桌機的 #status-panel「移進」彈窗(移動而非複製,值才會即時更新;名字也還能點 st-class
  //   用原生 startEditName 改)。關閉時放回原位。
  // 為什麼手機需要這個:afk-mobile 的底部導覽一次只顯示一欄,在「戰鬥」那欄看不到左欄的 #status-panel,
  //   完整能力值就沒地方看了。上游單欄堆疊時它本來就在下面 → 這個彈窗只是多一條捷徑,不衝突。
  var _statLayer = null;
  var _spHome = null;   // #status-panel 的原位:{parent, next};不假設它在哪一欄,原地記原地放
  function buildStatModal() {
    var m = document.createElement('div');
    m.id = 'm-stat-modal';
    m.innerHTML = '<div id="m-stat-card"><div id="m-stat-bar"><button type="button" id="m-stat-close" title="關閉">✕</button></div><div id="m-stat-body"></div></div>';
    m.addEventListener('click', function (e) { if (e.target === m) closeStatModal(); });   // 點背景關閉
    m.querySelector('#m-stat-close').addEventListener('click', function (e) { e.stopPropagation(); closeStatModal(); });
    document.body.appendChild(m);
    return m;
  }
  function openStatModal() {
    if (document.body.classList.contains('m-stat-open')) return;
    var sp = document.getElementById('status-panel');
    var m = document.getElementById('m-stat-modal') || buildStatModal();
    var body = m.querySelector('#m-stat-body');
    if (!sp || !body) return;
    if (!_spHome) _spHome = { parent: sp.parentNode, next: sp.nextSibling };
    body.appendChild(sp);
    document.body.classList.add('m-stat-open');
    // 壓一層 → 手機實體返回鍵 / ESC 關得掉(與其他自製彈窗同一套管理器)
    _statLayer = (window.AFK_UI && AFK_UI.openLayer) ? AFK_UI.openLayer(dismissStatModal) : null;
  }
  function closeStatModal() {
    if (_statLayer && window.AFK_UI && AFK_UI.closeLayer) AFK_UI.closeLayer(_statLayer);
    else dismissStatModal();
  }
  // 實際收起(也會被 AFK_UI 在返回鍵 / ESC 時呼叫;自己不動歷史)
  function dismissStatModal() {
    _statLayer = null;
    document.body.classList.remove('m-stat-open');
    var sp = document.getElementById('status-panel');
    if (!sp || !_spHome || !_spHome.parent) return;
    // next 可能已被別處移走 → 只有它「還是同一個父層的小孩」才拿來當插入點,否則接回尾端
    var next = (_spHome.next && _spHome.next.parentNode === _spHome.parent) ? _spHome.next : null;
    _spHome.parent.insertBefore(sp, next);
  }

  function injectCSS() {
    if (document.getElementById('afk-battlehud-style')) return;
    var s = document.createElement('style');
    s.id = 'afk-battlehud-style';
    s.textContent = [
      '#m-status,#m-stat-modal{display:none;}',   /* 桌機:本外掛完全不出現(桌機有完整的狀態面板) */
      /* 外觀(無條件宣告:沒啟用時 display:none 看不到) —— 沿用上游 #mobile-vitals 的皮,換掉的只是內容 */
      '#m-status{flex-direction:column;flex:0 0 auto;gap:6px;width:100%;padding:6px 8px 8px;border:1px solid #8d6846;border-radius:4px;background:linear-gradient(180deg,rgba(48,47,57,.98),rgba(28,27,34,.98));box-shadow:0 4px 12px rgba(0,0,0,.72);font-size:13px;color:#e8e2d6;line-height:1.2;}',
      /* 啟用模式①手機:上游手機版面在 → 它就是單欄流裡的一員(sticky 釘頂、order 排到最前) */
      '@media ' + MOBILE_MQ + '{',
      '#mobile-vitals{display:none !important;}',
      '#m-status{display:flex !important;position:sticky;top:0;z-index:70;order:-11;}',
      '}',
      /* 啟用模式②平板缺口:手機殼在、但上游手機版面(那條窄 media query)不在 → #game-screen 其實還是桌機三欄。
         這時**不能**當 #game-screen 的 flex 子項(會變成第四欄把戰鬥區擠掉,2026-07-26 踩過),
         由 JS 放進「目前顯示的那一欄」裡當普通區塊(見 placeStrip)。 */
      'body.afk-hud-tab #m-status{display:flex !important;position:sticky;top:0;z-index:70;order:0;margin:0 0 6px;}',
      'body.afk-hud-tab #mobile-vitals{display:none !important;}',
      /* 以下都是 #m-status / #m-stat-* 自己的內部外觀,兩種模式共用 → 不包 media query
         (沒啟用時整條 display:none,無條件宣告不會影響桌機) */
      '#m-status .ms-row{display:flex;align-items:center;}',
      '#m-status .ms-row1{gap:6px 12px;flex-wrap:wrap;}',
      '#m-status .ms-seg{white-space:nowrap;}',
      /* 暱稱可能很長:限寬 + 省略號,免把整列擠爆(其餘欄位都是短數字) */
      '#m-status #ms-name{display:inline-block;max-width:38vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom;color:#fff;font-weight:bold;font-size:14px;}',
      '#m-status .ms-lv,#m-status .ms-ac,#m-status .ms-mr{color:#b3a893;}',
      '#m-status #ms-lv{color:#fff;font-size:15px;}',
      '#m-status #ms-ac,#m-status #ms-mr{color:#bfdbfe;font-size:14px;}',
      '#m-status .ms-gold{color:#fbbf24;font-weight:bold;}',
      /* 🔮 席琳標記靠右;只換字色不換整條底色 */
      '#m-status .ms-sherine{flex:0 0 auto;font-weight:bold;font-size:14px;color:#c4b5fd;text-shadow:0 0 6px rgba(196,181,253,.85);}',
      '#m-status .ms-sherine.ms-sherine-mad{color:#fca5a5;text-shadow:0 0 7px rgba(248,113,113,.9);}',
      '#m-status .ms-info{flex:0 0 auto;color:#b3a893;font-size:13px;}',
      '#m-status{cursor:pointer;touch-action:manipulation;}',
      '#m-status:active{filter:brightness(1.18);}',
      /* 角色資訊彈窗:頂端讓開橫幅(用本外掛自己量的高度)、底部讓開手機導覽列(沒有就是 0) */
      'body.m-stat-open #m-stat-modal{display:flex;position:fixed;left:0;right:0;bottom:0;top:var(--afk-hud-bar-h,0px);z-index:80;align-items:center;justify-content:center;background:rgba(2,6,23,.72);padding:16px 16px calc(16px + var(--m-nav-h,0px));}',
      '#m-stat-card{position:relative;width:min(92vw,420px);max-height:100%;overflow-y:auto;}',
      '#m-stat-bar{display:flex;justify-content:flex-end;margin-bottom:6px;}',
      '#m-stat-close{width:36px;height:36px;border:1px solid #5f5148;border-radius:8px;background:rgba(40,38,46,.95);color:#e8e2d6;font-size:17px;font-family:inherit;cursor:pointer;touch-action:manipulation;}',
      '#m-stat-close:active{background:rgba(72,66,80,.95);}',
      '#m-stat-body{width:100%;}',
      /* 這個面板在手機被核心藏起來,移進彈窗要強制顯示 */
      '#m-stat-body #status-panel{display:flex !important;width:100% !important;margin:0 !important;}',
      '#m-status .ms-row2{gap:8px;}',
      '#m-status .ms-bar{position:relative;flex:1 1 0;min-width:0;height:20px;overflow:hidden;border:1px solid #5f5148;border-radius:2px;background:#15151b;}',
      '#m-status .ms-bar-fill{position:absolute;left:0;top:0;bottom:0;width:0%;transition:width .25s;}',
      '#m-status .ms-hp .ms-bar-fill{background:#dc2626;}',
      '#m-status .ms-mp .ms-bar-fill{background:#2563eb;}',
      '#m-status .ms-bar-txt{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:5px;font-size:11px;font-weight:800;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.75);}',
      '#m-status .ms-hp .ms-bar-txt b{color:#fecaca;}',
      '#m-status .ms-mp .ms-bar-txt b{color:#bfdbfe;}',
      /* 經驗值:貼在整條最下緣的細線,不佔高度(絕對定位) */
      '#m-status #ms-exp{position:absolute;left:0;bottom:0;height:3px;width:0%;background:#eab308;transition:width .25s;}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(s);
  }

  var el = {};
  function cache(strip) {
    el.name = strip.querySelector('#ms-name');
    el.lv = strip.querySelector('#ms-lv');
    el.ac = strip.querySelector('#ms-ac');
    el.mr = strip.querySelector('#ms-mr');
    el.gold = strip.querySelector('#ms-gold');
    el.hp = strip.querySelector('#ms-hp');
    el.mp = strip.querySelector('#ms-mp');
    el.hpBar = strip.querySelector('#ms-hp-bar');
    el.mpBar = strip.querySelector('#ms-mp-bar');
    el.exp = strip.querySelector('#ms-exp');
    el.sherine = strip.querySelector('#ms-sherine');
  }

  // 🔮 '' / 'on'(席琳的世界) / 'mad'(瘋狂的席琳世界)
  function sherineState() {
    try {
      if (typeof sherineMadActive === 'function' && sherineMadActive()) return 'mad';
      if (typeof sherineWorldActive === 'function' && sherineWorldActive()) return 'on';
    } catch (e) {}
    return '';
  }

  var _lastSherine = null;
  function mirror() {
    var gs = document.getElementById('game-screen');
    if (!gs || gs.classList.contains('hidden')) return;   // 不在遊戲畫面(首頁/選角):整段跳過
    // ⏩ 離線補跑期間畫面是凍結的,鏡射純屬白工(且每 300ms 都在讀寫 DOM)→ 直接跳過。
    //   小補跑(ffSmall)照跑,免得補完停在舊數字。
    try { if (window.state && state.ff && !state.ffSmall) return; } catch (e) {}

    setTxt(el.name, txt(SRC.name) || txt(SRC.nameFallback) || '--');
    setTxt(el.lv, txt(SRC.lv) || '--');
    setTxt(el.ac, txt(SRC.ac) || '--');
    setTxt(el.mr, txt(SRC.mr) || '--');
    setTxt(el.gold, txt(SRC.gold) || '--');
    setTxt(el.hp, txt(SRC.hp) || '--');
    setTxt(el.mp, txt(SRC.mp) || '--');
    setW(el.hpBar, barW(SRC.hpBar));   // 跟原版血條同步寬度(讀遊戲自己算好的 %)
    setW(el.mpBar, barW(SRC.mpBar));
    setW(el.exp, barW(SRC.expBar));

    var sh = sherineState();
    if (sh !== _lastSherine) {
      _lastSherine = sh;
      if (el.sherine) {
        el.sherine.textContent = sh === 'mad' ? '瘋' : (sh === 'on' ? '席' : '');
        el.sherine.title = sh === 'mad' ? '瘋狂的席琳世界' : (sh === 'on' ? '席琳的世界' : '');
        el.sherine.classList.toggle('ms-sherine-mad', sh === 'mad');
        el.sherine.style.display = sh ? '' : 'none';
      }
    }
  }

  // 🩹 平板缺口:手機殼在(單欄切換+底部導覽),但上游那條手機版面 media query 不成立(寬 890 的直向平板)
  //   → 版面骨架其實還是桌機三欄。此時狀態列**不可以**待在 #game-screen 裡(會被當成第四欄,
  //   把戰鬥區壓成看不見、喝水鈕也擠掉:2026-07-26 玩家回報),改掛到 #game-screen 前面當獨立區塊。
  //   判斷只讀「手機殼有沒有套」+ 自己的 media query,不需要 afk-mobile 提供任何 API。
  function inTabletGap() {
    try {
      if (!document.body.classList.contains('m-mobile')) return false;
      return !matchMedia(MOBILE_MQ).matches;
    } catch (e) { return false; }
  }
  //   ⚠ #game-screen 是 position:absolute(釘在 #app-stage 裡)→ 把狀態列放它「外面」會被整張畫面蓋住(踩過)。
  //   平板缺口時改插進「目前顯示的那一欄」(手機殼一次只顯示一欄:col-left/col-center/col-right),
  //   在欄內就只是普通區塊 + sticky 釘欄頂,不會變成第四欄。切換分頁時本函式會把它搬到新的可見欄。
  function visibleCol(gs) {
    var kids = gs.children;
    for (var i = 0; i < kids.length; i++) {
      var c = kids[i];
      if (c.id && c.id.indexOf('col-') === 0 && c.getBoundingClientRect().width > 0) return c;
    }
    return null;
  }
  function placeStrip() {
    var strip = document.getElementById('m-status'), gs = document.getElementById('game-screen');
    if (!strip || !gs) return;
    var tab = inTabletGap();
    document.body.classList.toggle('afk-hud-tab', tab);
    if (!tab) {
      if (strip.parentNode !== gs || gs.firstChild !== strip) gs.insertBefore(strip, gs.firstChild);
      return;
    }
    var col = visibleCol(gs);
    if (!col) return;                                          // 還沒進遊戲(全部隱藏)→ 等下一輪
    if (strip.parentNode === col && col.firstChild === strip) return;
    col.insertBefore(strip, col.firstChild);
    strip.style.top = '';                                      // 欄內 sticky:讓位量由欄自己決定,不用 fitTop 算的值
  }

  function init() {
    var gs = document.getElementById('game-screen');
    if (!gs) { console.warn('[AFK-battlehud] 找不到 #game-screen，手機狀態列停用。'); return; }
    if (document.getElementById('m-status')) return;
    injectCSS();
    var strip = buildStrip();
    gs.insertBefore(strip, gs.firstChild);
    placeStrip();
    window.addEventListener('resize', placeStrip);
    window.addEventListener('orientationchange', placeStrip);
    setInterval(function () { if (!document.hidden) placeStrip(); }, 1000);   // 手機殼那支是非同步掛 body.m-mobile(還會隨轉向變) → 定期對齊一次即可,成本極低;背景分頁看不到畫面,跳過
    strip.addEventListener('click', openStatModal);   // 點整條 → 開角色資訊彈窗
    cache(strip);
    mirror();
    setInterval(function () { if (!document.hidden) mirror(); }, MIRROR_MS);   // 背景分頁鏡射純浪費;回前景下一輪(≤300ms)就補上
    // 橫幅是外部注入的、可能晚出現/換行改變高度 → 跟 afk-mobile 同樣的節奏補量幾次 + resize 時重量
    fitTop();
    var n = 0, iv = setInterval(function () { fitTop(); if (++n >= 12) clearInterval(iv); }, 1000);
    window.addEventListener('resize', fitTop);
    // ⚠ 開機後那 12 次量測全都發生在「還在首頁」——#game-screen 這時是 hidden,
    //   getBoundingClientRect().top 量到 0,算出來的讓位量是錯的。玩家在首頁待超過 12 秒
    //   才選角(很常見)就再也沒有重量的機會 → 進遊戲後等級/血/魔/經驗整條位置跑掉(玩家回報「有時」,
    //   差別就在選角快不快)。故改為「畫面真的出現/尺寸變化時」再量一次。
    ['loadGame', 'startGame'].forEach(function (fn) {
      var orig = window[fn];
      if (typeof orig !== 'function' || orig.__afkHud) return;
      var w = function () {
        var r = orig.apply(this, arguments);
        try { refitSoon(); } catch (e) {}
        return r;
      };
      w.__afkHud = true; window[fn] = w;
    });
    try {
      // ⚠ 要節流:#game-screen 的高度會隨戰鬥內容(日誌、清單)一直變,不節流等於每次變動都跑一次
      //   findBanner()——那支要走一遍 body 子節點並對每個做 getComputedStyle(強制重算樣式),很貴。
      if (window.ResizeObserver) new ResizeObserver(fitTopThrottled).observe(gs);
    } catch (e) {}
    console.log('[AFK-battlehud] hooks OK — 手機戰鬥狀態列已取代上游 #mobile-vitals。');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-battlehud.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-mapbar.js */
/* ============================================================================
 * afk-mapbar.js — 手機「冒險地圖」標題列壓成兩排（純 CSS，不動任何 DOM 與行為）
 *
 * 上游手機版把這列排成三排（實測 390px 寬：標題 28px + 控制 124px ＝ 176px）：
 *   ①「冒險地圖」標題　②黑市｜瞬移　③出發｜地區下拉　④地圖下拉
 *   每顆按鈕都吃 flex:1 1 50% → 短標籤（黑市/瞬移/出發）也各佔半排，很快就換行。
 * 本外掛壓成兩排（實測降到 ~85px，省一半）：
 *   ① 黑市｜瞬移｜出發（短按鈕改成等分同一排）　② 地區下拉｜地圖下拉
 *   「冒險地圖」四個字在手機上是廢話（人就在戰鬥畫面），字級歸零讓它不佔高度，
 *   但同一行裡的狀態提示(#status-alerts)與攻城倒數(#siege-timer)有自己的字級，照常顯示。
 *
 * ⚠ 按鈕高度維持 38px 不縮：這裡是點擊目標，省高度要從「排數」省，不是從「好不好點」省。
 * ⚠ 復活鈕（祈求復活／原地復活）標籤長又要緊急點，獨佔整排不參與擠壓；樓層提示同理。
 *
 * 手機判定用「與核心的手機版面同一條 media query」寫在 @media 裡，桌機完全不受影響；
 *   不讀 afk-mobile 的 body.m-mobile（那支可被玩家關掉，靠它會變成關了就恢復三排）。
 * 掛接：在 index.html 的 </body> 前 <script src="afk-mapbar.js">。
 * ========================================================================== */
(function () {
  'use strict';
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('mapbar')) return;   // 🎚️ 外掛開關:關掉就回上游三排

  // 與 css/style.css 手機版面那條完全一致(改一邊要改兩邊,不一致會出現「桌機被壓」或「手機沒壓到」)
  var MOBILE_MQ = '(max-width: 768px), (max-height: 520px) and (pointer: coarse)';
  var HDR = '#map-view-panel > .panel-header';

  function injectCSS() {
    if (document.getElementById('afk-mapbar-style')) return;
    var s = document.createElement('style');
    s.id = 'afk-mapbar-style';
    s.textContent = [
      '@media ' + MOBILE_MQ + '{',
      /* 「冒險地圖」字級歸零 → 不佔高度;子元素(狀態提示/攻城倒數)自己有字級,不受繼承影響 */
      /* ⚠ 字級歸零還不夠:沒訊息時 #status-alerts 是「空但存在」的行內元素,仍用自己的字級撐出一整行行高
         → 整排照樣佔 28px。要把空的收起來 + 行高歸零,這排才真的塌掉(留訊息時再由子元素自己撐開)。 */
      HDR + ' > span{font-size:0 !important;line-height:0 !important;gap:4px !important;}',
      HDR + ' > span > span:empty{display:none !important;}',
      HDR + ' > span > span{line-height:1.4 !important;}',
      /* 短按鈕(黑市/瞬移/出發·回村)等分第一排,兩個下拉(地區→地圖)自己一排＝同組的排在一起。
         基準用「1/3 - gap」而不是 flex:1 1 0:basis 0 的話換行判斷用的是 min-content(≈0),
         下拉會被塞進第一排的空隙裡,反而跟按鈕混在一起。3 顆按鈕剛好吃滿一排 → 下拉必定換行。
         實測最長地圖名「拉斯塔巴德地下洞穴1樓」137px,併排後可用 180px,不會被截斷。 */
      HDR + ' > div > button{flex:1 1 calc(33.333% - 4px) !important;min-width:0 !important;padding:4px 6px !important;}',
      /* 復活鈕要緊急點且標籤長 → 不參與擠壓,獨佔整排 */
      HDR + ' #btn-revive,' + HDR + ' #btn-revive-inplace{flex:1 0 100% !important;}',
      '}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(s);
  }

  function init() {
    if (!document.querySelector(HDR)) {
      console.warn('[AFK-mapbar] 找不到冒險地圖標題列（上游可能改了結構），壓排停用。');
      return;
    }
    injectCSS();
    console.log('[AFK-mapbar] hooks OK — 手機冒險地圖標題列已壓成兩排。');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-mapbar.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-mobile-scale.js */
/* ============================================================================
 * afk-mobile-scale.js — 手機版介面縮放與順暢度（純 CSS 注入＋一個設定面板，不包任何核心函式）
 *
 * 只在「上游手機幾何」生效：所有規則都包在與 css/style.css 同一條 media query
 *   `(max-width: 768px), (max-height: 520px) and (pointer: coarse)` 裡，桌機／平板三欄版面完全不受影響。
 *   不讀 afk-mobile 的 body.m-mobile 當前提（那支可被玩家關掉；關掉手機殼時戰鬥區一樣窄、一樣需要這些），
 *   只有「配合 afk-mobile 自己的元素」(#m-nav / #m-log-sheet) 那幾條才掛 body.m-mobile。
 *
 * 做了什麼（每一項對應檔內 CSS 區塊的編號）：
 *   ① 介面縮放：根字級改成 `clamp(14px, 4.1vw, 16px) × --afk-ui-scale`——360px 寬 ≈14.8px、390px 起 16px、
 *      橫向封頂 16px。上游版面大量用 Tailwind 的 rem 單位（text-sm / p-2 / gap-2…），改根字級＝整體字級、
 *      間距、按鈕同比例縮放；核心手機規則裡寫死 px 的（地圖列 13px/38px、分頁鈕 13px、日誌 13px、怪名 11px、
 *      狀態列 13px…）則逐條改成 `calc(Npx × --afk-ui-scale)` 跟著走。
 *      ⚠ 刻意不用 CSS `zoom`：zoom 會連 100vw/100dvh 一起放大（#game-screen 是 fixed+100dvh，會多出一截
 *      捲不到的底部），而且 getBoundingClientRect 的座標系跟著變，核心 35 處靠它對位的 sprite／裝備視窗全會錯位。
 *   ② 分頁列：12 顆分頁鈕由 3 欄×4 排(198px)改 4 欄×3 排(≈150px)，每顆最少 40px 高；
 *      黏頂位置由核心寫死的 62px 改成「實測狀態列高度＋8px」(--afk-ms-hud-h，ResizeObserver 量 #m-status /
 *      #mobile-vitals，只在高度變時寫一次)——afk-battlehud 的狀態列有兩排 82px，核心的 62px 讓分頁列第一排
 *      整個鑽到狀態列底下（實測捲動 174px 後「能力/裝備/技能」被蓋掉 20px，點不到）。
 *   ③ 觸控目標 ≥40px：底部導覽、地圖列按鈕與下拉、分頁鈕、首頁「其他功能」、背包排序鈕、快速強化/廢品鈕
 *      直接加高；日誌分頁丸(.logtab-btn 23px)、過濾丸(.cf-pill)、日誌面板的切換/關閉這類「在標題列裡、
 *      加高會把整列撐胖」的，用 ::after 把點擊區外擴到 ≥40px，外觀不變。
 *   ④ 橫向（max-height ≤520 的觸控橫向）：狀態列兩排→一排（文字與血條並排）、地圖列三顆按鈕＋兩個下拉
 *      壓成一排、戰鬥框改「以高度決定、維持 16:9、置中」= `100dvh − 狀態列 − 地圖列 − 導覽列 − 間距`，
 *      怪物站立帶 185px 剛好塞得下；直向時這些規則都不生效。
 *   ⑤ 順暢度：
 *      ・100vh→100dvh：核心手機規則本來就是 dvh，補剩下的（世界頻道私訊框、登入/選角舞台的橫向算式）。
 *      ・捲動區三件套(overscroll-behavior:contain / -webkit-overflow-scrolling:touch)：核心與 afk-mobile 已
 *        覆蓋 #game-screen 與各彈窗，這裡只補 #m-log-sheet 裡的日誌。⚠ 不可對「可能沒有東西可捲」的容器
 *        加 contain（手機流式化後的分頁、NPC 清單），Chrome 會把手勢卡在它身上不鏈給 #game-screen（afk-mobile
 *        ⑤ 踩過）。
 *      ・contain:content 只加在日誌面板裡的三個日誌容器（overflow 本來就是 auto，沒有 fixed 子孫）：日誌每則
 *        插入(每秒 5~20 則)的重排範圍就不出該容器。不加在 #game-screen / #tab-content-panel——layout 包含會
 *        把裡面 position:fixed 的視窗(城鎮互動窗)改成相對它定位，paint 包含會把流式化後的分頁裁掉。
 *      ・怪物 sprite 容器升合成層：`.mob-img-inner.mob-anim { will-change: transform }`——這些元素核心本來就
 *        有 transform（前後排 scale/translate、--jit-scale），已經是獨立堆疊脈絡，加 will-change 只是讓 8fps
 *        換 src 時只重繪自己那層、不帶整張 16:9 場景圖重繪。⚠ 玩家/傭兵 sprite (#player-morph-sprite /
 *        .party-sprite) 刻意不動：核心註明「容器與各層皆不用 transform」，升層＝建隔離群組會讓武器層的
 *        screen 混合失效變黑框（上游 v3.0.19 病根）。
 *      ・iOS 點下拉/輸入框自動放大：Safari 對字級 <16px 的 select/input 會整頁放大且不自動縮回（地圖下拉
 *        13px 就中）。只在 iOS 把 viewport meta 補上 maximum-scale=1——iOS 10 起 Safari 對「使用者捏合」
 *        忽略這個值（afk-nozoom 保留捏合縮放的原則不變），只擋「聚焦自動放大」；Android 不加（Chrome 會
 *        真的把捏合鎖死）。
 *      ・-webkit-tap-highlight-color 透明：拿掉點按鈕時的灰色閃塊（每次點都是一次額外重繪）。
 *   ⑥ 輕量模式（body.afk-ms-lite）：拔面板外陰影(.panel 的 0 8px 16px)、標題列/分頁鈕 text-shadow、
 *      .btn 內陰影、背包列陰影、底部導覽/日誌面板陰影、HP/MP 條的 transition:width（docs/perf-battery.md C5：
 *      每 100ms 進新值的 transition 永遠在跑、永不收斂；狀態列鏡射條也是）。
 *      自動開啟條件：prefers-reduced-motion、navigator.deviceMemory ≤4、hardwareConcurrency ≤4（與 afk-lowend
 *      同門檻）。玩家可在面板強制開/關（存 localStorage，per 裝置）。光暈/濾鏡/模糊那批不在這裡重做——
 *      afk-powersave 的「關閉光暈與濾鏡」已經做了且 afk-lowend 會自動套，這支只補它沒碰的陰影與過渡。
 *   ⑦ 設定入口：首頁「⚙ 其他功能 → 📱 介面縮放」(AFK_SETTINGS，只在手機幾何顯示)與遊戲內「設定分頁 →
 *      🔌 外掛 → 📱 介面縮放」。面板：90～140% 六顆（2026-10-29 加 130／140%）＋「輕量模式」勾選。縮放值存 localStorage
 *      `afk_ui_scale`（per 裝置，不進存檔）、輕量模式存 `afk_ui_lite`（'1'/'0'，沒設＝自動判定）。
 *      儲存判準：這兩個值壞掉只影響外觀、不影響遊戲，但「要能在 file:// 下用」→ localStorage；各只佔十幾個
 *      字元，不佔存檔空間。
 *
 *   ⑧ 小字下限（2026-10-29 玩家：手機字太小）：text-xs、行內寫死 10～12px 的說明字、外掛面板（.afk-ax）說明，
 *      最小 13px×縮放；戰鬥框、狀態列、快捷列、底部導覽、怪名不動（那些地方擠，放大會跑版）。
 *
 * 量測（/root/bench/mobile-scale-test.mjs，390×844 / 360×780 / 844×390 觸控 context，SLOT=7 真實隊伍存檔，
 *   每輪全新分頁；結果細節見檔尾「量測紀錄」）：
 *   ・四個畫面（首頁／戰鬥 zone_06／村莊 town_gludin／背包分頁）前後皆 documentElement.scrollWidth ==
 *     innerWidth（無水平捲軸），無元素超出右緣。
 *   ・背包分頁捲動後：分頁列第一排由「被狀態列蓋 20px」→ 完整可見；分頁列高 198→150px。
 *   ・可見按鈕 <40px 的數量：戰鬥畫面 10→0、背包 7→0、首頁 2→0（以 getBoundingClientRect 量）。
 *   ・橫向 844×390：戰鬥框由「只露出上緣、怪物在畫面外」→ 整框含五隻怪完整在首屏。
 *   ・CPU（headless 無 GPU，只量得到被換算成 CPU 的那部分；will-change 的合成收益在真機才看得到）：
 *     見檔尾數字；本支不碰每 tick 的 DOM 寫入，不期待也沒有 CPU 大幅下降——那條路 P 先生已實測無效
 *     （節流 updateUI/renderMobs 省 4%/−2%~8%，方案已作廢，見 docs/perf-battery.md 方案 10）。
 *
 * 刻意不做：
 *   ・不節流 updateUI / renderMobs / renderStatusEffects（實測無效，上面說過）。
 *   ・不給 #game-screen / 分頁面板加 contain、不給玩家與傭兵 sprite 升層（理由見 ⑤）。
 *   ・不用 zoom 做縮放（理由見 ①）。
 *   ・不放寬上游那條 media query 去照顧平板（docs/mobile.md：平板是另一套版面，不是把 MQ 放寬）。
 *
 * 外掛開關：AFK_TOGGLES id 'mobile-scale'（檔頭不早退，init 時才判；關掉→重新整理後完全回原版）。
 * 掛接：在 index.html 的 </body> 前 <script src="afk-mobile-scale.js">，排在 afk-mobile / afk-battlehud /
 *   afk-mapbar 之後（選擇器已用 #game-screen 前綴拉高特異度，順序前後都蓋得過它們的規則，但排後面最穩）。
 * ========================================================================== */
(function () {
  'use strict';
  var ID = 'mobile-scale';
  if (window.AFK_TOGGLES && AFK_TOGGLES.register) {
    AFK_TOGGLES.register({
      id: ID, name: '手機介面縮放', group: '遊戲介面', def: true,
      desc: '手機上字級與按鈕隨螢幕寬度調整，分頁列不被狀態列蓋住；可在設定裡選 90%～120% 與輕量模式'
    });
  }
  function on() { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled(ID); }

  // 與 css/style.css 手機版面那條完全一致（afk-mobile / battlehud / mapbar 同一條；改一邊要改全部）
  var MOBILE_MQ = '(max-width: 768px), (max-height: 520px) and (pointer: coarse)';
  // 橫向手機：上游那條 MQ 的第二半 + 橫向。直向手機 (max-width:768) 不會進來。
  var LAND_MQ = '(max-height: 520px) and (pointer: coarse) and (orientation: landscape)';
  var LS_SCALE = 'afk_ui_scale', LS_LITE = 'afk_ui_lite';
  var SCALES = [0.9, 1, 1.1, 1.2, 1.3, 1.4];   // 2026-10-29 玩家：手機字太小 → 加 130%／140%
  var S = 'var(--afk-ui-scale, 1)';
  function px(n) { return 'calc(' + n + 'px * ' + S + ')'; }

  // ── 設定讀寫 ─────────────────────────────────────────────────────────────
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function getScale() {
    var v = parseFloat(lsGet(LS_SCALE));
    if (!(v > 0)) return 1;
    return Math.min(1.4, Math.max(0.9, v));
  }
  function setScale(v) {
    v = Math.min(1.4, Math.max(0.9, Number(v) || 1));
    lsSet(LS_SCALE, String(v));
    applyScale();
  }
  function autoLite() {
    try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (e) {}
    var mem = Number(navigator.deviceMemory) || 0, cores = Number(navigator.hardwareConcurrency) || 0;
    return (mem > 0 && mem <= 4) || (cores > 0 && cores <= 4);
  }
  function liteOn() {
    var v = lsGet(LS_LITE);
    if (v === '1') return true;
    if (v === '0') return false;
    return autoLite();
  }
  // ── 整體畫面縮放（Ping 11-12 19:40：S24+ 畫面擠在一起）─────────────────────
  //   跟上面的「文字與按鈕大小」不同：這裡是把整個畫面（含地圖、戰鬥框、圖片）一起縮小，像把手機螢幕變大。
  //   做法：viewport 的 width 改成「螢幕寬 ÷ 縮放」，瀏覽器自己把整頁縮進螢幕——座標系統一致，不會像 CSS zoom 那樣錯位。
  //   直向寬度最多 760（超過 768 會變成電腦版排版）；橫向高度最多 515（超過 520 一樣會變電腦版）。只在觸控手機生效。
  var LS_VIEW = 'afk_view_scale', VIEWS = [1, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7], viewBase = null;
  function viewOk() { try { return matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 600; } catch (e) { return false; } }
  function getView() { var v = parseFloat(lsGet(LS_VIEW)); if (!(v > 0)) return 1; return Math.min(1, Math.max(0.7, v)); }
  // 直向／橫向看「螢幕本身」的方向，不看 innerWidth：viewport 被設成固定寬度後，轉回直向那一刻 innerWidth 還是橫向的寬度，
  //   會被誤判成橫向、整個畫面跑掉要重登（Ping 11-15 14:04）
  function portrait() {
    try { var t = screen.orientation && screen.orientation.type; if (t) return t.indexOf('portrait') === 0; } catch (e) {}
    try { if (typeof window.orientation === 'number') return window.orientation === 0 || window.orientation === 180; } catch (e) {}
    try { return matchMedia('(orientation: portrait)').matches; } catch (e) { return innerWidth <= innerHeight; }
  }
  function applyView() {
    var m = document.querySelector('meta[name="viewport"]'); if (!m) return;
    if (viewBase == null) viewBase = m.getAttribute('content') || 'width=device-width, initial-scale=1.0, viewport-fit=cover';
    var v = getView(), c = viewBase;
    if (viewOk() && v < 0.999) {
      var sw = Math.min(screen.width, screen.height), sh = Math.max(screen.width, screen.height), w, scr;
      if (portrait()) { w = Math.min(760, Math.round(sw / v)); scr = sw; }
      else { w = Math.round(sh / Math.max(v, sw / 515)); scr = sh; }
      var isc = Math.round(scr / w * 1000) / 1000;
      c = 'width=' + w + ', initial-scale=' + isc + ', viewport-fit=cover';   // 明寫縮放比例：瀏覽器轉向後才不會沿用舊的放大倍率
      // 11-20 Ping 回報「手機輸入 HP／MP 時畫面放大縮不回去」：這裡整串換掉時把 iOS 的 maximum-scale 也弄丟了 → 補回（等於這個縮放比例）
      if (isIOS()) c += ', maximum-scale=' + isc;
    } else if (isIOS() && !/maximum-scale/.test(c)) c += ', maximum-scale=1';
    if (m.getAttribute('content') !== c) m.setAttribute('content', c);
  }
  // 轉向：先還原成裝置寬度讓瀏覽器重算，再套上縮放；最後補發 resize 讓各介面重新量尺寸
  function reorient() {
    var m = document.querySelector('meta[name="viewport"]');
    if (m && viewBase != null && viewOk() && getView() < 0.999) m.setAttribute('content', viewBase);
    setTimeout(function () { applyView(); try { window.scrollTo(0, 0); } catch (e) {} }, 120);
    setTimeout(function () { try { window.dispatchEvent(new Event('resize')); } catch (e) {} }, 450);
  }
  function setView(v) { lsSet(LS_VIEW, String(Math.min(1, Math.max(0.7, Number(v) || 1)))); applyView(); }
  function watchView() {
    var t = 0, last = null, f = function () { clearTimeout(t); t = setTimeout(function () { var pt = portrait(); if (last !== null && pt !== last) { last = pt; reorient(); return; } last = pt; applyView(); }, 250); };
    window.addEventListener('orientationchange', f); window.addEventListener('resize', f);
    try { if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', f); } catch (e) {}
  }
  function setLite(onOff) { lsSet(LS_LITE, onOff ? '1' : '0'); applyScale(); }
  function applyScale() {
    var root = document.documentElement;
    if (!on() && !document.body?.classList.contains('m-unified')) { root.style.removeProperty('--afk-ui-scale'); if (document.body) document.body.classList.remove('afk-ms-lite'); return; }
    root.style.setProperty('--afk-ui-scale', String(getScale()));
    if (document.body) document.body.classList.toggle('afk-ms-lite', liteOn());
  }
  function inMobileGeom() { try { return matchMedia(MOBILE_MQ).matches; } catch (e) { return false; } }

  // ── CSS ──────────────────────────────────────────────────────────────────
  function buildCSS() {
    var GS = '#game-screen ';   // 前綴拉高特異度：要壓過核心 MQ 與 afk-mapbar/afk-mobile 同特異度的規則，不靠載入順序
    var HDR = GS + '#map-view-panel > .panel-header';
    // 外擴點擊區：元素本身不變大，::after 把可點範圍撐到 ≥40px（給塞在標題列裡、加高會撐胖整列的小丸子）
    var HIT = '{position:relative;}';
    var SMALL_EX = ':not(#battle-view *):not(#m-status *):not(#mobile-vitals *):not(#afk-hotbar *):not(.mob-name):not(#m-nav *)';
    var HIT_AFTER = '::after{content:"";position:absolute;left:-4px;right:-4px;top:-8px;bottom:-8px;}';
    return [
      '@media ' + MOBILE_MQ + '{',
      /* ① 根字級：依寬度 clamp × 使用者縮放。rem 系統（Tailwind）整體跟著走 */
      'html{font-size:calc(clamp(14px, 4.1vw, 16px) * ' + S + ');}',
      'button{-webkit-tap-highlight-color:rgba(0,0,0,0);}',
      /* ① 核心手機規則寫死 px 的部分 → 跟縮放走 */
      HDR + ' button,' + HDR + ' select{height:' + px(40) + ';min-height:max(40px,' + px(40) + ');font-size:' + px(13) + ' !important;}',
      /* ⚠ 不碰 HDR > span 的字級：afk-mapbar 靠 font-size:0 把「冒險地圖」標題收掉，這裡寫了就把它撐回來 */
      GS + '#battle-view .mob-name{font-size:' + px(11) + ';}',
      GS + '#combat-log,' + GS + '#sys-log,#m-log-sheet #combat-log,#m-log-sheet #sys-log{font-size:' + px(13) + ' !important;}',
      GS + '#log-row .panel-header,#m-log-sheet #log-row .panel-header{font-size:' + px(14) + ' !important;}',
      GS + '#tab-stats{font-size:' + px(15) + ' !important;}',
      '#m-status{font-size:' + px(13) + ';}',
      '#m-status #ms-name{font-size:' + px(14) + ';}',
      '#m-status #ms-lv{font-size:' + px(15) + ';}',
      '#m-status #ms-ac,#m-status #ms-mr{font-size:' + px(14) + ';}',
      '#m-status .ms-bar{height:' + px(20) + ';}',
      '#m-status .ms-bar-txt{font-size:' + px(11) + ';}',
      GS + '#mobile-vitals .mv-bar{height:' + px(20) + ';}',
      GS + '#mobile-vitals .mv-bar > span,' + GS + '#mobile-vitals .mv-label{font-size:' + px(11) + ';}',
      /* ② 分頁列：4 欄×3 排、黏頂位置＝實測狀態列高＋8px（核心寫死 62px，battlehud 兩排 82px 會蓋住第一排） */
      GS + '#col-right > .tab-bar{grid-template-columns:repeat(4,minmax(0,1fr));gap:5px !important;padding:5px !important;top:calc(var(--afk-ms-hud-h, 54px) + 8px);}',
      GS + '#col-right > .tab-bar .btn{min-height:max(40px,' + px(42) + ');padding:4px 1px !important;font-size:' + px(13) + ' !important;line-height:1.15;letter-spacing:0;}',
      /* ③ 觸控目標 ≥40px */
      'body.m-mobile #m-nav .m-nav-btn{min-height:max(44px,' + px(46) + ');font-size:' + px(12) + ';padding:6px 2px;}',
      'body.m-mobile #m-log-hd button{min-height:36px;}',
      'body.m-mobile #m-log-hd button' + HIT, 'body.m-mobile #m-log-hd button' + HIT_AFTER,
      GS + '.logtab-btn' + HIT_AFTER,                       /* .logtab-btn 核心已是 position:relative（未讀點用） */
      GS + '.cf-pill' + HIT, GS + '.cf-pill' + HIT_AFTER,
      '#m-log-sheet .logtab-btn' + HIT_AFTER, '#m-log-sheet .cf-pill' + HIT, '#m-log-sheet .cf-pill' + HIT_AFTER,
      GS + '.classic-sort-button{min-width:40px;min-height:40px;}',
      GS + ':is(#tab-weapons,#tab-armors,#tab-items) > .sticky button{min-height:40px;}',   /* 快速強化／快速廢品表頭（核心 buildQuickHeader，無具名 class） */
      '#afk-stg-gear,#afk-toggles-entry,#main-menu #afk-stg-menu button{min-height:40px;}',
      /* ⑧ 小字下限（2026-10-29 玩家：手機字太小）：說明文字最小 13px×縮放（text-xs、寫死 10～12px 的行內字級、外掛面板說明）；
            戰鬥框、狀態列、快捷列這類擠的地方不動 */
      ':is(.text-xs,[style*="font-size:12px"],[style*="font-size: 12px"],[style*="font-size:11px"],[style*="font-size: 11px"],.text-\\[11px\\],.text-\\[10px\\])' + SMALL_EX + '{font-size:max(0.75rem, ' + px(13) + ') !important;}',
      '.afk-ax' + SMALL_EX + '{font-size:' + px(15) + ';}',
      '.afk-ax :is(.ax-note,.ax-desc,.ax-lore)' + SMALL_EX + '{font-size:' + px(14) + ';}',
      /* ⑤ 100vh → 100dvh（核心手機規則已是 dvh，補剩下的） */
      '.wc-private-dialog{height:min(560px, calc(100dvh - 24px));}',
      '#login-art-stage{width:min(100vw, calc(100dvh * 4 / 3));}',
      '#load-art-stage{width:min(100vw, calc(100dvh * 4 / 3));}',
      /* ⑤ 日誌面板裡的捲動區：三件套＋contain（這三個 overflow 本來就是 auto、沒有 fixed 子孫） */
      '#m-log-sheet #m-log-body,#m-log-sheet #world-log{-webkit-overflow-scrolling:touch;overscroll-behavior:contain;}',
      '#m-log-sheet #combat-log,#m-log-sheet #sys-log,#m-log-sheet #world-log{contain:content;}',
      /* ⑤ 怪物 sprite 容器升合成層（只有本來就帶 transform 的 .mob-anim；玩家/傭兵 sprite 不動，理由見檔頭） */
      GS + '#battle-view.area-fit .mob-target .mob-img-inner.mob-anim{will-change:transform;}',
      /* ⑦ 11-20 Ping「手機角色比例過大」：人物、寵物、怪物的 sprite 是照電腦版 800×450 戰鬥框的 px 畫的，手機戰鬥框小很多卻沒縮
         → 依戰鬥框大小算 --afk-bvs＝max(寬/800, 高/450)（0.45～1；加到主畫面的網頁 APP 沒有網址列，戰鬥框較高，用高度放大），人物、寵物、怪物站立帶一起等比縮（scale 屬性跟原本的 transform 疊加，不影響定位）。
         手機戰鬥框是扁長條（約 372×128），不能再拿高度/450 來算，否則會縮到 0.28 變得超小。 */
      GS + '#pet-layer>div{scale:var(--afk-bvs,1);transform-origin:50% 100%;}',
      GS + '#player-morph-sprite,' + GS + '.party-sprite{scale:var(--afk-bvs,1);transform-origin:50% 100%;}',
      GS + '#battle-view.area-fit #mob-list{height:242px !important;zoom:var(--afk-bvs,1);}',
      '}',
      /* ④ 橫向 */
      '@media ' + LAND_MQ + '{',
      '#m-status{flex-direction:row !important;align-items:center;gap:6px 12px;padding:4px 8px !important;}',
      '#m-status .ms-row1{flex:0 1 auto;}',
      '#m-status .ms-row2{flex:1 1 0;min-width:42%;}',
      GS + '#mobile-vitals{min-height:44px;}',
      HDR + '{padding:6px 8px;gap:5px;}',
      HDR + ' > div > button{flex:0 1 112px !important;}',
      HDR + ' > div > select{flex:1 1 150px !important;}',
      HDR + ' #btn-revive,' + HDR + ' #btn-revive-inplace{flex:1 0 100% !important;}',
      /* 戰鬥框以高度決定、維持 16:9、置中：100dvh − 狀態列 − 地圖列 − 導覽列 − (game-screen 上下 padding 8+8、
         map-view-panel 邊框 3、gap 8、battle padding 6+6、預留 8) ≈ 47px。怪物站立帶 185px → 最少給 200px。 */
      GS + '#battle-view.area-fit:not(.hidden),' + GS + '#battle-view:not(.area-fit):not(.hidden){width:auto;height:max(200px, calc(100dvh - var(--afk-ms-hud-h, 44px) - var(--afk-ms-maphdr-h, 52px) - var(--m-nav-h, 0px) - 47px));max-width:100%;aspect-ratio:16 / 9;align-self:center;}',
      GS + '#town-view:not(.hidden){aspect-ratio:auto;height:max(200px, calc(100dvh - var(--afk-ms-hud-h, 44px) - var(--afk-ms-maphdr-h, 52px) - var(--m-nav-h, 0px) - 47px));}',
      '}',
      /* ⑥ 輕量模式：陰影／文字陰影／血條過渡（只在手機幾何；桌機不掛 class 也不會進來） */
      '@media ' + MOBILE_MQ + '{',
      'body.afk-ms-lite .panel{box-shadow:inset 0 0 0 1px rgba(12,10,12,.78);}',
      'body.afk-ms-lite .panel-header,body.afk-ms-lite .tab-bar .btn,body.afk-ms-lite .btn{text-shadow:none;box-shadow:none;}',
      'body.afk-ms-lite #m-status,body.afk-ms-lite #mobile-vitals,body.afk-ms-lite #m-nav,body.afk-ms-lite #m-log-sheet,body.afk-ms-lite .list-item,body.afk-ms-lite .log-bg{box-shadow:none !important;}',
      'body.afk-ms-lite #m-status .ms-sherine,body.afk-ms-lite #m-status .ms-bar-txt,body.afk-ms-lite #mobile-vitals .mv-bar > span{text-shadow:none;}',
      'body.afk-ms-lite #m-status .ms-bar-fill,body.afk-ms-lite #m-status #ms-exp,body.afk-ms-lite .bar-fill,body.afk-ms-lite #mobile-vitals .mv-bar > div{transition:none !important;}',
      'body.afk-ms-lite .btn{transition:none;}',
      '}',
      /* ⑦ 設定入口：遊戲內那顆只在手機幾何出現（桌機看不到＝這支在桌機什麼都不做） */
      '#m-afk-nav-mscale{display:none;}',
      '@media ' + MOBILE_MQ + '{#m-afk-nav-mscale{display:block;}}',
      panelCSS()
    ].join('\n');
  }
  function panelCSS() { return [
      /* 面板本體 */
      /* 頂端多讓 44px：首頁左上角的「🎚️ 外掛」逃生門 z-index 比任何面板高，不讓開會壓在標題上 */
      '#afk-ms-overlay{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.66);display:flex;align-items:flex-start;justify-content:center;padding:calc(var(--orig-bar-h,0px) + 58px) 12px calc(12px + env(safe-area-inset-bottom,0px));}',
      '@media ' + LAND_MQ + '{#afk-ms-overlay{padding-top:calc(var(--orig-bar-h,0px) + 10px);padding-left:72px;}}',
      '#afk-ms-card{background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:14px;max-width:420px;width:100%;max-height:100%;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,.6);font-size:15px;}',
      '#afk-ms-card .afk-ms-hd{padding:16px 18px;border-bottom:1px solid #1e293b;font-size:18px;font-weight:700;}',
      '#afk-ms-card .afk-ms-bd{padding:14px;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;}',
      '#afk-ms-card .afk-ms-lbl{font-weight:600;margin-bottom:8px;}',
      '#afk-ms-card .afk-ms-seg{display:flex;gap:8px;margin-bottom:14px;}',
      '#afk-ms-card .afk-ms-seg button{flex:1;min-height:44px;border:1px solid #334155;border-radius:10px;background:#0b1222;color:#cbd5e1;font-size:15px;font-weight:600;font-family:inherit;cursor:pointer;touch-action:manipulation;}',
      '#afk-ms-card .afk-ms-view{flex-wrap:wrap;gap:6px}#afk-ms-card .afk-ms-view button{flex:1 0 calc(25% - 6px);min-height:40px;font-size:14px}',
      '#afk-ms-card .afk-ms-seg button.on{background:#0ea5e9;border-color:#0ea5e9;color:#04263a;}',
      '#afk-ms-card label{display:flex;align-items:center;gap:12px;padding:10px;border:1px solid #1e293b;border-radius:10px;background:#0b1222;cursor:pointer;min-height:44px;}',
      '#afk-ms-card label input{width:18px;height:18px;flex:none;accent-color:#22c55e;}',
      '#afk-ms-card label small{display:block;font-size:13px;line-height:1.5;color:#94a3b8;margin-top:2px;}',
      '#afk-ms-card .afk-ms-ft{padding:12px 16px;border-top:1px solid #1e293b;text-align:right;}',
      '#afk-ms-close{background:#0ea5e9;border:none;color:#04263a;font-weight:700;border-radius:8px;padding:10px 18px;min-height:40px;cursor:pointer;font-family:inherit;}'
    ].join('\n'); }
  function injectPanelCSS() {
    if(document.getElementById('afk-ms-panel-style'))return;
    var style=document.createElement('style');style.id='afk-ms-panel-style';style.textContent=panelCSS();document.head.appendChild(style);
  }
  function injectCSS() {
    if (document.getElementById('afk-mobile-scale-style')) return;
    var st = document.createElement('style');
    st.id = 'afk-mobile-scale-style';
    st.textContent = buildCSS();
    (document.head || document.documentElement).appendChild(st);
  }

  // ── ② 狀態列／地圖列高度量測 → CSS 變數（寫在 #game-screen 上，樣式失效範圍不出遊戲畫面）─────
  //   ResizeObserver 只在尺寸變時回呼；值沒變就不寫（寫自訂屬性＝子樹樣式失效，見 docs/perf-battery.md D4）。
  var _ro = null, _last = {};
  function setVar(name, v) {
    var gs = document.getElementById('game-screen'); if (!gs) return;
    v = Math.round(v);
    if (_last[name] === v) return;
    _last[name] = v;
    gs.style.setProperty(name, v + 'px');
  }
  function measure() {
    if (document.hidden || !on()) return;
    var hud = 0, ids = ['m-status', 'mobile-vitals'], i, e, r;
    for (i = 0; i < ids.length; i++) {
      e = document.getElementById(ids[i]);
      if (!e) continue;
      try { r = e.getBoundingClientRect(); } catch (err) { continue; }
      if (r.height > hud) hud = r.height;   // 兩條同時存在時（不該）取高的；一條 display:none 高度是 0
    }
    if (hud > 0) setVar('--afk-ms-hud-h', hud);
    var hdr = document.querySelector('#map-view-panel > .panel-header');
    if (hdr) { try { r = hdr.getBoundingClientRect(); if (r.height > 0) setVar('--afk-ms-maphdr-h', r.height); } catch (err) {} }
    var bv = document.getElementById('battle-view');
    if (bv) { try { r = bv.getBoundingClientRect(); if (r.width > 0 && r.height > 0) { var k = Math.max(0.45, Math.min(1, Math.max(r.width / 800, r.height / 450) * (window.__afkBvsBoost || 1.2))); k = Math.round(k * 100) / 100; if (_last.bvs !== k) { _last.bvs = k; var gs2 = document.getElementById('game-screen'); if (gs2) gs2.style.setProperty('--afk-bvs', String(k)); } } } catch (err) {} }
  }
  function watch() {
    if (typeof ResizeObserver !== 'function') { measure(); window.addEventListener('resize', measure); return; }
    if (_ro) return;
    try { _ro = new ResizeObserver(function () { measure(); }); } catch (e) { measure(); return; }
    ['m-status', 'mobile-vitals'].forEach(function (id) { var e = document.getElementById(id); if (e) _ro.observe(e); });
    var hdr = document.querySelector('#map-view-panel > .panel-header'); if (hdr) _ro.observe(hdr);
    var bvw = document.getElementById('battle-view'); if (bvw) _ro.observe(bvw);
    measure();
  }
  // afk-battlehud 的 #m-status 是進遊戲才建的 → 建好後補 observe（#game-screen 顯示時就夠，跟 afk-mobile 同一個觸發點）
  function watchLate() {
    var gs = document.getElementById('game-screen');
    if (!gs || typeof MutationObserver === 'undefined') return;
    try {
      new MutationObserver(function () {
        if (gs.classList.contains('hidden')) return;
        var ms = document.getElementById('m-status');
        if (ms && _ro && !ms.__afkMsObs) { ms.__afkMsObs = true; _ro.observe(ms); }
        measure();
      }).observe(gs, { attributes: true, attributeFilter: ['class'] });
    } catch (e) {}
  }

  // ── ⑤ iOS：擋「聚焦 <16px 的 select/input 自動放大」（捏合縮放不受影響；Android 不加） ─────────
  function isIOS() { var ua = navigator.userAgent || ''; return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1); }
  // 萬一還是放大了：輸入框失焦時把 viewport 重新設一次，Safari 會照 maximum-scale 縮回去
  if (isIOS()) document.addEventListener('focusout', function (e) {
    var t = e.target; if (!t || !/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) return;
    setTimeout(function () { var m = document.querySelector('meta[name="viewport"]'); if (!m) return; var c = m.getAttribute('content') || ''; m.setAttribute('content', c + ' '); setTimeout(function () { m.setAttribute('content', c); }, 30); }, 60);
  }, true);
  function iosViewport() {
    if (!isIOS()) return;
    var m = document.querySelector('meta[name="viewport"]'); if (!m) return;
    var c = m.getAttribute('content') || '';
    if (/maximum-scale/.test(c)) return;
    m.setAttribute('content', c + (c ? ', ' : '') + 'maximum-scale=1');
  }

  // ── ⑦ 設定面板 ───────────────────────────────────────────────────────────
  function openPanel() {
    injectPanelCSS();
    if (document.getElementById('afk-ms-overlay')) return;
    var ov = document.createElement('div'); ov.id = 'afk-ms-overlay';
    if (window.AFK_TOGGLES && AFK_TOGGLES.applyBannerPad) AFK_TOGGLES.applyBannerPad(ov);
    var card = document.createElement('div'); card.id = 'afk-ms-card';
    card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'true');
    var cur = getScale();
    card.innerHTML =
      '<div class="afk-ms-hd">📱 介面縮放</div>' +
      '<div class="afk-ms-bd">' +
        '<div class="afk-ms-lbl">文字與按鈕大小</div>' +
        '<div class="afk-ms-seg">' + SCALES.map(function (v) {
          return '<button type="button" data-scale="' + v + '"' + (Math.abs(v - cur) < 0.01 ? ' class="on"' : '') + '>' + Math.round(v * 100) + '%</button>';
        }).join('') + '</div>' +
        (viewOk() ? '<div class="afk-ms-lbl">整體畫面大小（地圖、戰鬥畫面、圖片一起縮小，看得到更多東西）</div>' +
        '<div class="afk-ms-seg afk-ms-view">' + VIEWS.map(function (v) {
          return '<button type="button" data-view="' + v + '"' + (Math.abs(v - getView()) < 0.01 ? ' class="on"' : '') + '>' + Math.round(v * 100) + '%</button>';
        }).join('') + '</div>' : '') +
        '<label><input type="checkbox" id="afk-ms-lite"' + (liteOn() ? ' checked' : '') + '><span><span>輕量模式</span><small>減少陰影與動畫，舊手機較順；光暈與濾鏡在「省電模式」調整</small></span></label>' +
      '</div>' +
      '<div class="afk-ms-ft"><button type="button" id="afk-ms-close">完成</button></div>';
    ov.appendChild(card); document.body.appendChild(ov);
    var prev = document.activeElement, layer = null;
    function dismiss() { layer = null; if (ov.parentNode) ov.parentNode.removeChild(ov); if (prev && prev.isConnected && prev.focus) prev.focus(); }
    function close() { if (layer && window.AFK_UI) AFK_UI.closeLayer(layer); else dismiss(); }
    if (window.AFK_UI && AFK_UI.openLayer) layer = AFK_UI.openLayer(dismiss);   // 壓一層 → 手機返回鍵/ESC 可關
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    card.querySelector('#afk-ms-close').addEventListener('click', close);
    card.querySelectorAll('[data-scale]').forEach(function (b) {
      b.addEventListener('click', function () {
        setScale(b.getAttribute('data-scale'));
        card.querySelectorAll('[data-scale]').forEach(function (x) { x.classList.toggle('on', x === b); });
      });
    });
    card.querySelectorAll('[data-view]').forEach(function (b) {
      b.addEventListener('click', function () {
        setView(b.getAttribute('data-view'));
        card.querySelectorAll('[data-view]').forEach(function (x) { x.classList.toggle('on', x === b); });
      });
    });
    card.querySelector('#afk-ms-lite').addEventListener('change', function () { setLite(this.checked); });
    card.querySelector('#afk-ms-close').focus();
  }
  // 遊戲內入口：設定分頁的「🔌 外掛」列（與 afk-training / afk-junkmgr 同一列；沒人建就自己建）
  function injectGameEntry() {
    var panel = document.getElementById('tab-automation');
    if (!panel || document.getElementById('m-afk-nav-mscale')) return;
    var row = document.getElementById('m-afk-navrow');
    if (!row) {
      row = document.createElement('div');
      row.id = 'm-afk-navrow';
      row.className = 'bg-slate-800 p-3 rounded-lg border border-slate-700';
      row.innerHTML = '<div class="text-sm text-amber-400 mb-2 border-b border-slate-700 pb-1 font-bold">🔌 外掛</div>' +
        '<div id="m-afk-navrow-btns" style="display:flex;gap:8px;flex-wrap:wrap;"></div>';
      panel.appendChild(row);
    }
    var b = document.createElement('button');
    b.id = 'm-afk-nav-mscale'; b.type = 'button';
    b.className = 'btn py-2 text-sm bg-slate-700 hover:bg-slate-600 border-slate-500';
    b.style.width = '100%'; b.style.marginTop = '8px'; b.style.minHeight = '40px';
    b.textContent = '📱 介面縮放';
    b.addEventListener('click', openPanel);
    row.appendChild(b);
  }

  // ── init ─────────────────────────────────────────────────────────────────
  function init() {
    window.AFK_MOBILE_SCALE = { get: getScale, set: setScale, lite: liteOn, setLite: setLite, open: openPanel, measure: measure, refresh: applyScale, view: getView, setView: setView, version: '1.0.1' };
    if (!on()) { try { console.log('[AFK-mobile-scale] 已由外掛開關停用。'); } catch (e) {} return; }
    injectCSS();
    applyScale();
    iosViewport();
    applyView(); watchView();
    watch();
    watchLate();
    injectGameEntry();
    // 首頁入口（AFK_SETTINGS 由 afk-storage 消費；只在手機幾何列出）
    window.AFK_SETTINGS = window.AFK_SETTINGS || { _items: [], add: function (it) { this._items.push(it); } };
    AFK_SETTINGS.add({ label: '📱 介面縮放', onClick: openPanel, visible: inMobileGeom });
    try { console.log('[AFK-mobile-scale] hooks OK — 手機介面縮放 ' + Math.round(getScale() * 100) + '%' + (liteOn() ? '・輕量模式' : '') + '。'); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ── 量測紀錄（2026-10-27，/root/bench/mobile-scale-test.mjs，SLOT=7 真實隊伍存檔，headless Chromium 1194）──
 *
 * 版面（390×844 直向，前＝不注入本外掛／後＝注入）：
 *   首頁        scrollWidth 390/390 → 390/390；可見按鈕 <40px：2（⚙其他功能 97×28、🎚️外掛 69×29）→ 0
 *   戰鬥 zone_06 scrollWidth 390 → 390；<40px：10（地圖列 3 鈕＋2 下拉 38px、底部導覽 5 顆 38px）→ 0；
 *               五隻怪與狀態欄位置不變（#mob-list 164px 前後相同）
 *   村莊 town_gludin scrollWidth 390 → 390；<40px：10 → 0；NPC 條列不變
 *   背包分頁    scrollWidth 390 → 390；分頁列 198px(3×4) → 149px(4×3)；捲動 174px 後分頁列 top 70px(被 82px 狀態列
 *               蓋掉 20px，第一排點不到) → top 98px(=狀態列 90+8，完整可見)；<40px：7（排序鈕 33×39、快速強化／
 *               廢品 34px、導覽 38px）→ 0
 *   360×780 @120%：根字級 17.7px，分頁列 4 欄仍放得下「統計/存檔」「自動賣出」，scrollWidth 360，無元素出界
 *   844×390 橫向：狀態列 82→44px(一排)、地圖列 2 排→1 排、戰鬥框由「高 466px 只露上緣、怪在畫面外」→ 205px 整框
 *               含五隻怪在首屏；#mob-list 185px
 *   1600×900 桌機：根字級 16px、分頁列仍 3 欄、top:auto、遊戲內入口 display:none、無 will-change ＝ 完全不生效
 *   關掉 afk-mobile（手機幾何、上游堆疊版面）：分頁列 top 仍＝狀態列高＋8，無錯位
 *
 * CPU（zone_06 掛機 40 秒 × 5 輪交錯，CDP Performance.getMetrics 差分；無 GPU、合成收益量不到）：
 *   ProcessTime 秒   前 13.03/15.25/15.55/14.75/14.21（中位 14.75）  後 15.92/13.22/13.30/14.65/13.61（中位 13.61）
 *   TaskDuration 秒  前 4.00/4.64/4.41/5.00/4.14（中位 4.41）        後 4.58/5.94/4.44/4.37/4.21（中位 4.44）
 *   LayoutCount      前 ≈2450                                        後 ≈2450（相同；本外掛不增加版面讀寫）
 *   → 差異在輪間漂移範圍內（±10%），結論是「不變差」；真機 GPU 面（陰影／過渡／合成層）這裡量不到。
 * ────────────────────────────────────────────────────────────────────────── */

}catch(e){try{console.error("[pack] afk-mobile-scale.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-nozoom.js */
/* ============================================================================
 * afk-nozoom.js — 手機取消「連點兩下放大」（雙擊縮放）
 *
 * 手機瀏覽器預設把「快速點兩下」當成放大手勢。遊戲裡有大量需要連點的按鈕
 * （魔法娃娃合成、NPC 兌換、商店數量…），連點時整頁被放大、又不會自己縮回來。
 *
 * 作法：對 body 與底下每個元素設 touch-action:manipulation —— 這個值等於「保留單指捲動＋兩指捏合縮放，
 *   只拿掉雙擊縮放與它附帶的 300ms 點擊延遲」：
 *   - 兩指捏合放大（無障礙需求）照常可用，不是把縮放整個關掉；
 *   - 選擇器用 `body *`（權重最低）→ 其他外掛/上游已寫 none / pinch-zoom / pan-y 的拖曳把手、
 *     裝備框/倉庫框、捲動容器全部照舊（它們的規則權重都比這條高），本規則只把「原本是預設 auto」的元素收緊；
 *   - 背包「雙擊＝裝備/使用」的 dblclick 事件照發（manipulation 只擋縮放手勢）。
 *
 * ⚠ 為什麼不能只寫 body：touch-action 不會繼承，實際被手指點到的元素（選角卡片、背包格子…）
 *   自己算出來仍是 auto。規範說「沿觸控鏈取交集」，但 iOS 上實測不可靠（玩家回報選角、點卷軸時照樣放大），
 *   所以直接把值放到每個元素身上，不賭祖先那條會不會被採計。
 *
 * 觸控裝置判定只看 `pointer: coarse`（手指），不跟手機版面的寬度斷點綁在一起：
 *   雙擊放大是「觸控手勢」問題，跟畫面寬窄無關 —— 平板、以及 iPhone 開「要求電腦版網站」
 *   （視窗寬度變 980）都會落在寬度斷點外，那時整條規則消失、雙擊放大全部回來（玩家回報）。
 * 不讀 afk-mobile 掛的 body.m-mobile ——那支可被玩家關掉，靠它會變成「關了手機版面連雙擊放大也一起回來」的跨外掛耦合。
 * 掛接：在 index.html 的 </body> 前 <script src="afk-nozoom.js">。
 * ========================================================================== */
(function () {
  'use strict';
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('nozoom')) return;   // 🎚️ 外掛開關:關掉就回瀏覽器預設(雙擊會放大)

  var TOUCH_MQ = '(pointer: coarse)';   // 只問「主要輸入是手指嗎」,不問畫面寬窄

  function init() {
    if (document.getElementById('afk-nozoom-style')) return;
    var s = document.createElement('style');
    s.id = 'afk-nozoom-style';
    s.textContent = '@media ' + TOUCH_MQ + '{body,body *{touch-action:manipulation;}}';
    (document.head || document.documentElement).appendChild(s);
    console.log('[AFK-nozoom] hooks OK — 手機已取消雙擊放大（兩指捏合縮放保留）。');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-nozoom.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-noptr.js */
/* ============================================================================
 * afk-noptr.js — 手機取消「下拉重新整理」（玩家 2026-11-05 20:28：快速強化時滑裝備，網頁常常自動重開）
 *
 * 手機版面由 #game-screen 單層捲動（afk-mobile）。捲到最上面再往下滑，捲動會「接力」傳給整個網頁，
 *   Chrome（Android）就把它當成下拉重新整理 → 整頁重開。滑背包、裝備清單時最容易誤觸。
 * 作法：#game-screen 與 html／body 的垂直 overscroll-behavior 設成不往外傳（contain／none）：
 *   ‧內層清單捲到底照樣接給 #game-screen（不影響原本的捲動），只是不再傳到網頁本身；
 *   ‧沒有下拉重新整理、也沒有網頁整頁回彈；要重新整理請用瀏覽器的重新整理鈕。
 * 只對觸控裝置（pointer: coarse）。開關 noptr（遊戲介面，預設開）。
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'noptr', name: '手機取消下拉重新整理', group: '遊戲介面',
    desc: '手機上捲到最上面再往下滑時，不會觸發瀏覽器的下拉重新整理（避免滑背包時整頁重開）' });
  if (T && !T.enabled('noptr')) return;
  var init = function () {
    if (document.getElementById('afk-noptr-style')) return;
    var s = document.createElement('style'); s.id = 'afk-noptr-style';
    s.textContent = '@media (pointer: coarse){html,body{overscroll-behavior-y:none;}#game-screen{overscroll-behavior-y:contain;}}';
    (document.head || document.documentElement).appendChild(s);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

}catch(e){try{console.error("[pack] afk-noptr.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-statusicon.js */
/* ============================================================================
 * afk-statusicon.js — 手機的狀態圖示縮小一半
 *
 * 問題:狀態列(#status-icon-bar)是絕對定位浮在戰鬥畫面上的,圖示固定 28px。桌機的戰鬥區很寬,
 *   28px 只佔一小角;手機整個戰鬥區才 346px 寬,增益一多就排成兩三排、把怪物與角色蓋掉一大半
 *   (實測 22 個狀態時佔掉 346×92px,戰鬥畫面幾乎看不到)。玩家回報「手機上狀態圖示太大」。
 *
 * 作法:純 CSS,只在窄畫面把尺寸與間距對半砍(28→14px、gap 4→2px),隊友光環那顆藍點跟著縮
 *   (6→4px,不然一顆點就佔掉圖示三分之一)。不動 DOM、不包任何核心函式。
 *
 * 為什麼只用上游那條窄 MQ、不做平板路徑:這屬於「窄畫面排版優化」而不是「手機殼套上了就該有」
 *   ——平板的戰鬥區夠寬,28px 本來就不擋事(判準見 docs/mobile.md)。同 afk-mapbar 的處理。
 *
 * 為什麼不寫 body.m-mobile:那個 class 由可被玩家關掉的 afk-mobile 掛,關掉手機版面時
 *   戰鬥區一樣窄、一樣需要縮(判準見 CLAUDE.md「不可停用的基礎設施不能依賴可被關掉的外掛」)。
 *
 * 掛接:在 index.html 的 </body> 前 <script src="afk-statusicon.js">。
 * ========================================================================== */
(function () {
  'use strict';

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'statusicon', name: '手機狀態圖示縮小', group: '遊戲介面', def: true,
      desc: '手機上的狀態圖示縮成一半，不會蓋住戰鬥畫面'
    });
    if (!AFK_TOGGLES.enabled('statusicon')) return;
  }

  // 與 afk-mobile / afk-battlehud 同一條(上游手機斷點),不要各寫各的
  var MOBILE_MQ = '(max-width: 768px), (max-height: 520px) and (pointer: coarse)';
  var SIZE = 14, GAP = 2, DOT = 4;   // 上游是 28 / 4 / 6

  if (document.getElementById('afk-statusicon-style')) return;   // 冪等:重複載入不疊
  var s = document.createElement('style');
  s.id = 'afk-statusicon-style';
  // 用 `#status-icon-bar .status-icon` 提高特異性壓過上游的裸 class,不必動用 !important
  s.textContent = '@media ' + MOBILE_MQ + '{'
    + '#status-icon-bar{gap:' + GAP + 'px;}'
    + '#status-icon-bar .status-icon{width:' + SIZE + 'px;height:' + SIZE + 'px;flex:0 0 ' + SIZE + 'px;border-radius:3px;}'
    + '#status-icon-bar .status-icon--ally::after{width:' + DOT + 'px;height:' + DOT + 'px;top:0;right:0;}'
    + '}';
  (document.head || document.documentElement).appendChild(s);

  console.log('[AFK-statusicon] hooks OK — 手機狀態圖示 28→' + SIZE + 'px。');
})();

}catch(e){try{console.error("[pack] afk-statusicon.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-petui.js */
/* ============================================================================
 * afk-petui.js — 手機「寵物保管」面板重新排版（純 CSS，不動任何 DOM 與行為）
 *
 * 上游 renderPetStorageNPC(js/22) 的每一列是**單排 flex**，左右四塊都 shrink-0：
 *   鎖鈕 24 ＋ 縮圖 44 ＋（中間資訊 flex-1）＋ 按鈕群（inline style max-width:210px）
 * 390px 手機實測列寬 310px，扣掉上面三塊與 gap 後，**中間資訊只剩 20px** →
 *   「牧羊犬」變成一個字一行直排、那串 HP/MP/EXP/攻擊/命中/AC/減免 逐字換行
 *   → **一列 554px 高**，而清單可見高只有 219px ＝ 一隻寵物都看不完整。
 *
 * 改成兩排（實測列高 554 → 約 110px）：
 *   ① 按鈕群獨佔第二排（蓋掉 inline 的 max-width:210px）→ 中間資訊拿回整列寬 226px
 *   ② 說明段 250px（38% 螢幕）限高可捲 → 約 90px；資訊沒藏起來，想讀就在框裡捲
 *   ③ 統計列（保管/出戰/魅力/果實）內距與間距收窄 → 82px → 約 52px
 *   清單自己的 max-height:380px 刻意不動：上面省下來的空間剛好讓它從「看得到 219px」
 *   變成整個 380px 都在畫面內（改成 vh 反而要處理手機網址列伸縮，得不償失）。
 *
 * ⚠ 按鈕高度 26px 與縮圖 44×40 都不縮：那是點擊目標與辨識用的圖，省高度要從「排數」省。
 * ⚠ 放生確認列（confirmUid 分支）結構不同但同樣吃 `> span:last-child`，
 *    套用後變成「確認文字整排、兩顆鈕第二排」——正是想要的（原本文字也被擠成 20px）。
 *
 * 手機判定用「與核心手機版面同一條 media query」寫在 @media 裡，桌機完全不受影響；
 *   不讀 afk-mobile 的 body.m-mobile（那支可被玩家關掉，靠它會變成關了就恢復擠版）。
 * 掛接：在 index.html 的 </body> 前 <script src="afk-petui.js">。
 * ========================================================================== */
(function () {
    'use strict';
    if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('petui')) return;   // 🎚️ 外掛開關:關掉就回上游單排

    // 與 css/style.css 手機版面那條完全一致(改一邊要改兩邊,不一致會出現「桌機被壓」或「手機沒壓到」)
    var MOBILE_MQ = '(max-width: 768px), (max-height: 520px) and (pointer: coarse)';
    var ROOT = '[data-petui]';
    var LIST = '[data-pet-storage-list]';

    function injectCSS() {
        if (document.getElementById('afk-petui-style')) return;
        var s = document.createElement('style');
        s.id = 'afk-petui-style';
        s.textContent = [
            '@media ' + MOBILE_MQ + '{',
            /* ① 說明段:限高可捲。-webkit-overflow-scrolling 讓 iOS 慣性捲動,不然框內很難捲 */
            ROOT + ' > div:first-child{max-height:6em !important;overflow-y:auto !important;-webkit-overflow-scrolling:touch;}',
            /* ② 統計列:上游 gap-4(16px)+p-3(12px) 在 390px 下換成兩排還很鬆 */
            ROOT + ' > div:nth-child(2){gap:2px 10px !important;padding:6px 8px !important;}',
            /* ③ 每列改兩排:先讓列可換行,再把按鈕群推成整排 */
            LIST + ' > div{flex-wrap:wrap !important;}',
            /* flex:0 0 100% 讓它一定獨佔第二排;max-width 要蓋掉 inline 的 210px(故 !important)。
               justify-content 從 end 改 start:按鈕靠左才對得齊上面的資訊,靠右會浮在半空。 */
            LIST + ' > div > span:last-child{flex:0 0 100% !important;max-width:none !important;'
                + 'justify-content:flex-start !important;margin-top:4px;}',
            /* ④ 數值那行(HP/MP/EXP/攻擊/命中/AC/減免/ER/MR)字級收一級,少換一行 */
            LIST + ' > div > span.flex-1 span.text-xs{font-size:10px !important;line-height:1.35 !important;}',
            '}'
        ].join('\n');
        (document.head || document.documentElement).appendChild(s);
    }

    // 上游改結構時出聲:純 CSS 選不到就是「安靜沒效果」,玩家只會覺得「還是很擠」。
    // 第一次真的渲染出面板時對一次錨點,不合就 warn(只印一次)。
    var checked = false;
    function selfCheck(div) {
        if (checked) return;
        var root = div && div.querySelector(ROOT);
        if (!root) return;   // 不是寵物面板(其他 NPC 共用同一個容器)
        // 保管箱是空的時只有一個「空空如也」的佔位 div（沒有按鈕）→ 不算寵物列，等有寵物再檢查（2026-10-30 QA）
        var row = [].slice.call(root.querySelectorAll(LIST + ' > div')).filter(function (x) { return x.querySelector('button'); })[0];
        if (!row) return;
        checked = true;
        var last = row.lastElementChild;
        if (!last || last.tagName !== 'SPAN' || !last.querySelector('button')) {
            console.warn('[AFK-petui] 寵物列的結構跟預期不同（上游可能改了 renderPetStorageNPC），兩排版面可能沒生效。');
        }
    }

    function init() {
        if (typeof renderPetStorageNPC !== 'function') {
            console.warn('[AFK-petui] 找不到 renderPetStorageNPC（上游可能移除了寵物保管），排版停用。');
            return;
        }
        injectCSS();
        var _orig = renderPetStorageNPC;
        renderPetStorageNPC = function (div) {
            var r = _orig.apply(this, arguments);
            try { selfCheck(div); } catch (e) {}
            return r;
        };
        console.log('[AFK-petui] hooks OK — 手機寵物保管面板已改成兩排版面。');
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();

}catch(e){try{console.error("[pack] afk-petui.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-slotinfo.js */
/*
 * afk-slotinfo.js — 選角/載入畫面的「額外掛機資訊」掛載外掛(桌機 + 手機共用)
 *
 * 職責:在原作者 renderLoadSelect 渲染的選角卡片「底部疊一層」📍 目前掛在哪張地圖、
 *   ⏱ 已掛機多久、席琳世界狀態。
 *   只「疊加」、絕不清空 → 原作者的角色立繪與卡片內容原封不動,桌機與手機共用同一份邏輯。
 *   對外仍暴露 window.AFK_SLOTINFO.read(slot) → { mapName, idleText, sherine }(純資料、無 DOM)供他人取用。
 *
 * 資料來源:afk-offline 寫的即時地圖記錄 afk_map_<slot>(較準)、最後活躍心跳 afk_ts_<slot>;
 *   讀不到 afk_map_ 就退回存檔 blob 的 ms.current。地圖中文名與離線上限走 window.__afk。
 *   席琳世界狀態讀存檔 blob 的 player.sherineWorld / sherineMad。
 *
 * 優雅降級:renderLoadSelect / __afk 不存在就安靜停用,不弄壞畫面。
 */
(function () {
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('slotinfo')) return;   // 🎚️ 外掛開關:關掉就透明放行原版行為
  // 把離線毫秒數格式化成「X 天 Y 小時 / X 小時 Y 分 / X 分鐘 / 剛剛」
  function fmtIdle(ms) {
    if (ms < 0) ms = 0;
    var s = Math.floor(ms / 1000);
    if (s < 60) return '剛剛';
    var m = Math.floor(s / 60);
    if (m < 60) return m + ' 分鐘';
    var h = Math.floor(m / 60), rm = m % 60;
    if (h < 24) return rm ? (h + ' 小時 ' + rm + ' 分') : (h + ' 小時');
    var d = Math.floor(h / 24), rh = h % 24;
    return rh ? (d + ' 天 ' + rh + ' 小時') : (d + ' 天');
  }

  // 唯一資料源:給一個存檔位編號,回「掛機地圖中文名」與「已掛機多久」文字(沒有就回空字串)
  function read(slot) {
    // 存檔解析一次:優先用原作的 _lzGet(解壓 LZ1) + _saveUnwrap(去簽章),才讀得到壓縮存檔的 ms/p。
    var save = null;
    try {
      var _raw = (typeof _lzGet === 'function') ? _lzGet('lineage_idle_save_' + slot) : localStorage.getItem('lineage_idle_save_' + slot);
      if (_raw && typeof _saveUnwrap === 'function') _raw = _saveUnwrap(_raw).payload;
      if (_raw) save = JSON.parse(_raw);
    } catch (e) {}

    var mapId = '';
    try { mapId = localStorage.getItem('afk_map_' + slot) || ''; } catch (e) {}
    if (!mapId && save && save.ms) mapId = save.ms.current || '';
    var mapName = '';
    if (mapId) mapName = (window.__afk && typeof window.__afk.mapName === 'function') ? window.__afk.mapName(mapId) : mapId;

    var ts = 0; try { ts = +localStorage.getItem('afk_ts_' + slot) || 0; } catch (e) {}
    var idleText = '';
    if (ts > 0) {
      var idleMs = Date.now() - ts;
      var capH = (window.__afk && window.__afk.capHours) || 48;   // 離線收益上限(小時),讀核心離線模組
      idleText = '⏱ 已掛機 ' + fmtIdle(idleMs);
      if (idleMs >= capH * 3600000) idleText += '（收益上限 ' + capH + ' 小時）';   // 顯示真實時間,超過上限時提醒收益封頂
    }

    // 🔮 席琳世界狀態:存於 player.sherineWorld / player.sherineMad(兩者互斥),回 '' / 'world' / 'mad'
    var p = save && save.p;
    var sherine = p ? (p.sherineMad ? (p.sherineDream ? 'dream' : 'mad') : (p.sherineWorld ? 'world' : '')) : '';   // 2026-10-28：席琳夢域鏡另外標（暗紫色）

    return { mapName: mapName, idleText: idleText, sherine: sherine };
  }

  window.AFK_SLOTINFO = { version: '1.0.0', read: read };

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // --- 卡片式選角(openLoadSelect/renderLoadSelect)：卡片在 #load-slot-grid，每張是角色立繪。
  //   掛機資訊直接疊在「每張卡底部」，一頁 4 張一眼全看到(使用者要求，不用只顯示選中角色的共用資訊面板)。
  //   read() 無資料的卡(空位)略過。
  var CAP_BASE = 'position:absolute;z-index:3;pointer-events:none;display:flex;flex-flow:column;align-items:center;gap:1px;padding:4px 5px 5px;font-size:.64rem;line-height:1.3;font-weight:700;text-align:center;text-shadow:0 1px 2px #000;';
  var CAP_ALONE = 'left:0;right:0;bottom:0;background:linear-gradient(to top,rgba(2,6,23,.95),rgba(2,6,23,.72) 62%,transparent);';
  var UPSTREAM_DETAIL_BOTTOM_PCT = 0.025;   // 上游 .load-offline-detail 的 bottom:2.5%

  // 上游 v3.7.39 起自己在卡片底部畫「離線 / 10分 · 經 xx 金 xx · 地圖名」(.load-offline-detail)，
  // 佔掉整條底緣 → 席琳標籤要疊到它上方，否則會把地圖名那行壓掉。該區塊由上游每 2 秒重繪
  // (出現/消失/高度都會變)，所以定位每次現量，並靠 grid 的 MutationObserver 跟著重算。
  function placeCaption(card, cap) {
    var det = card.querySelector('.load-offline-detail');
    if (!det) { cap.style.cssText = CAP_BASE + CAP_ALONE; return; }
    var gap = card.getBoundingClientRect().height * UPSTREAM_DETAIL_BOTTOM_PCT;
    cap.style.cssText = CAP_BASE
      + 'left:4%;right:4%;bottom:' + Math.round(det.getBoundingClientRect().height + gap) + 'px;'
      + 'background:rgba(2,6,23,.9);';
  }

  function decorateCards() {
    var grid = document.getElementById('load-slot-grid');
    if (!grid) return;
    var cards = grid.querySelectorAll('.load-slot-card');
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var old = card.querySelector('.afk-card-slotinfo'); if (old) old.remove();   // 每次重繪清舊的
      var slot = parseInt(card.getAttribute('data-slot'), 10);
      if (!slot) continue;
      var info = read(slot);
      if (!info.mapName && !info.idleText && !info.sherine) continue;
      try { if (getComputedStyle(card).position === 'static') card.style.position = 'relative'; } catch (e) {}
      var html = '';
      if (info.sherine) html += '<span style="color:' + (info.sherine === 'dream' ? '#9d5ce0' : info.sherine === 'mad' ? '#fb7185' : '#4ade80') + ';' + (info.sherine === 'dream' ? 'font-weight:700;' : '') + '">' + (info.sherine === 'dream' ? '🪞 席琳夢域鏡' : info.sherine === 'mad' ? '🔥 瘋狂席琳' : '🔮 席琳世界') + '</span>';
      if (info.mapName) html += '<span style="color:#e2e8f0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%;">📍 ' + esc(info.mapName) + '</span>';
      if (info.idleText) html += '<span style="color:#cbd5e1;">' + esc(info.idleText.replace('⏱ 已掛機 ', '⏱ ')) + '</span>';
      var cap = document.createElement('span');
      cap.className = 'afk-card-slotinfo';
      cap.innerHTML = html;
      card.appendChild(cap);
      placeCaption(card, cap);
    }
    watchGrid(grid);
  }

  var _watched = null;
  function watchGrid(grid) {
    if (_watched === grid || typeof MutationObserver !== 'function') return;
    _watched = grid;
    new MutationObserver(function () {
      grid.querySelectorAll('.afk-card-slotinfo').forEach(function (cap) { placeCaption(cap.parentNode, cap); });
    }).observe(grid, { childList: true, subtree: true });
  }
  function wrapRenderLoad() {
    if (typeof window.renderLoadSelect !== 'function' || window.renderLoadSelect.__afkSlotInfo) return false;
    var orig = window.renderLoadSelect;
    var wrapped = function () { orig.apply(this, arguments); try { decorateCards(); } catch (e) {} };
    wrapped.__afkSlotInfo = true;
    window.renderLoadSelect = wrapped;
    return true;
  }

  if (wrapRenderLoad()) {            // 卡片式選角:每張卡底部疊掛機資訊
    console.log('[AFK-slotinfo] hooks OK — 選角卡片附加掛機地點/已掛機時間。');
  } else {
    console.warn('[AFK-slotinfo] 找不到 renderLoadSelect,選角畫面掛機資訊停用。');
  }
})();

}catch(e){try{console.error("[pack] afk-slotinfo.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-loadslots.js */
/**
 * afk-loadslots.js — 卡片式選角分頁擴充到 16 格
 *
 * 上游新版「卡片式」選角(openLoadSelect/renderLoadSelect)寫死 2 頁×4=8 格(#load-page-1/2)。
 *   我方存檔位是 16 格(SAVE_SLOT_MAX，由 apply-core-patches 補進核心)，第 9~16 格用這畫面選不到。
 * 這支把分頁擴充到 ceil(SAVE_SLOT_MAX/4) 頁：
 *   - CSS 把 #load-page-tabs 從「2 顆絕對定位鈕」改成「flex 橫排 N 顆數字鈕」(取消原本 ::after 數字)。
 *   - wrap renderLoadSelect：每次重繪後確保 N 顆分頁鈕都在、標好數字與 active。
 *   - override loadSetPage：支援 1~N 頁(原本只認 page===2)；換頁時挑該頁第一個有角色的槽為選中。
 * 核心的 _loadPage / _loadSelectedSlot 是 js/13 頂層 let(非 module 腳本＝全域詞法綁定，外掛可 bareword 讀寫)。
 * 8 格以內(未套 16 格補丁)自動不啟用＝完全回上游原生。
 */
(function () {
    'use strict';
    if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('loadslots')) return;   // 🎚️ 外掛開關
    if (typeof renderLoadSelect !== 'function' || typeof loadSetPage !== 'function' || typeof SAVE_SLOT_MAX === 'undefined') {
        try { console.warn('[AFK-loadslots] 缺 renderLoadSelect/loadSetPage/SAVE_SLOT_MAX，分頁擴充停用。'); } catch (e) {}
        return;
    }
    if (SAVE_SLOT_MAX <= 8) return;   // 上游原生 2 頁就夠，不動

    var maxPage = Math.ceil(SAVE_SLOT_MAX / 4);

    // ⚠ 保留 #load-page-tabs「原本的絕對定位」(手機 top:524px 在卡片下方·桌機 top:56.9%)——只加寬容納 N 顆、
    //   把按鈕改 relative 讓 flex 橫排、抑制原本 ::after 數字改用 textContent(page3+ 沒 ::after)。
    //   之前誤把整個容器改 position:static → 它跑到流式頂端被絕對定位的卡片蓋住(分頁鈕看似不見·已修)。
    // 單列不換行:width:auto 在絕對定位下 shrink-to-fit,寬一被擠 wrap 就折兩列(手機 4 顆鈕踩過)→ max-content+nowrap 鎖一列。
    // 🚨 桌機/手機橫向的分頁鈕原本是「透明熱區」——數字 1 2 是**畫在背景圖上的美術**(css 把按鈕的
    //    color/background/border 全設透明)。背景圖只畫得出兩個圈,我們擴到 4 頁時第 3、4 顆就成了看不見
    //    的按鈕、位置也跟畫上的圈對不起來(玩家回報「切換按鈕跑掉了」)。只有手機直式因為另一條 media query
    //    會把文字塗成金色才看得見 → 一轉橫向就露餡。
    //    故這裡自己給可見樣式(不吃背景圖的圈),四頁以上才對得起來;.active 的光暈仍由核心規則負責(特異度較高)。
    var css = '#load-page-tabs{width:max-content !important;min-width:0 !important;height:auto !important;gap:8px !important;justify-content:center !important;padding:0 6px !important;flex-wrap:nowrap !important;}'
        + '#load-page-tabs button{position:relative !important;left:auto !important;right:auto !important;top:auto !important;bottom:auto !important;transform:none !important;min-width:34px;'
        + 'color:#e6d4a4;background:rgba(12,10,8,.82);border:1px solid rgba(180,139,65,.62);border-radius:50%;font-weight:700;font-family:Georgia,serif;text-shadow:0 1px 2px #000;}'
        // ⚠ 刻意不設 font-size:手機直式本來就正常(核心那條 media query 給 18px),我們這條排在後面,
        //   一寫死字級就會把「原本沒壞的手機」一起改小。只補「原本缺的可見性」,不動已經對的東西。
        + '#load-page-tabs button::after{content:none !important;}';
    // 🎨 2026-10-20 桌機/平板：改用腳本產生的四圈底圖（scripts/build-load-4pages.py → load-4p.png），
    //    分頁鈕恢復成原版的「透明熱區」，四顆分別疊在畫好的 ① ② ③ ④ 上（與原版兩顆圈同一套做法）。
    //    幾何（底圖 640×480 像素）：圈心 x=274/307/340/373、y=287；熱區直徑 19.4px＝原版按鈕大小。
    //    手機版面（下方 media query）底圖不對位，維持上面那套「看得見的數字鈕」不變。
    var MOBILE_MQ = '(max-width: 768px), (max-height: 520px) and (pointer: coarse)';
    var ART4 = (maxPage === 4);
    if (ART4) {
        var R = 9.7, X0 = 274 - R, X1 = 373 + R, W = X1 - X0;
        var pct = function (v, of) { return (v / of * 100).toFixed(3) + '%'; };
        var D = 'html.afk-ls-desk ';   // 只在非手機版面生效（class 由下方 matchMedia 維護）
        css = D + '#load-page-tabs{left:' + pct(X0, 640) + ';top:' + pct(287 - 14.6, 480) + ';width:' + pct(W, 640) + ';height:' + pct(29.2, 480) + ';display:block;}'
            + D + '#load-page-tabs button{position:absolute;top:50%;transform:translateY(-50%);width:' + pct(2 * R, W) + ';aspect-ratio:1;border:0;border-radius:50%;background:transparent;color:transparent;font-size:0;cursor:pointer;}'
            + [274, 307, 340, 373].map(function (cx, i) { return D + '#load-page-' + (i + 1) + '{left:' + pct(cx - R - X0, W) + ';right:auto;}'; }).join('')
            + D + '#load-page-tabs button::after{content:none !important;}'
            + '@media ' + MOBILE_MQ + '{' + css + '}';   // 手機：沿用原本看得見的數字鈕
        var mq = window.matchMedia(MOBILE_MQ);
        var syncMq = function () { document.documentElement.classList.toggle('afk-ls-desk', !mq.matches); };
        syncMq(); try { mq.addEventListener('change', syncMq); } catch (e) { mq.addListener(syncMq); }
        var swapBg = function () {
            var bg = document.getElementById('load-select-bg');
            if (bg && !/load-4p\./.test(bg.getAttribute('src'))) bg.setAttribute('src', bg.getAttribute('src').replace(/load\.(png|webp)/, 'load-4p.webp'));   // 2026-10-27 改用 WebP
        };
        swapBg();
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', swapBg);
    }
    var st = document.createElement('style'); st.id = 'afk-loadslots-css'; st.textContent = css;
    (document.head || document.documentElement).appendChild(st);

    // 每次重繪後確保 N 顆分頁鈕都在（數字、onclick、active）
    function ensureTabs() {
        var tabs = document.getElementById('load-page-tabs'); if (!tabs) return;
        var cur = (typeof _loadPage !== 'undefined') ? _loadPage : 0;
        for (var pg = 1; pg <= maxPage; pg++) {
            var t = document.getElementById('load-page-' + pg);
            if (!t) {
                t = document.createElement('button');
                t.type = 'button'; t.id = 'load-page-' + pg;
                t.setAttribute('onclick', 'loadSetPage(' + pg + ')');
                t.setAttribute('aria-label', '存檔 ' + ((pg - 1) * 4 + 1) + ' 到 ' + (pg * 4));
                tabs.appendChild(t);
            }
            t.textContent = String(pg);
            t.classList.toggle('active', cur === (pg - 1));
        }
    }

    var _render = window.renderLoadSelect;
    window.renderLoadSelect = function () { _render.apply(this, arguments); try { ensureTabs(); } catch (e) {} };

    // 支援 1~N 頁（原本 _loadPage = page===2 ? 1 : 0 只認 2 頁）
    window.loadSetPage = function (page) {
        try {
            _loadPage = Math.max(0, Math.min(maxPage - 1, (page || 1) - 1));
            var start = _loadPage * 4 + 1, sel = null;
            for (var n = start; n <= start + 3; n++) { if (typeof slotSummary === 'function' && slotSummary(n)) { sel = n; break; } }
            _loadSelectedSlot = sel || start;
        } catch (e) {}
        renderLoadSelect();
    };

    // 遊戲中的「回選角」把頁碼算成 currentSlot > 4 ? 1 : 0（核心只有 2 頁）→ 第 9 格以後回來會停在第 2 頁。
    if (typeof window.returnToCharacterSelect === 'function') {
        var _ret = window.returnToCharacterSelect;
        window.returnToCharacterSelect = function () {
            var r = _ret.apply(this, arguments);
            try {
                var panel = document.getElementById('load-select-panel');
                if (panel && !panel.classList.contains('hidden')) {
                    _loadPage = Math.max(0, Math.min(maxPage - 1, Math.floor((currentSlot - 1) / 4)));
                    _loadSelectedSlot = currentSlot;
                    renderLoadSelect();
                }
            } catch (e) {}
            return r;
        };
    }

    try { console.log('[AFK-loadslots] hooks OK — 卡片選角分頁擴充到 ' + SAVE_SLOT_MAX + ' 格（' + maxPage + ' 頁）。'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-loadslots.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-dex.js */
/* ============================================================================
 * afk-dex.js — 怪物 / 掉落查詢(圖鑑)
 *
 * 首頁(#main-menu)加一顆「📖 怪物 / 掉落查詢」按鈕,開搜尋面板。
 *   - 單一搜尋框:可同時搜 怪物名 / 地圖名 / 掉落物名;有輸入才顯示結果(空的不渲染,不卡)。
 *   - 每筆結果是「怪物卡」:數值 + 出沒地圖 + 掉落清單(物品名 + 機率%)。
 *   - 「掉落率模式」下拉(一般/席琳的世界 ×3/瘋狂的席琳世界 ×5):重算怪卡掉落率顯示(席琳上限 100%)。
 *   - 純讀取遊戲全域資料(DB.mobs / DB.maps / MOB_DROPS / DB.items),不改遊戲;桌機手機共用。
 *
 * 掛接:在 index.html 的 </body> 前加一行 <script src="afk-dex.js"></script>
 * ========================================================================== */
(function () {
  'use strict';
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('dex')) return;   // 🎚️ 外掛開關:關掉就透明放行原版行為

  var MAX_RESULTS = 60;
  var DROP_LIST_CAP = 12;   // 物品詳情「誰會掉這件」最多列幾隻怪(再多就洗版,完整清單走「查掉落」鈕)
  var INDEX = [];   // [{ id, mob, maps:[名稱], drops:[[id,名稱,pct]], hay:可搜尋字串(小寫) }]
  // 搜尋打字防抖:每次按鍵只重設計時器,停手這麼久才真的過濾+重渲染(降低逐字輸入的 INP)。
  var SEARCH_DEBOUNCE_MS = 150;
  var _searchTimer = null;
  function debouncedSearch() { if (_searchTimer) clearTimeout(_searchTimer); _searchTimer = setTimeout(function () { _searchTimer = null; doSearch(); }, SEARCH_DEBOUNCE_MS); }
  var DROPPED_SET = {};   // itemId -> true:被任一隻怪掉落過(由 buildIndexes 統一收集;用於判斷物品「有沒有怪掉的固定來源」)

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }
  ready(init);

  // 獨立頁:網址帶 ?view=dex 時,把掉落查詢鋪滿整頁(藏掉遊戲畫面),像一個獨立網頁。
  var VIEW = 'dex';
  function isStandalone() {
    try { return new URLSearchParams(location.search).get('view') === VIEW; } catch (e) { return false; }
  }
  function standaloneUrl() {
    return location.href.split('?')[0].split('#')[0] + '?view=' + VIEW;
  }
  // 🔗 通用跨頁:是否在「獨立頁」(任一 ?view=,不限本外掛)→ 決定連結走「網址」還是「模態」
  function inStandaloneView() { try { return !!new URLSearchParams(location.search).get('view'); } catch (e) { return false; } }

  // 🔇 獨立頁(?view=wiki / ?view=dex)不播背景音樂:小百科 / 掉落查詢是當「靜態查詢工具頁」開,
  //   不該有遊戲 BGM。作法:遊戲 BGM 引擎(js/17-audio.js)是在 DOMContentLoaded 才自我初始化的,
  //   而本外掛同步執行、早於 DOMContentLoaded,故在它啟動「之前」把 _bgmInit / _bgmSwitch 換成 no-op
  //   → 音樂從不啟動。刻意不呼叫 setBgmOn(false)(那會寫存檔 fb5_bgm、關掉玩家在遊戲內的 BGM 偏好);
  //   防呆:萬一載入順序意外、引擎已先跑,補呼叫 _bgmStopAll 收掉。本外掛在任一 ?view= 皆載入,
  //   inStandaloneView() 對 wiki / dex 都為真,故一處即同時涵蓋兩個獨立頁。
  (function () {
    if (!inStandaloneView()) return;
    try {
      if (typeof window._bgmInit === 'function') window._bgmInit = function () {};
      if (typeof window._bgmSwitch === 'function') window._bgmSwitch = function () {};
      if (typeof window._bgmStopAll === 'function') { try { window._bgmStopAll(); } catch (e) {} }
    } catch (e) {}
  })();
  // 🔗 通用「前往掉落查詢」(供小百科等任何跨頁連結重用):模態連模態、網址連網址。
  //    opts.q = 預設搜尋字。獨立頁 → 導去 ?view=dex&q=(dex 初始化讀 q 自動搜);模態(遊戲內) → 開 dex 模態並搜尋。
  // ◀ 上一步（11-24 Ping：從搜尋結果點進怪物／物品後，回不到剛剛的清單）
  //   每次點名字連結跳轉前，記下目前在看什麼（掉落查詢的搜尋字與捲動位置，或小百科的搜尋字／分頁／捲動位置）；掉落查詢上方的「◀」一層一層退回去。
  var navStack = [], _navLink = false;
  function navSnap() {
    var dm = document.getElementById('m-dex-modal');
    if (dm && _isOpenNow()) { var di = document.getElementById('m-dex-input'), dr = document.getElementById('m-dex-results'); return { w: 'dex', q: di ? di.value : '', sc: dr ? dr.scrollTop : 0 }; }
    if (window.AFK_WIKI_API && AFK_WIKI_API.isOpen && AFK_WIKI_API.isOpen() && AFK_WIKI_API.snap) { var s = AFK_WIKI_API.snap(); s.w = 'wiki'; return s; }
    return null;
  }
  function navPush() { var s = navSnap(); if (!s) return; var top = navStack[navStack.length - 1]; if (top && top.w === s.w && top.q === s.q && top.tab === s.tab) top.sc = s.sc; else navStack.push(s); if (navStack.length > 30) navStack.shift(); navBtn(); }
  function navBtn() { var b = document.getElementById('m-dex-back'); if (b) b.style.display = navStack.length ? '' : 'none'; }
  function navBack() {
    var s = navStack.pop(); navBtn(); if (!s) return;
    if (s.w === 'dex') {
      var i = document.getElementById('m-dex-input'); if (i) i.value = s.q || '';
      doSearch();
      setTimeout(function () { var r = document.getElementById('m-dex-results'); if (r) r.scrollTop = s.sc || 0; }, 60);
    } else if (window.AFK_WIKI_API && AFK_WIKI_API.goto) {
      AFK_WIKI_API.goto({ q: s.q, tab: s.tab, cls: s.cls });
      var y = s.sc || 0; [80, 400, 1200].forEach(function (ms) { setTimeout(function () { try { AFK_WIKI_API.scrollTo(y); } catch (e) {} }, ms); });
    }
  }
  function _isOpenNow() { var m = document.getElementById('m-dex-modal'); return !!(m && m.style.display !== 'none' && getComputedStyle(m).display !== 'none'); }
  function gotoDex(opts) {
    opts = opts || {};
    _navLink = true;
    if (inStandaloneView()) {   // 網址連網址
      location.href = location.href.split('?')[0].split('#')[0] + '?view=' + VIEW + (opts.q ? '&q=' + encodeURIComponent(opts.q) : '');
      return;
    }
    var sib = !!(window.AFK_WIKI_API && AFK_WIKI_API.isOpen && AFK_WIKI_API.isOpen());   // 來源(小百科)模態是否開著
    if (sib && AFK_WIKI_API.close) AFK_WIKI_API.close();   // 模態連模態:先關來源模態(否則 dex 同 z-index 被它蓋住),它會交出歷史層
    if (_isPop()) userCloseTop();   // 在 dex 詳情彈窗內先關它(退一層歷史)
    openModal(sib);   // 從小百科切過來→接手它那層歷史(不另壓),返回鍵才不殘留
    var i = document.getElementById('m-dex-input'); if (i) i.value = opts.q || '';
    doSearch();
    var r = document.getElementById('m-dex-results'); if (r) r.scrollTop = 0;
  }
  // 跨頁切換用:關掉掉落查詢模態(含物品彈窗)並交出一層歷史(不 history.back,避免誤觸小百科 popstate),供對方接手顯示
  function closeForNav() {
    if (_isPop()) closeItemPop();               // 詳情彈窗自己那層照常退掉
    var h = _hModal; _hModal = null;
    _hideModal();
    if (h && window.AFK_NAV) AFK_NAV.handoff(h);   // 模態那層寄放給對方 claim,整段跨頁切換只佔一格歷史
  }
  // 獨立頁:把目前搜尋字寫進網址(replaceState,不灌爆上一頁/下一頁),方便複製連結分享給別人
  function syncUrl() {
    if (!isStandalone()) return;
    try {
      var inp = document.getElementById('m-dex-input');
      var q = inp ? inp.value.trim() : '';
      history.replaceState(null, '', location.pathname + '?view=' + VIEW + (q ? '&q=' + encodeURIComponent(q) : ''));
    } catch (e) {}
  }

  function init() {
    if (typeof DB === 'undefined' || !DB || !DB.mobs || !DB.maps || !DB.items || typeof MOB_DROPS === 'undefined') {
      console.warn('[AFK-dex] 缺少遊戲資料(DB.mobs/maps/items/MOB_DROPS),查詢功能停用。');
      return;
    }
    injectCSS();
    buildIndexes();
    buildItemIndex();
    try { _dataSig = dataSig(); } catch (e) {}
    if (isStandalone()) { buildModal(); enterStandalone(); console.log('[AFK-dex] hooks OK — 掉落查詢獨立頁(' + INDEX.length + ' 隻怪)。'); return; }
    var menu = document.getElementById('main-menu');
    if (!menu) { console.warn('[AFK-dex] 找不到 #main-menu,查詢功能停用。'); return; }
    injectButton(menu);
    buildModal();
    injectAutoNav('m-afk-nav-dex', '📖 掉落查詢', openModal);   // 自動化設定面板:遊戲中也能開
    console.log('[AFK-dex] hooks OK — 怪物/掉落查詢已啟用(' + INDEX.length + ' 隻怪)。');
  }

  // 獨立頁:藏掉創角/遊戲畫面、改標題、隱藏關閉鈕,把面板常駐展開,並加頁首導覽。
  function enterStandalone() {
    var cs = document.getElementById('creation-screen'); if (cs) cs.style.display = 'none';
    var gs = document.getElementById('game-screen'); if (gs) gs.style.display = 'none';
    document.title = '怪物 / 掉落查詢 — 放置天堂';
    var m = document.getElementById('m-dex-modal');
    if (m) {
      m.setAttribute('data-standalone', '1');
      var x = document.getElementById('m-dex-close'); if (x) x.style.display = 'none';
    }
    buildStandaloneNav('dex');
    openModal();
    // 網址帶 ?q= 時自動帶入搜尋(分享連結用)
    try { var q0 = new URLSearchParams(location.search).get('q'); if (q0) { var inp = document.getElementById('m-dex-input'); if (inp) { inp.value = q0; doSearch(); } } } catch (e) {}
  }

  // 獨立頁頁首:首頁 / 小百科 / 掉落查詢 互切(與 afk-wiki 共用同一條,只在 active 標亮)。
  function buildStandaloneNav(active) {
    if (document.getElementById('m-standalone-nav')) return;
    var base = location.href.split('?')[0].split('#')[0];
    var nav = document.createElement('div');
    nav.id = 'm-standalone-nav';
    nav.innerHTML =
      '<a href="' + base + '">🏠 首頁</a>' +
      '<a href="' + base + '?view=wiki"' + (active === 'wiki' ? ' class="on"' : '') + '>📚 小百科</a>' +
      '<a href="' + base + '?view=dex"' + (active === 'dex' ? ' class="on"' : '') + '>📖 掉落查詢</a>';
    document.body.appendChild(nav);
  }

  // ----- 名稱查詢 ---------------------------------------------------------
  // CASTLE_EXTRA 類地圖(如風木地監)只有 getCastleAreas() 動態才有中文名、靜態表查不到,在這補上
  // 地圖 id → 中文名：統一委派 afk-extradata 的共用解析(唯一一份,涵蓋隱藏區/攀登/遺忘之島/攻城/村莊…)
  // 出沒地圖帶「領域」前綴(地圖改版後新人找圖用):「領域·地圖名」;委派共用解析,讀不到 helper 才退回純名
  // [name] 給村莊用:要冠領域的是 DB.towns 的名字(與 mapName 偶有出入),省略就用 mapName 自己解析
  function mapNameOf(id, name) { try { return (window.AFK_EXTRA && AFK_EXTRA.mapNameWithRegion) ? AFK_EXTRA.mapNameWithRegion(id, name) : ((window.AFK_EXTRA && AFK_EXTRA.mapName) ? AFK_EXTRA.mapName(id) : (name || id)); } catch (e) { return name || id; } }
  // 隱藏地圖(hidden_*)→ 進入方式說明:這些圖不在地圖選單,要在母樓層手動施放傳送術/用瞬間移動卷軸進入。key 用 mapNameOf(與 h.maps 同一套解析,確保對得上)。lazy 建一次。
  var _hiddenEntry = null;
  function hiddenEntryOf(mapName) {
    if (_hiddenEntry === null) {
      _hiddenEntry = {};
      try {
        if (typeof HIDDEN_AREA_NAMES !== 'undefined' && typeof HIDDEN_AREA_PARENT !== 'undefined') {
          var h2p = {}; for (var z in HIDDEN_AREA_PARENT) h2p[HIDDEN_AREA_PARENT[z]] = z;   // hidden_id → 母樓層 zone id
          for (var hid in HIDDEN_AREA_NAMES) { var pz = h2p[hid]; _hiddenEntry[mapNameOf(hid)] = pz ? ('隱藏區域：在「' + mapNameOf(pz) + '」手動施放傳送術／用瞬間移動卷軸進入') : '隱藏區域'; }
        }
      } catch (e) {}
    }
    return _hiddenEntry[mapName] || '';
  }
  // CASTLE_EXTRA 地圖(風木地監):攻城獲勝後才臨時開放的城堡狩獵區,不在地圖選單→出沒地圖後補上進入說明(同 hiddenEntryOf 模式)。key 用 mapNameOf,與 h.maps 同一套解析。lazy 建一次。
  var _castleCity = { windwood_dungeon: '風木城' };   // 城堡狩獵區→要攻下哪座城(作者新增別的城堡狩獵區時補這裡;小百科 afk-wiki 亦有一份)
  var _castleEntry = null;
  function castleEntryOf(mapName) {
    if (_castleEntry === null) {
      _castleEntry = {};
      try {
        if (typeof CASTLE_EXTRA !== 'undefined') CASTLE_EXTRA.forEach(function (v) { _castleEntry[mapNameOf(v)] = '攻下' + (_castleCity[v] || '對應城池') + '後才開放（持有該城期間一直開著）'; });
      } catch (e) {}
    }
    return _castleEntry[mapName] || '';
  }
  // ⚔ 經典模式（玩家 2026-10-28：掉落查詢、小百科加上經典版資料）——時代判定在 afk-classic（AFK_CLASSIC.mapEra／itemEra）
  function CL() { return window.AFK_CLASSIC && AFK_CLASSIC.mapEra ? AFK_CLASSIC : null; }
  function mobClassicEra(h) {   // 怪物在經典模式最早哪個時代遇得到：0／1；-1＝經典遇不到；null＝不受限（攻城等動態地圖）
    var c = CL(); if (!c || !h) return null;
    var best = null, anyStatic = false;
    (h.mapIds || []).forEach(function (v) { var e = c.mapEra(v); if (e === null) return; anyStatic = true; if (e >= 0 && (best === null || e < best)) best = e; });
    return best !== null ? best : (anyStatic ? -1 : null);
  }
  function classicTag(e) { if (e === null || e === undefined) return ''; var txt = e === 0 ? '經典：序章起' : e === 1 ? '經典：黑妖三部曲起' : '經典沒有'; return '<span class="m-dex-tag" style="background:#3b2f1a;color:' + (e < 0 ? '#a8a29e' : '#fcd34d') + '">⚔ ' + txt + '</span>'; }
  function itemNameOf(id) { return (DB.items[id] && DB.items[id].n) ? DB.items[id].n : id; }
  function itemAcquireOf(id) {
    var e=window.AFK_EXTRA,r=null;
    if(e)r=e.itemAcquireOf?e.itemAcquireOf(id):(e.itemAcquire&&e.itemAcquire[id]);
    if(!r){var x=extraAcq(id);if(x)r={short:x};}
    return r||null;
  }
  // 外掛用程式碼發的掉落／取得方式(afk-dex-extra.js 統一登記):不在 MOB_DROPS,不登記的話查詢會顯示「沒有固定取得途徑」
  function _xr(){return window.AFK_DEX_EXTRA||null;}
  function extraAcq(id){var x=_xr();if(!x||!x.acquire)return null;var v=x.acquire[id];try{return typeof v==='function'?v(id):(v||null);}catch(e){return null;}}
  function extraDropsOf(nm){var x=_xr();return (x&&x.dropsOf)?x.dropsOf(nm):[];}
  // 職業限定掉落附註:試煉/兌換道具(TRIAL_ITEM_CLASS)僅該職業擊殺才掉,標「🔒僅X」讓所有職業都看得到是誰限定;非限定道具(書板/鎖鏈劍/印記等全職可掉)不在表內→回 null 不附註。
  var _CLS_CN = { knight: '騎士', mage: '法師', elf: '妖精', dark: '黑暗妖精', illusion: '幻術士', dragon: '龍騎士', warrior: '戰士', royal: '王族' };
  function trialClassOf(id) {
    try {
      if (typeof TRIAL_ITEM_CLASS !== 'undefined' && TRIAL_ITEM_CLASS[id]) {
        var c = TRIAL_ITEM_CLASS[id]; return (Array.isArray(c) ? c : [c]).map(function (x) { return _CLS_CN[x] || x; });
      }
    } catch (e) {}
    return null;
  }
  function trialClassNote(id) { var a = trialClassOf(id); return a ? ('🔒僅' + a.join('／')) : null; }

  // ----- 預先建索引(只跑一次) ---------------------------------------------
  function buildIndexes() {
    INDEX = [];
    DROPPED_SET = {};
    var mobToMaps = {};
    for (var mid in DB.maps) (DB.maps[mid] || []).forEach(function (mob) { (mobToMaps[mob] = mobToMaps[mob] || []).push(mid); });
    try { (window.__afkMapBoss && window.__afkMapBoss.LIST || []).forEach(function (b) { if (!b.mobId) return; var l = mobToMaps[b.mobId] = mobToMaps[b.mobId] || []; (b.maps || []).forEach(function (mid) { if (l.indexOf(mid) < 0) l.unshift(mid); }); }); } catch (e) {}   // 12-05：地圖王、副本王不在出怪池，補上牠們的地圖
    try { var RB = window.__afkRegionBoss; if (RB && RB.regionOf) Object.keys(DB.maps).forEach(function (mid) { if (/^town_/.test(mid)) return; var r = null; try { r = RB.regionOf(mid); if (r && RB.okMap && !RB.okMap(mid)) r = null; } catch (e) { r = null; } var id = r && 'afk_rb_' + r; if (!id || !DB.mobs[id]) return; var l = mobToMaps[id] = mobToMaps[id] || []; if (l.indexOf(mid) < 0) l.push(mid); }); } catch (e) {}   // 12-05：地區霸主也補上牠那個地區的地圖
    // 🦊 變身鏈頭目(玉藻→九尾→殺生石):後續階不在任何出怪池,直接查會變成「沒有出沒地圖」;
    //    掉落實際上要打倒最終階才拿得到 → 出沒地圖沿用鏈根(玩家去那張圖就會遇到),掉落則整條鏈併進鏈根。
    var chainDropsOf = {};   // 鏈根 id → 後續各階 id[]
    for (var rid in DB.mobs) {
      if (!DB.mobs[rid].transformTo || !mobToMaps[rid]) continue;   // 只從「在出怪池裡」的鏈根往下走
      var seen = {}, t = DB.mobs[rid].transformTo, chain = [];
      seen[rid] = 1;
      while (t && DB.mobs[t] && !seen[t]) {
        seen[t] = 1; chain.push(t);
        if (!mobToMaps[t]) mobToMaps[t] = mobToMaps[rid].slice();   // 後續階沿用鏈根的出沒地圖
        t = DB.mobs[t].transformTo;
      }
      chainDropsOf[rid] = chain;
    }
    for (var id in DB.mobs) {
      var mob = DB.mobs[id];
      // 去重:原作者的地圖怪物清單可能把同一隻怪列兩次(如 windwood 重複列杜賓狗),否則出沒地圖會出現兩個同名
      // ⚠ 不可寫 .map(mapNameOf):Array.map 會把 index 當第二個參數餵進去(＝村莊名覆寫)，地圖名會變成數字
      var maps = (mobToMaps[id] || []).map(function (mid) { return mapNameOf(mid); }).filter(function (n, i, a) { return a.indexOf(n) === i; });
      // 合併「全部掉落表」——必須與原作 _auditMobDrops 讀的「同一組」表,否則他統計查得到、我們查不到(戰士印記那批踩過)。
      // 目前 6 張:MOB_DROPS、黑暗武器(DARK_WEAPON_DROPS)、三階黑精靈水晶(DARK_CRYSTAL_DROPS)、龍騎士(DRAGON_DROPS)、戰士印記(WARRIOR_DROPS)、記憶水晶(MEM_DROPS·幻術士法術書)。
      // 都用「怪物名」當 key、格式 [[id,%]]。任何表裡的職業限定試煉道具(TRIAL_ITEM_CLASS)一律附註「🔒僅X」;非限定道具(書板/鎖鏈劍/戰士印記/記憶水晶等全職可掉)→trialClassNote 回 null、不附註。
      function _tagged(list) { return (list || []).map(function (e) { return [e[0], e[1], trialClassNote(e[0])]; }); }
      function _allTables(nm) {
        return [].concat(
          _tagged((typeof MOB_DROPS !== 'undefined') ? MOB_DROPS[nm] : null),
          _tagged((typeof DARK_WEAPON_DROPS !== 'undefined') ? DARK_WEAPON_DROPS[nm] : null),
          _tagged((typeof DARK_CRYSTAL_DROPS !== 'undefined') ? DARK_CRYSTAL_DROPS[nm] : null),
          _tagged((typeof DRAGON_DROPS !== 'undefined') ? DRAGON_DROPS[nm] : null),
          _tagged((typeof WARRIOR_DROPS !== 'undefined') ? WARRIOR_DROPS[nm] : null),
          _tagged((typeof MEM_DROPS !== 'undefined') ? MEM_DROPS[nm] : null),
          extraDropsOf(nm)   // [id, %, 附註, 固定機率(不吃席琳倍率)]
        );
      }
      var raw = _allTables(mob.n);
      (chainDropsOf[id] || []).forEach(function (cid) {   // 變身鏈:後續階的掉落併進鏈根
        _allTables(DB.mobs[cid].n).forEach(function (e) {
          if (!raw.some(function (x) { return x[0] === e[0]; })) raw.push(e);
        });
      });
      var drops = raw
        .map(function (e) { return [e[0], itemNameOf(e[0]), e[1], e[2], !!e[3]]; })   // [id, 名稱, 機率%, 附註, 固定機率]
        .filter(function (d) { return DB.items[d[0]]; });
      drops.forEach(function (d) { DROPPED_SET[d[0]] = true; });   // 記錄「這個物品有怪會掉」
      drops.sort(function (a, b) { return b[2] - a[2]; });   // 機率高→低
      var hay = (mob.n + ' ' + maps.join(' ') + ' ' + drops.map(function (d) { return d[1]; }).join(' ')).toLowerCase();
      var mapIds = (mobToMaps[id] || []).filter(function (v, i, a) { return a.indexOf(v) === i; });
      INDEX.push({ id: id, mob: mob, maps: maps, mapIds: mapIds, drops: drops, hay: hay });
    }
    // 怪物等級低→高排序(同級以名稱排,讓結果順序穩定);所有搜尋結果都依此順序顯示
    INDEX.sort(function (a, b) { return (a.mob.lv || 0) - (b.mob.lv || 0) || String(a.mob.n).localeCompare(String(b.mob.n)); });
  }

  // 物品名稱索引:讓搜尋能直接點出物品看詳情——
  //   ① 所有裝備(武器/防具/飾品):含製作/兌換/任務取得、沒有怪會掉的(如 50 級試煉獎勵、傳說裝備)
  //   ② 商店有賣的非裝備(魔法書/藥水/卷軸/布料/精靈・黑暗水晶…):這些既不一定被怪掉、又不是裝備,
  //      不收的話「只有商店賣」的東西完全搜不到(使用者回報的就是這個);收進來才查得到、點開看「商店販售」。
  var ITEM_INDEX = [];
  function buildItemIndex() {
    ITEM_INDEX = [];
    if (_shopIndex === null) buildShopIndex();
    var shopSet = _shopIndex;
    if (_craftIndex === null) buildCraftIndex();   // ⑥ 需要「可製作」當收錄條件之一(下方)
    for (var id in DB.items) {
      var d = DB.items[id];
      if (!d || !d.n || d.gmOnly) continue;
      var isEquip = (d.type === 'wpn' || d.type === 'arm' || d.type === 'acc');
      // ③ 有手動「取得方式」(itemAcquire)的:如龍騎士書板(skillbk、非商店、無怪掉)→ 兌換取得,收進來才搜得到
      var hasAcq = !!itemAcquireOf(id);
      // ④ 會在潘朵拉黑市上架的(gachaWeight>0=上架權重):雖無固定來源,但確實買得到 → 也收進來,搜得到名字、詳情卡自動標「目前沒有固定取得途徑」
      //    (避免「明明拿得到卻完全查無」的死角;真正純內部用、gachaWeight=0 又無任何來源的維持排除、不灌爆搜尋)
      var inGacha = (d.gachaWeight > 0);
      // ⑤ 被任一隻怪掉落的(DROPPED_SET,buildIndexes 已先建好):非裝備但有怪掉的法術書/材料(如記憶水晶=幻術士法術書·gachaWeight=0 那批)
      //    才搜得到名字、詳情卡會列出哪些怪會掉。掉落查詢本就是查「掉落」,有怪掉的東西理應能直接搜名字。
      var isDropped = !!DROPPED_SET[id];
      // ⑥ 可製作的成品/中間材料(如「黑色米索莉金屬板」=炎魔鐵匠製作、無怪掉、非商店、gachaWeight=0)→ 收進來才搜得到名字,
      //    詳情卡已有 🔨 製作 區塊(craftInfoHTML)會列出在哪個 NPC、用什麼材料。沒這條這類材料整個查無(使用者常被問怎麼拿)。
      var isCraftable = !!(_craftIndex && _craftIndex[id]);
      if (!isEquip && !shopSet[id] && !hasAcq && !inGacha && !isDropped && !isCraftable) continue;
      ITEM_INDEX.push({ id: id, n: d.n, hay: String(d.n).toLowerCase() });
    }
    ITEM_INDEX.sort(function (a, b) { return a.n.length - b.n.length || a.n.localeCompare(b.n); });   // 名稱短的(較接近完整匹配)排前面
  }
  var ITEM_MATCH_MAX = 24;
  function itemMatchesHTML(q) {
    var ms = [];
    for (var i = 0; i < ITEM_INDEX.length && ms.length <= ITEM_MATCH_MAX; i++) if (ITEM_INDEX[i].hay.indexOf(q) >= 0) ms.push(ITEM_INDEX[i]);
    if (!ms.length) return '';
    var more = ms.length > ITEM_MATCH_MAX; if (more) ms = ms.slice(0, ITEM_MATCH_MAX);
    var names = ms.map(function (it) { return '<span class="m-dex-iname" data-id="' + esc(it.id) + '" title="看數值">' + hl(it.n, q) + '</span>'; }).join('、');
    return '<div class="m-dex-card"><div class="m-dex-imatch-h">🔎 符合的物品（點名稱看詳情）</div><div class="m-dex-imatch">' + names + (more ? '　…還有更多，請輸入更精確的名稱' : '') + '</div></div>';
  }

  // ----- 跨外掛統一搜尋 ---------------------------------------------------
  // 供小百科呼叫:回傳命中的怪物/物品名稱摘要(不渲染、不動面板;索引在 init 就建好,隨時可查)
  function searchSummary(q, max) {
    q = String(q || '').trim().toLowerCase();
    if (!q || !INDEX.length) return null;
    max = max || 16;
    var qs = [q];
    if (q.indexOf(' ') >= 0) qs = qs.concat(q.split(/\s+/).filter(Boolean));   // 多詞時整串優先、再各詞補位(本索引是單字串比對)
    var mobs = [], items = [], seen = {};
    qs.forEach(function (w) {
      for (var i = 0; i < INDEX.length && mobs.length < max; i++) {
        var e = INDEX[i];
        if (e.hay.indexOf(w) >= 0 && !seen['m' + e.mob.n]) { seen['m' + e.mob.n] = 1; mobs.push({ n: e.mob.n, lv: e.mob.lv || 0 }); }
      }
      for (var j = 0; j < ITEM_INDEX.length && items.length < max; j++) {
        var it = ITEM_INDEX[j];
        if (it.hay.indexOf(w) >= 0 && !seen['i' + it.n]) { seen['i' + it.n] = 1; items.push(it.n); }
      }
    });
    return { mobs: mobs, items: items };
  }
  // 📚 小百科的命中摘要卡(點任一項→AFK_WIKI_API.goto({q}) 開小百科統一搜尋;gotoWiki 會自動關本模態/獨立頁走網址)
  function wikiRowsHTML(ws, qRaw) {
    var rows = ws.map(function (w) { return '<div class="m-dex-wikihit" data-q="' + esc(qRaw) + '">【' + esc(w.label) + '】' + hl(w.title, qRaw.toLowerCase()) + '</div>'; }).join('');
    return '<div class="m-dex-card"><div class="m-dex-imatch-h">📚 小百科相關內容（點任一項前往搜尋）</div>' + rows + '</div>';
  }
  function wikiHitsHTML(qRaw) {
    try {
      if (!window.AFK_WIKI_API || !AFK_WIKI_API.searchHits) return '';
      var ws = AFK_WIKI_API.searchHits(qRaw, 8);
      if (!ws || !ws.length) return '';
      var rows = ws.map(function (w) {
        return '<div class="m-dex-wikihit" data-q="' + esc(qRaw) + '">【' + esc(w.label) + '】' + hl(w.title, qRaw.toLowerCase()) + '</div>';
      }).join('');
      return '<div class="m-dex-card"><div class="m-dex-imatch-h">📚 小百科相關內容（點任一項前往搜尋）</div>' + rows + '</div>';
    } catch (e) { return ''; }
  }

  // ----- 搜尋 + 渲染 ------------------------------------------------------
  function doSearch() {
    if (_searchTimer) { clearTimeout(_searchTimer); _searchTimer = null; }   // 直接呼叫(清除鈕/書籤/URL)蓋過待觸發的防抖
    var input = document.getElementById('m-dex-input');
    var results = document.getElementById('m-dex-results');
    if (!input || !results) return;
    syncUrl();   // 同步搜尋字到網址(獨立頁才會動)
    var modeEl = document.getElementById('m-dex-mode');
    var mult = modeEl ? (String(modeEl.value).charAt(0) === 'c' ? String(modeEl.value) : parseFloat(modeEl.value)) : 1;
    var cSel = typeof mult === 'string' ? Number(mult.slice(1)) : null;
    var clearBtn = document.getElementById('m-dex-clear');
    if (clearBtn) clearBtn.classList.toggle('show', !!input.value);   // 有字才顯示清除鈕
    var q = (input.value || '').trim().toLowerCase();
    if (!q) { results.innerHTML = '<div class="m-dex-hint">輸入 怪物名 / 地圖 / 掉落物 開始搜尋；搜物品名可直接點看詳情</div>'; return; }
    // 全域特殊掉落規則:每條只要「內文含查詢字」或「關鍵字雙向命中」就展開+金框+標色,可同時多條(如搜「祝福」會中 賦予祝福卷軸 與 施法卷軸)
    var special = false, firstHit = null;
    Array.prototype.forEach.call(document.querySelectorAll('.m-dex-sp-item'), function (it) {
      it.classList.remove('m-dex-sp-hit'); clearMarksIn(it);
      var b = SPECIAL_BY_ID[it.getAttribute('data-spid')];
      var textMatch = it.textContent.toLowerCase().indexOf(q) >= 0;
      var keyMatch = b && b.keys.some(function (k) { k = k.toLowerCase(); return k.indexOf(q) >= 0 || q.indexOf(k) >= 0; });
      if (textMatch || keyMatch) { special = true; if (!firstHit) firstHit = it; it.open = true; it.classList.add('m-dex-sp-hit'); markIn(it, q); }
    });
    if (special) { var sp = document.getElementById('m-dex-special'); if (sp) sp.open = true; if (firstHit) try { firstHit.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
    var itemHTML = itemMatchesHTML(q);   // 先列出名稱符合的裝備(可點看數值;含沒被怪掉的)
    // 📚 小百科命中：先把掉落結果畫出來，小百科的部分建好索引後再補在尾端（不再每打一個字就同步渲染整本小百科）
    var wikiHTML = '<div id="m-dex-wikislot"></div>', qNow = input.value.trim();
    if (window.AFK_WIKI_API && AFK_WIKI_API.searchReady && AFK_WIKI_API.searchReady()) wikiHTML = wikiHitsHTML(qNow);   // 索引已建好：直接查（很快）
    else if (window.AFK_WIKI_API && AFK_WIKI_API.searchHitsAsync) {
      AFK_WIKI_API.searchHitsAsync(qNow, 8, function (ws) {
        var slot = document.getElementById('m-dex-wikislot'), inp = document.getElementById('m-dex-input');
        if (!slot || !inp || inp.value.trim() !== qNow || !ws || !ws.length) return;
        slot.outerHTML = wikiRowsHTML(ws, qNow);
      });
    } else wikiHTML = wikiHitsHTML(qNow);
    var hits = [];
    for (var i = 0; i < INDEX.length && hits.length <= MAX_RESULTS; i++) if (INDEX[i].hay.indexOf(q) >= 0) {
      if (cSel !== null) { var ce = mobClassicEra(INDEX[i]); if (ce === -1 || (ce !== null && ce > cSel)) continue; }   // 經典模式：這個時代遇不到的怪不列
      hits.push(INDEX[i]);
    }
    if (!hits.length) {
      if (itemHTML) { results.innerHTML = itemHTML + (special ? '<div class="m-dex-hint">另見下方<b>「全域特殊掉落規則」</b>。</div>' : '<div class="m-dex-hint">（上面這些物品沒有固定掉落的怪，多為商店／製作／兌換／任務取得）</div>') + wikiHTML; return; }
      results.innerHTML = (special
        ? '<div class="m-dex-hint">「' + esc(input.value.trim()) + '」沒有固定掉落的怪物，請見下方<b>「全域特殊掉落規則」</b>。</div>'
        : '<div class="m-dex-hint">找不到符合的怪物或裝備</div>') + wikiHTML;
      return;
    }
    var truncated = hits.length > MAX_RESULTS;
    if (truncated) hits = hits.slice(0, MAX_RESULTS);
    // 結果卡分段畫：先畫第一屏（FIRST_CARDS 張），其餘每段 CHUNK_CARDS 張接在後面（手機上一次塞 60 張卡、數千個節點，排版會卡一下）
    var FIRST_CARDS = 10, CHUNK_CARDS = 10, gen = ++_renderGen;
    var tail = (truncated ? '<div class="m-dex-hint">符合的太多,只顯示前 ' + MAX_RESULTS + ' 筆,請輸入更精確的關鍵字。</div>' : '') + wikiHTML;
    var cardsAt = function (a, b) { return hits.slice(a, b).map(function (h) { return cardHTML(h, mult, q); }).join(''); };
    results.innerHTML = itemHTML + cardsAt(0, FIRST_CARDS) + '<div id="m-dex-more"></div>' + tail;
    var at = FIRST_CARDS;
    var more = function () {
      if (gen !== _renderGen) return;
      var slot = document.getElementById('m-dex-more'); if (!slot) return;
      if (at >= hits.length) { slot.remove(); return; }
      slot.insertAdjacentHTML('beforebegin', cardsAt(at, at + CHUNK_CARDS)); at += CHUNK_CARDS;
      setTimeout(more, 16);
    };
    if (hits.length > FIRST_CARDS) setTimeout(more, 30); else { var ms = document.getElementById('m-dex-more'); if (ms) ms.remove(); }
  }
  var _renderGen = 0;

  var ELE = { fire: '🔥 火', water: '💧 水', earth: '🪨 地', wind: '🌪 風', none: '無' };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // 把符合搜尋字串的部分用 <mark> 標色(不分大小寫;在已跳脫的字串上比對,Chinese 無大小寫問題)
  function hl(text, q) {
    var s = esc(text);
    if (!q) return s;
    var eq = esc(q); if (!eq) return s;
    var low = s.toLowerCase(), elow = eq.toLowerCase(), out = '', i = 0, idx;
    while ((idx = low.indexOf(elow, i)) >= 0) {
      out += s.slice(i, idx) + '<mark class="m-dex-hl">' + s.slice(idx, idx + eq.length) + '</mark>';
      i = idx + eq.length;
    }
    return out + s.slice(i);
  }
  // DOM 版高亮(給已渲染好的靜態區塊用,如特殊掉落規則):只動文字節點、不破壞既有 <b> 標籤
  function clearMarksIn(el) {
    if (!el) return;
    var ms = el.querySelectorAll('mark.m-dex-hl');
    for (var i = 0; i < ms.length; i++) { var m = ms[i]; m.parentNode.replaceChild(document.createTextNode(m.textContent), m); }
    el.normalize();
  }
  function markIn(el, q) {
    clearMarksIn(el);
    if (!el || !q) return;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (node) {
      var txt = node.nodeValue, low = txt.toLowerCase(), idx = low.indexOf(q);
      if (idx < 0) return;
      var frag = document.createDocumentFragment(), pos = 0;
      while (idx >= 0) {
        if (idx > pos) frag.appendChild(document.createTextNode(txt.slice(pos, idx)));
        var mk = document.createElement('mark'); mk.className = 'm-dex-hl'; mk.textContent = txt.slice(idx, idx + q.length);
        frag.appendChild(mk);
        pos = idx + q.length; idx = low.indexOf(q, pos);
      }
      if (pos < txt.length) frag.appendChild(document.createTextNode(txt.slice(pos)));
      node.parentNode.replaceChild(frag, node);
    });
  }
  function fmt(n) { try { return (n == null ? '-' : Number(n).toLocaleString()); } catch (e) { return '' + n; } }
  function fmtPct(p) { return p < 0.01 ? (p < 0.001 ? p.toFixed(4) : p.toFixed(3)) : (p < 1 ? p.toFixed(2) : (Number.isInteger(p) ? '' + p : p.toFixed(1))); }
  function st(k, v) { return '<span class="m-dex-stat"><b>' + k + '</b> ' + esc(v) + '</span>'; }
  function sgn(v) { return (v > 0 ? '+' : '') + v; }   // 帶正負號:正數加「+」、負數本身就有「-」(避免「+-10」)

  // ----- 製作資訊:讀遊戲 CRAFT_RECIPES(物品→在哪個 NPC、要什麼材料);作者加新配方自動出現 ------
  var _craftIndex = null;   // itemId -> [{npcId, req, yield}]
  var _craftUses = null;    // materialId -> actual recipes that consume it
  var _npcInfo = null;      // npcId -> {name, town}
  function buildCraftIndex() {
    _craftIndex = {};
    _craftUses = {};
    if (typeof CRAFT_RECIPES === 'undefined' || !CRAFT_RECIPES) return;
    for (var npcId in CRAFT_RECIPES) {
      (CRAFT_RECIPES[npcId] || []).forEach(function (r) {
        if (!r || !r.result) return;
        var out=DB.items[r.result],plain=out&&['wpn','arm','acc'].indexOf(out.type)>=0;
        (_craftIndex[r.result] = _craftIndex[r.result] || []).push({ npcId: npcId, req: r.req || [], yield: r.yield || 1, note:r.ttmiRecipeKind?'工坊金幣需求包含工資。'+(plain?'成品為 +0，無詞綴。':''):'' });
      });
    }
    // 👑 惡魔王武器:炎魔之影客製製作(消耗 +11 以上指定惡魔武器 + 素材,不在 CRAFT_RECIPES 裡,要另外補)
    if (typeof DEMONKING_RECIPES !== 'undefined' && DEMONKING_RECIPES) {
      var dkMats = (typeof DEMONKING_MATS !== 'undefined' && DEMONKING_MATS) ? DEMONKING_MATS : [];
      DEMONKING_RECIPES.forEach(function (r) {
        if (!r || !r.result) return;
        var req = [{ id: r.src, cnt: 1, plus11: true }].concat(dkMats);
        (_craftIndex[r.result] = _craftIndex[r.result] || []).push({ npcId: 'npc_flame_shadow', req: req, yield: 1, note: '消耗 +11 以上的指定惡魔武器，會繼承它的強化值／詞綴／席琳套裝效果' });
      });
    }
    // ⚔️ 神聖執行團裝備:琉米埃爾客製製作(消耗 +7 以上戰士團頭盔/斗篷 + 素材,不在 CRAFT_RECIPES 裡,要另外補)
    if (typeof LUMIEL_RECIPES !== 'undefined' && LUMIEL_RECIPES) {
      LUMIEL_RECIPES.forEach(function (r) {
        if (!r || !r.result) return;
        var req = [{ id: r.src, cnt: 1, plus7: true }].concat(r.mats || []);
        (_craftIndex[r.result] = _craftIndex[r.result] || []).push({ npcId: 'npc_lumiel', req: req, yield: 1, note: '消耗 +7 以上的「' + (r.srcName || r.src) + '」，會繼承它的強化值／詞綴／席琳套裝效果' });
      });
    }
    // 🔷🔶 鋼鐵瑪那魔杖:神秘的魔法師客製製作(消耗 +7 以上瑪那魔杖/力量魔法杖 + 素材,不在 CRAFT_RECIPES 裡,要另外補)
    if (typeof MYSTICWAND_RECIPES !== 'undefined' && MYSTICWAND_RECIPES) {
      var mwMats = (typeof MYSTICWAND_MATS !== 'undefined' && MYSTICWAND_MATS) ? MYSTICWAND_MATS : [];
      MYSTICWAND_RECIPES.forEach(function (r) {
        if (!r || !r.result) return;
        var req = [{ id: r.src, cnt: 1, plus7: true }].concat(mwMats);
        (_craftIndex[r.result] = _craftIndex[r.result] || []).push({ npcId: 'npc_mystic_mage', req: req, yield: 1, note: '消耗 +7 以上的「' + (r.srcName || r.src) + '」；成品為 +0 白板，不繼承強化值／詞綴／屬性' });
      });
    }
    // 🔥 滅魔系列:宙斯之熔岩高崙客製製作(另吃一件 +7 以上的抗魔法鏈甲,不在 CRAFT_RECIPES 裡)
    if (typeof SLAYER_RECIPES !== 'undefined' && SLAYER_RECIPES) {
      SLAYER_RECIPES.forEach(function (r) {
        if (!r || !r.result) return;
        var req = (r.mats || []).concat([{ id: 'arm_69', cnt: 1, plus7: true }]);
        (_craftIndex[r.result] = _craftIndex[r.result] || []).push({ npcId: 'npc_zeus_golem', req: req, yield: 1, note: '另需消耗 +7 以上的「抗魔法鏈甲」×1；成品為 +0 白板' });
      });
    }
    Object.keys(_craftIndex).forEach(function(result){_craftIndex[result].forEach(function(r){r.req.forEach(function(m){if(m.id&&m.id!=='gold')(_craftUses[m.id]=_craftUses[m.id]||[]).push({result:result,npcId:r.npcId,count:m.cnt,yield:r.yield});});});});
  }
  function buildNpcInfo() {
    _npcInfo = {};
    try {
      if (typeof DB === 'undefined' || !DB.towns) return;
      for (var tid in DB.towns) {
        var t = DB.towns[tid]; if (!t || !t.npcs) continue;
        var tn = mapNameOf(tid, t.n);   // 帶「領域·」才知道要去地圖選單哪一組找(與小百科「製作」分頁同一種寫法)
        t.npcs.forEach(function (n) { if (n && n.id && !_npcInfo[n.id]) _npcInfo[n.id] = { name: n.n, town: tn }; });
      }
    } catch (e) {}
  }
  function craftInfoHTML(id) {
    if (_craftIndex === null) buildCraftIndex();
    if (_npcInfo === null) buildNpcInfo();
    var recs = _craftIndex[id];
    if (!recs || !recs.length) return '';
    var blocks = recs.map(function (rec) {
      var npc = _npcInfo[rec.npcId] || { name: rec.npcId, town: '' };
      var where = esc(npc.name) + (npc.town ? '（' + esc(npc.town) + '）' : '');
      var mats = rec.req.map(function (m) {
        if (m.id === 'gold') return '金幣 ×' + m.cnt;   // 金幣是貨幣(存 player.gold、不在 DB.items)→ 給中文、不做 dexlink(否則 fallback 會露出英文 "gold")
        var mn = (DB.items[m.id] && DB.items[m.id].n) || m.id;
        return '<span class="m-dexlink" data-dexq="' + esc(mn) + '">' + esc(mn) + '</span>' + (m.plus11 ? '（須 +11 以上）' : m.plus7 ? '（須 +7 以上）' : '') + ' ×' + m.cnt;   // 🔗 材料名可點→查它哪來
      }).join('、');
      var y = (rec.yield && rec.yield > 1) ? '（一次產出 ' + rec.yield + ' 個）' : '';
      return '<div class="m-dex-craft-where">在 <b>' + where + '</b> 製作' + y + '</div>' +
        '<div class="m-dex-craft-mats">材料：' + (mats || '—') + '</div>' +
        (rec.note ? '<div class="m-dex-craft-mats">' + esc(rec.note) + '</div>' : '');
    }).join('');
    return '<div class="m-dex-craft"><div class="m-dex-craft-h">🔨 製作</div>' + blocks + '</div>';
  }
  function craftUsesHTML(id){
    if(_craftIndex===null)buildCraftIndex();if(_npcInfo===null)buildNpcInfo();
    var uses=_craftUses[id];if(!uses||!uses.length)return '';
    function line(u){var npc=_npcInfo[u.npcId]||{name:u.npcId,town:''};return '<div class="m-dex-craft-mats">消耗 '+fmt(u.count)+' 個 → <span class="m-dex-iname" data-id="'+esc(u.result)+'">'+esc(itemNameOf(u.result))+'</span> ×'+fmt(u.yield)+'（'+esc(npc.name)+(npc.town?'・'+esc(npc.town):'')+'）</div>';}
    var h=uses.slice(0,8).map(line).join('');
    if(uses.length>8)h+='<details><summary>另有 '+(uses.length-8)+' 條製作用途</summary>'+uses.slice(8).map(line).join('')+'</details>';
    return '<div class="m-dex-craft"><div class="m-dex-craft-h">🧰 製作用途</div>'+h+'</div>';
  }

  // ----- 商店販售:讀遊戲 SHOP_LISTS(NPC→販售物品)+ DB.towns(NPC→村莊) ------------
  //   潘朵拉黑市是 type:"exchange"、不在 SHOP_LISTS,故自然不列入(使用者要求不列)。
  //   通用消耗品(SHOP_LISTS.default,各村雜貨商人都賣)歸成一句「各村莊雜貨商人」,不逐家列;
  //   具名商人(武器商溫諾、魔法商巴耶斯、精靈水晶琳達…)只列「該商人獨有/非通用」的品項。
  var _shopIndex = null;   // itemId -> { specific: [{name, town}], general: bool }
  function buildShopIndex() {
    _shopIndex = {};
    if (typeof SHOP_LISTS === 'undefined' || !SHOP_LISTS) return;
    if (_npcInfo === null) buildNpcInfo();
    var defaultSet = {};
    (SHOP_LISTS.default || []).forEach(function (id) { defaultSet[id] = true; });
    for (var npcId in SHOP_LISTS) {
      if (npcId === 'default') continue;
      var info = _npcInfo[npcId] || { name: npcId, town: '' };
      (SHOP_LISTS[npcId] || []).forEach(function (id) {
        if (defaultSet[id]) return;   // 通用消耗品 → 歸「各村莊雜貨商人」,不重複掛在具名商人下
        var e = (_shopIndex[id] = _shopIndex[id] || { specific: [], general: false });
        if (!e.specific.some(function (s) { return s.name === info.name && s.town === info.town; })) e.specific.push({ name: info.name, town: info.town });
      });
    }
    (SHOP_LISTS.default || []).forEach(function (id) {
      (_shopIndex[id] = _shopIndex[id] || { specific: [], general: false }).general = true;
    });
    try { var xr = _xr(); (xr && xr.shopLike || []).forEach(function (r) {   // 外掛另外上架的商品:跟著某件既有商品一起賣(如古代藥水跟著終極治癒藥水)
      var like = _shopIndex[r.like]; if (!like) return;
      r.ids.forEach(function (id) { if (!DB.items[id]) return; var e = (_shopIndex[id] = _shopIndex[id] || { specific: [], general: false }); like.specific.forEach(function (s) { if (!e.specific.some(function (x) { return x.name === s.name && x.town === s.town; })) e.specific.push(s); }); if (like.general) e.general = true; });
    }); } catch (e) {}
    var tt=window.AFK_TTMI_ITEMS;
    if(tt&&tt.shopStock&&tt.acquisition)tt.shopStock().forEach(function(id){
      var d=DB.items[id],src=tt.acquisition(id),s=src&&src.shop;if(!d||d.gmOnly||!s)return;
      var npc=_npcInfo[s.npcId]||{name:s.npcId,town:mapNameOf(s.townId)};
      var e=(_shopIndex[id]=_shopIndex[id]||{specific:[],general:false});
      e.specific.push({name:npc.name,town:npc.town});e.customPrice=s.price;e.customCurrency=s.currency||null;e.discount=s.discount;
    });
  }
  // 箭/銀箭/肉:商店以「1000 個一組」的固定價賣,不是用 d.p(對齊遊戲 renderShopItems 的特例);其餘用定價 d.p。
  var SHOP_BUNDLE_PRICE = {
    wpn_5: { base: 100, unit: '1000 根' }, wpn_22: { base: 200, unit: '1000 根' }, new_item_143: { base: 100, unit: '1000 個' }
  };
  function shopBuyPrice(id) {
    if (SHOP_BUNDLE_PRICE[id]) return SHOP_BUNDLE_PRICE[id];
    var d = DB.items[id];
    return (d && d.p) ? { base: d.p, unit: '' } : null;
  }
  function shopInfoHTML(id) {
    if (_shopIndex === null) buildShopIndex();
    var e = _shopIndex[id];
    if (!e) return '';
    var lines = e.specific.map(function (s) {
      return '<div class="m-dex-craft-where">在 <b>' + esc(s.name) + (s.town ? '（' + esc(s.town) + '）' : '') + '</b> 販售</div>';
    });
    if (e.general) lines.push('<div class="m-dex-craft-where">各村莊雜貨商人皆有販售</div>');
    if (!lines.length) return '';
    var pr = e.customPrice!=null?{base:e.customPrice,unit:''}:shopBuyPrice(id);
    var priceLine = pr ? '<div class="m-dex-craft-mats">售價：' + pr.base.toLocaleString() + (e.customCurrency === 'dia' ? ' 龍之鑽石' : ' 金幣') + (pr.unit ? '（' + pr.unit + '）' : '') + (e.discount===false?'；古物商人固定售價':'；攻城獲勝期間 8 折') + '</div>' : '';
    return '<div class="m-dex-craft"><div class="m-dex-craft-h">🏪 商店販售</div>' + priceLine + lines.join('') + '</div>';
  }

  // 物品「有沒有固定取得來源」:怪掉 / 商店 / 製作 / 手動取得方式(itemAcquire,含兌換·試煉·靈魂之球喚回)。
  //   不含潘朵拉抽獎(隨機池,依規則不算取得方式)。用於詳情卡:有來源就由各區塊各自呈現;查無才補中性句。
  function hasFixedSource(id) {
    if (cardSourceHTML(id)) return true;                                      // 🎴 怪物卡／變身卡:打怪掉(通用規則,不在掉落表)
    if (DB.items[id] && DB.items[id].slot === 'doll') return true;            // 🎎 魔法娃娃:袋子/盒子/合成/卡片兌換/商人購買(非 MOB_DROPS),取得方式見 acquireHTML
    if (DROPPED_SET[id]) return true;                                         // 有怪會掉
    if (_craftIndex === null) buildCraftIndex();
    if (_craftIndex[id]) return true;                                         // 可製作
    if (_shopIndex === null) buildShopIndex();
    if (_shopIndex[id]) return true;                                          // 商店販售
    var acq = itemAcquireOf(id);
    if (acq && acq.short) return true;                                        // 手動補的取得方式(兌換/試煉/喚回…)
    var bt = boxTiersOf(id); if (bt && bt.length) return true;                // 歐西里斯寶箱開出(底比斯武器)
    return !!trialSourceOf(id);                                               // 各職業試煉/兌換結構成品(50級試煉/希蓮恩/多文/普洛凱爾/尤麗婭/黑暗試煉)
  }

  // ===== 對外 API:給小百科「裝備」分頁重用「取得方式」呈現(手動/製作/商店/怪物掉落) =====
  //   小百科裝備頁的「數值」用遊戲自己的 buildItemDescHTML,取得方式則接這裡(與掉落查詢同一套來源判斷)。
  var _dropBy = null;   // itemId -> [{n:怪名, lv:等級, pct:機率%}…](去重):哪些怪會掉這件、各多少機率
  function buildDropBy() {
    _dropBy = {};
    INDEX.forEach(function (h) {
      (h.drops || []).forEach(function (dr) {
        var iid = dr[0]; if (!iid) return;
        var arr = (_dropBy[iid] = _dropBy[iid] || []);
        if (!arr.some(function (x) { return x.n === h.mob.n; })) arr.push({ n: h.mob.n, lv: h.mob.lv || 0, pct: dr[2] });
      });
    });
    // 機率高→低;同機率等級低→高(遺物全是 0.0001%,等級低的那隻最好打,排前面才有用)
    Object.keys(_dropBy).forEach(function (iid) { _dropBy[iid].sort(function (a, b) { return b.pct - a.pct || a.lv - b.lv; }); });
  }
  // 寶箱開出的物品(讀遊戲獎勵池 BOX_LOOT_BY_ID:歐西里斯/庫庫爾坎全寶箱,作者改池自動跟上);底比斯/提卡爾武器只此來源,否則會誤標「沒有固定取得途徑」
  var _boxBy = null;   // itemId -> { <寶箱全名>: 1 }
  function buildBoxBy() {
    _boxBy = {};
    function add(tbl, label) { if (typeof tbl === 'undefined' || !tbl) return; tbl.forEach(function (e) { var iid = e[0]; if (!iid) return; (_boxBy[iid] = _boxBy[iid] || {})[label] = 1; }); }
    try {   // 🐍 新結構:BOX_LOOT_BY_ID(寶箱物品 id → loot 表);標籤=寶箱顯示名(上鎖的歐西里斯初級寶箱…)
      if (typeof BOX_LOOT_BY_ID !== 'undefined') { Object.keys(BOX_LOOT_BY_ID).forEach(function (bid) { var bd = (typeof DB !== 'undefined' && DB.items) ? DB.items[bid] : null; add(BOX_LOOT_BY_ID[bid], (bd && bd.n) || bid); }); return; }
    } catch (e) {}
    try { add(OSIRIS_BOX_BASIC, '上鎖的歐西里斯初級寶箱'); } catch (e) {}   // 舊後備:沒有 BOX_LOOT_BY_ID 時仍列歐西里斯兩箱
    try { add(OSIRIS_BOX_HIGH, '上鎖的歐西里斯高級寶箱'); } catch (e) {}
  }
  function boxTiersOf(id) { if (_boxBy === null) buildBoxBy(); return _boxBy[id] ? Object.keys(_boxBy[id]) : null; }
  // 各種「試煉／兌換設定結構」的成品(讀遊戲全域設定,作者改設定自動跟上)。這些不在 MOB_DROPS/商店/製作,
  //   否則會誤標「沒有固定取得途徑」(瑪那水晶球等踩過)。回傳一句白話來源,沒有則 null。
  var _trialBy = null;   // itemId -> 來源說明
  // NPC 名 → 所在村莊名(掃 DB.towns,作者搬 NPC 自動跟上);查不到回空字串、顯示端不加括號
  function npcTownName(npc) {
    try { for (var tid in DB.towns) { var tw = DB.towns[tid]; if ((tw.npcs || []).some(function (n) { return n && n.n === npc; })) return tw.n ? mapNameOf(tid, tw.n) : ''; } } catch (e) {}
    return '';
  }
  function npcWithTown(npc) { var t = npcTownName(npc); return (npc || '') + (t ? '（' + t + '）' : ''); }
  function buildTrialBy() {
    _trialBy = {};
    var put = function (id, label) { if (id && !_trialBy[id]) _trialBy[id] = label; };
    try { for (var c in TRIAL_50_CFG) { var t = TRIAL_50_CFG[c]; (t.rewards || []).forEach(function (r) { put(r.id || r, npcWithTown(t.npc) + ' 的 50 級試煉：以「' + (t.exMatNm || '指定材料') + '」兌換'); }); } } catch (e) {}
    // 職業試煉 15/30/45：達等級後向 NPC 接取，指定怪物必定掉試煉道具,集齊回去交付換獎勵
    try {
      for (var tq in TRIAL_Q) {
        var q = TRIAL_Q[tq];
        var reqNm = (q.reqs || []).map(function (r) { return itemNameOf(r[0]) + (r[1] > 1 ? ' ×' + r[1] : ''); }).join('、');
        var lbl = npcWithTown(q.npc) + ' 的 ' + q.lv + ' 級試煉（限' + (_CLS_CN[q.cls] || q.cls) + '）：交付 ' + (reqNm || '指定試煉道具');
        (q.rewards || []).forEach(function (id) { put(id, lbl); });
      }
    } catch (e) {}
    try { YURIA_REWARDS.forEach(function (r) { put(r.id, '尤麗婭（說話之島）：以「歐林的日記本」兌換（三選一）'); }); } catch (e) {}
    try { YURIA_HATIN_REWARDS.forEach(function (r) { put(r.id, '尤麗婭（說話之島）：以「黑暗哈汀的日記本」兌換（六選一）'); }); } catch (e) {}   // 👹 隱藏的魔族武器
    try { SHIMIZHE_REWARDS.forEach(function (id) { put(id, '希米哲（海賊島村莊）：以「兒子的信＋遺骸＋肖像畫」各 1 兌換（五選一・無限次）'); }); } catch (e) {}   // 🏴‍☠️ 藍海賊裝備
    try { put('acc_summon_ctrl', '雷德（銀騎士村）：以五枚部下證明戒指＋魔法寶石 ×100 兌換'); } catch (e) {}   // RED_QUEST_REQS / doRedExchange 的成品(召喚控制戒指)
  }
  function trialSourceOf(id) { if (_trialBy === null) buildTrialBy(); return _trialBy[id] || null; }
  // 🎴 卡片類:怪物卡(普/銀/金/白金/鑽石)與變身卡都是「打怪通用規則」掉,不在任何掉落表 → 讀遊戲設定自動產生說明
  var CARD_RATE_TXT = { 1: '0.1%', 2: '0.01%', 3: '0.001%', 4: '0.001%', 5: '0.001%' };
  function cardSourceHTML(id) { var h = cardSourceHTML0(id); return h ? h.replace(/<\/div><\/div>$/, '<br><span style="color:#fcd34d">⚔ 經典模式不會掉落卡片。</span></div></div>') : h; }
  function cardSourceHTML0(id) {
    var d = DB.items[id]; if (!d) return '';
    var box = function (h, t) { return '<div class="m-dex-craft"><div class="m-dex-craft-h">' + h + '</div><div class="m-dex-craft-mats">' + t + '</div></div>'; };
    if (d.eff === 'card' && d.cardMob && d.cardTier) {
      var nm = esc(d.cardMob), t = d.cardTier, rate = CARD_RATE_TXT[t] || '';
      if (t <= 3) return box('🎴 怪物卡片', '擊敗「<b>' + nm + '</b>」時 <b>' + rate + '</b> 掉落（普卡 0.1%／銀卡 0.01%／金卡 0.001%，再乘隊伍人數加成；不吃席琳倍率；變身中間階打倒也算一次）。圖鑑還沒開通時會自動登錄；同階 10 張可合成高一階。');
      if (t === 4) return box('🎴 白金卡', '<b>瘋狂的席琳世界</b>中擊敗「<b>' + nm + '</b>」時 <b>' + rate + '</b> 掉落（再乘隊伍人數加成，持幸運暴走兔腳 ×2）；四大龍副本最終王另有 0.001%（×隊伍人數）掉一張隨機怪物的白金卡。');
      return box('🎴 鑽石卡', '<b>席琳夢域鏡</b>中擊敗「<b>' + nm + '</b>」時 <b>' + rate + '</b> 掉落（持幸運暴走兔腳 ×2）；「鑽白金幻化」可自選任一隻怪的鑽石卡。');
    }
    if (d.eff === 'afk_pcard' && d.pcardForm) {
      var f = esc(d.pcardForm), r = ['0.3%', '0.1%', '0.03%'][(d.pcardTier || 1) - 1];
      // 同名怪物＝afk-poly-codex 真的會掉卡的那種（血盟／攻城敵人、白目玩家不算，跟掉落判定同一條規則）
      var same = false; try { for (var k in DB.mobs) { var mm = DB.mobs[k]; if (mm && mm.n === d.pcardForm && !mm.pledgeEnemy && !mm.siegeEnemy && !mm.trollPlayer) { same = true; break; } } } catch (e) {}
      return box('🃏 變身卡', (same ? '擊敗同名怪物「<b>' + f + '</b>」時 <b>' + r + '</b> 掉落' : '沒有同名怪物：擊敗與你等級相差 5 級以內的怪物時隨機抽一種變身，機率 <b>' + r + '</b> 的一半') +
        '（乘上隊伍人數，最多 ×16）。條件：被打倒的怪在怪物卡冊已開到<b>銀卡</b>以上；全部變身都登錄青銅才開始掉銅卡、全部登錄銅才開始掉鐵卡（鐵卡登錄後仍會掉，當合成神話的材料）。');
    }
    return '';
  }
  function acquireHTML(id) {
    if (!INDEX.length) buildIndexes();
    if (_dropBy === null) buildDropBy();
    var d = DB.items[id]; if (!d) return '';
    var parts = [];
    var _tc = trialClassOf(id);
    if (_tc) parts.push('<div class="m-dex-craft"><div class="m-dex-craft-h">🔒 職業限定</div><div class="m-dex-craft-mats">只有 <b>' + _tc.join('／') + '</b> 擊殺對應怪物才會掉落（其他職業打同一隻怪不會掉、掉落查詢也標「🔒僅' + _tc.join('／') + '」）。</div></div>');
    var exa = itemAcquireOf(id);
    if (exa && exa.short) parts.push('<div class="m-dex-craft"><div class="m-dex-craft-h">🔑 取得方式</div><div class="m-dex-craft-mats">' + esc(exa.short) + '</div></div>');
    if (!(exa && exa.short && d.cardTier >= 4)) parts.push(cardSourceHTML(id));   // 白金／鑽石卡已有手動說明就不重複
    parts.push(craftInfoHTML(id));
    parts.push(shopInfoHTML(id));
    var mobs = _dropBy[id];
    if (mobs && mobs.length) {
      var more = mobs.length > DROP_LIST_CAP;
      parts.push('<div class="m-dex-craft"><div class="m-dex-craft-h">👹 怪物掉落</div><div class="m-dex-craft-mats">' +
        mobs.slice(0, DROP_LIST_CAP).map(function (m) { return esc(m.n) + ' ' + fmtPct(m.pct) + '%'; }).join('、') + (more ? ' …等 ' + mobs.length + ' 種' : '') + '</div></div>');
    }
    var tiers = boxTiersOf(id);
    if (tiers && tiers.length) {
      parts.push('<div class="m-dex-craft"><div class="m-dex-craft-h">🎁 寶箱開出</div><div class="m-dex-craft-mats">開「' + tiers.map(esc).join('／') + '」隨機獲得，每開消耗 1 顆 龜裂之核（寶箱由碎片合成；碎片／高級寶箱由對應狩獵區怪物掉落）</div></div>');
    }
    var ts = (exa && exa.short) ? null : trialSourceOf(id);   // 已有手動 note 就不重複;否則補試煉/兌換來源
    if (ts) parts.push('<div class="m-dex-craft"><div class="m-dex-craft-h">🎓 試煉／兌換</div><div class="m-dex-craft-mats">' + esc(ts) + '</div></div>');
    if (d.slot === 'doll') parts.push('<div class="m-dex-craft"><div class="m-dex-craft-h">🎎 魔法娃娃</div><div class="m-dex-craft-mats">開「魔法娃娃的袋子／高級魔法娃娃的盒子」隨機取得，或由低一階娃娃合成。袋子用重複「銀卡」兌換、盒子用重複「金卡」兌換（需該怪卡片圖鑑已開到金階）。</div></div>');
    var body = parts.filter(Boolean).join('');
    var cl = CL(), csec = '';
    if (cl) {
      var ie = cl.itemEra(id), ctxt = ie < 0 ? '經典模式<b>拿不到</b>（遺物、魔法娃娃、新增的物品等當年還沒有的東西：不會掉、商店不賣）。'
        : ie === 1 ? '經典模式要到<b>黑妖三部曲</b>才會掉落／販售（序章還沒有黑暗妖精的武器與水晶）。'
        : '經典模式照常可以取得（掉落機率與一般模式相同；只能在當時已開放的地圖打到）。';
      csec = '<div class="m-dex-craft"><div class="m-dex-craft-h">⚔ 經典模式</div><div class="m-dex-craft-mats">' + ctxt + '</div></div>';
    }
    if (body) return body + csec;
    return '<div class="m-dex-craft"><div class="m-dex-craft-mats" style="color:#94a3b8;">目前沒有固定取得途徑</div></div>' + csec;
  }
  function refreshIndexes(){_craftIndex=null;_craftUses=null;_npcInfo=null;_shopIndex=null;_dropBy=null;_boxBy=null;_trialBy=null;buildIndexes();buildItemIndex();}
  // Query the actual encounter pool by ID. A text search also finds similarly named areas and items.
  function areaDrops(map, living, refresh) {
    if (!map || /^town_/.test(map)) return [];
    if(refresh)ensureFresh();
    const pool=new Set(DB.maps[map] || []);
    const king=typeof KING_ROOMS!=='undefined' && KING_ROOMS[map];
    if (king) for (const id of king.bosses || [king.boss]) if(id) pool.add(id);
    const rows=new Map(), active=new Map();
    for (const h of INDEX) if (pool.has(h.id)) rows.set(h.mob.n,h);
    for (const m of living) {
      if (!m || m.trollPlayer || m.siegeV2) continue;
      active.set(m.n,m);
      if(rows.has(m.n))continue;
      const h=INDEX.find(row=>row.id===m.mobId && row.mob.n===m.n) || INDEX.find(row=>row.mob.n===m.n);
      if(h)rows.set(m.n,h);
      else rows.set(m.n,{mob:m,drops:[]});
    }
    const result=[];
    for(const h of rows.values()){
      const mob=h.mob;
      const instance=active.get(mob.n)||mob;
      if(king && !instance.boss)continue;
      if (map === window.TwistedSpace?.map) {
        result.push({mob:instance,drops:TwistedSpace.preview(instance)}); continue;
      }
      const primary=instance._giranGeneralLoot?[]:(MOB_DROPS[mob.n]||[]);
      const primaryIds=new Set(primary.map(row=>row[0]));
      const preview={...instance,_areaDropPreview:true};
      const filtered=window.__afkDropListFilter?.(preview,primary) || primary;
      const main=filtered.map(([id,pct])=>[id,itemNameOf(id),pct,trialClassNote(id),false]);
      const mergedIds=new Set([...primaryIds,...filtered.map(row=>row[0])]);
      // Dex entries outside the primary table include independent rolls, scripted rewards
      // and transformation chains. Preserve their published conditions.
      const sources=main.concat(instance._giranGeneralLoot?[]:h.drops.filter(d=>!mergedIds.has(d[0])));
      const drops=sources.filter(([id,,pct])=>DB.items[id] && Number.isFinite(pct) && pct>0 &&
        (!window.LineageDropPolicy || LineageDropPolicy.allows(mob,id)) &&
        !(player.classicMode && CL()?.itemOutOfEra(id)));
      if(drops.length)result.push({mob,drops:drops.sort((a,b)=>b[2]-a[2])});
    }
    return result;
  }
  window.AFK_DEX_API = { acquireHTML: acquireHTML, itemDetailHTML: itemDetailHTML, goto: gotoDex, close: closeForNav, isOpen: _isModalClosable, searchSummary: searchSummary, refresh:refreshIndexes };   // goto({q}) 通用跨頁前往掉落查詢;close/isOpen 供跨頁切換(關閉來源、接手歷史層);searchSummary 供小百科統一搜尋
  window.AFK_DEX_API.areaDrops=areaDrops;

  // ----- 物品詳情彈窗(點掉落物名字 → 顯示遊戲內數值與圖示) ------------------
  var IT_TYPE = { wpn: '武器', arm: '防具', acc: '飾品', pot: '藥水', scroll: '卷軸', skillbk: '魔法書', misc: '道具', etc: '道具' };
  var IT_SLOT = { helm: '頭盔', armor: '盔甲', shin: '脛甲', tshirt: '內衣', boots: '長靴', gloves: '手套', shield: '盾牌', cloak: '斗篷', belt: '腰帶', ring: '戒指', amulet: '項鍊', ear: '耳環', ear1: '耳環', ear2: '耳環', pet: '寵物裝備', petwpn: '寵物武器', petarm: '寵物防具', doll: '娃娃', eye: '魔眼',
    rem_claw: '席琳遺骸', rem_eye: '席琳遺骸', rem_blood: '席琳遺骸', rem_flesh: '席琳遺骸', rem_heart: '席琳遺骸', rem_bone: '席琳遺骸', rem_fang: '席琳遺骸', rem_scale: '席琳遺骸' };
  function _baseInst(id) { return { id: id, uid: 0, cnt: 1, en: 0, bless: false, anc: false, attr: false, seteff: false, lock: false, junk: false }; }
  // 適用職業:遊戲的 buildItemDescHTML 只擺一排職業 logo(16px 小圖、彼此又長得像,認不出誰是誰)→ 每個 logo 後補上職業名。
  //   職業名取自 logo 自己的 alt(遊戲產生時就填好中文名),作者加職業自動跟上;圖載入失敗(onerror 隱藏)時文字仍在。
  function withClassNames(html) {
    return String(html).replace(/<img\b[^>]*\bclass="[^"]*class-eq-icon[^"]*"[^>]*>/g, function (tag) {
      var m = tag.match(/\balt="([^"]*)"/);
      return (m && m[1]) ? tag + '<span class="m-dex-clsname">' + esc(m[1]) + '</span>' : tag;
    });
  }
  function itemDetailHTML(id, opts) {
    opts = opts || {};   // 🔧 noHead:不要圖示+名稱列(呼叫端自己有名稱,如小百科裝備卡)。「查掉落」鈕一律帶(只在有怪掉時)、click 走全域 handler,dex 內或小百科裝備頁皆可用
    var d = DB.items[id];
    if (!d) return '<div class="m-dex-hint">查無此物品資料。</div>';
    var icon = '';
    try { icon = (typeof getIconUrl === 'function') ? getIconUrl(d) : ''; } catch (e) {}
    var img = icon ? '<img class="m-dex-iimg" src="' + esc(icon) + '" alt="" onerror="this.style.display=\'none\'">' : '';
    var nameCls = d.legend ? ' c-legend' : '';
    var head = opts.noHead ? '' : ('<div class="m-dex-ihead">' + img + '<div class="m-dex-iname-big' + nameCls + '">' + esc(d.n) + '</div></div>');
    var handTxt = (d.type === 'wpn' && typeof isTwoHandedWpn === 'function') ? ('・' + (isTwoHandedWpn(d) ? '雙手' : '單手')) : '';   // 🗡️ 武器標單手/雙手(用遊戲 isTwoHandedWpn:弓或w2h且非oneHand=雙手)
    var typeLine = '<div style="color:#94a3b8;font-size:12px;margin:2px 0 4px;">' + esc(IT_TYPE[d.type] || d.type || '道具') + (d.slot ? '・' + esc(IT_SLOT[d.slot] || d.slot) : '') + handTxt + '</div>';
    // 數值/說明:用遊戲自己的 buildItemDescHTML(全物品共用、與遊戲內顯示一致、作者新增裝備/特效自動跟上),
    //   base 實例(en:0、無詞綴)。失敗或空(如無描述材料)則退回顯示物品說明文字。適用職業 logo 由它產生,點擊有 tip(js/10-ui-tabs.js 檔尾的全域委派)。
    var gameHTML = '';
    try { if (typeof buildItemDescHTML === 'function') gameHTML = buildItemDescHTML(_baseInst(id)); } catch (e) {}
    if (!gameHTML) gameHTML = d.d || '';
    var body = gameHTML ? '<div style="line-height:1.8;margin:4px 0;">' + withClassNames(gameHTML) + '</div>' : '';
    // 攻擊速度:遊戲的 buildItemDescHTML 不顯示武器攻速,在這補回(讀 DB 的 spd=每次攻擊間隔秒數,越低越快;未填預設 1.0,與戰鬥碼 wpn.spd 同源)
    var spdLine = '';
    if (d.type === 'wpn') {
      var spd = (d.spd != null) ? d.spd : 1.0;
      spdLine = '<div style="line-height:1.8;margin:4px 0;"><span class="text-orange-300">攻擊速度: 每 ' + spd + ' 秒一次（數值越低攻擊越快）</span></div>';
    }
    var priceLine = d.p ? '<div class="m-dex-craft-mats" style="color:#cbd5e1;">賣店價：' + Math.floor(d.p * 0.3).toLocaleString() + ' 金幣</div>' : '';
    // 黑市成交價:潘朵拉收購單每次輪換擲一次行情價,落在這個區間;出滿上限就必定上架(數字由
    //   afk-bmprice 借核心函式算,關掉那支開關就整行不出現)。
    var bmLine = '';
    var bm = (window.AFK_BM && AFK_BM.itemInfo) ? AFK_BM.itemInfo(id) : null;
    if (bm && bm.max) bmLine = '<div class="m-dex-craft-mats" style="color:#cbd5e1;">黑市成交價：<b style="color:#fde047;">' + bm.min.toLocaleString() + ' ~ ' + bm.max.toLocaleString() + '</b> 金幣</div>';
    else if (bm && bm.deny === 'relic') bmLine = '<div class="m-dex-craft-mats" style="color:#94a3b8;">黑市成交價：遺物不能用金幣收購，要在黑市用龍鑽搜索</div>';
    else if (bm && bm.deny) bmLine = '<div class="m-dex-craft-mats" style="color:#94a3b8;">黑市成交價：不可指定收購</div>';
    // 取得方式:手動補(itemAcquire)/ 歐西里斯寶箱 / 中性句;製作、商店、查掉落鈕沿用
    var acq = '';
    var exAcq = itemAcquireOf(id);
    var tiers = boxTiersOf(id);
    if (exAcq && exAcq.short) acq += '<div class="m-dex-craft"><div class="m-dex-craft-h">🔑 取得方式</div><div class="m-dex-craft-mats">' + esc(exAcq.short) + '</div></div>';
    if (tiers && tiers.length) acq += '<div class="m-dex-craft"><div class="m-dex-craft-h">🎁 寶箱開出</div><div class="m-dex-craft-mats">開「' + tiers.map(esc).join('／') + '」隨機獲得（每開消耗 1 顆 龜裂之核）</div></div>';
    var ts2 = (exAcq && exAcq.short) ? null : trialSourceOf(id);
    if (ts2) acq += '<div class="m-dex-craft"><div class="m-dex-craft-h">🎓 試煉／兌換</div><div class="m-dex-craft-mats">' + esc(ts2) + '</div></div>';
    if (!(exAcq && exAcq.short) && !(tiers && tiers.length) && !ts2 && !hasFixedSource(id)) acq += '<div class="m-dex-craft"><div class="m-dex-craft-mats" style="color:#94a3b8;">取得方式：目前沒有固定取得途徑</div></div>';
    var _tc = trialClassOf(id);
    var trialLine = _tc ? '<div class="m-dex-craft" style="margin:4px 0;border-left:3px solid #b45309;padding-left:7px;"><div class="m-dex-craft-h">🔒 職業限定</div><div class="m-dex-craft-mats">只有 <b>' + _tc.join('／') + '</b> 擊殺對應怪物才會掉落（其他職業打同一隻怪不會掉）。</div></div>' : '';
    // 「查有哪些怪會掉這件」鈕:只在真的有怪會掉時顯示(純製作/兌換成品不顯示);click 由全域 handler 接 → dex 詳情彈窗內 或 小百科裝備頁 點到都會開掉落查詢並以物品名搜尋
    if (_dropBy === null) buildDropBy();
    // 👹 誰會掉這件:怪名＋機率直接列在詳情裡(小百科裝備頁與掉落查詢彈窗共用),不必再跳一次掉落查詢。
    //   多隻時只列前 DROP_LIST_CAP 隻(已依機率高→低、同機率等級低→高排序),完整清單與出沒地圖走下面那顆鈕。
    var dl = _dropBy[id] || [];
    var dropList = '';
    if (dl.length) {
      dropList = '<div class="m-dex-craft"><div class="m-dex-craft-h">👹 誰會掉這件</div><table class="m-dex-drops">' +
        dl.slice(0, DROP_LIST_CAP).map(function (m) {
          return '<tr><td><span class="m-dexlink" data-dexq="' + esc(m.n) + '">' + esc(m.n) + '</span> <span class="m-dex-ik">Lv' + m.lv + '</span></td>' +
            '<td class="m-dex-pct">' + fmtPct(m.pct) + '%</td></tr>';
        }).join('') + '</table>' +
        (dl.length > DROP_LIST_CAP ? '<div class="m-dex-craft-mats" style="margin-top:4px;">…等 ' + dl.length + ' 種怪物</div>' : '') + '</div>';
    }
    var tail = dl.length ? '<button class="m-dex-pop-search" data-item="' + esc(d.n) + '">🔍 查有哪些怪會掉這件</button>' : '';
    return head + typeLine + trialLine + body + spdLine + priceLine + bmLine + craftInfoHTML(id) + craftUsesHTML(id) + shopInfoHTML(id) + acq + dropList + tail;
  }
  function openItemPop(id) {
    var pop = document.getElementById('m-dex-itempop'); if (!pop) return;
    var wasOpen = pop.classList.contains('open');
    document.getElementById('m-dex-itempop-body').innerHTML = itemDetailHTML(id);
    pop.classList.add('open');
    var c = document.getElementById('m-dex-itempop-card'); if (c) c.scrollTop = 0;
    if (!wasOpen && window.AFK_NAV) _hPop = AFK_NAV.push(_hidePop);   // 開啟(非同層換內容)才壓一層歷史 → 手機返回鍵可關
  }
  function closeItemPop() { var h = _hPop; _hPop = null; if (h && window.AFK_NAV) AFK_NAV.pop(h); else _hidePop(); }

  // ----- 手機返回鍵 / ESC 關閉(modal→物品彈窗 兩層,歷史層統一交給 AFK_NAV) -----
  //   ⚠ 不自己聽 popstate:popstate 是 window 級的,別人(彈窗/小百科)發的 back 也會通知本檔,
  //     過去靠 _suppressPop 擋不住 → 誤把別人的 back 當自己的、減了計數卻沒退掉自己那格歷史,
  //     累積成「返回鍵要按好幾下才離得開」。改由 AFK_NAV 依序號統一回捲。
  var _hModal = null, _hPop = null;
  function _isPop() { var p = document.getElementById('m-dex-itempop'); return !!(p && p.classList.contains('open')); }
  function _isModalClosable() { var m = document.getElementById('m-dex-modal'); return !!(m && m.classList.contains('open') && !m.getAttribute('data-standalone')); }   // 獨立頁的常駐 modal 不算可關層
  function _hidePop() { var p = document.getElementById('m-dex-itempop'); if (p) p.classList.remove('open'); _hPop = null; }
  function _hideModal() { var m = document.getElementById('m-dex-modal'); if (m && !m.getAttribute('data-standalone')) m.classList.remove('open'); _hModal = null; }
  function _pushNav() { if (window.AFK_NAV) _hModal = AFK_NAV.push(_hideModal); }
  function userCloseTop() {   // X鈕 / 點背景 / ESC:關最上層(彈窗優先,其次 modal),歷史層一起退掉
    if (_isPop()) { var h = _hPop; _hPop = null; if (h && window.AFK_NAV) AFK_NAV.pop(h); else _hidePop(); return; }
    if (_isModalClosable()) { var m = _hModal; _hModal = null; if (m && window.AFK_NAV) AFK_NAV.pop(m); else _hideModal(); }
  }
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && (_isPop() || _isModalClosable())) { e.preventDefault(); userCloseTop(); }
  });

  function cardHTML(h, mult, q) {
    var modeLabel = mult >= 7 ? '（席琳夢域鏡 ×7・裝備 50% 祝福）' : (mult >= 5 ? '（瘋狂的席琳世界 ×5）' : (mult > 1 ? '（席琳的世界 ×3）' : ''));
    var m = h.mob;
    var tags = '';
    if (m.boss) tags += '<span class="m-dex-tag tag-boss">BOSS</span>';
    if (m.hard) tags += '<span class="m-dex-tag tag-hard">硬皮</span>';
    var cEra = mobClassicEra(h); tags += classicTag(cEra);
    var cMode = (typeof mult === 'string' && mult.charAt(0) === 'c') ? Number(mult.slice(1)) : null;
    if (cMode !== null) mult = 1;
    var dmg = m.dmg ? (m.dmg[0] + '~' + m.dmg[1]) : '-';
    var gold = (m.goldMin != null) ? (fmt(m.goldMin) + '~' + fmt(m.goldMax)) : '-';
    var stats = '<div class="m-dex-stats">' +
      st('等級', m.lv) + st('屬性', ELE[m.e] || m.e || '無') + st('種族', m.race || '-') + (window.LineageMobTags ? st('標籤', window.LineageMobTags.names(m).join('、') || '-') : '') + st('行為', m.beh || '-') +
      st('HP', fmt(m.hp)) + st('攻擊', dmg) + st('命中', m.hit != null ? m.hit : '-') +
      st('AC', m.ac != null ? m.ac : '-') + st('魔防', m.mr != null ? m.mr : '-') +
      st('經驗', fmt(m.exp)) + st('金幣', gold) + '</div>';
    var mapNames = h.maps;
    if (cMode !== null && CL()) mapNames = (h.mapIds || []).filter(function (v) { var e = CL().mapEra(v); return e === null || (e >= 0 && e <= cMode); }).map(function (v) { return mapNameOf(v); }).filter(function (n, i, a) { return a.indexOf(n) === i; });   // 經典：只列這個時代進得去的地圖
    var mapsHTML = mapNames.length
      ? mapNames.map(function (nm) {
          var link = '<span class="m-dex-maplink" data-map="' + esc(nm) + '">' + hl(nm, q) + '</span>';
          var ent = hiddenEntryOf(nm) || castleEntryOf(nm);   // 隱藏地圖/城堡狩獵區(風木地監):後面附進入方式
          return link + (ent ? '<span class="m-dex-hidden-entry">（' + esc(ent) + '）</span>' : '');
        }).join('、')
      : '—';
    var cl = CL(), dropList = h.drops;
    if (cMode !== null && cl) dropList = dropList.filter(function (d) { var e = cl.itemEra(d[0]); return e >= 0 && e <= cMode; });
    var dropsHTML = dropList.length
      ? '<table class="m-dex-drops"><tbody>' + dropList.map(function (d) {
          var pct = d[4] ? d[2] : d[2] * mult; if (pct > 100) pct = 100;
          var tag = d[3] ? ' <span class="m-dex-droptag">' + esc(d[3]) + '</span>' : '';
          if (d[4] && mult > 1) tag += ' <span class="m-dex-droptag">不吃倍率</span>';
          if (cl && cMode === null) { var ie = cl.itemEra(d[0]); if (ie < 0) tag += ' <span class="m-dex-droptag" style="color:#a8a29e">經典不掉</span>'; else if (ie === 1) tag += ' <span class="m-dex-droptag" style="color:#fcd34d">經典三部曲起</span>'; }
          // 管制試煉道具(trialForced100)不走掉落表機率:接取後 100% 必掉、沒接取不掉,表內殘留的 % 是死數字
          var forced = (typeof trialForced100 === 'function') && trialForced100(d[0]);
          return '<tr>' +
            '<td><span class="m-dex-iname" data-id="' + esc(d[0]) + '" title="看詳情">' + hl(d[1], q) + '</span>' + tag + '</td>' +
            '<td class="m-dex-pct">' + (forced ? '接取後必掉' : fmtPct(pct) + '%') + '</td>' +
            '</tr>';
        }).join('') + '</tbody></table>'
      : '<div class="m-dex-nodrop">無專屬掉落表</div>';
    return '<div class="m-dex-card">' +
      '<div class="m-dex-name">' + hl(m.n, q) + ' ' + tags + '</div>' + stats +
      '<div class="m-dex-sub">出沒地圖</div><div class="m-dex-maps">' + mapsHTML + '</div>' +
      '<div class="m-dex-sub">掉落' + (cMode !== null ? '（經典模式・' + (cMode ? '黑妖三部曲' : '序章') + '：只列這個時代會掉的；機率與一般相同）' : modeLabel) + '</div>' + dropsHTML +
      '</div>';
  }

  // ----- 首頁入口按鈕 -----------------------------------------------------
  function injectButton(menu) {
    if (document.getElementById('m-dex-open')) return;
    var row = document.createElement('div');
    row.className = 'm-dex-entry-row';
    var b = document.createElement('button');
    b.id = 'm-dex-open';
    b.type = 'button';
    b.className = 'btn text-xl py-4 bg-amber-700 hover:bg-amber-600 border-amber-500 m-dex-entry-main';
    b.textContent = '📖 怪物 / 掉落查詢';
    b.addEventListener('click', openModal);
    var nt = document.createElement('button');
    nt.id = 'm-dex-newtab';
    nt.type = 'button';
    nt.className = 'btn py-4 bg-amber-700 hover:bg-amber-600 border-amber-500 m-dex-entry-newtab';
    nt.textContent = '↗';
    nt.title = '在新分頁開啟掉落查詢';
    nt.setAttribute('aria-label', '在新分頁開啟掉落查詢');
    nt.addEventListener('click', function () { window.open(standaloneUrl(), '_blank'); });
    row.appendChild(b);
    row.appendChild(nt);
    menu.appendChild(row);
  }

  // ----- 自動化設定面板「🔌 外掛」列:遊戲中也能開掉落查詢/小百科/木人場 ------
  // dex/wiki/training 各自注入自己的鈕到同一列(共用 id m-afk-navrow),呼叫各自功能,零耦合;誰先載入誰建列。
  // 標題統一「🔌 外掛」(這列不只查詢,還有木人場)→ 三支建列字串一致,不靠事後改名。
  function injectAutoNav(btnId, label, onClick) {
    var panel = document.getElementById('tab-automation');   // v2.6.74 起自動化設定改為遊戲分頁(靜態 DOM,不會被重繪洗掉)
    if (!panel) return;
    var row = document.getElementById('m-afk-navrow');
    if (!row) {
      row = document.createElement('div');
      row.id = 'm-afk-navrow';
      row.className = 'bg-slate-800 p-3 rounded-lg border border-slate-700';
      row.innerHTML = '<div class="text-sm text-amber-400 mb-2 border-b border-slate-700 pb-1 font-bold">🔌 外掛</div>' +
        '<div id="m-afk-navrow-btns" style="display:flex;gap:8px;"></div>';
      panel.appendChild(row);
    }
    if (document.getElementById(btnId)) return;
    var b = document.createElement('button');
    b.id = btnId; b.type = 'button';
    b.className = 'btn py-2 text-sm bg-slate-700 hover:bg-slate-600 border-slate-500';
    b.style.flex = '1';
    b.textContent = label;
    b.addEventListener('click', onClick);
    row.querySelector('#m-afk-navrow-btns').appendChild(b);
  }

  // ----- 全域特殊掉落規則 -------------------------------------------------
  // 這些不在任一隻怪的 MOB_DROPS 表內,是遊戲依「等級/類型/地圖/技能」即時判定的條件掉落,
  // 所以不會出現在上面的怪物卡掉落清單。整理成一個預設收合的面板,點開才展開,不佔主版面。
  // 全域特殊掉落規則:每條一個可摺疊區塊(預設收合,面板保持精簡);搜到該條關鍵字會自動展開+高亮+捲到它
  var SPECIAL_BLOCKS = [
    { id: 'dropmult', title: '🔮 掉落倍率：席琳的世界 ×3、瘋狂的席琳世界 ×5、恩賜怪 ×10、席琳夢域鏡 ×7', keys: ['掉落倍率', '倍率', '席琳的世界', '瘋狂的席琳世界', '經典模式', '恩賜怪', '恩賜'], lines: [
      '<b>怪物卡上顯示的是「一般」掉落機率</b>，下列狀態會整體放大／縮小：',
      '<b>席琳的世界</b>：被席琳化的怪掉落機率 <b>×3</b>（<b>瘋狂的席琳世界</b> <b>×5</b>）；其中「恩賜怪」更高，<b>×10</b>',
      '<b>席琳夢域鏡</b>：所有怪都是恩賜狀態，掉落機率 <b>×7</b>，掉到的裝備 <b>50% 祝福</b>；額外掉落見下方「席琳夢域鏡的額外掉落」',
      '<b>經典模式</b>：掉落機率<b>與一般模式完全相同</b>，不打任何折',
      '<b>掉落種類下修</b>：一次擊殺擲中的種類只給 7 成（擲中 10 種給 7 種、3 種給 2 種），掉落表上本來就 100% 的必掉物品不算；所以實際拿到的比卡上的機率少一些',
      '<b>固定、不受倍率影響的例外</b>：怪物卡片（普／銀／金卡）、萬能藥（屬性藥）、黑魔石、銀礦石（各條另有標註）；其餘怪卡掉落都會被倍率放大／縮小',
      '<b>席琳結晶</b>比較特別：不吃「席琳的世界 ×3」與「恩賜怪 ×10」（機率直接由怪物等級決定），只吃「瘋狂 ×3」；經典模式與它無關（經典角色進不了席琳神殿）——詳見下方席琳結晶那條',
      '上方的「<b>掉落率模式</b>」下拉可把席琳倍率直接套到怪卡的掉落數字'
    ] },
    { id: 'panacea', title: '🧪 萬能藥（屬性藥）', keys: ['萬能藥', '屬性藥'], lines: [
      '條件：怪物等級 40 以上、且不是血盟',
      '一般怪 0.01%、頭目 1%，掉落時隨機給 力量／敏捷／體質／智力／精神／魅力 萬能藥之一',
      '夢幻之島的頭目不走這條，改走自己的一般掉落表（搜該頭目可看到固定掉的萬能藥）',
      '機率固定，<b>不受</b>「席琳的世界 ×3」影響'
    ] },
    { id: 'sherine', title: '🔮 席琳結晶（席琳的世界限定）', keys: ['席琳結晶'], lines: [
      '條件：開啟「席琳的世界」後，被席琳化的怪掉（血盟怪不掉；沒有等級下限）',
      '機率直接由<b>怪物等級</b>決定：<b>一般怪 ＝ 0.001% × 等級</b>、<b>頭目 ＝ 0.01% × 等級</b>',
      '例：Lv30 一般怪 0.03%、Lv60 一般怪 0.06%；Lv60 頭目 0.6%、Lv100 頭目 1%',
      '倍率：<b>不受</b>「席琳的世界 ×3」與「恩賜怪 ×10」影響；<b>瘋狂的席琳世界 ×3</b>',
      '<b>經典模式</b>：與結晶無關——經典角色進不了席琳神殿，開不了席琳的世界，也就不會掉結晶',
      '用途：席琳神殿的「<b>伊奧</b>」處，1 顆換 1 件指定部位的<b>席琳遺骸</b>（詞綴隨機）'
    ] },
    { id: 'remains', title: '🦴 席琳遺骸（套裝效果的唯一來源）', keys: ['席琳遺骸', '遺骸', '之爪', '之眼', '之血', '之肉', '之心', '之骨', '之牙', '之鱗', '伊奧', '菈克希絲'], lines: [
      '<b>怪物不會掉遺骸</b>，裝備上也不會再自己長出席琳套裝詞綴。取得只有一條路：',
      '<b>席琳神殿・伊奧</b>：<b>席琳結晶 ×1</b> 換 1 件指定部位的遺骸（8 部位任選），附帶的席琳套裝詞綴<b>隨機一種</b>（共 12 組）',
      '遺骸裝在「裝備」分頁最下面的專屬 8 格（之爪／之眼／之血／之肉／之心／之骨／之牙／之鱗），本身沒有任何數值、不佔負重、不能強化',
      '<b>同一組名</b>的遺骸湊滿 <b>2／3／5</b> 格 → 發動該席琳套裝的 2／3／5 件效果（效果內容見小百科「席琳」分頁）',
      '<b>一般裝備上的舊詞綴已不再計入套裝件數</b>（只是留著顯示），也沒辦法轉成遺骸'
    ] },
    { id: 'blessscroll', title: '✦ 賦予祝福卷軸（等級 40 以上頭目）', keys: ['賦予祝福', '祝福卷軸'], lines: [
      '條件：等級 40 以上頭目，夢幻之島、攻城區除外',
      '賦予武器祝福卷軸 0.1%、賦予盔甲祝福卷軸 0.1%、賦予飾品祝福卷軸 0.01%',
      '會受「席琳的世界 ×3」加成'
    ] },
    { id: 'castscroll', title: '📜 施法卷軸掉落時變祝福／詛咒', keys: ['施法卷軸', '詛咒'], lines: [
      '打怪掉到「對武器施法的卷軸」或「對盔甲施法的卷軸」時，<b>各有 1% 變成「祝福的」、1% 變成「詛咒的」</b>（兩者互斥）。',
      '「對飾品施法的卷軸」沒有這個隨機（要靠肯特城伊賽馬利或活動取得）。祝福的／詛咒的效果見小百科「強化」分頁。'
    ] },
    { id: 'fruit', title: '🐾 進化果實（寵物進化用）', keys: ['進化果實', '勝利果實'], lines: [
      '<b>不再由怪物掉落</b>：改由<b>亞丁的「諾斯」製作</b>——進化果實＝光明的鱗片 ×100＋綠寶石 ×20＋金幣 20000；勝利果實（進化黃金龍用）另有配方。',
      '進化玩法（一般型態 Lv30↑ 用果實進化）見小百科「帶寵物」分頁。'
    ] },
    { id: 'areadrop', title: '🌿 區域額外掉落（妖精森林周邊、眠龍洞穴 1~3 樓）', keys: ['米索莉', '精靈玉', '元素石'], lines: [
      '該區所有怪：精靈玉 20%；粗糙的米索莉塊／元素石 各 2%',
      '學會「世界樹的呼喚」則為 精靈玉 30%；粗糙的米索莉塊／元素石 各 3%',
      '會受「席琳的世界 ×3」加成'
    ] },
    { id: 'blackstone', title: '⛏ 黑魔石（黑暗妖精素材）', keys: ['黑魔石'], lines: [
      '沉默洞穴周邊：二級黑魔石 20%、三級黑魔石 10%（學「提煉魔石」提高為 30%／15%）',
      '其他野外／地監：需學「提煉魔石」才掉，二級黑魔石 1%、三級黑魔石 0.5%、四級黑魔石 0.1%',
      '機率固定，<b>不受</b>席琳世界 ×3 影響'
    ] },
    { id: 'silverore', title: '🪙 銀礦石（黑暗妖精製作材料）', keys: ['銀礦石'], lines: [
      '石頭高崙／鋼鐵高崙：100%',
      '侏儒／侏儒戰士／黑騎士／哈柏哥布林／蜥蜴人：各 50%'
    ] },
    { id: 'dragonegg', title: '🐉 幼龍蛋（四大龍掉落·孵龍寵／引來林德拜爾）', keys: ['幼龍蛋', '頑皮幼龍蛋', '淘氣幼龍蛋', '林德拜爾', '頑皮龍', '淘氣龍'], lines: [
      '打<b>四大龍</b>（安塔瑞斯／法利昂／巴拉卡斯／<b>林德拜爾</b>）時，各有 <b>10%</b> 掉「頑皮幼龍蛋」、另 <b>10%</b> 掉「淘氣幼龍蛋」（兩顆各自獨立判定、可重複取得、不吃經典掉率）',
      '蛋可<b>直接孵化</b>（寵物保管未滿時）：<b>頑皮幼龍蛋→頑皮龍</b>、<b>淘氣幼龍蛋→淘氣龍</b>；也可<b>存進倉庫</b>或賣掉',
      '身上<b>帶著任一種幼龍蛋</b>時，於<b>任何野外地圖</b>有<b>極微小機率</b>刷出隱藏 BOSS 風龍「林德拜爾」（Lv90）——場上沒有其他頭目時才出現、同時最多一隻；把蛋<b>全數收進倉庫或賣光</b>後即不再引來'
    ] },
    { id: 'pledgedrop', title: '🎁 攻城敵人／玩家 NPC 額外掉落（攜帶物）', keys: ['攜帶物', '白目玩家', '玩家NPC', '玩家 NPC'], lines: [
      '<b>攻城敵人</b>：擊殺時 <b>1%</b> 機率額外掉一件物品',
      '<b>玩家 NPC（看起來像其他玩家的人形怪）</b>：機率<b>依對方性向值</b>而定——−30000 以下 <b>10%</b>、−20000~ 9%、−10000~ 8%、0~−9999 <b>7%</b>、+1~9999 6%、+10000~ 5%、+20000~ 4%、+30000 以上 <b>3%</b>',
      '掉什麼：從幾乎所有可掉物依稀有度隨機抽（越稀有越難中、常見物權重加倍）',
      '抽到裝備一定帶強化：多在 +0～該裝備安定值；超出安定值的機率 +1 為 0.1%、+2 0.01%、+3 0.001%、+4 0.0001%。另 1% 帶「祝福的」',
      '⚠️ <b>攻城區內擊殺玩家 NPC 一律不掉</b>'
    ] },
    { id: 'npcrelic', title: '🏺 玩家 NPC 掉遺物（獨立判定）', keys: ['玩家NPC', '玩家 NPC', '白目玩家', '遺物'], lines: [
      '擊殺玩家 NPC 時另有一次<b>完全獨立</b>的判定：<b>0.001%</b> 機率掉落一件遺物',
      '<b>從全部遺物裡等機率抽</b>（不看稀有度、不限該怪專屬），持有<b>幸運暴走兔腳</b>時機率翻倍',
      '與上面的「攜帶物」互不排擠，可能同時中；<b>攻城區內不掉</b>。玩法詳見小百科「PVP／性向值」分頁'
    ] },
    { id: 'holyrelic', title: '🏛️ 聖地遺物（拉斯塔巴德傳說武器材料）', keys: ['聖地遺物', '聖地的遺物', '死亡騎士之印記'], lines: [
      '<b>取得①</b>：持有「死亡騎士之印記」時，在<b>拉斯塔巴德區域</b>擊敗<b>任何</b>怪物，<b>0.1%</b> 機率掉落（此條不在固定掉落表、只能搜「聖地遺物」）。',
      '<b>取得②</b>：<b>黑暗妖精聖地</b>的怪物（地獄奴隸／受詛咒的黑暗妖精鬥士·法師·騎士／食腐獸／特提斯／翼龍）固定 <b>0.5%</b> 掉（在一般掉落表內，直接搜怪名即可）。',
      '「死亡騎士之印記」哪來：格蘭肯神殿．長老之室的八位長老（長老．琪娜、長老．安迪斯、長老．巴塔斯、長老．巴洛斯、長老．巴陸德、長老．拉曼斯、長老．泰瑪斯、長老．艾迪爾）各 3% 掉落。印記只能持有一個，不能放進倉庫，可以賣給商人。',
      '用途：可羅蘭斯（沉默洞穴）製作拉斯塔巴德五件傳說武器（每件需聖地遺物 ×100）。'
    ] },
    { id: 'dreamhell', title: '🔥 席琳夢域鏡的額外掉落（昇華支配材料）', keys: ['席琳夢域鏡', '夢艷結晶', '地獄精華', '滅魔蔑視', '昇華支配', '失去光輝', '闇龍的抵抗者', '境滅亡域鑰匙'], lines: [
      '席琳夢域鏡中<b>經驗 ×10、金幣 ×3</b>；一般掉落機率 <b>×7</b>，裝備掉落 <b>50% 祝福</b>，席琳結晶 ×5',
      '每殺一隻 0.1% 掉<b>龍之鑽石</b>（一半是 1～499 隨機、一半是 500）',
      '<b>夢艷結晶</b>：一般怪 10%、頭目必掉 3 顆｜<b>地獄精華</b>：頭目必掉｜<b>滅魔蔑視水晶</b>：Lv80 以上頭目必掉一顆（四屬性隨機）｜<b>滅魔蔑視水晶碎片</b>：一般怪 1%（100 個合 1 顆）',
      '<b>白金卡全部收集滿</b>時：每殺一隻 0.05% 昇華支配強化石、0.1% 昇華支配碎片',
      '<b>失去光輝的○○碎片</b>：一般怪 1%（隨機一種）、頭目必掉 5 個；<b>闇龍的抵抗者意志傳承碎片</b>：一般怪 0.1%、頭目必掉 1 個',
      '四大龍副本任何怪：<b>境滅亡域鑰匙</b> 瘋狂的席琳世界 0.01%、席琳夢域鏡 1%',
      '以上都是條件觸發，<b>不列在各怪的掉落表</b>；搜材料名可看完整取得方式'
    ] },
    { id: 'soulstone', title: '🟣 靈魂石與手環材料（靈魂石訓練所）', keys: ['靈魂石', '靈魂石碎片', '深淵靈魂', '意志抵抗精華', '胤魂石', '手環', '扎爾', '赫菲', '失去光芒的'], lines: [
      '<b>靈魂石</b>：Lv60 以上一般怪 0.02%、頭目 5% 掉一顆隨機靈魂石；Lv60 以上一般怪 2% 掉<b>靈魂石碎片</b>（野外、地監、傲慢之塔；攻城、時空裂痕、暗夢星迴不掉）',
      '<b>失去光芒的傳說裝備</b>：打倒掉落表裡有傳說裝備的怪時，另外照那件的機率 ×5（最多 20%）掉；席琳神殿的<b>扎爾</b>收碎片或這些裝備換靈魂石',
      '用靈魂石進<b>靈魂石訓練所</b>單挑那隻頭目：掉落跟原本一樣，另外<b>必掉深淵靈魂</b>（頭目等級 ÷ 4，最少 5 個）、1% 掉<b>意志抵抗精華</b>',
      '<b>深淵靈魂</b> 1,000 個：在席琳神殿的<b>手環工匠 赫菲</b>換一個手環或一顆<b>胤魂石</b>；手環效果與升階見小百科「靈魂石」分頁',
      '以上都是條件觸發，<b>不列在各怪的掉落表</b>；經典模式沒有'
    ] },
    { id: 'mio', title: '🃏 密奧碎片（席琳夢域鏡）與聖紋（副本、靈魂石王）', keys: ['密奧', '密奧碎片', '密奧之卡', '塔羅', '聖紋'], lines: [
      '<b>密奧碎片</b>：席琳夢域鏡裡一般怪物 0.001%、頭目 0.1%，乘隊伍人數（最多 ×16）。10 個點亮一張密奧之卡、20 個升托特、30 個升馬賽（見小百科「密奧與聖紋」分頁）',
      '<b>聖紋</b>：副本裡的怪物、靈魂石訓練所叫出來的王、靈魂石名單上的王；每個字母 0.0005%～0.001%（越強越難掉），乘隊伍人數',
      '以上都是條件觸發，<b>不列在各怪的掉落表</b>；經典模式沒有'
    ] },
    { id: 'relic', title: '🏺 遺物（各怪專屬的極稀有裝備）', keys: ['遺物', 'relic', '遺物收集冊'], lines: [
      '<b>每隻怪物各有一件專屬遺物</b>，擊殺時 <b>0.0001%</b>（百萬分之一）機率掉落——搜怪物名，該怪的掉落表就會列出那件遺物',
      '機率<b>會吃掉落倍率</b>：席琳的世界 <b>×3</b>、瘋狂的席琳世界 <b>×5</b>、恩賜怪 <b>×10</b>',
      function () {
        var on = !window.AFK_TOGGLES || AFK_TOGGLES.enabled('relicplus');
        return on && window.__afkRelicPlus
          ? '遺物不使用一般強化卷軸。前往<b>燃柳村的哈瑪大師</b>合成：武器／防具最高 +15，飾品最高 +10；之後依條件進入<b>昇華支配</b>。+5、+10 與昇華階段的專屬效果，以物品說明為準。'
          : '遺物不使用一般強化卷軸；<b>遺物合成功能目前停用</b>。已持有的強化遺物與收藏仍會保留。';
      },
      function () {
        var on = !window.AFK_TOGGLES || AFK_TOGGLES.enabled('relicaffix');
        return on && typeof window.__afkRelicAffix === 'function'
          ? '首次取得的遺物維持基本版本；已收錄後<b>再次打到</b>時，<b>祝福</b>與<b>遠古系詞綴</b>各有 50% 機會，武器另有 50% 機會附上<b>屬性詞綴</b>，三者各自判定（兌換、抽獎拿到的不帶詞綴）。黑市買到的是基本版本。'
          : '<b>重複遺物詞綴功能目前停用</b>，新取得的遺物不會因此附上祝福、遠古系或屬性詞綴；已持有的詞綴保留。';
      },
      '<b>第二種取得途徑：潘朵拉黑市</b>——黑市換貨時偶爾會上架 +0 遺物，用血龍鑽購買；也可以在黑市「遺物自選」分頁用血龍鑽挑。玩法詳見小百科「遺物市場」分頁',
      '能給哪些職業用，以裝備卡上標示的職業為準',
      '取得任何遺物會登錄「<b>遺物收集冊</b>」（遊戲內「收藏」面板第 4 本；進度依一般／經典兩種模式各自一份、與倉庫同規則；只記錄進度、無全收集加成）',
      '自動賣出<b>預設保護遺物</b>不賣（可在自動賣出設定關閉；對單件設「永遠販賣」則照賣）'
    ] }
  ];
  var SPECIAL_KEYS = SPECIAL_BLOCKS.reduce(function (a, b) { return a.concat(b.keys); }, []);
  var SPECIAL_BY_ID = {}; SPECIAL_BLOCKS.forEach(function (b) { SPECIAL_BY_ID[b.id] = b; });
  function matchSpecialId(q) {
    if (!q) return null;
    // 雙向比對:關鍵字含查詢字(搜「席琳」中「席琳結晶」)或查詢字含關鍵字(搜「屬性萬能藥」中「萬能藥」)都算命中
    for (var i = 0; i < SPECIAL_BLOCKS.length; i++) { var b = SPECIAL_BLOCKS[i]; for (var j = 0; j < b.keys.length; j++) { var k = b.keys[j].toLowerCase(); if (k.indexOf(q) >= 0 || q.indexOf(k) >= 0) return b.id; } }
    return null;
  }
  function matchesSpecial(q) { return matchSpecialId(q) !== null; }
  function specialPanelHTML() {
    var body = SPECIAL_BLOCKS.map(function (b) {
      return '<details class="m-dex-sp-item" data-spid="' + b.id + '"><summary class="m-dex-sp-h">' + b.title + '</summary>' +
        '<ul>' + b.lines.map(function (l) { return '<li>' + (typeof l === 'function' ? l() : l) + '</li>'; }).join('') + '</ul></details>';
    }).join('');
    return '<details id="m-dex-special">' +
      '<summary><span class="m-dex-sp-label">📋 全域特殊掉落規則（依條件觸發，不列在各怪掉落表內）</span></summary>' +
      '<div class="m-dex-sp-body">' + body + '</div>' +
      '</details>';
  }

  // ----- 搜尋面板 ---------------------------------------------------------
  function buildModal() {
    if (document.getElementById('m-dex-modal')) return;
    var m = document.createElement('div');
    m.id = 'm-dex-modal';
    m.innerHTML =
      '<div id="m-dex-card-wrap">' +
        '<div id="m-dex-head">' +
          '<button id="m-dex-back" type="button" title="回到上一步" aria-label="回到上一步" style="display:none">◀</button>' +
          '<span id="m-dex-inwrap">' +
            '<input id="m-dex-input" type="text" placeholder="搜尋 怪物 / 地圖 / 掉落物 / 物品…" autocomplete="off">' +
            '<button id="m-dex-clear" type="button" title="清除" aria-label="清除">✕</button>' +
          '</span>' +
          '<button id="m-dex-close" type="button" title="關閉">✕</button>' +
        '</div>' +
        '<div id="m-dex-sherine-row"><label for="m-dex-mode">掉落率模式</label>' +
          '<select id="m-dex-mode"><option value="1">一般模式</option><option value="3">席琳的世界（×3）</option><option value="5">瘋狂的席琳世界（×5）</option><option value="7">席琳夢域鏡（×7）</option><option value="c0">⚔ 經典模式・序章</option><option value="c1">⚔ 經典模式・黑妖三部曲</option></select></div>' +
        '<div id="m-dex-results"><div class="m-dex-hint">輸入 怪物名 / 地圖 / 掉落物 開始搜尋；搜物品名可直接點看詳情</div></div>' +
        specialPanelHTML() +
      '</div>' +
      '<div id="m-dex-itempop"><div id="m-dex-itempop-card"><button id="m-dex-itempop-close" type="button" title="關閉" aria-label="關閉">✕</button><div id="m-dex-itempop-body"></div></div></div>';
    document.body.appendChild(m);
    document.getElementById('m-dex-input').addEventListener('input', debouncedSearch);
    document.getElementById('m-dex-mode').addEventListener('change', doSearch);
    document.getElementById('m-dex-close').addEventListener('click', function () { navStack = []; navBtn(); userCloseTop(); });
    document.getElementById('m-dex-back').addEventListener('click', navBack);
    document.getElementById('m-dex-clear').addEventListener('click', function () {
      var i = document.getElementById('m-dex-input');
      i.value = ''; doSearch(); i.focus();
    });
    // 點「出沒地圖」→ 查該圖所有怪;點「掉落物」→ 查所有會掉這件的怪。事件委派,結果重繪也持續有效。
    document.getElementById('m-dex-results').addEventListener('click', function (e) {
      if (!e.target.closest) return;
      var iname = e.target.closest('.m-dex-iname');
      if (iname) { openItemPop(iname.getAttribute('data-id')); return; }   // 點物品名 → 看詳情(數值/圖片/掉落來源)
      var link = e.target.closest('.m-dex-maplink');   // 點出沒地圖 → 查該圖的怪
      if (!link) return;
      var i = document.getElementById('m-dex-input');
      i.value = link.getAttribute('data-map') || '';
      doSearch();
      var r = document.getElementById('m-dex-results'); if (r) r.scrollTop = 0;
    });
    m.addEventListener('click', function (e) { if (e.target === m) userCloseTop(); });   // 點背景關閉
    document.getElementById('m-dex-itempop-close').addEventListener('click', userCloseTop);
    document.getElementById('m-dex-itempop').addEventListener('click', function (e) { if (e.target.id === 'm-dex-itempop') userCloseTop(); });   // 點彈窗背景關閉
    // 通用跨頁委派:「查掉落」鈕(.m-dex-pop-search,data-item) + 任何「名字連結」([data-dexq]) → gotoDex(模態連模態、網址連網址)。小百科/掉落查詢頁皆可用。
    document.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.m-dex-pop-search,[data-dexq]') : null;
      if (!b) return;
      navPush();
      gotoDex({ q: b.getAttribute('data-dexq') || b.getAttribute('data-item') || '' });
    });
    // 📚 統一搜尋:點「小百科相關內容」列 → 前往小百科開同字搜尋(gotoWiki 會關本模態/獨立頁走網址)
    document.addEventListener('click', function (e) {
      var w = e.target.closest ? e.target.closest('.m-dex-wikihit') : null;
      if (!w || !window.AFK_WIKI_API || !AFK_WIKI_API.goto) return;
      AFK_WIKI_API.goto({ q: w.getAttribute('data-q') || '' });
    });
  }
  // adopt===true:接手來源模態(小百科)交出的歷史層、不另壓(跨頁切換用,避免返回鍵殘留)。
  //   嚴格比對 true:按鈕 onclick 會把 MouseEvent 當參數傳進來,不可當 adopt
  // 資料有變(外掛晚載入、作者更新、模式切換後新增怪物/掉落)就重建索引:開面板時比對簽名,一樣就不重建(便宜)
  var _dataSig = '';
  function dataSig() {
    var n = 0; try { for (var k in MOB_DROPS) n += (MOB_DROPS[k] || []).length; } catch (e) {}
    var x = _xr(); return Object.keys(DB.mobs).length + '/' + Object.keys(DB.items).length + '/' + n + '/' + ((x && x.rev) || 0);
  }
  function ensureFresh() { var s = dataSig(); if (s !== _dataSig) { var first = !_dataSig; _dataSig = s; if (!first) refreshIndexes(); } }
  function openModal(adopt) {
    var m = document.getElementById('m-dex-modal'); if (!m) return;
    if (!_navLink) navStack = []; _navLink = false; navBtn();   // 不是從名字連結跳過來（自己打開掉落查詢）＝重新開始
    try { ensureFresh(); } catch (e) {}
    // Keep feature-dependent rules current after a toggle changes on this page.
    var oldRules = document.getElementById('m-dex-special');
    if (oldRules) {
      var wasExpanded = oldRules.open;
      var expanded = Array.prototype.map.call(oldRules.querySelectorAll('details[open][data-spid]'), function (d) { return d.getAttribute('data-spid'); });
      oldRules.outerHTML = specialPanelHTML();
      var newRules = document.getElementById('m-dex-special'); newRules.open = wasExpanded;
      expanded.forEach(function (id) { var d = newRules.querySelector('[data-spid="' + id + '"]'); if (d) d.open = true; });
    }
    var wasOpen = m.classList.contains('open');
    m.classList.add('open');
    var i = document.getElementById('m-dex-input'); if (i) i.focus();
    try { if (window.AFK_WIKI_API && AFK_WIKI_API.warmSearch) setTimeout(AFK_WIKI_API.warmSearch, 300); } catch (e) {}   // 背景先建小百科搜尋索引
    if (wasOpen || m.getAttribute('data-standalone')) return;
    if (adopt === true && window.AFK_NAV) _hModal = AFK_NAV.claim(_hideModal);
    if (!_hModal) _pushNav();
  }
  function closeModal() { if (_isModalClosable()) userCloseTop(); }   // 一律走 userCloseTop:直接 remove('open') 會留下沒人認領的歷史格

  // ----- CSS --------------------------------------------------------------
  function injectCSS() {
    if (document.getElementById('m-dex-style')) return;
    var css = [
      '#main-menu .m-dex-entry-row{display:flex;gap:8px;align-items:stretch;justify-content:center;width:100%;max-width:18rem;margin:0 auto;}',   /* 整列總寬對齊原生首頁按鈕 w-72(18rem);主按鈕 flex 撐滿、扣掉 ↗ 鈕 */
      '#main-menu .m-dex-entry-row > button{width:auto !important;max-width:none !important;}',
      '#main-menu .m-dex-entry-main{flex:1 1 auto;}',
      '#main-menu .m-dex-entry-newtab{flex:0 0 auto;font-size:1.4rem;line-height:1;padding-left:16px;padding-right:16px;}',
      '#m-standalone-nav{position:fixed;top:var(--orig-bar-h,0px);left:0;right:0;height:46px;z-index:1001;display:flex;align-items:center;gap:6px;padding:0 10px;background:#0b1220;border-bottom:1px solid #334155;font-family:system-ui,"Segoe UI",sans-serif;}',
      '#m-standalone-nav a{color:#cbd5e1;text-decoration:none;font-size:14px;font-weight:bold;padding:7px 12px;border-radius:8px;border:1px solid transparent;white-space:nowrap;}',
      '#m-standalone-nav a:hover{background:#1e293b;}',
      '#m-standalone-nav a.on{background:#1e293b;color:#fcd34d;border-color:#475569;}',
      '#m-dex-modal{display:none;position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:1000;background:rgba(2,6,23,0.82);align-items:flex-start;justify-content:center;padding:20px 10px;}',
      '#m-dex-modal.open{display:flex;}',
      '#m-dex-modal[data-standalone]{padding-top:58px;}',
      '#m-dex-card-wrap{width:min(680px,96vw);max-height:calc((100vh - var(--orig-bar-h,0px)) * .92);max-height:calc(100dvh - var(--orig-bar-h,0px) - 40px);display:flex;flex-direction:column;background:#0f172a;border:1px solid #334155;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,.6);overflow:hidden;font-family:system-ui,"Segoe UI",sans-serif;}',
      '#m-dex-modal[data-standalone] #m-dex-card-wrap{max-height:calc(100dvh - var(--orig-bar-h,0px) - 78px);}',   /* 獨立頁:頂部 58px 給導覽列+底部 20px,卡片高度要扣掉,否則最底的「全域特殊掉落規則」會被切掉 */
      '#m-dex-modal[data-standalone] #m-dex-itempop{top:58px;}',   /* 獨立頁:物品詳情彈窗在 modal 的堆疊脈絡內(z 低於頂部導覽列),整個下移 58px 才不會被導覽列蓋住上緣 */
      '#m-dex-modal[data-standalone] #m-dex-itempop-card{max-height:calc(100dvh - var(--orig-bar-h,0px) - 110px);}',
      '#m-dex-head{display:flex;gap:8px;padding:12px;border-bottom:1px solid #1e293b;flex:0 0 auto;}',
      '#m-dex-inwrap{position:relative;flex:1 1 auto;min-width:0;display:flex;}',
      '#m-dex-input{flex:1 1 auto;min-width:0;background:#1e293b;border:1px solid #334155;color:#e2e8f0;border-radius:8px;padding:10px 40px 10px 12px;font-size:16px;outline:none;font-family:inherit;}',   /* 📱 ≥16px:iOS 對更小的輸入框聚焦時會自動放大整頁且縮不回來 */
      '#m-dex-input:focus{border-color:#eab308;}',
      '#m-dex-clear{display:none;position:absolute;right:6px;top:50%;transform:translateY(-50%);width:26px;height:26px;border:none;background:#475569;color:#e2e8f0;border-radius:50%;font-size:12px;line-height:1;cursor:pointer;padding:0;}',
      '#m-dex-clear.show{display:block;}',
      '#m-dex-clear:active{background:#64748b;}',
      '#m-dex-back{flex:0 0 auto;width:42px;border:1px solid #0e7490;background:#164e63;color:#e0f2fe;border-radius:8px;font-size:16px;cursor:pointer;font-family:inherit;}',
      '#m-dex-close{flex:0 0 auto;width:42px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;border-radius:8px;font-size:16px;cursor:pointer;font-family:inherit;}',
      '#m-dex-close:active{background:#334155;}',
      '#m-dex-sherine-row{display:flex;align-items:center;gap:8px;padding:9px 14px;color:#cbd5e1;font-size:14px;border-bottom:1px solid #1e293b;flex:0 0 auto;}',
      '#m-dex-sherine-row label{flex:0 0 auto;}',
      '#m-dex-mode{background:#1e293b;border:1px solid #334155;color:#e2e8f0;border-radius:6px;padding:4px 8px;font-size:14px;font-family:inherit;outline:none;cursor:pointer;}',
      '#m-dex-mode option{background:#1e293b;color:#e2e8f0;}',
      '#m-dex-results{flex:1 1 auto;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:10px;}',
      '.m-dex-hint{color:#94a3b8;text-align:center;padding:22px 8px;font-size:14px;line-height:1.6;}',
      '.m-dex-card{background:#111c30;border:1px solid #334155;border-radius:10px;padding:12px;}',
      '#m-dex-results>.m-dex-card{content-visibility:auto;contain-intrinsic-size:auto 260px;}',   // 畫面外的結果卡先不排版（搜尋結果 60 張卡、近 3000 個節點，手機上排版是大頭）
      '.m-dex-name{font-size:16px;font-weight:bold;color:#fff;margin-bottom:8px;}',
      '.m-dex-hl{background:#fde047;color:#1e293b;border-radius:3px;padding:0 2px;font-weight:bold;}',
      '.m-dex-tag{font-size:11px;font-weight:bold;padding:1px 6px;border-radius:6px;margin-left:6px;vertical-align:middle;}',
      '.tag-boss{background:#7f1d1d;color:#fecaca;}',
      '.tag-hard{background:#1e3a5f;color:#bfdbfe;}',
      '.m-dex-stats{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:13px;color:#cbd5e1;margin-bottom:6px;}',
      '.m-dex-stat b{color:#94a3b8;font-weight:normal;margin-right:2px;}',
      '.m-dex-sub{font-size:12px;color:#fcd34d;font-weight:bold;margin:8px 0 3px;}',
      '.m-dex-maps{font-size:13px;color:#e2e8f0;line-height:1.6;}',
      '.m-dex-droptag{font-size:11px;color:#fca5a5;background:#3b1d2a;border:1px solid #7f3a4a;border-radius:4px;padding:0 5px;margin-left:2px;white-space:nowrap;}',
      '.m-dex-maplink{color:#7dd3fc;text-decoration:underline;cursor:pointer;}',
      '.m-dex-hidden-entry{color:#94a3b8;font-size:11px;}',   // 隱藏地圖進入方式註記(暗色小字)
      '.m-dex-maplink:active{color:#38bdf8;}',
      /* 掉落物:點名稱=看詳情(慣例:點物品就是看它);查掉落來源的按鈕收進詳情卡裡。 */
      '.m-dex-iname{color:#7dd3fc;text-decoration:underline;cursor:pointer;}',
      '.m-dex-iname:active{color:#38bdf8;}',
      '.m-dex-imatch-h{color:#fcd34d;font-weight:bold;font-size:13.5px;margin-bottom:6px;}',
      '.m-dex-wikihit{color:#cbd5e1;font-size:13.5px;padding:5px 6px;border-radius:6px;cursor:pointer;}',
      '.m-dex-wikihit:hover{background:#1e293b;color:#fcd34d;}',
      '.m-dex-imatch{font-size:13.5px;line-height:1.9;color:#64748b;}',
      '#m-dex-itempop{display:none;position:absolute;inset:0;z-index:1002;background:rgba(2,6,23,.66);align-items:center;justify-content:center;padding:24px 14px;}',
      '#m-dex-itempop.open{display:flex;}',
      '#m-dex-itempop-card{position:relative;width:min(420px,94vw);max-height:calc((100vh - var(--orig-bar-h,0px)) * .84);overflow-y:auto;background:#0f172a;border:1px solid #475569;border-radius:12px;padding:16px;box-shadow:0 16px 50px rgba(0,0,0,.6);}',
      '#m-dex-itempop-close{position:absolute;top:8px;right:8px;width:30px;height:30px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;border-radius:8px;cursor:pointer;font-size:14px;line-height:1;}',
      '#m-dex-itempop-close:active{background:#334155;}',
      '.m-dex-ihead{display:flex;align-items:center;gap:12px;margin-bottom:10px;padding-right:34px;}',
      '.m-dex-iimg{width:56px;height:56px;object-fit:contain;background:#1e293b;border:1px solid #334155;border-radius:8px;flex:0 0 auto;}',
      '.m-dex-iname-big{font-size:17px;font-weight:bold;color:#fff;}',
      '.m-dex-itable{width:100%;border-collapse:collapse;font-size:13px;margin-bottom:8px;}',
      '.m-dex-itable td{padding:4px 6px;border-bottom:1px solid #1e293b;color:#e2e8f0;vertical-align:top;}',
      '.m-dex-ik{color:#94a3b8;white-space:nowrap;width:1%;}',
      '.m-dex-idesc{font-size:12.5px;color:#cbd5e1;line-height:1.6;background:#111c30;border:1px solid #1e293b;border-radius:8px;padding:9px 11px;}',
      '.m-dex-craft{margin-top:10px;background:#111c30;border:1px solid #1e293b;border-radius:8px;padding:9px 11px;font-size:12.5px;line-height:1.55;}',
      '.m-dex-craft-h{color:#fcd34d;font-weight:bold;margin-bottom:3px;}',
      '.m-dex-craft-where{color:#e2e8f0;}',
      '.m-dex-craft-mats{color:#94a3b8;}',
      '.m-dex-pop-search{margin-top:12px;width:100%;border:1px solid #334155;background:#1e293b;color:#7dd3fc;border-radius:8px;padding:11px;font-size:13.5px;font-weight:bold;cursor:pointer;font-family:inherit;}',
      '.m-dex-pop-search:active{background:#334155;}',
      '.m-dexlink{color:#7dd3fc;cursor:pointer;border-bottom:1px dotted #38bdf8;}',   // 🔗 通用「名字 → 跳掉落查詢搜尋」inline 連結(配 data-dexq);小百科/掉落查詢共用(dex CSS 全頁可見)
      '.m-dexlink:active{color:#bae6fd;}',
      '.m-dex-nodrop{font-size:13px;color:#64748b;}',
      '.m-dex-drops{width:100%;border-collapse:collapse;font-size:13px;}',
      '.m-dex-drops td{padding:3px 4px;border-bottom:1px solid #1e293b;color:#e2e8f0;}',
      '.m-dex-pct{text-align:right;color:#fcd34d;white-space:nowrap;width:1%;}',
      '.m-dex-clsname{font-size:11.5px;color:#cbd5e1;margin:0 7px 0 2px;vertical-align:middle;}',   // 職業 logo 後面補的職業名(見 withClassNames)
      '#m-dex-special{flex:0 0 auto;border-top:1px solid #1e293b;}',
      '#m-dex-special > summary{padding:10px 14px;color:#fcd34d;font-size:12.5px;font-weight:bold;cursor:pointer;list-style:none;user-select:none;}',
      '.m-dex-sp-label{text-decoration:underline;}',   /* 標題加底線,看起來像可點(展開/收合) */
      '#m-dex-special > summary::-webkit-details-marker{display:none;}',
      '#m-dex-special > summary::before{content:"▸ ";color:#94a3b8;}',
      '#m-dex-special[open] > summary::before{content:"▾ ";}',
      '#m-dex-special > summary:hover{color:#fde047;}',
      '.m-dex-sp-body{max-height:42vh;overflow-y:auto;padding:6px 12px 12px;}',
      '.m-dex-sp-item{margin-top:6px;border:1px solid #1e293b;border-radius:7px;background:#0f1a2e;overflow:hidden;}',
      '.m-dex-sp-item > summary.m-dex-sp-h{font-size:13px;font-weight:bold;color:#e2e8f0;padding:7px 10px;cursor:pointer;list-style:none;user-select:none;}',
      '.m-dex-sp-item > summary::-webkit-details-marker{display:none;}',
      '.m-dex-sp-item > summary.m-dex-sp-h::before{content:"▸ ";color:#64748b;}',
      '.m-dex-sp-item[open] > summary.m-dex-sp-h::before{content:"▾ ";}',
      '.m-dex-sp-item > summary.m-dex-sp-h:hover{color:#fde047;}',
      '.m-dex-sp-item.m-dex-sp-hit{border-color:#fcd34d;box-shadow:0 0 0 1px rgba(252,211,77,.35);}',
      '.m-dex-sp-item ul{margin:0;padding:0 12px 9px 28px;list-style:disc;}',
      '.m-dex-sp-item li{font-size:12px;color:#94a3b8;line-height:1.55;margin:1px 0;}',
      '.m-dex-sp-item b{color:#cbd5e1;}'
    ].join('\n');
    var s = document.createElement('style');
    s.id = 'm-dex-style';
    s.textContent = css;
    document.head.appendChild(s);
  }
})();

}catch(e){try{console.error("[pack] afk-dex.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-illufix.js */
/* ============================================================================
 * afk-illufix.js — 幻術士修補（玩家 2026-10-29 21:07；外掛開關 illufix，預設開）
 *
 *   疼痛的歡愉（你與幻術士傭兵都算）：
 *     ‧受到的傷害 −50%（走受傷倍率掛點，跟其他百分比減傷一起算，合計最多 75%）。
 *     ‧反彈：一般／席琳／瘋狂席琳＝反彈「沒被這 50% 減掉之前」的傷害 100%（＝實際受到的 2 倍）；
 *            席琳夢域鏡＝反彈「減傷之後實際受到」的傷害 100%。
 *     ‧不論模式，被反彈的怪物都掛上「蝕刻」印記（10 秒，下一次任何屬性傷害 ×1.5）。
 *     反彈量由核心補丁 69（window.__afkPainRf）交給這支決定；關掉開關＝原本的「受到多少反多少」、沒有減傷。
 *   立方：燃燒：
 *     ‧20 秒內每 2 秒（原本 4 秒）對全場各造成 5～50 火傷（5D10，吃魔法傷害與屬性加成，照原本的立方算法）。
 *     ‧每次傷害：被打的怪掛上「灼熱」印記（10 秒，下一次水屬性傷害 ×2）。
 *     ‧施放者每一次燃燒回復「打得最重的那一隻」傷害 2 倍的 HP、回復 1 MP（2026-11-02 起不再每隻怪各算一次）。
 *   粉碎能量：命中時打破目標的「魔法免疫」（夢域地獄小怪出生 10 秒、巨大骷髏「恐怖的面貌」選到魔法），之後全隊的魔法就打得進去（玩家 2026-10-30 03:05）。
 *   立方：和諧：每次觸發全隊回復的 MP 5 → 15（20 秒內每秒一次，整段約 300 MP）。傷害不變。
 *     （原本是獨立的外掛開關「職業技能微調」afk-classtweak.js；玩家 2026-10-30 01:20：兩個都是幻術士的，併成一個開關）
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'illufix', name: '幻術士修補（疼痛的歡愉、立方：燃燒、立方：和諧、粉碎能量）', group: '遊戲玩法',
    desc: '疼痛的歡愉：受到傷害 −50%、反彈 100%（夢域鏡反彈減傷後的傷害），並掛蝕刻印記；立方：燃燒：每 2 秒 5～50 火傷、掛灼熱印記，每次燃燒以打得最重的一隻傷害 2 倍補血、回 1 MP；立方：和諧：每次觸發全隊回 MP 5 → 15；粉碎能量：打破目標的魔法免疫' });
  if (T && !T.enabled('illufix')) return;
  if (typeof DB === 'undefined' || !DB.skills) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var tk = function () { return (typeof state !== 'undefined' && state) ? Number(state.ticks) || 0 : 0; };
  var dream = function () { var p = P(); return !!(p && p.sherineDream && p.sherineMad); };
  var markOn = function (m, key) { if (m && m.curHp > 0) m[key] = Math.max(Number(m[key]) || 0, tk() + 100); };

  // ── 疼痛的歡愉 ──
  var pain = function (ent) { return !!(ent && ent.buffs && ent.buffs.sk_illu_pain > 0); };
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent) { return pain(ent) ? 0.5 : 1; });
  W.__afkPainRf = function (ent, taken, mob) {
    markOn(mob, '_afkExpose');   // 蝕刻
    return dream() ? taken : taken * 2;
  };

  // ── 立方：和諧（原「職業技能微調」）──
  var harmony = DB.skills.sk_illu_cube_harmony;
  if (harmony && harmony.cube && harmony.cube.kind === 'dmgmp') harmony.cube.val = 15;
  W.__afkClassTweak = { harmonyMp: harmony && harmony.cube ? harmony.cube.val : null };   // 舊名稱留著，給還在讀它的地方

  // ── 粉碎能量：打破魔法免疫 ──
  var breakMagic = function (t, who) {
    var w = t && t._reflectWall, tk2 = (typeof state !== 'undefined' && state) ? state.ticks : 0;
    if (!w || !w.block || w.kind !== 'magic' || tk2 > (w.until || 0)) return false;
    t._reflectWall = null;
    try { if (typeof logCombat === 'function') logCombat('<span class="text-fuchsia-300 font-bold">【粉碎能量】</span>' + who + '粉碎了 ' + (t.n || '目標') + ' 的魔法免疫。', 'magic'); if (typeof renderMobs === 'function') renderMobs(); } catch (e) {}
    return true;
  };
  var curTarget = function () { try { return typeof getTarget === 'function' ? getTarget() : null; } catch (e) { return null; } };
  if (typeof W.castSkill === 'function') {
    var oCastC = W.castSkill;
    W.castSkill = function (skId) {
      if (skId !== 'sk_illu_crush') return oCastC.apply(this, arguments);
      var t = curTarget(), r = oCastC.apply(this, arguments);
      if (r) breakMagic(t, '你');
      return r;
    };
  }
  if (typeof W.allyCastCrush === 'function') {
    var oAllyC = W.allyCastCrush;
    W.allyCastCrush = function (ally, s) {
      var isCrush = s && (s === DB.skills.sk_illu_crush || s.n === '粉碎能量');
      var t = isCrush ? curTarget() : null, r = oAllyC.apply(this, arguments);
      if (isCrush && r) breakMagic(t, '協力·' + ((ally && ally._allyName) || '傭兵'));
      return r;
    };
  }
  W.__afkCrushBreak = breakMagic;
  try { var cr = DB.skills.sk_illu_crush; if (cr && cr.d && cr.d.indexOf('魔法免疫') < 0) cr.d += '命中時打破目標的魔法免疫。'; } catch (e) {}

  // ── 立方：燃燒 ──
  var sk = DB.skills.sk_illu_cube_burn, DICE = [5, 10];
  if (sk && sk.cube) { sk.cube.iv = 20; sk.cube.dice = DICE; }
  var pending = null;
  if (typeof W.summonElementDamage === 'function') {
    var oSed = W.summonElementDamage;
    W.summonElementDamage = function (dice, ele, target) { if (dice === DICE) pending = target; return oSed.apply(this, arguments); };
  }
  var burnBatch = new WeakMap();
  var afterBurn = function (actor, target, v) {
    markOn(target, '_afkScorch');   // 灼熱
    var p = P(); if (!actor || !(v > 0)) return;
    // 2026-11-02 16:41（玩家選甲）：同一次燃燒只算傷害最高的那一隻（回 2 倍），MP 也只回一次；不再隨怪物數量放大
    var t = (typeof state !== 'undefined' && state && state.ticks) || 0, b = burnBatch.get(actor);
    if (!b || b.t !== t) { b = { t: t, best: 0, mp: false }; burnBatch.set(actor, b); }
    var add = Math.max(0, v - b.best) * 2, mp = b.mp ? 0 : 1; b.best = Math.max(b.best, v); b.mp = true;
    if (!(add > 0) && !mp) return;
    if (actor === p) { p.hp = Math.min(p.mhp || p.hp, (p.hp || 0) + add); p.mp = Math.min(p.mmp || p.mp, (p.mp || 0) + mp); }
    else if (!actor._downed) { actor.curHp = Math.min(actor.mhp || actor.curHp, (actor.curHp || 0) + add); if (actor.mmp != null) actor.mp = Math.min(actor.mmp, (actor.mp || 0) + mp); }
  };
  var hooked = false;
  var hook = function () {
    var C = W.AFK_CARD_COMBAT; if (hooked || !C || typeof C.damage !== 'function') return; hooked = true;
    var o = C.damage;
    C.damage = function (actor, target, amount, opt) {
      var v = o.apply(this, arguments);
      try { if (pending && target === pending && opt && opt.kind === 'dot') { pending = null; afterBurn(actor, target, v); } } catch (e) {}
      return v;
    };
  };
  hook(); W.addEventListener('load', hook);

  // 小百科：立方：燃燒的說明跟著改
  W.__afkIlluFix = { pain: pain, painRf: W.__afkPainRf, burnDice: DICE, burnIv: 20, afterBurn: afterBurn, harmonyMp: W.__afkClassTweak.harmonyMp };
})();

}catch(e){try{console.error("[pack] afk-illufix.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
