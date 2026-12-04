/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-analytics.js, afk-skin.js, afk-sets.js, afk-polys.js, afk-polys-item.js, afk-maps-data.js, afk-maps.js, afk-hitstun.js, afk-ringany.js, afk-curves.js, afk-resist.js, afk-dreamcost.js, afk-healstat.js, afk-dpsdetail.js, afk-stun.js */
;try{/*@ afk-analytics.js */
/* ============================================================================
 * afk-analytics.js — 注入 Cloudflare Web Analytics 的 beacon,統計人數 / 開啟次數
 *
 *   用途:GitHub Pages 查不到實際流量(bytes),只能靠「pageview / 訪客數」回推用量,
 *   判斷會不會撞到 GitHub Pages 100GB/月 的軟上限。Cloudflare Web Analytics 免費、
 *   不用 cookie、隱私友善,就一段 beacon script;資料只看得到 pageview/訪客/來源/路徑/
 *   國家/Core Web Vitals,沒有自訂事件(免費版限制)。
 *
 *   只在「正式站台」注入,避免本機 dev / Playwright / file:// 開的 zip 版污染統計數字:
 *     - 非 https 一律略過(file:// / http 本機)。
 *     - 本機 / 區網主機名(localhost、127.0.0.1、*.local …)略過。
 *   → 換正式網域後仍會自動生效(只擋本機),不必改這支。
 *
 *   不掛任何遊戲 DOM,純注入一個 <script>。原作者怎麼改 index.html 都不影響它,
 *   也因此「不」列入 scripts/smoke-hooks.mjs(沒有 DOM 掛點可壞)。
 *
 * 掛接:在 index.html </body> 前加一行 <script src="afk-analytics.js"></script>
 * ========================================================================== */
(function () {
  'use strict';
  // ⚙️ 不做成開關(使用者要求)——本來就只在正式站台注入、只送 pageview、不用 cookie，自我判斷網域即可。

  // Cloudflare 後台 Web Analytics 給的 beacon token(Add a site → 程式碼裡的 data-cf-beacon token)。
  var CF_BEACON_TOKEN = 'c5fb974a7cd046c18bf7375a9d7b51e8';
  var CF_BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js';

  // 本機 / 非正式環境的主機名,這些不送 beacon(免得自己測試灌爆數字)。
  var DEV_HOSTS = ['localhost', '127.0.0.1', '0.0.0.0', '[::1]', '::1'];

  if (CF_BEACON_TOKEN.indexOf('__') === 0) {
    console.warn('[AFK-analytics] 尚未填入 Cloudflare beacon token,略過(不送統計)。');
    return;
  }
  if (location.protocol !== 'https:') {
    console.log('[AFK-analytics] 非 https(本機 / file://),略過統計注入,遊戲不受影響。');
    return;
  }
  var host = location.hostname;
  if (DEV_HOSTS.indexOf(host) !== -1 || /\.local$/.test(host)) {
    console.log('[AFK-analytics] 本機 / 區網主機(' + host + '),略過統計注入。');
    return;
  }

  var s = document.createElement('script');
  s.defer = true;
  s.src = CF_BEACON_SRC;
  s.setAttribute('data-cf-beacon', JSON.stringify({ token: CF_BEACON_TOKEN }));
  (document.head || document.documentElement).appendChild(s);
  console.log('[AFK-analytics] hooks OK — Cloudflare Web Analytics beacon 已注入。');
})();

}catch(e){try{console.error("[pack] afk-analytics.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-skin.js */
/* ============================================================================
 * afk-skin.js — 首頁外掛入口收納（純視覺、不動遊戲邏輯）
 *
 * 只動首頁 #creation-screen / #main-menu 的外觀,不碰存檔/遊戲函式:
 *   (「加掛版」雲朵徽章與公告跑馬燈已移除(使用者要求);ensureBadge/ensureMarquee 留檔備用但不呼叫)
 *   1. 外掛入口(掉落查詢/小百科/原作者資訊/設定)的擺放,分裝置:
 *      - 桌機:作者 v3.0.40 起首頁是固定 4:3 藝術舞台,右側 #main-menu 高度固定、不捲動 →
 *        入口塞不進去。故改把整塊入口搬到「左欄版本號正上方」的空白處(#afk-plugin-panel,
 *        絕對定位在 #login-art-stage 上、左緣與寬度對齊 #login-meta-layer),
 *        一層攤開、沒有「先點一顆按鈕再開 Modal」那層(與手機一致)。
 *      - 手機:首頁是可捲動單欄,入口自然往下排、不擠 → 入口直接以
 *        #main-menu 直接子元素依序排列,只套原版按鈕皮(使用者要求與原版同樣式)。
 *   3. 外掛入口按鈕套用原版首頁按鈕的皮(深藍漸層+金邊,抄 css/style.css 的
 *      #main-menu > button),讓外掛鈕與作者的按鈕風格一致。
 *
 * 作法:外掛元素是別支外掛(afk-dex/afk-wiki/afk-syncinfo/afk-storage)append 到 #main-menu 的,
 *   本檔載入順序排最後、並用 MutationObserver + 重試,等它們到齊再依序排好(idempotent)。
 * 掛接:在 </body> 前 <script src="afk-skin.js?v=..."></script>(排在其他 afk-* 之後)。
 * ========================================================================== */
(function () {
  'use strict';
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('skin')) return;   // 🎚️ 外掛開關:關掉就透明放行原版行為

  // 外掛入口的「顯示順序」(別支外掛都 append 到 #main-menu;本檔依此序重排,桌機再整塊搬進 #afk-plugin-panel)。
  //   原作者+正版最後同步(#afk-syncinfo)置頂,接掉落查詢/小百科,再巴哈/Line(#afk-syncinfo-links),最後設定。
  var FRAME_ORDER = ['#afk-syncinfo', '.m-dex-entry-row', '.m-wiki-entry-row', '#afk-syncinfo-links', '#afk-stg-wrap'];

  // 🚨 不可只看 body.m-mobile：那個 class 由 afk-mobile 掛，而 afk-mobile 可以被玩家關掉
  //    → 在手機上關掉「手機版面」就會被判成桌機，入口整塊被搬進桌機那塊絕對定位的 #afk-plugin-panel；
  //      那塊的座標是照桌機 4:3 舞台算的，手機幾何下會跑到奇怪的位置甚至看不到（同類問題回報過）。
  //    afk-mobile 在時以它為準（它另有 UA/實測判斷），不在時用同一組規則自己判。
  function isMobileNow() {
    if (document.body.classList.contains('m-mobile')) return true;
    try {
      if (window.__afkm && typeof window.__afkm.isMobile === 'boolean') return window.__afkm.isMobile;
      return (window.matchMedia && matchMedia('(pointer:coarse)').matches) || (window.innerWidth || 9999) <= 820;
    } catch (e) { return false; }
  }

  // ---- CSS ----------------------------------------------------------------
  var CSS = [
    /* 右上「加掛版」浮動副標 + 半透明裝飾底(圓角膠囊;之後可換雲形) */
    /* 浮在副標下方、置中、絕對定位(不佔版面、不把按鈕往下推);內層 afk-brand-inner 負責上下飄 */
    '#afk-brand-badge{position:absolute;left:50%;bottom:-34px;transform:translateX(-50%);z-index:6;pointer-events:none;}',
    '#afk-brand-badge .afk-brand-inner{position:relative;display:inline-block;padding:9px 26px 7px;animation:afkBrandFloat 3.2s ease-in-out infinite;}',
    '#afk-brand-badge .afk-brand-text{position:relative;z-index:1;font-size:15px;font-weight:800;letter-spacing:2px;color:#fde68a;text-shadow:0 1px 2px rgba(0,0,0,.75),0 0 6px rgba(0,0,0,.4);white-space:nowrap;}',
    /* ☁️ 雲朵底:body(膠囊)+ 兩團 puff(圓),全用「同色不透明」疊出輪廓→無接縫,再對整層 opacity 半透明 */
    '#afk-brand-badge .afk-cloud{position:absolute;left:0;right:0;top:30%;bottom:10%;opacity:.5;filter:drop-shadow(0 2px 5px rgba(0,0,0,.4));}',
    '#afk-brand-badge .afk-cloud,#afk-brand-badge .afk-cloud::before,#afk-brand-badge .afk-cloud::after{background:#e6ecf7;border-radius:999px;}',
    '#afk-brand-badge .afk-cloud::before{content:"";position:absolute;width:38%;height:155%;left:11%;top:-82%;border-radius:50%;}',
    '#afk-brand-badge .afk-cloud::after{content:"";position:absolute;width:50%;height:180%;right:7%;top:-100%;border-radius:50%;}',
    '@keyframes afkBrandFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}',
    /* 桌機:作者藝術舞台的標題層(#login-title-layer,text-center)是獨立圖層,原本 absolute
       bottom:-34px 會讓雲朵懸空、脫離標題看起來很怪 → 改成正常流、置中排在副標下方,像標題的一部分。
       (手機維持 absolute;現況良好、勿動) */
    'body:not(.m-mobile) #afk-brand-badge{position:static;left:auto;bottom:auto;transform:none;display:block;margin:6px auto 0;text-align:center;}',
    /* 手機(body.m-mobile;此版用 viewport=1180 縮放,純寬度 media query 失效,故靠 m-mobile class)：字略縮一點 */
    'body.m-mobile #afk-brand-badge .afk-brand-text{font-size:13px;letter-spacing:1px;}',

    /* 外掛入口按鈕套原版皮:作者新登入頁的按鈕樣式只吃 #main-menu 的「直接子」button
       (css/style.css 的 #main-menu > button),我們的按鈕包在 row/外框裡吃不到 → 在這裡抄同一組
       宣告套上(深藍漸層+金邊)。⚠ 作者若改 css/style.css 該段風格,這裡要跟著換。 */
    '#main-menu .m-dex-entry-row > button,#main-menu .m-wiki-entry-row > button,#main-menu #afk-stg-gear,',
    '#afk-plugin-panel .m-dex-entry-row > button,#afk-plugin-panel .m-wiki-entry-row > button,#afk-plugin-panel #afk-stg-gear{',
      'border-color:#b68a39;background:linear-gradient(180deg,rgba(35,55,83,.94),rgba(10,22,42,.96));',
      'color:#f8e7bb;text-shadow:0 1px 2px #000;box-shadow:inset 0 0 9px rgba(116,165,219,.35),0 2px 5px #000;}',
    '#main-menu .m-dex-entry-row > button:hover,#main-menu .m-wiki-entry-row > button:hover,#main-menu #afk-stg-gear:hover,',
    '#afk-plugin-panel .m-dex-entry-row > button:hover,#afk-plugin-panel .m-wiki-entry-row > button:hover,#afk-plugin-panel #afk-stg-gear:hover{filter:brightness(1.18);}',
    /* 主入口鈕的字級/內距也對齊原版(↗ 鈕與 ⚙ 鈕維持各自尺寸,只換皮) */
    '#main-menu .m-dex-entry-main,#main-menu .m-wiki-entry-main{',
      'padding:clamp(5px,.72vw,11px) 4px;font-size:clamp(9px,1.03vw,16px);line-height:1.1;}',
    /* 手機:afk-mobile 把原版按鈕釘在 16px/14px 12px(vw 字級在縮放 viewport 下失準),主入口鈕跟進 */
    'body.m-mobile #main-menu .m-dex-entry-main,body.m-mobile #main-menu .m-wiki-entry-main{',
      'font-size:16px;padding:14px 12px;}',
    /* ↗ 鈕去掉自身上下內距(原 py-4 會把整列撐得比原版按鈕高);列高由主鈕決定,↗ 靠 stretch 等高 */
    '#main-menu .m-dex-entry-newtab,#main-menu .m-wiki-entry-newtab{padding-top:0;padding-bottom:0;}',
    /* 11-22 Ping：手機首頁「怪物／掉落查詢」跟「小百科」兩列寬度不一（一個 18rem 置中、一個滿版）→ 兩列一樣寬、↗ 一樣大 */
    'body.m-mobile #main-menu .m-dex-entry-row,body.m-mobile #main-menu .m-wiki-entry-row{display:flex !important;gap:8px;align-items:stretch;width:100% !important;max-width:none !important;margin:0 auto 12px !important;}',
    'body.m-mobile #main-menu .m-dex-entry-main,body.m-mobile #main-menu .m-wiki-entry-main{flex:1 1 auto !important;width:auto !important;max-width:none !important;margin:0 !important;}',
    'body.m-mobile #main-menu .m-dex-entry-newtab,body.m-mobile #main-menu .m-wiki-entry-newtab{flex:0 0 64px !important;width:64px !important;max-width:none !important;margin:0 !important;font-size:20px;}',

    /* 🔌 桌機:整塊外掛入口放在左欄「版本號正上方」的空白處(標題與 #login-meta-layer 之間)。
       左緣/寬度對齊版本號那層;bottom 貼在版本號上方一點、內容 justify-content:flex-end 由下往上長
       → 入口幾條都貼齊版本號、不會因為多一條就整塊往下擠到版號。
       字級用 min(1.25vh,.94vw)=「舞台高度的 1.25%」(舞台是 4:3、高=min(100vh,75vw)):
       整塊隨舞台等比縮放,小視窗才不會漲上去壓到標題。⚠ 上限別調太高——一調高,在小視窗
       (整塊還沒縮到上限以下)就會頂到標題;smoke 第一輪有驗「不壓到標題/版號」。 */
    '#afk-plugin-panel{position:absolute;z-index:5;left:5.8%;width:25.4%;top:21.8%;bottom:59.8%;',
      'display:flex;flex-direction:column;align-items:center;justify-content:flex-end;',
      'gap:.3em;font-size:clamp(8px,min(1.25vh,.94vw),16px);}',
    /* 選角/創角時作者會把 #main-menu 加 .hidden,入口要跟著收起來。
       靠 DOM 順序:panel 一定 append 在 #main-menu 之後(見 ensurePanel),故用一般兄弟選擇器。 */
    '#main-menu.hidden ~ #afk-plugin-panel{display:none;}',
    /* 入口列的排版:afk-dex/afk-wiki 那兩份是 `#main-menu …` scoped(手機用),搬出 #main-menu 就吃不到
       → 這裡為 panel 補一份等效的(順便縮成適合左欄空白處的尺寸)。⚠ 那兩支改了入口結構,這裡要跟著改。 */
    '#afk-plugin-panel .m-dex-entry-row,#afk-plugin-panel .m-wiki-entry-row{display:flex;gap:.45em;align-items:stretch;justify-content:center;width:100%;}',
    '#afk-plugin-panel .m-dex-entry-row > button,#afk-plugin-panel .m-wiki-entry-row > button{width:auto !important;max-width:none !important;}',
    '#afk-plugin-panel .m-dex-entry-main,#afk-plugin-panel .m-wiki-entry-main{flex:1 1 auto;padding:.36em .3em;font-size:.95em;line-height:1.12;}',
    '#afk-plugin-panel .m-dex-entry-newtab,#afk-plugin-panel .m-wiki-entry-newtab{flex:0 0 auto;padding:0 .7em;font-size:1.05em;line-height:1;}',
    '#afk-plugin-panel #afk-syncinfo,#afk-plugin-panel #afk-syncinfo-links{font-size:.86em;line-height:1.42;}',
    '#afk-plugin-panel #afk-stg-wrap{margin-top:0;}',
    '#afk-plugin-panel #afk-stg-gear{font-size:.86em;padding:.24em 1em;border-radius:.55em;}',
    /* ⚙ 其他功能的選單原本往「上」彈(它在手機是排在最底下的)。搬到左欄後上方只剩到標題那點距離,
       選單一長就會被 #login-art-stage 的 overflow:hidden 從頂端切掉、玩家滑不到 → 這裡改成往下彈,
       並用 min(vh,vw)(=舞台高度的百分比)封頂 + 自己捲,視窗再小也不會有項目掉在舞台外。 */
    '#afk-plugin-panel #afk-stg-menu{top:100%;bottom:auto;margin:.6em 0 0;max-height:min(56vh,42vw);overflow-y:auto;box-shadow:0 8px 30px rgba(0,0,0,.55);}',

    /* 📢 公告跑馬燈:放在 #main-menu 第一個子層(首頁按鈕上方);紅底捲動,游標移上去暫停。
       (v3.0.40 作者登入頁改成藝術舞台後,標題不再是 #creation-screen 直接子層,改錨定 #main-menu。) */
    /* flex:0 0 auto + min-height:#main-menu 是 flex column 且自身 overflow:hidden
       →min-height:auto 退化成 0→會被 flex-shrink 壓扁、把文字上下裁掉(使用者回報「高度被裁」)。鎖死不縮、給足高度。 */
    '#afk-marquee{position:relative;flex:0 0 auto;width:100%;max-width:34rem;min-height:30px;margin:0 auto;overflow:hidden;border-radius:8px;border:1px solid rgba(230,110,110,.5);background:linear-gradient(180deg,rgba(96,16,16,.82),rgba(58,8,8,.82));padding:6px 0;box-shadow:inset 0 0 14px rgba(0,0,0,.35);}',
    /* 框窄(對齊按鈕欄寬)、文字長 → 捲動文字在兩端被硬切在字中間,看起來像「被切掉」。
       對整個框(靜止的可視窗)加水平淡出遮罩:文字/紅底/邊框在兩端柔化淡出,不再是突兀的硬切直角。
       (遮罩要放在靜止的 #afk-marquee;放在會位移的 track 上淡出會跟著文字跑,固定不住框兩端。) */
    '#afk-marquee{-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 26px,#000 calc(100% - 26px),transparent 100%);mask-image:linear-gradient(90deg,transparent 0,#000 26px,#000 calc(100% - 26px),transparent 100%);}',
    /* 無縫捲動:track 放兩份相同文字,translateX 只移 -50%(=一份寬)→ 看起來連續、且第一份一開始就在可視區
       (動畫沒跑/還沒開始也看得到字,不會像「padding-left:100%」那樣有一段空白期 → 修「字沒出現」)。 */
    '#afk-marquee .afk-mq-track{display:flex;width:max-content;animation:afkMq 26s linear infinite;}',
    '#afk-marquee .afk-mq-seg{flex:0 0 auto;white-space:nowrap;padding:0 1.8rem;font-size:13px;font-weight:700;letter-spacing:1px;color:#fff2f2;text-shadow:0 1px 2px #000,0 0 4px rgba(0,0,0,.8);}',
    '#afk-marquee:hover .afk-mq-track{animation-play-state:paused;}',
    '@keyframes afkMq{from{transform:translateX(0)}to{transform:translateX(-50%)}}',
    'body.m-mobile #afk-marquee{max-width:94%;}',
    'body.m-mobile #afk-marquee .afk-mq-seg{font-size:12px;letter-spacing:.5px;padding:0 1.3rem;}',
    ''
  ].join('');

  // 📢 公告跑馬燈文字
  var MARQUEE_TEXT = '伺服器永久開放，但不再跟進原作者版本';

  function injectCss() {
    if (document.getElementById('afk-skin-css')) return;
    var s = document.createElement('style'); s.id = 'afk-skin-css'; s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  // ---- 右上副標 -----------------------------------------------------------
  function ensureBadge() {
    var cs = document.getElementById('creation-screen'); if (!cs) return;
    if (document.querySelector('#login-version[data-giran-release]') || document.getElementById('afk-brand-badge')) return;
    // 錨定在「標題區(h1+副標 的容器)」的右下角=使用者示意圖框的位置(副標右側、標題下方、分隔線上方)。
    var h1 = cs.querySelector('h1');
    var header = h1 ? h1.parentElement : cs;
    header.style.position = 'relative';   // 讓 badge 以這塊為定位基準(桌機/手機一致)
    var b = document.createElement('div'); b.id = 'afk-brand-badge';
    b.innerHTML = '<span class="afk-brand-inner"><span class="afk-cloud"></span><span class="afk-brand-text">加掛版</span></span>';
    header.appendChild(b);
  }

  // ---- 公告跑馬燈(首頁按鈕上方) ------------------------------------------
  //   v3.0.40 作者登入頁改成藝術舞台(標題被包進 #login-art-stage>#login-title-layer),
  //   舊錨點「h1 父層是 #creation-screen 直接子層」不再成立、跑馬燈整個不插入(玩家回報消失)。
  //   改插在 #main-menu 第一個子層:視覺位置同樣在標題之下、按鈕之上,且不依賴作者標題結構。
  function ensureMarquee() {
    if (document.getElementById('afk-marquee')) return;
    var menu = document.getElementById('main-menu'); if (!menu) return;
    var mq = document.createElement('div'); mq.id = 'afk-marquee';
    var track = document.createElement('div'); track.className = 'afk-mq-track';
    for (var i = 0; i < 2; i++) {   // 兩份文字→無縫捲動;第一份開場即在可視區
      var seg = document.createElement('span'); seg.className = 'afk-mq-seg';
      if (i === 1) seg.setAttribute('aria-hidden', 'true');
      seg.textContent = MARQUEE_TEXT;
      track.appendChild(seg);
    }
    mq.appendChild(track);
    menu.insertBefore(mq, menu.firstChild);
  }

  // ---- 共用:把入口依 FRAME_ORDER 排進 host --------------------------------
  //   已經排好就完全不動 → appendChild 不空轉,MutationObserver 不迴圈。
  var _busy = false;
  function entries() {
    var els = [];
    FRAME_ORDER.forEach(function (s) { var el = document.querySelector(s); if (el) els.push(el); });
    return els;
  }
  function orderInto(host, els) {
    var ok = true;
    for (var i = 0; i < els.length; i++) {
      if (els[i].parentElement !== host) { ok = false; break; }
      if (i && !(els[i - 1].compareDocumentPosition(els[i]) & Node.DOCUMENT_POSITION_FOLLOWING)) { ok = false; break; }
    }
    if (!ok) els.forEach(function (el) { host.appendChild(el); });
  }

  // ---- 手機:入口直接排在 #main-menu(與原版按鈕同樣式)---------------------
  function ensureInline(menu) {
    var els = entries();
    if (els.length) orderInto(menu, els);
  }

  // ---- 桌機:入口整塊排在左欄版本號上方(#afk-plugin-panel)-----------------
  function ensurePanel(menu) {
    var stage = document.getElementById('login-art-stage');
    if (!stage) { ensureInline(menu); return; }   // 上游換版面 → 退回排在選單裡,入口至少不消失
    var els = entries();
    if (!els.length) return;   // 外掛元素都還沒 append 進來
    var panel = document.getElementById('afk-plugin-panel');
    if (!panel) {
      panel = document.createElement('div');
      panel.id = 'afk-plugin-panel';
      stage.appendChild(panel);   // 一定排在 #main-menu 之後 → CSS 的 `#main-menu.hidden ~ #afk-plugin-panel` 才成立
    }
    orderInto(panel, els);
  }

  // 切回手機:入口還原成 #main-menu 直接子、拆掉 panel
  function teardownPanel(menu) {
    var panel = document.getElementById('afk-plugin-panel');
    if (!panel) return;
    while (panel.firstChild) menu.appendChild(panel.firstChild);
    panel.remove();
  }

  function apply() {
    if (_busy) return; _busy = true;
    try {
      injectCss();   // 🚫 「加掛版」雲朵徽章與公告跑馬燈已移除(使用者要求)——只留外掛入口擺放
      var menu = document.getElementById('main-menu');
      if (menu) {
        if (isMobileNow()) { teardownPanel(menu); ensureInline(menu); }
        else ensurePanel(menu);
      }
    } catch (e) { /* 視覺外掛,出錯不影響遊戲 */ }
    _busy = false;
  }

  // ---- 啟動:套用 + 觀察(其他外掛 append 是非同步的)----------------------
  function start() {
    apply();
    var menu = document.getElementById('main-menu');
    if (menu && window.MutationObserver) {
      var obs = new MutationObserver(function () { apply(); });
      obs.observe(menu, { childList: true });
    }
    // 後援:外掛可能延遲 append,前幾秒多試幾次
    var n = 0, iv = setInterval(function () { apply(); if (++n > 20) clearInterval(iv); }, 300);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  console.log('[AFK-skin] hooks OK');
})();

}catch(e){try{console.error("[pack] afk-skin.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-sets.js */
/* ==========================================================================
 * afk-sets.js — 套裝補齊（資料來源：天堂透視鏡 www.ttmi.me 套裝頁＋各部件頁，玩家 2026-10-22 指定）
 *
 * 新增套裝（部件數值、套裝效果、取得方式照透視鏡；中文名轉繁體）：
 *   反王套裝（王族）    反王頭盔／盔甲／手套／長靴     → 防禦-7、力量+1、敏捷+1、近距離攻擊+2、MP 回復+6、變身反王肯恩（80 級速度）
 *   賽尼斯套裝（法師）  賽尼斯頭箍／斗篷／手套／長靴   → 智力+2、MP+100、MP 回復+18、變身賽尼斯（移動特化）
 *     取得：新首領「反王肯恩」Lv75、「賽尼斯(首領)」Lv72（傲慢之塔 41~60 樓）；兩隻互掉對方的部分部件（照透視鏡）
 *   火焰之影套裝（8 件）襯衫／頭盔／盔甲／斗篷／長靴／手套／戒指／項鍊 → 全屬性+1、HP+100、MP+100、HP/MP 回復+15、防禦-8
 *     取得：炎魔謁見所的炎魔鐵匠製作（靈魂石碎片＋火焰之影素材＋混沌／死亡裝備，配方照透視鏡）；
 *           火焰之影素材由象牙塔 4~8 樓的怪物掉落
 *   泡水套裝（頭具／帽子／頭巾三種，共用斗篷／盔甲／手套／靴子）
 *     頭具：防禦-10、HP+100、火屬性抗性+10　帽子：敏捷+1、遠距離攻擊+1、遠距離命中+2　頭巾：MR+5、MP+50、魔法傷害+1
 *     取得：原作是釣魚／河豚；本作沒有釣魚，改由海音、伊娃王國、海賊島的水邊怪物掉落
 *   暴走的變異套裝（5 件）→ 防禦-12、HP+50、MP+30、力量／敏捷／智力+2、四屬性抗性+30（部件本身也有能力）
 *     取得：新首領「變異實驗體」Lv89（黑魔法研究室，對應原作魔族實驗室 2 樓）
 *   屍魂套裝（5 件）→ 防禦-20、HP+150、MP+70、MR+25、傷害減免+15、全屬性+1
 *     取得：原作是屍魂塔分解；本作改由不死系首領掉落
 *   營養滿分套裝（活動）金戒指／金腰帶／金項鍊 → 防禦-3、體質／精神／魅力+1、MR+10、HP+20、MP+10、HP 回復+5、MP 回復+3
 *   懷念的骷髏／侏儒／歐西斯套裝（活動）：部件數值同原版；套裝效果 MP 回復+4／HP 回復+6／防禦-5；在原版的掉落處以 1/5 機率掉
 *   飾品套裝（活動）：慈愛、奇蹟、希望、幸運、熱情、真實、11 週年白／黑／紅、修練者（效果照透視鏡）
 *   活動類（營養滿分、飾品套裝）：所有首領 0.05% 掉落其中一件
 * 未做：妖精套裝（透視鏡沒列部件）、修好的飾品（只有水中呼吸，本作用不到）
 * 需要核心補丁 34（套裝變身掛點）；圖示由 scripts/gen-set-icons.py 用既有圖示改色產生
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('sets')) return;
  if (typeof DB === 'undefined' || !DB.items || typeof MOB_DROPS === 'undefined') { console.warn('[AFK-sets] 找不到資料庫，略過'); return; }

  // ── 部件 ──
  var I = {};   // id → 定義
  var add = function (id, o) { o.gachaWeight = 0; if (o.safe == null) o.safe = 4; if (!o.req) o.req = 'all'; I[id] = o; if (!DB.items[id]) DB.items[id] = o; return id; };
  var arm = function (slot) { return { type: 'arm', slot: slot }; };
  var mk = function (id, n, slot, ac, extra, set, d) {
    var isAcc = slot === 'ring' || slot === 'amulet' || slot === 'belt' || slot === 'ear';
    var o = Object.assign({ n: n, type: isAcc ? 'acc' : 'arm', slot: slot, ac: ac, p: 20000 }, extra || {});
    o.set = set; o.d = (d ? d + '　' : '') + '【' + SETNAME[set] + '】';
    return add(id, o);
  };
  var SETNAME = {
    kenrauhel: '反王套裝', cerenis: '賽尼斯套裝', yahee: '火焰之影套裝', wet: '泡水套裝', mutation: '暴走的變異套裝', sihon: '屍魂套裝',
    vigor: '營養滿分套裝', old_bone: '懷念的骷髏套裝', old_gnome: '懷念的侏儒套裝', old_oasis: '懷念的歐西斯套裝',
    love: '慈愛飾品', miracle: '奇蹟飾品', hope: '希望飾品', luck: '幸運飾品', passion: '熱情飾品', truth: '真實飾品',
    w11: '11週年白色飾品', b11: '11週年黑色飾品', r11: '11週年紅色飾品', trainee: '修練者套裝'
  };
  // 反王（王族）
  mk('afk_set_kr_helm', '反王頭盔', 'helm', 3, { req: 'royal', p: 60000, legend: true }, 'kenrauhel', '反王肯恩的頭盔。');
  mk('afk_set_kr_armor', '反王盔甲', 'armor', 8, { req: 'royal', p: 150000, legend: true }, 'kenrauhel', '反王肯恩的盔甲。');
  mk('afk_set_kr_gloves', '反王手套', 'gloves', 2, { req: 'royal', p: 40000, legend: true }, 'kenrauhel', '反王肯恩的手套。');
  mk('afk_set_kr_boots', '反王長靴', 'boots', 3, { req: 'royal', p: 50000, legend: true }, 'kenrauhel', '反王肯恩的長靴。');
  // 賽尼斯（法師）
  mk('afk_set_ce_circlet', '賽尼斯頭箍', 'helm', 3, { req: 'mage', p: 60000, legend: true }, 'cerenis', '魔女賽尼斯的頭箍。');
  mk('afk_set_ce_robe', '賽尼斯斗篷', 'armor', 5, { req: 'mage', p: 120000, legend: true }, 'cerenis', '魔女賽尼斯的長袍。');
  mk('afk_set_ce_gloves', '賽尼斯手套', 'gloves', 1, { req: 'mage', p: 40000, legend: true }, 'cerenis', '魔女賽尼斯的手套。');
  mk('afk_set_ce_boots', '賽尼斯長靴', 'boots', 2, { req: 'mage', p: 50000, legend: true }, 'cerenis', '魔女賽尼斯的長靴。');
  // 火焰之影（製作）
  var YH = { safe: 0, p: 100000, legend: true, noTrade: true };
  mk('afk_set_yh_shirt', '火焰之影襯衫', 'tshirt', 0, YH, 'yahee', '炎魔鐵匠以火焰之影的遺骸鍛造。');
  mk('afk_set_yh_helm', '火焰之影頭盔', 'helm', 0, YH, 'yahee', '炎魔鐵匠以火焰之影的遺骸鍛造。');
  mk('afk_set_yh_armor', '火焰之影盔甲', 'armor', 0, YH, 'yahee', '炎魔鐵匠以火焰之影的遺骸鍛造。');
  mk('afk_set_yh_cloak', '火焰之影斗篷', 'cloak', 0, YH, 'yahee', '炎魔鐵匠以火焰之影的遺骸鍛造。');
  mk('afk_set_yh_boots', '火焰之影長靴', 'boots', 0, YH, 'yahee', '炎魔鐵匠以火焰之影的遺骸鍛造。');
  mk('afk_set_yh_gloves', '火焰之影手套', 'gloves', 0, YH, 'yahee', '炎魔鐵匠以火焰之影的遺骸鍛造。');
  mk('afk_set_yh_ring', '火焰之影戒指', 'ring', 0, YH, 'yahee', '炎魔鐵匠以火焰之影的遺骸鍛造。');
  mk('afk_set_yh_amulet', '火焰之影項鍊', 'amulet', 0, YH, 'yahee', '炎魔鐵匠以火焰之影的遺骸鍛造。');
  // 火焰之影素材
  var MAT = function (id, n) { add(id, { n: n, type: 'etc', p: 100, c: 'text-orange-300', noUse: true, safe: 0, d: '火焰之影的遺骸。炎魔鐵匠的製作材料。' }); };
  MAT('afk_mat_yh_head', '火焰之影首級'); MAT('afk_mat_yh_rib', '火焰之影肋骨'); MAT('afk_mat_yh_spine', '火焰之影脊椎');
  MAT('afk_mat_yh_wing', '火焰之影骨翼'); MAT('afk_mat_yh_nail', '火焰之影指甲'); MAT('afk_mat_yh_tail', '火焰之影尾巴');
  // 泡水
  mk('afk_set_wet_headgear', '泡水的頭具', 'helm', 2, { p: 8000 }, 'wet', '泡過水的頭具。搭配泡水的斗篷、盔甲、手套、靴子。');
  mk('afk_set_wet_hat', '泡水的帽子', 'helm', 1, { p: 8000 }, 'wet', '泡過水的帽子。搭配泡水的斗篷、盔甲、手套、靴子。');
  mk('afk_set_wet_hood', '泡水的頭巾', 'helm', 1, { p: 8000 }, 'wet', '泡過水的頭巾。搭配泡水的斗篷、盔甲、手套、靴子。');
  mk('afk_set_wet_cloak', '泡水的斗篷', 'cloak', 2, { p: 8000 }, 'wet');
  mk('afk_set_wet_armor', '泡水的盔甲', 'armor', 4, { p: 12000 }, 'wet');
  mk('afk_set_wet_gloves', '泡水的手套', 'gloves', 1, { p: 6000 }, 'wet');
  mk('afk_set_wet_boots', '泡水的靴子', 'boots', 2, { p: 6000 }, 'wet');
  // 暴走的變異（部件本身也有能力）
  mk('afk_set_mu_cloak', '暴走的變異披風', 'cloak', 3, { mhp: 40, mmp: 20, mr: 2, p: 90000, legend: true }, 'mutation', '變異實驗體身上剝下的披風。');
  mk('afk_set_mu_helm', '暴走的變異頭盔', 'helm', 4, { mmp: 25, mpR: 2, mr: 3, p: 90000, legend: true }, 'mutation', '變異實驗體身上剝下的頭盔。');
  mk('afk_set_mu_gloves', '暴走的變異手套', 'gloves', 2, { str: 1, dr: 1, p: 90000, legend: true }, 'mutation', '變異實驗體身上剝下的手套。');
  mk('afk_set_mu_armor', '暴走的變異盔甲', 'armor', 7, { hpR: 10, mpR: 10, p: 150000, legend: true }, 'mutation', '變異實驗體身上剝下的盔甲。');
  mk('afk_set_mu_boots', '暴走的變異長靴', 'boots', 3, { hpR: 3, mr: 1, p: 90000, legend: true }, 'mutation', '變異實驗體身上剝下的長靴。');
  // 屍魂
  mk('afk_set_sh_helm', '屍魂頭盔', 'helm', 5, { p: 120000, legend: true }, 'sihon', '屍魂塔深處的遺物。');
  mk('afk_set_sh_gloves', '屍魂手套', 'gloves', 3, { p: 120000, legend: true }, 'sihon', '屍魂塔深處的遺物。');
  mk('afk_set_sh_boots', '屍魂靴子', 'boots', 3, { p: 120000, legend: true }, 'sihon', '屍魂塔深處的遺物。');
  mk('afk_set_sh_armor', '屍魂盔甲', 'armor', 8, { p: 200000, legend: true }, 'sihon', '屍魂塔深處的遺物。');
  mk('afk_set_sh_cloak', '屍魂披風', 'cloak', 1, { p: 120000, legend: true }, 'sihon', '屍魂塔深處的遺物。');
  // 營養滿分（活動）
  mk('afk_set_vg_ring', '營養滿分金戒指', 'ring', 0, { safe: 0, p: 5000 }, 'vigor', '活動「營養滿分，天堂出奇蛋」的獎品。');
  mk('afk_set_vg_belt', '營養滿分金腰帶', 'belt', 0, { safe: 0, p: 5000 }, 'vigor', '活動「營養滿分，天堂出奇蛋」的獎品。');
  mk('afk_set_vg_amulet', '營養滿分金項鍊', 'amulet', 0, { safe: 0, p: 5000 }, 'vigor', '活動「營養滿分，天堂出奇蛋」的獎品。');
  // 懷念的（活動）：數值抄原版
  var OLD = [['hlm_bone', 'afk_set_old_bone_helm', '懷念的骷髏頭盔', 'old_bone'], ['amr_bone', 'afk_set_old_bone_armor', '懷念的骷髏盔甲', 'old_bone'], ['shd_bone', 'afk_set_old_bone_shield', '懷念的骷髏盾牌', 'old_bone'],
             ['hlm_gnome', 'afk_set_old_gnome_helm', '懷念的侏儒鐵盔', 'old_gnome'], ['arm_86', 'afk_set_old_gnome_cloak', '懷念的侏儒斗篷', 'old_gnome'], ['shd_gnome', 'afk_set_old_gnome_shield', '懷念的侏儒圓盾', 'old_gnome'],
             ['hlm_oasis', 'afk_set_old_oasis_helm', '懷念的歐西斯頭盔', 'old_oasis'], ['amr_oasis', 'afk_set_old_oasis_armor', '懷念的歐西斯環甲', 'old_oasis'], ['clk_oasis', 'afk_set_old_oasis_cloak', '懷念的歐西斯斗篷', 'old_oasis'], ['arm_104', 'afk_set_old_oasis_shield', '懷念的阿克海盾牌', 'old_oasis']];
  OLD.forEach(function (r) {
    var src = DB.items[r[0]]; if (!src) return;
    var o = Object.assign({}, src); delete o.set; delete o.img; o.n = r[2]; o.p = Math.max(1000, (src.p || 0) * 2);
    o.d = '活動紀念品，和原版一樣耐用。　【' + SETNAME[r[3]] + '】'; o.set = r[3]; add(r[1], o);
  });
  // 飾品套裝（活動）
  var ACC = [['love', [['afk_acc_love_amulet', '慈愛項鍊', 'amulet'], ['afk_acc_love_ring', '勇氣戒指', 'ring']]],
             ['miracle', [['afk_acc_miracle_amulet', '奇蹟項鍊', 'amulet'], ['afk_acc_miracle_ring', '奇蹟戒指', 'ring']]],
             ['hope', [['afk_acc_hope_amulet', '希望項鍊', 'amulet'], ['afk_acc_hope_ring', '幸運戒指', 'ring']]],
             ['luck', [['afk_acc_luck_amulet', '幸運項鍊', 'amulet'], ['afk_acc_luck_ring', '希望戒指', 'ring']]],
             ['passion', [['afk_acc_passion_amulet', '熱情項鍊', 'amulet'], ['afk_acc_passion_ring', '熱情戒指', 'ring']]],
             ['truth', [['afk_acc_truth_amulet', '真實項鍊', 'amulet'], ['afk_acc_truth_ring', '真實戒指', 'ring']]],
             ['w11', [['afk_acc_w11_amulet', '11週年白色項鍊', 'amulet']]], ['b11', [['afk_acc_b11_amulet', '11週年黑色項鍊', 'amulet']]], ['r11', [['afk_acc_r11_amulet', '11週年紅色項鍊', 'amulet']]],
             ['trainee', [['afk_acc_tr_amulet', '修練者的項鍊', 'amulet'], ['afk_acc_tr_ring', '修練者的戒指', 'ring'], ['afk_acc_tr_belt', '修練者的腰帶', 'belt']]]];
  ACC.forEach(function (g) { g[1].forEach(function (r) { mk(r[0], r[1], r[2], 0, { safe: 0, p: 3000 }, g[0], '活動紀念飾品。'); }); });
  mk('afk_acc_11_earring', '11週年紀念耳環', 'ear', 0, { safe: 0, p: 3000 }, 'w11', '活動紀念飾品，可搭配 11 週年白／黑／紅色項鍊。');
  // 圖示：沒有專屬圖的飾品用同類既有圖
  var ICON_FALLBACK = { amulet: 'assets/icons/accessories/守護項鍊.png', ring: 'assets/icons/accessories/力量戒指.png', belt: 'assets/icons/accessories/守護皮帶.png', ear: 'assets/icons/accessories/守護項鍊.png' };
  ['love', 'miracle', 'hope', 'luck', 'passion', 'truth', 'w11', 'b11', 'r11', 'trainee'].forEach(function (s) { Object.keys(I).forEach(function (id) { var d = I[id]; if (d.set === s && !d.img) d.img = ICON_FALLBACK[d.slot]; }); });

  // DB.sets（介面用的反向標記）
  var nextSet = Object.keys(DB.sets || {}).length;
  Object.keys(SETNAME).forEach(function (s) {
    var items = Object.keys(I).filter(function (id) { return I[id].set === s; });
    if (s === 'b11' || s === 'r11') items = items.concat(['afk_acc_11_earring']);   // 紀念耳環三色共用（只影響套裝清單顯示）
    if (items.length) DB.sets['set_afk_' + s] = { n: SETNAME[s], items: items };
  });

  // ── 套裝計件與效果 ──
  var count = function (p) {
    var c = {}, seen = {};
    try { for (var k in p.eq) { var e = p.eq[k]; if (!e || k === 'wpn' || k === 'offwpn') continue; if (seen[e.id]) continue; seen[e.id] = 1; var d = DB.items[e.id]; if (d && d.set && I[e.id]) c[d.set] = (c[d.set] || 0) + 1; } } catch (e) {}
    if (window.AFK_RELIC_GM) window.AFK_RELIC_GM.pluginSets(p,c,seen);
    var has = function (id) { return !!seen[id]; };
    var wet4 = has('afk_set_wet_cloak') && has('afk_set_wet_armor') && has('afk_set_wet_gloves') && has('afk_set_wet_boots');
    return {
      c: c, has: has,
      kr: (c.kenrauhel || 0) >= 4, ce: (c.cerenis || 0) >= 4, yh: (c.yahee || 0) >= 8, mu: (c.mutation || 0) >= 5, sh: (c.sihon || 0) >= 5, vg: (c.vigor || 0) >= 3,
      wetHead: wet4 && has('afk_set_wet_headgear'), wetHat: wet4 && has('afk_set_wet_hat'), wetHood: wet4 && has('afk_set_wet_hood'),
      oldBone: (c.old_bone || 0) >= 3, oldGnome: (c.old_gnome || 0) >= 3, oldOasis: (c.old_oasis || 0) >= 4,
      love: (c.love || 0) >= 2, miracle: (c.miracle || 0) >= 2, hope: (c.hope || 0) >= 2, luck: (c.luck || 0) >= 2, passion: (c.passion || 0) >= 2, truth: (c.truth || 0) >= 2,
      w11: has('afk_acc_w11_amulet') && has('afk_acc_11_earring'), b11: has('afk_acc_b11_amulet') && has('afk_acc_11_earring'), r11: has('afk_acc_r11_amulet') && has('afk_acc_11_earring'),
      trainee: (c.trainee || 0) >= 3
    };
  };
  // 屬性類：要在屬性換算戰鬥數值之前加（掛 __afkAttrBoost，核心夾上限前呼叫）
  var oBoost = window.__afkAttrBoost;
  window.__afkAttrBoost = function (p, d) {
    try {
      var s = count(p);
      var all = function (n) { d.str += n; d.dex += n; d.con += n; d.int += n; d.wis += n; d.cha += n; };
      if (s.kr) { d.str += 1; d.dex += 1; }
      if (s.ce) d.int += 2;
      if (s.yh) all(1);
      if (s.wetHat) d.dex += 1;
      if (s.mu) { d.str += 2; d.dex += 2; d.int += 2; }
      if (s.sh) all(1);
      if (s.vg) { d.con += 1; d.wis += 1; d.cha += 1; }
    } catch (e) {}
    if (typeof oBoost === 'function') return oBoost.apply(this, arguments);
  };
  // 其他效果與套裝變身：核心補丁 34 在「套裝變身清除之後」呼叫
  var findForm = function (n) { try { var f = findPolyForm(n); return f ? makePolyState(f.form, f.color) : null; } catch (e) { return null; } };
  window.__afkSetLate = function (p, setCheck, d) {
    var s = count(p);
    if (s.kr) { d.ac -= 7; d.meleeDmg += 2; d.mpR += 6; var f1 = findForm('反王肯恩'); if (f1) p._setPoly = f1; }
    if (s.ce) { p.mmp += 100; d.mpR += 18; var f2 = findForm('賽尼斯'); if (f2) { f2.wlk = Math.max(8, Math.round((f2.wlk || 16) * 0.75)); f2.n = '賽尼斯'; p._setPoly = f2; } }
    if (s.yh) { d.ac -= 8; p.mhp += 100; p.mmp += 100; d.hpR += 15; d.mpR += 15; }
    if (s.wetHead) { d.ac -= 10; p.mhp += 100; d.resFire += 10; }
    if (s.wetHat) { d.rangedDmg += 1; d.rangedHit += 2; }
    if (s.wetHood) { d.mr += 5; p.mmp += 50; d.magicDmg += 1; }
    if (s.mu) { d.ac -= 12; p.mhp += 50; p.mmp += 30; d.resFire += 30; d.resWater += 30; d.resEarth += 30; d.resWind += 30; }
    if (s.sh) { d.ac -= 20; p.mhp += 150; p.mmp += 70; d.mr += 25; d.dr += 15; }
    if (s.vg) { d.ac -= 3; d.mr += 10; p.mhp += 20; p.mmp += 10; d.hpR += 5; d.mpR += 3; }
    if (s.oldBone) d.mpR += 4;
    if (s.oldGnome) d.hpR += 6;
    if (s.oldOasis) d.ac -= 5;
    if (s.love) { d.hpR += 2; d.mpR += 2; }
    if (s.miracle) { p.mhp += 15; p.mmp += 10; }
    if (s.hope) p.mmp += 5;
    if (s.luck) p.mmp += 10;
    if (s.passion) p.mhp += 10;
    if (s.truth) p.mhp += 15;
    if (s.w11) { d.magicDmg += 1; p.mmp += 33; d.mpR += 2; }
    if (s.b11) { p.mhp += 55; d.hpR += 5; }
    if (s.r11) { d.extraHit += 2; d.extraDmg += 2; }
    if (s.trainee) { d.hpR += 4; d.mpR += 1; }
  };
  // 套裝說明（物品說明裡顯示）
  var SET_TXT = {
    kenrauhel: '4 件：防禦-7、力量+1、敏捷+1、近距離攻擊+2、MP 回復+6，並自動變身成反王肯恩',
    cerenis: '4 件：智力+2、MP+100、MP 回復+18，並自動變身成賽尼斯（移動比一般的賽尼斯變身更快）',
    yahee: '8 件：全屬性+1、HP+100、MP+100、HP／MP 回復+15、防禦-8',
    wet: '斗篷＋盔甲＋手套＋靴子，再配頭具：防禦-10、HP+100、火抗+10／配帽子：敏捷+1、遠距離攻擊+1、遠距離命中+2／配頭巾：魔防+5、MP+50、魔法傷害+1',
    mutation: '5 件：防禦-12、HP+50、MP+30、力量／敏捷／智力+2、四屬性抗性+30',
    sihon: '5 件：防禦-20、HP+150、MP+70、魔防+25、傷害減免+15、全屬性+1',
    vigor: '3 件：防禦-3、體質／精神／魅力+1、魔防+10、HP+20、MP+10、HP 回復+5、MP 回復+3',
    old_bone: '3 件：MP 回復+4', old_gnome: '3 件：HP 回復+6', old_oasis: '4 件：防禦-5',
    love: '2 件：HP／MP 回復+2', miracle: '2 件：HP+15、MP+10', hope: '2 件：MP+5', luck: '2 件：MP+10', passion: '2 件：HP+10', truth: '2 件：HP+15',
    w11: '2 件（11週年白色項鍊＋11週年紀念耳環）：魔法傷害+1、MP+33、MP 回復+2', b11: '2 件（11週年黑色項鍊＋11週年紀念耳環）：HP+55、HP 回復+5', r11: '2 件（11週年紅色項鍊＋11週年紀念耳環）：額外命中+2、額外傷害+2',
    trainee: '3 件：HP 回復+4、MP 回復+1'
  };
  Object.keys(I).forEach(function (id) { var d = I[id]; if (d.set && SET_TXT[d.set] && d.d && d.d.indexOf('件') < 0) d.d += SET_TXT[d.set]; });
  try { var e11 = DB.items.afk_acc_11_earring; if (e11) e11.d = '活動紀念飾品。【11週年飾品】配白色項鍊：魔法傷害+1、MP+33、MP 回復+2／黑色：HP+55、HP 回復+5／紅色：額外命中+2、額外傷害+2'; } catch (e) {}

  // ── 新首領 ──
  var MOBS = {
    afk_boss_kenrauhel: { n: '反王肯恩', lv: 75, s: 'S', beh: '主動', race: '人形', boss: true, hard: true, e: 'none', hp: 14000, ac: -78, mr: 50, exp: 5626, goldMin: 8000, goldMax: 16000,
      atkSpd: 1, dmg: [3, 40], db: 45, hit: 90, regenHp: 300, regenEvery: 50, seeInsight: true,
      mag: { skn: '劍氣斬', cd: 60, chance: 0.3, dmg: [4, 40], db: 80, ele: 'none', alwaysHit: true } },
    afk_boss_cerenis: { n: '賽尼斯(首領)', lv: 72, s: 'S', beh: '主動', race: '人形', boss: true, hard: true, e: 'none', hp: 9000, ac: -60, mr: 90, exp: 5200, goldMin: 8000, goldMax: 16000,
      atkSpd: 1.2, dmg: [2, 30], db: 30, hit: 70,
      mag: { skn: '流星雨', cd: 60, chance: 0.35, dmg: [5, 40], db: 100, ele: 'fire', alwaysHit: true },
      mag2: { skn: '冰雪颶風', cd: 90, dmg: [4, 40], db: 90, ele: 'water', alwaysHit: true, sec: { type: 'freeze', pbase: 120 } } },
    afk_boss_mutant: { n: '變異實驗體', lv: 89, s: 'L', beh: '主動', race: '魔族', boss: true, hard: true, e: 'none', hp: 40000, ac: -85, mr: 80, exp: 9000, goldMin: 15000, goldMax: 30000,
      atkSpd: 1, dmg: [4, 45], db: 80, hit: 110,
      mag: { skn: '暴走毒液', cd: 70, chance: 0.3, dmg: [5, 50], db: 150, ele: 'earth', alwaysHit: true, sec: { type: 'poison', pbase: 150 } } }
  };
  Object.keys(MOBS).forEach(function (id) { if (!DB.mobs[id]) DB.mobs[id] = MOBS[id]; });
  // 出沒：反王肯恩／賽尼斯 → 傲慢之塔 41~60 樓；變異實驗體 → 黑魔法研究室
  var spawnAt = function (map, id) { try { if (DB.maps[map] && DB.maps[map].indexOf(id) < 0) DB.maps[map].push(id); } catch (e) {} };
  spawnAt('pride_41_50', 'afk_boss_kenrauhel'); spawnAt('pride_51_60', 'afk_boss_kenrauhel');
  spawnAt('pride_41_50', 'afk_boss_cerenis'); spawnAt('pride_51_60', 'afk_boss_cerenis');
  spawnAt('dark_magic_lab', 'afk_boss_mutant');
  // 動畫：借用既有素材（反王肯恩＝王子、賽尼斯＝女法師、變異實驗體＝象牙塔奇美拉）
  try {
    var ALIAS = { '反王肯恩': '特羅斯王子', '賽尼斯(首領)': '賽尼斯', '變異實驗體': '象牙塔奇美拉' };   // 借用既有動畫怪（它們再指向 玩家王子／玩家女法師 資料夾）
    Object.keys(ALIAS).forEach(function (n) {
      var t = ALIAS[n];
      MOB_ANIM_ALIAS[n] = (MOB_ANIM_ALIAS && MOB_ANIM_ALIAS[t]) || t;
      [MOB_ANIM_NAMES, MOB_ANIM_BAKED_SHADOW, MOB_SHADOW_TINT, MOB_ANIM_BIG, MOB_ANIM_SMALL, MOB_ANIM_SPRITE_SHADOW, MOB_ANIM_WEAPON_FX, MOB_ANIM_WEAPON_FX2, MOB_ANIM_8DIR].forEach(function (S) { try { if (S && S.has(t)) S.add(n); } catch (e) {} });
      [MOB_YLIFT, MOB_ANIM_DEATH_FX].forEach(function (O) { try { if (O && O[t] != null && O[n] == null) O[n] = O[t]; } catch (e) {} });
    });
  } catch (e) {}

  // ── 掉落（%）──
  var drop = function (mob, id, pct) { if (!DB.items[id]) return; var a = MOB_DROPS[mob] = MOB_DROPS[mob] || []; if (!a.some(function (x) { return x[0] === id; })) a.push([id, pct]); };
  var byName = function (n) { for (var k in DB.items) if (DB.items[k].n === n) return k; return null; };
  // 反王肯恩（照透視鏡 19 項：有對應的物品才放）
  [['wpn_siruge', 5], ['arm_59', 3], ['blt_body', 2], ['arm_87', 5], ['glv_glove', 10], ['arm_45', 2], ['arm_46', 2], ['arm_47', 2], ['amu_str', 0.5], ['acc_121', 0.5], ['arm_108', 5], ['tsh_tshirt', 5], ['arm_90', 10],
   ['afk_set_kr_helm', 3], ['afk_set_kr_armor', 2], ['afk_set_kr_boots', 3], ['afk_set_ce_boots', 3]].forEach(function (r) { drop('反王肯恩', r[0], r[1]); });
  ['技術書(衝擊之暈)', '技術書(增幅防禦)', '技術書(尖刺盔甲)'].forEach(function (n) { var id = byName(n); if (id) drop('反王肯恩', id, 1); });
  // 賽尼斯（首領）
  [['afk_set_ce_circlet', 3], ['afk_set_ce_robe', 2], ['afk_set_ce_gloves', 3], ['afk_set_kr_gloves', 3], ['hlm_mage', 10], ['amr_magerobe', 10], ['amu_int', 0.5], ['arm_87', 5]].forEach(function (r) { drop('賽尼斯(首領)', r[0], r[1]); });
  // 變異實驗體
  [['afk_set_mu_cloak', 2], ['afk_set_mu_helm', 2], ['afk_set_mu_gloves', 2], ['afk_set_mu_armor', 1], ['afk_set_mu_boots', 2]].forEach(function (r) { drop('變異實驗體', r[0], r[1]); });
  // 火焰之影素材：象牙塔 4~8 樓
  var mobsOf = function (maps) { var out = []; maps.forEach(function (m) { (DB.maps[m] || []).forEach(function (id) { var x = DB.mobs[id]; if (x && out.indexOf(x.n) < 0) out.push(x.n); }); }); return out; };
  mobsOf(['zone_37', 'zone_38', 'zone_39', 'zone_40', 'zone_41']).forEach(function (n) {
    drop(n, 'afk_mat_yh_rib', 2); drop(n, 'afk_mat_yh_wing', 1.5); drop(n, 'afk_mat_yh_nail', 1); drop(n, 'afk_mat_yh_spine', 0.3);
  });
  ['象牙塔炎魔之影', '火焰之影親衛隊(巴風特)', '炎魔的分身'].forEach(function (n) { drop(n, 'afk_mat_yh_head', 3); drop(n, 'afk_mat_yh_tail', 3); drop(n, 'afk_mat_yh_spine', 5); });
  // 泡水：水邊怪物
  var WET = ['afk_set_wet_headgear', 'afk_set_wet_hat', 'afk_set_wet_hood', 'afk_set_wet_cloak', 'afk_set_wet_armor', 'afk_set_wet_gloves', 'afk_set_wet_boots'];
  mobsOf(['eva_kingdom', 'pirate_dungeon']).concat(['鱷魚', '巨大鱷魚', '蜥蜴人', '高等蜥蜴人', '藍尾蜥蜴']).forEach(function (n) { WET.forEach(function (id) { drop(n, id, 0.3); }); });
  // 屍魂：不死系首領
  var SH = ['afk_set_sh_helm', 'afk_set_sh_gloves', 'afk_set_sh_boots', 'afk_set_sh_armor', 'afk_set_sh_cloak'];
  ['不滅的巫妖', '恐怖的吸血鬼', '不死的木乃伊王', '死亡', '邪惡的鐮刀死神'].forEach(function (n) { SH.forEach(function (id) { drop(n, id, 0.5); }); });
  // 懷念的：在原版掉落處以 1/5 機率掉
  var OLDMAP = {}; OLD.forEach(function (r) { OLDMAP[r[0]] = r[1]; });
  Object.keys(MOB_DROPS).forEach(function (mob) {
    var arr = MOB_DROPS[mob]; if (!Array.isArray(arr)) return;
    arr.slice().forEach(function (x) { var nid = OLDMAP[x[0]]; if (nid) drop(mob, nid, Math.max(0.001, x[1] / 5)); });
  });
  // 原版只能製作、沒有怪掉的部件（骷髏頭盔／骷髏盾牌）→ 懷念版跟著同套裝其他部件的掉落處一起掉（玩家 2026-10-27：掉落查詢顯示拿不到）
  OLD.forEach(function (r) {
    var mine = Object.keys(MOB_DROPS).some(function (mob) { return (MOB_DROPS[mob] || []).some(function (x) { return x[0] === r[1]; }); });
    if (mine) return;
    OLD.forEach(function (o) {
      if (o[3] !== r[3] || o[1] === r[1]) return;
      Object.keys(MOB_DROPS).forEach(function (mob) { (MOB_DROPS[mob] || []).forEach(function (x) { if (x[0] === o[1]) drop(mob, r[1], x[1]); }); });
    });
  });
  // 活動品：所有首領 0.05% 掉其中一件
  var EVENT = Object.keys(I).filter(function (id) { var s = I[id].set; return s === 'vigor' || ['love', 'miracle', 'hope', 'luck', 'passion', 'truth', 'w11', 'b11', 'r11', 'trainee'].indexOf(s) >= 0; });
  if (typeof window.killMob === 'function') {
    var oKill = window.killMob;
    window.killMob = function (idx) {
      var m = (typeof mapState !== 'undefined' && mapState.mobs) ? mapState.mobs[idx] : null;
      var boss = !!(m && m.boss && !m._dead && !m.siegeEnemy && !m._dreamStar && m.race !== '建築');   // 暗夢星迴只給固定掉落
      var r = oKill.apply(this, arguments);
      try { if (boss && m._dead && !m._afkEventDrop) { m._afkEventDrop = true; if (Math.random() < 0.0005) { var id = EVENT[Math.floor(Math.random() * EVENT.length)]; if (!window.LineageDropPolicy || window.LineageDropPolicy.allowEvent(m, id)) gainItem(id, 1); } } } catch (e) {}
      return r;
    };
  }

  // ── 火焰之影：炎魔鐵匠製作（配方照透視鏡）──
  try {
    var R = CRAFT_RECIPES.npc_flame_smith = CRAFT_RECIPES.npc_flame_smith || [];
    var S = 'mat_soulstone_shard';
    [['afk_set_yh_shirt', [[S, 100], ['afk_mat_yh_rib', 50], ['amr_chaos', 1]]],
     ['afk_set_yh_helm', [[S, 25000], ['afk_mat_yh_head', 1], ['mat_chaos_head', 1]]],
     ['afk_set_yh_armor', [[S, 200], ['afk_mat_yh_spine', 5], ['amr_death', 1]]],
     ['afk_set_yh_cloak', [[S, 400], ['afk_mat_yh_wing', 50], ['clk_death', 1]]],
     ['afk_set_yh_boots', [[S, 5000], ['afk_mat_yh_nail', 40], ['glv_chaos', 1]]],
     ['afk_set_yh_gloves', [[S, 2000], ['afk_mat_yh_nail', 20], ['glv_death', 1]]],
     ['afk_set_yh_ring', [[S, 7500], ['afk_mat_yh_nail', 10], ['clk_chaos', 1]]],
     ['afk_set_yh_amulet', [[S, 10000], ['afk_mat_yh_tail', 1], ['clk_chaos', 1]]]].forEach(function (r) {
      if (R.some(function (x) { return x.result === r[0]; })) return;
      R.push({ result: r[0], req: r[1].filter(function (q) { return DB.items[q[0]]; }).map(function (q) { return { id: q[0], cnt: q[1] }; }) });
    });
  } catch (e) {}

  var PARTS = {}; Object.keys(SETNAME).forEach(function (k) { var x = DB.sets['set_afk_' + k]; if (x) PARTS[k] = x.items.slice(); });   // 顯示用：各套裝的部件 id（11 週年紀念耳環三色共用）
  window.__afkSets = { count: count, items: I, SETNAME: SETNAME, SET_TXT: SET_TXT, PARTS: PARTS };
  console.log('[AFK-sets] 已啟用：補齊 ' + Object.keys(SETNAME).length + ' 組套裝、' + Object.keys(I).length + ' 件物品、3 隻首領');
})();

}catch(e){try{console.error("[pack] afk-sets.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-polys.js */
/* ==========================================================================
 * afk-polys.js — 變身補齊（資料來源：天堂透視鏡 www.ttmi.me 速度表．變身，玩家 2026-10-22 指定）
 *
 * 新增（攻擊速度、移動速度、施法速度、硬直都照透視鏡速度表；同名多等級的取最低等級那一列）：
 *   道具變身 Lv52：拉曼斯（近戰）、安迪斯（弓）、艾迪爾（魔杖）
 *   日出之國 Lv52：侍、陰陽師、大名、姬武者（弓）、忍者
 *   特殊死騎 Lv80：闇黑死亡騎士、雷霆死亡騎士、黃金死亡騎士、焚焰死亡騎士
 *   90 級卷軸 Lv90：格利特、特羅斯、伊詩蒂、喬、絲莉安（弓）
 *   其他（只能用變形控制戒指選）：墮落的司祭、歐姆裝甲兵、亞克騎士、生日慶祝妖精（近攻／遠攻／魔法）
 * 沒做：占星術（透視鏡不給讀取）、和服／旗袍／韓服等服裝變身（沒有攻擊速度）
 *
 * 速度表換算：攻＝每分鐘攻擊次數（依武器）；走＝每分鐘移動格數（→ 1440÷走）；
 *   有向施法＝每分鐘攻擊施法次數（→ 600÷值 tick）；硬＝受擊硬直秒數（→ ×10 tick，取單手劍欄）
 * 戰鬥動畫：死騎四種借用烈焰的死亡騎士、絲莉安借用莉絲安；其他沒有專屬圖的借用氣質相近的變身（見 BORROW），夏納穿真夏納的圖
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (typeof POLY_TIERS === 'undefined') { console.warn('[AFK-polys] 找不到變身表，略過'); return; }

  // 透視鏡 11 欄 → 遊戲武器家族
  var COLS = [['單手劍'], ['單手鈍器', '雙手鈍器'], ['弓', '十字弓'], ['單手矛', '雙手矛'], ['魔杖'], ['匕首'], ['雙手劍'], ['雙刀'], ['鋼爪', '奇古獸'], ['鎖鏈劍'], ['雙斧']];
  var form = function (n, lv, atk, walk, castDir, stunSec, extra) {
    var apm = {};
    atk.forEach(function (v, i) { if (v > 0) COLS[i].forEach(function (f) { apm[f] = v; }); });
    var o = { n: n, lv: lv, apm: apm, wlk: Math.max(6, Math.round(1440 / (walk || 90))), cast: castDir > 0 ? Math.round(600 / castDir * 10) / 10 : 12, stun: Math.max(1, Math.round(stunSec * 10)) };
    return Object.assign(o, extra || {});
  };
  var DK = [120, 96, 0, 110, 120, 130, 102, 120, 120, 110, 96];
  var LV52 = [
    form('拉曼斯', 52, [96, 84, 0, 96, 96, 102, 84, 96, 96, 0, 84], 90, 75, 0.58),
    form('安迪斯', 52, [0, 0, 75, 0, 0, 0, 0, 0, 0, 0, 0], 90, 75, 0.58),
    form('艾迪爾', 52, [0, 0, 0, 0, 96, 0, 0, 0, 0, 0, 0], 90, 90, 0.58),
    form('侍', 52, [96, 84, 0, 90, 0, 102, 84, 0, 0, 0, 96], 90, 65, 0.33),
    form('陰陽師', 52, [96, 84, 0, 0, 96, 102, 84, 0, 96, 0, 96], 90, 90, 0.33),
    form('大名', 52, [96, 84, 0, 90, 0, 102, 84, 0, 0, 0, 96], 90, 65, 0.33),
    form('姬武者', 52, [0, 0, 80, 0, 0, 0, 0, 0, 0, 0, 0], 90, 65, 0.42),
    form('忍者', 52, [96, 0, 0, 0, 0, 102, 0, 96, 96, 0, 0], 90, 51, 0.33)
  ];
  var LV80 = [
    form('闇黑死亡騎士', 80, DK, 90, 90, 0.25), form('雷霆死亡騎士', 80, DK, 90, 90, 0.25),
    form('黃金死亡騎士', 80, DK, 90, 90, 0.25), form('焚焰死亡騎士', 80, DK, 90, 90, 0.25),
    form('格利特', 90, [130, 102, 0, 0, 130, 144, 110, 120, 120, 0, 0], 90, 90, 0.21),
    form('特羅斯', 90, [130, 102, 0, 0, 120, 144, 110, 120, 120, 0, 0], 90, 90, 0.25),
    form('伊詩蒂', 90, [120, 96, 0, 0, 120, 130, 102, 110, 110, 0, 0], 90, 96, 0.25),
    form('喬', 90, [120, 96, 0, 0, 120, 130, 102, 110, 110, 0, 0], 90, 96, 0.25),
    form('絲莉安', 90, [0, 0, 96, 0, 0, 0, 0, 0, 0, 0, 0], 90, 90, 0.08)
  ];
  var CTRL = [
    form('墮落的司祭', 52, [72, 72, 55, 72, 72, 72, 60, 72, 72, 72, 72], 60, 60, 0.58, { controlOnly: true }),
    form('歐姆裝甲兵', 30, [32, 32, 0, 0, 32, 32, 32, 32, 32, 0, 32], 36, 30, 0.58, { controlOnly: true }),
    form('亞克騎士', 52, [65, 65, 60, 65, 65, 65, 65, 65, 65, 65, 65], 90, 60, 0.58, { controlOnly: true }),
    form('生日慶祝妖精(近攻型)', 52, [102, 90, 72, 80, 102, 110, 90, 102, 102, 80, 90], 96, 72, 0.25, { controlOnly: true }),
    form('生日慶祝妖精(遠攻型)', 52, [90, 80, 80, 72, 90, 96, 80, 90, 90, 72, 80], 84, 72, 0.25, { controlOnly: true }),
    form('生日慶祝妖精(魔法型)', 52, [90, 80, 72, 72, 90, 96, 80, 90, 90, 72, 80], 84, 80, 0.25, { controlOnly: true })
  ];
  // Collection requirements remain stable when the optional normal-form menu
  // is disabled. This is data only; inserting normal forms still obeys its switch.
  window.__afkPolyCatalog = LV52.concat(LV80, CTRL);
  if (T && !T.enabled('polys')) return;
  var exists = function (n) { return POLY_TIERS.some(function (t) { return t.forms.some(function (f) { return f.n === n; }); }); };
  var tierFor = function (lv) { for (var i = 0; i < POLY_TIERS.length; i++) if (lv >= POLY_TIERS[i].min && lv <= POLY_TIERS[i].max) return POLY_TIERS[i]; return POLY_TIERS[POLY_TIERS.length - 1]; };
  var added = [];
  LV52.concat(LV80).forEach(function (f) { if (exists(f.n)) return; tierFor(f.lv).forms.push(f); added.push(f.n); });
  try { CTRL.forEach(function (f) { if (CONTROL_ONLY_POLY_FORMS.some(function (x) { return x.n === f.n; })) return; f.c = 'text-pink-300'; CONTROL_ONLY_POLY_FORMS.push(f); added.push(f.n); }); } catch (e) {}
  try { ['安迪斯', '姬武者', '絲莉安'].forEach(function (n) { RANGED_POLY_FORMS.add(n); }); } catch (e) {}
  // 戰鬥動畫借用
  try {
    MORPH_BATTLE_ALIAS['闇黑死亡騎士'] = MORPH_BATTLE_ALIAS['雷霆死亡騎士'] = MORPH_BATTLE_ALIAS['黃金死亡騎士'] = MORPH_BATTLE_ALIAS['焚焰死亡騎士'] = '烈焰的死亡騎士';
    MORPH_BATTLE_ALIAS['絲莉安'] = '莉絲安';
  } catch (e) {}
  // 沒有專屬圖的形態：借用氣質相近的變身動畫（玩家 2026-10-24：沒有專屬變身圖的形態先找圖補上）
  //   日出之國＝刺客／黑騎／重甲領主／女弓手／法衣術士；90 級＝白金騎士、克特、賽尼斯、馬庫爾；
  //   長老三人＝長老／黑暗巡守／黑長者；生日慶祝妖精＝黃金套裝三型（近攻騎士、遠攻巡守、魔法法師）
  var BORROW = {
    '侍': '黑暗騎士', '大名': '騎士范德', '姬武者': '艾莉絲', '陰陽師': '西瑪',
    '格利特': '白金騎士', '特羅斯': '克特', '伊詩蒂': '賽尼斯', '喬': '馬庫爾',
    '拉曼斯': '長老', '安迪斯': '黑暗巡守', '艾迪爾': '黑長者',
    '亞克騎士': '黑騎士', '墮落的司祭': '卡士柏', '歐姆裝甲兵': '重裝歐姆',
    '生日慶祝妖精(近攻型)': '黃金騎士', '生日慶祝妖精(遠攻型)': '黃金巡守', '生日慶祝妖精(魔法型)': '黃金法師'
  };
  // 自製變身圖（scripts/forge-morph.py 以相近變身逐幀重新上色、加配件）：有自己的三方向資料夾，直接當成正式動畫
  var FORGED = { '忍者': '黑暗妖精刺客' };
  try { Object.keys(FORGED).forEach(function (n) { MORPH_BATTLE_ANIM.add(n); if (MORPH_ANIM_3DIR.has(FORGED[n])) MORPH_ANIM_3DIR.add(n); }); } catch (e) {}
  var borrowed = [];
  try { Object.keys(BORROW).forEach(function (n) { if (!MORPH_BATTLE_ALIAS[n] && MORPH_BATTLE_ANIM.has(BORROW[n])) { MORPH_BATTLE_ALIAS[n] = BORROW[n]; borrowed.push(n); } }); } catch (e) {}
  // 夏納：原本維持職業外觀，改穿真夏納的職業式變身圖（速度仍是夏納自己的）
  try {
    if (typeof window._actorBattleForm === 'function' && typeof TRUE_SHANNA_ANIM_SETS !== 'undefined') {
      var oABF = window._actorBattleForm;
      window._actorBattleForm = function (actor, allyGrp) {
        try {
          var pf = actor && (actor._setPoly || ((actor.buffs && actor.buffs.poly > 0 && actor.poly) ? actor.poly : null));
          if (pf && pf.n === '夏納' && actor.avatar && TRUE_SHANNA_ANIM_SETS[actor.avatar]) { var cf = _classForm(actor, !!allyGrp, '真夏納'); if (cf) return cf; }
        } catch (e) {}
        return oABF.apply(this, arguments);
      };
    }
  } catch (e) {}

  window.__afkPolys = { added: added, borrowed: borrowed, BORROW: BORROW, FORGED: FORGED };
  console.log('[AFK-polys] 已啟用：新增 ' + added.length + ' 種變身');
})();

}catch(e){try{console.error("[pack] afk-polys.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-polys-item.js */
/* ==========================================================================
 * afk-polys-item.js — 道具專用變身型態（玩家 2026-10-26：補齊缺少的變身型態）
 *
 * 天堂透視鏡有一批變身卷軸、變身道具，指定的型態本作沒有（狂暴將軍、甘特、布魯迪卡、丹特斯、海露拜、
 * 黃金史雷佛、紅色海音警衛、曼波兔、黑貓、南瓜稻草人…），或是同一型態的不同等級速度（死亡騎士 75／80 級速度）。
 * 這裡補上這些型態：只能透過對應的道具變身，不進變形卷軸的隨機池，也不算進變身收集冊。
 *
 * 速度：照天堂透視鏡「速度表」（8.1C 近戰／遠攻／魔法特化、變身速度表）；
 *   透視鏡沒有列速度的活動、寵物造型型態，比照活動變身（攻擊 60／分、移動 90、施法 58、硬直 0.69 秒）。
 * 外觀：assets/morphanim/<名稱>{,2,F}（scripts/forge-style.py item 由原作怪物動畫匯入，部分換主題色），
 *   同一型態的不同等級速度共用同一套外觀。
 * ========================================================================== */
(function () {
  'use strict';
  if (typeof POLY_TIERS === 'undefined' || typeof window.findPolyForm !== 'function') { console.warn('[AFK-polys-item] 找不到變身表，略過'); return; }
  var COLS = [['單手劍'], ['單手鈍器', '雙手鈍器'], ['弓', '十字弓'], ['單手矛', '雙手矛'], ['魔杖'], ['匕首'], ['雙手劍'], ['雙刀'], ['鋼爪', '奇古獸'], ['鎖鏈劍'], ['雙斧']];
  var form = function (n, lv, atk, walk, castDir, stunSec, look) {
    var apm = {};
    atk.forEach(function (v, i) { if (v > 0) COLS[i].forEach(function (f) { apm[f] = v; }); });
    return { n: n, lv: lv, apm: apm, wlk: Math.max(6, Math.round(1440 / (walk || 90))), cast: castDir > 0 ? Math.round(600 / castDir * 10) / 10 : 12, stun: Math.max(1, Math.round(stunSec * 10)), itemOnly: true, c: 'text-teal-300', look: look || n };
  };
  // 透視鏡速度表（11 欄：單手劍、斧頭、弓、矛、魔杖、匕首、雙手劍、雙刀、鋼爪、鎖鏈劍、雙斧）
  var K55 = [110, 90, 0, 96, 110, 111, 90, 110, 110, 96, 110], K75 = [110, 96, 0, 103, 110, 120, 96, 110, 110, 103, 110];
  var K80 = [120, 103, 0, 111, 120, 131, 103, 120, 120, 111, 120], K82 = [122, 105, 0, 113, 122, 133, 105, 122, 122, 113, 122];
  var bow = function (v) { return [0, 0, v, 0, 0, 0, 0, 0, 0, 0, 0]; };
  var M55 = [103, 85, 0, 90, 103, 103, 85, 103, 103, 90, 103], M75 = [103, 90, 0, 97, 103, 112, 90, 103, 103, 97, 103];
  var EV = [60, 55, 55, 57, 60, 62, 55, 60, 60, 57, 60];
  var LIST = [
    form('狂暴將軍', 52, K55, 90, 80, 0.33), form('狂暴將軍(Lv65)', 65, K55, 90, 80, 0.25, '狂暴將軍'),
    form('狂暴將軍(Lv75)', 75, K75, 90, 85, 0.21, '狂暴將軍'), form('狂暴將軍(Lv80)', 80, K80, 90, 85, 0.21, '狂暴將軍'),
    form('死亡騎士(Lv65)', 65, K55, 90, 80, 0.25, '死亡騎士'), form('死亡騎士(Lv75)', 75, K75, 90, 85, 0.21, '死亡騎士'), form('死亡騎士(Lv80)', 80, K80, 90, 85, 0.21, '死亡騎士'),
    form('黑暗精靈(Lv55)', 55, bow(80), 90, 80, 0.33, '黑暗精靈'), form('黑暗精靈(Lv75)', 75, bow(84), 90, 85, 0.21, '黑暗精靈'), form('黑暗精靈(Lv80)', 80, bow(90), 90, 85, 0.21, '黑暗精靈'),
    form('黑暗法師(Lv75)', 75, M75, 90, 90, 0.24, '黑暗法師'),
    form('甘特', 80, K80, 90, 85, 0.21), form('布魯迪卡', 80, K80, 90, 85, 0.21),
    form('丹特斯', 75, K75, 90, 85, 0.21), form('海露拜', 75, bow(84), 90, 85, 0.21),
    form('黃金史雷佛', 65, K55, 90, 80, 0.25), form('紅色海音警衛', 82, K82, 90, 85, 0.21),
    form('銀光刺客', 60, K55, 90, 80, 0.29), form('黃金刺客', 65, K55, 90, 80, 0.25),
    form('老虎', 80, K80, 90, 85, 0.21),
    form('火焰弓箭手', 55, bow(80), 90, 80, 0.33), form('黑法師', 55, M55, 90, 84, 0.38), form('魔女', 52, M55, 90, 84, 0.38),
    form('少女賽尼斯', 52, M55, 90, 84, 0.38), form('黑翼賽尼斯', 75, M75, 90, 90, 0.24),
    form('死神', 55, K55, 90, 80, 0.33), form('德雷克', 55, K55, 90, 80, 0.33), form('亞丁近衛隊', 55, K55, 90, 80, 0.33),
    form('哈維', 30, EV, 90, 58, 0.69), form('土精靈王', 45, EV, 90, 58, 0.69), form('艾庫阿茲特', 45, EV, 90, 58, 0.69),
    form('曼波兔', 15, EV, 90, 58, 0.69), form('胡蘿蔔曼波兔', 15, EV, 90, 58, 0.69), form('黑貓', 15, EV, 90, 58, 0.69), form('招財貓', 15, EV, 90, 58, 0.69),
    form('南瓜稻草人', 15, EV, 90, 58, 0.69), form('淘氣小孩', 15, EV, 90, 58, 0.69),
    form('高等柯利', 30, EV, 90, 58, 0.69), form('高等浣熊', 30, EV, 90, 58, 0.69), form('高等熊', 30, EV, 90, 58, 0.69), form('熊貓', 30, EV, 90, 58, 0.69)
  ];
  window.__afkItemPolyForms = LIST;
  var BY = Object.create(null); LIST.forEach(function (f) { BY[f.n] = f; });
  var oFind = window.findPolyForm;
  window.findPolyForm = function (name) { var r = oFind.apply(this, arguments); if (r) return r; var f = BY[name]; return f ? { form: f, color: f.c } : null; };
  // 裝備變身（核心補丁 45）：穿著帶 ttmiEquipPoly 的裝備時變身；套裝變身、武器變身優先
  window.__afkEquipPoly = function (p) {
    if (!p || !p.eq || p._setPoly) return;
    for (var k in p.eq) {
      var it = p.eq[k], d = it && DB.items[it.id];
      if (!d || !d.ttmiEquipPoly) continue;
      var r = window.findPolyForm(d.ttmiEquipPoly);
      if (r && typeof makePolyState === 'function') { p._setPoly = makePolyState(r.form, r.color); p._setPoly.equipPoly = it.id; return; }
    }
  };
  // 外觀：自己的資料夾，或同一型態共用
  try {
    LIST.forEach(function (f) {
      var look = f.look;
      if (look === f.n || !MORPH_BATTLE_ANIM.has(look)) { MORPH_BATTLE_ANIM.add(look); MORPH_ANIM_3DIR.add(look); }
      if (look !== f.n) MORPH_BATTLE_ALIAS[f.n] = (typeof MORPH_BATTLE_ALIAS[look] === 'string' ? MORPH_BATTLE_ALIAS[look] : look);
      else MORPH_BATTLE_ALIAS[f.n] = f.n;
    });
    ['黑暗精靈(Lv55)', '黑暗精靈(Lv75)', '黑暗精靈(Lv80)', '海露拜', '火焰弓箭手'].forEach(function (n) { RANGED_POLY_FORMS.add(n); });
  } catch (e) {}
  console.log('[AFK-polys-item] 已登錄道具專用變身 ' + LIST.length + ' 種');
})();

}catch(e){try{console.error("[pack] afk-polys-item.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-maps-data.js */
/* 自動產生：node scripts/build-ttmi-maps.mjs（來源 data/ttmi-maps.json，天堂透視鏡地點怪物清單）。請改 json 再重跑，不要手改這個檔 */
window.__AFK_TTMI_MAPS = {"_note":"天堂透視鏡（www.ttmi.me）地點怪物清單，2026-10-22 讀取。名稱已轉繁體。[名稱, 等級, 首領]","aden_field":{"t":"亞丁地區","region":"aden","src":248,"mobs":[["奇異鸚鵡",65],["蜥蜴",65],["森林老虎",70],["蜥蜴人劍士",74],["蜥蜴人戰士",74],["蜥蜴人魔法師",76],["卡爾克",78,1]],"k":0.75,"cat":"wild","bg":"黃昏山脈"},"wind_dragon_lair":{"t":"風龍棲息地","region":"aden","src":560,"mobs":[["冰原狼人",78],["哈維",82],["毒殺人蜂",82],["佩利克",83],["菲爾菲爾",83],["泥龍(風)",85],["藍哈維",85],["瑪依奴",86],["翼龍",88],["荒龍(風)",88],["風龍的謝托雷",74,1],["風龍的守護者",84,1],["瑪依奴夏門",89,1],["恐怖的林德拜爾",94,1]],"k":1,"cat":"dungeon","bg":"災厄的林德拜爾棲息地"},"dv_dungeon_7":{"t":"龍之谷地監7樓","region":"dragonvalley","src":385,"mobs":[["地龍的莫妮亞",85],["泥龍(地)",85],["地龍的精英兵",86],["荒龍(地)",88],["恐怖的安塔瑞斯",92,1]],"k":1,"cat":"dungeon","bg":"龍之谷地監深層"},"bandit_area":{"t":"強盜出沒地","region":"giran","src":580,"mobs":[["強盜狙擊手",66],["強盜(刀)",67],["強盜(釘錘)",67],["強盜游擊隊長",68],["強盜頭目",76,1]],"k":0.6,"cat":"wild","bg":"荒野"},"cyclops_area":{"t":"獨眼巨人出沒地","region":"giran","src":581,"mobs":[["艾多倫",58],["安普",64],["歐熊",64],["安普長老",65],["鼠人",65],["森林老虎",70],["黑暗精靈",72],["獨眼巨人",73]],"k":0.6,"cat":"wild","bg":"森林"},"dark_dragon_scar":{"t":"闇龍的傷痕","region":"giran","src":557,"mobs":[["深淵之花",70],["金屬蜈蚣",70],["地獄束縛犬",77],["血騎士",77],["食腐獸",77],["黑暗復仇者",77],["黑暗棲林者",77],["黑虎",77],["地獄奴隸",78],["深紅飛龍",78],["特提斯",78],["闇黑君王",78,1]],"k":0.65,"cat":"wild","bg":"黑暗妖精聖地"},"giran_jungle":{"t":"密林地帶","region":"giran","src":556,"mobs":[["邪惡的夏洛伯",63],["奇異鸚鵡",65],["蜥蜴",65],["優卡",68],["米卡",68],["邪惡的楊果里恩",68],["卡伊拉",70],["變形怪",70],["布萊德",72],["艾托",74]],"k":0.65,"cat":"wild","bg":"森林"},"gludin_cemetery":{"t":"墓園","region":"gludin","src":481,"mobs":[["士兵的怨靈",20],["怨靈(男)",22],["怨靈(女)",25],["哈蒙將軍的怨靈",35,1]],"k":0.6,"cat":"wild","bg":"古魯丁"},"underworld_path":{"t":"海底隧道","region":"gludin","src":14,"mobs":[["人形殭屍",57],["怪手",78]],"k":0.35,"cat":"dungeon","bg":"地下通道1樓"},"death_ruin":{"t":"死亡廢墟","region":"gludin","src":558,"mobs":[["人形殭屍",57],["骷髏弓箭手",58],["骷髏斧手",58],["骷髏槍兵",58],["史巴托",59],["食屍鬼",59],["食人妖精",60],["食人妖精王",62],["亡者的監督官",83,1]],"k":0.27,"cat":"wild","bg":"艾爾摩"},"deceased_tomb":{"t":"亡者之墓","region":"gludin","src":559,"mobs":[["人形殭屍",57],["骷髏弓箭手",58],["骷髏斧手",58],["骷髏槍兵",58],["史巴托",59],["食屍鬼",59],["死神",60],["黑騎士",63],["黑騎士隊長",83,1]],"k":0.27,"cat":"dungeon","bg":"古代巨人之墓"},"golem_lab":{"t":"高崙研究所","region":"heine","src":555,"mobs":[["怪手(高崙研究所)",85],["牛人高崙",85],["高崙守護者(石頭)",85],["高崙守護者(紅)",85],["高崙守護者(藍)",85],["高崙守護者(黃)",85],["泰坦高崙",93,1]],"k":0.8,"cat":"dungeon","bg":"黑魔法研究室"},"oren_dwarf_village":{"t":"侏儒部落","region":"oren","src":246,"mobs":[["精銳 侏儒弓手",70],["精銳 侏儒劍士",72],["精銳 侏儒槍兵",72],["精銳 侏儒斧頭兵",73],["精銳 侏儒咒術師",74],["精銳 侏儒將軍",75]],"k":0.7,"cat":"wild","bg":"歐瑞雪原"},"icequeen_palace":{"t":"冰之女王的宮殿","region":"oren","src":570,"mobs":[["冰之女王禁衛兵(弓)",60],["冰之女王禁衛兵(矛)",60],["冷冽的 冰人",60],["冷冽的 冰石高崙",60],["冷冽的 毒蠍",60],["冰魔",55,1],["冰之女王",70,1]],"k":0.9,"cat":"dungeon","bg":"水晶洞穴"},"ivory_yahee":{"t":"象牙塔(火焰之影)","region":"oren","src":549,"mobs":[["密密",60],["活鎧甲(劍)",60],["紙人",60],["閃電球",61],["果凍怪",62],["死亡之劍",62],["活鎧甲(盾牌)",62],["石頭高崙",62],["象牙塔鋼鐵高崙",65]],"k":0.85,"cat":"dungeon","bg":"象牙塔深層"},"shadow_temple_1":{"t":"暗影神殿1樓","region":"oren","src":369,"mobs":[["混沌的司祭(槍兵)",74],["混沌的司祭(空兵)",78],["混沌的司祭(騎兵)",79],["混沌",78,1]],"k":0.7,"cat":"dungeon","bg":"暗影神殿"},"shadow_temple_2":{"t":"暗影神殿2樓","region":"oren","src":370,"mobs":[["混沌的司祭(槍兵)",74],["死亡的司祭(小惡魔)",80],["死亡的司祭(巴列斯)",80],["死亡的司祭(巴風特)",80],["死亡的司祭(思克巴)",80],["死亡的司祭(惡魔)",80],["死亡",79,1]],"k":0.7,"cat":"dungeon","bg":"暗影神殿"},"shadow_temple_3":{"t":"暗影神殿3樓","region":"oren","src":371,"mobs":[["火焰之影親衛兵(小惡魔)",85],["火焰之影親衛兵(巴列斯)",85],["火焰之影親衛兵(巴風特)",85],["火焰之影親衛兵(思克巴)",85],["火焰之影親衛兵(惡魔)",85],["火焰之影親衛兵(槍兵)",85],["火焰之影親衛兵(空兵)",85],["火焰之影親衛兵(騎兵)",85],["火焰之影",89,1]],"k":0.7,"cat":"dungeon","bg":"暗影神殿"},"ti_north":{"t":"北島","region":"talkingisland","src":562,"mobs":[["狼人",50],["侏儒弓手",51],["侏儒劍士",52],["侏儒槍兵",53],["遊走的幽靈(紅)",53],["遊走的幽靈(綠)",53],["侏儒咒術師",54],["萊肯",55],["石頭高崙",57]],"k":0.25,"cat":"wild","bg":"說話之島周邊"},"ti_orc_village":{"t":"妖魔部落","region":"talkingisland","src":563,"mobs":[["妖魔",53],["妖魔弓箭手",53],["妖魔槍兵",55],["妖魔殭屍",55],["妖魔鬥士",55],["漂浮之眼",55],["妖魔法師",56],["石頭高崙",57],["長者",60]],"k":0.25,"cat":"wild","bg":"說話之島周邊"},"spider_forest":{"t":"蜘蛛森林","region":"talkingisland","src":564,"mobs":[["妖魔",53],["妖魔弓箭手",53],["遊走的幽靈(紅)",53],["遊走的幽靈(綠)",53],["妖魔槍兵",55],["妖魔鬥士",55],["妖魔法師",56],["夏洛伯",58],["楊果里恩",63],["阿勒尼亞",85,1]],"k":0.3,"cat":"wild","bg":"說話之島周邊"},"bk_outpost":{"t":"黑騎士前哨基地","region":"talkingisland","src":565,"mobs":[["漂浮之眼",55],["長者",60],["魔狼",60],["叛徒 長者",62],["黑騎士",63],["精英黑騎士",82],["克特",88,1]],"k":0.4,"cat":"wild","bg":"說話之島周邊"},"windwood_wasteland":{"t":"荒地","region":"windwood","src":566,"mobs":[["漂浮之眼",55],["石頭高崙",57],["蜥蜴人",62],["格利芬",63]],"k":0.5,"cat":"wild","bg":"沙漠"},"training_dg1":{"t":"修練地監1樓","region":"windwood","src":25,"mobs":[["狼人",50],["萊肯",55],["蜥蜴人",62],["邪惡的高崙",66],["翼魔",75]],"k":0.7,"cat":"dungeon","bg":"地監"},"training_dg2":{"t":"修練地監2樓","region":"windwood","src":26,"mobs":[["邪惡的高崙",66],["邪惡的食人妖精",68],["邪惡的食人妖精首領",72],["地獄犬",75],["翼魔",75]],"k":0.7,"cat":"dungeon","bg":"地監"},"training_dg3":{"t":"修練地監3樓","region":"windwood","src":27,"mobs":[["邪惡的食人妖精首領",72],["翼魔",75],["邪惡的黑騎士",75],["漆黑的食人妖精",76],["漆黑的地獄犬",79],["安普法師",63,1],["黑騎士隊長",83,1]],"k":0.7,"cat":"dungeon","bg":"地監深層"},"training_dg4":{"t":"修練地監4樓","region":"windwood","src":28,"mobs":[["翼魔",75],["邪惡的黑騎士",75],["漆黑的食人妖精",76],["漆黑的地獄犬",79],["漆黑的食人妖精王",82],["安普法師",63,1],["尿尿小童",75,1],["奇美拉爾德",83,1]],"k":0.7,"cat":"dungeon","bg":"地監深層"},"desire_cave":{"t":"慾望洞穴","region":"windwood","src":450,"mobs":[["小惡魔",74],["土之守護者",76],["水之守護者",76],["火之守護者",76],["風之守護者",76]],"k":0.75,"cat":"dungeon","bg":"洞窟"},"desire_water":{"t":"水之領域","region":"windwood","src":397,"mobs":[["水之守護者",76],["小狄高",77],["狄高",80,1]],"k":0.75,"cat":"dungeon","bg":"洞窟"},"desire_fire":{"t":"火之領域","region":"windwood","src":398,"mobs":[["火之守護者",76],["小安加斯",77],["安加斯",80,1]],"k":0.75,"cat":"dungeon","bg":"洞窟"},"desire_earth":{"t":"地之領域","region":"windwood","src":399,"mobs":[["土之守護者",76],["諾納",79,1]],"k":0.75,"cat":"dungeon","bg":"洞窟"},"desire_wind":{"t":"風之領域","region":"windwood","src":400,"mobs":[["風之守護者",76],["小巴薩斯",77],["巴薩斯",80,1]],"k":0.75,"cat":"dungeon","bg":"洞窟"},"barlog_room":{"t":"炎魔房間","region":"windwood","src":401,"mobs":[["炎魔",89,1]],"k":0.9,"cat":"dungeon","bg":"炎魔謁見所"},"demon_lab_1":{"t":"魔族實驗室","region":"windwood","src":578,"mobs":[["惡魔實驗體(黑暗安特)",35],["惡魔實驗體(熔岩高崙)",40],["惡魔實驗體(食腐獸)",40],["惡魔實驗體(魔狼)",40],["惡魔實驗體(史萊姆)",45],["惡魔實驗體(深淵之花)",45],["惡魔實驗體(提卡爾 薩德泥偶)",50],["惡魔實驗體(深淵火靈)",55],["惡魔實驗體(小惡魔)",60],["秘密實驗室警備隊(槍兵)",75],["秘密實驗室警備隊(空兵)",76],["秘密實驗室騎兵",77]],"k":0.8,"cat":"dungeon","bg":"黑魔法研究室"},"demon_lab_2":{"t":"魔族實驗室2樓","region":"windwood","src":579,"mobs":[["變異海星",80],["變異蜥蜴",80],["變異觸鬚人",80],["實驗變異怪(咆哮翼魔)",85],["實驗變異怪(水晶惡魔)",85],["實驗變異怪(蝦蟹異魔)",85],["可疑的魔族史勒夫",85,1],["變異實驗體",89,1]],"k":0.85,"cat":"dungeon","bg":"黑魔法研究室"},"ship_grave":{"t":"船舶之墓","region":"burningwillow","src":392,"mobs":[["惡靈召喚物",30],["深海殭屍",32],["深海穴居人",32],["隱藏的深海穴居人",32],["深海食屍鬼",36],["深海巨大鱷魚",38],["船舶之墓殭屍(男)",38],["船舶之墓殭屍(女)",40],["惡靈",45],["隱藏的半魚人",45]],"k":0.9,"cat":"wild","bg":"海賊島"},"abyss_lake":{"t":"地底湖","region":"burningwillow","src":285,"mobs":[["地底蟹人",30],["地底巨王蟲",34],["地底蜥蜴人",35],["地底蛇蠍",36],["地底魔蠍",36],["地底多眼怪",40],["地底巨王龜",40],["地底伊萊克頓",44],["騎士哈達",50],["須曼",80,1]],"k":0.9,"cat":"dungeon","bg":"洞窟"},"dom_tower_1":{"t":"支配者傲慢之塔1樓","region":"domtower","dom":true,"src":95,"mobs":[["歪曲的亞力安",70],["歪曲的楊果里恩",70],["歪曲的奇美拉",71],["歪曲的梅杜莎",72],["歪曲的蛇女",72],["歪曲的吉安尼",75,1],["鐮刀死神的監視者",76,1],["歪曲的潔尼斯女王",77,1]],"k":1,"cat":"dungeon","bg":"傲慢之塔"},"dom_tower_2":{"t":"支配者傲慢之塔2樓","region":"domtower","dom":true,"src":96,"mobs":[["不幸的密密",71],["不幸的魔狼",71],["不幸的多眼怪",72],["不幸的死亡之劍",72],["不幸的思克巴",73],["不幸的史塔伯洛",75,1],["鐮刀死神的監視者",76,1],["不幸的幻象眼魔",78,1]],"k":1,"cat":"dungeon","bg":"傲慢之塔"},"dom_tower_3":{"t":"支配者傲慢之塔3樓","region":"domtower","dom":true,"src":97,"mobs":[["恐怖的火炎蛋",71],["恐怖的地獄犬",72],["恐怖的夢魘",73],["恐怖的小惡魔",73],["恐怖的伊弗利特",75],["恐怖的阿卡林",76,1],["恐怖的阿葛妮",76],["鐮刀死神的監視者",76,1],["恐怖的吸血鬼",79,1]],"k":1,"cat":"dungeon","bg":"傲慢之塔"},"dom_tower_4":{"t":"支配者傲慢之塔4樓","region":"domtower","dom":true,"src":98,"mobs":[["死亡的人形殭屍",71],["死亡的魯肯",71,1],["死亡的史巴托",72],["死亡的骷髏斧手",73],["死亡的骷髏神射手",73],["死亡的骷髏近衛兵",73],["鐮刀死神的監視者",76,1],["死亡的殭屍王",80,1]],"k":1,"cat":"dungeon","bg":"傲慢之塔"},"dom_tower_5":{"t":"支配者傲慢之塔5樓","region":"domtower","dom":true,"src":99,"mobs":[["地獄的靈魂",73],["地獄的靈魂(大型)",73],["地獄的巴博亞",74,1],["地獄的魔法師",74],["地獄的鋼鐵高崙",75],["鐮刀死神的監視者",76,1],["地獄的幼龍",77],["地獄的骨龍",77],["地獄的黑豹",81,1]],"k":1,"cat":"dungeon","bg":"傲慢之塔"},"dom_tower_6":{"t":"支配者傲慢之塔6樓","region":"domtower","dom":true,"src":100,"mobs":[["不死的食屍鬼",74],["不死的艾爾摩兵士",76],["鐮刀死神的監視者",76,1],["不死的艾爾摩魔法師",77],["不死的凱伊瑟",78,1],["不死的艾爾摩將軍",78],["不死的木乃伊王",82,1]],"k":1,"cat":"dungeon","bg":"傲慢之塔"},"dom_tower_7":{"t":"支配者傲慢之塔7樓","region":"domtower","dom":true,"src":101,"mobs":[["殘忍的萊肯",75],["殘忍的冰原老虎",76],["鐮刀死神的監視者",76,1],["殘忍的烈炎獸",77],["殘忍的康恩德",78,1],["殘忍的阿西塔基奧",78],["殘忍的艾莉絲",83,1]],"k":1,"cat":"dungeon","bg":"傲慢之塔"},"dom_tower_8":{"t":"支配者傲慢之塔8樓","region":"domtower","dom":true,"src":102,"mobs":[["鐮刀死神的監視者",76,1],["黑暗的火焰弓箭手",77],["黑暗的火焰戰士",77],["黑暗的黑騎士",78],["黑暗的思克巴女皇",79],["黑暗的潔西",79,1],["黑暗的騎士范德",83,1]],"k":1,"cat":"dungeon","bg":"傲慢之塔"},"dom_tower_9":{"t":"支配者傲慢之塔9樓","region":"domtower","dom":true,"src":103,"mobs":[["鐮刀死神的監視者",76,1],["不滅的骷髏弓箭手",79],["不滅的骷髏戰士",80],["不滅的骷髏近衛兵",81],["不滅的拉庫卡",83,1],["不滅的骷髏騎士",83],["不滅的巫妖",84,1]],"k":1,"cat":"dungeon","bg":"傲慢之塔"},"dom_tower_10":{"t":"支配者傲慢之塔10樓","region":"domtower","dom":true,"src":104,"mobs":[["鐮刀死神的監視者",76,1],["傲慢的阿西塔基奧",82],["傲慢的思克巴女皇",83],["傲慢的利維坦",84],["傲慢的奧馬爾",84,1],["傲慢的烏格奴斯",84,1],["傲慢的阿斯摩太",84]],"k":1,"cat":"dungeon","bg":"傲慢之塔"},"dom_tower_top":{"t":"支配者傲慢之塔頂樓","region":"domtower","dom":true,"src":105,"mobs":[["鐮刀死神的監視者",76,1],["潔尼斯女王",83],["幻象眼魔",84],["吸血鬼",85],["殭屍王",86],["黑豹",86],["木乃伊王",87],["艾莉絲",87],["騎士范德",88],["巫妖",89],["烏格奴斯",89],["邪惡的鐮刀死神",89,1]],"k":1,"cat":"dungeon","bg":"傲慢之塔"}};

}catch(e){try{console.error("[pack] afk-maps-data.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-maps.js */
/* ==========================================================================
 * afk-maps.js — 地圖補齊（資料來源：天堂透視鏡 www.ttmi.me 地點怪物清單，玩家 2026-10-22 指定）
 *
 * 37 張新地圖（清單與怪物見 data/ttmi-maps.json → afk-maps-data.js），依所在地區放進地圖選單：
 *   亞丁：亞丁地區、風龍棲息地　龍之谷：龍之谷地監7樓　奇岩：強盜出沒地、獨眼巨人出沒地、闇龍的傷痕、密林地帶
 *   古魯丁：墓園、海底隧道、死亡廢墟、亡者之墓　海音：高崙研究所
 *   歐瑞：侏儒部落、冰之女王的宮殿、象牙塔(火焰之影)、暗影神殿1~3樓
 *   說話之島：北島、妖魔部落、蜘蛛森林、黑騎士前哨基地
 *   風木：荒地、修練地監1~4樓、慾望洞穴、水／火／地／風之領域、炎魔房間、魔族實驗室1~2樓
 *   燃柳（海賊島）：船舶之墓、地底湖
 * 怪物：
 *   ‧遊戲已有的同名怪物直接沿用（數值、動畫、掉落都不變）
 *   ‧沒有的怪物用「外型相近的既有怪物」當樣板：借用它的動畫與掉落，數值依等級比例換算
 *   ‧透視鏡的等級是重製版的；每張地圖用一個係數換成本作的等級帶（例如死亡廢墟、說話之島北邊維持原作低等級區）
 *   ‧首領：透視鏡標為首領的，數值另外加強
 * 支配者傲慢之塔（2026-10-22）：透視鏡新版傲慢之塔 1~10 樓＋頂樓（11 張），在地圖選單獨立一組、卡片也獨立一區；
 *   怪物全部新做（不沿用舊 100 樓傲慢之塔的怪），名稱跟既有怪物撞名的加「(支配)」。
 * 卡片：新地圖的怪併進原本所屬地區（歐瑞、亞丁、奇岩…）。
 * 透視鏡上沒有列怪物的地點（魔法師研究所、伊娃神殿、奇怪的村落、妖魔內城、隱藏之港、天空之園、屍魂塔等）沒有加。
 * ========================================================================== */
(function () {
  'use strict';
  var HD_ONLY = { '黑暗妖精聖地': 1 };   // 只有 1920×1080 版的背景
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('maps')) return;
  var DATA = window.__AFK_TTMI_MAPS;
  if (!DATA || typeof DB === 'undefined' || typeof MAP_CATEGORIES === 'undefined' || typeof MAP_REGIONS === 'undefined') { console.warn('[AFK-maps] 缺資料，略過'); return; }

  // 新怪物 → 樣板（既有怪物名）
  var TPL = {
    '蜥蜴': '邪惡蜥蜴', '森林老虎': '冰原老虎', '蜥蜴人劍士': '蜥蜴人', '蜥蜴人戰士': '蜥蜴人', '蜥蜴人魔法師': '邪惡蜥蜴', '卡爾克': '獨眼巨人',
    '毒殺人蜂': '夢幻之島殺人蜂', '佩利克': '格利芬', '菲爾菲爾': '哈維', '泥龍(風)': '大地荒龍', '荒龍(風)': '大地荒龍', '藍哈維': '哈維', '瑪依奴': '蜥蜴人',
    '風龍的謝托雷': '飛龍', '風龍的守護者': '翼龍', '瑪依奴夏門': '邪惡蜥蜴', '恐怖的林德拜爾': '林德拜爾',
    '地龍的莫妮亞': '莫妮亞', '泥龍(地)': '大地荒龍', '荒龍(地)': '大地荒龍', '地龍的精英兵': '巨人戰士', '恐怖的安塔瑞斯': '安塔瑞斯',
    '強盜狙擊手': '強盜', '強盜(刀)': '強盜', '強盜(釘錘)': '強盜', '強盜游擊隊長': '強盜',
    '艾多倫': '巨人', '安普': '安普長老', '深淵之花': '爆彈花', '深紅飛龍': '飛龍',
    '邪惡的夏洛伯': '夏洛伯', '優卡': '提卡爾艾庫尤卡(藍)', '米卡': '提卡爾艾庫尤卡(白)', '邪惡的楊果里恩': '變種楊果里恩', '卡伊拉': '提卡爾艾庫卡伊拉(藍)', '布萊德': '提卡爾艾庫巴拉', '艾托': '提卡爾艾庫艾托',
    '士兵的怨靈': '鬼魂', '怨靈(男)': '鬼魂', '怨靈(女)': '紅鬼魂', '哈蒙將軍的怨靈': '象牙塔惡靈',
    '亡者的監督官': '死神', '黑騎士隊長': '暗黑黑騎士',
    '怪手(高崙研究所)': '怪手', '牛人高崙': '鋼鐵高崙', '高崙守護者(石頭)': '石頭高崙', '高崙守護者(紅)': '熔岩高崙', '高崙守護者(藍)': '冰石高崙', '高崙守護者(黃)': '鋼鐵高崙', '泰坦高崙': '恐怖的鋼鐵高崙',
    '精銳 侏儒弓手': '侏儒戰士', '精銳 侏儒劍士': '侏儒戰士', '精銳 侏儒槍兵': '侏儒戰士', '精銳 侏儒斧頭兵': '侏儒戰士', '精銳 侏儒咒術師': '侏儒', '精銳 侏儒將軍': '侏儒戰士',
    '冰之女王禁衛兵(弓)': '冰人', '冰之女王禁衛兵(矛)': '冰人', '冷冽的 冰人': '冰人', '冷冽的 冰石高崙': '冰石高崙', '冷冽的 毒蠍': '毒蠍',
    '活鎧甲(劍)': '活鎧甲', '活鎧甲(盾牌)': '活鎧甲', '閃電球': '象牙塔閃電球', '果凍怪': '象牙塔果凍怪',
    '混沌的司祭(槍兵)': '混沌的司祭(野獸)', '混沌的司祭(空兵)': '混沌的司祭(飛翼)', '混沌的司祭(騎兵)': '混沌的司祭(野獸)',
    '死亡的司祭(小惡魔)': '死亡的司祭(思克巴)', '死亡的司祭(巴列斯)': '死亡的司祭(巴風特)', '死亡的司祭(惡魔)': '死亡的司祭(巴風特)',
    '火焰之影親衛兵(小惡魔)': '火焰之影親衛隊(巴風特)', '火焰之影親衛兵(巴列斯)': '火焰之影親衛隊(巴風特)', '火焰之影親衛兵(巴風特)': '火焰之影親衛隊(巴風特)', '火焰之影親衛兵(思克巴)': '火焰之影親衛隊(巴風特)',
    '火焰之影親衛兵(惡魔)': '火焰之影親衛隊(巴風特)', '火焰之影親衛兵(槍兵)': '混沌的司祭(野獸)', '火焰之影親衛兵(空兵)': '混沌的司祭(飛翼)', '火焰之影親衛兵(騎兵)': '混沌的司祭(野獸)', '火焰之影': '象牙塔炎魔之影',
    '侏儒弓手': '侏儒', '侏儒劍士': '侏儒戰士', '侏儒槍兵': '侏儒戰士', '侏儒咒術師': '侏儒', '遊走的幽靈(紅)': '紅鬼魂', '遊走的幽靈(綠)': '鬼魂',
    '妖魔槍兵': '妖魔鬥士', '長者': '長老', '阿勒尼亞': '夏洛伯', '叛徒 長者': '長老', '精英黑騎士': '暗黑黑騎士',
    '邪惡的高崙': '熔岩高崙', '翼魔': '象牙塔翼魔', '邪惡的食人妖精': '食人妖精', '邪惡的食人妖精首領': '食人妖精王', '邪惡的黑騎士': '暗黑黑騎士', '漆黑的食人妖精': '食人妖精',
    '漆黑的地獄犬': '恐怖的地獄犬', '安普法師': '巫師', '漆黑的食人妖精王': '食人妖精王', '尿尿小童': '小惡魔', '奇美拉爾德': '奇美拉',
    '土之守護者': '地元素守護者', '水之守護者': '水元素守護者', '火之守護者': '火元素守護者', '風之守護者': '風元素守護者',
    '小狄高': '水靈之主', '狄高': '深淵水靈', '小安加斯': '火靈之主', '安加斯': '深淵火靈', '諾納': '深淵地靈', '小巴薩斯': '風靈之主', '巴薩斯': '深淵風靈', '炎魔': '炎魔的分身',
    '惡魔實驗體(黑暗安特)': '污染的安特', '惡魔實驗體(熔岩高崙)': '熔岩高崙', '惡魔實驗體(食腐獸)': '食腐獸', '惡魔實驗體(魔狼)': '魔狼', '惡魔實驗體(史萊姆)': '象牙塔果凍怪',
    '惡魔實驗體(深淵之花)': '爆彈花', '惡魔實驗體(提卡爾 薩德泥偶)': '提卡爾薩德泥偶', '惡魔實驗體(深淵火靈)': '深淵火靈', '惡魔實驗體(小惡魔)': '小惡魔',
    '秘密實驗室警備隊(槍兵)': '拉斯塔巴德近衛隊', '秘密實驗室警備隊(空兵)': '混沌的司祭(飛翼)', '秘密實驗室騎兵': '魂騎士',
    '變異海星': '海星', '變異蜥蜴': '邪惡蜥蜴', '變異觸鬚人': '穴居人', '實驗變異怪(咆哮翼魔)': '象牙塔翼魔', '實驗變異怪(水晶惡魔)': '象牙塔惡魔之影', '實驗變異怪(蝦蟹異魔)': '蟹人', '可疑的魔族史勒夫': '暗殺軍王史雷佛',
    '惡靈召喚物': '鬼魂', '深海殭屍': '人形殭屍', '深海穴居人': '穴居人', '隱藏的深海穴居人': '穴居人', '深海食屍鬼': '食屍鬼', '深海巨大鱷魚': '巨大鱷魚',
    '船舶之墓殭屍(男)': '人形殭屍', '船舶之墓殭屍(女)': '人形殭屍', '惡靈': '象牙塔惡靈', '隱藏的半魚人': '人魚',
    '地底蟹人': '蟹人', '地底巨王蟲': '巨蟻', '地底蜥蜴人': '蜥蜴人', '地底蛇蠍': '毒蠍', '地底魔蠍': '毒蠍', '地底多眼怪': '多眼怪', '地底巨王龜': '龍龜', '地底伊萊克頓': '伊萊克頓', '騎士哈達': '魂騎士', '須曼': '深淵之主'
  };
  // 支配者傲慢之塔（新版傲慢之塔 1~10 樓＋頂樓）：一律做成新怪，與舊傲慢之塔（100 樓）分開；名稱撞到既有怪物時加「(支配)」
  var TPL_DOM = {
    '鐮刀死神的監視者': '死神', '歪曲的亞力安': '亞力安', '歪曲的楊果里恩': '變種楊果里恩', '歪曲的奇美拉': '奇美拉', '歪曲的梅杜莎': '梅杜莎', '歪曲的蛇女': '變種蛇女', '歪曲的吉安尼': '奇美拉', '歪曲的潔尼斯女王': '扭曲的潔尼斯女王',
    '不幸的密密': '邪惡密密', '不幸的魔狼': '魔狼', '不幸的多眼怪': '邪惡多眼怪', '不幸的死亡之劍': '死亡之劍', '不幸的思克巴': '思克巴', '不幸的史塔伯洛': '小幻象眼魔', '不幸的幻象眼魔': '不幸的幻象眼魔',
    '恐怖的火炎蛋': '火炎蛋', '恐怖的地獄犬': '恐怖的地獄犬', '恐怖的夢魘': '恐怖夢魘', '恐怖的小惡魔': '小惡魔', '恐怖的伊弗利特': '恐怖的伊弗利特', '恐怖的阿卡林': '伊弗利特', '恐怖的阿葛妮': '恐怖的伊弗利特', '恐怖的吸血鬼': '恐怖的吸血鬼',
    '死亡的人形殭屍': '人形殭屍', '死亡的魯肯': '殘暴的史巴托', '死亡的史巴托': '殘暴的史巴托', '死亡的骷髏斧手': '骷髏斧手', '死亡的骷髏神射手': '殘暴的骷髏神射手', '死亡的骷髏近衛兵': '骷髏斧手', '死亡的殭屍王': '死亡的殭屍王',
    '地獄的靈魂': '火焰之靈魂(紅)', '地獄的靈魂(大型)': '火焰之靈魂(藍)', '地獄的巴博亞': '骨龍', '地獄的魔法師': '火焰之魔法師', '地獄的鋼鐵高崙': '恐怖的鋼鐵高崙', '地獄的幼龍': '幼龍', '地獄的骨龍': '骨龍', '地獄的黑豹': '地獄的黑豹',
    '不死的食屍鬼': '殘暴的食屍鬼', '不死的艾爾摩兵士': '受詛咒的艾爾摩將軍', '不死的艾爾摩魔法師': '受詛咒的艾爾摩將軍', '不死的凱伊瑟': '受詛咒的艾爾摩將軍', '不死的艾爾摩將軍': '受詛咒的艾爾摩將軍', '不死的木乃伊王': '不死的木乃伊王',
    '殘忍的萊肯': '暗黑萊肯', '殘忍的冰原老虎': '冷酷冰原老虎', '殘忍的烈炎獸': '火焰烈炎獸', '殘忍的康恩德': '冷酷冰原老虎', '殘忍的阿西塔基奧': '火焰阿西塔基奧', '殘忍的艾莉絲': '冷酷的艾莉絲',
    '黑暗的火焰弓箭手': '暗黑火焰弓箭手', '黑暗的火焰戰士': '暗黑火焰戰士', '黑暗的黑騎士': '暗黑黑騎士', '黑暗的思克巴女皇': '暗黑思克巴女皇', '黑暗的潔西': '暗黑思克巴女皇', '黑暗的騎士范德': '闇黑的騎士范德',
    '不滅的骷髏弓箭手': '殘暴的骷髏神射手', '不滅的骷髏戰士': '骷髏斧手', '不滅的骷髏近衛兵': '骷髏斧手', '不滅的拉庫卡': '殘暴的史巴托', '不滅的骷髏騎士': '暗黑黑騎士', '不滅的巫妖': '不滅的巫妖',
    '傲慢的阿西塔基奧': '火焰阿西塔基奧', '傲慢的思克巴女皇': '暗黑思克巴女皇', '傲慢的利維坦': '骨龍', '傲慢的奧馬爾': '闇黑的騎士范德', '傲慢的烏格奴斯': '不滅的巫妖', '傲慢的阿斯摩太': '暗黑思克巴女皇',
    '潔尼斯女王': '扭曲的潔尼斯女王', '幻象眼魔': '不幸的幻象眼魔', '吸血鬼': '恐怖的吸血鬼', '殭屍王': '死亡的殭屍王', '黑豹': '地獄的黑豹', '木乃伊王': '不死的木乃伊王', '艾莉絲': '冷酷的艾莉絲', '騎士范德': '闇黑的騎士范德', '巫妖': '不滅的巫妖', '烏格奴斯': '不滅的巫妖', '邪惡的鐮刀死神': '邪惡的鐮刀死神'
  };
  var byName = {};   // 名稱 → 第一個非攻城／血盟的 DB id
  Object.keys(DB.mobs).forEach(function (id) { var m = DB.mobs[id]; if (!m || m.siegeEnemy || m.pledgeEnemy) return; if (!byName[m.n]) byName[m.n] = id; });
  var round = function (x) { return Math.max(1, Math.round(x)); };
  var made = 0, missingTpl = [];
  var animCopy = function (n, t) {
    try {
      var target = (MOB_ANIM_ALIAS && MOB_ANIM_ALIAS[t]) || t;
      MOB_ANIM_ALIAS[n] = target;
      [MOB_ANIM_NAMES, MOB_ANIM_BAKED_SHADOW, MOB_SHADOW_TINT, MOB_ANIM_BIG, MOB_ANIM_SMALL, MOB_ANIM_SPRITE_SHADOW, MOB_ANIM_WEAPON_FX, MOB_ANIM_WEAPON_FX2, MOB_ANIM_8DIR].forEach(function (S) { try { if (S && S.has(t)) S.add(n); } catch (e) {} });
      [MOB_YLIFT, MOB_ANIM_DEATH_FX, MOB_ANIM_SKILL_FX].forEach(function (O) { try { if (O && O[t] != null && O[n] == null) O[n] = O[t]; } catch (e) {} });
    } catch (e) {}
  };
  var scaleMag = function (g, f) { if (!g) return g; var o = JSON.parse(JSON.stringify(g)); if (o.db != null) o.db = round(o.db * f); return o; };
  var newMob = function (name, lv, boss, tplName) {
    var tName = tplName || TPL[name], tid = tName && byName[tName], t = tid && DB.mobs[tid];
    if (!t) { missingTpl.push(name); return null; }
    var f = lv / Math.max(1, t.lv || 1), g = Math.pow(f, 1.6);
    var m = JSON.parse(JSON.stringify(t));
    delete m.img; m.n = name; m.lv = lv;
    m.hp = round((t.hp || 10) * g); m.exp = round((t.exp || 1) * g);
    m.goldMin = round((t.goldMin || 1) * f); m.goldMax = round((t.goldMax || 2) * f);
    m.db = round((t.db || 0) * f); m.hit = round((t.hit || 0) + (lv - (t.lv || 1)));
    m.ac = Math.round((t.ac || 0) - (lv - (t.lv || 1)) * 0.6); m.mr = Math.min(100, Math.max(0, Math.round((t.mr || 0) + (lv - (t.lv || 1)) * 0.5)));
    if (m.mag) m.mag = scaleMag(m.mag, f); if (m.mag2) m.mag2 = scaleMag(m.mag2, f);
    if (boss && !t.boss) { m.boss = true; m.hard = true; m.hp *= 6; m.exp *= 6; m.goldMin *= 5; m.goldMax *= 5; }
    if (!boss && t.boss) { m.boss = false; m.hard = false; m.hp = round(m.hp / 6); m.exp = round(m.exp / 6); }
    m.afkTtmi = true;
    var id = 'afk_ttmi_' + (++made);
    DB.mobs[id] = m; byName[name] = id;
    animCopy(name, tName);
    // 掉落：沿用樣板
    try { if (MOB_DROPS[tName] && !MOB_DROPS[name]) MOB_DROPS[name] = MOB_DROPS[tName].map(function (x) { return x.slice(); }); } catch (e) {}
    return id;
  };

  // 地圖選單：支配者傲慢之塔獨立一組，排在傲慢之塔後面
  if (!MAP_REGIONS.some(function (r) { return r.key === 'domtower'; })) {
    var ti = MAP_REGIONS.findIndex(function (r) { return r.key === 'tower'; });
    MAP_REGIONS.splice(ti >= 0 ? ti + 1 : MAP_REGIONS.length, 0, { key: 'domtower', label: '支配者傲慢之塔', maps: [] });
  }
  var REG = {}; MAP_REGIONS.forEach(function (r) { REG[r.key] = r; });
  var domIds = {};   // 支配者傲慢之塔：透視鏡名稱 → 新怪 id（跨樓層共用，例如鐮刀死神的監視者）
  var addedMaps = [];
  Object.keys(DATA).forEach(function (mapId) {
    if (mapId[0] === '_' || DB.maps[mapId]) return;
    var info = DATA[mapId], k = info.k || 1, ids = [];
    info.mobs.forEach(function (row) {
      var name = row[0], boss = !!row[2], id;
      if (info.dom) {
        id = domIds[name];
        if (!id) { var shown = byName[name] ? name + '(支配)' : name; id = newMob(shown, round(row[1] * k), boss, TPL_DOM[name]); if (id) { domIds[name] = id; DB.mobs[id].afkDomTower = true; } }
      } else {
        id = byName[name];
        if (!id) id = newMob(name, round(row[1] * k), boss);
      }
      if (id && ids.indexOf(id) < 0) ids.push(id);
    });
    if (!ids.length) return;
    DB.maps[mapId] = ids;
    var entry = { v: mapId, t: info.t, c: '#93c5fd' };
    (MAP_CATEGORIES[info.cat === 'dungeon' ? 'dungeon' : 'wild']).push(entry);
    if (REG[info.region]) {
      // 樓層地圖接在同系列前一層之後（玩家 2026-10-26：龍之谷地監7樓原本排在沉默洞穴周邊後面）
      var rm = REG[info.region].maps, fm = /^(.*?)(\d+)樓$/.exec(info.t), at = -1;
      if (fm) rm.forEach(function (x, i) { var m2 = /^(.*?)(\d+)樓$/.exec(x.t || ''); if (m2 && m2[1] === fm[1] && Number(m2[2]) < Number(fm[2])) at = i; });
      if (at >= 0) rm.splice(at + 1, 0, { v: mapId, t: info.t }); else rm.push({ v: mapId, t: info.t });
    }
    // 11-20 Ping：闇龍的傷痕沒有背景——「黑暗妖精聖地」只有 1920×1080 版（assets/area/ 底下沒有舊檔），直接指到新版
    try { if (info.bg) SPECIAL_AREA_BG[mapId] = HD_ONLY[info.bg] ? 'assets/area/1920x1080/' + info.bg + '.jpg' : 'assets/area/' + info.bg + '.jpg'; } catch (e) {}
    addedMaps.push(info.t);
  });
  // 變異實驗體搬到魔族實驗室 2 樓（afk-sets 原本暫放在黑魔法研究室）
  try { if (DB.maps.demon_lab_2 && DB.maps.dark_magic_lab) DB.maps.dark_magic_lab = DB.maps.dark_magic_lab.filter(function (id) { return id !== 'afk_boss_mutant'; }); } catch (e) {}
  // 火焰之影（暗影神殿 3 樓首領）掉火焰之影素材
  try { [['afk_mat_yh_head', 20], ['afk_mat_yh_tail', 20], ['afk_mat_yh_spine', 30], ['afk_mat_yh_wing', 50], ['afk_mat_yh_nail', 50]].forEach(function (r) { if (!DB.items[r[0]]) return; var a = MOB_DROPS['火焰之影'] = MOB_DROPS['火焰之影'] || []; if (!a.some(function (x) { return x[0] === r[0]; })) a.push(r); }); } catch (e) {}

  // ── 卡片收集（玩家 2026-10-22 改）──
  //   ‧新地圖的怪併進原本所屬地區（歐瑞、亞丁、奇岩…），不另開一組
  //   ‧反王肯恩、賽尼斯(首領) 併進傲慢之塔
  //   ‧支配者傲慢之塔獨立一個收集地區
  var cardRegions = [];
  try {
    if (typeof CARD_REGIONS !== 'undefined' && typeof CARD_MOB_INFO !== 'undefined' && typeof cardId === 'function') {
      var byRegion = {};
      Object.keys(DATA).forEach(function (mapId) { if (mapId[0] === '_' || !DB.maps[mapId] || !DATA[mapId].region) return; (byRegion[DATA[mapId].region] = byRegion[DATA[mapId].region] || []).push(mapId); });
      var extra = { tower: ['afk_boss_kenrauhel', 'afk_boss_cerenis'] };
      var regByKey = {}; CARD_REGIONS.forEach(function (r) { regByKey[r.key] = r; });
      // 支配者傲慢之塔：自己一個收集地區（加成：額外傷害，數值與傲慢之塔同一組）
      if (byRegion.domtower && !regByKey.domtower) {
        var dr = { key: 'domtower', name: '支配者傲慢之塔', stat: 'extraDmg', maps: byRegion.domtower.slice() };
        (function (b) { Object.defineProperty(dr, 'vals', { enumerable: true, get: function () { return (b && b.vals) || [1, 2, 3, 4, 5]; } }); })(regByKey.tower);
        var ti2 = CARD_REGIONS.findIndex(function (r) { return r.key === 'tower'; });
        CARD_REGIONS.splice(ti2 >= 0 ? ti2 + 1 : CARD_REGIONS.length, 0, dr); regByKey.domtower = dr;
        CARD_REGION_MOBS.domtower = [];
      }
      var lvOf = function (n) { var x = CARD_MOB_INFO[n]; return (x && x.mob && x.mob.lv) || 0; };
      Object.keys(byRegion).concat(Object.keys(extra)).forEach(function (rk) {
        var reg0 = regByKey[rk]; if (!reg0) return;
        var maps = byRegion[rk] || [], list = CARD_REGION_MOBS[rk] = CARD_REGION_MOBS[rk] || [], added = 0;
        var mapFor = rk === 'tower' ? 'pride_41_50' : null;
        var reg = function (id, mk) {
          var mob = DB.mobs[id]; if (!mob || !mob.n || mob.race === '血盟' || mob.race === '建築') return; var n = mob.n;
          if (!CARD_MOB_INFO[n]) CARD_MOB_INFO[n] = { id: id, mob: mob };
          if (list.indexOf(n) < 0) { list.push(n); added++; }
          (CARD_MOB_REGIONS[n] = CARD_MOB_REGIONS[n] || []); if (CARD_MOB_REGIONS[n].indexOf(rk) < 0) CARD_MOB_REGIONS[n].push(rk);
          (CARD_MOB_MAPS[n] = CARD_MOB_MAPS[n] || []); if (CARD_MOB_MAPS[n].indexOf(mk) < 0) CARD_MOB_MAPS[n].push(mk);
          CARD_TIERS.forEach(function (ct) {
            var cid = cardId(n, ct.t); if (DB.items[cid]) return;
            DB.items[cid] = { n: n + ' 的' + ct.sfx, type: 'misc', eff: 'card', cardTier: ct.t, cardMob: n, c: ct.col, img: ct.img, p: ct.price, gachaWeight: ct.weight,
              d: '怪物卡片。使用以在卡片收集冊中登錄「' + n + '」（' + ct.sfx + '效果）。' };
          });
        };
        maps.forEach(function (mk) {
          (DB.maps[mk] || []).forEach(function (id) { reg(id, mk); });
          try { _CARD_MAP_NAMES[mk] = DATA[mk].t; } catch (e) {}
          if (Array.isArray(reg0.maps) && reg0.maps.indexOf(mk) < 0) reg0.maps.push(mk);
        });
        (extra[rk] || []).forEach(function (id) { if (DB.mobs[id]) reg(id, mapFor); });
        list.sort(function (a, b) { return lvOf(a) - lvOf(b); });
        cardRegions.push(rk + ':+' + added);
      });
    }
  } catch (e) { console.warn('[AFK-maps] 卡片', e); }

  window.__afkMaps = { cardRegions: cardRegions, maps: addedMaps, newMobs: made, missingTpl: missingTpl };
  if (missingTpl.length) console.warn('[AFK-maps] 找不到樣板：', missingTpl.join('、'));
  console.log('[AFK-maps] 已啟用：新增 ' + addedMaps.length + ' 張地圖、' + made + ' 種怪物');
})();

}catch(e){try{console.error("[pack] afk-maps.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-hitstun.js */
/* ==========================================================================
 * afk-hitstun.js — 受擊硬直：理念加強＋平衡（玩家 2026-10-22 指定）
 *
 * 原本設計（天堂職業硬直）：被「直接命中」（物理／魔法，不含持續傷害）→ 下一次動作延後一段時間，
 * 長短依職業與變身而定；每個動作週期最多吃一次，避免被圍毆時完全鎖死。
 *
 * 加強（讓所有「動作」都一致吃硬直，像原作一樣）：
 *   ‧主手一般攻擊（原本就有）
 *   ‧副手攻擊（原本不受影響）→ 各自的週期各吃一次
 *   ‧自動施放的攻擊技能／攻擊魔法（原本不受影響）→ 冷卻延後，每次施放後才能再吃
 *   ‧傭兵：原本就是「下一次行動（攻擊或施法）」延後，保留
 * 平衡（目前環境攻速很快、王與群怪打得很密）：
 *   ‧每次硬直最多延後「該動作間隔的 40%」→ 被一直打時動作頻率最低約剩 71%，
 *     不會再出現攻速越快的角色被打到攻擊速度砍半的情況；攻速慢的角色照原本秒數吃滿
 *   ‧傭兵同樣套 40% 上限（需要核心補丁 33）
 *   ‧裝備的「硬直減免」照舊先扣
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('hitstun')) return;
  if (typeof window.applyPlayerHitstun !== 'function') { console.warn('[AFK-hitstun] 找不到 applyPlayerHitstun，略過'); return; }

  var CAP = 0.4;
  var S = function () { return (typeof state !== 'undefined' && state) ? state : null; };
  var capped = function (hs, interval) { return (interval > 0) ? Math.min(hs, interval * CAP) : hs; };

  window.applyPlayerHitstun = function () {
    var s = S(); if (!s || !player || player.dead) return;
    var hs = (player.d && player.d.hitstun) || 0;
    if (hs <= 0) return;
    // 主手
    if (!s._pStunCycle) {
      var iv = 0; try { iv = playerAttackIntervalTicks(true); } catch (e) {}
      s.pDmgTick = (s.pDmgTick || 0) - capped(hs, iv);
      s._pStunCycle = true;
    }
    // 副手（有裝副手武器時）
    if (!s._afkOffStun) {
      var ov = 0; try { ov = (typeof playerOffhandIntervalTicks === 'function') ? playerOffhandIntervalTicks(true) : 0; } catch (e) {}
      if (ov > 0) { s.pOffDmgTick = (Number(s.pOffDmgTick) || 0) - capped(hs, ov); s._afkOffStun = true; }
    }
    // 攻擊技能／攻擊魔法的自動施放
    if (!s._afkCastStun && player.cds) {
      var cv = 0; try { cv = (typeof castIntervalTicks === 'function') ? castIntervalTicks(player, false) : 0; } catch (e) {}
      player.cds.atkSk = Math.max(0, Number(player.cds.atkSk) || 0) + capped(hs, cv);
      s._afkCastStun = true;
    }
  };
  if (typeof window.dualWieldOffhandAttack === 'function') {
    var oOff = window.dualWieldOffhandAttack;
    window.dualWieldOffhandAttack = function () { var s = S(); if (s) s._afkOffStun = false; return oOff.apply(this, arguments); };
  }
  if (typeof window.castSkill === 'function') {
    var oCast = window.castSkill;
    window.castSkill = function () { var r = oCast.apply(this, arguments); if (r) { var s = S(); if (s) s._afkCastStun = false; } return r; };
  }
  // 傭兵：同樣最多延後行動間隔的 40%（核心補丁 33 呼叫）
  window.__afkHitstunFor = function (ally) {
    var hs = (ally && ally.d && ally.d.hitstun) || 0; if (hs <= 0) return 0;
    var iv = 0; try { iv = allyAttackIntervalTicks(ally, ally.statuses || {}); } catch (e) {}
    return capped(hs, iv);
  };

  window.__afkHitstun = { CAP: CAP };
  console.log('[AFK-hitstun] 已啟用：主手／副手／攻擊施法一致吃硬直，每次最多延後動作間隔的 40%');
})();

}catch(e){try{console.error("[pack] afk-hitstun.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-ringany.js */
/* ==========================================================================
 * afk-ringany.js — 控制戒指不用裝備（玩家 2026-10-22 指定）
 *   召喚控制戒指、傳送控制戒指、變形控制戒指：裝備中、放在背包、或存在倉庫（同模式共用倉庫）都會生效。
 *   傭兵的召喚術也吃得到（看你的背包／倉庫）。
 *   倉庫內容只在需要時讀，且 3 秒內重複查詢用快取（倉庫有變動時會自動清掉快取）。
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('ringany')) return;

  var cache = { at: 0, key: '', raw: '' };
  var whRaw = function () {
    try {
      var k = (typeof whKey === 'function') ? whKey() : null; if (!k) return '';
      var now = Date.now();
      if (cache.key === k && now - cache.at < 3000) return cache.raw;
      var raw = (typeof _lzGet === 'function') ? _lzGet(k) : localStorage.getItem(k);
      cache = { at: now, key: k, raw: raw || '' };
      return cache.raw;
    } catch (e) { return ''; }
  };
  var inWh = function (id) { var r = whRaw(); return !!r && r.indexOf('"' + id + '"') >= 0; };
  var inInv = function (id) { try { return !!(player && player.inv && player.inv.some(function (i) { return i && i.id === id && (i.cnt || 0) > 0; })); } catch (e) { return false; } };
  var has = function (id) { return inInv(id) || inWh(id); };
  window.__afkRingHas = has;

  // 倉庫有存取時清快取
  ['whDeposit', 'whWithdraw', 'whDepositAll', 'whWithdrawAll', 'saveWarehouse', '_whWrite'].forEach(function (fn) {
    var o = window[fn]; if (typeof o !== 'function') return;
    window[fn] = function () { cache.at = 0; try { return o.apply(this, arguments); } finally { cache.at = 0; } };
  });

  if (typeof window.hasPolyRing === 'function') {
    var oPoly = window.hasPolyRing;
    window.hasPolyRing = function () { return oPoly.apply(this, arguments) || has('acc_117'); };
  }
  if (typeof window.hasTeleportRing === 'function') {
    var oTp = window.hasTeleportRing;
    window.hasTeleportRing = function () { return oTp.apply(this, arguments) || has('acc_116'); };
  }
  if (typeof window.hasSummonCtrlRing === 'function') {
    var oSum = window.hasSummonCtrlRing;
    window.hasSummonCtrlRing = function () { return oSum.apply(this, arguments) || has('acc_summon_ctrl'); };
  }
  // 物品說明補一句
  try {
    ['acc_116', 'acc_117', 'acc_summon_ctrl'].forEach(function (id) { var d = DB.items[id]; if (d && d.d && d.d.indexOf('不用裝備') < 0) d.d += '（不用裝備：放在背包或倉庫就有效果）'; });
  } catch (e) {}

  console.log('[AFK-ringany] 已啟用：召喚／傳送／變形控制戒指放背包或倉庫即生效');
})();

}catch(e){try{console.error("[pack] afk-ringany.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-curves.js */
/* ============================================================================
 * afk-curves.js — 抗性曲線統一（玩家 2026-10-26 審查建議 8）
 *
 * 原本三套各寫各的：魔防（mrMult 分段算式）、屬性抗性（effResistPct：50 以下 1:1、以上每 5 點 +1%）、
 * 席琳夢域鏡的抗性新制（afk-resist 自己的端點表）。現在全部改成「一份表＋同一個內插函式」：
 *   AFK_CURVES.lerp(表, 值)：在相鄰兩個端點之間等比例內插；低於第一點取第一點、高於最後一點取最後一點
 *   AFK_CURVES.MR        魔防 → 魔法傷害通過率（數值與原本分段算式相同）
 *   AFK_CURVES.ELE_PCT   屬性抗性 → 有效減免 %（原本 50 以上每 5 點取整 +1%，改成連續；300 起 100%）
 *   AFK_CURVES.ELE_DREAM 席琳夢域鏡屬性抗性 → 受到傷害倍率（afk-resist 使用）
 *   AFK_CURVES.NONE_DREAM 席琳夢域鏡無屬性抗性門檻 → 受到傷害倍率（afk-resist 使用；門檻制，用 step）
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var lerp = function (pts, x) {
    x = Number(x) || 0;
    if (x <= pts[0][0]) return pts[0][1];
    for (var i = 1; i < pts.length; i++) if (x <= pts[i][0]) { var a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
    return pts[pts.length - 1][1];
  };
  var step = function (pts, x) { x = Number(x) || 0; var v = pts[0][1]; for (var i = 0; i < pts.length; i++) if (x >= pts[i][0]) v = pts[i][1]; return v; };
  var C = W.AFK_CURVES = {
    lerp: lerp, step: step,
    MR: [[0, 1], [100, 0.5], [200, 0.4], [400, 0.25], [600, 0.13], [800, 0.05], [1000, 0.01]],
    ELE_PCT: [[0, 0], [50, 50], [300, 100]],
    ELE_DREAM: [[0, 1.5], [50, 1.0], [100, 0.8], [150, 0.7], [200, 0.6], [250, 0.5], [300, 0.4], [400, 0.3], [500, 0.2], [600, 0.15], [700, 0.10], [800, 0.01]],
    NONE_DREAM: [[0, 1], [100, 0.99], [200, 0.97], [300, 0.95], [400, 0.93], [500, 0.90], [600, 0.85], [700, 0.80], [800, 0.75], [900, 0.70], [1000, 0.64]]
  };
  W.mrMult = function (mr) { return lerp(C.MR, Math.max(0, Number(mr) || 0)); };
  // 我方受到的魔法傷害（Ping 11-13 22:05）：魔防 2000 才剩 1%（原本 1000）；怪物的魔防照舊用 MR
  C.MR_TAKEN = C.MR.map(function (pt) { return [pt[0] * 2, pt[1]]; });
  W.mrMultTaken = function (mr) { return lerp(C.MR_TAKEN, Math.max(0, Number(mr) || 0)); };
  W.effResistPct = function (v) { return lerp(C.ELE_PCT, Math.max(0, Number(v) || 0)); };
  console.log('[AFK-curves] 已啟用：魔防／屬性抗性曲線統一（一份表、一個內插函式）');
})();

}catch(e){try{console.error("[pack] afk-curves.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-resist.js */
/* ==========================================================================
 * afk-resist.js — 抗性新制（玩家 2026-10-21 指定；需要核心補丁 31）
 *   2026-10-25：只在瘋狂席琳席琳夢域鏡有效，其他地方照原版抗性計算（百分比減傷 75% 上限照舊）
 *
 * 火／水／風／地屬性抗性（你、傭兵、怪物受到屬性傷害時都一樣）——中間依兩端點等比例內插：
 *   抗性    0 → 受到的屬性傷害 +50%      抗性  50 → 正常
 *   抗性  100 → 減傷 20%   150 → 30%   200 → 40%   250 → 50%   300 → 60%   400 → 70%   500 → 80%
 *   抗性上限 500；超出的部分面板顯示成「500(+X)」：
 *   500(+100) → 85%   500(+200) → 90%   500(+300) → 99%
 *   500(+500) → 屬性傷害免疫，改當成物理傷害計算（一般攻擊照物理流程；魔法改吃無屬性抗性的物理減傷）
 *
 * 無屬性抗性：減少受到的物理傷害，在整個傷害公式算完、百分比減傷特效（上限 75%）之後才套用：
 *   每 1 點減少 1 點傷害（最多算 500 點），另外依門檻再減百分比：
 *   100 → 1%   200 → 3%   300 → 5%   400 → 7%   500 → 10%
 *   500(+100) → 15%   500(+200) → 20%   500(+300) → 25%   500(+400) → 30%   500(+500) → 減 20% 再減 20%（共 36%）
 *   無屬性魔法照舊吃原本的無屬性抗性折減。
 *   百分比減傷特效（你和傭兵）合計上限 75%（核心補丁 31、32）。
 *
 * 滿抗轉物理（2026-11-04 03:14 玩家；子開關 res1000，預設開；經典模式照舊）：
 *   ‧火水風地抗性的總上限 800 → 1000（無屬性抗性 2026-11-05 起跟火水風地同一個上限）。你與傭兵都一樣（傭兵重算能力時也走這裡夾）。
 *   ‧抗性到 1000（滿抗）：那個屬性的傷害改當成物理傷害——不再吃屬性抗性，改吃防禦（AC 隨機減傷）、傷害減免等物理的減傷。
 *       席琳夢域鏡：原本就寫好的「1000 屬性免疫」（一般攻擊走純物理、魔法改吃無屬性抗性的物理減傷比例）現在打得到了。
 *       其他地方：原版曲線 300 起就是 100% 減傷；滿 1000 時改成倍率 1（物理），一般攻擊照物理流程、魔法照扣傷害減免與魔防。
 *   ‧1000 以下照原本的表／原版曲線，只是上限變高（夢域鏡 800～999 都是 −99%；原版 300～999 都是 −100%）。
 *   ‧2026-11-04（玩家）滿抗的代價改小：轉成物理、走完整條物理減傷後的傷害 P，只受 50%（P×0.5），另外回復 P×10% 的 HP（淨 40%）。
 *       你與傭兵、夢域鏡與其他地方都一樣。做法：抗性倍率被叫到（1000 起）時記下「這一下要轉換」，在受傷掛點 __afkTaken 的最外層（window load 後包）
 *       把那一下打五折＋回血（不算進百分比減傷 75% 上限）。外掛自己算的屬性傷害（夢域鏡房間、暗夢星迴究極魔法）傳第 4 參數 direct，直接回淨倍率 0.4。
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'res1000', parent: 'dreamhell', name: '屬性抗性上限 1000（滿抗轉物理）', group: '遊戲玩法', seal: true,
    desc: '火水風地抗性上限從 800 提高到 1000；抗性滿 1000 時，那個屬性的傷害改當物理、只受一半，另外回復 10%' });
  if (T && !T.enabled('resist')) return;
  // 經典模式照舊：傭兵重算能力時全域 player 暫時換成傭兵（_recomputingAlly），這時看最近一次的真正角色
  var lastReal = null;
  var realP = function () {
    try { if (typeof _recomputingAlly !== 'undefined' && _recomputingAlly && lastReal) return lastReal; } catch (e) {}
    var p = typeof player !== 'undefined' ? player : null;
    if (p && p.cls && !p._allyName) lastReal = p;
    return p;
  };
  var fullOn = function () { if (T && !T.enabled('res1000')) return false; var p = realP(); return !(p && p.classicMode); };

  var CAP = 500, IMMUNE = 1000;
  // 次元裂縫（Ping 11-07）：火水風地滿抗門檻 1000 → 2000（減傷曲線照新門檻等比例拉長）；無屬性維持 1000
  var riftOn = function () { try { return !!(window.__afkDimRiftOn && window.__afkDimRiftOn()); } catch (e) { return false; } };
  var IMM = function () { return riftOn() ? 2000 : IMMUNE; };
  var RIFT_K = 2;   // 測試可用 window.__afkRiftResK 覆寫
  var CONV = { take: 0.5, heal: 0.1 };   // 滿抗轉物理：只受 50%、回復 10%
  var ELE_KEY = { fire: 'resFire', water: 'resWater', wind: 'resWind', earth: 'resEarth' };
  // [抗性, 受到傷害倍率]
  var PTS = [[0, 1.5], [50, 1.0], [100, 0.8], [150, 0.7], [200, 0.6], [250, 0.5], [300, 0.4], [400, 0.3], [500, 0.2], [600, 0.15], [700, 0.10], [800, 0.01]];
  var eleFactor = function (v) {
    v = Math.max(0, Number(v) || 0);
    if (v >= PTS[PTS.length - 1][0]) return PTS[PTS.length - 1][1];
    for (var i = 1; i < PTS.length; i++) {
      if (v <= PTS[i][0]) { var a = PTS[i - 1], b = PTS[i]; return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]); }
    }
    return 1;
  };
  // 無屬性抗性的百分比部分 → 受到傷害倍率
  var nonePctMult = function (v) {
    v = Math.max(0, Number(v) || 0);
    if (v >= 1000) return 0.8 * 0.8;
    var tbl = [[900, 0.30], [800, 0.25], [700, 0.20], [600, 0.15], [500, 0.10], [400, 0.07], [300, 0.05], [200, 0.03], [100, 0.01]];
    for (var i = 0; i < tbl.length; i++) if (v >= tbl[i][0]) return 1 - tbl[i][1];
    return 1;
  };
  // 2026-10-26：曲線統一到 afk-curves（一份表、一個內插函式）
  if (window.AFK_CURVES) {
    var CV = window.AFK_CURVES;
    eleFactor = function (v) { return CV.lerp(CV.ELE_DREAM, Math.max(0, Number(v) || 0)); };
    nonePctMult = function (v) { return CV.step(CV.NONE_DREAM, Math.max(0, Number(v) || 0)); };
  }
  window.__afkEleFactor = eleFactor;
  window.__afkResFull = { on: function () { return fullOn(); }, IMMUNE: IMMUNE, CAP4_OLD: 800, CAP4_NEW: 1000, CONV: CONV, last: null };
  // 玩家 2026-10-25：抗性新制只在瘋狂席琳席琳夢域鏡有效；其他地方回到原版抗性（核心看不到這兩個掛點就走原本的算法）
  var dreamOn = function () { try { return !!(typeof player !== 'undefined' && player && player.sherineDream && player.sherineMad); } catch (e) { return false; } };
  // 滿抗轉物理（1000 起）：記下這一下，受傷掛點再打五折＋回血；direct＝外掛自己扣血的屬性傷害，直接回淨倍率
  var pend = null;
  var conv = function (d, isPhys, base, direct) {
    if (direct) return base * (CONV.take - CONV.heal);
    pend = { d: d, kind: isPhys ? 'phys' : 'magic', t: (typeof state !== 'undefined' && state) ? state.ticks : 0 };
    return base;
  };
  var eleMult = function (d, ele, isPhys, direct) {
    var key = ELE_KEY[ele]; if (!key || !d) return 1;
    var v = Number(d[key]) || 0;
    if (v >= IMM()) return conv(d, isPhys, isPhys ? 1 : nonePctMult(d.resNone), direct);   // 屬性免疫：一般攻擊當純物理；魔法改吃物理減傷
    return eleFactor(riftOn() ? v / (window.__afkRiftResK || RIFT_K) : v);
  };
  var noneRes = function (d, dmg) {
    if (!dreamOn()) return dmg;   // 席琳夢域鏡以外：物理不吃無屬性抗性（原版行為）；百分比減傷 75% 上限照舊
    if (!(dmg > 0) || !d) return dmg;
    var v = Number(d.resNone) || 0; if (v <= 0) return dmg;
    var out = Math.floor(dmg * nonePctMult(v)) - Math.min(CAP, Math.floor(v));
    return Math.max(1, out);
  };

  // 席琳夢域鏡以外（滿抗轉物理開著時）：1000 以下照原版 1 − 抗性換算%（夾 0～1）；1000 起倍率 1＝當物理算
  var eleMultOrig = function (d, ele, isPhys, direct) {
    var key = ELE_KEY[ele]; if (!key || !d) return 1;
    var v = Number(d[key]) || 0;
    if (v >= IMMUNE) return conv(d, isPhys, 1, direct);
    if (!v) return 1;
    var pct = typeof effResistPct === 'function' ? effResistPct(v) : v;
    return Math.max(0, Math.min(1, 1 - pct / 100));
  };
  Object.defineProperty(window, '__afkEleMult', { configurable: true, get: function () { return dreamOn() ? eleMult : (fullOn() ? eleMultOrig : undefined); }, set: function () {} });
  // 受傷掛點最外層：被記下的那一下（同一個人、同一個 tick、同一種傷害）只受 50%，另外回復轉換後傷害的 10%
  var installConv = function () {
    var o = window.__afkTaken; if (typeof o !== 'function' || o.__afkResConv) return;
    var w = function (ent, dmg, mob, kind) {
      var v = o.apply(this, arguments), p = pend; pend = null;
      try {
        if (!p || !ent || !(v > 0) || p.d !== ent.d || p.kind !== kind || p.t !== ((typeof state !== 'undefined' && state) ? state.ticks : 0)) return v;
        var take = Math.floor(v * CONV.take), heal = Math.floor(v * CONV.heal);
        if (heal > 0) { if (ent === player) player.hp += heal; else ent.curHp = (ent.curHp || 0) + heal; }   // 扣血前先加：扣完＝受 50%、回 10%（不會超過上限）
        window.__afkResFull.last = { raw: v, take: take, heal: heal };
        return take;
      } catch (e) { return v; }
    };
    w.__afkResConv = true; window.__afkTaken = w;
  };
  window.addEventListener('load', installConv);
  Object.defineProperty(window, '__afkNoneRes', { configurable: true, get: function () { return noneRes; }, set: function () {} });

  // 怪物也套同一張表（你和傭兵、召喚、寵物打怪物的屬性魔法）：抗性 0 的怪物受到屬性魔法 +50%
  //   核心 magicAttrDefense 回傳「減免比例」（0～1）→ 改回傳 1−倍率（可以是負的＝受傷增加）；
  //   magicDamageCoef 原本把它夾在 0～1，負的部分在外面補回去
  if (typeof window.magicAttrDefense === 'function') {
    var oMAD = window.magicAttrDefense;
    window.magicAttrDefense = function (target, ele) {
      var key = ELE_KEY[ele]; if (!key || !target || !dreamOn()) return oMAD.apply(this, arguments);
      var d = target.d || target, v = Number(d[key]) || 0;
      var fr = target === player || (player && (player.allies || []).indexOf(target) >= 0), rk = riftOn() && fr;
      var f = v >= (rk ? 2000 : IMMUNE) ? nonePctMult(d.resNone) : eleFactor(rk ? v / (window.__afkRiftResK || RIFT_K) : v);
      return 1 - f;
    };
  }
  if (typeof window.magicDamageCoef === 'function') {
    var oMDC = window.magicDamageCoef;
    window.magicDamageCoef = function (dStats, attrDefense, spellTier) {
      var r = oMDC.apply(this, arguments), a = Number(attrDefense) || 0;
      if (a < 0) r += (-a) * (spellTier == null ? 1 : (typeof magicTierMult === 'function' ? magicTierMult(spellTier) : 1));
      return r;
    };
  }

  // 能力面板：超過 500 顯示「500(+X)」
  if (typeof window._updateUIImpl === 'function') {
    var oUI = window._updateUIImpl;
    window._updateUIImpl = function () {
      var r = oUI.apply(this, arguments);
      try {
        var d = player && player.d; if (!d || !dreamOn()) return r;
        [['dt-resfire', 'resFire'], ['dt-reswater', 'resWater'], ['dt-reswind', 'resWind'], ['dt-researth', 'resEarth'], ['dt-resnone', 'resNone']].forEach(function (a) {
          var el = document.getElementById(a[0]), v = Math.round(d[a[1]] || 0); if (!el || v <= CAP) return;
          var t = CAP + '(+' + (v - CAP) + ')'; if (el.textContent !== t) el.textContent = t;
        });
      } catch (e) {}
      return r;
    };
  }

  // ── 抗性總上限（玩家 2026-10-25）：火水風地各最多 800、無屬性最多 300（所有來源加總後才夾）──
  //   2026-11-04：滿抗轉物理（res1000）開著時火水風地改成 1000
  //   2026-11-05 20:09（玩家）：無屬性抗性超過 300 也有效，上限跟火水風地一樣（800／1000）；席琳夢域鏡照無屬性的表（400→7%、500→10%、500(+X)…）
  var ELE4 = ['resFire', 'resWater', 'resWind', 'resEarth'], CAP4_OLD = 800, CAP4_NEW = 1000;
  var TOTAL_CAP = { resFire: CAP4_OLD, resWater: CAP4_OLD, resWind: CAP4_OLD, resEarth: CAP4_OLD, resNone: CAP4_OLD };
  window.__afkResCap = TOTAL_CAP;
  var clampRes = function () {
    try {
      var c4 = fullOn() ? CAP4_NEW : CAP4_OLD; ELE4.forEach(function (k) { TOTAL_CAP[k] = riftOn() ? 2000 : c4; }); TOTAL_CAP.resNone = c4;
      var d = typeof player !== 'undefined' && player && player.d; if (!d) return;
      for (var k in TOTAL_CAP) if ((Number(d[k]) || 0) > TOTAL_CAP[k]) { d['_raw_' + k] = d[k]; d[k] = TOTAL_CAP[k]; } else d['_raw_' + k] = d[k];
    } catch (e) {}
  };
  var installCap = function () {
    if (typeof window.recomputeStats !== 'function' || window.recomputeStats.__afkResCap) return;
    var oR = window.recomputeStats;
    window.recomputeStats = function () { var r = oR.apply(this, arguments); clampRes(); return r; };
    window.recomputeStats.__afkResCap = true;
  };
  installCap();
  window.addEventListener('load', function () { window.recomputeStats && (window.recomputeStats.__afkResCap = false); installCap(); });
  console.log('[AFK-resist] 已啟用：屬性抗性查表（0＝+50%、500＝-80%、溢出 +500 免疫）、無屬性抗性減物理傷害');
})();

}catch(e){try{console.error("[pack] afk-resist.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-dreamcost.js */
/* ==========================================================================
 * afk-dreamcost.js — 席琳夢域鏡的代價（玩家 2026-10-22 指定）；開關沿用 dreamhell
 *
 * 一、席琳夢域鏡（不論是否轉生、任何地區）
 *   ‧一般怪死亡：全隊每人扣最大 HP 1%（玩家 2026-10-24；原本的 5% 已移除），身上有魔法屏障的人不受影響
 *   ‧王死亡：全隊受到當前 HP 10% 真實傷害，並吸走你與傭兵當前 MP 的 10%
 *   ‧王登場的衝擊（最大 HP 10%／傳送控制戒指 15%）在 afk-dreamhell 的 bossEntryBlast
 *
 * 二、轉生後進入席琳夢域鏡
 *   ‧所有技能的 MP／HP 消耗 ×2（你與傭兵都一樣）
 *   ‧復活與召喚的代價（返生術 MP、召喚術／造屍術／召喚屬性精靈 MP、復活卷軸張數）再 ×2，
 *     例：召喚術 80 MP → 技能 ×2 → 復活 ×2 ＝ 320 MP；復活卷軸 1 張 → 2 張
 *     對象：傭兵、寵物、召喚物（你自己的原地復活不算）（城堡護衛是時間到自動復活，不用道具或法術，不受影響）
 *   ‧這場戰鬥（進入這張地圖後）累積死亡次數（傭兵、寵物、召喚物、城堡護衛倒下都算）：
 *       20 次 → 復活代價再 ×2；50、60、80、100 次各再 ×2（卷軸 2→4→8→16→32→64 張）
 *       （2026-11-03 10:22 改）倒下滿 100 次：這場戰鬥之後不能再復活（卷軸、耳環、返生術以外的復活法術、寵物都不行）。
 *       這個 100 次上限不論有沒有轉生都算，範圍是席琳夢域鏡、攻城戰、副本；倍率 ×2 仍只在轉生後的夢域鏡。
 *       （2026-11-04 03:14）終焉第一階層（已轉生的「席琳夢境」）與第二階層（「席琳幻影」）這兩場改成 30 次；其他地方照舊 100 次。
 *     換地圖、離開席琳夢域鏡、或你自己倒下（＝這場戰鬥結束）都歸零；你自己的原地復活照原本規則，不受倍率影響
 *   ‧用復活卷軸復活（你與傭兵）：HP 100% 復活，但吸走當前 MP 10%（寵物照原本規則）
 *
 * 三、寵物 MP 自然恢復：改吃你自己的面板「MP 恢復」（比寵物原本的高就用你的，寵物裝備加成照加；任何地區都有效）
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('dreamhell')) return;
  if (typeof DB === 'undefined' || typeof window.killMob !== 'function') return;

  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var dreamOn = function () { try { return !!(player && player.sherineDream && player.sherineMad); } catch (e) { return false; } };
  var reborn = function () { try { return !!(player && player.rebirth > 0); } catch (e) { return false; } };
  var active = function () { return dreamOn() && reborn(); };
  // 100 次上限的範圍：席琳夢域鏡（不論轉生）、攻城戰、副本（2026-11-03 10:22）
  var instanceMap = function () {
    try {
      var st = S(), c = (typeof mapState !== 'undefined' && mapState) ? String(mapState.current || '') : '';
      if (!c || /^town_/.test(c)) return false;
      if (st.riftRun || st.dreamStar || st._afkFinal) return true;
      var cat = typeof mapCategoryOf === 'function' ? mapCategoryOf(c) : '';
      if (cat === 'siege' || cat === 'special' || cat === 'rift') return true;
      return /^afk_|_nest|_lair$|^antharas_|^fafurion_|^valakas_|^lindvior_|king_.*room$/.test(c);
    } catch (e) { return false; }
  };
  var limitOn = function () { return dreamOn() || instanceMap(); };
  var clog = function (h, k) { try { if (!S().ff) logCombat(h, k || 'enemy'); } catch (e) {} };

  // ── 全隊扣 HP（真實傷害）──
  var teamHit = function (pct, why) {
    var hit = [];
    try {
      if (!player.dead) {
        var d0 = Math.floor(Math.max(0, player.hp || 0) * pct); if (d0 > 0) { player.hp -= d0; hit.push('你 ' + d0); }
        if (player.hp <= 0 && typeof killPlayer === 'function') killPlayer();
      }
      GiranPartyView.combatAllies().forEach(function (x) {
        if (!x || x._downed || !(x.curHp > 0)) return;
        var d = Math.floor(Math.max(0, x.curHp || 0) * pct); if (d <= 0) return; x.curHp -= d; hit.push((x._allyName || '傭兵') + ' ' + d);
        if (x.curHp <= 0) { x.curHp = 0; x._downed = true; x._reviveCd = 150; }
      });
      try {
        (typeof petsOutList === 'function' ? petsOutList() : []).forEach(function (pt) {
          if (!pt || pt._downed || !(pt.hp > 0)) return;
          var mh = typeof petMhpEff === 'function' ? petMhpEff(pt) : (pt.mhp || pt.hp);
          var d = Math.floor(Math.max(0, pt.hp || 0) * pct); if (d <= 0) return; pt.hp -= d; hit.push('寵物' + pt.form + ' ' + d);
          if (pt.hp <= 0 && typeof _petDown === 'function') _petDown(pt, why);
        });
        if (typeof petMarkDirty === 'function') petMarkDirty();
      } catch (e) {}
      try {
        (player.summonsV2 || []).forEach(function (sm) {
          if (!sm || sm._downed || !(sm.hp > 0)) return;
          var d = Math.floor(Math.max(0, sm.hp || 0) * pct); if (d <= 0) return; sm.hp -= d; hit.push('召喚' + sm.form + ' ' + d);
          if (sm.hp <= 0) { sm.hp = 0; sm._downed = true; sm._diedAt = Date.now(); }
        });
      } catch (e) {}
    } catch (e) {}
    return hit;
  };

  // 小怪死亡（玩家 2026-10-24）：全隊每人扣最大 HP 1%（真實傷害）；身上有魔法屏障的人不受影響
  var shielded = function (x) { return !!(x && x.buffs && (x.buffs.sk_magic_shield || 0) > 0); };
  var mobCurse = function () {
    try {
      var eat = function (e, d) { return typeof window.__afkShieldEat === 'function' ? window.__afkShieldEat(e, d) : d; };   // 11-18 Ping：一般怪先扣護盾（王的詛咒照舊真實傷害）
      if (!player.dead && !shielded(player)) { var d0 = eat(player, Math.max(1, Math.floor((player.mhp || 0) * 0.01))); if (d0 > 0) player.hp -= d0; if (player.hp <= 0 && typeof killPlayer === 'function') killPlayer(); }
      GiranPartyView.combatAllies().forEach(function (x) {
        if (!x || x._downed || !(x.curHp > 0) || shielded(x)) return;
        x.curHp -= eat(x, Math.max(1, Math.floor((x.mhp || 0) * 0.01)));
        if (x.curHp <= 0) { x.curHp = 0; x._downed = true; x._reviveCd = 150; }
      });
    } catch (e) {}
  };
  // ── 一、怪物死亡的代價 ──
  var oKill = window.killMob;
  window.killMob = function (idx) {
    var m = (typeof mapState !== 'undefined' && mapState.mobs) ? mapState.mobs[idx] : null;
    var was = !!(m && !m._dead);
    var r = oKill.apply(this, arguments);
    try {
      if (was && m._dead && dreamOn() && m.race !== '建築' && !m._dsBlast) {   // 暗夢星迴自爆的那隻不算擊殺
        // 時空裂痕裡每秒最多一次（玩家 2026-11-03 23:39；afk-rift2 __afkRiftOnce）
        if (!m.boss && (typeof window.__afkRiftOnce !== 'function' || window.__afkRiftOnce('mobCurse'))) mobCurse();
        if (m.boss && (typeof window.__afkRiftOnce !== 'function' || window.__afkRiftOnce('bossCurse'))) {
          var hit = teamHit(0.10, m.n + '的死亡詛咒'), mp = [];
          var d0 = Math.floor((player.mp || 0) * 0.1); if (d0 > 0 && !player.dead) { player.mp -= d0; mp.push('你 ' + d0); }
          GiranPartyView.combatAllies().forEach(function (x) { if (!x || x._downed) return; var d = Math.floor((x.mp || 0) * 0.1); if (d > 0) { x.mp -= d; mp.push((x._allyName || '傭兵') + ' ' + d); } });
          clog('<span class="text-fuchsia-300 font-bold">' + m.n + ' 倒下時吐出最後的詛咒。</span>全隊當前 HP 10% 真實傷害（' + hit.join('、') + '）' + (mp.length ? '，並吸走 MP 10%（' + mp.join('、') + '）' : ''));
        }
      }
    } catch (e) {}
    return r;
  };

  // ── 二、轉生夢域：死亡次數與倍率 ──
  var deaths = 0, mapAt = null, cdUntil = 0, STEPS = [20, 50, 60, 80, 100];
  var reviveMult = function () { var k = 1; STEPS.forEach(function (s) { if (deaths >= s) k *= 2; }); return 2 * k; };
  var LIMIT = 100, LIMIT_FINAL = 30;
  // 2026-11-04 03:14（玩家）：終焉第一階層（已轉生打的 'first'＝席琳夢境）與第二階層（'tier2'＝席琳幻影）只能倒下 30 次
  //   還沒轉生的初次輪迴（一轉女神）、二轉決戰、第三階層、單人試煉、其他副本照舊 100 次
  var finalTight = function () {
    try {
      var FB = window.__afkFinalBoss; if (!FB || !FB.on || !FB.on()) return false;
      var md = FB.mode();
      return md === 'tier2' || (md === 'first' && player.rebirth > 0);
    } catch (e) { return false; }
  };
  var limitNow = function () { return finalTight() ? LIMIT_FINAL : LIMIT; };
  var onCd = function () { return limitOn() && deaths >= limitNow(); };   // 名稱沿用：倒下滿上限＝這場戰鬥不能再復活
  var setCd = function () {};
  var countDeath = function (who) {
    if (!limitOn()) return;
    deaths++;
    if (deaths === limitNow()) clog('<span class="text-red-500 font-bold">死者之門關上了：這場戰鬥已經倒下 ' + limitNow() + ' 次，之後不能再復活。</span>', 'system');
    if (!active()) return;
    if (STEPS.indexOf(deaths) >= 0) {
      clog('<span class="text-red-400 font-bold">這場戰鬥已有 ' + deaths + ' 次倒下。</span>死者歸來的代價更沉重了： ×' + reviveMult() + '（復活卷軸 ' + reviveMult() + ' 張）' + (deaths >= 100 ? '，每次復活後 10 秒內不能再復活（寵物除外）' : '') + '。', 'enemy');
    }
  };
  var resetIfMoved = function () {
    var c = (typeof mapState !== 'undefined' && mapState) ? mapState.current : null;
    if (c !== mapAt || !limitOn()) { if (deaths) deaths = 0; mapAt = c; cdUntil = 0; }
  };

  if (typeof window.killPlayer === 'function') {
    var oKP = window.killPlayer;
    window.killPlayer = function () { var was = !player.dead; var r = oKP.apply(this, arguments); if (was && player.dead && limitOn() && deaths) { deaths = 0; cdUntil = 0; applyCost(); } return r; };   // 你倒下＝這場戰鬥結束，次數歸零
  }
  // 傭兵、寵物、召喚物、城堡護衛倒下：每 tick 比對
  var seen = typeof WeakSet === 'function' ? new WeakSet() : null;
  var scanDowns = function () {
    if (!seen) return;
    var all = [].concat(GiranPartyView.combatAllies(), player.summonsV2 || [], player.guardsV2 || []);
    try { all = all.concat(typeof petsOutList === 'function' ? petsOutList() : []); } catch (e) {}
    all.forEach(function (x) {
      if (!x) return;
      if (x._downed) { if (!seen.has(x)) { seen.add(x); countDeath(); } }
      else if (seen.has(x)) seen.delete(x);
    });
  };

  // 技能 MP／HP 消耗：轉生夢域中直接把技能表的消耗加倍（離開就還原）
  var REVIVE_SK = { sk_resurrection: 1, sk_summon: 1, sk_zombie: 1, sk_elf_summon: 1, sk_elf_summon2: 1 };
  var base = null, applied = 0;   // applied＝目前套用中的復活倍率（0＝沒套用）
  var applyCost = function () {
    var want = active() ? reviveMult() : 0;
    if (want === applied) return;
    if (!base) { base = {}; Object.keys(DB.skills).forEach(function (k) { var s = DB.skills[k]; if (s && (s.mp || s.hpCost)) base[k] = { mp: s.mp, hp: s.hpCost }; }); }
    Object.keys(base).forEach(function (k) {
      var s = DB.skills[k], b = base[k]; if (!s) return;
      var mul = want ? 2 * (REVIVE_SK[k] ? want : 1) : 1;
      if (b.mp) { var v = Number(b.mp) * mul; if (b.mp._afkDmg) { v = Object(v); v._afkDmg = true; } s.mp = v; }   // 保留傷害型法術的標記（afk-rebirth-rules）
      if (b.hp) s.hpCost = b.hp * mul;
    });
    applied = want;
  };
  window.__afkDreamCost = { LIMIT: 100, LIMIT_FINAL: LIMIT_FINAL, limit: limitNow, finalTight: finalTight, limitOn: limitOn, instanceMap: instanceMap, deaths: function () { return deaths; }, mult: reviveMult, setDeaths: function (n) { deaths = n; applyCost(); }, active: active, onCd: onCd, applyCost: applyCost };

  if (typeof window.tick === 'function') {
    var oTick = window.tick;
    window.tick = function () {
      try { return oTick.apply(this, arguments); } finally { try {
        resetIfMoved();
        if (limitOn()) scanDowns();
        applyCost();
      } catch (e) {} }
    };
  }

  // 復活卷軸張數 ×倍率：不夠就當作沒有卷軸；夠的話原本扣 1 張，之後補扣其餘
  var scrollCount = function () { var inv = player.inv || [], s = 0; for (var k = 0; k < inv.length; k++) { var i = inv[k]; if (i && i.id === 'scroll_revive') s = s + (i.cnt || 0); } return s; };   // 背包上千格、每 tick 會問好幾次：不用 reduce 閉包
  var takeScrolls = function (n) {
    for (var i = 0; i < (player.inv || []).length && n > 0; i++) {
      var it = player.inv[i]; if (!it || it.id !== 'scroll_revive') continue;
      var t = Math.min(n, it.cnt || 0); it.cnt -= t; n -= t;
    }
    player.inv = player.inv.filter(function (i) { return !(i && i.id === 'scroll_revive' && !(i.cnt > 0)); });
  };
  var withScrolls = function (fn, opt) {
    return function () {
      if (opt && opt.cd && onCd()) {
        if (opt.say) clog('<span class="text-slate-400">死者之門已經關上：這場戰鬥倒下滿 ' + limitNow() + ' 次，不能再復活。</span>', 'system');
        return false;
      }
      if (!active()) return fn.apply(this, arguments);
      var need = reviveMult(), have = scrollCount(), hidden = [];
      if (have < need) { (player.inv || []).forEach(function (i) { if (i && i.id === 'scroll_revive') { i.id = '__afk_hidden_scroll'; hidden.push(i); } }); }
      var mp0 = player.mp, r;
      try { r = fn.apply(this, arguments); }
      finally { hidden.forEach(function (i) { i.id = 'scroll_revive'; }); }
      var used = hidden.length ? 0 : have - scrollCount();
      if (used > 0) takeScrolls(used * (need - 1));
      if (opt && opt.cd && (used > 0 || player.mp < mp0)) setCd();
      return r;
    };
  };
  if (typeof window.reviveMercenary === 'function') window.reviveMercenary = withScrolls(window.reviveMercenary, { cd: true, say: true });
  if (typeof window.tryAutoReviveMercScroll === 'function') window.tryAutoReviveMercScroll = withScrolls(window.tryAutoReviveMercScroll, { cd: true });
  if (typeof window.petRevive === 'function') window.petRevive = withScrolls(window.petRevive, { cd: true });
  if (typeof window.petsTick === 'function') {
    // ⚡ 11-12 效能：寵物只有「這一 tick 開始時已經倒地」才可能吃復活卷軸；沒有倒地的寵物就不用前後各掃一次上千格背包
    var oPT = window.petsTick, wPT = withScrolls(oPT);
    window.petsTick = function () {
      var outs = []; try { outs = (typeof petsOutList === 'function' ? petsOutList() : []) || []; } catch (e) { return wPT.apply(this, arguments); }
      for (var i = 0; i < outs.length; i++) if (outs[i] && outs[i]._downed) return wPT.apply(this, arguments);
      return oPT.apply(this, arguments);
    };
  }

  // 100 次起：召喚術等也算復活，冷卻中不能施放
  ['castSkillInner', 'manualCast'].forEach(function (fnName) {
    var o = window[fnName]; if (typeof o !== 'function') return;
    window[fnName] = function (skId) {
      if (REVIVE_SK[skId] && skId !== 'sk_resurrection' && onCd()) return false;
      var mp0 = player.mp, r = o.apply(this, arguments);
      if (active() && REVIVE_SK[skId] && skId !== 'sk_resurrection' && player.mp < mp0) setCd();
      return r;
    };
  });

  // 復活卷軸：HP 100%，吸走當前 MP 10%（你與傭兵）
  if (typeof window.reviveInPlace === 'function') {
    var oRIP = window.reviveInPlace;
    window.reviveInPlace = function () {
      var wasDead = player.dead, sc0 = scrollCount(), mp0 = player.mp;
      // 你自己的返生術：只吃技能 ×2，不吃復活倍率
      var rk = DB.skills.sk_resurrection, keep = rk && rk.mp, r;
      if (rk && applied && base && base.sk_resurrection) rk.mp = base.sk_resurrection.mp * 2;
      try { r = oRIP.apply(this, arguments); } finally { if (rk && keep != null) rk.mp = keep; }
      try {
        if (active() && wasDead && !player.dead && scrollCount() < sc0) {
          player.hp = player.mhp; var d = Math.floor((player.mp || 0) * 0.1); player.mp -= d;
          clog('<span class="text-yellow-300">卷軸燃盡，生命重新灌滿——夢魘取走了 ' + d + ' MP 作為代價。</span>', 'heal');
          try { updateUI(); } catch (e) {}
        }
      } catch (e) {}
      return r;
    };
  }
  if (typeof window._reviveAllyDone === 'function') {
    var oRAD = window._reviveAllyDone;
    window._reviveAllyDone = function (ally, via) {
      // 2026-11-03：同一拍倒下又被救起（巨靈的承諾耳環跳過冷卻）時，每拍結束的掃描看不到 → 復活這一刻補算一次倒下
      try { if (ally && limitOn() && seen && !seen.has(ally)) countDeath(); if (ally && seen) seen.delete(ally); } catch (e) {}
      var r = oRAD.apply(this, arguments);
      try {
        if (active() && ally && String(via || '').indexOf('復活卷軸') >= 0) {
          ally.curHp = ally.mhp || ally.curHp; var d = Math.floor((ally.mp || 0) * 0.1); ally.mp -= d;
        }
      } catch (e) {}
      return r;
    };
  }

  // ── 三、寵物 MP 恢復吃你的面板 ──
  var petHooked = false;
  var petRegenHook = function () {
    if (petHooked || typeof window.petDerive !== 'function') return;
    petHooked = true;
    var oPD = window.petDerive;
    window.petDerive = function (p) {
      var d = oPD.apply(this, arguments);
      try {
        if (d && p && typeof PET_BOOK !== 'undefined' && PET_BOOK[p.form]) {
          var own = PET_BOOK[p.form].mpReg || 0, mine = Math.floor(Number(player && player.d && player.d.mpR) || 0);
          if (mine > own) d.mpRegBonus = (d.mpRegBonus || 0) + (mine - own);
        }
      } catch (e) {}
      return d;
    };
  };
  petRegenHook(); setTimeout(petRegenHook, 0);


  // ── 反射傷害歸給真正出手的人（玩家 2026-10-22 回報：傭兵打的也全反彈給玩家）──
  //   有些傭兵出手的路徑（借用玩家的施法／觸發函式）呼叫反射時沒帶傭兵 → 一律算到你頭上。
  //   傭兵回合中（核心 _dpsAllyTurn）反射沒指定對象時，改給正在行動的那名傭兵。
  var curAlly = null;
  if (typeof window.processAllyStatusTick === 'function') {
    var oPAS = window.processAllyStatusTick;
    window.processAllyStatusTick = function (ally) { curAlly = ally || null; return oPAS.apply(this, arguments); };
  }
  if (typeof window.reflectWallOnDamage === 'function') {
    var oRWD = window.reflectWallOnDamage;
    window.reflectWallOnDamage = function (mob, dmg, kind, ally) {
      try {
        if (!ally && curAlly && !curAlly._downed && typeof _dpsAllyTurn !== 'undefined' && _dpsAllyTurn) {
          var a = Array.prototype.slice.call(arguments); a[3] = curAlly; return oRWD.apply(this, a);
        }
      } catch (e) {}
      return oRWD.apply(this, arguments);
    };
  }

  console.log('[AFK-dreamcost] 已啟用：席琳夢域鏡死亡詛咒、轉生夢域技能與復活代價、寵物 MP 恢復吃玩家面板');
})();

}catch(e){try{console.error("[pack] afk-dreamcost.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-healstat.js */
/* ==========================================================================
 * afk-healstat.js — 恢復統計與 HP 恢復量面板（玩家 2026-10-22 指定）
 *
 * 一、本圖效率統計：DPS 統計下面多一區「恢復統計」——玩家、每個傭兵、寵物、召喚物各自的每秒恢復 HP
 *     （自然恢復、藥水、治癒魔法、吸血等所有來源；每 0.1 秒比對 HP 的增加量。復活那一下不算）
 *     換地圖／按重置一起歸零。
 * 二、角色面板「HP恢復量」改成完整算式：1~體質上限 ＋ 裝備恢復量，× 技藝等倍率，每 N 秒一次
 *     例：1~105+1 ×3／16秒
 * ========================================================================== */
(function () {
  'use strict';
  var REC = { player: 0, allies: {}, pet: 0, summon: 0 };
  var reset = function () { REC = { player: 0, allies: {}, pet: 0, summon: 0 }; };
  if (typeof window._dpsReset === 'function') {
    var oR = window._dpsReset;
    window._dpsReset = function () { var r = oR.apply(this, arguments); reset(); return r; };
  }
  var keyOf = function (a) { return a._slot != null ? String(a._slot) : (a._allyName || '?'); };
  var snapshot = function () {
    var o = { p: (player && !player.dead) ? player.hp : null, a: [], pet: [], sm: [] };
    (player.allies || []).forEach(function (a) { if (a) o.a.push([a, a._downed ? null : a.curHp]); });
    try { (typeof petsOutList === 'function' ? petsOutList() : []).forEach(function (x) { if (x) o.pet.push([x, x._downed ? null : x.hp]); }); } catch (e) {}
    (player.summonsV2 || []).forEach(function (x) { if (x) o.sm.push([x, x._downed ? null : x.hp]); });
    return o;
  };
  var gain = function (before, now) { return (before != null && now != null && now > before) ? now - before : 0; };
  if (typeof window.tick === 'function') {
    var oTick = window.tick;
    window.tick = function () {
      var s0 = null; try { if (typeof player !== 'undefined' && player) s0 = snapshot(); } catch (e) {}
      try { return oTick.apply(this, arguments); }
      finally {
        try {
          if (s0) {
            if (!player.dead) REC.player += gain(s0.p, player.hp);
            s0.a.forEach(function (x) { var a = x[0]; if (!a._downed) { var k = keyOf(a); REC.allies[k] = (REC.allies[k] || 0) + gain(x[1], a.curHp); } });
            s0.pet.forEach(function (x) { if (!x[0]._downed) REC.pet += gain(x[1], x[0].hp); });
            s0.sm.forEach(function (x) { if (!x[0]._downed) REC.summon += gain(x[1], x[0].hp); });
          }
        } catch (e) {}
      }
    };
  }

  // 統計頁：插在 DPS 統計後面
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var render = function () {
    var el = document.getElementById('tab-audit'); if (!el || el.classList.contains('hidden')) return;
    if (typeof _auditView !== 'undefined' && _auditView === 'drops') return;
    var box = el.firstElementChild; if (!box) return;
    var old = document.getElementById('afk-healstat'); if (old) old.remove();
    var secs = Math.max(0.001, (Date.now() - ((typeof _audit !== 'undefined' && _audit.start) || Date.now())) / 1000);
    var rows = [{ n: '玩家', v: REC.player / secs, c: '#34d399' }];
    (player.allies || []).forEach(function (a) { if (a) rows.push({ n: '傭兵·' + (a._allyName || '傭兵'), v: (REC.allies[keyOf(a)] || 0) / secs, c: '#a3e635' }); });
    if (REC.pet > 0) rows.push({ n: '夥伴', v: REC.pet / secs, c: '#4ade80' });
    if (REC.summon > 0) rows.push({ n: '召喚', v: REC.summon / secs, c: '#5eead4' });
    var mx = Math.max(1, Math.max.apply(null, rows.map(function (r) { return r.v; })));
    var html = rows.map(function (r) {
      var pct = Math.max(2, Math.round(r.v / mx * 100));
      return '<div class="flex items-center gap-2"><span class="shrink-0 text-slate-300 text-xs" style="width:88px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="' + esc(r.n) + '">' + esc(r.n) + '</span>'
        + '<div class="flex-1 bg-slate-900 rounded h-4 overflow-hidden"><div style="width:' + pct + '%;height:100%;background:' + r.c + ';transition:width .3s;"></div></div>'
        + '<span class="shrink-0 font-bold text-right text-xs" style="width:60px;color:' + r.c + ';">' + Math.round(r.v).toLocaleString() + '</span></div>';
    }).join('');
    var sec = document.createElement('div');
    sec.id = 'afk-healstat'; sec.className = 'border-t border-slate-700 pt-2';
    sec.innerHTML = '<div class="text-emerald-300 font-bold mb-2">恢復統計 <span class="text-slate-500 text-xs font-normal">（本圖每秒恢復 HP·自然恢復、藥水、治癒、吸血都算）</span></div><div class="flex flex-col gap-1.5">' + html + '</div>';
    // 找到 DPS 統計那一區，插在後面
    var kids = Array.prototype.slice.call(box.children), dps = null;
    kids.forEach(function (k) { if (!dps && k.textContent && k.textContent.indexOf('DPS 統計') >= 0) dps = k; });
    if (dps && dps.nextSibling) box.insertBefore(sec, dps.nextSibling); else box.appendChild(sec);
  };
  if (typeof window.renderAuditTab === 'function') {
    var oRA = window.renderAuditTab;
    window.renderAuditTab = function () { var r = oRA.apply(this, arguments); try { render(); } catch (e) {} return r; };
  }

  // 面板：HP恢復量 完整算式
  var regenText = function () {
    var d = player && player.d; if (!d) return null;
    var mx = Number(d.hpRegenMax) || 0, add = Math.floor(Number(d.hpR) || 0);
    var mult = 1; try { if (window.__afkArts && typeof window.__afkArts.healMult === 'function') mult = window.__afkArts.healMult(player, true) || 1; } catch (e) {}
    var iv = Math.max(30, 160 - 10 * (Number(d.hpRegenFaster) || 0));
    if (player.buffs && (player.buffs.sk_heal_energy_storm || 0) > 0) iv = Math.min(iv, (DB.skills.sk_heal_energy_storm && DB.skills.sk_heal_energy_storm.hpRegenIv) || 30);
    var t = (mx > 0 ? '1~' + mx : '0') + (add ? (add > 0 ? '+' : '') + add : '');
    if (mult !== 1) t += ' ×' + (Math.round(mult * 100) / 100);
    t += '／' + (iv / 10) + '秒';
    if (player.buffs && (player.buffs.sk_berserk || 0) > 0) t += '（狂暴中停止）';
    return t;
  };
  if (typeof window._updateUIImpl === 'function') {
    var oU = window._updateUIImpl;
    window._updateUIImpl = function () {
      var r = oU.apply(this, arguments);
      // 用 textContent 比對／寫入：innerText 每讀一次都會強迫瀏覽器重排版面（回城時 updateUI 連發，量到約 50ms）
      try { var el = document.getElementById('dt-hpr'); if (el) { var t = regenText(); if (t && el.textContent !== t) { el.textContent = t; el.title = '每次自然恢復：1~體質上限 隨機＋裝備 HP 恢復量，再乘技藝等倍率'; } } } catch (e) {}
      return r;
    };
  }
  window.__afkHealStat = { rec: function () { return REC; }, regenText: regenText, render: render };
  console.log('[AFK-healstat] 已啟用：恢復統計、HP 恢復量完整算式');
})();

}catch(e){try{console.error("[pack] afk-healstat.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-dpsdetail.js */
/* ============================================================================
 * afk-dpsdetail.js — 統計頁「DPS 統計」每一列可以點開看傷害細項（Ping 11-18 21:54：開關鈕版本）
 *
 *   每一列左邊一個 ▸，點開＝那個人的傷害來源（普通攻擊、各技能、魔擊、遺物特效、藝能…）每秒多少、占他自己的幾 %。
 *   細項用木人場同一套記錄（afk-training 的 __afkBrkField）：第一次點開時才開始記，全部收起就停（平常不多花效能）。
 *   換地圖、按「重置」會一起歸零。
 *   需要 afk-training。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var F = function () { return W.__afkBrkField || null; };
  var open = {};   // 展開中的列（'你'、傭兵名字、'召喚'、'夥伴'）
  var anyOpen = function () { return Object.keys(open).some(function (k) { return open[k]; }); };
  var esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n) { n = Math.round(Number(n) || 0); return n.toLocaleString(); };

  // DPS 統計列的順序跟核心一樣：玩家、每個傭兵、召喚（有輸出才有）、夥伴（有輸出才有）
  var keysOfRows = function (n) {
    var out = ['你']; (player.allies || []).forEach(function (a) { if (a) out.push(String(a._allyName || a.n || a.name || a.nick || '傭兵')); });
    return out;
  };
  var match = function (key, who) {
    if (key === '召喚') return /^召喚物/.test(who);
    if (key === '夥伴') return /^寵物/.test(who);
    return who === key;
  };
  var detailHtml = function (key) {
    var f = F(); if (!f) return '';
    var rows = f.rows(), secs = Math.max(1, (Date.now() - f.since()) / 1000), list = [], tot = 0;
    Object.keys(rows).forEach(function (k) { var r = rows[k]; if (!(r.dmg > 0) || !match(key, r.who)) return; tot += r.dmg; var hit = list.filter(function (x) { return x.what === r.what; })[0]; if (hit) { hit.dmg += r.dmg; hit.hits += r.hits; } else list.push({ what: r.what, dmg: r.dmg, hits: r.hits }); });
    if (!(tot > 0)) return '<div class="text-slate-500 text-xs pl-6 py-1">記錄中…打一陣子就會出現。</div>';
    list.sort(function (a, b) { return b.dmg - a.dmg; });
    return '<div class="flex flex-col gap-0.5 pl-6 pr-1 py-1">' + list.map(function (x) {
      var pc = x.dmg / tot * 100;
      return '<div class="flex items-center gap-2 text-xs" title="' + esc(x.what) + '：共 ' + fmt(x.dmg) + '、' + x.hits + ' 下，平均每下 ' + fmt(x.hits ? x.dmg / x.hits : 0) + '">'
        + '<span class="shrink-0 text-slate-300" style="width:118px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(x.what) + '</span>'
        + '<div class="flex-1 bg-slate-900 rounded h-2 overflow-hidden"><div style="width:' + Math.max(1, Math.round(pc)) + '%;height:100%;background:#64748b;"></div></div>'
        + '<span class="shrink-0 text-right text-slate-200" style="width:84px;">' + fmt(x.dmg / secs) + ' <small class="text-slate-500">' + pc.toFixed(1) + '%</small></span></div>';
    }).join('') + '</div>';
  };
  var otherHtml = function () {
    var f = F(); if (!f) return '';
    var rows = f.rows(), secs = Math.max(1, (Date.now() - f.since()) / 1000), dot = 0, oth = 0;
    Object.keys(rows).forEach(function (k) { var r = rows[k]; if (!(r.dmg > 0)) return; if (r.who === '全隊') dot += r.dmg; else if (r.who === '其他') oth += r.dmg; });
    var mins = (Date.now() - f.since()) / 60000;
    return '<div class="text-slate-500 text-xs mt-1">細項從點開時開始記（已記 ' + mins.toFixed(1) + ' 分鐘）；全部收起就停止，換地圖或重置會歸零。'
      + (dot > 0 ? '　持續傷害（毒、灼燒、流血）' + fmt(dot / secs) + '／秒' : '') + (oth > 0 ? '　其他 ' + fmt(oth / secs) + '／秒' : '') + '</div>';
  };

  var decorate = function () {
    var el = document.getElementById('tab-audit'); if (!el || el.classList.contains('hidden')) return;
    if (typeof _auditView !== 'undefined' && _auditView === 'drops') return;
    var box = el.firstElementChild; if (!box) return;
    var sec = null; Array.prototype.forEach.call(box.children, function (k) { if (!sec && k.id !== 'afk-healstat' && k.textContent && k.textContent.indexOf('DPS 統計') >= 0) sec = k; });
    if (!sec) return;
    var wrap = sec.querySelector('.flex.flex-col'); if (!wrap) return;
    var keys = keysOfRows(), rowEls = Array.prototype.slice.call(wrap.children);
    rowEls.forEach(function (rowEl, i) {
      var label = rowEl.querySelector('span'), name = label ? label.textContent : '';
      var key = i < keys.length ? keys[i] : (name === '召喚' ? '召喚' : name === '夥伴' ? '夥伴' : null);
      if (!key) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'afk-dpsd-btn'; b.setAttribute('data-dpsd', key);
      b.setAttribute('aria-expanded', open[key] ? 'true' : 'false'); b.title = open[key] ? '收起細項' : '看傷害細項';
      b.textContent = open[key] ? '▾' : '▸';
      b.style.cssText = 'width:18px;flex:0 0 18px;color:#94a3b8;font-size:12px;line-height:1;background:none;border:0;padding:0;cursor:pointer;';
      rowEl.insertBefore(b, rowEl.firstChild);
      if (open[key]) { var d = document.createElement('div'); d.className = 'afk-dpsd-detail'; d.innerHTML = detailHtml(key); rowEl.parentNode.insertBefore(d, rowEl.nextSibling); }
    });
    if (anyOpen()) { var n = document.createElement('div'); n.className = 'afk-dpsd-note'; n.innerHTML = otherHtml(); wrap.parentNode.appendChild(n); }
  };

  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-dpsd]'); if (!b) return;
    var k = b.getAttribute('data-dpsd'), f = F(); if (!f) return;
    open[k] = !open[k];
    if (anyOpen()) f.start(); else f.stop();
    try { renderAuditTab(); } catch (e2) {}
  });

  var hook = function () {
    if (typeof W.renderAuditTab === 'function' && !W.renderAuditTab.__afkDpsd) {
      var o = W.renderAuditTab;
      var f = function () { var r = o.apply(this, arguments); try { decorate(); } catch (e) {} return r; };
      f.__afkDpsd = true; W.renderAuditTab = f; try { (0, eval)('renderAuditTab = window.renderAuditTab'); } catch (e) {}
    }
    if (typeof W._dpsReset === 'function' && !W._dpsReset.__afkDpsd) {   // 換地圖、重置
      var o2 = W._dpsReset;
      var g = function () { var r = o2.apply(this, arguments); try { var f2 = F(); if (f2) f2.reset(); } catch (e) {} return r; };
      g.__afkDpsd = true; W._dpsReset = g; try { (0, eval)('_dpsReset = window._dpsReset'); } catch (e) {}
    }
  };
  hook(); W.addEventListener('load', function () { setTimeout(hook, 1500); });
  W.__afkDpsDetail = { open: open, decorate: decorate };
})();

}catch(e){try{console.error("[pack] afk-dpsdetail.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-stun.js */
/* ==========================================================================
 * afk-stun.js — 鈍擊改為真正的暈眩，連暈 10 秒進入完全停擺（玩家 2026-10-21 指定）
 *   ‧單手鈍器的鈍擊（玩家與傭兵）：命中後目標暈眩 1 秒，暈眩中 100% 無法行動（攻擊、施法都不行）
 *   ‧頭目依序判定：50% 完全免疫 → 沒免疫時 50% 機率時間減半 → 再 50% 機率時間再減 30%
 *   ‧任何怪物連續暈眩 10 秒 → 進入 15 秒「完全停擺」：不行動、不自然回血、不放自動技能，
 *     連副本的固定定時技能（例如四龍副本的龍鱗反射、60 秒回滿、詛咒）也停止。停擺結束後重新計算連暈
 *   ‧停擺判定給其他模組用：window.__afkHalted(m)
 * 必須排在所有包 tick 的模組之後（最外層），才能擋住各來源的回血。
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('stunfix')) { window.__afkHalted = function () { return false; }; return; }
  if (typeof window.tick !== 'function') { console.warn('[AFK-stun] 找不到 tick，略過'); return; }

  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var RUN_NEED = 100, HALT = 150, BLUNT = 10;   // 單位 tick（0.1 秒）
  var clog = function (h) { try { if (!S().ff && typeof logCombat === 'function') logCombat(h, 'magic'); } catch (e) {} };
  var nm = function (m) { try { return '<span class="' + getMobColor(m.lv) + '">' + m.n + '</span>'; } catch (e) { return m.n; } };

  var halted = function (m) { return !!(m && m._afkHaltUntil && (S().ticks || 0) < m._afkHaltUntil); };
  window.__afkHalted = halted;

  // 鈍擊命中 → 暈眩（頭目有抗性）
  var bluntStun = function (m) {
    if (!m.st && typeof newMobStatus === 'function') m.st = newMobStatus();
    if (!m.st) return;
    var dur = (typeof window.__afkBluntTicks === 'function' && window.__afkBluntTicks()) || BLUNT;   // 遺物強化可延長鈍擊（afk-relicfx）
    if (typeof window.__afkDebuffResist === 'function' && !window.__afkDebuffResist(m)) return;   // 玩家 2026-10-26：所有負面效果都計算抵抗
    if (m.boss) {                                     // 玩家 2026-10-26（二）：頭目仍保留 50% 完全免疫
      if (Math.random() < 0.5) return;               // 50% 免疫
      if (Math.random() < 0.5) dur *= 0.5;          // 50% 時間 -50%
      if (Math.random() < 0.5) dur *= 0.7;          // 50% 時間 -30%
      dur = Math.max(1, Math.round(dur));
    }
    if ((m.st.stun || 0) < dur) m.st.stun = dur;
  };

  var snap = [];
  var oTick = window.tick;
  window.tick = function () {
    var s = S(), t0 = s.ticks, mobs = (typeof mapState !== 'undefined' && mapState && mapState.mobs) || [];
    snap.length = 0;
    for (var i = 0; i < mobs.length; i++) {
      var m = mobs[i]; if (!m) continue;
      if (halted(m)) {
        snap.push([m, m.curHp]);
        if (m.regenHp && m._afkRegenSave == null) { m._afkRegenSave = m.regenHp; m.regenHp = 0; }
        if (!m.st && typeof newMobStatus === 'function') m.st = newMobStatus();
        if (m.st) m.st.stun = Math.max(m.st.stun || 0, m._afkHaltUntil - (t0 || 0));
      }
    }
    try { return oTick.apply(this, arguments); }
    finally {
      try {
        var t = s.ticks;
        // 停擺中：任何來源的回血都擋掉（只會因受傷而下降）
        for (var j = 0; j < snap.length; j++) { var a = snap[j]; if (a[0].curHp > a[1] && a[0].curHp > 0) a[0].curHp = a[1]; }
        if (t !== t0) {
          mobs = (typeof mapState !== 'undefined' && mapState && mapState.mobs) || [];
          for (var k = 0; k < mobs.length; k++) {
            var m2 = mobs[k]; if (!m2 || m2._dead || !(m2.curHp > 0)) continue;
            if (m2._bluntShow && m2._bluntShow !== m2._afkBluntSeen) { m2._afkBluntSeen = m2._bluntShow; if (!halted(m2)) bluntStun(m2); }
            if (halted(m2)) continue;
            if (m2._afkHaltUntil) {   // 停擺剛結束
              m2._afkHaltUntil = 0; m2._afkStunRun = 0;
              if (m2._afkRegenSave != null) { m2.regenHp = m2._afkRegenSave; m2._afkRegenSave = null; }
              if (m2.st) m2.st.stun = 0;
              continue;
            }
            if (m2.st && m2.st.stun > 0) {
              m2._afkStunRun = (m2._afkStunRun || 0) + 1;
              if (m2._afkStunRun >= RUN_NEED) {
                m2._afkHaltUntil = t + HALT; m2._afkStunRun = 0; m2.st.stun = HALT;
                clog('💫 ' + nm(m2) + ' 連續暈眩 10 秒，陷入 <span class="text-yellow-300 font-bold">完全停擺</span>（15 秒：無法行動、不回血、不放任何技能）！');
              }
            } else m2._afkStunRun = 0;
          }
        }
      } catch (e) {}
    }
  };

  console.log('[AFK-stun] 已啟用：鈍擊暈眩、頭目抗性、連暈 10 秒完全停擺');
})();

}catch(e){try{console.error("[pack] afk-stun.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
