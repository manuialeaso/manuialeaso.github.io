/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-relicsell.js, afk-rebirth.js, afk-ancient.js, afk-arts.js, afk-knight-shock.js, afk-uifix.js, afk-castlewar.js, afk-castle-guards.js, afk-bmprice.js, afk-bossavoid.js */
;try{/*@ afk-relicsell.js */
/* ============================================================================
 * afk-relicsell.js — 遺物：席琳夢域鏡詞條、商人收購、昇華支配分解（玩家 2026-10-21 指定）
 *
 * ‧瘋狂席琳席琳夢域鏡中打到的遺物（武器／防具／飾品）：
 *     遠古系詞條＋屬性五階 同時出現 0.1%；單獨遠古系詞條 1%、單獨屬性五階 1%；
 *     頭目掉的遺物必定同時帶遠古系詞條＋屬性五階。
 *     屬性只能存在於武器（遊戲讀檔會清掉防具／飾品上的屬性），所以防具／飾品只會拿到遠古系詞條。
 * ‧商人收遺物（販賣、自動賣出、一鍵賣出）：改付龍之鑽石，固定價 +0＝500，每 +1 多 100，最高算到 +15（2000）；昇華支配遺物以 +15 計。
 *   （安全區的龍鑽收購 NPC 也收 +0 遺物，出價 1～500 亂數，見 afk-buyerprice）
 * ‧昇華支配遺物（+0～+5）可以分解：換 1 顆自選的昇華支配強化石（武器／防具／飾品）。
 * 須排在 afk-relicaffix、afk-relicplus、afk-dreamhell 之後。
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('relicplus')) return;

  var ANC = [true, 'eternal', 'immortal', 'primordial'];
  var ELE = ['fr', 'wa', 'wi', 'ea'];
  var dream = function () { return !!(typeof player !== 'undefined' && player && player.sherineDream && player.sherineMad); };
  var R = function (k) { try { return (typeof lootRng === 'function') ? lootRng(k) : Math.random(); } catch (e) { return Math.random(); } };
  var pick = function (a, r) { return a[Math.min(a.length - 1, Math.floor(r * a.length))]; };

  // ── 席琳夢域鏡：遺物詞條 ──
  var oAff = window.__afkRelicAffix;
  window.__afkRelicAffix = function (d, id) {
    var base = (typeof oAff === 'function') ? oAff.apply(this, arguments) : null;
    try {
      if (!dream() || !d || !d.relic || d.isArrow || (d.type !== 'wpn' && d.type !== 'arm' && d.type !== 'acc')) return base;
      var info = (typeof _lootMobInfo !== 'undefined') ? _lootMobInfo : null;
      if (!info) return base;   // 只算打怪掉的
      var both = !!info.boss || R('drelicab') < 0.001;
      var anc = both || R('drelica') < 0.01, attr = both || R('drelicx') < 0.01;
      if (!anc && !attr) return base;
      var out = base ? { bless: base.bless, anc: base.anc, attr: base.attr } : { bless: false, anc: false, attr: false };
      if (anc) out.anc = pick(ANC, R('drelicat'));
      if (attr && d.type === 'wpn') out.attr = pick(ELE, R('drelicxe')) + '5';
      return out;
    } catch (e) { return base; }
  };

  // ── 商人收購：龍之鑽石 ──
  var isRelicD = function (d) { return !!d && (d.relic || (typeof isRelic === 'function' && isRelic(d))); };
  var relicPrice = function (d) {
    var lv = (d.relicAsc != null) ? 15 : Math.max(0, Math.min(15, Number(d.relicPlus) || 0));
    return 500 + 100 * lv;
  };
  var addDia = function (n) {
    try { var r = window.pandoraAdjustSharedDiamonds(n) || {}; return !!r.ok; } catch (e) { return false; }
  };
  if (typeof window.sellItem === 'function') {
    var oSell = window.sellItem;
    window.sellItem = function (uid, count) {
      var it = player.inv.find(function (i) { return i.uid === uid; }), d = it && DB.items[it.id];
      if (!it || it.lock || !isRelicD(d) || (d.type !== 'wpn' && d.type !== 'arm' && d.type !== 'acc')) return oSell.apply(this, arguments);
      var n = Math.max(1, Math.min(count || 1, it.cnt || 1)), got = n * relicPrice(d);
      if (!addDia(got)) { logSys('<span class="text-red-400">龍之鑽石帳戶暫時無法寫入，沒有賣出。</span>'); return; }
      var wasGrant = !!d.grantSkills;
      it.cnt = (it.cnt || 1) - n;
      if (it.cnt <= 0) { player.inv = player.inv.filter(function (i) { return i.uid !== uid; }); try { closeModal(); } catch (e) {} }
      else { try { openModal(it, false); } catch (e) {} }
      logSys('商人收下了 ' + n + ' 個' + d.n + '，付給你 <span class="text-cyan-300 font-bold">' + got + ' 龍之鑽石</span>。');
      try { renderTabs(); updateUI(); if (wasGrant) { calcStats(); renderSkillSelects(); } saveGame(); } catch (e) {}
    };
  }

  // ── 自動賣出／一鍵賣出：遺物同樣付龍之鑽石（固定價；玩家 2026-10-24「商人收遺物是指快速賣出」）──
  var selling = false;
  var relicEq = function (d) { return isRelicD(d) && (d.type === 'wpn' || d.type === 'arm' || d.type === 'acc'); };
  if (typeof window.getSellPrice === 'function') {
    var oPrice = window.getSellPrice;
    window.getSellPrice = function (item) {
      if (selling && relicEq(item && DB.items[item.id])) return 0;
      return oPrice.apply(this, arguments);
    };
  }
  if (typeof window.autoSellJunk === 'function') {
    var oAuto = window.autoSellJunk;
    window.autoSellJunk = function (manual) {
      var before = {}, held = [];
      (player && player.inv || []).forEach(function (i) { var d = i && DB.items[i.id]; if (i && i.junk && !i.lock && relicEq(d)) before[i.uid] = { cnt: i.cnt || 1, p: relicPrice(d), it: i }; });
      if (!Object.keys(before).length) return oAuto.apply(this, arguments);
      if (typeof window.pandoraAdjustSharedDiamonds !== 'function') {   // 龍鑽帳戶不在：這輪先不賣遺物，免得白白賣掉
        Object.keys(before).forEach(function (u) { held.push(before[u].it); before[u].it.junk = false; });
        try { return oAuto.apply(this, arguments); } finally { held.forEach(function (i) { i.junk = true; }); }
      }
      selling = true;
      var r;
      try { r = oAuto.apply(this, arguments); } finally { selling = false; }
      var left = {}; (player.inv || []).forEach(function (i) { if (i && before[i.uid]) left[i.uid] = i.cnt || 0; });
      var dia = 0, n = 0;
      Object.keys(before).forEach(function (u) { var sold = before[u].cnt - (left[u] != null ? left[u] : 0); if (sold > 0) { dia += sold * before[u].p; n += sold; } });
      if (dia > 0) {
        if (addDia(dia)) logSys('<span class="text-cyan-300">' + (manual ? '一鍵賣出' : '系統自動賣出') + '的 ' + n + ' 個遺物改付龍之鑽石：<span class="font-bold">' + dia + '</span> 顆。</span>');
        else logSys('<span class="text-red-400">龍之鑽石帳戶暫時無法寫入，' + n + ' 個遺物的 ' + dia + ' 顆龍鑽沒有入帳。</span>');
      }
      return r;
    };
  }

  // ── 昇華支配遺物分解 ──
  var STONES = [['afk_asc_stone_wpn', '武器'], ['afk_asc_stone_arm', '防具'], ['afk_asc_stone_acc', '飾品']];
  window.afkAscDecompose = function (uid, stone) {
    var it = player.inv.find(function (i) { return i.uid === uid; }), d = it && DB.items[it.id];
    if (!it || !d || d.relicAsc == null) return { ok: false, msg: '只有昇華支配遺物可以分解。' };
    if (it.lock) return { ok: false, msg: '鎖定的物品不能分解。' };
    if (!STONES.some(function (s) { return s[0] === stone; }) || !DB.items[stone]) return { ok: false, msg: '請選擇要換的強化石。' };
    if (typeof state !== 'undefined' && state && state.ff) return { ok: false, msg: '補跑中，請稍候再試。' };
    it.cnt = (it.cnt || 1) - 1;
    if (it.cnt <= 0) player.inv = player.inv.filter(function (i) { return i.uid !== uid; });
    gainItem(stone, 1, true, true);
    logSys('<span class="text-fuchsia-300 font-bold">' + (typeof getItemFullName === 'function' ? getItemFullName(it) : d.n) + ' 在熔爐中瓦解，凝成了一顆' + DB.items[stone].n + '。</span>');
    try { closeModal(); renderTabs(true); updateUI(); saveGame(); } catch (e) {}
    return { ok: true };
  };
  if (typeof window.openModal === 'function') {
    var oModal = window.openModal;
    window.openModal = function (item, isEq) {
      var r = oModal.apply(this, arguments);
      try {
        var d = item && DB.items[item.id], box = document.getElementById('modal-actions');
        if (!d || !box || isEq || item.lock) return r;
        if (isRelicD(d) && (d.type === 'wpn' || d.type === 'arm' || d.type === 'acc')) {
          var p = relicPrice(d);
          box.querySelectorAll('button').forEach(function (b) {
            var oc = b.getAttribute('onclick') || '';
            if (oc.indexOf('sellItem(') === 0) b.textContent = (b.textContent.indexOf('全部') >= 0 ? '全部賣出' : '販賣') + '（' + p + ' 龍鑽／個）';
          });
        }
        if (d.relicAsc != null) {
          STONES.forEach(function (s) {
            if (!DB.items[s[0]]) return;
            var b = document.createElement('button');
            b.className = 'btn border-fuchsia-700 bg-fuchsia-950 hover:bg-fuchsia-900 text-fuchsia-200 py-2 text-sm font-bold';
            b.textContent = '分解→強化石(' + s[1] + ')';
            b.addEventListener('click', function () { var res = window.afkAscDecompose(item.uid, s[0]); if (!res.ok) logSys('<span class="text-amber-300">' + res.msg + '</span>'); });
            box.appendChild(b);
          });
        }
      } catch (e) {}
      return r;
    };
  }
  window.__afkRelicSell = { price: function (id) { return relicPrice(DB.items[id]); } };
  console.log('[AFK-relicsell] 已啟用：席琳夢域鏡遺物詞條、商人收遺物、昇華支配分解');
})();

}catch(e){try{console.error("[pack] afk-relicsell.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-rebirth.js */
/* ============================================================================
 * afk-rebirth.js — 輪迴轉生（玩家 2026-10-21 指定）
 *
 * 條件：Lv100、集齊六種時空材料；每個角色可轉生一次。入口＝時空裂痕入口的「時空裂痕-冥王域」（afk-dreamstar.js），
 *   進入時提醒「輪迴開始」，轉生後傳送回說話之島。
 * 轉生後：
 *   ‧自動擁有該職業全部四種精通
 *   ‧所有屬性（基礎、配點、萬能藥）保留（2026-11-01 起 Lv50～100 的 51 點升級點數收回，見下）；屬性上限提升到 200
 *     （配點上限 60 → 200；屬性效果上限 100 → 200，100 以上的效果依 80→100 那段的成長幅度往上延伸）
 *   ‧等級回到 1（遊戲最低等級是 1）、經驗歸零，但保留 Lv100 時的等級 HP／MP；等級上限提升到 150；技能、裝備、背包都保留
 *   ‧傭兵：任何職業都能帶 7 名；轉生後可帶 15 名（連自己 16 人）
 *   ‧裝備不限職業（等同對這個角色開啟「去除裝備職業限制」）
 *   ‧（2026-10-28 移除：所有武器都可以雙持）
 *   ‧面板能力 +50：近距離傷害／命中、遠距離傷害／命中、魔法傷害／命中、額外魔法點數、
 *     四屬性抗性、MR、迴避各 +50，AC −50
 *   ‧點數（玩家 2026-11-01 19:16）：轉生時收回 Lv50～100 拿到的 51 點升級點數（先扣未分配的，再照各屬性配點的比例扣），
 *     練回 Lv50 以上再拿回來（跟回憶蠟燭的「創角點數＋(等級−49)」一致，不會重複拿）。
 *     已經轉生、多拿了點數的角色：燃柳村奧拉奇里亞的「轉生點數校正」分頁補正一次。
 * 核心掛點：補丁 20（屬性上限、配點上限）；其餘包 recomputeStats／lookupStep／雙持判定。
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('rebirth')) return;
  if (typeof window.recomputeStats !== 'function') { console.warn('[AFK-rebirth] 找不到 recomputeStats，略過'); return; }

  var reborn = function () { return !!(typeof player !== 'undefined' && player && player.rebirth > 0); };
  // 「增加 300%」依指定例子定義為原補量的三倍：5～80 → 15～240。
  // 只倍率化藥水本體；體質、裝備加成與原冷卻仍由各使用路徑結算。
  function potionMultiplier(actor) { return actor && actor.rebirth > 0 ? 3 : 1; }
  if (typeof window.potionHealBase === 'function') {
    var originalPotionHealBase = window.potionHealBase;
    window.potionHealBase = function (def, actor) {
      return originalPotionHealBase.call(this, def) * potionMultiplier(actor || (typeof player !== 'undefined' ? player : null));
    };
  }
  window.__afkAttrCap = function () { return reborn() ? 200 : 100; };
  window.__afkAllocCap = function () { return reborn() ? 200 : 60; };

  // 屬性效果表：100 以上依 80→100 的斜率延伸
  if (typeof window.lookupStep === 'function') {
    var oLook = window.lookupStep;
    window.lookupStep = function (val, table, def) {
      if (!(val > 100) || !reborn()) return oLook.apply(this, arguments);
      var v100 = oLook(100, table, def), v80 = oLook(80, table, def);
      if (typeof v100 !== 'number' || typeof v80 !== 'number') return v100;
      return v100 + Math.floor((v100 - v80) / 20 * (val - 100));
    };
  }

  // 用 if 分段寫的表（爆擊率、藥水加成）不經過 lookupStep，另外套同一條延伸公式（玩家 2026-10-24：100 以上都要照延伸算）
  ['getStrMeleeCrit', 'getDexRangedCrit', 'getIntMagicCrit', 'getConPotionPct'].forEach(function (fn) {
    var o = window[fn]; if (typeof o !== 'function') return;
    window[fn] = function (v) {
      if (!(v > 100) || !reborn()) return o.apply(this, arguments);
      var a = o.call(this, 100), b = o.call(this, 80);
      return a + Math.floor((a - b) / 20 * (v - 100));
    };
  });

  // 超過屬性上限的部分（裝備、Buff、血盟等其他來源）仍算進「攻擊」與「魔法」公式：
  // 核心在夾上限前呼叫 __afkAttrBoost → 這裡記下夾之前的值；近戰／遠程／魔法的傷害、命中、爆擊、額外魔法點數改用夾之前的值查表
  //   比本檔晚載入、又是「先呼叫舊的再加」的外掛（遺物的限時屬性 buff，afk-relic-integration）加的屬性會在這裡記完之後才加 →
  //   載入完成時再包一層最外面的記錄（afk-siege2 的恥辱減值也是 load 才包、包在更外面，記的值不扣恥辱，跟之前一樣）
  var recRaw = function (oB) {
    return function (p, d) {
      var r; if (typeof oB === 'function') r = oB.apply(this, arguments);
      try { d._raw = { str: d.str, dex: d.dex, int: d.int, con: d.con, wis: d.wis, cha: d.cha }; } catch (e) {}
      return r;
    };
  };
  window.__afkAttrBoost = recRaw(window.__afkAttrBoost);
  var outerRaw = function () { window.__afkAttrBoost = recRaw(window.__afkAttrBoost); };
  if (document.readyState === 'complete') setTimeout(outerRaw, 0); else window.addEventListener('load', outerRaw);
  // 面板上的總值（含超過上限的部分）：夾上限前的值，再加上夾完之後才加的（核心的四大軍王／白鳥套裝魅力、席琳夢域的魅力）
  //   經典模式不經過 __afkAttrBoost，存檔裡的 _raw 是舊的 → 不用
  window.__afkStatTotal = function (k) {
    var d = player && player.d; if (!d) return 0;
    var raw = d._raw, cap = window.__afkAttrCap(), v = Number(d[k]) || 0;
    if (!raw || player.classicMode || typeof raw[k] !== 'number') return v;
    return raw[k] + (v - Math.min(cap, raw[k]));
  };
  var useRaw = function (fn, key) {
    var o = window[fn]; if (typeof o !== 'function') return;
    window[fn] = function (v) {
      try { var d = player && player.d, raw = d && d._raw && d._raw[key]; if (raw > v && v === d[key] && v >= window.__afkAttrCap()) return o.call(this, raw); } catch (e) {}
      return o.apply(this, arguments);
    };
  };
  [['getStrMeleeDmg', 'str'], ['getStrMeleeHit', 'str'], ['getStrMeleeCrit', 'str'], ['getDexRangedDmg', 'dex'], ['getDexRangedHit', 'dex'], ['getDexRangedCrit', 'dex'],
   ['getIntMagicDmg', 'int'], ['getIntMagicHit', 'int'], ['getIntMagicCrit', 'int'], ['getIntExtraMp', 'int'],
   // Ping 11-13 21:45：六大屬性超過 200 的部分都繼續算——敏捷的 AC、智力的 MP 消耗減免、體質的 HP 恢復上限與藥水、精神的 MP 恢復、MP 成長、藍水與回魔間隔
   ['getDexAC', 'dex'], ['getIntMpReduce', 'int'], ['getConHpRegenMax', 'con'], ['getConPotionPct', 'con'],
   ['getWisMpRegen', 'wis'], ['getWisBlueBonus', 'wis'], ['getWisGrowth', 'wis'], ['wisMpRegenIntervalTicks', 'wis']].forEach(function (a) { useRaw(a[0], a[1]); });
  // Ping 11-13 21:51：原版封頂的也全部開放——體質的 HP 成長（原本 100 封頂）、精神的魔防、敏捷的迴避（原本 60 封頂）；
  //   超過封頂的部分照原本最後一段的斜率繼續算，再壓成一半。超過屬性上限（200）的部分一樣用夾之前的值（跟 useRaw 同一套條件）。
  var rawOf = function (v, key) { try { var d = player && player.d, raw = d && d._raw && d._raw[key]; if (raw > v && v === d[key] && v >= window.__afkAttrCap()) return raw; } catch (e) {} return v; };
  var HALFK = 0.5;
  (function () {
    var oG = window.getConGrowth;
    if (typeof oG === 'function') window.getConGrowth = function (con, cls) {
      if (!reborn()) return oG.apply(this, arguments);
      var v = rawOf(con, 'con'); if (!(v > 100)) return oG.call(this, v, cls);
      var top = oG.call(this, 100, cls), rate = (top - oG.call(this, 96, cls)) / 4;   // 81～100 那一段每點的成長
      return top + (v - 100) * rate * HALFK;
    };
    var oM = window.getWisMR;
    if (typeof oM === 'function') window.getWisMR = function (wis) {
      if (!reborn()) return oM.apply(this, arguments);
      var v = rawOf(wis, 'wis'); if (!(v > 60)) return oM.call(this, v);
      return oM.call(this, 60) + Math.floor((v - 60) * 4 * 0.3);   // 原本每點 +4 → 超過 60 壓縮 70%，每點 +1.2（Ping 11-13 22:05）
    };
    var oE = window.getDexER;
    if (typeof oE === 'function') window.getDexER = function (dex) {
      if (!reborn()) return oE.apply(this, arguments);
      var v = rawOf(dex, 'dex'); if (!(v > 60)) return oE.call(this, v);
      return oE.call(this, 60) + Math.floor((v - 60) * 0.5 * HALFK);   // 原本每 2 點 +1 → 超過 60 每 4 點 +1
    };
  })();
  // 讀屬性（含超過上限的部分）：你自己用面板總值，其他人照原本的值（核心召喚物的魅力加成用這個）
  window.__afkStatOf = function (a, k) { try { if (a && a === player && typeof window.__afkStatTotal === 'function') return window.__afkStatTotal(k); } catch (e) {} return (a && a.d && Number(a.d[k])) || 0; };

  // 能力面板：屬性超過上限時顯示「200(+XXX)」（超出的部分仍算進攻擊與魔法公式）
  if (typeof window._updateUIImpl === 'function') {
    var oUI = window._updateUIImpl;
    window._updateUIImpl = function () {
      var r = oUI.apply(this, arguments);
      try {
        var d = player && player.d, raw = d && d._raw, cap = window.__afkAttrCap();
        if (raw && reborn() && !(typeof _respec !== 'undefined' && _respec)) ['str', 'dex', 'con', 'int', 'wis', 'cha'].forEach(function (k) {
          var el = document.getElementById('dt-' + k); if (!el) return;
          var over = window.__afkStatTotal(k) - cap;
          if (over > 0 && d[k] >= cap) { var t = cap + '(+' + over + ')'; if (el.textContent !== t) el.textContent = t; }
        });
      } catch (e) {}
      return r;
    };
  }

  // 面板 +50
  var oRe = window.recomputeStats;
  window.recomputeStats = function () {
    var r = oRe.apply(this, arguments);
    try {
      if (reborn() && player.d) {
        var d = player.d;
        ['meleeDmg', 'meleeHit', 'rangedDmg', 'rangedHit', 'magicDmg', 'magicHit', 'extraMp', 'resFire', 'resWater', 'resWind', 'resEarth', 'mr', 'er']
          .forEach(function (k) { d[k] = (Number(d[k]) || 0) + 50; });
        d.ac = (Number(d.ac) || 0) - 50;
        if (player.devResist > 0) ['resFire', 'resWater', 'resWind', 'resEarth', 'resNone'].forEach(function (k) { d[k] = (Number(d[k]) || 0) + player.devResist; });   // 開發測試：五屬性抗性
        // 魔法公式用的 SP：面板 +50 額外魔法點數要算進道具 SP；INT 超過 100 的成長不再被原版的 33 封頂吃掉
        //   （原版 INT 100＝35 點只取 33；轉生後 INT 每多出的點照延伸曲線往上加）
        d.itemSp = (Number(d.itemSp) || 0) + 50;
        try { var rawInt = Math.max(0, getIntExtraMp(d.int)); if (rawInt > 35) d.intSp = 33 + (rawInt - 35); } catch (e) {}
      }
    } catch (e) {}
    return r;
  };

  // 轉生時保留 Lv100 的等級 HP／MP（之後升級再往上加）：核心補丁 29 在重算裡「夾 HP 之前」呼叫，
  //   直接加進上限，HP／MP 不會被夾到比較低的上限
  var maxAdds = [];
  window.__afkMaxAdd = function (p) { for (var i = 0; i < maxAdds.length; i++) maxAdds[i](p); };
  window.__afkMaxAdd.add = function (fn) { maxAdds.push(fn); };
  window.__afkMaxAdd.add(function (p) {
    if (!p || !(p.rebirth > 0)) return;
    if (p.rebirthHpKeep) p.mhp = (Number(p.mhp) || 0) + p.rebirthHpKeep;
    if (p.rebirthMpKeep) p.mmp = (Number(p.mmp) || 0) + p.rebirthMpKeep;
  });

  // 轉生：自動擁有該職業全部四種精通（核心補丁 25 把 p.mastery === 'x' 的比較改走 _afkM）
  window._afkM = function (p, id) {
    if (!p) return false;
    if (p.mastery === id) return true;
    try { return !!(p.rebirth > 0 && typeof MASTERY_DATA !== 'undefined' && MASTERY_DATA[p.cls] && MASTERY_DATA[p.cls].list[id]); } catch (e) { return false; }
  };
  if (typeof window.hasMastery === 'function') window.hasMastery = function (id) { return window._afkM(player, id); };
  if (typeof window.allyHasMastery === 'function') window.allyHasMastery = function (ally, id) { return window._afkM(ally, id); };

  // 等級上限：轉生後 150（Lv100 以上每級需求依 Lv99 需求每級 +10% 遞增）
  window.__afkLvCap = function (p) { return (p && p.rebirth > 0) ? 150 : 100; };
  // 滿等不再擁有經驗值（玩家 2026-10-30 20:43）：升級判定之後，到達等級上限就把經驗歸零（經典模式不變）
  if (typeof window.checkLvUp === 'function') {
    var oLvUp = window.checkLvUp;
    window.checkLvUp = function () {
      var r = oLvUp.apply(this, arguments);
      try { var p = player; if (p && p.cls && !p.classicMode && (p.lv || 1) >= window.__afkLvCap(p) && p.exp > 0) p.exp = 0; } catch (e) {}
      return r;
    };
  }
  if (typeof window.getExpReq === 'function') {
    var oReq = window.getExpReq;
    window.getExpReq = function (lv) {
      if (lv >= 100 && lv < 150) {   // 只有轉生角色到得了 100 以上（傭兵升級也走這裡）
        var b = oReq(99); return isFinite(b) ? Math.floor(b * (1 + 0.1 * (lv - 99))) : b; }
      return oReq.apply(this, arguments);
    };
  }
  if (typeof window.getExpGainMult === 'function') {
    var oGain = window.getExpGainMult;
    window.getExpGainMult = function (lv) { if (lv >= 100 && lv < 150) return 1; return oGain.apply(this, arguments); };   // 只有轉生角色到得了 100 以上
  }

  // 雙持：玩家 2026-10-28 移除「轉生後任何武器都能雙持」——照原本的職業規則（戰士雙斧等）。
  //   已經用轉生雙持拿在副手、照原規則不能拿的武器：讀檔／重算時自動卸回背包。
  var dropIllegalOff = function () {
    try {
      var p = player; if (!p || !p.eq || !p.eq.offwpn) return;
      var ok = typeof window.dualWieldOffhandOk === 'function' ? window.dualWieldOffhandOk() : false;
      var wOk = typeof window.warriorDualWieldWpnOk === 'function' ? window.warriorDualWieldWpnOk(p.eq.offwpn.id) : false;
      if (ok && wOk) return;
      if (typeof unequipItem === 'function') { unequipItem('offwpn'); logSys('<span class="text-amber-300">轉生不再能任意雙持：副手武器已卸下放回背包。</span>'); }
    } catch (e) {}
  };
  if (typeof window.loadGame === 'function') { var oLoadDW = window.loadGame; window.loadGame = function () { var r = oLoadDW.apply(this, arguments); setTimeout(dropIllegalOff, 0); return r; }; }

  // ── 轉生點數（玩家 2026-11-01 19:16）──
  var LV_PTS = 51, ATTR6 = ['str', 'dex', 'con', 'int', 'wis', 'cha'], ATTR_N = { str: '力量', dex: '敏捷', con: '體質', int: '智力', wis: '精神', cha: '魅力' };
  // 收回 n 點：先扣未分配的升級點數，再照各屬性配點的比例扣（保留原本的配點比例；餘數給小數部分大的）
  var refundPts = function (p, n) {
    var out = { bonus: 0 }; p.alloc = p.alloc || {};
    var b = Math.min(n, Math.max(0, Math.floor(Number(p.bonus) || 0))); p.bonus = (Math.floor(Number(p.bonus) || 0)) - b; out.bonus = b; n -= b;
    var tot = ATTR6.reduce(function (t, k) { return t + Math.max(0, Number(p.alloc[k]) || 0); }, 0);
    if (n <= 0 || tot <= 0) return out;
    if (n >= tot) { ATTR6.forEach(function (k) { var v = Math.max(0, Number(p.alloc[k]) || 0); if (v) { out[k] = v; p.alloc[k] = 0; } }); return out; }
    var cut = {}, rest = n, fr = [];
    ATTR6.forEach(function (k) { var v = Math.max(0, Number(p.alloc[k]) || 0), x = v * n / tot; cut[k] = Math.floor(x); rest -= cut[k]; fr.push([k, x - cut[k], v]); });
    fr.sort(function (a, b) { return (b[1] - a[1]) || (b[2] - a[2]); });
    for (var i = 0; i < fr.length && rest > 0; i++) { if (cut[fr[i][0]] < fr[i][2]) { cut[fr[i][0]]++; rest--; } }
    ATTR6.forEach(function (k) { if (cut[k]) { p.alloc[k] = (Number(p.alloc[k]) || 0) - cut[k]; out[k] = cut[k]; } });
    return out;
  };
  var rfText = function (rf) {
    var parts = []; if (rf.bonus) parts.push('未分配 ' + rf.bonus);
    ATTR6.forEach(function (k) { if (rf[k]) parts.push(ATTR_N[k] + ' −' + rf[k]); });
    return parts.length ? '（' + parts.join('、') + '）' : '';
  };
  var fixNeeded = function (p) { return !!(p && p.cls && p.rebirth > 0 && !p.classicMode && !p._afkRebirthPtsFix); };
  var respecced = function (p) { try { var b = createBase[p.cls]; return !!(b && p.base && ATTR6.every(function (k) { return (Number(p.base[k]) || 0) === (Number(b[k]) || 0); })); } catch (e) { return false; } };
  // 補正（已經轉生的角色，一次）：leveled＝轉生時有回到 Lv1（重練時又拿了一次 Lv50 以後的點數）
  var fixPts = function (leveled) {
    var p = player; if (!fixNeeded(p)) return null;
    var res;
    if (!leveled) res = { kind: 'stay', msg: '等級沒有回到 1，Lv50～100 的點數只拿過一次，不用扣。之後升級照常拿點數。' };
    else if (respecced(p)) res = { kind: 'respec', msg: '轉生後用過回憶蠟燭重新配點（創角點數＋(等級−49)），點數已經正確，不用扣。' };
    else { var rf = refundPts(p, LV_PTS); p._afkRebirthRefund = rf; res = { kind: 'refund', rf: rf, msg: '收回轉生前 Lv50～100 的 ' + LV_PTS + ' 點升級點數' + rfText(rf) + '。' }; }
    p._afkRebirthPtsFix = 1;
    try { calcStats(); updateUI(); renderTabs(true); saveGame(); } catch (e) {}
    try { logSys('<span class="text-amber-200">轉生點數校正：' + res.msg + '</span>'); } catch (e) {}
    return res;
  };
  var fixHtml = function () {
    var p = player;
    if (!fixNeeded(p)) return '';
    var held = ATTR6.reduce(function (t, k) { return t + (Number(p.alloc && p.alloc[k]) || 0); }, 0) + (Math.floor(Number(p.bonus) || 0));
    return '<div id="afk-rb-fix" style="margin-top:10px;border:1px solid #92400e;border-radius:8px;padding:10px;background:#1c140c;color:#fde68a;font-size:13px;line-height:1.7">'
      + '<div style="font-weight:700;font-size:14px;margin-bottom:4px">轉生點數校正</div>'
      + '<div style="color:#e7d3a8">轉生的規則改成：轉生時收回 Lv50～100 拿到的 ' + LV_PTS + ' 點升級點數，練回 Lv50 以後再拿回來（不重複拿）。這個角色是在改規則之前轉生的，請選一個符合的情況（每個角色只能校正一次）：</div>'
      + '<div style="color:#94a3b8;font-size:12px;margin:4px 0">目前：Lv' + (p.lv || 1) + '，配點＋未分配共 ' + held + ' 點。</div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">'
      + '<button type="button" class="btn" data-rbfix="1" style="flex:1 1 220px;padding:6px 10px;border-radius:6px;border:1px solid #f59e0b;background:#78350f;color:#fff;font-weight:700">轉生後回到 Lv1 重新練（收回 ' + LV_PTS + ' 點）</button>'
      + '<button type="button" class="btn" data-rbfix="0" style="flex:1 1 220px;padding:6px 10px;border-radius:6px;border:1px solid #64748b;background:#1e293b;color:#e2e8f0;font-weight:700">轉生後還是 Lv100（被雇用時轉生）</button>'
      + '</div></div>';
  };
  // 掛在奧拉奇里亞的視窗最後面（afk-arts 的 embed 畫完後呼叫；afk-npctabs 會把它變成「轉生點數校正」分頁）
  window.__afkRebirthFixMount = function (div) {
    try {
      if (!div || !fixNeeded(player) || div.querySelector('#afk-rb-fix')) return;
      var w = document.createElement('div'); w.innerHTML = fixHtml(); var box = w.firstChild; if (!box) return;
      div.appendChild(box);
      box.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-rbfix]'); if (!b) return;
        var leveled = b.getAttribute('data-rbfix') === '1';
        var go = function () { var res = fixPts(leveled); if (res) box.innerHTML = '<div style="font-weight:700">轉生點數校正完成</div><div>' + res.msg + '</div>'; };
        var msg = leveled ? '收回轉生前 Lv50～100 的 ' + LV_PTS + ' 點升級點數（先扣未分配的，再照各屬性配點的比例扣）。\n每個角色只能校正一次，確定嗎？' : '確認這個角色轉生後等級一直是 Lv100、沒有回到 Lv1？\n（不扣點數，只記錄已校正）';
        if (window.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '轉生點數校正', message: msg, okText: '確定', cancelText: '取消', onOk: go }); else if (confirm(msg)) go();
      });
    } catch (e) { console.warn('[AFK-rebirth] 點數校正', e); }
  };

  // 轉生
  window.doRebirth = function (force) {
    if (!player) return { ok: false, msg: '請先進入遊戲。' };
    if (reborn()) return { ok: false, msg: '這個角色已經輪迴轉生過了。' };
    if ((player.lv || 1) < 100) return { ok: false, msg: '需要 Lv100 才能輪迴轉生。' };
    var go = function () {
      // 先量 Lv100 與 Lv1 的 HP／MP 差（同一身裝備），轉生後保留這段等級成長
      var hp100 = 0, mp100 = 0, hp1 = 0, mp1 = 0;
      try { player.rebirthHpKeep = 0; player.rebirthMpKeep = 0; player.lv = 100; calcStats(); hp100 = player.mhp; mp100 = player.mmp; player.lv = 1; calcStats(); hp1 = player.mhp; mp1 = player.mmp; } catch (e) {}
      player.rebirth = 1;
      player.rebirthHpKeep = Math.max(0, Math.round(hp100 - hp1));
      player.rebirthMpKeep = Math.max(0, Math.round(mp100 - mp1));
      player.lv = 1; player.exp = 0;
      try { var rf = refundPts(player, LV_PTS); player._afkRebirthRefund = rf; player._afkRebirthPtsFix = 2;
        logSys('<span class="text-amber-200">Lv50～100 拿到的 ' + LV_PTS + ' 點升級點數收回了' + rfText(rf) + '——練回 Lv50 以後每升一級再拿回來。</span>'); } catch (e) {}
      try { calcStats(); } catch (e) {}
      player.hp = player.mhp; player.mp = player.mmp;
      try { logSys('<span class="c-sherine font-bold">輪迴已畢。</span><span class="text-fuchsia-200">你走過了死與生的邊界，再啟新生——回到 Lv1，保留屬性（Lv50～100 的升級點數收回，練回來再拿）；屬性上限提升至 200、裝備不限職業、面板能力 +50，治療藥水的基礎補量變為 3 倍。</span>'); } catch (e) {}
      try { updateUI(); renderTabs(true); saveGame(); } catch (e) {}
    };
    if (force) { go(); return { ok: true }; }
    var msg = '輪迴轉生後等級回到 1、經驗歸零（屬性、技能、裝備、背包都保留；Lv50～100 拿到的 51 點升級點數收回，練回 Lv50 以後再拿回來）。\n獲得：屬性上限 200、裝備不限職業、面板能力 +50；治療藥水基礎補量變為 3 倍（例如 5～80 → 15～240）。\n每個角色只能轉生一次，確定嗎？';
    if (window.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '輪迴轉生', message: msg, okText: '轉生', cancelText: '取消', danger: true, onOk: go });
    else if (confirm(msg)) go();
    return { ok: true, pending: true };
  };
  // 轉生後的治癒魔法：額外強制回復最大 HP 的 20%（全體治癒類 10%）
  var HEAL_SK = ['sk_heal1', 'sk_heal_mid', 'sk_heal2', 'sk_full_heal', 'sk_regen', 'sk_elf_lifespring', 'sk_elf_lifebless'];
  if (typeof window.rollHealingSpell === 'function') {
    var oRoll = window.rollHealingSpell;
    window.rollHealingSpell = function (sk, dS, caster, target) {
      var v = oRoll.apply(this, arguments);
      try {
        if (v > 0 && caster && caster.rebirth > 0 && sk && HEAL_SK.some(function (id) { return DB.skills[id] === sk; })) {
          var mx = (typeof healingSpellTargetMhp === 'function') ? healingSpellTargetMhp(target) : (target && target.mhp) || 0;
          v += Math.floor((Number(mx) || 0) * (sk.groupHeal ? 0.10 : 0.20));
        }
      } catch (e) {}
      return v;
    };
  }
  // 精通之道（漢）：轉生後顯示「刻苦修行完全精通」（四種精通全部生效，不必再選）
  if (typeof window.renderHanNPC === 'function') {
    var oHan = window.renderHanNPC;
    window.renderHanNPC = function (div) {
      if (!reborn() || !div || typeof MASTERY_DATA === 'undefined' || !MASTERY_DATA[player.cls]) return oHan.apply(this, arguments);
      var md = MASTERY_DATA[player.cls];
      var cards = Object.keys(md.list).map(function (k) {
        var m = md.list[k];
        return '<div class="bg-slate-800/70 border-2 border-yellow-500/70 rounded p-3 text-left"><div class="font-bold text-yellow-300">★ ' + m.n + '</div><div class="text-xs text-slate-300 mt-1 leading-relaxed">' + (m.d || m.msg || '') + '</div></div>';
      }).join('');
      div.innerHTML = '<div class="flex flex-col gap-3 p-2 items-center">'
        + '<div class="text-amber-200 font-bold text-lg tracking-widest">—— 精 通 之 道 ——</div>'
        + '<div class="text-sm text-slate-300">目前精通：<span class="text-yellow-300 font-bold">刻苦修行完全精通</span></div>'
        + '<div class="text-slate-400 text-xs">漢：走過輪迴的人，已經把四條路都走完了。四種精通同時生效，不必再選。</div>'
        + '<div class="grid gap-2 w-full max-w-[560px]" style="grid-template-columns:1fr 1fr;">' + cards + '</div></div>';
    };
  }
  // 裝備圖（嵌入式裝備面板）：雙持時在左右兩格標「主手／副手」，滑過顯示名稱（玩家 2026-10-27：看不出左右手各拿什麼）
  (function () {
    var tag = function () {
      try {
        var host = document.getElementById('equipment-window-slots'); if (!host || typeof player === 'undefined' || !player || !player.eq) return;
        var w = player.eq.wpn, o = player.eq.offwpn;
        [[w, '主手'], [o, '副手']].forEach(function (x) {
          if (!x[0] || !o) return;
          var el = host.querySelector('[data-tip-uid="' + x[0].uid + '"]'); if (!el || el.querySelector('.afk-hand-tag')) return;
          var t = document.createElement('span'); t.className = 'afk-hand-tag'; t.textContent = x[1]; el.appendChild(t);
          var d = DB.items[x[0].id]; if (d) el.setAttribute('aria-label', x[1] + '：' + d.n);
        });
      } catch (e) {}
    };
    var st = document.createElement('style');
    st.textContent = '.afk-hand-tag{position:absolute;z-index:10;left:50%;top:-1px;transform:translate(-50%,-60%);padding:0 4px;font-size:10px;line-height:14px;border-radius:3px;background:#211e22;border:1px solid #a97a50;color:#e8c48a;white-space:nowrap;pointer-events:none}';
    var root = document.head || document.documentElement; if (root && root.appendChild) root.appendChild(st);
    var hook = function () {
      var host = document.getElementById && document.getElementById('equipment-window-slots'); if (!host || typeof MutationObserver === 'undefined') return false;
      new MutationObserver(tag).observe(host, { childList: true }); tag(); return true;
    };
    try { if (!hook() && document.addEventListener) document.addEventListener('DOMContentLoaded', hook); } catch (e) {}
  })();
  // 隱藏規則（Ping 11-13 21:46）：主屬性魅力（初始＋配點）滿 200，商店買東西 1 折；裝備、道具、萬能藥堆出來的不算。不寫進任何玩家看得到的文字。
  var chaBase = function () { try { var p = player; if (!p || p.classicMode) return 0; return (Number(p.base && p.base.cha) || 0) + (Number(p.alloc && p.alloc.cha) || 0); } catch (e) { return 0; } };
  (function () {
    var o = window.shopPrice; if (typeof o !== 'function' || o.__afkCha) return;
    var f = function (base) { var v = o.apply(this, arguments); try { if (chaBase() >= 200 && v > 0) return Math.max(1, Math.floor(v * 0.1)); } catch (e) {} return v; };
    f.__afkCha = true; window.shopPrice = f; try { (0, eval)('shopPrice = window.shopPrice'); } catch (e) {}
  })();
  window.__afkRebirth = { reborn: reborn, potionMultiplier: potionMultiplier, LV_PTS: LV_PTS, refundPts: refundPts, fixPts: fixPts, fixNeeded: fixNeeded };
  console.log('[AFK-rebirth] 已啟用：輪迴轉生');
})();

}catch(e){try{console.error("[pack] afk-rebirth.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-ancient.js */
/* ============================================================================
 * afk-ancient.js — 古代藥水系列＋席琳夢域鏡補血 ×1.5（玩家 2026-10-25 指定；2026-10-28 由 ×3 降為 ×1.5）
 *
 * 古代藥水（天堂透視鏡：古代體力恢復劑系列；本作補量依原作 ×10）
 *   古代體力恢復劑       100～160   2,000 金幣
 *   古代強力體力恢復劑   160～480   6,000 金幣
 *   古代終極體力恢復劑   480～540   20,000 金幣
 *   另有 30／45／300 瓶裝的藥水包（開啟得到藥水）
 *   商店：所有賣白色藥水的商人；喝藥水的下拉選單也能選（傭兵、寵物共用隊長的設定）
 *
 * 席琳夢域鏡：所有治癒藥水的「基礎補量」×1.5（面板「藥水恢復量」旁顯示）
 *   例：古代終極 480～540 → 720～810；之後才算體質／娃娃加成、轉生 ×3、命運迴響等，最後才是四龍的死亡藥水
 * ========================================================================== */
(function () {
  'use strict';
  if (typeof DB === 'undefined' || !DB.items) return;
  var POTS = [
    ['potion_heal_anc1', '古代體力恢復劑', 100, 160, 2000, 'text-rose-300', '古代體力恢復劑.png', '古代人以失傳的鍊金術調配的治癒藥水，玻璃瓶上刻著已經沒人讀得懂的文字。'],
    ['potion_heal_anc2', '古代強力體力恢復劑', 160, 480, 6000, 'text-amber-300', '古代強力體力恢復劑.png', '古代戰士出征前一定會帶上的濃縮藥劑，喝下時能聽見遠方戰鼓的回音。'],
    ['potion_heal_anc3', '古代終極體力恢復劑', 480, 540, 20000, 'text-sky-200', '古代終極體力恢復劑.png', '據說是殷海薩的神官為聖戰調製的秘藥。瓶底沉著一點點不會溶解的光。']
  ];
  POTS.forEach(function (x) {
    if (DB.items[x[0]]) return;
    DB.items[x[0]] = { n: x[1], type: 'pot', req: 'all', p: x[4], c: x[5], val: Math.round((x[2] + x[3]) / 2), valMin: x[2], valMax: x[3], gachaWeight: 0,
      img: 'assets/icons/items/' + x[6], d: x[7] + '恢復 ' + x[2] + '～' + x[3] + ' 點體力（天堂透視鏡：古代體力恢復劑系列）。席琳夢域鏡中基礎補量 ×1.5。' };
  });
  // 濃縮古代藥水（玩家 2026-11-02 01:02）：一罐＝三罐古代藥水的補量；工匠薩克的濃縮藥水配方改做這個（古代藥水 ×3＋金幣），圖示沿用原本的濃縮藥水
  var CPOTS = [
    ['potion_heal_canc1', '濃縮古代體力恢復劑', 'potion_heal_anc1', 'text-rose-300', 'assets/icons/ttmi/i158.png'],
    ['potion_heal_canc2', '濃縮古代強力體力恢復劑', 'potion_heal_anc2', 'text-amber-300', 'assets/icons/items/食人巨魔的血.png'],
    ['potion_heal_canc3', '濃縮古代終極體力恢復劑', 'potion_heal_anc3', 'text-sky-200', 'assets/icons/ttmi/i159.png']
  ];
  CPOTS.forEach(function (x) {
    var b = DB.items[x[2]]; if (!b || DB.items[x[0]]) return;
    var lo = b.valMin * 3, hi = b.valMax * 3;
    DB.items[x[0]] = { n: x[1], type: 'pot', req: 'all', p: b.p * 3, c: x[3], val: Math.round((lo + hi) / 2), valMin: lo, valMax: hi, gachaWeight: 0, img: x[4], afkCondensed: x[2],
      d: '把三罐' + b.n + '濃縮成一罐。恢復 ' + lo + '～' + hi + ' 點體力（＝' + b.n + ' ×3）。奇岩的工匠 薩克用' + b.n + ' ×3 製作。' };
  });
  var PACKS = [['potion_anc_pack2_30', 'potion_heal_anc2', 30], ['potion_anc_pack3_30', 'potion_heal_anc3', 30], ['potion_anc_pack2_45', 'potion_heal_anc2', 45], ['potion_anc_pack3_45', 'potion_heal_anc3', 45], ['potion_anc_pack2_300', 'potion_heal_anc2', 300], ['potion_anc_pack3_300', 'potion_heal_anc3', 300]];
  PACKS.forEach(function (x) {
    var t = DB.items[x[1]]; if (!t || DB.items[x[0]]) return;
    DB.items[x[0]] = { n: t.n + x[2] + '個包', type: 'etc', p: Math.round(t.p * x[2] * 0.95), c: t.c, gachaWeight: 0, eff: 'afk_pack', afkPack: { id: x[1], n: x[2] }, img: t.img,
      d: '用皮繩捆好的一包' + t.n + '。開啟能獲得' + t.n + ' ' + x[2] + ' 個。' };
  });
  if (typeof window.useItem === 'function') {
    var oUse = window.useItem;
    window.useItem = function (u) {
      try {
        var it = (player.inv || []).find(function (i) { return i && i.uid === u; }), d = it && DB.items[it.id];
        if (d && d.afkPack && DB.items[d.afkPack.id]) {
          it.cnt = (it.cnt || 1) - 1;
          if (it.cnt <= 0) player.inv = player.inv.filter(function (i) { return i.uid !== u; });
          gainItem(d.afkPack.id, d.afkPack.n, true, true);
          logSys('你解開了' + d.n + '，得到 ' + DB.items[d.afkPack.id].n + ' ×' + d.afkPack.n + '。');
          try { if (typeof closeModal === 'function') closeModal(); renderTabs(); updateUI(); saveGame(); } catch (e) {}
          return;
        }
      } catch (e) {}
      return oUse.apply(this, arguments);
    };
  }
  // 商店：賣白色藥水的商人一起賣古代藥水與藥水包
  if (typeof window.getShopItemsForNpc === 'function') {
    var oShop = window.getShopItemsForNpc;
    window.getShopItemsForNpc = function () {
      var r = oShop.apply(this, arguments);
      try { if (r && r.indexOf('potion_ult') >= 0) { var add = POTS.map(function (x) { return x[0]; }).concat(PACKS.map(function (x) { return x[0]; })).filter(function (id) { return DB.items[id] && r.indexOf(id) < 0; }); var at = r.indexOf('potion_ult') + 1; r = r.slice(0, at).concat(add, r.slice(at)); } } catch (e) {}
      return r;
    };
  }
  // 喝藥水的下拉選單
  try {
    var sel = document.getElementById('set-pot');
    if (sel) POTS.concat(CPOTS.map(function (x) { return [x[0], x[1], 0, 0, 0, x[3]]; })).forEach(function (x) { if (sel.querySelector('option[value="' + x[0] + '"]')) return; var o = document.createElement('option'); o.value = x[0]; o.textContent = x[1]; o.className = x[5]; sel.appendChild(o); });
  } catch (e) {}

  // ── 席琳夢域鏡：治癒藥水基礎補量 ×1.5 ──
  var dreamOn = function () { try { return !!(player && player.sherineDream && player.sherineMad); } catch (e) { return false; } };
  var DREAM_POT = 1.5;
  if (typeof window.potionHealBase === 'function') {
    var oPHB = window.potionHealBase;
    window.potionHealBase = function () { var v = oPHB.apply(this, arguments); return dreamOn() ? Math.floor(v * DREAM_POT) : v; };
  }
  if (typeof window._updateUIImpl === 'function') {
    var oUI = window._updateUIImpl;
    window._updateUIImpl = function () {
      var r = oUI.apply(this, arguments);
      try {
        var el = document.getElementById('dt-potion'); if (!el) return r;
        var base = (player.rebirth > 0 ? 3 : 1) * (dreamOn() ? DREAM_POT : 1);
        if (base > 1) { var t = String(el.textContent).replace(/\s*·.*$/, '') + ' · 基礎 ×' + base + (dreamOn() ? '（夢域）' : ''); if (el.textContent !== t) el.textContent = t; }
      } catch (e) {}
      return r;
    };
  }
  window.__afkAncient = { CPOTS: CPOTS.map(function (x) { return x[0]; }), CBASE: CPOTS.map(function (x) { return x[2]; }), POTS: POTS.map(function (x) { return x[0]; }), PACKS: PACKS.map(function (x) { return x[0]; }), DREAM_POT: DREAM_POT };
  console.log('[AFK-ancient] 已啟用：古代藥水系列、席琳夢域鏡藥水 ×1.5');
})();

}catch(e){try{console.error("[pack] afk-ancient.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-arts.js */
/* ============================================================================
 * afk-arts.js — 轉生技藝（玩家 2026-10-21 指定）
 *
 * ‧轉生後到燃柳村找 奧拉奇里亞（女性 NPC）免費學習；每個職業兩種技藝「二選一」（可回來免費改選）
 * ‧技藝效果見下方 ARTS 的說明文字；實作細節與近似處寫在 docs/rebirth-arts.md
 * ‧免死：席琳的永生、不屈命運、絕望身軀三者各自獨立；其他免死（命運迴響的「每場戰鬥免死一次」）共用一個 30 秒冷卻
 * ‧傭兵：轉生後招傭兵得到「同袍戰陣」：上場人數每 4 人全隊普攻多 1 次（上限 5 次，16 人＝5 次），
 *   這些追加攻擊不觸發任何特效，傷害＝武器最大值；（2026-11-02 起：16 人減半改成同一門技藝的人數懲罰——同一門第 3 人起全部 −15%、第 4 人起再 −20%，16 人滿隊加倍，只扣技藝倍率）
 * 掛點：只包 window 上的函式（傷害用前後 HP 差補算），不改核心檔。須排在 afk-relicplus、afk-corrupt、afk-dreamstar、afk-rebirth 之後。
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('arts')) return;
  if (typeof window.recomputeStats !== 'function') { console.warn('[AFK-arts] 找不到 recomputeStats，略過'); return; }

  // 2026-11-02 02:56（玩家）：幻刃 ×2（減傷 15%、吸血 2%）、織命 ×2（吸血 2%）、四元素主宰一般攻擊 ×8、殷海薩一般攻擊 ×5；16 人減半改成同一門技藝的人數懲罰（artPen）
  // 2026-10-28 八職業平衡（冷門職業加強，數值集中在這裡）：騎士傷害 ×3、幻刃 ×5、織命 ×4、四元素主宰 ×15、殷海薩 ×17、魔血 +50%；
  //   （第二輪 2026-10-29 的新數值見 docs/class-balance.md）減傷：萬兵之道 30%、魔血咒者 20%、幻刃術士 30%；吸血：萬兵之道／魔血咒者／幻術士兩門 5%、時流暗殺者 1%（2026-10-28 晚 3% → 1%）。依據見 docs/class-balance.md
  var W = window; W.__afkArtTune = W.__afkArtTune || { knight: 3.5, arms: 2.5, sorc: 3.5, life: 3.5, illuPhantom: 7, ruler: 7, god: 4, ein: 6, classOut: { mage: 1 }, classPet: { mage: 1.2 }, dmag: 2.5, fuse: 4.5, minionMage: 0.8, athAttr: 2, athMag: 50, fafPanel: 0.5, fafAxe: 0.7, kdark: 3, kdoom: 0.3, dtime: 1.6, armsDr: 0.3, timeDr: 0, darkDr: 0.2, sorcDr: 0.15, leech: 0.05, illuLeech: 0.02, timeLeech: 0.01 };
  // 職業平衡係數（2026-10-29）：該職業的魔法基礎傷害與召喚物／夥伴傷害再乘上這個倍率（取整）；法師 ×0.72
  var clsOfStats = function (d) { try { if (typeof player !== 'undefined' && player && player.d === d) return player.cls; var a = (player && player.allies || []).find(function (x) { return x && x.d === d; }); return a ? a.cls : null; } catch (e) { return null; } };
  var classK = function (cls) { var t = W.__afkArtTune.classOut; return (cls && t && t[cls]) || 1; };
  // Ping 11-13 02:25：法師魔法基礎 ×0.72 → ×1；召喚物、夥伴 ×0.72 → ×1.2
  var classPetK = function (cls) { var t = W.__afkArtTune.classPet; return (cls && t && t[cls]) || classK(cls); };
  if (typeof W.magicBaseDamage === 'function') {
    var oMBD = W.magicBaseDamage;
    W.magicBaseDamage = function (rolled, dStats) { var v = oMBD.apply(this, arguments); try { var k = classK(clsOfStats(dStats)); if (k !== 1 && v > 0) v = Math.max(1, Math.floor(v * k)); } catch (e) {} return v; };
  }
  // 法師面板分給寵物、召喚物（Ping 11-13 03:02／03:11 換算定案）：s＝你自己是法師 60%（隊長）、法師傭兵 30%
  //   每次攻擊 +s×(魔法傷害＋額外傷害＋力量＋智力)；命中 +s×(魔法命中＋敏捷)；爆擊率 s×魔法爆擊%，爆擊 ×(1＋s×魔法爆擊傷害%)；
  //   寵物最大 HP +s×體質×10；寵物 MP 恢復 +s×精神÷10；魅力不算。
  var PANEL_LEAD = 0.6, PANEL_ALLY = 0.3;
  var panelS = function (owner) { if (!owner || owner.cls !== 'mage' || owner.classicMode) return 0; var p = (typeof player !== 'undefined') ? player : null; return owner === p ? PANEL_LEAD : PANEL_ALLY; };
  var N0 = function (x) { return Number(x) || 0; };
  var panelHit = function (owner, v) {
    var k = panelS(owner); if (!k) return v; var d = owner.d || {};
    v += k * (N0(d.magicDmg) + N0(d.extraDmg) + N0(d.str) + N0(d.int));
    if (Math.random() * 100 < k * N0(d.magicCrit)) v *= 1 + k * N0(d.magicCritDmg) / 100;
    return Math.max(1, Math.floor(v));
  };
  var panelHitBonus = function (owner) { var k = panelS(owner), d = (owner && owner.d) || {}; return k ? Math.floor(k * (N0(d.magicHit) + N0(d.dex))) : 0; };
  var wrapFn = function (name, mk) { if (typeof W[name] !== 'function' || W[name]._afkPanel) return; var f = mk(W[name]); f._afkPanel = true; W[name] = f; try { (0, eval)(name + ' = window.' + name); } catch (e) {} };
  wrapFn('petDerive', function (o) { return function () { var r = o.apply(this, arguments); try { var pl = P(); if (r && panelS(pl)) { var d = pl.d || {}, k = panelS(pl); r.hit = (r.hit || 0) + panelHitBonus(pl); r.mpRegBonus = (r.mpRegBonus || 0) + Math.floor(k * N0(d.wis) / 10); } } catch (e) {} return r; }; });
  wrapFn('petMhpEff', function (o) { return function () { var v = o.apply(this, arguments); try { var pl = P(), k = panelS(pl); if (k) v += Math.floor(k * N0(pl.d && pl.d.con) * 10); } catch (e) {} return v; }; });
  ['_sumDerive', '_zmbDerive'].forEach(function (fn) { wrapFn(fn, function (o) { return function (x, owner) { var r = o.apply(this, arguments); try { var ow = owner || P(); if (r && panelS(ow)) r = Object.assign({}, r, { hit: (r.hit || 0) + panelHitBonus(ow) }); } catch (e) {} return r; }; }); });
  var hookCompanion = function () {   // 召喚術（v2）、寵物等夥伴的傷害走 AFK_RELIC_RUNTIME.companionDamage
    var R = W.AFK_RELIC_RUNTIME; if (!R || typeof R.companionDamage !== 'function' || R.companionDamage._afkCls) return;
    var o = R.companionDamage;
    R.companionDamage = function (owner, s, t, dmg) { var v = o.apply(this, arguments); try { if (v > 0) v = panelHit(owner, v); } catch (e) {} try { var k = classPetK(owner && owner.cls); if (k !== 1 && v > 0) v = Math.max(1, Math.floor(v * k)); } catch (e) {} return v; };
    R.companionDamage._afkCls = true;
  };
  try { hookCompanion(); document.addEventListener('DOMContentLoaded', hookCompanion); } catch (e) {}
  if (typeof W.summonDamageMult === 'function') {
    var oSDM = W.summonDamageMult;
    W.summonDamageMult = function (sm, owner) { var v = oSDM.apply(this, arguments); try { var k = classPetK(owner && owner.cls); if (k !== 1) v = v * k; } catch (e) {} return v; };
  }
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var P = function () { return (typeof player !== 'undefined' && player) ? player : null; };
  var tk = function () { return S().ticks || 0; };
  var MS = function () { return (typeof mapState !== 'undefined' && mapState) ? mapState : null; };
  var log = function (h, c) { try { if (!S().ff && typeof logCombat === 'function') logCombat(h, c || 'player-special'); } catch (e) {} };
  var tag = function (n, c) { return '<span class="font-bold" style="color:' + (c || '#f0abfc') + ';text-shadow:0 0 6px ' + (c || '#a21caf') + '">【' + n + '】</span>'; };
  var nm = function (p) { return p === P() ? '你' : (p._allyName || '傭兵'); };

  // ── 技藝資料 ──
  // 傳說句（玩家 2026-10-23：文字要有意境），顯示在效果說明前面
  var ARTS_LORE = {"r_sword": "亞丁王族代代相傳的劍誓：以血起誓，以血還血。劍刃每飲一次敵人的血，持劍者的意志便更熾烈一分。", "r_rally": "王者振臂一呼，血盟的旗幟便在戰場上揚起，所有同伴的刀鋒都指向同一個方向。", "w_fate": "命運越是將他推向死亡，他的劍便迴響得越響亮。倒下又站起，正是騎士的宿命。", "w_arms": "歷經百戰的騎士，早已把每一種兵器都練成了自己的手臂；連屠龍劍的鋒芒，也在他手中重現。", "m_shilen": "受死亡女神席琳垂青的術士。從冥界召回的僕從早已死過一次，再也不知何謂死亡。", "m_atheist": "不再向殷海薩、也不再向任何神祇祈禱的法師。他只相信自己掌中的魔力——連諸神都得為此付出代價。", "e_einhasad": "受光明女神殷海薩祝福的妖精，跟隨她的屬性精靈化為元素之神。", "e_ruler": "以一己之身統御地、水、火、風的妖精。世界樹下的四大精靈，都聽從她的號令。", "d_time": "沐浴於時之流的暗殺者。你眨一次眼，他的刀已落下兩次。", "d_magic": "以魔力為血的黑暗妖精，每一道咒文都會在回音中再響一次。", "i_sorc": "把幻象磨成利刃的幻術士，真與假的界線在他手中消失。", "i_life": "將傷痛編織成生命的幻術士，越是受傷，越是頑強。", "k_dark": "向闇之龍獻上血肉的龍騎士。血契換來足以焚盡一切的力量，也讓自己的血一點一點流乾。", "k_doom": "捨棄兵刃、只以絕望為武器的龍騎士，在夢的盡頭等著屠龍。", "n_fafurion": "狂戰士的斧刃上沒有退路。他把自己的血也算進了這場殺戮，越痛，砍得越深。", "n_heine": "世代守望海音的戰士，日夜面向深海。他守著這片土地，也等著水龍法利昂浮出海面的那一天。"};
  var ARTS = {
    r_sword:     { cls: 'royal',    n: '血誓王劍',   d: '勇猛意志的發動率提升到 50%（傷害 ×1.5 不變），發動時同時施放吸血鬼之吻（效果 ×2）。一般攻擊吸取 30% 傷害轉為 HP；一般攻擊追加 1 次。' },
    r_rally:     { cls: 'royal',    n: '王者號令',   d: '你每次一般攻擊，自己追加 1 次，寵物與召喚物各追加 1 次攻擊。號令之下，全隊（玩家、傭兵、寵物、召喚物、護衛）受到的物理傷害 −50%（可與聖結界疊加，合計上限 75%，屬性傷害不算）。發號令的王者本人在所有減傷算完後再 −50%。' },
    w_fate:      { cls: 'knight',   n: '命運迴響',   d: '造成的傷害 ×4.5。所有回復 +100%、HP 自然恢復 ×10 且每 4 秒一次、HP +5000、傷害減免 +50、五種屬性抗性 +200；每 5 秒一次，受到的傷害減半（真傷、物理、魔法、屬性都算）。HP<50% 觸發不屈命運：HP 全滿、效果 ×2；HP<30% 觸發絕望身軀：HP 全滿、效果 ×3，並獲得每場戰鬥一次的免死。騎士挺身在前：敵人優先攻擊你，你額外減傷 10%，之後再扣 500 點最終減傷（真實減傷）。身為傭兵時，代為承受其他傭兵受到的攻擊與魔法傷害 50%（王的 10% 真實傷害不轉；最多扛到自己剩 1 HP）。領域：對頭目的傷害 +10%。' },
    w_arms:      { cls: 'knight',   n: '萬兵之道',   d: '造成的傷害 ×3.5。百戰之軀：受到的傷害 −30%，一般攻擊造成傷害的 5% 轉為 HP。破甲：無視目標的硬皮。龍的一擊（屠龍劍的力量）：一般攻擊 80% 機率對全場敵人造成 3D(力量)+30 必中固定傷害。粉身碎骨：目標沒有硬皮時，重擊傷害 ×2。致命創傷：命中後目標 5 秒內受到的物理傷害 +20%；近距離命中 +50。首擊：對每個敵人的第一擊，武器骰改用最大值 ×10（跟神話變身的首擊加成各算各的）；穿雙子座聖衣時，首擊變成前五擊傷害 ×30；穿金牛座聖衣 AC −100、魔防 +100、五屬性抗性 +100、傷害減免 +10。領域：一般攻擊傷害 +15%。' },
    m_shilen:    { cls: 'mage',     n: '席琳眷屬',   d: '召喚術一口氣召喚 20 隻（召喚儀式的魔術布的召喚上限加成另外加上去）；寵物與召喚物的命中、魔防、每次攻擊的傷害、每次受擊的減免都 +(WIS+INT)×0.8，而且不會死亡（HP 最低 1）。召喚後立刻融合成一隻融合魔獸（生命是全部加總，傷害 ×4.5；超過 20 隻時傷害再照隻數 ÷ 20 提高），每 3 秒隨機施放雷霆風暴／龍捲風／極光雷電／燃燒的火球（傷害照法師魔法計算）。領域：在席琳夢域鏡造成的傷害 +15%；寵物與召喚物的傷害 +15%。' },
    m_atheist:   { cls: 'mage',     n: '背神者',   d: '背神狀態中：魔法傷害 +50、魔法命中 +100，每 5 秒自動施放一次屬性魔法武器效果（四屬性輪流，威力 ×2，不耗 MP；傭兵 10 秒一次、效果 ×0.8）。進入戰鬥 1 分鐘時否定諸神：所有敵人扣最大 HP 20%（死亡女神席琳只扣 5%），之後陷入虛弱 5 分鐘（沒有背神狀態的加成，造成的傷害 −15%），5 分鐘後再次進入背神狀態。領域：魔法傷害 +30%；自己施放時 MP 消耗 +50%，範圍攻擊魔法沒有 3 秒冷卻。' },
    e_einhasad:  { cls: 'elf',      n: '殷海薩眷屬', d: '寵物、召喚物與屬性精靈的命中、魔防、每次攻擊的傷害、每次受擊的減免都 +(WIS+INT)×1.2，而且不會死亡（HP 最低 1）；屬性精靈化為元素神：傷害與 HP ×5；穿召喚儀式的魔術布多召喚的屬性精靈會一起融合成一尊融合元素神（生命加總、傷害 ×隻數）。殷海薩的光芒：一般攻擊傷害 ×7。領域：寵物與召喚物的傷害 +25%。' },
    e_ruler:     { cls: 'elf',      n: '四元素主宰',     d: '自動學會四種屬性的精靈魔法（換掉這門技藝也不會遺忘，只是不同屬性的不能施放）；四元素融合：全部精靈魔法增益加總 ×3 常駐。HP<50% 觸發不屈命運（HP 全滿）。面板能力 +50、近／遠／魔法爆擊 +15%；每次一般攻擊以近戰＋遠攻＋魔法三種一起計算，再受四元素加持（傷害 ×8）。' },
    d_time:      { cls: 'dark',     n: '時流暗殺者',     d: '會心一擊的 HP／MP 消耗減半；一般攻擊再多算 1.6 倍必定爆擊的傷害（傷害 ×2.6）。爆擊傷害 +50%、近距離爆擊率 +50%。HP<30% 觸發絕望身軀（HP 全滿）。一般攻擊造成傷害的 1% 轉為 HP。' },
    d_magic:     { cls: 'dark',     n: '魔血咒者',     d: '學會十階魔法；施放攻擊魔法後，咒文的回音會免費再施放一次，每次額外 +(WIS+INT)×1.5 傷害。MP 自然恢復 ×6、MP 恢復 +50、MP +500；黑暗妖精魔法 MP 消耗減半。HP<30% 時自動施放一輪四屬性五階五星魔法（每場戰鬥一次）。魔血護身：造成的傷害 +250%、受到的傷害 −20%，造成傷害的 5% 轉為 HP。' },
    i_sorc:      { cls: 'illusion', n: '幻刃術士',     d: '所有傷害 ×4.5；攻擊速度提升到每秒 2 次。幻象替身：受到的傷害 −15%，造成傷害的 2% 轉為 HP。領域：自己以外的隊友、寵物、守護者受到的傷害 −10%。' },
    i_life:      { cls: 'illusion', n: '織命術士',     d: '受到傷害的 50% 轉為治療（等於只受一半傷害）；治療減益效果減半，汙濁之水完全無效。生命之線：所有傷害 ×4.5，造成傷害的 2% 轉為 HP。領域：受到的治療、對隊友施放的治療 +25%。' },
    k_dark:      { cls: 'dragon',   n: '闇龍血契', d: '所有傷害 ×4，對四大龍再 +50%。血契的代價：每秒損失 100 HP（真實傷害，不會因此死亡）、受到的治療 −50%、四屬性抗性 −50。' },
    k_doom:      { cls: 'dragon',   n: '絕望屠龍者', d: '所有傷害 +30%。不能裝備武器。每秒攻擊一次，每一擊傷害 ×10；每次攻擊附加四屬性真實傷害各 100（對四大龍 1000）。吸血 100%、受到的治療 +500%、HP −1000。HP<50% 不屈命運：屬性傷害變 200；HP<30% 絕望身軀：變 500。暗夢星迴（單人）中效果 ×2、減傷 50%，不屈命運時四屬性抗性 +100、絕望身軀時 +200。' },
    n_fafurion:  { cls: 'warrior',   n: '血怒狂斧',   d: '狂戰士之道：整體基礎傷害 +50%；面板的近／遠距離與魔法的傷害、命中、額外傷害、額外命中都 ×1.5，近距離爆擊傷害 +100%（近距離爆擊率不變）；五種屬性抗性 +100、魔防 +100，但 AC +200（變差）。裝備斧系（鈍器）武器時，一般攻擊在左右手各一擊之外再追加一輪左右手（第二輪傷害 70%）。一般攻擊造成傷害的 5% 吸血。戰鬥開始後陷入「王的狂暴」：傷害、近距離命中 +20%，但每 10 秒失去最大 HP 20%（最低剩 1）；HP 自然恢復與喝藥水完全無效（吸血、別人的治療魔法照常）。' },
    n_heine:     { cls: 'warrior',   n: '海音守望者', d: '在海音地區：一般攻擊 50% 機率即死（頭目也算）、傷害 +100%、追加 1 次攻擊；HP 自然恢復 ×5、AC −1000、魔防 +1000。對法利昂：每秒攻擊一次、每一擊傷害 ×10、追加 5 次攻擊；吸血 30% 治療全隊（5 秒一次）；受到法利昂的傷害 −90%。敵人優先攻擊你，你額外減傷 10%。' }
  };
  var SAVES = { w_fate: { fate: 1, desp: 1 }, e_ruler: { fate: 1 }, d_time: { desp: 1 }, k_doom: { fate: 1, desp: 1 } };
  var ATTR5 = [['sk_meteor'], ['sk_fire_storm', 'sk_blizzard'], ['sk_thunder_storm', 'sk_tornado'], ['sk_earthquake', 'sk_blaze']];
  var FUSE_SK = ['sk_thunder_storm', 'sk_tornado', 'sk_aurora', 'sk_fireball'];

  var rawArt = function (p) { if (!p || !(p.rebirth > 0)) return null; var a = p.rebirthArt; return (a && ARTS[a] && ARTS[a].cls === p.cls) ? a : null; };
  // 同一門技藝全隊最多 ART_CAP 人生效（玩家 2026-10-28：不能整隊疊同一門強勢技藝）；順序：你 → 傭兵（招募順序）
  var ART_CAP = 4, capT = -1, capOk = null, capSeen = null, capMe = null;
  var artAllowed = function (p) {
    if (recompAlly() && capOk) return capOk.has(p) || !capSeen.has(p);   // 重算傭兵能力時 player 會暫時換成那名傭兵，沿用隊長視角的結果
    var me = P(); if (!me) return true;
    var party = [me].concat(GiranPartyView.combatAllies(me));
    var t = tk();
    if (t !== capT || !capOk || capMe !== me || capSeen.size !== party.length || (!capSeen.has(p) && party.indexOf(p) >= 0)) {
      capT = t; capMe = me; capOk = new Set(); capSeen = new Set(party); var n = {};
      party.forEach(function (x) { var a = x && rawArt(x); if (!a) return; n[a] = (n[a] || 0) + 1; if (n[a] <= ART_CAP) capOk.add(x); });
    }
    if (capOk.has(p)) return true;
    return !capSeen.has(p);   // 不在隊伍裡（例如招募前的預覽）不受限
  };
  var art = function (p) { var a = rawArt(p); return a && artAllowed(p) ? a : null; };
  W.__afkArtOf = art;
  // 命脈：狂戰士血脈「戰術精通」直接擁有血怒狂斧（與自己的技藝並存，副作用 ×2；afk-bloodline）
  var bx2 = function (p) { try { return art(p) !== 'n_fafurion' && !!(W.__afkBloodFaf && W.__afkBloodFaf(p)); } catch (e) { return false; } };
  var bfaf = function (p) { return art(p) === 'n_fafurion' || bx2(p); };
  var recompAlly = function () { return typeof _recomputingAlly !== 'undefined' && _recomputingAlly; };
  var isAllyObj = function (p) { return !!p && (p._slot !== undefined || (p === P() && recompAlly())); };
  var partyN = 1;
  // 2026-11-02 02:56（玩家）：16 人時傭兵技藝減半拿掉，改成「同一門技藝的人數懲罰」（見 artPen）；F 保留給其他地方用，固定 1
  var F = function (p) { return 1; };
  // 同一門技藝的人數懲罰（只扣技藝的傷害倍率）：同一門 2 人以內不扣；第 3 人起這門技藝的人全部 −15%；第 4 人起再 −20%（合計 −35%）；16 人滿隊時加倍（−30%／−70%）
  var PEN3 = 0.15, PEN4 = 0.20;
  var artPen = function (p) {
    var a = art(p); if (!a) return 0;
    var me = P(); if (!me) return 0;
    var n = [me].concat(GiranPartyView.combatAllies(me)).filter(function (x) { return x && art(x) === a; }).length;
    var pen = (n >= 3 ? PEN3 : 0) + (n >= 4 ? PEN4 : 0);
    if (partyN >= 16) pen *= 2;
    return Math.min(0.9, pen);
  };
  var hpOf = function (p) { return p === P() && !recompAlly() ? p.hp : p.curHp; };
  var setHp = function (p, v) { if (p === P() && !recompAlly()) p.hp = v; else p.curHp = v; };
  var heal = function (p, v) { if (!(v > 0) || !p) return; var h = hpOf(p) || 0; setHp(p, Math.min(p.mhp || h, h + Math.floor(v))); };
  var dreamOn = function () { try { return !!(window.__afkDreamStar && window.__afkDreamStar.on()); } catch (e) { return false; } };
  var inHeine = function () { try { var m = MS(); return !!(m && typeof mapRegionOf === 'function' && mapRegionOf(m.current) === 'heine'); } catch (e) { return false; } };
  var isFaf = function (m) { return !!m && (/法利昂/.test(m.n || '') || (S().antharas && S()._afkDragon === 'fafurion')); };
  var isDragon = function (m) { return !!m && (/安塔瑞斯|法利昂|巴拉卡斯|林德拜爾/.test(m.n || '') || !!S().antharas); };
  // 兇亂滅斧（玩家 2026-10-26）
  var AXE_TAGS = ['單手鈍器', '雙手鈍器'];
  var axeOf = function (p) { var e = p && p.eq && p.eq.wpn, d = e && DB.items[e.id]; if (!d) return false; var tg = (typeof getWeaponTags === 'function') ? getWeaponTags(e.id) : []; return AXE_TAGS.some(function (x) { return tg.indexOf(x) >= 0; }) || /斧/.test(d.n || ''); };
  var ragey = function (p) { return bfaf(p) && inBattle(); };
  var leaderReborn = function () { var p = P(); return !!(p && p.rebirth > 0); };
  var kings = function () { if (!leaderReborn()) return 0; return Math.min(5, Math.floor(partyN / 4) + (partyN >= 16 ? 1 : 0)); };
  var aliveAllies = function () { var p = P(); return GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed && (a.curHp || 0) > 0; }); };
  var anyArt = function (id) { var p = P(); if (!p) return null; if (!p.dead && art(p) === id) return p; return aliveAllies().find(function (a) { return art(a) === id; }) || null; };

  // ── 戰鬥：連續有活怪＝同一場；換地圖或 5 秒沒有怪＝離開戰鬥 ──
  var B = { id: 0, start: 0, last: -1e9, map: null };
  var battleTick = function () {
    var ms = MS(); if (!ms) return;
    var t = tk(), alive = (ms.mobs || []).some(function (m) { return m && !m._dead && m.curHp > 0; });
    if (alive) { if (ms.current !== B.map || t - B.last > 50) { B.id++; B.start = t; B.map = ms.current; } B.last = t; }
  };
  var inBattle = function () { var ms = MS(); return !!ms && tk() - B.last <= 50 && B.map === ms.current; };

  // 每個角色：本場戰鬥狀態（換場重置）＋跨戰鬥狀態
  var ST = new WeakMap();
  var st = function (p) {
    var s = ST.get(p);
    if (!s) { s = { bid: B.id, mode: 1, fate: false, desp: false, imm: false, lowCast: false, shieldAt: -1e9, cdAt: 0, athOff: 0, athSince: null, athFired: false, dreamAt: null, sig: '', lsAt: -1e9 }; ST.set(p, s); }
    if (s.bid !== B.id) { s.bid = B.id; s.mode = 1; s.fate = s.desp = s.imm = s.lowCast = s.athFired = false; s.athSince = null; }
    return s;
  };
  var refresh = function (p) {
    try {
      if (p === P() && !recompAlly()) { if (typeof calcStats === 'function') calcStats(); }
      else if (typeof _allyLevelRecompute === 'function') _allyLevelRecompute(p);
    } catch (e) {}
  };
  var athActive = function (p) { return art(p) === 'm_atheist' && tk() >= st(p).athOff; };
  // 背神者虛弱（否定諸神後的 5 分鐘）：造成的傷害 −15%（Ping 11-15 20:49）
  var athWeak = function (p) { return !!p && art(p) === 'm_atheist' && tk() < (Number(st(p).athOff) || 0); };
  var hookAthWeak = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.damage.__afkAthWeak || C.__hkAthWeak) return;   // 只包一次（11-17 修）
    var o = C.damage, f = function (actor, target, amount, opt) { var r = o.apply(this, arguments); try { if (r > 0 && actor && actor.cls === 'mage' && athWeak(actor)) r = Math.floor(r * 0.85); } catch (e) {} return r; };
    f.__afkAthWeak = true; C.damage = f; C.__hkAthWeak = true;
  };
  hookAthWeak(); W.addEventListener('load', hookAthWeak);
  W.__afkAthWeak = athWeak; W.__afkArtSt = st;
  var doomDead = function () { return false; };   // 玩家 2026-10-27：命定絕望者移除「暗夢星迴戰鬥 5 分鐘後死亡」

  // ── 免死：不屈命運（HP<50%）→ 絕望身軀（HP<30%）→ 命運迴響的每場免死（共用冷卻 30 秒）──
  var trySaves = function (p, lethal) {
    var a = art(p); if (!a) return false;
    if (!lethal && (p._afkSelfCostUntil || 0) > Date.now()) return false;   // 大絕自己扣的 HP 不觸發不屈命運、絕望身軀（真的要死時照常）
    var sv = SAVES[a], s = st(p), hp = hpOf(p) || 0, mx = p.mhp || 1;
    if (sv && sv.fate && !s.fate && hp < mx * 0.5) {
      s.fate = true; s.mode = Math.max(s.mode, 2); refresh(p); setHp(p, p.mhp);
      log(tag('不屈命運', '#fbbf24') + nm(p) + '的命運拒絕在此終結——生命重新灌滿全身。');
      return true;
    }
    if (sv && sv.desp && !s.desp && hp < mx * 0.3) {
      s.desp = true; s.mode = 3; refresh(p); setHp(p, p.mhp);
      log(tag('絕望身軀', '#f87171') + nm(p) + '自絕望的深淵中站起——生命重新灌滿全身。');
      return true;
    }
    if (lethal && a === 'w_fate' && s.desp && !s.imm && tk() >= (s.cdAt || 0)) {
      s.imm = true; s.cdAt = tk() + 300; setHp(p, 1);
      log(tag('命運迴響', '#fbbf24') + nm(p) + '咬牙撐住了致命的一擊。（每場戰鬥一次）');
      return true;
    }
    return false;
  };

  // ── 能力 ──
  var RES4 = ['resFire', 'resWater', 'resWind', 'resEarth'];
  var PANEL = ['meleeDmg', 'meleeHit', 'rangedDmg', 'rangedHit', 'magicDmg', 'magicHit', 'extraMp', 'resFire', 'resWater', 'resWind', 'resEarth', 'mr', 'er'];
  // 只把「原本沒學會」的技能記成授予：核心每次重算會先把授予清單從技能裡移除，
  //   舊寫法把已學會的（例如污濁之水）也記成授予 → 換掉主宰者後那些技能永久消失（玩家 2026-10-25 回報）
  var grant = function (p, ids) { p.grantedSkills = p.grantedSkills || []; p.skills = p.skills || []; ids.forEach(function (k) { if (!DB.skills[k]) return; if (p.skills.indexOf(k) >= 0) return; p.grantedSkills.push(k); p.skills.push(k); }); };
  // 修復：已轉生的妖精，補回自己屬性的精靈魔法（被上面的舊寫法吃掉的技能）
  var ownEleSkills = function (p) { if (!p || p.cls !== 'elf' || !(p.rebirth > 0) || !p.elfEle) return []; return Object.keys(DB.skills).filter(function (k) { var x = DB.skills[k]; return x && x.reqE && x.reqEle === p.elfEle && !x.procOnly; }); };
  var repairEle = function (p) { try { p.skills = p.skills || []; ownEleSkills(p).forEach(function (k) { if (p.skills.indexOf(k) < 0 && (p.grantedSkills || []).indexOf(k) < 0) p.skills.push(k); }); } catch (e) {} };
  if (typeof window.buildAlly === 'function') { var oBA = window.buildAlly; window.buildAlly = function () { var a = oBA.apply(this, arguments); if (a) repairEle(a); return a; }; }
  var elfEleSkills = null, elfFuse = null, mage10 = null;
  var scanSkills = function () {
    if (elfEleSkills) return;
    elfEleSkills = []; elfFuse = {}; mage10 = [];
    Object.keys(DB.skills).forEach(function (k) {
      var s = DB.skills[k]; if (!s) return;
      if (s.reqE && s.reqEle) { elfEleSkills.push(k); if (s.type === 'buff' && s.d) for (var f in s.d) if (typeof s.d[f] === 'number') elfFuse[f] = (elfFuse[f] || 0) + s.d[f] * 3; }
      if (s.reqM && s.tier === 10) mage10.push(k);
    });
  };
  var add = function (d, k, v) { d[k] = (Number(d[k]) || 0) + v; };
  var oRe = window.recomputeStats;
  window.recomputeStats = function () {
    var r = oRe.apply(this, arguments);
    try {
      var p = P(); if (p && !p._afkEleRepair1 && p.cls === 'elf' && p.rebirth > 0 && p.elfEle) { p._afkEleRepair1 = true; repairEle(p); }
      // 主宰者學過的全屬性魔法永久留在技能表（玩家 2026-10-25）：換掉主宰者後不會遺忘，只是屬性不符時不能施放（核心的屬性檢查會把它反灰）
      if (p && Array.isArray(p._afkRulerLearned)) { p.skills = p.skills || []; p._afkRulerLearned.forEach(function (k) { if (DB.skills[k] && p.skills.indexOf(k) < 0) p.skills.push(k); }); }
      var a = art(p); if ((!a && !bx2(p)) || !p.d) return r;
      var d = p.d, f = F(p), s = st(p);
      if (a === 'm_atheist' && typeof d.getMpCost === 'function' && !d.getMpCost._afkAth) {   // 背神者：MP 消耗 +50%（2026-11-02）
        var oG = d.getMpCost; d.getMpCost = function () { var c = oG.apply(this, arguments); return c > 0 ? Math.ceil(c * (1 + DOMAIN.athMp * F(P()))) : c; }; d.getMpCost._afkAth = true;
      }
      if (a === 'w_arms') add(d, 'meleeHit', 50 * f);
      else if (a === 'w_fate') {   // 命運迴響（玩家 2026-10-22）：HP 自然恢復每 4 秒一次、減傷 +50、五種屬性抗性 +200
        d.hpRegenFaster = Math.max(Number(d.hpRegenFaster) || 0, 12);
        add(d, 'dr', 50 * f); RES4.concat(['resNone']).forEach(function (k) { add(d, k, 200 * f); });
      }
      else if (a === 'm_atheist' && athActive(p)) { add(d, 'magicDmg', W.__afkArtTune.athMag * f); add(d, 'magicHit', 100 * f); }
      else if (a === 'e_ruler') {
        scanSkills();
        p._afkRulerLearned = p._afkRulerLearned || [];
        p.grantedSkills = p.grantedSkills || []; p.skills = p.skills || [];
        elfEleSkills.forEach(function (k) {
          if (!DB.skills[k] || DB.skills[k].procOnly) return;
          if (p._afkRulerLearned.indexOf(k) < 0) p._afkRulerLearned.push(k);
          if (p.skills.indexOf(k) < 0) p.skills.push(k);
          if (p.grantedSkills.indexOf(k) < 0) p.grantedSkills.push(k);   // 主宰者期間：不論屬性都能施放
        });
        PANEL.forEach(function (k) { add(d, k, 50 * f); });
        ['meleeCrit', 'rangedCrit', 'magicCrit'].forEach(function (k) { add(d, k, 15 * f); });
        for (var k in elfFuse) add(d, k, Math.round(elfFuse[k] * f));
      }
      else if (a === 'd_time') { add(d, 'meleeCrit', 50 * f); add(d, 'meleeCritDmg', 50 * f); add(d, 'rangedCritDmg', 50 * f); }
      else if (a === 'd_magic') { scanSkills(); grant(p, mage10); add(d, 'mpR', 50 * f); }
      else if (a === 'k_dark') RES4.forEach(function (k) { add(d, k, -50 * f); });
      else if (a === 'k_doom') {
        if (dreamOn()) { var rb = (s.fate ? 100 : 0) + (s.desp ? 200 : 0); if (rb) RES4.forEach(function (k) { add(d, k, rb * f); }); }
      }
      else if (a === 'n_heine' && inHeine()) { add(d, 'ac', -1000 * f); add(d, 'mr', 1000 * f); }
      if (bfaf(p)) {   // 兇亂滅斧：面板 ×2（近距離爆擊率不變），爆傷 +100%，抗性 +100、MR +100、AC +200
        ['meleeDmg', 'meleeHit', 'rangedDmg', 'rangedHit', 'magicDmg', 'magicHit', 'extraDmg', 'extraHit'].forEach(function (k) { var v = Number(d[k]) || 0; if (v > 0) d[k] = Math.round(v * (1 + W.__afkArtTune.fafPanel * f)); });
        add(d, 'meleeCritDmg', 100 * f);
        RES4.concat(['resNone']).forEach(function (k) { add(d, k, 100 * f); });
        add(d, 'mr', 100 * f); add(d, 'ac', bx2(p) ? 300 : 200);
        if (bx2(p)) { add(d, 'mr', -500); RES4.forEach(function (k) { add(d, k, -500); }); }   // 命脈・戰術精通：魔防 −500、四屬性抗性 −500（Ping 11-15 04:53）
        if (ragey(p)) { var mh = Number(d.meleeHit) || 0; if (mh > 0) d.meleeHit = Math.round(mh * (1 + 0.2 * f)); }   // 王的狂暴：近距離命中 +20%
      }
    } catch (e) {}
    return r;
  };
  // HP／MP 上限加成：走核心補丁 29（夾 HP 之前加進上限）
  if (window.__afkMaxAdd && window.__afkMaxAdd.add) window.__afkMaxAdd.add(function (p) {
    var a = art(p); if (!a) return;
    var f = F(p), s = st(p);
    if (a === 'w_fate') p.mhp = (p.mhp || 0) + Math.round(5000 * s.mode * f);
    else if (a === 'd_magic') p.mmp = (p.mmp || 0) + Math.round(500 * f);
    else if (a === 'k_doom') p.mhp = Math.max(1, (p.mhp || 0) - 1000);
  });
  // 狀態改變（命運階段、無神狀態、進出海音、暗夢星迴、16 人）→ 重算
  var sigOf = function (p) { var s = st(p); return [s.mode, s.fate, s.desp, athActive(p), inHeine(), dreamOn(), partyN >= 16, ragey(p)].join(); };

  // ── 治療倍率 ──
  var healMult = function (p, regen) {
    var a = art(p); if (bx2(p)) return regen ? 0 : 1; if (!a) return 1;
    var f = F(p), s = st(p);
    if (a === 'w_fate') return 1 + (regen ? 9 : 1) * s.mode * f;   // 自然恢復 ×10（不屈／絕望再 ×2／×3），其他回復 +100%
    if (a === 'k_doom') return 1 + 5 * f;
    if (a === 'k_dark') return 1 - 0.5 * f;
    if (a === 'n_heine' && regen && inHeine()) return 1 + 4 * f;
    if (a === 'n_fafurion' && regen) return 0;   // 兇亂滅斧：沒有 HP 自然恢復
    if (a === 'i_life' && !regen) return 1 + DOMAIN.life * f;   // 織命術士：受到的治療 +25%（2026-11-02）
    return 1;
  };
  if (typeof window.rollHealingSpell === 'function') {
    var oRoll = window.rollHealingSpell;
    window.rollHealingSpell = function (sk, dS, caster, target) { var v = oRoll.apply(this, arguments); try { if (v > 0) { var m = healMult(target, false); if (caster && caster !== target && art(caster) === 'i_life') m *= 1 + DOMAIN.life * F(caster); if (m !== 1) v = Math.floor(v * m); } } catch (e) {} return v; };
  }
  if (typeof window.foulWaterHealMult === 'function') {
    var oFw = window.foulWaterHealMult;
    window.foulWaterHealMult = function (t) {
      var m = oFw.apply(this, arguments);
      try {
        if (m < 1 && art(t) === 'i_life') {
          var stt = (t === P()) ? t.statuses : (t.statuses || t._statuses);
          if (stt && (stt.foulWater || 0) > 0) m = m / 0.5;   // 汙濁之水無效
          m = 1 - (1 - Math.min(1, m)) * (1 - 0.5 * F(t));    // 其他治療減益減半
        }
      } catch (e) {}
      return m;
    };
  }
  var potLogAt = -1e9;
  var potNote = function (p) { if (tk() - potLogAt < 300) return; potLogAt = tk(); log(tag('血怒狂斧', '#ef4444') + nm(p) + '的血在沸騰，藥水灌下去也毫無作用。', 'enemy'); };
  // 自然恢復掛點（遺物同伴模組；玩家、傭兵共用）：兇亂滅斧不回血
  var hookRegen = function () {
    var R = window.AFK_RELIC_COMPANIONS; if (!R || typeof R.regenAmount !== 'function' || R._afkArtsRegen) return;
    var o = R.regenAmount; R._afkArtsRegen = true;
    R.regenAmount = function (owner, value, kind) { if (kind === 'hp' && bfaf(owner)) return 0; return o.apply(this, arguments); };
  };
  hookRegen(); window.addEventListener('load', hookRegen);
  var HEAL_POT = function (id) { return !!id && (id.indexOf('potion_heal') >= 0 || id === 'potion_strong' || id === 'potion_ult' || id === 'new_item_141'); };
  if (typeof window.useItem === 'function') {
    var oUse = window.useItem;
    window.useItem = function (u) {
      var p = P(); if (!p || !art(p)) return oUse.apply(this, arguments);
      var it = (p.inv || []).find(function (i) { return i.uid === u; });
      if (!it || !HEAL_POT(it.id)) return oUse.apply(this, arguments);
      if (bfaf(p)) { potNote(p); return; }   // 兇亂滅斧：藥水無效（不消耗）
      var h0 = p.hp, r = oUse.apply(this, arguments), g = p.hp - h0;
      try { if (g > 0) { var m = healMult(p, false); if (m !== 1) p.hp = Math.max(1, Math.min(p.mhp, h0 + Math.floor(g * m))); } } catch (e) {}
      return r;
    };
  }
  if (typeof window.allyTryPotion === 'function') {
    var oAp = window.allyTryPotion;
    window.allyTryPotion = function (ally) {
      if (!art(ally)) return oAp.apply(this, arguments);
      if (bfaf(ally)) return;   // 兇亂滅斧：藥水無效（不喝）
      var h0 = ally.curHp, r = oAp.apply(this, arguments), g = (ally.curHp || 0) - h0;
      try { if (g > 0) { var m = healMult(ally, false); if (m !== 1) ally.curHp = Math.max(1, Math.min(ally.mhp, h0 + Math.floor(g * m))); } } catch (e) {}
      return r;
    };
  }
  if (typeof window._regenHP === 'function') {
    var oRH = window._regenHP;
    window._regenHP = function () {
      var p = P(); if (!p || !art(p)) return oRH.apply(this, arguments);
      var h0 = p.hp, r = oRH.apply(this, arguments), g = p.hp - h0;
      try { if (g > 0) { var m = healMult(p, true); if (m !== 1) p.hp = Math.max(1, Math.min(p.mhp, h0 + Math.floor(g * m))); } } catch (e) {}
      return r;
    };
  }
  if (typeof window._regenMP === 'function') {
    var oRM = window._regenMP;
    window._regenMP = function () {
      var p = P(); if (!p || art(p) !== 'd_magic') return oRM.apply(this, arguments);
      var m0 = p.mp, r = oRM.apply(this, arguments), g = p.mp - m0;
      try { if (g > 0) p.mp = Math.min(p.mmp, m0 + Math.floor(g * (1 + 5 * F(p)))); } catch (e) {}
      return r;
    };
  }

  // ── 受到傷害：前後 HP 差補算減傷 ──
  var active = false;   // 隊伍裡有人學了技藝、或四大天王生效
  var dmgDepth = 0, pendingKill = false;
  var partySnap = function () {
    var out = [], p = P();
    out.push([p, p.hp, 'player']);
    GiranPartyView.combatAllies(p).forEach(function (a) { if (a && !a._downed) out.push([a, a.curHp, 'ally']); });
    try { (typeof petsOutList === 'function' ? petsOutList() : []).forEach(function (x) { if (x && !x._downed) out.push([x, x.hp, 'pet']); }); } catch (e) {}
    try { (p.summonsV2 || []).forEach(function (x) { if (x && !x._downed) out.push([x, x.hp, 'summon']); }); } catch (e) {}
    try { GiranPartyView.combatAllies(p).forEach(function (a) { var x = a && !a._downed && a.summon; if (x && (x.mhp || 0) > 0 && !x._downed && (x.hp || 0) > 0 && minionArtOf(a)) out.push([x, x.hp, 'summon', a]); }); } catch (e) {}
    try { (typeof guardAliveList === 'function' ? guardAliveList() : []).forEach(function (x) { out.push([x, x.hp, 'guard']); }); } catch (e) {}
    return out;
  };
  // 席琳／殷海薩眷屬：看「召喚物的主人」學的技藝（玩家 2026-10-25：傭兵的眷屬原本完全沒有效果）
  var minionArtOf = function (owner) { var a = art(owner); return (a === 'm_shilen' || a === 'e_einhasad') ? a : null; };
  var minionBonusOf = function (owner) { var d = (owner && owner.d) || {}; return Math.floor(((Number(d.wis) || 0) + (Number(d.int) || 0)) * (art(owner) === 'm_shilen' ? W.__afkArtTune.minionMage : 1.2) * F(owner)); };
  var minionGuard = function () { return minionArtOf(P()); };
  var minionBonus = function () { return minionBonusOf(P()); };
  var takenMult = function (ent, et, mob, kind) {
    var m = 1, rally = anyArt('r_rally'), sorc = anyArt('i_sorc');
    if (rally && kind === 'phys') m *= 1 - 0.5 * F(rally);
    if (sorc && sorc !== ent) m *= 1 - DOMAIN.sorcAura * F(sorc);   // 幻刃術士：自己以外的隊友、寵物、守護者受到的傷害 −10%
    if (et !== 'player' && et !== 'ally') return m;
    var a = art(ent); if (!a) return m;
    var f = F(ent);
    if (a === 'r_rally') m *= 1 - 0.5 * f;
    if (a === 'w_fate' || a === 'n_heine') m *= 1 - 0.1 * f;
    if (a === 'w_fate') { var s = st(ent); if (tk() - s.shieldAt >= 50 / s.mode) { s.shieldAt = tk(); m *= 1 - 0.5 * f; } }
    if (a === 'i_life') m *= 1 - 0.5 * f;
    if (a === 'w_arms') m *= 1 - W.__afkArtTune.armsDr * f;
    if (a === 'd_time') m *= 1 - W.__afkArtTune.timeDr * f;
    if (a === 'd_magic') m *= 1 - W.__afkArtTune.darkDr * f;
    if (a === 'i_sorc') m *= 1 - W.__afkArtTune.sorcDr * f;
    if (a === 'n_heine' && isFaf(mob)) m *= 1 - 0.9 * f;
    if (a === 'k_doom' && dreamOn()) m *= 1 - 0.5 * f;
    return m;
  };
  // 最終減傷（玩家 2026-10-23）：公式減傷、聖結界、傷害減免、技藝減傷都算完，最後被打的數值再扣（真實減傷）
  //   來源：輪迴聖衣（afk-card-combat）、命運迴響精通 500
  var finalDR = function (ent, et) {
    if (et !== 'player' && et !== 'ally') return 0;
    var v = 0, C = window.AFK_CARD_COMBAT;
    try { if (C && C.finalDR) v += C.finalDR(ent) || 0; } catch (e) {}
    if (art(ent) === 'w_fate') v += Math.round(500 * F(ent));
    return v;
  };
  var finalOn = function () { var p = P(); if (!p) return false; if (finalDR(p, 'player') > 0) return true; return GiranPartyView.combatAllies(p).some(function (a) { return a && finalDR(a, 'ally') > 0; }); };
  // 2026-10-26 核心補丁 46：玩家、傭兵受到的一般攻擊與魔法，在扣血「之前」就套技藝減傷、白羊座抵銷、最終減傷（不再事後補血）
  // pre＝受傷掛點其他來源的減傷倍率（夢域遺骸、龍的傷痕、席琳模式…）；2026-10-29：所有百分比減傷相乘後最多減 75%（倍率不低於 0.25），之後才扣最終減傷（可扣到 0）
  var DR_FLOOR = 0.25;
  window.__afkArtsTaken = function (e, dmg, mob, kind, pre) {
    if (!(dmg > 0) || !P()) return dmg;
    var et = e === P() ? 'player' : 'ally';
    var C = window.AFK_CARD_COMBAT;
    if (C && C.finalBlock && C.finalBlock(e)) return 0;   // 白羊座：完全抵銷
    var mult = (pre == null ? 1 : pre) * (active ? takenMult(e, et, mob, kind === 'magic' ? 'magic' : 'phys') : 1);
    if (mult < DR_FLOOR) mult = DR_FLOOR;
    var v = dmg * mult;
    var fdr = finalDR(e, et); if (fdr > 0) v -= Math.min(v, fdr);
    if (v < dmg && art(e) === 'i_life' && Math.random() < 0.1) log(tag('織命術士', '#a78bfa') + nm(e) + '把傷害化為生命之力。', 'heal');
    if (et === 'ally' && v > 0) v -= fateShare(e, v);
    return v;
  };
  // 命運迴響（傭兵）代為承受（玩家 2026-10-26）：其他傭兵受到的一般攻擊／魔法傷害，50% 改由這位騎士承受。
  //   只轉移敵人攻擊與魔法（走受傷掛點的傷害）；王的 10% 真實傷害、地形與詛咒等直接扣血都不轉。
  //   騎士本身有 10% 減傷；騎士最多扣到剩 1 HP，扛不下的部分留在原本的傭兵身上。
  var lastShareLog = -1e9;
  var fateShare = function (e, v) {
    var g = null;
    aliveAllies().forEach(function (a) { if (a !== e && art(a) === 'w_fate' && (!g || (a.curHp || 0) > (g.curHp || 0))) g = a; });
    if (!g) return 0;
    var part = Math.floor(v * 0.5), cost = Math.ceil(part * 0.9), room = Math.max(0, (g.curHp || 0) - 1);
    if (cost > room) { part = Math.floor(room / 0.9); cost = Math.min(room, Math.ceil(part * 0.9)); }
    if (!(part > 0)) return 0;
    g.curHp -= cost;
    if (tk() - lastShareLog >= 100) { lastShareLog = tk(); log(tag('命運迴響', '#fbbf24') + nm(g) + '替' + nm(e) + '擋下了 ' + part + ' 點傷害。'); }
    return part;
  };
  var PRE = { enemyPhysicalAttack: 1, enemyAttackAlly: 1, applyMobMagic: 1, applyMobMagicToAlly: 1 };
  var afterTaken = function (snap, mob, kind, pre) {
    var p = P();
    snap.forEach(function (row) {
      var e = row[0], h0 = row[1], et = row[2], own = row[3] || p, g = minionArtOf(own), gb = g ? minionBonusOf(own) : 0;
      var hNow = et === 'player' ? e.hp : (et === 'ally' ? e.curHp : e.hp);
      var lost = (h0 || 0) - (hNow || 0); if (!(lost > 0)) return;
      var hooked = pre && (et === 'player' || et === 'ally');   // 已在扣血前處理過
      var mult = (active && !hooked) ? takenMult(e, et, mob, kind) : 1, back = Math.floor(lost * (1 - mult));
      var C = window.AFK_CARD_COMBAT;
      if (hooked) {}
      else if (C && C.finalBlock && (et === 'player' || et === 'ally') && C.finalBlock(e)) back = lost;   // 白羊座：完全抵銷
      else { var fdr = finalDR(e, et); if (fdr > 0) back += Math.min(lost - back, fdr); }
      if ((et === 'pet' || et === 'summon') && g) back += Math.min(lost - back, gb);
      if (back > 0) {
        if (et === 'player') e.hp += back;
        else if (et === 'ally') { e.curHp += back; if (e.curHp > 0 && e._downed) { e._downed = false; e._reviveCd = 0; } }
        else { e.hp += back; if (e.hp > 0 && e._downed) { e._downed = false; e._reviveCd = 0; delete e._diedAt; } }
        if (art(e) === 'i_life' && Math.random() < 0.1) log(tag('織命術士', '#a78bfa') + nm(e) + '把傷害化為生命之力。', 'heal');
      }
      if ((et === 'pet' || et === 'summon') && g && (e.hp || 0) <= 0) { e.hp = 1; e._downed = false; e._reviveCd = 0; delete e._diedAt; }
      if (et === 'ally') {
        if ((e.curHp || 0) <= 0) { if (trySaves(e, true)) { e._downed = false; e._reviveCd = 0; if (e.curHp <= 0) e.curHp = 1; } }
        else trySaves(e, false);
      }
    });
    if (p.hp > 0) { pendingKill = false; if (!p.dead) trySaves(p, false); }
    else if (pendingKill) { pendingKill = false; window.killPlayer(); }
  };
  var wrapTaken = function (name, kind) {
    var o = window[name]; if (typeof o !== 'function') return;
    window[name] = function (mob) {
      if (dmgDepth > 0 || !P() || !(active || finalOn())) return o.apply(this, arguments);
      var snap = partySnap(), r; dmgDepth++; pendingKill = false;
      try { r = o.apply(this, arguments); }
      finally { dmgDepth--; try { afterTaken(snap, mob, kind, !!(PRE[name] && window.__afkTakenPatched)); } catch (e) { if (pendingKill) { pendingKill = false; window.killPlayer(); } } }
      return r;
    };
  };
  [['enemyPhysicalAttack', 'phys'], ['enemyAttackAlly', 'phys'], ['enemyAttackPet', 'phys'], ['enemyAttackSummon', 'phys'], ['enemyAttackGuard', 'phys'],
   ['applyMobMagic', 'magic'], ['applyMobMagicToAlly', 'magic'], ['applyMobMagicToPet', 'magic'], ['applyMobMagicToSummon', 'magic'], ['applyMobMagicToGuard', 'magic']]
    .forEach(function (x) { wrapTaken(x[0], x[1]); });
  // 血壁空間／反擊屏障的反彈傷害也是「受到的傷害」：一樣吃技藝減傷（呼喊夥伴的物理 −50% 等）與最終減傷（玩家 2026-10-24：王族呼喊夥伴打林德拜爾被反彈秒殺）
  if (typeof window.reflectWallOnDamage === 'function') {
    var oRefl = window.reflectWallOnDamage;
    window.reflectWallOnDamage = function (mob, dmg, kind) {
      if (dmgDepth > 0 || !P() || !(active || finalOn())) return oRefl.apply(this, arguments);
      var snap = partySnap(), r; dmgDepth++; pendingKill = false;
      try { r = oRefl.apply(this, arguments); }
      finally { dmgDepth--; try { afterTaken(snap, mob, kind === 'magic' ? 'magic' : 'phys'); } catch (e) { if (pendingKill) { pendingKill = false; window.killPlayer(); } } }
      return r;
    };
  }

  if (typeof window.killPlayer === 'function') {
    var oKill = window.killPlayer;
    window.killPlayer = function () {
      try {
        var p = P();
        if (p && !p.dead) {
          if (dmgDepth > 0 && (active || finalOn())) { pendingKill = true; return; }   // 等減傷補算完再決定
          if (art(p)) {
            if (doomDead(p)) { p.hp = 1; return; }                       // 命定絕望者：暗夢星迴 5 分鐘後鎖 1 HP
            if (trySaves(p, true) && p.hp > 0) return;
          }
        }
      } catch (e) {}
      return oKill.apply(this, arguments);
    };
  }

  // 嘲諷：命運迴響／海音守護者是敵人優先攻擊的目標
  if (typeof window.ironGuardTauntTarget === 'function') {
    var oTaunt = window.ironGuardTauntTarget;
    window.ironGuardTauntTarget = function (m) {
      var r = oTaunt.apply(this, arguments);
      if (r || !active) return r;
      try {
        var p = P(), c = [];
        if (!p.dead && p.hp > 0 && (art(p) === 'w_fate' || art(p) === 'n_heine')) c.push(p);
        aliveAllies().forEach(function (a) { var x = art(a); if (x === 'w_fate' || x === 'n_heine') c.push(a); });
        if (c.length) return c[Math.floor(Math.random() * c.length)];
      } catch (e) {}
      return r;
    };
  }

  // ── 造成傷害：前後怪物 HP 差補算 ──
  var outDepth = 0, CTX = null;
  var mobSnap = function () { var ms = MS(); return ((ms && ms.mobs) || []).filter(function (m) { return m && !m._dead && m.curHp > 0; }).map(function (m) { return [m, m.curHp]; }); };
  var reap = function () {
    var ms = MS(); if (!ms || typeof killMob !== 'function') return;
    ms.mobs.filter(function (m) { return m && m.curHp <= 0 && !m._dead; }).map(function (m) { return m.uid; }).forEach(function (uid) {
      var i = ms.mobs.findIndex(function (m) { return m && m.uid === uid && m.curHp <= 0 && !m._dead; });
      if (i !== -1) { try { killMob(i); } catch (e) {} }
    });
  };
  var hurtMob = function (m, v, owner) { if (!(v > 0) || !m || m._dead) return; var amount=Math.floor(v);if(window.AFK_CARD_COMBAT)amount=window.AFK_CARD_COMBAT.damage(owner||window.AFK_CARD_COMBAT.currentActor(),m,amount,{kind:'true'});m.curHp -= amount; /* card-combat:arts-settle */ m.justHit = 'magic'; try { if (typeof mobWake === 'function') mobWake(m); } catch (e) {} };
  var quiet = function (fn) { outDepth++; try { fn(); } catch (e) {} finally { outDepth--; } };
  // 攻速提到 0.1 秒（面板顯示）：實際 1 秒一擊、傷害 ×10
  var fast = function (p, t) {
    var a = art(p);
    if (a === 'k_doom') return { t: 10, mult: (p && p.afkDoomWield && p.eq && p.eq.wpn) ? 5 : 10, show: 1 };   // 屠龍者的劍塚通關後可以拿武器：拿著時 ×5（Ping 11-07）
    if (a === 'n_heine' && isFaf(t || (typeof getTarget === 'function' ? getTarget() : null))) return { t: 10, mult: 10, show: 1 };
    if (a === 'i_sorc') return { t: 5, mult: 1, show: 5, min: true };
    return null;
  };
  var wpnMax = function (p) { var e = p.eq && p.eq.wpn, d = e && DB.items[e.id]; if (!d) return 2; return Math.max(Number(d.dmgS) || 0, Number(d.dmgL) || 0) + (Number(e.en) || 0); };
  var lastLeech = -1e9;
  // ── 技藝的領域強化（玩家 2026-11-02 15:20 定）──
  //   萬兵之道：一般攻擊 +15%；命運迴響：對頭目 +10%；殷海薩眷屬：召喚物與寵物 +25%；
  //   席琳眷屬：在夢域鏡造成的傷害 +15%、召喚物與寵物 +10%；背神者：魔法傷害 +30%（MP 消耗 +50%、範圍魔法 3 秒冷卻取消，只有自己）
  //   織命術士：治療 +25%；幻刃術士：自己以外的隊友、寵物、守護者受到的傷害 −10%
  var mirrorOn = function () { try { return !!(W.__afkDreamHell && W.__afkDreamHell.on()); } catch (e) { return false; } };   // 席琳夢域鏡
  var DOMAIN = W.__afkArtDomain = {
    arms: 0.15, fate: 0.10, ein: 0.25, shilenDream: 0.15, shilenMinion: 0.15, athMag: 0.30, athMp: 0.5, life: 0.25, sorcAura: 0.10,
    out: function (a, f, kind, m) {
      var v = 0;
      if (a === 'w_arms' && kind === 'atk') v += DOMAIN.arms;
      if (a === 'w_fate' && m && m.boss) v += DOMAIN.fate;
      if (a === 'm_shilen' && mirrorOn()) v += DOMAIN.shilenDream;
      if (a === 'm_atheist' && kind === 'mag') v += DOMAIN.athMag;
      return v * f;
    },
    minion: function (g, owner) { var f = F(owner); return (g === 'e_einhasad' ? DOMAIN.ein : g === 'm_shilen' ? DOMAIN.shilenMinion + (mirrorOn() ? DOMAIN.shilenDream : 0) : 0) * f; }
  };
  // 背神者（只有你自己）：範圍攻擊魔法沒有 3 秒冷卻（afk-balance1101 問這裡）
  (function () {
    var o = W.__afkAoeCdFree;
    W.__afkAoeCdFree = function (sk, x) { try { if (o && o(sk, x)) return true; } catch (e) {} return !!(x && x === P() && art(x) === 'm_atheist'); };
  })();
  var afterOut = function (actor, kind, snap, ent) {
    var a = art(actor), f = F(actor), normal = kind === 'atk', p = P();
    var hits = [], total = 0, prim = null, pl = 0;
    snap.forEach(function (x) { var lost = x[1] - Math.max(0, x[0].curHp); if (lost > 0) { hits.push([x[0], lost]); if (lost > pl) { pl = lost; prim = x[0]; } } });
    if (!hits.length) return;
    var fs = normal ? fast(actor, prim) : null, braved = false, primTotal = 0;
    if (normal && a === 'r_sword' && actor.buffs && actor.buffs.sk_royal_bravewill > 0 && Math.random() < 0.375 * f) braved = true;
    var pen = artPen(actor);
    hits.forEach(function (h) {
      var m = h[0], lost = h[1], mult = 1, extra = 0, mArt = 1;
      if (normal && actor.cls === 'knight') mult *= 2;   // 騎士一般攻擊傷害 ×2（玩家 2026-10-22）
      mArt = mult;
      if (kind === 'sum') {
        var g = minionArtOf(actor);
        if (g) { mult *= 1 + DOMAIN.minion(g, actor); extra += minionBonusOf(actor); if (g === 'e_einhasad' && ent && (ent.skId === 'sk_elf_summon' || ent.skId === 'sk_elf_summon2')) mult *= 1 + W.__afkArtTune.god * F(actor); if (ent && ent._afkFuse) mult *= W.__afkArtTune.fuse * Math.max(1, ent._afkFuse) / 20; if (ent && ent._afkFuseE) mult *= Math.max(1, ent._afkFuseE); }   // 融合魔獸傷害 ×5（玩家 2026-10-27：×20→×10；2026-10-28：→×5）
      } else if (a || bx2(actor)) {
        if (a === 'k_doom') mult *= 1 + W.__afkArtTune.kdoom * f;
        if (a === 'k_dark') { mult *= 1 + W.__afkArtTune.kdark * f; if (isDragon(m)) mult *= 1 + 0.5 * f; }
        if (a === 'i_sorc') mult *= 1 + W.__afkArtTune.sorc * f;
        if (a === 'i_life') mult *= 1 + W.__afkArtTune.life * f;
        if (a === 'd_magic') mult *= 1 + W.__afkArtTune.dmag * f;
        if (a === 'w_arms' || a === 'w_fate') mult *= 1 + (a === 'w_arms' ? (W.__afkArtTune.arms != null ? W.__afkArtTune.arms : 2.5) : W.__afkArtTune.knight) * f;   // 2026-11-02 16:41：萬兵之道 ×4.5 → ×3.5（命運迴響照舊 ×4.5）
        mult *= 1 + DOMAIN.out(a, f, kind, m);   // 技藝的領域強化（玩家 2026-11-02 15:20）   // 萬兵之道、命運迴響：傷害倍率（2026-10-28 平衡：×2 → ×3）
        if (a === 'n_heine' && inHeine()) mult *= (1 + f) * (normal ? 1 + f : 1);
        if (bfaf(actor)) {   // 兇亂滅斧：基礎傷害 +50%、王的狂暴 +20%、斧系一般攻擊多一輪左右手（×2）
          mult *= 1 + 0.5 * f;
          if (ragey(actor)) mult *= 1 + 0.2 * f;
          if (normal && axeOf(actor)) mult *= 1 + W.__afkArtTune.fafAxe * f;
        }
        if (normal) {
          if (fs && fs.mult > 1) mult *= 1 + (fs.mult - 1) * f;
          if (a === 'd_time') mult *= 1 + W.__afkArtTune.dtime * f;
          if (a === 'e_ruler') mult *= 1 + W.__afkArtTune.ruler * f;
          if (a === 'e_einhasad') mult *= 1 + W.__afkArtTune.ein * f;
          if (a === 'n_heine' && isFaf(m)) mult *= 1 + 5 * f;
          if (braved && m === prim) mult *= 1.5;
        }
        if (a === 'd_magic' && kind === 'mag') extra += Math.floor(((Number(actor.d.wis) || 0) + (Number(actor.d.int) || 0)) * 1.5 * f * (isAllyObj(actor) ? 0.5 : 1));
      }
      if (pen > 0 && a && kind !== 'sum' && mult > mArt) { var part = mult / mArt; mult = mArt * Math.max(1, part * (1 - pen)); }   // 同一門技藝人數懲罰
      if (normal && (m._afkWound || 0) > tk()) mult *= 1.2;   // 致命創傷（任何隊員的物理攻擊）
      var plus = Math.floor(lost * (mult - 1) + extra);
      if (plus > 0) { hurtMob(m, plus, actor) /* card-combat:arts-extra */; total += plus; }
      if (m === prim) primTotal = lost + Math.max(0, plus);
      total += lost;
    });
    if (normal && fs && actor !== p) actor._afkFastAt = tk();
    if (normal && prim) {
      if (a === 'w_arms') { prim._afkWound = tk() + 50; if (Math.random() * 100 < 80 * f) dragonStrike(actor); }
      if (a === 'k_doom' && !prim._dead) {
        var s = st(actor), per = s.desp ? 500 : (s.fate ? 200 : 100);
        if (isDragon(prim)) per *= 10;
        if (dreamOn()) per *= 2;
        var el = Math.floor(per * 4 * (fs ? fs.mult : 1) * f); hurtMob(prim, el, actor) /* card-combat:arts-element */; total += el;
      }
      var k = kings();
      if (k > 0) { var kv = wpnMax(actor) * k * 5; hurtMob(prim, kv, actor) /* card-combat:arts-flat */; }   // 玩家 2026-10-24：四大天王傷害 ×5
      if (a && actor.cls === 'royal' && prim.curHp > 0 && !prim._dead) hurtMob(prim, pl, actor) /* card-combat:arts-royal */;   // 王族技藝：一般攻擊追加 1 次（同主目標那一擊的傷害）
      if (a === 'n_heine' && inHeine() && prim.curHp > 0 && Math.random() < 0.5 * f) { prim.curHp = 0; log(tag('海音守望者', '#38bdf8') + nm(actor) + '喚來海音的潮聲，' + (prim.n || '敵人') + ' 被一擊吞沒。'); }
      if (bfaf(actor) && normal) {   // 兇亂滅斧：一般攻擊傷害 5% 吸血（玩家 2026-10-28：移除全畫面波及傷害）
        heal(actor, total * (bx2(actor) ? 0.10 : 0.05) * f);   // 命脈・戰術精通：吸血再 +5%
        if (bx2(actor) && prim && pl > 0) { try { (mapState.mobs || []).forEach(function (m2) { if (m2 && m2 !== prim && !m2._dead && m2.curHp > 0 && !m2._isAlly && !m2._allyName) hurtMob(m2, pl * 0.1, actor); }); } catch (e) {} }   // 攻擊濺射 10%
      }
      if (a === 'r_sword') heal(actor, total * 0.3 * f);
      { var T2 = W.__afkArtTune, lv = (a === 'd_time' && normal) ? T2.timeLeech : (a === 'w_arms' && normal) || a === 'd_magic' ? T2.leech : (a === 'i_sorc' || a === 'i_life') ? (T2.illuLeech != null ? T2.illuLeech : T2.leech) : 0; if (lv > 0) heal(actor, total * lv * f); }   // 2026-10-28 平衡：冷門技藝的吸血
      if (a === 'k_doom') heal(actor, total * f);
      if (a === 'n_heine' && isFaf(prim) && tk() - lastLeech >= 50) {
        lastLeech = tk(); var hv = total * 0.3 * f;
        heal(p, hv); aliveAllies().forEach(function (x) { heal(x, hv); });
      }
      if (braved && actor === p && typeof procFreeMagicSkill === 'function' && prim.curHp > 0) {
        quiet(function () { var pv = window.__afkSpellMult; window.__afkSpellMult = 2; try { procFreeMagicSkill(prim, 'sk_vampire', 0, false, null); } finally { window.__afkSpellMult = pv; } });
      }
      if (a === 'r_rally') rallyMinions();
    }
    reap();
  };
  // 龍的一擊（屠龍劍特效）：全場敵人 3D(力量)+30 必中固定傷害
  var dragonStrike = function (actor) {
    var ms = MS(); if (!ms) return;
    var str = Math.max(1, Math.floor((actor.d && actor.d.str) || 1)), r3 = function () { return 1 + Math.floor(Math.random() * str); };
    log(tag('龍的一擊', '#fca5a5') + nm(actor) + '劍中的龍魂咆哮而出，衝擊貫穿了所有敵人。');
    ms.mobs.forEach(function (m) { if (m && m.curHp > 0 && !m._dead) hurtMob(m, (r3() + r3() + r3() + 30) * (1 + F(actor)) * (typeof fragileMult === 'function' ? fragileMult(m) : 1), actor) /* card-combat:arts-dragon */; });   // 百般武藝傷害 ×2
  };
  var rallyMinions = function () {
    var p = P(), t = (typeof getTarget === 'function') ? getTarget() : null; if (!t || t.curHp <= 0) return;
    try {
      (p.summonsV2 || []).forEach(function (s) {
        if (!s || s._downed || t.curHp <= 0) return;
        if (s.skId === 'sk_elf_summon' || s.skId === 'sk_elf_summon2') window.spiritAttackOnce(s, t);
        else window.summonV2AttackOnce(s, _sumDeriveAny(s), t);
      });
      (typeof petsOutList === 'function' ? petsOutList() : []).forEach(function (x) { if (x && !x._downed && x.hp > 0 && t.curHp > 0) window.petAttackOnce(x, petDerive(x), t); });
    } catch (e) {}
  };
  var wrapOut = function (name, kind, actorOf) {
    var o = window[name]; if (typeof o !== 'function') return;
    window[name] = function () {
      if (outDepth > 0 || !active) return o.apply(this, arguments);
      var actor = actorOf.apply(null, arguments); if (!actor) return o.apply(this, arguments);
      if (kind !== 'sum' && !art(actor) && !(kind === 'atk' && kings() > 0) && !(kind === 'atk' && anyArt('w_arms')) && !(kind === 'atk' && actor.cls === 'knight')) return o.apply(this, arguments);
      if (kind === 'sum' && !minionArtOf(actor)) return o.apply(this, arguments);
      var snap = mobSnap(), r, prev = CTX; outDepth++; CTX = { actor: actor, kind: kind };
      try { r = o.apply(this, arguments); }
      finally { outDepth--; CTX = prev; try { afterOut(actor, kind, snap, arguments[0]); } catch (e) {} }
      return r;
    };
  };
  var me = function () { return P(); };
  // 命定絕望者在暗夢星迴 5 分鐘後倒下的傭兵：復活會立刻再倒（技藝代價），所以不讓復活卷軸／返生術白白浪費（玩家 2026-10-27）
  var doomMsgAt = 0;
  var doomNote = function (ally) {
    var now = Date.now(); if (now - doomMsgAt < 5000) return; doomMsgAt = now;
    try { logSys('<span class="text-amber-300">' + nm(ally) + ' 的技藝「絕望屠龍者」在暗夢星迴戰鬥 5 分鐘後命運斷絕，離開暗夢星迴前無法復活（不消耗復活卷軸／返生術）。</span>'); } catch (e) {}
  };
  if (typeof window.reviveMercenary === 'function') {
    var oRevM = window.reviveMercenary;
    window.reviveMercenary = function (slotN) {
      var p = P(), a = p && (p.allies || []).find(function (x) { return x && String(x._slot) === String(slotN); });
      if (a && a._downed && doomDead(a)) { doomNote(a); return; }
      return oRevM.apply(this, arguments);
    };
  }
  if (typeof window.tryAutoReviveMercScroll === 'function') {
    var oAutoRev = window.tryAutoReviveMercScroll;
    window.tryAutoReviveMercScroll = function (ally) { if (ally && ally._downed && doomDead(ally)) return false; return oAutoRev.apply(this, arguments); };
  }
  // 無神論者：無法一般攻擊；命定絕望者在暗夢星迴 5 分鐘後也不能攻擊
  var oPA = window.playerAttack;
  window.playerAttack = function () { var p = P(); if (p && doomDead(p)) return;   /* 背神者可以一般攻擊（Ping 11-13 03:02） */ return oPA.apply(this, arguments); };
  var oAA = window.allyAttackOnce;
  window.allyAttackOnce = function (ally) { if (ally && doomDead(ally)) return; return oAA.apply(this, arguments); };
  wrapOut('playerAttack', 'atk', me);
  wrapOut('dualWieldOffhandAttack', 'atk', me);
  wrapOut('allyAttackOnce', 'atk', function (a) { return a; });
  wrapOut('procFreeMagicSkill', 'mag', me);
  wrapOut('allyCastMagic', 'mag', function (a) { return a; });
  var sumOwner = function (owner) { var p = P(); if (!owner || owner === p) return p; return (p && (p.allies || []).indexOf(owner) >= 0) ? owner : null; };
  wrapOut('summonV2AttackOnce', 'sum', function (s, d, t, owner) { return sumOwner(owner); });
  // 屬性精靈另走 spiritAttackOnce（核心 js/23）：原本沒包到 → 殷海薩眷屬的元素神傷害 ×5、(WIS+INT)×1.2 追加都沒生效（玩家 2026-10-25 回報）
  wrapOut('spiritAttackOnce', 'sum', function (s, t, owner) { return sumOwner(owner); });
  // 傭兵的屬性精靈：殷海薩眷屬 → 元素神 HP ×5（11-02 起 16 人不再減半）
  if (typeof window._mercSummonAttachEntity === 'function') {
    var oMSA = window._mercSummonAttachEntity;
    window._mercSummonAttachEntity = function (sm, owner) {
      var r = oMSA.apply(this, arguments);
      try { if (r && owner && art(owner) === 'e_einhasad' && (r.skId === 'sk_elf_summon' || r.skId === 'sk_elf_summon2') && r.mhp > 0) { var k = 1 + 4 * F(owner); r.mhp = Math.round(r.mhp * k); r.hp = Math.round((r.hp || 0) * k); r._afkGod = 1; } } catch (e) {}
      return r;
    };
  }
  wrapOut('spiritAttackOnce', 'sum', function (s, t, owner) { return (!owner || owner === P()) ? P() : null; });
  wrapOut('petAttackOnce', 'sum', me);

  // 沐時者：會心一擊不耗 HP／MP（HP 不到一半也能放）；浴魔者：黑暗妖精魔法不耗 MP
  var freeCost = function (p, a, skId, self, args) {
    var sk = DB.skills[skId] || {}, hp0 = p.hp, mp0 = p.mp, dc = a === 'd_time' && sk.darkCrit, r;
    try { r = oCast.apply(self, args); }
    finally {
      try {   // 2026-10-29：消耗減免上限 50% → 改成退回一半（原本全免）
        if (dc && !p.dead) { if (p.hp < hp0) p.hp += Math.floor((hp0 - p.hp) / 2); if (p.mp < mp0) p.mp += Math.floor((mp0 - p.mp) / 2); }
        if (a === 'd_magic' && sk.reqD && p.mp < mp0) p.mp += Math.floor((mp0 - p.mp) / 2);
      } catch (e) {}
    }
    return r;
  };
  if (typeof window.allyDarkCrit === 'function') {   // 傭兵版會心一擊：只扣 MP → 沐時者不扣
    var oADC = window.allyDarkCrit;
    window.allyDarkCrit = function (ally) { var mp0 = ally && ally.mp, r = oADC.apply(this, arguments); try { if (ally && art(ally) === 'd_time' && ally.mp < mp0) ally.mp += Math.floor((mp0 - ally.mp) / 2); } catch (e) {} return r; };
  }
  // castSkill：浴魔者自動再施放＋黑暗妖精魔法不耗 MP；沐時者會心一擊不耗 HP/MP
  if (typeof window.castSkill === 'function') {
    var oCast = window.castSkill;
    window.castSkill = function (skId) {
      var p = P(), a = art(p);
      if (p && outDepth > 0 && (a === 'd_time' || a === 'd_magic')) return freeCost(p, a, skId, this, arguments);   // 巢狀呼叫（例如自動施法在其他效果裡）也要不耗 HP／MP
      if (!p || !a || outDepth > 0) return oCast.apply(this, arguments);
      var sk = DB.skills[skId] || {}, snap = mobSnap(), r;
      outDepth++; CTX = { actor: p, kind: 'mag' };
      try { r = freeCost(p, a, skId, this, arguments); }
      finally {
        outDepth--; CTX = null;
        try {
          afterOut(p, 'mag', snap);
          if (a === 'd_magic' && sk.type === 'atk' && sk.dmgType === 'magic' && typeof procFreeMagicSkill === 'function') {
            var t = (typeof getTarget === 'function') ? getTarget() : null;
            if (t && t.curHp > 0) { var s2 = mobSnap(); quiet(function () { procFreeMagicSkill(t, skId, 0, false, null); }); afterOut(p, 'mag', s2); }
          }
        } catch (e) {}
      }
      return r;
    };
  }

  // 攻擊間隔
  if (typeof window.playerAttackIntervalTicks === 'function') {
    var oIv = window.playerAttackIntervalTicks;
    window.playerAttackIntervalTicks = function (inc) {
      var r = oIv.apply(this, arguments);
      try { var fs = fast(P()); if (fs) { if (inc === false) return fs.show; return fs.min ? Math.min(r, fs.t) : fs.t; } } catch (e) {}
      return r;
    };
  }
  // 百般武藝：切菜（無視硬皮）、粉身碎骨（無硬皮時重擊 ×2）
  if (typeof window.mobHardSkin === 'function') {
    var oHS = window.mobHardSkin;
    window.mobHardSkin = function (m) { if (CTX && art(CTX.actor) === 'w_arms') return 0; return oHS.apply(this, arguments); };
  }
  if (typeof window.getPhysicalDmg === 'function') {
    var oPD = window.getPhysicalDmg;
    window.getPhysicalDmg = function (dice, target) {
      var res = oPD.apply(this, arguments);
      try { if (CTX && art(CTX.actor) === 'w_arms' && res && res.heavy && res.dmg > 0 && !(target && target.hardSkin > 0)) res.dmg = Math.floor(res.dmg * (1 + F(CTX.actor))); } catch (e) {}
      return res;
    };
  }
  // 命定絕望者：不能裝備武器
  if (typeof window.equipItem === 'function') {
    var oEq = window.equipItem;
    window.equipItem = function (item) {
      try { var d = item && DB.items[item.id]; if (d && d.type === 'wpn' && art(P()) === 'k_doom' && !P().afkDoomWield) { logSys('<span class="text-amber-300">絕望屠龍者的雙手已不再握劍。</span>'); return; } } catch (e) {}
      return oEq.apply(this, arguments);
    };
  }
  var stripWeapons = function (p) { try { if (typeof unequipItem !== 'function' || !p.eq) return; if (p.eq.offwpn) unequipItem('offwpn'); if (p.eq.wpn) unequipItem('wpn'); } catch (e) {} };

  // 席琳眷屬：召喚術上限 20、召滿融合；殷海薩眷屬：屬性精靈 HP ×5
  if (typeof window._sumCountFor === 'function') {
    var oCnt = window._sumCountFor;
    window._sumCountFor = function (name, owner) { var c = oCnt.apply(this, arguments); try { if (c > 0 && art(owner || P()) === 'm_shilen') return 20; } catch (e) {} return c; };
  }
  if (typeof window.summonV2CastFor === 'function') {
    var oSC = window.summonV2CastFor;
    window.summonV2CastFor = function (skId) {
      var r = oSC.apply(this, arguments);
      try {
        var p = P(), a = art(p), L = p.summonsV2 || [];
        if (r && a === 'm_shilen' && skId === 'sk_summon' && L.length >= 20) {
          var hp = 0; L.forEach(function (s) { hp += s.mhp || s.hp || 0; });
          var one = Object.assign({}, L[0], { hp: hp, mhp: hp, _afkFuse: L.length, _atkCd: 5 });
          p.summonsV2 = [one];
          log(tag('融合魔獸', '#c084fc') + L.length + ' 隻' + (one.form || '召喚物') + '的血肉交纏，化為一頭融合魔獸。');
          try { if (typeof renderSummonPanel === 'function') renderSummonPanel(true); } catch (e) {}
        }
        if (r && a === 'e_einhasad' && (skId === 'sk_elf_summon' || skId === 'sk_elf_summon2')) {
          L.forEach(function (s) { s.hp = (s.hp || 0) * 5; s.mhp = (s.mhp || 0) * 5; s._afkGod = 1; });
          log(tag('元素神', '#fde047') + '殷海薩的光芒落下，精靈升格為元素神。');
          // 11-16（Ping）：召喚儀式的魔術布多召喚的屬性精靈 → 融合成一隻融合元素神（生命加總、傷害 ×隻數）
          if (L.length > 1 && W.__afkSummonCloth && W.__afkSummonCloth.extraSpirit(p) > 0) {
            var ehp = 0; L.forEach(function (s) { ehp += s.mhp || s.hp || 0; });
            var god = Object.assign({}, L[0], { hp: ehp, mhp: ehp, _afkFuseE: L.length, _afkGod: 1 });
            p.summonsV2 = [god];
            log(tag('融合元素神', '#fde047') + L.length + ' 隻元素神的光交融在一起，化為一尊融合元素神。');
            try { if (typeof renderSummonPanel === 'function') renderSummonPanel(true); } catch (e) {}
          }
        }
      } catch (e) {}
      return r;
    };
  }

  // 席琳／殷海薩眷屬：寵物與召喚物命中、魔防 +(WIS+INT)×1.2
  var derDepth = 0;
  ['_sumDeriveAny', '_sumDerive', 'petDerive'].forEach(function (fn) {
    var o = window[fn]; if (typeof o !== 'function') return;
    window[fn] = function () {
      if (derDepth > 0) return o.apply(this, arguments);   // _sumDeriveAny 內部再叫 _sumDerive：只加一次
      var r; derDepth++; try { r = o.apply(this, arguments); } finally { derDepth--; }
      try {
        var own = fn === 'petDerive' ? P() : (sumOwner(arguments[1]) || P());
        if (r && typeof r === 'object' && minionArtOf(own)) { var b = minionBonusOf(own); r = Object.assign({}, r, { hit: (Number(r.hit) || 0) + b, mr: (Number(r.mr) || 0) + b }); }
      } catch (e) {}
      return r;
    };
  });
  // 傭兵自然回血：有回血能力的技藝或精通 → 每次回血算兩次
  var REGEN_ARTS = { w_fate: 1, n_heine: 1, k_doom: 1, i_life: 1 }, REGEN_MAS = ['k_tough', 'k_dragonblood'];
  var allyRegenTwice = function (a) {
    if (!a || a._downed || (a.curHp || 0) <= 0 || (a.curHp || 0) >= (a.mhp || 0)) return;
    var ok = REGEN_ARTS[art(a)] || REGEN_MAS.some(function (m) { return typeof _afkM === 'function' ? _afkM(a, m) : a.mastery === m; });
    if (!ok) return;
    var iv = (a.buffs && (a.buffs.sk_heal_energy_storm || 0) > 0) ? 30 : (art(a) === 'w_fate' ? 40 : 160);
    if (tk() % iv !== 0) return;
    var mx = (a.d && a.d.hpRegenMax) || 0, v = Math.max(1, (mx > 0 ? 1 + Math.floor(Math.random() * mx) : 0) + ((a.d && a.d.hpR) || 0));
    heal(a, v * healMult(a, true));
  };

  // 屬性魔法武器效果（昇華支配的五階五星：每種屬性 3 次）。無神論者、浴魔者用；玩家走正式施法，傭兵用簡化公式、效果減半
  var ELE_ORDER = [0, 1, 2, 3];
  var castAttr5 = function (actor, mult, eles) {
    var ms = MS(); if (!ms) return;
    if (actor === P() && !recompAlly()) {
      quiet(function () {
        var pv = window.__afkSpellMult; window.__afkSpellMult = 1.5 * mult;
        try {
          eles.forEach(function (ei) { for (var k = 0; k < 3; k++) ATTR5[ei].forEach(function (skId) {
            var sk = DB.skills[skId]; if (!sk) return;
            var alive = ms.mobs.filter(function (m) { return m && m.curHp > 0 && !m._dead; }); if (!alive.length) return;
            if (sk.target === 'all') procFreeMagicSkill(alive[0], skId, 0, false, null);
            else alive.forEach(function (m) { procFreeMagicSkill(m, skId, 0, true, null); });
          }); });
        } finally { window.__afkSpellMult = pv; }
      });
    } else {
      var d = actor.d || {}, base = ((Number(d.int) || 0) + (Number(d.wis) || 0) + (Number(d.magicDmg) || 0)) * 8 * 1.5 * mult * 0.8 * F(actor) * classK(actor.cls);   /* 傭兵：0.5→0.8（Ping 11-13 03:02） */
      ms.mobs.forEach(function (m) { if (m && m.curHp > 0 && !m._dead) hurtMob(m, base * 3 * eles.length * (typeof mrMult === 'function' ? mrMult(m.mr || 0) : 1), actor) /* card-combat:arts-ally-spell */; });
    }
    reap();
  };

  // ── 每 tick ──
  var actorTick = function (p, isLeader) {
    var a = art(p); if (!a && !bx2(p)) return;
    var s = st(p), t = tk();
    // 暗夢星迴計時（命定絕望者）
    if (a === 'k_doom') {
      if (dreamOn()) { if (s.dreamAt == null) s.dreamAt = t; } else s.dreamAt = null;
      if (doomDead(p)) {
        if (isLeader) { if (p.hp > 1) p.hp = 1; }
        else { p.curHp = 0; p._downed = true; p._reviveCd = Math.max(p._reviveCd || 0, 150); }
        if (!s.doomLog) { s.doomLog = 1; log(tag('絕望屠龍者', '#f87171') + nm(p) + '的命運在此斷絕……（離開暗夢星迴方能復原）', 'enemy'); }
      } else s.doomLog = 0;
      if (isLeader && !p.afkDoomWield && p.eq && (p.eq.wpn || p.eq.offwpn) && !S().ff) stripWeapons(p);
    }
    if (!isLeader && (p._downed || (p.curHp || 0) <= 0)) {
      if ((p._reviveCd || 0) >= 149 && !doomDead(p) && trySaves(p, true)) { p._downed = false; p._reviveCd = 0; if (p.curHp <= 0) p.curHp = 1; }
      return;
    }
    if (isLeader && p.dead) return;
    // 低血量觸發（持續傷害、房間傷害也算）
    trySaves(p, false);
    // 狀態改變 → 重算
    if (t % 10 === 0) { var sg = sigOf(p); if (sg !== s.sig) { var first = !s.sig; s.sig = sg; if (!first) refresh(p); } }
    // 闇龍追隨者：每秒 −100 HP（真實傷害，不會因此死亡）
    if (a === 'k_dark' && t % 10 === 0 && inBattle()) setHp(p, Math.max(1, (hpOf(p) || 0) - 100));
    // 兇亂滅斧：戰鬥開始進入王的狂暴；每 10 秒失去最大 HP 20%（真實傷害，最低剩 1；玩家 2026-10-26：10%→20%）
    if (bfaf(p) && inBattle()) {
      if (s.furyB !== B.id) { s.furyB = B.id; s.furyAt = t; log(tag('血怒狂斧', '#ef4444') + nm(p) + '陷入王的狂暴——傷害與命中提升，生命卻一點一點燒盡。', 'enemy'); }
      else if (t - s.furyAt >= 100) { s.furyAt = t; setHp(p, Math.max(1, (hpOf(p) || 0) - Math.floor((p.mhp || 0) * (bx2(p) ? 0.3 : 0.2)))); }
    }
    // 無神論者
    if (a === 'm_atheist' && inBattle()) {
      if (athActive(p)) {
        if (s.athSince == null || s.athSince < B.start) s.athSince = Math.max(B.start, s.athOff);
        if (t % (isLeader ? 50 : 100) === 0) { s.athEle = ((s.athEle || 0) + 1) % 4; castAttr5(p, W.__afkArtTune.athAttr, [s.athEle]); }
        if (!s.athFired && t - s.athSince >= 600) {
          s.athFired = true;
          var ms = MS();
          (ms.mobs || []).forEach(function (m) { if (m && m.curHp > 0 && !m._dead) hurtMob(m, (m.hp || m.curHp) * (m._afkFinal ? 0.05 : 0.2), p) /* card-combat:arts-timed */ /* 席琳只扣 5%（玩家 2026-10-28 晚） */; });
          log(tag('背神者', '#e879f9') + nm(p) + '否定了諸神——敵人失去兩成生命（席琳只有半成），代價是之後 5 分鐘的虛弱。');
          s.athOff = t + 3000; s.athSince = null; reap(); refresh(p);
        }
      }
    }
    // 浴魔者：HP<30% 自動施放一輪四屬性五階五星魔法（每場一次）
    if (a === 'd_magic' && !s.lowCast && inBattle() && (hpOf(p) || 0) < (p.mhp || 1) * 0.3) { s.lowCast = true; log(tag('魔血咒者', '#818cf8') + nm(p) + '在瀕死之際，地水火風四道咒文同時迸發。'); castAttr5(p, 1, ELE_ORDER); }
    // 傭兵攻速上限
    if (!isLeader) { var fs = fast(p); if (fs) { var gone = p._afkFastAt == null ? fs.t : t - p._afkFastAt, cdv = Math.max(1, fs.t - gone); p._atkCd = fs.min ? Math.min(Number(p._atkCd) || cdv, cdv) : cdv; } }   // 幻刃術士（min）：只把冷卻壓到上限，原本比較快的不再被拉慢（2026-11-02 修）
  };
  var oTick = window.tick;
  window.tick = function () {
    var t0 = tk();
    try { return oTick.apply(this, arguments); }
    finally {
      if (tk() !== t0) {
        try {
          var p = P();
          if (p) {
            partyN = 1 + (GiranPartyView.combatAllies(p).length);
            active = !!(bfaf(p) || kings() > 0 || GiranPartyView.combatAllies(p).some(function (a) { return a && bfaf(a); }));
            GiranPartyView.combatAllies(p).forEach(allyRegenTwice);
            if (active) {
              battleTick();
              actorTick(p, true);
              GiranPartyView.combatAllies(p).forEach(function (a) { if (a) actorTick(a, false); });
              // 席琳眷屬融合魔獸：每 3 秒隨機施放一種魔法（法師公式）
              if (art(p) === 'm_shilen' && tk() % 30 === 0 && (p.summonsV2 || []).some(function (s) { return s && s._afkFuse && !s._downed; })) {
                var tg = (typeof getTarget === 'function') ? getTarget() : null;
                if (tg && tg.curHp > 0) quiet(function () { procFreeMagicSkill(tg, FUSE_SK[Math.floor(Math.random() * FUSE_SK.length)], 0, false, null); });
                reap();
              }
            }
          }
        } catch (e) {}
      }
    }
  };

  // ── NPC 奧拉奇里亞（燃柳村）──
  var NPC_ID = 'npc_orachilia';
  try {
    var town = DB.towns && DB.towns.town_gludio;
    if (town && Array.isArray(town.npcs) && !town.npcs.some(function (x) { return x.id === NPC_ID; })) {
      town.npcs.push({ id: NPC_ID, n: '奧拉奇里亞', title: '轉生技藝', type: 'rebirtharts',
        d: '光龍奧拉奇里亞化成人形的模樣。她看過無數次輪迴，只為走過冥王域、重新開始的人傳授失落的技藝——每種職業兩門，只能擇一修習。' });
    }
    if (typeof NPC_SPR_FIXED !== 'undefined' && !NPC_SPR_FIXED[NPC_ID]) NPC_SPR_FIXED[NPC_ID] = '949';
  } catch (e) {}
  var css = function () {
    if (document.getElementById('afk-arts-css')) return;
    var s = document.createElement('style'); s.id = 'afk-arts-css';
    s.textContent = '#afk-arts-modal{position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:9000;background:rgba(0,0,0,.6);display:none;align-items:center;justify-content:center;padding:16px}' +
      '#afk-arts-modal .box{background:#1e1b2e;border:1px solid #7c3aed;border-radius:10px;max-width:640px;width:100%;max-height:calc((100dvh - var(--orig-bar-h,0px)) * .9);overflow:auto;padding:16px;color:#e9d5ff}' +
      '#afk-arts-modal h3{font-size:18px;font-weight:bold;color:#f0abfc;margin:0 0 8px}' +
      '#afk-arts-modal .card{border:1px solid #4c1d95;border-radius:8px;padding:10px;margin:10px 0;background:#2a2342}' +
      '#afk-arts-modal .card.on{border-color:#facc15;box-shadow:0 0 8px #a16207}' +
      '#afk-arts-modal .card b{color:#fde68a;font-size:15px}#afk-arts-modal .card p{font-size:13px;line-height:1.6;margin:6px 0}' +
      '#afk-arts-modal button{padding:6px 14px;border-radius:6px;background:#6d28d9;color:#fff;border:1px solid #a78bfa}' +
      '#afk-arts-modal button[disabled]{opacity:.5}#afk-arts-modal .note{font-size:12px;color:#c4b5fd}' +
      '.afk-arts-embed{color:#e2e8f0;font-size:14px;line-height:1.7}.afk-arts-embed p{margin:6px 0}' +
      '.afk-arts-embed .note{color:#cbd5e1;font-size:14px}' +
      '.afk-arts-embed .card{border:1px solid #334155;border-radius:8px;padding:10px 12px;margin:10px 0;background:rgba(15,23,42,.6)}' +
      '.afk-arts-embed .card.on{border-color:#facc15;box-shadow:0 0 8px rgba(161,98,7,.6)}' +
      '.afk-arts-embed .card b{color:#fde68a;font-size:15px}' +
      '.afk-arts-embed button{padding:6px 14px;border-radius:6px;background:#6d28d9;color:#fff;border:1px solid #a78bfa;font-size:14px;font-weight:bold}' +
      '.afk-arts-embed button[disabled]{opacity:.5}';
    document.head.appendChild(s);
  };
  var layer = null;
  var render = function () { renderInto(document.querySelector('#afk-arts-modal .box')); };
  var renderInto = function (box) {
    if (!box) return;
    var embedded = !!box.closest('.afk-arts-embed');
    var p = P(), h = embedded ? '' : '<h3>✨ 奧拉奇里亞・轉生技藝</h3>';
    if (!p || !(p.rebirth > 0)) h += '<p class="afk-lore">「你的靈魂還沒走過冥王域。等你在輪迴中重生，再來找我吧。」</p>';
    else {
      h += '<p class="afk-lore">「輪迴洗去了你的等級，卻洗不去刻在靈魂上的技藝。選吧，孩子。」</p><p class="note">每個職業兩門技藝，只能修習其中一門（不收費，可以回來改選）。同一門技藝全隊最多 4 人生效（你優先，再依傭兵招募順序），第 5 人起沒有技藝效果。</p>';
      Object.keys(ARTS).forEach(function (id) {
        var A = ARTS[id]; if (A.cls !== p.cls) return;
        var on = p.rebirthArt === id;
        h += '<div class="card' + (on ? ' on' : '') + '"><b>' + A.n + (on ? '（修習中）' : '') + '</b>' + (ARTS_LORE[id] ? '<p class="afk-lore">' + ARTS_LORE[id] + '</p>' : '') + '<p>' + A.d + '</p>' +
          '<button type="button" data-art="' + id + '"' + (on ? ' disabled' : '') + '>' + (on ? '已修習' : '修習這門技藝') + '</button></div>';
      });
      var k = kings();
      h += '<p class="note">同袍戰陣：目前上場 ' + partyN + ' 人，全隊一般攻擊追加 ' + k + ' 次（每 4 人 +1，16 人＝5 次）。' + '同一門技藝 3 人起這門的技藝傷害 −15%、4 人 −35%' + (partyN >= 16 ? '；現在 16 人上場，加倍為 −30%／−70%。' : '（16 人上場時加倍）。') + '</p>';
    }
    // 🧪 開發測試按鈕已關閉（玩家 2026-10-27）；window.afkDevRebirthAll 保留給測試腳本用
    if (!embedded) h += '<div style="text-align:right"><button type="button" data-close="1">關閉</button></div>';
    box.innerHTML = h;
  };
  var learn = function (id) {
    var p = P(); if (!p || !(p.rebirth > 0) || !ARTS[id] || ARTS[id].cls !== p.cls) return { ok: false, msg: '無法修習。' };
    p.rebirthArt = id;
    if (id === 'k_doom' && !p.afkDoomWield) stripWeapons(p);
    try { calcStats(); } catch (e) {}
    try { logSys('<span class="text-fuchsia-300 font-bold">奧拉奇里亞將「' + ARTS[id].n + '」刻進了你的靈魂。</span>'); } catch (e) {}
    try { if (typeof saveGame === 'function') saveGame(); if (typeof renderTabs === 'function') renderTabs(true); } catch (e) {}
    active = true;
    return { ok: true };
  };
  // 放進遊戲本身的 NPC 對話框（標題、關閉鈕、字體與其他 NPC 一致）
  var embed = function (div) {
    if (!div) return; css();
    div.innerHTML = '<div id="afk-arts-embed" class="afk-arts-embed"><div class="box"></div></div>';
    var host = div.querySelector('#afk-arts-embed');
    host.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.close) { if (typeof closeNpcInteraction === 'function') closeNpcInteraction(); return; }
      if (b.dataset.art) { learn(b.dataset.art); renderInto(host.querySelector('.box')); }
      if (b.dataset.dev) {
        var go = function () { var r = window.afkDevRebirthAll(); renderInto(host.querySelector('.box')); if (r && r.ok) logSys('已處理：' + r.slots.join('、')); };
        var msg = '會把帳號裡所有角色改成轉生、Lv150、屬性 200、五屬性抗性 +100、全變身開啟，並發給 GM 專屬裝備，直接寫進存檔（無法復原）。確定嗎？';
        if (window.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '開發測試', message: msg, okText: '執行', cancelText: '取消', danger: true, onOk: go });
        else if (confirm(msg)) go();
      }
    });
    renderInto(host.querySelector('.box'));
  };
  // ── 開發測試：帳號裡所有角色一鍵轉生滿等（玩家 2026-10-21 要求，用來測試技藝）──
  //   轉生（保留 Lv100 的 HP／MP）、Lv150、六項屬性（基礎＋配點＋萬能藥）都到 200；面板 +50 是轉生本身的效果。
  var ATTRS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  var maxOut = function (p) {
    p.base = p.base || {}; p.alloc = p.alloc || {}; p.panacea = p.panacea || {};
    ATTRS.forEach(function (k) { var other = (Number(p.alloc[k]) || 0) + (Number(p.panacea[k]) || 0); p.base[k] = Math.max(0, 200 - other); });
  };
  var keepOf = function (p) {   // 同一身裝備在 Lv100 與 Lv1 的 HP／MP 差
    var lv = p.lv, k = { hp: 0, mp: 0 };
    p.rebirthHpKeep = 0; p.rebirthMpKeep = 0;
    p.lv = 100; recomputeStats(); var h100 = p.mhp, m100 = p.mmp;
    p.lv = 1; recomputeStats(); k.hp = Math.max(0, Math.round(h100 - p.mhp)); k.mp = Math.max(0, Math.round(m100 - p.mmp));
    p.lv = lv; return k;
  };
  // 玩家 2026-10-24：測試再加——五屬性抗性 +100（afk-rebirth 的 devResist）、全變身開啟、GM 專屬裝備
  var devForms = function (p) {
    var A = window.AFK_CARD_ASCENSION; if (!A || !A.catalog) return;
    var s = p.cardAscension && typeof p.cardAscension === 'object' ? p.cardAscension : (p.cardAscension = { v: 1 });
    ['owned', 'failures', 'attempts', 'unlocked', 'sealed', 'bonus'].forEach(function (k) { if (!s[k] || typeof s[k] !== 'object') s[k] = {}; });
    Object.keys(A.catalog).forEach(function (t) { s.unlocked[t] = true; (A.catalog[t] || []).forEach(function (r) { s.owned[r.id] = true; delete s.sealed[r.id]; }); });
    try { var PC = window.AFK_POLY_CODEX; if (PC && PC.forms) { p.polyDex = p.polyDex || {}; PC.forms.forEach(function (f) { p.polyDex[f.n] = 3; }); } } catch (e) {}
  };
  var devDex = function (me) {
    try { var F = window.AFK_CARD_FORMS, ns = F && F.monsterNames ? F.monsterNames() : []; me.cardDex = me.cardDex || {}; ns.forEach(function (n) { if (!(Number(me.cardDex[n]) >= 10000)) me.cardDex[n] = 10000; }); me.cardDexV = 2; } catch (e) {}
  };
  var devGM = function (p) {
    p.inv = p.inv || [];
    ['99999', '99998'].forEach(function (id) { if (DB.items[id] && !p.inv.some(function (x) { return x && x.id === id; }) && !Object.keys(p.eq || {}).some(function (k) { return p.eq[k] && p.eq[k].id === id; })) p.inv.push({ id: id, uid: uid(), cnt: 1, en: 0 }); });
  };
  var devOne = function (p) {
    if (!(p.rebirth > 0)) { var k = keepOf(p); p.rebirth = 1; p.rebirthHpKeep = k.hp; p.rebirthMpKeep = k.mp; }
    maxOut(p); p.lv = 150; p.exp = 0; p.devResist = 100;
    devForms(p); devGM(p);
    recomputeStats(); p.hp = p.mhp; p.mp = p.mmp;
  };
  window.afkDevRebirthAll = function () {
    var me = P(); if (!me) return { ok: false, msg: '請先進入遊戲。' };
    var done = [], max = (typeof SAVE_SLOT_MAX !== 'undefined') ? SAVE_SLOT_MAX : 16;
    for (var n = 1; n <= max; n++) {
      if (String(n) === String(currentSlot)) continue;
      var key = 'lineage_idle_save_' + n, raw = _lzGet(key); if (!raw) continue;
      var u = _saveUnwrap(raw); if (!u || !u.payload) continue;
      var data; try { data = JSON.parse(u.payload); } catch (e) { continue; }
      var p = data && data.p; if (!p || !p.cls) continue;
      p.cardDex = me.cardDex; p.equipDex = me.equipDex; p.miscDex = me.miscDex;
      var save = player; player = p; _recomputingAlly = true;
      try { devOne(p); } catch (e) { console.warn('[AFK-arts] 轉生失敗 slot ' + n, e); }
      finally { _recomputingAlly = false; player = save; delete p.cardDex; delete p.equipDex; delete p.miscDex; delete p.relicDex; }
      _lzSet(key, _saveWrap(JSON.stringify(data)));
      done.push(n + ':' + (p.name || p.cls));
    }
    devDex(me); devOne(me); try { calcStats(); me.hp = me.mhp; me.mp = me.mmp; updateUI(); renderTabs(true); saveGame(); } catch (e) {}
    done.push(currentSlot + ':' + (me.name || me.cls));
    try { logSys('<span class="text-fuchsia-300 font-bold">🧪 測試：' + done.length + ' 個角色已轉生、Lv150、六項屬性 200、五屬性抗性 +100、全變身開啟，並取得 GM 專屬裝備。</span>'); } catch (e) {}
    return { ok: true, slots: done };
  };

  var doClose = function () { layer = null; var m = document.getElementById('afk-arts-modal'); if (m) m.style.display = 'none'; };
  var open = function () {
    css();
    var m = document.getElementById('afk-arts-modal');
    if (!m) {
      m = document.createElement('div'); m.id = 'afk-arts-modal'; m.innerHTML = '<div class="box"></div>'; document.body.appendChild(m);
      m.addEventListener('click', function (ev) {
        var b = ev.target.closest('button'); if (ev.target === m || (b && b.dataset.close)) { if (layer && window.AFK_UI) AFK_UI.closeLayer(layer); else doClose(); return; }
        if (b && b.dataset.art) { learn(b.dataset.art); render(); }
      });
    }
    m.style.display = 'flex'; render();
    layer = (window.AFK_UI && AFK_UI.openLayer) ? AFK_UI.openLayer(doClose) : null;
  };
  if (typeof window.interactNPC === 'function') {
    var oNpc = window.interactNPC;
    window.interactNPC = function (npcId) {
      var r = oNpc.apply(this, arguments);
      if (npcId === NPC_ID) { try { embed(document.getElementById('interaction-content')); } catch (e) {} try { if (window.__afkRebirthFixMount) window.__afkRebirthFixMount(document.getElementById('interaction-content')); } catch (e) {} }
      return r;
    };
  }

  window.__afkArts = { artPen: artPen, ARTS: ARTS, LORE: ARTS_LORE, art: art, learn: learn, open: open, st: st, kings: kings, trySaves: trySaves, healMult: healMult, takenMult: takenMult, finalDR: finalDR,
    battle: function () { return B; }, partyN: function () { return partyN; }, _setParty: function (n) { partyN = n; }, _setActive: function (v) { active = v; }, isActive: function () { return active; } };
  // 衝擊之暈：命中時額外 500 真實傷害（玩家 2026-10-22；原本 +10，加在傷害計算之後＝不吃防禦）
  try { var ss = DB.skills.sk_shock_stun; if (ss && !ss._afk500) { ss.skillAddDmg = (ss.skillAddDmg || 0) + 500; ss._afk500 = true; } } catch (e) {}
  console.log('[AFK-arts] 已啟用：轉生技藝（奧拉奇里亞）');
})();

}catch(e){try{console.error("[pack] afk-arts.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-knight-shock.js */
/* ============================================================================
 * afk-knight-shock.js — 騎士「衝擊之暈」全範圍版（玩家 2026-10-26 指定）
 *
 * 限定：騎士、已轉生（rebirth > 0）。玩家與傭兵騎士都適用。
 *   ‧主目標照原本一擊（武器骰＋近距離傷害＋近距離爆擊＋技能 +10），之後畫面中其他敵人也各吃一擊：
 *     每個目標各自擲命中、爆擊（走同一套物理公式：近距離傷害、近距離命中、近距離爆擊率、爆擊傷害都算）
 *   ‧力量：每點力量 +1 傷害（主目標與範圍目標都加）
 *   ‧敏捷：暈眩率 = 10% + 敏捷 × 0.5%（最高 60%），暈眩命中加值 = 敏捷 ÷ 10（對抗魔防判定）
 *     主目標原本已擲 10%，再補擲「敏捷那一段」，總機率與範圍目標相同
 *   ‧頭目也能被暈（各自判定抵抗）
 *   ‧場上只有一隻怪（玩家 2026-10-31 01:56；02:50 改數值、歸入隱藏規則）：那隻怪 AC +50、附加黑暗妖精「破壞盔甲」5 秒，
 *     5 秒內牠在暈眩中受到的傷害 +20%（afk-mech1031 的 AC 減益與傷害掛點；開關跟隱藏規則）
 * ========================================================================== */
(function () {
  'use strict';
  var __T = window.AFK_TOGGLES;
  if (__T && __T.register) __T.register({ id: 'knightshock', name: '轉生騎士衝擊之暈打全畫面', desc: '轉生騎士的衝擊之暈打畫面上全部的怪，力量加傷害、敏捷加暈眩率，頭目也會暈', group: '遊戲玩法' });
  if (__T && !__T.enabled('knightshock')) { console.log('[AFK] 外掛開關「轉生騎士衝擊之暈打全畫面」已關閉'); return; }
  var W = window, SK = 'sk_shock_stun';
  var MS = function () { return (typeof mapState !== 'undefined' && mapState) ? mapState : null; };
  var ok = function (p) { return !!(p && p.cls === 'knight' && p.rebirth > 0); };
  var stat = function (p, k) { return Math.max(0, Math.floor(Number(p && p.d && p.d[k]) || 0)); };
  var stunP = function (p) { var cap = 0.6; try { if (typeof W.__afkSkillUpStunCap === 'function') cap = W.__afkSkillUpStunCap(p); } catch (e) {} return Math.min(cap, 0.1 + stat(p, 'dex') * 0.005); };   // 上限 60%；技能強化二 70%（afk-skillup）
  var hitOff = function (p, wpn) { return Math.floor(stat(p, 'dex') / 10) + ((wpn && wpn.stunHitBonus && !wpn.isBow) ? Math.round(wpn.stunHitBonus / 5) : 0); };
  var C = function () { return W.AFK_CARD_COMBAT; };
  var hurt = function (actor, m, v) {
    v = Math.max(1, Math.floor(v));
    var c = C(); if (c) v = c.damage(actor, m, v, { kind: c.physicalKind ? c.physicalKind(actor) : 'phys' });
    m.curHp -= v; if (typeof mobWake === 'function') try { mobWake(m); } catch (e) {}
    return v;
  };
  var reap = function () {
    var ms = MS(); if (!ms || typeof killMob !== 'function') return;
    ms.mobs.filter(function (m) { return m && m.curHp <= 0 && !m._dead; }).map(function (m) { return m.uid; }).forEach(function (uid) {
      var i = ms.mobs.findIndex(function (m) { return m && m.uid === uid && m.curHp <= 0 && !m._dead; });
      if (i !== -1) { try { killMob(i); } catch (e) {} }
    });
  };
  var stun = function (m, p, wpn, chance) {
    if (!m || m._dead || !(m.curHp > 0) || !(Math.random() < chance)) return;
    var sk = DB.skills[SK]; if (typeof applyMobStatus === 'function') applyMobStatus(m, { kind: 'stun', pbase: sk.stun, dur: 6, hitOff: hitOff(p, wpn) }, sk.n);
  };
  var clog = function (h) { try { if (!(state && state.ff) && typeof logCombat === 'function') logCombat(h, 'skill'); } catch (e) {} };
  var nm = function (m) { try { return '<span class="' + getMobColor(m.lv) + '">' + m.n + '</span>'; } catch (e) { return m.n; } };

  // strike(m) → {hit, dmg, crit}；actor 是誰就用誰的近距離數值
  var sweep = function (actor, main, wpn, strike) {
    var ms = MS(); if (!ms) return;
    var sk = DB.skills[SK], str = stat(actor, 'str'), p = stunP(actor), extraP = Math.max(0, p - (sk.stunChance || 0.1)), parts = [];
    if (main && main.curHp > 0 && !main._dead) {   // 主目標：補力量傷害與敏捷暈眩率
      if (str > 0) hurt(actor, main, str);
      if (main.curHp > 0) stun(main, actor, wpn, extraP / Math.max(0.0001, 1 - (sk.stunChance || 0.1)));
    }
    ms.mobs.slice().forEach(function (m) {
      if (!m || m === main || m._dead || !(m.curHp > 0)) return;
      var r = strike(m); if (!r || !r.hit) return;
      var v = hurt(actor, m, (r.dmg || 0) + (sk.skillAddDmg || 0) + str);
      parts.push(nm(m) + ' ' + v + (r.crit ? '(爆)' : ''));
      stun(m, actor, wpn, p);
    });
    if (parts.length) clog('<span style="font-weight:700;color:#7dd3fc">衝擊之暈</span>的震波擴散到全畫面：' + parts.join('、') + '。');
  };

  // ── 單體加成：場上只有一隻怪 ──
  var single = function (main) {
    var ms = MS(); if (!ms || !main) return false;
    var alive = ms.mobs.filter(function (m) { return m && !m._dead && m.curHp > 0; });
    return alive.length === 1 && alive[0] === main && !(W.__afkMech1031 && !W.__afkMech1031.on());
  };
  var soloBonus = function (actor, main, hp0) {
    if (!main || main._dead || !(main.curHp > 0)) return;
    if (!(hp0 - main.curHp > 0)) return;   // 這一下沒打中
    if (!main.st && typeof newMobStatus === 'function') main.st = newMobStatus();
    if (main.st) main.st.armorbreak = Math.max(main.st.armorbreak || 0, 50);
    if (typeof W.__afkAcDebuff === 'function') W.__afkAcDebuff(main, 'kshock', 50, 50);
    main._afkKsVuln = ((typeof state !== 'undefined' && state && state.ticks) || 0) + 50;
    clog('<span style="font-weight:700;color:#7dd3fc">衝擊之暈</span>集中在 ' + nm(main) + ' 身上，撕裂了牠的護甲。');
  };

  if (typeof W.castSkill === 'function') {
    var oCast = W.castSkill;
    W.castSkill = function (skId) {
      if (skId !== SK || typeof player === 'undefined' || !ok(player)) return oCast.apply(this, arguments);
      var main = typeof getTarget === 'function' ? getTarget() : null, solo = single(main), hp0 = main ? main.curHp : 0;
      var r = oCast.apply(this, arguments);
      try {
        if (r && !player.dead) {
          var wi = player.eq && player.eq.wpn, wpn = wi ? DB.items[wi.id] : null;
          sweep(player, main, wpn, function (m) { var dice = wpn ? (m.s === 'L' ? wpn.dmgL : wpn.dmgS) : 2; return getPhysicalDmg(dice, m, wpn, null); });
          if (solo) soloBonus(player, main, hp0);
          reap();
        }
      } catch (e) { console.warn('[AFK-knight-shock]', e); }
      return r;
    };
  }
  if (typeof W.allyCastPhysicalSkill === 'function') {
    var oAlly = W.allyCastPhysicalSkill;
    W.allyCastPhysicalSkill = function (ally, sk) {
      if (!sk || sk !== DB.skills[SK] || !ok(ally)) return oAlly.apply(this, arguments);
      var main = typeof getTarget === 'function' ? getTarget() : null, solo = single(main), hp0 = main ? main.curHp : 0;
      var r = oAlly.apply(this, arguments);
      if (r) {
        var sv = player; player = ally;   // 異常命中以傭兵自己判定（與核心傭兵技能一致）
        try {
          var wi = ally.eq && ally.eq.wpn, wpn = wi ? DB.items[wi.id] : null;
          sweep(ally, main, wpn, function (m) { return allyStrikeRoll(ally, m, {}); });
          if (solo) soloBonus(ally, main, hp0);
        } catch (e) { console.warn('[AFK-knight-shock]', e); }
        finally { player = sv; }
        reap();   // 換回主玩家後才結算擊殺（經驗、掉落歸隊伍）
      }
      return r;
    };
  }
  W.AFK_KNIGHT_SHOCK = { stunChance: stunP, single: single, soloBonus: soloBonus };
  console.log('[AFK-knight-shock] 已啟用：轉生騎士的衝擊之暈打全畫面（力量加傷害、敏捷加暈眩率，頭目也會暈）');
})();

}catch(e){try{console.error("[pack] afk-knight-shock.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-uifix.js */
/* ============================================================================
 * afk-uifix.js — 介面小修（玩家 2026-10-21 指定）
 *
 * ‧點左邊的地區選單切換地區時，優先飛到該地區的安全區域（村莊）；該地區沒有村莊才照原本（上次到過的地圖／第一張）
 * ‧換角色時清掉上一隻角色的戰鬥／系統日誌（2026-10-30）
 * ‧（NPC 對話框字體統一：哈瑪大師、奧拉奇里亞改放進遊戲本身的 NPC 對話框，見 afk-relicplus／afk-arts）
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  if (T && !T.enabled('uifix')) return;

  // 收集冊剪影：不透明的 jpg 圖示（亞丁古物 ttmi）套 brightness(0) 會變成整格黑色方塊 → 改成暗灰（2026-10-30 QA）
  try {
    var st = document.createElement('style'); st.id = 'afk-uifix-css';
    st.textContent = 'img.card-silhouette[data-art-raster~="jpeg"]{filter:grayscale(1) brightness(.28) contrast(.9)!important;opacity:.7}'
      // 手機首頁／選角／創角：左上固定的「外掛」「電台」按鈕會蓋住標題與創角說明 → 窄螢幕往下讓出一排（2026-10-30 QA）
      + '@media (max-width:640px){#creation-screen{padding-top:46px!important}}';
    (document.head || document.documentElement).appendChild(st);
  } catch (e) {}

  // 換角色時清掉上一隻的戰鬥／系統日誌（2026-10-30 QA：切到別的角色還看得到上一隻的離線收益與掉落）
  if (typeof window.loadGame === 'function') {
    var oLoad = window.loadGame, lastSlot = null;
    window.loadGame = function () {
      try {
        var cur = typeof currentSlot !== 'undefined' ? String(currentSlot) : null;
        if (lastSlot !== null && cur !== lastSlot) ['combat-log', 'sys-log'].forEach(function (id) { var el = document.getElementById(id); if (el) el.innerHTML = ''; });
        lastSlot = cur;
      } catch (e) {}
      return oLoad.apply(this, arguments);
    };
    try { loadGame = window.loadGame; } catch (e) {}
  }

  if (typeof window.onMapCategoryChange === 'function' && typeof window.regionMapList === 'function') {
    var oCat = window.onMapCategoryChange;
    window.onMapCategoryChange = function () {
      try {
        var cat = document.getElementById('map-category').value;
        var list = regionMapList(cat);
        var ok = function (m) { return !(typeof mapOptDisabled === 'function' && mapOptDisabled(m)); };
        var town = list.find(function (m) { return String(m.v).indexOf('town_') === 0 && ok(m); });
        if (town) {
          if (typeof populateMapSelect === 'function') populateMapSelect(cat);
          document.getElementById('map-select').value = town.v;
          changeMap();
          return;
        }
      } catch (e) {}
      return oCat.apply(this, arguments);
    };
  }

  console.log('[AFK-uifix] 已啟用：切換地區優先到安全區');
})();

}catch(e){try{console.error("[pack] afk-uifix.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-castlewar.js */
/* ============================================================================
 * afk-castlewar.js — 血盟城堡擴張與統一天下（玩家 2026-10-21 指定）
 *
 * 城堡
 *   ‧七座城都能攻：原本的肯特、風木、海音之外，開放奇岩城、妖魔堡、侏儒城、亞丁城（沿用前三座的兩階段攻城：
 *     外門區打城門 → 內城打守護塔），各有自己的外門區、內城、城堡地圖與背景
 *   ‧打下來的城會一直留著（最多 7 座）；遊戲本身只記得「最近打下的那一座」當主城（城堡傳送、商店折扣照舊用它）
 * 收成（每小時，同模式共用）
 *   ‧3 座以上：每小時 500 萬金幣；5 座以上：再加每小時 100 龍之鑽石（可疊加）
 *   ‧7 座＝統一天下：每小時 100 龍之鑽石＋1,000 萬金幣＋100 席琳結晶
 * 宣戰
 *   ‧只有 1 座城：沒人對你宣戰；每多 1 座，對你宣戰的血盟 +2；統一天下：所有血盟都對你宣戰
 *   ‧宣戰中：殺敵對血盟的人不會變紅；狩獵時場上強制多 1 名敵對血盟 NPC（席琳夢域鏡也是：王＋敵對 NPC）
 *   ‧2026-11-03：宣戰／強制宣戰不再強制打開 PVP；敵對玩家只找開著 PVP 的角色；未轉生且 Lv50 以下（新手 PVP 保護，開關 newbiepvp）完全不刷，
 *     連核心「NPC 單方面宣戰關掉 PVP 也 1% 遇到」也不會（npcClanEncounterProfile 包裝）。既有存檔的 pvpOn 不動。
 *   ‧敵對 NPC 是王族時，5% 機率呼朋引伴：場上同時出滿 5 名敵對玩家（席琳夢域鏡：王＋4 名）
 *   ‧敵人越殺越強（累計擊殺數）：100 全身 +3、500 一次 2 人、1000 全身遺物 +0、1500 一次 3 人、2000 遺物 +5、
 *     3000 +10、4000 +15、5000 減傷 10%、6000 20%、7000 30%、8000 昇華支配 +0、9000 昇華支配 +5（＝跟你 1:1 的影子）
 *     做法：敵人的 HP、攻擊、防禦、命中、攻速按你本人的數值乘上強度比例（9000 以後 1:1），減傷用 HP 換算
 *     2026-10-26：基準改成「面板 ×2」——不看卡冊圖鑑、不吃變身效果（HP、一般攻擊傷害、命中、AC、魔防都 ×2）
 *   ‧強制宣戰（2026-10-26）：每 8 小時（真實時間）30% 機率，30 個 NPC 血盟裡隨機一個強制對你宣戰，持續 4 小時（不看持有幾座城）。
 *     期間狩獵每次出怪 5% 遇到該血盟的敵對玩家；用傳送控制戒指找王時必定再來 2 名。
 *     強制宣戰的敵對玩家強度＝目前地圖怪物的平均能力（等級、HP、攻擊、AC、魔防、命中）＋你的面板 ×0.3
 *   ‧擊殺數是「連續」的：你死亡就歸零（強度階段與投降進度一起重算）
 *   ‧統一天下：連續擊殺 1 萬名敵對 NPC → 全體血盟投降、宣戰結束；統一期間敵對 NPC 不掉任何東西，
 *     席琳夢域鏡中則照常有機會掉遺物
 * 2026-10-25 玩家指定
 *   ‧攻城難度隨持有城數遞增（2026-10-26 二改）：最多多三波守軍、每波 5 名——1 座城起門口一波、3 座起進內城一波、5 座起搶塔一波；
 *     攻城守軍（含內城）的傷害、命中各 +10%、受到的傷害 −10%（以 HP 換算）
 *   ‧離線掛機期間每跨過一次（UTC+8）凌晨 00:00，有 5% 機率隨機一座城被別的血盟攻下（2026-10-28；在線上跨過午夜不判定）
 *   ‧一萬人事件（統一後全伺服器宣戰）只會發生一次：投降、或統一被打破後就永久解除；之後再統一＝直接天下太平
 *   ‧統一天下中（或曾經統一過）：PVP 死亡噴裝不會噴到昇華支配 +5 遺物（含至高的支配）
 * 2026-10-30 20:43 玩家指定
 *   ‧收成照現實時間算（關掉遊戲也算），進遊戲馬上結算，一次最多補 7 天
 *   ‧攻城打輸：30 分鐘內帳號裡所有角色（16 格）都不能宣戰
 * 需要核心補丁 27（新城走舊制攻城、宣戰強制敵對 NPC 的掛點）。
 * ========================================================================== */
(function () {
  'use strict';
  var T = window.AFK_TOGGLES;
  // ── 新手 PVP 保護（玩家 2026-11-03：新角色一直被拖進 PVP）：不在 castlewar 開關底下，七城關掉也照樣保護 ──
  //   未轉生且 Lv50 以下：不會遇到 NPC 血盟單方面宣戰的敵對玩家（核心 npcInitiated 那 1%）、也不會被七城宣戰／強制宣戰刷敵對玩家。
  //   經典模式照原版。玩家自己宣戰（核心強制開 PVP）不受影響。
  if (T && T.register) T.register({ id: 'newbiepvp', name: '新手 PVP 保護', group: '遊戲玩法', def: true,
    desc: '未轉生、50 級以下的角色不會被 NPC 血盟的宣戰拖進 PVP（不會遇到敵對血盟的玩家）' });
  var newbieOn = function () { return !T || T.enabled('newbiepvp'); };
  var newbie = function (p) { return !!p && !p.classicMode && newbieOn() && !(Number(p.rebirth) > 0) && (Number(p.lv) || 1) < 50; };
  window.__afkPvpNewbie = newbie;
  if (typeof window.npcClanEncounterProfile === 'function') {
    var oEnc = window.npcClanEncounterProfile;
    window.npcClanEncounterProfile = function (p) {
      var r = oEnc.apply(this, arguments);
      try {
        var who = p || (typeof player !== 'undefined' ? player : null);
        if (r && r.npcInitiated && newbie(who)) {
          r = Object.assign({}, r, { npcInitiated: false, hasNpcOnly: false });
          if (r.state === 'npc') { r.state = 'none'; r.active = false; r.clanIds = []; r.chance = 0.01; r.enemyClanChance = 0; }
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('npcClanEncounterProfile = window.npcClanEncounterProfile'); } catch (e) {}
  }
  if (T && !T.enabled('castlewar')) return;
  if (typeof SIEGE_CITY === 'undefined' || typeof CLAN_CASTLE_NAMES === 'undefined' || typeof window.clanSetCastle !== 'function') { console.warn('[AFK-castlewar] 找不到攻城／血盟系統，略過'); return; }

  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };

  // ── 四座新城 ──
  var NEW = {
    giran:        { name: '奇岩城', short: '奇岩',   tpl: 'kent',     hp: 1.2, bg: ['奇岩外門區', '奇岩內城', '奇岩城'] },
    orc_fortress: { name: '妖魔堡', short: '妖魔堡', tpl: 'windwood', hp: 1.2, bg: ['妖魔堡外門區', '妖魔堡內城', '妖魔堡'] },
    dwarf_castle: { name: '侏儒城', short: '侏儒城', tpl: 'kent',     hp: 1.3, bg: ['侏儒城外門區', '侏儒城內城', '侏儒城'] },
    aden:         { name: '亞丁城', short: '亞丁',   tpl: 'heine',    hp: 1.6, bg: ['亞丁外門區', '亞丁內城', '亞丁城'] }
  };
  var ALL_CITIES = ['kent', 'windwood', 'heine', 'giran', 'orc_fortress', 'dwarf_castle', 'aden'];
  var GATE_TPL = { kent: 'siege_gate_kent', windwood: 'siege_gate_ww', heine: 'siege_gate_heine' };
  var TOWER_TPL = { kent: 'siege_tower_kent', windwood: 'siege_tower_ww', heine: 'siege_tower_heine' };
  var pickTpl = function (map, key) { var ids = (DB.maps[SIEGE_CITY[key][map]] || []); return ids[0]; };
  try {
    Object.keys(NEW).forEach(function (key) {
      var C = NEW[key], tpl = SIEGE_CITY[C.tpl];
      var outer = key + '_outer', inner = key + '_inner', castle = 'town_' + key + '_castle';
      var gate = C.short + '城門', tower = C.short + '守護塔';
      if (key === 'dwarf_castle' || key === 'orc_fortress') { gate = C.name + '城門'; tower = C.name + '守護塔'; }
      SIEGE_CITY[key] = { key: key, name: C.name, outer: outer, outerName: C.bg[0], inner: inner, innerName: C.bg[1], castle: castle, castleName: C.name, gate: gate, tower: tower };
      CLAN_CASTLE_NAMES[key] = C.name;
      // 城門、守護塔：複製樣板城的，換名字、HP 加成
      var gT = DB.mobs[pickTpl('outer', C.tpl) || GATE_TPL[C.tpl]], tT = DB.mobs[pickTpl('inner', C.tpl) || TOWER_TPL[C.tpl]];
      if (gT && !DB.mobs['siege_gate_' + key]) { var g = JSON.parse(JSON.stringify(gT)); g.n = gate; g.hp = Math.round((g.hp || 10000) * C.hp); DB.mobs['siege_gate_' + key] = g; }
      if (tT && !DB.mobs['siege_tower_' + key]) { var t = JSON.parse(JSON.stringify(tT)); t.n = tower; t.hp = Math.round((t.hp || 15000) * C.hp); DB.mobs['siege_tower_' + key] = t; }
      DB.maps[outer] = ['siege_gate_' + key]; DB.maps[inner] = ['siege_tower_' + key];
      if (SIEGE_OUTER_INNER.indexOf(outer) < 0) SIEGE_OUTER_INNER.push(outer, inner);
      if (SIEGE_CASTLES.indexOf(castle) < 0) SIEGE_CASTLES.push(castle);
      // 背景
      try { C.bg.forEach(function (n) { AREA_1920.add(n); }); } catch (e) {}
      try { SPECIAL_AREA_BG[outer] = 'assets/area/1920x1080/' + C.bg[0] + '.jpg'; SPECIAL_AREA_BG[inner] = 'assets/area/1920x1080/' + C.bg[1] + '.jpg'; } catch (e) {}
      try { TOWN_BG_1920[castle] = C.bg[2]; } catch (e) {}
      // 城堡（安全區）：倉庫、傭兵公會、血盟
      if (!DB.towns[castle]) {
        DB.towns[castle] = { n: C.name, npcs: [
          { id: 'npc_wh_' + key, n: '城堡管家', title: '倉庫', type: 'warehouse', d: C.name + '的管家替你存放物品與金幣，存檔角色共用。' },
          { id: 'npc_ally_' + key + 'c', n: '傭兵公會', title: '協力', type: 'ally', d: '傭兵公會替你牽起命運的絲線，召喚其他存檔位的角色一起作戰。' },
          { id: 'npc_esti', n: '伊席蘿蒂', title: '血盟', type: 'pledge', d: '伊席蘿蒂低聲訴說著血盟的古老誓言，為你尋找以血為盟的夥伴。' },
          { id: 'npc_tros', n: '特羅斯', title: '血盟', type: 'pledge', d: '特羅斯握劍而立，為你尋找以血為盟的夥伴。' }
        ] };
      }
      // 魔物追蹤（玩家 2026-10-28：每座城堡都要有；同肯特奧貝勒、風木赫特、海音帝倫）
      var TRK = { giran: ['卡斯汀', '卡斯汀追著魔物留下的足跡走遍奇岩，花費金幣追蹤指定地區的特定魔物。'], aden: ['羅德瑞克', '羅德瑞克替亞丁王室偵察各地的魔物，花費金幣追蹤指定地區的特定魔物。'],
        orc_fortress: ['格魯卡', '格魯卡是妖魔堡的老斥候，嗅得出魔物的氣味，花費金幣追蹤指定地區的特定魔物。'], dwarf_castle: ['布倫丁', '布倫丁帶著侏儒的地圖與羅盤，花費金幣追蹤指定地區的特定魔物。'] };
      if (TRK[key] && DB.towns[castle] && !DB.towns[castle].npcs.some(function (x) { return x.id === 'npc_track_' + key; }))
        DB.towns[castle].npcs.push({ id: 'npc_track_' + key, n: TRK[key][0], title: '魔物追蹤', type: 'exchange', d: TRK[key][1] });
      try { if (typeof NPC_SPR_FIXED !== 'undefined' && !NPC_SPR_FIXED['npc_track_' + key]) NPC_SPR_FIXED['npc_track_' + key] = '1049'; } catch (e) {}
    });
    // 動畫：城門／守護塔沿用樣板城的動畫
    var get = function (n) { try { return (0, eval)(n); } catch (e) { return null; } };
    var names = get('MOB_ANIM_NAMES');
    Object.keys(NEW).forEach(function (key) {
      [['siege_gate_', 'outer'], ['siege_tower_', 'inner']].forEach(function (pr) {
        var mine = DB.mobs[pr[0] + key], src = DB.mobs[pickTpl(pr[1], NEW[key].tpl)];
        if (!mine || !src) return;
        if (!mine.img && src.img) mine.img = src.img;
        if (names && names.has && names.has(src.n) && typeof MOB_ANIM_ALIAS !== 'undefined') { MOB_ANIM_ALIAS[mine.n] = MOB_ANIM_ALIAS[src.n] || src.n; names.add(mine.n); }
      });
    });
    // 攻城選單：四座新城開放，走舊制流程
    window.__afkLegacyCastles = new Set(Object.keys(NEW));
    if (window.SiegeV2 && Array.isArray(SiegeV2.castles)) SiegeV2.castles.forEach(function (c) { if (NEW[c.id]) { c.enabled = true; c.legacy = true; } });
  } catch (e) { console.warn('[AFK-castlewar] 新城建立失敗', e); }

  // ── 共用資料（同模式所有角色共用；存在 localStorage）──
  var KEY = 'afk_castlewar_v1';
  var modeKey = function () { try { return (typeof clanModeKey === 'function') ? clanModeKey(P()) : (P() && P().classicMode ? 'classic' : 'normal'); } catch (e) { return 'normal'; } };
  var readAll = function () { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  var data = function () {
    var all = readAll(), k = modeKey(), d = all[k] || {};
    d.castles = Array.isArray(d.castles) ? d.castles.filter(function (c) { return ALL_CITIES.indexOf(c) >= 0; }) : [];
    d.kills = Math.max(0, Math.floor(Number(d.kills) || 0));
    d.warIds = Array.isArray(d.warIds) ? d.warIds : [];
    d.lastPay = Number(d.lastPay) || 0;
    d.surrendered = !!d.surrendered;
    d.everUnified = !!d.everUnified || d.castles.length >= 7;
    d.allWarDone = !!d.allWarDone || d.surrendered;
    d.lossDay = d.lossDay || '';
    return d;
  };
  var save = function (d) { try { var all = readAll(); all[modeKey()] = d; localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {} };
  // 已持有城堡＝我們的清單 ＋ 遊戲記錄的主城
  var held = function () {
    var d = data(), main = null;
    try { main = (typeof clanGetCastleCity === 'function') ? clanGetCastleCity(P()) : null; } catch (e) {}
    if (main && d.castles.indexOf(main) < 0) { d.castles.push(main); save(d); }
    return d.castles.slice();
  };
  var unified = function () { return held().length >= 7; };

  // 攻城獲勝：加進清單（不放棄原本的城）
  var oSet = window.clanSetCastle;
  window.clanSetCastle = function (city) {
    var r = oSet.apply(this, arguments);
    try {
      if (r && r.ok) {
        var d = data(); if (d.castles.indexOf(city) < 0 && d.castles.length < 7) d.castles.push(city);
        if (r.previous && d.castles.indexOf(r.previous) < 0 && d.castles.length < 7) d.castles.push(r.previous);
        save(d);
        var n = d.castles.length;
        if (n >= 7 && !d.everUnified) { d.everUnified = true; save(d); }
        if (n >= 7 && d.allWarDone) sys('<span class="text-yellow-300 font-bold">天下再度歸一。反賊早已投降，這一次沒有人再舉旗反抗。</span>');
        sys('<span class="text-yellow-300 font-bold">血盟的旗幟飄揚在 ' + n + ' 座城堡之上' + (n >= 7 ? '——天下歸一。' : '。') + '</span>' + (n >= 2 && n < 7 ? '（' + ((n - 1) * 2) + ' 個血盟向你宣戰）' : ''));
        if (r.previous && r.previous !== city) r.previous = null;   // 原本的城沒有放棄
        syncWar(true);
      }
    } catch (e) {}
    return r;
  };
  // 已持有的城不能再打
  if (typeof window.startSiege === 'function') {
    var oStart = window.startSiege;
    window.startSiege = function (faction, city) {
      try { if (city && held().indexOf(city) >= 0) { alert('你的血盟已經持有' + (SIEGE_CITY[city] ? SIEGE_CITY[city].name : '這座城') + '。'); return; } } catch (e) {}
      return oStart.apply(this, arguments);
    };
  }

  // 城堡（安全區）放進所屬地區的地圖清單：持有的每一座都看得到
  var REGION_OF = { kent: 'kent', windwood: 'windwood', heine: 'heine', giran: 'giran', aden: 'aden', orc_fortress: 'burningwillow', dwarf_castle: 'witon' }   // 妖魔堡在燃柳地區、侏儒城在威頓地區;
  if (typeof window.mapRegionOf === 'function') {
    var oRegion = window.mapRegionOf;
    window.mapRegionOf = function (v) { var r = oRegion.apply(this, arguments); return (r === 'orc_fortress' || r === 'dwarf_castle') ? REGION_OF[r] : r; };
  }
  if (typeof window.regionMapList === 'function') {
    var oList = window.regionMapList;
    window.regionMapList = function (rk) {
      var out = oList.apply(this, arguments);
      try {
        if (rk === 'siege' || !P()) return out;
        held().forEach(function (c) {
          var cfg = SIEGE_CITY[c]; if (!cfg || REGION_OF[c] !== rk) return;
          if (!out.some(function (m) { return m && m.v === cfg.castle; })) out = [{ v: cfg.castle, t: cfg.castleName }].concat(out);
        });
      } catch (e) {}
      return out;
    };
  }
  // 11-02 02:56（玩家：擁有七座城堡會失去風木城地監）：核心只在「主城」（最後打下的那座）是風木城時才列出風木地監，
  //   風木城之後又打下別的城，地監就從選單消失，人在裡面也會被送回村。改成持有風木城就看得到、待得住。
  if (typeof window.regionMapList === 'function') {
    var oL2 = window.regionMapList;
    window.regionMapList = function (rk) {
      var out = oL2.apply(this, arguments);
      try {
        if (rk === 'windwood' && P() && held().indexOf('windwood') >= 0 && !out.some(function (m) { return m && m.v === 'windwood_dungeon'; })) {
          var at = out.findIndex(function (m) { return m && m.v === 'town_windwood_castle'; });
          out = out.slice(); out.splice(at + 1, 0, { v: 'windwood_dungeon', t: '風木地監', c: '#34d399' });
        }
      } catch (e) {}
      return out;
    };
  }
  if (typeof window.siegeTick === 'function' && SIEGE_CITY.windwood) {
    var oST = window.siegeTick;
    window.siegeTick = function () {
      var keep = false; try { keep = mapState.current === 'windwood_dungeon' && held().indexOf('windwood') >= 0 && typeof window.victoryCityCfg === 'function'; } catch (e) {}
      if (!keep) return oST.apply(this, arguments);
      var o = window.victoryCityCfg; window.victoryCityCfg = function () { return SIEGE_CITY.windwood; };
      try { (0, eval)('victoryCityCfg = window.victoryCityCfg'); } catch (e) {}
      try { return oST.apply(this, arguments); } finally { window.victoryCityCfg = o; try { (0, eval)('victoryCityCfg = window.victoryCityCfg'); } catch (e) {} }
    };
    try { (0, eval)('siegeTick = window.siegeTick'); } catch (e) {}
  }
  if (typeof window.getLastTown === 'function') {
    var oLast = window.getLastTown;
    window.getLastTown = function () {
      try { var t = P() && P().lastTownVisited, h = held(); if (t && h.some(function (c) { return SIEGE_CITY[c] && SIEGE_CITY[c].castle === t; })) return t; } catch (e) {}
      return oLast.apply(this, arguments);
    };
  }

  // ── 沒持有的城堡、空白地圖：送回村莊（玩家 2026-10-30 00:34 攻城回報）──
  //   地圖選單只列出持有的城堡；要去一座已經失去的城（例如離線跨午夜被打下、最後停留的村莊還是那座城）時，
  //   核心 changeMap 讀到的目的地是空字串，角色就卡在「沒有名字、沒有怪」的空白地圖。這裡在換圖前把目的地換成家鄉村莊，
  //   每秒也檢查一次：人在失去的城堡或空白地圖上（不在攻城中）就送回村莊。
  var castleTownOf = function (v) { for (var i = 0; i < ALL_CITIES.length; i++) { var c = SIEGE_CITY[ALL_CITIES[i]]; if (c && c.castle === v) return ALL_CITIES[i]; } return null; };
  var homeSafe = function (from) {
    var t = null; try { t = window.GiranGates?.unownedCastleVillage(from) || getHomeTown(); } catch (e) {}
    var c = castleTownOf(t); if (!t || (c && held().indexOf(c) < 0)) t = (typeof player !== 'undefined' && player && player.cls && typeof CLASS_HOME !== 'undefined' && CLASS_HOME[player.cls]) || 'town_talking';
    return t;
  };
  var badTarget = function (v) { if (!v) return true; var c = castleTownOf(v); return !!(c && held().indexOf(c) < 0); };
  if (typeof window.changeMap === 'function') {
    var oChange = window.changeMap;
    window.changeMap = function () {
      try {
        var sel = document.getElementById('map-select'), v = sel ? sel.value : '';
        if (P() && badTarget(v) && typeof setMapSelectors === 'function') {
          var home = homeSafe(v);
          if (home && home !== v) { setMapSelectors(home); if (castleTownOf(v)) sys('<span class="text-amber-300">血盟已經不再持有' + (SIEGE_CITY[castleTownOf(v)] ? SIEGE_CITY[castleTownOf(v)].castleName : '這座城堡') + '，改回村莊。</span>'); }
        }
      } catch (e) {}
      return oChange.apply(this, arguments);
    };
  }
  var watchLost = function () {
    try {
      var p = P(); if (!p || typeof mapState === 'undefined' || (p.siege && p.siege.active)) return;
      var cur = mapState.current, c = castleTownOf(cur);
      if (badTarget(cur)) {
        var home = homeSafe(cur); if (!home || home === cur) return;
        if (c) sys('<span class="text-amber-300 font-bold">血盟已經不再持有' + SIEGE_CITY[c].castleName + '，你被送回村莊。</span>');
        setMapSelectors(home); changeMap(true); try { updateUI(); saveGame(); } catch (e) {}
      }
    } catch (e) {}
  };
  setInterval(watchLost, 1000);
  window.__afkCastleTownOf = castleTownOf; window.__afkCastleWatch = watchLost;

  // ── 宣戰 ──
  var peace = function () { try { return typeof window.__afkClanPeace === 'function' && window.__afkClanPeace(); } catch (e) { return false; } };   // afk-siege2：放棄城堡後的和平期
  var warTarget = function (d) {
    if (peace()) return 0;
    var n = held().length;
    // 女神嘆息信徒 京「消除宣戰」（afk-redguard，玩家 2026-11-06）：消除時的城數不變就維持停戰；城數一變就失效
    if (n >= 7 && !d.allWarDone && d.truceN) delete d.truceN;   // 11-20 Ping：統一後的一萬人之戰不能被消除宣戰擋掉（之前消除過的自動失效）
    if (d.truceN) { if (d.truceN === n) return 0; delete d.truceN; }
    if (n <= 1) return 0;
    if (n >= 7) return d.allWarDone ? 0 : Infinity;   // 一萬人事件只有第一次統一會發生
    return (n - 1) * 2;
  };
  var syncWar = function (force) {
    var p = P(); if (!p || typeof _clanWithLock !== 'function' || !(typeof clanGetModeInfo === 'function' && clanGetModeInfo(p))) return;
    if (newbie(p)) return;   // 新手保護：不替新手角色拉宣戰
    var d = data(), want = warTarget(d), mode = modeKey();
    try { if (typeof npcClanEnsureWorld === 'function') npcClanEnsureWorld(p); } catch (e) {}
    var res = _clanWithLock(function (st) {
      var w = st.npcWorlds && st.npcWorlds[mode]; if (!w || !Array.isArray(w.clans)) return { commit: false };
      var clans = w.clans.filter(Boolean);
      var keep = d.warIds.filter(function (id) { return clans.some(function (c) { return c.id === id; }); });
      var pool = clans.filter(function (c) { return keep.indexOf(c.id) < 0; }).sort(function (a, b) { return (b.hatred || 0) - (a.hatred || 0) || String(a.id).localeCompare(String(b.id)); });
      var target = want === Infinity ? clans.length : Math.min(clans.length, want);
      while (keep.length > target) keep.pop();
      while (keep.length < target && pool.length) keep.push(pool.shift().id);
      var changed = false;
      clans.forEach(function (c) {
        var on = keep.indexOf(c.id) >= 0;
        if (on && !c.hostile) { c.hostile = true; c.known = true; changed = true; }
        if (!on && c.hostile && d.warIds.indexOf(c.id) >= 0) { c.hostile = false; changed = true; }
      });
      d.warIds = keep;
      return changed ? {} : { commit: false };
    });
    save(d);
    // 2026-11-03：不再強制打開 PVP（原本宣戰中每 100 tick 就把 pvpOn 改回 true）；PVP 開關照玩家自己的設定
    return res;
  };
  var warSet = function () { return new Set(data().warIds); };
  var isWarMob = function (m, ws) { return !!(m && m.trollPlayer && m._npcClanId && (ws || warSet()).has(m._npcClanId)); };
  // 殺敵對血盟的人不會變紅
  if (typeof window.npcClanKillIgnoresAlignment === 'function') {
    var oIgn = window.npcClanKillIgnoresAlignment;
    window.npcClanKillIgnoresAlignment = function (mob) { if (isWarMob(mob) || isForcedMob(mob)) return true; return oIgn.apply(this, arguments); };
  }

  // ── 強度階段 ──
  var TIERS = [
    [9000, 1.00, 0.30, '昇華支配 +5（你的影子）'], [8000, 0.93, 0.30, '昇華支配 +0'], [7000, 0.85, 0.30, '遺物 +15・減傷 30%'],
    [6000, 0.85, 0.20, '遺物 +15・減傷 20%'], [5000, 0.85, 0.10, '遺物 +15・減傷 10%'], [4000, 0.85, 0, '遺物 +15'],
    [3000, 0.75, 0, '遺物 +10'], [2000, 0.65, 0, '遺物 +5'], [1000, 0.55, 0, '遺物 +0'], [100, 0.40, 0, '全身 +3']
  ];
  var tierOf = function (k) { for (var i = 0; i < TIERS.length; i++) if (k >= TIERS[i][0]) return TIERS[i]; return null; };
  var groupSize = function (k) { return k >= 1500 ? 3 : (k >= 500 ? 2 : 1); };
  // 玩家 2026-10-26：敵對血盟改用「面板」當基準——不看變身卡冊、怪物卡冊、變身收集冊，也不吃變身效果，
  //   只看你脫掉變身、拿掉卡冊後的面板 ×2（HP、一般攻擊傷害、命中、AC、魔防都 ×2），再乘強度階段比例
  var panelCache = null;
  var panelOf = function () {
    var p = P(); if (!p) return null;
    var now = (S().ticks || 0);
    if (panelCache && panelCache.p === p && now - panelCache.t < 300) return panelCache.v;
    var v = null, save = player;
    try {
      var c = JSON.parse(JSON.stringify(p));
      c.poly = null; c.buffs = c.buffs || {}; c.buffs.poly = 0; c._setPoly = null;
      delete c.cardAscension; delete c.polyDex; c.cardDex = {}; c.allies = []; c.summonsV2 = [];
      var hadFlag = (typeof _recomputingAlly !== 'undefined') ? _recomputingAlly : false;
      player = c; try { _recomputingAlly = true; } catch (e) {}
      try { recomputeStats(); } finally { player = save; try { _recomputingAlly = hadFlag; } catch (e) {} }
      var d = c.d || {}, w = c.eq && c.eq.wpn, wd = w && DB.items[w.id];
      var die = wd ? ((Number(wd.dmgS) || 1) + 1) / 2 + (Number(w.en) || 0) : 2;
      var atk = die + Math.max(Number(d.meleeDmg) || 0, Number(d.rangedDmg) || 0) + (Number(d.extraDmg) || 0);
      v = { hp: c.mhp || p.mhp || 1000, hit: Math.max(1, atk), ac: Number(d.ac) || 0, mr: Number(d.mr) || 0, acc: Math.max(Number(d.meleeHit) || 0, Number(d.rangedHit) || 0) };
    } catch (e) { player = save; v = null; }
    panelCache = { p: p, t: now, v: v };
    return v;
  };
  var shadowScale = function (m, k) {
    var t = tierOf(k), p = P(); if (!t || !p || !p.d) return;
    var r = t[1], dr = t[2], d = p.d, pn = panelOf();
    var hit = pn ? pn.hit * 2 : Math.max(10, ((Number(d.meleeDmg) || 0) + 20) * 2);
    var hp = Math.round((pn ? pn.hp * 2 : (p.mhp || 1000)) * r / (1 - dr));
    m.hp = hp; m.curHp = hp;
    var e = Math.max(1, Math.round(hit * r));
    m.dmg = [1, Math.max(1, Math.round(e * 0.4))]; m.db = Math.max(0, Math.round(e * 0.8));
    m.lv = p.lv || m.lv || 1;
    m.ac = Math.round((pn ? pn.ac * 2 : (Number(d.ac) || 0)) * r);   // 2026-10-26：AC、魔防也 ×2
    m.mr = Math.round((pn ? pn.mr * 2 : (Number(d.mr) || 0)) * r);
    m.hit = Math.round((pn ? pn.acc * 2 : Math.max(Number(d.meleeHit) || 0, Number(d.rangedHit) || 0)) * r);
    try { var iv = (typeof playerAttackIntervalTicks === 'function') ? playerAttackIntervalTicks() / 10 : 1; m.atkSpd = Math.max(0.5, iv); } catch (e) {}
    m._afkShadow = t[3];
  };

  // ── 場上強制敵對 NPC ──
  var huntMap = function () {
    var ms = (typeof mapState !== 'undefined') ? mapState : null; if (!ms || !ms.current) return false;
    var c = String(ms.current);
    if (c.indexOf('town_') === 0 || c === 'rift_battle' || c.indexOf('siege') === 0) return false;
    if (typeof isSiegeArea === 'function' && isSiegeArea(c)) return false;
    if (typeof ANTHARAS_AREA_BOSS !== 'undefined' && ANTHARAS_AREA_BOSS[c]) return false;
    try { if (window.__afkDreamStar && window.__afkDreamStar.on()) return false; } catch (e) {}
    return true;
  };
  var live = function (m) { return m && !m._dead && m.curHp > 0; };
  var dream = function () { var p = P(); return !!(p && p.sherineDream && p.sherineMad); };
  var call = null;   // 呼朋引伴：{ map, need, filled }
  window.__afkHostileCall = function () { return forceNext > 0 || !!(call && typeof mapState !== 'undefined' && call.map === mapState.current && !call.filled); };
  var hostilesOnField = function (ws) { return mapState.mobs.filter(function (m) { return live(m) && isWarMob(m, ws); }).length; };
  // 離線結算／背景補跑：照「掛機期間遭遇玩家對戰」開關（offlinechase，預設關）——關著就不出敵對血盟的人
  //   （玩家 2026-11-01 19:16：持有 5 座城被宣戰，補跑時場上幾乎都是敵對玩家，離線 15 分鐘要補跑 10 分鐘；
  //    玩家型 NPC 打得久、強弱差很多，快速結算取樣不穩、退回逐 tick 全模擬，跟 NPC 血盟群戰同一個原因）
  var offQuiet = function () {
    try { return !!(typeof window.__afkOfflineNow === 'function' && window.__afkOfflineNow() && !(T && T.enabled('offlinechase'))); } catch (e) { return false; }
  };
  // 七城宣戰／強制宣戰的敵對玩家只找「開著 PVP、不是新手」的角色（2026-11-03）
  var pvpTarget = function () { var p = P(); return !!(p && p.pvpOn && !newbie(p)); };
  var need = function () {
    var d = data(); if (!d.warIds.length || !huntMap() || offQuiet() || !pvpTarget()) return 0;
    if (window.__afkHostileCall()) return call.need;
    return groupSize(d.kills);
  };
  window.__afkWantHostile = function (idx) {
    try { if (!pvpTarget()) return false; if (forceNext > 0) return true; var n = need(); if (!n) return false; return hostilesOnField() < n; } catch (e) { return false; }
  };
  var forcedOpponent = function () {
    var f = forced(); if (!f) return null;
    var onF = mapState.mobs.filter(Boolean).map(function (m) { return m.n; });
    var sp = pvpCreateRandomOpponent(onF, { warEncounter: true, encounterClanIds: [f.clanId], enemyClanChance: 1 });
    if (!sp || !sp.clanId) return null;
    return { mobId: trollPickClassMob(sp.avatar), spawn: sp };
  };
  window.__afkForceTroll = function (idx, mobId) {
    try {
      if (!pvpTarget()) { forceNext = 0; return null; }
      if (forceNext > 0) { forceNext--; return forcedOpponent(); }
      if (offQuiet()) return null;
      if (forced() && huntMap() && !(DB.mobs[mobId] && DB.mobs[mobId].boss) && !(need() && hostilesOnField() < need()) && Math.random() < FW_MEET) return forcedOpponent();
      if (!window.__afkWantHostile(idx)) return null;
      var base = DB.mobs[mobId]; if (base && base.boss) return null;   // 王照出
      var onF = mapState.mobs.filter(Boolean).map(function (m) { return m.n; });
      var sp = pvpCreateRandomOpponent(onF, { warEncounter: true, encounterClanIds: data().warIds, enemyClanChance: 1 });
      if (!sp || !sp.clanId) return null;
      return { mobId: trollPickClassMob(sp.avatar), spawn: sp };
    } catch (e) { return null; }
  };
  if (typeof window.spawnMob === 'function') {
    var oSpawn = window.spawnMob;
    window.spawnMob = function (idx) {
      var r = oSpawn.apply(this, arguments);
      try {
        var m = mapState.mobs[idx];
        if (m && !m._afkWarDone && !isWarMob(m) && isForcedMob(m)) { m._afkWarDone = true; forcedScale(m); }
        // 傳送控制戒指找來的王：強制宣戰中必定再來 2 名敵對玩家
        if (m && m.boss && mapState._afkWarRing && !mapState._afkWarRingDone && forced() && huntMap()) {
          mapState._afkWarRingDone = true;
          setTimeout(function () {
            try {
              var slots = (typeof backSlotsActive === 'function' && backSlotsActive()) ? 5 : 3, made = 0;
              for (var i = 0; i < slots && made < 2; i++) { var x = mapState.mobs[i]; if (x && live(x) && (x.boss || x.trollPlayer)) continue; forceNext = 1; mapState.mobs[i] = null; spawnMob(i); if (mapState.mobs[i] && mapState.mobs[i].trollPlayer) made++; }
              forceNext = 0;
              if (made) sys('<span class="text-red-400 font-bold">王的咆哮引來了「' + (forced() || {}).name + '」的 ' + made + ' 名成員。</span>');
              if (!S().ff && typeof renderMobs === 'function') renderMobs();
            } catch (e) { forceNext = 0; }
          }, 0);
        }
        if (m && !m._afkWarDone && isWarMob(m)) {
          m._afkWarDone = true;
          var d = data();
          shadowScale(m, d.kills);
          // 王族：5% 呼朋引伴
          if ((m._pvpAvatar === '王子' || m._pvpAvatar === '公主') && !window.__afkHostileCall() && Math.random() < 0.05) {
            call = { map: mapState.current, need: dream() ? 4 : 5, filled: false };
            sys('<span class="text-red-400 font-bold">' + m.n + ' 吹響號角，敵對血盟的成員蜂擁而至。</span>');
            setTimeout(fillCall, 0);
          }
        }
        if (call && call.map === mapState.current && !call.filled && hostilesOnField() >= call.need) call.filled = true;
      } catch (e) {}
      return r;
    };
  }
  var fillCall = function () {
    try {
      if (!window.__afkHostileCall()) return;
      var ws = warSet(), slots = (typeof backSlotsActive === 'function' && backSlotsActive()) ? 5 : 3;
      for (var i = 0; i < slots; i++) {
        var m = mapState.mobs[i];
        if (m && live(m) && (m.boss || isWarMob(m, ws))) continue;
        if (hostilesOnField(ws) >= call.need) break;
        mapState.mobs[i] = null; spawnMob(i);
      }
      call.filled = true;
      if (!S().ff && typeof renderMobs === 'function') renderMobs();
    } catch (e) {}
  };

  // ── 強制宣戰（玩家 2026-10-26）──
  var FW_EVERY = 8 * 3600000, FW_DUR = 4 * 3600000, FW_RATE = 0.30, FW_MEET = 0.05;
  var forced = function () { var f = data().forced; return f && f.until > Date.now() ? f : null; };
  var forcedTick = function () {
    var p = P(); if (!p) return;
    var d = data(), now = Date.now(), changed = false;
    // 玩家 11-07：沒有血盟不會被宣戰；之前因為這個漏洞被宣戰的，直接解除、回到和平
    if (!(typeof clanGetModeInfo === 'function' && clanGetModeInfo(p))) {
      var ids = (d.warIds || []).slice();
      if (d.forced || ids.length) {
        if (ids.length && typeof _clanWithLock === 'function') {
          try { _clanWithLock(function (st) { var w = st.npcWorlds && st.npcWorlds[modeKey()]; var ch = false; (w && w.clans || []).forEach(function (c) { if (c && c.hostile && ids.indexOf(c.id) >= 0) { c.hostile = false; ch = true; } }); return ch ? {} : { commit: false }; }); } catch (e) {}
        }
        sys('<span class="text-emerald-300 font-bold">🕊 你沒有加入血盟，敵對血盟的宣戰已經解除，回到和平。</span>');
        d.forced = null; d.warIds = []; changed = true;
      }
      if (!d.fwNext || now >= d.fwNext) { d.fwNext = now + FW_EVERY; changed = true; }
      if (changed) save(d);
      return;
    }
    if (d.forced && d.forced.until <= now) { sys('<span class="text-slate-300">「' + (d.forced.name || '敵對血盟') + '」的宣戰期限已過，他們收兵回城了。</span>'); d.forced = null; changed = true; }
    if (!d.fwNext) { d.fwNext = now + FW_EVERY; changed = true; }
    else if (now >= d.fwNext) {
      var steps = Math.floor((now - d.fwNext) / FW_EVERY) + 1, start = d.fwNext + (steps - 1) * FW_EVERY;
      d.fwNext += steps * FW_EVERY; changed = true;
      if (!d.forced && !peace() && now < start + FW_DUR && Math.random() < FW_RATE) {
        var w = null; try { w = npcClanGetWorld(p); } catch (e) {}
        var pool = (w && w.clans || []).filter(Boolean);
        if (pool.length) {
          var c = pool[Math.floor(Math.random() * pool.length)];
          d.forced = { clanId: c.id, name: c.name, until: start + FW_DUR };
          sys('<span class="text-red-400 font-bold">⚔ 血盟「' + c.name + '」撕毀和約，強制對你宣戰！（4 小時內狩獵 5% 遇到他們的成員；用傳送控制戒指找王必定引來 2 名）</span>');
        }
      }
    }
    if (changed) save(d);
  };
  var forceNext = 0;
  var avgOfMap = function () {
    var ids = (DB.maps && DB.maps[mapState.current]) || [], n = 0, a = { lv: 0, hp: 0, hit: 0, ac: 0, mr: 0, atk: 0 };
    ids.forEach(function (id) { var m = DB.mobs[id]; if (!m || m.boss || m.trollPlayer) return; n++; a.lv += Number(m.lv) || 1; a.hp += Number(m.hp) || 1; a.hit += Number(m.hit) || 0; a.ac += Number(m.ac) || 0; a.mr += Number(m.mr) || 0; var dd = m.dmg || [1, 1]; a.atk += (Number(dd[0]) || 1) * ((Number(dd[1]) || 1) + 1) / 2 + (Number(m.db) || 0); });
    if (!n) return { lv: (P() && P().lv) || 1, hp: 1000, hit: 20, ac: 0, mr: 0, atk: 20 };
    Object.keys(a).forEach(function (k) { a[k] /= n; });
    return a;
  };
  var forcedScale = function (m) {
    var a = avgOfMap(), pn = panelOf() || { hp: 0, hit: 0, ac: 0, mr: 0, acc: 0 };
    m.lv = Math.max(1, Math.round(a.lv));
    m.hp = m.curHp = Math.max(1, Math.round(a.hp + pn.hp * 0.3));
    var e = Math.max(1, Math.round(a.atk + pn.hit * 0.3));
    m.dmg = [1, Math.max(1, Math.round(e * 0.4))]; m.db = Math.max(0, Math.round(e * 0.8));
    m.ac = Math.round(a.ac + pn.ac * 0.3); m.mr = Math.round(a.mr + pn.mr * 0.3); m.hit = Math.round(a.hit + pn.acc * 0.3);
    m._afkForcedWar = true; m._afkShadow = '強制宣戰';
  };
  var isForcedMob = function (m) { var f = forced(); return !!(f && m && m.trollPlayer && m._npcClanId === f.clanId); };
  if (typeof window.doTeleport === 'function') {
    var oTpW = window.doTeleport;
    window.doTeleport = function (forceBoss) { var r = oTpW.apply(this, arguments); try { mapState._afkWarRing = !!forceBoss; mapState._afkWarRingDone = false; } catch (e) {} return r; };
  }

  // ── 擊殺：累計、投降；統一期間不掉落（席琳夢域鏡照常掉遺物）──
  if (typeof window.killMob === 'function') {
    var oKill = window.killMob;
    window.killMob = function (idx) {
      var m = mapState.mobs[idx], war = m && !m._dead && isWarMob(m);
      var r = oKill.apply(this, arguments);
      try {
        if (war && m._dead) {
          var d = data(); d.kills++;
          var t0 = tierOf(d.kills - 1), t1 = tierOf(d.kills);
          if (t1 && (!t0 || t0[0] !== t1[0])) sys('<span class="text-red-300 font-bold">敵對血盟磨利了刀鋒：' + t1[3] + '（你已斬殺 ' + d.kills + ' 名）</span>');
          if (d.kills === 500 || d.kills === 1500) sys('<span class="text-red-300 font-bold">敵對血盟不再單打獨鬥——此後一次 ' + groupSize(d.kills) + ' 人出擊。</span>');
          if (unified() && d.kills >= 10000 && !d.surrendered) {
            d.surrendered = true; d.allWarDone = true; save(d); syncWar(true);
            sys('<span class="text-yellow-300 font-bold">第一萬名敵人倒下時，各血盟的旗幟紛紛垂落——全伺服器向你投降，戰火平息。</span>');
          } else save(d);
        }
      } catch (e) {}
      return r;
    };
  }
  // 死亡：連續擊殺歸零（強度階段與投降進度都從頭算）
  if (typeof window.killPlayer === 'function') {
    var oKP = window.killPlayer;
    window.killPlayer = function () {
      var p = P(), was = !!(p && p.dead);
      var r = oKP.apply(this, arguments);
      try {
        if (p && p.dead && !was) {
          var d = data();
          if (d.kills > 0 && !d.surrendered) { var k = d.kills; d.kills = 0; save(d); sys('<span class="text-red-400">你倒下了。連斬 ' + k.toLocaleString() + ' 名敵對血盟的戰績，隨你的鮮血一同流盡。</span>'); }
        }
      } catch (e) {}
      return r;
    };
  }
  var noDrop = function (mob) { return unified() && isWarMob(mob); };
  if (typeof window.pledgeBonusDrop === 'function') {
    var oPB = window.pledgeBonusDrop;
    window.pledgeBonusDrop = function (mob) { if (noDrop(mob)) return null; return oPB.apply(this, arguments); };
  }
  if (typeof window.playerNpcRelicDrop === 'function') {
    var oPR = window.playerNpcRelicDrop;
    window.playerNpcRelicDrop = function (mob) { if (noDrop(mob) && !dream()) return; return oPR.apply(this, arguments); };
  }

  // ── 每小時收成 ──
  var INCOME_MAX_H = 168;
  var payIncome = function () {
    if (window.LineageClanRewards) return window.LineageClanRewards.income();
    var p = P(); if (!p) return;
    var d = data(), n = held().length, now = Date.now();
    if (n < 3) { d.lastPay = now; save(d); return; }
    if (!d.lastPay) { d.lastPay = now; save(d); return; }
    var hrs = Math.floor((now - d.lastPay) / 3600000); if (hrs <= 0) return;
    hrs = Math.min(hrs, INCOME_MAX_H);   // 現實時間計算（關掉遊戲也算），一次最多補 7 天（玩家 2026-10-30 20:43）
    var gold = 0, dia = 0, cry = 0;
    if (n >= 7) { gold = 10000000; dia = 100; cry = 100; }
    else { if (n >= 3) gold += 5000000; if (n >= 5) dia += 100; }
    gold *= hrs; dia *= hrs; cry *= hrs;
    if (gold) p.gold = (p.gold || 0) + gold;
    if (dia) { try { window.pandoraAdjustSharedDiamonds(dia); } catch (e) {} }
    if (cry && DB.items.sherine_crystal) { try { gainItem('sherine_crystal', cry, true, true); } catch (e) {} }
    d.lastPay += hrs * 3600000; save(d);
    sys('<span class="text-yellow-300 font-bold">城堡的管家呈上了 ' + hrs + ' 小時的收成（' + n + ' 座城）：</span>' + [gold ? gold.toLocaleString() + ' 金幣' : '', dia ? dia + ' 龍之鑽石' : '', cry ? cry + ' 席琳結晶' : ''].filter(Boolean).join('、'));
    try { updateUI(); } catch (e) {}
  };

  var oTick = window.tick;
  window.tick = function () {
    var t0 = S().ticks;
    try { return oTick.apply(this, arguments); }
    finally {
      var t = S().ticks;
      if (t !== t0 && t % 100 === 0) { try { payIncome(); } catch (e) {} try { syncWar(false); } catch (e) {} try { forcedTick(); } catch (e) {} }
      if (t !== t0 && t % 10 === 0) { try { watchLose(); } catch (e) {} }
      if (call && (typeof mapState === 'undefined' || call.map !== mapState.current)) call = null;
    }
  };

  // 進遊戲時馬上結算離線期間的收成（不用等第一個 10 秒）
  if (typeof window.loadGame === 'function') {
    var oLoadInc = window.loadGame;
    window.loadGame = function () {
      var r = oLoadInc.apply(this, arguments), loaded = P();
      try {
        setTimeout(function () {
          // A fast role switch/new-character flow must not give the previous
          // role's pending login settlement to the newly active character.
          var game = document.getElementById('game-screen');
          if (!loaded || P() !== loaded || !game || game.classList.contains('hidden')) return;
          try { repairMain(); } catch (e) {}
          try { payIncome(); } catch (e) {}
        }, 1500);
      } catch (e) {}
      return r;
    };
    try { loadGame = window.loadGame; } catch (e) {}
  }

  // ── 戰敗冷卻（玩家 2026-10-30 20:43）：攻城打輸後 30 分鐘內，帳號裡所有角色（16 格）都不能宣戰 ──
  var LOSE_KEY = 'afk_siege_lose_until', LOSE_MS = 30 * 60 * 1000, lastLoseEnd = 0;
  var loseUntil = function () { try { return Number(localStorage.getItem(LOSE_KEY)) || 0; } catch (e) { return 0; } };
  var loseLeft = function () { return Math.max(0, loseUntil() - Date.now()); };
  var loseText = function () { var m = Math.ceil(loseLeft() / 60000); return '戰敗後 30 分鐘內，帳號裡所有角色都不能宣戰（還要 ' + m + ' 分鐘）。'; };
  var watchLose = function () {   // 舊制攻城（endSiege）與肯特新制（SiegeV2.finish）都會把結果寫進 player.siege
    var p = P(), sg = p && p.siege; if (!sg || sg.active || sg.result !== 'lose') return;
    var end = Number(sg.endTime) || 0; if (!end || end === lastLoseEnd || Date.now() - end > 5000) { lastLoseEnd = end || lastLoseEnd; return; }
    lastLoseEnd = end;
    try { localStorage.setItem(LOSE_KEY, String(end + LOSE_MS)); } catch (e) {}
    sys('<span class="text-red-300 font-bold">攻城戰敗。</span><span class="text-slate-300">30 分鐘內，帳號裡所有角色都不能宣戰。</span>');
  };
  var lockGuard = function (fn, msgOnly) {
    return function () {
      if (loseLeft() > 0) { sys('<span class="text-amber-300">' + loseText() + '</span>'); try { if (typeof showToast === 'function') showToast(loseText()); } catch (e) {} return; }
      return fn.apply(this, arguments);
    };
  };
  ['startSiege', 'siegeV2BeginKent'].forEach(function (nm) { if (typeof window[nm] === 'function') window[nm] = lockGuard(window[nm]); });
  if (typeof window.endSiege === 'function') { var oEndS = window.endSiege; window.endSiege = function () { var r = oEndS.apply(this, arguments); try { watchLose(); } catch (e) {} return r; }; }
  window.__afkSiegeLose = { left: loseLeft, text: loseText, KEY: LOSE_KEY, MS: LOSE_MS, watch: watchLose };

  // ── 介面：攻城選單上方顯示城堡與宣戰狀態 ──
  var panel = function () {
    var d = data(), h = held(), n = h.length, t = tierOf(d.kills);
    var inc = n >= 7 ? '每小時 100 龍鑽＋1,000 萬金幣＋100 席琳結晶' : (n >= 5 ? '每小時 500 萬金幣＋100 龍鑽' : (n >= 3 ? '每小時 500 萬金幣' : '3 座以上才有收成'));
    var war = (n >= 7 && d.allWarDone) ? '天下太平，沒有血盟敢宣戰' : (d.warIds.length ? d.warIds.length + ' 個血盟對你宣戰' : (n <= 1 ? '只有 1 座城，沒人對你宣戰' : '—'));
    return '<div class="bg-slate-900/70 border border-amber-700/60 rounded p-3 text-sm text-slate-200 leading-relaxed">' +
      '<div class="afk-lore">「城牆會倒，旗幟會換；唯有統一天下的名字，會被刻進亞丁的歷史。」</div><div class="font-bold text-amber-200 mb-1">🏰 持有城堡 ' + n + '／7' + (n >= 7 ? '（' + unifyTitle() + '）' : '') + '</div>' +
      '<div>' + (h.map(function (c) { return SIEGE_CITY[c] ? SIEGE_CITY[c].name : c; }).join('、') || '尚未持有') + '</div>' +
      '<div class="mt-1">收成：' + inc + '</div>' +
      (loseLeft() > 0 ? '<div class="mt-1 text-red-300">⛔ ' + loseText() + '</div>' : '') +
      '<div>宣戰：' + war + '</div>' +
      (forced() ? '<div class="text-red-300">強制宣戰：「' + forced().name + '」（剩 ' + Math.max(1, Math.ceil((forced().until - Date.now()) / 60000)) + ' 分鐘；狩獵 5% 遇敵、傳送戒指找王必定 2 名）</div>' : '<div class="text-slate-400 text-xs">每 8 小時有 30% 機率被隨機一個血盟強制宣戰 4 小時。</div>') +
      '<div>攻城難度：多 ' + ((n >= 1 ? 1 : 0) + (n >= 3 ? 1 : 0) + (n >= 5 ? 1 : 0)) + ' 波守軍（每波 5 名；1 座城起門口、3 座起進內城、5 座起搶塔）；守軍傷害、命中 +' + (n * 10) + '%、受傷 −' + Math.min(70, n * 10) + '%。' + ((typeof window.__afkSiege2On === 'function' && window.__afkSiege2On()) ? '每週每週五 20:00～21:00 會有血盟來攻你的城（守城戰，可以在血盟頁關掉）。' : '離線掛機期間每跨過一次午夜（台灣時間 00:00）有 5% 機率失去一座城。') + '</div>' +
      '<div>已擊殺敵對血盟 ' + d.kills.toLocaleString() + ' 名（目前強度：' + (t ? t[3] : '一般') + '；一次 ' + groupSize(d.kills) + ' 人）' + (n >= 7 && !d.allWarDone ? '・連續擊殺 10,000 名後全體投降（死亡歸零；只有第一次統一會發生）' : '') + '</div></div>';
  };
  // ── 沒被你打下的城：由 NPC 血盟持有（玩家 2026-10-28：一開始城堡沒被攻打時也要顯示是哪個 NPC 血盟的）──
  //   核心只在你第一次攻城勝利後才分配肯特／風木／海音的持有者，其他四座城沒有；這裡補上：
  //   每座不是你的城，依目前存在的 NPC 血盟隨機指定一個持有者並記下來（血盟消失或你打下來就重新指定）。
  //   攻城畫面「守城血盟」就顯示它，攻城時也由它守城（核心原本的守城規則）。
  var worldCache = { at: 0, w: null };   // 攻城畫面 7 顆城堡各查一次守城血盟 → 同一秒內共用一次讀取（每次讀都要 parse 整份血盟資料，慢手機吃力）
  var worldNow = function (p) { var t = Date.now(); if (t - worldCache.at > 1000) { worldCache.at = t; try { worldCache.w = npcClanGetWorld(p || P()); } catch (e) { worldCache.w = null; } } return worldCache.w; };
  var npcOwnerOf = function (city, p) {
    var w = worldNow(p);
    var clans = (w && w.clans || []).filter(Boolean); if (!clans.length) return null;
    if (held().indexOf(city) >= 0) return null;
    var d = data(), own = d.npcOwners = (d.npcOwners && typeof d.npcOwners === 'object') ? d.npcOwners : {};
    var cur = own[city] && clans.filter(function (c) { return c.id === own[city]; })[0];
    if (cur) return cur;
    var used = {}; Object.keys(own).forEach(function (k) { if (k !== city) used[own[k]] = 1; });
    var pool = clans.filter(function (c) { return !used[c.id]; }); if (!pool.length) pool = clans;
    var pick = pool[Math.floor(Math.random() * pool.length)];
    own[city] = pick.id; save(d);
    return pick;
  };
  if (typeof window.npcClanCastleDefender === 'function') {
    var oDef = window.npcClanCastleDefender;
    window.npcClanCastleDefender = function (city, p) {
      try { if (held().indexOf(city) >= 0) return null; } catch (e) {}   // 你持有的城沒有 NPC 守城血盟
      var r = oDef.apply(this, arguments);
      if (r) return r;
      try { return npcOwnerOf(city, p); } catch (e) { return null; }
    };
  }
  window.__afkCastleNpcOwner = npcOwnerOf;
  if (typeof window.openSiegeSelect === 'function') {
    var oSel = window.openSiegeSelect;
    window.openSiegeSelect = function (faction, targetEl) {
      var r = oSel.apply(this, arguments);
      try {
        var el = targetEl || document.getElementById('interaction-content');
        var grid = el && el.querySelector('.siege-castle-grid');
        if (grid) {
          var box = document.createElement('div'); box.innerHTML = panel(); grid.parentNode.insertBefore(box.firstChild, grid);
          var h = held();
          grid.querySelectorAll('[data-castle]').forEach(function (b) {
            var c = b.getAttribute('data-castle');
            if (h.indexOf(c) >= 0) { b.disabled = true; b.removeAttribute('onclick'); b.classList.remove('is-open'); b.classList.add('is-locked'); var st = b.querySelector('.siege-castle-status'); if (st) st.textContent = '目前持有'; }
          });
          var note = el.querySelector('.border-t.border-slate-700'); if (note) note.textContent = '七座城都可以宣戰，最多持有 7 座；離線掛機期間每跨過一次午夜有 5% 機率失去一座（在線上不會）。持有越多城，攻城越難。3 座以上每小時有收成；持有 2 座以上會有血盟對你宣戰。';
        }
      } catch (e) {}
      return r;
    };
  }

  // 新城堡的魔物追蹤 NPC：用核心奧貝勒的追蹤畫面
  //   11-16：原本用 div.innerHTML 換名字 → 搜尋欄（afk-trackfind）的事件被洗掉，打字沒反應；
  //   改成只換文字節點，而且每次重畫（選地圖、選魔物）都換，名字不會跳回奧貝勒
  var trkNm = '';
  var renameText = function (div) {
    if (!trkNm || !div || !document.createTreeWalker) return;
    var w = document.createTreeWalker(div, NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) if (n.nodeValue.indexOf('奧貝勒') >= 0) n.nodeValue = n.nodeValue.replace(/奧貝勒/g, trkNm);
  };
  if (typeof window.renderObelNPC === 'function') {
    var oRO = window.renderObelNPC;
    window.renderObelNPC = function (div) { var r = oRO.apply(this, arguments); try { renameText(div); } catch (e) {} return r; };
  }
  if (typeof window.interactNPC === 'function') {
    var oNpcTrk = window.interactNPC;
    window.interactNPC = function (npcId) {
      trkNm = '';
      try { if (/^npc_track_/.test(String(npcId))) Object.keys(DB.towns).some(function (t) { return (DB.towns[t].npcs || []).some(function (x) { if (x.id === npcId) { trkNm = x.n; return true; } return false; }); }); } catch (e) {}
      var r = oNpcTrk.apply(this, arguments);
      try { if (/^npc_track_/.test(String(npcId)) && typeof renderObelNPC === 'function') { var div = document.getElementById('interaction-content'); if (div) renderObelNPC(div); } } catch (e) {}
      return r;
    };
  }
  // ── 統一天下的稱號：還沒全部投降＝「統一天下 肅清反賊中」，全部投降＝「統一天下」──
  var unifyTitle = function () { if (!unified()) return ''; return data().allWarDone ? '統一天下' : '統一天下 肅清反賊中'; };

  // ── 血盟等級上限 20（每級 +1 全屬性、+5 四屬性抗性，從 Lv.1 算起），血盟 Buff 乘上持有城堡數 ──
  var CLAN_MAX = 20;
  try {
    var EXTRA_COST = [1500000, 4500000, 7500000, 10500000, 13500000, 16500000, 19500000, 22500000, 25500000, 28500000];   // Lv10→11 要 150 萬，之後每級 +300 萬
    while (CLAN_LEVEL_COSTS.length < CLAN_MAX - 1) CLAN_LEVEL_COSTS.push(EXTRA_COST[CLAN_LEVEL_COSTS.length - 9] || 1000000);
    while (CLAN_BUFF_BY_LEVEL.length <= CLAN_MAX) CLAN_BUFF_BY_LEVEL.push(Object.assign({}, CLAN_BUFF_BY_LEVEL[10]));
  } catch (e) {}
  window.clanLevelInfo = function (xp) {
    xp = Math.max(0, Math.floor(Number(xp) || 0));
    var level = 1, spent = 0;
    for (var i = 0; i < CLAN_MAX - 1; i++) { if (xp - spent < CLAN_LEVEL_COSTS[i]) break; spent += CLAN_LEVEL_COSTS[i]; level++; }
    return { level: level, current: Math.max(0, xp - spent), next: level >= CLAN_MAX ? 0 : CLAN_LEVEL_COSTS[level - 1], total: xp };
  };
  var cache = { at: -1e9, lv: 1, k: 1 };
  var fresh = function () {   // 重算很頻繁：一秒內只讀一次存檔
    var now = Date.now(); if (now - cache.at < 1000) return cache;
    cache.at = now;
    try { var st = _clanReadState(); cache.lv = st ? window.clanLevelInfo(st.xp).level : 1; } catch (e) { cache.lv = 1; }
    try { cache.k = Math.max(1, held().length); } catch (e) { cache.k = 1; }
    return cache;
  };
  var BUFF_KEYS = ['hp', 'mp', 'extraDmg', 'extraHit', 'mr', 'magicDmg', 'hpR', 'mpR', 'ac'];
  var scaleBuff = function (b) {
    if (!b) return b;
    var c = fresh(), o = Object.assign({}, b), n = Math.max(1, c.lv);   // 從 Lv.1 起每級 +1 全屬性、+5 四屬性抗性
    BUFF_KEYS.forEach(function (key) { if (typeof o[key] === 'number') o[key] *= c.k; });
    o.allStat = n; o.res4 = n * 5; o.castleMult = c.k;
    return o;
  };
  if (typeof window.getClanBuffStats === 'function') {
    var oCB = window.getClanBuffStats;
    window.getClanBuffStats = function (p) { var b = oCB.apply(this, arguments); return b ? scaleBuff(b) : b; };
  }
  // 11-20 Ping：傭兵也吃隊長的血盟 Buff（隊長開著就有，不另外扣傭兵的貢獻；傭兵自己那個角色有開的話用自己的）
  //   load 後包在最外層（lzcache、trackinfo 也包了這支）；隊長的結果在一般重算時記下，傭兵重算時沒有自己的就借隊長的。
  //   隊長的 Buff 開／關、等級或城堡數變了 → 傭兵重算一次。
  var mercClan = function () {
    var o = window.getClanBuffStats; if (typeof o !== 'function' || o.__afkMercClan) return;
    var lead = null, leadKey = 'null', pend = false;
    var f = function (p) {
      var r = o.apply(this, arguments), ally = false;
      try { ally = typeof _recomputingAlly !== 'undefined' && !!_recomputingAlly; } catch (e) {}
      if (ally) return r || (lead ? Object.assign({}, lead) : r);
      try {
        if (typeof player !== 'undefined' && player && (!p || p === player)) {
          var k = r ? JSON.stringify(r) : 'null';
          lead = r ? Object.assign({}, r) : null;
          if (k !== leadKey) {
            leadKey = k;
            if (!pend && Array.isArray(player.allies) && player.allies.length) {
              pend = true;
              setTimeout(function () { pend = false; try { (player.allies || []).forEach(function (a) { if (a && typeof _allyLevelRecompute === 'function') _allyLevelRecompute(a); }); } catch (e) {} }, 0);
            }
          }
        }
      } catch (e) {}
      return r;
    };
    f.__afkMercClan = true; Object.keys(o).forEach(function (k) { if (!(k in f)) f[k] = o[k]; });
    window.getClanBuffStats = f;
  };
  window.addEventListener('load', function () { setTimeout(mercClan, 120); });
  // 全屬性要在「屬性換算戰鬥數值」之前加進去：掛在 __afkAttrBoost（核心夾上限前呼叫）
  var oBoost = window.__afkAttrBoost;
  window.__afkAttrBoost = function (p, d) {
    try {
      var b = (typeof window.getClanBuffStats === 'function') ? window.getClanBuffStats(p) : null;
      if (b && (b.allStat || b.res4)) {
        var s = b.allStat || 0; d.str += s; d.dex += s; d.con += s; d.int += s; d.wis += s; d.cha += s;
        var r = b.res4 || 0; d.resFire += r; d.resWater += r; d.resEarth += r; d.resWind += r;
      }
    } catch (e) {}
    if (typeof oBoost === 'function') return oBoost.apply(this, arguments);
  };
  if (typeof window._clanBuffText === 'function') {
    var oBT = window._clanBuffText;
    window._clanBuffText = function (buff) {
      if (!buff) return oBT.apply(this, arguments);
      var b = buff.castleMult ? buff : scaleBuff(buff), t = oBT.call(this, b);
      if (b.allStat) t += '、全屬性 +' + b.allStat + '、火水風地抗性 +' + b.res4;
      if (b.castleMult > 1) t += '<div class="text-xs text-amber-300 mt-1">🏰 持有 ' + b.castleMult + ' 座城堡：Buff 數值 ×' + b.castleMult + '</div>';
      return t;
    };
  }
  if (typeof window.renderClanTab === 'function') {
    var oCT = window.renderClanTab;
    window.renderClanTab = function () {
      var r = oCT.apply(this, arguments);
      try {
        var div = document.getElementById('tab-clan'); if (!div) return r;
        var st = _clanReadState(), li = st ? window.clanLevelInfo(st.xp) : null;
        if (li) div.querySelectorAll('.text-cyan-200.font-bold').forEach(function (el) {
          if (!/^血盟 Lv\./.test(el.textContent)) return;
          el.textContent = '血盟 Lv.' + li.level + '／' + CLAN_MAX;
          var x = el.nextElementSibling; if (x) x.textContent = '經驗 ' + (li.level >= CLAN_MAX ? st.xp.toLocaleString() + '（最高等級）' : li.current.toLocaleString() + ' / ' + li.next.toLocaleString());
        });
        var title = unifyTitle(), h = held();
        div.querySelectorAll('.text-sm.text-slate-400.mt-1').forEach(function (el) {
          if (el.textContent.indexOf('城堡：') < 0) return;
          // 這格很窄，只放 2～3 個字：1 座顯示城名、多座顯示「N城」、七座「統一」；完整城名與稱號放在滑鼠提示
          var names = h.map(function (c) { return SIEGE_CITY[c] ? SIEGE_CITY[c].name : c; });
          var short = !h.length ? '' : (title ? '統一' : (h.length === 1 ? names[0] : h.length + '城'));
          var tip = h.length ? ('血盟持有 ' + h.length + ' 座城堡' + (title ? '（' + title + '）' : '') + '：' + names.join('、')) : '';
          var txt = short ? '<span class="' + (title ? 'text-yellow-300 font-bold' : 'text-amber-200 font-bold') + '" style="white-space:nowrap" title="' + tip + '">' + short + '</span>' : '';
          if (txt) el.innerHTML = el.innerHTML.replace(/城堡：[\s\S]*$/, '城堡：' + txt);
        });
      } catch (e) {}
      return r;
    };
  }

  // ── 回城選城堡（玩家 2026-10-23）：持有多座時在血盟分頁選回城要回哪一座 ──
  var homeCity = function () {
    var h = held(), d = data(); if (!h.length) return null;
    if (d.home && h.indexOf(d.home) >= 0) return d.home;
    var main = null; try { main = castleOwnerCity(); } catch (e) {}
    return main && h.indexOf(main) >= 0 ? main : h[0];
  };
  var setHome = function (city) {
    var d = data(); if (held().indexOf(city) < 0) return false;
    d.home = city; save(d); titleCache.at = -1e9;
    sys('<span class="text-amber-200">地圖選單的自選城堡已設為' + (SIEGE_CITY[city] ? SIEGE_CITY[city].castleName : city) + '。</span>');
    return true;
  };
  // 徽章只放得下 2～3 字：王族「N城主」、其他「N城」，七座「統一」；完整城名放在滑鼠提示
  var badgeCache = { at: -1e9, n: 0 };   // 每個 tick 都會問：一秒內只讀一次
  window.__afkCastleBadge = function () {
    var p = P(); if (!p) return ''; var now = Date.now();
    if (now - badgeCache.at > 1000) { badgeCache.at = now; try { badgeCache.n = held().length; } catch (e) { badgeCache.n = 0; } }
    var n = badgeCache.n; if (!n) return '';
    if (n >= 7) return '統一';
    return n + '城' + (p.cls === 'royal' ? '主' : '');
  };
  var titleCache = { at: -1e9, t: '' };
  window.__afkCastleBadgeTitle = function () {
    var now = Date.now(); if (now - titleCache.at < 1000) return titleCache.t;
    titleCache.at = now; titleCache.t = badgeTitle(); return titleCache.t;
  };
  var badgeTitle = function () {
    var h = held(); if (!h.length) return '';
    var names = h.map(function (c) { return SIEGE_CITY[c] ? SIEGE_CITY[c].name : c; }).join('、'), hc = homeCity();
    return '血盟持有 ' + h.length + ' 座城堡' + (h.length >= 7 ? '（' + unifyTitle() + '）' : '') + '：' + names + '。自選城堡：' + (SIEGE_CITY[hc] ? SIEGE_CITY[hc].castleName : '') + '。全商店 8 折、開放城堡';
  };


  // ════ 2026-10-25：攻城難度、每日失城、PVP 保護 ════
  // 玩家 2026-10-26（二）：額外守軍改成「最多三波、每波 5 名」，不再每座城多 5 波
  // 玩家 2026-10-26（三）：「每波多五人」＝原本進下一關要打的人數再 +5。打完這 5 名後不強制叫出城門／守護塔，
  //   而是回到原本的規則（每次重生 10% 機率出現），所以原本平均 10 名的關卡變成 15 名
  //   持有 1 座以上：門口多一波（外門區先擊退 5 名，城門才現身）
  //   持有 3 座以上：進去多一波（進內城先擊退 5 名，守護塔才現身）
  //   持有 5 座以上：搶塔多一波（守護塔出現後再擊退 5 名護塔守軍，塔才打得下來）
  var WAVE_SIZE = 5, SIEGE_STEP = 0.10, LOSS_RATE = 0.05, OFFLINE_GAP = 5 * 60000;   // 失城：5%，只在離線期間跨過的午夜判定（玩家 2026-10-28）
  var siegeHeld = function () { try { return held().length; } catch (e) { return 0; } };
  var wavePlan = function (n) { n = n == null ? siegeHeld() : n; return { gate: n >= 1 ? WAVE_SIZE : 0, enter: n >= 3 ? WAVE_SIZE : 0, tower: n >= 5 ? WAVE_SIZE : 0 }; };
  var waveNeed = function () { var w = wavePlan(); return w.gate + w.enter + w.tower; };
  var curSiege = function () { var p = P(); return p && p.siege && p.siege.active ? p.siege : null; };
  var areaNow = function () { try { var s = curSiege(), c = s && SIEGE_CITY[s.city]; if (!c || !mapState) return null; return mapState.current === c.outer ? 'outer' : mapState.current === c.inner ? 'inner' : null; } catch (e) { return null; } };
  var outerNow = function () { return areaNow() === 'outer'; };
  var sieged = function () { try { return typeof isSiegeArea === 'function' && isSiegeArea(mapState.current); } catch (e) { return false; } };
  var isBuilding = function (m) { return !!(m && m.siegeEnemy && m.boss && (m.race === '建築' || m.noAttack)); };   // 城門／守護塔
  var towerUp = function () { try { return (mapState.mobs || []).some(function (m) { return m && !m._dead && isBuilding(m); }); } catch (e) { return false; } };
  var stageOf = function (s) {   // 目前要累積的那一波（null＝沒有待擊退的守軍）
    var a = areaNow(); if (!s || !s._afkWave) return null;
    var w = s._afkWave;
    if (a === 'outer' && !s.gateKilled && w.gateKills < w.gate) return 'gate';
    if (a === 'inner' && !towerUp() && w.enterKills < w.enter) return 'enter';
    if (a === 'inner' && towerUp() && w.towerKills < w.tower) return 'tower';
    return null;
  };
  var STAGE_N = { gate: '門口', enter: '內城入口', tower: '守護塔前' };
  if (typeof window.startSiege === 'function') {
    var oStart2 = window.startSiege;
    window.startSiege = function (faction, city) {
      var r = oStart2.apply(this, arguments);
      try { var s = curSiege(); if (s && !s._afkWave) { var w = wavePlan(); s._afkWave = { gate: w.gate, enter: w.enter, tower: w.tower, gateKills: 0, enterKills: 0, towerKills: 0 }; s._afkNeed = waveNeed(); s._afkKills = 0; s._afkMult = 1 + SIEGE_STEP * siegeHeld();
        var waves = (w.gate ? 1 : 0) + (w.enter ? 1 : 0) + (w.tower ? 1 : 0);
        if (waves) sys('<span class="text-red-300 font-bold">你的血盟已持有 ' + siegeHeld() + ' 座城，各方勢力聯手守城：多 ' + waves + ' 波守軍（每波 ' + WAVE_SIZE + ' 名：' + [w.gate ? '門口' : '', w.enter ? '進內城' : '', w.tower ? '搶塔' : ''].filter(Boolean).join('、') + '，打完才回到原本的城門／守護塔出現規則）；守軍傷害、命中 +' + Math.round(SIEGE_STEP * siegeHeld() * 100) + '%、受到的傷害 −' + Math.min(70, Math.round(SIEGE_STEP * siegeHeld() * 100)) + '%。</span>'); } } catch (e) {}
      return r;
    };
  }
  if (typeof window.spawnMob === 'function') {
    var oSpawnS = window.spawnMob;
    window.spawnMob = function (idx) {
      var s = curSiege(), st = stageOf(s), block = st === 'gate' || st === 'enter';   // 門口／內城入口那一波沒打完：城門、守護塔先不出現
      if (block) { try { mapState.suppressSiegeBoss = true; mapState.forceBoss = false; } catch (e) {} }
      var r = oSpawnS.apply(this, arguments);
      try {
        if (block === false && s && st == null && areaNow() === 'inner' && s._afkWave && s._afkWave.enterKills >= s._afkWave.enter && mapState.suppressSiegeBoss && !towerUp()) mapState.suppressSiegeBoss = false;
        var m = mapState.mobs[idx];
        if (s && m && m.siegeEnemy && !m._afkSiegeX && sieged()) {
          m._afkSiegeX = true;
          try { siegeDefenderScale(m); } catch (e) {}
          var k = s._afkMult || 1, red = Math.min(0.7, k - 1);
          if (k > 1) {
            if (Array.isArray(m.dmg)) m.dmg = [m.dmg[0], Math.max(1, Math.round(m.dmg[1] * k))];
            m.db = Math.round((Number(m.db) || 0) * k);
            m.hit = Math.round((Number(m.hit) || 0) * k) + (m.hit ? 0 : Math.round(10 * (k - 1)));
            m.hp = Math.round((m.hp || 1) / (1 - red)); m.curHp = Math.round((m.curHp || m.hp) / (1 - red));
          }
        }
      } catch (e) {}
      return r;
    };
  }
  // ── 攻城守軍改看你的面板（玩家 2026-10-31 14:11：手機實測外門、內城各 4 秒就打完）──
  //   原本守軍跟城門／守護塔只看你的等級（HP 約 10～15×等級、城門 300×等級、守護塔 500×等級），後期一碰就倒。
  //   改成跟敵對血盟一樣看「脫掉變身、拿掉卡冊後的面板」：
  //   ‧守軍：面板 ×2 再 ×SIEGE_PANEL.r（HP、一般攻擊、命中、AC、魔防）
  //   ‧城門 HP＝面板 HP ×SIEGE_PANEL.gate、守護塔＝×SIEGE_PANEL.tower（只會變硬，不會比原本少）
  //   持有城數的 +10%／座、多波守軍照舊疊在上面。
  var SIEGE_PANEL = { r: 1.5, gate: 600, tower: 800 };
  //   人數：HP 再乘「隊伍人數÷8」（你＋傭兵；一人 ×0.125、8 人 ×1、16 人 ×2；守軍、城門、守護塔都一樣），一個人打不會被卡死
  var partyF = function () { var p = P(); var n = 1 + ((p && p.allies) || []).filter(function (a) { return a && !a._downed; }).length; return Math.max(0.125, Math.min(2, n / 8)); };
  if (typeof window.applySiegeEnemyScaling === 'function') {
    var oSiegeScale = window.applySiegeEnemyScaling;
    window.applySiegeEnemyScaling = function (mob) {
      var r = oSiegeScale.apply(this, arguments);
      try {
        var p = P(), pn = panelOf(); if (!mob || !p || !pn || p.classicMode) return r;
        var sg = mob.siege || {};
        if (sg.fixed) {
          var k = mob.race === '建築' && /守護塔/.test(String(mob.n || '')) ? SIEGE_PANEL.tower : SIEGE_PANEL.gate;
          var hp = Math.round(pn.hp * k * partyF()); if (hp > (mob.hp || 0)) { mob.hp = hp; mob.curHp = hp; }
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('applySiegeEnemyScaling = window.applySiegeEnemyScaling'); } catch (e) {}
  }
  // 守軍（含扮成玩家的守軍）：生出來當下換成面板基準，之後才疊持有城數的 +10%／座（見上面的 spawnMob）
  var siegeDefenderScale = function (mob) {
    var p = P(), pn = panelOf(); if (!mob || !p || !pn || p.classicMode || isBuilding(mob) || mob.race === '建築') return;
    var rr = SIEGE_PANEL.r, e = Math.max(1, Math.round(pn.hit * 2 * rr));
    mob.hp = mob.curHp = Math.max(mob.hp || 1, Math.round(pn.hp * 2 * rr * partyF()));
    mob.dmg = [1, Math.max(1, Math.round(e * 0.4))]; mob.db = Math.max(Number(mob.db) || 0, Math.round(e * 0.8));
    mob.ac = Math.min(Number(mob.ac) || 0, Math.round(pn.ac * 2 * rr));
    mob.mr = Math.max(Number(mob.mr) || 0, Math.round(pn.mr * 2 * rr));
    mob.hit = Math.max(Number(mob.hit) || 0, Math.round(pn.acc * 2 * rr));
    mob._afkSiegePanel = true;
  };
  window.__afkSiegePanel = SIEGE_PANEL;

  // 搶塔那一波沒打完時，守護塔不是目標：自動改打護塔守軍（不然會一直打 1 HP 的塔）
  var shiftOffTower = function () {
    try {
      var cur = mapState.mobs[mapState.targetIdx];
      if (!cur || !isBuilding(cur) || stageOf(curSiege()) !== 'tower') return;
      var j = -1, born = Infinity;
      mapState.mobs.forEach(function (m, i) { if (m && !m._dead && m.curHp > 0 && !isBuilding(m) && (m._born || 0) < born) { born = m._born || 0; j = i; } });
      if (j >= 0) mapState.targetIdx = j;
    } catch (e) {}
  };
  if (typeof window.getTarget === 'function') {
    var oTgt = window.getTarget;
    window.getTarget = function () { shiftOffTower(); var t = oTgt.apply(this, arguments); if (t && isBuilding(t) && stageOf(curSiege()) === 'tower') { shiftOffTower(); t = oTgt.apply(this, arguments); } return t; };
  }
  if (typeof window.killMob === 'function') {
    var oKillS = window.killMob;
    window.killMob = function (idx) {
      var m = mapState.mobs[idx], s = curSiege(), st = stageOf(s);
      // 搶塔那一波還沒打完：守護塔撐著 1 HP 不倒
      if (st === 'tower' && m && !m._dead && isBuilding(m)) {
        var left = s._afkWave.tower - s._afkWave.towerKills;
        m.curHp = Math.max(1, Math.floor((m.hp || 1) * 0.05));
        shiftOffTower();
        if (!s._afkTowerMsgAt || (S().ticks || 0) - s._afkTowerMsgAt > 50) { s._afkTowerMsgAt = S().ticks || 0; sys('<span class="text-amber-300">護塔守軍拚死擋在塔前——再擊退 ' + left + ' 名才能攻下守護塔！</span>'); }
        return;
      }
      var cnt = !!(st && m && !m._dead && m.siegeEnemy && !isBuilding(m));
      var r = oKillS.apply(this, arguments);
      try {
        if (cnt && m._dead) {
          var w = s._afkWave, key = st + 'Kills'; w[key] = (w[key] || 0) + 1; s._afkKills = w.gateKills + w.enterKills + w.towerKills;
          if (w[key] >= w[st]) {
            sys('<span class="text-amber-300">擊退' + STAGE_N[st] + '的守軍。' + (st === 'gate' ? '城門隨時會出現。' : st === 'enter' ? '守護塔隨時會現身。' : '<b>守護塔失去了守護，現在可以攻下了！</b>') + '</span>');
            if (st !== 'tower') { try { mapState.suppressSiegeBoss = false; mapState.forceBoss = false; } catch (e) {} }   // 回到原本的出現機率
          }
        }
      } catch (e) {}
      return r;
    };
  }
  // 每天 00:00（UTC+8）隨機失去一座城
  var dayKey = function (t) { var d = new Date((t || Date.now()) + 8 * 3600000); return d.getUTCFullYear() + '-' + (d.getUTCMonth() + 1) + '-' + d.getUTCDate(); };
  var dayNum = function (t) { return Math.floor(((t || Date.now()) + 8 * 3600000) / 86400000); };
  var loseCastle = function (city) {
    var p = P(), d = data(), was = d.castles.length;
    if (d.npcOwners) delete d.npcOwners[city];   // 失去的城：之後重新指定攻下它的 NPC 血盟
    d.castles = d.castles.filter(function (c) { return c !== city; });
    var main = null; try { main = clanGetCastleCity(p); } catch (e) {}
    if (main === city) {
      var next = d.castles.length ? d.castles[d.castles.length - 1] : null;
      try { _clanWithLock(function (st) { var info = st.modes[modeKey()]; if (!info) return { commit: false }; info.castle = next; return {}; }); } catch (e) {}
      try { rememberCastleOwnerCity(next); } catch (e) {}
    }
    if (was >= 7 && d.everUnified && !d.allWarDone) { d.allWarDone = true; sys('<span class="text-slate-300">天下不再歸一，肅清反賊的一萬人之戰隨之落幕——這段歷史不會再重演。</span>'); }
    save(d);
    try { if (typeof window.castleGuardsOnCastleLost === 'function') window.castleGuardsOnCastleLost(city); } catch (e) {}
    sys('<span class="text-red-400 font-bold">🏴 夜半時分，' + (SIEGE_CITY[city] ? SIEGE_CITY[city].name : city) + '的城門被敵軍攻破——你的血盟失去了這座城。</span>');
  };
  var dailyLoss = function () {
    var p = P(); if (!p || !(typeof clanGetModeInfo === 'function' && clanGetModeInfo(p))) return;
    var d = data(), today = dayNum(), now = Date.now(), seen = Number(d.seenAt) || 0;
    // 玩家 2026-10-28：只有離線掛機（關掉網頁、或畫面停住超過 5 分鐘）期間跨過的午夜才判定；自己在線上跨過午夜不會失城
    var offline = seen > 0 && now - seen > OFFLINE_GAP;
    if (offline || !seen || now - seen > 60000) { d.seenAt = now; save(d); }
    if (!d.lossDay) { d.lossDay = today; save(d); return; }
    var days = today - Number(d.lossDay); if (!(days > 0)) return;
    var offDays = offline ? Math.max(0, Math.min(days, today - dayNum(seen))) : 0;
    d.lossDay = today; save(d);
    if (!offDays) return;
    if (curSiege()) { /* 攻城中先不動，下次檢查再結算 */ d.lossDay = today - days; d.seenAt = seen; save(d); return; }
    days = offDays;
    if (typeof window.__afkSiege2On === 'function' && window.__afkSiege2On()) days = 0;   // 每週守城戰（afk-siege2）開著：不再判定離線跨午夜 5% 失城
    for (var i = 0; i < days; i++) { var h = held(); if (!h.length) break; if (Math.random() >= LOSS_RATE) continue; loseCastle(h[Math.floor(Math.random() * h.length)]); }   // 玩家 2026-10-28：離線期間跨過的每個午夜 5% 機率
    try { syncWar(true); badgeCache.at = -1e9; titleCache.at = -1e9; updateUI(); } catch (e) {}
    // 存檔延到瀏覽器有空時（手機上整份存檔壓縮要 1 秒，不要卡在戰鬥 tick 裡）；換了角色／存檔位就不存
    var slot0 = currentSlot, p0 = player;
    var later = function () { try { if (currentSlot === slot0 && player === p0 && player && player.cls) saveGame(); } catch (e) {} };
    try { if (typeof requestIdleCallback === 'function') requestIdleCallback(later, { timeout: 5000 }); else setTimeout(later, 0); } catch (e) { later(); }
  };
  // 主城修復（玩家 2026-11-02 21:02：反王肯恩「篡位者的懸賞」一次都沒遇過）：
  //   七城清單裡有城、血盟卻沒記主城時，遊戲把你當成「沒有城」——商店 8 折、城主的世界事件、攻城獲勝的城鎮都不算。
  //   這時把回城選的那座（沒選就清單第一座）補回成血盟的主城。
  var repairMain = function () {
    var p = P(); if (!p || p.classicMode || typeof clanGetModeInfo !== 'function') return false;
    var info = clanGetModeInfo(p); if (!info || info.castle) return false;
    var d = data(); if (!d.castles || !d.castles.length) return false;
    var c = d.home && d.castles.indexOf(d.home) >= 0 ? d.home : d.castles[0];
    var r = null; try { r = window.clanSetCastle(c); } catch (e) {}
    if (r && r.ok) { try { rememberCastleOwnerCity(c); } catch (e) {} try { castleOwnerCity(true); } catch (e) {} titleCache.at = -1e9; badgeCache.at = -1e9; return true; }
    return false;
  };
  var oTick2 = window.tick;
  window.tick = function () {
    var t0 = S().ticks;
    try { return oTick2.apply(this, arguments); }
    finally { var t = S().ticks; if (t !== t0 && t % 100 === 50) { try { dailyLoss(); } catch (e) {} try { repairMain(); } catch (e) {} } }
  };
  // PVP 死亡噴裝：統一中或曾經統一 → 昇華支配 +5 遺物（含至高的支配）不會噴
  var asc5 = function (it) { try { var m = /~a(\d)/.exec(String(it && it.id || '')); return !!(m && +m[1] >= 5); } catch (e) { return false; } };
  if (typeof window.pvpChaoticDeathItemLoss === 'function') {
    var oLoss = window.pvpChaoticDeathItemLoss;
    window.pvpChaoticDeathItemLoss = function () {
      var p = P(), guard = []; 
      try {
        if (p && (unified() || data().everUnified)) {
          Object.keys(p.eq || {}).forEach(function (k) { var it = p.eq[k]; if (it && asc5(it) && !it.lock) { it.lock = true; guard.push(it); } });
          (p.inv || []).forEach(function (it) { if (it && asc5(it) && !it.lock) { it.lock = true; guard.push(it); } });
        }
        return oLoss.apply(this, arguments);
      } finally { guard.forEach(function (it) { delete it.lock; }); }
    };
  }
  window.__afkSiegeRules = { waveNeed: waveNeed, wavePlan: wavePlan, stageOf: stageOf, dailyLoss: dailyLoss, loseCastle: loseCastle, dayNum: dayNum, asc5: asc5 };

  // ── 領地村莊 8 折（玩家 2026-10-28）：在你持有的城堡領地內的村莊（含城堡本身），買藥水、卷軸、食物再打 8 折（與攻城勝利的全店 8 折相乘）──
  var TERR = { kent: ['kent', 'silverknight', 'gludin', 'talkingisland'], windwood: ['windwood', 'fairyforest'], heine: ['heine'], giran: ['giran'],
    orc_fortress: ['burningwillow'], dwarf_castle: ['witon'], aden: ['aden', 'oren'] };
  var TERR_RATE = 0.8;
  var terrCity = function (town) {
    var reg = null; try { reg = typeof mapRegionOf === 'function' ? mapRegionOf(town || (mapState && mapState.current)) : null; } catch (e) {}
    if (!reg) return null; var h = held();
    for (var c in TERR) if (h.indexOf(c) >= 0 && TERR[c].indexOf(reg) >= 0) return c;
    return null;
  };
  var discountable = function (d) {
    if (!d) return false; var n = String(d.n || '');
    if (d.type === 'pot' || d.type === 'scroll' || /卷軸|捲軸/.test(n)) return true;
    return d.ttmiBuffFamily === 'food' || /料理|餅乾|麵包|蛋糕|湯|肉|魚|水果|果汁/.test(n) && d.type !== 'wpn' && d.type !== 'arm' && d.type !== 'acc';
  };
  var priceCtx = null;
  if (typeof window.shopPrice === 'function') {
    var oSP = window.shopPrice;
    window.shopPrice = function (base) {
      var v = oSP.apply(this, arguments);
      try { if (priceCtx && discountable(priceCtx) && terrCity()) v = Math.floor(v * TERR_RATE); } catch (e) {}
      return v;
    };
  }
  if (typeof window.buyItem === 'function') {
    var oBuyT = window.buyItem;
    window.buyItem = function (id) { var sv = priceCtx; priceCtx = DB.items[id] || null; try { return oBuyT.apply(this, arguments); } finally { priceCtx = sv; } };
  }
  if (typeof window.renderShopItems === 'function' && typeof window.getIconUrl === 'function') {
    var oRSI = window.renderShopItems, oIcon = window.getIconUrl, rendering = false;
    window.getIconUrl = function (d) { if (rendering) priceCtx = d || null; return oIcon.apply(this, arguments); };   // 商店清單逐項：先取圖示、再算價格 → 借這一步知道正在算哪件
    window.renderShopItems = function () {
      rendering = true; var sv = priceCtx;
      try { var r = oRSI.apply(this, arguments); } finally { rendering = false; priceCtx = sv; }
      try {
        var c = terrCity(), list = document.getElementById('shop-items-list');
        if (c && list && !list.querySelector('.afk-terr-note')) { var n = document.createElement('div'); n.className = 'afk-terr-note text-amber-300 text-sm mb-2'; n.textContent = '🏰 這裡是你持有的' + (SIEGE_CITY[c] ? SIEGE_CITY[c].name : c) + '領地：藥水、卷軸、食物再打 8 折（已算進價格）。'; list.insertBefore(n, list.firstChild); }
      } catch (e) {}
      return r;
    };
  }
  window.__afkCastleWar = { repairMain: repairMain, forced: forced, forcedTick: forcedTick, forcedScale: forcedScale, homeCity: homeCity, setHome: setHome, unifyTitle: unifyTitle, held: held, data: data, save: save, syncWar: syncWar, tierOf: tierOf, groupSize: groupSize, payIncome: payIncome, shadowScale: shadowScale, NEW: NEW, need: need, unified: unified,
    _setCall: function (c) { call = c; }, fillCall: fillCall };
  console.log('[AFK-castlewar] 已啟用：七城攻城、城堡收成、宣戰與統一天下');
})();

}catch(e){try{console.error("[pack] afk-castlewar.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-castle-guards.js */
/* ==========================================================================
 * afk-castle-guards.js — 七城護衛與亞丁「聖十字近衛」（玩家 2026-10-24 指定）
 *
 * 2026-10-26 改：持有的每座城各自一種部隊、可以混著上場（最多 5 種），全部合計上限＝盟主魅力 ÷ 15（最多 4 名）；
 *   七城統一後可改帶聖十字近衛（上限 3 名）或 1 名聖十字禁衛軍——只有禁衛軍有聖十字之盾；帶近衛／禁衛軍時不帶其他城堡護衛。
 * 1. 持有幾座城就能招幾座城的部隊：原本只認「主城」（最近打下的那座），現在改認血盟持有的全部城堡
 *    （afk-castlewar 的 held 清單）。任一座城的護衛隊長都能切換到其他持有城的部隊來招募。
 * 2. 四座新城各有自己的部隊（借用現有八方向圖）：
 *      奇岩城＝黃金之鷹（黃金龍圖）｜妖魔堡＝妖魔傭兵（妖魔巡守圖）｜侏儒城＝鐵斧護衛（巨大牛人圖）｜亞丁城＝亞丁白虎衛（真‧虎男圖）
 * 3. 統一七城後，亞丁城可招「聖十字近衛」：能力＝七支部隊相加（HP、DPS、AC、魔防、減傷相加，命中取最高），
 *    另有 5% 迴避、5% 魔法抗性；不受盟主魅力限制，最多 8 名。
 *    2026-10-26 玩家指定：聖十字近衛一名＝七座城各一名守衛的數值合併成一隻；
 *    「聖十字禁衛軍」＝這樣的一隻再 ×3（湊滿 3 名近衛融合）：HP、傷害、減傷、抗性、AC、魔防、迴避 ×3，
 *    上限：魔防 1000、AC −200（禁衛軍是給新手減傷、增加團隊傷害用的，AC 鎖在 −200）、迴避 80%、抗性 90%。
 *    融合體專屬「聖十字之盾」：你（玩家）受到的傷害優先由融合體承擔，融合體承受的量 ×2（本來 50 → 融合體扣 100）；
 *    融合體倒下時多出來的部分才由你承受；倒下 30 秒後自動歸隊。
 * 4. 城池會一直留在手上，所以「宣戰其他城堡」不再遣散護衛；只有失去該部隊所屬的城才會失效。
 * 只覆寫 js/31 的全域函式，不動核心檔。
 * ========================================================================== */
(function () {
  'use strict';
  if (typeof CASTLE_GUARD_BOOK === 'undefined' || typeof window.castleGuardSync !== 'function' || typeof window.guardDerive !== 'function') { console.warn('[AFK-castle-guards] 找不到城堡護衛系統，略過'); return; }

  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var CW = function () { return window.__afkCastleWar || null; };
  var held = function () {
    try { var c = CW(); if (c && c.held) return c.held(); } catch (e) {}
    var m = null; try { m = clanGetCastleCity(P()); } catch (e) {}
    return m ? [m] : [];
  };
  var unified = function () { return held().length >= 7; };
  var ELITE_MAX = 8, FUSE_N = 3;   // 玩家 2026-10-26：七城合併的一隻 ×3＝聖十字禁衛軍
  var CAP = { mr: 1000, ac: -200, acFused: -200, eva: 0.80, res: 0.90 };
  var BASE_KEYS = ['kent', 'windwood', 'heine', 'giran', 'orc_fortress', 'dwarf_castle', 'aden'];

  // ── 部隊規格 ──
  var orig = { kent: 1, windwood: 1, heine: 1 };
  CASTLE_GUARD_BOOK.kent.gfx = '藍色鯊魚'; CASTLE_GUARD_BOOK.windwood.gfx = '暴風之刃'; CASTLE_GUARD_BOOK.heine.gfx = '毒蛇之牙';
  CASTLE_GUARD_BOOK.kent.captain = '肯特守衛隊長'; CASTLE_GUARD_BOOK.windwood.captain = '風木傭兵隊長'; CASTLE_GUARD_BOOK.heine.captain = '海音神官隊長'; CASTLE_GUARD_BOOK.heine.d = '海音神官隊長麾下的毒蛇之牙部隊：攻守均衡（魔法防禦與迴避兼具），神官出身，戰鬥中每 5 秒替 HP 最低的隊友施放治癒（最大 HP 8%）。';
  Object.assign(CASTLE_GUARD_BOOK, {
    giran: { form: '黃金之鷹', gfx: '黃金龍', city: 'giran', label: '奇岩', captain: '奇岩騎士團長',
      hpPerLv: 11, dpsRatio: 0.65, aspdSec: 0.6, hitBonus: 36, acBase: -12, acLvDiv: 4, mrBase: 20, mrLvDiv: 3, aggroWeight: 3, threat: 2,
      d: '奇岩騎士團長麾下的黃金之鷹：振翼掠過戰場的游擊手，出手精準、命中最高。' },
    orc_fortress: { form: '妖魔傭兵', gfx: '妖魔巡守', city: 'orc_fortress', label: '妖魔堡', captain: '妖魔堡督軍',
      hpPerLv: 18, dpsRatio: 0.45, aspdSec: 1.1, hitBonus: 28, acBase: -8, acLvDiv: 4, mrBase: 10, mrLvDiv: 5, aggroWeight: 6, threat: 6,
      d: '妖魔堡督軍以金幣買來的妖魔傭兵：皮糙肉厚、最會吸引仇恨的肉盾。' },
    dwarf_castle: { form: '鐵斧護衛', gfx: '巨大牛人', city: 'dwarf_castle', label: '侏儒城', captain: '侏儒城鐵衛長',
      hpPerLv: 15, dpsRatio: 0.55, aspdSec: 0.9, hitBonus: 30, acBase: -18, acLvDiv: 3, mrBase: 12, mrLvDiv: 4, aggroWeight: 5, threat: 4,
      d: '侏儒城鐵衛長親手鍛造重甲的鐵斧護衛：AC 最硬的重裝前排。' },
    aden: { form: '亞丁白虎衛', gfx: '真‧虎男', city: 'aden', label: '亞丁', captain: '亞丁禁衛長',
      hpPerLv: 14, dpsRatio: 0.65, aspdSec: 0.8, hitBonus: 34, acBase: -14, acLvDiv: 4, mrBase: 25, mrLvDiv: 3, aggroWeight: 4, threat: 3,
      d: '亞丁禁衛長豢養的白虎衛：王都的精銳，攻守與魔防都屬上乘。' },
    aden_elite: { form: '聖十字近衛', gfx: '毒蛇之牙', city: 'aden_elite', home: 'aden', label: '亞丁', captain: '亞丁禁衛長', elite: true,
      hpPerLv: 0, dpsRatio: 0, aspdSec: 0.5, hitBonus: 0, acBase: 0, acLvDiv: 4, mrBase: 0, mrLvDiv: 4, aggroWeight: 6, threat: 6,
      d: '七城旗幟同時升起之日，亞丁王座下的聖十字近衛才肯向一位君主屈膝。七支部隊的武藝集於一身。' },
    aden_fused: { form: '聖十字禁衛軍', gfx: '毒蛇之牙', city: 'aden_elite', home: 'aden', label: '亞丁', captain: '亞丁禁衛長', elite: true, fused: true,
      hpPerLv: 0, dpsRatio: 0, aspdSec: 0.5, hitBonus: 0, acBase: 0, acLvDiv: 4, mrBase: 0, mrLvDiv: 4, aggroWeight: 10, threat: 10,
      d: '三名近衛以聖十字之誓合為一體——七城的武藝再疊三重，成為聖十字禁衛軍；它會擋在君主身前，替你承受一切傷害（承受的量加倍），每 5 秒以聖十字之光讓全隊恢復最大 HP 5%。' }
  });
  BASE_KEYS.forEach(function (k) { CASTLE_GUARD_BOOK.aden_elite.hpPerLv += CASTLE_GUARD_BOOK[k].hpPerLv; });
  CASTLE_GUARD_BOOK.aden_fused.hpPerLv = CASTLE_GUARD_BOOK.aden_elite.hpPerLv * FUSE_N;

  var specOfRoster = function (r) {
    if (!r) return null;
    if (r.city === 'aden_elite') return r.fused ? CASTLE_GUARD_BOOK.aden_fused : CASTLE_GUARD_BOOK.aden_elite;
    return CASTLE_GUARD_BOOK[r.city] || null;
  };
  var homeOf = function (spec) { return spec.home || spec.city; };

  // ── 數值：近衛＝七支部隊各一名合併；禁衛軍再 ×3（碰上限為止）──
  var oDerive = window.guardDerive;
  var eliteDerive = function (lv, fused) {
    var dps = 0, ac = 0, mr = 0, dr = 0, hit = 0;
    BASE_KEYS.forEach(function (k) {
      var sp = CASTLE_GUARD_BOOK[k], d = oDerive({ form: sp.form, lv: lv });
      dps += (d.flat + (d.dice + 1) / 2) / sp.aspdSec;
      ac += d.ac; mr += d.mr; dr += d.dr; hit = Math.max(hit, d.hit);
    });
    var m = fused ? FUSE_N : 1, perHit = dps * 0.5 * m;
    var flat = Math.max(0, Math.round(perHit * 0.55)), dice = Math.max(1, Math.round((perHit - flat) * 2));
    return {
      flat: flat, dice: dice, aspd: 5, hit: hit,
      ac: Math.max(fused ? CAP.acFused : CAP.ac, ac * m), dr: dr * m, mr: Math.min(CAP.mr, mr * m),
      eva: Math.min(CAP.eva, 0.05 * m), res: Math.min(CAP.res, 0.05 * m),
      aggroWeight: fused ? 10 : 6
    };
  };
  window.guardDerive = function (g) {
    var sp = g && _guardSpecForForm(g.form);
    if (sp && sp.elite) return eliteDerive(Math.max(1, g.lv || 1), !!sp.fused);
    return oDerive.apply(this, arguments);
  };
  var hpOf = function (spec, lv) { var m = 1; try { if (typeof window.__afkGuardHpMult === 'function') m = window.__afkGuardHpMult() || 1; } catch (e) {} return Math.round(spec.hpPerLv * Math.max(1, lv) * m); };   // __afkGuardHpMult：佐姆格守衛強化「堅韌體魄」（afk-guardup）

  // 沒有血盟（或讀不到盟主）時，你自己就是城主：攜帶上限改看你自己的魅力（玩家 2026-10-24：沒血盟招不到、看不到護衛）
  var oCap = window.castleGuardCapacity, oCha = window.castleGuardLeaderCha;
  // 2026-11-01（謀叛者的低語實測）：盟主魅力每次都要找盟主＝把 16 個存檔位全部解壓掃一遍（核心只快取 3 秒），
  //   護衛每拍都會問上限 → 4 分鐘掃 134 次。盟主魅力不太會變，記 30 秒（換角色、換模式就重問）。
  var chaCache = null;
  window.castleGuardLeaderCha = function () {
    var p0 = P(), key = p0 ? (currentSlot + ':' + (typeof clanModeKey === 'function' ? clanModeKey(p0) : '')) : '', now = Date.now();
    if (chaCache && chaCache.key === key && now - chaCache.t < 30000) return chaCache.v;
    var v0 = chaLive.apply(this, arguments); chaCache = { key: key, t: now, v: v0 }; return v0;
  };
  var chaLive = function () {
    var v = 0; try { v = typeof oCha === 'function' ? oCha.apply(this, arguments) : 0; } catch (e) { v = 0; }
    if (v > 0) return v;
    var p = P(); if (!p) return 0;
    return Math.max(0, Math.floor((p.d && Number(p.d.cha)) || Number(p.cha) || 0));
  };
  window.castleGuardCapacity = function () {
    return Math.max(0, Math.min(CASTLE_GUARD_MAX, Math.floor(castleGuardLeaderCha() / 15)));
  };

  // ── 名冊（2026-10-26 改）：每座持有的城各自一種部隊，可以混著上場（最多 5 種）；總數上限＝盟主魅力 ÷ 15（最多 4 名）
  //   七城統一後可改帶聖十字近衛（上限 3 名）或聖十字禁衛軍（只有 1 名；只有禁衛軍有聖十字之盾）——帶近衛／禁衛軍時不帶其他城堡護衛
  var MAX_TYPES = 5;
  var hiddenCap = function (p) { try { var Ti = window.__afkTitles; return Ti && Ti.guardCount ? Math.max(0, Math.min(FUSE_N, Ti.guardCount(p || P()) || 0)) : 0; } catch (e) { return 0; } };
  var squadsOf = function (info) {   // [{key, count, at}]，依招募先後
    var out = [], q = info && info.squads || {};
    Object.keys(q).forEach(function (k) { var x = q[k]; if (x && CASTLE_GUARD_BOOK[k] && !CASTLE_GUARD_BOOK[k].elite && (x.count || 0) > 0) out.push({ key: k, count: x.count, at: x.at || 0 }); });
    return out.sort(function (a, b) { return a.at - b.at; });
  };
  var activeSquads = function () {
    var p = P(); if (!p) return [];
    var info = rosterInfo(p), h = held(), cap = castleGuardCapacity(), out = [];
    var e = info && info.elite;
    if (e && unified() && ((e.count || 0) > 0 || e.fused)) out.push(e.fused ? { spec: CASTLE_GUARD_BOOK.aden_fused, key: 'aden_fused', count: 1 } : { spec: CASTLE_GUARD_BOOK.aden_elite, key: 'aden_elite', count: Math.max(1, Math.min(FUSE_N, e.count || 0)) });
    else {
      var left = cap;
      squadsOf(info).forEach(function (x) { if (out.length < MAX_TYPES && left > 0 && h.indexOf(x.key) >= 0) { var c = Math.min(left, x.count); left -= c; out.push({ spec: CASTLE_GUARD_BOOK[x.key], key: x.key, count: c }); } });
    }
    // 隱藏規則：稱號多給的近衛（另外一組，跟城堡護衛／七城近衛一起上場；同一種部隊合併計數）
    var hc = hiddenCap(p), hd = info && info.hidden;
    if (hc > 0 && hd && ((hd.count || 0) > 0 || hd.fused)) {
      var add = hd.fused && hc >= FUSE_N ? { spec: CASTLE_GUARD_BOOK.aden_fused, key: 'aden_fused', count: 1 } : { spec: CASTLE_GUARD_BOOK.aden_elite, key: 'aden_elite', count: Math.max(1, Math.min(hc, hd.fused ? FUSE_N : (hd.count || 0))) };
      var same = out.find(function (x) { return x.key === add.key; });
      if (same) same.count += add.count; else out.push(add);
    }
    return out.filter(function (x) { return x.count > 0; });
  };
  window.castleGuardRosterActive = function () {
    var a = activeSquads(); if (!a.length) return null;
    return { city: a[0].spec.city, count: a.reduce(function (n, x) { return n + x.count; }, 0), multi: a.map(function (x) { return x.key + ':' + x.count; }).join(',') };
  };
  var followOf = function () { return activeSquads().reduce(function (n, x) { return n + x.count; }, 0); };
  window.castleGuardFollowCount = function () { return followOf(); };

  window.castleGuardSync = function (force) {
    var p = P(); if (!p) return;
    var want = activeSquads(), lvNow = Math.max(1, p.lv || 1), old = p.guardsV2 || [], next = [], changed = false;
    want.forEach(function (x) {
      var sp = x.spec, mine = old.filter(function (g) { return g && g.form === sp.form; });
      for (var i = 0; i < x.count; i++) {
        var g = mine[i];
        if (!g) { var mhp = hpOf(sp, lvNow); g = { uid: (sp.fused ? 'adenfu_' : (sp.elite ? 'adenel_' : '')) + uid(), form: sp.form, formGfx: sp.gfx, city: sp.city, lv: lvNow, hp: mhp, mhp: mhp, _atkCd: 5 + next.length * 3 }; changed = true; }
        g.lv = lvNow; g.formGfx = sp.gfx;
        var mx = hpOf(sp, g.lv); if (g.mhp !== mx) { var ratio = g.mhp ? g.hp / g.mhp : 1; g.mhp = mx; if (!g._downed) g.hp = Math.max(1, Math.round(mx * ratio)); }
        next.push(g);
      }
    });
    if (next.length !== old.length || next.some(function (g, i) { return g !== old[i]; })) changed = true;
    p.guardsV2 = next;
    if (changed && force) renderGuardPanel(true);
  };

  // 核心在「血盟城堡歸屬」重算時，只要名冊城市 ≠ 血盟那一座城就清空護衛（舊版一個血盟只有一座城）。
  //   七城攻城後持有多座城、或沒有血盟時，這會讓剛招來的護衛立刻消失（玩家 2026-10-24：對話顯示招募了，實際沒出現）。
  //   改成：名冊仍有效（castleGuardRosterActive 已檢查持有城池）就保留。
  if (typeof window._castleOwnerApply === 'function') {
    var oOwner = window._castleOwnerApply;
    window._castleOwnerApply = function (city) {
      var p = P(), keep = p && p.guardsV2 && p.guardsV2.length && castleGuardRosterActive() ? p.guardsV2 : null;
      var r = oOwner.apply(this, arguments);
      if (keep && p && (!p.guardsV2 || !p.guardsV2.length)) p.guardsV2 = keep;
      return r;
    };
  }

  // ── 融合體專屬：聖十字之盾（玩家 2026-10-24）──
  //   你受到的傷害優先由融合體承擔，融合體承受 ×2；融合體倒下時，剩下沒擋住的部分才由你承受。
  var shaken = function (g) { try { return !!(typeof window.__afkGuardShaken === 'function' && window.__afkGuardShaken(g)); } catch (e) { return false; } };   // 隱藏規則「撼動」（afk-hidden）
  var coverGuard = function () {
    var p = P(); if (!p || p.dead) return null;
    var list = p.guardsV2 || [];
    for (var i = 0; i < list.length; i++) { var g = list[i]; if (g && !g._downed && (g.hp || 0) > 0 && g.form === CASTLE_GUARD_BOOK.aden_fused.form && !shaken(g)) return g; }
    return null;
  };
  // 玩家 2026-10-25：一開始只包了怪物普攻／魔法／反彈，百分比傷害、持續傷害、夢域代價都還是扣在玩家身上。
  //   改成以「每個遊戲 tick」為單位：tick 前後玩家 HP 的淨損失全部改由融合體承擔（×2），
  //   在所有外掛都載入之後才包在最外層，確保任何來源的傷害都算進去。
  var coverDepth = 0, coverPend = false, oKillCover = null, DRAIN_THROUGH = 0.5;
  var coverSettle = function (h0) {
    var p = P(), g = coverGuard(); if (!p || !g) return;
    var lost = Math.min(h0, p.mhp || h0) - (p.hp || 0); if (!(lost > 0)) return;   // 2026-10-29：最大 HP 下降造成的「夾回上限」不算受傷（不讓禁衛軍白白代扣）
    // 2026-10-31 12:53：夢域鏡「副本侵蝕」只擋一半——這一拍侵蝕扣你的量有 50% 直接扣在你身上，其餘才由融合體承擔
    var dr = Number(window.__afkDrainHit) || 0, through = 0; window.__afkDrainHit = 0;
    if (dr > 0) { var dt = (typeof window.__afkCrossThrough === 'function' && window.__afkCrossThrough()); through = Math.min(lost, Math.ceil(dr * (dt != null && dt !== false ? dt : DRAIN_THROUGH))); lost -= through; }
    if (!(lost > 0)) { p.hp = h0 - through; return; }
    var take = lost * 2, left = 0;
    try { if (typeof window.__afkGuardCoverMult === 'function') take = Math.max(1, Math.round(take * window.__afkGuardCoverMult(g))); } catch (e) {}   // 佐姆格守衛強化：鐵壁＋魔法護符
    if (take >= g.hp) {
      var undy = false; try { undy = typeof window.__afkGuardUndying === 'function' && window.__afkGuardUndying(g); } catch (e) {}
      if (undy) g.hp = 1;   // 不屈意志：留 1 HP，這一下多出來的不轉給你
      else { left = Math.ceil((take - g.hp) / 2); g.hp = 0; try { _guardDown(g); } catch (e) { g._downed = true; g._reviveAt = Date.now() + 30000; } }
    }
    else g.hp -= take;
    p.hp = h0 - left - through;
    try { renderGuardPanel(); } catch (e) {}
  };
  var coverRun = function (o, self, args) {
    var p = P();
    if (coverDepth > 0 || !p || p.dead || !coverGuard()) return o.apply(self, args);
    var h0 = p.hp || 0, r; coverDepth++; coverPend = false; window.__afkDrainHit = 0;
    try { r = o.apply(self, args); }
    finally {
      coverDepth--;
      try { coverSettle(h0); } catch (e) {}
      if (coverPend) { coverPend = false; if ((p.hp || 0) <= 0 && !p.dead && oKillCover) oKillCover(); }
    }
    return r;
  };
  var installCover = function () {
    if (window.__afkGuardCoverOn) return; window.__afkGuardCoverOn = true;
    ['tick', 'useItem'].forEach(function (name) {
      var o = window[name]; if (typeof o !== 'function') return;
      window[name] = function () { return coverRun(o, this, arguments); };
    });
    oKillCover = window.killPlayer;
    if (typeof oKillCover === 'function') window.killPlayer = function () {
      if (coverDepth > 0 && coverGuard()) { coverPend = true; return; }
      return oKillCover.apply(this, arguments);
    };
    // ── 禁衛軍代死（玩家 2026-10-30 20:43）：你受到致命傷害時，一名亞丁禁衛軍（聖十字近衛／禁衛軍）代替你倒下一次；
    //    禁衛軍都已倒下就沒有效果。你的 HP 回到這一拍開始時的量（至少 1）。聖十字之盾還在擋時先讓它擋。
    var lastHp = 0, oTickHp = window.tick;
    if (typeof oTickHp === 'function') window.tick = function () { var p = P(); if (p && !p.dead) lastHp = p.hp || 0; return oTickHp.apply(this, arguments); };
    var oKillSac = window.killPlayer;
    if (typeof oKillSac === 'function') window.killPlayer = function () {
      try {
        var p = P();
        if (p && !p.dead && (p.hp || 0) <= 0 && !(coverDepth > 0 && coverGuard()) && !window.__afkForceDeath) {   // __afkForceDeath：劇情必死（暗夢星迴 15 分鐘自爆）不代死
          var g = (p.guardsV2 || []).filter(function (x) { return x && x.city === 'aden_elite' && !x._downed && (x.hp || 0) > 0 && !shaken(x); }).sort(function (a, b) { return (b.hp || 0) - (a.hp || 0); })[0];
          if (g) {
            g.hp = 0; g._guSac = true; try { _guardDown(g); } catch (e) { g._downed = true; g._reviveAt = Date.now() + 30000; } g._guSac = false;
            p.hp = Math.max(1, Math.min(p.mhp || 1, lastHp > 0 ? lastHp : Math.floor((p.mhp || 1) * 0.3)));
            try { logCombat('<span class="font-bold" style="color:#fcd34d">【禁衛軍代死】</span>' + g.form + ' 撲上來替你擋下了致命一擊，倒了下去。', 'magic', 'summon'); } catch (e) {}
            try { renderGuardPanel(true); updateUI(); } catch (e) {}
            return;
          }
        }
      } catch (e) {}
      return oKillSac.apply(this, arguments);
    };
  };
  if (document.readyState === 'complete') setTimeout(installCover, 0); else window.addEventListener('load', function () { setTimeout(installCover, 0); });

  // 宣戰其他城堡不再遣散（城池會留著）
  window.castleGuardsOnSiegeDeclared = function () {};

  // ── 迴避／抗性（只有近衛有）──
  var oEnemyAtk = window.enemyAttackGuard;
  if (typeof oEnemyAtk === 'function') window.enemyAttackGuard = function (mob, s) {
    try {
      var d = s && !s._downed && guardDerive(s);
      if (d && d.eva && mob && mob.curHp > 0 && Math.random() < d.eva) {
        if (typeof _mobAnimTrigger === 'function') _mobAnimTrigger(mob, 'attack');
        logCombat('<span class="' + getMobColor(mob.lv) + '">' + mob.n + '</span> 的攻擊被 <span class="text-amber-300">' + s.form + '</span> 以聖十字盾架開了。', 'miss', 'enemy');
        return;
      }
    } catch (e) {}
    return oEnemyAtk.apply(this, arguments);
  };
  var oMobMagic = window.applyMobMagicToGuard;
  if (typeof oMobMagic === 'function') window.applyMobMagicToGuard = function (mob, sk, s) {
    var d = null; try { d = s && guardDerive(s); } catch (e) {}
    if (!d || !d.res) return oMobMagic.apply(this, arguments);
    var had = Object.prototype.hasOwnProperty.call(window, 'teamDmgReduceMult'), t = window.teamDmgReduceMult;
    window.teamDmgReduceMult = function () { return (typeof t === 'function' ? t.apply(this, arguments) : 1) * (1 - d.res); };
    try { return oMobMagic.apply(this, arguments); } finally { if (had) window.teamDmgReduceMult = t; else delete window.teamDmgReduceMult; }
  };

  // ── 招募 ──
  var LKEY = 'afk_castle_guards_v1';
  var modeOf = function () { try { return (typeof clanModeKey === 'function') ? clanModeKey(P()) : 'normal'; } catch (e) { return 'normal'; } };
  var localAll = function () { try { return JSON.parse(localStorage.getItem(LKEY) || '{}') || {}; } catch (e) { return {}; } };
  var clanInfo = function (p) { try { return (typeof clanGetModeInfo === 'function') ? clanGetModeInfo(p) : null; } catch (e) { return null; } };
  // 名冊一律存本機（同模式、所有角色共用）。血盟共用狀態的核心整理器只認肯特／風木／海音、最多 4 名，
  //   奇岩以後的部隊、聖十字近衛（8 名、融合）寫進去會被整理掉 → 對話顯示招募成功、實際卻沒有護衛（玩家 2026-10-24）。
  //   舊存檔放在血盟裡的名冊：本機還沒有時照樣讀得到。
  var normInfo = function (info) {
    info = info || {};
    var out = { squads: {}, elite: null, hidden: null };
    if (info.hidden && typeof info.hidden === 'object') out.hidden = { count: Math.max(0, Math.min(FUSE_N, Math.floor(info.hidden.count || 0))), fused: !!info.hidden.fused };
    if (info.squads && typeof info.squads === 'object') Object.keys(info.squads).forEach(function (k) { var x = info.squads[k]; if (x && CASTLE_GUARD_BOOK[k] && (x.count || 0) > 0) out.squads[k] = { count: Math.floor(x.count), at: x.at || 0 }; });
    if (info.elite && typeof info.elite === 'object') out.elite = { count: Math.max(0, Math.min(FUSE_N, Math.floor(info.elite.count || 0))), fused: !!info.elite.fused };
    var g = info.guards;   // 舊格式：一次只有一種部隊
    if (g && g.city) {
      if (g.city === 'aden_elite') { if (!out.elite) out.elite = { count: g.fused ? FUSE_N : Math.min(FUSE_N, g.count || 0), fused: !!g.fused }; }
      else if (CASTLE_GUARD_BOOK[g.city] && !out.squads[g.city]) out.squads[g.city] = { count: g.count || 0, at: g.hiredAt || 0 };
    }
    return out;
  };
  var rosterInfo = function (p) {
    var all = localAll(), m = modeOf();
    if (Object.prototype.hasOwnProperty.call(all, m)) return normInfo(all[m]);
    var c = clanInfo(p); return normInfo(c && c.guards ? { guards: c.guards } : null);
  };
  var writeRoster = function (fn) {
    var all = localAll(), m = modeOf(), info = JSON.parse(JSON.stringify(rosterInfo(P())));
    var r = fn(info) || {};
    if (r.commit === false) return { ok: false, error: r.error };
    all[m] = info;
    try { localStorage.setItem(LKEY, JSON.stringify(all)); } catch (e) { return { ok: false, error: '名冊寫入失敗。' }; }
    return Object.assign({ ok: true }, r);
  };
  var red = function (t) { logSys('<span class="text-red-400">' + t + '</span>'); };
  var refresh = function (key) { try { saveGame(); } catch (e) {} castleGuardSync(true); try { updateUI(); } catch (e) {} var el = document.getElementById('interaction-content'); if (el && el.dataset.afkGuard) renderCastleGuard(el, key); else if (el && el.querySelector('.afk-vil') && window.__afkVillage) { try { window.__afkVillage.panel(el); } catch (e) {} } };
  var canHire = function (spec) {
    if (!held().length) { red('攻城獲勝（擁有城堡）期間才能招募城堡護衛。'); return false; }
    if (held().indexOf(homeOf(spec)) < 0) { red('你的血盟並未持有' + spec.label + '城，無法招募' + spec.form + '。'); return false; }
    if (spec.elite && !unified()) { red('聖十字近衛只向統一七城的君主效忠。'); return false; }
    return true;
  };
  window.hireCastleGuard = function (key, n) {
    var spec = CASTLE_GUARD_BOOK[key]; var p = P();
    if (!spec || !p || spec.fused || !canHire(spec)) return;
    n = Math.max(1, n || 1);
    var info = rosterInfo(p), cost = CASTLE_GUARD_COST * n;
    if (spec.elite) {
      var e = info.elite || { count: 0, fused: false };
      if (e.fused) { red('聖十字禁衛軍已經融合；要改帶近衛請先遣散禁衛軍。'); return; }
      if ((e.count || 0) + n > FUSE_N) { logSys('<span class="text-amber-300">聖十字近衛最多帶 ' + FUSE_N + ' 名。</span>'); return; }
    } else {
      var cap = castleGuardCapacity();
      if (cap <= 0) { red('盟主魅力不足（需魅力 15 以上才能攜帶 1 名護衛）。'); return; }
      var total = squadsOf(info).filter(function (x) { return held().indexOf(x.key) >= 0; }).reduce(function (t, x) { return t + x.count; }, 0);
      if (info.elite) total = 0;   // 帶著近衛／禁衛軍時，改招城堡護衛會取代
      if (!info.squads[key] && squadsOf(info).filter(function (x) { return held().indexOf(x.key) >= 0; }).length >= MAX_TYPES) { red('最多同時帶 ' + MAX_TYPES + ' 種城堡護衛；請先遣散其中一種。'); return; }
      if (total + n > cap) { logSys('<span class="text-amber-300">城堡護衛已達可攜帶上限（全部合計 ' + cap + ' 名）；請先遣散一些再招。</span>'); return; }
    }
    if ((p.gold || 0) < cost) { red('金幣不足，招募 ' + n + ' 名' + spec.form + '需要 ' + cost.toLocaleString() + ' 金幣。'); return; }
    var res = writeRoster(function (i) {
      if (spec.elite) { i.squads = {}; i.elite = { count: ((i.elite && i.elite.count) || 0) + n, fused: false }; return { count: i.elite.count }; }
      i.elite = null;
      var x = i.squads[key] || { count: 0, at: Date.now() }; x.count += n; i.squads[key] = x; return { count: x.count };
    });
    if (!res.ok) { if (res.error) red(res.error); return; }
    p.gold -= cost;
    logSys('<span class="text-emerald-300 font-bold">' + spec.captain + '派出了 ' + n + ' 名' + spec.form + '（現有 ' + res.count + ' 名·' + spec.label + '）。</span>同盟同模式的角色都將獲得其跟隨。');
    refresh(key);
  };
  // 湊滿 3 名近衛並融合成聖十字禁衛軍（已招的近衛也算數，只補差額）
  window.fuseAdenGuards = function () {
    var spec = CASTLE_GUARD_BOOK.aden_elite, p = P();
    if (!p || !canHire(spec)) return;
    var e = rosterInfo(p).elite || { count: 0 };
    if (e.fused) { logSys('<span class="text-amber-300">近衛早已合而為一。</span>'); return; }
    var need = FUSE_N - (e.count || 0), cost = CASTLE_GUARD_COST * Math.max(0, need);
    if ((p.gold || 0) < cost) { red('金幣不足，補滿 ' + FUSE_N + ' 名近衛還需要 ' + cost.toLocaleString() + ' 金幣。'); return; }
    var res = writeRoster(function (i) { i.squads = {}; i.elite = { count: FUSE_N, fused: true }; return {}; });
    if (!res.ok) { if (res.error) red(res.error); return; }
    p.gold -= cost;
    logSys('<span class="text-amber-300 font-bold">三名聖十字近衛舉劍立誓，身影在聖光中重疊——聖十字禁衛軍誕生了。它將以身為盾，替你承受傷害（承受的量 ×2）。</span>');
    refresh('aden_elite');
  };
  window.disbandCastleGuards = function (key) {
    var all = key === '*';
    var res = writeRoster(function (i) {
      if (all) { i.squads = {}; i.elite = null; i.hidden = null; return {}; }
      if (key === 'aden_hidden') { if (!i.hidden) return { commit: false }; i.hidden = null; return {}; }
      if (key === 'aden_elite' || key === 'aden_fused') { if (!i.elite) return { commit: false }; i.elite = null; return {}; }
      if (!i.squads[key]) return { commit: false }; delete i.squads[key]; return {};
    });
    if (res.ok) logSys('<span class="text-slate-300">' + (all ? '護衛們收起兵刃，返回了各自的城堡。' : (CASTLE_GUARD_BOOK[key] ? CASTLE_GUARD_BOOK[key].form : '護衛') + '收起兵刃，返回了城堡。') + '</span>');
    refresh(all ? 'aden_elite' : key);
  };

  // ── 隱藏規則：稱號多給的聖十字近衛（每個稱號 1 名；三個稱號 → 可以融合成 1 名聖十字禁衛軍）──
  window.hireHiddenGuard = function () {
    var p = P(), hc = hiddenCap(p); if (!p || hc <= 0) return;
    var hd = rosterInfo(p).hidden || { count: 0, fused: false };
    if (hd.fused) { logSys('<span class="text-amber-300">這一組近衛已經融合成禁衛軍了。</span>'); return; }
    if ((hd.count || 0) >= hc) { logSys('<span class="text-amber-300">禁衛長只肯再借你 ' + hc + ' 名近衛。</span>'); return; }
    if ((p.gold || 0) < CASTLE_GUARD_COST) { red('金幣不足，招募 1 名聖十字近衛需要 ' + CASTLE_GUARD_COST.toLocaleString() + ' 金幣。'); return; }
    var res = writeRoster(function (i) { i.hidden = { count: ((i.hidden && i.hidden.count) || 0) + 1, fused: false }; return { count: i.hidden.count }; });
    if (!res.ok) { if (res.error) red(res.error); return; }
    p.gold -= CASTLE_GUARD_COST;
    logSys('<span class="text-emerald-300 font-bold">亞丁禁衛長看著你，點了點頭，另外派出 1 名聖十字近衛（這一組 ' + res.count + ' 名）。</span>');
    refresh('aden_elite');
  };
  window.fuseHiddenGuards = function () {
    var p = P(), hc = hiddenCap(p); if (!p || hc < FUSE_N) return;
    var hd = rosterInfo(p).hidden || { count: 0 };
    if (hd.fused) { logSys('<span class="text-amber-300">近衛早已合而為一。</span>'); return; }
    var cost = CASTLE_GUARD_COST * Math.max(0, FUSE_N - (hd.count || 0));
    if ((p.gold || 0) < cost) { red('金幣不足，補滿 ' + FUSE_N + ' 名近衛還需要 ' + cost.toLocaleString() + ' 金幣。'); return; }
    var res = writeRoster(function (i) { i.hidden = { count: FUSE_N, fused: true }; return {}; });
    if (!res.ok) { if (res.error) red(res.error); return; }
    p.gold -= cost;
    logSys('<span class="text-amber-300 font-bold">三名聖十字近衛舉劍立誓，身影在聖光中重疊——又一名聖十字禁衛軍誕生了。</span>');
    refresh('aden_elite');
  };
  window.__afkHiddenGuards = {
    cap: hiddenCap,
    html: function () {
      var p = P(), hc = hiddenCap(p); if (!p || hc <= 0) return '';
      var hd = rosterInfo(p).hidden || { count: 0, fused: false }, gold = p.gold || 0, ec = hd.fused ? 0 : (hd.count || 0);
      var btn = function (ok, cls, click, text) { return '<button ' + (ok ? '' : 'disabled') + ' onclick="' + click + '" class="btn w-full py-2 text-sm font-bold ' + (ok ? cls : 'bg-slate-700 border-slate-600 text-slate-500 cursor-not-allowed') + '">' + text + '</button>'; };
      var h = '<div class="bg-slate-800/70 border border-amber-700 rounded p-2 text-sm flex flex-col gap-1 mt-2"><div class="text-amber-200 font-bold">禁衛長的密令</div>'
        + '<div class="text-slate-300 text-xs">「你的名聲已經傳進王都。」禁衛長另外撥給你一組聖十字近衛：最多 ' + hc + ' 名' + (hc >= FUSE_N ? '，湊滿 ' + FUSE_N + ' 名可以融合成聖十字禁衛軍' : '') + '。這一組跟其他護衛一起上場。</div>'
        + '<div class="text-xs text-cyan-300">' + (hd.fused ? '這一組：聖十字禁衛軍 ×1' : '這一組：聖十字近衛 ×' + ec + '／' + hc) + '</div>';
      h += btn(!hd.fused && ec < hc && gold >= CASTLE_GUARD_COST, 'bg-emerald-800 hover:bg-emerald-700 border-emerald-600 text-emerald-100', 'hireHiddenGuard()', hd.fused ? '已融合' : ec >= hc ? '已帶滿' : '招募 1 名聖十字近衛（' + (CASTLE_GUARD_COST / 10000) + ' 萬金幣）');
      if (hc >= FUSE_N) { var fc = Math.max(0, FUSE_N - ec) * CASTLE_GUARD_COST; h += btn(!hd.fused && gold >= fc, 'bg-amber-800 hover:bg-amber-700 border-amber-500 text-amber-100', 'fuseHiddenGuards()', hd.fused ? '已融合' : '湊滿 ' + FUSE_N + ' 名並融合成聖十字禁衛軍（' + (fc / 10000) + ' 萬金幣）'); }
      if (hd.count || hd.fused) h += btn(true, 'bg-slate-700 border-slate-500 text-slate-200', "disbandCastleGuards('aden_hidden')", '遣散這一組');
      return h + '</div>';
    }
  };
  // ── 招募視窗：可切換到任何持有城的部隊 ──
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  window.renderCastleGuard = function (div, key) {
    if (!div) return;
    if (typeof _activePanel !== 'undefined') _activePanel = null;
    var spec = CASTLE_GUARD_BOOK[key]; if (!spec || spec.fused) spec = CASTLE_GUARD_BOOK[key = 'aden_elite'];
    div.dataset.afkGuard = key;
    var p = P(), h = held(), uni = h.length >= 7;
    var tabs = BASE_KEYS.concat(['aden_elite']).map(function (k) {
      var sp = CASTLE_GUARD_BOOK[k], own = sp.elite ? uni : h.indexOf(k) >= 0;
      var on = k === key;
      return '<button onclick="renderCastleGuard(document.getElementById(\'interaction-content\'),\'' + k + '\')" class="btn px-2 py-1 text-xs ' + (on ? 'bg-amber-800 border-amber-500 text-amber-100' : own ? '' : 'opacity-50') + '" title="' + (own ? '可招募' : (sp.elite ? '需統一七城' : '未持有此城')) + '">' + (sp.elite ? '✠ 近衛' : sp.label) + '</button>';
    }).join('');
    var info = rosterInfo(p), act = activeSquads();
    var lv = Math.max(1, (p && p.lv) || 1);
    var d = guardDerive({ form: spec.form, lv: lv });
    var line = function (sp, dd) {
      return 'Lv.' + lv + '　HP ' + hpOf(sp, lv).toLocaleString() + '　攻 1D' + dd.dice + '+' + dd.flat + '／' + (dd.aspd / 10) + 's　AC ' + dd.ac + '　魔防 ' + dd.mr + '　減傷 ' + dd.dr
        + (dd.eva ? '　迴避 ' + Math.round(dd.eva * 100) + '%　抗性 ' + Math.round(dd.res * 100) + '%' : '');
    };
    var html = '<div class="flex flex-col gap-2 p-1">'
      + '<div class="flex flex-wrap gap-1">' + tabs + '</div>'
      + '<div class="afk-lore">' + esc(spec.d) + '</div>'
      + '<div class="text-slate-300 text-xs">' + line(spec, d) + '</div>';
    if (spec.elite) {
      var f = CASTLE_GUARD_BOOK.aden_fused, fd = guardDerive({ form: f.form, lv: lv });
      html += '<div class="text-amber-200 text-xs">聖十字禁衛軍：' + line(f, fd) + '</div>'
        + '<div class="text-slate-400 text-xs">需持有七座城。一名聖十字近衛＝七座城各一名守衛合併成一隻，上限 ' + FUSE_N + ' 名；或 ' + FUSE_N + ' 名融合成 1 名「聖十字禁衛軍」（只有 1 名）：HP、傷害、減傷、抗性、AC、魔防、迴避 ×3（上限：魔防 1000、AC −200、迴避 80%、抗性 90%）。'
        + '<b class="text-amber-200">只有禁衛軍有「聖十字之盾」</b>：你受到的傷害改由禁衛軍承擔，承受的量 ×2（本來 50 → 禁衛軍扣 100）；禁衛軍倒下時多出來的部分才算你的。帶近衛或禁衛軍時不能同時帶其他城堡護衛（招募會取代目前的部隊）。</div>';
    } else {
      html += '<div class="text-slate-400 text-xs">持有幾座城就能混帶幾種城堡護衛（最多 ' + MAX_TYPES + ' 種）；全部合計可攜帶＝盟主魅力 ÷ 15（沒有血盟時看你自己的魅力；最多 ' + CASTLE_GUARD_MAX + ' 名·目前 ' + castleGuardCapacity() + ' 名）；每名 ' + (CASTLE_GUARD_COST / 10000) + ' 萬金幣。死亡 30 秒自動歸隊（不耗卷軸）。</div>';
    }
    if (act.length) html += '<div class="bg-slate-800/70 border border-cyan-700 rounded p-2 text-sm flex flex-col gap-1"><div class="flex items-center justify-between gap-2"><span class="text-cyan-300 font-bold">目前上場（' + act.filter(function (x) { return !x.spec.elite; }).length + '／' + MAX_TYPES + ' 種）</span>'
      + '<button onclick="disbandCastleGuards(\'*\')" class="btn px-3 py-1 text-xs bg-red-900 hover:bg-red-800 border-red-600 text-red-200 font-bold">遣散全部</button></div>'
      + act.map(function (x) { return '<div class="flex items-center justify-between gap-2 text-xs"><span>' + x.spec.form + ' ×' + x.count + '（' + x.spec.label + '）</span><button onclick="disbandCastleGuards(\'' + x.key + '\')" class="btn px-2 py-0.5 text-xs bg-slate-700 border-slate-500">遣散</button></div>'; }).join('') + '</div>';
    var ok = spec.elite ? uni : h.indexOf(key) >= 0;
    if (!ok) {
      html += '<div class="bg-slate-800/70 border border-slate-600 rounded p-3 text-sm text-amber-300">' + (spec.elite ? '統一七座城堡後，亞丁禁衛長才會交出聖十字近衛的指揮權（目前 ' + h.length + '/7）。' : '血盟持有【' + spec.label + '城】時才能招募此部隊。') + '</div>';
    } else {
      var gold = (p && p.gold) || 0;
      var btn = function (on, cls, click, text) { return '<button ' + (on ? '' : 'disabled') + ' onclick="' + click + '" class="btn w-full py-2 text-sm font-bold ' + (on ? cls : 'bg-slate-700 border-slate-600 text-slate-500 cursor-not-allowed') + '">' + text + '</button>'; };
      if (spec.elite) {
        var e = info.elite || { count: 0, fused: false }, ec = e.fused ? 0 : (e.count || 0);
        if (!info.elite && squadsOf(info).length) html += '<div class="text-amber-300 text-xs">招募聖十字近衛會取代目前的城堡護衛。</div>';
        html += btn(!e.fused && ec < FUSE_N && gold >= CASTLE_GUARD_COST, 'bg-emerald-800 hover:bg-emerald-700 border-emerald-600 text-emerald-100', "hireCastleGuard('aden_elite',1)", e.fused ? '已融合成禁衛軍' : ec >= FUSE_N ? '近衛已滿（' + FUSE_N + '）' : '招募 1 名聖十字近衛（' + (CASTLE_GUARD_COST / 10000) + ' 萬金幣；目前 ' + ec + '／' + FUSE_N + '）');
        var fc = Math.max(0, FUSE_N - ec) * CASTLE_GUARD_COST;
        html += btn(!e.fused && gold >= fc, 'bg-amber-800 hover:bg-amber-700 border-amber-500 text-amber-100', 'fuseAdenGuards()', e.fused ? '已融合' : '湊滿 ' + FUSE_N + ' 名並融合成聖十字禁衛軍（' + (fc / 10000) + ' 萬金幣）');
      } else {
        var cap = castleGuardCapacity(), eliteOn = !!(info.elite && uni);
        var tot = eliteOn ? 0 : squadsOf(info).filter(function (x) { return h.indexOf(x.key) >= 0; }).reduce(function (t, x) { return t + x.count; }, 0);
        var types = squadsOf(info).filter(function (x) { return h.indexOf(x.key) >= 0; }).length, full = !eliteOn && !info.squads[key] && types >= MAX_TYPES;
        var dis = cap <= 0 || tot >= cap || gold < CASTLE_GUARD_COST || full;
        if (eliteOn) html += '<div class="text-amber-300 text-xs">招募城堡護衛會取代目前的聖十字近衛／禁衛軍。</div>';
        var lab = cap <= 0 ? '盟主魅力不足' : full ? '已帶滿 ' + MAX_TYPES + ' 種護衛' : tot >= cap ? '已達上限（全部合計 ' + cap + ' 名）' : gold < CASTLE_GUARD_COST ? '金幣不足' : '招募 1 名' + spec.form + '（' + (CASTLE_GUARD_COST / 10000) + ' 萬金幣；目前合計 ' + tot + '／' + cap + '）';
        html += btn(!dis, 'bg-emerald-800 hover:bg-emerald-700 border-emerald-600 text-emerald-100', "hireCastleGuard('" + key + "',1)", lab);
      }
    }
    if (key === 'aden' || key === 'aden_elite') { try { html += window.__afkHiddenGuards.html(); } catch (e) {} }
    div.innerHTML = html + '</div>';
  };

  // ── 四座新城的護衛隊長 NPC ──
  var NPC = { npc_giran_guard: 'giran', npc_orc_fortress_guard: 'orc_fortress', npc_dwarf_castle_guard: 'dwarf_castle', npc_aden_guard: 'aden' };
  try {
    Object.keys(NPC).forEach(function (id) {
      var k = NPC[id], sp = CASTLE_GUARD_BOOK[k], town = DB.towns['town_' + k + '_castle'];
      if (!town || town.npcs.some(function (n) { return n.id === id; })) return;
      town.npcs.splice(2, 0, { id: id, n: sp.captain, title: '城堡護衛', type: 'castleguard', d: sp.d + (k === 'aden' ? '統一七城之後，他也替你召集聖十字近衛。' : '') });
    });
  } catch (e) {}
  if (typeof window.interactNPC === 'function') {
    var oNpc = window.interactNPC;
    window.interactNPC = function (npcId) {
      var r = oNpc.apply(this, arguments);
      if (NPC[npcId]) { try { renderCastleGuard(document.getElementById('interaction-content'), NPC[npcId] === 'aden' && unified() ? 'aden_elite' : NPC[npcId]); } catch (e) {} }
      return r;
    };
  }

  // ── 近衛外觀：金白聖光；融合體比玩家略大 ──
  try {
    var st = document.createElement('style'); st.id = 'afk-castle-guards-css';
    st.textContent = '[data-pet^="adenel_"] .pet-body,[data-pet^="adenfu_"] .pet-body{filter:sepia(.55) saturate(2) hue-rotate(-10deg) brightness(1.18) drop-shadow(0 0 3px rgba(255,214,130,.85))}'
      + '[data-pet^="adenfu_"]{transform:translate(-50%,-100%) scale(.92)!important;transform-origin:50% 100%}'   /* 玩家 2026-10-28：原本 ×1.45 太大，改成比玩家大一點 */;
    document.head.appendChild(st);
  } catch (e) {}

  // ── 補血（玩家 2026-10-28）：海音的毒蛇之牙是神官部隊、聖十字禁衛軍以聖光守護全隊 ──
  //   毒蛇之牙：每 5 秒對隊伍裡 HP 比例最低的一人施放治癒，恢復最大 HP 8%（至少 Lv×10）
  //   聖十字禁衛軍：每 5 秒「聖十字之光」，全隊（你、傭兵、城堡護衛）恢復最大 HP 5%
  var HEAL = { heine: { every: 50, pct: 0.08 }, fused: { every: 50, pct: 0.05 } };
  var healTargets = function () {
    var p = P(), out = [];
    if (!p || p.dead) return out;
    out.push({ o: p, get: function () { return p.hp; }, set: function (v) { p.hp = v; }, max: p.mhp, n: '你' });
    GiranPartyView.combatAllies(p).forEach(function (a) { if (a && !a._downed && (a.curHp || 0) > 0) out.push({ o: a, get: function () { return a.curHp; }, set: function (v) { a.curHp = v; }, max: a.mhp, n: a._allyName || a.name || '傭兵' }); });
    (p.guardsV2 || []).forEach(function (g) { if (g && !g._downed && (g.hp || 0) > 0) out.push({ o: g, get: function () { return g.hp; }, set: function (v) { g.hp = v; }, max: g.mhp, n: g.form }); });
    return out.filter(function (t) { return t.max > 0; });
  };
  var healOne = function (t, amt) { var h = t.get() || 0; if (h >= t.max) return 0; var v = Math.min(t.max, h + Math.floor(amt)); t.set(v); return v - h; };
  var lastHealLog = 0;
  var guardHeals = function () {
    var p = P(); if (!p || p.dead) return;
    if (typeof _petInWild === 'function' && !_petInWild()) return;
    (p.guardsV2 || []).forEach(function (g) {
      if (!g || g._downed || !((g.hp || 0) > 0) || shaken(g)) return;
      var kind = g.form === '毒蛇之牙' ? 'heine' : (g.form === '聖十字禁衛軍' ? 'fused' : null);
      if (!kind) return;
      g._healCd = (g._healCd == null ? 20 : g._healCd) - 1;
      if (g._healCd > 0) return;
      g._healCd = HEAL[kind].every;
      var ts = healTargets(); if (!ts.length) return;
      var got = 0, who = '';
      if (kind === 'heine') {
        var low = ts.filter(function (t) { return t.get() < t.max; }).sort(function (a, b) { return a.get() / a.max - b.get() / b.max; })[0];
        if (!low) return;
        got = healOne(low, Math.max(low.max * HEAL.heine.pct, (g.lv || 1) * 10)); who = low.n;
      } else {
        ts.forEach(function (t) { got += healOne(t, t.max * HEAL.fused.pct); }); who = '全隊';
      }
      if (got > 0 && Date.now() - lastHealLog > 4000) {
        lastHealLog = Date.now();
        try { logCombat('<span class="text-cyan-300">' + g.form + '</span> ' + (kind === 'heine' ? '施放治癒術，' + who + '恢復了 ' + Math.round(got) + ' 點 HP。' : '舉起聖十字，聖光灑落，全隊共恢復 ' + Math.round(got) + ' 點 HP。'), 'heal', 'summon'); } catch (e) {}
      }
    });
  };
  if (typeof window.castleGuardTick === 'function') {
    var oCGT = window.castleGuardTick;
    window.castleGuardTick = function () { var r = oCGT.apply(this, arguments); try { guardHeals(); } catch (e) {} return r; };
  }

  // 撼動：謀叛者的低語裡亞丁禁衛軍不攻擊
  if (typeof window.guardAttackOnce === 'function') { var oGAO = window.guardAttackOnce; window.guardAttackOnce = function (s) { if (shaken(s)) return; return oGAO.apply(this, arguments); }; }
  window.__afkCastleGuards = { activeSquads: activeSquads, rosterInfo: rosterInfo, coverGuard: function () { return coverGuard(); }, coverSettle: function (h0) { return coverSettle(h0); }, DRAIN_THROUGH: DRAIN_THROUGH, held: held, unified: unified, specOfRoster: specOfRoster, eliteDerive: eliteDerive, followOf: followOf, CAP: CAP };
  try { castleGuardSync(true); } catch (e) {}
  console.log('[AFK-castle-guards] 已啟用：七城護衛、聖十字近衛與融合');
})();

}catch(e){try{console.error("[pack] afk-castle-guards.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-bmprice.js */
/* ============================================================================
 * afk-bmprice.js — 黑市收購價提示
 *
 * 潘朵拉黑市可以「掛收購單」：指定一件物品 + 出價，之後每次輪換（10 分鐘一格）系統會
 *   替那件物品擲一次行情價，行情價 ≤ 你的出價才命中、以「你的出價」上架。所以：
 *     ① 這件在黑市的成交價落在哪個區間（算得出來，不必試）——出滿上限就必定買到
 *     ② 你成交時付的就是自己出的那個價 —— 直接出上限等於自願買最貴
 *     ③ 行情是均勻分布 → 任何出價的「每次輪換命中率」與「平均要等多久」也都算得出來
 *   遊戲一個都沒告訴玩家，只能靠掛單試 → 這支把 ①③ 寫在收購欄下面，打字即時更新
 *   （② 不另外寫字：「成交價」這個說法本身就講完了）。
 *
 * 掛接：
 *   - 包 pandoraRenderMarket（面板重繪，含輪換就地重繪）→ 補提示列、綁輸入監聽
 *   - 包 pandoraChooseBuyItem（從建議清單點名字：程式塞 value 不會觸發 input 事件）
 *   - 名稱欄／價錢欄的 input 事件 → 即時重算
 *   另對外開 window.AFK_BM.itemInfo(id)，給小百科／掉落查詢的物品詳情標同一個數字。
 *
 * 🚨 絕不呼叫 pandoraBuyOrderPrice()：它內部走 lootRng，而 lootRng 每呼叫一次就把
 *   player.lootSeq 加一（committed RNG 的序號，進存檔且受簽章保護）。查個價就會讓玩家
 *   之後所有掉落／黑市結果整個位移。只用不擲骰的 pandoraBuyOrderPriceProfile 與
 *   pandoraCardPriceRange 拿區間，上限就是必定買到的出價。
 *
 * ⚠️ 同步上游時要看一眼：上面三支核心函式若改名，提示會安靜消失（smoke 有擋，見
 *   scripts/smoke-hooks.mjs 的 [AFK-bmprice]）。
 * ========================================================================== */
(function () {
  'use strict';

  var HINT_ID = 'afk-bm-hint';

  if (window.AFK_TOGGLES) AFK_TOGGLES.register({
    id: 'bmprice', name: '黑市收購價提示', group: '遊戲介面', def: true,
    desc: '潘朵拉收購欄顯示成交價區間與命中機率；小百科／掉落查詢的物品也標成交價'
  });

  function enabled() { return !window.AFK_TOGGLES || AFK_TOGGLES.enabled('bmprice'); }

  // 每格輪換間隔幾分鐘。核心的 PANDORA_SLOT_TICKS 是頂層 const（拿不到），改從面板標題
  //   那句「每 10 分鐘輪換 1 件」抓數字，作者調整時自動跟上；抓不到才退回 10。
  //   ⚠️ 一定要在包裝 pandoraRenderMarket「之前」抓，否則讀到的是我們自己的 wrapper。
  var ROTATE_FROM_CORE = false;
  var ROTATE_MIN = (function () {
    try {
      var m = String(window.pandoraRenderMarket).match(/每\s*(\d+)\s*分鐘輪換/);
      if (m) { ROTATE_FROM_CORE = true; return Number(m[1]); }
    } catch (e) {}
    return 10;
  })();

  // ---- 行情價區間（純計算·不擲骰）------------------------------------------
  function rangeOf(id) {
    var d = (typeof DB !== 'undefined' && DB.items) ? DB.items[id] : null;
    if (!d) return null;
    if (typeof pandoraCardPriceRange === 'function') {
      var cr = pandoraCardPriceRange(d);
      if (cr) return { min: cr.min, max: cr.max, card: true };
    }
    if (typeof pandoraBuyOrderPriceProfile !== 'function') return null;
    var p = pandoraBuyOrderPriceProfile(id);
    return {
      min: Math.max(1, Math.round(p.base * p.minMult)),
      max: Math.max(1, Math.round(p.base * p.maxMult)),
      base: p.base, minMult: p.minMult, maxMult: p.maxMult
    };
  }

  // 出價 offer 時，「每一次輪換」的命中機率。卡片＝區間內均勻取整數；其餘＝倍率取整數後
  //   乘底價，逐一數（式子與核心 pandoraBuyOrderPrice 相同，不用近似公式；價格對倍率單調
  //   遞增，所以第一個超過就能停）。
  function hitChance(r, offer) {
    if (!r || !(offer > 0)) return 0;
    if (r.card) return Math.max(0, Math.min(1, (offer - r.min + 1) / (r.max - r.min + 1)));
    var n = 0;
    for (var m = r.minMult; m <= r.maxMult; m++) {
      if (Math.max(1, Math.round(r.base * m)) <= offer) n++;
      else break;
    }
    return n / (r.maxMult - r.minMult + 1);
  }

  // 名稱 → 可收購的物品 id。比對規則跟核心 pandoraSetBuyOrder 一致（完全吻合的名字裡挑
  //   第一個可收購的），算出來的數字才會跟按下「確認收購」後真正生效的那件一致。
  function resolveName(name) {
    name = String(name || '').trim();
    if (!name || typeof DB === 'undefined' || !DB.items) return null;
    var first = null;
    for (var id in DB.items) {
      var d = DB.items[id];
      if (!d || d.n !== name) continue;
      if (!first) first = d;
      if (typeof pandoraBuyOrderAllowed === 'function' && pandoraBuyOrderAllowed(id)) return { id: id, d: d, ok: true };
    }
    return first ? { ok: false, d: first } : null;
  }

  function fmtPct(p) {
    var v = p * 100;
    if (v > 0 && v < 0.1) return '不到 0.1%';
    return (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10) + '%';
  }
  function fmtWait(p) {
    var mins = Math.round(ROTATE_MIN / p);
    if (mins >= 1440) return '約 ' + Math.round(mins / 1440) + ' 天';
    if (mins >= 60) return '約 ' + Math.round(mins / 60) + ' 小時';
    return '約 ' + mins + ' 分鐘';
  }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // ---- 收購欄下面那一行 -----------------------------------------------------
  function hintHTML() {
    var nameEl = document.getElementById('pandora-buy-name');
    if (!nameEl) return '';
    var hit = resolveName(nameEl.value);
    if (!hit) return '';   // 名字還沒打完整 → 不出字（每個按鍵都跳「查無此物品」只會閃）
    if (!hit.ok) {
      return hit.d.relic
        ? '<span class="afk-bm-no">遺物不能指定收購，只會隨機上架</span>'
        : '<span class="afk-bm-no">這件不能指定收購</span>';
    }
    var r = rangeOf(hit.id);
    if (!r) return '';
    // 每一段各自 nowrap：手機一行放不下時整段換行，不會斷在「平均等 約 / 20 分鐘」中間
    var seg = function (html, cls) { return '<span class="afk-bm-seg' + (cls ? ' ' + cls : '') + '">' + html + '</span>'; };
    var out = seg('黑市成交價 <b>' + r.min.toLocaleString() + ' ~ ' + r.max.toLocaleString() + '</b> 金幣');

    var priceEl = document.getElementById('pandora-buy-price');
    var offer = Number(String((priceEl && priceEl.value) || '').replace(/[,\s，]/g, ''));
    if (!Number.isSafeInteger(offer) || offer <= 0) return out;

    var p = hitChance(r, offer);
    if (offer >= r.max) out += seg('下次輪換必定上架' + (offer > r.max ? '，多出的是白付的' : ''));
    else if (offer < r.min) out += seg('出價低於下限，永遠不會上架');
    else out += seg('你出的價 ' + fmtPct(p) + ' 命中，平均等 ' + fmtWait(p));

    var gold = (typeof player !== 'undefined' && player) ? (player.gold || 0) : 0;
    if (offer > gold) out += seg('金幣不夠，命中了也買不起', 'afk-bm-warn');
    return out;
  }

  function hintEl() {
    var priceEl = document.getElementById('pandora-buy-price');
    if (!priceEl) return null;
    var el = document.getElementById(HINT_ID);
    if (el && el.isConnected) return el;
    var bar = priceEl.closest('.pandora-buybar') || priceEl.parentElement;
    if (!bar) return null;
    el = document.createElement('div');
    el.id = HINT_ID;
    el.className = 'afk-bm-hint';
    bar.insertAdjacentElement('afterend', el);
    return el;
  }

  function update() {
    var el = document.getElementById(HINT_ID);
    if (!enabled()) { if (el) el.remove(); return; }   // 面板開著時關掉開關 → 下次重繪就收乾淨
    el = hintEl();
    if (!el) return;
    var html = hintHTML();
    el.innerHTML = html;
    el.style.display = html ? '' : 'none';
  }

  function closeSuggestions() {
    var box = document.getElementById('pandora-buy-suggestions');
    if (box && !box.classList.contains('hidden')) { box.innerHTML = ''; box.classList.add('hidden'); }
  }

  function bindInputs() {
    ['pandora-buy-name', 'pandora-buy-price'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el && !el.__afkBm) { el.__afkBm = 1; el.addEventListener('input', update); }
    });
    // 游標進到價錢欄＝名字已經挑完了 → 收掉建議清單。
    //   ⚠️ 不能假設「玩家去點金額欄，下拉自然就被點掉了」——實測不會：上游收掉清單只有兩處
    //   （點建議項、名字砍到 <2 字），沒有任何 blur／點外面的收合。清單是絕對定位、正好浮在
    //   提示列上，不收的話玩家在決定要出多少的整段時間裡都看不到數字，正是最需要它的時候。
    var priceEl = document.getElementById('pandora-buy-price');
    if (priceEl && !priceEl.__afkBmFocus) {
      priceEl.__afkBmFocus = 1;
      priceEl.addEventListener('focus', function () { if (enabled()) closeSuggestions(); });
    }
  }

  // ---- 對外：小百科／掉落查詢的物品詳情用 -----------------------------------
  //   回 { min, max } ＝黑市成交價區間（出滿 max 必定上架，低於 min 永遠不會）；{ deny } ＝玩家
  //   會拿去試但不給收的（遺物、耳環、箭矢、寵物裝備…）；null ＝不必在詳情裡提（藥水、材料
  //   這些沒人會去掛收購單）。
  function itemInfo(id) {
    if (!enabled()) return null;
    var d = (typeof DB !== 'undefined' && DB.items) ? DB.items[id] : null;
    if (!d) return null;
    if (typeof pandoraBuyOrderAllowed === 'function' && pandoraBuyOrderAllowed(id)) {
      var r = rangeOf(id);
      return r ? { min: r.min, max: r.max } : null;
    }
    if (d.relic) return { deny: 'relic' };
    if (d.type === 'wpn' || d.type === 'arm' || d.type === 'acc') return { deny: 'other' };
    return null;
  }
  // rotateFromCore：輪換間隔是不是真的從核心那句標題抓到的（false＝退回猜 10 分鐘，
  //   「平均等多久」會失準）。smoke 靠它抓「上游改了標題寫法」這種安靜失準。
  window.AFK_BM = {
    itemInfo: itemInfo, range: rangeOf, hitChance: hitChance, resolveName: resolveName,
    rotateMin: ROTATE_MIN, rotateFromCore: ROTATE_FROM_CORE
  };

  // ---- 包核心 --------------------------------------------------------------
  function wrap(name, after) {
    var orig = window[name];
    if (typeof orig !== 'function') return false;
    if (orig.__afkBm) return true;   // 冪等：重複載入不疊包
    var w = function () {
      var r = orig.apply(this, arguments);
      try { after(); } catch (e) {}
      return r;
    };
    w.__afkBm = 1;
    window[name] = w;
    return true;
  }

  var style = document.createElement('style');
  style.textContent =
    '.afk-bm-hint{font-size:12px;line-height:1.5;color:#94a3b8;margin:3px 0 0;padding:0 2px;}' +
    '.afk-bm-seg{white-space:nowrap;margin-right:1em;}' +
    '.afk-bm-hint b{color:#fde047;font-weight:700;}' +
    '.afk-bm-warn{color:#f87171;}' +
    '.afk-bm-no{color:#fca5a5;}';
  document.head.appendChild(style);

  var okPanel = wrap('pandoraRenderMarket', function () { bindInputs(); update(); })
    && wrap('pandoraChooseBuyItem', update);   // 點建議清單是程式塞 value，不會觸發 input
  if (!okPanel) console.warn('[AFK-bmprice] 找不到潘朵拉黑市面板函式，收購欄提示停用（小百科／掉落查詢的標價照常）。');
  if (typeof pandoraBuyOrderPriceProfile !== 'function' || typeof pandoraBuyOrderAllowed !== 'function') {
    console.warn('[AFK-bmprice] 找不到核心收購價函式，成交價全面停用（遊戲照常運作）。');
  }
  console.log('[AFK-bmprice] hooks OK');
})();

}catch(e){try{console.error("[pack] afk-bmprice.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-bossavoid.js */
/**
 * afk-bossavoid.js — 只迴避指定頭目：上游的「迴避頭目(瞬移卷軸)」原本全部都躲，改成每張地圖各自挑要躲哪幾隻
 *
 * 為什麼是「借上游的 noAutoTeleport 旗標」而不是自己攔瞬移：
 *   上游決定要不要逃的那行條件是 `mapState.mobs.some(m => m && m.boss && !m.noAutoTeleport)`（js/07 autoActions），
 *   而 `mapState.mobs[i]` 是 `{...DB.mobs[id]}` 展開出來的**實例副本**——在條件跑之前把「玩家沒挑到的王」
 *   暫時標成 noAutoTeleport、跑完立刻還原，上游自己的 .some() 就自然只看得到玩家挑的那幾隻。不必動核心。
 *
 * 為什麼沿用上游的瞬移而不是「讓牠不要生出來」：
 *   瞬移是走上游的 useItem，**「哪些地圖不能傳送」整套守衛由上游自己套用**（行動限制／軍王之室／
 *   傲慢之塔排名 11F 無支配符／遺忘之島…），被擋下就不消耗卷軸。自己做「不出現」則必須維護一張地圖排除
 *   清單，上游每加一個副本就可能漏掉，而漏掉的症狀是安靜的。
 *
 * 資料模型：{ 地圖key: [怪id…] }，**依存檔位(角色)分開**。
 *   某張圖沒有條目或條目是空的 = 那張圖全部迴避 = 上游今天的行為（所以沒設定過的玩家體驗完全不變）。
 *
 * ⚠️ 還原一定要放 finally：mapState.mobs 會被序列化進存檔，殘留的 noAutoTeleport 會被 js/27 的離線收益
 *    估算讀到（它也看這個旗標），變成看不出來的髒資料。
 *
 * ⚠️ DB / mapState / player / currentSlot 都是核心的 const/let，不掛 window：一律裸名存取。
 */
(function () {
  'use strict';
  if (window.AFK_TOGGLES && !AFK_TOGGLES.enabled('bossavoid')) return;   // 🎚️ 外掛開關（id 已列在 afk-toggles 內建目錄）

  if (typeof window.autoActions !== 'function' || typeof DB === 'undefined' || !DB.maps || !DB.mobs) {
    try { console.warn('[AFK-bossavoid] 缺核心 autoActions / DB，只迴避指定頭目停用。'); } catch (e) {}
    return;
  }

  var LS_PREFIX = 'afk_bossavoid_';

  // ── 清單 ──────────────────────────────────────────────────────────
  var _slot = -1;          // 已載入的存檔位（-1＝還沒載過）
  var _byMap = null;       // { 地圖key: [怪id…] }
  var _nameMapKey = '';    // 名字集合的快取（場上的怪實例只有 n、沒有 id）
  var _nameSet = null;

  function slotOf() { var n = +currentSlot; return (Number.isInteger(n) && n >= 1) ? n : 0; }

  function load() {
    var s = slotOf();
    if (_slot === s) return _byMap;
    _slot = s; _byMap = null; _nameMapKey = ''; _nameSet = null;
    if (!s) return null;
    try {
      var o = JSON.parse(localStorage.getItem(LS_PREFIX + s) || 'null');
      if (o && typeof o === 'object' && !Array.isArray(o)) _byMap = o;
    } catch (e) {}
    return _byMap;
  }

  function save() {
    var s = slotOf();
    if (!s) return;
    try { localStorage.setItem(LS_PREFIX + s, JSON.stringify(_byMap || {})); } catch (e) {}
    _nameMapKey = ''; _nameSet = null;
  }

  function pickedIds(mapKey) {
    var m = load();
    var a = m && m[mapKey];
    return (a && a.length) ? a : null;
  }

  /** 這張圖玩家挑了哪幾隻（名字集合）；null＝沒挑＝全部迴避 */
  function pickedNames(mapKey) {
    var ids = pickedIds(mapKey);
    if (!ids) return null;
    if (_nameMapKey === mapKey && _nameSet) return _nameSet;
    var set = Object.create(null);
    for (var i = 0; i < ids.length; i++) { var d = DB.mobs[ids[i]]; if (d) set[d.n] = 1; }   // 認不得的 id 忽略：上游改 id 只會讓那一條失效
    _nameMapKey = mapKey; _nameSet = set;
    return set;
  }

  function setPicked(mapKey, ids) {
    load();
    if (!_byMap) _byMap = {};
    if (ids && ids.length) _byMap[mapKey] = ids.slice();
    else delete _byMap[mapKey];   // 空的就不留條目，語意＝回到「全部迴避」
    save();
  }

  // ── 核心掛點 ──────────────────────────────────────────────────────
  var _origAutoActions = window.autoActions;
  window.autoActions = function () {
    var picked = null;
    try {
      var cur = (typeof mapState !== 'undefined' && mapState) ? mapState.current : '';
      if (cur) picked = pickedNames(cur);
    } catch (e) {}
    if (!picked) return _origAutoActions.apply(this, arguments);   // 沒挑＝全部迴避＝上游原行為，完全不介入

    var touched = null;
    try {
      var mobs = mapState.mobs;
      for (var i = 0; i < mobs.length; i++) {
        var m = mobs[i];
        if (!m || !m.boss || m.noAutoTeleport) continue;   // 上游本來就標了不躲的（樓梯／傳送門／卡瑞）不碰
        if (picked[m.n]) continue;                         // 玩家挑了要躲 → 保持原樣，讓上游照常瞬移
        m.noAutoTeleport = true;                           // 沒挑到 → 暫時偽裝成「不該被迴避頭目甩掉」
        (touched || (touched = [])).push(m);
      }
    } catch (e) {}

    try { return _origAutoActions.apply(this, arguments); }
    finally { if (touched) for (var j = 0; j < touched.length; j++) delete touched[j].noAutoTeleport; }
  };

  /**
   * 給 afk-offline 的快速段用。
   * 快速段不跑 autoActions（它自己 1:1 重放瞬移分支，見 afk-offline 的 fastTeleportAwayBoss），
   * 所以上面那招在那裡吃不到，要由它主動問一次。
   * 回 true＝這隻該躲（等同上游今天的行為）。
   */
  function shouldAvoid(m) {
    try {
      if (!m || !m.boss || m.noAutoTeleport) return false;
      var picked = pickedNames((typeof mapState !== 'undefined' && mapState) ? mapState.current : '');
      return !picked || !!picked[m.n];
    } catch (e) { return true; }   // 判斷不出來就照上游原行為（全部躲），不要因為外掛出錯而改變遊戲
  }

  window.AFK_BOSSAVOID = {
    shouldAvoid: shouldAvoid,
    picked: function (mapKey) { var a = pickedIds(mapKey); return a ? a.slice() : []; },
    set: setPicked,
    open: function () { openPanel(); }
  };

  // ── 這張圖有哪些「躲得掉」的頭目 ──────────────────────────────────
  //   帶 noAutoTeleport 的排除：上游對牠們從來就不會瞬移，列出來讓玩家勾等於騙人。
  function bossesOf(mapKey) {
    var out = [];
    try {
      var pool = DB.maps[mapKey];
      if (!Array.isArray(pool)) return out;
      var seen = Object.create(null);
      for (var i = 0; i < pool.length; i++) {
        var id = pool[i], d = DB.mobs[id];
        if (!d || !d.boss || d.noAutoTeleport || seen[id]) continue;
        seen[id] = 1;
        out.push({ id: id, n: d.n, lv: d.lv || 0 });
      }
    } catch (e) {}
    out.sort(function (a, b) { return (a.lv - b.lv) || (a.n < b.n ? -1 : 1); });
    return out;
  }

  function curMap() { try { return (mapState && mapState.current) || ''; } catch (e) { return ''; } }
  function mapLabel(k) {
    try {
      if (typeof _CARD_MAP_NAMES !== 'undefined' && _CARD_MAP_NAMES[k]) return _CARD_MAP_NAMES[k];
      return (typeof mapDisplayName === 'function' ? mapDisplayName(k) : null) || '';
    } catch (e) { return ''; }
  }

  // ── 面板 ──────────────────────────────────────────────────────────
  var layer = null, _panelMap = '';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function renderRows() {
    var box = document.getElementById('m-bav-list');
    if (!box) return;
    var list = bossesOf(_panelMap);
    if (!list.length) { box.innerHTML = '<div class="m-bav-empty">這張地圖沒有頭目。</div>'; return; }
    var pick = {};
    AFK_BOSSAVOID.picked(_panelMap).forEach(function (id) { pick[id] = 1; });
    var html = '';
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      html += '<div class="m-bav-row' + (pick[e.id] ? ' on' : '') + '" data-id="' + esc(e.id) + '">'
        + '<div class="m-bav-cb"></div>'
        + '<div class="m-bav-nm">' + esc(e.n) + '<span class="m-bav-lv">Lv.' + e.lv + '</span></div>'
        + '</div>';
    }
    box.innerHTML = html;
    var clr = document.getElementById('m-bav-clear');
    if (clr) clr.disabled = !AFK_BOSSAVOID.picked(_panelMap).length;
  }

  function toggleId(id) {
    var ids = AFK_BOSSAVOID.picked(_panelMap);
    var at = ids.indexOf(id);
    if (at < 0) ids.push(id); else ids.splice(at, 1);
    setPicked(_panelMap, ids);
    renderRows();
    syncButton();
  }

  function buildModal() {
    if (document.getElementById('m-bav-modal')) return;
    var wrap = document.createElement('div');
    wrap.id = 'm-bav-modal';
    wrap.innerHTML =
      '<div class="m-bav-box">'
      + '<div class="m-bav-head"><span id="m-bav-title">迴避哪些頭目</span><button type="button" id="m-bav-x">✕</button></div>'
      + '<div id="m-bav-list"></div>'
      + '<div class="m-bav-foot"><button type="button" class="m-bav-btn" id="m-bav-clear">全部迴避</button></div>'
      + '</div>';
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    document.getElementById('m-bav-x').addEventListener('click', close);
    document.getElementById('m-bav-clear').addEventListener('click', function () {
      setPicked(_panelMap, []); renderRows(); syncButton();
    });
    document.getElementById('m-bav-list').addEventListener('click', function (e) {
      var row = e.target.closest ? e.target.closest('.m-bav-row') : null;
      if (row) toggleId(row.getAttribute('data-id'));
    });
  }

  function openPanel() {
    buildModal();
    _panelMap = curMap();
    var t = document.getElementById('m-bav-title');
    var lab = mapLabel(_panelMap);
    if (t) t.textContent = '迴避哪些頭目' + (lab ? ' · ' + lab : '');
    renderRows();
    document.getElementById('m-bav-modal').style.display = 'flex';
    layer = (window.AFK_UI && AFK_UI.openLayer) ? AFK_UI.openLayer(doClose) : null;   // 手機返回鍵 / ESC 可關
  }
  function close() { if (layer && window.AFK_UI) AFK_UI.closeLayer(layer); else doClose(); }
  function doClose() {
    layer = null;
    var m = document.getElementById('m-bav-modal');
    if (m) m.style.display = 'none';
  }

  // ── 入口：緊接在上游「迴避頭目(瞬移卷軸)」那一列下面 ───────────────
  //   放這裡而不是自動化分頁底部的外掛列：這是那顆勾選框的細部設定，隔一整頁玩家不會把兩件事聯想在一起。
  function syncButton() {
    var b = document.getElementById('m-bav-entry');
    if (!b) return;
    var map = curMap();
    var ids = AFK_BOSSAVOID.picked(map);
    var txt;
    if (!bossesOf(map).length) txt = '迴避對象：這張圖沒有頭目';
    else if (!ids.length) txt = '迴避對象：全部';
    else if (ids.length === 1 && DB.mobs[ids[0]]) txt = '迴避對象：' + DB.mobs[ids[0]].n;
    else txt = '迴避對象：' + ids.length + ' 隻';
    if (b.textContent !== txt) b.textContent = txt;
  }

  function injectEntry() {
    if (document.getElementById('m-bav-entry')) { syncButton(); return true; }
    var tp = document.getElementById('set-teleport');
    if (!tp) return false;
    var host = tp.closest('label');
    if (!host || !host.parentElement) return false;
    var b = document.createElement('button');
    b.id = 'm-bav-entry'; b.type = 'button';
    // col-span-2:那一排勾選框是 grid-cols-2,不佔滿兩欄的話按鈕會被塞進單一窄格、文字折成好幾行。
    //   (上游自己的「弓箭耗盡自動購買」那列也是這樣佔滿;此 class 在 index.html 已字面出現過＝預建置 css 裡有)
    b.className = 'm-bav-entrybtn col-span-2';
    b.addEventListener('click', openPanel);
    host.parentElement.insertBefore(b, host.nextSibling);
    syncButton();
    return true;
  }

  function injectCss() {
    if (document.getElementById('m-bav-css')) return;
    var st = document.createElement('style');
    st.id = 'm-bav-css';
    // z-index 9800：比照 afk-junkmgr——壓過手機底部導覽列(9600)與浮動日誌(9500)，仍低於 AFK_UI 的 alert/confirm。
    st.textContent = [
      // justify-self:start → 在 grid 裡不要被撐滿整列,按鈕貼著文字寬度;左邊縮排表示它屬於上面那顆勾選框
      '.m-bav-entrybtn{justify-self:start;margin:2px 0 4px 24px;padding:3px 10px;font-size:12px;font-family:inherit;white-space:nowrap;cursor:pointer;background:#1e293b;border:1px solid #475569;border-radius:6px;color:#93c5fd;}',
      '.m-bav-entrybtn:hover{background:#334155;}',
      '#m-bav-modal{position:fixed;inset:0;top:var(--orig-bar-h,0px);z-index:9800;background:rgba(0,0,0,.6);display:none;align-items:center;justify-content:center;padding:14px;}',
      '.m-bav-box{width:100%;max-width:420px;max-height:calc((100dvh - var(--orig-bar-h,0px)) * .9);display:flex;flex-direction:column;overflow:hidden;background:#0f172a;border:1px solid #475569;border-radius:12px;color:#e2e8f0;box-shadow:0 20px 60px rgba(0,0,0,.6);}',
      '.m-bav-head{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 14px;font-size:15px;font-weight:bold;color:#fbbf24;border-bottom:1px solid #334155;}',
      '.m-bav-head button{background:none;border:none;color:#94a3b8;font-size:18px;cursor:pointer;padding:0 4px;flex:none;}',
      '#m-bav-list{flex:1;min-height:80px;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;border-top:1px solid #1e293b;border-bottom:1px solid #1e293b;background:#0b1220;}',
      '.m-bav-row{display:flex;align-items:center;gap:9px;padding:9px 12px;border-bottom:1px solid #1e293b;cursor:pointer;user-select:none;-webkit-user-select:none;}',
      '.m-bav-row:hover{background:#152034;}',
      '.m-bav-row.on{background:#3b2a08;}',
      '.m-bav-cb{flex:none;width:17px;height:17px;border:1px solid #64748b;border-radius:4px;background:#0f172a;position:relative;}',
      '.m-bav-row.on .m-bav-cb{background:#b45309;border-color:#d97706;}',
      '.m-bav-row.on .m-bav-cb::after{content:"✓";position:absolute;left:2px;top:-2px;font-size:14px;color:#fff;font-weight:bold;}',
      '.m-bav-nm{flex:1;min-width:0;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '.m-bav-lv{color:#64748b;font-size:11px;margin-left:6px;}',
      '.m-bav-empty{padding:26px 14px;text-align:center;color:#64748b;font-size:13px;}',
      '.m-bav-foot{flex:none;display:flex;gap:8px;padding:10px 14px;}',
      '.m-bav-btn{flex:1;cursor:pointer;border-radius:6px;padding:8px 6px;font-size:13px;background:#334155;border:1px solid #475569;color:#e2e8f0;font-family:inherit;}',
      '.m-bav-btn:hover{background:#475569;}',
      '.m-bav-btn:disabled{opacity:.45;cursor:default;background:#334155;}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(st);
  }

  function init() {
    injectCss();
    injectEntry();
    // 勾選框那一列是靜態 DOM，但換地圖/換角色時按鈕文字要跟著變；順便兜「入口被重繪洗掉」的情況。
    setInterval(function () { if (document.hidden) return; if (!injectEntry()) return; syncButton(); }, 1500);   // 純 DOM,背景分頁跳過(迴避邏輯在 autoActions wrapper,不受影響)
    try { console.log('[AFK-bossavoid] hooks OK — 只迴避指定頭目已啟用。'); } catch (e) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

}catch(e){try{console.error("[pack] afk-bossavoid.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
