/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-knightnames.js, afk-junkquest.js, afk-relic-weapon-bridge.js, afk-relic-companions.js, afk-relic-defense-bridge.js, afk-relic-gm.js, afk-gm-skills.js, afk-relic-integration.js, afk-card-forms.js, afk-card-fx.js, afk-quickjunk.js, afk-itemguard.js, afk-forged-sprites.js */
;try{/*@ afk-knightnames.js */
/* ============================================================================
 * afk-knightnames.js — 守護騎士譯名：依詩蒂→伊席蘿蒂、朱利安→絲莉安、歐薇→歐文（玩家 2026-11-05）
 *   ＋變身形態譯名：伊詩蒂→伊席蘿蒂（玩家 2026-11-05；只改顯示，形態名照舊當 key，見檔尾「變身形態」一段）
 *
 * 只改玩家看得到的名字與說明，不動數值、掉落、行為。核心 js/00-data.js 不改，載入時在這裡改名：
 *   ‧怪物（依 id 找，名字對得上才改）：esti_enemy／siege_esti／julian_enemy／siege_julian／ovi_enemy／siege_ovi
 *   ‧NPC：DB.towns 裡的 npc_esti（名字與說明）；載入畫面的血盟陣營（js/13 updateLoadInfo 寫死的 esti→依詩蒂）
 *   ‧物品名稱與說明（依詩蒂變身卷軸、修練者英雄變身卷軸(依詩蒂)…天堂透視鏡匯入品，來源資料不改，重產也不會蓋掉）
 * 素材不改名：動畫資料夾、怪物圖示、音效檔都還是舊名字——
 *   ‧img 欄位原樣保留（assets/icons/monsters/<舊名>.png）
 *   ‧MOB_ANIM_NAMES 等名單／MOB_ANIM_ALIAS（新名→舊名所指的資料夾）／MOB_HURT_SFX、MOB_KILL_SFX 補上新名
 *   ‧舊名的條目全部留著（其他外掛或上游用舊名查，照樣找得到）
 * 撞名：「絲莉安」原本就是 Lv90 變身／卡牌形態的名字（RANGED_POLY_FORMS、MORPH_BATTLE_ALIAS、
 *   變身音效 _morphHurtOverride 都用變身名查 MOB_HURT_SFX／MOB_KILL_SFX）。新名字若已經是變身名，
 *   就不把它寫進音效表（否則變身成絲莉安時會改播血盟絲莉安的受傷／死亡音），改由下面包住 playMob* 用舊名查。
 *   變身收集冊的縮圖（afk-poly-codex「同名怪物有動畫就用怪物待機圖」）以 isRenamed() 排除。
 * 存檔：怪物、NPC、血盟陣營在存檔裡都是存 id（pledge:'esti'、bloodPledge），名字只用在顯示；
 *   存檔裡場上的怪（mapState.mobs）帶著名字，但讀檔時 changeMap(true) 會整排清空重生，不會留下舊名。
 * 經典模式一樣改名：經典只記 NPC id 與變身名單，沒有任何規則讀這幾個名字。
 * 不是開關（同 afk-npctext：純顯示文字）。載入順序：afk-castlewar、afk-ttmi-items 之後（它們會建立帶舊名的 NPC／物品），
 *   afk-matprice／afk-poly-codex 之前（它們載入時就把怪名記下來）。window load 時再跑一次，補上之後才加的 NPC／物品。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  if (typeof DB === 'undefined' || !DB.mobs || !DB.items) { console.warn('[AFK-knightnames] 找不到 DB，停用'); return; }

  var WORDS = [['依詩蒂', '伊席蘿蒂'], ['朱利安', '絲莉安'], ['歐薇', '歐文']];
  var MOBS = {
    esti_enemy: ['依詩蒂', '伊席蘿蒂'], siege_esti: ['依詩蒂公主', '伊席蘿蒂公主'],
    julian_enemy: ['朱利安', '絲莉安'], siege_julian: ['月光朱利安', '月光絲莉安'],
    ovi_enemy: ['歐薇', '歐文'], siege_ovi: ['月之精靈歐薇', '月之精靈歐文']
  };
  var OLD_RE = /依詩蒂|朱利安|歐薇/;
  var NEW_OF = Object.create(null), OLD_OF = Object.create(null);
  Object.keys(MOBS).forEach(function (id) { NEW_OF[MOBS[id][0]] = MOBS[id][1]; OLD_OF[MOBS[id][1]] = MOBS[id][0]; });
  var tx = function (s) {
    if (typeof s !== 'string' || !OLD_RE.test(s)) return s;
    WORDS.forEach(function (w) { s = s.split(w[0]).join(w[1]); });
    return s;
  };
  var GET = function (n) { try { return (0, eval)(n); } catch (e) { return null; } };

  // 新名字是不是本來就是某個變身的名字（撞名就不寫進以名字查的音效表）
  var isFormName = function (n) {
    try {
      if (typeof MORPH_BATTLE_ALIAS !== 'undefined' && Object.prototype.hasOwnProperty.call(MORPH_BATTLE_ALIAS, n)) return true;
      if (typeof MORPH_BATTLE_ANIM !== 'undefined' && MORPH_BATTLE_ANIM.has && MORPH_BATTLE_ANIM.has(n)) return true;
      if (typeof RANGED_POLY_FORMS !== 'undefined' && RANGED_POLY_FORMS.has && RANGED_POLY_FORMS.has(n)) return true;
      if (typeof POLY_TIERS !== 'undefined') for (var i = 0; i < POLY_TIERS.length; i++) {
        var fs = (POLY_TIERS[i] && POLY_TIERS[i].forms) || [];
        for (var j = 0; j < fs.length; j++) if (fs[j] && fs[j].n === n) return true;
      }
    } catch (e) {}
    return false;
  };

  function renameMobs() {
    Object.keys(MOBS).forEach(function (id) { var d = DB.mobs[id]; if (d && d.n === MOBS[id][0]) d.n = MOBS[id][1]; });
  }

  var SETS = ['MOB_ANIM_NAMES', 'MOB_ANIM_BAKED_SHADOW', 'MOB_SHADOW_TINT', 'MOB_ANIM_BIG', 'MOB_ANIM_SMALL', 'MOB_ANIM_SPRITE_SHADOW', 'MOB_ANIM_WEAPON_FX', 'MOB_ANIM_WEAPON_FX2', 'MOB_ANIM_8DIR'];
  var OBJS = ['MOB_ANIM_SKILL_FX', 'MOB_YLIFT', 'MOB_ANIM_DEATH_FX', 'BOSS_ENTRANCE_FX', 'SIEGE_BUILD_POS'];
  var SFX = ['MOB_HURT_SFX', 'MOB_KILL_SFX', 'MOB_ATTACK_SFX', 'MOB_SKILL_SFX', 'MOB_ATTACK_SWING'];
  function aliasAssets() {
    Object.keys(NEW_OF).forEach(function (o) {
      var n = NEW_OF[o];
      try {
        var names = GET('MOB_ANIM_NAMES');
        if (names && names.has && names.has(o) && typeof MOB_ANIM_ALIAS !== 'undefined') {
          var dir = MOB_ANIM_ALIAS[o] || o;   // 資料夾維持舊名（或舊名本來就借用的資料夾）
          if (MOB_ANIM_ALIAS[n] !== dir) { MOB_ANIM_ALIAS[n] = dir; try { if (typeof _mobAnimCache !== 'undefined') delete _mobAnimCache[n]; } catch (e) {} }
        }
        SETS.map(GET).forEach(function (s) {
          if (!s) return;
          if (s.has && s.add) { if (s.has(o)) s.add(n); }
          else if (typeof s === 'object' && s[o] != null && s[n] == null) s[n] = s[o];
        });
        OBJS.map(GET).forEach(function (t) { if (t && t[o] != null && t[n] == null) t[n] = t[o]; });
        if (!isFormName(n)) SFX.map(GET).forEach(function (t) { if (t && t[o] != null && t[n] == null) t[n] = t[o]; });
      } catch (e) { console.warn('[AFK-knightnames] 素材別名失敗', o, e); }
    });
  }

  // 物品：名字與說明（重量表、圖示表以物品名為 key → 新名沿用舊名的值）
  function renameItems() {
    Object.keys(DB.items).forEach(function (id) {
      var d = DB.items[id]; if (!d) return;
      var on = d.n, nn = tx(on);
      if (nn !== on) {
        d.n = nn;
        try { if (typeof ITEM_WEIGHTS !== 'undefined' && ITEM_WEIGHTS[on] != null && ITEM_WEIGHTS[nn] == null) ITEM_WEIGHTS[nn] = ITEM_WEIGHTS[on]; } catch (e) {}
        try { var ic = W.__AFK_TTMI_ICONS; if (ic && ic[on] && !ic[nn]) ic[nn] = ic[on]; } catch (e) {}
      }
      if (typeof d.d === 'string') d.d = tx(d.d);
    });
  }

  function renameNpcs() {
    Object.keys(DB.towns || {}).forEach(function (t) {
      ((DB.towns[t] && DB.towns[t].npcs) || []).forEach(function (x) {
        if (!x) return;
        if (typeof x.n === 'string') x.n = tx(x.n);
        if (typeof x.d === 'string') x.d = tx(x.d);
        if (typeof x.title === 'string') x.title = tx(x.title);
      });
    });
  }

  function applyAll() {
    try { renameMobs(); } catch (e) { console.warn('[AFK-knightnames] 怪物改名失敗', e); }
    try { aliasAssets(); } catch (e) {}
    try { renameItems(); } catch (e) { console.warn('[AFK-knightnames] 物品改名失敗', e); }
    try { renameNpcs(); } catch (e) { console.warn('[AFK-knightnames] NPC 改名失敗', e); }
  }
  applyAll();

  // 音效：用舊名查（撞名的新名不在表上；攻擊音的「子字串借用」也維持跟舊名一樣的結果）
  ['playMobHurt', 'playMobKill', 'playMobAttack', 'playMobSkill'].forEach(function (fn) {
    var orig = W[fn]; if (typeof orig !== 'function') return;
    W[fn] = function (mob) {
      if (mob && typeof mob === 'object' && OLD_OF[mob.n] && mob.race === '血盟') {
        var a = Array.prototype.slice.call(arguments);
        try { a[0] = Object.create(mob, { n: { value: OLD_OF[mob.n], enumerable: true } }); } catch (e) {}
        return orig.apply(this, a);
      }
      return orig.apply(this, arguments);
    };
  });

  // 載入畫面的血盟陣營（核心寫死 esti→依詩蒂）
  var fixLoadInfo = function () {
    try {
      var el = document.getElementById('load-info-pledge'); if (!el) return;
      var t = el.innerText != null ? el.innerText : el.textContent;
      if (t && NEW_OF[t]) { if (el.innerText != null) el.innerText = NEW_OF[t]; else el.textContent = NEW_OF[t]; }   // 只換整格等於舊名的（血盟名是玩家取的，不動）
    } catch (e) {}
  };
  if (typeof W.updateLoadInfo === 'function') {
    var oInfo = W.updateLoadInfo;
    W.updateLoadInfo = function () { var r = oInfo.apply(this, arguments); fixLoadInfo(); return r; };
  }
  fixLoadInfo();

  // ── 變身形態「伊詩蒂」→「伊席蘿蒂」（玩家 2026-11-05）：只改畫面上的字 ──
  //   形態名「伊詩蒂」本身就是 key，到處都用它查東西、存進存檔，所以一律不改：
  //     POLY_TIERS 的 form.n、findPolyForm、變形控制戒指選單的參數、player.poly.n、player._afkPolyPick、
  //     變身收集冊 player.polyDex['伊詩蒂']、卡片道具 id（afk_pcard_<伊詩蒂的編碼>_1~3）與 pcardForm、
  //     神話卡 id（afk_asc_card_mythic_<伊詩蒂的編碼>）與「神話・伊詩蒂」形態名、卷軸 ttmiPolyForm、
  //     MORPH_BATTLE_ALIAS／MORPH_BATTLE_ANIM／MORPH_ANIM_3DIR、動畫資料夾 assets/morphanim/伊詩蒂*、
  //     自製變身圖、GPT 變身檔名單、卡牌特效對照、隊員變身設定。
  //   因為 key 一個都沒動，舊存檔不需要任何轉換，收集進度、已解鎖的神話卡、指定的變身都照舊認得。
  //   顯示分兩層：
  //     1. 物品資料的名字與說明（卡片、卷軸說明、神話卡；搜尋、潘朵拉指定收購用的是這個名字）
  //     2. 畫面文字過濾：其餘由程式組出來的字（變身選單、狀態列、戰鬥訊息、收集冊、卡冊、小百科、掉落查詢、
  //        提示框 title、alert／confirm）在顯示前把「伊詩蒂」換成「伊席蘿蒂」。只改文字節點與 title／placeholder，
  //        onclick、value、src、data-* 都不碰（裡面是 key 或檔名）；輸入框、textarea、script、style、診斷用的 pre 不改。
  //   經典模式一樣只是顯示，沒有規則讀到這個字。
  var POLY_OLD = '伊詩蒂', POLY_NEW = '伊席蘿蒂';
  var ptx = function (s) { return (typeof s === 'string' && s.indexOf(POLY_OLD) >= 0) ? s.split(POLY_OLD).join(POLY_NEW) : s; };
  function renamePolyItems() {
    var changed = 0;
    Object.keys(DB.items).forEach(function (id) {
      var d = DB.items[id]; if (!d) return;
      var on = d.n, nn = ptx(on);
      if (nn !== on) {
        d.n = nn; changed++;
        try { if (typeof ITEM_WEIGHTS !== 'undefined' && ITEM_WEIGHTS[on] != null && ITEM_WEIGHTS[nn] == null) ITEM_WEIGHTS[nn] = ITEM_WEIGHTS[on]; } catch (e) {}
        try { var ic = W.__AFK_TTMI_ICONS; if (ic && ic[on] && !ic[nn]) ic[nn] = ic[on]; } catch (e) {}
      }
      if (typeof d.d === 'string') d.d = ptx(d.d);
    });
    return changed;
  }
  try { renamePolyItems(); } catch (e) { console.warn('[AFK-knightnames] 變身物品改名失敗', e); }

  var SKIP_TAG = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, NOSCRIPT: 1, PRE: 1, TEMPLATE: 1 };
  var ATTRS = ['title', 'placeholder', 'aria-label'];
  var skipEl = function (el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentNode) { if (SKIP_TAG[e.nodeName] || e.isContentEditable) return true; }
    return false;
  };
  var fixText = function (t) {
    var v = t.nodeValue;
    if (v && v.indexOf(POLY_OLD) >= 0 && !skipEl(t.parentNode)) t.nodeValue = v.split(POLY_OLD).join(POLY_NEW);
  };
  var fixAttr = function (el) {
    for (var i = 0; i < ATTRS.length; i++) { var a = el.getAttribute(ATTRS[i]); if (a && a.indexOf(POLY_OLD) >= 0) el.setAttribute(ATTRS[i], a.split(POLY_OLD).join(POLY_NEW)); }
  };
  var ATTR_SEL = ATTRS.map(function (a) { return '[' + a + '*="' + POLY_OLD + '"]'; }).join(',');
  function fixTree(root) {
    if (!root) return;
    if (root.nodeType === 3) { fixText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (skipEl(root)) return; fixAttr(root); }
    if (!root.firstChild) return;
    var as = root.querySelectorAll(ATTR_SEL); for (var i = 0; i < as.length; i++) if (!skipEl(as[i])) fixAttr(as[i]);
    var tc = root.textContent; if (!tc || tc.indexOf(POLY_OLD) < 0) return;
    var w = document.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */), n, list = [];
    while ((n = w.nextNode())) if (n.nodeValue.indexOf(POLY_OLD) >= 0) list.push(n);
    list.forEach(fixText);
  }
  var polyObserver = null;
  function watchDom() {
    if (polyObserver || !document.body || typeof MutationObserver === 'undefined') return;
    fixTree(document.body);
    // 回呼在微任務裡跑、畫面繪出之前，玩家看不到舊字
    polyObserver = new MutationObserver(function (recs) {
      for (var i = 0; i < recs.length; i++) {
        var r = recs[i];
        if (r.type === 'characterData') fixText(r.target);
        else if (r.type === 'attributes') { if (!skipEl(r.target)) fixAttr(r.target); }
        else for (var j = 0; j < r.addedNodes.length; j++) fixTree(r.addedNodes[j]);
      }
    });
    polyObserver.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  watchDom();
  if (!polyObserver) document.addEventListener('DOMContentLoaded', watchDom);
  ['alert', 'confirm', 'prompt'].forEach(function (fn) {
    var orig = W[fn]; if (typeof orig !== 'function') return;
    W[fn] = function (msg) { var a = Array.prototype.slice.call(arguments); a[0] = ptx(msg); return orig.apply(this, a); };
  });

  W.addEventListener('load', function () {
    applyAll(); fixLoadInfo();
    // 變身卡、神話卡是之後的外掛（afk-poly-codex、afk-card-ascension）才建的；掉落查詢在 DOMContentLoaded 就建好了物品搜尋索引 → 有改到名字就請它重建
    try { if (renamePolyItems() && W.AFK_DEX_API && typeof W.AFK_DEX_API.refresh === 'function') W.AFK_DEX_API.refresh(); } catch (e) {}
    watchDom(); fixTree(document.body);
  });

  W.__afkKnightNames = {
    newOf: function (n) { return NEW_OF[n] || null; },
    oldOf: function (n) { return OLD_OF[n] || null; },
    isRenamed: function (n) { return !!OLD_OF[n]; },
    words: WORDS.slice(), mobs: MOBS,
    // 變身形態：key 照舊，只換顯示
    poly: { old: POLY_OLD, shown: POLY_NEW, text: ptx, fixTree: fixTree, observer: function () { return polyObserver; } }
  };
})();

}catch(e){try{console.error("[pack] afk-knightnames.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-junkquest.js */
/* ============================================================================
 * afk-junkquest.js — 古物學者的委託（玩家 2026-10-27：雜項素材不該只是打好玩的，改成有劇情的委託，
 *   分新手〔Lv60 以下〕／中階〔Lv60 以上〕／高階〔王裝〕三階）
 *
 * ‧雜項素材＝透視鏡匯入、原本只能精煉成魔法結晶體的素材（綠色布料、麵粉、各種靈魂…，約 200 種）。
 *   afk-ttmi-items 依掉落怪物的等級分成三階、只能打怪取得（洛依不賣）。
 * ‧奇岩「古物學者 塞勒斯」：
 *   1. 劇情委託：每階三章，依序完成；每章指定三種該階素材，交了就給一件該階裝備，並推進故事。
 *      新手篇隨時可做；中階篇要新手篇讀完＋Lv60；高階篇要中階篇讀完＋Lv80。
 *   2. 常駐委託：讀完該階劇情後開放，隨機指定該階素材（新手 2 種×10、中階 3 種×15、高階 3 種×25），
 *      交付得到一件該階隨機裝備（只抽自己職業能穿的）；可以換一張（每 5 分鐘一次）。
 * ‧獎勵裝備（都是透視鏡匯入的裝備）：新手＝普通裝備（價值不超過遊戲本身商店最貴的裝備）；
 *   中階＝價值到 50 萬的高階裝備（英雄系以下）；高階＝價值 50 萬以上的王裝（真冥皇、英雄系、巴拉卡斯飾品…）的「殘缺的」仿品（能力減半）。
 * ‧每階素材的說明後面會加上「古物學者委託・○○材料」，滑鼠指到就知道用途。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES, X = W.AFK_TTMI_ITEMS;
  if (T && T.register) T.register({ id: 'junkquest', name: '古物學者的委託', desc: '奇岩的古物學者用雜項素材換裝備，分新手／中階／高階三段劇情與常駐委託', group: '遊戲內容' });
  var on = function () { return (!T || T.enabled('junkquest')) && !!X && (!X.enabled || X.enabled()); };
  if (!X || typeof DB === 'undefined' || !DB.towns) return;
  var NPC = 'npc_junk_scholar', NAME = '古物學者 塞勒斯', TITLE = '雜項委託', TOWN = DB.towns.town_giran ? 'town_giran' : Object.keys(DB.towns)[0];
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var num = function (v) { return Number(v) || 0; };

  var TIER = [null,
    { n: '新手', lv: 0, story: 5, bounty: [2, 10], c: '#86efac' },
    { n: '中階', lv: 60, story: 10, bounty: [3, 15], c: '#7dd3fc' },
    { n: '高階', lv: 80, story: 20, bounty: [3, 25], c: '#fca5a5' }];
  var STORY = [null, {
    t: '新手篇・舊物的低語', ch: [
      ['學者的請託', '「旅人，你知道冒險者丟在路邊的破布、空瓶，其實都記著他們走過的路嗎？」塞勒斯推了推眼鏡。「我在寫一本《亞丁拾遺錄》，缺的正是這些沒人要的東西。替我撿一些回來吧。」'],
      ['帳本裡的名字', '塞勒斯把你帶回的東西一件件攤在桌上，從布料的纖維裡挑出一根金線。「這是古魯丁村裁縫的手法……三十年前她為一支遠征隊縫過披風，那支隊伍再也沒有回來。」他翻開一本泛黃的帳本，「再多帶一些，我想知道他們走到了哪裡。」'],
      ['第一份研究筆記', '「找到了。」塞勒斯指著地圖上一處被墨水塗掉的地方。「遠征隊最後一次補給，就在說話之島北邊的洞窟。」他把一件保存完好的裝備交給你，「這是他們留下的，現在它該屬於還在路上的人。」']
    ] }, {
    t: '中階篇・失落的工坊', ch: [
      ['熔爐的灰', '「遠征隊的鐵匠叫做巴爾多，」塞勒斯攤開一張燒焦的設計圖，「他在龍之谷附近有一座工坊，後來整座山谷被燒成了焦土。」他需要更深處的素材，才能拼湊出那座工坊的位置。'],
      ['工匠的印記', '每一件你帶回的素材上，都有一個被刻意磨掉的印記。塞勒斯用炭筆拓下來，拼成一枚完整的徽章——那不是鐵匠的記號，而是某個騎士團的紋章。「巴爾多不是普通的鐵匠。他在替誰打造武器？」'],
      ['重燃的爐火', '工坊的位置終於確定了，但裡面空無一物——除了一座仍有餘溫的熔爐。「有人在你之前來過，」塞勒斯低聲說，「而且帶走了最重要的東西。」他把從遺址找到的裝備交給你，「拿著它，接下來的路會更危險。」']
    ] }, {
    t: '高階篇・王者的遺骸', ch: [
      ['龍息的餘燼', '騎士團的紋章屬於一支早已除名的部隊：他們奉命討伐四大龍，全軍覆沒。「巴爾多替他們打造了能弒龍的武器，」塞勒斯的手在發抖，「如果那些武器還在，一定在龍的巢穴深處。」'],
      ['王座下的碎片', '你帶回的素材裡夾著一片黑色的鱗，鱗下刻著巴爾多的名字。塞勒斯沉默了很久。「他沒有死在工坊。他跟著騎士團進了巢穴，親手把武器交給了他們的王。」'],
      ['古物學者的答案', '《亞丁拾遺錄》的最後一頁，塞勒斯寫下了遠征隊每一個人的名字。「這些東西沒有人要，是因為大家都忘了它們從哪裡來。」他把最後一件裝備放在你手上，「記得它們的人還在，故事就沒有結束。」']
    ] }];

  // ── 素材分階 ──
  var tiers = null;
  var loadTiers = function () {
    if (tiers) return tiers;
    tiers = [null, [], [], []];
    (X.junk ? X.junk() : []).forEach(function (x) { if (DB.items[x.id] && tiers[x.tier]) tiers[x.tier].push(x.id); });
    for (var t = 1; t <= 3; t++) {
      tiers[t].sort();
      tiers[t].forEach(function (id) { var d = DB.items[id]; var tag = '【古物學者委託・' + TIER[t].n + '材料】'; if (d && String(d.d || '').indexOf(tag) < 0) d.d = (d.d ? d.d + '\n' : '') + tag + '奇岩的古物學者 塞勒斯收這個，交付後換裝備。'; });
    }
    return tiers;
  };
  // ── 獎勵裝備 ──
  var pools = null;
  var loadPools = function () {
    if (pools) return pools;
    var mx = X.gearMax ? X.gearMax() : 51800;
    pools = [null, [], [], []];
    (X.items || []).forEach(function (id) {
      var d = DB.items[id]; if (!d || d.gmOnly || d.ttmiRiftOnly || d.ttmiEvent || ['wpn', 'arm', 'acc'].indexOf(d.type) < 0) return;
      if (['pet', 'petwpn', 'petarm', 'doll'].indexOf(d.slot) >= 0) return;
      var v = num(d.p); pools[v <= mx ? 1 : v <= 500000 ? 2 : 3].push(id);
    });
    return pools;
  };
  // 高階獎勵＝「殘缺的」王裝（玩家 2026-10-27：真冥皇這些抽到的只能算弱化版）：能力數值全部減半，名稱前加「殘缺的」
  var KEEP_NUM = { p: 0, safe: 1, ttmiWeight: 1, ttmiSourceId: 1, gachaWeight: 1, weight: 1, lv: 1, minLv: 1, ttmiCost: 1, spd: 1, aspd: 1, atkSpd: 1, dollTier: 1 };
  var half = function (v) { return v > 0 ? Math.floor(v / 2) : -Math.floor(-v / 2); };
  var halfObj = function (o) { if (!o || typeof o !== 'object') return o; Object.keys(o).forEach(function (k) { if (typeof o[k] === 'number' && !KEEP_NUM[k]) o[k] = half(o[k]); else if (o[k] && typeof o[k] === 'object') halfObj(o[k]); }); return o; };
  var weakId = function (id) { return 'jq_weak_' + id; };
  var makeWeak = function (id) {
    var b = DB.items[id], wid = weakId(id); if (!b) return null; if (DB.items[wid]) return wid;
    var d = JSON.parse(JSON.stringify(b));
    Object.keys(d).forEach(function (k) { if (typeof d[k] === 'number' && !KEEP_NUM[k]) d[k] = half(d[k]); });
    ['ttmiConditional', 'ttmiPeriodic'].forEach(function (k) { if (d[k]) halfObj(d[k]); });
    d.p = Math.floor(num(b.p) / 2); d.n = '殘缺的 ' + b.n; d.jqWeakOf = id; d.gachaWeight = 0;
    d.d = (b.d ? b.d + '\n' : '') + '【殘缺】古物學者從遺跡拼湊回來的仿品，能力只有原品的一半。';
    delete d._spdFam;   // 攻速家族快取：改由下方複製的 WEAPON_TAGS 重新推得
    DB.items[wid] = d;
    try { if (typeof WEAPON_TAGS !== 'undefined' && WEAPON_TAGS[id] && !WEAPON_TAGS[wid]) WEAPON_TAGS[wid] = WEAPON_TAGS[id].slice(); } catch (e) {}   // 🔧 殘缺品沿用原品武器種類（否則黑暗妖精裝不上雙刀/鋼爪/單手劍、攻速家族也錯成雙手劍）
    try { if (typeof ITEM_WEIGHTS !== 'undefined' && ITEM_WEIGHTS[b.n] !== undefined && ITEM_WEIGHTS[d.n] === undefined) ITEM_WEIGHTS[d.n] = ITEM_WEIGHTS[b.n]; } catch (e) {}   // 重量表以名稱為鍵：殘缺品沿用原品重量
    return wid;
  };
  var canWear = function (d, p) { var r = String(d.req || 'all'); return r === 'all' || r.split(',').indexOf(p.cls) >= 0; };
  var availableItem = function (id) { var d = DB.items[id]; return !!(d && !d.afkDeleted && !d.ttmiRetired && !d.ttmiEvent && !d.ttmiDragonOnly); };
  // 原始清單可供舊存檔辨識，但抽獎時必須看清理後的狀態，不能發出已停用或限定四龍掉落的裝備。
  var availablePools = function () { return loadPools().map(function (list) { return list && list.filter(availableItem); }); };
  var rollGear = function (t) {
    var p = P(), pool = availablePools()[t], list = pool.filter(function (id) { return canWear(DB.items[id], p); });
    if (!list.length) list = pool;
    var g = list.length ? list[Math.floor(Math.random() * list.length)] : null;
    return g && t === 3 ? makeWeak(g) : g;
  };

  // ── 進度 ──
  var st = function () {
    var p = P(); if (!p) return null;
    var s = p._afkJunkQ = p._afkJunkQ || {};
    s.story = s.story || { 1: 0, 2: 0, 3: 0 }; s.bounty = s.bounty || {}; s.done = s.done || { 1: 0, 2: 0, 3: 0 };
    return s;
  };
  var count = function (id) { var p = P(); return p ? (p.inv || []).reduce(function (n, it) { return n + (it && it.id === id && !it.lock ? Math.max(1, Math.floor(num(it.cnt) || 1)) : 0); }, 0) : 0; };
  var take = function (id, k) {
    var p = P();
    for (var i = p.inv.length - 1; i >= 0 && k > 0; i--) {
      var it = p.inv[i]; if (!it || it.id !== id || it.lock) continue;
      var c = Math.max(1, Math.floor(num(it.cnt) || 1)), use = Math.min(c, k);
      k -= use; if (c - use <= 0) p.inv.splice(i, 1); else it.cnt = c - use;
    }
    return k <= 0;
  };
  var storyReq = function (t, c) {
    var list = loadTiers()[t]; if (!list.length) return [];
    var out = []; for (var k = 0; k < 3; k++) { var id = list[(c * 3 + k) % list.length]; if (out.indexOf(id) < 0) out.push(id); }
    return out.map(function (id) { return { id: id, cnt: TIER[t].story }; });
  };
  var unlocked = function (t) {
    var s = st(), p = P(); if (!s || !p) return false;
    if (t === 1) return true;
    return s.story[t - 1] >= 3 && num(p.lv) >= TIER[t].lv;
  };
  var newBounty = function (t) {
    var skip = window.__afkBountySkip, list = loadTiers()[t].filter(function (id) { if (!availableItem(id)) return false; try { return !(typeof skip === 'function' && skip(id)); } catch (e) { return true; } }), k = Math.min(TIER[t].bounty[0], list.length), pick = [];   // 掉落被改走的素材（守護者之戒：專屬信物的原道具、四龍眼淚）不抽進常駐委託；劇情委託的排序清單不動
    while (pick.length < k) { var i = Math.floor(Math.random() * list.length); pick.push(list.splice(i, 1)[0]); }
    return { req: pick.map(function (id) { return { id: id, cnt: TIER[t].bounty[1] }; }), at: Date.now() };
  };
  var skipNow = function (id) { var f = window.__afkBountySkip; try { return !availableItem(id) || (typeof f === 'function' && !!f(id)); } catch (e) { return false; } };
  // 11-20 Ping：常駐委託要在瘋狂席琳就能做完——舊存檔留著的委託若指定了只有夢域鏡才拿得到的材料（四龍眼淚）或已停用的道具，自動換一張
  var bounty = function (t) { var s = st(); if (!s.bounty[t] || !s.bounty[t].req || !s.bounty[t].req.every(function (q) { return DB.items[q.id] && !skipNow(q.id); })) s.bounty[t] = newBounty(t); return s.bounty[t]; };
  var enough = function (req) { return req.length > 0 && req.every(function (q) { return count(q.id) >= q.cnt; }); };
  var save = function () { try { if (typeof saveGame === 'function') saveGame(); } catch (e) {} };
  var refresh = function () { try { if (typeof renderTabs === 'function') renderTabs(true); if (typeof updateUI === 'function') updateUI(); } catch (e) {} };
  var payAndGive = function (req, t, why) {
    var p = P(), snap = p.inv.slice(), cnts = p.inv.map(function (x) { return x && x.cnt; });
    if (!req.every(function (q) { return take(q.id, q.cnt); })) { p.inv = snap; snap.forEach(function (x, j) { if (x) x.cnt = cnts[j]; }); return null; }
    var g = rollGear(t); if (!g) { p.inv = snap; snap.forEach(function (x, j) { if (x) x.cnt = cnts[j]; }); return null; }
    try { gainItem(g, 1, true, true); } catch (e) { p.inv = snap; return null; }
    sys('<span style="color:' + TIER[t].c + ';font-weight:700">【古物學者】</span>' + esc(why) + '：獲得 <b>' + esc(DB.items[g].n) + '</b>。');
    return g;
  };
  function turnStory(t) {
    var s = st(); if (!on() || !s || !unlocked(t)) return false;
    var c = s.story[t]; if (c >= 3) return false;
    var req = storyReq(t, c); if (!enough(req)) { sys('<span class="text-red-400">委託材料還不夠。</span>'); return false; }
    var g = payAndGive(req, t, STORY[t].t + '・第 ' + (c + 1) + ' 章「' + STORY[t].ch[c][0] + '」完成'); if (!g) return false;
    s.story[t] = c + 1;
    if (s.story[t] >= 3) sys('<span style="color:' + TIER[t].c + '">【古物學者】' + esc(STORY[t].t) + ' 讀完了。' + TIER[t].n + '常駐委託開放' + (t < 3 ? '；下一篇需要 Lv' + TIER[t + 1].lv + '。' : '。') + '</span>');
    save(); refresh(); redraw(); return true;
  }
  function turnBounty(t) {
    var s = st(); if (!on() || !s || s.story[t] < 3) return false;
    var b = bounty(t); if (!enough(b.req)) { sys('<span class="text-red-400">委託材料還不夠。</span>'); return false; }
    var g = payAndGive(b.req, t, TIER[t].n + '常駐委託交付'); if (!g) return false;
    s.done[t] = (s.done[t] || 0) + 1; s.bounty[t] = newBounty(t);
    save(); refresh(); redraw(); return true;
  }
  var REROLL_MS = 5 * 60 * 1000;
  function reroll(t) {
    var s = st(); if (!on() || !s || s.story[t] < 3) return false;
    var b = bounty(t); if (Date.now() - num(b.rerollAt) < REROLL_MS) { sys('<span class="text-slate-400">塞勒斯：「委託單不是天天都有新的，晚點再來看看。」</span>'); return false; }
    s.bounty[t] = newBounty(t); s.bounty[t].rerollAt = Date.now(); save(); redraw(); return true;
  }

  // ── 畫面 ──
  var view = 1;
  var whereFrom = function (id) {
    var out = []; try { Object.keys(MOB_DROPS).forEach(function (n) { if (out.length < 3 && (MOB_DROPS[n] || []).some(function (e) { return e[0] === id; })) out.push(n); }); } catch (e) {}
    return out;
  };
  var icon = function (id) { var d = DB.items[id], u = ''; try { u = getIconUrl(d); } catch (e) {} return '<div class="w-10 h-10 bg-slate-900 rounded border border-slate-600 flex items-center justify-center shrink-0 tip-host" data-tip-id="' + esc(id) + '"><img src="' + esc(u) + '" alt="" onerror="this.style.display=\'none\'" class="w-8 h-8 object-contain pointer-events-none"></div>'; };
  var reqList = function (req) {
    return '<div class="flex flex-col gap-2" style="margin:8px 0">' + req.map(function (q) {
      var h = count(q.id), ok = h >= q.cnt, from = whereFrom(q.id);
      return '<div class="flex items-center gap-3">' + icon(q.id) + '<div class="min-w-0"><div class="font-bold"><span class="' + (ok ? 'text-green-400' : 'text-red-400') + '">' + h.toLocaleString() + '</span>/' + q.cnt + ' ' + esc(DB.items[q.id].n) + '</div>'
        + '<div class="text-xs text-slate-400">' + (from.length ? '掉落：' + esc(from.join('、')) + (from.length >= 3 ? '…' : '') : '') + '</div></div></div>';
    }).join('') + '</div>';
  };
  // ── 新手／中階／高階：一般小怪也會掉正在收的素材（Ping 11-18 22:07「新手收集任務 道具 開放一般小怪掉落 不要鎖定在副本」）──
  //   已解鎖的每一篇，接著劇情章或常駐委託時，任何地方（村莊、木人場、時光屋除外）打倒一般怪 5% 掉一個「這張委託還沒收齊」的素材；收齊就不再掉。原本的掉落照舊。
  var NOVICE_RATE = 0.05;
  var noviceNeed = function () {   // 22:10 Ping「整個 新手 中階 高階 都要開放」：已解鎖的每一篇都算
    var s = st(); if (!s || !on()) return [];
    var out = [];
    for (var t = 1; t <= 3; t++) {
      if (!unlocked(t)) continue;
      var req = s.story[t] < 3 ? storyReq(t, s.story[t]) : (bounty(t).req || []);
      req.forEach(function (q) { if (DB.items[q.id] && count(q.id) < q.cnt && !out.some(function (x) { return x.id === q.id; })) out.push(q); });
    }
    return out;
  };
  var noviceDrop = function (m) {
    var p = P(); if (!p || !m || m.boss || m.race === '建築' || m._train || m._rd || m._solo) return;
    var map = (typeof mapState !== 'undefined' && mapState) ? String(mapState.current || '') : '';
    if (!map || /^town_/.test(map) || map === 'time_room' || map === 'growth_mushroom' || (DB.towns && DB.towns[map])) return;   // 11-20：蘑菇秘境只給經驗、金幣、CJ的幸運符
    try { if (W.__afkDimRiftOn && W.__afkDimRiftOn()) return; } catch (e) {}   // 次元裂縫只掉次元材料
    if (Math.random() >= NOVICE_RATE) return;
    var need = noviceNeed(); if (!need.length) return;
    var q = need[Math.floor(Math.random() * need.length)];
    var c0 = count(q.id);
    try { gainItem(q.id, 1, true, true); } catch (e) { return; }
    if (count(q.id) <= c0) return;   // 11-20：被其他規則擋下沒進背包 → 不要顯示「撿到了」
    sys('<span style="color:#86efac">【古物學者委託】撿到了 ' + esc(DB.items[q.id].n) + '（' + Math.min(count(q.id), q.cnt) + '／' + q.cnt + '）</span>');
  };
  if (typeof W.killMob === 'function') {
    var oKillJ = W.killMob;
    W.killMob = function (idx) {
      var m = null; try { m = mapState.mobs[idx]; } catch (e) {}
      var was = !!(m && m._dead), r = oKillJ.apply(this, arguments);
      try { if (m && !was && m._dead) noviceDrop(m); } catch (e) {}
      return r;
    };
    try { (0, eval)('killMob = window.killMob'); } catch (e) {}
  }
  var BOX = 'list-item bg-slate-800 rounded mb-3 border border-slate-700 p-3';
  function render(div) {
    if (!div) return; var s = st(), p = P(); if (!s || !p) return;
    loadTiers();
    var h = '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px">';
    for (var t = 1; t <= 3; t++) h += '<button class="btn" onclick="AFK_JUNKQ.view(' + t + ')"' + (view === t ? ' style="color:#fcd34d"' : '') + '>' + TIER[t].n + (t > 1 ? '（Lv' + TIER[t].lv + ' 以上）' : '（Lv60 以下）') + (unlocked(t) ? '' : ' 🔒') + '</button>';
    h += '</div>';
    var tv = view, tierList = tiers[tv];
    h += '<p class="text-slate-400 text-sm" style="margin-bottom:10px">雜項素材分三階，只能打怪取得（不能買）。劇情委託每章給一件' + TIER[tv].n + '裝備；正在收的委託素材，任何地方的一般怪都有機會掉（收齊就不再掉）。讀完該篇後開放常駐委託，可以一直換。獎勵只抽你的職業能穿的。' + (tv === 3 ? '高階獎勵是「殘缺的」王裝仿品，能力只有原品的一半。' : '') + '</p>';
    if (!unlocked(tv)) {
      h += '<div class="' + BOX + '"><b>' + esc(STORY[tv].t) + '</b><p class="text-slate-400 text-sm" style="margin-top:6px">要先讀完' + TIER[tv - 1].n + '篇' + (num(p.lv) < TIER[tv].lv ? '，並達到 Lv' + TIER[tv].lv + '（目前 Lv' + num(p.lv) + '）' : '') + '。</p></div>';
    } else {
      var c = s.story[tv];
      if (c < 3) {
        var req = storyReq(tv, c), ok = enough(req);
        h += '<div class="' + BOX + '"><div class="text-amber-300 font-bold">' + esc(STORY[tv].t) + '　第 ' + (c + 1) + '／3 章「' + esc(STORY[tv].ch[c][0]) + '」</div>'
          + '<p class="text-sm" style="color:#e2d6bd;line-height:1.7;margin:8px 0">' + esc(STORY[tv].ch[c][1]) + '</p>' + reqList(req)
          + '<button class="btn bg-blue-700 hover:bg-blue-600 border-blue-500 py-2 px-5 font-bold" onclick="AFK_JUNKQ.story(' + tv + ')"' + (ok ? '' : ' disabled') + '>交付（獲得一件' + TIER[tv].n + '裝備）</button></div>';
      } else {
        var b = bounty(tv), okb = enough(b.req), wait = Math.max(0, REROLL_MS - (Date.now() - num(b.rerollAt)));
        h += '<div class="' + BOX + '"><div class="text-amber-300 font-bold">' + TIER[tv].n + '常駐委託　<span class="text-slate-400 text-sm">已完成 ' + num(s.done[tv]) + ' 次</span></div>'
          + '<p class="text-sm text-slate-400" style="margin:6px 0">' + esc(STORY[tv].t) + ' 已讀完。塞勒斯還在整理《亞丁拾遺錄》，需要更多同階的素材。</p>' + reqList(b.req)
          + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn bg-blue-700 hover:bg-blue-600 border-blue-500 py-2 px-5 font-bold" onclick="AFK_JUNKQ.bounty(' + tv + ')"' + (okb ? '' : ' disabled') + '>交付（隨機一件' + TIER[tv].n + '裝備）</button>'
          + '<button class="btn" onclick="AFK_JUNKQ.reroll(' + tv + ')"' + (wait ? ' disabled title="' + Math.ceil(wait / 60000) + ' 分鐘後可以換"' : '') + '>換一張委託' + (wait ? '（' + Math.ceil(wait / 60000) + ' 分）' : '') + '</button></div></div>';
      }
    }
    // 這一階的素材收集進度
    var have = tierList.filter(function (id) { return count(id) > 0; }).length;
    h += '<details class="' + BOX + '"><summary class="cursor-pointer font-bold">' + TIER[tv].n + '素材收集進度　<span class="text-slate-400 text-sm">' + have + '／' + tierList.length + ' 種</span></summary><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin-top:8px">'
      + tierList.map(function (id) { var n = count(id); return '<div class="flex items-center gap-2 text-sm" style="opacity:' + (n ? 1 : .55) + '">' + icon(id) + '<span class="min-w-0" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(DB.items[id].n) + ' <b class="' + (n ? 'text-green-400' : 'text-slate-500') + '">' + n.toLocaleString() + '</b></span></div>'; }).join('')
      + '</div></details>';
    div.innerHTML = h;
  }
  var redraw = function () { var c = document.getElementById('interaction-content'), nm = document.getElementById('interaction-npc-name'); if (c && nm && nm.innerText === NAME) render(c); };
  var open = function () { if (!on()) return; if (typeof openTownFloatWindow === 'function') openTownFloatWindow(NAME, TITLE, render); };

  // ── NPC ──
  var addNpc = function () { var town = DB.towns[TOWN]; if (!town) return; town.npcs = town.npcs || []; if (!town.npcs.some(function (x) { return x.id === NPC; })) town.npcs.push({ id: NPC, n: NAME, title: TITLE, type: 'shop', d: '戴著厚眼鏡的學者，正在寫一本記錄冒險者遺物的書。用雜項素材換裝備，還有一段沒說完的故事。' }); };
  var removeNpc = function () { var town = DB.towns[TOWN]; if (town && town.npcs) town.npcs = town.npcs.filter(function (x) { return x.id !== NPC; }); };
  if (on()) addNpc();
  if (typeof W.interactNPC === 'function') {
    var oI = W.interactNPC;
    W.interactNPC = function (id) { if (id === NPC) { if (on()) open(); return; } return oI.apply(this, arguments); };
  }
  if (T && typeof T.set === 'function') { var oSet = T.set; T.set = function (id) { var r = oSet.apply(this, arguments); if (id === 'junkquest' || id === 'ttmi-items') { if (on()) addNpc(); else removeNpc(); } return r; }; }
  try { loadTiers(); loadPools()[3].forEach(makeWeak); } catch (e) {}

  W.AFK_JUNKQ = { view: function (t) { view = Math.max(1, Math.min(3, Number(t) || 1)); redraw(); }, story: turnStory, bounty: turnBounty, reroll: reroll, open: open,
    tiers: function () { return loadTiers(); }, pools: availablePools, storyReq: storyReq, state: st };
})();

}catch(e){try{console.error("[pack] afk-junkquest.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-relic-weapon-bridge.js */
/* Native combat adapters for the weapon relic catalog.
 * All damage is finalized before HP subtraction. A generated strike has an
 * explicit source and origin, and never re-enters the ordinary attack loop.
 * Core-only seams are installed by apply-relic-weapon-bridge-patches.mjs.
 */
(function () {
  'use strict';
  var W = window, physical = [], allyFlagsByActor = new WeakMap(), earlyFlags = new WeakMap(), qiguFlagsByActor = new WeakMap();
  function enabled() { return !!W.AFK_RELIC_RUNTIME && (!W.AFK_TOGGLES || W.AFK_TOGGLES.enabled('relicfx')); }
  function runtime() { return W.AFK_RELIC_RUNTIME; }
  function owner() { return typeof player !== 'undefined' ? player : null; }
  function number(v, fallback) { return Number.isFinite(Number(v)) ? Number(v) : (fallback || 0); }
  function hp(x) { return x ? Math.max(0, number(x.curHp == null ? x.hp : x.curHp)) : 0; }
  function alive(x) { return !!x && hp(x) > 0 && !x._dead && !x.dead; }
  function mainWeapon(a) { a = a || owner(); return a && a.eq && a.eq.wpn && DB.items[a.eq.wpn.id]; }
  function key(d) { return d && (d.relicSourceId || d.relicBase); }
  function equipped(d) { return !!(d && d.relicCatalogId && d.relicCatalogId <= 131); }
  function mastery(k, a) { return a && a !== owner() && typeof allyHasMastery === 'function' ? allyHasMastery(a,k) : typeof hasMastery === 'function' && hasMastery(k); }
  function current() { return physical[physical.length - 1] || null; }
  // 傭兵的一般攻擊屬性剋制；雙屬性武器（afk-dualele）取兩種屬性裡較有利的倍率
  function allyEleMult(a, ele, t) { var m = elementCounterMult(ele, t.e); return typeof W.wpnEleMult === 'function' ? W.wpnEleMult(m, a, a && a.eq && a.eq.wpn, t.e) : m; }
  function source(d, a) {
    a = a || owner(); var k = key(d), r = runtime();
    var found = r && r.sources(a).find(function (s) { return s.key === k; });
    return found || { key: k, sourceId: k, catalogId: d.relicCatalogId, def: d, item: d,
      stage: number(d.relicWeaponStage), n: number(d.relicPlus), asc: d.relicAsc == null ? null : d.relicAsc };
  }
  function context(d, target, origin, extra) {
    d=d||{};
    var a = extra && extra.actor || owner(), s = source(d, a), r = runtime(), act = r.action();
    return Object.assign({ actor: a, target: target, item: d, source: d, weapon: d,
      sourceId: s.key, catalogId: s.catalogId, stage: s.stage, n: s.n, asc: s.asc,
      channelKey: s.key, origin: origin, actionId: act && act.id, targetHpBefore: hp(target),
      hpBefore: hp(a), element: d.ele || 'none', kind: d.ranged ? 'ranged' : 'melee',
      damageType: 'physical', main: origin === 'normal' || origin === 'auto', direct: true }, extra || {});
  }
  function weaponEvent(event, c) {
    var r = runtime();
    if (r.weaponEvent) return r.weaponEvent(event, c);
    return r.dispatch(event, c, source(c.weapon || c.item, c.actor));
  }
  function withAction(d, target, origin, fn, actor) {
    var r = runtime(), previous = r.action(), c = context(d, target, origin, {actor:actor||owner()});
    var a = r.nextAction(actor||owner(), origin); a.context = c; a.source = key(d); c.actionId = a.id;
    a.gm = !!(previous && previous.gm); a.gmSources = previous && previous.gmSources; a.gmOriginalEquipment=previous&&previous.gmOriginalEquipment; a.gmRoot=previous&&(previous.gmRoot||previous);a.gmArmor=previous&&previous.gmArmor; if(a.gm&&previous.seen)a.seen=previous.seen;
    a.generated = origin !== 'normal' && origin !== 'auto';a.reflection=!!(previous&&previous.reflection||r.context()&&r.context().origin==='reflection');if(a.reflection)c.origin='reflection';
    r.setAction(a);
    try { return fn(c, a); } finally { r.finishAction(a); r.setAction(previous); }
  }
  function runDamage(target, amount, d, origin, extra) {
    if (!enabled() || !alive(target) || !alive(extra && extra.actor || owner())) return 0;
    var r = runtime();
    return r.api.damage(target, Math.max(0, number(amount)), Object.assign({ actor: owner(),
      source: key(d), ascended: d.relicAsc != null, origin: origin, element: d.ele || 'none',
      type: 'physical', reflect: true, react: true, snapshot: true, settle: true }, extra || {}));
  }
  function targets() { return runtime().api.targets().filter(alive); }
  function pick(t) { return alive(t) ? t : targets()[0]; }
  function log(label, t, n) {
    if (typeof logCombat === 'function' && n > 0) logCombat('【' + label + '】對 ' + (t.n || '敵人') + ' 造成 ' + Math.floor(n) + ' 點傷害。', 'player-special');
  }
  function wrap(name, make) {
    if (typeof W[name] !== 'function') return;
    var original = W[name]; W[name] = make(original); W[name]._relicWeaponBridge = true;
  }
  function procHeal(a,n,d) {
    if(enabled()&&equipped(d))return runtime().procHeal(a,n,key(d));
    if(!alive(a))return 0;var field=a.curHp==null?'hp':'curHp',got=Math.max(0,Math.min(n,(a.mhp||a.hp)-hp(a)));a[field]+=got;return got;
  }
  function healingSpell(a,d,hit) {
    if(!enabled()||!equipped(d)||!d.procHealSkill)return false;
    if(!hit||!alive(a)||Math.random()*100>=(d.procHealSkill.rate||5))return true;
    var sk=DB.skills[d.procHealSkill.skId];if(!sk)return true;
    var rows=(typeof healBeneficiaries==='function'?healBeneficiaries():runtime().api.team()).filter(alive).map(function(x){return {actor:x,amount:rollHealingSpell(sk,a.d,a,x)};});
    runtime().api.healGroup(rows,{owner:a,source:key(d),cd:10});return true;
  }
  // Narrow pre-calculation flags: these must never dispatch stateful skill events.
  function spellMr(a,d,skillId,value) {
    if(!enabled()||!equipped(d))return value;
    var act=runtime().action();
    return d.relicSpellIgnoreMr&&skillId==='sk_vampire'||d.qiguIgnoreMr&&skillId==='@qigu'||act&&act.context&&act.context.ignoreMr?0:value;
  }
  function spellFlatReduction(a,d,skillId,value) {
    if(!enabled()||!equipped(d))return value;
    if(d.relicMainTrue&&skillId==='@qigu')return 0;
    if(d.relicCatalogId===123&&skillId==='sk_hell_fang')return value*(1-[0,.25,.5,.5,1][d.relicWeaponStage||0]);
    return value;
  }
  function qiguCoef(a,d,t,ele) {
    if(enabled()&&d&&d.relicMainTrue)return magicDamageCoef(a.d,0,weaponMagicTier(d));
    return weaponMagicDamageCoef(a.d,d,t,ele);
  }
  function qiguFlags(a,t,d) {
    var act=runtime().action(),old=qiguFlagsByActor.get(a);
    if(old&&old.target===t&&old.weapon===d&&old.action===(act&&act.id))return old.flags;
    var c=physicalFlags(a,t,d,'normal',false);c.kind='magic';c.damageType=d.relicMainTrue?'true':'magic';c.main=true;c.critical=!!c.forceCritical;c.heavy=!!c.forceHeavy;
    qiguFlagsByActor.set(a,{target:t,weapon:d,action:act&&act.id,flags:c});return c;
  }
  function qiguCritMult(a,t,d) {
    if(!enabled()||!runtime().sources(a).length)return 1;
    return qiguFlags(a,t,d).forceCritical?1+number(a.d.magicCritDmg)/100:1;
  }
  function qiguRoll(a,t,d,dice) {
    if(!enabled()||!runtime().sources(a).length)return roll(1,dice);
    var c=qiguFlags(a,t,d);return c.forceHeavy?weaponRoll(dice,true,d):roll(1,dice);
  }
  function qiguBefore(a,t,amount,d) {
    if(!enabled()||!equipped(d))return amount;
    var c=qiguFlags(a,t,d),r=runtime();c.damage=amount;c.snapshot=amount;c.now=typeof state!=='undefined'?state.ticks/10:0;
    // Qigu is a basic hit; beforeHit owns its weapon predicates exactly once.
    return r.beforeHit(a,t,amount,d,{relicFlags:c,element:c.element,damageType:c.damageType,main:true,ranged:false,origin:'normal'});
  }
  function magicStrikeChance(a,d) {
    return enabled()&&d&&d.relicMagicStrikeRate!=null?d.relicMagicStrikeRate/100:number(a.d&&a.d.str)/60;
  }
  function combo(a,t,full) {
    var d=mainWeapon(a);if(!alive(a)||!alive(t))return 0;
    return withAction(d,t,'combo',function(c){
      var r=a===owner()?getPhysicalDmg(t.s==='L'?d.dmgL:d.dmgS,t,d,null,false,false,false,full&&!!d.comboForceCrit):allyStrikeRoll(a,t,{forceCrit:full&&!!d.comboForceCrit});
      if(!r.hit)return 0;
      var n=r.dmg;
      if(a===owner()){
        if(a.buffs&&a.buffs.sk_dark_burn>0&&Math.random()<.3)n*=1.5;
        if(a.buffs&&a.buffs.sk_dark_double>0){var tags=getWeaponTags(a.eq.wpn.id);if((tags.indexOf('雙刀')>=0||tags.indexOf('鋼爪')>=0)&&Math.random()*100<10+(a.lv>=45?Math.floor((a.lv-45)/5):0))n*=2;}
      }else n*=allyEleMult(a,r.element||d.ele||'none',t)*royalAllyMult();
      n=Math.max(1,Math.floor(n*(full?(a._setShadow5?2:1):(a._setShadow5?1:.5))));
      c.damage=c.snapshot=n;c.critical=!!r.crit;c.heavy=!!r.heavy;c.main=false;c.element=r.element||d.ele||'none';
      c.actualDamage=runDamage(t,n,d,'combo',{actor:a,element:c.element});
      if(!alive(a))return c.actualDamage;
      if(r.crit&&typeof grantCritFuryHaste==='function')grantCritFuryHaste(a,d);
      if(alive(t)&&typeof wearHardSkin==='function')wearHardSkin(t,a.eq.wpn.id,r.heavy,false,true,a.classicMode);
      if(full&&d.mpOnComboHit)runtime().api.mp(a,d.mpOnComboHit);
      weaponEvent('combo',c);log('雙擊',t,c.actualDamage);return c.actualDamage;
    },a);
  }
  wrap('procCombo',function(native){return function(t,full){return enabled()&&equipped(mainWeapon())?combo(owner(),t,full):native.apply(this,arguments);};});
  wrap('allyComboAttack',function(native){return function(a,t,full){return enabled()&&equipped(mainWeapon(a))?combo(a,t,full):native.apply(this,arguments);};});

  // These callbacks are inside getPhysicalDmg, before its dependent arithmetic.
  function hitRoll(first, d) {
    var c = current(); if (!enabled() || !c || c.probe || c.forced) return first;
    var rolls = Math.max(1, number(c.flags.heavyRolls || d && d.relicHeavyRolls, 1));
    var threshold = d && d.eff === 'crush' ? 19 - Math.round(number(d.heavyRatePct) / 5) : 20;
    for (var i = 1; i < Math.min(10, rolls); i++) if (roll(1, 20) >= threshold) return 20;
    return first;
  }
  function grazeHeavy(graze, d) {
    if (!enabled() || !graze || !d || !d.relicGrazeCanHeavy) return false;
    return roll(1, 20) >= (d.eff === 'crush' ? 19 - Math.round(number(d.heavyRatePct) / 5) : 20);
  }
  function weaponRoll(value, heavy, d) {
    return enabled() && heavy && d && d.relicHeavyWeaponMult ? value * d.relicHeavyWeaponMult : value;
  }
  function flatReduction(target, d, value) {
    if(!enabled())return value;
    value=Math.max(0,value-(runtime().statusValue?runtime().statusValue(target,'flatReductionDown'):0));
    var c = current(); if (!c) return value;
    return c.ignoreFlat || c.flags.ignoreFlatReduction || c.flags.damageType === 'true' ? 0 : value;
  }
  function counterElementMult(d, target, value) {
    if (enabled() && d && d.relicCounterElementMult && d.counterEles && d.counterEles.indexOf(target.e) >= 0) return Math.max(value, d.relicCounterElementMult);
    return value;
  }
  function affix(original) {
    var c = current(); return enabled() && c && c.flags.element ? Object.assign({}, original || {}, { ele: c.flags.element }) : original;
  }
  function physicalFlags(a, t, d, origin, probe) {
    d=d||{};var r = runtime(), act = r.action(), c, early=earlyFlags.get(a);
    if(!probe&&early&&early.target===t&&early.weapon===d&&early.action===(act&&act.id)){c=early.flags;earlyFlags.delete(a);}
    else if (!probe && (origin === 'normal' || origin === 'auto') && !(act && (act.noProc || act.context && act.context.skillId))) c = r.attackFlags(a, t, d, origin);
    else c = context(d, t, origin, { actor:a, main: false });
    c.forceHit = !!(c.forceHit || d.relicAlwaysHit);
    c.forceHeavy = !!(c.forceHeavy || d.relicForceHeavy);
    if (d.relicMainTrue && c.main) c.damageType = 'true';
    if (d.relicHeavyWeaponElement && c.forceHeavy) c.element = d.relicHeavyWeaponElement;
    if (d.relicCatalogId === 53 && d.relicWeaponStage >= 3 && number(r.state(t, key(d)).sharpen) >= 10) c.ignoreFlatReduction = true;
    if (act && act.context && act.context.ignoreFlatReduction) c.ignoreFlatReduction = true;
    if (c.element === (d.ele || 'none') && typeof getWpnEle === 'function') c.element = getWpnEle(a.eq && a.eq.wpn,d,a) || c.element;
    return c;
  }
  function earlySureHit(a,t) {
    if(!enabled()||!runtime().sources(a).length)return false;
    var d=mainWeapon(a)||{},act=runtime().action(),c=physicalFlags(a,t,d,'normal',false);
    earlyFlags.set(a,{target:t,weapon:d,action:act&&act.id,flags:c});return !!(c.forceHit||c.forceHeavy);
  }
  wrap('playerAttack',function(native){return function(){
    var a=owner(),d=mainWeapon(a)||{};if(!enabled()||!runtime().sources(a).length)return native.apply(this,arguments);
    var self=this,args=arguments,act=runtime().action();
    try{return act?native.apply(self,args):withAction(d,null,'normal',function(){return native.apply(self,args);},a);}
    finally{earlyFlags.delete(a);}
  };});
  function physicalResult(result, c, d) {
    if (!result) return result;
    result.relicFlags = Object.assign({}, c); result.relicGuaranteed = !!c.relicGuaranteed;
    result.targetHpBefore = c.targetHpBefore; result.element = c.element || d.ele || 'none';
    result.damageType = c.damageType || 'physical'; result.origin = c.origin;
    result.main = c.main; result.doubleBlade = !!result.dualx2;
    if (result.dualx2 && d.relicDoubleBladeMult) result.dmg = Math.max(1, result.dmg / 2 * d.relicDoubleBladeMult);
    return result;
  }
  wrap('getPhysicalDmg', function (native) { return function () {
    var args = Array.prototype.slice.call(arguments), d = args[2]||{}, a = owner();
    if (!enabled() || !a || !runtime().sources(a).length) return native.apply(this, args);
    var r = runtime(), previousAction = r.action(), temporaryAction = !previousAction;
    if (temporaryAction) r.setAction(r.nextAction(a, 'normal'));
    var act = r.action(), origin = act.nativeOrigin || act.origin || 'normal', probe = !!args[10];
    var c = physicalFlags(a, args[1], d, origin, probe), oldExtraHit = a.d.extraHit;
    var oldCalc = act.calculatingPhysical, wasForced = !!(args[4] || args[5] || args[6]);
    var stack = { flags: c, weapon: d, target: args[1], probe: probe, forced: wasForced,
      ignoreFlat: !!(act.context && (act.context.damageType === 'true' || act.context.ignoreFlatReduction)) };
    if (!probe) {
      if (origin !== 'counter') args[4] = args[4] || c.forceHeavy;
      args[6] = args[6] || c.forceHit; args[7] = args[7] || c.forceCritical;
      a.d.extraHit = number(oldExtraHit) + number(c.hitBonus) + Math.floor(number(a.lv, 1) / number(d.relicLevelDiv, 1)) * number(d.relicLevelHit);
      if (a.buffs && a.buffs.haste > 0 && d.hasteStrike && d.relicHasteStrikeHit) a.d.extraHit += d.relicHasteStrikeHit - 30;
    }
    physical.push(stack); act.calculatingPhysical = true;
    try { return physicalResult(native.apply(this, args), c, d); }
    finally { physical.pop(); a.d.extraHit = oldExtraHit; act.calculatingPhysical = oldCalc; if (temporaryAction) r.setAction(previousAction); }
  }; });

  function allyFlags(a,t,d) {
    if (!enabled() || !runtime().sources(a).length) return {};
    var c=physicalFlags(a,t,d,'normal',false); allyFlagsByActor.set(a,{target:t,weapon:d,flags:c}); return c;
  }
  function allyResultFlags(a,t,d) {
    var old=allyFlagsByActor.get(a); return old&&old.target===t&&old.weapon===d?old.flags:{};
  }
  function allyHitBonus(a,d,flags) {
    if(!enabled()||!d)return 0;
    var n=number(flags&&flags.hitBonus)+Math.floor(number(a.lv,1)/number(d.relicLevelDiv,1))*number(d.relicLevelHit);
    if(a.buffs&&a.buffs.haste>0&&d.hasteStrike&&d.relicHasteStrikeHit)n+=d.relicHasteStrikeHit-30;
    return n;
  }
  function allyHitRoll(first,d,flags) {
    if(!enabled())return first;
    var c={flags:flags||{},weapon:d,probe:false,forced:false}; physical.push(c);
    try{return hitRoll(first,d);}finally{physical.pop();}
  }
  function allyFlatReduction(a,t,d,value) {
    if(!enabled())return value;var c=allyResultFlags(a,t,d),act=runtime().action();
    if(c.ignoreFlatReduction||c.damageType==='true'||d&&d.relicMainTrue||act&&act.context&&(act.context.ignoreFlatReduction||act.context.damageType==='true'))return 0;
    return flatReduction(t,d,value);
  }
  function allyDoubleDamage(amount,d,yes) { return enabled()&&yes&&d&&d.relicDoubleBladeMult?amount*d.relicDoubleBladeMult/2:amount; }
  function allyMiss(a,t,d) { if(enabled())runtime().dispatch('miss',Object.assign({},allyResultFlags(a,t,d),{actor:a,target:t,weapon:d,channelKey:key(d),main:true,origin:'normal',damage:0})); }
  function deferPhysicalMark(a,t,element) { return enabled()?1:consumeWetMult(t,element); }
  wrap('allyAttackOnce',function(native){return function(a){
    var d=mainWeapon(a)||{};if(!enabled()||!runtime().sources(a).length)return native.apply(this,arguments);
    var self=this,args=arguments,old=allyFlagsByActor.get(a);
    try{return withAction(d,null,'normal',function(){return native.apply(self,args);},a);}
    finally{if(old)allyFlagsByActor.set(a,old);else allyFlagsByActor.delete(a);}
  };});
  wrap('allyStrikeRoll',function(native){return function(a,t,opts){
    var d=opts&&opts.wpnInst?DB.items[opts.wpnInst.id]:mainWeapon(a);if(!enabled()||!equipped(d))return native.apply(this,arguments);
    var act=runtime().action(),origin=act&&act.origin||'proc',c=physicalFlags(a,t,d,origin,!!(opts&&opts.probe)),old=a.d.extraHit;
    opts=Object.assign({},opts||{});if(!opts.noHeavy)opts.forceHeavy=opts.forceHeavy||c.forceHeavy;
    opts.forceHit=opts.forceHit||c.forceHit;opts.forceCrit=opts.forceCrit||c.forceCritical;
    var stack={flags:c,weapon:d,target:t,probe:!!opts.probe,forced:!!(opts.forceHeavy||opts.forceHit),ignoreFlat:!!(act&&act.context&&(act.context.ignoreFlatReduction||act.context.damageType==='true'))};
    a.d.extraHit=number(old)+allyHitBonus(a,d,c);physical.push(stack);
    try{return physicalResult(native.call(this,a,t,opts),c,d);}finally{physical.pop();a.d.extraHit=old;}
  };});

  function counterChance(a, kind, fallback) {
    var d = mainWeapon(a); if (!enabled() || !d) return fallback == null ? .5 : fallback;
    if (d.relicNoCounter) return 0;
    var value = kind === 'iai' ? d.relicIaiRate : d.relicCounterRate;
    return value == null ? (fallback == null ? .5 : fallback) : Math.max(0, Math.min(1, value / 100));
  }
  function counterReady(a, kind, blocked) {
    var d = mainWeapon(a); if (enabled() && d && d.relicNoCounter) return false;
    return !!blocked || mastery('k_counter',a) || Math.random() < counterChance(a, kind, .5);
  }
  function counter(t, isIai, actor) {
    var a = actor || owner(), d = mainWeapon(a), r = runtime(), origin = isIai ? 'iai' : 'counter';
    if (!alive(a) || a.classicMode || !alive(t) || d.relicNoCounter) return;
    return withAction(d, t, origin, function (c, act) {
      var count = Math.max(1, Math.min(10, number(isIai ? d.relicIaiCount : d.relicCounterCount, 1))), dealt = 0;
      for (var i = 0; i < count && alive(a) && alive(t); i++) {
        var flags = context(d, t, origin, { actor:a, damage: 1, snapshot: 1, main: false, barrier: !!(a.buffs && a.buffs.sk_counter_barrier > 0) });
        if (isIai && d.relicIaiIgnoreFlat) flags.ignoreFlatReduction = true;
        if (!isIai && d.relicCounterTrue) flags.damageType = 'true';
        weaponEvent('beforeCounter', flags); act.context = flags;
        var dice = t.s === 'L' ? d.dmgL : d.dmgS;
        var crit=mastery('k_counter',a)||!!(isIai&&d.iaiCrit);
        var res = a===owner()?getPhysicalDmg(dice,t,d,null,false,!isIai,isIai,crit):_allyStrikeWithIllu(a,t,{forceHit:true,noHeavy:!isIai,forceCrit:crit});
        var ratio = isIai ? (mastery('k_counter',a) ? 1.3 : 1) : (mastery('k_counter',a) ? .65 : .5);
        var tags = typeof getWeaponTags === 'function' ? getWeaponTags(a.eq.wpn.id) : [];
        if (flags.barrier && (isIai ? tags.indexOf('武士刀') >= 0 : tags.indexOf('單手劍') >= 0 || d.counterBarrierX2 || d.relicCounterBarrierMult)) ratio *= d.relicCounterBarrierMult || 2;
        ratio *= number(isIai ? d.relicIaiDamageMult : d.relicCounterDamageMult, 1);
        if (!isIai && d.relicCounterStepAdd) ratio *= 1 + i * d.relicCounterStepAdd;
        var amount = Math.max(1, Math.floor(res.dmg * ratio * flags.damage));
        c = Object.assign(flags, { damage: amount, snapshot: amount, critical: !!res.crit, heavy: !!res.heavy, element: res.element || d.ele || 'none' });
        c.actualDamage = runDamage(t, amount, d, origin, { actor:a, type: c.damageType, element: c.element });
        dealt += c.actualDamage;
        if (!alive(a)) break;
        if (alive(t) && typeof wearHardSkin === 'function') wearHardSkin(t, null, !!(isIai && res.heavy), false, mastery('k_counter',a));
        weaponEvent('counter', c); log(isIai ? '居合' : '反擊', t, c.actualDamage);
      }
      return dealt;
    },a);
  }
  ['procCounter', 'procIai'].forEach(function (name) { wrap(name, function (native) { return function (t) {
    if (!enabled() || !equipped(mainWeapon())) return native.apply(this, arguments);
    return counter(t, name === 'procIai');
  }; }); });
  ['allyReactCounter','allyReactIai'].forEach(function(name){wrap(name,function(native){return function(t,blocked){
    if(!enabled()||!owner()||!owner().allies)return native.apply(this,arguments);
    var allies=GiranPartyView.combatAllies(owner()),selected=allies.filter(function(x){return equipped(mainWeapon(x));}),isIai=name==='allyReactIai';
    if(!selected.length)return native.apply(this,arguments);
    native.call(this,t,blocked,allies.filter(function(x){return !equipped(mainWeapon(x));}));
    selected.forEach(function(x){
      if(!alive(x)||x._downed||x.classicMode||!alive(t))return;
      var d=mainWeapon(x),tags=getWeaponTags(x.eq.wpn.id),shield=x.eq.shield&&!(typeof _isArmguard==='function'&&_isArmguard(x.eq.shield));
      if(isIai){if(shield||tags.indexOf('武士刀')<0)return;}
      else{if(!(tags.indexOf('單手劍')>=0||x.buffs&&x.buffs.sk_counter_barrier>0&&d.w2h))return;if(tags.indexOf('武士刀')>=0&&!shield)return;}
      if(counterReady(x,isIai?'iai':'counter',!isIai&&blocked))counter(t,isIai,x);
    });
  };});});

  function magicStrike(t, spread, actor) {
    var a = actor || owner(), d = mainWeapon(a); if (!alive(a) || !alive(t)) return 0;
    return withAction(d, t, 'magicStrike', function (c) {
      var res = a===owner()?getPhysicalDmg(t.s === 'L' ? d.dmgL : d.dmgS, t, d, null, true):_allyStrikeWithIllu(a,t,{forceHeavy:true});
      if(a!==owner())res.dmg*=allyEleMult(a,res.element||d.ele||'none',t)*royalAllyMult();
      c.damage = c.snapshot = res.dmg; c.critical = !!res.crit; c.heavy = true; c.main = false;
      weaponEvent('beforeSkill', c); c.snapshot = c.damage;
      c.actualDamage = runDamage(t, c.damage, d, 'magicStrike', { actor:a, element: res.element });
      if (alive(a)) weaponEvent('magicStrike', c); log(spread ? '擴散魔擊' : '魔擊', t, c.actualDamage);
      if (!spread && alive(a) && mastery('m_strike',a)) targets().forEach(function (x) { if (alive(a)) magicStrike(x, true,a); });
      return c.actualDamage;
    },a);
  }
  wrap('_allyMagicStrikeHit',function(native){return function(a,t,inst,d){return enabled()&&equipped(d)?magicStrike(t,false,a):native.apply(this,arguments);};});
  wrap('procMagicStrike', function (native) { return function (t, spread) {
    return enabled() && equipped(mainWeapon()) ? magicStrike(t, spread) : native.apply(this, arguments);
  }; });
  wrap('magicStrikeProc', function (native) { return function (t) {
    var a = owner(), d = mainWeapon(a); if (!enabled() || !equipped(d)) return native.apply(this, arguments);
    if (!a || a.classicMode || !(d.eff === 'magicstrike' || d.relicMagicStrike)) return;
    var chance = d.relicMagicStrikeRate == null ? number(a.d.str) / 60 : d.relicMagicStrikeRate / 100;
    if (Math.random() < chance) { var x = pick(t); if (x) return magicStrike(x, false); }
  }; });

  function boneLayers(target, d, add) {
    var cap = enabled() && d && d.relicBoneCap || 10;
    target._bonespike = Math.min(cap, number(target._bonespike) + number(add, 1)); return target._bonespike;
  }
  function boneBurst(target, result, d, actor) {
    if (!enabled() || !d || !d.bonespike || !alive(target) || !target._bonespike) return false;
    var count = target._bonespike, cap = d.relicBoneCap || 10;
    if (d.relicBoneCritOrFull && !result.crit && count < cap) return true;
    target._bonespike = 0;
    var n = runDamage(target, count * (d.relicBoneUnit || 20), d, 'bone', { actor:actor||owner(), type: d.relicBoneTrue ? 'true' : 'physical', element: 'none', react: false, settle: false });
    log('骨刺爆裂', target, n); return true;
  }
  function rapidfire(a,arrowData,forced,classicOk) {
    var d=mainWeapon(a);if(!alive(a)||a.classicMode&&!classicOk||!d.rapidfire||!forced&&roll(1,100)>d.rapidfire)return 0;
    var baseMax=mastery('e_rapid',a)?5:3,count=d.rapidCount?(d.rapidFixed?d.rapidCount:roll(1,Math.max(baseMax,d.rapidCount))):d.rapidMax?baseMax:roll(1,baseMax);
    return withAction(d,null,'rapidfire',function(c){
      if(d.rapidTrue)c.damageType='true';var total=0;
      for(var i=0;i<Math.min(50,count)&&alive(a);i++){
        var pool=targets();if(!pool.length)break;var t=pool[Math.floor(Math.random()*pool.length)],dice=t.s==='L'?d.dmgL:d.dmgS;
        if(arrowData)dice+=t.s==='L'?arrowData.dmgL||0:arrowData.dmgS||0;
        var res=a===owner()?getPhysicalDmg(dice,t,d,arrowData):allyStrikeRoll(a,t,{});if(!res.hit)continue;
        var ratio=a._setGale5?(mastery('e_rapid',a)?1:.8):mastery('e_rapid',a)?.5:.3;if(d.rapidArrowPct)ratio=Math.max(ratio,d.rapidArrowPct/100);
        var amount=Math.max(1,Math.floor(res.dmg*ratio));if(a!==owner())amount=Math.max(1,Math.floor(amount*allyEleMult(a,res.element||d.ele||'none',t)*royalAllyMult()));
        var actual=runDamage(t,amount,d,'rapidfire',{actor:a,type:d.rapidTrue?'true':'ranged',element:res.element,kind:'ranged'});total+=actual;
        if(!alive(a))break;if(d.bonespike&&alive(t))boneLayers(t,d,1);log('連射',t,actual);
        if(a===owner()&&typeof moonburstProc==='function')moonburstProc(t);else if(d.eff==='moonburst'&&Math.random()<.08&&typeof allyProcMoonburst==='function')allyProcMoonburst(a,pick(t));
      }return total;
    },a);
  }
  wrap('rapidfireProc',function(native){return function(arrow,forced,classicOk){return enabled()&&equipped(mainWeapon())?rapidfire(owner(),arrow,forced,classicOk):native.apply(this,arguments);};});
  wrap('allyRapidfire',function(native){return function(a,forced,classicOk){return enabled()&&equipped(mainWeapon(a))?rapidfire(a,null,forced,classicOk):native.apply(this,arguments);};});

  function pierceTargets(indices, d, target, result, actor) {
    if (!enabled()) return indices;
    var count = result && result.relicFlags && result.relicFlags.pierceCount || d && d.relicPierceCount;
    if (!count) count = mastery('k_pierce',actor) ? indices.length : 1;
    var pool = indices.slice(), out = [];
    while (pool.length && out.length < count) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return out;
  }
  function pierceDamage(amount, d, result) {
    if (!enabled()) return amount;
    var base = result && number(result.relicSnapshot || result.snapshot);
    if (base > 0 && result.dmg > 0) amount *= base / result.dmg;
    return Math.max(1, Math.floor(amount * number(d && d.relicPierceMult, 1)));
  }
  function pierceHit(target, amount, d, result, actor) {
    actor=actor||owner();
    return withAction(d, target, 'pierce', function (c) {
      c.snapshot = c.damage = amount; c.heavy = !!result.heavy; c.critical = !!result.crit;
      c.actualDamage = runDamage(target, amount, d, 'pierce', { actor:actor, settle: false });
      if (alive(actor)) weaponEvent('pierce', c); return c.actualDamage;
    },actor);
  }
  function cleaveDuration(d, fallback) { return enabled() && d && d.relicCleaveDuration ? d.relicCleaveDuration * 10 : fallback; }
  function cleaveSpeed(d, fallback) { return enabled() && d && d.relicCleavePct ? 1 / (1 + d.relicCleavePct / 100) : fallback; }
  function bluntTicks(d) { return enabled() && d && d.relicBluntSeconds ? d.relicBluntSeconds * 10 : 10; }
  function keepExpose(d) { return enabled() && !!(d && d.relicSlaughterKeepExpose); }
  function keepHaste(d) { return enabled() && !!(d && d.relicKeepHaste); }
  function hasStatus(target,kind) {
    return !!(target&&(enabled()?runtime().api.hasStatus(target,kind):target.st&&target.st[kind]>0));
  }
  wrap('magicAttrDefense',function(native){return function(target,ele){
    if(!enabled()||!target||!runtime().statusValue)return native.apply(this,arguments);
    var down=runtime().statusValue(target,ele+'ResistanceDown');if(!down)return native.apply(this,arguments);
    var field={earth:'resEarth',fire:'resFire',water:'resWater',wind:'resWind'}[ele];if(!field)return native.apply(this,arguments);
    var view=Object.assign({},target),stats=target.d?Object.assign({},target.d):view;stats[field]=number(stats[field])-down;if(target.d)view.d=stats;
    return native.call(this,view,ele);
  };});
  wrap('applyPlayerWeakExpose', function (native) { return function (target) {
    var d = mainWeapon(); if (!enabled() || !d || d.relicExposeChance == null) return native.apply(this, arguments);
    if (!alive(target) || !playerCanWeakExpose()) return;
    if (!(mastery('k_chainblade') || mastery('k_weakness')) && Math.random() * 100 >= d.relicExposeChance) return;
    target.weakExpose = Math.min(weakExposeMaxLayers(), number(target.weakExpose) + number(d.relicExposeLayers, 1));
  }; });
  wrap('effTwoHanded', function (native) { return function (d) { return enabled() && d && d.relicMandatoryTwoHand ? true : native.apply(this, arguments); }; });
  wrap('warriorDualWieldWpnOk', function (native) { return function (id) { return enabled() && DB.items[id] && DB.items[id].relicMandatoryTwoHand ? false : native.apply(this, arguments); }; });
  wrap('allyWarriorDualWieldWpnOk', function(native){return function(a,id){return enabled()&&DB.items[id]&&DB.items[id].relicMandatoryTwoHand?false:native.apply(this,arguments);};});
  wrap('playerAttackIntervalTicks', function (native) { return function () {
    var d = mainWeapon(); return enabled() && d && d.relicFixedAttackInterval ? Math.max(1, d.relicFixedAttackInterval * 10) : native.apply(this, arguments);
  }; });
  wrap('allyAttackIntervalTicks',function(native){return function(a){var d=mainWeapon(a);return enabled()&&d&&d.relicFixedAttackInterval?Math.max(1,d.relicFixedAttackInterval*10):native.apply(this,arguments);};});

  // runtime().sources(a) returns the same immutable array until that actor's
  // equipment or the runtime revision changes, so derived views can be keyed by
  // that array. Callers only read these arrays.
  var weaponViews = new WeakMap(), teamView = null, NO_SOURCES = [];
  function weaponSources(a) {
    var list = runtime().sources(a); if (!list.length) return NO_SOURCES;
    var v = weaponViews.get(list);
    if (!v) { v = list.filter(function (s) { return s.catalogId <= 131; }); weaponViews.set(list, v); }
    return v;
  }
  // 同一拍內全隊的遺物來源不會變：每一擊、每隻寵物都來問，拍內只算一次（拍外＝介面操作，照舊每次重算）
  var teamTick = { t: -1, out: null };
  function teamSources() {
    var live = typeof state !== 'undefined' && state && (state.inTick || state.ff), tk = live ? state.ticks : -1;
    if (live && teamTick.out && teamTick.t === tk) return teamTick.out;
    var out = teamSourcesNow();
    if (live) { teamTick.t = tk; teamTick.out = out; } else teamTick.out = null;
    return out;
  }
  function teamSourcesNow() {
    var r = runtime(), members = r.api.team(), n = members.length, lists = new Array(n), same = !!teamView && teamView.members.length === n;
    for (var i = 0; i < n; i++) { lists[i] = weaponSources(members[i]); if (same && (teamView.members[i] !== members[i] || teamView.lists[i] !== lists[i])) same = false; }
    if (same) return teamView.out;
    var out = []; for (var j = 0; j < n; j++) { var a = members[j]; lists[j].forEach(function (s) { out.push({ owner: a, source: s, def: s.def }); }); }
    teamView = { members: members, lists: lists, out: out }; return out;
  }
  function petBonus(p, field, team) {
    if (!enabled()) return 0; var n = 0, form = (p.form || '').replace(/^高等/, '');
    (team || teamSources()).forEach(function (x) {
      var d = x.def, generic = d.relicPetStats, specific = d.relicPartnerStats && (d.relicPartnerStats[p.form] || d.relicPartnerStats[form]);
      n += number(generic && generic[field]);
      // Core already consumes partnerHit; partnerDmg has no native consumer.
      if (specific) n += field === 'hit' && x.owner === owner() ? 0 : number(specific[field]);
      else if (field === 'dmg' && d.partnerDmg) n += number(d.partnerDmg[p.form] || d.partnerDmg[form]);
    }); return n;
  }
  function companionDamageMult(a, companion) {
    if (!enabled()) return 1; var n = 1;
    var best = {}; teamSources().forEach(function (x) { var k=x.source.key; best[k]=Math.max(best[k]||1,number(x.def.relicCompanionDamageMult,1)); });
    Object.keys(best).forEach(function(k){n*=best[k];}); return n;
  }
  function companionIncoming(entity, damage, attacker, kind) {
    if (!enabled() || !entity || !(damage > 0)) return damage;
    var amount = damage, r = runtime();
    teamSources().forEach(function (x) {
      if (!x.def.relicCompanionDeathGuard) return;
      var st = r.state(x.owner, x.source.key), guards = st.bridgeCompanionGuards || (st.bridgeCompanionGuards = new WeakSet());
      if (guards.has(entity)) amount = 0;
      else if (amount >= hp(entity)) { guards.add(entity); amount = Math.max(0, hp(entity) - 1); }
    });
    return amount;
  }
  wrap('petGearBonus', function (native) { return function (p) {
    var d = native.apply(this, arguments); if (!enabled() || !d) return d;
    var team = teamSources();   // 兩次加總之間沒有任何會動裝備的程式，同一份隊伍來源直接共用
    d.dmg += petBonus(p, 'dmg', team); d.hit += petBonus(p, 'hit', team); return d;
  }; });
  wrap('petDerive', function (native) { return function (p) {
    var d = native.apply(this, arguments); if (!enabled() || !d) return d;
    d.dr += petBonus(p, 'dr'); var speed = 0;
    weaponSources(owner()).forEach(function (x) { speed += number(x.def.relicCompanionAttackSpeed); });
    if (speed) d.atkItv = Math.max(1, d.atkItv / (1 + speed / 100)); return d;
  }; });
  wrap('petMhpEff', function (native) { return function (p) { return native.apply(this, arguments) + (enabled() ? petBonus(p, 'mhp') : 0); }; });
  function magicBurst(d, burst, skill, spellTargets, actor) {
    if (!enabled() || !equipped(d) || d.relicMagicBurstRatio == null) return false;
    var a = actor || owner(); if (!alive(a) || a.classicMode || !(burst > 0)) return true;
    var ms = mastery('m_strike',a), aoe = skill.target === 'all' || spellTargets.length > 1;
    var chance = d.relicMagicBurstAlways ? 1 : ms ? number(a.d.str) / 60 : number(a.d.int) / (aoe ? 60 : 100);
    if (Math.random() >= chance) return true;
    if (ms) { var t = pick(spellTargets[0]); if (t) magicStrike(t, false,a); return true; }
    withAction(d, spellTargets[0], 'magicBurst', function () {
      var pool = targets(), portion = burst * d.relicMagicBurstRatio / (d.relicMagicBurstAll ? 1 : Math.max(1, pool.length));
      pool.forEach(function (t, i) {
        if (!alive(a)) return; var n = Math.max(1, Math.floor(portion * (typeof fragileMult === 'function' ? fragileMult(t) : 1)));
        if(a!==owner()){n*=royalAllyMult();if(typeof _allyIllusionMagicDmg==='function')n=_allyIllusionMagicDmg(a,n,i===0);}else if(typeof illusionMagicDmg==='function')n=illusionMagicDmg(n,true,i===0);
        log('魔爆', t, runDamage(t, n, d, 'magicBurst', { actor:a, type: 'magic', element: 'none', react: false }));
      });
    },a); return true;
  }
  function dualSpell(target, d, parts, multiplier, generated, actor) {
    var a=actor||owner();if (!enabled() || !alive(target)||!alive(a)) return 0;
    return withAction(d, target, 'proc', function (c) {
      c.skillName = '熾焰地裂術'; c.dualSpell = true; c.generated = !!generated; c.damageType = 'magic'; c.kind = 'magic'; c.main = false;
      var total = 0;
      (parts || (d.procDualSkill && d.procDualSkill.parts) || []).forEach(function (part) {
        if (!alive(target) || !alive(a)) return;
        var ele = part[2] || 'none', mr = target.st && target.st.mrhalf > 0 ? target.mr / 2 : target.mr;
        var amount = Math.max(1, Math.floor(roll(part[0], part[1]) * weaponMagicDamageCoef(a.d, d, target, ele) * mrMult(mr)));
        amount = Math.max(1, Math.floor(amount * elementCounterMult(ele, target.e) * number(multiplier, d.relicDualSpellMult || 1)));
        if(a!==owner()){amount*=royalAllyMult();if(typeof W.__afkIlluWpnFix==='function'&&W.__afkIlluWpnFix())amount=_allyIllusionMagicDmg(a,amount);}else if(typeof W.__afkIlluWpnFix==='function'&&W.__afkIlluWpnFix())amount=illusionMagicDmg(amount,true);
        total += runDamage(target, amount, d, 'proc', { actor:a, type: 'magic', element: ele, settle: false });
      });
      c.actualDamage = c.damage = c.snapshot = total;
      if (alive(a)) weaponEvent('skill', c);
      if (!alive(target) && !target._dead && alive(a) && typeof killMob === 'function') { var idx = mapState.mobs.indexOf(target); if (idx >= 0) killMob(idx); }
      log('熾焰地裂術', target, total); return total;
    },a);
  }
  function nativeSpellHit(target, amount, skill, extra) {
    if (!enabled()) return amount; return runtime().spellDamage(owner(), target, amount, skill, extra);
  }
  function nativeSpellAfter(target, amount, kind) {
    if (!enabled()) return;
    var r=runtime(),act=r.action(),relic=equipped(mainWeapon())||act&&r.byKey&&r.byKey[act.source];
    if (relic&&act&&act.reflection){if(typeof terrorVisageOnDamage==='function')terrorVisageOnDamage(target,amount,kind||'magic');}
    else if (relic&&typeof reflectWallOnDamage === 'function') reflectWallOnDamage(target, amount, kind || 'magic', null);
    if (r.flushSpellHits) r.flushSpellHits(act);
  }
  function allySpellHit(a,t,amount,sk,d,extra) {
    if(!enabled()||!equipped(d))return false;
    amount=Math.max(1,Math.floor(amount*royalAllyMult()));
    amount=runtime().spellDamage(a,t,amount,sk,extra||{});
    runDamage(t,amount,d,extra&&extra.origin||'proc',{actor:a,type:'magic',element:sk&&sk.ele||'none',react:false,settle:false});
    runtime().flushSpellHits(runtime().action());
    if(alive(a)&&!alive(t)&&!t._dead){var idx=mapState.mobs.indexOf(t);if(idx>=0)killMob(idx);}
    return true;
  }
  // Free casts have a distinct source action; native elemental consumption is
  // deferred until spellDamage has captured the final pre-reaction snapshot.
  [['procFreeMagicSkill',0,4,1],['_procWeaponSpellHit',0,-1,-1],['allyProcFreeMagicSkill',1,5,2],['_allyProcWeaponSpellHit',1,-1,-1],['allyProcLightArrow',1,-1,-2],['allyProcMoonburst',1,-1,-3]].forEach(function(spec){
    wrap(spec[0],function(native){return function(){
      var args=arguments,a=spec[0].indexOf('ally')>=0||spec[0].indexOf('_ally')>=0?args[0]:owner(),d=spec[2]>=0?args[spec[2]]:mainWeapon(a);
      if(!enabled()||!equipped(d))return native.apply(this,args);
      var self=this,previous=runtime().action(),target=args[spec[1]],origin=spec[3]===-2?'resonance':'proc';
      var area=spec[0]==='procFreeMagicSkill'?args[3]:spec[0]==='allyProcFreeMagicSkill'?args[4]:spec[3]===-1;
      if(area&&previous&&previous._relicCastFn===spec[0]&&previous.source===key(d))return native.apply(self,args);
      return withAction(d,target,origin,function(c,act){
        act.calculatingSpell=true;act._relicCastFn=spec[0];c.ignoreMr=!!(previous&&previous.context&&previous.context.ignoreMr);
        if(spec[3]>=0)c.skillId=args[spec[3]];else if(spec[3]===-2)c.skillId='sk_lightarrow';
        return native.apply(self,args);
      },a);
    };});
  });
  [['procWeaponSpell','_procWeaponSpellHit'],['allyProcWeaponSpell','_allyProcWeaponSpellHit']].forEach(function(names){
    wrap(names[0],function(native){return function(){var args=arguments,a=names[0]==='procWeaponSpell'?owner():args[0],d=mainWeapon(a);if(!enabled()||!equipped(d))return native.apply(this,args);var self=this,previous=runtime().action();return withAction(d,args[a===owner()?0:1],'proc',function(c,act){act.calculatingSpell=true;act._relicCastFn=names[1];c.ignoreMr=!!(previous&&previous.context&&previous.context.ignoreMr);return native.apply(self,args);},a);};});
  });
  function elementalDamage(a,t,amount,ele,d) {
    if(!enabled()||!equipped(d))return false;
    if(a===owner()&&typeof W.__afkFixedMagic==='function')amount=W.__afkFixedMagic(a,amount);   // 12-02 魔力公式：玩家的固定數值魔法觸發 × 魔法傷害面板
    runDamage(t,amount,d,'element',{actor:a,type:'magic',element:ele,settle:false});return true;
  }
  wrap('procLightArrow', function (native) { return function (t) {
    var d = mainWeapon(); if (!enabled() || !equipped(d)) return native.apply(this, arguments);
    var self = this, args = arguments; return withAction(d, t, 'resonance', function (c) { c.skillId = 'sk_lightarrow'; return native.apply(self, args); });
  }; });
  wrap('_relicOnHurtCast', function (native) { return function () {
    var d = mainWeapon(); if (!enabled() || !equipped(d) || !d.relicCastMult) return native.apply(this, arguments);
    // The runtime applies beforeSkill from this source; no second multiplier here.
    var self = this, args = arguments; return withAction(d, args[0], 'proc', function () { return native.apply(self, args); });
  }; });

  function nativeExecute(a,t,d,res) {
    var p=d.procInstakill, idx=mapState.mobs.indexOf(t), yes=false;
    if(idx<0||!alive(t)||t.boss||t.trollPlayer)return false;
    if(p&&(!p.maxLv||t.lv<=p.maxLv)&&(!p.hardOnly||number(t.hardSkinMax)>0)&&(!p.hpBelow||hp(t)<=Math.max(1,Math.floor(t.hp*p.hpBelow)))) {
      if(typeof tryInstakill==='function')yes=tryInstakill(t,{p:p.p,tag:p.tag||null},d.n,idx);
      if(yes){if(p.healPct)procHeal(a,Math.max(1,Math.floor(t.hp*p.healPct)),d);if(p.hasteSec)a._crushFuryTicks=p.hasteSec*10;return true;}
    }
    if(d.stoneInstakill&&t.st&&t.st.stone>0&&typeof tryInstakill==='function')return tryInstakill(t,{p:1,tag:null},d.n,idx);
    if(d.crushInstakill&&res.heavy&&t.lv<a.lv&&runtime().api.cooldown(a,key(d),'nativeExecute',d.crushInstakill.cdSec||3)&&typeof tryInstakill==='function'){
      yes=tryInstakill(t,{p:1,tag:null},d.n,idx);if(yes&&d.crushInstakill.healHp)procHeal(a,d.crushInstakill.healHp,d);return yes;
    }
    return false;
  }
  function nativeHitTails(a,t,d,res,ref,arrow) {
    var r=runtime(),tags=getWeaponTags(ref.id),en=capWpnEn(ref.en||0),actual=res.actualDamage||0;
    if(d.eff==='mp_drain'||d.mpOnHit)r.api.mp(a,mpOnHitAmount(d,en));
    if(d.vampPct)procHeal(a,Math.floor(actual*d.vampPct),d);
    if(d.hpOnHit)procHeal(a,d.hpOnHit,d);
    if(d.procHealFlat&&Math.random()*100<d.procHealFlat.rate)procHeal(a,d.procHealFlat.hp,d);
    if(d.hasteStrike&&!keepHaste(d)&&a.buffs)a.buffs.haste=0;
    if(res.crit&&typeof grantCritFuryHaste==='function')grantCritFuryHaste(a,d);
    if(res.heavy&&d.eff==='cleave'&&!a.classicMode){var ticks=cleaveDuration(d,mastery('k_cleave',a)?40:20);if(a===owner()){a.statuses=a.statuses||{};a.statuses.cleave=ticks;}else a._cleaveTicks=ticks;}
    if(alive(t)) {
      var blunt=!a.classicMode&&tags.indexOf('單手鈍器')>=0;
      if(blunt&&!t._bluntDelayed){t._atkCd=number(t._atkCd,Math.max(1,number(t.atkSpd,2)*10))+bluntTicks(d);t._bluntDelayed=true;t._bluntShow=state.ticks+30;}
      if(typeof wearHardSkin==='function')wearHardSkin(t,ref.id,res.heavy,blunt,true,a.classicMode);
      boneBurst(t,res,d,a);
      if(a===owner()&&!d.ranged&&typeof applyPlayerWeakExpose==='function')applyPlayerWeakExpose(t);
      else if(d.weakExpose&&!d.ranged&&Math.random()*100<(d.relicExposeChance||12))t.weakExpose=Math.min(mastery('k_chainblade',a)?5:3,number(t.weakExpose)+number(d.relicExposeLayers,1));
      if(!d.relicOwnsBleed&&!a.classicMode&&typeof weaponHasBleed==='function'&&weaponHasBleed(ref.id)&&Math.random()<(d.relicPlus>=10?1:number(a.d.str)/60))r.api.dot(t,'bleed',{owner:a,source:key(d),ascended:d.relicAsc!=null,layers:1,damage:(res.relicSnapshot||res.dmg)*(.2+number(d.relicBleedBonus)/100),duration:8,cap:50});
      if(d.onHitEleDmg&&(!d.onHitEleDmg.rate||Math.random()*100<d.onHitEleDmg.rate))runDamage(t,a===owner()&&typeof W.__afkFixedMagic==='function'?W.__afkFixedMagic(a,d.onHitEleDmg.dmg):d.onHitEleDmg.dmg,d,'element',{actor:a,type:'magic',element:d.onHitEleDmg.ele,react:true});
      if(d.procBurn&&Math.random()*100<d.procBurn.rate)r.api.dot(t,'burn',{owner:a,source:key(d),ascended:d.relicAsc!=null,layers:1,damage:d.procBurn.dmg||10,duration:d.procBurn.dur||5,element:'fire'});
      if(d.procPoisonPct&&Math.random()*100<d.procPoisonPct.rate)r.api.dot(t,'poison',{owner:a,source:key(d),ascended:d.relicAsc!=null,layers:1,damage:(res.relicSnapshot||res.dmg)*(d.procPoisonPct.pct||.2),duration:d.procPoisonPct.dur||10,cap:50});
      if(d.onHitCastSkill&&r.api.cooldown(a,key(d),'nativeOnHitCast',d.onHitCastSkill.cdSec||5)){
        if(a===owner())procFreeMagicSkill(t,d.onHitCastSkill.skId,en,false,d);else allyProcFreeMagicSkill(a,t,d.onHitCastSkill.skId,en,false,d);
      }
      if(d.meleeHitSpell&&!d.ranged){if(a===owner()&&typeof laiaWandHitProc==='function')laiaWandHitProc(t);else if(a!==owner()&&typeof allyLaiaWandHitProc==='function')allyLaiaWandHitProc(a,t);}
      if(d.traumaProc&&Math.random()*100<d.traumaProc.pct){var tp=d.traumaProc,old=t._trauma&&t._trauma.until>state.ticks?t._trauma.s:0;t._trauma={s:Math.min(tp.maxStacks||2,old+1),dmg:tp.dmg||5,until:state.ticks+(tp.dur||6)*10};}
    }
    if((d.eff==='pierce'||d.alsoPierce)&&(!a.classicMode||d.classicOk)&&Math.random()*100<number(d.pierceChance,100)){
      var pool=targets().filter(function(x){return x!==t;}),chosen=pierceTargets(pool,d,t,res,a),amount=(res.relicSnapshot||res.dmg)*number(d.pierceSubMult,1)*number(d.relicPierceMult,1);
      chosen.forEach(function(x){if(!alive(a))return;var pr=a===owner()?getPhysicalDmg(x.s==='L'?d.dmgL:d.dmgS,x,d,arrow,false,false,false,false,ref,false,true):allyStrikeRoll(a,x,{probe:true});if(pr.hit)pierceHit(x,Math.floor(amount),d,res,a);});
    }
  }
  // A finite primary channel. Generated defense strikes explicitly suppress
  // primary callbacks and native procs; equipment/stat references always restore.
  function nativeSegment(target,d,inst,options) {
    options=options||{};var a=options.actor||owner();
    if(!enabled()||!d||!alive(target)||!alive(a))return 0;
    var r=runtime(),k=key(d)||inst&&inst.id,oldRef=a.eq.wpn,oldDef=DB.items[k],previous=r.action(),origin=options.origin||'normal';
    var ref=Object.assign({},inst||{},{id:k,_relicProjection:true}),localStats={},hitField=d.ranged?'rangedHit':'meleeHit',damageField=d.ranged?'rangedDmg':'meleeDmg';
    [hitField,damageField].forEach(function(f){localStats[f]=a.d[f];});
    if(previous&&previous.gm){a.d[hitField]=number(a.d[hitField])+number(d.hit)+(d.ranged?number(d.bowHit):0)+(d.lvHitDiv?Math.floor(number(a.lv,1)/d.lvHitDiv):0);a.d[damageField]=number(a.d[damageField])+number(d.dmgBonus)+(d.ranged?number(d.bowDmg):0)+(d.lvDmgDiv?Math.floor(number(a.lv,1)/d.lvDmgDiv):0);}
    DB.items[k]=d;a.eq.wpn=ref;
    try{return withAction(d,target,origin,function(c,action){
      action.channelKey=k;action.noProc=!!options.noProc;action.weapon=d;
      var arrow=d.ranged&&a.eq.arrow?DB.items[a.eq.arrow.id]:null,dice=target.s==='L'?d.dmgL:d.dmgS,res;
      if(d.qigu){
        var flags=options.noProc?context(d,target,origin,{actor:a,main:false}):qiguFlags(a,target,d),ele=flags.element||d.ele||'none',mr=target.st&&target.st.mrhalf>0?target.mr/2:target.mr;
        var raw=magicBaseDamage(roll(1,dice),a.d,a.d.extraDmg||0,true)*qiguCoef(a,d,target,ele);if(typeof W.__afkQiguFlat==='function')raw=W.__afkQiguFlat(raw,a,d,target,ele);   /* 奇古獸額外傷害不乘魔法倍率（afk-balance1101） */
        var crit=!!(flags.forceCritical||options.critical);if(crit)raw*=1+number(a.d.magicCritDmg)/100;
        var n=raw*(mastery('i_qigu',a)?1:mrMult(spellMr(a,d,'@qigu',mr)))*elementCounterMult(ele,target.e)*wpnEnFinalMult(ref)*(a===owner()?rlFuryMult():allyRlFuryMult(a))*fragileMult(target)*illuLvMult(a);
        if(a!==owner())n*=royalAllyMult();
        res={hit:true,dmg:Math.max(1,Math.floor(n)),crit:crit,heavy:false,ranged:false,kind:'magic',damageType:d.relicMainTrue?'true':'magic',element:ele,relicFlags:flags};
      }else{
        if(arrow)dice+=target.s==='L'?arrow.dmgL||0:arrow.dmgS||0;
        res=a===owner()?getPhysicalDmg(dice,target,d,arrow,!!options.heavy,!!options.forceHit,false,!!options.critical,ref):allyStrikeRoll(a,target,{forceHeavy:!!options.heavy,forceHit:!!options.forceHit,forceCrit:!!options.critical});
        if(a!==owner())res.dmg*=allyEleMult(a,res.element||d.ele||'none',target)*royalAllyMult();
        if(!res.hit&&d.missGrazeRate&&Math.random()*100<d.missGrazeRate&&a===owner())res=getPhysicalDmg(dice,target,d,arrow,false,false,false,false,ref,true);
      }
      if(!res.hit){if(!options.noProc)r.dispatch('miss',context(d,target,origin,{actor:a}));return 0;}
      if(!options.noProc&&nativeExecute(a,target,d,res))return 0;
      var hard=typeof mobHardSkin==='function'?mobHardSkin(target):0;res.hardSkinBefore=hard;
      if(d.hardSkinMult&&hard>0)res.dmg*=d.hardSkinMult;
      if(d.softMult&&hard<=0)res.dmg*=d.softMult;
      if(d.fullHpMult&&target.curHp===target.hp)res.dmg*=d.fullHpMult;
      if(d.raceBonus&&d.raceBonus.race===target.race)res.dmg*=d.raceBonus.mult;
      if(d.raceFlat&&d.raceFlat.race===target.race)res.dmg+=d.raceFlat.add;
      if(d.eleBonusDmg&&d.eleBonusDmg.ele===target.e)res.dmg+=d.eleBonusDmg.add;
      if(d.silencedBonusDmg&&target.st&&target.st.magicseal>0)res.dmg+=d.silencedBonusDmg;
      if(d.poisonedBonusDmg&&hasStatus(target,'poison'))res.dmg+=d.poisonedBonusDmg;
      if(d.slowedBonusDmg&&target.st&&target.st.slow>0)res.dmg+=d.slowedBonusDmg;
      if(d.pierceMainMult)res.dmg*=d.pierceMainMult;
      res.dmg*=number(options.mult,1);res.origin=origin;res.main=!options.noProc;
      if(!options.noProc)res.dmg=r.beforeHit(a,target,res.dmg,d,res);
      var actual=runDamage(target,res.dmg,d,origin,{actor:a,source:options.source||key(d),type:res.damageType==='true'?'true':d.qigu?'magic':d.ranged?'ranged':'physical',element:res.element,react:!!options.noProc,settle:false});res.actualDamage=actual;
      if(!alive(a))return actual;
      if(!options.noProc){
        r.afterHit(a,target,res.dmg,d);
        nativeHitTails(a,target,d,res,ref,arrow);
        if(alive(a)){
          if(a===owner()){
            if(typeof weaponSpellProc==='function')weaponSpellProc(target,true,ref);
            if(d.rapidfire)rapidfireProc(arrow);
            if(typeof magicStrikeProc==='function')magicStrikeProc(target);
            if(typeof wandLightArrowProc==='function')wandLightArrowProc(target);
            if(d.qigu&&typeof qiguWeaponProc==='function')qiguWeaponProc(target,d);
            if(d.dragonStrike&&typeof dragonStrikeProc==='function')dragonStrikeProc();
            if(d.dragonSlayStrike&&typeof dragonSlayStrikeProc==='function')dragonSlayStrikeProc();
          }else{
            if(typeof allyWeaponProcs==='function')allyWeaponProcs(a,target,{hit:true,dmg:res.dmg},ref);
            if(d.rapidfire&&typeof allyRapidfire==='function')allyRapidfire(a);
          }
          if(alive(target)&&Math.random()*100<comboTriggerChance(a,d,ref))combo(a,target,true);
        }
      }
      if(alive(a)&&!alive(target)&&!target._dead&&typeof killMob==='function'){var index=mapState.mobs.indexOf(target);if(index>=0)killMob(index);}
      return actual;
    },a);}finally{a.eq.wpn=oldRef;DB.items[k]=oldDef;Object.keys(localStats).forEach(function(f){a.d[f]=localStats[f];});r.setAction(previous);}
  }
  W.AFK_RELIC_WEAPON_BRIDGE = {
    version: 1, enabled: enabled, procHeal:procHeal,healingSpell:healingSpell,spellMr:spellMr,spellFlatReduction:spellFlatReduction,qiguCoef:qiguCoef,qiguFlags:qiguFlags,qiguCritMult:qiguCritMult,qiguRoll:qiguRoll,elementalDamage:elementalDamage,allySpellHit:allySpellHit,qiguBefore:qiguBefore,magicStrikeChance:magicStrikeChance,earlySureHit:earlySureHit, hasStatus:hasStatus, physicalFlags: physicalFlags, physicalResult: physicalResult,
    hitRoll: hitRoll, grazeHeavy: grazeHeavy, weaponRoll: weaponRoll, flatReduction: flatReduction,
    allyFlags:allyFlags,allyResultFlags:allyResultFlags,allyHitBonus:allyHitBonus,allyHitRoll:allyHitRoll,allyFlatReduction:allyFlatReduction,allyDoubleDamage:allyDoubleDamage,allyMiss:allyMiss,deferPhysicalMark:deferPhysicalMark,
    counterElementMult: counterElementMult, affix: affix, counterChance: counterChance, counterReady: counterReady,
    boneLayers: boneLayers, boneBurst: boneBurst, pierceTargets: pierceTargets, pierceDamage: pierceDamage, pierceHit: pierceHit,
    cleaveDuration: cleaveDuration, cleaveSpeed: cleaveSpeed, bluntTicks: bluntTicks, keepExpose: keepExpose, keepHaste: keepHaste,
    companionDamageMult: companionDamageMult, companionIncoming: companionIncoming, magicBurst: magicBurst,
    dualSpell: dualSpell, nativeSpellHit: nativeSpellHit, nativeSpellAfter: nativeSpellAfter, nativeSegment: nativeSegment
  };
})();

}catch(e){try{console.error("[pack] afk-relic-weapon-bridge.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-relic-companions.js */
/* Native companion adapters for relic effects. Runtime entities stay in WeakMaps
 * or the engine's existing transient lists; no skills or save slots are granted.
 * Extra actions reuse the original species skill tables, hit rolls and death path.
 */
(function (W) {
  'use strict';
  var R=W.AFK_RELIC_RUNTIME;if(!R)return;
  var native={},extraKings=new WeakMap(),summonHp=new WeakMap(),contexts=[],necroKills=new WeakMap();
  var enabled=function(){return !W.AFK_TOGGLES||W.AFK_TOGGLES.enabled('relicfx');};
  var num=function(x){return Number.isFinite(Number(x))?Number(x):0;};
  var playerNow=function(){return typeof player!=='undefined'?player:null;};
  var now=function(){return R.api.now?R.api.now():typeof state!=='undefined'?num(state.ticks)/10:0;};
  var hp=function(e){return e?Math.max(0,num(e.curHp!=null?e.curHp:e.hp)):0;};
  var live=function(e){return !!(e&&!e.dead&&!e._downed&&hp(e)>0);};
  var uniq=function(a){return a.filter(function(e,i){return e&&a.indexOf(e)===i;});};
  var context=function(){return contexts[contexts.length-1]||null;};
  var active=function(){return R.api.activeContext?R.api.activeContext():R.context?R.context():null;};
  var inheritedFields={189:'summonCtrl',196:'necroBook',212:'polyAtkSpdPct',232:'autoReviveScroll',245:'petReviveBuff'};
  function source(owner,id){return R.sources(owner).find(function(x){return x.catalogId===id;})||(inheritedFields[id]&&R.inheritedSource?R.inheritedSource(owner,id,inheritedFields[id]):null)||null;}
  function teamSource(id){var best=null;characters().forEach(function(owner){var s=source(owner,id);if(s&&(!best||s.stage>best.source.stage||s.stage===best.source.stage&&num(s.n)>num(best.source.n)))best={owner:owner,source:s};});return best;}
  // Loop forms of [p].concat(allies).filter(...) and uniq(characters().concat(guards)): same members, same order.
  function characters(includeDown){var p=playerNow();if(!p)return [];var out=[],keep=includeDown?Boolean:live;if(keep(p))out.push(p);var al=GiranPartyView.combatAllies(p);for(var i=0;i<al.length;i++){if(!(i in al))continue;var a=al[i];if(keep(a))out.push(a);}return out;}
  function team(){var out=characters(),n=out.length,dup=false;for(var i=1;i<n&&!dup;i++)if(out.lastIndexOf(out[i],i-1)>=0)dup=true;if(dup)out=uniq(out);if(typeof W.guardAliveList==='function'){var g=W.guardAliveList();for(var j=0;j<g.length;j++){var e=g[j];if(e&&out.indexOf(e)<0)out.push(e);}}return out;}
  function pets(owner,includeDown){
    var p=playerNow();owner=owner||p;if(!p||owner!==p)return [];
    var a=typeof W.petsOutList==='function'?W.petsOutList():p.pets||[];
    return a.filter(includeDown?Boolean:live);
  }
  function necroSkeletons(includeDown){return typeof W.necroSkeletonList==='function'?W.necroSkeletonList().filter(includeDown?Boolean:live):[];}
  function ownerOf(e){
    var p=playerNow();if(!e)return p;
    if(e._relicOwner)return e._relicOwner;
    if(e._necroOwnerKey&&typeof W._necroOwnerByKey==='function')return W._necroOwnerByKey(e._necroOwnerKey)||p;
    if(p&&(p.allies||[]).some(function(a){return a&&a.summon===e;}))return (p.allies||[]).find(function(a){return a&&a.summon===e;});
    return p;
  }
  // Same membership test as pets(null,true).indexOf(e)>=0 (e is truthy here), without the two copies.
  function isOutPet(e){var p=playerNow();if(!p)return false;var a=typeof W.petsOutList==='function'?W.petsOutList():p.pets||[];return a.indexOf(e)>=0;}
  function kindOf(e){if(!e)return 'summon';if(e.skId==='sk_elf_summon'||e.skId==='sk_elf_summon2')return 'spirit';if(isOutPet(e))return 'pet';return 'summon';}
  // Training whip (18) summon HP over the whole team, summed in the original order.
  function teamSummonHp(){var list=characters(),n=0;for(var i=0;i<list.length;i++){var ss=R.sources(list[i]);for(var j=0;j<ss.length;j++){var s=ss[j];if(s.catalogId===18)n=n+num(s.def.relicSummonHp);}}return n;}
  function summons(owner,includeDown){
    var p=playerNow();owner=owner||p;if(!owner)return [];
    var a=owner===p?(p.summonsV2||[]).slice():[];
    if(owner.summon&&num(owner.summon.mhp)>0)a.push(owner.summon);
    a=a.concat(necroSkeletons(true).filter(function(e){return ownerOf(e)===owner;}),extraKings.get(owner)||[]);
    return uniq(a).filter(includeDown?Boolean:live);
  }
  function beneficiaries(){return uniq(team().concat(pets(),characters().flatMap(function(a){return summons(a);})));}
  function stamp(e,k,v){if(!e)return;Object.defineProperty(e,k,{value:v,writable:true,configurable:true,enumerable:false});}
  function dispatchCompanion(event,owner,e,more){
    var c=Object.assign({actor:owner,owner:owner,companion:e,pet:e,companionKind:kindOf(e),main:false,direct:true},more||{});
    R.dispatch(event,c);return c;
  }
  function companionStats(owner,e,stats){
    var k=kindOf(e),c=dispatchCompanion('onCompanionStats',owner,e,{stats:stats||{},maxHpMult:1,directDamageMult:1});
    // Training whip protects and strengthens the entire team, including allies' summons.
    c.maxHpAdd=k==='pet'?0:teamSummonHp();
    var B=W.AFK_RELIC_WEAPON_BRIDGE;if(B&&B.companionDamageMult)c.directDamageMult*=B.companionDamageMult(owner,e);
    var speed=k==='pet'?0:R.sources(owner).reduce(function(n,s){return Math.max(n,num(s.def.relicCompanionAttackSpeed));},0);c.attackSpeedPct=speed+num(c.attackSpeedPct);
    var buffs=R.state(e,'_buffs');Object.keys(buffs).forEach(function(k){var b=buffs[k];if(b.until>now()&&b.values&&b.values.directDamageMult)c.directDamageMult*=b.values.directDamageMult;});
    return c;
  }
  function maxHp(e){
    if(!e)return 1;
    if(kindOf(e)==='pet'&&native.petMhpEff){var c=companionStats(playerNow(),e,{});return Math.max(1,Math.floor(native.petMhpEff(e)*(c.maxHpMult||1)));}
    var meta=summonHp.get(e);return Math.max(1,num(meta?meta.effective:e.mhp!=null?e.mhp:e.hp));
  }
  // Pet bonuses installed after this adapter are included by the current
  // public HP query. Do not use this inside maxHp (petMhpEff wraps maxHp).
  function reviveMaxHp(e){return kindOf(e)==='pet'&&typeof W.petMhpEff==='function'?W.petMhpEff(e):maxHp(e);}
  function syncSummonHp(e,owner,fill){
    if(!e||!(num(e.mhp)>0))return;
    var meta=summonHp.get(e);
    if(!meta){meta={base:num(e.mhp),effective:num(e.mhp)};summonHp.set(e,meta);}
    else if(num(e.mhp)!==meta.effective)meta.base=num(e.mhp);
    var c=companionStats(owner||ownerOf(e),e,{}),amount=Math.max(1,Math.floor((meta.base+(c.maxHpAdd||0))*(c.maxHpMult||1)));
    meta.effective=amount;e.mhp=amount;e.hp=fill?amount:Math.min(hp(e),amount);
  }
  function damageMult(owner,e){return enabled()?companionStats(owner||ownerOf(e),e,{}).directDamageMult||1:1;}
  function companionContext(owner,e,meta){
    var current=context(),k=kindOf(e),c=Object.assign({owner:owner||ownerOf(e),companion:e,companionKind:k,petElement:e&&e.ele||'none',origin:k==='pet'?'pet':'summon',mult:1},meta||{});
    if(current&&current.companion===e){c.origin=current.origin==='relic'?'relic':k==='pet'?'pet':'summon';c.mult=current.mult||1;c.skillId=c.skillId||current.skillId;c.actionFirstHit=!current.hitSeen;current.hitSeen=true;}
    if(k==='pet'){var trainer=teamSource(188);if(trainer){c.petTrainingOwner=trainer.owner;c.petTrainingSource=trainer.source.key;}}
    return c;
  }
  function withContext(c,fn){contexts.push(c);try{return fn();}finally{
    if(typeof R.flushCompanionHits==='function'){
      var hits=(R.state(c.owner,'_companions').hits||[]).slice();R.flushCompanionHits(c.owner);
      hits.forEach(function(h){if(h.petTrainingOwner&&h.petTrainingOwner!==h.actor){var s=source(h.petTrainingOwner,188);if(s)R.dispatch('petHit',Object.assign({},h,{actor:h.petTrainingOwner}),s);}});
    }contexts.pop();}}
  function wrap(name,make){var old=W[name];if(typeof old!=='function'||old._relicCompanionWrapper)return;native[name]=old;var next=make(old);next._relicCompanionWrapper=true;W[name]=next;}

  function summonSkeleton(owner,opt){
    opt=opt||{};if(!enabled()||!owner||typeof W.necroBookPassiveEnabled!=='function'||!W.necroBookPassiveEnabled(owner))return 0;
    var ac=active(),corpse=ac&&ac.target;
    if(corpse&&corpse.race==='建築')return 0;
    // One kill creates one group; two holders cannot bypass the global skeleton cap.
    if(corpse&&necroKills.has(corpse))return 0;
    var holders=characters().filter(function(a){return W.necroBookPassiveEnabled(a);}),best=null;
    holders.forEach(function(a){var s=source(a,196);if(s&&(!best||s.stage>best.source.stage))best={owner:a,source:s};});
    if(!best)return 0;
    var cfg=best.source.def.relicNecro||{cap:6,count:1,hpMult:1,damageMult:1},cap=Math.min(20,Math.max(6,num(cfg.cap||opt.cap))),count=Math.max(1,num(cfg.count||opt.count));
    var list=W.necroSkeletonList(),added=0;
    if(corpse)necroKills.set(corpse,true);
    for(var i=0;i<count&&necroSkeletons().length<cap;i++){
      var legal=holders.filter(function(a){return W._necroTierForOwner(a)&&W._necroOwnerKey(a);});if(!legal.length)break;
      legal.sort(function(a,b){return necroSkeletons().filter(function(x){return ownerOf(x)===a;}).length-necroSkeletons().filter(function(x){return ownerOf(x)===b;}).length;});
      var own=legal[0],s=source(own,196),sc=s.def.relicNecro||{hpMult:1,damageMult:1},tier=W._necroTierForOwner(own),baseHp=tier.hp*(sc.hpMult||1);
      var ent={uid:typeof W.uid==='function'?W.uid():'relic-skeleton-'+now()+'-'+i,skId:'sk_zombie',form:'骷髏',formGfx:'骷髏召喚物',lv:tier.lv,hp:baseHp,mhp:baseHp,_atkCd:5,_necroSkeleton:true,_noHeal:true,_necroOwnerKey:W._necroOwnerKey(own)};
      stamp(ent,'_relicOwner',own);stamp(ent,'_relicNecroSource',s.key);stamp(ent,'_relicNecroDamage',sc.damageMult||1);syncSummonHp(ent,own,true);list.push(ent);added++;
    }
    if(added&&typeof W.renderSummonPanel==='function')W.renderSummonPanel(true);return added;
  }
  function summonKing(element,count,opt){
    opt=opt||{};var ac=active(),owner=opt.owner||ac&&ac.actor||playerNow();
    if(!enabled()||!live(owner)||typeof W._spiritSpec!=='function'||!['fire','water','wind','earth'].includes(element))return [];
    var key=opt.source||ac&&ac.sourceId,src=R.sources(owner).find(function(s){return s.key===key&&s.def.relicExtraKings;});if(!src)return [];
    var list=extraKings.get(owner)||[],existing=list.filter(function(e){return e._relicKingSource===key&&live(e);});
    count=Math.min(2,Math.max(0,Math.floor(count||1)));
    existing.slice(count).forEach(function(e){list=list.filter(function(x){return x!==e;});});
    for(var i=existing.length;i<count;i++){
      var spec=W._spiritSpec('sk_elf_summon2',element,true),zh={fire:'火',water:'水',wind:'風',earth:'地'}[element];
      var e={uid:typeof W.uid==='function'?W.uid():'relic-king-'+element+'-'+now()+'-'+i,skId:'sk_elf_summon2',ele:element,_king:true,lv:spec.lv,form:zh+'之精靈王',formGfx:'強力'+zh+'屬性精靈',hp:spec.hp,mhp:spec.hp,_atkCd:5};
      stamp(e,'_relicOwner',owner);stamp(e,'_relicKingSource',key);stamp(e,'_relicExtraKing',true);syncSummonHp(e,owner,true);list.push(e);
    }
    extraKings.set(owner,list);return list.filter(function(e){return e._relicKingSource===key;});
  }
  function commandKings(element,target,seconds,opt){var ac=active(),owner=opt&&opt.owner||ac&&ac.actor||playerNow(),src=opt&&opt.source;var count=0;(extraKings.get(owner)||[]).forEach(function(e){if(e.ele===element&&(!src||e._relicKingSource===src)){stamp(e,'_relicCommand',{target:target,until:now()+seconds});count++;}});return count;}
  function companionAttack(owner,e,target,opt){
    opt=opt||{};if(!enabled()||!live(owner)||!live(e)||!target||hp(target)<=0)return 0;
    var count=Math.max(1,Math.min(5,Math.floor(opt.count||1))),done=0;
    for(var i=0;i<count&&live(e)&&hp(target)>0;i++){
      var c={owner:owner,companion:e,origin:'relic',mult:opt.mult||1,free:!!opt.free,skillId:opt.skill?'pet-skill':null,hitSeen:false};
      withContext(c,function(){
        var run=function(){if(kindOf(e)==='pet'){var d=W.petDerive(e);if(opt.skill){if(W.petCastSkill(e,d,target))done++;}else{W.petAttackOnce(e,d,target);done++;}}
          else if(kindOf(e)==='spirit'){W.spiritAttackOnce(e,target,owner);done++;}
          else {var d=W._sumDeriveAny(e,owner);W.summonV2AttackOnce(e,d,target,owner);done++;}};
        if(typeof W.threatWrap==='function')W.threatWrap(e,run);else run();
      });
    }return done;
  }
  function petSkillCost(e,amount){
    if(!enabled())return Math.max(0,num(amount));var current=context();if(current&&current.companion===e&&current.free)return 0;
    var c={actor:playerNow(),companion:e,mpCost:num(amount),main:false},trainer=teamSource(188);
    if(trainer)R.dispatch('beforePetSkillCost',Object.assign(c,{actor:trainer.owner}),trainer.source);
    return Math.max(0,Math.ceil(c.mpCost));
  }
  function nextPetSkillWait(e,base){var m=e&&e._relicNextSkillWait||1;if(e)delete e._relicNextSkillWait;return Math.max(0,base*m);}
  function downedCompanions(owner){var p=playerNow();if(!p||owner&&owner!==p)return [];return GiranPartyView.combatAllies(p).concat(pets(p,true)).filter(function(e){return e&&e._downed;});}
  function hasReviveScroll(){var p=playerNow();return !!(p&&(p.inv||[]).some(function(x){return x.id==='scroll_revive'&&num(x.cnt)>0;}));}
  function revive(e,opt){
    opt=opt||{};if(!e||!e._downed)return false;var p=playerNow();if(!p)return false;
    var DC=W.__afkDreamCost;if(DC&&DC.onCd&&DC.onCd())return false;
    if(e._afkCharmDoom&&typeof mapState!=='undefined'&&!/^town_/.test(mapState.current||''))return false;
    if(opt.consumeScroll&&!opt.free){var scroll=(p.inv||[]).find(function(x){return x.id==='scroll_revive'&&num(x.cnt)>0;});if(!scroll)return false;scroll.cnt--;if(scroll.cnt<=0)p.inv=p.inv.filter(function(x){return x!==scroll;});}
    var isPet=kindOf(e)==='pet';e._downed=false;e._reviveCd=0;e._animAct=null;
    if(isPet){e._statuses=typeof W.newMobStatus==='function'?W.newMobStatus():{};e.hp=Math.max(1,Math.floor(reviveMaxHp(e)*(opt.hpPct||.5)));e.mp=num(e.mmp)+(W.petDerive(e).mmpBonus||0);W.petDevotionGrant(e);e.hp=Math.max(1,Math.floor(reviveMaxHp(e)*(opt.hpPct||.5)));if(typeof W.petMarkDirty==='function')W.petMarkDirty();}
    else {e.statuses={};e.curHp=Math.max(1,Math.floor(maxHp(e)*(opt.hpPct||.5)));e.mp=num(e.mmp);}
    if(opt.invulnerable)R.api.buff(e,(opt.source||'relic')+':reviveGuard',{invulnerable:true},opt.invulnerable);
    if(typeof W.renderSquadPanel==='function')W.renderSquadPanel();return true;
  }
  function incoming(e,amount,enemy,opt){
    if(enemy?._twisted)amount=W.TwistedSpace.monsterDamage(enemy,amount);
    if(!enabled())return amount;opt=opt||{};
    if(opt.kind==='magic'&&!opt.skill?.fixedDmg&&['fire','water','wind','earth'].includes(opt.element)){
      const resist=W.LineageClassCombat?.value(e,'resist')||0;
      if(resist)amount*=Math.max(0,1-effResistPct(resist)/100);
    }
    var value=R.incoming(e,amount,enemy,opt);
    var B=W.AFK_RELIC_WEAPON_BRIDGE;if(B&&B.companionIncoming)value=B.companionIncoming(e,value,enemy,opt.kind);
    return value;
  }
  function afterIncoming(e,amount,enemy){
    if(!enabled())return;var result=R.afterIncoming(e,amount,enemy),owner=ownerOf(e);
    dispatchCompanion('petHurt',owner,e,Object.assign({},result,{actor:owner,companion:e,recipient:e,attacker:enemy,target:enemy,actualDamage:Math.min(result.hpBefore||amount,amount)}));
  }
  function petSlots(base){if(!enabled())return base;var c=R.dispatch('petSlots',{actor:playerNow(),value:base,main:false});return Math.max(base,Math.floor(c.value));}
  function trackingChance(base){if(!enabled())return base;return Math.max(0,Math.min(1,R.dispatch('trackingChance',{actor:playerNow(),value:base,main:false}).value));}
  function isTracked(owner,target){return !!(owner&&target&&owner.tracking&&owner.tracking.until>Date.now()&&typeof mapState!=='undefined'&&owner.tracking.map===mapState.current&&(target.id===owner.tracking.mob||target._id===owner.tracking.mob||target.mobId===owner.tracking.mob));}
  function trackingHit(owner,target,value){return enabled()?R.dispatch('trackingHit',{actor:owner,target:target,trackedTarget:isTracked(owner,target),value:value,main:false}).value:value;}
  function regenAmount(owner,value,kind){return enabled()?R.dispatch('regen',{actor:owner,value:value,regenKind:kind,blockedByWeight:!!(owner.d&&owner.d.loadTier>0),main:false}).value:value;}
  function knockback(owner,value){return enabled()?R.dispatch('knockback',{actor:owner,value:value,main:false}).value:value;}
  function realEquipment(owner){var G=W.AFK_RELIC_GM;return G&&G.realEquipment?G.realEquipment(owner):owner&&owner.eq||{};}
  function weightSlots(){return typeof WEIGHT_COUNT_SLOTS!=='undefined'?WEIGHT_COUNT_SLOTS:['wpn','offwpn','shield','helm','armor','shin','tshirt','cloak','gloves','boots','amulet','ear1','ear2','ring1','ring2','ring3','ring4','belt','eye','pet','doll'];}
  function itemWeight(def){
    if(!def||def.relicProjected)return 0;if(def.weight!=null)return Math.max(0,num(def.weight));
    var base=def.relicBase&&typeof DB!=='undefined'?DB.items[def.relicBase]:null,n=base&&base.n||def.n;
    return typeof ITEM_WEIGHTS!=='undefined'?Math.max(0,num(ITEM_WEIGHTS[n])):0;
  }
  function equipmentWeight(owner){var eq=realEquipment(owner);return weightSlots().reduce(function(sum,k){var e=eq[k];return sum+(e&&!e._relicVirtual?itemWeight(DB.items[e.id]):0);},0);}
  function equipmentCapacity(owner,fallback){
    if(!enabled())return fallback;var eq=realEquipment(owner),sources=R.sources(owner),seen={},cap=0;
    weightSlots().forEach(function(k){var e=eq[k],d=e&&DB.items[e.id];if(!d||e._relicVirtual)return;var key=d.relicBase||e.id,s=sources.find(function(x){return x.key===key;});
      if(!s)cap+=num(d.weightCap);else if(!seen[key]){cap+=num(s.def.weightCap);seen[key]=true;}
      if(d.slot==='belt')cap+=Math.min(num(e.en),5)*20;
    });
    sources.forEach(function(s){if(!seen[s.key])cap+=num(s.def.weightCap);});return cap;
  }
  function weightInfo(owner,d){d=d||owner.d||{};return {equippedWeight:equipmentWeight(owner),weightCapacity:num(d.weightCapacity)};}
  function threat(owner,mult){if(!owner||typeof W.threatKey!=='function')return;var k=W.threatKey(owner);R.api.targets().forEach(function(m){if(typeof W._threatDecayMob==='function')W._threatDecayMob(m);if(m._threat&&m._threat[k]!=null)m._threat[k]*=Math.max(0,mult);});}
  function healSpellAmount(target,skillId,caster){
    var sk=typeof DB!=='undefined'&&DB.skills[skillId];if(!sk||typeof W.rollHealingSpell!=='function')return 0;
    // Runtime applies healing reduction once; avoid including foul water in the roll too.
    var proxy=Object.create(target||{});proxy.statuses=Object.assign({},target&&target.statuses,{foulWater:0});proxy._statuses=Object.assign({},target&&target._statuses,{foulWater:0});
    return W.rollHealingSpell(sk,caster&&caster.d,caster,proxy);
  }
  function extraTick(){
    if(!enabled())return;var p=playerNow();if(!p)return;
    characters(true).forEach(function(owner){
      var list=extraKings.get(owner)||[];
      if(!live(owner)||typeof W._petInWild==='function'&&!W._petInWild()){if(list.length)extraKings.set(owner,[]);return;}
      list=list.filter(function(e){return live(e)&&R.sources(owner).some(function(s){return s.key===e._relicKingSource&&s.def.relicExtraKings;});});extraKings.set(owner,list);
      list.forEach(function(e){syncSummonHp(e,owner,false);e._atkCd=num(e._atkCd)-1;if(e._atkCd>0)return;var d=W._sumDeriveAny(e,owner);e._atkCd=d.aspd;var t=W._petPickTarget(e);if(t)companionAttack(owner,e,t,{count:1,mult:1,free:true});});
    });
  }

  wrap('necroBookEquipped',function(old){return function(owner){return enabled()?!!source(owner,196):old.apply(this,arguments);};});
  wrap('necroBookOnKill',function(old){return function(mob){
    if(!enabled())return old.apply(this,arguments);if(!mob||mob.race==='建築')return;
    var holders=characters().filter(function(a){return !!source(a,196);}),enhanced=holders.some(function(a){return source(a,196).stage>0;});
    if(enhanced)return;var before=necroSkeletons();if(holders.length)summonSkeleton(holders[0],{count:1,cap:6});
    holders.forEach(function(owner){var s=source(owner,196);if(R.api.cooldown(owner,s.key,'heal',10)){beneficiaries().forEach(function(e){R.api.heal(e,maxHp(e)*.01,{owner:owner,source:s.key,prepaid:true,cd:10});});if(before.length>=6){var weakest=before.slice().sort(function(a,b){return hp(a)-hp(b);})[0];if(weakest)R.api.heal(weakest,maxHp(weakest),{owner:owner,source:s.key,prepaid:true,cd:10});}}});
  };});
  wrap('_necroSkeletonDerive',function(old){return function(e,owner){var d=old.apply(this,arguments);if(enabled()&&e._relicNecroDamage)d.dmgMult*=e._relicNecroDamage;return d;};});
  wrap('hasSummonCtrlRing',function(old){return function(owner){owner=owner||playerNow();return old.apply(this,arguments)||(enabled()&&!!source(owner,189));};});
  // Native ID equality misses enhanced and inherited transformation leaves.
  // Resolve equipped provenance only; carrying a leaf is still insufficient.
  wrap('hasPolyRing',function(old){return function(){return old.apply(this,arguments)||(enabled()&&!!source(playerNow(),212));};});
  wrap('_sumCountFor',function(old){return function(name,owner){owner=owner||playerNow();if(!enabled())return old.apply(this,arguments);var e=W._sumTierOf(name);if(!e)return 0;var original=old.apply(this,arguments),src=source(owner,189);if(!src)return original;var cap=W.hasSummonCtrlRing(owner)?e.tier.ringCap:e.tier.cap,c=R.dispatch('summonLimit',{actor:owner,value:cap,main:false},src);if(e.tier.fixedCount)return Math.max(1,Math.floor(c.value));return Math.max(0,Math.min(Math.floor(c.value),Math.floor((num(owner.d&&owner.d.cha)+6)/e.tier.div)));};});
  wrap('_sumDeriveAny',function(old){return function(e,owner){owner=owner||ownerOf(e);if(enabled())syncSummonHp(e,owner,false);var d=old.call(this,e,owner);if(enabled()){var c=companionStats(owner,e,{});d=Object.assign({},d);if(c.attackSpeedPct)d.aspd/=1+c.attackSpeedPct/100;}return d;};});
  wrap('petDerive',function(old){return function(e){var d=old.apply(this,arguments);if(!enabled()||!d)return d;var c=companionStats(playerNow(),e,d);d._relicCritChance=c.stats.critChance||0;if(c.attackSpeedPct)d.atkItv/=1+c.attackSpeedPct/100;return d;};});
  wrap('petMhpEff',function(old){return function(e){return enabled()?maxHp(e):old.apply(this,arguments);};});
  wrap('petAttackOnce',function(old){return function(e,d,target,forceCrit,addDmg,skName){if(!enabled())return old.apply(this,arguments);var self=this,args=Array.prototype.slice.call(arguments),cur=context();if(!forceCrit&&d&&Math.random()<(d._relicCritChance||0))args[3]=true;var c=cur&&cur.companion===e?cur:{owner:playerNow(),companion:e,origin:'normal',mult:1,skillId:skName||null,hitSeen:false};return withContext(c,function(){return old.apply(self,args);});};});
  wrap('petCastSkill',function(old){return function(e,d,target){if(!enabled())return old.apply(this,arguments);var self=this,args=arguments,cur=context(),c=cur&&cur.companion===e?cur:{owner:playerNow(),companion:e,origin:'normal',mult:1,skillId:'pet-skill',hitSeen:false};return withContext(c,function(){return old.apply(self,args);});};});
  ['summonV2AttackOnce','spiritAttackOnce'].forEach(function(name){wrap(name,function(old){return function(e){if(!enabled())return old.apply(this,arguments);var self=this,args=arguments,owner=(name==='spiritAttackOnce'?args[2]:args[3])||ownerOf(e),cur=context(),c=cur&&cur.companion===e?cur:{owner:owner,companion:e,origin:'normal',mult:1,skillId:null,hitSeen:false};return withContext(c,function(){return old.apply(self,args);});};});});
  wrap('summonV2CastFor',function(old){return function(){var before=(playerNow().summonsV2||[]).slice(),result=old.apply(this,arguments);if(enabled()&&result)(playerNow().summonsV2||[]).forEach(function(e){if(before.indexOf(e)<0)syncSummonHp(e,playerNow(),true);});return result;};});
  wrap('buildSummon',function(old){return function(sk,def,duration,owner){var e=old.apply(this,arguments);if(enabled())syncSummonHp(e,owner||playerNow(),true);return e;};});
  wrap('summonV2List',function(old){return function(){var list=old.apply(this,arguments);return enabled()?list.concat(extraKings.get(playerNow())||[]):list;};});
  wrap('summonRenderList',function(old){return function(){var list=old.apply(this,arguments);return enabled()?uniq(list.concat(characters().flatMap(function(a){return extraKings.get(a)||[];}))):list;};});
  wrap('_petPickTarget',function(old){return function(e){var c=e&&e._relicCommand;return enabled()&&c&&c.until>now()&&live(c.target)?c.target:old.apply(this,arguments);};});
  wrap('summonV2Tick',function(old){return function(){var result=old.apply(this,arguments);extraTick();return result;};});
  wrap('petDevotionGrant',function(old){return function(e){var before=maxHp(e),ratio=hp(e)/before,result=old.apply(this,arguments);if(enabled()){var owner=playerNow(),s=source(owner,245);if(s){e._reviveGuardUntil=Math.max(e._reviveGuardUntil||0,Math.round(now()*10)+80);dispatchCompanion('petRevive',owner,e,{});e.hp=Math.min(maxHp(e),Math.max(hp(e),Math.floor(maxHp(e)*ratio)));}}return result;};});
  // 巨靈的承諾（232）：照說明「傭兵或寵物倒下時立即消耗卷軸復活」。
  // 付費救援走原作的耳環路徑（不等冷卻、每人各扣 1 張；席琳夢域鏡的卷軸倍率與死者之門冷卻照舊）；
  // +5／+10 只在原作復活之後補 HP、無敵；昇華另有每 10 秒一次的免費救援（先免費、其餘照付費立即救）。
  function djinnSource(){var p=playerNow();return enabled()&&p?source(p,232):null;}
  function djinnBonus(e,s){
    if(!e||e._downed||!s)return;var pct=s.stage>=2?1:s.stage>=1?.8:0;
    if(pct){var m=reviveMaxHp(e),want=Math.max(1,Math.floor(m*pct));if(e.curHp!=null&&kindOf(e)!=='pet')e.curHp=Math.max(num(e.curHp),want);else e.hp=Math.max(num(e.hp),want);}
    if(s.stage>=2)R.api.buff(e,s.key+':reviveGuard',{invulnerable:true},5);
    if(s.stage>=4)R.api.buff(e,s.key+':renewed',{directDamageMult:2},10);
  }
  function djinnFree(){
    var s=djinnSource();if(!s||s.stage<3)return;var p=playerNow(),DC=W.__afkDreamCost,mercCd=!!(DC&&DC.onCd&&DC.onCd());
    var wild=typeof W._petInWild!=='function'||W._petInWild();
    var fallen=downedCompanions(p).filter(function(e){var pet=kindOf(e)==='pet';return !mercCd&&!e._afkCharmDoom&&(pet?wild:!p.dead);});
    if(!fallen.length||!R.api.cooldown(p,s.key,'heal',10,true))return;
    (s.stage>=4?fallen:fallen.slice(0,1)).forEach(function(e){if(revive(e,{owner:p,source:s.key,hpPct:1,free:true})){djinnBonus(e,s);try{W.logSys('<span class="text-emerald-300 font-bold">【巨靈的承諾】免費救回 '+(e._allyName||e.form||'同伴')+'。</span>');}catch(_){}}});
  }
  wrap('playerHasAutoReviveEarring',function(old){return function(){return enabled()&&source(playerNow(),232)?true:old.apply(this,arguments);};});
  wrap('tryAutoReviveMercScroll',function(old){return function(ally){var was=!!(ally&&ally._downed),r=old.apply(this,arguments);if(was&&ally&&!ally._downed)djinnBonus(ally,djinnSource());return r;};});
  wrap('_petReviveDone',function(old){return function(e,via){var r=old.apply(this,arguments);if(/自動/.test(String(via||'')))djinnBonus(e,djinnSource());return r;};});
  wrap('alliesTick',function(old){return function(){try{djinnFree();}catch(e){}return old.apply(this,arguments);};});
  wrap('petsTick',function(old){return function(){try{djinnFree();}catch(e){}return old.apply(this,arguments);};});
  wrap('hasLoadFreeRegen',function(old){return function(){var s=source(playerNow(),239);return old.apply(this,arguments)||(enabled()&&s&&s.stage>=3);};});
  wrap('computeThreatMult',function(old){return function(owner){var value=old.apply(this,arguments);return enabled()&&owner&&owner.eq?R.dispatch('threat',{actor:owner,value:value,main:false}).value:value;};});

  Object.assign(R.api,{team:team,pets:pets,summons:summons,mhp:maxHp,necroSkeletons:necroSkeletons,healBeneficiaries:beneficiaries,
    summonSkeleton:summonSkeleton,summonKing:summonKing,commandKings:commandKings,companionAttack:companionAttack,
    downedCompanions:downedCompanions,hasReviveScroll:hasReviveScroll,revive:revive,threat:threat,healSpellAmount:healSpellAmount,
    healSpell:function(target,skillId,opt){opt=opt||{};var ac=active(),owner=opt.owner||ac&&ac.actor||playerNow();return R.api.heal(target,healSpellAmount(target,skillId,owner)*(opt.mult||1),opt);},
    reduceCompanionSkillCooldown:function(e,mult){if(e._castCd>0)e._castCd*=mult;else stamp(e,'_relicNextSkillWait',mult);},
    payHp:function(e,amount){var key=e.curHp!=null?'curHp':'hp',paid=Math.min(Math.max(0,hp(e)-1),Math.max(0,amount));e[key]-=paid;return paid;}
  });
  W.AFK_RELIC_COMPANIONS={context:context,companionContext:companionContext,companionStats:companionStats,damageMult:damageMult,maxHp:maxHp,ownerOf:ownerOf,kindOf:kindOf,
    petSkillCost:petSkillCost,nextPetSkillWait:nextPetSkillWait,incoming:incoming,afterIncoming:afterIncoming,petSlots:petSlots,trackingChance:trackingChance,trackingHit:trackingHit,isTracked:isTracked,
    regenAmount:regenAmount,knockback:knockback,weightInfo:weightInfo,itemWeight:itemWeight,equipmentCapacity:equipmentCapacity,tick:extraTick,summonSkeleton:summonSkeleton,summonKing:summonKing,commandKings:commandKings,
    companionAttack:companionAttack,revive:revive,extraKings:function(owner){return (extraKings.get(owner||playerNow())||[]).slice();}};
})(window);

}catch(e){try{console.error("[pack] afk-relic-companions.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-relic-defense-bridge.js */
/* Native status and legacy armor-healing adapters.
 * beforeStatus is a pure query. A resolved attempt is reported once, after the
 * native status assignment or confirmed resistance; damage is never restored.
 * Runtime state and pending attempts are transient, outside character saves.
 */
(function(W){
  'use strict';
  var R=W.AFK_RELIC_RUNTIME;if(!R)return;
  var pending=new WeakMap(),originals={},seq=0,counterContext=null;
  var enabled=function(){return R.enabled?R.enabled():!W.AFK_TOGGLES||W.AFK_TOGGLES.enabled('relicfx');};
  var playerNow=function(){return typeof player!=='undefined'?player:null;};
  var now=function(){return R.api.now?R.api.now():typeof state!=='undefined'?Number(state.ticks||0)/10:0;};
  var num=function(n){return Number.isFinite(Number(n))?Number(n):0;};
  var canonical=function(k){return {slowAtk:'slow',slowatk:'slow',bind:'root',potionfrost:'potionFrost',foulwater:'foulWater'}[k]||k;};
  var nativeKey=function(k){return {slow:'slowAtk',root:'bind'}[k]||k;};
  var IMM={freeze:'immFreeze',stun:'immStun',stone:'immStone',paralyze:'immParalyze',sleep:'immSleep',slow:'immSlow',root:'immBind',poison:'immPoison',burn:'immBurn',blind:'immBlind',silence:'immSilence',fear:'immFear'};
  var RES={freeze:'freezeResist',stun:'stunResist',paralyze:'paralyzeResist',sleep:'sleepResist',slow:'slowResist',poison:'poisonResist'};
  var STATUS_KEYS=['freeze','stun','stone','sleep','paralyze','poison','burn','scald','bleed','blind','weaken','disease','silence','magicseal','slow','slowAtk','bind','fear','potionFrost','foulWater','armorBreak','evilAura','cleave','broken'];
  function slots(){return typeof WEIGHT_COUNT_SLOTS!=='undefined'?WEIGHT_COUNT_SLOTS:['wpn','offwpn','shield','helm','armor','shin','tshirt','cloak','gloves','boots','amulet','ear1','ear2','ring1','ring2','ring3','ring4','belt','eye','pet','doll'];}
  function definitions(actor){
    var G=W.AFK_RELIC_GM,eq=G&&G.realEquipment?G.realEquipment(actor):actor&&actor.eq||{},src=R.sources(actor),keys={};
    src.forEach(function(s){keys[s.key]=true;});
    var out=slots().map(function(k){var e=eq[k],d=e&&DB.items[e.id];return d&&!keys[d.relicBase||e.id]?d:null;}).filter(Boolean);
    return out.concat(src.map(function(s){return s.def;}));
  }
  function inferredAttacker(attacker){var c=R.context&&R.context();return attacker||c&&c.attacker||null;}
  function teamStatus(actor,kind){
    var out={immune:false,resist:0},members=R.api.team?R.api.team():[actor];if(members.indexOf(actor)<0)return out;
    members.forEach(function(a){var c=R.state(a,'_derived').context;if(!c)return;if((c.teamImmunities||[]).indexOf(kind)>=0)out.immune=true;out.resist+=num(c.teamAbnormalResist);});
    return out;
  }
  function immunity(actor,kind,roll){
    var field=IMM[kind],resField=RES[kind],imm=!!(actor&&field&&actor[field]),pct=0,d=actor&&actor.d||{};
    definitions(actor).forEach(function(def){if(field&&def[field])imm=true;if(resField)pct+=num(def[resField]);pct+=num(def.abnormalResist);});
    if(field&&d[field])imm=true;
    if((kind==='poison'||kind==='paralyze')&&d.immPoison)imm=true;
    if(kind==='stun'&&(actor.skills||[]).indexOf('sk_royal_kingguard')>=0)pct+=20;
    var team=teamStatus(actor,kind);imm=imm||team.immune;pct+=team.resist;
    var derived=R.state(actor,'_derived').context;if(kind==='fear'&&derived&&derived.immuneFear)imm=true;
    var buffs=R.state(actor,'_buffs');Object.keys(buffs).forEach(function(k){var b=buffs[k],v=b.values&&b.values.immune;if(b.until>now()&&(v===kind||Array.isArray(v)&&v.indexOf(kind)>=0))imm=true;});
    return {immune:imm||!!(roll&&pct>0&&Math.random()*100<Math.min(100,pct)),nativeImmune:imm,resistPct:Math.min(100,pct)};
  }
  function prepare(actor,kind,duration,attacker,opt){
    opt=opt||{};kind=canonical(kind);var check=enabled()?immunity(actor,kind,!!opt.roll):{immune:false};
    var c={actor:actor,recipient:actor,target:inferredAttacker(attacker),attacker:inferredAttacker(attacker),statusKind:kind,duration:Math.max(0,num(duration)),
      immune:!!(opt.immune||check.immune),blocked:false,applied:false,main:false,direct:false,statusAttemptId:++seq,native:true};
    if(enabled())R.dispatch('beforeStatus',c);c.blocked=!!c.immune;return c;
  }
  function report(c){
    if(!c||c._statusReported||!enabled())return c;c._statusReported=true;c.resolved=true;c.blocked=!!c.immune;
    R.dispatch('onStatusAttempt',c);return c;
  }
  function resisted(actor,kind,attacker){
    if(!actor)return false;var k=canonical(kind),c=prepare(actor,k,0,attacker,{roll:true});
    var all=pending.get(actor)||{};pending.set(actor,all);all[k]={context:c,at:now()};
    if(c.immune){delete all[k];report(c);}return !!c.immune;
  }
  function knownImmune(actor,kind,flag,attacker){
    if(!flag)return false;if(!enabled())return true;
    var c=prepare(actor,kind,0,attacker,{immune:true});report(c);return true;
  }
  function ended(actor,key,reason){
    if(!enabled()||!actor||STATUS_KEYS.indexOf(key)<0)return;
    R.dispatch('onStatusEnd',{actor:actor,recipient:actor,statusKind:canonical(key),removed:reason!=='natural',natural:reason==='natural',reason:reason||'cleanse',main:false,direct:false});
  }
  function setStatus(actor,key,ticks,attacker){
    if(!actor)return 0;var st=actor.statuses||actor._statuses||actor.st||(actor.statuses={}),old=num(st[key]);ticks=Math.max(0,num(ticks));
    if(!enabled()){st[key]=ticks;return ticks;}
    if(ticks<=0){st[key]=0;if(old>0)ended(actor,key,'cleanse');return 0;}
    var k=canonical(key),all=pending.get(actor),saved=all&&all[k],c;
    if(saved&&saved.at===now()&&(!attacker||!saved.context.attacker||saved.context.attacker===attacker)){
      c=saved.context;delete all[k];c.duration=ticks/10;c.attacker=inferredAttacker(attacker)||c.attacker;c.target=c.attacker;
      R.dispatch('beforeStatus',c);c.blocked=!!c.immune;
    }else c=prepare(actor,k,ticks/10,attacker,{roll:false});
    if(c.immune){report(c);return old;}
    st[key]=Math.max(1,Math.round(c.duration*10));c.applied=true;c.duration=st[key]/10;report(c);
    return st[key];
  }
  function shortenStatus(actor,key,ticks){var st=actor&&(actor.statuses||actor._statuses||actor.st);if(!st)return 0;var old=num(st[key]);st[key]=Math.max(0,num(ticks));if(old>0&&st[key]===0)ended(actor,key,'hit');return st[key];}
  function legacyStatusHeal(actor,before){
    if(!before||!actor||actor.dead||actor._downed||R.api.hp(actor)<=0)return;
    var st=actor.statuses||actor._statuses||{};if(!STATUS_KEYS.some(function(k){return st[k]>0&&!before[k];}))return;
    R.sources(actor).filter(function(s){return s.def.statusHealHp;}).forEach(function(s){var actual=R.procHeal(actor,num(s.def.statusHealHp),s.key);if(actual>0&&typeof W.logCombat==='function')W.logCombat('【'+s.def.n+'】異常狀態激發生機，恢復 '+actual+' 點 HP。','heal',actor===playerNow()?undefined:'mercenary');});
  }
  function legacyDamageHeal(actor,old,args,receiver){
    if(!enabled())return old.apply(receiver,args);
    if(!actor||actor.dead||actor._downed||R.api.hp(actor)<=0)return;
    var d=actor.d||{};if(!d.onDmgHeal)return old.apply(receiver,args);var s=R.sources(actor).find(function(x){return x.def.onDmgHeal===d.onDmgHeal;});if(!s)return old.apply(receiver,args);
    var skill=s.def.onDmgHeal,amount=R.api.healSpellAmount?R.api.healSpellAmount(actor,skill,actor):0;
    var actual=R.api.heal(actor,amount,{owner:actor,source:s.key,cd:Math.max(10,num(s.def.onDmgHealCd))});
    if(actual>0){actor._shellHealCd=Math.round((now()+Math.max(10,num(s.def.onDmgHealCd)))*10);if(typeof W.logCombat==='function')W.logCombat('【'+s.def.n+'】受擊自癒，恢復 '+actual+' 點 HP。','heal',actor===playerNow()?undefined:'mercenary');if(typeof W.updateUI==='function')W.updateUI();}
    return actual;
  }
  // This idle game has no manual position controls. Its actual walking time
  // is the speed-scaled encounter queue after the field has been cleared.
  // Refilling a vacant slot while enemies remain, and fixed boss respawns,
  // are not movement. Every living party member follows the same encounter.
  function syncMovement(){
    if(!enabled()||typeof state==='undefined'||typeof mapState==='undefined')return;
    var map=mapState.current,p=playerNow(),time=now(),rows=mapState.mobs||[];
    var fixed=typeof PURE_BOSS_MAPS!=='undefined'&&PURE_BOSS_MAPS.indexOf(map)>=0||typeof KING_ROOMS!=='undefined'&&!!KING_ROOMS[map]||map==='antharas_lair';
    var alive=rows.some(function(m){return m&&!m._dead&&R.api.hp(m)>0;});
    var queued=(mapState.spawnAt||[]).some(function(t){return t!=null&&Number.isFinite(Number(t))&&Number(t)>=Number(state.ticks);});
    var walking=!!(state.running&&p&&!p.dead&&!/^town_/.test(map||'')&&!fixed&&!alive&&queued);
    (R.api.team?R.api.team():[p]).filter(Boolean).forEach(function(actor){
      var m=R.state(actor,'_movement');
      if(m.map!==map){m.map=map;m.last=time;m.moving=false;m.movingSince=null;m.movingFor=0;}
      var buffs=R.state(actor,'_buffs'),blocked=Object.keys(buffs).some(function(k){return buffs[k].until>time&&(buffs[k].values.immobilized||buffs[k].values.cannotAct);});
      var moving=walking&&!blocked&&!actor.dead&&!actor._downed&&R.api.hp(actor)>0,started=moving&&!m.moving;
      if(started){m.movingSince=time;m.last=time;}
      else if(!moving&&m.moving){m.last=time;m.movingSince=null;}
      m.moving=moving;m.movingFor=moving?Math.max(0,time-m.movingSince):0;
      if(moving)m.last=time;
      if(started)R.dispatch('move',{actor:actor,main:false,direct:false,reason:'encounter-travel'});
    });
  }
  function wrap(name,make){var old=W[name];if(typeof old!=='function'||old._relicDefenseBridge)return;originals[name]=old;var next=make(old);next._relicDefenseBridge=true;W[name]=next;}
  // A monster's counter barrier reuses the normal physical attack functions.
  // Their anchored incoming hooks already protect HP; preserve that path while
  // identifying the return attack so it cannot count as another main attack.
  wrap('trollCounterBarrierOnDamage',function(old){return function(mob,damage,ally){
    if(!enabled())return old.apply(this,arguments);
    var previous=counterContext;counterContext={actor:ally||playerNow(),attacker:mob};
    try{return old.apply(this,arguments);}finally{counterContext=previous;}
  };});
  var incoming=R.incoming;
  R.incoming=function(actor,amount,attacker,options){
    if(counterContext&&counterContext.actor===actor&&counterContext.attacker===attacker)
      options=Object.assign({},options||{},{origin:'reflection',main:false});
    return incoming.call(this,actor,amount,attacker,options);
  };
  // Weapon bridge owns weapon procs. Armor/accessory free spells need the same
  // native ally settlement seam, including their spell multiplier and source.
  // Ordinary ally spells and weapon relics continue through their own path.
  var B=W.AFK_RELIC_WEAPON_BRIDGE,allySpellHit=B&&B.allySpellHit;
  if(allySpellHit)B.allySpellHit=function(actor,target,amount,skill,def,extra){
    if(!enabled()||!def||def.relicCatalogId<132||def.relicCatalogId>250||!def.relicBase)return allySpellHit.apply(this,arguments);
    var act=R.action&&R.action(),mult=Number(W.__afkSpellMult)||1;
    amount=Math.max(0,Math.floor(amount*mult*(typeof W.royalAllyMult==='function'?W.royalAllyMult():1)));
    amount=R.spellDamage(actor,target,amount,skill,extra||{});
    R.api.damage(target,amount,{actor:actor,source:def.relicBase,ascended:def.relicAsc!=null,type:'magic',element:skill&&skill.ele||'none',origin:act&&act.reflection?'reflection':'proc',react:false,snapshot:true,reflect:!(act&&act.reflection),settle:false});
    R.flushSpellHits(act);
    if(R.api.hp(actor)>0&&!actor.dead&&!actor._downed&&R.api.hp(target)<=0&&!target._dead&&typeof W.killMob==='function'){var ix=mapState.mobs.indexOf(target);if(ix>=0)W.killMob(ix);}
    return true;
  };
  wrap('maybeSpawnMobs',function(old){return function(){if(enabled())syncMovement();try{return old.apply(this,arguments);}finally{if(enabled())syncMovement();}};});
  wrap('playerStatusResisted',function(old){return function(kind,attacker){return enabled()?resisted(playerNow(),kind,attacker):old.apply(this,arguments);};});
  wrap('allyStatusResisted',function(old){return function(actor,kind,attacker){return enabled()?resisted(actor,kind,attacker):old.apply(this,arguments);};});
  wrap('_statusInflictHeal',function(old){return function(before){return enabled()?legacyStatusHeal(playerNow(),before):old.apply(this,arguments);};});
  wrap('_allyStatusInflictHeal',function(old){return function(actor,before){return enabled()?legacyStatusHeal(actor,before):old.apply(this,arguments);};});
  wrap('_relicOnDamageHeal',function(old){return function(){return legacyDamageHeal(playerNow(),old,arguments,this);};});
  wrap('_allyRelicOnDamageHeal',function(old){return function(actor){return legacyDamageHeal(actor,old,arguments,this);};});
  W.AFK_RELIC_DEFENSE_BRIDGE={prepareStatus:prepare,reportStatus:report,resisted:resisted,knownImmune:knownImmune,setStatus:setStatus,shortenStatus:shortenStatus,statusEnded:ended,canonicalStatus:canonical,legacyStatusHeal:legacyStatusHeal,syncMovement:syncMovement};
})(window);

}catch(e){try{console.error("[pack] afk-relic-defense-bridge.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-relic-gm.js */
/* Fixed final-state GM fixtures. Source projection is synchronous and never saved. */
(function(){
  'use strict';
  var W=window,R=W.AFK_RELIC_RUNTIME;if(!R)return;
  var originals=new WeakMap(),CORE=['leather','bone','dk','silver','oasis','gnome','mage','kurt','steel','mr','guard','kinglord','demon','darkelf','orin','icequeen_charm','frost','bluepirate','emperor','priest'];
  var SHERINE=['紅獅','白鳥','鐵衛','麗人','疾風','月光','學徒','魔女','暗影','幻覺','龍血','狂怒'];
  function eqOf(p){var a=R.action();return originals.get(p)||a&&a.gm&&a.actor===p&&a.gmOriginalEquipment||p&&p.eq||{};}
  function armor(p){return R.enabled()&&Object.values(eqOf(p)).some(function(e){return e&&String(e.id)==='99998'&&!!W.LineageOwnerGuard?.allowed(p,e);});}
  function gm(p){return R.enabled()&&Object.values(eqOf(p)).some(function(e){return e&&['99999','99998'].indexOf(String(e.id))>=0&&!!W.LineageOwnerGuard?.allowed(p,e);});}
  function install(id,type,name,slot){
    var d={n:name,type:type,slot:slot,req:'all',gmOnly:true,noEnhance:true,noAscUp:true,noTrade:true,noSell:true,noUse:true,gachaWeight:0,p:0,weight:0,relicAsc:5,relicPlus:0,relicFixed:true,c:'text-fuchsia-200',img:type==='wpn'?'assets/icons/weapons/真．冥皇執行劍.png':'assets/icons/armors/真．冥皇鎧甲.png',d:'【GM 專屬・昇華支配＋5】\n'+(type==='wpn'?'萬兵同鳴，萬象歸一。':'千重甲冑，眾神之契。')+'\n同時具備全部 250 件遺物的終階效果；原有觸發條件與各自冷卻照常生效。'+(type==='arm'?'另啟用全部 57 組套裝效果。':'')+'\n同源效果只生效一次。狀態固定，不可強化、合成或進化。'};
    if(type==='wpn'){d.dmgS=1;d.dmgL=1;d.oneHand=true;}
    Object.defineProperty(DB.items,String(id),{value:d,writable:true,configurable:true,enumerable:false});
  }
  install(99999,'wpn','萬象支配者・GM 武器','wpn');install(99998,'arm','萬象支配者・GM 神甲','armor');
  function setCount(p,out){if(!armor(p))return out;CORE.forEach(function(k){out[k]=Math.max(out[k]||0,99);});return out;}
  W.__afkGmSetCount=setCount;
  var oldSet=W.__afkSetBoost;W.__afkSetBoost=function(p,c){if(oldSet)oldSet.apply(this,arguments);setCount(p,c);};
  function pluginSets(p,c,seen){if(!armor(p))return;var I=W.__afkSets&&W.__afkSets.items||{};Object.keys(I).forEach(function(k){seen[k]=1;if(I[k].set)c[I[k].set]=99;});}
  function sherine(p,c){if(armor(p))SHERINE.forEach(function(k){c[k]=5;});}
  function hasMember(p,id){return armor(p)&&/^acc_(purify_earring|curse_(red|blue|green))$/.test(id)||Object.values(eqOf(p)).some(function(e){return e&&e.id===id;});}
  function mergeForms(p){
    if(!armor(p))return;
    var forms=[];if(typeof SET_POLY_FORMS!=='undefined')['dk','kurt','demon','darkelf'].forEach(function(k){if(SET_POLY_FORMS[k])forms.push(SET_POLY_FORMS[k]);});
    if(typeof findPolyForm==='function'&&typeof makePolyState==='function')['反王肯恩','賽尼斯'].forEach(function(n){var f=findPolyForm(n);if(f)forms.push(makePolyState(f.form,f.color));});
    if(!forms.length)return;
    var f=Object.assign({},forms[0]),stats=['md','mh','rd','rh','ed','eh','mgd','sp','mpr','ac','er','mr'];stats.forEach(function(k){f[k]=forms.reduce(function(s,x){return s+(Number(x[k])||0);},0);});
    ['atk','wlk','cast','stun'].forEach(function(k){var ns=forms.map(function(x){return Number(x[k]);}).filter(function(n){return n>0;});if(ns.length)f[k]=Math.min.apply(Math,ns);});
    f.n='萬象支配者';p._setPoly=f;
  }
  var re=W.recomputeStats;
  if(typeof re==='function')W.recomputeStats=function(){
    var p=player;if(!gm(p)||originals.has(p))return re.apply(this,arguments);
    var real=p.eq,projection={};Object.keys(real).forEach(function(k){var e=real[k],d=e&&DB.items[e.id];if(!d||!R.byKey[d.relicBase||e.id]||d.gmOnly)projection[k]=e;});
    R.sources(p).forEach(function(s){var id='gm_source_'+s.catalogId,d=Object.assign({},s.def);d.relicProjected=true;d.weight=0;delete d.set;Object.defineProperty(DB.items,id,{value:d,writable:true,configurable:true,enumerable:false});projection['_gm_'+s.catalogId]={id:id,en:0,_relicVirtual:true};});
    originals.set(p,real);p.eq=projection;
    try{return re.apply(this,arguments);}finally{p.eq=real;originals.delete(p);}
  };
  function packet(actor,target){
    var B=W.AFK_RELIC_WEAPON_BRIDGE;if(!B||!B.nativeSegment||!target)return false;
    var current=R.action();if(current&&current.gm)return false;
    var sources=R.sources(actor).slice(),a=R.nextAction(actor,'normal'),before=R.setAction(a),total=0,segments=0;
    a.gm=true;a.gmSources=sources;a.gmOriginalEquipment=Object.assign({},eqOf(actor));a.gmRoot=a;a.gmArmor=armor(actor);a.context={actor:actor,target:target,main:true,direct:true,origin:'normal'};
    try{sources.filter(function(s){return s.catalogId<=131;}).forEach(function(s){
      if(actor.dead||actor._downed||R.api.hp(actor)<=0)return;
      if(!target||target._dead||R.api.hp(target)<=0)target=R.api.targets()[0];if(!target)return;
      a.context={actor:actor,target:target,sourceId:s.key,item:s.def,source:s.def,asc:s.asc,stage:s.stage,channelKey:s.key,main:true,direct:true,origin:'normal'};a.source=s.key;
      total+=Number(B.nativeSegment(target,s.def,{id:s.key,en:0,_relicProjection:true},{actor:actor}))||0;segments++;
    });}finally{try{R.finishAction(a);}finally{R.setAction(before);if(a.gmRecalc)R.recalc(actor);}}
    return {segments:segments,damage:total};
  }
  function grant(){throw new Error('GM 裝備不開放發放，只保留帳號已綁定的原有裝備。');}
  W.AFK_RELIC_GM={active:gm,armorActive:armor,realEquipment:eqOf,setCount:setCount,pluginSets:pluginSets,sherine:sherine,hasMember:hasMember,mergeForms:mergeForms,packet:packet,grant:grant,setConfigurations:57};
  W.__afkGM=W.AFK_RELIC_GM;
})();

}catch(e){try{console.error("[pack] afk-relic-gm.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-gm-skills.js */
/* ============================================================================
 * afk-gm-skills.js — 一般模式：裝備 GM 專屬武器（萬象支配者・GM 武器，99999）就自動學會全部魔法與技能
 *
 * ‧只在一般（魔改）模式；經典模式沒有這個效果
 * ‧學會的魔法、技能直接寫進角色的技能清單，卸下武器也不會遺忘
 * ‧範圍：所有職業可學的魔法與技能（有職業學習條件的那些）；裝備附帶、遺物、怪物專用的技能不算
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, GM_WPN = '99999';
  var LEARN_KEYS = ['reqM', 'reqE', 'reqK', 'reqI', 'reqDk', 'reqD', 'reqW', 'reqRoy'];
  var learnable = null;
  var allSkills = function () {
    if (learnable) return learnable;
    learnable = Object.keys(DB.skills || {}).filter(function (id) { var sk = DB.skills[id]; return sk && LEARN_KEYS.some(function (k) { return sk[k] != null; }); });
    return learnable;
  };
  var check = function () {
    var p = (typeof player !== 'undefined') ? player : null;
    if (!p || !p.cls || p.classicMode) return;
    if (typeof _recomputingAlly !== 'undefined' && _recomputingAlly) return;
    p.skills = p.skills || [];
    // 已經學過的：就算是武器附帶、卸下後被收回的那幾招，也補回來（不遺忘）
    if (Array.isArray(p._afkGmLearned) && p._afkGmLearned.length) {
      var hv = {}; p.skills.forEach(function (s) { hv[s] = 1; });
      p._afkGmLearned.forEach(function (id) { if (!hv[id] && DB.skills[id]) p.skills.push(id); });
    }
    if (!p.eq || !p.eq.wpn || String(p.eq.wpn.id) !== GM_WPN) return;
    if (!Array.isArray(p._afkGmLearned) || p._afkGmLearned.length < allSkills().length) p._afkGmLearned = allSkills().slice();
    var have = {}; p.skills.forEach(function (s) { have[s] = 1; });
    var add = allSkills().filter(function (id) { return !have[id]; });
    if (!add.length) return;
    Array.prototype.push.apply(p.skills, add);
    try { if (typeof logSys === 'function') logSys('<span class="text-fuchsia-300 font-bold">萬象支配者的力量湧入腦海——你學會了 ' + add.length + ' 種魔法與技能（卸下武器也不會遺忘）。</span>'); } catch (e) {}
    try { if (typeof saveGame === 'function') setTimeout(function () { try { saveGame(); } catch (e) {} }, 0); } catch (e) {}
  };
  if (typeof W.recomputeStats === 'function') {
    var o = W.recomputeStats;
    W.recomputeStats = function () { var r = o.apply(this, arguments); try { check(); } catch (e) {} return r; };
  }
  W.AFK_GM_SKILLS = { check: check, list: allSkills };
  console.log('[AFK-gm-skills] 已啟用：裝備 GM 專屬武器自動學會全部魔法與技能');
})();

}catch(e){try{console.error("[pack] afk-gm-skills.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-relic-integration.js */
/* Complete relic lifecycle integration. Native attacks still own hit rolls,
 * HP mutation, death/loot and skill/potion cooldowns; the runtime supplies
 * source-scoped effects at the anchored pre/post-damage seams. */
(function () {
  'use strict';
  var W=window,R=W.AFK_RELIC_RUNTIME;
  if(!R||typeof DB==='undefined')return;
  var api=R.api,native={},procDepth=0;
  function enabled(){return R.enabled();}
  function weapon(a){return a&&a.eq&&a.eq.wpn&&DB.items[a.eq.wpn.id];}
  function live(a){return !!(a&&!a.dead&&!a._downed&&api.hp(a)>0);}
  function wrap(name,make){var old=W[name];if(typeof old!=='function'||old._fullRelicIntegration)return;native[name]=old;var next=make(old);next._fullRelicIntegration=true;W[name]=next;}
  function locked(a){var b=R.state(a,'_buffs'),now=api.now();return Object.keys(b).some(function(k){return b[k].until>now&&(b[k].values.cannotAct||b[k].values.immobilized);});}
  function settle(){if(typeof mapState==='undefined'||typeof W.killMob!=='function')return;mapState.mobs.slice().forEach(function(m){if(m&&!m._dead&&api.hp(m)<=0){var i=mapState.mobs.indexOf(m);if(i>=0)W.killMob(i);}});}
  function attackAction(a,fn,self,args){
    if(!enabled())return fn.apply(self,args);
    if(!live(a)||locked(a))return;
    var prev=R.action(),w=weapon(a),act=R.nextAction(a,'normal');
    act.weapon=w;act.source=w&&w.relicBase;act.context={actor:a,weapon:w,sourceId:act.source,main:true,direct:true,origin:'normal'};
    if(W.AFK_RELIC_GM&&W.AFK_RELIC_GM.active(a)&&!(prev&&prev.gm)){
      var t=typeof getTarget==='function'?getTarget():api.targets()[0];
      var packet=W.AFK_RELIC_GM.packet(a,t);settle();return packet;
    }
    R.setAction(act);
    try{return fn.apply(self,args);}finally{R.finishAction(act);settle();R.setAction(prev);}
  }
  wrap('playerAttack',function(old){return function(){return attackAction(player,old,this,arguments);};});
  wrap('allyAttackOnce',function(old){return function(a){return attackAction(a,old,this,arguments);};});
  wrap('castSkill',function(old){return function(id){
    if(!enabled())return old.apply(this,arguments);
    if(!live(player)||locked(player))return false;
    var prev=R.action(),act=R.nextAction(player,typeof _autoCastNow!=='undefined'&&_autoCastNow?'auto':'normal'),sk=DB.skills[id],a=player;
    act.weapon=weapon(a);act.calculatingSpell=true;act.context={actor:a,skillId:id,skill:sk,main:false,direct:true,origin:act.origin};
    R.setAction(act);var result=false;
    try {result=old.apply(this,arguments);return result;}
    finally {
      R.finishAction(act);
      if(result){var c=Object.assign({},act.costContext||act.context,{actor:a,skillId:id,skill:sk,success:true,paidMp:act.paidMp||0,damage:act.damage||0,snapshot:act.snapshot||0,main:false,origin:act.origin});R.defenseEvent('onCast',c);}
      settle();R.setAction(prev);
    }
  };});
  function procAction(old,self,args,sourceItem){
    if(!enabled())return old.apply(self,args);
    var a=player;if(!live(a)||locked(a))return;
    var prev=R.action(),ctx=R.context(),w=sourceItem||ctx&&ctx.item||weapon(a);
    var reuse=prev&&prev.calculatingSpell&&prev.origin==='proc'&&prev.actor===a;
    var act=reuse?prev:R.nextAction(a,'proc');
    if(!reuse){act.weapon=w;act.source=w&&w.relicBase||ctx&&ctx.sourceId;act.context=Object.assign({},ctx||{},{actor:a,sourceId:act.source,item:w,asc:w&&w.relicAsc,main:false,direct:true,origin:'proc'});act.generated=true;act.calculatingSpell=true;act.reflection=!!(ctx&&ctx.origin==='reflection'||prev&&prev.reflection);R.setAction(act);}
    procDepth++;
    try{return old.apply(self,args);}finally{procDepth--;if(!reuse||procDepth===0)R.flushSpellHits(act);if(!reuse){settle();R.setAction(prev);}}
  }
  wrap('procFreeMagicSkill',function(old){return function(t,id,en,area,item){if(W.AFK_RELIC_WEAPON_BRIDGE&&item&&item.relicCatalogId<=131)return old.apply(this,arguments);return procAction(old,this,arguments,item);};});
  wrap('_procWeaponSpellHit',function(old){return function(){var w=weapon(player);if(W.AFK_RELIC_WEAPON_BRIDGE&&w&&w.relicCatalogId<=131)return old.apply(this,arguments);return procAction(old,this,arguments,null);};});
  wrap('rollHealingSpell',function(old){return function(sk,stats,caster,target){var v=old.apply(this,arguments),a=R.action();return enabled()&&a&&a.actor===caster&&a.healMult?Math.floor(v*a.healMult):v;};});
  wrap('_supHeal',function(old){return function(target,amount){
    if(target?._noHeal)return 0;
    if(!enabled()||!target)return old.apply(this,arguments);
    var c=R.context();if(c&&c.sourceId&&R.byKey[c.sourceId])return api.heal(target,amount,{owner:c.actor,source:c.sourceId});
    var n=R.foreignHeal(target,amount,'spell',{healer:(R.action()&&R.action().actor)||player});
    if(W.AFK_RELIC_DEFENSE&&W.AFK_RELIC_DEFENSE.healingReduction)n*=1-Math.min(.75,W.AFK_RELIC_DEFENSE.healingReduction(target,api.now())||0);
    var result=old.call(this,target,n);R.foreignHealDone(target,n);return result;
  };});
  wrap('tryInstakill',function(old){return function(target){var a=R.action(),prev=a&&a.executionTarget;if(a)a.executionTarget=target;try{return old.apply(this,arguments);}finally{if(a)a.executionTarget=prev;}};});
  wrap('killMob',function(old){return function(idx){
    var m=mapState.mobs[idx];if(!enabled()||!m||m._dead)return old.apply(this,arguments);
    var a=R.action(),src=m._relicLastSource||{},killer=src.actor||a&&a.actor||player;
    var c={actor:killer,target:m,main:false,direct:false,origin:src.origin||a&&a.origin||'normal',wasStone:api.hasStatus(m,'stone'),wasBurning:api.hasStatus(m,'burn'),executed:!!(src.executed||a&&a.executionTarget===m),damage:a&&a.damage||0,snapshot:a&&a.snapshot||0};
    var result=old.apply(this,arguments);
    if(m._dead&&!m._relicKillDispatched&&m.race!=='建築'){
      R.transient(m,'_relicKillDispatched',true);
      if(live(killer))R.dispatch('onKill',c);
      // The death book observes a team kill. Other personal kill effects stay
      // with the actual attacker, including a mercenary or a companion owner.
      api.team().forEach(function(owner){if(owner===killer||!live(owner))return;var s=R.sources(owner).find(function(x){return x.catalogId===196;});if(s)R.dispatch('onKill',Object.assign({},c,{actor:owner}),s);});
    }
    return result;
  };});
  wrap('changeMap',function(old){return function(){var before=mapState.current,result=old.apply(this,arguments);if(enabled()&&before!==mapState.current)api.team().forEach(function(a){var s=R.state(a,'_movement');s.last=api.now();s.movingFor=0;R.dispatch('move',{actor:a,main:false});});return result;};});
  var attr=W.__afkAttrBoost;W.__afkAttrBoost=function(a,d){if(attr)attr.apply(this,arguments);R.earlyStats(a,d);};
  // The source-aware ceiling is installed after relicplus; these hooks remain
  // the same entry points used by the native engine and old saves.
  R.init();
  W.__afkRelicTier=R.configure;W.__afkRelicDmg=R.beforeHit;W.__afkRelicHit=R.afterHit;
  W.AFK_RELIC_INTEGRATION={version:1,settle:settle,native:native,locked:locked};
})();

}catch(e){try{console.error("[pack] afk-relic-integration.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-card-forms.js */
/* Diamond monster forms and original ascension appearances.
 * Visual references: official Lineage Remastered classic-form showcase,
 * Lineage M mythic-form announcements, and Lineage W mythic Death Knight.
 * Tier names and combat bonuses below are this project's design, not official
 * R/M/W balance data. Existing project sprites and speed tables are reused.
 */
(function () {
  'use strict';
  var W = window;
  if (typeof CARD_MOB_INFO === 'undefined' || typeof DB === 'undefined' || typeof findPolyForm !== 'function') return;
  var copy = function (v) { return JSON.parse(JSON.stringify(v)); };
  var nativeFind = W.findPolyForm, cache = Object.create(null);
  var T=W.AFK_TOGGLES;
  if(T)T.register({id:'card-aura',name:'變身光環',desc:'顯示鑽石、神話、天上與時空變身的光環；關閉後保留全部能力。',group:'遊戲介面',parent:'card-ascension'});
  // 天上 21 種、時空 14 種（玩家 2026-10-23）：前 3 種保留原 ID（已持有的卡不受影響），其餘借用既有變身的外型
  // 傳說句（玩家 2026-10-23：文字要有意境；原創，數值說明另外附在後面）
  var CEL_LORE = {"曙光聖騎": "曾墮入業火的騎士，在第一道曙光中重披聖鎧。", "月羽神弓": "以月光織成羽箭的神射手，箭離弦便化作流星。", "熾光聖賢": "用熾白聖光書寫咒文的賢者，字字皆是審判。", "天穹劍聖": "一劍劃開雲層的劍聖，那道劍痕至今仍懸在天穹。", "雷霆天將": "統御天雷的神將，每一步都在雲端落下雷鳴。", "金輝守護": "披著金輝的守門者，誓言不讓任何黑暗越過身後。", "焚天戰神": "點燃天空的戰神，所過之處只剩熾紅的焦土。", "夜幕天刃": "藏身夜幕的天之刃，刀光亮起時，敵人才知長夜已至。", "天律裁決": "執掌天律的裁決者，判語一出，萬罪無所遁形。", "星海魔導": "在星海汲取魔力的導師，指尖輕點便有星辰墜落。", "雲端劍豪": "踏雲而行的劍豪，刀未出鞘，風已先斷。", "天羽獵星": "追獵星辰的天羽射手，箭矢從不落空。", "天影忍神": "行於天影之間的忍神，連月光也映不出祂的身形。", "天命陰陽": "推演天命的陰陽師，符咒一展便能扭轉吉凶。", "曦光射手": "迎著晨曦拉弓的射手，第一道光便是祂的箭。", "天籟法師": "以天籟為咒的法師，詠唱聲中萬物俯首。", "天雷武士": "刀身纏繞天雷的武士，拔刀即是落雷。", "天威大名": "坐擁天威的大名，一聲號令千軍俱動。", "天弓姬武": "執掌天弓的姬武者，優雅一射便貫穿雲霄。", "蒼穹拳聖": "以拳撼動蒼穹的聖者，拳風所至山岳崩裂。", "天狼王": "昔日的反王化身天狼，在月下重新號令群雄。"};
  var ST_LORE = {"永劫騎士": "在無盡時光中反覆戰死又復生的騎士，劍上刻著永劫的年輪。", "裂星獵手": "一箭射穿星辰的獵手，裂開的星光至今仍在墜落。", "萬象先知": "看盡萬象生滅的先知，祂的預言就是未來本身。", "虛空劍帝": "立於虛空的劍帝，斬下的不是血肉，而是存在。", "逆時雷霆": "逆著時間奔流的雷霆，總在敵人出手之前落下。", "終焉守門": "看守世界終焉之門的巨人，祂退一步，便是末日。", "時砂暴君": "以時之砂為鎧的暴君，被祂盯上的人只剩最後一刻。", "輪迴劍鬼": "困在輪迴裡的劍鬼，每一世都只為了同一場決鬥。", "次元裁判": "穿梭次元的審判者，罪人逃到哪個世界都會被找到。", "混沌魔尊": "自混沌中誕生的魔尊，秩序在祂面前只是幻影。", "時空劍豪": "斬斷時空的劍豪，刀光過處，昨日與明日同時裂開。", "星界弓神": "在星界之間拉弓的神祇，弦響之時群星改道。", "永夜忍皇": "統御永夜的忍皇，祂所在之處黎明永不到來。", "時之巫女": "侍奉時間的巫女，鈴音一響，萬物靜止。"};
  var ZD_LORE = {"aries": "以金羊毛鍛成的聖衣，傳說曾載著王子飛越怒海。", "taurus": "化身白牛的天神所遺，一角便能撞開城門。", "gemini": "同生共死的雙子，一人在天、一人在冥，聖衣也一分為二。", "cancer": "被英雄踏碎卻為天后銘記的巨蟹，甲殼化為不碎的聖衣。", "leo": "以刀劍不入的獅皮製成，聖衣上仍迴盪著百獸之王的咆哮。", "virgo": "正義女神離開人間時留下的聖衣，純白之中不容半點汙穢。", "libra": "正義女神手中的天秤化為聖衣，衡量世間每一份善與惡。", "scorpio": "奉命刺殺狂妄獵人的天蠍，毒針至今仍懸在夏夜的天空。", "sagittarius": "半人馬賢者以星為弓，聖衣的金翼會指引迷途者回家。", "capricorn": "牧神為躲避巨獸而化身的羊首之形，角如新月，翼如利刃。", "aquarius": "為眾神斟酒的少年所持寶瓶，傾出的水流凍成永恆的冰晶。", "pisces": "以絲帶相繫、逃離巨怪的母子雙魚，聖衣上開滿不凋的玫瑰。"};
  var prototypes = [
    { key:'knight', name:'烈焰的死亡騎士', role:'重甲騎士', celestial:'曙光聖騎', spacetime:'永劫騎士' },
    { key:'ranger', name:'莉絲安', role:'精靈弓手', celestial:'月羽神弓', spacetime:'裂星獵手' },
    { key:'sage', name:'真夏納', role:'秘法賢者', celestial:'熾光聖賢', spacetime:'萬象先知' },
    { key:'blade', name:'格利特', role:'劍聖', celestial:'天穹劍聖', spacetime:'虛空劍帝' },
    { key:'thunder', name:'雷霆死亡騎士', role:'雷霆騎士', celestial:'雷霆天將', spacetime:'逆時雷霆' },
    { key:'golden', name:'黃金死亡騎士', role:'守護騎士', celestial:'金輝守護', spacetime:'終焉守門' },
    { key:'blaze', name:'焚焰死亡騎士', role:'烈焰戰神', celestial:'焚天戰神', spacetime:'時砂暴君' },
    { key:'night', name:'闇黑死亡騎士', role:'暗影劍士', celestial:'夜幕天刃', spacetime:'輪迴劍鬼' },
    { key:'judge', name:'特羅斯', role:'審判者', celestial:'天律裁決', spacetime:'次元裁判' },
    { key:'arcana', name:'伊詩蒂', role:'星術師', celestial:'星海魔導', spacetime:'混沌魔尊' },
    { key:'sword', name:'喬', role:'劍豪', celestial:'雲端劍豪', spacetime:'時空劍豪' },
    { key:'star', name:'絲莉安', role:'星弓手', celestial:'天羽獵星', spacetime:'星界弓神' },
    { key:'shinobi', name:'忍者', role:'忍者', celestial:'天影忍神', spacetime:'永夜忍皇' },
    { key:'onmyo', name:'陰陽師', role:'陰陽師', celestial:'天命陰陽', spacetime:'時之巫女' },
    { key:'dawnbow', name:'安迪斯', role:'射手', celestial:'曦光射手' },
    { key:'chant', name:'艾迪爾', role:'法師', celestial:'天籟法師' },
    { key:'samurai', name:'侍', role:'武士', celestial:'天雷武士' },
    { key:'daimyo', name:'大名', role:'將軍', celestial:'天威大名' },
    { key:'hime', name:'姬武者', role:'姬武者', celestial:'天弓姬武' },
    { key:'fist', name:'拉曼斯', role:'鬥士', celestial:'蒼穹拳聖' },
    { key:'wolf', name:'反王肯恩', role:'王者', celestial:'天狼王' }
  ];
  // 每個變身自己的效果：依戰鬥型態給主傷害／命中，再依序輪一項副加成（玩家 2026-10-23：每個變身都有自己效果）
  var MAGIC_FORMS = /法師|賢|夏納|伊詩蒂|陰陽|艾迪爾|巫|魔/;
  var roleOf = function (name) { if (typeof RANGED_POLY_FORMS !== 'undefined' && RANGED_POLY_FORMS.has(name)) return 'ranged'; return MAGIC_FORMS.test(name) ? 'magic' : 'melee'; };
  var SECOND = [['hpR','HP 自然恢復'],['mpR','MP 自然恢復'],['mr','魔法防禦'],['dr','傷害減免'],['er','遠距離迴避'],['extraMp','額外魔法點數'],['hitstunReduce','受擊硬直減少 %'],['moveSpeedPct','移動速度 %']];
  var SECOND_VAL = { hpR: 5, mpR: 3, mr: 5, dr: 2, er: 3, extraMp: 3, hitstunReduce: 5, moveSpeedPct: 5 };
  var MAIN = { melee: [['meleeDmg','近距離傷害'],['meleeHit','近距離命中']], ranged: [['rangedDmg','遠距離傷害'],['rangedHit','遠距離命中']], magic: [['magicDmg','魔法傷害'],['magicHit','魔法命中']] };
  var TIER_SCALE = { mythic: 1, celestial: 2, spacetime: 3 };
  function bonusFor(tier, baseName, index) {
    var k = TIER_SCALE[tier] || 1, role = roleOf(baseName), out = {}, txt = [];
    MAIN[role].forEach(function (m) { out[m[0]] = 3 * k; txt.push(m[1] + ' +' + (3 * k)); });
    // 副加成：依序取 8 項裡的兩項組合（28 種組合，同階內每種都不同；超過 28 再多加一項）
    var pairs = []; for (var x = 0; x < SECOND.length; x++) for (var y = x + 1; y < SECOND.length; y++) pairs.push([x, y]);
    var pick = pairs[index % pairs.length].slice(); if (index >= pairs.length) pick.push((index - pairs.length) % SECOND.length);
    pick.forEach(function (si) { var sec = SECOND[si]; out[sec[0]] = (out[sec[0]] || 0) + SECOND_VAL[sec[0]] * k; txt.push(sec[1] + ' +' + SECOND_VAL[sec[0]] * k); });
    return { stats: out, text: '專屬效果：' + txt.join('、').replace(/ %/g, '%').replace(/% \+(\d+)/g, ' +$1%') + '。' };
  }
  var tiers = {
    mythic:{name:'神話',stat:20,resist:100,mult:5,crit:0,critDamage:0,color:'#f6c766',className:'afk-card-mythic',lore:'金焰守住不滅的輪廓，古老傳說在第一擊甦醒。'},
    celestial:{name:'天上',stat:30,resist:150,mult:10,crit:10,critDamage:0,color:'#fff0b8',className:'afk-card-celestial',lore:'羽光展開，星冠垂落；一擊如晨曦穿透長夜。'},
    spacetime:{name:'時空',stat:50,resist:200,mult:15,crit:15,critDamage:50,color:'#9ceaff',className:'afk-card-spacetime',lore:'星環逆轉，裂隙無聲；萬象在同一瞬間迎來終局。'},
    samsara:{name:'聖衣',stat:100,resist:500,mult:15,crit:15,critDamage:50,color:'#fcd34d',className:'afk-card-samsara',lore:'黃金聖衣覆身，十二宮的星光在此輪迴。'}
  };
  var catalog = {mythic:[],celestial:[],spacetime:[],samsara:[]};
  // 聖衣變身：十二星座聖衣（玩家 2026-10-23）。時空變身收集滿才開放；第一次取得是封印型態，第二次取得解除封印。副本內無效果。
  var ZODIAC = [
    { key:'aries', z:'白羊座', base:'真夏納', sp:'星屑護壁：受到攻擊時 15% 機率完全抵銷該次傷害，之後 10 秒魔法防禦 +50、AC -50、迴避 +10', bonus:{} },
    { key:'taurus', z:'金牛座', base:'黃金死亡騎士', sp:'巨角之鎧：AC -50、魔法防禦 +50、五屬性抗性各 +50、傷害減免 +30', bonus:{ac:-50,mr:50,resFire:50,resWater:50,resWind:50,resEarth:50,resNone:50,dr:30} },
    { key:'gemini', z:'雙子座', base:'闇黑死亡騎士', sp:'異次元：每 50 秒一次，冷卻好後的下一擊傷害 ×30（優先於首擊加倍，不影響首擊加倍的冷卻）', bonus:{} },
    { key:'cancer', z:'巨蟹座', base:'特羅斯', sp:'冥界之息：造成傷害的 3% 轉為自己的 HP', bonus:{} },
    { key:'leo', z:'獅子座', base:'雷霆死亡騎士', sp:'光速連擊：每次造成傷害 10% 機率變成 3 倍', bonus:{} },
    { key:'virgo', z:'處女座', base:'伊詩蒂', sp:'天舞：魔法傷害 +30、額外魔法點數 +30、魔法爆擊率 +5%、魔法爆擊傷害 +50%', bonus:{magicDmg:30,extraMp:30,magicCrit:5,magicCritDmg:50} },
    { key:'libra', z:'天秤座', base:'喬', sp:'十二武器：近距離、遠距離、魔法的傷害、命中與爆擊傷害各 +50', bonus:{meleeDmg:50,rangedDmg:50,magicDmg:50,meleeHit:50,rangedHit:50,magicHit:50,meleeCritDmg:50,rangedCritDmg:50,magicCritDmg:50} },
    { key:'scorpio', z:'天蠍座', base:'忍者', sp:'赤針：對同一隻怪物每第 15 次命中，傷害 ×15', bonus:{} },
    { key:'sagittarius', z:'射手座', base:'莉絲安', sp:'黃金之箭：遠距離傷害 +30、遠距離爆擊率 +20%', bonus:{rangedDmg:30,rangedCrit:20} },
    { key:'capricorn', z:'摩羯座', base:'格利特', sp:'聖劍：近距離爆擊率 +20%、近距離爆擊傷害 +100%', bonus:{meleeCrit:20,meleeCritDmg:100} },
    { key:'aquarius', z:'水瓶座', base:'陰陽師', sp:'絕對零度：直接擊殺 HP 低於 20% 的非首領怪物', bonus:{} },
    { key:'pisces', z:'雙魚座', base:'絲莉安', sp:'玫瑰之癒：每秒恢復自己 2% 最大 HP；每 10 秒全體隊友（傭兵、寵物、召喚物）恢復 2% 最大 HP', bonus:{} },
  ];
  function description(tier) {
    var t=tiers[tier],s='初擊之力：對每隻怪物的首次傷害 ×'+t.mult+'。六項能力各 +'+t.stat+'，火、水、風、地、無屬性抗性各 +'+t.resist+'。';
    if(tier==='spacetime')s='初擊之力：對每隻怪物的首次傷害 ×15（共用冷卻 30 秒）。六項能力各 +50，五屬性抗性各 +200。';
    if(t.crit)s+=' 近距離、遠距離、魔法爆擊率各 +'+t.crit+'%。';
    if(t.critDamage)s+=' 三種爆擊傷害各 +'+t.critDamage+'%。時之餘波：副本中每秒對所有敵人造成 500 點真實傷害。';
    return s;
  }
  // Mythic cards upgrade the existing selectable Lv70+ forms. Equipment-only
  // transformations are not part of the scroll collection or its unlock gate.
  // 神話 32 種（玩家 2026-10-23）：選得到的變身裡等級最高的 32 種（原本只有 Lv70 以上的 14 種，ID 不變）
  var highForms=[],seenHigh=Object.create(null),pool=[];
  function addHigh(f){if(!f||!(Number(f.lv)>0)||seenHigh[f.n])return;seenHigh[f.n]=true;pool.push(copy(f));}
  if(typeof POLY_TIERS!=='undefined')POLY_TIERS.forEach(function(t){t.forms.forEach(addHigh);});
  if(typeof CONTROL_ONLY_POLY_FORMS!=='undefined')CONTROL_ONLY_POLY_FORMS.forEach(addHigh);
  (W.__afkPolyCatalog||[]).forEach(addHigh);
  pool.sort(function(a,b){return b.lv-a.lv||a.n.localeCompare(b.n,'zh-Hant');});
  highForms=pool.slice(0,32);
  highForms.sort(function(a,b){return a.lv-b.lv||a.n.localeCompare(b.n,'zh-Hant');});
  highForms.forEach(function(base,hi){
    var id='mythic_'+Array.from(base.n).map(function(c){return c.codePointAt(0).toString(16);}).join('_');
    var f=copy(base),n='神話・'+base.n;
    f.n=n;f.c=tiers.mythic.className;f.cardAscensionId=id;f.cardAscensionTier='mythic';f.cardVisualBase=base.n;f.cardNativeLevel=base.lv;
    delete f.controlOnly;
    var bm=bonusFor('mythic',base.n,hi);
    var ml='「'+base.n+'」的英靈被金焰重新鍛入卡中，第一擊便喚醒古老的傳說。';
    catalog.mythic.push({id:id,n:n,tier:'mythic',form:f,prototype:base.n,level:base.lv,role:'高階變身',lore:ml,bonus:bm.stats,desc:ml+' '+description('mythic')+' '+bm.text});
    if(typeof MORPH_BATTLE_ALIAS!=='undefined')MORPH_BATTLE_ALIAS[n]=MORPH_BATTLE_ALIAS[base.n]||base.n;
  });
  prototypes.forEach(function (p,pi) {
    var found=nativeFind(p.name);
    if(!found){console.warn('[AFK-card-forms] 找不到變身原型：'+p.name);return;}
    ['celestial','spacetime'].forEach(function (key) {
      if(!p[key])return;
      var t=tiers[key],id=key+'_'+p.key,n=t.name+'・'+p[key],form=copy(found.form),bb=bonusFor(key,p.name,pi);
      form.n=n;form.c=t.className;form.cardAscensionId=id;form.cardAscensionTier=key;form.cardVisualBase=p.name;form.cardNativeLevel=found.form.lv;
      delete form.controlOnly;
      var pl=(key==='celestial'?CEL_LORE:ST_LORE)[p[key]]||t.lore;
      catalog[key].push({id:id,n:n,tier:key,form:form,prototype:p.name,role:p.role,lore:pl,bonus:bb.stats,desc:pl+' '+description(key)+' '+bb.text});
      if(typeof MORPH_BATTLE_ALIAS!=='undefined')MORPH_BATTLE_ALIAS[n]=MORPH_BATTLE_ALIAS[p.name]||p.name;
    });
  });
  ZODIAC.forEach(function (z) {
    var found=nativeFind(z.base);
    if(!found){console.warn('[AFK-card-forms] 找不到聖衣外型：'+z.base);return;}
    var t=tiers.samsara,id='samsara_'+z.key,n=z.z+'聖衣',form=copy(found.form);
    form.n=n;form.c=t.className;form.cardAscensionId=id;form.cardAscensionTier='samsara';form.cardVisualBase=z.base;form.cardNativeLevel=found.form.lv;
    delete form.controlOnly;
    var zl=ZD_LORE[z.key]||t.lore;
    catalog.samsara.push({id:id,n:n,tier:'samsara',form:form,prototype:z.base,role:'星座聖衣',lore:zl,zodiac:z.key,special:z.sp,specialBonus:copy(z.bonus),
      desc:zl+' 封印型態（沒有翅膀）：效果同時空變身，另有最終減傷 +100。解除封印（第二次取得，有翅膀）：六項能力各 +75、五屬性抗性各 +250、爆擊傷害 +100%、最終減傷 +500，並得到特殊能力「'+z.sp+'」。以解除封印的樣子穿上 5 次後失去光輝、回到封印型態，要用雅典娜祝福恢復。副本內一律回到封印型態、沒有特殊能力。缺點：沒回安全區連續戰鬥 30 分鐘會解除變身，冷卻 30 分鐘（期間不能變身聖衣）。'});
    if(typeof MORPH_BATTLE_ALIAS!=='undefined')MORPH_BATTLE_ALIAS[n]=MORPH_BATTLE_ALIAS['輪迴・'+n]=MORPH_BATTLE_ALIAS[z.base]||z.base;   // 舊存檔的「輪迴・X聖衣」照樣有外觀
  });
  function monsterForm(name) {
    var info=CARD_MOB_INFO[name],mob=info&&DB.mobs[info.id]||info&&info.mob;
    if(!mob||!(Number(mob.atkSpd)>0))return null;
    // Enemy attack scheduling uses floor(atkSpd * 10), not the ordinary
    // polymorph animation table. Preserve that native base interval exactly.
    var attackTicks=Math.max(1,Math.floor(Number(mob.atkSpd)*10));
    var sig=[attackTicks,mob.castSpd,mob.hitstun].join('|');
    if(!cache[name]||cache[name].sig!==sig){
      cache[name]={sig:sig,form:{n:name,lv:1,c:'c-card-diamond',atkApm:600/attackTicks,cast:mob.castSpd==null?0:Math.max(0,Number(mob.castSpd)*10),stun:Number(mob.hitstun)>0?Number(mob.hitstun):10,wlk:16,cardMonster:name,cardMobId:info.id,cardNativeAttackTicks:attackTicks}};
    }
    return copy(cache[name].form);
  }
  var F=W.AFK_CARD_FORMS={
    catalog:catalog,tiers:tiers,zodiac:ZODIAC,description:description,monsterForm:monsterForm,highForms:highForms,
    monsterNames:function(){return Object.keys(CARD_MOB_INFO);},
    isMonsterName:function(name){return Object.prototype.hasOwnProperty.call(CARD_MOB_INFO,name);},
    references:[
      'https://tw.beanfun.com/lineagenew/events/2019remastered/index.html',
      'https://tw-event.beanfun.com/LineageM/EventAD/EventAD.aspx?EventADID=468',
      'https://tw-event.beanfun.com/LineageM/EventAD/EventAD.aspx?EventADID=2647',
      'https://lineagew.plaync.com/tw/board/update/view?articleId=50162501'
    ]
  };
  function activeForm(actor) {
    var A=W.AFK_CARD_ASCENSION;
    if(!A||(T&&!T.enabled('card-ascension'))||!actor||actor._setPoly||!actor.buffs||!(actor.buffs.poly>0))return null;
    var f=actor.poly;if(!f)return null;
    if(f.cardAscensionId)return A.active(actor)?f:null;
    if(f.cardMonster&&A.canUseForm&&A.canUseForm(f,actor))return f;
    return null;
  }
  // Use each monster's existing battle animation when it has no normal
  // polymorph sprite. Static monsters keep their own portrait as a fallback.
  var oldBattle=W._actorBattleForm;
  if(typeof oldBattle==='function')W._actorBattleForm=function(actor,allyGroup){
    var f=activeForm(actor);
    if(f&&f.cardAscensionId&&f.classMorph&&typeof _classForm==='function')return _classForm(actor,!!allyGroup,f.cardVisualBase)||oldBattle.apply(this,arguments);
    if(!f||!f.cardMonster)return oldBattle.apply(this,arguments);
    if(typeof MORPH_BATTLE_ANIM!=='undefined'&&MORPH_BATTLE_ANIM.has(f.cardMonster))return oldBattle.apply(this,arguments);
    var name=f.cardMonster,dir=typeof _animDir==='function'?_animDir(name):name;
    if(typeof MOB_ANIM_NAMES!=='undefined'&&MOB_ANIM_NAMES.has(name)){
      var eight=typeof MOB_ANIM_8DIR!=='undefined'&&MOB_ANIM_8DIR.has(name),face=Math.max(0,Math.min(7,Number(actor._faceD)||2));
      return{key:'diamond:'+name+(eight?':'+face:''),domKey:'diamond:'+name,base:'assets/anim/'+encodeURIComponent(dir)+'/'+(eight?'d'+face+'/':''),wpn:null};
    }
    var info=CARD_MOB_INFO[name],mob=info&&DB.mobs[info.id]||{},fallback=oldBattle.apply(this,arguments);
    return{key:'diamond-static:'+name,domKey:'diamond-static:'+name,base:'',wpn:null,cardStaticUrl:mob.img||'assets/icons/monsters/'+encodeURIComponent(name)+'.png',cardFallbackForm:fallback};
  };
  var oldProbe=W._battleSpriteProbe;
  if(typeof oldProbe==='function')W._battleSpriteProbe=function(form){
    if(!form||!form.cardStaticUrl)return oldProbe.apply(this,arguments);
    if(typeof _morphBattleCache==='undefined')return;
    _morphBattleCache[form.key]='probing';var im=new Image();
    im.onload=function(){_morphBattleCache[form.key]={idle:[im,im],shadow:{},weapon:{}};};
    im.onerror=function(){
      if(form.cardFallbackForm){var fb=Object.assign({},form.cardFallbackForm,{key:form.key,domKey:form.domKey});oldProbe.call(W,fb);}
      else _morphBattleCache[form.key]={idle:null,shadow:{},weapon:{}};
    };
    im.src=form.cardStaticUrl;
  };
  var style=document.createElement('style');style.id='afk-card-aura-style';
  style.textContent=`
.afk-card-mythic{color:#f6c766;text-shadow:0 0 8px #9a651c}
.afk-card-celestial{color:#fff0b8;text-shadow:0 0 9px #c6a85d}
.afk-card-spacetime{color:#9ceaff;text-shadow:0 0 10px #6856d5}
.afk-card-samsara{color:#fcd34d;text-shadow:0 0 10px #f59e0b}
.afk-cloth-back{position:absolute;pointer-events:none;z-index:0;filter:drop-shadow(0 0 2px #fbbf2455)}
.afk-cloth-back i{position:absolute;inset:0;display:block;background-repeat:no-repeat;background-position:0 0;image-rendering:pixelated}
.afk-cloth-back.is-sealed{filter:none;opacity:.7}
.afk-cloth-back.is-sealed i{animation:none!important}
.afk-cloth-back[data-face="back"]{filter:brightness(.92)}
.afk-card-aura-downed .afk-cloth-back{opacity:.15}
body.afk-no-glow .afk-cloth-back{filter:none}
body.afk-no-animation .afk-cloth-back i,body.afk-card-background .afk-cloth-back i{animation-play-state:paused}
@media(prefers-reduced-motion:reduce){.afk-cloth-back i{animation:none!important}}
@keyframes cb-frames{to{background-position-x:calc(var(--cbw) * -1 * var(--cbn))}}
[data-card-aura="samsara"]{--ca-gold:#fcd34d;--ca-light:#fffbeb;--ca-shadow:#f59e0b90}
[data-card-aura]{--ca-gold:#f6c766;--ca-light:#ffedb4;--ca-shadow:#d07a2570}
[data-card-aura="diamond"]{--ca-gold:#67e8f9;--ca-light:#e0fcff;--ca-shadow:#0891b250}
[data-card-aura="celestial"]{--ca-gold:#fff0b8;--ca-light:#ffffff;--ca-shadow:#f0c56a60}
[data-card-aura="spacetime"]{--ca-gold:#7de8ff;--ca-light:#e4dcff;--ca-shadow:#7c3aed80}
.afk-trans-aura,.afk-cfx,.afk-cloth-back{translate:var(--afk-fx-dx,0px) var(--afk-fx-dy,0px);transition:translate .2s ease-out}
.afk-trans-aura{position:absolute;left:50%;bottom:12px;width:84px;height:100px;transform:translateX(-50%);pointer-events:none;z-index:0;overflow:visible;opacity:.9}
.afk-trans-aura .ca-ring{position:absolute;left:7%;bottom:-8%;width:86%;height:48%;border:2px solid var(--ca-gold);border-radius:50%;box-shadow:0 0 8px var(--ca-gold),inset 0 0 12px var(--ca-shadow);background:radial-gradient(ellipse,transparent 38%,var(--ca-shadow) 65%,transparent 72%);transform:scaleY(.42);animation:ca-breathe 3.8s ease-in-out infinite}
.afk-trans-aura .ca-crown{position:absolute;left:28%;top:9%;width:44%;height:18%;border-top:2px solid var(--ca-light);border-radius:50%;opacity:.6;box-shadow:0 -2px 7px var(--ca-shadow);animation:ca-rise 3.8s ease-in-out infinite}
.afk-trans-aura .ca-wings{position:absolute;inset:5% -12% 12%;background:radial-gradient(ellipse at 50% 90%,transparent 18%,var(--ca-shadow) 40%,transparent 65%);opacity:.6;clip-path:polygon(50% 70%,12% 8%,6% 45%,28% 70%,4% 65%,30% 91%,50% 100%,70% 91%,96% 65%,72% 70%,94% 45%,88% 8%);animation:ca-breathe 4.6s ease-in-out infinite}
[data-card-aura="diamond"] .ca-wings,[data-card-aura="diamond"] .ca-crown{display:none}
[data-card-aura="mythic"] .ca-wings{opacity:.34}
[data-card-aura="celestial"] .ca-crown{top:2%;width:54%;left:23%;box-shadow:0 -3px 12px var(--ca-shadow)}
[data-card-aura="spacetime"] .ca-wings{clip-path:none;inset:5% 12%;border:1px solid #bca8ff;border-radius:50%;background:transparent;box-shadow:inset 0 0 12px #7c3aed40,0 0 10px #67e8f950;transform:rotate(-35deg);animation:ca-orbit 9s linear infinite}
[data-card-aura="spacetime"] .ca-crown{inset:12% 4%;width:auto;height:auto;border:1px solid #67e8f9;border-radius:50%;transform:rotate(35deg);animation:ca-orbit 12s linear infinite reverse;opacity:.55}
[data-card-aura].afk-card-aura-downed .afk-trans-aura{opacity:.15;animation:none}
body.afk-no-glow .afk-trans-aura{display:none}
body.afk-no-animation .afk-trans-aura *,body.afk-card-background .afk-trans-aura *{animation-play-state:paused}
@keyframes ca-breathe{0%,100%{opacity:.5}50%{opacity:1}}
@keyframes ca-rise{0%,100%{transform:translateY(0);opacity:.4}50%{transform:translateY(-4px);opacity:.8}}
@keyframes ca-orbit{0%{transform:rotate(0deg);opacity:.4}50%{opacity:.8}100%{transform:rotate(360deg);opacity:.4}}
@media(prefers-reduced-motion:reduce){.afk-trans-aura *{animation:none!important}}
`;
  document.head.appendChild(style);
  function visibility(){if(document.body)document.body.classList.toggle('afk-card-background',document.hidden);}
  document.addEventListener('visibilitychange',visibility);visibility();
  var decorationState=new WeakMap(),geometryCache=Object.create(null);
  // 身體中線（玩家 2026-10-27：翅膀亂飄、離角色有點遠）：原本只看頭頂 18% 的像素，揮武器、頭髮飄動、披風都會把中線拉來拉去；
  //   改看頭頂往下 12%～55%（頭、肩、軀幹）的不透明像素取中位數，武器只佔少數像素，中線穩很多
  function torsoXs(data,w,l,r,t,b){
    var xs=[],h=b-t,y1=t+Math.round(h*.12),y2=Math.min(b,t+Math.max(6,Math.round(h*.55)));
    for(var yy=y1;yy<=y2;yy++)for(var xx=l;xx<=r;xx++)if(data[(yy*w+xx)*4+3]>32)xs.push(xx);
    return xs;
  }
  function auraGeometry(body,key){
    if(geometryCache[key])return geometryCache[key];
    if(!body||!body.complete||!body.naturalWidth||!body.naturalHeight)return null;
    var w=body.naturalWidth,h=body.naturalHeight,box={left:w*.25,right:w*.75,top:h*.25,bottom:h*.9};
    // Native actor containers are only one pixel high. Anchor the aura to
    // visible artwork, not percentages of that container or transparent frame
    // padding. Read a small decoded frame once per form; never per animation.
    try{
      if(w*h<=1048576){
        var c=document.createElement('canvas');c.width=w;c.height=h;
        var ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(body,0,0);
        var data=ctx.getImageData(0,0,w,h).data,l=w,r=-1,t=h,b=-1;
        for(var y=0;y<h;y++)for(var x=0;x<w;x++)if(data[(y*w+x)*4+3]>32){if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;}
        if(r>=l&&b>=t){box={left:l,right:r+1,top:t,bottom:b+1};
          // 頭頂附近的不透明像素取中位數＝身體中線（弓、劍伸出去不會把背飾拉偏）
          var xs=torsoXs(data,w,l,r,t,b);
          if(xs.length){xs.sort(function(p,q){return p-q;});box.hx=xs[xs.length>>1]+.5;}
        }
      }
    }catch(e){} // Cross-origin portraits keep a bounded geometric fallback.
    var bh=box.bottom-box.top,bw=box.right-box.left;
    return geometryCache[key]={rawHx:box.hx!=null?box.hx:(box.left+box.right)/2,rawBottom:h-box.bottom,hx:box.hx!=null?box.hx:(box.left+box.right)/2,left:box.hx!=null?box.hx:(box.left+box.right)/2,bottom:h-box.bottom+Math.max(3,bh*.04),width:Math.max(64,Math.min(180,bw*1.6)),height:Math.max(70,Math.min(220,bh*1.35))};
  }
  // 特效跟著角色動（玩家 2026-10-26）：每一幀的身體位置（頭頂中線、腳底）跟量光環時那一幀比，差多少就把光環／背飾／動態特效一起平移
  //   每張幀圖只量一次（快取），不影響效能
  var frameCache=Object.create(null),frameN=0;
  // 第一次看到的幀圖不在當下逐像素分析（手機上一張要好幾毫秒、剛進遊戲會連著幾十張）：排到瀏覽器有空時再量，量好之前特效先不平移
  var geoQueue=[],geoQueued=Object.create(null),geoSched=false,idle=typeof requestIdleCallback==='function'?requestIdleCallback:function(f){return setTimeout(function(){f({timeRemaining:function(){return 8;}});},50);};
  function geoRun(dl){
    geoSched=false;
    while(geoQueue.length&&(!dl||dl.timeRemaining()>2)){var x=geoQueue.shift();delete geoQueued[x.k];var im=x.img;if(im&&im.complete&&im.naturalWidth&&(im.currentSrc||im.src)===x.k&&frameCache[x.k]===undefined)frameGeoNow(im,x.k);}
    if(geoQueue.length&&!geoSched){geoSched=true;idle(geoRun,{timeout:1000});}
  }
  function frameGeo(img){
    if(!img||!img.complete||!img.naturalWidth)return null;
    var k=img.currentSrc||img.src;if(!k)return null;if(frameCache[k]!==undefined)return frameCache[k];
    if(!geoQueued[k]&&geoQueue.length<200){geoQueued[k]=1;geoQueue.push({k:k,img:img});}
    if(!geoSched){geoSched=true;idle(geoRun,{timeout:1000});}
    return null;
  }
  function frameGeoNow(img,k){
    var out=null,w=img.naturalWidth,h=img.naturalHeight;
    try{
      if(w*h<=1048576){
        var c=document.createElement('canvas');c.width=w;c.height=h;var ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
        var data=ctx.getImageData(0,0,w,h).data,l=w,r=-1,t=h,b=-1;
        for(var y=0;y<h;y++)for(var x=0;x<w;x++)if(data[(y*w+x)*4+3]>32){if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;}
        if(r>=l&&b>=t){var xs=torsoXs(data,w,l,r,t,b);
          xs.sort(function(p,q){return p-q;});out={hx:xs.length?xs[xs.length>>1]+.5:(l+r+1)/2,bottom:h-(b+1)};}
      }
    }catch(e){}
    if(++frameN>1500){frameCache=Object.create(null);frameN=0;}
    return frameCache[k]=out;
  }
  function follow(el){
    if(!el)return;var base=el._afkFxBase;if(!base||!el.getAttribute('data-card-aura')){if(el._afkFxDx!==0||el._afkFxDy!==0){el.style.setProperty('--afk-fx-dx','0px');el.style.setProperty('--afk-fx-dy','0px');el._afkFxDx=el._afkFxDy=0;}return;}
    var g=frameGeo(el.querySelector('.pm-body'));if(!g)return;
    var tx=Math.max(-40,Math.min(40,g.hx-base.rawHx)),ty=Math.max(-40,Math.min(40,base.rawBottom-g.bottom));
    // 平滑＋門檻：每幀只追一半的差距，差不到 3px 就不動——幀與幀之間的小抖動不再讓特效跟著跳
    var px=el._afkFxPx==null?tx:el._afkFxPx,py=el._afkFxPy==null?ty:el._afkFxPy;px+=(tx-px)*.5;py+=(ty-py)*.5;el._afkFxPx=px;el._afkFxPy=py;
    var dx=Math.round(px),dy=Math.round(py);
    if(el._afkFxDx!=null&&Math.abs(dx-el._afkFxDx)<3&&Math.abs(dy-el._afkFxDy)<3)return;
    if(dx===el._afkFxDx&&dy===el._afkFxDy)return;el._afkFxDx=dx;el._afkFxDy=dy;
    el.style.setProperty('--afk-fx-dx',dx+'px');el.style.setProperty('--afk-fx-dy',dy+'px');
  }
  // 聖衣背飾：12 星座各自不同、粗像素點陣（afk-cloth-art），只顯示在玩家自己身上
  function clothWings(el,actor,tier,geometry){
    var w=el.querySelector(':scope > .afk-cloth-back'),P=typeof player!=='undefined'?player:null,ART=W.AFK_CLOTH_ART;
    var row=tier==='samsara'&&W.AFK_CARD_ASCENSION&&actor&&actor.poly&&W.AFK_CARD_ASCENSION.catalog.samsara.filter(function(r){return r.id===actor.poly.cardAscensionId;})[0];
    if(!row||!ART||!ART.strip||!P||actor!==P||el.id!=='player-morph-sprite'||W.__afkClothBaked){if(w)w.remove();return;}   // 2026-10-26：翅膀已畫進聖衣圖檔
    var A=W.AFK_CARD_ASCENSION,C=W.AFK_CARD_COMBAT,sealed=!!(A.sealed&&A.sealed(row.id,actor))||!!(C&&C.inDungeon&&C.inDungeon());
    if(!w||w.getAttribute('data-zodiac')!==row.zodiac){if(w)w.remove();w=document.createElement('span');w.className='afk-cloth-back is-pixel';w.setAttribute('aria-hidden','true');w.setAttribute('data-zodiac',row.zodiac);w.innerHTML='<i></i>';el.prepend(w);}
    w.classList.toggle('is-sealed',sealed);
    if(!geometry)return;
    // 1 單位≈身高 1%；肩膀（方框內 sx, syFrac）對到角色肩膀（腳底往上 66%）、身體中線（頭頂中線）
    var bh=geometry.height/1.35,u=bh/100,B=ART.box,ww=Math.round(B.w*u),hh=Math.round(B.h*u),cx=geometry.hx!=null?geometry.hx:geometry.left;
    w.style.width=ww+'px';w.style.height=hh+'px';
    w.style.left=Math.round(cx-B.sx*u)+'px';w.style.bottom=Math.round(geometry.bottom+bh*.66-hh*(1-B.syFrac))+'px';
    var key=row.zodiac+'|'+ww+'x'+hh+'|'+(sealed?'s':'o')+'|'+(W.__afkClothPx||3);
    if(w.getAttribute('data-key')===key)return;
    w.setAttribute('data-key',key);
    ART.strip(row.zodiac,ww,hh,sealed,function(o){
      if(w.getAttribute('data-key')!==key||!o.url)return;
      var i=w.querySelector('i');if(!i)return;
      i.style.backgroundImage='url("'+o.url+'")';i.style.backgroundSize=(o.frames*100)+'% 100%';
      i.style.setProperty('--cbw',ww+'px');i.style.setProperty('--cbn',o.frames);
      i.style.animation=o.frames>1?'cb-frames '+o.dur+'s steps('+o.frames+') infinite':'none';
    });
  }
  // 朝向：背對鏡頭（北、東北、西北）翅膀在身體前面；正東／正西側身收窄
  function pixelFacing(el,actor){
    var w=el&&el.querySelector(':scope > .afk-cloth-back.is-pixel');if(!w)return;
    // 只有變身圖本身有轉向（三方向變身的「背面」資料夾）時才跟著轉，否則角色沒轉身、翅膀卻跑到前面會很怪
    var d=actor&&actor._faceD!=null?actor._faceD:5,nm=typeof W._playerMorphName==='function'?W._playerMorphName():'',dir3=typeof MORPH_ANIM_3DIR!=='undefined'&&nm&&MORPH_ANIM_3DIR.has(nm);
    var mode=dir3&&d===1?'back':'front';
    if(w.getAttribute('data-face')!==mode){w.setAttribute('data-face',mode);if(mode==='back')el.appendChild(w);else el.prepend(w);}
  }
  function decorate(el,actor) {
    if(!el)return;var f=(!T||T.enabled('card-aura'))&&activeForm(actor),tier=f&&(f.cardAscensionTier||'diamond');
    var down=!!(actor&&(actor.dead||actor._downed||(actor.curHp==null?actor.hp:actor.curHp)<=0));
    var visual=f&&(f.cardVisualBase||f.cardMonster||f.n)+'|'+(actor&&actor.avatar||''),body=tier&&el.querySelector('.pm-body');
    // 換變身後 <img> 可能還是上一個變身的幀；圖檔路徑對上這個變身才量外框，否則光環／背飾會一直偏掉
    var fresh=true;if(tier&&body&&typeof W._actorBattleForm==='function'){try{var bf=W._actorBattleForm(actor,el.id!=='player-morph-sprite'),base=bf&&bf.base;if(base){var src=body.getAttribute('src')||'';try{src=decodeURIComponent(src);base=decodeURIComponent(base);}catch(e){}fresh=src.indexOf(base)>=0;}}catch(e){}}
    var geometry=tier&&fresh&&auraGeometry(body,visual);
    var sealKey='';if(tier==='samsara'){var A0=W.AFK_CARD_ASCENSION,C0=W.AFK_CARD_COMBAT;sealKey=((A0&&A0.sealed&&A0.sealed(f.cardAscensionId,actor))?'s':'o')+((C0&&C0.inDungeon&&C0.inDungeon())?'d':'');}
    var signature=(tier||'')+'|'+(down?1:0)+'|'+(visual||'')+'|'+(geometry?'ready':'pending')+'|'+sealKey,previous=decorationState.get(el);
    if(previous&&previous.signature===signature&&(!tier||previous.aura&&previous.aura.parentNode===el))return;
    var aura=previous&&previous.aura&&previous.aura.parentNode===el?previous.aura:el.querySelector(':scope > .afk-trans-aura');
    decorationState.set(el,{signature:signature,aura:aura});
    clothWings(el,actor,tier,geometry);
    try{if(W.__afkCardFx)W.__afkCardFx(el,actor,f,tier,geometry,down);}catch(e){}
    if(!tier){el.removeAttribute('data-card-aura');el.classList.remove('afk-card-aura-downed');if(aura)aura.remove();return;}
    el.setAttribute('data-card-aura',tier);el.classList.toggle('afk-card-aura-downed',down);
    if(!aura){aura=document.createElement('span');aura.className='afk-trans-aura';aura.setAttribute('aria-hidden','true');['ca-ring','ca-wings','ca-crown'].forEach(function(c){var x=document.createElement('i');x.className=c;aura.appendChild(x);});el.prepend(aura);}
    if(geometry&&geometry.rawHx!=null)el._afkFxBase=geometry;
    if(geometry){aura.style.left=geometry.left+'px';aura.style.bottom=geometry.bottom+'px';aura.style.width=geometry.width+'px';aura.style.height=geometry.height+'px';}
    decorationState.get(el).aura=aura;
  }
  var oldPlayer=W._playerMorphApply;
  if(typeof oldPlayer==='function')W._playerMorphApply=function(){var v=oldPlayer.apply(this,arguments);var pel=document.getElementById('player-morph-sprite'),pp=typeof player!=='undefined'?player:null;decorate(pel,pp);pixelFacing(pel,pp);follow(pel);return v;};
  var oldParty=W._allySpritesApply;
  if(typeof oldParty==='function')W._allySpritesApply=function(){var v=oldParty.apply(this,arguments);if(typeof _allySpriteStates!=='undefined'&&typeof player!=='undefined'&&player)(player.allies||[]).forEach(function(a){var s=_allySpriteStates[String(a._slot)];if(s){decorate(s.el,a);follow(s.el);}});return v;};
  F.decorate=decorate;F.activeForm=activeForm;
})();

}catch(e){try{console.error("[pack] afk-card-forms.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-card-fx.js */
/* ==========================================================================
 * afk-card-fx.js — 高階變身的動態特效層（玩家 2026-10-26：「自我特效可以加入」）
 *
 * 不改圖檔，在變身角色身上即時疊 SVG＋CSS 動畫（前層＋後層），每張卡依自己的主題：
 *   神話：八主題——烈焰（火舌＋火星）、暗黑（暗煙漩渦）、雷神（閃電）、冰霜（環繞冰晶＋寒霧）、
 *         翠玉（旋葉）、血月（背後血月＋紅霧）、黃金（旋轉光芒）、月銀（新月＋銀光）
 *   天上：背後展開的大光翼（拍動）＋天降光柱＋光環
 *   時空：腳下旋轉的時鐘魔法陣＋漂浮的時間碎片＋殘光
 *   聖衣：腳下星座陣（12 宮刻度）＋星座連線＋金色星芒
 * 主題對照由 scripts/forge-style.py 的分配產生（與圖檔上色一致）。
 * 開關：外掛開關「變身光環」；省電模式／背景分頁暫停動畫；「關閉光暈」時隱藏。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  var MAP = {"神話・巴列斯": {"t": "mythic", "k": "烈焰", "look": "烈焰・巴列斯"}, "神話・艾莉絲": {"t": "mythic", "k": "暗黑", "look": "暗黑・艾莉絲"}, "神話・吸血鬼": {"t": "mythic", "k": "雷神", "look": "雷神・吸血鬼"}, "神話・炎魔": {"t": "mythic", "k": "冰霜", "look": "冰霜・炎魔"}, "神話・黑暗巡守": {"t": "mythic", "k": "翠玉", "look": "翠玉・黑暗巡守"}, "神話・黑暗法師": {"t": "mythic", "k": "血月", "look": "血月・黑暗法師"}, "神話・黑暗騎士": {"t": "mythic", "k": "黃金", "look": "黃金・黑暗騎士"}, "神話・銀光巡守": {"t": "mythic", "k": "月銀", "look": "月銀・銀光巡守"}, "神話・銀光法師": {"t": "mythic", "k": "烈焰", "look": "烈焰・銀光法師"}, "神話・銀光騎士": {"t": "mythic", "k": "暗黑", "look": "暗黑・銀光騎士"}, "神話・騎士范德": {"t": "mythic", "k": "雷神", "look": "雷神・騎士范德"}, "神話・惡魔": {"t": "mythic", "k": "冰霜", "look": "冰霜・惡魔"}, "神話・黃金巡守": {"t": "mythic", "k": "血月", "look": "血月・黃金巡守"}, "神話・黃金法師": {"t": "mythic", "k": "翠玉", "look": "翠玉・黃金法師"}, "神話・黃金騎士": {"t": "mythic", "k": "月銀", "look": "月銀・黃金騎士"}, "神話・白金巡守": {"t": "mythic", "k": "黃金", "look": "黃金・白金巡守"}, "神話・白金法師": {"t": "mythic", "k": "暗黑", "look": "暗黑・白金法師"}, "神話・白金騎士": {"t": "mythic", "k": "烈焰", "look": "烈焰・白金騎士"}, "神話・死亡": {"t": "mythic", "k": "雷神", "look": "雷神・死亡"}, "神話・反王肯恩": {"t": "mythic", "k": "冰霜", "look": "冰霜・反王肯恩"}, "神話・烈焰的死亡騎士": {"t": "mythic", "k": "翠玉", "look": "翠玉・烈焰的死亡騎士"}, "神話・莉絲安": {"t": "mythic", "k": "血月", "look": "血月・莉絲安"}, "神話・焚焰死亡騎士": {"t": "mythic", "k": "雷神", "look": "雷神・焚焰死亡騎士"}, "神話・黃金死亡騎士": {"t": "mythic", "k": "冰霜", "look": "冰霜・黃金死亡騎士"}, "神話・雷霆死亡騎士": {"t": "mythic", "k": "血月", "look": "血月・雷霆死亡騎士"}, "神話・闇黑死亡騎士": {"t": "mythic", "k": "黃金", "look": "黃金・闇黑死亡騎士"}, "神話・真夏納": {"t": "mythic", "k": "月銀", "look": "月銀・真夏納"}, "神話・伊詩蒂": {"t": "mythic", "k": "烈焰", "look": "烈焰・伊詩蒂"}, "神話・格利特": {"t": "mythic", "k": "暗黑", "look": "暗黑・格利特"}, "神話・特羅斯": {"t": "mythic", "k": "翠玉", "look": "翠玉・特羅斯"}, "神話・喬": {"t": "mythic", "k": "黃金", "look": "黃金・喬"}, "神話・絲莉安": {"t": "mythic", "k": "月銀", "look": "月銀・絲莉安"}, "天上・曙光聖騎": {"t": "celestial", "h": 48}, "天上・月羽神弓": {"t": "celestial", "h": 220}, "天上・熾光聖賢": {"t": "celestial", "h": 32}, "天上・天穹劍聖": {"t": "celestial", "h": 200}, "天上・雷霆天將": {"t": "celestial", "h": 210}, "天上・金輝守護": {"t": "celestial", "h": 45}, "天上・焚天戰神": {"t": "celestial", "h": 12}, "天上・夜幕天刃": {"t": "celestial", "h": 272}, "天上・天律裁決": {"t": "celestial", "h": 52}, "天上・星海魔導": {"t": "celestial", "h": 250}, "天上・雲端劍豪": {"t": "celestial", "h": 178}, "天上・天羽獵星": {"t": "celestial", "h": 125}, "天上・天影忍神": {"t": "celestial", "h": 300}, "天上・天命陰陽": {"t": "celestial", "h": 285}, "天上・曦光射手": {"t": "celestial", "h": 15}, "天上・天籟法師": {"t": "celestial", "h": 330}, "天上・天雷武士": {"t": "celestial", "h": 200}, "天上・天威大名": {"t": "celestial", "h": 0}, "天上・天弓姬武": {"t": "celestial", "h": 340}, "天上・蒼穹拳聖": {"t": "celestial", "h": 195}, "天上・天狼王": {"t": "celestial", "h": 30}, "時空・永劫騎士": {"t": "spacetime", "h": 0}, "時空・裂星獵手": {"t": "spacetime", "h": 212}, "時空・萬象先知": {"t": "spacetime", "h": 280}, "時空・虛空劍帝": {"t": "spacetime", "h": 15}, "時空・逆時雷霆": {"t": "spacetime", "h": 190}, "時空・終焉守門": {"t": "spacetime", "h": 45}, "時空・時砂暴君": {"t": "spacetime", "h": 25}, "時空・輪迴劍鬼": {"t": "spacetime", "h": 262}, "時空・次元裁判": {"t": "spacetime", "h": 55}, "時空・混沌魔尊": {"t": "spacetime", "h": 300}, "時空・時空劍豪": {"t": "spacetime", "h": 220}, "時空・星界弓神": {"t": "spacetime", "h": 185}, "時空・永夜忍皇": {"t": "spacetime", "h": 265}, "時空・時之巫女": {"t": "spacetime", "h": 320}, "白羊座聖衣": {"t": "samsara", "h": 5}, "金牛座聖衣": {"t": "samsara", "h": 120}, "雙子座聖衣": {"t": "samsara", "h": 200}, "巨蟹座聖衣": {"t": "samsara", "h": 185}, "獅子座聖衣": {"t": "samsara", "h": 30}, "處女座聖衣": {"t": "samsara", "h": 300}, "天秤座聖衣": {"t": "samsara", "h": 160}, "天蠍座聖衣": {"t": "samsara", "h": 340}, "射手座聖衣": {"t": "samsara", "h": 15}, "摩羯座聖衣": {"t": "samsara", "h": 260}, "水瓶座聖衣": {"t": "samsara", "h": 195}, "雙魚座聖衣": {"t": "samsara", "h": 220}};
  var NS = 'http://www.w3.org/2000/svg';
  var hsl = function (h, s, l, a) { return 'hsla(' + h + ',' + s + '%,' + l + '%,' + (a == null ? 1 : a) + ')'; };
  var THEME_HUE = { '烈焰': 22, '暗黑': 275, '雷神': 205, '冰霜': 190, '翠玉': 145, '血月': 355, '黃金': 45, '月銀': 225 };
  function wings(c1, c2, edge, span, cls) {
    var out = '';
    ['L', 'R'].forEach(function (sd) {
      var sg = sd === 'L' ? -1 : 1, g = '<g class="cf-wing cf-wing-' + sd + (cls ? ' ' + cls : '') + '">';
      for (var f = 0; f < 6; f++) { var ang = -70 + f * 22, len = (42 - f * 3) * span; g += '<path d="M50 52 q' + (sg * len * 0.5) + ' ' + (-len * 0.35 + ang * 0.1) + ' ' + (sg * len) + ' ' + (ang * 0.32) + ' q' + (-sg * 6) + ' 5 ' + (-sg * len) + ' ' + (-ang * 0.32 + 6) + 'Z" fill="' + (f % 2 ? c1 : c2) + '" stroke="' + edge + '" stroke-width=".4"/>'; }
      out += g + '</g>';
    });
    return out;
  }
  // viewBox 0 0 100 120：身體約在 x 30~70、腳底 y=108
  function kit(info) {
    var t = info.t, k = info.k, h = info.h != null ? info.h : THEME_HUE[k] || 45, back = '', front = '', i;
    if (t === 'mythic') {
      back += wings(hsl(h, 85, 60, 0.45), hsl(h, 90, 75, 0.35), hsl(h, 100, 80, 0.8), 0.8, 'cf-wing-small');
      if (k === '烈焰') {
        back += '<ellipse cx="50" cy="70" rx="30" ry="42" fill="url(#cfg-heat)" class="cf-pulse"/><g style="filter:blur(.5px)">';
        var FL = [[30, 66], [36, 50], [43, 40], [50, 34], [57, 42], [64, 52], [70, 68], [26, 84], [74, 82]];
        FL.forEach(function (q, j) { var x = q[0], top = q[1], wd = 4 + (j % 3); back += '<path class="cf-flame" style="animation-delay:' + (-j * 0.13) + 's;animation-duration:' + (0.55 + (j % 4) * 0.12) + 's" d="M' + (x - wd) + ' 108 C' + (x - wd - 2) + ' ' + (top + 30) + ' ' + (x - 2) + ' ' + (top + 12) + ' ' + (x + (j % 2 ? 2 : -2)) + ' ' + top + ' C' + (x + 3) + ' ' + (top + 14) + ' ' + (x + wd + 2) + ' ' + (top + 28) + ' ' + (x + wd) + ' 108Z" fill="url(#cfg-fire)"/>'; });
        back += '</g>';
        for (i = 0; i < 9; i++) front += '<circle class="cf-rise" style="animation-delay:' + (-i * 0.37) + 's" cx="' + (28 + (i * 37) % 46) + '" cy="104" r="' + (0.9 + (i % 3) * 0.4) + '" fill="#ffd27a"/>';
      } else if (k === '暗黑') {
        for (i = 0; i < 5; i++) back += '<ellipse class="cf-spin" style="animation-duration:' + (6 + i) + 's;animation-delay:' + (-i) + 's" cx="50" cy="' + (60 + i * 9) + '" rx="' + (26 + i * 2) + '" ry="7" fill="none" stroke="url(#cfg-dark)" stroke-width="' + (5 - i * 0.6) + '"/>';
        back += '<ellipse cx="50" cy="106" rx="30" ry="6" fill="' + hsl(275, 70, 18, 0.7) + '" class="cf-pulse"/>';
        front += '<circle class="cf-blink" cx="45" cy="34" r="0.9" fill="#d8b4fe"/><circle class="cf-blink" cx="55" cy="34" r="0.9" fill="#d8b4fe"/>';
      } else if (k === '雷神') {
        back += '<ellipse cx="50" cy="70" rx="30" ry="44" fill="url(#cfg-glow)" class="cf-pulse"/>';
        var bolts = ['M30 20 L38 44 L31 46 L42 74', 'M70 28 L62 52 L69 54 L58 86', 'M24 70 L36 82 L30 86 L40 104', 'M76 66 L64 80 L71 83 L60 102'];
        bolts.forEach(function (d, j) { front += '<path class="cf-bolt" style="animation-delay:' + (j * 0.31) + 's" d="' + d + '" fill="none" stroke="#e0f2fe" stroke-width="1.6" stroke-linejoin="bevel"/>'; });
      } else if (k === '冰霜') {
        back += '<ellipse cx="50" cy="106" rx="32" ry="7" fill="' + hsl(190, 90, 85, 0.35) + '" class="cf-pulse"/>';
        front += '<g class="cf-orbit">';
        for (i = 0; i < 6; i++) { var a = i * 60 * Math.PI / 180, cx = 50 + Math.cos(a) * 30, cy = 66 + Math.sin(a) * 10; front += '<path d="M' + cx + ' ' + (cy - 4) + ' L' + (cx + 2) + ' ' + cy + ' L' + cx + ' ' + (cy + 4) + ' L' + (cx - 2) + ' ' + cy + 'Z" fill="#e0fbff" stroke="#67e8f9" stroke-width=".5"/>'; }
        front += '</g>';
      } else if (k === '翠玉') {
        front += '<g class="cf-orbit" style="animation-duration:5s">';
        for (i = 0; i < 7; i++) { var b = i * 51 * Math.PI / 180, lx = 50 + Math.cos(b) * 28, ly = 72 + Math.sin(b) * 12 - i * 3; front += '<ellipse cx="' + lx + '" cy="' + ly + '" rx="2.6" ry="1.1" fill="' + hsl(140, 70, 55, 0.9) + '" transform="rotate(' + (i * 40) + ' ' + lx + ' ' + ly + ')"/>'; }
        front += '</g>'; back += '<ellipse cx="50" cy="106" rx="30" ry="6" fill="none" stroke="' + hsl(145, 80, 55, 0.6) + '" stroke-width="1.5" class="cf-pulse"/>';
      } else if (k === '血月') {
        back += '<circle cx="50" cy="34" r="24" fill="url(#cfg-moon)" class="cf-pulse"/><ellipse cx="50" cy="106" rx="34" ry="7" fill="' + hsl(355, 80, 30, 0.45) + '" class="cf-pulse"/>';
        for (i = 0; i < 5; i++) front += '<ellipse class="cf-fall" style="animation-delay:' + (-i * 0.5) + 's" cx="' + (32 + i * 9) + '" cy="40" rx=".7" ry="1.4" fill="#ef4444"/>';
      } else if (k === '黃金') {
        back += '<g class="cf-spin" style="animation-duration:14s">';
        for (i = 0; i < 12; i++) back += '<polygon points="50,62 ' + (50 + 4) + ',' + 4 + ' ' + (50 - 4) + ',' + 4 + '" fill="' + hsl(45, 100, 70, 0.22) + '" transform="rotate(' + (i * 30) + ' 50 62)"/>';
        back += '</g>';
        for (i = 0; i < 8; i++) front += '<path class="cf-twinkle" style="animation-delay:' + (-i * 0.4) + 's" d="M' + (26 + (i * 29) % 50) + ' ' + (30 + (i * 23) % 70) + ' l1 -3 l1 3 l3 1 l-3 1 l-1 3 l-1 -3 l-3 -1z" fill="#fff4c2"/>';
      } else {   // 月銀
        back += '<path d="M62 14 A20 20 0 1 0 62 54 A15 15 0 1 1 62 14Z" fill="' + hsl(225, 60, 88, 0.55) + '" class="cf-pulse"/>';
        for (i = 0; i < 8; i++) front += '<circle class="cf-rise" style="animation-delay:' + (-i * 0.45) + 's" cx="' + (27 + (i * 31) % 48) + '" cy="104" r="1" fill="#eef2ff"/>';
      }
    } else if (t === 'celestial') {
      var c1 = hsl(h, 70, 85, 0.75), c2 = hsl(48, 100, 92, 0.85);
      back += '<rect x="40" y="-40" width="20" height="150" fill="url(#cfg-pillar)" class="cf-pulse"/>';
      back += wings(c1, c2, hsl(48, 100, 80, 0.9), 1);
      front += '<ellipse cx="50" cy="12" rx="11" ry="3" fill="none" stroke="#fff3c4" stroke-width="1.4" class="cf-pulse"/>';
      for (i = 0; i < 6; i++) front += '<ellipse class="cf-fall" style="animation-delay:' + (-i * 0.6) + 's" cx="' + (26 + (i * 37) % 48) + '" cy="30" rx="1.6" ry=".7" fill="' + c1 + '"/>';
    } else if (t === 'spacetime') {
      var cc = hsl(h, 90, 70, 0.85);
      back += wings(hsl(h, 90, 70, 0.28), hsl((h + 40) % 360, 90, 80, 0.22), hsl(h, 100, 85, 0.9), 0.95, 'cf-wing-crystal');
      back += '<g transform="translate(50 106) scale(1 .32)"><g class="cf-spin" style="animation-duration:9s"><circle r="34" fill="none" stroke="' + cc + '" stroke-width="1.6"/><circle r="27" fill="none" stroke="' + cc + '" stroke-width=".8" stroke-dasharray="2 3"/>';
      for (i = 0; i < 12; i++) back += '<rect x="-.8" y="-34" width="1.6" height="' + (i % 3 ? 4 : 8) + '" fill="' + cc + '" transform="rotate(' + (i * 30) + ')"/>';
      back += '<line x1="0" y1="0" x2="0" y2="-24" stroke="#fff" stroke-width="1.4"/><line x1="0" y1="0" x2="16" y2="0" stroke="#fff" stroke-width="1.2"/></g></g>';
      for (i = 0; i < 6; i++) front += '<polygon class="cf-float" style="animation-delay:' + (-i * 0.7) + 's" points="' + (24 + (i * 41) % 52) + ',' + (30 + (i * 17) % 60) + ' ' + (27 + (i * 41) % 52) + ',' + (27 + (i * 17) % 60) + ' ' + (29 + (i * 41) % 52) + ',' + (32 + (i * 17) % 60) + '" fill="' + hsl(h, 80, 80, 0.8) + '" stroke="#fff" stroke-width=".3"/>';
    } else if (t === 'samsara') {
      var zc = hsl(h, 85, 65, 0.9);
      back += '<g transform="translate(50 106) scale(1 .3)"><g class="cf-spin" style="animation-duration:16s"><circle r="36" fill="none" stroke="#fcd34d" stroke-width="1.8"/><circle r="30" fill="none" stroke="' + zc + '" stroke-width="1"/>';
      for (i = 0; i < 12; i++) back += '<circle cx="0" cy="-33" r="2" fill="' + (i % 2 ? '#fde68a' : zc) + '" transform="rotate(' + (i * 30) + ')"/>';
      back += '</g></g><ellipse cx="50" cy="66" rx="34" ry="48" fill="url(#cfg-gold)" class="cf-pulse"/>';
      var pts = [[30, 30], [38, 22], [50, 26], [60, 18], [70, 28]];
      front += '<polyline class="cf-pulse" points="' + pts.map(function (p) { return p.join(','); }).join(' ') + '" fill="none" stroke="' + zc + '" stroke-width=".5"/>';
      pts.forEach(function (p, j) { front += '<circle class="cf-twinkle" style="animation-delay:' + (-j * 0.5) + 's" cx="' + p[0] + '" cy="' + p[1] + '" r="1.3" fill="#fffbe6"/>'; });
    }
    return { back: back, front: front, hue: h };
  }
  var DEFS = function (h) {
    return '<defs>' +
      '<linearGradient id="cfg-fire" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#b91c1c" stop-opacity=".0"/><stop offset=".12" stop-color="#ff4d1a" stop-opacity=".75"/><stop offset=".55" stop-color="#ffa53a" stop-opacity=".6"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="cfg-heat"><stop offset="0" stop-color="#ff8a3d" stop-opacity=".28"/><stop offset="1" stop-color="#ff4d1a" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="cfg-dark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1e0538" stop-opacity="0"/><stop offset=".5" stop-color="#7e22ce" stop-opacity=".75"/><stop offset="1" stop-color="#1e0538" stop-opacity="0"/></linearGradient>' +
      '<radialGradient id="cfg-glow"><stop offset="0" stop-color="#bae6fd" stop-opacity=".35"/><stop offset="1" stop-color="#0ea5e9" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="cfg-moon"><stop offset="0" stop-color="#fca5a5" stop-opacity=".85"/><stop offset=".7" stop-color="#b91c1c" stop-opacity=".55"/><stop offset="1" stop-color="#7f1d1d" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="cfg-gold"><stop offset="0" stop-color="#fde68a" stop-opacity=".22"/><stop offset="1" stop-color="#f59e0b" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="cfg-pillar" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fffbeb" stop-opacity="0"/><stop offset=".5" stop-color="#fffbeb" stop-opacity=".35"/><stop offset="1" stop-color="#fffbeb" stop-opacity="0"/></linearGradient>' +
      '</defs>';
  };
  var css = document.createElement('style'); css.id = 'afk-card-fx-style';
  css.textContent = [
    '.afk-cfx{position:absolute;pointer-events:none;overflow:visible}',
    '.afk-cfx svg{width:100%;height:100%;overflow:visible;display:block}',
    '.afk-cfx-back{z-index:0}.afk-cfx-front{z-index:4}',
    '.afk-cfx *{transform-box:fill-box;transform-origin:center}',
    '.cf-flame{transform-origin:bottom;animation:cf-flick .7s ease-in-out infinite alternate}',
    '@keyframes cf-flick{0%{transform:scaleY(.75) skewX(-4deg);opacity:.65}100%{transform:scaleY(1.12) skewX(4deg);opacity:1}}',
    '.cf-rise{animation:cf-rise 2.4s linear infinite}@keyframes cf-rise{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(-80px);opacity:0}}',
    '.cf-fall{animation:cf-fall 3s linear infinite}@keyframes cf-fall{0%{transform:translateY(-10px) rotate(0);opacity:0}20%{opacity:1}100%{transform:translateY(70px) rotate(160deg);opacity:0}}',
    '.cf-spin{transform-box:view-box;transform-origin:50px 62px;animation:cf-spin 8s linear infinite}g[transform] > .cf-spin{transform-origin:0 0;transform-box:view-box}',
    '@keyframes cf-spin{to{transform:rotate(360deg)}}',
    '.cf-orbit{transform-box:view-box;transform-origin:50px 68px;animation:cf-orbit 4s linear infinite}@keyframes cf-orbit{0%{transform:rotateY(0) rotate(0)}100%{transform:rotate(360deg)}}',
    '.cf-pulse{animation:cf-pulse 2.6s ease-in-out infinite}@keyframes cf-pulse{0%,100%{opacity:.55}50%{opacity:1}}',
    '.cf-blink{animation:cf-blink 3s steps(1) infinite}@keyframes cf-blink{0%,90%{opacity:1}95%{opacity:0}}',
    '.cf-bolt{opacity:0;filter:drop-shadow(0 0 2px #38bdf8);animation:cf-bolt 1.3s steps(1) infinite}@keyframes cf-bolt{0%{opacity:1}8%{opacity:.2}12%{opacity:1}20%,100%{opacity:0}}',
    '.cf-twinkle{animation:cf-tw 1.8s ease-in-out infinite}@keyframes cf-tw{0%,100%{opacity:.2;transform:scale(.6)}50%{opacity:1;transform:scale(1.2)}}',
    '.cf-float{animation:cf-float 3.2s ease-in-out infinite}@keyframes cf-float{0%,100%{transform:translateY(0) rotate(0);opacity:.5}50%{transform:translateY(-6px) rotate(180deg);opacity:1}}',
    '.cf-wing{transform-box:view-box;animation:cf-flap 2.4s ease-in-out infinite}.cf-wing-crystal{animation-duration:3.4s;filter:drop-shadow(0 0 2px rgba(255,255,255,.5))}.cf-wing-small{animation-duration:1.8s}.cf-wing-L{transform-origin:50px 52px}.cf-wing-R{transform-origin:50px 52px;animation-delay:0s}',
    '@keyframes cf-flap{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.82) translateY(2px)}}',
    '.afk-card-aura-downed .afk-cfx{opacity:.15}.afk-card-aura-downed .afk-cfx *{animation:none!important}',
    'body.afk-no-glow .afk-cfx{display:none}',
    'body.afk-no-animation .afk-cfx *,body.afk-card-background .afk-cfx *{animation-play-state:paused!important}',
    '@media(prefers-reduced-motion:reduce){.afk-cfx *{animation:none!important}}'
  ].join('\n');
  document.head.appendChild(css);
  function clear(el) { el.querySelectorAll(':scope > .afk-cfx').forEach(function (n) { n.remove(); }); el.removeAttribute('data-cfx'); }
  W.__afkCardFx = function (el, actor, f, tier, geometry, down) {
    if (!el) return;
    if (!tier || tier === 'diamond' || tier === 'mythic' || (T && !T.enabled('card-aura'))) { clear(el); return; }   // 神話只換色，不疊特效（玩家 2026-10-26）
    var info = MAP[f && f.n] || MAP[f && f.n && f.n.replace(/^輪迴・/, '')];
    if (!info) { clear(el); return; }
    if (!geometry) return;
    var bh = geometry.height / 1.35, w = Math.round(bh * 1.25), hgt = Math.round(bh * 1.5);
    // 11-16（Ping）：匣之聖衣多一層金色光環（腳下大金環＋往上飄的金色光點＋全身金光）
    var casket = false; try { casket = tier === 'samsara' && !!(W.__afkT3Opened && W.__afkT3Opened(actor) && W.__afkHolyClothForm && W.__afkHolyClothForm(actor, f.n)); } catch (e) {}
    var key = f.n + '|' + w + 'x' + hgt + (casket ? '|casket' : '');
    if (el.getAttribute('data-cfx') !== key) {
      clear(el); el.setAttribute('data-cfx', key);
      var k = kit(info);
      if (casket) {
        k.back = '<ellipse cx="50" cy="62" rx="44" ry="58" fill="url(#cfg-gold)" class="cf-pulse"/><ellipse cx="50" cy="62" rx="40" ry="54" fill="url(#cfg-gold)" class="cf-pulse" style="animation-delay:-1s"/>'
          + '<g transform="translate(50 106) scale(1 .3)"><g class="cf-spin" style="animation-duration:11s;animation-direction:reverse"><circle r="44" fill="none" stroke="#fbbf24" stroke-width="2.4"/><circle r="40" fill="none" stroke="#fde68a" stroke-width=".8" stroke-dasharray="3 3"/></g></g>' + k.back;
        for (var ci = 0; ci < 10; ci++) k.front += '<circle class="cf-float" style="animation-delay:' + (-ci * 0.45) + 's" cx="' + (22 + (ci * 37) % 56) + '" cy="' + (40 + (ci * 23) % 60) + '" r="' + (ci % 3 ? 1 : 1.6) + '" fill="#fde68a"/>';
      }
      ['back', 'front'].forEach(function (layer) {
        if (!k[layer]) return;
        var span = document.createElement('span'); span.className = 'afk-cfx afk-cfx-' + layer; span.setAttribute('aria-hidden', 'true');
        span.innerHTML = '<svg xmlns="' + NS + '" viewBox="0 0 100 120" preserveAspectRatio="none">' + DEFS(k.hue) + k[layer] + '</svg>';
        if (layer === 'back') el.prepend(span); else el.appendChild(span);
      });
    }
    var cx = geometry.hx != null ? geometry.hx : geometry.left;
    el.querySelectorAll(':scope > .afk-cfx').forEach(function (s) {
      s.style.width = w + 'px'; s.style.height = hgt + 'px';
      s.style.left = Math.round(cx - w / 2) + 'px';
      s.style.bottom = Math.round(geometry.bottom - hgt * (12 / 120)) + 'px';
    });
  };
  // 卡片說明加上外觀造型（參照月畔天堂的變身卡設計）
  var addLook = function () { try {
    var A = W.AFK_CARD_ASCENSION;
    if (A && A.catalog) ['mythic', 'celestial', 'spacetime', 'samsara'].forEach(function (t) { (A.catalog[t] || []).forEach(function (row) { var info = MAP[row.n]; if (info && info.look && row.desc && row.desc.indexOf('外觀造型：') < 0) row.desc += ' 外觀造型：' + info.look + '。'; }); });
  } catch (e) {} };
  addLook(); W.addEventListener('load', addLook);
  W.__afkClothBaked = true;   // 聖衣的星座背翼已畫進圖檔（scripts/forge-style.py bake_wings），不再即時疊一層
  W.__afkCardFxMap = MAP;
  console.log('[AFK-card-fx] 已啟用：高階變身動態特效 ' + Object.keys(MAP).length + ' 種');
})();

}catch(e){try{console.error("[pack] afk-card-fx.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-quickjunk.js */
/* ==========================================================================
 * afk-quickjunk.js — 快速廢品：依部位與強化值批次勾選（玩家 2026-10-26）
 *
 * 武器／防具分頁按「🗑️ 快速廢品」後，表頭多一列條件：
 *   部位：全部、全部防具、全部飾品、單一部位（頭盔、盔甲、斗篷…／單手劍、弓…）
 *   強化：不限、+0 以下、+1 以下 … +15 以下
 *   保護：遺物、祝福／屬性／遠古（預設勾選＝不會被選到）
 *   「勾選符合」把符合條件的加進勾選；「只勾符合」清掉其他、只留符合的。最後照原本按「確認」標成廢品。
 * 道具分頁（2026-10-27）：依種類勾選——卡片、材料、藥水、增益道具、卷軸、技能書、任務物品、其他。
 * 條件記在角色上（player.qjFilter），下次打開沿用。
 * ========================================================================== */
(function () {
  'use strict';
  if (typeof window.buildQuickHeader !== 'function' || typeof quickJunk === 'undefined') { console.warn('[AFK-quickjunk] 找不到快速廢品，略過'); return; }
  var CATS = (typeof EQUIP_CATEGORIES !== 'undefined') ? EQUIP_CATEGORIES : [];
  var GROUP_OPTS = {
    wpn: [['all', '全部武器']].concat(CATS.filter(function (c) { return c.group === '武器'; }).map(function (c) { return ['cat:' + c.key, c.name]; })),
    arm: [['all', '全部防具＋飾品'], ['g:防具', '全部防具'], ['g:飾品', '全部飾品']].concat(CATS.filter(function (c) { return c.group !== '武器' && c.key !== 'pet' && c.key !== 'doll'; }).map(function (c) { return ['cat:' + c.key, c.name]; }))
  };
  // 道具分頁（玩家 2026-10-27）：依種類勾選——卡片、材料、藥水、增益道具、卷軸、技能書、任務物品、其他
  var ICAT = [['card', '卡片'], ['mat', '材料'], ['pot', '藥水'], ['buff', '增益道具'], ['scroll', '卷軸'], ['book', '技能書'], ['quest', '任務物品'], ['other', '其他']];
  GROUP_OPTS.item = [['all', '全部道具']].concat(ICAT.map(function (c) { return ['ic:' + c[0], c[1]]; }));
  var itemCat = function (d, id) {
    var n = String(d.n || ''), e = String(d.eff || ''), t = d.type; id = String(id || '');
    if (d.card || /pcard|card/.test(e) || /(白金|金|銀|銅)?卡(片)?$|卡碎片/.test(n)) return 'card';
    if (t === 'quest' || d.quest || d.questItem || /^quest_/.test(id) || /戒指$|鑰匙|日記|支配符|護身符|圖騰|爪子|的角$|徽印|軍團印記|水晶球/.test(n)) return 'quest';
    if (/^(mat_|new_item_)/.test(id) && !/藥水|卷軸/.test(n)) return 'mat';
    if (d.ttmiBuff || d.ttmiAction === 'buff' || d.ttmiHaste || /料理|餅乾|蛋糕|加速|勇敢|慎重|強化藥水|經驗/.test(n) && t !== 'scroll') return 'buff';
    if (t === 'pot' || d.ttmiAction === 'heal' || /藥水|體力恢復劑|汁$|妙藥/.test(n)) return 'pot';
    if (t === 'scroll' || /卷軸|捲軸|傳送符/.test(n)) return 'scroll';
    if (t === 'skillbk' || t === 'book' || /魔法書|技能書|記憶水晶|精靈水晶|之書$/.test(n)) return 'book';
    if (t === 'etc' || t === 'mat' || t === 'gem' || d.ttmiJunk || /之骨|之皮|之牙|之角|之心|之血|碎片|礦石|寶石|結晶|金屬|皮革|木材|布料|鱗|羽毛|氣息|鑽石|魔石|米索莉|粉末|灰燼|之核|精靈玉/.test(n)) return 'mat';
    return 'other';
  };
  var GROUP_OF = {}; CATS.forEach(function (c) { GROUP_OF[c.key] = c.group; });
  var filt = function (type) {
    var p = player; p.qjFilter = p.qjFilter || {};
    var f = p.qjFilter[type] || (p.qjFilter[type] = { part: 'all', en: -1, relic: true, rare: true });
    // 2026-10-27：保護詞綴拆細（玩家：可以選遠古裡的不朽、永恆…，也能選祝福的等級）。舊的「保護祝福／屬性／遠古」一鍵對應全部勾或全部不勾
    if (!f.keep) { var all = f.rare !== false; f.keep = {}; KEEP.forEach(function (k) { f.keep[k[0]] = all; }); }
    KEEP.forEach(function (k) { if (f.keep[k[0]] === undefined) f.keep[k[0]] = true; });   // 後來加的詞綴預設保護
    return f;
  };
  var KEEP = [['anc', '遠古', 'c-ancient'], ['eternal', '永恆', 'c-eternal'], ['immortal', '不朽', 'c-immortal'], ['primordial', '太初', 'c-primordial'], ['anc2', '覺醒的（遠古系二階）', 'c-ancient'], ['anc3', '創世的（遠古系三階）', 'c-ancient'],
    ['bless1', '祝福的', 'c-blessed'], ['bless2', '昇華的祝福', ''], ['bless3', '至高的祝福', ''], ['attr', '屬性', ''],
    // 2026-10-27：龍紋賦予的詞綴也能選（龍紋師 艾格尼絲）
    ['will', '不屈者意志', 'text-rose-300'], ['dmark', '龍的印記', 'text-amber-300'], ['dscar', '龍的傷痕', 'text-amber-300'], ['tree', '神樹者的讚禮', 'text-green-300'], ['dres', '闇龍的抵抗者', 'text-violet-300']];
  var kept = function (f, i) {
    var k = f.keep || {};
    if (i.anc && k[i.anc === true ? 'anc' : i.anc] !== false && k[i.anc === true ? 'anc' : i.anc] !== undefined) return true;
    if (i.anc && i.ancLv > 1 && k['anc' + Math.min(3, Number(i.ancLv) || 1)]) return true;
    if (i.bless === true && k['bless' + Math.max(1, Math.min(3, Number(i.blessLv) || 1))]) return true;
    if (i.attr && k.attr) return true;
    if ((i.will && k.will) || (i.dmark && k.dmark) || (i.dscar && k.dscar) || (i.tree && k.tree) || (i.dres && k.dres)) return true;
    return false;
  };
  var catOf = function (i, d) { try { return equipCatKey(i.id, d); } catch (e) { return ''; } };
  var match = function (type, i) {
    var d = DB.items[i.id], f = filt(type);
    if (!_qjCanSelect(d, i, type)) return false;
    if (type === 'item') return f.part === 'all' || f.part === 'ic:' + itemCat(d, i.id);
    if (f.en >= 0 && (Number(i.en) || 0) > f.en) return false;
    if (f.relic && (d.relic || (typeof isRelic === 'function' && isRelic(d)))) return false;
    if (kept(f, i)) return false;
    if (f.part === 'all') return true;
    var ck = catOf(i, d);
    if (f.part.indexOf('g:') === 0) return GROUP_OF[ck] === f.part.slice(2);
    if (f.part.indexOf('cat:') === 0) return ck === f.part.slice(4);
    return true;
  };
  window.qjFilterSet = function (type, key, val) {
    var f = filt(type);
    if (key === 'en') f.en = Number(val); else if (key === 'part') f.part = String(val); else if (key.indexOf('keep:') === 0) { f.keep[key.slice(5)] = !!val; keepOpen[type] = true; window.qjFilterApply(type, true); return; }   // 改保護＝立刻重勾（玩家 2026-10-27：勾了保護卻沒反應）
    else f[key] = !!val;   // 11-17 修：這行原本被上一行的註解吃掉，「保護遺物」取消勾選沒作用（遺物永遠被保護）
    var n = _qjEligibleItems(type).filter(function (i) { return match(type, i); }).length;
    var el = document.getElementById('qjf-count-' + type); if (el) el.textContent = '符合 ' + n + ' 件';
  };
  window.qjFilterApply = function (type, only) {
    var st = quickJunk[type]; if (!st || !st.active) return;
    if (only) st.sel = {};
    var n = 0;
    _qjEligibleItems(type).forEach(function (i) { if (match(type, i)) { if (!st.sel[i.uid]) n++; st.sel[i.uid] = true; } });
    try { logSys('<span class="text-amber-300">快速廢品：依條件勾選 ' + n + ' 件' + (only ? '（只留符合的）' : '') + '，按「確認」才會標成廢品。</span>'); } catch (e) {}
    renderTabs(true);
  };
  var keepOpen = {};
  var keepSum = function (f) { var on = KEEP.filter(function (k) { return f.keep[k[0]]; }); return on.length === KEEP.length ? '全部' : on.length ? on.map(function (k) { return k[1]; }).join('、') : '不保護'; };
  var oHdr = window.buildQuickHeader;
  window.buildQuickHeader = function (type) {
    var hdr = oHdr.apply(this, arguments);
    try {
      if ((type !== 'wpn' && type !== 'arm' && type !== 'item') || !quickJunk[type] || !quickJunk[type].active || (quickEnh && quickEnh[type] && quickEnh[type].active)) return hdr;
      var f = filt(type), opts = GROUP_OPTS[type] || [['all', '全部']];
      var n = _qjEligibleItems(type).filter(function (i) { return match(type, i); }).length;
      var enOpts = '<option value="-1"' + (f.en < 0 ? ' selected' : '') + '>強化不限</option>';
      for (var k = 0; k <= 15; k++) enOpts += '<option value="' + k + '"' + (f.en === k ? ' selected' : '') + '>+' + k + ' 以下</option>';
      var sel = 'class="bg-slate-900 border border-slate-600 rounded px-1 py-1 text-xs text-slate-100"';
      var row = document.createElement('div');
      row.className = 'afk-qj-row mt-1 flex flex-wrap items-center gap-1 bg-slate-900/70 border border-amber-900/60 rounded p-1 text-xs text-slate-200';
      var partSel = '<select ' + sel + ' onchange="qjFilterSet(\'' + type + '\',\'part\',this.value)">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (f.part === o[0] ? ' selected' : '') + '>' + o[1] + (type === 'item' && o[0] !== 'all' ? '（' + _qjEligibleItems(type).filter(function (i) { return 'ic:' + itemCat(DB.items[i.id], i.id) === o[0]; }).length + '）' : '') + '</option>'; }).join('') + '</select>';
      var btns = '<span id="qjf-count-' + type + '" class="text-amber-300 ml-auto whitespace-nowrap">符合 ' + n + ' 件</span>'
        + '<button onclick="qjFilterApply(\'' + type + '\',false)" class="btn border-amber-600 bg-amber-800 hover:bg-amber-700 px-2 py-1 text-xs font-bold text-amber-100 rounded">勾選符合</button>'
        + '<button onclick="qjFilterApply(\'' + type + '\',true)" class="btn border-amber-700 bg-amber-900 hover:bg-amber-800 px-2 py-1 text-xs font-bold text-amber-100 rounded">只勾符合</button>';
      if (type === 'item') { if (f.part !== 'all' && f.part.indexOf('ic:') !== 0) f.part = 'all'; row.innerHTML = partSel + btns; hdr.appendChild(row); return hdr; }
      row.innerHTML = partSel
        + '<select ' + sel + ' onchange="qjFilterSet(\'' + type + '\',\'en\',this.value)">' + enOpts + '</select>'
        + '<label class="flex items-center gap-1 whitespace-nowrap"><input type="checkbox"' + (f.relic ? ' checked' : '') + ' onchange="qjFilterSet(\'' + type + '\',\'relic\',this.checked)">保護遺物</label>'
        + '<details class="relative" style="max-width:100%;min-width:0"' + (keepOpen[type] ? ' open' : '') + ' ontoggle="window.__qjKeepToggle(\'' + type + '\',this.open)"><summary class="cursor-pointer select-none bg-slate-800 border border-slate-600 rounded px-2 py-1 whitespace-nowrap" style="overflow:hidden;text-overflow:ellipsis;max-width:100%">保護詞綴：<span id="qjf-keepsum-' + type + '">' + keepSum(f) + '</span> ▾</summary>'
        + '<div class="mt-1 p-2 bg-slate-900 border border-amber-800 rounded shadow-lg grid gap-1" style="grid-template-columns:repeat(2,minmax(0,max-content));column-gap:14px;max-width:100%">'
        + KEEP.map(function (k) { return '<label class="flex items-center gap-1 whitespace-nowrap"><input type="checkbox"' + (f.keep[k[0]] ? ' checked' : '') + ' onchange="qjFilterSet(\'' + type + '\',\'keep:' + k[0] + '\',this.checked)"><span class="' + k[2] + '"' + (k[0] === 'bless2' ? ' style="color:#fbbf24"' : k[0] === 'bless3' ? ' style="color:#fde047"' : '') + '>' + k[1] + '</span></label>'; }).join('')
        + '<div class="col-span-2 text-slate-400" style="grid-column:1/-1;white-space:normal">打勾＝有這個詞綴的不會被勾成廢品；改了會立刻重新勾選（只勾符合的）</div></div></details>'
        + btns;
      hdr.appendChild(row);
    } catch (e) {}
    return hdr;
  };
  window.__qjKeepToggle = function (type, open) { keepOpen[type] = !!open; };
  window.__afkQuickJunk = { match: match, filt: filt, itemCat: itemCat, itemCats: ICAT };
  console.log('[AFK-quickjunk] 已啟用：快速廢品依部位／強化值勾選');
})();

}catch(e){try{console.error("[pack] afk-quickjunk.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-itemguard.js */
/* ============================================================================
 * afk-itemguard.js — 🛡 物品保護：依詞條鎖定「不能賣」「不能存倉庫」（玩家 2026-10-29）
 *
 * 玩家：快速廢品、倉庫可以篩選詞條，鎖定哪些可以賣、可以放倉庫，哪些不行；自動販賣一起翻新——快速廢品有的功能，自動販賣跟倉庫都要有。
 *
 *   ‧詞條清單（三邊共用，window.__afkItemGuard.AFFIX／has）：
 *       祝福的（任一階）、昇華的祝福、至高的祝福、屬性、遠古系（任一）、永恆、不朽、太初、覺醒的、創世的、
 *       不屈者意志、龍的印記、龍的傷痕、神樹者的讚禮、闇龍的抵抗者、套裝效果、傳說、遺物、符文孔、已鑲符文、刻印／印記（2026-11-04：預設勾「不能賣」）、箭矢與箭矢袋
 *       （箭矢與箭矢袋：預設勾「不能賣」「不能存」，2026-10-30 20:43）
 *     另外各有一個「強化 +N 以上」。
 *   ‧保護設定記在角色上（player.itemGuard），三欄各自勾：
 *       自動廢品（2026-10-29 15:40）：自動販賣開著時，有這個詞條（或強化 +N 以下）的就自動標成廢品，照自動販賣的等待秒數賣；不能賣的優先、個別例外「永遠保留」優先
 *       不能賣：手動販賣、快速廢品勾選、標成廢品、自動販賣（含預覽）、一鍵賣出都會跳過
 *       不能存：單件存入、一鍵存入、條件存入、存入目前顯示、批次存入都會跳過
 *     預設都不勾（不改變原本行為）。
 *   ‧打開的地方：快速廢品條件列、自動販賣規則視窗、倉庫的條件存入列，都有「🛡 物品保護」按鈕。
 *   ‧自動販賣另外補上快速廢品的「部位」：裝備可以只賣勾選的部位（預設全部勾）。
 *   ‧倉庫條件存入的「詞條」改成完整清單（原本只有祝福、屬性、遠古三個）。
 *
 * 不改核心：只包 window 上的函式；批次存入（afk-whbatch）與條件存入（afk-whfilter）呼叫 __afkItemGuard.blocked。
 * 擋法：要擋的物品在那一次操作期間暫時當成「鎖定」（核心本來就跳過鎖定物品），操作結束立刻還原；存檔時不會把暫時鎖寫進去。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'itemguard', name: '物品保護（依詞條不能賣／不能存）', group: '遊戲介面',
    desc: '依詞條（祝福、遠古系、龍紋、套裝、傳說、遺物、符文孔…）或強化值，設定哪些物品不能賣、不能存倉庫；自動販賣也能只賣指定部位' });
  if (T && !T.enabled('itemguard')) return;
  if (typeof DB === 'undefined' || !DB.items) return;

  var AFFIX = [
    ['bless', '祝福的（任一階）', '#fcd34d'], ['bless2', '昇華的祝福', '#fbbf24'], ['bless3', '至高的祝福', '#fde047'], ['attr', '屬性', '#7dd3fc'],
    ['anc', '遠古系（任一）', '#c4b5fd'], ['eternal', '永恆', '#a5b4fc'], ['immortal', '不朽', '#f0abfc'], ['primordial', '太初', '#fda4af'], ['anc2', '覺醒的（遠古系二階）', '#c4b5fd'], ['anc3', '創世的（遠古系三階）', '#ddd6fe'],
    ['will', '不屈者意志', '#fda4af'], ['dmark', '龍的印記', '#fcd34d'], ['dscar', '龍的傷痕', '#fcd34d'], ['tree', '神樹者的讚禮', '#86efac'], ['dres', '闇龍的抵抗者', '#c4b5fd'],
    ['set', '套裝效果', '#5eead4'], ['legend', '傳說', '#fb923c'], ['relic', '遺物', '#facc15'], ['socket', '符文孔', '#a78bfa'], ['rune', '已鑲符文', '#e9d5ff'], ['carve', '刻印／印記', '#fdba74'], ['arrow', '箭矢與箭矢袋', '#fde68a']
  ];
  var has = function (i, k) {
    if (!i) return false;
    var d = DB.items[i.id] || {};
    switch (k) {
      case 'bless': return i.bless === true;
      case 'bless2': return i.bless === true && Number(i.blessLv) === 2;
      case 'bless3': return i.bless === true && Number(i.blessLv) === 3;
      case 'attr': return !!i.attr;
      case 'anc': return !!i.anc;
      case 'eternal': case 'immortal': case 'primordial': return i.anc === k;
      case 'anc2': return !!i.anc && Number(i.ancLv) === 2;
      case 'anc3': return !!i.anc && Number(i.ancLv) === 3;
      case 'will': case 'dmark': case 'dscar': case 'tree': case 'dres': return !!i[k];
      case 'set': return !!i.seteff;
      case 'legend': return !!d.legend;
      case 'relic': return !!(d.relic || (typeof isRelic === 'function' && isRelic(d)));
      case 'socket': return Array.isArray(i.sockets) && i.sockets.length > 0;
      case 'rune': return Array.isArray(i.sockets) && i.sockets.some(Boolean);
      case 'carve': return !!(i.afkCarve && i.afkCarve.k);
      case 'arrow': return !!(d.isArrow || d.eff === 'afk_arrowbag' || /^afk_arw/.test(String(i.id)));
    }
    return false;
  };
  var NAME = {}; AFFIX.forEach(function (a) { NAME[a[0]] = a[1]; });
  var P = function () { return (typeof player !== 'undefined' && player && Array.isArray(player.inv)) ? player : null; };
  var cfg = function () {
    var p = P(); if (!p) return { sell: {}, store: {}, junk: {}, sellEn: -1, storeEn: -1, junkEn: -1 };
    var g = p.itemGuard || (p.itemGuard = {});
    if (!g.sell || typeof g.sell !== 'object') g.sell = {};
    if (!g.store || typeof g.store !== 'object') g.store = {};
    if (!g.junk || typeof g.junk !== 'object') g.junk = {};   // 自動廢品（2026-10-29 15:40）：有這個詞條就自動標成廢品（不能賣的優先）
    if (g.sellEn == null) g.sellEn = -1; if (g.storeEn == null) g.storeEn = -1; if (g.junkEn == null) g.junkEn = -1;
    if (!g.arrowInit) { g.arrowInit = 1; g.sell.arrow = true; g.store.arrow = true; }
    if (!g.carveInit) { g.carveInit = 1; g.sell.carve = true; }   // 刻印／印記：預設不能賣（玩家 2026-11-04；可以在 🛡 物品保護取消）   // 箭矢與箭矢袋：預設不能賣、不能（批次）存（玩家 2026-10-30 20:43；可以在 🛡 物品保護取消）
    return g;
  };
  // 為什麼被擋（字串）；沒擋＝''
  var why = function (i, kind) {
    if (!i || !DB.items[i.id]) return '';
    var g = cfg(), set = kind === 'store' ? g.store : kind === 'junk' ? g.junk : g.sell, en = Number(kind === 'store' ? g.storeEn : kind === 'junk' ? g.junkEn : g.sellEn);
    for (var n = 0; n < AFFIX.length; n++) { var k = AFFIX[n][0]; if (set[k] && has(i, k)) return NAME[k]; }
    var d = DB.items[i.id];
    if (en >= 0 && (d.type === 'wpn' || d.type === 'arm' || d.type === 'acc') && (kind === 'junk' ? (Number(i.en) || 0) <= en : (Number(i.en) || 0) >= en)) return (kind === 'junk' ? '+' + en + ' 以下' : '+' + en + ' 以上');
    return '';
  };
  var blocked = function (i, kind) { return !!why(i, kind); };
  var count = function (kind) { var g = cfg(), set = kind === 'store' ? g.store : kind === 'junk' ? g.junk : g.sell; return Object.keys(set).filter(function (k) { return set[k]; }).length + (Number(kind === 'store' ? g.storeEn : kind === 'junk' ? g.junkEn : g.sellEn) >= 0 ? 1 : 0); };
  // 自動廢品：有勾的詞條、沒被「不能賣」擋、不是鎖定／不可賣／玩家手動取消過的
  var autoJunk = function (i) { var d = i && DB.items[i.id]; return !!(d && !i.lock && !d.noSell && !d.noJunk && !i._userKeep && !blocked(i, 'sell') && why(i, 'junk')); };

  // ── 暫時鎖定：操作期間把要擋的物品當成鎖定（核心各處本來就跳過鎖定物品），結束還原 ──
  var tmp = [];
  var lockOn = function (kind, list) {
    (list || (P() ? P().inv : [])).forEach(function (i) { if (i && !i.lock && blocked(i, kind)) { i.lock = true; i._igTmp = 1; if (kind === 'sell' && i.junk) { i._igJunk = 1; } tmp.push(i); } });
  };
  var unTmp = function (i) { if (i && i._igTmp) { i.lock = false; delete i._igTmp; } if (i && i._igJunk) delete i._igJunk; };
  // 交易失敗時核心會用深拷貝還原背包（whTxnRestore）→ 物件換了一批，所以結束時也掃一次現在的背包
  var lockOff = function () { var a = tmp; tmp = []; a.forEach(unTmp); var p = P(); if (p) p.inv.forEach(unTmp); };
  var guarded = function (kind, fn, listFn) {
    return function () {
      if (tmp.length) return fn.apply(this, arguments);   // 巢狀呼叫：外層已經鎖了
      lockOn(kind, listFn ? listFn() : null);
      try { return fn.apply(this, arguments); } finally { lockOff(); }
    };
  };
  // 存檔時不把暫時鎖寫進去
  if (typeof W.saveGame === 'function') {
    var oSave = W.saveGame;
    W.saveGame = function () {
      if (!tmp.length) return oSave.apply(this, arguments);
      var p = P(), a = (p ? p.inv : []).filter(function (i) { return i && i._igTmp; }).concat(tmp);
      a.forEach(function (i) { if (i._igTmp) { i.lock = false; delete i._igTmp; i._igRe = 1; } });
      try { return oSave.apply(this, arguments); } finally { a.forEach(function (i) { if (i._igRe) { delete i._igRe; i.lock = true; i._igTmp = 1; } }); }
    };
  }

  // ── 販賣 ──
  var say = function (h) { try { logSys(h); } catch (e) {} };
  if (typeof W.sellItem === 'function') {
    var oSell = W.sellItem;
    W.sellItem = function (uid) {
      var p = P(), it = p && p.inv.find(function (x) { return x.uid === uid; }), w = it && why(it, 'sell');
      if (w) { say('<span class="text-amber-300">🛡 物品保護：這件有「' + w + '」，設定成不能賣（要賣請先到 🛡 物品保護 取消勾選）。</span>'); return; }
      return oSell.apply(this, arguments);
    };
  }
  if (typeof W._qjCanSelect === 'function') {
    var oCan = W._qjCanSelect;
    W._qjCanSelect = function (d, i) { return oCan.apply(this, arguments) && !blocked(i, 'sell'); };
  }
  if (typeof W.toggleJunk === 'function') {
    var oTJ = W.toggleJunk;
    W.toggleJunk = function (uid) {
      var p = P(), it = p && p.inv.find(function (x) { return x.uid === uid; }), w = it && !it.junk && why(it, 'sell');
      if (w) { say('<span class="text-amber-300">🛡 物品保護：這件有「' + w + '」，設定成不能賣，不能標成廢品。</span>'); return; }
      return oTJ.apply(this, arguments);
    };
  }
  if (typeof W._autoSellDecision === 'function') {
    var oDec = W._autoSellDecision;
    W._autoSellDecision = function (i, r) {
      if (blocked(i, 'sell')) return { sell: false };
      var rr = r || (typeof getAutoSellRules === 'function' ? getAutoSellRules() : null), d = i && DB.items[i.id];
      if (rr && rr.overrides && rr.overrides[i.id] !== 'keep' && autoJunk(i)) return { sell: true, qty: Number(i.cnt) || 1 };
      if (rr && rr.parts && d && typeof _asEquipType === 'function' && _asEquipType(d)) {
        var ck = ''; try { ck = equipCatKey(i.id, d); } catch (e) {}
        if (ck && rr.parts[ck] === false) return { sell: false };
      }
      return oDec.apply(this, arguments);
    };
  }
  if (typeof W.autoSellJunk === 'function') W.autoSellJunk = guarded('sell', W.autoSellJunk);
  // 被保護的物品身上的廢品標記清掉（設定改了之後、或之前就標著的）
  var clearJunk = function () { var p = P(); if (!p) return 0; var n = 0; p.inv.forEach(function (i) { if (i.junk && blocked(i, 'sell')) { i.junk = false; delete i.junkSince; delete i._autoSellQty; i._ruleJunk = false; n++; } }); return n; };

  // ── 倉庫 ──
  if (typeof W.whDeposit === 'function') {
    var oDep = W.whDeposit;
    W.whDeposit = function (uid) {
      var p = P(), it = p && p.inv.find(function (x) { return x.uid === uid; }), w = it && why(it, 'store');
      if (w === '箭矢與箭矢袋') w = '';   // 箭矢：只擋批次存入，單件自己存照常
      if (w) { say('<span class="text-amber-300">🛡 物品保護：這件有「' + w + '」，設定成不能存倉庫。</span>'); return; }
      return oDep.apply(this, arguments);
    };
  }
  ['whOneClickDeposit', 'whDepositShown'].forEach(function (fn) { if (typeof W[fn] === 'function') W[fn] = guarded('store', W[fn]); });

  // ── 自動販賣規則視窗：部位（比照快速廢品）＋物品保護按鈕 ──
  var CATS = (typeof EQUIP_CATEGORIES !== 'undefined') ? EQUIP_CATEGORIES.filter(function (c) { return c.key !== 'pet' && c.key !== 'doll'; }) : [];
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  if (typeof W.openAutoSellRules === 'function') {
    var oOpen = W.openAutoSellRules;
    W.openAutoSellRules = function () {
      var r0 = oOpen.apply(this, arguments);
      try {
        var box = document.querySelector('#autosell-rule-modal .as-box'), secs = box && box.querySelectorAll('.as-sec');
        if (box && secs && secs.length >= 2 && !document.getElementById('as-ig-sec')) {
          var r = getAutoSellRules(), parts = r.parts || {};
          var groups = {}; CATS.forEach(function (c) { (groups[c.group] = groups[c.group] || []).push(c); });
          var html = '<div class="as-title">部位（比照快速廢品）與物品保護</div>'
            + '<div class="as-help">裝備只會賣勾選的部位（上面的武器／防具／飾品還是要先打開）。</div>'
            + Object.keys(groups).map(function (g) {
              return '<div style="margin:4px 0"><b style="color:#fbbf24">' + esc(g) + '</b>　<button type="button" data-ig-all="' + esc(g) + '" style="font-size:12px">全選</button> <button type="button" data-ig-none="' + esc(g) + '" style="font-size:12px">全不選</button><div style="display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:2px">'
                + groups[g].map(function (c) { return '<label style="white-space:nowrap"><input type="checkbox" class="as-ig-part" data-g="' + esc(g) + '" data-cat="' + esc(c.key) + '"' + (parts[c.key] === false ? '' : ' checked') + '> ' + esc(c.name) + '</label>'; }).join('') + '</div></div>';
            }).join('')
            + '<div class="as-row" style="margin-top:8px"><button type="button" id="as-ig-open">🛡 物品保護（不能賣 ' + count('sell') + ' 項）</button><span class="as-muted">依詞條／強化值設定不能賣的物品，手動販賣與快速廢品也一起擋。</span></div>';
          var sec = document.createElement('div'); sec.className = 'as-sec'; sec.id = 'as-ig-sec'; sec.innerHTML = html;
          secs[1].parentNode.insertBefore(sec, secs[1].nextSibling);
          sec.addEventListener('click', function (ev) {
            var a = ev.target.closest('[data-ig-all],[data-ig-none]');
            if (a) { var g = a.getAttribute('data-ig-all') || a.getAttribute('data-ig-none'), on = a.hasAttribute('data-ig-all'); sec.querySelectorAll('.as-ig-part').forEach(function (x) { if (x.getAttribute('data-g') === g) x.checked = on; }); return; }
            if (ev.target.closest('#as-ig-open')) openGuard();
          });
        }
      } catch (e) { console.warn('[AFK-itemguard] autosell ui', e); }
      return r0;
    };
  }
  if (typeof W._readAutoSellForm === 'function') {
    var oRead = W._readAutoSellForm;
    W._readAutoSellForm = function () {
      var r = oRead.apply(this, arguments);
      try {
        var xs = document.querySelectorAll('#autosell-rule-modal .as-ig-part');
        if (r && xs.length) { var parts = {}; xs.forEach(function (x) { if (!x.checked) parts[x.getAttribute('data-cat')] = false; }); r.parts = parts; }
      } catch (e) {}
      return r;
    };
  }

  // ── 保護設定視窗 ──
  var openGuard = function () {
    var old = document.getElementById('afk-ig-modal'); if (old) { if (old.__close) old.__close(); else old.remove(); }
    var g = cfg();
    var ov = document.createElement('div'); ov.id = 'afk-ig-modal';
    ov.style.cssText = 'position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:10070;background:#020617aa;display:flex;align-items:center;justify-content:center;color:#e2e8f0';
    var enSel = function (kind, v) {
      var s = '<select data-ig-en="' + kind + '" style="background:#0f172a;border:1px solid #475569;border-radius:4px;color:#e2e8f0;padding:2px 4px"><option value="-1"' + (v < 0 ? ' selected' : '') + '>不限</option>';
      for (var k = (kind === 'junk' ? 0 : 1); k <= 15; k++) s += '<option value="' + k + '"' + (v === k ? ' selected' : '') + '>+' + k + (kind === 'junk' ? ' 以下' : ' 以上') + '</option>';
      return s + '</select>';
    };
    var rows = AFFIX.map(function (a) {
      return '<tr><td style="padding:3px 8px;color:' + a[2] + '">' + esc(a[1]) + '</td>'
        + '<td style="text-align:center"><input type="checkbox" data-ig="sell" data-k="' + a[0] + '"' + (g.sell[a[0]] ? ' checked' : '') + ' aria-label="' + esc(a[1]) + ' 不能賣"></td>'
        + '<td style="text-align:center"><input type="checkbox" data-ig="store" data-k="' + a[0] + '"' + (g.store[a[0]] ? ' checked' : '') + ' aria-label="' + esc(a[1]) + ' 不能存"></td>'
        + '<td style="text-align:center"><input type="checkbox" data-ig="junk" data-k="' + a[0] + '"' + (g.junk[a[0]] ? ' checked' : '') + ' aria-label="' + esc(a[1]) + ' 自動廢品"></td></tr>';
    }).join('');
    ov.innerHTML = '<div role="dialog" aria-modal="true" aria-label="物品保護" style="width:min(520px,94vw);max-height:calc((100dvh - var(--orig-bar-h,0px)) * .92);overflow:auto;background:#172033;border:2px solid #b7791f;border-radius:14px;padding:16px;box-shadow:0 18px 60px #000">'
      + '<div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:20px;color:#fde68a">🛡 物品保護</b><button type="button" data-ig-close style="background:#334155;border:1px solid #64748b;border-radius:6px;padding:4px 12px;color:#fff">關閉</button></div>'
      + '<div style="color:#94a3b8;font-size:13px;margin:6px 0 8px">打勾＝有這個詞條的物品「不能賣」（手動販賣、快速廢品、自動販賣、一鍵賣出都跳過）／「不能存」（各種存入倉庫都跳過）／「自動廢品」（自動販賣開著時，有這個詞條的就自動標成廢品、照自動販賣的等待秒數賣掉；不能賣的優先）。只要符合其中一項就算。設定跟著角色存檔。</div>'
      + '<table style="width:100%;border-collapse:collapse;font-size:14px"><thead><tr style="color:#fbbf24"><th style="text-align:left;padding:3px 8px">詞條</th><th>不能賣</th><th>不能存</th><th>自動廢品</th></tr></thead><tbody>' + rows
      + '<tr><td style="padding:6px 8px">強化值（武器、防具、飾品）</td><td style="text-align:center">' + enSel('sell', Number(g.sellEn)) + '</td><td style="text-align:center">' + enSel('store', Number(g.storeEn)) + '</td><td style="text-align:center">' + enSel('junk', Number(g.junkEn)) + '</td></tr></tbody></table>'
      + '<div id="afk-ig-sum" style="margin-top:8px;color:#fcd34d;font-size:13px"></div></div>';
    document.body.appendChild(ov);
    var sum = function () {
      var p = P(), s = 0, t = 0, j = 0; if (p) p.inv.forEach(function (i) { if (blocked(i, 'sell')) s++; if (blocked(i, 'store')) t++; if (autoJunk(i)) j++; });
      var el = ov.querySelector('#afk-ig-sum'); if (el) el.textContent = '背包裡目前：不能賣 ' + s + ' 件、不能存 ' + t + ' 件、自動廢品 ' + j + ' 件' + (p && p.autoSellOn === false ? '（自動販賣目前是停止的，自動廢品不會標）' : '') + '。';
    };
    var changed = function () {
      var n = clearJunk(); sum();
      try { if (typeof applyAutoSellRules === 'function') applyAutoSellRules(); } catch (e) {}   // 自動廢品立刻標上
      try { renderTabs(true); } catch (e) {}
      try { var b = document.getElementById('as-ig-open'); if (b) b.textContent = '🛡 物品保護（不能賣 ' + count('sell') + ' 項）'; } catch (e) {}
      try { if (document.getElementById('interaction-content') && document.querySelector('#afk-whfilter')) W.renderWarehouseNPC(document.getElementById('interaction-content')); } catch (e) {}
      try { saveGame(); } catch (e) {}
      if (n) say('<span class="text-amber-300">🛡 物品保護：取消了 ' + n + ' 件受保護物品的廢品標記。</span>');
    };
    ov.addEventListener('change', function (ev) {
      var x = ev.target, gg = cfg();
      if (x.matches('[data-ig]')) { var kd = x.getAttribute('data-ig'), set = kd === 'store' ? gg.store : kd === 'junk' ? gg.junk : gg.sell; if (x.checked) set[x.getAttribute('data-k')] = true; else delete set[x.getAttribute('data-k')]; changed(); }
      else if (x.matches('[data-ig-en]')) { var ke = x.getAttribute('data-ig-en'); gg[ke === 'store' ? 'storeEn' : ke === 'junk' ? 'junkEn' : 'sellEn'] = Number(x.value); changed(); }
    });
    // 手機返回鍵／ESC 也能關（玩家 2026-10-29：不一定要按右上角關閉）
    var nav = null; try { if (W.AFK_NAV) nav = W.AFK_NAV.push(function () { nav = null; ov.remove(); }); } catch (e) {}
    var close = function () { if (nav && W.AFK_NAV) { var h = nav; nav = null; try { W.AFK_NAV.pop(h); } catch (e) {} } ov.remove(); };
    ov.__close = close;
    ov.addEventListener('click', function (ev) { if (ev.target === ov || ev.target.closest('[data-ig-close]')) close(); });
    sum();
  };
  W.openItemGuard = openGuard;
  // 萬一有暫時鎖跟著存檔出去（不該發生）：載入時清掉
  if (typeof W.loadGame === 'function') { var oLoad = W.loadGame; W.loadGame = function () { var r = oLoad.apply(this, arguments); try { var p = P(); if (p) p.inv.forEach(unTmp); } catch (e) {} return r; }; }

  // 快速廢品條件列加一顆按鈕
  if (typeof W.buildQuickHeader === 'function') {
    var oHdr = W.buildQuickHeader;
    W.buildQuickHeader = function (type) {
      var hdr = oHdr.apply(this, arguments);
      try {
        if (hdr && typeof quickJunk !== 'undefined' && quickJunk[type] && quickJunk[type].active) {
          var b = document.createElement('button'); b.type = 'button';
          b.className = 'btn border-amber-700 bg-slate-800 hover:bg-slate-700 px-2 py-1 text-xs font-bold text-amber-200 rounded mt-1';
          b.textContent = '🛡 物品保護（不能賣 ' + count('sell') + ' 項）'; b.onclick = openGuard;
          hdr.appendChild(b);
        }
      } catch (e) {}
      return hdr;
    };
  }

  W.__afkItemGuard = { AFFIX: AFFIX, has: has, why: why, blocked: blocked, autoJunk: autoJunk, cfg: cfg, open: openGuard, clearJunk: clearJunk, lockOn: lockOn, lockOff: lockOff };
})();

}catch(e){try{console.error("[pack] afk-itemguard.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-forged-sprites.js */
/* ==========================================================================
 * afk-forged-sprites.js — 自製變身圖登錄（由 scripts/forge-morph.py 產生，請勿手改）
 *
 * 沒有專屬圖的變身、以及神話／天上／時空／聖衣卡，各自有一套由相近變身逐幀重新上色、加配件或階級光效的
 * 三方向動畫（assets/morphanim/<名稱>{,2,F}）。這裡把它們登錄成正式變身動畫，蓋過原本的借圖別名。
 * 須排在 afk-polys、afk-card-forms 之後。
 * ========================================================================== */
(function () {
  'use strict';
  var LIST = ["忍者", "侍", "大名", "姬武者", "陰陽師", "格利特", "伊詩蒂", "特羅斯", "喬", "拉曼斯", "安迪斯", "艾迪爾", "亞克騎士", "墮落的司祭", "歐姆裝甲兵", "生日慶祝妖精(近攻型)", "生日慶祝妖精(遠攻型)", "生日慶祝妖精(魔法型)", "闇黑死亡騎士", "雷霆死亡騎士", "黃金死亡騎士", "焚焰死亡騎士", "絲莉安", "神話・巴列斯", "神話・艾莉絲", "神話・吸血鬼", "神話・炎魔", "神話・黑暗巡守", "神話・黑暗法師", "神話・黑暗騎士", "神話・銀光巡守", "神話・銀光法師", "神話・銀光騎士", "神話・騎士范德", "神話・惡魔", "神話・黃金巡守", "神話・黃金法師", "神話・黃金騎士", "神話・白金巡守", "神話・白金法師", "神話・白金騎士", "神話・死亡", "神話・反王肯恩", "神話・烈焰的死亡騎士", "神話・莉絲安", "神話・焚焰死亡騎士", "神話・黃金死亡騎士", "神話・雷霆死亡騎士", "神話・闇黑死亡騎士", "神話・真夏納", "神話・伊詩蒂", "神話・格利特", "神話・特羅斯", "神話・喬", "神話・絲莉安", "天上・曙光聖騎", "天上・月羽神弓", "天上・熾光聖賢", "天上・天穹劍聖", "天上・雷霆天將", "天上・金輝守護", "天上・焚天戰神", "天上・夜幕天刃", "天上・天律裁決", "天上・星海魔導", "天上・雲端劍豪", "天上・天羽獵星", "天上・天影忍神", "天上・天命陰陽", "天上・曦光射手", "天上・天籟法師", "天上・天雷武士", "天上・天威大名", "天上・天弓姬武", "天上・蒼穹拳聖", "天上・天狼王", "時空・永劫騎士", "時空・裂星獵手", "時空・萬象先知", "時空・虛空劍帝", "時空・逆時雷霆", "時空・終焉守門", "時空・時砂暴君", "時空・輪迴劍鬼", "時空・次元裁判", "時空・混沌魔尊", "時空・時空劍豪", "時空・星界弓神", "時空・永夜忍皇", "時空・時之巫女", "白羊座聖衣", "金牛座聖衣", "雙子座聖衣", "巨蟹座聖衣", "獅子座聖衣", "處女座聖衣", "天秤座聖衣", "天蠍座聖衣", "射手座聖衣", "摩羯座聖衣", "水瓶座聖衣", "雙魚座聖衣"];
  if (typeof MORPH_BATTLE_ANIM === 'undefined' || typeof MORPH_ANIM_3DIR === 'undefined') return;
  LIST.forEach(function (name) {
    MORPH_BATTLE_ANIM.add(name); MORPH_ANIM_3DIR.add(name);
    if (typeof MORPH_BATTLE_ALIAS !== 'undefined') { MORPH_BATTLE_ALIAS[name] = name; if (/座聖衣$/.test(name)) MORPH_BATTLE_ALIAS['輪迴・' + name] = name; }
  });
  // 職業式變身（真夏納系的卡片）也優先用自製圖：在職業動畫判斷之前先接手
  var SET = new Set(LIST);
  if (typeof window._actorBattleForm === 'function') {
    var oABF = window._actorBattleForm;
    window._actorBattleForm = function (actor, allyGrp) {
      try {
        var pf = actor && (actor._setPoly || ((actor.buffs && actor.buffs.poly > 0 && actor.poly) ? actor.poly : null));
        if (pf && pf.classMorph && SET.has(pf.n)) { var m = pf.n, folder = m + _animDirSfx((actor._faceD != null) ? actor._faceD : 2, false);
          return { key: 'morph:' + folder, domKey: 'morph:' + m, base: 'assets/morphanim/' + encodeURIComponent(folder) + '/', wpn: null }; }
      } catch (e) {}
      return oABF.apply(this, arguments);
    };
  }
  window.__afkForgedSprites = LIST;
  console.log('[AFK-forged-sprites] 已登錄自製變身圖 ' + LIST.length + ' 種');
})();

}catch(e){try{console.error("[pack] afk-forged-sprites.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
