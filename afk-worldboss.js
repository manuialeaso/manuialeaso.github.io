/* ============================================================================
 * afk-worldboss.js — 世界王（第一段：骨架；Ping 12-02 定規則、12-03 01:07／01:26 定單人模式）
 *
 *   奇岩村「時空觀測者 諾恩」。目前只開給測試裝置（W.__giranTester）；其他裝置看到的是「準備中」。
 *   一般模式：每個角色每天一次、每場 5 分鐘、當天隨時可以打。
 *     資格：次元裂縫／夢域鏡／瘋狂席琳三種角色，只能打自己所在的難度。
 *     血量：次元裂縫 10 億、夢域鏡 3 億、瘋狂席琳 1 億。王打不死，記這一場打掉多少（傭兵、寵物、召喚物都算）。
 *     徽章：100% → 5、150% → 8（1.5 倍）、200% → 10（2 倍）；沒到 100% 給 1 個參加獎。每週最多 60 個、身上最多 240 個。
 *     星期日 ×1.5。
 *   單人模式：跟一般模式分開，每天另外一次；只有本尊上場（傭兵不出手），寵物、召喚物可以帶。
 *     血量 1 億；獎勵只有巔峰點數藥水：30% → 1、60% → 2、100% → 3（一天最多 3、每週最多 15）。
 *     打滿 100% 才開啟挑戰：累計 250% 再 1 瓶、累計 300% 再 1 瓶（這兩瓶不算在每週 15 瓶內）。
 *   還沒做（下一段）：七隻王各自的技能與機制、星期一／星期三的速度規則、星期日的六王計時戰、
 *     全服排行與遺物袋子、徽章商店、世界王遺物、巔峰點數藥水的使用效果。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, L = W.__afkLore, K = W.__afkNpcKit, T = W.AFK_TOGGLES;
  if (!L || !K || typeof DB === 'undefined') return;
  if (T && T.register) T.register({ id: 'worldboss', name: '世界王', group: '遊戲內容', desc: '奇岩村的時空觀測者 諾恩：每天一場世界王（另有單人模式）。目前只開給測試裝置。' });
  var on = function () { return !T || T.enabled('worldboss'); };
  var MAP = 'afk_worldboss', MAP_N = '時空的裂口', TOWN = 'town_giran', NPC_ID = 'afk_npc_worldboss', NPC_N = '時空觀測者 諾恩';
  var BOSS = 'afk_worldboss_boss', FIGHT_MS = 5 * 60 * 1000, REAL_HP = 2e13;
  var TIER_N = { rift: '次元裂縫', dream: '夢域鏡', mad: '瘋狂席琳' }, TIER_HP = { rift: 1e13, dream: 3e12, mad: 1e12 }, SOLO_HP = 1e11;   // 12-03 12:00 Ping：10 兆、單人 1,000 億（夢域鏡、瘋狂席琳照 10：3：1 起算，再看開場輸出往上調）
  var LIFE_HP = 1e9, SEC = 10;
  var BADGE = { rift: 'afk_wb_badge_rift', dream: 'afk_wb_badge_dream', mad: 'afk_wb_badge_mad' }, POTION = 'afk_paragon_potion';
  var WK_BADGE = 60, HOLD_BADGE = 240, WK_POTION = 15;
  // 星期日=0 … 星期六=6（台灣時間）
  //   parts：同時在場的王（名字、借用外觀、屬性）；fast：王與小怪出手快幾倍；slow：我方出手間隔變幾倍；adds：叫小怪；ac／mr：高物防、高魔防
  var BOSSES = [
    { n: '殷海薩的殘影', proto: ['殷海薩', '巴風特'], mult: 1.5, gauntlet: true, adds: true, fast: 1.5, slow: 1.5 },
    { n: '次元異變巨蟻女皇', proto: ['巨蟻女皇', '巴風特'], adds: true, fast: 3 },
    { n: '星辰不死鳥', proto: ['不死鳥', '巴風特'], phoenix: true },
    { n: '永夜冰之女王', proto: ['冰之女王', '巴風特'], adds: true, slow: 3 },
    { n: '至高死亡騎士', proto: ['死亡騎士', '巴風特'], adds: true, ac: -160, eleRule: 'immune', parts: [['至高死亡騎士・炎', 'fire'], ['至高死亡騎士・潮', 'water'], ['至高死亡騎士・嵐', 'wind'], ['至高死亡騎士・岩', 'earth']] },
    { n: '地獄使者巴風特', proto: ['巴風特'], adds: true, mr: 220, parts: [['地獄使者巴風特', 'none'], ['地獄使者巴列斯', 'none', ['巴列斯', '巴風特']]] },
    { n: '裂縫四龍', proto: ['安塔瑞斯', '巴風特'], adds: true, eleRule: 'beat', parts: [['被侵蝕的地龍', 'earth', ['安塔瑞斯']], ['被侵蝕的水龍', 'water', ['法利昂', '安塔瑞斯']], ['被侵蝕的火龍', 'fire', ['巴拉卡斯', '安塔瑞斯']], ['被侵蝕的風龍', 'wind', ['林德拜爾', '安塔瑞斯']]] }
  ];
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = K.esc, sys = L.sys;
  var fmt = function (n) { return Math.floor(Number(n) || 0).toLocaleString(); };
  var big = function (n) { n = Number(n) || 0; return n >= 1e16 ? (Math.floor(n / 1e14) / 100) + ' 京' : n >= 1e12 ? (Math.floor(n / 1e10) / 100) + ' 兆' : n >= 1e8 ? (Math.floor(n / 1e6) / 100) + ' 億' : n >= 1e4 ? (Math.floor(n / 100) / 100) + ' 萬' : fmt(n); };
  var mmss = function (ms) { var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); s %= 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; };
  var tw = function () { return new Date(Date.now() + 8 * 3600000); };   // 用 getUTC* 讀＝台灣時間
  var dayKey = function () { return tw().toISOString().slice(0, 10); };
  var weekKey = function () { var d = tw(), wd = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - wd); return d.toISOString().slice(0, 10); };   // 週一為一週的開始
  var today = function () { return BOSSES[tw().getUTCDay()]; };
  //   難度（12-03 04:15 Ping）：二轉以上一律是次元難度；瘋狂席琳、夢域鏡難度只給還沒二轉的角色
  var tierOf = function (p) {
    if (!p || p.classicMode) return '';
    var rift = false; try { rift = !!(W.__afkDimRift && W.__afkDimRift.on()); } catch (e) {}
    var dream = !!(p.sherineMad && p.sherineDream), mad = !!(p.sherineWorld && p.sherineMad);
    if (!rift && !dream && !mad) return '';
    if (rift || Math.floor(Number(p.rebirth) || 0) >= 2) return 'rift';
    return dream ? 'dream' : 'mad';
  };

  // ── 道具 ──
  L.addItem(BADGE.mad, { n: '瘋狂席琳徽章', type: 'misc', c: 'text-rose-300', img: 'assets/icons/items/品質鑽石.png', noUse: true, d: '在瘋狂席琳的世界擊退世界王的證明。可以向時空觀測者 諾恩換取獎勵。' });
  L.addItem(BADGE.dream, { n: '夢域鏡徽章', type: 'misc', c: 'text-sky-300', img: 'assets/icons/items/品質鑽石.png', noUse: true, d: '在夢域鏡擊退世界王的證明。可以向時空觀測者 諾恩換取獎勵。' });
  L.addItem(BADGE.rift, { n: '次元裂縫徽章', type: 'misc', c: 'text-violet-300', img: 'assets/icons/items/品質鑽石.png', noUse: true, d: '在次元裂縫擊退世界王的證明。可以向時空觀測者 諾恩換取獎勵。' });
  L.addItem(POTION, { n: '巔峰點數藥水', type: 'misc', c: 'text-yellow-300', img: 'assets/icons/items/品質鑽石.png', noUse: true, d: '凝著世界王殘響的藥水，能讓巔峰等級提升 1 級。' });

  var SOUL = 'afk_wb_soul';
  L.addItem(SOUL, { n: '魄魂', type: 'misc', c: 'text-fuchsia-300', img: 'assets/icons/items/品質鑽石.png', noUse: true, d: '世界王被削下的一縷魂。世界王遺物只能用它來升級。' });
  // 徽章兌換（價格照 12-02 草案；還沒有對應道具的項目先不列）
  var SHOP = {
    rift: [
      { id: POTION, n: 1, cost: 60, wk: 1 },
      { id: 'afk_fate_unlock', n: 1, cost: 12 },
      { id: 'afk_void_stone', n: 1, cost: 8 },
      { id: SOUL, n: 2, cost: 1 }
    ],
    dream: [], mad: []
  };
  //   夢域鏡、瘋狂席琳徽章（12-03）：草案寫的是「某某材料」，這裡先對到現有的道具；用名字找，找不到的就不列
  var byName = function (n) { for (var k in DB.items) if (DB.items[k] && DB.items[k].n === n && !/~/.test(k)) return k; return null; };
  var fillShop = function () {
    if (fillShop.done) return; fillShop.done = 1;
    var add = function (tier, name, n, cost, wk) { var id = DB.items[name] ? name : byName(name); if (id) SHOP[tier].push({ id: id, n: n, cost: cost, wk: wk }); };
    add('dream', '哀石結晶', 50, 15); add('dream', '回夢水晶', 25, 15); add('dream', 'afk_yin_stone', 1, 10); add('dream', 'afk_guard_dimcrystal', 30, 10); add('dream', '夢艷結晶', 10, 5); add('dream', '席琳結晶', 10, 5);
    add('mad', 'afk_card_celestial_choice', 1, 30); add('mad', '瘴氣魔石', 20, 5); add('mad', '骸骨魔石', 10, 5);
  };
  var buy = function (tier, idx) {
    fillShop();
    var p = P(), s = store(), e = (SHOP[tier] || [])[idx], d = e && DB.items[e.id]; if (!p || !s || !e || !d) return '沒有這個兌換項目';
    if (!on() || !W.__giranTester) return '世界王還在準備中';
    if (e.wk && (Number(s.wkBuy[e.id]) || 0) >= e.wk) return '這週已經換過了';
    if (!K.take(BADGE[tier], e.cost)) return DB.items[BADGE[tier]].n + '不夠（需要 ' + e.cost + ' 個）';
    if (e.wk) s.wkBuy[e.id] = (Number(s.wkBuy[e.id]) || 0) + 1;
    try { gainItem(e.id, e.n, true, true); } catch (er) { console.warn('[AFK-worldboss] 兌換', er); }
    sys('<span class="text-amber-200">用 ' + e.cost + ' 個' + esc(DB.items[BADGE[tier]].n) + '換到了 ' + esc(d.n) + ' ×' + e.n + '。</span>');
    try { saveGame(); } catch (er2) {}
    return '';
  };

  // ── 怪物與戰場 ──
  var protoByNames = function (names) { for (var i = 0; i < names.length; i++) for (var k in DB.mobs) if (DB.mobs[k] && DB.mobs[k].n === names[i] && !DB.mobs[k].afkWorldBoss) return k; return null; };
  var MINION = 'afk_worldboss_minion';
  var mkMob = function (id, name, protoNames, over) {
    var pk = protoByNames(protoNames), base = pk ? JSON.parse(JSON.stringify(DB.mobs[pk])) : {};
    Object.keys(base).forEach(function (k) { if (/^(n|afkTtmi|hard|img|transformTo|regenHp|regenFix|regenEvery)$/.test(k) || /drop|loot|item/i.test(k)) delete base[k]; });
    DB.mobs[id] = Object.assign(base, { n: name, lv: 100, exp: 0, goldMin: 0, goldMax: 0, noGold: true, beh: '主動' }, over);
    if (pk && DB.mobs[pk].img) DB.mobs[id].img = DB.mobs[pk].img;
    try { L.aliasAnim(name, pk ? DB.mobs[pk].n : protoNames[0]); } catch (e) {}
    return DB.mobs[id];
  };
  //   定義這一場要用的王（多隻的話是 BOSS、BOSS_1、BOSS_2…）與小怪
  var defineBoss = function (b) {
    b = b || today();
    var parts = b.parts || [[b.n, 'none']];
    parts.forEach(function (pt, i) {
      mkMob(i ? BOSS + '_' + i : BOSS, pt[0], pt[2] || b.proto, { boss: true, s: 'L', e: pt[1] || 'none', hp: REAL_HP, ac: b.ac || -80, mr: b.mr || 100, afkWorldBoss: true });
    });
    mkMob(MINION, b.n + '的眷屬', b.proto, { boss: false, hp: 5e7, ac: -40, mr: 60, afkWbMinion: true });
    return b;
  };
  (function () {
    defineBoss();
    DB.maps[MAP] = [BOSS];
    try { W.__afkNoOfflineMaps = (W.__afkNoOfflineMaps || []).concat([MAP]); } catch (e) {}
    try { SPECIAL_AREA_BG[MAP] = 'assets/area/1920x1080/rift_endless.jpg'; } catch (e) {}
    try { if (typeof SANCTUARY_MAP_NAMES !== 'undefined') SANCTUARY_MAP_NAMES[MAP] = MAP_N; } catch (e) {}
    try { if (typeof MAP_DESC !== 'undefined') MAP_DESC[MAP] = '世界王從這道裂口探出身來。牠打不倒，只能在時間內盡量削下牠的力量。'; } catch (e) {}
  })();
  var here = function () { return typeof mapState !== 'undefined' && mapState.current === MAP; };

  // ── 紀錄（存在角色上）──
  var store = function () {
    var p = P(); if (!p) return null;
    var s = p.afkWb; if (!s || typeof s !== 'object') s = p.afkWb = {};
    var d = dayKey(), w = weekKey();
    if (s.day !== d) { s.day = d; s.normal = 0; s.solo = 0; }
    if (s.week !== w) { s.week = w; s.wkBadge = 0; s.wkPotion = 0; s.wkBuy = {}; }
    if (!s.wkBuy || typeof s.wkBuy !== 'object') s.wkBuy = {};
    s.wkBadge = Math.max(0, Math.floor(Number(s.wkBadge) || 0)); s.wkPotion = Math.max(0, Math.floor(Number(s.wkPotion) || 0));
    return s;
  };
  var run = function () { var p = P(), s = p && p.afkWb; return s && s.run && !s.run.done ? s.run : null; };
  var soloNow = function () { var r = run(); return !!(r && r.mode === 'solo' && here()); };
  var bosses = function () { return (mapState.mobs || []).filter(function (m) { return m && m.afkWorldBoss && m._wb; }); };
  var dealt = function () { return bosses().reduce(function (s, m) { return s + Math.max(0, (Number(m.hp) || 0) - Math.max(0, Number(m.curHp) || 0)); }, 0); };
  var holding = function (id) { var p = P(); return p ? (p.inv || []).reduce(function (n, i) { return n + (i && i.id === id ? (Number(i.cnt) || 1) : 0); }, 0) : 0; };

  var showBattle = function () {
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
  };
  //   這一場現在面對的王：星期日的計時戰前六段是星期一～六的王，第七段才是殷海薩的殘影
  var curBoss = function (r) { r = r || run(); if (!r) return today(); var b = BOSSES[r.wd]; return b.gauntlet && (r.phase || 0) < 6 ? BOSSES[(r.phase || 0) + 1] : b; };
  var speedOf = function (r) { var day = BOSSES[r.wd], b = curBoss(r); return (b.fast || 1) * (day.gauntlet && b !== day ? 1 : 1) * (r.rage ? 1.5 : 1); };
  var placeBoss = function () {
    var p = P(), r = run(), b = defineBoss(curBoss(r)), parts = b.parts || [[b.n]], lv = Math.max(80, Number(p && p.lv) || 80), k = lv / 100;
    var slots = parts.length >= 4 ? [0, 1, 3, 4] : parts.length === 2 ? [1, 3] : [2];
    mapState.mobs = [null, null, null, null, null]; mapState.spawnAt = [null, null, null, null, null];
    parts.forEach(function (pt, i) {
      var id = i ? BOSS + '_' + i : BOSS, base = JSON.parse(JSON.stringify(DB.mobs[id]));
      base.lv = lv;
      if (Array.isArray(base.dmg)) base.dmg = [base.dmg[0], Math.max(2, Math.round(base.dmg[1] * k * 1.2 * (r && r.rage ? 2 : 1)))];
      base.hit = Math.round((base.hit || 60) * k * 1.2); base.db = Math.round((base.db || 0) * k);
      base.atkSpd = Math.max(0.2, (Number(base.atkSpd) || 1.6) / (r ? speedOf(r) : 1));
      L.boss.place(slots[i], base, { mobId: id, afkWorldBoss: true, _wb: 1 });
    });
    try { mapState.targetIdx = slots[0]; } catch (e) {}
    try { if (!state.ff) renderMobs(); } catch (e) {}
  };
  var why = function (mode) {
    var p = P(), s = store(); if (!p || !s) return '沒有角色';
    if (!on()) return '世界王目前關閉中';
    if (!W.__giranTester) return '世界王還在準備中';
    if (p.classicMode) return '經典模式沒有世界王';
    if (p.dead) return '倒下的時候不能挑戰';
    if (run()) return '這一場還沒結束';
    try { if (typeof currentRoleMercenaryEmployer === 'function' && currentRoleMercenaryEmployer()) return '受僱當傭兵的時候不能挑戰，先解散傭兵契約'; } catch (e) {}
    if (!tierOf(p)) return '只有瘋狂席琳、夢域鏡、次元裂縫的角色可以挑戰';
    if (mode === 'solo' ? s.solo : s.normal) return '今天已經打過了，明天再來';
    return '';
  };
  var enter = function (mode) {
    var p = P(), s = store(), w = why(mode); if (w) { sys('<span class="text-rose-300">' + esc(w) + '。</span>'); return false; }
    var b = today(), tier = tierOf(p);
    try { if (typeof closeNpcInteraction === 'function') closeNpcInteraction(); } catch (e) {}
    try { if (typeof closeTownFloatWindow === 'function') closeTownFloatWindow(); } catch (e) {}
    if (mode === 'solo') s.solo = 1; else s.normal = 1;   // 進場就算用掉今天這一次
    s.run = { mode: mode === 'solo' ? 'solo' : 'normal', tier: tier, wd: tw().getUTCDay(), phase: 0, phaseBase: 0, boss: b.n, mult: b.mult || 1, cap: mode === 'solo' ? SOLO_HP : TIER_HP[tier], start: Date.now(), until: Date.now() + FIGHT_MS, dmg: 0, done: false };
    mapState.current = MAP; p.lastBattleMap = MAP; mapState.forceBoss = false;
    placeBoss();
    sys('<span class="font-bold" style="color:#fcd34d">⚔️ 世界王「' + esc(b.n) + '」現身！' + (mode === 'solo' ? '單人挑戰：只有你自己上場，傭兵在場邊等候。' : TIER_N[tier] + '難度。') + '5 分鐘內盡量削下牠的力量（目標 ' + big(s.run.cap) + '）。</span>');
    try { if (typeof _vfxClearAll === 'function') _vfxClearAll(); } catch (e) {}
    try { calcStats(); } catch (e) {}
    showBattle(); hud();
    return true;
  };
  var give = function (id, n) { if (!(n > 0)) return 0; try { gainItem(id, n, true, true); return n; } catch (e) { console.warn('[AFK-worldboss] 發獎', e); return 0; } };
  var settle = function (r) {
    var s = store(), day = BOSSES[r.wd] || {}, out = [];
    //   星期日：六隻都打倒才算世界王獎勵（百分比只看對殷海薩的殘影打出的量）；沒打完只有參加獎
    var pct = day.gauntlet ? ((r.phase || 0) >= 6 ? (r.dmg - (r.phaseBase || 0)) / r.cap * 100 : 0) : r.dmg / r.cap * 100;
    if (day.gauntlet && (r.phase || 0) < 6) out.push('六隻世界王只打倒 ' + (r.phase || 0) + ' 隻，沒能見到' + day.n);
    if (r.mode === 'solo') {
      var base = pct >= 100 ? 3 : pct >= 60 ? 2 : pct >= 30 ? 1 : 0, got = Math.min(base, Math.max(0, WK_POTION - s.wkPotion));
      var extra = (pct >= 250 ? 1 : 0) + (pct >= 300 ? 1 : 0);
      s.wkPotion += got;
      var n = give(POTION, got + extra);
      if (n) out.push('巔峰點數藥水 ×' + n + (extra ? '（含挑戰獎勵 ' + extra + ' 瓶）' : ''));
      if (base > got) out.push('這週的藥水已達上限 ' + WK_POTION + ' 瓶');
    } else {
      var want = pct >= 200 ? 10 : pct >= 150 ? 8 : pct >= 100 ? 5 : pct >= 60 ? 3 : pct >= 30 ? 2 : 1;
      want = Math.round(want * (r.mult || 1));
      var id = BADGE[r.tier], room = Math.max(0, Math.min(WK_BADGE - s.wkBadge, HOLD_BADGE - holding(id))), g = Math.min(want, room);
      s.wkBadge += g;
      if (give(id, g)) out.push(DB.items[id].n + ' ×' + g);
      if (want > g) out.push(s.wkBadge >= WK_BADGE ? '這週的徽章已達上限 ' + WK_BADGE + ' 個' : '身上的徽章已達上限 ' + HOLD_BADGE + ' 個');
    }
    r.pct = Math.floor(pct * 10) / 10; r.reward = out.join('；');
    return out;
  };
  var finish = function (reason) {
    var r = run(); if (!r) return;
    if (here()) { r.raw = (r.raw || 0) + gained(r, P()); r.dmg = Math.max(r.dmg || 0, r.raw * (1 + wbBonus(P()))); }
    r.done = true; r.why = reason;
    var p = P(), out = [];
    try { out = settle(r); } catch (e) { console.warn('[AFK-worldboss] 結算', e); }
    try { report(r); } catch (e) {}
    sys('<span class="font-bold" style="color:#fcd34d">⚔️ 世界王挑戰結束（' + (reason === 'time' ? '時間到' : reason === 'dead' ? '你倒下了' : '離開戰場') + '）：削下 ' + big(r.dmg) + '，達成 ' + r.pct + '%。' + (out.length ? '獲得：' + esc(out.join('；')) + '。' : '這次沒有拿到獎勵。') + '</span>');
    if (here()) { try { if (p && !p.dead) { setMapSelectors(TOWN); changeMap(true); } } catch (e) {} }
    try { calcStats(); } catch (e) {}
    hud(); try { saveGame(); } catch (e) {}
  };

  // ── 戰鬥中 ──
  if (typeof W.spawnMob === 'function') {
    var oSpawn = W.spawnMob;
    W.spawnMob = function () { if (here()) return; return oSpawn.apply(this, arguments); };
    try { (0, eval)('spawnMob = window.spawnMob'); } catch (e) {}
  }
  // 世界王與多人副本的王不吃即死
  if (typeof W.tryInstakill === 'function' && !W.tryInstakill.__wb) {
    var oIK = W.tryInstakill;
    W.tryInstakill = function (m) { if (m && (m.afkWorldBoss || m.afkWbRaid)) return false; return oIK.apply(this, arguments); };
    W.tryInstakill.__wb = 1; Object.keys(oIK).forEach(function (k) { if (!(k in W.tryInstakill)) W.tryInstakill[k] = oIK[k]; });
    try { (0, eval)('tryInstakill = window.tryInstakill'); } catch (e) {}
  }
  // 單人模式：傭兵、守衛不出手（不解散、不離隊，離開戰場就恢復）
  ['alliesTick', 'castleGuardTick'].forEach(function (name) {
    var o = W[name]; if (typeof o !== 'function') return;
    var f = function () { if (soloNow()) return; return o.apply(this, arguments); };
    Object.keys(o).forEach(function (k) { if (!(k in f)) f[k] = o[k]; });
    W[name] = f; try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  });
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var r0 = oTick.apply(this, arguments);
      try {
        var r = run(), p = P();
        if (r && p) {
          if (!here()) finish('leave');
          else {
            // 戰場上只留這一場放出來的王與牠叫的眷屬（其他途徑補進來的一律清掉，不然會多出好幾隻王一起被打）
            for (var qi = 0; qi < (mapState.mobs || []).length; qi++) { var qm = mapState.mobs[qi]; if (qm && !qm._wb && !qm.afkWbMinion) mapState.mobs[qi] = null; }
            if (!(r.reviveAt > Date.now()) && !bosses().some(function (m) { return !m._dead && m.curHp > 0; })) { r.banked = r.raw || 0; placeBoss(); }   // 王被即死之類的效果直接打倒時，不把整條血算進去
            r.raw = (r.raw || 0) + gained(r, p);   // raw＝實際算進去的量（含屬性規則）；dmg＝加上「對世界王傷害」加成後的計分
            if (!r.scaled && r.mode === 'normal' && r.tier !== 'rift' && Date.now() - r.start >= 10000) { r.scaled = 1; var est = r.raw / ((Date.now() - r.start) / 1000) * 300; if (est > r.cap) { r.cap = est; sys('<span style="color:#fcd34d">世界王感應到你的力量，目標提高到 ' + big(r.cap) + '。</span>'); } }
            r.dmg = Math.max(r.dmg || 0, r.raw * (1 + wbBonus(p)));
            try { mech(r, p); } catch (e2) { console.warn('[AFK-worldboss] 機制', e2); }
            if (p.dead) finish('dead');
            else if (Date.now() >= r.until) finish('time');
          }
        }
        if (Date.now() - (hud.at || 0) > 500) hud();
      } catch (e) {}
      return r0;
    };
  }
  // ── 王的技能與機制（每秒跑一次）──
  var say = function (name, color, text) { try { L.clog('<span style="color:' + color + ';font-weight:700">【' + name + '】</span>' + text); } catch (e) {} };
  var nameOf = function (t) { return t === P() ? '你' : esc(t.name || t._allyName || t.n || '隊友'); };
  var team = function () { var r = run(), p = P(); if (r && r.mode === 'solo') return p && !p.dead ? [p] : []; try { return L.boss.party(); } catch (e) { return p ? [p] : []; } };
  var mhpOf = function (t) { return Number(t.mhp) || Number(t.maxHp) || Number(t.hp) || 1; };
  var hpOf = function (t) { return t === P() ? t.hp : t.curHp; };
  var hit = function (t, pct) { try { L.boss.hurt(t, mhpOf(t) * pct, false); } catch (e) {} };
  var pickOne = function () { var a = team(); return a.length ? a[Math.floor(Math.random() * a.length)] : null; };
  var stun = function (t, ticks) { try { var B = W.AFK_RELIC_DEFENSE_BRIDGE; if (B && B.setStatus) B.setStatus(t, 'stun', ticks, bosses()[0]); else if (t.statuses) t.statuses.stun = ticks; } catch (e) {} };
  var dispel = function (t) { var n = 0, b = t && t.buffs; if (!b) return 0; Object.keys(b).forEach(function (k) { if (b[k] > 0 && DB.skills && DB.skills[k] && k !== 'poly') { b[k] = 0; n++; } }); return n; };
  var every = function (r, key, sec) { var now = Date.now(); if (!r.cd) r.cd = {}; if (!r.cd[key]) { r.cd[key] = now + sec * 1000; return false; } if (now < r.cd[key]) return false; r.cd[key] = now + sec * 1000; return true; };
  var mech = function (r, p) {
    var now = Date.now(); if (now - (r.mechAt || 0) < 1000) return; r.mechAt = now;
    var b = curBoss(r), day = BOSSES[r.wd] || {}, color = '#fbbf24', bn = esc(b.n);
    // 星期日的計時戰：這一隻打出目標血量就算打倒，換下一隻
    if (day.gauntlet && (r.phase || 0) < 6 && r.dmg - (r.phaseBase || 0) >= r.cap) {
      r.phase = (r.phase || 0) + 1; r.phaseBase = r.dmg; r.banked = r.raw || 0; r.cd = {}; r.dots = [];
      var nb = curBoss(r); r.boss = nb.n;
      sys('<span class="font-bold" style="color:#fcd34d">⚔️ ' + bn + ' 倒下了。' + (r.phase >= 6 ? '六隻世界王都被擊退，' + esc(nb.n) + ' 終於現身！' : '下一個是' + esc(nb.n) + '（' + r.phase + '／6）。') + '</span>');
      mapState.mobs = [null, null, null, null, null]; placeBoss(); try { calcStats(); } catch (e) {}
      return;
    }
    // 不死鳥：每條命 10 億，倒下 5 秒後重生，重生時吸乾全隊 MP；每 15 秒全隊失去 10% 生命
    if (b.phoenix) {
      if (r.reviveAt) { if (now >= r.reviveAt) { r.reviveAt = 0; placeBoss(); team().forEach(function (t) { if (t === p) p.mp = 0; else if (t.curMp != null) t.curMp = 0; }); say('重生', color, bn + ' 自灰燼中重生，吸乾了全隊的魔力。'); } return; }
      if (r.lifeBase == null || r.lifeBoss !== (r.phase || 0)) { r.lifeBase = r.dmg; r.lifeBoss = r.phase || 0; }
      if (r.dmg - r.lifeBase >= LIFE_HP) { var life = r.lives = (r.lives || 0) + 1; r.lifeBase = r.dmg; r.banked = r.raw || 0; mapState.mobs = [null, null, null, null, null]; r.reviveAt = now + 5000; try { if (!state.ff) renderMobs(); } catch (e) {} say('涅槃', color, bn + ' 化成灰燼（第 ' + life + ' 次），5 秒後重生。'); return; }
      if (every(r, 'burn', 15)) { team().forEach(function (t) { hit(t, 0.10); }); say('星辰燃燒', color, '全隊失去最大生命的 10%。'); }
    }
    // 持續傷害（中毒、流血）
    r.dots = (r.dots || []).filter(function (d) { return d.until > now; });
    r.dots.forEach(function (d) { team().forEach(function (t) { if (!d.who || d.who === (t === p ? 'p' : t._slot || t.name)) hit(t, d.pct); }); });
    // 每一隻都有的八種技能
    if (every(r, 'aoe', 20)) { team().forEach(function (t) { hit(t, 0.08); }); say('震盪', color, bn + ' 的力量橫掃全場，全隊失去最大生命的 8%。'); }
    if (every(r, 'stun', 30)) { var t1 = pickOne(); if (t1) { stun(t1, 3 * SEC); say('暈眩', color, nameOf(t1) + ' 被震得動彈不得（3 秒）。'); } }
    if (every(r, 'dispel', 45)) { var n = 0; team().forEach(function (t) { n += dispel(t); }); if (n) { try { calcStats(); } catch (e) {} say('相消', color, bn + ' 抹去了全隊身上的 ' + n + ' 個增益。'); } }
    if (every(r, 'reflect', 40)) { r.reflect = r.raw || 0; say('反彈', color, bn + ' 張開了反彈的障壁，下一次打在牠身上的傷害會彈回來。'); }
    else if (r.reflect != null && (r.raw || 0) > r.reflect) { r.reflect = null; var t2 = p.dead ? pickOne() : p; if (t2) { hit(t2, 0.20); say('反彈', color, '障壁把傷害彈了回來，' + nameOf(t2) + ' 失去最大生命的 20%。'); } }
    if (every(r, 'chase', 25)) { var low = team().sort(function (x, y) { return hpOf(x) / mhpOf(x) - hpOf(y) / mhpOf(y); })[0]; if (low) { hit(low, 0.15); say('追擊', color, bn + ' 盯上了最虛弱的' + nameOf(low) + '，追加最大生命 15% 的傷害。'); } }
    if (every(r, 'poison', 35)) { r.dots.push({ until: now + 8000, pct: 0.02 }); say('中毒', color, '毒霧瀰漫，全隊每秒失去最大生命的 2%（8 秒）。'); }
    if (every(r, 'bleed', 50)) { var t3 = pickOne(); if (t3) { r.dots.push({ until: now + 10000, pct: 0.03, who: t3 === p ? 'p' : (t3._slot || t3.name) }); say('流血', color, nameOf(t3) + ' 被撕開了傷口，每秒失去最大生命的 3%（10 秒）。'); } }
    if (!r.rage && r.until - now <= 60000) { r.rage = 1; bosses().forEach(function (m) { if (Array.isArray(m.dmg)) m.dmg = [m.dmg[0], m.dmg[1] * 2]; m.atkSpd = Math.max(0.2, (Number(m.atkSpd) || 1.6) / 1.5); }); say('暴走', '#f87171', bn + ' 暴走了！最後一分鐘，牠的攻擊加倍、出手更快。'); }
    // 叫小怪
    if (b.adds && every(r, 'adds', 30)) { var got = 0; try { got = L.boss.summon(MINION, 2, { afkWbMinion: true }); } catch (e) {} if (got) { mapState.mobs.forEach(function (m) { if (m && m.afkWbMinion && !m._wbSped) { m._wbSped = 1; m.atkSpd = Math.max(0.2, (Number(m.atkSpd) || 1.6) / (b.fast || 1)); } }); say('呼喚', color, bn + ' 喚來了 ' + got + ' 名眷屬。'); } }
  };
  // 我方出手間隔變慢（星期三 ×3；星期日 ×1.5）
  var slowNow = function () { var r = run(); if (!r || !here()) return 1; return curBoss(r).slow || 1; };
  ['playerAttackIntervalTicks', 'playerOffhandIntervalTicks', 'allyAttackIntervalTicks', 'allyOffhandIntervalTicks'].forEach(function (name) {
    var o = W[name]; if (typeof o !== 'function') return;
    var f = function () { var v = o.apply(this, arguments), k = slowNow(); return k > 1 && Number(v) > 0 ? Math.max(1, Math.round(Number(v) * k)) : v; };
    Object.keys(o).forEach(function (x) { if (!(x in f)) f[x] = o[x]; });
    W[name] = f; try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  });
  //   這一拍各隻王被削下多少。星期四：隊長武器的屬性跟哪一隻騎士相同，那一隻就免疫（不算）；
  //   星期六：隊長武器的屬性剋那一隻龍 ×1.5、被牠剋 ×0.5（火剋地、地剋風、風剋水、水剋火）。
  var BEAT = { fire: 'earth', earth: 'wind', wind: 'water', water: 'fire' };
  var wpnEle = function (p) { try { var w = p.eq && p.eq.wpn && DB.items[p.eq.wpn.id]; return (w && w.ele) || 'none'; } catch (e) { return 'none'; } };
  var eleK = function (r, p, m) {
    var day = curBoss(r), we = wpnEle(p), me = m.e || 'none';
    if (day.eleRule === 'immune') return we !== 'none' && we === me ? 0 : 1;
    if (day.eleRule === 'beat') return we === 'none' || me === 'none' ? 1 : BEAT[we] === me ? 1.5 : BEAT[me] === we ? 0.5 : 1;
    return 1;
  };
  var gained = function (r, p) {
    var add = 0;
    bosses().forEach(function (m) { if (m._dead || !(m.curHp > 0)) return; var l = Math.max(0, (Number(m.hp) || 0) - Number(m.curHp)), d = Math.max(0, l - (m._wbLast || 0)); m._wbLast = l; add += d * eleK(r, p, m); });
    return add;
  };
  var wbBonus = function (p) { var v = 0; try { if (W.__afkBraceDim && W.__afkBraceDim.worldBoss) v += W.__afkBraceDim.worldBoss(p); } catch (e) {} try { if (W.__afkSoulStage && W.__afkSoulStage.worldBoss) v += W.__afkSoulStage.worldBoss(p); } catch (e) {} return v; };
  var hud = function () {
    hud.at = Date.now();
    var box = document.getElementById('afk-wb-hud'), r = run();
    if (!r || !here()) { if (box) box.remove(); return; }
    var bv = document.getElementById('battle-view'); if (!bv) return;
    if (!box) { box = document.createElement('div'); box.id = 'afk-wb-hud'; box.style.cssText = 'position:absolute;top:8px;right:8px;z-index:30;min-width:190px;max-width:46%;background:rgba(30,20,5,.84);border:1px solid #d97706;border-radius:10px;padding:8px 10px;color:#e2e8f0;font-size:13px;line-height:1.5;pointer-events:none'; if (getComputedStyle(bv).position === 'static') bv.style.position = 'relative'; bv.appendChild(box); }
    var day = BOSSES[r.wd] || {}, pct = (r.dmg - (day.gauntlet ? (r.phaseBase || 0) : 0)) / r.cap * 100, next = '';
    if (day.gauntlet && (r.phase || 0) < 6) next = '第 ' + ((r.phase || 0) + 1) + '／6 隻';
    else if (r.mode === 'solo') next = pct < 30 ? '30% → 1 瓶' : pct < 60 ? '60% → 2 瓶' : pct < 100 ? '100% → 3 瓶' : pct < 250 ? '挑戰：250% 再 1 瓶' : pct < 300 ? '挑戰：300% 再 1 瓶' : '全部達成';
    else next = pct < 30 ? '30% → 徽章 2' : pct < 60 ? '60% → 徽章 3' : pct < 100 ? '100% → 徽章 5' : pct < 150 ? '150% → 徽章 8' : pct < 200 ? '200% → 徽章 10' : '全部達成';
    box.innerHTML = '<div style="color:#fcd34d;font-weight:700">⚔️ ' + esc(r.boss) + (r.mode === 'solo' ? '・單人' : '') + ' <span style="float:right;color:#fde68a">' + mmss(r.until - Date.now()) + '</span></div>'
      + '<div>已削下 <b style="color:#fde68a">' + big(r.dmg) + '</b>／' + big(r.cap) + '</div>'
      + '<div style="height:6px;background:#1e293b;border-radius:3px;overflow:hidden;margin:3px 0"><i style="display:block;height:100%;width:' + Math.min(100, pct).toFixed(1) + '%;background:#f59e0b"></i></div>'
      + '<div><b>' + (Math.floor(pct * 10) / 10) + '%</b><span style="float:right;color:#94a3b8">' + next + '</span></div>';
  };
  // 重新整理：還在戰場上就把這一場結算掉
  if (typeof W.loadGame === 'function') {
    var oLoad = W.loadGame;
    W.loadGame = function () {
      var r0 = oLoad.apply(this, arguments);
      try { var r = run(); if (r) setTimeout(function () { finish(Date.now() >= r.until ? 'time' : 'leave'); }, 500); } catch (e) {}
      return r0;
    };
    Object.keys(oLoad).forEach(function (k) { if (!(k in W.loadGame)) W.loadGame[k] = oLoad[k]; });
  }

  // ── 全服排行（一個難度一個榜，每天結算，前 3 名給世界王遺物袋子）──
  //   伺服器：旅人那一台（lineage-heartbeat）的 /wb/report、/wb/top、/wb/claim；伺服器還沒更新時這一區只顯示「尚未開通」，不影響挑戰。
  var HB = function () { return W.AFK_HEARTBEAT && W.AFK_HEARTBEAT.api && W.AFK_HEARTBEAT.api() ? W.AFK_HEARTBEAT : null; };
  var req = function (path, extra) {
    var H = HB(); if (!H) return Promise.reject(new Error('排行尚未開通'));
    return H.ensureId().then(function (id) {
      return fetch(H.api() + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ uid: id.uid, token: id.token }, extra || {})) });
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.status === 404) throw new Error('排行尚未開通');
        if (!r.ok) { var e = new Error(String(d.error || '').replace(/。+$/, '') || ('連線失敗（' + r.status + '）')); e.status = r.status; throw e; }
        return d;
      });
    });
  };
  var report = function (r) {
    if (!r || r.reported || r.mode !== 'normal' || !(r.dmg > 0)) return;
    var p = P(); r.day = r.day || dayKey();
    req('/wb/report', { day: r.day, tier: r.tier, dmg: Math.floor(r.dmg), name: String(p && p.name || '').slice(0, 24), cls: p && p.cls, lv: p && p.lv }).then(function () { r.reported = true; try { saveGame(); } catch (e) {} }).catch(function (e) { if (e.status === 409 || e.status === 410) r.reported = true; });
  };
  setInterval(function () { try { var p = P(), s = p && p.afkWb; if (s && s.run && s.run.done && !s.run.reported && s.run.mode === 'normal' && Date.now() - s.run.start < 6 * 3600000) report(s.run); } catch (e) {} }, 120000);
  var rank = { tier: '', rows: null, mine: null, claim: null, err: '', busy: false };
  var loadRank = function (div) {
    var p = P(), tier = tierOf(p); if (!tier || rank.busy) return; rank.busy = true; rank.tier = tier;
    req('/wb/top', { day: dayKey(), tier: tier }).then(function (d) { rank.rows = d.top || []; rank.mine = d.mine || null; rank.claim = d.claim || null; rank.err = ''; }).catch(function (e) { rank.rows = null; rank.err = e.message; }).then(function () { rank.busy = false; if (div && div.isConnected) paint(div, true); });
  };
  var claimRank = function (div) {
    if (!rank.claim || rank.busy) return; rank.busy = true;
    req('/wb/claim', { day: rank.claim.day, tier: rank.claim.tier }).then(function (d) { var n = Math.max(0, Math.min(3, Math.floor(Number(d.bags) || 0))); if (n) { give('afk_wb_bag', n); sys('<span class="font-bold text-fuchsia-300">' + esc(rank.claim.day) + ' 的排行第 ' + esc(d.rank) + ' 名，獲得世界王遺物袋子 ×' + n + '。</span>'); try { saveGame(); } catch (e) {} } rank.claim = null; }).catch(function (e) { rank.err = e.message; }).then(function () { rank.busy = false; if (div && div.isConnected) paint(div, true); });
  };
  var rankHtml = function () {
    var body;
    if (rank.err) body = '<div style="color:#94a3b8;font-size:12.5px;margin-top:4px">' + esc(rank.err) + '。</div>';
    else if (!rank.rows) body = '<div style="color:#94a3b8;font-size:12.5px;margin-top:4px">讀取中……</div>';
    else body = (rank.rows.length ? rank.rows.slice(0, 10).map(function (x, i) { return '<div style="display:flex;gap:8px;margin-top:3px"><b style="width:26px;color:' + (i < 3 ? '#fde68a' : '#94a3b8') + '">' + (i + 1) + '</b><span style="flex:1">' + esc(x.name) + '</span><span>' + big(x.dmg) + '</span></div>'; }).join('') : '<div style="color:#94a3b8;font-size:12.5px;margin-top:4px">今天還沒有人上榜。</div>')
      + (rank.mine ? '<div style="margin-top:4px;color:#93c5fd">你今天：第 ' + esc(rank.mine.rank) + ' 名，' + big(rank.mine.dmg) + '</div>' : '')
      + (rank.claim ? '<div style="margin-top:6px"><button type="button" class="btn" data-wbclaim="1">領取 ' + esc(rank.claim.day) + ' 的排行獎勵</button></div>' : '');
    return '<div style="border:1px solid #334155;border-radius:8px;padding:8px 10px;margin-top:8px"><b style="color:#fde68a">今日排行' + (rank.tier ? '・' + TIER_N[rank.tier] : '') + '</b>　每天結算，前 3 名各得世界王遺物袋子' + body + '</div>';
  };

  // ── 巔峰點數藥水：喝了巔峰等級 +1（一轉 Lv100 開放巔峰之後才能喝；滿級不能喝）──
  var drink = function () {
    var p = P(), G = W.LineageGrowth, C = W.LineageGrowthCore; if (!p || !G || !C) return '現在不能使用';
    if (p.classicMode) return '經典模式不能使用';
    var g = null; try { g = G.read(p); } catch (e) {}
    if (!g || !g.paragon || !(Number(p.rebirth) >= 1) || !(Number(p.lv) >= 100)) return '一轉 Lv100 開放巔峰之後才能使用';
    if (g.paragon.level >= C.PMAX) return '巔峰等級已經到頂了';
    if (!K.take(POTION, 1)) return '身上沒有巔峰點數藥水';
    g.paragon.level += 1;
    try { G.sync(); } catch (e) {} try { calcStats(); updateUI(); renderTabs(true); saveGame(); } catch (e) {}
    sys('<span class="font-bold text-yellow-300">你喝下巔峰點數藥水，巔峰等級提升到 ' + g.paragon.level + '。</span>');
    return '';
  };
  DB.items[POTION].noUse = false; DB.items[POTION].eff = 'afk_paragon_potion';
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (uid) {
      var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uid; }), d = it && DB.items[it.id];
      if (d && d.eff === 'afk_paragon_potion') { var w = drink(); if (w) sys('<span class="text-rose-300">' + esc(w) + '。</span>'); try { if (typeof closeModal === 'function') closeModal(); } catch (e) {} return; }
      return oUse.apply(this, arguments);
    };
    Object.keys(oUse).forEach(function (k) { if (!(k in W.useItem)) W.useItem[k] = oUse[k]; });
    try { (0, eval)('useItem = window.useItem'); } catch (e) {}
  }

  // ── 諾恩的面板 ──
  //   直接生效的兌換（不是換道具）：守城戰免戰符、聖衣點亮
  W.__afkSiegePass = function (p) { return !!(p && p.afkSiegePass && p.afkSiegePass === weekKey()); };
  var SPECIAL = {
    pass: { tier: 'mad', n: '守城戰免戰符', cost: 20, tip: '這一週不會有人來攻你的城（到星期日為止）。每週 1 次。' },
    light: { tier: 'dream', n: '聖衣點亮', cost: 60, tip: '替一件還在封印型態的聖衣解除封印。不能用來升星，也不能恢復光輝。每週 1 次。' }
  };
  var clothRows = function () { try { return W.AFK_CARD_ASCENSION.catalog.samsara.filter(function (r) { return !r.unique; }); } catch (e) { return []; } };
  var sealedCloth = function () { var p = P(), s = (p && p.cardAscension) || {}; return clothRows().filter(function (r) { return (s.owned || {})[r.id] && (s.sealed || {})[r.id]; }); };
  var special = function (key, arg) {
    var p = P(), s = store(), e = SPECIAL[key]; if (!p || !s || !e) return '沒有這個兌換項目';
    if (!on() || !W.__giranTester) return '世界王還在準備中';
    if ((Number(s.wkBuy['sp_' + key]) || 0) >= 1) return '這週已經換過了';
    if (K.have(BADGE[e.tier]) < e.cost) return DB.items[BADGE[e.tier]].n + '不夠（需要 ' + e.cost + ' 個）';
    if (key === 'pass') { if (W.__afkSiegePass(p)) return '這一週已經免戰了'; }
    if (key === 'light') { var A2 = W.AFK_CARD_ASCENSION; if (!A2 || !A2.grantClothVoucher) return '聖衣還沒開放'; var r = A2.grantClothVoucher(arg, 'light'); if (!r.ok) return r.msg; sys('<span class="font-bold text-yellow-300">' + esc(r.text || '聖衣解除了封印。') + '</span>'); }
    K.take(BADGE[e.tier], e.cost); s.wkBuy['sp_' + key] = 1;
    if (key === 'pass') { p.afkSiegePass = weekKey(); sys('<span class="font-bold text-amber-200">守城戰免戰符生效：這一週不會有人來攻你的城。</span>'); }
    try { calcStats(); updateUI(); renderTabs(true); saveGame(); } catch (er) {}
    return '';
  };
  var specialHtml = function (tier, s, have) {
    return Object.keys(SPECIAL).filter(function (k) { return SPECIAL[k].tier === tier; }).map(function (k) {
      var e = SPECIAL[k], used = Number(s.wkBuy['sp_' + k]) || 0, no = have < e.cost || used >= 1;
      if (k === 'light') {
        var l = sealedCloth();
        return '<div style="margin-top:6px"><span>' + e.n + '<span style="color:#94a3b8;font-size:12.5px">　' + e.tip + '（已換 ' + used + '）</span></span>'
          + (l.length ? l.map(function (r) { return '<div style="display:flex;align-items:center;gap:8px;margin-top:4px;padding-left:12px"><span style="flex:1">' + esc(r.n) + '（封印型態）</span><button type="button" class="btn" data-wbsp="light:' + esc(r.id) + '"' + (no ? ' disabled style="opacity:.5"' : '') + '>' + e.cost + ' 徽章</button></div>'; }).join('') : '<div style="color:#94a3b8;font-size:12.5px;padding-left:12px">你沒有還在封印型態的聖衣。</div>') + '</div>';
      }
      var on2 = k === 'pass' && W.__afkSiegePass(P());
      return '<div style="display:flex;align-items:center;gap:8px;margin-top:6px"><span style="flex:1">' + e.n + '<span style="color:#94a3b8;font-size:12.5px">　' + e.tip + (on2 ? '<b style="color:#86efac">（這一週生效中）</b>' : '') + '</span></span><button type="button" class="btn" data-wbsp="' + k + ':"' + (no || on2 ? ' disabled style="opacity:.5"' : '') + '>' + e.cost + ' 徽章</button></div>';
    }).join('');
  };
  var shopHtml = function (s) {
    fillShop();
    return ['rift', 'dream', 'mad'].map(function (tier) {
      var have = K.have(BADGE[tier]), rows = (SHOP[tier] || []).filter(function (e) { return DB.items[e.id]; });
      if (!have && !rows.length) return '';
      return '<div style="border:1px solid #334155;border-radius:8px;padding:8px 10px;margin-top:8px"><b style="color:#fde68a">' + esc(DB.items[BADGE[tier]].n) + '兌換</b>　身上 ' + have + ' 個'
        + (rows.length ? rows.map(function (e, i) {
          var used = Number(s.wkBuy[e.id]) || 0, lim = e.wk ? '（每週 ' + e.wk + ' 次，已換 ' + used + '）' : '', no = have < e.cost || (e.wk && used >= e.wk);
          return '<div style="display:flex;align-items:center;gap:8px;margin-top:6px">' + K.itemIco(e.id, true) + '<span style="flex:1">' + esc(DB.items[e.id].n) + ' ×' + e.n + '<span style="color:#94a3b8;font-size:12.5px"> ' + lim + '</span></span><button type="button" class="btn" data-wbbuy="' + tier + ':' + SHOP[tier].indexOf(e) + '"' + (no ? ' disabled style="opacity:.5"' : '') + '>' + e.cost + ' 徽章</button></div>';
        }).join('') : '') + specialHtml(tier, s, have) + '</div>';
    }).join('');
  };
  var relicHtml = function () {
    var R = W.__afkWbRelic; if (!R) return '';
    var list = R.owned();
    return '<div style="border:1px solid #334155;border-radius:8px;padding:8px 10px;margin-top:8px"><b style="color:#fde68a">世界王遺物升級</b>　魄魂 ' + K.have(SOUL).toLocaleString()
      + '<div style="color:#94a3b8;font-size:12.5px">每升一級：所有傷害 +6%，帶 ★ 的數字 +8%。每級另外要 ' + R.COST_BLOOD.toLocaleString() + ' 血龍鑽；升 +5 還要一把 +0 的同名武器。</div>'
      + (list.length ? list.map(function (o) {
        var it = o.it, lv = Math.floor(Number(it.wbLv) || 0), w = R.upWhy(it), rnd = (it.wbRand || []).map(function (i) { return R.RAND[i]; }).join('、');
        return '<div style="display:flex;align-items:center;gap:8px;margin-top:6px">' + K.itemIco(it.id, true) + '<span style="flex:1">' + esc(DB.items[it.id].n) + ' +' + lv + '<span style="color:#94a3b8;font-size:12.5px">（' + o.where + '）' + (rnd ? '<br>附加：' + esc(rnd) : '') + (w && lv < 5 ? '<br><span style="color:#fca5a5">' + esc(w) + '</span>' : '') + '</span></span>'
          + (lv >= 5 ? '<span style="color:#fde68a">已滿</span>' : '<button type="button" class="btn" data-wbup="' + esc(it.uid) + '"' + (w ? ' disabled style="opacity:.5"' : '') + '>升 +' + (lv + 1) + '（魄魂 ' + R.COST_SOUL[lv] + '）</button>') + '</div>';
      }).join('') : '<div style="color:#94a3b8;font-size:12.5px;margin-top:4px">你還沒有世界王遺物。</div>') + '</div>';
  };
  var paint = function (div, keep) {
    if (!div) return; K.css();
    var p = P(), s = store();
    if (!on() || !W.__giranTester || !p || !s) { div.innerHTML = '<div class="afk-ax"><p class="ax-lore">「裂口還沒完全張開。等牠探出頭來，我會第一個告訴你。」</p><p style="font-size:15px;color:#fde68a;margin-top:10px">🚧 世界王準備中，敬請期待。</p></div>'; return; }
    var b = today(), tier = tierOf(p), wn = why('normal'), ws = why('solo');
    var btn = function (mode, label, w) { return '<button type="button" class="btn" data-wb="' + mode + '"' + (w ? ' disabled style="opacity:.5"' : '') + '>' + label + '</button>' + (w ? '<span style="color:#fca5a5;font-size:12.5px;margin-left:8px">' + esc(w) + '</span>' : ''); };
    div.innerHTML = '<div class="afk-ax">'
      + '<p class="ax-lore">「今天從裂口探出身的是' + esc(b.n) + '。牠打不倒，但削下多少力量，我都看在眼裡。」</p>'
      + '<p style="margin-top:8px">今天的世界王：<b style="color:#fcd34d">' + esc(b.n) + '</b>' + (b.mult > 1 ? '（獎勵 ×' + b.mult + '）' : '') + '　你的難度：<b>' + (tier ? TIER_N[tier] : '不符資格') + '</b></p>'
      + '<div style="border:1px solid #334155;border-radius:8px;padding:8px 10px;margin-top:8px"><b style="color:#fde68a">一般挑戰</b>　每天一次、5 分鐘' + (tier ? '、目標 ' + big(TIER_HP[tier]) : '') + '<br>'
      + '<span style="color:#94a3b8;font-size:12.5px">進場給徽章 1、30% 給 2、60% 給 3、100% 給 5、150% 給 8、200% 給 10。這週已拿 ' + s.wkBadge + '／' + WK_BADGE + '，身上最多 ' + HOLD_BADGE + ' 個。</span><div style="margin-top:6px">' + btn('normal', '進場', wn) + '</div></div>'
      + '<div style="border:1px solid #334155;border-radius:8px;padding:8px 10px;margin-top:8px"><b style="color:#fde68a">單人挑戰</b>　每天另外一次、5 分鐘、目標 ' + big(SOLO_HP) + '<br>'
      + '<span style="color:#94a3b8;font-size:12.5px">只有你自己上場，寵物和召喚物可以帶。獎勵是巔峰點數藥水：30% 給 1 瓶、60% 給 2 瓶、100% 給 3 瓶（這週已拿 ' + s.wkPotion + '／' + WK_POTION + '）。打滿 100% 後開啟挑戰：累計 250% 再 1 瓶、300% 再 1 瓶，不算在每週上限內。</span><div style="margin-top:6px">' + btn('solo', '單人進場', ws) + '</div></div>'
      + rankHtml()
      + shopHtml(s)
      + relicHtml()
      + '</div>';
    if (keep !== true) { rank.rows = null; rank.err = ''; loadRank(div); }
    div.onclick = function (e) {
      if (e.target.closest && e.target.closest('[data-wbclaim]')) { claimRank(div); return; }
      var b2 = e.target.closest && e.target.closest('[data-wbbuy]');
      if (b2 && !b2.disabled) { var a2 = b2.getAttribute('data-wbbuy').split(':'), w2 = buy(a2[0], Number(a2[1])); if (w2) sys('<span class="text-rose-300">' + esc(w2) + '。</span>'); paint(div, true); return; }
      var b4 = e.target.closest && e.target.closest('[data-wbsp]');
      if (b4 && !b4.disabled) { var a4 = b4.getAttribute('data-wbsp').split(':'), w4 = special(a4[0], a4[1]); if (w4) sys('<span class="text-rose-300">' + esc(w4) + '。</span>'); paint(div, true); return; }
      var b3 = e.target.closest && e.target.closest('[data-wbup]');
      if (b3 && !b3.disabled && W.__afkWbRelic) { var w3 = W.__afkWbRelic.upgrade(b3.getAttribute('data-wbup')); if (w3) sys('<span class="text-rose-300">' + esc(w3) + '。</span>'); paint(div, true); return; }
      var t = e.target.closest && e.target.closest('[data-wb]'); if (!t || t.disabled) return; enter(t.getAttribute('data-wb'));
    };
  };
  K.addNpc(TOWN, { id: NPC_ID, n: NPC_N, title: '世界王', type: 'quest', classicHide: true, d: '守著時空裂口的觀測者。她記下每一個從裂口探出身來的世界王，也記下每一位挑戰者。' });
  K.hookNpc(NPC_ID, NPC_N, '世界王', paint);
  W.__afkWorldBoss = { special: special, SPECIAL: SPECIAL, buy: buy, SHOP: SHOP, SOUL: SOUL, drink: drink, curBoss: curBoss, BOSSES: BOSSES, enter: enter, finish: finish, run: run, why: why, tierOf: tierOf, today: today, store: store, MAP: MAP, BOSS: BOSS, TIER_HP: TIER_HP, SOLO_HP: SOLO_HP, BADGE: BADGE, POTION: POTION };
  try { console.log('[AFK-worldboss] 已啟用：世界王（奇岩 時空觀測者 諾恩；目前只開給測試裝置）'); } catch (e) {}
})();
