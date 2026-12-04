/* 合併檔（發版時自動產生，原始檔在各自的 .js）：afk-world-events.js, afk-ghostship.js, afk-region-boss.js, afk-hunter.js, afk-fate.js, afk-callally.js, afk-resonance.js, afk-savelite.js, afk-dreamboss.js, afk-revive.js, afk-bossrules.js, afk-fix1030.js, afk-arrowsmith.js, afk-radio.js, afk-special-collection.js, afk-relicreroll.js, afk-bosstrack.js, afk-trackfind.js, afk-novice-econ.js */
;try{/*@ afk-world-events.js */
/* ============================================================================
 * afk-world-events.js — 世界事件（追殺型）第二批（玩家 2026-10-29 21:07；跟「克特的追殺令」同一套規則）
 *
 *   共通：角色 Lv30 以上、在野外／地監／傲慢之塔／海賊島（副本、城鎮、時空裂痕、攻城、純 BOSS 房不出現），
 *         每次新出怪 5% 判定；每種事件各自冷卻 15 分鐘，任何一個世界事件（含克特）結束後全部再等 15 分鐘（2026-10-30 14:22 起，原 10 分鐘）。
 *         同一時間只會有一個世界事件。離線補跑期間不觸發。
 *         強度跟著地圖等級：L＝地圖一般怪平均等級＋8（18～115），HP×(L÷65)^2.5×(1＋0.15×傭兵數)，傷害骰×L÷65、額外傷害×(L÷65)^1.3。
 *         持續 10 分鐘（只在可出現的地圖計時），換地圖 20～40 秒後追來（HP 不回滿）；被追殺的人全部倒下＝失敗（照一般死亡）。
 *         打倒頭目：經驗、金幣 ×3、原型頭目的掉落表、世界事件的戰利品袋 ×1（打開隨機：魔法結晶體、祝福的卷軸、龍之鑽石）。
 *         事件期間，事件的怪 70% 優先攻擊被追殺的人。
 *   一、魔女賽尼斯「血的誓約詛咒」（隊伍裡有騎士）：她不近身，帶著 2 個「詛咒的媒介」。媒介活著時，每分鐘最大 HP −5%（最多 −40%，騎士與全隊都算）；
 *       媒介全部打倒＝詛咒解除（最大 HP 回來）。每 30 秒冰凍一名騎士 3 秒；媒介沒了，每 2 分鐘再叫 2 個。
 *   二、暗殺軍王史雷佛「暗殺軍團的刺殺令」（隊伍裡有黑暗妖精）：出場與每次隱身結束後的第一擊傷害 ×2.5；每 30 秒隱身 5 秒（打不到）；
 *       暗殺毒刃（中毒）；HP 低於 50% 遁走，要換地圖他才會再追來（只遁走一次）。
 *   三、魔族的獵龍隊（隊伍裡有龍騎士）：獵龍隊長＋3 名獵龍隊員。隊長活著時隊員受到的傷害 −80%；
 *       每 20 秒「獵龍號令」：5 秒內全隊對龍騎士的傷害 +50%。打倒隊長＝成功，隊員四散。
 *   四、反王肯恩「篡位者的懸賞」（你的血盟有城堡）：篡位者的刺客頭目＋2 名刺客，追殺城主（你）。
 *       每 45 秒「懸賞令」：標記你 5 秒，結束時受到最大 HP 30% 的傷害；5 秒內打掉頭目 5% HP 可以打斷。打倒頭目另得懸賞金（L×2,000 金幣）。
 *   五、冰之女王「寒冬」（玩家 2026-10-29 21:36；不挑職業，整隊都算）：冰之女王帶 2 名侍女。女王活著時「寒冬」籠罩：
 *       你的攻擊速度 −20%、傭兵與寵物的傷害 −20%；侍女還活著時加重成 −40%。每 10 秒凍傷（全隊各受最大 HP 2%，侍女活著 4%），
 *       每 30 秒冰封一名隊員 3 秒；侍女全倒後每 2 分鐘再叫 2 名。打倒女王＝寒冬結束。
 *   外掛開關：每個事件各一個（預設開）。
 * ========================================================================== */
(function () {
  'use strict';
  (function () {   // 世界事件狀態列：多個倒數改成上下排，不擠壓「冒險地圖」標題（玩家 2026-10-30 13:49）
    if (document.getElementById('afk-ev-badges-css')) return;
    var st = document.createElement('style'); st.id = 'afk-ev-badges-css';
    st.textContent = '#afk-ev-badges{display:inline-flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:1px;line-height:1.2;white-space:nowrap;font-size:13px;min-width:0}'
      + '#afk-ev-badges>span{margin-left:0!important}#afk-ev-badges:empty{display:none}'
      + '#map-view-panel>.panel-header>span:first-child{white-space:nowrap;min-width:0}';
    (document.head || document.documentElement).appendChild(st);
  })();
  var W = window, T = W.AFK_TOGGLES, L = W.__afkLore;
  var EV = {
    senis: { tog: 'wesenis', n: '魔女賽尼斯「血的誓約詛咒」', who: 'knight', whoN: '騎士', badge: '☠ 血的誓約詛咒', color: '#93c5fd',
      desc: '隊伍裡有騎士時，野外／地監／傲慢之塔每次出怪 5% 被魔女賽尼斯的詛咒追上 10 分鐘：詛咒的媒介活著時每分鐘最大 HP −5%，打倒媒介才解除' },
    slayer: { tog: 'weslayer', n: '暗殺軍王史雷佛「暗殺軍團的刺殺令」', who: 'dark', whoN: '黑暗妖精', badge: '🗡 暗殺軍團的刺殺令', color: '#c4b5fd',
      desc: '隊伍裡有黑暗妖精時，每次出怪 5% 被暗殺軍王史雷佛追殺 10 分鐘：隱身、偷襲、中毒，HP 一半會遁走、換地圖再來' },
    dragon: { tog: 'wedragon', n: '魔族的獵龍隊', who: 'dragon', whoN: '龍騎士', badge: '🐉 魔族的獵龍隊', color: '#fdba74',
      desc: '隊伍裡有龍騎士時，每次出怪 5% 被火焰之影的獵龍隊（隊長＋3 名隊員）追殺 10 分鐘：隊長活著時隊員很硬，要先打掉隊長' },
    kenn: { tog: 'wekenn', n: '反王肯恩「篡位者的懸賞」', who: 'lord', whoN: '城主', badge: '👑 篡位者的懸賞', color: '#fca5a5',
      desc: '你的血盟有城堡時，每次出怪 5% 被反王肯恩派來的刺客追殺 10 分鐘：懸賞令標記城主，打倒刺客頭目另得懸賞金' },
    winter: { tog: 'wewinter', n: '冰之女王「寒冬」', who: 'all', whoN: '全隊', badge: '❄ 寒冬', color: '#7dd3fc',
      desc: '不挑職業，每次出怪 5% 冰之女王帶著侍女降下寒冬 10 分鐘：全隊攻擊變慢、每 10 秒凍傷，先打倒侍女能減輕，打倒女王寒冬就結束' }
  };
  var IDS = Object.keys(EV);
  IDS.forEach(function (id) { var e = EV[id]; if (T && T.register) T.register({ id: e.tog, name: '世界事件：' + e.n, group: '遊戲內容', desc: e.desc }); });
  var on = function (id) { return !T || T.enabled(EV[id].tog); };
  if (!IDS.some(on)) return;
  if (!L || typeof DB === 'undefined' || !DB.mobs) return;

  var RATE = 0.05, CD_MS = 15 * 60 * 1000, GAP_MS = 15 * 60 * 1000,   /* 共用冷卻：玩家 2026-10-30 14:22 由 10 分鐘改 15 分鐘 */ DUR = 6000, LV_MIN = 30, REF = 65;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return Number(S().ticks) || 0; };
  var esc = L.esc, sys = L.sys, clog = L.clog;
  var rint = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  var IC = function (p) { return 'assets/icons/' + p + '.png'; };

  // ── 頭目與手下（數值以 Lv65 為準，實際依地圖等級縮放）──
  var mk = function (id, def, anim, from) {
    var base = from && DB.mobs[from] ? JSON.parse(JSON.stringify(DB.mobs[from])) : {};
    ['n', 'afkTtmi', 'hard', 'img'].forEach(function (k) { delete base[k]; });
    return L.addMob(id, Object.assign(base, { s: 'L', beh: '主動', lv: REF }, def), anim);
  };
  mk('afk_we_senis', { n: '魔女賽尼斯（血的誓約）', boss: true, race: '人形', e: 'water', hp: 26000, ac: -60, mr: 90, exp: 5200, goldMin: 4000, goldMax: 9000, atkSpd: 2.5, dmg: [2, 25], db: 30, hit: 70, afkWe: 'senis',
    mag: { skn: '誓約的冰雪颶風', cd: 90, dmg: [4, 40], db: 120, ele: 'water', alwaysHit: true, sec: { type: 'freeze', pbase: 100 } },
    mag2: { skn: '血的誓約', cd: 60, chance: 0.5, dmg: [3, 50], db: 140, ele: 'none', alwaysHit: true } }, '魔女賽尼斯');
  mk('afk_we_medium', { n: '詛咒的媒介', race: '不死', e: 'none', hp: 2600, ac: -40, mr: 60, exp: 400, atkSpd: 30, dmg: [1, 2], db: 0, hit: 0, afkWe: 'senis', weMedium: true }, '受詛咒的艾爾摩法師');
  mk('afk_we_slayer', { n: '暗殺軍王史雷佛（刺殺令）', boss: true, race: '拉斯塔巴德', e: 'none', hp: 24000, ac: -71, mr: 75, exp: 3722, goldMin: 1250, goldMax: 4000, atkSpd: 1, dmg: [3, 41], db: 62, hit: 89, afkWe: 'slayer',
    mag: { skn: '放射斬', cd: 50, chance: 0.2, dmg: [4, 114], db: 230, ele: 'none', alwaysHit: true },
    mag2: { skn: '暗殺毒刃', cd: 80, chance: 0.5, type: 'poison', pbase: 250, d: 40, tick: 3, dur: 12 } }, '暗殺軍王史雷佛', 'de_king_slayer');
  mk('afk_we_huntcap', { n: '魔族獵龍隊長', boss: true, race: '不死', e: 'fire', hp: 16000, ac: -70, mr: 100, exp: 4226, goldMin: 1500, goldMax: 3000, atkSpd: 1.5, dmg: [3, 68], db: 52, hit: 84, afkWe: 'dragon',
    mag: { skn: '地裂術', cd: 70, dmg: [4, 100], db: 52, ele: 'earth', alwaysHit: true } }, '火焰之影親衛隊(巴風特)', 'flameshadow_guard_baphomet');
  mk('afk_we_hunter', { n: '魔族獵龍隊員', race: '不死', e: 'fire', hp: 5000, ac: -66, mr: 97, exp: 1200, atkSpd: 2, dmg: [3, 60], db: 45, hit: 78, afkWe: 'dragon', weMinion: true,
    mag: { skn: '地裂術', cd: 70, dmg: [4, 80], db: 45, ele: 'earth', alwaysHit: true } }, '火焰之影親衛兵(小惡魔)', 'afk_ttmi_72');
  mk('afk_we_kenncap', { n: '篡位者的刺客頭目', boss: true, race: '人形', e: 'none', hp: 22000, ac: -78, mr: 50, exp: 5000, goldMin: 3000, goldMax: 6000, atkSpd: 1, dmg: [3, 40], db: 45, hit: 90, afkWe: 'kenn',
    mag: { skn: '劍氣斬', cd: 60, chance: 0.3, dmg: [4, 40], db: 80, ele: 'none', alwaysHit: true } }, '暗殺軍王史雷佛');
  mk('afk_we_assassin', { n: '篡位者的刺客', race: '人形', e: 'none', hp: 4000, ac: -58, mr: 70, exp: 900, atkSpd: 1.6, dmg: [2, 60], db: 38, hit: 70, afkWe: 'kenn', weMinion: true }, '魔族暗殺團', 'demon_assassin');
  mk('afk_we_icequeen', { n: '冰之女王（寒冬）', boss: true, race: '精靈', e: 'water', hp: 28000, ac: -65, mr: 110, exp: 5600, goldMin: 4000, goldMax: 9000, atkSpd: 2, dmg: [3, 30], db: 35, hit: 75, afkWe: 'winter',
    mag: { skn: '寒冬的暴風雪', cd: 80, dmg: [4, 45], db: 110, ele: 'water', alwaysHit: true },
    mag2: { skn: '冰之女王的吐息', cd: 120, chance: 0.5, dmg: [3, 40], db: 90, ele: 'water', alwaysHit: true, sec: { type: 'freeze', pbase: 100 } } }, '冰之女王', 'ice_queen');
  mk('afk_we_icemaid', { n: '冰之女王的侍女（寒冬）', race: '精靈', e: 'water', hp: 4500, ac: -55, mr: 80, exp: 900, atkSpd: 2, dmg: [2, 40], db: 25, hit: 65, afkWe: 'winter', weMinion: true, weMaid: true,
    mag: { skn: '冰錐', cd: 60, chance: 0.4, dmg: [3, 30], db: 40, ele: 'water', alwaysHit: true } }, '冰之女王侍女', 'ice_maid');
  try { MOB_PARTY_AOE_SKILLS.add('誓約的冰雪颶風'); MOB_PARTY_AOE_SKILLS.add('寒冬的暴風雪'); } catch (e) {}
  var BOSS = { senis: 'afk_we_senis', slayer: 'afk_we_slayer', dragon: 'afk_we_huntcap', kenn: 'afk_we_kenncap', winter: 'afk_we_icequeen' };
  var MINIONS = { senis: [['afk_we_medium', 2]], slayer: [], dragon: [['afk_we_hunter', 3]], kenn: [['afk_we_assassin', 2]], winter: [['afk_we_icemaid', 2]] };
  try {
    var TTMI = {}; ((W.AFK_TTMI_ITEMS && W.AFK_TTMI_ITEMS.items) || []).forEach(function (id) { TTMI[id] = 1; });
    var cp = function (to, from) { if (typeof MOB_DROPS !== 'undefined' && !MOB_DROPS[to] && MOB_DROPS[from]) MOB_DROPS[to] = MOB_DROPS[from].filter(function (x) { return !TTMI[x[0]]; }).map(function (x) { return x.slice(); }); };
    cp('魔女賽尼斯（血的誓約）', '賽尼斯(首領)'); cp('暗殺軍王史雷佛（刺殺令）', '暗殺軍王史雷佛'); cp('魔族獵龍隊長', '火焰之影親衛隊(巴風特)'); cp('篡位者的刺客頭目', '反王肯恩'); cp('冰之女王（寒冬）', '冰之女王');
  } catch (e) {}

  // ── 戰利品袋 ──
  var BAG = 'afk_we_bag';
  L.addItem(BAG, { n: '世界事件的戰利品袋', type: 'misc', eff: 'afk_we_bag', c: 'text-amber-300', img: IC('items/戰士的印記(亡命之徒)'), p: 0, afkWeBag: true,   /* eff：道具視窗才會出現「使用」按鈕（2026-10-30 修） */
    d: '打倒世界事件頭目得到的袋子。打開隨機得到：魔法結晶體 30～60（60%）、祝福的 對盔甲施法的卷軸（20%）、祝福的 對武器施法的卷軸（15%）、龍之鑽石 ×5（5%）。' });
  var CRYSTAL = function () { try { return W.AFK_TTMI_ITEMS.resolve(7102); } catch (e) { return null; } };
  var openBag = function (it) {
    var p = P(); if (!p || !it) return;
    if ((Number(it.cnt) || 1) > 1) it.cnt = (Number(it.cnt) || 1) - 1; else p.inv.splice(p.inv.indexOf(it), 1);
    var r = Math.random(), got = '';
    if (r < 0.6 && CRYSTAL() && DB.items[CRYSTAL()]) { var n = rint(30, 60); gainItem(CRYSTAL(), n, true, true); got = DB.items[CRYSTAL()].n + ' ×' + n; }
    else if (r < 0.8) { gainItem('scroll_armor_b', 1, true, true); got = DB.items.scroll_armor_b.n; }
    else if (r < 0.95) { gainItem('scroll_weapon_b', 1, true, true); got = DB.items.scroll_weapon_b.n; }
    else { var ok = false; try { ok = !!(W.pandoraAdjustSharedDiamonds(5) || {}).ok; } catch (e) {} if (ok) got = '龍之鑽石 ×5'; else { gainItem('scroll_weapon_b', 1, true, true); got = DB.items.scroll_weapon_b.n; } }
    sys('<span class="text-amber-300">打開世界事件的戰利品袋：' + got + '</span>');
    try { renderTabs(); updateUI(); saveGame(); } catch (e) {}
  };
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (uid) {
      var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uid; });
      if (it && it.id === BAG && !it.lock) { openBag(it); try { var left = p.inv.find(function (x) { return x.uid === uid; }); if (left && typeof openModal === 'function') openModal(left, false); else if (typeof closeModal === 'function') closeModal(); } catch (e) {} return; }
      return oUse.apply(this, arguments);
    };
  }

  // ── 地圖、等級（同克特）──
  var catOf = function (id) { if (typeof MAP_CATEGORIES === 'undefined') return null; for (var k in MAP_CATEGORIES) if ((MAP_CATEGORIES[k] || []).some(function (m) { return m.v === id; })) return k; return null; };
  var NO = { training: 1, dream_island: 1, barlog_room: 1, town_pride: 1 };
  var okMap = function (id) {
    if (W.__afkKurtHunt && W.__afkKurtHunt.okMap) return W.__afkKurtHunt.okMap(id);
    if (!id || id === 'rift_battle' || NO[id] || /^afk_|^dom_tower|^town_/.test(id)) return false;
    var c = catOf(id); if (c !== 'wild' && c !== 'dungeon' && c !== 'tower' && c !== 'pirate_island') return false;
    if (typeof PURE_BOSS_MAPS !== 'undefined' && PURE_BOSS_MAPS.indexOf(id) >= 0) return false;
    if (typeof KING_ROOMS !== 'undefined' && KING_ROOMS[id]) return false;
    if (typeof ANTHARAS_AREA_BOSS !== 'undefined' && ANTHARAS_AREA_BOSS[id]) return false;
    if ((W.__afkNoOfflineMaps || []).indexOf(id) >= 0) return false;
    try { if (typeof isSiegeArea === 'function' && isSiegeArea(id)) return false; } catch (e) {}
    return !!(DB.maps[id] && DB.maps[id].length);
  };
  var mapLv = function (id) { var ls = (DB.maps[id] || []).map(function (k) { return DB.mobs[k]; }).filter(function (m) { return m && !m.boss; }).map(function (m) { return Number(m.lv) || 1; }); return ls.length ? Math.round(ls.reduce(function (a, b) { return a + b; }, 0) / ls.length) : 1; };
  var levelFor = function (id) { return Math.max(18, Math.min(115, mapLv(id) + 8)); };
  var scale = function (base, Lv, hpMult) {
    var k = Lv / REF, m = JSON.parse(JSON.stringify(base));
    m.lv = Lv; m.hp = Math.max(1, Math.round(base.hp * Math.pow(k, 2.5) * (hpMult || 1)));
    if (Array.isArray(base.dmg)) m.dmg = [base.dmg[0], Math.max(2, Math.round(base.dmg[1] * k))];
    m.db = Math.max(0, Math.round((base.db || 0) * Math.pow(k, 1.3))); m.hit = Math.round((base.hit || 0) * k); m.ac = Math.round((base.ac || 0) * k); m.mr = Math.round((base.mr || 0) * k);
    ['mag', 'mag2', 'mag3'].forEach(function (f) { var s = m[f]; if (!s) return; if (Array.isArray(s.dmg)) { s.dmg = [s.dmg[0], Math.max(2, Math.round(s.dmg[1] * k))]; s.db = Math.round((s.db || 0) * Math.pow(k, 1.3)); } if (s.d) s.d = Math.max(1, Math.round(s.d * Math.pow(k, 1.3))); });
    m.exp = Math.round((base.exp || 0) * k * k * 3); m.goldMin = Math.round((base.goldMin || 0) * k * 3); m.goldMax = Math.round((base.goldMax || 0) * k * 3);
    return m;
  };

  // ── 隊伍 ──
  var catching = function () { try { return typeof W.__afkOfflineNow === 'function' && !!W.__afkOfflineNow(); } catch (e) { return false; } };
  var lordCity = function () { var c = null; try { c = typeof castleOwnerCity === 'function' ? castleOwnerCity() : null; } catch (e) {} if (!c) { try { var h = W.__afkCastleWar && W.__afkCastleWar.held ? W.__afkCastleWar.held() : []; if (h.length) c = h[0]; } catch (e) {} } return c; };   // 七城清單也算（2026-11-02 修：血盟沒記主城時一直不觸發）
  var targets = function (id, alive) {
    var p = P(); if (!p) return [];
    if (W.TwistedSpace?.here() && (!alive || !p.dead)) return alive ? L.boss.party() : [p].concat(GiranPartyView.combatAllies(p).filter(Boolean));
    var who = EV[id].who, out = [];
    if (who === 'lord') { if (lordCity() && (!alive || !p.dead)) out.push(p); return out; }
    if ((who === 'all' || p.cls === who) && (!alive || !p.dead)) out.push(p);
    GiranPartyView.combatAllies(p).forEach(function (a) { if (a && (who === 'all' || a.cls === who) && (!alive || (!a._downed && (a.curHp || 0) > 0))) out.push(a); });
    return out;
  };
  var allyCount = function () { var p = P(); return p ? (p.allies || []).filter(Boolean).length : 0; };
  var nameOf = function (t) { return t === P() ? '你' : esc(t._allyName || t.name || '傭兵'); };
  var party = function () { return L.boss.party(); };

  // ── 事件狀態（不存檔；冷卻存在角色上）──
  var act = null;
  var store = function () { var p = P(); if (!p) return {}; if (!p.afkWe || typeof p.afkWe !== 'object') p.afkWe = { cd: {}, gap: 0, stats: {} }; p.afkWe.cd = p.afkWe.cd || {}; p.afkWe.stats = p.afkWe.stats || {}; return p.afkWe; };
  var stat = function (id) { var s = store().stats; return s[id] || (s[id] = { met: 0, kills: 0, fails: 0, escapes: 0 }); };
  var onField = function (role) { return (mapState.mobs || []).map(function (m, i) { return [m, i]; }).filter(function (x) { var m = x[0]; return m && act && m._afkWe === act.id && !m._dead && m.curHp > 0 && (role === 'boss' ? m._weBoss : role ? m['_we' + role] : true); }); };
  var freeSlot = function (replace) {
    var ms = mapState.mobs || [], i;
    for (i = 0; i < ms.length; i++) if (!ms[i] || ms[i]._dead) return i;
    if (replace) for (i = 0; i < ms.length; i++) if (ms[i] && !ms[i].boss && !ms[i]._afkWe && !ms[i]._afkKurt) return i;
    return -1;
  };
  var placeOne = function (id, Lv, extra, replace) {
    var i = freeSlot(replace); if (i < 0) return null;
    var base = DB.mobs[id], m = scale(base, Lv, base.boss ? 1 + 0.15 * allyCount() : 1);
    return L.boss.place(i, m, Object.assign({ mobId: id, _afkWe: base.afkWe, _weL: Lv }, extra || {}));
  };
  var placeMinions = function (id, Lv) {
    var n = 0; (MINIONS[id] || []).forEach(function (x) { for (var k = 0; k < x[1]; k++) { var m = placeOne(x[0], Lv, { _weMinion: !!DB.mobs[x[0]].weMinion, _weMedium: !!DB.mobs[x[0]].weMedium, _weMaid: !!DB.mobs[x[0]].weMaid }, false); if (m) n++; } });
    return n;
  };
  var placeGroup = function (Lv, frac, idx) {
    var b;
    if (idx != null && idx >= 0) { var base = DB.mobs[BOSS[act.id]]; b = L.boss.place(idx, scale(base, Lv, 1 + 0.15 * allyCount()), { mobId: BOSS[act.id], _afkWe: act.id, _weL: Lv, _weBoss: true }); }
    else b = placeOne(BOSS[act.id], Lv, { _weBoss: true }, true);
    if (!b) return null;
    if (frac != null) b.curHp = Math.max(1, Math.round(b.hp * frac));
    placeMinions(act.id, Lv);
    try { if (typeof vfxBossEntrance === 'function' && !S().ff) vfxBossEntrance(b); } catch (e) {}
    try { if (!S().ff) renderMobs(); } catch (e) {}
    return b;
  };
  var badge = function () {
    try {
      var el = document.getElementById('afk-we-badge');
      if (!act) { if (el) el.remove(); return; }
      var host = (function () {   // 世界事件的狀態列共用容器：放在 #status-alerts 旁邊，不放裡面（核心每個 tick 都會改寫 #status-alerts 的文字，把徽章洗掉又加回 → 那一排一直抖；玩家 2026-10-29 22:37）
        var h = document.getElementById('afk-ev-badges'); if (h) return h;
        var sa = document.getElementById('status-alerts'); if (!sa || !sa.parentNode) return null;
        h = document.createElement('span'); h.id = 'afk-ev-badges'; h.className = 'text-sm'; h.style.cssText = 'font-weight:bold;font-variant-numeric:tabular-nums;white-space:nowrap';
        sa.parentNode.insertBefore(h, sa.nextSibling); return h;
      })(); if (!host) return;
      if (!el) { el = document.createElement('span'); el.id = 'afk-we-badge'; el.style.cssText = 'font-weight:bold;margin-left:6px'; host.appendChild(el); }
      var s = Math.max(0, Math.ceil(act.left / 10)), mm = Math.floor(s / 60), ss = s % 60;
      el.style.color = EV[act.id].color; var tx = EV[act.id].badge + ' ' + (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss; if (el.textContent !== tx) el.textContent = tx;
    } catch (e) {}
  };
  var chillMult = function () { return act && act.id === 'winter' && act.chill > 0 ? (act.chill >= 2 ? 0.6 : 0.8) : 1; };
  var curseApply = function () { try { if (typeof recomputeStats === 'function') recomputeStats(); var p = P(); if (p && p.hp > p.mhp) p.hp = p.mhp; } catch (e) {} };
  var end = function (why) {
    if (!act) return;
    var id = act.id, st = stat(id), hadCurse = act.curse > 0 || act.chill > 0;
    onField().forEach(function (x) { if (why !== 'kill' || !x[0]._weBoss) mapState.mobs[x[1]] = null; });
    try { if (!S().ff) renderMobs(); } catch (e) {}
    var msg = {
      senis: { kill: '魔女賽尼斯的身影碎成了冰屑——誓約騎士的詛咒，這一次被你斬斷了。', fail: '賽尼斯輕聲笑了：「誓約，就是要流盡最後一滴血。」她消失在霧裡。', time: '十分鐘過去，賽尼斯的詛咒慢慢散去了。' },
      slayer: { kill: '暗殺軍王史雷佛倒下了，刺殺令在火光裡燒成灰。', fail: '史雷佛收起短刀：「叛徒，就該是這個下場。」', time: '史雷佛的氣息消失了——他還會再來。' },
      dragon: { kill: '獵龍隊長倒下，剩下的隊員四散逃走。', fail: '獵龍隊帶著勝利的號角離開了。', time: '獵龍隊吹響撤退的號角，消失在地平線。' },
      kenn: { kill: '刺客頭目倒下了，你從他懷裡搜出反王親筆的懸賞令。', fail: '刺客們帶著你的消息回去領賞了。', time: '刺客們沒等到機會，退回了陰影裡。' },
      winter: { kill: '冰之女王碎成了滿地冰晶，寒冬退去，陽光照了下來。', fail: '冰之女王俯視著凍僵的隊伍：「在永恆的冬天裡安睡吧。」', time: '風雪漸漸停了，冰之女王回到了她的城堡。' }
    }[id];
    if (why === 'kill') st.kills++; else if (why === 'fail') st.fails++; else st.escapes++;
    sys('<span class="font-bold" style="color:' + EV[id].color + '">' + EV[id].badge.split(' ')[0] + ' ' + (msg[why] || msg.time) + '</span>');
    store().gap = Date.now() + GAP_MS;
    act = null; badge();
    if (hadCurse) curseApply();
  };
  var start = function (id, idx) {
    var p = P(), cur = mapState.current, Lv = levelFor(cur);
    act = { id: id, left: DUR, map: cur, wait: 0, hpFrac: 1, L: Lv, fled: false, curse: 0, curseAt: tk() + 600, freezeAt: tk() + 300, stealthAt: tk() + 300, callAt: tk() + 200, markAt: tk() + 450, mark: null, mediumAt: tk() + 1200, ambush: true, chill: 0, frostAt: tk() + 100, maidAt: tk() + 1200 };
    store().cd[id] = Date.now() + CD_MS; store().gap = Date.now() + GAP_MS;
    stat(id).met++;
    var intro = {
      senis: '☠ 冰冷的霧氣湧了上來——魔女賽尼斯找到了誓約騎士的後代。血的誓約詛咒！',
      slayer: '🗡 一把短刀從背後抵住了黑暗妖精的喉嚨——暗殺軍團的刺殺令已經發出！',
      dragon: '🐉 地平線上響起號角——火焰之影的獵龍隊盯上了龍騎士！',
      kenn: '👑 「城主的頭，值一座城。」——反王肯恩派來的刺客找上門了！',
      winter: '❄ 氣溫驟降，風雪從四面八方捲來——冰之女王降臨，寒冬開始了！'
    }[id];
    placeGroup(Lv, null, idx);
    sys('<span class="font-bold" style="color:' + EV[id].color + ';text-shadow:0 0 8px #000">' + intro + '</span><span class="text-slate-300">（Lv' + Lv + '，10 分鐘內換地圖也會追來）</span>');
    badge();
  };
  var kurtBusy = function () { try { return !!(W.__afkKurtHunt && W.__afkKurtHunt.hunt && W.__afkKurtHunt.hunt()); } catch (e) { return false; } };
  var canTrigger = function (id) {
    var p = P(); if (!p || act || p.dead || !on(id)) return false;
    if (p.classicMode) return false;   // 12-02 Ping：經典模式沒有世界事件
    if (p.sherineWorld && !p.sherineMad && !p.classicMode) return false;   // 11-19（Ping）：一般席琳模式沒有地區霸主、世界事件（瘋狂席琳、夢域鏡、次元照舊）
    if ((Number(p.lv) || 0) < LV_MIN || kurtBusy() || catching()) return false;
    try { if (W.__afkRegionBoss && W.__afkRegionBoss.active()) return false; } catch (e) {}   // 地區霸主在場時不疊世界事件
    var s = store(); if (Date.now() < (Number(s.gap) || 0) || Date.now() < (Number(s.cd[id]) || 0)) return false;
    if (!targets(id, false).length) return false;
    return okMap(mapState.current);
  };
  if (typeof W.spawnMob === 'function') {
    var oSpawn = W.spawnMob;
    W.spawnMob = function (idx) {
      var r = oSpawn.apply(this, arguments);
      try {
        var m = mapState.mobs && mapState.mobs[idx];
        if (m && !m.boss && !m._afkWe && !m._afkKurt && !act) {
          var ok = IDS.filter(canTrigger);
          if (ok.length && Math.random() < RATE * (typeof W.__afkEventRateMult === 'function' ? (Number(W.__afkEventRateMult(mapState.current)) || 1) : 1))   /* 時光屋 ×2 */ start(ok[Math.floor(Math.random() * ok.length)], idx);
        }
      } catch (e) { console.warn('[AFK-world-events] spawn', e); }
      return r;
    };
  }

  // ── 技能 ──
  var freeze = function (mob, t, skn) {
    var sk = { skn: skn, type: 'freeze', pbase: 200, alwaysHit: true };
    try { if (t === P()) applyMobMagic(mob, sk); else if (typeof applyMobMagicToAlly === 'function') applyMobMagicToAlly(mob, sk, t); } catch (e) {}
  };
  var skills = function (b) {
    var t = tk(), id = act.id;
    if (L.boss.halted(b)) { ['curseAt', 'freezeAt', 'stealthAt', 'callAt', 'markAt', 'mediumAt', 'frostAt', 'maidAt'].forEach(function (k) { act[k]++; }); if (act.mark) act.mark.end++; return; }
    var frac = b.curHp / Math.max(1, b.hp);
    if (id === 'senis') {
      var meds = onField('Medium');
      if (!meds.length && act.curse > 0) { act.curse = 0; curseApply(); clog('<span class="font-bold" style="color:#86efac">【詛咒的媒介】</span>媒介全部碎裂——血的誓約詛咒解除了（最大 HP 恢復）。', 'player'); }
      if (meds.length && t >= act.curseAt) { act.curseAt = t + 600; if (act.curse < 8) { act.curse++; curseApply(); clog('<span class="font-bold" style="color:#93c5fd">【血的誓約詛咒】</span>媒介發出低語——全隊最大 HP −' + (act.curse * 5) + '%（打倒詛咒的媒介才能解除）。'); } }
      if (!meds.length && t >= act.mediumAt) { act.mediumAt = t + 1200; var n = placeMinions('senis', act.L); if (n) clog('<span class="font-bold" style="color:#93c5fd">【詛咒的媒介】</span>賽尼斯又召喚了 ' + n + ' 個詛咒的媒介。'); }
      if (t >= act.freezeAt) { act.freezeAt = t + 300; var ks = targets('senis', true); if (ks.length) { var k = ks[Math.floor(Math.random() * ks.length)]; freeze(b, k, '誓約的冰封'); clog('<span class="font-bold" style="color:#93c5fd">【誓約的冰封】</span>賽尼斯指向 ' + nameOf(k) + '——冰封 3 秒。'); } }
    } else if (id === 'slayer') {
      if (!act.fled && frac <= 0.5) {
        act.fled = true; act.hpFrac = frac;
        onField().forEach(function (x) { mapState.mobs[x[1]] = null; });
        try { if (!S().ff) renderMobs(); } catch (e) {}
        clog('<span class="font-bold" style="color:#c4b5fd">【遁走】</span>史雷佛化成一道黑影消失了——換一張地圖，他會再追上來。');
        return;
      }
      if (t >= act.stealthAt && !(b._weStealth > t)) { act.stealthAt = t + 300; b._weStealth = t + 50; clog('<span class="font-bold" style="color:#c4b5fd">【隱身】</span>史雷佛融進了陰影——5 秒內打不到他，接下來的第一擊會很痛。'); }
      if (b._weStealth && t >= b._weStealth) { b._weStealth = 0; act.ambush = true; }
    } else if (id === 'dragon') {
      if (t >= act.callAt) { act.callAt = t + 200; act.callUntil = t + 50; clog('<span class="font-bold" style="color:#fdba74">【獵龍號令】</span>隊長吹響號角——5 秒內獵龍隊對龍騎士的傷害 +50%！'); }
    } else if (id === 'winter') {
      var maids = onField('Maid'), lvl = maids.length ? 2 : 1;
      if (act.chill !== lvl) { var was = act.chill; act.chill = lvl; curseApply(); if (was === 2 && lvl === 1) clog('<span class="font-bold" style="color:#86efac">【寒冬】</span>侍女倒下了，風雪變小了一些（攻擊速度 −20%、凍傷 2%）。', 'player'); }
      if (t >= act.frostAt) {
        act.frostAt = t + 100;
        party().forEach(function (m) { if (!m || m.dead || m._downed) return; var mx = m === P() ? (m.mhp || 1) : (m.mhp || m.curHp || 1); L.boss.hurt(m, mx * 0.02 * lvl, true, b); });
        if (t % 300 < 100) clog('<span class="font-bold" style="color:#7dd3fc">【凍傷】</span>寒風割過皮膚——全隊受到最大 HP ' + (2 * lvl) + '% 的傷害。');
      }
      if (t >= act.freezeAt) { act.freezeAt = t + 300; var all = targets('winter', true); if (all.length) { var k2 = all[Math.floor(Math.random() * all.length)]; freeze(b, k2, '女王的冰封'); clog('<span class="font-bold" style="color:#7dd3fc">【女王的冰封】</span>冰之女王指向 ' + nameOf(k2) + '——冰封 3 秒。'); } }
      if (!maids.length && t >= act.maidAt) { act.maidAt = t + 1200; var n2 = placeMinions('winter', act.L); if (n2) clog('<span class="font-bold" style="color:#7dd3fc">【寒冬】</span>冰之女王又喚來了 ' + n2 + ' 名侍女——風雪變大了。'); }
      else if (maids.length) act.maidAt = Math.max(act.maidAt, t + 1200);
    } else if (id === 'kenn') {
      if (act.mark && t >= act.mark.end) {
        var mk2 = act.mark; act.mark = null; var p = P();
        if (mk2.hp0 - b.curHp >= b.hp * 0.05) clog('<span class="font-bold" style="color:#86efac">【懸賞令】</span>猛攻逼退了刺客頭目——懸賞令被打斷！', 'player');
        else if (p && !p.dead) { clog('<span class="font-bold" style="color:#ef4444">【懸賞令】</span>刺客頭目的刀落下——你受到重創！'); L.boss.hurt(p, (p.mhp || 1) * 0.3, true, b); }
      } else if (!act.mark && t >= act.markAt) {
        act.markAt = t + 450; act.mark = { end: t + 50, hp0: b.curHp };
        clog('<span class="font-bold" style="color:#ef4444">【懸賞令】</span>刺客頭目盯上了城主：「你的頭值一座城。」（5 秒內打掉他 5% HP 可以打斷）');
      }
    }
  };
  // 詛咒：最大 HP（玩家走最大值掛點；傭兵直接壓住目前 HP）
  if (W.__afkMaxAdd && W.__afkMaxAdd.add) W.__afkMaxAdd.add(function (p) {
    if (act && act.id === 'senis' && act.curse > 0) p.mhp = Math.max(1, Math.round((p.mhp || 0) * (1 - 0.05 * act.curse)));
    // 寒冬：攻擊間隔 ÷0.8（−20%）／÷0.6（侍女活著，−40%）
    if (act && act.id === 'winter' && act.chill > 0 && p.d) { var f = 1 / chillMult(); if (p.d.aspd > 0) p.d.aspd *= f; if (p.d.aspdOff > 0) p.d.aspdOff *= f; }
  });
  var step = function () {
    var p = P(); if (!p || !act) return;
    if (!targets(act.id, true).length) { end('fail'); return; }
    var cur = mapState.current;
    if (!okMap(cur)) { badge(); return; }
    act.left--;
    if (act.left <= 0) { end('time'); return; }
    if (act.id === 'senis' && act.curse > 0) { var f2 = 1 - 0.05 * act.curse; GiranPartyView.combatAllies(p).forEach(function (a) { if (a && !a._downed && a.mhp && a.curHp > a.mhp * f2) a.curHp = Math.floor(a.mhp * f2); }); }
    var b = onField('boss')[0];
    if (b) { act.hpFrac = b[0].curHp / Math.max(1, b[0].hp); act.map = cur; skills(b[0]); }
    else if (act.map !== cur) { act.map = cur; act.wait = tk() + rint(200, 400); sys('<span style="color:' + EV[act.id].color + '">' + EV[act.id].badge.split(' ')[0] + ' 他們正在追過來……</span>'); }
    else if (act.wait && tk() >= act.wait) {
      act.wait = 0; act.fled = act.id === 'slayer' ? act.fled : false;
      var nb = placeGroup(levelFor(cur), act.hpFrac);
      if (nb) { act.L = nb._weL; act.ambush = true; clog('<span class="font-bold" style="color:' + EV[act.id].color + '">' + EV[act.id].badge.split(' ')[0] + ' 追上來了！</span>'); }
    }
    if (tk() % 10 === 0) badge();
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () { var t0 = tk(), r = oTick.apply(this, arguments); if (tk() !== t0) { try { step(); } catch (e) { console.warn('[AFK-world-events] tick', e); } } return r; };
  }
  // 70% 優先攻擊被追殺的人
  if (typeof W.enemyAttackChooseVictim === 'function') {
    var oChoose = W.enemyAttackChooseVictim;
    W.enemyAttackChooseVictim = function (mob, idx) {
      try {
        if (mob && mob._afkWe && act && mob._afkWe === act.id && !mob._weMedium && Math.random() < 0.7) {
          var ts = targets(act.id, true);
          if (ts.length) {
            var t = ts[Math.floor(Math.random() * ts.length)];
            try { if (typeof playMobAttack === 'function') playMobAttack(mob); } catch (e) {}
            if (t === P()) { enemyPhysicalAttack(mob, idx, 0, null, null, true); return; }
            enemyAttackAlly(mob, t, true); return;
          }
        }
      } catch (e) {}
      return oChoose.apply(this, arguments);
    };
  }
  // 受到的傷害：偷襲 ×2.5（史雷佛）、獵龍號令（對龍騎士 ×1.5）
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob) {
    if (!mob || !mob._afkWe || !act || mob._afkWe !== act.id || !ent) return 1;
    if (act.id === 'slayer' && mob._weBoss && act.ambush) { act.ambush = false; return 2.5; }
    if (act.id === 'dragon' && ent.cls === 'dragon' && tk() < (act.callUntil || 0)) return 1.5;
    return 1;
  });
  // 打出去的傷害：史雷佛隱身＝0、獵龍隊長活著時隊員 −80%
  var mod = function (target, v) {
    if (!target || !target._afkWe || !act || target._afkWe !== act.id) return v;
    if (act.id === 'slayer' && target._weBoss && target._weStealth > tk()) return 0;
    if (act.id === 'dragon' && target._weMinion && onField('boss').length) return v * 0.2;
    return v;
  };
  var hooked = false;
  var hookDmg = function () {
    var C = W.AFK_CARD_COMBAT; if (hooked || !C || typeof C.damage !== 'function') return; hooked = true;
    var o = C.damage;
    C.damage = function (actor, target, amount, opt) {
      var v = o.apply(this, arguments);
      try {
        if (v > 0 && target && target._afkWe) { var w = mod(target, v); if (w !== v) v = Math.floor(w); }
        if (v > 0 && actor && act && act.id === 'winter' && act.chill > 0 && actor !== P() && !actor._afkWe && target && !target.cls) { var w2 = Math.floor(v * chillMult()); if (w2 !== v) v = w2; }   // 寒冬：傭兵、寵物、召喚物打怪 −20%／−40%
      } catch (e) {}
      return v;
    };
  };
  hookDmg(); W.addEventListener('load', hookDmg);
  // 擊殺
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = mapState.mobs ? mapState.mobs[idx] : null, r = oKill.apply(this, arguments);
      try {
        if (m && m._dead && m._weBoss && !m._wePaid && act && m._afkWe === act.id) {
          m._wePaid = true;
          var got = [];
          if (!m._twisted) { gainItem(BAG, 1, true, true); got.push(DB.items[BAG].n); }
          if (act.id === 'kenn') { var g = (m._weL || 30) * 2000, p = P(); p.gold = (Number(p.gold) || 0) + g; got.push('懸賞金 ' + g.toLocaleString() + ' 金幣'); }
          if (got.length) sys('<span class="text-amber-300">' + esc(m.n) + ' 留下了：' + got.join('、') + '</span>');
          end('kill');
        }
      } catch (e) { console.warn('[AFK-world-events] kill', e); }
      return r;
    };
  }

  W.__afkWorldEvents = { EV: EV, IDS: IDS, RATE: RATE, CD_MS: CD_MS, GAP_MS: GAP_MS, DUR: DUR, LV_MIN: LV_MIN, BAG: BAG,
    active: function () { return act; }, start: function (id) { var i = freeSlot(true); if (i < 0) return false; start(id, i); return true; }, end: end, step: step,
    canTrigger: canTrigger, targets: targets, okMap: okMap, levelFor: levelFor, stats: stat, openBag: openBag, mod: mod, chillMult: chillMult, scale: scale };
})();

}catch(e){try{console.error("[pack] afk-world-events.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-ghostship.js */
/* ============================================================================
 * afk-ghostship.js — 幽靈船出航（玩家 2026-10-29 21:36：開船 30 分鐘一次 → 2026-10-30 14:22 改成每小時一次、靠岸 3 分鐘、15 分鐘沉船；外掛開關 ghostship，預設開）
 *
 *   時刻：照你電腦的時鐘，每個整點（:00）幽靈船靠上說話之島的港口。
 *         靠岸後 3 分鐘內可以找港口的「幽靈船的引路人」登船（Lv30 以上）；靠岸後 15 分鐘船會沉回霧裡，船上的人回到說話之島。
 *   船上：甲板上的船員（海賊骷髏、海賊骷髏刀手、船舶之墓的殭屍）一直湧出來，強度跟著你的等級（Lv30～115）；
 *         這一趟打倒 30 名船員，幽靈船長就會現身（每趟一次）：
 *           幽靈砲擊（每 15 秒，全隊水屬性）、深海的召喚（每 25 秒叫 2 名溺死的水手）、
 *           沉船的詛咒（HP 50% 以下：全隊每 10 秒受到最大 HP 3% 的傷害，直到船長倒下）。
 *   獎勵：船員照一般怪（經驗、金幣、掉落）；幽靈船長：德雷克的掉落表＋幽靈船的寶藏（魔法結晶體 40～80、L×1,500 金幣，
 *         另外 30% 祝福的盔甲／武器卷軸其中一張、5% 龍之鑽石 ×5）。
 *   不在船上的時候：靠岸時系統訊息通知；狀態列顯示「⛵ 幽靈船靠岸 mm:ss」倒數。
 *   副本性質：不會在離線補跑時進行；在船上不會觸發克特與其他世界事件。
 * ========================================================================== */
(function () {
  'use strict';
  (function () {   // 世界事件狀態列：多個倒數改成上下排，不擠壓「冒險地圖」標題（玩家 2026-10-30 13:49）
    if (document.getElementById('afk-ev-badges-css')) return;
    var st = document.createElement('style'); st.id = 'afk-ev-badges-css';
    st.textContent = '#afk-ev-badges{display:inline-flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:1px;line-height:1.2;white-space:nowrap;font-size:13px;min-width:0}'
      + '#afk-ev-badges>span{margin-left:0!important}#afk-ev-badges:empty{display:none}'
      + '#map-view-panel>.panel-header>span:first-child{white-space:nowrap;min-width:0}';
    (document.head || document.documentElement).appendChild(st);
  })();
  var W = window, T = W.AFK_TOGGLES, L = W.__afkLore, K = W.__afkNpcKit;
  if (T && T.register) T.register({ id: 'ghostship', name: '幽靈船出航（說話之島，每小時）', group: '遊戲內容',
    desc: '每個整點幽靈船靠上說話之島港口，3 分鐘內可以登船、15 分鐘後沉船；甲板上打倒 30 名船員，幽靈船長現身，打倒得到幽靈船的寶藏' });
  if (T && !T.enabled('ghostship')) return;
  if (!L || !K || typeof DB === 'undefined' || !DB.maps || !DB.mobs) return;

  var MAP = 'afk_ghostship', MAP_N = '幽靈船－甲板', TOWN = 'town_talking', NPC_ID = 'afk_npc_ghostship', NPC_N = '幽靈船的引路人';
  var EVERY = 60 * 60 * 1000, BOARD = 3 * 60 * 1000, VOYAGE = 15 * 60 * 1000, NEED = 30, LV_MIN = 30, REF = 65;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return Number(S().ticks) || 0; };
  var esc = L.esc, sys = L.sys, clog = L.clog, B = L.boss;
  var rint = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };

  // ── 時刻（本地時鐘的 :00；2026-10-30 14:22 起每小時一班，原本 :00／:30）──
  var now = function () { return (W.__afkGsNow ? W.__afkGsNow() : Date.now()); };
  var slot = function (t) { var d = new Date(t); d.setSeconds(0, 0); d.setMinutes(0); return d.getTime(); };   // 這一班的靠岸時間
  var docked = function (t) { t = t == null ? now() : t; return t - slot(t) < BOARD; };
  var sailing = function (t) { t = t == null ? now() : t; return t - slot(t) < VOYAGE; };
  var nextDock = function (t) { t = t == null ? now() : t; return slot(t) + EVERY; };
  var mmss = function (ms) { var s = Math.max(0, Math.ceil(ms / 1000)), m = Math.floor(s / 60); s %= 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; };
  var hhmm = function (t) { var d = new Date(t); return (d.getHours() < 10 ? '0' : '') + d.getHours() + ':' + (d.getMinutes() < 10 ? '0' : '') + d.getMinutes(); };

  // ── 怪物（數值以 Lv65 為準，實際依你的等級縮放）──
  var mk = function (id, def, anim, from) {
    var base = from && DB.mobs[from] ? JSON.parse(JSON.stringify(DB.mobs[from])) : {};
    ['n', 'afkTtmi', 'hard', 'img', 'boss'].forEach(function (k) { delete base[k]; });
    return L.addMob(id, Object.assign(base, { s: 'M', beh: '主動', lv: REF, afkGs: true }, def), anim);
  };
  mk('afk_gs_skel', { n: '幽靈船的海賊骷髏', race: '不死', e: 'water', hp: 2400, ac: -45, mr: 50, exp: 700, goldMin: 200, goldMax: 400, atkSpd: 1.6, dmg: [2, 40], db: 22, hit: 60 }, '海賊骷髏', 'pirate_skeleton');
  mk('afk_gs_blade', { n: '幽靈船的骷髏刀手', race: '不死', e: 'water', hp: 2800, ac: -50, mr: 55, exp: 800, goldMin: 220, goldMax: 450, atkSpd: 1.4, dmg: [2, 46], db: 26, hit: 66 }, '海賊骷髏刀手', 'pirate_skelblade');
  mk('afk_gs_zombie', { n: '船舶之墓的溺死者', race: '不死', e: 'water', hp: 3200, ac: -40, mr: 60, exp: 850, goldMin: 200, goldMax: 400, atkSpd: 2, dmg: [3, 36], db: 20, hit: 56,
    mag: { skn: '海水的詛咒', cd: 80, chance: 0.3, dmg: [3, 30], db: 40, ele: 'water', alwaysHit: true } }, '船舶之墓殭屍(男)');
  mk('afk_gs_sailor', { n: '溺死的水手', race: '不死', e: 'water', hp: 1800, ac: -40, mr: 40, exp: 300, atkSpd: 1.6, dmg: [2, 34], db: 18, hit: 58 }, '船舶之墓殭屍(女)');
  mk('afk_gs_captain', { n: '幽靈船長', boss: true, s: 'L', race: '不死', e: 'water', hp: 30000, ac: -70, mr: 100, exp: 6000, goldMin: 5000, goldMax: 10000, atkSpd: 1.5, dmg: [3, 60], db: 50, hit: 85,
    mag: { skn: '幽靈砲擊', cd: 150, dmg: [4, 50], db: 120, ele: 'water', alwaysHit: true } }, '德雷克', 'pirate_drake');
  try { MOB_PARTY_AOE_SKILLS.add('幽靈砲擊'); } catch (e) {}
  var CREW = ['afk_gs_skel', 'afk_gs_blade', 'afk_gs_zombie'];
  try {
    var TTMI = {}; ((W.AFK_TTMI_ITEMS && W.AFK_TTMI_ITEMS.items) || []).forEach(function (id) { TTMI[id] = 1; });
    var cp = function (to, from) { if (typeof MOB_DROPS !== 'undefined' && !MOB_DROPS[to] && MOB_DROPS[from]) MOB_DROPS[to] = MOB_DROPS[from].filter(function (x) { return !TTMI[x[0]]; }).map(function (x) { return x.slice(); }); };
    cp('幽靈船長', '德雷克'); cp('幽靈船的海賊骷髏', '海賊骷髏'); cp('幽靈船的骷髏刀手', '海賊骷髏刀手');
  } catch (e) {}

  // ── 地圖 ──
  DB.maps[MAP] = CREW.concat(['afk_gs_captain']);
  try { W.__afkNoOfflineMaps = (W.__afkNoOfflineMaps || []).concat([MAP]); } catch (e) {}
  try { SPECIAL_AREA_BG[MAP] = 'assets/area/1920x1080/海賊島.jpg'; } catch (e) {}
  try { if (typeof MAP_DESC !== 'undefined' && !MAP_DESC[MAP]) MAP_DESC[MAP] = '每個整點從霧裡駛進說話之島港口的幽靈船。甲板上的船員早就不是活人了。'; } catch (e) {}
  try { if (typeof SANCTUARY_MAP_NAMES !== 'undefined') SANCTUARY_MAP_NAMES[MAP] = MAP_N; } catch (e) {}

  var Lv = function () { var p = P(); return Math.max(LV_MIN, Math.min(115, Number(p && p.lv) || LV_MIN)); };
  var scale = function (base, lv, hpMult) {
    var k = lv / REF, m = JSON.parse(JSON.stringify(base));
    m.lv = lv; m._gsL = lv;   // 船長寶箱的金幣＝船長等級×1,500（2026-11-01：原本沒記，寶箱一直用船員等級算）
    m.hp = Math.max(1, Math.round(base.hp * Math.pow(k, 2.5) * (hpMult || 1)));
    if (Array.isArray(base.dmg)) m.dmg = [base.dmg[0], Math.max(2, Math.round(base.dmg[1] * k))];
    m.db = Math.max(0, Math.round((base.db || 0) * Math.pow(k, 1.3))); m.hit = Math.round((base.hit || 0) * k); m.ac = Math.round((base.ac || 0) * k); m.mr = Math.round((base.mr || 0) * k);
    ['mag', 'mag2'].forEach(function (f) { var sk = m[f]; if (sk && Array.isArray(sk.dmg)) { sk.dmg = [sk.dmg[0], Math.max(2, Math.round(sk.dmg[1] * k))]; sk.db = Math.round((sk.db || 0) * Math.pow(k, 1.3)); } });
    m.exp = Math.round((base.exp || 0) * k * k); m.goldMin = Math.round((base.goldMin || 0) * k); m.goldMax = Math.round((base.goldMax || 0) * k);
    return m;
  };
  var allyN = function () { var p = P(); return p ? (p.allies || []).filter(Boolean).length : 0; };

  // ── 這一趟的狀態（不存檔；登船那一班的時間存在角色上，重新讀檔還在同一班就留在船上）──
  var run = null;   // { slot, L, kills, captain: 0 未出／1 在場／2 已倒, curseOn, cannonAt, callAt, curseAt }
  var store = function () { var p = P(); if (!p) return {}; if (!p.afkGs || typeof p.afkGs !== 'object') p.afkGs = { voy: 0, kills: 0, captains: 0, rides: 0 }; return p.afkGs; };
  var newRun = function (sl) { run = { slot: sl, L: Lv(), kills: 0, captain: 0, curseOn: false, cannonAt: 0, callAt: 0, curseAt: 0 }; return run; };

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
  var canBoard = function () {
    var p = P(); if (!p) return '請先進入遊戲。';
    if (p.classicMode) return '經典模式沒有幽靈船。';   // 12-02 Ping
    if ((Number(p.lv) || 1) < LV_MIN) return '需要 Lv' + LV_MIN + '。';
    if (p.dead) return '先復活再登船。';
    if (!docked()) return '幽靈船還沒靠岸。下一班 ' + hhmm(nextDock()) + '（' + mmss(nextDock() - now()) + ' 後）。';
    return null;
  };
  var board = function () {
    var p = P(), why = canBoard(); if (why) { sys('<span class="text-amber-300">' + esc(NPC_N) + '：' + esc(why) + '</span>'); return false; }
    if (typeof mercenaryRoleBattleBlocked === 'function' && mercenaryRoleBattleBlocked(MAP)) return false;
    try { if (typeof closeNpcInteraction === 'function') closeNpcInteraction(); } catch (e) {}
    try { if (typeof closeTownFloatWindow === 'function') closeTownFloatWindow(); } catch (e) {}
    try { if (typeof closeWarehouseWindow === 'function') closeWarehouseWindow(); } catch (e) {}
    try { if (typeof saveSiegeBossHp === 'function') saveSiegeBossHp(); } catch (e) {}
    var sl = slot(now()), st = store();
    if (!run || run.slot !== sl) newRun(sl);
    if (st.voy !== sl) { st.voy = sl; st.rides = (st.rides || 0) + 1; }
    mapState.current = MAP; p.lastBattleMap = MAP;
    mapState.mobs = [null, null, null, null, null]; mapState.spawnAt = [null, null, null, null, null];
    mapState.targetIdx = -1; mapState.forceBoss = false;
    sys('<span class="font-bold" style="color:#5eead4">⛵ 你踏上濕滑的甲板，身後的跳板沉進了霧裡——幽靈船出航了。</span><span class="text-slate-300">（Lv' + run.L + '；打倒 ' + NEED + ' 名船員，幽靈船長就會現身；' + hhmm(sl + VOYAGE) + ' 船會沉回霧裡）</span>');
    try { if (typeof _vfxClearAll === 'function') _vfxClearAll(); } catch (e) {}
    try { if (typeof auditReset === 'function') auditReset(); } catch (e) {}
    showBattle();
    return true;
  };
  var leave = function (why) {
    if (typeof mapState === 'undefined' || mapState.current !== MAP) { run = null; return; }
    var p = P();
    sys(why === 'sink' ? '<span class="font-bold" style="color:#5eead4">⛵ 霧越來越濃，幽靈船慢慢沉了下去——等你回過神來，已經站在說話之島的港口。</span>'
      : '<span class="font-bold" style="color:#5eead4">⛵ 你回到了說話之島的港口。</span>');
    run = null;
    try { if (p && p.dead) return; setMapSelectors(TOWN); changeMap(true); saveGame(); } catch (e) { console.warn('[AFK-ghostship] leave', e); }
  };

  // ── 出怪：船員一直湧出；滿 30 名換船長（每趟一次）──
  var place = function (idx, id, extra) {
    var base = DB.mobs[id], m = scale(base, base.boss ? run.L + 5 : run.L, base.boss ? 1 + 0.15 * allyN() : 1);
    var mob = B.place(idx, m, Object.assign({ mobId: id, _gs: true }, extra || {}));
    return mob;
  };
  var captainOn = function () { return (mapState.mobs || []).some(function (m) { return m && m._gsCaptain && !m._dead && m.curHp > 0; }); };
  if (typeof W.spawnMob === 'function') {
    var oSpawn = W.spawnMob;
    W.spawnMob = function (idx) {
      if (typeof mapState === 'undefined' || mapState.current !== MAP) return oSpawn.apply(this, arguments);
      var keep = function () { if (!mapState.mobs[idx] || mapState.mobs[idx]._dead) mapState.mobs[idx] = null; };
      if (!run) return keep();
      try {
        if (run.captain === 0 && run.kills >= NEED) {
          run.captain = 1; var t = tk(); run.cannonAt = t + 150; run.callAt = t + 250; run.curseAt = 0;
          var c = place(idx, 'afk_gs_captain', { _gsCaptain: true });
          sys('<span class="font-bold" style="color:#5eead4;text-shadow:0 0 8px #000">⛵ 船艙的門被一腳踹開——「誰准你們上我的船？」幽靈船長現身了！</span>');
          try { if (typeof vfxBossEntrance === 'function' && !S().ff) vfxBossEntrance(c); } catch (e) {}
        } else place(idx, CREW[Math.floor(Math.random() * CREW.length)]);
        try { if (!S().ff) renderMobs(); } catch (e) {}
      } catch (e) { console.warn('[AFK-ghostship] spawn', e); keep(); }
    };
  }
  var treasure = function (m) {
    var p = P(), got = [], CR = null;
    try { CR = W.AFK_TTMI_ITEMS.resolve(7102); } catch (e) {}
    if (CR && DB.items[CR]) { var n = rint(40, 80); gainItem(CR, n, true, true); got.push(DB.items[CR].n + ' ×' + n); }
    var g = (m._gsL || run.L) * 1500; p.gold = (Number(p.gold) || 0) + g; got.push(g.toLocaleString() + ' 金幣');
    if (Math.random() < 0.3) { var sc = Math.random() < 0.5 ? 'scroll_armor_b' : 'scroll_weapon_b'; if (DB.items[sc]) { gainItem(sc, 1, true, true); got.push(DB.items[sc].n); } }
    if (Math.random() < 0.05) { var ok = false; try { ok = !!(W.pandoraAdjustSharedDiamonds(5) || {}).ok; } catch (e) {} if (ok) got.push('龍之鑽石 ×5'); }
    sys('<span class="text-amber-300">⛵ 船長的寶箱裡有：' + got.join('、') + '</span>');
    try { updateUI(); saveGame(); } catch (e) {}
  };
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = mapState.mobs ? mapState.mobs[idx] : null, r = oKill.apply(this, arguments);
      try {
        if (m && m._dead && m._gs && !m._gsPaid && run && mapState.current === MAP) {
          m._gsPaid = true; var st = store();
          if (m._gsCaptain) {
            run.captain = 2; run.curseOn = false; st.captains = (st.captains || 0) + 1;
            sys('<span class="font-bold" style="color:#fde68a">⛵ 幽靈船長跪倒在甲板上，化成一灘海水。船身開始傾斜——這艘船撐不了多久了。</span>');
            treasure(m);
          } else if (!m._gsSummon) {
            run.kills++; st.kills = (st.kills || 0) + 1;
            if (run.captain === 0 && (run.kills === 10 || run.kills === 20)) clog('<span style="color:#5eead4">⛵ 船艙深處傳來沉重的腳步聲……（船員 ' + run.kills + '／' + NEED + '）</span>');
          }
        }
      } catch (e) { console.warn('[AFK-ghostship] kill', e); }
      return r;
    };
  }

  // ── 船長的技能 ──
  var cast = function (mob, sk) { try { castMobMagic(mob, sk); } catch (e) {} };
  var captainTick = function () {
    var c = (mapState.mobs || []).find(function (m) { return m && m._gsCaptain && !m._dead && m.curHp > 0; });
    if (!c) return;
    var t = tk();
    if (B.halted(c)) { run.cannonAt++; run.callAt++; if (run.curseAt) run.curseAt++; return; }
    if (t >= run.cannonAt) { run.cannonAt = t + 150; clog('<span class="font-bold" style="color:#5eead4">【幽靈砲擊】</span>船舷的砲口一齊噴出冰冷的海水！'); cast(c, c.mag); }
    if (t >= run.callAt) {
      run.callAt = t + 250; var n = 0;
      for (var i = 0; i < mapState.mobs.length && n < 2; i++) { var x = mapState.mobs[i]; if (!x || x._dead) { place(i, 'afk_gs_sailor', { _gsSummon: true }); n++; } }
      if (n) { clog('<span class="font-bold" style="color:#5eead4">【深海的召喚】</span>船長敲響船鐘，' + n + ' 名溺死的水手從海裡爬上甲板。'); try { if (!S().ff) renderMobs(); } catch (e) {} }
    }
    if (!run.curseOn && c.curHp <= c.hp * 0.5) { run.curseOn = true; run.curseAt = t + 100; clog('<span class="font-bold" style="color:#ef4444">【沉船的詛咒】</span>「這艘船沉了一百年，你們也一起下來吧！」——全隊每 10 秒受到最大 HP 3% 的傷害。'); }
    if (run.curseOn && t >= run.curseAt) { run.curseAt = t + 100; B.party().forEach(function (m) { if (!m || m.dead || m._downed) return; var mx = m === P() ? (m.mhp || 1) : (m.mhp || m.curHp || 1); B.hurt(m, mx * 0.03); }); }
  };

  // ── 時鐘：通知、狀態列、到點沉船 ──
  var lastNote = 0;
  var badge = function () {
    try {
      var el = document.getElementById('afk-gs-badge'), p = P(), t = now(), txt = '';
      var onShip = typeof mapState !== 'undefined' && mapState.current === MAP;
      if (p && onShip && sailing(t)) txt = '⛵ 幽靈船 ' + mmss(slot(t) + VOYAGE - t) + (run && run.captain === 0 ? '（船員 ' + run.kills + '／' + NEED + '）' : '');
      else if (p && (Number(p.lv) || 0) >= LV_MIN && docked(t)) txt = '⛵ 幽靈船靠岸 ' + mmss(slot(t) + BOARD - t);
      if (!txt) { if (el) el.remove(); return; }
      var host = (function () {   // 世界事件的狀態列共用容器：放在 #status-alerts 旁邊，不放裡面（核心每個 tick 都會改寫 #status-alerts 的文字，把徽章洗掉又加回 → 那一排一直抖；玩家 2026-10-29 22:37）
        var h = document.getElementById('afk-ev-badges'); if (h) return h;
        var sa = document.getElementById('status-alerts'); if (!sa || !sa.parentNode) return null;
        h = document.createElement('span'); h.id = 'afk-ev-badges'; h.className = 'text-sm'; h.style.cssText = 'font-weight:bold;font-variant-numeric:tabular-nums;white-space:nowrap';
        sa.parentNode.insertBefore(h, sa.nextSibling); return h;
      })(); if (!host) return;
      if (!el) { el = document.createElement('span'); el.id = 'afk-gs-badge'; el.style.cssText = 'font-weight:bold;margin-left:6px;color:#5eead4'; host.appendChild(el); }
      if (el.textContent !== txt) el.textContent = txt;
    } catch (e) {}
  };
  var catching = function () { try { return typeof W.__afkOfflineNow === 'function' && !!W.__afkOfflineNow(); } catch (e) { return false; } };
  var clock = function () {
    var p = P(); if (!p) return;
    var t = now(), sl = slot(t), onShip = typeof mapState !== 'undefined' && mapState.current === MAP;
    if (onShip) {
      if (!sailing(t) || (store().voy && store().voy !== sl)) { leave('sink'); badge(); return; }
      if (!run || run.slot !== sl) newRun(sl);
      captainTick();
    } else if (run) run = null;
    if (docked(t) && lastNote !== sl && !catching() && !p.classicMode && (Number(p.lv) || 0) >= LV_MIN) {
      lastNote = sl;
      if (!onShip) sys('<span class="font-bold" style="color:#5eead4">⛵ 霧裡傳來船鐘聲——幽靈船靠上了說話之島的港口！' + hhmm(sl + BOARD) + ' 前可以找港口的「' + NPC_N + '」登船。</span>');
    }
    if (tk() % 10 === 0) badge();
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () { var t0 = tk(), r = oTick.apply(this, arguments); if (tk() !== t0) { try { clock(); } catch (e) { console.warn('[AFK-ghostship] tick', e); } } return r; };
  }
  // 在城裡（不跑戰鬥 tick）也要更新狀態列與靠岸通知
  setInterval(function () { try { liveCd(); } catch (e) {} }, 1000);
  setInterval(function () { try { if (!S().running || (typeof mapState !== 'undefined' && mapState.current !== MAP)) { var p = P(); if (p) { var t = now(), sl = slot(t); if (docked(t) && lastNote !== sl && (Number(p.lv) || 0) >= LV_MIN && !catching()) { lastNote = sl; sys('<span class="font-bold" style="color:#5eead4">⛵ 霧裡傳來船鐘聲——幽靈船靠上了說話之島的港口！' + hhmm(sl + BOARD) + ' 前可以找港口的「' + NPC_N + '」登船。</span>'); } } } badge(); } catch (e) {} }, 1000);

  // ── NPC ──
  K.addNpc(TOWN, { id: NPC_ID, n: NPC_N, title: '港口', type: 'travel', classicHide: true,
    d: '站在說話之島港口霧裡的老水手。每個整點，幽靈船會靠岸 3 分鐘，他會帶你登船。' }, '1045');
  var ui = { err: '' };
  var cdHtml = function (t) {
    var st = store();
    return (docked(t) ? '<b style="color:#5eead4">幽靈船正在靠岸</b>：還可以登船 ' + mmss(slot(t) + BOARD - t) + '，' + hhmm(slot(t) + VOYAGE) + ' 開走。'
      : '下一班 <b>' + hhmm(nextDock(t)) + '</b>（' + mmss(nextDock(t) - t) + ' 後）。') + '　搭過 ' + (st.rides || 0) + ' 趟、打倒船長 ' + (st.captains || 0) + ' 次。';
  };
  // NPC 視窗開著時每秒只更新倒數那一行（整個重畫會吃掉手機上的點擊）；靠岸／離岸那一刻才整個重畫，讓「登船」按鈕跟著開關（2026-10-29 23:06）
  var liveCd = function () {
    var el = document.getElementById('afk-gs-cd'); if (!el || !P()) return;
    var t = now(), d = docked(t) ? '1' : '0';
    if (el.getAttribute('data-docked') !== d) { var box = document.getElementById('afk-gs-npc'); if (box && box.parentNode) paint(box.parentNode); return; }
    var h = cdHtml(t); if (el.innerHTML !== h) el.innerHTML = h;
  };
  var paint = function (div) {
    var box = div.querySelector('#afk-gs-npc'); if (!box) return;
    var p = P(); if (!p) return;
    var t = now(), why = canBoard(), st = store(), d = docked(t);
    var h = '<div class="ax-h">幽靈船出航</div>'
      + '<div class="ax-note">每個<b>整點</b>（照你電腦的時鐘），幽靈船會從霧裡靠上這座港口，<b>停 3 分鐘</b>讓人登船，靠岸 <b>15 分鐘</b>後沉回霧裡、船上的人回到這裡。'
      + '甲板上的船員會一直湧出來（強度跟著你的等級）；這一趟打倒 ' + NEED + ' 名船員，<b>幽靈船長</b>就會現身：幽靈砲擊、深海的召喚、HP 一半以下的沉船的詛咒。打倒他得到船長的寶箱（魔法結晶體、金幣、機率祝福卷軸與龍之鑽石）。</div>'
      + '<div class="ax-note" id="afk-gs-cd" data-docked="' + (d ? 1 : 0) + '">' + cdHtml(t) + '</div>';
    h += K.rowHtml({ key: 'board', name: '登船', color: '#99f6e4', desc: '需要 Lv' + LV_MIN + '。登船後甲板上的船員依你的等級變強。', why: why || '', btns: [['board', '登船', !why]] }, 'data-gs');
    if (ui.err) h += '<div class="ax-err">' + esc(ui.err) + '</div>';
    K.repaint(box, h);
  };
  var render = function (div) {
    if (!div) return; K.css(); ui.err = '';
    div.innerHTML = '<div class="afk-ax"><div class="ax-lore">「聽見船鐘了嗎？那艘船一百年前就沉了，可是它每半個時辰就回來一次……」</div></div>';
    var box = document.createElement('div'); box.className = 'afk-ax'; box.id = 'afk-gs-npc'; div.appendChild(box);
    paint(div);
    if (!div.__afkGsBound) {
      div.__afkGsBound = true;
      div.addEventListener('click', function (ev) { var b = ev.target.closest('button[data-gs]'); if (!b || b.disabled || !div.querySelector('#afk-gs-npc')) return; if (b.getAttribute('data-gs') === 'board') board(); });
    }
  };
  K.hookNpc(NPC_ID, NPC_N, '港口', render);

  W.__afkGhostShip = { MAP: MAP, TOWN: TOWN, NPC_ID: NPC_ID, NEED: NEED, EVERY: EVERY, BOARD: BOARD, VOYAGE: VOYAGE, LV_MIN: LV_MIN,
    slot: slot, docked: docked, sailing: sailing, nextDock: nextDock, canBoard: canBoard, board: board, leave: leave, clock: clock, render: render, liveCd: liveCd,
    run: function () { return run; }, stats: store };
})();

}catch(e){try{console.error("[pack] afk-ghostship.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-region-boss.js */
/* ============================================================================
 * afk-region-boss.js — 地區霸主（玩家 2026-10-30：「每個地區有自己的地區特殊王，打倒會掉落道具」）
 *
 *   15 個地區各有一名霸主（銀騎士村、妖精森林、說話之島、燃柳村、古魯丁、肯特、風木、海音、奇岩、龍之谷、威頓、歐瑞、亞丁、傲慢之塔、拉斯塔巴德）。
 *   出現：角色 Lv15 以上，在該地區的野外／地監／傲慢之塔（城鎮、副本、時空裂痕、攻城、純 BOSS 房不出現）每次新出怪 1%；
 *         同一個地區 30 分鐘內只出一次，任何霸主離場後全部再等 5 分鐘；世界事件、克特、幽靈船進行中與離線補跑期間不出現。
 *   不追人：霸主守在出現的地圖 5 分鐘（只在那張圖計時），換地圖就回巢穴。
 *   強度：L＝地圖一般怪平均等級＋5（18～120），HP×(L÷65)^2.5×(1＋0.15×傭兵數)，傷害骰×L÷65、額外傷害×(L÷65)^1.3（同世界事件）。
 *   招式（每名霸主兩種）：
 *     召喚：每 45 秒，手下少於 2 名時叫 2 名；
 *     狂暴：HP 30% 以下一次，攻擊速度 ×1.5、造成的傷害 ×1.3；
 *     震地：每 30 秒全隊受到最大 HP 6% 的傷害；
 *     再生：每 10 秒回復最大 HP 2%；
 *     魔法屏障／物理屏障：每 40 秒張開 6 秒，該類傷害無效（幻術士「粉碎能量」打破魔法屏障、妖精「污濁之水」沖散物理屏障）。
 *   打倒：經驗、金幣 ×3、原型的掉落表、「地區霸主的寶箱」×1、該地區的「霸主的證明」×1（特殊收藏用）。
 *   席琳夢域鏡（afk-dreamboss）：出場全隊目前 HP 5%＋5 秒內每秒 3%；5% 機率「霸主群」——場上 5 隻都變成這名霸主（各自掉寶箱與證明，全倒才算打倒），全隊再受目前 HP 30%。
 *   外掛開關 regionboss（預設開）。
 * ========================================================================== */
(function () {
  'use strict';
  (function () {   // 世界事件狀態列：多個倒數改成上下排，不擠壓「冒險地圖」標題（玩家 2026-10-30 13:49）
    if (document.getElementById('afk-ev-badges-css')) return;
    var st = document.createElement('style'); st.id = 'afk-ev-badges-css';
    st.textContent = '#afk-ev-badges{display:inline-flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:1px;line-height:1.2;white-space:nowrap;font-size:13px;min-width:0}'
      + '#afk-ev-badges>span{margin-left:0!important}#afk-ev-badges:empty{display:none}'
      + '#map-view-panel>.panel-header>span:first-child{white-space:nowrap;min-width:0}';
    (document.head || document.documentElement).appendChild(st);
  })();
  var W = window, T = W.AFK_TOGGLES, L = W.__afkLore;
  if (T && T.register) T.register({ id: 'regionboss', name: '地區霸主', group: '遊戲內容',
    desc: '每個地區有自己的霸主：在該地區的野外與地監每次出怪 1% 現身（同地區 30 分鐘一次），守在原地 5 分鐘，打倒得寶箱與霸主的證明' });
  if (T && !T.enabled('regionboss')) return;
  if (!L || typeof DB === 'undefined' || !DB.mobs || typeof MAP_REGIONS === 'undefined') return;

  var RATE = 0.01, CD_MS = 30 * 60 * 1000, GAP_MS = 5 * 60 * 1000, DUR = 3000, LV_MIN = 15, REF = 65;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return Number(S().ticks) || 0; };
  var esc = L.esc, sys = L.sys, clog = L.clog;
  var IC = function (p) { return 'assets/icons/' + p + '.png'; };
  var mobIdByName = function (n) { for (var k in DB.mobs) if (DB.mobs[k] && DB.mobs[k].n === n && !DB.mobs[k].boss) return k; return null; };
  var protoOf = function (n) { var hit = null; for (var k in DB.mobs) if (DB.mobs[k] && DB.mobs[k].n === n) { hit = k; if (!DB.mobs[k].afkTtmi) break; } return hit; };

  // ── 十五名霸主（mech：summon／enrage／quake／regen／shieldM／shieldP）──
  var R = [
    { r: 'silverknight', n: '背誓的銀騎士 歐德', proto: '黑騎士', race: '黑騎士', e: 'none', mech: ['summon', 'enrage'], minion: '骷髏',
      lore: '曾經守衛銀騎士村的騎士。為了活下去向黑騎士團低頭，從此帶著亡者在村外遊蕩。', trophy: '背誓者的銀徽章', ti: 'items/法令軍王徽印' },
    { r: 'fairyforest', n: '腐化的卡司特之王', proto: '卡司特', race: '卡司特', e: 'earth', mech: ['regen', 'summon'], minion: '那魯加妖魔',
      lore: '喝了被汙染的泉水而巨大化的卡司特。妖精們說牠的根扎進了森林的傷口，只要還站著就會一直長回來。', trophy: '腐化的樹根', ti: 'items/污濁安特的樹枝' },
    { r: 'talkingisland', n: '蛛巢之母', proto: '阿勒尼亞', race: '蜘蛛', e: 'earth', mech: ['summon', 'quake'], minion: '楊果里恩',
      lore: '說話之島北方森林深處的巨大母蛛。牠產下的楊果里恩，就是島上蜘蛛越打越多的原因。', trophy: '母蛛的毒囊', ti: 'items/墮落之毒' },
    { r: 'burningwillow', n: '沉沒的海賊王 德雷克', proto: '德雷克', race: '不死', e: 'water', mech: ['quake', 'summon'], minion: '海賊骷髏',
      lore: '海賊島傳說裡沉了船的海賊王。滿月的夜裡，他會帶著船員爬上岸，用幽靈炮轟擊所有靠近寶藏的人。', trophy: '海賊王的金幣', ti: 'items/金幣' },
    { r: 'gludin', n: '古魯丁的守墓人', proto: '死神', race: '不死', e: 'earth', mech: ['summon', 'enrage'], minion: '食屍鬼',
      lore: '古魯丁墓園裡沒有人記得名字的守墓人。誰驚動了亡者，他就讓誰一起留下來。', trophy: '守墓人的鐮刀碎片', ti: 'items/墮落鐮刀' },
    { r: 'kent', n: '肯特草原的狂暴歐吉', proto: '歐吉', race: '歐吉', e: 'none', mech: ['enrage', 'quake'], minion: '歐吉',
      lore: '在肯特城外的草原上橫衝直撞的巨大歐吉。腳步一落，地面就跟著震動。', trophy: '狂暴歐吉的獠牙', ti: 'items/墮落之牙' },
    { r: 'windwood', n: '失控的實驗體「零號」', proto: '實驗變異怪(咆哮翼魔)', race: '惡魔', e: 'wind', mech: ['shieldP', 'summon'], minion: '秘密實驗室騎兵',
      lore: '魔族實驗室最早的作品，逃出來之後一直在風木沙漠遊蕩。外殼會張開一層擋住刀劍的屏障。', trophy: '零號的實驗核心', ti: 'items/瘴氣魔石' },
    { r: 'heine', n: '暴走的古代高崙', proto: '牛人高崙', race: '高崙', e: 'earth', mech: ['shieldM', 'quake'], minion: '高崙守護者(石頭)',
      lore: '海音一帶古王國留下的高崙。核心裡刻著拒絕魔法的咒文，暴走之後誰也停不下來。', trophy: '古代高崙的咒文核心', ti: 'items/高崙之心' },
    { r: 'giran', n: '奇岩叢林的虎王', proto: '森林老虎', race: '動物', e: 'water', mech: ['enrage', 'regen'], minion: '森林老虎',
      lore: '奇岩叢林最深處的老虎之王。獵人說牠的傷口一轉眼就會癒合，要一口氣打倒。', trophy: '虎王的毛皮', ti: 'items/奇美拉之皮(獅子)' },
    { r: 'dragonvalley', n: '龍之谷的古老飛龍', proto: '飛龍', race: '飛龍', e: 'wind', mech: ['quake', 'enrage'], minion: '思克巴',
      lore: '在龍之谷上空盤旋了幾百年的老飛龍。牠一落地，龍息就會掃過整片山谷。', trophy: '古老飛龍的鱗片', ti: 'items/飛龍的爪子' },
    { r: 'witon', n: '熔岩之心 阿西塔基奧', proto: '阿西塔基奧', race: '阿西塔基奧', e: 'fire', mech: ['quake', 'shieldP'], minion: '火蜥蜴',
      lore: '火龍窟熔岩裡長出來的阿西塔基奧之王。熔岩外殼擋得住刀劍，噴發時整個洞窟都在燃燒。', trophy: '熔岩之心', ti: 'items/不死鳥之心' },
    { r: 'oren', n: '歐瑞雪原的雪怪王', proto: '雪怪', race: '動物', e: 'water', mech: ['summon', 'quake'], minion: '雪怪',
      lore: '歐瑞雪原上最大的雪怪。牠一吼，雪崩就從山上滾下來，族群跟著衝下山。', trophy: '雪怪王的心臟', ti: 'items/雪怪之心' },
    { r: 'aden', n: '黃昏山脈的巨人王', proto: '古代巨人', race: '巨人', e: 'earth', mech: ['quake', 'enrage'], minion: null,
      lore: '古代巨人一族最後的王，守著黃昏山脈的山口。他每踏一步，山脈就跟著搖晃。', trophy: '巨人王的臂環', ti: 'items/戰士的印記(泰坦：岩石)' },
    { r: 'tower', n: '傲慢之塔的守門人', proto: '闇黑的騎士范德', race: '亞人', e: 'none', mech: ['shieldM', 'shieldP'], minion: null,
      lore: '傲慢之塔建成時就站在塔裡的守門人。他輪流張開兩種屏障，只讓懂得變換戰法的人通過。', trophy: '守門人的鑰匙', ti: 'items/古代鑰匙' },
    { r: 'rastabad', n: '叛亂的黑暗長老', proto: '長老．琪娜', race: '拉斯塔巴德', e: 'none', mech: ['shieldM', 'summon'], minion: '闇黑君王',
      lore: '想在長老會議之外另立君王的黑暗長老。他用黑魔法擋下咒文，命令冥法軍替他戰鬥。', trophy: '叛亂長老的印戒', ti: 'items/冥法軍王徽印' }
  ];
  var MECH_N = { summon: '召喚', enrage: '狂暴', quake: '震地', regen: '再生', shieldM: '魔法屏障', shieldP: '物理屏障' };
  var MECH_D = { summon: '每 45 秒，手下少於 2 名時叫 2 名', enrage: 'HP 30% 以下狂暴：攻擊速度 ×1.5、造成的傷害 ×1.3', quake: '每 30 秒全隊受到最大 HP 6% 的傷害',
    regen: '每 10 秒回復最大 HP 2%', shieldM: '每 40 秒張開 6 秒：魔法傷害無效（幻術士「粉碎能量」打破）', shieldP: '每 40 秒張開 6 秒：物理傷害無效（妖精「污濁之水」沖散）' };
  var regionLabel = {}; MAP_REGIONS.forEach(function (x) { regionLabel[x.key] = x.label; });
  var BY = {}, TTMI = {};
  try { ((W.AFK_TTMI_ITEMS && W.AFK_TTMI_ITEMS.items) || []).forEach(function (id) { TTMI[id] = 1; }); } catch (e) {}
  R.forEach(function (b) {
    b.id = 'afk_rb_' + b.r; b.label = regionLabel[b.r] || b.r; b.trophyId = 'afk_rb_tr_' + b.r;
    var pk = protoOf(b.proto), base = pk ? JSON.parse(JSON.stringify(DB.mobs[pk])) : {};
    ['n', 'afkTtmi', 'hard', 'img', 'boss', 'mag', 'mag2', 'mag3'].forEach(function (k) { delete base[k]; });
    L.addMob(b.id, Object.assign(base, { s: 'L', beh: '主動', lv: REF }, { n: b.n, boss: true, race: b.race, e: b.e, hp: 30000, ac: -65, mr: 90, exp: 5000, goldMin: 3000, goldMax: 7000,
      atkSpd: 1.6, dmg: [3, 40], db: 40, hit: 80, afkRb: b.r,
      mag: { skn: b.n.split(' ').pop() + '的重擊', cd: 70, chance: 0.4, dmg: [4, 60], db: 80, ele: b.e === 'none' ? 'none' : b.e, alwaysHit: true } }), b.proto);
    try { if (typeof MOB_DROPS !== 'undefined' && !MOB_DROPS[b.n] && MOB_DROPS[b.proto]) MOB_DROPS[b.n] = MOB_DROPS[b.proto].filter(function (x) { return !TTMI[x[0]] && !(DB.items[x[0]] && DB.items[x[0]].questItem); }).map(function (x) { return x.slice(); }); } catch (e) {}   // 只抄原作掉落（材料工坊等外掛道具有自己的掉落規則）
    L.addItem(b.trophyId, { n: b.trophy, type: 'misc', c: 'text-amber-200', img: IC(b.ti), p: 2000, afkRbTrophy: b.r,
      d: b.label + '的霸主「' + b.n + '」留下的證明。' + b.lore + '（特殊收藏：地區霸主）' });
    BY[b.r] = b;
  });

  // ── 寶箱 ──
  var BOX = 'afk_rb_box';
  L.addItem(BOX, { n: '地區霸主的寶箱', type: 'misc', eff: 'afk_rb_box', c: 'text-amber-300', img: IC('items/戰士的印記(亡命之徒)'), p: 0, afkRbBox: true,   /* eff：道具視窗才會出現「使用」按鈕（2026-10-30 修） */
    d: '打倒地區霸主得到的寶箱。打開隨機得到：魔法結晶體 20～40（55%）、金幣（霸主等級×1,000，10%）、祝福的 對盔甲施法的卷軸（20%）、祝福的 對武器施法的卷軸（10%）、龍之鑽石 ×3（5%）。' });
  var CRYSTAL = function () { try { return W.AFK_TTMI_ITEMS.resolve(7102); } catch (e) { return null; } };
  var rint = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  var openBox = function (it) {
    var p = P(); if (!p || !it) return;
    if ((Number(it.cnt) || 1) > 1) it.cnt = (Number(it.cnt) || 1) - 1; else p.inv.splice(p.inv.indexOf(it), 1);
    var r = Math.random(), got = '', lv = Number(it.rbLv) || Number(p.lv) || 30;
    if (r < 0.55 && CRYSTAL() && DB.items[CRYSTAL()]) { var n = rint(20, 40); gainItem(CRYSTAL(), n, true, true); got = DB.items[CRYSTAL()].n + ' ×' + n; }
    else if (r < 0.65) { var g = Math.min(120, lv) * 1000; p.gold = (Number(p.gold) || 0) + g; got = g.toLocaleString() + ' 金幣'; }
    else if (r < 0.85) { gainItem('scroll_armor_b', 1, true, true); got = DB.items.scroll_armor_b.n; }
    else if (r < 0.95) { gainItem('scroll_weapon_b', 1, true, true); got = DB.items.scroll_weapon_b.n; }
    else { var ok = false; try { ok = !!(W.pandoraAdjustSharedDiamonds(3) || {}).ok; } catch (e) {} if (ok) got = '龍之鑽石 ×3'; else { gainItem('scroll_weapon_b', 1, true, true); got = DB.items.scroll_weapon_b.n; } }
    sys('<span class="text-amber-300">打開地區霸主的寶箱：' + got + '</span>');
    try { renderTabs(); updateUI(); saveGame(); } catch (e) {}
  };
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (uid) {
      var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uid; });
      if (it && it.id === BOX && !it.lock) { openBox(it); try { var left = p.inv.find(function (x) { return x.uid === uid; }); if (left && typeof openModal === 'function') openModal(left, false); else if (typeof closeModal === 'function') closeModal(); } catch (e) {} return; }
      return oUse.apply(this, arguments);
    };
  }

  // ── 地圖、等級 ──
  var catOf = function (id) { if (typeof MAP_CATEGORIES === 'undefined') return null; for (var k in MAP_CATEGORIES) if ((MAP_CATEGORIES[k] || []).some(function (m) { return m.v === id; })) return k; return null; };
  var NO = { training: 1, dream_island: 1, barlog_room: 1, town_pride: 1 };
  var okMap = function (id) {
    if (W.__afkKurtHunt && W.__afkKurtHunt.okMap) return W.__afkKurtHunt.okMap(id);
    if (!id || id === 'rift_battle' || NO[id] || /^afk_|^dom_tower|^town_/.test(id)) return false;
    var c = catOf(id); if (c !== 'wild' && c !== 'dungeon' && c !== 'tower' && c !== 'pirate_island') return false;
    if (typeof PURE_BOSS_MAPS !== 'undefined' && PURE_BOSS_MAPS.indexOf(id) >= 0) return false;
    if (typeof KING_ROOMS !== 'undefined' && KING_ROOMS[id]) return false;
    if (typeof ANTHARAS_AREA_BOSS !== 'undefined' && ANTHARAS_AREA_BOSS[id]) return false;
    if ((W.__afkNoOfflineMaps || []).indexOf(id) >= 0) return false;
    try { if (typeof isSiegeArea === 'function' && isSiegeArea(id)) return false; } catch (e) {}
    return !!(DB.maps[id] && DB.maps[id].length);
  };
  var regionOf = function (id) { try { var al = typeof W.__afkRbRegionOf === 'function' ? W.__afkRbRegionOf(id, Object.keys(BY)) : null; if (al && BY[al]) return al; var k = typeof mapRegionOf === 'function' ? mapRegionOf(id) : null; return k && BY[k] ? k : null; } catch (e) { return null; } };   // 時光屋（afk-timeroom）：隨機挑一個地區的霸主
  var mapLv = function (id) { var ls = (DB.maps[id] || []).map(function (k) { return DB.mobs[k]; }).filter(function (m) { return m && !m.boss; }).map(function (m) { return Number(m.lv) || 1; }); return ls.length ? Math.round(ls.reduce(function (a, b) { return a + b; }, 0) / ls.length) : 1; };
  var levelFor = function (id) { return Math.max(18, Math.min(120, mapLv(id) + 5)); };
  var scale = function (base, Lv, hpMult) {
    var k = Lv / REF, m = JSON.parse(JSON.stringify(base));
    m.lv = Lv; m.hp = Math.max(1, Math.round(base.hp * Math.pow(k, 2.5) * (hpMult || 1)));
    if (Array.isArray(base.dmg)) m.dmg = [base.dmg[0], Math.max(2, Math.round(base.dmg[1] * k))];
    m.db = Math.max(0, Math.round((base.db || 0) * Math.pow(k, 1.3))); m.hit = Math.round((base.hit || 0) * k); m.ac = Math.round((base.ac || 0) * k); m.mr = Math.round((base.mr || 0) * k);
    ['mag', 'mag2'].forEach(function (f) { var s = m[f]; if (!s) return; if (Array.isArray(s.dmg)) { s.dmg = [s.dmg[0], Math.max(2, Math.round(s.dmg[1] * k))]; s.db = Math.round((s.db || 0) * Math.pow(k, 1.3)); } });
    m.exp = Math.round((base.exp || 0) * k * k * 3); m.goldMin = Math.round((base.goldMin || 0) * k * 3); m.goldMax = Math.round((base.goldMax || 0) * k * 3);
    return m;
  };
  var allyCount = function () { var p = P(); return p ? (p.allies || []).filter(Boolean).length : 0; };

  // ── 狀態（冷卻、紀錄存在角色上）──
  var act = null;
  var store = function () { var p = P(); if (!p) return { cd: {}, gap: 0, stats: {} }; if (!p.afkRb || typeof p.afkRb !== 'object') p.afkRb = { cd: {}, gap: 0, stats: {} }; p.afkRb.cd = p.afkRb.cd || {}; p.afkRb.stats = p.afkRb.stats || {}; return p.afkRb; };
  var stat = function (r) { var s = store().stats; return s[r] || (s[r] = { met: 0, kills: 0, first: 0 }); };
  var busy = function () {
    try { if (W.__afkWorldEvents && W.__afkWorldEvents.active && W.__afkWorldEvents.active()) return true; } catch (e) {}
    try { if (W.__afkKurtHunt && W.__afkKurtHunt.hunt && W.__afkKurtHunt.hunt()) return true; } catch (e) {}
    try { if (W.__afkGhostShip && W.__afkGhostShip.run && W.__afkGhostShip.run()) return true; } catch (e) {}
    try { if (typeof W.__afkOfflineNow === 'function' && W.__afkOfflineNow()) return true; } catch (e) {}
    return false;
  };
  var canTrigger = function (mapId) {
    var p = P(); if (!p || act || p.dead || (Number(p.lv) || 0) < LV_MIN || busy()) return null;
    if (p.classicMode) return null;   // 12-02 Ping：經典模式沒有地區霸主
    if (p.sherineWorld && !p.sherineMad && !p.classicMode) return null;   // 11-19（Ping）：一般席琳模式沒有地區霸主、世界事件（瘋狂席琳、夢域鏡、次元照舊）
    if (!okMap(mapId)) return null;
    var r = regionOf(mapId); if (!r) return null;
    var s = store(); if (Date.now() < (Number(s.gap) || 0) || Date.now() < (Number(s.cd[r]) || 0)) return null;
    return r;
  };
  var onField = function (role) { return (mapState.mobs || []).map(function (m, i) { return [m, i]; }).filter(function (x) { var m = x[0]; return m && act && m._afkRb === act.r && !m._dead && m.curHp > 0 && (role === 'boss' ? m._rbBoss : role === 'minion' ? m._rbMinion : true); }); };
  var badge = function () {
    try {
      var el = document.getElementById('afk-rb-badge');
      if (!act) { if (el) el.remove(); return; }
      var host = document.getElementById('afk-ev-badges');
      if (!host) { var sa = document.getElementById('status-alerts'); if (!sa || !sa.parentNode) return; host = document.createElement('span'); host.id = 'afk-ev-badges'; host.className = 'text-sm'; host.style.cssText = 'font-weight:bold;font-variant-numeric:tabular-nums;white-space:nowrap'; sa.parentNode.insertBefore(host, sa.nextSibling); }
      if (!el) { el = document.createElement('span'); el.id = 'afk-rb-badge'; el.style.cssText = 'font-weight:bold;margin-left:6px;color:#fcd34d'; host.appendChild(el); }
      var s = Math.max(0, Math.ceil(act.left / 10)), mm = Math.floor(s / 60), ss = s % 60;
      var tx = '👑 ' + BY[act.r].label + '霸主 ' + (mm < 10 ? '0' : '') + mm + ':' + (ss < 10 ? '0' : '') + ss; if (el.textContent !== tx) el.textContent = tx;
    } catch (e) {}
  };
  var start = function (r, idx) {
    var b = BY[r], cur = mapState.current, Lv = levelFor(cur), p = P();
    var m = scale(DB.mobs[b.id], Lv, 1 + 0.15 * allyCount());
    var mob = L.boss.place(idx, m, { mobId: b.id, _afkRb: r, _rbBoss: true, _rbL: Lv });
    if (!mob) return false;
    // 霸主群（玩家 2026-10-30 19:09，只在席琳夢域鏡）：5% 機率場上 5 隻都變成這名霸主（各自掉寶箱與證明；全倒才算打倒）
    var DBS = W.__afkDreamBoss, swarm = 0;
    try {
      if (DBS && DBS.on && DBS.on() && Math.random() < DBS.SWARM) {
        (mapState.mobs || []).forEach(function (o, j) {
          if (j === idx || (o && !o._dead && (o.boss || o._afkFinal))) return;
          if (L.boss.place(j, scale(DB.mobs[b.id], Lv, 1 + 0.15 * allyCount()), { mobId: b.id, _afkRb: r, _rbBoss: true, _rbL: Lv, _rbSwarmCopy: true })) swarm++;
        });
        if (swarm) mob._rbSwarm = swarm;
      }
    } catch (e) { console.warn('[AFK-region-boss] swarm', e); }
    act = { r: r, map: cur, left: DUR, L: Lv, summonAt: tk() + 150, quakeAt: tk() + 300, regenAt: tk() + 100, shieldAt: tk() + 200, shieldKind: 0, enraged: false, swarm: swarm };
    store().cd[r] = Date.now() + CD_MS; store().gap = Date.now() + GAP_MS; stat(r).met++;
    try { if (typeof vfxBossEntrance === 'function' && !S().ff) vfxBossEntrance(mob); } catch (e) {}
    try { if (!S().ff) renderMobs(); } catch (e) {}
    sys('<span class="font-bold" style="color:#fcd34d;text-shadow:0 0 8px #000">👑 ' + esc(b.label) + '的霸主「' + esc(b.n) + '」出現了！</span><span class="text-slate-300">（Lv' + Lv + '，' + (dreamUp() ? b.mech.map(function (k) { return MECH_N[k]; }).join('、') + '；' : '') + '5 分鐘內打倒，換地圖它就回巢穴）</span>');
    if (swarm) sys('<span class="font-bold" style="color:#fcd34d;text-shadow:0 0 8px #000">👑 霸主群！場上 ' + (swarm + 1) + ' 隻都是「' + esc(b.n) + '」！</span>');
    badge();
    return true;
  };
  var end = function (why) {
    if (!act) return;
    var b = BY[act.r];
    onField().forEach(function (x) { if (why !== 'kill' || !x[0]._rbBoss) mapState.mobs[x[1]] = null; });
    try { if (!S().ff) renderMobs(); } catch (e) {}
    if (why === 'leave') sys('<span style="color:#fcd34d">👑 ' + esc(b.n) + ' 回到了巢穴。</span>');
    else if (why === 'time') sys('<span style="color:#fcd34d">👑 ' + esc(b.n) + ' 不再理會你們，回到了巢穴。</span>');
    else if (why === 'kill') sys('<span class="font-bold" style="color:#fcd34d">👑 ' + esc(b.label) + '的霸主「' + esc(b.n) + '」倒下了！</span>');
    store().gap = Date.now() + GAP_MS;
    act = null; badge();
  };
  if (typeof W.spawnMob === 'function') {
    var oSpawn = W.spawnMob;
    W.spawnMob = function (idx) {
      var r = oSpawn.apply(this, arguments);
      try {
        var m = mapState.mobs && mapState.mobs[idx];
        if (m && !m.boss && !m._afkWe && !m._afkKurt && !m._afkRb && !act) { var rg = canTrigger(mapState.current); if (rg && Math.random() < (typeof W.__afkEventRateMult === 'function' ? (Number(W.__afkEventRateMult(mapState.current)) || 1) : 1) * RATE + (typeof W.__afkRbRateAdd === 'function' ? (Number(W.__afkRbRateAdd(rg)) || 0) : 0)) start(rg, idx); }   /* 村長系統：聲望懸殊加出現率（afk-village） */   // 先看條件再擲骰（不在可出現的地圖就不消耗亂數）
      } catch (e) { console.warn('[AFK-region-boss] spawn', e); }
      return r;
    };
  }

  // ── 招式 ──
  // 11-17（Ping）：地區霸主的招式只在夢域鏡以上（次元裂縫開著時夢域鏡也開著）
  var dreamUp = function () { try { return !!((W.__afkDreamHell && W.__afkDreamHell.on && W.__afkDreamHell.on()) || (W.__afkDimRiftOn && W.__afkDimRiftOn())); } catch (e) { return false; } };
  var has = function (k) { if (!dreamUp()) return false; return BY[act.r].mech.indexOf(k) >= 0; };
  var skills = function (m) {
    var t = tk(), b = BY[act.r];
    if (L.boss.halted(m)) { ['summonAt', 'quakeAt', 'regenAt', 'shieldAt'].forEach(function (k) { act[k]++; }); return; }
    if (has('enrage') && !act.enraged && m.curHp <= m.hp * 0.3) {
      act.enraged = true; m._rbEnraged = true; m.atkSpd = Math.max(0.3, (Number(m.atkSpd) || 1.6) / 1.5);
      clog('<span class="font-bold" style="color:#f87171">【狂暴】</span>' + esc(m.n) + ' 怒吼起來——攻擊速度 ×1.5、傷害 ×1.3！');
    }
    if (has('summon') && t >= act.summonAt) {
      act.summonAt = t + 450;
      var mid = b.minion && mobIdByName(b.minion);
      if (mid && onField('minion').length < 2) { var n = L.boss.summon(mid, 2, { _afkRb: act.r, _rbMinion: true }); if (n) clog('<span class="font-bold" style="color:#fcd34d">【召喚】</span>' + esc(m.n) + ' 叫來了 ' + n + ' 名' + esc(b.minion) + '。'); }
    }
    if (has('quake') && t >= act.quakeAt) {
      act.quakeAt = t + 300;
      L.boss.party().forEach(function (x) { if (!x || x.dead || x._downed) return; var mx = x === P() ? (x.mhp || 1) : (x.mhp || x.curHp || 1); L.boss.hurt(x, mx * 0.06, true, m); });
      clog('<span class="font-bold" style="color:#fb923c">【震地】</span>' + esc(m.n) + ' 重重踏地——全隊受到最大 HP 6% 的傷害。');
    }
    if (has('regen') && t >= act.regenAt) { act.regenAt = t + 100; if (m.curHp < m.hp) m.curHp = Math.min(m.hp, m.curHp + Math.ceil(m.hp * 0.02)); }
    if ((has('shieldM') || has('shieldP')) && t >= act.shieldAt) {
      act.shieldAt = t + 400;
      var kinds = ['shieldM', 'shieldP'].filter(has), k = kinds[act.shieldKind++ % kinds.length], magic = k === 'shieldM';
      m._reflectWall = { kind: magic ? 'magic' : 'phys', until: t + 60, block: true, afkRb: true };
      clog('<span class="font-bold" style="color:#a78bfa">【' + MECH_N[k] + '】</span>' + esc(m.n) + ' 張開了' + MECH_N[k] + '——6 秒內' + (magic ? '魔法' : '物理') + '傷害無效' + (magic ? '（幻術士的粉碎能量可以打破）' : '（妖精的污濁之水可以沖散）') + '。');
    }
  };
  var step = function () {
    if (!act) return;
    var p = P(); if (!p) return;
    if (mapState.current !== act.map) { end('leave'); return; }
    var bb = onField('boss')[0];
    if (!bb) { end('leave'); return; }
    act.left--;
    if (act.left <= 0) { end('time'); return; }
    skills(bb[0]);
    if (tk() % 10 === 0) badge();
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () { var t0 = tk(), r = oTick.apply(this, arguments); if (tk() !== t0) { try { step(); } catch (e) { console.warn('[AFK-region-boss] tick', e); } } return r; };
  }
  // 狂暴：造成的傷害 ×1.3
  (W.__afkTakenMods = W.__afkTakenMods || []).push(function (ent, mob) { return mob && mob._rbEnraged && mob._afkRb ? 1.3 : 1; });
  // 屏障的戰鬥訊息改成「霸主的屏障」（核心 block 訊息寫死成「恐怖的面貌」）
  if (typeof W.reflectWallOnDamage === 'function') {
    var oRW = W.reflectWallOnDamage;
    W.reflectWallOnDamage = function (mob) {
      var w = mob && mob._reflectWall; if (!w || !w.afkRb || typeof W.logCombat !== 'function') return oRW.apply(this, arguments);
      var oLog = W.logCombat;
      W.logCombat = function (h, c) { return oLog.call(this, String(h).replace('【恐怖的面貌】', '【霸主的屏障】'), c); };
      try { return oRW.apply(this, arguments); } finally { W.logCombat = oLog; }
    };
  }
  // 擊殺
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = mapState.mobs ? mapState.mobs[idx] : null, r = oKill.apply(this, arguments);
      try {
        if (m && m._dead && m._rbBoss && !m._rbPaid && act && m._afkRb === act.r) {
          m._rbPaid = true;
          var b = BY[act.r], st = stat(act.r), got = [];
          if (!m._twisted) {
          gainItem(BOX, 1, true, true); got.push(DB.items[BOX].n);
          try { var p = P(), bx = p && p.inv.filter(function (x) { return x && x.id === BOX; }).pop(); if (bx && !bx.rbLv) bx.rbLv = m._rbL; } catch (e) {}
          gainItem(b.trophyId, 1, true, true); got.push(b.trophy);
          }
          st.kills++; if (!st.first) st.first = Date.now();
          if (got.length) sys('<span class="text-amber-300">' + esc(m.n) + ' 留下了：' + got.join('、') + '</span>');
          if (!onField('boss').length) end('kill');   // 霸主群：全部倒下才算打倒
        }
      } catch (e) { console.warn('[AFK-region-boss] kill', e); }
      return r;
    };
  }

  // 11-19（Ping）：一般席琳模式碰到王的機率下降（隨機遇到頭目 ×0.5）；傳送控制戒指／瞬移找王（forceBoss）不受影響
  var PLAIN_SHERINE_BOSS = 0.5;
  (function () {
    var prev = W.__afkBossChanceAdj;
    W.__afkBossChanceAdj = function (c) {
      if (typeof prev === 'function') c = prev(c);
      var p = P();
      if (p && p.sherineWorld && !p.sherineMad && !p.classicMode) c = c * PLAIN_SHERINE_BOSS;
      return c;
    };
  })();
  W.__afkRegionBoss = { PLAIN_SHERINE_BOSS: PLAIN_SHERINE_BOSS, LIST: R, BY: BY, RATE: RATE, CD_MS: CD_MS, GAP_MS: GAP_MS, DUR: DUR, LV_MIN: LV_MIN, BOX: BOX, MECH_N: MECH_N, MECH_D: MECH_D,
    active: function () { return act; }, canTrigger: canTrigger, regionOf: regionOf, okMap: okMap, levelFor: levelFor, stats: stat, store: store, step: step, end: end, openBox: openBox,
    start: function (r) { var ms = mapState.mobs || [], i; for (i = 0; i < ms.length; i++) if (!ms[i] || ms[i]._dead) break; if (i >= ms.length) for (i = 0; i < ms.length; i++) if (ms[i] && !ms[i].boss) break; if (i >= ms.length) return false; return start(r || regionOf(mapState.current), i); } };
  try { console.log('[AFK-region-boss] 已載入：地區霸主 ' + R.length + ' 名'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-region-boss.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-hunter.js */
/* ============================================================================
 * afk-hunter.js — 魔物獵人模式：冒險者公會、冒險者等級、狩獵委託（玩家 2026-10-30 定案）
 *
 *   冒險者等級：F → E → D → C → B → A → S，每個角色各自計算（存在角色上），經典模式不開放。
 *     累積點數：F 0、E 100、D 300、C 600、B 1000、A 1500、S 2000。
 *     點數來源：完成委託（討伐 10、霸主／世界事件委託 25）；不在委託裡打倒地區霸主、世界事件頭目也各 +15。
 *     只做討伐委託、每天做滿 5 個：40 天到 S。
 *   等級加成（每升一級，E＝1…S＝6）：最大 HP +30、最大 MP +15、掉落機率 ×（1＋3%）——S 級合計 HP +180、MP +90、掉落 +18%。
 *   公會委託：每天（本機日期，午夜）刷新；一天最多接 5 個（2026-11-03 起：原本 8 個、每接一個要等 1 小時 → 改成不用等、一天 5 個）；身上最多同時 3 個。
 *     委託板永遠有 4 個可選：3 個討伐（依你的等級挑地圖與怪物）、1 個霸主或世界事件。
 *     完成就直接領獎（不用回公會）：點數、金幣（等級×300）、狩獵徽章（討伐 1、霸主／世界事件 3）。
 *   冒險者套裝（公會用狩獵徽章換）：帽子 E 級／10 枚、手套 D 級／20 枚、長靴 C 級／30 枚、斗篷 B 級／40 枚。
 *     2026-10-30 14:22 起：數值跟著穿的人的冒險等級成長（A 級封頂、追平闇龍獵人那一級；S 級不再成長，改換自選遺物）；套裝效果也跟著成長。
 *     強化：冒險者公會用冒險點數＋狩獵徽章，只加 AC、不會失敗、最高 +6（+1～+4 100 點＋40 枚、+5 200＋80、+6 300＋160）。
 *   S 級自選遺物（2026-10-30 13:18）：武器、防具、飾品各限一次，每件狩獵徽章 40 枚，從遺物圖鑑的 250 件設計遺物裡自己挑。
 *   委託跟著等級走：討伐挑「怪物平均等級在角色等級 −10～+2」的地圖；角色等級比上板時差 5 級以上就換；霸主 Lv15、世界事件 Lv30 起才會上板。
 *   S 級冒險者在終焉第二、三階層（每個隊員自己是 S 才有）：受到的傷害 −10%、造成的傷害 +10%、
 *     「席琳的凝視」造成的傷害下降減半、每 15 秒抵銷下一次「單次超過最大 HP 10%」的傷害（護盾圖示）。第二階層要 S 級才能挑戰。
 *   公會接待員：說話之島、奇岩、亞丁、歐瑞（2026-11-02 起 afk-fix1102 移到古魯丁、歐瑞、海賊島）。外掛開關 hunter（預設開）。
 * ========================================================================== */
(function () {
  'use strict';
  (function () {   // 世界事件狀態列：多個倒數改成上下排，不擠壓「冒險地圖」標題（玩家 2026-10-30 13:49）
    if (document.getElementById('afk-ev-badges-css')) return;
    var st = document.createElement('style'); st.id = 'afk-ev-badges-css';
    st.textContent = '#afk-ev-badges{display:inline-flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:1px;line-height:1.2;white-space:nowrap;font-size:13px;min-width:0}'
      + '#afk-ev-badges>span{margin-left:0!important}#afk-ev-badges:empty{display:none}'
      + '#map-view-panel>.panel-header>span:first-child{white-space:nowrap;min-width:0}';
    (document.head || document.documentElement).appendChild(st);
  })();
  var W = window, T = W.AFK_TOGGLES, L = W.__afkLore;
  if (T && T.register) T.register({ id: 'hunter', name: '魔物獵人模式（冒險者公會）', group: '遊戲內容',
    desc: '冒險者公會的狩獵委託與冒險者等級 F～S（每個角色各自計算，經典模式不開放）；S 級才能挑戰終焉第二階層' });
  if (T && !T.enabled('hunter')) return;
  if (!L || typeof DB === 'undefined' || !DB.towns) return;

  var RANKS = [['F', 0, '#94a3b8'], ['E', 100, '#a3e635'], ['D', 300, '#4ade80'], ['C', 600, '#38bdf8'], ['B', 1000, '#818cf8'], ['A', 1500, '#f472b6'], ['S', 2000, '#fbbf24']];
  var DAY_MAX = 5, CD_MS = 0, ACTIVE_MAX = 3, BOARD_N = 4;
  var LV_BELOW = 10, LV_ABOVE = 2, LV_DRIFT = 5;   // 討伐：地圖怪物平均等級在「角色等級 −10 ～ +2」；角色等級跟上板時差 5 級以上就換（玩家 2026-10-30 13:18）
  var PTS = { kill: 10, rb: 25, we: 25 }, BADGE = { kill: 1, rb: 3, we: 3 }, BONUS_PTS = 15;
  var PER_RANK = { mhp: 30, mmp: 15, drop: 0.03 };
  var S_BUFF = { dr: 0.10, atk: 0.10, gazeCut: 0.5, shieldPct: 0.10, shieldSec: 15 };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var esc = L.esc, sys = L.sys, clog = L.clog;
  var IC = function (p) { return 'assets/icons/' + p + '.png'; };
  var classic = function (p) { return !!(p && p.classicMode); };

  // ── 角色資料 ──
  var store = function (p) {
    p = p || P(); if (!p) return null;
    if (!p.afkHunter || typeof p.afkHunter !== 'object') p.afkHunter = { pts: 0, done: 0, badges: 0, day: '', today: 0, nextAt: 0, board: [], active: [], seq: 0, kinds: {} };
    var h = p.afkHunter; ['board', 'active'].forEach(function (k) { if (!Array.isArray(h[k])) h[k] = []; }); if (!h.kinds) h.kinds = {};
    return h;
  };
  var rankIdx = function (p) { if (!p || classic(p)) return 0; var h = p.afkHunter, pts = (h && Number(h.pts)) || 0, r = 0; if (W.__afkTpNum) pts = W.__afkTpNum(p, 'hunter', pts); for (var i = 0; i < RANKS.length; i++) if (pts >= RANKS[i][1]) r = i; return r; };
  var rankOf = function (p) { return RANKS[rankIdx(p)]; };
  var isS = function (p) { return !!p && !classic(p) && rankIdx(p) >= RANKS.length - 1; };
  var today = function () { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

  // ── 等級加成 ──
  if (W.__afkMaxAdd && W.__afkMaxAdd.add) W.__afkMaxAdd.add(function (p) {
    if (!p || classic(p) || !p.afkHunter) return; var r = rankIdx(p); if (!r) return;
    p.mhp = (Number(p.mhp) || 0) + PER_RANK.mhp * r; p.mmp = (Number(p.mmp) || 0) + PER_RANK.mmp * r;
  });
  if (typeof W.partyDropRate === 'function') {
    var oDrop = W.partyDropRate;
    W.partyDropRate = function (rate) { var p = P(), r = (p && !classic(p)) ? rankIdx(p) : 0; return oDrop.call(this, r ? (Number(rate) || 0) * (1 + PER_RANK.drop * r) : rate); };
  }

  // ── 冒險者套裝（玩家 2026-10-30 14:22：跟著冒險等級成長，A 級追平闇龍獵人那一級；用冒險點數＋狩獵徽章強化到 +6）──
  //   數值看「穿的人自己的冒險等級」（玩家看自己、傭兵看那個角色自己的），S 級＝A 級；穿的人等級比這件的門檻低時，照這件的門檻等級算。
  var SET = [
    { id: 'afk_hunter_helm', n: '冒險者的帽子', slot: 'helm', img: 'armors/皮帽子', rank: 1, cost: 10 },
    { id: 'afk_hunter_gloves', n: '冒險者的手套', slot: 'gloves', img: 'armors/手套', rank: 2, cost: 20 },
    { id: 'afk_hunter_boots', n: '冒險者的長靴', slot: 'boots', img: 'armors/放牧者的皮靴', rank: 3, cost: 30 },
    { id: 'afk_hunter_cloak', n: '冒險者的斗篷', slot: 'cloak', img: 'armors/狼皮斗篷', rank: 4, cost: 40 }
  ];
  var GROW = {   // 冒險等級 1＝E … 5＝A（A 封頂；S 用 A 的數值）
    afk_hunter_helm: { 1: { ac: 2, mr: 2, mhp: 20, hpR: 1 }, 2: { ac: 3, mr: 4, mhp: 40, hpR: 2 }, 3: { ac: 4, mr: 6, mhp: 60, hpR: 3 }, 4: { ac: 5, mr: 8, mhp: 80, hpR: 4 }, 5: { ac: 6, mr: 10, mhp: 100, hpR: 5 } },
    afk_hunter_gloves: { 2: { ac: 2, extraHit: 1 }, 3: { ac: 3, extraHit: 2, extraDmg: 1 }, 4: { ac: 4, extraHit: 3, extraDmg: 1 }, 5: { ac: 5, extraHit: 4, extraDmg: 2 } },
    afk_hunter_boots: { 3: { ac: 3, er: 2, mr: 4, mhp: 40 }, 4: { ac: 4, er: 3, mr: 6, mhp: 60 }, 5: { ac: 5, er: 4, mr: 8, mhp: 80 } },
    afk_hunter_cloak: { 4: { ac: 4, mr: 12, extraDmg: 1, mdmg: 1 }, 5: { ac: 5, mr: 15, extraDmg: 2, mdmg: 2 } }
  };
  var SET_GROW = { 1: [{ mhp: 30 }, null], 2: [{ mhp: 50, mr: 3 }, null], 3: [{ mhp: 70, mr: 5 }, null], 4: [{ mhp: 90, mr: 5 }, { dr: 1, extraHit: 2 }], 5: [{ mhp: 110, mr: 7 }, { dr: 2, extraHit: 3 }] };
  var GROW_KEYS = ['ac', 'mr', 'mhp', 'hpR', 'extraHit', 'extraDmg', 'er', 'mdmg', 'dr'];
  var STAT_N = { ac: 'AC', mr: '魔防', mhp: '最大 HP', hpR: 'HP 回復', extraHit: '額外命中', extraDmg: '額外傷害', er: '迴避', mdmg: '魔法傷害', dr: '傷害減免' };
  var statTxt = function (o) { return Object.keys(o || {}).map(function (k) { return (STAT_N[k] || k) + (k === 'ac' ? ' ' : ' +') + o[k]; }).join('、'); };
  var growRank = function (r) { return Math.max(1, Math.min(5, r || 1)); };
  var pieceStats = function (id, r) { var g = GROW[id], x = SET.filter(function (q) { return q.id === id; })[0]; if (!g || !x) return {}; return g[Math.max(x.rank, growRank(r))] || {}; };
  var setTiers = [[2, {}], [4, {}]], SET_OBJ = { ids: SET.map(function (x) { return x.id; }), tiers: setTiers };
  var setTxt = function (r) { var t = SET_GROW[growRank(r)]; return '冒險者套裝（依你的冒險等級）：2 件 ' + statTxt(t[0]) + (t[1] ? '；4 件 再加 ' + statTxt(t[1]) : '；4 件效果 B 級起') + '。'; };
  var SET_TXT = '冒險者套裝：數值跟著冒險等級成長，到 A 級封頂（追平闇龍獵人那一級；S 級起改換自選遺物）；2 件 最大 HP、魔防，4 件（B 級起）再加 傷害減免、命中。';
  var curGrow = -1;
  var applyGrow = function (r) {   // 把物品定義與套裝效果切到等級 r 的數值
    r = growRank(r); if (r === curGrow) return; curGrow = r;
    SET.forEach(function (x) {
      var d = DB.items[x.id]; if (!d) return;
      GROW_KEYS.forEach(function (k) { delete d[k]; });
      var st = pieceStats(x.id, r); Object.keys(st).forEach(function (k) { d[k] = st[k]; });
      d.d = '冒險者公會發給 ' + RANKS[x.rank][0] + ' 級以上冒險者的裝備，用狩獵徽章 ' + x.cost + ' 枚交換。目前（' + RANKS[Math.max(x.rank, r)][0] + ' 級）：' + statTxt(st)
        + '。A 級：' + statTxt(GROW[x.id][5]) + '。可在冒險者公會用冒險點數＋狩獵徽章強化到 +6（只加 AC，不會失敗）。' + setTxt(r);
    });
    var t = SET_GROW[r];
    [0, 1].forEach(function (i) { var o = setTiers[i][1]; Object.keys(o).forEach(function (k) { delete o[k]; }); Object.assign(o, t[i] || {}); });
  };
  SET.forEach(function (x) {
    L.addItem(x.id, { n: x.n, type: 'arm', slot: x.slot, req: 'all', safe: 6, noEnhance: true, p: 5000, c: 'text-lime-300', img: IC(x.img), afkHunterSet: true, d: '' });
  });
  L.defineSet(SET_OBJ);

  // ── 委託 ──
  var okMap = function (id) { try { if (W.__afkKurtHunt && W.__afkKurtHunt.okMap) return W.__afkKurtHunt.okMap(id); } catch (e) {} return !!(DB.maps[id] && DB.maps[id].length) && !/^town_|^afk_/.test(id); };
  var mapName = function (v) {
    try { for (var i = 0; i < MAP_REGIONS.length; i++) { var m = MAP_REGIONS[i].maps.find(function (x) { return x.v === v; }); if (m) return m.t; } } catch (e) {}
    try { var e = mapEntryOf(v); if (e) return e.t || e.n || v; } catch (e2) {}
    return v;
  };
  var mapPool = null;
  var maps = function () {
    if (mapPool) return mapPool;
    var seen = {}; mapPool = [];
    try { MAP_REGIONS.forEach(function (r) { r.maps.forEach(function (m) { if (seen[m.v]) return; seen[m.v] = 1; if (!okMap(m.v)) return;
      var mobs = (DB.maps[m.v] || []).map(function (k) { return DB.mobs[k]; }).filter(function (x) { return x && !x.boss && !x.noAttack; });
      if (!mobs.length) return;
      var avg = Math.round(mobs.reduce(function (a, x) { return a + (Number(x.lv) || 1); }, 0) / mobs.length);
      mapPool.push({ v: m.v, avg: avg, mobs: mobs.map(function (x) { return x.n; }).filter(function (n, i, a) { return a.indexOf(n) === i; }) }); }); }); } catch (e) {}
    return mapPool;
  };
  var rint = function (a, b) { return a + Math.floor(Math.random() * (b - a + 1)); };
  var newKill = function (p, h) {
    var lv = Number(p.lv) || 1, all = maps(), lo = lv - LV_BELOW, hi = lv + LV_ABOVE;
    var c = all.filter(function (m) { return m.avg >= lo && m.avg <= hi; });
    if (!c.length) c = all.filter(function (m) { return m.avg <= hi; }).sort(function (a, b) { return b.avg - a.avg; }).slice(0, 4);   // 等級高過所有一般狩獵地圖（Lv90 以上）：挑最高的 4 張（龍之谷地監 7 樓、魔族實驗室 2 樓、高崙研究所、風龍棲息地）
    if (!c.length) c = all.slice(0, 6);
    var m = c[Math.floor(Math.random() * c.length)]; if (!m) return null;
    var mob = m.mobs[Math.floor(Math.random() * m.mobs.length)];
    var need = Math.max(6, Math.min(30, Math.round(rint(50, 70) / m.mobs.length)));
    return { id: ++h.seq, kind: 'kill', mob: mob, map: m.v, mapN: mapName(m.v), avg: m.avg, lv: lv, need: need, got: 0 };
  };
  var newSpecial = function (p, h) {
    var lv = Number(p.lv) || 1, RB = W.__afkRegionBoss, WE = W.__afkWorldEvents || W.__afkKurtHunt;
    var rbOk = !!RB && lv >= (RB.LV_MIN || 15), weOk = !!WE && lv >= (WE.LV_MIN || 30);   // 等級還碰不到的委託不上板（霸主 Lv15、世界事件 Lv30 起）
    var k = rbOk && weOk ? (Math.random() < 0.5 ? 'rb' : 'we') : rbOk ? 'rb' : weOk ? 'we' : null;
    if (!k) return newKill(p, h);
    return { id: ++h.seq, kind: k, need: 1, got: 0, lv: lv };
  };
  // 委託板上的委託跟著等級走：等級差超過 LV_DRIFT（或等級還碰不到）就換掉（已接的不動）
  var stale = function (p, c) {
    var lv = Number(p.lv) || 1;
    if (c.kind === 'kill') {
      if (c.lv == null) { var m = maps().filter(function (x) { return x.v === c.map; })[0]; return !m || m.avg < lv - LV_BELOW || m.avg > lv + LV_ABOVE + 2; }
      return Math.abs(lv - c.lv) > LV_DRIFT;
    }
    if (c.kind === 'we') { var WE = W.__afkWorldEvents || W.__afkKurtHunt; return lv < ((WE && WE.LV_MIN) || 30); }
    if (c.kind === 'rb') { var RB = W.__afkRegionBoss; return lv < ((RB && RB.LV_MIN) || 15); }
    return false;
  };
  var fillBoard = function (p, h) {
    var kills = h.board.filter(function (x) { return x.kind === 'kill'; }).length, sp = h.board.length - kills;
    while (kills < BOARD_N - 1) { var c = newKill(p, h); if (!c) break; h.board.push(c); kills++; }
    if (sp < 1) { var s2 = newSpecial(p, h); if (s2) h.board.push(s2); }
  };
  var roll = function (p) {
    p = p || P(); var h = store(p); if (!h) return h;
    var d = today();
    if (h.day !== d) { h.day = d; h.today = 0; h.board = []; }
    else h.board = h.board.filter(function (c) { return !stale(p, c); });
    fillBoard(p, h);
    return h;
  };
  var title = function (c) {
    if (c.kind === 'kill') return '討伐：' + c.mob + ' ×' + c.need + '（' + c.mapN + (c.avg ? '・怪物平均 Lv' + c.avg : '') + '）';
    if (c.kind === 'rb') return '霸主討伐：打倒任一地區的霸主';
    return '世界事件：打倒世界事件的頭目（克特、魔女賽尼斯、冰之女王…，或幽靈船長）';
  };
  var canAccept = function (p) {
    var h = roll(p); if (!h) return '請先進入遊戲';
    if (classic(p)) return '冒險者公會不受理經典模式的冒險者';
    if (h.today >= DAY_MAX) return '今天的 ' + DAY_MAX + ' 個委託都接完了，明天再來';
    if (h.active.length >= ACTIVE_MAX) return '身上最多同時 ' + ACTIVE_MAX + ' 個委託';
    if (CD_MS > 0) { var left = (Number(h.nextAt) || 0) - Date.now(); if (left > 0) return '下一個委託要再等 ' + Math.ceil(left / 60000) + ' 分鐘'; }
    return '';
  };
  var accept = function (id) {
    var p = P(); if (!p) return { ok: false, msg: '請先進入遊戲' };
    var why = canAccept(p); if (why) return { ok: false, msg: why };
    var h = store(p), i = h.board.findIndex(function (x) { return x.id === id; }); if (i < 0) return { ok: false, msg: '這個委託已經不在委託板上了' };
    var c = h.board.splice(i, 1)[0]; c.at = Date.now(); h.active.push(c);
    h.today++; h.nextAt = Date.now() + CD_MS;
    fillBoard(p, h);
    sys('<span class="text-lime-300">接下委託：' + esc(title(c)) + '。</span>');
    try { saveGame(); } catch (e) {}
    return { ok: true };
  };
  var abandon = function (id) {
    var p = P(), h = store(p); if (!h) return;
    var i = h.active.findIndex(function (x) { return x.id === id; }); if (i < 0) return;
    var c = h.active.splice(i, 1)[0];
    sys('<span class="text-slate-300">放棄委託：' + esc(title(c)) + '（今天的次數不會退回）。</span>');
    try { saveGame(); } catch (e) {}
  };
  var addPts = function (p, n, why) {
    var h = store(p); if (!h || classic(p)) return;
    var r0 = rankIdx(p); h.pts = (Number(h.pts) || 0) + n; var r1 = rankIdx(p);
    if (r1 > r0) {
      sys('<span class="font-bold" style="color:' + RANKS[r1][2] + ';text-shadow:0 0 8px #000">🏅 冒險者等級提升為 ' + RANKS[r1][0] + ' 級！</span>'
        + (r1 === RANKS.length - 1 ? '<span class="text-amber-200">（S 級冒險者：可以挑戰終焉第二階層，並在第二、三階層與二轉單人試煉得到 S 級加成）</span>' : ''));
      try { recomputeStats(); } catch (e) {}
    }
  };
  var complete = function (p, c) {
    var h = store(p), i = h.active.indexOf(c); if (i >= 0) h.active.splice(i, 1);
    var gold = Math.max(1000, (Number(p.lv) || 1) * 300);
    h.done = (h.done || 0) + 1; h.kinds[c.kind] = (h.kinds[c.kind] || 0) + 1; h.badges = (h.badges || 0) + BADGE[c.kind];
    p.gold = (Number(p.gold) || 0) + gold;
    sys('<span class="font-bold text-lime-300">✔ 委託完成：' + esc(title(c)) + '</span><span class="text-amber-200">（冒險點數 +' + PTS[c.kind] + '、金幣 +' + gold.toLocaleString() + '、狩獵徽章 +' + BADGE[c.kind] + '）</span>');
    addPts(p, PTS[c.kind]);
    try { updateUI(); saveGame(); } catch (e) {}
  };
  var isWeBoss = function (m) { return !!(m && (m._weBoss || (m._afkKurt && m.boss) || m.mobId === 'afk_gs_captain' || m.n === '幽靈船長')); };
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = mapState.mobs ? mapState.mobs[idx] : null, r = oKill.apply(this, arguments);
      try {
        var p = P();
        if (p && !classic(p) && m && m._dead && !m._afkHunted) {
          m._afkHunted = true;
          var h = store(p), rb = !!m._rbBoss, we = isWeBoss(m), usedBonus = false;
          h.active.slice().forEach(function (c) {
            if (c.kind === 'kill' && m.n === c.mob) { c.got++; if (c.got >= c.need) complete(p, c); }
            else if ((c.kind === 'rb' && rb) || (c.kind === 'we' && we)) { c.got = 1; usedBonus = true; complete(p, c); }
          });
          if ((rb || we) && !usedBonus) { addPts(p, BONUS_PTS); sys('<span class="text-lime-300">冒險點數 +' + BONUS_PTS + '（打倒' + (rb ? '地區霸主' : '世界事件的頭目') + '）。</span>'); }
        }
      } catch (e) { console.warn('[AFK-hunter] kill', e); }
      return r;
    };
  }

  // ── S 級冒險者：終焉第二、三階層 ──
  var allyS = {};
  var sOf = function (ent) {
    var p = P(); if (!ent || !p) return false;
    if (ent === p) return isS(p);
    if (ent.afkHunter) return isS(ent);
    var slot = ent._slot; if (slot == null) return false;
    var c = allyS[slot], now = Date.now();
    if (!c || now - c.at > 30000) {
      var v = false; try { var sp = typeof _roleReadSavePlayer === 'function' ? _roleReadSavePlayer(slot) : null; v = !!(sp && isS(sp)); } catch (e) {}
      c = allyS[slot] = { v: v, at: now };
    }
    return c.v;
  };
  var tierOn = function () { var FB = W.__afkFinalBoss; try { if (!FB || !FB.on()) return false; var md = FB.mode(); return md === 'tier2' || md === 'tier3'; } catch (e) { return false; } };
  var tk = function () { return Number(S().ticks) || 0; };
  var whoN = function (t) { return t === P() ? '你' : '協力·' + esc(t._allyName || '傭兵'); };
  var shield = function (t, dmg, label) {
    var mx = t === P() ? (Number(t.mhp) || 1) : (Number(t.mhp) || Number(t.curHp) || 1);
    if (!(dmg >= mx * S_BUFF.shieldPct)) return dmg;
    if ((t._afkSShieldAt || 0) > tk()) return dmg;
    t._afkSShieldAt = tk() + S_BUFF.shieldSec * 10;
    clog('<span class="font-bold" style="color:#fbbf24">【S 級冒險者】</span>' + whoN(t) + '的護盾擋下了' + (label ? '「' + esc(label) + '」' : '這一擊') + '（' + Math.floor(dmg).toLocaleString() + ' 點）。', 'player');
    shieldBadge();
    return 0;
  };
  // 11-22 Ping：二轉「單人試煉」也吃 S 級的造成傷害 +10%（其他三項在單人試煉沒意義：席琳方傷害本來就 −100%）
  var soloOn = function () { var FB = W.__afkFinalBoss; try { return !!(FB && FB.on() && (FB.mode() === 'solo' || FB.mode() === 'practice')); } catch (e) { return false; } };   // 11-24：單人練習照實戰，S 級 +10% 也算
  W.__afkFbOutMod = function (actor, target, r) { return ((tierOn() || soloOn()) && sOf(actor)) ? r * (1 + S_BUFF.atk) : r; };
  W.__afkFbGazeMod = function (actor, pct) { return (tierOn() && sOf(actor)) ? pct * S_BUFF.gazeCut : pct; };
  W.__afkFbHurtMod = function (t, dmg, why) { if (!tierOn() || !sOf(t)) return dmg; return shield(t, dmg * (1 - S_BUFF.dr), why); };
  var hookIncoming = function () {
    var R = W.AFK_RELIC_RUNTIME; if (!R || typeof R.incoming !== 'function' || R.__afkHunter) return;   // 旗標放在物件上：別的外掛之後再包一層也不會重複套用（2026-10-30）
    var o = R.incoming;
    R.incoming = function (actor, amount, attacker, opts) {
      var r = o.apply(this, arguments);
      try {
        if (r > 0 && attacker && (attacker._afkFinal || attacker._afkApostle) && tierOn() && sOf(actor)) {
          r = Math.max(1, Math.floor(r * (1 - S_BUFF.dr)));
          r = shield(actor, r, opts && opts.skill && opts.skill.skn);
        }
      } catch (e) {}
      return r;
    };
    R.__afkHunter = true;
  };
  hookIncoming(); W.addEventListener('load', hookIncoming);
  // 護盾圖示（狀態列）：亮＝可用、灰＝冷卻中
  var shieldBadge = function () {
    try {
      var el = document.getElementById('afk-sshield-badge'), p = P();
      if (!tierOn() || !isS(p)) { if (el) el.remove(); return; }
      var host = document.getElementById('afk-ev-badges');
      if (!host) { var sa = document.getElementById('status-alerts'); if (!sa || !sa.parentNode) return; host = document.createElement('span'); host.id = 'afk-ev-badges'; host.className = 'text-sm'; host.style.cssText = 'font-weight:bold;font-variant-numeric:tabular-nums;white-space:nowrap'; sa.parentNode.insertBefore(host, sa.nextSibling); }
      if (!el) { el = document.createElement('span'); el.id = 'afk-sshield-badge'; el.style.cssText = 'font-weight:bold;margin-left:6px'; host.appendChild(el); }
      var left = Math.max(0, Math.ceil(((p._afkSShieldAt || 0) - tk()) / 10));
      var tx = left ? '🛡 S 護盾 ' + left + 's' : '🛡 S 護盾'; if (el.textContent !== tx) el.textContent = tx;
      el.style.color = left ? '#64748b' : '#fbbf24'; el.style.opacity = left ? '0.7' : '1';
      el.title = 'S 級冒險者：每 15 秒抵銷下一次單次超過最大 HP 10% 的傷害';
    } catch (e) {}
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () { var r = oTick.apply(this, arguments); try { if (tk() % 10 === 0) shieldBadge(); } catch (e) {} return r; };
  }

  // ── 公會 NPC ──
  var NPC_ID = 'npc_afk_guild', NPC_N = '冒險者公會 接待員 米雅';
  var NPC_D = '冒險者公會的接待員。替各地的委託人張貼狩獵委託，也替冒險者評定等級（F～S）。';
  [['town_talking', [84, 40]], ['town_giran', [84, 40]], ['town_aden', [84, 40]], ['town_oren', [84, 40]]].forEach(function (x) {
    L.addNpc(x[0], { id: NPC_ID, n: NPC_N, title: '冒險者公會', type: 'quest', classicHide: true, d: NPC_D }, '949', x[1]);
  });
  var bar = function (a, b, color) { var pc = b > 0 ? Math.max(0, Math.min(100, Math.round(a / b * 100))) : 100; return '<div style="height:8px;border-radius:4px;background:#1e293b;overflow:hidden"><div style="width:' + pc + '%;height:100%;background:' + color + '"></div></div>'; };
  var render = function (div) {
    var p = P(); if (!p || !div) return;
    if (classic(p)) { div.innerHTML = '<div class="text-sm text-slate-300">「抱歉，冒險者公會不受理經典模式的冒險者。」</div>'; return; }
    var h = roll(p), ri = rankIdx(p), rk = RANKS[ri], nx = RANKS[ri + 1], why = canAccept(p);
    var hh = '<div class="text-sm space-y-3" id="afk-guild">'
      + '<div class="text-slate-300">「歡迎來到冒險者公會。委託每天換新，一天最多接 ' + DAY_MAX + ' 個。」</div>'
      + '<div class="p-3 rounded border border-slate-600 bg-slate-900/60"><div class="flex items-center justify-between"><b style="font-size:20px;color:' + rk[2] + '">冒險者等級 ' + rk[0] + '</b><span class="text-slate-300">點數 ' + (h.pts || 0).toLocaleString() + (nx ? '／' + nx[1].toLocaleString() + '（下一級 ' + nx[0] + '）' : '（最高）') + '</span></div>'
      + bar((h.pts || 0) - rk[1], nx ? nx[1] - rk[1] : 1, rk[2])
      + '<div class="text-xs text-slate-400 mt-1">完成委託 ' + (h.done || 0) + ' 個・狩獵徽章 ' + (h.badges || 0) + ' 枚'
      + (ri ? '・等級加成：最大 HP +' + PER_RANK.mhp * ri + '、最大 MP +' + PER_RANK.mmp * ri + '、掉落機率 +' + Math.round(PER_RANK.drop * ri * 100) + '%' : '') + '</div>'
      + (ri === RANKS.length - 1 ? '<div class="text-xs mt-1" style="color:#fde68a">S 級冒險者：可以挑戰終焉第二階層；在第二、三階層受到的傷害 −10%、造成的傷害 +10%、凝視的傷害下降減半，每 15 秒抵銷一次大傷害；二轉單人試煉造成的傷害也 +10%。</div>' : '') + '</div>';
    hh += '<div class="font-bold text-lime-300">進行中的委託（' + h.active.length + '／' + ACTIVE_MAX + '）</div>';
    hh += h.active.length ? h.active.map(function (c) {
      return '<div class="p-2 rounded border border-lime-800 bg-slate-900/40"><div class="flex justify-between gap-2"><span>' + esc(title(c)) + '</span><span class="text-lime-300">' + c.got + '／' + c.need + '</span></div>' + bar(c.got, c.need, '#84cc16')
        + '<div class="text-right mt-1"><button type="button" class="btn px-2 py-0.5 text-xs" data-hq="drop:' + c.id + '">放棄</button></div></div>';
    }).join('') : '<div class="text-slate-400 text-xs">（沒有）</div>';
    hh += '<div class="font-bold text-amber-300">委託板 <span id="afk-guild-left" class="text-sm" style="color:' + (h.today >= DAY_MAX ? '#f87171' : '#bef264') + '">今日剩餘 ' + Math.max(0, DAY_MAX - h.today) + '/' + DAY_MAX + '</span></div>' + (why ? '<div class="text-xs text-amber-200">' + esc(why) + '</div>' : '');
    hh += h.board.map(function (c) {
      return '<div class="p-2 rounded border border-slate-600 bg-slate-900/40 flex items-center justify-between gap-2"><span>' + esc(title(c)) + '<br><small class="text-slate-400">冒險點數 ' + PTS[c.kind] + '・狩獵徽章 ' + BADGE[c.kind] + '・金幣 ' + Math.max(1000, (Number(p.lv) || 1) * 300).toLocaleString() + '</small></span>'
        + '<button type="button" class="btn px-3 py-1 text-sm font-bold" style="white-space:nowrap;flex-shrink:0"' + (why ? ' disabled' : '') + ' data-hq="take:' + c.id + '">接取</button></div>';
    }).join('');
    hh += '<div class="font-bold text-sky-300">冒險者套裝（狩獵徽章 ' + (h.badges || 0) + ' 枚・可用冒險點數 ' + availPts(p).toLocaleString() + '）</div><div class="text-xs text-slate-400">' + esc(setTxt(ri)) + ' 到 A 級封頂（追平闇龍獵人那一級），S 級起改換自選遺物。強化：只加 AC、不會失敗、最高 +' + ENH_MAX + '（用掉的冒險點數不會讓冒險等級下降）。</div>';
    hh += SET.map(function (x) {
      var lock = ri < x.rank ? RANKS[x.rank][0] + ' 級以上' : (h.badges || 0) < x.cost ? '徽章不足' : '';
      var own = owned(p, x.id);
      return '<div class="p-2 rounded border border-slate-700"><div class="flex items-center justify-between gap-2"><span><img src="' + IC(x.img) + '" style="width:28px;height:28px;display:inline-block;vertical-align:middle;margin-right:6px">' + esc(x.n) + ' <small class="text-slate-400">' + esc(statTxt(pieceStats(x.id, ri))) + '・' + RANKS[x.rank][0] + ' 級・' + x.cost + ' 枚</small></span>'
        + '<button type="button" class="btn px-3 py-1 text-sm" style="white-space:nowrap;flex-shrink:0"' + (lock ? ' disabled title="' + lock + '"' : '') + ' data-hq="buy:' + x.id + '">' + (lock || '交換') + '</button></div>'
        + own.map(function (o) {
          var en = Number(o.it.en) || 0, c = ENH[en + 1], why3 = enhWhy(p, o.it);
          return '<div class="flex items-center justify-between gap-2 mt-1 text-xs"><span class="text-slate-300">' + (o.slot ? '裝備中' : '背包') + '：+' + en + '</span>'
            + (en >= ENH_MAX ? '<span class="text-amber-300">已強化到 +' + ENH_MAX + '</span>'
              : '<button type="button" class="btn px-2 py-0.5 text-xs" style="white-space:nowrap"' + (why3 ? ' disabled title="' + esc(why3) + '"' : '') + ' data-hq="enh:' + esc(o.key) + '">強化到 +' + (en + 1) + '（點數 ' + c[0] + '・徽章 ' + c[1] + '）</button>') + '</div>';
        }).join('') + '</div>';
    }).join('');
    hh += '<div class="font-bold" style="color:#c4b5fd">S 級：自選遺物（武器、防具、飾品各一次，每件狩獵徽章 ' + RELIC_COST + ' 枚）</div>';
    hh += '<div class="grid grid-cols-3 gap-2">' + RELIC_CATS.map(function (c) {
      var why2 = relicWhy(p, c[0]), got = h.relics && h.relics[c[0]];
      return '<button type="button" class="btn px-2 py-2 text-sm" style="line-height:1.3"' + (why2 && !got ? ' title="' + esc(why2) + '"' : '') + (why2 ? ' disabled' : '') + ' data-hq="relic:' + c[0] + '"><b>' + c[1] + '</b><br><small class="text-xs">' + esc(got ? (DB.items[got] ? DB.items[got].n : '已兌換') : why2 || '選擇遺物') + '</small></button>';
    }).join('') + '</div>';
    hh += '<details class="text-xs text-slate-300"><summary class="cursor-pointer">等級表</summary>' + RANKS.map(function (r, i) { return '<div><b style="color:' + r[2] + '">' + r[0] + '</b>：' + r[1].toLocaleString() + ' 點' + (i ? '（HP +' + PER_RANK.mhp * i + '、MP +' + PER_RANK.mmp * i + '、掉落 +' + Math.round(PER_RANK.drop * i * 100) + '%）' : '') + '</div>'; }).join('')
      + '<div class="mt-1">點數：討伐委託 ' + PTS.kill + '、霸主／世界事件委託 ' + PTS.rb + '；不在委託裡打倒地區霸主或世界事件的頭目也 +' + BONUS_PTS + '。</div></details>';
    div.innerHTML = hh + '</div>';
    div.onclick = function (e) {
      var b = e.target.closest('[data-hq]'); if (!b || b.disabled) return;
      var v = b.getAttribute('data-hq').split(':'), r;
      if (v[0] === 'take') { r = accept(Number(v[1])); if (!r.ok) sys('<span class="text-amber-300">' + esc(r.msg) + '</span>'); }
      else if (v[0] === 'drop') abandon(Number(v[1]));
      else if (v[0] === 'buy') { r = buy(v[1]); if (!r.ok) sys('<span class="text-amber-300">' + esc(r.msg) + '</span>'); }
      else if (v[0] === 'relic') { openPicker(v[1], function () { render(div); }); return; }
      else if (v[0] === 'enh') { r = enhance(v.slice(1).join(':')); if (!r.ok) sys('<span class="text-amber-300">' + esc(r.msg) + '</span>'); }
      render(div);
    };
  };
  var buy = function (id) {
    var p = P(), h = store(p), x = SET.filter(function (s) { return s.id === id; })[0];
    if (!p || !x) return { ok: false, msg: '沒有這件裝備' };
    if (classic(p)) return { ok: false, msg: '經典模式不開放' };
    if (rankIdx(p) < x.rank) return { ok: false, msg: '要 ' + RANKS[x.rank][0] + ' 級以上冒險者' };
    if ((h.badges || 0) < x.cost) return { ok: false, msg: '狩獵徽章不足' };
    h.badges -= x.cost; gainItem(x.id, 1, true, true);
    sys('<span class="text-sky-300">用狩獵徽章 ' + x.cost + ' 枚換到「' + esc(x.n) + '」。</span>');
    try { renderTabs(); updateUI(); saveGame(); } catch (e) {}
    return { ok: true };
  };
  // ── 冒險者套裝強化（玩家 2026-10-30 14:22）：用冒險點數＋狩獵徽章，只加 AC、不會失敗、最高 +6 ──
  //   到 +1～+4：每次點數 100＋徽章 40；+5：200＋80；+6：300＋160（玩家 2026-10-30 14:55 更正）。
  //   冒險等級看「累積」點數，強化用掉的點數另外記（spent），所以強化不會讓等級掉下來。
  var ENH = { 1: [100, 40], 2: [100, 40], 3: [100, 40], 4: [100, 40], 5: [200, 80], 6: [300, 160] }, ENH_MAX = 6;   // 玩家 2026-10-30 14:55 更正
  var availPts = function (p) { var h = p && p.afkHunter; if (!h) return 0; var pt = Number(h.pts) || 0; if (W.__afkTpNum) pt = W.__afkTpNum(p, 'hunter', pt); return Math.max(0, pt - (Number(h.spent) || 0)); };
  var owned = function (p, id) {
    var out = [];
    Object.keys((p && p.eq) || {}).forEach(function (k) { var it = p.eq[k]; if (it && it.id === id) out.push({ it: it, slot: k, key: 'eq:' + k }); });
    ((p && p.inv) || []).forEach(function (it, i) { if (it && it.id === id) out.push({ it: it, slot: null, key: 'inv:' + (it.uid != null ? it.uid : '#' + i) }); });
    return out;
  };
  var findOwned = function (p, key) {
    var k = String(key || ''), i;
    if (k.indexOf('eq:') === 0) { var it = p.eq && p.eq[k.slice(3)]; return it && SET.some(function (x) { return x.id === it.id; }) ? it : null; }
    if (k.indexOf('inv:#') === 0) { i = Number(k.slice(5)); var it2 = p.inv && p.inv[i]; return it2 && SET.some(function (x) { return x.id === it2.id; }) ? it2 : null; }
    if (k.indexOf('inv:') === 0) { var u = k.slice(4); return (p.inv || []).filter(function (x) { return x && String(x.uid) === u && SET.some(function (q) { return q.id === x.id; }); })[0] || null; }
    return null;
  };
  var enhWhy = function (p, it) {
    if (!p || !it) return '找不到這件裝備';
    if (classic(p)) return '經典模式不開放';
    var en = Number(it.en) || 0; if (en >= ENH_MAX) return '已經 +' + ENH_MAX;
    if ((Number(it.cnt) || 1) > 1) return '請先把疊在一起的拆開';
    var c = ENH[en + 1], h = store(p);
    if (availPts(p) < c[0]) return '冒險點數不足（要 ' + c[0] + '，可用 ' + availPts(p) + '）';
    if ((h.badges || 0) < c[1]) return '狩獵徽章不足（要 ' + c[1] + '）';
    return '';
  };
  var enhance = function (key) {
    var p = P(); if (!p) return { ok: false, msg: '請先進入遊戲' };
    var it = findOwned(p, key), why = enhWhy(p, it); if (why) return { ok: false, msg: why };
    var h = store(p), en = Number(it.en) || 0, c = ENH[en + 1];
    h.spent = (Number(h.spent) || 0) + c[0]; h.badges -= c[1]; it.en = en + 1;
    var d = DB.items[it.id];
    sys('<span class="text-sky-300">冒險者公會替你強化了「' + esc(d ? d.n : it.id) + '」：+' + en + ' → <b>+' + it.en + '</b>（冒險點數 −' + c[0] + '、狩獵徽章 −' + c[1] + '）。</span>');
    try { recomputeStats(); renderTabs(); updateUI(); saveGame(); } catch (e) {}
    return { ok: true, en: it.en };
  };
  // 數值跟著穿的人的冒險等級：玩家重算能力前切到自己的等級；建傭兵時切到那個傭兵自己的等級，建完切回來
  var playerGrow = function () { var p = P(); applyGrow(p ? rankIdx(p) : 1); };
  if (typeof W.recomputeStats === 'function') {
    var oRe2 = W.recomputeStats;
    W.recomputeStats = function () { try { playerGrow(); } catch (e) {} return oRe2.apply(this, arguments); };
  }
  if (typeof W.buildAlly === 'function') {
    var oBA = W.buildAlly;
    W.buildAlly = function (slotN) {
      var r0 = 1; try { var sp = typeof _roleReadSavePlayer === 'function' ? _roleReadSavePlayer(String(slotN)) : null; r0 = sp ? rankIdx(sp) : 1; } catch (e) {}
      applyGrow(r0);
      try { return oBA.apply(this, arguments); } finally { try { playerGrow(); } catch (e) {} }
    };
  }
  applyGrow(1); try { playerGrow(); } catch (e) {}
  // ── S 級：自選遺物（玩家 2026-10-30 13:18：S 級兌換要媲美遺物 → 武器、防具、飾品各一件自選）──
  //   S 級冒險者用狩獵徽章換：每個角色武器／防具／飾品各限一次，每件 RELIC_COST 枚；可選範圍＝遺物圖鑑的 250 件設計遺物。
  var RELIC_COST = 40, RELIC_CATS = [['weapon', '武器'], ['armor', '防具'], ['accessory', '飾品']];
  var relicCat = function (d) {
    if (!d || !d.relic || d.gmOnly) return null;
    if (d.type === 'wpn' || d.slot === 'petwpn') return 'weapon';
    if (d.type === 'arm' || d.slot === 'petarm') return 'armor';
    if (d.type === 'acc') return 'accessory';
    return null;
  };
  var relicList = null;
  var relics = function () {
    if (relicList) return relicList;
    relicList = { weapon: [], armor: [], accessory: [] };
    (W.AFK_RELIC_CATALOG || []).forEach(function (c) {
      var d = DB.items[c.key], k = relicCat(d); if (!k) return;
      relicList[k].push({ id: c.key, n: d.n, slot: c.slot || '', eff: c.base_effect || '', req: d.req || 'all' });
    });
    return relicList;
  };
  var canUse = function (p, x) { return !x.req || x.req === 'all' || String(x.req).split(',').indexOf(p.cls) >= 0; };
  var relicWhy = function (p, cat) {
    var h = store(p); if (!h) return '請先進入遊戲';
    if (classic(p)) return '經典模式不開放';
    if (!isS(p)) return '要 S 級冒險者';
    if (h.relics && h.relics[cat]) { var d0 = DB.items[h.relics[cat]]; return '已兌換（' + (d0 ? d0.n : h.relics[cat]) + '）'; }
    if ((h.badges || 0) < RELIC_COST) return '狩獵徽章不足（要 ' + RELIC_COST + ' 枚）';
    return '';
  };
  var buyRelic = function (cat, id) {
    var p = P(), h = store(p); if (!p) return { ok: false, msg: '請先進入遊戲' };
    var why = relicWhy(p, cat); if (why) return { ok: false, msg: why };
    var x = (relics()[cat] || []).filter(function (r) { return r.id === id; })[0]; if (!x) return { ok: false, msg: '這件不在可兌換的遺物裡' };
    h.badges -= RELIC_COST; h.relics = h.relics || {}; h.relics[cat] = id;
    try { gainItem(id, 1, true, true, false); } catch (e) { h.badges += RELIC_COST; delete h.relics[cat]; return { ok: false, msg: '兌換失敗，徽章已退回' }; }
    sys('<span class="font-bold text-purple-300">🏅 S 級冒險者用狩獵徽章 ' + RELIC_COST + ' 枚換到遺物「' + esc(x.n) + '」。</span>');
    try { renderTabs(); updateUI(); saveGame(); } catch (e) {}
    return { ok: true };
  };
  var pickerCss = false;
  var openPicker = function (cat, back) {
    var p = P(); if (!p) return;
    if (!pickerCss) {
      pickerCss = true;
      var st = document.createElement('style'); st.id = 'afk-hrelic-css';
      st.textContent = '#afk-hrelic{position:fixed;inset:0;z-index:9700;background:rgba(2,6,23,.72);display:flex;align-items:center;justify-content:center;padding:12px}'
        + '#afk-hrelic .box{background:#0f172a;border:1px solid #475569;border-radius:10px;width:min(760px,100%);max-height:88vh;display:flex;flex-direction:column;color:#e2e8f0}'
        + '#afk-hrelic .hd{padding:10px 12px;border-bottom:1px solid #334155;display:flex;gap:8px;align-items:center;justify-content:space-between}#afk-hrelic .hd button{white-space:nowrap;flex-shrink:0}'
        + '#afk-hrelic .flt{padding:8px 12px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;border-bottom:1px solid #1e293b}'
        + '#afk-hrelic .flt button{padding:2px 8px;border-radius:999px;border:1px solid #475569;font-size:12px;background:#1e293b}#afk-hrelic .flt button.on{background:#7c3aed;border-color:#a78bfa}'
        + '#afk-hrelic .lst{overflow:auto;padding:6px 12px;flex:1;min-height:120px}'
        + '#afk-hrelic .row{display:flex;gap:8px;align-items:flex-start;padding:6px 4px;border-bottom:1px solid #1e293b;cursor:pointer}#afk-hrelic .row:hover{background:#1e293b}#afk-hrelic .row.sel{background:#3b0764}'
        + '#afk-hrelic .row img{width:32px;height:32px;flex-shrink:0;image-rendering:pixelated}#afk-hrelic .row small{display:block;color:#94a3b8;font-size:11px;line-height:1.35}'
        + '#afk-hrelic .ft{padding:10px 12px;border-top:1px solid #334155;font-size:13px}';
      document.head.appendChild(st);
    }
    var old = document.getElementById('afk-hrelic'); if (old) old.remove();
    var catN = RELIC_CATS.filter(function (c) { return c[0] === cat; })[0][1], list = relics()[cat] || [];
    var slots = list.map(function (x) { return x.slot; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; });
    var ui = { slot: '', mine: true, q: '', sel: '' };
    var div = document.createElement('div'); div.id = 'afk-hrelic';
    var icon = function (id) { try { return typeof getIconUrl === 'function' ? getIconUrl(DB.items[id]) : ''; } catch (e) { return ''; } };
    var draw = function () {
      var why = relicWhy(p, cat);
      var rows = list.filter(function (x) { return (!ui.slot || x.slot === ui.slot) && (!ui.mine || canUse(p, x)) && (!ui.q || (x.n + x.eff).indexOf(ui.q) >= 0); });
      var sel = list.filter(function (x) { return x.id === ui.sel; })[0];
      div.innerHTML = '<div class="box"><div class="hd"><b style="color:#c4b5fd">S 級自選遺物：' + catN + '</b><span class="text-xs text-slate-400">狩獵徽章 ' + (store(p).badges || 0) + ' 枚・每件 ' + RELIC_COST + ' 枚・' + catN + '限一次</span>'
        + '<button type="button" class="btn px-2 py-0.5 text-sm" data-hr="close">關閉</button></div>'
        + '<div class="flt"><button type="button" data-hr="slot:"' + (ui.slot ? '' : ' class="on"') + '>全部</button>' + slots.map(function (v) { return '<button type="button" data-hr="slot:' + esc(v) + '"' + (ui.slot === v ? ' class="on"' : '') + '>' + esc(v) + '</button>'; }).join('')
        + '<label class="text-xs" style="margin-left:auto"><input type="checkbox" data-hr="mine"' + (ui.mine ? ' checked' : '') + '> 只看我的職業能用的</label>'
        + '<input type="search" placeholder="搜尋名稱或效果" value="' + esc(ui.q) + '" data-hr="q" style="background:#020617;border:1px solid #475569;border-radius:6px;padding:2px 6px;font-size:12px;width:150px"></div>'
        + '<div class="lst">' + (rows.length ? rows.map(function (x) {
          return '<div class="row' + (x.id === ui.sel ? ' sel' : '') + '" data-hr="pick:' + esc(x.id) + '"><img alt="" loading="lazy" src="' + esc(icon(x.id)) + '"><div><b>' + esc(x.n) + '</b> <span class="text-xs text-slate-400">' + esc(x.slot) + '</span><small>' + esc(x.eff) + '</small></div></div>';
        }).join('') : '<div class="text-sm text-slate-400 p-3">沒有符合的遺物。</div>') + '</div>'
        + '<div class="ft">' + (sel ? '選擇：<b style="color:#e9d5ff">' + esc(sel.n) + '</b>（' + esc(sel.slot) + '）' + (canUse(p, sel) ? '' : '<span class="text-amber-300">　你的職業不能裝備</span>') : '<span class="text-slate-400">點一件遺物來選擇。</span>')
        + '<div class="mt-2 flex items-center justify-between gap-2"><span class="text-xs text-amber-200">' + esc(why) + '</span><button type="button" class="btn px-3 py-1 text-sm font-bold"' + (why || !sel ? ' disabled' : '') + ' data-hr="buy">確定兌換（' + RELIC_COST + ' 枚）</button></div></div></div>';
      var q = div.querySelector('[data-hr="q"]');
      if (q) q.oninput = function () { ui.q = q.value.trim(); var pos = q.selectionStart; draw(); var q2 = div.querySelector('[data-hr="q"]'); if (q2) { q2.focus(); try { q2.setSelectionRange(pos, pos); } catch (e) {} } };
      var mine = div.querySelector('[data-hr="mine"]');
      if (mine) mine.onchange = function () { ui.mine = mine.checked; draw(); };
    };
    div.onclick = function (e) {
      if (e.target === div) { div.remove(); return; }
      var b = e.target.closest('[data-hr]'); if (!b || b.disabled) return;
      var v = b.getAttribute('data-hr');
      if (v === 'close') { div.remove(); return; }
      if (v.indexOf('slot:') === 0) { ui.slot = v.slice(5); draw(); return; }
      if (v.indexOf('pick:') === 0) { ui.sel = v.slice(5); draw(); return; }
      if (v === 'buy') { var r = buyRelic(cat, ui.sel); if (!r.ok) { sys('<span class="text-amber-300">' + esc(r.msg) + '</span>'); draw(); return; } div.remove(); if (back) back(); }
    };
    draw();
    document.body.appendChild(div);
  };
  if (typeof W.interactNPC === 'function') {
    var oNpc = W.interactNPC;
    W.interactNPC = function (npcId) {
      var r = oNpc.apply(this, arguments);
      try { if (npcId === NPC_ID) { var div = document.getElementById('interaction-content'); if (div) { div.onclick = null; render(div); } } } catch (e) { console.warn('[AFK-hunter] ui', e); }
      return r;
    };
  }

  W.__afkHunter = { RANKS: RANKS, DAY_MAX: DAY_MAX, CD_MS: CD_MS, ACTIVE_MAX: ACTIVE_MAX, PTS: PTS, BADGE: BADGE, BONUS_PTS: BONUS_PTS, PER_RANK: PER_RANK, S_BUFF: S_BUFF, SET: SET, SET_TXT: SET_TXT, NPC_ID: NPC_ID,
    ENH: ENH, ENH_MAX: ENH_MAX, GROW: GROW, SET_GROW: SET_GROW, applyGrow: applyGrow, pieceStats: pieceStats, availPts: availPts, enhance: enhance, enhWhy: enhWhy, owned: owned, setTxt: setTxt,
    RELIC_COST: RELIC_COST, RELIC_CATS: RELIC_CATS, relics: relics, relicWhy: relicWhy, buyRelic: buyRelic, openPicker: openPicker, stale: stale,
    store: store, rankIdx: rankIdx, rankOf: rankOf, isS: isS, sOf: sOf, roll: roll, accept: accept, abandon: abandon, buy: buy, canAccept: canAccept, addPts: addPts, title: title, render: render, tierOn: tierOn, maps: maps,
    _resetAllyCache: function () { allyS = {}; } };
  try { console.log('[AFK-hunter] 已載入：魔物獵人模式'); } catch (e) {}
})();

}catch(e){try{console.error("[pack] afk-hunter.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-fate.js */
/* ============================================================================
 * afk-fate.js — 隱藏規則「命運」（玩家 2026-10-30 14:55；開關併入「隱藏規則」hiddenbonus，預設開）
 *
 *   隊伍＝你＋所有傭兵（依隊伍順序：你第 1 位，傭兵照名單順序）。經典模式不套用。
 *   一、同職業超過 3 位：該職業每一位造成的傷害下降——第 1～3 位 −10%、第 4 位 −20%、第 5 位起 −40%（5 位封頂）。
 *       （= 3 位以內共同的 10%＋第 4 位單獨 10%＋第 5 位單獨再 20%）
 *   二、王族＋騎士：隊伍裡有王族時，騎士超過 3 位反過來是增傷——第 1～3 位 +10%、第 4 位 +20%、第 5 位起 +40%；
 *       第 4 位騎士：全隊受到的傷害 −10%；第 5 位騎士：再 −5%（合計 −15%）。
 *   三、隊伍裡沒有王族（隊伍 5 人以上才算——你＋4 名以上傭兵；玩家 2026-10-30 18:10，原本帶 1 名傭兵就算）：
 *       全隊造成的傷害 −20%、受到的傷害 +20%、AC +50（變差）、魔防 −50、
 *       掉落機率 ×0.4（掉落種類下修到 40%）。
 *   作用點：造成的傷害＝卡片戰鬥的最後結算（AFK_CARD_COMBAT.damage，玩家、傭兵、召喚物都經過這裡，含終焉）；
 *           受到的傷害＝核心受擊（AFK_RELIC_RUNTIME.incoming）＋外掛頭目的機制傷害（__afkIncomingMod：世界事件、霸主、幽靈船、終焉…）；
 *           AC／魔防：玩家在重算能力後加上，傭兵每秒校正一次；掉落：partyDropRate。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  // 開關：併入「隱藏規則」hiddenbonus（玩家 2026-10-30：隱藏規則以後都合併在一個開關）
  var on = function () { if (W.__afkTestNoFate) return false; return !T || T.enabled('hiddenbonus'); };   // 測試瀏覽器預設關（只有 test-fate 打開）
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var tk = function () { try { return Number(state.ticks) || 0; } catch (e) { return 0; } };
  var CLASS_STEP = [0.10, 0.10, 0.10, 0.20, 0.40];   // 第 1～5 位（之後同第 5 位）
  var KNIGHT_GUARD = [0.10, 0.05];                     // 第 4、5 位騎士給全隊的減傷
  var NO_ROYAL = { out: 0.8, inc: 1.2, ac: 50, mr: -50, drop: 0.4, min: 5 };   // min：隊伍至少幾人才算（玩家 2026-10-30 18:10：5 人以上）

  // ── 計算（每個 tick、隊伍不變就重用）──
  var cache = { key: '', v: null };
  var compute = function () {
    var p = P(); if (!p || !on() || p.classicMode) return null;
    // 快速路徑：同一 tick、每位成員的 (_slot||'p') 與 cls 跟上次完全相同（===）→ 組出來的 key 必然相同，不必再組字串
    var t = tk(), raw = cache.raw, al = GiranPartyView.combatAllies(p);
    if (raw && cache.tick === t && raw[0] === (p._slot || 'p') && raw[1] === p.cls) {
      var j = 2, same = true;
      for (var i = 0; i < al.length; i++) { var am = al[i]; if (!am) continue; if (raw[j] !== (am._slot || 'p') || raw[j + 1] !== am.cls) { same = false; break; } j += 2; }
      if (same && j === raw.length) return cache.v;
    }
    var allies = GiranPartyView.combatAllies(p).filter(Boolean), members = [p].concat(allies);
    var key = t + '|' + members.map(function (m) { return (m._slot || 'p') + ':' + m.cls; }).join(',');
    var raws = []; members.forEach(function (m) { raws.push(m._slot || 'p', m.cls); });
    if (cache.key === key) { cache.tick = t; cache.raw = raws; return cache.v; }
    var hasRoyal = members.some(function (m) { return m.cls === 'royal'; }), party = members.length >= NO_ROYAL.min;
    var out = new Map(), byCls = {};
    members.forEach(function (m) { (byCls[m.cls] = byCls[m.cls] || []).push(m); out.set(m, 1); });
    var knights = 0;
    Object.keys(byCls).forEach(function (c) {
      var g = byCls[c]; if (g.length <= 3) return;
      var bonus = c === 'knight' && hasRoyal;
      if (bonus) knights = g.length;
      g.forEach(function (m, i) { var s = CLASS_STEP[Math.min(i, CLASS_STEP.length - 1)]; out.set(m, bonus ? 1 + s : 1 - s); });
    });
    var inc = 1, guard = 0;
    if (knights >= 4) guard += KNIGHT_GUARD[0];
    if (knights >= 5) guard += KNIGHT_GUARD[1];
    inc *= (1 - guard);
    var noRoyal = party && !hasRoyal;
    if (noRoyal) { members.forEach(function (m) { out.set(m, out.get(m) * NO_ROYAL.out); }); inc *= NO_ROYAL.inc; }
    var v = { out: out, inc: inc, guard: guard, noRoyal: noRoyal, ac: noRoyal ? NO_ROYAL.ac : 0, mr: noRoyal ? NO_ROYAL.mr : 0, drop: noRoyal ? NO_ROYAL.drop : 1, members: members };
    cache = { key: key, v: v, tick: t, raw: raws };
    return v;
  };
  var outMult = function (actor) { var v = compute(); if (!v || !actor) return 1; var m = v.out.get(actor); return m == null ? 1 : m; };
  var isMember = function (ent) { var v = compute(); return !!(v && ent && v.out.has(ent)); };
  var incMult = function (ent) { var v = compute(); return (v && isMember(ent)) ? v.inc : 1; };

  // ── 造成的傷害 ──
  var hookOut = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.__afkFate) return;   // 旗標放在物件上：別的外掛之後再包一層也不會重複套用
    var o = C.damage;
    C.damage = function (actor, target, amount, opt) {
      var r = o.apply(this, arguments);
      try { if (r > 0 && on() && actor && !isMember(target)) { var m = outMult(actor); if (m !== 1) r = Math.max(1, Math.floor(r * m)); } } catch (e) {}
      return r;
    };
    C.__afkFate = true;
  };
  // ── 受到的傷害 ──
  var hookIn = function () {
    var R = W.AFK_RELIC_RUNTIME; if (!R || typeof R.incoming !== 'function' || R.__afkFate) return;
    var o = R.incoming;
    R.incoming = function (actor, amount) {
      var r = o.apply(this, arguments);
      try { if (r > 0 && on()) { var m = incMult(actor); if (m !== 1) r = Math.max(1, Math.floor(r * m)); } } catch (e) {}
      return r;
    };
    R.__afkFate = true;
  };
  var prevInc = W.__afkIncomingMod;
  W.__afkIncomingMod = function (t, dmg) {
    if (typeof prevInc === 'function') dmg = prevInc(t, dmg);
    try { if (dmg > 0 && on()) { var m = incMult(t); if (m !== 1) dmg = dmg * m; } } catch (e) {}
    return dmg;
  };
  hookOut(); hookIn(); W.addEventListener('load', function () { hookOut(); hookIn(); });

  // ── AC／魔防 ──
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oRe.apply(this, arguments);
      try { var p = P(), v = compute(); if (p && p.d && v && (v.ac || v.mr)) { p.d.ac = (Number(p.d.ac) || 0) + v.ac; p.d.mr = Math.max(0, (Number(p.d.mr) || 0) + v.mr); } } catch (e) {}
      return r;
    };
  }
  var syncAllies = function () {
    var p = P(); if (!p) return;
    var v = compute(), want = { ac: v ? v.ac : 0, mr: v ? v.mr : 0 };
    GiranPartyView.combatAllies(p).forEach(function (a) {
      if (!a || !a.d) return;
      var ap = a._afkFate;
      if (!ap || ap.d !== a.d || ap.rn !== a._recompN) ap = { ac: 0, mr: 0 };   // 能力重建過＝之前加的已經不在了
      var dac = want.ac - ap.ac, dmr = want.mr - ap.mr;
      if (dmr < 0) dmr = -Math.min(-dmr, Math.max(0, Number(a.d.mr) || 0));   // 魔防不扣到負數
      if (dac) a.d.ac = (Number(a.d.ac) || 0) + dac;
      if (dmr) a.d.mr = (Number(a.d.mr) || 0) + dmr;
      a._afkFate = { ac: ap.ac + dac, mr: ap.mr + dmr, d: a.d, rn: a._recompN };
    });
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () { var r = oTick.apply(this, arguments); try { if (tk() % 10 === 0) syncAllies(); } catch (e) {} return r; };
  }
  // ── 掉落 ──
  if (typeof W.partyDropRate === 'function') {
    var oDrop = W.partyDropRate;
    W.partyDropRate = function (rate) { var r = oDrop.apply(this, arguments); try { var v = compute(); if (v && v.drop !== 1) r = r * v.drop; } catch (e) {} return r; };
  }

  W.__afkFate = { compute: compute, outMult: outMult, incMult: incMult, syncAllies: syncAllies, CLASS_STEP: CLASS_STEP, KNIGHT_GUARD: KNIGHT_GUARD, NO_ROYAL: NO_ROYAL,
    _reset: function () { cache = { key: '', v: null }; } };
})();

}catch(e){try{console.error("[pack] afk-fate.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-callally.js */
/* ============================================================================
 * afk-callally.js — 王族「呼喚盟友」冷卻（玩家 2026-10-30 14:55；外掛開關 callallycd，預設開）
 *
 *   原因：呼喚盟友（所有上場傭兵立刻各多打一次一般攻擊）沒有冷卻，攻擊速度到上限、MP 回得比花得快時每秒放 10 次，
 *         傭兵每秒多打 10 下（實測 10-30 存檔：王族每秒「造成」約 36 萬，幾乎全是這招）。
 *   改法（兩道限制同時生效）：
 *     ‧施放者冷卻 3 秒（玩家王族、王族傭兵各自計算）；冷卻中的王族傭兵改成一般攻擊。
 *     ‧每名傭兵被呼喚最多一秒一次（被叫過 1 秒內，下一次呼喚不會讓他再多打一下）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'callallycd', name: '呼喚盟友冷卻', group: '遊戲玩法', desc: '王族「呼喚盟友」冷卻 3 秒，每名傭兵被呼喚最多一秒一次' });
  var on = function () { return !T || T.enabled('callallycd'); };
  var CD = 30, PER = 10;   // tick（0.1 秒）
  var tk = function () { try { return Number(state.ticks) || 0; } catch (e) { return 0; } };
  var isCall = function (id) { var sk = id && DB.skills && DB.skills[id]; return !!(sk && sk.callAllies); };
  var ready = function (ent) { return !((Number(ent && ent._afkCallCd) || 0) > tk()); };
  var inCall = 0, st = { casts: 0, blocked: 0, skippedAllies: 0 };
  if (typeof W.castSkill === 'function') {
    var oCast = W.castSkill;
    W.castSkill = function (id) {
      if (!on() || !isCall(id)) return oCast.apply(this, arguments);
      if (!ready(player)) { st.blocked++; return false; }
      inCall++; var r;
      try { r = oCast.apply(this, arguments); } finally { inCall--; }
      if (r) { player._afkCallCd = tk() + CD; st.casts++; }
      return r;
    };
  }
  if (typeof W.allyRoyalAct === 'function') {
    var oAct = W.allyRoyalAct;
    W.allyRoyalAct = function (ally) {
      if (!on() || !ally || !isCall(ally._atkSkill)) return oAct.apply(this, arguments);
      if (!ready(ally)) {   // 冷卻中：照一般攻擊（同核心「沒有目標」那條路）
        st.blocked++;
        try { allyAttackOnce(ally); if (typeof allyRapidfire === 'function') allyRapidfire(ally); } catch (e) {}
        return false;
      }
      inCall++; var r;
      try { r = oAct.apply(this, arguments); } finally { inCall--; }
      if (r) { ally._afkCallCd = tk() + CD; st.casts++; }
      return r;
    };
  }
  if (typeof W.allyAttackOnce === 'function') {
    var oAtk = W.allyAttackOnce;
    W.allyAttackOnce = function (a) {
      if (inCall && on() && a) {
        var last = Number(a._afkCalledAt); if (Number.isFinite(last) && tk() - last < PER) { st.skippedAllies++; return; }
        a._afkCalledAt = tk();
      }
      return oAtk.apply(this, arguments);
    };
  }
  W.__afkCallAlly = { CD: CD, PER: PER, stats: function () { return Object.assign({}, st); } };
})();

}catch(e){try{console.error("[pack] afk-callally.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-resonance.js */
/* ============================================================================
 * afk-resonance.js — 共鳴調整（玩家 2026-10-30 17:45；外掛開關 resonancenerf，預設開）
 *
 *   魔杖「共鳴」（一般攻擊 智力/60 機率免費發一支光箭，命中回 MP＝傷害/10，共鳴精通 /5）：
 *   光箭傷害 −50%；回 MP 用減半後的傷害算，所以回魔也 −50%。玩家與傭兵都一樣。經典模式不改（照原作）。
 *   作用點：核心補丁 72 在共鳴光箭的最終倍率之後呼叫 window.__afkResoMult(施放者)。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'resonancenerf', name: '共鳴調整（傷害與回魔 −50%）', group: '遊戲玩法',
    desc: '魔杖共鳴觸發的光箭傷害 −50%，回 MP 也跟著 −50%（玩家與傭兵；經典模式照原作）' });
  var MULT = 0.5;
  W.__afkResoMult = function (who) {
    if (T && !T.enabled('resonancenerf')) return 1;
    try { if (who && who.classicMode) return 1; } catch (e) {}
    return MULT;
  };
  W.__afkResonance = { MULT: MULT };
})();

}catch(e){try{console.error("[pack] afk-resonance.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-savelite.js */
/* ============================================================================
 * afk-savelite.js — 存檔減負（玩家 2026-10-30 18:10「每 5 秒自動存檔有用嗎？會卡吧」；外掛開關 savelite，預設開）
 *
 *   查到的事實（10-30 存檔，王族 Lv100＋7 傭兵，桌機）：
 *   - 核心的定時自動存檔是每 5 分鐘一次；但「每殺一隻頭目就整份存一次」（js/05 killMob），
 *     刷王房頭目 5 秒重生 → 最快每 5 秒一次全量存檔。
 *   - 一次存檔 50～100 ms（手機約 3～5 倍）：存檔前的角色檢查 _roleSaveAllowed 約 24 ms（每次都把磁碟上
 *     整份存檔解壓＋驗簽＋JSON.parse 一遍，只為了比對角色指紋，而且一次存檔問兩次）、序列化 12 ms、簽章 12 ms、
 *     「存檔即時壓縮」開著時再加約 40 ms。
 *
 *   做法（兩件）：
 *   一、角色檢查快取：記住「磁碟上那份存檔的原始字串 → 角色指紋」。磁碟內容沒變（同一個字串）就直接用記住的指紋；
 *       自己剛存進去的、背景壓縮換成壓縮版的，都直接更新記錄；任何別的寫入（還原備份、別的外掛、別的分頁）→ 字串不同 → 照原本重讀。
 *       判斷結果跟原本完全一樣，只是不用每次重讀。
 *   二、頭目擊殺存檔節流：殺頭目觸發的存檔，距離上一次存檔不到 30 秒就先記著，30 秒到了再補存一次。
 *       關頁、切到背景、回城、換地圖、手動存檔、5 分鐘定時存檔都照樣立刻存；最壞情況（瀏覽器當掉）少存最多 30 秒。
 *   三、（2026-11-01）傭兵被復活、補跑結束、傭兵經驗結算觸發的存檔也一樣 30 秒節流（謀叛者的低語 4 分鐘原本存 119 次）。
 *   關掉開關＝完全原本的行為。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'savelite', name: '存檔減負', group: '系統與其他',
    desc: '打頭目觸發的自動存檔最多 30 秒一次（關頁、切背景、回城、定時存檔照樣立刻存）；存檔前的角色檢查不再每次重讀整份存檔，減少卡頓' });
  var on = function () { return !T || T.enabled('savelite'); };
  var GAP = 30000;
  if (typeof W.saveGame !== 'function' || typeof W._roleSaveAllowed !== 'function' || typeof W._lsSet !== 'function') return;
  var KEY = function () { return 'lineage_idle_save_' + currentSlot; };
  var st = { saves: 0, skipped: 0, cacheHit: 0, cacheMiss: 0 };

  // ── 一、角色檢查快取 ──
  var cache = null, inSave = 0, saveFp = '', inWorker = 0;
  var oLsSet = W._lsSet;
  W._lsSet = function (k, v) {
    var r = oLsSet.apply(this, arguments);
    try {
      if (typeof k === 'string' && k.indexOf('lineage_idle_save_') === 0) {
        if (r && inSave && saveFp && k === KEY()) cache = { key: k, raw: v, fp: saveFp };          // 自己剛存的：指紋就是目前角色
        else if (r && inWorker && cache && cache.key === k) cache.raw = v;                            // 背景壓縮把同一份換成壓縮版（核心已確認磁碟沒被別人改過）
        else if (cache && cache.key === k) cache = null;                                             // 其他任何寫入：作廢
      }
    } catch (e) { cache = null; }
    return r;
  };
  try { _lsSet = W._lsSet; } catch (e) {}
  var oSetRaw = W._lzSetStoredRaw;
  if (typeof oSetRaw === 'function') { W._lzSetStoredRaw = function () { cache = null; var w = inSave; inSave = 0; try { return oSetRaw.apply(this, arguments); } finally { inSave = w; cache = null; } }; }
  var oGetW = W._getLzWorker;
  if (typeof oGetW === 'function') {
    W._getLzWorker = function () {
      var w = oGetW.apply(this, arguments);
      try {
        if (w && !w.__afkSaveLite && typeof w.onmessage === 'function') {
          var om = w.onmessage; w.__afkSaveLite = true;
          w.onmessage = function () { inWorker++; try { return om.apply(this, arguments); } finally { inWorker--; } };
        }
      } catch (e) {}
      return w;
    };
  }
  var storedFp = function (slot) {
    var k = 'lineage_idle_save_' + slot, raw = _lsGet(k);
    if (cache && cache.key === k && cache.raw === raw) { st.cacheHit++; return cache.fp; }
    st.cacheMiss++;
    var sp = _roleReadSavePlayer(slot), fp = sp ? _roleFingerprint(sp) : null;
    cache = { key: k, raw: raw, fp: fp };
    return fp;
  };
  var oAllowed = W._roleSaveAllowed;
  W._roleSaveAllowed = function () {
    if (!on() || typeof _roleReadSavePlayer !== 'function' || typeof _roleFingerprint !== 'function' || typeof ROLE_DELETED_GUARD_KEY === 'undefined') return oAllowed.apply(this, arguments);
    var fp = _roleFingerprint(player);
    if (!fp) return false;
    var guards = _roleReadObject(ROLE_DELETED_GUARD_KEY), sfp = storedFp(currentSlot);
    if (guards[fp] && sfp !== fp) return false;   // 同核心：已刪除名單只擋不在這格的角色
    return !sfp || sfp === fp;
  };
  try { _roleSaveAllowed = W._roleSaveAllowed; } catch (e) {}

  // ── 二、頭目擊殺存檔節流 ──
  var inKill = 0, lastSave = 0, pending = false, pendSlot = null;
  var oKill = W.killMob;
  if (typeof oKill === 'function') {
    W.killMob = function () { inKill++; try { return oKill.apply(this, arguments); } finally { inKill--; } };
    try { killMob = W.killMob; } catch (e) {}
  }
  // 三、（2026-11-01：謀叛者的低語實測 4 分鐘存了 119 次）傭兵倒下被復活（復活卷軸、返生術）每復活一名就整份存一次（73 次）、
  //     補跑結束時補存殺頭目延後的存檔（19 次，每次約 80 ms）、傭兵經驗結算（7 次）——跟殺頭目一樣歸進 30 秒節流。
  var inSoft = 0;
  ['_reviveAllyDone', '_ffFinishCatchup', '_settleAllyExpDirect'].forEach(function (fn) {
    var o = W[fn]; if (typeof o !== 'function') return;
    W[fn] = function () { inSoft++; try { return o.apply(this, arguments); } finally { inSoft--; } };
    try { (0, eval)(fn + ' = window.' + fn); } catch (e) {}
  });
  var oSave = W.saveGame;
  W.saveGame = function () {
    var now = Date.now();
    if (on() && (inKill || inSoft) && !W.__fb5CloseFlush && now - lastSave < GAP) { pending = true; pendSlot = currentSlot; st.skipped++; return true; }
    inSave++; try { saveFp = (typeof _roleFingerprint === 'function' && player) ? _roleFingerprint(player) : ''; } catch (e) { saveFp = ''; }
    var r;
    try { r = oSave.apply(this, arguments); } finally { inSave--; if (!inSave) saveFp = ''; }
    if (r) { lastSave = Date.now(); pending = false; st.saves++; }
    return r;
  };
  try { saveGame = W.saveGame; } catch (e) {}
  var flushTick = function () {
    try {
      if (!pending) return;
      if (pendSlot !== currentSlot || !player || !player.cls) { pending = false; return; }
      if (Date.now() - lastSave < GAP || player.dead) return;
      pending = false; W.saveGame();
    } catch (e) {}
  };
  setInterval(flushTick, 1000);
  W.__afkSaveLite = { adopt: function (k, raw, fp) { if (k === KEY() && raw && fp) cache = { key: k, raw: raw, fp: fp }; }, GAP: GAP, tick: flushTick, stats: function () { return { saves: st.saves, skipped: st.skipped, cacheHit: st.cacheHit, cacheMiss: st.cacheMiss, pending: pending }; }, _cache: function () { return cache; } };
})();

}catch(e){try{console.error("[pack] afk-savelite.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-dreamboss.js */
/* ============================================================================
 * afk-dreamboss.js — 夢域鏡頭目強化（玩家 2026-10-30 19:09；外掛開關 dreamboss，預設開；只在席琳夢域鏡）
 *
 *   「全隊」＝你、傭兵、出戰寵物、召喚物、城堡護衛。出場傷害與流血都是「目前 HP」的百分比（不會因此倒下）。
 *   一、出場：
 *     ‧傳送控制戒指找到的王（傳送時持有戒指、下一隻必定是王的那一隻）：全隊目前 HP 30%；之後每 5 秒 10%，持續 15 秒；
 *       場上其他怪物得到 1 秒的物理＋魔法反彈（核心補丁 73：血壁 kind 'all'）。
 *     ‧副本王（軍王之室、純頭目房、四大龍巢穴、謀叛者的低語、哈汀的時空、異界祭壇、闇龍／火焰之影、時空裂痕、暗夢星迴、排名攀登）：
 *       全隊目前 HP 20%；之後每 5 秒 5%，持續 15 秒。最終決戰席琳另有自己的機制，不套用。
 *     ‧其他正常出場的王：全隊目前 HP 10%；之後每 5 秒 5%，持續 15 秒。
 *     ‧地區霸主：全隊目前 HP 5%；之後 5 秒內每秒 3%。另有 5% 機率叫出霸主群（afk-region-boss：場上 5 隻都變成霸主），
 *       這時再追加全隊目前 HP 30%。
 *     同一類出場 30 秒內只算一次（雙頭目祭壇兩位神一起出場＝一次；王房打倒後重生也算在內，2026-10-31 12:53 由 3 秒改 30 秒）。
 *     這裡的出場傷害取代 afk-dreamhell 的「王登場衝擊」——同一隻王登場不再兩種都吃（2026-10-31 12:53）。
 *   二、副本王的招式（只在副本裡、王還在場時）：
 *     ‧群體衝擊之暈：每 20 秒，你與所有傭兵暈眩 2 秒（照常判定暈眩抵抗）。
 *     ‧相消術：每 30 秒，驅散你與所有傭兵的增益（保留變身、迷魅、誘捕、召喚，跟原本的集體相消一樣）。
 *     ‧疼痛的歡愉：每 20 秒對隨機一名角色（你或傭兵）施放 10 秒：那名角色下一次打這隻王的傷害 25% 反彈給他自己（物理、魔法都算），反彈一次就消失（2026-10-31 00:47：50% → 25%、只反彈一下）。
 *     ‧吸魔：每 30 秒吸走你與所有傭兵最大 MP 的 5%；MP 不夠的部分照比例改扣最大 HP（沒有 MP 的人扣 5%；最少留 1 HP）（Ping 11-15）。
 *     ‧蝕抗：每 45 秒，你與所有傭兵的五屬性抗性（火、水、風、地、無）−50，最多 −300；離開副本或王都倒下就恢復。
 *   三、副本侵蝕（玩家 2026-10-30 21:46）：夢域鏡的副本裡，你與傭兵每秒失去最大 HP 與最大 MP 的 1%；每過 1 分鐘再 +1%
 *       （0～60 秒每秒 1%、60～120 秒每秒 2%……），離開副本就停。四龍副本原本的副本傷害照舊另外算。
 *       聖十字之盾只擋侵蝕的一半（2026-10-31 12:53），另一半直接扣在你身上。
 *       2026-10-31 01:56：只在王在場時扣；王倒下（場上沒有活著的王）就重置，下一隻王從 1% 重新算。
 *       一轉女神（還沒轉生、Lv100 第一次打席琳）也算，但固定每秒 1%、不遞增（2026-11-01 19:16：遞增到 11 分鐘必定全滅）；時空裂痕、傲慢之塔攀登不算。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'dreamboss', name: '夢域鏡頭目強化', group: '遊戲玩法', seal: true,
    desc: '席琳夢域鏡裡：頭目出場對全隊造成目前 HP 的傷害並持續流血（傳送控制戒指找到的王 30%、副本王 20%、一般 10%、地區霸主 5%）；副本王會放群體衝擊之暈、相消術、疼痛的歡愉，並吸魔、削五屬性抗性' });
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return Number(S().ticks) || 0; };
  var dream = function () { var p = P(); if (!p || p.classicMode) return false; try { if (W.__afkDreamHell && W.__afkDreamHell.on) return !!W.__afkDreamHell.on(); } catch (e) {} return !!(p.sherineDream && p.sherineMad); };
  var on = function () { return (!T || T.enabled('dreamboss')) && dream(); };
  var log = function (h) { try { if (!S().ff && typeof logCombat === 'function') logCombat(h, 'enemy'); } catch (e) {} };
  var tag = function (t, c) { return '<span class="font-bold" style="color:' + c + '">【' + t + '】</span>'; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  var ENTRY = {   // pct＝出場；dot＝[間隔 tick, 次數, 每次 pct]
    ring:    { pct: 0.30, dot: [50, 3, 0.10], n: '傳送控制戒指的王' },
    dungeon: { pct: 0.20, dot: [50, 3, 0.05], n: '副本王' },
    normal:  { pct: 0.10, dot: [50, 3, 0.05], n: '頭目' },
    region:  { pct: 0.05, dot: [10, 5, 0.03], n: '地區霸主' }
  };
  var SWARM = 0.05, SWARM_PCT = 0.30, ENTRY_CD = 300;   // 2026-10-31 12:53：3 秒 → 30 秒（王房重生不再一直重複出場傷害）
  var SK = { stun: 200, stunDur: 20, cancel: 300, pain: 200, painDur: 100, painRf: 0.25, mp: 300, mpPct: 0.05, res: 450, resStep: 50, resMax: 300 };
  var RES_KEYS = ['resFire', 'resWater', 'resWind', 'resEarth', 'resNone'];

  // ── 全隊（含寵物、召喚物、城堡護衛）──
  var everyone = function () {
    var p = P(), out = []; if (!p || p.dead) return out;
    out.push({ o: p, get: function () { return p.hp; }, set: function (v) { p.hp = v; } });
    GiranPartyView.combatAllies(p).forEach(function (a) { if (a && !a._downed && (a.curHp || 0) > 0) out.push({ o: a, get: function () { return a.curHp; }, set: function (v) { a.curHp = v; } }); });
    var hpEnt = function (x, pet) { if (x && !x._downed && (x.hp || 0) > 0) out.push({ o: x, pet: pet === true, get: function () { return x.hp; }, set: function (v) { x.hp = v; } }); };
    try { if (typeof petsOutList === 'function') petsOutList().forEach(function (pet) { hpEnt(pet, true); }); } catch (e) {}
    (p.summonsV2 || []).forEach(hpEnt);
    (p.guardsV2 || []).forEach(hpEnt);
    return out;
  };
  var chars = function () { var p = P(); if (!p || p.dead) return []; return [p].concat(GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed && (a.curHp || 0) > 0; })); };
  var pctCur = function (pct) {   // 目前 HP 的百分比，不會因此倒下
    var n = 0;
    // 11-26 23:03 Ping：扭亂時空的王出場傷害（含之後的流血）最多打到剩最大 HP 的 entryFloor（50%），跟扭亂時空自己的出場傷害共用同一條下限
    var floor = W.TwistedSpace?.here() ? W.TwistedSpace.R3.entryFloor : 0;
    everyone().forEach(function (e) {
      var cur = Number(e.get()) || 0, damage = Math.min(cur - 1, Math.floor(cur * pct));
      if (floor) {
        var max = e.pet && typeof petMhpEff === 'function' ? petMhpEff(e.o) : (e.o.mhp || e.o.maxHp || e.o.hpMax);
        if (max > 0) damage = Math.min(damage, cur - Math.ceil(max * floor));
      }
      if (damage > 0) { e.set(cur - damage); n++; }
    });
    try { if (!S().ff && typeof updateUI === 'function') updateUI(); } catch (e) {}
    return n;
  };

  // ── 副本判定 ──
  var PLUGIN_DG = { afk_traitor_whisper: 1, afk_hardin_time: 1, afk_giltas_altar: 1, afk_flame_depth: 1, afk_halpas_nest: 1 };
  var inDungeon = function () {
    var key = (typeof mapState !== 'undefined' && mapState.current) || '';
    if (PLUGIN_DG[key]) return true;
    try { var C = W.AFK_CARD_COMBAT; if (C && C.inDungeon && C.inDungeon()) return true; } catch (e) {}
    return false;
  };

  // ── 傳送控制戒指的王：生怪當下 forceBoss 還在 → 標記 ──
  if (typeof W.spawnMob === 'function') {
    var oSpawn = W.spawnMob;
    W.spawnMob = function (idx) {
      var fb = !!(typeof mapState !== 'undefined' && mapState.forceBoss), before = fb && mapState.mobs ? mapState.mobs.slice() : null;
      var r = oSpawn.apply(this, arguments);
      try { if (fb) (mapState.mobs || []).forEach(function (m, i) { if (m && m !== before[i] && m.boss) m._dbRing = true; }); } catch (e) {}   // 帶隨從一起出來的王（例：西瑪 ×3）都算
      return r;
    };
  }

  // ── 出場與流血 ──
  var dots = [], lastEntry = {};
  var classify = function (m) {
    if (!m || m._afkFinal || m._afkApostle) return null;
    if (m._rbBoss) return m._rbSwarmCopy ? null : 'region';
    if (!m.boss) return null;
    if (m._dbRing) return 'ring';
    if (inDungeon()) return 'dungeon';
    return 'normal';
  };
  var entrance = function (m, kind) {
    var e = ENTRY[kind], t = tk();
    if (lastEntry[kind] != null && t - lastEntry[kind] < ENTRY_CD && t >= lastEntry[kind]) return;
    lastEntry[kind] = t;
    pctCur(e.pct);
    log(tag(e.n + '出場', '#f43f5e') + esc(m.n) + ' 的威壓席捲全場——全隊受到目前 HP ' + Math.round(e.pct * 100) + '% 的傷害，並持續流血。');
    dots.push({ left: e.dot[1], next: t + e.dot[0], iv: e.dot[0], pct: e.dot[2], map: mapState.current, n: e.n });
    if (kind === 'ring') {
      var cnt = 0;
      (mapState.mobs || []).forEach(function (o) {
        if (!o || o === m || o._dead || !(o.curHp > 0) || o.boss) return;   // 11-02 02:56：頭目不吃這 1 秒反彈（同場多隻死亡騎士時，挨打不死的頭目反彈會秒殺）
        var w = o._reflectWall; if (w && w.block && t <= (w.until || 0)) return;   // 已經有免疫屏障的不蓋掉
        o._reflectWall = { kind: 'all', until: t + 10, afkDb: true }; cnt++;
      });
      if (cnt) log(tag('反彈', '#a78bfa') + '場上其他 ' + cnt + ' 隻怪物得到 1 秒的物理與魔法反彈。');
    }
    if (kind === 'region' && m._rbSwarm) {
      pctCur(SWARM_PCT);
      log(tag('霸主群', '#fcd34d') + '霸主們齊聲咆哮——全隊再受到目前 HP ' + Math.round(SWARM_PCT * 100) + '% 的傷害！');
    }
  };
  var tickDots = function () {
    var t = tk(), cur = mapState.current;
    for (var i = dots.length - 1; i >= 0; i--) {
      var d = dots[i];
      if (d.map !== cur) { dots.splice(i, 1); continue; }   // 換地圖就停
      if (t < d.next) continue;
      pctCur(d.pct); d.left--; d.next = t + d.iv;
      if (d.left <= 0) dots.splice(i, 1);
    }
  };

  // ── 副本王的招式 ──
  var keepBuff = function (k) { var skd = DB.skills[k]; return k === 'sk_charm' || k === 'taming' || k === 'poly' || !!(skd && skd.summon); };
  var setSt = function (who, key, n, mob) { var B = W.AFK_RELIC_DEFENSE_BRIDGE; if (B && B.setStatus) B.setStatus(who, key, n, mob); else { who.statuses = who.statuses || {}; who.statuses[key] = n; } };
  var massStun = function (m) {
    var p = P(), hit = 0;
    chars().forEach(function (c) {
      var res = false;
      var forced = typeof W.__afkShockResist === 'function' ? W.__afkShockResist(c, m) : null;   // 頭目的衝擊之暈必中（afk-balance1101）：只看免疫
      if (forced !== null) res = forced;
      else try { res = c === p ? (typeof playerStatusResisted === 'function' && playerStatusResisted('stun', m)) : (typeof allyStatusResisted === 'function' && allyStatusResisted(c, 'stun', m)); } catch (e) {}
      if (!res) { setSt(c, 'stun', SK.stunDur, m); hit++; }
    });
    log(tag('群體衝擊之暈', '#f97316') + esc(m.n) + ' 重擊大地——' + hit + ' 名角色暈眩了 ' + (SK.stunDur / 10) + ' 秒。');
  };
  var cancel = function (m) {
    var p = P();
    chars().forEach(function (c) {
      if (!c.buffs) return;
      var kept = {}; for (var k in c.buffs) if (keepBuff(k)) kept[k] = c.buffs[k];
      c.buffs = kept;
      try { if (c === p) { if (typeof calcStats === 'function') calcStats(); } else if (typeof _allyLevelRecompute === 'function') _allyLevelRecompute(c); } catch (e) {}
    });
    log(tag('相消術', '#38bdf8') + esc(m.n) + ' 施放相消術，驅散了全隊的增益狀態！');
    try { if (!S().ff && typeof updateUI === 'function') updateUI(); } catch (e) {}
  };
  var nameOf = function (c) { return c === P() ? '你' : '協力·' + (c._allyName || '傭兵'); };
  var pain = function (m) {
    var cs = chars(); if (!cs.length) return;
    var c = cs[Math.floor(Math.random() * cs.length)];
    try { Object.defineProperty(m, '_dbPain', { value: { who: c, until: tk() + SK.painDur }, writable: true, configurable: true, enumerable: false }); } catch (e) { m._dbPain = { who: c, until: tk() + SK.painDur }; }   // 11-11：不能進存檔（who 是角色本身，會變成循環參照，整個存檔失敗）
    log(tag('疼痛的歡愉', '#e879f9') + esc(m.n) + ' 對' + nameOf(c) + '施放疼痛的歡愉——10 秒內' + nameOf(c) + '下一次打它的傷害 25% 會反彈回去（反彈一次就消失）！');
  };
  var drainMp = function (m) {
    var sum = 0;
    // Ping 11-15：MP 不夠吸的部分改扣 HP（照比例：缺幾 % 的最大 MP 就扣幾 % 的最大 HP；沒有 MP 的人扣最大 HP 5%）；最少留 1 HP，不會因此倒下
    var p = P(), hpSum = 0;
    chars().forEach(function (c) {
      var mx = Number(c.mmp) || 0, cur = Number(c.mp) || 0, want = Math.floor(mx * SK.mpPct), d = Math.min(cur, want);
      if (d > 0) { c.mp = cur - d; sum += d; }
      var shortPct = mx > 0 ? (want > 0 ? (want - d) / mx : 0) : SK.mpPct;
      if (shortPct > 0) {
        var mhp = Math.max(1, Number(c.mhp) || 1), cut = Math.max(1, Math.floor(mhp * shortPct));
        if (c === p) { var h0 = Number(p.hp) || 1; p.hp = Math.max(1, h0 - cut); hpSum += h0 - p.hp; }
        else { var a0 = Number(c.curHp) || 1; c.curHp = Math.max(1, a0 - cut); hpSum += a0 - c.curHp; }
      }
    });
    log(tag('吸魔', '#818cf8') + esc(m.n) + ' 吸走了全隊最大 MP 的 5%（共 ' + sum + ' 點）' + (hpSum > 0 ? '；MP 不夠的人改被吸走 HP（共 ' + hpSum + ' 點）' : '') + '。');
  };
  var resCut = 0, resMap = null, resIdle = 0;
  var applyResPlayer = function () { try { if (typeof recomputeStats === 'function') recomputeStats(); else if (typeof calcStats === 'function') calcStats(); } catch (e) {} };
  var shredRes = function (m) {
    if (resCut >= SK.resMax) return;
    resCut = Math.min(SK.resMax, resCut + SK.resStep); resMap = mapState.current;
    applyResPlayer(); syncAllyRes();
    log(tag('蝕抗', '#94a3b8') + esc(m.n) + ' 侵蝕了全隊的五屬性抗性 −' + SK.resStep + '（目前 −' + resCut + '，最多 −' + SK.resMax + '）。');
  };
  var clearRes = function () { if (!resCut) return; resCut = 0; resMap = null; applyResPlayer(); syncAllyRes(); };
  var syncAllyRes = function () {
    var p = P(); if (!p) return;
    GiranPartyView.combatAllies(p).forEach(function (a) {
      if (!a || !a.d) return;
      var ap = a._afkDbRes;
      if (!ap || ap.d !== a.d || ap.rn !== a._recompN) ap = { amt: 0 };   // 能力重建過＝之前扣的已經不在了
      var want = resCut, diff = want - ap.amt;
      if (diff) RES_KEYS.forEach(function (k) { a.d[k] = (Number(a.d[k]) || 0) - diff; });
      a._afkDbRes = { amt: want, d: a.d, rn: a._recompN };
    });
  };
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oRe.apply(this, arguments);
      try { var p = P(); if (p && p.d && resCut > 0) RES_KEYS.forEach(function (k) { p.d[k] = (Number(p.d[k]) || 0) - resCut; }); } catch (e) {}
      return r;
    };
    try { recomputeStats = W.recomputeStats; } catch (e) {}
  }
  var bossSkills = function (m) {
    var t = tk(), s = m._dbSk;
    if (!s) s = m._dbSk = { stun: t + 80, cancel: t + 150, pain: t + 50, mp: t + SK.mp, res: t + SK.res };
    if (W.__afkHalted && W.__afkHalted(m)) { for (var k in s) s[k]++; return; }   // 被暈／凍住時招式往後延
    if (t >= s.stun) { s.stun = t + SK.stun; massStun(m); }
    if (t >= s.cancel) { s.cancel = t + SK.cancel; cancel(m); }
    if (t >= s.pain) { s.pain = t + SK.pain; pain(m); }
    if (t >= s.mp) { s.mp = t + SK.mp; drainMp(m); }
    if (t >= s.res) { s.res = t + SK.res; shredRes(m); }
  };

  // 疼痛的歡愉：那名角色打這隻王的傷害（最後結算之後）50% 反彈給他自己
  var painLogAt = 0;
  var hookPain = function () {
    var C = W.AFK_CARD_COMBAT; if (!C || typeof C.damage !== 'function' || C.__afkDreamBoss) return;
    var oD = C.damage;
    C.damage = function (actor, target, amount, opt) {
      var r = oD.apply(this, arguments);
      try {
        var pn = target && target._dbPain;
        if (pn && r > 0 && actor && actor === pn.who && tk() <= pn.until && !(opt && opt.origin === 'reflection') && on()) {
          target._dbPain = null;   // 只反彈一下就消失（玩家 2026-10-31 00:47）
          var d = Math.max(1, Math.floor(r * SK.painRf)), L = W.__afkLore;
          if (L && L.boss && L.boss.hurt) { if (W.__afkPetTank && W.__afkPetTank.noTank) W.__afkPetTank.noTank(function () { L.boss.hurt(actor, d); }); else L.boss.hurt(actor, d); }   // 反彈不由寵物頑強抵抗分擔（afk-pettank.js）
          else if (actor === P()) { actor.hp -= d; if (actor.hp <= 0 && typeof killPlayer === 'function') killPlayer(); }
          else { actor.curHp -= d; if (actor.curHp <= 0) { actor.curHp = 0; actor._downed = true; actor._reviveCd = 150; } }
          var now = Date.now(); if (now - painLogAt > 1000) { painLogAt = now; log(tag('疼痛的歡愉', '#e879f9') + nameOf(actor) + '的攻擊被反彈了 ' + d + ' 點傷害。'); }
        }
      } catch (e) {}
      return r;
    };
    C.__afkDreamBoss = true;
  };
  hookPain();

  // ── 副本侵蝕 ──
  var DRAIN = { base: 0.01, step: 0.01, per: 600, finalFlat: 0.01 }, drain = { map: null, t0: 0, lv: 0 };   // finalFlat：一轉女神固定每秒 1%、不遞增（2026-11-01 19:16）
  var FINAL_MAP = 'afk_final_sea';
  var drainZone = function () {
    var key = (typeof mapState !== 'undefined' && mapState.current) || '';
    if (key === FINAL_MAP) return !!(S()._afkFinal && S()._afkFinalNovice);   // 一轉女神
    if (key === 'rift_battle' || S().prideClimb) return false;
    return inDungeon();
  };
  var drainStep = function () {
    var key = mapState.current, t = tk();
    if (!drainZone()) { drain.map = null; return; }
    if (drain.map !== key) { drain.map = key; drain.t0 = t; drain.lv = 0; return; }
    // 玩家 2026-10-31 01:56：只在王在場時扣；王倒下（場上沒有活著的王）就重置，下一隻王從 1% 重新算
    var bossUp = (mapState.mobs || []).some(function (m) { return m && m.boss && !m._dead && m.curHp > 0; });
    if (!bossUp) { drain.t0 = t; drain.lv = 0; return; }
    var el = t - drain.t0; if (el <= 0 || el % 10 !== 0) return;
    var fin = key === FINAL_MAP && DRAIN.finalFlat != null;   // 一轉女神：遞增的侵蝕讓 11 分鐘左右必定全滅，打不到 10 分鐘以上的仗——改成固定
    var lv = fin ? 0 : Math.floor(el / DRAIN.per), pct = fin ? DRAIN.finalFlat : DRAIN.base + DRAIN.step * lv, p = P();
    if (lv !== drain.lv || el === 10) { drain.lv = lv; log(tag('副本侵蝕', '#a855f7') + '夢域在副本裡蔓延——全隊每秒失去最大 HP 與 MP 的 ' + Math.round(pct * 100) + '%' + (fin ? '。' : '（每過 1 分鐘 +1%）。')); }
    chars().forEach(function (c) {
      var mh = Number(c === p ? c.mhp : c.mhp) || 0, mm = Number(c.mmp) || 0;
      if (mm > 0) c.mp = Math.max(0, (Number(c.mp) || 0) - Math.floor(mm * pct));
      var d = Math.max(1, Math.floor(mh * pct));
      if (c === p) { p.hp -= d; W.__afkDrainHit = (Number(W.__afkDrainHit) || 0) + d; if (p.hp <= 0 && !p.dead && typeof killPlayer === 'function') killPlayer(); }   // __afkDrainHit：聖十字之盾只擋一半（afk-castle-guards）
      else { c.curHp = (Number(c.curHp) || 0) - d; if (c.curHp <= 0) { c.curHp = 0; c._downed = true; c._reviveCd = 150; } }
    });
    try { if (!S().ff && typeof updateUI === 'function') updateUI(); } catch (e) {}
  };

  // ── 每個 tick ──
  var lastMap = null;
  var step = function () {
    var cur = (typeof mapState !== 'undefined' && mapState.current) || '';
    if (cur !== lastMap) { lastMap = cur; dots.length = 0; lastEntry = {}; }
    if (!on()) { dots.length = 0; clearRes(); drain.map = null; return; }
    if (typeof W.__afkGraceOn === 'function' && W.__afkGraceOn()) return;   // 開場保護中（afk-bossrules）：出場傷害、侵蝕延後
    drainStep();
    var dgBossAlive = false;
    (mapState.mobs || []).forEach(function (m) {
      if (!m || m._dead || !(m.curHp > 0)) return;
      if (!m._dbSeen) { m._dbSeen = true; var k = classify(m); m._dbKind = k; if (k && (typeof W.__afkBossRankOk !== 'function' || W.__afkBossRankOk(m))) entrance(m, k); }   // 多王：只有第一隻放（afk-bossrules）
      if (m._dbKind === 'dungeon') { dgBossAlive = true; bossSkills(m); }
    });
    tickDots();
    if (resCut) {
      if (resMap !== cur) clearRes();
      else if (!dgBossAlive) { if (++resIdle >= 50) { resIdle = 0; clearRes(); } }
      else { resIdle = 0; if (tk() % 10 === 0) syncAllyRes(); }
    }
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () { var t0 = tk(), r = oTick.apply(this, arguments); if (tk() !== t0) { try { step(); } catch (e) { console.warn('[AFK-dreamboss] tick', e); } } return r; };
  }

  W.__afkDreamBoss = { on: on, ENTRY: ENTRY, SWARM: SWARM, SWARM_PCT: SWARM_PCT, SK: SK, step: step, everyone: everyone, pctCur: pctCur, inDungeon: inDungeon, classify: classify, entrance: entrance,
    resCut: function () { return resCut; }, dots: function () { return dots.slice(); }, _reset: function () { dots.length = 0; lastEntry = {}; clearRes(); drain.map = null; }, DRAIN: DRAIN, drainZone: drainZone, _drain: drainStep };
})();

}catch(e){try{console.error("[pack] afk-dreamboss.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-revive.js */
/* ============================================================================
 * afk-revive.js — 復活規則（玩家 2026-10-30 20:43；外掛開關 revivefix，預設開）
 *
 *   一、復活卷軸讓自己原地復活：HP 100%（原本 1～200）。返生術照原本。
 *       （夢域鏡轉生後「吸走 MP 10%」的代價照 afk-dreamcost。）
 *   二、席琳夢域鏡：自己原地復活（返生術、復活卷軸）同一張地圖最多 3 次；換地圖重算（重新整理不重算）。用完只能回村復活。
 *   經典模式不套用。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'revivefix', name: '復活規則（卷軸 HP 100%、夢域鏡自己復活 3 次）', group: '遊戲玩法', seal: true,
    desc: '復活卷軸讓自己原地復活時 HP 回滿；席琳夢域鏡裡同一張地圖最多自己原地復活 3 次（換地圖重算）' });
  var on = function () { try { return (!T || T.enabled('revivefix')) && !!(player && player.cls && !player.classicMode); } catch (e) { return false; } };
  var dream = function () { try { if (W.__afkDreamHell && W.__afkDreamHell.on) return !!W.__afkDreamHell.on(); return !!(player.sherineDream && player.sherineMad); } catch (e) { return false; } };
  var LIMIT = 3;
  // 次數記在角色身上（存進存檔）：重新整理不會重算，換地圖才重算（2026-10-30 QA：原本重新整理就又有 3 次）
  var cur = function () { var p = player, m = (typeof mapState !== 'undefined' && mapState.current) || ''; var rec = p._afkRevive; if (!rec || typeof rec !== 'object') rec = p._afkRevive = { map: m, n: 0 }; if (rec.map !== m) { rec.map = m; rec.n = 0; } return rec; };
  var blocked = function () { return on() && dream() && cur().n >= LIMIT; };
  var scrolls = function () { return (player.inv || []).reduce(function (s, i) { return s + (i && i.id === 'scroll_revive' ? Math.max(0,Number(i.cnt??1)||0) : 0); }, 0); };
  if (typeof W.reviveInPlace === 'function') {
    var oRIP = W.reviveInPlace;
    W.reviveInPlace = function () {
      if (blocked()) {
        try { if (player.dead && typeof logSys === 'function') logSys('<span class="text-red-400">席琳夢域鏡裡，這張地圖你已經自己復活 ' + LIMIT + ' 次了——只能回村復活。</span>'); } catch (e) {}
        return;
      }
      var wasDead = player.dead, sc0 = scrolls(), r = oRIP.apply(this, arguments);
      try {
        if (on() && wasDead && !player.dead) {
          if (dream()) { cur().n++; if (typeof logSys === 'function') logSys('<span class="text-amber-300">夢域鏡自己復活：這張地圖已用 ' + cur().n + '／' + LIMIT + ' 次。</span>'); }
          if (scrolls() < sc0 && player.hp < player.mhp) { player.hp = player.mhp; try { updateUI(); } catch (e) {} }   // 復活卷軸：HP 回滿
        }
      } catch (e) {}
      return r;
    };
    try { reviveInPlace = W.reviveInPlace; } catch (e) {}
  }
  if (typeof W.updateReviveInPlaceBtn === 'function') {
    var oBtn = W.updateReviveInPlaceBtn;
    W.updateReviveInPlaceBtn = function () {
      var r = oBtn.apply(this, arguments);
      try { if (blocked()) { var b = document.getElementById('btn-revive-inplace'); if (b) b.classList.add('hidden'); } } catch (e) {}
      return r;
    };
    try { updateReviveInPlaceBtn = W.updateReviveInPlaceBtn; } catch (e) {}
  }
  W.__afkRevive = { LIMIT: LIMIT, used: function () { return cur().n; }, blocked: blocked, _reset: function () { try { player._afkRevive = null; } catch (e) {} } };
})();

}catch(e){try{console.error("[pack] afk-revive.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-bossrules.js */
/* ============================================================================
 * afk-bossrules.js — 頭目開場規則（玩家 2026-10-30 22:21；外掛開關 bossrules，預設開）
 *
 *   一、開場保護：進入要消耗鑰匙或道具的頭目房／副本（軍王之室、純頭目房、四龍巢穴、謀叛者的低語、哈汀的時空、異界祭壇、
 *       闇龍、時空裂痕、暗夢星迴、最終決戰）的前 2 秒，你與傭兵無敵（受到的傷害全部退回、不會倒下），
 *       避免一進場就被異常秒殺。夢域鏡的出場衝擊等全體傷害延到保護結束後才發動。
 *   二、場上同時兩隻以上的王：只有最早出場的那一隻會放「全隊扣 % 血」的招式（夢域鏡王登場的衝擊、夢域鏡頭目出場傷害與流血），
 *       第二、第三隻不放。例外：你是二轉角色、或是用傳送控制戒指找來的王。
 *   三、煙霧（玩家 2026-10-31 00:47；一般、席琳、瘋狂、夢域鏡都算，經典模式不算）：軍王之室、四龍、謀叛者的低語、哈汀的時空、異界祭壇、
 *       闇龍、時空裂痕、暗夢星迴、最終決戰——場上有王時每 80 秒放一次，必中，你與傭兵所有命中 −50%，3 秒。
 *       王被暈眩（或冰凍、石化等不能行動）時放不出來，等能動了再放。
 *   四、蝕抗（同上）：軍王之室、四龍、時空裂痕、暗夢星迴、最終決戰（含一轉女神）——進場超過 10 分鐘起，
 *       每 30 秒吸走你與傭兵的四屬性抗性（火、水、風、地）各 50，最多 500；離開就恢復。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'bossrules', name: '頭目開場規則（開場 2 秒無敵、多王只有第一隻放全體 % 傷害）', group: '遊戲玩法', seal: true,
    desc: '進入要消耗鑰匙或道具的頭目房、副本時前 2 秒無敵；場上同時兩隻以上的王時，只有最早出場的那隻會放全隊扣 % 血的招式（二轉角色、傳送控制戒指的王例外）；副本的王每 80 秒放煙霧（命中 −50% 3 秒），打超過 10 分鐘開始吸四屬性抗性' });
  var on = function () { try { return (!T || T.enabled('bossrules')) && !!(player && player.cls && !player.classicMode); } catch (e) { return false; } };
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var tk = function () { return Number(S().ticks) || 0; };

  // ── 一、開場保護 ──
  var GRACE = 20, PLUGIN_DG = { afk_traitor_whisper: 1, afk_hardin_time: 1, afk_giltas_altar: 1, afk_flame_depth: 1, afk_halpas_nest: 1, afk_final_sea: 1, rift_battle: 1 };
  var keyMap = function (key) {
    if (!key || /^town_/.test(key)) return false;
    if (PLUGIN_DG[key]) return true;
    if (typeof KING_ROOMS !== 'undefined' && KING_ROOMS[key]) return true;
    if (typeof PURE_BOSS_MAPS !== 'undefined' && PURE_BOSS_MAPS.indexOf(key) >= 0) return true;
    if (typeof ANTHARAS_AREA_BOSS !== 'undefined' && ANTHARAS_AREA_BOSS[key]) return true;
    return !!S().dreamStar;
  };
  var until = -1, lastMap = null;
  var graceOn = function () { return until > 0 && on() && tk() <= until; };
  W.__afkGraceOn = graceOn;
  var snap = function () { var p = P(); if (!p) return null; return { p: p.hp, a: GiranPartyView.combatAllies(p).map(function (a) { return a ? [a, a.curHp, !!a._downed] : null; }) }; };
  var restore = function (s) {
    var p = P(); if (!p || !s) return;
    if ((p.hp || 0) < s.p) p.hp = s.p;
    s.a.forEach(function (x) { if (!x) return; var a = x[0]; if ((a.curHp || 0) < x[1]) a.curHp = x[1]; if (!x[2] && a._downed && a.curHp > 0) { a._downed = false; a._reviveCd = 0; } });
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () {
      var cur = (typeof mapState !== 'undefined' && mapState.current) || '';
      if (cur !== lastMap) { lastMap = cur; if (on() && keyMap(cur)) { until = tk() + GRACE; try { if (!S().ff && typeof logCombat === 'function') logCombat('<span class="text-sky-300 font-bold">【開場保護】</span>2 秒內你與傭兵不會受到傷害。', 'magic'); } catch (e) {} } }
      var g = graceOn(), s0 = g ? snap() : null;
      try { return oTick.apply(this, arguments); }
      finally { if (g) { try { restore(s0); } catch (e) {} } }
    };
  }
  var installKill = function () {
    var oKill = W.killPlayer; if (typeof oKill !== 'function' || oKill.__afkGrace) return;
    W.killPlayer = function () {
      try { var p = P(); if (p && graceOn() && (p.hp || 0) <= 0) { p.hp = Math.max(1, Math.floor((p.mhp || 1) * 0.5)); return; } } catch (e) {}
      return oKill.apply(this, arguments);
    };
    W.killPlayer.__afkGrace = true;
  };
  if (document.readyState === 'complete') setTimeout(installKill, 60); else W.addEventListener('load', function () { setTimeout(installKill, 60); });   // 在城堡護衛（禁衛軍代死）之後包，最外層先擋

  // ── 二、多王：只有第一隻放全體 % 傷害 ──
  W.__afkBossRankOk = function (m) {
    if (!on() || !m) return true;
    var p = P(); if (p && (p.rebirth || 0) >= 2) return true;
    if (m._dbRing || (typeof mapState !== 'undefined' && mapState._afkRingBoss)) return true;
    var bs = ((typeof mapState !== 'undefined' && mapState.mobs) || []).filter(function (x) { return x && x.boss && !x._dead && x.curHp > 0 && x.race !== '血盟' && x.race !== '建築'; });
    if (bs.length < 2) return true;
    bs.sort(function (a, b) { return (Number(a._born) || 0) - (Number(b._born) || 0); });
    return bs[0] === m;
  };
  // ── 三、煙霧 ──
  var DRAGON_MAP = { antaras_lair: 1, fafurion_lair: 1, valakas_lair: 1 };
  var KING4 = { king_baranka_room: 1, law_king_room: 1, necro_king_room: 1, assassin_king_room: 1 };   // 軍王之室（底比斯、提卡爾不算）
  var isKing = function (k) { return !!KING4[k]; };
  var isDragon = function (k) { return !!DRAGON_MAP[k] || (typeof ANTHARAS_AREA_BOSS !== 'undefined' && !!ANTHARAS_AREA_BOSS[k]); };
  var SMOKE_PLUGIN = { afk_traitor_whisper: 1, afk_hardin_time: 1, afk_giltas_altar: 1, afk_halpas_nest: 1 };
  var smokeZone = function (k) { return isKing(k) || isDragon(k) || !!SMOKE_PLUGIN[k] || k === 'rift_battle' || k === 'afk_final_sea' || !!S().dreamStar; };
  var resZone = function (k) { return isKing(k) || isDragon(k) || k === 'rift_battle' || k === 'afk_final_sea' || !!S().dreamStar; };
  var SMOKE = { iv: 800, dur: 30, k: 0.5 }, HITS = ['meleeHit', 'rangedHit', 'magicHit'];
  var RES = { after: 6000, iv: 300, step: 50, max: 500 }, RES4 = ['resFire', 'resWater', 'resWind', 'resEarth'];
  var zone = { map: null, t0: 0, smokeAt: 0, resAt: 0, res: 0 };
  var chars = function () { var p = P(); if (!p || p.dead) return []; return [p].concat(GiranPartyView.combatAllies(p).filter(function (a) { return a && !a._downed && (a.curHp || 0) > 0; })); };
  var smokeOn = function (x) { return !!(x && x._afkSmoke2 && tk() <= x._afkSmoke2); };
  var recompute = function () { try { if (typeof recomputeStats === 'function') recomputeStats(); } catch (e) {} };
  var castSmoke = function (m) {
    var until = tk() + SMOKE.dur;
    chars().forEach(function (x) {
      if (x._afkSmokeUntil && tk() <= x._afkSmokeUntil) return;   // 一轉女神自己的煙霧還在：不重複算
      x._afkSmoke2 = until;
      if (x === P()) return;
      if (x.d && !(x._afkSmoke2Save && x._afkSmoke2Save.d === x.d)) { var sv = { d: x.d }; HITS.forEach(function (k) { sv[k] = Number(x.d[k]) || 0; x.d[k] = sv[k] > 0 ? Math.floor(sv[k] * (1 - SMOKE.k)) : sv[k]; }); x._afkSmoke2Save = sv; }
    });
    recompute();
    try { if (!S().ff && typeof logCombat === 'function') logCombat('<span class="font-bold" style="color:#94a3b8">【煙霧】</span>' + (m && m.n ? m.n : '頭目') + ' 吐出濃煙——你與傭兵所有命中 −50%（3 秒）。', 'enemy'); } catch (e) {}
  };
  var smokeEnd = function () {
    var p = P(); if (!p) return;
    if (p._afkSmoke2 && tk() > p._afkSmoke2) { p._afkSmoke2 = 0; recompute(); }
    GiranPartyView.combatAllies(p).forEach(function (x) { if (!x || !x._afkSmoke2Save || smokeOn(x)) return; var sv = x._afkSmoke2Save; x._afkSmoke2Save = null; x._afkSmoke2 = 0; if (x.d === sv.d) HITS.forEach(function (k) { x.d[k] = sv[k]; }); });
  };
  var applyResAlly = function () {
    var p = P(); if (!p) return;
    GiranPartyView.combatAllies(p).forEach(function (a) {
      if (!a || !a.d) return;
      var ap = a._afkRes4; if (!ap || ap.d !== a.d || ap.rn !== a._recompN) ap = { amt: 0 };
      var diff = zone.res - ap.amt; if (diff) RES4.forEach(function (k) { a.d[k] = (Number(a.d[k]) || 0) - diff; });
      a._afkRes4 = { amt: zone.res, d: a.d, rn: a._recompN };
    });
  };
  if (typeof W.recomputeStats === 'function') {
    var oRe = W.recomputeStats;
    W.recomputeStats = function () {
      var r = oRe.apply(this, arguments);
      try {
        var p = P(); if (p && p.d) {
          if (smokeOn(p)) HITS.forEach(function (k) { var v = Number(p.d[k]) || 0; if (v > 0) p.d[k] = Math.floor(v * (1 - SMOKE.k)); });
          if (zone.res > 0) RES4.forEach(function (k) { p.d[k] = (Number(p.d[k]) || 0) - zone.res; });
        }
      } catch (e) {}
      return r;
    };
    try { recomputeStats = W.recomputeStats; } catch (e) {}
  }
  var halted = function (m) { try { if (W.__afkHalted && W.__afkHalted(m)) return true; var st = m && m.st; return !!(st && (st.stun > 0 || st.freeze > 0 || st.stone > 0 || st.sleep > 0 || st.paralyze > 0)); } catch (e) { return false; } };
  var zoneStep = function () {
    var key = (typeof mapState !== 'undefined' && mapState.current) || '', t = tk();
    if (zone.map !== key) {
      var hadRes = zone.res > 0;
      zone = { map: key, t0: t, smokeAt: t + SMOKE.iv, resAt: t + RES.after, res: 0 };
      if (hadRes) { recompute(); applyResAlly(); }
    }
    smokeEnd();
    if (!on() && zone.res > 0) { zone.res = 0; recompute(); applyResAlly(); }
    if (!on() || graceOn()) { zone.smokeAt++; zone.resAt++; return; }
    var finalNovice = key === 'afk_final_sea' && !!S()._afkFinalNovice;   // 一轉女神本來就有 60 秒的煙霧（10 秒），不再疊這一個
    if (smokeZone(key) && !finalNovice && t >= zone.smokeAt) {
      var bs = ((typeof mapState !== 'undefined' && mapState.mobs) || []).filter(function (x) { return x && x.boss && !x._dead && x.curHp > 0; });
      var caster = bs.filter(function (x) { return !halted(x); })[0];
      if (caster) { zone.smokeAt = t + SMOKE.iv; castSmoke(caster); }
      else zone.smokeAt = t + 10;   // 沒有王、或王都被暈住：等一下再試
    }
    if (resZone(key) && t >= zone.resAt && zone.res < RES.max) {
      zone.resAt = t + RES.iv; zone.res = Math.min(RES.max, zone.res + RES.step);
      recompute(); applyResAlly();
      try { if (!S().ff && typeof logCombat === 'function') logCombat('<span class="font-bold" style="color:#94a3b8">【蝕抗】</span>戰鬥拖太久，四屬性抗性被吸走了 ' + RES.step + '（目前 −' + zone.res + '，最多 −' + RES.max + '）。', 'enemy'); } catch (e) {}
    } else if (zone.res > 0 && t % 10 === 0) applyResAlly();
  };
  if (typeof W.tick === 'function') {
    var oTick2 = W.tick;
    W.tick = function () { var t0 = tk(), r = oTick2.apply(this, arguments); if (tk() !== t0) { try { zoneStep(); } catch (e) {} } return r; };
  }

  W.__afkBossRules = { zoneStep: zoneStep, zone: function () { return zone; }, SMOKE: SMOKE, RES: RES, smokeZone: smokeZone, resZone: resZone, GRACE: GRACE, keyMap: keyMap, graceOn: graceOn, until: function () { return until; }, _set: function (t) { until = t; } };
})();

}catch(e){try{console.error("[pack] afk-bossrules.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-fix1030.js */
/* ============================================================================
 * afk-fix1030.js — 2026-10-30 第二輪實玩 QA 的修正（外掛開關 fix1030，預設開）
 *
 *   一、攻城塔／城門 0 血卻沒結算（玩家回報「打死卻沒辦法解除攻城狀態」）：
 *       最後一擊跟你倒下同時發生（反彈把你打死）時，核心先 return、沒呼叫 killMob；你倒下期間 tick 也不跑，
 *       回村後存下的塔血是 0，又被當成「沒有紀錄」滿血重生。→ 每個 tick 檢查：攻城建築 0 血就照常結算
 *       （你活著＝killMob；你倒下＝直接算攻破）。另外任何 0 血卻沒死的怪（遺物特效的追加傷害沒呼叫 killMob）也補結算。
 *   二、時空裂痕：入口視窗進場後關掉；已經在裂痕裡不能再按一次重開（原本會再扣龜裂之核、計時歸零）。
 *       裂痕裡不再抽到「白目玩家」樣板怪（沒套名字與外觀，圖示 404）。
 *   三、最終決戰：進場後關掉席琳的對話視窗（手機會整個蓋住戰鬥畫面與復活鈕）；不印「遺忘之島途中」；
 *       中途重新整理被留在死亡之海時送回村莊；改名後的「席琳夢境／幻影／伴身 死亡女神 席琳」沿用本來的動畫與圖示。
 *   四、手機寬度關掉「手機版面」時，村莊的日誌會蓋住地圖與 NPC → 進遊戲時提示可以一鍵開回來。
 *   五、攻城戰敗 30 分鐘鎖住期間，攻城選單的宣戰按鈕直接停用並寫明原因。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'fix1030', name: '修正：攻城 0 血結算、裂痕／最終決戰視窗', group: '系統與其他', seal: true,
    desc: '攻城塔或城門 0 血卻沒結算、時空裂痕重複進場、最終決戰視窗蓋住畫面、中途重新整理留在死亡之海等問題的修正' });
  if (T && !T.enabled('fix1030')) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var S = function () { return (typeof state !== 'undefined' && state) ? state : {}; };
  var sys = function (h) { try { if (typeof logSys === 'function') logSys(h); } catch (e) {} };
  var closeNpc = function () { try { if (typeof closeNpcInteraction === 'function') closeNpcInteraction(); } catch (e) {} };

  // ── 一、0 血結算 ──
  var sweep = function () {
    var p = P(); if (!p || typeof mapState === 'undefined' || !mapState.mobs) return;
    var sg = p.siege;
    mapState.mobs.forEach(function (m, i) {
      if (!m || m._dead || !(m.curHp <= 0) || m._afkNoSweep) return;
      if (!p.dead) { try { killMob(i); } catch (e) {} return; }
      if (sg && sg.active && m.siegeEnemy && typeof siegeCityCfg === 'function') {   // 你倒下時：建築直接算攻破
        var c = siegeCityCfg(); m._dead = true; mapState.mobs[i] = null;
        if (m.n === c.tower && !sg.towerKilled) { sg.towerKilled = true; try { endSiege('win'); } catch (e) {} }
        else if (m.n === c.gate && !sg.gateKilled) { sg.gateKilled = true; sys('🏰 <span class="text-yellow-300 font-bold">' + c.gate + '已被攻破！</span>' + c.innerName + '已開啟。'); }
      }
    });
  };
  if (typeof W.tick === 'function') {
    var oTick = W.tick;
    W.tick = function () { var t0 = S().ticks, r = oTick.apply(this, arguments); try { if (!S().ff && (S().ticks !== t0 || (P() && P().dead))) sweep(); } catch (e) {} return r; };
  }
  // 存下的塔／城門血量是 0 → 不要當成沒有紀錄（核心只在 >0 時沿用）：直接算攻破
  if (typeof W.saveSiegeBossHp === 'function') {
    var oSave = W.saveSiegeBossHp;
    W.saveSiegeBossHp = function () { try { sweep(); } catch (e) {} return oSave.apply(this, arguments); };
  }

  // ── 二、時空裂痕 ──
  if (typeof W.enterRift === 'function') {
    var oRift = W.enterRift;
    W.enterRift = function () {
      if (S().riftRun) { sys('<span class="text-amber-300">你已經在時空裂痕裡了。</span>'); closeNpc(); return; }
      var r = oRift.apply(this, arguments);
      if (S().riftRun) closeNpc();
      return r;
    };
    try { enterRift = W.enterRift; } catch (e) {}
  }
  if (typeof W.pickRiftMob === 'function') {
    var oPick = W.pickRiftMob;
    W.pickRiftMob = function () {
      for (var k = 0; k < 12; k++) { var id = oPick.apply(this, arguments), m = id && DB.mobs[id]; if (!m || !(m.trollPlayer || m.race === '玩家')) return id; }
      return null;
    };
    try { pickRiftMob = W.pickRiftMob; } catch (e) {}
  }

  // ── 三、最終決戰 ──
  var FB = W.__afkFinalBoss;
  if (typeof W.afkFinalEnter === 'function') {
    var oFE = W.afkFinalEnter;
    W.afkFinalEnter = function () {
      var oLog = W.logSys, r;
      if (typeof oLog === 'function') W.logSys = function (h) { if (String(h).indexOf('遺忘之島途中') >= 0) return; return oLog.apply(this, arguments); };
      try { r = oFE.apply(this, arguments); } finally { if (typeof oLog === 'function') W.logSys = oLog; }
      if (S()._afkFinal) closeNpc();
      return r;
    };
  }
  if (typeof W.loadGame === 'function') {
    var oLoad = W.loadGame;
    W.loadGame = function () {
      var r = oLoad.apply(this, arguments);
      setTimeout(function () {
        try {
          var map = FB && FB.MAP;
          if (map && P() && typeof mapState !== 'undefined' && mapState.current === map && !S()._afkFinal) {
            var home = typeof getHomeTown === 'function' ? getHomeTown() : 'town_silver_knight';
            setMapSelectors(home); changeMap(true);
            sys('<span class="text-slate-300">死亡之海的門已經關上了，你被送回了村莊。</span>');
          }
        } catch (e) {}
      }, 2500);
      return r;
    };
    try { loadGame = W.loadGame; } catch (e) {}
  }
  try {   // 改名後的頭目沿用本來的動畫與圖示
    if (FB && FB.TIER && typeof MOB_ANIM_ALIAS !== 'undefined') {
      var get = function (n) { try { return (0, eval)(n); } catch (e) { return null; } };
      var SETS = ['MOB_ANIM_NAMES', 'MOB_ANIM_BAKED_SHADOW', 'MOB_SHADOW_TINT', 'MOB_ANIM_BIG', 'MOB_ANIM_SMALL', 'MOB_ANIM_SPRITE_SHADOW', 'MOB_ANIM_WEAPON_FX', 'MOB_ANIM_WEAPON_FX2', 'MOB_ANIM_8DIR'].map(get);
      var OBJS = ['MOB_ANIM_SKILL_FX', 'MOB_YLIFT', 'MOB_ANIM_DEATH_FX', 'BOSS_ENTRANCE_FX', 'MOB_HURT_SFX', 'MOB_KILL_SFX', 'MOB_ATTACK_SFX'].map(get);
      var src = FB.BOSS_NAME;
      Object.keys(FB.TIER).forEach(function (k) {
        var nm = FB.TIER[k].n + ' ' + src;
        if (MOB_ANIM_ALIAS[src] && !MOB_ANIM_ALIAS[nm]) MOB_ANIM_ALIAS[nm] = MOB_ANIM_ALIAS[src];
        SETS.forEach(function (s) { if (s && s.has && s.has(src)) s.add(nm); });
        OBJS.forEach(function (o) { if (o && o[src] != null && o[nm] == null) o[nm] = o[src]; });
      });
    }
  } catch (e) {}

  // ── 四、手機寬度關掉手機版面 ──
  var mobileHint = false;
  var hint = function () {
    try {
      if (mobileHint || !T || T.enabled('mobile') || W.innerWidth > 640) return;
      var gs = document.getElementById('game-screen'); if (!gs || gs.classList.contains('hidden')) return;
      mobileHint = true;
      var d = document.createElement('div'); d.id = 'afk-mobile-hint';
      d.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#1e293b;border:1px solid #38bdf8;border-radius:10px;padding:10px 12px;color:#e2e8f0;font-size:14px;box-shadow:0 6px 20px rgba(0,0,0,.6)';
      d.innerHTML = '目前的畫面寬度建議開啟「手機版面」，否則村莊的日誌會蓋住地圖與 NPC。<div style="margin-top:8px;display:flex;gap:8px;justify-content:flex-end"><button type="button" data-x="no" style="padding:6px 12px;border-radius:8px;background:#334155;color:#e2e8f0;border:0">先不要</button><button type="button" data-x="yes" style="padding:6px 12px;border-radius:8px;background:#0ea5e9;color:#04263a;font-weight:700;border:0">開啟並重新整理</button></div>';
      d.addEventListener('click', function (e) { var b = e.target.closest('[data-x]'); if (!b) return; if (b.getAttribute('data-x') === 'yes') { try { T.set('mobile', true); if (typeof saveGame === 'function') saveGame(); } catch (er) {} location.reload(); } else d.remove(); });
      document.body.appendChild(d);
    } catch (e) {}
  };
  setInterval(hint, 3000);

  // ── 五、戰敗鎖住期間停用宣戰按鈕 ──
  if (typeof W.openSiegeSelect === 'function') {
    var oOSS = W.openSiegeSelect;
    W.openSiegeSelect = function () {
      var r = oOSS.apply(this, arguments);
      try {
        var L = W.__afkSiegeLose; if (!L || !(L.left() > 0)) return r;
        setTimeout(function () {
          document.querySelectorAll('button[onclick*="startSiege"],button[onclick*="openPreparation"],button[onclick*="siegeV2"],[data-siege-city]').forEach(function (b) { b.disabled = true; b.style.opacity = '.5'; b.title = L.text(); });
          var host = document.getElementById('interaction-content') || document.body, n = document.getElementById('afk-siege-lock-note');
          if (!n && host) { n = document.createElement('div'); n.id = 'afk-siege-lock-note'; n.className = 'text-red-300 text-sm font-bold p-2'; n.textContent = '⛔ ' + L.text(); host.insertBefore(n, host.firstChild); }
        }, 0);
      } catch (e) {}
      return r;
    };
  }
  W.__afkFix1030 = { sweep: sweep };
})();

}catch(e){try{console.error("[pack] afk-fix1030.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-arrowsmith.js */
/* ============================================================================
 * afk-arrowsmith.js — 箭矢工匠「門蘇」（歐瑞村莊；玩家 2026-10-30 16:27；外掛開關 arrowsmith，預設開；經典模式看不到）
 *
 *   屬性箭矢（火／水／風／地，每種都用對應的「X之淨化石」）：
 *     X靈的箭              ＝ 淨化石 50＋金幣 50 萬                → 1,000 支
 *     X靈的黃金箭          ＝ 淨化石 50＋黃金 50＋金幣 100 萬        → 500 支
 *     X靈的奧裡哈魯根箭    ＝ 淨化石 50＋奧里哈魯根 50＋金幣 100 萬  → 500 支
 *     X靈的黑色米索莉箭    ＝ 淨化石 50＋黑色米索莉 50＋金幣 100 萬  → 500 支（原作已有的道具）
 *   箭矢袋（一袋 10,000 支，0.7 組材料）：
 *     X靈的箭袋            ＝（淨化石 50＋50 萬）×7       ＝ 淨化石 350＋金幣 350 萬
 *     X靈的黃金箭袋…       ＝（淨化石 50＋材料 50＋100 萬）×14 ＝ 淨化石 700＋材料 700＋金幣 1,400 萬
 *   箭的數值：X靈的箭 傷害 8／7；黃金 9／9；奧裡哈魯根 12／12（對不死追加）；黑色米索莉 11／15；全部命中時追加該屬性傷害 +3（同原作的屬性箭）。
 *   奧裡哈魯根箭（原作已有，2026-11-01 新增）＝奧里哈魯根 50＋金幣 50 萬 → 500 支；奧裡哈魯根箭袋（一萬支）＝×14。
 *   介面（2026-11-01）：改用核心的通用製作清單（跟其他製作 NPC 一樣），上面一排分頁切換奧裡哈魯根箭／火／水／風／地。
 *   幸運的箭：只能打怪掉落（門蘇不做）。
 *   箭的消耗順序：裝備中的箭 → 背包裡「同一種」箭 → 打開同一種箭的箭矢袋（自動，一次 10,000 支）→ 背包裡其他箭（核心）→ 自動購買銀箭（核心，有勾才會）。
 *   箭矢袋也可以手動打開。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES, L = W.__afkLore;
  if (T && T.register) T.register({ id: 'arrowsmith', name: '箭矢工匠 門蘇（歐瑞村莊）', group: '遊戲內容',
    desc: '用屬性淨化石製作屬性箭矢與一萬支的箭矢袋；箭用完時自動打開同一種箭的箭矢袋' });
  var on = function () { return !T || T.enabled('arrowsmith'); };
  if (!L || typeof DB === 'undefined' || !DB.items || !DB.towns) return;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = L.esc, sys = L.sys;

  var ELE = [['fire', '火', 'ttmi_14526'], ['water', '水', 'ttmi_14527'], ['wind', '風', 'ttmi_14528'], ['earth', '地', 'ttmi_14529']];
  var BM = { water: 'ttmi_14118', wind: 'ttmi_14119', earth: 'ttmi_14120', fire: 'ttmi_14121' };   // 原作已有的屬性黑色米索莉箭
  var icon = function (id, fb) { var d = DB.items[id]; try { return d ? (d.img || getIconUrl(d)) : fb; } catch (e) { return fb; } };
  var TIERS = [
    { k: 'plain', label: '屬性箭', n: '靈的箭', dmgS: 8, dmgL: 7, mat: null, out: 1000, gold: 500000, stones: 50, bagMul: 7, img: 'assets/icons/weapons/銀箭.png' },
    { k: 'gold', label: '屬性黃金箭', n: '靈的黃金箭', dmgS: 9, dmgL: 9, mat: 'ttmi_1041', out: 500, gold: 1000000, stones: 50, matCnt: 50, bagMul: 14, imgFrom: 'ttmi_1368' },
    { k: 'ori', label: '屬性奧裡哈魯根箭', n: '靈的奧裡哈魯根箭', dmgS: 12, dmgL: 12, unBonus: true, mat: 'new_item_173', out: 500, gold: 1000000, stones: 50, matCnt: 50, bagMul: 14, imgFrom: 'ttmi_1375' },
    { k: 'bm', label: '屬性黑色米索莉箭', n: '靈的黑色米索莉箭', mat: 'mat_black_mithril', out: 500, gold: 1000000, stones: 50, matCnt: 50, bagMul: 14, existing: true }
  ];
  var BAG_CNT = 10000, BAG_IMG = 'assets/icons/weapons/改造便利箭筒.png';
  var arrowId = function (t, ele) { return t.existing ? BM[ele] : 'afk_arw_' + (t.k === 'plain' ? '' : t.k + '_') + ele; };
  var bagId = function (t, ele) { return 'afk_arwbag_' + t.k + '_' + ele; };
  var BAG_OF = {}, ARROW_BAG = {};
  ELE.forEach(function (e) {
    TIERS.forEach(function (t) {
      var aid = arrowId(t, e[0]);
      if (!t.existing) {
        L.addItem(aid, { n: e[1] + t.n, type: 'wpn', isArrow: true, dmgS: t.dmgS, dmgL: t.dmgL, hit: 0, safe: 0, noEnhance: true, req: 'all', p: t.k === 'plain' ? 50 : 100,
          unBonus: !!t.unBonus || undefined, onHitEleDmg: { ele: e[0], dmg: 3, rate: 100 }, c: 'text-sky-200', img: t.img || icon(t.imgFrom, 'assets/icons/weapons/箭.png'),
          d: '箭矢工匠門蘇用' + DB.items[e[2]].n + '做的箭。命中時追加' + e[1] + '屬性傷害 +3' + (t.unBonus ? '，對不死系追加傷害' : '') + '。' });
        try { if (typeof ITEM_WEIGHTS !== 'undefined' && ITEM_WEIGHTS[e[1] + t.n] == null) ITEM_WEIGHTS[e[1] + t.n] = 0.05; } catch (er) {}
      }
      var bid = bagId(t, e[0]), an = DB.items[aid] ? DB.items[aid].n : e[1] + t.n;
      L.addItem(bid, { n: an + '袋', type: 'misc', eff: 'afk_arrowbag', afkArrowBag: aid, p: 0, req: 'all', c: 'text-sky-300', img: BAG_IMG,
        d: '裝著 ' + BAG_CNT.toLocaleString() + ' 支「' + an + '」的箭矢袋。打開（使用）就會拿到箭；身上的' + an + '用完時也會自動打開。' });
      try { if (typeof ITEM_WEIGHTS !== 'undefined' && ITEM_WEIGHTS[an + '袋'] == null) ITEM_WEIGHTS[an + '袋'] = 20; } catch (er) {}
      BAG_OF[bid] = aid; ARROW_BAG[aid] = bid;
    });
  });

  // ── 背包工具 ──
  var have = function (id) { var p = P(); if (!p) return 0; if (id === 'gold') return Number(p.gold) || 0; return (p.inv || []).reduce(function (s, it) { return s + (it && it.id === id && !it.lock ? (Number(it.cnt) || 1) : 0); }, 0); };
  var take = function (id, n) {
    var p = P(); if (id === 'gold') { p.gold -= n; return; }
    for (var i = p.inv.length - 1; i >= 0 && n > 0; i--) {
      var it = p.inv[i]; if (!it || it.id !== id || it.lock) continue;
      var c = Number(it.cnt) || 1, use = Math.min(c, n); n -= use;
      if (c - use > 0) it.cnt = c - use; else p.inv.splice(i, 1);
    }
  };
  // 一筆配方（N 次）的需求
  var needOf = function (t, ele, kind, times) {
    var mul = kind === 'bag' ? t.bagMul : 1, stone = ELE.filter(function (e) { return e[0] === ele; })[0][2], out = [];
    out.push([stone, t.stones * mul * times]);
    if (t.mat) out.push([t.mat, t.matCnt * mul * times]);
    out.push(['gold', t.gold * mul * times]);
    return out;
  };
  var canMake = function (t, ele, kind) { var n = Infinity; needOf(t, ele, kind, 1).forEach(function (q) { n = Math.min(n, Math.floor(have(q[0]) / q[1])); }); return Math.max(0, n === Infinity ? 0 : n); };
  var make = function (tk, ele, kind, times) {
    var p = P(); if (!p) return { ok: false, msg: '請先進入遊戲' };
    if (!on()) return { ok: false, msg: '門蘇今天不開工' };
    if (p.classicMode) return { ok: false, msg: '經典模式不開放' };
    var t = TIERS.filter(function (x) { return x.k === tk; })[0]; if (!t || !ARROW_BAG[arrowId(t, ele)]) return { ok: false, msg: '沒有這種箭' };
    times = Math.max(1, Math.floor(Number(times) || 1));
    var need = needOf(t, ele, kind, times), lack = need.filter(function (q) { return have(q[0]) < q[1]; })[0];
    if (lack) return { ok: false, msg: (lack[0] === 'gold' ? '金幣' : (DB.items[lack[0]] || {}).n) + '不足（要 ' + lack[1].toLocaleString() + '，身上 ' + have(lack[0]).toLocaleString() + '）' };
    need.forEach(function (q) { take(q[0], q[1]); });
    var aid = arrowId(t, ele), got = kind === 'bag' ? bagId(t, ele) : aid, cnt = kind === 'bag' ? times : t.out * times;
    gainItem(got, cnt, true, true);
    sys('<span class="text-sky-300">門蘇替你做好了「' + esc(DB.items[got].n) + '」×' + cnt.toLocaleString() + '。</span>');
    try { renderTabs(); updateUI(); saveGame(); } catch (e) {}
    return { ok: true, id: got, cnt: cnt };
  };

  // ── 箭矢袋：手動打開、箭用完自動打開 ──
  var openBag = function (it, silent) {
    var p = P(), aid = it && BAG_OF[it.id]; if (!p || !aid) return false;
    if ((Number(it.cnt) || 1) > 1) it.cnt = (Number(it.cnt) || 1) - 1; else p.inv.splice(p.inv.indexOf(it), 1);
    gainItem(aid, BAG_CNT, true, true);
    if (!silent) sys('<span class="text-sky-300">打開「' + esc(DB.items[it.id] ? DB.items[it.id].n : '箭矢袋') + '」：' + esc(DB.items[aid].n) + ' ×' + BAG_CNT.toLocaleString() + '。</span>');
    return true;
  };
  if (typeof W.useItem === 'function') {
    var oUse = W.useItem;
    W.useItem = function (uid) {
      var p = P(), it = p && (p.inv || []).find(function (x) { return x && x.uid === uid; });
      if (it && BAG_OF[it.id] && !it.lock) {
        openBag(it);
        try { renderTabs(); updateUI(); saveGame(); if (typeof closeModal === 'function') closeModal(); } catch (e) {}
        return;
      }
      return oUse.apply(this, arguments);
    };
  }
  var stats = { refillSame: 0, bagOpened: 0 };
  if (typeof W.consumeArrow === 'function') {
    var oArrow = W.consumeArrow;
    W.consumeArrow = function () {
      var p = P();
      try {
        if (p && p.eq) {
          var cur = p.eq.arrow;
          if (cur && cur.cnt > 0) p._afkLastArrow = cur.id;
          else if (p._afkLastArrow) {
            var last = p._afkLastArrow;
            var same = (p.inv || []).find(function (x) { return x && x.id === last && !x.lock; });   // 1) 背包裡同一種箭
            if (same) { equipItem(same); stats.refillSame++; }
            else if (on() && ARROW_BAG[last]) {                                                       // 2) 同一種箭的箭矢袋
              var bag = (p.inv || []).find(function (x) { return x && x.id === ARROW_BAG[last] && !x.lock; });
              if (bag && openBag(bag, true)) {
                var fresh = p.inv.find(function (x) { return x && x.id === last; });
                if (fresh) { equipItem(fresh); stats.bagOpened++; if (typeof logSys === 'function') logSys('<span class="text-sky-300">箭用完了，自動打開「' + esc(DB.items[bag.id] ? DB.items[bag.id].n : '箭矢袋') + '」補上 ' + BAG_CNT.toLocaleString() + ' 支。</span>'); }
              }
            }
          }
        }
      } catch (e) {}
      return oArrow.apply(this, arguments);   // 3) 其他箭、自動購買：照核心
    };
  }

  // ── 介面（2026-11-01：玩家「箭矢工匠介面優化，看起來跟其他 NPC 接近」）──
  //   改用核心的通用製作清單（renderUniversalCraft：圖示、名稱顏色、需求數量綠／紅、數量格＋製作＋全部、成品能力），
  //   上面一排分頁切換「奧裡哈魯根箭」與火／水／風／地四種屬性箭。配方放在 CRAFT_RECIPES[門蘇]，切分頁就換內容。
  //   2026-11-01 新增：一般的「奧裡哈魯根箭」（原作已有的道具）＝奧里哈魯根 50＋金幣 50 萬 → 500 支；整袋（一萬支）＝×14。
  var ORI_MAT = 'new_item_173';
  var ORI_ARROW = (function () {
    if (DB.items.ttmi_1375 && DB.items.ttmi_1375.isArrow) return 'ttmi_1375';
    var hit = Object.keys(DB.items).filter(function (id) { var d = DB.items[id]; return d && d.isArrow && d.n === '奧裡哈魯根箭'; })[0];
    return hit || null;
  })();
  var ORI_BAG = 'afk_arwbag_ori0', ORI = { out: 500, mat: 50, gold: 500000, bagMul: 14 };
  if (ORI_ARROW && DB.items[ORI_MAT]) {
    L.addItem(ORI_BAG, { n: DB.items[ORI_ARROW].n + '袋', type: 'misc', eff: 'afk_arrowbag', afkArrowBag: ORI_ARROW, p: 0, req: 'all', c: 'text-sky-300', img: BAG_IMG,
      d: '裝著 ' + BAG_CNT.toLocaleString() + ' 支「' + DB.items[ORI_ARROW].n + '」的箭矢袋。打開（使用）就會拿到箭；身上的' + DB.items[ORI_ARROW].n + '用完時也會自動打開。' });
    try { if (typeof ITEM_WEIGHTS !== 'undefined' && ITEM_WEIGHTS[DB.items[ORI_BAG].n] == null) ITEM_WEIGHTS[DB.items[ORI_BAG].n] = 20; } catch (er) {}
    BAG_OF[ORI_BAG] = ORI_ARROW; ARROW_BAG[ORI_ARROW] = ORI_BAG;
  }
  var NPC_ID = 'npc_afk_mensu', NPC_N = '門蘇';
  L.addNpc('town_oren', { id: NPC_ID, n: NPC_N, title: '箭矢工匠', type: 'craft', classicHide: true,
    d: '歐瑞村莊的箭矢工匠，能把屬性淨化石鍛進箭頭裡，也替遠行的弓手把箭整袋裝好。' }, '1768', [16, 46]);
  var TABS = [['ori', '奧裡哈魯根箭']].concat(ELE.map(function (e) { return [e[0], e[1] + '屬性箭']; }));
  var ui = { tab: ORI_ARROW ? 'ori' : 'fire' };
  var recipesOf = function (tab) {
    var out = [];
    if (tab === 'ori') {
      if (!ORI_ARROW) return out;
      out.push({ result: ORI_ARROW, yield: ORI.out, req: [{ id: ORI_MAT, cnt: ORI.mat }, { id: 'gold', cnt: ORI.gold }] });
      out.push({ result: ORI_BAG, yield: 1, req: [{ id: ORI_MAT, cnt: ORI.mat * ORI.bagMul }, { id: 'gold', cnt: ORI.gold * ORI.bagMul }] });
      return out;
    }
    TIERS.forEach(function (t) {
      var aid = arrowId(t, tab); if (!DB.items[aid]) return;
      ['arrow', 'bag'].forEach(function (kind) {
        out.push({ result: kind === 'bag' ? bagId(t, tab) : aid, yield: kind === 'bag' ? 1 : t.out, req: needOf(t, tab, kind, 1).map(function (q) { return { id: q[0], cnt: q[1] }; }) });
      });
    });
    return out;
  };
  var RECIPES = [];
  var setTab = function (tab) { ui.tab = tab; RECIPES.length = 0; recipesOf(tab).forEach(function (r) { RECIPES.push(r); }); };
  try { if (typeof CRAFT_RECIPES !== 'undefined') { CRAFT_RECIPES[NPC_ID] = RECIPES; setTab(ui.tab); } } catch (e) {}
  var CSS_ID = 'afk-mensu-css';
  var css = function () {
    if (document.getElementById(CSS_ID)) return;
    var st = document.createElement('style'); st.id = CSS_ID;
    st.textContent = '#afk-mensu-head{margin-bottom:10px}#afk-mensu-head .ms-say{color:#cbd5e1;font-size:14px;line-height:1.6;margin-bottom:8px}'
      + '#afk-mensu-head .ms-tabs{display:flex;flex-wrap:wrap;gap:6px}'
      + '#afk-mensu-head .ms-tab{padding:6px 12px;font-size:14px;font-weight:700;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#cbd5e1}'
      + '#afk-mensu-head .ms-tab.on{background:linear-gradient(180deg,#0e7490,#0c4a6e) !important;border-color:#38bdf8 !important;color:#ecfeff !important;box-shadow:0 0 0 1px #38bdf8 inset,0 0 8px rgba(56,189,248,.45) !important}'
      + '#afk-mensu-foot{margin-top:6px;font-size:12px;color:#94a3b8;line-height:1.6}';
    document.head.appendChild(st);
  };
  var oUni = W.renderUniversalCraft;
  if (typeof oUni === 'function') {
    W.renderUniversalCraft = function (div, npcId) {
      if (npcId !== NPC_ID || !div) return oUni.apply(this, arguments);
      var p = P();
      if (!p || p.classicMode || !on()) { div.innerHTML = '<div class="text-sm text-slate-300">「抱歉，我的工房今天不開。」</div>'; return; }
      css();
      if (!RECIPES.length) setTab(ui.tab);
      div.innerHTML = '<div id="afk-mensu"><div id="afk-mensu-head"><div class="ms-say">「奧里哈魯根打成的箭頭對不死的東西特別有效；淨化石的力量鍛進箭頭，射出去就帶著元素。要整袋的話，一袋一萬支，算你七折。幸運的箭？那個我做不出來，只能從怪物身上找。」</div>'
        + '<div class="ms-tabs">' + TABS.filter(function (t) { return t[0] !== 'ori' || ORI_ARROW; }).map(function (t) { return '<button type="button" class="btn ms-tab' + (t[0] === ui.tab ? ' on' : '') + '" data-ms="tab:' + t[0] + '">' + esc(t[1]) + '</button>'; }).join('') + '</div></div>'
        + '<div id="afk-mensu-list"></div>'
        + '<div id="afk-mensu-foot">箭用完時的順序：裝備中的箭 → 背包裡同一種箭 → 自動打開同一種箭的箭矢袋 → 背包裡其他的箭 → 自動購買銀箭（有勾才會）。</div></div>';
      oUni.call(this, div.querySelector('#afk-mensu-list'), NPC_ID);
      var head = div.querySelector('#afk-mensu-head');
      head.onclick = function (ev) {
        var b = ev.target.closest('[data-ms]'); if (!b) return;
        var v = b.getAttribute('data-ms').split(':');
        if (v[0] === 'tab') { setTab(v[1]); W.renderUniversalCraft(div, NPC_ID); }
      };
    };
    try { (0, eval)('renderUniversalCraft = window.renderUniversalCraft'); } catch (e) {}
  }
  var render = function (div) { if (div) W.renderUniversalCraft(div, NPC_ID); };
  if (typeof W.interactNPC === 'function') {
    var oNpc = W.interactNPC;
    W.interactNPC = function (npcId) {
      var r = oNpc.apply(this, arguments);
      try { if (npcId === NPC_ID) { var div = document.getElementById('interaction-content'); if (div && !div.querySelector('#afk-mensu')) { div.onclick = null; render(div); } } } catch (e) { console.warn('[AFK-arrowsmith] ui', e); }
      return r;
    };
  }
  W.__afkArrowSmith = { ORI_ARROW: ORI_ARROW, ORI_BAG: ORI_BAG, setTab: setTab, recipes: function () { return RECIPES.slice(); }, ELE: ELE, TIERS: TIERS, BAG_CNT: BAG_CNT, NPC_ID: NPC_ID, arrowId: arrowId, bagId: bagId, needOf: needOf, make: make, have: have, openBag: openBag, render: render, stats: function () { return Object.assign({}, stats); } };
})();

}catch(e){try{console.error("[pack] afk-arrowsmith.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-radio.js */
/* ============================================================================
 * afk-radio.js — 📻 電台：登入畫面的音樂可以自選（玩家 2026-10-30 17:00；外掛開關 radio，預設開）
 *
 *   位置：首頁左上角「🎚️ 外掛」按鈕旁邊（跟它一樣，只在首頁／選角顯示，進遊戲就藏起來）。
 *   選項：原本的登入音樂（預設）／電台歌曲（玩家 2026-10-30 17:24 提供的音檔 → assets/bgm/radio_title.mp3，
 *         原檔是 AAC，轉成 128 kbps MP3，1 分 52 秒、1.8 MB）。選擇存在這台電腦的瀏覽器裡。
 *   播放交給遊戲本身的背景音樂系統：登入畫面（標題）換成這首，循環播放、淡入淡出、音量與「背景音樂」開關都照原本設定；
 *   進創角或進遊戲就換回遊戲的曲子。
 *   （17:00 版本原本用 YouTube 嵌入播放器，17:24 改用玩家提供的音檔，不再連 YouTube。）
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'radio', name: '電台（登入畫面音樂自選）', group: '遊戲介面',
    desc: '首頁「外掛」按鈕旁的電台：登入畫面要聽原本的音樂，還是電台歌曲' });
  var on = function () { return !T || T.enabled('radio'); };
  var SCENE = 'afk_radio', FILE = 'radio_title', KEY = 'afk_radio_choice';
  var CH = [{ id: 'orig', n: '原本的登入音樂', ic: '🎵' }, { id: 'song', n: '電台歌曲', ic: '📻' }];
  var choice = function () { try { var v = localStorage.getItem(KEY); return (v === 'song' || v === 'yt') ? 'song' : 'orig'; } catch (e) { return 'orig'; } };   // 'yt'＝17:00 版本存的選擇，沿用
  var setChoice = function (v) { try { localStorage.setItem(KEY, v); } catch (e) {} };
  var cfgOn = function () { try { return !(typeof _bgmCfg !== 'undefined' && _bgmCfg && _bgmCfg.on === false); } catch (e) { return true; } };
  var inGame = function () { var gs = document.getElementById('game-screen'); return !!(gs && !gs.classList.contains('hidden')); };
  var standalone = function () { try { return !!new URLSearchParams(location.search).get('view'); } catch (e) { return false; } };

  // ── 登記曲目，讓核心的背景音樂系統來播 ──
  try {
    if (typeof BGM_TRACKS !== 'undefined' && BGM_TRACKS) BGM_TRACKS[SCENE] = FILE;   // 核心初始化時會一起預解析網址
    if (typeof _bgmInited !== 'undefined' && _bgmInited && typeof _bgmResolve === 'function') _bgmResolve(SCENE, FILE);
  } catch (e) {}
  var oDetect = W._bgmDetectScene;
  if (typeof oDetect === 'function') {
    W._bgmDetectScene = function () {
      var s = oDetect.apply(this, arguments);
      return (s === 'title' && on() && choice() === 'song') ? SCENE : s;
    };
  }
  var refresh = function () { try { if (typeof _bgmUrl !== 'undefined' && !_bgmUrl[SCENE] && typeof _bgmResolve === 'function') _bgmResolve(SCENE, FILE); _bgmScene = null; if (typeof _bgmTick === 'function') _bgmTick(); } catch (e) {} };

  // ── 按鈕與選單（外掛按鈕旁邊）──
  var css = function () {
    if (document.getElementById('afk-radio-css')) return;
    var st = document.createElement('style'); st.id = 'afk-radio-css';
    st.textContent = '#afk-radio-btn{position:fixed;z-index:100001;background:rgba(15,23,42,.92);border:1px solid #64748b;color:#e2e8f0;border-radius:8px;padding:4px 9px;font-size:14px;font-weight:700;line-height:1.35;cursor:pointer}'
      + '#afk-radio-menu{position:fixed;z-index:100002;background:#0f172a;border:1px solid #475569;border-radius:8px;padding:6px;min-width:220px;box-shadow:0 8px 24px rgba(0,0,0,.5)}'
      + '#afk-radio-menu button{display:block;width:100%;text-align:left;padding:6px 8px;border-radius:6px;color:#e2e8f0;font-size:14px;background:transparent;border:0;cursor:pointer}'
      + '#afk-radio-menu button:hover{background:#1e293b}#afk-radio-menu button.on{background:#1d4ed8}'
      + '#afk-radio-menu small{display:block;color:#94a3b8;font-size:11px;padding:4px 8px 0}';
    document.head.appendChild(st);
  };
  var menuLayer = null, outsideListener = null;
  var dismissMenu = function () { menuLayer = null; var m = document.getElementById('afk-radio-menu'); if (m && m.parentNode) m.parentNode.removeChild(m); if (outsideListener) { document.removeEventListener('click', outsideListener, true); outsideListener = null; } };
  var closeMenu = function () { if (menuLayer && W.AFK_UI) W.AFK_UI.closeLayer(menuLayer); else dismissMenu(); };
  var pick = function (v) { setChoice(v === 'song' ? 'song' : 'orig'); closeMenu(); refresh(); };
  var openMenu = function (btn) {
    css(); if (document.getElementById('afk-radio-menu')) { closeMenu(); return; }
    var m = document.createElement('div'); m.id = 'afk-radio-menu';
    var cur = choice(), r = btn.getBoundingClientRect();
    m.style.left = r.left + 'px'; m.style.top = (r.bottom + 4) + 'px';
    m.innerHTML = CH.map(function (c) { return '<button type="button" data-v="' + c.id + '" class="' + (c.id === cur ? 'on' : '') + '">' + c.ic + ' ' + c.n + (c.id === cur ? '　✓' : '') + '</button>'; }).join('')
      + '<small>只在登入畫面播放；音量跟「背景音樂」設定一樣。' + (cfgOn() ? '' : '<br>（背景音樂目前關著，兩種都不會播）') + '</small><button type="button" data-radio-close>關閉</button>';
    m.addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (b) pick(b.getAttribute('data-v')); });
    document.body.appendChild(m);
    m.querySelector('[data-radio-close]').addEventListener('click', closeMenu);
    if (W.AFK_UI && W.AFK_UI.openLayer) menuLayer = W.AFK_UI.openLayer(dismissMenu);
    setTimeout(function () { if (!m.isConnected) return; outsideListener = function (e) { if (!e.target.closest('#afk-radio-menu,#afk-radio-btn')) closeMenu(); }; document.addEventListener('click', outsideListener, true); }, 0);
  };
  var placeBtn = function () {
    var b = document.getElementById('afk-radio-btn');
    if (!on()) { if (b && b.parentNode) b.parentNode.removeChild(b); return; }
    if (!document.body) return;
    if (!b) { css(); b = document.createElement('button'); b.id = 'afk-radio-btn'; b.type = 'button'; b.textContent = '📻 電台'; b.title = '登入畫面的音樂'; b.addEventListener('click', function () { openMenu(b); }); document.body.appendChild(b); }
    var e = document.getElementById('afk-toggles-entry');
    var hide = inGame() || standalone() || (e && e.style.display === 'none');
    b.style.display = hide ? 'none' : '';
    if (hide) { if (!document.getElementById('afk-radio-menu')?.classList.contains('lm-surface')) closeMenu(); return; }
    if (e) { var r = e.getBoundingClientRect(); b.style.left = (r.right + 6) + 'px'; b.style.top = r.top + 'px'; }
    else { b.style.left = '90px'; b.style.top = '6px'; }
  };
  var boot = function () { placeBtn(); setInterval(function () { if (!document.hidden) placeBtn(); }, 1000); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  W.__afkRadio = { SCENE: SCENE, FILE: FILE, choice: choice, pick: pick, close: closeMenu, sync: placeBtn };
})();

}catch(e){try{console.error("[pack] afk-radio.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-special-collection.js */
/* ============================================================================
 * afk-special-collection.js — 收藏面板第 6 本「特殊收藏」（玩家 2026-10-30）
 *
 *   把散在各處的紀錄集中在一本：
 *     🌍 世界事件：克特的追殺令、五個世界事件、幽靈船（遇到、打倒次數）
 *     👑 地區霸主：十五個地區的霸主（打倒次數、霸主的證明）
 *     📜 劇情：主線與支線劇情（紅獅之誓、知識與背叛、闇龍的低語…）、職業專屬劇情、亞丁的陰影（目前職業的進度）
 *     📋 任務：各等級的職業試煉（目前職業）
 *     🏹 冒險者等級：魔物獵人模式（冒險者等級、完成的委託、冒險者套裝）
 *   只讀現有紀錄，不改任何數值；目前不給收藏加成。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var QC = function (p) { return (typeof questCls === 'function') ? questCls(p) : (p && p.cls); };   // 11-16：覺醒職業照本職的任務線
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var stOf = function (p, key) { try { return typeof trialQStateFor === 'function' ? trialQStateFor(p, key) : ((p.trialQ || {})[key] || 0); } catch (e) { return 0; } };
  var CLS_N = { royal: '王族', knight: '騎士', mage: '法師', elf: '妖精', dark: '黑暗妖精', dragon: '龍騎士', illusion: '幻術士', warrior: '戰士' };

  // ── 各區資料 ──
  var worldRows = function (p) {
    var rows = [];
    var K = W.__afkKurtHunt;
    if (K) { var ks = p.afkKurtStats || {}; rows.push({ icon: '⚔', n: '克特的追殺令', met: ks.met || 0, kills: ks.kills || 0 }); }
    var E = W.__afkWorldEvents;
    if (E) { var es = (p.afkWe && p.afkWe.stats) || {}; E.IDS.forEach(function (id) { var e = E.EV[id], s = es[id] || {}; rows.push({ icon: e.badge.split(' ')[0], n: e.n, met: s.met || 0, kills: s.kills || 0 }); }); }
    var G = W.__afkGhostShip;
    if (G) { var gs = p.afkGs || {}; rows.push({ icon: '⛵', n: '幽靈船出航', met: gs.rides || 0, kills: gs.captains || 0, killN: '幽靈船長' }); }
    return rows;
  };
  var bossRows = function (p) {
    var B = W.__afkRegionBoss; if (!B) return [];
    var st = (p.afkRb && p.afkRb.stats) || {};
    return B.LIST.map(function (b) { var s = st[b.r] || {}; return { b: b, met: s.met || 0, kills: s.kills || 0, first: s.first || 0 }; });
  };
  var POST_T3 = { riftq: 1, evaq: 1 };   // 「吞噬天空的光」「伊娃的水」：要打贏終焉第三階層才能接
  var storyGroups = function (p, forGate) {
    var out = [], L = W.__afkLore;
    if (L && L.lines) Object.keys(L.lines).forEach(function (id) {
      var line = L.lines[id];
      if (forGate && (POST_T3[id] || POST_T3[line.id])) return;
      out.push({ n: '劇情「' + line.name + '」', host: line.hostN, ch: line.chapters.map(function (c, i) { return { lv: c.lv, t: c.title, done: stOf(p, L.keyOf(line, i, QC(p))) === 2 }; }) });
    });
    var S = W.AFK_CLASS_SAGA;
    if (S && S.saga && S.saga[QC(p)]) out.push({ n: CLS_N[QC(p)] + '專屬劇情「' + S.saga[QC(p)].arc + '」', host: S.saga[QC(p)].hostN,
      ch: S.chapters.filter(function (q) { return q.cls === QC(p); }).map(function (q) { return { lv: q.lv, t: q.title, done: stOf(p, q.key) === 2 }; }) });
    var A = W.AFK_ADEN_QUESTS;
    if (A && A.quests) out.push({ n: '亞丁的陰影', host: '近衛隊長 雷歐', ch: A.quests.map(function (q) { return { lv: q.lv, t: q.title, done: stOf(p, A.keyOf(q, p)) === 2 }; }) });
    return out;
  };
  var questRows = function (p) {
    if (typeof TRIAL_Q === 'undefined') return [];
    return Object.keys(TRIAL_Q).filter(function (k) { var q = TRIAL_Q[k]; return q && q.cls === QC(p) && !q.afkLore && !q.afkSaga && !q.afkAden; })
      .map(function (k) { var q = TRIAL_Q[k]; return { lv: q.lv, npc: q.npc, rw: (q.rewards || []).map(function (id) { return DB.items[id] ? DB.items[id].n : id; }).join('、'), done: stOf(p, k) === 2, on: stOf(p, k) === 1 }; })
      .sort(function (a, b) { return a.lv - b.lv; });
  };

  // ── 畫面 ──
  var bar = function (a, b) { var pc = b ? Math.round(a / b * 100) : 0; return '<span class="afk-sc-cnt">' + a + '／' + b + '</span><span class="afk-sc-bar"><i style="width:' + pc + '%"></i></span>'; };
  var sec = function (icon, title, a, b, body, open) { return '<details class="afk-sc-sec"' + (open ? ' open' : '') + '><summary><b>' + icon + ' ' + title + '</b>' + bar(a, b) + '</summary><div class="afk-sc-body">' + body + '</div></details>'; };
  var render = function (body) {
    var p = P(); if (!p) { body.innerHTML = '<p class="text-slate-300">請先進入遊戲。</p>'; return; }
    var h = '<p class="afk-sc-note">各種挑戰、劇情與任務的紀錄。劇情與任務顯示目前角色（' + esc(CLS_N[p.cls] || p.cls) + '）的進度。</p>';
    // 世界事件
    var wr = worldRows(p);
    h += sec('🌍', '世界事件', wr.filter(function (r) { return r.kills > 0; }).length, wr.length,
      wr.length ? '<div class="afk-sc-grid">' + wr.map(function (r) { return '<div class="afk-sc-tile' + (r.kills ? ' got' : r.met ? ' met' : '') + '"><div class="afk-sc-ic">' + esc(r.icon) + '</div><b>' + esc(r.n) + '</b><small>遇到 ' + r.met + ' 次・' + (r.killN ? '打倒' + esc(r.killN) + ' ' : '打倒 ') + r.kills + ' 次</small></div>'; }).join('') + '</div>' : '<p class="afk-sc-note">世界事件目前都關閉中。</p>', true);
    // 地區霸主
    var br = bossRows(p);
    h += sec('👑', '地區霸主', br.filter(function (r) { return r.kills > 0; }).length, br.length,
      br.length ? '<div class="afk-sc-grid">' + br.map(function (r) {
        var tr = DB.items[r.b.trophyId];
        return '<div class="afk-sc-tile' + (r.kills ? ' got' : r.met ? ' met' : '') + '" title="' + esc(r.b.lore) + '"><img alt="" loading="lazy" src="' + esc(tr ? tr.img : '') + '"><b>' + esc(r.b.label) + '</b><small>' + esc(r.kills || r.met ? r.b.n : '？？？') + '</small><small>' + (r.kills ? '打倒 ' + r.kills + ' 次・' + esc(r.b.trophy) : r.met ? '遇到 ' + r.met + ' 次・尚未打倒' : '尚未遇到') + '</small></div>';
      }).join('') + '</div><p class="afk-sc-note">地區霸主在各地區的野外與地監隨機現身（Lv' + W.__afkRegionBoss.LV_MIN + ' 以上）。</p>' : '<p class="afk-sc-note">「地區霸主」目前關閉中。</p>');
    // 劇情
    var sg = storyGroups(p, !(p.afkFinalTier && p.afkFinalTier.t3 === 'win')), sd = 0, sn = 0;   // 還沒打贏終焉第三階層時，之後才開放的劇情先不列
    sg.forEach(function (g) { g.ch.forEach(function (c) { sn++; if (c.done) sd++; }); });
    h += sec('📜', '劇情', sd, sn, sg.map(function (g) {
      var d = g.ch.filter(function (c) { return c.done; }).length;
      return '<div class="afk-sc-line"><div class="afk-sc-lh"><b>' + esc(g.n) + '</b><span>' + esc(g.host || '') + '・' + d + '／' + g.ch.length + ' 章</span></div><ol>'
        + g.ch.map(function (c) { return '<li class="' + (c.done ? 'done' : '') + '">' + (c.done ? '✔ ' : '・') + 'Lv' + c.lv + ' ' + esc(c.done ? c.t : c.t) + '</li>'; }).join('') + '</ol></div>';
    }).join(''));
    // 任務
    var qr = questRows(p);
    h += sec('📋', '任務（職業試煉）', qr.filter(function (q) { return q.done; }).length, qr.length,
      '<ol class="afk-sc-q">' + qr.map(function (q) { return '<li class="' + (q.done ? 'done' : '') + '">' + (q.done ? '✔' : q.on ? '…' : '・') + ' Lv' + q.lv + ' 試煉（' + esc(q.npc) + '）<small>' + esc(q.rw) + '</small></li>'; }).join('') + '</ol>');
    // 冒險者等級
    var HU = W.__afkHunter;
    if (!HU) h += sec('🏹', '冒險者等級', 0, 0, '<p class="afk-sc-note">「魔物獵人模式」目前關閉中。</p>');
    else if (p.classicMode) h += sec('🏹', '冒險者等級', 0, 0, '<p class="afk-sc-note">經典模式不開放冒險者公會。</p>');
    else {
      var hs = HU.store(p), ri = HU.rankIdx(p), R = HU.RANKS, own = function (id) { return (p.inv || []).some(function (x) { return x && x.id === id; }) || Object.keys(p.eq || {}).some(function (k) { return p.eq[k] && p.eq[k].id === id; }); };
      var setGot = HU.SET.filter(function (x) { return own(x.id); }).length;
      h += sec('🏹', '冒險者等級', ri, R.length - 1,
        '<div class="afk-sc-grid">' + R.map(function (r, i) { return '<div class="afk-sc-tile' + (i <= ri ? ' got' : '') + '"><div class="afk-sc-ic" style="color:' + r[2] + ';font-weight:900">' + r[0] + '</div><b>' + r[0] + ' 級</b><small>' + r[1].toLocaleString() + ' 點</small></div>'; }).join('') + '</div>'
        + '<p class="afk-sc-note">目前 ' + R[ri][0] + ' 級・冒險點數 ' + (hs.pts || 0).toLocaleString() + '・完成委託 ' + (hs.done || 0) + ' 個（討伐 ' + ((hs.kinds || {}).kill || 0) + '、霸主 ' + ((hs.kinds || {}).rb || 0) + '、世界事件 ' + ((hs.kinds || {}).we || 0) + '）・冒險者套裝 ' + setGot + '／' + HU.SET.length + ' 件</p>'
        + '<p class="afk-sc-note">冒險者公會的接待員在古魯丁村莊、歐瑞村莊、海賊島村莊。</p>');
    }
    body.innerHTML = h;
  };

  // ── 完成度（給終焉第三階層的入場資格用：隊伍每個角色的特殊收藏要滿，玩家 2026-10-30 19:09）──
  //   每一區「分子＝分母」才算滿；分母是 0 的區（外掛關著、經典模式）不算。p 可以是傭兵的來源存檔（_roleReadSavePlayer）。
  var progress = function (p) {
    var out = [];
    if (!p || !p.cls) return out;
    var wr = worldRows(p); out.push({ k: 'world', n: '世界事件', a: wr.filter(function (r) { return r.kills > 0; }).length, b: wr.length });
    var br = bossRows(p); out.push({ k: 'boss', n: '地區霸主', a: br.filter(function (r) { return r.kills > 0; }).length, b: br.length });
    var sd = 0, sn = 0; storyGroups(p, true).forEach(function (g) { g.ch.forEach(function (c) { sn++; if (c.done) sd++; }); }); out.push({ k: 'story', n: '劇情', a: sd, b: sn });   // 11-19：終焉第三階層之後才能接的劇情不算（不然會卡住入場資格）
    var qr = questRows(p); out.push({ k: 'quest', n: '任務', a: qr.filter(function (q) { return q.done; }).length, b: qr.length });
    var HU = W.__afkHunter;
    if (HU && !p.classicMode) { try { out.push({ k: 'hunter', n: '冒險者等級', a: HU.rankIdx(p), b: HU.RANKS.length - 1 }); } catch (e) {} }
    return out;
  };
  var full = function (p) { var pr = progress(p); return pr.length > 0 && pr.every(function (x) { return !x.b || x.a >= x.b; }); };
  W.__afkSpecialCollection = { progress: progress, full: full, POST_T3: POST_T3 };

  var css = document.createElement('style');
  css.textContent = '.afk-sc-sec{border:1px solid #4e3526;border-radius:.4rem;background:#1b1a20;margin-bottom:10px}'
    + '.afk-sc-sec>summary{cursor:pointer;display:flex;align-items:center;gap:10px;padding:10px 12px;color:#fde68a;font-size:16px;list-style:none}'
    + '.afk-sc-sec>summary::-webkit-details-marker{display:none}.afk-sc-sec>summary b{flex:1}'
    + '.afk-sc-cnt{font-size:13px;color:#cbd5e1;font-variant-numeric:tabular-nums}.afk-sc-bar{width:80px;height:6px;border-radius:3px;background:#334155;overflow:hidden}.afk-sc-bar i{display:block;height:100%;background:#f59e0b}'
    + '.afk-sc-body{padding:4px 12px 12px}.afk-sc-note{font-size:13px;color:#a39a8e;margin:4px 0 10px}'
    + '.afk-sc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:8px}'
    + '.afk-sc-tile{border:1px solid #3f3a36;border-radius:.3rem;padding:8px;background:#211f26;opacity:.55;text-align:center}.afk-sc-tile.met{opacity:.8}.afk-sc-tile.got{opacity:1;border-color:#c9a03a;box-shadow:inset 0 0 8px rgba(234,179,8,.18)}'
    + '.afk-sc-tile img{width:36px;height:36px;margin:0 auto 4px;image-rendering:pixelated}.afk-sc-tile:not(.got) img{filter:grayscale(1)}.afk-sc-ic{font-size:22px;line-height:1.2}'
    + '.afk-sc-tile b{display:block;font-size:13px;color:#ece6dc}.afk-sc-tile small{display:block;font-size:11.5px;color:#a39a8e;line-height:1.35}.afk-sc-tile.got small{color:#fde68a}'
    + '.afk-sc-line{margin-bottom:10px}.afk-sc-lh{display:flex;justify-content:space-between;gap:8px;color:#ece6dc;font-size:14px}.afk-sc-lh span{color:#a39a8e;font-size:12.5px}'
    + '.afk-sc-line ol,.afk-sc-q{margin:4px 0 0;padding:0;list-style:none;font-size:13px;color:#8a8278}.afk-sc-line li.done,.afk-sc-q li.done{color:#86efac}'
    + '.afk-sc-q li{padding:3px 0;border-bottom:1px solid #2a2730}.afk-sc-q small{display:block;color:#a39a8e;font-size:11.5px;margin-left:1.2em}';
  document.head.appendChild(css);

  W.collectionOpenSpecial = function () {
    try { if (typeof leaveCollectionPanelForBook === 'function') leaveCollectionPanelForBook(); else if (typeof closeCollectionPanel === 'function') closeCollectionPanel(); } catch (e) {}
    var ov = document.getElementById('afk-special-book');
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'afk-special-book';
      ov.className = 'fixed inset-0 bg-black/70 flex items-center justify-center p-4'; ov.style.zIndex = '9600';
      ov.innerHTML = '<div class="w-full max-w-4xl flex flex-col bg-slate-900/95 rounded-2xl border-2 border-amber-700/60 overflow-hidden" style="max-height:calc(100dvh - 32px)">'
        + '<div class="flex items-center justify-between px-5 py-3 border-b border-slate-700 bg-gradient-to-b from-[#3a2a12] to-[#1e160b]"><h2 class="text-2xl font-bold text-amber-200">🏆 特殊收藏</h2>'
        + '<button type="button" class="btn px-3 py-1.5 bg-slate-700 hover:bg-slate-600 border-slate-500 text-slate-200 font-bold" data-close>✕</button></div>'
        + '<div data-body class="p-4 overflow-y-auto" style="overscroll-behavior:contain"></div></div>';
      var close = function () { ov.remove(); if (_h && W.AFK_NAV) { try { AFK_NAV.pop(_h); } catch (e) {} } _h = null; };
      ov.addEventListener('click', function (e) { if (e.target === ov || e.target.hasAttribute('data-close')) close(); });
      document.body.appendChild(ov);
      var _h = null;
      try { if (W.AFK_NAV && AFK_NAV.push) _h = AFK_NAV.push(function () { _h = null; ov.remove(); }); } catch (e) {}
    }
    var body = ov.querySelector('[data-body]');
    try { render(body); } catch (e) { body.innerHTML = '<p>特殊收藏載入失敗。</p>'; console.warn('[AFK-special-collection]', e); }
  };
  var addBtn = function () {
    try {
      var cp = document.querySelector('#collection-panel .flex.flex-col.gap-3');
      if (cp && !document.getElementById('afk-coll-special')) {
        var bt = document.createElement('button'); bt.id = 'afk-coll-special'; bt.type = 'button'; bt.className = 'btn py-5 text-xl font-bold';
        bt.style.cssText = 'background: linear-gradient(135deg, #451a03, #b45309); color: #fef3c7; border-color: #f59e0b;';
        bt.textContent = '🏆 特殊收藏'; bt.onclick = function () { W.collectionOpenSpecial(); };
        cp.appendChild(bt);
      }
    } catch (e) {}
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addBtn); else addBtn();
  W.AFK_SPECIAL_COLLECTION = { render: render, worldRows: worldRows, bossRows: bossRows, storyGroups: storyGroups, questRows: questRows };
})();

}catch(e){try{console.error("[pack] afk-special-collection.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-relicreroll.js */
/* ============================================================================
 * afk-relicreroll.js — 銀騎士村 艾彼迪爾：重洗遺物的第二詞綴（玩家 2026-10-29 晚）
 *
 * 第二詞綴（武器、防具 +10；飾品 +5 時隨機繼承同部位另一件遺物的特效）抽到不喜歡的，可以到這裡重洗：
 *   ‧每次消耗：任意一件 +10 遺物（背包、未上鎖、沒昇華，不能是要洗的那件）＋ 回夢水晶 1 個
 *   ‧從同部位的遺物裡重新抽一件（不會抽到原本那件、也不會抽到第三詞綴那件）
 *   ‧抽完先給你看：「保留」原本的，或「替換」成新的；決定前不能再洗同一件（材料在抽的時候就扣了）
 *   ‧強化值、昇華、至高的支配、第三詞綴與身上所有詞綴（祝福、屬性、龍的印記…）都不會動，只換第二詞綴
 * 材料：
 *   ‧回夢香塵：席琳夢域鏡（瘋狂席琳＋夢域）裡的四龍巢穴——各區頭目 2 個、最終龍 5 個，一般怪 1% 掉 1 個
 *   ‧回夢水晶：回夢香塵 20 個在艾彼迪爾那裡換 1 個
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'relicreroll', name: '艾彼迪爾：遺物第二詞綴重洗', group: '遊戲玩法',
    desc: '銀騎士村的艾彼迪爾用一件 +10 遺物＋回夢水晶重洗遺物的第二詞綴，洗完可選保留或替換；回夢香塵在席琳夢域鏡的四龍巢穴掉落，20 個換 1 個回夢水晶' });
  if (T && !T.enabled('relicreroll')) return;
  var K = W.__afkNpcKit;
  if (!K || !DB || !DB.items) { console.warn('[AFK-relicreroll] 需要 afk-npc-kit，略過'); return; }

  var NPC_ID = 'npc_epidir', NPC_N = '艾彼迪爾';
  var DUST = 'afk_reverie_incense', CRY = 'afk_reverie_crystal', COST = { dust: 20, crystal: 1, plus: 10 };
  var DROP = { boss: 2, final: 5, mob: 0.01 };
  var ITEMS = {};
  ITEMS[DUST] = { n: '回夢香塵', c: 'text-amber-200', img: 'assets/icons/items/回夢香塵.png',
    d: '四條龍在夢裡燃盡時落下的香灰，聞起來像很久以前的某個早晨。只在席琳夢域鏡的四龍巢穴掉落（各區頭目 ' + DROP.boss + ' 個、最終龍 ' + DROP.final + ' 個、一般怪 1%）。' + COST.dust + ' 個可以在銀騎士村的艾彼迪爾那裡換 1 個回夢水晶。' };
  ITEMS[CRY] = { n: '回夢水晶', c: 'text-rose-300', img: 'assets/icons/items/完整召喚球.png',
    d: '艾彼迪爾把 ' + COST.dust + ' 個回夢香塵凝成的水晶，裡面映著遺物還沒醒來時做的夢。交給銀騎士村的艾彼迪爾，加上一件 +10 遺物，就能重洗另一件遺物的第二詞綴。' };
  Object.keys(ITEMS).forEach(function (id) {
    if (DB.items[id]) return;
    var x = ITEMS[id];
    DB.items[id] = { n: x.n, type: 'etc', p: 0, c: x.c, img: x.img, noUse: true, gachaWeight: 0, d: x.d };
    try { if (typeof miscCatKey === 'function' && typeof MISC_CAT_ITEMS !== 'undefined') { var k = miscCatKey(id, DB.items[id]); if (k && MISC_CAT_ITEMS[k] && !MISC_ITEM_CAT[id]) { MISC_CAT_ITEMS[k].push(id); MISC_ITEM_CAT[id] = k; if (typeof OBTAINABLE_MISC !== 'undefined') OBTAINABLE_MISC[id] = true; } } } catch (e) {}
  });

  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var R = function () { return W.__afkRelicPlus || null; };
  var esc = K.esc;
  var uid = function () { return 'RR' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 1e9).toString(36); };
  var nm = function (id) { return (DB.items[id] || {}).n || id; };
  var parse = function (it) { var r = R(); return r && it && it.id ? r.parseId(it.id) : null; };

  // ── 掉落：席琳夢域鏡的四龍巢穴 ──
  var NEST = /^(?:antharas|cr_[a-z]+)_(?:nest_[123]|lair)$/;
  var dreamOn = function () { var p = P(); return !!(p && p.sherineDream && p.sherineMad && !p.classicMode); };
  if (typeof W.killMob === 'function') {
    var oKill = W.killMob;
    W.killMob = function (idx) {
      var m = (typeof mapState !== 'undefined' && mapState.mobs) ? mapState.mobs[idx] : null, map = (typeof mapState !== 'undefined') ? mapState.current : '';
      var r = oKill.apply(this, arguments);
      try {
        if (m && m._dead && !m._afkRrPaid && P() && dreamOn() && NEST.test(String(map || ''))) {
          m._afkRrPaid = true;
          var k = m.boss ? (/_lair$/.test(map) ? DROP.final : DROP.boss) : (Math.random() < DROP.mob ? 1 : 0);
          if (k) { gainItem(DUST, k, true); if (m.boss) { try { logSys('<span class="text-amber-200">' + esc(m.n) + ' 燃盡的地方落下 ' + k + ' 個回夢香塵。</span>'); } catch (e) {} } }
        }
      } catch (e) { console.warn('[AFK-relicreroll] drop', e); }
      return r;
    };
  }

  // ── 清單 ──
  var KIND = { all: '全部', wpn: '武器', arm: '防具', acc: '飾品' };
  var ui = { filter: 'all', sel: '', q: '', more: 0, sac: '', err: '', msg: '' }, PAGE = 60;
  // 有第二詞綴的遺物（裝備中、背包未上鎖）
  var targets = function () {
    var p = P(), out = []; if (!p || !R()) return out;
    Object.keys(p.eq || {}).forEach(function (k) { var it = p.eq[k], q = parse(it); if (q && q.fx && !it.lock) out.push({ ref: 'eq:' + k, it: it, q: q, where: '裝備中' }); });
    (p.inv || []).forEach(function (it) { var q = parse(it); if (q && q.fx && !it.lock) out.push({ ref: 'inv:' + it.uid, it: it, q: q, where: '背包' + ((Number(it.cnt) || 1) > 1 ? ' ×' + it.cnt : '') }); });
    return out;
  };
  // 可以拿來當材料的 +10 遺物（背包、未上鎖、沒昇華、不是要洗的那件）
  var sacrifices = function (exceptUid) {
    var p = P(), out = []; if (!p || !R()) return out;
    (p.inv || []).forEach(function (it) {
      if (!it || it.lock || it.uid === exceptUid) return;
      var q = parse(it); if (!q || q.n !== COST.plus || q.asc != null) return;
      out.push({ it: it, q: q });
    });
    return out.sort(function (a, b) { return nm(a.q.base) < nm(b.q.base) ? -1 : 1; });
  };
  var findUid = function (u) {
    var p = P(); if (!p || !u) return null;
    for (var k in (p.eq || {})) if (p.eq[k] && p.eq[k].uid === u) return { it: p.eq[k], slot: k };
    var it = (p.inv || []).find(function (x) { return x && x.uid === u; });
    return it ? { it: it, slot: null } : null;
  };
  var plain = function (it) { try { return getItemFullName(it).replace(/<[^>]+>/g, ''); } catch (e) { return nm(it.id); } };
  var selOf = function () { var c = targets(); for (var i = 0; i < c.length; i++) if (c[i].ref === ui.sel) return c[i]; return null; };
  var fxText = function (q, fx) {
    var r = R(); if (!r || !fx) return '';
    var def = null; try { def = r.buildDef(q.base, q.n, fx, q.asc, q.evo, q.fx3); } catch (e) {}
    if (def && def.relicFxRes) return '「' + esc(nm(fx)) + '」→ 沒有可繼承的效果，改給' + (def.type === 'wpn' ? '追擊 2.5%' : '四屬性抗性各 +3');
    var dd = DB.items[fx] && DB.items[fx].d ? String(DB.items[fx].d).replace(/<[^>]+>/g, '').replace(/\s*〔[^〕]*〕\s*$/, '') : '';
    return '「' + esc(nm(fx)) + '」的特效' + (dd ? '<div class="ax-note">' + esc(dd.length > 120 ? dd.slice(0, 120) + '…' : dd) + '</div>' : '');
  };
  var done = function (msg) {
    try { logSys(msg); } catch (e) {}
    try { if (typeof recomputeStats === 'function') recomputeStats(); else calcStats(); } catch (e) {}
    try { if (typeof renderTabs === 'function') renderTabs(true); } catch (e) {}
    try { saveGame(); } catch (e) {} try { updateUI(); } catch (e) {}
  };
  var pending = function () { var p = P(); var x = p && p._afkReroll; if (!x) return null; var f = findUid(x.uid); if (!f) { delete p._afkReroll; return null; } var q = parse(f.it); if (!q || q.fx !== x.oldFx) { delete p._afkReroll; return null; } return { x: x, f: f, q: q }; };

  // ── 操作（錯誤回傳訊息，成功回傳 null）──
  var lastRef = '';
  var ACT = {
    exchange: function (all) {
      var h = K.have(DUST), n = all ? Math.floor(h / COST.dust) : Math.min(1, Math.floor(h / COST.dust));
      if (n < 1) return '需要 ' + COST.dust + ' 個回夢香塵。';
      if (!K.take(DUST, n * COST.dust)) return '背包資料變動，什麼都沒有改變。';
      gainItem(CRY, n, true);
      done('<span class="text-rose-300 font-bold">' + NPC_N + '把 ' + (n * COST.dust) + ' 個回夢香塵凝成了 ' + n + ' 個回夢水晶。</span>');
      return null;
    },
    roll: function (ref, sacUid) {
      var p = P(), r = R(); if (!p) return '請先進入遊戲。'; if (!r) return '遺物合成功能已關閉。';
      if (typeof state !== 'undefined' && state && state.ff) return '補跑中，請稍候再試。';
      if (pending()) return '先決定上一次重洗的結果（保留或替換）。';
      var c = targets().filter(function (x) { return x.ref === ref; })[0];
      if (!c) return '先選一件有第二詞綴的遺物。';
      if (K.have(CRY) < COST.crystal) return '需要回夢水晶 ' + COST.crystal + ' 個。';
      var pool = r.donorsFor(c.q.base).filter(function (id) { return id !== c.q.fx && id !== c.q.fx3 && !/~/.test(id); });
      if (!pool.length) return '這件遺物沒有別的詞綴可以抽。';
      // 一疊裡拆一件出來洗
      var it = c.it;
      if (ref.indexOf('inv:') === 0 && (Number(it.cnt) || 1) > 1) { it.cnt = (Number(it.cnt) || 1) - 1; var one = Object.assign({}, it, { uid: uid(), cnt: 1 }); p.inv.push(one); it = one; }
      var sac = sacrifices(it.uid).filter(function (x) { return x.it.uid === sacUid; })[0] || null;
      if (!sac) { if (it !== c.it) { p.inv.splice(p.inv.indexOf(it), 1); c.it.cnt = (Number(c.it.cnt) || 1) + 1; } return '選一件 +' + COST.plus + ' 遺物當材料（背包、未上鎖、沒昇華）。'; }
      lastRef = ref.indexOf('eq:') === 0 ? ref : 'inv:' + it.uid;
      // 扣材料：+10 遺物一件、回夢水晶
      var s = sac.it; if ((Number(s.cnt) || 1) > 1) s.cnt = (Number(s.cnt) || 1) - 1; else p.inv.splice(p.inv.indexOf(s), 1);
      K.take(CRY, COST.crystal);
      var fx = pool[Math.floor(Math.random() * pool.length)];
      p._afkReroll = { uid: it.uid, oldFx: c.q.fx, newFx: fx, at: Date.now() };
      done('<span class="text-amber-200">' + NPC_N + '把「+' + COST.plus + ' ' + esc(nm(sac.q.base)) + '」和回夢水晶一起放進香爐：' + esc(nm(c.q.base)) + '的第二詞綴在夢裡換成了「' + esc(nm(fx)) + '」。要保留原本的「' + esc(nm(c.q.fx)) + '」還是換成新的？</span>');
      return null;
    },
    decide: function (replace) {
      var p = P(), r = R(), pd = pending(); if (!p || !pd) return '沒有等待決定的重洗結果。'; if (!r) return '遺物合成功能已關閉。';
      var q = pd.q, it = pd.f.it, x = pd.x;
      delete p._afkReroll;
      lastRef = pd.f.slot ? 'eq:' + pd.f.slot : 'inv:' + it.uid;
      if (!replace) { done('<span class="text-slate-300">' + esc(nm(q.base)) + '保留原本的第二詞綴「' + esc(nm(x.oldFx)) + '」。</span>'); return null; }
      var id = r.makeId(q.base, q.n, x.newFx, q.asc, q.evo, q.fx3, 0, q.u3);   // 11-30：換掉第二詞綴＝它的提升階段歸零（第三詞綴照舊）
      if (!r.ensure(id)) { p._afkReroll = x; return '無法建立新的遺物資料，什麼都沒有改變。'; }
      r.remember(id);
      it.id = id;
      done('<span class="text-yellow-300 font-bold">' + esc(nm(q.base)) + '的第二詞綴換成了「' + esc(nm(x.newFx)) + '」。</span>');
      return null;
    }
  };

  // ── 面板 ──
  var render = function (box) {
    var p = P(); if (!box || !p) return;
    if (!R()) { box.innerHTML = '<p class="ax-lore">「遺物的夢現在很安靜……」（遺物合成功能已關閉）</p>'; return; }
    var pd = pending();
    if (pd) ui.sel = pd.f.slot ? 'eq:' + pd.f.slot : 'inv:' + pd.f.it.uid;
    var x = selOf(); if (!x) ui.sel = '';
    var sacAll = sacrifices(x ? x.it.uid : '');
    var h = '<p class="ax-lore">「遺物也會做夢。第二個詞綴就是它夢見的另一件遺物——讓它再睡一次，說不定會夢到你想要的那件。」——' + NPC_N + '</p>'
      + K.matBar([DUST, CRY, { img: K.iconUrl(DB.items[(sacAll[0] && sacAll[0].it.id) || CRY]), n: '+' + COST.plus + ' 遺物（可當材料）', v: sacrifices('').length }])
      + '<div class="ax-h">① 選擇遺物（有第二詞綴的）</div>'
      + '<div class="ax-filter">' + Object.keys(KIND).map(function (k) { return '<button type="button" data-rrf="' + k + '"' + (ui.filter === k ? ' class="on"' : '') + '>' + KIND[k] + '</button>'; }).join('')
      + '<input id="afk-rr-q" type="search" placeholder="搜尋遺物名稱" aria-label="搜尋遺物名稱" value="' + esc(ui.q) + '" style="flex:1 1 140px;min-width:120px;background:#0f172a;color:#fff;border:1px solid #475569;border-radius:6px;padding:4px 8px;font-size:13px"></div>';
    var q = String(ui.q || '').trim();
    var all = targets().filter(function (c) { var d = DB.items[c.q.base]; return (ui.filter === 'all' || (d && d.type === ui.filter)) && (!q || plain(c.it).indexOf(q) >= 0); });
    var lim = PAGE * (1 + ui.more), list = all.slice(0, lim);
    h += '<div class="ax-list">' + (list.length ? list.map(function (c) {
      return '<div class="ax-eq' + (c.ref === ui.sel ? ' on' : '') + '" data-rrsel="' + esc(c.ref) + '">' + K.invIco(c.it, c.ref.indexOf('eq:') === 0 ? 'eq' : 'inv')
        + '<div style="min-width:0"><div>' + K.fullName(c.it) + '</div><div class="ax-where">' + esc(c.where) + '　・第二詞綴：' + esc(nm(c.q.fx)) + '</div></div></div>';
    }).join('') + (all.length > lim ? '<div class="ax-eq ax-where" data-rrmore="1" style="justify-content:center;color:#fde68a">還有 ' + (all.length - lim).toLocaleString() + ' 件，點這裡多顯示 ' + PAGE + ' 件，或用搜尋縮小範圍</div>' : '') : '<div class="ax-eq ax-where">沒有帶第二詞綴的遺物（武器、防具 +10、飾品 +5 才有；上鎖的不會列出）。</div>') + '</div>';
    if (x) {
      h += '<div class="ax-h">已選擇</div><div class="ax-sel">' + K.invIco(x.it, x.ref.indexOf('eq:') === 0 ? 'eq' : 'inv') + '<div style="min-width:0"><div>' + K.fullName(x.it) + '</div><div class="ax-where">' + esc(x.where) + '</div>'
        + '<div class="ax-desc">目前第二詞綴：' + fxText(x.q, x.q.fx) + '</div>' + (x.q.fx3 ? '<div class="ax-note">第三詞綴「' + esc(nm(x.q.fx3)) + '」不會變。</div>' : '') + '</div></div>';
    }
    if (pd) {
      h += '<div class="ax-h">夢醒了：要哪一個？</div><div class="ax-pick">'
        + '<div class="ax-row" style="flex:1 1 260px"><div class="ax-main"><div style="min-width:0"><div class="ax-name" style="color:#94a3b8">保留原本</div><div class="ax-desc">' + fxText(pd.q, pd.x.oldFx) + '</div></div></div><div class="ax-act"><button type="button" data-rr="keep">保留</button></div></div>'
        + '<div class="ax-row" style="flex:1 1 260px;border-color:#f59e0b"><div class="ax-main"><div style="min-width:0"><div class="ax-name" style="color:#fde047">換成新的</div><div class="ax-desc">' + fxText(pd.q, pd.x.newFx) + '</div></div></div><div class="ax-act"><button type="button" data-rr="replace">替換</button></div></div>'
        + '</div><div class="ax-note">材料在重洗時已經扣掉了；關掉視窗也會記住，下次來再決定。</div>';
    }
    h += '<div class="ax-err">' + esc(ui.err) + '</div><div class="ax-msg">' + ui.msg + '</div>';
    h += '<div class="ax-h">② 服務</div>';
    if (!sacAll.some(function (s) { return s.it.uid === ui.sac; })) ui.sac = sacAll[0] ? sacAll[0].it.uid : '';
    var pick = '<select id="afk-rr-sac" aria-label="當材料的 +10 遺物">' + (sacAll.length ? sacAll.map(function (s) { return '<option value="' + esc(s.it.uid) + '"' + (s.it.uid === ui.sac ? ' selected' : '') + '>+' + COST.plus + ' ' + esc(nm(s.q.base)) + ((Number(s.it.cnt) || 1) > 1 ? ' ×' + s.it.cnt : '') + '</option>'; }).join('') : '<option value="">沒有 +' + COST.plus + ' 遺物</option>') + '</select>';
    h += K.rowHtml({ key: 'roll', ico: K.itemIco(CRY), name: '重洗第二詞綴', color: '#fde047',
      desc: '從同部位的遺物裡重新抽一件來繼承（不會抽到原本那件、也不會抽到第三詞綴那件；沒有可繼承效果的：武器改給追擊 2.5%（普攻後 2.5% 機率再打一次），防具、飾品改給四屬性抗性 +3）。抽完可以選保留或替換；強化值、昇華與身上其他詞綴都不會動。',
      note: '當材料的 +10 遺物：背包、未上鎖、沒昇華的任何一件。',
      req: K.reqTxt(K.have(CRY), COST.crystal, '回夢水晶') + '　' + K.reqTxt(sacAll.length ? 1 : 0, 1, '件 +' + COST.plus + ' 遺物'),
      why: pd ? '先決定上一次的結果' : !x ? '先在上面選一件遺物' : '', pick: pick, btns: [['roll', '重洗', K.have(CRY) >= COST.crystal && sacAll.length > 0]] }, 'data-rr');
    h += K.rowHtml({ key: 'exchange', ico: K.itemIco(DUST), name: '回夢水晶', color: '#fda4af',
      desc: COST.dust + ' 個回夢香塵換 1 個回夢水晶。回夢香塵只在席琳夢域鏡的四龍巢穴掉落：各區頭目 ' + DROP.boss + ' 個、最終龍 ' + DROP.final + ' 個、一般怪 1%。',
      req: K.reqTxt(K.have(DUST), COST.dust, '回夢香塵'), btns: [['ex1', '換 1 個', K.have(DUST) >= COST.dust], ['exAll', '全部換', K.have(DUST) >= COST.dust]] }, 'data-rr');
    K.repaint(box, h, '.ax-list');
  };
  var bind = function (host) {
    host.addEventListener('click', function (ev) {
      var f = ev.target.closest('[data-rrf]'); if (f) { ui.filter = f.getAttribute('data-rrf'); ui.more = 0; ui.err = ''; render(host); return; }
      if (ev.target.closest('[data-rrmore]')) { ui.more++; render(host); return; }
      var s = ev.target.closest('[data-rrsel]'); if (s) { if (!pending()) { ui.sel = s.getAttribute('data-rrsel'); ui.err = ''; ui.msg = ''; } render(host); return; }
      var b = ev.target.closest('button[data-rr]'); if (!b || b.disabled) return;
      var a = b.getAttribute('data-rr'), err = null; lastRef = '';
      if (a === 'ex1' || a === 'exAll') err = ACT.exchange(a === 'exAll');
      else if (a === 'roll') err = ACT.roll(ui.sel, ui.sac);
      else if (a === 'keep' || a === 'replace') err = ACT.decide(a === 'replace');
      ui.err = err || ''; ui.msg = err ? '' : '完成了。';
      if (!err && lastRef) ui.sel = lastRef;
      render(host);
    });
    host.addEventListener('change', function (ev) { if (ev.target.id === 'afk-rr-sac') ui.sac = ev.target.value; });
    var t = 0;
    host.addEventListener('input', function (ev) {
      if (ev.target.id !== 'afk-rr-q') return;
      ui.q = ev.target.value; ui.more = 0; clearTimeout(t);
      t = setTimeout(function () { render(host); var q = host.querySelector('#afk-rr-q'); if (q) { q.focus(); try { q.setSelectionRange(q.value.length, q.value.length); } catch (e) {} } }, 250);
    });
  };
  var embed = function (div) {
    if (!div) return; K.css();
    var host = document.createElement('div'); host.className = 'afk-ax'; host.id = 'afk-rr-embed';
    div.innerHTML = ''; div.appendChild(host);
    ui.err = ''; ui.msg = '';
    render(host); bind(host);
  };
  K.addNpc('town_silver_knight', { id: NPC_ID, n: NPC_N, title: '遺物重洗', type: 'relicreroll',
    d: '銀騎士村的解夢人艾彼迪爾，說遺物也會做夢。用一件 +10 遺物和回夢水晶，替別的遺物重洗第二詞綴，洗完可以選保留或替換。' });
  K.hookNpc(NPC_ID, NPC_N, '遺物重洗', embed);
  W.__afkRelicReroll = { NPC_ID: NPC_ID, DUST: DUST, CRY: CRY, COST: COST, DROP: DROP, act: ACT, ui: ui, embed: embed, targets: targets, sacrifices: sacrifices, pending: pending };
  console.log('[AFK-relicreroll] 已啟用：銀騎士村艾彼迪爾（遺物第二詞綴重洗、回夢香塵／回夢水晶）');
})();

}catch(e){try{console.error("[pack] afk-relicreroll.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-bosstrack.js */
/* ============================================================================
 * afk-bosstrack.js — 魔物追蹤 24 小時＋BOSS 追蹤（玩家 2026-10-29）
 *
 *   一、魔物追蹤（城堡的追蹤 NPC 奧貝勒／赫特／帝倫）：效期 8 小時 → 24 小時，費用不變（10 萬金幣）。
 *   二、BOSS 追蹤（同一個 NPC 視窗下方）：指定地圖裡的一隻頭目。
 *       ‧開始：消耗任意 1 件遺物（背包、未上鎖；自動挑最便宜的那件：強化值最低、價格最低），追蹤 8 小時。
 *       ‧延長：每次 +8 小時，消耗的遺物比上一次多 1 件（第 1 次延長 2 件、第 2 次 3 件…），剩餘時間最多 24 小時。
 *       ‧效果：在那張圖、場上沒有這隻頭目時，每次出怪 50% 機率（裝備小獵犬的追蹤鼻 70%）改成這隻頭目；
 *         出場走原本的出王流程（席琳強化、登場衝擊、掉落都照舊）。
 * 紀錄：player.bossTracking = { map, mob, until, ext }
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'bosstrack', name: '魔物追蹤 24 小時＋BOSS 追蹤', group: '遊戲玩法',
    desc: '奧貝勒等追蹤 NPC：魔物追蹤效期 8 → 24 小時；新增 BOSS 追蹤（消耗任意遺物追蹤 8 小時，每延長一次多 1 件，最多 24 小時）' });
  if (T && !T.enabled('bosstrack')) return;
  if (typeof W.renderObelNPC !== 'function' || typeof W.spawnMob !== 'function') { console.warn('[AFK-bosstrack] 找不到追蹤 NPC，略過'); return; }

  var H = 3600 * 1000, TRACK_H = 24, BOSS_H = 8, BOSS_MAX_H = 24;
  var P = function () { return (typeof player !== 'undefined' && player && player.cls) ? player : null; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var hm = function (ms) { var h = Math.floor(ms / H), m = Math.floor((ms % H) / 60000); return h + ' 時 ' + m + ' 分'; };
  var sel = { map: '', mob: '' };
  // 12-04 Ping：副本的王（時空裂痕各副本的頭目）不開放追蹤。牠們只在副本和扭亂時空出現。
  var dgNames = null;
  var dgBoss = function (id) {
    try {
      if (!dgNames) { var D = W.__afkRiftDg && W.__afkRiftDg.D; if (!D) return false; dgNames = {}; D.forEach(function (d) { (d.stages || []).forEach(function (st) { if (st.boss && st.boss.n) dgNames[st.boss.n] = 1; }); }); }
      var m = DB.mobs[id]; return !!(m && dgNames[m.n]);
    } catch (e) { return false; }
  };
  W.__afkDgBoss = dgBoss;
  W.__afkDgBossName = function (n) { try { dgBoss('__init__'); return !!(dgNames && dgNames[n]); } catch (e) { return false; } };

  // ── 一、魔物追蹤 24 小時 ──
  W.obelStartTracking = function () {
    if (typeof _obelSel === 'undefined' || !_obelSel.mob || !_obelSel.map) return;
    if (dgBoss(_obelSel.mob)) { alert('副本的王不能追蹤。牠們只在副本和扭亂時空出現。'); return; }
    var COST = (typeof W.__afkTrackCost === 'function') ? W.__afkTrackCost(player) : 100000;   // afk-novice-econ：依等級收費
    if ((player.gold || 0) < COST) { alert('金幣不足，追蹤需要 ' + COST.toLocaleString() + ' 金幣。'); return; }
    player.gold -= COST;
    player.tracking = { map: _obelSel.map, mob: _obelSel.mob, until: Date.now() + TRACK_H * H };
    _obelSel = { map: '', mob: '' };
    try { renderTabs(); } catch (e) {} try { saveGame(); } catch (e) {}
    logSys('花費 ' + COST.toLocaleString() + ' 金幣，奧貝勒開始追蹤 <span class="text-amber-300 font-bold">' + esc((DB.mobs[player.tracking.mob] || {}).n) + '</span>，持續 ' + TRACK_H + ' 小時。');
    var el = document.getElementById('interaction-content'); if (el) W.renderObelNPC(el);
    try { updateUI(); } catch (e) {}
  };

  // ── 二、BOSS 追蹤 ──
  var rec = function () { var p = P(); var t = p && p.bossTracking; return t && t.until > Date.now() ? t : null; };
  var bossMaps = function () {
    var list = typeof W.obelMapList === 'function' ? W.obelMapList() : [];
    return list.filter(function (x) { return (DB.maps[x.v] || []).some(function (id) { return DB.mobs[id] && DB.mobs[id].boss && !dgBoss(id); }); });
  };
  var equipped = function (p, uid) { return Object.keys(p.eq || {}).some(function (k) { return p.eq[k] && p.eq[k].uid === uid; }); };
  var relicPool = function () {
    var p = P(); if (!p) return [];
    return (p.inv || []).filter(function (it) { var d = it && DB.items[it.id]; return d && d.relic && !d.wbRelic && !d.gmOnly && !it.lock && !equipped(p, it.uid); })
      .sort(function (a, b) { var da = DB.items[a.id], db = DB.items[b.id]; return ((da.relicPlus || 0) - (db.relicPlus || 0)) || ((Number(da.p) || 0) - (Number(db.p) || 0)); });
  };
  var relicCount = function () { return relicPool().reduce(function (n, it) { return n + (it.cnt || 1); }, 0); };
  var takeRelics = function (n) {
    var p = P(), list = relicPool(), names = [];
    for (var i = 0; i < list.length && n > 0; i++) {
      var it = list[i], k = Math.min(n, it.cnt || 1);
      names.push(DB.items[it.id].n + (k > 1 ? ' ×' + k : ''));
      if ((it.cnt || 1) > k) it.cnt -= k; else p.inv.splice(p.inv.indexOf(it), 1);
      n -= k;
    }
    return names;
  };
  var nextCost = function () { var t = rec(); return t ? (t.ext || 0) + 2 : 1; };
  W.afkBossTrackPick = function (kind, v) { if (kind === 'map') { sel.map = v; sel.mob = ''; } else sel.mob = sel.mob === v ? '' : v; redraw(); };
  W.afkBossTrackStart = function () {
    var p = P(); if (!p || !sel.map || !sel.mob || rec()) return;
    if (dgBoss(sel.mob)) { logSys('<span class="text-red-400">副本的王不能追蹤。</span>'); return; }
    if (relicCount() < 1) { logSys('<span class="text-red-400">BOSS 追蹤要消耗 1 件遺物（背包裡、未上鎖、沒有裝備著的）。</span>'); return; }
    var used = takeRelics(1);
    p.bossTracking = { map: sel.map, mob: sel.mob, until: Date.now() + BOSS_H * H, ext: 0 };
    sel = { map: '', mob: '' };
    logSys('交出 <span class="text-amber-200">' + esc(used.join('、')) + '</span>，奧貝勒開始追蹤頭目 <span class="text-red-300 font-bold">' + esc((DB.mobs[p.bossTracking.mob] || {}).n) + '</span>，持續 ' + BOSS_H + ' 小時。');
    try { saveGame(); } catch (e) {} try { renderTabs(); } catch (e) {}
    redraw();
  };
  W.afkBossTrackExtend = function () {
    var p = P(), t = rec(); if (!p || !t) return;
    if (t.until - Date.now() + BOSS_H * H > BOSS_MAX_H * H + 60000) { logSys('<span class="text-amber-300">BOSS 追蹤最多只能累積 ' + BOSS_MAX_H + ' 小時。</span>'); return; }
    var need = nextCost();
    if (relicCount() < need) { logSys('<span class="text-red-400">延長要消耗 ' + need + ' 件遺物（背包裡、未上鎖、沒有裝備著的）。</span>'); return; }
    var used = takeRelics(need);
    t.until = Math.min(t.until + BOSS_H * H, Date.now() + BOSS_MAX_H * H); t.ext = (t.ext || 0) + 1;
    logSys('交出 <span class="text-amber-200">' + esc(used.join('、')) + '</span>，BOSS 追蹤延長 ' + BOSS_H + ' 小時（剩 ' + hm(t.until - Date.now()) + '）。');
    try { saveGame(); } catch (e) {} try { renderTabs(); } catch (e) {}
    redraw();
  };
  W.afkBossTrackCancel = function () {
    var p = P(); if (!p || !rec()) return;
    if (!confirm('確定要取消 BOSS 追蹤嗎？（交出的遺物不會退還）')) return;
    p.bossTracking = null; try { saveGame(); } catch (e) {}
    logSys('已取消 BOSS 追蹤。'); redraw();
  };
  var redraw = function () { var el = document.getElementById('interaction-content'); if (el) W.renderObelNPC(el); };
  var panel = function () {
    var t = rec(), h = '<div class="mt-3 bg-slate-900/70 border border-red-800 rounded p-3 text-sm leading-relaxed"><div class="font-bold text-red-300 mb-1">👑 BOSS 追蹤</div>';
    if (t) {
      var left = t.until - Date.now(), mapName = (bossMaps().find(function (x) { return x.v === t.map; }) || {}).t || t.map, need = nextCost(), canExt = left + BOSS_H * H <= BOSS_MAX_H * H + 60000;
      h += '<div class="text-slate-200">追蹤頭目：<span class="text-red-300 font-bold">' + esc((DB.mobs[t.mob] || {}).n || t.mob) + '</span><br>追蹤地區：<span class="text-sky-300">' + esc(mapName) + '</span><br>剩餘時間：<span class="text-green-400 font-bold">' + hm(left) + '</span></div>'
        + '<div class="text-xs text-slate-400 mt-1">在該地區、場上沒有這隻頭目時，每次出怪有 50% 機率（小獵犬的追蹤鼻 70%）變成牠。</div>'
        + '<div class="flex gap-2 mt-2 flex-wrap"><button class="btn ' + (canExt ? 'bg-red-800 hover:bg-red-700 border-red-500' : 'bg-slate-700 border-slate-600 opacity-60 cursor-not-allowed') + ' py-1 px-3 font-bold" ' + (canExt ? '' : 'disabled') + ' onclick="afkBossTrackExtend()">延長 ' + BOSS_H + ' 小時（遺物 ×' + need + '）</button>'
        + '<button class="btn bg-slate-700 hover:bg-slate-600 border-slate-500 py-1 px-3" onclick="afkBossTrackCancel()">取消</button></div>'
        + (canExt ? '' : '<div class="text-xs text-amber-300 mt-1">剩餘時間最多 ' + BOSS_MAX_H + ' 小時。</div>');
    } else {
      var maps = bossMaps(), mobs = sel.map ? (DB.maps[sel.map] || []).filter(function (id) { return DB.mobs[id] && DB.mobs[id].boss && !dgBoss(id); }) : [];
      var seen = {}; mobs = mobs.filter(function (id) { if (seen[id]) return false; seen[id] = 1; return true; });
      h += '<div class="text-slate-300">交出 1 件遺物（背包裡、未上鎖、沒有裝備著的，自動挑最便宜的），我替你盯住一隻頭目 ' + BOSS_H + ' 小時；每延長一次多交 1 件，最多累積 ' + BOSS_MAX_H + ' 小時。</div>'
        + '<select class="w-full mt-2 bg-slate-900 border border-slate-600 text-white px-2 py-2 rounded text-sm" onchange="afkBossTrackPick(\'map\', this.value)"><option value="">— 選擇地區 —</option>'
        + maps.map(function (x) { return '<option value="' + esc(x.v) + '"' + (sel.map === x.v ? ' selected' : '') + '>' + esc(x.t) + '</option>'; }).join('') + '</select>';
      if (sel.map) h += '<div class="bg-slate-800/40 border border-slate-700 rounded p-2 mt-2 max-h-48 overflow-y-auto flex flex-col gap-0.5">' + (mobs.length ? mobs.map(function (id) {
        var mb = DB.mobs[id], on = sel.mob === id;
        return '<label class="flex items-center gap-2 cursor-pointer py-1 px-2 rounded ' + (on ? 'bg-red-900/50' : '') + '"><input type="checkbox" ' + (on ? 'checked' : '') + ' onclick="afkBossTrackPick(\'mob\', \'' + id + '\')"> <span class="' + (typeof getMobColor === 'function' ? getMobColor(mb.lv) : '') + '">' + esc(mb.n) + '</span> <span class="text-xs text-slate-500">Lv' + mb.lv + '</span></label>';
      }).join('') : '<span class="text-slate-500 text-sm">此地區沒有頭目</span>') + '</div>';
      var n = relicCount(), ok = !!sel.mob && n >= 1;
      h += '<button class="btn mt-2 w-full ' + (ok ? 'bg-red-800 hover:bg-red-700 border-red-500' : 'bg-slate-600 border-slate-500 opacity-60 cursor-not-allowed') + ' py-2 px-4 font-bold" ' + (ok ? '' : 'disabled') + ' onclick="afkBossTrackStart()">開始 BOSS 追蹤（遺物 ×1；可用 ' + n + ' 件）</button>';
    }
    return h + '</div>';
  };
  var oRender = W.renderObelNPC;
  W.renderObelNPC = function (div) {
    var r = oRender.apply(this, arguments);
    try {
      var box = div.querySelector('.flex.flex-col.gap-3') || div;
      box.querySelectorAll('.text-xs.text-slate-400').forEach(function (x) { if (/50% 機率為追蹤目標/.test(x.textContent)) x.textContent = '前往該地區時，每次出怪有 50% 機率為追蹤目標（魔物追蹤一次 ' + TRACK_H + ' 小時）。'; });
      box.insertAdjacentHTML('beforeend', panel());
      div.querySelectorAll('option').forEach(function (o) { if (o.value && dgBoss(o.value)) o.remove(); });   // 副本的王不列在可追蹤的魔物裡
    } catch (e) { console.warn('[AFK-bosstrack] panel', e); }
    return r;
  };

  // 出怪：在追蹤地圖、場上沒有這隻頭目時，50%（追蹤鼻 70%）走原本的出王流程，而且王池只放這一隻
  var oSpawn = W.spawnMob;
  W.spawnMob = function (idx) {
    var t = rec(), cur = typeof mapState !== 'undefined' ? mapState.current : null, pool = cur && DB.maps[cur];
    if (!t || t.map !== cur || !pool || pool.indexOf(t.mob) < 0 || !DB.mobs[t.mob] || (mapState.mobs || []).some(function (m) { return m && m.boss && m.n === DB.mobs[t.mob].n && !m._dead && m.curHp > 0; }))
      return oSpawn.apply(this, arguments);
    var rate = 0.5;
    try { var p = P(); for (var k in p.eq) { var e = p.eq[k]; if (e && DB.items[e.id] && DB.items[e.id].trackBoost) { rate = 0.7; break; } } } catch (e) {}
    if (Math.random() >= rate) return oSpawn.apply(this, arguments);
    var saved = DB.maps[cur], hadForce = mapState.forceBoss;
    DB.maps[cur] = saved.filter(function (id) { return !(DB.mobs[id] && DB.mobs[id].boss) || id === t.mob; });
    mapState.forceBoss = true;
    try { return oSpawn.apply(this, arguments); }
    finally { DB.maps[cur] = saved; if (mapState.forceBoss) mapState.forceBoss = hadForce; }
  };
  W.__afkBossTrack = { rec: rec, relicCount: relicCount, nextCost: nextCost, sel: function () { return sel; }, H: { track: TRACK_H, boss: BOSS_H, max: BOSS_MAX_H } };
  console.log('[AFK-bosstrack] 已啟用：魔物追蹤 24 小時＋BOSS 追蹤');
})();

}catch(e){try{console.error("[pack] afk-bosstrack.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-trackfind.js */
/* ============================================================================
 * afk-trackfind.js — 魔物追蹤：直接輸入名稱搜尋（玩家 2026-11-04 10:16）
 *
 *   奧貝勒／赫特／帝倫的追蹤視窗最上面多一個搜尋欄：輸入魔物名稱（部分文字即可），
 *   列出所有可追蹤地區裡名字相符的魔物「魔物名 — 地區」，點一下就幫你選好地區和那隻魔物。
 *   只是幫忙選，追蹤費用、規則照舊（頭目照原本的限制）。
 *   2026-11-06：結果改成「一隻魔物一筆、底下列出牠出現的地區」，完全相同的名字排最前、頭目放最後；
 *   按 Enter 直接選第一個；名字完全相同、只出現在一個地區時打完就自動選好；中文輸入法組字中不會打斷。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'trackfind', name: '魔物追蹤：名稱搜尋', group: '介面', desc: '追蹤 NPC 視窗可以直接輸入魔物名稱搜尋' });
  if (T && !T.enabled('trackfind')) return;
  if (typeof W.renderObelNPC !== 'function') return;
  var q = '';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var maps = function () { try { return (typeof obelMapList === 'function') ? obelMapList() : []; } catch (e) { return []; } };
  // 名稱正規化：去空白、全形半形括號一致、大小寫不分
  var norm = function (t) { return String(t || '').replace(/\s+/g, '').replace(/（/g, '(').replace(/）/g, ')').toLowerCase(); };
  // 回傳「魔物」清單（同一隻在很多地圖出現只算一筆，地圖列在底下）；排序：完全相同 > 開頭相同 > 包含；可追蹤的在前；再依等級
  var search = function (txt) {
    var key = norm(txt); if (!key) return [];
    var byId = {};
    maps().forEach(function (m) {
      var ids = (DB.maps && DB.maps[m.v]) || [];
      ids.forEach(function (id) {
        var mb = DB.mobs[id]; if (!mb || !mb.n) return;
        var nn = norm(mb.n), pos = nn.indexOf(key); if (pos < 0) return;
        var o = byId[id] || (byId[id] = { id: id, n: mb.n, lv: mb.lv, boss: !!mb.boss, rank: nn === key ? 0 : pos === 0 ? 1 : 2, maps: [], seen: {} });
        if (!o.seen[m.v]) { o.seen[m.v] = 1; o.maps.push({ v: m.v, t: m.t }); }
      });
    });
    return Object.keys(byId).map(function (k) { return byId[k]; }).sort(function (a, b) {
      return (a.boss - b.boss) || (a.rank - b.rank) || ((a.lv || 0) - (b.lv || 0)) || (a.n < b.n ? -1 : 1);
    }).slice(0, 40);
  };
  var pick = function (map, id) {
    try {
      (0, eval)('_obelSel.map = ' + JSON.stringify(map) + '; _obelSel.mob = "";');
      if (typeof W.onObelMobToggle === 'function') W.onObelMobToggle(id);
      else { var el = document.getElementById('interaction-content'); if (el) W.renderObelNPC(el); }
      // 選好後把那隻捲到看得到的地方
      setTimeout(function () { var c = document.querySelector('#interaction-content input[type=checkbox]:checked'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest' }); }, 30);
    } catch (e) { console.warn('[AFK-trackfind]', e); }
  };
  var listHtml = function () {
    var r = search(q);
    if (!q.trim()) return '';
    if (!r.length) return '<div class="text-slate-500 text-xs px-1">找不到名稱含「' + esc(q) + '」的魔物</div>';
    return r.map(function (x) {
      var head = '<span class="' + (typeof getMobColor === 'function' ? getMobColor(x.lv) : '') + '">' + esc(x.n) + '</span> <span class="text-xs text-slate-500">Lv' + (x.lv || '?') + '</span>'
        + (x.boss ? ' <span class="text-xs text-rose-300">頭目（無法追蹤）</span>' : '');
      if (x.boss) return '<div class="py-1 px-2 text-sm opacity-60">' + head + '</div>';
      var chips = x.maps.map(function (m) { return '<button type="button" class="afk-tf-pick text-xs py-0.5 px-2 rounded bg-slate-700 hover:bg-sky-800 border border-slate-600" data-map="' + esc(m.v) + '" data-id="' + esc(x.id) + '">' + esc(m.t) + '</button>'; }).join('');
      return '<div class="py-1 px-2 rounded hover:bg-slate-800/70"><div class="text-sm">' + head + '</div><div class="flex flex-wrap gap-1 mt-0.5">' + chips + '</div></div>';
    }).join('');
  };
  // 打完名字按 Enter：第一隻可追蹤的魔物、第一個地區直接選好；只有一隻＋一個地區時打完就自動選
  var autoPick = function (force) {
    var r = search(q).filter(function (x) { return !x.boss; });
    if (!r.length) return false;
    var only = r.length === 1 && r[0].maps.length === 1 && r[0].rank === 0;
    if (force || only) { pick(r[0].maps[0].v, r[0].id); return true; }
    return false;
  };
  var paintList = function (box) { var l = box.querySelector('.afk-tf-list'); if (l) l.innerHTML = listHtml(); };
  var inject = function (div) {
    if (!div || div.querySelector('#afk-tf-box')) return;
    var p = (typeof player !== 'undefined') ? player : null;
    if (p && p.tracking && p.tracking.until > Date.now()) return;   // 追蹤中不顯示
    var sel = div.querySelector('select'); if (!sel) return;
    var box = document.createElement('div');
    box.id = 'afk-tf-box';
    box.className = 'flex flex-col gap-1';
    box.innerHTML = '<input id="afk-tf-input" type="search" placeholder="🔍 輸入魔物名稱（按 Enter 直接選第一個）" class="w-full bg-slate-900 border border-slate-600 text-white px-2 py-2 rounded text-sm" value="' + esc(q) + '">'
      + '<div class="afk-tf-list max-h-48 overflow-y-auto flex flex-col bg-slate-800/40 rounded"></div>';
    sel.parentNode.insertBefore(box, sel);
    paintList(box);
    var inp = box.querySelector('#afk-tf-input');
    var composing = false;
    inp.addEventListener('compositionstart', function () { composing = true; });
    inp.addEventListener('compositionend', function () { composing = false; q = inp.value; paintList(box); autoPick(false); });
    inp.addEventListener('input', function () { q = inp.value; paintList(box); if (!composing) autoPick(false); });
    inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); q = inp.value; autoPick(true); } });
    box.addEventListener('click', function (ev) {
      var b = ev.target.closest && ev.target.closest('.afk-tf-pick'); if (!b) return;
      pick(b.getAttribute('data-map'), b.getAttribute('data-id'));
    });
  };
  var oR = W.renderObelNPC;
  W.renderObelNPC = function (div) {
    var hadFocus = document.activeElement && document.activeElement.id === 'afk-tf-input';
    var r = oR.apply(this, arguments);
    try { inject(div); if (hadFocus) { var i = document.getElementById('afk-tf-input'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } } } catch (e) { console.warn('[AFK-trackfind]', e); }
    return r;
  };
  try { (0, eval)('renderObelNPC = window.renderObelNPC'); } catch (e) {}
  W.__afkTrackFind = { search: search, pick: pick };
})();

}catch(e){try{console.error("[pack] afk-trackfind.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
;try{/*@ afk-novice-econ.js */
/* ============================================================================
 * afk-novice-econ.js — 新手曲線：掉落、金幣、NPC 收費（玩家 2026-10-29）
 *
 *   一、無用掉落物降機率：掉落表上有、但沒有任何 NPC 收、不能製作、不能使用、也沒有說明的東西（甘地／羅孚／都達瑪拉／阿吐巴／那魯加圖騰、
 *       邪惡蜥蜴之鱗）→ 掉落機率 ×0.2；融合版標為超級販賣物品，每個固定賣 50,000 金幣。
 *   二、金幣：Lv30 以下的一般怪每次都掉金幣（原本 70% 機率；頭目本來就 100%）。Lv31 起照舊。
 *   三、魔物追蹤收費依等級：Lv²×10 金幣，最低 2,000、最高 100,000（Lv20 → 4,000；Lv50 → 25,000；Lv100 起 10 萬，跟原本一樣）。
 *   其他收費（材料工坊提煉 100 金幣、傳送 82、遺忘之島船費 10 萬、更換精通 300 萬）沒動。
 * 需要排在 afk-classic（它設 __afkGoldRate）與 afk-ttmi-items（掉落表匯入）之後、afk-bosstrack 之前也可以（它執行時才讀 __afkTrackCost）。
 * ========================================================================== */
(function () {
  'use strict';
  var W = window, T = W.AFK_TOGGLES;
  if (T && T.register) T.register({ id: 'noviceecon', name: '新手經濟（掉落、金幣、追蹤收費）', group: '遊戲玩法',
    desc: '沒用的掉落物機率 ×0.2；Lv30 以下的怪每次都掉金幣；魔物追蹤收費依等級 Lv²×10（最低 2,000、最高 100,000）' });
  if (T && !T.enabled('noviceecon')) return;
  var USELESS = { new_item_148: 1, new_item_149: 1, new_item_147: 1, new_item_145: 1, new_item_146: 1, new_item_232: 1 };
  // 固定「實際賣價」，不調 d.p，避免連帶改動商店買價、黑市估價或配方費用。
  // 保留原名稱與 ID，既有圖示、堆疊、收藏及存檔均沿用。
  var SUPER_SALE_PRICE = 50000;
  Object.keys(USELESS).forEach(function (id) {
    var d = DB.items[id]; if (!d) return;
    d.afkSuperSale = true;
    d.d = String(d.d || '').replace(/（目前沒有 NPC 收、也沒有用途，只能賣給商店；掉落機率已調低。）/g, '').replace(/【超級販賣物品】[^\n]*/g, '').trim();
    d.d += (d.d ? '\n' : '') + '【超級販賣物品】每個固定販賣 50,000 金幣。可登錄道具收藏。';
  });
  if (typeof W.getSellPrice === 'function') {
    var oldSalePrice = W.getSellPrice;
    W.getSellPrice = function (item) { return item && USELESS[item.id] ? SUPER_SALE_PRICE : oldSalePrice.apply(this, arguments); };
  }
  if (typeof W.getItemFullName === 'function') {
    var oldItemName = W.getItemFullName;
    W.getItemFullName = function (item) {
      var name = oldItemName.apply(this, arguments);
      return item && USELESS[item.id] ? name + ' <small class="text-amber-300">【超級販賣物品】</small>' : name;
    };
  }
  if (typeof W.sellItem === 'function') {
    var oldSell = W.sellItem;
    W.sellItem = function (uid, count, unitPrice) {
      var p = typeof player !== 'undefined' && player, item = p && p.inv && p.inv.find(function (x) { return x.uid === uid; });
      if (item && USELESS[item.id]) {
        count = Math.floor(Number(count));
        if (!Number.isFinite(count) || count <= 0 || !Number.isFinite(item.cnt) || item.cnt <= 0) return;
        return oldSell.call(this, uid, count, SUPER_SALE_PRICE);
      }
      return oldSell.apply(this, arguments);
    };
  }
  var CUT = 0.2, GOLD_LV = 30, TRACK_MIN = 2000, TRACK_MAX = 100000;
  var cut = 0;
  try {
    if (typeof MOB_DROPS !== 'undefined') Object.keys(MOB_DROPS).forEach(function (n) { (MOB_DROPS[n] || []).forEach(function (e) { if (USELESS[e[0]] && !e._afkCut) { e[1] = e[1] * CUT; e._afkCut = true; cut++; } }); });
  } catch (e) {}
  var oRate = W.__afkGoldRate;
  W.__afkGoldRate = function (mob) {
    var r = typeof oRate === 'function' ? oRate.apply(this, arguments) : 0.7;
    try { if (mob && !mob.boss && (Number(mob.lv) || 1) <= GOLD_LV) return 1; } catch (e) {}
    return r;
  };
  W.__afkTrackCost = function (p) { var lv = Math.max(1, Number(p && p.lv) || 1); return Math.max(TRACK_MIN, Math.min(TRACK_MAX, lv * lv * 10)); };
  W.__afkNoviceEcon = { USELESS: USELESS, SUPER_SALE_PRICE: SUPER_SALE_PRICE, CUT: CUT, GOLD_LV: GOLD_LV, cut: cut,
    trackCostText: function () { return 'Lv²×10（最低 ' + TRACK_MIN.toLocaleString() + '、最高 ' + TRACK_MAX.toLocaleString() + '）'; } };
  // 奧貝勒的對話與按鈕上的 10 萬改成目前等級的價錢
  if (typeof W.renderObelNPC === 'function') {
    var oR = W.renderObelNPC;
    W.renderObelNPC = function (div) {
      var r = oR.apply(this, arguments);
      try { var c = W.__afkTrackCost(player).toLocaleString(); div.querySelectorAll('button, div').forEach(function (x) { if (x.children.length === 0 && /100,000 金幣/.test(x.textContent)) x.textContent = x.textContent.replace('100,000 金幣', c + ' 金幣（Lv' + player.lv + '）'); }); } catch (e) {}
      return r;
    };
  }
})();

}catch(e){try{console.error("[pack] afk-novice-econ.js",e);}catch(_){}setTimeout(function(){throw e;},0);}
