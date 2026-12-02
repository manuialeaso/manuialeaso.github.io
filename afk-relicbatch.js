var __P=window.__P||(window.__P=(function(){var n=performance.now.bind(performance),st=[],S={self:new Float64Array(200000),incl:new Float64Array(200000),cnt:new Uint32Array(200000),names:[],on:true};S.e=function(id){st.push(id,n(),0);return st.length};S.x=function(len){if(st.length!==len){st.length=len}var c=st.pop(),t0=st.pop(),id=st.pop(),dt=n()-t0;S.self[id]+=dt-c;S.incl[id]+=dt;S.cnt[id]++;if(st.length)st[st.length-1]+=dt};S.reset=function(){S.self.fill(0);S.incl.fill(0);S.cnt.fill(0);S.t0=n()};S.t0=n();return S})());/* ==========================================================================
 * afk-relicbatch.js — 遺物整理:重複的一次清掉,可以賣金幣或回收換龍鑽
 *
 * 玩家要什麼:「有了更好的遺物,一般的想賣掉換鑽石」。而遺物特別容易堆——它們幾乎都
 *   `noEnhance`、`gachaWeight 0`,只會越打越多;afk-relicaffix 上線後同一件遺物的每個詞綴
 *   組合各自一疊(itemSig 含 bless/anc/attr,js/01),武器最多 210 種組合 → 疊數逼近件數。
 *   真實存檔實測:一位角色背包 187 件遺物 91 疊,而那還是詞綴上線前的存檔。
 *
 * 🚨 每個遺物 id 一定會自動保留最好的 1 件(寫死,不做成選項)。
 *   原因不是保護玩家的收藏,是**布告欄搜尋的抽獎池看的是「你現在背包和身上有沒有」**
 *   (`_ownedRelicIds` 讀 player.inv + player.eq,js/24:1704——不看圖鑑也不看倉庫)。
 *   某個 id 全部清掉 → 它回到抽獎池 → 變成「花一堆遺物換一次搜尋、搜回剛剛丟掉的那件」。
 *   所以清單上直接把那一件標成「保留」且不可選,玩家看得到自己留了什麼。
 *
 * 定價:回收 3 顆龍鑽/件,白板與三詞綴同價。
 *   為什麼是 3(實測,別憑感覺改):唯一的鑽石出口是遺物布告欄搜尋 100 鑽/次、3 欄 × 24h 冷卻
 *   → 每天最多花 300 鑽;龍鑽收購 NPC 實測給 ~80 鑽/天(5 份真實存檔 × 各 2 萬位模擬;
 *   afk-buyercompat 上線後又 +33~47%)。重度玩家掉 16.67 件遺物/天 → 3 顆/件 = 50 鑽/天
 *   = NPC 管道的 0.63×、每日上限的 17%:是有感的被動保底,但蓋不過 NPC。
 *   5 顆/件會變成 83 鑽/天 → 直接打平 NPC,那條管道就沒意義了,所以 3 是唯一站得住的整數。
 * ❌ 刻意不依詞綴數階梯定價:詞綴是我方外掛自己加的,拿它當定價基礎＝用自己的規則替自己的
 *   規則背書,而且會變成「洗詞綴賺鑽」的誘因。金幣那邊已經有核心的 ×10 了(getSellPrice)。
 *
 * 賣金幣走核心 getSellPrice(js/10:1811),我們一個數字都沒定:定價 30% × 每種詞綴 ×10。
 *   所以帶詞綴的賣金幣遠比換鑽划算(三詞綴 300 萬金 vs 3 顆鑽),白板才適合回收——
 *   這個取捨是核心既有的定價造成的,面板把兩個數字並排讓玩家自己挑。
 *
 * 🚨 龍鑽在潘朵拉那份**跨角色共用資料**(js/24,與角色存檔不同份)。動了就要對帳:
 *   加鑽 → 消耗物品 → 存檔;任何一步失敗就整串退回去(含把鑽石扣回來)。順序照 afk-dograce:
 *   **先加鑽**,萬一中途整個分頁掛掉,玩家是「拿了鑽石但東西還在」而不是「東西沒了什麼都沒拿」。
 *
 * 不做逐件「換龍鑽」按鈕:那顆會長在 js/10 openModal 的 `#modal-actions`,而那正是
 *   afk-sellguard 存在的理由(手機點兩下裝備、第二下落在販賣鈕上,實測賣掉過玩家的斗篷);
 *   何況疊數逼近件數時逐件按等於要按幾百次,根本沒解決玩家的痛點。
 *
 * 2026-11-01:合成過的 +N、第二詞綴、昇華、至高的支配(衍生 id「基底~r…」)也列進來,跟基底遺物同一組。
 * 2026-11-01 05:20 修正(玩家:強化過的遺物還是賣不掉):保留只看「基底 id 本身」的那幾件——衍生 id 是另一個 id,
 *   留著它擋不住布告欄抽獎池(_ownedRelicIds 比的是完整 id),所以 +N 那幾件不再被當成保留品,都可以選。
 *   但「全選」「只選白板」不會勾到強化過的,要自己一件一件點;確認視窗另外寫出其中幾件是強化過的。
 *
 * 優雅降級:缺 player / DB / isRelic / getSellPrice 就 console.warn 後安靜停用。
 *   龍鑽 API(pandoraGetSharedDiamonds / pandoraAdjustSharedDiamonds)不在時**只收起換鑽那顆鈕**,
 *   賣金幣照常可用。
 * 掛接:遺物收集冊頁首 ＋ 自動化分頁的「🔌 外掛」列;排在 afk-relicaffix 之後(它也包
 *   renderRelicBook,我方後包＝在最外層,插入點不會被它的說明行擠掉)。
 * ========================================================================== */
(function () {
  'use strict';var __pi=__P.e(4883);try{

  var DIA_PER_RELIC = 3;   // 舊定價；afk-relicsell 載入時改用商人收購價（+0＝500、每 +1 多 100，最高 +15）
  var diaOf = function (id) {var __pi=__P.e(4814);try{ try { return window.__afkRelicSell ? window.__afkRelicSell.price(id) : DIA_PER_RELIC; } catch (e) { return DIA_PER_RELIC; } }finally{__P.x(__pi)}};
  var KEEP_PER_ID = 1;     // 每個遺物 id 至少留幾件(寫死,不做選項;原因見檔頭)

  if (window.AFK_TOGGLES) {
    AFK_TOGGLES.register({
      id: 'relicbatch', name: '遺物整理', group: '遊戲介面', def: true,
      desc: '重複的遺物一次清掉，可以賣金幣或回收換龍鑽；每個遺物一定會留最好的一件'
    });
  }
  function on() {var __pi=__P.e(4815);try{
    try { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled('relicbatch'); } catch (e) { return true; }
  }finally{__P.x(__pi)}}

  // ── 小工具 ────────────────────────────────────────────────
  // ⚠️ player 是 js/01 的 `let player`、DB 是 `const DB`——都不在 window 上,一律裸名 + typeof 探
  function P() {var __pi=__P.e(4816);try{ return (typeof player !== 'undefined') ? player : null; }finally{__P.x(__pi)}}
  function ITEMS() {var __pi=__P.e(4817);try{ try { return DB.items; } catch (e) { return null; } }finally{__P.x(__pi)}}
  function loaded() { var p = P(); return !!(p && p.cls); }
  function esc(s) {var __pi=__P.e(4819);try{
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {var __pi=__P.e(4818);try{
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}
  // 2026-11-01（玩家：有詞條的遺物也要能一起賣）：合成過的 +N、第二詞綴、昇華、至高的支配（afk-relicplus 的衍生 id「基底~r…」）
  //   也列進來，跟同一件基底遺物放在同一組；「每件遺物自動留最好的 1 件」照舊（+N、昇華越高越好）。原本 +N 遺物整個不列入。
  function baseIdOf(id) {var __pi=__P.e(4820);try{ return String(id || '').split('~')[0]; }finally{__P.x(__pi)}}
  function isRelicId(id) {var __pi=__P.e(4821);try{
    try { var d = ITEMS()[id], b = ITEMS()[baseIdOf(id)]; return !!(d && b && typeof isRelic === 'function' && isRelic(b)); } catch (e) { return false; }
  }finally{__P.x(__pi)}}
  function plusInfo(id) {var __pi=__P.e(4822);try{
    var m = /~r(\d{1,2})(?:~((?:relic_|wpn_)[a-z0-9_]+))?(?:~a(\d))?(?:~e(\d))?/.exec(String(id || ''));
    return m ? { n: +m[1], fx: !!m[2], asc: m[3] != null ? +m[3] : null, evo: m[4] != null ? +m[4] : null } : null;
  }finally{__P.x(__pi)}}
  function fullNameHtml(it) {var __pi=__P.e(4823);try{
    try {
      var h = getItemFullName(it);
      return String(h).replace(/\s*\(\d+\)\s*(<\/[^>]+>)?\s*$/, '$1');   // 核心全名尾巴帶整疊數量,數量我們自己顯示
    } catch (e) {}
    try { return esc(ITEMS()[it.id].n); } catch (e) { return esc(it.id); }
  }finally{__P.x(__pi)}}
  function iconOf(d) {var __pi=__P.e(4824);try{ try { return getIconUrl(d); } catch (e) { return (d && d.img) || ''; } }finally{__P.x(__pi)}}

  // 詞綴分數:三種各算 1(白板 0 ～ 三詞綴 3)。用來決定「保留哪一件」與清單排序。
  function affixScore(it) {var __pi=__P.e(4825);try{
    var s = 0;
    if (it.bless === true) s++;
    if (it.anc) s++;
    if (it.attr) s++;
    var pi = plusInfo(it.id);   // +N／第二詞綴／昇華／至高的支配：排在白板與一般詞綴前面（保留的是最好的那件）
    if (pi) s += 10 * pi.n + (pi.fx ? 5 : 0) + (pi.asc != null ? 200 + 20 * pi.asc : 0) + (pi.evo != null ? 300 : 0);
    return s;
  }finally{__P.x(__pi)}}
  function variantKey(it) {var __pi=__P.e(4826);try{
    return (it.id && it.id.indexOf('~') > 0 ? it.id + '#' : '') + (it.bless === true ? 'B' : '') + '|' + (it.anc || '') + '|' + (it.attr || '') + '|' + (Math.floor(Number(it.en) || 0));
  }finally{__P.x(__pi)}}
  function affixPills(it) {var __pi=__P.e(4827);try{
    var out = '';
    if (it.bless === true) out += '<i class="rb-pill rb-pill-bless">祝福</i>';
    if (it.anc) out += '<i class="rb-pill rb-pill-anc">遠古系</i>';
    if (it.attr) out += '<i class="rb-pill rb-pill-attr">屬性</i>';
    return out;
  }finally{__P.x(__pi)}}
  function sellPriceOf(it) {var __pi=__P.e(4828);try{ try { return Math.max(0, Math.floor(getSellPrice(it) || 0)); } catch (e) { return 0; } }finally{__P.x(__pi)}}
  function entryCnt(it) {var __pi=__P.e(4829);try{
    var n = Math.floor(Number(it && it.cnt));
    return (isFinite(n) && n >= 1) ? n : 1;
  }finally{__P.x(__pi)}}

  function warehouseItems() {var __pi=__P.e(4830);try{
    try {
      if (typeof loadWarehouse !== 'function') return [];
      var w = loadWarehouse();
      return (w && Array.isArray(w.items)) ? w.items : [];
    } catch (e) { return []; }
  }finally{__P.x(__pi)}}

  // ── 龍鑽(潘朵拉共用資料) ──────────────────────────────────
  function diaReady() {var __pi=__P.e(4831);try{
    return typeof window.pandoraGetSharedDiamonds === 'function' && typeof window.pandoraAdjustSharedDiamonds === 'function';
  }finally{__P.x(__pi)}}
  function diaBalance() {var __pi=__P.e(4832);try{
    if (!diaReady()) return 0;
    var n = Number(window.pandoraGetSharedDiamonds());
    return isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  }finally{__P.x(__pi)}}
  function diaAdjust(delta) {var __pi=__P.e(4833);try{
    if (!diaReady()) return { ok: false, error: '龍之鑽石系統未就緒。' };
    var r = window.pandoraAdjustSharedDiamonds(delta) || {};
    if (r.ok) return { ok: true };
    return { ok: false, error: r.error || (r.busy ? '共用資料忙碌中，請稍後再試。' : '龍之鑽石異動失敗。') };
  }finally{__P.x(__pi)}}
  // 動過共用鑽石就得確認角色存檔真的落盤,否則兩份資料不同步。saveGame 回非 true 一律當沒成功。
  function persistOk() {var __pi=__P.e(4834);try{
    try { return typeof saveGame === 'function' && saveGame() === true; }
    catch (e) { console.warn('[AFK-relicbatch] saveGame failed', e); return false; }
  }finally{__P.x(__pi)}}

  // ── 掃描:把背包＋倉庫的遺物依 id 分組、組內依詞綴分列 ──────
  var groups = [];      // [{ id, def, name, icon, total, locked, keepKey, variants:[...] , expanded }]
  var sel = Object.create(null);   // rowKey('id::variantKey') -> 要整理幾件(true = 全部;舊寫法相容)
  // 2026-11-28 玩家建議:每列可以設數量,不必整列全賣;「全選／只選白板」可以每種另外多留 N 件
  var KEEPN_KEY = 'afk.relicbatch.keepN';
  var keepN = 0;
  try { keepN = Math.max(0, Math.min(999, parseInt(localStorage.getItem(KEEPN_KEY), 10) || 0)); } catch (e) {}
  var filter = 'avail';
  var search = '';

  function scan() {var __pi=__P.e(4840);try{
    var p = P(), items = ITEMS();
    groups = [];
    if (!p || !items) return;
    var byId = Object.create(null);

    function add(it, source) {var __pi=__P.e(4835);try{
      if (!it || !it.id || !isRelicId(it.id)) return;
      if (it.lock) { (byId[baseIdOf(it.id)] = byId[baseIdOf(it.id)] || newGroup(baseIdOf(it.id))).locked += entryCnt(it); return; }   // 上鎖的只計數、不列入
      var gid = baseIdOf(it.id), g = byId[gid] = byId[gid] || newGroup(gid);
      var k = variantKey(it);
      var v = g.vmap[k];
      if (!v) {
        v = g.vmap[k] = { key: k, sample: it, cnt: 0, inv: 0, wh: 0, score: affixScore(it), gold: sellPriceOf(it), plus: String(it.id).indexOf('~') > 0 };
        g.variants.push(v);
      }
      var n = entryCnt(it);
      v.cnt += n;
      if (source === 'warehouse') v.wh += n; else v.inv += n;
      g.total += n;
    }finally{__P.x(__pi)}}
    function newGroup(id) {var __pi=__P.e(4836);try{
      var d = items[id];
      return { id: id, def: d, name: (d && d.n) || id, icon: iconOf(d), total: 0, locked: 0, vmap: Object.create(null), variants: [], keepKey: null, expanded: false };
    }finally{__P.x(__pi)}}

    (Array.isArray(p.inv) ? p.inv : []).forEach(function (it) { add(it, 'inventory'); });
    warehouseItems().forEach(function (it) { add(it, 'warehouse'); });

    for (var id in byId) {
      var g = byId[id];
      if (!g.total) continue;                         // 只有上鎖的 → 整組不列
      g.variants.sort(function (a, b) {var __pi=__P.e(4837);try{               // 好的排前面:詞綴多 → 賣價高 → key 穩定
        return (b.score - a.score) || (b.gold - a.gold) || (a.key < b.key ? -1 : 1);
      }finally{__P.x(__pi)}});
      // 自動保留最好的那一件「基底 id」遺物(+N 等衍生 id 不算:留著它擋不住抽獎池,見檔頭)
      var baseV = g.variants.filter(function (v) { return !v.plus; });
      g.keepKey = baseV.length ? baseV[0].key : null;
      g.variants.forEach(function (v) {var __pi=__P.e(4838);try{ v.avail = v.cnt - (v.key === g.keepKey ? KEEP_PER_ID : 0); }finally{__P.x(__pi)}});
      g.availTotal = g.variants.reduce(function (s, v) { return s + Math.max(0, v.avail); }, 0);
      delete g.vmap;
      groups.push(g);
    }
    groups.sort(function (a, b) {var __pi=__P.e(4839);try{ return (b.availTotal - a.availTotal) || (a.name < b.name ? -1 : 1); }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}

  function rowKey(gid, vkey) { return gid + '::' + vkey; }
  function visibleGroups() {var __pi=__P.e(4843);try{
    var q = search.trim();
    return groups.filter(function (g) {var __pi=__P.e(4842);try{
      if (q && String(g.name).indexOf(q) < 0) return false;
      if (filter === 'all') return true;
      if (filter === 'avail') return g.availTotal > 0;
      if (filter === 'plain') return g.variants.some(function (v) {var __pi=__P.e(4841);try{ return v.score === 0 && v.avail > 0; }finally{__P.x(__pi)}});
      if (filter === 'affix') return g.variants.some(function (v) { return v.score > 0 && v.avail > 0; });
      return true;
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}
  function selectableRows(g) {var __pi=__P.e(4844);try{
    return g.variants.filter(function (v) { return v.avail > 0; });
  }finally{__P.x(__pi)}}
  // 這一列實際要整理幾件(沒選 → 0;超過可整理件數就壓回去)
  function qtyOf(g, v) {var __pi=__P.e(4845);try{
    if (!(v.avail > 0)) return 0;
    var q = sel[rowKey(g.id, v.key)];
    if (!q) return 0;
    if (q === true) return v.avail;
    q = Math.floor(Number(q) || 0);
    return Math.max(0, Math.min(v.avail, q));
  }finally{__P.x(__pi)}}
  // 全選／只選白板:pick(v) 決定哪些列要勾;每種遺物從最好的開始先多留 keepN 件,剩下的才選進去
  function pickRows(pick) {var __pi=__P.e(4848);try{
    visibleGroups().forEach(function (g) {var __pi=__P.e(4847);try{
      var left = keepN;
      selectableRows(g).forEach(function (v) {var __pi=__P.e(4846);try{   // variants 已依「好的排前面」排序
        if (!pick(v)) return;
        var skip = Math.min(left, v.avail);
        left -= skip;
        var q = v.avail - skip;
        var k = rowKey(g.id, v.key);
        if (q > 0) sel[k] = q; else delete sel[k];
      }finally{__P.x(__pi)}});
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}
  function selTotals() {var __pi=__P.e(4851);try{
    var n = 0, gold = 0, dia = 0, plus = 0;
    groups.forEach(function (g) {var __pi=__P.e(4850);try{
      g.variants.forEach(function (v) {var __pi=__P.e(4849);try{
        var q = qtyOf(g, v);
        if (q > 0) { n += q; gold += q * v.gold; dia += q * diaOf(v.sample && v.sample.id); if (v.plus) plus += q; }
      }finally{__P.x(__pi)}});
    }finally{__P.x(__pi)}});
    return { n: n, gold: gold, dia: dia, plus: plus };
  }finally{__P.x(__pi)}}

  // ── 版面 ──────────────────────────────────────────────────
  var layer = null, searchTimer = null;

  function build() {var __pi=__P.e(4862);try{
    var m = document.createElement('div');
    m.id = 'rb-modal';
    m.innerHTML =
      '<div class="rb-box">' +
        '<div class="rb-head">' +
          '<div class="rb-title">🏺 遺物整理</div>' +
          '<div class="rb-bal" id="rb-bal"></div>' +
          '<button id="rb-x" class="rb-x" type="button" aria-label="關閉">✕</button>' +
        '</div>' +
        '<div class="rb-tools">' +
          '<input id="rb-search" class="rb-search" type="search" placeholder="搜尋遺物名稱…" autocomplete="off">' +
          '<div class="rb-chips" id="rb-chips">' +
            '<button class="rb-chip is-on" data-f="avail" type="button">可整理</button>' +
            '<button class="rb-chip" data-f="plain" type="button">白板</button>' +
            '<button class="rb-chip" data-f="affix" type="button">有詞綴</button>' +
            '<button class="rb-chip" data-f="all" type="button">全部</button>' +
          '</div>' +
        '</div>' +
        '<div class="rb-note">每個遺物會自動留最好的 1 件（未強化的），標「保留」的那列不會被清掉。強化過的（+N、昇華）可以賣，但「全選」不會勾到，要自己點。選取後可以用 －／＋ 調整這一列要整理幾件。</div>' +
        '<div class="rb-acts">' +
          '<button id="rb-all" class="rb-mini" type="button">全選</button>' +
          '<button id="rb-plain" class="rb-mini" type="button">只選白板</button>' +
          '<button id="rb-none" class="rb-mini" type="button">取消選取</button>' +
          '<label class="rb-keepn" title="按「全選」「只選白板」時，每種遺物除了自動保留的那 1 件，再從最好的開始多留這麼多件">' +
            '每種多留 <input id="rb-keepn" class="rb-num" type="number" min="0" max="999" step="1" inputmode="numeric" value="' + keepN + '"> 件' +
          '</label>' +
        '</div>' +
        '<div id="rb-list" class="rb-list"></div>' +
        '<div class="rb-foot">' +
          '<div class="rb-sum" id="rb-sum"></div>' +
          '<div class="rb-btns">' +
            '<button id="rb-sell" class="rb-go rb-go-gold" type="button" disabled>賣出換金幣</button>' +
            '<button id="rb-dia" class="rb-go rb-go-dia" type="button" disabled>回收換龍鑽</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(m);

    m.addEventListener('click', function (e) { if (e.target === m) close(); });
    document.getElementById('rb-x').addEventListener('click', close);
    document.getElementById('rb-sell').addEventListener('click', function () { runAction('gold'); });
    document.getElementById('rb-dia').addEventListener('click', function () { runAction('dia'); });

    document.getElementById('rb-all').addEventListener('click', function () {var __pi=__P.e(4852);try{
      pickRows(function (v) { return !v.plus; });   // 強化過的要自己點
      render();
    }finally{__P.x(__pi)}});
    document.getElementById('rb-plain').addEventListener('click', function () {var __pi=__P.e(4853);try{
      sel = Object.create(null);
      pickRows(function (v) { return v.score === 0 && !v.plus; });
      render();
    }finally{__P.x(__pi)}});
    var kn = document.getElementById('rb-keepn');
    kn.addEventListener('change', function () {var __pi=__P.e(4854);try{
      keepN = Math.max(0, Math.min(999, Math.floor(Number(kn.value) || 0)));
      kn.value = keepN;
      try { localStorage.setItem(KEEPN_KEY, String(keepN)); } catch (e) {}
    }finally{__P.x(__pi)}});
    document.getElementById('rb-none').addEventListener('click', function () {var __pi=__P.e(4855);try{ sel = Object.create(null); render(); }finally{__P.x(__pi)}});

    document.getElementById('rb-chips').addEventListener('click', function (e) {var __pi=__P.e(4856);try{
      var b = e.target.closest ? e.target.closest('.rb-chip') : null;
      if (!b) return;
      filter = b.dataset.f;
      render();
    }finally{__P.x(__pi)}});

    var s = document.getElementById('rb-search');
    s.addEventListener('input', function () {var __pi=__P.e(4858);try{
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () {var __pi=__P.e(4857);try{
        search = s.value || '';
        var lv = document.getElementById('rb-list'); if (lv) lv.scrollTop = 0;
        render();
      }finally{__P.x(__pi)}}, 150);
    }finally{__P.x(__pi)}});

    // 事件委派:展開/收合整組、切換單列勾選
    document.getElementById('rb-list').addEventListener('click', function (e) {var __pi=__P.e(4859);try{
      var head = e.target.closest ? e.target.closest('.rb-g-head') : null;
      if (head) {
        var g0 = groups.filter(function (x) { return x.id === head.dataset.id; })[0];
        if (g0) { g0.expanded = !g0.expanded; render(); }
        return;
      }
      var row = e.target.closest ? e.target.closest('.rb-v[data-k]') : null;
      if (!row) return;
      var k = row.dataset.k;
      var qb = e.target.closest('[data-q]');
      if (qb || e.target.closest('.rb-q')) {   // 數量控制:不切換勾選
        if (!qb) return;
        var av = Number(row.dataset.av) || 0;
        var cur = sel[k] === true ? av : Math.floor(Number(sel[k]) || 0);
        var op = qb.dataset.q;
        var nq = op === 'all' ? av : op === '+' ? cur + 1 : cur - 1;
        nq = Math.max(1, Math.min(av, nq));
        sel[k] = nq;
        render();
        return;
      }
      if (sel[k]) delete sel[k]; else sel[k] = true;
      render();
    }finally{__P.x(__pi)}});
    // 直接打數字(按 Enter 或離開輸入框才生效,避免打到一半畫面重畫)
    document.getElementById('rb-list').addEventListener('change', function (e) {var __pi=__P.e(4860);try{
      var inp = e.target;
      if (!inp || !inp.classList || !inp.classList.contains('rb-qin')) return;
      var row = inp.closest('.rb-v[data-k]');
      if (!row) return;
      var av = Number(row.dataset.av) || 0;
      var nq = Math.floor(Number(inp.value) || 0);
      if (nq <= 0) delete sel[row.dataset.k];
      else sel[row.dataset.k] = Math.min(av, nq);
      render();
    }finally{__P.x(__pi)}});
    document.getElementById('rb-list').addEventListener('keydown', function (e) {var __pi=__P.e(4861);try{
      if (e.key === 'Enter' && e.target && e.target.classList && e.target.classList.contains('rb-qin')) e.target.blur();
    }finally{__P.x(__pi)}});
  }finally{__P.x(__pi)}}

  function render() {var __pi=__P.e(4863);try{
    var host = document.getElementById('rb-list');
    if (!host) return;
    var chips = document.querySelectorAll('#rb-chips .rb-chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('is-on', chips[i].dataset.f === filter);

    var vis = visibleGroups();
    if (!vis.length) {
      host.innerHTML = '<div class="rb-empty">' +
        (groups.length ? '沒有符合的遺物。' : '背包和倉庫裡沒有可整理的遺物。') + '</div>';
    } else {
      host.innerHTML = vis.map(renderGroup).join('');
    }

    var t = selTotals();
    var sum = document.getElementById('rb-sum');
    if (sum) {
      sum.innerHTML = t.n
        ? '已選 <b>' + t.n + '</b> 件　<span class="rb-gold">💰 ' + t.gold.toLocaleString() + '</span>　<span class="rb-dia">🔷 ' + t.dia + '</span>'
        : '<span class="rb-dim">點一列來選取</span>';
    }
    var bd = document.getElementById('rb-dia'), bs = document.getElementById('rb-sell');
    if (bs) bs.disabled = !t.n;
    if (bd) { bd.disabled = !t.n; bd.style.display = diaReady() ? '' : 'none'; }
    var bal = document.getElementById('rb-bal');
    if (bal) bal.innerHTML = diaReady() ? '🔷 <b>' + diaBalance().toLocaleString() + '</b>' : '';
  }finally{__P.x(__pi)}}

  function renderGroup(g) {var __pi=__P.e(4865);try{
    var picked = selectableRows(g).reduce(function (s, v) { return s + qtyOf(g, v); }, 0);
    var head =
      '<div class="rb-g-head' + (g.expanded ? ' is-open' : '') + '" data-id="' + esc(g.id) + '">' +
        '<img class="rb-ico" src="' + esc(g.icon) + '" alt="" onerror="this.style.visibility=\'hidden\'">' +
        '<div class="rb-g-main">' +
          '<div class="rb-g-name">' + esc(g.name) + '</div>' +
          '<div class="rb-g-sub">共 ' + g.total + ' 件' +
            (g.availTotal ? '　可整理 <b>' + g.availTotal + '</b>' : '　<span class="rb-dim">只有保留的那件</span>') +
            (g.locked ? '　<span class="rb-lockdim">🔒 ' + g.locked + '</span>' : '') +
          '</div>' +
        '</div>' +
        (picked ? '<span class="rb-count">已選 ' + picked + '</span>' : '') +
        '<span class="rb-caret">' + (g.expanded ? '▾' : '▸') + '</span>' +
      '</div>';
    if (!g.expanded) return '<div class="rb-g">' + head + '</div>';

    var rows = g.variants.map(function (v) {var __pi=__P.e(4864);try{
      var keep = (v.key === g.keepKey);
      var k = rowKey(g.id, v.key);
      var q = qtyOf(g, v);
      var isSel = q > 0;
      var srcTxt = [];
      if (v.inv) srcTxt.push('背包 ' + v.inv);
      if (v.wh) srcTxt.push('倉庫 ' + v.wh);
      return '<div class="rb-v' + (isSel ? ' is-sel' : '') + (v.avail > 0 ? '' : ' is-keep') + '"' +
             (v.avail > 0 ? ' data-k="' + esc(k) + '" data-av="' + v.avail + '"' : '') + '>' +
        '<span class="rb-ck' + (isSel ? ' on' : '') + '">' + (v.avail > 0 ? (isSel ? '✓' : '') : '🔒') + '</span>' +
        '<span class="rb-v-name">' + fullNameHtml(v.sample) + affixPills(v.sample) + '</span>' +
        '<span class="rb-v-src">' + esc(srcTxt.join('・')) + '</span>' +
        (isSel && v.avail > 1
          ? '<span class="rb-q">' +
              '<button class="rb-qb" type="button" data-q="-"' + (q <= 1 ? ' disabled' : '') + '>－</button>' +
              '<input class="rb-qin rb-num" type="number" min="1" max="' + v.avail + '" step="1" inputmode="numeric" value="' + q + '">' +
              '<button class="rb-qb" type="button" data-q="+"' + (q >= v.avail ? ' disabled' : '') + '>＋</button>' +
              '<button class="rb-qb rb-qall" type="button" data-q="all"' + (q >= v.avail ? ' disabled' : '') + '>全部</button>' +
            '</span>'
          : '') +
        '<span class="rb-v-n">' +
          (keep && v.cnt > v.avail ? '<i class="rb-pill rb-pill-keep">保留 1</i>' : '') +
          (v.avail > 0 ? (isSel && v.avail > 1 ? '/ ' : '') + '<b>' + v.avail + '</b> 件' : '') +
        '</span>' +
        // 整列都被保留(avail 0)就不印價格——那是「拿不到的錢」,寫出來只會誤導
        (v.avail > 0
          ? '<span class="rb-v-price"><i class="rb-gold">💰 ' + (v.gold * (q || v.avail)).toLocaleString() + '</i>' +
            (diaReady() ? '<i class="rb-dia">🔷 ' + ((q || v.avail) * diaOf(v.sample && v.sample.id)) + '</i>' : '') + '</span>'
          : '<span class="rb-v-price"></span>') +
      '</div>';
    }finally{__P.x(__pi)}}).join('');
    return '<div class="rb-g is-open">' + head + '<div class="rb-vs">' + rows + '</div></div>';
  }finally{__P.x(__pi)}}

  // ── 執行 ──────────────────────────────────────────────────
  // 依「目前選取」重新從實際資料取件(不用畫面上的快照),回傳 { ok, taken, gold, restore }
  function consumeSelected() {var __pi=__P.e(4870);try{
    var p = P();
    if (!p || !Array.isArray(p.inv)) return { ok: false, error: '角色資料尚未就緒。' };

    var want = Object.create(null);   // id\0vkey -> 還要拿幾件
    var goldSum = 0, takenTotal = 0;
    groups.forEach(function (g) {var __pi=__P.e(4867);try{
      g.variants.forEach(function (v) {var __pi=__P.e(4866);try{
        var q = qtyOf(g, v);
        if (q > 0) want[rowKey(g.id, v.key)] = q;
      }finally{__P.x(__pi)}});
    }finally{__P.x(__pi)}});

    var invSnap = p.inv.map(function (it) { return it; });
    var invCnt = p.inv.map(entryCnt);
    var whBefore = null;

    // 背包
    var removeInv = [];
    for (var i = 0; i < p.inv.length; i++) {
      var it = p.inv[i];
      if (!it || it.lock || !isRelicId(it.id)) continue;
      var k = rowKey(baseIdOf(it.id), variantKey(it));
      if (!want[k]) continue;
      var take = Math.min(entryCnt(it), want[k]);
      if (take <= 0) continue;
      want[k] -= take; takenTotal += take; goldSum += take * sellPriceOf(it);
      var left = entryCnt(it) - take;
      if (left <= 0) removeInv.push(it); else it.cnt = left;
    }
    if (removeInv.length) p.inv = p.inv.filter(function (x) { return removeInv.indexOf(x) < 0; });

    // 倉庫(整份讀出→改→寫回,失敗就整串放棄)
    var needWh = false;
    for (var kk in want) { if (want[kk] > 0) { needWh = true; break; } }
    if (needWh) {
      var w = null;
      try { w = (typeof loadWarehouse === 'function') ? loadWarehouse() : null; } catch (e) {}
      if (!w || !Array.isArray(w.items)) { restoreInv(); return { ok: false, error: '讀不到倉庫資料，請重開視窗再試。' }; }
      whBefore = JSON.parse(JSON.stringify(w));
      var removeWh = [];
      for (var j = 0; j < w.items.length; j++) {
        var wi = w.items[j];
        if (!wi || wi.lock || !isRelicId(wi.id)) continue;
        var wk = rowKey(baseIdOf(wi.id), variantKey(wi));
        if (!want[wk]) continue;
        var wtake = Math.min(entryCnt(wi), want[wk]);
        if (wtake <= 0) continue;
        want[wk] -= wtake; takenTotal += wtake; goldSum += wtake * sellPriceOf(wi);
        var wleft = entryCnt(wi) - wtake;
        if (wleft <= 0) removeWh.push(wi); else wi.cnt = wleft;
      }
      if (removeWh.length) w.items = w.items.filter(function (x) { return removeWh.indexOf(x) < 0; });
      var okw = false;
      try { okw = (typeof saveWarehouse === 'function') && saveWarehouse(w) !== false; } catch (e) { okw = false; }
      if (!okw) { restoreInv(); return { ok: false, error: '倉庫寫入失敗，什麼都沒有變動。' }; }
    }

    function restoreInv() {var __pi=__P.e(4868);try{
      p.inv = invSnap;
      for (var z = 0; z < invSnap.length; z++) invSnap[z].cnt = invCnt[z];
    }finally{__P.x(__pi)}}
    function restoreAll() {var __pi=__P.e(4869);try{
      restoreInv();
      if (whBefore) {
        try { if (typeof loadWarehouse === 'function') loadWarehouse(); } catch (e) {}   // 先重讀,讓 js/12 的 uid 快照跟上(同 js/24 的回滾註解)
        try { if (typeof saveWarehouse === 'function') saveWarehouse(whBefore); } catch (e) {}
      }
    }finally{__P.x(__pi)}}
    return { ok: true, taken: takenTotal, gold: goldSum, restore: restoreAll };
  }finally{__P.x(__pi)}}

  function runAction(mode) {var __pi=__P.e(4871);try{
    if (!loaded()) return;
    var t = selTotals();
    if (!t.n) return;
    if (mode === 'dia' && !diaReady()) return;

    var msg = mode === 'dia'
      ? '回收 ' + t.n + ' 件遺物，換 ' + t.dia + ' 顆龍之鑽石？'
      : '賣出 ' + t.n + ' 件遺物，換 ' + t.gold.toLocaleString() + ' 金幣？';
    if (t.plus) msg += '\n其中 ' + t.plus + ' 件是強化過的遺物（+N／第二詞綴／昇華）。';
    var go = function () { doAction(mode); };
    if (window.AFK_UI && typeof AFK_UI.confirm === 'function') {
      AFK_UI.confirm({ title: mode === 'dia' ? '回收換龍鑽' : '賣出換金幣', message: msg + '\n交出去就拿不回來。', okText: '確定', cancelText: '取消', danger: true, onOk: go });
    } else if (typeof confirm === 'function') {
      if (confirm(msg + ' 交出去就拿不回來。')) go();
    } else { go(); }
  }finally{__P.x(__pi)}}

  function doAction(mode) {var __pi=__P.e(4872);try{
    var t = selTotals();
    var p = P();
    if (!p || !t.n) return;

    // 🚨 先加鑽再消耗:萬一中途整個分頁掛掉,玩家是「拿了鑽石但東西還在」,而不是「東西沒了卻什麼都沒拿」。
    var diaGiven = 0;
    if (mode === 'dia') {
      var r = diaAdjust(t.dia);
      if (!r.ok) { toast(r.error || '龍之鑽石異動失敗。', true); return; }
      diaGiven = t.dia;
    }

    var res = consumeSelected();
    if (!res.ok) {
      if (diaGiven) diaAdjust(-diaGiven);
      toast(res.error || '整理失敗，什麼都沒有變動。', true);
      return;
    }

    var goldBefore = Math.max(0, Math.floor(Number(p.gold) || 0));
    if (mode === 'gold') p.gold = goldBefore + res.gold;

    if (!persistOk()) {   // 存檔沒落盤 → 整串退回去(鑽石也要扣回來,否則兩份資料不同步)
      if (mode === 'gold') p.gold = goldBefore;
      res.restore();
      if (diaGiven) diaAdjust(-diaGiven);
      toast('存檔失敗，什麼都沒有變動。', true);
      return;
    }

    sel = Object.create(null);
    try { if (typeof renderTabs === 'function') renderTabs(true); } catch (e) {}
    try { if (typeof updateUI === 'function') updateUI(); } catch (e) {}
    toast(mode === 'dia'
      ? '整理了 ' + res.taken + ' 件遺物，獲得龍之鑽石 × ' + diaGiven + '。'
      : '整理了 ' + res.taken + ' 件遺物，獲得 ' + res.gold.toLocaleString() + ' 金幣。');
    scan();
    render();
  }finally{__P.x(__pi)}}

  function toast(text, bad) {var __pi=__P.e(4873);try{
    try {
      if (typeof logSys === 'function') {
        logSys('<span class="' + (bad ? 'text-red-400' : 'text-amber-300') + '">' + esc(text) + '</span>');
        return;
      }
    } catch (e) {}
    try { console.log('[AFK-relicbatch] ' + text); } catch (e) {}
  }finally{__P.x(__pi)}}

  // ── 開關視窗 ──────────────────────────────────────────────
  function open() {var __pi=__P.e(4874);try{
    if (!on()) return;
    if (!loaded()) return;
    if (!document.getElementById('rb-modal')) { injectCss(); build(); }
    try { if (window.AFK_BANNER) AFK_BANNER.remeasure(); } catch (e) {}
    sel = Object.create(null); filter = 'avail'; search = '';
    var s = document.getElementById('rb-search'); if (s) s.value = '';
    var lv = document.getElementById('rb-list'); if (lv) lv.scrollTop = 0;
    scan();
    document.getElementById('rb-modal').style.display = 'flex';
    render();
    layer = (window.AFK_UI && AFK_UI.openLayer) ? AFK_UI.openLayer(doClose) : null;   // 手機返回鍵 / ESC 可關
  }finally{__P.x(__pi)}}
  function close() {var __pi=__P.e(4875);try{ if (layer && window.AFK_UI) AFK_UI.closeLayer(layer); else doClose(); }finally{__P.x(__pi)}}
  function doClose() {var __pi=__P.e(4876);try{
    layer = null;
    var m = document.getElementById('rb-modal');
    if (m) m.style.display = 'none';
  }finally{__P.x(__pi)}}

  // ── 入口 ①:遺物收集冊頁首 ────────────────────────────────
  function hookRelicBook() {var __pi=__P.e(4878);try{
    if (typeof window.renderRelicBook !== 'function' || window.renderRelicBook.__afkRelicBatch) return false;
    var orig = window.renderRelicBook;
    window.renderRelicBook = function () {var __pi=__P.e(4877);try{
      var ret = orig.apply(this, arguments);
      if (on()) {
        try {
          var host = document.getElementById('relic-book-body');
          if (host && !host.querySelector('#rb-open')) {
            var b = document.createElement('button');
            b.id = 'rb-open'; b.type = 'button'; b.className = 'rb-open';
            b.innerHTML = '🧹 整理重複遺物';
            b.addEventListener('click', open);
            host.insertBefore(b, host.firstChild);
          }
        } catch (e) { /* 入口沒插上不影響功能本體 */ }
      }
      return ret;
    }finally{__P.x(__pi)}};
    window.renderRelicBook.__afkRelicBatch = true;
    return true;
  }finally{__P.x(__pi)}}

  // ── 入口 ②:自動化分頁的「🔌 外掛」列(沿用 afk-training / afk-dex 的共用列) ──
  function injectAutoNav() {var __pi=__P.e(4879);try{
    var panel = document.getElementById('tab-automation');
    if (!panel) return false;
    if (document.getElementById('m-afk-nav-relicbatch')) return true;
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
    b.id = 'm-afk-nav-relicbatch'; b.type = 'button';
    b.className = 'btn py-2 text-sm bg-slate-700 hover:bg-slate-600 border-slate-500';
    b.style.width = '100%'; b.style.marginTop = '8px';
    b.textContent = '🏺 遺物整理';
    b.addEventListener('click', open);
    row.appendChild(b);
    return true;
  }finally{__P.x(__pi)}}

  // ── CSS ───────────────────────────────────────────────────
  function injectCss() {var __pi=__P.e(4880);try{
    if (document.getElementById('rb-css')) return;
    var st = document.createElement('style');
    st.id = 'rb-css';
    st.textContent = [
      /* 遺物收集冊頁首那顆入口鈕 */
      '.rb-open{display:block;width:100%;margin:0 0 12px;padding:9px 12px;border:1px solid #0e7490;border-radius:9px;',
      '  background:linear-gradient(135deg,#0b3b4f,#0e5a70);color:#a5f3fc;font-weight:800;font-size:14px;cursor:pointer;',
      '  font-family:inherit;transition:filter .12s;}',
      '.rb-open:hover{filter:brightness(1.18)}',
      /* 視窗外框:頂端讓開橫幅(--orig-bar-h 由 afk-banner 量;沒人設時 0 剛好正確) */
      '#rb-modal{position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:9700;background:rgba(2,6,23,.72);',
      '  display:none;align-items:center;justify-content:center;padding:14px;}',
      '.rb-box{width:min(720px,96vw);display:flex;flex-direction:column;',
      '  height:min(calc((100vh - var(--orig-bar-h,0px) - var(--m-nav-h,0px)) * .92),820px);',
      '  height:min(calc((100dvh - var(--orig-bar-h,0px) - var(--m-nav-h,0px)) * .92),820px);',
      '  background:#0b1220;border:2px solid #0e7490;border-radius:14px;overflow:hidden;',
      '  box-shadow:0 22px 60px rgba(0,0,0,.75);color:#e2e8f0;font-family:inherit;}',
      /* 標題列:沿用遺物收集冊的藍 */
      '.rb-head{flex:0 0 auto;display:flex;align-items:center;gap:10px;padding:11px 14px;',
      '  border-bottom:1px solid #155e75;background:linear-gradient(to bottom,#0b2e40,#08222e);}',
      '.rb-title{flex:1;min-width:0;font-size:17px;font-weight:900;color:#38bdf8;',
      '  text-shadow:0 0 6px rgba(56,189,248,.55);letter-spacing:.02em;}',
      '.rb-bal{flex:0 0 auto;font-size:13px;color:#a5f3fc;}',
      '.rb-x{flex:0 0 auto;width:30px;height:30px;border:1px solid #475569;border-radius:7px;background:#1e293b;',
      '  color:#cbd5e1;font-size:14px;line-height:1;cursor:pointer;padding:0;font-family:inherit;}',
      '.rb-x:hover{background:#334155}',
      /* 工具列 */
      '.rb-tools{flex:0 0 auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 14px 8px;}',
      '.rb-search{flex:1;min-width:150px;box-sizing:border-box;background:#0f172a;border:1px solid #334155;',
      '  color:#e2e8f0;border-radius:8px;padding:8px 11px;font-size:15px;font-family:inherit;}',
      '.rb-search:focus{outline:none;border-color:#0e7490}',
      '.rb-chips{display:flex;gap:5px;flex-wrap:wrap}',
      '.rb-chip{padding:6px 11px;border:1px solid #334155;border-radius:999px;background:#0f172a;color:#94a3b8;',
      '  font-size:12.5px;font-weight:700;cursor:pointer;font-family:inherit;transition:all .12s;}',
      '.rb-chip:hover{border-color:#475569;color:#cbd5e1}',
      '.rb-chip.is-on{background:#0e7490;border-color:#22d3ee;color:#ecfeff}',
      '.rb-note{flex:0 0 auto;padding:0 14px 8px;font-size:12px;color:#7dd3fc;}',
      '.rb-acts{flex:0 0 auto;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:0 14px 9px;border-bottom:1px solid #1e293b;}',
      '.rb-mini{padding:5px 10px;border:1px solid #475569;border-radius:7px;background:#1e293b;color:#cbd5e1;',
      '  font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;}',
      '.rb-mini:hover{background:#334155}',
      /* 清單 */
      '.rb-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:9px 10px;}',
      '.rb-empty{padding:44px 16px;text-align:center;color:#64748b;font-size:13px;}',
      '.rb-g{margin-bottom:6px;border:1px solid #1e293b;border-radius:10px;background:#0f172a;overflow:hidden;}',
      '.rb-g.is-open{border-color:#155e75}',
      '.rb-g-head{display:flex;align-items:center;gap:10px;padding:8px 10px;cursor:pointer;transition:background .12s;}',
      '.rb-g-head:hover{background:#14203a}',
      '.rb-ico{flex:0 0 auto;width:38px;height:38px;object-fit:contain;}',
      '.rb-g-main{flex:1;min-width:0}',
      '.rb-g-name{font-size:14px;font-weight:800;color:#38bdf8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.rb-g-sub{font-size:11.5px;color:#94a3b8;margin-top:1px}',
      '.rb-g-sub b{color:#e2e8f0}',
      '.rb-count{flex:0 0 auto;font-size:11px;font-weight:800;color:#0b1220;background:#22d3ee;border-radius:999px;padding:2px 8px;}',
      '.rb-caret{flex:0 0 auto;color:#64748b;font-size:13px;width:12px;text-align:center}',
      '.rb-vs{border-top:1px solid #1e293b;background:#0b1220;padding:4px}',
      /* 詞綴列 */
      '.rb-v{display:flex;align-items:center;gap:8px;padding:7px 8px;border-radius:8px;cursor:pointer;',
      '  border:1px solid transparent;transition:background .1s,border-color .1s;}',
      '.rb-v:hover{background:#14203a}',
      '.rb-v.is-sel{background:#0c3a45;border-color:#22d3ee}',
      '.rb-v.is-keep{cursor:default;opacity:.62}',
      '.rb-v.is-keep:hover{background:transparent}',
      '.rb-ck{flex:0 0 auto;width:19px;height:19px;border:1px solid #475569;border-radius:5px;background:#0f172a;',
      '  display:flex;align-items:center;justify-content:center;font-size:12px;color:#0b1220;font-weight:900;}',
      '.rb-ck.on{background:#22d3ee;border-color:#22d3ee}',
      '.rb-v-name{flex:1;min-width:0;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.rb-v-src{flex:0 0 auto;font-size:10.5px;color:#64748b;white-space:nowrap}',
      '.rb-v-n{flex:0 0 auto;font-size:11.5px;color:#94a3b8;white-space:nowrap}',
      '.rb-v-n b{color:#e2e8f0;font-size:12.5px}',
      '.rb-v-price{flex:0 0 auto;display:flex;flex-direction:column;align-items:flex-end;gap:1px;font-size:10.5px;font-style:normal;min-width:66px}',
      '.rb-v-price i{font-style:normal}',
      /* 數量 */
      '.rb-q{flex:0 0 auto;display:inline-flex;align-items:center;gap:3px;cursor:default}',
      '.rb-qb{min-width:24px;height:24px;padding:0 6px;border-radius:6px;border:1px solid #155e75;background:#0f2a36;',
      '  color:#a5f3fc;font-size:12px;font-weight:800;cursor:pointer;font-family:inherit;}',
      '.rb-qb:disabled{opacity:.35;cursor:default}',
      '.rb-qb:not(:disabled):hover{background:#164e63}',
      '.rb-num{width:46px;height:24px;padding:0 4px;border-radius:6px;border:1px solid #334155;background:#0b1220;',
      '  color:#f8fafc;font-size:12px;text-align:center;font-family:inherit;-moz-appearance:textfield;}',
      '.rb-num::-webkit-inner-spin-button,.rb-num::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}',
      '.rb-keepn{display:inline-flex;align-items:center;gap:4px;margin-left:auto;font-size:11.5px;color:#94a3b8;white-space:nowrap}',
      '.rb-gold{color:#fbbf24;font-style:normal}',
      '.rb-dia{color:#67e8f9;font-style:normal}',
      '.rb-dim{color:#64748b}',
      '.rb-lockdim{color:#94a3b8}',
      /* 詞綴小標 */
      '.rb-pill{display:inline-block;margin-left:4px;padding:0 5px;border-radius:4px;font-size:9.5px;font-style:normal;',
      '  font-weight:800;line-height:15px;vertical-align:middle;}',
      '.rb-pill-bless{background:#1e3a8a;color:#bfdbfe}',
      '.rb-pill-anc{background:#4c1d95;color:#ddd6fe}',
      '.rb-pill-attr{background:#065f46;color:#a7f3d0}',
      '.rb-pill-keep{background:#334155;color:#e2e8f0;margin:0 5px 0 0}',
      /* 底部 */
      '.rb-foot{flex:0 0 auto;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 14px;',
      '  border-top:1px solid #155e75;background:#0a1729;}',
      '.rb-sum{flex:1;min-width:130px;font-size:13px;color:#cbd5e1}',
      '.rb-sum b{color:#f8fafc;font-size:15px}',
      '.rb-btns{display:flex;gap:8px}',
      '.rb-go{padding:9px 15px;border-radius:9px;border:1px solid;font-size:13.5px;font-weight:800;',
      '  cursor:pointer;font-family:inherit;transition:filter .12s;}',
      '.rb-go:disabled{opacity:.38;cursor:not-allowed}',
      '.rb-go:not(:disabled):hover{filter:brightness(1.16)}',
      '.rb-go-gold{border-color:#b45309;background:linear-gradient(135deg,#78350f,#b45309);color:#fef3c7}',
      '.rb-go-dia{border-color:#0891b2;background:linear-gradient(135deg,#0e5a70,#0891b2);color:#ecfeff}',
      /* 手機 */
      '@media(max-width:760px){',
      '  #rb-modal{padding:0}',
      '  .rb-box{width:100vw;border-radius:0;border-left:0;border-right:0;',
      '    height:calc(100vh - var(--orig-bar-h,0px) - var(--m-nav-h,0px));',
      '    height:calc(100dvh - var(--orig-bar-h,0px) - var(--m-nav-h,0px));}',
      '  .rb-v-src{display:none}',
      '  .rb-v{flex-wrap:wrap}',
      '  .rb-q{order:9;flex-basis:100%;justify-content:flex-end;margin-top:2px}',
      '  .rb-title{font-size:16px}',
      '  .rb-go{flex:1;padding:11px 10px}',
      '  .rb-btns{width:100%}',
      '}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }finally{__P.x(__pi)}}

  // ── 起動 ──────────────────────────────────────────────────
  function init() {var __pi=__P.e(4882);try{
    if (typeof isRelic !== 'function' || typeof getSellPrice !== 'function' || !ITEMS()) {
      console.warn('[AFK-relicbatch] 缺少 isRelic / getSellPrice / DB，遺物整理停用（遊戲照常運作）。');
      return;
    }
    injectCss();
    var okBook = hookRelicBook();
    var tries = 0;
    var t = setInterval(function () {var __pi=__P.e(4881);try{
      var okNav = injectAutoNav();
      if (okNav || ++tries > 40) clearInterval(t);
    }finally{__P.x(__pi)}}, 250);
    injectAutoNav();
    window.AFK_RELICBATCH = { open: open, close: close, groups: function () { scan(); return groups; } };
    console.log('[AFK-relicbatch] hooks OK — 遺物整理（賣金幣／回收換龍鑽 ' + DIA_PER_RELIC + ' 顆・每個遺物自動留 ' + KEEP_PER_ID + ' 件）'
      + (okBook ? '' : '・收集冊入口未掛上'));
  }finally{__P.x(__pi)}}

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
}finally{__P.x(__pi)}})();
