/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-questweapon.js, afk-expedition.js, afk-bracelet.js, afk-procfx.js, afk-craftlock.js, afk-mio.js, afk-sigil.js, afk-scarab.js, afk-balance1102.js, afk-goddess3.js, afk-village.js, afk-starroad.js, afk-craftui.js, afk-clanfix.js, afk-diacost.js, afk-fix1101.js */
;try{/*@ afk-questweapon.js */
/* ============================================================================
 * afk-questweapon.js — 新手任務與任務武器（玩家 2026-11-02 01:02；外掛開關 questweapon，預設開；經典模式不開放）
 *
 *   說話之島的「新手指導員 莉娜」：
 *   一、新手任務（Lv50 以下才能接；身上沒有見習武器時可以再接）：接下後打倒 30 隻怪物（哪裡的都可以）→ 交回給
 *       「見習的○○」（照職業，可以用到 Lv40）＋7，不能強化，每個角色只能拿一把。
 *   二、任務武器（每個角色只能拿一把）：「試煉的○○」（照職業，可以用到 Lv60）＋7，不能強化。
 *       完成 30 級職業試煉後在莉娜這裡領，或用 5 枚狩獵徽章（冒險者公會）在這裡換。
 *   兩把都是「等級超過就不能裝備」：Lv41／Lv61 以上裝不上去，已經裝著的會自動卸下。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'questweapon', name: '新手任務與任務武器（說話之島 莉娜）', group: '遊戲內容', seal: true,
    desc: '說話之島的新手指導員：Lv50 以下接新手任務，交回 Lv40 以下用的 +7 職業武器；完成 30 級職業試煉或用 5 枚狩獵徽章換 Lv60 以下用的 +7 職業武器；都不能強化、每個角色各一把' });
  if (T && !T.enabled('questweapon')) return;
  if (typeof DB === 'undefined' || !DB.items) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var QC = function (p) { return (typeof questCls === 'function') ? questCls(p) : (p && p.cls); };   // 11-16：覺醒職業照本職的任務線走
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var NPC_ID = 'npc_afk_novice', NPC_N = '新手指導員 莉娜', TOWN = 'town_talking';
  var KILLS = 30, ACCEPT_MAX = 50, EN = 7, BADGE_COST = 5;
  var CLS_N = { royal: '王族', knight: '騎士', mage: '法師', elf: '妖精', dark: '黑暗妖精', illusion: '幻術士', warrior: '戰士', dragon: '龍騎士' };
  // [來源武器, 名稱後綴, Lv40 加成, Lv60 加成]
  var BASE = {
    royal: ['wpn_longsword', '長劍'], knight: ['wpn_2hsword', '雙手劍'], mage: ['wpn_crystalwand', '魔杖'], elf: ['wpn_elfbow', '弓'],
    dark: ['wpn_dual_silver', '雙刀'], illusion: ['wpn_illu_wand', '魔杖'], warrior: ['wpn_warrior_trial_axe', '戰斧'], dragon: ['wpn_dragon_2h', '雙手劍']
  };
  var TIER = {
    40: { pre: '見習的', st: { hit: 2, dmgBonus: 2 }, cast: { mdmg: 2, magicHit: 2 }, c: 'text-emerald-300' },
    60: { pre: '試煉的', st: { hit: 4, dmgBonus: 4 }, cast: { mdmg: 4, magicHit: 3 }, c: 'text-sky-300' }
  };
  var idOf = function (cap, cls) { return 'afk_qw' + cap + '_' + cls; };
  var mk = function (cap, cls) {
    var b = BASE[cls], s = b && DB.items[b[0]], id = idOf(cap, cls); if (!s || DB.items[id]) return;
    var t = TIER[cap], d = JSON.parse(JSON.stringify(s));
    // Renaming a quest reward must keep its source weapon icon.
    d.img = typeof getIconUrl === 'function' ? getIconUrl(s) : s.img;
    ['legend', 'relic', 'procSkill', 'procRate', 'procRateBase', 'procRatePerEn', 'spellProc', 'gachaWeight', 'set'].forEach(function (k) { delete d[k]; });
    Object.assign(d, { n: t.pre + b[1], req: cls, safe: 0, p: 1000, gachaWeight: 0, noTrade: true, noEnhance: true, ttmiMaxLevel: cap, afkQuestWpn: cap, c: t.c,
      d: CLS_N[cls] + '專用。' + (cap === 40 ? '說話之島新手任務的獎勵' : '完成 30 級職業試煉（或用狩獵徽章換）的獎勵') + '，拿到時就是 +' + EN + '，不能強化；Lv' + cap + ' 以下才能裝備（等級超過會自動卸下）。每個角色只能拿一把。' });
    Object.keys(t.st).forEach(function (k) { d[k] = (Number(d[k]) || 0) + t.st[k]; });
    if (cls === 'mage' || cls === 'illusion') Object.keys(t.cast).forEach(function (k) { d[k] = (Number(d[k]) || 0) + t.cast[k]; });
    DB.items[id] = d;
    try { if (typeof WEAPON_TAGS !== 'undefined' && WEAPON_TAGS[b[0]] && !WEAPON_TAGS[id]) WEAPON_TAGS[id] = WEAPON_TAGS[b[0]].slice ? WEAPON_TAGS[b[0]].slice() : WEAPON_TAGS[b[0]]; } catch (e) {}
  };
  Object.keys(BASE).forEach(function (c) { mk(40, c); mk(60, c); });

  var store = function (p) { p = p || P(); if (!p) return null; if (!p.afkNovQ || typeof p.afkNovQ !== 'object') p.afkNovQ = { st: 0, kills: 0, w40: false, w60: false }; return p.afkNovQ; };
  var trial30 = function (p) {
    var role = QC(p);
    // The original Dark Elf trials keep their historical keys after the two NPCs exchanged levels.
    return [role + '15', role + '30', role + '45'].some(function (key) {
      var quest = TRIAL_Q[key];
      return quest && quest.lv === 30 && p.trialQ && p.trialQ[key] === 2;
    });
  };
  var give = function (p, cap) {
    var id = idOf(cap, QC(p)); if (!DB.items[id]) return false;
    var it = gainItem(id, 1, true, true); var got = (p.inv || []).filter(function (x) { return x && x.id === id; }).pop();
    if (got) got.en = EN;
    return !!(it || got);
  };
  // 玩家 11-11：Lv50 以下、身上（背包或裝備）沒有這把見習武器，就能再接一次
  var has40 = function (p) { var id = idOf(40, QC(p)), eq = p.eq || {}; return (p.inv || []).some(function (x) { return x && x.id === id; }) || Object.keys(eq).some(function (k) { return eq[k] && eq[k].id === id; }); };
  var again = function (p, q) { return q.st === 2 && (p.lv || 1) <= ACCEPT_MAX && !has40(p); };
  var accept = function () {
    var p = P(), q = store(p); if (!p || p.classicMode) return false;
    if (again(p, q)) q.st = 0;
    if (q.st) return false;
    if ((p.lv || 1) > ACCEPT_MAX) { sys('<span class="text-amber-300">' + NPC_N + '：這是給剛出發的冒險者的任務，Lv' + ACCEPT_MAX + ' 以下才能接。</span>'); return false; }
    q.st = 1; q.kills = 0; sys('<span class="text-amber-300 font-bold">' + NPC_N + '：</span>去外面打倒 ' + KILLS + ' 隻怪物，再回來找我。'); try { saveGame(); } catch (e) {} return true;
  };
  var complete = function () {
    var p = P(), q = store(p); if (!p || q.st !== 1 || q.kills < KILLS) return false;
    if (!give(p, 40)) return false;
    q.st = 2; q.w40 = true;
    sys('<span class="c-legend font-bold">' + NPC_N + '：新手任務完成！</span><span class="text-amber-200">你獲得了 ' + esc(DB.items[idOf(40, QC(p))].n) + ' +' + EN + '。</span>');
    try { saveGame(); renderTabs(); } catch (e) {} return true;
  };
  var claim60 = function (how) {
    var p = P(), q = store(p); if (!p || p.classicMode || q.w60) return false;
    if (how === 'trial') { if (!trial30(p)) { sys('還沒有完成 30 級職業試煉。'); return false; } }
    else {
      var H = W.__afkHunter, h = H && H.store ? H.store(p) : null;
      if (!h || (h.badges || 0) < BADGE_COST) { sys('<span class="text-amber-300">狩獵徽章不夠（要 ' + BADGE_COST + ' 枚）。</span>'); return false; }
      h.badges -= BADGE_COST;
    }
    if (!give(p, 60)) return false;
    q.w60 = true;
    sys('<span class="c-legend font-bold">' + NPC_N + '：</span><span class="text-amber-200">你獲得了 ' + esc(DB.items[idOf(60, QC(p))].n) + ' +' + EN + '。</span>');
    try { saveGame(); renderTabs(); } catch (e) {} return true;
  };
  // 30 級職業試煉交付時直接發（還沒拿過的話）
  if (typeof W.trialQComplete === 'function') {
    var oDone = W.trialQComplete;
    W.trialQComplete = function (key) {
      var p = P(), before = p && p.trialQ ? p.trialQ[key] : 0, r = oDone.apply(this, arguments);
      try { var c = typeof TRIAL_Q !== 'undefined' && TRIAL_Q[key]; if (p && c && c.lv === 30 && !c.afkSaga && before === 1 && p.trialQ[key] === 2 && !p.classicMode && !store(p).w60) claim60('trial'); } catch (e) {}
      return r;
    };
    try { (0, eval)('trialQComplete = window.trialQComplete'); } catch (e) {}
  }
  // 擊殺計數
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = mapState && mapState.mobs ? mapState.mobs[idx] : null, was = m && !m._dead, r = oKill.apply(this, arguments);
      try { var p = P(), q = p && p.afkNovQ; if (q && q.st === 1 && was && m._dead && m.race !== '建築' && q.kills < KILLS) { q.kills++; if (q.kills === KILLS) sys('<span class="text-emerald-300">新手任務：已經打倒 ' + KILLS + ' 隻怪物，回說話之島找' + NPC_N + '。</span>'); } } catch (e) {}
      return r;
    };
  }
  // 等級超過：不能裝、裝著的卸下
  var tooHigh = function (p, d) { return !!(d && d.afkQuestWpn && (p.lv || 1) > d.afkQuestWpn); };
  if (typeof W.equipItem === 'function') {
    var oEq = W.equipItem;
    W.equipItem = function (item) {
      var p = P(), d = item && DB.items[item.id];
      if (p && tooHigh(p, d)) { sys('<span class="text-amber-300">「' + esc(d.n) + '」限 Lv' + d.afkQuestWpn + ' 以下才能裝備。</span>'); return; }
      return oEq.apply(this, arguments);
    };
    try { (0, eval)('equipItem = window.equipItem'); } catch (e) {}
  }
  var lastCheck = 0;
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var r = oTick.apply(this, arguments);
      try {
        var t = (typeof state !== 'undefined' && state.ticks) || 0; if (t - lastCheck < 50 && t >= lastCheck) return r; lastCheck = t;
        var p = P(); if (!p || !p.eq) return r;
        ['wpn', 'offwpn'].forEach(function (k) { var e = p.eq[k], d = e && DB.items[e.id]; if (tooHigh(p, d) && typeof unequipItem === 'function') { unequipItem(k); sys('<span class="text-amber-300">等級超過 Lv' + d.afkQuestWpn + '，「' + esc(d.n) + '」已經卸下。</span>'); } });
      } catch (e) {}
      return r;
    };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }

  // NPC
  try {
    var L = W.__afkLore;
    var def = { id: NPC_ID, n: NPC_N, title: '新手任務', type: 'quest', classicHide: true, d: '在說話之島照顧剛出發的冒險者。發新手任務，也替完成職業試煉的人準備任務武器。' };
    if (L && L.addNpc) L.addNpc(TOWN, def, null, null); else if (DB.towns[TOWN]) DB.towns[TOWN].npcs.push(def);
  } catch (e) {}
  var render = function (div) {
    var p = P(); if (!p || !div) return;
    var q = store(p), w40 = DB.items[idOf(40, QC(p))], w60 = DB.items[idOf(60, QC(p))], H = W.__afkHunter, badges = H && H.store ? (H.store(p).badges || 0) : 0;
    var box = function (title, body) { return '<div style="margin:10px 0;padding:10px 12px;border:1px solid #6b4e36;border-radius:6px;background:rgba(40,39,48,.6)"><div style="font-weight:bold;color:#e7d2a7;margin-bottom:6px">' + title + '</div>' + body + '</div>'; };
    var btn = function (act, label, ok) { return '<button class="btn ' + (ok ? 'bg-amber-800 hover:bg-amber-700' : 'bg-slate-700 opacity-60') + ' py-1.5 px-3 font-bold" data-afk-nq="' + act + '"' + (ok ? '' : ' disabled') + '>' + label + '</button>'; };
    if (p.classicMode) { div.innerHTML = '<div class="p-4 text-slate-300">' + NPC_N + '：經典模式不開放。</div>'; return; }
    var h = '<div class="p-4 text-slate-300 leading-relaxed" id="afk-novq">';
    var s1 = '獎勵：<b class="text-emerald-300">' + esc(w40 ? w40.n : '') + ' +' + EN + '</b>（Lv40 以下用、不能強化）。';
    if (q.st === 2 && again(p, q)) s1 += '<div class="mt-1">你身上已經沒有見習武器了，Lv' + ACCEPT_MAX + ' 以下可以再接一次。</div><div class="mt-2">' + btn('accept', '再接一次新手任務', true) + '</div>';
    else if (q.st === 2) s1 += '<div class="text-emerald-400 mt-1">✅ 已完成。</div>';
    else if (q.st === 1) s1 += '<div class="mt-1">打倒怪物：<b class="' + (q.kills >= KILLS ? 'text-emerald-300' : 'text-amber-200') + '">' + q.kills + '／' + KILLS + '</b></div><div class="mt-2">' + btn('done', '交回任務', q.kills >= KILLS) + '</div>';
    else s1 += '<div class="mt-1">打倒 ' + KILLS + ' 隻怪物（哪裡的都可以）。Lv' + ACCEPT_MAX + ' 以下才能接。</div><div class="mt-2">' + btn('accept', '接下新手任務', (p.lv || 1) <= ACCEPT_MAX) + '</div>';
    h += box('🌱 新手任務', s1);
    var s2 = '獎勵：<b class="text-sky-300">' + esc(w60 ? w60.n : '') + ' +' + EN + '</b>（Lv60 以下用、不能強化），每個角色只能拿一把。';
    if (q.w60) s2 += '<div class="text-emerald-400 mt-1">✅ 已經領過。</div>';
    else s2 += '<div class="mt-2" style="display:flex;gap:8px;flex-wrap:wrap">' + btn('trial', '完成 30 級職業試煉的獎勵', trial30(p)) + btn('badge', '用 ' + BADGE_COST + ' 枚狩獵徽章換（有 ' + badges + ' 枚）', badges >= BADGE_COST) + '</div>';
    h += box('⚔️ 任務武器', s2) + '</div>';
    div.innerHTML = h;
    div.querySelectorAll('[data-afk-nq]').forEach(function (b) { b.onclick = function () { var a = b.getAttribute('data-afk-nq'); if (a === 'accept') accept(); else if (a === 'done') complete(); else claim60(a); render(div); }; });
  };
  if (typeof W.interactNPC === 'function') {
    var oNpc = W.interactNPC;
    W.interactNPC = function (npcId) {
      var r = oNpc.apply(this, arguments);
      try { if (npcId === NPC_ID) render(document.getElementById('interaction-content')); } catch (e) { console.warn('[AFK-questweapon]', e); }
      return r;
    };
  }
  W.__afkQuestWeapon = { NPC_ID: NPC_ID, KILLS: KILLS, ACCEPT_MAX: ACCEPT_MAX, EN: EN, BADGE_COST: BADGE_COST, idOf: idOf, store: store, accept: accept, complete: complete, claim60: claim60, render: render };
})();

}catch(e){try{console.error("[pack] afk-questweapon.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-expedition.js */
/* ============================================================================
 * afk-expedition.js — 冒險者遠征與刻印石；轉生後的聖物、手環、刻印欄位（玩家 2026-11-02 01:02；外掛開關 expedition，預設開；經典模式不開放）
 *
 *   一、轉生欄位：轉生後（一轉起）裝備視窗第二頁多三格——聖物（魔法娃娃的位置）、手環（戒指左 1 的位置）、刻印（戒指右 1 的位置）。
 *       聖物、手環目前還沒有能裝的道具（先開欄位）；刻印只能裝刻印石。核心補丁 83 負責畫格子。
 *   二、遠征點數（每個角色各自計算）：打倒這 6 個副本的最後頭目，每個副本每天（本機日期）第一次給 10 點：
 *       四龍副本（被侵蝕的時空安塔瑞斯、破滅的時空法利昂、深淵的時空巴拉卡斯、災厄的時空林德拜爾）、哈汀的時空（大魔法師 哈汀）、闇龍的低語（闇龍 哈爾巴斯）。
 *       不分難度；在席琳夢域鏡打倒 ×1.5（15 點，可以超過一天 60 點）。時空裂痕、靈魂石訓練所、暗夢星迴裡打倒的不算。
 *       升上位者那一段（下位者 → 上位者）只有夢域鏡給點，而且 ×0.8（每個副本 8 點、一天 48 點，500 點約 11 天）。
 *   三、遠征位階（在冒險者公會旁的「遠征隊長 托爾」升階；升階花掉點數）：
 *       無段者：S 級冒險者，而且 S 級的武器、防具、飾品三件遺物都換過，100 點
 *       初段：200 點　下位者：300 點　上位者：500 點（只計夢域鏡的點數）
 *       每升一階給該階的刻印石（裝在刻印欄位，限轉生後；只能裝一顆）：
 *         無段者的刻印石：打一轉女神（初次輪迴）時受到女神與使徒的傷害 −5%、對它們的傷害 +5%；藥水恢復量 +5%
 *         初段者的刻印石：終焉第一階層（席琳夢境，轉生後）同上；藥水恢復量 +10%
 *         下位者的刻印石：終焉第二階層（席琳幻影）同上；藥水恢復量 +15%
 *         上位者的刻印石：終焉第三階層（席琳伴身）同上；藥水恢復量 +20%；受到的異常狀態持續時間 −10%
 *       每顆只對自己那一場有效（不疊加低階的效果）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'expedition', name: '冒險者遠征與遠征徽記（轉生欄位）', group: '遊戲內容', seal: true,
    desc: '轉生後開聖物、手環、遠征徽記欄位；打四龍副本、哈汀的時空、闇龍的低語給遠征點數，在遠征隊長升遠征位階、拿遠征徽記（打女神時的減傷、增傷與藥水恢復量）' });
  var on = function () { return !T || T.enabled('expedition'); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var today = function () { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

  // ── 一、轉生欄位 ──
  var SLOTS = { holy: '聖物', bracelet: '手環', bracelet2: '手環', engrave: '遠征徽記' };
  var slotOn = function (p) { return !!(p && on() && !p.classicMode && (p.rebirth || 0) > 0); };
  W.__afkRebirthSlotOn = slotOn;
  // 聖物格：轉生後，或身上有日輪聖甲蟲（afk-scarab 設 __afkScarabOwns；核心補丁 89）
  W.__afkHolySlotOn = function (p) { if (!p || p.classicMode) return false; if (slotOn(p)) return true; try { return !!(W.__afkScarabOwns && W.__afkScarabOwns(p)); } catch (e) { return false; } };
  if (typeof W.equipItem === 'function') {
    var oEq = W.equipItem;
    W.equipItem = function (item) {
      var p = P(), d = item && DB.items[item.id];
      if (p && d && SLOTS[d.slot] && !d.afkScarab && !slotOn(p)) {   // 日輪聖甲蟲不用轉生（afk-scarab）
        sys('<span class="text-amber-300">「' + esc(d.n) + '」要裝在' + SLOTS[d.slot] + '欄位，轉生後才會開放。</span>'); return; }
      return oEq.apply(this, arguments);
    };
    try { (0, eval)('equipItem = window.equipItem'); } catch (e) {}
  }
  try {
    var css = document.createElement('style'); css.id = 'afk-reb-slot-css';
    css.textContent = '.equipment-slot-lbl{position:absolute;left:0;right:0;bottom:2px;text-align:center;font-size:10px;font-weight:bold;color:#c4b5fd;text-shadow:0 0 2px #000,0 0 2px #000;pointer-events:none}';
    document.head.appendChild(css);
  } catch (e) {}

  // ── 刻印石 ──
  var RANKS = [
    { key: 'none', n: '（尚未入階）' },
    { key: 'r1', n: '無段者', cost: 100, stone: 'afk_engrave_1', pot: 5, fight: 'novice', fightN: '一轉女神（初次輪迴）', c: '#a3e635' },
    { key: 'r2', n: '初段', cost: 200, stone: 'afk_engrave_2', pot: 10, fight: 'first', fightN: '終焉第一階層（席琳夢境）', c: '#38bdf8' },
    { key: 'r3', n: '下位者', cost: 300, stone: 'afk_engrave_3', pot: 15, fight: 'tier2', fightN: '終焉第二階層（席琳幻影）', c: '#c084fc' },
    { key: 'r4', n: '上位者', cost: 500, stone: 'afk_engrave_4', pot: 20, fight: 'tier3', fightN: '終焉第三階層（席琳伴身）', c: '#fbbf24', debuff: 0.9, dreamOnly: 0.8 }
  ];
  var DMG = 0.05;
  RANKS.slice(1).forEach(function (r) {
    if (DB.items[r.stone]) return;
    DB.items[r.stone] = { n: r.n + '的遠征徽記', type: 'acc', slot: 'engrave', req: 'all', safe: 0, p: 0, gachaWeight: 0, noTrade: true, noEnhance: true, noSell: true, c: 'text-violet-300',
      img: 'assets/icons/items/靈魂之球.png', afkEngrave: RANKS.indexOf(r),
      d: '遠征位階「' + r.n + '」的證明。裝在遠征徽記欄位（轉生後才開放）。打' + r.fightN + '時受到的傷害 −5%、造成的傷害 +5%；藥水恢復量 +' + r.pot + '%' + (r.debuff ? '；受到的異常狀態持續時間 −10%' : '') + '。' };
  });
  var stoneOf = function (a) { var e = a && a.eq && a.eq.engrave, d = e && DB.items[e.id]; return d && d.afkEngrave ? RANKS[d.afkEngrave] : null; };
  var fightNow = function () {
    var s = S(); if (!s._afkFinal) return null;
    var m = s._afkFinalMode || 'first';
    if (m === 'first') return s._afkFinalNovice ? 'novice' : 'first';
    return m;   // tier2／tier3（second＝二轉決戰、solo 不算）
  };
  var godSide = function (m) { return !!(m && (m._afkFinal || m._afkApostle)); };
  var stoneActive = function (a) { var r = stoneOf(a); return !!(r && on() && slotOn(a) && fightNow() === r.fight); };
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob) { return godSide(mob) && stoneActive(ent) ? 1 - DMG : 1; });
  var prevIn = W.__afkIncomingMod;
  W.__afkIncomingMod = function (t, dmg) { var v = typeof prevIn === 'function' ? prevIn.apply(this, arguments) : dmg; try { if (stoneActive(t)) v = v * (1 - DMG); } catch (e) {} return v; };
  var hooked = false;
  var hook = function () {
    var C = W.AFK_CARD_COMBAT; if (hooked || !C || typeof C.damage !== 'function' || C.damage.__afkEngrave) return; hooked = true;
    var o = C.damage;
    C.damage = function (actor, target) { var v = o.apply(this, arguments); try { if (v > 0 && godSide(target) && stoneActive(actor)) v = Math.floor(v * (1 + DMG)); } catch (e) {} return v; };
    C.damage.__afkEngrave = true;
  };
  hook(); W.addEventListener('load', hook);
  if (typeof W.playerEquipPotionBonusPct === 'function') {
    var oPot = W.playerEquipPotionBonusPct;
    W.playerEquipPotionBonusPct = function () { var v = oPot.apply(this, arguments); try { var p = P(), r = stoneOf(p); if (r && on() && slotOn(p)) v += r.pot; } catch (e) {} return v; };
    try { (0, eval)('playerEquipPotionBonusPct = window.playerEquipPotionBonusPct'); } catch (e) {}
  }
  // 上位者：異常狀態持續時間 −10%（每 tick 看新上身或被刷新的狀態，跟粹煉之魂同一套做法）
  var DEBUFFS = ['stun', 'freeze', 'stone', 'poison', 'burn', 'scald', 'bleed', 'sleep', 'silence', 'paralyze', 'magicseal', 'armorBreak', 'slowAtk', 'bind',
    'blind', 'weaken', 'disease', 'potionFrost', 'foulWater', 'slow', 'broken', 'confuse', 'panic', 'terror', 'fragile', 'curse', 'decay', 'mrhalf'];
  var lastSt = new WeakMap();
  var debuffTick = function () {
    var p = P(); if (!p || p.classicMode || !on()) return;
    [p].concat(GiranPartyView.combatAllies(p)).forEach(function (a) {
      var r = stoneOf(a), st = a && a.statuses; if (!st || !r || !r.debuff || !slotOn(a)) { if (a) lastSt.delete(a); return; }
      var prev = lastSt.get(a) || {}, now = {};
      DEBUFFS.forEach(function (k) { var v = Number(st[k]) || 0; if (v > 0 && v > (Number(prev[k]) || 0)) { v = Math.max(Number(prev[k]) || 0, Math.max(1, Math.round(v * r.debuff))); st[k] = v; } now[k] = v; });
      lastSt.set(a, now);
    });
  };

  // ── 二、遠征點數 ──
  var DUNG = { ant_antharas_s7: '侵蝕的安塔瑞斯巢穴', cr_fafurion_d7: '法利昂副本', cr_valakas_d7: '巴拉卡斯副本', cr_lindvior_d7: '林德拜爾副本', afk_hd_hardin: '哈汀的時空', afk_hp_halpas: '闇龍的低語' };
  var BASE = 10, DREAM_X = 1.5, NAMES = null;
  var byName = function () { if (!NAMES) { NAMES = {}; Object.keys(DUNG).forEach(function (k) { if (DB.mobs[k]) NAMES[DB.mobs[k].n] = k; }); } return NAMES; };
  var store = function (p) {
    p = p || P(); if (!p) return null;
    if (!p.afkExped || typeof p.afkExped !== 'object') p.afkExped = { pts: 0, rank: 0, day: '', got: {}, total: 0 };
    var x = p.afkExped; if (x.day !== today()) { x.day = today(); x.got = {}; } return x;
  };
  var dream = function () { var p = P(); return !!(p && p.sherineDream && p.sherineMad); };
  var excluded = function () { var s = S(), cur = (typeof mapState !== 'undefined' && mapState && mapState.current) || ''; return !!(s.riftRun || s.dreamStar || cur === 'afk_soul_room' || cur === 'rift_battle'); };
  var award = function (mobId) {
    var p = P(); if (!p || p.classicMode || !on() || !DUNG[mobId] || excluded()) return 0;
    var x = store(p); if (x.got[mobId]) return 0;
    var pts;
    if (x.rank === 3) { if (!dream()) return 0; pts = Math.round(BASE * RANKS[4].dreamOnly); }   // 下位者 → 上位者：只有夢域鏡，×0.8
    else pts = Math.round(BASE * (dream() ? DREAM_X : 1));
    x.got[mobId] = pts; x.pts += pts; x.total = (x.total || 0) + pts;
    sys('<span class="text-violet-300 font-bold">🧭 遠征：打倒' + esc(DUNG[mobId]) + '的最後頭目，遠征點數 +' + pts + '（目前 ' + x.pts + ' 點）。</span>');
    return pts;
  };
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = mapState && mapState.mobs ? mapState.mobs[idx] : null, id = m && (DUNG[m.mobId] ? m.mobId : byName()[m.n]), was = m && !m._dead;
      var r = oKill.apply(this, arguments);
      try { if (was && m._dead && id && DUNG[id]) award(id); } catch (e) { console.warn('[AFK-expedition] award', e); }
      return r;
    };
  }
  var sReady = function (p) {
    var H = W.__afkHunter; if (!H || !H.isS || !H.isS(p)) return '要先成為 S 級冒險者';
    var h = H.store(p), n = h && h.relics ? Object.keys(h.relics).filter(function (k) { return h.relics[k]; }).length : 0;
    return n >= 3 ? '' : 'S 級的武器、防具、飾品三件遺物還沒換完（' + n + '／3）';
  };
  var whyNot = function (p) {
    var x = store(p); if (!p || p.classicMode) return '經典模式不開放';
    if (x.rank >= 4) return '已經是最高位階';
    var next = RANKS[x.rank + 1];
    if (x.rank === 0) { var w = sReady(p); if (w) return w; }
    if (x.pts < next.cost) return '遠征點數不夠（' + x.pts + '／' + next.cost + '）';
    return '';
  };
  var promote = function () {
    var p = P(), w = whyNot(p); if (w) { sys('<span class="text-amber-300">遠征隊長：' + esc(w) + '。</span>'); return false; }
    var x = store(p), next = RANKS[x.rank + 1];
    x.pts -= next.cost; x.rank++;
    try { gainItem(next.stone, 1, true, true); } catch (e) {}
    sys('<span class="c-legend font-bold">🧭 遠征位階升為「' + next.n + '」！</span><span class="text-violet-300">獲得 ' + esc(DB.items[next.stone].n) + '。</span>');
    try { saveGame(); renderTabs(); } catch (e) {}
    return true;
  };

  // ── 遠征隊長 ──
  var NPC_ID = 'npc_afk_exped', NPC_N = '遠征隊長 托爾';
  try {
    var L = W.__afkLore;
    ['town_talking', 'town_giran', 'town_aden', 'town_oren'].forEach(function (t) {
      var def = { id: NPC_ID, n: NPC_N, title: '冒險者遠征', type: 'quest', classicHide: true, d: '帶領 S 級冒險者遠征各大副本的隊長。替遠征隊員評定位階，頒發遠征徽記。' };
      if (L && L.addNpc) L.addNpc(t, def, '949', null); else if (DB.towns[t]) DB.towns[t].npcs.push(def);
    });
  } catch (e) {}
  var render = function (div) {
    var p = P(); if (!p || !div) return;
    if (p.classicMode || !on()) { div.innerHTML = '<div class="p-4 text-slate-300">' + NPC_N + '：經典模式不開放。</div>'; return; }
    var x = store(p), cur = RANKS[x.rank], next = RANKS[x.rank + 1], w = whyNot(p);
    var rows = Object.keys(DUNG).map(function (k) { var g = x.got[k]; return '<tr><td style="padding:3px 8px">' + esc(DUNG[k]) + '</td><td style="padding:3px 8px;color:' + (g ? '#4ade80' : '#94a3b8') + '">' + (g ? '今天已拿 ' + g + ' 點' : '今天還沒拿') + '</td></tr>'; }).join('');
    var h = '<div class="p-4 text-slate-300 leading-relaxed" id="afk-exped">'
      + '<div style="font-size:15px;font-weight:bold;color:#e7d2a7">🧭 冒險者遠征</div>'
      + '<div class="mt-1">目前位階：<b style="color:' + (cur.c || '#94a3b8') + '">' + cur.n + '</b>　遠征點數：<b class="text-amber-200">' + x.pts + '</b></div>'
      + '<div class="text-xs text-slate-400 mt-1">四龍副本、哈汀的時空、闇龍的低語的最後頭目：每個副本每天第一次 10 點，席琳夢域鏡 ×1.5' + (x.rank === 3 ? '；<b class="text-amber-300">升上位者這一段只有夢域鏡給點，而且 ×0.8（每個 8 點）</b>' : '') + '。</div>'
      + '<table style="margin:8px 0;font-size:13px">' + rows + '</table>';
    if (next) h += '<div style="margin:8px 0;padding:10px;border:1px solid #6b4e36;border-radius:6px">下一階：<b style="color:' + next.c + '">' + next.n + '</b>（' + next.cost + ' 點' + (x.rank === 0 ? '，要 S 級冒險者並換完三件 S 級遺物' : '') + '）→ 獎勵 ' + esc(DB.items[next.stone].n)
      + '<div class="text-xs text-slate-400 mt-1">' + esc(DB.items[next.stone].d) + '</div>'
      + '<div class="mt-2"><button class="btn ' + (w ? 'bg-slate-700 opacity-60' : 'bg-amber-800 hover:bg-amber-700') + ' py-1.5 px-3 font-bold" data-afk-ex="up"' + (w ? ' disabled' : '') + '>升階</button>' + (w ? ' <span class="text-xs text-red-300">' + esc(w) + '</span>' : '') + '</div></div>';
    else h += '<div class="text-emerald-400">已經是最高位階（上位者）。</div>';
    h += '<div class="text-xs text-slate-400">遠征徽記裝在裝備視窗第二頁的「遠征徽記」欄位（轉生後才開放），一次只能裝一顆；每顆只對自己那一場女神有效。</div></div>';
    div.innerHTML = h;
    var b = div.querySelector('[data-afk-ex="up"]'); if (b) b.onclick = function () { promote(); render(div); };
  };
  if (typeof W.interactNPC === 'function') {
    var oNpc = W.interactNPC;
    W.interactNPC = function (npcId) {
      var r = oNpc.apply(this, arguments);
      try { if (npcId === NPC_ID) render(document.getElementById('interaction-content')); } catch (e) { console.warn('[AFK-expedition]', e); }
      return r;
    };
  }
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () { var r = oTick.apply(this, arguments); try { debuffTick(); } catch (e) {} return r; };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }
  W.__afkExpedition = { RANKS: RANKS, DUNG: DUNG, BASE: BASE, DREAM_X: DREAM_X, DMG: DMG, SLOTS: SLOTS, slotOn: slotOn, store: store, award: award, whyNot: whyNot, promote: promote, stoneOf: stoneOf, stoneActive: stoneActive, fightNow: fightNow, render: render, NPC_ID: NPC_ID };
})();

}catch(e){try{console.error("[pack] afk-expedition.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-bracelet.js */
/* ============================================================================
 * afk-bracelet.js — 手環系統（靈魂石王的專屬掉落；玩家 2026-11-02 02:56；外掛開關 bracelet，預設開；經典模式不開放）
 *
 *   一、材料（只在「靈魂石訓練所」打倒靈魂石叫出來的王才會掉）：
 *       ‧深淵靈魂：每次必掉，數量＝頭目等級 ÷ 4（最少 5；Lv60＝15、Lv100＝25）
 *       ‧意志抵抗精華：1%
 *       ‧胤魂石：深淵靈魂 1,000 → 1 顆（席琳神殿「手環工匠 赫菲」）
 *   二、手環（裝在手環欄位，轉生後才開放；兩格，在裝備視窗第二頁戒指右邊的位置；同一種只能裝一個）：在赫菲用深淵靈魂 1,000 換一個（六種任選），初始 0 階，可以升到 3 階：
 *       升 1 階：同一種 0 階手環 2 個合成 1 個 1 階　升 2 階：胤魂石 ×3　升 3 階：破空石 ×5＋意志抵抗精華 ×100＋胤魂石 ×5
 *   三、效果（0／1／2／3 階）：
 *       抵抗之手環（異常狀態抵抗，所有異常一起算）：5／10／15／25%
 *       元素之手環（火、水、風、地、無五種屬性抗性）：各 +8／15／25／40
 *       負重之手環（負重上限）：+300／600／1,000／1,500
 *       力量之手環（面板）：最大 HP +150／300／500／800、最大 MP +50／100／200／300、傷害減免 +1／2／3／5
 *       馴獸之手環（寵物、召喚物）：傷害 +3／6／10／15、命中 +3／6／10／15
 *       共鳴之手環（組合）：元素之手環一半的抗性＋馴獸之手環一半的寵物加成；升滿 3 階再加上力量之手環一半的面板加成
 *   四、織羽手環（玩家 2026-11-02 22:15）：六種手環各一個 3 階（背包裡、沒上鎖）交給赫菲，合成一個織羽手環；每個角色只能擁有一個（背包、身上、倉庫一起算）。
 *       效果＝六種 3 階全部加總 ×1.2，再加寵物傷害／命中 +25、無屬性抗性 +50：
 *       異常狀態抵抗 30%、火水風地抗性各 72、無屬性抗性 122、負重 +1,800、最大 HP +1,440、最大 MP +540、傷害減免 +10、寵物與召喚物傷害／命中 +53。
 *       它是自己一種，可以和其他任一種手環一起裝。
 *   圖示：用遊戲裡「食屍鬼的手環」的圖改成六種顏色（不能從網路抓圖）；織羽手環另外一張白金色。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'bracelet', name: '手環系統（靈魂石王掉落）', group: '遊戲內容', seal: true,
    desc: '靈魂石訓練所的王掉深淵靈魂與意志抵抗精華，在席琳神殿的手環工匠換六種手環（抵抗、元素、負重、力量、馴獸、共鳴），各可升到 3 階；裝在轉生後的手環欄位' });
  if (T && !T.enabled('bracelet')) return;
  if (typeof DB === 'undefined' || !DB.items) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };

  var SOUL = 'afk_abyss_soul', ESS = 'afk_will_essence', YIN = 'afk_yin_stone', VOID = 'afk_void_stone';
  var COST = { brace: 1000, yin: 1000, up1: 2, up2: { yin: 3 }, up3: { void: 5, ess: 100, yin: 5 } };
  var DROP = { ess: 0.01, min: 5, perLv: 0.25 };
  var mat = function (id, n, c, img, d) { if (!DB.items[id]) DB.items[id] = { n: n, type: 'etc', p: 0, c: c, img: img, gachaWeight: 0, noJunk: true, d: d }; };
  mat(SOUL, '深淵靈魂', 'text-violet-300', 'assets/icons/items/失去光明的靈魂.png', '靈魂石訓練所的王留下的魂魄。席琳神殿的手環工匠 赫菲收 1,000 個換一個手環或一顆胤魂石。');
  mat(ESS, '意志抵抗精華', 'text-rose-300', 'assets/icons/ttmi/i159.png', '靈魂石訓練所的王 1% 掉落。升 3 階手環要 100 個。');
  mat(YIN, '胤魂石', 'text-amber-300', 'assets/icons/items/靈魂之球.png', '深淵靈魂 1,000 個凝成的石頭。升 2 階手環要 3 顆、升 3 階要 5 顆。');

  var LV = [0, 1, 2, 3], LV_N = ['', '·壹', '·貳', '·參'];
  var VAL = {
    resist: { abnormalResist: [5, 10, 15, 25] },
    element: { res: [8, 15, 25, 40] },
    weight: { weightCap: [300, 600, 1000, 1500] },
    panel: { mhp: [150, 300, 500, 800], mmp: [50, 100, 200, 300], dr: [1, 2, 3, 5] },
    pet: { petDmg: [3, 6, 10, 15], petHit: [3, 6, 10, 15] }
  };
  var TYPES = [
    ['resist', '抵抗之手環', 'text-orange-300'], ['element', '元素之手環', 'text-sky-300'], ['weight', '負重之手環', 'text-yellow-200'],
    ['panel', '力量之手環', 'text-red-300'], ['pet', '馴獸之手環', 'text-emerald-300'], ['combo', '共鳴之手環', 'text-fuchsia-300']
  ];
  var RES = ['resFire', 'resWater', 'resWind', 'resEarth', 'resNone'];
  var statsOf = function (type, lv) {
    var o = {}, half = function (v) { return Math.round(v / 2); };
    var put = function (t, k) {
      var V = VAL[t]; Object.keys(V).forEach(function (key) {
        var v = k ? half(V[key][lv]) : V[key][lv];
        if (key === 'res') RES.forEach(function (r) { o[r] = (o[r] || 0) + v; }); else o[key] = (o[key] || 0) + v;
      });
    };
    if (type === 'combo') { put('element', true); put('pet', true); if (lv >= 3) put('panel', true); }
    else put(type, false);
    return o;
  };
  var txtOf = function (o) {
    var t = [];
    if (o.abnormalResist) t.push('異常狀態抵抗 +' + o.abnormalResist + '%');
    if (o.resFire && o.resNone && o.resNone !== o.resFire) { t.push('火水風地屬性抗性各 +' + o.resFire); t.push('無屬性抗性 +' + o.resNone); }
    else if (o.resFire) t.push('火水風地無屬性抗性各 +' + o.resFire);
    if (o.weightCap) t.push('負重上限 +' + o.weightCap.toLocaleString());
    if (o.mhp) t.push('最大 HP +' + o.mhp.toLocaleString()); if (o.mmp) t.push('最大 MP +' + o.mmp.toLocaleString()); if (o.dr) t.push('傷害減免 +' + o.dr);
    if (o.petDmg) t.push('寵物與召喚物傷害 +' + o.petDmg + '、命中 +' + o.petHit);
    return t.join('、');
  };
  var idOf = function (type, lv) { return 'afk_brace_' + type + '_' + lv; };
  // 手環圖：玩家 2026-11-05 給的波西米亞＋埃及風新圖放在 brace-art/（scripts/build-brace-icons.py 產生）；還沒有新圖的種類用舊圖
  var BRACE_ART = { resist: 1, element: 1, weight: 1, panel: 1, pet: 1, combo: 1, weave: 1 };   // 11-12：七種都換成 GPT 原創圖示
  var braceImg = function (type) { return BRACE_ART[type] ? 'brace-art/' + type + '-128.png' : 'assets/icons/items/afk_brace_' + type + '.png'; };
  TYPES.forEach(function (t) {
    LV.forEach(function (lv) {
      var id = idOf(t[0], lv); if (DB.items[id]) return;
      var st = statsOf(t[0], lv);
      DB.items[id] = Object.assign({ n: t[1] + LV_N[lv], type: 'acc', slot: 'bracelet', req: 'all', safe: 0, p: 0, gachaWeight: 0, noEnhance: true, noTrade: true, c: t[2],
        img: braceImg(t[0]), afkBrace: { type: t[0], lv: lv },
        d: '裝在手環欄位（轉生後才開放；最多兩個，同一種只能裝一個）。' + lv + ' 階：' + txtOf(st) + '。' + (t[0] === 'combo' && lv < 3 ? '升滿 3 階另外加上力量之手環一半的面板加成。' : '') + '席琳神殿的手環工匠 赫菲可以升階（最高 3 階）。' }, st);
      ['petDmg', 'petHit'].forEach(function (k) { if (DB.items[id][k] != null) { DB.items[id]['_afk' + k] = DB.items[id][k]; delete DB.items[id][k]; } });
    });
  });

  // ── 織羽手環：六種 3 階加總 ×1.2，再加寵物 +25、無屬性抗性 +50（玩家 2026-11-02 22:15 指定的數值）──
  var WEAVE = { type: 'weave', n: '織羽手環', c: 'c-legend', mult: 1.2, petAdd: 25, noneAdd: 50 };
  var weaveStats = function () {
    var sum = {}; TYPES.forEach(function (t) { var st = statsOf(t[0], 3); Object.keys(st).forEach(function (k) { sum[k] = (sum[k] || 0) + st[k]; }); });
    var o = {}; Object.keys(sum).forEach(function (k) { o[k] = Math.round(sum[k] * WEAVE.mult); });
    o.petDmg += WEAVE.petAdd; o.petHit += WEAVE.petAdd; o.resNone += WEAVE.noneAdd;
    return o;
  };
  var WEAVE_ID = idOf('weave', 3);
  if (!DB.items[WEAVE_ID]) {
    var wst = weaveStats();
    DB.items[WEAVE_ID] = Object.assign({ n: WEAVE.n, type: 'acc', slot: 'bracelet', req: 'all', safe: 0, p: 0, gachaWeight: 0, noEnhance: true, noTrade: true, c: WEAVE.c,
      img: braceImg('weave'), afkBrace: { type: 'weave', lv: 3 },
      d: '六種手環的力量織成一環。裝在手環欄位（轉生後才開放），可以和其他任一種手環一起裝。效果：' + txtOf(wst) + '。每個角色只能擁有一個。席琳神殿的手環工匠 赫菲用六種 3 階手環各一個合成。' }, wst);
    ['petDmg', 'petHit'].forEach(function (k) { DB.items[WEAVE_ID]['_afk' + k] = DB.items[WEAVE_ID][k]; delete DB.items[WEAVE_ID][k]; });
  }
  // 手環、刻印、聖物欄位也算進「裝備欄位」（抵抗、負重、重量都掃這張表）
  try { if (typeof WEIGHT_COUNT_SLOTS !== 'undefined') ['bracelet', 'bracelet2', 'engrave', 'holy'].forEach(function (k) { if (WEIGHT_COUNT_SLOTS.indexOf(k) < 0) WEIGHT_COUNT_SLOTS.push(k); }); } catch (e) {}

  // ── 手環兩格（玩家 2026-11-02 04:22：手環可以裝兩個，都在戒指右邊的位置）──
  //   裝備時先放空的那格；同一種手環只能裝一個（換階時直接換掉同一種的那一格）；兩格都滿就換掉第 1 格。
  var SLOTS = ['bracelet', 'bracelet2'];
  var typeIn = function (p, k) { var e = p.eq[k], d = e && DB.items[e.id]; return d && d.afkBrace ? d.afkBrace.type : null; };
  var pickSlot = function (p, d) {
    var t = d.afkBrace && d.afkBrace.type;
    for (var i = 0; i < SLOTS.length; i++) if (typeIn(p, SLOTS[i]) === t) return SLOTS[i];
    for (var j = 0; j < SLOTS.length; j++) if (!p.eq[SLOTS[j]]) return SLOTS[j];
    return SLOTS[0];
  };
  if (typeof W.equipItem === 'function') {
    var oEq = W.equipItem;
    W.equipItem = function (item) {
      var p = P(), d = item && DB.items[item.id];
      if (!p || !d || d.slot !== 'bracelet' || !d.afkBrace || !p.eq) return oEq.apply(this, arguments);
      var to = pickSlot(p, d);
      if (to === 'bracelet') return oEq.apply(this, arguments);
      d.slot = to;
      try { return oEq.apply(this, arguments); } finally { d.slot = 'bracelet'; }
    };
    try { (0, eval)('equipItem = window.equipItem'); } catch (e) {}
  }

  // 寵物、召喚物
  var petBonus = function () {
    var p = P(); if (!p || !p.eq || p.classicMode) return null;
    var o = { dmg: 0, hit: 0 }, any = false;
    SLOTS.forEach(function (k) { var e = p.eq[k], d = e && DB.items[e.id]; if (d && d.afkBrace) { o.dmg += d._afkpetDmg || 0; o.hit += d._afkpetHit || 0; any = true; } });
    return any ? o : null;
  };
  if (typeof W.petGearBonus === 'function') {
    var oPG = W.petGearBonus;
    W.petGearBonus = function () { var r = oPG.apply(this, arguments); try { var b = petBonus(); if (b && r) { r.dmg = (r.dmg || 0) + b.dmg; r.hit = (r.hit || 0) + b.hit; } } catch (e) {} return r; };
    try { (0, eval)('petGearBonus = window.petGearBonus'); } catch (e) {}
  }
  if (typeof W.summonGearBonus === 'function') {
    var oSG = W.summonGearBonus;
    W.summonGearBonus = function (owner) { var r = oSG.apply(this, arguments); try { var p = P(); if (owner === p || !owner) { var b = petBonus(); if (b && r) { r.dmg = (r.dmg || 0) + b.dmg; r.hit = (r.hit || 0) + b.hit; } } } catch (e) {} return r; };
    try { (0, eval)('summonGearBonus = window.summonGearBonus'); } catch (e) {}
  }

  // ── 掉落：靈魂石訓練所的王 ──
  var count = function (id) { var p = P(); return p ? (p.inv || []).reduce(function (s, i) { return s + (i && i.id === id && !i.lock ? Math.max(1, Number(i.cnt) || 1) : 0); }, 0) : 0; };
  var take = function (id, n) {
    var p = P(); if (count(id) < n) return false;
    for (var j = p.inv.length - 1; j >= 0 && n > 0; j--) { var it = p.inv[j]; if (!it || it.id !== id || it.lock) continue; var q = Math.min(n, it.cnt || 1); it.cnt = (it.cnt || 1) - q; n -= q; if (it.cnt <= 0) p.inv.splice(j, 1); }
    return true;
  };
  var soulsFor = function (m) { return Math.max(DROP.min, Math.floor((m.lv || 1) * DROP.perLv)); };
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = mapState && mapState.mobs ? mapState.mobs[idx] : null, was = m && !m._dead && m._afkSoul;
      var r = oKill.apply(this, arguments);
      try {
        var p = P();
        if (was && m._dead && !m._afkBraceDrop && p && !p.classicMode) {
          m._afkBraceDrop = true;
          var n = soulsFor(m); gainItem(SOUL, n, true, true);
          var got = '深淵靈魂 ×' + n;
          if (Math.random() < DROP.ess) { gainItem(ESS, 1, true, true); got += '、意志抵抗精華 ×1'; }
          sys('<span class="text-violet-300">' + esc(m.n) + ' 留下了 ' + got + '。</span>');
        }
      } catch (e) { console.warn('[AFK-bracelet] drop', e); }
      return r;
    };
  }

  // ── 手環工匠 ──
  var NPC_ID = 'npc_afk_brace', NPC_N = '手環工匠 赫菲', TOWN = 'town_sherine';
  try { var L = W.__afkLore, def = { id: NPC_ID, n: NPC_N, title: '手環', type: 'quest', classicHide: true, d: '在席琳神殿收集深淵靈魂的工匠，把王的魂魄打進手環裡。' }; if (L && L.addNpc) L.addNpc(TOWN, def, null, null); else if (DB.towns[TOWN]) DB.towns[TOWN].npcs.push(def); } catch (e) {}
  var buy = function (type) {
    if (!TYPES.some(function (t) { return t[0] === type; })) return false;
    var DC = W.__afkDiaCost, dc = DC ? DC.COST.braceMake : 0, miss = DC ? DC.check(dc) : null;   // 2026-11-03：製作另收龍鑽 10,000＋金幣
    if (miss) { sys('<span class="text-amber-300">製作手環要' + DC.txt(dc) + '：' + miss + '。</span>'); return false; }
    if (!take(SOUL, COST.brace)) { sys('<span class="text-amber-300">深淵靈魂不夠（要 ' + COST.brace + ' 個）。</span>'); return false; }
    if (DC) DC.pay(dc);
    gainItem(idOf(type, 0), 1, true, true); sys('<span class="text-fuchsia-300">赫菲把深淵靈魂打進手環——你得到了 ' + esc(DB.items[idOf(type, 0)].n) + '。</span>'); try { saveGame(); } catch (e) {} return true;
  };
  var makeYin = function () { if (!take(SOUL, COST.yin)) { sys('<span class="text-amber-300">深淵靈魂不夠（要 ' + COST.yin + ' 個）。</span>'); return false; } gainItem(YIN, 1, true, true); sys('得到胤魂石 ×1。'); try { saveGame(); } catch (e) {} return true; };
  var need = function (lv) { return lv === 0 ? '同一種 0 階手環 ×2' : lv === 1 ? '胤魂石 ×' + COST.up2.yin : '破空石 ×' + COST.up3.void + '＋意志抵抗精華 ×' + COST.up3.ess + '＋胤魂石 ×' + COST.up3.yin; };
  var canUp = function (type, lv) {
    if (lv >= 3) return false;
    if (lv === 0) return count(idOf(type, 0)) >= COST.up1;
    if (lv === 1) return count(YIN) >= COST.up2.yin && count(idOf(type, 1)) >= 1;
    return count(VOID) >= COST.up3.void && count(ESS) >= COST.up3.ess && count(YIN) >= COST.up3.yin && count(idOf(type, 2)) >= 1;
  };
  var upgrade = function (type, lv) {
    if (!canUp(type, lv)) { sys('<span class="text-amber-300">升階材料不夠：' + need(lv) + '（手環要放在背包、沒有上鎖）。</span>'); return false; }
    var DC = W.__afkDiaCost, dc = DC ? DC.COST.braceUp[Math.min(2, lv)] : 0, miss = DC ? DC.check(dc) : null;   // 2026-11-03：升階另收龍鑽 20,000／30,000＋金幣
    if (miss) { sys('<span class="text-amber-300">升階要' + DC.txt(dc) + '：' + miss + '。</span>'); return false; }
    if (DC) DC.pay(dc);
    if (lv === 0) take(idOf(type, 0), COST.up1);
    else if (lv === 1) { take(YIN, COST.up2.yin); take(idOf(type, 1), 1); }
    else { take(VOID, COST.up3.void); take(ESS, COST.up3.ess); take(YIN, COST.up3.yin); take(idOf(type, 2), 1); }
    gainItem(idOf(type, lv + 1), 1, true, true);
    sys('<span class="c-legend font-bold">手環升階成功：' + esc(DB.items[idOf(type, lv + 1)].n) + '。</span>');
    try { saveGame(); renderTabs(); } catch (e) {} return true;
  };
  // 織羽手環：背包（含上鎖）、身上、倉庫裡有一個就不能再做
  var weaveOwned = function () {
    var p = P(); if (!p) return 0; var n = 0;
    (p.inv || []).forEach(function (i) { if (i && i.id === WEAVE_ID) n += Math.max(1, Number(i.cnt) || 1); });
    if (p.eq) Object.keys(p.eq).forEach(function (k) { var e = p.eq[k]; if (e && e.id === WEAVE_ID) n++; });
    try { var s = typeof _lzGet === 'function' && typeof whKey === 'function' ? _lzGet(whKey()) : null; if (s) { var w = JSON.parse(s); (w.items || []).forEach(function (i) { if (i && i.id === WEAVE_ID) n += Math.max(1, Number(i.cnt) || 1); }); } } catch (e) {}
    return n;
  };
  var canWeave = function () { return !weaveOwned() && TYPES.every(function (t) { return count(idOf(t[0], 3)) >= 1; }); };
  var weave = function () {
    if (weaveOwned()) { sys('<span class="text-amber-300">織羽手環每個角色只能擁有一個。</span>'); return false; }
    if (!canWeave()) { sys('<span class="text-amber-300">要六種手環各一個 3 階（放在背包、沒有上鎖）。</span>'); return false; }
    TYPES.forEach(function (t) { take(idOf(t[0], 3), 1); });
    gainItem(WEAVE_ID, 1, true, true);
    sys('<span class="c-legend font-bold">赫菲把六種手環織成一環——你得到了織羽手環。</span>');
    try { saveGame(); renderTabs(); } catch (e) {} return true;
  };
  // ── 手環工匠介面（玩家 2026-11-02 04:22：介面太簡陋 → 重做）──
  //   上方：材料列＋胤魂石兌換；中間：目前裝著的兩格；六種手環的頁籤（顯示背包裡最高階）；下方：選中那種的效果表與製作／升階配方。
  var ui = { sel: 'resist' };
  var CSS = '#afk-brace{padding:12px;color:#d6d3d1;font-size:13px;line-height:1.5}'
    + '#afk-brace .br-hd{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid #6b5a3a;border-radius:10px;background:linear-gradient(135deg,rgba(76,29,149,.35),rgba(30,27,36,.9) 60%)}'
    + '#afk-brace .br-hd img{width:44px;height:44px;border-radius:8px;flex:0 0 44px}'
    + '#afk-brace .br-hd b{font-size:16px;color:#f5d28a;letter-spacing:1px}#afk-brace .br-hd small{display:block;color:#a8a29e;font-size:12px}'
    + '#afk-brace .br-mats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:10px}'
    + '#afk-brace .br-mat{display:flex;flex-direction:column;align-items:center;padding:6px 2px;border:1px solid #3f3a46;border-radius:8px;background:rgba(24,22,30,.85);min-width:0}'
    + '#afk-brace .br-mat img{width:30px;height:30px;object-fit:contain}#afk-brace .br-mat span{font-size:11px;color:#a8a29e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}#afk-brace .br-mat b{font-size:14px;color:#fde68a}'
    + '#afk-brace .br-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px;padding:8px 10px;border:1px dashed #4b4553;border-radius:8px;background:rgba(17,16,22,.6)}'
    + '#afk-brace .br-sec{margin-top:12px;font-weight:bold;color:#e7d2a7;font-size:13px;display:flex;align-items:center;gap:6px}#afk-brace .br-sec:after{content:"";flex:1;height:1px;background:linear-gradient(90deg,#6b5a3a,transparent)}'
    + '#afk-brace .br-eq{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px}'
    + '#afk-brace .br-eqs{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid #3f3a46;border-radius:8px;background:rgba(24,22,30,.85);min-width:0}'
    + '#afk-brace .br-eqs img{width:36px;height:36px;border-radius:6px;flex:0 0 36px}#afk-brace .br-eqs .nm{font-size:12px;font-weight:bold;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#afk-brace .br-eqs .em{color:#78716c;font-size:12px}'
    + '#afk-brace .br-tabs{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px;margin-top:6px}'
    + '#afk-brace .br-tab{position:relative;display:flex;flex-direction:column;align-items:center;padding:6px 2px 4px;border:1px solid #3f3a46;border-radius:8px;background:rgba(24,22,30,.85);cursor:pointer;min-width:0;color:inherit;font:inherit}'
    + '#afk-brace .br-tab img{width:40px;height:40px;border-radius:6px}#afk-brace .br-tab span{font-size:11px;white-space:nowrap}'
    + '#afk-brace .br-tab.on{border-color:#f5d28a;box-shadow:0 0 0 1px #f5d28a inset,0 0 10px rgba(245,210,138,.35);background:rgba(68,52,24,.55)}'
    + '#afk-brace .br-tab i{position:absolute;top:2px;right:4px;font-style:normal;font-size:10px;color:#fde68a;text-shadow:0 0 2px #000}'
    + '#afk-brace .br-card{margin-top:8px;padding:10px;border:1px solid #6b5a3a;border-radius:10px;background:rgba(20,18,26,.92)}'
    + '#afk-brace .br-top{display:flex;gap:12px;align-items:center}#afk-brace .br-top img{width:64px;height:64px;border-radius:10px;flex:0 0 64px}'
    + '#afk-brace .br-top .ttl{font-size:16px;font-weight:bold}#afk-brace .br-top .why{font-size:12px;color:#a8a29e}'
    + '#afk-brace .pips{display:inline-flex;gap:3px;margin-left:6px;vertical-align:middle}#afk-brace .pips u{width:9px;height:9px;transform:rotate(45deg);border:1px solid #f5d28a;display:inline-block}#afk-brace .pips u.f{background:#f5d28a;box-shadow:0 0 4px #f5d28a}'
    + '#afk-brace table{width:100%;border-collapse:collapse;margin-top:8px;font-size:12px}#afk-brace td{padding:5px 6px;border-top:1px solid #2e2a35;vertical-align:top}'
    + '#afk-brace td.lv{white-space:nowrap;color:#f5d28a;font-weight:bold;width:1%}#afk-brace td.cnt{white-space:nowrap;text-align:right;color:#a8a29e;width:1%}#afk-brace tr.mx td{background:rgba(245,210,138,.08)}'
    + '#afk-brace .rcp{display:grid;grid-template-columns:auto 1fr auto;gap:8px;align-items:center;margin-top:6px;padding:8px;border:1px solid #3f3a46;border-radius:8px;background:rgba(24,22,30,.85)}'
    + '#afk-brace .rcp .to{display:flex;align-items:center;gap:4px;font-weight:bold;white-space:nowrap}#afk-brace .rcp .to img{width:30px;height:30px;border-radius:5px}'
    + '#afk-brace .need{display:flex;flex-wrap:wrap;gap:4px}#afk-brace .need span{display:inline-flex;align-items:center;gap:3px;padding:1px 6px;border-radius:99px;font-size:11px;background:rgba(127,29,29,.45);color:#fecaca;white-space:nowrap}'
    + '#afk-brace .need span.ok{background:rgba(20,83,45,.5);color:#bbf7d0}#afk-brace .need img{width:14px;height:14px;object-fit:contain}'
    + '#afk-brace button.bb{padding:6px 14px!important;border-radius:8px!important;font-weight:bold;font-size:13px;border:1px solid #fcd34d!important;background:linear-gradient(#d97706,#92400e)!important;color:#fffbeb!important;cursor:pointer;white-space:nowrap;box-shadow:0 0 8px rgba(251,191,36,.35);text-shadow:0 1px 1px #000;opacity:1!important}'
    + '#afk-brace button.bb[disabled]{border-color:#3f3a46!important;background:#1c1a22!important;color:#57534e!important;cursor:not-allowed;box-shadow:none;text-shadow:none}'
    + '#afk-brace .note{font-size:11px;color:#8b8580;margin-top:6px}'
    + '@media (max-width:480px){#afk-brace .br-tabs{grid-template-columns:repeat(3,minmax(0,1fr))}#afk-brace .rcp{grid-template-columns:1fr auto}#afk-brace .rcp .to{grid-column:1/-1}}';
  var css = function () { if (document.getElementById('afk-brace-css')) return; var st = document.createElement('style'); st.id = 'afk-brace-css'; st.textContent = CSS; document.head.appendChild(st); };
  var ico = function (id) { var d = DB.items[id]; try { return d && typeof getIconUrl === 'function' ? getIconUrl(d) : (d && d.img) || ''; } catch (e) { return (d && d.img) || ''; } };
  var pips = function (lv) { var h = '<span class="pips">'; for (var i = 1; i <= 3; i++) h += '<u class="' + (i <= lv ? 'f' : '') + '"></u>'; return h + '</span>'; };
  var tName = function (type) { for (var i = 0; i < TYPES.length; i++) if (TYPES[i][0] === type) return TYPES[i]; return TYPES[0]; };
  var WHY = { resist: '所有異常狀態一起抵抗', element: '火、水、風、地、無五種屬性抗性', weight: '負重上限', panel: '最大 HP、最大 MP、傷害減免', pet: '寵物與召喚物的傷害、命中', combo: '元素＋馴獸各一半，3 階再加力量一半' };
  var chip = function (id, n, label) { var have = count(id); return '<span class="' + (have >= n ? 'ok' : '') + '"><img src="' + esc(ico(id)) + '">' + esc(label || (DB.items[id] || {}).n || id) + ' ' + have.toLocaleString() + '/' + n.toLocaleString() + '</span>'; };
  var diaOf = function (lv) { var DC = W.__afkDiaCost; return DC ? (lv === -1 ? DC.COST.braceMake : DC.COST.braceUp[Math.min(2, lv)]) : 0; };
  var diaChip = function (lv) { var DC = W.__afkDiaCost, d = diaOf(lv); if (!DC || !d) return ''; return '<span class="' + (DC.check(d) ? '' : 'ok') + '">💎 ' + d.toLocaleString() + '＋金幣 ' + DC.goldOf(d).toLocaleString() + '</span>'; };
  var diaOk = function (lv) { var DC = W.__afkDiaCost; return !DC || !DC.check(diaOf(lv)); };
  var needChips = function (type, lv) { return needChips0(type, lv) + diaChip(lv); };
  var needChips0 = function (type, lv) {
    if (lv === -1) return chip(SOUL, COST.brace);
    if (lv === 0) return chip(idOf(type, 0), COST.up1, '0 階');
    if (lv === 1) return chip(idOf(type, 1), 1, '1 階') + chip(YIN, COST.up2.yin);
    return chip(idOf(type, 2), 1, '2 階') + chip(VOID, COST.up3.void) + chip(ESS, COST.up3.ess) + chip(YIN, COST.up3.yin);
  };
  var render = function (div) {
    var p = P(); if (!p || !div) return;
    if (p.classicMode) { div.innerHTML = '<div class="p-4 text-slate-300">' + NPC_N + '：經典模式不開放。</div>'; return; }
    css();
    var t = tName(ui.sel), type = t[0];
    var have = LV.map(function (lv) { return count(idOf(type, lv)); });
    var top = -1; LV.forEach(function (lv) { if (have[lv] > 0) top = lv; });
    SLOTS.forEach(function (k) { var e = p.eq && p.eq[k], d = e && DB.items[e.id]; if (d && d.afkBrace && d.afkBrace.type === type) top = Math.max(top, d.afkBrace.lv); });
    var h = '<div id="afk-brace">'
      + '<div class="br-hd"><img src="' + esc(ico(idOf('combo', 3))) + '"><div><b>手環工匠 赫菲</b><small>把靈魂石王的魂魄打進手環。手環欄位在轉生後開放，最多裝兩個（同一種只能一個）。</small></div></div>'
      + '<div class="br-mats">' + [[SOUL, '深淵靈魂'], [YIN, '胤魂石'], [ESS, '意志抵抗精華'], [VOID, '破空石']].map(function (m) {
          return '<div class="br-mat"><img src="' + esc(ico(m[0])) + '"><span>' + m[1] + '</span><b>' + count(m[0]).toLocaleString() + '</b></div>'; }).join('') + '</div>'
      + '<div class="br-row"><div class="need" style="flex:1">' + chip(SOUL, COST.yin) + '</div><button class="bb" data-afk-br="yin"' + (count(SOUL) >= COST.yin ? '' : ' disabled') + '>換胤魂石</button></div>'
      + '<div class="br-sec">目前裝著</div><div class="br-eq">' + SLOTS.map(function (k, i) {
          var e = p.eq && p.eq[k], d = e && DB.items[e.id];
          if (!d) return '<div class="br-eqs"><div class="em">手環 ' + (i + 1) + '：' + ((W.__afkRebirthSlotOn && W.__afkRebirthSlotOn(p)) ? '空' : '轉生後開放') + '</div></div>';
          return '<div class="br-eqs"><img src="' + esc(ico(e.id)) + '"><div style="min-width:0"><div class="nm ' + esc(d.c || '') + '">' + esc(d.n) + '</div>' + pips(d.afkBrace ? d.afkBrace.lv : 0) + '</div></div>';
        }).join('') + '</div>'
      + '<div class="br-sec">六種手環</div><div class="br-tabs">' + TYPES.map(function (x) {
          var mx = -1; LV.forEach(function (lv) { if (count(idOf(x[0], lv)) > 0) mx = lv; });
          SLOTS.forEach(function (k) { var e = p.eq && p.eq[k], d = e && DB.items[e.id]; if (d && d.afkBrace && d.afkBrace.type === x[0]) mx = Math.max(mx, d.afkBrace.lv); });
          return '<button type="button" class="br-tab' + (x[0] === type ? ' on' : '') + '" data-afk-br="sel:' + x[0] + '"><img src="' + esc(ico(idOf(x[0], 0))) + '"><span class="' + x[2] + '">' + x[1].replace('之手環', '') + '</span>' + (mx >= 0 ? '<i>' + mx + ' 階</i>' : '') + '</button>';
        }).join('') + '</div>'
      + '<div class="br-card"><div class="br-top"><img src="' + esc(ico(idOf(type, 0))) + '"><div><div class="ttl ' + t[2] + '">' + esc(t[1]) + pips(Math.max(0, top)) + '</div><div class="why">' + esc(WHY[type] || '') + '</div></div></div>'
      + '<table>' + LV.map(function (lv) {
          return '<tr class="' + (lv === top ? 'mx' : '') + '"><td class="lv">' + lv + ' 階</td><td>' + esc(txtOf(statsOf(type, lv))) + '</td><td class="cnt">背包 ' + have[lv] + '</td></tr>';
        }).join('') + '</table>'
      + '<div class="br-sec">製作與升階</div>'
      + [-1, 0, 1, 2].map(function (lv) {
          var ok = (lv === -1 ? count(SOUL) >= COST.brace : canUp(type, lv)) && diaOk(lv), to = lv + 1;
          return '<div class="rcp"><div class="to"><img src="' + esc(ico(idOf(type, to))) + '">' + (lv === -1 ? '製作 0 階' : '升 ' + to + ' 階') + '</div><div class="need">' + needChips(type, lv) + '</div>'
            + '<button class="bb" data-afk-br="' + (lv === -1 ? 'buy:' + type : 'up:' + type + ':' + lv) + '"' + (ok ? '' : ' disabled') + '>' + (lv === -1 ? '製作' : '升階') + '</button></div>';
        }).join('')
      + '<div class="note">升階用的手環要放在背包裡、沒有上鎖（裝著的請先卸下）。深淵靈魂必掉、意志抵抗精華 1%，都只在靈魂石訓練所打倒王時掉落；破空石是時空裂痕夢域鏡完全通關給的。</div>'
      + '</div>'
      + '<div class="br-sec">織羽手環</div><div class="br-card"><div class="br-top"><img src="' + esc(ico(WEAVE_ID)) + '"><div><div class="ttl c-legend">織羽手環</div><div class="why">' + esc(txtOf(weaveStats())) + '</div></div></div>'
      + '<div class="rcp"><div class="to"><img src="' + esc(ico(WEAVE_ID)) + '">合成</div><div class="need">' + TYPES.map(function (t) { return chip(idOf(t[0], 3), 1, t[1].replace('之手環', '') + ' 3 階'); }).join('') + '</div>'
      + '<button class="bb" data-afk-br="weave"' + (canWeave() ? '' : ' disabled') + '>' + (weaveOwned() ? '已擁有' : '合成') + '</button></div>'
      + '<div class="note">六種手環各一個 3 階合成一個，每個角色只能擁有一個（背包、身上、倉庫一起算）。可以和其他任一種手環一起裝。</div></div>'
      + '</div>';
    div.innerHTML = h;
    div.querySelectorAll('[data-afk-br]').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-afk-br').split(':');
        if (a[0] === 'sel') ui.sel = a[1];
        else if (a[0] === 'yin') makeYin(); else if (a[0] === 'buy') buy(a[1]); else if (a[0] === 'up') upgrade(a[1], Number(a[2])); else if (a[0] === 'weave') weave();
        render(div);
      };
    });
  };
  if (typeof W.interactNPC === 'function') {
    var oNpc = W.interactNPC;
    W.interactNPC = function (npcId) { var r = oNpc.apply(this, arguments); try { if (npcId === NPC_ID) render(document.getElementById('interaction-content')); } catch (e) { console.warn('[AFK-bracelet]', e); } return r; };
  }
  W.__afkBracelet = { ui: ui, SLOTS: SLOTS, pickSlot: pickSlot, SOUL: SOUL, ESS: ESS, YIN: YIN, VOID: VOID, COST: COST, DROP: DROP, TYPES: TYPES, VAL: VAL, statsOf: statsOf, txtOf: txtOf, WEAVE_ID: WEAVE_ID, weaveStats: weaveStats, weave: weave, canWeave: canWeave, weaveOwned: weaveOwned, idOf: idOf, buy: buy, makeYin: makeYin, upgrade: upgrade, canUp: canUp, soulsFor: soulsFor, render: render, NPC_ID: NPC_ID, count: count };
})();

}catch(e){try{console.error("[pack] afk-bracelet.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-procfx.js */
/* ============================================================================
 * afk-procfx.js — 觸發型特效的共用底層（玩家 2026-11-02 13:10；密奧之卡、聖紋共用；沒有外掛開關，本身不做任何事）
 *
 *   各系統用 W.__afkProc.on(事件, 函式) 掛上去：
 *     dealt(actor, target, v, opt) → 回傳新的傷害     你（或傭兵）每次對怪物造成傷害（卡冊結算之後）
 *     taken(ent, dmg, mob, kind) → 回傳新的傷害       受到傷害（各種百分比減傷算完之後；護盾在這裡吸收）
 *     tick()                                          每一刻（0.1 秒）
 *     kill(mob)                                       怪物被打倒
 *     evade(mob)                                      你迴避了怪物的攻擊（核心補丁 88）
 *     death() → 回傳 true 就不倒下（函式自己把 HP 補回來）
 *     potion(def, est, hpBefore)                      你喝了治癒藥水（est＝這罐預估回復量）
 *     resist(kind) → 回傳 true 就抵抗這次異常狀態
 *   另外提供：pop（角色頭上浮出圖示與名字）、note（戰鬥日誌，同一個 key 每 5 秒最多一行）、hitMob（追加傷害）、
 *   shield（護盾）、party（隊伍人數）、inCombat。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  if (W.__afkProc) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return Number(S().ticks) || 0; };
  var H = { dealt: [], taken: [], tick: [], kill: [], evade: [], death: [], potion: [], resist: [] };
  var on = function (ev, fn) { if (H[ev]) H[ev].push(fn); };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  var inCombat = function () {
    try { var key = mapState.current || ''; if (/^town_/.test(key)) return false; return (mapState.mobs || []).some(function (m) { return m && !m._dead && m.curHp > 0; }); } catch (e) { return false; }
  };
  var party = function () { var p = P(); return p ? Math.min(16, 1 + GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed; }).length) : 1; };

  // ── 浮字 ──
  var css = function () {
    if (document.getElementById('afk-proc-css')) return;
    var s = document.createElement('style'); s.id = 'afk-proc-css';
    s.textContent = '.afk-proc-pop{position:fixed;z-index:9990;display:flex;align-items:center;gap:6px;padding:3px 10px 3px 4px;border-radius:99px;background:rgba(15,10,25,.82);border:1px solid var(--c,#f0abfc);color:#fff;font:700 13px/1.2 sans-serif;text-shadow:0 1px 2px #000;pointer-events:none;transform:translate(-50%,0);animation:afkProcUp 1s ease-out forwards;white-space:nowrap;box-shadow:0 0 10px var(--c,#f0abfc)}'
      + '.afk-proc-pop img{width:24px;height:24px;border-radius:5px}'
      + '@keyframes afkProcUp{0%{opacity:0;transform:translate(-50%,10px) scale(.8)}15%{opacity:1;transform:translate(-50%,0) scale(1.05)}70%{opacity:1}100%{opacity:0;transform:translate(-50%,-34px) scale(1)}}';
    document.head.appendChild(s);
  };
  var lastPop = {}, popN = 0;
  var pop = function (key, img, text, color) {
    try {
      if (S().ff || (typeof _vfxMute === 'function' && _vfxMute())) return;
      if (W.__dimMapProc && W.__dimMapProc(key,img,text,color,arguments[4])) return;
      var t = Date.now(); if (lastPop[key] && t - lastPop[key] < 800) return; lastPop[key] = t;
      var bv = document.getElementById('battle-view'), r = bv ? (W.__afkBattleViewRect ? W.__afkBattleViewRect() : bv.getBoundingClientRect()) : null;
      if (!r || !(r.width > 0)) return;
      css();
      var el = document.createElement('div'); el.className = 'afk-proc-pop'; el.style.setProperty('--c', color || '#f0abfc');
      var lane = (popN++ % 3) - 1;
      el.style.left = (r.left + r.width / 2 + lane * 70) + 'px'; el.style.top = (r.top + r.height * 0.62) + 'px';
      el.innerHTML = (img ? '<img src="' + esc(img) + '">' : '') + esc(text);
      if (!_vfxAdd(el,null,1)) return;
      setTimeout(function () { if (el.parentNode) el.remove(); }, 1100);
    } catch (e) {}
  };
  var lastNote = {};
  var note = function (key, html) {
    var t = tk(); if (lastNote[key] != null && t - lastNote[key] < 50 && t >= lastNote[key]) return; lastNote[key] = t;
    try { if (typeof logCombat === 'function') logCombat(html, 'skill'); } catch (e) {}
  };

  // ── 追加傷害（不再走卡冊結算，避免循環）──
  var hitMob = function (m, dmg) {
    if (!m || m._dead || !(m.curHp > 0) || !(dmg > 0)) return 0;
    var w = m._reflectWall; if (w && w.block && tk() <= (w.until || 0)) return 0;
    dmg = Math.max(1, Math.floor(dmg));
    m.curHp -= dmg;
    if (m.curHp <= 0) { var i = (mapState.mobs || []).indexOf(m); if (i >= 0) { try { killMob(i); } catch (e) {} } }
    return dmg;
  };

  // ── 護盾 ──
  var shield = {
    get: function () { var p = P(); return p ? Math.max(0, Number(p._afkShield) || 0) : 0; },
    add: function (n, cap) { var p = P(); if (!p || !(n > 0)) return; p._afkShield = Math.min(cap > 0 ? cap : Infinity, (Number(p._afkShield) || 0) + Math.floor(n)); },
    set: function (n) { var p = P(); if (p) p._afkShield = Math.max(0, Math.floor(n) || 0); }
  };

  // ── 掛點 ──
  // 面板傷害：每個攻擊者最近直接傷害（一般攻擊、魔法）的移動平均；給持續傷害上限用（玩家 2026-11-02 15:20 平衡 A）
  var PANEL = new WeakMap();
  // 各系統的百分比加減傷（刻印 +3%、蝕刻 ×1.5、密奧、聖紋…）乘完會有小數；傷害一律取整數（玩家 2026-11-04：頭目身上飄出 0.599999999996275）
  var whole = function (v) { v = Number(v); if (!isFinite(v) || !(v > 0)) return 0; return Math.floor(v); };
  W.__afkPanelDmg = function (actor) { return (actor && typeof actor === 'object' && PANEL.get(actor)) || 0; };
  var hookedC = false;
  var hookC = function () {
    var C = W.AFK_CARD_COMBAT; if (hookedC || !C || typeof C.damage !== 'function') return; hookedC = true;
    var o = C.damage;
    C.damage = function (actor, target, amount, opt) {
      var v = o.apply(this, arguments);
      try { var k = opt && opt.kind; if (v > 0 && actor && typeof actor === 'object' && (k === 'melee' || k === 'ranged' || k === 'magic')) { var pv = PANEL.get(actor); PANEL.set(actor, pv ? pv * 0.9 + v * 0.1 : v); } } catch (e) {}
      try { if (v > 0) for (var i = 0; i < H.dealt.length; i++) { var r = H.dealt[i](actor, target, v, opt || {}); if (typeof r === 'number' && r >= 0 && isFinite(r)) v = r; } } catch (e) { console.warn('[AFK-proc] dealt', e); }
      return whole(v);
    };
  };
  hookC(); W.addEventListener('load', hookC);
  if (typeof W.__afkTaken === 'function') {
    var oT = W.__afkTaken;
    W.__afkTaken = function (ent, dmg, mob, kind) {
      var v = oT.apply(this, arguments);
      try {
        for (var i = 0; i < H.taken.length; i++) { var r = H.taken[i](ent, v, mob, kind); if (typeof r === 'number' && r >= 0 && isFinite(r)) v = r; }
        var p = P();
        v = whole(v);
        // 11-18：護盾改在最外層吸收（afk-rebirth-rules 的 absorbLast），所有減傷算完、你和傭兵都先扣護盾
      } catch (e) { console.warn('[AFK-proc] taken', e); }
      return whole(v);
    };
  }
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var r = oTick.apply(this, arguments);
      try { if (P()) for (var i = 0; i < H.tick.length; i++) H.tick[i](); } catch (e) { console.warn('[AFK-proc] tick', e); }
      return r;
    };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }
  if (typeof W.killMob === 'function') {
    var oK = W.killMob;
    W.killMob = function (idx) {
      var m = typeof mapState !== 'undefined' && mapState.mobs ? mapState.mobs[idx] : null, alive = m && !m._dead;
      var r = oK.apply(this, arguments);
      try { if (alive && m._dead && !m._afkProcKill) { m._afkProcKill = true; for (var i = 0; i < H.kill.length; i++) H.kill[i](m); } } catch (e) { console.warn('[AFK-proc] kill', e); }
      return r;
    };
  }
  var prevEv = W.__afkOnEvade;
  W.__afkOnEvade = function (ent, mob) { if (typeof prevEv === 'function') prevEv.apply(this, arguments); try { for (var i = 0; i < H.evade.length; i++) H.evade[i](mob); } catch (e) {} };
  if (typeof W.killPlayer === 'function') {
    var oKP = W.killPlayer;
    W.killPlayer = function () {
      try { var p = P(); if (p && !p.dead) for (var i = 0; i < H.death.length; i++) if (H.death[i]() === true && p.hp > 0) return; } catch (e) { console.warn('[AFK-proc] death', e); }
      return oKP.apply(this, arguments);
    };
    try { (0, eval)('killPlayer = window.killPlayer'); } catch (e) {}
  }
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (u) {
      var p = P(), it = p && (p.inv || []).find(function (i) { return i && i.uid === u; }), d = it && DB.items[it.id];
      var pot = !!(d && d.type === 'pot' && (d.valMin != null || d.val) && !/mp|mana|藍|魔力/i.test(String(d.eff || '') + (d.n || ''))), hp0 = p ? p.hp : 0;
      var r = oUse.apply(this, arguments);
      try {
        if (pot && p && p.hp > hp0) {
          var base = d.valMin != null && d.valMax != null ? (d.valMin + d.valMax) / 2 : (d.val || 0);
          var pct = 0; try { pct = (typeof getConPotionPct === 'function' ? getConPotionPct(p.d.con) : 0) + (typeof playerEquipPotionBonusPct === 'function' ? playerEquipPotionBonusPct() : 0); } catch (e) {}
          var est = base * (1 + pct / 100);
          for (var i = 0; i < H.potion.length; i++) H.potion[i](d, est, hp0);
        }
      } catch (e) { console.warn('[AFK-proc] potion', e); }
      return r;
    };
    try { (0, eval)('useItem = window.useItem'); } catch (e) {}
  }
  if (typeof W.playerStatusResisted === 'function') {
    var oRes = W.playerStatusResisted;
    W.playerStatusResisted = function (kind) {
      var r = oRes.apply(this, arguments);
      if (r) return r;
      try { for (var i = 0; i < H.resist.length; i++) if (H.resist[i](kind) === true) return true; } catch (e) {}
      return r;
    };
    try { (0, eval)('playerStatusResisted = window.playerStatusResisted'); } catch (e) {}
  }

  W.__afkProc = { on: on, H: H, pop: pop, note: note, hitMob: hitMob, shield: shield, party: party, inCombat: inCombat, tk: tk, esc: esc };
})();

}catch(e){try{console.error("[pack] afk-procfx.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-craftlock.js */
/* ============================================================================
 * afk-craftlock.js — 暫停「用到次元裂縫材料」的製作（Ping 11-12 22:30）
 *
 *   次元裂縫的材料、次元裂縫副本掉落的材料、二轉後才打得到的材料：用到它們的製作、強化、合成、兌換先全部關閉，
 *   等之後重新決定材料比例再開。只關「製作」，副本入場（無盡的裂縫、時光副本、召喚阿納金）照常。
 *   外掛開關 craftlock（預設開＝暫停中）。11-18 起解除（on() 回 false）。各製作模組在動作開頭呼叫 __afkCraftLock.stop(用到的材料)。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  // 11-18 19:18 Ping：材料比例定案，解除暫停 → 開關拿掉，on() 一律回 false（各模組的 stop() 呼叫留著，之後要再暫停只要改這裡）
  var IDS = ['afk_rift_shard', 'afk_dim_crystal', 'afk_star_dust', 'afk_alien_dust', 'afk_split_dust', 'afk_star_core', 'afk_mio_dim', 'afk_anakin_horn', 'afk_rune_dim',
    'afk_rd_sand', 'afk_rd_water', 'afk_rd_scale', 'afk_rd_feather', 'afk_rd_echo', 'afk_rd_thread', 'afk_rd_remnant', 'afk_rd_pick', 'afk_rd_mirror',
    'afk_rd_ember', 'afk_rd_ink', 'afk_rd_neptune', 'afk_rd_eclipse', 'afk_rd_hmark', 'afk_rd_dfrag',
    'afk_dim_xcrystal', 'afk_merge_dust', 'afk_dimlib_stone', 'afk_time_mirror', 'afk_rune_dim2', 'afk_rune_dim3',
    // 守護者之戒自己的裂縫材料（afk-guardring）
    'afk_guard_dimcrystal', 'afk_guard_shard', 'afk_guard_oath_fire', 'afk_guard_oath_water', 'afk_guard_oath_wind', 'afk_guard_oath_earth',
    'afk_guard_rift_glim', 'afk_guard_rift_memory', 'afk_guard_rift_thread', 'afk_guard_rift_sand', 'afk_guard_rift_scale'];
  var SET = {}; IDS.forEach(function (id) { SET[id] = 1; });
  var MSG = '這項製作用到次元裂縫的材料，目前暫停中，等材料比例重新調整後再開放。';
  var on = function () { return false; };
  var hit = function (ids) { if (!ids) return true; return [].concat(ids).some(function (x) { var id = x && typeof x === 'object' ? x.id : x; return !!SET[id]; }); };
  // stop(用到的材料)：暫停中而且有用到 → 回 true 並在系統訊息說明（不給材料清單＝整個動作都算）
  var stop = function (ids) {
    if (!on() || !hit(ids)) return false;
    try { if (typeof logSys === 'function') logSys('<span class="text-amber-300">' + MSG + '</span>'); } catch (e) {}
    return true;
  };
  W.__afkCraftLock = { on: on, stop: stop, hit: hit, IDS: IDS, MSG: MSG };
})();

}catch(e){try{console.error("[pack] afk-craftlock.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-mio.js */
/* ============================================================================
 * afk-mio.js — 密奧之卡（塔羅牌 22 張）第二版（玩家 2026-11-02 13:10 定案；設計稿 docs/mio-sigil-design.md 第四版；外掛開關 mio；經典模式沒有）
 *
 *   一、取得：席琳夢域鏡裡一般怪物 0.001%、頭目 0.1% 掉「密奧碎片」，乘隊伍人數（最多 ×16）；
 *       碎片不受隱藏規則十二（夢域鏡隊伍人數不加掉寶）影響。
 *       碎片 ×10 點亮一張還沒點亮的卡（偉特）；×20 升托特；×30 升馬賽。
 *   二、裝備：密奧欄位（裝備視窗第二頁、刻印下面）只能裝一張。
 *       ‧裝著的卡：用它目前階段的特效；托特以上另外有「保底」與「光環」：
 *           保底＝最大 HP、傷害減免、魔防、防禦、迴避、額外傷害、額外命中低於職業標準的補到標準（托特＝曲線 65、馬賽＝曲線 75）
 *           光環＝托特：五屬性抗性 +15；馬賽：五屬性抗性 +25、異常狀態抵抗 +15%
 *       ‧其他點亮的卡：全部一起給偉特的特效（「世界」會放大這些偉特）。
 *   三、收集加成（可疊加）：全部點亮＝最大 HP +5%、五屬性抗性 +10；全部托特以上＝造成傷害 +5%、受到傷害 −5%；
 *       全部馬賽＝造成傷害 +10%、受到傷害 −10%。
 *   四、淵源解放（玩家 2026-11-06 13:02；設計稿 docs/mio-liberation-design.md）：22 張全部淵源才開放；每張卡各付一次
 *       （密奧碎片 50,000＋龍之鑽石 100,000＋金幣 50 億＋夢艷結晶 100,000＋席琳結晶 100,000）。裝著解放的那張：特效換解放值、
 *       光環（五屬性抗性 +50、異常抵抗 +25%、異常持續 −20%、負重上限 +2,000）、保底曲線 95。22 張全部解放：造成傷害 +5%、受到傷害 −5%。
 *       進過次元裂縫之後就不能再解放（已經解放的不受影響）。
 *   觸發時角色頭上浮出卡的小圖和卡名，戰鬥日誌同一張卡每 5 秒最多一行（共用 afk-procfx.js）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'mio', name: '密奧之卡（塔羅牌）', group: '遊戲內容', seal: true,
    desc: '席琳夢域鏡掉密奧碎片，點亮 22 張塔羅牌（偉特→托特→馬賽）；每張有自己的特效，裝著的那張托特以上另有保底與光環，其他點亮的卡給偉特特效' });
  if (T && !T.enabled('mio')) return;
  if (typeof DB === 'undefined' || !DB.items) return;
  var X = W.__afkProc;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var on = function (p) { return !!(p && !p.classicMode); };
  var tk = function () { return (typeof state !== 'undefined' && state) ? (Number(state.ticks) || 0) : 0; };
  var rnd = function () { return api.roll(); };

  var SHARD = 'afk_mio_shard', RATE = { mob: 0.00001, boss: 0.001 }, COST = [10, 20, 30];
  var STAGE = ['', '偉特', '托特', '馬賽', '淵源', '起源', '創世'], STAGE_C = ['', '#93c5fd', '#c4b5fd', '#fcd34d', '#f472b6', '#22d3ee', '#fef3c7'];
  // ── 次元升級（玩家 2026-11-05 20:50／21:34；設計稿 docs/mio-dimension-design.md）──
  //   馬賽 → 淵源：密奧碎片 500＋龍之鑽石 100,000＋金幣 5 億（現在開放）
  //   淵源 → 起源：次元密奧卡 100＋血龍鑽 5,000＋金幣 5 億；起源 → 創世：次元密奧卡 500＋血龍鑽 10,000＋金幣 10 億（11-18 改）
  //   淵源以上：特效照馬賽；裝著時另有「次元效果」（只在次元裂縫生效，裂縫開放後接上）；保底曲線 80（起源、創世之後量）；光環見 AURA。
  var DIM_CARD = 'afk_mio_dim', BLOOD = 'afk_blood_dia';
  var UP_COST = { 4: { shard: 500, dia: 100000, gold: 500000000 }, 5: { dim: 100, blood: 5000, gold: 500000000 }, 6: { dim: 500, blood: 10000, gold: 1000000000 } };   // 11-18 19:18 Ping 改
  var DIM_RATE = { mob: 0.00002, boss: 0.002 };
  // 淵源解放（每張卡各付一次；22 張全部淵源才開放）
  var DREAM_X = 'afk_dream_crystal', SHER_X = 'sherine_crystal';
  var LIB_COST = { shard: 50000, dia: 100000, gold: 5000000000, dream: 100000, sherine: 100000 };
  var riftOpen = function () { try { return !!(W.__afkDimRiftOn && W.__afkDimRiftOn()); } catch (e) { return false; } };
  var maxStage = function () { return riftOpen() ? 6 : 4; };
  var ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
  // 每張卡：名字、各階段數值（[偉特, 托特, 馬賽]）、說明
  var CARDS = [
    ['愚者', { red: [30, 75, 100], cd: [90, 45, 30] }, function (v) { return '每 ' + v.cd + ' 秒，下一次受到的傷害 −' + v.red + '%'; }],
    ['魔術師', { ch: [4, 10, 15] }, function (v) { return '攻擊魔法 ' + v.ch + '% 機率再施放一次（傷害 ×2，不耗 MP）'; }],
    ['女祭司', { pct: [1, 2, 3], dur: [5, 8, 10], cd: [90, 60, 60] }, function (v) { return 'MP 低於 30% 時，' + v.dur + ' 秒內每秒回復最大 MP ' + v.pct + '%（冷卻 ' + v.cd + ' 秒）'; }],
    ['女皇', { pct: [15, 35, 50] }, function (v) { return '喝治癒藥水時，傭兵全隊也回同樣回復量的 ' + v.pct + '%'; }],
    ['皇帝', { pct: [2, 5, 8] }, function (v) { return '傭兵受到的傷害 −' + v.pct + '%'; }],
    ['教皇', { ch: [10, 25, 35], heal: [2, 5, 8] }, function (v) { return '中異常狀態時 ' + v.ch + '% 機率立刻解除，並回復最大 HP ' + v.heal + '%'; }],
    ['戀人', { pct: [2, 5, 8] }, function (v) { return '每 5 秒，你和傭兵裡 HP 比例最低的' + ((v.n || 1) > 1 ? ' ' + v.n + ' 位各' : '那位') + '回復最大 HP ' + v.pct + '%'; }],
    ['戰車', { per: [1, 2, 2], max: [5, 8, 10] }, function (v) { return '一般攻擊連續打同一個目標，每下傷害 +' + v.per + '%，最多 ' + v.max + ' 層'; }],
    ['力量', { pct: [10, 25, 40] }, function (v) { return '一般攻擊爆擊時，傷害再 +' + v.pct + '%'; }],
    ['隱者', { per: [0.3, 1, 1.5] }, function (v) { return '比 16 人每少 1 人，造成的傷害 +' + v.per + '%（最多 15 人份）'; }],
    ['命運之輪', { dmg: [4, 9, 12], red: [4, 9, 12], reg: [0.7, 1.5, 2] }, function (v) { return '每 30 秒隨機得到一種，持續 30 秒：造成傷害 +' + v.dmg + '%／受到傷害 −' + v.red + '%／每秒回復最大 HP ' + v.reg + '%'; }],
    ['正義', { pct: [20, 50, 80] }, function (v) { return '受到攻擊時，對攻擊者反擊這次傷害的 ' + v.pct + '%（每秒最多一次）'; }],
    ['吊人', { pct: [10, 25, 35] }, function (v) { return 'HP 低於 ' + (v.th || 30) + '% 時受到的傷害 −' + v.pct + '%'; }],
    ['死神', { pct: [5, 15, 20] }, function (v) { return '一般怪物 HP 低於 ' + v.pct + '% 時直接斬殺（頭目不算）'; }],
    ['節制', { pot: [5, 20, 30], cap: [3, 8, 12] }, function (v) { return '治癒藥水回復量 +' + v.pot + '%；補滿溢出的部分變成護盾（最多最大 HP ' + v.cap + '%）'; }],
    ['惡魔', { leech: [0.5, 2, 3], cost: [0, 5, 3] }, function (v) { return '造成傷害的 ' + v.leech + '% 回復 HP' + (v.cost ? '；受到的傷害 +' + v.cost + '%' : ''); }],
    ['高塔', { pct: [5, 20, 30] }, function (v) { return '頭目的百分比機制傷害（王登場衝擊、時空暴走、裂痕崩塌等）−' + v.pct + '%'; }],
    ['星星', { hp: [15, 35, 50], cd: [15, 8, 5] }, function (v) { return '倒下時立刻以最大 HP ' + v.hp + '% 站起來（每 ' + v.cd + ' 分鐘一次）'; }],
    ['月亮', { er: [2, 8, 12], crit: [0, 1, 1] }, function (v) { return '迴避 +' + v.er + (v.crit ? '；迴避成功後，下一次一般攻擊必定爆擊' : ''); }],
    ['太陽', { pct: [0.5, 2, 3] }, function (v) { return '打倒一般怪物時回復最大 HP 與 MP 各 ' + v.pct + '%'; }],
    ['審判', { pct: [4, 12, 18] }, function (v) { return '頭目 HP 低於 50% 後，對它的傷害 +' + v.pct + '%'; }],
    ['世界', { mult: [1.1, 1.3, 1.5] }, function (v) { return '其他點亮的卡給的偉特效果 ×' + v.mult; }]
  ];
  // 解放淵源的特效（裝著那張才用）
  var LIBV = [{ red: 100, cd: 20 }, { ch: 22 }, { pct: 4, dur: 12, cd: 45 }, { pct: 70 }, { pct: 12 }, { ch: 50, heal: 10 }, { pct: 8, n: 2 }, { per: 3, max: 12 },
    { pct: 60 }, { per: 2 }, { dmg: 16, red: 16, reg: 2.5 }, { pct: 120 }, { pct: 45, th: 35 }, { pct: 25 }, { pot: 40, cap: 18 }, { leech: 4, cost: 0 },
    { pct: 45 }, { hp: 70, cd: 4 }, { er: 18, crit: 1 }, { pct: 4 }, { pct: 25 }, { mult: 1.8 }];
  // 淵源的特效（玩家 2026-11-06 18:19 確認；介於馬賽與解放淵源之間）
  var ABV = [{ red: 100, cd: 25 }, { ch: 18 }, { pct: 3.5, dur: 11, cd: 50 }, { pct: 60 }, { pct: 10 }, { ch: 42, heal: 9 }, { pct: 10 }, { per: 2, max: 12 },
    { pct: 50 }, { per: 1.75 }, { dmg: 14, red: 14, reg: 2 }, { pct: 100 }, { pct: 40 }, { pct: 22 }, { pot: 35, cap: 15 }, { leech: 3.5, cost: 1 },
    { pct: 38 }, { hp: 60, cd: 5 }, { er: 15, crit: 1 }, { pct: 3.5 }, { pct: 21 }, { mult: 1.65 }];
  // 起源（新的一套卡牌規則；創世＝起源的延續）——玩家 2026-11-11 18:52／19:16 定案；[起源, 創世]
  var ORIGIN = [
    [{ sec: [2, 3], cd: [180, 120] }, function (v) { return '受到致命傷時以 1 HP 留下，並無敵 ' + v.sec + ' 秒（冷卻 ' + v.cd + ' 秒）'; }],
    [{ n: [5, 5], mult: [2, 2.5] }, function (v) { return '每放 ' + v.n + ' 次攻擊魔法，下一次攻擊魔法傷害 ×' + v.mult; }],
    [{ pct: [15, 20] }, function (v) { return 'MP 消耗 −' + v.pct + '%'; }],
    [{ hp: [20, 30] }, function (v) { return '你與傭兵每 5 秒回復 HP ' + v.hp + ' 點（HP 自然恢復 +' + v.hp + '）'; }],
    [{ pct: [8, 12] }, function (v) { return '傭兵造成的傷害 +' + v.pct + '%'; }],
    [{ cd: [20, 15] }, function (v) { return '每 ' + v.cd + ' 秒替你與傭兵各解除一個異常狀態'; }],
    [{ cd: [300, 200] }, function (v) { return '你要倒下時，HP 最高的一名傭兵替你倒下，你留下 30% HP（冷卻 ' + v.cd + ' 秒）'; }],
    [{ pct: [10, 15] }, function (v) { return '移動中造成的傷害 +' + v.pct + '%'; }],
    [{ pct: [8, 12] }, function (v) { return '一般攻擊傷害 +' + v.pct + '%'; }],
    [{ pct: [10, 15] }, function (v) { return '隊伍 4 人以下時，造成的傷害 +' + v.pct + '%'; }],
    [{ ch: [10, 15] }, function (v) { return '爆擊時 ' + v.ch + '% 機率讓所有技能冷卻 −1 秒'; }],
    [{ pct: [10, 15] }, function (v) { return '受到頭目傷害的 ' + v.pct + '% 反彈給那隻頭目'; }],
    [{ pct: [40, 60] }, function (v) { return '被暈眩、冰凍、麻痺後，下一次攻擊傷害 +' + v.pct + '%'; }],
    [{ ch: [3, 5] }, function (v) { return '打倒怪物時 ' + v.ch + '% 機率得到「死神之鐮」：5 秒內造成的傷害 +20%'; }],
    [{ pot: [20, 30] }, function (v) { return '治癒藥水回復量 +' + v.pot + '%'; }],
    [{ pct: [12, 18] }, function (v) { return '對 HP 高於 80% 的目標傷害 +' + v.pct + '%'; }],
    [{ pct: [30, 45] }, function (v) { return '對狂暴中的頭目傷害 +' + v.pct + '%'; }],
    [{ hp: [30, 40] }, function (v) { return '每 5 分鐘一次：倒下時改成留下 ' + v.hp + '% HP（不算倒下次數）'; }],
    [{ er: [10, 15], hit: [10, 15] }, function (v) { return '夜晚（台灣時間 18:00～06:00）迴避 +' + v.er + '、命中 +' + v.hit; }],
    [{ pct: [8, 12] }, function (v) { return '白天（台灣時間 06:00～18:00）造成的傷害 +' + v.pct + '%'; }],
    [{ pct: [15, 22] }, function (v) { return '頭目 HP 低於 30% 時，對它的傷害 +' + v.pct + '%'; }],
    [{ mult: [1.3, 1.5] }, function (v) { return '其他點亮的卡給的偉特效果 ×' + v.mult; }]
  ];
  var originVal = function (i, st) { var o = {}, V = ORIGIN[i][0]; Object.keys(V).forEach(function (k) { o[k] = V[k][st >= 6 ? 1 : 0]; }); return o; };
  var K = {}; ['fool', 'magician', 'priestess', 'empress', 'emperor', 'hierophant', 'lovers', 'chariot', 'strength', 'hermit', 'wheel', 'justice', 'hanged', 'death', 'temperance', 'devil', 'tower', 'star', 'moon', 'sun', 'judgement', 'world'].forEach(function (k, i) { K[k] = i; });
  var SET = [
    { n: '22 張全部點亮', txt: '最大 HP +5%、五屬性抗性 +10', fx: { mhpPct: 5, res: 10 } },
    { n: '22 張全部托特以上', txt: '造成的傷害 +5%、受到的傷害 −5%', fx: { dmg: 5, taken: 5 } },
    { n: '22 張全部馬賽', txt: '造成的傷害 +10%、受到的傷害 −10%；得到稱號「占星者」', fx: { dmg: 10, taken: 10 } },
    { n: '22 張全部淵源', txt: '再得到一次「全部托特」的加成：造成的傷害 +5%、受到的傷害 −5%', fx: { dmg: 5, taken: 5 } },
    { n: '22 張全部起源', txt: '再得到一次「全部馬賽」的加成：造成的傷害 +10%、受到的傷害 −10%', fx: { dmg: 10, taken: 10 } },
    { n: '22 張全部創世', txt: '得到稱號「創世占星者」', fx: {} },
    { n: '22 張全部解放淵源', txt: '造成的傷害 +5%、受到的傷害 −5%', fx: { dmg: 5, taken: 5 } }
  ];
  var AURA = [null, null, { res: 15, abn: 0 }, { res: 25, abn: 15 }, { res: 35, abn: 20, dur: 15 }, { res: 15, abn: 0 }, { res: 25, abn: 15 }];   // 起源＝托特光環、創世＝馬賽光環（玩家 2026-11-11 18:52）
  // 保底（曲線 65／75；最大 HP、傷害減免、魔防、防禦、迴避、額外傷害、額外命中；2026-11-02 量測，新角色未轉生，裝備照曲線對照表）
  var AURA_LIB = { res: 50, abn: 25, dur: 20, weight: 2000 };
  var STD = {"95":{"royal":[3777,147,255,-189,97,70,25],"knight":[6385,130,219,-223,123,50,33],"elf":[3627,122,296,-189,115,50,50],"mage":[4317,132,387,-253,107,50,30],"dark":[3566,122,356,-225,107,50,63],"dragon":[5458,130,309,-218,122,83,33],"illusion":[3407,132,387,-256,124,70,50],"warrior":[6026,124,176,-185,112,75,33]},"80":{"royal":[2451,131,189,-162,67,70,25],"knight":[4235,116,154,-191,89,50,33],"elf":[2321,109,216,-159,86,50,50],"mage":[2658,118,280,-216,73,50,30],"dark":[2316,109,264,-193,78,50,63],"dragon":[3505,116,231,-187,88,83,33],"illusion":[2182,118,323,-219,90,70,50],"warrior":[4099,111,123,-158,81,75,33]},"65":{"royal":[2081,71,124,-107,48,70,25],"knight":[3382,73,80,-130,66,50,33],"elf":[1846,67,141,-101,69,50,50],"mage":[2163,71,182,-150,43,50,30],"dark":[2020,67,189,-135,55,50,63],"dragon":[2615,73,153,-126,65,83,33],"illusion":[1799,71,225,-153,60,70,50],"warrior":[3357,71,70,-103,62,75,33]},
    "75":{"royal":[2081,121,139,-149,52,70,25],"knight":[3382,104,98,-175,71,50,33],"elf":[1846,97,156,-143,74,50,50],"mage":[2163,102,200,-195,49,50,30],"dark":[2020,97,204,-177,60,50,63],"dragon":[2615,104,171,-171,70,83,33],"illusion":[1799,102,243,-198,66,70,50],"warrior":[3357,101,85,-145,66,75,33]}};
  var STD_N = ['最大 HP', '傷害減免', '魔防', '防禦', '迴避', '額外傷害', '額外命中'];
  var idOf = function (i) { return 'afk_mio_' + (i < 10 ? '0' : '') + i; };
  var idxOf = function (id) { var m = /^afk_mio_(\d\d)$/.exec(id || ''); return m ? Number(m[1]) : -1; };
  var rawVal = function (i, st, lib) { var o = {}, V = CARDS[i][1]; Object.keys(V).forEach(function (k) { o[k] = V[k][Math.max(1, Math.min(3, st)) - 1]; }); if (lib && LIBV[i]) Object.assign(o, LIBV[i]); else if (st >= 4 && ABV[i]) Object.assign(o, ABV[i]); return o; };
  var descOf = function (i, st, lib) { return st >= 5 ? ORIGIN[i][1](originVal(i, st)) : CARDS[i][2](rawVal(i, st, lib)); };
  var auraTxt = function (st, lib) { var a = lib ? AURA_LIB : AURA[st]; return a ? '五屬性抗性 +' + a.res + (a.abn ? '、異常狀態抵抗 +' + a.abn + '%' : '') + (a.dur ? '、受到的異常狀態持續時間 −' + a.dur + '%' : '') + (a.weight ? '、負重上限 +' + a.weight.toLocaleString() : '') + (a.ero ? '；次元裂縫的地圖侵蝕扣 AC、抗性最多扣到 −' + a.ero : '') : ''; };
  var stdKeyC = function (c) { return c.eqLib ? '95' : stdKey(c.eqSt); };
  var auraC = function (c) {   // 繼承繁星 0 階：光環 ×1.2（afk-bloodline）
    var a = c.eqLib ? AURA_LIB : AURA[c.eqSt], k = 1; try { k = W.__afkMioAuraMult ? Number(W.__afkMioAuraMult()) || 1 : 1; } catch (e) {}
    if (!a || k === 1) return a; var o = {}; Object.keys(a).forEach(function (x) { o[x] = (typeof a[x] === 'number' && x !== 'ero') ? Math.round(a[x] * k) : a[x]; }); return o;
  };
  var stdKey = function (st) { return st >= 4 ? '80' : st >= 3 ? '75' : st >= 2 ? '65' : null; };
  var stdName = function (st) { return st >= 4 ? STAGE[Math.min(st, 4)] : st >= 3 ? '馬賽' : '托特'; };
  // 次元效果（淵源／起源／創世）：只在次元裂縫生效
  var DIM = [
    [[30, 40, 50], [120, 90, 60], function (v, c) { return '被「裁決之光」打到剩 1 HP 時，立刻回復最大 HP ' + v + '%（每 ' + c + ' 秒一次）'; }],
    [[8, 12, 16], null, function (v) { return '攻擊魔法無視目標魔防 ' + v + '%'; }],
    [[0.3, 0.5, 0.8], null, function (v) { return '地圖侵蝕每秒扣血時，同時回復最大 MP ' + v + '%'; }],
    [[10, 15, 20], null, function (v) { return '你與傭兵受到的治療 +' + v + '%'; }],
    [[20, 30, 40], null, function (v) { return '傭兵受到的地圖侵蝕扣血 −' + v + '%'; }],
    [[60, 45, 30], null, function (v) { return '光蝕每 ' + v + ' 秒自動少 1 層（你與傭兵）'; }],
    [[4, 6, 8], null, function (v) { return '每 5 秒，全隊 HP 比例最低的兩位各回復最大 HP ' + v + '%'; }],
    [[1500, 2500, 4000], null, function (v) { return '次元裂縫的負重減少，抵銷 ' + v.toLocaleString(); }],
    [[6, 10, 15], null, function (v) { return '對頭目的一般攻擊傷害 +' + v + '%'; }],
    [[0.3, 0.5, 0.8], null, function (v) { return '比 16 人每少 1 人，受到的傷害 −' + v + '%（最多 15 人份）'; }],
    [[10, 15, 20], null, function (v) { return '每 30 秒隨機一種，持續 ' + v + ' 秒：地圖侵蝕暫停／光蝕立刻 −2 層／造成的傷害 +15%'; }],
    [[0.1, 0.2, 0.3], null, function (v) { return '頭目對你用百分比機制傷害時，反擊頭目最大 HP ' + v + '%（每 30 秒一次）'; }],
    [[20, 30, 40], null, function (v) { return 'HP 低於 40% 時受到的傷害 −' + v + '%'; }],
    [[10, 15, 20], null, function (v) { return '一般怪物 HP 低於 ' + v + '% 時直接斬殺'; }],
    [[15, 20, 25], null, function (v) { return '補血溢出變成護盾的上限提高到最大 HP ' + v + '%；地圖侵蝕扣血先扣護盾'; }],
    [[1, 1.5, 2], null, function (v) { return '造成傷害的 ' + v + '% 回復 HP，不受光蝕的治療減少影響'; }],
    [[40, 50, 60], null, function (v) { return '頭目的百分比機制傷害 −' + v + '%（裁決之光除外）'; }],
    [[50, 60, 70], [5, 4, 3], function (v, c) { return '倒下時以最大 HP ' + v + '% 站起來，並清掉 5 層光蝕（每 ' + c + ' 分鐘一次）'; }],
    [[14, 17, 20], null, function (v) { return '迴避 +' + v + '；迴避成功後，下一次一般攻擊必定爆擊'; }],
    [[2, 3, 5], null, function (v) { return '打倒怪物時，被侵蝕掉的 AC 與四屬性抗性各恢復 ' + v + ' 點'; }],
    [[10, 15, 20], [5, 8, 10], function (v, c) { return '對頭目的傷害 +' + v + '%，頭目 HP 低於 50% 後再 +' + c + '%'; }],
    [[1.7, 1.9, 2.2], null, function (v) { return '其他點亮的卡給的偉特效果 ×' + v; }]
  ];
  var dimDesc = function (i, st) { var x = DIM[i], k = Math.max(4, Math.min(6, st)) - 4; return x ? x[2](x[0][k], x[1] ? x[1][k] : null) : ''; };

  // ── 道具 ──
  if (!DB.items[SHARD]) DB.items[SHARD] = { n: '密奧碎片', type: 'etc', eff: 'afk_mio', req: 'all', p: 0, gachaWeight: 0, noJunk: true, noSell: true, c: 'text-fuchsia-300',
    img: 'assets/icons/items/afk_mio_shard.png', d: '從席琳夢域鏡的夢裡剝落的塔羅牌碎片。10 個點亮一張密奧之卡，20 個升到托特，30 個升到馬賽。使用後打開密奧之卡。' };
  if (!DB.items[DIM_CARD]) DB.items[DIM_CARD] = { n: '次元密奧卡', type: 'etc', req: 'all', p: 0, gachaWeight: 0, noJunk: true, noSell: true, c: 'text-cyan-300',
    img: 'assets/icons/items/afk_mio_shard.png', d: '次元裂縫的光裡浮出的牌。密奧之卡從淵源升到起源要 100 張、從起源升到創世要 500 張。次元裂縫開放後掉落。' };
  CARDS.forEach(function (c, i) {
    var id = idOf(i), d = DB.items[id] || (DB.items[id] = {});
    Object.assign(d, { n: '密奧之卡・' + ROMAN[i] + ' ' + c[0], type: 'acc', slot: 'mio', req: 'all', safe: 0, p: 0, gachaWeight: 0, noEnhance: true, noTrade: true, noSell: true, noJunk: true,
      c: 'text-fuchsia-300', img: 'assets/icons/items/' + id + '.png', afkMio: i,
      d: '只能裝一張。偉特：' + descOf(i, 1) + '。托特：' + descOf(i, 2) + '；' + auraTxt(2) + '。馬賽：' + descOf(i, 3) + '；' + auraTxt(3) + '。'
        + '淵源：' + descOf(i, 4) + '；' + auraTxt(4) + '。起源：' + descOf(i, 5) + '；' + auraTxt(5) + '。創世：' + descOf(i, 6) + '；' + auraTxt(6) + '。沒裝著的點亮卡只給偉特。' });
    try { if (typeof ITEM_WEIGHTS !== 'undefined' && ITEM_WEIGHTS[d.n] == null) ITEM_WEIGHTS[d.n] = 0; } catch (e) {}
  });
  try { if (typeof WEIGHT_COUNT_SLOTS !== 'undefined' && WEIGHT_COUNT_SLOTS.indexOf('mio') < 0) WEIGHT_COUNT_SLOTS.push('mio'); } catch (e) {}
  W.__afkMioSlotOn = function (p) { return on(p) && (!T || T.enabled('mio')); };

  // ── 狀態 ──
  var store = function (p) { p.afkMio = p.afkMio || { cards: {} }; p.afkMio.cards = p.afkMio.cards || {}; return p.afkMio; };
  var stageOf = function (p, i) { var c = store(p).cards; if (W.__afkTpCards) c = W.__afkTpCards(p, c); return Number(c[i]) || 0; };   // 11-16 afk-tamper：被標記時實際用標記前的階段
  var libOf = function (p, i) { var s = store(p); return !!(s.lib && s.lib[i]) && stageOf(p, i) >= 4; };
  var st6lib = function (p, i) { var s = store(p); return stageOf(p, i) >= 6 ? (Number((s.olib || {})[i]) || 0) : 0; };   // 解放起源 1／解放創世 2（11-18）
  var count = function (id) { var p = P(); return p ? (p.inv || []).reduce(function (s, it) { return s + (it && it.id === id && !it.lock ? Math.max(1, Number(it.cnt) || 1) : 0); }, 0) : 0; };
  var take = function (id, n) {
    var p = P(); if (count(id) < n) return false;
    for (var j = p.inv.length - 1; j >= 0 && n > 0; j--) { var it = p.inv[j]; if (!it || it.id !== id || it.lock) continue; var q = Math.min(n, it.cnt || 1); it.cnt = (it.cnt || 1) - q; n -= q; if (it.cnt <= 0) p.inv.splice(j, 1); }
    return true;
  };
  var equippedIdx = function (p) { var e = p && p.eq && p.eq.mio; return e ? idxOf(e.id) : -1; };
  // 目前生效的狀態：每張點亮的卡用哪個階段、數值（含「世界」放大）、收集、保底
  var compute = function (p) {
    var o = { act: {}, lit: 0, th: 0, ma: 0, ab: 0, og: 0, cr: 0, lb: 0, eq: -1, eqSt: 0, eqLib: false, set: {} };
    if (!on(p)) return o;
    var s = store(p), eq = equippedIdx(p);
    o.eq = eq; o.eqSt = eq >= 0 ? stageOf(p, eq) : 0; o.eqLib = eq >= 0 && libOf(p, eq) && o.eqSt === 4;   // 起源以後是新的一套，不再用解放淵源
    o.origin = eq >= 0 && o.eqSt >= 5 ? { i: eq, st: o.eqSt, v: originVal(eq, o.eqSt) } : null;
    var wSt = stageOf(p, K.world), wMult = wSt > 0 ? (o.origin && eq === K.world ? o.origin.v.mult * (st6lib(p, eq) ? [1, 1.1, 1.2][st6lib(p, eq)] : 1) : rawVal(K.world, eq === K.world ? wSt : 1, eq === K.world && o.eqLib).mult) : 1;
    CARDS.forEach(function (c, i) {
      var st = stageOf(p, i); if (st <= 0) return;
      o.lit++; if (st >= 2) o.th++; if (st >= 3) o.ma++; if (st >= 4) o.ab++; if (st >= 5) o.og++; if (st >= 6) o.cr++; if (libOf(p, i)) o.lb++;
      if (i === eq && st >= 5) return;   // 裝著的起源／創世卡：舊特效不再生效，改用起源規則（見下方 ORIGIN 區塊）
      var use = i === eq ? st : 1, v = rawVal(i, use, i === eq && o.eqLib);
      if (i !== eq && i !== K.world && wMult !== 1) Object.keys(v).forEach(function (k) { if (k !== 'cd' && k !== 'dur' && k !== 'max' && k !== 'crit') v[k] = Math.round(v[k] * wMult * 100) / 100; });
      o.act[i] = { st: use, lib: i === eq && o.eqLib, v: v };
    });
    var n = CARDS.length;
    [o.lit, o.th, o.ma, o.ab, o.og, o.cr, o.lb].forEach(function (c, k) { if (c >= n && SET[k]) Object.keys(SET[k].fx).forEach(function (f) { o.set[f] = (o.set[f] || 0) + SET[k].fx[f]; }); });
    o.title = o.cr >= n ? '創世占星者' : o.ma >= n ? '占星者' : '';
    return o;
  };
  var cache = null;
  var tpV = function () { return W.__afkTpCacheV ? W.__afkTpCacheV() : 0; };
  var cur = function () { var p = P(), tv = tpV(); if (!cache || cache.p !== p || cache.tv !== tv) cache = { p: p, tv: tv, v: compute(p) }; return cache.v; };
  W.__afkMioRefresh = function () { cache = null; };
  var A = function (k) { var a = cur().act[K[k]]; return a ? a.v : null; };
  var refresh = function () { cache = null; try { if (typeof recomputeStats === 'function') recomputeStats(); } catch (e) {} };
  var fire = function (k, extra, detail) {
    var i = K[k]; if (!X) return;
    var img = (DB.items[idOf(i)] || {}).img;
    X.pop('mio' + i, img, CARDS[i][0] + (extra ? ' ' + extra : ''), '#f0abfc', detail || {owner:P(),verb:'密奧觸發'});
    // 11-16（Ping：女皇一直跑出來）：喝水觸發的卡（女皇、節制）戰鬥日誌 60 秒最多一行，其他照舊 5 秒
    if (QUIET[k]) { var t = (typeof state !== 'undefined' && state && Number(state.ticks)) || 0; if (quietAt[k] != null && t >= quietAt[k] && t - quietAt[k] < 600) return; quietAt[k] = t; }
    X.note('mio' + i, '<span style="color:#f0abfc">🃏【' + CARDS[i][0] + '】</span>' + esc(descOf(i, (cur().act[i] || {}).st || 1)));
  };
  var QUIET = { empress: 1, temperance: 1 }, quietAt = {};

  // ── 數值類效果：重算時套用（保底、光環、收集、迴避）──
  var RES = ['resFire', 'resWater', 'resWind', 'resEarth', 'resNone'];
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      cache = null;
      // 解放淵源光環的負重上限：掛在裝著的那張卡上（核心負重計算會掃密奧欄位的 weightCap）
      try { CARDS.forEach(function (x, i) { var dd = DB.items[idOf(i)]; if (dd) dd.weightCap = 0; }); var p0 = P(); if (p0 && on(p0)) { var c0 = compute(p0), a0 = auraC(c0); if (a0 && a0.weight && c0.eq >= 0) DB.items[idOf(c0.eq)].weightCap = a0.weight; } } catch (e) {}
      var r = oRe.apply(this, arguments);
      try {
        var p = P(); if (p && p.d && on(p)) {
          var c = cur(), d = p.d, res = c.set.res || 0;
          var moon = A('moon'); if (moon) d.er = (Number(d.er) || 0) + moon.er;
          var aura = auraC(c); if (aura) res += aura.res;
          if (res) RES.forEach(function (k) { d[k] = (Number(d[k]) || 0) + res; });
          var std = c.eqSt >= 2 && !(W.__afkNoFloor && W.__afkNoFloor()) ? (STD[stdKeyC(c)] || {})[p.cls] : null;   // GD之子的期待：保底不生效
          if (std) {
            d.dr = Math.max(Number(d.dr) || 0, std[1]); d.mr = Math.max(Number(d.mr) || 0, std[2]); d.ac = Math.min(Number(d.ac) || 0, std[3]);
            d.er = Math.max(Number(d.er) || 0, std[4]); d.extraDmg = Math.max(Number(d.extraDmg) || 0, std[5]); d.extraHit = Math.max(Number(d.extraHit) || 0, std[6]);
          }
        }
        // 光環的異常狀態抵抗：掛在裝著的那張卡上（密奧欄位在 WEIGHT_COUNT_SLOTS 裡，核心的抵抗判定會掃到）
        CARDS.forEach(function (x, i) { var dd = DB.items[idOf(i)]; if (dd) dd.abnormalResist = 0; });
        if (p && on(p)) { var cc = cur(), a2 = auraC(cc); if (a2 && a2.abn && cc.eq >= 0) DB.items[idOf(cc.eq)].abnormalResist = a2.abn; }
      } catch (e) { console.warn('[AFK-mio]', e); }
      return r;
    };
    try { (0, eval)('recomputeStats = window.recomputeStats'); } catch (e) {}
  }
  var maxAdd = function (p) {
    if (!p || p !== P() || !on(p)) return;
    var c = compute(p);
    if (c.set.mhpPct) p.mhp = Math.floor((p.mhp || 0) * (1 + c.set.mhpPct / 100));
    var std = c.eqSt >= 2 && !(W.__afkNoFloor && W.__afkNoFloor()) ? (STD[stdKeyC(c)] || {})[p.cls] : null;
    if (std) p.mhp = Math.max(p.mhp || 0, std[0]);
  };
  if (W.__afkMaxAdd && W.__afkMaxAdd.add) W.__afkMaxAdd.add(maxAdd);
  if (typeof W.playerEquipPotionBonusPct === 'function') {
    var oPot = W.playerEquipPotionBonusPct;
    W.playerEquipPotionBonusPct = function () { var v = oPot.apply(this, arguments); try { var t = A('temperance'); if (t) v += t.pot; } catch (e) {} return v; };
    try { (0, eval)('playerEquipPotionBonusPct = window.playerEquipPotionBonusPct'); } catch (e) {}
  }
  // 高塔：頭目的百分比機制傷害
  var prevIn = W.__afkIncomingMod;
  W.__afkIncomingMod = function (t, dmg) { var v = typeof prevIn === 'function' ? prevIn.apply(this, arguments) : dmg; try { var p = P(), tw = A('tower'); if (tw && t === p && v > 0) { v = v * (1 - tw.pct / 100); fire('tower',null,{owner:p,kind:'guard',targets:[t],verb:'減傷'}); } } catch (e) {} return v; };

  // ── 受到傷害的百分比（核心合併、上限 75%）──
  var wheel = { kind: -1, until: 0, next: 0 };
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob, kind) {
    var p = P(); if (!p || !on(p)) return 1;
    var c = cur(), m = 1;
    if (ent === p) {
      if (c.set.taken) m *= 1 - c.set.taken / 100;
      var hg = A('hanged'); if (hg && (p.hp || 0) < (p.mhp || 1) * (hg.th || 30) / 100) { m *= 1 - hg.pct / 100; fire('hanged'); }
      var dv = A('devil'); if (dv && dv.cost && c.eq === K.devil) m *= 1 + dv.cost / 100;
      var wh = A('wheel'); if (wh && wheel.kind === 1 && tk() < wheel.until) m *= 1 - wh.red / 100;
    } else if ((p.allies || []).indexOf(ent) >= 0) {
      var em = A('emperor'); if (em) m *= 1 - em.pct / 100;
    }
    return m;
  });

  var DEB = ['stun', 'freeze', 'stone', 'poison', 'burn', 'scald', 'bleed', 'sleep', 'silence', 'paralyze', 'magicseal', 'armorBreak', 'slowAtk', 'bind',
    'blind', 'weaken', 'disease', 'potionFrost', 'foulWater', 'slow', 'broken', 'confuse', 'panic', 'terror', 'fragile', 'curse', 'decay', 'mrhalf'], lastDeb = {};
  if (X) {
    var fool = { at: 0 }, just = { at: 0 }, star = { at: -1e9 }, chariot = { t: null, n: 0 }, pri = { until: 0, at: -1e9, next: 0 }, lov = { next: 0 };
    // 受到傷害之後（護盾之前）：愚者、正義
    X.on('taken', function (ent, dmg, mob) {
      var p = P(); if (!p || ent !== p || !(dmg > 0) || !on(p)) return dmg;
      var f = A('fool');
      if (f && tk() >= fool.at) { fool.at = tk() + f.cd * 10; dmg = dmg * (1 - f.red / 100); fire('fool',null,{owner:p,kind:'guard',targets:[ent],verb:'減傷'}); }
      var j = A('justice');
      if (j && mob && !mob._dead && tk() >= just.at) { just.at = tk() + 10; if (X.hitMob(mob, dmg * j.pct / 100) > 0) fire('justice',null,{owner:p,kind:'strike',targets:[mob],verb:'反擊'}); }
      return dmg;
    });
    // 造成傷害
    X.on('dealt', function (actor, target, v, opt) {
      var p = P(); if (!p || actor !== p || !on(p)) return v;
      var c = cur(), m = 1;
      if (c.set.dmg) m *= 1 + c.set.dmg / 100;
      var mg = A('magician'); if (mg && opt.kind === 'magic' && rnd() < mg.ch / 100) { m *= 2; fire('magician',null,{owner:p,kind:'strike',targets:[target],verb:'魔法增傷'}); }
      var ch = A('chariot');
      if (ch && opt.packet) { if (chariot.t === target) chariot.n = Math.min(ch.max, chariot.n + 1); else { chariot.t = target; chariot.n = 0; } if (chariot.n > 0) m *= 1 + ch.per * chariot.n / 100; }
      var sg = A('strength'); if (sg && opt.packet && opt.packet.crit) { m *= 1 + sg.pct / 100; fire('strength',null,{owner:p,kind:'strike',targets:[target],verb:'爆擊強化'}); }
      var hm = A('hermit'); if (hm) m *= 1 + hm.per * Math.max(0, 16 - X.party()) / 100;
      var wh = A('wheel'); if (wh && wheel.kind === 0 && tk() < wheel.until) m *= 1 + wh.dmg / 100;
      var jg = A('judgement'); if (jg && target.boss && target.hp > 0 && target.curHp < target.hp * 0.5) m *= 1 + jg.pct / 100;
      v = v * m;
      var dt = A('death'); if (dt && !target.boss && target.hp > 0 && (target.curHp - v) > 0 && (target.curHp - v) < target.hp * dt.pct / 100) { v = Math.max(v, target.curHp); fire('death'); }
      var dv = A('devil'); if (dv) { var heal = Math.floor(Math.min(v, Math.max(0, target.curHp)) * dv.leech / 100); if (heal > 0) p.hp = Math.min(p.mhp || p.hp, p.hp + heal); }
      return v;
    });
    // 每一刻：女祭司、戀人、命運之輪
    X.on('tick', function () {
      var p = P(); if (!p || !on(p) || p.dead) return;
      // 淵源以上的光環：受到的異常狀態持續時間縮短（新上身或被刷新的那一下打折）
      var au = auraC(cur()), stt = p.statuses;
      if (riftOpen()) { var sx = store(p); if (!sx.riftSeen) sx.riftSeen = 1; }   // 進過次元裂縫：之後不能再解放
      if (au && au.dur && stt) { DEB.forEach(function (k) { var v = Number(stt[k]) || 0, pv = Number(lastDeb[k]) || 0; if (v > 0 && v > pv) { v = Math.max(pv, Math.max(1, Math.round(v * (1 - au.dur / 100)))); stt[k] = v; } lastDeb[k] = v; }); }
      else lastDeb = {};
      var t = tk();
      var pr = A('priestess');
      if (pr) {
        if (t >= pri.at && (p.mp || 0) < (p.mmp || 1) * 0.3 && X.inCombat()) { pri.at = t + pr.cd * 10; pri.until = t + pr.dur * 10; pri.next = t; fire('priestess'); }
        if (t < pri.until && t >= pri.next) { pri.next = t + 10; p.mp = Math.min(p.mmp || p.mp, (p.mp || 0) + Math.floor((p.mmp || 0) * pr.pct / 100)); }
      }
      var lv = A('lovers');
      if (lv && t >= lov.next && X.inCombat()) {
        lov.next = t + 50;
        var ents = [p].concat(GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed; })).map(function (e) { return { e: e, r: (e === p ? p.hp : e.curHp) / (e.mhp || 1) }; })
          .filter(function (x) { return x.r < 1; }).sort(function (a, b) { return a.r - b.r; }).slice(0, Math.max(1, lv.n || 1));
        ents.forEach(function (x) { var best = x.e, amt = Math.floor((best.mhp || 0) * lv.pct / 100); if (best === p) p.hp = Math.min(p.mhp, p.hp + amt); else best.curHp = Math.min(best.mhp, best.curHp + amt); });
        if (ents.length) fire('lovers',null,{owner:p,kind:'heal',targets:ents.map(function(x){return x.e;}),verb:'治療'});
      }
      var wh = A('wheel');
      if (wh && X.inCombat()) {
        if (t >= wheel.next) { wheel.next = t + 300; wheel.until = t + 300; wheel.kind = Math.floor(rnd() * 3) % 3; fire('wheel', ['傷害', '減傷', '回復'][wheel.kind]); }
        if (wheel.kind === 2 && t < wheel.until && t % 10 === 0) p.hp = Math.min(p.mhp, p.hp + Math.floor(p.mhp * wh.reg / 100));
      }
    });
    // 打倒怪物：太陽
    X.on('kill', function (m) {
      var p = P(), s = A('sun'); if (!p || !s || m.boss || !on(p)) return;
      p.hp = Math.min(p.mhp, p.hp + Math.floor(p.mhp * s.pct / 100)); p.mp = Math.min(p.mmp, p.mp + Math.floor(p.mmp * s.pct / 100)); fire('sun');
    });
    // 迴避：月亮（托特以上）
    X.on('evade', function () { var p = P(), mo = A('moon'); if (p && mo && mo.crit && on(p)) { p._darkEvadeCrit = true; fire('moon'); } });
    // 倒下：星星
    X.on('death', function () {
      var p = P(), s = A('star'); if (!p || !s || !on(p)) return false;
      if (tk() - star.at < s.cd * 600) return false;
      star.at = tk(); p.hp = Math.max(1, Math.floor(p.mhp * s.hp / 100)); fire('star'); return true;
    });
    // 治癒藥水：女皇、節制
    X.on('potion', function (d, est, hp0) {
      var p = P(); if (!p || !on(p)) return;
      var e = A('empress');
      if (e) { var a = Math.floor(est * e.pct / 100); GiranPartyView.combatAllies(p).forEach(function (x) { if (x && !x._downed && x.curHp > 0) x.curHp = Math.min(x.mhp, x.curHp + a); }); fire('empress'); }
      var tp = A('temperance');
      if (tp) { var over = est - Math.max(0, (p.mhp || 0) - hp0); if (over > 0) { X.shield.add(over, Math.floor(p.mhp * tp.cap / 100)); fire('temperance'); } }
    });
    // 異常狀態：教皇
    X.on('resist', function () {
      var p = P(), h = A('hierophant'); if (!p || !h || !on(p)) return false;
      if (rnd() < h.ch / 100) { p.hp = Math.min(p.mhp, p.hp + Math.floor(p.mhp * h.heal / 100)); fire('hierophant'); return true; }
      return false;
    });
  }

  // ── 掉落：夢域鏡；一般怪 0.001%、頭目 0.1%，乘隊伍人數（不受隱藏規則十二影響）──
  var dream = function () { var p = P(); if (!p || p.classicMode) return false; try { if (W.__afkDreamHell && W.__afkDreamHell.on) return !!W.__afkDreamHell.on(); } catch (e) {} return !!(p.sherineDream && p.sherineMad); };
  if (X) X.on('kill', function (m) {
    if (m._afkMioRoll || !dream() || m._train) return; m._afkMioRoll = true;
    var rate = (m.boss ? RATE.boss : RATE.mob) * X.party();
    if (rnd() < rate) { gainItem(SHARD, 1, true, true); sys('<span class="font-bold" style="color:#f0abfc">🃏 ' + esc(m.n) + ' 的夢裡剝落了一片「密奧碎片」。</span>'); }
  });

  // ── 開卡、升階、裝備 ──
  var openCard = function () {
    var p = P(); if (!on(p)) return -1;
    var s = store(p), pool = []; CARDS.forEach(function (c, i) { if (!(Number(s.cards[i]) > 0)) pool.push(i); });
    if (!pool.length) { sys('<span class="text-amber-300">22 張密奧之卡已經全部點亮了。</span>'); return -1; }
    if (!take(SHARD, COST[0])) { sys('<span class="text-amber-300">密奧碎片不夠（要 ' + COST[0] + ' 個）。</span>'); return -1; }
    var i = pool[Math.floor(rnd() * pool.length) % pool.length];
    s.cards[i] = 1; gainItem(idOf(i), 1, true, true);
    sys('<span class="font-bold" style="color:#f0abfc">🃏 碎片拼回了一張牌——密奧之卡「' + ROMAN[i] + ' ' + CARDS[i][0] + '」（偉特）亮了起來。</span>');
    refresh(); try { saveGame(); } catch (e) {}
    return i;
  };
  var needOf = function (st) {   // 從 st 升到 st+1 要的東西：[{ id, n, have, name }]，龍鑽另算
    var p = P(), list = [];
    if (st < 3) return { list: [{ id: SHARD, n: COST[st], have: count(SHARD), name: '密奧碎片' }], dia: 0, gold: 0, fee: true };
    var c = UP_COST[st + 1]; if (!c) return null;
    if (c.shard) list.push({ id: SHARD, n: c.shard, have: count(SHARD), name: '密奧碎片' });
    if (c.dim) list.push({ id: DIM_CARD, n: c.dim, have: count(DIM_CARD), name: '次元密奧卡' });
    if (c.blood) list.push({ id: BLOOD, n: c.blood, have: count(BLOOD), name: '血龍鑽' });
    return { list: list, dia: c.dia || 0, gold: c.gold || 0, fee: false };
  };
  var missOf = function (st) {
    var p = P(), nd = needOf(st); if (!nd) return '已經是最高階段了。';
    var m = nd.list.filter(function (x) { return x.have < x.n; }).map(function (x) { return x.name + '還差 ' + (x.n - x.have).toLocaleString(); });
    var DC = window.__afkDiaCost;
    if (nd.fee) { var fm = DC ? DC.check(DC.COST.mioUp) : null; if (fm) m.push(fm); }
    else {
      var hd = DC ? DC.have().dia : 0, hg = Math.floor(Number(p.gold) || 0);
      if (nd.dia && hd < nd.dia) m.push('龍之鑽石還差 ' + (nd.dia - hd).toLocaleString());
      if (nd.gold && hg < nd.gold) m.push('金幣還差 ' + (nd.gold - hg).toLocaleString());
    }
    return m.join('；');
  };
  var upgrade = function (i) {
    var p = P(); if (!on(p) || !CARDS[i]) return false;
    var st = stageOf(p, i); if (st <= 0 || st >= maxStage()) { if (st >= 4 && st < 6) sys('<span class="text-amber-300">起源、創世要等次元裂縫開放。</span>'); return false; }
    var miss = missOf(st);
    if (miss) { sys('<span class="text-amber-300">升級密奧之卡「' + CARDS[i][0] + '」到' + STAGE[st + 1] + '：' + miss + '。</span>'); return false; }
    var nd = needOf(st), DC = window.__afkDiaCost;
    if (window.__afkCraftLock && window.__afkCraftLock.stop(nd.list)) return false;   // 暫停次元裂縫材料的製作
    nd.list.forEach(function (x) { take(x.id, x.n); });
    if (nd.fee) { if (DC) DC.pay(DC.COST.mioUp); }
    else {
      if (nd.dia) { try { W.pandoraAdjustSharedDiamonds(-nd.dia); } catch (e) {} }
      if (nd.gold) p.gold = (Number(p.gold) || 0) - nd.gold;
    }
    store(p).cards[i] = st + 1;
    if (st + 1 >= 6) { try { if (W.__afkAcStampMio) W.__afkAcStampMio(p, i); } catch (e) {} }   // 正規升到創世：蓋正當來源印記
    sys('<span class="font-bold" style="color:' + STAGE_C[st + 1] + '">🃏 密奧之卡「' + ROMAN[i] + ' ' + CARDS[i][0] + '」升到' + STAGE[st + 1] + '。</span>');
    refresh(); try { saveGame(); } catch (e) {}
    return true;
  };
  // ── 淵源解放（每張卡各付一次）──
  var libNeed = function () {
    var p = P(), DC = window.__afkDiaCost;
    return [
      { k: 'shard', id: SHARD, name: '密奧碎片', n: LIB_COST.shard, have: count(SHARD) },
      { k: 'dream', id: DREAM_X, name: '夢艷結晶', n: LIB_COST.dream, have: count(DREAM_X) },
      { k: 'sherine', id: SHER_X, name: '席琳結晶', n: LIB_COST.sherine, have: count(SHER_X) },
      { k: 'dia', name: '龍之鑽石', n: LIB_COST.dia, have: DC ? DC.have().dia : 0 },
      { k: 'gold', name: '金幣', n: LIB_COST.gold, have: Math.floor(Number(p && p.gold) || 0) }
    ];
  };
  var libState = function (i) {   // 'done'／'hide'（還沒 22 張淵源）／'stage'／'rift'／'miss'／'ok'
    var p = P(); if (!on(p) || !CARDS[i]) return 'hide';
    if (libOf(p, i)) return 'done';
    if (compute(p).ab < CARDS.length) return 'hide';
    if (stageOf(p, i) !== 4) return 'stage';
    if (store(p).riftSeen) return 'rift';
    return libNeed().some(function (x) { return x.have < x.n; }) ? 'miss' : 'ok';
  };
  var liberate = function (i) {
    var p = P(), st0 = libState(i);
    if (st0 === 'miss') {   // 倉庫裡的材料先搬到背包再算一次
      try { var MW = W.__afkMatWh; if (MW && MW.on && MW.on()) [[SHARD, LIB_COST.shard], [DREAM_X, LIB_COST.dream], [SHER_X, LIB_COST.sherine]].forEach(function (x) { var lack = x[1] - count(x[0]); if (lack > 0) { try { MW.pull(x[0], lack); } catch (e) {} } }); } catch (e) {}
      st0 = libState(i);
    }
    if (st0 === 'rift') { sys('<span class="text-amber-300">已經進過次元裂縫，不能再解放。</span>'); return false; }
    if (st0 === 'miss') { sys('<span class="text-amber-300">淵源解放「' + CARDS[i][0] + '」：' + libNeed().filter(function (x) { return x.have < x.n; }).map(function (x) { return x.name + '還差 ' + (x.n - x.have).toLocaleString(); }).join('；') + '。</span>'); return false; }
    if (st0 !== 'ok') return false;
    take(SHARD, LIB_COST.shard); take(DREAM_X, LIB_COST.dream); take(SHER_X, LIB_COST.sherine);
    try { W.pandoraAdjustSharedDiamonds(-LIB_COST.dia); } catch (e) {}
    p.gold = (Number(p.gold) || 0) - LIB_COST.gold;
    var s = store(p); s.lib = s.lib || {}; s.lib[i] = 1;
    sys('<span class="font-bold" style="color:#fb7185">🃏 密奧之卡「' + ROMAN[i] + ' ' + CARDS[i][0] + '」的淵源解放了——牌面裂開，露出底下更深的那一層。</span>');
    refresh(); try { saveGame(); } catch (e) {}
    return true;
  };
  var equipCard = function (i) {
    var p = P(); if (!on(p) || stageOf(p, i) <= 0) return false;
    var id = idOf(i);
    if (p.eq && p.eq.mio && p.eq.mio.id === id) return true;
    var it = (p.inv || []).find(function (x) { return x && x.id === id; });
    if (!it) { gainItem(id, 1, true, true); it = (p.inv || []).find(function (x) { return x && x.id === id; }); }   // 卡片道具不見了就補一張
    if (!it) return false;
    try { equipItem(it); } catch (e) { return false; }
    refresh();
    return !!(p.eq.mio && p.eq.mio.id === id);
  };
  // 目前生效的效果（介面用）
  var summary = function (p) {
    var c = compute(p), out = [];
    Object.keys(c.act).forEach(function (i) { i = Number(i); var a = c.act[i]; out.push({ i: i, st: a.st, lib: a.lib, t: CARDS[i][2](a.v) }); });
    return { c: c, list: out };
  };
  var ui = { sel: -1 };
  var CSS = '#afk-mio-ov{position:fixed;inset:0;z-index:10040;background:rgba(2,6,23,.72);display:flex;align-items:center;justify-content:center;padding:12px}'
    + '#afk-mio{width:min(760px,100%);max-height:min(92vh,100%);overflow-y:auto;background:linear-gradient(160deg,#1e1530,#0f0d16 55%);border:1px solid #8b6db8;border-radius:14px;padding:14px;color:#e7e5e4;font-size:13px;line-height:1.5;box-shadow:0 10px 40px rgba(0,0,0,.7)}'
    + '#afk-mio .hd{display:flex;align-items:center;gap:10px}#afk-mio .hd b{font-size:18px;color:#f5d0fe;letter-spacing:2px}#afk-mio .hd .x{margin-left:auto}'
    + '#afk-mio .lore{color:#a8a29e;font-size:12px;margin-top:4px}'
    + '#afk-mio .bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:10px;padding:8px 10px;border:1px solid #4c3d66;border-radius:10px;background:rgba(17,12,28,.8)}'
    + '#afk-mio .bar img{width:28px;height:28px}#afk-mio .bar .n{font-size:16px;font-weight:bold;color:#f0abfc}'
    + '#afk-mio .prog{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:8px}'
    + '#afk-mio .prog div{padding:6px 8px;border:1px solid #3b3150;border-radius:8px;background:rgba(17,12,28,.7);font-size:12px}#afk-mio .prog div.ok{border-color:#fcd34d;box-shadow:0 0 8px rgba(252,211,77,.25) inset}'
    + '#afk-mio .prog b{display:block;font-size:13px}'
    + '#afk-mio .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:6px;margin-top:10px}'
    + '#afk-mio .cd{position:relative;display:flex;flex-direction:column;align-items:center;padding:6px 2px;border:1px solid #3b3150;border-radius:8px;background:rgba(17,12,28,.8);cursor:pointer;color:inherit;font:inherit}'
    + '#afk-mio .cd img{width:52px;height:52px;border-radius:6px}#afk-mio .cd.off img{filter:grayscale(1) brightness(.35)}#afk-mio .cd span{font-size:11px;white-space:nowrap}'
    + '#afk-mio .cd.sel{border-color:#f0abfc;box-shadow:0 0 0 1px #f0abfc inset,0 0 10px rgba(240,171,252,.35)}#afk-mio .cd i{position:absolute;top:2px;left:4px;font-style:normal;font-size:10px;font-weight:bold}'
    + '#afk-mio .cd u{position:absolute;top:2px;right:4px;text-decoration:none;font-size:10px;color:#86efac}'
    + '#afk-mio .det{margin-top:10px;padding:10px;border:1px solid #8b6db8;border-radius:10px;background:rgba(24,16,38,.9)}'
    + '#afk-mio .det .top{display:flex;gap:12px;align-items:center}#afk-mio .det .top img{width:72px;height:72px;border-radius:8px}'
    + '#afk-mio .det table{width:100%;border-collapse:collapse;margin-top:8px;font-size:12px}#afk-mio .det td{padding:5px 6px;border-top:1px solid #2e2540}#afk-mio .det td.s{white-space:nowrap;font-weight:bold;width:1%}#afk-mio .det tr.now td{background:rgba(240,171,252,.08)}'
    + '#afk-mio .acts{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}'
    + '#afk-mio button.mb{padding:6px 14px!important;border-radius:8px!important;font-weight:bold;font-size:13px;border:1px solid #f0abfc!important;background:linear-gradient(#a21caf,#581c87)!important;color:#fdf4ff!important;cursor:pointer;white-space:nowrap;opacity:1!important}'
    + '#afk-mio button.mb[disabled]{border-color:#3b3150!important;background:#1c1726!important;color:#57534e!important;cursor:not-allowed}'
    + '#afk-mio .sum{margin-top:10px;font-size:12px;color:#d6d3d1}#afk-mio .sum b{color:#86efac}'
    + '@media (max-width:480px){#afk-mio{padding:10px}#afk-mio .prog{grid-template-columns:1fr}#afk-mio .grid{grid-template-columns:repeat(4,minmax(0,1fr))}#afk-mio .cd img{width:44px;height:44px}}';
  var ico = function (id) { var d = DB.items[id]; try { return d && typeof getIconUrl === 'function' ? getIconUrl(d) : (d && d.img) || ''; } catch (e) { return (d && d.img) || ''; } };
  var close = function () { var o = document.getElementById('afk-mio-ov'); if (o) o.remove(); };
  var render = function () {
    var p = P(), ov = document.getElementById('afk-mio-ov'); if (!p || !ov) return;
    if (!document.getElementById('afk-mio-css')) { var st = document.createElement('style'); st.id = 'afk-mio-css'; st.textContent = CSS; document.head.appendChild(st); }
    var s = store(p), sm = summary(p), v = sm.c, eq = equippedIdx(p), n = CARDS.length, sh = count(SHARD);
    if (ui.sel < 0) ui.sel = eq >= 0 ? eq : 0;
    var h = '<div id="afk-mio"><div class="hd"><img src="' + esc(ico(SHARD)) + '" style="width:36px;height:36px"><b>密奧之卡</b><button class="mb x" data-mio="close">關閉</button></div>'
      + '<div class="lore">夢域鏡的夢裡散落著二十二張牌的碎片。拼回來的牌會一直亮著；裝在身上的那張，才會露出它真正的樣子。</div>'
      + '<div class="bar"><img src="' + esc(ico(SHARD)) + '">密奧碎片 <span class="n">' + sh + '</span><span style="flex:1"></span>'
      + '<button class="mb" data-mio="open"' + (sh >= COST[0] && v.lit < n ? '' : ' disabled') + '>點亮一張（碎片 ×' + COST[0] + '）</button></div>'
      + '<div class="prog">' + SET.map(function (x, k) { if (k === 6 ? v.ab < n : (k >= 4 && !riftOpen())) return ''; var c = [v.lit, v.th, v.ma, v.ab, v.og, v.cr, v.lb][k] || 0; return '<div class="' + (c >= n ? 'ok' : '') + '"><b style="color:' + (STAGE_C[k + 1] || '#fb7185') + '">' + ['點亮', '托特以上', '馬賽以上', '淵源以上', '起源以上', '創世', '解放淵源'][k] + ' ' + c + '／' + n + '</b>' + esc(x.n) + '：' + esc(x.txt) + '</div>'; }).join('') + '</div>'
      + (v.title ? '<div style="margin-top:6px;color:#fef3c7;font-weight:bold">稱號：' + esc(v.title) + '</div>' : '')
      + '<div class="grid">' + CARDS.map(function (c, i) {
          var st = Number(s.cards[i]) || 0;
          return '<button type="button" class="cd' + (st ? '' : ' off') + (i === ui.sel ? ' sel' : '') + '" data-mio="sel:' + i + '"><img src="' + esc(ico(idOf(i))) + '">'
            + (st ? '<i style="color:' + (libOf(p, i) && st === 4 ? '#fb7185' : STAGE_C[st]) + '">' + (libOf(p, i) && st === 4 ? '解放' : STAGE[st]) + '</i>' : '') + (i === eq ? '<u>裝備中</u>' : '') + '<span>' + ROMAN[i] + ' ' + esc(c[0]) + '</span></button>';
        }).join('') + '</div>';
    var i = ui.sel, c = CARDS[i], st = Number(s.cards[i]) || 0;
    h += '<div class="det"><div class="top"><img src="' + esc(ico(idOf(i))) + '"' + (st ? '' : ' style="filter:grayscale(1) brightness(.4)"') + '><div><div style="font-size:16px;font-weight:bold;color:#f5d0fe">' + ROMAN[i] + ' ' + esc(c[0]) + '</div>'
      + '<div style="color:' + (st ? STAGE_C[st] : '#78716c') + '">' + (st ? '目前：' + (libOf(p, i) && st === 4 ? '解放淵源' : STAGE[st]) + (i === eq ? '（裝備中，用這個階段）' : '（沒裝著，只給偉特的效果）') : '還沒點亮') + '</div></div></div>'
      + '<table>' + [1, 2, 3, 4, 5, 6].filter(function (k) { return k <= maxStage(); }).map(function (k) {
          var locked = false;   // 次元裂縫開放前只列到淵源（未開放的內容不放進介面說明）
          return '<tr class="' + (k === st && !libOf(p, i) ? 'now' : '') + '"><td class="s" style="color:' + STAGE_C[k] + '">' + STAGE[k] + '</td><td>'
            + esc(descOf(i, k))
            + (k >= 2 ? '<div style="color:#a8a29e;font-size:11px">裝著時另有：' + esc(auraTxt(k)) + '</div>' : '')
            + (k >= 4 && riftOpen() ? '<div style="color:#67e8f9;font-size:11px">次元效果（只在次元裂縫）：' + esc(dimDesc(i, k)) + '</div>' : '')
            + (locked ? '<div style="color:#78716c;font-size:11px">次元裂縫開放後開放</div>' : '') + '</td></tr>'; }).join('') + (v.ab >= n ? '<tr class="' + (libOf(p, i) ? 'now' : '') + '"><td class="s" style="color:#fb7185">解放淵源</td><td>' + esc(descOf(i, 4, true)) + '<div style="color:#a8a29e;font-size:11px">裝著時另有：' + esc(auraTxt(4, true)) + '</div></td></tr>' : '') + '</table>'
      + '<div class="acts">'
      + (st > 0 && st < maxStage() ? (function () {
          var nd = needOf(st), m = missOf(st), DC = window.__afkDiaCost, parts = nd.list.map(function (x) { return x.name + ' ×' + x.n.toLocaleString(); });
          if (nd.fee && DC) parts.push('💎 ' + DC.COST.mioUp.toLocaleString() + '＋金幣 ' + DC.goldOf(DC.COST.mioUp).toLocaleString());
          if (nd.dia) parts.push('💎 ' + nd.dia.toLocaleString()); if (nd.gold) parts.push('金幣 ' + nd.gold.toLocaleString());
          return '<button class="mb" data-mio="up:' + i + '"' + (m ? ' disabled' : '') + '>升到' + STAGE[st + 1] + '（' + parts.join('＋') + '）</button>' + (m ? '<div class="mio-miss" style="color:#fca5a5;font-size:12px">' + esc(m) + '</div>' : ''); })() : '')
      + (function () {
          var ls = libState(i); if (ls === 'hide' || ls === 'done') return ls === 'done' ? '<span style="color:#fb7185;font-weight:bold;align-self:center">已解放</span>' : '';
          var cost = '碎片 ×' + LIB_COST.shard.toLocaleString() + '＋夢艷結晶 ×' + LIB_COST.dream.toLocaleString() + '＋席琳結晶 ×' + LIB_COST.sherine.toLocaleString() + '＋💎 ' + LIB_COST.dia.toLocaleString() + '＋金幣 ' + LIB_COST.gold.toLocaleString();
          var why = ls === 'rift' ? '已經進過次元裂縫，不能再解放' : ls === 'stage' ? '這張要先升到淵源' : ls === 'miss' ? libNeed().filter(function (x) { return x.have < x.n; }).map(function (x) { return x.name + '還差 ' + (x.n - x.have).toLocaleString(); }).join('；') : '';
          return '<button class="mb" data-mio="lib:' + i + '"' + (ls === 'ok' || ls === 'miss' ? '' : ' disabled') + '>淵源解放（' + cost + '）</button>' + (why ? '<div style="color:#fca5a5;font-size:12px">' + esc(why) + '</div>' : '');
        })()
      + olibHtml(i)
      + (st > 0 && i !== eq ? '<button class="mb" data-mio="eq:' + i + '">裝備這張</button>' : '')
      + '</div></div>';
    var std = v.eqSt >= 2 ? (STD[stdKeyC(v)] || {})[p.cls] : null;
    h += '<div class="sum"><b style="color:#f5d0fe">目前生效</b>'
      + (sm.list.length ? '<ul style="margin:4px 0 0 18px;list-style:disc">' + sm.list.map(function (x) { return '<li><span style="color:' + (x.lib ? '#fb7185' : STAGE_C[x.st]) + '">' + ROMAN[x.i] + ' ' + esc(CARDS[x.i][0]) + '（' + (x.lib ? '解放淵源' : STAGE[x.st]) + '）</span>：' + esc(x.t) + '</li>'; }).join('') + '</ul>' : '：還沒有點亮的卡')
      + (std ? '<div style="margin-top:4px">裝著的卡是' + (v.eqLib ? '解放淵源' : STAGE[v.eqSt]) + '：' + esc(auraTxt(v.eqSt, v.eqLib)) + '；保底（' + (v.eqLib ? '解放淵源' : stdName(v.eqSt)) + '標準）：' + STD_N.map(function (nm, k) { return nm + ' ' + (k === 3 ? '' : '') + std[k].toLocaleString(); }).join('、') + '</div>' : '')
      + (Object.keys(v.set).length ? '<div style="margin-top:4px">收集加成：' + SET.filter(function (x, k) { return [v.lit, v.th, v.ma, v.ab, v.og, v.cr, v.lb][k] >= n && Object.keys(x.fx).length; }).map(function (x) { return esc(x.txt); }).join('；') + '</div>' : '')
      + '</div>'
      + '<div class="lore" style="margin-top:6px">取得：席琳夢域鏡裡一般怪物 0.001%、頭目 0.1% 掉密奧碎片，乘隊伍人數（最多 ×16）。點亮 10 個、托特 20 個、馬賽 30 個。密奧欄位在裝備視窗第二頁、刻印下面。</div></div>';
    ov.innerHTML = h;
    ov.querySelectorAll('[data-mio]').forEach(function (b) {
      b.onclick = function (ev) {
        ev.stopPropagation();
        var a = b.getAttribute('data-mio').split(':');
        if (a[0] === 'close') return close();
        if (a[0] === 'open') { var k = openCard(); if (k >= 0) ui.sel = k; }
        else if (a[0] === 'sel') ui.sel = Number(a[1]);
        else if (a[0] === 'up') upgrade(Number(a[1]));
        else if (a[0] === 'eq') equipCard(Number(a[1]));
        else if (a[0] === 'lib') liberate(Number(a[1]));
        else if (a[0] === 'olib') olibUp(Number(a[1]));
        try { if (typeof updateUI === 'function') updateUI(); if (typeof renderTabs === 'function') renderTabs(); } catch (e) {}
        render();
      };
    });
  };
  var open = function () {
    var p = P(); if (!on(p)) return;
    try { if (typeof closeModal === 'function') closeModal(); } catch (e) {}
    close();
    var ov = document.createElement('div'); ov.id = 'afk-mio-ov';
    ov.addEventListener('click', function (e) { if (e.target === ov) close(); });
    document.body.appendChild(ov); render();
  };
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (u) {
      var p = P(), it = p && (p.inv || []).find(function (i) { return i && i.uid === u; });
      if (!it || it.id !== SHARD) return oUse.apply(this, arguments);
      if (arguments[1]) return;   // 自動使用不碰
      open();
    };
    try { (0, eval)('useItem = window.useItem'); } catch (e) {}
  }
  // 卡片的道具視窗多一顆「打開密奧之卡」
  if (typeof W.openModal === 'function') {
    var oModal = W.openModal;
    W.openModal = function (item) {
      var r = oModal.apply(this, arguments);
      try {
        if (item && idxOf(item.id) >= 0 && on(P())) {
          var box = document.getElementById('modal-actions');
          if (box) { var b = document.createElement('button'); b.className = 'col-span-2 w-full btn border-fuchsia-700 bg-fuchsia-900 hover:bg-fuchsia-800 text-fuchsia-100 py-3 text-lg font-bold'; b.textContent = '🃏 打開密奧之卡'; b.onclick = function () { ui.sel = idxOf(item.id); open(); }; box.insertBefore(b, box.firstChild); }
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('openModal = window.openModal'); } catch (e) {}
  }

  // ── NPC：歐瑞村莊的洛蒂（玩家 2026-11-05 23:53：原本的德州撲克荷官改當密奧之卡的 NPC）──
  var NPC_ID = 'npc_afk_mio', NPC_N = '洛蒂', NPC_T = '密奧之卡';
  var npcPanel = function (div) {
    if (!div) return;
    var Kt = W.__afkNpcKit; if (Kt && Kt.css) Kt.css();
    var p = P();
    if (!p || !on(p)) { div.innerHTML = '<div class="afk-ax"><p class="ax-lore">「牌今天不想說話。」</p></div>'; return; }
    var c = compute(p), n = CARDS.length;
    div.innerHTML = '<div class="afk-ax"><p class="ax-lore">洛蒂把二十二張牌在桌上攤成一個圓：「牌會記得你走過的夢。拼回來的牌，裝在身上的那張，才會露出它真正的樣子。」</p>'
      + '<div class="ax-row"><div class="ax-main"><div><div class="ax-name">🃏 密奧之卡</div><div class="ax-desc">密奧碎片 ' + count(SHARD).toLocaleString() + ' 個；點亮 ' + c.lit + '／' + n + '、馬賽以上 ' + c.ma + '／' + n + '、淵源以上 ' + c.ab + '／' + n + '</div></div></div>'
      + '<div class="ax-act"><button type="button" class="ax-btn" data-mio-npc="open">打開</button></div></div></div>';
    var b = div.querySelector('[data-mio-npc="open"]'); if (b) b.onclick = function () { open(); };
  };
  try {
    var Lr = W.__afkLore, ndef = { id: NPC_ID, n: NPC_N, title: NPC_T, type: 'quest', classicHide: true,
      d: '在歐瑞村莊替人解牌的洛蒂。點亮、升級、裝備密奧之卡。' };
    if (Lr && Lr.addNpc) Lr.addNpc('town_oren', ndef, '6804', [58, 80]);
    else if (DB.towns && DB.towns.town_oren && !DB.towns.town_oren.npcs.some(function (x) { return x.id === NPC_ID; })) DB.towns.town_oren.npcs.push(ndef);
    var Kn = W.__afkNpcKit; if (Kn && Kn.hookNpc) Kn.hookNpc(NPC_ID, NPC_N, NPC_T, npcPanel);
  } catch (e) { console.warn('[AFK-mio] NPC', e); }

  // ── 起源／創世：裝著的那張卡改用起源規則（玩家 2026-11-11 19:16 確認上線）──
  var OG = function (k) { var c = cur(); return c.origin && c.origin.i === K[k] ? c.origin.v : null; };
  var ofire = function (k) { var i = K[k]; if (!X) return; X.pop('mioo' + i, (DB.items[idOf(i)] || {}).img, CARDS[i][0], '#22d3ee', {owner:P(),verb:'起源密奧'}); X.note('mioo' + i, '<span style="color:#22d3ee">🃏【' + CARDS[i][0] + '・起源】</span>' + esc(descOf(i, cur().origin.st))); };
  var twHour = function () { return new Date(Date.now() + 8 * 3600000).getUTCHours(); };
  var isNight = function () { var h = twHour(); return h >= 18 || h < 6; };
  // 數值類：女祭司（MP 消耗）、月亮（夜晚迴避、命中）
  if (typeof W.recomputeStats === 'function') {
    var oRe2 = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oRe2.apply(this, arguments);
      try {
        var p = P(); if (p && p.d && on(p)) {
          var pr = OG('priestess'); if (pr) p.d.mpReduce = (Number(p.d.mpReduce) || 0) + pr.pct;
          var mo = OG('moon'); if (mo && isNight()) { p.d.er = (Number(p.d.er) || 0) + mo.er; p.d.extraHit = (Number(p.d.extraHit) || 0) + mo.hit; }
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('recomputeStats = window.recomputeStats'); } catch (e) {}
  }
  if (typeof W.playerEquipPotionBonusPct === 'function') {
    var oPot2 = W.playerEquipPotionBonusPct;
    W.playerEquipPotionBonusPct = function () { var v = oPot2.apply(this, arguments); try { var t = OG('temperance'); if (t) v += t.pot; } catch (e) {} return v; };
    try { (0, eval)('playerEquipPotionBonusPct = window.playerEquipPotionBonusPct'); } catch (e) {}
  }
  if (X) {
    var og = { foolAt: -1e9, inv: 0, mag: 0, lovAt: -1e9, starAt: -1e9, hierAt: 0, regAt: 0, cc: false, reap: 0, wasCC: false };
    var RR = function () { return W.AFK_RELIC_RUNTIME; };
    X.on('taken', function (ent, dmg, mob) {
      var p = P(); if (!p || !on(p) || !(dmg > 0)) return dmg;
      if (ent === p && tk() < og.inv) return 0;   // 愚者的無敵
      var ju = OG('justice'); if (ju && ent === p && mob && mob.boss && !mob._dead) X.hitMob(mob, dmg * ju.pct / 100);
      return dmg;
    });
    X.on('dealt', function (actor, target, v, opt) {
      var p = P(); if (!p || !on(p) || !(v > 0) || !target) return v;
      var c = cur(); if (!c.origin) return v;
      var m = 1;
      if (actor !== p) { var em = OG('emperor'); if (em && (p.allies || []).indexOf(actor) >= 0) m *= 1 + em.pct / 100; return v * m; }
      var mg = OG('magician'); if (mg && opt.kind === 'magic') { og.mag++; if (og.mag > mg.n) { og.mag = 0; m *= mg.mult; ofire('magician'); } }
      var ch = OG('chariot'); if (ch) { try { var mv = RR() && RR().state(p, '_movement'); if (mv && mv.moving) m *= 1 + ch.pct / 100; } catch (e) {} }
      var sg = OG('strength'); if (sg && opt.packet) m *= 1 + sg.pct / 100;
      var hm = OG('hermit'); if (hm && X.party() <= 4) m *= 1 + hm.pct / 100;
      var wh = OG('wheel'); if (wh && opt.packet && opt.packet.crit && rnd() < wh.ch / 100) { try { var cd = p.cds || {}; ['atkSk', 'healSk', 'purifySk', 'convertSk'].forEach(function (k) { if (cd[k] > 0) cd[k] = Math.max(0, cd[k] - 10); }); if (cd.healSkillCds) Object.keys(cd.healSkillCds).forEach(function (k) { cd.healSkillCds[k] = Math.max(0, cd.healSkillCds[k] - 10); }); } catch (e) {} ofire('wheel'); }
      var hg = OG('hanged'); if (hg && og.cc) { og.cc = false; m *= 1 + hg.pct / 100; ofire('hanged'); }
      if (OG('death') && tk() < og.reap) m *= 1.2;
      var dv = OG('devil'); if (dv && target.hp > 0 && target.curHp > target.hp * 0.8) m *= 1 + dv.pct / 100;
      var tw = OG('tower'); if (tw && target.boss) { var rg = 1; try { rg = typeof mobRageDmgMult === 'function' ? mobRageDmgMult(target) : 1; } catch (e) {} if (rg > 1 || target._enraged) m *= 1 + tw.pct / 100; }
      var su = OG('sun'); if (su && !isNight()) m *= 1 + su.pct / 100;
      var jg = OG('judgement'); if (jg && target.boss && target.hp > 0 && target.curHp < target.hp * 0.3) m *= 1 + jg.pct / 100;
      return v * m;
    });
    X.on('tick', function () {
      var p = P(); if (!p || !on(p) || p.dead) return;
      var c = cur(); if (!c.origin) return;
      var t = tk();
      var em = OG('empress'); if (em && t >= og.regAt) { og.regAt = t + 50; p.hp = Math.min(p.mhp, (p.hp || 0) + em.hp); GiranPartyView.combatAllies(p).forEach(function (a) { if (a && !a._downed && a.curHp > 0) a.curHp = Math.min(a.mhp, a.curHp + em.hp); }); }
      var hi = OG('hierophant');
      if (hi && t >= og.hierAt && X.inCombat()) {
        og.hierAt = t + hi.cd * 10; var any = false;
        [p].concat(p.allies || []).forEach(function (e) { var stt = e && e.statuses; if (!stt) return; for (var j = 0; j < DEB.length; j++) { if ((Number(stt[DEB[j]]) || 0) > 0) { stt[DEB[j]] = 0; any = true; break; } } });
        if (any) ofire('hierophant');
      }
      var hg = OG('hanged');
      if (hg) { var stt0 = p.statuses || {}, nowCC = (stt0.stun || 0) > 0 || (stt0.freeze || 0) > 0 || (stt0.paralyze || 0) > 0; if (og.wasCC && !nowCC) og.cc = true; og.wasCC = nowCC; }
    });
    X.on('kill', function (m) { var p = P(), d = OG('death'); if (!p || !d || !on(p)) return; if (rnd() < d.ch / 100) { og.reap = tk() + 50; ofire('death'); } });
    X.on('death', function () {
      var p = P(); if (!p || !on(p)) return false;
      var c = cur(); if (!c.origin) return false;
      var t = tk();
      var fo = OG('fool'); if (fo && t >= og.foolAt) { og.foolAt = t + fo.cd * 10; og.inv = t + fo.sec * 10; p.hp = 1; ofire('fool'); return true; }
      var lv = OG('lovers');
      if (lv && t >= og.lovAt) {
        var al = (p.allies || []).filter(function (a) { return a && !a._downed && a.curHp > 0; }).sort(function (a, b) { return b.curHp - a.curHp; })[0];
        if (al) { og.lovAt = t + lv.cd * 10; al.curHp = 0; p.hp = Math.max(1, Math.floor(p.mhp * 0.3)); ofire('lovers'); return true; }
      }
      var st = OG('star'); if (st && t - og.starAt >= 3000) { og.starAt = t; p.hp = Math.max(1, Math.floor(p.mhp * st.hp / 100)); ofire('star'); return true; }
      return false;
    });
  }

  // ══ 解放起源・解放創世（設計稿 mio-doll-rift-design 第八節；Ping 11-18 20:02 材料定案）══
  //   22 張都到創世才開放；每張卡各自解放；裝著那張才生效（沒裝著的照舊只給偉特）。
  //   起源光環（疊在原本光環上）：造成的傷害 +5%、受到的傷害 −5%、異常狀態抵抗 +20%、次元裂縫裡取回力量 +5%。
  var OLIB_COST = [
    { dim: 50000, cry: 100000, dream: 200000, sher: 500000, blood: 100000, gold: 50000000000 },
    { dim: 100000, cry: 200000, dream: 500000, sher: 1000000, blood: 500000, gold: 100000000000 }
  ];
  var OLIB_N = ['解放起源', '解放創世'];
  var OLIB = [
    [[30, 50], function (v) { return '無敵結束後 5 秒內造成的傷害 +' + v + '%'; }],
    [[30, 50], function (v) { return '觸發加倍時，另外對附近 2 隻怪造成同樣傷害的 ' + v + '%'; }],
    [[60, 45], function (v) { return 'MP 低於 30% 時，5 秒內技能不消耗 MP（每 ' + v + ' 秒一次）'; }],
    [[3, 5], function (v) { return '每 5 秒的回復也給召喚物；隊伍每多 1 人，回復 +' + v + '%'; }],
    [[8, 12], function (v) { return '傭兵受到的傷害 −' + v + '%'; }],
    [[5, 8], function (v) { return '解除異常成功時回復最大 HP ' + v + '%'; }],
    [[30, 50], function (v) { return '替你倒下的傭兵 10 秒後以 ' + v + '% HP 站起來'; }],
    [[10, 15], function (v) { return '移動中受到的傷害 −' + v + '%'; }],
    [[0.3, 0.5], function (v) { return '一般攻擊額外造成目標目前 HP ' + v + '% 的傷害（頭目最多該次傷害 ×5）'; }],
    [[15, 25], function (v) { return '隊伍 4 人以下時，迴避 +' + v; }],
    [[30, 50], function (v) { return '冷卻減少觸發時，下一招技能傷害 +' + v + '%'; }],
    [[1, 1], function () { return '反彈給頭目的傷害可以爆擊'; }],
    [[30, 50], function (v) { return '被暈眩、冰凍、麻痺期間受到的傷害 −' + v + '%'; }],
    [[2, 3], function (v) { return '死神之鐮期間打倒怪物，鐮刀時間 +' + v + ' 秒（最多 15 秒）'; }],
    [[10, 15], function (v) { return '藥水溢出的回復量轉成護盾（上限最大 HP ' + v + '%）'; }],
    [[1, 1], function () { return '對 HP 高於 80% 的目標，第一下必定爆擊（每隻一次）'; }],
    [[15, 25], function (v) { return '頭目狂暴時，受到它的傷害 −' + v + '%'; }],
    [[40, 60], function (v) { return '救命觸發後 10 秒內造成的傷害 +' + v + '%'; }],
    [[1, 1], function () { return '夜晚迴避成功時，下一次攻擊必定爆擊'; }],
    [[1, 2], function (v) { return '白天每打倒一隻怪回復最大 HP ' + v + '%'; }],
    [[20, 30], function (v) { return '頭目 HP 低於 30% 時，技能冷卻 −' + v + '%'; }],
    [[1.1, 1.2], function (v) { return '其他點亮的卡給的偉特效果再 ×' + v; }]
  ];
  var olibTxt = function (i, lv) { return OLIB[i][1](OLIB[i][0][Math.max(1, lv) - 1]); };
  var OLIB_AURA = '起源光環：造成的傷害 +5%、受到的傷害 −5%、異常狀態抵抗 +20%、次元裂縫裡取回力量 +5%';
  var olibNeed = function (lv) {
    var p = P(), c = OLIB_COST[lv], DC = W.__afkDiaCost;
    return [
      { id: DIM_CARD, name: '次元密奧卡', n: c.dim, have: count(DIM_CARD) },
      { id: 'afk_dim_crystal', name: '次元結晶', n: c.cry, have: count('afk_dim_crystal') },
      { id: DREAM_X, name: '夢艷結晶', n: c.dream, have: count(DREAM_X) },
      { id: SHER_X, name: '席琳結晶', n: c.sher, have: count(SHER_X) },
      { id: BLOOD, name: '血龍鑽', n: c.blood, have: count(BLOOD) },
      { k: 'gold', name: '金幣', n: c.gold, have: Math.floor(Number(p && p.gold) || 0) }
    ];
  };
  var olibState = function (i) {   // 'hide'／'done'／'stage'／'miss'／'ok'
    var p = P(); if (!on(p) || !CARDS[i]) return 'hide';
    if (compute(p).cr < CARDS.length) return 'hide';
    var lv = st6lib(p, i); if (lv >= 2) return 'done';
    if (stageOf(p, i) < 6) return 'stage';
    return olibNeed(lv).some(function (x) { return x.have < x.n; }) ? 'miss' : 'ok';
  };
  var olibUp = function (i) {
    var p = P(), lv = st6lib(p, i), stt = olibState(i);
    if (stt === 'miss') { try { var MW = W.__afkMatWh; if (MW && MW.on && MW.on()) olibNeed(lv).forEach(function (x) { if (!x.id) return; var lack = x.n - count(x.id); if (lack > 0) { try { MW.pull(x.id, lack); } catch (e) {} } }); } catch (e) {} stt = olibState(i); }
    if (stt === 'miss') { sys('<span class="text-amber-300">' + OLIB_N[lv] + '「' + CARDS[i][0] + '」：' + olibNeed(lv).filter(function (x) { return x.have < x.n; }).map(function (x) { return x.name + '還差 ' + (x.n - x.have).toLocaleString(); }).join('；') + '。</span>'); return false; }
    if (stt !== 'ok') return false;
    olibNeed(lv).forEach(function (x) { if (x.id) take(x.id, x.n); }); p.gold = (Number(p.gold) || 0) - OLIB_COST[lv].gold;
    var s = store(p); s.olib = s.olib || {}; s.olib[i] = lv + 1;
    sys('<span class="font-bold" style="color:#22d3ee">🃏 密奧之卡「' + ROMAN[i] + ' ' + CARDS[i][0] + '」' + OLIB_N[lv] + '——' + esc(olibTxt(i, lv + 1)) + '。</span>');
    refresh(); try { saveGame(); } catch (e) {}
    return true;
  };
  var olibHtml = function (i) {
    var p = P(), stt = olibState(i); if (stt === 'hide') return '';
    var lv = st6lib(p, i);
    var head = '<div style="color:#67e8f9;font-size:12px;margin:2px 0">' + (lv ? OLIB_N[lv - 1] + '：' + esc(olibTxt(i, lv)) + (lv < 2 ? '　→　' + OLIB_N[1] + '：' + esc(olibTxt(i, 2)) : '') : OLIB_N[0] + '：' + esc(olibTxt(i, 1)) + '；' + OLIB_N[1] + '：' + esc(olibTxt(i, 2))) + '<br>' + esc(OLIB_AURA) + '</div>';
    if (stt === 'done') return head + '<span style="color:#22d3ee;font-weight:bold;align-self:center">已解放創世</span>';
    var c = OLIB_COST[lv], cost = '次元密奧卡 ×' + c.dim.toLocaleString() + '＋次元結晶 ×' + c.cry.toLocaleString() + '＋夢艷結晶 ×' + c.dream.toLocaleString() + '＋席琳結晶 ×' + c.sher.toLocaleString() + '＋血龍鑽 ×' + c.blood.toLocaleString() + '＋金幣 ' + c.gold.toLocaleString();
    var why = stt === 'stage' ? '這張要先升到創世' : stt === 'miss' ? olibNeed(lv).filter(function (x) { return x.have < x.n; }).map(function (x) { return x.name + '還差 ' + (x.n - x.have).toLocaleString(); }).join('；') : '';
    return head + '<button class="mb" data-mio="olib:' + i + '"' + (stt === 'ok' || stt === 'miss' ? '' : ' disabled') + '>' + OLIB_N[lv] + '（' + cost + '）</button>' + (why ? '<div style="color:#fca5a5;font-size:12px">' + esc(why) + '</div>' : '');
  };
  // ── 效果 ──
  var OLV = function (k) { var p = P(); if (!p || !on(p)) return 0; var c = cur(); if (!c.origin || c.origin.st < 6 || c.eq !== K[k]) return 0; return st6lib(p, c.eq); };
  var OV = function (k) { var lv = OLV(k); return lv ? OLIB[K[k]][0][lv - 1] : 0; };
  var AUR = function () { var p = P(), c = p && on(p) ? cur() : null; return !!(c && c.origin && c.origin.st >= 6 && st6lib(p, c.eq) > 0); };
  if (X) {
    var ol = { foolA: 0, foolB: 0, magX: false, prN: 0, prU: 0, prMp: 0, whX: false, reap0: 0, reapS: 0, reapU: 0, starU: 0, lov: [] };
    var oPop = X.pop;
    X.pop = function (key) {
      try {
        var m = /^mioo(\d+)$/.exec(String(key || '')), t = tk(), p = P();
        if (m && p) {
          var i = Number(m[1]);
          if (i === K.fool && OV('fool')) { var sec = originVal(K.fool, 6).sec; ol.foolA = t + sec * 10; ol.foolB = ol.foolA + 50; }
          if (i === K.magician && OV('magician')) ol.magX = true;
          if (i === K.hierophant && OV('hierophant')) p.hp = Math.min(p.mhp, p.hp + Math.floor(p.mhp * OV('hierophant') / 100));
          if (i === K.lovers && OV('lovers')) (p.allies || []).forEach(function (a) { if (a && !(a.curHp > 0) && ol.lov.every(function (x) { return x.a !== a; })) ol.lov.push({ a: a, at: t + 100, pct: OV('lovers') }); });
          if (i === K.wheel && OV('wheel')) ol.whX = true;
          if (i === K.death && OV('death')) { ol.reapS = t; ol.reap0 = t + 50; ol.reapU = t + 50; }
          if (i === K.star && OV('star')) ol.starU = t + 100;
        }
      } catch (e) {}
      return oPop.apply(this, arguments);
    };
    (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob) {
      var p = P(); if (!p || !ent) return 1; var k = 1;
      try {
        if (ent === p) {
          if (AUR()) k *= 0.95;
          var ch = OV('chariot'); if (ch) { var mv = W.AFK_RELIC_RUNTIME && W.AFK_RELIC_RUNTIME.state(p, '_movement'); if (mv && mv.moving) k *= 1 - ch / 100; }
          var hg = OV('hanged'); if (hg) { var s0 = p.statuses || {}; if ((s0.stun || 0) > 0 || (s0.freeze || 0) > 0 || (s0.paralyze || 0) > 0) k *= 1 - hg / 100; }
          var tw = OV('tower'); if (tw && mob && mob.boss) { var rg = 1; try { rg = typeof mobRageDmgMult === 'function' ? mobRageDmgMult(mob) : 1; } catch (e) {} if (rg > 1 || mob._enraged) k *= 1 - tw / 100; }
        } else if ((p.allies || []).indexOf(ent) >= 0) { var em = OV('emperor'); if (em) k *= 1 - em / 100; }
      } catch (e) {}
      return k;
    });
    X.on('taken', function (ent, dmg, mob) {
      var p = P(); if (!p || ent !== p || !(dmg > 0) || !mob || !mob.boss || mob._dead || !OV('justice')) return dmg;
      try { var ju = originVal(K.justice, 6).pct, cr = Math.min(80, Number(p.d && (p.d.meleeCrit || p.d.crit)) || 10); if (rnd() * 100 < cr) X.hitMob(mob, dmg * ju / 100 * 0.5); } catch (e) {}
      return dmg;
    });
    X.on('dealt', function (actor, target, v, opt) {
      var p = P(); if (!p || actor !== p || !(v > 0) || !target) return v;
      var t = tk(), m = 1, add = 0; opt = opt || {};
      if (AUR()) m *= 1.05;
      var fo = OV('fool'); if (fo && t >= ol.foolA && t < ol.foolB) m *= 1 + fo / 100;
      if (ol.magX) { ol.magX = false; var mg = OV('magician'); if (mg) { var n = 0; (mapState.mobs || []).forEach(function (x) { if (n < 2 && x && x !== target && !x._dead && x.curHp > 0 && !x._isAlly) { n++; X.hitMob(x, v * mg / 100); } }); } }
      var wh = OV('wheel'); if (ol.whX && wh && !opt.packet) { ol.whX = false; m *= 1 + wh / 100; }
      var sg = OV('strength'); if (sg && opt.packet && target.curHp > 0) add += Math.min(target.curHp * sg / 100, target.boss ? v * 5 : Infinity);
      if (OV('death') && t >= ol.reap0 && t < ol.reapU) m *= 1.2;
      var st = OV('star'); if (st && t < ol.starU) m *= 1 + st / 100;
      if (OV('devil') && opt.packet && target.hp > 0 && target.curHp > target.hp * 0.8 && !target._mioDevX) { target._mioDevX = 1; if (!(opt.packet && opt.packet.crit)) m *= 1.5; }
      return v * m + add;
    });
    X.on('tick', function () {
      var p = P(); if (!p || p.dead || !on(p)) return; var t = tk();
      var pr = OV('priestess');
      if (pr) { if (t >= ol.prN && p.mmp > 0 && p.mp < p.mmp * 0.3 && X.inCombat()) { ol.prN = t + pr * 10; ol.prU = t + 50; ol.prMp = p.mp; } if (t < ol.prU) p.mp = Math.max(p.mp, ol.prMp); }
      var em = OV('empress');
      if (em && t % 50 === 0) {
        var base = originVal(K.empress, 6).hp, n = X.party() - 1, extra = Math.floor(base * n * em / 100);
        if (extra > 0) { p.hp = Math.min(p.mhp, p.hp + extra); (p.allies || []).forEach(function (a) { if (a && !a._downed && a.curHp > 0) a.curHp = Math.min(a.mhp, a.curHp + extra); }); }
        (p.summonsV2 || []).forEach(function (s0) { if (s0 && s0.hp > 0 && s0.mhp) s0.hp = Math.min(s0.mhp, s0.hp + base + extra); });
      }
      if (ol.lov.length) ol.lov = ol.lov.filter(function (x) { if (t < x.at) return true; var a = x.a; if (a && (p.allies || []).indexOf(a) >= 0 && !(a.curHp > 0)) { a._downed = false; a._reviveCd = 0; a.curHp = Math.max(1, Math.floor(a.mhp * x.pct / 100)); } return false; });
      var jg = OV('judgement');
      if (jg && t % 5 === 0) {
        var b = (mapState.mobs || []).filter(function (x) { return x && x.boss && !x._dead && x.curHp > 0 && x.hp > 0 && x.curHp < x.hp * 0.3; })[0];
        if (b) { var ex = 5 * (1 / (1 - jg / 100) - 1); try { var cd = p.cds || {}; ['atkSk', 'healSk', 'purifySk', 'convertSk'].forEach(function (k) { if (cd[k] > 0) cd[k] = Math.max(0, cd[k] - ex); }); } catch (e) {} }
      }
    });
    X.on('kill', function () {
      var p = P(); if (!p) return; var t = tk();
      var dt = OV('death'); if (dt && t < ol.reapU) ol.reapU = Math.min(ol.reapS + 150, ol.reapU + dt * 10);
      var su = OV('sun'); if (su && !isNight()) p.hp = Math.min(p.mhp, p.hp + Math.floor(p.mhp * su / 100));
    });
    X.on('evade', function () { var p = P(); if (p && OV('moon') && isNight()) p._darkEvadeCrit = true; });
    X.on('potion', function (d, est, hp0) { var p = P(), tp = OV('temperance'); if (!p || !tp) return; var over = est - Math.max(0, (p.mhp || 0) - hp0); if (over > 0) X.shield.add(over, Math.floor(p.mhp * tp / 100)); });
  }
  if (typeof W.recomputeStats === 'function') {
    var oRe3 = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oRe3.apply(this, arguments);
      try {
        var p = P(); if (p && p.d && on(p) && AUR()) {
          var hm = OV('hermit'); if (hm && X && X.party() <= 4) p.d.er = (Number(p.d.er) || 0) + hm;
          var cc = cur(), dd = DB.items[idOf(cc.eq)]; if (dd) dd.abnormalResist = (Number(dd.abnormalResist) || 0) + 20;
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('recomputeStats = window.recomputeStats'); } catch (e) {}
  }
  var regRecover = function () { var R = W.__afkDimRift; if (!R || !R.RECOVER || regRecover.done) return; regRecover.done = true; R.RECOVER.push(['密奧之卡・起源光環', function (p) { return p === P() && AUR() ? 5 : 0; }]); };
  regRecover(); W.addEventListener('load', regRecover);
  var api = W.__afkMio = { SHARD: SHARD, RATE: RATE, COST: COST, CARDS: CARDS, K: K, SET: SET, AURA: AURA, STD: STD, STD_N: STD_N, STAGE: STAGE, ROMAN: ROMAN, idOf: idOf, idxOf: idxOf,
    store: store, compute: compute, UP_COST: UP_COST, DIM: DIM, dimDesc: dimDesc, DIM_CARD: DIM_CARD, DIM_RATE: DIM_RATE, maxStage: maxStage, needOf: needOf, missOf: missOf, summary: summary, rawVal: rawVal, descOf: descOf, auraTxt: auraTxt, openCard: openCard, upgrade: upgrade, equipCard: equipCard, open: open, close: close,
    NPC_ID: NPC_ID, npcPanel: npcPanel, OLIB: OLIB, OLIB_COST: OLIB_COST, olibState: olibState, olibUp: olibUp, st6lib: st6lib, LIB_COST: LIB_COST, LIBV: LIBV, AURA_LIB: AURA_LIB, libOf: libOf, libState: libState, liberate: liberate, libNeed: libNeed,
    roll: function () { return Math.random(); }, count: count, wheel: wheel, refresh: refresh, ORIGIN: ORIGIN, originVal: originVal };
})();

}catch(e){try{console.error("[pack] afk-mio.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-sigil.js */
/* ============================================================================
 * afk-sigil.js — 聖紋 第二版（玩家 2026-11-02 13:10 定案；設計稿 docs/mio-sigil-design.md 第四版；外掛開關 sigil；經典模式沒有）
 *
 *   借鑑《死神》聖文字「一個字母一種力量」的概念：26 個字母，各配一個首字母相同的單字和一種特效。
 *   一、欄位：裝備視窗第二頁「項鍊」的位置（聖紋欄位），只能裝一個；不能強化、沒有升階；不需要轉生。強度照曲線 40～70。
 *   二、取得：副本裡的怪物、靈魂石訓練所叫出來的王、靈魂石名單上的 27 隻王（在哪裡出現都算）；
 *       每個字母各自的機率在 0.0005%～0.001% 之間（越強越難掉，不另外標分級），乘隊伍人數（照一般掉寶規則）。
 *   三、圖示：玩家提供的 26 張花體字圖（assets/icons/items/afk_sigil_<字母>.png）。
 *   11-02 13:56：E 改成 Echo；15:20 定為「施放範圍攻擊技能時 10% 機率免 3 秒冷卻」；T 回到「面板魔法傷害」；M 寫成「吸收自身最大 MP 的 3%」。
 *   觸發時角色頭上閃一下字母圖，戰鬥日誌同一個聖紋每 5 秒最多一行（共用 afk-procfx.js）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'sigil', name: '聖紋（項鍊位置）', group: '遊戲內容', seal: true,
    desc: '副本怪物與靈魂石王掉聖紋（26 個字母各一種特效），裝在裝備視窗第二頁項鍊的位置，只能裝一個' });
  if (T && !T.enabled('sigil')) return;
  if (typeof DB === 'undefined' || !DB.items) return;
  var X = W.__afkProc;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var on = function (p) { return !!(p && !p.classicMode); };
  var tk = function () { return (typeof state !== 'undefined' && state) ? (Number(state.ticks) || 0) : 0; };
  var rnd = function () { return api.roll(); };

  // [字母, 單字, 中文, 說明, 道具數值, 掉率（每次擊殺）]
  var LIST = [
    ['A', 'Arrow', '箭雨', '遠距離一般攻擊 12% 機率多射一箭（這一擊傷害 ×2）', {}, 0.00001],
    ['B', 'Blood', '血契', '造成傷害的 2% 回復 HP', {}, 0.0000075],
    ['C', 'Chain', '連鎖', '攻擊魔法 15% 機率彈到另一隻怪物，造成這一擊 50% 的傷害', {}, 0.0000075],
    ['D', 'Dread', '震懾', '攻擊 5% 機率讓一般怪物暈眩 1 秒', {}, 0.00001],
    ['E', 'Echo', '回響', '施放範圍攻擊技能時 10% 機率免 3 秒冷卻', {}, 0.0000075],
    ['F', 'Frost', '霜凍', '攻擊 10% 機率讓目標緩速 3 秒（攻擊間隔 +1 秒）', {}, 0.00001],
    ['G', 'Guard', '守護', '每 20 秒得到最大 HP 5% 的護盾（不疊加）', {}, 0.0000075],
    ['H', 'Hunt', '狩獵', '打倒怪物後 5 秒內，造成的傷害 +10%', {}, 0.00001],
    ['I', 'Iron', '鋼鐵', '受到的物理傷害 −6%', {}, 0.00001],
    ['J', 'Judgment', '裁決', '對頭目的傷害 +8%', {}, 0.0000075],
    ['K', 'Knight', '騎士', '傭兵受到的傷害 −10%；你的傷害減免 +3', { dr: 3 }, 0.0000075],
    ['L', 'Life', '生命', 'HP 自然回復量 ×1.5', {}, 0.00001],
    ['M', 'Mana', '魔力', '造成傷害時 5% 機率吸收自身最大 MP 的 3%（回復 MP）', {}, 0.00001],
    ['N', 'Night', '夜幕', '迴避成功時回復最大 HP 2%', {}, 0.00001],
    ['O', 'Oath', '誓約', '每場戰鬥第一次 HP 低於 20% 時，回復最大 HP 30%', {}, 0.000005],
    ['P', 'Pierce', '穿透', '攻擊無視目標 15% 的傷害減免', {}, 0.000005],
    ['Q', 'Quake', '震地', '一般攻擊 8% 機率對其他所有怪物造成這一擊 30% 的傷害', {}, 0.0000075],
    ['R', 'Rage', '狂怒', 'HP 每少 10%，造成的傷害 +2%（最多 +18%）', {}, 0.0000075],
    ['S', 'Swift', '疾風', '移動速度 +15%、迴避 +4', { moveSpeedPct: 15, er: 4 }, 0.00001],
    ['T', 'Thunder', '雷擊', '攻擊 8% 機率追加一道雷，造成等於面板魔法傷害的傷害', {}, 0.0000075],
    ['U', 'Undying', '不屈', '受到致命傷時保留 1 HP（每 5 分鐘一次）', {}, 0.000005],
    ['V', 'Venom', '劇毒', '攻擊 15% 機率讓目標中毒 5 秒，每秒受到這一擊 20% 的傷害', {}, 0.00001],
    ['W', 'Ward', '結界', '受到的魔法傷害 −8%', {}, 0.00001],
    ['X', 'Execute', '處決', '對 HP 低於 25% 的敵人傷害 +15%', {}, 0.000005],
    ['Y', 'Yield', '豐收', '打倒怪物時金幣 +10%、經驗 +5%', {}, 0.00001],
    ['Z', 'Zeal', '熱忱', '戰鬥中每 10 秒造成的傷害 +2%（最多 +12%），離開戰鬥歸零', {}, 0.0000075]
  ];
  var idOf = function (L) { return 'afk_sigil_' + L; };
  var BY = {};
  LIST.forEach(function (s) {
    var id = idOf(s[0]), d = DB.items[id] || (DB.items[id] = {});
    BY[id] = s;
    ['mr', 'resFire', 'resWater', 'resWind', 'resEarth', 'resNone', 'extraHit', 'mdmg', 'mhp', 'extraDmg', 'dr', 'abnormalResist', 'potionBonus', 'mmp', 'meleeDmg', 'rangedDmg', 'er', 'atkSpdPct', 'str', 'dex', 'con', 'int', 'wis', 'magicHit', 'weightCap', 'moveSpeedPct', 'rangedHit'].forEach(function (k) { delete d[k]; });   // 第一版的數值拿掉
    Object.assign(d, { n: '聖紋「' + s[0] + '」' + s[1] + '・' + s[2], type: 'acc', slot: 'sigil', req: 'all', safe: 0, p: 3000, gachaWeight: 0, noEnhance: true, c: 'text-sky-300',
      img: 'assets/icons/items/' + id + '.png', afkSigil: s[0],
      d: '刻著一個字母的聖紋。裝在聖紋欄位（裝備視窗第二頁、項鍊的位置），只能裝一個，不能強化。效果：' + s[3] + '。' }, s[4]);
    try { if (typeof ITEM_WEIGHTS !== 'undefined' && ITEM_WEIGHTS[d.n] == null) ITEM_WEIGHTS[d.n] = 0; } catch (e) {}
  });
  try { if (typeof WEIGHT_COUNT_SLOTS !== 'undefined' && WEIGHT_COUNT_SLOTS.indexOf('sigil') < 0) WEIGHT_COUNT_SLOTS.push('sigil'); } catch (e) {}
  W.__afkSigilSlotOn = function (p) { return on(p) && (!T || T.enabled('sigil')); };

  var cur = function () { var p = P(), e = p && on(p) && p.eq && p.eq.sigil, s = e && BY[e.id]; return s ? s[0] : null; };
  var fire = function (L, detail) {
    if (!X) return; var s = BY[idOf(L)]; if (!s) return;
    X.pop('sig' + L, (DB.items[idOf(L)] || {}).img, '「' + L + '」' + s[2], '#7dd3fc', detail || {owner:P(),verb:'聖紋觸發'});
    X.note('sig' + L, '<span style="color:#7dd3fc">✠【' + s[0] + ' ' + s[2] + '】</span>' + esc(s[3]));
  };

  // ── 回響：施放範圍攻擊魔法時 10% 機率這一次不進 3 秒冷卻（玩家 2026-11-02 15:20；冷卻本身在 afk-balance1101）──
  (function () {
    var o = W.__afkAoeCdFree;
    W.__afkAoeCdFree = function (sk, x) {
      try { if (o && o(sk, x)) return true; } catch (e) {}
      try { if (x && x === P() && cur() === 'E' && rnd() < 0.10) { fire('E'); return true; } } catch (e) {}
      return false;
    };
  })();
  // ── 受到傷害的百分比：鋼鐵、結界、騎士 ──
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob, kind) {
    var p = P(), L = cur(); if (!p || !L) return 1;
    if (ent === p) { if (L === 'I' && kind === 'phys') return 0.94; if (L === 'W' && kind === 'magic') return 0.92; return 1; }
    if (L === 'K' && (p.allies || []).indexOf(ent) >= 0) return 0.9;
    return 1;
  });
  // ── 生命：HP 自然回復 ×1.5 ──
  if (typeof W._regenHP === 'function') {
    var oReg = W._regenHP;
    W._regenHP = function () { var p = P(), h0 = p ? p.hp : 0; var r = oReg.apply(this, arguments); try { if (p && cur() === 'L' && p.hp > h0) p.hp = Math.min(p.mhp, p.hp + Math.floor((p.hp - h0) * 0.5)); } catch (e) {} return r; };
    try { (0, eval)('_regenHP = window._regenHP'); } catch (e) {}
  }
  // ── 豐收：金幣、經驗 ──
  if (typeof W.dollFieldVal === 'function') {
    var oDoll = W.dollFieldVal;
    W.dollFieldVal = function (f) { var v = oDoll.apply(this, arguments); try { if (f === 'goldBonus' && cur() === 'Y') v = (Number(v) || 0) + 10; } catch (e) {} return v; };
    try { (0, eval)('dollFieldVal = window.dollFieldVal'); } catch (e) {}
  }
  if (typeof W.__afkTtmiExpMult === 'function') {
    var oExp = W.__afkTtmiExpMult;
    W.__afkTtmiExpMult = function (p) { var v = oExp.apply(this, arguments); try { if (p && p === P() && cur() === 'Y') v *= 1.05; } catch (e) {} return v; };
  }

  if (X) {
    var hunt = { until: 0 }, guard = { next: 0 }, oath = { used: false }, und = { at: -1e9 }, zeal = { start: -1 }, dots = [];
    var others = function (t) { return (mapState.mobs || []).filter(function (m) { return m && m !== t && !m._dead && m.curHp > 0; }); };
    X.on('dealt', function (actor, target, v, opt) {
      var p = P(), L = cur(); if (!p || actor !== p || !L) return v;
      var m = 1, pk = opt.packet;
      if (L === 'A' && pk && pk.ranged && rnd() < 0.12) { m *= 2; fire('A'); }
      if (L === 'H' && tk() < hunt.until) m *= 1.10;
      if (L === 'J' && target.boss) m *= 1.08;
      if (L === 'R') m *= 1 + Math.min(0.18, Math.floor((1 - (p.hp || 0) / (p.mhp || 1)) * 10) * 0.02);
      if (L === 'X' && target.hp > 0 && target.curHp < target.hp * 0.25) m *= 1.15;
      if (L === 'Z' && zeal.start >= 0) m *= 1 + Math.min(0.12, Math.floor((tk() - zeal.start) / 100) * 0.02);
      v = v * m;
      if (L === 'P' && target.dr > 0) v += Math.floor(target.dr * 0.15);
      if (L === 'B') { var heal = Math.floor(Math.min(v, Math.max(0, target.curHp)) * 0.02); if (heal > 0) p.hp = Math.min(p.mhp, p.hp + heal); }
      if (L === 'M' && rnd() < 0.05) { p.mp = Math.min(p.mmp, (p.mp || 0) + Math.floor((p.mmp || 0) * 0.03)); fire('M',{owner:p,kind:'mana',targets:[p],verb:'回魔'}); }
      if (L === 'D' && !target.boss && target.st && rnd() < 0.05) { target.st.stun = Math.max(target.st.stun || 0, 10); fire('D',{owner:p,kind:'strike',targets:[target],verb:'暈眩'}); }
      if (L === 'F' && target.st && rnd() < 0.10) { target.st.slow = Math.max(target.st.slow || 0, 30); fire('F',{owner:p,kind:'strike',targets:[target],verb:'緩速'}); }
      var base = v;
      if (L === 'C' && opt.kind === 'magic' && rnd() < 0.15) { var o = others(target); if (o.length) { X.hitMob(o[Math.floor(rnd() * o.length) % o.length], base * 0.5); fire('C'); } }
      if (L === 'Q' && pk && rnd() < 0.08) { var os = others(target); if (os.length) { os.forEach(function (x) { X.hitMob(x, base * 0.3); }); fire('Q'); } }
      if (L === 'T' && rnd() < 0.08) { var md = Math.floor(Number(p.d && p.d.magicDmg) || 0); if (md > 0) { v += md; fire('T'); } }
      if (L === 'V' && rnd() < 0.15) { dots.push({ m: target, left: 5, per: base * 0.2, next: tk() + 10 }); fire('V'); }
      return v;
    });
    X.on('kill', function () { if (cur() === 'H') hunt.until = tk() + 50; });
    X.on('evade', function () { var p = P(); if (p && cur() === 'N') { p.hp = Math.min(p.mhp, p.hp + Math.floor(p.mhp * 0.02)); fire('N'); } });
    X.on('death', function () {
      var p = P(); if (!p || cur() !== 'U' || tk() - und.at < 3000) return false;
      und.at = tk(); p.hp = 1; fire('U'); return true;
    });
    X.on('tick', function () {
      var p = P(), L = cur(), t = tk(), fight = X.inCombat();
      if (!fight) { oath.used = false; zeal.start = -1; }
      else if (zeal.start < 0) zeal.start = t;
      if (!p || !L || p.dead) { dots.length = 0; return; }
      if (L === 'G' && t >= guard.next) { guard.next = t + 200; if (fight) { X.shield.add(p.mhp * 0.05, Math.floor(p.mhp * 0.05)); fire('G',{owner:p,kind:'guard',targets:[p],verb:'護盾'}); } }
      if (L === 'O' && fight && !oath.used && p.hp > 0 && p.hp < p.mhp * 0.2) { oath.used = true; p.hp = Math.min(p.mhp, p.hp + Math.floor(p.mhp * 0.3)); fire('O'); }
      for (var i = dots.length - 1; i >= 0; i--) {
        var d = dots[i]; if (!d.m || d.m._dead || !(d.m.curHp > 0) || d.left <= 0) { dots.splice(i, 1); continue; }
        if (t >= d.next) { d.next = t + 10; d.left--; X.hitMob(d.m, d.per); }
      }
    });
  }

  // ── 掉落：副本怪物、靈魂石訓練所的王、靈魂石名單上的王；乘隊伍人數 ──
  var soulNames = null;
  var isSoulBoss = function (m) {
    if (m._afkSoul) return true;
    if (!soulNames) { soulNames = {}; try { (W.__afkSoulStone ? W.__afkSoulStone.bosses() : []).forEach(function (id) { var d = DB.mobs[id]; if (d && d.n) soulNames[d.n] = 1; }); } catch (e) {} }
    return !!(m.boss && soulNames[m.n]);
  };
  var inDungeon = function () { try { return !!(W.AFK_CARD_COMBAT && W.AFK_CARD_COMBAT.inDungeon && W.AFK_CARD_COMBAT.inDungeon()); } catch (e) { return false; } };
  var TOTAL = LIST.reduce(function (s, x) { return s + x[5]; }, 0);
  if (X) X.on('kill', function (m) {
    var p = P(); if (!on(p) || m._afkSigilRoll || m._train || m.siegeEnemy || m.pledgeEnemy) return;
    m._afkSigilRoll = true;
    if (!(inDungeon() || isSoulBoss(m))) return;
    var mult = 1; try { mult = typeof partyRewardMult === 'function' ? partyRewardMult() : 1; } catch (e) {}
    if (rnd() >= TOTAL * mult) return;
    var r = rnd() * TOTAL, s = LIST[0];
    for (var i = 0; i < LIST.length; i++) { r -= LIST[i][5]; if (r < 0) { s = LIST[i]; break; } }
    gainItem(idOf(s[0]), 1, true, true);
    sys('<span class="font-bold" style="color:#7dd3fc">✠ ' + esc(m.n) + ' 身上浮出一枚聖紋——「' + s[0] + '」' + s[1] + '・' + s[2] + '（' + esc(s[3]) + '）。</span>');
  });

  // ── 裝上、拆下收費（玩家 2026-11-03 04:25）：裝上 龍鑽 50,000＋金幣、拆下 10,000＋金幣 ──
  var fee = function (kind) { var DC = W.__afkDiaCost; return DC ? DC.COST[kind === 'on' ? 'sigilOn' : 'sigilOff'] : 0; };
  var feeMiss = function (kind) { var DC = W.__afkDiaCost, d = fee(kind); var m = DC && d ? DC.check(d) : null; return m ? (kind === 'on' ? '裝上聖紋' : '拆下聖紋') + '要' + DC.txt(d) + '：' + m + '。' : null; };
  if (typeof W.equipItem === 'function') {
    var oEqS = W.equipItem;
    W.equipItem = function (item) {
      var p = P(), d = item && DB.items[item.id];
      if (!p || !on(p) || !d || d.slot !== 'sigil' || !p.eq) return oEqS.apply(this, arguments);
      if (p.eq.sigil && p.eq.sigil.uid === item.uid) return oEqS.apply(this, arguments);
      var m = feeMiss('on'); if (m) { sys('<span class="text-amber-300">' + m + '</span>'); return; }
      var before = p.eq.sigil, r = oEqS.apply(this, arguments);
      if (p.eq.sigil && p.eq.sigil !== before) W.__afkDiaCost.pay(fee('on'));
      return r;
    };
    try { (0, eval)('equipItem = window.equipItem'); } catch (e) {}
  }
  if (typeof W.unequipItem === 'function') {
    var oUnS = W.unequipItem;
    W.unequipItem = function (slot) {
      var p = P();
      if (slot !== 'sigil' || !p || !on(p) || !p.eq || !p.eq.sigil) return oUnS.apply(this, arguments);
      var m = feeMiss('off'); if (m) { sys('<span class="text-amber-300">' + m + '</span>'); return; }
      var r = oUnS.apply(this, arguments);
      if (!p.eq.sigil) W.__afkDiaCost.pay(fee('off'));
      return r;
    };
    try { (0, eval)('unequipItem = window.unequipItem'); } catch (e) {}
  }

  var api = W.__afkSigil = { LIST: LIST, TOTAL: TOTAL, idOf: idOf, cur: cur, inDungeon: inDungeon, isSoulBoss: isSoulBoss, roll: function () { return Math.random(); } };
})();

}catch(e){try{console.error("[pack] afk-sigil.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-scarab.js */
/* ============================================================================
 * afk-scarab.js — 成長型遺物「日輪聖甲蟲」（玩家 2026-11-02 13:56 定案；設計稿 docs/scarab-relic-design.md 第二版；外掛開關 scarab；經典模式沒有）
 *
 *   一、取得：說話之島「新手指導員 莉娜」每個角色免費給一個；不能交易、賣、強化。
 *   二、欄位：裝備視窗第二頁的聖物格（有聖甲蟲就開；其他聖物還是要轉生）。只有裝著時才會成長、才有效果。
 *   三、等級 1～100，三個型態（等級到了在莉娜那裡免費進化；沒進化時等級停在 49／74，經驗先存著）：
 *       第一型態「沉睡的聖甲蟲」Lv1～49（銅）→ 第二型態「展翅的聖甲蟲」Lv50～74（銀）→ 第三型態「日輪聖甲蟲」Lv75～100（金）
 *       → Lv100 在莉娜那裡換成「太陽神凱布利」（11-16 Ping：原本是裝著進次元裂縫自動變，改成要回說話之島換；原本 39／69 改成 49／74）
 *   四、效果（照等級累計）：
 *       力量、敏捷、體質、智力、精神、魅力：每 10 級各 +1；火水風地抗性：每級 +0.3；最大 HP：每級 +5
 *       第二型態起：寵物與召喚物的傷害、命中＋（等級 − 49）× 0.24；寵物的傷害減免＋（等級 − 49）× 0.12
 *       第三型態起：異常狀態抵抗＋（等級 − 74）× 0.6%（11-16 跟著新分段重算，Lv100 的上限跟原本差不多）
 *   五、成長經驗：打倒怪物＝怪物等級（頭目 ×20；時空裂痕、攻城、木人場不算）；里程碑一次性（舊角色有紀錄的會補算）；
 *       升級需要 1,900 × 等級^1.2（Lv1→2 要 1,900、Lv99→100 要約 47 萬，滿級共約 2,140 萬）。
 *       校準：滿編隊伍在野外的擊殺速度上限約每小時 5,700 隻，最快大約 72 小時滿級；一般新手大約到 144 小時。
 *   圖示：玩家提供的銅、銀、金三張（assets/icons/items/afk_scarab_1～3.png）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'scarab', name: '成長型遺物：日輪聖甲蟲', group: '遊戲內容', seal: true,
    desc: '莉娜免費給的新手遺物，裝在聖物格，打怪與完成任務成長到 100 級，加基礎屬性、四屬性抗性、HP，進化後再加寵物召喚物與異常抵抗' });
  if (T && !T.enabled('scarab')) return;
  if (typeof DB === 'undefined' || !DB.items) return;
  var X = W.__afkProc;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var on = function (p) { return !!(p && !p.classicMode); };
  var tk = function () { return (typeof state !== 'undefined' && state) ? (Number(state.ticks) || 0) : 0; };

  var ID = 'afk_scarab', NPC_ID = 'npc_afk_novice';
  var FORM = [null, { n: '沉睡的聖甲蟲', max: 49, c: '#d97706' }, { n: '展翅的聖甲蟲', max: 74, c: '#cbd5e1' }, { n: '日輪聖甲蟲', max: 100, c: '#fbbf24' }];
  var K = 1900, POW = 1.2, BOSS_X = 20;
  var MS = { novice: 12500, trial: 25000, story: 7500, mastery: 15000, rank: 20000, region: 15000, event: 3750, eventDay: 5 };
  var need = function (lv) { return Math.round(K * Math.pow(lv, POW)); };
  /* 太陽神等級上限（Ping 12-04 15:25、15:42、16:00、20:32）
   *   換成太陽神凱布利之後，等級上限從 100 往上開到 30,000（基礎數值照 Lv100 算，不再往上加）。
   *   繼承繁星 1 階「太陽神拉」施放法術：
   *     火：原本 5%，Lv100 之後每 100 級 +0.5%；
   *     每 500 級多一種屬性（Lv500 水、Lv1000 風、Lv1500 地），新屬性從 3% 起，之後一樣每 100 級 +0.5%；
   *     每種屬性分開判定，單一屬性最多 30%；法師打出的屬性也會疊進元素輪盤。
   *     每 1,000 級法術傷害 +1%，最多 +30%。
   *   成長經驗：打怪照舊；世界王（一般或單人）、副本王、多人討伐每天各第一場給這一級所需經驗的 5%（一天最多 15%）。 */
  var SUN_MAX = 30000, SUN_PCT = 0.05, SUN_SRC = { wb: '世界王', mb: '副本王', raid: '多人討伐' };
  var SUN_ELE = [['fire', 100, 5], ['water', 500, 3], ['wind', 1000, 3], ['earth', 1500, 3]], ELE_ZH = { fire: '火', water: '水', wind: '風', earth: '地' };
  var isSun = function (p, s) { return !!(s && s.form >= 3 && s.lv >= 100 && (s.kh || (p && p.afkDimRift && p.afkDimRift.khepriEver))); };
  var capOf = function (p, s) { return s.form < 3 ? FORM[s.form].max : (isSun(p, s) ? SUN_MAX : 100); };
  var sunOf = function (lv) {
    lv = Math.max(100, Math.min(SUN_MAX, Number(lv) || 100));
    var ch = {};
    SUN_ELE.forEach(function (e) { if (lv >= e[1]) ch[e[0]] = Math.min(30, e[2] + Math.floor((lv - e[1]) / 100) * 0.5); });
    return { lv: lv, ch: ch, dmg: Math.min(30, Math.floor(lv / 1000)) };
  };
  var sunText = function (lv) {
    var o = sunOf(lv);
    return '太陽神拉施放法術：' + SUN_ELE.filter(function (e) { return o.ch[e[0]] != null; }).map(function (e) { return ELE_ZH[e[0]] + ' ' + o.ch[e[0]] + '%'; }).join('、') + (o.dmg ? '；法術傷害 +' + o.dmg + '%' : '');
  };
  var STATS = ['str', 'dex', 'con', 'int', 'wis', 'cha'], RES4 = ['resFire', 'resWater', 'resWind', 'resEarth'];
  var fx = function (s) {
    var lv = Math.min(100, s.lv), o = { stat: Math.floor(lv / 10), res: Math.round(lv * 0.3 * 10) / 10, mhp: lv * 5, pet: 0, petDr: 0, abn: 0 };
    if (s.form >= 2) { o.pet = Math.round(Math.max(0, lv - 49) * 0.24 * 10) / 10; o.petDr = Math.floor(Math.max(0, lv - 49) * 0.12); }
    if (s.form >= 3) o.abn = Math.round(Math.max(0, lv - 74) * 0.6 * 10) / 10;
    return o;
  };
  // 太陽神凱布利（decisions-1107）：數值 ×1.2；之魂憶起＋凱布利一起取回力量 5%
  //   11-16（Ping）：不再自動變，滿等的日輪聖甲蟲要回說話之島莉娜那裡換（s.kh）；以前已經變過的（khepriEver）保留
  var khepri = function (p, s) { try { return !!(p && s && s.lv >= 100 && s.form >= 3 && equipped(p) && (s.kh || (p.afkDimRift && p.afkDimRift.khepriEver))); } catch (e) { return false; } };
  var fxK = function (p, s) { var o = fx(s); if (!khepri(p, s)) return o; ['stat', 'res', 'mhp', 'pet', 'petDr', 'abn'].forEach(function (k) { o[k] = Math.round(o[k] * 1.2 * 10) / 10; }); o.stat = Math.floor(o.stat); o.mhp = Math.round(o.mhp); o.petDr = Math.floor(o.petDr); return o; };
  var fxText = function (o) {
    var t = ['力量、敏捷、體質、智力、精神、魅力各 +' + o.stat, '火水風地抗性各 +' + o.res, '最大 HP +' + o.mhp];
    if (o.pet) t.push('寵物與召喚物的傷害、命中各 +' + o.pet); if (o.petDr) t.push('寵物傷害減免 +' + o.petDr);
    if (o.abn) t.push('異常狀態抵抗 +' + o.abn + '%');
    return t.join('、');
  };

  // ── 道具 ──
  if (!DB.items[ID]) DB.items[ID] = { n: '日輪聖甲蟲', type: 'acc', slot: 'holy', req: 'all', safe: 0, p: 0, gachaWeight: 0, noEnhance: true, noTrade: true, noSell: true, noJunk: true, afkScarab: true,
    c: 'text-amber-300', img: 'assets/icons/items/afk_scarab_1.png', d: '說話之島莉娜給的成長型遺物。裝在聖物格（裝備視窗第二頁左下），打倒怪物、完成任務會成長到 100 級；Lv49、Lv74 時在莉娜那裡免費進化，Lv100 在莉娜那裡換成太陽神凱布利。' };
  try { if (typeof ITEM_WEIGHTS !== 'undefined' && ITEM_WEIGHTS[DB.items[ID].n] == null) ITEM_WEIGHTS[DB.items[ID].n] = 0; } catch (e) {}
  try { if (typeof WEIGHT_COUNT_SLOTS !== 'undefined' && WEIGHT_COUNT_SLOTS.indexOf('holy') < 0) WEIGHT_COUNT_SLOTS.push('holy'); } catch (e) {}

  var store = function (p) { if (!p.afkScarab || typeof p.afkScarab !== 'object') p.afkScarab = { got: false, lv: 1, exp: 0, form: 1, ms: 0, weSeen: -1, weDay: '', weToday: 0 }; return p.afkScarab; };
  var owns = function (p) { if (!p) return false; if (p.eq && p.eq.holy && p.eq.holy.id === ID) return true; return (p.inv || []).some(function (i) { return i && i.id === ID; }); };
  var equipped = function (p) { return !!(p && on(p) && p.eq && p.eq.holy && p.eq.holy.id === ID); };
  // 11-16 afk-tamper（Ping）：被標記的聖甲蟲照樣成長、照樣變凱布利／拉（看得到），但公式裡全部沒有效果
  var active = function (p) { return equipped(p) && !(W.__afkTpBad && W.__afkTpBad(p, 'scarab')); };
  W.__afkScarabOwns = function (p) { return on(p) && owns(p); };   // 聖物格的判斷在 afk-expedition（__afkHolySlotOn）

  // 道具數值照「目前角色」的聖甲蟲填（重算前）
  var sync = function () {
    var p = P(), d = DB.items[ID]; if (!d) return;
    STATS.concat(RES4, ['mhp', 'petDmgAll', 'petHitAll', 'summonDmg', 'summonHit', 'abnormalResist']).forEach(function (k) { delete d[k]; });
    if (!p || !on(p)) return;
    if (W.__afkTpBad && W.__afkTpBad(p, 'scarab')) return;
    var s = store(p), o = fxK(p, s), kp = khepri(p, s);
    try { if (p.afkDimRift || kp) { (p.afkDimRift = p.afkDimRift || {}).khepri = kp; if (kp) p.afkDimRift.khepriEver = 1; } } catch (e) {}
    STATS.forEach(function (k) { if (o.stat) d[k] = o.stat; });
    RES4.forEach(function (k) { if (o.res) d[k] = Math.floor(o.res); });
    if (o.mhp) d.mhp = o.mhp;
    if (o.pet) { d.petDmgAll = Math.floor(o.pet); d.petHitAll = Math.floor(o.pet); d.summonDmg = Math.floor(o.pet); d.summonHit = Math.floor(o.pet); }
    if (o.abn) d.abnormalResist = o.abn;
    d.img = 'assets/icons/items/afk_scarab_' + s.form + '.png';
    d.n = (kp ? '太陽神凱布利' : FORM[s.form].n) + ' Lv' + s.lv;
    d.d = '成長型遺物。裝在聖物格（裝備視窗第二頁左下）才會成長、才有效果。目前：' + fxText(o) + '。' + (s.form < 3 ? 'Lv' + FORM[s.form].max + ' 時在說話之島莉娜那裡免費進化。' : (!kp && !s.kh ? 'Lv100 時在說話之島莉娜那裡換成太陽神凱布利。' : (isSun(p, s) ? '等級上限 ' + SUN_MAX.toLocaleString() + '。' + sunText(s.lv) + '（要有繼承繁星 1 階）。' : '')));
  };
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () { try { sync(); } catch (e) {} return oRe.apply(this, arguments); };
    try { (0, eval)('recomputeStats = window.recomputeStats'); } catch (e) {}
  }
  if (typeof W.petDerive === 'function') {
    var oPD = W.petDerive;
    W.petDerive = function () { var r = oPD.apply(this, arguments); try { var p = P(); if (r && active(p)) { var o = fxK(p, store(p)); if (o.petDr) r.dr = (r.dr || 0) + o.petDr; } } catch (e) {} return r; };
    // ⚡ 11-12 效能：同一個 tick 裡同一隻寵物（同主人、同等級、同型態）的能力只算一次（實測每 tick 被問 26 次，每次都穿過整串外掛重算）
    //    只在 tick 進行中快取；介面上換裝備、看寵物資料時照舊即時算。回傳複本，呼叫端改了也不影響快取。
    var oPDc = W.petDerive, pdC = new WeakMap(); W.__afkPdStat = { hit: 0, miss: 0 };
    W.petDerive = function (pet) {
      var S = (typeof state !== 'undefined') ? state : null;
      if (!S || !S.inTick || !pet || typeof pet !== 'object') return oPDc.apply(this, arguments);
      var who = (typeof player !== 'undefined') ? player : null, c = pdC.get(pet);
      if (c && c.t === S.ticks && c.who === who && c.lv === pet.lv && c.form === pet.form && c.eq === (pet.eq && pet.eq.arm)) { W.__afkPdStat.hit++; return Object.assign({}, c.r); }
      W.__afkPdStat.miss++;
      var r = oPDc.apply(this, arguments);
      if (r && typeof r === 'object') pdC.set(pet, { t: S.ticks, who: who, lv: pet.lv, form: pet.form, eq: pet.eq && pet.eq.arm, r: Object.assign({}, r) });
      return r;
    };
    try { (0, eval)('petDerive = window.petDerive'); } catch (e) {}
  }

  // ── 成長 ──
  // 繼承繁星 1 階「太陽神拉」：莉娜介面、彈出提示也換成拉的圖（afk-bloodline）
  var icon = function (p, form) { try { var B = W.LineageBloodline; if (B && B.ra && B.ra(p)) return 'assets/icons/items/afk_scarab_ra.png'; } catch (e) {} return 'assets/icons/items/afk_scarab_' + form + '.png'; };
  var fire = function (text) { var p = P(); if (X && p) X.pop('scarab', icon(p, store(p).form), text, FORM[store(p).form].c); };
  var levelUp = function (p) {
    var s = store(p), up = 0;
    var cap = capOf(p, s);
    while (s.lv < cap && s.exp >= need(s.lv)) { s.exp -= need(s.lv); s.lv++; up++; }
    if (up) {
      fire('Lv ' + s.lv);
      sys('<span style="color:' + FORM[s.form].c + ';font-weight:bold">🪲 ' + (isSun(p, s) ? '太陽神' : FORM[s.form].n) + '升到 Lv' + s.lv + '。</span>' + (s.lv >= FORM[s.form].max && s.form < 3 ? '<span class="text-amber-300">（可以到說話之島莉娜那裡進化了）</span>' : ''));
      try { recomputeStats(); } catch (e) {}
    }
    return up;
  };
  var addExp = function (p, n) { if (!p || !(n > 0)) return; var s = store(p); s.exp += Math.floor(n); levelUp(p); };
  var twDay = function () { return new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10); };
  // 世界王、副本王、多人討伐打完一場時呼叫（afk-worldboss／afk-mapboss／afk-wbraid）；每種每天第一場算
  W.__afkSunExp = function (src) {
    var p = P(); if (!p || !on(p) || !SUN_SRC[src] || !equipped(p)) return 0;
    if (W.__afkTpBad && W.__afkTpBad(p, 'scarab')) return 0;
    var s = store(p); if (!isSun(p, s) || s.lv >= SUN_MAX) return 0;
    var d = twDay(); if (s.sunDay !== d) { s.sunDay = d; s.sunGot = {}; }
    s.sunGot = s.sunGot || {}; if (s.sunGot[src]) return 0;
    s.sunGot[src] = 1;
    var n = Math.floor(need(s.lv) * SUN_PCT);
    sys('<span style="color:#fbbf24;font-weight:bold">☀️ 太陽神從' + SUN_SRC[src] + '的戰鬥得到成長經驗 ' + n.toLocaleString() + '（這一級的 5%）。</span>');
    addExp(p, n);
    try { saveGame(); } catch (e) {}
    return n;
  };
  var today = function () { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  // 里程碑：目前應得的總量（只算有紀錄的）
  var CLS_TRIAL = /^(royal|knight|elf|mage|dark|dragon|illusion|warrior)\d+$/;
  var msTotal = function (p) {
    var n = 0, det = { novice: 0, trial: 0, story: 0, mastery: 0, rank: 0, region: 0 };
    try { if (p.afkNovQ && p.afkNovQ.st === 2) det.novice = 1; } catch (e) {}
    try { Object.keys(p.trialQ || {}).forEach(function (k) { if (p.trialQ[k] === 2) { if (CLS_TRIAL.test(k)) det.trial++; else det.story++; } }); } catch (e) {}
    try { if (p.mastery) det.mastery = 1; } catch (e) {}
    try { var H = W.__afkHunter, pts = Number(p.afkHunter && p.afkHunter.pts) || 0; if (H && H.RANKS) H.RANKS.forEach(function (r, i) { if (i > 0 && pts >= r[1]) det.rank++; }); } catch (e) {}
    try { var st = p.afkRb && p.afkRb.stats; if (st) Object.keys(st).forEach(function (k) { if (st[k] && st[k].kills > 0) det.region++; }); } catch (e) {}
    n = det.novice * MS.novice + det.trial * MS.trial + det.story * MS.story + det.mastery * MS.mastery + det.rank * MS.rank + det.region * MS.region;
    return { n: n, det: det };
  };
  var weKills = function (p) { var st = p.afkWe && p.afkWe.stats, n = 0; if (st) Object.keys(st).forEach(function (k) { n += (st[k] && st[k].kills) || 0; }); return n; };
  var checkMs = function (p) {
    if (!p || !on(p) || !store(p).got) return;
    var s = store(p), m = msTotal(p).n;
    if (m > s.ms) { var d = m - s.ms; s.ms = m; addExp(p, d); sys('<span style="color:#fbbf24">🪲 聖甲蟲從你完成的事蹟得到成長經驗 ' + d.toLocaleString() + '。</span>'); }
    var wk = weKills(p);
    if (s.weSeen < 0) s.weSeen = wk;
    if (wk > s.weSeen) {
      if (s.weDay !== today()) { s.weDay = today(); s.weToday = 0; }
      var c = Math.min(wk - s.weSeen, Math.max(0, MS.eventDay - s.weToday)); s.weSeen = wk;
      if (c > 0) { s.weToday += c; addExp(p, c * MS.event); }
    }
  };
  if (X) {
    X.on('kill', function (m) {
      var p = P(); if (!equipped(p) || !m || m._train || m.siegeEnemy || m.pledgeEnemy || (typeof state !== 'undefined' && state.riftRun)) return;
      addExp(p, (Number(m.lv) || 1) * (m.boss ? BOSS_X : 1));
    });
    var nextMs = 0;
    X.on('tick', function () { var t = tk(); if (t < nextMs) return; nextMs = t + 600; try { checkMs(P()); } catch (e) {} });
  }

  // ── 領取、進化 ──
  var claim = function () {
    var p = P(); if (!on(p)) return false; var s = store(p);
    if (s.got && owns(p)) return false;
    s.got = true; gainItem(ID, 1, true, true);
    sys('<span style="color:#fbbf24;font-weight:bold">🪲 莉娜把一隻沉睡的聖甲蟲放到你手上：「裝在聖物格，牠會跟你一起長大。」</span>');
    checkMs(p); try { recomputeStats(); saveGame(); } catch (e) {}
    return true;
  };
  var canKhepri = function (p, s) { return s.form >= 3 && s.lv >= 100 && !s.kh && !(p.afkDimRift && p.afkDimRift.khepriEver); };
  var evolve = function () {
    var p = P(); if (!on(p)) return false; var s = store(p);
    if (canKhepri(p, s)) {   // 11-16：Lv100 回莉娜換成太陽神凱布利
      s.kh = 1; fire('太陽神凱布利');
      sys('<span style="color:#fbbf24;font-weight:bold">🪲 日輪聖甲蟲燃起金色的光——成為「太陽神凱布利」。</span>' + (equipped(p) ? '' : '<span class="text-amber-300">（要裝在聖物格才有效果）</span>'));
      try { recomputeStats(); saveGame(); } catch (e) {}
      return true;
    }
    if (s.form >= 3 || s.lv < FORM[s.form].max) return false;
    s.form++; levelUp(p);
    fire(FORM[s.form].n);
    sys('<span style="color:' + FORM[s.form].c + ';font-weight:bold">🪲 聖甲蟲展開了翅膀——進化成「' + FORM[s.form].n + '」。</span>');
    try { recomputeStats(); saveGame(); } catch (e) {}
    return true;
  };

  // ── 莉娜的頁面多一塊「日輪聖甲蟲」──
  var section = function (p) {
    var s = store(p), o = fx(s), f = FORM[s.form], nx = s.form < 3 ? fx({ lv: FORM[s.form].max + 1, form: s.form + 1 }) : null, m = msTotal(p).det;
    var sun = isSun(p, s), cap = capOf(p, s);
    var pct = s.lv >= cap ? 100 : Math.min(100, Math.floor(s.exp / need(s.lv) * 100));
    var btn = function (act, label, ok) { return '<button class="btn ' + (ok ? 'bg-amber-800 hover:bg-amber-700' : 'bg-slate-700 opacity-60') + ' py-1.5 px-3 font-bold" data-afk-sc="' + act + '"' + (ok ? '' : ' disabled') + '>' + label + '</button>'; };
    var h = '<div id="afk-scarab-box" style="margin:10px 16px;padding:10px 12px;border:1px solid #8a6a2a;border-radius:8px;background:linear-gradient(135deg,rgba(120,80,20,.25),rgba(30,27,36,.9) 60%)">'
      + '<div style="font-weight:bold;color:#fde68a;margin-bottom:6px">🪲 日輪聖甲蟲（成長型遺物）</div>';
    if (!s.got || !owns(p)) return h + '<div class="text-sm text-slate-300">給新手用的成長型聖物：裝在聖物格（裝備視窗第二頁左下），打怪、完成任務會一起成長到 100 級。</div><div class="mt-2">' + btn('claim', s.got ? '再領一隻（原本的不見了）' : '領取日輪聖甲蟲', true) + '</div></div>';
    h += '<div style="display:flex;gap:10px;align-items:center"><img src="' + icon(P(), s.form) + '" style="width:56px;height:56px;border-radius:10px">'
      + '<div style="flex:1;min-width:0"><div style="font-weight:bold;color:' + f.c + '">' + (sun ? '太陽神凱布利' : f.n) + '　Lv' + s.lv.toLocaleString() + (s.lv >= f.max && s.form < 3 ? '（可以進化）' : '') + '</div>'
      + '<div style="height:8px;border-radius:4px;background:#1f2937;overflow:hidden;margin-top:4px"><div style="height:100%;width:' + pct + '%;background:linear-gradient(90deg,#b45309,#fbbf24)"></div></div>'
      + '<div class="text-xs text-slate-400 mt-1">' + (s.lv >= cap ? (sun ? '已經到達上限' : (s.form >= 3 ? '已經滿級，可以換成太陽神' : '已經滿級')) : '成長經驗 ' + Math.floor(s.exp).toLocaleString() + '／' + need(s.lv).toLocaleString()) + (equipped(p) ? '' : '　<span class="text-rose-300">（沒裝在聖物格，不會成長）</span>') + '</div></div></div>'
      + '<div class="text-sm mt-2">目前：' + esc(fxText(o)) + '</div>'
      + (nx ? '<div class="text-xs text-slate-400 mt-1">進化後（Lv' + (FORM[s.form].max + 1) + '）：' + esc(fxText(nx)) + '</div>' : '')
      + (s.form < 3 ? '<div class="mt-2">' + btn('evolve', '進化成「' + FORM[s.form + 1].n + '」', s.lv >= f.max) + '</div>'
        : (s.kh || (p.afkDimRift && p.afkDimRift.khepriEver) ? '<div class="text-sm mt-2" style="color:#fbbf24">已經成為太陽神凱布利（數值 ×1.2）。等級上限開到 ' + SUN_MAX.toLocaleString() + '；基礎數值照 Lv100 算。</div>'
          + '<div class="text-xs mt-1" style="color:#fde68a">' + esc(sunText(s.lv)) + '（要有繼承繁星 1 階）</div>'
          + '<div class="text-xs text-slate-400 mt-1">每 100 級施放機率 +0.5%；Lv500、1000、1500 各多一種屬性（從 3% 起）；單一屬性最多 30%；每 1,000 級法術傷害 +1%（最多 +30%）。世界王、副本王、多人討伐每天各第一場給這一級經驗的 5%' + (s.sunDay === twDay() && s.sunGot ? '（今天已領：' + (Object.keys(s.sunGot).map(function (k) { return SUN_SRC[k]; }).join('、') || '無') + '）' : '') + '。</div>'
          : '<div class="mt-2">' + btn('evolve', '換成「太陽神凱布利」', s.lv >= 100) + '<span class="text-xs text-slate-400 ml-2">Lv100 才能換；數值 ×1.2</span></div>'))
      + '<div class="text-xs text-slate-300 mt-2">成長經驗：打倒怪物＝怪物等級（頭目 ×' + BOSS_X + '）。里程碑：新手任務 ' + (m.novice ? '✅' : '⬜') + '、職業試煉 ' + m.trial + ' 個、劇情 ' + m.story + ' 章、精通任務 ' + (m.mastery ? '✅' : '⬜') + '、冒險者等級 ' + m.rank + ' 級、地區霸主首殺 ' + m.region + ' 個地區、世界事件今天 ' + (s.weDay === today() ? s.weToday : 0) + '／' + MS.eventDay + ' 次。</div>'
      + '</div>';
    return h;
  };
  var paint = function () {
    var p = P(), host = document.getElementById('interaction-content'); if (!p || !host || !on(p)) return;
    var old = host.querySelector('#afk-scarab-box'); if (old) old.remove();
    checkMs(p);
    var wrap = document.createElement('div'); wrap.innerHTML = section(p); var box = wrap.firstChild; host.appendChild(box);
    box.querySelectorAll('[data-afk-sc]').forEach(function (b) { b.onclick = function () { var a = b.getAttribute('data-afk-sc'); if (a === 'claim') claim(); else if (a === 'evolve') evolve(); paint(); }; });
  };
  if (typeof W.interactNPC === 'function') {
    var oNpc = W.interactNPC;
    W.interactNPC = function (npcId) { var r = oNpc.apply(this, arguments); try { if (npcId === NPC_ID) paint(); } catch (e) { console.warn('[AFK-scarab]', e); } return r; };
  }
  W.__afkScarab = { SUN_MAX: SUN_MAX, isSun: isSun, capOf: capOf, sunOf: sunOf, sunText: sunText, ID: ID, FORM: FORM, MS: MS, K: K, POW: POW, BOSS_X: BOSS_X, need: need, fx: fx, fxText: fxText, store: store, owns: owns, equipped: equipped, active: active, claim: claim, evolve: evolve, addExp: addExp, msTotal: msTotal, checkMs: checkMs, sync: sync, paint: paint };
})();

}catch(e){try{console.error("[pack] afk-scarab.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-balance1102.js */
/* ============================================================================
 * afk-balance1102.js — 玩家 2026-11-02 15:20 同意的戰鬥平衡（外掛開關 balance1102，預設開；經典模式不套用）
 *
 *   C. 技能遞減
 *      ‧三重矢在席琳夢域鏡一次 10 箭：命中的第 1～3 箭全額，第 4 箭起每箭 −10%（第 10 箭剩 30%）。
 *      ‧幻影箭：同一個人 1 秒內連續觸發，第 2 次起每次 −30%（最低 10%）。
 *   D. 新手保障：角色 Lv1～49、還沒轉生 → 經驗 +50%、金幣 +30%、藥水回復 +30%（轉生後沒有）。
 *   E. 隊伍人數：9 人以上，每多 1 人，怪物的 HP 與造成的傷害各 +7%（16 人 ×1.56）。
 *      人數變動時，場上的怪物跟著調整（目前 HP 照比例）；木人場不套用。
 *
 *   F. 月光 5 件「碎裂」（23:58）：原本讓怪物 AC −10（更難命中，跟名字相反）→ 改成 AC +10（更容易被命中）；核心補丁 92 讀 __afkShatterAc。
 *      經典模式維持原本。月光、夢域月光（血月）的套裝說明跟著改。
 *   （A. 持續傷害上限在 afk-relicplus.js／afk-relic-runtime.js；技藝領域強化在 afk-arts.js）
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'balance1102', name: '11/02 戰鬥平衡（三重矢遞減、新手保障、大隊伍怪物強化）', group: '遊戲玩法', seal: true,
    desc: '夢域鏡三重矢第 4 箭起遞減；Lv1～49（未轉生）經驗 +50%、金幣 +30%、藥水 +30%；9 人以上每多 1 人怪物 HP 與傷害 +7%（16 人 ×1.56）' });
  var on = function () { return !T || T.enabled('balance1102'); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var classic = function () { var p = P(); return !!(p && p.classicMode); };
  var act = function () { return on() && P() && !classic(); };
  var tk = function () { return (typeof state !== 'undefined' && state && state.ticks) || 0; };
  var wrapG = function (name, mk) { if (typeof W[name] !== 'function') return false; var o = W[name]; W[name] = mk(o); try { (0, eval)(name + ' = window.' + name); } catch (e) {} return true; };
  var mirror = function () { try { return !!(W.__afkDreamHell && W.__afkDreamHell.on()); } catch (e) { return false; } };

  // ── C-1 三重矢：夢域鏡 10 箭遞減 ──
  var TRI = { id: 'sk_elf_triple', full: 3, step: 0.10, min: 0.30 };
  var tri = null;   // { a: 施放者, n: 已命中箭數 }
  var triMult = function (n) { return n <= TRI.full ? 1 : Math.max(TRI.min, 1 - TRI.step * (n - TRI.full)); };
  var withTri = function (actor, sid, fn, self, args) {
    if (!(act() && sid === TRI.id && mirror())) return fn.apply(self, args);
    var prev = tri; tri = { a: actor, n: 0 };
    try { return fn.apply(self, args); } finally { tri = prev; }
  };
  wrapG('castSkillInner', function (o) { return function (skId) { return withTri(P(), skId, o, this, arguments); }; });
  wrapG('allyCastPhysicalSkill', function (o) { return function (ally, sk) { var sid = (sk && typeof DB !== 'undefined' && DB.skills && sk === DB.skills[TRI.id]) ? TRI.id : null; return withTri(ally, sid, o, this, arguments); }; });
  W.__afkTripleArrowMult = function (actor, opt) {
    if (!tri || tri.a !== actor || (opt && opt.second)) return 1;
    tri.n++; return triMult(tri.n);
  };

  // ── C-2 幻影箭：1 秒內連發遞減 ──
  var PH = { win: 10, step: 0.30, min: 0.10 };
  var phLog = new WeakMap();
  W.__afkPhantomDecay = function (actor) {
    if (!act() || !actor) return 1;
    var t = tk(), list = (phLog.get(actor) || []).filter(function (x) { return t - x < PH.win; });
    var m = Math.max(PH.min, 1 - PH.step * list.length);
    list.push(t); phLog.set(actor, list);
    return m;
  };

  // ── D 新手保障 ──
  var NOV = { maxLv: 49, exp: 0.5, gold: 30, pot: 30 };
  var novice = function (p) { p = p || P(); return !!(act() && p === P() && (p.lv || 1) <= NOV.maxLv && !(p.rebirth > 0)); };
  W.__afkNoviceGuard = novice;
  wrapG('__afkTtmiExpMult', function (o) { return function (p) { var v = o.apply(this, arguments); try { if (novice(p)) v *= 1 + NOV.exp; } catch (e) {} return v; }; });
  wrapG('dollFieldVal', function (o) { return function (f) { var v = o.apply(this, arguments); try { if (f === 'goldBonus' && novice()) v = (Number(v) || 0) + NOV.gold; } catch (e) {} return v; }; });
  wrapG('playerEquipPotionBonusPct', function (o) { return function () { var v = o.apply(this, arguments); try { if (novice()) v = (Number(v) || 0) + NOV.pot; } catch (e) {} return v; }; });

  // ── E 隊伍人數：怪物 HP 與傷害 ──
  var PTY = { base: 8, per: 0.07, cap: 16 };   // 16 人 ×1.56（設計稿的數字；原寫「每人 +8%」算出來是 ×1.64，照 ×1.56 改成每人 +7%）
  var partySize = function () { var p = P(); return p ? Math.min(PTY.cap, 1 + GiranPartyView.combatAllies(p).filter(Boolean).length) : 1; };
  var ptyMult = function () { return act() ? 1 + PTY.per * Math.max(0, partySize() - PTY.base) : 1; };
  W.__afkPartyMobMult = ptyMult;
  var exempt = function (m) { return !m || m._train || m.isTrainingDummy || m._pvp || m.isPlayerClone; };
  var scaleMob = function (m, f) {
    if (exempt(m) || !(Number(m.hp) > 0)) return;
    var f0 = Number(m._afkPtyF) || 1; if (Math.abs(f0 - f) < 1e-9) return;
    var hp0 = Number(m.hp), cur = Number(m.curHp) || 0, nh = Math.max(1, Math.round(hp0 / f0 * f));
    m.hp = nh; if (cur > 0) m.curHp = Math.max(1, Math.min(nh, Math.round(cur / hp0 * nh)));
    m._afkPtyF = f;
  };
  W.__afkPartyScaleMob = scaleMob;
  wrapG('tick', function (o) {
    return function () {
      var r = o.apply(this, arguments);
      try {
        if (typeof mapState === 'undefined' || !mapState || !mapState.mobs) return r;
        var f = ptyMult();
        for (var i = 0; i < mapState.mobs.length; i++) { var m = mapState.mobs[i]; if (m && !m._dead && (m.curHp > 0)) scaleMob(m, f); }
      } catch (e) {}
      return r;
    };
  });
  if (typeof W.__afkTaken === 'function') {
    var oT = W.__afkTaken;
    W.__afkTaken = function (ent, dmg, mob, kind) {
      var v = oT.apply(this, arguments);
      try { if (v > 0 && mob && !exempt(mob)) { var f = Number(mob._afkPtyF) || 1; if (f > 1 && act()) v = v * f; } } catch (e) {}
      return v;
    };
  }

  // ── B 王族單人（玩家 2026-11-02 16:41：單人拉到 4 分）：王族自己造成的直接傷害 ×ROYAL（隊長光環不變；持續傷害不算）──
  var DARK_DOT = 0.6;
  // ── 三重矢 MP 消耗 +50%（玩家 2026-11-02 19:15；經典模式照原本）──
  try {
    var TS = DB.skills && DB.skills[TRI.id];
    if (TS && typeof TS.mp === 'number') { var triMp0 = TS.mp; Object.defineProperty(TS, 'mp', { configurable: true, enumerable: true, get: function () { return act() ? Math.ceil(triMp0 * 1.5) : triMp0; }, set: function (v) { triMp0 = v; } }); }
  } catch (e) {}
  var ROYAL = { base: 2.0, reborn: 1.6 };   // 模擬校準：未轉生曲線 75～80 約 4 分；轉生（劍誓、號令）約 4 分
  var royalMult = function (a) { return (a && a.cls === 'royal' && act()) ? (a.rebirth > 0 ? ROYAL.reborn : ROYAL.base) : 1; };
  var hookR = false, hookRoyal = function () {
    var C = W.AFK_CARD_COMBAT; if (hookR || !C || typeof C.damage !== 'function') return; hookR = true;
    var o = C.damage;
    C.damage = function (actor, target, amount, opt) {
      var v = o.apply(this, arguments);
      try { var k = opt && opt.kind; if (v > 0 && k !== 'dot' && !(opt && (opt.reflection || opt.redirected || opt.second))) { var m = royalMult(actor); if (m !== 1) v = Math.floor(v * m); } } catch (e) {}
      try { if (v > 0 && opt && opt.kind === 'dot' && actor && actor.cls === 'dark' && act()) v = Math.max(0, Math.floor(v * DARK_DOT)); } catch (e) {}   // 2026-11-02 19:15：黑暗妖精造成的持續傷害 ×0.6
      return v;
    };
  };
  hookRoyal(); W.addEventListener('load', hookRoyal);

  // ── F. 月光碎裂 ──
  var classic = function () { try { return !!(typeof player !== 'undefined' && player && player.classicMode); } catch (e) { return false; } };
  W.__afkShatterAc = function () { return on() && !classic() ? -10 : 10; };   // 核心是「減去」這個值
  var MOON_OLD = null, MOON_NEW = '5件：一般攻擊或技能造成傷害時，使目標「碎裂」3秒（AC+10，更容易被命中；最多1層，重複觸發刷新）';
  var moonText = function () {
    try {
      if (typeof SHERINE_SET_TEXT === 'undefined' || !SHERINE_SET_TEXT['月光']) return;
      var t = SHERINE_SET_TEXT['月光'];
      if (MOON_OLD == null) MOON_OLD = t[2];
      t[2] = on() && !classic() ? MOON_NEW : MOON_OLD;
    } catch (e) {}
  };
  moonText();
  if (typeof W.loadGame === 'function') { var oLoadMoon = W.loadGame; W.loadGame = function () { var r = oLoadMoon.apply(this, arguments); moonText(); return r; }; }
  setInterval(moonText, 5000);

  W.__afkBalance1102 = { on: on, TRI: TRI, triMult: triMult, PH: PH, NOV: NOV, novice: novice, PTY: PTY, partySize: partySize, ptyMult: ptyMult, ROYAL: ROYAL, royalMult: royalMult, DARK_DOT: DARK_DOT, moonText: moonText };
})();

}catch(e){try{console.error("[pack] afk-balance1102.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-goddess3.js */
/* ============================================================================
 * afk-goddess3.js — 女神與四龍的新機制（玩家 2026-11-03：「先設計這樣 用看看 再來討論怎修改」）
 *   外掛開關 goddess3（預設開；經典模式不套用），底下四個子選項各自可關：
 *
 * 一、永久雙免疫（子選項 g3immune）
 *   ‧席琳夢域鏡的四龍副本：四龍（最終龍七階的每一階）永久免疫物理與魔法傷害。
 *   ‧女神（一轉女神、終焉第一階層、二轉決戰、終焉第二／三階層）：永久免疫物理與魔法傷害。
 *     次元突破者的單人試煉不套用（CFG.soloImmune；女神在那一場不出手，一個人沒有汙濁之水／粉碎能量就永遠打不動）。
 *   ‧任何隊員施放「汙濁之水」→ 物理免疫解除 30 秒；施放「粉碎能量」→ 魔法免疫解除 30 秒（重放刷新 30 秒）。
 *   ‧只擋直接傷害（近距離／遠距離／魔法，含寵物、召喚物）；持續傷害（毒、出血、灼燒）與真實傷害照常。
 *
 * 二、斬殺（子選項 g3execute；所有女神戰）
 *   ‧一轉女神（還沒轉生、第一次打席琳）：隊員 HP 低於 30% 直接斬殺；全隊每 60 秒最多一次（挑 HP 比例最低的人）。
 *   ‧二轉一階段（二轉決戰、終焉第一階層「席琳夢境」轉生後）：HP 低於 40% → 立刻變成 1（這一下不會死），
 *     1 秒內沒補回 50% 以上就斬殺。
 *   ‧二轉二階段（終焉第二階層「席琳幻影」）：低於 50% → 1 HP，1 秒內要回到 60%。
 *   ‧二轉三階段（終焉第三階層「席琳伴身」）：低於 60% → 1 HP，1 秒內要回到 70%。
 *
 * 三、幽影與狂暴（子選項 g3shadow；二轉一階段、終焉第三階層「席琳伴身」（Ping 11-15））
 *   ‧第三階層另外：冥界的使徒倒下時全隊暈眩 3 秒；只有免疫（暈眩免疫、異常免疫）擋得住、異常狀態持續時間縮短有效，抵抗機率沒用。
 *   ‧席琳 HP 降到 70%／40%／10% 時進入「幽影」：不受任何傷害、每秒回復最大 HP 0.2%（CFG.shadow.regen）；
 *     每秒吸走每名隊員最大 HP 5%，並讓他五屬性抗性 −10、魔防 −10、AC +10、命中 −10（幽影期間每秒疊加，幽影結束就恢復）。
 *     身上帶著雅典娜之杖（背包或裝備）的人不受吸取與降能力；席琳照樣回血。
 *   ‧幽影時她喚出「被侵蝕的時空四龍」四隻（場上最多兩隻，倒一隻補一隻）；四隻都倒下，幽影才結束。
 *     幽影中席琳隱沒在影子裡，目標會自動換到時空四龍身上（不然全隊會一直打不受傷的席琳，四龍永遠打不完）。
 *     時空四龍：外觀借四龍，能力借冥界的使徒，HP＝使徒的 CFG.shadow.dragonHpK 倍；沒有經驗、金幣與掉落。
 *   ‧第三次幽影（10%）結束後，席琳再降到 10% → 「狂暴」直到戰鬥結束：每秒強制吸走 5% HP、同樣每秒降能力（雅典娜之杖擋不住）。
 *
 * 四、次元裂縫：龍之護甲（子選項 g3rift，預設關）
 *   ‧遊戲裡還沒有叫「次元裂縫」的模式；先做成子選項：開啟時，席琳夢域鏡的四龍副本裡最終龍每 40 秒施放「龍之護甲」，
 *     10 秒內每一下受到的傷害先扣 5000（真實防禦，連持續傷害、真實傷害都扣）；跟一、二、三與夢域鏡規則疊加。
 *
 * 量測與測試：window.__afkGoddess3（cfg、stage()、stats、reset）；scripts/test-goddess3.mjs。
 * 須排在 afk-finalboss、afk-rebirth2、afk-finaltiers、afk-corrupt、afk-debuff-rules、afk-illufix、afk-hidden 之後。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) {
    T.register({ id: 'goddess3', name: '女神與四龍新機制（免疫、斬殺、幽影）', group: '遊戲玩法', seal: true,
      desc: '女神與夢域鏡四龍永久免疫物理與魔法（汙濁之水、粉碎能量各解除 30 秒）；女神戰低血量斬殺；二轉女神 70／40／10% 進入幽影並召喚時空四龍' });
    T.register({ id: 'g3immune', parent: 'goddess3', name: '永久免疫（汙濁之水／粉碎能量解除 30 秒）', group: '遊戲玩法', seal: true,
      desc: '女神與夢域鏡四龍免疫物理與魔法傷害；隊員施放汙濁之水解除物理免疫 30 秒、粉碎能量解除魔法免疫 30 秒' });
    T.register({ id: 'g3execute', parent: 'goddess3', name: '女神斬殺', group: '遊戲玩法', seal: true,
      desc: '一轉女神：HP 低於 30% 斬殺（每分鐘一次）；二轉女神：HP 低於 40／50／60% 變成 1，1 秒內沒補到 50／60／70% 就斬殺' });
    T.register({ id: 'g3shadow', parent: 'goddess3', name: '二轉女神的幽影與狂暴', group: '遊戲玩法', seal: true,
      desc: '二轉決戰與終焉第三階層：女神 70／40／10% 進入幽影（無敵、回血、每秒吸血降能力，召喚時空四龍）；最後 10% 狂暴；第三階層使徒倒下時全隊暈眩' });
    // 次元裂縫（g3rift）：玩家 2026-11-03——是之後才會有的「夢域鏡之上」難度，現在還不存在 → 不登錄開關、不給玩家看；
    //   只有 window.__afkG3Rift = true（測試／之後做難度時）才會作用。
  }
  var on = function (id) { return !T || T.enabled(id); };
  if (!on('goddess3')) return;
  var FB = W.__afkFinalBoss;
  if (!FB || typeof FB.mode !== 'function' || typeof W.tick !== 'function') { console.warn('[AFK-goddess3] 找不到最終頭目，略過'); return; }

  var CFG = W.__afkG3Cfg = W.__afkG3Cfg || {
    offSec: 30,                       // 汙濁之水／粉碎能量解除免疫的秒數
    soloImmune: false,                // 單人試煉要不要也免疫
    exec1: { pct: 0.30, cd: 60 },     // 一轉女神：低於 30% 斬殺，全隊 60 秒一次
    exec2: { r2a: [0.40, 0.50], r2b: [0.50, 0.60], r2c: [0.60, 0.70] }, execWin: 1,   // 二轉：[觸發, 1 秒內要補到]
    shadow: { at: [0.70, 0.40, 0.10], regen: 0.002, drain: 0.05, res: 10, mr: 10, ac: 10, hit: 10, dragons: 4, field: 2, dragonHpK: 1, dragonImmune: false, rage: 0.10 },
    armor: { every: 40, sec: 10, val: 5000 }
  };
  var STAGE_N = { r1: '一轉女神', r2a: '二轉一階段', r2b: '二轉二階段', r2c: '二轉三階段', solo: '單人試煉' };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return S().ticks || 0; };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var classic = function () { var p = P(); return !!(p && p.classicMode); };
  var log = function (h) { try { if (!S().ff && typeof logCombat === 'function') logCombat(h, 'enemy'); } catch (e) {} };
  var tag = function (t, c) { return '<span class="font-bold" style="color:' + (c || '#e879f9') + ';">【' + t + '】</span>'; };
  var nameOf = function (x) { return x === player ? '你' : '協力·' + (x._allyName || '傭兵'); };

  // ── 現在是哪一場 ──
  // 一轉女神＝'first' 且還沒轉生（初次輪迴）；二轉一階段＝'second'（二轉決戰）與 'first' 已轉生（終焉第一階層）；
  // 二轉二／三階段＝終焉第二／三階層（'tier2'／'tier3'）；'solo'＝次元突破者單人試煉
  var stage = function () {
    try {
      if (!FB.on() || classic() || !S()._afkFinalSpawned) return null;
      var md = FB.mode();
      if (md === 'first') return S()._afkFinalNovice ? 'r1' : 'r2a';
      return { second: 'r2a', tier2: 'r2b', tier3: 'r2c', solo: 'solo' }[md] || null;
    } catch (e) { return null; }
  };
  var dragonDungeon = function () {
    try {
      if (classic()) return false;
      var s = S(); if (!s.antharas || typeof ANTHARAS_AREA_BOSS === 'undefined' || !ANTHARAS_AREA_BOSS[mapState.current]) return false;
      return !!(player && player.sherineDream && player.sherineMad);
    } catch (e) { return false; }
  };
  var bossOf = function () { return (mapState.mobs || []).filter(function (m) { return m && m._afkFinal && !m._dead && m.curHp > 0; })[0] || null; };
  var members = function () { var out = [], p = P(); if (!p) return out; if (!p.dead) out.push(p); GiranPartyView.combatAllies(p).forEach(function (x) { if (x && !x._downed && (x.curHp || 0) > 0) out.push(x); }); return out; };
  var pctOf = function (x) { return x === player ? (player.hp || 0) / (player.mhp || 1) : (x.curHp || 0) / (x.mhp || 1); };

  // ── 量測用統計（不存檔）──
  var ST = { blocked: { phys: 0, magic: 0, shadow: 0 }, breaks: { phys: 0, magic: 0 }, breakAt: { phys: [], magic: [] }, exec: [], marked: 0, saved: 0,
    shadows: [], berserkAt: null, drainHits: 0, athenaSkip: 0, dragonsKilled: 0, armorCasts: 0, armorAbsorbed: 0 };
  var resetStats = function () { var f = JSON.parse(JSON.stringify(ST)); Object.keys(ST).forEach(function (k) { ST[k] = f[k]; }); ST.blocked = { phys: 0, magic: 0, shadow: 0 }; ST.breaks = { phys: 0, magic: 0 }; ST.breakAt = { phys: [], magic: [] }; ST.exec = []; ST.shadows = []; ST.berserkAt = null; ST.drainHits = 0; ST.athenaSkip = 0; ST.dragonsKilled = 0; ST.armorCasts = 0; ST.armorAbsorbed = 0; ST.marked = 0; ST.saved = 0; };
  var fightAge = function () { var m = bossOf(); return m && m._fbBorn != null ? Math.round((tk() - m._fbBorn) / 10) : Math.round(tk() / 10); };

  // ── 一、免疫 ──
  var off = { map: null, phys: 0, magic: 0, was: { phys: true, magic: true } };   // 解除到第幾 tick
  var syncOff = function () { var mp = (typeof mapState !== 'undefined' && mapState.current) || null; if (off.map !== mp) { off.map = mp; off.phys = 0; off.magic = 0; off.was = { phys: true, magic: true }; } };
  var immCtx = function () {
    if (!on('g3immune')) return false;
    var st = stage(); if (st) return st !== 'solo' || !!CFG.soloImmune;
    return dragonDungeon();
  };
  var immTarget = function (m) {
    if (!m || !immCtx()) return false;
    if (m._afkFinal) return !!stage();
    if (m._afkDragonStage) return dragonDungeon();
    if (m._g3Dragon) return !!CFG.shadow.dragonImmune;
    return false;
  };
  var immOn = function (kind) { syncOff(); return tk() >= (off[kind] || 0); };
  var KIND = { melee: 'phys', ranged: 'phys', phys: 'phys', magic: 'magic' };
  var breakImm = function (kind, who) {
    if (!immCtx()) return;
    syncOff();
    var was = immOn(kind);
    off[kind] = tk() + CFG.offSec * 10; off.was[kind] = false;
    ST.breaks[kind]++; if (ST.breakAt[kind].length < 200) ST.breakAt[kind].push(fightAge());
    if (was) log(tag(kind === 'phys' ? '汙濁之水' : '粉碎能量', kind === 'phys' ? '#7dd3fc' : '#e879f9') + who + '打破了' + (kind === 'phys' ? '物理' : '魔法') + '免疫（' + CFG.offSec + ' 秒）。');
  };
  var restoreLog = function () {
    if (!immCtx()) return;
    ['phys', 'magic'].forEach(function (k) {
      var now = immOn(k);
      if (now && !off.was[k]) log(tag('免疫', '#a78bfa') + (k === 'phys' ? '物理' : '魔法') + '免疫恢復了。');
      off.was[k] = now;
    });
  };
  // 施放偵測：汙濁之水看冷卻有沒有開始（afk-debuff-rules 冷卻中會改放三重矢，那次不算）；粉碎能量看施放成功
  var FOUL = 'sk_elf_muddywater', CRUSH = 'sk_illu_crush';
  var isFoul = function (s) { return s === FOUL || (s && typeof DB !== 'undefined' && DB.skills && s === DB.skills[FOUL]); };
  var isCrush = function (s) { return s === CRUSH || (s && typeof DB !== 'undefined' && DB.skills && (s === DB.skills[CRUSH] || s.n === '粉碎能量')); };
  var foulCast = function (who, before, r) { return r !== false && r != null && r !== 0 && (who._afkFoulCdUntil !== before || typeof W.__afkFoulCd !== 'function'); };
  if (typeof W.castSkill === 'function') {
    var oCast = W.castSkill;
    W.castSkill = function (skId) {
      if (!(isFoul(skId) || isCrush(skId)) || !P()) return oCast.apply(this, arguments);
      var b = player._afkFoulCdUntil, r = oCast.apply(this, arguments);
      try { if (isFoul(skId) ? foulCast(player, b, r) : r) breakImm(isFoul(skId) ? 'phys' : 'magic', '你'); } catch (e) {}
      return r;
    };
  }
  if (typeof W.allyCastMagic === 'function') {
    var oAM = W.allyCastMagic;
    W.allyCastMagic = function (ally, s) {
      if (!ally || !(isFoul(s) || isCrush(s))) return oAM.apply(this, arguments);
      var b = ally._afkFoulCdUntil, r = oAM.apply(this, arguments);
      try { if (isFoul(s) ? foulCast(ally, b, r) : (r !== false && r != null)) breakImm(isFoul(s) ? 'phys' : 'magic', nameOf(ally)); } catch (e) {}
      return r;
    };
  }
  // 傭兵的汙濁之水走 allyCastNonDamage（純狀態技；目標身上已經有汙濁才不重放），不經 allyCastMagic
  if (typeof W.allyCastNonDamage === 'function') {
    var oND = W.allyCastNonDamage;
    W.allyCastNonDamage = function (ally, sk) {
      var r = oND.apply(this, arguments);
      try { if (r === true && ally && isFoul(sk)) breakImm('phys', nameOf(ally)); } catch (e) {}
      return r;
    };
  }
  if (typeof W.allyCastCrush === 'function') {
    var oAC = W.allyCastCrush;
    W.allyCastCrush = function (ally, s) {
      var r = oAC.apply(this, arguments);
      try { if (r && isCrush(s)) breakImm('magic', nameOf(ally)); } catch (e) {}
      return r;
    };
  }

  // ── 傷害掛點：免疫、幽影無敵、龍之護甲（包在最外層；別人後來再包也只算一次）──
  var busy = 0;
  var mark0 = function (w) { try { if (W.__afkZeroMark) W.__afkZeroMark(w); } catch (e) {} };
  var immWhy = function (k) { return k === 'phys' ? '物理免疫，放汙濁之水解除' : '魔法免疫，放粉碎能量解除'; };
  var shadowOn = function (m) { return !!(m && m._afkFinal && F.sh && F.sh.on && on('g3shadow') && (stage() === 'r2a' || stage() === 'r2c')); };
  var armorOn = function (m) { return !!(m && m._afkDragonStage && (!!W.__afkG3Rift && on('goddess3')) && dragonDungeon() && tk() < (A.until || 0)); };
  (W.LineageAbsoluteDamageGates=W.LineageAbsoluteDamageGates||[]).push(function(actor,target,amount,kind){
    var k=KIND[kind];if(shadowOn(target)){mark0('幽影中，席琳不受傷害');return 0;}if(k&&immTarget(target)&&immOn(k)&&!(W.LineageClassCombat&&W.LineageClassCombat.broken(target,k))){mark0(immWhy(k));return 0;}return amount;
  });
  var hookDamage = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.damage.__g3) return;
    var o = C.damage;
    var f = function (actor, target, amount, opt) {
      if (busy) return o.apply(this, arguments);
      busy++;
      try {
        if (target && !(target === player || target.eq)) {
          if (shadowOn(target)) { ST.blocked.shadow += Number(amount) || 0; mark0('幽影中，席琳不受傷害'); return 0; }
          var k = KIND[opt && opt.kind];
          if (k && immTarget(target) && immOn(k) && !(W.LineageClassCombat&&W.LineageClassCombat.broken(target,k))) { ST.blocked[k] += Number(amount) || 0; mark0(immWhy(k)); return 0; }
        }
        var r = o.apply(this, arguments);
        if (r > 0 && armorOn(target)) { var cut = Math.min(r, CFG.armor.val); ST.armorAbsorbed += cut; r -= cut; }
        return r;
      } finally { busy--; }
    };
    f.__g3 = true; C.damage = f;
  };
  hookDamage();
  try { W.addEventListener('load', hookDamage); } catch (e) {}

  // ── 二、斬殺 ──
  var F = { born: null, nextExec: 0, marks: null, sh: null };   // 每場重置
  var newFight = function (m) { F.born = m ? m._fbBorn : null; F.nextExec = 0; F.marks = new Map(); F.sh = null; };
  var execute = function (x, why) {
    ST.exec.push([fightAge(), x === player ? 'leader' : (x.cls || 'ally'), why]);
    log(tag('斬殺', '#ef4444') + '死亡女神的鐮刃落下——' + nameOf(x) + '被斬殺了（' + why + '）。');
    if (x === player) { player.hp = 0; if (typeof killPlayer === 'function') killPlayer(); }
    else { x.curHp = 0; x._downed = true; x._reviveCd = 150; }
  };
  var execStep = function (st) {
    if (!on('g3execute')) return;
    var t = tk();
    if (st === 'r1') {
      if (t < F.nextExec) return;
      var c = members().filter(function (x) { return pctOf(x) < CFG.exec1.pct; }).sort(function (a, b) { return pctOf(a) - pctOf(b); })[0];
      if (c) { F.nextExec = t + CFG.exec1.cd * 10; execute(c, 'HP 低於 ' + Math.round(CFG.exec1.pct * 100) + '%'); }
      return;
    }
    var th = CFG.exec2[st]; if (!th) return;
    var ms = members();
    F.marks.forEach(function (v, x) { if (ms.indexOf(x) < 0) F.marks.delete(x); });
    ms.forEach(function (x) {
      var p = pctOf(x), mk = F.marks.get(x);
      if (mk != null) {
        if (p >= th[1]) { F.marks.delete(x); ST.saved++; log(tag('斬殺', '#22c55e') + nameOf(x) + '及時被救回，躲過了鐮刃。'); }
        else if (t >= mk) { F.marks.delete(x); execute(x, '1 秒內沒補到 ' + Math.round(th[1] * 100) + '%'); }
        return;
      }
      if (p < th[0]) {
        if (x === player) player.hp = 1; else x.curHp = 1;
        F.marks.set(x, t + CFG.execWin * 10); ST.marked++;
        log(tag('斬殺預告', '#f97316') + nameOf(x) + '的生命被壓到 1——' + CFG.execWin + ' 秒內補到 ' + Math.round(th[1] * 100) + '% 以上，否則斬殺。');
      }
    });
  };

  // ── 三、幽影與狂暴 ──
  var RES = ['resFire', 'resWater', 'resWind', 'resEarth', 'resNone'], HITS = ['meleeHit', 'rangedHit', 'magicHit'];
  var ATHENA = 'ttmi_5413';
  var holdsAthena = function (x) {
    if (x === player) { try { return !!(W.__afkHidden && W.__afkHidden.carryAthena && W.__afkHidden.carryAthena()); } catch (e) { return false; } }
    var eq = x && x.eq || {}; for (var k in eq) { var e = eq[k]; if (e && e.id === ATHENA) return true; }
    return (x && x.inv || []).some(function (i) { return i && i.id === ATHENA; });
  };
  var applyDeb = function (x) {
    if (x === player) { try { recomputeStats(); } catch (e) {} return; }
    var d = x.d; if (!d) return;
    var k = x._g3Stk || 0, ap = x._g3Ap; if (ap && ap.d !== d) ap = null;   // 面板重建過＝舊的扣減已經不在了
    var dk = k - (ap ? ap.k : 0); if (!dk) return;
    var sh = CFG.shadow;
    RES.forEach(function (q) { d[q] = (Number(d[q]) || 0) - sh.res * dk; });
    d.mr = (Number(d.mr) || 0) - sh.mr * dk; d.ac = (Number(d.ac) || 0) + sh.ac * dk;
    HITS.forEach(function (q) { d[q] = (Number(d[q]) || 0) - sh.hit * dk; });
    x._g3Ap = k ? { d: d, k: k } : null;
  };
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oRe.apply(this, arguments);
      try {
        var k = player && player._g3Stk;
        if (k > 0 && player.d) {
          var d = player.d, sh = CFG.shadow;
          RES.forEach(function (q) { d[q] = (Number(d[q]) || 0) - sh.res * k; });
          d.mr = (Number(d.mr) || 0) - sh.mr * k; d.ac = (Number(d.ac) || 0) + sh.ac * k;
          HITS.forEach(function (q) { d[q] = (Number(d[q]) || 0) - sh.hit * k; });
        }
      } catch (e) {}
      return r;
    };
  }
  var clearDeb = function () {
    var p = P(); if (!p) return;
    [p].concat(GiranPartyView.combatAllies(p)).forEach(function (x) { if (!x || !x._g3Stk) return; x._g3Stk = 0; applyDeb(x); });
  };
  var drain = function (forced) {
    var dead = false;
    members().forEach(function (x) {
      if (dead) return;
      if (!forced && holdsAthena(x)) { ST.athenaSkip++; return; }
      var dmg = Math.max(1, Math.floor((x.mhp || 1) * CFG.shadow.drain)); ST.drainHits++;
      x._g3Stk = (x._g3Stk || 0) + 1; applyDeb(x);
      if (x === player) { player.hp -= dmg; if (player.hp <= 0 && typeof killPlayer === 'function') { killPlayer(); dead = true; } }
      else { x.curHp -= dmg; if (x.curHp <= 0) { x.curHp = 0; x._downed = true; x._reviveCd = 150; } }
    });
    return dead;
  };
  var DRAGONS = [['被侵蝕的時空安塔瑞斯', 'earth'], ['破滅的時空法利昂', 'water'], ['深淵的時空巴拉卡斯', 'fire'], ['災厄的時空林德拜爾', 'wind']];
  var dName = function (i) { return '時空四龍・' + DRAGONS[i][0].replace(/^.*的時空/, ''); };
  // 外觀：借四龍最終型態的動畫（名字不同，才不會掉四龍的寶）
  try {
    var get = function (n) { try { return (0, eval)(n); } catch (e) { return null; } };
    var SETS = ['MOB_ANIM_NAMES', 'MOB_ANIM_BAKED_SHADOW', 'MOB_SHADOW_TINT', 'MOB_ANIM_BIG', 'MOB_ANIM_SMALL', 'MOB_ANIM_SPRITE_SHADOW', 'MOB_ANIM_WEAPON_FX', 'MOB_ANIM_WEAPON_FX2', 'MOB_ANIM_8DIR'].map(get);
    var OBJS = ['MOB_ANIM_SKILL_FX', 'MOB_YLIFT', 'MOB_ANIM_DEATH_FX', 'MOB_HURT_SFX', 'MOB_KILL_SFX', 'MOB_ATTACK_SFX'].map(get);
    DRAGONS.forEach(function (d, i) {
      var src = d[0], dst = dName(i);
      if (typeof MOB_ANIM_ALIAS === 'undefined') return;
      MOB_ANIM_ALIAS[dst] = MOB_ANIM_ALIAS[src] || src;
      SETS.forEach(function (s) { if (s && s.has && s.has(src)) s.add(dst); });
      OBJS.forEach(function (o) { if (o && o[src] != null && o[dst] == null) o[dst] = o[src]; });
    });
  } catch (e) {}
  var spawnDragon = function (sh) {
    var base = DB.mobs.afk_final_apostle; if (!base) return false;
    for (var i = 0; i < mapState.mobs.length; i++) {
      var x = mapState.mobs[i]; if (x && !x._dead && x.curHp > 0) continue;
      var m = Object.assign(JSON.parse(JSON.stringify(base)), { curHp: base.hp, uid: uid(), _born: ++_mobBornSeq, _bornMs: Date.now(), _magCd: {}, justHit: false, st: newMobStatus() });
      mapState.mobs[i] = m;
      try { applySherineBuff(i); } catch (e) {}
      m = mapState.mobs[i];
      var di = sh.n % 4, scale = S()._afkFinalScale || 1, tierK = (FB.tierK && FB.tierK()) || 1;
      m.n = dName(di); m.e = DRAGONS[di][1]; m._g3Dragon = true; m.boss = false;
      m.hp = m.curHp = Math.max(1, Math.round(((FB.cfg && FB.cfg.addHp) || 8000000) * scale * tierK * CFG.shadow.dragonHpK));
      m.exp = 0; m.goldMin = 0; m.goldMax = 0; m.noGold = true;
      sh.list.push(m); sh.n++;
      return true;
    }
    return false;
  };
  var dragonDead = function (m) { return !m || m._dead || !(m.curHp > 0) || mapState.mobs.indexOf(m) < 0; };
  var shadowStep = function (m) {
    if (!on('g3shadow')) return;
    var sh = F.sh || (F.sh = { i: 0, on: false, n: 0, list: [], killed: 0, floor: 0, rage: false, enterAt: 0 });
    var t = tk(), age = t - (m._fbBorn || t), pct = m.curHp / (m.hp || 1), at = CFG.shadow.at;
    if (!sh.on && sh.i < at.length && pct <= at[sh.i]) {
      sh.on = true; sh.floor = Math.max(m.curHp, Math.ceil(m.hp * at[sh.i])); m.curHp = sh.floor;
      sh.i++; sh.n = 0; sh.list = []; sh.killed = 0; sh.enterAt = t;
      ST.shadows.push({ at: Math.round(at[sh.i - 1] * 100), start: Math.round(age / 10), end: null, hpEnd: null });
      log(tag('幽影', '#a855f7') + '席琳沉進自己的影子裡，喚出被侵蝕的時空四龍——幽影中她不受任何傷害、慢慢回血，每秒吸走全隊 5% 生命。');
    }
    if (sh.on) {
      m.curHp = Math.max(m.curHp, sh.floor);
      sh.list.forEach(function (d) { if (!d._g3Counted && dragonDead(d)) { d._g3Counted = true; sh.killed++; ST.dragonsKilled++; } });
      var alive = sh.list.filter(function (d) { return !dragonDead(d); }).length;
      while (sh.n < CFG.shadow.dragons && alive < CFG.shadow.field && spawnDragon(sh)) alive++;
      // 目標：席琳隱沒在影子裡 → 換到時空四龍
      try { var cur = mapState.mobs[mapState.targetIdx]; if (!cur || cur === m || cur._dead) { var j = mapState.mobs.findIndex(function (d) { return d && d._g3Dragon && !dragonDead(d); }); if (j >= 0 && j !== mapState.targetIdx) mapState.targetIdx = j; } } catch (e) {}
      if ((t - sh.enterAt) % 10 === 0 && t > sh.enterAt) {
        m.curHp = Math.min(m.hp, m.curHp + Math.floor(m.hp * CFG.shadow.regen)); sh.floor = m.curHp;
        if (drain(false)) return;
      }
      if (sh.killed >= CFG.shadow.dragons) {
        sh.on = false; clearDeb();
        var rec = ST.shadows[ST.shadows.length - 1]; if (rec) { rec.end = Math.round(age / 10); rec.hpEnd = Math.round(m.curHp / m.hp * 1000) / 10; }
        log(tag('幽影', '#a855f7') + '時空四龍全數倒下，席琳被逼出了影子（HP ' + Math.round(m.curHp / m.hp * 100) + '%）。');
        try { if (typeof renderMobs === 'function' && !S().ff) renderMobs(); } catch (e) {}
      }
      return;
    }
    if (!sh.rage && sh.i >= at.length && pct <= CFG.shadow.rage) {
      sh.rage = true; sh.rageAt = t; ST.berserkAt = Math.round(age / 10);
      log(tag('狂暴', '#ef4444') + '席琳不再躲藏——每秒吸走全隊 5% 生命並削弱能力，直到戰鬥結束。');
    }
    if (sh.rage && (t - sh.rageAt) % 10 === 0 && t > sh.rageAt) drain(true);
  };
  // 第三階層：使徒倒下 → 全隊暈眩 3 秒（Ping 11-15：只有免疫擋得住；抵抗機率不擲骰，持續時間縮短照算）
  var APO_STUN = 30;
  var apostleStun = function () {
    var B = W.AFK_RELIC_DEFENSE_BRIDGE, hit = 0, list = [];
    if (!player.dead) list.push(player);
    GiranPartyView.combatAllies().forEach(function (x) { if (x && !x._downed && (x.curHp || 0) > 0) list.push(x); });
    list.forEach(function (x) {
      var st = x.statuses || (x.statuses = {}), before = Number(st.stun) || 0, v;
      if (B && typeof B.setStatus === 'function') v = B.setStatus(x, 'stun', APO_STUN, null);
      else { var dd = x.d || {}, imm = !!dd.immStun; try { (x.eq ? Object.keys(x.eq) : []).forEach(function (k) { var e = x.eq[k], d = e && DB.items[e.id]; if (d && d.immStun) imm = true; }); } catch (e) {} if (!imm) st.stun = Math.max(before, APO_STUN); v = st.stun; }
      if ((Number(st.stun) || 0) > before || (v > 0 && v !== before)) hit++;
    });
    log(tag('冥界的震懾', '#f43f5e') + '使徒倒下的瞬間，冥界的震波掃過全隊——' + (hit ? hit + ' 人暈眩 3 秒。' : '全隊都擋住了。'));
  };
  if (typeof W.killMob === 'function') {
    var oKM0 = W.killMob;
    W.killMob = function (idx) {
      var ap = mapState.mobs && mapState.mobs[idx], was = !!(ap && ap._afkApostle && !ap._dead);
      var r = oKM0.apply(this, arguments);
      try { if (was && ap._dead && on('g3shadow') && stage() === 'r2c') apostleStun(); } catch (e) {}
      return r;
    };
  }
  // 幽影中任何路徑打到 0 都不算倒下
  if (typeof W.killMob === 'function') {
    var oKM = W.killMob;
    W.killMob = function (idx) {
      try { var m = mapState.mobs && mapState.mobs[idx]; if (shadowOn(m)) { m.curHp = Math.max(1, F.sh.floor); m._dead = false; return; } } catch (e) {}
      return oKM.apply(this, arguments);
    };
  }

  // ── 四、龍之護甲 ──
  var A = { map: null, next: 0, until: 0 };
  var armorStep = function () {
    if (!(!!W.__afkG3Rift && on('goddess3'))) return;
    var t = tk();
    if (A.map !== mapState.current) { A.map = mapState.current; A.next = 0; A.until = 0; }
    var d = (mapState.mobs || []).filter(function (m) { return m && m._afkDragonStage && !m._dead && m.curHp > 0; })[0];
    if (!d) return;
    if (!A.next) A.next = t + CFG.armor.every * 10;   // 龍登場後第一次在 40 秒
    if (t >= A.next) {
      A.next = t + CFG.armor.every * 10; A.until = t + CFG.armor.sec * 10; ST.armorCasts++;
      log(tag('龍之護甲', '#fbbf24') + d.n + '的龍鱗硬化成護甲——' + CFG.armor.sec + ' 秒內每一下傷害 −' + CFG.armor.val + '。');
    }
  };

  // ── 主迴圈 ──
  var wasCtx = false;
  var step = function () {
    hookDamage();
    var st = stage(), dd = !st && dragonDungeon();
    if (!(st || dd)) { if (wasCtx) { clearDeb(); F.sh = null; wasCtx = false; } return; }
    wasCtx = true;
    restoreLog();
    if (st) {
      var m = bossOf();
      if (m && F.born !== m._fbBorn) newFight(m);
      if (st !== 'solo') execStep(st);
      if (m && (st === 'r2a' || st === 'r2c')) shadowStep(m);   // Ping 11-15：第三階層「席琳伴身」也有幽影與狂暴
    }
    if (dd) armorStep();
  };
  var oTick = W.tick;
  W.tick = function () {
    var t0 = tk(), r = oTick.apply(this, arguments);
    if (tk() !== t0) { try { step(); } catch (e) { console.warn('[AFK-goddess3] tick', e); } }
    return r;
  };

  W.__afkGoddess3 = { cfg: CFG, stage: stage, stageName: function () { return STAGE_N[stage()] || ''; }, dragonDungeon: dragonDungeon, immOn: immOn, immTarget: immTarget,
    breakImm: breakImm, stats: ST, resetStats: resetStats, fight: F, armor: A, holdsAthena: holdsAthena, step: step };
  console.log('[AFK-goddess3] 已啟用：女神與四龍新機制');
})();

}catch(e){try{console.error("[pack] afk-goddess3.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-village.js */
/* ============================================================================
 * afk-village.js — 村長與地區聲望（玩家 2026-11-02 18:08 提出、18:24 確認；外掛開關 village，預設開；經典模式沒有）
 *
 *   地區：跟地區霸主一樣的 15 個地區。每個地區各自的聲望，上限 1000。
 *   累積：在該地區（野外、地監、傲慢之塔；城鎮、副本、時空裂痕、攻城、木人場不算）打倒 1,000 隻怪 +1；
 *         打倒 200 隻該地區的地區霸主 +1。你和傭兵打倒的都算，離線補跑也算。
 *   下降：連續 4 小時沒有在該地區打怪，−5；之後每 4 小時再 −5，最低 0（離線的時間也算）。村長地區不會下降（2026-11-03）。
 *   村長：聲望最高的地區（> 0；同分維持原本的村長地區）。
 *     在村長地區：對一般怪物的傷害 +20%（全隊）；出怪變慢（出怪等待時間 ×2）；商店再打 5 折（攻城勝利 8 折之後）。
 *   懸殊：（村長地區聲望 − 這個地區聲望）÷ 1000，每 10% 一級，最多 50%：
 *     一般怪物的 HP、傷害、命中、魔防各 +10%／級；地區霸主出現率 +5 個百分點／級（afk-region-boss 問 __afkRbRateAdd）。
 *   王都傳令 米恩：每個村莊一位，看聲望。收藏 → 特殊收藏也有一節「地區聲望」（不算進特殊收藏的完成度）。
 *
 *   隱藏稱號（隱藏規則，開關 hiddenbonus；不寫進小百科）：W.__afkTitles
 *     政治手腕：血盟持有七座城＋你有村長地區；知曉歷史：特殊收藏的劇情與職業試煉全部完成（轉生後重置的任務也要再做完）；
 *     轉生者：轉生過。每個稱號在亞丁城多招 1 名聖十字近衛（未融合）；三個都有 → 這 3 名可以融合成 1 名聖十字禁衛軍
 *     （afk-castle-guards 的 hidden 名冊）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'village', name: '村長與地區聲望', group: '遊戲內容', seal: true,
    desc: '在各地區打怪、打地區霸主累積聲望（上限 1000）；聲望最高的地區是你的村長地區（對一般怪 +20%、出怪變慢、商店 5 折）；其他地區聲望落後越多，怪越強、霸主越常出現。各村莊的王都傳令 米恩可以查看。' });
  var on = function () { return !T || T.enabled('village'); };
  var hidden = function () { return !T || T.enabled('hiddenbonus'); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var classic = function (p) { p = p || P(); return !!(p && p.classicMode); };
  var act = function () { var p = P(); return on() && !!p && !classic(p); };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var wrapG = function (name, mk) { if (typeof W[name] !== 'function') return false; var o = W[name]; W[name] = mk(o); try { (0, eval)(name + ' = window.' + name); } catch (e) {} return true; };
  var logSys = function (h) { try { if (typeof W.logSys === 'function') W.logSys(h); else if (typeof W.logCombat === 'function') W.logCombat(h, 'sys'); } catch (e) {} };

  var CFG = { cap: 1000, killPer: 1000, bossPer: 200, decayMs: 4 * 3600 * 1000, decay: 5, step: 0.10, gapMax: 0.50, chiefDmg: 0.20, spawnSlow: 2, shop: 0.5, rbPerStep: 0.05 };
  var RB = function () { return W.__afkRegionBoss || null; };
  var LABEL = {}; try { (MAP_REGIONS || []).forEach(function (r) { LABEL[r.key] = r.label; }); } catch (e) {}
  LABEL.tower = LABEL.tower || '傲慢之塔'; LABEL.rastabad = LABEL.rastabad || '拉斯塔巴德';
  var KEYS = (function () {
    var b = RB(); if (b && b.LIST) return b.LIST.map(function (x) { return x.r; });
    return ['silverknight', 'fairyforest', 'talkingisland', 'burningwillow', 'gludin', 'kent', 'windwood', 'heine', 'giran', 'dragonvalley', 'witon', 'oren', 'aden', 'tower', 'rastabad'];
  })();
  var labelOf = function (k) { var b = RB(); if (b && b.BY && b.BY[k] && b.BY[k].label) return b.BY[k].label; return LABEL[k] || k; };

  // ── 這張地圖算哪個地區（不算的回 null）──
  var huntRegion = function (mapId) {
    if (!mapId) return null;
    var b = RB();
    if (b && b.okMap && b.regionOf) { try { return b.okMap(mapId) ? b.regionOf(mapId) : null; } catch (e) { return null; } }
    if (/^town_|^afk_|^rift|training/.test(mapId)) return null;
    try { var k = typeof mapRegionOf === 'function' ? mapRegionOf(mapId) : null; return KEYS.indexOf(k) >= 0 ? k : null; } catch (e) { return null; }
  };
  // 12-02 效能：每一下傷害都會問一次所在地區（每秒上百次，每次要掃過全部地圖清單）→ 同一張圖 5 秒內記住答案
  var prMap = null, prVal = null, prAt = -1e9;
  var placeRegion = function (mapId) {   // 商店與出怪看的「你在哪個地區」（城鎮也算）
    try {
      var tk = (typeof state !== 'undefined' && state && Number(state.ticks)) || 0;
      if (mapId === prMap && tk >= prAt && tk - prAt < 50) return prVal;
      var k = typeof mapRegionOf === 'function' ? mapRegionOf(mapId) : null; k = KEYS.indexOf(k) >= 0 ? k : null;
      prMap = mapId; prVal = k; prAt = tk; return k;
    } catch (e) { return null; }
  };
  var curMap = function () { return (typeof mapState !== 'undefined' && mapState) ? mapState.current : null; };

  // ── 存檔（角色上）──
  var store = function (p) {
    p = p || P(); if (!p) return { r: {}, chief: null };
    if (!p.afkVil || typeof p.afkVil !== 'object') p.afkVil = { r: {}, chief: null };
    if (!p.afkVil.r || typeof p.afkVil.r !== 'object') p.afkVil.r = {};
    return p.afkVil;
  };
  var reg = function (k, p) { var s = store(p).r; return s[k] || (s[k] = { rep: 0, k: 0, b: 0, last: 0, dec: 0 }); };
  var repOf = function (k, p) { var s = store(p).r[k]; return s ? Math.max(0, Math.min(CFG.cap, Number(s.rep) || 0)) : 0; };

  // 村長：聲望最高的地區（> 0），同分維持原本的
  var chiefOf = function (p) {
    var s = store(p), best = null, bv = 0;
    KEYS.forEach(function (k) { var v = repOf(k, p); if (v > bv) { bv = v; best = k; } });
    if (best && s.chief && s.chief !== best && repOf(s.chief, p) >= bv) best = s.chief;
    return best;
  };
  var syncChief = function (quiet) {
    var p = P(); if (!p) return null;
    var s = store(p), c = chiefOf(p);
    if (c !== s.chief) {
      var old = s.chief; s.chief = c;
      if (!quiet && c) logSys('<span class="font-bold" style="color:#fcd34d">🏘 ' + esc(labelOf(c)) + '的居民推舉你為村長！</span>' + (old ? '（原本是' + esc(labelOf(old)) + '）' : ''));
    }
    return c;
  };
  var gapOf = function (k, p) {
    var c = chiefOf(p); if (!c || c === k) return 0;
    var g = (repOf(c, p) - repOf(k, p)) / CFG.cap;
    return Math.max(0, Math.min(CFG.gapMax, Math.floor(g * 10 + 1e-9) / 10));
  };

  // ── 村長俸祿（玩家 2026-11-03 04:25）：當村長期間每 5 小時（現實時間）給龍之鑽石 1,000，離線也算；一次最多補 7 天 ──
  var STIPEND = { every: 5 * 3600 * 1000, dia: 1000, maxN: 34 };
  var stipend = function (now) {
    var p = P(); if (!p || classic(p) || !on()) return;
    now = now || Date.now();
    var s = store(p);
    if (!s.chief) { s.stipAt = null; return; }
    if (!s.stipAt) { s.stipAt = now; return; }
    var n = Math.floor((now - s.stipAt) / STIPEND.every); if (n <= 0) return;
    var give = Math.min(n, STIPEND.maxN) * STIPEND.dia, ok = false;
    try { ok = !!(W.pandoraAdjustSharedDiamonds(give) || {}).ok; } catch (e) {}
    if (!ok) return;
    s.stipAt += n * STIPEND.every;
    try { if (typeof logSys === 'function') logSys('<span class="text-amber-300 font-bold">王都送來村長的俸祿：龍之鑽石 ' + give.toLocaleString() + '。</span>'); } catch (e) {}
    try { saveGame(); } catch (e) {}
  };

  // ── 下降：連續 4 小時沒打 −5 ──
  var decayAll = function (now) {
    var p = P(); if (!p) return;
    now = now || Date.now(); var changed = false;
    var chief = store(p).chief;
    KEYS.forEach(function (k) {
      var s = store(p).r[k]; if (!s || !(s.rep > 0)) return;
      if (k === chief) { s.dec = now; return; }   // 2026-11-03：村長地區的聲望不會下降（之後不是村長了，從那時起重新計 4 小時）
      var anchor = Math.max(Number(s.last) || 0, Number(s.dec) || 0); if (!anchor) { s.dec = now; return; }
      var n = Math.floor((now - anchor) / CFG.decayMs); if (n <= 0) return;
      s.rep = Math.max(0, (Number(s.rep) || 0) - CFG.decay * n); s.dec = anchor + n * CFG.decayMs; changed = true;
    });
    if (changed) syncChief(false);
  };

  // ── 打倒怪物 ──
  var onKill = function (m) {
    if (!act() || !m) return;
    var k = huntRegion(curMap()); if (!k) return;
    var s = reg(k), now = Date.now();
    s.last = now;
    if (m._rbBoss && m._afkRb === k && !m._rbSwarmCopy) { s.b = (Number(s.b) || 0) + 1; while (s.b >= CFG.bossPer) { s.b -= CFG.bossPer; if (s.rep < CFG.cap) s.rep++; } }
    else if (!m._rbBoss) { s.k = (Number(s.k) || 0) + 1; while (s.k >= CFG.killPer) { s.k -= CFG.killPer; if (s.rep < CFG.cap) s.rep++; } }
    syncChief(false);
  };
  (function () { var X = W.__afkProc; if (X && X.on) X.on('kill', onKill); })();

  var chiefHere = function () { var p = P(); if (!act()) return false; var c = store(p).chief; return !!(c && placeRegion(curMap()) === c); };

  // ── 村長：對一般怪 +20% ──
  var hooked = false, hookC = function () {
    var C = W.AFK_CARD_COMBAT; if (hooked || !C || typeof C.damage !== 'function') return; hooked = true;
    var o = C.damage;
    C.damage = function (actor, target, amount, opt) {
      var v = o.apply(this, arguments);
      try { if (v > 0 && target && !target.boss && actor && actor.cls && !(opt && (opt.reflection || opt.redirected)) && chiefHere()) v = Math.floor(v * (1 + CFG.chiefDmg)); } catch (e) {}
      return v;
    };
  };
  hookC(); W.addEventListener('load', hookC);
  // ── 村長：出怪變慢（等待時間 ×2；核心補丁讀 window.__afkSpawnDelayAdj）──
  (function () {
    var o = W.__afkSpawnDelayAdj;
    W.__afkSpawnDelayAdj = function (d) { var v = typeof o === 'function' ? o(d) : d; try { if (chiefHere()) v = Math.round(v * CFG.spawnSlow); } catch (e) {} return v; };
  })();
  // ── 村長：商店再 5 折 ──
  wrapG('shopPrice', function (o) { return function (base) { var v = o.apply(this, arguments); try { if (chiefHere()) v = Math.floor(v * CFG.shop); } catch (e) {} return v; }; });
  // ── 懸殊：地區霸主出現率 ──
  W.__afkRbRateAdd = function (r) { if (!act()) return 0; var g = gapOf(r); return g > 0 ? Math.round(g * 10) * CFG.rbPerStep : 0; };
  // ── 懸殊：一般怪 HP、傷害、命中、魔防 ──
  var gapHere = function () { if (!act()) return 0; var k = huntRegion(curMap()); return k ? gapOf(k) : 0; };
  var scaleMob = function (m, f) {
    if (!m || m.boss || m._train || !(Number(m.hp) > 0)) return;
    var f0 = Number(m._afkVilF) || 1; if (Math.abs(f0 - f) < 1e-9) return;
    var hp0 = Number(m.hp), cur = Number(m.curHp) || 0, nh = Math.max(1, Math.round(hp0 / f0 * f));
    m.hp = nh; if (cur > 0) m.curHp = Math.max(1, Math.min(nh, Math.round(cur / hp0 * nh)));
    ['hit', 'mr'].forEach(function (key) { if (typeof m[key] === 'number') m[key] = Math.round(m[key] / f0 * f); });
    m._afkVilF = f;
  };
  var lastDecay = 0;
  wrapG('tick', function (o) {
    return function () {
      var r = o.apply(this, arguments);
      try {
        if (!act()) return r;
        var now = Date.now(); if (now - lastDecay > 60000) { lastDecay = now; decayAll(now); stipend(now); }
        if (typeof mapState === 'undefined' || !mapState || !mapState.mobs) return r;
        var f = 1 + gapHere();
        for (var i = 0; i < mapState.mobs.length; i++) { var m = mapState.mobs[i]; if (m && !m._dead && m.curHp > 0) scaleMob(m, f); }
      } catch (e) {}
      return r;
    };
  });
  if (typeof W.__afkTaken === 'function') {
    var oT = W.__afkTaken;
    W.__afkTaken = function (ent, dmg, mob, kind) {
      var v = oT.apply(this, arguments);
      try { if (v > 0 && mob && !mob.boss && act()) { var f = Number(mob._afkVilF) || 1; if (f > 1) v = v * f; } } catch (e) {}
      return v;
    };
  }

  // ── 隱藏稱號（隱藏規則）──
  var TITLES = [
    { id: 'politics', n: '政治手腕', c: '#fcd34d' },
    { id: 'history', n: '知曉歷史', c: '#93c5fd' },
    { id: 'reborn', n: '轉生者', c: '#f0abfc' }
  ];
  // 持有城堡數：每次都要讀整份血盟存檔（localStorage 幾十 KB），能力列每次重畫都會問（稱號）→ 1 秒內重用（換了 held 函式就重算）
  var heldMemo = { fn: null, t: 0, n: 0 };
  var heldN = function () {
    try {
      var c = W.__afkCastleWar; if (!c || !c.held) return 0;
      var t = Date.now();
      if (heldMemo.fn === c.held && t - heldMemo.t < 1000 && t >= heldMemo.t) return heldMemo.n;
      var n = c.held().length; heldMemo = { fn: c.held, t: t, n: n }; return n;
    } catch (e) { return 0; }
  };
  var historyDone = function (p) {
    var SC = W.__afkSpecialCollection; if (!SC || !SC.progress) return false;
    var pr = SC.progress(p), st = pr.find(function (x) { return x.k === 'story'; }), q = pr.find(function (x) { return x.k === 'quest'; });
    return !!(st && q && st.b > 0 && q.b > 0 && st.a >= st.b && q.a >= q.b);
  };
  var has = function (id, p) {
    p = p || P(); if (!p || classic(p)) return false;
    if (id === 'reborn') return Number(p.rebirth) > 0;
    if (id === 'politics') return on() && heldN() >= 7 && !!chiefOf(p);
    if (id === 'history') { try { return historyDone(p); } catch (e) { return false; } }
    return false;
  };
  var titleList = function (p) { return TITLES.filter(function (t) { return has(t.id, p); }); };
  W.__afkTitles = {
    TITLES: TITLES, has: has, list: titleList,
    guardCount: function (p) { return hidden() ? titleList(p).length : 0; }   // 亞丁城多招的聖十字近衛（隱藏規則）
  };

  // ── 王都傳令 米恩（每個村莊）──
  var NPC_ID = 'npc_afk_mien', NPC_N = '米恩', NPC_T = '王都傳令';
  var css = function () {
    if (document.getElementById('afk-vil-css')) return;
    var st = document.createElement('style'); st.id = 'afk-vil-css';
    st.textContent = '.afk-vil{font-size:14px;color:#e2e8f0}.afk-vil .vn{color:#a39a8e;font-size:12.5px;margin:4px 0 8px;line-height:1.5}'
      + '.afk-vil table{width:100%;border-collapse:collapse}.afk-vil th,.afk-vil td{padding:5px 6px;border-bottom:1px solid #334155;text-align:left;font-variant-numeric:tabular-nums}'
      + '.afk-vil th{color:#fde68a;font-size:12.5px;font-weight:700}.afk-vil tr.chief td{color:#fde68a;background:rgba(234,179,8,.08)}.afk-vil .bar{display:inline-block;width:64px;height:6px;border-radius:3px;background:#334155;overflow:hidden;vertical-align:middle;margin-left:6px}'
      + '.afk-vil .bar i{display:block;height:100%;background:#f59e0b}.afk-vil .gap{color:#fca5a5}.afk-vil .sm{color:#94a3b8;font-size:12px}'
      + '@media (max-width:640px){.afk-vil th.hm,.afk-vil td.hm{display:none}.afk-vil .bar{width:40px}}';
    document.head.appendChild(st);
  };
  var hm = function (ms) { if (!(ms > 0)) return '—'; var h = Math.floor(ms / 3600000), m = Math.ceil((ms % 3600000) / 60000); if (m === 60) { h++; m = 0; } return (h ? h + ' 小時 ' : '') + m + ' 分'; };
  var tableHtml = function (p) {
    var s = store(p), c = chiefOf(p), now = Date.now();
    var rows = KEYS.map(function (k) {
      var x = s.r[k] || { rep: 0, k: 0, b: 0 }, rep = repOf(k, p), g = gapOf(k, p), anchor = Math.max(Number(x.last) || 0, Number(x.dec) || 0);
      var next = rep > 0 && anchor ? anchor + CFG.decayMs - now : 0;
      return '<tr class="' + (k === c ? 'chief' : '') + '"><td>' + (k === c ? '🏘 ' : '') + esc(labelOf(k)) + '</td>'
        + '<td>' + rep + '<span class="bar"><i style="width:' + (rep / CFG.cap * 100).toFixed(1) + '%"></i></span></td>'
        + '<td class="hm sm">' + (Number(x.k) || 0) + '／' + CFG.killPer + '・霸主 ' + (Number(x.b) || 0) + '／' + CFG.bossPer + '</td>'
        + '<td class="sm">' + (k === c ? '村長' : g > 0 ? '<span class="gap">懸殊 ' + Math.round(g * 100) + '%：怪 +' + Math.round(g * 100) + '%、霸主 +' + Math.round(g * 10 * CFG.rbPerStep * 100) + '%</span>' : '—') + '</td>'
        + '<td class="hm sm">' + (k === c ? '不會下降' : rep > 0 ? hm(next) : '—') + '</td></tr>';
    }).join('');
    return '<table><thead><tr><th>地區</th><th>聲望</th><th class="hm">下一點</th><th>狀態</th><th class="hm">下次下降</th></tr></thead><tbody>' + rows + '</tbody></table>';
  };
  var noteHtml = function () {
    return '<div class="vn">在地區的野外、地監、傲慢之塔打倒 ' + CFG.killPer.toLocaleString() + ' 隻怪 +1 聲望，打倒 ' + CFG.bossPer + ' 隻該地區的霸主 +1；上限 ' + CFG.cap + '。'
      + '連續 4 小時沒有在那個地區打怪，聲望 −' + CFG.decay + '（之後每 4 小時再 −' + CFG.decay + '）；村長地區的聲望不會下降。<br>'
      + '聲望最高的地區是你的<b>村長地區</b>：對一般怪物的傷害 +20%、出怪變慢、商店再打 5 折；當村長期間每 5 小時（離線也算）王都送來龍之鑽石 ' + STIPEND.dia.toLocaleString() + '。'
      + '其他地區落後村長地區越多（每 10% 一級，最多 50%），那裡的一般怪物 HP、傷害、命中、魔防越高，地區霸主也越常出現。</div>';
  };
  var panel = function (div) {
    if (!div) return; css();
    var p = P();
    if (!p) { div.innerHTML = '<p>請先進入遊戲。</p>'; return; }
    if (classic(p)) { div.innerHTML = '<div class="afk-vil"><div class="vn">「經典模式的世界裡，王都的傳令還沒有來到這裡。」</div></div>'; return; }
    if (!on()) { div.innerHTML = '<div class="afk-vil"><div class="vn">「各地的聲望紀錄暫停中。」</div></div>'; return; }
    decayAll(); syncChief(true);
    var c = store(p).chief;
    var h = '<div class="afk-vil"><div class="vn">「王都要我記下每一位冒險者在各地的名聲。」' + (c ? '目前你是<b style="color:#fde68a">' + esc(labelOf(c)) + '</b>的村長。' : '你還沒有在任何地區累積聲望。') + '</div>'
      + noteHtml() + tableHtml(p);
    div.innerHTML = h + '</div>';
  };
  try {
    var K = W.__afkNpcKit;
    var def = { id: NPC_ID, n: NPC_N, title: NPC_T, type: 'quest', classicHide: true, d: '從王都派來的傳令官米恩，記錄每一位冒險者在各地區的聲望，也知道誰是哪個地區的村長。' };
    Object.keys(DB.towns || {}).forEach(function (t) {
      if (/_castle$|^town_rift$|^town_pride$|^town_flame_audience$|^town_elder_council$|^town_sherine$/.test(t)) return;   // Ping 11-12：席琳神殿人太多，不放米恩
      if (K && K.addNpc) K.addNpc(t, def); else { var tw = DB.towns[t]; if (tw && Array.isArray(tw.npcs) && !tw.npcs.some(function (x) { return x.id === NPC_ID; })) tw.npcs.push(def); }
    });
    if (typeof NPC_SPR_FIXED !== 'undefined' && !NPC_SPR_FIXED[NPC_ID]) NPC_SPR_FIXED[NPC_ID] = '914';
    if (K && K.hookNpc) K.hookNpc(NPC_ID, NPC_N, NPC_T, panel);
  } catch (e) { console.warn('[AFK-village] NPC', e); }

  // ── 特殊收藏：地區聲望（不算完成度）──
  wrapG('collectionOpenSpecial', function (o) {
    return function () {
      var r = o.apply(this, arguments);
      try {
        var p = P(), body = document.querySelector('#afk-special-book [data-body]');
        if (p && body && act() && !body.querySelector('#afk-vil-sec')) {
          css(); decayAll(); syncChief(true); stipend();
          var c = store(p).chief, got = KEYS.filter(function (k) { return repOf(k, p) > 0; }).length;
          var d = document.createElement('details'); d.className = 'afk-sc-sec'; d.id = 'afk-vil-sec';
          d.innerHTML = '<summary><b>🏘 地區聲望</b><span class="afk-sc-cnt">' + (c ? '村長：' + esc(labelOf(c)) : got + '／' + KEYS.length + ' 個地區') + '</span></summary>'
            + '<div class="afk-sc-body afk-vil">' + noteHtml() + tableHtml(p) + '</div>';
          body.appendChild(d);
        }
      } catch (e) { console.warn('[AFK-village] collection', e); }
      return r;
    };
  });

  W.__afkVillage = { on: on, CFG: CFG, STIPEND: STIPEND, stipend: stipend, KEYS: KEYS, labelOf: labelOf, store: store, reg: reg, repOf: repOf, chiefOf: chiefOf, syncChief: syncChief, gapOf: gapOf,
    decayAll: decayAll, onKill: onKill, huntRegion: huntRegion, chiefHere: chiefHere, scaleMob: scaleMob, panel: panel, NPC_ID: NPC_ID };
})();

}catch(e){try{console.error("[pack] afk-village.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-starroad.js */
/* ============================================================================
 * afk-starroad.js — 副本「星途遠征」與「星辰藥水」（玩家 2026-11-02 18:08 提出、18:24 確認；外掛開關 starroad，預設開；經典模式沒有）
 *
 *   入口：席琳神殿的 NPC「喬斯達」。一般／瘋狂席琳／夢域鏡三個世界每天各 5 次（進場就算一次，每天 0 點重置；2026-11-04 改成分開算）。
 *   次元裂縫開著時是第四個世界「取回繁星之力」（11-13）：每天 1 次、血龍鑽 500；頭目吃 afk-dimrift 的裂縫倍率；通關 afkDimRift.stars +1（最多 3＝取回力量 15%）；星辰藥水上限 30。
 *   內容：10 波，每波 1 隻頭目，從「地監頭目＋地區霸主」裡隨機抽（照你的等級挑：等級 ±15 的地監頭目；地區霸主調到你的等級）。
 *         第 w 波 HP 與傷害 ×(1 ＋ 0.1 ×(w − 1))。時限 15 分鐘；你倒下、時間到或離開＝失敗。傭兵可以一起進。
 *   獎勵：打贏 10 波 → 星辰藥水 ×1；副本裡每隻頭目 1% 再掉 1 罐（頭目原本的掉落照舊）。
 *   星辰藥水：使用後得到 1 點升級點數（自己分配）。每個世界各自的使用上限：
 *     一般（含一般席琳）50 罐、瘋狂席琳 80 罐、席琳夢域鏡 110 罐（各自算，合計 240）。
 *     用掉的點數在回憶蠟燭重置配點時會一起算進可重配點數。
 *   跟原本的「純白的萬能藥」（做萬能藥的原料）是不同的道具。
 *   進場費（2026-11-03）：一般世界（含一般席琳）每個角色前 30 次只收金幣 500 萬＋席琳結晶 100（player.afkStar.disc 計數）；之後與其他世界照 afk-diacost。
 *     材料背包不夠時從倉庫補（afk-matwh）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES, L = W.__afkLore, K = W.__afkNpcKit;
  if (T && T.register) T.register({ id: 'starroad', name: '星途遠征（副本）與星辰藥水', group: '遊戲內容', seal: true,
    desc: '席琳神殿的喬斯達：三個世界每天各 5 次、10 波頭目的副本。通關得到星辰藥水（升級點數 +1；一般 50、瘋狂席琳 80、夢域鏡 110 罐，各自計算）' });
  if (T && !T.enabled('starroad')) return;
  if (!L || !K || typeof DB === 'undefined' || !DB.maps) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var esc = L.esc, sys = L.sys, clog = L.clog;
  var dayKey = function () { return Math.floor((Date.now() + 8 * 3600000) / 86400000); };
  var mobs = function () { return (typeof mapState !== 'undefined' && mapState.mobs) || []; };

  var CFG = { daily: 5, waves: 10, step: 0.10, dropRate: 0.01, timeMs: 15 * 60 * 1000, lvWin: 15, cap: { normal: 50, mad: 80, dream: 110, rift: 30 }, riftDaily: 1, riftBlood: 500, starsMax: 3 };   // Ping 11-13 17:07：次元裂縫世界「取回繁星之力」每天 1 次、通關取回力量 +5%（最多 3 次）、星辰藥水上限 30
  var WORLD_N = { normal: '一般', mad: '瘋狂席琳', dream: '席琳夢域鏡', rift: '次元裂縫' };
  var NPC_ID = 'npc_afk_josda', NPC_N = '喬斯達', NPC_T = '星途嚮導', TOWN = 'town_sherine';
  var MAP = 'afk_starroad', MAP_N = '星途遠征';
  var ITEM = 'afk_star_elixir';

  // ── 道具 ──
  L.addItem(ITEM, { n: '星辰藥水', type: 'misc', eff: 'afk_star_elixir', c: 'text-sky-200', img: 'assets/icons/items/afk_star_elixir.png', p: 0, noTrade: true, afkStarElixir: true,
    d: '星途遠征的盡頭凝結出的藥水，泛著星光的藍。喝下後得到 1 點升級點數，可以自由分配。每個世界能喝的數量不同：一般 ' + CFG.cap.normal + ' 罐、瘋狂席琳 ' + CFG.cap.mad + ' 罐、席琳夢域鏡 ' + CFG.cap.dream + ' 罐、次元裂縫 ' + CFG.cap.rift + ' 罐（各自計算）。' });

  // ── 存檔 ──
  var store = function (p) {
    p = p || P(); if (!p) return { day: 0, used: 0, clears: 0, runs: 0, pts: {} };
    if (!p.afkStar || typeof p.afkStar !== 'object') p.afkStar = { day: 0, used: 0, clears: 0, runs: 0, pts: {} };
    if (!p.afkStar.pts || typeof p.afkStar.pts !== 'object') p.afkStar.pts = {};
    if (p.afkStar.day !== dayKey()) { p.afkStar.day = dayKey(); p.afkStar.used = 0; p.afkStar.usedW = {}; }
    if (!p.afkStar.usedW || typeof p.afkStar.usedW !== 'object') p.afkStar.usedW = {};
    return p.afkStar;
  };
  // 每天 5 次，一般／瘋狂席琳／夢域鏡三個世界分開算（玩家 2026-11-04 11:41：一天最多 15 次）
  var usedToday = function (p) { p = p || P(); var s = store(p); return Number(s.usedW[worldOf(p)]) || 0; };
  var riftOn = function () { try { return !!(W.__afkDimRift && W.__afkDimRift.on()); } catch (e) { return false; } };
  var dailyOf = function (w) { return w === 'rift' ? CFG.riftDaily : CFG.daily; };
  var worldOf = function (p) { p = p || P(); if (!p) return 'normal'; if (riftOn()) return 'rift'; if (p.sherineDream && p.sherineMad) return 'dream'; if (p.sherineMad) return 'mad'; return 'normal'; };
  // 玩家 2026-11-02 19:23：面板上已經有兩項能力的基本值（出生＋配點＋萬能藥）到 200，星辰藥水就不再掉
  var STATS = ['str', 'dex', 'con', 'int', 'wis', 'cha'];
  var natural = function (p, k) { return (Number((p.base || {})[k]) || 0) + (Number((p.alloc || {})[k]) || 0) + (Number((p.panacea || {})[k]) || 0); };
  var noDrop = function (p) { p = p || P(); if (!p) return false; return STATS.filter(function (k) { return natural(p, k) >= 200; }).length >= 2; };
  var ptsTotal = function (p) { var s = store(p).pts; return (Number(s.normal) || 0) + (Number(s.mad) || 0) + (Number(s.dream) || 0) + (Number(s.rift) || 0); };

  // ── 星辰藥水：+1 升級點數 ──
  var drink = function (it) {
    var p = P(); if (!p || !it) return false;
    if (p.classicMode) { sys('<span class="text-amber-300">經典模式不能使用。</span>'); return false; }
    var w = worldOf(p), s = store(p), used = Number(s.pts[w]) || 0;
    if (used >= CFG.cap[w]) { sys('<span class="text-amber-300">在' + WORLD_N[w] + '的世界已經喝滿 ' + CFG.cap[w] + ' 罐了。</span>'); return false; }
    if ((Number(it.cnt) || 1) > 1) it.cnt = (Number(it.cnt) || 1) - 1; else p.inv.splice(p.inv.indexOf(it), 1);
    s.pts[w] = used + 1; p.bonus = (Number(p.bonus) || 0) + 1;
    sys('<span class="text-sky-200 font-bold">你喝下星辰藥水，星光流進全身——升級點數 +1。</span>（' + WORLD_N[w] + '：' + s.pts[w] + '／' + CFG.cap[w] + '）');
    try { calcStats(); renderTabs(); updateUI(); saveGame(); } catch (e) {}
    return true;
  };
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (uid) {
      var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uid; });
      if (it && it.id === ITEM && !it.lock) { drink(it); try { var left = p.inv.find(function (x) { return x.uid === uid; }); if (left && typeof openModal === 'function') openModal(left, false); else if (typeof closeModal === 'function') closeModal(); } catch (e) {} return; }
      return oUse.apply(this, arguments);
    };
    try { (0, eval)('useItem = window.useItem'); } catch (e) {}
  }
  // 回憶蠟燭：可重配點數加上喝過的藥水
  if (typeof W.startRespec === 'function') {
    var oRs = W.startRespec;
    W.startRespec = function () {
      var r = oRs.apply(this, arguments);
      try { var n = ptsTotal(P()); if (n > 0) (0, eval)('if (_respec && !_respec.afkStar) { _respec.pts += ' + n + '; _respec.afkStar = true; }'); } catch (e) {}
      return r;
    };
    try { (0, eval)('startRespec = window.startRespec'); } catch (e) {}
  }

  // ── 頭目名單 ──
  var dungeonMaps = function () { try { return ((MAP_CATEGORIES || {}).dungeon || []).map(function (m) { return m.v; }); } catch (e) { return []; } };
  var DPOOL = null;
  var dungeonBosses = function () {
    if (DPOOL) return DPOOL;
    var seen = {}; DPOOL = [];
    dungeonMaps().forEach(function (v) { (DB.maps[v] || []).forEach(function (id) { var m = DB.mobs[id]; if (m && m.boss && !seen[id] && !m.afkTtmi && !m.questOnly) { seen[id] = 1; DPOOL.push(id); } }); });
    return DPOOL;
  };
  var REF = 65;
  var scaleRb = function (base, Lv) {   // 照 afk-region-boss 的公式
    var k = Lv / REF, m = JSON.parse(JSON.stringify(base));
    m.lv = Lv; m.hp = Math.max(1, Math.round(base.hp * Math.pow(k, 2.5)));
    if (Array.isArray(base.dmg)) m.dmg = [base.dmg[0], Math.max(2, Math.round(base.dmg[1] * k))];
    m.db = Math.max(0, Math.round((base.db || 0) * Math.pow(k, 1.3))); m.hit = Math.round((base.hit || 0) * k); m.ac = Math.round((base.ac || 0) * k); m.mr = Math.round((base.mr || 0) * k);
    ['mag', 'mag2'].forEach(function (f) { var s = m[f]; if (!s) return; if (Array.isArray(s.dmg)) { s.dmg = [s.dmg[0], Math.max(2, Math.round(s.dmg[1] * k))]; s.db = Math.round((s.db || 0) * Math.pow(k, 1.3)); } });
    return m;
  };
  var pickBoss = function (p) {
    var lv = Math.min(120, Math.max(18, Number(p.lv) || 1)), RB = W.__afkRegionBoss;
    var dl = dungeonBosses().filter(function (id) { var x = Number(DB.mobs[id].lv) || 1; return Math.abs(x - lv) <= CFG.lvWin; });
    if (dl.length < 4) dl = dungeonBosses().slice().sort(function (a, b) { return Math.abs((DB.mobs[a].lv || 1) - lv) - Math.abs((DB.mobs[b].lv || 1) - lv); }).slice(0, 6);
    var rl = RB && RB.LIST ? RB.LIST.map(function (b) { return b.id; }).filter(function (id) { return !!DB.mobs[id]; }) : [];
    var all = dl.map(function (id) { return { id: id, rb: false }; }).concat(rl.map(function (id) { return { id: id, rb: true }; }));
    if (!all.length) return null;
    var c = all[Math.floor(Math.random() * all.length)];
    return { id: c.id, base: c.rb ? scaleRb(DB.mobs[c.id], lv) : DB.mobs[c.id] };
  };

  // ── 地圖 ──
  DB.maps[MAP] = dungeonBosses().slice(0, 1);
  try { W.__afkNoOfflineMaps = (W.__afkNoOfflineMaps || []).concat([MAP]); } catch (e) {}
  try { SPECIAL_AREA_BG[MAP] = 'assets/area/地監深層.jpg'; } catch (e) {}
  try { if (typeof MAP_DESC !== 'undefined' && !MAP_DESC[MAP]) MAP_DESC[MAP] = '喬斯達打開的星之通道。十道星門後面，各站著一名從各地召來的頭目。'; } catch (e) {}
  try { if (typeof SANCTUARY_MAP_NAMES !== 'undefined') SANCTUARY_MAP_NAMES[MAP] = MAP_N; } catch (e) {}

  var run = null, lastMap = null, leaving = false;
  // 2026-11-03：一般世界（含一般席琳）每個角色前 DISC.n 次進場只收金幣 500 萬＋席琳結晶 100（不收龍鑽）；之後照原價
  var DISC = { n: 30, gold: 5000000, crystal: 100 };
  var discLeft = function (p) { p = p || P(); if (!p || worldOf(p) !== 'normal') return 0; return Math.max(0, DISC.n - (Number(store(p).disc) || 0)); };
  var costOf = function (p) {
    var DC = W.__afkDiaCost, noFee = !!W.__afkTestNoFee;
    if (worldOf(p) === 'rift') return { disc: false, dia: 0, gold: 0, crystal: 0, dream: 0, blood: noFee ? 0 : CFG.riftBlood };   // 裂縫裡的花費一律用血龍鑽
    if (discLeft(p) > 0) return { disc: true, dia: 0, gold: noFee ? 0 : DISC.gold, crystal: noFee ? 0 : DISC.crystal, dream: 0 };
    return { disc: false, dia: DC ? DC.COST.starroad : 0, gold: 0, crystal: (DC && !noFee) ? DC.COST.starroadCrystal : 0, dream: (DC && !noFee && worldOf(p) === 'dream') ? DREAM_CRY : 0 };
  };
  var costTxt = function (c) {
    var DC = W.__afkDiaCost, a = [];
    if (c.dia && DC) a.push(DC.txt(c.dia));
    if (c.gold) a.push('金幣 ' + c.gold.toLocaleString());
    if (c.crystal) a.push('席琳結晶 ' + c.crystal.toLocaleString());
    if (c.dream) a.push('夢艷結晶 ' + c.dream.toLocaleString());
    if (c.blood) a.push('血龍鑽 ' + c.blood.toLocaleString());
    return a.join('＋') || '免費';
  };
  var canEnter = function () {
    var p = P(); if (!p) return '請先進入遊戲。';
    if (p.classicMode) return '經典模式沒有星途遠征。';
    var dl = dailyOf(worldOf(p)); if (usedToday(p) >= dl) return '在' + WORLD_N[worldOf(p)] + '的世界，今天的 ' + dl + ' 次已經用完，明天再來。';
    var DC = W.__afkDiaCost, c = costOf(p), miss = null;
    var add = function (t) { miss = (miss ? miss + '；' : '') + t; };
    if (c.dia && DC) miss = DC.check(c.dia);
    var g = Math.floor(Number(p.gold) || 0); if (c.gold && g < c.gold) add('金幣還差 ' + (c.gold - g).toLocaleString() + '（需要 ' + c.gold.toLocaleString() + '）');
    var cr = cnt('sherine_crystal'); if (cr < c.crystal) add('席琳結晶還差 ' + (c.crystal - cr).toLocaleString() + '（需要 ' + c.crystal.toLocaleString() + '）');
    var bh = cnt('afk_blood_dia'); if (bh < (c.blood || 0)) add('血龍鑽還差 ' + (c.blood - bh).toLocaleString() + '（需要 ' + c.blood.toLocaleString() + '）');
    var dh = cnt('afk_dream_crystal'); if (dh < c.dream) add('夢艷結晶還差 ' + (c.dream - dh).toLocaleString() + '（需要 ' + c.dream.toLocaleString() + '）');
    if (miss) return '進場要' + costTxt(c) + '：' + miss + '。';
    return null;
  };
  var DREAM_CRY = 1000;
  var MW = function () { var m = W.__afkMatWh; return m && m.on() ? m : null; };
  // 持有數＝背包＋倉庫（倉庫補足開關 matwh）；扣的時候背包不夠先從倉庫拿
  var cnt = function (id) { var m = MW(); if (m) return m.total(id); var p = P(); return p ? (p.inv || []).reduce(function (a, i) { return a + (i && i.id === id && !i.lock ? Math.max(1, Math.floor(Number(i.cnt) || 1)) : 0); }, 0) : 0; };
  var takeId = function (id, n) { if (!(n > 0)) return true; var m = MW(); if (m && !m.pull(id, n)) return false; var p = P(); for (var j = p.inv.length - 1; j >= 0 && n > 0; j--) { var it = p.inv[j]; if (!it || it.id !== id || it.lock) continue; var c = Math.max(1, Math.floor(Number(it.cnt) || 1)), u = Math.min(c, n); n -= u; if (c - u <= 0) p.inv.splice(j, 1); else it.cnt = c - u; } return n <= 0; };
  var crys = function () { return cnt('sherine_crystal'); };
  var matTxt = function (id) { var m = MW(); return m ? m.txt(id) : cnt(id).toLocaleString(); };
  var enter = function () {
    var p = P(), why = canEnter(); if (why) { sys('<span class="text-amber-300">' + esc(NPC_N) + '：' + esc(why) + '</span>'); return false; }
    if (typeof mercenaryRoleBattleBlocked === 'function' && mercenaryRoleBattleBlocked(MAP)) return false;
    try { if (typeof closeNpcInteraction === 'function') closeNpcInteraction(); } catch (e) {}
    try { if (typeof closeWarehouseWindow === 'function') closeWarehouseWindow(); } catch (e) {}
    try { if (typeof saveSiegeBossHp === 'function') saveSiegeBossHp(); } catch (e) {}
    var c = costOf(p), DCx = W.__afkDiaCost;
    if (!takeId('sherine_crystal', c.crystal) || !takeId('afk_dream_crystal', c.dream) || !takeId('afk_blood_dia', c.blood || 0)) { sys('<span class="text-amber-300">倉庫暫時無法取出材料，沒有進場。</span>'); return false; }
    if (c.dia && DCx && !DCx.pay(c.dia)) { if (c.crystal) gainItem('sherine_crystal', c.crystal, true, true); if (c.dream) gainItem('afk_dream_crystal', c.dream, true, true); sys('<span class="text-amber-300">龍之鑽石帳戶暫時無法寫入，沒有進場。</span>'); return false; }
    if (c.gold) p.gold = Math.max(0, Math.floor(Number(p.gold) || 0) - c.gold);
    if (c.disc) store(p).disc = (Number(store(p).disc) || 0) + 1;
    var s = store(p); s.runW = worldOf(p); s.used++; s.usedW[worldOf(p)] = (Number(s.usedW[worldOf(p)]) || 0) + 1; s.runs = (Number(s.runs) || 0) + 1;
    mapState.current = MAP; p.lastBattleMap = MAP;
    mapState.mobs = [null, null, null, null, null]; mapState.spawnAt = [null, null, null, null, null];
    mapState.targetIdx = -1; mapState.forceBoss = false;
    run = { wave: 1, pending: true, done: false, until: Date.now() + CFG.timeMs };
    s.run = run;   // 存進角色：換角色再回來、重新整理都接得上（玩家 2026-11-05「打星圖切去看其他角色，再回來就停住」）
    lastMap = MAP;
    sys('<span class="font-bold" style="color:#7dd3fc">喬斯達揮動星盤，你踏上了星之通道——第 1／' + CFG.waves + ' 道星門。（今天第 ' + usedToday(p) + '／' + dailyOf(worldOf(p)) + ' 次）</span>');
    try { if (typeof _vfxClearAll === 'function') _vfxClearAll(); } catch (e) {}
    try {
      var mapPanel = document.getElementById('town-view').parentElement;
      document.getElementById('battle-view').classList.remove('hidden');
      document.getElementById('combat-log-panel').classList.remove('hidden');
      document.getElementById('town-view').classList.add('hidden');
      document.getElementById('town-view').classList.remove('flex');
      mapPanel.classList.remove('flex-1', 'overflow-hidden');
    } catch (e) {}
    try { if (typeof applyAreaBackground === 'function') applyAreaBackground(); } catch (e) {}
    try { renderMobs(); syncMapSelectors(); updateUI(); renderTabs(true); saveGame(); } catch (e) {}
    return true;
  };
  var leave = function (msg) {
    var t0 = run; run = null;
    try { var ps = P(); if (ps && ps.afkStar) delete ps.afkStar.run; } catch (e) {}
    if (msg) sys(msg);
    setTimeout(function () { try { if (mapState.current === MAP && run === null) { setMapSelectors(TOWN); changeMap(true); try { saveGame(); } catch (e) {} } } catch (e) {} }, 1500);
    return t0;
  };
  var victory = function () {
    var p = P(), s = store(p);
    s.clears = (Number(s.clears) || 0) + 1;
    if (s.runW === 'rift') { var dr = p.afkDimRift || (p.afkDimRift = {}); if ((Number(dr.stars) || 0) < CFG.starsMax) { dr.stars = (Number(dr.stars) || 0) + 1; sys('<span class="font-bold" style="color:#f0abfc">✨ 取回繁星之力（' + dr.stars + '／' + CFG.starsMax + '）：星光回到你身上，次元裂縫裡的取回力量 +5%。</span>'); try { calcStats(); } catch (e) {} } }
    if (noDrop(p)) { leave('<span class="text-yellow-300 font-bold">🏆 第 ' + CFG.waves + ' 道星門關上了。</span>喬斯達看了看你：「你的身體已經裝不下更多星光了。」（兩項能力的基本值已經到 200，不再給星辰藥水）'); return; }
    gainItem(ITEM, 1, true, true);
    leave('<span class="text-yellow-300 font-bold">🏆 第 ' + CFG.waves + ' 道星門關上了。喬斯達的星盤亮起：你得到星辰藥水 ×1。</span>');
  };

  // ── 出怪：一次一隻頭目（中間那格）──
  if (typeof W.spawnMob === 'function') {
    var oSpawn = W.spawnMob;
    W.spawnMob = function (idx) {
      if (mapState.current === MAP) {
        var keep = function () { if (!mapState.mobs[idx] || mapState.mobs[idx]._dead) mapState.mobs[idx] = null; };
        if (!run || run.done || !run.pending || idx !== 1) return keep();
        var p = P(), pk = p && pickBoss(p); if (!pk) return keep();
        var m = L.boss.place(idx, pk.base, { mobId: pk.id, _starRun: true, _starWave: run.wave, noAutoTeleport: true, noCharm: true });   // 勾「迴避頭目」不會用瞬移卷軸把星門頭目甩掉（甩掉就等不到下一道門）
        var mult = 1 + CFG.step * (run.wave - 1);
        m.hp = Math.max(1, Math.round(m.hp * mult)); m.curHp = m.hp;
        if (Array.isArray(m.dmg)) m.dmg = [m.dmg[0], Math.max(2, Math.round(m.dmg[1] * mult))];
        m.db = Math.round((Number(m.db) || 0) * mult);
        run.pending = false;
        clog('<span class="font-bold" style="color:#7dd3fc">【星門 ' + run.wave + '／' + CFG.waves + '】</span>' + esc(m.n) + ' 從星門裡走了出來。', 'enemy');
        try { if (typeof vfxBossEntrance === 'function' && !S().ff) vfxBossEntrance(m); } catch (e) {}
        try { if (!S().ff) renderMobs(); } catch (e) {}
        return;
      }
      return oSpawn.apply(this, arguments);
    };
  }
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = mobs()[idx];
      var r = oKill.apply(this, arguments);
      try {
        if (m && m._dead && m._starRun && !m._starDone && run && mapState.current === MAP) {
          m._starDone = true;
          if (!noDrop() && Math.random() < CFG.dropRate) { gainItem(ITEM, 1, true, true); sys('<span class="text-sky-200 font-bold">' + esc(m.n) + ' 身上掉出了星辰藥水！</span>'); }
          if (run.wave >= CFG.waves) { run.done = true; victory(); }
          else { run.wave++; run.pending = true; sys('<span style="color:#7dd3fc">第 ' + run.wave + '／' + CFG.waves + ' 道星門打開了。</span>'); }
        }
      } catch (e) { console.warn('[AFK-starroad] kill', e); }
      return r;
    };
  }
  // ── 時限、倒下、離開 ──
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var r = oTick.apply(this, arguments);
      try {
        var cur = mapState.current;
        if (cur !== lastMap) { if (lastMap === MAP && run) run = null; lastMap = cur; }
        var pc = P();
        if (run && pc && pc.afkStar && pc.afkStar.run !== run) run = null;   // 換了角色：這趟是別的角色的
        if (!run && cur === MAP && pc && !pc.dead) {   // 在星之通道裡卻沒有進行中的這一趟（換角色回來、重新整理）→ 接回存著的那一趟，沒有就送回村莊
          var sr = pc.afkStar && pc.afkStar.run;
          if (sr && !sr.done && Number(sr.until) > Date.now() && Number(sr.wave) >= 1) { run = sr; run.pending = !mobs().some(function (x) { return x && x._starRun && !x._dead; }); }
          else if (!leaving) { leaving = true; leave('<span class="text-amber-300">星之通道已經關閉，你回到了席琳神殿。</span>'); setTimeout(function () { leaving = false; }, 2000); }
        }
        if (run && cur === MAP && !run.done && !run.pending && !mobs().some(function (x) { return x && x._starRun && !x._dead; })) run.pending = true;   // 頭目沒有倒下就不見了（被甩掉、被清場）→ 同一道門重新開
        if (run && cur === MAP && !run.done) {
          var p = P();
          if (p && p.dead) leave('<span class="text-red-400">你在星之通道裡倒下了，這次遠征失敗。</span>');
          else if (Date.now() > run.until) leave('<span class="text-red-400">星之通道開始崩塌——時間到，這次遠征失敗。</span>');
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('tick = window.tick'); } catch (e) {}
  }

  // ── 喬斯達 ──
  var paint = function (div) {
    var box = div.querySelector('#afk-star-josda'); if (!box) return;
    var p = P(); if (!p) return;
    var s = store(p), why = canEnter(), w = worldOf(p);
    var h = '<div class="ax-h">星途遠征</div><div class="ax-note" style="color:#bae6fd">「我的力量有限——在' + ({ normal: '這個世界', mad: '瘋狂席琳的世界', dream: '席琳夢域鏡', rift: '次元裂縫' }[w]) + '，我只能為你開啟 ' + CFG.cap[w] + ' 次星門。」（已開啟 ' + (Number(s.pts[w]) || 0) + ' 次）</div>'
      + '<div class="ax-note">穿過 ' + CFG.waves + ' 道星門，每道門後是一名頭目（地監頭目或地區霸主，照你的等級挑選；越後面越強）。打贏 ' + CFG.waves + ' 道門得到星辰藥水 ×1，副本裡每名頭目另有 1% 掉 1 罐。有兩項能力的基本值（出生＋配點＋萬能藥）到 200 之後就不再掉。'
      + '一般、瘋狂席琳、夢域鏡三個世界每天各 ' + CFG.daily + ' 次，次元裂縫每天 ' + CFG.riftDaily + ' 次（進場就算），時限 15 分鐘；倒下、時間到或離開就失敗。傭兵可以一起進。</div>'
      + (w === 'rift' ? '<div class="ax-note" style="color:#f0abfc">次元裂縫：「取回繁星之力」——頭目照次元裂縫的強度。通關一次，次元裂縫裡的取回力量 +5%，最多 ' + CFG.starsMax + ' 次（目前 ' + Math.min(CFG.starsMax, Number(p.afkDimRift && p.afkDimRift.stars) || 0) + '／' + CFG.starsMax + '）；拿滿後只有一般報酬。</div>' : '')
      + '<div class="ax-note">今天（' + WORLD_N[w] + '）：' + usedToday(p) + '／' + CFG.daily + ' 次　通關 ' + (Number(s.clears) || 0) + ' 次</div>'
      + '<div class="ax-note">進場費用：' + costTxt(costOf(p)) + (w === 'normal' ? '（一般世界前 ' + DISC.n + ' 次只要金幣 ' + DISC.gold.toLocaleString() + '＋席琳結晶 ' + DISC.crystal + '，還剩 ' + discLeft(p) + ' 次）' : '') + '　持有席琳結晶 ' + matTxt('sherine_crystal') + (w === 'dream' ? '、夢艷結晶 ' + matTxt('afk_dream_crystal') : '') + '</div>'
      + '<div class="ax-note">星辰藥水（升級點數 +1）已喝：一般 ' + (Number(s.pts.normal) || 0) + '／' + CFG.cap.normal + '、瘋狂席琳 ' + (Number(s.pts.mad) || 0) + '／' + CFG.cap.mad + '、席琳夢域鏡 ' + (Number(s.pts.dream) || 0) + '／' + CFG.cap.dream + '、次元裂縫 ' + (Number(s.pts.rift) || 0) + '／' + CFG.cap.rift + '（你現在的世界：' + WORLD_N[w] + '）</div>';
    h += K.rowHtml({ key: 'enter', name: '進入星途遠征', color: '#bae6fd', desc: '今天在這個世界還剩 ' + Math.max(0, dailyOf(w) - usedToday(p)) + ' 次。', why: why || '', btns: [['enter', '進入', !why]] }, 'data-star');
    K.repaint(box, h);
  };
  var render = function (div) {
    if (!div) return; K.css();
    div.innerHTML = '<div class="afk-ax"><div class="ax-lore">「星星排成的路，盡頭總有值得帶回來的東西。」</div></div>';
    var box = document.createElement('div'); box.className = 'afk-ax'; box.id = 'afk-star-josda'; div.appendChild(box);
    paint(div);
    if (!div.__afkStarBound) {
      div.__afkStarBound = true;
      div.addEventListener('click', function (ev) { var b = ev.target.closest('button[data-star]'); if (!b || b.disabled || !div.querySelector('#afk-star-josda')) return; if (b.getAttribute('data-star') === 'enter') enter(); });
    }
  };
  K.addNpc(TOWN, { id: NPC_ID, n: NPC_N, title: NPC_T, type: 'quest', d: '帶著星盤的旅人喬斯達，能打開通往各地頭目的星之通道——副本「星途遠征」。' });
  K.hookNpc(NPC_ID, NPC_N, NPC_T, render);

  W.__afkStarRoad = { CFG: CFG, noDrop: noDrop, MAP: MAP, ITEM: ITEM, NPC_ID: NPC_ID, store: store, worldOf: worldOf, usedToday: usedToday, ptsTotal: ptsTotal, drink: drink, enter: enter, canEnter: canEnter,
    DISC: DISC, discLeft: discLeft, dailyOf: dailyOf, costOf: costOf, run: function () { return run; }, pickBoss: pickBoss, dungeonBosses: dungeonBosses, render: render };
})();

}catch(e){try{console.error("[pack] afk-starroad.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-craftui.js */
/* ============================================================================
 * afk-craftui.js — NPC 製作配方的材料一眼看清楚（玩家 2026-11-02 19:15）
 *
 *   所有走核心 craftReqHtml 的配方（通用製作、惡魔王武器、神聖執行團、滅魔裝備…）材料改成「材料卡」：
 *     圖示＋名稱＋「持有／需要」；夠了綠色 ✓、可以從其他材料自動合成黃色、不夠紅色並寫「還差 N」；
 *     上鎖的另外註明；金幣用千分位。最後加一個總結：材料齊全／可以合成補齊／還缺幾種。
 *   滑到（點）材料卡會跳出那個道具的說明（核心的 tip-host）。
 *   只改顯示，不改任何配方與扣除規則。外掛開關 craftui（預設開）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'craftui', name: '製作配方的材料卡', group: '介面', desc: 'NPC 製作的材料改成有圖示的材料卡，持有／需要、還差幾個、可不可以合成一眼看得到' });
  var on = function () { return !T || T.enabled('craftui'); };
  // 黑市商品說明卡被其他面板蓋住（玩家 2026-11-03 04:25 回報）：說明卡一律疊在最上層
  try { var tz = document.createElement('style'); tz.id = 'afk-tipz-css'; tz.textContent = '#pandora-tooltip,.game-tooltip,.afk-tip-layer{z-index:2147483000!important}'; document.head.appendChild(tz); } catch (e) {}
  if (typeof W.craftReqHtml !== 'function') return;
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = function (n) { n = Number(n) || 0; return n.toLocaleString(); };
  var css = function () {
    if (document.getElementById('afk-craftui-css')) return;
    var st = document.createElement('style'); st.id = 'afk-craftui-css';
    st.textContent = '.afk-cr{display:flex;flex-wrap:wrap;gap:6px;align-items:stretch;margin-top:2px}'
      + '.afk-cr-chip{display:inline-flex;align-items:center;gap:6px;padding:4px 8px 4px 4px;border-radius:6px;border:1px solid #475569;background:#0f172a;font-size:13px;line-height:1.25;max-width:100%}'
      + '.afk-cr-chip img{width:26px;height:26px;object-fit:contain;image-rendering:pixelated;flex:none;background:#1e293b;border-radius:4px}'
      + '.afk-cr-chip .gi{width:26px;height:26px;display:flex;align-items:center;justify-content:center;font-size:16px;flex:none}'
      + '.afk-cr-chip .tx{display:flex;flex-direction:column;min-width:0}.afk-cr-chip .nm{color:#e2e8f0;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:12em}'
      + '.afk-cr-chip .ct{font-variant-numeric:tabular-nums;font-size:12px;color:#94a3b8}.afk-cr-chip .ct b{font-size:13px}'
      + '.afk-cr-chip.ok{border-color:#15803d}.afk-cr-chip.ok .ct b{color:#4ade80}'
      + '.afk-cr-chip.can{border-color:#b45309}.afk-cr-chip.can .ct b{color:#fbbf24}'
      + '.afk-cr-chip.no{border-color:#b91c1c}.afk-cr-chip.no .ct b{color:#f87171}'
      + '.afk-cr-chip .x{font-size:11.5px;margin-left:2px}.afk-cr-chip.ok .x{color:#4ade80}.afk-cr-chip.can .x{color:#fbbf24}.afk-cr-chip.no .x{color:#f87171}.afk-cr-chip .lk{color:#94a3b8;font-size:11px}'
      + '.afk-cr-sum{align-self:center;font-size:12.5px;font-weight:700;padding:3px 8px;border-radius:999px;white-space:nowrap}'
      + '.afk-cr-sum.ok{background:rgba(22,163,74,.18);color:#86efac}.afk-cr-sum.can{background:rgba(217,119,6,.18);color:#fcd34d}.afk-cr-sum.no{background:rgba(220,38,38,.18);color:#fca5a5}'
      + '@media (max-width:640px){.afk-cr{gap:4px}.afk-cr-chip{flex:1 1 calc(50% - 4px);min-width:0;padding:3px 6px 3px 3px}.afk-cr-chip .nm{max-width:none;white-space:normal;font-size:12.5px}.afk-cr-chip img,.afk-cr-chip .gi{width:22px;height:22px}.afk-cr-sum{flex:1 1 100%;text-align:center}}';
    document.head.appendChild(st);
  };
  var safe = function (fn, d) { try { return fn(); } catch (e) { return d; } };
  var chip = function (req) {
    var need = Number(req.cnt) || 1;
    if (req.id === 'gold') {
      var g = Number((typeof player !== 'undefined' && player && player.gold) || 0), okG = g >= need;
      return { st: okG ? 'ok' : 'no', html: '<span class="afk-cr-chip ' + (okG ? 'ok' : 'no') + '"><span class="gi">💰</span><span class="tx"><span class="nm">金幣</span><span class="ct"><b>' + fmt(g) + '</b>／' + fmt(need) + (okG ? '<span class="x">✓</span>' : '<span class="x">還差 ' + fmt(need - g) + '</span>') + '</span></span></span>' };
    }
    var d = DB.items[req.id] || { n: req.id };
    var has = safe(function () { return invCountId(req.id); }, 0);
    var st = has >= need ? 'ok' : (safe(function () { return materialObtainable(req.id, need); }, false) ? 'can' : 'no');
    var lk = has < need ? safe(function () { return lockedCountId(req.id); }, 0) : 0;
    var img = safe(function () { return getIconUrl(d); }, '');
    var x = st === 'ok' ? '✓' : st === 'can' ? '可合成' : '還差 ' + fmt(need - has);
    return { st: st, html: '<span class="afk-cr-chip ' + st + ' tip-host" data-tip-id="' + esc(req.id) + '" title="' + esc(d.n) + '">'
      + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">' : '<span class="gi">📦</span>')
      + '<span class="tx"><span class="nm">' + esc(d.n) + '</span><span class="ct"><b>' + fmt(has) + '</b>／' + fmt(need) + '<span class="x">' + x + '</span>'
      + (lk > 0 ? '<span class="lk">（另有 ' + fmt(lk) + ' 個上鎖不計）</span>' : '') + '</span></span></span>' };
  };
  var oReq = W.craftReqHtml;
  W.craftReqHtml = function (reqArr) {
    if (!on() || !Array.isArray(reqArr)) return oReq.apply(this, arguments);
    try {
      css();
      try { if (typeof RECIPE_BY_RESULT !== 'undefined' && !RECIPE_BY_RESULT && typeof buildRecipeIndex === 'function') buildRecipeIndex(); } catch (e) {}
      var cs = reqArr.map(chip), no = cs.filter(function (c) { return c.st === 'no'; }).length, can = cs.filter(function (c) { return c.st === 'can'; }).length;
      var sum = no ? '<span class="afk-cr-sum no">還缺 ' + no + ' 種材料</span>' : can ? '<span class="afk-cr-sum can">可以自動合成補齊</span>' : '<span class="afk-cr-sum ok">材料齊全</span>';
      return '<span class="afk-cr">' + cs.map(function (c) { return c.html; }).join('') + sum + '</span>';
    } catch (e) { return oReq.apply(this, arguments); }
  };
  try { (0, eval)('craftReqHtml = window.craftReqHtml'); } catch (e) {}
  W.__afkCraftUi = { on: on, chip: chip };
})();

}catch(e){try{console.error("[pack] afk-craftui.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-clanfix.js */
/* ============================================================================
 * afk-clanfix.js — 血盟資料讀不出來時自動救回（玩家 2026-11-02 22:15 回報手機出現「血盟資料無法讀取。」）
 *
 *   血盟資料（fb5_clan_state_v1）是所有角色共用的一份大字串（含 NPC 血盟名冊，可能好幾百 KB）。
 *   字串一旦壞掉（解壓失敗、被截斷），整個血盟頁、城堡、血盟增益都會失效。
 *   這裡在核心讀取失敗時：
 *     1. 先從字串裡把「你的血盟」（modes：名稱、盟主、陣營、城堡、護衛）、成員貢獻（members）、血盟經驗（xp）挖出來；
 *     2. 挖不到就用備份（每次正常讀到時，最多每分鐘備份一次這三樣，存在 fb5_clan_core_bak，很小）；
 *     3. NPC 血盟名冊壞了就重建（遊戲會自己再生成），其他照救回的資料寫回去。
 *   救回後系統訊息會說一聲；什麼都救不回才維持原本的錯誤。
 *   不改任何血盟規則。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  if (typeof W._clanReadStateResult !== 'function' || typeof W._clanWriteState !== 'function' || typeof W._clanDefaultState !== 'function') return;
  var KEY = (typeof CLAN_STATE_KEY === 'string' && CLAN_STATE_KEY) ? CLAN_STATE_KEY : 'fb5_clan_state_v1', BAK = 'fb5_clan_core_bak';
  var lsGet = function (k) { try { return typeof _lsGet === 'function' ? _lsGet(k) : localStorage.getItem(k); } catch (e) { return null; } };
  var lsSet = function (k, v) { try { if (typeof _lsSet === 'function') return _lsSet(k, v); localStorage.setItem(k, v); return true; } catch (e) { return false; } };
  var payloadOf = function () {
    var raw = lsGet(KEY); if (raw == null) return { raw: null, text: null };
    var text = raw;
    try { if (raw.slice(0, 4) === 'LZ1:') text = LZString.decompressFromUTF16(raw.slice(4)); } catch (e) { text = null; }
    if (typeof text === 'string' && typeof _saveUnwrap === 'function') { try { var u = _saveUnwrap(text); if (u && u.payload != null) text = u.payload; } catch (e) {} }
    return { raw: raw, text: typeof text === 'string' ? text : null };
  };
  // 從（可能被截斷的）JSON 文字裡把某個欄位的物件挖出來
  var dig = function (text, field) {
    var i = text.indexOf('"' + field + '":'); if (i < 0) return undefined;
    var j = i + field.length + 3; while (j < text.length && /\s/.test(text[j])) j++;
    if (text[j] !== '{') { var m = /^-?\d+(\.\d+)?/.exec(text.slice(j)); return m ? Number(m[0]) : undefined; }
    var depth = 0, inStr = false, esc = false;
    for (var k = j; k < text.length; k++) {
      var c = text[k];
      if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true; else if (c === '{') depth++; else if (c === '}') { depth--; if (depth === 0) { try { return JSON.parse(text.slice(j, k + 1)); } catch (e) { return undefined; } } }
    }
    return undefined;
  };
  var readBak = function () { try { var s = lsGet(BAK); return s ? JSON.parse(s) : null; } catch (e) { return null; } };
  var lastBak = 0, lastBakStr = '';
  var backup = function (st) {
    if (!st || Date.now() - lastBak < 60000) return;
    lastBak = Date.now();
    try { var s = JSON.stringify({ xp: st.xp || 0, modes: st.modes || {}, members: st.members || {}, at: Date.now() }); if (s !== lastBakStr && (st.modes && (st.modes.normal || st.modes.classic))) { lsSet(BAK, s); lastBakStr = s; } } catch (e) {}
  };
  var tried = false;
  var salvage = function () {
    var pl = payloadOf(), got = null, src = '';
    if (pl.text) {
      var modes = dig(pl.text, 'modes'), members = dig(pl.text, 'members'), xp = dig(pl.text, 'xp');
      if (modes && typeof modes === 'object' && (modes.normal || modes.classic)) { got = { modes: modes, members: members && typeof members === 'object' ? members : {}, xp: typeof xp === 'number' ? xp : 0 }; src = 'text'; }
    }
    if (!got) { var b = readBak(); if (b && b.modes && (b.modes.normal || b.modes.classic)) { got = b; src = 'backup'; } }
    if (!got) return null;
    var st = _clanDefaultState();
    st.xp = Math.max(0, Number(got.xp) || 0); st.modes = { normal: got.modes.normal || null, classic: got.modes.classic || null }; st.members = got.members || {};
    var ok = false; try { ok = _clanWriteState(st) !== false; } catch (e) { ok = false; }
    if (!ok) return null;
    W.__afkClanFix.last = { at: Date.now(), src: src };
    setTimeout(function () { try { if (typeof logSys === 'function') logSys('<span class="text-amber-300">血盟資料讀取失敗，已從' + (src === 'backup' ? '備份' : '原本的資料') + '救回你的血盟；其他 NPC 血盟名冊重新產生。</span>'); } catch (e) {} }, 0);
    return true;
  };
  var o = W._clanReadStateResult;
  W._clanReadStateResult = function () {
    var r = o.apply(this, arguments);
    try {
      if (r && r.ok) {
        // 壓縮字串壞到解不開時，核心會當成「沒有資料」回傳空的血盟——這種情況也從備份救
        var emptyModes = !(r.state && r.state.modes && (r.state.modes.normal || r.state.modes.classic));
        if (emptyModes && !tried) { var pl = payloadOf(); if (pl.raw && pl.raw.slice(0, 4) === 'LZ1:' && !pl.text) { tried = true; if (salvage()) { var r3 = o.apply(this, arguments); tried = false; if (r3 && r3.ok) return r3; } } }
        backup(r.state); return r;
      }
      if (!tried && r && /無法讀取/.test(String(r.error || ''))) {
        tried = true;
        if (salvage()) { var r2 = o.apply(this, arguments); if (r2 && r2.ok) { tried = false; return r2; } }
      }
    } catch (e) { console.warn('[AFK-clanfix]', e); }
    return r;
  };
  try { (0, eval)('_clanReadStateResult = window._clanReadStateResult'); } catch (e) {}
  W.__afkClanFix = { dig: dig, salvage: salvage, backup: backup, payloadOf: payloadOf, BAK: BAK, last: null };
})();

}catch(e){try{console.error("[pack] afk-clanfix.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-diacost.js */
/* ============================================================================
 * afk-diacost.js — 服務費：龍之鑽石＋等比例金幣（玩家 2026-11-03 04:25）
 *
 *   比例照遺物合成：龍之鑽石 500 ＝ 金幣 5,000 萬（1 顆龍鑽配 10 萬金幣）。
 *   用到的地方（各外掛呼叫這裡）：
 *     密奧之卡升級 5,000／手環製作 10,000、升階 20,000→30,000（上限 30,000）／星途遠征進場 1,000（另加席琳結晶 1,000；夢域鏡再加夢艷結晶 1,000）／
 *     聖紋裝上 50,000、拆下 10,000／龍的印記、龍的傷痕賦予 500／符文師每項服務 5,000
 *   先檢查夠不夠，動作成功後才扣；不夠時回傳「還差多少」的說明。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, GOLD_PER = 100000;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var dia = function () { try { return Math.max(0, Math.floor(Number(W.pandoraGetSharedDiamonds()) || 0)); } catch (e) { return 0; } };
  var gold = function () { var p = P(); return p ? Math.max(0, Math.floor(Number(p.gold) || 0)) : 0; };
  var fmt = function (n) { return Number(n || 0).toLocaleString(); };
  var goldOf = function (d) { return Math.round(d * GOLD_PER); };
  var txt = function (d) { return '龍之鑽石 ' + fmt(d) + '＋金幣 ' + fmt(goldOf(d)); };
  var off = function () { return !!W.__afkTestNoFee; };
  var check = function (d) {
    if (!(d > 0) || off()) return null;
    var miss = [], hd = dia(), hg = gold(), g = goldOf(d);
    if (hd < d) miss.push('龍之鑽石還差 ' + fmt(d - hd) + '（需要 ' + fmt(d) + '）');
    if (hg < g) miss.push('金幣還差 ' + fmt(g - hg) + '（需要 ' + fmt(g) + '）');
    return miss.length ? miss.join('；') : null;
  };
  var pay = function (d) {
    if (!(d > 0) || off()) return true;
    if (check(d)) return false;
    var r = null; try { r = W.pandoraAdjustSharedDiamonds(-d) || {}; } catch (e) { r = {}; }
    if (!r.ok) return false;
    var p = P(); if (p) p.gold = gold() - goldOf(d);
    try { if (typeof updateUI === 'function') updateUI(); } catch (e) {}
    return true;
  };
  W.__afkDiaCost = { GOLD_PER: GOLD_PER, check: check, pay: pay, txt: txt, goldOf: goldOf, have: function () { return { dia: dia(), gold: gold() }; },
    COST: { mioUp: 5000, braceMake: 10000, braceUp: [20000, 30000, 30000], starroad: 1000, starroadCrystal: 1000, sigilOn: 50000, sigilOff: 10000, dmark: 500, rune: 5000 } };
})();

}catch(e){try{console.error("[pack] afk-diacost.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-fix1101.js */
/* ============================================================================
 * afk-fix1101.js — 實測回報修正（玩家 2026-11-01 15:45；外掛開關 fix1101，預設開）
 *
 *   一、四龍副本最後一層（頭目棲息地）的背景改成野外同一條龍的地圖：
 *       侵蝕的安塔瑞斯棲息地 → 安塔瑞斯棲息地、破滅的法利昂棲息地 → 法利昂洞穴、深淵的巴拉卡斯棲息地 → 巴拉卡斯巢穴；
 *       林德拜爾野外（風龍棲息地）本來就用災厄的林德拜爾棲息地那張，不變。前三層照舊。
 *   二、從 NPC 進副本後，NPC 視窗還浮在戰鬥畫面上：進副本（四龍副本與其他直接進圖的副本）時關掉 NPC 視窗與浮動倉庫。
 *   三、被雇用中的角色不能轉生：這個角色正被別的角色雇用為傭兵時，輪迴轉生（一轉）與冥王域（二轉）都擋下，並說明是被誰雇用、要怎麼解除。
 *   四、暗夢星迴連續挑戰：進場時（龜裂之核夠兩場以上）問「連續挑戰」或「只打一次」。
 *       連續挑戰：打倒夢境者後自動再進下一場，直到龜裂之核不夠 1000 顆、隊伍打輸（全倒或 15 分鐘自爆）、或你自己離開為止；
 *       結束時在系統訊息寫總共打了幾場。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'fix1101', name: '修正：四龍背景、副本視窗、被雇用轉生、星迴連續挑戰', group: '系統與其他', seal: true,
    desc: '四龍副本最後一層用野外同一張龍地圖；進副本自動關 NPC 視窗；被雇用中不能轉生；暗夢星迴可選連續挑戰' });
  var on = function () { return !T || T.enabled('fix1101'); };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var sys = function (h) { try { logSys(h); } catch (e) {} };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  // ── 一、四龍副本最後一層背景 ──
  var LAIR_BG = {
    antharas_lair: '安塔瑞斯棲息地',
    cr_fafurion_lair: '法利昂洞穴',
    cr_valakas_lair: '巴拉卡斯巢穴',
    cr_lindvior_lair: '災厄的林德拜爾棲息地'
  };
  if (typeof W.applyAreaBackground === 'function') {
    var oBg = W.applyAreaBackground;
    W.applyAreaBackground = function () {
      var r = oBg.apply(this, arguments);
      try {
        var nm = on() && typeof mapState !== 'undefined' && LAIR_BG[mapState.current];
        var bv = nm && document.getElementById('battle-view');
        if (bv) { bv.style.backgroundImage = 'url("assets/area/1920x1080/' + nm + '.jpg")'; bv.style.backgroundSize = 'cover'; bv.classList.add('area-fit'); bv.classList.add('has-bg'); }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('applyAreaBackground = window.applyAreaBackground'); } catch (e) {}
  }

  // ── 二、進副本關掉 NPC 視窗 ──
  if (typeof W.enterOblivionMap === 'function') {
    var oEnter = W.enterOblivionMap;
    W.enterOblivionMap = function () {
      var r = oEnter.apply(this, arguments);
      try {
        var cur = typeof mapState !== 'undefined' ? String(mapState.current || '') : '';
        if (on() && cur && cur.indexOf('town_') !== 0) {
          if (typeof closeNpcInteraction === 'function') closeNpcInteraction();
          if (typeof closeWarehouseWindow === 'function') closeWarehouseWindow();
        }
      } catch (e) {}
      return r;
    };
    try { (0, eval)('enterOblivionMap = window.enterOblivionMap'); } catch (e) {}
  }

  // ── 三、被雇用中不能轉生 ──
  var hiredBy = function () {
    try { return (typeof currentRoleMercenaryEmployer === 'function') ? currentRoleMercenaryEmployer() : null; } catch (e) { return null; }
  };
  var hiredMsg = function (em) {
    return '這個角色正被「' + (em.employerName || '未命名') + '」（存檔 ' + em.employerSlot + '）雇用為傭兵，被雇用期間不能轉生。'
      + '請先切換到「' + (em.employerName || '雇主') + '」，在隊伍裡解散這個角色，再回來轉生。';
  };
  var blockRebirth = function () {
    if (!on()) return null;
    var em = hiredBy(); if (!em) return null;
    var m = hiredMsg(em);
    sys('<span class="text-red-400 font-bold">無法轉生：</span><span class="text-red-300">' + esc(m) + '</span>');
    try { if (W.AFK_UI && AFK_UI.confirm) AFK_UI.confirm({ title: '無法轉生', message: m, okText: '知道了', cancelText: '關閉' }); } catch (e) {}
    return m;
  };
  var wrapRebirth = function () {
    if (typeof W.doRebirth === 'function' && !W.doRebirth.__afkHire) {
      var oR = W.doRebirth;
      W.doRebirth = function () { var m = blockRebirth(); if (m) return { ok: false, msg: m, hired: true }; return oR.apply(this, arguments); };
      W.doRebirth.__afkHire = true;
    }
    if (typeof W.enterHades === 'function' && !W.enterHades.__afkHire) {
      var oH = W.enterHades;
      W.enterHades = function () { if (blockRebirth()) return; return oH.apply(this, arguments); };
      W.enterHades.__afkHire = true;
      if (W.unlockHades && !W.unlockHades.__afkHire) W.unlockHades = W.enterHades;
    }
  };
  wrapRebirth();
  W.addEventListener('load', wrapRebirth);

  // ── 四、暗夢星迴連續挑戰 ──
  var CORES = 1000;
  var rep = { on: false, runs: 0, wins: 0 };
  var coreN = function () { var m = W.__afkMatWh; return (m && m.on()) ? m.total('mat_crack_core') : invCnt('mat_crack_core'); };   // 背包＋倉庫（afk-matwh）
  var invCnt = function (id) { var p = P(); return p ? (p.inv || []).reduce(function (s, i) { return s + (i && i.id === id ? Math.max(1, Math.floor(Number(i.cnt) || 1)) : 0); }, 0) : 0; };
  var stopRep = function (why) {
    if (!rep.on) return;
    rep.on = false;
    sys('<span class="text-fuchsia-300">暗夢星迴連續挑戰結束：共 ' + rep.runs + ' 場（擊倒 ' + rep.wins + ' 場）' + (why ? '，' + esc(why) : '') + '。</span>');
  };
  var wrapDS = function () {
    if (typeof W.enterDreamStar !== 'function' || W.enterDreamStar.__afkRep) return;
    var oDS = W.enterDreamStar;
    var go = function (mode) { var before = !!(S().dreamStar && S().riftRun); oDS(mode); var now = !!(S().dreamStar && S().riftRun); if (now && !before && rep.on) rep.runs++; };
    W.enterDreamStar = function (mode) {
      if (!on() || mode === 'multi') return oDS.apply(this, arguments);
      if (mode === 'force' || mode === '__auto') return go(mode === '__auto' ? 'force' : mode);
      var have = coreN(), n = Math.floor(have / CORES);
      if (n < 2 || !(W.AFK_UI && AFK_UI.confirm)) { rep.on = false; return go(mode); }
      AFK_UI.confirm({
        title: '暗夢星迴',
        message: '身上有 ' + have.toLocaleString() + ' 顆龜裂之核，夠挑戰 ' + n + ' 場（每場 ' + CORES + ' 顆）。\n\n'
          + '連續挑戰：打倒夢境者後自動再進下一場，直到龜裂之核不夠、隊伍打輸（全倒或 15 分鐘自爆）、或你自己離開為止。\n'
          + '只打一次：打完就回到時空裂痕入口。',
        okText: '連續挑戰（最多 ' + n + ' 場）', cancelText: '只打一次',
        onOk: function () { rep = { on: true, runs: 0, wins: 0 }; go(mode); if (!(S().dreamStar && S().riftRun)) rep.on = false; },
        onCancel: function () { rep.on = false; go(mode); },
        onDismiss: function () {}   // 按 ESC／點背景＝都不進
      });
    };
    W.enterDreamStar.__afkRep = true;
  };
  wrapDS();
  W.addEventListener('load', wrapDS);
  if (typeof W.riftEndRun === 'function') {
    var oEnd = W.riftEndRun;
    W.riftEndRun = function () {
      var ds = !!(S().dreamStar && S().riftRun), won = ds && !!S()._dsOver;
      var r = oEnd.apply(this, arguments);
      if (ds && rep.on) {
        if (!won) stopRep('這一場沒有擊倒夢境者（打輸或自己離開）');
        else {
          rep.wins++;
          setTimeout(function () {   // 原本打倒後 300ms 回到入口；再等一下讓回村流程跑完
            try {
              if (!rep.on) return;
              var p = P();
              if (!p || p.dead) { stopRep('角色倒下了'); return; }
              if (coreN() < CORES) { stopRep('龜裂之核用完了'); return; }
              if (typeof mapState !== 'undefined' && mapState.current !== 'town_rift') { stopRep('你離開了時空裂痕入口'); return; }
              W.enterDreamStar('__auto');
              if (!(S().dreamStar && S().riftRun)) stopRep('無法再次進入');
            } catch (e) { stopRep('進場失敗'); }
          }, 1500);
        }
      }
      return r;
    };
    try { (0, eval)('riftEndRun = window.riftEndRun'); } catch (e) {}
  }

  W.__afkFix1101 = { LAIR_BG: LAIR_BG, hiredBy: hiredBy, rep: function () { return rep; }, stopRep: stopRep };
})();

}catch(e){try{console.error("[pack] afk-fix1101.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
