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
  if (T && T.register) T.register({ id: 'worldboss', name: '世界王', group: '遊戲內容', desc: '多人會所：每天一場世界王，另有單人挑戰。' });
  var on = function () { return !T || T.enabled('worldboss'); };
  var MAP = 'afk_worldboss', MAP_N = '時空的裂口', TOWN = 'town_giran', NPC_ID = 'afk_npc_worldboss', NPC_N = '時空觀測者 諾恩';
  var BOSS = 'afk_worldboss_boss', FIGHT_MS = 5 * 60 * 1000, REAL_HP = 2e13;
  var TIER_N = { rift: '次元裂縫', dream: '夢域鏡', mad: '瘋狂席琳' }, TIER_HP = { rift: 5e11, dream: 1.5e11, mad: 5e10 }, SOLO_HP = 4e10;   // 12-03 13:49 Ping：照 PLM 實測約 80% 定——5,000 億、單人 400 億（夢域鏡、瘋狂席琳照 10：3：1 起算，再看開場輸出往上調）
  var LIFE_HP = 1e9, SEC = 10;
  // 每隻王各自的目標（次元難度；12-03 下午照 PLM 實測約 80% 定）。夢域鏡＝次元的 30%、瘋狂席琳＝10%（一般挑戰），單人不分難度。
  //   星期日：計時戰——前六隻各出場 35 秒，最後 90 秒是殷海薩的殘影，七隻削下的量合計（原本要一隻一隻打倒，實測 PLM 過不了）。
  var TIER_K = { rift: 1, dream: 0.3, mad: 0.1 }, GAUNT_K = 0.10, GAUNT_TICKS = 350;
  var CAP = {0: { solo: 600000e8, team: 6000000e8 }, 1: { solo: 600000e8, team: 6000000e8 }, 2: { solo: 600000e8, team: 6000000e8 }, 3: { solo: 600000e8, team: 6000000e8 }, 4: { solo: 600000e8, team: 6000000e8 }, 5: { solo: 600000e8, team: 6000000e8 }, 6: { solo: 600000e8, team: 6000000e8 } };   // 12-05 00:57 Ping：單人 60 兆、傭兵 600 兆（再 ×2）；12-04 00:57 Ping：每天都一樣——單人 5 兆、傭兵模式 50 兆
  var capOf = function (wd, mode, tier) { var c = (window.__giranTester && /^(127\.0\.0\.1|localhost)$/.test(location.hostname) && window.__wbCapTest) || CAP[wd] || {}; return mode === 'solo' ? (c.solo || 4e10) : (c.team || 5e11) * (TIER_K[tier] || 1); };
  var BADGE = { rift: 'afk_wb_badge_rift', dream: 'afk_wb_badge_dream', mad: 'afk_wb_badge_mad' }, POTION = 'afk_paragon_potion';
  var WK_BADGE = 60, HOLD_BADGE = 240, WK_POTION = 15;
  // 星期日=0 … 星期六=6（台灣時間）
  //   parts：同時在場的王（名字、借用外觀、屬性）；fast：王與小怪出手快幾倍；slow：我方出手間隔變幾倍；adds：叫小怪；ac／mr：高物防、高魔防
  var BOSSES = [
    { n: '殷海薩的殘影', proto: ['殷海薩', '巴風特'], mult: 1.5, gauntlet: true, adds: true, fast: 1.5, slow: 1.5, weakW: [], resW: [] },
    { n: '次元異變巨蟻女皇', proto: ['巨蟻女皇', '巴風特'], adds: true, fast: 3, shell: true, e: 'earth', weakW: ['單手鈍器', '雙手鈍器', '矛'], resW: ['匕首', '弓'] },
    { n: '星辰不死鳥', proto: ['不死鳥', '巴風特'], phoenix: true, e: 'fire', weakW: ['弓', '魔杖', '奇古獸'], resW: ['鋼爪', '雙刀'] },
    { n: '永夜冰之女王', proto: ['冰之女王', '巴風特'], adds: true, slow: 3, e: 'water', weakW: ['雙手劍', '單手劍', '鎖鏈劍'], resW: ['魔杖', '奇古獸'] },
    { n: '至高死亡騎士', proto: ['死亡騎士', '巴風特'], adds: true, ac: -160, eleRule: 'immune', weakW: ['魔杖', '奇古獸', '單手鈍器'], resW: ['匕首', '雙刀'], parts: [['至高死亡騎士・炎', 'fire'], ['至高死亡騎士・潮', 'water'], ['至高死亡騎士・嵐', 'wind'], ['至高死亡騎士・岩', 'earth']] },
    { n: '地獄使者巴風特', proto: ['巴風特'], adds: true, mr: 220, e: 'wind', weakW: ['匕首', '雙刀', '鋼爪'], resW: ['魔杖', '奇古獸'], parts: [['地獄使者巴風特', 'none'], ['地獄使者巴列斯', 'none', ['巴列斯', '巴風特']]] },
    { n: '裂縫四龍', proto: ['安塔瑞斯', '巴風特'], adds: true, eleRule: 'beat', weakW: ['矛', '弓', '鎖鏈劍'], resW: ['單手鈍器', '雙手鈍器'], parts: [['被侵蝕的地龍', 'earth', ['安塔瑞斯']], ['被侵蝕的水龍', 'water', ['法利昂', '安塔瑞斯']], ['被侵蝕的火龍', 'fire', ['巴拉卡斯', '安塔瑞斯']], ['被侵蝕的風龍', 'wind', ['林德拜爾', '安塔瑞斯']]] }
  ];
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = K.esc, sys = L.sys;
  var fmt = function (n) { return Math.floor(Number(n) || 0).toLocaleString(); };
  var cm = function (x) { try { return x.toLocaleString('en-US', { maximumFractionDigits: 2 }); } catch (e) { return String(x); } };
  var big = function (n) { n = Number(n) || 0; return n >= 1e16 ? cm(Math.floor(n / 1e14) / 100) + ' 京' : n >= 1e12 ? cm(Math.floor(n / 1e10) / 100) + ' 兆' : n >= 1e8 ? cm(Math.floor(n / 1e6) / 100) + ' 億' : n >= 1e4 ? cm(Math.floor(n / 100) / 100) + ' 萬' : fmt(n); };
  var mmss = function (ms) { var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); s %= 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; };
  var tw = function () { return new Date(Date.now() + 8 * 3600000); };
  // 場內時間照遊戲的拍數走（一拍 0.1 秒）：卡頓或快轉都不會多打或少打
  var TN = function () { try { var s0 = P() && P().afkWb, r = s0 && s0.run; if (r && !r.done && r.start) return r.start + (r.ticks || 0) * 100; } catch (e) {} return Date.now(); };   // 用 getUTC* 讀＝台灣時間
  var dayKey = function () { return tw().toISOString().slice(0, 10); };
  var weekKey = function () { var d = tw(), wd = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - wd); return d.toISOString().slice(0, 10); };   // 週一為一週的開始
  var wdNow = function () { if (W.__giranTester && /^(127\.0\.0\.1|localhost)$/.test(location.hostname) && W.__wbDay != null) return Number(W.__wbDay) % 7; return tw().getUTCDay(); };   // __wbDay：測試裝置在主控台指定星期幾（測試用）
  var today = function () { return BOSSES[wdNow()]; };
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
  L.addItem(BADGE.mad, { n: '瘋狂席琳徽章', type: 'misc', c: 'text-rose-300', img: 'assets/icons/items/品質鑽石.png', noUse: true, d: '在瘋狂席琳的世界擊退世界王的證明。可以在多人會所換取獎勵。' });
  L.addItem(BADGE.dream, { n: '夢域鏡徽章', type: 'misc', c: 'text-sky-300', img: 'assets/icons/items/品質鑽石.png', noUse: true, d: '在夢域鏡擊退世界王的證明。可以在多人會所換取獎勵。' });
  L.addItem(BADGE.rift, { n: '次元裂縫徽章', type: 'misc', c: 'text-violet-300', img: 'assets/icons/items/品質鑽石.png', noUse: true, d: '在次元裂縫擊退世界王的證明。可以在多人會所換取獎勵。' });
  L.addItem(POTION, { n: '巔峰點數藥水', type: 'misc', c: 'text-yellow-300', img: 'assets/icons/items/品質鑽石.png', noUse: true, d: '凝著世界王殘響的藥水，能讓巔峰等級提升 1 級。' });

  var SOUL = 'afk_wb_soul';
  L.addItem(SOUL, { n: '魄魂', type: 'misc', c: 'text-fuchsia-300', img: 'assets/icons/items/品質鑽石.png', noUse: true, d: '世界王被削下的一縷魂。世界王遺物只能用它來升級。' });
  // 徽章兌換（價格照 12-02 草案；還沒有對應道具的項目先不列）
  var SHOP = {
    rift: [
      { id: POTION, n: 1, cost: 15 },   // 12-04 11:16 Ping：60 → 15，拿掉每週一次的限制
      { id: 'afk_fate_unlock', n: 1, cost: 12 },
      { id: 'afk_void_stone', n: 1, cost: 8 },
      { id: SOUL, n: 2, cost: 1 }
    ],
    dream: [], mad: []
  };
  //   夢域鏡、瘋狂席琳徽章（12-03）：草案寫的是「某某材料」，這裡先對到現有的道具；用名字找，找不到的就不列
  //   材料箱（12-03 12:39 Ping 同意）：打開隨機給其中一樣
  var BOX = {
    afk_wb_box_mad: { n: '瘋狂席琳材料箱', tier: 'mad', c: 'text-rose-300', pool: [['瘴氣魔石', 20, 35], ['骸骨魔石', 10, 35], ['席琳結晶', 10, 25], ['afk_void_stone', 1, 5]] },
    afk_wb_box_dream: { n: '夢域鏡材料箱', tier: 'dream', c: 'text-sky-300', pool: [['夢艷結晶', 10, 30], ['回夢水晶', 10, 25], ['哀石結晶', 20, 25], ['席琳結晶', 15, 15], ['afk_yin_stone', 1, 5]] },
    afk_wb_box_rift: { n: '次元材料箱', tier: 'rift', c: 'text-violet-300', pool: [['afk_dim_crystal', 10, 30], ['afk_rift_shard', 10, 30], ['afk_rd_sand', 5, 15], ['afk_rd_water', 5, 15], ['afk_rd_thread', 1, 7], ['afk_dim_xcrystal', 1, 3]] }
  };
  Object.keys(BOX).forEach(function (id) { L.addItem(id, { n: BOX[id].n, type: 'misc', c: BOX[id].c, img: 'assets/icons/items/品質鑽石.png', d: '在多人會所換來的箱子，打開後隨機得到一樣材料。' }); DB.items[id].noUse = false; DB.items[id].eff = 'afk_wb_box'; });
  var openBox = function (id) {
    var bx = BOX[id]; if (!bx) return '這不是材料箱';
    var pool = bx.pool.map(function (e) { return [DB.items[e[0]] ? e[0] : byName(e[0]), e[1], e[2]]; }).filter(function (e) { return e[0]; });
    if (!pool.length) return '箱子是空的';
    if (!K.take(id, 1)) return '身上沒有' + bx.n;
    var tot = pool.reduce(function (n, e) { return n + e[2]; }, 0), x = Math.random() * tot, pk = pool[pool.length - 1];
    for (var i = 0; i < pool.length; i++) { x -= pool[i][2]; if (x < 0) { pk = pool[i]; break; } }
    try { gainItem(pk[0], pk[1], true, true); } catch (e) {}
    sys('<span class="text-amber-200">打開' + esc(bx.n) + '：' + esc(DB.items[pk[0]].n) + ' ×' + pk[1] + '。</span>');
    return '';
  };
  var byName = function (n) { for (var k in DB.items) if (DB.items[k] && DB.items[k].n === n && !/~/.test(k)) return k; return null; };
  var fillShop = function () {
    if (fillShop.done) return; fillShop.done = 1;
    var add = function (tier, name, n, cost, wk) { var id = DB.items[name] ? name : byName(name); if (id) SHOP[tier].push({ id: id, n: n, cost: cost, wk: wk }); };
    SHOP.rift.push({ id: 'afk_wb_box_rift', n: 1, cost: 5 }); SHOP.dream.push({ id: 'afk_wb_box_dream', n: 1, cost: 5 }); SHOP.mad.push({ id: 'afk_wb_box_mad', n: 1, cost: 5 });
    add('mad', 'afk_card_mst_choice', 1, 30);
    // 轉生符石（寵物第三版；只能用世界王徽章換）：三種徽章都能換，30 個換 1 顆，三種合計每週 2 顆
    try { if (W.__afkPet3 && W.__afkPet3.on2 && W.__afkPet3.on2() && DB.items.afk_pet_rebirth) ['rift', 'dream', 'mad'].forEach(function (tr) { SHOP[tr].push({ id: 'afk_pet_rebirth', n: 1, cost: 30, wk: 2 }); if (DB.items.afk_egg_rift) SHOP[tr].push({ id: 'afk_egg_rift', n: 1, cost: 80 }); }); } catch (e) {}   // 裂縫龍蛋：徽章 80 個（Ping 12-04 18:21）
  };
  var buy = function (tier, idx) {
    fillShop();
    var p = P(), s = store(), e = (SHOP[tier] || [])[idx], d = e && DB.items[e.id]; if (!p || !s || !e || !d) return '沒有這個兌換項目';
    if (!on()) return '世界王還在準備中';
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
  // GPT 12-03 交付的八方向外觀（assets/anim/<名字>/d0～d7）：有圖的直接用自己的，沒有的才借原型的動畫
  var ART = { '次元異變巨蟻女皇': 1, '星辰不死鳥': 1, '永夜冰之女王': 1, '至高死亡騎士・炎': 1, '至高死亡騎士・潮': 1, '至高死亡騎士・嵐': 1, '至高死亡騎士・岩': 1, '地獄使者巴風特': 1, '地獄使者巴列斯': 1, '殷海薩的殘影': 1, '被侵蝕的地龍': 1, '被侵蝕的水龍': 1, '被侵蝕的火龍': 1, '被侵蝕的風龍': 1 };
  var useArt = function (id, name, artName) {
    try {
      if (typeof MOB_ANIM_8DIR !== 'undefined') MOB_ANIM_8DIR.add(artName);
      try { if (typeof MOB_ANIM_NAMES !== 'undefined') MOB_ANIM_NAMES.add(artName); } catch (e) {}
      if (typeof MOB_ANIM_ALIAS !== 'undefined') { if (name === artName) delete MOB_ANIM_ALIAS[name]; else MOB_ANIM_ALIAS[name] = artName; }
      DB.mobs[id].img = 'assets/anim/' + artName + '/d5/idle_0.png';
      regArt(artName);
      try { if (name === artName) W.__afkArtBig.set(name, /^被侵蝕的/.test(name) ? 'afk-art-huge' : 'afk-art-big'); } catch (e2) {}
    } catch (e) {}
  };
  // 借原型的設定時，登場／狂暴的名條要寫自己的名字；有自己外觀的，原型專用的影子、武器特效、位移設定都不沿用
  var ownLook = function (name, hasArt) {
    var G = function (n) { try { return (0, eval)(n); } catch (e) { return null; } };
    try { var fx = G('BOSS_ENTRANCE_FX'); if (fx && fx[name]) fx[name] = Object.assign({}, fx[name], { label: name }); } catch (e) {}
    if (!hasArt) return;
    ['MOB_ANIM_SPRITE_SHADOW', 'MOB_ANIM_WEAPON_FX', 'MOB_ANIM_WEAPON_FX2', 'MOB_ANIM_BIG', 'MOB_ANIM_SMALL', 'MOB_ANIM_BAKED_SHADOW'].map(G).forEach(function (s) { try { if (s && s.delete) s.delete(name); } catch (e) {} });
    ['MOB_YLIFT', 'MOB_ANIM_SKILL_FX', 'MOB_ANIM_DEATH_FX'].map(G).forEach(function (o) { try { if (o) delete o[name]; } catch (e) {} });
  };
  // 八方向新圖的登記：幀數（免得一張張試）、腳的位置、走路／技能動作。四龍的畫布比較大（448×400），其他 320×288，眷屬 192×176
  var regArt = function (name) {
    if (regArt.done[name]) return; regArt.done[name] = 1;
    var G = function (n) { try { return (0, eval)(n); } catch (e) { return null; } };
    var origin = /^被侵蝕的/.test(name) ? [224, 368] : name === '世界王的眷屬' ? [96, 151] : [160, 251];
    var F = { idle: 4, attack: 4, hurt: 2, death: 4, skill: 8, walk: 8 }; if (name === '星辰不死鳥') F.rebirth = 12;
    try { var man = G('ANIM_MANIFEST'); if (man) { var e = {}; for (var d = 0; d < 8; d++) for (var a in F) e['d' + d + '/' + a + '_'] = F[a]; man['assets/anim/' + name] = e; } } catch (er) {}
    try { var w = ['0']; for (var i = 1; i < F.walk; i++) w.push(i + 'w'); (W.GiranLocalArt = W.GiranLocalArt || {})[name] = { origin: origin, walk: [w, [], []] }; } catch (er2) {}
  };
  regArt.done = {};
  // 世界王／遠征王畫大一號，不然會被自己的隊伍擋住：一般的王高度上限 185px → 240px，裂縫四龍 → 278px（腳的位置不動，只往上、往兩邊長）
  try {
    W.__afkArtBig = W.__afkArtBig || new Map();
    var bigCss = document.createElement('style'); bigCss.textContent = '#battle-view.area-fit .mob-target .mob-img-inner.mob-anim.afk-art-big img{max-height:min(240px,27vh)!important}#battle-view.area-fit .mob-target .mob-img-inner.mob-anim.afk-art-huge img{max-height:min(278px,31vh)!important}'; document.head.appendChild(bigCss);
  } catch (e) {}
  var castAnim = function (k, idx) { try { if (state.ff || typeof _mobAnimTrigger !== 'function') return; bosses().forEach(function (m, i) { if (idx != null && i !== idx) return; if (k !== 'rebirth' && m._animAct && m._animAct.k === 'rebirth') return; _mobAnimTrigger(m, k || 'skill'); }); } catch (e) {} };
  try { Object.keys(ART).concat(['世界王的眷屬', '遺跡的巨人王', '白之王', '黑之王', '裂口的守望者']).forEach(regArt); } catch (e) {}
  // 自由走動的戰場：用自己的場景圖（沒登記的話會被排到一張不相干的野外地圖上）
  var regPlate = function () {
    try {
      var pv = W.AFK_DIMENSION_VIEW && W.AFK_DIMENSION_VIEW.paintings; if (!pv || pv[MAP]) return;
      pv[MAP] = { outline: [[12, 60], [30, 54], [70, 54], [90, 60], [96, 68], [84, 80], [60, 88], [40, 88], [20, 82], [6, 70]].map(function (q) { return [q[0] / 100, q[1] / 100]; }), start: [0.5, 0.70], front: [], holes: [] };
    } catch (e) {}
  };
  try { regPlate(); W.addEventListener('load', regPlate); setTimeout(regPlate, 3000); } catch (e) {}
  var FREE = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);   // 本機測試版：不限次數、不看開放日（正式站不受影響）
  var MINION = 'afk_worldboss_minion';
  var mkMob = function (id, name, protoNames, over) {
    var pk = protoByNames(protoNames), base = pk ? JSON.parse(JSON.stringify(DB.mobs[pk])) : {};
    Object.keys(base).forEach(function (k) { if (/^(n|afkTtmi|hard|img|transformTo|regenHp|regenFix|regenEvery)$/.test(k) || /drop|loot|item/i.test(k)) delete base[k]; });
    DB.mobs[id] = Object.assign(base, { n: name, lv: 100, exp: 0, goldMin: 0, goldMax: 0, noGold: true, beh: '主動' }, over);
    if (pk && DB.mobs[pk].img) DB.mobs[id].img = DB.mobs[pk].img;
    try { L.aliasAnim(name, pk ? DB.mobs[pk].n : protoNames[0]); } catch (e) {}
    if (ART[name]) useArt(id, name, name); else if (over && over.afkWbMinion) useArt(id, name, '世界王的眷屬');
    ownLook(name, !!ART[name] || !!(over && over.afkWbMinion));
    if (over && over.afkWbMinion) { delete DB.mobs[id].rageHpPct; try { var fx0 = (0, eval)('BOSS_ENTRANCE_FX'); if (fx0) delete fx0[name]; } catch (e) {} }   // 眷屬不是王：不跳登場／狂暴名條
    return DB.mobs[id];
  };
  //   定義這一場要用的王（多隻的話是 BOSS、BOSS_1、BOSS_2…）與小怪
  var defineBoss = function (b) {
    b = b || today();
    var parts = b.parts || [[b.n, b.e || 'none']];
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
    try { SPECIAL_AREA_BG[MAP] = 'world/art/wb/scene/world_boss_rift.jpg'; } catch (e) {}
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
    try { bosses().forEach(function (m) { m._rrBorn = m._rrBorn || 1; m._rrBar = 2; m._rrShield = 0; m._rrShieldMax = 0; watch(m); }); } catch (e) {}   // 世界王沒有次元裂縫的魔法屏障（不然只有穿透的傷害打得到血）
    try { mapState.targetIdx = slots[0]; } catch (e) {}
    try { if (!state.ff) renderMobs(); } catch (e) {}
  };
  // 12-05：動態階段（afk-wbstage）——進場時記下這一場的階段、目標倍數與輸出壓制
  var WBS = function () { return W.__afkWbStage || null; };
  var wbsMode = function (mode) { return mode === 'solo' ? 'solo' : 'team'; };
  var wbsGet = function (mode) { var S = WBS(); return S ? S.get(wbsMode(mode)) : 1; };
  var wbsHp = function (mode) { var S = WBS(); return S ? S.hp(wbsMode(mode), wbsGet(mode)) : 1; };
  var wbsSup = function (mode) { var S = WBS(); return S ? S.sup(wbsMode(mode), wbsGet(mode)) : 1; };
  var why = function (mode) {
    var p = P(), s = store(); if (!p || !s) return '沒有角色';
    if (!on()) return '世界王目前關閉中';
    if (p.classicMode) return '經典模式沒有世界王';
    if (p.dead) return '倒下的時候不能挑戰';
    if (run() || (W.__afkWbRaid && W.__afkWbRaid.run && W.__afkWbRaid.run())) return '這一場還沒結束';
    if (ffBusy()) return '離線掛機還在結算，等它跑完再來';
    try { if (typeof currentRoleMercenaryEmployer === 'function' && currentRoleMercenaryEmployer()) return '受僱當傭兵的時候不能挑戰，先解散傭兵契約'; } catch (e) {}
    if (!tierOf(p)) return '只有瘋狂席琳、夢域鏡、次元裂縫的角色可以挑戰';
    if (!FREE && (mode === 'solo' ? s.solo : s.normal)) return '今天已經打過了，明天再來';
    return '';
  };
  var enter = function (mode) {
    regPlate();
    var p = P(), s = store(), w = why(mode); if (w) { sys('<span class="text-rose-300">' + esc(w) + '。</span>'); return false; }
    var b = today(), tier = tierOf(p);
    try { if (typeof closeNpcInteraction === 'function') closeNpcInteraction(); } catch (e) {}
    try { if (typeof closeTownFloatWindow === 'function') closeTownFloatWindow(); } catch (e) {}
    if (mode === 'solo') s.solo = 1; else s.normal = 1;   // 進場就算用掉今天這一次
    s.run = { mode: mode === 'solo' ? 'solo' : 'normal', tier: tier, wd: wdNow(), phase: 0, phaseBase: 0, boss: b.n, mult: b.mult || 1, cap: capOf(wdNow(), mode, tier) * wbsHp(mode), stage: wbsGet(mode), sup: wbsSup(mode), start: Date.now(), until: Date.now() + FIGHT_MS, dmg: 0, done: false };
    mapState.current = MAP; p.lastBattleMap = MAP; mapState.forceBoss = false;
    placeBoss();
    sys('<span class="font-bold" style="color:#fcd34d">⚔️ 世界王「' + esc(b.n) + '」現身！' + (mode === 'solo' ? '單人挑戰：只有你自己上場，傭兵在場邊等候。' : TIER_N[tier] + '難度。') + '5 分鐘內盡量削下牠的力量。</span>');
    try { if (typeof _vfxClearAll === 'function') _vfxClearAll(); } catch (e) {}
    try { calcStats(); } catch (e) {}
    showBattle(); hud();
    return true;
  };
  var give = function (id, n) { if (!(n > 0)) return 0; try { gainItem(id, n, true, true); return n; } catch (e) { console.warn('[AFK-worldboss] 發獎', e); return 0; } };
  var settle = function (r) {
    var s = store(), day = BOSSES[r.wd] || {}, out = [];
    //   星期日：六隻都打倒才算世界王獎勵（百分比只看對殷海薩的殘影打出的量）；沒打完只有參加獎
    var pct = r.dmg / r.cap * 100;
    if (r.mode === 'solo') {
      var base = pct >= 100 ? 3 : pct >= 60 ? 2 : pct >= 30 ? 1 : 0, got = Math.min(base, Math.max(0, WK_POTION - s.wkPotion));
      var extra = (pct >= 250 ? 1 : 0) + (pct >= 300 ? 1 : 0);
      s.wkPotion += got;
      var sm = (WBS() && r.stage) ? WBS().rewardMul(r.stage) : 1, potB = WBS() ? WBS().bound(POTION) : POTION;   // 12-05：單人每升一階獎勵 ×1.5，直接拿到的是綁定版
      var n = give(potB, Math.round((got + extra) * sm));
      if (n) out.push(DB.items[potB].n + ' ×' + n + (extra ? '（含挑戰獎勵）' : ''));
      if (base > got) out.push('這週的藥水已達上限 ' + WK_POTION + ' 瓶');
      // 寵物材料包（寵物第三版；升星材料只從這裡來）：30% 1 包、60% 2 包、100% 3 包、250% 4 包、300% 5 包
      try {
        if (W.__afkPet3 && W.__afkPet3.on2 && W.__afkPet3.on2() && DB.items.afk_pet_pack) {
          var pk = pct >= 300 ? 5 : pct >= 250 ? 4 : pct >= 100 ? 3 : pct >= 60 ? 2 : pct >= 30 ? 1 : 0;
          pk = Math.round(pk * sm);
          var pkB = WBS() ? WBS().bound('afk_pet_pack') : 'afk_pet_pack';
          if (give(pkB, pk)) out.push(DB.items[pkB].n + ' ×' + pk);
        }
      } catch (e) {}
    } else {
      var want = pct >= 200 ? 10 : pct >= 150 ? 8 : pct >= 100 ? 5 : pct >= 60 ? 3 : pct >= 30 ? 2 : 1;
      want = Math.round(want * (r.mult || 1));
      var id = BADGE[r.tier], room = Math.max(0, Math.min(WK_BADGE - s.wkBadge, HOLD_BADGE - holding(id))), g = Math.min(want, room);
      s.wkBadge += g;
      if (give(id, g)) out.push(DB.items[id].n + ' ×' + g);
      if (want > g) out.push(s.wkBadge >= WK_BADGE ? '這週的徽章已達上限 ' + WK_BADGE + ' 個' : '身上的徽章已達上限 ' + HOLD_BADGE + ' 個');
      try { if (WBS() && r.stage) out = out.concat(WBS().stageRewards(r.stage, pct)); } catch (e) {}   // 12-05：第 2 階起的材料箱、第 5 階的世界王遺物
    }
    r.pct = Math.floor(pct * 10) / 10; r.reward = out.join('；');
    return out;
  };
  var finish = function (reason) {
    var r = run(); if (!r) return;
    if (here() && reason !== 'ff' && !ffBusy()) { r.raw = (r.raw || 0) + gained(r, P()); r.dmg = Math.max(r.dmg || 0, r.raw * (1 + wbBonus(P())) * (r.sup || 1)); }
    r.done = true; r.why = reason;
    try { if (soloBench) soloBack(); } catch (eB) {}   // 12-04：結束當下就把傭兵放回來（原本等 0.3 秒的定時檢查；分頁在背景時定時器會被瀏覽器拖慢）
    try { if (W.__giranTester && /^(127\.0\.0\.1|localhost)$/.test(location.hostname)) { var secT = Math.max(1, Math.round((r.ticks || 0) / 10)); sys('<span style="color:#94a3b8">（測試用）' + esc(r.boss) + '・' + (r.mode === 'solo' ? '單人' : '一般') + '：打了 ' + secT + ' 秒，王實際掉血 ' + big(r.hpAll || 0) + '，計分 ' + big(r.dmg || 0) + '，目前目標 ' + big(r.cap) + '。照這一場的輸出打滿 5 分鐘、要剛好 80%，目標約 ' + big((r.hpAll || 0) * 300 / secT / 0.8) + '。</span>'); } } catch (eT) {}
    var p = P(), out = [];
    try { out = settle(r); } catch (e) { console.warn('[AFK-worldboss] 結算', e); }
    try { if (W.__afkSunExp) W.__afkSunExp('wb'); } catch (e) {}   // 太陽神：每天第一場給這一級經驗的 5%
    try { report(r); } catch (e) {}
    try { if (WBS() && r.pct > 0) WBS().report(wbsMode(r.mode), r.pct, r.stage || 1); } catch (e) {}
    sys('<span class="font-bold" style="color:#fcd34d">⚔️ 世界王挑戰結束（' + (reason === 'time' ? '時間到' : reason === 'dead' ? '你倒下了' : reason === 'ff' ? '離線結算中斷了這一場' : '離開戰場') + '）：削下 ' + big(r.dmg) + '，達成 ' + r.pct + '%。' + (out.length ? '獲得：' + esc(out.join('；')) + '。' : '這次沒有拿到獎勵。') + '</span>');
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
  // 單人模式：傭兵不上場（不解散、不離隊，離開戰場就恢復）——連站在場上都不要，隊伍畫面與戰場都不算他們
  //   做法跟木人場的單人進場一樣：把傭兵名單暫時收起來，離場、存檔時放回（存檔永遠帶著原本的傭兵）
  var soloBench = null;
  var soloStow = function () { var p = P(); if (!p || soloBench) return; soloBench = { owner: p, list: p.allies || [], guards: p.guardsV2 }; p.allies = []; if (Array.isArray(p.guardsV2)) p.guardsV2 = [];   /* 12-04：城堡護衛也不上場 */ try { calcStats(); } catch (e) {} try { if (typeof updateUI === 'function') updateUI(); } catch (e) {} };
  var soloBack = function () { if (!soloBench) return; var b = soloBench; soloBench = null; try { if (b.owner && (!b.owner.allies || !b.owner.allies.length)) b.owner.allies = b.list; if (b.owner && Array.isArray(b.guards) && (!b.owner.guardsV2 || !b.owner.guardsV2.length)) b.owner.guardsV2 = b.guards; } catch (e) {} try { calcStats(); } catch (e) {} try { if (typeof updateUI === 'function') updateUI(); } catch (e) {} };
  if (typeof W.saveGame === 'function' && !W.saveGame.__wbSolo) {
    var oSaveSolo = W.saveGame;
    W.saveGame = function () {
      if (!soloBench || P() !== soloBench.owner) return oSaveSolo.apply(this, arguments);
      var cur = soloBench.owner.allies, curG = soloBench.owner.guardsV2; soloBench.owner.allies = soloBench.list; if (Array.isArray(soloBench.guards)) soloBench.owner.guardsV2 = soloBench.guards;
      try { return oSaveSolo.apply(this, arguments); } finally { soloBench.owner.allies = cur; soloBench.owner.guardsV2 = curG; }
    };
    W.saveGame.__wbSolo = 1; try { (0, eval)('saveGame = window.saveGame'); } catch (e) {}
  }
  setInterval(function () { try { if (soloNow()) { if (!soloBench) soloStow(); } else if (soloBench) soloBack(); } catch (e) {} }, 300);
  // 單人模式：傭兵、守衛不出手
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
          else if (ffBusy()) finish('ff');
          else {
            r.ticks = (r.ticks || 0) + 1;
            // 戰場上只留這一場放出來的王與牠叫的眷屬（其他途徑補進來的一律清掉，不然會多出好幾隻王一起被打）
            for (var qi = 0; qi < (mapState.mobs || []).length; qi++) { var qm = mapState.mobs[qi]; if (qm && !qm._wb && !qm.afkWbMinion) mapState.mobs[qi] = null; }
            if (!(r.reviveAt > TN()) && !bosses().some(function (m) { return !m._dead && m.curHp > 0; })) { r.banked = r.raw || 0; placeBoss(); }   // 王被即死之類的效果直接打倒時，不把整條血算進去
            r.raw = (r.raw || 0) + gained(r, p);   // raw＝實際算進去的量（含屬性規則）；dmg＝加上「對世界王傷害」加成後的計分
            if (!r.scaled && r.mode === 'normal' && r.tier !== 'rift' && !(BOSSES[r.wd] || {}).gauntlet && TN() - r.start >= 10000) { r.scaled = 1; var est = r.raw / ((TN() - r.start) / 1000) * 300; if (est > r.cap) { r.cap = est; sys('<span style="color:#fcd34d">世界王感應到你的力量，變得更難對付了。</span>'); } }
            r.dmg = Math.max(r.dmg || 0, r.raw * (1 + wbBonus(p)) * (r.sup || 1));   // 12-05：第 3 階起輸出壓制
            try { mech(r, p); } catch (e2) { console.warn('[AFK-worldboss] 機制', e2); }
            if (p.dead) finish('dead');
            else if (TN() >= r.until || Date.now() >= r.until + FIGHT_MS) finish('time');
          }
        }
        if (Date.now() - (hud.at || 0) > 500) hud();
      } catch (e) {}
      return r0;
    };
  }
  // ── 王的技能與機制（每秒跑一次）──
  var say = function (name, color, text, idx) { castAnim('skill', idx); try { L.clog('<span style="color:' + color + ';font-weight:700">【' + name + '】</span>' + text); } catch (e) {} };
  var nameOf = function (t) { return t === P() ? '你' : esc(t.name || t._allyName || t.n || '隊友'); };
  var team = function () { var r = run(), p = P(); if (r && r.mode === 'solo') return p && !p.dead ? [p] : []; try { return L.boss.party(); } catch (e) { return p ? [p] : []; } };
  var mhpOf = function (t) { return Number(t.mhp) || Number(t.maxHp) || Number(t.hp) || 1; };
  var hpOf = function (t) { return t === P() ? t.hp : t.curHp; };
  var hit = function (t, pct) { try { L.boss.hurt(t, mhpOf(t) * pct, false); } catch (e) {} };
  var pickOne = function () { var a = team(); return a.length ? a[Math.floor(Math.random() * a.length)] : null; };
  var stun = function (t, ticks) { try { var B = W.AFK_RELIC_DEFENSE_BRIDGE; if (B && B.setStatus) B.setStatus(t, 'stun', ticks, bosses()[0]); else if (t.statuses) t.statuses.stun = ticks; } catch (e) {} };
  var dispel = function (t) { var n = 0, b = t && t.buffs; if (!b) return 0; Object.keys(b).forEach(function (k) { if (b[k] > 0 && DB.skills && DB.skills[k] && k !== 'poly') { b[k] = 0; n++; } }); return n; };
  var every = function (r, key, sec) { var now = TN(); if (!r.cd) r.cd = {}; if (!r.cd[key]) { r.cd[key] = now + sec * 1000; return false; } if (now < r.cd[key]) return false; r.cd[key] = now + sec * 1000; return true; };
  var mech = function (r, p) {
    var now = TN(); if (now - (r.mechAt || 0) < 1000) return; r.mechAt = now;
    var b = curBoss(r), day = BOSSES[r.wd] || {}, color = '#fbbf24', bn = esc(b.n);
    // 星期日的計時戰：這一隻打出目標血量就算打倒，換下一隻
    // 星期日的計時戰：前六隻各出場 35 秒，最後 90 秒是殷海薩的殘影；七隻削下的量合計
    if (day.gauntlet && (r.phase || 0) < 6 && (r.ticks || 0) >= ((r.phase || 0) + 1) * GAUNT_TICKS) {
      r.phase = (r.phase || 0) + 1; r.phaseBase = r.dmg; r.banked = r.raw || 0; r.cd = {}; r.dots = []; r.reviveAt = 0; r.guard = null;
      var nb = curBoss(r); r.boss = nb.n;
      sys('<span class="font-bold" style="color:#fcd34d">⚔️ ' + bn + ' 退回裂口。' + (r.phase >= 6 ? esc(nb.n) + ' 現身了！' : '接著是' + esc(nb.n) + '（第 ' + (r.phase + 1) + '／7 隻）。') + '</span>');
      mapState.mobs = [null, null, null, null, null]; placeBoss(); try { calcStats(); } catch (e) {}
      return;
    }
    // 不死鳥：每條命 10 億，倒下 5 秒後重生，重生時吸乾全隊 MP；每 15 秒全隊失去 10% 生命
    if (b.phoenix) {
      if (r.reviveAt) { if (now >= r.reviveAt) { r.reviveAt = 0; placeBoss(); team().forEach(function (t) { if (t === p) p.mp = 0; else if (t.curMp != null) t.curMp = 0; }); say('重生', color, bn + ' 自灰燼中重生，吸乾了全隊的魔力。'); castAnim('rebirth'); } return; }
      if (r.lifeBase == null || r.lifeBoss !== (r.phase || 0)) { r.lifeBase = r.dmg; r.lifeBoss = r.phase || 0; }
      if (r.dmg - r.lifeBase >= r.cap * 0.10) {   /* 每條命＝目標的 10%（原本固定 10 億，目標一大就永遠打不滿） */ var life = r.lives = (r.lives || 0) + 1; r.lifeBase = r.dmg; r.banked = r.raw || 0; mapState.mobs = [null, null, null, null, null]; r.reviveAt = now + 3000; try { if (!state.ff) renderMobs(); } catch (e) {} say('涅槃', color, bn + ' 化成灰燼（第 ' + life + ' 次），3 秒後重生。'); return; }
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
    // 每隻王自己的技能（加上原本的機制，每隻至少五種）
    var all = function (pct) { team().forEach(function (t) { hit(t, pct); }); };
    var dot = function (sec, pct, who) { r.dots.push({ until: now + sec * 1000, pct: pct, who: who ? (who === p ? 'p' : (who._slot || who.name)) : undefined }); };
    var drain = function (pct) { team().forEach(function (t) { if (t === p) p.mp = Math.max(0, Math.floor(p.mp * (1 - pct))); else if (t.curMp != null) t.curMp = Math.max(0, Math.floor(t.curMp * (1 - pct))); }); };
    var guard = function (sec, mult) { r.guard = { until: now + sec * 1000, mult: mult }; };
    var top = function () { return team().sort(function (x, y) { return hpOf(y) / mhpOf(y) - hpOf(x) / mhpOf(x); })[0]; };
    var idx = BOSSES.indexOf(b), t9;
    if (idx === 1) {   // 巨蟻女皇：產卵（叫眷屬）、急行軍（出手快 3 倍）、甲殼硬化（眷屬在場時計分減半）＋
      if (every(r, 'acid', 22)) { dot(6, 0.02); say('酸液噴吐', color, '腐蝕的酸液灑滿全場，全隊每秒失去最大生命的 2%（6 秒）。'); }
      if (every(r, 'tunnel', 33)) { t9 = pickOne(); if (t9) { stun(t9, 3 * SEC); hit(t9, 0.15); say('地道突襲', color, bn + ' 從' + nameOf(t9) + '腳下鑽出來，暈眩 3 秒並造成最大生命 15% 的傷害。'); } }
    } else if (idx === 2) {   // 不死鳥：涅槃重生、重生吸魔、星辰燃燒＋
      if (every(r, 'dive', 27)) { t9 = top(); if (t9) { hit(t9, 0.20); say('烈焰俯衝', color, bn + ' 朝最有餘力的' + nameOf(t9) + '俯衝，造成最大生命 20% 的傷害。'); } }
      if (r.lives && r.ashFor !== r.lives && !r.reviveAt) { r.ashFor = r.lives; guard(10, 0.5); say('灰燼護盾', color, '剛重生的 ' + bn + ' 被灰燼裹住，10 秒內削下的力量只算一半。'); }
    } else if (idx === 3) {   // 冰之女王：永夜（我方出手變慢）、呼喚眷屬＋
      if (every(r, 'freeze', 26)) { t9 = pickOne(); if (t9) { stun(t9, 4 * SEC); say('冰封', color, nameOf(t9) + ' 被凍成了冰雕（4 秒）。'); } }
      if (every(r, 'blizzard', 38)) { all(0.10); drain(0.20); say('暴風雪', color, '暴風雪橫掃全場，全隊失去最大生命的 10% 和 20% 的 MP。'); }
      if (every(r, 'mirror', 55)) { dot(8, 0.03, p); say('冰鏡', color, bn + ' 立起冰鏡，你打出去的力量有一部分彈了回來：8 秒內每秒失去最大生命的 3%。'); }
    } else if (idx === 4) {   // 死亡騎士：屬性免疫、鋼鐵意志（高物防）＋
      if (every(r, 'slash4', 20)) { for (var q4 = 0; q4 < 4; q4++) { t9 = pickOne(); if (t9) hit(t9, 0.06); } say('四騎連斬', color, '四名騎士同時出劍，隨機斬向四個目標，各造成最大生命的 6%。'); }
      if (r.doom && now >= r.doom.at) { t9 = team().filter(function (t) { return (t === p ? 'p' : (t._slot || t.name)) === r.doom.who; })[0]; if (t9) { hit(t9, 0.40); say('死亡宣告', '#f87171', '宣告應驗，' + nameOf(t9) + ' 失去最大生命的 40%。'); } r.doom = null; }
      if (every(r, 'doom', 45)) { t9 = pickOne(); if (t9) { r.doom = { at: now + 8000, who: t9 === p ? 'p' : (t9._slot || t9.name) }; say('死亡宣告', color, nameOf(t9) + ' 被死亡騎士點名：8 秒後失去最大生命的 40%，先把血補起來。'); } }
      if (every(r, 'blackfire', 31)) { dot(5, 0.03); say('黑焰', color, '黑色的火焰纏上全隊，每秒失去最大生命的 3%（5 秒）。'); }
    } else if (idx === 5) {   // 巴風特＋巴列斯：高魔防、召喚眷屬＋
      if (every(r, 'hellfire', 24)) { all(0.12); say('業火', color, '巴風特吐出業火，全隊失去最大生命的 12%。'); }
      if (every(r, 'thunder', 29)) { for (var q5 = 0; q5 < 2; q5++) { t9 = pickOne(); if (t9) { stun(t9, 2 * SEC); hit(t9, 0.10); } } say('獄雷', color, '巴列斯降下獄雷，兩個目標暈眩 2 秒並失去最大生命的 10%。'); }
      if (every(r, 'soul', 41)) { drain(0.30); say('吸魂', color, '兩名地獄使者一起吸走了全隊 30% 的 MP。'); }
    } else if (idx === 6) {   // 四龍：屬性剋制、呼叫眷屬＋
      if (every(r, 'breath', 15)) { r.breathI = ((r.breathI || 0) + 1) % 4; all(0.08); dot(4, 0.02); say('龍息輪轉', color, ['地', '水', '火', '風'][r.breathI] + '龍吐息：全隊失去最大生命的 8%，並持續灼傷 4 秒。', r.breathI); }
      if (every(r, 'awe', 36)) { team().forEach(function (t) { stun(t, 1 * SEC); dispel(t); }); try { calcStats(); } catch (e) {} say('龍威', color, '四龍齊聲咆哮，全隊暈眩 1 秒，身上的增益被震散。'); }
      if (every(r, 'scale', 40)) { guard(10, 0.5); say('龍鱗硬化', color, '龍鱗閉合，10 秒內削下的力量只算一半。'); }
    } else if (idx === 0) {   // 殷海薩的殘影（六王都倒下之後）：
      if (every(r, 'genesis', 22)) { all(0.15); say('創世之光', color, '刺眼的光灑下來，全隊失去最大生命的 15%。'); }
      if (every(r, 'rewind', 47)) { team().forEach(function (t) { dispel(t); }); drain(1); try { calcStats(); } catch (e) {} say('時間倒流', color, '時間被撥了回去：全隊的增益消失、MP 歸零。'); }
      if (every(r, 'mimic', 31)) { t9 = pickOne(); all(0.08); if (t9) stun(t9, 3 * SEC); say('萬象模仿', color, bn + ' 借用了六王的招式：全隊失去最大生命的 8%，' + (t9 ? nameOf(t9) + ' 暈眩 3 秒。' : '')); }
      if (r.until - now <= 60000 && every(r, 'final', 10)) { all(0.08); say('終焉審判', '#f87171', '終焉的鐘聲每 10 秒敲一次，全隊失去最大生命的 8%。'); }
      if (every(r, 'veil', 50)) { guard(8, 0.5); say('殘影', color, bn + ' 的身形散成殘影，8 秒內削下的力量只算一半。'); }
    }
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
  //   這一拍各隻王被削下多少。星期四：你武器的屬性跟哪一隻騎士相同，那一隻就免疫（不算）；
  //   星期六：你武器的屬性剋那一隻龍 ×1.5、被牠剋 ×0.5（火剋地、地剋風、風剋水、水剋火）。
  var BEAT = { fire: 'earth', earth: 'wind', wind: 'water', water: 'fire' };
  var wpnEle = function (p) { try { var w = p.eq && p.eq.wpn && DB.items[p.eq.wpn.id]; return (w && w.ele) || 'none'; } catch (e) { return 'none'; } };
  //   相剋（12-03 12:39 Ping：不要讓人只拿固定那幾樣）——照你手上的武器算在計分上：
  //     武器種類：每隻王各有 3 種怕的（×1.3）、2 種不怕的（×0.7）；七天輪下來每一種武器都有吃香和吃虧的日子。
  //     屬性：武器屬性剋王 ×1.3、被王剋 ×0.7（火剋地、地剋風、風剋水、水剋火）；
  //           死亡騎士：跟哪一隻同屬性，那一隻免疫；四龍：剋 ×1.5、被剋 ×0.5。
  var wpnKind = function (p) {
    try {
      var w = p.eq && p.eq.wpn, d = w && DB.items[w.id]; if (!d) return '';
      var base = String(w.id).split('~')[0], tg = (typeof WEAPON_TAGS !== 'undefined' && (WEAPON_TAGS[w.id] || WEAPON_TAGS[base])) || [];
      for (var i = 0; i < tg.length; i++) if (KINDS.indexOf(tg[i]) >= 0) return tg[i];
      if (d.isBow) return '弓';
      if (/魔杖|法杖|之杖|權杖/.test(d.n || '')) return '魔杖';
      return p.cls === 'mage' || p.cls === 'illusion' ? '魔杖' : '';
    } catch (e) { return ''; }
  };
  var KINDS = ['單手劍', '雙手劍', '匕首', '矛', '雙刀', '鋼爪', '單手鈍器', '雙手鈍器', '弓', '鎖鏈劍', '奇古獸', '魔杖'];
  var kindK = function (b, p) { var k = wpnKind(p); if (!k) return 1; return (b.weakW || []).indexOf(k) >= 0 ? 1.3 : (b.resW || []).indexOf(k) >= 0 ? 0.7 : 1; };
  var eleK = function (r, p, m) {
    var day = curBoss(r), we = wpnEle(p), me = m.e || 'none';
    if (day.eleRule === 'immune') return we !== 'none' && we === me ? 0 : 1;
    if (day.eleRule === 'beat') return we === 'none' || me === 'none' ? 1 : BEAT[we] === me ? 1.5 : BEAT[me] === we ? 0.5 : 1;
    return we === 'none' || me === 'none' ? 1 : BEAT[we] === me ? 1.3 : BEAT[me] === we ? 0.7 : 1;
  };
  var ELE_N = { fire: '火', water: '水', wind: '風', earth: '地', none: '無' };
  //   今天這隻王怕什麼、不怕什麼（面板與小百科用）
  var counterText = function (b) {
    var t = [];
    if ((b.weakW || []).length) t.push('有利的武器：' + b.weakW.join('、') + '（傷害 ×1.3）');
    if ((b.resW || []).length) t.push('不利的武器：' + b.resW.join('、') + '（傷害 ×0.7）');
    if (b.eleRule === 'immune') t.push('四隻各免疫跟自己相同屬性的武器');
    else if (b.eleRule === 'beat') t.push('武器屬性剋牠的傷害 ×1.5、被牠剋的 ×0.5');
    else if (b.e && b.e !== 'none') t.push(ELE_N[b.e] + '屬性的王：' + ELE_N[Object.keys(BEAT).filter(function (k) { return BEAT[k] === b.e; })[0]] + '屬性武器 ×1.3、' + ELE_N[BEAT[b.e]] + '屬性武器 ×0.7');
    return t.join('；');
  };
  // 離線結算、背景補跑會把戰鬥快轉：快轉中的傷害一律不算，而且一場最多只算 5 分鐘份的遊戲時間（3,000 tick）
  var ffBusy = function () { try { return !!(W.__afk && typeof W.__afk.busy === 'function' && W.__afk.busy()); } catch (e) { return false; } };
  var TICK_BUDGET = Math.round(FIGHT_MS / 100);
  var rebase = function () { bosses().forEach(function (m) { m._wbLast = Math.max(0, (Number(m.hp) || 0) - Number(m.curHp)); }); };
  // 相剋每一下各自判定：誰出的手，就照誰手上的武器算；寵物、召喚物照隊長的武器算
  // 夥伴出手的那一下常常是延後落地的，落地時已經查不到是誰打的；所以自己記下「現在是哪個夥伴在出手」
  var ACT = null;
  ['giranAllyImpact', 'allyAttackOnce', 'allyCastMagic', 'allyProcFreeMagicSkill', 'allyProcWeaponSpell', 'allyCastPhysicalSkill', 'allyCubeTick', 'allyStormTick'].forEach(function (name) {
    var o = W[name]; if (typeof o !== 'function' || o.__wbAct) return;
    var f = function (ally) { var prev = ACT; if (ally && ally.cls) ACT = ally; try { return o.apply(this, arguments); } finally { ACT = prev; } };
    f.__wbAct = 1; Object.keys(o).forEach(function (k) { if (!(k in f)) f[k] = o[k]; });
    W[name] = f; try { (0, eval)(name + ' = window.' + name); } catch (e) {}
  });
  var actorK = function (r, b, m, lead) {
    var a = ACT, pet = false;
    try { if (!a) a = W.AFK_CARD_COMBAT && W.AFK_CARD_COMBAT.currentActor && W.AFK_CARD_COMBAT.currentActor(); } catch (e) {}
    if (r.mode === 'solo' && a && a !== lead && a.eq && a.cls) return 0;   // 單人挑戰：場邊夥伴的技藝、光環打出來的不算
    if (!a || !a.eq || !a.eq.wpn) { pet = !!(a && a !== lead); a = lead; }
    var k = kindK(b, a) * eleK(r, a, m);
    if (pet) { try { if (W.__afkBraceDim && W.__afkBraceDim.petBoss) k *= 1 + W.__afkBraceDim.petBoss(lead); } catch (e) {} }
    if (W.__wbActorLog) { var nm = pet ? '寵物／召喚物' : String(a.name || a._allyName || '?') + '｜' + wpnKind(a) + '｜' + wpnEle(a); W.__wbActorLog[nm] = (W.__wbActorLog[nm] || 0) + 1; }
    return k;
  };
  var watch = function (m) {
    if (m._wbD != null) return; m._wbD = 0; m._wbW = 0; m._wbND = 0; m._wbNW = 0; m._wbAllow = 1; var v = Number(m.curHp);   // 剛放出來的第一拍允許調整血量（次元裂縫會放大血量）
    try {
      Object.defineProperty(m, 'curHp', { enumerable: true, configurable: true, get: function () { return v; },
        set: function (x) {
          x = Number(x); var d = v - x;
          if (m._wbAllow) { v = x; return; }   // 剛放出來的第一拍、或自己把血補回去：只改血量，不算傷害
          if (d < 0) return;   // 世界王不回血（回血再被別的系統退回去，會被誤算成傷害）
          v = x;
          if (!(d > 0) || !isFinite(d)) return;
          try {
            var r = run(), p = P(); if (!r || !p || ffBusy()) return;
            r.hpAll = (r.hpAll || 0) + d;   // 測試用：王實際掉的血（不套相剋、不套上限），校正目標時看這個
            var k = actorK(r, curBoss(r), m, p);
            if (d > (Number(m.hp) || 0) * 0.01) { m._wbND += d; m._wbNW += d * k; }   // 一下就扣掉 1% 以上血量：照血量比例扣血的效果（或被直接打倒）
            else { m._wbD += d; m._wbW += d * k; }
          } catch (e) {}
        } });
    } catch (e) {}
  };
  // 計分：直接累計每一下打在王身上的量（王會自己回血，不能用前後血量差來算）。
  //   單一瞬間每隻王最多算目標的 5%、每秒最多算 10%；照血量比例扣血的效果一場只算一次。
  var gained = function (r, p) {
    var add = 0, b = curBoss(r), g = r.guard && r.guard.until > TN() ? r.guard.mult : 1;
    var ref = Number(r.cap) || 0;
    if (b.shell && (mapState.mobs || []).some(function (m) { return m && m.afkWbMinion && !m._dead && m.curHp > 0; })) g *= 0.5;   // 女皇：眷屬在場時甲殼硬化
    bosses().forEach(function (m) {
      watch(m); if (m._wbSeen) m._wbAllow = 0; m._wbSeen = (m._wbSeen || 0) + 1;
      var w = m._wbW || 0, nd = m._wbND || 0, nw = m._wbNW || 0; m._wbD = 0; m._wbW = 0; m._wbND = 0; m._wbNW = 0;
      if (nd > 0) {
        if (W.__giranTester && /^(127\.0\.0\.1|localhost)$/.test(location.hostname) && W.__wbNoNukeTest) { /* 測試用：量平時輸出時不算 */ } else if (r.nukeAt == null || Math.abs((r.ticks || 0) - r.nukeAt) <= 5) { r.nukeAt = r.ticks || 0; w += nw; }
        else {
          if (!m._dead && m.curHp > 0) { m._wbAllow = 1; m.curHp = Math.min(Number(m.hp) || 0, Number(m.curHp) + nd); m._wbAllow = 0; }
          if (!r.nukeSaid) { r.nukeSaid = 1; sys('<span style="color:#fcd34d">照血量比例扣血的效果，一場只對世界王生效一次。</span>'); }
        }
      }
      add += Math.min(w, ref * 0.05) * g;
    });
    var sk = Math.floor(TN() / 1000); if (r.secK !== sk) { r.secK = sk; r.secN = 0; }
    add = Math.max(0, Math.min(add, ref * 0.10 - (r.secN || 0))); r.secN = (r.secN || 0) + add;
    return add;
  };
  var wbBonus = function (p) { var v = 0; try { if (W.__afkBraceDim && W.__afkBraceDim.worldBoss) v += W.__afkBraceDim.worldBoss(p); } catch (e) {} try { if (W.__afkSoulStage && W.__afkSoulStage.worldBoss) v += W.__afkSoulStage.worldBoss(p); } catch (e) {} return v; };
  var hud = function () {
    hud.at = Date.now();
    var box = document.getElementById('afk-wb-hud'), r = run();
    if (!r || !here()) { if (box) box.remove(); return; }
    var bv = document.getElementById('battle-view'); if (!bv) return;
    if (!box) { box = document.createElement('div'); box.id = 'afk-wb-hud'; box.style.cssText = 'position:absolute;top:8px;right:8px;z-index:30;min-width:190px;max-width:46%;background:rgba(30,20,5,.84);border:1px solid #d97706;border-radius:10px;padding:8px 10px;color:#e2e8f0;font-size:13px;line-height:1.5;pointer-events:none'; if (getComputedStyle(bv).position === 'static') bv.style.position = 'relative'; bv.appendChild(box); }
    var nar = bv.clientWidth < 420; box.style.left = nar ? '8px' : 'auto'; box.style.right = nar ? 'auto' : '8px'; box.style.fontSize = nar ? '11.5px' : '13px'; box.style.padding = nar ? '5px 7px' : '8px 10px'; box.style.minWidth = nar ? '148px' : '190px';
    var day = BOSSES[r.wd] || {}, pct = r.dmg / r.cap * 100, next = '';
    if (r.mode === 'solo') next = pct < 30 ? '30% → 1 瓶' : pct < 60 ? '60% → 2 瓶' : pct < 100 ? '100% → 3 瓶' : pct < 250 ? '挑戰：250% 再 1 瓶' : pct < 300 ? '挑戰：300% 再 1 瓶' : '全部達成';
    else next = pct < 30 ? '30% → 徽章 2' : pct < 60 ? '60% → 徽章 3' : pct < 100 ? '100% → 徽章 5' : pct < 150 ? '150% → 徽章 8' : pct < 200 ? '200% → 徽章 10' : '全部達成';
    box.innerHTML = '<div style="color:#fcd34d;font-weight:700">⚔️ ' + esc(r.boss) + (day.gauntlet ? '（' + Math.min(7, (r.phase || 0) + 1) + '／7）' : '') + (r.mode === 'solo' ? '・單人' : '') + ' <span style="float:right;color:#fde68a">' + mmss(r.until - TN()) + '</span></div>'
      + '<div>已削下 <b style="color:#fde68a">' + big(r.dmg) + '</b></div>'
      + '<div style="height:6px;background:#1e293b;border-radius:3px;overflow:hidden;margin:3px 0"><i style="display:block;height:100%;width:' + Math.min(100, pct).toFixed(1) + '%;background:#f59e0b"></i></div>'
      + '<div><b>' + (Math.floor(pct * 10) / 10) + '%</b><span style="float:right;color:#94a3b8">' + next + '</span></div>';
  };
  // 重新整理：還在戰場上就把這一場結算掉
  // 12-04：打到一半重新整理／被關掉，回來時那一場已經結束，但人可能還留在王的地圖上（離線結算中換不了圖）→ 每 3 秒看一次，沒有在打就送回村
  setInterval(function () { try { var p = P(); if (!p || p.dead || !here() || run() || ffBusy()) return; setMapSelectors(TOWN); changeMap(true); } catch (e) {} }, 3000);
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
  //   伺服器：12-05 改放在多人討伐那一台（lineage-wbraid）的 /wb/report、/wb/top、/wb/claim（跟動態階段同一台）。
  //   身分：這個瀏覽器的討伐 uid（afk_wbr_uid）；一個瀏覽器一個難度一天一筆（留最高）。連不上時這一區只顯示錯誤，不影響挑戰。
  var RANK_API = 'https://lineage-wbraid.manuialeaso.workers.dev';
  var rankUid = function () { try { var k = 'afk_wbr_uid', v = localStorage.getItem(k); if (!v || !/^[a-z0-9]{16,40}$/.test(v)) { v = ''; var a = new Uint8Array(12); crypto.getRandomValues(a); for (var i = 0; i < a.length; i++) v += ('0' + a[i].toString(16)).slice(-2); localStorage.setItem(k, v); } return v; } catch (e) { return ''; } };
  var req = function (path, extra) {
    var uid0 = rankUid(); if (!uid0) return Promise.reject(new Error('排行暫時無法使用'));
    return fetch(RANK_API + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ uid: uid0, hb: (function () { try { return (JSON.parse(localStorage.getItem('afk_hb_id') || 'null') || {}).uid || ''; } catch (x) { return ''; } })() }, extra || {})) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (r.status === 404) throw new Error('排行尚未開通');
        if (!r.ok) { var e = new Error(String(d.error || '').replace(/。+$/, '') || ('連線失敗（' + r.status + '）')); e.status = r.status; throw e; }
        return d;
      });
    }, function () { throw new Error('排行暫時連不上'); });
  };
  var report = function (r) {
    if (!r || r.reported || r.mode !== 'normal' || !(r.dmg > 0)) return;
    var p = P(); r.day = r.day || dayKey();
    req('/wb/report', { day: r.day, tier: r.tier, dmg: Math.floor(r.dmg), name: String(p && p.name || '').slice(0, 24), cls: p && p.cls, lv: p && p.lv }).then(function () { r.reported = true; try { saveGame(); } catch (e) {} }).catch(function (e) { if (e.status === 409 || e.status === 410) r.reported = true; });
  };
  setInterval(function () { try { var p = P(), s = p && p.afkWb; if (s && s.run && s.run.done && !s.run.reported && s.run.mode === 'normal' && Date.now() - s.run.start < 6 * 3600000) report(s.run); } catch (e) {} }, 120000);
  var rank = { tier: '', rows: null, mine: null, claim: null, err: '', busy: false };
  var loadRank = function (div) {
    var p = P(), tier = tierOf(p);
    if (!tier) { rank.rows = null; rank.tier = ''; rank.err = '瘋狂席琳、夢域鏡、次元裂縫的角色才有排行'; if (div && div.isConnected) paint(div, true); return; }   // 12-06：不符資格的角色原本一直顯示「讀取中」
    if (rank.busy) return; rank.busy = true; rank.tier = tier;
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
  var drink = function (silent, pid) {
    var p = P(), G = W.LineageGrowth, C = W.LineageGrowthCore; if (!p || !G || !C) return '現在不能使用';
    if (p.classicMode) return '經典模式不能使用';
    var g = null; try { g = G.read(p); } catch (e) {}
    if (!g || !g.paragon || !(Number(p.rebirth) >= 1) || !(Number(p.lv) >= 100)) return '一轉 Lv100 開放巔峰之後才能使用';
    if (g.paragon.level >= C.PMAX) return '巔峰等級已經到頂了';
    if (!K.take(pid || POTION, 1)) return '身上沒有巔峰點數藥水';
    g.paragon.level += 1;
    try { G.sync(); } catch (e) {}
    if (silent) return '';   // 一次喝多瓶：畫面、存檔、訊息等全部喝完再做一次
    try { calcStats(); updateUI(); renderTabs(true); saveGame(); } catch (e) {}
    sys('<span class="font-bold text-yellow-300">你喝下巔峰點數藥水，巔峰等級提升到 ' + g.paragon.level + '。</span>');
    return '';
  };
  DB.items[POTION].noUse = false; DB.items[POTION].eff = 'afk_paragon_potion';
  // 一次喝多瓶喝完後的訊息與收尾（afk-batchopen 會呼叫）
  W.__afkBatchMsg = W.__afkBatchMsg || {};
  W.__afkBatchMsg.afk_paragon_potion = function (n) { var lv = 0; try { lv = W.LineageGrowth.read(P()).paragon.level; } catch (e) {} try { calcStats(); } catch (e) {} return '<span class="font-bold text-yellow-300">你喝下巔峰點數藥水 ×' + Number(n).toLocaleString() + '，巔峰等級提升到 ' + lv + '。</span>'; };
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (uid, _a, batch) {
      var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uid; }), d = it && DB.items[it.id];
      if (d && d.eff === 'afk_wb_box') { var wbx = openBox(it.id); if (wbx) sys('<span class="text-rose-300">' + esc(wbx) + '。</span>'); try { if (typeof closeModal === 'function') closeModal(); } catch (e) {} return; }
      if (d && d.eff === 'afk_paragon_potion') {
        var w = drink(!!batch, it.id);
        if (batch) { if (w) { try { logSys(esc(w)); } catch (e) {} } return; }   // 一次喝多瓶（afk-batchopen）：視窗由它處理
        if (w) sys('<span class="text-rose-300">' + esc(w) + '。</span>');
        // 12-04 Ping：喝一瓶之後視窗不要關，還有就留在同一疊上繼續喝
        try { var left = (p.inv || []).find(function (x) { return x && x.uid === uid; }) || (p.inv || []).find(function (x) { return x && x.id === it.id && !x.lock; }); if (left && typeof openModal === 'function') openModal(left, false); else if (typeof closeModal === 'function') closeModal(); } catch (e) {}
        return;
      }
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
    if (!on()) return '世界王還在準備中';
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
    if (!on() || !p || !s) { div.innerHTML = '<div class="afk-ax"><p class="ax-lore">「裂口還沒完全張開。等牠探出頭來，我會第一個告訴你。」</p><p style="font-size:15px;color:#fde68a;margin-top:10px">🚧 世界王準備中，敬請期待。</p></div>'; return; }
    var b = today(), tier = tierOf(p), wn = why('normal'), ws = why('solo');
    var btn = function (mode, label, w) { return '<button type="button" class="btn" data-wb="' + mode + '"' + (w ? ' disabled style="opacity:.5"' : '') + '>' + label + '</button>' + (w ? '<span style="color:#fca5a5;font-size:12.5px;margin-left:8px">' + esc(w) + '</span>' : ''); };
    div.innerHTML = '<div class="afk-ax">'
      + '<p class="ax-lore">「今天從裂口探出身的是' + esc(b.n) + '。牠打不倒，但削下多少力量，我都看在眼裡。」</p>'
      + '<p style="margin-top:8px">今天的世界王：<b style="color:#fcd34d">' + esc(b.n) + '</b>' + (b.mult > 1 ? '（獎勵 ×' + b.mult + '）' : '') + '　你的難度：<b>' + (tier ? TIER_N[tier] : '不符資格') + '</b></p>'
      + (counterText(b) ? '<p style="color:#fcd34d;font-size:12.5px">相剋（每個人照自己手上的武器算）：' + esc(counterText(b)) + '。你現在拿的是' + (wpnKind(p) || '其他武器') + '、' + ELE_N[wpnEle(p)] + '屬性。</p>' : '')
      + (WBS() ? '<p style="color:#f0abfc;font-size:12.5px">一般挑戰' + esc(WBS().stageLine('team')) + '；單人挑戰' + esc(WBS().stageLine('solo')) + '。</p>' : '')
      + '<div style="border:1px solid #334155;border-radius:8px;padding:8px 10px;margin-top:8px"><b style="color:#fde68a">一般挑戰</b>　每天一次、5 分鐘<br>'
      + '<span style="color:#94a3b8;font-size:12.5px">進場給徽章 1、30% 給 2、60% 給 3、100% 給 5、150% 給 8、200% 給 10。這週已拿 ' + s.wkBadge + '／' + WK_BADGE + '，身上最多 ' + HOLD_BADGE + ' 個。</span><div style="margin-top:6px">' + btn('normal', '進場', wn) + '</div></div>'
      + '<div style="border:1px solid #334155;border-radius:8px;padding:8px 10px;margin-top:8px"><b style="color:#fde68a">單人挑戰</b>　每天另外一次、5 分鐘<br>'
      + '<span style="color:#94a3b8;font-size:12.5px">只有你自己上場，寵物和召喚物可以帶。單人拿到的藥水、寵物材料包是綁定版（不能存倉庫、不能交易）。獎勵是巔峰點數藥水：30% 給 1 瓶、60% 給 2 瓶、100% 給 3 瓶（這週已拿 ' + s.wkPotion + '／' + WK_POTION + '）。打滿 100% 後開啟挑戰：累計 250% 再 1 瓶、300% 再 1 瓶，不算在每週上限內。</span><div style="margin-top:6px">' + btn('solo', '單人進場', ws) + '</div></div>'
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
  // 12-03（Ping）：不放諾恩這個 NPC，入口只留多人會所（薇拉、「多人」那一格、次元版的「多人會所」按鈕）
  K.hookNpc(NPC_ID, NPC_N, '世界王', paint);
  // ── GPT 12-03 交付的圖示與立繪 ──
  (function () {
    var ICO = 'world/art/wb/icons/', map = { afk_wb_box_rift: 'mat_box_rift', afk_wb_box_dream: 'mat_box_dream', afk_wb_box_mad: 'mat_box_mad', afk_brace_weave_4: 'afk_brace_weave_4' };
    ['afk_paragon_potion', 'afk_raid_point', 'afk_relic_ticket', 'afk_soul_shard', 'afk_wb_badge_dream', 'afk_wb_badge_mad', 'afk_wb_badge_rift', 'afk_wb_bag', 'afk_wb_soul'].forEach(function (k) { map[k] = k; });
    for (var i = 1; i <= 16; i++) { var k = 'relic_wb_' + (i < 10 ? '0' : '') + i; map[k] = k; }
    ['combo', 'element', 'panel', 'pet', 'resist', 'weight'].forEach(function (t) { for (var lv = 4; lv <= 6; lv++) map['afk_brace_' + t + '_' + lv] = 'afk_brace_' + t + '_dim'; });
    var apply = function () { Object.keys(map).forEach(function (id) { var d = DB.items[id]; if (d) { d.img = ICO + map[id] + '.png'; delete d.icon; } }); };
    apply(); [500, 2000, 6000].forEach(function (ms) { setTimeout(apply, ms); });
    try {
      if (typeof NPC_SPR !== 'undefined') { NPC_SPR.wb_norn = { g: 'wb_norn', f: 1, shadow: false }; NPC_SPR.wb_rena = { g: 'wb_rena', f: 1, shadow: false }; }
      if (typeof NPC_SPR_FIXED !== 'undefined') { NPC_SPR_FIXED[NPC_ID] = 'wb_norn'; NPC_SPR_FIXED.afk_npc_wbraid = 'wb_rena'; }
    } catch (e) {}
  })();
  W.__afkWorldBoss = { _t: { settle: function (r) { return settle(r); } }, paint: function (d) { return paint(d); }, regArt: regArt, capOf: capOf, CAP: CAP, TIER_K: TIER_K, GAUNT_K: GAUNT_K, fillShop: fillShop, byName: byName, openBox: openBox, BOX: BOX, counterText: counterText, wpnKind: wpnKind, special: special, SPECIAL: SPECIAL, buy: buy, SHOP: SHOP, SOUL: SOUL, drink: drink, curBoss: curBoss, BOSSES: BOSSES, enter: enter, finish: finish, run: run, why: why, tierOf: tierOf, today: today, store: store, MAP: MAP, BOSS: BOSS, TIER_HP: TIER_HP, SOLO_HP: SOLO_HP, BADGE: BADGE, POTION: POTION };
  try { console.log('[AFK-worldboss] 已啟用：世界王（奇岩 時空觀測者 諾恩；目前只開給測試裝置）'); } catch (e) {}
})();
